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
 
// Horloge DS1307 (I2C, adresse 0x68) : les nombres sont rangés en BCD (2 chiffres par octet)
#include <Wire.h>
uint8_t horlogeRegistres[7];
unsigned long horlogeLue = 0;
void horlogeLire() {
  if (horlogeLue && millis() - horlogeLue < 200) return;
  horlogeLue = millis() | 1;
  Wire.beginTransmission(0x68);
  Wire.write(0);
  Wire.endTransmission();
  Wire.requestFrom(0x68, 7);
  for (uint8_t i = 0; i < 7; i++) horlogeRegistres[i] = Wire.available() ? Wire.read() : 0;
}
int horlogeValeur(uint8_t i) {
  horlogeLire();
  uint8_t v = horlogeRegistres[i] & (i == 0 ? 0x7F : i == 2 ? 0x3F : 0xFF);
  int n = (v >> 4) * 10 + (v & 0x0F);
  return i == 6 ? 2000 + n : n;
}
String deuxChiffres(int n) { return n < 10 ? "0" + String(n) : String(n); }
String horlogeTexte() {
  return deuxChiffres(horlogeValeur(2)) + ":" + deuxChiffres(horlogeValeur(1)) + ":" + deuxChiffres(horlogeValeur(0));
}
uint8_t versBCD(int n) { return ((n / 10) << 4) | (n % 10); }
void horlogeRegler(int h, int m, int s) {
  Wire.beginTransmission(0x68);
  Wire.write(0);
  Wire.write(versBCD(constrain(s, 0, 59)));
  Wire.write(versBCD(constrain(m, 0, 59)));
  Wire.write(versBCD(constrain(h, 0, 23)));
  Wire.endTransmission();
  horlogeLue = 0;
}
 
void setup() {
  lcdInit();
  Wire.begin();
  lcdEcrire(texte("Il est :"), 1, 1);
}
 
void loop() {
  lcdEcrire(texte(horlogeTexte()), 1, 2);
  delay(250);
}
 