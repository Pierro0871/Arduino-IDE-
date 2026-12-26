/* In the program, while it plays beside: the value at the end of the line, the line being done; and every place of the variable under the mouse. */
import { RangeSet, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, ViewPlugin, WidgetType, type ViewUpdate } from '@codemirror/view';
import { target, usesOf, type Files } from './lang';

export interface Value { name: string; text: string; test?: boolean }
const setLive = StateEffect.define<{ line: number; vals: Map<number, Value[]> } | null>();
class Val extends WidgetType {
  constructor(private v: Value[]) { super(); }
  eq(o: Val) { return this.v.length === o.v.length && this.v.every((x, i) => x.text === o.v[i].text && x.name === o.v[i].name); }
  toDOM() { const e = document.createElement('span'); e.className = 'cm-vals'; this.fill(e); return e; }
  updateDOM(e: HTMLElement) { this.fill(e); return true; }
  private fill(e: HTMLElement) {
    // the same pieces of the page are kept: only the text changes, several times a second
    while (e.children.length > this.v.length) e.lastChild!.remove();
    this.v.forEach((x, i) => { const s = (e.children[i] as HTMLElement) ?? e.appendChild(document.createElement('span')), t = x.test ? x.text : `${x.name} = ${x.text}`; s.className = x.test ? x.text : ''; if (s.textContent !== t) s.textContent = t; });
  }
  ignoreEvent() { return true; }
}
const live = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    d = d.map(tr.changes);
    for (const e of tr.effects) if (e.is(setLive)) {
      if (!e.value) return Decoration.none;
      const doc = tr.state.doc, out = [];
      if (e.value.line >= 1 && e.value.line <= doc.lines) out.push(Decoration.line({ class: 'cm-now' }).range(doc.line(e.value.line).from));
      for (const [l, v] of e.value.vals) if (l >= 1 && l <= doc.lines) out.push(Decoration.widget({ widget: new Val(v), side: 2 }).range(doc.line(l).to));
      d = Decoration.set(out, true);
    }
    return d;
  },
  provide: (f) => EditorView.decorations.from(f),
});
export const showLive = (v: EditorView, line: number, vals: Map<number, Value[]>) => v.dispatch({ effects: setLive.of({ line, vals }) });
export const hideLive = (v: EditorView) => v.dispatch({ effects: setLive.of(null) });

const setTold = StateEffect.define<number>();
/** The line of the program told by the sentence under the mouse. */
export const told = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) { for (const e of tr.effects) if (e.is(setTold)) return e.value >= 1 && e.value <= tr.state.doc.lines ? Decoration.set([Decoration.line({ class: 'cm-told' }).range(tr.state.doc.line(e.value).from)]) : Decoration.none; return d.map(tr.changes); },
  provide: (f) => EditorView.decorations.from(f),
});
export const tellLine = (v: EditorView, line: number) => v.dispatch({ effects: setTold.of(line) });

/* ---------- every place of the name under the mouse ---------- */
const setUses = StateEffect.define<{ from: number; to: number; write: boolean; made: boolean }[]>();
export const uses = StateField.define<{ deco: DecorationSet; places: number[] }>({
  create: () => ({ deco: Decoration.none, places: [] }),
  update(d, tr) {
    for (const e of tr.effects) if (e.is(setUses)) return { deco: RangeSet.of(e.value.map((p) => Decoration.mark({ class: 'cm-use' + (p.made ? ' made' : p.write ? ' write' : '') }).range(p.from, p.to)), true), places: e.value.map((p) => p.from) };
    return tr.docChanged ? { deco: Decoration.none, places: [] } : d;
  },
  provide: (f) => EditorView.decorations.from(f, (x) => x.deco),
});
/** Does this place change the variable: « x = », « x++ », « --x ». */
const writes = (t: string, a: number, b: number) => /^\s*(?:\[[^\]]*\]\s*)?(?:=(?!=)|[-+*/%&|^]=|<<=|>>=|\+\+|--)/.test(t.slice(b, b + 40)) || /(?:\+\+|--)\s*$/.test(t.slice(Math.max(0, a - 4), a));
export function placesOf(files: Files, file: string, pos: number) {
  const t = target(files, file, pos);
  if (!t) return null;
  const all = usesOf(files, t);
  return { all, name: t.decl.name, made: { file: t.file, from: t.decl.from }, here: all.filter((p) => p.file === file).map((p) => ({ from: p.from, to: p.to, made: t.file === file && p.from === t.decl.from, write: writes(files[file], p.from, p.to) })) };
}
export const highlightUses = (o: { on(): boolean; files(): Files; file(v: EditorView): string }): Extension => [uses, live, told, ViewPlugin.fromClass(class {
  private at = -1; private timer = 0;
  constructor(private v: EditorView) {}
  over(pos: number | null) {
    const s = this.v.state, w = pos === null ? null : s.wordAt(pos), from = w && /^[A-Za-z_]/.test(s.sliceDoc(w.from, w.from + 1)) ? w.from : -1;
    if (from === this.at) return;
    this.at = from;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      const file = o.file(this.v), p = from < 0 || s !== this.v.state && s.doc !== this.v.state.doc ? null : placesOf({ ...o.files(), [file]: s.doc.toString() }, file, from);
      if (p?.here.length || this.v.state.field(uses).places.length) this.v.dispatch({ effects: setUses.of(p?.here ?? []) });
    }, from < 0 ? 160 : 70);
  }
  update(u: ViewUpdate) { if (u.docChanged) this.at = -1; }
  destroy() { clearTimeout(this.timer); }
}, { eventHandlers: {
  mousemove(e, v) { this.over(e.buttons || !o.on() ? null : v.posAtCoords({ x: e.clientX, y: e.clientY })); }, mouseleave() { this.over(null); },
} })];
