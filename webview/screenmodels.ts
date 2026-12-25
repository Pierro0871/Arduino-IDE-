/* Complete screens ready to use: weather, timer, thermostat, score, settings. Each one adapts to the screen it goes to. */
import type * as Blockly from 'blockly/core';
import type { CPart, PartType } from './circuit';
import { screenGrid, screenKind } from './livescreen';
import { cellsOf } from './segments';
import { segSvg } from './segedit';

type Json = any;
export interface ModelHost {
  part: CPart;
  ws: Blockly.Workspace;
  esp: boolean;
  need: (type: PartType, n: number, names: string[]) => string[]; // ids of the parts, added when they are missing
  variable: (name: string) => string; // its id
}
export interface ScreenModel {
  id: string; title: string; info: string; uses: string;
  lines: (rows: number) => string[]; // what the screen shows
  seg: string; // and a 4-digit display
  make: (h: ModelHost) => { setup?: Json[]; loop?: Json[]; hats?: Json[] };
}

const b = (type: string, fields: Json = {}, inputs: Record<string, Json> = {}): Json => ({ type, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, 'block' in v || 'shadow' in v ? v : { block: v }])) });
const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const str = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const colour = (c: string) => ({ shadow: { type: 'tft_color', fields: { COLOR: c } } });
const op = (o: string, A: Json, B: Json) => b('math_arithmetic', { OP: o }, { A, B });
const cmp = (o: string, A: Json, B: Json) => b('logic_compare', { OP: o }, { A, B });
const either = (IF: Json, a: string, c: string) => b('logic_ternary', {}, { IF, THEN: str(a), ELSE: str(c) });
const join = (...parts: Json[]) => ({ ...b('text_join', {}, Object.fromEntries(parts.map((p, i) => ['ADD' + i, p]))), extraState: { itemCount: parts.length } });
export const chain = (blocks: Json[]): Json => {
  for (let i = blocks.length - 1; i > 0; i--) blocks[i - 1].next = { block: blocks[i] };
  return blocks[0];
};
const when = (IF0: Json, ...DO0: Json[]) => b('controls_if', {}, { IF0, DO0: chain(DO0) });

/** The blocks of a screen or of a 7-segment display, by meaning. */
function on(h: ModelHost) {
  const p = h.part, kind = screenKind(p), PART = p.id;
  const g = kind ? screenGrid(p) : { rows: 0, cols: 4, k: 1 }, K = g.k;
  // the lines are spread on the tall screens: 1-2, 1…4, 1-3-5-7, 2-5-8-11
  const row = (n: number) => (g.rows > 8 ? 2 + (n - 1) * 3 : g.rows > 4 ? 1 + (n - 1) * 2 : n);
  return {
    kind, rows: g.rows, tall: g.rows >= 4, row,
    write: (n: number, text: Json, align = '1') => b('comp_scr_align', { PART, ALIGN: align }, { TEXT: text, ROW: num(row(n)) }),
    value: (n: number, name: string, v: Json, unit = '') => b('comp_scr_value', { PART }, { LABEL: str(name), VALUE: v, UNIT: str(unit), ROW: num(row(n)) }),
    number: (v: Json, unit = '') => b('comp_seg_number', { SEG: PART, PART, DEC: '0', PAD: '0', UNIT: unit, BIG: '0' }, { NUM: v }),
    graph: (v: Json, lo: number, hi: number) =>
      kind === 'oled' ? b('comp_oled_graph', { PART }, { VALUE: v, MIN: num(lo), MAX: num(hi), X: num(0), Y: num(42), W: num(128), H: num(22) })
        : b('comp_tft_graph', { PART }, { VALUE: v, MIN: num(lo), MAX: num(hi), X: num(5 * K), Y: num(90 * K), W: num(110 * K), H: num(60 * K), COLOR: colour('0x07FF') }),
    big: (text: Json) => (kind === 'tft' ? b('comp_tft_text', { PART }, { TEXT: text, X: num(15 * K), Y: num(55 * K), SIZE: num(3 * K), COLOR: colour('0xFFE0'), BG: colour('0x0000') })
      : kind === 'oled' && g.rows > 4 ? b('comp_oled_print', { PART, SIZE: '2' }, { TEXT: text, ROW: num(2), COL: num(3) })
        : b('comp_scr_align', { PART, ALIGN: '1' }, { TEXT: text, ROW: num(2) })),
  };
}
const wait = (ms: number) => b('arduino_delay', {}, { MS: num(ms) });
const press = (PART: string, ...DO: Json[]) => b('event_button', { PART }, { DO: chain(DO) });

export const SCREEN_MODELS: ScreenModel[] = [
  {
    id: 'meteo', title: '🌤 Station météo', info: 'Température et humidité, avec une courbe ou le minimum et le maximum si l’écran a la place. Sur ESP32 : la météo d’Internet.', uses: 'un capteur DHT22 (ESP32 : le Wi-Fi)',
    lines: (r) => (r < 4 ? ['Temp : 22,4 °C', 'Humidité : 50 %'] : ['Météo', 'Temp : 22,4 °C', 'Humidité : 50 %', r > 4 ? '▁▂▃▃▄▅▆▆▇▆▅▄▃▂' : 'Min 18  Max 25']), seg: '22°C',
    make: (h) => {
      const s = on(h), dht = h.esp ? '' : h.need('dht', 1, ['Capteur météo'])[0];
      const temp = () => (h.esp ? b('net_weather', { WHAT: '0', CITY: 'Paris' }) : b('comp_dht', { PART: dht, WHAT: 'T' }));
      const hum = () => (h.esp ? b('net_weather', { WHAT: '1', CITY: 'Paris' }) : b('comp_dht', { PART: dht, WHAT: 'H' }));
      const setup = h.esp ? [b('wifi_connect', { SSID: 'MaBox', PASS: 'motdepasse' })] : [];
      if (!s.kind) return { setup, loop: [s.number(temp(), '°C'), wait(3000), s.number(hum(), 'h'), wait(3000)] };
      if (!s.tall) return { setup, loop: [s.value(1, 'Temp', temp(), '°C'), s.value(2, 'Humidité', hum(), '%'), wait(500)] };
      const top = [s.write(1, str('Météo')), s.value(2, 'Temp', temp(), '°C'), s.value(3, 'Humidité', hum(), '%')];
      if (s.rows > 4) return { setup, loop: [...top, s.graph(temp(), 0, 40), wait(1000)] };
      const T = { id: h.variable('temp') }, MI = { id: h.variable('mini') }, MA = { id: h.variable('maxi') }, get = (v: Json) => b('variables_get', { VAR: v }), set = (v: Json, x: Json) => b('variables_set', { VAR: v }, { VALUE: x });
      return {
        setup: [...setup, set(MI, num(99)), set(MA, num(-99))],
        loop: [set(T, temp()), when(cmp('LT', get(T), get(MI)), set(MI, get(T))), when(cmp('GT', get(T), get(MA)), set(MA, get(T))),
          s.write(1, str('Météo')), s.value(2, 'Temp', get(T), '°C'), s.value(3, 'Humidité', hum(), '%'),
          s.write(4, join(str('Min '), b('math_round', { OP: 'ROUND' }, { NUM: get(MI) }), str('  Max '), b('math_round', { OP: 'ROUND' }, { NUM: get(MA) })), '0'), wait(1000)],
      };
    },
  },
  {
    id: 'minuteur', title: '⏲ Minuteur', info: 'Un bouton ajoute une minute, l’autre lance ou met en pause. À la fin, ça sonne.', uses: '2 boutons et un buzzer',
    lines: (r) => (r < 4 ? ['Minuteur', '01:30'] : ['Minuteur', '01:30', '', 'en marche']), seg: '01:30',
    make: (h) => {
      const s = on(h), [plus, go] = h.need('button', 2, ['+ 1 min', 'Départ']), [bip] = h.need('buzzer', 1, ['Sonnerie']);
      const ring = () => b('comp_tone', { PART: bip }, { FREQ: num(880), DURATION: num(800) });
      if (!s.kind) {
        const M = { id: h.variable('minutes') }, get = () => b('variables_get', { VAR: M });
        return {
          setup: [b('variables_set', { VAR: M }, { VALUE: num(1) }), s.number(get())],
          loop: [when(b('comp_seg_end', { SEG: h.part.id, PART: h.part.id }), ring())],
          hats: [press(plus, b('math_change', { VAR: M }, { DELTA: num(1) }), b('comp_seg_off', { SEG: h.part.id, PART: h.part.id }), s.number(get())), press(go, b('comp_seg_timer', { SEG: h.part.id, PART: h.part.id }, { MIN: get(), SEC: num(0) }))],
        };
      }
      const R = { id: h.variable('reste') }, G = { id: h.variable('marche') }, get = (v: Json) => b('variables_get', { VAR: v }), set = (v: Json, x: Json) => b('variables_set', { VAR: v }, { VALUE: x });
      const min = () => b('math_round', { OP: 'ROUNDDOWN' }, { NUM: op('DIVIDE', get(R), num(60)) }), sec = () => b('math_modulo', {}, { DIVIDEND: get(R), DIVISOR: num(60) });
      const time = join(either(cmp('LT', min(), num(10)), '0', ''), min(), either(cmp('LT', sec(), num(10)), ':0', ':'), sec());
      return {
        setup: [set(R, num(60)), set(G, num(0))],
        loop: [s.write(1, str('Minuteur')), s.big(time), ...(s.tall ? [s.write(4, either(cmp('EQ', get(G), num(1)), 'en marche', 'en pause'))] : []), wait(100)],
        hats: [press(plus, b('math_change', { VAR: R }, { DELTA: num(60) })), press(go, set(G, op('MINUS', num(1), get(G)))),
          b('event_every', {}, { MS: num(1000), DO: when(cmp('EQ', get(G), num(1)), when(cmp('GT', get(R), num(0)), b('math_change', { VAR: R }, { DELTA: num(-1) })), when(cmp('EQ', get(R), num(0)), set(G, num(0)), ring())) })],
      };
    },
  },
  {
    id: 'thermostat', title: '🌡 Thermostat', info: 'La température mesurée, la consigne réglée par deux boutons, et le relais qui allume le chauffage.', uses: 'un thermomètre, 2 boutons et un relais',
    lines: (r) => (r < 4 ? ['Mesure : 19 °C', 'Consigne : 20 °C'] : ['Thermostat', 'Mesure : 19 °C', 'Consigne : 20 °C', 'Chauffage : oui']), seg: '19°C',
    make: (h) => {
      const s = on(h), [th] = h.need('temp', 1, ['Thermomètre']), [plus, less] = h.need('button', 2, ['Plus chaud', 'Moins chaud']), [relay] = h.need('relay', 1, ['Chauffage']);
      const C = { id: h.variable('consigne') }, W = { id: h.variable('chauffe') }, get = (v: Json) => b('variables_get', { VAR: v }), set = (v: Json, x: Json) => b('variables_set', { VAR: v }, { VALUE: x });
      const temp = () => b('math_round', { OP: 'ROUND' }, { NUM: b('comp_temp', { PART: th }) });
      const work = [
        // a gap of one degree, so that the relay does not click all the time
        when(cmp('LT', b('comp_temp', { PART: th }), op('MINUS', get(C), num(0.5))), set(W, num(1)), b('comp_relay', { PART: relay, STATE: 'HIGH' })),
        when(cmp('GT', b('comp_temp', { PART: th }), op('ADD', get(C), num(0.5))), set(W, num(0)), b('comp_relay', { PART: relay, STATE: 'LOW' })),
      ];
      const turn = (id: string, d: number) => press(id, b('math_change', { VAR: C }, { DELTA: num(d) }), ...(s.kind ? [] : [s.number(get(C), '°C'), wait(800)]));
      const show = !s.kind ? [s.number(temp(), '°C')] : s.tall
        ? [s.write(1, str('Thermostat')), s.value(2, 'Mesure', temp(), '°C'), s.value(3, 'Consigne', get(C), '°C'), s.write(4, either(cmp('EQ', get(W), num(1)), 'Chauffage : oui', 'Chauffage : non'), '0')]
        : [s.value(1, 'Mesure', temp(), '°C'), s.value(2, 'Consigne', get(C), '°C')];
      return { setup: [set(C, num(20)), set(W, num(0))], loop: [...work, ...show, wait(300)], hats: [turn(plus, 1), turn(less, -1)] };
    },
  },
  {
    id: 'score', title: '🏆 Tableau de score', info: 'Un bouton par équipe : chaque appui donne un point.', uses: '2 boutons',
    lines: (r) => (r < 4 ? ['Rouges : 3', 'Bleus : 5'] : ['Score', 'Rouges : 3', 'Bleus : 5', 'Les Bleus mènent']), seg: '03:05',
    make: (h) => {
      const s = on(h), [ba, bb] = h.need('button', 2, ['Point rouge', 'Point bleu']);
      const P = { id: h.variable('rouges') }, Q = { id: h.variable('bleus') }, get = (v: Json) => b('variables_get', { VAR: v }), set = (v: Json, x: Json) => b('variables_set', { VAR: v }, { VALUE: x });
      const lead = b('logic_ternary', {}, { IF: cmp('EQ', get(P), get(Q)), THEN: str('Égalité'), ELSE: either(cmp('GT', get(P), get(Q)), 'Les Rouges mènent', 'Les Bleus mènent') });
      const show = !s.kind ? [b('comp_seg_score', { SEG: h.part.id, PART: h.part.id }, { A: get(P), B: get(Q) })] : s.tall
        ? [s.write(1, str('Score')), s.value(2, 'Rouges', get(P)), s.value(3, 'Bleus', get(Q)), s.write(4, lead)] : [s.value(1, 'Rouges', get(P)), s.value(2, 'Bleus', get(Q))];
      return { setup: [set(P, num(0)), set(Q, num(0))], loop: [...show, wait(100)], hats: [press(ba, b('math_change', { VAR: P }, { DELTA: num(1) })), press(bb, b('math_change', { VAR: Q }, { DELTA: num(1) }))] };
    },
  },
  {
    id: 'reglages', title: '⚙ Réglages', info: 'Un menu qui règle deux valeurs, gardées même sans courant. La lumière de la LED suit le premier réglage.', uses: '2 boutons et une LED',
    lines: () => ['>Lumière', ' Vitesse'], seg: '  50',
    make: (h) => {
      const s = on(h), [next, ok] = h.need('button', 2, s.kind ? ['Suivant', 'Valider'] : ['Plus', 'Moins']), [led] = h.need('led', 1, ['Lampe']);
      const L = { id: h.variable('lumiere') }, get = (v: Json) => b('variables_get', { VAR: v }), set = (v: Json, x: Json) => b('variables_set', { VAR: v }, { VALUE: x });
      const light = () => b('comp_led_pwm', { PART: led }, { VALUE: get(L) });
      if (!s.kind) {
        const turn = (id: string, d: number) => press(id, set(L, b('math_constrain', {}, { VALUE: op('ADD', get(L), num(d)), LOW: num(0), HIGH: num(100) })));
        return { setup: [set(L, num(50))], loop: [s.number(get(L)), light(), wait(100)], hats: [turn(next, 10), turn(ok, -10)] };
      }
      const V = { id: h.variable('vitesse') }, PART = h.part.id, but = (id: string) => b('comp_button', { PART: id });
      const setting = (name: string, v: Json) => b('comp_scr_setting', { PART, VAR: v, SAVE: true }, { LABEL: str(name), MIN: num(0), MAX: num(100), STEP: num(10), UP: but(next), OK: but(ok) });
      const item = (TITLE: string, ...DO: Json[]) => b('comp_scr_item', { TITLE }, { DO: chain(DO) });
      return {
        setup: [set(L, num(50)), set(V, num(50))],
        loop: [light(), b('comp_scr_menu', { PART, AFTER: 'sortir' }, { NEXT: but(next), OK: but(ok), ITEMS: chain([item('Lumière', setting('Lumière', L)), item('Vitesse', setting('Vitesse', V)), item('Infos', s.write(1, str('Mon projet')), s.write(2, str('version 1')), wait(1500))]) })],
      };
    },
  },
];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The picture of a model on a screen. */
export function modelPreview(m: ScreenModel, p: { type: string; rows?: number; oledRows?: number }): string {
  const kind = p.type === 'lcd' || p.type === 'oled' || p.type === 'tft' ? p.type : null;
  if (!kind) return `<div class="md-pic md-seg">${segSvg(cellsOf(m.seg.replace(':', '')) as any, 4, 2.6)}</div>`;
  const rows = kind === 'lcd' ? (p.rows === 4 ? 4 : 2) : kind === 'oled' ? (p.oledRows ?? 64) / 8 : 20;
  const lines = m.lines(rows);
  const centred = lines.length > 2 || m.id === 'minuteur';
  return `<div class="md-pic md-${kind}">${lines.map((l, i) => `<div${centred && (i === 0 || (m.id === 'minuteur')) ? ' style="text-align:center"' : ''}>${esc(l || ' ').replace(/ /g, '&nbsp;')}</div>`).join('')}</div>`;
}
