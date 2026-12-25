/* The boards that can be used: pins, PWM, I2C, and how to simulate them. */

/** Internal numbering: digital pins keep their number, analog pin An is A + n. */
export const A = 100;

export type BoardId = 'uno' | 'nano' | 'mega' | 'megapro' | 'esp32' | 'esp32s3' | 's3n16r8' | 'esp32c3' | 'esp8266';
/** The family of a network board: they share the simulator (an ATmega2560 plays them) but not their pins nor all their functions. */
export type Chip = 'esp32' | 's3' | 'c3' | '8266';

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
  led?: number; // a plain LED on the board itself
  esp?: Esp;
}
interface Esp {
  chip: Chip;
  name: string; // in the messages
  analog: number[]; // GPIO of A0, A1… of this program
  twin: Record<number, number>; // which pin of the ATmega2560 plays each pin in the simulation
  noSpi: Record<number, number>; // the same for the SPI pins, when no SPI module uses them: pins with PWM
  first: number[]; // the pins to use first: those without a role when the board starts
  firstAnalog: number[];
  boot: number[]; // pins read by the chip when it starts
  silk: Record<string, string>; // the pin of the board's picture for a name used here
  back: Record<string, string>;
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

const MEGAPRO: Board = {
  ...MEGA, id: 'megapro', label: 'Mega 2560 Pro', tag: 'ba-megapro', w: 200, h: 300, led: 13,
  gnd: ['GND.1', 'GND.2', 'GND.3', 'GND.4'], v5: ['5V', '5V.1'], sdaPin: '20', sclPin: '21', aliases: [], hide: /^(RESET|VIN|AREF|3\.3V)$/,
};

/** The analog inputs of the ESP board in use. The ones of the ESP32 work together with the Wi-Fi (ADC1). */
export const ESP_ANALOG: number[] = [];
/** Which pin of the ATmega2560 plays each pin of the ESP board in the simulation. */
export const ESP_TWIN: Record<number, number> = {};
/** Adapts the table to the project: the SPI pins get PWM when no SPI module uses them; `irq` (infrared) and
 * `rx` (HC-05) go to pins that can interrupt the ATmega2560. */
export function planTwin(spi: boolean, irq: number[], rx: number[]) {
  if (!board.esp) return;
  Object.assign(ESP_TWIN, board.esp.twin, spi ? {} : board.esp.noSpi);
  const swap = (pin: number, to: number) => {
    if (!(pin in ESP_TWIN)) return;
    const other = Object.keys(ESP_TWIN).find((k) => ESP_TWIN[Number(k)] === to);
    if (other) ESP_TWIN[Number(other)] = ESP_TWIN[pin];
    ESP_TWIN[pin] = to;
  };
  irq.forEach((p) => swap(p, 3));
  rx.forEach((p) => swap(p, 10));
}
const espBoard = (b: Omit<Board, 'analog' | 'analogOnly' | 'pwm' | 'digital' | 'aliases'> & { analogOnly?: number[]; esp: Esp }): Board => {
  const pins = Object.keys(b.esp.twin).map(Number);
  return { analogOnly: [], aliases: [['3.3V', '3V3']], digital: Math.max(...pins) + 1, analog: b.esp.analog.length,
    pwm: new Set([...pins, ...b.esp.analog.map((_, k) => A + k).filter((n) => !(b.analogOnly ?? []).includes(n) && b.esp.chip !== '8266')]), ...b };
};
const FIVE = { '3.3V': '3V3', 'GND.3': 'GND.2', 'GND.4': 'GND.1' };
const ESP32 = espBoard({
  id: 'esp32', label: 'ESP32 DevKit (WROOM-32D)', tag: 'wokwi-esp32-devkit-v1', fqbn: 'esp32:esp32:esp32', w: 200, h: 130, led: 2,
  analogOnly: [A, A + 1, A + 2, A + 3], gnd: ['GND.1', 'GND.2'], v5: ['VIN'], sda: 21, mosi: 23, miso: 19, sck: 18, scl: 22, sdaPin: 'D21', sclPin: 'D22', hide: /^(EN|RX0|TX0)$/,
  esp: {
    chip: 'esp32', name: 'ESP32', analog: [36, 39, 34, 35, 32, 33], boot: [12, 2],
    twin: { 2: 13, 4: 3, 5: 4, 12: 9, 13: 7, 14: 8, 15: 10, 16: 6, 17: 5, 18: 52, 19: 50, 21: 20, 22: 21, 23: 51, 25: 44, 26: 45, 27: 46 }, noSpi: { 18: 2, 19: 11, 23: 12 },
    first: [13, 14, 27, 26, 25, 4, 16, 17, 23, 19, 18, A + 5, A + 4, 5, 15, 2, 12], firstAnalog: [A + 2, A + 3, A, A + 1, A + 4, A + 5],
    silk: { ...FIVE, '5V': 'VIN', D36: 'VP', D39: 'VN', D16: 'RX2', D17: 'TX2' }, back: { VP: 'D36', VN: 'D39', RX2: 'D16', TX2: 'D17' },
  },
});
/* ESP32-S3-DevKitC-1. Left aside: 35 to 37 (the memory of the N16R8), 19 and 20 (USB), 43 and 44 (serial), 0, 3, 45 and 46 (start). */
const S3 = espBoard({
  id: 'esp32s3', label: 'ESP32-S3 (WROOM-1)', tag: 'ba-esp32s3', fqbn: 'esp32:esp32:esp32s3', w: 330, h: 120,
  gnd: ['GND.1', 'GND.2', 'GND.3', 'GND.4'], v5: ['5V'], sda: 8, scl: 9, mosi: 11, miso: 13, sck: 12, sdaPin: 'D8', sclPin: 'D9', hide: /^(EN|TX|RX|D(0|3|19|20|35|36|37|43|44|45|46))$/,
  esp: {
    chip: 's3', name: 'ESP32-S3', analog: [1, 2, 4, 5, 6, 7], boot: [],
    twin: { 8: 20, 9: 21, 10: 10, 11: 51, 12: 52, 13: 50, 14: 9, 15: 3, 16: 6, 17: 5, 18: 44, 21: 45, 38: 46, 39: 4, 40: 7, 41: 8, 42: 13, 47: 22, 48: 23 }, noSpi: { 11: 11, 12: 12, 13: 2 },
    first: [15, 16, 17, 18, 21, 38, 39, 40, 41, 42, 14, 10, 13, 12, 11, 47, A + 5, A + 4, A + 3, A + 2, 48], firstAnalog: [A + 2, A + 3, A + 4, A + 5, A, A + 1],
    silk: { '3.3V': '3V3' }, back: {},
  },
});
const S3N16: Board = { ...S3, id: 's3n16r8', label: 'ESP32-S3 N16R8', tag: 'ba-s3n16r8', fqbn: 'esp32:esp32:esp32s3:PSRAM=opi,FlashSize=16M,PartitionScheme=app3M_fat9M_16MB' };
/* ESP32-C3 SuperMini. DIO: some of these boards never start in QIO, the usual choice of the ESP32 core, and DIO works on all. 20 and 21 are free: the serial monitor goes through the USB of the chip. */
const C3 = espBoard({
  id: 'esp32c3', label: 'ESP32-C3 SuperMini', tag: 'ba-esp32c3', fqbn: 'esp32:esp32:esp32c3:CDCOnBoot=cdc,FlashMode=dio', w: 170, h: 120, led: 8,
  gnd: ['GND.1'], v5: ['5V'], sda: 8, scl: 9, mosi: 6, miso: 5, sck: 4, sdaPin: 'D8', sclPin: 'D9', hide: /^$/,
  esp: {
    chip: 'c3', name: 'ESP32-C3', analog: [0, 1, 2, 3], boot: [A + 2, 8, 9],
    twin: { 4: 52, 5: 50, 6: 51, 7: 9, 8: 20, 9: 21, 10: 10, 20: 3, 21: 5 }, noSpi: { 4: 2, 5: 11, 6: 12 },
    first: [7, 10, 6, 5, 4, 20, 21, A + 3, A + 1, A, A + 2], firstAnalog: [A + 1, A, A + 3, A + 2],
    silk: { ...FIVE, 'GND.2': 'GND.1', 'GND.3': 'GND.1' }, back: {},
  },
});
/* ESP8266 (NodeMCU). Its pins have the names printed on the board: D1 is GPIO5. */
const E8266 = espBoard({
  id: 'esp8266', label: 'ESP8266 (NodeMCU)', tag: 'ba-esp8266', fqbn: 'esp8266:esp8266:nodemcuv2', w: 240, h: 130, led: 4,
  gnd: ['GND.1', 'GND.2', 'GND.3', 'GND.4'], v5: ['VIN'], sda: 2, scl: 1, mosi: 7, miso: 6, sck: 5, sdaPin: 'D2', sclPin: 'D1', hide: /^(EN|RST|RX|TX)$/, analogOnly: [A],
  esp: {
    chip: '8266', name: 'ESP8266', analog: [17], boot: [3, 4, 8],
    twin: { 0: 13, 1: 21, 2: 20, 3: 3, 4: 4, 5: 52, 6: 50, 7: 51, 8: 10 }, noSpi: { 5: 2, 6: 11, 7: 12 },
    first: [5, 6, 7, 4, 3, 0, 8, 1, 2], firstAnalog: [A],
    silk: { '3.3V': '3V3', '5V': 'VIN' }, back: {},
  },
});
/** GPIO of the pins D0 to D8 of the ESP8266. */
export const GPIO_8266 = [16, 5, 4, 0, 2, 14, 12, 13, 15];

/** What an ESP32 gives to a part marked « 5V »: the 5 V of VIN for these, 3.3 V for the others (its pins do not stand 5 V). */
export const ESP_5V = new Set(['servo', 'relay', 'motor', 'stepper', 'strip', 'lcd', 'ultrasonic', 'pir', 'dfplayer', 'gas', 'bt', 'sd']);

export const BOARDS: Record<BoardId, Board> = { uno: UNO, nano: NANO, mega: MEGA, megapro: MEGAPRO, esp32: ESP32, esp32s3: S3, s3n16r8: S3N16, esp32c3: C3, esp8266: E8266 };

/** The board of the open project. */
export let board: Board = UNO;
export function setBoard(id: BoardId | undefined) {
  board = BOARDS[id ?? 'uno'] ?? UNO;
  if (!board.esp) return;
  ESP_ANALOG.splice(0, 9, ...board.esp.analog);
  for (const k of Object.keys(ESP_TWIN)) delete ESP_TWIN[Number(k)];
  Object.assign(ESP_TWIN, board.esp.twin);
}

export const onEsp = () => !!board.esp;
export const chip = (): Chip | '' => board.esp?.chip ?? '';
/** Boards of the same family have the same pins. */
export const family = (b: Board = board) => b.esp?.chip ?? 'arduino';
export const espName = () => board.esp?.name ?? 'ESP32';
/** Bluetooth like the one of the HC-05: only the first ESP32 has it. */
export const hasBt = () => chip() === 'esp32';
/** While the program for the simulator is written: the ESP32 is played by an ATmega2560. */
let twin = false;
export const setTwin = (on: boolean) => (twin = on);
/** The code is for a real ESP32 (not for the simulator). */
export const espCode = () => !!board.esp && !twin;
/** The code is for a real ESP8266: other libraries, other timers. */
export const code8266 = () => espCode() && chip() === '8266';
/** Chip of the simulation. */
const isMega = () => board.fqbn === MEGA.fqbn;
export const megaChip = () => isMega() || onEsp();
export const simFqbn = () => (onEsp() ? MEGA.fqbn : board.fqbn);
/** Chip of the code being written. */
export const megaCode = () => isMega() || (onEsp() && twin);

export const pinName = (n: number) => (onEsp() && chip() !== '8266' ? 'D' + (n >= A ? ESP_ANALOG[n - A] : n) : n >= A ? 'A' + (n - A) : onEsp() ? 'D' + n : String(n));
/** The pin as a program of ours writes it: D8 is GPIO 8 on an ESP32, but D2 is GPIO 4 on the ESP8266, so its name stays. */
export const pinCode = (n: number) => (onEsp() && chip() !== '8266' ? pinName(n).slice(1) : pinName(n));
/** The pin of the board's picture for a name used here. */
export const silk = (name: string) => board.esp?.silk[name] ?? name;
export const pinNumber = (s: string): number | null => {
  if (onEsp()) {
    if (chip() === '8266') return s === 'A0' ? A : /^D[0-8]$/.test(s) ? Number(s[1]) : null;
    const m = /^D(\d+)$/.exec(board.esp!.back[s] ?? s);
    if (!m) return null;
    const k = ESP_ANALOG.indexOf(Number(m[1]));
    return k >= 0 ? A + k : Number(m[1]);
  }
  if (/^\d+$/.test(s)) return Number(s);
  if (/^D\d+$/.test(s)) return Number(s.slice(1));
  const m = /^A(\d+)$/.exec(s);
  return m ? A + Number(m[1]) : null;
};
/** A pin number typed in a block: « 13 » is D13 on an ESP board. */
export const blockPin = (v: string): number | null => pinNumber(onEsp() && /^\d+$/.test(v) ? 'D' + v : v);
/** The name to write in the program for a number typed in a block, or null when the board has no such pin. */
export const espPin = (v: string): string | null => {
  if (/^A\d+$/.test(v)) return chip() === '8266' ? (v === 'A0' ? v : null) : ESP_ANALOG[Number(v.slice(1))] === undefined ? null : 'D' + ESP_ANALOG[Number(v.slice(1))];
  return /^\d+$/.test(v) && (Number(v) in ESP_TWIN || (chip() !== '8266' && ESP_ANALOG.includes(Number(v)))) ? 'D' + v : null;
};
/** Which pin of the simulated chip plays each GPIO number of the ESP board. */
export const twinGpio = (): [number, number][] => [
  ...Object.entries(ESP_TWIN).map(([a, b]): [number, number] => [chip() === '8266' ? GPIO_8266[Number(a)] : Number(a), b]),
  ...ESP_ANALOG.map((a, k): [number, number] => [a, 54 + k]),
];

/** Pins to use first: on the ESP boards, those without a role when the board starts. */
export function firstPins(uno: number[]): number[] {
  if (!board.esp) return uno;
  return uno[0] >= A ? board.esp.firstAnalog : board.esp.first;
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
