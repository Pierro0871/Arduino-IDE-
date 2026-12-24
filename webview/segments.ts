/* 7-segment displays: one layer for the four kinds (1 digit, 2 digits with 74HC595, TM1637, 4 digits without a module).
   A cell is one byte: bit 0 = segment A … bit 6 = G, bit 7 = the point. */
import * as Blockly from 'blockly/core';
import { state } from './state';
import type { CPart } from './circuit';
import { pinName } from './circuit';
import { board } from './boards';

export const SEG_TYPES = ['tm1637', 'seg4', 'display', 'seg7'] as const;
export const isSeg = (p?: { type: string }) => !!p && (SEG_TYPES as readonly string[]).includes(p.type);
export const segSize = (p: { type: string }) => (p.type === 'seg7' ? 1 : p.type === 'display' ? 2 : 4);

/** The shape of each character, from the space (32) to z (122). */
const SHAPES: Record<string, number> = {
  '!': 0x82, '"': 0x22, "'": 0x20, '(': 0x39, ')': 0x0f, '+': 0x46, '-': 0x40, '/': 0x52, '=': 0x48, '?': 0x53, '[': 0x39, ']': 0x0f, _: 0x08, '^': 0x23, '*': 0x63, '%': 0x52, '>': 0x4c, '<': 0x58, '\\': 0x64,
  0: 0x3f, 1: 0x06, 2: 0x5b, 3: 0x4f, 4: 0x66, 5: 0x6d, 6: 0x7d, 7: 0x07, 8: 0x7f, 9: 0x6f,
  A: 0x77, B: 0x7c, C: 0x39, D: 0x5e, E: 0x79, F: 0x71, G: 0x3d, H: 0x76, I: 0x06, J: 0x1e, K: 0x75, L: 0x38, M: 0x37, N: 0x37, O: 0x3f, P: 0x73, Q: 0x67, R: 0x50, S: 0x6d, T: 0x78, U: 0x3e, V: 0x3e, W: 0x7e, X: 0x76, Y: 0x6e, Z: 0x5b,
  a: 0x77, b: 0x7c, c: 0x58, d: 0x5e, e: 0x79, f: 0x71, g: 0x6f, h: 0x74, i: 0x04, j: 0x0e, k: 0x75, l: 0x38, m: 0x54, n: 0x54, o: 0x5c, p: 0x73, q: 0x67, r: 0x50, s: 0x6d, t: 0x78, u: 0x1c, v: 0x1c, w: 0x7e, x: 0x76, y: 0x6e, z: 0x5b,
};
export const shapeOf = (ch: string): number => (ch === '°' ? 0x63 : SHAPES[ch] ?? SHAPES[ch.normalize('NFD')[0]] ?? 0);
/** Text → cells, like segEnCases() on the board. */
export function cellsOf(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    if ('.,:;'.includes(ch)) {
      if (out.length && !(out[out.length - 1] & 0x80)) out[out.length - 1] |= 0x80;
      else out.push(0x80);
    } else out.push(shapeOf(ch));
  }
  return out;
}
const hex = (v: number) => '0x' + v.toString(16).toUpperCase().padStart(2, '0');

/** The displays that are wired: their number in the program is their rank here. */
export function segList(): { p: CPart; pins: Record<string, string> }[] {
  const out: { p: CPart; pins: Record<string, string> }[] = [];
  for (const p of state.circuit.parts) {
    if (!isSeg(p)) continue;
    const d = p.type === 'display' ? state.sim?.displays.find((x) => x.id === p.id) : undefined;
    const m = state.sim?.mods.find((x) => x.id === p.id);
    const pins = d ? { DATA: d.data, CLOCK: d.clock, LATCH: d.latch } : m?.pins;
    if (pins) out.push({ p, pins: Object.fromEntries(Object.entries(pins).map(([k, v]) => [k, pinName(v)])) });
  }
  return out;
}
export const segIndex = (id: string) => segList().findIndex((x) => x.p.id === id);

/** What the program uses: only that is written. */
export type SegNeed = 'texte' | 'nombre' | 'anim' | 'temps' | 'heure' | 'score' | 'dessin';
const SEGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'], DIGS = ['DIG1', 'DIG2', 'DIG3', 'DIG4'];

/** 4 digits without a module: a timer lights the digits one after the other. */
export function fourCode(): string {
  const list = segList().filter((x) => x.p.type === 'seg4');
  const n = list.length;
  const row = (keys: string[]) => list.map((x) => `{${keys.map((k) => x.pins[k]).join(', ')}}`).join(', ');
  const anode = list.map((x) => (x.p.anode ? 'true' : 'false')).join(', ');
  return `${board.id === 'esp32' ? '#include <esp_timer.h>\n' : ''}// Afficheur 4 chiffres sans module : les chiffres s'allument l'un après l'autre, 250 fois par seconde
const uint8_t QUATRE_SEG[${n}][8] = {${row(SEGS)}};  // A B C D E F G et le point
const uint8_t QUATRE_CHIFFRE[${n}][4] = {${row(DIGS)}};    // le commun de chaque chiffre
const bool QUATRE_ANODE[${n}] = {${anode}};                // anode commune : tout est à l'envers
volatile uint8_t quatreCases[${n}][4];
void ${board.id === 'esp32' ? 'quatreBalayer(void *)' : 'quatreBalayer()'} {
  static uint8_t c = 0;
  uint8_t avant = c;
  c = (c + 1) & 3;
  for (uint8_t a = 0; a < ${n}; a++) {
    digitalWrite(QUATRE_CHIFFRE[a][avant], !QUATRE_ANODE[a]);  // éteindre avant de changer les segments
    for (uint8_t i = 0; i < 8; i++) digitalWrite(QUATRE_SEG[a][i], ((quatreCases[a][c] >> i) & 1) != QUATRE_ANODE[a]);
    digitalWrite(QUATRE_CHIFFRE[a][c], QUATRE_ANODE[a]);
  }
}
${board.id === 'esp32' ? '' : 'ISR(TIMER0_COMPA_vect) { quatreBalayer(); }  // toutes les millisecondes, avec le compteur de millis()\n'}void quatreDemarrer() {
  for (uint8_t a = 0; a < ${n}; a++) {
    for (uint8_t i = 0; i < 4; i++) { pinMode(QUATRE_CHIFFRE[a][i], OUTPUT); digitalWrite(QUATRE_CHIFFRE[a][i], !QUATRE_ANODE[a]); }
    for (uint8_t i = 0; i < 8; i++) pinMode(QUATRE_SEG[a][i], OUTPUT);
  }
${board.id === 'esp32' ? `  esp_timer_create_args_t reglage = {};
  reglage.callback = quatreBalayer;
  reglage.name = "afficheur";
  static esp_timer_handle_t minuterie;
  esp_timer_create(&reglage, &minuterie);
  esp_timer_start_periodic(minuterie, 1000);` : '  TIMSK0 |= _BV(OCIE0A);'}
}`;
}

/** The common functions. `tmMany`: several TM1637, chosen before each use. */
export function segCode(needs: Set<SegNeed>, frames: string[]): string {
  const list = segList();
  const n = list.length || 1;
  const has = (...k: SegNeed[]) => k.some((x) => needs.has(x));
  const move = has('texte', 'anim', 'temps', 'heure');
  const text = has('texte', 'nombre');
  const count: Record<string, number> = {};
  const many = list.filter((x) => x.p.type === 'tm1637').length > 1;
  const send = list.map((x, i) => {
    const k = (count[x.p.type] = (count[x.p.type] ?? -1) + 1);
    const t = x.p.type;
    const body =
      t === 'tm1637' ? `${many ? `tmChoisir(${k}); ` : ''}memcpy(tmSeg, c, 4); tmEnvoyer();` :
      t === 'seg4' ? `for (uint8_t i = 0; i < 4; i++) quatreCases[${k}][i] = c[i];` :
      t === 'display' ? `digitalWrite(${x.pins.LATCH}, LOW); shiftOut(${x.pins.DATA}, ${x.pins.CLOCK}, MSBFIRST, c[1]); shiftOut(${x.pins.DATA}, ${x.pins.CLOCK}, MSBFIRST, c[0]); digitalWrite(${x.pins.LATCH}, HIGH);` :
      `{ const uint8_t b[8] = {${SEGS.map((s) => x.pins[s]).join(', ')}}; for (uint8_t i = 0; i < 8; i++) digitalWrite(b[i], ${x.p.anode ? '!' : ''}((c[0] >> i) & 1)); }`;
    return `  ${i ? 'else ' : ''}if (a == ${i}) { ${body} }  // ${state.label(x.p).replace(/[\r\n]/g, ' ')}`;
  });
  const table = Array.from({ length: 91 }, (_, i) => hex(SHAPES[String.fromCharCode(32 + i)] ?? 0));
  const parts: string[] = [`// Afficheurs 7 segments : une case = un octet (bit 0 = segment A … bit 6 = G, bit 7 = le point)
const uint8_t SEG_TAILLE[${n}] = {${list.map((x) => segSize(x.p)).join(', ')}};  // nombre de chiffres
uint8_t segVu[${n}][4];   // ce qui est affiché
bool segSur[${n}];        // segVu est juste : inutile de renvoyer la même chose
${move ? `uint8_t segMode[${n}];   // 0 rien ne bouge, 1 texte qui défile, 2 animation, 3 temps, 4 heure\nunsigned long segDernier[${n}];\nunsigned int segPas[${n}];\n` : ''}
void segEnvoyer(uint8_t a, const uint8_t *c) {
  if (segSur[a] && !memcmp(segVu[a], c, SEG_TAILLE[a])) return;
  memcpy(segVu[a], c, SEG_TAILLE[a]);
  segSur[a] = true;
${send.join('\n')}
}
void segLibre(uint8_t a) { segSur[a] = false;${move ? ' segMode[a] = 0;' : ''} }  // autre chose va s'afficher
void segMontrer(uint8_t a, const uint8_t *c) { ${move ? 'segMode[a] = 0; ' : ''}segEnvoyer(a, c); }
void segEteindre(uint8_t a) { const uint8_t vide[4] = {0, 0, 0, 0}; segMontrer(a, vide); }`];

  if (text) parts.push(`// La forme des caractères, de l'espace au z
const uint8_t SEG_FORMES[91] PROGMEM = {${table.join(', ')}};
uint8_t segEnCases(const char *t, uint8_t *c, uint8_t max) {
  uint8_t n = 0;
  while (*t && n < max) {
    uint8_t l = *t++;
    if (l == '.' || l == ',' || l == ':' || l == ';') {  // le point s'allume avec le caractère d'avant
      if (n && !(c[n - 1] & 0x80)) c[n - 1] |= 0x80; else c[n++] = 0x80;
      continue;
    }
    if (l == 0xC2 && *t) { c[n++] = (uint8_t)*t++ == 0xB0 ? 0x63 : 0; continue; }  // °
    if (l == 0xC3 && *t) {  // lettres avec accent
      uint8_t k = (uint8_t)*t++ | 0x20;
      l = k < 0xA7 ? 'a' : k == 0xA7 ? 'c' : k < 0xAC ? 'e' : k < 0xB0 ? 'i' : k == 0xB1 ? 'n' : k < 0xB9 ? 'o' : 'u';
    } else if (l >= 0x80) { while ((*t & 0xC0) == 0x80) t++; l = '-'; }
    c[n++] = l >= 32 && l <= 122 ? pgm_read_byte(&SEG_FORMES[l - 32]) : 0;
  }
  return n;
}`);
  if (has('texte')) parts.push(`const uint8_t SEG_LONG = 40;  // au plus 40 caractères
uint8_t segTexteCases[${n}][SEG_LONG], segLongueur[${n}], segPlace[${n}];
void segTexte(uint8_t a, const String &s, bool droite, unsigned int pas) {
  uint8_t c[SEG_LONG], t = SEG_TAILLE[a], n = segEnCases(s.c_str(), c, SEG_LONG);
  if (n <= t) {
    uint8_t v[4] = {0, 0, 0, 0};
    memcpy(v + (droite ? t - n : 0), c, n);
    segMontrer(a, v);
    return;
  }
  segPas[a] = pas < 50 ? 50 : pas;
  if (segMode[a] == 1 && segLongueur[a] == n && !memcmp(segTexteCases[a], c, n)) return;  // il défile déjà
  memcpy(segTexteCases[a], c, n);
  segLongueur[a] = n;
  segPlace[a] = t;
  segMode[a] = 1;
  segDernier[a] = millis();
  segEnvoyer(a, c);
}`);
  if (has('nombre')) parts.push(`const bool SEG_DEUXPOINTS[${n}] = {${list.map((x) => (x.p.type === 'tm1637' && !x.p.points ? 'true' : 'false')).join(', ')}};  // la virgule ne peut être qu'au milieu
void segNombre(uint8_t a, float v, uint8_t dec, bool zeros, const char *unite, uint8_t trop) {
  uint8_t t = SEG_TAILLE[a], c[12], u[4], o[4] = {0, 0, 0, 0};
  uint8_t nu = segEnCases(unite, u, 2);
  bool grand = isnan(v) || fabs(v) > 99999;
  while (!grand) {
    char b[14];
    float bord = 0.5;
    for (uint8_t i = 0; i < dec; i++) bord /= 10;
    dtostrf(fabs(v) < bord ? 0.0 : v, 1, dec, b);
    uint8_t n = segEnCases(b, c, 12), entier = n - dec;
    bool milieu = dec && SEG_DEUXPOINTS[a];
    if (n + nu <= t && (!milieu || (entier <= 2 && 2 - entier + n + nu <= t))) {
      uint8_t debut = milieu ? 2 - entier : t - n - nu;
      memcpy(o + debut, c, n);
      memcpy(o + debut + n, u, nu);
      if (zeros) {
        for (uint8_t i = 0; i < debut; i++) o[i] = 0x3F;
        if (debut && c[0] == 0x40) { o[debut] = 0x3F; o[0] = 0x40; }
      }
      break;
    }
    if (dec) dec--;           // pas la place : moins de chiffres après la virgule,
    else if (nu) nu = 0;      // puis sans l'unité
    else grand = true;
  }
  if (grand)
    for (uint8_t i = 0; i < t; i++) o[i] = trop == 0 ? 0x40 : trop == 1 ? (i == 0 ? 0x79 : i < 3 ? 0x50 : 0) : (v < 0 && i == 0 ? 0x40 : 0x6F);
  segMontrer(a, o);
}`);
  if (has('temps', 'heure', 'score')) parts.push(`const uint8_t SEG_CHIFFRES[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};
// deux nombres séparés par les deux-points (sur 2 chiffres : l'un après l'autre)
void segPaire(uint8_t a, int g, int d, bool points) {
  uint8_t c[4] = {0, 0, 0, 0}, t = SEG_TAILLE[a];
  g = constrain(g, 0, 99);
  d = constrain(d, 0, 99);
  if (t < 4) {
    bool gauche = (millis() / 2000) % 2 == 0;
    int v = gauche ? g : d;
    c[0] = SEG_CHIFFRES[t == 2 ? v / 10 : v % 10];
    c[1] = SEG_CHIFFRES[v % 10];
    if (gauche && points) c[t - 1] |= 0x80;
  } else {
    c[0] = SEG_CHIFFRES[g / 10];
    c[1] = SEG_CHIFFRES[g % 10] | (points ? 0x80 : 0);
    c[2] = SEG_CHIFFRES[d / 10];
    c[3] = SEG_CHIFFRES[d % 10];
  }
  segEnvoyer(a, c);
}`);
  if (has('score')) parts.push(`void segScore(uint8_t a, int g, int d) {
  if (SEG_TAILLE[a] == 2) {  // un chiffre par joueur
    uint8_t c[2] = {(uint8_t)(SEG_CHIFFRES[constrain(g, 0, 9)] | 0x80), SEG_CHIFFRES[constrain(d, 0, 9)]};
    segMontrer(a, c);
    return;
  }
  ${move ? 'segMode[a] = 0;\n  ' : ''}segPaire(a, g, d, true);
}`);
  if (has('heure')) parts.push(`uint8_t segH[${n}], segM[${n}];
bool segClignote[${n}];
void segHeure(uint8_t a, int h, int m, bool clignote) {
  segH[a] = constrain(h, 0, 99);
  segM[a] = constrain(m, 0, 99);
  segClignote[a] = clignote;
  segMode[a] = 4;
}`);
  if (has('temps')) parts.push(`unsigned long segDebut[${n}], segCumul[${n}], segDuree[${n}];
bool segRebours[${n}], segMarche[${n}], segFini[${n}];
unsigned long segEcoule(uint8_t a) { return segCumul[a] + (segMarche[a] ? millis() - segDebut[a] : 0); }
void segLancer(uint8_t a, bool rebours, float secondes) {
  segMode[a] = 3;
  if (segMarche[a]) return;  // il tourne déjà
  segRebours[a] = rebours;
  segDuree[a] = secondes > 0 ? secondes * 1000 : 0;
  segCumul[a] = 0;
  segDebut[a] = millis();
  segMarche[a] = true;
  segFini[a] = false;
}
void segTemps(uint8_t a, uint8_t quoi) {  // 0 pause, 1 reprendre, 2 l'un ou l'autre, 3 remettre à zéro
  bool fini = segRebours[a] && segCumul[a] >= segDuree[a];
  if (quoi == 3) { segMarche[a] = segFini[a] = false; segCumul[a] = 0; if (segRebours[a]) segDuree[a] = 0; segMode[a] = 3; return; }
  bool marche = quoi == 2 ? !segMarche[a] : quoi == 1;
  if (marche == segMarche[a] || (marche && fini)) return;
  segCumul[a] = segEcoule(a);
  segDebut[a] = millis();
  segMarche[a] = marche;
}
long segSecondes(uint8_t a) {
  unsigned long e = segEcoule(a);
  if (!segRebours[a]) return e / 1000;
  return e >= segDuree[a] ? 0 : (segDuree[a] - e + 999) / 1000;
}`);
  if (has('dessin')) parts.push(`void segDessin(uint8_t a, const uint8_t *image) {
  uint8_t c[4];
  memcpy_P(c, image, 4);
  segMontrer(a, c);
}`);
  if (has('anim')) parts.push(`const uint8_t *segImages[${n}];
uint8_t segNbImages[${n}], segImage[${n}];
bool segBoucle[${n}];
void segAnimer(uint8_t a, const uint8_t *images, uint8_t nombre, unsigned int pas, bool boucle) {
  segPas[a] = pas < 20 ? 20 : pas;
  if (segMode[a] == 2 && segImages[a] == images) return;  // elle joue déjà
  segImages[a] = images;
  segNbImages[a] = nombre;
  segBoucle[a] = boucle;
  segImage[a] = 0;
  segMode[a] = 2;
  segDernier[a] = millis();
  uint8_t c[4];
  memcpy_P(c, images, 4);
  segEnvoyer(a, c);
}`);
  if (frames.length) parts.push(frames.join('\n'));
  if (move) {
    const cases: string[] = [];
    if (has('temps')) cases.push(`    if (segRebours[a] && segMarche[a] && segEcoule(a) >= segDuree[a]) {  // c'est fini, même si autre chose est affiché
      segCumul[a] = segDuree[a];
      segMarche[a] = false;
      segFini[a] = true;
    }
    if (segMode[a] == 3) {
      long s = segSecondes(a);
      bool fini = segRebours[a] && !segMarche[a] && segDuree[a] && !s;
      if (fini && (millis() / 400) % 2) { const uint8_t vide[4] = {0, 0, 0, 0}; segEnvoyer(a, vide); }
      else if (SEG_TAILLE[a] < 4 && s < (SEG_TAILLE[a] == 2 ? 100 : 10)) {
        uint8_t c[2] = {SEG_CHIFFRES[SEG_TAILLE[a] == 2 ? s / 10 : s % 10], SEG_CHIFFRES[s % 10]};
        segEnvoyer(a, c);
      } else if (s < 6000) segPaire(a, s / 60, s % 60, true);  // minutes : secondes
      else segPaire(a, s / 3600, s / 60 % 60, true);           // heures : minutes
    }`);
    if (has('heure')) cases.push(`    if (segMode[a] == 4) segPaire(a, segH[a], segM[a], !segClignote[a] || (millis() / 500) % 2 == 0);`);
    const steps: string[] = [];
    if (has('texte')) steps.push(`    if (segMode[a] == 1) {
      uint8_t t = SEG_TAILLE[a], c[4] = {0, 0, 0, 0};
      segPlace[a] = (segPlace[a] + 1) % (segLongueur[a] + t);
      for (uint8_t i = 0; i < t; i++) { int k = segPlace[a] - t + i; if (k >= 0 && k < segLongueur[a]) c[i] = segTexteCases[a][k]; }
      segEnvoyer(a, c);
    }`);
    if (has('anim')) steps.push(`    if (segMode[a] == 2) {
      if (++segImage[a] >= segNbImages[a]) {
        segImage[a] = 0;
        if (!segBoucle[a]) { segMode[a] = 0; continue; }  // finie : la dernière image reste
      }
      uint8_t c[4];
      memcpy_P(c, segImages[a] + segImage[a] * 4, 4);
      segEnvoyer(a, c);
    }`);
    parts.push(`// Les textes, les animations et le temps avancent tout seuls, sans bloquer le programme
void segTourner() {
  for (uint8_t a = 0; a < ${n}; a++) {
${cases.join('\n')}${cases.length && steps.length ? '\n' : ''}${steps.length ? `    if (millis() - segDernier[a] < segPas[a]) continue;\n    segDernier[a] = millis();\n${steps.join('\n')}` : ''}
  }
}`);
    if (has('temps')) parts.push(`bool segSonne(uint8_t a) {  // vrai une seule fois, à la fin du compte à rebours
  segTourner();
  bool fini = segFini[a];
  segFini[a] = false;
  return fini;
}`);
  }
  return parts.join('\n');
}

/** Does the program use the common functions? Then the older blocks must say that they take the display. */
export const usesSeg = (ws: Blockly.Workspace) => ws.getAllBlocks(false).some((b) => b.type.startsWith('comp_seg_') && b.isEnabled());
