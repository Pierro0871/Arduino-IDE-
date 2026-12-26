/* « Essayer »: one function, some lines or one calculation, played alone in the simulation: what it gives, its time, what it changed. */
import type { SyntaxNode } from '@lezer/common';
import { look, type Decl } from './lang';
import { extract } from './refactor';

export interface Input { name: string; type: string; value: string; ref: boolean }
export interface Trial { title: string; inputs: Input[]; /** the program to play, `n` times */ code(values: string[], n: number, before: boolean): string; lines: number }
export interface Outcome { value?: string; time?: number; said: string; changed: { name: string; was: string; now: string }[]; pins: { pin: string; out: boolean; high: boolean }[]; done: boolean }
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };
const SIMPLE = /^\s*(?:(?:static|volatile|unsigned|signed)\s+)*(?:int|long|short|char|bool|boolean|byte|word|float|double|String|size_t|unsigned|u?int(?:8|16|32)_t)(?:\s+(?:int|long|char|short))*\s*$/;
/** A likely value for a type, when the program gives none. */
const usual = (type: string) => (/\bString\b|char\s*(const\s*)?\*/.test(type) ? '"test"' : /\b(bool|boolean)\b/.test(type) ? 'true' : /\b(float|double)\b/.test(type) ? '1.0' : /\bchar\b/.test(type) ? "'a'" : '1');
function inputOf(p: string, first = ''): Input | string {
  const m = /^\s*(.*?[\s*&])(\w+)\s*(\[[^\]]*\])?\s*(?:=\s*([\s\S]+))?$/.exec(p);
  if (!m) return 'Je ne sais pas remplir « ' + p.trim() + ' ».';
  const type = m[1].trim(), ref = /&$/.test(type);
  if (m[3] || (/^(const\s+)?[A-Z]\w*\s*[&*]/.test(type) && !/\bString\b/.test(type)) || (/\*$/.test(type) && !/char/.test(type))) return `« ${m[2]} » (${type}${m[3] ?? ''}) ne peut pas s’écrire à la main : essaie plutôt des lignes qui l’appellent.`;
  return { name: m[2], type: type.replace(/\s*&$/, '').replace(/^const\s+(?!char)/, ''), value: (first || m[4] || usual(type)).trim(), ref };
}
const split = (s: string) => { const o: string[] = []; let d = 0, q = '', a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) o.push(s.slice(a, i)), (a = i + 1); } o.push(s.slice(a)); return o.map((x) => x.trim()).filter(Boolean); };
const plainValue = (s: string) => /^(-?[\d.]+[fFuUlL]*|0x[\da-f]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|true|false|HIGH|LOW|A\d+|LED_BUILTIN)$/i.test(s);

/** What the cursor or the selection means: a string says why it cannot be tried. */
export function trial(text: string, from: number, to: number): Trial | string {
  const seen = look(text), globals = seen.decls.filter((d) => !d.scope && !d.member), fn = (n: string) => globals.find((d) => d.name === n && d.node.name === 'FunctionDefinition');
  if (!/\bloop\s*\(/.test(text) || !fn('setup') || !fn('loop')) return 'Il faut un programme avec setup() et loop().';
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /[\s;]/.test(text[to - 1])) to--;
  const picked = text.slice(from, to);
  let title = '', call = '', extra = '', inputs: (Input | string)[] = [];
  const locals = (a: number, b: number) => { const o = new Map<string, Decl>(); for (const u of seen.uses) if (!u.field && u.from >= a && u.to <= b) { const d = seen.decls.filter((x) => x.name === u.name && x.scope && x.scope[0] <= u.from && u.to <= x.scope[1] && x.from < a).pop(); if (d) o.set(d.name, d); } return o; };
  const firstOf = (d: Decl) => { const v = /^\s*=\s*([^;,]+)[;,]/.exec(text.slice(d.to, d.to + 200))?.[1].trim() ?? ''; return plainValue(v) ? v : ''; };
  const word = from === to ? seen.uses.find((u) => u.from <= from && from <= u.to && !u.field && fn(u.name)) : undefined, own = word ? fn(word.name) : from === to ? globals.find((d) => d.node.name === 'FunctionDefinition' && d.node.from <= from && from <= d.node.to) : fn(picked);
  if (own) {
    // a function: the values of a call of the program are the first proposed
    const open = text.indexOf('(', own.to), list = split(paren(text, open)), used = seen.uses.find((u) => u.name === own.name && u.from !== own.from && /^\s*\(/.test(text.slice(u.to))), vals = used ? split(paren(text, text.indexOf('(', used.to))) : [];
    title = `${own.name}(${list.length ? '…' : ''})`, (call = own.name), (inputs = list.filter((p) => p !== 'void').map((p, i) => inputOf(p, plainValue(vals[i] ?? '') ? vals[i] : '')));
  } else if (from === to) return 'Place le curseur dans une fonction, ou choisis des lignes.';
  else {
    const n = seen.tree.resolveInner(from, 1);
    let e: SyntaxNode | null = n;
    while (e && !(e.from === from && e.to === to && /Expression$|^Identifier$|^Number$/.test(e.name)) && e.from >= from) e = e.parent;
    if (e && e.from === from && e.to === to && !/^(Assignment|Update)Expression$/.test(e.name)) {
      const l = locals(from, to);
      title = picked.replace(/\s+/g, ' '), (inputs = [...l.values()].map((d) => { const head = text.slice(d.node.from, d.from).replace(/\bstatic\s+/g, ''); return /\bauto\b/.test(head) || /^\s*\[/.test(text.slice(d.to)) ? `« ${d.name} » ne peut pas s’écrire à la main : choisis les lignes entières.` : inputOf(`${/^\s*[\w\s]*\w/.exec(head)?.[0] ?? head} ${d.name}`, firstOf(d)); })), (extra = picked);
    } else {
      const f = extract(text, from, Math.min(text.length, to + 1), 'essaiLignes', true);
      if (typeof f === 'string') return f;
      const def = f.changes.find((c) => /^\s*void \w+\(/.test(c.insert))!.insert, name = /void (\w+)\(/.exec(def)![1], params = split(paren(def, def.indexOf('(')));
      title = picked.includes('\n') ? `${picked.split('\n').length} lignes` : picked.replace(/\s+/g, ' '), (call = name), (extra = def), (inputs = params.map((p) => { const nm = /(\w+)\s*(\[[^\]]*\])*$/.exec(p)![1], d = locals(from, to).get(nm); return inputOf(p, d ? firstOf(d) : ''); }));
    }
  }
  const no = inputs.find((x) => typeof x === 'string');
  if (typeof no === 'string') return no;
  const ins = inputs as Input[], watched = globals.filter((d) => d.node.name === 'Declaration' && SIMPLE.test(text.slice(d.node.from, d.from)) && !/^\s*[([]/.test(text.slice(d.to))).slice(0, 24).map((d) => d.name);
  const places = seen.uses.filter((u) => !u.field && (u.name === 'setup' || u.name === 'loop')).sort((a, b) => b.from - a.from);
  let base = text;
  for (const u of places) base = base.slice(0, u.from) + (u.name === 'setup' ? 'essaiSetup' : 'essaiLoop') + base.slice(u.to);
  if (call === 'setup' || call === 'loop') call = call === 'setup' ? 'essaiSetup' : 'essaiLoop';
  return { title, inputs: ins, lines: text.split('\n').length, code: (values, n, before) => {
    const args = ins.map((x) => 'essai_' + x.name), expr = call ? `${call}(${args.join(', ')})` : `(${extra})`;
    const decl = ins.map((x, i) => `  ${x.type} ${call ? 'essai_' : ''}${x.name} = ${values[i]?.trim() || x.value};`).join('\n');
    // the pins are read in the registers of the simulated chip
    return `${base}
${call ? extra : ''}
namespace essai {
struct Fin {};
unsigned long fin;
template <class T> void operator,(const T &x, Fin) { fin = micros(); Serial.print(F("\\x02=")); Serial.print(x); Serial.print(F("\\x03")); }
template <class T> void dit(const __FlashStringHelper *n, const T &x) { Serial.print(F("\\x02")); Serial.print(n); Serial.print(F(":")); Serial.print(x); Serial.print(F("\\x03")); }
inline void broches(const __FlashStringHelper *n) {
  Serial.print(F("\\x02")); Serial.print(n); Serial.print(F(":"));
  for (uint8_t p = 0; p < NUM_DIGITAL_PINS; p++) { uint8_t m = digitalPinToBitMask(p), o = digitalPinToPort(p); if (o) Serial.print((*portModeRegister(o) & m) ? ((*portOutputRegister(o) & m) ? F("H") : F("L")) : F("-")); else Serial.print(F("-")); }
  Serial.print(F("\\x03"));
}
}
void essaiVals(bool apres) {${watched.map((w) => `\n  essai::dit(apres ? F("b${w}") : F("a${w}"), ${w});`).join('')}
}
void setup() {
${before && call !== 'essaiSetup' ? '  essaiSetup();\n' : ''}  Serial.begin(115200);
  for (int essaiTour = 0; essaiTour < ${Math.max(1, Math.min(50, n | 0))}; essaiTour++) {
${decl}
    Serial.print(F("\\x02[\\x03"));
    essaiVals(false);${ins.filter((x) => x.ref && call).map((x) => `\n    essai::dit(F("a${x.name}"), essai_${x.name});`).join('')}
    essai::broches(F("<")); Serial.flush();
    essai::fin = 0;
    unsigned long essaiT = micros();
    ${expr}, essai::Fin();
    if (!essai::fin) essai::fin = micros();
    essaiT = essai::fin - essaiT;
    essai::dit(F("~"), essaiT);
    essaiVals(true);${ins.filter((x) => x.ref && call).map((x) => `\n    essai::dit(F("b${x.name}"), essai_${x.name});`).join('')}
    essai::broches(F(">"));
    Serial.print(F("\\x02]\\x03"));
  }
}
void loop() {}
`;
  } };
}
function paren(s: string, open: number): string { let d = 0; for (let i = open; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && !--d) return s.slice(open + 1, i); } return ''; }

/** What the program told, up to now: one outcome by turn. */
export function outcomes(raw: string): Outcome[] {
  const out: Outcome[] = [], was = new Map<string, string>();
  let o: Outcome | undefined, before = '';
  for (const p of raw.split(/(\x02[^\x03]*\x03)/)) {
    if (p[0] !== '\x02') { if (o && !o.done) o.said += p.replace(/\x02[\s\S]*/, ''); continue; }
    const s = p.slice(1, -1), k = s[0], i = s.indexOf(':'), v = s.slice(i + 1);
    if (k === '[') was.clear(), out.push((o = { said: '', changed: [], pins: [], done: false }));
    else if (!o) continue;
    else if (k === ']') o.done = true;
    else if (k === '=') o.value = s.slice(1);
    else if (k === '~') o.time = Number(v);
    else if (k === 'a') was.set(s.slice(1, i), v);
    else if (k === 'b') { const n = s.slice(1, i); if (was.get(n) !== v) o.changed.push({ name: n, was: was.get(n) ?? '', now: v }); }
    else if (k === '<') before = v;
    else if (k === '>') [...v].forEach((c, q) => { if (c !== before[q]) o!.pins.push({ pin: String(q), out: c !== '-', high: c === 'H' }); });
  }
  return out;
}
/** 1234 µs → 1,23 ms */
export const timeText = (us: number) => (us < 1000 ? `${us} µs` : us < 1e6 ? `${+(us / 1000).toPrecision(3)} ms` : `${+(us / 1e6).toPrecision(3)} s`).replace('.', ',');
