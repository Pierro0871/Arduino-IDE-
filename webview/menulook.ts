/* The beautiful menus of the colour screens: a list of cards, big icons, or one card at a time, with a colour theme.
 * `menuLookCode` writes the C++, `paintMenu` draws the same thing for the preview (same measures, same pictures). */
import type { MenuApp, MenuItem } from './state';
import { ART_FONTS, ART_ICONS } from './menuart';

export type MenuLook = 'liste' | 'icones' | 'carte';
export const LOOKS: [string, string][] = [['', 'Texte simple'], ['liste', 'Liste de cartes'], ['icones', 'Grandes icônes'], ['carte', 'Une carte à la fois']];
/** [name, background, card, accent, text, soft text, text on the accent, top bar] */
export const THEMES: Record<string, [string, ...number[]]> = {
  nuit: ['Nuit', 0x0b1220, 0x1a2436, 0x3b82f6, 0xe8eef8, 0x8a9ab5, 0xffffff, 0x111b2e],
  clair: ['Clair', 0xe6eaf1, 0xffffff, 0x2563eb, 0x1b2432, 0x6b7789, 0xffffff, 0xffffff],
  ocean: ['Océan', 0x04222b, 0x0b3a47, 0x14b8a6, 0xe3f6f5, 0x7fb3b8, 0x04222b, 0x062e3a],
  foret: ['Forêt', 0x10180f, 0x1f2d1c, 0x84cc16, 0xedf5e6, 0x93a888, 0x10180f, 0x172415],
  braise: ['Braise', 0x1a0f0c, 0x33201a, 0xf97316, 0xfbefe8, 0xbf9c8c, 0x1a0f0c, 0x27160f],
  prune: ['Prune', 0x170f22, 0x2a1d3d, 0xc084fc, 0xf3ecfb, 0xa08fb8, 0x170f22, 0x211631],
  retro: ['Rétro', 0x000000, 0x1a1400, 0xffb000, 0xffc94d, 0x8a6400, 0x000000, 0x1a1400],
};
const to565 = (c: number) => ((c >> 19) & 31) << 11 | ((c >> 10) & 63) << 5 | ((c >> 3) & 31);
const themeOf = (app: MenuApp) => (THEMES[app.theme ?? ''] ?? THEMES.nuit).slice(1).map((c) => to565(c as number));

/** Every measure, for a screen of W × H points. */
export function measures(app: MenuApp, W: number, H: number) {
  const big = W >= 200, font = ART_FONTS[big ? 'grande' : 'petite'], fh = font.h, look = (app.look ?? 'liste') as MenuLook;
  const m = { W, H, big, look, font, fh, pad: big ? 8 : 4, r: big ? 8 : 5, bar: app.title ? (big ? 38 : 22) : 0, icon: 0, cols: 1, rows: 1, cw: 0, ch: 0, vis: 1 };
  if (look === 'liste') {
    m.icon = big ? 24 : 16;
    m.ch = big ? 46 : 27;
    m.cw = W - m.pad;
    m.rows = Math.max(1, Math.floor((H - m.bar - m.pad) / m.ch));
  } else if (look === 'icones') {
    m.icon = big ? 32 : 24;
    m.cols = W >= 300 ? 3 : 2;
    m.cw = Math.floor((W - m.pad) / m.cols);
    m.rows = Math.max(1, Math.floor((H - m.bar - m.pad) / (m.icon + 2 * fh + (big ? 20 : 12))));
    m.ch = Math.floor((H - m.bar - m.pad) / m.rows);
  } else {
    m.icon = big ? 48 : 32;
    m.cw = W - m.pad;
    m.ch = H - m.bar - m.pad - (big ? 18 : 11);
  }
  m.vis = m.cols * m.rows;
  return m;
}
type M = ReturnType<typeof measures>;

/** The letters that can be shown: only these go into the board. */
export function menuLetters(apps: MenuApp[]): string {
  const all = '0123456789.,-+/<>?!:% ' + 'Code secretfauxSûrNonOui ' + apps.flatMap((a) => a.screens.flatMap((s) => [s.title, ...s.items.flatMap((i) => [i.label, i.setting?.unit ?? '', ...(i.setting?.kind === 'list' ? i.setting.options : [])])])).join('');
  return [...new Set([...all])].filter((c) => ART_FONTS.grande.g[c]).sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!).join('');
}
const bytes = (b64: string) => Array.from(atob(b64), (c) => c.charCodeAt(0));
const table = (list: (number | string)[], per = 24) => { const out: string[] = []; for (let i = 0; i < list.length; i += per) out.push('  ' + list.slice(i, i + per).join(', ')); return out.join(',\n'); };

/** What is common to all the menus of the sketch: smooth letters and pictures, rounded boxes. */
export function lookTools(apps: MenuApp[], W: number): string {
  const letters = menuLetters(apps), f = ART_FONTS[W >= 200 ? 'grande' : 'petite'], pts: number[] = [], at: number[] = [];
  for (const c of letters) at.push(pts.length), pts.push(...bytes(f.g[c][1]));
  const n = [...letters].length;
  return `// Beaux menus : lettres et images lissées (2 bits par point), boîtes arrondies
const uint8_t MB_NB = ${n}, MB_HAUT = ${f.h};
const uint8_t MB_CODE[MB_NB] PROGMEM = {\n${table([...letters].map((c) => c.codePointAt(0)!))}\n};
const uint8_t MB_LARGE[MB_NB] PROGMEM = {\n${table([...letters].map((c) => f.g[c][0]))}\n};
const uint16_t MB_OU[MB_NB] PROGMEM = {\n${table(at)}\n};
const uint8_t MB_POINTS[] PROGMEM = {\n${table(pts, 32)}\n};
uint16_t mbMelange(uint16_t a, uint16_t b, uint8_t t) {  // t : 0 à 3
  uint16_t r = ((a >> 11) * (3 - t) + (b >> 11) * t) / 3, v = ((a >> 5 & 63) * (3 - t) + (b >> 5 & 63) * t) / 3, l = ((a & 31) * (3 - t) + (b & 31) * t) / 3;
  return r << 11 | v << 5 | l;
}
void mbImage(const uint8_t *d, int l, int h, int x, int y, uint16_t c, uint16_t fond) {
  if (x < 0 || y < 0 || x + l > TFT_L || y + h > TFT_H) return;
  uint16_t tons[4] = {fond, mbMelange(fond, c, 1), mbMelange(fond, c, 2), c};
  tftFenetre(x, y, x + l - 1, y + h - 1);
  digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
  for (int i = 0; i < l * h; i++) {
    uint16_t v = tons[pgm_read_byte(d + (i >> 2)) >> (6 - (i & 3) * 2) & 3];
    SPI.transfer(v >> 8); SPI.transfer(v & 0xFF);
  }
  digitalWrite(TFT_CS, HIGH);
}
int mbLettre(const String &s, unsigned int &i) {  // la place de la lettre dans la police (les accents tiennent sur 2 octets)
  uint8_t c = s[i];
  if (c == 0xC3 && i + 1 < s.length()) c = (uint8_t)s[++i] + 0x40;
  else if (c == 0xC2 && i + 1 < s.length()) c = (uint8_t)s[++i];
  for (int k = 0; k < MB_NB; k++) if (pgm_read_byte(&MB_CODE[k]) == c) return k;
  return -1;
}
int mbLargeur(const String &s) {
  int l = 0;
  for (unsigned int i = 0; i < s.length(); i++) { int k = mbLettre(s, i); if (k >= 0) l += pgm_read_byte(&MB_LARGE[k]); }
  return l;
}
// Écrit le texte sans dépasser la largeur donnée ; rend la largeur écrite
int mbTexte(const String &s, int x, int y, int maxi, uint16_t c, uint16_t fond) {
  int fait = 0;
  for (unsigned int i = 0; i < s.length(); i++) {
    int k = mbLettre(s, i);
    if (k < 0) continue;
    int l = pgm_read_byte(&MB_LARGE[k]);
    if (fait + l > maxi) break;
    mbImage(MB_POINTS + pgm_read_word(&MB_OU[k]), l, MB_HAUT, x + fait, y, c, fond);
    fait += l;
  }
  return fait;
}
void mbCentre(const String &s, int x, int y, int l, uint16_t c, uint16_t fond) {
  int w = min(mbLargeur(s), l);
  mbTexte(s, x + (l - w) / 2, y, l, c, fond);
}
void mbRond(int x, int y, int l, int h, int r, uint16_t c, uint16_t fond) {
  for (int j = 0; j < r; j++) {
    float d = r - j - 0.5;
    int e = r - (int)(sqrt(r * r - d * d) + 0.5);
    for (int k = 0; k < 2; k++) {
      int yy = k ? y + h - 1 - j : y + j;
      if (e > 0) { tftRempli(x, yy, e, 1, fond); tftRempli(x + l - e, yy, e, 1, fond); }
      tftRempli(x + e, yy, l - 2 * e, 1, c);
    }
  }
  tftRempli(x, y + r, l, h - 2 * r, c);
}
void mbFleche(int x, int y, int n, bool droite, uint16_t c) {
  for (int i = 0; i <= 2 * n; i++) { int o = n - abs(i - n); tftRempli(droite ? x + o : x + n - o, y + i, 2, 1, c); }
}
void mbBascule(int x, int y, int h, bool oui, uint16_t piste, uint16_t bouton, uint16_t fond) {
  mbRond(x, y, h * 2 - 2, h, h / 2, piste, fond);
  mbRond(oui ? x + h : x + 2, y + 2, h - 4, h - 4, (h - 4) / 2, bouton, piste);
}`;
}

/** What the drawing needs to know about a line. 0..1: the place of the value on its gauge, -1: nothing, 2: off, 3: on, 4: opens a screen. */
export const partCpp = (it: MenuItem, v: string | null): string | null =>
  it.action === 'goto' ? '4' : it.action === 'setting' && it.setting && v ? (it.setting.kind === 'bool' ? `${v} ? 3 : 2` : it.setting.kind === 'number' ? `constrain((${v} - ${it.setting.min}.0) / ${Math.max(0.001, it.setting.max - it.setting.min)}, 0, 1)` : null) : null;

/** The drawing of one menu. `P`: the prefix of its names. */
export function menuLookCode(app: MenuApp, P: string, W: number, H: number, fast: boolean): string {
  const m = measures(app, W, H), [fond, carte, accent, texte, doux, sur, barre] = themeOf(app).map((c) => '0x' + c.toString(16).toUpperCase().padStart(4, '0'));
  const used = [...new Set(app.screens.flatMap((s) => s.items.map((i) => i.icon).filter((x): x is number => x !== undefined && !!ART_ICONS[m.icon][x])))];
  const { pad, r, bar, cw, ch, icon: ic, fh, big } = m, mid = (h: number) => Math.floor((ch - pad / 2 - h) / 2), dot = big ? 10 : 7;
  const F = `${P}Fond`, A = `${P}Accent`;
  const list = `  int x = ${pad}, y = ${bar + pad} + k * ${ch}, l = ${W - pad * 2 - (big ? 4 : 2)}, h = ${ch - pad / 2};
  mbRond(x, y, l, h, ${r}, f, ${F});
  int gx = x + ${pad}, dx = x + l - ${pad};
  if (ic >= 0) { mbImage(${P}Images + ic * ${ic * ic / 4}, ${ic}, ${ic}, gx, y + ${mid(ic)}, choisi ? t : ${A}, f); gx += ${ic + pad}; }
  if (p == 4) { dx -= ${big ? 9 : 6}; mbFleche(dx, y + ${mid(big ? 13 : 9)}, ${big ? 6 : 4}, true, d); }
  else if (p >= 2) { dx -= ${big ? 38 : 24}; mbBascule(dx, y + ${mid(big ? 20 : 13)}, ${big ? 20 : 13}, p == 3, p == 3 ? (choisi ? t : ${A}) : d, p == 3 ? (choisi ? f : ${P}Sur) : f, f); }
  else if (v.length()) { int lv = min(mbLargeur(v), l / 2); dx -= lv; mbTexte(v, dx, y + ${mid(fh)}, lv, choisi ? t : ${A}, f); }
  mbTexte(${P}Nom(e, i), gx, y + ${mid(fh)}, dx - gx - 4, t, f);
  if (p >= 0 && p <= 1 && edite) tftRempli(x + ${r}, y + h - ${big ? 4 : 3}, (int)((l - ${2 * r}) * p), ${big ? 3 : 2}, t);`;
  const gap = Math.max(2, Math.floor((ch - pad / 2 - ic - 2 * fh) / 3));
  const grid = `  int x = ${pad} + (k % ${m.cols}) * ${cw}, y = ${bar + pad} + (k / ${m.cols}) * ${ch}, l = ${cw - pad}, h = ${ch - pad};
  mbRond(x, y, l, h, ${r}, f, ${F});
  bool seul = p < 0 && !v.length();  // pas de valeur : l'icône et le nom sont centrés
  int y0 = y + (seul ? ${Math.floor((ch - pad - ic - fh - 4) / 2)} : ${Math.floor((ch - pad - ic - 2 * fh - 2) / 2)});
  if (p == 4) y0 = y + ${Math.floor((ch - pad - ic - fh - 4) / 2)};
  if (ic >= 0) mbImage(${P}Images + ic * ${ic * ic / 4}, ${ic}, ${ic}, x + (l - ${ic}) / 2, y0, choisi ? t : ${A}, f);
  y0 += ${ic + 2};
  mbCentre(${P}Nom(e, i), x + 3, y0, l - 6, t, f);
  y0 += ${fh};
  if (p == 2 || p == 3) mbBascule(x + l / 2 - ${big ? 15 : 11}, y0 + 1, ${big ? 16 : 12}, p == 3, p == 3 ? (choisi ? t : ${A}) : d, p == 3 ? (choisi ? f : ${P}Sur) : f, f);
  else if (v.length()) mbCentre(v, x + 3, y0, l - 6, d, f);
  if (p >= 0 && p <= 1 && edite) tftRempli(x + ${r}, y + h - ${big ? 4 : 3}, (int)((l - ${2 * r}) * p), ${big ? 3 : 2}, t);`;
  const ci = Math.max(4, Math.floor((ch - pad - ic - 3 * fh) / 2)), yv = bar + pad + ci + ic + fh + (big ? 14 : 6), yg = yv + fh + (big ? 8 : 4);
  const card = `  int x = ${pad}, y = ${bar + pad}, l = ${W - 2 * pad}, h = ${ch - pad};
  f = ${P}Carte; t = ${P}Texte; d = ${P}Doux;  // la carte garde sa couleur, seule la valeur se règle
  if (edite && !${P}Tout) tftRempli(x + ${big ? 24 : 14}, ${yv}, l - ${big ? 48 : 28}, ${yg - yv + 8}, f);
  else {
    mbRond(x, y, l, h, ${r + 4}, f, ${F});
    if (ic >= 0) mbImage(${P}Images + ic * ${ic * ic / 4}, ${ic}, ${ic}, x + (l - ${ic}) / 2, y + ${ci}, ${A}, f);
    mbCentre(${P}Nom(e, i), x + ${big ? 24 : 14}, y + ${ci + ic + (big ? 8 : 4)}, l - ${big ? 48 : 28}, t, f);
    int n = ${P}Nombre(e);
    if (n > 1) { mbFleche(x + ${big ? 8 : 4}, y + h / 2 - ${big ? 8 : 5}, ${big ? 8 : 5}, false, d); mbFleche(x + l - ${big ? 18 : 11}, y + h / 2 - ${big ? 8 : 5}, ${big ? 8 : 5}, true, d); }
    tftRempli(0, ${H - dot - 2}, TFT_L, ${dot}, ${F});
    if (n * ${dot} < TFT_L) for (int j = 0; j < n; j++) mbRond((TFT_L - n * ${dot}) / 2 + j * ${dot} + 2, ${H - dot}, ${dot - 4}, ${dot - 4}, ${(dot - 4) >> 1}, j == i ? ${A} : d, ${F});
  }
  if (p == 2 || p == 3) mbBascule(x + l / 2 - ${big ? 23 : 14}, ${yv}, ${big ? 24 : 15}, p == 3, p == 3 ? ${A} : d, p == 3 ? ${P}Sur : f, f);
  else if (v.length()) mbCentre(v, x + ${big ? 24 : 14}, ${yv}, l - ${big ? 48 : 28}, ${A}, f);
  if (p >= 0 && p <= 1) { int lg = l - ${big ? 72 : 44}, a = (int)(lg * p); tftRempli(x + ${big ? 36 : 22}, ${yg}, a, ${big ? 6 : 4}, ${A}); tftRempli(x + ${big ? 36 : 22} + a, ${yg}, lg - a, ${big ? 6 : 4}, ${F}); }`;
  const box = Math.floor(H / 2) - fh - pad * 2, cell = big ? 24 : 14;
  return `const uint16_t ${P}Fond = ${fond}, ${P}Carte = ${carte}, ${P}Accent = ${accent}, ${P}Texte = ${texte}, ${P}Doux = ${doux}, ${P}Sur = ${sur}, ${P}Barre = ${barre};
const uint8_t ${P}Images[] PROGMEM = {\n${table(used.length ? used.flatMap((i) => bytes(ART_ICONS[m.icon][i])) : [0], 32)}\n};
bool ${P}Tout = true;  // vrai : tout l'écran est à repeindre
void ${P}Case(int e, int i, int k, bool choisi) {
  bool edite = choisi && ${P}Edition;
  uint16_t f = choisi ? ${A} : ${P}Carte, t = choisi ? ${P}Sur : ${P}Texte, d = choisi ? ${P}Sur : ${P}Doux;
  int ic = ${P}Icone(e, i);
  float p = ${P}Part(e, i);
  String v = p >= 2 ? String() : ${P}Valeur(e, i);
  if (edite && p < 2) v = "<${big ? ' ' : ''}" + v + "${big ? ' ' : ''}>";
${m.look === 'liste' ? list : m.look === 'icones' ? grid : card}
}
void ${P}Boite() {  // le code secret, ou « Sûr ? »
  tftRempli(0, 0, TFT_L, TFT_H, ${F});
  mbRond(${pad * 2}, ${box}, ${W - pad * 4}, ${2 * fh + pad * 6}, ${r}, ${P}Carte, ${F});
  if (${P}Mode == 2) {
    const char *code = ${P}CodeDe(${P}AttE, ${P}AttI);
    int n = code ? strlen(code) : 0, x = (TFT_L - n * ${cell}) / 2;
    mbCentre("Code secret", ${pad * 2}, ${box + pad * 2}, ${W - pad * 4}, ${P}Texte, ${P}Carte);
    for (int j = 0; j < n; j++) {
      bool ici = j == (int)${P}Saisie.length();
      mbRond(x + j * ${cell} + 1, ${box + pad * 3 + fh}, ${cell - 3}, ${fh + 4}, 3, ici ? ${A} : ${F}, ${P}Carte);
      if (ici) mbCentre(String(${P}Chiffre), x + j * ${cell} + 1, ${box + pad * 3 + fh + 2}, ${cell - 3}, ${P}Sur, ${A});
      else if (j < (int)${P}Saisie.length()) mbRond(x + j * ${cell} + ${(cell >> 1) - 3}, ${box + pad * 3 + fh + (fh >> 1) - 1}, 6, 6, 3, ${P}Texte, ${F});
    }
    return;
  }
  mbCentre(String(${P}Nom(${P}AttE, ${P}AttI)) + " ?", ${pad * 2}, ${box + pad * 2}, ${W - pad * 4}, ${P}Texte, ${P}Carte);
  for (int j = 0; j < 2; j++) {
    bool ici = (j == 1) == ${P}Oui;
    mbRond(${pad * 3} + j * ${Math.floor((W - pad * 5) / 2)}, ${box + pad * 3 + fh}, ${Math.floor((W - pad * 7) / 2)}, ${fh + 6}, 5, ici ? ${A} : ${F}, ${P}Carte);
    mbCentre(j ? "Oui" : "Non", ${pad * 3} + j * ${Math.floor((W - pad * 5) / 2)}, ${box + pad * 3 + fh + 3}, ${Math.floor((W - pad * 7) / 2)}, ici ? ${P}Sur : ${P}Texte, ici ? ${A} : ${F});
  }
}
void ${P}Dessiner() {
  static int avantE = -1, avantC = -1, avantH = -1, avantM = -1;
${fast ? '  tftLibre();  // ce dessin ne passe pas par la liste de l\'écran rapide\n' : ''}  int n = ${P}Nombre(${P}Ecran);
  if (${P}Mode) { avantM = ${P}Mode; ${P}Boite(); return; }
  if (n == 0) {  // une page : ce sont les blocs qui l'écrivent, sous le titre
    if (${P}Tout || avantE != ${P}Ecran || avantM != 0) {
      tftRempli(0, 0, TFT_L, TFT_H, 0x0000);
${app.title ? `      tftRempli(0, 0, TFT_L, 8 * TFT_T, ${P}Barre);
      tftTexte(${P}Titre(${P}Ecran), 4, 0, TFT_T, ${P}Texte, ${P}Barre);
` : ''}    }
    avantE = ${P}Ecran; avantM = 0; ${P}Tout = false;
    ${P}Page(${P}Ecran);
    return;
  }
  // la ligne choisie reste visible
  while (${P}ChoixActuel < ${P}Haut) ${P}Haut -= ${m.cols};
  while (${P}ChoixActuel >= ${P}Haut + ${m.vis}) ${P}Haut += ${m.cols};
  if (${P}Haut < 0) ${P}Haut = 0;
  bool tout = ${P}Tout || avantE != ${P}Ecran || avantH != ${P}Haut || avantM != 0;
  ${P}Tout = tout;
  if (tout) {
    tftRempli(0, ${bar}, TFT_L, TFT_H - ${bar}, ${F});
${bar ? `    tftRempli(0, 0, TFT_L, ${bar}, ${P}Barre);
    int x = ${pad};
    if (${P}Profondeur) { mbFleche(x, ${(bar >> 1) - (big ? 6 : 4)}, ${big ? 6 : 4}, false, ${A}); x += ${big ? 16 : 10}; }
    mbTexte(${P}Titre(${P}Ecran), x, ${Math.floor((bar - fh) / 2)}, TFT_L - x - ${pad}, ${P}Texte, ${P}Barre);
` : ''}${m.look === 'carte' ? '' : `    if (n > ${m.vis}) {  // la barre de défilement
      int h = ${H - bar - 2 * pad}, l = max(8, h * ${m.vis} / n);
      tftRempli(TFT_L - ${big ? 3 : 2}, ${bar + pad} + (h - l) * ${P}Haut / (n - ${m.vis} + ${m.cols - 1}), ${big ? 3 : 2}, l, ${P}Doux);
    }
`}  }
  for (int k = 0; k < ${m.vis}; k++) {
    int i = ${P}Haut + k;
    if (i < n && (tout || i == ${P}ChoixActuel || i == avantC)) ${P}Case(${P}Ecran, i, k, i == ${P}ChoixActuel);
  }
  avantE = ${P}Ecran; avantC = ${P}ChoixActuel; avantH = ${P}Haut; avantM = 0; ${P}Tout = false;
}`;
}
/** The icon numbers of the C++ (only the pictures used are in the board). */
export function lookIcons(app: MenuApp, W: number, H: number): Map<number, number> {
  const m = measures(app, W, H);
  return new Map([...new Set(app.screens.flatMap((s) => s.items.map((i) => i.icon).filter((x): x is number => x !== undefined && !!ART_ICONS[m.icon][x])))].map((x, k) => [x, k]));
}

/* ---- The preview: the same drawing on a canvas ---- */
const rgb = (c: number) => `rgb(${Math.round((c >> 11) * 255 / 31)},${Math.round((c >> 5 & 63) * 255 / 63)},${Math.round((c & 31) * 255 / 31)})`;
const cache = new Map<string, number[]>();
const pic = (b64: string) => cache.get(b64) ?? (cache.set(b64, bytes(b64)), cache.get(b64)!);
export interface Shown { title: string; depth: number; items: MenuItem[]; choice: number; top: number; edit: boolean; value: (it: MenuItem) => number; text: (it: MenuItem) => string; mode: number; asked: string; typed: number; digit: number; digits: number; yes: boolean; page: boolean; asleep: boolean }
export function paintMenu(cv: HTMLCanvasElement, app: MenuApp, W: number, H: number, s: Shown) {
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!, m = measures(app, W, H), { pad, r, bar, cw, ch, icon: ic, fh, big } = m, [fond, carte, accent, texte, doux, sur, barre] = themeOf(app);
  const fill = (x: number, y: number, l: number, h: number, c: number) => ((g.fillStyle = rgb(c)), g.fillRect(x, y, l, h));
  const mix = (a: number, b: number, t: number) => (Math.floor(((a >> 11) * (3 - t) + (b >> 11) * t) / 3) << 11) | (Math.floor(((a >> 5 & 63) * (3 - t) + (b >> 5 & 63) * t) / 3) << 5) | Math.floor(((a & 31) * (3 - t) + (b & 31) * t) / 3);
  const image = (d: number[], l: number, h: number, x: number, y: number, c: number, f: number) => { const n = [f, mix(f, c, 1), mix(f, c, 2), c].map(rgb); for (let i = 0; i < l * h; i++) (g.fillStyle = n[d[i >> 2] >> (6 - (i & 3) * 2) & 3]), g.fillRect(x + i % l, y + Math.floor(i / l), 1, 1); };
  const glyphs = (t: string) => [...t].map((c) => m.font.g[c]).filter(Boolean), wide = (t: string) => glyphs(t).reduce((a, x) => a + x[0], 0);
  const text = (t: string, x: number, y: number, max: number, c: number, f: number) => { let at = 0; for (const [l, d] of glyphs(t)) { if (at + l > max) break; image(pic(d), l, fh, x + at, y, c, f); at += l; } };
  const centre = (t: string, x: number, y: number, l: number, c: number, f: number) => text(t, x + Math.floor((l - Math.min(wide(t), l)) / 2), y, l, c, f);
  const round = (x: number, y: number, l: number, h: number, q: number, c: number, f: number) => { for (let j = 0; j < q; j++) { const d = q - j - 0.5, e = q - Math.floor(Math.sqrt(q * q - d * d) + 0.5); for (const yy of [y + j, y + h - 1 - j]) fill(x, yy, l, 1, f), fill(x + e, yy, l - 2 * e, 1, c); } fill(x, y + q, l, h - 2 * q, c); };
  const arrow = (x: number, y: number, n: number, right: boolean, c: number) => { for (let i = 0; i <= 2 * n; i++) { const o = n - Math.abs(i - n); fill(right ? x + o : x + n - o, y + i, 2, 1, c); } };
  const flip = (x: number, y: number, h: number, on: boolean, a: number, b: number, f: number) => (round(x, y, h * 2 - 2, h, h >> 1, a, f), round(on ? x + h : x + 2, y + 2, h - 4, h - 4, (h - 4) >> 1, b, a));
  if (s.asleep) return fill(0, 0, W, H, 0);
  if (s.mode) {
    const box = Math.floor(H / 2) - fh - pad * 2, cell = big ? 24 : 14, y = box + pad * 3 + fh;
    fill(0, 0, W, H, fond), round(pad * 2, box, W - pad * 4, 2 * fh + pad * 6, r, carte, fond);
    centre(s.mode === 2 ? 'Code secret' : s.asked + ' ?', pad * 2, box + pad * 2, W - pad * 4, texte, carte);
    if (s.mode === 2) for (let j = 0, x = Math.trunc((W - s.digits * cell) / 2); j < s.digits; j++) {
      const here = j === s.typed;
      round(x + j * cell + 1, y, cell - 3, fh + 4, 3, here ? accent : fond, carte);
      if (here) centre(String(s.digit), x + j * cell + 1, y + 2, cell - 3, sur, accent);
      else if (j < s.typed) round(x + j * cell + (cell >> 1) - 3, y + (fh >> 1) - 1, 6, 6, 3, texte, fond);
    } else for (let j = 0; j < 2; j++) {
      const here = (j === 1) === s.yes, x = pad * 3 + j * Math.floor((W - pad * 5) / 2), l = Math.floor((W - pad * 7) / 2);
      round(x, y, l, fh + 6, 5, here ? accent : fond, carte), centre(j ? 'Oui' : 'Non', x, y + 3, l, here ? sur : texte, here ? accent : fond);
    }
    return;
  }
  fill(0, 0, W, H, s.page ? 0 : fond);
  if (bar) {
    fill(0, 0, W, bar, barre);
    let x = pad;
    if (s.depth) arrow(x, (bar >> 1) - (big ? 6 : 4), big ? 6 : 4, false, accent), (x += big ? 16 : 10);
    text(s.title, x, Math.floor((bar - fh) / 2), W - x - pad, texte, barre);
  }
  if (s.page) return text('(tes blocs « page »)'.replace(/[«»]/g, ''), pad, bar + pad, W - 2 * pad, 0xffff, 0);
  const n = s.items.length;
  let top = s.top;
  while (s.choice < top) top -= m.cols;
  while (s.choice >= top + m.vis) top += m.cols;
  s.top = top = Math.max(0, top);
  if (m.look !== 'carte' && n > m.vis) {
    const h = H - bar - 2 * pad, l = Math.max(8, Math.floor(h * m.vis / n));
    fill(W - (big ? 3 : 2), bar + pad + Math.floor((h - l) * top / (n - m.vis + m.cols - 1)), big ? 3 : 2, l, doux);
  }
  for (let k = 0; k < m.vis && top + k < n; k++) {
    const i = top + k, it = s.items[i], on = i === s.choice, edit = on && s.edit, st = it.setting && it.action === 'setting' ? it.setting : null;
    let f = on ? accent : carte, t = on ? sur : texte, d = on ? sur : doux;
    const p = it.action === 'goto' ? 4 : st?.kind === 'bool' ? (s.value(it) ? 3 : 2) : st?.kind === 'number' ? Math.max(0, Math.min(1, (s.value(it) - st.min) / Math.max(0.001, st.max - st.min))) : -1;
    let v = p >= 2 || !st ? '' : s.text(it);
    if (edit && p < 2) v = big ? `< ${v} >` : `<${v}>`;
    const art = it.icon !== undefined && ART_ICONS[ic][it.icon] ? pic(ART_ICONS[ic][it.icon]) : null, mid = (h: number) => Math.floor((ch - pad / 2 - h) / 2);
    if (m.look === 'liste') {
      const x = pad, y = bar + pad + k * ch, l = W - pad * 2 - (big ? 4 : 2), h = ch - pad / 2;
      round(x, y, l, h, r, f, fond);
      let gx = x + pad, dx = x + l - pad;
      if (art) image(art, ic, ic, gx, y + mid(ic), on ? t : accent, f), (gx += ic + pad);
      if (p === 4) (dx -= big ? 9 : 6), arrow(dx, y + mid(big ? 13 : 9), big ? 6 : 4, true, d);
      else if (p >= 2) (dx -= big ? 38 : 24), flip(dx, y + mid(big ? 20 : 13), big ? 20 : 13, p === 3, p === 3 ? (on ? t : accent) : d, p === 3 ? (on ? f : sur) : f, f);
      else if (v) { const lv = Math.min(wide(v), l >> 1); dx -= lv; text(v, dx, y + mid(fh), lv, on ? t : accent, f); }
      text(it.label, gx, y + mid(fh), dx - gx - 4, t, f);
      if (p >= 0 && p <= 1 && edit) fill(x + r, y + h - (big ? 4 : 3), Math.floor((l - 2 * r) * p), big ? 3 : 2, t);
    } else if (m.look === 'icones') {
      const x = pad + (k % m.cols) * cw, y = bar + pad + Math.floor(k / m.cols) * ch, l = cw - pad, h = ch - pad;
      round(x, y, l, h, r, f, fond);
      let y0 = y + (p === 4 || (p < 0 && !v) ? Math.floor((h - ic - fh - 4) / 2) : Math.floor((h - ic - 2 * fh - 2) / 2));
      if (art) image(art, ic, ic, x + Math.floor((l - ic) / 2), y0, on ? t : accent, f);
      y0 += ic + 2;
      centre(it.label, x + 3, y0, l - 6, t, f);
      y0 += fh;
      if (p === 2 || p === 3) flip(x + (l >> 1) - (big ? 15 : 11), y0 + 1, big ? 16 : 12, p === 3, p === 3 ? (on ? t : accent) : d, p === 3 ? (on ? f : sur) : f, f);
      else if (v) centre(v, x + 3, y0, l - 6, d, f);
      if (p >= 0 && p <= 1 && edit) fill(x + r, y + h - (big ? 4 : 3), Math.floor((l - 2 * r) * p), big ? 3 : 2, t);
    } else {
      const x = pad, y = bar + pad, l = W - 2 * pad, h = ch - pad, side = big ? 24 : 14, dot = big ? 10 : 7;
      const ci = Math.max(4, Math.floor((ch - pad - ic - 3 * fh) / 2)), yv = y + ci + ic + fh + (big ? 14 : 6), yg = yv + fh + (big ? 8 : 4);
      (f = carte), (t = texte), (d = doux);
      round(x, y, l, h, r + 4, f, fond);
      if (art) image(art, ic, ic, x + Math.floor((l - ic) / 2), y + ci, accent, f);
      centre(it.label, x + side, y + ci + ic + (big ? 8 : 4), l - 2 * side, t, f);
      if (n > 1) arrow(x + (big ? 8 : 4), y + (h >> 1) - (big ? 8 : 5), big ? 8 : 5, false, d), arrow(x + l - (big ? 18 : 11), y + (h >> 1) - (big ? 8 : 5), big ? 8 : 5, true, d);
      if (n * dot < W) for (let j = 0; j < n; j++) round(((W - n * dot) >> 1) + j * dot + 2, H - dot, dot - 4, dot - 4, (dot - 4) >> 1, j === i ? accent : d, fond);
      if (p === 2 || p === 3) flip(x + (l >> 1) - (big ? 23 : 14), yv, big ? 24 : 15, p === 3, p === 3 ? accent : d, p === 3 ? sur : f, f);
      else if (v) centre(v, x + side, yv, l - 2 * side, accent, f);
      if (p >= 0 && p <= 1) { const lg = l - (big ? 72 : 44), a = Math.floor(lg * p), gx = x + (big ? 36 : 22); fill(gx, yg, a, big ? 6 : 4, accent), fill(gx + a, yg, lg - a, big ? 6 : 4, fond); }
    }
  }
}
