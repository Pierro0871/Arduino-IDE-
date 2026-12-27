// Code généré par Arduino IDE ++
 
// Servomoteurs : impulsion de 0,5 à 2,4 ms toutes les 20 ms (Timer 1)
const uint8_t SERVO_MAX = 6;
volatile uint8_t servoBroches[SERVO_MAX];
volatile uint16_t servoDurees[SERVO_MAX];
volatile uint8_t servoNombre = 0;
volatile int8_t servoActuel = -1;
 
ISR(TIMER1_COMPA_vect) {
  if (servoActuel < 0) TCNT1 = 0;
  else digitalWrite(servoBroches[servoActuel], LOW);
  servoActuel++;
  if (servoActuel < servoNombre) {
    OCR1A = TCNT1 + servoDurees[servoActuel];
    digitalWrite(servoBroches[servoActuel], HIGH);
  } else {
    OCR1A = TCNT1 + 100 < 40000 ? 40000 : TCNT1 + 100;
    servoActuel = -1;
  }
}
 
int servoIndex(uint8_t broche) {
  for (uint8_t i = 0; i < servoNombre; i++) if (servoBroches[i] == broche) return i;
  return -1;
}
 
void servoAttach(uint8_t broche) {
  if (servoIndex(broche) >= 0 || servoNombre >= SERVO_MAX) return;
  pinMode(broche, OUTPUT);
  noInterrupts();
  servoBroches[servoNombre] = broche;
  servoDurees[servoNombre] = 3000;
  servoNombre++;
  if (servoNombre == 1) {
    TCCR1A = 0;
    TCCR1B = _BV(CS11);  // 16 MHz / 8 : 0,5 µs par tic
    TCNT1 = 0;
    OCR1A = 100;
    TIFR1 |= _BV(OCF1A);
    TIMSK1 |= _BV(OCIE1A);
  }
  interrupts();
}
 
void servoWrite(uint8_t broche, float angle) {
  int i = servoIndex(broche);
  if (i < 0) return;
  angle = constrain(angle, 0, 180);
  uint16_t ticks = (544 + angle * (2400 - 544) / 180) * 2;
  noInterrupts();
  servoDurees[i] = ticks;
  interrupts();
}
 
void evenements();
 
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
 
// Lecteur RFID RC522 : SDA sur la broche 7, RST sur 6 (SCK, MOSI, MISO : broches SPI). Alimentation 3,3 V !
#include <SPI.h>
const int RFID_SS = 7, RFID_RST = 6;
String rfidNumero = "";
void rfidEcrire(byte reg, byte v) {
  digitalWrite(RFID_SS, LOW); SPI.transfer((reg << 1) & 0x7E); SPI.transfer(v); digitalWrite(RFID_SS, HIGH);
}
byte rfidLire(byte reg) {
  digitalWrite(RFID_SS, LOW); SPI.transfer(((reg << 1) & 0x7E) | 0x80); byte v = SPI.transfer(0); digitalWrite(RFID_SS, HIGH);
  return v;
}
void rfidDemarrer() {
  pinMode(RFID_SS, OUTPUT); digitalWrite(RFID_SS, HIGH);
  if (RFID_RST >= 0) { pinMode(RFID_RST, OUTPUT); digitalWrite(RFID_RST, HIGH); }
  SPI.begin();
  delay(50);
  rfidEcrire(0x01, 0x0F);  // remise à zéro
  delay(50);
  rfidEcrire(0x2A, 0x8D); rfidEcrire(0x2B, 0x3E); rfidEcrire(0x2D, 30); rfidEcrire(0x2C, 0);  // minuterie : 25 ms
  rfidEcrire(0x15, 0x40); rfidEcrire(0x11, 0x3D);
  byte a = rfidLire(0x14);
  if ((a & 3) != 3) rfidEcrire(0x14, a | 3);  // antenne allumée
}
// Envoie des octets au badge, range la réponse ; donne le nombre d'octets reçus (-1 = pas de réponse)
int rfidEchange(const byte *envoi, byte n, byte bits, byte *rep) {
  rfidEcrire(0x01, 0x00); rfidEcrire(0x04, 0x7F); rfidEcrire(0x0A, 0x80);
  for (byte i = 0; i < n; i++) rfidEcrire(0x09, envoi[i]);
  rfidEcrire(0x0D, bits); rfidEcrire(0x01, 0x0C); rfidEcrire(0x0D, 0x80 | bits);
  int lus = -1;
  for (int k = 0; k < 150; k++) {
    byte irq = rfidLire(0x04);
    if (irq & 0x30) {
      if (!(rfidLire(0x06) & 0x13)) {
        lus = rfidLire(0x0A);
        for (int i = 0; i < lus && i < 10; i++) rep[i] = rfidLire(0x09);
      }
      break;
    }
    if (irq & 0x01) break;
    delayMicroseconds(200);
  }
  rfidEcrire(0x0D, 0);
  return lus;
}
// Vrai si un badge est sur le lecteur ; son numéro va dans rfidNumero (« A1 B2 C3 D4 »)
bool rfidBadge() {
  byte rep[10];
  for (byte essai = 0; essai < 2; essai++) {
    byte reveil = 0x52;  // « réveillez-vous » (même les badges déjà lus)
    if (rfidEchange(&reveil, 1, 7, rep) != 2) continue;
    byte anticollision[2] = {0x93, 0x20};
    if (rfidEchange(anticollision, 2, 0, rep) != 5) continue;
    if ((rep[0] ^ rep[1] ^ rep[2] ^ rep[3]) != rep[4]) continue;
    String n = "";
    for (byte i = 0; i < 4; i++) {
      if (i) n += ' ';
      if (rep[i] < 16) n += '0';
      n += String(rep[i], HEX);
    }
    n.toUpperCase();
    if (n != rfidNumero) { Serial.print(F("Badge : ")); Serial.println(n); }
    rfidNumero = n;
    return true;
  }
  return false;
}
bool rfidAvant = false;
bool rfidNouveau() {  // vrai une seule fois quand on pose un badge
  bool la = rfidBadge();
  bool nouveau = la && !rfidAvant;
  rfidAvant = la;
  return nouveau;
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
 
// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}
 
void setup() {
  servoAttach(3);
  lcdInit();
  ecrIcones();
  Serial.begin(9600);
  rfidDemarrer();
  pinMode(4, OUTPUT);
  pinMode(5, OUTPUT);
  servoWrite(3, 0);
  ecrAligne(texte("Pose ton badge"), 1, 1);
}
 
void loop() {
  evenements();
}
 
void evenements() {
  static bool enCours = false;  // un événement ne s'interrompt pas lui-même
  if (enCours) return;
  enCours = true;
  // quand un badge est posé sur le lecteur
  if (rfidNouveau()) {
    ecrAligne(texte(rfidNumero), 1, 1);
    if (rfidNumero.equalsIgnoreCase(texte("A1 B2 C3 D4"))) {
      ecrAligne(texte("Bienvenue !"), 2, 1);
      digitalWrite(4, HIGH);
      servoWrite(3, 90);
      tone(8, 1200, 150);
      attendre(150);
      attendre(3000);
      servoWrite(3, 0);
      digitalWrite(4, LOW);
    } else {
      ecrAligne(texte("Badge inconnu"), 2, 1);
      digitalWrite(5, HIGH);
      tone(8, 300, 600);
      attendre(600);
      attendre(1500);
      digitalWrite(5, LOW);
    }
    ecrAligne(texte("Pose ton badge"), 1, 1);
    ecrAligne(texte(""), 2, 1);
  }
  enCours = false;
}
 