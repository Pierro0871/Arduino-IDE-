import { code8266 } from './boards';
/* « Écran couleur plus fluide »: the board keeps the list of what is on the screen. A page drawn again is compared with it, and only
 * the pieces that changed are painted, line by line, each pixel once: nothing is ever cleared first, so nothing flickers. */

/** The C++ of the screen (generator.ts, useTft) → the same functions, with the list. */
export function fastTft(code: string, esp: boolean, big: boolean): string {
  const NB = esp ? 90 : big ? 48 : 18, LET = esp ? 1200 : big ? 480 : 110, BANDE = esp ? 'TFT_L' : 32, FIN = esp ? 'TFT_L - 1' : 31;
  // the old functions that send pixels stay, under other names
  let c = code
    .replace(/\btftFenetre\(/g, 'tftZone(').replace(/\btftRempli\(/g, 'tftBoite(')
    .replace(/void tftPixel\(int x[^\n]*\n/, '').replace(/\/\/ Glissement :[\s\S]*?\n}\n/, '')
    .replace(/void tftLigne\([\s\S]*$/, '');
  const small = /ST7735/.test(code);
  if (esp) c = c.replace('SPI.setClockDivider(SPI_CLOCK_DIV2);', small ? 'SPI.setFrequency(20000000);' : 'SPI.setFrequency(40000000);');
  return c + `// Écran rapide : la carte retient ce qui est affiché, et ne repeint que ce qui change
enum { T_PLEIN, T_CADRE, T_DISQUE, T_CERCLE, T_LIGNE, T_TEXTE, T_BARRE, T_ICONE };
struct TftOrdre { uint8_t type, t, n, m; bool vu; int16_t x, y, l, h; uint16_t c, f; const uint8_t *p; };  // m : lettres gardées (sans les espaces de la fin)
const uint8_t TFT_MAX = ${NB};
const uint16_t TFT_LETTRES = ${LET};
TftOrdre tftListe[TFT_MAX];
uint8_t tftMots[TFT_LETTRES];  // les lettres des textes, à la suite
uint8_t tftNb = 0, tftCurseur = 0, tftDebords = 0;
uint16_t tftNbMots = 0, tftFond = 0;
bool tftPage = false, tftLibreMode = false;  // page : on compare avant de peindre ; libre : on dessine directement, comme sans la liste

void tftBords(const TftOrdre &o, int &x0, int &y0, int &x1, int &y1) {
  if (o.type == T_DISQUE || o.type == T_CERCLE) { x0 = o.x - o.l; x1 = o.x + o.l; y0 = o.y - o.l; y1 = o.y + o.l; }
  else if (o.type == T_LIGNE) { x0 = min(o.x, o.l); x1 = max(o.x, o.l); y0 = min(o.y, o.h); y1 = max(o.y, o.h); }
  else { x0 = o.x; y0 = o.y; x1 = o.x + o.l - 1; y1 = o.y + o.h - 1; }
}
uint16_t tftDebutMots(uint8_t k) { uint16_t d = 0; for (uint8_t i = 0; i < k; i++) d += tftListe[i].m; return d; }

uint16_t tftBande[${BANDE}];
void tftTrait(int a, int x0, int x1, uint16_t c) {  // les pixels x0 à x1 de la ligne, dans le morceau qui commence à a
  x0 = max(x0 - a, 0); x1 = min(x1 - a, ${FIN});
  while (x0 <= x1) tftBande[x0++] = c;
}
int tftDemi(int r, int dy, int plus) { float v = (float)r * r + plus - (float)dy * dy; return v < 0 ? -1 : (int)sqrt(v); }
/** Repeint un rectangle : chaque pixel est calculé une seule fois, avec tout ce qui passe dessus */
void tftPeindre(int x0, int y0, int x1, int y1) {
  x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, TFT_L - 1); y1 = min(y1, TFT_H - 1);
  if (x0 > x1 || y0 > y1) return;
  tftZone(x0, y0, x1, y1);
  digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
  for (int y = y0; y <= y1; y++)
    for (int a = x0; a <= x1; a += ${BANDE}) {
      int b = min(a + ${FIN}, x1);
      tftTrait(a, a, b, tftFond);
      uint16_t mots = 0;
      for (uint8_t k = 0; k < tftNb; k++) {
        const TftOrdre &o = tftListe[k];
        uint16_t debut = mots;
        mots += o.m;
        int bx0, by0, bx1, by1;
        tftBords(o, bx0, by0, bx1, by1);
        if (y < by0 || y > by1 || a > bx1 || b < bx0) continue;
        if (o.type == T_PLEIN) tftTrait(a, bx0, bx1, o.c);
        else if (o.type == T_CADRE || o.type == T_BARRE) {
          uint16_t bord = o.type == T_BARRE ? 0xFFFF : o.c;
          if (y == by0 || y == by1) { tftTrait(a, bx0, bx1, bord); continue; }
          if (o.type == T_BARRE) { tftTrait(a, bx0 + 1, bx0 + o.f, o.c); tftTrait(a, bx0 + 1 + o.f, bx1 - 1, 0x0000); }
          tftTrait(a, bx0, bx0, bord); tftTrait(a, bx1, bx1, bord);
        } else if (o.type == T_DISQUE) { int d = tftDemi(o.l, y - o.y, o.l); tftTrait(a, o.x - d, o.x + d, o.c); }
        else if (o.type == T_CERCLE) {
          int d = tftDemi(o.l, y - o.y, o.l), e = tftDemi(o.l, y - o.y, -o.l);
          if (e >= d) e = d - 1;
          tftTrait(a, o.x - d, o.x - e - 1, o.c); tftTrait(a, o.x + e + 1, o.x + d, o.c);
        } else if (o.type == T_LIGNE) {
          float pente = o.h == o.y ? 0 : (float)(o.l - o.x) / (o.h - o.y), xa = o.x + (y - o.y) * pente, demi = fabs(pente) / 2;
          if (o.h == o.y) tftTrait(a, bx0, bx1, o.c);
          else if (demi < 0.5) { int m = (int)floor(xa + 0.5); tftTrait(a, m, m, o.c); }
          else tftTrait(a, max(bx0, (int)ceil(xa - demi)), min(bx1, (int)ceil(xa + demi) - 1), o.c);
        } else if (o.type == T_ICONE) {
          uint8_t bits = pgm_read_byte(o.p + (y - o.y) / o.t);
          for (uint8_t i = 0; i < 5; i++) tftTrait(a, o.x + i * o.t, o.x + i * o.t + o.t - 1, bits & (16 >> i) ? o.c : o.f);
        } else {
          tftTrait(a, bx0, bx1, o.f);
          uint8_t rang = (y - o.y) / o.t;
          for (uint8_t i = max(0, a - o.x) / (6 * o.t); i < o.m; i++) {
            int gx = o.x + i * 6 * o.t;
            if (gx > b) break;
            const uint8_t *g = POLICE_T[tftMots[debut + i] - 32];
            for (uint8_t j = 0; j < 5; j++, gx += o.t) if (pgm_read_byte(g + j) & (1 << rang)) tftTrait(a, gx, gx + o.t - 1, o.c);
          }
        }
      }
${code8266() ? '      for (int i = 0; i <= b - a; i++) SPI.write16(tftBande[i]);' : esp ? '      SPI.writePixels(tftBande, (b - a + 1) * 2);' : '      for (uint8_t i = 0; i <= b - a; i++) { SPI.transfer(tftBande[i] >> 8); SPI.transfer(tftBande[i] & 0xFF); }'}
    }
  digitalWrite(TFT_CS, HIGH);
}

// Ce qui est à repeindre : quelques rectangles, réunis quand il y en a trop
int16_t tftSale[6][4];
uint8_t tftNbSale = 0;
void tftSalir(int x0, int y0, int x1, int y1) {
  if (x0 > x1 || y0 > y1) return;
  uint8_t k = 0;
  while (k < tftNbSale && !(x0 <= tftSale[k][2] + 1 && x1 + 1 >= tftSale[k][0] && y0 <= tftSale[k][3] + 1 && y1 + 1 >= tftSale[k][1])) k++;
  if (k == tftNbSale && k < 6) { tftSale[k][0] = x0; tftSale[k][1] = y0; tftSale[k][2] = x1; tftSale[k][3] = y1; tftNbSale++; return; }
  if (k == 6) k = 5;
  tftSale[k][0] = min((int)tftSale[k][0], x0); tftSale[k][1] = min((int)tftSale[k][1], y0);
  tftSale[k][2] = max((int)tftSale[k][2], x1); tftSale[k][3] = max((int)tftSale[k][3], y1);
}
void tftSalirOrdre(const TftOrdre &o) { int a, b, c, d; tftBords(o, a, b, c, d); tftSalir(a, b, c, d); }
void tftLaver() {
  uint8_t n = tftNbSale;
  tftNbSale = 0;
  for (uint8_t k = 0; k < n; k++) tftPeindre(tftSale[k][0], tftSale[k][1], tftSale[k][2], tftSale[k][3]);
}
void tftOter(uint8_t k) {
  uint16_t d = tftDebutMots(k), m = tftListe[k].m;
  memmove(tftMots + d, tftMots + d + m, tftNbMots - d - m);
  tftNbMots -= m;
  memmove(&tftListe[k], &tftListe[k + 1], (tftNb - k - 1) * sizeof(TftOrdre));
  tftNb--;
}
void tftLibre() {  // un dessin que la liste ne sait pas garder : jusqu'à la prochaine page, on dessine directement
  if (tftLibreMode) return;
  if (tftPage) { while (tftNb > tftCurseur) { tftSalirOrdre(tftListe[tftNb - 1]); tftOter(tftNb - 1); } tftPage = false; }
  tftLaver();
  tftLibreMode = true;
}
void tftVide(uint16_t c) {  // tout l'écran d'une couleur
  if (tftLibreMode || c != tftFond) { tftBoite(0, 0, TFT_L, TFT_H, c); tftNbSale = 0; }
  else for (uint8_t k = 0; k < tftNb; k++) tftSalirOrdre(tftListe[k]);
  tftFond = c;
  tftNb = tftCurseur = 0;
  tftNbMots = 0;
  tftPage = false;
  tftLibreMode = tftDebords >= 3;  // trop de dessins pour la mémoire : on n'essaie plus
  tftLaver();
}
bool tftPareil(const TftOrdre &a, const TftOrdre &b) {
  return a.type == b.type && a.t == b.t && a.x == b.x && a.y == b.y && a.l == b.l && a.h == b.h && a.c == b.c && a.f == b.f && a.p == b.p && a.n == b.n && a.m == b.m;
}
bool tftDans(const TftOrdre &a, const TftOrdre &b) {  // a est entièrement caché par b
  if (b.type != T_PLEIN && b.type != T_TEXTE && b.type != T_BARRE && b.type != T_ICONE) return false;
  int ax0, ay0, ax1, ay1, bx0, by0, bx1, by1;
  tftBords(a, ax0, ay0, ax1, ay1); tftBords(b, bx0, by0, bx1, by1);
  return ax0 >= bx0 && ay0 >= by0 && ax1 <= bx1 && ay1 <= by1;
}
bool tftOrdre(TftOrdre o, const uint8_t *mots) {  // faux : à dessiner directement
  if (tftLibreMode) return false;
  o.vu = true;
  uint8_t k = tftCurseur;
  uint16_t d = tftDebutMots(k);
  bool pareil = false;
  for (uint16_t e = d; k < tftNb; e += tftListe[k++].m) if (tftPareil(tftListe[k], o) && !memcmp(tftMots + e, mots, o.m)) { pareil = true; break; }
  if (pareil) {
    if (tftPage) while (k > tftCurseur) { k--; tftSalirOrdre(tftListe[k]); tftOter(k); }  // ce qui était avant n'est plus dessiné
    tftListe[k].vu = true;
    tftCurseur = k + 1;
    return true;
  }
  // le même élément, avec un autre texte ou une autre valeur ?
  bool change = false;
  if (tftPage) { k = tftCurseur; change = k < tftNb && tftListe[k].type == o.type; }
  else for (k = tftCurseur; k < tftNb; k++) if (tftListe[k].type == o.type && tftDans(tftListe[k], o)) { change = true; break; }
  if (!change && !tftPage) k = tftNb;
  if ((!change && tftNb >= TFT_MAX) || tftNbMots + o.m - (change ? tftListe[k].m : 0) > TFT_LETTRES) { tftDebords++; tftLibre(); return false; }
  d = tftDebutMots(k);
  uint8_t avant = change ? tftListe[k].m : 0;
  if (change) {
    TftOrdre &v = tftListe[k];
    bool memePlace = v.x == o.x && v.y == o.y && v.h == o.h && v.c == o.c && v.t == o.t;
    if (o.type == T_TEXTE && memePlace && v.f == o.f) {  // seulement les lettres qui changent
      int de = -1, a = 0;
      for (uint8_t i = 0; i < max(v.m, o.m); i++) if ((i < v.m ? tftMots[d + i] : 32) != (i < o.m ? mots[i] : 32)) { if (de < 0) de = i; a = i; }
      if (de >= 0) tftSalir(o.x + de * 6 * o.t, o.y, o.x + (a + 1) * 6 * o.t - 1, o.y + o.h - 1);
      if (v.n != o.n) tftSalir(o.x + min(v.n, o.n) * 6 * o.t, o.y, o.x + max(v.n, o.n) * 6 * o.t - 1, o.y + o.h - 1);
    } else if (o.type == T_BARRE && memePlace && v.l == o.l) tftSalir(o.x + 1 + min(v.f, o.f), o.y + 1, o.x + max(v.f, o.f), o.y + o.h - 2);
    else if (o.type == T_PLEIN && v.y == o.y && v.h == o.h && v.c == o.c) {
      tftSalir(min(v.x, o.x), o.y, max(v.x, o.x) - 1, o.y + o.h - 1);
      tftSalir(min(v.x + v.l, o.x + o.l), o.y, max(v.x + v.l, o.x + o.l) - 1, o.y + o.h - 1);
    } else { tftSalirOrdre(v); tftSalirOrdre(o); }
  } else {
    memmove(&tftListe[k + 1], &tftListe[k], (tftNb - k) * sizeof(TftOrdre));
    tftNb++;
    tftSalirOrdre(o);
  }
  memmove(tftMots + d + o.m, tftMots + d + avant, tftNbMots - d - avant);
  memcpy(tftMots + d, mots, o.m);
  tftNbMots += o.m - avant;
  tftListe[k] = o;
  if (!tftPage) for (uint8_t i = k; i-- > 0;) if ((!tftListe[i].vu || (tftListe[i].type == o.type && tftListe[i].x == o.x && tftListe[i].y == o.y)) && tftDans(tftListe[i], o)) { tftOter(i); k--; }  // plus rien n'en dépasse
  tftCurseur = k + 1;
  if (!tftPage) tftLaver();
  return true;
}
/** Une page refaite : on la compare à celle qui est affichée, tftFinPage() peint les différences */
void tftDebutPage(uint16_t c) {
  if (tftLibreMode || c != tftFond) { tftVide(c); return; }
  tftPage = true;
  tftCurseur = 0;
}
void tftFinPage() {
  if (!tftPage) return;
  while (tftNb > tftCurseur) { tftSalirOrdre(tftListe[tftNb - 1]); tftOter(tftNb - 1); }
  tftPage = false;
  tftLaver();
}
/** Au début de chaque tour de boucle : les mêmes dessins vont revenir dans le même ordre */
void tftTour() {
  if (tftLibreMode) return;
  // un dessin posé une fois sur un autre qui est refait à chaque tour : il passe dessous
  for (uint8_t u = 1; u < tftNb; u++) {
    if (tftListe[u].vu) continue;
    int a0, b0, a1, b1, c0, d0, c1, d1;
    tftBords(tftListe[u], a0, b0, a1, b1);
    int j = -1;
    for (uint8_t k = 0; k < u; k++) {
      if (!tftListe[k].vu) continue;
      tftBords(tftListe[k], c0, d0, c1, d1);
      if (a0 > c1 || a1 < c0 || b0 > d1 || b1 < d0) continue;
      tftSalir(max(a0, c0), max(b0, d0), min(a1, c1), min(b1, d1));
      if (j < 0) j = k;
    }
    if (j < 0) continue;
    TftOrdre o = tftListe[u];
    uint16_t du = tftDebutMots(u), dj = tftDebutMots(j);
    for (uint8_t i = 0; i < o.m; i++) { uint8_t c = tftMots[du + i]; memmove(tftMots + dj + i + 1, tftMots + dj + i, du - dj); tftMots[dj + i] = c; }
    memmove(&tftListe[j + 1], &tftListe[j], (u - j) * sizeof(TftOrdre));
    tftListe[j] = o;
  }
  tftLaver();
  for (uint8_t k = 0; k < tftNb; k++) tftListe[k].vu = false;
  tftCurseur = 0;
}

void tftFenetre(int x0, int y0, int x1, int y1) { tftLibre(); tftZone(x0, y0, x1, y1); }
void tftRempli(int x, int y, int l, int h, uint16_t c) {
  if (x <= 0 && y <= 0 && x + l >= TFT_L && y + h >= TFT_H) { tftVide(c); return; }
  if (x < 0) { l += x; x = 0; }
  if (y < 0) { h += y; y = 0; }
  l = min(l, TFT_L - x); h = min(h, TFT_H - y);
  if (l <= 0 || h <= 0) return;
  if (!tftOrdre({T_PLEIN, 1, 0, 0, true, (int16_t)x, (int16_t)y, (int16_t)l, (int16_t)h, c, 0, 0}, 0)) tftBoite(x, y, l, h, c);
}
void tftPixel(int x, int y, uint16_t c) { tftRempli(x, y, 1, 1, c); }
// Glissement : l'image monte et sort par le haut (défilement de l'écran), puis on revient à zéro
void tftSortie() {
  tftLibre();
${small ? '  for (int d = 0; d < TFT_H; d += 8) { tftBoite(0, d, TFT_L, 8, 0x0000); delay(8); }' : `  tftCmd(0x33); tftData16(0); tftData16(320); tftData16(0);  // toute la hauteur défile
  for (int d = 16; d <= 320; d += 16) {
    tftBoite(0, d - 16, 240, 16, 0x0000);  // la bande qui revient en bas est noire
    tftCmd(0x37); tftData16(d % 320);
  }
  tftCmd(0x37); tftData16(0);`}
}
@@RESTE@@
void tftBarre(float pourcent, int x, int y, int l, int h, uint16_t c) {
  int plein = (l - 2) * constrain(pourcent, 0, 100) / 100;
  if (l < 3 || h < 3) return;
  if (tftOrdre({T_BARRE, 1, 0, 0, true, (int16_t)x, (int16_t)y, (int16_t)l, (int16_t)h, c, (uint16_t)plein, 0}, 0)) return;
  tftRect(x, y, l, h, 0xFFFF, false);
  tftBoite(x + 1, y + 1, plein, h - 2, c);
  tftBoite(x + 1 + plein, y + 1, l - 2 - plein, h - 2, 0x0000);
}
void tftPetite(const uint8_t *image, int x, int y, int t, uint16_t c, uint16_t fond) {  // une icône de 5 × 8 points
  if (tftOrdre({T_ICONE, (uint8_t)t, 0, 0, true, (int16_t)x, (int16_t)y, (int16_t)(5 * t), (int16_t)(8 * t), c, fond, image}, 0)) return;
  for (uint8_t j = 0; j < 8; j++) for (uint8_t k = 0; k < 5; k++) tftBoite(x + k * t, y + j * t, t, t, (pgm_read_byte(image + j) & (16 >> k)) ? c : fond);
}`.replace('@@RESTE@@', () => rest(code));
}
/** The shapes and the texts: first the list, otherwise the drawing as before. */
function rest(code: string): string {
  const fn = (name: string) => new RegExp(`void ${name}\\([\\s\\S]*?\\n}`).exec(code)![0].replace(/\btftRempli\(/g, 'tftBoite(').replace(/\btftFenetre\(/g, 'tftZone(').replace(/\btftPixel\(([^,]+), ([^,]+), c\)/g, 'tftBoite($1, $2, 1, 1, c)');
  const first = (src: string, line: string) => src.replace('{\n', `{\n  ${line}\n`);
  const o = (type: string, x: string, y: string, l: string, h: string) => `if (tftOrdre({${type}, 1, 0, 0, true, (int16_t)${x}, (int16_t)${y}, (int16_t)${l}, (int16_t)${h}, c, 0, 0}, 0)) return;`;
  return [
    first(fn('tftLigne'), o('T_LIGNE', 'x0', 'y0', 'x1', 'y1')),
    first(fn('tftRect'), `if (plein) { tftRempli(x, y, l, h, c); return; }\n  if (l < 1 || h < 1) return;\n  ${o('T_CADRE', 'x', 'y', 'l', 'h')}`),
    first(fn('tftCercle'), `if (r < 0) return;\n  ${o('(uint8_t)(plein ? T_DISQUE : T_CERCLE)', 'cx', 'cy', 'r', '0')}`),
    fn('tftCar'),
    `void tftTexte(String s, int x, int y, int t, uint16_t fg, uint16_t bg) {
  uint8_t mots[42], n = 0, m = 0;
  t = max(t, 1);
  for (unsigned int i = 0; i < s.length(); i++) {
    uint8_t c = lireLettre(s, i);
    if (c == 0xDF) c = 127;  // le degré
    if (c < 32 || c >= 0x80 + LETTRES_NB) c = '?';
    if (x < 0) { x += 6 * t; continue; }
    if (n >= sizeof(mots) || x + 6 * t * (n + 1) > TFT_L) break;
    mots[n++] = c;
    if (c != ' ') m = n;
  }
  if (!n || y < 0 || y + 8 * t > TFT_H) return;
  if (tftOrdre({T_TEXTE, (uint8_t)t, n, m, true, (int16_t)x, (int16_t)y, (int16_t)(n * 6 * t), (int16_t)(8 * t), fg, bg, 0}, mots)) return;
  for (uint8_t i = 0; i < n; i++) tftCar(mots[i], x + i * 6 * t, y, t, fg, bg);
}`,
  ].join('\n');
}
