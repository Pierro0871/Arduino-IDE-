/* « Dépanneur d'écran I2C »: the program sent to the real board, and what the user sees → what to do. */

/** Looks at the two wires, searches the bus, then shows a test picture on every screen it finds. */
export function screenTestCode(sda: string, scl: string): string {
  return `// Dépanneur d'écran : cherche les modules I2C et leur envoie une image de test
#include <Wire.h>
#define BROCHE_SDA ${sda}
#define BROCHE_SCL ${scl}
uint8_t adresses[12];
uint8_t nombre = 0;

// 2 : le module tire bien le fil vers le haut (il est branché et alimenté), 1 : rien au bout du fil, 0 : fil bloqué à la masse
uint8_t etatFil(uint8_t p) {
  digitalWrite(p, LOW);
  pinMode(p, OUTPUT);
  delayMicroseconds(20);
  pinMode(p, INPUT);
  delayMicroseconds(200);
  if (digitalRead(p)) return 2;
  pinMode(p, INPUT_PULLUP);
  delayMicroseconds(200);
  return digitalRead(p) ? 1 : 0;
}

// I2C fait à la main, pour essayer aussi avec les deux fils échangés
void haut(uint8_t p) { pinMode(p, INPUT_PULLUP); delayMicroseconds(8); }
void bas(uint8_t p) { digitalWrite(p, LOW); pinMode(p, OUTPUT); delayMicroseconds(8); }
bool repond(uint8_t donnee, uint8_t horloge, uint8_t adresse) {
  haut(donnee); haut(horloge);
  bas(donnee); bas(horloge);  // départ
  uint8_t v = adresse << 1;
  for (uint8_t i = 0; i < 8; i++, v <<= 1) {
    if (v & 0x80) haut(donnee); else bas(donnee);
    haut(horloge); bas(horloge);
  }
  haut(donnee); haut(horloge);
  bool oui = !digitalRead(donnee);
  bas(horloge); bas(donnee); haut(horloge); haut(donnee);  // fin
  return oui;
}

/* ---- Écran LCD ---- */
uint8_t ici;
void lcdQuartet(uint8_t v) {
  Wire.beginTransmission(ici);
  Wire.write(v | 0x0C);
  Wire.write(v | 0x08);
  Wire.endTransmission();
}
void lcdOctet(uint8_t v, uint8_t mode) {
  lcdQuartet((v & 0xF0) | mode);
  lcdQuartet((v << 4) | mode);
  delayMicroseconds(50);
}
void lcdTexte(uint8_t place, const char *s) {
  lcdOctet(0x80 | place, 0);
  while (*s) lcdOctet(*s++, 1);
}
void testLcd() {
  delay(50);
  lcdQuartet(0x30); delay(5);
  lcdQuartet(0x30); delay(1);
  lcdQuartet(0x30);
  lcdQuartet(0x20);
  lcdOctet(0x28, 0); lcdOctet(0x0C, 0); lcdOctet(0x06, 0); lcdOctet(0x01, 0);
  delay(3);
  char t[17] = "Adresse 0x00";
  t[10] = "0123456789ABCDEF"[ici >> 4];
  t[11] = "0123456789ABCDEF"[ici & 15];
  lcdTexte(0x00, t);
  lcdTexte(0x40, "Ligne 2 : OK");
  lcdTexte(0x14, "Ligne 3 : OK");
  lcdTexte(0x54, "Ligne 4 : OK");
}

/* ---- Écran OLED : trois réglages essayés l'un après l'autre, chacun avec son numéro ---- */
const uint8_t CHIFFRES[3][5] = {{2, 6, 2, 2, 7}, {7, 1, 7, 4, 7}, {7, 1, 3, 1, 7}};
void oledOrdre(uint8_t c) {
  Wire.beginTransmission(ici);
  Wire.write(0x00);
  Wire.write(c);
  Wire.endTransmission();
}
void testOled(uint8_t essai) {
  const bool sh = essai == 1;
  const uint8_t h = essai == 2 ? 32 : 64;
  const uint8_t debut[] = {0xAE, 0xD5, 0x80, 0xA8, (uint8_t)(h - 1), 0xD3, 0x00, 0x40, (uint8_t)(sh ? 0xAD : 0x8D), (uint8_t)(sh ? 0x8B : 0x14), 0x20, (uint8_t)(sh ? 0x02 : 0x00),
                           0xA1, 0xC8, 0xDA, (uint8_t)(h == 64 ? 0x12 : 0x02), 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6};
  for (uint8_t i = 0; i < sizeof(debut); i++) oledOrdre(debut[i]);
  for (uint8_t p = 0; p < 8; p++) {
    if (sh) {
      oledOrdre(0xB0 | p); oledOrdre(0x02); oledOrdre(0x10);
    } else {
      oledOrdre(0x21); oledOrdre(0); oledOrdre(127);
      oledOrdre(0x22); oledOrdre(p); oledOrdre(p);
    }
    for (uint8_t x = 0; x < 128; x += 16) {
      Wire.beginTransmission(ici);
      Wire.write(0x40);
      for (uint8_t i = x; i < x + 16; i++) {
        uint8_t v = 0;
        for (uint8_t b = 0; b < 8; b++) {
          uint8_t y = p * 8 + b;
          bool on = i == 0 || i == 127 || y == 0 || y == h - 1;  // un cadre tout autour
          const uint8_t k = h / 8;  // la taille d'un carré du chiffre
          if (i >= 64 - k * 3 / 2 && i < 64 + k * 3 / 2 && y >= k * 3 / 2 && y < k * 13 / 2)
            on = CHIFFRES[essai][(y - k * 3 / 2) / k] >> (2 - (i - (64 - k * 3 / 2)) / k) & 1;
          if (on && y < h) v |= 1 << b;
        }
        Wire.write(v);
      }
      Wire.endTransmission();
    }
  }
  oledOrdre(0xAF);
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  static uint8_t essai = 0, avant = 0;
  Wire.end();
  uint8_t a = etatFil(BROCHE_SDA), b = etatFil(BROCHE_SCL);
  Serial.print("@fils "); Serial.print(a); Serial.print(" "); Serial.println(b);
  nombre = 0;
  if (a && b) {
    Wire.begin();
    for (uint8_t n = 8; n < 120 && nombre < 12; n++) {
      Wire.beginTransmission(n);
      if (Wire.endTransmission() == 0) adresses[nombre++] = n;
    }
    if (!nombre) {
      Wire.end();
      Serial.print("@inverse");
      for (uint8_t n = 8; n < 120; n++) if (repond(BROCHE_SCL, BROCHE_SDA, n)) { Serial.print(" "); Serial.print(n); }
      Serial.println();
    }
  }
  Serial.print("@i2c");
  for (uint8_t n = 0; n < nombre; n++) { Serial.print(" "); Serial.print(adresses[n]); }
  Serial.println();
  Serial.println("@fin");
  for (uint8_t n = 0; n < nombre; n++) {
    ici = adresses[n];
    if (ici == 0x3C || ici == 0x3D) testOled(essai);
    else if (((ici & 0xF8) == 0x20 || (ici & 0xF8) == 0x38) && nombre != avant) testLcd();  // une seule fois, pour ne pas clignoter
  }
  avant = nombre;
  essai = (essai + 1) % 3;
  delay(nombre ? 3000 : 700);
}
`;
}

export const isLcdAddress = (a: number) => a !== 0x3c && a !== 0x3d && ((a & 0xf8) === 0x20 || (a & 0xf8) === 0x38);
export const isOledAddress = (a: number) => a === 0x3c || a === 0x3d;
const OTHERS: Record<number, string> = { 0x40: 'carte 16 sorties PCA9685', 0x70: 'afficheur 4 chiffres HT16K33', 0x48: 'convertisseur ADS1115', 0x50: 'mémoire (souvent sur le module horloge)', 0x57: 'mémoire du module horloge', 0x68: 'horloge DS1307/DS3231 ou gyroscope MPU-6050', 0x69: 'gyroscope MPU-6050', 0x76: 'capteur BMP280/BME280', 0x77: 'capteur BMP180/BMP280', 0x23: 'capteur de lumière BH1750' };
export const otherModule = (a: number) => OTHERS[a] ?? 'module inconnu';

/** The two wires, when nothing answers. */
export function wiresAdvice(lines: number[] | null, swapped: number[], sda: string, scl: string): { ok: boolean; text: string } | null {
  if (swapped.length) return { ok: false, text: `Les fils SDA et SCL sont inversés : échange-les. SDA va sur ${sda}, SCL va sur ${scl}.` };
  if (!lines) return null;
  const [a, b] = lines;
  const who = (v: number) => (a === v && b === v ? 'SDA et SCL sont' : a === v ? 'SDA est' : 'SCL est');
  if (a === 0 || b === 0) return { ok: false, text: `${who(0)} bloqué${a === b ? 's' : ''} à la masse : un fil touche GND, ou le module n’a pas de courant. Vérifie VCC (5V) et GND.` };
  if (a === 1 && b === 1) return { ok: false, text: `Rien au bout des fils SDA et SCL : vérifie VCC (5V) et GND du module, puis SDA → ${sda} et SCL → ${scl}.` };
  if (a === 1 || b === 1) return { ok: false, text: `${a === 1 ? `Le fil SDA (→ ${sda})` : `Le fil SCL (→ ${scl})`} n’arrive pas au module : il est débranché, coupé ou un trou trop loin.` };
  return { ok: false, text: 'Les fils sont bons mais aucun module ne répond : débranche et rebranche l’écran. Sur certains modules, les soudures des broches sont à refaire.' };
}

/** What the user sees, when the address is good. set: what it tells about the screen. */
export interface Sight { id: string; label: string; advice?: string; set?: { rows?: 4; oledRows?: 32; oledChip?: 'sh1106' } }
export const LCD_SIGHTS: Sight[] = [
  { id: 'l2', label: 'Le texte, sur 2 lignes', set: {} },
  { id: 'l4', label: 'Le texte, sur 4 lignes', set: { rows: 4 } },
  { id: 'carres', label: 'Des carrés pleins', advice: 'Le contraste est trop fort : tourne doucement la petite vis bleue derrière l’écran (sens inverse des aiguilles d’une montre) jusqu’à voir les lettres.' },
  { id: 'vide', label: 'Allumé, mais vide', advice: 'Le contraste est trop faible : tourne la petite vis bleue derrière l’écran, dans un sens puis dans l’autre, sur plusieurs tours. Les lettres apparaissent d’un coup.' },
  { id: 'eteint', label: 'Pas de lumière', advice: 'Le petit cavalier (2 broches) sur le côté du module I2C allume la lumière : remets-le. Vérifie aussi que VCC est sur 5V et pas sur 3,3V.' },
  { id: 'signes', label: 'Des signes bizarres', advice: 'Un mauvais contact pendant l’envoi : raccourcis les fils, rebranche-les bien, puis appuie sur le bouton RESET de la carte.' },
];
export const OLED_SIGHTS: Sight[] = [
  { id: 'o1', label: 'Le 1 a un cadre entier', set: {} },
  { id: 'o2', label: 'Le 2 a un cadre entier', set: { oledChip: 'sh1106' } },
  { id: 'o3', label: 'Le 3 a un cadre entier', set: { oledRows: 32 } },
  { id: 'noir', label: 'L’écran reste noir', advice: 'Le module répond mais n’affiche rien : vérifie VCC (3,3V ou 5V selon ce qui est écrit dessus), et la broche RES si le module en a une (elle doit être sur 3,3V ou 5V). Sinon la dalle est cassée.' },
];
/** The three test pictures, drawn for the window. */
export function oledPicture(cv: HTMLCanvasElement, essai: number) {
  const h = essai === 2 ? 32 : 64, D = [[2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 3, 1, 7]][essai], k = h / 8;
  cv.width = 128;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#060b14';
  g.fillRect(0, 0, 128, h);
  g.strokeStyle = g.fillStyle = '#cfe8ff';
  g.strokeRect(0.5, 0.5, 127, h - 1);
  D.forEach((r, y) => { for (let x = 0; x < 3; x++) if (r & (4 >> x)) g.fillRect(64 - k * 1.5 + x * k, k * 1.5 + y * k, k, k); });
}
