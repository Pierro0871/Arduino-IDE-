/* Ready-made effects (fxlist.mjs) on every screen: which grid of squares fits on it, and the C++ that draws it. */
import type { CPart } from './circuit';
import { FX, FX_HELPERS, type Fx } from './fxgen';
/** Size of a colour screen, in dots. */
export const tftDim = (p?: Partial<CPart>): [number, number] => (p?.tftChip === 'st7735' ? [128, 160] : [240, 320]);
export { FX, type Fx };

export type FxKind = 'lcd' | 'oled' | 'tft' | 'strip';
export const FX_PARTS: CPart['type'][] = ['lcd', 'oled', 'tft', 'strip'];
export const fxOf = (id: unknown): Fx => FX.find((f) => f.id === id) ?? FX[0];
export const FX_NAMES: [string, string][] = FX.map((f) => [f.name, f.id]);
export const FX_SIZES: [string, string][] = [['très fins (1)', '1'], ['fins (2)', '2'], ['moyens (4)', '4'], ['gros (8)', '8'], ['très gros (16)', '16']];
export const FX_ZONES: [string, string][] = [['tout l’écran', 'tout'], ['bande du haut', 'haut'], ['bande du milieu', 'milieu'], ['bande du bas', 'bas'], ['carré au centre', 'carre'], ['moitié gauche', 'gauche'], ['moitié droite', 'droite']];
export const FX_DIRS: [string, string][] = [['habituel', '-'], ['→', '0'], ['←', '1'], ['↓', '2'], ['↑', '3']];
export const FX_COLORS: [string, string][] = [['blanc', '255,255,255'], ['rouge', '255,0,0'], ['orange', '255,110,0'], ['jaune', '255,200,0'], ['vert', '0,255,0'], ['cyan', '0,220,255'], ['bleu', '0,60,255'], ['violet', '150,0,255'], ['rose', '255,60,150']];
export const fxDir = (f: Fx, v: unknown) => (/^[0-3]$/.test(String(v)) ? Number(v) : f.dir);

/** The sizes of pixel that make sense on this screen. On an LCD: 1 = its dots, 4 = half a place, 8 = a place. */
export const sizesOf = (p: CPart): number[] =>
  p.type === 'lcd' ? [1, 4, 8] : p.type === 'oled' ? [1, 2, 4, 8, 16] : p.type === 'tft' ? [2, 4, 8, 16] : [1, 2, 4].filter((t) => t === 1 || (p.cols && stripRows(p) >= t * 4));
const stripRows = (p: CPart) => (p.cols ? Math.max(1, Math.floor((p.count ?? 8) / p.cols)) : 1);

/** Where the effect is: w × h squares of t pixels, from x, y. On an LCD, x and y are a column and a line, cw × ch its places. */
export interface FxGrid { x: number; y: number; w: number; h: number; t: number; cw: number; ch: number }
export function fxGrid(p: CPart, zone: string, size: number): FxGrid {
  const list = sizesOf(p);
  let t = list.reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
  if (p.type === 'lcd') {
    const C = p.rows === 4 ? 20 : 16, L = p.rows === 4 ? 4 : 2;
    let cw = C, ch = L, x = 0, y = 0;
    if (zone === 'haut' || zone === 'bas') (ch = 1), (y = zone === 'bas' ? L - 1 : 0);
    else if (zone === 'milieu') (ch = L / 2), (y = L === 4 ? 1 : 0);
    else if (zone === 'carre') (cw = 4), (ch = 2), (x = (C - 4) / 2), (y = L / 2 - 1);
    else if (zone === 'gauche' || zone === 'droite') (cw = C / 2), (x = zone === 'droite' ? C / 2 : 0);
    if (t === 1) {
      // its dots: only 8 places can be drawn at once
      const w = ch === 1 ? 8 : 4, h = Math.min(2, ch);
      (x += Math.floor((cw - w) / 2)), (y += Math.floor((ch - h) / 2)), (cw = w), (ch = h);
    }
    return { x, y, cw, ch, t, w: t === 1 ? cw * 5 : cw, h: t === 1 ? ch * 8 : t === 4 ? ch * 2 : ch };
  }
  const W = p.type === 'oled' ? 128 : p.type === 'tft' ? tftDim(p)[0] : p.cols ?? p.count ?? 8, H = p.type === 'oled' ? (p.oledRows === 32 ? 32 : 64) : p.type === 'tft' ? tftDim(p)[1] : stripRows(p);
  let l = W, h = H, x = 0, y = 0;
  const band = p.type === 'tft' ? 48 : Math.max(p.type === 'oled' ? 8 : Math.min(2, H), H >> 2);
  if (zone === 'haut' || zone === 'milieu' || zone === 'bas') (h = band), (y = zone === 'haut' ? 0 : zone === 'bas' ? H - h : (H - h) >> 1);
  else if (zone === 'carre') (l = h = Math.max(1, Math.min(W, H) >> (H > 1 ? 1 : 0))), (x = (W - l) >> 1), (y = (H - h) >> 1);
  else if (zone === 'gauche' || zone === 'droite') (l = Math.max(1, W >> 1)), (x = zone === 'droite' ? W - l : 0);
  if (p.type === 'oled') y &= ~7; // its memory goes by 8 dots
  while (t < 16 && Math.floor(l / t) * Math.floor(h / t) > 8192) t *= 2; // the board could not follow
  while (t > 1 && (t > h || t > l)) t >>= 1;
  const w2 = Math.floor(l / t), h2 = Math.floor(h / t);
  return { x: x + ((l - w2 * t) >> 1), y: y + ((h - h2 * t) >> 1), w: w2, h: h2, t, cw: 0, ch: 0 };
}
/** What the square x, y shows at step k. */
export const fxAt = (f: Fx, dir: number, x: number, y: number, w: number, h: number, k: number): number =>
  dir === 1 ? f.at(w - 1 - x, y, w, h, k) : dir === 2 ? f.at(y, x, h, w, k) : dir === 3 ? f.at(h - 1 - y, x, h, w, k) : f.at(x, y, w, h, k);
export const FX_TURN = 10080; // the steps go round: few enough for an Arduino Uno

const c565 = (rgb: string, dim = 1) => {
  const [r, g, b] = rgb.split(',').map((v) => Math.round(Number(v) / dim));
  return '0x' + (((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3)).toString(16).toUpperCase().padStart(4, '0');
};
const FN = 'uint8_t (*effet)(int, int, int, int, int)';
const DRAW: Record<'oled' | 'tft' | 'strip' | 'lcd1' | 'lcd4' | 'lcd8', string> = {
  oled: `void fxOled(${FN}, int x0, int y0, int l, int h, uint8_t taille, uint8_t sens, int k) {
  for (int y = 0; y < h; y++)
    for (int x = 0; x < l; x++) {
      uint8_t v = fxCase(effet, x, y, l, h, sens, k);
      int px = x0 + x * taille, py = y0 + y * taille;
      uint8_t masque = taille >= 8 ? 0xFF : ((1 << taille) - 1) << (py & 7);  // un octet = 8 points de haut
      for (uint8_t j = 0; j < taille; j += 8) {
        uint8_t *o = oledTampon + ((py + j) >> 3) * 128 + px;
        for (uint8_t i = 0; i < taille; i++) {
          uint8_t dessin = v == 2 ? ((px + i) & 1 ? 0x55 : 0xAA) : v ? 0xFF : 0;  // 2 : à moitié allumé, un point sur deux
          o[i] = (o[i] & ~masque) | (dessin & masque);
        }
      }
    }
  oledMontrer();
}`,
  tft: `void fxTft(${FN}, int x0, int y0, int l, int h, uint8_t taille, uint8_t sens, int k, int avant, uint16_t couleur, uint16_t sombre) {
  for (int y = 0; y < h; y++) {
    int debut = 0;       // les carrés voisins de la même couleur sont peints d'un coup
    uint8_t trace = 255;  // 255 : rien à peindre
    for (int x = 0; x <= l; x++) {
      uint8_t v = 255;
      if (x < l) {
        v = fxCase(effet, x, y, l, h, sens, k);
        if (avant >= 0 && v == fxCase(effet, x, y, l, h, sens, avant)) v = 255;  // déjà à l'écran
      }
      if (v == trace) continue;
      if (trace != 255) tftRempli(x0 + debut * taille, y0 + y * taille, (x - debut) * taille, taille, trace == 1 ? couleur : trace ? sombre : 0x0000);
      trace = v;
      debut = x;
    }
  }
}`,
  strip: `void fxLeds(uint8_t *leds, int nombre, int cols, bool zigzag, ${FN}, int x0, int y0, int l, int h, uint8_t taille, uint8_t sens, int k, uint8_t r, uint8_t v, uint8_t b) {
  for (int y = 0; y < h * taille; y++)
    for (int x = 0; x < l * taille; x++) {
      uint8_t c = fxCase(effet, x / taille, y / taille, l, h, sens, k), part = c == 1 ? 1 : 6;  // la traînée : 6 fois moins de lumière
      int px = x0 + x, py = y0 + y;
      rubanCouleur(leds, nombre, py * cols + (zigzag && (py & 1) ? cols - 1 - px : px) + 1, c ? r / part : 0, c ? v / part : 0, c ? b / part : 0);
    }
}`,
  lcd8: `void fxLcdGros(${FN}, int x0, int y0, int l, int h, uint8_t sens, int k) {  // un pixel = une case de l'écran
  for (int y = 0; y < h; y++)
    for (int x = 0; x < l; x++) {
      uint8_t v = fxCase(effet, x, y, l, h, sens, k);
      lcdCase(fxLcdCarres(v, v), lcdAdresse(x0 + x + 1, y0 + y + 1));
    }
}`,
  lcd4: `void fxLcdMoyen(${FN}, int x0, int y0, int l, int h, uint8_t sens, int k) {  // un pixel = une demi-case
  for (int y = 0; y < h; y += 2)
    for (int x = 0; x < l; x++)
      lcdCase(fxLcdCarres(fxCase(effet, x, y, l, h, sens, k), fxCase(effet, x, y + 1, l, h, sens, k)), lcdAdresse(x0 + x + 1, y0 + y / 2 + 1));
}`,
  lcd1: `void fxLcdFin(${FN}, int x0, int y0, int l, int h, uint8_t sens, int k, bool change, uint8_t rang) {  // un pixel = un point : 8 cases en tout
  uint8_t n = 0;
  for (int y = 0; y < h; y += 8)
    for (int x = 0; x < l; x += 5, n++) {
      uint8_t position = lcdAdresse(x0 + x / 5 + 1, y0 + y / 8 + 1);
      if (!effet) { lcdCase(' ', position); continue; }
      uint8_t place = fxLcdPlace(200 + rang * 8 + n);
      if (place == 255) {  // les 8 dessins de l'écran sont pris : on montre des demi-cases
        lcdCase(fxLcdCarres(fxCase(effet, x + 2, y + 2, l, h, sens, k), fxCase(effet, x + 2, y + 6, l, h, sens, k)), position);
        continue;
      }
      if (change || fxLcdNeuf) {
        uint8_t dessin[8];
        for (uint8_t j = 0; j < 8; j++) {
          dessin[j] = 0;
          for (uint8_t i = 0; i < 5; i++) {
            uint8_t v = fxCase(effet, x + i, y + j, l, h, sens, k);
            if (v == 2 ? (x + i + y + j) & 1 : v) dessin[j] |= 16 >> i;
          }
        }
        fxLcdDessine(place, dessin);
      }
      lcdCase(place, position);
    }
}`,
};
const LCD_COMMON = `bool fxLcdNeuf = false;
uint8_t fxLcdPlace(uint8_t marque) {  // une des 8 places de dessin de l'écran, 255 s'il n'y en a plus
  fxLcdNeuf = false;
  for (uint8_t n = 0; n < 8; n++) if (lcdPlace[n] == marque) return n;
  fxLcdNeuf = true;
  for (uint8_t essai = 0; essai < 2; essai++)
    for (uint8_t n = 0; n < 8; n++) {
      if (lcdPlace[n] == 255 || (lcdPlace[n] && (!essai || memchr(lcdVu, n, 80)))) continue;
      lcdPlace[n] = marque;
      return n;
    }
  return 255;
}
void fxLcdDessine(uint8_t place, const uint8_t *dessin) {
  uint8_t marque = lcdPlace[place];
  lcdCmd(0x40 | (place << 3));
  for (uint8_t r = 0; r < 8; r++) lcdSend(dessin[r], 1);
  lcdPlace[place] = marque;
}
uint8_t fxLcdCarres(uint8_t haut, uint8_t bas) {  // le signe d'une case : sa moitié du haut et sa moitié du bas
  if (haut == 3) haut = 1;
  if (bas == 3) bas = 1;
  if (!haut && !bas) return ' ';
  if (haut == 1 && bas == 1) return 255;
  uint8_t place = fxLcdPlace(190 + haut * 3 + bas);
  if (place == 255) return haut == 1 || bas == 1 ? 255 : ' ';
  if (fxLcdNeuf) {
    uint8_t dessin[8];
    for (uint8_t r = 0; r < 8; r++) {
      uint8_t v = r < 4 ? haut : bas;
      dessin[r] = v == 1 ? 0x1F : v ? (r & 1 ? 0x0A : 0x15) : 0;
    }
    fxLcdDessine(place, dessin);
  }
  return place;
}`;

/** One effect of the program: how to draw step k on its screen. */
export interface FxUse { part: CPart; fx: Fx; dir: number; grid: FxGrid; color: string; strip?: { buf: string; n: number; send: string } }
export function fxDraw(u: FxUse, k: string, before: string, fn: string, change = 'true', rank = 0): string {
  const { x, y, w, h, t, } = u.grid, at = `${x}, ${y}, ${w}, ${h}`;
  if (u.part.type === 'oled') return `fxOled(${fn}, ${at}, ${t}, ${u.dir}, ${k});`;
  if (u.part.type === 'tft') return `fxTft(${fn}, ${at}, ${t}, ${u.dir}, ${k}, ${before}, ${c565(u.color)}, ${c565(u.color, 3)});`;
  if (u.part.type === 'lcd') return t === 1 ? `fxLcdFin(${fn}, ${at}, ${u.dir}, ${k}, ${change}, ${Math.min(rank, 6)});` : `${t === 4 ? 'fxLcdMoyen' : 'fxLcdGros'}(${fn}, ${at}, ${u.dir}, ${k});`;
  const s = u.strip!;
  return `fxLeds(${s.buf}, ${s.n}, ${u.part.cols ?? s.n}, ${u.part.zigzag ? 'true' : 'false'}, ${fn}, ${at}, ${t}, ${u.dir}, ${k}, ${u.color.replace(/,/g, ', ')}); ${s.send.trim()}`;
}
/** Everything the effects of the program need. runs: those that go on by themselves; choose: the line that chooses the screen of a part. */
export function fxCode(all: FxUse[], runs: FxUse[], choose: (id: string) => string): string {
  const list = [...new Set(all.map((u) => u.fx))], kinds = new Set(all.map((u) => (u.part.type === 'lcd' ? `lcd${u.grid.t}` : u.part.type) as keyof typeof DRAW));
  const text = list.map((f) => f.cpp).join('\n');
  const lcd = [...kinds].some((k) => k.startsWith('lcd'));
  const n = runs.length;
  return [
    `// Effets tout prêts : chaque effet dit ce que montre le carré x, y d'une grille de w × h carrés, à l'étape k
// (0 éteint, 1 allumé, 2 à moitié, 3 le décor). Rien n'est gardé en mémoire : il marche à toutes les tailles.`,
    ...FX_HELPERS.filter(([name]) => text.includes(name + '(')).map(([, code]) => code),
    ...list.map((f) => f.cpp),
    `uint8_t fxCase(${FN}, int x, int y, int l, int h, uint8_t sens, int k) {  // sens : 0 droite, 1 gauche, 2 bas, 3 haut
  if (!effet) return 0;  // effacer
  if (sens == 1) return effet(l - 1 - x, y, l, h, k);
  if (sens == 2) return effet(y, x, h, l, k);
  if (sens == 3) return effet(h - 1 - y, x, h, l, k);
  return effet(x, y, l, h, k);
}`,
    ...(lcd ? [LCD_COMMON] : []),
    ...[...kinds].map((k) => DRAW[k]),
    ...(n ? [`// Les effets qui continuent tout seuls, même pendant les attentes
uint8_t fxActif[${n}];     // 0 : arrêté, 255 : lancé une seule fois, il continue jusqu'à la prochaine page
int fxEtape[${n}];         // l'étape affichée (-1 : tout est à dessiner)
uint16_t fxDuree[${n}];    // millisecondes par étape
void fxDessine(uint8_t n, bool fin) {  // fin : on efface sa place
  int k = millis() / fxDuree[n] % ${FX_TURN}, avant = fin ? -1 : fxEtape[n];
  bool change = k != avant;
  fxEtape[n] = k;
  switch (n) {
${runs.map((u, i) => `    case ${i}: ${choose(u.part.id).replace(/ *\/\/.*\n|\n/, ' ')}${u.part.type === 'lcd' ? '' : `if (change${u.part.type === 'oled' ? ' || oledCache' : ''}) { `}${fxDraw(u, 'k', 'avant', `fin ? 0 : fx_${u.fx.id}`, 'change', i)}${u.part.type === 'lcd' ? '' : ' }'} break;  // ${u.fx.name}`).join('\n')}
  }
}
void fxMontrer(uint8_t n, long ms, bool toujours) {
  fxDuree[n] = constrain(ms, 1, 60000);
  if (!fxActif[n]) fxEtape[n] = -1;
  fxActif[n] = toujours ? 255 : 2;
  fxDessine(n, false);
}
void fxStop() { memset(fxActif, 0, ${n}); }  // une nouvelle page
void fxTous() { for (uint8_t n = 0; n < ${n}; n++) if (fxActif[n]) fxDessine(n, false); }
void fxTour() {  // un effet que le programme ne demande plus s'efface
  for (uint8_t n = 0; n < ${n}; n++) if (fxActif[n] && fxActif[n] < 255 && !--fxActif[n]) fxDessine(n, true);
}`] : []),
  ].join('\n');
}
