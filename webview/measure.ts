/* Reading the real board: « Étalonner les capteurs » and « Comparer carte et simulation ».
 * A small program is sent to the board; it writes one line per measure: « @id valeur » (and « @id# brut »). */
import * as Blockly from 'blockly/core';
import type { Circuit, CPart, PartType, SimMap } from './circuit';

export const CAL_TYPES: PartType[] = ['soil', 'light', 'pot', 'hx711'];
const VALUE_BLOCK: Partial<Record<PartType, [string, any?][]>> = {
  pot: [['comp_pot']], light: [['comp_light']], soil: [['comp_soil']], rain: [['comp_rain']], slide: [['comp_slide']], sound: [['comp_sound']], gas: [['comp_gas']], flame: [['comp_flame']],
  temp: [['comp_temp']], ultrasonic: [['comp_distance']], button: [['comp_button']], pir: [['comp_pir']], hx711: [['comp_hx711']],
  dht: [['comp_dht', { WHAT: 'T' }], ['comp_dht', { WHAT: 'H' }]],
};
export const UNIT: Partial<Record<PartType, string>> = { light: '%', soil: '%', rain: '%', sound: '%', gas: '%', flame: '%', temp: '°C', ultrasonic: 'cm', hx711: 'g', pot: '/ 1023', slide: '/ 1023' };
export const canMeasure = (p: CPart) => !!VALUE_BLOCK[p.type];
/** Address expected on the I2C bus. */
export function i2cOf(p: CPart): number | null {
  if (p.type === 'lcd') return p.lcdBus === 'parallele' ? null : p.i2cAddr ?? 0x27;
  if (p.type === 'oled') return p.i2cAddr ?? 0x3c;
  if (p.type === 'ht16k33') return p.i2cAddr ?? 0x70;
  if (p.type === 'pca9685') return p.i2cAddr ?? 0x40;
  if (p.type === 'rtc' || p.type === 'mpu') return 0x68;
  return null;
}

/** The measuring program, made with the same blocks as the user's program (same pins, same formulas). */
export function measureCode(c: Circuit, sim: SimMap, toCode: (w: Blockly.Workspace) => string): { code: string; ids: string[] } {
  const ids: string[] = [];
  const print = (text: any) => ({ type: 'arduino_serial_print', inputs: { TEXT: { block: text } } });
  const blocks: any[] = [];
  const raw: string[] = [];
  c.parts.forEach((p, i) => {
    const vals = VALUE_BLOCK[p.type];
    if (!vals) return;
    ids.push(p.id);
    vals.forEach(([type, fields], k) => blocks.push(print({ type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: { block: { type: 'text', fields: { TEXT: `@${i}${k ? '+' : ''} ` } } }, ADD1: { block: { type, fields: { PART: p.id, ...fields } } } } })));
    const ch = [...sim.pots, ...sim.lights].find((x) => x.id === p.id)?.channel;
    if (ch !== undefined) raw.push(`  Serial.print("@${i}# "); Serial.println(analogRead(A${ch}));`);
    if (p.type === 'hx711' && sim.mods.some((m) => m.id === p.id)) raw.push(`  Serial.print("@${i}# "); Serial.println(hxBrut());`);
  });
  for (let k = blocks.length - 1; k > 0; k--) blocks[k - 1].next = { block: blocks[k] };
  const hw = new Blockly.Workspace();
  let code: string;
  try {
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', inputs: blocks.length ? { LOOP: { block: blocks[0] } } : {} }] } }, hw);
    code = toCode(hw);
  } finally {
    hw.dispose();
  }
  const bus = c.parts.some((p) => i2cOf(p) !== null);
  if (bus) {
    if (!code.includes('#include <Wire.h>')) code = '#include <Wire.h>\n' + code;
    raw.push('  Serial.print("@i2c");', '  for (uint8_t a = 8; a < 120; a++) {', '    Wire.beginTransmission(a);', '    if (Wire.endTransmission() == 0) { Serial.print(" "); Serial.print(a); }', '  }', '  Serial.println();');
  }
  const setup = [code.includes('Serial.begin(') ? '' : '  Serial.begin(9600);\n', bus && !code.includes('Wire.begin();') ? '  Wire.begin();\n' : ''].join('');
  code = code.replace('void setup() {\n', 'void setup() {\n' + setup).replace('void loop() {\n', `void loop() {\n${raw.join('\n')}\n`);
  // a short rest at the end of each turn
  const at = code.indexOf('\n}', code.indexOf('void loop() {'));
  return { code: code.slice(0, at) + '\n  Serial.println("@fin");\n  delay(250);' + code.slice(at), ids };
}

/** What the board wrote, by part: the last values, the raw ones, and the I2C addresses found. */
export class Measures {
  values = new Map<string, number[]>();
  bus: number[] | null = null;
  lines: number[] | null = null; // state of SDA and SCL (screen repair)
  swapped: number[] = []; // addresses found with the two wires exchanged
  turns = 0;
  private rest = '';
  constructor(private c: Circuit) {}
  feed(text: string) {
    const lines = (this.rest + text).split(/\r?\n/);
    this.rest = lines.pop()!;
    for (const l of lines) {
      if (l.startsWith('@fin')) this.turns++;
      else if (l.startsWith('@i2c')) this.bus = l.slice(4).trim().split(/\s+/).filter(Boolean).map(Number);
      else if (l.startsWith('@fils')) (this.lines = l.slice(6).trim().split(' ').map(Number)), (this.swapped = []);
      else if (l.startsWith('@inverse')) this.swapped = l.slice(8).trim().split(/\s+/).filter(Boolean).map(Number);
      else {
        const m = /^@(\d+)([#+]?) (\S+)/.exec(l);
        const p = m && this.c.parts[Number(m[1])];
        if (!p) continue;
        const v = m![3] === 'nan' ? NaN : Number(m![3].replace(',', '.'));
        const k = p.id + m![2];
        const list = this.values.get(k) ?? [];
        list.push(v);
        if (list.length > 24) list.shift();
        this.values.set(k, list);
      }
    }
  }
  last = (k: string) => this.values.get(k)?.at(-1);
  /** The middle of the last values: one wrong measure does not count. */
  steady(k: string, n = 7): number | undefined {
    const l = (this.values.get(k) ?? []).slice(-n).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
    return l.length ? l[l.length >> 1] : undefined;
  }
  spread(k: string): number {
    const l = (this.values.get(k) ?? []).slice(-12);
    return l.length < 6 ? 0 : Math.max(...l) - Math.min(...l);
  }
}

export interface Verdict { level: 'ok' | 'warn' | 'wait'; text: string; addr?: number }
/** What the measures say about the wiring of a part. */
export function verdict(p: CPart, m: Measures, sim: number | null): Verdict {
  const addr = i2cOf(p);
  if (addr !== null && !canMeasure(p)) {
    if (!m.bus) return { level: 'wait', text: '' };
    if (m.bus.includes(addr)) return { level: 'ok', text: 'répond' };
    const other = m.bus.find((a) => (p.type === 'lcd' ? (a >= 0x20 && a <= 0x27) || (a >= 0x38 && a <= 0x3f && a !== 0x3c && a !== 0x3d) : p.type === 'oled' && (a === 0x3c || a === 0x3d)));
    const hex = (n: number) => '0x' + n.toString(16).toUpperCase();
    return other !== undefined
      ? { level: 'warn', addr: other, text: `ne répond pas à l’adresse ${hex(addr)}, mais un module répond à ${hex(other)}` }
      : { level: 'warn', text: `ne répond pas : vérifie SDA, SCL (peut-être inversés), 5V et GND` };
  }
  const v = m.last(p.id), raw = m.steady(p.id + '#'), n = m.values.get(p.id)?.length ?? 0;
  if (v === undefined || n < 4) return { level: 'wait', text: '' };
  const seen = m.values.get(p.id)!;
  if (p.type === 'dht') return Number.isNaN(v) || (v === 0 && !m.last(p.id + '+')) ? { level: 'warn', text: 'ne répond pas : vérifie le fil DATA, le 5V et la résistance de 10 kΩ' } : cmp();
  if (p.type === 'button' || p.type === 'pir') {
    if (seen.some((x) => x !== seen[0])) return { level: 'ok', text: 'change bien' };
    if (p.type === 'button' && v) return { level: 'warn', text: 'toujours appuyé : si tu ne le touches pas, il est tourné d’un quart de tour (prends deux pattes en diagonale) ou sa broche touche GND' };
    return { level: 'wait', text: p.type === 'button' ? 'appuie dessus pour vérifier' : 'bouge devant pour vérifier' };
  }
  if (p.type === 'ultrasonic') return v >= 399 || v <= 0 ? { level: 'warn', text: 'aucun écho : TRIG et ECHO inversés, 5V absent, ou rien devant à moins de 4 m' } : cmp();
  if (p.type === 'temp') return v < -20 || v > 80 ? { level: 'warn', text: 'température impossible : fil du signal débranché ou capteur à l’envers' } : cmp();
  if (p.type === 'hx711') return raw === 0 || raw === -1 ? { level: 'warn', text: 'ne répond pas : vérifie DT, SCK et le 5V' } : cmp();
  if (raw !== undefined) {
    if (m.spread(p.id + '#') > 120) return { level: 'warn', text: 'la valeur saute sans arrêt : si tu ne touches à rien, le fil du signal ou GND est débranché' };
    if (raw >= 1021) return { level: 'warn', text: 'bloqué au maximum (5 V) : GND débranché, ou signal sur le 5V — sauf si le capteur est vraiment au bout' };
    if (raw <= 2) return { level: 'warn', text: 'bloqué à zéro : 5V débranché, ou signal sur GND — sauf si le capteur est vraiment au bout' };
  }
  return cmp();
  function cmp(): Verdict {
    if (sim === null) return { level: 'ok', text: 'mesure normale' };
    const range = p.type === 'pot' || p.type === 'slide' ? 1023 : p.type === 'ultrasonic' ? 200 : p.type === 'hx711' ? 1000 : p.type === 'temp' || p.type === 'dht' ? 40 : 100;
    return Math.abs(v! - sim) <= range * 0.12 ? { level: 'ok', text: 'comme dans la simulation' } : { level: 'ok', text: 'mesure normale, réglage différent dans la simulation' };
  }
}
