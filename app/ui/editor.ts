/* The C++ editor: colours, completion, errors underlined. */
import { EditorView, basicSetup } from 'codemirror';
import { Annotation, Compartment, EditorState, Prec, RangeSet, StateEffect, StateField, Transaction, type ChangeSet } from '@codemirror/state';
import { diff, type Hunk } from './diff';
import { Decoration, GutterMarker, gutter, hoverTooltip, keymap, showTooltip, type Tooltip, type ViewUpdate, type DecorationSet } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { getIndentation, indentUnit } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { acceptCompletion, completionStatus, snippetCompletion, startCompletion, type Completion, type CompletionContext, autocompletion } from '@codemirror/autocomplete';
import { forEachDiagnostic, lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { API, MEANS, MEMBERS, PARAMS, PIECES, TYPES, WORDS } from './api';
import { describe, lineOf, target, typeOf, wordAt, type Files, type Target } from './lang';
import type { Sym } from '../src/cards';
import { acceptGhost, acceptWord, ghost, ghostly, hideGhost } from './ghost';
import { pasted, spaces, tidy } from './format';
import { addInclude, callAt, compared, headerOf, HEADERS, hasInclude, pinChoices, values } from './smart';
import { endStops, nextStop, stops } from './stops';
import { highlightUses } from './live';
import { shape } from './outline';
import { messages, selectionBar, type Changer } from './say';
import { tuner, type Tuner } from './tune';

let syms: Sym[] = [], others: () => string = () => '';
/** What the window does for the editor. */
export interface Hooks { files(): Files; file(): string; go(file: string, pos: number): void; rename(pos?: number): void; breaks(): void; since(): string; set(name: string): unknown; fileOf(v: EditorView): string; cursor?(): void; tune?: Tuner; changer?: Changer }
let hooks: Hooks = { files: () => ({}), file: () => '', go() {}, rename() {}, breaks() {}, since: () => '', set: () => false, fileOf: () => '' };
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
    const has = v.state.sliceDoc(to, to + 1) === '(';
    v.dispatch({ changes: { from, to, insert: label + (has ? '' : '()') }, selection: { anchor: from + label.length + (inside || has ? 1 : 2) }, userEvent: 'input.complete' });
    if (inside) setTimeout(() => startCompletion(v)); // the values that go there
  },
});
/** The name of an object of a library: its #include comes with it. */
const withInclude = (label: string, h: string, what: string): Completion => ({
  label, type: 'class', detail: `ajoute <${h}>`, info: what, boost: 1,
  apply: (v, _c, from, to) => {
    const add = addInclude(v.state.doc.toString(), h);
    v.dispatch({ changes: [...(add ? [add] : []), { from, to, insert: label }], selection: { anchor: from + label.length + (add && add.from <= from ? add.insert.length : 0) }, userEvent: 'input.complete' });
  },
});
/** Between the parentheses: the pins of the board with what is wired, or the values of the setting. */
function inside(c: CompletionContext, text: string, line: string) {
  const w = c.matchBefore(/[\w!]+/), from = w?.from ?? c.pos, k = callAt(text, c.pos);
  const pins = k ? pinChoices(text, k) : [], vals = compared(text, line);
  if (k && !vals.length && !pins.length) vals.push(...values(text, k));
  if (!pins.length && !vals.length) return null;
  const wired = { name: 'Sur ton montage', rank: 1 }, free = { name: 'Autres broches', rank: 2 };
  return { from, validFor: /^[\w!]*$/, options: [
    ...pins.map((p, i): Completion => ({ label: p.label, detail: p.detail, info: p.info, type: /^A?\d+$/.test(p.label) ? 'pin' : 'variable', boost: 90 - i, section: p.wired ? wired : free })),
    ...vals.map(([label, detail], i): Completion => ({ label, detail, type: 'constant', boost: 90 - i, ...(label.endsWith('()') ? { apply: (v: EditorView, _c: Completion, a: number, b: number) => (v.dispatch({ changes: { from: a, to: b, insert: label }, selection: { anchor: a + label.length - 1 }, userEvent: 'input.complete' }), void setTimeout(() => startCompletion(v))) } : {}) })),
  ] };
}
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
  const w = c.matchBefore(/\w+/), here = c.state.doc.toString();
  const line = c.state.doc.lineAt(c.pos).text.slice(0, c.pos - c.state.doc.lineAt(c.pos).from);
  const inc = /^\s*#\s*include\s*[<"]([\w.]*)$/.exec(line);
  if (inc) return { from: c.pos - inc[1].length, validFor: /^[\w.]*$/, options: Object.keys(HEADERS).filter((k) => headerOf(k) && !hasInclude(here, headerOf(k))).map((k) => ({ label: headerOf(k), detail: HEADERS[k][2], type: 'class', apply: headerOf(k) + (/^[>"]/.test(c.state.sliceDoc(c.pos, c.pos + 1)) ? '' : '>') })) };
  const code = !/\/\//.test(line.replace(/"(?:\\.|[^"\\])*"/g, '')) && (line.match(/"/g)?.length ?? 0) % 2 === 0, asked = code ? inside(c, here, line) : null;
  // letters typed that match none of them: the usual list
  if (asked && (!w || /^\d+$/.test(w.text) || asked.options.some((o) => o.label.toLowerCase().startsWith(w.text.toLowerCase())))) return w && !/^\d/.test(w.text) ? { ...asked, options: [...asked.options, ...ownNames(all).filter((o) => o.label !== w.text && !asked.options.some((x) => x.label === o.label))] } : asked;
  if (!w && !c.explicit || w && /^\d/.test(w.text)) return null;
  if (/\/\/|^\s*#include/.test(line) || (line.match(/"/g)?.length ?? 0) % 2) return null;
  const options = [
    ...ownNames(all).filter((o) => o.label !== w?.text), ...API.map((a) => call(a)), ...Object.keys(HEADERS).filter((k) => headerOf(k) && !hasInclude(all, headerOf(k))).map((k) => withInclude(k, headerOf(k), HEADERS[k][2])), ...Object.keys(MEMBERS).map((label) => ({ label, type: 'class' })), ...WORDS.map((label) => ({ label, type: 'constant' })), ...TYPES.map((label) => ({ label, type: 'keyword' })),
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

/* ---------- what changed since the last sending ---------- */
const setBase = StateEffect.define<string | null>(), setOld = StateEffect.define<number | null>();
interface Since { base: string[] | null; hunks: Hunk[] }
const since = StateField.define<Since>({
  create: () => ({ base: null, hunks: [] }),
  update(s, tr) {
    let base = s.base;
    for (const e of tr.effects) if (e.is(setBase)) base = e.value === null ? null : e.value.split('\n');
    return base === s.base && !tr.docChanged ? s : { base, hunks: base ? diff(base, tr.state.doc.toString().split('\n')) : [] };
  },
});
const mark = (cls: string, title: string) => new (class extends GutterMarker { toDOM() { const e = el('i', cls); e.title = title; return e; } })();
const NEW = mark('cm-new', 'Ligne ajoutée depuis le dernier envoi. Clique pour voir.'), MOD = mark('cm-mod', 'Ligne changée depuis le dernier envoi. Clique pour voir l’ancienne.'), GONE = mark('cm-gone', 'Lignes enlevées ici depuis le dernier envoi. Clique pour les voir.');
/** Which change is on this line (from 1). */
const hunkAt = (s: EditorState, line: number) => { const { hunks } = s.field(since); return hunks.findIndex((h) => (h.b1 > h.b0 ? line - 1 >= h.b0 && line - 1 < h.b1 : line - 1 === Math.min(h.b0, s.doc.lines - 1))); };
const oldText = StateField.define<{ pos: number; k: number } | null>({
  create: () => null,
  update(v, tr) {
    for (const e of tr.effects) if (e.is(setOld)) { if (e.value === null) return null; const k = hunkAt(tr.state, tr.state.doc.lineAt(e.value).number); return k < 0 || v?.k === k ? null : { pos: e.value, k }; }
    return tr.docChanged ? null : v;
  },
  provide: (f) => showTooltip.compute([f, since], (s): Tooltip | null => {
    const v = s.field(f), { base, hunks } = s.field(since), h = v && hunks[v.k];
    if (!v || !h || !base) return null;
    return { pos: v.pos, above: false, create: (view) => {
      const dom = el('div', 'help old'), old = base.slice(h.a0, h.a1), acts = el('div', 'acts');
      dom.append(el('p', '', old.length ? `Avant (${hooks.since()}) :` : `Ajouté depuis l’envoi (${hooks.since()}).`));
      if (old.length) dom.append(el('pre', '', old.join('\n')));
      const back = el('button', '', old.length ? 'Remettre l’ancien' : 'Enlever cet ajout'), no = el('button', '', 'Fermer');
      back.onclick = () => putBack(view, v.k), (no.onclick = () => void view.dispatch({ effects: setOld.of(null) }));
      acts.append(back, no), dom.append(acts);
      return { dom };
    } };
  }),
});
/** One change goes away; Ctrl+Z brings it again. */
export function putBack(v: EditorView, k: number) {
  const { base, hunks } = v.state.field(since), h = hunks[k], d = v.state.doc;
  if (!h || !base) return;
  const old = base.slice(h.a0, h.a1), end = h.b1 >= d.lines;
  // whole lines, with their line break: the one after, or the one before at the end of the text
  const from = h.b0 >= d.lines ? d.length : end && h.b0 > 0 && !old.length ? d.line(h.b0).to : d.line(h.b0 + 1).from, to = end ? d.length : d.line(h.b1 + 1).from;
  v.dispatch({ changes: { from, to, insert: (h.b0 >= d.lines ? '\n' : '') + old.join('\n') + (old.length && !end ? '\n' : '') } });
}
export const setSince = (v: EditorView, text: string | null) => v.dispatch({ effects: setBase.of(text) });
export const changesOf = (s: EditorState) => s.field(since).hunks.reduce((n, h) => n + Math.max(h.a1 - h.a0, h.b1 - h.b0), 0);
/** Goes to the next change after the cursor. */
export function nextChange(v: EditorView) {
  const { hunks } = v.state.field(since), l = v.state.doc.lineAt(v.state.selection.main.head).number, h = hunks.find((x) => x.b0 + 1 > l) ?? hunks[0];
  if (!h) return;
  const line = Math.min(h.b0 + 1, v.state.doc.lines);
  goTo(v, line), v.dispatch({ effects: setOld.of(null) }), v.dispatch({ effects: setOld.of(v.state.doc.line(line).from) });
}
const sinceGutter = gutter({
  class: 'cm-since',
  lineMarker: (v, l) => { const n = v.state.doc.lineAt(l.from).number, k = hunkAt(v.state, n), h = v.state.field(since).hunks[k]; return !h ? null : h.b1 === h.b0 ? GONE : h.a1 === h.a0 ? NEW : MOD; },
  lineMarkerChange: (u) => u.startState.field(since) !== u.state.field(since),
  domEventHandlers: { mousedown: (v, l) => { v.dispatch({ effects: setOld.of(l.from) }); return true; } },
});

/* ---------- the shape, while typing ---------- */
/** Only blanks differ between the two texts: the smallest changes, so that the cursor and the marks stay in place. */
export function blanks(a: string, b: string, at = 0): { from: number; to: number; insert: string }[] {
  const out: { from: number; to: number; insert: string }[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j] && !/\s/.test(a[i])) { i++, j++; continue; }
    const i0 = i, j0 = j;
    while (i < a.length && /\s/.test(a[i])) i++;
    while (j < b.length && /\s/.test(b[j])) j++;
    if (i === i0 && j === j0) return [{ from: at, to: at + a.length, insert: b }]; // not only blanks
    if (a.slice(i0, i) !== b.slice(j0, j)) out.push({ from: at + i0, to: at + i, insert: b.slice(j0, j) });
  }
  return out;
}
export function tidyView(v: EditorView) {
  const t = v.state.doc.toString(), changes = blanks(t, tidy(t));
  if (changes.length) v.dispatch({ changes, userEvent: 'format' });
}
/** Enter: the line just written takes its spaces, and a brace left open gets its other half. */
function enter(v: EditorView): boolean {
  const s = v.state, m = s.selection.main;
  if (!hooks.set('formatType') || !m.empty || s.selection.ranges.length > 1) return false;
  const l = s.doc.lineAt(m.head), before = l.text.slice(0, m.head - l.from), rest = l.text.slice(before.length);
  if (rest.trim() && !/^[)\]};\s]*$/.test(rest) || s.doc.sliceString(0, l.from).lastIndexOf('/*') > s.doc.sliceString(0, l.from).lastIndexOf('*/')) return false;
  const lead = /^\s*/.exec(l.text)![0], changes = blanks(l.text.trimEnd(), lead + spaces(l.text.trim()), l.from);
  if (changes.length && l.text.trim()) v.dispatch({ changes, userEvent: 'format' });
  if (/\{$/.test(before.trimEnd()) && !rest.trim()) {
    const bare = v.state.doc.toString().replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/.*|\/\*[\s\S]*?\*\//g, ''), open = (bare.match(/\{/g)?.length ?? 0) - (bare.match(/\}/g)?.length ?? 0);
    if (open > 0) { const p = v.state.selection.main.head; v.dispatch({ changes: { from: p, insert: `\n${lead}  \n${lead}}` }, selection: { anchor: p + lead.length + 3 }, userEvent: 'input' }); return true; }
  }
  return false;
}
const paste = EditorView.domEventHandlers({ paste: (e, v) => {
  const t = e.clipboardData?.getData('text/plain') ?? '', m = v.state.selection.main;
  if (!hooks.set('formatPaste') || !/\n/.test(t.trim()) || v.state.selection.ranges.length > 1) return false;
  const l = v.state.doc.lineAt(m.from), before = l.text.slice(0, m.from - l.from), depth = before.trim() ? /^\s*/.exec(l.text)![0] : before || ' '.repeat(Math.max(0, getIndentation(v.state, m.from) ?? 0));
  const whole = m.from === 0 && m.to === v.state.doc.length, insert = pasted(t, whole ? '' : depth), pad = !before && !whole ? depth : '';
  v.dispatch({ changes: { from: m.from, to: m.to, insert: pad + insert }, selection: { anchor: m.from + pad.length + insert.length }, userEvent: 'input.paste', scrollIntoView: true });
  e.preventDefault();
  return true;
} });

/* ---------- the same file in the two halves ---------- */
const twin = Annotation.define<boolean>();
export const isTwin = (u: ViewUpdate) => u.transactions.some((t) => t.annotation(twin));
export const mirror = (to: EditorView, changes: ChangeSet) => to.dispatch({ changes, annotations: [twin.of(true), Transaction.addToHistory.of(false)] });

const look = new Compartment(), size = new Compartment();
const light = EditorView.theme({ '&': { backgroundColor: '#fff' } });
const sized = (px: number) => EditorView.theme({ '&': { fontSize: px + 'px', height: '100%' }, '.cm-scroller': { fontFamily: "'Cascadia Code', Consolas, 'DejaVu Sans Mono', monospace", lineHeight: '1.55' } });
export function newState(text: string, o: { dark: boolean; size: number; changed: (u: ViewUpdate) => void; base?: string | null }) {
  const s = EditorState.create({
    doc: text,
    extensions: [
      since, oldText, breaks, here, gutter({ class: 'cm-breaks', renderEmptyElements: true, markers: (v) => v.state.field(breaks), initialSpacer: () => dot, domEventHandlers: { mousedown: (v, l) => (toggleBreak(v, l.from), true) } }),
      help, EditorView.domEventHandlers({ mousedown: (e, v) => { if (!(e.ctrlKey || e.metaKey) || e.button) return false; const p = v.posAtCoords({ x: e.clientX, y: e.clientY }); return p !== null && jump(v, p) && (e.preventDefault(), true); } }),
      ghostly(() => ({ on: !!hooks.set('ghost'), more: others() })), stops, paste, highlightUses({ on: () => !!hooks.set('uses'), files: () => hooks.files(), file: (v) => hooks.fileOf(v) }), shape, hooks.tune ? tuner(hooks.tune) : [], messages(() => !!hooks.set('lineErrors')), hooks.changer ? selectionBar(hooks.changer) : [],
      Prec.highest(keymap.of([
        { key: 'Tab', run: (v) => { const g = v.state.field(ghost, false), list = completionStatus(v.state) === 'active'; return nextStop(1)(v) || (g && !(list && g.text === ';') ? acceptGhost(v) : list && acceptCompletion(v)); }, shift: nextStop(-1) },
        { key: 'Ctrl-ArrowRight', run: acceptWord }, { key: 'Escape', run: (v) => endStops(v) || hideGhost(v) }, { key: 'Enter', run: (v) => completionStatus(v.state) !== 'active' && enter(v) },
      ])),
      Prec.high(keymap.of([{ key: 'F12', run: (v) => jump(v, v.state.selection.main.head) }, { key: 'F2', run: () => (hooks.rename(), true) }, { key: 'F9', run: (v) => (toggleBreak(v, v.state.selection.main.head), true) }])),
      basicSetup, sinceGutter, cpp(), indentUnit.of('  '), FR, lintGutter(), autocompletion({ override: [complete], activateOnTyping: true, interactionDelay: 40 }), Prec.low(keymap.of([indentWithTab])),
      look.of(o.dark ? oneDark : light), size.of(sized(o.size)), EditorView.updateListener.of((u) => { if (u.docChanged) o.changed(u); else if (u.selectionSet) hooks.cursor?.(); }),
    ],
  });
  return o.base === undefined || o.base === null ? s : s.update({ effects: setBase.of(o.base) }).state;
}
export const restyle = (v: EditorView, dark: boolean, px: number) => v.dispatch({ effects: [look.reconfigure(dark ? oneDark : light), size.reconfigure(sized(px))] });
export interface Mark { line: number; column: number; error: boolean; text: string; fix?: { label: string; run: () => void } }
type Told = Diagnostic & { row?: string };
function asked(v: EditorView, marks: Mark[], source?: string): Told[] {
  const d = v.state.doc;
  return marks.filter((m) => m.line >= 1 && m.line <= d.lines).map((m): Told => {
    const l = d.line(m.line), from = Math.min(l.to, l.from + Math.max(0, m.column - 1)), word = /^\w+|^\S/.exec(d.sliceString(from, l.to))?.[0].length ?? 0;
    return { from: word ? from : l.from + (/^\s*/.exec(l.text)?.[0].length ?? 0), to: word ? from + word : l.to, severity: m.error ? 'error' : 'warning', message: m.text, row: l.text, ...(source ? { source } : {}), ...(m.fix ? { actions: [{ name: m.fix.label, apply: m.fix.run }] } : {}) };
  }).sort((a, b) => a.from - b.from);
}
export const showMarks = (v: EditorView, marks: Mark[]) => v.dispatch(setDiagnostics(v.state, asked(v, marks)));
const QUICK = 'vite';
/** The errors seen without compiling: they join those of the compiler whose line has not changed since. */
export function quickMarks(v: EditorView, marks: Mark[]) {
  const old: Told[] = [], now = asked(v, marks, QUICK), rows = new Set(marks.map((m) => m.line));
  let quick = 0, stale = 0;
  forEachDiagnostic(v.state, (d: Told, from, to) => {
    const l = v.state.doc.lineAt(from);
    if (d.source === QUICK) quick++;
    else if (rows.has(l.number) || (d.row !== undefined && d.row !== l.text)) stale++;
    else old.push({ ...d, from, to });
  });
  if (quick || stale || now.length) v.dispatch(setDiagnostics(v.state, [...old, ...now].sort((a, b) => a.from - b.from)));
}
export function goTo(v: EditorView, line: number, column = 1) {
  const l = v.state.doc.line(Math.max(1, Math.min(v.state.doc.lines, line)));
  v.dispatch({ selection: { anchor: Math.min(l.to, l.from + column - 1) }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) });
  v.focus();
}
export { EditorView };
