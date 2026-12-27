/* « Dessiner un écran » : the C++ of a drawing made in the Studio becomes a file of the program (ecran.ino) and two calls. */
import { look, type Decl, type Files } from './lang';

export const DRAWN = 'ecran.ino', START = 'ecranDemarre', SHOW = 'ecranAffiche';
/** The program comes from the blocks: its screen is drawn there. */
export const fromBlocksNow = (text: string) => /^\s*\/\/ Code généré par (?:Blocs Arduino|Arduino IDE \+\+)/.test(text);
const tops = (text: string) => look(text).decls.filter((d) => !d.scope && !d.member);
const defines = (text: string) => [...text.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)/gm)].map((m) => m[1]);
export interface Var { name: string; text: boolean }
/** The values of the program that a screen can show. */
export function varsOf(files: Files): Var[] {
  const out = new Map<string, Var>();
  for (const [f, text] of Object.entries(files)) if (/\.ino$/.test(f) && f !== DRAWN) for (const d of tops(text)) {
    if (d.node.name !== 'Declaration') continue;
    const type = text.slice(d.node.from, d.from), after = /^\s*(.)/.exec(text.slice(d.to))?.[1] ?? '';
    // each name of « int a, b; » has the type of the line
    const t = /^(?:(?:static|volatile)\s+)*((?:unsigned |signed )?(?:int|long|short|char|float|double|bool|boolean|byte|word|String|u?int(?:8|16|32)_t|unsigned|size_t)(?: (?:int|long))*)\b/.exec(type)?.[1];
    if (!t || !/[=;,]/.test(after) || /[*&]\s*$/.test(type)) continue;
    out.set(d.name, { name: d.name, text: t === 'String' });
  }
  return [...out.values()];
}
const word = (text: string, from: string, to: string) => text.replace(new RegExp(`("(?:\\\\.|[^"\\\\\\n])*")|(?<![\\w])${from}(?!\\w)`, 'g'), (m, s) => s ?? to);
const body = (d: Decl) => { let n = d.node.lastChild; while (n && n.name !== 'CompoundStatement') n = n.prevSibling; return n ?? undefined; };
const fn = (text: string, name: string) => tops(text).find((d) => d.name === name && d.node.name === 'FunctionDefinition');
/** The file of the screen. `names`: name in the C++ of the blocks → variable of the program. */
export function screenFile(code: string, files: Files, main: string, names: Record<string, string>): { text: string; loop: boolean } {
  let t = code.replace(/^\s*\/\/ Code généré par (?:Blocs Arduino|Arduino IDE \+\+)[^\n]*\n+/, '').replace(/^\/\/ (?:empreinte|marque)[^\n]*\n/gim, '');
  const others = Object.entries(files).filter(([f]) => f !== DRAWN && /\.(ino|h|hpp)$/.test(f)).map(([, x]) => x);
  const taken = new Set(others.flatMap((x) => [...tops(x).map((d) => d.name), ...defines(x)]));
  // the variables of the program are already there
  for (const [c, name] of Object.entries(names)) {
    t = t.replace(new RegExp(`^[A-Za-z_][\\w ]*[ ]${c}(?: = [^;\\n]*)?;[ \\t]*\\n`, 'm'), '');
    if (c !== name) t = word(t, c, name);
  }
  const vars = new Set(Object.values(names));
  // a name that both have: the one of the screen changes
  for (const n of new Set([...tops(t).filter((d) => d.node.name !== 'Declaration' || !/^\s*(extern|enum\s+\w+\s*;)/.test(t.slice(d.node.from, d.to))).map((d) => d.name), ...defines(t)])) if (taken.has(n) && !vars.has(n) && n !== 'setup' && n !== 'loop') t = word(t, n, n + 'Ecr');
  if (others.some((x) => /\bSerial\s*\.\s*begin\s*\(/.test(x))) t = t.replace(/^[ \t]*Serial\.begin\([^\n]*\n/gm, '');
  const l = fn(t, 'loop'), lb = l && body(l), loop = !!lb && /\w/.test(t.slice(lb.from + 1, lb.to - 1).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''));
  if (l && !loop) t = t.slice(0, l.node.from) + t.slice(l.node.to);
  t = word(word(t, 'setup', START), 'loop', SHOW);
  // Arduino declares the functions before the first one of the whole program: too early for those that use a type of this file
  const all = tops(t), types = all.filter((d) => /^(StructSpecifier|ClassSpecifier|EnumSpecifier|UnionSpecifier|TypeDefinition)$/.test(d.node.name)).map((d) => d.name).concat([...t.matchAll(/^\s*(?:typedef\s+)?(?:struct|class|enum(?:\s+class)?|union)\s+(\w+)\s*[:{]/gm)].map((m) => m[1]));
  if (types.length) {
    const re = new RegExp(`\\b(${types.join('|')})\\b`), add: [number, string][] = [];
    for (const d of all) if (d.node.name === 'FunctionDefinition') {
      const b = body(d), head = b && t.slice(d.node.from, b.from).trim();
      if (head && re.test(head) && !/=/.test(head) && !t.includes(head + ';')) add.push([d.node.from, head + ';\n']);
    }
    for (const [at, s] of add.reverse()) { const line = t.lastIndexOf('\n', at - 1) + 1; t = t.slice(0, line) + s + t.slice(line); }
  }
  return { loop, text: `// L’écran, dessiné dans le Studio d’écran. Pour le changer : page Code, bouton « Écran ».\n// ${main} appelle ${START}()${loop ? ` et ${SHOW}()` : ''}.\n\n${t.trim()}\n` };
}
/** The calls in setup() and in loop(); undefined when one of the two is missing. */
export function withCalls(text: string, loop: boolean): string | undefined {
  for (const [where, call, on] of [['loop', SHOW, loop], ['setup', START, true]] as const) {
    const line = new RegExp(`^[ \\t]*${call}\\s*\\(\\s*\\)\\s*;[^\\n]*\\n?`, 'gm');
    if (!on) { text = text.replace(line, ''); continue; }
    if (new RegExp(`(?<!\\w)${call}\\s*\\(`).test(text.replace(/\/\/[^\n]*/g, ''))) continue;
    const d = fn(text, where), b = d && body(d);
    if (!b) return undefined;
    const end = b.to - 1, lineAt = text.lastIndexOf('\n', end - 1) + 1, alone = !text.slice(lineAt, end).trim();
    text = alone && lineAt > b.from ? text.slice(0, lineAt) + `  ${call}();\n` + text.slice(lineAt) : text.slice(0, end).trimEnd() + `\n  ${call}();\n` + text.slice(end);
  }
  return text;
}
/** A library that also drives a screen: two drivers for the same screen disturb each other. */
export const otherScreen = (files: Files) => Object.entries(files).filter(([f]) => f !== DRAWN).map(([, t]) => /^\s*#\s*include\s*[<"]((?:Adafruit_(?:SSD1306|SH110X|ST77\w+|ILI9341|GC9A01A)|U8g2lib|U8x8lib|TFT_eSPI|LiquidCrystal\w*|LovyanGFX)\.h)[>"]/m.exec(t)?.[1]).find(Boolean);
