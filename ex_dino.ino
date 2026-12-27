// Code généré par Arduino IDE ++
 
float obstacle = 0;
float saut = 0;
float score = 0;
 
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
 
// Écran LCD 16×2 I2C (module PCF8574, adresse 0x27 ; adresses courantes : 0x27 ou 0x3F)
#include <Wire.h>
const uint8_t LCD_ADRESSE = 0x27;
uint8_t lcdLumiere = 0x08;  // 0x08 : rétroéclairage allumé, 0 : éteint
const uint8_t LCD_COLONNES = 16;
const uint8_t LCD_LIGNES = 2;
 
void lcdNibble(uint8_t v) {
  Wire.beginTransmission(LCD_ADRESSE);
  Wire.write(v | 0x04 | lcdLumiere);  // E monte
  Wire.write(v | lcdLumiere);         // E retombe : l'écran lit la donnée
  Wire.endTransmission();
}
 
void lcdRetroeclairage(bool allume) {
  lcdLumiere = allume ? 0x08 : 0;
  Wire.beginTransmission(LCD_ADRESSE);
  Wire.write(lcdLumiere);
  Wire.endTransmission();
}
 
void lcdSend(uint8_t valeur, uint8_t mode) {
  lcdNibble((valeur & 0xF0) | mode);
  lcdNibble(((valeur << 4) & 0xF0) | mode);
  delayMicroseconds(40);
}
 
void lcdCmd(uint8_t c) {
  lcdSend(c, 0);
  if (c < 4) delay(2);
}
 
void lcdInit() {
  Wire.begin();
  delay(50);
  lcdNibble(0x30); delay(5);
  lcdNibble(0x30); delayMicroseconds(150);
  lcdNibble(0x30);
  lcdNibble(0x20);
  lcdCmd(0x28);  // 4 bits, 2 lignes
  lcdCmd(0x0C);  // affichage allumé, pas de curseur
  lcdCmd(0x06);  // écriture de gauche à droite
  lcdCmd(0x01);  // effacer
}
 
void lcdEffacer() {
  lcdCmd(0x01);
}
 
int lcdDecal = 0;  // décalage hors écran, pour les changements de page qui glissent
void lcdEcrire(String s, int colonne, int ligne) {
  const uint8_t debut[4] = {0x00, 0x40, 0x14, 0x54};
  ligne = constrain(ligne, 1, LCD_LIGNES);
  colonne = constrain(colonne, 1, LCD_COLONNES);
  lcdCmd(0x80 | (debut[ligne - 1] + colonne - 1 + lcdDecal));
  for (unsigned int i = 0; i < s.length() && colonne <= LCD_COLONNES; i++, colonne++) {
    uint8_t c = s[i];
    if (c >= 0x80 && i + 1 < s.length()) c = sansAccent(c, s[++i]);
    lcdSend(c, 1);
  }
}
 
// Aides communes aux écrans : texte aligné, valeur, clignotement, pages
const uint8_t ECR_COL = LCD_COLONNES;
const uint8_t ECR_LIG = 2;
void ecrEcrire(String s, int c, int l) { lcdEcrire(s, c, l); }
void ecrEffacer() { lcdEffacer(); }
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
    if (dort) { dort = false; lcdCmd(0x0C); }
  } else if (!dort && millis() - dernier > secondes * 1000UL) { dort = true; lcdCmd(0x08); }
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
const uint8_t ECR_UTILISES[] = {0, 9};  // les icônes prennent les caractères 7, 6, 5…
void ecrIcones() {
  for (uint8_t p = 0; p < 2; p++) {
    lcdCmd(0x40 | ((7 - p) << 3));
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&ECR_ICONES[ECR_UTILISES[p]][r]), 1);
  }
  lcdCmd(0x80);
}
void ecrIcone(int i, int c, int l) {
  uint8_t pos[4] = {0x00, 0x40, 0x14, 0x54}; lcdCmd(0x80 | (pos[constrain(l, 1, LCD_LIGNES) - 1] + constrain(c, 1, LCD_COLONNES) - 1 + lcdDecal));
  for (uint8_t p = 0; p < 2; p++) if (ECR_UTILISES[p] == i) lcdSend(7 - p, 1);
}
 
// Animations prêtes : 0 barre de chargement, 1 points, 2 roue, 3 va-et-vient, 4 compte à rebours, 5 texte clignotant
void ecrBarreLigne(int p, int l) {
  {  // des pavés pleins, et le dernier à moitié selon les cinquièmes de case
    String s = "";
    int cases = (long)p * ECR_COL * 5 / 100;
    for (int i = 0; i < ECR_COL; i++) s += (char)(cases >= (i + 1) * 5 ? 255 : (cases > i * 5 + 2 ? '=' : ' '));
    lcdEcrire("", 1, l);
    for (unsigned int i = 0; i < s.length(); i++) lcdSend(s[i], 1);
  }
}
void ecrAnimation(int type, String texte, unsigned long duree) {
  unsigned long debut = millis();
  int l = max(1, ECR_LIG / 2);
  ecrEffacer();
  if (type == 4) {  // 3, 2, 1, GO
    for (int n = 3; n >= 0; n--) {
      ecrAligne(n ? String(n) : texte, l, 1);
      delay(duree / 4);
    }
    return;
  }
  int k = 0;
  while (millis() - debut < duree) {
    int p = (millis() - debut) * 100 / duree;
    if (type == 0) {
      ecrAligne(texte + " " + String(p) + "%", l, 1);
      if (ECR_LIG > 1) ecrBarreLigne(p, l + 1);
      delay(60);
    } else if (type == 1) {
      String pts = "";
      for (int i = 0; i < k % 4; i++) pts += '.';
      while (pts.length() < 3) pts += ' ';
      ecrAligne(texte + pts, l, 1);
      delay(300);
    } else if (type == 2) {
      const char roue[4] = {'|', '/', '-', '*'};
      ecrAligne(texte + " " + String(roue[k % 4]), l, 1);
      delay(150);
    } else if (type == 3) {
      int largeur = ECR_COL - 3, pos = k % (2 * largeur);
      if (pos >= largeur) pos = 2 * largeur - pos;
      String s = "";
      for (int i = 0; i < ECR_COL; i++) s += (i >= pos && i < pos + 3) ? '#' : ' ';
      ecrAligne(texte, l, 1);
      if (ECR_LIG > 1) ecrEcrire(s, 1, l + 1);
      delay(70);
    } else {
      if (k % 2) ecrLigneVide(l); else ecrAligne(texte, l, 1);
      delay(400);
    }
    k++;
  }
  if (type == 0) {
    ecrAligne(texte + " 100%", l, 1);
    if (ECR_LIG > 1) ecrBarreLigne(100, l + 1);
  }
}
 
void setup() {
  lcdInit();
  ecrIcones();
  pinMode(2, INPUT_PULLUP);
  ecrAnimation(4, texte("GO !"), 2000);
  obstacle = 16;
}
 
void loop() {
  if ((digitalRead(2) == LOW) && saut == 0) {
    saut = 4;
  }
  ecrAligne(texte(texte("Score ") + texte(score)), 1, 2);
  ecrAligne(texte(""), 2, 0);
  ecrIcone(9, 2, 2 - (saut > 0 ? 1 : 0));
  ecrEcrire(texte("#"), obstacle, 2);
  if (obstacle == 2 && saut == 0) {
    ecrAccueil(texte("Perdu !"), texte(texte("Score : ") + texte(score)), 1500, 2);
    score = 0;
    obstacle = 16;
  }
  if (saut > 0) {
    saut = saut - 1;
  }
  obstacle = obstacle - 1;
  if (obstacle < 1) {
    obstacle = random(16, 22 + 1);
    score = score + 1;
  }
  delay(180);
}
 