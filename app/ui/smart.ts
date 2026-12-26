/* What the C++ editor offers inside the parentheses: the pins of this board with what is wired on them, the values that a setting takes, and the #include that goes with an object. Text in, choices out. */
export interface PinFact { n: string; can: string; use: string; parts: string[]; pwm: boolean; ana: boolean; out: boolean; inn: boolean }
export interface Wiring { board: string; esp: boolean; sda: string; scl: string; screens: string[]; pins: PinFact[] }
const NONE: Wiring = { board: '', esp: false, sda: 'A4', scl: 'A5', screens: [], pins: [] };
let wiring = NONE;
export const setWiring = (w: Wiring | null) => (wiring = w ?? NONE);
export const theWiring = () => wiring;

export interface Call { name: string; of?: string; type?: string; arg: number; open: number; start: number }
/** The call around the cursor: « tone(9, | » is the 2nd parameter of tone. */
export function callAt(text: string, pos: number): Call | null {
  let depth = 0, arg = 0, start = -1;
  for (let i = pos - 1, n = 0; i >= 0 && n < 600; i--, n++) {
    const c = text[i];
    if (c === '"' || c === "'") { // over a text, backwards
      let j = i - 1;
      while (j >= 0 && text[j] !== '\n' && !(text[j] === c && text[j - 1] !== '\\')) j--;
      if (j < 0 || text[j] === '\n') return null;
      i = j;
    } else if (/[)\]}]/.test(c)) depth++;
    else if (c === ';' && !depth) return null;
    else if (/[[{]/.test(c)) { if (--depth < 0) return null; }
    else if (c === ',' && !depth) { arg++; if (start < 0) start = i + 1; }
    else if (c === '(' && --depth < 0) {
      const m = /(?:\b([A-Za-z_]\w*)\s+|([A-Za-z_]\w*)\s*(?:\.|->|::)\s*)?([A-Za-z_]\w*)\s*$/.exec(text.slice(Math.max(0, i - 120), i));
      if (!m || /^(if|while|for|switch|return|sizeof)$/.test(m[3])) return null;
      return { name: m[3], of: m[2], type: m[1] && !/^(return|else|new|void)$/.test(m[1]) ? m[1] : undefined, arg, open: i, start: start < 0 ? i + 1 : start };
    }
  }
  return null;
}
type PinKind = 'out' | 'in' | 'pwm' | 'ana' | 'any' | 'int';
/** The parameters that are pins. « Type( » is the making of an object. */
const PIN_ARGS: Record<string, PinKind[]> = {
  pinMode: ['any'], digitalWrite: ['out'], digitalRead: ['in'], analogRead: ['ana'], analogWrite: ['pwm'], tone: ['out'], noTone: ['out'], pulseIn: ['in'], pulseInLong: ['in'], shiftOut: ['out', 'out'], shiftIn: ['in', 'out'], digitalPinToInterrupt: ['int'], ledcAttach: ['pwm'], ledcWrite: ['pwm'], touchRead: ['in'], dacWrite: ['out'], attach: ['pwm'],
  DHT: ['any'], TM1637Display: ['out', 'any'], NewPing: ['out', 'in'], OneWire: ['any'], IRrecv: ['in'], CapacitiveSensor: ['any', 'any'], SoftwareSerial: ['in', 'out'], LiquidCrystal: ['out', 'out', 'out', 'out', 'out', 'out'], HX711: ['in', 'out'],
};
/** The kind of pin wanted here, or null. */
export function pinWanted(text: string, c: Call): PinKind | null {
  if (c.name === 'attach' && !/\bServo\w*\s/.test(text)) return null;
  if (c.name === 'begin') return wiring.esp && c.of === 'Wire' && c.arg < 2 ? 'any' : null;
  if (c.name === 'Adafruit_NeoPixel' || c.type === 'Adafruit_NeoPixel') return c.arg === 1 ? 'out' : null;
  return (PIN_ARGS[c.name] ?? (c.type ? PIN_ARGS[c.type] : undefined))?.[c.arg] ?? null;
}
const LIKED: Record<string, RegExp> = { digitalRead: /button|pir|slide|touch|flame|encoder|keypad/, analogRead: /pot|light|joystick|soil|gas|rain|sound|temp/, analogWrite: /led|rgb|motor|buzzer/, tone: /buzzer/, noTone: /buzzer/, digitalWrite: /led|relay|rgb|buzzer|motor|stepper/, attach: /servo/, pulseIn: /ultrasonic/, DHT: /dht/, TM1637Display: /tm1637/, Adafruit_NeoPixel: /strip/, NewPing: /ultrasonic/, OneWire: /temp/, IRrecv: /ir/ };
const fits = (p: PinFact, k: PinKind) => (k === 'out' ? p.out : k === 'pwm' ? p.pwm : k === 'ana' ? p.ana : k === 'in' ? p.inn : k === 'int' ? p.inn && (wiring.esp || /interruption/.test(p.can)) : true);
/** The numbers of the program that hold a pin: « const int LED = 9; », « #define LED 9 ». */
export function pinNames(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of text.matchAll(/^[ \t]*(?:static\s+)?(?:const(?:expr)?\s+)?(?:static\s+)?(?:unsigned\s+)?(?:int|byte|u?int8_t|short|gpio_num_t)\s+(\w+)\s*=\s*(A?\d+|LED_BUILTIN)\s*;|^[ \t]*#define\s+(\w+)\s+\(?(A?\d+|LED_BUILTIN)\)?\s*(?:\/\/.*)?$/gm)) out.set(m[1] ?? m[3], m[2] ?? m[4]);
  return out;
}
export interface Choice { label: string; detail: string; info?: string; rank: number; kind: 'pin' | 'value'; wired: boolean }
export function pinChoices(text: string, c: Call): Choice[] {
  const k = pinWanted(text, c);
  if (!k || !wiring.pins.length) return [];
  const names = pinNames(text), liked = LIKED[c.name] ?? LIKED[c.type ?? ''], out: Choice[] = [];
  const say = (p: PinFact) => [p.use, p.can].filter(Boolean).join(' · ');
  const rank = (p: PinFact) => (p.use ? 10 : 0) + (liked && p.parts.some((x) => liked.test(x)) ? 20 : 0);
  // a pin given to pinMode is used like that: the names of the program come before the numbers
  const modes = new Map([...text.matchAll(/pinMode\s*\(\s*(\w+)\s*,\s*(\w+)/g)].map((m) => [m[1], m[2]]));
  for (const [name, n] of names) {
    const p = wiring.pins.find((x) => x.n === n), pinLike = modes.has(name) || !!p?.use || /pin|led|broche|bouton|button|buzz|relai|relay|trig|echo|capteur|servo/i.test(name);
    if (!p || !pinLike || !fits(p, k)) continue;
    const m = modes.get(name), wrong = m && (/^(digitalWrite|analogWrite|tone|noTone)$/.test(c.name) ? m !== 'OUTPUT' : c.name === 'digitalRead' && m === 'OUTPUT');
    out.push({ label: name, detail: `broche ${n}${p.use ? ' · ' + p.use : ''}`, rank: rank(p) + (wrong ? 1 : 8) + (c.name === 'pinMode' && m ? -15 : 0), kind: 'pin', wired: !!p.use });
  }
  for (const p of wiring.pins) if (fits(p, k)) out.push({ label: p.n, detail: say(p) || 'libre', info: p.use ? `Sur ton montage : ${p.use}` : undefined, rank: rank(p), kind: 'pin', wired: !!p.use });
  return out.sort((a, b) => b.rank - a.rank);
}

/* ---------- the values of each setting ---------- */
type Val = [string, string];
const LEVEL: Val[] = [['HIGH', 'allumé'], ['LOW', 'éteint']], MODES: Val[] = [['OUTPUT', 'commande : LED, buzzer, relais'], ['INPUT_PULLUP', 'bouton entre la broche et GND'], ['INPUT', 'capteur, ou bouton avec sa résistance']];
const BAUD: Val[] = [['9600', 'le plus courant'], ['115200', 'rapide, conseillé sur ESP32'], ['19200', ''], ['38400', ''], ['57600', '']], ORDER: Val[] = [['MSBFIRST', 'le bit de gauche d’abord'], ['LSBFIRST', 'le bit de droite d’abord']];
const WAIT: Val[] = [['1000', '1 seconde'], ['500', 'une demi-seconde'], ['200', ''], ['100', ''], ['50', ''], ['10', '']];
const NOTES: Val[] = [['262', 'do'], ['294', 'ré'], ['330', 'mi'], ['349', 'fa'], ['392', 'sol'], ['440', 'la'], ['494', 'si'], ['523', 'do aigu'], ['1000', 'bip']];
const C16: Val[] = [['TFT_WHITE', 'blanc'], ['TFT_BLACK', 'noir'], ['TFT_RED', 'rouge'], ['TFT_GREEN', 'vert'], ['TFT_BLUE', 'bleu'], ['TFT_YELLOW', 'jaune'], ['TFT_ORANGE', 'orange'], ['TFT_CYAN', 'cyan'], ['TFT_MAGENTA', 'magenta']];
const colours = (text: string): Val[] => (/TFT_eSPI/.test(text) ? C16 : /ST77\w+\.h|ILI9341/.test(text) ? C16.map(([n, s]): Val => [n.replace('TFT', /ILI9341/.test(text) ? 'ILI9341' : 'ST77XX'), s]) : /SSD1306/.test(text) ? [['SSD1306_WHITE', 'allumé'], ['SSD1306_BLACK', 'éteint'], ['SSD1306_INVERSE', 'inversé']] : []);
export function values(text: string, c: Call): Val[] {
  const { name, arg, of } = c, type = c.type ?? '';
  if (name === 'pinMode' && arg === 1) {
    // a button wants its inner resistor, a LED wants an output
    const first = text.slice(c.open + 1, c.start - 1).trim(), n = pinNames(text).get(first) ?? first, parts = wiring.pins.find((p) => p.n === n)?.parts.join() ?? '';
    return /button|slide|encoder/.test(parts) ? [MODES[1], MODES[2], MODES[0]] : /pir|flame|touch|sound|pot|light/.test(parts) ? [MODES[2], MODES[1], MODES[0]] : MODES;
  }
  if (/^digitalWrite$/.test(name) && arg === 1) return [...LEVEL, [`!digitalRead(${text.slice(c.open + 1, c.start - 1).trim() || 'broche'})`, 'change à chaque fois']];
  if (/^pulseIn(Long)?$/.test(name) && arg === 1) return LEVEL;
  if (name === 'analogWrite' && arg === 1) return [['0', 'éteint'], ['64', 'un quart'], ['128', 'moitié'], ['255', 'à fond']];
  if (name === 'attachInterrupt') return arg === 2 ? [['FALLING', 'bouton appuyé (INPUT_PULLUP)'], ['RISING', 'passe à HIGH'], ['CHANGE', 'dès que ça change']] : arg === 0 ? [['digitalPinToInterrupt()', 'le numéro qu’il faut ici']] : [];
  if (name === 'shiftOut' && arg === 2 || name === 'shiftIn' && arg === 2) return ORDER;
  if (name === 'tone') return arg === 1 ? NOTES : arg === 2 ? WAIT.slice(0, 4) : [];
  if (name === 'delay' && !arg) return WAIT;
  if (name === 'begin' && /^Serial\d?$|^(bt|bluetooth|mySerial)/i.test(of ?? '') && !arg) return wiring.esp ? [BAUD[1], BAUD[0], ...BAUD.slice(2)] : BAUD;
  if (name === 'begin' && arg === 0 && /SSD1306/.test(text) && !/^(Serial|Wire|SPI|WiFi)/.test(of ?? '')) return [['SSD1306_SWITCHCAPVCC', 'l’écran fait sa tension tout seul']];
  if (name === 'begin' && arg === 1 && /SSD1306/.test(text) && !/^(Serial|Wire|SPI|WiFi)/.test(of ?? '')) return [['0x3C', 'l’adresse la plus courante'], ['0x3D', 'si 0x3C ne marche pas']];
  if (type === 'LiquidCrystal_I2C' || name === 'LiquidCrystal_I2C') return arg === 0 ? [['0x27', 'l’adresse la plus courante'], ['0x3F', 'si 0x27 ne marche pas']] : arg === 1 ? [['16', 'colonnes'], ['20', 'colonnes']] : arg === 2 ? [['2', 'lignes'], ['4', 'lignes']] : [];
  if (type === 'DHT' && arg === 1) return [['DHT11', 'le bleu'], ['DHT22', 'le blanc, plus précis']];
  if (type === 'Adafruit_NeoPixel' && arg === 2) return [['NEO_GRB + NEO_KHZ800', 'presque tous les rubans'], ['NEO_RGB + NEO_KHZ800', 'si rouge et vert sont inversés']];
  if (/^(setTextColor|fillScreen)$/.test(name) || (/^(fill|draw)\w+$/.test(name) && arg >= 3)) return colours(text);
  if (name === 'setTextSize') return [['1', '8 points de haut'], ['2', '16 points'], ['3', '24 points'], ['4', '32 points']];
  if (name === 'setRotation') return [['0', 'debout'], ['1', 'couché'], ['2', 'debout, à l’envers'], ['3', 'couché, à l’envers']];
  if (name === 'mode' && of === 'WiFi') return [['WIFI_STA', 'se connecte à ta box'], ['WIFI_AP', 'fait son propre Wi-Fi'], ['WIFI_AP_STA', 'les deux']];
  if (name === 'analogReadResolution') return [['12', '0 à 4095'], ['10', '0 à 1023, comme l’Uno']];
  if (name === 'write' && /\bServo\w*\s/.test(text) && of && new RegExp(`Servo\\s+[^;]*\\b${of}\\b`).test(text)) return [['0', 'à gauche'], ['90', 'au milieu'], ['180', 'à droite']];
  if (name === 'setBrightness') return /TM1637/.test(text) ? [['7', 'fort'], ['3', 'moyen'], ['0', 'faible']] : [['50', 'doux'], ['255', 'à fond']];
  if (name === 'randomSeed') return [['analogRead(A0)', 'différent à chaque démarrage']];
  if (/^(print|println)$/.test(name) && arg === 1) return [['1', 'un chiffre après la virgule'], ['2', 'deux chiffres'], ['HEX', 'en hexadécimal'], ['BIN', 'en binaire']];
  return [];
}
/** After « digitalRead(…) == »: HIGH or LOW, with what it means for this pin. */
export function compared(text: string, before: string): Val[] {
  const m = /digitalRead\s*\(\s*(\w+)\s*\)\s*(?:==|!=)\s*\w*$/.exec(before);
  if (!m) return [];
  const up = new RegExp(`pinMode\\s*\\(\\s*${m[1]}\\s*,\\s*INPUT_PULLUP`).test(text);
  return up ? [['LOW', 'appuyé (INPUT_PULLUP)'], ['HIGH', 'relâché']] : [['HIGH', 'il y a du courant'], ['LOW', 'il n’y en a pas']];
}

/* ---------- the #include of each object ---------- */
/** name: [file, file on ESP32, what it is] */
export const HEADERS: Record<string, [string, string, string]> = {
  Servo: ['Servo.h', 'ESP32Servo.h', 'Servomoteur'], Wire: ['Wire.h', 'Wire.h', 'Liaison I2C'], SPI: ['SPI.h', 'SPI.h', 'Liaison SPI'], EEPROM: ['EEPROM.h', 'EEPROM.h', 'Mémoire qui reste sans courant'], SoftwareSerial: ['SoftwareSerial.h', '', 'Une liaison série de plus'],
  LiquidCrystal_I2C: ['LiquidCrystal_I2C.h', 'LiquidCrystal_I2C.h', 'Écran 16x2 ou 20x4 sur 2 fils'], LiquidCrystal: ['LiquidCrystal.h', 'LiquidCrystal.h', 'Écran 16x2 sur 6 fils'], Adafruit_SSD1306: ['Adafruit_SSD1306.h', 'Adafruit_SSD1306.h', 'Écran OLED 128x64'], Adafruit_ST7789: ['Adafruit_ST7789.h', 'Adafruit_ST7789.h', 'Écran couleur ST7789'], Adafruit_ST7735: ['Adafruit_ST7735.h', 'Adafruit_ST7735.h', 'Écran couleur ST7735'],
  Adafruit_NeoPixel: ['Adafruit_NeoPixel.h', 'Adafruit_NeoPixel.h', 'Ruban de LED'], DHT: ['DHT.h', 'DHT.h', 'Température et humidité'], TM1637Display: ['TM1637Display.h', 'TM1637Display.h', 'Afficheur 4 chiffres'], OneWire: ['OneWire.h', 'OneWire.h', 'Liaison des DS18B20'], DallasTemperature: ['DallasTemperature.h', 'DallasTemperature.h', 'Température DS18B20'], Stepper: ['Stepper.h', 'Stepper.h', 'Moteur pas à pas'], Keypad: ['Keypad.h', 'Keypad.h', 'Clavier à touches'], NewPing: ['NewPing.h', 'NewPing.h', 'Distance par ultrasons'], RTC_DS3231: ['RTClib.h', 'RTClib.h', 'Horloge'], IRrecv: ['IRremote.hpp', 'IRremote.hpp', 'Télécommande infrarouge'], MFRC522: ['MFRC522.h', 'MFRC522.h', 'Badges RFID'], SD: ['SD.h', 'SD.h', 'Carte mémoire'],
  WiFi: ['', 'WiFi.h', 'Wi-Fi'], WebServer: ['', 'WebServer.h', 'Page web sur la carte'], HTTPClient: ['', 'HTTPClient.h', 'Lire une page d’Internet'], Preferences: ['', 'Preferences.h', 'Mémoire qui reste sans courant'], BluetoothSerial: ['', 'BluetoothSerial.h', 'Bluetooth'],
};
export const headerOf = (name: string) => { const h = HEADERS[name]; return h ? h[wiring.esp ? 1 : 0] : ''; };
export const hasInclude = (text: string, h: string) => new RegExp(`^\\s*#\\s*include\\s*[<"]${h.replace('.', '\\.')}[>"]`, 'm').test(text);
/** Where a new #include goes: after the last one, or at the top under the first comments. */
export function includePlace(text: string): number {
  let at = -1;
  for (const m of text.matchAll(/^[ \t]*#[ \t]*include.*(?:\n|$)/gm)) at = m.index! + m[0].length;
  if (at >= 0) return at;
  return /^(?:\s*(?:\/\/.*\n|\/\*[\s\S]*?\*\/[ \t]*\n))*/.exec(text)![0].length;
}
/** The change that adds it, or nothing if it is there. */
export function addInclude(text: string, h: string): { from: number; insert: string } | null {
  if (!h || hasInclude(text, h)) return null;
  const from = includePlace(text), before = text.slice(0, from), first = !/#\s*include/.test(before);
  return { from, insert: `${before && !before.endsWith('\n') ? '\n' : ''}#include <${h}>\n${first && !/^\s*\n/.test(text.slice(from)) ? '\n' : ''}` };
}
