/* « Ranger en plusieurs fichiers »: the functions of a long program go in tabs (écran, moteurs, capteurs…). The tabs are .ino files: Arduino puts them after the main one, nothing else changes. */
import type { SyntaxNode } from '@lezer/common';
import { look, type Files } from './lang';
import { blocksOf } from './past';

/** What each file is about: the words of its functions, and the types of the objects that they use. */
const THEMES: [string, RegExp, RegExp][] = [
  ['ecran', /ecran|écran|affich|dessin|menu|page|display|oled|lcd|tft|screen|draw/i, /SSD1306|SH110|U8G2|U8X8|LiquidCrystal|TFT_eSPI|Adafruit_(ST77|ILI|GFX|GC9)|TM1637|MAX72|LedControl|LGFX|Arduino_GFX/],
  ['moteurs', /moteur|motor|servo|avance|recule|tourne|roue|vitesse|bras|pompe/i, /Servo|Stepper|AFMotor|PWMServoDriver|L298/],
  ['capteurs', /capteur|sensor|mesure|lire|lecture|temperature|température|humidit|distance|lumi|ultrason|sonde/i, /DHT|DallasTemperature|OneWire|BMP|BME|MPU|VL53|HCSR04|HX711|RTC_|NewPing/],
  ['wifi', /wifi|web|reseau|réseau|serveur|server|http|mqtt|blynk|telegram|bluetooth|page_?web/i, /WiFi|WebServer|HTTPClient|PubSubClient|AsyncWeb|BluetoothSerial|BLE|UniversalTelegram/],
  ['son', /son$|^son|buzzer|musique|melodie|mélodie|bip|joue|sound|tone/i, /DFRobotDFPlayer|Audio|MP3/],
  ['lumieres', /led|ruban|couleur|lumiere|neopixel|clignot|arcenciel/i, /NeoPixel|CRGB|FastLED/],
  ['boutons', /bouton|button|clavier|manette|joystick|telecommande|commande|touche/i, /Keypad|IRrecv|Bounce|OneButton|RotaryEncoder/],
  ['memoire', /sauve|enregistre|charge|memoire|mémoire|eeprom|carte_?sd|fichier/i, /Preferences|EEPROM|SDClass|LittleFS|SPIFFS/],
];
const CALLS: [string, RegExp][] = [['wifi', /\b(WiFi|server|http|client|mqtt)\s*\./], ['son', /\b(tone|noTone)\s*\(/], ['memoire', /\b(EEPROM|SD|LittleFS|SPIFFS|prefs|preferences)\s*\./], ['capteurs', /\b(pulseIn|analogRead)\s*\(/], ['moteurs', /\b(ledcWrite|analogWrite)\s*\(/], ['lumieres', /\bFastLED\s*\./], ['boutons', /\bdigitalRead\s*\(/]];
export interface Piece { name: string; from: number; to: number; lines: number; to_: string; why?: string }
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };
/** The functions that can move, each with the file where it fits; the others with the reason why they stay. */
export function pieces(text: string): Piece[] {
  const { decls } = look(text), objects = decls.filter((d) => !d.scope && !d.member && d.node.name === 'Declaration').map((d) => ({ name: d.name, type: text.slice(d.node.from, d.from) })), out: Piece[] = [];
  // between #if and #endif, a function may not exist: it stays with its condition
  const cond: [number, number][] = [], open: number[] = [];
  for (const m of text.matchAll(/^[ \t]*#[ \t]*(if|ifdef|ifndef|endif)\b.*$/gm)) if (m[1] === 'endif') { const a = open.pop(); if (a !== undefined) cond.push([a, m.index! + m[0].length]); } else open.push(m.index!);
  const twice = new Map<string, number>();
  for (const d of decls) if (d.node.name === 'FunctionDefinition' && !d.scope && !d.member) twice.set(d.name, (twice.get(d.name) ?? 0) + 1);
  for (const [name, b] of blocksOf(text)) {
    const code = text.slice(b.from, b.to), node = decls.find((d) => d.name === name && d.node.name === 'FunctionDefinition' && !d.scope && !d.member)!.node, head = text.slice(node.from, kids(node).find((c) => c.name === 'CompoundStatement')?.from ?? node.to);
    const why = /^(setup|loop)$/.test(name) ? 'Toujours dans le fichier principal' : cond.some(([x, y]) => x < b.from && b.to < y) ? 'Entre #if et #endif' : node.parent?.name !== 'Program' ? 'Liée à ce qui l’entoure' : twice.get(name)! > 1 ? 'Plusieurs fonctions ont ce nom' : /\(.*=.*\)/s.test(head) ? 'Une de ses valeurs est facultative' : /\bauto\b/.test(head) ? 'Son type est deviné' : undefined;
    const score = new Map<string, number>(), add = (k: string, n: number) => score.set(k, (score.get(k) ?? 0) + n);
    for (const [k, words, types] of THEMES) {
      if (words.test(name)) add(k, 3);
      for (const o of objects) if (types.test(o.type)) { const n = [...code.matchAll(new RegExp(`\\b${o.name}\\b`, 'g'))].length; if (n) add(k, Math.min(4, 1 + n)); }
    }
    for (const [k, re] of CALLS) if (re.test(code)) add(k, 1);
    const best = [...score].sort((x, y) => y[1] - x[1])[0];
    out.push({ name, ...b, lines: code.split('\n').length, to_: why ? '' : best?.[0] ?? '', ...(why ? { why } : {}) });
  }
  // a file for one tiny function is not tidier
  for (const [k] of THEMES) { const l = out.filter((p) => p.to_ === k); if (l.length === 1 && l[0].lines < 6) l[0].to_ = ''; }
  return out.sort((a, b) => a.from - b.from);
}
/** The files after the tidying: name → text. Nothing is lost: each function is in one file, as it was. */
export function split(files: Files, main: string, list: Piece[]): Files {
  const text = files[main], out: Files = {}, moved = list.filter((p) => p.to_ && !p.why).sort((a, b) => a.from - b.from);
  let rest = '', at = 0;
  for (const p of moved) {
    const f = p.to_ + '.ino', body = text.slice(p.from, p.to);
    out[f] = (out[f] ?? (files[f] ? files[f].trimEnd() + '\n' : '')) + (out[f] || files[f] ? '\n' : '') + body + '\n';
    // what follows on the same line (a comment) stays with it; the empty lines that it leaves go away
    rest += text.slice(at, p.from), at = p.to;
    const gap = /^[ \t]*\n(?:[ \t]*\n)*/.exec(text.slice(at));
    if (gap) at += gap[0].length;
  }
  out[main] = moved.length ? (rest + text.slice(at)).trimEnd() + '\n' : text;
  return out;
}
/** Letters, digits and _: what every computer accepts. */
export const fileName = (s: string) => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.ino$/i, '').replace(/\W+/g, '_').slice(0, 30);
/** The names of the files in English. */
export const ENGLISH: Record<string, string> = { ecran: 'screen', moteurs: 'motors', capteurs: 'sensors', wifi: 'network', son: 'sound', lumieres: 'lights', boutons: 'buttons', memoire: 'storage' };
