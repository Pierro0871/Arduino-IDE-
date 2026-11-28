import { Circuit, UNO } from './circuit';
import { board } from './boards';

const TYPES: Record<string, string> = {
  led: 'wokwi-led', resistor: 'wokwi-resistor', button: 'wokwi-pushbutton', buzzer: 'wokwi-buzzer', pot: 'wokwi-potentiometer',
};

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
    if (!TYPES[p.type]) continue; // shortcut: breadboard, screens, sensors… are not exported to Wokwi yet
    const attrs: Record<string, string> = {};
    if (p.color) attrs.color = p.color;
    if (p.type === 'resistor') attrs.value = String(p.value ?? 220);
    if (p.type === 'buzzer') attrs.volume = '0.1';
    parts.push({ type: TYPES[p.type], id: p.id, top: p.y, left: p.x, ...(p.rot ? { rotate: p.rot } : {}), attrs });
  }
  const map = (ref: string) => {
    const i = ref.indexOf(':');
    const m = moduleMap.get(ref.slice(0, i));
    return m ? m[ref.slice(i + 1)] : ref;
  };
  const color = (hex: string) =>
    ({ '#2b2b2b': 'black', '#d9342b': 'red', '#2e9e4f': 'green', '#1e6fd9': 'blue', '#e07b00': 'orange', '#c9a400': 'gold', '#8e44ad': 'purple', '#16a2b8': 'cyan', '#d63384': 'magenta' })[hex] ?? 'green';
  const known = new Set(parts.map((p) => p.id).concat([...moduleMap.keys()]));
  for (const w of c.wires) {
    if ([w.a, w.b].every((r) => known.has(r.slice(0, r.indexOf(':'))))) wire(map(w.a), map(w.b), color(w.color));
  }
  return { version: 1, author: 'Blocs Arduino', editor: 'wokwi', parts, connections, dependencies: {} };
}
