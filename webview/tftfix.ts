/* « Mon écran reste vide » for the colour screens (SPI): they never answer the board, so the program tries several wirings one after
 * the other, each with its number on the screen, and what the user sees tells which wires are exchanged. */
import { t as tr } from './i18n';

export interface TftWires { SCK: string; MOSI: string; CS: string; 'D/C': string; RST: string }
export interface TftTry { id: string; swap?: [keyof TftWires, keyof TftWires]; wires: TftWires; hard?: boolean }

/** The wirings to try. i2c: the board's SDA and SCL pins, where the wires often go because of the names printed on the module. */
export function tftTries(w: TftWires, i2c?: { sda: string; scl: string }): TftTry[] {
  const swapped = (a: keyof TftWires, b: keyof TftWires): TftTry => ({ id: a + b, swap: [a, b], wires: { ...w, [a]: w[b], [b]: w[a] } });
  const taken = Object.values(w);
  return [
    { id: 'ok', wires: w, hard: true },
    { id: 'slow', wires: w },
    swapped('SCK', 'MOSI'), swapped('D/C', 'RST'), swapped('D/C', 'CS'), swapped('CS', 'RST'),
    ...(i2c && !taken.includes(i2c.sda) && !taken.includes(i2c.scl) ? [{ id: 'i2c', wires: { ...w, SCK: i2c.scl, MOSI: i2c.sda } }] : []),
  ];
}
/** Background of each number: the same in the window and on the screen. */
export const TRY_COLORS: [string, string][] = [['0x07E0', '#00c800'], ['0x001F', '#1030ff'], ['0xF800', '#e00000'], ['0xF81F', '#d000d0'], ['0xFD20', '#ff9a00'], ['0x07FF', '#00b8c8'], ['0x780F', '#7a10a0']];

export function tftTestCode(tries: TftTry[], o: { w: number; h: number; madctl: string; inv: string; clock: string }): string {
  return `// Dépanneur d'écran couleur : essaie plusieurs branchements, chacun avec son numéro
#include <SPI.h>
struct Essai { uint8_t sck, mosi, cs, dc, rst; uint16_t fond; };
const Essai ESSAIS[] = {
${tries.map((t, i) => `  {${[t.wires.SCK, t.wires.MOSI, t.wires.CS, t.wires['D/C'], t.wires.RST, TRY_COLORS[i][0]].join(', ')}},`).join('\n')}
};
const uint8_t CHIFFRES[7][5] = {{2, 6, 2, 2, 7}, {7, 1, 7, 4, 7}, {7, 1, 3, 1, 7}, {5, 5, 7, 1, 1}, {7, 4, 7, 1, 7}, {7, 4, 7, 5, 7}, {7, 1, 2, 2, 2}};
const int LARGE = ${o.w}, HAUT = ${o.h};
Essai e;
bool puce = false;  // vrai : la partie SPI de la puce envoie, comme dans ton programme ; faux : les broches une par une, lentement

void octet(uint8_t v) {
  if (puce) { SPI.transfer(v); return; }
  for (uint8_t i = 0; i < 8; i++, v <<= 1) {
    digitalWrite(e.mosi, v & 0x80 ? HIGH : LOW);
    digitalWrite(e.sck, HIGH);
    digitalWrite(e.sck, LOW);
  }
}
void ordre(uint8_t c) { digitalWrite(e.dc, LOW); digitalWrite(e.cs, LOW); octet(c); digitalWrite(e.cs, HIGH); }
void donnee(uint8_t d) { digitalWrite(e.dc, HIGH); digitalWrite(e.cs, LOW); octet(d); digitalWrite(e.cs, HIGH); }
void zone(uint8_t c, int a, int b) { ordre(c); donnee(a >> 8); donnee(a & 255); donnee(b >> 8); donnee(b & 255); }

void essayer(uint8_t n) {
  e = ESSAIS[n];
  puce = n == 0;
  if (puce) { SPI.begin(); ${o.clock} }
  else { pinMode(e.sck, OUTPUT); pinMode(e.mosi, OUTPUT); digitalWrite(e.sck, LOW); }
  pinMode(e.cs, OUTPUT); pinMode(e.dc, OUTPUT); pinMode(e.rst, OUTPUT);
  digitalWrite(e.cs, HIGH);
  digitalWrite(e.rst, HIGH); delay(5); digitalWrite(e.rst, LOW); delay(20); digitalWrite(e.rst, HIGH); delay(150);
  ordre(0x01); delay(150);
  ordre(0x11); delay(150);
  ordre(0x3A); donnee(0x55);
  ordre(0x36); donnee(${o.madctl});
  ordre(${o.inv}); ordre(0x13); ordre(0x29);
  const int L = 96, H = 128, x0 = (LARGE - L) / 2, y0 = (HAUT - H) / 2;
  zone(0x2A, x0, x0 + L - 1);
  zone(0x2B, y0, y0 + H - 1);
  ordre(0x2C);
  digitalWrite(e.dc, HIGH); digitalWrite(e.cs, LOW);
  for (int y = 0; y < H; y++)
    for (int x = 0; x < L; x++) {
      int a = (x - 18) / 20, b = (y - 14) / 20;
      bool blanc = x >= 18 && x < 78 && y >= 14 && y < 114 && (CHIFFRES[n][b] >> (2 - a) & 1);
      uint16_t c = blanc ? 0xFFFF : e.fond;
      octet(c >> 8); octet(c & 255);
    }
  digitalWrite(e.cs, HIGH);
  if (puce) SPI.end();
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  for (uint8_t n = 0; n < sizeof(ESSAIS) / sizeof(ESSAIS[0]); n++) {
    Serial.print("@essai "); Serial.println(n + 1);
    essayer(n);
    delay(3000);
  }
}
`;
}

/** What to do when the number of this try is on the screen. pin(name): what is printed on the module. */
export function tftAdvice(t: TftTry, pin: (k: keyof TftWires) => string, right: TftWires): string {
  if (t.id === 'ok') return tr('L’écran et tous ses fils sont bons, avec les réglages de ton programme. Remets ton programme, puis appuie sur le bouton RESET (RST) de la carte.');
  if (t.id === 'slow') return tr('Les fils sont bons, mais l’envoi est trop rapide pour eux. Ton projet est réglé sur « envoi plus lent » : remets ton programme. Des fils plus courts aident aussi.');
  const [a, b] = t.swap ?? (['SCK', 'MOSI'] as const);
  const text = t.swap ? 'Les fils {a} et {b} sont échangés. Mets {a} sur {x} et {b} sur {y}.' : '{a} et {b} sont sur les broches I2C de la carte, mais cet écran est en SPI. Mets {a} sur {x} et {b} sur {y}.';
  return tr(text).replace(/\{a\}/g, pin(a)).replace(/\{b\}/g, pin(b)).replace('{x}', right[a]).replace('{y}', right[b]);
}
