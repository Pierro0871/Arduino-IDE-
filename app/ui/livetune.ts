/* « Réglages en direct »: some numbers of the program become sliders while it runs on the real board. The project is not touched:
 * a copy is sent, where each chosen number is read from a table that the computer can change. No window here: check.mjs plays it. */
import type { SyntaxNode } from '@lezer/common';
import { look, type Files } from './lang';
import { thingAt } from './tune';

export interface Pick { file: string; line: number; from: number; to: number; text: string; value: number; say: string; kind: 'define' | 'global' | 'here'; name?: string; min: number; max: number; step: number }
const NUMBER = /^(?:(?:static|const|volatile|unsigned|signed)\s+)*(?:int|long|float|double|byte|word|short|size_t|u?int(?:8|16|32)_t|unsigned)(?:\s+(?:int|long|short))*$/;
const rx = (s: string) => s.replace(/\W/g, '\\$&');
/** Without its texts and comments, at the same places. */
const bare = (t: string) => t.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/.*|\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' '));
/** The compiler needs this name before the program runs (size of a table, « case », #if, template): it must stay a constant. */
function fixed(all: string, name: string): boolean {
  const n = `\\b${rx(name)}\\b`;
  return new RegExp(`\\[[^\\]\\n]*${n}[^\\]\\n]*\\]|\\bcase\\s[^:\\n]*${n}|^\\s*#\\s*(?:if|elif)\\b.*${n}|<[^<>;(){}\\n]*${n}[^<>;(){}\\n]*>\\s*[\\w(]|\\bconstexpr\\b.*${n}|\\bstatic_assert\\b.*${n}|\\benum\\b[^}]*${n}`, 'm').test(all);
}
const up = (n: SyntaxNode | null, what: RegExp) => { for (let p = n; p; p = p.parent) if (what.test(p.name)) return p; return null; };
const nameOf = (f: SyntaxNode, t: string) => /([A-Za-z_]\w*)\s*\([^()]*(?:\([^()]*\)[^()]*)*\)[^(){}]*$/.exec(t.slice(f.from, f.getChild('CompoundStatement')?.from ?? f.to))?.[1] ?? '';
/** A wire goes there: it does not move while the program runs. */
const isPin = (all: string, name: string) => new RegExp(`\\b(?:pinMode|digitalWrite|digitalRead|analogWrite|analogRead|tone|noTone|attach|pulseIn|ledcAttach\\w*|attachInterrupt|shiftOut|shiftIn)\\s*\\(\\s*${rx(name)}\\b`).test(all);
/** Is this name used by what plays again and again, and not only once at the start? */
function replayed(files: Files, name: string): boolean {
  return Object.values(files).some((t) => look(t).uses.some((u) => {
    if (u.name !== name || u.field) return false;
    const f = up(look(t).tree.resolveInner(u.from, 1), /^FunctionDefinition$/);
    return !!f && nameOf(f, t) !== 'setup';
  }));
}
/** The numbers of the sketch that can move while it runs. */
export function movable(files: Files, main: string): Pick[] {
  const all = Object.values(files).map(bare).join('\n'), out: Pick[] = [], inos = Object.keys(files).filter((f) => /\.ino$/i.test(f)).sort((a, b) => (a === main ? -1 : b === main ? 1 : a.localeCompare(b)));
  for (const file of inos) {
    const text = files[file], clean = bare(text), lineAt = (p: number) => text.slice(0, p).split('\n').length, seen = new Set<number>();
    const add = (pos: number, kind: Pick['kind'], name?: string, low = false) => {
      const th = thingAt(text, pos);
      if (!th || th.kind !== 'number' || th.min === undefined || th.max === undefined || seen.has(th.from)) return;
      const value = Number(th.text.replace(/f$/i, ''));
      if (!Number.isFinite(value) || Math.abs(value) > 1e7 || (name && (fixed(all, name) || isPin(all, name)))) return;
      seen.add(th.from);
      out.push({ file, line: lineAt(th.from), from: th.from, to: th.to, text: th.text, value, say: (kind !== 'here' && name) || th.say || 'Valeur', kind, name, min: low ? Math.max(th.min, Math.min(value, th.step ?? 1)) : th.min, max: th.max, step: th.step ?? 1 });
    };
    for (const m of clean.matchAll(/^([ \t]*#[ \t]*define[ \t]+(\w+)[ \t]+)\(?(-?\d+(?:\.\d+)?f?)\)?[ \t]*$/gim)) if (replayed(files, m[2])) add(m.index! + m[0].indexOf(m[3], m[1].length) + (m[3][0] === '-' ? 1 : 0), 'define', m[2], divides(all, m[2]));
    look(text).tree.iterate({ enter: (r) => {
      if (r.name !== 'Number' || /^0[xXbB]/.test(text.slice(r.from, r.to))) return;
      if (up(r.node, /^(ArrayDeclarator|TemplateArgumentList|EnumSpecifier|BitfieldClause|InitializerList|StaticAssertDeclaration|AsmStatement|GnuAsmStatement|SubscriptOperator|PreprocDirective|OptionalParameterDeclaration|ERROR|⚠)$/)) return;
      for (let c: SyntaxNode = r.node, p = c.parent; p; c = p, p = p.parent) {
        if (p.name === 'CaseStatement' && !/Statement$/.test(c.name)) return;
        if (p.name === 'ForStatement' && !/Statement$/.test(c.name)) return; // how many times: often the size of a table
        if (p.name === 'SubscriptExpression' && p.firstChild?.from !== c.from) return;
        if (/^(Struct|Class|Union)Specifier$/.test(p.name)) return;
      }
      const f = up(r.node, /^FunctionDefinition$/), d = up(r.node, /^Declaration$/), start = d && text.slice(d.from, d.to);
      if (!f) {
        // a variable of the whole program: « int vitesse = 100; », alone in its declaration
        const m = start && /^([\w \t]+?)\s*\b(\w+)\s*=\s*-?\s*[\d.]+f?\s*;$/i.exec(start.trim());
        if (m && NUMBER.test(m[1].trim()) && replayed(files, m[2]) && !selfMade(all, m[2])) add(r.from, 'global', m[2], divides(all, m[2]));
        return;
      }
      if (nameOf(f, text) === 'setup' || (start && /^\s*(static|constexpr)\b|\bstatic\b/.test(start))) return;
      const local = start && /\b(\w+)\s*=\s*-?\s*$/.exec(text.slice(d!.from, r.from))?.[1];
      if (local && fixed(all, local)) return;
      const before = clean.slice(Math.max(0, r.from - 60), r.from), num = Number(text.slice(r.from, r.to).replace(/[uUlLfF]+$/, ''));
      if (/[uUlL]$/.test(text.slice(r.from, r.to))) return;
      if (/\b(?:print|println|printf|pinMode|digitalWrite|digitalRead|attachInterrupt|bitRead|bitSet|bitClear)\s*\([^()]*$/.test(before) || /\b(?:analogWrite|analogRead|tone|noTone|attach|pulseIn|ledc\w*|shiftOut|shiftIn)\s*\(\s*$/.test(before) || (!start && (num === 0 || num === 1))) return;
      add(r.from, 'here', undefined, /[/%]\s*$/.test(before));
    } });
  }
  // what has a name first, then the waits, then the rest: in the order of the program
  const rank = (p: Pick) => (p.kind !== 'here' ? 0 : /ms$/.test(p.say) ? 1 : 2);
  return out.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
}
/** The program changes it by itself (a counter, a time): it is not a setting. Its declaration counts for one. */
const selfMade = (all: string, name: string) => (all.match(new RegExp(`\\b${rx(name)}\\b\\s*(?:[-+*/%&|^]?=(?!=)|\\+\\+|--)|(?:\\+\\+|--)\\s*${rx(name)}\\b`, 'g')) ?? []).length > 1;
/** Dividing by zero stops a board: such a number does not go down to 0. */
const divides = (all: string, name: string) => new RegExp(`[/%]\\s*\\(?\\s*${rx(name)}\\b`).test(all);

export const HEADER = 'reglage_direct.h';
export const MOST = 24;
/** The speed of the program, or the one we give when it does not speak. */
export const baudOf = (files: Files) => { const all = Object.values(files).map(bare).join('\n'), m = /\bSerial\s*\.\s*begin\s*\(\s*(\w+)/.exec(all), v = m && (/^\d+$/.test(m[1]) ? m[1] : new RegExp(`\\b${m[1]}\\b\\s*=?\\s*\\(?(\\d+)`).exec(all)?.[1]); return m ? Number(v) || 0 : 115200; };
const markOf = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0) || 1; };

/** The copy that is sent. `shift`: how many lines were added at the top of the main file. */
export function direct(files: Files, main: string, picks: Pick[], esp: boolean): { files: Files; mark: number; shift: number; baud: number } | { why: string } {
  const text0 = files[main] ?? '', all = Object.values(files).map(bare).join('\n'), out: Files = { ...files }, baud = baudOf(files);
  if (!/\bvoid\s+loop\s*\(/.test(all) || !/\bvoid\s+setup\s*\(/.test(all)) return { why: 'Il faut un programme avec setup() et loop().' };
  if (!baud) return { why: 'La vitesse de Serial.begin(…) n’a pas été trouvée : écris un nombre, par exemple 115200.' };
  const wide = (p: Pick) => (/\.|f$/i.test(p.text) ? 'float' : esp || Math.max(Math.abs(p.min), Math.abs(p.max)) <= 32767 ? 'int' : 'long');
  const cuts = new Map<string, { from: number; to: number; insert: string }[]>(), cut = (f: string, from: number, to: number, insert: string) => void cuts.set(f, [...(cuts.get(f) ?? []), { from, to, insert }]);
  const once = new Set<string>();
  picks.forEach((p, i) => {
    if (p.kind !== 'global') return cut(p.file, p.from, p.to, `((${wide(p)})reglage[${i}])`);
    // the variable itself is changed: it must not be a constant any more
    const t = files[p.file], l = t.lastIndexOf('\n', p.from - 1) + 1, c = /\bconst\b/.exec(t.slice(l, p.from));
    if (c && !once.has(p.file + l)) once.add(p.file + l), cut(p.file, l + c.index, l + c.index + 5, '     ');
  });
  // right at the beginning of loop() and setup(), on the same lines
  for (const f of Object.keys(files)) if (/\.ino$/i.test(f)) {
    const c = bare(files[f]);
    for (const [fn, what] of [['loop', 'reglageTour();'], ['setup', `reglageDepart();${/\bSerial\s*\.\s*begin\s*\(/.test(all) ? '' : ` Serial.begin(${baud});`}`]] as const) {
      const m = new RegExp(`\\bvoid\\s+${fn}\\s*\\(\\s*(?:void)?\\s*\\)\\s*\\{`).exec(c);
      if (m) cut(f, m.index + m[0].length, m.index + m[0].length, ' ' + what);
    }
  }
  // the last #include brings ours: the lines keep their numbers
  let depth = 0, pos = 0, last: { from: number; to: number; text: string } | null = null;
  for (const l of bare(text0).split('\n')) {
    if (/^\s*#\s*if/.test(l)) depth++; else if (/^\s*#\s*endif/.test(l)) depth--;
    else if (!depth && /^\s*#\s*include\b/.test(l)) last = { from: pos, to: pos + l.length, text: text0.slice(pos, pos + l.length) };
    pos += l.length + 1;
  }
  const shift = last ? 0 : 1;
  if (last) cut(main, last.from, last.to, `#include "${HEADER}"`); else cut(main, 0, 0, `#include "${HEADER}"\n`);
  for (const [f, l] of cuts) out[f] = l.sort((a, b) => b.from - a.from || b.to - a.to).reduce((t, x) => t.slice(0, x.from) + x.insert + t.slice(x.to), files[f]);
  const mark = markOf(Object.values(out).join('\n') + picks.map((p) => p.text).join()), listens = /\bSerial\s*\.\s*(?:available\b(?!ForWrite)|read|peek|parse|find|setTimeout)|\bserialEvent\b/.test(all);
  out[HEADER] = runtime(last?.text.trim() ?? '', picks, mark, listens, esp);
  out[main] = out[main].replace(/\s*$/, '\n') + `
void reglagePoser(uint8_t i, float v) {
  reglage[i] = v;
  switch (i) {
${picks.map((p, i) => (p.kind === 'global' ? `    case ${i}: ${p.name} = v; break;\n` : '')).join('')}    default: break;
  }
}
float reglageLu(uint8_t i) {
  switch (i) {
${picks.map((p, i) => (p.kind === 'global' ? `    case ${i}: return ${p.name};\n` : '')).join('')}    default: return reglage[i];
  }
}
`;
  return { files: out, mark, shift, baud };
}
const runtime = (inc: string, picks: Pick[], mark: number, listens: boolean, esp: boolean) => `#pragma once
#include <Arduino.h>
${inc}
// Réglages en direct : l'ordinateur change ces nombres pendant que le programme tourne (copie d'essai, pas ton projet)
float reglage[] = {${picks.map((p) => p.value).join(', ') || '0'}};
void reglagePoser(uint8_t i, float v);
float reglageLu(uint8_t i);
decltype(Serial) &reglageVraie = Serial;
void reglageDit(char genre, uint8_t n, float v, bool entier) {
  reglageVraie.write((uint8_t)2);
  reglageVraie.write((uint8_t)genre);
  reglageVraie.write((uint8_t)"0123456789ABCDEF"[n >> 4]);
  reglageVraie.write((uint8_t)"0123456789ABCDEF"[n & 15]);
  if (entier) reglageVraie.print(${mark}UL);
  else reglageVraie.print(v, 4);
  reglageVraie.write((uint8_t)3);
}
void reglageOrdre(const char *q) {
  uint8_t i = atoi(q + 1);
  const char *v = strchr(q, '=');
  if (*q == '?') {
    reglageDit('G', 0, 0, true);
    for (uint8_t k = 0; k < ${picks.length}; k++) reglageDit('R', k, reglageLu(k), false);
  }
  if (*q == 'r' && v && i < ${picks.length}) { reglagePoser(i, atof(v + 1)); reglageDit('R', i, reglageLu(i), false); }
}
char reglageMot[24];
uint8_t reglageLong = 0;
bool reglageDans = false;
// Les ordres commencent par le code 16 ; vrai si ce caractère est pour nous
bool reglageMange(char c) {
  if (c == 16) { reglageDans = true; reglageLong = 0; return true; }
  if (!reglageDans) return false;
  if (c == '\\n') { reglageMot[reglageLong] = 0; reglageDans = false; reglageOrdre(reglageMot); }
  else if (reglageLong < sizeof(reglageMot) - 1) reglageMot[reglageLong++] = c;
  return true;
}
${listens ? `class ReglageSerie : public Stream {
  uint8_t tampon[64], tete = 0, queue = 0;
 public:
  void lire() {
    while (reglageVraie.available()) {
      char c = reglageVraie.read();
      if (!reglageMange(c) && (tete + 1) % 64 != queue) { tampon[tete] = c; tete = (tete + 1) % 64; }
    }
  }
  template <typename... A> void begin(A... a) { reglageVraie.begin(a...); }
  void end() { reglageVraie.end(); }
  operator bool() { return (bool)reglageVraie; }
  int available() override { lire(); return (tete + 64 - queue) % 64; }
  int peek() override { return available() ? tampon[queue] : -1; }
  int read() override { int c = peek(); if (c >= 0) queue = (queue + 1) % 64; return c; }
  int availableForWrite() { return reglageVraie.availableForWrite(); }
  void flush() { reglageVraie.flush(); }
  size_t write(uint8_t c) override { return reglageVraie.write(c); }
  size_t write(const uint8_t *b, size_t n) override { return reglageVraie.write(b, n); }
  using Print::write;
} reglageSerie;
void reglageTour() { reglageSerie.lire(); }
#undef Serial
#define Serial reglageSerie` : 'void reglageTour() { while (reglageVraie.available()) reglageMange(reglageVraie.read()); }'}
void reglageDepart() {}
void reglageAttendre(unsigned long ms) {
  unsigned long debut = millis();
  while (millis() - debut < ms) { reglageTour(); ${esp ? 'delay(1)' : 'yield()'}; }
}
#define delay(x) reglageAttendre(x)
`;

/** What the board says for us, taken out of its text. A message can come in two pieces. */
export class Ears {
  private rest = '';
  constructor(private said: (kind: string, n: number, v: number) => void) {}
  hear(t: string): string {
    const s = this.rest + t, cut = s.lastIndexOf('\x02'), open = cut >= 0 && !s.includes('\x03', cut) && s.length - cut < 40;
    this.rest = open ? s.slice(cut) : '';
    return (open ? s.slice(0, cut) : s).replace(/\x02([RG])([0-9A-F]{2})([^\x02\x03]*)\x03/g, (_, k, n, v) => (this.said(k, parseInt(n, 16), Number(v)), ''));
  }
}
/** The number as it is written in the program: 0.5 stays with its point, 20.0 too. */
export function written(p: Pick, v: number): string {
  const f = /f$/i.test(p.text) ? p.text.slice(-1) : '', d = /\.(\d*)/.exec(p.text)?.[1].length;
  if (d === undefined) return String(Math.round(v)) + f;
  const s = v.toFixed(Math.max(1, d, (/\.(\d+)/.exec(String(Number(v.toFixed(4))))?.[1].length ?? 0)));
  return s + f;
}
