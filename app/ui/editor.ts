/* The C++ editor: colours, completion, errors underlined. */
import { EditorView, basicSetup } from 'codemirror';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { indentUnit } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { snippetCompletion, type Completion, type CompletionContext, autocompletion } from '@codemirror/autocomplete';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { API, MEMBERS, PIECES, TYPES, WORDS } from './api';
import type { Sym } from '../src/cards';

let syms: Sym[] = [], others: () => string = () => '';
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

const look = new Compartment(), size = new Compartment();
const light = EditorView.theme({ '&': { backgroundColor: '#fff' } });
const sized = (px: number) => EditorView.theme({ '&': { fontSize: px + 'px', height: '100%' }, '.cm-scroller': { fontFamily: "'Cascadia Code', Consolas, 'DejaVu Sans Mono', monospace", lineHeight: '1.55' } });
export function newState(text: string, o: { dark: boolean; size: number; changed: () => void }) {
  return EditorState.create({
    doc: text,
    extensions: [
      basicSetup, cpp(), indentUnit.of('  '), FR, lintGutter(), autocompletion({ override: [complete], activateOnTyping: true }), Prec.low(keymap.of([indentWithTab])),
      look.of(o.dark ? oneDark : light), size.of(sized(o.size)), EditorView.updateListener.of((u) => u.docChanged && o.changed()),
    ],
  });
}
export const restyle = (v: EditorView, dark: boolean, px: number) => v.dispatch({ effects: [look.reconfigure(dark ? oneDark : light), size.reconfigure(sized(px))] });
export interface Mark { line: number; column: number; error: boolean; text: string }
export function showMarks(v: EditorView, marks: Mark[]) {
  const d = v.state.doc;
  v.dispatch(setDiagnostics(v.state, marks.filter((m) => m.line >= 1 && m.line <= d.lines).map((m): Diagnostic => {
    const l = d.line(m.line), from = Math.min(l.to, l.from + Math.max(0, m.column - 1)), word = /^\w+|^\S/.exec(d.sliceString(from, l.to))?.[0].length ?? 0;
    return { from: word ? from : l.from + (/^\s*/.exec(l.text)?.[0].length ?? 0), to: word ? from + word : l.to, severity: m.error ? 'error' : 'warning', message: m.text };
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
