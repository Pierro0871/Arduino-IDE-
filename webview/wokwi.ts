import { CPart, Circuit, PartType, UNO, partLabel } from './circuit';
import { board } from './boards';

interface Twin {
  type: string;
  pins?: Record<string, string>; // our pin name → theirs, when it is not the same
  attrs?: (p: CPart) => Record<string, string>;
  instead?: string; // the part does not exist in Wokwi: what replaces it
}
const hex = (n: number) => '0x' + n.toString(16);
const knob: Twin = { type: 'wokwi-potentiometer', pins: { AOUT: 'SIG' }, attrs: (p) => ({ value: String(Math.round((p.sensor ?? 50) * 10.23)) }), instead: 'un potentiomètre' };
/** Soil and rain: the voltage goes down when it is wetter. */
const knobDown: Twin = { ...knob, attrs: (p) => ({ value: String(Math.round((100 - (p.sensor ?? 50)) * 10.23)) }) };
const TWINS: Partial<Record<PartType, Twin>> = {
  led: { type: 'wokwi-led' },
  resistor: { type: 'wokwi-resistor', attrs: (p) => ({ value: String(p.value ?? 220) }) },
  button: { type: 'wokwi-pushbutton' },
  buzzer: { type: 'wokwi-buzzer', attrs: () => ({ volume: '0.1' }) },
  pot: { type: 'wokwi-potentiometer' },
  servo: { type: 'wokwi-servo' },
  ultrasonic: { type: 'wokwi-hc-sr04', attrs: (p) => ({ distance: String(p.sensor ?? 100) }) },
  lcd: { type: 'wokwi-lcd1602', attrs: (p): Record<string, string> => (p.lcdBus === 'parallele' ? { pins: 'full' } : { pins: 'i2c', i2cAddress: hex(p.i2cAddr ?? 0x27) }) },
  oled: { type: 'board-ssd1306', attrs: (p) => ({ i2cAddress: hex(p.i2cAddr ?? 0x3c) }) },
  rgb: { type: 'wokwi-rgb-led', attrs: () => ({ common: 'cathode' }) },
  light: { type: 'wokwi-photoresistor-sensor' },
  temp: { type: 'wokwi-ntc-temperature-sensor', attrs: (p) => ({ temperature: String(p.sensor ?? 22) }) },
  stepper: { type: 'wokwi-stepper-motor', pins: { IN1: 'A+', IN2: 'B+', IN3: 'A-', IN4: 'B-', VCC: '', GND: '' }, attrs: () => ({ display: 'angle', gearRatio: '1024:100' }) },
  strip: { type: 'wokwi-led-strip', pins: { '5V': 'VDD', GND: 'VSS' }, attrs: (p) => ({ pixels: String(p.count ?? 8) }) },
  keypad: { type: 'wokwi-membrane-keypad' },
  joystick: { type: 'wokwi-analog-joystick' },
  pir: { type: 'wokwi-pir-motion-sensor' },
  dht: { type: 'wokwi-dht22', attrs: (p) => ({ temperature: String(p.sensor ?? 22), humidity: String(p.sensor2 ?? 50) }) },
  rtc: { type: 'wokwi-ds1307' },
  relay: { type: 'wokwi-relay-module' },
  tm1637: { type: 'wokwi-tm1637-7segment' },
  encoder: { type: 'wokwi-ky-040' },
  gas: { type: 'wokwi-gas-sensor' },
  tft: { type: 'wokwi-ili9341' },
  ir: { type: 'wokwi-ir-receiver' },
  sd: { type: 'wokwi-microsd-card' },
  mpu: { type: 'wokwi-mpu6050' },
  rfid: { type: 'board-mfrc522' },
  hx711: { type: 'wokwi-hx711', attrs: () => ({ type: '5kg' }) },
  seg7: { type: 'wokwi-7segment', attrs: (p): Record<string, string> => ({ common: p.anode ? 'anode' : 'cathode' }) },
  seg4: { type: 'wokwi-7segment', attrs: (p): Record<string, string> => ({ common: p.anode ? 'anode' : 'cathode', digits: '4' }) },
  slide: { type: 'wokwi-slide-potentiometer', pins: { AOUT: 'SIG' }, attrs: (p) => ({ value: String(Math.round((p.sensor ?? 50) * 10.23)) }) },
  sound: knob, flame: knob, soil: knobDown, rain: knobDown,
};

/** Wires that go through a breadboard are replaced by direct ones: same contacts, no breadboard to draw. */
function withoutBreadboard(c: Circuit): { a: string; b: string; color: string }[] {
  const boards = new Set(c.parts.filter((p) => p.type === 'breadboard').map((p) => p.id));
  if (!boards.size) return c.wires;
  const node = (ref: string) => {
    const i = ref.indexOf(':'), id = ref.slice(0, i);
    if (!boards.has(id)) return ref;
    const m = /^([a-z]+)(\d+)$/.exec(ref.slice(i + 1))!;
    return `${id}:${m[1].length === 2 ? m[1] : (m[1] <= 'e' ? 'L' : 'H') + m[2]}`; // the strip the hole is in
  };
  const onBoard = (n: string) => boards.has(n.slice(0, n.indexOf(':')));
  const direct: { a: string; b: string; color: string }[] = [];
  const next = new Map<string, { to: string; color: string }[]>();
  for (const w of [...c.wires, ...(c.links ?? []).map(([a, b]) => ({ a, b, color: '' }))]) {
    const a = node(w.a), b = node(w.b);
    if (!onBoard(a) && !onBoard(b)) direct.push({ a, b, color: w.color });
    else for (const [x, y] of [[a, b], [b, a]]) next.set(x, [...(next.get(x) ?? []), { to: y, color: w.color }]);
  }
  const seen = new Set<string>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const group: string[] = [], todo = [start];
    let color = '';
    seen.add(start);
    while (todo.length) {
      const n = todo.pop()!;
      if (!onBoard(n)) group.push(n);
      for (const e of next.get(n) ?? []) {
        color ||= e.color;
        if (!seen.has(e.to)) seen.add(e.to), todo.push(e.to);
      }
    }
    group.sort((x, y) => Number(y.startsWith(UNO + ':')) - Number(x.startsWith(UNO + ':'))); // the board first
    for (const g of group.slice(1)) direct.push({ a: group[0], b: g, color });
  }
  return direct;
}

/** What cannot go to Wokwi, in words. */
export function wokwiMissing(c: Circuit): { absent: string[]; replaced: string[] } {
  const real = c.parts.filter((p) => p.type !== 'display' && p.type !== 'breadboard');
  return {
    absent: real.filter((p) => !TWINS[p.type]).map((p) => partLabel(c, p)),
    replaced: real.filter((p) => TWINS[p.type]?.instead).map((p) => `${partLabel(c, p)} → ${TWINS[p.type]!.instead}`),
  };
}

/** Builds a Wokwi diagram.json with the same parts and wires as the circuit. */
export function toWokwiDiagram(c: Circuit) {
  const parts: any[] = [{ type: board.tag, id: UNO, top: 0, left: 0, attrs: {} }];
  const connections: any[] = [];
  const wire = (a: string, b: string, color = 'green') => connections.push([a, b, color, []]);
  // The display module becomes two 74HC595 and two 7-segment digits.
  const moduleMap = new Map<string, Record<string, string>>();
  for (const p of c.parts) {
    if (p.type === 'display') {
      const near = p.id + '_sr1', far = p.id + '_sr2', tens = p.id + '_d1', units = p.id + '_d2';
      parts.push(
        { type: 'wokwi-74hc595', id: near, top: p.y + 60, left: p.x, attrs: {} },
        { type: 'wokwi-74hc595', id: far, top: p.y + 60, left: p.x + 70, attrs: {} },
        { type: 'wokwi-7segment', id: tens, top: p.y, left: p.x + 10, attrs: { common: 'cathode' } },
        { type: 'wokwi-7segment', id: units, top: p.y, left: p.x + 60, attrs: { common: 'cathode' } },
      );
      moduleMap.set(p.id, { VCC: `${near}:VCC`, GND: `${near}:GND`, DATA: `${near}:DS`, CLK: `${near}:SHCP`, LATCH: `${near}:STCP` });
      wire(`${near}:SHCP`, `${far}:SHCP`, 'gray');
      wire(`${near}:STCP`, `${far}:STCP`, 'purple');
      wire(`${near}:Q7S`, `${far}:DS`, 'blue');
      for (const sr of [near, far]) {
        wire(`${sr}:VCC`, `${near}:VCC`, 'red');
        wire(`${sr}:MR`, `${near}:VCC`, 'red');
        wire(`${sr}:GND`, `${near}:GND`, 'black');
        wire(`${sr}:OE`, `${near}:GND`, 'black');
      }
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].forEach((s, i) => {
        wire(`${near}:Q${i}`, `${tens}:${s}`, 'orange');
        wire(`${far}:Q${i}`, `${units}:${s}`, 'orange');
      });
      wire(`${tens}:COM.1`, `${near}:GND`, 'black');
      wire(`${units}:COM.1`, `${near}:GND`, 'black');
      continue;
    }
    const twin = TWINS[p.type];
    if (!twin) continue;
    const attrs: Record<string, string> = { ...twin.attrs?.(p) };
    if (p.color) attrs.color = p.color;
    if (twin.pins) moduleMap.set(p.id, new Proxy(twin.pins, { get: (t, k: string) => { const n = t[k] ?? k; return n && `${p.id}:${n}`; } }));
    const type = p.type === 'lcd' && p.rows === 4 ? 'wokwi-lcd2004' : twin.type;
    parts.push({ type, id: p.id, top: Math.round(p.y), left: Math.round(p.x), ...(p.rot ? { rotate: p.rot } : {}), attrs });
  }
  const map = (ref: string) => {
    const i = ref.indexOf(':');
    const m = moduleMap.get(ref.slice(0, i));
    return m ? m[ref.slice(i + 1)] : ref;
  };
  const color = (hex: string) =>
    ({ '#2b2b2b': 'black', '#d9342b': 'red', '#2e9e4f': 'green', '#1e6fd9': 'blue', '#e07b00': 'orange', '#c9a400': 'gold', '#8e44ad': 'purple', '#16a2b8': 'cyan', '#d63384': 'magenta' })[hex] ?? 'green';
  const known = new Set(parts.map((p) => p.id).concat([...moduleMap.keys()]));
  for (const w of withoutBreadboard(c)) {
    if ([w.a, w.b].every((r) => known.has(r.slice(0, r.indexOf(':')))) && map(w.a) && map(w.b)) wire(map(w.a), map(w.b), color(w.color));
  }
  return { version: 1, author: 'Arduino IDE ++', editor: 'wokwi', parts, connections, dependencies: {} };
}
