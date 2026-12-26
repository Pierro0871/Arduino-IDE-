/* « Photo vers écran »: a picture → the points and the colours of a screen. Only the sums here (the window is in photodlg.ts). */

export interface Photo {
  id: string;
  name: string;
  screen: 'oled' | 'tft';
  w: number;
  h: number;
  bits: 1 | 2 | 4 | 8 | 16; // for one dot. 16: its own colour; less: its rank in the list of colours
  pal?: number[]; // the colours (RGB 565)
  data: string; // base64: each line starts on a new byte, left dot in the high bits
}
export type RGB = Float32Array; // 3 numbers (0-255) for each dot

export const rowBytes = (w: number, bits: number) => Math.ceil((w * bits) / 8);
/** What it takes in the memory of the program. */
export const photoSize = (p: Pick<Photo, 'w' | 'h' | 'bits' | 'pal'>) => rowBytes(p.w, p.bits) * p.h + (p.pal?.length ?? 0) * 2;
const to565 = (r: number, g: number, b: number) => ((Math.max(0, Math.min(255, r)) >> 3) << 11) | ((Math.max(0, Math.min(255, g)) >> 2) << 5) | (Math.max(0, Math.min(255, b)) >> 3);
const from565 = (c: number): [number, number, number] => [((c >> 11) * 255) / 31, (((c >> 5) & 63) * 255) / 63, ((c & 31) * 255) / 31];

export const pack = (px: ArrayLike<number>, w: number, h: number, bits: number) => {
  const row = rowBytes(w, bits), out = new Uint8Array(row * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = px[y * w + x], at = y * row + ((x * bits) >> 3);
      if (bits === 16) (out[at] = v >> 8), (out[at + 1] = v & 255);
      else out[at] |= v << (8 - bits - ((x * bits) & 7));
    }
  return out;
};
export const b64 = (a: Uint8Array) => {
  let s = '';
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
};
export const photoBytes = (p: Photo) => Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0));
/** The colour of each dot; on a black and white screen, 0 or 0xFFFF. */
export function photoDots(p: Photo): Uint16Array {
  const d = photoBytes(p), row = rowBytes(p.w, p.bits), out = new Uint16Array(p.w * p.h), mask = (1 << p.bits) - 1;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const at = y * row + ((x * p.bits) >> 3);
      const v = p.bits === 16 ? (d[at] << 8) | d[at + 1] : (d[at] >> (8 - p.bits - ((x * p.bits) & 7))) & mask;
      out[y * p.w + x] = p.bits === 16 ? v : p.pal ? p.pal[v] ?? 0 : v ? 0xffff : 0;
    }
  return out;
}
export function photoRgba(p: Photo, on: [number, number, number] = [214, 236, 255], off: [number, number, number] = [5, 8, 15]): Uint8ClampedArray {
  const out = new Uint8ClampedArray(p.w * p.h * 4), mono = p.screen === 'oled';
  photoDots(p).forEach((c, i) => out.set([...(mono ? (c ? on : off) : from565(c)), 255], i * 4));
  return out;
}

/** The colours that say the most about the picture: the box that holds the widest mix is cut in two, again and again. */
export function bestColours(rgb: RGB, n: number): number[] {
  const count = new Map<number, number>();
  for (let i = 0; i < rgb.length; i += 3) {
    const c = to565(rgb[i], rgb[i + 1], rgb[i + 2]);
    count.set(c, (count.get(c) ?? 0) + 1);
  }
  if (count.size <= n) return [...count.keys()];
  type Dot = { v: [number, number, number]; n: number };
  const measure = (l: Dot[]) => {
    let axis = 0, worst = -1;
    for (let k = 0; k < 3; k++) {
      let s = 0, m = 0, q = 0;
      for (const d of l) (s += d.n), (m += d.v[k] * d.n), (q += d.v[k] ** 2 * d.n);
      const spread = (q - (m * m) / s) * [0.9, 1.2, 0.7][k];
      if (spread > worst) (worst = spread), (axis = k);
    }
    return { l, axis, worst: l.length > 1 ? worst : -1 };
  };
  const boxes = [measure([...count].map(([c, k]) => ({ v: from565(c), n: k })))];
  while (boxes.length < n) {
    boxes.sort((a, b) => b.worst - a.worst);
    const b = boxes[0];
    if (b.worst <= 0) break;
    b.l.sort((x, y) => x.v[b.axis] - y.v[b.axis]);
    const all = b.l.reduce((s, d) => s + d.n, 0);
    let half = 0, cut = 0;
    while (cut < b.l.length - 1 && half + b.l[cut].n <= all / 2) half += b.l[cut++].n;
    cut = Math.max(1, cut);
    boxes.splice(0, 1, measure(b.l.slice(0, cut)), measure(b.l.slice(cut)));
  }
  return [...new Set(boxes.map(({ l }) => {
    const s = l.reduce((a, d) => a + d.n, 0), m = [0, 1, 2].map((k) => l.reduce((a, d) => a + d.v[k] * d.n, 0) / s);
    return to565(m[0], m[1], m[2]);
  }))];
}

export interface Way { screen: 'oled' | 'tft'; colours: number; dither: boolean; light: number; contrast: number; negative?: boolean }
/** The picture as this screen can show it. light, contrast: -100 to 100. */
export function makePhoto(src: RGB, w: number, h: number, o: Way, id = '', name = ''): Photo {
  const rgb = new Float32Array(src), k = o.contrast >= 0 ? 1 + o.contrast / 40 : 1 + o.contrast / 110;
  for (let i = 0; i < rgb.length; i++) rgb[i] = (rgb[i] - 128) * k + 128 + o.light * 1.28;
  const spread = (at: Float32Array, n: number, x: number, y: number, c: number, err: number) => {
    if (x + 1 < w) at[(y * w + x + 1) * n + c] += (err * 7) / 16;
    if (y + 1 >= h) return;
    if (x) at[((y + 1) * w + x - 1) * n + c] += (err * 3) / 16;
    at[((y + 1) * w + x) * n + c] += (err * 5) / 16;
    if (x + 1 < w) at[((y + 1) * w + x + 1) * n + c] += err / 16;
  };
  const px = new Uint16Array(w * h);
  if (o.screen === 'oled') {
    const g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = Math.max(0, Math.min(255, 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2]));
    // clean lines: the limit is where the two halves of the picture are best told apart (Otsu)
    let limit = 128;
    if (!o.dither) {
      const hist = new Array(256).fill(0);
      g.forEach((v) => hist[Math.round(v)]++);
      let all = 0, below = 0, nb = 0, top = -1, last = 128;
      hist.forEach((n, v) => (all += n * v));
      hist.forEach((n, v) => {
        nb += n;
        below += n * v;
        if (!nb || nb === g.length) return;
        const d = nb * (g.length - nb) * (below / nb - (all - below) / (g.length - nb)) ** 2;
        if (d > top * 1.000001) (top = d), (limit = v + 0.5), (last = v);
        else if (n === 0 && last === v - 1 && d >= top * 0.999999) (last = v), (limit = (limit * 1 + v + 0.5) / 2);
      });
      limit -= o.light * 0.3; // the slider still does something when the limit follows the picture
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, v = g[i], on = v > limit;
        px[i] = on !== !!o.negative ? 1 : 0;
        if (o.dither) spread(g, 1, x, y, 0, v - (on ? 255 : 0));
      }
    return { id, name, screen: 'oled', w, h, bits: 1, data: b64(pack(px, w, h, 1)) };
  }
  if (o.negative) for (let i = 0; i < rgb.length; i++) rgb[i] = 255 - rgb[i];
  for (let i = 0; i < rgb.length; i++) rgb[i] = Math.max(0, Math.min(255, rgb[i]));
  if (o.colours > 256) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, c = to565(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
        px[i] = c;
        if (o.dither) from565(c).forEach((v, n) => spread(rgb, 3, x, y, n, rgb[i * 3 + n] - v));
      }
    return { id, name, screen: 'tft', w, h, bits: 16, data: b64(pack(px, w, h, 16)) };
  }
  const pal = bestColours(rgb, o.colours), list = pal.map(from565), seen = new Map<number, number>();
  const near = (r: number, g: number, b: number) => {
    const key = to565(r, g, b);
    let at = seen.get(key);
    if (at === undefined) {
      let best = Infinity;
      list.forEach((c, i) => {
        const d = 0.9 * (c[0] - r) ** 2 + 1.2 * (c[1] - g) ** 2 + 0.7 * (c[2] - b) ** 2;
        if (d < best) (best = d), (at = i);
      });
      seen.set(key, at!);
    }
    return at!;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x, at = near(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      px[i] = at;
      if (o.dither) list[at].forEach((v, n) => spread(rgb, 3, x, y, n, rgb[i * 3 + n] - v));
    }
  const bits = pal.length <= 2 ? 1 : pal.length <= 4 ? 2 : pal.length <= 16 ? 4 : 8;
  return { id, name, screen: 'tft', w, h, bits, pal, data: b64(pack(px, w, h, bits)) };
}
/** The same picture at another size, for another screen. */
export function turnPhoto(p: Photo, w: number, h: number, screen: Photo['screen'], id: string): Photo {
  const dots = photoDots(p), rgb = new Float32Array(w * h * 3), up = w >= p.w;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * p.w) / w), x1 = up ? x0 + 1 : Math.max(x0 + 1, Math.floor(((x + 1) * p.w) / w)), y0 = Math.floor((y * p.h) / h), y1 = up ? y0 + 1 : Math.max(y0 + 1, Math.floor(((y + 1) * p.h) / h));
      let n = 0;
      const s = [0, 0, 0];
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) from565(dots[j * p.w + i]).forEach((v, k) => (s[k] += v)), n++;
      s.forEach((v, k) => (rgb[(y * w + x) * 3 + k] = v / n));
    }
  return makePhoto(rgb, w, h, { screen, colours: p.bits === 16 ? 65536 : p.pal?.length ?? 2, dither: p.screen === 'tft' && screen === 'oled', light: 0, contrast: 0 }, id, p.name);
}

/* ---------- the C++ ---------- */
const BAND = 30000; // the compiler of the Uno and Mega refuses arrays of more than 32767 bytes
export const photoVar = (p: Photo) => 'photo_' + (p.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'image') + '_' + p.id.slice(-4);
const linesOf = (p: Photo) => Math.max(1, Math.floor(BAND / rowBytes(p.w, p.bits)));
export const photoBands = (p: Photo) => Array.from({ length: Math.ceil(p.h / linesOf(p)) }, (_, k) => ({ y: k * linesOf(p), h: Math.min(linesOf(p), p.h - k * linesOf(p)) }));
export function photoData(p: Photo): string {
  const d = photoBytes(p), row = rowBytes(p.w, p.bits), v = photoVar(p);
  const rows = (a: ArrayLike<number>) => Array.from({ length: Math.ceil(a.length / 64) }, (_, k) => '  ' + Array.from(a).slice(k * 64, k * 64 + 64).join(',')).join(',\n');
  return `// Photo « ${p.name.replace(/[\r\n\\]/g, ' ')} » : ${p.w}×${p.h}, ${p.bits === 16 ? '65 000 couleurs' : p.pal ? `${p.pal.length} couleurs` : 'noir et blanc'}, ${photoSize(p)} octets\n${p.pal ? `const uint16_t ${v}_c[] PROGMEM = {${p.pal.map((c) => '0x' + c.toString(16).toUpperCase().padStart(4, '0')).join(', ')}};\n` : ''}${photoBands(p).map((b, k) => `const uint8_t ${v}_${k}[] PHOTO_LOIN = {\n${rows(d.subarray(b.y * row, (b.y + b.h) * row))}\n};`).join('\n')}`;
}
/** Where the bytes are. The Mega (and the simulation of the ESP32, which runs on one) reads its first 64 Ko only, except with other functions. */
export const photoNear = `#define PHOTO_LOIN PROGMEM
#define PHOTO_ICI(p) p
#define photoLire(a) pgm_read_byte(a)
typedef const uint8_t *PhotoAdresse;`;
export const photoFar = `#include <avr/pgmspace.h>
#define PHOTO_LOIN __attribute__((section(".fini7")))  // après le programme, pour laisser la place aux lettres
#define PHOTO_ICI(p) pgm_get_far_address(p)
#define photoLire(a) pgm_read_byte_far(a)
typedef uint32_t PhotoAdresse;`;
export const photoOled = `// Une photo en noir et blanc : 1 point par bit
void photoMorceau(PhotoAdresse d, int l, int h, int x, int y) {
  int pas = (l + 7) / 8;
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++)
      if (x + i >= 0 && x + i < 128 && y + j >= 0 && y + j < OLED_HAUTEUR) oledPixel(x + i, y + j, photoLire(d + (uint32_t)j * pas + i / 8) & (0x80 >> (i % 8)));
}`;
export const photoTft = `// Une photo : chaque point est un numéro dans la liste des couleurs, ou sa propre couleur (16 bits)
void photoMorceau(PhotoAdresse d, const uint16_t *couleurs, uint8_t bits, int l, int h, int x, int y) {
  uint32_t pas = ((uint32_t)l * bits + 7) / 8;
  int g = max(0, -x), n = min(l, TFT_L - x) - g;  // seulement ce qui tient sur l'écran
  int haut = max(0, -y), bas = min(h, TFT_H - y);
  if (n <= 0 || bas <= haut) return;
  tftFenetre(x + g, y + haut, x + g + n - 1, y + bas - 1);
  digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
#if defined(ESP32) || defined(ESP8266)
  static uint8_t ligne[TFT_L * 2];  // une ligne entière d'un coup : beaucoup plus rapide
#endif
  for (int j = haut; j < bas; j++) {
    PhotoAdresse p = d + j * pas;
    for (int i = g; i < g + n; i++) {
      uint16_t c;
      if (bits == 16) c = ((uint16_t)photoLire(p + i * 2) << 8) | photoLire(p + i * 2 + 1);
      else c = pgm_read_word(&couleurs[(photoLire(p + ((long)i * bits >> 3)) >> (8 - bits - ((i * bits) & 7))) & ((1 << bits) - 1)]);
#if defined(ESP32) || defined(ESP8266)
      ligne[(i - g) * 2] = c >> 8; ligne[(i - g) * 2 + 1] = c & 0xFF;
    }
    SPI.writeBytes(ligne, n * 2);
    yield();
#else
      SPI.transfer(c >> 8); SPI.transfer(c & 0xFF);
    }
#endif
  }
  digitalWrite(TFT_CS, HIGH);
}`;
