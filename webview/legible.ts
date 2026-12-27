/* « Lisible »: what cannot be read well on a page of a screen: cut, outside, too small, too pale, hidden by something else.
 * The page is drawn dot by dot in memory, as the editor does, and each dot remembers who wrote it. */
import { glyphBits } from './lcdpix';

export interface Pen { px: (x: number, y: number, w?: number, h?: number, c?: string) => void; text: (s: string, x: number, y: number, size: number, c?: string) => void; wipe: (x: number, y: number, w: number, h: number) => void; pic: (img: any, x: number, y: number, w: number, h: number) => void }
export interface Thing {
  id: string; x: number; y: number; w: number; h: number; over: number; draw: (p: Pen) => void;
  /** Letters to read, a gauge, or a simple shape. */
  kind: 'text' | 'bar' | 'shape';
  /** Shown only then: what is under it at other times is not hidden. */
  when: string;
  /** Between two waits of the program: what comes later replaces it on purpose. */
  moment: string;
  /** Dots of one dot of a letter, when it can grow. */
  size?: number;
}
export interface Page { w: number; h: number; bg: string; on: string; back?: string; /** size of one dot, in mm; 0: one dot is always big enough */ mm: number; /** the normal letters are that small: only an idea, if there is room */ normal: boolean }
export interface Fault { id: string; what: 'cut' | 'out' | 'small' | 'pale' | 'hidden'; idea?: boolean; by?: string; n?: number }

const NAMES: Record<string, number> = { orange: 0xffa500, white: 0xffffff, black: 0, red: 0xff0000 };
export function rgbOf(c: string): number {
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c)?.[1];
  if (h) return parseInt(h.length === 3 ? [...h].map((x) => x + x).join('') : h, 16);
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
  return m ? (Math.min(255, +m[1]) << 16) | (Math.min(255, +m[2]) << 8) | Math.min(255, +m[3]) : NAMES[c] ?? 0xffffff;
}
const light = (v: number) => [16, 8, 0].map((s) => ((v >> s) & 255) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
/** From 1 (the same) to 21 (black on white). */
export const contrast = (a: number, b: number) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const PHOTO = -1;

/** The colour, a little lighter or darker, that reads well on this one; black or white if it must. */
export function readable(c: number, on: number): number {
  const to = contrast(0xffffff, on) >= contrast(0, on) ? 255 : 0, mix = (k: number) => [16, 8, 0].reduce((v, s) => v | (Math.round(((c >> s) & 255) + (to - ((c >> s) & 255)) * k) << s), 0);
  for (let k = 0; k < 1; k += 0.1) if (contrast(mix(k), on) >= 4.6) return mix(k);
  return to ? 0xffffff : 0;
}
interface Ink { n: number; dots: Int32Array; color: Int32Array; under: Int32Array }
/** What is wrong, in the order of the page. `under`: the colour behind the letters of each element. */
export function faults(list: Thing[], page: Page, under = new Map<string, { ink: number; on: number; page: number }>()): Fault[] {
  const { w, h } = page, buf = new Int32Array(w * h).fill(rgbOf(page.back ?? page.bg)), who = new Int32Array(w * h).fill(-1), inks: Ink[] = [], pages: number[] = [];
  const bg = rgbOf(page.bg), on = rgbOf(page.on);
  list.forEach((it, i) => {
    const dots: number[] = [], color: number[] = [], behind: number[] = [];
    const box = (x: number, y: number, bw: number, bh: number, v: number, ink: boolean) => {
      for (let b = Math.max(0, Math.round(y)); b < Math.min(h, Math.round(y + bh)); b++) for (let a = Math.max(0, Math.round(x)); a < Math.min(w, Math.round(x + bw)); a++) {
        const k = b * w + a;
        if (ink) dots.push(k), color.push(v), behind.push(buf[k]);
        buf[k] = v, who[k] = i;
      }
    };
    const pen: Pen = {
      wipe: (x, y, a, b) => box(x, y, a, b, bg, false),
      pic: (_i, x, y, a, b) => box(x, y, a, b, PHOTO, it.kind !== 'text'),
      px: (x, y, a = 1, b = 1, c = '') => box(x, y, a, b, c === 'off' ? bg : c ? rgbOf(c) : on, it.kind !== 'text'),
      text: (s, x, y, z, c = '') => [...s].forEach((ch, n) => glyphBits(ch).forEach((r, j) => { for (let q = 0; q < 5; q++) if (r & (16 >> q)) box(x + (n * 6 + q) * z, y + j * z, z, z, c === 'off' ? bg : c ? rgbOf(c) : on, true); })),
    };
    // the main colour of the page there, before this element
    const seen = new Map<number, number>();
    if (it.kind === 'text') for (let b = Math.max(0, it.y); b < Math.min(h, it.y + it.h); b += 2) for (let a = Math.max(0, it.x); a < Math.min(w, it.x + it.w); a += 2) { const v = buf[Math.floor(b) * w + Math.floor(a)]; seen.set(v, (seen.get(v) ?? 0) + 1); }
    pages.push([...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? bg);
    it.draw(pen);
    inks.push({ n: dots.length, dots: Int32Array.from(dots), color: Int32Array.from(color), under: Int32Array.from(behind) });
  });
  const out: Fault[] = [], cross = (a: Thing, b: Thing) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  list.forEach((it, i) => {
    const ink = inks[i];
    if (it.kind !== 'shape') {
      if (it.over > 0) out.push({ id: it.id, what: 'cut', n: it.over });
      else if (it.x < 0 || it.y < 0 || it.y + it.h > h + 1 || (it.kind === 'bar' && it.x + it.w > w)) out.push({ id: it.id, what: 'out' });
    }
    // the other elements that come after, at the same moment and whatever happens
    const later = (b: number) => b > i && list[b].moment === it.moment && (!list[b].when || list[b].when === it.when);
    const lost = new Map<number, number>();
    ink.dots.forEach((k, n) => { if (who[k] !== i && buf[k] !== ink.color[n] && later(who[k])) lost.set(who[k], (lost.get(who[k]) ?? 0) + 1); });
    if (it.kind === 'text') for (let b = i + 1; b < list.length; b++) if (later(b) && list[b].kind === 'text') { const c = cross(it, list[b]) / Math.max(1, Math.min(it.w * it.h, list[b].w * list[b].h)); if (c > 0.15) lost.set(b, Math.max(lost.get(b) ?? 0, c * ink.n)); }
    const all = [...lost.values()].reduce((a, b) => a + b, 0), most = [...lost].sort((a, b) => b[1] - a[1])[0];
    if (most && ink.n && all / ink.n >= (it.kind === 'text' ? 0.12 : 0.95)) out.push({ id: it.id, what: 'hidden', by: list[most[0]].id });
    if (it.kind === 'shape' || !ink.n) return;
    // the colour of the letters against what is behind them, most of the time
    const pairs = new Map<string, number>();
    ink.dots.forEach((_k, n) => { if (ink.under[n] !== PHOTO && ink.color[n] !== PHOTO) { const p = ink.color[n] + ' ' + ink.under[n]; pairs.set(p, (pairs.get(p) ?? 0) + 1); } });
    const main = [...pairs].sort((a, b) => b[1] - a[1])[0];
    if (main && main[1] > ink.n / 3) {
      const [a, b] = main[0].split(' ').map(Number), c = contrast(a, b);
      under.set(it.id, { ink: a, on: b, page: pages[i] });
      if (c < (it.kind === 'text' ? 3 : 1.6)) out.push({ id: it.id, what: 'pale', n: Math.round(c * 10) / 10 });
    }
    if (it.kind !== 'text' || !it.size || !page.mm || it.over > 0) return;
    const tall = 7 * it.size * page.mm;
    if (tall >= 1.5) return;
    const big = { ...it, w: it.w * 2, h: it.h * 2 }, room = big.x + big.w <= w + 2 && big.y + big.h <= h + 1 && list.every((x, k) => k === i || x.kind === 'shape' || !cross(big, x));
    if (!page.normal || room) out.push({ id: it.id, what: 'small', n: Math.round(tall * 10) / 10, idea: page.normal });
  });
  return out;
}
