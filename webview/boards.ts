/* The boards that can be used: pins, PWM, I2C, and how to simulate them. */

/** Internal numbering: digital pins keep their number, analog pin An is A + n. */
export const A = 100;

export type BoardId = 'uno' | 'nano' | 'mega' | 'esp32';

export interface Board {
  id: BoardId;
  label: string;
  tag: string;
  fqbn: string;
  w: number;
  h: number;
  digital: number;
  analog: number;
  analogOnly: number[]; // analog pins that cannot be used as digital (Nano A6, A7)
  pwm: Set<number>;
  gnd: string[];
  v5: string[];
  sda: number;
  scl: number;
  mosi: number; // SPI pins (hardware SPI is on fixed pins)
  miso: number;
  sck: number;
  sdaPin: string; // pin name to wire for I2C
  sclPin: string;
  aliases: [string, string][]; // pins joined on the board
  hide: RegExp; // pins not offered for wiring
  /** "E4" = port E bit 4, for each Arduino pin (digital, then analog). Uno-type boards: computed. */
  ports?: string[];
}

const UNO: Board = {
  id: 'uno', label: 'Arduino Uno', tag: 'wokwi-arduino-uno', fqbn: 'arduino:avr:uno', w: 274, h: 200,
  digital: 14, analog: 6, analogOnly: [], pwm: new Set([3, 5, 6, 9, 10, 11]),
  gnd: ['GND.1', 'GND.2', 'GND.3'], v5: ['5V'], sda: A + 4, mosi: 11, miso: 12, sck: 13, scl: A + 5, sdaPin: 'A4.2', sclPin: 'A5.2',
  aliases: [['A4', 'A4.2'], ['A5', 'A5.2']], hide: /^(IOREF|RESET|VIN|AREF|3\.3V)$/,
};

const NANO: Board = {
  id: 'nano', label: 'Arduino Nano', tag: 'wokwi-arduino-nano', fqbn: 'arduino:avr:nano', w: 170, h: 71,
  digital: 14, analog: 8, analogOnly: [A + 6, A + 7], pwm: new Set([3, 5, 6, 9, 10, 11]),
  gnd: ['GND.1', 'GND.2', 'GND.3'], v5: ['5V', '5V.2'], sda: A + 4, mosi: 11, miso: 12, sck: 13, scl: A + 5, sdaPin: 'A4', sclPin: 'A5',
  aliases: [['11', '11.2'], ['12', '12.2'], ['13', '13.2']], hide: /^(RESET.*|VIN|AREF|3\.3V|GND\.3|5V\.2|1[123]\.2)$/,
};

const MEGA: Board = {
  id: 'mega', label: 'Arduino Mega', tag: 'wokwi-arduino-mega', fqbn: 'arduino:avr:mega', w: 388, h: 196,
  digital: 54, analog: 16, analogOnly: [],
  pwm: new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 44, 45, 46]),
  gnd: ['GND.1', 'GND.2', 'GND.3', 'GND.4', 'GND.5'], v5: ['5V', '5V.1', '5V.2'], sda: 20, mosi: 51, miso: 50, sck: 52, scl: 21, sdaPin: 'SDA', sclPin: 'SCL',
  aliases: [['SDA', '20'], ['SCL', '21']], hide: /^(IOREF|RESET|VIN|AREF|3\.3V)$/,
  // From variants/mega/pins_arduino.h: pins 0-53, then A0-A15
  ports: ('E0 E1 E4 E5 G5 E3 H3 H4 H5 H6 B4 B5 B6 B7 J1 J0 H1 H0 D3 D2 D1 D0 A0 A1 A2 A3 A4 A5 A6 A7 C7 C6 C5 C4 C3 C2 C1 C0 D7 G2 G1 G0 ' +
    'L7 L6 L5 L4 L3 L2 L1 L0 B3 B2 B1 B0 F0 F1 F2 F3 F4 F5 F6 F7 K0 K1 K2 K3 K4 K5 K6 K7').split(' '),
};

/* ESP32 DevKit (30 pins). The analog inputs that work together with the Wi-Fi (ADC1) are A0 to A5 inside this program:
 * D36 (VP), D39 (VN), D34, D35 (inputs only), then D32 and D33. The simulator runs the program on an AVR chip, see `ports`. */
export const ESP_ANALOG = [36, 39, 34, 35, 32, 33];
/** Which pin of the ATmega2560 plays each pin of the ESP32 in the simulation. */
export const ESP_TWIN: Record<number, number> = { 2: 13, 4: 3, 5: 4, 12: 9, 13: 7, 14: 8, 15: 10, 16: 6, 17: 5, 18: 52, 19: 50, 21: 20, 22: 21, 23: 51, 25: 44, 26: 45, 27: 46 };
const TWIN0 = { ...ESP_TWIN };
/** Adapts the table to the project: D18, D19, D23 get PWM pins when no SPI module uses them; `irq` (infrared) and
 * `rx` (HC-05) go to pins that can interrupt the ATmega2560. */
export function planTwin(spi: boolean, irq: number[], rx: number[]) {
  Object.assign(ESP_TWIN, TWIN0, spi ? {} : { 18: 2, 19: 11, 23: 12 });
  const swap = (pin: number, to: number) => {
    if (!(pin in ESP_TWIN)) return;
    const other = Object.keys(ESP_TWIN).find((k) => ESP_TWIN[Number(k)] === to);
    if (other) ESP_TWIN[Number(other)] = ESP_TWIN[pin];
    ESP_TWIN[pin] = to;
  };
  irq.forEach((p) => swap(p, 3));
  rx.forEach((p) => swap(p, 10));
}
const ESP32: Board = {
  id: 'esp32', label: 'ESP32 DevKit', tag: 'wokwi-esp32-devkit-v1', fqbn: 'esp32:esp32:esp32', w: 200, h: 130,
  digital: 40, analog: 6, analogOnly: [A, A + 1, A + 2, A + 3], pwm: new Set([...Object.keys(ESP_TWIN).map(Number), A + 4, A + 5]),
  gnd: ['GND.1', 'GND.2'], v5: ['VIN'], sda: 21, mosi: 23, miso: 19, sck: 18, scl: 22, sdaPin: 'D21', sclPin: 'D22', aliases: [['3.3V', '3V3']],
  hide: /^(EN|RX0|TX0)$/,
};

/** What an ESP32 gives to a part marked « 5V »: the 5 V of VIN for these, 3.3 V for the others (its pins do not stand 5 V). */
export const ESP_5V = new Set(['servo', 'relay', 'motor', 'stepper', 'strip', 'lcd', 'ultrasonic', 'pir', 'dfplayer', 'gas', 'bt', 'sd']);

export const BOARDS: Record<BoardId, Board> = { uno: UNO, nano: NANO, mega: MEGA, esp32: ESP32 };

/** The board of the open project. */
export let board: Board = UNO;
export function setBoard(id: BoardId | undefined) {
  board = BOARDS[id ?? 'uno'] ?? UNO;
}

export const onEsp = () => board.id === 'esp32';
/** While the program for the simulator is written: the ESP32 is played by an ATmega2560. */
let twin = false;
export const setTwin = (on: boolean) => (twin = on);
/** The code is for a real ESP32 (not for the simulator). */
export const espCode = () => board.id === 'esp32' && !twin;
/** Chip of the simulation. */
export const megaChip = () => board.id === 'mega' || board.id === 'esp32';
export const simFqbn = () => (onEsp() ? MEGA.fqbn : board.fqbn);
/** Chip of the code being written. */
export const megaCode = () => board.id === 'mega' || (board.id === 'esp32' && twin);

export const pinName = (n: number) => (onEsp() ? 'D' + (n >= A ? ESP_ANALOG[n - A] : n) : n >= A ? 'A' + (n - A) : String(n));
/** The pin of the board's picture for a name used here. */
const ESP_SILK: Record<string, string> = { D36: 'VP', D39: 'VN', D16: 'RX2', D17: 'TX2', '5V': 'VIN', '3.3V': '3V3', 'GND.3': 'GND.2', 'GND.4': 'GND.1' };
export const silk = (name: string) => (onEsp() ? ESP_SILK[name] ?? name : name);
const ESP_BACK: Record<string, string> = { VP: 'D36', VN: 'D39', RX2: 'D16', TX2: 'D17' };
export const pinNumber = (s: string): number | null => {
  if (onEsp()) {
    const m = /^D(\d+)$/.exec(ESP_BACK[s] ?? s);
    if (!m) return null;
    const k = ESP_ANALOG.indexOf(Number(m[1]));
    return k >= 0 ? A + k : Number(m[1]);
  }
  if (/^\d+$/.test(s)) return Number(s);
  if (/^D\d+$/.test(s)) return Number(s.slice(1));
  const m = /^A(\d+)$/.exec(s);
  return m ? A + Number(m[1]) : null;
};

/** Pins to use first: on the ESP32, those without a role when the board starts. */
const ESP_FIRST = [13, 14, 27, 26, 25, 4, 16, 17, 23, 19, 18, A + 5, A + 4, 5, 15, 2, 12];
export function firstPins(uno: number[]): number[] {
  if (!onEsp()) return uno;
  return uno[0] >= A ? [A + 2, A + 3, A, A + 1, A + 4, A + 5] : ESP_FIRST;
}

/** All pins of the board in internal numbering. */
export function boardPins(): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.digital; i++) if (!onEsp() || i in ESP_TWIN) out.push(i);
  for (let i = 0; i < board.analog; i++) out.push(A + i);
  return out;
}

/** Port letter and bit of a pin, for the simulator (null: pin without port, e.g. Nano A6). */
export function portOf(n: number): [string, number] | null {
  if (board.ports || onEsp()) {
    const e = MEGA.ports![n >= A ? MEGA.digital + n - A : onEsp() ? ESP_TWIN[n] : n];
    return e ? [e[0], Number(e.slice(1))] : null;
  }
  if (n < 8) return ['D', n];
  if (n < 14) return ['B', n - 8];
  if (n >= A && n < A + 6) return ['C', n - A];
  return null;
}
