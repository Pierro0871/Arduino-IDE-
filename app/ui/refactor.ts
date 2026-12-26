/* « Transformer »: changes that keep what the program does. Text in, small changes out; when one is not safe, it says why. */
import type { SyntaxNode } from '@lezer/common';
import { functionsOf, look, target } from './lang';
import { callAt, includePlace, theWiring } from './smart';

export interface Change { from: number; to: number; insert: string }
/** `names`: the places of the new name in the new text, to type another one. */
export interface Done { changes: Change[]; names?: [number, number][]; note?: string }
export interface Option { id: string; label: string; hint?: string; run(): Done | string }

const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };
const STMT = /Statement$|^Declaration$/, isStmt = (n: SyntaxNode) => STMT.test(n.name) || /Loop$/.test(n.name);
export const apply = (t: string, l: Change[]) => [...l].sort((a, b) => b.from - a.from || b.to - a.to).reduce((s, c) => s.slice(0, c.from) + c.insert + s.slice(c.to), t);
/** Where a place of the old text is, once the changes are made (before what is written there). */
const after = (l: Change[], p: number) => p + l.filter((c) => c.to <= p && !(c.from === c.to && c.from === p)).reduce((n, c) => n + c.insert.length - (c.to - c.from), 0);
const taken = (text: string) => new Set(look(text).uses.map((u) => u.name));
export function fresh(text: string, base: string): string { const all = taken(text); let n = base; for (let i = 2; all.has(n); i++) n = base + i; return n; }
const lineStart = (t: string, p: number) => t.lastIndexOf('\n', p - 1) + 1, lineEnd = (t: string, p: number) => (t.indexOf('\n', p) < 0 ? t.length : t.indexOf('\n', p));
const indentAt = (t: string, p: number) => /^[ \t]*/.exec(t.slice(lineStart(t, p)))![0];
const reindent = (s: string, was: string, now: string) => s.split('\n').map((l) => (l.trim() ? now + (l.startsWith(was) ? l.slice(was.length) : l.trimStart()) : '')).join('\n');
const funcOf = (n: SyntaxNode | null) => { while (n && n.name !== 'FunctionDefinition') n = n.parent; return n; };
export const writes = (t: string, a: number, b: number) => /^\s*(?:\[[^\]]*\]\s*)?(?:=(?!=)|[-+*/%&|^]=|<<=|>>=|\+\+|--)/.test(t.slice(b, b + 60)) || /(?:\+\+|--|>>\s*|&\s*)$/.test(t.slice(Math.max(0, a - 6), a).replace(/&&\s*$/, ''));

/** The whole statements, side by side, that this selection touches. */
export function chosen(text: string, from: number, to: number): SyntaxNode[] {
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /\s/.test(text[to - 1])) to--;
  let n: SyntaxNode | null = look(text).tree.resolveInner(from, 1);
  while (n && !(n.name === 'CompoundStatement' && n.from <= from && n.to >= to && !(n.from === from && n.to === to))) n = n.parent;
  if (!n || !funcOf(n)) return [];
  return kids(n).filter((c) => c.from < to && c.to > from && (isStmt(c) || /Comment$/.test(c.name)));
}
export function extract(text: string, from: number, to: number, base = 'maFonction', inIno = true): Done | string {
  const l = chosen(text, from, to), code = l.filter(isStmt);
  if (!code.length) return 'Choisis une ou plusieurs lignes entières, dans une fonction.';
  const a = l[0].from, b = l[l.length - 1].to, fn = funcOf(l[0])!;
  // leaving in the middle: the new function could not do it for the first one
  let no = '';
  for (const s of code) s.cursor().iterate((r) => {
    if (r.name === 'LambdaExpression') return false;
    if (r.name === 'ReturnStatement') no = 'Il y a un « return » dans ces lignes : il quitterait la nouvelle fonction, pas celle-ci.';
    if (/^(GotoStatement|LabeledStatement|⚠)$/.test(r.name)) no = r.name === '⚠' ? 'Il y a une erreur dans ces lignes : répare-la d’abord.' : 'Il y a un « goto » dans ces lignes.';
    if (/^(Break|Continue)Statement$/.test(r.name)) { let p: SyntaxNode | null = r.node.parent; while (p && p.from >= a && !/^(For|While|Do)Statement$|^ForRangeLoop$/.test(p.name) && !(r.name === 'BreakStatement' && p.name === 'SwitchStatement')) p = p.parent; if (!p || p.from < a) no = 'Un « break » ou « continue » de ces lignes sort d’une boucle qui n’est pas choisie.'; }
  });
  if (no) return no;
  const seen = look(text), files = { x: text }, args = new Map<string, string>();
  for (const u of seen.uses) {
    if (u.field || u.from < fn.from || u.to > fn.to) continue;
    const t = target(files, 'x', u.from), d = t?.decl, inside = u.from >= a && u.to <= b;
    if (!d || !d.scope || t!.kind !== 'local') continue;
    const made = d.from >= a && d.to <= b;
    if (made && !inside) return `« ${u.name} » est créée dans ces lignes et sert encore après : choisis aussi les lignes qui l’utilisent.`;
    if (made || !inside || d.from === u.from) continue;
    const head = text.slice(d.node.from, d.from).replace(/\b(static|register)\s+/g, ''), several = d.node.name === 'Declaration' && kids(d.node).filter((x) => /^(Identifier|.*Declarator)$/.test(x.name)).length > 1;
    const type = several ? (/^\s*((?:const\s+|unsigned\s+|signed\s+)*\w+)/.exec(head)?.[1] ?? '') + (/([*&]+)\s*$/.exec(head)?.[1] ?? '') : head.trim();
    if (!type || /\bauto\b/.test(type) || d.node.name === 'ForRangeLoop') return `Je ne sais pas quel est le type de « ${u.name} » : écris-le à la place de « auto ».`;
    const list = /^\s*(\[[^\]]*\])+/.exec(text.slice(d.to))?.[0].trim(), object = /^[A-Z]/.test(type) && type !== 'String';
    const changed = !list && (object || seen.uses.some((x) => x.name === u.name && x.from >= a && x.to <= b && writes(text, x.from, x.to)));
    args.set(u.name, `${type}${changed && !/[*&]\s*$/.test(type) ? ' &' : /[*&]$/.test(type) ? '' : ' '}${u.name}${list ?? ''}`);
  }
  const name = fresh(text, base), was = indentAt(text, a), end = lineEnd(text, fn.to), comment = /^[ \t]*\/\/[^\n]*/.exec(text.slice(end))?.[0].length ?? 0;
  const body = reindent(text.slice(lineStart(text, a) + (text.slice(lineStart(text, a), a).trim() ? a - lineStart(text, a) : 0), b), was, '  '), def = `void ${name}(${[...args.values()].join(', ')}) {\n${body}\n}`, call = `${name}(${[...args.keys()].join(', ')});`;
  // a sketch announces its functions by itself; another file wants it before
  const top = lineStart(text, fn.from), put: Change = inIno ? { from: end + comment, to: end + comment, insert: `\n\n${def}` } : { from: top, to: top, insert: def + '\n\n' };
  const changes = [{ from: a, to: b, insert: call }, put].sort((x, y) => x.from - y.from), p1 = after(changes, a), p2 = after(changes, put.from) + (inIno ? 2 : 0) + 5;
  return { changes, names: ([[p1, p1 + name.length], [p2, p2 + name.length]] as [number, number][]).sort((x, y) => x[0] - y[0]) };
}

/** A name for a number, from the place where it is used. */
function nameFor(text: string, pos: number, v: string): string {
  const c = callAt(text, pos), use = theWiring().pins.find((p) => p.n === v)?.use, up = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\W+/g, '_').replace(/^(\d)/, '_$1').replace(/^_+|_+$/g, '');
  if (c && c.arg === 0 && /^(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|tone|noTone|pulseIn|attach)$/.test(c.name)) return use ? up(use) : /Read$/.test(c.name) ? 'BROCHE_CAPTEUR' : 'BROCHE';
  if (c && /^delay/.test(c.name) || /millis\(\)[^;]*[<>]=?\s*$/.test(text.slice(lineStart(text, pos), pos))) return 'PAUSE';
  if (c?.name === 'analogWrite') return 'FORCE';
  if (c?.name === 'tone') return c.arg === 1 ? 'NOTE' : 'DUREE';
  if (/analogRead\([^)]*\)\s*[<>]=?\s*$|[<>]=?\s*$/.test(text.slice(lineStart(text, pos), pos))) return 'SEUIL';
  if (c?.name === 'write') return 'ANGLE';
  return 'VALEUR';
}
export function numberAt(text: string, pos: number): SyntaxNode | null {
  for (const side of [1, -1] as const) { const n = look(text).tree.resolveInner(pos, side); if (n.name === 'Number' && funcOf(n)) return n; }
  return null;
}
/** The other places where the same number says the same thing. */
export function sameNumbers(text: string, n: SyntaxNode): SyntaxNode[] {
  const v = text.slice(n.from, n.to), c = callAt(text, n.from), out: SyntaxNode[] = [], pins = /^(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|tone|noTone|attach|pulseIn)$/;
  look(text).tree.iterate({ enter: (r) => { if (r.name !== 'Number' || text.slice(r.from, r.to) !== v) return; const k = callAt(text, r.from); if (r.from === n.from || (c && k && k.arg === c.arg && (k.name === c.name || (c.arg === 0 && pins.test(k.name) && pins.test(c.name))) && funcOf(r.node))) out.push(r.node); } });
  return out;
}
export function constant(text: string, pos: number): Done | string {
  const n = numberAt(text, pos);
  if (!n) return 'Place le curseur sur un nombre, dans une fonction.';
  const v = text.slice(n.from, n.to), all = sameNumbers(text, n), name = fresh(text, nameFor(text, n.from, v)), type = /\./.test(v) ? 'float' : Number.parseInt(v) > 32767 || /L$/i.test(v) ? 'unsigned long' : 'int';
  // beside the other constants, or under the #include
  const last = [...text.matchAll(/^[ \t]*(?:static\s+)?const(?:expr)?\s+\w[^;(]*;[^\n]*$/gm)].filter((m) => !funcOf(look(text).tree.resolveInner(m.index! + m[0].length - 1, -1)) && m.index! < n.from).pop();
  const at = last ? last.index! + last[0].length + 1 : includePlace(text), first = !last && at < text.length && text[at] !== '\n', nl = at > text.length ? '\n' : '', decl = `const ${type} ${name} = ${v};\n${first ? '\n' : ''}`;
  const changes: Change[] = [{ from: Math.min(at, text.length), to: Math.min(at, text.length), insert: nl + decl }, ...all.map((x) => ({ from: x.from, to: x.to, insert: name }))];
  const p0 = Math.min(at, text.length) + nl.length + `const ${type} `.length;
  return { changes, names: [[p0, p0 + name.length], ...all.map((x): [number, number] => { const p = after(changes, x.from); return [p, p + name.length]; })], note: all.length > 1 ? `${all.length} endroits` : undefined };
}

/** loop() with pauses becomes a loop() that never waits. */
export function noDelay(text: string): Done | string {
  const f = look(text).decls.find((d) => d.name === 'loop' && d.node.name === 'FunctionDefinition' && !d.scope)?.node, body = f?.getChild('CompoundStatement');
  if (!body) return 'Il faut une fonction loop().';
  const all = kids(body).filter((n) => !/^[{}]$/.test(n.name)), pause = (n: SyntaxNode) => /^delay\s*\(([\s\S]*)\)\s*;$/.exec(text.slice(n.from, n.to))?.[1].trim(), total = (text.slice(body.from, body.to).replace(/\/\/.*|"(?:\\.|[^"\\])*"/g, '').match(/\bdelay\s*\(/g) ?? []).length, top = all.filter((n) => pause(n) !== undefined);
  if (!total) return 'Il n’y a pas de delay() dans loop().';
  if (top.length < total) return 'Un delay() est à l’intérieur d’un « if », d’un « for » ou d’un « while » : cette transformation ne sait enlever que ceux qui sont directement dans loop().';
  if (all.some((n) => n.name === '⚠')) return 'Il y a une erreur dans loop() : répare-la d’abord.';
  if (/\breturn\b/.test(text.slice(body.from, body.to).replace(/\/\/.*|"(?:\\.|[^"\\])*"/g, ''))) return 'Il y a un « return » dans loop() : la suite serait sautée au mauvais moment.';
  // the lines between two pauses; what follows the last one is done just before the first ones
  const steps: { l: SyntaxNode[]; wait: string }[] = [];
  let run: SyntaxNode[] = [];
  for (const n of all) { const p = pause(n); if (p === undefined) run.push(n); else steps.push({ l: run, wait: p }), (run = []); }
  const tail = run;
  const part = (n: SyntaxNode) => { const k = steps.findIndex((s) => s.l.some((x) => x.from <= n.from && x.to >= n.to)); return k < 0 ? (tail.some((x) => x.from <= n.from && x.to >= n.to) ? 0 : -1) : k; };
  const moved: SyntaxNode[] = [];
  for (const d of look(text).decls) {
    const own = d.node.parent?.from === body.from && d.node.name === 'Declaration' && d.scope;
    if (!own || /^\s*static\b/.test(text.slice(d.node.from, d.node.to))) continue;
    const far = look(text).uses.some((u) => u.name === d.name && !u.field && u.from >= body.from && u.to <= body.to && target({ x: text }, 'x', u.from)?.decl.from === d.from && (all.find((x) => x.from <= u.from && x.to >= u.to && pause(x) !== undefined) || part({ from: u.from, to: u.to } as SyntaxNode) !== part(d.node)));
    if (far) return `« ${d.name} » est créée avant une pause et sert après : écris « static ${text.slice(d.node.from, d.node.to).split('=')[0].trim()}; » en haut de loop(), puis recommence.`;
    moved.push(d.node);
  }
  if (tail.some((n) => moved.some((m) => m.from === n.from)) && steps[0].l.length) { const a = new Set(tail.flatMap((n) => look(text).decls.filter((d) => d.node.from === n.from).map((d) => d.name))); if (steps[0].l.some((n) => look(text).decls.some((d) => d.node.from === n.from && a.has(d.name)))) return 'La même variable est créée deux fois dans loop() : donne-leur deux noms.'; }
  const ind = '  ', src = (l: SyntaxNode[], d: string) => l.map((n, i) => { const same = i > 0 && /Comment$/.test(n.name) && text.slice(lineStart(text, n.from), n.from).trim(); return (same ? ' ' : (i ? '\n' : '')) + reindent(text.slice(n.from, n.to), indentAt(text, n.from), same ? '' : d); }).join('');
  const avant = fresh(text, 'avant'), etape = fresh(text, 'etape'), attente = fresh(text, 'attente'), hint = `${ind}// Ici, tout ce qui doit se faire sans attendre : lire un bouton, un capteur…\n`;
  let out: string;
  if (steps.length === 1 && !steps[0].l.some((n) => n.name !== 'LineComment') && tail.length) out = `${ind}static unsigned long ${avant} = 0;\n${ind}if (millis() - ${avant} >= ${steps[0].wait}) {\n${ind}${ind}${avant} = millis();\n${src([...steps[0].l, ...tail], ind + ind)}\n${ind}}\n${hint}`;
  else if (steps.length === 1 && !tail.length) out = `${ind}static unsigned long ${avant} = 0;\n${ind}if (${avant} == 0 || millis() - ${avant} >= ${steps[0].wait}) {\n${ind}${ind}${avant} = millis();\n${src(steps[0].l, ind + ind)}\n${ind}}\n${hint}`;
  else {
    const i2 = ind + ind, i4 = i2 + ind, i3 = i4 + ind;
    // the lines after the last pause: once round the loop, before the first step
    const cases = steps.map((s, k) => `${i4}case ${k}: {\n${k === 0 && tail.length ? `${i3}if (${etape}Tour) {\n${src(tail, i3 + ind)}\n${i3}}\n${i3}${etape}Tour = true;\n` : ''}${s.l.length ? src(s.l, i3) + '\n' : ''}${i3}${attente} = ${s.wait};\n${i3}${etape} = ${(k + 1) % steps.length};\n${i3}break;\n${i4}}\n`).join('');
    if (tail.length && tail.some((n) => moved.some((m) => m.from === n.from))) return 'Une variable est créée après la dernière pause : mets ces lignes avant, puis recommence.';
    out = `${ind}static unsigned long ${avant} = 0, ${attente} = 0;\n${ind}static byte ${etape} = 0;\n${tail.length ? `${ind}static bool ${etape}Tour = false;\n` : ''}${ind}if (millis() - ${avant} >= ${attente}) {\n${i2}${avant} = millis();\n${i2}switch (${etape}) {\n${cases}${i2}}\n${ind}}\n${hint}`;
  }
  return { changes: [{ from: body.from + 1, to: body.to - 1, insert: '\n' + out }], note: steps.length > 1 ? `${steps.length} étapes, sans aucune attente` : 'Plus aucune attente dans loop()' };
}

const bare = (n: SyntaxNode | null | undefined) => { while (n && n.name === 'ParenthesizedExpression') n = kids(n)[1]; return n ?? null; };
/** if (x == 1) … else if (x == 2) … → switch (x). */
export function toSwitch(text: string, pos: number): Done | string {
  let n: SyntaxNode | null = look(text).tree.resolveInner(pos, 1), top: SyntaxNode | null = null;
  for (; n; n = n.parent) if (n.name === 'IfStatement') top = n; else if (top && n.name === 'CompoundStatement') break;
  if (!top) return 'Place le curseur sur une suite de « if… else if… ».';
  const src = (x: SyntaxNode | null | undefined) => (x ? text.slice(x.from, x.to) : ''), parts: { vals: string[]; body: SyntaxNode }[] = [];
  let on = '', other: SyntaxNode | null = null, no = '';
  const NUM = /^(-?\d+|'(?:\\.|[^'\\])'|[A-Z][A-Z0-9_]*)$/;
  const cases = (c: SyntaxNode | null): string[] | null => {
    c = bare(c);
    if (c?.name !== 'BinaryExpression') return null;
    const k = kids(c), op = src(k[1]);
    if (op === '||') { const a = cases(k[0]), b = cases(k[2]); return a && b && [...a, ...b]; }
    if (op !== '==') return null;
    const [a, b] = [src(bare(k[0])), src(bare(k[2]))], [v, x] = NUM.test(b) ? [a, b] : [b, a];
    if (!NUM.test(x) || !/^[A-Za-z_][\w.]*$/.test(v) || (on && on !== v)) return null;
    on = v;
    return [x];
  };
  for (let i: SyntaxNode | null = top; i; ) {
    const k = kids(i), cond = k.find((x) => x.name === 'ConditionClause'), body = k[k.indexOf(k.find((x) => x.name === 'ConditionClause')!) + 1], els = k.findIndex((x) => x.name === 'else'), vals = cond && cases(kids(cond)[1]);
    if (k.findIndex((x) => x.from === cond?.from) + 1 && !vals) return parts.length ? 'Toutes les conditions doivent comparer la même variable à un nombre, avec ==.' : 'Cette transformation veut des conditions comme « x == 1 », « x == 2 »…';
    const b = k[k.findIndex((x) => x.from === cond!.from) + 1] ?? body;
    parts.push({ vals: vals!, body: b });
    const e = els < 0 ? null : k[els + 1];
    if (e?.name === 'IfStatement') i = e; else (other = e), (i = null);
  }
  if (parts.length + (other ? 1 : 0) < 2) return 'Il faut au moins deux cas.';
  const vals = parts.flatMap((p) => p.vals);
  if (new Set(vals).size < vals.length) return 'La même valeur est testée deux fois.';
  const d = target({ x: text }, 'x', text.indexOf(on, top.from))?.decl, type = d ? text.slice(d.node.from, d.from) : '';
  if (/\b(float|double|String|char\s*\*)/.test(type)) return `« ${on} » n’est pas un nombre entier : switch ne sait pas le comparer.`;
  for (const p of [...parts.map((x) => x.body), ...(other ? [other] : [])]) p.cursor().iterate((r) => { if (/^(For|While|Do|Switch)Statement$|^ForRangeLoop$/.test(r.name)) return false; if (r.name === 'BreakStatement') no = 'Il y a un « break » dans un des cas : il ne sortirait plus de la boucle.'; });
  if (no) return no;
  const ind = indentAt(text, top.from), i1 = ind + '  ', i2 = i1 + '  ';
  const block = (b: SyntaxNode) => { const l = b.name === 'CompoundStatement' ? kids(b).filter((x) => !/^[{}]$/.test(x.name)) : [b], decl = l.some((x) => x.name === 'Declaration'); return { decl, s: l.map((x, i) => { const same = i > 0 && /Comment$/.test(x.name) && text.slice(lineStart(text, x.from), x.from).trim(); return (same ? ' ' : i ? '\n' : '') + reindent(text.slice(x.from, x.to), indentAt(text, x.from), same ? '' : i2); }).join('') }; };
  const one = (head: string, b: SyntaxNode, last = false) => { const { decl, s } = block(b); return `${head}${decl ? ' {' : ''}\n${s ? s + '\n' : ''}${last ? '' : i2 + 'break;\n'}${decl ? i1 + '}\n' : ''}`; };
  const out = `switch (${on}) {\n${parts.map((p) => one(p.vals.map((v) => `${i1}case ${v}:`).join('\n'), p.body)).join('')}${other ? one(`${i1}default:`, other, true) : ''}${ind}}`;
  return { changes: [{ from: top.from, to: top.to, insert: out }] };
}
/** What can be done here. */
export function options(text: string, from: number, to: number, ino = true): Option[] {
  const out: Option[] = [], stmts = to > from ? chosen(text, from, to).filter(isStmt) : [];
  if (stmts.length && to - from > 6) out.push({ id: 'fn', label: 'En faire une fonction', hint: 'Ces lignes prennent un nom', run: () => extract(text, from, to, 'maFonction', ino) });
  const n = numberAt(text, from);
  if (n && to <= n.to) { const k = sameNumbers(text, n).length; out.push({ id: 'const', label: `Donner un nom à ${text.slice(n.from, n.to)}`, hint: k > 1 ? `${k} endroits d’un coup` : 'Une constante, en haut', run: () => constant(text, from) }); }
  const fn = functionsOf(text).length ? funcOf(look(text).tree.resolveInner(from, 1)) : null, call = /\bdelay\s*\(/.test(text.slice(lineStart(text, from), lineEnd(text, to)));
  if (fn && call && /^\s*void\s+loop\b/.test(text.slice(fn.from, fn.to))) out.push({ id: 'millis', label: 'Remplacer delay() par millis()', hint: 'loop() n’attend plus jamais', run: () => noDelay(text) });
  let i: SyntaxNode | null = look(text).tree.resolveInner(from, 1);
  while (i && i.name !== 'IfStatement') i = /^(CompoundStatement|FunctionDefinition)$/.test(i.name) && i.from < lineStart(text, from) ? null : i.parent;
  if (i && typeof toSwitch(text, from) !== 'string') out.push({ id: 'switch', label: 'Changer les « if » en « switch »', hint: 'Un cas par valeur', run: () => toSwitch(text, from) });
  return out;
}
