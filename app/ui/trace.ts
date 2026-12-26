/* The program played in the simulation says where it is and what its variables hold. Marks are added to the text, on the same lines; the simulated chip hears them through registers that Arduino never uses. */
import { cppLanguage } from '@codemirror/lang-cpp';
import type { SyntaxNode } from '@lezer/common';

/** What each number told by the simulation is: a variable after its line, or a test. */
export interface Watch { line: number; name: string; test?: boolean }
/** A number that can be moved while the program plays. `once`: read in setup only, so it needs a new start. */
export interface Knob { line: number; nth: number; neg?: boolean; once?: boolean }
export interface Traced { code: string; watches: Watch[]; knobs: Knob[] }
/** One line, put before the program. GPIOR0 is the order, GPIOR1 and 2 its number (webview/main.ts reads them). */
const HEAD = `#include <Arduino.h>
struct BlocsVu { static void w(uint16_t n, uint8_t c) { GPIOR1 = n & 0xFF; GPIOR2 = n >> 8; GPIOR0 = c; } static void l(uint16_t n) { w(n, 16); } static void z(uint16_t k, volatile void *p, uint8_t c) { w(k, 17); w((uint16_t)p, c); } static void n(uint16_t k, long x) { volatile long m = x; z(k, &m, 18); } static void f(uint16_t k, float x) { volatile float m = x; z(k, &m, 19); } static void v(uint16_t k, signed x) { n(k, x); } static void v(uint16_t k, unsigned x) { n(k, x); } static void v(uint16_t k, long x) { n(k, x); } static void v(uint16_t k, unsigned long x) { volatile long m = x; z(k, &m, 21); } static void v(uint16_t k, char x) { n(k, x); } static void v(uint16_t k, unsigned char x) { n(k, x); } static void v(uint16_t k, signed char x) { n(k, x); } static void v(uint16_t k, bool x) { n(k, x); } static void v(uint16_t k, float x) { f(k, x); } static void v(uint16_t k, double x) { f(k, x); } static void v(uint16_t k, const char *x) { z(k, (volatile void *)x, 20); } static void v(uint16_t k, const String &x) { z(k, (volatile void *)x.c_str(), 20); } static bool c(uint16_t k, bool x) { w(k, x ? 23 : 22); return x; } template <typename T> static T u(uint16_t k, T x, uint8_t c) { volatile T m = x; w((uint16_t)&m, 24); w(k, c); return m; } static signed t(uint16_t k, signed x) { return u(k, x, 25); } static unsigned t(uint16_t k, unsigned x) { return u(k, x, 25); } static long t(uint16_t k, long x) { return u(k, x, 26); } static unsigned long t(uint16_t k, unsigned long x) { return u(k, x, 26); } static double t(uint16_t k, double x) { return u(k, x, 27); } static float t(uint16_t k, float x) { return u(k, x, 27); } };
`;
export const HEAD_LINES = HEAD.split('\n').length - 1;
const SIMPLE = /^(?:(?:static|const|volatile|register|unsigned|signed)\s+)*(?:int|long|short|char|bool|boolean|byte|word|float|double|String|size_t|u?int(?:8|16|32)_t|unsigned)(?:\s+(?:int|long|char|short))*\s*$/;
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };

export function trace(text: string, o: { knobs?: boolean } = {}): Traced {
  const tree = cppLanguage.parser.parse(text), put: { at: number; s: string; k: number }[] = [], watches: Watch[] = [], knobs: Knob[] = [], starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  const line = (p: number) => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= p) a = m; else b = m - 1; } return a + 1; };
  const say = (n: SyntaxNode) => text.slice(n.from, n.to), add = (at: number, s: string) => void put.push({ at, s, k: put.length });
  const watch = (at: number, name: string, test = false) => (watches.push({ line: line(at), name, test }), watches.length - 1);
  // the simple variables, by name: globals and locals; a name also used for something else is left alone
  const simple = new Set<string>(), other = new Set<string>();
  const nameIn = (n: SyntaxNode): string | undefined => (n.name === 'Identifier' ? say(n) : n.name === 'InitDeclarator' && n.firstChild ? nameIn(n.firstChild) : undefined);
  tree.iterate({ enter: (r) => {
    if (!/^(Declaration|ParameterDeclaration|FieldDeclaration)$/.test(r.name)) return;
    const k = kids(r.node), first = k.find((x) => /^(Identifier|.*Declarator)$/.test(x.name)), type = text.slice(r.from, first?.from ?? r.to);
    for (const d of k.filter((x) => /^(Identifier|.*Declarator)$/.test(x.name))) { const n = nameIn(d); if (n && SIMPLE.test(type)) simple.add(n); else { const m = /\b([A-Za-z_]\w*)\s*(?:[[(=;,)]|$)/.exec(say(d)); if (m) other.add(m[1]); } }
  } });
  for (const n of other) simple.delete(n);
  // constants written once at the top: they can be moved where they are used
  const rank = (p: number) => { const l = line(p); return { line: l, nth: [...text.slice(starts[l - 1], p).matchAll(/(?<![\w.])\d[\w.]*/g)].length }; };
  const fixed = new Map<string, { line: number; nth: number }>(), made = new Map<string, number>();
  tree.iterate({ enter: (r) => { if (/Declarator$|^Declaration$|^ParameterDeclaration$/.test(r.name)) for (const x of kids(r.node)) if (x.name === 'Identifier') made.set(say(x), (made.get(say(x)) ?? 0) + 1); } });
  for (const m of text.matchAll(/^[ \t]*(?:#[ \t]*define[ \t]+(\w+)[ \t]+|(?:static[ \t]+)?(?:const|constexpr)[ \t]+(?:unsigned[ \t]+)?(?:int|long|float|double|byte|word|short|u?int(?:8|16|32)_t)(?:[ \t]+(?:int|long))?[ \t]+(\w+)[ \t]*=[ \t]*-?[ \t]*)(\d+(?:\.\d+)?)(?:UL|L|U|f)?[ \t]*(?=;|\/\/|$)/gim)) {
    const name = m[1] ?? m[2];
    if ((made.get(name) ?? 0) <= (m[2] ? 1 : 0)) fixed.set(name, rank(m.index! + m[0].lastIndexOf(m[3])));
  }
  const has = (n: SyntaxNode | null | undefined, kind: RegExp): boolean => { let yes = false; n?.cursor().iterate((c) => { if (kind.test(c.name)) yes = true; }); return yes; };
  tree.iterate({ enter: (r) => {
    const n = r.node;
    if (r.name === 'FunctionDefinition' && /\b(constexpr|IRAM_ATTR)\b|^ISR\b/.test(text.slice(r.from, r.from + 80))) return false;
    if (/^(PreprocDirective|TemplateDeclaration|LambdaExpression)$/.test(r.name)) return false;
    const parent = n.parent, inCode = parent?.name === 'CompoundStatement' && parent.parent?.name !== 'SwitchStatement';
    if (inCode && /Statement$|^Declaration$/.test(r.name) && !/^(CompoundStatement|CaseStatement|LabeledStatement)$/.test(r.name)) add(r.from, `BlocsVu::l(${line(r.from)}); `);
    if (r.name === 'Declaration' && inCode && r.to > r.from && text[r.to - 1] === ';' && !/^\s*(?:static\s+)?const\b/.test(say(n))) {
      for (const d of kids(n)) if (d.name === 'InitDeclarator') { const v = nameIn(d); if (v && simple.has(v)) add(r.to, ` BlocsVu::v(${watch(r.from, v)}, ${v});`); }
    }
    if (r.name === 'ExpressionStatement' && inCode && text[r.to - 1] === ';') {
      const e = n.firstChild, v = e && /^(AssignmentExpression|UpdateExpression)$/.test(e.name) ? kids(e).find((x) => /^(Identifier|SubscriptExpression|FieldExpression)$/.test(x.name)) : undefined, first = v && (v.name === 'Identifier' ? say(v) : '');
      if (first && simple.has(first)) add(r.to, ` BlocsVu::v(${watch(r.from, first)}, ${first});`);
    }
    if (r.name === 'ForStatement') {
      const d = kids(n).find((x) => x.name === 'Declaration'), body = n.lastChild, v = d && kids(d).map(nameIn).find(Boolean);
      if (v && simple.has(v) && body?.name === 'CompoundStatement') add(body.from + 1, ` BlocsVu::v(${watch(r.from, v)}, ${v});`);
    }
    if (r.name === 'ConditionClause' && /^(IfStatement|WhileStatement)$/.test(parent?.name ?? '') && !has(n, /^(Declaration|⚠)$/) && text[r.from] === '(' && text[r.to - 1] === ')' && !/\bconstexpr\b/.test(text.slice(parent!.from, r.from))) {
      const inner = text.slice(r.from + 1, r.to - 1).trim();
      if (!/^\w+$/.test(inner) || !/^(true|false|1|0)$/.test(inner)) add(r.from + 1, `BlocsVu::c(${watch(parent!.from, '', true)}, (`), add(r.to - 1, '))');
    }
    // a number given to a function: it can be moved without starting again
    if (o.knobs !== false && (r.name === 'Number' ? /^\d+(\.\d+)?(UL|L|U|f)?$/i.test(say(n)) : r.name === 'Identifier' && fixed.has(say(n))) && inFunction(n)) {
      let f: SyntaxNode | null = n;
      while (f && f.name !== 'FunctionDefinition') f = f.parent;
      knobs.push({ ...(r.name === 'Number' ? rank(r.from) : fixed.get(say(n))!), neg: r.name === 'Number' && text[r.from - 1] === '-', once: !!f && /^\s*void\s+setup\b/.test(say(f)) });
      add(r.from, `BlocsVu::t(${knobs.length - 1}, `), add(r.to, ')');
    }
  } });
  if (watches.length > 30000 || line(text.length) > 65000) return { code: text, watches: [], knobs: [] };
  let out = '', at = 0;
  for (const p of put.sort((a, b) => a.at - b.at || a.k - b.k)) (out += text.slice(at, p.at) + p.s), (at = p.at);
  return { code: HEAD + out + text.slice(at), watches, knobs };
}
/** A number that the compiler does not need to know: a plain argument, inside a function. */
function inFunction(n: SyntaxNode): boolean {
  for (let p = n.parent, c = n; p; c = p, p = p.parent) {
    if (/^(ArrayDeclarator|TemplateArgumentList|InitializerList|PreprocDirective|EnumeratorList|Attribute|StaticAssertDeclaration|ShiftExpression)$/.test(p.name)) return false;
    if (p.name === 'CaseStatement' && p.firstChild?.nextSibling?.from === c.from) return false;
    if (p.name === 'Declaration') { if (p.parent?.name === 'Program' || /^(static|const|constexpr)$/.test(p.firstChild?.name ?? '')) return false; }
    if (/Declarator$/.test(p.name) && p.lastChild?.from !== c.from) return false; // the name being made
    if (p.name === 'PointerExpression' || p.name === 'SizeofExpression') return false;
    if (p.name === 'FunctionDefinition') return true;
    if (p.name === 'Program') return false;
  }
  return false;
}
