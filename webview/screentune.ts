/* « Réglage guidé d'un écran »: a test picture on the real screen, what the person sees → the right settings. The board is told by the
 * serial line, so the real screen changes at once, without sending a program again. */
import type { CPart } from './circuit';

export interface Tune { swap: boolean; neg: boolean; flip: boolean; mirror: boolean; x: number; y: number; slow: boolean; sh: boolean; low: boolean; addr: number }
export const tuneOf = (p: CPart): Tune => ({ swap: !!p.tftSwap, neg: !!p.tftNeg, flip: !!p.flip, mirror: !!p.mirror, x: shiftOf(p)[0], y: shiftOf(p)[1], slow: !!p.tftSlow, sh: p.oledChip === 'sh1106', low: p.oledRows === 32, addr: p.i2cAddr ?? 0x3c });
/** Where the picture starts in the memory of the chip. */
export const shiftOf = (p?: CPart): [number, number] => p?.off ?? (p?.tftShift && p.tftChip === 'st7735' ? [2, 1] : [0, 0]);
/** What changes in the project. */
export function tunePatch(p: CPart, s: Tune): Partial<CPart> {
  const yes = (v: boolean) => v || undefined, off = s.x || s.y ? ([s.x, s.y] as [number, number]) : undefined;
  return p.type === 'tft'
    ? { tftSwap: yes(s.swap), tftNeg: yes(s.neg), tftSlow: yes(s.slow), flip: yes(s.flip) as true, mirror: yes(s.mirror) as true, off, tftShift: undefined }
    : { flip: yes(s.flip) as true, mirror: yes(s.mirror) as true, i2cAddr: s.addr, ...(p.oledChip === 'st7567' ? {} : { oledChip: s.sh ? 'sh1106' : undefined, oledRows: s.low && !s.sh ? 32 : undefined, ...(s.sh ? { officialLib: undefined } : {}) }) };
}
/** Order of the memory, red and blue (command 0x36). */
export const madctlOf = (chip: string | undefined, s: Pick<Tune, 'swap' | 'flip' | 'mirror'>) => (chip === 'st7735' ? 0xc0 : chip ? 0x00 : 0x48) ^ (s.swap ? 0x08 : 0) ^ (s.flip ? 0xc0 : 0) ^ (s.mirror ? 0x40 : 0);
export const negOf = (chip: string | undefined, neg: boolean) => (chip === 'st7789') !== neg;
/** The two orders that turn an OLED: columns, lines. */
export const oledTurn = (s: Pick<Tune, 'flip' | 'mirror'>, lcd = false): [number, number] => lcd ? [s.flip !== s.mirror ? 0xa0 : 0xa1, s.flip ? 0xc8 : 0xc0] : [s.flip !== s.mirror ? 0xa0 : 0xa1, s.flip ? 0xc0 : 0xc8];

/** What is written to the board for these settings. */
export const tuneOrder = (p: CPart, s: Tune) => p.type === 'tft'
  ? `T ${madctlOf(p.tftChip, s)} ${negOf(p.tftChip, s.neg) ? 1 : 0} ${s.x} ${s.y} ${s.slow ? 1 : 0}`
  : `O ${s.sh ? 1 : 0} ${s.low ? 32 : 64} ${oledTurn(s, p.oledChip === 'st7567').join(' ')} ${s.addr}`;

/* The picture: a frame on the very edge, a red, a green and a blue band with their letter, an arrow to the top and « L » in the top left corner. */
const L_ = ['1000', '1000', '1000', '1111'], R_ = ['110', '101', '110', '101', '101'], V_ = ['101', '101', '101', '101', '010'], B_ = ['110', '101', '110', '101', '110'];
const mask = (a: string[]) => a.map((r) => parseInt(r, 2)).join(', ');

export function tuneCode(p: CPart, s: Tune, pins: Record<string, string>, w: number, h: number): string {
  const read = `
void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'T' || c == 'O') { lire(); montrer(); Serial.println("@ok"); }
  }
  static unsigned long dit = 0;
  if (millis() - dit > 1500) { dit = millis(); dire(); }
}
`;
  if (p.type === 'tft') return `// Réglage guidé de l'écran couleur : une image de test, réglée par le port série
#include <SPI.h>
const uint8_t CS = ${pins.CS}, DC = ${pins['D/C']}, RST = ${pins.RST};
const int L = ${w}, H = ${h};
int madctl = ${madctlOf(p.tftChip, s)}, negatif = ${negOf(p.tftChip, s.neg) ? 1 : 0}, dx = ${s.x}, dy = ${s.y}, lent = ${s.slow ? 1 : 0};
const uint8_t LETTRES[3][5] = {{${mask(R_)}}, {${mask(V_)}}, {${mask(B_)}}};
void ordre(uint8_t c) { digitalWrite(DC, LOW); digitalWrite(CS, LOW); SPI.transfer(c); digitalWrite(CS, HIGH); }
void donnee(uint8_t d) { digitalWrite(DC, HIGH); digitalWrite(CS, LOW); SPI.transfer(d); digitalWrite(CS, HIGH); }
void bord(uint8_t c, int a, int b) { ordre(c); donnee(a >> 8); donnee(a & 255); donnee(b >> 8); donnee(b & 255); }
void boite(int x, int y, int l, int h, uint16_t c) {
  bord(0x2A, x + dx, x + dx + l - 1); bord(0x2B, y + dy, y + dy + h - 1); ordre(0x2C);
  digitalWrite(DC, HIGH); digitalWrite(CS, LOW);
  for (long n = (long)l * h; n > 0; n--) { SPI.transfer(c >> 8); SPI.transfer(c & 255); }
  digitalWrite(CS, HIGH);
}
long nombre() { return Serial.parseInt(); }
void lire() { madctl = nombre(); negatif = nombre(); dx = nombre(); dy = nombre(); lent = nombre(); }
void dire() { Serial.println("@pret"); }
void montrer() {
  SPI.setClockDivider(lent ? SPI_CLOCK_DIV8 : SPI_CLOCK_DIV2);
  ordre(0x36); donnee(madctl); ordre(negatif ? 0x21 : 0x20);
  boite(-dx, -dy, L + 2 * dx, H + 2 * dy, 0x0000);  // toute la mémoire, bords compris
  boite(0, 0, L, H, 0xFFFF);
  boite(1, 1, L - 2, H - 2, 0x0000);
  const int u = L / 24, g = u * 2;
  boite(g, g, u, u * 4, 0xFFFF); boite(g, g + u * 3, u * 4, u, 0xFFFF);  // « L » en haut à gauche
  for (int i = 0; i < 5; i++) boite(L / 2 - i * u - u / 2, g + i * u, (2 * i + 1) * u, u, 0xFFFF);  // la flèche vers le haut
  boite(L / 2 - u, g + 5 * u, 2 * u, 4 * u, 0xFFFF);
  const uint16_t COULEURS[3] = {0xF800, 0x07E0, 0x001F};
  const int y0 = g + 11 * u, e = (H - y0 - g) / 3;
  for (int k = 0; k < 3; k++) {
    boite(g, y0 + k * e, L - 2 * g, e - u / 2, COULEURS[k]);
    int t = (e - u) / 7;
    for (int j = 0; j < 5; j++) for (int i = 0; i < 3; i++)
      if (LETTRES[k][j] >> (2 - i) & 1) boite(L / 2 - 3 * t / 2 + i * t, y0 + k * e + t + j * t, t, t, 0xFFFF);
  }
}
void setup() {
  Serial.begin(9600);
  Serial.setTimeout(200);
  pinMode(CS, OUTPUT); pinMode(DC, OUTPUT); pinMode(RST, OUTPUT);
  digitalWrite(CS, HIGH);
  SPI.begin();
  digitalWrite(RST, HIGH); delay(5); digitalWrite(RST, LOW); delay(20); digitalWrite(RST, HIGH); delay(150);
  ordre(0x01); delay(150); ordre(0x11); delay(150);
  ordre(0x3A); donnee(0x55);
  montrer();
  ordre(0x13); ordre(0x29);
}
${read}`;
  const graphic = p.oledChip === 'st7567';
  return `// Réglage guidé de l'écran : une image de test, réglée par le port série
#include <Wire.h>
int sh = ${s.sh ? 1 : 0}, haut = ${s.low ? 32 : 64}, sensCol = ${oledTurn(s, graphic)[0]}, sensLig = ${oledTurn(s, graphic)[1]}, adresse = ${s.addr};
const uint8_t ADRESSES[] = {${s.addr}, ${(graphic ? [0x3f, 0x3e, 0x3c] : [0x3c, 0x3d]).filter((a) => a !== s.addr).join(', ')}};
bool trouve = false;
bool la(uint8_t a) { Wire.beginTransmission(a); return Wire.endTransmission() == 0; }
void ordre(uint8_t c) { Wire.beginTransmission(adresse); Wire.write(0x00); Wire.write(c); Wire.endTransmission(); }
void montrer();
long nombre() { return Serial.parseInt(); }
void lire() { sh = nombre(); haut = nombre(); sensCol = nombre(); sensLig = nombre(); adresse = nombre(); }
void dire() {
  if (!trouve || !la(adresse)) {
    trouve = false;
    for (uint8_t i = 0; i < sizeof(ADRESSES) && !trouve; i++) if (la(ADRESSES[i])) { adresse = ADRESSES[i]; trouve = true; }
    if (trouve) { delay(100); montrer(); }
  }
  if (trouve) { Serial.print("@adresse "); Serial.println(adresse); } else Serial.println("@rien");
}
const uint8_t L_GRAND[4] = {${mask(L_)}};
bool point(int x, int y) {
  if (x == 0 || y == 0 || x == 127 || y == haut - 1) return true;               // le cadre
  if (x >= 6 && x < 18 && y >= 6 && y < 18) return L_GRAND[(y - 6) / 3] >> (3 - (x - 6) / 3) & 1;  // « L » en haut à gauche
  int m = haut / 2 - 5, d = x > 64 ? x - 64 : 64 - x;                              // la flèche vers le haut
  if (y >= 5 && y < 5 + m / 2 && d <= y - 5) return true;
  if (y >= 5 + m / 2 && y < 5 + m && d <= 2) return true;
  if (y >= haut / 2 + 4 && y < haut - 5 && x >= 10 && x < 118) return (x / 6 + y / 6) & 1;  // le damier
  return false;
}
void montrer() {
  ${graphic ? `const uint8_t debut[] = {0xE2, 0xAE, 0x40, (uint8_t)sensCol, (uint8_t)sensLig, 0xA6, 0xA2, 0x2C, 0x2E, 0x2F, 0x23, 0x81, 0x32, 0xA4};
  for (uint8_t i = 0; i < sizeof(debut); i++) { ordre(debut[i]); if ((debut[i] & 0xF8) == 0x28) delay(50); }`
    : `const uint8_t debut[] = {0xAE, 0xD5, 0x80, 0xA8, (uint8_t)(haut - 1), 0xD3, 0x00, 0x40, 0x8D, 0x14, 0xAD, 0x8B, 0x20, 0x02, (uint8_t)sensCol, (uint8_t)sensLig,
                           0xDA, (uint8_t)(haut == 64 ? 0x12 : 0x02), 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6};
  for (uint8_t i = 0; i < sizeof(debut); i++) if (sh || (debut[i] != 0xAD && debut[i] != 0x8B)) ordre(debut[i]);`}
  const int bordG = ${graphic ? 'sensCol == 0xA0 ? 0 : 4' : 'sh ? 2 : 0'};
  for (int p = 0; p < 8; p++) {
    ordre(0xB0 | p); ordre(0x00); ordre(0x10);
    for (int x = -bordG; x < 132 - bordG; x += 12) {
      Wire.beginTransmission(adresse);
      Wire.write(0x40);
      for (int i = 0; i < 12; i++) {
        uint8_t v = 0;
        for (int b = 0; b < 8; b++) if (x + i >= 0 && x + i < 128 && p * 8 + b < haut && point(x + i, p * 8 + b)) v |= 1 << b;
        Wire.write(v);
      }
      Wire.endTransmission();
    }
  }
  ordre(0xAF);
}
void setup() {
  Serial.begin(9600);
  Serial.setTimeout(200);
  Wire.begin(${pins.SDA ? `${pins.SDA}, ${pins.SCL}` : ''});
  delay(200);
}
${read}`;
}

/** The same picture in the window. What the settings would do wrong is not shown: this is what must be seen. */
export function drawMire(cv: HTMLCanvasElement, tft: boolean, w: number, h: number, warp: { swap?: boolean; neg?: boolean; flip?: boolean; mirror?: boolean; shift?: boolean; noise?: boolean; half?: boolean } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  (c.width = w), (c.height = h);
  const box = (x: number, y: number, a: number, b: number, col: string) => ((g.fillStyle = col), g.fillRect(x, y, a, b));
  const on = tft ? '#fff' : '#d6ecff', off = tft ? '#000' : '#05080f';
  box(0, 0, w, h, on), box(1, 1, w - 2, h - 2, off);
  if (tft) {
    const u = Math.floor(w / 24), m = u * 2, y0 = m + 11 * u, e = Math.floor((h - y0 - m) / 3), t = Math.floor((e - u) / 7);
    box(m, m, u, u * 4, on), box(m, m + u * 3, u * 4, u, on);
    for (let i = 0; i < 5; i++) box(w / 2 - i * u - u / 2, m + i * u, (2 * i + 1) * u, u, on);
    box(w / 2 - u, m + 5 * u, 2 * u, 4 * u, on);
    [R_, V_, B_].forEach((l, k) => {
      box(m, y0 + k * e, w - 2 * m, e - u / 2, (warp.swap ? ['#00f', '#0f0', '#f00'] : ['#f00', '#0f0', '#00f'])[k]);
      l.forEach((r, j) => [...r].forEach((b, i) => b === '1' && box(w / 2 - (3 * t) / 2 + i * t, y0 + k * e + t + j * t, t, t, on)));
    });
  } else {
    L_.forEach((r, j) => [...r].forEach((b, i) => b === '1' && box(6 + i * 3, 6 + j * 3, 3, 3, on)));
    const m = Math.floor(h / 2) - 5, a = Math.floor(m / 2);
    for (let y = 0; y < a; y++) box(64 - y, 5 + y, 2 * y + 1, 1, on);
    box(62, 5 + a, 5, m - a, on);
    for (let y = h / 2 + 4; y < h - 5; y++) for (let x = 10; x < 118; x++) if ((Math.floor(x / 6) + Math.floor(y / 6)) & 1) box(x, y, 1, 1, on);
  }
  const o = cv.getContext('2d')!;
  (cv.width = w), (cv.height = h);
  o.imageSmoothingEnabled = false;
  o.save();
  if (warp.flip) o.translate(w, h), o.scale(-1, -1);
  if (warp.mirror) o.translate(w, 0), o.scale(-1, 1);
  if (warp.neg) o.filter = 'invert(1)';
  if (warp.half) { // one line out of two
    for (let y = 0; y < h; y += 2) o.drawImage(c, 0, y / 2, w, 1, 0, y, w, 1);
  } else {
    if (warp.shift) o.fillStyle = off, o.fillRect(0, 0, w, h);
    o.drawImage(c, warp.shift ? -w * 0.05 : 0, warp.shift && tft ? -h * 0.03 : 0);
  }
  o.restore();
  if (warp.shift || warp.noise) {
    const dots = (x: number, y: number, a: number, b: number, n: number) => { for (let i = 0; i < n; i++) (o.fillStyle = tft ? `hsl(${(i * 67) % 360} 90% 55%)` : i & 1 ? on : off), o.fillRect(x + ((i * 7919) % a), y + ((i * 104729) % b), 1 + w / 120, 1 + w / 120); };
    if (warp.shift) dots(w * 0.95, 0, w * 0.05, h, 260), tft && dots(0, h * 0.97, w, h * 0.03, 200);
    else dots(0, 0, w, h, 500);
  }
}
