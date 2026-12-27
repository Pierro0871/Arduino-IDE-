import type { Part } from './simulator';
import type { Circuit } from './circuit';
import type { Scenario } from './simtools';
import type { Drawing, LcdAnim, MenuApp, ScreenPage, Sprite, UserFont } from './state';

export interface Project {
  version: 1;
  hand?: true; // the program is written in C++: only the assembly is here
  workspace: any;
  circuit: Part[] | Circuit | any[];
  drawings?: Drawing[];
  libs?: unknown[]; // libraries turned into blocks
  lcdAnims?: LcdAnim[];
  web?: any; // the web page of the ESP32
  screenTests?: any; // the tests of the screen
  menus?: MenuApp[];
  pages?: ScreenPage[];
  sprites?: Sprite[];
  photos?: import('./photo').Photo[];
  lcdGlyphs?: number[][];
  fonts?: UserFont[];
  machine?: any; // the state machine of the editor
  dashboard?: any; // the dashboard of the colour screen
  wiredRef?: { k: string; a: string; b: string }[]; // the wiring of the real board, as the user last confirmed it
  scenarios?: Scenario[]; // actions recorded in the simulation
  swatches?: { n: string; c: string }[];
  layers?: Record<string, { n?: string; l?: 1 }>;
  light?: boolean; // « Alléger le programme »
  breakpoints?: string[]; // ids of the blocks where the simulation stops
  tuned?: string[]; // ids of the numbers changed live on the real board
}

/* Tiny helpers to write Blockly JSON by hand ------------------------- */
type Blk = { type: string; fields?: any; inputs?: any; extraState?: any; next?: any; x?: number; y?: number };
const B = (type: string, fields: any = {}, inputs: Record<string, Blk> = {}, extraState?: any): Blk => {
  const ins: any = {};
  for (const k of Object.keys(inputs)) ins[k] = { block: inputs[k] };
  return { type, fields, inputs: ins, ...(extraState ? { extraState } : {}) };
};
const seq = (...blocks: Blk[]): Blk => {
  for (let i = 0; i < blocks.length - 1; i++) {
    let tail = blocks[i];
    while (tail.next) tail = tail.next.block; // a block may already be a chain
    tail.next = { block: blocks[i + 1] };
  }
  return blocks[0];
};
const N = (n: number) => B('math_number', { NUM: n });
const T = (t: string) => B('text', { TEXT: t });
const get = (id: string) => B('variables_get', { VAR: { id } });
const set = (id: string, v: Blk) => B('variables_set', { VAR: { id } }, { VALUE: v });
const item = (list: string, idx: Blk) => B('liste_get', { LIST: { id: list } }, { INDEX: idx });
const forLoop = (id: string, from: Blk, to: Blk, body: Blk) =>
  B('controls_for', { VAR: { id } }, { FROM: from, TO: to, BY: N(1), DO: body });
const cmp = (op: string, a: Blk, b: Blk) => B('logic_compare', { OP: op }, { A: a, B: b });

function programme(setup: Blk | null, loop: Blk | null): Blk {
  const inputs: any = {};
  if (setup) inputs.SETUP = setup;
  if (loop) inputs.LOOP = loop;
  return { ...B('arduino_programme', {}, inputs), x: 20, y: 20 };
}

/* Examples ------------------------------------------------------------ */

export function emptyProject(): Project {
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, null)] } },
    circuit: [],
  };
}

export function blinkProject(): Project {
  return {
    version: 1,
    workspace: {
      blocks: {
        languageVersion: 0,
        blocks: [
          programme(
            null,
            seq(
              B('arduino_led', { STATE: 'HIGH', PIN: '13' }),
              B('arduino_delay', {}, { MS: N(500) }),
              B('arduino_led', { STATE: 'LOW', PIN: '13' }),
              B('arduino_delay', {}, { MS: N(500) }),
            ),
          ),
        ],
      },
    },
    circuit: [],
  };
}

export function simonProject(): Project {
  const vars = ['score', 'i', 'c', 'appui', 'perdu'].map((n) => ({ name: n, id: 'v_' + n }));
  const lists = ['sequence', 'leds', 'boutons', 'notes'].map((n) => ({ name: n, id: 'l_' + n, type: 'Liste' }));

  const setup = seq(
    B('liste_remplir', { LIST: { id: 'l_leds' }, VALUES: '9, 10, 11, 12' }),
    B('liste_remplir', { LIST: { id: 'l_boutons' }, VALUES: '2, 3, 4, 5' }),
    B('liste_remplir', { LIST: { id: 'l_notes' }, VALUES: '262, 330, 392, 523' }),
    forLoop('v_i', N(1), N(4), seq(
      B('arduino_pin_mode', { MODE: 'OUTPUT' }, { PIN: item('l_leds', get('v_i')) }),
      B('arduino_pin_mode', { MODE: 'INPUT_PULLUP' }, { PIN: item('l_boutons', get('v_i')) }),
    )),
    B('arduino_display_setup', { DATA: 'A1', CLOCK: 'A2', LATCH: 'A3' }),
    B('arduino_random_seed'),
    B('arduino_serial_print', {}, { TEXT: T('Simon : regarde, puis répète la séquence !') }),
    set('v_score', N(0)),
  );

  const loop = seq(
    B('arduino_display_number', {}, { NUM: get('v_score') }),
    B('arduino_delay', {}, { MS: N(700) }),
    B('math_change', { VAR: { id: 'v_score' } }, { DELTA: N(1) }),
    B('liste_set', { LIST: { id: 'l_sequence' } }, {
      INDEX: get('v_score'),
      VALUE: B('math_random_int', {}, { FROM: N(1), TO: N(4) }),
    }),
    // Montrer la séquence
    forLoop('v_i', N(1), get('v_score'), seq(
      set('v_c', item('l_sequence', get('v_i'))),
      B('procedures_callnoreturn', {}, {}, { name: 'montrerCouleur' }),
      B('arduino_delay', {}, { MS: N(150) }),
    )),
    // Le joueur répète
    set('v_perdu', N(0)),
    forLoop('v_i', N(1), get('v_score'),
      B('controls_if', {}, {
        IF0: cmp('NEQ', B('procedures_callreturn', {}, {}, { name: 'lireBouton' }), item('l_sequence', get('v_i'))),
        DO0: seq(set('v_perdu', N(1)), B('controls_flow_statements', { FLOW: 'BREAK' })),
      }),
    ),
    B('controls_if', {}, {
      IF0: cmp('EQ', get('v_perdu'), N(1)),
      DO0: seq(
        B('arduino_display_text'),
        B('arduino_serial_print', {}, {
          TEXT: B('text_join', {}, {
            ADD0: T('Perdu ! Score : '),
            ADD1: B('math_arithmetic', { OP: 'MINUS' }, { A: get('v_score'), B: N(1) }),
          }, { itemCount: 2 }),
        }),
        B('arduino_tone_duration', { PIN: '8' }, { FREQ: N(196), DURATION: N(300) }),
        B('arduino_tone_duration', { PIN: '8' }, { FREQ: N(147), DURATION: N(600) }),
        set('v_score', N(0)),
        B('arduino_delay', {}, { MS: N(1000) }),
      ),
      ELSE: seq(
        B('arduino_delay', {}, { MS: N(200) }),
        B('arduino_tone_duration', { PIN: '8' }, { FREQ: N(523), DURATION: N(80) }),
        B('arduino_tone_duration', { PIN: '8' }, { FREQ: N(784), DURATION: N(120) }),
      ),
    }, { hasElse: true }),
  );

  const montrer = {
    ...B('procedures_defnoreturn', { NAME: 'montrerCouleur' }, {
      STACK: seq(
        B('arduino_digital_write', { STATE: 'HIGH' }, { PIN: item('l_leds', get('v_c')) }),
        B('arduino_tone_duration', { PIN: '8' }, { FREQ: item('l_notes', get('v_c')), DURATION: N(300) }),
        B('arduino_digital_write', { STATE: 'LOW' }, { PIN: item('l_leds', get('v_c')) }),
      ),
    }),
    x: 900, y: 20,
  };

  const lire = {
    ...B('procedures_defreturn', { NAME: 'lireBouton' }, {
      STACK: seq(
        set('v_appui', N(0)),
        B('controls_whileUntil', { MODE: 'WHILE' }, {
          BOOL: cmp('EQ', get('v_appui'), N(0)),
          DO: forLoop('v_c', N(1), N(4),
            B('controls_if', {}, {
              IF0: B('arduino_button_var', {}, { PIN: item('l_boutons', get('v_c')) }),
              DO0: set('v_appui', get('v_c')),
            }),
          ),
        }),
        B('arduino_digital_write', { STATE: 'HIGH' }, { PIN: item('l_leds', get('v_appui')) }),
        B('arduino_tone', { PIN: '8' }, { FREQ: item('l_notes', get('v_appui')) }),
        B('controls_whileUntil', { MODE: 'WHILE' }, {
          BOOL: B('arduino_button_var', {}, { PIN: item('l_boutons', get('v_appui')) }),
          DO: B('arduino_delay', {}, { MS: N(10) }),
        }),
        B('arduino_delay', {}, { MS: N(100) }),
        B('arduino_no_tone', { PIN: '8' }),
        B('arduino_digital_write', { STATE: 'LOW' }, { PIN: item('l_leds', get('v_appui')) }),
      ),
      RETURN: get('v_appui'),
    }),
    x: 900, y: 260,
  };

  return {
    version: 1,
    workspace: {
      blocks: { languageVersion: 0, blocks: [programme(setup, loop), montrer, lire] },
      variables: [...vars, ...lists],
    },
    circuit: [
      { id: 'led1', type: 'led', pin: 9, color: 'red' },
      { id: 'led2', type: 'led', pin: 10, color: 'green' },
      { id: 'led3', type: 'led', pin: 11, color: 'blue' },
      { id: 'led4', type: 'led', pin: 12, color: 'yellow' },
      { id: 'btn1', type: 'button', pin: 2, color: 'red' },
      { id: 'btn2', type: 'button', pin: 3, color: 'green' },
      { id: 'btn3', type: 'button', pin: 4, color: 'blue' },
      { id: 'btn4', type: 'button', pin: 5, color: 'yellow' },
      { id: 'buzz', type: 'buzzer', pin: 8 },
      { id: 'aff', type: 'display', data: 15, clock: 16, latch: 17 },
    ],
  };
}

const P = (id: string, extra: any = {}) => ({ PART: id, ...extra });

export function radarProject(): Project {
  const v = [{ name: 'distance', id: 'v_d' }];
  const say = (row: number, text: Blk) => B('comp_lcd_print', P('ecran'), { TEXT: text, ROW: N(row), COL: N(1) });
  const loop = seq(
    set('v_d', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_distance', P('radar')) })),
    say(1, T('Distance :')),
    say(2, B('text_join', {}, { ADD0: get('v_d'), ADD1: T(' cm      ') }, { itemCount: 2 })),
    B('controls_if', {}, {
      IF0: cmp('LT', get('v_d'), N(20)),
      DO0: seq(B('comp_rgb', P('voyant', { COLOR: '255,0,0' })), B('comp_tone', P('bip'), { FREQ: N(880), DURATION: N(80) }), B('arduino_delay', {}, { MS: N(60) })),
      IF1: cmp('LT', get('v_d'), N(50)),
      DO1: seq(B('comp_rgb', P('voyant', { COLOR: '255,180,0' })), B('comp_tone', P('bip'), { FREQ: N(440), DURATION: N(80) }), B('arduino_delay', {}, { MS: N(300) })),
      ELSE: seq(B('comp_rgb', P('voyant', { COLOR: '0,255,0' })), B('arduino_delay', {}, { MS: N(200) })),
    }, { elseIfCount: 1, hasElse: true }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(B('comp_screen_clear', P('ecran')), loop)] }, variables: v },
    circuit: [
      { id: 'radar', type: 'ultrasonic', name: 'Radar', sensor: 80 },
      { id: 'voyant', type: 'rgb', name: 'Voyant' },
      { id: 'bip', type: 'buzzer', name: 'Bip', pin: 8 },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

export function meteoProject(): Project {
  const v = [{ name: 'temperature', id: 'v_t' }, { name: 'lumiere', id: 'v_l' }];
  const loop = seq(
    set('v_t', B('comp_temp', P('thermo'))),
    set('v_l', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_light', P('lumiere')) })),
    B('comp_oled_print', P('oled', { SIZE: '2' }), {
      TEXT: B('text_join', {}, { ADD0: B('math_round', { OP: 'ROUND' }, { NUM: get('v_t') }), ADD1: T(' °C   ') }, { itemCount: 2 }), ROW: N(1), COL: N(1),
    }),
    B('comp_oled_print', P('oled', { SIZE: '1' }), {
      TEXT: B('text_join', {}, { ADD0: T('Lumière : '), ADD1: get('v_l'), ADD2: T(' %  ') }, { itemCount: 3 }), ROW: N(5), COL: N(1),
    }),
    // The servo is the needle of a thermometer: -20 °C → 0°, 60 °C → 180°
    B('comp_servo', P('aiguille'), {
      ANGLE: B('math_arithmetic', { OP: 'MULTIPLY' }, { A: B('math_arithmetic', { OP: 'ADD' }, { A: get('v_t'), B: N(20) }), B: N(2.25) }),
    }),
    B('arduino_delay', {}, { MS: N(300) }),
  );
  const setup = seq(B('comp_oled_anim', P('oled', { DRAWING: 'soleil' }), { MS: N(250) }), B('comp_screen_clear', P('oled')));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: v },
    circuit: [
      { id: 'thermo', type: 'temp', name: 'Thermomètre' },
      { id: 'lumiere', type: 'light', name: 'Capteur de lumière' },
      { id: 'aiguille', type: 'servo', name: 'Aiguille', pin: 9 },
      { id: 'oled', type: 'oled', name: 'Écran OLED' },
    ],
    drawings: [{ id: 'soleil', name: 'soleil', frames: sunFrames() }],
  };
}

/** A small sun whose rays turn: 4 frames. */
function sunFrames(): string[] {
  const frames: string[] = [];
  for (let k = 0; k < 4; k++) {
    const f = new Uint8Array(1024);
    const px = (x: number, y: number) => {
      if (x >= 0 && y >= 0 && x < 128 && y < 64) f[(y >> 3) * 128 + x] |= 1 << (y & 7);
    };
    for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y <= 144) px(64 + x, 32 + y);
    for (let r = 0; r < 8; r++) {
      const a = ((r + k / 4) * Math.PI) / 4;
      for (let d = 17; d < 28; d++) px(Math.round(64 + d * Math.cos(a)), Math.round(32 + d * Math.sin(a)));
    }
    frames.push(btoa(String.fromCharCode(...f)));
  }
  return frames;
}

export function evenementsProject(): Project {
  const v = [{ name: 'compteur', id: 'v_n' }, { name: 'allumee', id: 'v_on' }];
  const appui = { ...B('event_button', P('bouton'), { DO: B('math_change', { VAR: { id: 'v_n' } }, { DELTA: N(1) }) }), x: 20, y: 260 };
  const clignote = {
    ...B('event_every', {}, {
      MS: N(500),
      DO: seq(
        set('v_on', B('math_arithmetic', { OP: 'MINUS' }, { A: N(1), B: get('v_on') })),
        B('controls_if', {}, {
          IF0: cmp('EQ', get('v_on'), N(1)),
          DO0: B('comp_led', P('led', { STATE: 'HIGH' })),
          ELSE: B('comp_led', P('led', { STATE: 'LOW' })),
        }, { hasElse: true }),
      ),
    }),
    x: 20, y: 380,
  };
  const loop = seq(B('comp_display', P('aff'), { NUM: get('v_n') }), B('arduino_delay', {}, { MS: N(1000) }));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop), appui, clignote] }, variables: v },
    circuit: [
      { id: 'bouton', type: 'button', name: 'Bouton', pin: 2, color: 'green' },
      { id: 'led', type: 'led', name: 'LED', pin: 9, color: 'red' },
      { id: 'aff', type: 'display', name: 'Afficheur' },
    ],
  };
}

export function feuProject(): Project {
  const step = (id: string, ms: number) => seq(B('comp_led', P(id, { STATE: 'HIGH' })), B('arduino_delay', {}, { MS: N(ms) }), B('comp_led', P(id, { STATE: 'LOW' })));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, seq(step('vert', 3000), step('orange', 1000), step('rouge', 3000)))] } },
    circuit: [
      { id: 'rouge', type: 'led', name: 'Rouge', color: 'red', pin: 11 },
      { id: 'orange', type: 'led', name: 'Orange', color: 'orange', pin: 10 },
      { id: 'vert', type: 'led', name: 'Vert', color: 'green', pin: 9 },
    ],
  };
}

export function pianoProject(): Project {
  const keys: [string, number, string][] = [['do', 262, 'red'], ['re', 294, 'yellow'], ['mi', 330, 'green'], ['fa', 349, 'blue']];
  const inputs: any = {};
  keys.forEach(([id, f], i) => {
    inputs['IF' + i] = B('comp_button', P(id));
    inputs['DO' + i] = B('comp_tone', P('hp'), { FREQ: N(f), DURATION: N(50) });
  });
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, B('controls_if', {}, inputs, { elseIfCount: 3 }))] } },
    circuit: [
      ...keys.map(([id, , color], i) => ({ id, type: 'button', name: ['Do', 'Ré', 'Mi', 'Fa'][i], color, pin: 2 + i })),
      { id: 'hp', type: 'buzzer', name: 'Haut-parleur', pin: 8 },
    ],
  };
}

export function deProject(): Project {
  const lancer = {
    ...B('event_button', P('lancer'), {
      DO: B('controls_repeat_ext', {}, {
        TIMES: N(12),
        DO: seq(B('comp_display', P('de'), { NUM: B('math_random_int', {}, { FROM: N(1), TO: N(6) }) }), B('arduino_delay', {}, { MS: N(60) })),
      }),
    }),
    x: 20, y: 200,
  };
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(B('arduino_random_seed'), null), lancer] } },
    circuit: [{ id: 'lancer', type: 'button', name: 'Lancer', color: 'blue', pin: 2 }, { id: 'de', type: 'display', name: 'Dé' }],
  };
}

export function servoPotProject(): Project {
  const angle = B('math_arithmetic', { OP: 'DIVIDE' }, {
    A: B('math_arithmetic', { OP: 'MULTIPLY' }, { A: B('comp_pot', P('bouton')), B: N(180) }), B: N(1023),
  });
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, seq(B('comp_servo', P('bras'), { ANGLE: angle }), B('arduino_delay', {}, { MS: N(20) })))] } },
    circuit: [{ id: 'bouton', type: 'pot', name: 'Bouton tournant', pin: 14 }, { id: 'bras', type: 'servo', name: 'Bras', pin: 9 }],
  };
}

const lcd = (row: number, text: Blk) => B('comp_lcd_print', P('ecran'), { TEXT: text, ROW: N(row), COL: N(1) });
const join = (...items: Blk[]) => {
  const inputs: any = {};
  items.forEach((x, i) => (inputs['ADD' + i] = x));
  return B('text_join', {}, inputs, { itemCount: items.length });
};

export function ventiloProject(): Project {
  const v = [{ name: 'temperature', id: 'v_t' }];
  const loop = seq(
    set('v_t', B('comp_dht', P('dht', { WHAT: 'T' }))),
    lcd(1, join(T('Temp : '), get('v_t'), T(' °C  '))),
    lcd(2, join(T('Humidité : '), B('comp_dht', P('dht', { WHAT: 'H' })), T(' %  '))),
    // Fan speed: 0 % at 20 °C, 100 % at 30 °C
    B('comp_motor', P('ventilo', { DIR: '1' }), { SPEED: B('math_constrain', {}, { VALUE: B('math_arithmetic', { OP: 'MULTIPLY' }, { A: B('math_arithmetic', { OP: 'MINUS' }, { A: get('v_t'), B: N(20) }), B: N(10) }), LOW: N(0), HIGH: N(100) }) }),
    B('arduino_delay', {}, { MS: N(500) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] }, variables: v },
    circuit: [{ id: 'dht', type: 'dht', name: 'Météo' }, { id: 'ventilo', type: 'motor', name: 'Ventilateur' }, { id: 'ecran', type: 'lcd', name: 'Écran' }],
  };
}

export function horlogeProject(): Project {
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(lcd(1, T('Il est :')), seq(lcd(2, B('comp_rtc_text', P('horloge'))), B('arduino_delay', {}, { MS: N(250) })))] } },
    circuit: [{ id: 'horloge', type: 'rtc', name: 'Horloge' }, { id: 'ecran', type: 'lcd', name: 'Écran' }],
  };
}

export function veilleuseProject(): Project {
  const loop = B('controls_if', {}, {
    IF0: B('comp_pir', P('pir')),
    DO0: seq(B('comp_relay', P('lampe', { STATE: 'HIGH' })), B('comp_strip_fill', P('ruban', { COLOR: '0,255,0' })), B('arduino_delay', {}, { MS: N(2000) })),
    ELSE: seq(B('comp_relay', P('lampe', { STATE: 'LOW' })), B('comp_strip_fill', P('ruban', { COLOR: '0,0,0' })), B('arduino_delay', {}, { MS: N(100) })),
  }, { hasElse: true });
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] } },
    circuit: [{ id: 'pir', type: 'pir', name: 'Détecteur' }, { id: 'lampe', type: 'relay', name: 'Lampe' }, { id: 'ruban', type: 'strip', name: 'Ruban' }],
  };
}

export function codeProject(): Project {
  const loop = seq(
    B('controls_if', {}, {
      IF0: B('comp_key_is', P('clavier', { KEY: 'A' })),
      DO0: B('comp_stepper', P('verrou', { DIR: '1' }), { DEG: N(90) }),
      IF1: B('comp_key_is', P('clavier', { KEY: 'B' })),
      DO1: B('comp_stepper', P('verrou', { DIR: '-1' }), { DEG: N(90) }),
    }, { elseIfCount: 1 }),
    B('arduino_delay', {}, { MS: N(20) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] } },
    circuit: [{ id: 'clavier', type: 'keypad', name: 'Clavier' }, { id: 'verrou', type: 'stepper', name: 'Verrou' }],
  };
}

export function joystickProject(): Project {
  const loop = seq(
    B('comp_motor', P('moteur', { DIR: '1' }), { SPEED: B('comp_joy', P('manette', { AXIS: 'VERT' })) }),
    B('arduino_delay', {}, { MS: N(50) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] } },
    circuit: [{ id: 'manette', type: 'joystick', name: 'Manette' }, { id: 'moteur', type: 'motor', name: 'Moteur' }],
  };
}

export function musiqueProject(): Project {
  const loop = seq(
    B('controls_if', {}, {
      IF0: B('comp_button', P('b1')), DO0: B('music_preset', P('hp', { TUNE: 'lune' })),
      IF1: B('comp_button', P('b2')), DO1: B('music_play', P('hp', { NOTES: 'do:8 mi:8 sol:8 do5:4 - sol:8 do5:2' }), { TEMPO: N(140) }),
    }, { elseIfCount: 1 }),
    B('arduino_delay', {}, { MS: N(20) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] } },
    circuit: [{ id: 'b1', type: 'button', name: 'Chanson', color: 'blue', pin: 2 }, { id: 'b2', type: 'button', name: 'Fanfare', color: 'red', pin: 3 }, { id: 'hp', type: 'buzzer', name: 'Haut-parleur', pin: 8 }],
  };
}

export function perroquetProject(): Project {
  const say = (t: Blk) => B('arduino_serial_print', {}, { TEXT: t });
  const ev = {
    ...B('event_serial', {}, {
      DO: seq(
        say(join(T('Tu as écrit : '), B('serial_text'))),
        say(join(T('Le double de ce nombre : '), B('math_arithmetic', { OP: 'MULTIPLY' }, { A: B('serial_number'), B: N(2) }))),
      ),
    }),
    x: 20, y: 160,
  };
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(say(T('Écris un message ou un nombre puis Entrée.')), B('arduino_delay', {}, { MS: N(100) })), ev] } },
    circuit: [],
  };
}

export function chronoProject(): Project {
  const v = [{ name: 'temps', id: 'v_t' }];
  const loop = seq(
    lcd(1, T('Appuie vite !   ')),
    B('arduino_delay', {}, { MS: B('math_random_int', {}, { FROM: N(1000), TO: N(3000) }) }),
    B('comp_led', P('led', { STATE: 'HIGH' })),
    B('chrono_start', { N: '0' }),
    B('controls_whileUntil', { MODE: 'UNTIL' }, { BOOL: B('comp_button', P('bouton')), DO: B('arduino_delay', {}, { MS: N(1) }) }),
    set('v_t', B('chrono_value', { N: '0' })),
    B('comp_led', P('led', { STATE: 'LOW' })),
    lcd(2, join(T('Réflexe : '), get('v_t'), T(' s  '))),
    B('arduino_delay', {}, { MS: N(2000) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(B('arduino_random_seed'), loop)] }, variables: v },
    circuit: [{ id: 'led', type: 'led', name: 'Signal', color: 'green', pin: 9 }, { id: 'bouton', type: 'button', name: 'Bouton', color: 'red', pin: 2 }, { id: 'ecran', type: 'lcd', name: 'Écran' }],
  };
}

export function courbesProject(): Project {
  const vars = [{ name: 'tour', id: 'v_tour' }, { name: 'valeur', id: 'v_val' }, { name: 'couleur', id: 't_col', type: 'Texte' }, { name: 'couleurs', id: 'l_cols', type: 'ListeTexte' }];
  const setup = B('liste_texte_remplir', { LIST: { id: 'l_cols' }, VALUES: 'rouge, vert, bleu' });
  const loop = seq(
    B('math_change', { VAR: { id: 'v_tour' } }, { DELTA: N(1) }),
    set('v_val', B('comp_pot', P('bouton'))),
    B('comp_led_pwm', P('led'), { VALUE: B('math_arithmetic', { OP: 'DIVIDE' }, { A: B('math_arithmetic', { OP: 'MULTIPLY' }, { A: get('v_val'), B: N(100) }), B: N(1023) }) }),
    B('arduino_serial_print', {}, { TEXT: join(T('pot:'), get('v_val')) }),
    B('texte_set', { VAR: { id: 't_col' } }, { VALUE: B('liste_texte_get', { LIST: { id: 'l_cols' } }, { INDEX: B('math_arithmetic', { OP: 'ADD' }, { A: B('math_modulo', {}, { DIVIDEND: get('v_tour'), DIVISOR: N(3) }), B: N(1) }) }) }),
    B('controls_if', {}, {
      IF0: B('logic_compare', { OP: 'EQ' }, { A: B('texte_get', { VAR: { id: 't_col' } }), B: T('vert') }),
      DO0: B('arduino_serial_print', {}, { TEXT: T('vert !') }),
    }),
    B('arduino_delay', {}, { MS: N(200) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: vars },
    circuit: [{ id: 'bouton', type: 'pot', name: 'Bouton tournant', pin: 14 }, { id: 'led', type: 'led', name: 'LED', color: 'green', pin: 9 }],
  };
}

/** Weather station with pages: temperature, light, welcome — the button changes page, with a slide. */
export function pagesProject(): Project {
  const v = [{ name: 'temperature', id: 'v_t' }, { name: 'lumiere', id: 'v_l' }];
  const scr = (type: string, f: any = {}, i: Record<string, Blk> = {}) => B(type, P('ecran', f), i);
  const page = (...blocks: Blk[]) => B('comp_scr_page', {}, { DO: seq(...blocks) });
  const pages = B('comp_scr_pages', P('ecran', { TRANS: '1' }), {
    NEXT: B('comp_button', P('suiv')), SECS: N(6),
    PAGES: seq(
      page(scr('comp_scr_icon', { ICON: '0' }, { ROW: N(1), COL: N(1) }), scr('comp_scr_value', {}, { LABEL: T('  Temp'), VALUE: get('v_t'), UNIT: T('°C'), ROW: N(1) }), scr('comp_scr_align', { ALIGN: '1' }, { TEXT: T('Appuie : page suivante'), ROW: N(2) })),
      page(scr('comp_scr_value', {}, { LABEL: T('Lumiere'), VALUE: get('v_l'), UNIT: T('%'), ROW: N(1) }), scr('comp_scr_align', { ALIGN: '1' }, { TEXT: T('Page 2 / 2'), ROW: N(2) })),
    ),
  });
  const loop = seq(
    set('v_t', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_temp', P('thermo')) })),
    set('v_l', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_light', P('lumiere')) })),
    pages,
  );
  const setup = scr('comp_scr_splash', { EFFECT: '1' }, { TITLE: T('Station meteo'), SUB: T('v1.0'), MS: N(1500) });
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: v },
    circuit: [
      { id: 'thermo', type: 'temp', name: 'Thermomètre' },
      { id: 'lumiere', type: 'light', name: 'Capteur de lumière' },
      { id: 'suiv', type: 'button', pin: 2, color: 'green' },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/** A menu on the LCD: two buttons, a LED, and a setting. */
export function menuProject(): Project {
  const v = [{ name: 'luminosite', id: 'v_lum' }];
  const say = (s: string) => B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T(s), ROW: N(1) });
  const item = (title: string, ...blocks: Blk[]) => B('comp_scr_item', { TITLE: title }, { DO: seq(...blocks) });
  const menu = B('comp_scr_menu', P('ecran', { AFTER: 'sortir' }), {
    NEXT: B('comp_button', P('suiv')), OK: B('comp_button', P('ok')),
    ITEMS: seq(
      item('LED allumee', B('comp_led', P('led', { STATE: 'HIGH' })), say('LED allumee'), B('arduino_delay', {}, { MS: N(800) })),
      item('LED eteinte', B('comp_led', P('led', { STATE: 'LOW' })), say('LED eteinte'), B('arduino_delay', {}, { MS: N(800) })),
      item('Luminosite', B('comp_scr_setting', P('ecran', { VAR: { id: 'v_lum' } }), { LABEL: T('Luminosite %'), MIN: N(0), MAX: N(100), STEP: N(25), UP: B('comp_button', P('suiv')), OK: B('comp_button', P('ok')) }), B('comp_led_pwm', P('led'), { VALUE: get('v_lum') })),
    ),
  });
  const setup = seq(B('comp_scr_splash', P('ecran', { EFFECT: '0' }), { TITLE: T('Mon menu'), SUB: T('bouton 1 : suivant'), MS: N(1500) }));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, menu)] }, variables: v },
    circuit: [
      { id: 'suiv', type: 'button', pin: 2, color: 'green' },
      { id: 'ok', type: 'button', pin: 3, color: 'red' },
      { id: 'led', type: 'led', pin: 9, color: 'red' },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/** 8×8 LED matrix: a scrolling text, then an icon. */
export function matriceProject(): Project {
  const mx = (type: string, f: any = {}, i: Record<string, Blk> = {}) => B(type, P('matrice', f), i);
  const loop = seq(
    mx('comp_mx_scroll', { COLOR: '0,255,0' }, { TEXT: T('Bonjour ! '), MS: N(120) }),
    mx('comp_mx_icon', { ICON: '5', COLOR: '255,0,0' }),
    B('arduino_delay', {}, { MS: N(1000) }),
    mx('comp_mx_icon', { ICON: '9', COLOR: '255,180,0' }),
    B('arduino_delay', {}, { MS: N(1000) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(null, loop)] } },
    circuit: [{ id: 'matrice', type: 'strip', name: 'Matrice', count: 64, cols: 8 }],
  };
}

/** Gas / flame alarm: the screen blinks and the buzzer rings above a level. */
export function alarmeProject(): Project {
  const v = [{ name: 'gaz', id: 'v_g' }];
  const loop = seq(
    set('v_g', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_gas', P('gaz')) })),
    B('comp_scr_value', P('ecran'), { LABEL: T('Gaz'), VALUE: get('v_g'), UNIT: T('%'), ROW: N(1) }),
    B('comp_scr_blink', P('ecran', { ALIGN: '1' }), { TEXT: T('!! ALERTE !!'), ROW: N(2), COND: cmp('GT', get('v_g'), N(40)) }),
    B('controls_if', {}, {
      IF0: cmp('GT', get('v_g'), N(40)),
      DO0: seq(B('comp_tone', P('bip'), { FREQ: N(1000), DURATION: N(150) })),
    }),
    B('arduino_delay', {}, { MS: N(100) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(B('comp_scr_splash', P('ecran', { EFFECT: '0' }), { TITLE: T('Alarme gaz'), SUB: T('Bonjour'), MS: N(1200) }), loop)] }, variables: v },
    circuit: [
      { id: 'gaz', type: 'gas', name: 'Capteur de gaz' },
      { id: 'bip', type: 'buzzer', name: 'Alarme', pin: 8 },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/** A rotary encoder sets a level shown as a bar on the LCD. */
export function encodeurProject(): Project {
  const v = [{ name: 'volume', id: 'v_v' }];
  const loop = seq(
    B('controls_if', {}, { IF0: B('comp_enc_right', P('molette')), DO0: set('v_v', B('math_constrain', {}, { VALUE: B('math_arithmetic', { OP: 'ADD' }, { A: get('v_v'), B: N(10) }), LOW: N(0), HIGH: N(100) })) }),
    B('controls_if', {}, { IF0: B('comp_enc_left', P('molette')), DO0: set('v_v', B('math_constrain', {}, { VALUE: B('math_arithmetic', { OP: 'MINUS' }, { A: get('v_v'), B: N(10) }), LOW: N(0), HIGH: N(100) })) }),
    B('comp_scr_value', P('ecran'), { LABEL: T('Volume'), VALUE: get('v_v'), UNIT: T('%'), ROW: N(1) }),
    B('comp_lcd_bar', P('ecran'), { VALUE: get('v_v'), ROW: N(2) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(set('v_v', N(50)), loop)] }, variables: v },
    circuit: [
      { id: 'molette', type: 'encoder', name: 'Molette' },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/** Colour dashboard: the temperature as a big number and a coloured bar. */
export function tftProject(): Project {
  const v = [{ name: 'temperature', id: 'v_t' }];
  const tft = (type: string, f: any = {}, i: Record<string, Blk> = {}) => B(type, P('ecran', f), i);
  const setup = seq(
    tft('comp_tft_clear', {}, { COLOR: B('tft_color', { COLOR: '0x0000' }) }),
    tft('comp_tft_text', {}, { TEXT: T('Température'), X: N(20), Y: N(20), SIZE: N(3), COLOR: B('tft_color', { COLOR: '0x07FF' }), BG: B('tft_color', { COLOR: '0x0000' }) }),
  );
  const loop = seq(
    set('v_t', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_temp', P('thermo')) })),
    tft('comp_tft_text', {}, { TEXT: B('text_join', {}, { ADD0: get('v_t'), ADD1: T(' C  ') }, { itemCount: 2 }), X: N(20), Y: N(80), SIZE: N(6), COLOR: B('tft_color', { COLOR: '0xFFE0' }), BG: B('tft_color', { COLOR: '0x0000' }) }),
    tft('comp_tft_bar', {}, { VALUE: B('math_arithmetic', { OP: 'MULTIPLY' }, { A: B('math_arithmetic', { OP: 'ADD' }, { A: get('v_t'), B: N(20) }), B: N(1.25) }), X: N(20), Y: N(200), W: N(200), H: N(30), COLOR: B('tft_color', { COLOR: '0xF800' }) }),
    B('arduino_delay', {}, { MS: N(500) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: v },
    circuit: [
      { id: 'thermo', type: 'temp', name: 'Thermomètre' },
      { id: 'ecran', type: 'tft', name: 'Écran couleur' },
    ],
  };
}

/** Mini-game: the dino jumps over obstacles on a 16×2 LCD. */
export function dinoProject(): Project {
  const v = [{ name: 'obstacle', id: 'v_o' }, { name: 'saut', id: 'v_s' }, { name: 'score', id: 'v_sc' }];
  const scr = (type: string, f: any = {}, i: Record<string, Blk> = {}) => B(type, P('ecran', f), i);
  const at = (t: Blk, col: Blk, row: number) => scr('comp_scr_text', {}, { TEXT: t, COL: col, ROW: N(row) });
  const lose = seq(
    scr('comp_scr_splash', { EFFECT: '2' }, { TITLE: T('Perdu !'), SUB: B('text_join', {}, { ADD0: T('Score : '), ADD1: get('v_sc') }, { itemCount: 2 }), MS: N(1500) }),
    set('v_sc', N(0)),
    set('v_o', N(16)),
  );
  const loop = seq(
    B('controls_if', {}, { IF0: B('logic_operation', { OP: 'AND' }, { A: B('comp_button', P('saute')), B: cmp('EQ', get('v_s'), N(0)) }), DO0: set('v_s', N(4)) }),
    scr('comp_scr_align', { ALIGN: '2' }, { TEXT: B('text_join', {}, { ADD0: T('Score '), ADD1: get('v_sc') }, { itemCount: 2 }), ROW: N(1) }),
    scr('comp_scr_align', { ALIGN: '0' }, { TEXT: T(''), ROW: N(2) }),
    scr('comp_scr_icon', { ICON: '9' }, { ROW: B('math_arithmetic', { OP: 'MINUS' }, { A: N(2), B: B('logic_ternary', {}, { IF: cmp('GT', get('v_s'), N(0)), THEN: N(1), ELSE: N(0) }) }), COL: N(2) }),
    at(T('#'), get('v_o'), 2),
    B('controls_if', {}, {
      IF0: B('logic_operation', { OP: 'AND' }, { A: cmp('EQ', get('v_o'), N(2)), B: cmp('EQ', get('v_s'), N(0)) }),
      DO0: lose,
    }),
    B('controls_if', {}, { IF0: cmp('GT', get('v_s'), N(0)), DO0: set('v_s', B('math_arithmetic', { OP: 'MINUS' }, { A: get('v_s'), B: N(1) })) }),
    set('v_o', B('math_arithmetic', { OP: 'MINUS' }, { A: get('v_o'), B: N(1) })),
    B('controls_if', {}, { IF0: cmp('LT', get('v_o'), N(1)), DO0: seq(set('v_o', B('math_random_int', {}, { FROM: N(16), TO: N(22) })), set('v_sc', B('math_arithmetic', { OP: 'ADD' }, { A: get('v_sc'), B: N(1) }))) }),
    B('arduino_delay', {}, { MS: N(180) }),
  );
  const setup = seq(scr('comp_scr_anim', { ANIM: '4' }, { TEXT: T('GO !'), MS: N(2000) }), set('v_o', N(16)));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: v },
    circuit: [
      { id: 'saute', type: 'button', pin: 2, color: 'green' },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/** Mini-game: catch the falling apples on an 8×8 LED matrix with two buttons. */
export function pommesProject(): Project {
  const v = [{ name: 'panier', id: 'v_p' }, { name: 'pommeX', id: 'v_x' }, { name: 'pommeY', id: 'v_y' }, { name: 'score', id: 'v_sc' }];
  const mx = (type: string, f: any = {}, i: Record<string, Blk> = {}) => B(type, P('matrice', f), i);
  const add = (id: string, n: number) => set(id, B('math_arithmetic', { OP: n > 0 ? 'ADD' : 'MINUS' }, { A: get(id), B: N(Math.abs(n)) }));
  const loop = seq(
    B('controls_if', {}, { IF0: B('logic_operation', { OP: 'AND' }, { A: B('comp_button', P('gauche')), B: cmp('GT', get('v_p'), N(1)) }), DO0: add('v_p', -1) }),
    B('controls_if', {}, { IF0: B('logic_operation', { OP: 'AND' }, { A: B('comp_button', P('droite')), B: cmp('LT', get('v_p'), N(7)) }), DO0: add('v_p', 1) }),
    add('v_y', 1),
    B('controls_if', {}, {
      IF0: cmp('EQ', get('v_y'), N(8)),
      DO0: seq(
        B('controls_if', {}, {
          IF0: B('logic_operation', { OP: 'AND' }, { A: cmp('GTE', get('v_x'), get('v_p')), B: cmp('LTE', get('v_x'), B('math_arithmetic', { OP: 'ADD' }, { A: get('v_p'), B: N(1) })) }),
          DO0: seq(add('v_sc', 1), B('comp_tone', P('bip'), { FREQ: N(1200), DURATION: N(60) })),
          ELSE: seq(mx('comp_mx_scroll', { COLOR: '255,0,0' }, { TEXT: B('text_join', {}, { ADD0: T('Score '), ADD1: get('v_sc') }, { itemCount: 2 }), MS: N(80) }), set('v_sc', N(0))),
        }, { hasElse: true }),
        set('v_y', N(1)),
        set('v_x', B('math_random_int', {}, { FROM: N(1), TO: N(8) })),
      ),
    }),
    mx('comp_mx_clear'),
    mx('comp_mx_pixel', { COLOR: '255,0,0' }, { X: get('v_x'), Y: get('v_y') }),
    mx('comp_mx_pixel', { COLOR: '0,255,0' }, { X: get('v_p'), Y: N(8) }),
    mx('comp_mx_pixel', { COLOR: '0,255,0' }, { X: B('math_arithmetic', { OP: 'ADD' }, { A: get('v_p'), B: N(1) }), Y: N(8) }),
    B('arduino_delay', {}, { MS: N(220) }),
  );
  const setup = seq(set('v_p', N(4)), set('v_y', N(1)), set('v_x', N(4)), mx('comp_mx_anim', { ANIM: '2', COLOR: '0,255,0' }, { MS: N(1200) }));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] }, variables: v },
    circuit: [
      { id: 'gauche', type: 'button', pin: 2, color: 'blue' },
      { id: 'droite', type: 'button', pin: 3, color: 'yellow' },
      { id: 'bip', type: 'buzzer', name: 'Bip', pin: 8 },
      { id: 'matrice', type: 'strip', name: 'Matrice', count: 64, cols: 8 },
    ],
  };
}

export function telecommandeProject(): Project {
  const ifIs = (msg: string, ...blocks: Blk[]) => B('controls_if', {}, { IF0: B('comp_bt_is', P('tel'), { TEXT: T(msg) }), DO0: seq(...blocks) });
  const setup = B('comp_bt_send', P('tel'), { TEXT: T('Bonjour ! Envoie on ou off') });
  const loop = seq(
    ifIs('on', B('comp_led', P('led', { STATE: 'HIGH' }))),
    ifIs('off', B('comp_led', P('led', { STATE: 'LOW' }))),
    B('arduino_delay', {}, { MS: N(50) }),
  );
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, loop)] } },
    circuit: [
      { id: 'tel', type: 'bt', name: 'Téléphone' },
      { id: 'led', type: 'led', pin: 9, color: 'blue' },
    ],
  };
}

export function badgeProject(): Project {
  const led = (id: string, on: boolean) => B('comp_led', P(id, { STATE: on ? 'HIGH' : 'LOW' }));
  const wait = (ms: number) => B('arduino_delay', {}, { MS: N(ms) });
  const ok = seq(B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T('Bienvenue !'), ROW: N(2) }), led('verte', true), B('comp_servo', P('porte'), { ANGLE: N(90) }), B('comp_tone', P('bip'), { FREQ: N(1200), DURATION: N(150) }), wait(3000), B('comp_servo', P('porte'), { ANGLE: N(0) }), led('verte', false));
  const no = seq(B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T('Badge inconnu'), ROW: N(2) }), led('rouge', true), B('comp_tone', P('bip'), { FREQ: N(300), DURATION: N(600) }), wait(1500), led('rouge', false));
  const ev = { ...B('event_rfid', {}, { DO: seq(
    B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: B('comp_rfid_uid', P('lecteur')), ROW: N(1) }),
    B('controls_if', {}, { IF0: B('comp_rfid_is', P('lecteur'), { TEXT: T('A1 B2 C3 D4') }), DO0: ok, ELSE: no }, { hasElse: true }),
    B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T('Pose ton badge'), ROW: N(1) }),
    B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T(''), ROW: N(2) }),
  ) }), x: 20, y: 300 };
  const setup = seq(B('comp_servo', P('porte'), { ANGLE: N(0) }), B('comp_scr_align', P('ecran', { ALIGN: '1' }), { TEXT: T('Pose ton badge'), ROW: N(1) }));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [programme(setup, null), ev] } },
    circuit: [
      { id: 'lecteur', type: 'rfid', name: 'Lecteur' },
      { id: 'porte', type: 'servo', pin: 3 },
      { id: 'verte', type: 'led', pin: 4, color: 'green' },
      { id: 'rouge', type: 'led', pin: 5, color: 'red' },
      { id: 'bip', type: 'buzzer', pin: 8 },
      { id: 'ecran', type: 'lcd', name: 'Écran' },
    ],
  };
}

/* ---- Examples with the newer parts ---- */
const W = (ms: number) => B('arduino_delay', {}, { MS: N(ms) });
const cmpB = (op: string, a: Blk, b: Blk) => B('logic_compare', { OP: op }, { A: a, B: b });
const ifB = (cond: Blk, yes: Blk, no?: Blk) => B('controls_if', {}, { IF0: cond, DO0: yes, ...(no ? { ELSE: no } : {}) }, no ? { hasElse: true } : undefined);
const scrV = (scr: string, label: string, v: Blk, unit: string, row: number) => B('comp_scr_value', P(scr), { LABEL: T(label), VALUE: v, UNIT: T(unit), ROW: N(row) });
const scrT = (scr: string, text: string, row: number) => B('comp_scr_align', P(scr, { ALIGN: '1' }), { TEXT: T(text), ROW: N(row) });
const ws1 = (setup: Blk | null, loop: Blk | null, more: Blk[] = [], variables?: any[]) => ({ blocks: { languageVersion: 0, blocks: [programme(setup, loop), ...more] }, ...(variables ? { variables } : {}) });

export function compteur7Project(): Project {
  const n = get('v_n');
  const plus = { ...B('event_button', P('plus'), { DO: seq(set('v_n', B('math_arithmetic', { OP: 'ADD' }, { A: n, B: N(1) })), ifB(cmpB('GT', get('v_n'), N(9)), set('v_n', N(0))), B('comp_seg7_digit', P('chiffre'), { NUM: get('v_n') })) }), x: 20, y: 160 };
  const zero = { ...B('event_button', P('zero'), { DO: seq(set('v_n', N(0)), B('comp_seg7_digit', P('chiffre'), { NUM: N(0) })) }), x: 20, y: 330 };
  return {
    version: 1,
    workspace: ws1(B('comp_seg7_digit', P('chiffre'), { NUM: N(0) }), null, [plus, zero], [{ name: 'compteur', id: 'v_n' }]),
    circuit: [{ id: 'plus', type: 'button', name: '+1', color: 'green', pin: 2 }, { id: 'zero', type: 'button', name: 'Zéro', color: 'red', pin: 3 }, { id: 'chiffre', type: 'seg7', name: 'Chiffre' }],
  };
}
export function de7Project(): Project {
  const roll = { ...B('event_button', P('lancer'), { DO: B('controls_repeat_ext', {}, { TIMES: N(10), DO: seq(B('comp_seg7_digit', P('de'), { NUM: B('math_random_int', {}, { FROM: N(1), TO: N(6) }) }), W(70)) }) }), x: 20, y: 160 };
  return {
    version: 1,
    workspace: ws1(seq(B('arduino_random_seed'), B('comp_seg7_digit', P('de'), { NUM: N(1) })), null, [roll]),
    circuit: [{ id: 'lancer', type: 'button', name: 'Lancer', color: 'blue', pin: 2 }, { id: 'de', type: 'seg7', name: 'Dé' }],
  };
}
export function arrosageProject(): Project {
  const soil = () => B('comp_soil', P('terre'));
  const loop = seq(scrV('ecran', 'Terre', soil(), '%', 1), ifB(cmpB('LT', soil(), N(30)), seq(B('comp_relay', P('pompe', { STATE: 'HIGH' })), scrT('ecran', 'Arrosage...', 2)), seq(B('comp_relay', P('pompe', { STATE: 'LOW' })), scrT('ecran', 'Terre OK', 2))), W(500));
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'terre', type: 'soil', name: 'Terre' }, { id: 'pompe', type: 'relay', name: 'Pompe' }, { id: 'ecran', type: 'lcd', name: 'Écran' }] };
}
export function balanceProject(): Project {
  const loop = seq(scrV('ecran', 'Poids', B('comp_hx711', P('plateau')), 'g', 1), ifB(B('comp_button', P('tare')), seq(B('comp_hx711_tare', P('plateau')), scrT('ecran', 'Tare !', 2), W(600), scrT('ecran', '', 2))), W(200));
  return { version: 1, workspace: ws1(scrT('ecran', 'Balance', 2), loop), circuit: [{ id: 'plateau', type: 'hx711', name: 'Plateau' }, { id: 'tare', type: 'button', name: 'Tare', color: 'blue', pin: 2 }, { id: 'ecran', type: 'lcd', name: 'Écran' }] };
}
export function niveauProject(): Project {
  const tilt = (a: string) => B('comp_mpu_tilt', P('niveau', { AXIS: a }));
  const flat = (a: string) => B('logic_operation', { OP: 'AND' }, { A: cmpB('GT', tilt(a), N(-3)), B: cmpB('LT', tilt(a), N(3)) });
  const loop = seq(scrV('ecran', 'Av/Ar', tilt('P'), 'deg', 1), scrV('ecran', 'G/D', tilt('R'), 'deg', 2), ifB(B('logic_operation', { OP: 'AND' }, { A: flat('P'), B: flat('R') }), B('comp_led', P('ok', { STATE: 'HIGH' })), B('comp_led', P('ok', { STATE: 'LOW' }))), W(200));
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'niveau', type: 'mpu', name: 'Niveau' }, { id: 'ok', type: 'led', name: 'À plat', color: 'green', pin: 4 }, { id: 'ecran', type: 'lcd', name: 'Écran' }] };
}
export function fenetreProject(): Project {
  const loop = seq(ifB(cmpB('GT', B('comp_rain', P('pluie')), N(30)), B('comp_servo', P('fenetre'), { ANGLE: N(0) }), B('comp_servo', P('fenetre'), { ANGLE: N(90) })), W(300));
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'pluie', type: 'rain', name: 'Pluie' }, { id: 'fenetre', type: 'servo', name: 'Fenêtre', pin: 9 }] };
}
export function thermoProject(): Project {
  const loop = seq(B('comp_scr_chart', P('ecran', { STYLE: '0' }), { VALUE: B('comp_temp', P('thermo')), MIN: N(0), MAX: N(40), TITLE: T('Temperature'), UNIT: T('C') }), W(500));
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'thermo', type: 'temp', name: 'Thermomètre', pin: 14 }, { id: 'ecran', type: 'oled', name: 'Écran' }] };
}
export function carillonProject(): Project {
  const ring = { ...B('event_button', P('sonnette'), { DO: seq(B('comp_led', P('lampe', { STATE: 'HIGH' })), B('music_play', { NOTES: 'mi5:4 do5:4 ré5:4 sol:2 - sol:4 ré5:4 mi5:4 do5:2', PART: 'bip' }, { TEMPO: N(140) }), B('comp_led', P('lampe', { STATE: 'LOW' }))) }), x: 20, y: 120 };
  return { version: 1, workspace: ws1(null, null, [ring]), circuit: [{ id: 'sonnette', type: 'button', name: 'Sonnette', color: 'yellow', pin: 2 }, { id: 'bip', type: 'buzzer', name: 'Haut-parleur', pin: 8 }, { id: 'lampe', type: 'led', name: 'Lampe', color: 'yellow', pin: 4 }] };
}

export function maisonProject(): Project {
  const setup = seq(B('wifi_connect', { SSID: 'MaBox', PASS: 'motdepasse' }), B('web_start', { TITLE: 'Ma maison' }));
  const show = (name: string, v: Blk) => B('web_value', { LABEL: name }, { VALUE: v });
  const weather = (WHAT: string) => B('net_weather', { WHAT, CITY: 'Paris' });
  const line = (row: number, text: Blk) => B('comp_scr_align', P('oled', { ALIGN: '0' }), { TEXT: text, ROW: N(row) });
  const loop = seq(
    show('Salon', B('comp_temp', P('thermo'))), show('Dehors', weather('0')), show('Ciel', weather('4')),
    line(1, B('wifi_time')),
    line(3, B('text_join', {}, { ADD0: T('Salon : '), ADD1: B('comp_temp', P('thermo')), ADD2: T(' °C') }, { itemCount: 3 })),
    line(5, B('text_join', {}, { ADD0: T('Dehors : '), ADD1: weather('0'), ADD2: T(' °C') }, { itemCount: 3 })),
    line(7, weather('4')), W(500),
  );
  const at = (b: Blk, y: number): Blk => ({ ...b, x: 660, y });
  const lamp = at(B('web_on_change', { LABEL: 'Lampe' }, { DO: B('comp_led_pwm', P('lampe'), { VALUE: B('web_read', { LABEL: 'Lampe' }) }) }), 20);
  const off = at(B('web_on_button', { LABEL: 'Tout éteindre' }, { DO: seq(show('Lampe', N(0)), B('comp_led_pwm', P('lampe'), { VALUE: N(0) })) }), 130);
  const w = (a: string, b: string, color: string) => ({ id: 'w' + a, a, b, color });
  return {
    version: 1, workspace: ws1(setup, loop, [lamp, off]),
    web: { title: 'Ma maison', theme: 2, items: [
      { kind: 'gauge', name: 'Salon', min: 0, max: 40, unit: '°C', color: '#e8912d', half: true }, { kind: 'gauge', name: 'Dehors', min: -10, max: 40, unit: '°C', color: '#14a3a8', half: true },
      { kind: 'value', name: 'Ciel' }, { kind: 'slider', name: 'Lampe', min: 0, max: 100, unit: '%', color: '#e8912d' }, { kind: 'button', name: 'Tout éteindre', color: '#6b7280' },
    ] },
    circuit: {
      version: 2, board: 'esp32',
      parts: [
        { id: 'lampe', type: 'led', name: 'Lampe', color: 'yellow', x: -130, y: 10 }, { id: 'r1', type: 'resistor', value: 100, x: -111, y: 72 },
        { id: 'thermo', type: 'temp', name: 'Thermomètre', x: -190, y: 230 }, { id: 'oled', type: 'oled', name: 'Écran', x: 190, y: 40 },
      ],
      wires: [
        w('lampe:A', 'r1:1', '#c9a400'), w('r1:2', 'uno:D13', '#c9a400'), w('lampe:C', 'uno:GND.2', '#2b2b2b'),
        w('thermo:VCC', 'uno:3V3', '#d9342b'), w('thermo:GND', 'uno:GND.1', '#2b2b2b'), w('thermo:OUT', 'uno:D34', '#2e9e4f'),
        w('oled:VCC', 'uno:3V3', '#d9342b'), w('oled:GND', 'uno:GND.1', '#2b2b2b'), w('oled:SDA', 'uno:D21', '#1e6fd9'), w('oled:SCL', 'uno:D22', '#e07b00'),
      ],
    },
  };
}

/* ---- Projects for the house, games and decoration ---- */
const A2 = (op: string, a: Blk, b: Blk) => B('math_arithmetic', { OP: op }, { A: a, B: b });
const both = (op: string, a: Blk, b: Blk) => B('logic_operation', { OP: op }, { A: a, B: b });
const inc = (id: string, n = 1) => B('math_change', { VAR: { id } }, { DELTA: N(n) });
const rnd = (a: number, b: number) => B('math_random_int', {}, { FROM: N(a), TO: N(b) });
const btn = (id: string) => B('comp_button', P(id));
const led = (id: string, on: boolean) => B('comp_led', P(id, { STATE: on ? 'HIGH' : 'LOW' }));
const relay = (id: string, on: boolean) => B('comp_relay', P(id, { STATE: on ? 'HIGH' : 'LOW' }));
const beep = (freq: number, ms: number) => B('comp_tone', P('bip'), { FREQ: N(freq), DURATION: N(ms) });
const times = (n: number, body: Blk) => B('controls_repeat_ext', {}, { TIMES: N(n), DO: body });
const until = (cond: Blk) => B('controls_whileUntil', { MODE: 'UNTIL' }, { BOOL: cond, DO: W(5) });
const onPress = (id: string, y: number, ...body: Blk[]) => ({ ...B('event_button', P(id), { DO: seq(...body) }), x: 660, y });
const fx = (part: string, FX: string, COLOR: string, ms: number, PX = '1', ZONE = 'tout') => B('comp_fx_run', P(part, { FX, PX, ZONE, DIR: '-', COLOR }), { MS: N(ms) });
const texts = (id: string, values: string) => B('liste_texte_remplir', { LIST: { id }, VALUES: values });
const textAt = (id: string, i: Blk) => B('liste_texte_get', { LIST: { id } }, { INDEX: i });
const line = (scr: string, row: number, text: Blk) => B('comp_scr_align', P(scr, { ALIGN: '1' }), { TEXT: text, ROW: N(row) });
const vars = (...names: string[]) => names.map((name) => ({ name, id: 'v_' + name }));
const BIP = { id: 'bip', type: 'buzzer', name: 'Buzzer', pin: 8 }, LCD = { id: 'ecran', type: 'lcd', name: 'Écran' }, SEG = { id: 'aff', type: 'tm1637', name: 'Afficheur' };
const button = (id: string, name: string, color: string, pin: number) => ({ id, type: 'button', name, color, pin });

export function minuteurProject(): Project {
  const show = () => B('comp_tm_clock', P('aff'), { A: get('v_minutes'), B: N(0) });
  return {
    version: 1,
    workspace: ws1(
      seq(set('v_minutes', N(3)), show()),
      ifB(B('comp_seg_end', P('aff')), times(6, seq(beep(1500, 150), W(250)))),
      [
        onPress('plus', 20, inc('v_minutes'), ifB(cmp('GT', get('v_minutes'), N(15)), set('v_minutes', N(1))), show()),
        onPress('depart', 260, beep(900, 80), B('comp_seg_timer', P('aff'), { MIN: get('v_minutes'), SEC: N(0) })),
      ], vars('minutes'),
    ),
    circuit: [button('plus', '+1 minute', 'blue', 2), button('depart', 'Départ', 'green', 3), BIP, SEG],
  };
}

export function reveilProject(): Project {
  const now = (WHAT: string) => B('comp_rtc', P('horloge', { WHAT }));
  const sameTime = both('AND', cmp('EQ', now('2'), get('v_heure')), cmp('EQ', now('1'), get('v_minute')));
  const loop = seq(
    line('ecran', 1, B('comp_rtc_text', P('horloge'))),
    line('ecran', 2, join(T('Réveil '), get('v_heure'), T(' h '), get('v_minute'))),
    ifB(sameTime, ifB(cmp('EQ', get('v_arrete'), N(0)), seq(beep(1200, 100), W(150), beep(1600, 100))), set('v_arrete', N(0))),
    ifB(btn('stop'), set('v_arrete', N(1))),
    W(150),
  );
  return {
    version: 1,
    workspace: ws1(seq(set('v_heure', N(7)), set('v_minute', N(30)), set('v_arrete', N(0))), loop, [
      onPress('heures', 20, inc('v_heure'), ifB(cmp('GT', get('v_heure'), N(23)), set('v_heure', N(0)))),
      onPress('minutes', 220, inc('v_minute', 5), ifB(cmp('GT', get('v_minute'), N(59)), set('v_minute', N(0)))),
    ], vars('heure', 'minute', 'arrete')),
    circuit: [{ id: 'horloge', type: 'rtc', name: 'Horloge' }, button('heures', 'Heure +', 'blue', 2), button('minutes', 'Minute +', 'yellow', 3), button('stop', 'Stop', 'red', 4), BIP, LCD],
  };
}

export function coffreProject(): Project {
  const door = (a: number) => B('comp_servo', P('porte'), { ANGLE: N(a) });
  const open = seq(line('ecran', 1, T('Ouvert !')), line('ecran', 2, T('')), led('vert', true), beep(1200, 150), door(90), W(4000), door(0), led('vert', false));
  const no = seq(line('ecran', 1, T('Code faux')), line('ecran', 2, T('')), led('rouge', true), beep(250, 600), W(1500), led('rouge', false));
  const loop = seq(
    B('comp_scr_ask_keys', P('ecran', { PAD: 'clavier', KIND: 'h', VAR: { id: 't_code' } }), { LABEL: T('Code puis #'), MAX: N(4) }),
    ifB(cmp('EQ', B('texte_get', { VAR: { id: 't_code' } }), T('2580')), open, no),
  );
  return {
    version: 1,
    workspace: ws1(door(0), loop, [], [{ name: 'code', id: 't_code', type: 'Texte' }]),
    circuit: [{ id: 'clavier', type: 'keypad', name: 'Clavier' }, { id: 'porte', type: 'servo', name: 'Porte' }, { id: 'vert', type: 'led', name: 'Ouvert', color: 'green' }, { id: 'rouge', type: 'led', name: 'Refusé', color: 'red' }, { ...BIP, pin: undefined }, LCD],
  };
}

export function parkingProject(): Project {
  const near = () => cmp('LT', B('comp_distance', P('capteur')), N(20));
  const bar = (a: number) => B('comp_servo', P('barriere'), { ANGLE: N(a) });
  const enter = seq(inc('v_places', -1), led('rouge', false), led('vert', true), bar(90), W(1500), until(cmp('GT', B('comp_distance', P('capteur')), N(20))), W(500), bar(0), led('vert', false), led('rouge', true));
  const loop = seq(
    scrV('ecran', 'Places', get('v_places'), '', 1),
    ifB(cmp('GT', get('v_places'), N(0)), seq(scrT('ecran', 'Bienvenue', 2), ifB(near(), enter)), scrT('ecran', 'Complet', 2)),
    W(200),
  );
  return {
    version: 1,
    workspace: ws1(seq(set('v_places', N(5)), bar(0), led('rouge', true)), loop, [onPress('sortie', 20, ifB(cmp('LT', get('v_places'), N(5)), inc('v_places')))], vars('places')),
    circuit: [{ id: 'capteur', type: 'ultrasonic', name: 'Capteur', sensor: 80 }, { id: 'barriere', type: 'servo', name: 'Barrière', pin: 9 }, { id: 'vert', type: 'led', name: 'Passe', color: 'green', pin: 4 }, { id: 'rouge', type: 'led', name: 'Stop', color: 'red', pin: 5 }, button('sortie', 'Une voiture sort', 'blue', 2), LCD],
  };
}

export function thermostatProject(): Project {
  const loop = seq(
    set('v_piece', B('math_round', { OP: 'ROUND' }, { NUM: B('comp_temp', P('thermo')) })),
    set('v_voulu', A2('ADD', N(15), B('math_round', { OP: 'ROUND' }, { NUM: A2('DIVIDE', B('comp_pot', P('molette')), N(102)) }))),
    scrV('ecran', 'Piece', get('v_piece'), 'C', 1),
    scrV('ecran', 'Voulu', get('v_voulu'), 'C', 2),
    // one degree between « on » and « off », so that the heater does not switch all the time
    ifB(cmp('LT', get('v_piece'), get('v_voulu')), seq(relay('chauffage', true), led('voyant', true))),
    ifB(cmp('GT', get('v_piece'), get('v_voulu')), seq(relay('chauffage', false), led('voyant', false))),
    W(300),
  );
  return {
    version: 1, workspace: ws1(null, loop, [], vars('piece', 'voulu')),
    circuit: [{ id: 'thermo', type: 'temp', name: 'Thermomètre', sensor: 14 }, { id: 'molette', type: 'pot', name: 'Réglage' }, { id: 'chauffage', type: 'relay', name: 'Chauffage' }, { id: 'voyant', type: 'led', name: 'Voyant', color: 'orange', pin: 4 }, LCD],
  };
}

export function incendieProject(): Project {
  const loop = seq(
    ifB(cmp('GT', B('comp_flame', P('flamme')), N(40)), seq(fx('ruban', 'gyrophare', '255,0,0', 90), relay('pompe', true), beep(1400, 120), W(120), beep(900, 120)), relay('pompe', false)),
    W(120),
  );
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'flamme', type: 'flame', name: 'Détecteur' }, { id: 'pompe', type: 'relay', name: 'Pompe' }, BIP, { id: 'ruban', type: 'strip', name: 'Gyrophare', count: 16 }] };
}

export function antivolProject(): Project {
  const tilted = (AXIS: string) => cmp('GT', B('math_single', { OP: 'ABS' }, { NUM: B('comp_mpu_tilt', P('capteur', { AXIS })) }), N(25));
  const loop = seq(
    ifB(both('AND', cmp('EQ', get('v_arme'), N(1)), both('OR', tilted('P'), tilted('R'))), times(10, seq(beep(1500, 120), W(130), beep(1000, 120), W(130)))),
    W(100),
  );
  return {
    version: 1,
    workspace: ws1(set('v_arme', N(0)), loop, [onPress('cle', 20, ifB(cmp('EQ', get('v_arme'), N(0)), seq(W(2000), set('v_arme', N(1)), led('voyant', true)), seq(set('v_arme', N(0)), led('voyant', false))))], vars('arme')),
    circuit: [{ id: 'capteur', type: 'mpu', name: 'Capteur' }, button('cle', 'Armer', 'red', 2), { id: 'voyant', type: 'led', name: 'Armé', color: 'red', pin: 4 }, BIP],
  };
}

export function journalProject(): Project {
  const dht = (WHAT: string) => B('comp_dht', P('meteo', { WHAT }));
  const loop = seq(
    scrV('ecran', 'Temp', dht('T'), 'C', 1), scrV('ecran', 'Hum', dht('H'), '%', 2),
    B('comp_sd_csv', P('carte'), { FILE: T('mesures.csv'), A: dht('T'), B: dht('H') }),
    led('voyant', true), W(200), led('voyant', false), W(4800),
  );
  return { version: 1, workspace: ws1(null, loop), circuit: [{ id: 'meteo', type: 'dht', name: 'Météo' }, { id: 'carte', type: 'sd', name: 'Carte SD' }, { id: 'voyant', type: 'led', name: 'Enregistre', color: 'green', pin: 4 }, LCD] };
}

export function thermo7Project(): Project {
  const n = (WHAT: string, DEC: string, UNIT: string) => B('comp_seg_number', P('aff', { DEC, PAD: '0', UNIT, BIG: '0' }), { NUM: B('comp_dht', P('meteo', { WHAT })) });
  return { version: 1, workspace: ws1(null, seq(n('T', '0', '°C'), W(3000), n('H', '0', 'h'), W(2000))), circuit: [{ id: 'meteo', type: 'dht', name: 'Météo' }, SEG] };
}

export function chemineeProject(): Project {
  return {
    version: 1, workspace: ws1(null, seq(ifB(cmp('LT', B('comp_light', P('lumiere')), N(40)), fx('matrice', 'feu', '255,110,0', 90)), W(100))),
    circuit: [{ id: 'lumiere', type: 'light', name: 'Lumière', sensor: 20 }, { id: 'matrice', type: 'strip', name: 'Feu', count: 64, cols: 8 }],
  };
}

export function guirlandeProject(): Project {
  const modes: [string, string, number][] = [['rayures', '255,0,0', 120], ['etoiles', '255,200,0', 130], ['vaetvient', '0,255,0', 60], ['clignote', '0,60,255', 500]];
  return {
    version: 1,
    workspace: ws1(set('v_mode', N(1)), seq(...modes.map(([n, c, ms], i) => ifB(cmp('EQ', get('v_mode'), N(i + 1)), fx('ruban', n, c, ms))), W(20)), [
      onPress('mode', 20, inc('v_mode'), ifB(cmp('GT', get('v_mode'), N(4)), set('v_mode', N(1)))),
      onPress('chanson', 220, B('music_play', { PART: 'bip', NOTES: 'mi:8 mi:8 mi:4 mi:8 mi:8 mi:4 mi:8 sol:8 do:8 ré:8 mi:2' }, { TEMPO: N(180) })),
    ], vars('mode')),
    circuit: [button('mode', 'Changer', 'blue', 2), button('chanson', 'Vive le vent', 'red', 3), BIP, { id: 'ruban', type: 'strip', name: 'Guirlande', count: 16 }],
  };
}

/** Fixed colours only: writing to the strip stops the interrupts, and an animated one would lose keys of the remote. */
export function ambianceProject(): Project {
  const keys: [string, string][] = [['0x68', '0,0,0'], ['0x30', '255,0,0'], ['0x18', '0,255,0'], ['0x7A', '0,0,255'], ['0x10', '255,60,0'], ['0x38', '255,0,120'], ['0x5A', '255,255,255']];
  const fill = (COLOR: string) => B('comp_strip_fill', P('ruban', { COLOR }));
  return {
    version: 1,
    workspace: ws1(fill('255,60,0'), seq(...keys.map(([KEY, c]) => ifB(B('comp_ir_key', P('recepteur', { KEY })), fill(c))), W(20))),
    circuit: [{ id: 'recepteur', type: 'ir', name: 'Télécommande' }, { id: 'ruban', type: 'strip', name: 'Lampe', count: 16 }],
  };
}

export function vumetreProject(): Project {
  const color = (c: string) => B('comp_strip_pixel', P('ruban', { COLOR: c }), { N: get('v_i') });
  const loop = seq(
    set('v_niveau', B('math_round', { OP: 'ROUND' }, { NUM: A2('DIVIDE', B('comp_sound', P('micro')), N(6)) })),
    forLoop('v_i', N(1), N(16), ifB(cmp('GT', get('v_i'), get('v_niveau')), color('0,0,0'), ifB(cmp('GT', get('v_i'), N(13)), color('255,0,0'), ifB(cmp('GT', get('v_i'), N(9)), color('255,60,0'), color('0,255,0'))))),
    W(30),
  );
  return { version: 1, workspace: ws1(null, loop, [], vars('niveau', 'i')), circuit: [{ id: 'micro', type: 'sound', name: 'Micro', sensor: 65 }, { id: 'ruban', type: 'strip', name: 'Barre', count: 16 }] };
}

export function scoreProject(): Project {
  const show = () => B('comp_seg_score', P('aff'), { A: get('v_rouges'), B: get('v_bleus') });
  return {
    version: 1,
    workspace: ws1(seq(set('v_rouges', N(0)), set('v_bleus', N(0)), show()), null, [
      onPress('rouge', 20, inc('v_rouges'), show(), beep(900, 80)),
      onPress('bleu', 200, inc('v_bleus'), show(), beep(1200, 80)),
      onPress('zero', 380, set('v_rouges', N(0)), set('v_bleus', N(0)), show(), beep(400, 300)),
    ], vars('rouges', 'bleus')),
    circuit: [button('rouge', 'Rouges +1', 'red', 2), button('bleu', 'Bleus +1', 'blue', 3), button('zero', 'Zéro', 'black', 4), BIP, SEG],
  };
}

export function duelProject(): Project {
  const show = () => B('comp_seg_score', P('aff'), { A: get('v_joueur1'), B: get('v_joueur2') });
  const win = (v: string, name: string) => ifB(cmp('EQ', get(v), N(5)), seq(B('comp_seg_text', P('aff', { ALIGN: '0' }), { TEXT: T(name), MS: N(300) }), times(4, seq(beep(1000, 120), W(150), beep(1500, 120), W(150))), W(1500), set('v_joueur1', N(0)), set('v_joueur2', N(0)), show()));
  const loop = seq(
    B('arduino_delay', {}, { MS: rnd(2000, 5000) }),
    led('signal', true), beep(1000, 60),
    until(both('OR', btn('j1'), btn('j2'))),
    ifB(btn('j1'), inc('v_joueur1'), inc('v_joueur2')),
    led('signal', false), show(),
    until(both('AND', B('logic_negate', {}, { BOOL: btn('j1') }), B('logic_negate', {}, { BOOL: btn('j2') }))),
    win('v_joueur1', 'J1'), win('v_joueur2', 'J2'),
  );
  return {
    version: 1,
    workspace: ws1(seq(B('arduino_random_seed'), set('v_joueur1', N(0)), set('v_joueur2', N(0)), show()), loop, [], vars('joueur1', 'joueur2')),
    circuit: [button('j1', 'Joueur 1', 'red', 2), button('j2', 'Joueur 2', 'blue', 3), { id: 'signal', type: 'led', name: 'Signal', color: 'green', pin: 4 }, BIP, SEG],
  };
}

export function bouleProject(): Project {
  const ask = () => seq(line('ecran', 3, T('Pose ta question')), line('ecran', 5, T('puis appuie')));
  const clear = () => B('comp_screen_clear', P('ecran'));
  return {
    version: 1,
    workspace: ws1(seq(B('arduino_random_seed'), texts('l_reponses', 'Oui !, Non, Peut-être, Bien sûr, Jamais, Demande encore'), ask()), null, [
      onPress('bouton', 20, clear(),
        B('comp_fx_play', P('ecran', { FX: 'spirale', PX: '4', ZONE: 'tout', DIR: '-', COLOR: '255,255,255' }), { MS: N(90), TIME: N(1500) }),
        line('ecran', 4, textAt('l_reponses', rnd(1, 6))), W(3000), clear(), ask()),
    ], [{ name: 'reponses', id: 'l_reponses', type: 'ListeTexte' }]),
    circuit: [button('bouton', 'Réponse', 'blue', 2), { id: 'ecran', type: 'oled', name: 'Boule' }],
  };
}

export function ciseauxProject(): Project {
  const ask = () => seq(line('ecran', 1, T('Pierre, feuille')), line('ecran', 2, T('ou ciseaux ?')));
  const result = B('math_modulo', {}, { DIVIDEND: A2('ADD', A2('MINUS', get('v_toi'), get('v_moi')), N(3)), DIVISOR: N(3) });
  const play = seq(
    set('v_moi', rnd(1, 3)),
    line('ecran', 1, join(T('Toi '), textAt('l_noms', get('v_toi')))),
    line('ecran', 2, join(T('Moi '), textAt('l_noms', get('v_moi')))),
    W(1800),
    set('v_resultat', result),
    line('ecran', 1, textAt('l_fins', A2('ADD', get('v_resultat'), N(1)))),
    ifB(cmp('EQ', get('v_resultat'), N(1)), seq(inc('v_score'), beep(1400, 200)), beep(400, 200)),
    line('ecran', 2, join(T('Victoires : '), get('v_score'))),
    W(1800), ask(),
  );
  const choose = (id: string, n: number) => ifB(btn(id), set('v_toi', N(n)));
  return {
    version: 1,
    workspace: ws1(
      seq(B('arduino_random_seed'), texts('l_noms', 'pierre, feuille, ciseaux'), texts('l_fins', 'Égalité, Tu gagnes !, Je gagne !'), set('v_score', N(0)), ask()),
      seq(set('v_toi', N(0)), choose('pierre', 1), choose('feuille', 2), choose('ciseaux', 3), ifB(cmp('GT', get('v_toi'), N(0)), play), W(20)),
      [], [...vars('toi', 'moi', 'resultat', 'score'), { name: 'noms', id: 'l_noms', type: 'ListeTexte' }, { name: 'fins', id: 'l_fins', type: 'ListeTexte' }],
    ),
    circuit: [button('pierre', 'Pierre', 'red', 2), button('feuille', 'Feuille', 'green', 3), button('ciseaux', 'Ciseaux', 'blue', 4), BIP, LCD],
  };
}

export function brasProject(): Project {
  const move = (v: string, AXIS: string) => set(v, B('math_constrain', {}, { VALUE: A2('ADD', get(v), B('math_round', { OP: 'ROUND' }, { NUM: A2('DIVIDE', B('comp_joy', P('manette', { AXIS })), N(20)) })), LOW: N(0), HIGH: N(180) }));
  const loop = seq(
    move('v_tourne', 'HORZ'), move('v_leve', 'VERT'),
    ifB(B('comp_joy_press', P('manette')), seq(set('v_tourne', N(90)), set('v_leve', N(90)))),
    B('comp_servo', P('base'), { ANGLE: get('v_tourne') }), B('comp_servo', P('bras'), { ANGLE: get('v_leve') }), W(20),
  );
  return {
    version: 1, workspace: ws1(seq(set('v_tourne', N(90)), set('v_leve', N(90))), loop, [], vars('tourne', 'leve')),
    circuit: [{ id: 'manette', type: 'joystick', name: 'Manette' }, { id: 'base', type: 'servo', name: 'Base', pin: 9 }, { id: 'bras', type: 'servo', name: 'Bras', pin: 10 }],
  };
}

export function tactileProject(): Project {
  const col = (c: string) => B('tft_color', { COLOR: c });
  const draw = (v: string, name: string, y: number, c: string) => {
    const one = (STATE: string) => B('comp_tft_button', P('ecran', { STATE }), { TEXT: T(name), X: N(20), Y: N(y), W: N(200), H: N(90), COLOR: col(c) });
    return ifB(cmp('EQ', get(v), N(1)), one('1'), one('0'));
  };
  const touch = (v: string, y: number, on: Blk, off: Blk, again: Blk) => ifB(
    B('comp_touch_zone', P('doigt'), { X: N(20), Y: N(y), W: N(200), H: N(90) }),
    seq(set(v, A2('MINUS', N(1), get(v))), ifB(cmp('EQ', get(v), N(1)), on, off), again, until(B('logic_negate', {}, { BOOL: B('comp_touch_pressed', P('doigt')) })), W(50)),
  );
  const lamp = () => draw('v_lampe', 'Lampe', 40, '0xFFE0'), fan = () => draw('v_ventilo', 'Ventilo', 170, '0x07FF');
  return {
    version: 1,
    workspace: ws1(
      seq(set('v_lampe', N(0)), set('v_ventilo', N(0)), B('comp_tft_clear', P('ecran'), { COLOR: col('0x0000') }), lamp(), fan()),
      seq(touch('v_lampe', 40, led('lampe', true), led('lampe', false), lamp()), touch('v_ventilo', 170, relay('ventilo', true), relay('ventilo', false), fan()), W(20)),
      [], vars('lampe', 'ventilo'),
    ),
    circuit: [{ id: 'ecran', type: 'tft', name: 'Écran couleur' }, { id: 'doigt', type: 'touch', name: 'Tactile' }, { id: 'lampe', type: 'led', name: 'Lampe', color: 'yellow' }, { id: 'ventilo', type: 'relay', name: 'Ventilo' }],
  };
}

export function sonnetteProject(): Project {
  const w = (a: string, b: string, color: string) => ({ id: 'w' + a, a, b, color });
  return {
    version: 1,
    workspace: ws1(B('wifi_connect', { SSID: 'MaBox', PASS: 'motdepasse' }), W(20), [
      onPress('sonnette', 20, led('lampe', true), beep(1300, 200), W(250), beep(1000, 400), B('net_notify', { TOPIC: 'mon-canal-secret-4821' }, { TEXT: T('On sonne à la porte !') }), W(1000), led('lampe', false)),
    ]),
    circuit: {
      version: 2, board: 'esp32',
      parts: [
        { id: 'sonnette', type: 'button', name: 'Sonnette', color: 'yellow', x: 260, y: 40 },
        { id: 'lampe', type: 'led', name: 'Lampe', color: 'green', x: 358, y: 40 }, { id: 'r1', type: 'resistor', value: 220, rot: 90, x: 428, y: 40 },
        { id: 'bip', type: 'buzzer', name: 'Buzzer', x: 470, y: 40 },
      ],
      wires: [
        w('sonnette:1.l', 'uno:D13', '#2e9e4f'), w('sonnette:2.r', 'uno:GND.1', '#2b2b2b'),
        w('lampe:A', 'r1:1', '#1e6fd9'), w('r1:2', 'uno:D14', '#e07b00'), w('lampe:C', 'uno:GND.1', '#2b2b2b'),
        w('bip:2', 'uno:D27', '#c9a400'), w('bip:1', 'uno:GND.1', '#2b2b2b'),
      ],
    },
  };
}

export const EXAMPLES: Record<string, { label: string; make: () => Project }> = {
  vide: { label: 'Nouveau projet vide', make: emptyProject },
  blink: { label: 'Exemple : clignotement', make: blinkProject },
  maison: { label: 'Exemple : maison connectée (ESP32, page web, météo)', make: maisonProject },
  feu: { label: 'Exemple : feu tricolore', make: feuProject },
  piano: { label: 'Exemple : piano 4 touches', make: pianoProject },
  de: { label: 'Exemple : dé électronique', make: deProject },
  servopot: { label: 'Exemple : servo et potentiomètre', make: servoPotProject },
  simon: { label: 'Exemple : jeu Simon', make: simonProject },
  radar: { label: 'Exemple : radar de recul (ultrason, LCD)', make: radarProject },
  evenements: { label: 'Exemple : compteur d’appuis (événements)', make: evenementsProject },
  courbes: { label: 'Exemple : textes, courbes et oscilloscope', make: courbesProject },
  musique: { label: 'Exemple : boîte à musique', make: musiqueProject },
  perroquet: { label: 'Exemple : perroquet (moniteur série)', make: perroquetProject },
  chrono: { label: 'Exemple : chrono de réflexe', make: chronoProject },
  ventilo: { label: 'Exemple : ventilateur automatique (DHT22, moteur)', make: ventiloProject },
  horloge: { label: 'Exemple : horloge (DS1307, LCD)', make: horlogeProject },
  veilleuse: { label: 'Exemple : veilleuse à détecteur (PIR, relais, ruban)', make: veilleuseProject },
  code: { label: 'Exemple : verrou au clavier (clavier, pas à pas)', make: codeProject },
  joystick: { label: 'Exemple : moteur au joystick', make: joystickProject },
  meteo: { label: 'Exemple : station météo (OLED, servo)', make: meteoProject },
  pages: { label: 'Exemple : station météo à pages (LCD, glissement)', make: pagesProject },
  tft: { label: 'Exemple : tableau de bord couleur (écran TFT)', make: tftProject },
  dino: { label: 'Mini-jeu : le dino qui saute (LCD, bouton)', make: dinoProject },
  pommes: { label: 'Mini-jeu : attrape les pommes (matrice 8×8, 2 boutons)', make: pommesProject },
  matrice: { label: 'Exemple : matrice de LEDs 8×8 (texte qui défile)', make: matriceProject },
  alarme: { label: 'Exemple : alarme gaz (capteur, LCD, buzzer)', make: alarmeProject },
  encodeur: { label: 'Exemple : volume à la molette (encodeur, LCD)', make: encodeurProject },
  menu: { label: 'Exemple : menu sur écran LCD (2 boutons, réglage)', make: menuProject },
  compteur7: { label: 'Exemple : compteur sur afficheur 7 segments (2 boutons)', make: compteur7Project },
  de7: { label: 'Exemple : dé sur afficheur 7 segments', make: de7Project },
  arrosage: { label: 'Exemple : arrosage automatique (humidité du sol, relais, LCD)', make: arrosageProject },
  balance: { label: 'Exemple : balance de cuisine (HX711, LCD, tare)', make: balanceProject },
  niveau: { label: 'Exemple : niveau à bulle (MPU6050, LCD, LED)', make: niveauProject },
  fenetre: { label: 'Exemple : fenêtre qui se ferme quand il pleut (pluie, servo)', make: fenetreProject },
  thermo: { label: 'Exemple : courbe de température (OLED)', make: thermoProject },
  carillon: { label: 'Exemple : sonnette à mélodie (bouton, buzzer)', make: carillonProject },
  badge: { label: 'Exemple : porte à badge (RFID RC522, servo, LCD)', make: badgeProject },
  telecommande: { label: 'Exemple : LED pilotée par Bluetooth (HC-05)', make: telecommandeProject },
  minuteur: { label: 'Exemple : minuteur de cuisine (afficheur 4 chiffres, buzzer)', make: minuteurProject },
  reveil: { label: 'Exemple : réveil qui se règle (horloge, LCD, 3 boutons)', make: reveilProject },
  coffre: { label: 'Exemple : coffre-fort à code secret (clavier, servo, LCD)', make: coffreProject },
  parking: { label: 'Exemple : barrière de parking (ultrason, servo, LCD)', make: parkingProject },
  thermostat: { label: 'Exemple : thermostat du chauffage (température, relais, LCD)', make: thermostatProject },
  incendie: { label: 'Exemple : alarme incendie (flamme, pompe, gyrophare)', make: incendieProject },
  antivol: { label: 'Exemple : antivol qui sonne si on le penche (MPU6050, buzzer)', make: antivolProject },
  journal: { label: 'Exemple : journal de température (DHT22, carte SD, LCD)', make: journalProject },
  thermo7: { label: 'Exemple : thermomètre à chiffres (DHT22, afficheur 4 chiffres)', make: thermo7Project },
  sonnette: { label: 'Exemple : sonnette qui prévient ton téléphone (ESP32, Wi-Fi)', make: sonnetteProject },
  cheminee: { label: 'Exemple : cheminée qui s’allume le soir (lumière, matrice 8×8)', make: chemineeProject },
  guirlande: { label: 'Exemple : guirlande de Noël (ruban LED, 2 boutons, musique)', make: guirlandeProject },
  ambiance: { label: 'Exemple : lampe de couleur à télécommande (infrarouge, ruban LED)', make: ambianceProject },
  vumetre: { label: 'Exemple : barre qui suit la musique (micro, ruban LED)', make: vumetreProject },
  score: { label: 'Exemple : tableau de score (afficheur 4 chiffres, 3 boutons)', make: scoreProject },
  bras: { label: 'Exemple : bras de robot à la manette (joystick, 2 servos)', make: brasProject },
  tactile: { label: 'Exemple : commandes tactiles (écran couleur, LED, relais)', make: tactileProject },
  duel: { label: 'Mini-jeu : duel de réflexes à deux (2 boutons, afficheur 4 chiffres)', make: duelProject },
  boule: { label: 'Mini-jeu : boule magique qui répond (OLED, bouton)', make: bouleProject },
  ciseaux: { label: 'Mini-jeu : pierre, feuille, ciseaux (LCD, 3 boutons)', make: ciseauxProject },
};
