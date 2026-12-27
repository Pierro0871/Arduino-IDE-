// Code généré par Arduino IDE ++
 
float temperature = 0;
 
// Capteur DHT22 : on le lit au plus toutes les 2 secondes (il ne va pas plus vite)
float dhtTemperature = 0, dhtHumidite = 0;
unsigned long dhtDerniereLecture = 0;
void dhtLire(uint8_t broche) {
  if (dhtDerniereLecture && millis() - dhtDerniereLecture < 2000) return;
  dhtDerniereLecture = millis() | 1;
  uint8_t d[5] = {0, 0, 0, 0, 0};
  digitalWrite(broche, HIGH);
  pinMode(broche, OUTPUT);
  digitalWrite(broche, LOW);   // signal de départ : 0 V pendant 2 ms
  delay(2);
  digitalWrite(broche, HIGH);
  delayMicroseconds(30);
  pinMode(broche, INPUT_PULLUP);
  if (pulseIn(broche, HIGH, 300) == 0) return;  // le capteur ne répond pas
  for (uint8_t i = 0; i < 40; i++) {
    unsigned long t = pulseIn(broche, HIGH, 200);  // 26 µs = 0, 70 µs = 1
    if (t == 0) return;
    d[i / 8] = (d[i / 8] << 1) | (t > 45 ? 1 : 0);
  }
  if (((d[0] + d[1] + d[2] + d[3]) & 0xFF) != d[4]) return;  // erreur de transmission
  dhtHumidite = ((d[0] << 8) | d[1]) / 10.0;
  dhtTemperature = (((d[2] & 0x7F) << 8) | d[3]) / 10.0 * ((d[2] & 0x80) ? -1 : 1);
}
float dhtValeur(uint8_t broche, bool temperature) {
  dhtLire(broche);
  return temperature ? dhtTemperature : dhtHumidite;
}
 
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
 
// Moteur à courant continu avec un pont L298N : vitesse de -100 à 100 %
void moteurVitesse(uint8_t ena, uint8_t in1, uint8_t in2, float vitesse) {
  vitesse = constrain(vitesse, -100, 100);
  digitalWrite(in1, vitesse > 0 ? HIGH : LOW);
  digitalWrite(in2, vitesse < 0 ? HIGH : LOW);
  analogWrite(ena, fabs(vitesse) * 255 / 100);
}
 
void setup() {
  lcdInit();
  pinMode(11, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
}
 
void loop() {
  temperature = dhtValeur(7, true);
  lcdEcrire(texte(texte("Temp : ") + texte(temperature) + texte(" °C  ")), 1, 1);
  lcdEcrire(texte(texte("Humidité : ") + texte(dhtValeur(7, false)) + texte(" %  ")), 1, 2);
  moteurVitesse(11, 6, 5, (constrain((temperature - 20) * 10, 0, 100)));
  delay(500);
}
 