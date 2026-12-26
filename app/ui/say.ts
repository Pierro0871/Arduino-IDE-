/* The error, in French, at the end of its line, with « Réparer »; and « Transformer »: the small bar over a selection. */
import { forEachDiagnostic, type Diagnostic } from '@codemirror/lint';
import { type Extension, Prec, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, keymap, showTooltip, ViewPlugin, type ViewUpdate, WidgetType } from '@codemirror/view';
import { apply, options, type Done, type Option } from './refactor';
import { startStops } from './stops';

class Message extends WidgetType {
  constructor(private d: Diagnostic, private more: number) { super(); }
  eq(o: Message) { return o.d.message === this.d.message && o.more === this.more && o.d.severity === this.d.severity && o.d.actions?.[0]?.name === this.d.actions?.[0]?.name; }
  toDOM(v: EditorView) {
    const e = document.createElement('span'), t = document.createElement('span'), a = this.d.actions?.[0];
    e.className = 'cm-say ' + this.d.severity, (t.textContent = this.d.message.split('\n')[0] + (this.more ? ` (+${this.more})` : '')), (e.title = this.d.message), e.append(t);
    if (a) { const b = document.createElement('button'); b.textContent = 'Réparer', (b.title = a.name); b.onmousedown = (x) => x.preventDefault(); b.onclick = () => forEachDiagnostic(v.state, (d, from, to) => { if (d.message === this.d.message && d.actions?.[0]?.name === a.name && from <= v.posAtDOM(e) && v.state.doc.lineAt(from).number === v.state.doc.lineAt(v.posAtDOM(e)).number) d.actions![0].apply(v, from, to); }); e.append(b); }
    return e;
  }
  ignoreEvent() { return true; }
}
export const messages = (on: () => boolean): Extension => ViewPlugin.fromClass(class {
  deco: DecorationSet;
  constructor(v: EditorView) { this.deco = this.make(v); }
  update(u: ViewUpdate) { if (u.docChanged || u.transactions.some((t) => t.effects.length)) this.deco = this.make(u.view); }
  make(v: EditorView) {
    if (!on()) return Decoration.none;
    const l = new Map<number, Diagnostic[]>();
    forEachDiagnostic(v.state, (d, from) => { const n = v.state.doc.lineAt(from).number; l.set(n, [...(l.get(n) ?? []), d]); });
    return Decoration.set([...l].map(([n, d]) => { d.sort((a, b) => Number(b.severity === 'error') - Number(a.severity === 'error')); return Decoration.widget({ widget: new Message(d[0], d.length - 1), side: 1 }).range(v.state.doc.line(n).to); }), true);
  }
}, { decorations: (p) => p.deco });

/* ---------- transform ---------- */
export interface Changer { tryIt(v: EditorView): void; on(): boolean; ino(v: EditorView): boolean; explain(): void; toast(t: string): void }
export function doOption(v: EditorView, o: Option, h: Changer) {
  let r: Done | string;
  try { r = o.run(); } catch { r = 'Ces lignes sont trop particulières pour cette transformation.'; }
  if (typeof r === 'string') return h.toast(r);
  const len = apply(v.state.doc.toString(), r.changes).length;
  v.dispatch({ changes: r.changes, userEvent: 'refactor' }), v.focus();
  if (r.names?.every(([, b]) => b <= len)) startStops(v, [{ name: 'Son nom', ranges: r.names }]);
  if (r.note) h.toast(`${r.note}. Ctrl+Z pour annuler.`);
}
export const optionsAt = (v: EditorView, h: Changer) => { const m = v.state.selection.main; return options(v.state.doc.toString(), m.from, m.to, h.ino(v)); };
const setBar = StateEffect.define<boolean>();
export const selectionBar = (h: Changer): Extension => {
  const bar = StateField.define<boolean>({
    create: () => false,
    update(s, tr) { for (const e of tr.effects) if (e.is(setBar)) return e.value; return tr.docChanged || tr.selection ? false : s; },
    provide: (f) => showTooltip.compute([f], (s) => s.field(f) ? { pos: s.selection.main.from, above: true, create: (v) => {
      const dom = document.createElement('div'), put = (t: string, hint: string, run: () => void) => { const b = document.createElement('button'); b.textContent = t, (b.title = hint), (b.onmousedown = (e) => e.preventDefault()), (b.onclick = () => { v.dispatch({ effects: setBar.of(false) }), run(); }), dom.append(b); };
      dom.className = 'selbar';
      for (const o of optionsAt(v, h)) put(o.label, o.hint ?? '', () => doOption(v, o, h));
      put('Essayer', 'Joue seulement ces lignes dans la simulation (Ctrl+Entrée)', () => h.tryIt(v));
      put('Expliquer', 'Raconte ces lignes en français', () => h.explain());
      return { dom };
    } } : null),
  });
  return [bar, Prec.highest(keymap.of([{ key: 'Mod-Enter', run: (v) => (h.tryIt(v), true) }])), EditorView.domEventHandlers({ mouseup: (_e, v) => { setTimeout(() => { const m = v.state.selection.main; if (h.on() && v.dom.isConnected && !m.empty && v.state.selection.ranges.length === 1 && (/\n|;/.test(v.state.sliceDoc(m.from, m.to)) || optionsAt(v, h).length)) v.dispatch({ effects: setBar.of(true) }); }, 60); return false; } })];
};
