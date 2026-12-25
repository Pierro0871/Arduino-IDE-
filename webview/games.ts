/* Game creator: whole games (OLED, then LCD and colour screen below) as C++ (start screen, score, best score kept in EEPROM, sounds), one block each. */

export const GAMES: [string, string, string, string][] = [
  ['course', '🦖', 'Course d’obstacles', 'Bouton 1 : sauter par-dessus les cactus. Ça accélère tous les 5 points.'],
  ['attrape', '🍎', 'Attrape les pommes', 'Boutons 1 et 2 : le panier va à gauche / à droite. 3 vies.'],
  ['serpent', '🐍', 'Serpent', 'Boutons 1 et 2 : tourner à gauche / à droite. Mange, grandis, évite les murs.'],
  ['casse', '🧱', 'Casse-briques', 'Boutons 1 et 2 : la raquette va à gauche / à droite. Casse toutes les briques.'],
];

/** The common part: sounds, best score, start and end screens. */
export function gameCommon(h: number, buzzer: string | null): string {
  return `// Jeux : sons, record gardé dans la mémoire EEPROM, écrans de début et de fin
#include <EEPROM.h>
void jeuBip(int f, int ms) {${buzzer ? `\n  tone(${buzzer}, f, ms);` : '  // pas de buzzer dans le montage'}
}
uint16_t jeuRecord(uint8_t n) {
#if defined(ESP32) || defined(ESP8266)
  EEPROM.begin(1024);
#endif
  if (EEPROM.read(1000 + n * 3) != 0xA7) return 0;
  uint16_t r;
  EEPROM.get(1001 + n * 3, r);
  return r;
}
void jeuNoteRecord(uint8_t n, uint16_t r) {
  EEPROM.put(1001 + n * 3, r);
  EEPROM.write(1000 + n * 3, 0xA7);
#if defined(ESP32) || defined(ESP8266)
  EEPROM.commit();
#endif
}
void jeuAttendre(bool (*b1)()) {  // attend un appui (et son relâchement)
  while (b1()) delay(5);
  while (!b1()) delay(5);
  randomSeed(micros());  // le moment de l'appui rend le hasard différent à chaque partie
  while (b1()) delay(5);
}
void jeuDebut(const char *titre, uint8_t n, bool (*b1)()) {
  oledRectangle(0, 0, 128, ${h}, 2);
  oledTexteXY(titre, max(0, 64 - (int)strlen(titre) * 6), ${Math.max(2, h / 2 - 22)}, 2, true);
  oledTexteXY("Record : " + String(jeuRecord(n)), 28, ${h / 2 + 2}, 1, false);
  oledTexteXY("Appuie pour jouer", 13, ${h - 10}, 1, false);
  oledMontrer();
  jeuAttendre(b1);
}
void jeuFin(unsigned long score, uint8_t n, bool (*b1)()) {
  uint16_t best = jeuRecord(n);
  bool nouveau = score > best;
  if (nouveau) jeuNoteRecord(n, score);
  jeuBip(330, 150); delay(160); jeuBip(220, 400);
  oledRectangle(0, 0, 128, ${h}, 2);
  oledTexteXY(nouveau ? "RECORD !" : "PERDU", nouveau ? 16 : 34, ${Math.max(2, h / 2 - 24)}, 2, true);
  oledTexteXY("Score : " + String(score), 30, ${h / 2}, 1, false);
  oledTexteXY("Record : " + String(nouveau ? score : best), 30, ${h / 2 + 10}, 1, false);
  oledMontrer();
  delay(700);
  jeuAttendre(b1);
}`;
}

/** The player and the object: a simple shape by default, or the user's sprites (code given by the generator). */
export function gameHooks(id: string, player: { w: number; h: number; code: string } | null, thing: { w: number; h: number; code: string } | null): string {
  const dflt: Record<string, [number, number, string, number, number, string]> = {
    course: [8, 10, 'oledRectangle(x, y, 8, 10, 1); oledPixel(x + 5, y + 2, false);', 6, 10, 'oledRectangle(x, y, l, h, 1);'],
    attrape: [20, 5, 'oledRectangle(x, y, 20, 4, 0); oledLigne(x, y + 4, x + 19, y + 4, true);', 5, 5, 'oledCercle(x + 2, y + 2, 2, 1);'],
  };
  const d = dflt[id] ?? [8, 8, 'oledRectangle(x, y, 8, 8, 1);', 6, 6, 'oledRectangle(x, y, l, h, 1);'];
  return `// Le joueur et l'objet du jeu ${player || thing ? '(tes sprites)' : '(formes simples)'}
const int JOUEUR_L = ${player?.w ?? d[0]}, JOUEUR_H = ${player?.h ?? d[1]};
const int OBJET_L = ${thing?.w ?? d[3]}, OBJET_H = ${thing?.h ?? d[4]};
const bool OBJET_DESSIN = ${thing ? 'true' : 'false'};  // vrai : l'objet a toujours la taille de ton sprite
void jeuJoueur(int x, int y) { ${player?.code ?? d[2]} }
void jeuObjet(int x, int y, int l, int h) { ${thing?.code ?? d[5]} }`;
}

/** The C++ function of one game. h = height of the screen (32 or 64). */
export function gameCode(id: string, h: number): string {
  const sol = h - 3;
  switch (id) {
    case 'course':
      return `// Course d'obstacles : saute par-dessus les cactus
void jeuCourse(bool (*b1)(), bool (*b2)(), uint8_t vitesse, int (*pos)()) {
  jeuDebut("COURSE", 0, b1);
  while (true) {
    int y = 0, vy = 0, ox = 128, ow = 6, oh = 10, pas = 2;
    unsigned long score = 0;
    while (true) {
      if ((b1() || (pos && pos() > 70)) && y == 0) { vy = ${h > 32 ? 7 : 5}; jeuBip(880, 25); }
      y += vy; vy -= 1;
      if (y <= 0) { y = 0; vy = 0; }
      ox -= pas;
      if (ox < -ow) {
        ox = 128 + random(0, 50);
        if (OBJET_DESSIN) { oh = OBJET_H; ow = OBJET_L; } else { oh = random(${h > 32 ? '8, 15' : '5, 9'}); ow = random(4, 9); }
        score++;
        jeuBip(1320, 15);
        if (score % 5 == 0 && pas < 7) pas++;
      }
      oledRectangle(0, 0, 128, ${h}, 2);
      oledLigne(0, ${sol}, 127, ${sol}, true);
      jeuJoueur(10, ${sol} - JOUEUR_H - y);                    // le coureur
      jeuObjet(ox, ${sol} - oh, ow, oh);                        // le cactus
      oledTexteXY(String(score), 100, 0, 1, false);
      oledMontrer();
      if (ox < 10 + JOUEUR_L - 1 && ox + ow > 11 && y < oh - 1) break;  // touché
      delay(max(5, 40 - vitesse * 3));
    }
    jeuFin(score, 0, b1);
  }
}`;
    case 'attrape':
      return `// Attrape les pommes : le panier rattrape ce qui tombe
void jeuAttrape(bool (*b1)(), bool (*b2)(), uint8_t vitesse, int (*pos)()) {
  jeuDebut("POMMES", 1, b1);
  while (true) {
    int px = 54, fx = random(4, 120), fy = 0, vies = 3;
    float chute = 1;
    unsigned long score = 0;
    while (vies > 0) {
      if (pos) px = constrain(pos() * (128L - JOUEUR_L) / 100, 0, 128 - JOUEUR_L);  // potentiomètre ou inclinaison
      else {
        if (b1() && px > 0) px -= 4;
        if (b2() && px < 128 - JOUEUR_L) px += 4;
      }
      fy += (int)chute;
      if (fy >= ${sol} - JOUEUR_H - OBJET_H) {
        if (fx + OBJET_L >= px && fx <= px + JOUEUR_L) { score++; jeuBip(1046, 40); chute += 0.15; }
        else { vies--; jeuBip(196, 200); }
        fx = random(4, 120); fy = 0;
      }
      oledRectangle(0, 0, 128, ${h}, 2);
      jeuObjet(fx, fy, OBJET_L, OBJET_H);                       // la pomme
      jeuJoueur(px, ${sol} - JOUEUR_H + 1);                     // le panier
      oledTexteXY(String(score), 0, 0, 1, false);
      for (int v = 0; v < vies; v++) oledRectangle(122 - v * 6, 1, 4, 4, 1);
      oledMontrer();
      delay(max(5, 40 - vitesse * 3));
    }
    jeuFin(score, 1, b1);
  }
}`;
    case 'serpent':
      return `// Serpent : mange les points, grandis, évite les murs et ta queue
void jeuSerpent(bool (*b1)(), bool (*b2)(), uint8_t vitesse, int (*pos)()) {
  const uint8_t L = 32, H = ${h / 4};
  static uint8_t sx[120], sy[120];
  jeuDebut("SERPENT", 2, b1);
  while (true) {
    int n = 3, dir = 0, fx = random(2, L - 2), fy = random(2, H - 2);   // dir : 0 droite, 1 bas, 2 gauche, 3 haut
    bool av1 = false, av2 = false;
    for (int i = 0; i < n; i++) { sx[i] = 8 - i; sy[i] = H / 2; }
    unsigned long score = 0;
    while (true) {
      for (int k = 0; k < 6; k++) {                             // lit les boutons pendant l'attente
        bool n1 = b1(), n2 = b2();
        if (n1 && !av1) dir = (dir + 3) % 4;
        if (n2 && !av2) dir = (dir + 1) % 4;
        av1 = n1; av2 = n2;
        delay(max(4, (60 - vitesse * 5) / 6));
      }
      int nx = sx[0] + (dir == 0) - (dir == 2), ny = sy[0] + (dir == 1) - (dir == 3);
      bool perdu = nx < 0 || ny < 0 || nx >= L || ny >= H;
      for (int i = 0; i < n && !perdu; i++) if (sx[i] == nx && sy[i] == ny) perdu = true;
      if (perdu) break;
      if (nx == fx && ny == fy) {
        if (n < 119) n++;
        score++;
        jeuBip(1175, 40);
        fx = random(1, L - 1); fy = random(1, H - 1);
      }
      for (int i = n - 1; i > 0; i--) { sx[i] = sx[i - 1]; sy[i] = sy[i - 1]; }
      sx[0] = nx; sy[0] = ny;
      oledRectangle(0, 0, 128, ${h}, 2);
      oledRectangle(0, 0, 128, ${h}, 0);
      for (int i = 0; i < n; i++) oledRectangle(sx[i] * 4, sy[i] * 4, 4, 4, i ? 1 : 0);
      oledRectangle(fx * 4 + 1, fy * 4 + 1, 2, 2, 1);
      oledMontrer();
    }
    jeuFin(score, 2, b1);
  }
}`;
    default:
      return `// Casse-briques : renvoie la balle avec la raquette et casse toutes les briques
void jeuCasse(bool (*b1)(), bool (*b2)(), uint8_t vitesse, int (*pos)()) {
  const uint8_t C = 8, R = ${h > 32 ? 3 : 2};
  bool brique[R][C];
  jeuDebut("BRIQUES", 3, b1);
  while (true) {
    for (int r = 0; r < R; r++) for (int c = 0; c < C; c++) brique[r][c] = true;
    float bx = 64, by = ${sol - 10}, dx = 1.2, dy = -1.2;
    int px = 50, vies = 3, reste = R * C;
    unsigned long score = 0;
    while (vies > 0) {
      if (pos) px = constrain(pos() * 104L / 100, 0, 104);
      else {
        if (b1() && px > 0) px -= 4;
        if (b2() && px < 104) px += 4;
      }
      bx += dx; by += dy;
      if (bx <= 1 || bx >= 126) { dx = -dx; jeuBip(660, 10); }
      if (by <= 1) { dy = -dy; jeuBip(660, 10); }
      if (by >= ${sol - 3} && bx >= px - 1 && bx <= px + 25 && dy > 0) { dy = -dy; dx = (bx - (px + 12)) / 8.0; jeuBip(523, 20); }
      if (by > ${h}) { vies--; jeuBip(196, 250); bx = px + 12; by = ${sol - 10}; dx = 1.2; dy = -1.2; delay(400); }
      int c = (int)bx / 16, r = ((int)by - 8) / 6;
      if (r >= 0 && r < R && c >= 0 && c < C && brique[r][c]) {
        brique[r][c] = false; dy = -dy; score++; reste--; jeuBip(1568, 20);
        if (reste == 0) { for (int r2 = 0; r2 < R; r2++) for (int c2 = 0; c2 < C; c2++) brique[r2][c2] = true; reste = R * C; dy = -1.4 * fabs(dy) - 0.2; }
      }
      oledRectangle(0, 0, 128, ${h}, 2);
      for (int r2 = 0; r2 < R; r2++) for (int c2 = 0; c2 < C; c2++) if (brique[r2][c2]) oledRectangle(c2 * 16 + 1, 8 + r2 * 6, 14, 4, 1);
      oledRectangle(px, ${sol}, 24, 2, 1);
      oledRectangle((int)bx - 1, (int)by - 1, 3, 3, 1);
      oledTexteXY(String(score), 0, 0, 1, false);
      for (int v = 0; v < vies; v++) oledRectangle(122 - v * 6, 1, 4, 4, 1);
      oledMontrer();
      delay(max(4, 30 - vitesse * 2));
    }
    jeuFin(score, 3, b1);
  }
}`;
  }
}
export const GAME_FN: Record<string, string> = { course: 'jeuCourse', attrape: 'jeuAttrape', serpent: 'jeuSerpent', casse: 'jeuCasse' };

/* ---------- The same games on a text screen (LCD) and on the colour screen ---------- */
const TITLES: Record<string, string> = { course: 'COURSE', attrape: 'POMMES', serpent: 'SERPENT', casse: 'BRIQUES' };
/** Start and end screens, for a screen that is not the OLED; the sounds and the best score stay the same. */
/** The colour games are written for 240 × 320: on a 128 × 160 screen everything is halved, 4 points from the edge. */
const half = (code: string) => code.replace(/\btft(Rempli|Texte|Rect)\(/g, 'mini$1(');
const MINI = `// Écran de 128×160 : les jeux sont écrits pour 240×320, tout est dessiné deux fois plus petit
void miniRempli(int x, int y, int l, int h, uint16_t c) {
  if (x <= 0 && l >= 240) { tftRempli(0, y >> 1, TFT_L, max(1, ((y + h) >> 1) - (y >> 1)), c); return; }
  tftRempli((x >> 1) + 4, y >> 1, max(1, ((x + l) >> 1) - (x >> 1)), max(1, ((y + h) >> 1) - (y >> 1)), c);
}
void miniTexte(String s, int x, int y, int t, uint16_t fg, uint16_t bg) { tftTexte(s, (x >> 1) + 4, y >> 1, max(1, t / 2), fg, bg); }
void miniRect(int x, int y, int l, int h, uint16_t c, bool plein) { tftRect((x >> 1) + 4, y >> 1, l >> 1, h >> 1, c, plein); }
`;
export function gameCommonFor(kind: 'lcd' | 'tft', rows: number, buzzer: string | null, small = false): string {
  const code = commonFor(kind, rows, buzzer);
  return small ? MINI + half(code) : code;
}
function commonFor(kind: 'lcd' | 'tft', rows: number, buzzer: string | null): string {
  const base = gameCommon(64, buzzer);
  const head = base.slice(0, base.indexOf('void jeuDebut('));
  if (kind === 'lcd') {
    const tall = rows === 4;
    return `${head}// Sur l'écran LCD, le jeu est dessiné case par case ; seules les cases qui changent sont envoyées
void jeuFormes(const uint8_t *d, uint8_t n) {  // les petits dessins du jeu, dans les caractères de l'écran
  for (uint8_t k = 0; k < n; k++) {
    lcdCmd(0x40 | (k << 3));
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&d[k * 8 + r]), 1);
  }
}
void jeuTexte(String s, int c, int l) {
  for (unsigned int i = 0; i < s.length(); i++) if (c + (int)i <= LCD_COLONNES) lcdCase(s[i], lcdAdresse(c + i, l));
}
void jeuDebut(const char *titre, uint8_t n, bool (*b1)()) {
  lcdEffacer();
  jeuTexte(titre, 1, 1);
  jeuTexte("${tall ? 'Appuie pour jouer' : 'Appuie!'}", ${tall ? '1, 4' : '10, 1'});
  jeuTexte("Record : " + String(jeuRecord(n)), 1, 2);
  jeuAttendre(b1);
  lcdEffacer();
}
void jeuFin(unsigned long score, uint8_t n, bool (*b1)()) {
  uint16_t best = jeuRecord(n);
  bool nouveau = score > best;
  if (nouveau) jeuNoteRecord(n, score);
  jeuBip(330, 150); delay(160); jeuBip(220, 400);
  lcdEffacer();
  jeuTexte(nouveau ? "RECORD !" : "PERDU", 1, 1);
  jeuTexte("Score:" + String(score), 1, 2);
  jeuTexte("Rec:" + String(nouveau ? score : best), ${tall ? '1, 3' : '10, 2'});
  delay(700);
  jeuAttendre(b1);
  lcdEffacer();
}`;
  }
  return `${head}// Sur l'écran couleur, seul ce qui bouge est effacé et redessiné : tout refaire serait trop lent
void jeuEfface(int x0, int y0, int x1, int y1, int l, int h) {  // la forme est allée de (x0, y0) à (x1, y1)
  int dx = x1 - x0, dy = y1 - y0;
  if (abs(dx) >= l || abs(dy) >= h) { tftRempli(x0, y0, l, h, 0x0000); return; }
  if (dx > 0) tftRempli(x0, y0, dx, h, 0x0000); else if (dx < 0) tftRempli(x1 + l, y0, -dx, h, 0x0000);
  if (dy > 0) tftRempli(x0, y0, l, dy, 0x0000); else if (dy < 0) tftRempli(x0, y1 + h, l, -dy, 0x0000);
}
void jeuScore(unsigned long score, int vies) {  // la ligne du haut
  tftTexte(String(score) + "  ", 4, 2, 2, 0xFFFF, 0x0000);
  for (int v = 0; v < 3; v++) tftRempli(226 - v * 14, 4, 10, 10, v < vies ? 0xF800 : 0x0000);
}
void jeuDebut(const char *titre, uint8_t n, bool (*b1)()) {
  tftRempli(0, 0, 240, 320, 0x0000);
  tftTexte(titre, 120 - (int)strlen(titre) * 12, 80, 4, 0xFFE0, 0x0000);
  tftTexte("Record : " + String(jeuRecord(n)), 50, 150, 2, 0xFFFF, 0x0000);
  tftTexte("Appuie pour jouer", 18, 230, 2, 0x07E0, 0x0000);
  jeuAttendre(b1);
  tftRempli(0, 0, 240, 320, 0x0000);
}
void jeuFin(unsigned long score, uint8_t n, bool (*b1)()) {
  uint16_t best = jeuRecord(n);
  bool nouveau = score > best;
  if (nouveau) jeuNoteRecord(n, score);
  jeuBip(330, 150); delay(160); jeuBip(220, 400);
  tftRempli(0, 0, 240, 320, 0x0000);
  tftTexte(nouveau ? "RECORD !" : "PERDU", nouveau ? 24 : 60, 80, 4, nouveau ? 0xFFE0 : 0xF800, 0x0000);
  tftTexte("Score : " + String(score), 50, 150, 2, 0xFFFF, 0x0000);
  tftTexte("Record : " + String(nouveau ? score : best), 50, 180, 2, 0xFFFF, 0x0000);
  delay(700);
  jeuAttendre(b1);
  tftRempli(0, 0, 240, 320, 0x0000);
}`;
}
/** The player and the object on the colour screen. */
export function gameHooksTft(id: string, player: { w: number; h: number; code: string } | null, thing: { w: number; h: number; code: string } | null, small = false): string {
  // a sprite keeps its true size: it counts double in the halved game
  const real = (s: typeof player) => s && small ? { w: s.w * 2, h: s.h * 2, code: `x = (x >> 1) + 4; y >>= 1; ${s.code}` } : s;
  player = real(player); thing = real(thing);
  const d: Record<string, [number, number, string, number, number, string]> = {
    course: [18, 24, 'tftRempli(x, y, 18, 24, 0x07FF); tftRempli(x + 11, y + 5, 3, 4, 0x0000);', 14, 26, 'tftRempli(x, y, l, h, 0x07E0);'],
    attrape: [48, 12, 'tftRempli(x, y, 48, 12, 0xFD20);', 14, 14, 'tftRempli(x, y, 14, 14, 0xF800);'],
  };
  const v = d[id] ?? [12, 12, 'tftRempli(x, y, 12, 12, 0xFFFF);', 12, 12, 'tftRempli(x, y, l, h, 0xFFFF);'];
  return `// Le joueur et l'objet du jeu ${player || thing ? '(tes sprites)' : '(formes simples)'}
const int JOUEUR_L = ${player?.w ?? v[0]}, JOUEUR_H = ${player?.h ?? v[1]};
const int OBJET_L = ${thing?.w ?? v[3]}, OBJET_H = ${thing?.h ?? v[4]};
const bool OBJET_DESSIN = ${thing ? 'true' : 'false'};  // vrai : l'objet a toujours la taille de ton sprite
void jeuJoueur(int x, int y) { ${player?.code ?? (small ? half(v[2]) : v[2])} }
void jeuObjet(int x, int y, int l, int h) { ${thing?.code ?? (small ? half(v[5]) : v[5])} }`;
}

const SIGN = '(bool (*b1)(), bool (*b2)(), uint8_t vitesse, int (*pos)())';
const glyphs = (list: string[][]) => list.map((g) => '  ' + g.map((r) => '0b' + r.replace(/\./g, '0').replace(/#/g, '1')).join(', ')).join(',\n');
const HALF = { top: ['#####', '#####', '#####', '.....', '.....', '.....', '.....', '.....'], low: ['.....', '.....', '.....', '.....', '.....', '#####', '#####', '#####'] };
const either = (a: string[], b: string[]) => a.map((r, i) => [...r].map((c, k) => (c === '#' || b[i][k] === '#' ? '#' : '.')).join(''));

/** A game on the text screen. Half cells give twice as many lines to the snake and to the bricks. */
function gameLcd(id: string, rows: number): string {
  const name = GAME_FN[id], C = rows === 4 ? 20 : 16;
  const best = { course: 0, attrape: 1, serpent: 2, casse: 3 }[id];
  const forms = (list: string[][]) => `const uint8_t JEU_FORMES[] PROGMEM = {\n${glyphs(list)}\n};`;
  const start = `jeuDebut("${TITLES[id]}", ${best}, b1);`;
  const load = (n: number) => `jeuFormes(JEU_FORMES, ${n});`;
  const buttons = (body: string) => `      for (int k = 0; k < 8; k++) {  // lit les boutons pendant l'attente
        bool n1 = b1(), n2 = b2();
${body}
        av1 = n1; av2 = n2;
        delay(max(2, attente / 8));
      }`;
  if (id === 'course')
    return `// Course d'obstacles sur l'écran LCD : saute par-dessus les cactus
${forms([['.##..', '.##.#', '.###.', '###..', '.##..', '.##..', '#..#.', '#...#'], ['.##..', '#####', '.##..', '.##..', '.###.', '#...#', '.....', '.....'], ['..#..', '#.#..', '#.#.#', '###.#', '..###', '..#..', '..#..', '..#..']])}
void ${name}${SIGN} {
  const uint8_t C = ${C}, BAS = ${rows};
  ${load(3)}
  ${start}
  while (true) {
    uint8_t cactus[C] = {0};
    int saut = 0, libre = 6, attente = 330 - vitesse * 20;  // saut : pas qu'il reste en l'air
    unsigned long score = 0;
    bool av1 = true;
    while (true) {
      for (int k = 0; k < 8; k++) {
        bool n1 = b1() || (pos && pos() > 70);
        if (n1 && !av1 && !saut) { saut = 4; jeuBip(880, 25); }
        av1 = n1;
        delay(max(2, attente / 8));
      }
      if (saut) saut--;
      if (cactus[2]) { score++; jeuBip(1320, 15); if (attente > 90 && score % 5 == 0) attente -= 25; }
      for (uint8_t i = 0; i < C - 1; i++) cactus[i] = cactus[i + 1];
      if (libre) libre--;
      cactus[C - 1] = !libre && random(3) == 0;
      if (cactus[C - 1]) libre = 6;
      for (uint8_t i = 0; i < C; i++) lcdCase(i == 2 && !saut ? 0 : cactus[i] ? 2 : ' ', lcdAdresse(i + 1, BAS));
      lcdCase(saut ? 1 : ' ', lcdAdresse(3, BAS - 1));
      jeuTexte(String(score), C - 3, 1);
      if (cactus[2] && !saut) break;  // touché
    }
    jeuFin(score, 0, b1);
  }
}`;
  if (id === 'attrape')
    return `// Attrape les pommes sur l'écran LCD : elles arrivent par la droite, le panier monte et descend
${forms([['#####', '#...#', '....#', '....#', '....#', '....#', '#...#', '#####'], ['...#.', '..#..', '.###.', '#####', '#####', '#####', '.###.', '.....']])}
void ${name}${SIGN} {
  const uint8_t C = ${C}, L = ${rows};
  ${load(2)}
  ${start}
  while (true) {
    int y = 0, px = C, py = random(L), vies = 3, attente = 260 - vitesse * 16;
    unsigned long score = 0;
    bool av1 = true, av2 = true;
    while (vies > 0) {
${buttons(`        if (pos) y = min(L - 1, pos() * L / 100);
        else if (n1 && !av1 && y > 0) y--;
        else if (n2 && !av2 && y < L - 1) y++;
        for (uint8_t l = 0; l < L; l++) lcdCase(l == y ? 0 : ' ', lcdAdresse(1, l + 1));`)}
      if (px > 1) lcdCase(' ', lcdAdresse(px, py + 1));
      px--;
      if (px <= 1) {
        if (py == y) { score++; jeuBip(1046, 40); if (attente > 50) attente -= 8; }
        else { vies--; jeuBip(196, 200); }
        px = C - 4; py = random(L);
      }
      lcdCase(1, lcdAdresse(px, py + 1));
      jeuTexte(String(score), C - 2, 1);
      for (int v = 0; v < 3; v++) lcdCase(v < vies ? '*' : ' ', lcdAdresse(C - 2 + v, 2));
    }
    jeuFin(score, 1, b1);
  }
}`;
  if (id === 'serpent') {
    const seedTop = ['.....', '.###.', '.###.', '.....', '.....', '.....', '.....', '.....'], seedLow = ['.....', '.....', '.....', '.....', '.....', '.###.', '.###.', '.....'];
    const bodyTop = ['#####', '#####', '#####', '#####', '.....', '.....', '.....', '.....'], bodyLow = ['.....', '.....', '.....', '.....', '#####', '#####', '#####', '#####'];
    return `// Serpent sur l'écran LCD : chaque case compte pour deux lignes ; il ressort de l'autre côté de l'écran
${forms([bodyTop, bodyLow, seedTop, seedLow, either(bodyTop, seedLow), either(bodyLow, seedTop)])}
void ${name}${SIGN} {
  const uint8_t L = ${C}, H = ${rows * 2}, MAXI = ${rows === 4 ? 100 : 50};
  static uint8_t sx[MAXI], sy[MAXI];
  ${load(6)}
  ${start}
  while (true) {
    int n = 3, dir = 0, fx = 10, fy = 1, attente = 420 - vitesse * 25;   // dir : 0 droite, 1 bas, 2 gauche, 3 haut
    bool av1 = true, av2 = true;
    for (int i = 0; i < n; i++) { sx[i] = 4 - i; sy[i] = 2; }
    unsigned long score = 0;
    while (true) {
      for (uint8_t l = 0; l < H / 2; l++)
        for (uint8_t c = 0; c < L; c++) {
          bool haut = false, bas = false;
          for (int i = 0; i < n; i++) if (sx[i] == c && sy[i] / 2 == l) { if (sy[i] % 2) bas = true; else haut = true; }
          bool pomme = fx == c && fy / 2 == l;
          uint8_t dessin = haut && bas ? 0xFF : pomme && fy % 2 ? (haut ? 4 : 3) : pomme ? (bas ? 5 : 2) : haut ? 0 : bas ? 1 : ' ';
          lcdCase(dessin, lcdAdresse(c + 1, l + 1));
        }
${buttons(`        if (n1 && !av1) dir = (dir + 3) % 4;
        if (n2 && !av2) dir = (dir + 1) % 4;`)}
      int nx = (sx[0] + (dir == 0) - (dir == 2) + L) % L, ny = (sy[0] + (dir == 1) - (dir == 3) + H) % H;
      bool perdu = false;
      for (int i = 0; i < n - 1; i++) if (sx[i] == nx && sy[i] == ny) perdu = true;
      if (perdu) break;
      if (nx == fx && ny == fy) {
        if (n < MAXI - 1) n++;
        score++;
        jeuBip(1175, 40);
        if (attente > 120) attente -= 8;
        bool pris;
        do {  // la pomme suivante, jamais sur le serpent
          fx = random(L); fy = random(H); pris = fx == nx && fy == ny;
          for (int i = 0; i < n - 1; i++) if (sx[i] == fx && sy[i] == fy) pris = true;
        } while (pris);
      }
      for (int i = n - 1; i > 0; i--) { sx[i] = sx[i - 1]; sy[i] = sy[i - 1]; }
      sx[0] = nx; sy[0] = ny;
    }
    jeuFin(score, 2, b1);
  }
}`;
  }
  const padTop = ['##...', '##...', '##...', '##...', '.....', '.....', '.....', '.....'], padLow = ['.....', '.....', '.....', '.....', '##...', '##...', '##...', '##...'];
  return `// Casse-briques sur l'écran LCD : la raquette est à gauche, les briques à droite
${forms([padTop, padLow, ['##...', '##...', '##...', '##...', '##...', '##...', '##...', '##...'], ['.###.', '.###.', '.###.', '.....', '.....', '.....', '.....', '.....'], ['.....', '.....', '.....', '.....', '.###.', '.###.', '.###.', '.....'], ['.####', '.####', '.####', '.####', '.####', '.####', '.####', '.####']])}
void ${name}${SIGN} {
  const uint8_t C = ${C}, L = ${rows}, B = 3;  // B : colonnes de briques
  bool brique[B][L];
  ${load(6)}
  ${start}
  while (true) {
    memset(brique, 1, sizeof(brique));
    int bx = 6, by = 1, dx = 1, dy = 1, py = 0, vies = 3, reste = B * L, attente = 240 - vitesse * 14;  // by et py : en demi-lignes
    unsigned long score = 0;
    bool av1 = true, av2 = true;
    while (vies > 0) {
${buttons(`        if (pos) py = pos() * (L * 2 - 1) / 101;
        else if (n1 && !av1 && py > 0) py--;
        else if (n2 && !av2 && py < L * 2 - 2) py++;
        for (uint8_t l = 0; l < L; l++) {
          bool haut = py == l * 2 || py + 1 == l * 2, bas = py == l * 2 + 1 || py + 1 == l * 2 + 1;
          lcdCase(haut && bas ? 2 : haut ? 0 : bas ? 1 : ' ', lcdAdresse(1, l + 1));
        }`)}
      if (bx >= 1 && bx < C) lcdCase(' ', lcdAdresse(bx + 1, by / 2 + 1));
      if (by + dy < 0 || by + dy >= L * 2) { dy = -dy; jeuBip(660, 10); }
      by += dy; bx += dx;
      if (bx >= C) { bx = C - 2; dx = -1; jeuBip(660, 10); }
      int c = bx - (C - B);
      if (c >= 0 && c < B && brique[c][by / 2]) {
        brique[c][by / 2] = false; reste--; score++; jeuBip(1568, 20);
        lcdCase(' ', lcdAdresse(bx + 1, by / 2 + 1));
        dx = -dx; bx += dx;
        if (reste == 0) { memset(brique, 1, sizeof(brique)); reste = B * L; bx = 4; if (attente > 70) attente -= 30; }
      } else if (bx <= 0) {
        if (by == py || by == py + 1) { dx = 1; bx = 1; dy = random(3) - 1; jeuBip(523, 20); }
        else { vies--; jeuBip(196, 250); bx = 6; by = random(L * 2); dx = 1; delay(400); }
      }
      for (uint8_t k = 0; k < B; k++) for (uint8_t l = 0; l < L; l++) if (brique[k][l]) lcdCase(5, lcdAdresse(C - B + k + 1, l + 1)); else if (bx != C - B + k || by / 2 != l) lcdCase(' ', lcdAdresse(C - B + k + 1, l + 1));
      lcdCase(by % 2 ? 4 : 3, lcdAdresse(bx + 1, by / 2 + 1));
    }
    jeuFin(score, 3, b1);
  }
}`;
}

/** A game on the colour screen, 240 × 320 standing up. */
function gameTft(id: string): string {
  const name = GAME_FN[id];
  if (id === 'course')
    return `// Course d'obstacles sur l'écran couleur : saute par-dessus les cactus
void ${name}${SIGN} {
  const int SOL = 230;
  jeuDebut("COURSE", 0, b1);
  while (true) {
    int y = 0, vy = 0, avantY = 0, ox = 240, ow = 14, oh = 26, pas = 5;
    unsigned long score = 0;
    tftRempli(0, SOL, 240, 4, 0xC618);
    jeuScore(0, 0);
    jeuJoueur(24, SOL - JOUEUR_H);
    while (true) {
      if ((b1() || (pos && pos() > 70)) && y == 0) { vy = 15; jeuBip(880, 25); }
      y += vy; vy -= 2;
      if (y <= 0) { y = 0; vy = 0; }
      int avantX = ox;
      ox -= pas;
      jeuEfface(avantX, SOL - oh, ox, SOL - oh, ow, oh);
      if (ox < -ow) {
        ox = 240 + random(0, 90);
        if (OBJET_DESSIN) { oh = OBJET_H; ow = OBJET_L; } else { oh = random(16, 34); ow = random(10, 20); }
        score++;
        jeuBip(1320, 15);
        if (score % 5 == 0 && pas < 12) pas++;
        jeuScore(score, 0);
      }
      if (OBJET_DESSIN) jeuObjet(ox, SOL - oh, ow, oh);
      else jeuObjet(ox, SOL - oh, min(ow, pas), oh);           // seulement le bord qui avance
      if (y != avantY) {
        jeuEfface(24, SOL - JOUEUR_H - avantY, 24, SOL - JOUEUR_H - y, JOUEUR_L, JOUEUR_H);
        jeuJoueur(24, SOL - JOUEUR_H - y);
        avantY = y;
      }
      if (ox < 24 + JOUEUR_L - 2 && ox + ow > 26 && y < oh - 2) break;  // touché
      delay(max(5, 45 - vitesse * 4));
    }
    jeuFin(score, 0, b1);
  }
}`;
  if (id === 'attrape')
    return `// Attrape les pommes sur l'écran couleur : le panier rattrape ce qui tombe
void ${name}${SIGN} {
  const int BAS = 300;
  jeuDebut("POMMES", 1, b1);
  while (true) {
    int px = 96, fx = random(4, 236 - OBJET_L), fy = 22, vies = 3;
    float chute = 3;
    unsigned long score = 0;
    jeuScore(0, vies);
    jeuJoueur(px, BAS);
    while (vies > 0) {
      int avant = px;
      if (pos) px = constrain(pos() * (240L - JOUEUR_L) / 100, 0, 240 - JOUEUR_L);  // potentiomètre ou inclinaison
      else {
        if (b1()) px = max(0, px - 9);
        if (b2()) px = min(240 - JOUEUR_L, px + 9);
      }
      if (px != avant) { jeuEfface(avant, BAS, px, BAS, JOUEUR_L, JOUEUR_H); jeuJoueur(px, BAS); }
      int f0 = fy, x0 = fx;
      fy += (int)chute;
      if (fy >= BAS - OBJET_H) {
        tftRempli(x0, f0, OBJET_L, OBJET_H, 0x0000);
        if (fx + OBJET_L >= px && fx <= px + JOUEUR_L) { score++; jeuBip(1046, 40); chute += 0.4; }
        else { vies--; jeuBip(196, 200); }
        fx = random(4, 236 - OBJET_L); fy = 22;
        jeuScore(score, vies);
      } else jeuEfface(x0, f0, fx, fy, OBJET_L, OBJET_H);
      jeuObjet(fx, fy, OBJET_L, OBJET_H);                       // la pomme
      delay(max(5, 45 - vitesse * 4));
    }
    jeuFin(score, 1, b1);
  }
}`;
  if (id === 'serpent')
    return `// Serpent sur l'écran couleur : mange les points, grandis, évite les murs et ta queue
void ${name}${SIGN} {
  const uint8_t L = 19, H = 24, T = 12, X0 = 6, Y0 = 26;  // T : taille d'une case
  static uint8_t sx[120], sy[120];
  jeuDebut("SERPENT", 2, b1);
  while (true) {
    int n = 3, dir = 0, fx = random(2, L - 2), fy = random(2, H - 2);   // dir : 0 droite, 1 bas, 2 gauche, 3 haut
    bool av1 = true, av2 = true;
    unsigned long score = 0;
    tftRect(X0 - 2, Y0 - 2, L * T + 4, H * T + 4, 0xC618, false);
    for (int i = 0; i < n; i++) { sx[i] = 8 - i; sy[i] = H / 2; tftRempli(X0 + sx[i] * T, Y0 + sy[i] * T, T - 1, T - 1, 0x07E0); }
    jeuScore(0, 0);
    while (true) {
      tftRempli(X0 + fx * T + 2, Y0 + fy * T + 2, T - 5, T - 5, 0xF800);
      for (int k = 0; k < 8; k++) {                             // lit les boutons pendant l'attente
        bool n1 = b1(), n2 = b2();
        if (n1 && !av1) dir = (dir + 3) % 4;
        if (n2 && !av2) dir = (dir + 1) % 4;
        av1 = n1; av2 = n2;
        delay(max(4, (260 - vitesse * 20) / 8));
      }
      int nx = sx[0] + (dir == 0) - (dir == 2), ny = sy[0] + (dir == 1) - (dir == 3);
      bool perdu = nx < 0 || ny < 0 || nx >= L || ny >= H;
      for (int i = 0; i < n - 1 && !perdu; i++) if (sx[i] == nx && sy[i] == ny) perdu = true;
      if (perdu) break;
      int qx = sx[n - 1], qy = sy[n - 1];
      bool mange = nx == fx && ny == fy;
      if (mange && n < 119) { sx[n] = qx; sy[n] = qy; n++; }
      else tftRempli(X0 + qx * T, Y0 + qy * T, T - 1, T - 1, 0x0000);  // la queue avance
      for (int i = n - 1; i > 0; i--) { sx[i] = sx[i - 1]; sy[i] = sy[i - 1]; }
      sx[0] = nx; sy[0] = ny;
      tftRempli(X0 + sx[1] * T, Y0 + sy[1] * T, T - 1, T - 1, 0x07E0);
      tftRempli(X0 + nx * T, Y0 + ny * T, T - 1, T - 1, 0xFFE0);       // la tête
      if (mange) {
        score++;
        jeuBip(1175, 40);
        jeuScore(score, 0);
        bool pris;
        do {
          fx = random(1, L - 1); fy = random(1, H - 1); pris = false;
          for (int i = 0; i < n; i++) if (sx[i] == fx && sy[i] == fy) pris = true;
        } while (pris);
      }
    }
    jeuFin(score, 2, b1);
  }
}`;
  return `// Casse-briques sur l'écran couleur : renvoie la balle et casse toutes les briques
void ${name}${SIGN} {
  const uint8_t C = 6, R = 5;
  const uint16_t TEINTE[R] = {0xF800, 0xFD20, 0xFFE0, 0x07E0, 0x07FF};
  bool brique[R][C];
  jeuDebut("BRIQUES", 3, b1);
  while (true) {
    float bx = 116, by = 200, dx = 3, dy = -4;
    int px = 92, vies = 3, reste = 0;
    unsigned long score = 0;
    jeuScore(0, vies);
    tftRempli(px, 304, 56, 8, 0xFFFF);
    while (vies > 0) {
      if (reste == 0) {
        for (int r = 0; r < R; r++) for (int c = 0; c < C; c++) { brique[r][c] = true; tftRempli(c * 40 + 1, 40 + r * 16, 38, 13, TEINTE[r]); }
        reste = R * C;
        if (score) { dy = -1.15 * fabs(dy); tftRempli((int)bx, (int)by, 8, 8, 0x0000); bx = px + 24; by = 280; }
      }
      int avant = px;
      if (pos) px = constrain(pos() * 184L / 100, 0, 184);
      else {
        if (b1()) px = max(0, px - 9);
        if (b2()) px = min(184, px + 9);
      }
      if (px != avant) { jeuEfface(avant, 304, px, 304, 56, 8); tftRempli(px, 304, 56, 8, 0xFFFF); }
      int x0 = bx, y0 = by;
      bx += dx; by += dy;
      if (bx <= 0 || bx >= 232) { dx = -dx; bx = constrain(bx, 0, 232); jeuBip(660, 10); }
      if (by <= 22) { dy = fabs(dy); by = 22; jeuBip(660, 10); }
      if (dy > 0 && by >= 296 && by < 306 && bx + 8 >= px && bx <= px + 56) { dy = -dy; by = 295; dx = (bx + 4 - (px + 28)) / 6.0; jeuBip(523, 20); }
      int c = ((int)bx + 4) / 40, r = ((int)by + 4 - 40) / 16;
      if (by + 4 >= 40 && r < R && brique[r][c]) {
        brique[r][c] = false; reste--; score++; dy = -dy; jeuBip(1568, 20);
        tftRempli(c * 40 + 1, 40 + r * 16, 38, 13, 0x0000);
        jeuScore(score, vies);
      }
      jeuEfface(x0, y0, (int)bx, (int)by, 8, 8);
      if (by > 312) {
        vies--; jeuBip(196, 250);
        tftRempli((int)bx, (int)by, 8, 8, 0x0000);
        bx = px + 24; by = 280; dx = 3; dy = -fabs(dy);
        jeuScore(score, vies);
        delay(400);
      }
      tftRempli((int)bx, (int)by, 8, 8, 0xFFFF);
      for (int r2 = 0; r2 < R; r2++) for (int c2 = 0; c2 < C; c2++)  // une brique frôlée par la balle est réparée
        if (brique[r2][c2] && bx < c2 * 40 + 47 && bx + 16 > c2 * 40 && by < 61 + r2 * 16 && by + 16 > 40 + r2 * 16 && (abs(x0 - (c2 * 40 + 20)) < 30)) tftRempli(c2 * 40 + 1, 40 + r2 * 16, 38, 13, TEINTE[r2]);
      delay(max(4, 36 - vitesse * 3));
    }
    jeuFin(score, 3, b1);
  }
}`;
}
export const gameFor = (id: string, kind: 'lcd' | 'tft', rows: number, small = false) => (kind === 'lcd' ? gameLcd(id, rows) : small ? half(gameTft(id)) : gameTft(id));
