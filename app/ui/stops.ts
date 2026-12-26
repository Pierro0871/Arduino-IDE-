/* The blanks of a piece just put in: Tab goes to the next one, Maj+Tab back, Échap leaves. The same blank at two places is written once. */
import { EditorSelection, EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, showPanel, type Panel } from '@codemirror/view';
import type { Stop } from './pieces';

const setStops = StateEffect.define<{ stops: Stop[]; at: number } | null>();
export const stops = StateField.define<{ stops: Stop[]; at: number } | null>({
  create: () => null,
  update(s, tr) {
    for (const e of tr.effects) if (e.is(setStops)) return e.value;
    return s && tr.docChanged ? { ...s, stops: s.stops.map((x) => ({ ...x, ranges: x.ranges.map(([a, b]): [number, number] => [tr.changes.mapPos(a, -1), tr.changes.mapPos(b, 1)]) })) } : s;
  },
  provide: (f) => [
    EditorView.decorations.from(f, (s) => (s ? Decoration.set(s.stops.flatMap((x, i) => x.ranges.map(([a, b]) => ({ a, b, i }))).filter((r) => r.b > r.a).sort((x, y) => x.a - y.a).map((r) => Decoration.mark({ class: 'cm-blank' + (r.i === s.at ? ' on' : '') }).range(r.a, r.b))) : Decoration.none)),
    showPanel.from(f, (s) => (s ? (v): Panel => {
      const dom = document.createElement('div'), draw = (st: EditorState) => { const x = st.field(stops); dom.innerHTML = x ? `<b></b><span>${x.at + 1} sur ${x.stops.length} · <kbd>Tab</kbd> case suivante · <kbd>Échap</kbd> terminer</span>` : ''; if (x) dom.querySelector('b')!.textContent = x.stops[x.at].name; };
      dom.className = 'cm-blanks';
      draw(v.state);
      return { dom, update: (u) => u.state.field(stops) !== u.startState.field(stops) && draw(u.state) };
    } : null)),
  ],
});
export function goStop(v: EditorView, at: number): boolean {
  const s = v.state.field(stops, false);
  if (!s) return false;
  if (at < 0) return true;
  if (at >= s.stops.length) return endStops(v);
  v.dispatch({ effects: setStops.of({ ...s, at }), selection: EditorSelection.create(s.stops[at].ranges.map(([a, b]) => EditorSelection.range(a, b))), scrollIntoView: true });
  return true;
}
export const nextStop = (d: number) => (v: EditorView) => { const s = v.state.field(stops, false); return !!s && goStop(v, s.at + d); };
export function endStops(v: EditorView): boolean {
  if (!v.state.field(stops, false)) return false;
  v.dispatch({ effects: setStops.of(null), selection: { anchor: v.state.selection.main.to } });
  return true;
}
export function startStops(v: EditorView, list: Stop[]) {
  if (!list.length) return;
  v.dispatch({ effects: setStops.of({ stops: list, at: 0 }) }), goStop(v, 0);
}
