/* Game creator: whole OLED games as C++ (start screen, score, best score kept in EEPROM, sounds), one block each. */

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
#if defined(ESP32)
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
#if defined(ESP32)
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
