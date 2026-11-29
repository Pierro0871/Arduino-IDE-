/* « Modèles » : small ready-made programmes, built with the parts of the circuit, to drag into « répéter indéfiniment ». */
import type { Circuit, PartType } from './circuit';

const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const delay = (ms: number, next?: any) => ({ type: 'arduino_delay', inputs: { MS: num(ms) }, ...(next ? { next: { block: next } } : {}) });
const chain = (...blocks: any[]) => {
  for (let i = blocks.length - 1; i > 0; i--) blocks[i - 1].next = { block: blocks[i] };
  return blocks[0];
};
const cmp = (op: string, a: any, b: number) => ({ block: { type: 'logic_compare', fields: { OP: op }, inputs: { A: { block: a }, B: num(b) } } });
const map = (v: any, a: number, b: number, c: number, d: number) => ({ block: { type: 'math_map', inputs: { VALUE: { block: v }, FROM_LOW: num(a), FROM_HIGH: num(b), TO_LOW: num(c), TO_HIGH: num(d) } } });

type Parts = Partial<Record<PartType | 'screen', string>>;
interface Recipe { title: string; needs: (PartType | 'screen')[]; make: (p: Parts) => any }

const RECIPES: Recipe[] = [
  { title: 'La LED clignote', needs: ['led'], make: (p) => chain({ type: 'comp_led', fields: { PART: p.led, STATE: 'HIGH' } }, delay(500), { type: 'comp_led', fields: { PART: p.led, STATE: 'LOW' } }, delay(500)) },
  { title: 'Quand j’appuie, la LED s’allume', needs: ['button', 'led'], make: (p) => ({ type: 'controls_if', extraState: { hasElse: true }, inputs: { IF0: { block: { type: 'comp_button', fields: { PART: p.button } } }, DO0: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'HIGH' } } }, ELSE: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'LOW' } } } } }) },
  { title: 'Un appui allume, un autre éteint', needs: ['button', 'led'], make: (p) => ({ type: 'controls_if', inputs: { IF0: { block: { type: 'comp_button', fields: { PART: p.button } } }, DO0: { block: chain({ type: 'variables_set', fields: { VAR: { name: 'allume' } }, inputs: { VALUE: { block: { type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: num(1), B: { block: { type: 'variables_get', fields: { VAR: { name: 'allume' } } } } } } } } }, { type: 'controls_if', extraState: { hasElse: true }, inputs: { IF0: cmp('EQ', { type: 'variables_get', fields: { VAR: { name: 'allume' } } }, 1), DO0: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'HIGH' } } }, ELSE: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'LOW' } } } } }, delay(300)) } } }) },
  { title: 'Bip quand j’appuie', needs: ['button', 'buzzer'], make: (p) => ({ type: 'controls_if', inputs: { IF0: { block: { type: 'comp_button', fields: { PART: p.button } } }, DO0: { block: { type: 'comp_tone', fields: { PART: p.buzzer }, inputs: { FREQ: num(880), DURATION: num(150) } } } } }) },
  { title: 'Le potentiomètre règle la LED', needs: ['pot', 'led'], make: (p) => ({ type: 'comp_led_pwm', fields: { PART: p.led }, inputs: { VALUE: map({ type: 'comp_pot', fields: { PART: p.pot } }, 0, 1023, 0, 100) } }) },
  { title: 'Le servo suit le potentiomètre', needs: ['pot', 'servo'], make: (p) => chain({ type: 'comp_servo', fields: { PART: p.servo }, inputs: { ANGLE: map({ type: 'comp_pot', fields: { PART: p.pot } }, 0, 1023, 0, 180) } }, delay(20)) },
  { title: 'Veilleuse : la LED s’allume dans le noir', needs: ['light', 'led'], make: (p) => ({ type: 'controls_if', extraState: { hasElse: true }, inputs: { IF0: cmp('LT', { type: 'comp_light', fields: { PART: p.light } }, 30), DO0: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'HIGH' } } }, ELSE: { block: { type: 'comp_led', fields: { PART: p.led, STATE: 'LOW' } } } } }) },
  { title: 'Alarme : ça sonne si on s’approche', needs: ['ultrasonic', 'buzzer'], make: (p) => chain({ type: 'controls_if', inputs: { IF0: cmp('LT', { type: 'comp_distance', fields: { PART: p.ultrasonic } }, 20), DO0: { block: { type: 'comp_tone', fields: { PART: p.buzzer }, inputs: { FREQ: num(1200), DURATION: num(200) } } } } }, delay(100)) },
  { title: 'Alarme si trop chaud', needs: ['temp', 'buzzer'], make: (p) => chain({ type: 'controls_if', inputs: { IF0: cmp('GT', { type: 'comp_temp', fields: { PART: p.temp } }, 30), DO0: { block: { type: 'comp_tone', fields: { PART: p.buzzer }, inputs: { FREQ: num(660), DURATION: num(300) } } } } }, delay(500)) },
  { title: 'Afficher la température', needs: ['temp', 'screen'], make: (p) => chain({ type: 'comp_scr_value', fields: { PART: p.screen }, inputs: { LABEL: txt('Temp'), VALUE: { block: { type: 'comp_temp', fields: { PART: p.temp } } }, UNIT: txt('°C'), ROW: num(1) } }, delay(500)) },
  { title: 'Afficher la distance', needs: ['ultrasonic', 'screen'], make: (p) => chain({ type: 'comp_scr_value', fields: { PART: p.screen }, inputs: { LABEL: txt('Distance'), VALUE: { block: { type: 'comp_distance', fields: { PART: p.ultrasonic } } }, UNIT: txt('cm'), ROW: num(1) } }, delay(300)) },
  { title: 'Courbe de la lumière', needs: ['light', 'screen'], make: (p) => chain({ type: 'comp_scr_chart', fields: { PART: p.screen, STYLE: '0' }, inputs: { VALUE: { block: { type: 'comp_light', fields: { PART: p.light } } }, MIN: num(0), MAX: num(100), TITLE: txt('Lumière'), UNIT: txt('%') } }, delay(200)) },
  { title: 'Cadran du potentiomètre', needs: ['pot', 'screen'], make: (p) => chain({ type: 'comp_scr_chart', fields: { PART: p.screen, STYLE: '2' }, inputs: { VALUE: { block: { type: 'comp_pot', fields: { PART: p.pot } } }, MIN: num(0), MAX: num(1023), TITLE: txt('Réglage'), UNIT: txt('') } }, delay(100)) },
  { title: 'Compter les appuis sur l’écran', needs: ['button', 'screen'], make: (p) => chain({ type: 'controls_if', inputs: { IF0: { block: { type: 'comp_button', fields: { PART: p.button } } }, DO0: { block: chain({ type: 'math_change', fields: { VAR: { name: 'appuis' } }, inputs: { DELTA: num(1) } }, delay(250)) } } }, { type: 'comp_scr_value', fields: { PART: p.screen }, inputs: { LABEL: txt('Appuis'), VALUE: { block: { type: 'variables_get', fields: { VAR: { name: 'appuis' } } } }, UNIT: txt(''), ROW: num(1) } }) },
];

const NAMES: Record<string, string> = { led: 'une LED', button: 'un bouton', buzzer: 'un buzzer', pot: 'un potentiomètre', servo: 'un servomoteur', light: 'un capteur de lumière', ultrasonic: 'un capteur ultrason', temp: 'un capteur de température', screen: 'un écran' };

/** The flyout of « Modèles »: the recipes the circuit can do, then what to add for the others. */
export function recipeItems(c: Circuit): any[] {
  const parts: Parts = {};
  for (const p of c.parts) {
    if (!(p.type in parts)) (parts as any)[p.type] = p.id;
    if (!parts.screen && ['lcd', 'oled', 'tft'].includes(p.type)) parts.screen = p.id;
  }
  const can = RECIPES.filter((r) => r.needs.every((n) => parts[n]));
  const items: any[] = [{ kind: 'label', text: can.length ? 'Glisse un modèle dans « répéter indéfiniment » :' : 'Ajoute des composants au montage pour avoir des modèles.' }];
  for (const r of can) items.push({ kind: 'label', text: '▸ ' + r.title }, { kind: 'block', ...r.make(parts) });
  const missing = new Set(RECIPES.filter((r) => !can.includes(r)).flatMap((r) => r.needs.filter((n) => !parts[n])));
  if (missing.size) items.push({ kind: 'label', text: `D’autres modèles avec ${[...missing].map((n) => NAMES[n] ?? n).join(', ')}.` });
  return items;
}
