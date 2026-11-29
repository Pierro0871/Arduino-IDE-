/* Fills for the drawing editors: gradients, dot patterns (pointillism), hatching… and outline / shadow.
 * A pattern tells, for each pixel, whether it takes the second colour; a gradient changes the density across the area. */

export type PatternKind = 'bayer' | 'dots' | 'random' | 'checker' | 'hlines' | 'vlines' | 'hatch' | 'cross' | 'bricks';
export type GradientKind = 'none' | 'h' | 'v' | 'd' | 'radial';
export const PATTERNS: [PatternKind, string][] = [
  ['bayer', 'trame fine (gris)'], ['dots', 'points réguliers'], ['random', 'points au hasard'], ['checker', 'damier'],
  ['hlines', 'lignes'], ['vlines', 'colonnes'], ['hatch', 'hachures'], ['cross', 'quadrillage'], ['bricks', 'briques'],
];
export const GRADIENTS: [GradientKind, string][] = [['none', 'uniforme'], ['h', 'dégradé →'], ['v', 'dégradé ↓'], ['d', 'dégradé ↘'], ['radial', 'dégradé rond']];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A repeatable « random » number for a pixel (the same picture each time). */
const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Does pixel (x, y) take the second colour, for this density (0 to 1)? */
export function patternOn(kind: PatternKind, x: number, y: number, d: number): boolean {
  if (d <= 0) return false;
  if (d >= 1) return true;
  const step = Math.max(2, Math.round(2 + (1 - d) * 6)); // fewer, more spaced marks when the density goes down
  switch (kind) {
    case 'bayer':
      return BAYER[(y & 3) * 4 + (x & 3)] / 16 < d;
    case 'random':
      return hash(x, y) < d;
    case 'dots': {
      // round dots on a grid, bigger when denser
      const s = 4;
      const cx = (x % s) - (s - 1) / 2, cy = (y % s) - (s - 1) / 2;
      return Math.hypot(cx, cy) < d * s * 0.75;
    }
    case 'checker':
      return ((Math.floor(x / Math.max(1, Math.round(d * 4))) + Math.floor(y / Math.max(1, Math.round(d * 4)))) & 1) === 0;
    case 'hlines':
      return y % step < Math.max(1, Math.round(d * step));
    case 'vlines':
      return x % step < Math.max(1, Math.round(d * step));
    case 'hatch':
      return (x + y) % step < Math.max(1, Math.round(d * step));
    case 'cross':
      return x % step === 0 || y % step === 0 || (d > 0.6 && (x + y) % 2 === 0);
    case 'bricks': {
      const row = Math.floor(y / 4);
      return y % 4 === 0 || (x + (row & 1) * 4) % 8 === 0 || hash(x, y) < d * 0.3;
    }
  }
}

/** Position along a gradient, 0 to 1, for a pixel of a w×h area (x, y inside it). */
export function gradientAt(kind: GradientKind, x: number, y: number, w: number, h: number): number {
  const fx = w > 1 ? x / (w - 1) : 0, fy = h > 1 ? y / (h - 1) : 0;
  if (kind === 'h') return fx;
  if (kind === 'v') return fy;
  if (kind === 'd') return (fx + fy) / 2;
  if (kind === 'radial') return Math.min(1, Math.hypot(fx - 0.5, fy - 0.5) / 0.7071);
  return 1;
}

/** The colour of a pixel of a filled area: colour 1 or colour 2 (palette screens), or a mixed colour (full colour). */
export function fillColor(o: { pattern: PatternKind; gradient: GradientKind; density: number; c1: number; c2: number; mix?: (a: number, b: number, t: number) => number }, x: number, y: number, w: number, h: number): number {
  const g = o.gradient === 'none' ? o.density : gradientAt(o.gradient, x, y, w, h);
  if (o.mix && o.gradient !== 'none' && o.pattern === 'bayer') return o.mix(o.c1, o.c2, g); // a true gradient
  return patternOn(o.pattern, x, y, g) ? o.c2 : o.c1;
}

/** An outline of colour c around the drawing (pixels touching a lit one). */
export function outline(px: number[], w: number, h: number, c: number): number[] {
  const out = [...px];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (px[y * w + x]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (px[(y + dy) * w + x + dx] && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) {
          out[y * w + x] = c;
          break;
        }
    }
  return out;
}
/** A shadow of colour c, one pixel down and to the right, under the drawing. */
export function shadow(px: number[], w: number, h: number, c: number): number[] {
  const out = [...px];
  for (let y = h - 1; y >= 1; y--) for (let x = w - 1; x >= 1; x--) if (!px[y * w + x] && px[(y - 1) * w + x - 1]) out[y * w + x] = c;
  return out;
}

/* ---- full colour (TFT): RGB 565 ---- */
export const to565 = (r: number, g: number, b: number) => ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3);
export const from565 = (c: number): [number, number, number] => [((c >> 11) & 31) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31];
export const css565 = (c: number) => '#' + from565(c).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const mix565 = (a: number, b: number, t: number) => {
  const [r1, g1, b1] = from565(a), [r2, g2, b2] = from565(b);
  return to565(Math.round(r1 + (r2 - r1) * t), Math.round(g1 + (g2 - g1) * t), Math.round(b1 + (b2 - b1) * t));
};
