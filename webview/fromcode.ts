/* An Arduino program → the parts that it drives and the pin of each one. Nothing is guessed: a pin that cannot be read in the
 * code is left out, and the assembly then shows a wire to add. */
import type { CPart, PartType } from './circuit';
import type { BoardId } from './boards';

/** pins: pin of the part → pin as the program names it (« 9 », « A0 », « D5 »), or GND, 5V, 3.3V, SDA, SCL, MOSI, MISO, SCK. */
export interface Found { type: PartType; pins: Record<string, string>; extra?: Partial<CPart>; pull?: 'down' }
export interface Reading { parts: Found[]; board?: BoardId; /** libraries that drive something unknown here */ unknown: string[]; /** parts with a pin that the code does not say */ vague: string[]; builtin: boolean; /** « Wire.begin(sda, scl) » */ bus?: [string, string] }

/** One value that an expression can have, and the words that name it in the program. */
interface Val { v: string; say: string }
interface Fn { name: string; params: string[]; from: number; open: number; to: number }

const words = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/[^A-Za-z\d]+/g, ' ').toLowerCase().trim();
/** Splits at the commas that are not inside brackets. */
function split(s: string): string[] {
  const out: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    if ('([{'.includes(s[i])) depth++;
    else if (')]}'.includes(s[i])) depth--;
    else if (s[i] === ',' && !depth) out.push(s.slice(from, i)), (from = i + 1);
  }
  return [...out, s.slice(from)].map((x) => x.trim()).filter(Boolean);
}
function closing(s: string, i: number): number {
  for (let depth = 0; i < s.length; i++) {
    if ('([{'.includes(s[i])) depth++;
    else if (')]}'.includes(s[i]) && !--depth) return i;
  }
  return s.length;
}
const TYPE = '(?:unsigned\\s+|signed\\s+)?(?:int|long|short|char|byte|word|bool|boolean|float|size_t|pin_size_t|gpio_num_t|auto|u?int(?:8|16|32)_t)(?:\\s+int)?';

class Code {
  text = '';
  notes = new Map<number, string>(); // line → its comment
  fns: Fn[] = [];
  loops: { name: string; from: number; to: number; vals: () => Val[] }[] = [];
  consts = new Map<string, { expr: string; at: number }>();
  lists = new Map<string, { items: string[]; at: number }>();
  lines: number[] = [0];
  constructor(src: string) {
    // comments apart, texts emptied: same length, so the places stay the same
    let line = 0;
    this.text = src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g, (m, at: number) => {
      if (m[0] === '/') { line = src.slice(0, at).split('\n').length; this.notes.set(line, words(m)); return m.replace(/[^\n]/g, ' '); }
      return m[0] + '_'.repeat(m.length - 2) + m[0];
    });
    // « #include <Servo.h> » followed by « Servo bras; » is not two objects
    this.text = this.text.replace(/^[ \t]*#[ \t]*(?:include|pragma)[^\n]*/gm, (m) => ' '.repeat(m.length));
    const s = this.text;
    for (let i = 0; i < s.length; i++) if (s[i] === '\n') this.lines.push(i + 1);
    for (const m of s.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)[ \t]+([^\n]+)$/gm)) this.consts.set(m[1], { expr: m[2].trim(), at: m.index! });
    for (const m of s.matchAll(new RegExp(`\\b${TYPE}\\s+(?=[*&]?\\w+\\s*(?:=|\\[|,))`, 'g'))) {
      const from = m.index! + m[0].length;
      let end = from;
      while (end < s.length && s[end] !== ';' && s[end] !== ')') end = '([{'.includes(s[end]) ? closing(s, end) + 1 : end + 1;
      for (const d of split(s.slice(from, end))) {
        const list = /^(\w+)\s*\[[^\]]*\]\s*=?\s*\{([\s\S]*)\}$/.exec(d), one = /^(\w+)\s*=\s*([\s\S]+)$/.exec(d);
        if (list) this.lists.set(list[1], { items: split(list[2]), at: from });
        else if (one && !this.consts.has(one[1])) this.consts.set(one[1], { expr: one[2], at: from });
      }
    }
    // « leds[0] = 9; leds[1] = 10; »
    for (const m of s.matchAll(/\b(\w+)\s*\[\s*\d+\s*\]\s*=\s*([A-Z]?\w+)\s*;/g)) {
      const l = this.lists.get(m[1]);
      if (!l) this.lists.set(m[1], { items: [m[2]], at: m.index! });
      else if (l.at !== -1 && !l.items.includes(m[2]) && !new RegExp(`\\b${m[1]}\\s*\\[[^\\]]*\\]\\s*=?\\s*\\{`).test(s)) l.items.push(m[2]);
    }
    for (const m of s.matchAll(/\benum\b[^{;]*\{([^}]*)\}/g)) {
      let base = '0', k = 0;
      for (const d of split(m[1])) {
        const [n, e] = d.split('=').map((x) => x.trim());
        if (e) (base = e), (k = 0);
        this.consts.set(n, { expr: k ? `${base}+${k}` : base, at: m.index! });
        k++;
      }
    }
    for (const m of s.matchAll(/\b(\w+)\s*\(([^(){};]*)\)\s*(?:const\s*)?(?::[^{};]*)?\{/g)) {
      if (/^(if|for|while|switch|catch)$/.test(m[1])) continue;
      const open = m.index! + m[0].length - 1;
      this.fns.push({ name: m[1], params: split(m[2]).map((p) => /(\w+)\s*(?:\[[^\]]*\]\s*)?(?:=.*)?$/.exec(p)?.[1] ?? ''), from: m.index!, open, to: closing(s, open) });
    }
    for (const m of s.matchAll(/\bfor\s*\(/g)) {
      const open = m.index! + m[0].length - 1, end = closing(s, open), head = s.slice(open + 1, end);
      const next = /\S/.exec(s.slice(end + 1)), body = end + 1 + (next?.index ?? 0), to = s[body] === '{' ? closing(s, body) : Math.max(body, s.indexOf(';', body));
      const each = /^\s*[\w\s:&*]*?(\w+)\s*:\s*(\w+)\s*$/.exec(head), run = /(\w+)\s*=\s*([^;]+);\s*\1\s*(<=|>=|<|>|!=)\s*([^;]+);/.exec(head);
      if (each) this.loops.push({ name: each[1], from: open, to, vals: () => this.vals(`${each[2]}[?]`, open) });
      else if (run) this.loops.push({ name: run[1], from: open, to, vals: () => {
        const a = Number(this.vals(run[2], open)[0]?.v), b = Number(this.vals(run[4], open)[0]?.v), up = !run[3].startsWith('>'), out: Val[] = [];
        if (Number.isInteger(a) && Number.isInteger(b)) for (let i = a; out.length < 40 && (run[3] === '<=' ? i <= b : run[3] === '>=' ? i >= b : up ? i < b : i > b); i += up ? 1 : -1) out.push({ v: String(i), say: '' });
        return out;
      } });
    }
  }
  noteAt(at: number): string {
    let k = 0;
    while (k + 1 < this.lines.length && this.lines[k + 1] <= at) k++;
    return this.notes.get(k + 1) ?? '';
  }
  /** The calls of a function, or the objects made from a class: their arguments. */
  calls(name: string): { args: string[]; at: number; obj: string }[] {
    return [...this.text.matchAll(new RegExp(`\\b${name}(?:\\s*<[^<>;]*>)?(?:\\s+(\\w+)(?:\\s*\\[[^\\]]*\\])?\\s*(?:=\\s*(?:new\\s+)?${name}\\s*)?|\\s*)\\(`, 'g'))].map((m) => {
      const open = m.index! + m[0].length - 1;
      return { args: split(this.text.slice(open + 1, closing(this.text, open))), at: m.index!, obj: m[1] ?? '' };
    });
  }
  private busy = new Set<string>();
  /** The values of an expression at this place of the program; none when it cannot be read. */
  vals(expr: string, at: number): Val[] {
    const e = expr.trim(), key = e + '@' + at;
    if (!e || this.busy.has(key) || this.busy.size > 60) return [];
    this.busy.add(key);
    try { return this.read(e, at); } finally { this.busy.delete(key); }
  }
  private read(e: string, at: number): Val[] {
    if (e[0] === '(' && closing(e, 0) === e.length - 1) return this.vals(e.slice(1, -1), at);
    const cast = new RegExp(`^\\(\\s*${TYPE}\\s*\\)\\s*`).exec(e) ?? /^static_cast\s*<[^>]*>\s*/.exec(e);
    if (cast) return this.vals(e.slice(cast[0].length), at);
    if (/^(0[xX][\da-fA-F]+|\d+)[uUlL]*$/.test(e)) return [{ v: String(parseInt(e.replace(/[uUlL]+$/, ''))), say: '' }];
    if (/^[AD]\d+$/.test(e) && !this.consts.has(e)) return [{ v: e, say: '' }];
    const gpio = /^(?:GPIO_NUM_|GPIO|IO)(\d+)$/.exec(e);
    if (gpio) return [{ v: gpio[1], say: '' }];
    if (/^(LED_BUILTIN|BUILTIN_LED|SDA|SCL|MOSI|MISO|SCK|SS)$/.test(e) && !this.consts.has(e)) return [{ v: e, say: '' }];
    const size = /^sizeof\s*\(?\s*(\w+)\s*\)?\s*\/\s*sizeof\b/.exec(e);
    if (size) { const n = this.lists.get(size[1])?.items.length; return n ? [{ v: String(n), say: '' }] : []; }
    // a + b, a - b
    for (let i = e.length - 1, depth = 0; i > 0; i--) {
      if (')]}'.includes(e[i])) depth++;
      else if ('([{'.includes(e[i])) depth--;
      else if (!depth && (e[i] === '+' || e[i] === '-')) {
        const sum = this.vals(e.slice(0, i), at).flatMap((a) => this.vals(e.slice(i + 1), at).map((b) => {
          const m = /^([AD]?)(\d+)$/.exec(a.v);
          return m && /^\d+$/.test(b.v) ? { v: m[1] + (Number(m[2]) + (e[i] === '+' ? 1 : -1) * Number(b.v)), say: a.say + ' ' + b.say } : null;
        }));
        return sum.filter((x): x is Val => !!x).slice(0, 40);
      }
    }
    const cell = /^(\w+)\s*\[([\s\S]*)\]$/.exec(e), named = (v: Val[], n: string, place: number): Val[] => v.map((x) => ({ v: x.v, say: `${words(n)} ${x.say} ${this.noteAt(place)}`.trim() }));
    if (cell) {
      const l = this.lists.get(cell[1]);
      if (!l) return [];
      const k = this.vals(cell[2], at).map((x) => l.items[Number(x.v)]).filter(Boolean);
      return named((k.length ? k : l.items).flatMap((x) => this.vals(x, l.at)), cell[1], l.at);
    }
    const id = /^(?:this\s*->\s*|\w+\s*\.\s*)?(\w+)$/.exec(e)?.[1];
    if (!id || /^\d/.test(id)) return [];
    const fn = this.fns.find((f) => f.from <= at && at <= f.to && f.params.includes(id));
    if (fn) {
      const k = fn.params.indexOf(id);
      return named(this.calls(fn.name).filter((c) => c.at !== fn.from).flatMap((c) => (c.args[k] ? this.vals(c.args[k], c.at).map((x) => ({ v: x.v, say: `${x.say} ${words(c.obj)} ${words(fn.name)}` })) : [])), id, -1);
    }
    const loop = this.loops.filter((l) => l.name === id && l.from <= at && at <= l.to).pop();
    if (loop) return loop.vals();
    const c = this.consts.get(id);
    if (c) return named(this.vals(c.expr, c.at), id, c.at);
    const l = this.lists.get(id);
    if (l) return named(l.items.flatMap((x) => this.vals(x, l.at)), id, l.at);
    // a value given later: « pin = p; » or « Led(int p) : pin(p) »
    for (const m of this.text.matchAll(new RegExp(`\\b${id}\\s*(?:=\\s*([^;=][^;]*);|\\(\\s*(\\w+)\\s*\\)\\s*[,{])`, 'g'))) {
      const got = this.vals(m[1] ?? m[2], m.index!);
      if (got.length) return named(got, id, m.index!);
    }
    return [];
  }
}

/** Modules without a picture of their own: name, colour, pins. The I2C ones have no pin to read. */
const I2C = { VCC: '3.3V', GND: 'GND', SCL: 'SCL', SDA: 'SDA' };
const I2C_LIBS: [RegExp, string][] = [
  [/^(Adafruit_BMP\w*|BMP\d+\w*|SFE_BMP180)$/, 'Baromètre BMP'], [/^(Adafruit_BME\w*|BME\d+\w*)$/, 'Capteur BME280'], [/^(BH1750)$/, 'Lumière BH1750'], [/^(Adafruit_VL53L\w+|VL53L\w+)$/, 'Distance VL53L0X'],
  [/^(Adafruit_ADS1\w+|ADS1\w+)$/, 'Convertisseur ADS1115'], [/^(Adafruit_INA219|INA219\w*)$/, 'Mesure de courant INA219'], [/^(Adafruit_AHT\w+|AHT\d+)$/, 'Capteur AHT20'], [/^(Adafruit_SHT\w+|SHT\w+)$/, 'Capteur SHT'],
  [/^(Adafruit_MLX90614)$/, 'Thermomètre MLX90614'], [/^(MAX30105|PulseOximeter)$/, 'Pouls MAX30102'], [/^(Adafruit_TCS34725)$/, 'Couleur TCS34725'], [/^(Adafruit_MPR121)$/, 'Tactile MPR121'], [/^(PCF8574|Adafruit_MCP23\w+)$/, 'Extension de broches'],
  [/^(Adafruit_CCS811|Adafruit_SGP30)$/, 'Qualité de l’air'], [/^(HMC5883L\w*|QMC5883L\w*|Adafruit_HMC5883_Unified)$/, 'Boussole'], [/^(Adafruit_ADXL345_Unified|ADXL345)$/, 'Accéléromètre ADXL345'], [/^(SparkFun_APDS9960|Adafruit_APDS9960)$/, 'Gestes APDS9960'],
];
/** Libraries that drive nothing on the pins, or whose parts are found by their objects. */
const QUIET = /^(Arduino|Wire|SPI|EEPROM|math|stdint|stdlib|stdio|string|time|Preferences|LittleFS|SPIFFS|FS|Ticker|WiFi\w*|ESP8266\w*|ESPmDNS|WebServer|HTTPClient|HTTPUpdate|AsyncTCP|ESPAsync\w*|DNSServer|ArduinoOTA|ArduinoJson|PubSubClient|Update|BLE\w*|BluetoothSerial|NTPClient|TimeLib|TimerOne|MsTimer2|LowPower|avr\/\w+|util\/\w+|esp_\w+|driver\/\w+|soc\/\w+|freertos\/\w+|Adafruit_(GFX|Sensor|BusIO|I2CDevice|SPIDevice|GrayOLED)|Fonts\/.*|gfxfont|I2Cdev|Bounce2?|OneButton|ezButton|AccelStepper|Stepper|Servo|ESP32Servo|SoftwareSerial|OneWire|Keypad|Encoder|RotaryEncoder|IRremote\w*|IRrecv|IRutils|IRsend|DHT\w*|DallasTemperature|MFRC522|SD|LiquidCrystal\w*|hd44780\w*|FastLED|Adafruit_\w+|TM1637\w*|LedControl|MD_\w+|U8g2lib|U8x8lib|TFT_eSPI|NewPing|Ultrasonic|HCSR04|HX711\w*|RTClib|DS3231|DS1307RTC|virtuabotixRTC|ThreeWire|RtcDS\w+|DFRobotDFPlayerMini|TinyGPS\w*|SevSeg|MPU6050\w*|L298N\w*|SimpleDHT|XPT2046_Touchscreen|PCF8574|CapacitiveSensor|pitches|RF24|nRF24L01|printf|SSD1306\w*|SH1106\w*|BH1750|VL53L\w+|MAX30105|ADS1\w+|INA219\w*|BMP\w+|BME\w+|AHT\w+|SHT\w+|ADXL345|QMC5883\w*|HMC5883\w*|SparkFun_APDS9960|SFE_BMP180)$/;

const COLORS: [RegExp, string][] = [[/\b(red|rouge)s?\b/, 'red'], [/\b(green|verte?)s?\b/, 'green'], [/\b(yellow|jaune)s?\b/, 'yellow'], [/\b(blue|bleue?)s?\b/, 'blue'], [/\b(white|blanc|blanche)s?\b/, 'white'], [/\b(orange|amber|ambre)s?\b/, 'orange']];

export function readParts(src: string, o: { esp?: boolean } = {}): Reading {
  const c = new Code(src), s = c.text, parts: Found[] = [], vague: string[] = [], taken = new Set<string>();
  const includes = [...src.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"]+?)(?:\.h(?:pp)?)?[>"]/gm)].map((m) => m[1]);
  const board = guessBoard(src, includes), esp = o.esp ?? /^esp/.test(board ?? '');
  const val = (e: string | undefined, at: number) => (e ? c.vals(e, at)[0]?.v : undefined);
  const num = (e: string | undefined, at: number) => { const n = Number(val(e, at)); return Number.isFinite(n) ? n : undefined; };
  /** A part found, with the pins that the code gives; the same one is counted once. */
  const add = (type: PartType, pins: Record<string, string | undefined>, extra?: Partial<CPart>, pull?: 'down') => {
    const known = Object.fromEntries(Object.entries(pins).filter(([, v]) => v !== undefined && v !== '-1' && v !== '255')) as Record<string, string>;
    const same = parts.find((p) => p.type === type && JSON.stringify(p.pins) === JSON.stringify(known) && p.extra?.i2cAddr === extra?.i2cAddr && p.extra?.custom?.label === extra?.custom?.label);
    if (same) return;
    parts.push({ type, pins: known, ...(extra && Object.keys(extra).length ? { extra } : {}), ...(pull ? { pull } : {}) });
    for (const v of Object.values(known)) if (/\d/.test(v)) taken.add(v);
    if (Object.entries(pins).some(([, v]) => v === undefined)) vague.push(extra?.custom?.label ?? type);
  };
  const custom = (label: string, pins: Record<string, string | undefined>, color = '#1f5f9e') => add('custom', pins, { custom: { label, color, pins: Object.keys(pins) } });
  /** The objects of a class: « Servo bras; », « Adafruit_NeoPixel ruban(8, 6); », « Servo bras[3]; ». */
  const objects = (cls: string) => [...s.matchAll(new RegExp(`(?<![\\w#<"/.])(${cls})\\b(?:\\s*<([^<>;]*)>)?\\s*[*&]?\\s*(\\w+)\\s*(\\[[^\\]]*\\])?\\s*(?:=\\s*(?:new\\s+)?\\1\\s*(?:<[^<>;]*>)?\\s*)?([({;=,])`, 'g'))].flatMap((m) => {
    const open = m.index! + m[0].length - 1, args = '({'.includes(m[5]) ? split(s.slice(open + 1, closing(s, open))) : [];
    if (/^(return|const|new)$/.test(m[3]) || (m[5] === '(' && /^\s*\{/.test(s.slice(closing(s, open) + 1)) && c.fns.some((f) => f.name === m[3]))) return [];
    if (m[5] === ',' && c.fns.some((f) => f.from < m.index! && m.index! < f.open)) return []; // a parameter
    const one = { cls: m[1], name: m[3], args, at: m.index! };
    // « Servo bras, main; »
    if (m[5] !== ',') return [one];
    return [one, ...split(s.slice(open + 1, s.indexOf(';', open))).filter((n) => /^\w+/.test(n)).map((n) => ({ ...one, name: /^\w+/.exec(n)![0], args: n.includes('(') ? split(n.slice(n.indexOf('(') + 1, closing(n, n.indexOf('(')))) : [] }))];
  });
  /** The calls « object.method(…) ». */
  const uses = (name: string, method: string) => [...s.matchAll(new RegExp(`\\b${name}(?:\\s*\\[([^\\]]*)\\])?\\s*(?:\\.|->)\\s*(?:${method})\\s*\\(`, 'g'))].map((m) => {
    const open = m.index! + m[0].length - 1;
    return { args: split(s.slice(open + 1, closing(s, open))), at: m.index!, cell: m[1] };
  });

  /* ---- parts with a library ---- */
  for (const x of objects('Servo|ServoEasing')) {
    const got = uses(x.name, 'attach|easeTo').filter((u) => u.args.length).flatMap((u) => c.vals(u.args[0], u.at));
    for (const v of got) add('servo', { PWM: v.v });
    if (!got.length) add('servo', { PWM: undefined });
  }
  for (const x of objects('LiquidCrystal_I2C|hd44780_I2Cexp|LiquidCrystal_PCF8574|LiquidCrystal_AIP31068_I2C')) {
    const begin = uses(x.name, 'begin')[0], rows = num(x.args[2], x.at) ?? num(begin?.args[1], begin?.at ?? 0), addr = num(x.args[0], x.at);
    add('lcd', {}, { ...(addr && addr > 7 ? { i2cAddr: addr } : {}), ...(rows === 4 ? { rows: 4 as const } : {}) });
  }
  for (const x of objects('LiquidCrystal')) {
    const a = x.args.map((e) => val(e, x.at)), rw = a.length === 7 || a.length === 11, [rs, e, ...d] = rw ? [a[0], ...a.slice(2)] : a, data = d.slice(-4), begin = uses(x.name, 'begin')[0];
    if (a.length >= 6) add('lcd', { RS: rs, ...(rw ? { RW: a[1] } : {}), E: e, D4: data[0], D5: data[1], D6: data[2], D7: data[3] }, { lcdBus: 'parallele', ...(num(begin?.args[1], begin?.at ?? 0) === 4 ? { rows: 4 as const } : {}) });
  }
  const screen = (x: { args: string[]; at: number; name: string }, chip?: 'sh1106') => {
    const addr = [...uses(x.name, 'begin'), ...uses(x.name, 'init')].flatMap((u) => u.args.map((e) => num(e, u.at))).find((n) => n && n >= 0x3c && n <= 0x3f);
    const h = num(x.args[1], x.at);
    if (x.args.length >= 6 && !/Wire/.test(x.args[2])) return custom('Écran OLED (SPI)', { VCC: '3.3V', GND: 'GND', CLK: val(x.args[3], x.at) ?? 'SCK', DIN: val(x.args[2], x.at) ?? 'MOSI' }, '#1b2f5e');
    add('oled', {}, { ...(chip ? { oledChip: chip } : {}), ...(addr ? { i2cAddr: addr } : {}), ...(h === 32 ? { oledRows: 32 as const } : {}) });
  };
  for (const x of objects('Adafruit_SSD1306')) screen(x);
  for (const x of objects('Adafruit_SH1106G?|Adafruit_SH1107')) screen(x, 'sh1106');
  for (const x of objects('SSD1306Wire|SH1106Wire|SSD1306AsciiWire|SSD1306')) {
    const a = num(x.args[0], x.at), pins = x.args.length > 2 ? { SDA: val(x.args[1], x.at), SCL: val(x.args[2], x.at) } : {};
    add('oled', pins.SDA && pins.SCL ? pins : {}, { ...(x.cls.startsWith('SH') ? { oledChip: 'sh1106' as const } : {}), ...(a && a >= 0x3c ? { i2cAddr: a } : {}) });
  }
  for (const x of objects('(?:U8G2|U8X8)_\\w+')) {
    if (/_I2C$/.test(x.cls)) add('oled', {}, { ...(/SH1106/.test(x.cls) ? { oledChip: 'sh1106' as const } : /ST7567/.test(x.cls) ? { oledChip: 'st7567' as const } : {}), ...(/128X32/.test(x.cls) ? { oledRows: 32 as const } : {}) });
    else custom('Écran ' + (/_(SSD\d+|SH\d+|ST\d+|UC\d+|MAX7219|PCD8544|IL\d+)/.exec(x.cls)?.[1] ?? '') + ' (SPI)', { VCC: '3.3V', GND: 'GND', CLK: /SW_SPI/.test(x.cls) ? val(x.args[1], x.at) : 'SCK', DIN: /SW_SPI/.test(x.cls) ? val(x.args[2], x.at) : 'MOSI', CS: val(x.args[/SW_SPI/.test(x.cls) ? 3 : 1], x.at), ...(/4W/.test(x.cls) ? { DC: val(x.args[/SW_SPI/.test(x.cls) ? 4 : 2], x.at) } : {}) }, '#1b2f5e');
  }
  for (const x of objects('Adafruit_ILI9341|Adafruit_ST7735|Adafruit_ST7789')) {
    const a = x.args.filter((e) => !/^&/.test(e)).map((e) => val(e, x.at)), five = a.length >= 5;
    const ili = x.cls.endsWith('ILI9341');
    add('tft', { CS: a[0], 'D/C': a[1], ...(five ? { MOSI: a[2], SCK: a[3], RST: a[4] } : { RST: a.length > 2 ? a[2] : ili ? '255' : undefined }) }, ili ? undefined : { tftChip: x.cls.endsWith('35') ? 'st7735' : 'st7789' });
  }
  if (objects('TFT_eSPI').length) add('tft', { CS: undefined, 'D/C': undefined, RST: undefined }); // its pins are in a file of the library
  for (const x of objects('XPT2046_Touchscreen')) add('touch', { T_CS: val(x.args[0], x.at), T_IRQ: x.args[1] ? val(x.args[1], x.at) : '255' });
  for (const x of objects('Adafruit_NeoPixel')) if (x.args.length > 1) add('strip', { DIN: val(x.args[1], x.at) }, { ...(num(x.args[0], x.at) ? { count: num(x.args[0], x.at) } : {}) });
  for (const x of objects('Adafruit_NeoMatrix')) {
    const w = num(x.args[0], x.at), h = num(x.args[1], x.at);
    add('strip', { DIN: val(x.args[2], x.at) }, w && h ? { count: w * h, cols: w } : {});
  }
  for (const m of s.matchAll(/\bFastLED\s*\.\s*addLeds\s*<([^;]*?)>\s*\(/g)) {
    const t = split(m[1]), open = m.index! + m[0].length - 1, a = split(s.slice(open + 1, closing(s, open)));
    const n = num(a[a.length > 2 && num(a[2], m.index!) ? 2 : 1], m.index!);
    add('strip', { DIN: val(t[1], m.index!) }, n ? { count: n } : {});
  }
  for (const x of objects('DHT|DHT_Unified|SimpleDHT(?:11|22)|DHTesp|dht')) {
    const later = [...uses(x.name, 'setup'), ...uses(x.name, 'read(?:11|22|21)?')].find((u) => u.args.length && val(u.args[0], u.at) !== undefined), pin = x.args.length ? val(x.args[0], x.at) : later && val(later.args[0], later.at);
    add('dht', { SDA: pin });
  }
  for (const x of objects('Stepper')) if (x.args.length >= 5) add('stepper', { IN1: val(x.args[1], x.at), IN3: val(x.args[2], x.at), IN2: val(x.args[3], x.at), IN4: val(x.args[4], x.at) });
  for (const x of objects('AccelStepper')) {
    const a = x.args.map((e) => val(e, x.at));
    if (/DRIVER|^1$/.test(x.args[0] ?? '') || (x.args.length > 2 && x.args.length < 5)) custom('Pilote de moteur A4988', { VDD: '5V', GND: 'GND', STEP: a[1], DIR: a[2] }, '#a8202a');
    else if (x.args.length >= 5) add('stepper', { IN1: a[1], IN3: a[2], IN2: a[3], IN4: a[4] });
  }
  for (const x of objects('Keypad')) if (x.args.length >= 3) {
    const r = c.vals(x.args[1], x.at), k = c.vals(x.args[2], x.at);
    add('keypad', Object.fromEntries([...r.slice(0, 4).map((v, i) => ['R' + (i + 1), v.v]), ...k.slice(0, 4).map((v, i) => ['C' + (i + 1), v.v])]));
  }
  if (objects('RTC_DS1307|RTC_DS3231|DS3231|RtcDS3231|RtcDS1307|RTClib').length || /\bRTC\s*\.\s*(?:get|read|set|write)\s*\(/.test(s) && includes.includes('DS1307RTC')) add('rtc', {});
  for (const x of objects('virtuabotixRTC|ThreeWire')) { const a = x.args.map((e) => val(e, x.at)); custom('Horloge DS1302', { VCC: '5V', GND: 'GND', CLK: a[x.cls === 'ThreeWire' ? 1 : 0], DAT: a[x.cls === 'ThreeWire' ? 0 : 1], RST: a[2] }); }
  for (const x of objects('TM1637Display|TM1637|TM1637TinyDisplay6?')) if (x.args.length > 1) add('tm1637', { CLK: val(x.args[0], x.at), DIO: val(x.args[1], x.at) }, x.cls.endsWith('6') ? { digits: 6 } : {});
  for (const x of objects('Adafruit_PWMServoDriver')) add('pca9685', {}, num(x.args[0], x.at) ? { i2cAddr: num(x.args[0], x.at) } : {});
  for (const x of objects('Adafruit_7segment|Adafruit_AlphaNum4')) { const b = uses(x.name, 'begin')[0], a = num(b?.args[0], b?.at ?? 0); add('ht16k33', {}, a ? { i2cAddr: a } : {}); }
  for (const x of objects('LedControl')) {
    const [din, clk, cs] = x.args.map((e) => val(e, x.at));
    if (uses(x.name, 'setDigit|setChar').length) add('max7219', { DIN: din, CLK: clk, CS: cs });
    else custom('Matrice LED MAX7219', { VCC: '5V', GND: 'GND', DIN: din, CS: cs, CLK: clk }, '#a8202a');
  }
  for (const x of objects('MD_Parola|MD_MAX72XX')) { const a = x.args.map((e) => val(e, x.at)), soft = x.args.length >= 5; custom('Matrice LED MAX7219', { VCC: '5V', GND: 'GND', DIN: soft ? a[1] : 'MOSI', CS: a[soft ? 3 : 1], CLK: soft ? a[2] : 'SCK' }, '#a8202a'); }
  for (const x of objects('Encoder|RotaryEncoder')) if (x.args.length > 1) add('encoder', { CLK: val(x.args[0], x.at), DT: val(x.args[1], x.at), ...encoderButton() });
  for (const x of objects('HX711(?:_ADC)?')) { const b = uses(x.name, 'begin').find((u) => u.args.length > 1), a = x.args.length > 1 ? x : b; add('hx711', { DT: a && val(a.args[0], a.at), SCK: a && val(a.args[1], a.at) }); }
  for (const x of objects('MFRC522')) if (x.args.length) add('rfid', { SDA: val(x.args[0], x.at), RST: x.args[1] ? val(x.args[1], x.at) : '255' });
  if (includes.includes('SD')) { const u = uses('SD', 'begin')[0]; if (u) add('sd', { CS: u.args.length ? val(u.args[0], u.at) : 'SS' }); }
  for (const x of objects('IRrecv')) add('ir', { DAT: val(x.args[0], x.at) });
  for (const u of uses('IrReceiver', 'begin')) add('ir', { DAT: val(u.args[0], u.at) });
  if (objects('MPU6050|Adafruit_MPU6050|MPU6050_tockn').length) add('mpu', {});
  for (const x of objects('NewPing|Ultrasonic|HCSR04|UltraSonicDistanceSensor')) if (x.args.length > 1) add('ultrasonic', { TRIG: val(x.args[0], x.at), ECHO: val(x.args[1], x.at) });
  for (const x of objects('RF24')) custom('Radio nRF24L01', { VCC: '3.3V', GND: 'GND', CE: val(x.args[0], x.at), CSN: val(x.args[1], x.at), SCK: 'SCK', MOSI: 'MOSI', MISO: 'MISO' });
  for (const x of objects('L298N')) add('motor', x.args.length > 2 ? { ENA: val(x.args[0], x.at), IN1: val(x.args[1], x.at), IN2: val(x.args[2], x.at) } : { ENA: '5V', IN1: val(x.args[0], x.at), IN2: val(x.args[1], x.at) });
  if (includes.includes('DallasTemperature')) for (const x of objects('OneWire')) custom('Thermomètre DS18B20', { VDD: '5V', DQ: val(x.args[0], x.at), GND: 'GND' }, '#2b2b2b');
  for (const x of objects('SoftwareSerial')) if (x.args.length > 1) {
    const rx = val(x.args[0], x.at), tx = val(x.args[1], x.at), say = words(x.name) + ' ' + c.vals(x.args[0], x.at)[0]?.say;
    if (includes.some((i) => /DFRobotDFPlayer|DFPlayer/i.test(i)) || /mp 3|dfp|player|lecteur|son\b/.test(say)) add('dfplayer', { RX: tx }), rx && taken.add(rx);
    else if (/\b(bt|ble|blue ?tooth|hc)\b/.test(say)) add('bt', { TXD: rx, RXD: tx });
    else custom(/gps/.test(say) || includes.some((i) => /TinyGPS/.test(i)) ? 'GPS' : 'Module série', { VCC: '5V', GND: 'GND', TX: rx, RX: tx });
  }
  for (const x of objects('SevSeg')) for (const u of uses(x.name, 'begin')) {
    const digits = c.vals(u.args[2] ?? '', u.at), segs = c.vals(u.args[3] ?? '', u.at), n = num(u.args[1], u.at), anode = /ANODE/.test(u.args[0]) ? { anode: true as const } : {};
    if (segs.length >= 7) add(n === 1 ? 'seg7' : 'seg4', { ...Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].flatMap((k, i) => (segs[i] ? [[k, segs[i].v]] : []))), ...(n === 1 ? {} : Object.fromEntries(digits.slice(0, 4).map((d, i) => ['DIG' + (i + 1), d.v]))) }, anode);
  }
  for (const [re, label] of I2C_LIBS) for (const i of new Set([...s.matchAll(/\b([A-Z]\w+)\s+\w+\s*[;({]/g)].map((m) => m[1]))) if (re.test(i)) custom(label, I2C);

  /* ---- what is on the I2C bus without a library ---- */
  for (const x of c.calls('beginTransmission')) for (const a of new Set(c.vals(x.args[0] ?? '', x.at).map((v) => Number(v.v)))) {
    const type: PartType | undefined = a >= 0x20 && a <= 0x27 || a >= 0x38 && a <= 0x3b || a === 0x3f && !/ecran|oled|st 7567/.test(words(x.args[0])) ? 'lcd' : a === 0x3c || a === 0x3d ? 'oled' : a >= 0x70 && a <= 0x77 ? 'ht16k33' : a === 0x40 ? 'pca9685' : a === 0x69 ? 'mpu' : a === 0x68 ? (/0x6B|\bMPU|0x3B/i.test(s) ? 'mpu' : 'rtc') : undefined;
    if (type && !parts.some((p) => p.type === type)) add(type, {}, ['lcd', 'oled', 'ht16k33', 'pca9685'].includes(type) ? { i2cAddr: a } : {});
  }
  let bus: [string, string] | undefined;
  for (const x of c.calls('Wire\\s*\\.\\s*begin')) if (esp && x.args.length > 1) {
    const sda = val(x.args[0], x.at), scl = val(x.args[1], x.at);
    if (sda && scl) taken.add(sda), taken.add(scl), (bus = [sda, scl]);
    for (const p of parts) if (sda && scl && (['lcd', 'oled', 'rtc', 'mpu', 'ht16k33', 'pca9685'].includes(p.type) && !p.extra?.lcdBus && !p.pins.SDA || p.pins.SDA === 'SDA')) p.pins = { ...p.pins, SDA: sda, SCL: scl };
  }

  /* ---- the pins used one by one ---- */
  interface Use { pin: string; say: string; out?: true; pwm?: true; tone?: true; in?: true; up?: true; analog?: true; pulse?: true }
  const pins = new Map<string, Use>();
  let builtin = false;
  const see = (e: string | undefined, at: number, what: Partial<Use>) => {
    for (const x of e ? c.vals(e, at) : []) {
      let pin = x.v;
      if (/BUILTIN/.test(pin)) { builtin = true; continue; }
      if (what.analog && !esp && /^\d$|^1[0-5]$/.test(pin) && !(Number(pin) > 13)) pin = 'A' + pin; // analogRead(0) is A0
      if (/^\d+$/.test(pin) && Number(pin) > 69) continue;
      const u = pins.get(pin) ?? { pin, say: '' };
      Object.assign(u, what), (u.say += ` ${x.say} ${x.say ? '' : c.noteAt(at)}`), pins.set(pin, u);
    }
  };
  for (const x of c.calls('pinMode')) see(x.args[0], x.at, /OUTPUT/.test(x.args[1] ?? '') ? { out: true } : /PULLUP/.test(x.args[1] ?? '') ? { in: true, up: true } : /INPUT/.test(x.args[1] ?? '') ? { in: true } : {});
  for (const x of c.calls('digitalWrite')) see(x.args[0], x.at, {});
  for (const f of ['analogWrite', 'ledcAttachPin', 'ledcAttach']) for (const x of c.calls(f)) see(x.args[0], x.at, { out: true, pwm: true });
  for (const f of ['tone', 'ledcWriteTone']) for (const x of c.calls(f)) if (f === 'tone' || !/ledcSetup/.test(s)) see(x.args[0], x.at, { out: true, tone: true });
  for (const x of c.calls('analogRead')) if (!new RegExp(`randomSeed\\s*\\(\\s*$`).test(s.slice(Math.max(0, x.at - 20), x.at))) see(x.args[0], x.at, { analog: true });
  for (const x of c.calls('digitalRead')) see(x.args[0], x.at, { in: true });
  for (const x of c.calls('pulseIn')) see(x.args[0], x.at, { in: true, pulse: true });
  for (const cls of ['Bounce', 'OneButton', 'ezButton']) for (const x of objects(cls)) for (const u of [...(x.args.length ? [x] : []), ...uses(x.name, 'attach')]) see(u.args[0], u.at, { in: true, up: true });
  // « servoAttach(9) », « lireDht(4) »: the name of the function says what is on the pin
  for (const f of c.fns) f.params.forEach((p, k) => {
    if (/broche|pin/i.test(p)) for (const x of c.calls(f.name)) if (x.at !== f.from) for (const v of c.vals(x.args[k] ?? '', x.at)) { const u = pins.get(v.v); if (u) u.say += ` ${words(f.name)} ${v.say} `; }
    if (k === 7 && f.params.length === 8 && /clavier|keypad/i.test(f.name)) for (const x of c.calls(f.name)) { const a = x.args.map((e) => val(e, x.at)); if (x.at !== f.from && a.every(Boolean)) add('keypad', Object.fromEntries(a.map((v, i) => [(i < 4 ? 'R' : 'C') + (i % 4 + 1), v]))); }
  });
  const shift = c.calls('shiftOut')[0];
  const left = () => [...pins.values()].filter((u) => !taken.has(u.pin));
  const outs = () => left().filter((u) => u.out && !u.in), ins = () => left().filter((u) => u.in && !u.out);
  const like = (l: Use[], re: RegExp) => l.filter((u) => re.test(u.say));

  function encoderButton(): Record<string, string> {
    const m = c.calls('pinMode').flatMap((x) => (/INPUT/.test(x.args[1] ?? '') ? c.vals(x.args[0], x.at) : [])).find((v) => /\b(sw|encod\w*|rot\w*)\b/.test(v.say) && !/\b(clk|dt|a|b)\b/.test(v.say));
    return m ? { SW: m.v } : {};
  }
  // modules driven without a library, told by the names of their pins
  const GROUPS: [PartType, Record<string, RegExp>][] = [
    ['tm1637', { CLK: /\btm\b.*\b(clk|sck)\b|\bclk\b.*\btm\b/, DIO: /\bdio\b/ }],
    ['tft', { CS: /\btft\b.*\bcs\b/, 'D/C': /\btft\b.*\b(dc|rs|a 0)\b/, RST: /\btft\b.*\b(rst|reset)\b/ }],
    ['touch', { T_CS: /\b(touche?|ts)\b.*\bcs\b/, T_IRQ: /\b(touche?|ts)\b.*\birq\b/ }],
    ['rfid', { SDA: /\b(rfid|rc 522|nfc)\b.*\b(ss|cs|sda)\b/, RST: /\b(rfid|rc 522|nfc)\b.*\b(rst|reset)\b/ }],
    ['hx711', { DT: /\bhx\b.*\b(dt|dout|data)\b/, SCK: /\bhx\b.*\b(sck|clk)\b/ }],
    ['sd', { CS: /\bsd\b.*\bcs\b/ }], ['ir', { DAT: /\bir (broche|pin|recv|rec|receiver|recepteur)\b/ }],
  ];
  for (const [type, need] of GROUPS) {
    const got = Object.entries(need).map(([k, re]) => [k, like(left(), re)[0]?.pin] as const);
    if (got.every(([, v]) => v)) add(type, Object.fromEntries(got));
  }
  // an ultrasonic sensor: the pin measured by pulseIn, and its « trig »
  for (const e of left().filter((u) => u.pulse)) {
    const stem = (t: string) => t.replace(/\b(echo|trig\w*|pin|broche)\b/g, '').replace(/\s+/g, ' ').trim(), trigs = like(left().filter((u) => u !== e && !u.pulse), /\btrig/);
    if (/\bdht\b/.test(e.say)) add('dht', { SDA: e.pin });
    else if (trigs.length || /\becho\b/.test(e.say)) add('ultrasonic', { TRIG: (trigs.find((t) => stem(t.say) === stem(e.say)) ?? trigs[0])?.pin, ECHO: e.pin });
  }
  if (shift) {
    const latch = like(outs(), /latch|verrou|\bst ?cp\b|\brclk\b|\bcs\b|\bload\b/)[0], pin = (k: number) => val(shift.args[k], shift.at), all = [pin(0), pin(1), latch?.pin ?? outs().find((u) => u.pin !== pin(0) && u.pin !== pin(1))?.pin];
    if (/seg|digit|chiffre|afficheur|display/i.test(src)) add('display', { DATA: all[0], CLK: all[1], LATCH: all[2] });
    else custom('Registre 74HC595', { VCC: '5V', GND: 'GND', DS: all[0], SHCP: all[1], STCP: all[2] }, '#2b2b2b');
  }
  // a rotary encoder read by hand
  { const clk = like(ins(), /\b(clk|encod\w* a|a encod\w*)\b/)[0], dt = like(ins(), /\b(dt|encod\w* b|b encod\w*)\b/)[0]; if (clk && dt) { const sw = like(ins(), /\b(sw|encod\w*|rot\w*)\b/).find((u) => u !== clk && u !== dt); add('encoder', { CLK: clk.pin, DT: dt.pin, ...(sw ? { SW: sw.pin } : {}) }); } }
  // a joystick: two axes
  { const an = left().filter((u) => u.analog), x = like(an, /\b(v?r?x|horz|axe x)\b/)[0], y = like(an, /\b(v?r?y|vert|axe y)\b/)[0]; if (x && y && x !== y) { const sw = like(ins(), /\b(joy\w*|sw|sel)\b/)[0]; add('joystick', { HORZ: x.pin, VERT: y.pin, ...(sw ? { SEL: sw.pin } : {}) }); } }
  // digits lit pin by pin
  { const seg = like(outs(), /\bseg(ment)?s?\b/); if (seg.length === 7 || seg.length === 8) { const dig = like(outs().filter((u) => !seg.includes(u)), /\b(dig\w*|chiffre\w*|com\w*)\b/); add(dig.length > 1 ? 'seg4' : 'seg7', { ...Object.fromEntries(seg.map((u, i) => [['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'][i], u.pin])), ...(dig.length > 1 ? Object.fromEntries(dig.slice(0, 4).map((u, i) => ['DIG' + (i + 1), u.pin])) : {}) }); } }
  // motors on an L298N, or a stepper on its ULN2003
  {
    const at = (n: string) => like(left(), new RegExp(`\\bin ?${n}\\b`))[0]?.pin, en = (n: string) => like(left(), new RegExp(`\\ben(able)? ?${n}\\b`))[0]?.pin, i = ['1', '2', '3', '4'].map(at), e = [en('a') ?? en('1'), en('b') ?? en('2')];
    if (i.every(Boolean) && !e[0] && /stepper|pas.?[àa].?pas|28byj|uln2003/i.test(src)) add('stepper', { IN1: i[0], IN2: i[1], IN3: i[2], IN4: i[3] });
    else for (const k of [0, 1]) if (i[2 * k] && i[2 * k + 1]) add('motor', { ENA: e[k] ?? '5V', IN1: i[2 * k], IN2: i[2 * k + 1] });
  }
  // a RGB LED: three colours of the same name
  {
    const tint: [string, RegExp][] = [['R', /\b(r|red|rouge)\b/], ['G', /\b(g|green|vert|verte|v)\b/], ['B', /\b(b|blue|bleue?)\b/]];
    const stem = (u: Use, re: RegExp) => u.say.replace(new RegExp(re.source, 'g'), '').replace(/\b(pin|broche|led)\b|\s+/g, ' ').trim().split(' ')[0] ?? '';
    for (const r of like(outs(), tint[0][1])) {
      const g = like(outs(), tint[1][1]).find((u) => stem(u, tint[1][1]) === stem(r, tint[0][1])), b = like(outs(), tint[2][1]).find((u) => stem(u, tint[2][1]) === stem(r, tint[0][1]));
      if (g && b && g !== r && b !== r && ((r.pwm && g.pwm && b.pwm) || /\brgb\b|\brvb\b/.test(r.say + g.say + b.say))) add('rgb', { R: r.pin, G: g.pin, B: b.pin });
    }
  }
  for (const u of left()) {
    const say = u.say, is = (re: RegExp) => re.test(say);
    if (u.analog) {
      if (is(/\b(ldr|lum\w*|light|photo\w*|jour)\b/)) add('light', { AO: u.pin });
      else if (is(/\b(temp\w*|therm\w*|lm 35|ntc|tmp)\b/)) add('temp', { OUT: u.pin });
      else if (is(/\b(sol|soil|terre|moist\w*|humid\w*|plante)\b/)) add('soil', { AOUT: u.pin });
      else if (is(/\b(son|sound|mic\w*|bruit)\b/)) add('sound', { AOUT: u.pin });
      else if (is(/\b(gaz|gas|mq|fumee|smoke)\b/)) add('gas', { AOUT: u.pin });
      else if (is(/\b(flamm?e|feu|fire)\b/)) add('flame', { AOUT: u.pin });
      else if (is(/\b(pluie|rain|eau|water)\b/)) add('rain', { AOUT: u.pin });
      else if (is(/\b(gliss\w*|slide\w*|fader)\b/)) add('slide', { AOUT: u.pin });
      else add('pot', { SIG: u.pin });
    } else if (u.tone || (u.out && is(/\b(buz\w*|bip\w*|beep\w*|piezo|speaker|haut ?parleur|sonnerie|alarme?)\b/) && !is(/\bled\b/))) add('buzzer', { '2': u.pin });
    else if (u.in && !u.out) {
      if (is(/\b(pir|mouv\w*|motion|presence|hc ?sr 50\d)\b/)) add('pir', { OUT: u.pin });
      else if (!u.up && is(/\b(flamm?e|obstacle|ligne|line|ir|hall|tilt|vibration|capteur|sensor|tactile|touch|son|sound|gaz|gas|pluie|rain)\b/)) custom('Capteur', { VCC: '5V', GND: 'GND', OUT: u.pin });
      else add('button', { '1.l': u.pin }, {}, u.up ? undefined : 'down');
    } else if (u.out) {
      if (is(/\bservo\w*\b/)) add('servo', { PWM: u.pin });
      else if (is(/\b(ruban|strip|neopixel|ws 2812)\b/)) add('strip', { DIN: u.pin });
      else if (is(/\b(relais|relay|pompe|pump|vanne|valve|electrovanne)\b/)) add('relay', { IN: u.pin });
      else if (is(/\b(cs|ss|csn|chip ?select)\b/)) continue;
      else { const color = COLORS.find(([re]) => re.test(say))?.[1]; add('led', { A: u.pin }, color ? { color } : {}); }
    }
  }
  const unknown = [...new Set(includes.filter((i) => !QUIET.test(i) && !I2C_LIBS.some(([re]) => re.test(i)) && new RegExp(`#[ \\t]*include[ \\t]*<${i.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`).test(src)))];
  return { parts, unknown, vague: [...new Set(vague)], builtin, ...(board ? { board } : {}), ...(bus ? { bus } : {}) };
}

/** The board that the program is written for, when the code tells. */
function guessBoard(src: string, includes: string[]): BoardId | undefined {
  if (includes.some((i) => /^ESP8266/.test(i))) return 'esp8266';
  if (includes.some((i) => /^(WiFi|WebServer|HTTPClient|Preferences|BluetoothSerial|BLEDevice|ESP32\w*|ESPmDNS|esp_\w+|driver\/\w+|AsyncTCP)$/.test(i)) || /\bledc(?:Setup|Attach|AttachPin)\s*\(|\bGPIO_NUM_\d/.test(src)) return 'esp32';
  if (/\bSerial[123]\s*\.|\bA(?:[89]|1[0-5])\b/.test(src)) return 'mega';
  return undefined;
}
