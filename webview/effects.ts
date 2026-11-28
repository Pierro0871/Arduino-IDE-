/* Effects for the OLED drawings: each effect builds the frames of an animation from one picture.
 * A frame is 1024 bytes in the SSD1306 layout used by the drawing editor: 8 rows of 128 bytes, one bit per pixel. */

export const W = 128;
export const H = 64;

export const getPx = (f: Uint8Array, x: number, y: number) => (f[(y >> 3) * W + x] >> (y & 7)) & 1;
export const setPx = (f: Uint8Array, x: number, y: number, on: boolean) => {
  if (x < 0 || y < 0 || x >= W || y >= (f.length * 8) / W) return;
  const i = (y >> 3) * W + x;
  f[i] = on ? f[i] | (1 << (y & 7)) : f[i] & ~(1 << (y & 7));
};

export type EffectKind = 'glisser' | 'clignoter' | 'rideau' | 'dissolution';
/** Directions for sliding and curtains: the 8 compass points, as [dx, dy] (y grows downwards). */
export type Direction = 'gauche' | 'droite' | 'haut' | 'bas' | 'haut-gauche' | 'haut-droite' | 'bas-gauche' | 'bas-droite';
export const DIRECTIONS: Record<Direction, [number, number]> = {
  gauche: [-1, 0],
  droite: [1, 0],
  haut: [0, -1],
  bas: [0, 1],
  'haut-gauche': [-1, -1],
  'haut-droite': [1, -1],
  'bas-gauche': [-1, 1],
  'bas-droite': [1, 1],
};

export interface EffectOpts {
  kind: EffectKind;
  frames: number; // number of images made
  direction?: Direction;
  loop?: boolean; // sliding: the picture comes back where it started (seamless loop)
  h?: 32 | 64; // height of the picture in rows
}

/** Builds the frames of an effect from the picture shown now. */
export function makeEffect(src: Uint8Array, o: EffectOpts): Uint8Array[] {
  const H = o.h ?? 64; // the rows of this picture
  const size = (W * H) / 8;
  const n = Math.max(2, Math.min(64, Math.round(o.frames)));
  const out: Uint8Array[] = [];
  const dir = DIRECTIONS[o.direction ?? 'gauche'];
  if (o.kind === 'glisser') {
    // the picture moves by a fraction of its size on each image; a loop covers exactly one full wrap
    const [dx, dy] = dir;
    for (let k = 0; k < n; k++) {
      const f = new Uint8Array(size);
      const sx = Math.round((k * W * dx) / (o.loop === false ? n - 1 || 1 : n));
      const sy = Math.round((k * H * dy) / (o.loop === false ? n - 1 || 1 : n));
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          let ox = x - sx;
          let oy = y - sy;
          if (o.loop === false) {
            if (ox < 0 || ox >= W || oy < 0 || oy >= H) continue;
          } else {
            ox = ((ox % W) + W) % W;
            oy = ((oy % H) + H) % H;
          }
          if (getPx(src, ox, oy)) setPx(f, x, y, true);
        }
      out.push(f);
    }
    return out;
  }
  if (o.kind === 'clignoter') {
    // alternate the picture and its negative: a flashing sign
    const neg = new Uint8Array(size).map((_, i) => src[i] ^ 0xff);
    for (let k = 0; k < n; k++) out.push(new Uint8Array(k % 2 ? neg : src));
    return out;
  }
  if (o.kind === 'rideau') {
    // the picture is revealed by a curtain that travels in the chosen direction
    const [dx, dy] = dir;
    for (let k = 1; k <= n; k++) {
      const f = new Uint8Array(size);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          // position of the pixel along the direction of travel, 0 (start) to 1 (end); diagonals mix both axes
          const px = dx > 0 ? x / W : dx < 0 ? 1 - x / W : 0;
          const py = dy > 0 ? y / H : dy < 0 ? 1 - y / H : 0;
          const along = (Math.abs(dx) * px + Math.abs(dy) * py) / (Math.abs(dx) + Math.abs(dy));
          if (along < k / n && getPx(src, x, y)) setPx(f, x, y, true);
        }
      out.push(f);
    }
    return out;
  }
  // dissolution: the pixels appear one after the other, in a random order that is always the same
  const lit: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getPx(src, x, y)) lit.push([x, y]);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = lit.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [lit[i], lit[j]] = [lit[j], lit[i]];
  }
  for (let k = 1; k <= n; k++) {
    const f = new Uint8Array(size);
    const count = Math.round((lit.length * k) / n);
    for (let i = 0; i < count; i++) setPx(f, lit[i][0], lit[i][1], true);
    out.push(f);
  }
  return out;
}
