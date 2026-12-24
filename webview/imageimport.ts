/* Importing pictures for sprites and drawings:
 *  - pictures the browser reads (PNG, JPG, BMP, GIF, WEBP),
 *  - monochrome formats written as text: XBM, PBM (P1 / P4), and C arrays of bytes (image2cpp, Adafruit drawBitmap, SSD1306 pages). */

export interface Bitmap {
  w: number;
  h: number;
  rgba?: Uint8ClampedArray; // a picture
  lit?: Uint8Array; // a monochrome picture: 1 = lit pixel
}
export interface ArrayHint {
  w?: number;
  h?: number;
  vertical?: boolean; // C array in SSD1306 pages (8 vertical pixels per byte) instead of rows
}

const TEXT_EXT = /\.(xbm|pbm|h|c|cpp|ino|txt)$/i;

export async function decodeFile(file: File, hint: ArrayHint = {}): Promise<Bitmap> {
  if (TEXT_EXT.test(file.name) || /^P4/.test(await file.slice(0, 2).text())) {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (buf[0] === 0x50 && buf[1] === 0x34) return decodeP4(buf); // binary PBM
    const bm = decodeText(new TextDecoder().decode(buf), hint);
    if (!bm) throw new Error('format');
    return bm;
  }
  const img = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  return { w: img.width, h: img.height, rgba: g.getImageData(0, 0, img.width, img.height).data };
}

function decodeP4(buf: Uint8Array): Bitmap {
  // « P4 <w> <h> » then rows of bits, 1 = black (the ink: lit on the screen)
  let i = 2;
  const nums: number[] = [];
  while (nums.length < 2 && i < buf.length) {
    while (i < buf.length && /\s/.test(String.fromCharCode(buf[i]))) i++;
    if (buf[i] === 0x23) while (i < buf.length && buf[i] !== 10) i++;
    else {
      let s = '';
      while (i < buf.length && /\d/.test(String.fromCharCode(buf[i]))) s += String.fromCharCode(buf[i++]);
      if (s) nums.push(Number(s));
    }
  }
  i++; // the single space after the height
  const [w, h] = nums;
  const bpr = Math.ceil(w / 8);
  const lit = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lit[y * w + x] = (buf[i + y * bpr + (x >> 3)] >> (7 - (x & 7))) & 1;
  return { w, h, lit };
}

/** XBM, PBM P1, or a C array of bytes. */
export function decodeText(text: string, hint: ArrayHint = {}): Bitmap | null {
  const t = text.trim();
  if (/^P1\b/.test(t)) {
    const body = t.replace(/#.*$/gm, '').slice(2).trim().split(/\s+/);
    const w = Number(body[0]), h = Number(body[1]);
    const bits = body.slice(2).join('').replace(/[^01]/g, '');
    const lit = new Uint8Array(w * h);
    for (let k = 0; k < w * h; k++) lit[k] = bits[k] === '1' ? 1 : 0;
    return w && h ? { w, h, lit } : null;
  }
  const clean = t.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
  const body = clean.includes('{') ? clean.slice(clean.indexOf('{') + 1) : clean; // the size of « logo[128] » is not a byte
  // 0x3C, B00111100, 0b00111100 or 60; four hexadecimal digits = a 16-bit colour
  const values = [...body.matchAll(/\b(?:0[xX]([0-9a-fA-F]{1,4})|(?:0[bB]|B)([01]{8})|(\d{1,3}))\b/g)].filter((m) => clean.includes('{') || m[1] || m[2]);
  const bytes = values.map((m) => (m[1] ? parseInt(m[1], 16) : m[2] ? parseInt(m[2], 2) : Number(m[3])));
  const colour = values.length > 0 && values.filter((m) => (m[1]?.length ?? 0) > 2).length > values.length / 2;
  if (!bytes.length) return null;
  const xbmW = /#define\s+\w*_width\s+(\d+)/.exec(t);
  const xbmH = /#define\s+\w*_height\s+(\d+)/.exec(t);
  if (xbmW && xbmH) {
    // XBM: rows of bytes, least significant bit first
    const w = Number(xbmW[1]), h = Number(xbmH[1]);
    const bpr = Math.ceil(w / 8);
    const lit = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lit[y * w + x] = ((bytes[y * bpr + (x >> 3)] ?? 0) >> (x & 7)) & 1;
    return { w, h, lit };
  }
  // C array: the size comes from the hint, from a comment (image2cpp writes « 128x64px »), or is guessed
  const size = /(\d+)\s*x\s*(\d+)\s*px/i.exec(t) ?? /(\d+)\s*x\s*(\d+)/.exec(t.split('{')[0] ?? '');
  let w = hint.w || (size ? Number(size[1]) : 0);
  let h = hint.h || (size ? Number(size[2]) : 0);
  if (!w || !h) {
    // common sizes for the number of bytes
    const n = bytes.length * (colour ? 1 : 8);
    const known = [[128, 64], [128, 32], [64, 64], [32, 32], [16, 16], [8, 8], [48, 48], [24, 24], [160, 128], [320, 240]].find(([a, b]) => a * b === n);
    [w, h] = known ?? [Math.min(128, Math.round(Math.sqrt(n))), Math.max(1, Math.round(n / Math.min(128, Math.round(Math.sqrt(n)))))];
  }
  if (colour) {
    // one 16-bit colour per pixel (TFT screens)
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let k = 0; k < w * h; k++) {
      const v = bytes[k] ?? 0;
      rgba.set([((v >> 11) * 255) / 31, (((v >> 5) & 63) * 255) / 63, ((v & 31) * 255) / 31, 255], k * 4);
    }
    return { w, h, rgba };
  }
  const lit = new Uint8Array(w * h);
  if (hint.vertical) {
    // SSD1306 pages: a byte = 8 pixels one above the other, least significant bit at the top
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lit[y * w + x] = ((bytes[(y >> 3) * w + x] ?? 0) >> (y & 7)) & 1;
  } else {
    // rows, most significant bit first (Adafruit drawBitmap, image2cpp « horizontal »)
    const bpr = Math.ceil(w / 8);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lit[y * w + x] = ((bytes[y * bpr + (x >> 3)] ?? 0) >> (7 - (x & 7))) & 1;
  }
  return { w, h, lit };
}

/** The picture at w×h as colour indexes of the palette (index 0 = off).
 *  Black and white screens: threshold or dithering; « lit » is the ink (dark on a light picture, light on a dark one). */
export function toIndices(bm: Bitmap, w: number, h: number, palette: [number, number, number][], dither: boolean, invert: boolean, ink = 1): number[] {
  const out = new Array(w * h).fill(0);
  if (bm.lit) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = bm.lit[Math.floor((y * bm.h) / h) * bm.w + Math.floor((x * bm.w) / w)];
        out[y * w + x] = (v ? 1 : 0) ^ (invert ? 1 : 0) ? ink : 0;
      }
    return out;
  }
  // transparent pixels count as the background: white, or black behind a light drawing (a white logo would vanish)
  let light = 0, seen = 0;
  for (let k = 0; k < bm.rgba!.length; k += 4) {
    const al = bm.rgba![k + 3] / 255;
    light += al * (0.299 * bm.rgba![k] + 0.587 * bm.rgba![k + 1] + 0.114 * bm.rgba![k + 2]);
    seen += al;
  }
  const back = seen < bm.w * bm.h * 0.98 && light / (seen || 1) > 160 ? 0 : 255;
  // average of the source pixels that fall in each target pixel
  const rgb = new Float32Array(w * h * 3);
  const alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * bm.w) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * bm.w) / w));
      const y0 = Math.floor((y * bm.h) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * bm.h) / h));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          const k = (j * bm.w + i) * 4;
          const al = bm.rgba![k + 3] / 255;
          r += bm.rgba![k] * al + back * (1 - al);
          g += bm.rgba![k + 1] * al + back * (1 - al);
          b += bm.rgba![k + 2] * al + back * (1 - al);
          a += al;
          n++;
        }
      rgb.set([r / n, g / n, b / n], (y * w + x) * 3);
      alpha[y * w + x] = a / n;
    }
  if (palette.length <= 2) {
    const lum = new Float32Array(w * h);
    let mean = 0, lo = 255, hi = 0;
    for (let k = 0; k < w * h; k++) {
      lum[k] = 0.299 * rgb[k * 3] + 0.587 * rgb[k * 3 + 1] + 0.114 * rgb[k * 3 + 2];
      lo = Math.min(lo, lum[k]);
      hi = Math.max(hi, lum[k]);
    }
    // a pale or dark picture is spread over the whole range, otherwise it becomes one flat patch
    const k0 = hi - lo > 12 ? 255 / (hi - lo) : 1;
    for (let k = 0; k < w * h; k++) mean += lum[k] = k0 === 1 ? lum[k] : (lum[k] - lo) * k0;
    mean /= w * h;
    const darkInk = mean > 128; // a light picture: what is dark is the drawing
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        const v = darkInk ? 255 - lum[k] : lum[k];
        const on = v >= 128 ? 1 : 0;
        out[k] = (on ^ (invert ? 1 : 0)) ? ink : 0;
        if (dither) {
          const err = v - (on ? 255 : 0);
          const spread = (dx: number, dy: number, f: number) => {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || xx >= w || yy >= h) return;
            const kk = yy * w + xx;
            lum[kk] += (darkInk ? -1 : 1) * err * f;
          };
          spread(1, 0, 7 / 16), spread(-1, 1, 3 / 16), spread(0, 1, 5 / 16), spread(1, 1, 1 / 16);
        }
      }
    return out;
  }
  // colour screens: the nearest colour of the palette (index 0 is black)
  for (let k = 0; k < w * h; k++) {
    if (alpha[k] < 0.3) continue;
    let best = 0, d = Infinity;
    palette.forEach(([r, g, b], i) => {
      const e = (rgb[k * 3] - r) ** 2 + (rgb[k * 3 + 1] - g) ** 2 + (rgb[k * 3 + 2] - b) ** 2;
      if (e < d) [d, best] = [e, i];
    });
    out[k] = invert && best === 0 ? 1 : best;
  }
  return out;
}
export const hexToRgb = (css: string): [number, number, number] => [parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16)];
