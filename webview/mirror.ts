/* « Voir le vrai écran »: the program sent to the real board also repeats on the USB cable everything it says to its screens.
 * Here, the same models as in the simulation (LCD, OLED, 7 segments) turn these bytes back into a picture. */
import { CPart, CircuitEditor, oledShift, tftDim } from './circuit';
import { i2cOf } from './measure';
import { segList } from './segments';
import { Ht16k33, LcdI2C, Oled, lcdFontWithGlyphs } from './simulator';
import { fontA00 } from '@wokwi/elements';

export const MIRROR_BAUD = 115200;
/** The screens that can be seen: not the TFT, whose pictures are too big for the cable. */
export const canMirror = (p: CPart) => p.type === 'lcd' || i2cOf(p) !== null && ['oled', 'ht16k33'].includes(p.type) || ['tm1637', 'max7219', 'seg4', 'seg7', 'display'].includes(p.type);

/** A message: \x02, the kind, a number (2 hex digits), the bytes 6 bits at a time, « 0 » when the module answered, \x03. */
const SPY = (addrs: number[]) => `// Copie de l'écran vers l'ordinateur (seulement pour « Voir le vrai écran »)
#include <Wire.h>
struct EcranCopie {
  uint16_t reste;
  uint8_t nb;
  bool suivi;
  void debut(char genre, uint8_t n) {
    Serial.write(2);
    Serial.write(genre);
    Serial.write("0123456789ABCDEF"[n >> 4]);
    Serial.write("0123456789ABCDEF"[n & 15]);
    nb = 0;
  }
  void octet(uint8_t v) {
    reste = (reste << 8) | v;
    for (nb += 8; nb >= 6; ) { nb -= 6; Serial.write(48 + ((reste >> nb) & 63)); }
  }
  void fin(bool ok) {
    if (nb) Serial.write(48 + ((reste << (6 - nb)) & 63));
    Serial.write(ok ? '!' : '?');
    Serial.write(3);
  }
  void cases(char genre, uint8_t n, const uint8_t *c, uint8_t combien) {
    debut(genre, n);
    while (combien--) octet(*c++);
    fin(true);
  }
  // les mêmes fonctions que Wire : elles passent tout au vrai Wire
  void begin() { Wire.begin(); }
  void begin(int sda, int scl) {
#if defined(ESP32) || defined(ESP8266)
    Wire.begin(sda, scl);
#endif
  }
  void end() { Wire.end(); }
  void setClock(uint32_t v) { Wire.setClock(v); }
  void beginTransmission(uint8_t a) {
    suivi = ${addrs.map((a) => `a == 0x${a.toString(16).toUpperCase()}`).join(' || ') || 'false'};
    if (suivi) debut('W', a);
    Wire.beginTransmission(a);
  }
  size_t write(int v) {
    if (suivi) octet(v);
    return Wire.write((uint8_t)v);
  }
  size_t write(const uint8_t *c, size_t n) {
    for (size_t i = 0; i < n; i++) write(c[i]);
    return n;
  }
  uint8_t endTransmission(bool stop = true) {
    uint8_t r = Wire.endTransmission(stop);
    if (suivi) fin(r == 0);
    suivi = false;
    return r;
  }
  uint8_t requestFrom(int a, int n) { return Wire.requestFrom((uint8_t)a, (uint8_t)n); }
  int available() { return Wire.available(); }
  int read() { return Wire.read(); }
} ecranCopie;
#define Wire ecranCopie
`;

/** The program of the user, which also tells what it sends to the screens. */
export function mirrorCode(code: string, parts: CPart[]): string {
  const addrs = parts.filter(canMirror).map(i2cOf).filter((a): a is number => a !== null);
  const own = segList().map((x, i) => (['seg4', 'seg7', 'display', 'max7219'].includes(x.p.type) ? i : -1)).filter((i) => i >= 0);
  code = code
    .replace(/^[ \t]*Serial\.begin\(\d+\);\n/gm, '')
    .replace('void setup() {\n', `void setup() {\n  Serial.begin(${MIRROR_BAUD});\n  ecranCopie.cases('R', 0, 0, 0);\n`)
    .replace(/(void tmEnvoyer\(\) \{\n)/, `$1  ecranCopie.cases('T', ${/\btmNum\b/.test(code) ? 'tmNum' : '0'}, tmSeg, ${/\bTM_NB\b/.test(code) ? 'TM_NB' : '4'});\n`)
    .replace(/(digitalWrite\(LCD_RS, v & 0x01\);)/, `ecranCopie.cases('P', 0, &v, 1);\n  $1`)
    .replace(/(digitalWrite\(AFF_VERROU, LOW\);)/, `const uint8_t copie[2] = {dizaines, unites};\n  ecranCopie.cases('D', 0, copie, 2);\n  $1`);
  if (own.length) code = code.replace(/(void segEnvoyer\(uint8_t a, const uint8_t \*c\) \{[\s\S]*?segSur\[a\] = true;\n)/, `$1  if (${own.map((i) => `a == ${i}`).join(' || ')}) ecranCopie.cases('S', a, c, SEG_TAILLE[a]);\n`);
  return SPY(addrs) + '\n' + code;
}

/** Reads the messages and draws the screens. Anything else the program writes comes back as text. */
export class Mirror {
  /** One drawing per screen, to put in the page. */
  els = new Map<string, any>();
  /** Does each screen answer? Missing: nothing heard yet. */
  ok = new Map<string, boolean>();
  frames = 0;
  started = false; // the start of the program was heard: the picture is complete
  private lcds = new Map<string, LcdI2C>();
  private oleds = new Map<string, Oled>();
  private hts = new Map<string, Ht16k33>();
  private rest = '';
  constructor(protected parts: CPart[]) {
    for (const p of parts) this.els.set(p.id, CircuitEditor.pictureOf(p));
    this.reset();
  }
  private reset() {
    for (const p of this.parts) {
      if (p.type === 'lcd') this.lcds.set(p.id, new LcdI2C(p.rows === 4 ? 20 : 16, p.rows === 4 ? 4 : 2));
      if (p.type === 'ht16k33') this.hts.set(p.id, new Ht16k33());
      if (p.type === 'oled') {
        const o = new Oled();
        o.offset = oledShift(p);
        this.oleds.set(p.id, o);
      }
    }
  }
  /** Returns the text that is not for the screens. */
  feed(data: string): string {
    let text = '';
    data = this.rest + data;
    this.rest = '';
    for (;;) {
      const a = data.indexOf('\x02');
      if (a < 0) return text + data.replace(/\x03/g, '');
      const b = data.indexOf('\x03', a);
      text += data.slice(0, a);
      if (b < 0) {
        this.rest = data.slice(a);
        if (this.rest.length > 4000) this.rest = '';
        return text;
      }
      // a cut message is followed by another start: only the last one is whole
      this.message(data.slice(data.lastIndexOf('\x02', b) + 1, b));
      data = data.slice(b + 1);
    }
  }
  /** Messages that are not about a screen (« Carte en direct »). */
  protected other(_kind: string, _n: number, _text: string) { return false; }
  private message(m: string) {
    const kind = m[0], n = parseInt(m.slice(1, 3), 16), ok = m.endsWith('!');
    if (!Number.isNaN(n) && this.other(kind, n, m.slice(3))) return;
    if (Number.isNaN(n) || !/[!?]$/.test(m)) return;
    const bytes: number[] = [];
    let acc = 0, nb = 0;
    for (const c of m.slice(3, -1)) {
      const v = c.charCodeAt(0) - 48;
      if (v < 0 || v > 63) return; // damaged on the way
      acc = ((acc << 6) | v) & 0xffff;
      if ((nb += 6) >= 8) bytes.push((acc >> (nb -= 8)) & 255);
    }
    this.frames++;
    if (kind === 'R') return (this.started = true), this.reset();
    if ('OLHF'.includes(kind)) return this.picture(kind, n, bytes);
    const segs = segList(), nth = (type: string, k: number) => this.parts.filter((p) => p.type === type)[k];
    const p = kind === 'W' ? this.parts.find((x) => i2cOf(x) === n) : kind === 'P' ? this.parts.find((x) => x.type === 'lcd' && x.lcdBus === 'parallele') : kind === 'T' ? nth('tm1637', 0) && segs.filter((x) => x.p.type === 'tm1637')[n]?.p : kind === 'D' ? nth('display', 0) : segs[n]?.p;
    if (!p) return;
    this.ok.set(p.id, ok);
    if (!ok) return;
    const dev = this.lcds.get(p.id) ?? this.oleds.get(p.id) ?? this.hts.get(p.id);
    if (dev) {
      dev.begin?.();
      if (kind === 'P') dev.write(bytes[0] | 0x0c), dev.write(bytes[0] | 8);
      else for (const v of bytes) dev.write(v);
      (dev as any).stop?.();
      return;
    }
    const el = this.els.get(p.id);
    if (el.show) el.show(bytes, true, p.bright ?? 7);
    else el.values = bytes.flatMap((v) => Array.from({ length: 8 }, (_, i) => (v >> i) & 1));
  }
  /** A whole screen at once (over the Wi-Fi). */
  private picture(kind: string, n: number, b: number[]) {
    const p = kind === 'F' ? this.parts.find((x) => x.type === 'tft') : n ? this.parts.find((x) => i2cOf(x) === n) : this.parts.find((x) => x.type === 'lcd' && x.lcdBus === 'parallele');
    if (!p) return;
    this.ok.set(p.id, true);
    const el = this.els.get(p.id);
    for (const m of [this.lcds, this.hts]) if (m.has(p.id)) m.get(p.id)!.dirty = false; // the picture is not made here
    if (kind === 'O') {
      const o = this.oleds.get(p.id)!;
      o.on = !!b[0], o.contrast = b[1] || 0xcf, o.rows = b[2] >= 16 ? b[2] : 64, o.vram.set(b.slice(3, 1027)), (o.dirty = true);
    } else if (kind === 'L') {
      const w = p.rows === 4 ? 20 : 16, out: number[] = [];
      for (let r = 0; r < (p.rows === 4 ? 4 : 2); r++) out.push(...b.slice(1 + [0, 40, 20, 60][r], 1 + [0, 40, 20, 60][r] + w));
      el.characters = new Uint8Array(out);
      el.backlight = !!b[0];
      el.font = lcdFontWithGlyphs(fontA00, new Uint8Array(b.slice(81, 145)));
    } else if (kind === 'H') el.show([0, 2, 6, 8].map((a) => b[a]), !!(b[16] && b[17]), b[18], !!(b[4] & 2));
    else {
      const c = el.canvas as HTMLCanvasElement | null, g = c?.getContext('2d');
      if (!c || !g) return;
      const w = tftDim(p)[0], img = g.createImageData(w, 20);
      let x = 0;
      for (let k = 0; k + 1 < b.length; k += 2) for (let r = b[k]; r-- && x < w * 20; x++) img.data.set([(b[k + 1] >> 5) * 36, ((b[k + 1] >> 2) & 7) * 36, (b[k + 1] & 3) * 85, 255], x * 4);
      g.putImageData(img, 0, n * 20);
    }
  }
  /** Draws what changed. */
  draw() {
    for (const [id, d] of this.lcds) if (d.dirty) {
      const el = this.els.get(id);
      el.characters = d.characters();
      el.backlight = d.light;
      el.font = lcdFontWithGlyphs(fontA00, d.cgram);
      d.dirty = false;
    }
    for (const [id, d] of this.oleds) if (d.dirty) {
      const el = this.els.get(id);
      el.show(d.vram, d.rows);
      if (el.canvas) el.canvas.style.opacity = String(d.on ? 0.35 + (0.65 * d.contrast) / 255 : 0);
      d.dirty = false;
    }
    for (const [id, d] of this.hts) if (d.dirty) this.els.get(id).show(d.cells, d.on, d.level, d.colon), (d.dirty = false);
  }
}

/** What a drawing shows, to compare two of them. */
export function lookOf(p: CPart, el: any): string {
  if (p.type === 'lcd') return Array.from(el.characters ?? []).join();
  if (p.type === 'oled') {
    const c = el.canvas as HTMLCanvasElement | null;
    return c ? Array.from(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 4 === 0)).join('') : '';
  }
  const digits = el.values && el.tagName !== 'BA-MAX7219' && el.tagName !== 'BA-HT16K33' ? [el] : Array.from((el as HTMLElement).querySelectorAll<any>('wokwi-7segment'));
  return digits.map((d: any) => Array.from(d.values ?? [], (v) => (Number(v) > 0.05 ? 1 : 0)).join('') + (d.colonValue ? ':' : '')).join('|');
}
/** Copies the drawing of the simulation on another one of the same kind. */
export function copyLook(p: CPart, from: any, to: any) {
  if (p.type === 'lcd') return void ((to.characters = from.characters), (to.font = from.font), (to.backlight = from.backlight));
  if (p.type === 'oled') {
    if (!from.canvas || !to.canvas) return;
    if (to.canvas.height !== from.canvas.height) to.canvas.height = from.canvas.height;
    to.canvas.getContext('2d')!.drawImage(from.canvas, 0, 0);
    to.canvas.style.opacity = from.canvas.style.opacity;
    return;
  }
  const a = Array.from((from as HTMLElement).querySelectorAll<any>('wokwi-7segment')), b = Array.from((to as HTMLElement).querySelectorAll<any>('wokwi-7segment'));
  if (!a.length) return void (to.values = from.values);
  a.forEach((x, i) => b[i] && ((b[i].values = x.values), (b[i].colon = x.colon), (b[i].colonValue = x.colonValue), (b[i].style.opacity = x.style.opacity)));
}
