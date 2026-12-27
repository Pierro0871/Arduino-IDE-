// Code généré par Arduino IDE ++
 
// Les écrans ne connaissent pas les accents : é → e, ° reste °
char sansAccent(uint8_t a, uint8_t b) {
  if (a == 0xC2 && b == 0xB0) return (char)0xDF;
  if (a != 0xC3) return '?';
  if (b >= 0xA0 && b <= 0xA5) return 'a';
  if (b == 0xA7) return 'c';
  if (b >= 0xA8 && b <= 0xAB) return 'e';
  if (b >= 0xAC && b <= 0xAF) return 'i';
  if (b >= 0xB2 && b <= 0xB6) return 'o';
  if (b >= 0xB9 && b <= 0xBC) return 'u';
  if (b >= 0x80 && b <= 0x85) return 'A';
  if (b == 0x87) return 'C';
  if (b >= 0x88 && b <= 0x8B) return 'E';
  return '?';
}
 
// Transforme un nombre en texte : 3 → "3", 2.5 → "2,5"
String texte(const String &s) { return s; }
String texte(const char *s) { return String(s); }
String texte(double x) {
  if (x == (long)x) return String((long)x);
  String s = String(x, 2);
  if (s.endsWith("0")) s.remove(s.length() - 1);
  s.replace('.', ',');
  return s;
}
 
#define OLED_TAMPON
// Écran OLED 128×64 I2C (SSD1306, adresse 0x3C ; adresses courantes : 0x3C ou 0x3D)
#define OLED_HAUTEUR 64
#define OLED_PAGES 8
#include <Wire.h>
const uint8_t OLED_ADRESSE = 0x3C;
const uint8_t POLICE[96][5] PROGMEM = {
  {0x00,0x00,0x00,0x00,0x00},
  {0x00,0x00,0x4f,0x00,0x00},
  {0x00,0x07,0x00,0x07,0x00},
  {0x14,0x7f,0x14,0x7f,0x14},
  {0x24,0x2a,0x7f,0x2a,0x12},
  {0x23,0x13,0x08,0x64,0x62},
  {0x36,0x49,0x55,0x22,0x50},
  {0x00,0x05,0x03,0x00,0x00},
  {0x00,0x1c,0x22,0x41,0x00},
  {0x00,0x41,0x22,0x1c,0x00},
  {0x14,0x08,0x3e,0x08,0x14},
  {0x08,0x08,0x3e,0x08,0x08},
  {0x00,0x50,0x30,0x00,0x00},
  {0x08,0x08,0x08,0x08,0x08},
  {0x00,0x60,0x60,0x00,0x00},
  {0x20,0x10,0x08,0x04,0x02},
  {0x3e,0x51,0x49,0x45,0x3e},
  {0x00,0x42,0x7f,0x40,0x00},
  {0x42,0x61,0x51,0x49,0x46},
  {0x21,0x41,0x45,0x4b,0x31},
  {0x18,0x14,0x12,0x7f,0x10},
  {0x27,0x45,0x45,0x45,0x39},
  {0x3c,0x4a,0x49,0x49,0x30},
  {0x03,0x01,0x71,0x09,0x07},
  {0x36,0x49,0x49,0x49,0x36},
  {0x06,0x49,0x49,0x29,0x1e},
  {0x00,0x36,0x36,0x00,0x00},
  {0x00,0x56,0x36,0x00,0x00},
  {0x08,0x14,0x22,0x41,0x00},
  {0x14,0x14,0x14,0x14,0x14},
  {0x00,0x41,0x22,0x14,0x08},
  {0x02,0x01,0x51,0x09,0x06},
  {0x32,0x49,0x79,0x41,0x3e},
  {0x7e,0x11,0x11,0x11,0x7e},
  {0x7f,0x49,0x49,0x49,0x36},
  {0x3e,0x41,0x41,0x41,0x22},
  {0x7f,0x41,0x41,0x22,0x1c},
  {0x7f,0x49,0x49,0x49,0x41},
  {0x7f,0x09,0x09,0x09,0x01},
  {0x3e,0x41,0x49,0x49,0x7a},
  {0x7f,0x08,0x08,0x08,0x7f},
  {0x00,0x41,0x7f,0x41,0x00},
  {0x20,0x40,0x41,0x3f,0x01},
  {0x7f,0x08,0x14,0x22,0x41},
  {0x7f,0x40,0x40,0x40,0x40},
  {0x7f,0x02,0x0c,0x02,0x7f},
  {0x7f,0x04,0x08,0x10,0x7f},
  {0x3e,0x41,0x41,0x41,0x3e},
  {0x7f,0x09,0x09,0x09,0x06},
  {0x3e,0x41,0x51,0x21,0x5e},
  {0x7f,0x09,0x19,0x29,0x46},
  {0x46,0x49,0x49,0x49,0x31},
  {0x01,0x01,0x7f,0x01,0x01},
  {0x3f,0x40,0x40,0x40,0x3f},
  {0x1f,0x20,0x40,0x20,0x1f},
  {0x3f,0x40,0x38,0x40,0x3f},
  {0x63,0x14,0x08,0x14,0x63},
  {0x07,0x08,0x70,0x08,0x07},
  {0x61,0x51,0x49,0x45,0x43},
  {0x7f,0x41,0x41,0x00,0x00},
  {0x15,0x16,0x7c,0x16,0x15},
  {0x00,0x41,0x41,0x7f,0x00},
  {0x04,0x02,0x01,0x02,0x04},
  {0x40,0x40,0x40,0x40,0x40},
  {0x00,0x01,0x02,0x04,0x00},
  {0x20,0x54,0x54,0x54,0x78},
  {0x7f,0x48,0x44,0x44,0x38},
  {0x38,0x44,0x44,0x44,0x20},
  {0x38,0x44,0x44,0x48,0x7f},
  {0x38,0x54,0x54,0x54,0x18},
  {0x08,0x7e,0x09,0x01,0x02},
  {0x0c,0x52,0x52,0x52,0x3e},
  {0x7f,0x08,0x04,0x04,0x78},
  {0x00,0x44,0x7d,0x40,0x00},
  {0x20,0x40,0x44,0x3d,0x00},
  {0x7f,0x10,0x28,0x44,0x00},
  {0x00,0x41,0x7f,0x40,0x00},
  {0x7c,0x04,0x18,0x04,0x78},
  {0x7c,0x08,0x04,0x04,0x78},
  {0x38,0x44,0x44,0x44,0x38},
  {0x7c,0x14,0x14,0x14,0x08},
  {0x08,0x14,0x14,0x18,0x7c},
  {0x7c,0x08,0x04,0x04,0x08},
  {0x48,0x54,0x54,0x54,0x20},
  {0x04,0x3f,0x44,0x40,0x20},
  {0x3c,0x40,0x40,0x20,0x7c},
  {0x1c,0x20,0x40,0x20,0x1c},
  {0x3c,0x40,0x38,0x40,0x3c},
  {0x44,0x28,0x10,0x28,0x44},
  {0x0c,0x50,0x50,0x50,0x3c},
  {0x44,0x64,0x54,0x4c,0x44},
  {0x00,0x08,0x36,0x41,0x00},
  {0x00,0x00,0x7f,0x00,0x00},
  {0x00,0x41,0x36,0x08,0x00},
  {0x08,0x08,0x2a,0x1c,0x08},
  {0x07,0x05,0x07,0x00,0x00}
};
 
void oledCmd(uint8_t c) {
  Wire.beginTransmission(OLED_ADRESSE);
  Wire.write(0x00);
  Wire.write(c);
  Wire.endTransmission();
}
 
void oledZone(uint8_t col1, uint8_t col2, uint8_t page1, uint8_t page2) {
  oledCmd(0x21); oledCmd(col1); oledCmd(col2 > 127 ? 127 : col2);
  oledCmd(0x22); oledCmd(page1); oledCmd(page2 > 7 ? 7 : page2);
}
 
#ifdef OLED_TAMPON
// L'image de l'écran en mémoire : on dessine dedans, puis on l'envoie d'un coup
uint8_t oledTampon[128 * OLED_PAGES];
bool oledCache = false;  // vrai : on dessine dans la mémoire sans montrer (pour les glissements)
// Montre l'image décalée de d colonnes (d > 0 : vers la droite), du noir ailleurs
void oledMontrerDecale(int d) {
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);
    for (int x = 0; x < 128; x += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) {
        int s = x + k - d;
        Wire.write(s >= 0 && s < 128 ? oledTampon[p * 128 + s] : 0);
      }
      Wire.endTransmission();
    }
  }
}
void oledSortie(int sens) { for (int d = 16; d <= 128; d += 16) oledMontrerDecale(-d * sens); }  // l'ancienne image s'en va
void oledEntree(int sens) { for (int d = 112; d >= 0; d -= 16) oledMontrerDecale(d * sens); }  // la nouvelle arrive
void oledMontrer() {
  if (oledCache) return;
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(oledTampon[i + k]);
      Wire.endTransmission();
    }
  }
}
void oledPixel(int x, int y, bool allume) {
  if (x < 0 || x > 127 || y < 0 || y >= OLED_HAUTEUR) return;
  uint8_t &o = oledTampon[(y >> 3) * 128 + x];
  if (allume) o |= 1 << (y & 7); else o &= ~(1 << (y & 7));
}
#endif
 
void oledEffacer() {
#ifdef OLED_TAMPON
  memset(oledTampon, 0, 128 * OLED_PAGES);
  oledMontrer();
#else
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(0);
      Wire.endTransmission();
    }
  }
#endif
}
 
void oledLuminosite(int pourcent) {
  oledCmd(0x81);
  oledCmd(constrain(pourcent, 0, 100) * 255L / 100);
}
 
void oledInit() {
  Wire.begin();
  Wire.setClock(400000);
  const uint8_t init[] = {0xAE, 0xD5, 0x80, 0xA8, OLED_HAUTEUR - 1, 0xD3, 0x00, 0x40, 0x8D, 0x14, 0x20, 0x00,
                          0xA1, 0xC8, 0xDA, OLED_HAUTEUR == 64 ? 0x12 : 0x02, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF};
  for (uint8_t i = 0; i < sizeof(init); i++) oledCmd(init[i]);
  oledEffacer();
}
 
// Une image = 128 × OLED_PAGES octets en mémoire flash (bandes de 8 pixels × 128 colonnes)
void oledImage(const uint8_t *image) {
#ifdef OLED_TAMPON
  memcpy_P(oledTampon, image, 128 * OLED_PAGES);
  oledMontrer();
#else
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(pgm_read_byte(image + i + k));
      Wire.endTransmission();
    }
  }
#endif
}
 
void oledCar(uint8_t c, uint8_t x, uint8_t page, uint8_t taille) {
  if (c == 0xDF) c = 127;
  if (c < 32 || c > 127) c = '?';
  for (uint8_t moitie = 0; moitie < taille; moitie++) {
#ifdef OLED_TAMPON
    if (page + moitie >= OLED_PAGES) return;
    uint8_t *o = oledTampon + (page + moitie) * 128 + x;
#else
    oledZone(x, x + 6 * taille - 1, page + moitie, page + moitie);
    Wire.beginTransmission(OLED_ADRESSE);
    Wire.write(0x40);
#endif
    for (uint8_t i = 0; i < 6; i++) {
      uint8_t b = i < 5 ? pgm_read_byte(&POLICE[c - 32][i]) : 0;
      if (taille != 1) {
        uint8_t n = moitie ? b >> 4 : b & 0x0F, w = 0;
        for (uint8_t k = 0; k < 4; k++) if (n & (1 << k)) w |= 3 << (2 * k);
        b = w;
      }
      for (uint8_t r = 0; r < taille; r++) {
#ifdef OLED_TAMPON
        if (x + i * taille + r < 128) o[i * taille + r] = b;
#else
        Wire.write(b);
#endif
      }
    }
#ifndef OLED_TAMPON
    Wire.endTransmission();
#endif
  }
}
 
void oledEcrire(String s, int colonne, int ligne, int taille) {
  int x = (colonne - 1) * 6 * taille;
  int page = (ligne - 1) * taille;
  if (x < 0 || page < 0 || page > 7) return;
  for (unsigned int i = 0; i < s.length() && x <= 128 - 6 * taille; i++, x += 6 * taille) {
    uint8_t c = s[i];
    if (c >= 0x80 && i + 1 < s.length()) c = sansAccent(c, s[++i]);
    oledCar(c, x, page, taille);
  }
#ifdef OLED_TAMPON
  oledMontrer();
#endif
}
 
// Dessin sur l'écran OLED : lignes, rectangles, cercles, texte au pixel près, barre, jauge, courbe
void oledLigne(int x0, int y0, int x1, int y1, bool allume) {
  int dx = abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  int dy = -abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  int err = dx + dy;
  while (true) {
    oledPixel(x0, y0, allume);
    if (x0 == x1 && y0 == y1) break;
    int e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
 
// mode : 0 = contour, 1 = plein, 2 = effacer la zone
void oledRectangle(int x, int y, int l, int h, uint8_t mode) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++) {
      bool bord = i == 0 || j == 0 || i == l - 1 || j == h - 1;
      if (mode == 2) oledPixel(x + i, y + j, false);
      else if (mode == 1 || bord) oledPixel(x + i, y + j, true);
    }
}
 
void oledCercle(int cx, int cy, int r, uint8_t mode) {
  if (r < 0) return;
  if (mode != 0) {
    for (int y = -r; y <= r; y++)
      for (int x = -r; x <= r; x++)
        if (x * x + y * y <= r * r + r) oledPixel(cx + x, cy + y, mode == 1);
    return;
  }
  int x = r, y = 0, e = 1 - r;
  while (x >= y) {
    oledPixel(cx + x, cy + y, true); oledPixel(cx - x, cy + y, true); oledPixel(cx + x, cy - y, true); oledPixel(cx - x, cy - y, true);
    oledPixel(cx + y, cy + x, true); oledPixel(cx - y, cy + x, true); oledPixel(cx + y, cy - x, true); oledPixel(cx - y, cy - x, true);
    y++;
    if (e < 0) e += 2 * y + 1;
    else { x--; e += 2 * (y - x) + 1; }
  }
}
 
void oledTexteXY(String s, int x, int y, uint8_t taille, bool gras) {
  if (taille < 1) taille = 1;
  for (unsigned int i = 0; i < s.length(); i++) {
    uint8_t c = s[i];
    if (c >= 0x80 && i + 1 < s.length()) c = sansAccent(c, s[++i]);
    if (c == 0xDF) c = 127;
    if (c < 32 || c > 127) c = '?';
    for (uint8_t col = 0; col < 5; col++) {
      uint8_t b = pgm_read_byte(&POLICE[c - 32][col]);
      for (uint8_t bit = 0; bit < 8; bit++)
        if (b & (1 << bit))
          for (uint8_t dx = 0; dx < taille + (gras ? 1 : 0); dx++)
            for (uint8_t dy = 0; dy < taille; dy++) oledPixel(x + col * taille + dx, y + bit * taille + dy, true);
    }
    x += 6 * taille + (gras ? 1 : 0);
  }
}
 
void oledBarre(float pourcent, int x, int y, int l, int h) {
  pourcent = constrain(pourcent, 0, 100);
  oledRectangle(x, y, l, h, 2);
  oledRectangle(x, y, l, h, 0);
  int plein = (int)((l - 4) * pourcent / 100.0 + 0.5);
  if (plein > 0 && h > 4) oledRectangle(x + 2, y + 2, plein, h - 4, 1);
}
 
void oledJauge(float v, float mini, float maxi, int cx, int cy, int r) {
  oledRectangle(cx - r - 1, cy - r - 1, 2 * r + 3, r + 2, 2);
  for (int a = 0; a <= 180; a += 2) {
    float t = a * PI / 180.0;
    oledPixel(cx + (int)round(r * cos(t)), cy - (int)round(r * sin(t)), true);
  }
  float k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0, 1) : 0;
  float t = PI - k * PI;
  oledLigne(cx, cy, cx + (int)round((r - 3) * cos(t)), cy - (int)round((r - 3) * sin(t)), true);
}
 
// shortcut: une seule courbe par programme (un seul historique), à revoir si on en veut plusieurs
uint8_t oledHistorique[128];
uint8_t oledNbPoints = 0;
void oledCourbe(float v, float mini, float maxi, int x, int y, int l, int h) {
  if (l > 128) l = 128;
  if (l < 4 || h < 4) return;
  if (oledNbPoints >= l - 2) { memmove(oledHistorique, oledHistorique + 1, l - 3); oledNbPoints = l - 3; }
  float k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0, 1) : 0;
  oledHistorique[oledNbPoints++] = (uint8_t)round(k * (h - 3));
  oledRectangle(x, y, l, h, 2);
  oledRectangle(x, y, l, h, 0);
  for (uint8_t j = 1; j < oledNbPoints; j++)
    oledLigne(x + j, y + h - 2 - oledHistorique[j - 1], x + j + 1, y + h - 2 - oledHistorique[j], true);
}
 
// Aides communes aux écrans : texte aligné, valeur, clignotement, pages
const uint8_t ECR_COL = 21;
const uint8_t ECR_LIG = 8;
void ecrEcrire(String s, int c, int l) { oledEcrire(s, c, l, 1); }
void ecrEffacer() { oledEffacer(); }
int ecrLong(const String &s) {  // nombre de lettres (un accent compte pour une)
  int n = 0;
  for (unsigned int i = 0; i < s.length(); i++) if (((uint8_t)s[i] & 0xC0) != 0x80) n++;
  return n;
}
void ecrLigneVide(int l) {
  String v = "";
  for (uint8_t i = 0; i < ECR_COL; i++) v += ' ';
  ecrEcrire(v, 1, l);
}
// mode : 0 à gauche, 1 au centre, 2 à droite
void ecrAligne(String s, int l, int mode) {  // la ligne entière est écrite d'un coup : pas de scintillement
  int n = min(ecrLong(s), (int)ECR_COL);
  int c = mode == 0 ? 0 : mode == 1 ? (ECR_COL - n) / 2 : ECR_COL - n;
  String ligne = "";
  for (int i = 0; i < c; i++) ligne += ' ';
  ligne += s;
  for (int i = c + n; i < ECR_COL; i++) ligne += ' ';
  ecrEcrire(ligne, 1, l);
}
void ecrValeur(String nom, double v, String unite, int l) {
  ecrAligne(nom + " : " + texte(v) + (unite.length() ? " " + unite : String("")), l, 0);
}
void ecrClignote(String s, int l, bool actif, int mode) {
  if (actif && (millis() / 400) % 2) ecrLigneVide(l);
  else ecrAligne(s, l, mode);
}
void ecrAccueil(String titre, String sous, int ms, int effet) {
  int l = max(1, ECR_LIG / 2);
  ecrEffacer();
  if (effet == 1) {  // lettre à lettre
    int c0 = (ECR_COL - ecrLong(titre)) / 2 + 1;
    for (unsigned int i = 1; i <= titre.length(); i++) {
      if (i < titre.length() && ((uint8_t)titre[i] & 0xC0) == 0x80) continue;
      ecrEcrire(titre.substring(0, i), c0, l);
      delay(90);
    }
  } else ecrAligne(titre, l, 1);
  if (ECR_LIG > 1) ecrAligne(sous, l + 1, 1);
  if (effet == 2) for (uint8_t k = 0; k < 3; k++) { delay(250); ecrEffacer(); delay(200); ecrAligne(titre, l, 1); if (ECR_LIG > 1) ecrAligne(sous, l + 1, 1); }
  delay(ms);
}
void ecrVeille(unsigned long secondes, bool activite) {
  static unsigned long dernier = 0;
  static bool dort = false;
  if (activite) {
    dernier = millis();
    if (dort) { dort = false; oledCmd(0xAF); }
  } else if (!dort && millis() - dernier > secondes * 1000UL) { dort = true; oledCmd(0xAE); }
}
const uint8_t ECR_ICONES[10][8] PROGMEM = {
  {0x04,0x0A,0x0A,0x0A,0x0E,0x1F,0x1F,0x0E},  // thermomètre
  {0x0E,0x1F,0x11,0x11,0x11,0x1F,0x1F,0x1F},  // pile
  {0x00,0x0E,0x11,0x04,0x0A,0x00,0x04,0x00},  // wifi
  {0x04,0x0E,0x0E,0x0E,0x1F,0x00,0x04,0x00},  // cloche
  {0x0E,0x11,0x11,0x1F,0x1B,0x1B,0x1F,0x00},  // cadenas
  {0x00,0x0A,0x1F,0x1F,0x0E,0x04,0x00,0x00},  // cœur
  {0x01,0x03,0x05,0x09,0x0B,0x1B,0x18,0x00},  // note
  {0x1F,0x11,0x0A,0x04,0x0A,0x11,0x1F,0x00},  // sablier
  {0x00,0x01,0x03,0x16,0x1C,0x08,0x00,0x00},  // coche
  {0x00,0x0A,0x0A,0x00,0x11,0x0E,0x00,0x00},  // sourire
};
void ecrIcone(int i, int c, int l) {
  for (uint8_t y = 0; y < 8; y++)
    for (uint8_t x = 0; x < 5; x++) oledPixel((c - 1) * 6 + x, (l - 1) * 8 + y, pgm_read_byte(&ECR_ICONES[i][y]) & (1 << (4 - x)));
  oledMontrer();
}
 
// Capteur de température à thermistance (NTC 10 kΩ, bêta 3950)
float temperatureC(int broche) {
  float v = analogRead(broche);
  if (v < 1) v = 1;
  if (v > 1022) v = 1022;
  return 1 / (log(1 / (1023.0 / v - 1)) / 3950 + 1.0 / 298.15) - 273.15;
}
 
// Graphique sur l'écran OLED : titre et valeur en haut, le dessin en dessous
uint8_t ecrBarresH[32];
uint8_t ecrBarresNb = 0;
void ecrGraphique(double v, double mini, double maxi, String titre, String unite, uint8_t style) {
  double k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0.0, 1.0) : 0;
  String val = texte(v) + (unite.length() ? " " + unite : String(""));
  oledRectangle(0, 0, 128, 64, 2);  // on efface l'image
  if (style == 4) {  // gros chiffres
    oledTexteXY(titre, (128 - ecrLong(titre) * 6) / 2, 2, 1, false);
    int t = ecrLong(val) * 18 <= 128 ? 3 : 2;
    oledTexteXY(val, (128 - ecrLong(val) * 6 * t) / 2, 64 / 2 - 4 * t + 5, t, false);
    oledMontrer();
    return;
  }
  oledTexteXY(titre, 0, 0, 1, false);
  oledTexteXY(val, 128 - ecrLong(val) * 6, 0, 1, false);
  if (style == 0) oledCourbe(v, mini, maxi, 0, 11, 128, 53);
  else if (style == 1) {  // 32 barres de 3 pixels, la plus récente à droite
    if (ecrBarresNb == 32) { memmove(ecrBarresH, ecrBarresH + 1, 31); ecrBarresNb = 31; }
    ecrBarresH[ecrBarresNb++] = (uint8_t)(k * 51 + 0.5);
    for (uint8_t i = 0; i < ecrBarresNb; i++) {
      int x = (32 - ecrBarresNb + i) * 4;
      oledRectangle(x, 63 - ecrBarresH[i], 3, ecrBarresH[i] + 1, 1);
    }
  } else if (style == 2) oledJauge(v, mini, maxi, 64, 62, 46);
  else {
    oledBarre(k * 100, 4, 29, 120, 16);
  }
  oledMontrer();
}
 
void setup() {
  oledInit();
}
 
void loop() {
  ecrGraphique(temperatureC(A0), 0, 40, texte("Temperature"), texte("C"), 0);
  delay(500);
}
 