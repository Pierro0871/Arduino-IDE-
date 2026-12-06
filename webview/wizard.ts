/* Project wizard: a whole project (parts wired + blocks) from a goal and two choices (screen, sound). */
import type { PartType } from './circuit';

const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const wait = (ms: number) => ({ type: 'arduino_delay', inputs: { MS: num(ms) } });
const chain = (...blocks: any[]) => {
  const list = blocks.filter(Boolean);
  for (let i = list.length - 1; i > 0; i--) {
    let tail = list[i - 1];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: list[i] };
  }
  return list[0];
};
const cmp = (op: string, a: any, b: number) => ({ block: { type: 'logic_compare', fields: { OP: op }, inputs: { A: { block: a }, B: num(b) } } });
const ifElse = (cond: any, yes: any, no?: any) => ({ type: 'controls_if', ...(no ? { extraState: { hasElse: true } } : {}), inputs: { IF0: cond, DO0: { block: yes }, ...(no ? { ELSE: { block: no } } : {}) } });

export interface WizOpts { screen: 'none' | 'lcd' | 'oled'; sound: boolean }
export type Ids = Record<string, string>; // role → part id
export interface WizProject {
  id: string; emoji: string; title: string; what: string;
  parts: (o: WizOpts) => [string, PartType][]; // role, type
  program: (p: Ids, o: WizOpts) => { setup?: any; loop: any };
}

/** Shows a measure on the screen, or sends it to the serial plotter when there is no screen. */
const show = (p: Ids, o: WizOpts, label: string, value: any, unit: string, row: number) =>
  o.screen === 'none'
    ? { type: 'serial_plot', fields: { N1: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'), N2: '', N3: '' }, inputs: { V1: { block: value } } }
    : { type: 'comp_scr_value', fields: { PART: p.screen }, inputs: { LABEL: txt(label), VALUE: { block: value }, UNIT: txt(unit), ROW: num(row) } };
const say = (p: Ids, o: WizOpts, text: string, row: number) =>
  o.screen === 'none' ? null : { type: 'comp_scr_align', fields: { PART: p.screen, ALIGN: '1' }, inputs: { TEXT: txt(text), ROW: num(row) } };
const beep = (p: Ids, o: WizOpts, f: number, ms: number) => (o.sound ? { type: 'comp_tone', fields: { PART: p.buzzer }, inputs: { FREQ: num(f), DURATION: num(ms) } } : null);
const screenPart = (o: WizOpts): [string, PartType][] => (o.screen === 'none' ? [] : [['screen', o.screen]]);
const soundPart = (o: WizOpts): [string, PartType][] => (o.sound ? [['buzzer', 'buzzer']] : []);
const led = (p: Ids, on: boolean) => ({ type: 'comp_led', fields: { PART: p.led, STATE: on ? 'HIGH' : 'LOW' } });

export const WIZ_PROJECTS: WizProject[] = [
  {
    id: 'meteo', emoji: '🌤', title: 'Station météo', what: 'Température et humidité, mises à jour toutes les 2 secondes.',
    parts: (o) => [['dht', 'dht'], ...screenPart(o)],
    program: (p, o) => ({ loop: chain(show(p, o, 'Temp', { type: 'comp_dht', fields: { PART: p.dht, WHAT: 'T' } }, '°C', 1), show(p, o, 'Humid', { type: 'comp_dht', fields: { PART: p.dht, WHAT: 'H' } }, '%', 2), wait(2000)) }),
  },
  {
    id: 'veilleuse', emoji: '🌙', title: 'Veilleuse automatique', what: 'La LED s’allume toute seule quand il fait noir.',
    parts: (o) => [['light', 'light'], ['led', 'led'], ...screenPart(o)],
    program: (p, o) => ({ loop: chain(ifElse(cmp('LT', { type: 'comp_light', fields: { PART: p.light } }, 30), led(p, true), led(p, false)), show(p, o, 'Lumière', { type: 'comp_light', fields: { PART: p.light } }, '%', 1), wait(200)) }),
  },
  {
    id: 'alarme', emoji: '🚨', title: 'Alarme de mouvement', what: 'Un mouvement allume la LED, fait sonner et affiche ALERTE.',
    parts: (o) => [['pir', 'pir'], ['led', 'led'], ...soundPart(o), ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(ifElse({ block: { type: 'comp_pir', fields: { PART: p.pir } } }, chain(led(p, true), say(p, o, 'ALERTE !', 1), beep(p, o, 1500, 300), wait(300)), chain(led(p, false), say(p, o, 'Surveillance...', 1))), wait(100)),
    }),
  },
  {
    id: 'ventilo', emoji: '🌀', title: 'Ventilateur automatique', what: 'Le relais allume le ventilateur au-dessus de 28 °C.',
    parts: (o) => [['temp', 'temp'], ['relay', 'relay'], ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(show(p, o, 'Temp', { type: 'comp_temp', fields: { PART: p.temp } }, '°C', 1), ifElse(cmp('GT', { type: 'comp_temp', fields: { PART: p.temp } }, 28), chain({ type: 'comp_relay', fields: { PART: p.relay, STATE: 'HIGH' } }, say(p, o, 'Ventilo : ON', 2)), chain({ type: 'comp_relay', fields: { PART: p.relay, STATE: 'LOW' } }, say(p, o, 'Ventilo : OFF', 2))), wait(500)),
    }),
  },
  {
    id: 'radar', emoji: '📡', title: 'Radar de recul', what: 'Bips de plus en plus rapides quand on s’approche ; la LED s’allume sous 10 cm.',
    parts: (o) => [['us', 'ultrasonic'], ['led', 'led'], ...soundPart(o), ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(show(p, o, 'Distance', { type: 'comp_distance', fields: { PART: p.us } }, 'cm', 1), ifElse(cmp('LT', { type: 'comp_distance', fields: { PART: p.us } }, 10), led(p, true), led(p, false)),
        ifElse(cmp('LT', { type: 'comp_distance', fields: { PART: p.us } }, 50), chain(beep(p, o, 1000, 60), { type: 'arduino_delay', inputs: { MS: { block: { type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: { block: { type: 'comp_distance', fields: { PART: p.us } } }, B: num(8) } } } } }), wait(200))),
    }),
  },
  {
    id: 'gaz', emoji: '🔥', title: 'Détecteur de gaz', what: 'Au-dessus de 40 % de gaz : LED, sirène et message.',
    parts: (o) => [['gas', 'gas'], ['led', 'led'], ...soundPart(o), ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(show(p, o, 'Gaz', { type: 'comp_gas', fields: { PART: p.gas } }, '%', 1), ifElse(cmp('GT', { type: 'comp_gas', fields: { PART: p.gas } }, 40), chain(led(p, true), say(p, o, 'DANGER', 2), beep(p, o, 2000, 200), wait(200), beep(p, o, 1200, 200)), chain(led(p, false), say(p, o, 'Air OK', 2))), wait(300)),
    }),
  },
  {
    id: 'arrosage', emoji: '🪴', title: 'Arrosage automatique', what: 'La pompe (relais) arrose 3 s quand la terre est sèche, puis attend.',
    parts: (o) => [['soil', 'soil'], ['relay', 'relay'], ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(show(p, o, 'Humid sol', { type: 'comp_soil', fields: { PART: p.soil } }, '%', 1),
        ifElse(cmp('LT', { type: 'comp_soil', fields: { PART: p.soil } }, 30), chain(say(p, o, 'Arrosage...', 2), { type: 'comp_relay', fields: { PART: p.relay, STATE: 'HIGH' } }, wait(3000), { type: 'comp_relay', fields: { PART: p.relay, STATE: 'LOW' } }, say(p, o, 'Fait', 2), wait(5000)), say(p, o, 'Terre OK', 2)), wait(1000)),
    }),
  },
  {
    id: 'horloge', emoji: '🕰', title: 'Horloge', what: 'L’heure de l’horloge DS1307, chaque seconde.',
    parts: (o) => [['rtc', 'rtc'], ...(o.screen === 'none' ? [] : screenPart(o))],
    program: (p, o) => ({ loop: chain(o.screen === 'none' ? { type: 'arduino_serial_print', inputs: { TEXT: { block: { type: 'comp_rtc_text', fields: { PART: p.rtc } } } } } : { type: 'comp_scr_align', fields: { PART: p.screen, ALIGN: '1' }, inputs: { TEXT: { block: { type: 'comp_rtc_text', fields: { PART: p.rtc } } }, ROW: num(1) } }, wait(1000)) }),
  },
  {
    id: 'sono', emoji: '🔊', title: 'Sonomètre', what: 'Le niveau de bruit en barres qui défilent ; la LED s’allume s’il y a trop de bruit.',
    parts: (o) => [['sound', 'sound'], ['led', 'led'], ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(o.screen === 'none' ? show(p, o, 'Bruit', { type: 'comp_sound', fields: { PART: p.sound } }, '%', 1) : { type: 'comp_scr_chart', fields: { PART: p.screen, STYLE: '1' }, inputs: { VALUE: { block: { type: 'comp_sound', fields: { PART: p.sound } } }, MIN: num(0), MAX: num(100), TITLE: txt('Bruit'), UNIT: txt('%') } },
        ifElse(cmp('GT', { type: 'comp_sound', fields: { PART: p.sound } }, 70), led(p, true), led(p, false)), wait(100)),
    }),
  },
  {
    id: 'compteur', emoji: '👆', title: 'Compteur de passages', what: 'Chaque appui compte un passage, avec un bip.',
    parts: (o) => [['button', 'button'], ...soundPart(o), ...screenPart(o)],
    program: (p, o) => ({
      loop: chain(ifElse({ block: { type: 'comp_button', fields: { PART: p.button } } }, chain({ type: 'math_change', fields: { VAR: { name: 'passages' } }, inputs: { DELTA: num(1) } }, beep(p, o, 880, 80), wait(300))),
        show(p, o, 'Passages', { type: 'variables_get', fields: { VAR: { name: 'passages' } } }, '', 1), wait(20)),
    }),
  },
];
