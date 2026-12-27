/* Two other ways to take a program out of the blocks:
 * - a PlatformIO project (platformio.ini + src/main.cpp): the C++ is the same, only the project file changes;
 * - a MicroPython program (main.py) for an ESP32 or a Raspberry Pi Pico.
 * The MicroPython part converts a subset of the generated C++. A line it cannot translate is kept as a
 * comment marked « NON CONVERTI » and listed, so nothing is silently dropped or invented. */

const PIO_BOARDS: Record<string, [string, string]> = {
  uno: ['atmelavr', 'uno'],
  nano: ['atmelavr', 'nanoatmega328new'],
  mega: ['atmelavr', 'megaatmega2560'],
  megapro: ['atmelavr', 'megaatmega2560'],
  esp32: ['espressif32', 'esp32dev'],
  esp32s3: ['espressif32', 'esp32-s3-devkitc-1'],
  s3n16r8: ['espressif32', 'esp32-s3-devkitc-1'],
  esp32c3: ['espressif32', 'esp32-c3-devkitm-1'],
  esp8266: ['espressif8266', 'nodemcuv2'],
};

/** Libraries PlatformIO must download, from the #include lines (Wire, SPI, EEPROM and SoftwareSerial come with the board). */
const PIO_LIBS: Record<string, string[]> = {
  'Servo.h': ['arduino-libraries/Servo'], 'ESP32Servo.h': ['madhephaestus/ESP32Servo'], 'SD.h': ['arduino-libraries/SD'],
  'LiquidCrystal.h': ['arduino-libraries/LiquidCrystal'], 'LiquidCrystal_I2C.h': ['marcoschwartz/LiquidCrystal_I2C'],
  'Adafruit_GFX.h': ['adafruit/Adafruit GFX Library', 'adafruit/Adafruit BusIO'], 'Adafruit_SSD1306.h': ['adafruit/Adafruit SSD1306'], 'Adafruit_SH110X.h': ['adafruit/Adafruit SH110X'],
};
export function platformioIni(boardId: string, code = ''): string {
  const [platform, board] = PIO_BOARDS[boardId] ?? PIO_BOARDS.uno;
  const libs = [...new Set([...code.matchAll(/#include\s*<([^>]+)>/g)].flatMap((m) => (/esp|s3/.test(boardId) && m[1] === 'SD.h' ? [] : PIO_LIBS[m[1]] ?? [])))];
  return ['; Généré par Arduino IDE ++. Ce fichier va à la racine du projet PlatformIO.', '', '[env:' + board + ']', 'platform = ' + platform, 'board = ' + board, 'framework = arduino', 'monitor_speed = 9600', ...(boardId === 'esp32' && code.includes('BluetoothSerial.h') ? [`board_build.partitions = ${code.includes('ArduinoOTA.h') ? 'min_spiffs' : 'huge_app'}.csv`] : []), ...(libs.length ? ['lib_deps =', ...libs.map((l) => '  ' + l)] : []), ''].join('\n');
}
/** src/main.cpp: the Arduino IDE adds Arduino.h and announces the functions by itself, PlatformIO does not. */
export function platformioMain(code: string): string {
  const heads = [...code.matchAll(/^((?:(?:static|unsigned|const)\s+)*[A-Za-z_]\w*[\s*&]+[A-Za-z_]\w*\s*\([^(){};=]*\))\s*\{/gm)].filter((m) => !/^(else|return|struct|class)\b/.test(m[1]) && !/\b(setup|loop|ISR)\s*\(/.test(m[1]));
  const at = code.search(/^(?:(?:static|unsigned|const)\s+)*[A-Za-z_]\w*[\s*&]+[A-Za-z_]\w*\s*\([^(){};=]*\)\s*\{/m);
  if (heads.length && at >= 0) code = code.slice(0, at) + heads.map((m) => m[1] + ';').join('\n') + '\n\n' + code.slice(at);
  return /#include\s*<Arduino\.h>/.test(code) ? code : '#include <Arduino.h>\n' + code;
}

export interface Unsupported {
  line: number;
  text: string;
  why: string;
}
export interface MicroPython {
  py: string;
  unsupported: Unsupported[];
}

type Line = [number, string]; // indentation level, text
interface Frame {
  kind: 'root' | 'setup' | 'loop' | 'func' | 'ctl';
  base: number; // indentation of the body of this frame, relative to its root
  body: Line[];
  // for an if/while/for block: where its lines go (the enclosing root), from which line, at which level
  owner?: Line[];
  start?: number;
  level?: number;
}
const hasCode = (lines: Line[]) => lines.some(([, t]) => !t.startsWith('#'));

// Arduino functions with no direct MicroPython equivalent here: the line is kept as a comment
const ARDUINO_ONLY: Record<string, string> = {
  analogRead: 'lecture analogique : utilise machine.ADC',
  analogWrite: 'sortie PWM : utilise machine.PWM',
  tone: 'son : utilise machine.PWM avec la fréquence voulue',
  noTone: 'son : utilise machine.PWM',
  map: 'pas de map() en MicroPython : écris la formule à la main',
  constrain: 'pas de constrain() : utilise min() et max()',
  random: 'nombre aléatoire : utilise urandom ou random',
  randomSeed: 'graine aléatoire : utilise random.seed()',
  attachInterrupt: 'interruption : utilise Pin.irq()',
  lcdEcrire: 'écran LCD : utilise une bibliothèque LCD pour MicroPython',
};
// Names the converter translates itself (or that Python has)
const KNOWN = new Set(['print', 'range', 'len', 'int', 'str', 'float', 'Pin', 'return', 'elif', 'if', 'while', 'for', 'not', 'and', 'or',
  'pinMode', 'digitalWrite', 'digitalRead', 'delay', 'delayMicroseconds', 'shiftOut', 'millis', 'micros', 'texte']);

const TYPES = 'unsigned long|unsigned int|int|long|float|double|bool|boolean|byte|char|short|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|word|size_t';

/** Split on a separator that is outside quotes, brackets and parentheses. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '"' && s[i - 1] !== '\\') quote = !quote;
    if (!quote) {
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === sep && depth === 0) {
        out.push(cur);
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

/** Apply a translation only to the parts of the text that are outside string literals. */
function outsideStrings(s: string, f: (part: string) => string): string {
  return s
    .split(/("(?:[^"\\]|\\.)*")/)
    .map((p, i) => (i % 2 ? p : f(p)))
    .join('');
}

// Integer division stays integer (C++ int / int) unless a float is involved
let floatNames = new Set<string>();

function expr(s: string): string {
  return outsideStrings(s, (p) => {
    let r = p
      .replace(/&&/g, ' and ')
      .replace(/\|\|/g, ' or ')
      .replace(/!(?!=)/g, 'not ')
      .replace(/\btrue\b/g, 'True')
      .replace(/\bfalse\b/g, 'False')
      .replace(/\bHIGH\b/g, '1')
      .replace(/\bLOW\b/g, '0')
      .replace(/\bmillis\(\)/g, 'time.ticks_ms()')
      .replace(/\bmicros\(\)/g, 'time.ticks_us()')
      .replace(/\bdigitalRead\(([^()]+)\)/g, 'pins[$1].value()')
      .replace(/\btexte\(/g, '(');
    const names = r.match(/[A-Za-z_]\w*/g) ?? [];
    const isFloat = /\d\.\d/.test(r) || names.some((x) => floatNames.has(x));
    if (!isFloat) r = r.replace(/(?<![/*])\/(?![/*=])/g, '//');
    return r;
  })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Why a C++ expression cannot be translated, or null. */
function blocker(s: string, userFuncs: Set<string>): string | null {
  const code = s.split(/"(?:[^"\\]|\\.)*"/).join('""'); // text of the string literals removed
  if (/\?|->|::|\bnew\b|\bsizeof\b|\bdelete\b|\((int|long|float|byte|char|String|unsigned[^)]*)\)/.test(code)) return 'syntaxe C++ sans équivalent direct (opérateur ?, cast de type…)';
  const call = /(?<![.\w])([A-Za-z_]\w*)\s*\(/g;
  for (let k = call.exec(code); k; k = call.exec(code)) {
    const name = k[1];
    if (ARDUINO_ONLY[name]) return ARDUINO_ONLY[name];
    if (!KNOWN.has(name) && !userFuncs.has(name)) return `fonction « ${name} » non prise en charge`;
  }
  // Serial.print/println are translated to print(): the object is not a method call to check
  if (/\.\s*(?!value\b|sleep)\w+\s*\(/.test(code.replace(/\bSerial\./g, ''))) return 'méthode d’objet non prise en charge';
  if (/\bA[0-5]\b/.test(code)) return 'broche analogique A0 à A5 : remplace-la par le numéro GPIO de ta carte MicroPython';
  return null;
}

/** A print argument: C++ joins text and numbers with +, Python needs str() around the numbers. */
function printArg(arg: string): string {
  const terms = splitTop(unwrap(arg), '+').map((x) => unwrap(x.trim()));
  if (terms.length === 1) return expr(terms[0]);
  return terms.map((x) => (x.startsWith('"') ? expr(x) : `str(${expr(x)})`)).join(' + ');
}

/** Remove parentheses that wrap the whole text: ((a + b)) → a + b. */
function unwrap(s: string): string {
  let t = s.trim();
  while (t.startsWith('(') && t.endsWith(')')) {
    let depth = 0;
    let wraps = true;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(') depth++;
      if (t[i] === ')') depth--;
      if (depth === 0 && i < t.length - 1) {
        wraps = false;
        break;
      }
    }
    if (!wraps) break;
    t = t.slice(1, -1).trim();
  }
  return t;
}

/** Convert the program generated by Arduino IDE ++ to MicroPython. */
export function toMicroPython(cpp: string): MicroPython {
  const rawLines = cpp.split('\n');
  const unsupported: Unsupported[] = [];
  const userFuncs = new Set<string>();
  floatNames = new Set<string>();
  let usesShift = false;
  for (const l of rawLines) {
    const m = /^\s*(?:void|int|long|float|bool|boolean|byte|char|String|double)\s+(\w+)\s*\(/.exec(l);
    if (m && m[1] !== 'setup' && m[1] !== 'loop') userFuncs.add(m[1]);
    const f = /^\s*(?:const\s+)?(?:float|double)\s+(\w+)/.exec(l);
    if (f) floatNames.add(f[1]);
  }

  const globals: Line[] = [];
  const setupBody: Line[] = [];
  const loopBody: Line[] = [];
  const funcs: { head: string; body: Line[] }[] = [];
  const stack: Frame[] = [{ kind: 'root', base: 0, body: globals }];

  // The innermost frame that is not an if/while/for block, and how deep the current line sits in the blocks
  const target = () => {
    let i = stack.length - 1;
    while (stack[i].kind === 'ctl') i--;
    return { root: stack[i], depth: stack.length - 1 - i };
  };
  const emit = (text: string) => {
    const { root, depth } = target();
    root.body.push([root.base + depth, text]);
  };
  const open = (kind: Frame['kind'], base: number, body: Line[] = []) => {
    if (kind !== 'ctl') return void stack.push({ kind, base, body });
    const { root, depth } = target();
    stack.push({ kind, base: 0, body: [], owner: root.body, start: root.body.length, level: root.base + depth + 1 });
  };
  // Closing a block: an empty Python block gets « pass », so the file stays valid
  const close = () => {
    const f = stack.pop();
    if (f?.kind === 'ctl' && !hasCode(f.owner!.slice(f.start!))) f.owner!.push([f.level!, 'pass']);
  };
  // A header that cannot be translated: « if False: » keeps the block valid and the program does not run it
  const blockedHeader = (n: number, text: string, why: string) => {
    emit('if False:  ' + report(n, text, why));
    open('ctl', 0);
  };
  const report = (n: number, text: string, why: string): string => {
    unsupported.push({ line: n, text, why });
    return '# NON CONVERTI (ligne ' + n + ') : ' + text + '  ← ' + why;
  };
  const paramNames = (params: string) => (params.trim() ? params.split(',').map((p) => p.trim().split(/\s+/).pop()).join(', ') : '');

  /** Translate one statement (without its final ';'). */
  function statement(s: string, n: number): string {
    let m: RegExpExecArray | null;
    const bl = blocker(s, userFuncs);
    if (bl) return report(n, s, bl);
    const decl = new RegExp(`^(?:const\\s+|static\\s+)?(?:${TYPES})\\s+(\\w+)(\\[\\s*\\d*\\s*\\])?\\s*(?:=\\s*(.+))?$`).exec(s);
    if (decl) {
      const [, name, arr, init] = decl;
      if (arr) {
        if (init) return `${name} = ${init.replace(/\{/g, '[').replace(/\}/g, ']')}`;
        return `${name} = [0] * ${/\d+/.exec(arr)?.[0] ?? '0'}`;
      }
      if (init) return `${name} = ${/^\{/.test(init) ? '[' + init.slice(1, -1) + ']' : expr(init)}`;
      const isStr = /^(?:const\s+)?(?:String|char)\b/.test(s);
      return `${name} = ${isStr ? "''" : /bool/.test(s) ? 'False' : '0'}`;
    }
    if ((m = /^pinMode\((.*)\)$/.exec(s))) {
      const [pinArg, modeArg] = splitTop(m[1], ',').map((x) => x.trim());
      const kind = ({ OUTPUT: 'Pin.OUT', INPUT: 'Pin.IN', INPUT_PULLUP: 'Pin.IN, Pin.PULL_UP' } as Record<string, string>)[modeArg];
      if (!kind) return report(n, s, 'mode de broche inconnu');
      const pin = expr(pinArg);
      return `pins[${pin}] = Pin(${pin}, ${kind})`;
    }
    if ((m = /^digitalWrite\((.*)\)$/.exec(s))) {
      const [pinArg, valArg] = splitTop(m[1], ',').map((x) => x.trim());
      const v = valArg === 'HIGH' ? '1' : valArg === 'LOW' ? '0' : `1 if (${expr(valArg)}) else 0`;
      return `pins[${expr(pinArg)}].value(${v})`;
    }
    if ((m = /^shiftOut\((.*)\)$/.exec(s))) {
      const a = splitTop(m[1], ',').map((x) => x.trim());
      if (a.length !== 4) return report(n, s, 'shiftOut attend 4 arguments');
      usesShift = true;
      return `shift_out(pins[${expr(a[0])}], pins[${expr(a[1])}], ${a[2] === 'MSBFIRST' ? 'True' : 'False'}, ${expr(a[3])})`;
    }
    if ((m = /^delay\((.+)\)$/.exec(s))) return `time.sleep_ms(${expr(m[1])})`;
    if ((m = /^delayMicroseconds\((.+)\)$/.exec(s))) return `time.sleep_us(${expr(m[1])})`;
    if (/^Serial\.begin\b/.test(s)) return '# Serial.begin : inutile en MicroPython';
    if ((m = /^Serial\.println\((.*)\)$/.exec(s))) return m[1].trim() ? `print(${printArg(m[1])})` : 'print()';
    if ((m = /^Serial\.print\((.+)\)$/.exec(s))) return `print(${printArg(m[1])}, end="")`;
    if (/^Serial\./.test(s)) return report(n, s, 'port série : utilise print()');
    // one-line if, without braces: « if (c) stmt; »
    if ((m = /^if\s*\((.*)\)\s+(.+)$/.exec(s))) {
      const bl2 = blocker(m[1], userFuncs);
      return bl2 ? report(n, s, bl2) : `if ${expr(m[1])}: ${statement(m[2].replace(/;$/, ''), n)}`;
    }
    if (/^(break|continue)$/.test(s)) return s;
    if ((m = /^return\s*(.*)$/.exec(s))) return m[1] ? `return ${expr(m[1])}` : 'return';
    if ((m = /^(\w+)\s*(\+\+|--)$/.exec(s))) return `${m[1]} ${m[2] === '++' ? '+=' : '-='} 1`;
    if ((m = /^(\w+)\s*([+\-*/]=)\s*(.+)$/.exec(s))) return `${m[1]} ${m[2]} ${expr(m[3])}`;
    if ((m = /^(\w+)\s*=\s*(.+)$/.exec(s))) return `${m[1]} = ${expr(m[2])}`;
    return expr(s);
  }

  rawLines.forEach((raw, idx) => {
    const n = idx + 1;
    // split off a // comment (not inside a string)
    let code = raw;
    let comment = '';
    const c = raw.indexOf('//');
    if (c >= 0 && (raw.slice(0, c).match(/"/g) ?? []).length % 2 === 0) {
      code = raw.slice(0, c);
      comment = raw.slice(c + 2).trim();
    }
    const t = code.trim();
    if (!t) {
      if (comment) emit('# ' + comment);
      return;
    }
    if (t.startsWith('#')) {
      const d = /^#define\s+(\w+)\s+(.+)$/.exec(t);
      if (d) emit(`${d[1]} = ${expr(d[2])}`);
      else if (!/^#include/.test(t)) emit(report(n, t, 'directive du préprocesseur'));
      return;
    }
    if (comment) emit('# ' + comment);

    // closing brace: the block ends; « } else { » opens the next branch
    if (t.startsWith('}')) {
      if (stack.length > 1) close();
      else return emit(report(n, t, 'accolade sans ouverture'));
      const rest = t.slice(1).trim();
      if (rest === '' || rest === ';') return;
      const e = /^else\s*(?:if\s*\((.*)\))?\s*\{$/.exec(rest);
      if (e) {
        if (e[1] === undefined) {
          emit('else:');
          open('ctl', 0);
        } else {
          const bl = blocker(e[1], userFuncs);
          if (bl) blockedHeader(n, t, bl);
          else {
            emit(`elif ${expr(e[1])}:`);
            open('ctl', 0);
          }
        }
        return;
      }
      return emit(report(n, t, 'fin de bloc non reconnue'));
    }
    const headVoid = /^void\s+(setup|loop)\s*\(\s*\)\s*\{$/.exec(t);
    if (headVoid) {
      if (headVoid[1] === 'setup') open('setup', 0, setupBody);
      else open('loop', 1, loopBody);
      return;
    }
    // a prototype (declaration without body): nothing to translate
    if (/^(?:void|int|long|float|bool|boolean|byte|char|String|double)\s+\w+\s*\(.*\)\s*;?$/.test(t)) return;

    // a function on one line, or a block
    const one = /^(?:void|int|long|float|bool|boolean|byte|char|String|double)\s+(\w+)\s*\((.*)\)\s*\{\s*(.*?)\s*\}$/.exec(t);
    if (one) {
      if (one[1] === 'texte') return; // helper for the LCD, not converted
      const ret = /^return\s*(.*);$/.exec(one[3]);
      const body: Line[] = [[1, ret ? `return ${expr(ret[1])}` : report(n, one[3], 'instruction sans équivalent direct')]];
      funcs.push({ head: `def ${one[1]}(${paramNames(one[2])}):`, body });
      return;
    }
    const fn = /^(?:void|int|long|float|bool|boolean|byte|char|String|double)\s+(\w+)\s*\((.*)\)\s*\{$/.exec(t);
    if (fn) {
      if (fn[1] === 'texte') {
        open('func', 1, []); // multi-line helper for the LCD: its body is dropped
        return;
      }
      const f = { head: `def ${fn[1]}(${paramNames(fn[2])}):`, body: [] as Line[] };
      funcs.push(f);
      open('func', 1, f.body);
      return;
    }
    const ctl = /^(if|while)\s*\((.*)\)\s*\{$/.exec(t);
    if (ctl) {
      const bl = blocker(ctl[2], userFuncs);
      if (bl) blockedHeader(n, t, bl);
      else {
        emit(`${ctl[1]} ${expr(ctl[2])}:`);
        open('ctl', 0);
      }
      return;
    }
    if (/^else\s*\{$/.test(t)) {
      emit('else:');
      open('ctl', 0);
      return;
    }
    const forLoop = /^for\s*\(\s*(?:int|long|unsigned int|unsigned long)?\s*(\w+)\s*=\s*([^;]+);\s*\1\s*(<=|<|>=|>)\s*([^;]+);\s*\1\s*(\+\+|--|\+=\s*1|-=\s*1)\s*\)\s*\{$/.exec(t);
    if (forLoop) {
      const [, v, start, op, end, step] = forLoop;
      const up = step.startsWith('+');
      const bl = blocker(start + end, userFuncs) ?? (up !== (op === '<' || op === '<=') ? 'boucle for qui ne suit pas un sens simple' : null);
      if (bl) return blockedHeader(n, t, bl);
      const stop = op === '<=' ? `(${expr(end)}) + 1` : op === '>=' ? `(${expr(end)}) - 1` : expr(end);
      emit(up ? `for ${v} in range(${expr(start)}, ${stop}):` : `for ${v} in range(${expr(start)}, ${stop}, -1):`);
      open('ctl', 0);
      return;
    }
    if (/\{$/.test(t)) return blockedHeader(n, t, 'bloc non pris en charge (do…while, struct…)');
    if (!t.endsWith(';')) return emit(report(n, t, 'ligne non reconnue'));
    emit(statement(t.slice(0, -1).trim(), n));
  });

  // Assemble: imports and helpers, globals, functions, setup, then loop() inside while True
  const render = (lines: Line[]) => lines.map(([ind, text]) => '    '.repeat(ind) + text);
  const withPass = (lines: Line[]) => (hasCode(lines) ? lines : [...lines, [1, 'pass'] as Line]);
  const out: string[] = [
    '# Programme MicroPython généré par Arduino IDE ++.',
    '# Vérifie les lignes marquées « NON CONVERTI » avant de téléverser.',
    'from machine import Pin',
    'import time',
    '',
    'pins = {}',
  ];
  if (usesShift) out.push('', 'def shift_out(data, clock, msb_first, value):', '    bits = range(7, -1, -1) if msb_first else range(8)', '    for i in bits:', '        data.value((value >> i) & 1)', '        clock.value(1)', '        clock.value(0)');
  out.push('', ...render(globals), '');
  for (const f of funcs) out.push(f.head, ...render(withPass(f.body)), '');
  out.push(...render(setupBody), '', 'while True:');
  out.push(...render(withPass(loopBody)));
  return { py: out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n', unsupported };
}
