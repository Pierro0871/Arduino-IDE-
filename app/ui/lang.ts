/* What the C++ editor understands of a program: where a name is made, where it is used. Text in, places out: no window here. */
import { cppLanguage } from '@codemirror/lang-cpp';
import type { SyntaxNode, Tree } from '@lezer/common';

export type Files = Record<string, string>;
export interface Place { file: string; from: number; to: number }
export interface Decl { name: string; from: number; to: number; scope: [number, number] | null; member?: string; node: SyntaxNode }
interface Seen { tree: Tree; decls: Decl[]; uses: { name: string; from: number; to: number; field: boolean; of?: string }[] }

const NAME = /^(Identifier|FieldIdentifier|TypeIdentifier|NamespaceIdentifier|DestructorName)$/, WRAP = /^(PointerDeclarator|ReferenceDeclarator|ArrayDeclarator|FunctionDeclarator|InitDeclarator|ParenthesizedDeclarator|AbstractPointerDeclarator)$/;
const OWNER = /^(Declaration|ParameterDeclaration|OptionalParameterDeclaration|FunctionDefinition|FieldDeclaration|TypeDefinition|ForRangeLoop|ConditionClause)$/, SCOPE = /^(CompoundStatement|ForStatement|ForRangeLoop|FunctionDefinition|LambdaExpression|IfStatement|WhileStatement|CatchClause)$/;
const kids = (n: SyntaxNode) => { const out: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) out.push(c); return out; };

/** The node that declares this name, if this is its declaration. */
function owner(n: SyntaxNode): SyntaxNode | null {
  let x = n, p = n.parent;
  if (p?.name === 'ScopedIdentifier' || (n.name === 'TypeIdentifier' && p?.name !== 'TypeDefinition')) return null; // « void Moteur::avance() »: the declaration is in the class
  for (; p && WRAP.test(p.name); x = p, p = p.parent) {
    // « a = b », « tab[n] », « f(x) »: only the first name is made here
    const first = kids(p).find((c) => NAME.test(c.name) || WRAP.test(c.name) || c.name === 'ScopedIdentifier');
    if (first && first.from !== x.from) return null;
  }
  if (!p || !OWNER.test(p.name)) return null;
  if (p.name === 'ForRangeLoop') return x.nextSibling?.name === ':' || (x.name !== 'Identifier' && WRAP.test(x.name)) ? p : null;
  return p;
}
const cache = new Map<string, Seen>();
export function look(text: string): Seen {
  const old = cache.get(text);
  if (old) return old;
  const tree = cppLanguage.parser.parse(text), decls: Decl[] = [], uses: Seen['uses'] = [];
  tree.iterate({ enter: (r) => {
    if (r.name === 'PreprocArg') {
      // the body of a #define is plain text for the parser
      const body = text.slice(r.from, r.to).replace(/"(?:\\.|[^"\\])*"|\/\/.*|\/\*.*?\*\//g, (x) => ' '.repeat(x.length));
      for (const m of body.matchAll(/[A-Za-z_]\w*/g)) uses.push({ name: m[0], from: r.from + m.index!, to: r.from + m.index! + m[0].length, field: false });
      return;
    }
    if (!NAME.test(r.name)) return;
    const n = r.node, name = text.slice(r.from, r.to), p = n.parent!, scoped = /^Scoped(Namespace|Type)?Identifier$/.test(p.name) ? kids(p)[0] : undefined;
    const fe = p.name === 'FieldExpression' && r.name === 'FieldIdentifier' ? p.firstChild : undefined;
    uses.push({ name, from: r.from, to: r.to, field: r.name === 'FieldIdentifier' || (!!scoped && scoped.from !== r.from), ...(fe?.name === 'Identifier' ? { of: text.slice(fe.from, fe.to) } : scoped && scoped.from !== r.from ? { of: ':' + text.slice(scoped.from, scoped.to) } : {}) });
    const add = (scope: Decl['scope'], node: SyntaxNode, member?: string) => void decls.push({ name, from: r.from, to: r.to, scope, node, member });
    if (p.name === 'PreprocDirective') return void (/^#define/.test(text.slice(p.from, p.to)) && kids(p)[1]?.from === r.from && add(null, p));
    if (/^(Struct|Class|Union|Enum)Specifier$/.test(p.name) && kids(p).some((c) => /List$/.test(c.name)) && kids(p).find((c) => c.name === 'TypeIdentifier')?.from === r.from) return add(null, p);
    if (p.name === 'Enumerator' && p.firstChild?.from === r.from) return add(null, p);
    const own = owner(n);
    if (!own) return;
    let s: SyntaxNode | null = own.name === 'FunctionDefinition' ? own.parent : own;
    const list = own.parent;
    if (list?.name === 'FieldDeclarationList' && /^(FieldDeclaration|FunctionDefinition|Declaration)$/.test(own.name)) {
      const cls = kids(list.parent!).find((c) => c.name === 'TypeIdentifier'), of = cls ? text.slice(cls.from, cls.to) : '';
      return void (of !== name && add(null, own, of || '?'));
    }
    if (/Parameter/.test(own.name)) {
      for (s = own.parent; s && !/^(FunctionDefinition|LambdaExpression|Declaration|FieldDeclaration)$/.test(s.name); ) s = s.parent;
      return s ? add([s.from, s.to], own) : undefined;
    }
    while (s && !SCOPE.test(s.name)) s = s.parent;
    add(s ? [s.from, s.to] : null, own);
  } });
  if (cache.size > 40) cache.clear();
  const seen = { tree, decls, uses };
  cache.set(text, seen);
  return seen;
}
export const wordAt = (text: string, pos: number) => look(text).uses.find((u) => u.from <= pos && pos <= u.to);

export type Target = { kind: 'local' | 'global' | 'member'; file: string; decl: Decl };
/** Where the name under the cursor is made. Nothing: it comes from a library or from Arduino. */
export function target(files: Files, file: string, pos: number): Target | undefined {
  const u = wordAt(files[file], pos);
  return u && resolve(files, file, u);
}
/** The type of an object, from its declaration. */
export function typeOf(files: Files, name: string): string | undefined {
  for (const t of Object.values(files)) for (const d of look(t).decls) if (d.name === name && !d.member) { const ty = kids(d.node).find((c) => /^(TypeIdentifier|TemplateType|ScopedTypeIdentifier)$/.test(c.name)); if (ty) return t.slice(ty.from, ty.to).replace(/<.*/, ''); }
}
function resolve(files: Files, file: string, u: Seen['uses'][number]): Target | undefined {
  const here = look(files[file]), all = Object.entries(files).flatMap(([f, t]) => look(t).decls.filter((d) => d.name === u.name).map((decl) => ({ file: f, decl })));
  const members = all.filter((d) => d.decl.member);
  const wide = u.of === ':::'; // « ::vitesse »: the one of the whole program
  if (u.field && !wide) {
    const own = here.decls.find((d) => d.from === u.from), type = own?.member ?? (u.of?.startsWith(':') ? u.of.slice(1) : u.of && typeOf(files, u.of));
    const m = members.find((d) => d.decl.member === type) ?? (!type && u.of !== 'Serial' && new Set(members.map((x) => x.decl.member)).size === 1 ? members[0] : undefined);
    return m && { kind: 'member', ...m };
  }
  const near = wide ? undefined : here.decls.filter((d) => d.name === u.name && d.scope && d.scope[0] <= u.from && u.from <= d.scope[1] && d.from <= u.from).sort((a, b) => b.scope![0] - a.scope![0] || b.from - a.from)[0];
  if (near) return { kind: 'local', file, decl: near };
  // in a class or in one of its functions, its members come before the global names
  const cls = wide ? undefined : around(files[file], u.from);
  const m = cls && members.find((d) => d.decl.member === cls);
  if (m) return { kind: 'member', ...m };
  const g = all.filter((d) => !d.decl.scope && !d.decl.member);
  // the body of a function rather than its announcement
  const best = g.find((d) => d.decl.node.name === 'FunctionDefinition') ?? g.find((d) => d.file === file) ?? g[0];
  return best && { kind: 'global', ...best };
}
function around(text: string, pos: number): string | undefined {
  for (let n: SyntaxNode | null = look(text).tree.resolveInner(pos, 1); n; n = n.parent) {
    if (/^(Class|Struct)Specifier$/.test(n.name)) { const t = kids(n).find((c) => c.name === 'TypeIdentifier'); return t && text.slice(t.from, t.to); }
    if (n.name === 'FunctionDefinition') { const m = /^[^({]*?\b(\w+)\s*::\s*~?\w+\s*\(/.exec(text.slice(n.from, n.to)); if (m) return m[1]; }
  }
}
export function usesOf(files: Files, t: Target): Place[] {
  const out: Place[] = [], same = (x?: Target) => !!x && x.kind === t.kind && (x.kind === 'local' ? x.file === t.file && x.decl.from === t.decl.from : x.kind === 'member' ? x.decl.member === t.decl.member : true);
  for (const [file, text] of Object.entries(files)) {
    if (t.kind === 'local' && file !== t.file) continue;
    for (const u of look(text).uses) if (u.name === t.decl.name && same(resolve(files, file, u))) out.push({ file, from: u.from, to: u.to });
  }
  return out;
}
const KEYWORDS = new Set('alignas alignof and asm auto bool break case catch char class const constexpr continue default delete do double else enum explicit extern false float for friend goto if inline int long mutable namespace new not nullptr operator or private protected public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while xor byte String boolean word'.split(' '));
/** Why this new name is refused, or ''. */
export function badName(files: Files, t: Target, name: string, taken: (n: string) => boolean): string {
  if (!/^[A-Za-z_]\w*$/.test(name)) return 'Un nom : des lettres sans accent, des chiffres ou _, et pas de chiffre au début.';
  if (KEYWORDS.has(name) || taken(name)) return `« ${name} » est déjà un mot d’Arduino.`;
  if (/^(setup|loop)$/.test(t.decl.name) && t.kind === 'global') return `Arduino a besoin de « ${t.decl.name} » : son nom ne change pas.`;
  if (Object.values(files).some((x) => look(x).decls.some((d) => d.name === name && (t.kind !== 'local' || !d.scope || (d.scope[0] <= t.decl.scope![1] && t.decl.scope![0] <= d.scope[1]))))) return `« ${name} » existe déjà dans ton programme.`;
  return '';
}
export const lineOf = (text: string, pos: number) => text.slice(0, pos).split('\n').length;
/** What to show of a name of the program: its line, and the comment written with it. */
export function describe(text: string, d: Decl): { sig: string; note: string } {
  const n = d.node, body = kids(n).find((c) => /^(CompoundStatement|FieldDeclarationList|EnumeratorList)$/.test(c.name))?.from;
  const sig = text.slice(n.from, body ?? Math.min(n.to, n.from + 200)).replace(/\s+/g, ' ').trim().replace(/;$/, ''), start = text.lastIndexOf('\n', n.from - 1) + 1, end = text.indexOf('\n', n.from);
  const side = /\/\/\s*(.+)$/.exec(text.slice(start, end < 0 ? undefined : end))?.[1], above = /((?:^[ \t]*\/\/.*\n)+|\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n)$/m.exec(text.slice(0, start))?.[0];
  return { sig, note: (/Parameter/.test(n.name) ? '' : side ?? above ?? '').replace(/^[ \t]*(\/\/+|\/\*+|\*\/|\*)[ \t]?|\*\/\s*$/gm, '').trim().slice(0, 400) };
}
/** The variables of the whole program, for the debugger. */
export const globalsOf = (files: Files) => Object.values(files).flatMap((t) => look(t).decls.filter((d) => !d.scope && !d.member && d.node.name === 'Declaration' && !/^\s*(extern|const|constexpr|static const)\b/.test(t.slice(d.node.from, d.node.to)) && !/\(/.test(t.slice(d.to, d.to + 1))).map((d) => d.name));
/** The functions written in this text, in order. */
export function functionsOf(text: string): { name: string; pos: number; line: number }[] {
  const out: { name: string; pos: number; line: number }[] = [];
  look(text).tree.iterate({ enter: (r) => {
    if (r.name !== 'FunctionDefinition') return;
    const d = (function find(n: SyntaxNode): SyntaxNode | undefined { for (const c of kids(n)) { if (c.name === 'FunctionDeclarator') return c; const x = /Declarator$/.test(c.name) ? find(c) : undefined; if (x) return x; } })(r.node), n = d?.firstChild;
    if (!n) return;
    let cls = r.node.parent;
    cls = cls?.name === 'FieldDeclarationList' ? cls.parent : null;
    const of = cls && kids(cls).find((c) => c.name === 'TypeIdentifier');
    out.push({ name: (of ? text.slice(of.from, of.to) + '::' : '') + text.slice(n.from, n.to), pos: n.from, line: lineOf(text, n.from) });
  } });
  return out;
}
export interface Hit { file: string; line: number; from: number; to: number; text: string }
export function findAll(files: Files, what: string, o: { word?: boolean; exact?: boolean } = {}): Hit[] {
  if (!what) return [];
  const r = new RegExp((o.word ? '(?<!\\w)' : '') + what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (o.word ? '(?!\\w)' : ''), o.exact ? 'g' : 'gi'), out: Hit[] = [];
  for (const [file, text] of Object.entries(files)) for (const m of text.matchAll(r)) {
    const start = text.lastIndexOf('\n', m.index! - 1) + 1, end = text.indexOf('\n', m.index!);
    out.push({ file, line: lineOf(text, m.index!), from: m.index!, to: m.index! + m[0].length, text: text.slice(start, end < 0 ? undefined : end).trim() });
    if (out.length >= 500) return out;
  }
  return out;
}
/** Writes the same text at several places. */
export const put = (text: string, places: { from: number; to: number }[], insert: string) => [...places].sort((a, b) => b.from - a.from).reduce((t, p) => t.slice(0, p.from) + insert + t.slice(p.to), text);
