/* The C++ editor: colours, completion, errors underlined. */
import { EditorView, basicSetup } from 'codemirror';
import { Compartment, EditorState, Prec, RangeSet, StateEffect, StateField } from '@codemirror/state';
import { Decoration, GutterMarker, gutter, hoverTooltip, keymap, type DecorationSet } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { indentUnit } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { snippetCompletion, type Completion, type CompletionContext, autocompletion } from '@codemirror/autocomplete';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { API, MEANS, MEMBERS, PARAMS, PIECES, TYPES, WORDS } from './api';
import { describe, lineOf, target, typeOf, wordAt, type Files, type Target } from './lang';
import type { Sym } from '../src/cards';

let syms: Sym[] = [], others: () => string = () => '';
/** What the window does for the editor. */
export interface Hooks { files(): Files; file(): string; go(file: string, pos: number): void; rename(pos?: number): void; breaks(): void }
let hooks: Hooks = { files: () => ({}), file: () => '', go() {}, rename() {}, breaks() {} };
export const setHooks = (h: Hooks) => (hooks = h);
export const symbols = () => syms;
export const setSymbols = (s: Sym[]) => (syms = s);
export const setOthers = (f: () => string) => (others = f);
const FR = EditorState.phrases.of({
  Find: 'Chercher', Replace: 'Remplacer par', next: 'suivant', previous: 'précédent', all: 'tout', 'match case': 'majuscules', 'by word': 'mot entier', regexp: 'expression', replace: 'remplacer', 'replace all': 'tout remplacer', close: 'fermer',
  'No diagnostics': 'Aucune erreur', 'Go to line': 'Aller à la ligne', go: 'aller',
});
const call = ([label, args, info]: [string, string, string], type = 'function'): Completion => ({
  label, type, detail: args, info,
  apply: (v, _c, from, to) => {
    const inside = args.slice(1, -1);
    v.dispatch({ changes: { from, to, insert: label + '()' }, selection: { anchor: from + label.length + (inside ? 1 : 2) } });
  },
});
/** The names written in the program: variables, functions, classes. */
function ownNames(text: string): Completion[] {
  const out = new Map<string, string>();
  for (const m of text.matchAll(/\b(?:int|float|double|char|bool|byte|long|short|unsigned|String|void|auto|u?int(?:8|16|32|64)_t|size_t|[A-Z]\w+)\s*[*&]?\s*(\w+)\s*(\(|=|;|\[|,|\))/g)) out.set(m[1], m[2] === '(' ? 'function' : 'variable');
  for (const m of text.matchAll(/^\s*#define\s+(\w+)/gm)) out.set(m[1], 'constant');
  return [...out].map(([label, type]) => ({ label, type, boost: 2 }));
}
function complete(c: CompletionContext) {
  const all = c.state.doc.toString() + '\n' + others();
  const dot = c.matchBefore(/(\w+)\s*(\.|->)\s*(\w*)$/);
  if (dot) {
    const [, name, , part] = /(\w+)\s*(\.|->)\s*(\w*)$/.exec(dot.text)!;
    // the type of the object, from its declaration: « Servo bras; »
    const type = new RegExp(`\\b([A-Z]\\w*)(?:<[^>]*>)?\\s*[*&]?\\s*${name}\\s*(?:[;(=\\[,{)]|$)`, 'm').exec(all)?.[1] ?? name;
    const known = MEMBERS[type] ?? (/^Serial\d?$/.test(name) ? MEMBERS.Serial : undefined);
    const of = syms.filter((s) => s.kind === 'method' && (s.of === type || s.of === name + 'Class' || (s.of ?? '').replace(/Class$|^Two/, '') === type));
    const options = known ? known.map((k) => call(k, 'method')) : (of.length ? of : syms.filter((s) => s.kind === 'method')).map((s) => call([s.name, s.sig ?? '()', s.of ?? ''], 'method'));
    return options.length ? { from: c.pos - part.length, options, validFor: /^\w*$/ } : null;
  }
  const w = c.matchBefore(/\w+/);
  if (!w && !c.explicit) return null;
  const line = c.state.doc.lineAt(c.pos).text.slice(0, c.pos - c.state.doc.lineAt(c.pos).from);
  if (/\/\/|^\s*#include/.test(line) || (line.match(/"/g)?.length ?? 0) % 2) return null;
  const options = [
    ...ownNames(all).filter((o) => o.label !== w?.text), ...API.map((a) => call(a)), ...Object.keys(MEMBERS).map((label) => ({ label, type: 'class' })), ...WORDS.map((label) => ({ label, type: 'constant' })), ...TYPES.map((label) => ({ label, type: 'keyword' })),
    ...syms.filter((s) => s.kind !== 'method').map((s) => ({ label: s.name, type: s.kind })), ...PIECES.map(([label, body, info]) => snippetCompletion(body, { label, info, type: 'text', detail: info })),
  ];
  const seen = new Set<string>();
  return { from: w?.from ?? c.pos, options: options.filter((o) => !seen.has(o.label + (o.type === 'text' ? '…' : '')) && seen.add(o.label + (o.type === 'text' ? '…' : ''))), validFor: /^\w*$/ };
}

/* ---------- the help on each word ---------- */
export interface Help { title: string; text: string; args?: [string, string][]; back?: string; where?: { file: string; pos: number; line: number } | string }
export function helpOf(files: Files, file: string, pos: number): (Help & { from: number; to: number }) | null {
  const text = files[file], u = wordAt(text, pos) ?? (() => { const l = text.lastIndexOf('\n', pos - 1) + 1, m = [...text.slice(l, text.indexOf('\n', pos) < 0 ? undefined : text.indexOf('\n', pos)).matchAll(/\w+/g)].find((x) => l + x.index! <= pos && pos <= l + x.index! + x[0].length); return m && MEANS[m[0]] && !/\/\/|"/.test(text.slice(l, l + m.index!)) ? { name: m[0], from: l + m.index!, to: l + m.index! + m[0].length, field: false, of: undefined } : undefined; })();
  if (!u) return null;
  const at = { from: u.from, to: u.to }, t: Target | undefined = target(files, file, pos), name = u.name;
  if (t && !/^(setup|loop)$/.test(name)) {
    const src = files[t.file], d = describe(src, t.decl), kind = { local: 'Variable de cette fonction', member: `Dans ${t.decl.member}`, global: /\(/.test(d.sig) && !/=|^#/.test(d.sig) ? 'Ta fonction' : /^#/.test(d.sig) ? 'Nom remplacé avant de compiler' : /^(class|struct|enum)/.test(d.sig) ? 'Ton type' : 'Variable du programme' }[t.kind];
    return { ...at, title: d.sig.length > 140 ? d.sig.slice(0, 137) + '…' : d.sig, text: d.note || (/Parameter/.test(t.decl.node.name) ? 'Paramètre de cette fonction' : kind), where: { file: t.file, pos: t.decl.from, line: lineOf(src, t.decl.from) } };
  }
  if (u.field) {
    const type = (u.of && typeOf(files, u.of)) ?? (/^Serial\d?$/.test(u.of ?? '') ? 'Serial' : u.of), m = MEMBERS[type ?? '']?.find((x) => x[0] === name) ?? undefined;
    if (m) return { ...at, title: `${u.of}.${m[0]}${m[1]}`, text: m[2] };
    const s = syms.find((x) => x.kind === 'method' && x.name === name && (x.of === type || (x.of ?? '').replace(/Class$|^Two/, '') === type)) ?? syms.find((x) => x.kind === 'method' && x.name === name);
    return s ? { ...at, title: `${s.of}.${name}${s.sig ?? '()'}`, text: s.note ?? '', where: s.from && `bibliothèque ${s.from}` } : null;
  }
  const f = API.find((a) => a[0] === name);
  if (f) { const p = PARAMS[name]; return { ...at, title: `${name}(${(p?.[0] ?? []).map((x) => x[0]).join(', ')})`, text: f[2], args: p?.[0], back: p?.[1] }; }
  if (MEANS[name]) return { ...at, title: name, text: MEANS[name] };
  const s = syms.find((x) => x.kind !== 'method' && x.name === name);
  return s ? { ...at, title: `${s.kind === 'class' ? 'class ' : ''}${name}`, text: s.note || (s.kind === 'class' ? 'Un objet de bibliothèque' : 'Donné par une bibliothèque'), where: s.from && `bibliothèque ${s.from}` } : null;
}
const el = (tag: string, cls: string, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const help = hoverTooltip((v, pos) => {
  const files = { ...hooks.files(), [hooks.file()]: v.state.doc.toString() }, h = helpOf(files, hooks.file(), pos);
  if (!h) return null;
  return { pos: h.from, end: h.to, above: true, create: () => {
    const dom = el('div', 'help');
    dom.append(el('code', '', h.title));
    if (h.text) dom.append(el('p', '', h.text));
    if (h.args?.length) { const d = el('dl', ''); for (const [n, x] of h.args) d.append(el('dt', '', n), el('dd', '', x)); dom.append(d); }
    if (h.back) dom.append(el('p', 'back', 'Donne : ' + h.back));
    if (typeof h.where === 'object') { const b = el('button', '', `${h.where.file}, ligne ${h.where.line} (Ctrl+clic)`); b.onclick = () => hooks.go((h.where as any).file, (h.where as any).pos); const r = el('button', '', 'Renommer partout (F2)'); r.onclick = () => hooks.rename(h.from); const l = el('div', 'acts'); l.append(b, r), dom.append(l); } else if (h.where) dom.append(el('small', '', h.where));
    return { dom };
  } };
}, { hoverTime: 350 });
/** Ctrl+click, F12: where this name is made. */
function jump(v: EditorView, pos: number): boolean {
  const t = target({ ...hooks.files(), [hooks.file()]: v.state.doc.toString() }, hooks.file(), pos);
  if (t) hooks.go(t.file, t.decl.from);
  return !!t;
}

/* ---------- breakpoints, and the line where the board is stopped ---------- */
const setBreak = StateEffect.define<{ pos: number; on: boolean }>(), setHere = StateEffect.define<number | null>();
const dot = new (class extends GutterMarker { toDOM() { return el('i', 'cm-break'); } })();
const breaks = StateField.define<RangeSet<GutterMarker>>({
  create: () => RangeSet.empty,
  update(s, tr) {
    s = s.map(tr.changes);
    for (const e of tr.effects) if (e.is(setBreak)) s = s.update(e.value.on ? { add: [dot.range(e.value.pos)] } : { filter: (from) => from !== e.value.pos });
    return s;
  },
});
const here = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(s, tr) {
    s = s.map(tr.changes);
    for (const e of tr.effects) if (e.is(setHere)) s = e.value === null ? Decoration.none : Decoration.set([Decoration.line({ class: 'cm-here' }).range(tr.state.doc.line(Math.min(tr.state.doc.lines, e.value)).from)]);
    return s;
  },
  provide: (f) => EditorView.decorations.from(f),
});
export function toggleBreak(v: EditorView, pos: number) {
  const from = v.state.doc.lineAt(pos).from;
  let on = true;
  v.state.field(breaks).between(from, from, () => { on = false; });
  v.dispatch({ effects: setBreak.of({ pos: from, on }) });
  hooks.breaks();
}
export function breaksOf(s: EditorState): number[] {
  const out: number[] = [];
  s.field(breaks).between(0, s.doc.length, (from) => void out.push(s.doc.lineAt(from).number));
  return [...new Set(out)];
}
export function stopAt(v: EditorView, line: number | null) {
  v.dispatch({ effects: setHere.of(line) });
  if (line) v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(Math.min(v.state.doc.lines, line)).from, { y: 'center' }) });
}

const look = new Compartment(), size = new Compartment();
const light = EditorView.theme({ '&': { backgroundColor: '#fff' } });
const sized = (px: number) => EditorView.theme({ '&': { fontSize: px + 'px', height: '100%' }, '.cm-scroller': { fontFamily: "'Cascadia Code', Consolas, 'DejaVu Sans Mono', monospace", lineHeight: '1.55' } });
export function newState(text: string, o: { dark: boolean; size: number; changed: () => void }) {
  return EditorState.create({
    doc: text,
    extensions: [
      breaks, here, gutter({ class: 'cm-breaks', renderEmptyElements: true, markers: (v) => v.state.field(breaks), initialSpacer: () => dot, domEventHandlers: { mousedown: (v, l) => (toggleBreak(v, l.from), true) } }),
      help, EditorView.domEventHandlers({ mousedown: (e, v) => { if (!(e.ctrlKey || e.metaKey) || e.button) return false; const p = v.posAtCoords({ x: e.clientX, y: e.clientY }); return p !== null && jump(v, p) && (e.preventDefault(), true); } }),
      Prec.high(keymap.of([{ key: 'F12', run: (v) => jump(v, v.state.selection.main.head) }, { key: 'F2', run: () => (hooks.rename(), true) }, { key: 'F9', run: (v) => (toggleBreak(v, v.state.selection.main.head), true) }])),
      basicSetup, cpp(), indentUnit.of('  '), FR, lintGutter(), autocompletion({ override: [complete], activateOnTyping: true }), Prec.low(keymap.of([indentWithTab])),
      look.of(o.dark ? oneDark : light), size.of(sized(o.size)), EditorView.updateListener.of((u) => u.docChanged && o.changed()),
    ],
  });
}
export const restyle = (v: EditorView, dark: boolean, px: number) => v.dispatch({ effects: [look.reconfigure(dark ? oneDark : light), size.reconfigure(sized(px))] });
export interface Mark { line: number; column: number; error: boolean; text: string; fix?: { label: string; run: () => void } }
export function showMarks(v: EditorView, marks: Mark[]) {
  const d = v.state.doc;
  v.dispatch(setDiagnostics(v.state, marks.filter((m) => m.line >= 1 && m.line <= d.lines).map((m): Diagnostic => {
    const l = d.line(m.line), from = Math.min(l.to, l.from + Math.max(0, m.column - 1)), word = /^\w+|^\S/.exec(d.sliceString(from, l.to))?.[0].length ?? 0;
    return { from: word ? from : l.from + (/^\s*/.exec(l.text)?.[0].length ?? 0), to: word ? from + word : l.to, severity: m.error ? 'error' : 'warning', message: m.text, ...(m.fix ? { actions: [{ name: m.fix.label, apply: m.fix.run }] } : {}) };
  }).sort((a, b) => a.from - b.from)));
}
export function goTo(v: EditorView, line: number, column = 1) {
  const l = v.state.doc.line(Math.max(1, Math.min(v.state.doc.lines, line)));
  v.dispatch({ selection: { anchor: Math.min(l.to, l.from + column - 1) }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) });
  v.focus();
}
/** Puts the indentation right, from the braces. Text in quotes, comments and preprocessor lines are left alone. */
export function tidy(text: string): string {
  let depth = 0, comment = false, paren = 0;
  return text.split('\n').map((raw) => {
    const l = raw.trim();
    if (comment) { if (l.includes('*/')) comment = false; return raw.trimEnd(); }
    if (l.startsWith('/*') && !l.includes('*/')) { comment = true; return '  '.repeat(depth) + l; }
    if (l.startsWith('#')) return l;
    const bare = l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*|\/\*.*?\*\//g, '');
    const lead = /^[})\]]+/.exec(bare)?.[0].replace(/[^}]/g, '').length ?? 0, label = /^(case\b.*|default\s*):|^(public|private|protected)\s*:/.test(bare);
    const at = Math.max(0, depth - lead - (label ? 0 : 0)) + (paren > 0 && !lead ? 2 : 0);
    depth = Math.max(0, depth + (bare.match(/\{/g)?.length ?? 0) - (bare.match(/\}/g)?.length ?? 0));
    paren = Math.max(0, paren + (bare.match(/\(/g)?.length ?? 0) - (bare.match(/\)/g)?.length ?? 0));
    return l ? '  '.repeat(at) + l : '';
  }).join('\n');
}
export { EditorView };
