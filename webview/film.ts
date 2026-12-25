/* « Scène animée »: the key frames (time → value) kept in the blocks, how they are read, and the little field that shows them. */
import * as Blockly from 'blockly/core';

export type Keys = [number, number][]; // [ms, value]
export const parseKeys = (s: string): Keys => String(s ?? '').split(';').map((x) => x.split(':').map(Number) as [number, number]).filter((k) => k.length === 2 && k.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
export const keysText = (k: Keys) => [...k].sort((a, b) => a[0] - b[0]).map(([t, v]) => `${Math.round(t)}:${Math.round(v)}`).join(';');
/** The same sum as filmVal() on the board. */
export function keyValue(k: Keys, soft: boolean, t: number): number {
  if (!k.length) return 0;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) {
    let f = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
    if (soft) f = f * f * (3 - 2 * f);
    return Math.round(k[i - 1][1] + (k[i][1] - k[i - 1][1]) * f);
  }
  return k.at(-1)![1];
}
/** « 500-1500;2000-3000 »: when an element is there. */
export const parseSpans = (s: string): [number, number][] => String(s ?? '').split(';').map((x) => x.split('-').map(Number) as [number, number]).filter((k) => k.length === 2 && k.every(Number.isFinite));
export const spansText = (l: [number, number][]) => l.map(([a, b]) => `${Math.round(a)}-${Math.round(b)}`).join(';');

/** The moment shown by the editor, in ms; far away = everything at its last place. */
export const now = { t: 1e9 };
export const valueNow = (b: Blockly.Block) => keyValue(parseKeys(b.getFieldValue('KEYS')), b.getFieldValue('EASE') !== '0', now.t);
export const seenNow = (b: Blockly.Block) => {
  let s: Blockly.Block | null = b.getSurroundParent();
  while (s && s.type !== 'comp_scr_film') s = s.getSurroundParent();
  const end = Number(s?.getFieldValue('MS') ?? 3000), t = Math.min(now.t, end);
  return parseSpans(b.getFieldValue('KEYS')).some(([a, z]) => t >= a && (t < z || z >= end)) && (b.getFieldValue('MODE') !== 'blink' || now.t > 1e8 || Math.floor(now.t / 250) % 2 === 0);
};
export const filmOf = (b: Blockly.Block | null): Blockly.Block | null => {
  for (let s = b; s; s = s.getSurroundParent()) if (s.type === 'comp_scr_film') return s;
  return null;
};
/** The symbol a block is written in. */
export const symbolOf = (b: Blockly.Block): Blockly.Block | null => { const r = b.getRootBlock(); return r.type === 'ecran_symbole' ? r : null; };
const fixed = (b: Blockly.Block, n: string) => { const x = b.getInputTargetBlock(n); return x?.type === 'math_number' ? Number(x.getFieldValue('NUM')) : x?.type === 'film_val' ? parseKeys(x.getFieldValue('KEYS')).at(-1)?.[1] ?? null : null; };
/** First column and first line of a symbol: where it is put is counted from there. */
export function symbolOrigin(def: Blockly.Block, cw: number, ch: number): { col: number; row: number } {
  const kept = /^o:(\d+),(\d+)$/.exec(def.data ?? ''); // decided when the symbol was made: what is added later moves nothing
  if (kept) return { col: Number(kept[1]), row: Number(kept[2]) };
  let col = Infinity, row = Infinity;
  for (const b of def.getDescendants(false)) {
    if (!b.previousConnection || !b.isEnabled() || b === def) continue;
    const z = b.type === 'comp_oled_print' && b.getFieldValue('SIZE') === '2' ? 2 : 1, r = b.getInput('R') ? fixed(b, 'R') ?? 0 : 0;
    const xs = ['X', 'X1', 'X2'].map((n) => fixed(b, n)).filter((v) => v !== null) as number[], ys = ['Y', 'Y1', 'Y2'].map((n) => fixed(b, n)).filter((v) => v !== null) as number[];
    if (xs.length) col = Math.min(col, Math.floor((Math.min(...xs) - r) / cw) + 1);
    if (ys.length) row = Math.min(row, Math.floor((Math.min(...ys) - r) / ch) + 1);
    if (b.getInput('ROW')) (row = Math.min(row, ((fixed(b, 'ROW') ?? 1) - 1) * z + 1)), (col = Math.min(col, ((fixed(b, 'COL') ?? 1) - 1) * z + 1));
  }
  return { col: Number.isFinite(col) ? Math.max(1, col) : 1, row: Number.isFinite(row) ? Math.max(1, row) : 1 };
}
export const symbolOptions = (ws: Blockly.Workspace | null | undefined): [string, string][] => {
  const l = (ws?.getBlocksByType('ecran_symbole', false) ?? []).map((b) => [String(b.getFieldValue('NAME') || '?'), b.id] as [string, string]);
  return l.length ? l : [['?', '']];
};

let open: (b: Blockly.Block) => void = () => {};
export const onFilmField = (f: (b: Blockly.Block) => void) => (open = f);
/** « 10 → 60 »; a click opens the timeline. */
class FieldFilm extends Blockly.Field<string> {
  EDITABLE = true;
  SERIALIZABLE = true;
  CURSOR = 'pointer';
  static fromJson(o: any) {
    return new FieldFilm(o.value ?? '0:0');
  }
  protected doClassValidation_(v?: any) {
    return typeof v === 'string' && /^(-?\d+[:-]-?\d+)(;-?\d+[:-]-?\d+)*$/.test(v) ? v : null;
  }
  protected showEditor_() {
    const b = this.getSourceBlock();
    if (b && !b.isInFlyout) open(b);
  }
  protected getText_() {
    const v = this.getValue() ?? '';
    if (v.includes(':')) { const k = parseKeys(v).map((x) => x[1]); return k.length > 4 ? `${k.slice(0, 3).join(' → ')} → …` : k.join(' → '); }
    return parseSpans(v).map(([a, b]) => `${a / 1000} – ${b / 1000} s`).join(', ').replace(/\./g, ',');
  }
}
Blockly.fieldRegistry.register('field_film', FieldFilm as any);
