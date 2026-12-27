/* Circuit editor: parts placed around the Arduino, wires drawn pin to pin,
 * netlist analysis (what is connected to what, what is missing) and auto-wiring. */

import './newparts';
import { drop as putDown, vanish } from './lively';
import { i2cOf } from './measure';
import { Note, noteBox } from './notes';
import type { Curve, Range } from './simtools';
import { A, BOARDS, board, pinName, pinNumber, boardPins, setBoard, BoardId, onEsp, silk, firstPins, ESP_5V, chip, espName, family } from './boards';

export type PartType = 'led' | 'resistor' | 'button' | 'buzzer' | 'pot' | 'display' | 'servo' | 'ultrasonic' | 'lcd' | 'oled' | 'rgb' | 'light' | 'temp' | 'breadboard'
  | 'motor' | 'stepper' | 'strip' | 'keypad' | 'joystick' | 'pir' | 'dht' | 'rtc' | 'relay' | 'tm1637' | 'pca9685' | 'alim' | 'encoder' | 'sound' | 'gas' | 'flame' | 'tft' | 'ir' | 'dfplayer' | 'sd' | 'touch' | 'soil' | 'mpu' | 'bt' | 'rfid' | 'rain' | 'slide' | 'hx711' | 'seg7' | 'seg4' | 'ht16k33' | 'max7219' | 'custom';

export interface CPart {
  id: string;
  type: PartType;
  x: number;
  y: number;
  rot?: 0 | 90;
  color?: string;
  value?: number; // resistor, in ohms
  want?: number; // pin chosen when the part was added (for « Câbler pour moi »)
  name?: string; // name chosen by the user
  fast?: boolean; // écran I2C : bus rapide, et n'envoyer que les morceaux qui changent
  i2cAddr?: number; // LCD ou OLED en I2C : adresse du module (0x27 ou 0x3F pour un LCD, 0x3C ou 0x3D pour un OLED)
  anode?: true; // 7 segments (1 ou 4 chiffres) : anode commune (COM au +)
  points?: true; // TM1637 : modèle avec un point par chiffre au lieu des deux-points
  lcdBus?: 'parallele'; // LCD : écran à 16 broches branché directement (sans module I2C)
  oledChip?: 'sh1106' | 'st7567'; // OLED 1,3" : contrôleur SH1106 au lieu du SSD1306 ; st7567 : écran LCD graphique GM12864-59N
  tftChip?: 'st7735' | 'st7789'; // écran couleur 1,8" 128×160 ou 2,0" 240×320, au lieu de l'ILI9341
  tftSwap?: boolean; // écran couleur : le rouge et le bleu sont échangés sur le vrai écran
  tftNeg?: boolean; // écran couleur : les couleurs sont en négatif sur le vrai écran
  tftPaper?: string; // écran couleur : fond des lignes sans couleur à elles, en 0xRRRR (noir sans rien)
  tftInk?: string; // … et leur couleur (blanc sans rien)
  tftSlow?: boolean; // écran couleur : envoi plus lent, pour des fils longs
  tftShift?: boolean; // ST7735 : image décalée de 2 et 1 points (certains modèles)
  flip?: true; // écran OLED ou couleur monté la tête en bas
  mirror?: true; // … dont l'image est en miroir
  off?: [number, number]; // écran couleur : où l'image commence dans la mémoire de la puce
  digits?: 6; // TM1637 : modèle à 6 chiffres
  lcdDim?: boolean; // 16-pin LCD: backlight (A) on a PWM pin, dimmable
  servo360?: boolean; // servo: continuous rotation (the « angle » is a speed)
  lcdContrast?: boolean; // 16-pin LCD: contrast (V0) on a PWM pin, set by the program
  contrast?: number; // 16-pin LCD with lcdContrast: contrast at start, 0-100 %
  officialLib?: boolean; // LCD / OLED: code written with the usual library instead of the built-in driver
  bright?: number; // OLED: brightness at start in %, TM1637: 0 to 7
  oledRows?: 32 | 64; // OLED: height of the screen, 64 by default
  anim?: string; // LCD: id of the animation (state.lcdAnims) played on this screen, written into loop()
  rows?: 2 | 4; // LCD
  sensor?: number; // simulated reading: distance (cm), light (%), temperature (°C), motion (0/1)
  sensor2?: number; // second reading: humidity (%)
  count?: number; // LED strip length
  cols?: number; // LED matrix: columns (the strip is then a grid of count / cols rows)
  zigzag?: boolean; // matrix wired in a snake: odd rows run backwards
  cal?: { lo?: number; hi?: number; scale?: number }; // measured on the real sensor: raw reading at 0 % and at 100 %, or units per gram
  noise?: number; // measurement noise in % (sensors)
  curves?: Partial<Record<'sensor' | 'sensor2' | 'pot', Curve>>; // the simulated reading follows a curve
  toggle?: boolean; // the button stays pressed until the next click (a switch)
  bounce?: boolean; // the button's contact bounces when pressed
  custom?: { label: string; color: string; pins: string[] }; // a part made by the user
}
export interface Wire {
  id: string;
  a: string; // "partId:pinName"
  b: string;
  color: string;
  style?: 'courbe' | 'droit' | 'libre'; // libre: drawn by hand with the pencil, the points are followed as they are
  pts?: [number, number][]; // bend points (world coordinates)
}
export interface Circuit {
  version: 2;
  board?: BoardId;
  links?: [string, string][]; // part pins pushed into breadboard holes (computed from positions)
  parts: CPart[];
  wires: Wire[];
  notes?: Note[]; // labels and frames, for the reader only
}

export interface SimMap {
  servos: { id: string; pin: number }[];
  ultrasonics: { id: string; trig: number; echo: number }[];
  lcds: { id: string; pins?: Record<string, number> }[]; // pins: LCD branché en parallèle (RS, E, D4 à D7)
  oleds: { id: string }[];
  rgbs: { id: string; r: number | null; g: number | null; b: number | null }[];
  lights: { id: string; channel: number }[];
  temps: { id: string; channel: number }[];
  /** Newer modules: the Arduino pin of each module pin. */
  mods: { id: string; type: PartType; pins: Record<string, number> }[];
  leds: { id: string; pin: number | null; always: boolean; factor: number; mA?: number }[];
  buttons: { id: string; pin: number; activeLow: boolean }[];
  buzzers: { id: string; pin: number }[];
  pots: { id: string; channel: number; powered: boolean; inverted: boolean }[];
  displays: { id: string; data: number; clock: number; latch: number }[];
}
export interface Issue {
  level: 'ok' | 'info' | 'warn' | 'error';
  partId?: string;
  text: string;
  fixes?: { label: string; run: () => void }[];
}

export const UNO = 'uno';
/** The size of a colour screen in pixels. */
export { tftDim } from './fx';
/** Page of memory where the picture of a 128 × 64 screen starts, for its chip. */
export const oledShift = (p?: Partial<CPart>) => (p?.oledChip === 'sh1106' ? 2 : p?.oledChip === 'st7567' && !p.flip === !p.mirror ? 4 : 0);

const COLOR_F: Record<string, string> = {
  red: 'rouge', green: 'verte', blue: 'bleue', yellow: 'jaune', white: 'blanche', orange: 'orange',
};
const COLOR_M: Record<string, string> = {
  red: 'rouge', green: 'vert', blue: 'bleu', yellow: 'jaune', white: 'blanc', orange: 'orange',
};
const TYPE_NAMES: Record<PartType, string> = {
  led: 'LED', resistor: 'Résistance', button: 'Bouton', buzzer: 'Buzzer', pot: 'Potentiomètre', display: 'Afficheur',
  servo: 'Servo', ultrasonic: 'Capteur ultrason', lcd: 'Écran LCD', oled: 'Écran OLED', rgb: 'LED RGB',
  light: 'Capteur de lumière', temp: 'Capteur de température', breadboard: 'Plaque d’essai',
  motor: 'Moteur', stepper: 'Moteur pas à pas', strip: 'Ruban LED', keypad: 'Clavier', joystick: 'Joystick',
  touch: 'Tactile XPT2046',
  soil: 'Capteur d’humidité du sol',
  mpu: 'Accéléromètre MPU6050',
  bt: 'Bluetooth HC-05',
  rfid: 'Lecteur de badges RC522',
  rain: 'Capteur de pluie',
  slide: 'Potentiomètre à glissière',
  hx711: 'Balance HX711',
  seg7: 'Afficheur 7 segments', seg4: 'Afficheur 4 chiffres direct', ht16k33: 'Afficheur 4 chiffres I2C', max7219: 'Afficheur 8 chiffres',
  pir: 'Détecteur de mouvement', dht: 'Capteur DHT22', rtc: 'Horloge', relay: 'Relais', pca9685: 'Carte 16 sorties PCA9685', alim: 'Alimentation MB V2', tm1637: 'Afficheur 4 chiffres', encoder: 'Encodeur rotatif', sound: 'Capteur de son', gas: 'Capteur de gaz', flame: 'Capteur de flamme', tft: 'Écran couleur TFT', ir: 'Télécommande IR', dfplayer: 'Lecteur MP3', sd: 'Carte SD', custom: 'Module',
};
const SIZES: Record<PartType, [number, number]> = {
  led: [40, 50], resistor: [12, 59], button: [68, 49], buzzer: [75, 84], pot: [80, 80], display: [128, 108],
  servo: [170, 124], ultrasonic: [170, 125], lcd: [302, 140], oled: [140, 92], rgb: [42, 77], light: [174, 90], temp: [135, 100], breadboard: [320, 182],
  touch: [140, 70], soil: [70, 150], mpu: [80, 70], bt: [150, 130], rfid: [190, 140], rain: [90, 110], slide: [160, 50], hx711: [150, 90], seg7: [50, 75], seg4: [190, 84], ht16k33: [150, 84], max7219: [250, 88], motor: [150, 110], stepper: [150, 150], strip: [190, 40], keypad: [266, 345], joystick: [103, 124], pir: [91, 120], encoder: [100, 105], sound: [100, 80], gas: [110, 90], flame: [90, 100], tft: [270, 390], ir: [180, 225], dfplayer: [130, 96], sd: [90, 110],
  dht: [57, 160], rtc: [98, 88], relay: [110, 80], pca9685: [300, 130], alim: [170, 100], tm1637: [150, 84], custom: [120, 70],
};
export const sizeOf = (p: CPart): [number, number] =>
  p.type === 'lcd' && p.rows === 4 ? [355, 184] : p.type === 'tft' && p.tftChip ? (p.tftChip === 'st7735' ? [140, 224] : [140, 226]) : p.type === 'tm1637' && p.digits === 6 ? [190, 84] : p.type === 'custom' ? [Math.max(90, (p.custom?.pins.length ?? 3) * 12 + 20), 70] : SIZES[p.type];

/** Pins of the modules and what each must reach on the Arduino. */
type Need = 'GND' | '5V' | 'fort' | '3.3V' | 'digital' | 'pwm' | 'analog' | 'sda' | 'scl' | 'mosi' | 'miso' | 'sck';
const MODULES: Partial<Record<PartType, Record<string, Need>>> = {
  servo: { PWM: 'digital', 'V+': '5V', GND: 'GND' },
  ultrasonic: { VCC: '5V', TRIG: 'digital', ECHO: 'digital', GND: 'GND' },
  lcd: { GND: 'GND', VCC: '5V', SDA: 'sda', SCL: 'scl' },
  oled: { GND: 'GND', VCC: '5V', SCL: 'scl', SDA: 'sda' },
  light: { VCC: '5V', GND: 'GND', AO: 'analog' },
  temp: { GND: 'GND', VCC: '5V', OUT: 'analog' },
  motor: { ENA: 'pwm', IN1: 'digital', IN2: 'digital', '5V': '5V', GND: 'GND' },
  stepper: { IN1: 'digital', IN2: 'digital', IN3: 'digital', IN4: 'digital', VCC: '5V', GND: 'GND' },
  strip: { DIN: 'digital', '5V': '5V', GND: 'GND' },
  keypad: { R1: 'digital', R2: 'digital', R3: 'digital', R4: 'digital', C1: 'digital', C2: 'digital', C3: 'digital', C4: 'digital' },
  joystick: { VCC: '5V', VERT: 'analog', HORZ: 'analog', SEL: 'digital', GND: 'GND' },
  pir: { VCC: '5V', OUT: 'digital', GND: 'GND' },
  tft: { VCC: '5V', GND: 'GND', CS: 'digital', RST: 'digital', 'D/C': 'digital', MOSI: 'mosi', SCK: 'sck', LED: '5V' },
  ir: { DAT: 'digital', VCC: '5V', GND: 'GND' },
  dfplayer: { VCC: '5V', RX: 'digital', GND: 'GND' },
  sd: { CS: 'digital', DI: 'mosi', DO: 'miso', SCK: 'sck', VCC: '5V', GND: 'GND' },
  touch: { T_CLK: 'sck', T_CS: 'digital', T_DIN: 'mosi', T_DO: 'miso', T_IRQ: 'digital', VCC: '5V', GND: 'GND' },
  sound: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  gas: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  soil: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  mpu: { VCC: '5V', GND: 'GND', SCL: 'scl', SDA: 'sda' },
  bt: { VCC: '5V', GND: 'GND', TXD: 'digital', RXD: 'digital' },
  rfid: { SDA: 'digital', SCK: 'sck', MOSI: 'mosi', MISO: 'miso', RST: 'digital', GND: 'GND', '3.3V': '3.3V' },
  rain: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  slide: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  hx711: { VCC: '5V', GND: 'GND', DT: 'digital', SCK: 'digital' },
  seg7: { A: 'digital', B: 'digital', C: 'digital', D: 'digital', E: 'digital', F: 'digital', G: 'digital', DP: 'digital', 'COM.1': 'GND' },
  seg4: { A: 'digital', B: 'digital', C: 'digital', D: 'digital', E: 'digital', F: 'digital', G: 'digital', DIG1: 'digital', DIG2: 'digital', DIG3: 'digital', DIG4: 'digital', DP: 'digital' },
  flame: { VCC: '5V', GND: 'GND', AOUT: 'analog' },
  encoder: { CLK: 'digital', DT: 'digital', SW: 'digital', VCC: '5V', GND: 'GND' },
  dht: { VCC: '5V', SDA: 'digital', GND: 'GND' },
  rtc: { GND: 'GND', '5V': '5V', SDA: 'sda', SCL: 'scl' },
  relay: { IN: 'digital', VCC: '5V', GND: 'GND' },
  tm1637: { CLK: 'digital', DIO: 'digital', VCC: '5V', GND: 'GND' },
  pca9685: { GND: 'GND', SCL: 'scl', SDA: 'sda', VCC: '5V', 'V+': 'fort' },
  ht16k33: { GND: 'GND', VCC: '5V', SDA: 'sda', SCL: 'scl' },
  max7219: { VCC: '5V', GND: 'GND', DIN: 'digital', CS: 'digital', CLK: 'digital' },
};
const NEED_TEXT: Record<Need, string> = {
  fort: '5V, ou une alimentation à part (dès 2 ou 3 servos)', GND: 'GND', '5V': '5V', '3.3V': '3,3V (pas 5V !)', digital: 'une broche', pwm: 'une broche ~ (PWM)', analog: 'une entrée analogique (A0…)', sda: 'SDA', scl: 'SCL', mosi: 'MOSI (SPI)', miso: 'MISO (SPI)', sck: 'SCK (SPI)',
};
/** Where a pin must go, in words. */
const needText = (need: Need, type: PartType) =>
  !onEsp() || need === 'fort' ? NEED_TEXT[need].replace('5V', onEsp() ? `${silk('5V')} (5 V)` : '5V') : need === '5V' ? (ESP_5V.has(type) ? `${silk('5V')} (5 V)` : `3V3 (3,3 V, pas ${silk('5V')})`) : need === '3.3V' ? `3V3 (3,3 V, pas ${silk('5V')})` : need === 'analog' ? `une entrée analogique (${firstPins([A]).map((n) => silk(pinName(n))).join(', ')})` : need === 'digital' || need === 'pwm' ? 'une broche (pas D34, D35, VP, VN : ce sont des entrées seulement)' : need === 'sda' ? 'D21 (SDA)' : need === 'scl' ? 'D22 (SCL)' : NEED_TEXT[need];
export const SENSOR_DEFAULT: Partial<Record<PartType, number>> = { rain: 0, slide: 50, hx711: 0, mpu: 0, soil: 40, sound: 10, gas: 5, flame: 0, ultrasonic: 100, light: 50, temp: 22, pir: 0, dht: 22 };

/** What a sensor can measure in the simulation: one or two values. */
export function sensorRanges(p: CPart): Range[] {
  const one = (min: number, max: number, label: string): Range[] => [{ key: 'sensor', min, max, label }];
  switch (p.type) {
    case 'pot': return [{ key: 'pot', min: 0, max: 1023, label: 'position' }];
    case 'pir': return one(0, 1, 'quelqu’un bouge');
    case 'mpu': return [...one(-90, 90, '° avant/arrière'), { key: 'sensor2', min: -90, max: 90, label: '° gauche/droite' }];
    case 'dht': return [...one(-20, 60, '°C'), { key: 'sensor2', min: 0, max: 100, label: '% d’humidité' }];
    case 'ultrasonic': return one(2, 400, 'cm');
    case 'temp': return one(-20, 60, '°C');
    case 'sound': return one(0, 100, '% de bruit');
    case 'gas': return one(0, 100, '% de gaz');
    case 'soil': return one(0, 100, '% d’humidité');
    case 'rain': return one(0, 100, '% de pluie');
    case 'slide': return one(0, 100, '% de la course');
    case 'hx711': return one(0, 5000, 'g');
    case 'flame': return one(0, 100, '% de flamme');
    case 'light': return one(0, 100, '% de lumière');
  }
  return [];
}

export { pinName, pinNumber };

/* ---------- Display module (2 digits + two 74HC595) as a custom element ---------- */
const DM_PINS = ['VCC', 'GND', 'DATA', 'CLK', 'LATCH'];
class DisplayModule extends HTMLElement {
  private seg: any = null;
  connectedCallback() {
    if (this.seg) return;
    this.innerHTML = `<div class="dm-body"><wokwi-7segment digits="2" color="red"></wokwi-7segment>
      <div class="dm-chip">2 × 74HC595</div>
      <div class="dm-pins">${DM_PINS.map((n) => `<span>${n}</span>`).join('')}</div></div>`;
    this.seg = this.querySelector('wokwi-7segment');
  }
  set values(v: number[]) {
    if (this.seg) this.seg.values = v;
  }
  get pinInfo() {
    return DM_PINS.map((name, i) => ({ name, x: 16 + i * 24, y: 106, signals: [] }));
  }
}
if (!customElements.get('ba-afficheur')) customElements.define('ba-afficheur', DisplayModule);

/* ---------- OLED 128×64 I2C (SSD1306) ---------- */
const OLED_PINS = ['GND', 'VCC', 'SCL', 'SDA'];
class OledModule extends HTMLElement {
  canvas: HTMLCanvasElement | null = null;
  connectedCallback() {
    if (this.canvas) return;
    this.innerHTML = `<div class="oled-body"><div class="oled-pins">${OLED_PINS.map((n) => `<span>${n}</span>`).join('')}</div><canvas width="128" height="64"></canvas></div>`;
    this.canvas = this.querySelector('canvas');
    this.show(new Uint8Array(1024));
  }
  /** vram: 8 pages × 128 columns, bit 0 = top pixel of the page. */
  show(vram: Uint8Array, rows = 64) {
    const ctx = this.canvas?.getContext('2d');
    if (!ctx || !this.canvas) return;
    // a 128×32 screen shows only its 32 rows (changing the height clears the canvas)
    if (this.canvas.height !== rows) this.canvas.height = rows;
    const img = ctx.createImageData(128, rows), lcd = this.getAttribute('chip') === 'st7567';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < 128; x++) {
        const on = (vram[(y >> 3) * 128 + x] >> (y & 7)) & 1;
        const i = (y * 128 + x) * 4;
        // the graphic LCD: white dots on a blue light
        img.data[i] = on ? (lcd ? 235 : 140) : lcd ? 24 : 8;
        img.data[i + 1] = on ? (lcd ? 245 : 220) : lcd ? 66 : 12;
        img.data[i + 2] = on ? 255 : lcd ? 214 : 24;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  get pinInfo() {
    return OLED_PINS.map((name, i) => ({ name, x: 46 + i * 16, y: 4, signals: [] }));
  }
}
if (!customElements.get('ba-oled')) customElements.define('ba-oled', OledModule);

/* ---------- Modules drawn here: motor + L298N, stepper + ULN2003, LED strip, relay ---------- */
function headerPins(el: HTMLElement, names: string[], x0: number, y: number, step = 10) {
  return names.map((name, i) => ({ name, x: x0 + i * step, y, signals: [] }));
}
class MotorModule extends HTMLElement {
  private rotor: HTMLElement | null = null;
  static PINS = ['ENA', 'IN1', 'IN2', '5V', 'GND'];
  connectedCallback() {
    if (this.rotor) return;
    this.innerHTML = `<div class="mod" style="width:150px;height:110px">
      <div class="mod-board" style="left:0;top:40px;width:70px;height:70px;background:#b3262b">L298N</div>
      <div class="motor-can"><div class="motor-rotor"></div></div>
      <div class="mod-pins" style="left:5px;top:96px">${MotorModule.PINS.map((n) => `<span>${n}</span>`).join('')}</div></div>`;
    this.rotor = this.querySelector('.motor-rotor');
  }
  set angle(a: number) {
    if (this.rotor) this.rotor.style.transform = `rotate(${a}deg)`;
  }
  get pinInfo() {
    return headerPins(this, MotorModule.PINS, 10, 106, 13);
  }
}
class StepperModule extends HTMLElement {
  private motor: any = null;
  static PINS = ['IN1', 'IN2', 'IN3', 'IN4', 'VCC', 'GND'];
  connectedCallback() {
    if (this.motor) return;
    this.innerHTML = `<div class="mod" style="width:150px;height:150px">
      <div class="stepper-wrap"><wokwi-stepper-motor arrow="red"></wokwi-stepper-motor></div>
      <div class="mod-board" style="left:20px;top:100px;width:110px;height:50px;background:#2a7ac0">ULN2003</div>
      <div class="mod-pins" style="left:20px;top:136px">${StepperModule.PINS.map((n) => `<span>${n}</span>`).join('')}</div></div>`;
    this.motor = this.querySelector('wokwi-stepper-motor');
  }
  set angle(a: number) {
    if (this.motor) this.motor.angle = ((a % 360) + 360) % 360;
  }
  get pinInfo() {
    return headerPins(this, StepperModule.PINS, 30, 146, 18);
  }
}
class StripModule extends HTMLElement {
  static observedAttributes = ['count', 'cols', 'zigzag'];
  attributeChangedCallback() {
    this.render();
  }
  connectedCallback() {
    if (!this.firstChild) this.render();
  }
  private render() {
    const n = Number(this.getAttribute('count') ?? 8);
    const cols = Number(this.getAttribute('cols') ?? 0);
    const pins = '<div class="mod-pins strip-pins"><span>DIN</span><span>5V</span><span>GND</span></div>';
    this.innerHTML = cols
      ? `<div class="strip matrix" style="--cols:${cols}">${'<i></i>'.repeat(n)}${pins}</div>`
      : `<div class="strip" style="width:${Math.max(60, 30 + n * 20)}px">${'<i></i>'.repeat(n)}${pins}</div>`;
  }
  setPixel(i: number, r: number, g: number, b: number) {
    const cols = Number(this.getAttribute('cols') ?? 0);
    if (cols && this.getAttribute('zigzag') === '1') {
      const row = Math.floor(i / cols);
      if (row % 2) i = row * cols + (cols - 1 - (i % cols));
    }
    const px = this.querySelectorAll('i')[i] as HTMLElement | undefined;
    if (px) px.style.background = r + g + b ? `rgb(${Math.min(255, r * 1.5 + 30)},${Math.min(255, g * 1.5 + 30)},${Math.min(255, b * 1.5 + 30)})` : '';
  }
  clear() {
    this.querySelectorAll('i').forEach((x) => ((x as HTMLElement).style.background = ''));
  }
  get pinInfo() {
    return headerPins(this, ['DIN', '5V', 'GND'], 6, 36, 10);
  }
}
class RelayModule extends HTMLElement {
  private bulb: HTMLElement | null = null;
  connectedCallback() {
    if (this.bulb) return;
    this.innerHTML = `<div class="mod" style="width:110px;height:80px">
      <div class="mod-board" style="left:0;top:0;width:60px;height:80px;background:#1f5fae">RELAIS</div>
      <div class="bulb">💡</div><div class="mod-pins" style="left:4px;top:66px"><span>IN</span><span>VCC</span><span>GND</span></div></div>`;
    this.bulb = this.querySelector('.bulb');
  }
  set on(v: boolean) {
    this.bulb?.classList.toggle('on', v);
  }
  get pinInfo() {
    return headerPins(this, ['IN', 'VCC', 'GND'], 10, 76, 16);
  }
}
/** TM1637 : 4-digit clock display with its two-wire chip (CLK, DIO). */
class Tm1637Module extends HTMLElement {
  private seg: any = null;
  connectedCallback() {
    if (this.seg) return;
    this.innerHTML = `<div class="mod" style="width:150px;height:84px">
      <div class="mod-board" style="left:0;top:0;width:150px;height:84px;background:#1c4f8a"></div>
      <wokwi-7segment digits="4" colon pins="none" color="red" style="position:absolute;left:7px;top:6px;transform:scale(.72);transform-origin:0 0"></wokwi-7segment>
      <div class="mod-pins" style="left:28px;top:70px"><span>CLK</span><span>DIO</span><span>VCC</span><span>GND</span></div></div>`;
    this.seg = this.querySelector('wokwi-7segment');
    this.seg.values = new Array(32).fill(0);
  }
  /** seg: 4 bytes (a…g, dp = bits 0 to 7); on: the display is switched on; level: brightness 0 to 7. */
  show(seg: ArrayLike<number>, on: boolean, level: number) {
    if (!this.seg) return;
    const values: number[] = [];
    for (let d = 0; d < 4; d++) for (let b = 0; b < 8; b++) values.push(on && seg[d] & (1 << b) ? 1 : 0);
    this.seg.values = values;
    // the colon is the point of the second digit ; the other model has a point after each digit
    const points = this.hasAttribute('points');
    this.seg.colon = !points;
    this.seg.colonValue = !points && on && !!(seg[1] & 0x80);
    if (!points) for (let d = 0; d < 4; d++) values[d * 8 + 7] = 0;
    this.seg.style.opacity = String(0.45 + (0.55 * level) / 7);
  }
  get pinInfo() {
    return headerPins(this, ['CLK', 'DIO', 'VCC', 'GND'], 34, 80, 16);
  }
}
/** Two more displays with a chip of their own: one or two groups of 4 digits. */
class SegBoard extends HTMLElement {
  static W = 150; static H = 84; static BG = '#7c1f2c'; static PINS = ['GND', 'VCC', 'SDA', 'SCL']; static X = 34; static STEP = 16; static SCALE = 0.72; static GROUPS = 1; static TOP = false; // the pins above the digits (parts placed under the board)
  private digits: any[] = [];
  connectedCallback() {
    if (this.digits.length) return;
    const c = this.constructor as typeof SegBoard, each = c.GROUPS > 1 ? c.W / 2 - 1 : c.W;
    this.innerHTML = `<div class="mod" style="width:${c.W}px;height:${c.H}px">
      <div class="mod-board" style="left:0;top:0;width:${c.W}px;height:${c.H}px;background:${c.BG}"></div>
      ${Array.from({ length: c.GROUPS }, (_, i) => `<wokwi-7segment digits="4"${c.GROUPS === 1 ? ' colon' : ''} pins="none" color="red" style="position:absolute;left:${6 + i * each}px;top:${c.TOP ? 24 : 6}px;transform:scale(${c.SCALE});transform-origin:0 0"></wokwi-7segment>`).join('')}
      <div class="mod-pins" style="left:${c.X - c.STEP / 2}px;top:${c.TOP ? 8 : c.H - 20}px;font-size:7px">${c.PINS.map((n) => `<span style="width:${c.STEP}px">${n}</span>`).join('')}</div></div>`;
    this.digits = Array.from(this.querySelectorAll('wokwi-7segment'));
    this.show([], false, 7);
  }
  /** cells: one byte per digit (bit 0 = A … bit 6 = G, bit 7 = the point) */
  show(cells: ArrayLike<number>, on: boolean, level: number, colon = false) {
    this.digits.forEach((e, g) => {
      e.values = Array.from({ length: 32 }, (_, i) => (on && (cells[g * 4 + (i >> 3)] ?? 0) & (1 << (i & 7)) ? 1 : 0));
      e.colon = this.digits.length === 1;
      e.colonValue = on && colon;
      e.style.opacity = String(0.4 + (0.6 * level) / 7);
    });
  }
  get values(): number[] {
    return this.digits.flatMap((e) => [...e.values]);
  }
  get pinInfo() {
    const c = this.constructor as typeof SegBoard;
    return headerPins(this, c.PINS, c.X, c.TOP ? 4 : c.H - 4, c.STEP);
  }
}
class Ht16k33Module extends SegBoard {
  static TOP = true; static X = 51;
}
class Max7219Module extends SegBoard {
  static W = 250; static H = 88; static BG = '#1d4d2b'; static PINS = ['VCC', 'GND', 'DIN', 'CS', 'CLK']; static X = 85; static STEP = 20; static SCALE = 0.61; static GROUPS = 2;
}
/** The touch controller of a TFT screen (XPT2046): on real boards, these are the T_ pins of the screen itself. */
class TouchModule extends HTMLElement {
  static PINS = ['T_CLK', 'T_CS', 'T_DIN', 'T_DO', 'T_IRQ', 'VCC', 'GND'];
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:140px;height:70px">
      <div class="mod-board" style="left:0;top:0;width:140px;height:70px;background:#7a1f2b"></div>
      <div style="position:absolute;left:8px;top:6px;color:#fff;font:700 11px sans-serif">Tactile XPT2046</div>
      <div style="position:absolute;left:8px;top:22px;color:#f3c6cc;font:9px sans-serif">touche l’écran couleur</div>
      <div class="mod-pins" style="left:6px;top:56px;font-size:6.5px">${TouchModule.PINS.map((n) => `<span style="width:18px">${n.replace('T_', '')}</span>`).join('')}</div></div>`;
  }
  get pinInfo() {
    return headerPins(this, TouchModule.PINS, 14, 66, 18);
  }
}
/** Rain sensor: a plate with tracks, and its little board. */
class RainModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:90px;height:110px"><svg width="90" height="110" viewBox="0 0 90 110">
      <rect x="5" y="30" width="80" height="78" rx="4" fill="#1b4f8c"/><path d="M12 40 h66 M12 52 h66 M12 64 h66 M12 76 h66 M12 88 h66 M12 100 h66" stroke="#d9c27a" stroke-width="3"/>
      <rect x="15" y="0" width="60" height="26" rx="3" fill="#1d3a5c"/><text x="45" y="17" fill="#cfe" font-size="8" text-anchor="middle" font-family="sans-serif">PLUIE</text></svg>
      <div class="mod-pins" style="left:18px;top:1px;font-size:7px"><span style="width:18px">VCC</span><span style="width:18px">GND</span><span style="width:18px">AO</span></div></div>`;
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'AOUT'], 26, 2, 18);
  }
}
/** Slide potentiometer: a knob that moves along a track. */
class SlideModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:160px;height:50px"><svg width="160" height="50" viewBox="0 0 160 50">
      <rect x="0" y="12" width="160" height="26" rx="4" fill="#2a2a2a"/><rect x="12" y="23" width="136" height="4" rx="2" fill="#777"/>
      <rect class="sl-knob" x="68" y="14" width="22" height="22" rx="3" fill="#d8d8d8" stroke="#888"/></svg>
      <div class="mod-pins" style="left:40px;top:38px;font-size:7px"><span style="width:26px">VCC</span><span style="width:26px">GND</span><span style="width:26px">AO</span></div></div>`;
  }
  set level(pc: number) {
    this.querySelector('.sl-knob')?.setAttribute('x', String(12 + (Math.max(0, Math.min(100, pc)) / 100) * 114));
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'AOUT'], 50, 46, 26);
  }
}
/** HX711 and its load cell: weighs things (the weight is chosen with the slider in the simulation). */
class Hx711Module extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:150px;height:90px"><svg width="150" height="90" viewBox="0 0 150 90">
      <rect x="0" y="40" width="150" height="14" rx="2" fill="#b8bec6"/><rect x="40" y="18" width="70" height="20" rx="3" fill="#6b7280"/>
      <rect x="90" y="58" width="56" height="30" rx="3" fill="#7a1f2b"/><text x="118" y="76" fill="#fff" font-size="8" text-anchor="middle" font-family="sans-serif">HX711</text>
      <text x="75" y="32" fill="#fff" font-size="9" text-anchor="middle" font-family="sans-serif" class="hx-w">0 g</text></svg>
      <div class="mod-pins" style="left:4px;top:76px;font-size:7px"><span style="width:20px">VCC</span><span style="width:20px">GND</span><span style="width:20px">DT</span><span style="width:20px">SCK</span></div></div>`;
  }
  set weight(g: number) {
    const t = this.querySelector('.hx-w');
    if (t) t.textContent = `${g} g`;
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'DT', 'SCK'], 12, 86, 20);
  }
}
/** RC522 badge reader with 3 badges next to it: click one to put it on the reader, click again to take it off. */
export const RFID_BADGES: [string, string, string][] = [['A1 B2 C3 D4', '🔵', 'porte-clés bleu'], ['12 34 56 78', '⬜', 'carte blanche'], ['DE AD BE EF', '🔴', 'badge rouge']];
class RfidModule extends HTMLElement {
  static PINS = ['SDA', 'SCK', 'MOSI', 'MISO', 'RST', 'GND', '3.3V'];
  badge: string | null = null;
  get pinInfo() {
    return headerPins(this, RfidModule.PINS, 14, 138, 27);
  }
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:190px;height:140px">
      <div class="mod-board" style="left:0;top:0;width:190px;height:140px;background:#1f4fa3"></div>
      <div style="position:absolute;left:8px;top:4px;color:#fff;font:700 10px sans-serif">RC522 · RFID 13,56 MHz</div>
      <div class="rfid-zone" style="position:absolute;left:50px;top:20px;width:90px;height:56px;border:2px dashed #9cc3ff;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#cfe2ff;font:9px sans-serif;text-align:center">pose un badge ici</div>
      <div class="rfid-badges" style="position:absolute;left:26px;top:82px;width:138px;display:flex;gap:3px;justify-content:center">${RFID_BADGES.map(([id, ic, n]) => `<button data-uid="${id}" title="${n} : ${id}" style="font-size:13px;padding:0 5px">${ic}</button>`).join('')}</div>
      <div class="mod-pins" style="left:1px;top:124px">${RfidModule.PINS.map((n) => `<span style="width:27px;font-size:7px">${n}</span>`).join('')}</div></div>`;
    const bx = this.querySelector<HTMLElement>('.rfid-badges')!;
    for (const ev of ['pointerdown', 'keydown']) bx.addEventListener(ev, (e) => e.stopPropagation());
    bx.addEventListener('click', (e) => {
      e.stopPropagation();
      const uid = (e.target as HTMLElement).closest<HTMLElement>('[data-uid]')?.dataset.uid;
      if (!uid) return;
      this.badge = this.badge === uid ? null : uid;
      const b = RFID_BADGES.find((x) => x[0] === this.badge);
      this.querySelector('.rfid-zone')!.innerHTML = b ? `<span style="font-size:22px">${b[1]}</span><br>${b[0]}` : 'pose un badge ici';
      this.dispatchEvent(new CustomEvent('rfid-badge', { detail: this.badge }));
    });
  }
}
/** Bluetooth module HC-05 with a little phone next to it: type a message to send it to the program. */
class BtModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod bt-mod" style="width:150px;height:130px">
      <div class="mod-board" style="left:0;top:0;width:150px;height:130px;background:#0b3d6e"></div>
      <div style="position:absolute;left:8px;top:4px;color:#fff;font:700 10px sans-serif">HC-05 · 📱 téléphone</div>
      <div class="bt-log" style="position:absolute;left:6px;top:20px;width:136px;height:68px;overflow:auto;background:#061b30;border-radius:4px;font:9px monospace;color:#bfe3ff;padding:2px 4px;box-sizing:border-box"></div>
      <form class="bt-form" style="position:absolute;left:6px;top:92px;width:138px;display:flex;gap:2px"><input class="bt-in" placeholder="message…" style="flex:1;min-width:0;font-size:9px;padding:1px 3px"><button style="font-size:9px;padding:0 4px">➤</button></form>
      <div class="mod-pins" style="left:20px;top:116px"><span>VCC</span><span>GND</span><span>TXD</span><span>RXD</span></div></div>`;
    const form = this.querySelector('form')!;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = this.querySelector<HTMLInputElement>('.bt-in')!;
      if (!input.value) return;
      this.dispatchEvent(new CustomEvent('bt-send', { detail: input.value }));
      this.log('📱 ' + input.value);
      input.value = '';
    });
    for (const ev of ['pointerdown', 'keydown', 'click']) form.addEventListener(ev, (e) => e.stopPropagation());
  }
  log(text: string) {
    const l = this.querySelector<HTMLElement>('.bt-log');
    if (!l) return;
    const d = document.createElement('div');
    d.textContent = text;
    l.appendChild(d);
    while (l.childElementCount > 30) l.firstElementChild!.remove();
    l.scrollTop = l.scrollHeight;
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'TXD', 'RXD'], 30, 126, 28);
  }
}
/** The MPU6050 accelerometer and gyroscope (I2C): it feels tilts and shakes. */
class MpuModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:80px;height:70px"><svg width="80" height="70" viewBox="0 0 80 70">
      <rect x="0" y="0" width="80" height="70" rx="5" fill="#1f4fa0"/><rect x="28" y="22" width="22" height="22" rx="2" fill="#222"/>
      <text x="40" y="58" fill="#cfe0ff" font-size="8" text-anchor="middle" font-family="sans-serif">MPU-6050</text>
      <path d="M8 40 h14 M22 40 l-4 -3 M22 40 l-4 3 M8 40 v-14 M8 26 l-3 4 M8 26 l3 4" stroke="#fff" fill="none"/>
      <text x="25" y="43" fill="#fff" font-size="6">X</text><text x="6" y="23" fill="#fff" font-size="6">Y</text></svg>
      <div class="mod-pins" style="left:6px;top:2px;font-size:7px"><span style="width:17px">VCC</span><span style="width:17px">GND</span><span style="width:17px">SCL</span><span style="width:17px">SDA</span></div></div>`;
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'SCL', 'SDA'], 13, 2, 17);
  }
}
/** A soil moisture sensor: a fork to push into the soil. */
class SoilModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:70px;height:150px"><svg width="70" height="150" viewBox="0 0 70 150">
      <rect x="5" y="0" width="60" height="40" rx="4" fill="#1d5c3a"/><text x="35" y="24" fill="#d6f5df" font-size="9" text-anchor="middle" font-family="sans-serif">SOL</text>
      <path d="M12 40 V132 L20 146 L28 132 V40 Z M42 40 V132 L50 146 L58 132 V40 Z" fill="#c9a25a" stroke="#8a6a2e"/>
      <path d="M15 60 h10 M15 80 h10 M15 100 h10 M45 60 h10 M45 80 h10 M45 100 h10" stroke="#8a6a2e"/></svg>
      <div class="mod-pins" style="left:10px;top:2px;font-size:7px"><span style="width:17px">VCC</span><span style="width:17px">GND</span><span style="width:17px">AO</span></div></div>`;
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'GND', 'AOUT'], 17, 2, 17);
  }
}
/** The infrared receiver with its remote control next to it (click the remote's keys in the simulation). */
class IrModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:180px;height:225px">
      <wokwi-ir-receiver style="position:absolute;left:0;top:0"></wokwi-ir-receiver>
      <div style="position:absolute;left:70px;top:0;width:106px;height:221px"><wokwi-ir-remote style="display:block;transform:scale(.7);transform-origin:0 0"></wokwi-ir-remote></div></div>`;
  }
  get remote(): HTMLElement | null {
    return this.querySelector('wokwi-ir-remote');
  }
  get pinInfo() {
    return (this.querySelector('wokwi-ir-receiver') as any)?.pinInfo ?? [];
  }
}
/** DFPlayer Mini: plays the MP3 files of its micro SD card. The screen shows what it was told to do. */
class DfPlayerModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    this.innerHTML = `<div class="mod" style="width:130px;height:96px">
      <div class="mod-board" style="left:0;top:0;width:130px;height:96px;background:#1d3557"></div>
      <div class="df-sd" style="position:absolute;left:8px;top:8px;width:34px;height:26px;background:#bbb;border-radius:3px;font:9px sans-serif;color:#333;text-align:center;line-height:26px">SD</div>
      <div class="df-spk" style="position:absolute;left:50px;top:6px;font-size:22px">🔈</div>
      <div class="df-txt" style="position:absolute;left:6px;top:40px;width:118px;font:10px monospace;color:#cfe;white-space:nowrap;overflow:hidden">arrêté</div>
      <div class="mod-pins" style="left:30px;top:80px"><span>VCC</span><span>RX</span><span>GND</span></div></div>`;
  }
  show(text: string, playing: boolean) {
    const t = this.querySelector<HTMLElement>('.df-txt');
    const s = this.querySelector<HTMLElement>('.df-spk');
    if (t) t.textContent = text;
    if (s) s.textContent = playing ? '🔊' : '🔈';
  }
  get pinInfo() {
    return headerPins(this, ['VCC', 'RX', 'GND'], 36, 92, 16);
  }
}
/** A module made by the user: a board of its colour with its name and pins along the bottom. */
class CustomModule extends HTMLElement {
  static observedAttributes = ['label', 'color', 'pins'];
  attributeChangedCallback() {
    this.render();
  }
  connectedCallback() {
    if (!this.firstChild) this.render();
  }
  private names() {
    return (this.getAttribute('pins') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  }
  private render() {
    const pins = this.names();
    const w = Math.max(90, pins.length * 12 + 20);
    const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    this.innerHTML = `<div class="mod custom-mod" style="width:${w}px;height:70px;background:${esc(this.getAttribute('color') ?? '#3a6ea5')}">
      <div class="custom-label">${esc(this.getAttribute('label') ?? 'Module')}</div>
      <div class="custom-pins">${pins.map((n, i) => `<span style="left:${10 + i * 12}px">${esc(n)}</span>`).join('')}</div></div>`;
    this.style.width = w + 'px';
  }
  get pinInfo() {
    return this.names().map((name, i) => ({ name, x: 14 + i * 12, y: 66, signals: [] }));
  }
}
for (const [tag, cls] of [['ba-module', CustomModule], ['ba-rfid', RfidModule], ['ba-moteur', MotorModule], ['ba-pasapas', StepperModule], ['ba-ruban', StripModule], ['ba-relais', RelayModule], ['ba-tm1637', Tm1637Module], ['ba-ht16k33', Ht16k33Module], ['ba-max7219', Max7219Module], ['ba-ir', IrModule], ['ba-tactile', TouchModule], ['ba-sol', SoilModule], ['ba-mpu', MpuModule], ['ba-bluetooth', BtModule], ['ba-pluie', RainModule], ['ba-glissiere', SlideModule], ['ba-balance', Hx711Module], ['ba-dfplayer', DfPlayerModule]] as const) {
  if (!customElements.get(tag)) customElements.define(tag, cls as any);
}

/* ---------- Breadboard (30 columns, 2 × 5 rows, 2 power rails top and bottom) ---------- */
const BB_ROWS: [string, number][] = [['tn', 10], ['tp', 20], ['a', 40], ['b', 50], ['c', 60], ['d', 70], ['e', 80], ['f', 100], ['g', 110], ['h', 120], ['i', 130], ['j', 140], ['bp', 162], ['bn', 172]];
const BB_PINS = BB_ROWS.flatMap(([r, y]) => Array.from({ length: 30 }, (_, i) => ({ name: r + (i + 1), x: 15 + i * 10, y, signals: [] })));
class Breadboard extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    const holes = BB_PINS.map((p) => `<rect x="${p.x - 2}" y="${p.y - 2}" width="4" height="4" rx="1"/>`).join('');
    this.innerHTML = `<svg width="320" height="182" viewBox="0 0 320 182"><rect width="320" height="182" rx="6" fill="#f3f1ea" stroke="#cfcab8"/>
      <rect x="0" y="86" width="320" height="8" fill="#e2dfd3"/>
      <line x1="8" y1="5" x2="312" y2="5" stroke="#3a6fd8"/><line x1="8" y1="25" x2="312" y2="25" stroke="#d8443a"/>
      <line x1="8" y1="157" x2="312" y2="157" stroke="#d8443a"/><line x1="8" y1="177" x2="312" y2="177" stroke="#3a6fd8"/>
      <text x="3" y="13" font-size="8" fill="#3a6fd8">–</text><text x="3" y="23" font-size="8" fill="#d8443a">+</text>
      <text x="3" y="165" font-size="8" fill="#d8443a">+</text><text x="3" y="175" font-size="8" fill="#3a6fd8">–</text>
      <g fill="#555">${holes}</g></svg>`;
  }
  get pinInfo() {
    return BB_PINS;
  }
}
if (!customElements.get('ba-breadboard')) customElements.define('ba-breadboard', Breadboard);
const bbGroup = (name: string) => {
  const m = /^(tn|tp|bp|bn|[a-j])(\d+)$/.exec(name)!;
  if (m[1].length === 2) return m[1]; // a whole rail is one strip
  return (m[1] <= 'e' ? 'L' : 'H') + m[2]; // a-e or f-j of a column
};

/* ---------- Friendly pin descriptions ---------- */
export function describePin(circuit: Circuit, ref: string): string {
  const [id, pin] = splitRef(ref);
  if (id === UNO) {
    if (pin.startsWith('GND')) return 'Arduino : GND (–)';
    if (pin === '5V') return 'Arduino : 5V (+)';
    if (pin === '3.3V' || pin === '3V3') return 'Arduino : 3,3V';
    if (pin === 'VIN') return onEsp() ? `${espName()} : VIN (5 V de l’USB)` : 'Arduino : VIN';
    if (pin === board.sdaPin && pin !== pinName(board.sda)) return `Arduino : SDA (= ${pinName(board.sda)}, pour les écrans I2C)`;
    if (pin === board.sclPin && pin !== pinName(board.scl)) return `Arduino : SCL (= ${pinName(board.scl)}, pour les écrans I2C)`;
    if (pin.startsWith('5V')) return 'Arduino : 5V (+)';
    const n = pinNumber(pin.replace(/\.2$/, ''));
    if (n !== null) {
      const extra = onEsp() && n >= A ? (board.analogOnly.includes(n) ? ' (analogique, entrée seulement)' : ' (analogique)') : n === board.sda ? ' = SDA' : n === board.scl ? ' = SCL' : board.analogOnly.includes(n) ? ' (analogique seulement)' : n >= A ? ' (analogique)' : board.pwm.has(n) ? ' (PWM ~)' : '';
      return `Arduino : broche ${pinName(n)}${extra}`;
    }
    return 'Arduino : ' + pin;
  }
  const part = circuit.parts.find((p) => p.id === id);
  if (part?.type === 'breadboard') {
    const g = bbGroup(pin);
    const col = pin.replace(/^\D+/, '');
    if (g.length === 2) return `Plaque d’essai : rail ${g[1] === 'p' ? '+' : '–'} du ${g[0] === 't' ? 'haut' : 'bas'} (toute la ligne est reliée)`;
    return `Plaque d’essai : trou ${pin} (relié à ${g[0] === 'L' ? 'a' : 'f'}${col}…${g[0] === 'L' ? 'e' : 'j'}${col})`;
  }
  const who = part ? partLabel(circuit, part) : id;
  const d: Record<string, string> = {
    'led:A': 'anode + (patte longue)', 'led:C': 'cathode – (patte courte)',
    'resistor:1': 'patte 1', 'resistor:2': 'patte 2',
    'button:1.l': 'patte 1 (gauche)', 'button:1.r': 'patte 1 (droite)', 'button:2.l': 'patte 2 (gauche)', 'button:2.r': 'patte 2 (droite)',
    'buzzer:1': '– (moins)', 'buzzer:2': '+ (plus)',
    'pot:GND': 'GND (–)', 'pot:SIG': 'curseur (signal)', 'pot:VCC': 'VCC (+5V)',
    'servo:PWM': 'signal (fil orange)', 'servo:V+': '+5V (fil rouge)', 'servo:GND': 'GND (fil marron)',
    'ultrasonic:TRIG': 'TRIG (déclencheur)', 'ultrasonic:ECHO': 'ECHO (retour)',
    'rgb:R': 'rouge', 'rgb:G': 'vert', 'rgb:B': 'bleu', 'rgb:COM': 'commune (–, vers GND)',
    'motor:ENA': 'ENA (vitesse, broche ~)', 'motor:IN1': 'IN1 (sens)', 'motor:IN2': 'IN2 (sens)',
    'strip:DIN': 'DIN (données)', 'pir:OUT': 'OUT (mouvement)', 'encoder:CLK': 'CLK (rotation A)', 'encoder:DT': 'DT (rotation B)', 'encoder:SW': 'SW (appui)', 'dht:SDA': 'DATA (données)', 'dht:NC': 'non utilisée',
    'joystick:VERT': 'VERT (haut/bas)', 'joystick:HORZ': 'HORZ (gauche/droite)', 'joystick:SEL': 'SEL (appui)',
    'relay:IN': 'IN (commande)', 'rtc:SQW': 'SQW (non utilisée)',
    'light:AO': 'AO (sortie analogique)', 'ir:DAT': 'DAT (signal reçu)', 'dfplayer:RX': 'RX (ordres reçus de l’Arduino)', 'sd:CS': 'CS (sélection)', 'sd:DI': 'DI (données reçues, MOSI)', 'sd:DO': 'DO (données envoyées, MISO)', 'sd:SCK': 'SCK (horloge SPI)', 'sd:CD': 'CD (non utilisée)', 'tft:CS': 'CS (sélection)', 'tft:RST': 'RST (reset)', 'tft:D/C': 'D/C (commande ou donnée)', 'tft:MOSI': 'MOSI (données SPI)', 'tft:SCK': 'SCK (horloge SPI)', 'tft:LED': 'LED (rétroéclairage)', 'sound:AOUT': 'AOUT (niveau analogique)', 'gas:AOUT': 'AOUT (niveau analogique)', 'flame:AOUT': 'AOUT (niveau analogique)', 'light:DO': 'DO (non utilisée)', 'temp:OUT': 'OUT (sortie analogique)',
  };
  return `${who} : ${d[(part?.type ?? '') + ':' + pin] ?? pin}`;
}

export function partLabel(circuit: Circuit, part: CPart): string {
  if (part.name) return part.name;
  if (part.custom) return part.custom.label;
  let base = part.type === 'oled' && part.oledChip === 'st7567' ? 'Écran LCD graphique' : part.type === 'tm1637' && part.digits === 6 ? 'Afficheur 6 chiffres' : TYPE_NAMES[part.type];
  if (part.type === 'led' || part.type === 'button') {
    const c = (part.type === 'led' ? COLOR_F : COLOR_M)[part.color ?? ''] ?? '';
    if (c) base += ' ' + c;
  }
  if (part.type === 'resistor') base += ' ' + formatOhms(part.value ?? 220);
  const same = circuit.parts.filter((p) => p.type === part.type && partLabelBase(p) === partLabelBase(part));
  if (same.length > 1 && part.type !== 'resistor') base += ' ' + (same.indexOf(part) + 1);
  return base;
}
const partLabelBase = (p: CPart) => p.type + ':' + (p.color ?? '') + ':' + (p.value ?? '');
/** Forward voltage of a LED by colour (V). */
export const ledVoltage = (color?: string) => ({ red: 2.0, orange: 2.1, yellow: 2.1, green: 2.2, blue: 3.0, white: 3.0 } as Record<string, number>)[color ?? 'red'] ?? 2.0;
export const ledCurrent = (color: string | undefined, ohms: number, supply = onEsp() ? 3.3 : 5) => (Math.max(0, supply - ledVoltage(color)) / ohms) * 1000;
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** Smallest standard (E12) resistor giving at most the wanted current. */
export function suggestResistor(color?: string, mA = onEsp() ? 8 : 15, supply = onEsp() ? 3.3 : 5): number {
  const exact = (supply - ledVoltage(color)) / (mA / 1000);
  for (let dec = 1; dec <= 1e6; dec *= 10) for (const v of E12) if (v * dec >= exact) return v * dec;
  return 1e6;
}
export const formatOhms = (v: number) => (v >= 1000 ? `${v / 1000} kΩ`.replace('.', ',') : `${v} Ω`);

export const splitRef = (ref: string): [string, string] => {
  const i = ref.indexOf(':');
  return [ref.slice(0, i), ref.slice(i + 1)];
};

/* ---------- Netlist ---------- */
class Nets {
  private parent = new Map<string, string>();
  find(a: string): string {
    let p = this.parent.get(a) ?? a;
    if (p !== a) {
      p = this.find(p);
      this.parent.set(a, p);
    }
    return p;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

type Signal = number | 'GND' | '5V' | '3.3V' | 'VIN';

/** What the Arduino puts on the net of a pin: GND, 5V, a pin number… (for the multimeter). */
export function netSignals(c: Circuit, ref: string): { sigs: Signal[]; viaResistor: boolean } {
  const { nets, sigOf } = buildNets(c);
  const direct = sigOf(ref);
  if (direct.length) return { sigs: direct, viaResistor: false };
  // Nothing direct: look on the other side of a resistor (LED → 220 Ω → pin)
  const root = nets.find(ref);
  for (const r of c.parts.filter((p) => p.type === 'resistor')) {
    for (const [x, y] of [['1', '2'], ['2', '1']]) {
      if (nets.find(`${r.id}:${x}`) === root) {
        const other = sigOf(`${r.id}:${y}`);
        if (other.length) return { sigs: other, viaResistor: true };
      }
    }
  }
  return { sigs: [], viaResistor: false };
}

/** Parts that take a lot of current: fed by the power supply when there is one. */
const HUNGRY: PartType[] = ['servo', 'strip', 'stepper'];
/** Parts whose 5 V comes from a power supply, not from the board. */
export function fedApart(c: Circuit): Set<string> {
  const out = new Set<string>(), alims = c.parts.filter((p) => p.type === 'alim');
  if (!alims.length) return out;
  const { nets } = buildNets(c);
  const roots = new Set(alims.flatMap((p) => ['5V', '3.3V'].map((v) => nets.find(`${p.id}:${v}`))));
  for (const v of ['5V', '3.3V']) roots.delete(nets.find(`${UNO}:${v}`));
  for (const p of c.parts) if (p.type !== 'alim' && p.type !== 'breadboard' && partPins(p).some((x) => roots.has(nets.find(`${p.id}:${x}`)))) out.add(p.id);
  return out;
}
function buildNets(c: Circuit) {
  const nets = new Nets();
  for (const g of board.gnd) nets.union(`${UNO}:GND.1`, `${UNO}:${g}`);
  for (const v of board.v5) nets.union(`${UNO}:5V`, `${UNO}:${v}`);
  for (const [x, y] of board.aliases) nets.union(`${UNO}:${x}`, `${UNO}:${y}`);
  for (const p of c.parts) {
    if (p.type === 'alim') nets.union(`${p.id}:GND`, `${p.id}:GND.2`);
    if (p.type === 'button') {
      nets.union(`${p.id}:1.l`, `${p.id}:1.r`);
      nets.union(`${p.id}:2.l`, `${p.id}:2.r`);
    }
  }
  for (const p of c.parts) {
    if (p.type !== 'breadboard') continue;
    const first = new Map<string, string>();
    for (const h of BB_PINS) {
      const g = bbGroup(h.name);
      if (!first.has(g)) first.set(g, h.name);
      else nets.union(`${p.id}:${first.get(g)}`, `${p.id}:${h.name}`);
    }
  }
  for (const [x, y] of c.links ?? []) nets.union(x, y);
  for (const w of c.wires) nets.union(w.a, w.b);
  // Signals present on each net (from Arduino pins)
  const unoPins = ['GND.1', '5V', '3.3V', ...boardPins().map((n) => silk(pinName(n)))];
  const signals = new Map<string, Signal[]>();
  for (const pin of unoPins) {
    const root = nets.find(`${UNO}:${pin}`);
    const sig: Signal = pin === 'GND.1' ? 'GND' : pin === '5V' ? '5V' : pin === '3.3V' ? '3.3V' : pinNumber(pin)!;
    if (!signals.has(root)) signals.set(root, []);
    signals.get(root)!.push(sig);
  }
  // a power supply gives 5 V and 3.3 V too; its GND is a true GND only when it is joined to the one of the board
  for (const p of c.parts) if (p.type === 'alim') for (const v of ['5V', '3.3V'] as const) {
    const root = nets.find(`${p.id}:${v}`), list = signals.get(root) ?? [];
    if (!list.includes(v)) signals.set(root, [...list, v]);
  }
  // Only nets that actually have a wire count as "connected" (an Arduino pin is its own net otherwise).
  const wired = new Set<string>();
  for (const w of c.wires) {
    wired.add(nets.find(w.a));
  }
  const raw = (ref: string): Signal[] => signals.get(nets.find(ref)) ?? [];
  // ESP32: a part marked « 5V » is fed with 3.3 V, except those that need 5 V. « VIN »: 5 V where it must not be.
  const sigOf = (ref: string): Signal[] => {
    const list = raw(ref);
    if (!onEsp()) return list;
    const type = c.parts.find((p) => p.id === splitRef(ref)[0])?.type ?? '';
    if (ESP_5V.has(type)) return ['lcd', 'ultrasonic'].includes(type) && list.includes('3.3V') ? [...list, '5V'] : list;
    return list.flatMap((x): Signal[] => (x === '3.3V' ? ['3.3V', '5V'] : x === '5V' ? ['VIN'] : [x]));
  };
  return { nets, sigOf, wired, raw };
}

/** A name for each net, for the schematic: D9, A0, 5V, GND, or N1, N2… between parts. */
export function netLabels(c: Circuit, refs: string[]): Map<string, string> {
  const { nets, raw: sigOf } = buildNets(c);
  const members = new Map<string, number>();
  for (const r of refs) members.set(nets.find(r), (members.get(nets.find(r)) ?? 0) + 1);
  const names = new Map<string, string>();
  let n = 0;
  const out = new Map<string, string>();
  for (const r of refs) {
    const root = nets.find(r);
    if (!names.has(root)) {
      const sig = sigOf(r);
      const d = sig.find((x) => typeof x === 'number') as number | undefined;
      names.set(root, sig.includes('GND') ? 'GND' : sig.includes('5V') ? '5V' : sig.includes('3.3V') ? '3,3V' : d !== undefined ? (d >= A || onEsp() ? pinName(d) : 'D' + d) : (members.get(root) ?? 0) > 1 ? 'N' + ++n : '');
    }
    out.set(r, names.get(root)!);
  }
  return out;
}

/** Pins of a part, in drawing order (without needing its element). */
/** LCD à 16 broches branché directement : RS, E et D4 à D7 sur des broches numériques (D0 à D3 ne servent pas en mode 4 bits). */
const LCD_PARALLELE: Record<string, Need> = {
  // V0 au GND = contraste maximal ; pour le régler, un potentiomètre de 10 kΩ entre 5V et GND, curseur sur V0
  VSS: 'GND', VDD: '5V', V0: 'GND', RS: 'digital', RW: 'GND', E: 'digital', D4: 'digital', D5: 'digital', D6: 'digital', D7: 'digital', A: '5V', K: 'GND',
};
/** A 16-pin LCD whose backlight (A) is on a ~ pin: its brightness can be set by the program. */
const LCD_PARALLELE_DIM: Record<string, Need> = { ...LCD_PARALLELE, A: 'pwm' };
const TFT_ST7789: Record<string, Need> = { GND: 'GND', VCC: '3.3V', SCK: 'sck', MOSI: 'mosi', RST: 'digital', 'D/C': 'digital', CS: 'digital' };
const specOf = (p: CPart) =>
  p.type === 'lcd' && p.lcdBus === 'parallele' ? { ...(p.lcdDim ? LCD_PARALLELE_DIM : LCD_PARALLELE), ...(p.lcdContrast ? { V0: 'pwm' as Need } : {}) }
  : p.type === 'oled' && p.oledChip === 'st7567' ? { ...MODULES.oled!, VCC: '3.3V' as Need }
  : p.type === 'tft' && p.tftChip === 'st7789' ? TFT_ST7789 : p.type === 'tft' && p.tftChip === 'st7735' ? { ...MODULES.tft!, LED: '3.3V' as Need }
  : p.type === 'seg7' && p.anode ? { ...MODULES.seg7!, 'COM.1': '5V' as Need } : MODULES[p.type];

/** Where each pin of the simple parts must go (the modules use their spec), with a note for the reader. */
const PIN_NEEDS: Partial<Record<PartType, Record<string, [Need, string?]>>> = {
  led: { A: ['digital', 'par une résistance de 220 Ω'], C: ['GND'] },
  rgb: { R: ['pwm', 'par une résistance de 220 Ω'], G: ['pwm', 'par une résistance de 220 Ω'], B: ['pwm', 'par une résistance de 220 Ω'], COM: ['GND'] },
  button: { '1.l': ['digital'], '2.l': ['GND'] },
  buzzer: { '2': ['digital'], '1': ['GND'] },
  pot: { VCC: ['5V'], SIG: ['analog'], GND: ['GND'] },
  display: { VCC: ['5V'], GND: ['GND'], DATA: ['digital'], CLK: ['digital'], LATCH: ['digital'] },
};
const PIN_LABEL: Record<string, string> = { A: 'A (patte longue, +)', C: 'C (patte courte, −)', '1.l': 'patte 1', '2.l': 'patte 2' };

/** What each pin of a part must reach. */
export const pinNeeds = (p: CPart): Record<string, Need> =>
  PIN_NEEDS[p.type] ? Object.fromEntries(Object.entries(PIN_NEEDS[p.type]!).map(([k, v]) => [k, v[0]])) : p.type === 'alim' ? { '5V': '5V', '3.3V': '3.3V', GND: 'GND', 'GND.2': 'GND' } : specOf(p) ?? {};
/** The I2C pins that a program written by hand chooses: « Wire.begin(4, 15) » on an ESP32. */
let bus: { sda: number; scl: number } | undefined;
export const setBus = (b: typeof bus) => (bus = b);
/** For each pin of a part: where it is wired now, where it must go, and whether that is right. */
export function wiringGuide(c: Circuit, p: CPart): { pin: string; raw: string; now: string; need: string; ok: boolean }[] {
  const spec: Record<string, [Need, string?]> = PIN_NEEDS[p.type] ?? Object.fromEntries(Object.entries(specOf(p) ?? {}).map(([k, v]) => [k, [v]]));
  return partPins(p)
    .filter((pin) => spec[pin])
    .map((pin) => {
      const [need, note] = spec[pin];
      const { sigs, viaResistor } = netSignals(c, `${p.id}:${pin}`);
      const d = sigs.find((x) => typeof x === 'number') as number | undefined;
      const ok =
        need === 'GND' ? sigs.includes('GND') :
        need === '5V' ? sigs.includes('5V') || sigs.includes('3.3V') :
        need === 'fort' ? sigs.includes(onEsp() ? 'VIN' : '5V') :
        need === '3.3V' ? sigs.includes('3.3V') :
        need === 'analog' ? d !== undefined && d >= A :
        need === 'pwm' ? d !== undefined && board.pwm.has(d) :
        need === 'sda' ? d === (bus?.sda ?? board.sda) :
        need === 'scl' ? d === (bus?.scl ?? board.scl) :
        need === 'mosi' ? d === board.mosi :
        need === 'miso' ? d === board.miso :
        need === 'sck' ? d === board.sck : d !== undefined;
      const segNote = p.type === 'seg7' && need === 'digital' ? ' par une résistance de 220 Ω' : p.type === 'seg4' && !pin.startsWith('DIG') ? ' par une résistance de 1 kΩ' : '';
      const lcdNote = segNote || (p.type === 'lcd' && pin === 'V0' && need === 'GND' ? ' par une résistance de 1 à 2,2 kΩ (sinon toutes les cases s’allument et le texte se voit mal)' : '');
      const label = p.type === 'buzzer' ? (pin === '2' ? '+' : '−') : p.type === 'led' || p.type === 'button' ? PIN_LABEL[pin] ?? pin : pin;
      const now = sigs.length ? sigs.map((x) => (typeof x === 'number' ? pinName(x) : x)).join(', ') + (viaResistor ? ' (par une résistance)' : '') : 'rien';
      return { pin: label, raw: pin, now, need: needText(need, p.type) + (note ? ' ' + note : '') + lcdNote, ok };
    });
}

export function partPins(p: CPart): string[] {
  const fixed: Partial<Record<PartType, string[]>> = {
    led: ['A', 'C'], resistor: ['1', '2'], button: ['1.l', '2.l'], buzzer: ['2', '1'], pot: ['VCC', 'SIG', 'GND'],
    display: DM_PINS, oled: OLED_PINS, rgb: ['R', 'G', 'B', 'COM'], alim: ['5V', 'GND', '3.3V', 'GND.2'],
  };
  if (p.type === 'custom') return p.custom?.pins ?? [];
  return fixed[p.type] ?? Object.keys(specOf(p) ?? {});
}

/** What can damage an ESP32 or stop it from starting. */
const ESP_INPUTS = new Set<PartType>(['button', 'pir', 'encoder', 'keypad', 'ir', 'dht', 'ultrasonic', 'hx711']);
function espChecks(c: Circuit, k: { raw: (ref: string) => Signal[]; isWired: (ref: string) => boolean; push: (l: Issue['level'], p: CPart | undefined, text: string, fixes?: Issue['fixes']) => void; label: (p: CPart) => string; fixWire: (p: CPart, pin?: number) => Issue['fixes'] }) {
  const { nets } = buildNets(c);
  const pinsOf = (p: CPart) => partPins(p).flatMap((x) => { const n = k.raw(`${p.id}:${x}`).find((y) => typeof y === 'number') as number | undefined; return n === undefined ? [] : [{ x, n }]; });
  for (const p of c.parts) {
    if (p.type === 'breadboard' || p.type === 'resistor') continue;
    const pins = pinsOf(p), fed = partPins(p).some((x) => k.raw(`${p.id}:${x}`).includes('5V'));
    // through a resistor, for the LEDs
    if (p.type === 'led' || p.type === 'rgb')
      for (const r of c.parts.filter((q) => q.type === 'resistor'))
        for (const [a, b] of [['1', '2'], ['2', '1']])
          if (partPins(p).some((x) => nets.find(`${p.id}:${x}`) === nets.find(`${r.id}:${a}`))) for (const n of k.raw(`${r.id}:${b}`)) if (typeof n === 'number') pins.push({ x: '', n });
    if (['led', 'rgb', 'button', 'buzzer'].includes(p.type)) {
      const bad = pins.find((y) => board.analogOnly.includes(y.n));
      if (bad) k.push('error', p, `${k.label(p)} : la broche ${pinName(bad.n)} de l’${espName()} est une entrée seulement${p.type === 'button' ? ', sans résistance interne : le bouton ne marchera pas bien' : ', elle ne peut rien allumer'}. Choisis une autre broche.`, k.fixWire(p));
    }
    if (fed && p.type === 'button') k.push('error', p, `${k.label(p)} : 5 V sur une broche de l’${espName()} peut l’abîmer (3,3 V au plus). Relie le bouton au GND.`, k.fixWire(p));
    if (fed && p.type === 'ultrasonic') k.push('warn', p, `${k.label(p)} : ECHO renvoie 5 V, trop pour l’${espName()}. Mets une résistance de 1 kΩ entre ECHO et la broche, et une de 2 kΩ entre la broche et le GND. Ou prends un HC-SR04P, alimenté en 3V3.`);
    if (fed && p.type === 'gas') k.push('warn', p, `${k.label(p)} : sa sortie peut monter à 5 V, trop pour l’${espName()}. Mets une résistance de 1 kΩ entre AOUT et la broche, et une de 2 kΩ entre la broche et le GND.`);
    if (fed && p.type === 'lcd' && p.lcdBus !== 'parallele') k.push('info', p, `${k.label(p)} : le module I2C en 5 V tire SDA et SCL vers 5 V. Pour bien faire, mets un convertisseur de niveau (3,3 V ↔ 5 V). Si le texte reste lisible, tu peux aussi l’alimenter en 3V3.`);
    if (p.type === 'strip' && chip() === '8266' && pins.some((y) => y.n === 0)) k.push('error', p, `${k.label(p)} est sur D0 : cette broche est trop lente pour un ruban. Choisis une autre broche.`, k.fixWire(p));
    if (ESP_INPUTS.has(p.type)) {
      const boot = pins.find((y) => board.esp!.boot.includes(y.n));
      if ((p.type === 'ir' || p.type === 'encoder') && chip() === '8266' && pins.some((y) => y.n === 0)) k.push('error', p, `${k.label(p)} est sur D0 : cette broche ne peut pas prévenir le programme. Choisis une autre broche.`, k.fixWire(p));
      if (p.type === 'button' && chip() === '8266' && pins.some((y) => y.n === 0)) k.push('error', p, `${k.label(p)} est sur D0 : cette broche n’a pas de résistance interne vers le 3,3 V, le bouton ne marchera pas. Choisis une autre broche.`, k.fixWire(p));
      if (boot && chip() !== 'esp32') k.push('warn', p, `${k.label(p)} est sur ${pinName(boot.n)} : la carte lit cette broche quand elle démarre. Si le composant la tient au mauvais niveau, elle ne démarre pas. Choisis plutôt une autre broche.`, k.fixWire(p));
      else if (boot) k.push('warn', p, boot.n === 12
        ? `${k.label(p)} est sur D12 : si cette broche reçoit 3,3 V à l’allumage, l’ESP32 ne démarre pas. Choisis une autre broche.`
        : `${k.label(p)} est sur D2 : cette broche sert au téléversement et à la LED bleue de la carte. Choisis plutôt une autre broche.`, k.fixWire(p));
    }
  }
}

/* ---------- Analysis ---------- */
export function analyze(c: Circuit, ed: CircuitEditor | null, programPins?: ProgramPins): { sim: SimMap; issues: Issue[]; partState: Map<string, Issue['level']> } {
  const { nets, sigOf, raw } = buildNets(c);
  const sim: SimMap = { leds: [], buttons: [], buzzers: [], pots: [], displays: [], servos: [], ultrasonics: [], lcds: [], oleds: [], rgbs: [], lights: [], temps: [], mods: [] };
  const issues: Issue[] = [];
  const state = new Map<string, Issue['level']>();
  const resistors = c.parts.filter((p) => p.type === 'resistor');
  const used = new Set<number>();
  const label = (p: CPart) => partLabel(c, p);
  const push = (level: Issue['level'], part: CPart | undefined, text: string, fixes?: Issue['fixes']) => {
    issues.push({ level, partId: part?.id, text, fixes });
    if (part) {
      const order = { ok: 0, info: 1, warn: 2, error: 3 };
      const prev = state.get(part.id);
      if (!prev || order[level] > order[prev]) state.set(part.id, level);
    }
  };
  const fixWire = (part: CPart, pin?: number) =>
    ed ? [{ label: 'Câbler pour moi', run: () => ed.rewire(part, pin ?? part.want) }] : undefined;
  // sets the resistor of a LED to the value that suits its colour
  const fixRes = (led: CPart, r: CPart | undefined) => {
    if (!ed || !r) return undefined;
    const v = suggestResistor(led.color);
    return [{ label: `Mettre ${formatOhms(v)}`, run: () => { r.value = v; ed.applyAttrs(r); ed.onChange(); } }];
  };
  const on = (p: CPart) => (p.want !== undefined ? ` sur la broche ${pinName(p.want)}` : '');

  /** Signals reachable from a net: directly, or through exactly one resistor. */
  const hop = (ref: string) => {
    const root = nets.find(ref);
    const out: { sig: Signal; via: CPart | null }[] = sigOf(ref).map((sig) => ({ sig, via: null }));
    for (const r of resistors) {
      const r1 = nets.find(`${r.id}:1`);
      const r2 = nets.find(`${r.id}:2`);
      if (r1 === root && r2 !== root) for (const sig of sigOf(`${r.id}:2`)) out.push({ sig, via: r });
      if (r2 === root && r1 !== root) for (const sig of sigOf(`${r.id}:1`)) out.push({ sig, via: r });
    }
    return out;
  };
  const digital = (list: { sig: Signal; via: CPart | null }[]) => list.find((s) => typeof s.sig === 'number') as { sig: number; via: CPart | null } | undefined;
  const has = (list: { sig: Signal; via: CPart | null }[], s: Signal) => list.find((x) => x.sig === s);
  const isWired = (ref: string) => c.wires.some((w) => w.a === ref || w.b === ref) || (c.links ?? []).some(([r]) => r === ref) ||
    (ref.endsWith('.l') || ref.endsWith('.r')) && c.wires.some((w) => w.a.startsWith(ref.slice(0, -1)) || w.b.startsWith(ref.slice(0, -1)));

  /** The wire that joins two things that must not be: taking it away is enough. */
  const cut = (a: string, b: string): Issue['fixes'] => {
    const w = ed && [...c.wires].reverse().find((x) => { const n = buildNets({ ...c, wires: c.wires.filter((y) => y !== x) }).nets; return n.find(a) !== n.find(b); });
    return w ? [{ label: 'Retirer ce fil', run: () => ed.removeWire(w) }] : undefined;
  };
  const drop = (p: CPart): Issue['fixes'] => (ed ? [{ label: 'Enlever la résistance', run: () => ed.removePart(p) }] : undefined);
  // Short circuit (live: this check runs on every change)
  const isWiredNet = (ref: string) => c.wires.some((w) => nets.find(w.a) === nets.find(ref));
  for (const [name, pin] of [['5V', '5V'], ['3,3V', '3.3V']] as const) {
    if (board.v5.length || pin === '3.3V') {
      if (nets.find(`${UNO}:${pin}`) === nets.find(`${UNO}:GND.1`) && isWiredNet(`${UNO}:${pin}`)) {
        push('error', undefined, `Court-circuit : le ${name} est relié directement au GND ! Retire ce fil, ça pourrait abîmer la carte.`, cut(`${UNO}:${pin}`, `${UNO}:GND.1`));
      }
    }
  }

  for (const p of c.parts) {
    switch (p.type) {
      case 'led': {
        const a = hop(`${p.id}:A`);
        const k = hop(`${p.id}:C`);
        const pinA = digital(a);
        const gndK = has(k, 'GND');
        const pinK = digital(k);
        const gndA = has(a, 'GND');
        const vccA = has(a, '5V') || has(a, '3.3V');
        const res = [pinA?.via ?? vccA?.via, gndK?.via].filter(Boolean) as CPart[];
        // Ohm's law: I = (5 V − tension de la LED) / R
        const ohms = res.reduce((s, r) => s + (r.value ?? 220), 0);
        const mA = ohms ? ledCurrent(p.color, ohms) : 0;
        const factorOf = () => (res.length ? Math.min(1, mA / 12) : 1);
        const resText = () => (res.length ? ` (résistance ${formatOhms(ohms)}, ≈ ${mA.toFixed(0)} mA)` : '');
        if (nets.find(`${p.id}:A`) === nets.find(`${p.id}:C`) && isWired(`${p.id}:A`)) {
          push('error', p, `${label(p)} : ses deux pattes sont reliées ensemble, elle ne peut pas s’allumer.`, fixWire(p));
        } else if (pinA && gndK) {
          used.add(pinA.sig);
          sim.leds.push({ id: p.id, pin: pinA.sig, always: false, factor: factorOf(), mA: res.length ? mA : 40 });
          if (!res.length) {
            push('warn', p, `${label(p)} sur la broche ${pinName(pinA.sig)} sans résistance : il manque une résistance de 220 Ω entre la broche et la LED, sinon la LED et la broche risquent de griller.`, fixWire(p, pinA.sig));
          } else if (mA > 25) {
            push('warn', p, `${label(p)} sur la broche ${pinName(pinA.sig)}${resText()} : trop de courant (une broche donne au plus 20 mA). Prends une résistance plus forte, par exemple ${formatOhms(suggestResistor(p.color))}.`, fixRes(p, res[0]));
          } else if (mA < 4) {
            push('warn', p, `${label(p)} sur la broche ${pinName(pinA.sig)}${resText()} : résistance trop forte, la LED sera très faible. Prends ${formatOhms(suggestResistor(p.color))}.`, fixRes(p, res[0]));
          } else {
            push('ok', p, `${label(p)} branchée sur la broche ${pinName(pinA.sig)}${resText()}.`);
          }
        } else if (pinK && gndA) {
          used.add(pinK.sig);
          sim.leds.push({ id: p.id, pin: null, always: false, factor: 0 });
          push('error', p, `${label(p)} à l’envers : la patte longue (+) doit aller vers la broche ${pinName(pinK.sig)} et la patte courte (–) vers GND.`, fixWire(p, pinK.sig));
        } else if (vccA && gndK) {
          sim.leds.push({ id: p.id, pin: null, always: true, factor: factorOf() });
          push(res.length ? 'info' : 'warn', p, `${label(p)} branchée sur le 5V : elle sera toujours allumée, le programme ne peut pas la commander.${res.length ? '' : ' Il manque aussi une résistance de 220 Ω.'}`, fixWire(p));
        } else if (pinA) {
          used.add(pinA.sig);
          push('warn', p, `${label(p)} : il manque le fil entre la patte courte (–, cathode) et le GND de l’Arduino.`, fixWire(p, pinA.sig));
        } else if (gndK) {
          push('warn', p, `${label(p)} : il manque le fil entre la patte longue (+, anode) et une broche de l’Arduino, en passant par une résistance de 220 Ω.`, fixWire(p));
        } else {
          push('info', p, `${label(p)} pas encore branchée${on(p)} : relie la patte longue (+) à ${p.want !== undefined ? 'la broche ' + pinName(p.want) : 'une broche'} via une résistance de 220 Ω, et la patte courte (–) au GND.`, fixWire(p));
        }
        break;
      }
      case 'button': {
        const s1 = sigOf(`${p.id}:1.l`);
        const s2 = sigOf(`${p.id}:2.l`);
        const n1 = nets.find(`${p.id}:1.l`);
        const n2 = nets.find(`${p.id}:2.l`);
        const d1 = s1.find((s) => typeof s === 'number') as number | undefined;
        const d2 = s2.find((s) => typeof s === 'number') as number | undefined;
        const pin = d1 ?? d2;
        const other = d1 !== undefined ? s2 : s1;
        const pinSide = d1 !== undefined ? `${p.id}:1.l` : `${p.id}:2.l`;
        if (n1 === n2) {
          push('error', p, `${label(p)} : les deux fils sont branchés sur des pattes déjà reliées entre elles. Branche-les de part et d’autre du bouton (patte 1 et patte 2).`, fixWire(p, pin));
        } else if (pin !== undefined && other.includes('GND')) {
          used.add(pin);
          sim.buttons.push({ id: p.id, pin, activeLow: true });
          const mode = programPins?.modes.get(pin);
          if (mode && mode !== 'INPUT_PULLUP') {
            push('warn', p, `${label(p)} relié au GND sur la broche ${pinName(pin)} : dans le programme, configure cette broche en « entrée (bouton) » pour activer la résistance interne.`);
          } else {
            push('ok', p, `${label(p)} branché sur la broche ${pinName(pin)} et le GND.`);
          }
        } else if (pin !== undefined && (other.includes('5V') || other.includes('3.3V'))) {
          used.add(pin);
          const pulldown = hop(pinSide).some((s) => s.sig === 'GND' && s.via);
          sim.buttons.push({ id: p.id, pin, activeLow: false });
          if (pulldown) push('ok', p, `${label(p)} branché sur la broche ${pinName(pin)} et le 5V, avec résistance vers GND.`);
          else push('warn', p, `${label(p)} relié au 5V : sans résistance de 10 kΩ entre la broche ${pinName(pin)} et le GND, la broche « flotte ». Le plus simple : relie le bouton au GND au lieu du 5V.`, fixWire(p, pin));
        } else if (pin !== undefined) {
          used.add(pin);
          push('warn', p, `${label(p)} : il manque un fil entre l’autre côté du bouton et le GND.`, fixWire(p, pin));
        } else {
          push('info', p, `${label(p)} pas encore branché${on(p)} : relie une patte à ${p.want !== undefined ? 'la broche ' + pinName(p.want) : 'une broche'}, et la patte d’en face au GND.`, fixWire(p));
        }
        break;
      }
      case 'buzzer': {
        const plus = sigOf(`${p.id}:2`);
        const minus = sigOf(`${p.id}:1`);
        const dp = plus.find((s) => typeof s === 'number') as number | undefined;
        const dm = minus.find((s) => typeof s === 'number') as number | undefined;
        if (dp !== undefined && minus.includes('GND')) {
          used.add(dp);
          sim.buzzers.push({ id: p.id, pin: dp });
          push('ok', p, `${label(p)} branché sur la broche ${pinName(dp)}.`);
        } else if (dm !== undefined && plus.includes('GND')) {
          used.add(dm);
          sim.buzzers.push({ id: p.id, pin: dm });
          push('info', p, `${label(p)} branché à l’envers (+ au GND) : il sonne quand même, mais le + va normalement vers la broche ${pinName(dm)}.`);
        } else if (dp !== undefined || dm !== undefined) {
          used.add((dp ?? dm)!);
          push('warn', p, `${label(p)} : il manque le fil entre la patte – du buzzer et le GND.`, fixWire(p, dp ?? dm));
        } else {
          push('info', p, `${label(p)} pas encore branché${on(p)} : patte + vers ${p.want !== undefined ? 'la broche ' + pinName(p.want) : 'une broche (ex. 8)'}, patte – vers GND.`, fixWire(p));
        }
        break;
      }
      case 'pot': {
        const sig = sigOf(`${p.id}:SIG`);
        const vcc = sigOf(`${p.id}:VCC`);
        const gnd = sigOf(`${p.id}:GND`);
        const d = sig.find((s) => typeof s === 'number') as number | undefined;
        const powered = vcc.includes('5V') && gnd.includes('GND');
        const inverted = vcc.includes('GND') && gnd.includes('5V');
        if (d !== undefined && d < A) {
          used.add(d);
          push('error', p, `${label(p)} : le curseur est sur la broche ${d}, qui ne lit pas les valeurs analogiques. Utilise A0 à A5.`, fixWire(p));
        } else if (d !== undefined) {
          used.add(d);
          sim.pots.push({ id: p.id, channel: d - A, powered: powered || inverted, inverted });
          if (powered) push('ok', p, `${label(p)} branché sur ${pinName(d)}.`);
          else if (inverted) push('info', p, `${label(p)} sur ${pinName(d)} : 5V et GND sont inversés, les valeurs iront à l’envers.`);
          else push('warn', p, `${label(p)} sur ${pinName(d)} : il manque ${!vcc.includes('5V') ? 'VCC → 5V' : ''}${!vcc.includes('5V') && !gnd.includes('GND') ? ' et ' : ''}${!gnd.includes('GND') ? 'GND → GND' : ''}.`, fixWire(p, d));
        } else {
          push('info', p, `${label(p)} pas encore branché : VCC au ${onEsp() ? '3V3' : '5V'}, GND au GND, et le curseur (SIG) sur ${onEsp() ? 'D34' : 'A0'}.`, fixWire(p));
        }
        break;
      }
      case 'display': {
        const get = (n: string) => sigOf(`${p.id}:${n}`).find((s) => typeof s === 'number') as number | undefined;
        const [data, clock, latch] = [get('DATA'), get('CLK'), get('LATCH')];
        const vcc = sigOf(`${p.id}:VCC`).includes('5V');
        const gnd = sigOf(`${p.id}:GND`).includes('GND');
        [data, clock, latch].forEach((x) => x !== undefined && used.add(x));
        const missing: string[] = [];
        if (data === undefined) missing.push('DATA → une broche');
        if (clock === undefined) missing.push('CLK → une broche');
        if (latch === undefined) missing.push('LATCH → une broche');
        if (!vcc) missing.push('VCC → 5V');
        if (!gnd) missing.push('GND → GND');
        if (data !== undefined && clock !== undefined && latch !== undefined) {
          sim.displays.push({ id: p.id, data, clock, latch });
        }
        if (!missing.length) push('ok', p, `${label(p)} branché (données ${pinName(data!)}, horloge ${pinName(clock!)}, verrou ${pinName(latch!)}).`);
        else push(missing.length === 5 ? 'info' : 'warn', p, `${label(p)} : il manque ${missing.join(', ')}.`, fixWire(p));
        break;
      }
      case 'rgb': {
        const com = sigOf(`${p.id}:COM`).includes('GND');
        const legs = (['R', 'G', 'B'] as const).map((c) => {
          const d = digital(hop(`${p.id}:${c}`));
          if (d) used.add(d.sig);
          return d;
        });
        const names = { R: 'rouge', G: 'vert', B: 'bleu' };
        const missing: string[] = [];
        (['R', 'G', 'B'] as const).forEach((c, i) => !legs[i] && missing.push(`patte ${names[c]} → une broche (via 220 Ω)`));
        if (!com) missing.push('patte commune (la plus longue) → GND');
        if (com) sim.rgbs.push({ id: p.id, r: legs[0]?.sig ?? null, g: legs[1]?.sig ?? null, b: legs[2]?.sig ?? null });
        if (missing.length) push(missing.length === 4 ? 'info' : 'warn', p, `${label(p)} : il manque ${missing.join(', ')}.`, fixWire(p));
        else {
          const noRes = legs.filter((l) => !l!.via).length;
          const noPwm = legs.filter((l) => !board.pwm.has(l!.sig)).length;
          if (noRes) push('warn', p, `${label(p)} : ${noRes} patte(s) sans résistance de 220 Ω.`, fixWire(p));
          else push(noPwm ? 'info' : 'ok', p, `${label(p)} branchée (rouge ${pinName(legs[0]!.sig)}, vert ${pinName(legs[1]!.sig)}, bleu ${pinName(legs[2]!.sig)}).${noPwm ? ' Des broches sans ~ (PWM) ne font que allumé/éteint : préfère 3, 5, 6, 9, 10, 11.' : ''}`);
        }
        break;
      }
      case 'servo': case 'ultrasonic': case 'lcd': case 'oled': case 'light': case 'temp': case 'sound': case 'gas': case 'flame': case 'soil': case 'rain': case 'slide':
      case 'rfid': case 'motor': case 'stepper': case 'strip': case 'keypad': case 'joystick': case 'pir': case 'dht': case 'rtc': case 'relay': case 'tm1637': case 'encoder': case 'tft': case 'ir': case 'dfplayer': case 'sd': case 'touch': case 'mpu': case 'bt': case 'hx711': case 'seg7': case 'seg4': case 'ht16k33': case 'max7219': case 'pca9685': {
        const spec = specOf(p)!;
        const got: Record<string, number> = {};
        const missing: string[] = [];
        const wrong: string[] = [];
        for (const [pin, need] of Object.entries(spec)) {
          const sigs = sigOf(`${p.id}:${pin}`);
          const d = sigs.find((x) => typeof x === 'number') as number | undefined;
          const ok =
            need === 'GND' ? sigs.includes('GND') :
            need === '5V' ? sigs.includes('5V') || (p.type === 'oled' && sigs.includes('3.3V')) :
            need === 'fort' ? sigs.includes(onEsp() ? 'VIN' : '5V') :
            need === '3.3V' ? sigs.includes('3.3V') :
            need === 'digital' ? d !== undefined && !board.analogOnly.includes(d) :
            need === 'pwm' ? d !== undefined && board.pwm.has(d) :
            need === 'analog' ? d !== undefined && d >= A :
            need === 'sda' ? d === (bus?.sda ?? board.sda) : need === 'mosi' ? d === board.mosi : need === 'miso' ? d === board.miso : need === 'sck' ? d === board.sck : d === (bus?.scl ?? board.scl);
          if (d !== undefined) used.add(d);
          if (ok) {
            if (d !== undefined) got[pin] = d;
          } else if (d !== undefined || sigs.length) {
            wrong.push(`${pin} doit aller sur ${needText(need, p.type)}`);
          } else missing.push(`${pin} → ${needText(need, p.type)}`);
        }
        const sigPins = Object.entries(got).filter(([k]) => ['digital', 'pwm', 'analog'].includes(spec[k]));
        const dup = sigPins.find(([k, v]) => sigPins.some(([k2, v2]) => k2 !== k && v2 === v));
        if (dup) wrong.push(`${sigPins.filter(([, v]) => v === dup[1]).map(([k]) => k).join(' et ')} sont sur la même broche ${pinName(dup[1])}`);
        const complete = !missing.length && !wrong.length;
        if (complete) {
          if (p.type === 'servo') sim.servos.push({ id: p.id, pin: got.PWM });
          if (p.type === 'ultrasonic') sim.ultrasonics.push({ id: p.id, trig: got.TRIG, echo: got.ECHO });
          if (p.type === 'lcd') sim.lcds.push({ id: p.id, ...(p.lcdBus === 'parallele' ? { pins: got } : {}) });
          if (p.type === 'oled') sim.oleds.push({ id: p.id });
          if (p.type === 'light') sim.lights.push({ id: p.id, channel: got.AO - A });
          if (p.type === 'sound' || p.type === 'gas' || p.type === 'flame' || p.type === 'soil' || p.type === 'rain' || p.type === 'slide') sim.lights.push({ id: p.id, channel: got.AOUT - A });
          if (p.type === 'temp') sim.temps.push({ id: p.id, channel: got.OUT - A });
          if (['motor', 'stepper', 'strip', 'keypad', 'joystick', 'pir', 'dht', 'rtc', 'relay', 'tm1637', 'encoder', 'tft', 'ir', 'dfplayer', 'sd', 'touch', 'mpu', 'bt', 'rfid', 'hx711', 'seg7', 'seg4', 'ht16k33', 'max7219', 'pca9685'].includes(p.type)) sim.mods.push({ id: p.id, type: p.type, pins: got });
          const where = Object.entries(got).map(([k, v]) => `${k} ${pinName(v)}`).join(', ');
          push('ok', p, `${label(p)} branché${where ? ' (' + where + ')' : ''}.`);
        } else {
          const parts = [...wrong, ...(missing.length ? ['il manque ' + missing.join(', ')] : [])];
          push(wrong.length ? 'error' : missing.length === Object.keys(spec).length ? 'info' : 'warn', p, `${label(p)} : ${parts.join(' ; ')}.`, fixWire(p));
        }
        break;
      }
      case 'alim': {
        const same = (a: string, b: string) => nets.find(`${p.id}:${a}`) === nets.find(`${UNO}:${b}`);
        const bad = (['5V', '3.3V'] as const).find((v) => same(v, 'GND.1') || nets.find(`${p.id}:${v}`) === nets.find(`${p.id}:GND`));
        if (bad) push('error', p, `${label(p)} : court-circuit, son ${bad} est relié au GND ! Retire ce fil.`, cut(`${p.id}:${bad}`, `${p.id}:GND`) ?? cut(`${p.id}:${bad}`, `${UNO}:GND.1`));
        else if (nets.find(`${p.id}:5V`) === nets.find(`${p.id}:3.3V`)) push('error', p, `${label(p)} : le 5V et le 3,3V sont reliés ensemble ! Retire ce fil.`, cut(`${p.id}:5V`, `${p.id}:3.3V`));
        else if (!same('GND', 'GND.1')) push('warn', p, `${label(p)} : relie son GND au GND de la carte, sinon les composants qu’elle nourrit ne comprennent pas les signaux.`, fixWire(p));
        else if (same('5V', '5V') || same('3.3V', '3.3V')) push('warn', p, `${label(p)} : elle nourrit aussi la carte. Ne branche pas l’USB en même temps, et de préférence laisse la carte sur l’USB : seuls les GND doivent se toucher.`);
        else push('ok', p, `${label(p)} branchée : elle donne 5 V et 3,3 V, 700 mA au plus en tout.`);
        break;
      }
      case 'custom': {
        const pins = p.custom?.pins ?? [];
        const desc = pins.map((pin) => {
          const sig = hop(`${p.id}:${pin}`)[0]?.sig;
          return `${pin} → ${sig === undefined ? '—' : typeof sig === 'number' ? pinName(sig) : sig}`;
        });
        pins.forEach((pin) => {
          const d = digital(hop(`${p.id}:${pin}`));
          if (d) used.add(d.sig);
        });
        push('info', p, `${label(p)} (composant personnalisé, pas simulé) : ${desc.join(', ')}. Programme-le avec des blocs « code C++ ».`);
        break;
      }
      case 'resistor': {
        const w1 = isWired(`${p.id}:1`);
        const w2 = isWired(`${p.id}:2`);
        const s1 = sigOf(`${p.id}:1`);
        const s2 = sigOf(`${p.id}:2`);
        if ((s1.includes('5V') && s2.includes('GND')) || (s2.includes('5V') && s1.includes('GND'))) {
          push('warn', p, `${label(p)} branchée directement entre 5V et GND : elle chauffe pour rien.`, drop(p));
        } else if (!w1 && !w2) {
          push('info', p, `${label(p)} pas encore utilisée : place-la entre une broche et l’anode (+) d’une LED.`);
        } else if (!w1 || !w2) {
          push('warn', p, `${label(p)} : une seule patte est branchée.`, drop(p));
        }
        break;
      }
    }
  }

  // Nets joining two Arduino pins
  const seen = new Set<string>();
  for (const w of c.wires) {
    for (const ref of [w.a, w.b]) {
      const root = nets.find(ref);
      if (seen.has(root)) continue;
      seen.add(root);
      const d = sigOf(ref).filter((s) => typeof s === 'number') as number[];
      const uniq = [...new Set(d.map(pinName))];
      if (uniq.length > 1) push('warn', undefined, `Les broches ${uniq.join(' et ')} sont reliées ensemble par un fil : ce n’est sûrement pas voulu.`, ed ? [{ label: 'Retirer ce fil', run: () => ed.removeWire(w) }] : undefined);
    }
  }
  // two I2C modules at the same address answer together: neither works
  const byAddr = new Map<number, CPart>();
  for (const p of c.parts) {
    const at = i2cOf(p);
    if (at === null || ![...sim.lcds, ...sim.oleds, ...sim.mods].some((x) => x.id === p.id)) continue;
    const first = byAddr.get(at);
    if (!first) { byAddr.set(at, p); continue; }
    const hex = (n: number) => '0x' + n.toString(16).toUpperCase();
    const free = freeAddress(c, p);
    push('error', p, `${label(first)} et ${label(p)} ont la même adresse I2C (${hex(at)}) : ils se mélangent. ${p.type === 'lcd' ? 'Donne une autre adresse au deuxième (sur le vrai module : soude le pont A0 au dos : 0x27 → 0x26).' : p.type === 'oled' ? 'Donne une autre adresse au deuxième (sur le vrai module : déplace la petite résistance au dos, 0x3C → 0x3D).' : p.type === 'pca9685' ? 'Donne une autre adresse à la deuxième (sur la vraie carte : soude le pont A0 : 0x40 → 0x41).' : 'Un seul des deux peut être branché.'}`,
      ed && free !== null ? [{ label: `Passer à ${hex(free)}`, run: () => ed.setAddress(p, free) }] : undefined);
  }
  if (used.has(0) || used.has(1)) {
    push('warn', undefined, 'Les broches 0 et 1 servent au moniteur série et au téléversement : évite de les utiliser.');
  }

  // Pins used by the program but not connected
  if (programPins && ed) {
    for (const [pin, mode] of programPins.modes) {
      if (used.has(pin) || pin === 13) continue;
      const tone = programPins.tone.has(pin);
      const fixes: Issue['fixes'] = [];
      if (mode === 'OUTPUT' || mode === 'PWM') {
        if (tone) fixes.push({ label: 'Ajouter un buzzer', run: () => ed.addFunction('buzzer', pin) });
        fixes.push({ label: 'Ajouter une LED', run: () => ed.addFunction('led', pin) });
        if (!tone) fixes.push({ label: 'Ajouter un buzzer', run: () => ed.addFunction('buzzer', pin) });
      } else if (mode === 'ANALOG') {
        fixes.push({ label: 'Ajouter un potentiomètre', run: () => ed.addFunction('pot', pin) });
      } else {
        fixes.push({ label: 'Ajouter un bouton', run: () => ed.addFunction('button', pin) });
      }
      const what = mode === 'ANALOG' ? 'lit la valeur analogique' : mode === 'OUTPUT' || mode === 'PWM' ? 'commande' : 'lit';
      push('info', undefined, `Ton programme ${what} la broche ${pinName(pin)}, mais rien n’y est branché.`, fixes);
    }
  }

  if (onEsp()) espChecks(c, { raw, isWired, push, label, fixWire });
  return { sim, issues, partState: state };
}

/** The I2C addresses a screen module can have, the usual ones first. */
export const screenAddresses = ({ type, oledChip }: Pick<CPart, 'type' | 'oledChip'>) => (oledChip === 'st7567' ? [0x3f, 0x3e, 0x3c, 0x3d] : type === 'pca9685' ? [0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47] : type === 'lcd' ? [0x27, 0x3f, 0x26, 0x25, 0x24, 0x23, 0x22, 0x21, 0x20] : type === 'ht16k33' ? [0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77] : [0x3c, 0x3d]);
function freeAddress(circuit: Circuit, p: CPart): number | null {
  if (p.type !== 'lcd' && p.type !== 'oled' && p.type !== 'ht16k33' && p.type !== 'pca9685') return null;
  const taken = new Set(circuit.parts.filter((x) => x !== p).map(i2cOf));
  return screenAddresses(p).filter((a) => a !== 0x3f).find((a) => !taken.has(a)) ?? null; // 0x3F is another chip, not a bridge to solder
}

/* ---------- Pins used by the generated program ---------- */
export interface ProgramPins {
  modes: Map<number, 'OUTPUT' | 'INPUT' | 'INPUT_PULLUP' | 'PWM' | 'ANALOG'>;
  tone: Set<number>;
}
export function programPinsFromCode(code: string): ProgramPins {
  const modes: ProgramPins['modes'] = new Map();
  const tone = new Set<number>();
  const lit = (s: string) => pinNumber(s.trim());
  for (const m of code.matchAll(/pinMode\(([^,()]+),\s*(\w+)\)/g)) {
    const n = lit(m[1]);
    if (n !== null) modes.set(n, m[2] as any);
  }
  for (const m of code.matchAll(/analogWrite\(([^,()]+),/g)) {
    const n = lit(m[1]);
    if (n !== null) modes.set(n, 'PWM');
  }
  for (const m of code.matchAll(/(?:no)?[tT]one\(([^,()]+)[,)]/g)) {
    const n = lit(m[1]);
    if (n !== null) {
      tone.add(n);
      if (!modes.has(n)) modes.set(n, 'OUTPUT');
    }
  }
  for (const m of code.matchAll(/analogRead\((A\d)\)/g)) {
    if (code.includes(`randomSeed(analogRead(${m[1]})`) && code.split(`analogRead(${m[1]})`).length === 2) continue;
    const n = lit(m[1]);
    if (n !== null && !modes.has(n)) modes.set(n, 'ANALOG');
  }
  return { modes, tone };
}

/* ---------- Editor ---------- */
const WIRE_COLORS = ['#2e9e4f', '#1e6fd9', '#e07b00', '#c9a400', '#8e44ad', '#16a2b8', '#d63384'];
const uid = (p: string) => p + '_' + Math.random().toString(36).slice(2, 7);

export class CircuitEditor {
  circuit: Circuit = { version: 2, parts: [], wires: [] };
  locked = false;
  autoWire = true;
  onChange: () => void = () => {};
  onPartDouble: (p: CPart) => void = () => {};
  /** The board itself was clicked. */
  onBoard: (el: HTMLElement) => void = () => {};
  private dropped = false; // this click only gave up the wire being drawn
  onSelect: (sel: { part?: CPart; wire?: Wire } | null) => void = () => {};
  onHover: (text: string, ref?: string) => void = () => {};
  wireStyle: 'courbe' | 'droit' = 'courbe';
  onPinMenu: (pin: number, x: number, y: number) => void = () => {};
  /** A component was added to the circuit (the ideas of code are shown then). */
  onAdded: (part: CPart) => void = () => {};
  /** Editing mode: normal (click and drag as before), select (a frame selects several things), pencil (draw a cable). */
  mode: 'normal' | 'select' | 'pencil' = 'normal';
  onMode: (m: 'normal' | 'select' | 'pencil') => void = () => {};
  partState = new Map<string, Issue['level']>();

  private stage: HTMLElement;
  private world: HTMLElement;
  private svg: SVGSVGElement;
  private pinLayer: HTMLElement;
  private els = new Map<string, { wrap: HTMLElement; el: any }>();
  private view = { x: 40, y: 40, s: 0.9 };
  private draft: { from: string; x: number; y: number } | null = null;
  /** A wire is being drawn, or something is held. */
  get drawing(): boolean {
    return !!(this.draft || this.grab || this.band || this.pencil);
  }
  private selected: { part?: string; wire?: string } | null = null;
  /** A wire end being carried by the mouse: the wire, and which end (a or b). */
  private grab: { wire: Wire; end: 'a' | 'b' } | null = null;
  private pasteCount = 0;
  /** Measuring: two points clicked on the circuit (world coordinates). */
  measuring = false;
  measure: { a?: { x: number; y: number }; b?: { x: number; y: number } } = {};
  /** Several selected things: « p:<part id> » and « w:<wire id> ». */
  private multi = new Set<string>();
  /** The selection frame being dragged, in world coordinates. */
  private band: { x0: number; y0: number; x1: number; y1: number; extend: boolean } | null = null;
  /** A cable being drawn with the pencil: from a pin, the points followed by the mouse. */
  private pencil: { from: string; pts: [number, number][]; x: number; y: number; last: [number, number] } | null = null;

  toggleMeasure() {
    this.measuring = !this.measuring;
    this.measure = {};
    this.refresh();
  }
  /** Pixels per centimetre: the Uno is 6.86 cm long and drawn 274 px wide. */
  static PX_PER_CM = 40;

  selectedPart(): CPart | undefined {
    return this.selected?.part ? this.circuit.parts.find((p) => p.id === this.selected!.part) : undefined;
  }
  selectedWire(): Wire | undefined {
    return this.selected?.wire ? this.circuit.wires.find((w) => w.id === this.selected!.wire) : undefined;
  }

  /** Moves a part by a few grid steps (arrow keys). Wires follow their pins. */
  nudge(part: CPart, dx: number, dy: number) {
    part.x += dx;
    part.y += dy;
    this.changed();
  }

  /** Turns a resistor flat or upright. */
  rotate(part: CPart) {
    if (part.type !== 'resistor') return;
    part.rot = part.rot === 90 ? 0 : 90;
    const el = this.els.get(part.id)?.el;
    if (el && !part.rot) el.style.transform = '';
    this.changed();
  }

  /** A copy of a part, a bit to the side (Ctrl+D, Ctrl+V). Wires are not copied. */
  paste(src: CPart): CPart {
    const { id: _id, x, y, ...rest } = src;
    this.pasteCount++;
    const copy = this.addPart(src.type, { ...JSON.parse(JSON.stringify(rest)), x: x + 30 * this.pasteCount, y: y + 30 * this.pasteCount });
    this.select({ part: copy.id });
    this.changed();
    return copy;
  }

  /** Stops carrying a wire end and goes back to the state before the grab. */
  cancelGrab() {
    if (!this.grab && !this.draft) return;
    this.grab = null;
    this.draft = null;
    this.refresh();
  }
  private wireColorIndex = 0;

  constructor(stage: HTMLElement) {
    this.stage = stage;
    stage.innerHTML = `<div class="world"><div class="part-layer"></div><svg class="wires" width="1" height="1"></svg><div class="pin-layer"></div></div>`;
    this.world = stage.querySelector('.world')!;
    this.svg = stage.querySelector('svg')!;
    this.pinLayer = stage.querySelector('.pin-layer')!;
    this.addElement(UNO, document.createElement(board.tag), 0, 0);
    this.bindStage();
  }

  elementFor(id: string): any {
    return this.els.get(id)?.el;
  }

  /* ----- model ----- */
  /** Shows the board of the circuit (Uno, Nano, Mega). */
  private showBoard() {
    setBoard(this.circuit.board);
    const cur = this.els.get(UNO);
    if (cur && cur.el.tagName.toLowerCase() === board.tag) return;
    cur?.wrap.remove();
    this.els.delete(UNO);
    this.addElement(UNO, document.createElement(board.tag), 0, 0);
  }

  /** Changes the board; wires to pins the new board does not have are removed. Returns how many. */
  /** `extra`: pins named by blocks only. Fills `moved`: old pin → new pin (Uno ↔ ESP32). */
  moved = new Map<number, number>();
  changeBoard(id: BoardId, extra: number[] = []): number {
    const spiOf = new Map<string, 'mosi' | 'miso' | 'sck'>();
    for (const p of this.circuit.parts) for (const [k, x] of Object.entries(specOf(p) ?? {})) if (x === 'mosi' || x === 'miso' || x === 'sck') spiOf.set(`${p.id}:${k}`, x);
    // What each Arduino pin is used for, on the old board
    const meaning = (name: string): string | number | null => {
      if (board.gnd.includes(name)) return 'GND';
      if (board.v5.includes(name)) return '5V';
      if (name === '3V3' || name === '3.3V') return '3.3V';
      for (const [x, y] of board.aliases) if (name === y) name = x;
      if (name === 'SDA') return 'sda';
      if (name === 'SCL') return 'scl';
      const n = pinNumber(name.replace(/\.2$/, ''));
      return n === board.sda ? 'sda' : n === board.scl ? 'scl' : n ?? name;
    };
    const wasEsp = onEsp(), wasFamily = family();
    const old = this.circuit.wires.map((w) => [w, [w.a, w.b].map((r) => (r.startsWith(UNO + ':') ? meaning(splitRef(r)[1]) : null))] as const);
    this.circuit.board = id;
    this.showBoard();
    const names = new Set((this.els.get(UNO)!.el.pinInfo ?? []).map((p: any) => p.name));
    // Uno ↔ ESP32: the pins have other numbers, each one gets a pin that does the same thing
    const moved = (this.moved = new Map<number, number>());
    if (wasFamily !== family()) {
      const spiPins = new Set(old.flatMap(([w, ms]) => (spiOf.has(w.a) || spiOf.has(w.b) ? ms : [])));
      const all = [...new Set([...old.flatMap(([, ms]) => ms), ...extra].filter((m) => !spiPins.has(m as number)).filter((m): m is number => typeof m === 'number'))];
      const free = new Set(boardPins().filter((n) => n >= 2 && ![board.sda, board.scl].includes(n)));
      const analogUse = new Set(this.circuit.parts.flatMap((p) => Object.entries(specOf(p) ?? (p.type === 'pot' ? { SIG: 'analog' } : {})).filter(([, x]) => x === 'analog').map(([k]) => `${p.id}:${k}`)));
      const isAnalog = (n: number) => old.some(([w, ms]) => ms.includes(n) && (analogUse.has(w.a) || analogUse.has(w.b)));
      if (spiPins.size) for (const x of [board.mosi, board.miso, board.sck]) free.delete(x);
      for (const n of all.sort((x, y) => Number(isAnalog(y)) - Number(isAnalog(x)))) {
        const an = isAnalog(n);
        const list = onEsp() ? [...firstPins([an ? A : 9]), ...(an ? [] : boardPins())] : an ? [A, A + 1, A + 2, A + 3] : [9, 10, 6, 5, 3, 11, 2, 4, 7, 8, 12, 13, A + 3, A + 2, A + 1, A];
        const to = list.find((x) => free.has(x));
        if (to === undefined) continue;
        free.delete(to);
        moved.set(n, to);
      }
    }
    const target = (m: string | number, w: Wire): string | null => {
      const spi = spiOf.get(w.a) ?? spiOf.get(w.b);
      if (spi && typeof m === 'number') return silk(pinName(board[spi]));
      const other = this.circuit.parts.find((p) => [w.a, w.b].some((r) => splitRef(r)[0] === p.id));
      if (m === '5V' || (m === '3.3V' && wasEsp && !Object.values(specOf(other ?? ({} as CPart)) ?? {}).includes('3.3V'))) m = onEsp() && other && !ESP_5V.has(other.type) && other.type !== 'breadboard' ? '3.3V' : '5V';
      const n = silk(m === 'GND' ? 'GND.1' : m === 'sda' ? board.sdaPin : m === 'scl' ? board.sclPin : typeof m === 'number' ? pinName(moved.get(m) ?? m) : m);
      return names.has(n) ? n : null;
    };
    const before = this.circuit.wires.length;
    this.circuit.wires = [];
    for (const [w, ms] of old) {
      const ends = [w.a, w.b].map((r, i) => (ms[i] === null ? r : target(ms[i]!, w) && `${UNO}:${target(ms[i]!, w)}`));
      if (ends.every(Boolean)) this.circuit.wires.push({ ...w, a: ends[0] as string, b: ends[1] as string });
    }
    this.changed();
    requestAnimationFrame(() => this.fit());
    return before - this.circuit.wires.length;
  }

  load(c: Circuit) {
    for (const [id, { wrap }] of this.els) {
      if (id !== UNO) {
        wrap.remove();
        this.els.delete(id);
      }
    }
    this.circuit = c;
    this.showBoard();
    this.selected = null;
    this.onSelect(null);
    for (const p of c.parts) this.createPartElement(p);
    this.computeLinks();
    this.refresh();
    requestAnimationFrame(() => this.fit());
  }

  changed() {
    this.computeLinks();
    this.refresh();
    this.onChange();
  }

  /** Part pins that sit on a breadboard hole are connected to it. */
  computeLinks() {
    const holes: { ref: string; x: number; y: number }[] = [];
    for (const p of this.circuit.parts) {
      if (p.type !== 'breadboard') continue;
      for (const h of BB_PINS) holes.push({ ref: `${p.id}:${h.name}`, x: p.x + h.x, y: p.y + h.y });
    }
    const links: [string, string][] = [];
    if (holes.length) {
      for (const p of this.circuit.parts) {
        if (p.type === 'breadboard') continue;
        for (const name of this.pinsOf(p)) {
          const pos = this.pinPos(`${p.id}:${name}`);
          const hole = pos && holes.find((h) => Math.abs(h.x - pos.x) <= 4 && Math.abs(h.y - pos.y) <= 4);
          if (hole) links.push([`${p.id}:${name}`, hole.ref]);
        }
      }
    }
    if (links.length) this.circuit.links = links;
    else delete this.circuit.links;
  }

  /** After a drag: if a pin is close to a hole, move the part so it fits exactly. */
  private snapToBreadboard(part: CPart) {
    if (part.type === 'breadboard') return;
    let best: [number, number] | null = null;
    for (const bb of this.circuit.parts.filter((p) => p.type === 'breadboard')) {
      for (const name of this.pinsOf(part)) {
        const pos = this.pinPos(`${part.id}:${name}`);
        if (!pos) continue;
        for (const h of BB_PINS) {
          const dx = bb.x + h.x - pos.x;
          const dy = bb.y + h.y - pos.y;
          if (Math.abs(dx) <= 6 && Math.abs(dy) <= 6 && (!best || Math.hypot(dx, dy) < Math.hypot(...best))) best = [dx, dy];
        }
      }
    }
    if (best) {
      part.x += best[0];
      part.y += best[1];
    }
  }

  addPart(type: PartType, opts: Partial<CPart> = {}): CPart {
    const [w, h] = type === 'lcd' && opts.rows === 4 ? [355, 184] : SIZES[type];
    const pos = opts.x !== undefined ? { x: opts.x, y: opts.y! } : this.freeSpot(type, w, h);
    const part: CPart = {
      id: uid(type), type, x: pos.x, y: pos.y,
      ...(type === 'resistor' ? { rot: 90 as const, value: 220 } : {}),
      ...(type === 'led' ? { color: 'red' } : {}),
      ...(type === 'button' ? { color: 'blue' } : {}),
      ...(SENSOR_DEFAULT[type] !== undefined ? { sensor: SENSOR_DEFAULT[type] } : {}),
      ...opts,
    };
    // a second screen: another address, or both would show the same thing
    if ((type === 'lcd' || type === 'oled' || type === 'ht16k33' || type === 'pca9685') && part.i2cAddr === undefined && this.circuit.parts.some((p) => i2cOf(p) === i2cOf(part))) part.i2cAddr = freeAddress(this.circuit, part) ?? undefined;
    this.circuit.parts.push(part);
    this.createPartElement(part);
    const el = this.els.get(part.id)?.wrap;
    if (el) putDown(el);
    this.onAdded(part);
    return part;
  }

  /** Changes what a part is (rows, chip…) and draws it again. */
  patchPart(part: CPart, patch: Partial<CPart>) {
    Object.assign(part, patch);
    this.els.get(part.id)?.wrap.remove();
    this.els.delete(part.id);
    this.createPartElement(part);
    this.changed();
  }
  setAddress(part: CPart, addr: number) {
    part.i2cAddr = addr;
    this.changed();
  }

  removePart(part: CPart) {
    this.circuit.parts = this.circuit.parts.filter((p) => p !== part);
    this.circuit.wires = this.circuit.wires.filter((w) => !w.a.startsWith(part.id + ':') && !w.b.startsWith(part.id + ':'));
    vanish(this.els.get(part.id)?.wrap);
    this.els.delete(part.id);
    this.select(null);
    this.changed();
  }

  addWire(a: string, b: string, color?: string) {
    if (a === b) return;
    if (this.circuit.wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return;
    const ends = [a, b].map((r) => splitRef(r)[1]);
    const isGnd = ends.some((e) => e.startsWith('GND')) && [a, b].some((r) => r.startsWith(UNO + ':GND'));
    const is5v = [a, b].some((r) => r === `${UNO}:5V` || /:(VIN|3V3)$/.test(r) && r.startsWith(UNO));
    const c = color ?? (isGnd ? '#2b2b2b' : is5v ? '#d9342b' : WIRE_COLORS[this.wireColorIndex++ % WIRE_COLORS.length]);
    this.circuit.wires.push({ id: uid('w'), a, b, color: c, ...(this.wireStyle === 'droit' ? { style: 'droit' as const } : {}) });
  }

  removeWire(w: Wire) {
    this.circuit.wires = this.circuit.wires.filter((x) => x !== w);
    this.select(null);
    this.changed();
  }

  /** Adds a part for a function ("I want an LED on pin 9"), wired automatically if requested. */
  addFunction(type: PartType, pin?: number, color?: string, wire = this.autoWire, extra: Partial<CPart> = {}): CPart {
    const part = this.addPart(type, { ...(color ? { color } : {}), ...(pin !== undefined ? { want: pin } : {}), ...extra });
    if (wire && type !== 'resistor') this.wirePart(part, pin);
    this.select({ part: part.id });
    this.changed();
    if (!this.isVisible(part)) this.fit();
    return part;
  }

  /** Removes the wires of a part (and its series resistor) and wires it the standard way. */
  /** Puts the small parts into a breadboard (one is added if needed): each pin in a hole, never two pins of different
   *  parts in the same column; their wires then start from a free hole of the same column, like jumper wires. */
  mountOnBreadboard(): { placed: string[]; skipped: string[] } {
    const SMALL: PartType[] = ['led', 'resistor', 'button', 'buzzer', 'pot', 'light', 'temp', 'rgb'];
    let bb = this.circuit.parts.find((p) => p.type === 'breadboard');
    if (!bb) bb = this.addPart('breadboard');
    const B = bb;
    this.computeLinks();
    const inHoles = new Set((this.circuit.links ?? []).map(([a]) => splitRef(a)[0]));
    const used = new Map<string, string>(); // column group → the pin in it
    for (const [a, h] of this.circuit.links ?? []) if (splitRef(h)[0] === B.id) used.set(bbGroup(splitRef(h)[1]), a);
    const main = BB_PINS.filter((k) => /^[a-j]\d/.test(k.name));
    const placed: string[] = [], skipped: string[] = [];
    // the bodies must not cover each other either
    const boxes: [number, number, number, number][] = this.circuit.parts.filter((p) => inHoles.has(p.id) && p.type !== 'breadboard').map((p) => [p.x, p.y, ...sizeOf(p)] as [number, number, number, number]);
    const free = (x: number, y: number, w: number, h: number) => boxes.every(([bx, by, bw, bh]) => x + w + 4 <= bx || bx + bw + 4 <= x || y + h + 4 <= by || by + bh + 4 <= y);
    for (const p of this.circuit.parts) {
      if (!SMALL.includes(p.type) || inHoles.has(p.id)) continue;
      const offs = this.pinsOf(p).map((n) => {
        const q = this.pinPos(`${p.id}:${n}`);
        return q ? { n, dx: q.x - p.x, dy: q.y - p.y } : null;
      });
      if (!offs.length || offs.some((o) => !o)) {
        skipped.push(p.id);
        continue;
      }
      let done = false;
      for (const h of main) {
        const nx = B.x + h.x - offs[0]!.dx, ny = B.y + h.y - offs[0]!.dy;
        const groups: string[] = [];
        let ok = true;
        for (const o of offs) {
          const hx = nx + o!.dx - B.x, hy = ny + o!.dy - B.y;
          const hole = main.find((k) => Math.abs(k.x - hx) <= 3 && Math.abs(k.y - hy) <= 3);
          const g = hole && bbGroup(hole.name);
          if (!g || used.has(g) || groups.includes(g)) {
            ok = false;
            break;
          }
          groups.push(g);
        }
        if (!ok || !free(nx, ny, ...sizeOf(p))) continue;
        boxes.push([nx, ny, ...sizeOf(p)]);
        p.x = nx;
        p.y = ny;
        groups.forEach((g, i) => used.set(g, `${p.id}:${offs[i]!.n}`));
        placed.push(p.id);
        done = true;
        break;
      }
      if (!done) skipped.push(p.id);
    }
    this.computeLinks();
    // the wires of the placed parts now start from a free hole of the same column
    const linkOf = new Map((this.circuit.links ?? []).map(([a, h]) => [a, h]));
    const taken = new Set([...(this.circuit.links ?? []).map(([, h]) => h), ...this.circuit.wires.flatMap((w) => [w.a, w.b])]);
    for (const w of this.circuit.wires) {
      for (const end of ['a', 'b'] as const) {
        const hole = linkOf.get(w[end]);
        if (!hole || !placed.includes(splitRef(w[end])[0])) continue;
        const g = bbGroup(splitRef(hole)[1]);
        const free = main.find((k) => bbGroup(k.name) === g && !taken.has(`${B.id}:${k.name}`));
        if (!free) continue;
        w[end] = `${B.id}:${free.name}`;
        taken.add(w[end]);
        delete w.pts;
      }
    }
    // a wire between two holes of the same column does nothing: removed
    this.circuit.wires = this.circuit.wires.filter((w) => {
      const [ia, na] = splitRef(w.a), [ib, nb] = splitRef(w.b);
      return !(ia === B.id && ib === B.id && bbGroup(na) === bbGroup(nb));
    });
    this.tidy(); // the other parts go in rows beside the board; also redraws and saves
    return { placed, skipped };
  }

  /** Puts the parts in tidy rows to the right of the board. Parts pushed into a breadboard stay where they are. */
  tidy() {
    const onBoard = new Set<string>();
    for (const [a, b] of this.circuit.links ?? []) {
      onBoard.add(splitRef(a)[0]);
      onBoard.add(splitRef(b)[0]);
    }
    const x0 = board.w + 60;
    const cols = 4;
    let x = x0, y = 40, col = 0, rowH = 0;
    for (const p of this.circuit.parts) {
      if (onBoard.has(p.id)) continue;
      const [w, h] = sizeOf(p);
      if (col === cols) {
        x = x0;
        y += rowH + 30;
        col = 0;
        rowH = 0;
      }
      p.x = x;
      p.y = y;
      x += w + 30;
      rowH = Math.max(rowH, h);
      col++;
    }
    this.changed();
  }

  rewire(part: CPart, pin?: number, extra?: { clock?: number; latch?: number }) {
    const pins = new Set(this.pinsOf(part).map((n) => `${part.id}:${n}`));
    if (part.type === 'led' || part.type === 'rgb') {
      for (const w of this.circuit.wires) {
        for (const [x, y] of [[w.a, w.b], [w.b, w.a]]) {
          if (pins.has(x) && y.split(':')[0] !== UNO) {
            const other = this.circuit.parts.find((p) => p.id === splitRef(y)[0]);
            if (other?.type === 'resistor') {
              this.circuit.wires = this.circuit.wires.filter((ww) => !ww.a.startsWith(other.id + ':') && !ww.b.startsWith(other.id + ':'));
              this.circuit.parts = this.circuit.parts.filter((p) => p !== other);
              this.els.get(other.id)?.wrap.remove();
              this.els.delete(other.id);
            }
          }
        }
      }
    }
    this.circuit.wires = this.circuit.wires.filter((w) => !pins.has(w.a) && !pins.has(w.b));
    this.wirePart(part, pin, extra);
    this.changed();
  }

  /** Gives a part the 5 V of a power supply instead of the one of the board. */
  feedFrom(part: CPart, alim: CPart) {
    const pin = part.type === 'strip' ? '5V' : part.type === 'stepper' ? 'VCC' : 'V+', ref = `${part.id}:${pin}`;
    this.circuit.wires = this.circuit.wires.filter((w) => w.a !== ref && w.b !== ref);
    this.addWire(ref, `${alim.id}:5V`, '#d9342b');
    this.changed();
  }

  usedPins(except?: CPart): Set<number> {
    const used = new Set<number>();
    for (const w of this.circuit.wires) {
      if (except && (w.a.startsWith(except.id + ':') || w.b.startsWith(except.id + ':'))) continue;
      for (const r of [w.a, w.b]) {
        const [id, pin] = splitRef(r);
        const n = id === UNO ? pinNumber(pin.replace(/\.2$/, '')) : null;
        if (n !== null) used.add(n);
      }
    }
    return used;
  }

  private freePin(uno: number[], except?: CPart) {
    const prefs = firstPins(uno);
    const used = this.usedPins(except);
    const rest = uno[0] < A && !onEsp() ? boardPins().filter((n) => n >= 2 && n < A + 4) : []; // rather any free pin than a shared one
    return [...prefs, ...rest].find((p) => !used.has(p)) ?? prefs[0];
  }

  /** Wires a part on these very pins (read in a program): a signal without its pin stays free, so that it is seen. */
  wireAs(part: CPart, pins: Record<string, string>, pull?: 'down') {
    const n = (k: string) => (pins[k] === undefined ? undefined : pinNumber(pins[k]) ?? undefined), first = { led: 'A', button: '1.l', buzzer: '2', pot: 'SIG', display: 'DATA' }[part.type as string];
    if (first && n(first) === undefined) return;
    this.wirePart(part, first ? n(first) : undefined, { clock: n('CLK'), latch: n('LATCH') }, pins);
    if (pull !== 'down') return;
    // INPUT without PULLUP: the button gives 5 V, and a resistor holds the pin at 0 V when it is released
    const gnd = this.circuit.wires.find((w) => w.a === `${part.id}:2.r`)!, r = this.addPart('resistor', { x: part.x + 28, y: part.y + 62, value: 10000 });
    this.circuit.wires = this.circuit.wires.filter((w) => w !== gnd);
    this.addWire(`${part.id}:2.r`, `${UNO}:${silk(onEsp() ? '3.3V' : '5V')}`);
    this.addWire(`${part.id}:1.r`, `${r.id}:1`), this.addWire(`${r.id}:2`, `${UNO}:${silk('GND.1')}`);
  }

  private wirePart(part: CPart, pin?: number, extra?: { clock?: number; latch?: number }, pins?: Record<string, string>) {
    // on the ESP32: the names printed on the board, and 3.3 V instead of 5 V for the parts that accept it
    const U = (p: string) => `${UNO}:${silk(p === '5V' && onEsp() && !ESP_5V.has(part.type) ? '3.3V' : p)}`;
    const P = (p: string) => `${part.id}:${p}`;
    switch (part.type) {
      case 'led': {
        const n = pin ?? this.freePin([9, 10, 11, 6, 5, 3, 12, 7, 4, 2, 8, 13], part);
        const r = this.addPart('resistor', { x: part.x + 19, y: part.y + 62 });
        this.addWire(P('A'), `${r.id}:1`);
        this.addWire(`${r.id}:2`, U(pinName(n)));
        this.addWire(P('C'), U('GND.1'));
        break;
      }
      case 'button': {
        const n = pin ?? this.freePin([2, 3, 4, 5, 6, 7, 8, 12], part);
        this.addWire(P('1.l'), U(pinName(n)));
        this.addWire(P('2.r'), U('GND.1'));
        break;
      }
      case 'buzzer': {
        const n = pin ?? this.freePin([8, 7, 6, 5, 4, 3, 2, 12], part);
        this.addWire(P('2'), U(pinName(n)));
        this.addWire(P('1'), U('GND.1'));
        break;
      }
      case 'pot': {
        const n = pin ?? this.freePin([A, A + 1, A + 2, A + 3, A + 4, A + 5], part);
        this.addWire(P('VCC'), U('5V'));
        this.addWire(P('GND'), U('GND.2'));
        this.addWire(P('SIG'), U(pinName(n)));
        break;
      }
      case 'rgb': {
        const used = this.usedPins(part);
        const pwm = firstPins([9, 10, 11, 6, 5, 3]).filter((n) => !used.has(n));
        (['R', 'G', 'B'] as const).forEach((c, i) => {
          const r = this.addPart('resistor', { x: part.x - 8 + i * 22, y: part.y + 100 });
          this.addWire(P(c), `${r.id}:1`);
          this.addWire(`${r.id}:2`, U(pins ? pins[c] : pinName(pwm[i] ?? firstPins([9, 10, 11])[i])));
        });
        this.addWire(P('COM'), U('GND.1'));
        break;
      }
      case 'servo': case 'ultrasonic': case 'lcd': case 'oled': case 'light': case 'temp': case 'sound': case 'gas': case 'flame': case 'soil': case 'rain': case 'slide':
      case 'rfid': case 'motor': case 'stepper': case 'strip': case 'keypad': case 'joystick': case 'pir': case 'dht': case 'rtc': case 'relay': case 'tm1637': case 'encoder': case 'tft': case 'ir': case 'dfplayer': case 'sd': case 'touch': case 'mpu': case 'bt': case 'hx711': case 'seg7': case 'seg4': case 'ht16k33': case 'max7219': case 'pca9685': {
        const used = this.usedPins(part);
        const freePwm = (onEsp() ? firstPins([9]) : [...board.pwm].reverse()).filter((n) => !used.has(n) && ![board.sda, board.scl].includes(n));
        // usual pins first, then any other free pin of the board (analog pins work as digital too)
        const freeD = [...(onEsp() ? firstPins([7]) : []), 7, 6, 5, 4, 3, 2, 8, 12, 13, ...boardPins().filter((n) => n >= 2)]
          .filter((n, i, all) => boardPins().includes(n) && all.indexOf(n) === i && !used.has(n) && !board.analogOnly.includes(n) && !freePwm.slice(0, 1).includes(n));
        const freeA = firstPins([A, A + 1, A + 2, A + 3]).filter((n) => !used.has(n));
        let chosen = pin ?? part.want; // the pin picked by the user goes to the first signal pin
        for (const [name, need] of Object.entries(specOf(part)!)) {
          let target: string;
          if (pins?.[name] !== undefined) target = pins[name];
          else if (pins && ['pwm', 'digital', 'analog'].includes(need)) continue;
          else if (need === 'pwm') {
            target = pinName(chosen !== undefined && board.pwm.has(chosen) ? chosen : freePwm.shift() ?? 9);
            chosen = undefined;
          } else if (need === 'digital' || need === 'analog') {
            const ok = chosen !== undefined && (need === 'analog') === chosen >= A;
            target = pinName(ok ? chosen! : (need === 'analog' ? freeA : freeD).shift() ?? (need === 'analog' ? A : 7));
            chosen = undefined;
          } else if (need === 'fort' || (need === '5V' && HUNGRY.includes(part.type))) {
            const alim = this.circuit.parts.find((p) => p.type === 'alim');
            this.addWire(P(name), alim ? `${alim.id}:5V` : `${UNO}:${silk('5V')}`, '#d9342b');
            continue;
          } else target = need === 'GND' ? 'GND.2' : need === '5V' ? '5V' : need === '3.3V' ? '3.3V' : need === 'sda' ? board.sdaPin : need === 'mosi' ? pinName(board.mosi) : need === 'miso' ? pinName(board.miso) : need === 'sck' ? pinName(board.sck) : board.sclPin;
          const n = pinNumber(target);
          if (n !== null) for (const list of [freeD, freeA, freePwm]) if (list.includes(n)) list.splice(list.indexOf(n), 1); // taken now
          this.addWire(P(name), U(target));
        }
        break;
      }
      case 'custom':
        for (const [name, to] of Object.entries(pins ?? {})) this.addWire(P(name), U(to));
        break;
      case 'alim':
        this.addWire(P('GND'), U('GND.1')); // the 5 V and the 3.3 V stay apart from those of the board
        break;
      case 'display': {
        const used = this.usedPins(part);
        const free = firstPins([9]).filter((x) => !used.has(x) && ![board.sda, board.scl].includes(x));
        const triplets: [number, number, number][] = chip() === 'esp32' ? [[13, 14, 27], [26, 25, 4], [16, 17, 5]] : onEsp() ? [[free[0] ?? 5, free[1] ?? 6, free[2] ?? 7]] : [[A + 1, A + 2, A + 3], [5, 6, 7], [10, 11, 12], [2, 3, 4]];
        const t: [number, number, number] =
          pin !== undefined ? [pin, extra?.clock ?? pin + 1, extra?.latch ?? pin + 2] : triplets.find((tr) => tr.every((x) => !used.has(x))) ?? triplets[0];
        this.addWire(P('VCC'), U('5V'));
        this.addWire(P('GND'), U('GND.3'));
        this.addWire(P('DATA'), U(pinName(t[0])));
        this.addWire(P('CLK'), U(pinName(t[1])));
        this.addWire(P('LATCH'), U(pinName(t[2])));
        break;
      }
    }
  }

  private freeSpot(type: PartType, w: number, h: number) {
    if (type === 'breadboard') {
      const n = this.circuit.parts.filter((p) => p.type === 'breadboard').length;
      return { x: -360, y: -40 + n * 200 };
    }
    const bottom = ['pot', 'display', 'lcd', 'oled', 'light', 'temp', 'sound', 'gas', 'flame', 'soil', 'rain', 'slide', 'joystick', 'rtc', 'ht16k33', 'pca9685', 'alim'].includes(type);
    const extraH = type === 'led' || type === 'rgb' ? 80 : 0; // room for the series resistor
    const firstRow = type === 'button' ? 1 : 0;
    const rowY = (row: number) => (bottom ? board.h + 70 + row * 150 : -70 - row * 210 - h - extraH);
    const boxes = this.circuit.parts.map((p) => {
      const [pw, ph] = sizeOf(p);
      return { x: p.x, y: p.y, w: pw, h: ph + (p.type === 'led' || p.type === 'rgb' ? 80 : 0) };
    });
    for (let row = firstRow; row < 8; row++) {
      const y = rowY(row);
      for (let x = -60; x < 700; x += 10) {
        const hit = boxes.some((b) => x < b.x + b.w + 34 && x + w + 34 > b.x && y < b.y + b.h + 30 && y + h + extraH + 30 > b.y);
        if (!hit) return { x, y };
      }
    }
    return { x: 0, y: rowY(firstRow) };
  }

  pinsOf(part: CPart): string[] {
    const el = this.els.get(part.id)?.el;
    return (el?.pinInfo ?? []).map((p: any) => p.name);
  }

  /* ----- DOM ----- */
  private addElement(id: string, el: HTMLElement, x: number, y: number) {
    const wrap = document.createElement('div');
    wrap.className = 'cpart';
    wrap.dataset.id = id;
    wrap.tabIndex = 0, wrap.setAttribute('role', 'group'); // reached with Tab, wired with Enter (blockkeys.ts)
    wrap.style.left = x + 'px';
    wrap.style.top = y + 'px';
    wrap.appendChild(el);
    const badge = document.createElement('span');
    badge.className = 'badge';
    wrap.appendChild(badge);
    const layer = this.world.querySelector('.part-layer')!;
    if (el.tagName === 'BA-BREADBOARD') layer.prepend(wrap);
    else layer.appendChild(wrap);
    this.els.set(id, { wrap, el });
    this.bindPart(wrap, id);
    const done = (el as any).updateComplete;
    if (done?.then) done.then(() => this.refresh());
  }

  /** The picture of a part, for the lists: the same drawing as in the montage. */
  static picture(type: PartType, extra: Partial<CPart> = {}): { el: HTMLElement; w: number; h: number } {
    const p = { id: 'pic', type, x: 0, y: 0, ...extra } as CPart;
    const [w, h] = sizeOf(p);
    const el = CircuitEditor.drawingOf(p);
    if (type === 'led') el.setAttribute('color', 'red');
    if (type === 'button') el.setAttribute('color', 'blue');
    return { el, w, h };
  }

  /** The drawing of this very part (its model, its size), to show it somewhere else. */
  static pictureOf(p: CPart): any {
    const el = CircuitEditor.drawingOf(p);
    if (p.type === 'tm1637' && p.points) el.setAttribute('points', '');
    return el;
  }

  private static drawingOf(p: CPart): any {
    const tag: Record<PartType, string> = {
      led: 'wokwi-led', resistor: 'wokwi-resistor', button: 'wokwi-pushbutton', buzzer: 'wokwi-buzzer', pot: 'wokwi-potentiometer', display: 'ba-afficheur',
      servo: 'wokwi-servo', ultrasonic: 'wokwi-hc-sr04', lcd: p.rows === 4 ? 'wokwi-lcd2004' : 'wokwi-lcd1602', oled: 'ba-oled', rgb: 'wokwi-rgb-led',
      light: 'wokwi-photoresistor-sensor', temp: 'wokwi-ntc-temperature-sensor', breadboard: 'ba-breadboard',
      motor: 'ba-moteur', stepper: 'ba-pasapas', strip: 'ba-ruban', keypad: 'wokwi-membrane-keypad', joystick: 'wokwi-analog-joystick',
      pir: 'wokwi-pir-motion-sensor', dht: 'wokwi-dht22', rtc: 'wokwi-ds1307', relay: 'ba-relais', tm1637: p.digits === 6 ? 'ba-tm1637-6' : 'ba-tm1637', pca9685: 'ba-pca9685', alim: 'ba-alim', ht16k33: 'ba-ht16k33', max7219: 'ba-max7219', encoder: 'wokwi-ky-040', sound: 'wokwi-small-sound-sensor', gas: 'wokwi-gas-sensor', flame: 'wokwi-flame-sensor', tft: p.tftChip ? 'ba-tft' : 'wokwi-ili9341', ir: 'ba-ir', dfplayer: 'ba-dfplayer', sd: 'wokwi-microsd-card', touch: 'ba-tactile', soil: 'ba-sol', mpu: 'ba-mpu', bt: 'ba-bluetooth', rfid: 'ba-rfid', rain: 'ba-pluie', slide: 'ba-glissiere', hx711: 'ba-balance', seg7: 'wokwi-7segment', seg4: 'wokwi-7segment', custom: 'ba-module',
    };
    const el = document.createElement(tag[p.type]) as any;
    if (p.type === 'lcd') el.setAttribute('pins', p.lcdBus === 'parallele' ? 'full' : 'i2c');
    if (p.type === 'tft' && p.tftChip) el.setAttribute('chip', p.tftChip);
    if (p.type === 'oled' && p.oledChip === 'st7567') el.setAttribute('chip', 'st7567');
    if (p.type === 'keypad') el.connector = true; // its flat cable, where the pins are
    if (p.type === 'seg4') el.setAttribute('digits', '4'), (el.values = new Array(32).fill(0));
    if (p.type === 'strip') {
      el.setAttribute('count', String(p.count ?? 8));
      p.cols ? el.setAttribute('cols', String(p.cols)) : el.removeAttribute('cols');
      el.setAttribute('zigzag', p.zigzag ? '1' : '0');
    }
    if (p.type === 'custom' && p.custom) {
      el.setAttribute('label', p.custom.label);
      el.setAttribute('color', p.custom.color);
      el.setAttribute('pins', p.custom.pins.join(','));
    }
    return el;
  }

  private createPartElement(p: CPart) {
    const el = CircuitEditor.drawingOf(p);
    this.addElement(p.id, el, p.x, p.y);
    this.applyAttrs(p);
    if (p.sensor !== undefined) this.addSensorControl(p);
  }

  applyAttrs(p: CPart) {
    const el = this.els.get(p.id)?.el;
    if (!el) return;
    if (p.color) el.setAttribute('color', p.color);
    if (p.type === 'tm1637') el.toggleAttribute('points', !!p.points);
    if (p.type === 'resistor') el.setAttribute('value', String(p.value ?? 220));
    if (p.type === 'pot') {
      el.min = 0;
      el.max = 1023;
      if (el.value === undefined || el.value === null || el.value === '') el.value = 512;
    }
  }

  /** Slider under a sensor to choose what it measures in the simulation. */
  private addSensorControl(p: CPart) {
    const wrap = this.els.get(p.id)!.wrap;
    const syncs: (() => void)[] = [];
    this.sensorSync.set(p.id, syncs);
    if (p.type === 'pir') {
      const box = document.createElement('label');
      box.className = 'sensor-ctl';
      box.innerHTML = `<input type="checkbox"> quelqu’un bouge`;
      const cb = box.querySelector('input')!;
      syncs.push(() => (cb.checked = !!p.sensor));
      cb.addEventListener('change', () => ((p.sensor = cb.checked ? 1 : 0), this.onChange()));
      wrap.appendChild(box);
      return syncs[0]();
    }
    for (const { key, min, max, label } of sensorRanges(p) as (Range & { key: 'sensor' | 'sensor2' })[]) {
      p[key] ??= p.type === 'dht' ? 50 : 0;
      const box = document.createElement('label');
      box.className = 'sensor-ctl';
      box.innerHTML = `<input type="range" min="${min}" max="${max}"><span></span>`;
      const input = box.querySelector('input')!;
      const out = box.querySelector('span')!;
      const show = () => (out.textContent = `${p.curves?.[key] ? '📈 ' : ''}${String(p[key]).replace('.', ',')}${label.startsWith('°') && p.type === 'mpu' ? '' : ' '}${label}`);
      syncs.push(() => ((input.value = String(p[key])), show()));
      show();
      input.value = String(p[key]);
      input.addEventListener('input', () => ((p[key] = Number(input.value)), show()));
      input.addEventListener('change', () => this.onChange());
      wrap.appendChild(box);
    }
    if (p.type === 'mpu') {
      const shake = document.createElement('button');
      shake.className = 'sensor-ctl mpu-shake';
      shake.textContent = '〰 secouer';
      shake.onclick = () => this.els.get(p.id)?.el.dispatchEvent(new Event('mpu-shake'));
      wrap.appendChild(shake);
    }
  }
  private sensorSync = new Map<string, (() => void)[]>();
  /** A reading was changed by a curve or a scenario: its slider follows. */
  syncSensor(id: string) {
    for (const f of this.sensorSync.get(id) ?? []) f();
  }

  /** The size of each part, read once per drawing: asking the page again after each pin added is what made big circuits slow. */
  private sizes: Map<string, [number, number]> | null = null;
  private sizeOf(id: string, el: HTMLElement): [number, number] {
    const known = this.sizes?.get(id);
    if (known) return known;
    const size: [number, number] = [el.offsetWidth, el.offsetHeight];
    this.sizes?.set(id, size);
    return size;
  }

  private pinPos(ref: string): { x: number; y: number; dir: [number, number] } | null {
    const [id, name] = splitRef(ref);
    const entry = this.els.get(id);
    if (!entry) return null;
    const info = (entry.el.pinInfo ?? []).find((p: any) => p.name === name);
    if (!info) return null;
    const part = this.circuit.parts.find((p) => p.id === id);
    const ox = id === UNO ? 0 : part!.x;
    const oy = id === UNO ? 0 : part!.y;
    let lx = info.x;
    let ly = info.y;
    const [ew, eh0] = this.sizeOf(id, entry.el);
    let w = ew || SIZES[part?.type ?? 'led'][0];
    let h = eh0 || SIZES[part?.type ?? 'led'][1];
    if (id === UNO) {
      w = board.w;
      h = board.h;
    }
    if (part?.rot === 90) {
      const eh = eh0 || 11.33;
      [lx, ly] = [eh - info.y, info.x];
      [w, h] = [eh, ew || 59];
    }
    // Direction in which a wire leaves the pin (outwards from the part's centre)
    const dx = lx - w / 2;
    const dy = ly - h / 2;
    const dir: [number, number] = Math.abs(dy) / h >= Math.abs(dx) / w ? [0, Math.sign(dy) || 1] : [Math.sign(dx) || 1, 0];
    return { x: ox + lx, y: oy + ly, dir };
  }

  refresh() {
    this.sizes = new Map();
    try {
      this.draw();
    } finally {
      this.sizes = null;
    }
    this.afterRefresh();
  }

  /** « Pannes à essayer »: what is unplugged for now, in the simulation only. */
  unplugged: { wires: Set<string>; parts: Set<string>; dead: Set<string> } | null = null;
  /** A wire clicked while the simulation runs. */
  onLockedWire: ((id: string) => void) | null = null;
  markUnplugged() {
    const u = this.unplugged;
    this.svg.querySelectorAll<SVGGElement>('g.wire').forEach((g) => g.classList.toggle('cut', !!u?.wires.has(g.dataset.id!)));
    for (const [id, { wrap }] of this.els) wrap.classList.toggle('gone', !!u?.parts.has(id)), wrap.classList.toggle('dead', !!u?.dead.has(id) && !u.parts.has(id));
  }
  /** The wires under the mouse (or those of the pin): bright, with their two ends named; the rest fades. */
  private hot = '';
  private hotTimer = 0;
  light(ids: string[]) {
    const key = ids.join();
    if (key === this.hot && this.svg.classList.contains('focus') === !!key) return;
    this.hot = key;
    this.pinLayer.querySelectorAll('.wtip').forEach((x) => x.remove());
    this.svg.classList.toggle('focus', !!key);
    this.stage.classList.toggle('wire-focus', !!key);
    this.svg.querySelectorAll<SVGGElement>('g.wire').forEach((g) => { const on = ids.includes(g.dataset.id!); g.classList.toggle('lit', on); if (on && g.nextElementSibling) this.svg.append(g); });
    const seen = new Set<string>();
    for (const w of this.circuit.wires) if (ids.includes(w.id)) for (const [ref, other] of [[w.a, w.b], [w.b, w.a]]) {
      const pos = this.pinPos(ref), far = this.pinPos(other);
      if (!pos || seen.has(ref)) continue;
      seen.add(ref);
      const el = document.createElement('div'), pin = splitRef(ref)[1].replace(/\.(l|r|\d)$/, '');
      el.className = 'wtip' + (far && far.x < pos.x ? ' right' : '');
      el.style.left = pos.x + 'px', (el.style.top = pos.y + 'px');
      el.style.setProperty('--c', w.color);
      if (ids.length < 4) el.append(Object.assign(document.createElement('b'), { textContent: pin }));
      this.pinLayer.append(el);
    }
  }
  private lightAt(target: Element | null) {
    clearTimeout(this.hotTimer);
    const busy = this.draft || this.grab || this.band || this.pencil, g = busy ? null : target?.closest<SVGGElement>('g.wire'), pin = busy ? undefined : (target?.closest('.pin, .wend') as HTMLElement | null)?.dataset;
    const ids = g ? [g.dataset.id!] : pin?.wire ? [pin.wire] : pin?.ref ? this.circuit.wires.filter((w) => w.a === pin.ref || w.b === pin.ref).map((w) => w.id) : [];
    this.hotTimer = window.setTimeout(() => this.light(ids), ids.length ? 90 : 160);
  }

  private draw() {
    this.hot = '', this.svg.classList.remove('focus'), this.stage.classList.remove('wire-focus');
    const lanes = this.lanes();
    this.els.get(UNO)?.wrap.setAttribute('aria-label', 'Arduino');
    // Part positions & rotation
    for (const p of this.circuit.parts) {
      {
        const e = this.els.get(p.id), name = partLabel(this.circuit, p);
        e?.wrap.setAttribute('aria-label', name);
        e?.el.shadowRoot?.querySelectorAll('input, [role=slider], button').forEach((x: Element) => x.setAttribute('aria-label', name)); // the knob one can turn with the arrows
      }
      const entry = this.els.get(p.id);
      if (!entry) continue;
      entry.wrap.style.left = p.x + 'px';
      entry.wrap.style.top = p.y + 'px';
      if (p.rot === 90) {
        const eh = entry.el.offsetHeight || 11.33;
        entry.el.style.transformOrigin = '0 0';
        entry.el.style.transform = `translate(${eh}px, 0) rotate(90deg)`;
      }
      entry.wrap.classList.toggle('selected', this.selected?.part === p.id || this.multi.has('p:' + p.id));
      const badge = entry.wrap.querySelector('.badge') as HTMLElement;
      const st = this.partState.get(p.id);
      badge.className = 'badge ' + (st ?? '');
      badge.textContent = st === 'error' ? '!' : st === 'warn' ? '!' : st === 'ok' ? '✓' : '';
    }
    // Wires
    const connected = new Set<string>();
    let paths = '';
    for (const w of this.circuit.wires) {
      const a = this.pinPos(w.a);
      const b = this.pinPos(w.b);
      if (!a || !b) continue;
      connected.add(w.a);
      connected.add(w.b);
      if (this.grab?.wire === w) continue; // the end being carried is drawn as the draft
      const d = w.style === 'libre' ? this.freehand(a, b, w.pts ?? []) : w.style === 'droit' || w.pts?.length ? this.elbow(a, b, w.pts ?? []) : this.curve(a, b, lanes.get(w.id));
      const sel = this.selected?.wire === w.id || this.multi.has('w:' + w.id) ? ' selected' : '';
      paths += `<g class="wire${sel}" data-id="${w.id}"><path class="halo" d="${d}"/><path class="core" d="${d}" stroke="${w.color}"/><path class="hit" d="${d}"/></g>`;
    }
    if (this.draft) {
      const a = this.pinPos(this.draft.from);
      if (a) paths += `<path class="draft" d="M${a.x},${a.y} L${this.draft.x},${this.draft.y}"/>`;
    }
    if (this.band) {
      const b = this.band;
      paths += `<rect class="band" x="${Math.min(b.x0, b.x1)}" y="${Math.min(b.y0, b.y1)}" width="${Math.abs(b.x1 - b.x0)}" height="${Math.abs(b.y1 - b.y0)}"/>`;
    }
    if (this.pencil) {
      const a = this.pinPos(this.pencil.from);
      if (a) paths += `<path class="pencil" d="${this.freehand(a, { x: this.pencil.x, y: this.pencil.y }, this.pencil.pts)}"/>`;
    }
    const m = this.measure;
    if (m.a) {
      paths += `<circle cx="${m.a.x}" cy="${m.a.y}" r="3" class="mes-dot"/>`;
      if (m.b) {
        const cm = Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y) / CircuitEditor.PX_PER_CM;
        const mx = (m.a.x + m.b.x) / 2, my = (m.a.y + m.b.y) / 2;
        paths += `<line x1="${m.a.x}" y1="${m.a.y}" x2="${m.b.x}" y2="${m.b.y}" class="mes-line"/><circle cx="${m.b.x}" cy="${m.b.y}" r="3" class="mes-dot"/>
          <text x="${mx}" y="${my - 6}" class="mes-label" text-anchor="middle">${cm.toFixed(1).replace('.', ',')} cm</text>`;
      }
    }
    this.svg.innerHTML = paths;
    this.markUnplugged();
    // Pins
    const linked = new Set((this.circuit.links ?? []).flat());
    this.pinLayer.innerHTML = '';
    const dots = document.createDocumentFragment();
    const bbs = new Set(this.circuit.parts.filter((p) => p.type === 'breadboard').map((p) => p.id));
    const all: string[] = [];
    for (const [id, { el }] of this.els) for (const p of el.pinInfo ?? []) all.push(`${id}:${p.name}`);
    for (const ref of all) {
      const pos = this.pinPos(ref);
      if (!pos) continue;
      const [id, name] = splitRef(ref);
      if (id === UNO && board.hide.test(name)) continue;
      const dot = document.createElement('div');
      const bb = bbs.has(id);
      dot.className = 'pin' + (bb ? ' bb' : '') + (connected.has(ref) || linked.has(ref) ? ' on' : '') + (this.draft?.from === ref ? ' from' : '');
      dot.style.left = pos.x + 'px';
      dot.style.top = pos.y + 'px';
      dot.dataset.ref = ref;
      dot.title = describePin(this.circuit, ref);
      dots.appendChild(dot);
    }
    this.pinLayer.appendChild(dots);
    // Grip on each wire end: drag it to another pin, or into the void to unplug it
    if (!this.locked) {
      for (const w of this.circuit.wires) {
        for (const end of ['a', 'b'] as const) {
          const pos = this.pinPos(w[end]);
          if (!pos) continue;
          const g = document.createElement('div');
          g.className = 'wend';
          g.style.left = pos.x + 'px';
          g.style.top = pos.y + 'px';
          g.style.borderColor = w.color;
          g.dataset.wire = w.id;
          g.dataset.end = end;
          g.dataset.ref = w[end]; // hovering the wire end measures the pin under it
          g.title = 'Glisser pour changer de broche · lâcher dans le vide pour décâbler';
          this.pinLayer.appendChild(g);
        }
      }
    }
    // Bend handles of the selected wire
    const selWire = this.circuit.wires.find((w) => w.id === this.selected?.wire);
    if (selWire && !this.locked && selWire.style !== 'libre') {
      (selWire.pts ?? []).forEach(([x, y], i) => {
        const h = document.createElement('div');
        h.className = 'bend';
        h.style.left = x + 'px';
        h.style.top = y + 'px';
        h.dataset.wire = selWire.id;
        h.dataset.i = String(i);
        h.title = 'Glisser pour déplacer · double-clic pour enlever ce coude';
        this.pinLayer.appendChild(h);
      });
    }
  }

  /** Right-angle wire: leaves each pin straight, then goes through the bend points. */
  private elbow(a: { x: number; y: number; dir: [number, number] }, b: { x: number; y: number; dir: [number, number] }, pts: [number, number][]) {
    const out: [number, number][] = [[a.x, a.y], [a.x + a.dir[0] * 14, a.y + a.dir[1] * 14], ...pts, [b.x + b.dir[0] * 14, b.y + b.dir[1] * 14], [b.x, b.y]];
    let d = `M${out[0][0]},${out[0][1]} L${out[1][0]},${out[1][1]}`;
    for (let i = 2; i < out.length; i++) {
      const [px, py] = out[i - 1];
      const [qx, qy] = out[i];
      const vertical = i === 2 ? a.dir[1] !== 0 : out[i - 2][0] === px; // keep going the same way first
      d += vertical ? ` L${px},${qy} L${qx},${qy}` : ` L${qx},${py} L${qx},${qy}`;
    }
    return d;
  }

  /** Adds a bend point where the user double-clicked on a wire. */
  private addBend(w: Wire, x: number, y: number) {
    const pts = (w.pts ??= []);
    const a = this.pinPos(w.a);
    const b = this.pinPos(w.b);
    if (!a || !b) return;
    const all: [number, number][] = [[a.x, a.y], ...pts, [b.x, b.y]];
    let best = 0;
    let bestCost = Infinity;
    for (let i = 0; i < all.length - 1; i++) {
      const cost = Math.hypot(all[i][0] - x, all[i][1] - y) + Math.hypot(all[i + 1][0] - x, all[i + 1][1] - y) - Math.hypot(all[i + 1][0] - all[i][0], all[i + 1][1] - all[i][1]);
      if (cost < bestCost) [best, bestCost] = [i, cost];
    }
    pts.splice(best, 0, [Math.round(x / 5) * 5, Math.round(y / 5) * 5]);
  }

  /** Wires between the same two things: the longest one goes the furthest around, so they do not lie on each other. */
  private lanes(): Map<string, number> {
    const groups = new Map<string, { id: string; d: number }[]>(), out = new Map<string, number>();
    for (const w of this.circuit.wires) {
      if (w.style || w.pts?.length) continue;
      const a = this.pinPos(w.a), b = this.pinPos(w.b);
      if (!a || !b) continue;
      const key = [splitRef(w.a)[0], splitRef(w.b)[0]].sort().join('|');
      groups.set(key, [...(groups.get(key) ?? []), { id: w.id, d: Math.hypot(b.x - a.x, b.y - a.y) }]);
    }
    for (const l of groups.values()) if (l.length > 1) l.sort((x, y) => x.d - y.d).forEach((x, i) => out.set(x.id, i * Math.min(9, 60 / l.length)));
    return out;
  }
  private curve(a: { x: number; y: number; dir: [number, number] }, b: { x: number; y: number; dir: [number, number] }, lane = 0) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const k = Math.min(70, dist / 2.2) + 8 + lane * Math.min(1, dist / 160);
    return `M${a.x},${a.y} C${a.x + a.dir[0] * k},${a.y + a.dir[1] * k} ${b.x + b.dir[0] * k},${b.y + b.dir[1] * k} ${b.x},${b.y}`;
  }

  select(sel: { part?: string; wire?: string } | null) {
    this.selected = sel;
    this.refresh();
    const part = sel?.part ? this.circuit.parts.find((p) => p.id === sel.part) : undefined;
    const wire = sel?.wire ? this.circuit.wires.find((w) => w.id === sel.wire) : undefined;
    this.onSelect(part || wire ? { part, wire } : null);
  }

  setMode(m: 'normal' | 'select' | 'pencil') {
    this.mode = m;
    this.draft = null;
    this.pencil = null;
    this.band = null;
    if (m !== 'select') this.multi.clear();
    this.refresh();
    this.onMode(m);
  }

  /** Empties the circuit (the board stays). One change, so Ctrl+Z brings everything back. */
  clearAll() {
    this.multi.clear();
    this.load({ version: 2, board: this.circuit.board, parts: [], wires: [] });
    this.changed();
  }

  private toggleMulti(key: string, extend: boolean) {
    if (!extend && !this.multi.has(key)) this.multi.clear();
    if (extend && this.multi.has(key)) this.multi.delete(key);
    else this.multi.add(key);
    this.refresh();
  }

  /** Selects the parts and wires whose box (or middle, for a wire) is inside the frame. */
  private selectInRect(b: { x0: number; y0: number; x1: number; y1: number; extend: boolean }) {
    const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
    if (!b.extend) this.multi.clear();
    for (const p of this.circuit.parts) {
      const wrap = this.els.get(p.id)?.wrap;
      if (!wrap) continue;
      const r = wrap.getBoundingClientRect();
      const a = this.toWorld({ clientX: r.left, clientY: r.top });
      const c = this.toWorld({ clientX: r.right, clientY: r.bottom });
      if (c.x >= x0 && a.x <= x1 && c.y >= y0 && a.y <= y1) this.multi.add('p:' + p.id);
    }
    for (const w of this.circuit.wires) {
      const a = this.pinPos(w.a);
      const c = this.pinPos(w.b);
      if (!a || !c) continue;
      const mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) this.multi.add('w:' + w.id);
    }
  }

  /** The path of a hand-drawn cable: through each point, in order. */
  private freehand(a: { x: number; y: number }, b: { x: number; y: number }, pts: [number, number][]): string {
    return `M${a.x},${a.y}` + pts.map(([x, y]) => ` L${x},${y}`).join('') + ` L${b.x},${b.y}`;
  }

  deleteSelected() {
    if (this.locked) return;
    if (this.multi.size) {
      const parts = new Set([...this.multi].filter((k) => k.startsWith('p:')).map((k) => k.slice(2)));
      const wires = new Set([...this.multi].filter((k) => k.startsWith('w:')).map((k) => k.slice(2)));
      this.multi.clear();
      this.circuit.parts = this.circuit.parts.filter((p) => !parts.has(p.id));
      for (const id of parts) {
        this.els.get(id)?.wrap.remove();
        this.els.delete(id);
      }
      this.circuit.wires = this.circuit.wires.filter((w) => !wires.has(w.id) && ![...parts].some((id) => w.a.startsWith(id + ':') || w.b.startsWith(id + ':')));
      this.selected = null;
      this.onSelect(null);
      this.changed();
      return;
    }
    if (!this.selected) return;
    const part = this.circuit.parts.find((p) => p.id === this.selected!.part);
    const wire = this.circuit.wires.find((w) => w.id === this.selected!.wire);
    if (part) this.removePart(part);
    else if (wire) this.removeWire(wire);
  }

  /* ----- view ----- */
  /** The drawing enlarged around one pin, in `host`: this wire alone is bright. False when the pin does not exist any more. */
  lens(host: HTMLElement, ref: string, wire?: string): boolean {
    const at = this.pinPos(ref);
    if (!at) return false;
    const w = this.world.cloneNode(true) as HTMLElement, W = host.clientWidth, H = host.clientHeight, on = splitRef(ref)[0];
    w.querySelector('.pin-layer')!.innerHTML = '';
    w.querySelectorAll('.selected').forEach((x) => x.classList.remove('selected'));
    w.querySelectorAll('.badge, .sensor-ctl').forEach((x) => x.remove());
    w.querySelectorAll<SVGGElement>('g.wire').forEach((g) => (g.dataset.id === wire ? g.classList.add('ow-this') : g.classList.add('ow-other')));
    // the whole part when it is small, else what is around the pin
    const p = this.circuit.parts.find((x) => x.id === on), [pw, ph] = p ? sizeOf(p) : [board.w, board.h];
    const s = Math.max(1.6, Math.min(3.4, (0.8 * W) / pw, (0.8 * H) / ph));
    const ox = p?.x ?? 0, oy = p?.y ?? 0, place = (pin: number, from: number, size: number, room: number) => (size * s <= room * 0.95 ? room / 2 - (from + size / 2) * s : Math.max(room - (from + size) * s - 24, Math.min(24 - from * s, room / 2 - pin * s)));
    w.style.transform = `translate(${place(at.x, ox, pw, W)}px, ${place(at.y, oy, ph, H)}px) scale(${s})`;
    w.insertAdjacentHTML('beforeend', `<div class="ow-pin" style="left:${at.x}px;top:${at.y}px"></div>`);
    host.replaceChildren(w);
    return true;
  }
  private applyView() {
    this.world.style.transform = `translate(${this.view.x}px, ${this.view.y}px) scale(${this.view.s})`;
  }

  fit() {
    const drawn = this.elementFor(UNO) as HTMLElement | undefined; // the ESP32 is taller than its place
    const xs = [0, Math.max(drawn?.offsetWidth || 0, board.w)];
    const ys = [0, Math.max(drawn?.offsetHeight || 0, board.h)];
    for (const p of this.circuit.parts) {
      const [w, h] = sizeOf(p);
      xs.push(p.x, p.x + w);
      ys.push(p.y, p.y + h);
    }
    for (const n of this.circuit.notes ?? []) {
      const b = noteBox(n);
      xs.push(b.x, b.x + b.w);
      ys.push(b.y, b.y + b.h);
    }
    const minX = Math.min(...xs) - 30, maxX = Math.max(...xs) + 30;
    const minY = Math.min(...ys) - 30, maxY = Math.max(...ys) + 30;
    const W = this.stage.clientWidth || 360;
    const H = this.stage.clientHeight || 360;
    const s = Math.min(1.15, W / (maxX - minX), H / (maxY - minY));
    this.view = { s, x: (W - (maxX - minX) * s) / 2 - minX * s, y: (H - (maxY - minY) * s) / 2 - minY * s };
    this.applyView();
  }

  private isVisible(p: CPart) {
    const [w, h] = sizeOf(p);
    const x = p.x * this.view.s + this.view.x;
    const y = p.y * this.view.s + this.view.y;
    return x >= 0 && y >= 0 && x + w * this.view.s <= this.stage.clientWidth && y + h * this.view.s <= this.stage.clientHeight;
  }

  isPicked(id: string) {
    return this.multi.size ? this.multi.has('p:' + id) : this.selected?.part === id;
  }
  afterRefresh = () => {};
  get selection() {
    return this.selected;
  }
  get zoomLevel() {
    return this.view.s;
  }

  zoom(f: number, cx?: number, cy?: number) {
    const W = this.stage.clientWidth;
    const H = this.stage.clientHeight;
    cx ??= W / 2;
    cy ??= H / 2;
    const s = Math.max(0.25, Math.min(3, this.view.s * f));
    this.view.x = cx - ((cx - this.view.x) * s) / this.view.s;
    this.view.y = cy - ((cy - this.view.y) * s) / this.view.s;
    this.view.s = s;
    this.applyView();
  }

  toWorld(e: { clientX: number; clientY: number }) {
    const r = this.stage.getBoundingClientRect();
    return { x: (e.clientX - r.left - this.view.x) / this.view.s, y: (e.clientY - r.top - this.view.y) / this.view.s };
  }

  /* ----- interactions ----- */
  private bindStage() {
    let pan: { x: number; y: number; vx: number; vy: number } | null = null;
    let lastPin = { ref: '', t: 0 };
    let lastWire = { id: '', t: 0 };
    let lastBend = { id: '', t: 0 };
    let bendDrag: { w: Wire; i: number } | null = null;
    this.stage.addEventListener('pointerdown', (e) => {
      const t = e.target as Element;
      if (this.measuring) {
        const p = this.toWorld(e);
        if (!this.measure.a || this.measure.b) this.measure = { a: { x: p.x, y: p.y } };
        else this.measure.b = { x: p.x, y: p.y };
        this.refresh();
        return;
      }
      const grip = t.closest('.wend') as HTMLElement | null;
      if (grip && !this.locked) {
        e.preventDefault();
        e.stopPropagation();
        const w = this.circuit.wires.find((x) => x.id === grip.dataset.wire);
        if (w) {
          const end = grip.dataset.end as 'a' | 'b';
          const other = end === 'a' ? w.b : w.a;
          const p = this.toWorld(e);
          this.grab = { wire: w, end };
          this.draft = { from: other, x: p.x, y: p.y };
          try {
            this.stage.setPointerCapture(e.pointerId);
          } catch {
            /* no real pointer (tests) */
          }
          this.refresh();
        }
        return;
      }
      const pin = t.closest('.pin') as HTMLElement | null;
      if (pin) {
        e.preventDefault();
        e.stopPropagation();
        if (this.locked) return;
        const ref = pin.dataset.ref!;
        if (this.mode === 'pencil') {
          const w = this.toWorld(e);
          this.pencil = { from: ref, pts: [], x: w.x, y: w.y, last: [w.x, w.y] };
          try { this.stage.setPointerCapture(e.pointerId); } catch { /* no real pointer */ }
          this.refresh();
          return;
        }
        // Double click on an Arduino pin: "what do you want to connect here?"
        const now = performance.now();
        const dbl = lastPin.ref === ref && now - lastPin.t < 400;
        lastPin = { ref, t: now };
        if (dbl) {
          const [id, name] = splitRef(ref);
          const n = id === UNO ? pinNumber(name.replace(/\.2$/, '')) : null;
          this.draft = null;
          this.refresh();
          if (n !== null) {
            const r = this.stage.getBoundingClientRect();
            this.onPinMenu(n, e.clientX - r.left, e.clientY - r.top);
          }
          return;
        }
        if (this.draft && this.draft.from !== ref) {
          this.finishWire(ref);
        } else {
          const w = this.toWorld(e);
          this.draft = { from: ref, x: w.x, y: w.y };
          this.refresh();
        }
        return;
      }
      const bend = t.closest('.bend') as HTMLElement | null;
      if (bend) {
        e.stopPropagation();
        const w = this.circuit.wires.find((x) => x.id === bend.dataset.wire)!;
        const i = Number(bend.dataset.i);
        const now = performance.now();
        if (lastBend.id === w.id + i && now - lastBend.t < 400) {
          w.pts!.splice(i, 1);
          lastBend = { id: '', t: 0 };
          this.changed();
          return;
        }
        lastBend = { id: w.id + i, t: now };
        bendDrag = { w, i };
        try { this.stage.setPointerCapture(e.pointerId); } catch { /* no real pointer */ }
        return;
      }
      const wire = t.closest('.wire') as SVGGElement | null;
      if (wire) {
        if (this.locked) return void this.onLockedWire?.(wire.dataset.id!);
        const w = this.circuit.wires.find((x) => x.id === wire.dataset.id);
        const now = performance.now();
        if (w && lastWire.id === w.id && now - lastWire.t < 400) {
          const p = this.toWorld(e);
          this.addBend(w, p.x, p.y);
          lastWire = { id: '', t: 0 };
          this.changed();
        } else lastWire = { id: w?.id ?? '', t: now };
        if (this.mode === 'select') {
          this.toggleMulti('w:' + wire.dataset.id, e.shiftKey);
          return;
        }
        this.select({ wire: wire.dataset.id });
        return;
      }
      if (t.closest('.cpart')) return;
      if (this.draft) {
        this.draft = null;
        this.refresh();
      }
      if (this.mode === 'select') {
        const w = this.toWorld(e);
        this.band = { x0: w.x, y0: w.y, x1: w.x, y1: w.y, extend: e.shiftKey };
        if (!e.shiftKey) this.multi.clear();
        try { this.stage.setPointerCapture(e.pointerId); } catch { /* no real pointer */ }
        this.refresh();
        return;
      }
      this.select(null);
      pan = { x: e.clientX, y: e.clientY, vx: this.view.x, vy: this.view.y };
      try { this.stage.setPointerCapture(e.pointerId); } catch { /* no real pointer */ }
    });
    this.stage.addEventListener('pointerover', (e) => e.pointerType !== 'touch' && this.lightAt(e.target as Element));
    this.stage.addEventListener('pointerleave', () => this.lightAt(null));
    this.stage.addEventListener('pointermove', (e) => {
      if (this.band) {
        const w = this.toWorld(e);
        this.band.x1 = w.x;
        this.band.y1 = w.y;
        this.refresh();
        return;
      }
      if (this.pencil) {
        const w = this.toWorld(e);
        this.pencil.x = w.x;
        this.pencil.y = w.y;
        const [lx, ly] = this.pencil.last;
        if (Math.hypot(w.x - lx, w.y - ly) > 12 && this.pencil.pts.length < 40) {
          this.pencil.pts.push([Math.round(w.x / 5) * 5, Math.round(w.y / 5) * 5]);
          this.pencil.last = [w.x, w.y];
        }
        this.refresh();
        return;
      }
      if (bendDrag) {
        const p = this.toWorld(e);
        bendDrag.w.pts![bendDrag.i] = [Math.round(p.x / 5) * 5, Math.round(p.y / 5) * 5];
        this.refresh();
        return;
      }
      if (pan) {
        this.view.x = pan.vx + e.clientX - pan.x;
        this.view.y = pan.vy + e.clientY - pan.y;
        this.applyView();
      }
      if (this.draft) {
        const w = this.toWorld(e);
        this.draft.x = w.x;
        this.draft.y = w.y;
        const a = this.pinPos(this.draft.from);
        const p = this.svg.querySelector('.draft');
        if (a && p) p.setAttribute('d', `M${a.x},${a.y} L${w.x},${w.y}`);
      }
      const pin = (e.target as Element).closest?.('.pin, .wend') as HTMLElement | null;
      this.onHover(pin ? describePin(this.circuit, pin.dataset.ref!) : '', pin?.dataset.ref);
    });
    this.stage.addEventListener('pointerup', (e) => {
      pan = null;
      if (this.band) {
        const b = this.band;
        this.band = null;
        if (Math.abs(b.x1 - b.x0) + Math.abs(b.y1 - b.y0) > 4) this.selectInRect(b);
        else if (!b.extend) this.multi.clear();
        this.refresh();
        return;
      }
      if (this.pencil) {
        const p = this.pencil;
        this.pencil = null;
        const ref = (document.elementFromPoint(e.clientX, e.clientY)?.closest('.pin') as HTMLElement | null)?.dataset.ref;
        if (ref && ref !== p.from) {
          const before = this.circuit.wires.length;
          this.addWire(p.from, ref);
          const w = this.circuit.wires[this.circuit.wires.length - 1];
          if (this.circuit.wires.length > before && p.pts.length) {
            w.style = 'libre';
            w.pts = p.pts;
          }
        }
        this.changed();
        return;
      }
      if (this.grab) {
        const g = this.grab;
        const from = this.draft?.from;
        this.grab = null;
        this.draft = null;
        const ref = (document.elementFromPoint(e.clientX, e.clientY)?.closest('.pin') as HTMLElement | null)?.dataset.ref;
        const taken = this.circuit.wires.some((w) => w !== g.wire && ((w.a === ref && w.b === from) || (w.b === ref && w.a === from)));
        if (ref && ref !== from && !taken) g.wire[g.end] = ref; // plugged on another pin
        else if (!ref) {
          // released in the void: unplugged, the wire goes away (Ctrl+Z brings it back)
          this.circuit.wires = this.circuit.wires.filter((w) => w !== g.wire);
          this.selected = null;
          this.onSelect(null);
        }
        this.changed();
        return;
      }
      if (bendDrag) {
        bendDrag = null;
        this.onChange();
      }
      if (this.draft) {
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pin') as HTMLElement | null;
        if (under && under.dataset.ref !== this.draft.from) this.finishWire(under.dataset.ref!);
      }
    });
    this.stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = this.stage.getBoundingClientRect();
      this.zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
  }

  private finishWire(to: string) {
    const from = this.draft!.from;
    this.draft = null;
    this.addWire(from, to);
    this.changed();
  }

  private bindPart(wrap: HTMLElement, id: string) {
    let drag: { x: number; y: number; px: number; py: number; moved: boolean; carried: { p: CPart; x: number; y: number }[] } | null = null;
    wrap.addEventListener('dblclick', (e) => {
      if ((e.target as Element).closest('.pin, .sensor-ctl')) return;
      const p = this.circuit.parts.find((x) => x.id === id);
      if (p) this.onPartDouble(p);
    });
    if (id === UNO) wrap.addEventListener('click', (e) => {
      if (this.locked || this.measuring || this.mode !== 'normal' || this.dropped || (e.target as Element).closest('.pin')) return;
      this.onBoard(wrap);
    });
    wrap.addEventListener('pointerdown', (e) => {
      if (this.locked || this.measuring || (e.target as Element).closest('.pin, .sensor-ctl')) return; // measuring: the click goes to the board
      e.stopPropagation(); // keep the knob / button from reacting while editing
      this.dropped = !!this.draft;
      if (this.draft) {
        this.draft = null;
        this.refresh();
      }
      if (id === UNO) {
        this.select(null);
        return;
      }
      const part = this.circuit.parts.find((p) => p.id === id)!;
      // A breadboard carries the parts pushed into it
      const onIt = new Set((this.circuit.links ?? []).filter(([, h]) => h.startsWith(id + ':')).map(([r]) => splitRef(r)[0]));
      if (this.mode === 'select') {
        const key = 'p:' + id;
        if (e.shiftKey && this.multi.has(key)) this.multi.delete(key);
        else {
          if (!e.shiftKey && !this.multi.has(key)) this.multi.clear();
          this.multi.add(key);
        }
        this.refresh();
      }
      // the parts pushed into a breadboard go with it, and so does the rest of the selection
      const group = this.mode === 'select' ? this.circuit.parts.filter((p) => p.id !== id && this.multi.has('p:' + p.id)) : [];
      const carried = [...new Set([...this.circuit.parts.filter((p) => onIt.has(p.id)), ...group])].map((p) => ({ p, x: p.x, y: p.y }));
      drag = { x: e.clientX, y: e.clientY, px: part.x, py: part.y, moved: false, carried };
      try { wrap.setPointerCapture(e.pointerId); } catch { /* no real pointer */ }
    }, { capture: true });
    wrap.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const part = this.circuit.parts.find((p) => p.id === id);
      if (!part) return;
      const dx = (e.clientX - drag.x) / this.view.s;
      const dy = (e.clientY - drag.y) / this.view.s;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      part.x = Math.round((drag.px + dx) / 5) * 5;
      part.y = Math.round((drag.py + dy) / 5) * 5;
      for (const c of drag.carried) {
        c.p.x = c.x + part.x - drag.px;
        c.p.y = c.y + part.y - drag.py;
      }
      this.refresh();
    });
    wrap.addEventListener('pointerup', () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (moved) {
        const part = this.circuit.parts.find((p) => p.id === id);
        if (part) this.snapToBreadboard(part);
        this.changed();
      }
      else if (this.mode !== 'select') this.select({ part: id });
      else if (this.multi.size <= 1) this.select({ part: id });
      else this.refresh();
    });
  }
}

/* ---------- Migration from the first format (parts with pin numbers) ---------- */
export function migrateCircuit(raw: any, ed: CircuitEditor): Circuit {
  if (raw && raw.version === 2) return raw as Circuit;
  ed.load({ version: 2, parts: [], wires: [] });
  if (Array.isArray(raw)) {
    // The first format numbered A0…A5 as 14…19
    const conv = (n: any) => (typeof n === 'number' && n >= 14 && n < 20 ? A + n - 14 : n);
    for (const o of raw) {
      const old = { ...o, pin: conv(o.pin), data: conv(o.data), clock: conv(o.clock), latch: conv(o.latch) };
      if (old.type === 'display') {
        const part = ed.addPart('display', old.id ? { id: old.id } : {});
        ed.rewire(part, old.data, { clock: old.clock, latch: old.latch });
      } else {
        const opts: Partial<CPart> = {};
        for (const k of ['id', 'color', 'rows', 'name', 'sensor', 'count', 'cols', 'zigzag', 'toggle', 'lcdBus', 'oledRows', 'oledChip', 'i2cAddr', 'fast', 'anode', 'points', 'tftChip', 'digits'] as const) if ((old as any)[k] !== undefined) (opts as any)[k] = (old as any)[k];
        const part = ed.addPart(old.type, opts);
        if (old.type !== 'resistor') ed.rewire(part, old.pin);
      }
    }
  }
  return ed.circuit;
}
