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

/* ESP32 DevKit: upload and blocks only. The simulator runs AVR chips, not the ESP32.
 * Pins are named D<number>; analogRead(A0…A5) is mapped to the ADC pins in the generated code. */
const ESP32: Board = {
  id: 'esp32', label: 'ESP32 DevKit', tag: 'wokwi-esp32-devkit-v1', fqbn: 'esp32:esp32:esp32', w: 200, h: 130,
  digital: 40, analog: 0, analogOnly: [], pwm: new Set(Array.from({ length: 40 }, (_, i) => i)),
  gnd: ['GND.1', 'GND.2'], v5: [], sda: 21, mosi: 23, miso: 19, sck: 18, scl: 22, sdaPin: 'D21', sclPin: 'D22', aliases: [],
  hide: /^(EN|VN|VP|RX0|TX0|RX2|TX2|3V3|GND\.\d)$/,
};

export const BOARDS: Record<BoardId, Board> = { uno: UNO, nano: NANO, mega: MEGA, esp32: ESP32 };

/** The board of the open project. */
export let board: Board = UNO;
export function setBoard(id: BoardId | undefined) {
  board = BOARDS[id ?? 'uno'] ?? UNO;
}

export const pinName = (n: number) => (n >= A ? 'A' + (n - A) : board.id === 'esp32' ? 'D' + n : String(n));
export const pinNumber = (s: string): number | null => {
  if (/^\d+$/.test(s)) return Number(s);
  if (/^D\d+$/.test(s)) return Number(s.slice(1));
  const m = /^A(\d+)$/.exec(s);
  return m ? A + Number(m[1]) : null;
};

/** All pins of the board in internal numbering. */
export function boardPins(): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.digital; i++) out.push(i);
  for (let i = 0; i < board.analog; i++) out.push(A + i);
  return out;
}

/** Port letter and bit of a pin, for the simulator (null: pin without port, e.g. Nano A6). */
export function portOf(n: number): [string, number] | null {
  if (board.ports) {
    const e = board.ports[n >= A ? board.digital + n - A : n];
    return e ? [e[0], Number(e.slice(1))] : null;
  }
  if (n < 8) return ['D', n];
  if (n < 14) return ['B', n - 8];
  if (n >= A && n < A + 6) return ['C', n - A];
  return null;
}
