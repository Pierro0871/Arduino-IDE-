import { Circuit, CPart, netLabels, partLabel, partPins, formatOhms } from './circuit';
import { board } from './boards';

/* Schematic with net labels: each pin ends with the name of its net (D9, GND, N1…).
 * Two pins with the same label are connected — no need to draw every wire. */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const CELL_W = 250;
const CELL_H = 130;

function flag(x: number, y: number, label: string, right: boolean) {
  if (!label) return `<text x="${x + (right ? 4 : -4)}" y="${y + 3}" class="nc" text-anchor="${right ? 'start' : 'end'}">×</text>`;
  const w = label.length * 6.5 + 10;
  const x0 = right ? x : x - w;
  const cls = label === 'GND' ? 'gnd' : label.endsWith('V') ? 'pwr' : label.startsWith('N') ? 'int' : 'sig';
  return `<g class="flag ${cls}"><path d="M${x0},${y - 7} h${w - 5} l5,7 l-5,7 h${-(w - 5)} z" transform="${right ? '' : `rotate(180 ${x0 + w / 2} ${y})`}"/>
    <text x="${x0 + (right ? 4 : 9)}" y="${y + 3.5}">${esc(label)}</text></g>`;
}

/** Symbol of a part, centred in its cell; returns SVG and the pin anchor points. */
function symbol(p: CPart, pins: string[], cx: number, cy: number): { svg: string; anchors: [number, number, boolean][] } {
  const L = cx - 55;
  const R = cx + 55;
  const two = (a: [number, number, boolean], b: [number, number, boolean], body: string) => ({
    svg: `<line x1="${L}" y1="${cy}" x2="${cx - 22}" y2="${cy}"/><line x1="${cx + 22}" y1="${cy}" x2="${R}" y2="${cy}"/>${body}`,
    anchors: [a, b],
  });
  switch (p.type) {
    case 'led': {
      const color = ({ red: '#d33', green: '#2a2', blue: '#36d', yellow: '#cc0', orange: '#e80', white: '#999' } as any)[p.color ?? 'red'];
      return two([L, cy, false], [R, cy, true],
        `<path d="M${cx - 12},${cy - 12} L${cx + 10},${cy} L${cx - 12},${cy + 12} Z" fill="${color}" fill-opacity=".25"/><line x1="${cx + 10}" y1="${cy - 12}" x2="${cx + 10}" y2="${cy + 12}"/>
         <path d="M${cx},${cy - 16} l8,-8 m-4,0 h4 v4 M${cx + 8},${cy - 14} l8,-8 m-4,0 h4 v4" class="thin"/>
         <text x="${L + 2}" y="${cy - 5}" class="pin">+</text><text x="${R - 8}" y="${cy - 5}" class="pin">–</text>`);
    }
    case 'resistor':
      return two([L, cy, false], [R, cy, true], `<rect x="${cx - 22}" y="${cy - 8}" width="44" height="16" fill="none"/><text x="${cx}" y="${cy + 26}" text-anchor="middle" class="val">${formatOhms(p.value ?? 220)}</text>`);
    case 'button':
      return two([L, cy, false], [R, cy, true], `<circle cx="${cx - 22}" cy="${cy}" r="2.5"/><circle cx="${cx + 22}" cy="${cy}" r="2.5"/><line x1="${cx - 20}" y1="${cy - 12}" x2="${cx + 22}" y2="${cy - 12}"/><line x1="${cx}" y1="${cy - 12}" x2="${cx}" y2="${cy - 22}"/>`);
    case 'buzzer':
      return two([L, cy, false], [R, cy, true], `<rect x="${cx - 22}" y="${cy - 9}" width="12" height="18" fill="none"/><path d="M${cx - 10},${cy - 9} L${cx + 6},${cy - 20} L${cx + 6},${cy + 20} L${cx - 10},${cy + 9}" fill="none"/>
        <text x="${L + 2}" y="${cy - 5}" class="pin">+</text><text x="${R - 8}" y="${cy - 5}" class="pin">–</text>`);
    default: {
      // Box with the pin names on the left
      const h = Math.max(36, pins.length * 14 + 10);
      const top = cy - h / 2;
      let svg = `<rect x="${cx - 30}" y="${top}" width="80" height="${h}" fill="none"/>`;
      const anchors: [number, number, boolean][] = [];
      pins.forEach((pin, i) => {
        const y = top + 12 + i * 14;
        svg += `<line x1="${cx - 55}" y1="${y}" x2="${cx - 30}" y2="${y}"/><text x="${cx - 26}" y="${y + 3}" class="pin">${esc(pin.replace(/\.l$/, ''))}</text>`;
        anchors.push([cx - 55, y, false]);
      });
      return { svg, anchors };
    }
  }
}

export function schematicSvg(c: Circuit): { svg: string; width: number; height: number } {
  const parts = c.parts.filter((p) => p.type !== 'breadboard');
  const refs: string[] = [];
  for (const p of parts) for (const pin of partPins(p)) refs.push(`${p.id}:${pin}`);
  const names = netLabels(c, refs);
  // Arduino pins used by the circuit
  const used = [...new Set([...names.values()].filter((n) => /^(D\d+|A\d+|5V|3,3V|GND)$/.test(n)))].sort((a, b) => {
    const rank = (x: string) => (x === '5V' ? 0 : x === '3,3V' ? 1 : x === 'GND' ? 999 : x.startsWith('A') ? 200 + Number(x.slice(1)) : Number(x.slice(1)) + 10);
    return rank(a) - rank(b);
  });
  const cols = parts.length > 6 ? 3 : 2;
  const rows = Math.ceil(parts.length / cols);
  const boardH = Math.max(80, used.length * 18 + 40);
  const width = 260 + cols * CELL_W;
  const height = Math.max(boardH + 40, rows * CELL_H + 40);
  let body = '';
  // Arduino box
  const bx = 30;
  const by = 30;
  body += `<rect x="${bx}" y="${by}" width="110" height="${boardH}" class="board"/><text x="${bx + 55}" y="${by + 18}" text-anchor="middle" class="title">${esc(board.label)}</text>`;
  used.forEach((n, i) => {
    const y = by + 40 + i * 18;
    body += `<line x1="${bx + 110}" y1="${y}" x2="${bx + 140}" y2="${y}"/><text x="${bx + 104}" y="${y + 3}" text-anchor="end" class="pin">${esc(n)}</text>${flag(bx + 140, y, n, true)}`;
  });
  // Parts
  parts.forEach((p, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = 260 + col * CELL_W + CELL_W / 2 - 10;
    const cy = 30 + row * CELL_H + CELL_H / 2;
    const pins = partPins(p);
    const sym = symbol(p, pins, cx, cy);
    body += `<text x="${cx}" y="${cy - CELL_H / 2 + 22}" text-anchor="middle" class="title">${esc(partLabel(c, p))}</text>${sym.svg}`;
    sym.anchors.forEach(([x, y, right], k) => (body += flag(x, y, names.get(`${p.id}:${pins[k]}`) ?? '', right)));
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="schema">
<style>
.schema { background: #fff; font: 11px sans-serif; }
.schema line, .schema rect, .schema path, .schema circle { stroke: #222; stroke-width: 1.6; }
.schema circle { fill: #fff; }
.schema .thin { stroke-width: 1; fill: none; }
.schema .board { fill: #eef4fb; stroke: #2b5d99; }
.schema .title { font-weight: 700; fill: #222; }
.schema .pin { font: 9px monospace; fill: #444; }
.schema .val { font: 10px sans-serif; fill: #444; }
.schema .nc { fill: #c33; font-weight: 700; }
.schema .flag path { stroke-width: 1; }
.schema .flag text { font: 700 9.5px monospace; }
.schema .sig path { fill: #e6f2ff; stroke: #2b6cb0; } .schema .sig text { fill: #1d4f8a; }
.schema .pwr path { fill: #ffe9e6; stroke: #c0392b; } .schema .pwr text { fill: #a12b1f; }
.schema .gnd path { fill: #eee; stroke: #333; } .schema .gnd text { fill: #222; }
.schema .int path { fill: #f3ecff; stroke: #7a4fc0; } .schema .int text { fill: #5b3a96; }
</style>${body}</svg>`;
  return { svg, width, height };
}

/** Shopping list: parts grouped by kind. */
export function billOfMaterials(c: Circuit): [string, number][] {
  const desc = (p: CPart): string => {
    const colors: Record<string, string> = { red: 'rouge', green: 'verte', blue: 'bleue', yellow: 'jaune', white: 'blanche', orange: 'orange' };
    switch (p.type) {
      case 'led': return `LED ${colors[p.color ?? 'red'] ?? ''} 5 mm`;
      case 'resistor': return `Résistance ${formatOhms(p.value ?? 220)} (1/4 W)`;
      case 'button': return 'Bouton poussoir 6×6 mm';
      case 'buzzer': return 'Buzzer passif';
      case 'pot': return 'Potentiomètre 10 kΩ';
      case 'display': return 'Afficheur 7 segments 2 chiffres + 2 × 74HC595';
      case 'servo': return 'Servomoteur SG90';
      case 'ultrasonic': return 'Capteur ultrason HC-SR04';
      case 'lcd': return p.lcdBus === 'parallele' ? `Écran LCD ${p.rows === 4 ? '20×4' : '16×2'} à 16 broches (sans module I2C) + potentiomètre 10 kΩ pour le contraste` : `Écran LCD ${p.rows === 4 ? '20×4' : '16×2'} avec module I2C (PCF8574)`;
      case 'oled': return p.oledChip === 'st7567' ? 'Écran LCD graphique 128×64 I2C GM12864-59N (ST7567)' : p.oledChip === 'sh1106' ? 'Écran OLED 1,3" 128×64 I2C (SH1106)' : p.oledRows === 32 ? 'Écran OLED 0,91" 128×32 I2C (SSD1306)' : 'Écran OLED 0,96" 128×64 I2C (SSD1306)';
      case 'rgb': return 'LED RGB 5 mm à cathode commune';
      case 'light': return 'Module capteur de lumière (photorésistance)';
      case 'temp': return 'Module thermistance NTC 10 kΩ';
      case 'breadboard': return 'Plaque d’essai (breadboard) 400 points';
      case 'motor': return 'Moteur à courant continu + pont en H L298N';
      case 'stepper': return 'Moteur pas à pas 28BYJ-48 + carte ULN2003';
      case 'strip': return p.cols ? `Matrice de LEDs WS2812 ${p.cols}×${(p.count ?? 64) / p.cols}` : `Ruban LED WS2812 (NeoPixel), ${p.count ?? 8} LEDs`;
      case 'keypad': return 'Clavier à membrane 4×4';
      case 'joystick': return 'Module joystick 2 axes';
      case 'pir': return 'Détecteur de mouvement PIR HC-SR501';
      case 'dht': return 'Capteur de température et d’humidité DHT22';
      case 'rtc': return 'Module horloge DS1307 (avec pile)';
      case 'relay': return 'Module relais 5 V 1 canal';
      case 'sd': return 'Module carte micro SD (SPI) + carte formatée en FAT16 ou FAT32';
      case 'dfplayer': return 'Lecteur MP3 DFPlayer Mini (+ carte micro SD, haut-parleur 3 W)';
      case 'ir': return 'Récepteur infrarouge VS1838B et télécommande NEC';
      case 'tft': return p.tftChip === 'st7735' ? 'Écran couleur TFT 1,8" 128×160 ST7735 (SPI)' : p.tftChip ? 'Écran couleur TFT 2,0" 240×320 ST7789, GMT020-02-7P (SPI)' : 'Écran couleur TFT 2,8" ILI9341 (SPI)';
      case 'touch': return 'Contrôleur tactile XPT2046 (sur l’écran TFT tactile)';
      case 'sound': return 'Module capteur de son';
      case 'gas': return 'Module capteur de gaz MQ';
      case 'seg7': return p.anode ? 'Afficheur 7 segments 1 chiffre à anode commune (5161BS) + 8 résistances de 220 Ω' : 'Afficheur 7 segments 1 chiffre à cathode commune (5161AS) + 8 résistances de 220 Ω';
      case 'seg4': return `Afficheur 7 segments 4 chiffres à ${p.anode ? 'anode commune (5641BS)' : 'cathode commune (5641AS)'} + 8 résistances de 1 kΩ`;
      case 'rain': return 'Capteur de pluie (plaque + module comparateur)';
      case 'slide': return 'Potentiomètre à glissière 10 kΩ';
      case 'hx711': return 'Module HX711 + capteur de force (cellule de charge 5 kg)';
      case 'rfid': return 'Module lecteur RFID RC522 (13,56 MHz, 3,3 V) + badges MIFARE';
      case 'bt': return 'Module Bluetooth HC-05 (+ résistances 1 kΩ et 2 kΩ pour RXD)';
      case 'mpu': return 'Module accéléromètre MPU6050 (GY-521, I2C)';
      case 'soil': return 'Capteur d’humidité du sol (capacitif, sortie analogique)';
      case 'flame': return 'Module capteur de flamme';
      case 'encoder': return 'Encodeur rotatif KY-040 (avec bouton)';
      case 'ht16k33': return 'Afficheur 4 chiffres I2C HT16K33 (sac à dos, 0,56 pouce)';
      case 'max7219': return 'Afficheur 8 chiffres MAX7219 (barrette, 5 fils)';
      case 'tm1637': return p.digits === 6 ? 'Afficheur 6 chiffres TM1637' : 'Afficheur 4 chiffres TM1637 (avec deux-points)';
      case 'pca9685': return 'Carte PCA9685 : 16 sorties PWM 12 bits (I2C)';
      case 'alim': return 'Alimentation de plaque d’essai Power MB V2 (5 V et 3,3 V) + adaptateur 7 à 12 V';
      case 'custom': return p.custom?.label ?? 'Module';
    }
  };
  const count = new Map<string, number>();
  const add = (k: string, n = 1) => count.set(k, (count.get(k) ?? 0) + n);
  add(`${board.label} + câble USB`);
  for (const p of c.parts) add(desc(p));
  if (c.wires.length) add('Fils de connexion (mâle-mâle)', c.wires.length);
  return [...count.entries()];
}
