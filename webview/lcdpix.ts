import { fontA00 } from '@wokwi/elements';
import { letterOf } from './letters';
import type { LcdFrame } from './state';

/* Pixel layer of an LCD animation image. A cell is 5×8 pixels, stored like the screen wants it:
 * 8 rows, 5 bits each, bit 4 = leftmost pixel. The screen can show only 8 different drawn cells at once. */
export const MAX_CELLS = 8;

const codeOf = (ch: string) => {
  let c = ch === '°' ? 0xdf : letterOf(ch)?.rom ?? (ch.normalize('NFD').replace(/[̀-ͯ]/g, '').charCodeAt(0) || 32);
  if (c < 32 || (c > 127 && !letterOf(ch)?.rom && c !== 0xdf)) c = 63;
  return c;
};
/** The pixels of a letter, in the cell format. */
export function glyphBits(ch: string): number[] {
  const l = letterOf(ch);
  if (l && !l.rom) return l.rows;
  const code = codeOf(ch);
  return Array.from({ length: 8 }, (_, y) => {
    let v = 0;
    for (let x = 0; x < 5; x++) if (fontA00[code * 8 + y] & (1 << x)) v |= 1 << (4 - x);
    return v;
  });
}
const lineOf = (f: LcdFrame, row: number) => (row ? f.l2 : f.l1) ?? '';
/** What a cell shows: its drawn pixels, or else its letter. */
export function cellBits(f: LcdFrame, idx: number): number[] {
  return f.px?.[idx] ?? glyphBits(lineOf(f, idx >> 4)[idx & 15] ?? ' ');
}
/** Drawn cells that differ from each other (they share one of the 8 screen characters). */
export function uniqueCells(f: LcdFrame): { key: string; bits: number[] }[] {
  const seen = new Map<string, number[]>();
  for (const k of Object.keys(f.px ?? {})) {
    const b = f.px![Number(k)];
    seen.set(b.join(','), b);
  }
  return [...seen].map(([key, bits]) => ({ key, bits }));
}
/** Paints the whole screen image: 16×2 cells. */
export function paintFrame(ctx: CanvasRenderingContext2D, f: LcdFrame | undefined, k: number) {
  ctx.fillStyle = '#1d6b3a';
  ctx.fillRect(0, 0, 80 * k, 16 * k);
  if (!f) return;
  for (let idx = 0; idx < 32; idx++) {
    const bits = cellBits(f, idx);
    const drawn = !!f.px?.[idx];
    const ox = (idx & 15) * 5;
    const oy = (idx >> 4) * 8;
    if (drawn) {
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.fillRect(ox * k, oy * k, 5 * k, 8 * k);
    }
    ctx.fillStyle = '#0b2a14';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) if (bits[y] & (1 << (4 - x))) ctx.fillRect((ox + x) * k, (oy + y) * k, k - 1, k - 1);
  }
}
