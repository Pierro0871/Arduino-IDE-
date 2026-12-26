/* Writing with ease: the caret that glides, braces of one colour by depth, marks of indentation, the function being written put forward, several carets. */
import { selectNextOccurrence, selectSelectionMatches } from '@codemirror/search';
import { EditorSelection, type Extension, RangeSetBuilder, type Text } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, keymap, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import { plain } from './check';
import { look } from './lang';

export interface Ease { glide(): boolean; braces(): boolean; guides(): boolean; focus(): boolean }
const depth = [0, 1, 2, 3].map((i) => Decoration.mark({ class: 'cm-b' + i })), dim = Decoration.line({ class: 'cm-dim' });
let last: { doc: Text; list: [number, number][] } | undefined;
/** Each bracket with its depth. The texts and the comments do not count. */
export function brackets(text: string): [number, number][] {
  const s = plain(text), out: [number, number][] = [];
  let n = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') { const e = s.indexOf('"', i + 1), nl = s.indexOf('\n', i); if (e > 0 && (nl < 0 || e < nl)) i = e; } else if (c === "'") { if (s[i + 2] === "'") i += 2; else if (s[i + 3] === "'") i += 3; } else if ('({['.includes(c)) out.push([i, n++ % 4]); else if (')}]'.includes(c)) (n = Math.max(0, n - 1)), out.push([i, n % 4]); }
  return out;
}
const width = (l: string, tab: number) => { let n = 0; for (const c of l) if (c === ' ') n++; else if (c === '\t') n += tab - (n % tab); else return n; return -1; };
/** The function around a place, with its comment above; none: the paragraph. */
export function around(text: string, pos: number): { from: number; to: number } {
  const f = look(text).decls.find((d) => d.node.name === 'FunctionDefinition' && !d.member && d.node.from <= pos && pos <= d.node.to)?.node;
  let from = f ? f.from : text.lastIndexOf('\n\n', pos - 1) + 1, to = f ? f.to : text.indexOf('\n\n', pos);
  if (to < 0) to = text.length;
  while (f && from > 0) { const p = text.lastIndexOf('\n', from - 2) + 1; if (/^\s*(\/\/|\*|\/\*)/.test(text.slice(p, from)) && p < from) from = p; else break; }
  return { from, to };
}
export const ease = (o: Ease): Extension => [
  ViewPlugin.fromClass(class {
    deco: DecorationSet;
    constructor(v: EditorView) { this.deco = this.make(v); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.transactions.some((t) => t.effects.length || t.reconfigured) || (u.selectionSet && o.focus())) this.deco = this.make(u.view); }
    make(v: EditorView) {
      const b = new RangeSetBuilder<Decoration>(), d = v.state.doc, text = o.braces() || o.focus() ? d.toString() : '', all: { from: number; to: number; deco: Decoration; line: boolean }[] = [];
      if (d.length > 400e3) return Decoration.none;
      if (o.braces() && last?.doc !== d) last = { doc: d, list: brackets(text) };
      const keep = o.focus() ? around(text, v.state.selection.main.head) : null;
      for (const r of v.visibleRanges) {
        if (o.braces()) for (const [p, n] of last!.list) if (p >= r.from && p < r.to) all.push({ from: p, to: p + 1, deco: depth[n], line: false });
        for (let l = d.lineAt(r.from); ; l = d.line(l.number + 1)) {
          if (o.guides()) {
            let w = width(l.text, v.state.tabSize);
            // an empty line takes the marks of its neighbours
            if (w < 0) { let a = l.number, z = l.number, x = -1, y = -1; while (--a > 0 && l.number - a < 30 && x < 0) x = width(d.line(a).text, 4); while (++z <= d.lines && z - l.number < 30 && y < 0) y = width(d.line(z).text, 4); w = x < 0 || y < 0 ? 0 : Math.min(x, y) === x && x < y ? y : Math.min(x, y); }
            if (w > 1) all.push({ from: l.from, to: l.from, deco: Decoration.line({ class: 'cm-ind', attributes: { style: `--ind:${w}ch` } }), line: true });
          }
          if (keep && (l.to < keep.from || l.from > keep.to)) all.push({ from: l.from, to: l.from, deco: dim, line: true });
          if (l.to >= r.to || l.number === d.lines) break;
        }
      }
      let prev = -1;
      all.sort((x, y) => x.from - y.from || Number(y.line) - Number(x.line));
      for (const x of all) if (x.line || x.from !== prev) b.add(x.from, x.to, x.deco), (prev = x.line ? -1 : x.from);
      return b.finish();
    }
  }, { decorations: (p) => p.deco }),
  EditorView.editorAttributes.compute(['doc'], () => ({ class: o.glide() ? 'cm-glide' : '' })),
  EditorView.clickAddsSelectionRange.of((e) => e.altKey),
  keymap.of([{ key: 'Mod-Shift-l', run: everywhere }, { key: 'Mod-d', run: selectNextOccurrence, preventDefault: true }]),
];
/** A caret at each place where the word is written. */
export function everywhere(v: EditorView): boolean {
  const m = v.state.selection.main, w = m.empty ? v.state.wordAt(m.head) : m;
  if (!w) return false;
  if (!m.empty) return selectSelectionMatches(v);
  const name = v.state.sliceDoc(w.from, w.to), l = look(v.state.doc.toString()).uses.filter((u) => u.name === name);
  if (l.length < 2) return v.dispatch({ selection: { anchor: w.from, head: w.to } }), true;
  return v.dispatch({ selection: EditorSelection.create(l.map((u) => EditorSelection.range(u.from, u.to)), Math.max(0, l.findIndex((u) => u.from === w.from))) }), true;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const moving = new WeakMap<EditorView, number>();
/** Goes to a place by a short slide; far away, starts near so that it stays short. */
export function slideTo(v: EditorView, pos: number, on: boolean) {
  if (!on || calm()) return v.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
  const s = v.scrollDOM, b = v.lineBlockAt(pos), h = s.clientHeight, to = Math.max(0, Math.min(s.scrollHeight - h, b.top + b.height / 2 - h / 2 + v.documentPadding.top)), me = (moving.get(v) ?? 0) + 1;
  moving.set(v, me);
  if (Math.abs(to - s.scrollTop) > 1.5 * h) s.scrollTop = to + (s.scrollTop > to ? h : -h) * 0.8;
  const from = s.scrollTop, t0 = performance.now(), stop = () => { moving.set(v, me + 1); };
  s.addEventListener('wheel', stop, { once: true, passive: true });
  const step = (t: number) => {
    if (moving.get(v) !== me || !v.dom.isConnected) return;
    const k = Math.min(1, (t - t0) / 220);
    s.scrollTop = from + (to - from) * (1 - (1 - k) ** 3);
    if (k < 1) requestAnimationFrame(step);
    // the heights of the lines are known now: exactly there
    else s.removeEventListener('wheel', stop), v.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
  };
  requestAnimationFrame(step);
}
