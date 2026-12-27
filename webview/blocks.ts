import { libFlyout } from './blocklib';
import { defineGroup } from './groups';
import { tintProcedures } from './myblocks';
import { FX_COLORS, FX_DIRS, FX_NAMES, FX_PARTS, FX_SIZES, FX_ZONES } from './fx';
import { recipeItems } from './recipes';
import * as Blockly from 'blockly/core';
import { HUES } from './blocklook';
import { ASK_KINDS } from './screenplus';
import { segSize } from './segments';
import { lang, t, translateBlockJson } from './i18n';
import { symbolOptions } from './film';
const defineBlocks = (defs: any[]) => Blockly.defineBlocksWithJsonArray(translateBlockJson(defs));

import { LIST_SIZE, LIST_TYPE, TEXT_LIST_SIZE, TEXT_LIST_TYPE, TEXT_TYPE } from './blocktypes';
export { LIST_SIZE, LIST_TYPE, TEXT_LIST_SIZE, TEXT_LIST_TYPE, TEXT_TYPE };

const DIGITAL_PINS: [string, string][] = [];
/** The pins for an LED, each with the name of the LED wired on it (« 9 · Alarme »), so the LED is found by its name. */
function ledPinOptions(): [string, string][] {
  const leds = (state.sim?.leds ?? []) as { id: string; pin: number | null }[];
  const own = board.led === undefined ? null : pinName(board.led);
  const base: [string, string][] = onEsp() ? [...(own ? [[`${own} (intégrée)`, own.slice(1)] as [string, string]] : []), ...pinChoice(DIGITAL_PINS, 'all').call(undefined as any).filter((p) => p[0] !== own)] : [['13 (intégrée)', '13'], ...DIGITAL_PINS.filter((p) => p[0] !== '13')];
  return base.map(([label, value]) => {
    const led = leds.find((l) => l.pin !== null && pinNameOf(l.pin) === value);
    const part = led && state.circuit.parts.find((p) => p.id === led.id);
    return part ? [`${label} · ${state.label(part)}`, value] : [label, value];
  });
}
const pinNameOf = (n: number) => (onEsp() ? pinName(n).replace(/^D/, '') : n >= 100 ? 'A' + (n - 100) : String(n));
for (let i = 2; i <= 13; i++) DIGITAL_PINS.push([String(i), String(i)]);
for (let i = 0; i <= 5; i++) DIGITAL_PINS.push(['A' + i, 'A' + i]);
const ANALOG_PINS: [string, string][] = [0, 1, 2, 3, 4, 5].map((i) => ['A' + i, 'A' + i]);
const PWM_PINS: [string, string][] = ['3', '5', '6', '9', '10', '11'].map((p) => [p, p]);
/** The pins offered by the blocks: those of the board. A pin of another board stays readable. */
const pinChoice = (uno: [string, string][], kind: 'all' | 'analog') => function (this: Blockly.FieldDropdown): [string, string][] {
  if (!onEsp()) return uno;
  const list = boardPins().filter((n) => (kind === 'analog' ? n >= 100 : !board.analogOnly.includes(n))).map((n): [string, string] => [pinName(n), pinNameOf(n)]).sort((a, b) => Number(a[1]) - Number(b[1]));
  const cur = this?.getValue?.();
  return cur && !list.some(([, v]) => v === cur) ? [...list, [cur + ' ⚠', cur]] : list;
};

const C_ARDUINO = HUES.program;
/** The settings of the web page, by kind. */
const webOptions = (...kinds: WebKind[]) => function (this: Blockly.FieldDropdown): [string, string][] {
  const list = (state.web?.items ?? []).filter((i) => kinds.includes(i.kind)).map((i): [string, string] => [i.name, i.name]);
  const cur = this?.getValue?.();
  if (cur && !list.some(([, v]) => v === cur)) list.push([cur + ' ⚠', cur]);
  return list.length ? list : [['(à créer dans l’éditeur de page)', '']];
};
const C_OUT = HUES.out;
const C_IN = HUES.in;
const C_TIME = HUES.time;
const C_SERIAL = HUES.serial;
const C_SOUND = HUES.sound;
const C_DISPLAY = HUES.display;
const C_LIST = HUES.list;

defineBlocks([
  {
    type: 'arduino_programme',
    message0: 'au démarrage %1 %2',
    args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'SETUP' }],
    message1: 'répéter indéfiniment %1 %2',
    args1: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'LOOP' }],
    colour: C_ARDUINO,
    tooltip: 'Le programme principal : « au démarrage » s’exécute une fois, puis « répéter indéfiniment » tourne en boucle.',
    deletable: false,
  },
  // ---- Sorties
  {
    type: 'arduino_led',
    message0: '%1 la LED broche %2',
    args0: [
      { type: 'field_dropdown', name: 'STATE', options: [['allumer', 'HIGH'], ['éteindre', 'LOW']] },
      { type: 'field_dropdown', name: 'PIN', options: ledPinOptions },
    ],
    previousStatement: null, nextStatement: null, colour: C_OUT,
    tooltip: 'Allume ou éteint une LED (la broche est configurée en sortie automatiquement). Si la LED a un nom dans le montage, il s’affiche à côté de la broche.',
  },
  {
    type: 'arduino_digital_write',
    message0: 'mettre la broche %1 à %2',
    args0: [
      { type: 'input_value', name: 'PIN', check: 'Number' },
      { type: 'field_dropdown', name: 'STATE', options: [['HAUT', 'HIGH'], ['BAS', 'LOW']] },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_OUT,
    tooltip: 'digitalWrite : la broche doit d’abord être configurée en sortie.',
  },
  {
    type: 'arduino_pin_mode',
    message0: 'configurer la broche %1 en %2',
    args0: [
      { type: 'input_value', name: 'PIN', check: 'Number' },
      { type: 'field_dropdown', name: 'MODE', options: [['sortie', 'OUTPUT'], ['entrée (bouton)', 'INPUT_PULLUP'], ['entrée simple', 'INPUT']] },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_OUT,
    tooltip: 'pinMode. « entrée (bouton) » active la résistance de tirage : un bouton relié au GND se lit BAS quand il est appuyé.',
  },
  {
    type: 'arduino_analog_write',
    message0: 'intensité broche %1 à %2 (0-255)',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: pinChoice(PWM_PINS, 'all') },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_OUT,
    tooltip: 'analogWrite (PWM) : fait varier la luminosité d’une LED ou la vitesse d’un moteur.',
  },
  {
    type: 'arduino_pin_number',
    message0: 'broche %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: pinChoice(DIGITAL_PINS, 'all') }],
    output: 'Number', colour: C_OUT,
  },
  // ---- Entrées
  {
    type: 'arduino_button',
    message0: 'bouton broche %1 appuyé ?',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: pinChoice(DIGITAL_PINS, 'all') }],
    output: 'Boolean', colour: C_IN,
    tooltip: 'Vrai quand le bouton (relié entre la broche et GND) est appuyé.',
  },
  {
    type: 'arduino_button_var',
    message0: 'bouton sur la broche %1 appuyé ?',
    args0: [{ type: 'input_value', name: 'PIN', check: 'Number' }],
    inputsInline: true, output: 'Boolean', colour: C_IN,
    tooltip: 'Comme « bouton appuyé », mais la broche peut venir d’une variable (configure-la en entrée (bouton)).',
  },
  {
    type: 'arduino_digital_read',
    message0: 'lire la broche %1',
    args0: [{ type: 'input_value', name: 'PIN', check: 'Number' }],
    inputsInline: true, output: 'Boolean', colour: C_IN,
    tooltip: 'digitalRead : vrai si la broche est à l’état HAUT.',
  },
  {
    type: 'arduino_analog_read',
    message0: 'valeur analogique %1 (0-1023)',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: pinChoice(ANALOG_PINS, 'analog') }],
    output: 'Number', colour: C_IN,
    tooltip: 'analogRead : lit une tension (potentiomètre, capteur de lumière…).',
  },
  // ---- Temps
  {
    type: 'arduino_delay',
    message0: 'attendre %1 ms',
    args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TIME,
    tooltip: '1000 ms = 1 seconde.',
  },
  {
    type: 'arduino_sequence',
    message0: 'en même temps que le reste %1 %2',
    args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }],
    previousStatement: null, nextStatement: null, colour: C_TIME,
    tooltip: 'Les blocs s’enchaînent à leur rythme, mais les « attendre » posés ici ne bloquent pas le reste du programme : les boutons répondent tout de suite. (Un « attendre » rangé dans un « si » ou une boucle bloque encore.)',
  },
  {
    type: 'arduino_sleep',
    message0: 'dormir %1 secondes (économie de pile)',
    args0: [{ type: 'input_value', name: 'S', check: 'Number' }],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TIME,
    tooltip: 'Met la carte en veille profonde : elle consomme beaucoup moins, puis repart toute seule. Pendant ce temps rien ne marche (boutons, écran…), et « temps écoulé » ne compte pas le sommeil. Sur une Uno, la carte elle-même garde environ 30 mA (puce USB, régulateur, LED ON).',
  },
  {
    type: 'arduino_millis',
    message0: 'temps écoulé (ms)',
    output: 'Number', colour: C_TIME,
    tooltip: 'millis() : millisecondes depuis le démarrage.',
  },
  {
    type: 'arduino_random_seed',
    message0: 'mélanger le hasard',
    previousStatement: null, nextStatement: null, colour: C_TIME,
    tooltip: 'À mettre au démarrage pour que les nombres aléatoires changent à chaque partie.',
  },
  // ---- Son
  {
    type: 'arduino_tone',
    message0: 'jouer note %1 Hz sur broche %2',
    args0: [
      { type: 'input_value', name: 'FREQ', check: 'Number' },
      { type: 'field_dropdown', name: 'PIN', options: pinChoice(DIGITAL_PINS, 'all') },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_SOUND,
    tooltip: 'tone : joue un son continu sur un buzzer jusqu’à « arrêter le son ».',
  },
  {
    type: 'arduino_tone_duration',
    message0: 'jouer note %1 Hz pendant %2 ms sur broche %3',
    args0: [
      { type: 'input_value', name: 'FREQ', check: 'Number' },
      { type: 'input_value', name: 'DURATION', check: 'Number' },
      { type: 'field_dropdown', name: 'PIN', options: pinChoice(DIGITAL_PINS, 'all') },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_SOUND,
    tooltip: 'Joue un son puis attend la fin de la note.',
  },
  {
    type: 'arduino_no_tone',
    message0: 'arrêter le son broche %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: pinChoice(DIGITAL_PINS, 'all') }],
    previousStatement: null, nextStatement: null, colour: C_SOUND,
  },
  {
    type: 'arduino_note',
    message0: 'note %1',
    args0: [{
      type: 'field_dropdown', name: 'NOTE', options: [
        ['Do', '262'], ['Ré', '294'], ['Mi', '330'], ['Fa', '349'], ['Sol', '392'], ['La', '440'], ['Si', '494'], ['Do aigu', '523'],
      ],
    }],
    output: 'Number', colour: C_SOUND,
  },
  // ---- Série
  {
    type: 'arduino_serial_print',
    message0: 'afficher dans le moniteur série %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_SERIAL,
    tooltip: 'Serial.println (9600 bauds).',
  },
  {
    type: 'serial_plot',
    message0: '📈 tracer les courbes %1 = %2 %3 = %4 %5 = %6',
    args0: [
      { type: 'field_input', name: 'N1', text: 'temp' }, { type: 'input_value', name: 'V1', check: 'Number' },
      { type: 'field_input', name: 'N2', text: '' }, { type: 'input_value', name: 'V2', check: 'Number' },
      { type: 'field_input', name: 'N3', text: '' }, { type: 'input_value', name: 'V3', check: 'Number' },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_SERIAL,
    tooltip: 'Envoie jusqu’à 3 valeurs avec leur nom (laisse un nom vide pour ne pas l’envoyer) : les courbes se dessinent dans « Moniteur série › Courbes », et sur la vraie carte dans Outils › Traceur série de l’Arduino IDE.',
  },
  // ---- Afficheur
  {
    type: 'arduino_display_setup',
    message0: 'afficheur 2 chiffres (74HC595) : données %1 horloge %2 verrou %3',
    args0: [
      { type: 'field_dropdown', name: 'DATA', options: pinChoice(DIGITAL_PINS, 'all') },
      { type: 'field_dropdown', name: 'CLOCK', options: pinChoice(DIGITAL_PINS, 'all') },
      { type: 'field_dropdown', name: 'LATCH', options: pinChoice(DIGITAL_PINS, 'all') },
    ],
    previousStatement: null, nextStatement: null, colour: C_DISPLAY,
    tooltip: 'Déclare un afficheur 7 segments à 2 chiffres piloté par deux registres 74HC595 chaînés. À mettre au démarrage.',
  },
  {
    type: 'arduino_display_number',
    message0: 'afficher le nombre %1 sur l’afficheur',
    args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_DISPLAY,
    tooltip: 'Affiche un nombre de 0 à 99.',
  },
  {
    type: 'arduino_display_text',
    message0: 'afficher « -- » sur l’afficheur',
    previousStatement: null, nextStatement: null, colour: C_DISPLAY,
  },
  // ---- Listes
  {
    type: 'liste_remplir',
    message0: 'remplir la liste %1 avec %2',
    args0: [
      { type: 'field_variable', name: 'LIST', variable: 'maListe', variableTypes: [LIST_TYPE], defaultType: LIST_TYPE },
      { type: 'field_input', name: 'VALUES', text: '1, 2, 3' },
    ],
    previousStatement: null, nextStatement: null, colour: C_LIST,
    tooltip: 'Met des nombres séparés par des virgules dans la liste (à partir de l’élément n°1).',
  },
  {
    type: 'liste_set',
    message0: 'mettre l’élément n° %1 de %2 à %3',
    args0: [
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      { type: 'field_variable', name: 'LIST', variable: 'maListe', variableTypes: [LIST_TYPE], defaultType: LIST_TYPE },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_LIST,
    tooltip: `Les éléments vont de 1 à ${LIST_SIZE}.`,
  },
  {
    type: 'liste_get',
    message0: 'élément n° %1 de %2',
    args0: [
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      { type: 'field_variable', name: 'LIST', variable: 'maListe', variableTypes: [LIST_TYPE], defaultType: LIST_TYPE },
    ],
    inputsInline: true, output: 'Number', colour: C_LIST,
  },
]);

/* Toolbox ------------------------------------------------------------ */

// « 21,5 » typed in a number field: Blockly removes the comma (→ 215); here it is the decimal mark, and it is shown so
{
  const proto = Blockly.FieldNumber.prototype as any;
  const check = proto.doClassValidation_;
  proto.doClassValidation_ = function (v: unknown) {
    return check.call(this, typeof v === 'string' ? v.replace(/^([^,]*),([^,]*)$/, '$1.$2') : v);
  };
  if (lang === 'fr') {
    const text = proto.getText_;
    const comma = (f: any) => String(f.getValue()).replace('.', ',');
    proto.getText_ = function () {
      return text.call(this) ?? comma(this);
    };
    proto.getEditorText_ = function () {
      return comma(this);
    };
  }
}
const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });

export const toolbox = translateBlockJson({
  kind: 'categoryToolbox',
  contents: [
    { kind: 'category', name: 'Mon montage', colour: HUES.comp, custom: 'MONTAGE' },
    { kind: 'category', name: 'Modèles', colour: HUES.model, custom: 'MODELES' },
    { kind: 'category', name: 'Ma bibliothèque', colour: HUES.list, custom: 'BIBLIO' },
    { kind: 'category', name: 'Bibliothèques', colour: HUES.cpp, custom: 'LIBS' },
    { kind: 'sep' },
    {
      kind: 'category', name: 'Sorties', colour: C_OUT, contents: [
        { kind: 'block', type: 'arduino_led' },
        { kind: 'block', type: 'arduino_analog_write', inputs: { VALUE: num(128) } },
        { kind: 'block', type: 'arduino_pin_mode', inputs: { PIN: num(9) } },
        { kind: 'block', type: 'arduino_digital_write', inputs: { PIN: num(9) } },
        { kind: 'block', type: 'arduino_pin_number' },
      ],
    },
    {
      kind: 'category', name: 'Entrées', colour: C_IN, contents: [
        { kind: 'block', type: 'arduino_button' },
        { kind: 'block', type: 'arduino_button_var', inputs: { PIN: num(2) } },
        { kind: 'block', type: 'arduino_analog_read' },
        { kind: 'block', type: 'arduino_digital_read', inputs: { PIN: num(2) } },
      ],
    },
    {
      kind: 'category', name: 'Temps', colour: C_TIME, contents: [
        { kind: 'block', type: 'event_every', inputs: { MS: num(500) } },
        { kind: 'block', type: 'chrono_start' },
        { kind: 'block', type: 'chrono_value' },
        { kind: 'block', type: 'timer_start', inputs: { S: num(10) } },
        { kind: 'block', type: 'timer_done' },
        { kind: 'block', type: 'timer_left' },
        { kind: 'block', type: 'arduino_delay', inputs: { MS: num(1000) } },
        { kind: 'block', type: 'arduino_sequence', inputs: { DO: { block: { type: 'arduino_delay', inputs: { MS: num(500) } } } } },
        { kind: 'block', type: 'arduino_sleep', inputs: { S: num(8) } },
        { kind: 'block', type: 'arduino_millis' },
        { kind: 'block', type: 'arduino_random_seed' },
      ],
    },
    {
      kind: 'category', name: 'Son', colour: C_SOUND, contents: [
        { kind: 'block', type: 'arduino_tone_duration', inputs: { FREQ: { shadow: { type: 'arduino_note' } }, DURATION: num(300) }, fields: { PIN: '8' } },
        { kind: 'block', type: 'arduino_tone', inputs: { FREQ: num(440) }, fields: { PIN: '8' } },
        { kind: 'block', type: 'arduino_no_tone', fields: { PIN: '8' } },
        { kind: 'block', type: 'arduino_note' },
      ],
    },
    {
      kind: 'category', name: 'Afficheur', colour: C_DISPLAY, contents: [
        { kind: 'block', type: 'arduino_display_setup', fields: { DATA: 'A1', CLOCK: 'A2', LATCH: 'A3' } },
        { kind: 'block', type: 'arduino_display_number', inputs: { NUM: num(42) } },
        { kind: 'block', type: 'arduino_display_text' },
      ],
    },
    {
      kind: 'category', name: 'Moniteur série', colour: C_SERIAL, contents: [
        { kind: 'block', type: 'arduino_serial_print', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Bonjour !' } } } } },
        { kind: 'block', type: 'serial_plot', inputs: { V1: num(0), V2: num(0), V3: num(0) } },
        { kind: 'block', type: 'event_serial' },
        { kind: 'block', type: 'serial_received' },
        { kind: 'block', type: 'serial_text' },
        { kind: 'block', type: 'serial_number' },
      ],
    },
    {
      kind: 'category', name: 'Wi-Fi (ESP32, ESP8266)', colour: HUES.comp, contents: [
        { kind: 'label', text: 'Pour une carte ESP32 ou ESP8266 (Carte › Modèle de carte)' },
        { kind: 'block', type: 'wifi_portal' }, { kind: 'block', type: 'wifi_connect' }, { kind: 'block', type: 'wifi_create' }, { kind: 'block', type: 'wifi_ok' }, { kind: 'block', type: 'wifi_ip' }, { kind: 'block', type: 'ota_start' },
        { kind: 'label', text: 'Page web' },
        { kind: 'button', text: '🎨 Éditeur de page web', callbackKey: 'webEditor' },
        { kind: 'block', type: 'web_start' }, { kind: 'block', type: 'web_value', inputs: { VALUE: num(0) } }, { kind: 'block', type: 'web_on_button' },
        { kind: 'block', type: 'web_on_change' }, { kind: 'block', type: 'web_read' }, { kind: 'block', type: 'web_on' }, { kind: 'block', type: 'web_color' },
        { kind: 'label', text: 'Internet' },
        { kind: 'block', type: 'wifi_time' }, { kind: 'block', type: 'net_weather' }, { kind: 'block', type: 'net_get' },
        { kind: 'block', type: 'net_notify', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Il y a quelqu’un !' } } } } },
        { kind: 'label', text: 'Entre deux cartes ESP (sans box)' },
        { kind: 'block', type: 'now_start' }, { kind: 'block', type: 'now_send', inputs: { VALUE: num(1) } }, { kind: 'block', type: 'now_on' },
        { kind: 'block', type: 'now_value' }, { kind: 'block', type: 'now_text' }, { kind: 'block', type: 'now_age' },
        { kind: 'label', text: 'Bluetooth' },
        { kind: 'block', type: 'bt_start' }, { kind: 'block', type: 'event_bt' }, { kind: 'block', type: 'comp_bt_text' }, { kind: 'block', type: 'comp_bt_number' },
        { kind: 'block', type: 'comp_bt_is', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'on' } } } } }, { kind: 'block', type: 'comp_bt_send', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Bonjour' } } } } },
      ],
    },
    { kind: 'sep' },
    {
      kind: 'category', name: 'Logique', categorystyle: 'logic_category', contents: [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' },
        { kind: 'block', type: 'logic_ternary' },
      ],
    },
    {
      kind: 'category', name: 'Boucles', categorystyle: 'loop_category', contents: [
        { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: num(10) } },
        { kind: 'block', type: 'controls_whileUntil' },
        { kind: 'block', type: 'controls_for', inputs: { FROM: num(1), TO: num(10), BY: num(1) } },
        { kind: 'block', type: 'controls_flow_statements' },
      ],
    },
    {
      kind: 'category', name: 'Maths', categorystyle: 'math_category', contents: [
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'math_arithmetic', inputs: { A: num(1), B: num(1) } },
        { kind: 'block', type: 'math_random_int', inputs: { FROM: num(1), TO: num(6) } },
        { kind: 'block', type: 'math_modulo', inputs: { DIVIDEND: num(10), DIVISOR: num(3) } },
        { kind: 'block', type: 'math_round', inputs: { NUM: num(3.6) } },
        { kind: 'block', type: 'math_single', inputs: { NUM: num(9) } },
        { kind: 'block', type: 'math_constrain', inputs: { VALUE: num(50), LOW: num(0), HIGH: num(100) } },
        { kind: 'block', type: 'math_trig', inputs: { NUM: num(45) } },
        { kind: 'block', type: 'math_map', inputs: { VALUE: num(512), FROM_LOW: num(0), FROM_HIGH: num(1023), TO_LOW: num(0), TO_HIGH: num(255) } },
      ],
    },
    {
      kind: 'category', name: 'Texte', categorystyle: 'text_category', custom: 'TEXTES',
    },
    { kind: 'category', name: 'Variables', categorystyle: 'variable_category', custom: 'VARIABLE' },
    { kind: 'category', name: 'Listes', colour: C_LIST, custom: 'LISTES' },
    { kind: 'category', name: 'Groupes', colour: '#66717f', contents: [{ kind: 'block', type: 'groupe_blocs' }] },
    { kind: 'category', name: 'Fonctions', categorystyle: 'procedure_category', custom: 'PROCEDURE' },
    { kind: 'category', name: 'Tests', colour: HUES.test, contents: [
      { kind: 'button', text: '✅ Vérifier l’écran tout seul', callbackKey: 'screenTests' },
      { kind: 'block', type: 'test_egal', inputs: { VALUE: num(0), EXPECTED: num(0) } },
    ] },
  ],
});

export function registerListCategory(ws: Blockly.WorkspaceSvg) {
  ws.registerButtonCallback('CREER_LISTE', (button) => {
    Blockly.Variables.createVariableButtonHandler(button.getTargetWorkspace(), undefined, LIST_TYPE);
  });
  // Variables: a number (also with decimals) or a text, the same blocks
  ws.registerButtonCallback('CREATE_VARIABLE', (button) => Blockly.Variables.createVariableButtonHandler(button.getTargetWorkspace()));
  ws.registerToolboxCategoryCallback('VARIABLE', (workspace) => {
    const items: any[] = [{ kind: 'button', text: Blockly.Msg['NEW_VARIABLE'], callbackKey: 'CREATE_VARIABLE' }];
    const vars = workspace.getVariablesOfType('').sort(Blockly.VariableModel.compareByName);
    if (!vars.length) return items;
    const v = { VAR: { id: workspace.getVariablesOfType('').slice(-1)[0].getId() } };
    items.push(
      { kind: 'label', text: t('Un nombre, avec ou sans virgule') },
      { kind: 'block', type: 'variables_set', fields: v, inputs: { VALUE: num(0) }, gap: 8 },
      { kind: 'block', type: 'math_change', fields: v, inputs: { DELTA: num(1) }, gap: 24 },
      { kind: 'label', text: t('Ou un texte') },
      { kind: 'block', type: 'variables_set', fields: v, inputs: { VALUE: { shadow: { type: 'text', fields: { TEXT: 'Bonjour' } } } }, gap: 24 },
      ...vars.map((x) => ({ kind: 'block', type: 'variables_get', fields: { VAR: { id: x.getId() } }, gap: 8 })),
    );
    return items;
  });
  ws.registerToolboxCategoryCallback('LISTES', (workspace) => {
    const items: any[] = [{ kind: 'button', text: t('Créer une liste…'), callbackKey: 'CREER_LISTE' }];
    const lists = workspace.getVariablesOfType(LIST_TYPE);
    if (lists.length) {
      const v = { LIST: { id: lists[lists.length - 1].getId() } };
      items.push(
        { kind: 'block', type: 'liste_remplir', fields: v },
        { kind: 'block', type: 'liste_set', fields: v, inputs: { INDEX: num(1), VALUE: num(0) } },
        { kind: 'block', type: 'liste_get', fields: v, inputs: { INDEX: num(1) } },
      );
    }
    return items;
  });
  // Text: values, text variables and lists of texts
  ws.registerButtonCallback('CREER_TEXTE', (button) => Blockly.Variables.createVariableButtonHandler(button.getTargetWorkspace(), undefined, TEXT_TYPE));
  ws.registerButtonCallback('CREER_LISTE_TEXTE', (button) => Blockly.Variables.createVariableButtonHandler(button.getTargetWorkspace(), undefined, TEXT_LIST_TYPE));
  ws.registerToolboxCategoryCallback('TEXTES', (workspace) => {
    const txt = (v: string) => ({ shadow: { type: 'text', fields: { TEXT: v } } });
    const items: any[] = [
      { kind: 'block', type: 'text' },
      { kind: 'block', type: 'text_join' },
      { kind: 'block', type: 'texte_length', inputs: { TEXT: txt('Bonjour') } },
      { kind: 'block', type: 'texte_contains', inputs: { TEXT: txt('Bonjour'), PART: txt('jour') } },
      { kind: 'block', type: 'texte_upper', inputs: { TEXT: txt('Bonjour') } },
      { kind: 'block', type: 'texte_number', inputs: { TEXT: txt('42') } },
      { kind: 'block', type: 'texte_decimales', inputs: { NUM: num(21.5) } },
      { kind: 'button', text: t('Créer une variable texte…'), callbackKey: 'CREER_TEXTE' },
    ];
    const vars = workspace.getVariablesOfType(TEXT_TYPE);
    if (vars.length) {
      const v = { VAR: { id: vars[vars.length - 1].getId() } };
      items.push(
        { kind: 'block', type: 'texte_set', fields: v, inputs: { VALUE: txt('Bonjour') } },
        { kind: 'block', type: 'texte_append', fields: v, inputs: { VALUE: txt(' !') } },
        { kind: 'block', type: 'texte_get', fields: v },
      );
    }
    items.push({ kind: 'button', text: t('Créer une liste de textes…'), callbackKey: 'CREER_LISTE_TEXTE' });
    const lists = workspace.getVariablesOfType(TEXT_LIST_TYPE);
    if (lists.length) {
      const v = { LIST: { id: lists[lists.length - 1].getId() } };
      items.push(
        { kind: 'block', type: 'liste_texte_remplir', fields: v },
        { kind: 'block', type: 'liste_texte_set', fields: v, inputs: { INDEX: num(1), VALUE: txt('rouge') } },
        { kind: 'block', type: 'liste_texte_get', fields: v, inputs: { INDEX: num(1) } },
      );
    }
    items.push({ kind: 'block', type: 'arduino_raw', fields: { CODE: 'Serial.println(millis());' } });
    return items;
  });
}

const C_TEXT = HUES.text;
defineBlocks([
  { type: 'texte_set', message0: 'mettre le texte %1 à %2', args0: [{ type: 'field_variable', name: 'VAR', variable: 'monTexte', variableTypes: [TEXT_TYPE], defaultType: TEXT_TYPE }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TEXT },
  { type: 'texte_append', message0: 'ajouter %2 à la fin de %1', args0: [{ type: 'field_variable', name: 'VAR', variable: 'monTexte', variableTypes: [TEXT_TYPE], defaultType: TEXT_TYPE }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TEXT },
  { type: 'texte_get', message0: '%1', args0: [{ type: 'field_variable', name: 'VAR', variable: 'monTexte', variableTypes: [TEXT_TYPE], defaultType: TEXT_TYPE }], output: 'String', colour: C_TEXT },
  { type: 'texte_length', message0: 'longueur de %1', args0: [{ type: 'input_value', name: 'TEXT' }], output: 'Number', colour: C_TEXT, tooltip: 'Le nombre de lettres.' },
  { type: 'texte_contains', message0: '%1 contient %2 ?', args0: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'PART' }], inputsInline: true, output: 'Boolean', colour: C_TEXT },
  { type: 'texte_upper', message0: '%1 en majuscules', args0: [{ type: 'input_value', name: 'TEXT' }], output: 'String', colour: C_TEXT },
  { type: 'texte_decimales', message0: '%1 avec %2 décimale(s)', args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }, { type: 'field_dropdown', name: 'N', options: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] }], inputsInline: true, output: 'String', colour: C_TEXT, tooltip: 'Pour afficher un nombre à virgule : 21,5 avec 2 décimales donne « 21,50 ».' },
  { type: 'texte_number', message0: 'nombre dans le texte %1', args0: [{ type: 'input_value', name: 'TEXT' }], output: 'Number', colour: C_TEXT, tooltip: '« 42 » → 42, « 2,5 » → 2,5. 0 si ce n’est pas un nombre.' },
  { type: 'liste_texte_remplir', message0: 'remplir la liste %1 avec %2', args0: [{ type: 'field_variable', name: 'LIST', variable: 'mesTextes', variableTypes: [TEXT_LIST_TYPE], defaultType: TEXT_LIST_TYPE }, { type: 'field_input', name: 'VALUES', text: 'rouge, vert, bleu' }], previousStatement: null, nextStatement: null, colour: C_TEXT, tooltip: `Textes séparés par des virgules (${TEXT_LIST_SIZE} au plus).` },
  { type: 'liste_texte_set', message0: 'mettre l’élément n° %1 de %2 à %3', args0: [{ type: 'input_value', name: 'INDEX', check: 'Number' }, { type: 'field_variable', name: 'LIST', variable: 'mesTextes', variableTypes: [TEXT_LIST_TYPE], defaultType: TEXT_LIST_TYPE }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TEXT },
  { type: 'liste_texte_get', message0: 'élément n° %1 de %2', args0: [{ type: 'input_value', name: 'INDEX', check: 'Number' }, { type: 'field_variable', name: 'LIST', variable: 'mesTextes', variableTypes: [TEXT_LIST_TYPE], defaultType: TEXT_LIST_TYPE }], inputsInline: true, output: 'String', colour: C_TEXT },
]);

/* ------------------------------------------------------------------ */
/* Blocks that use a component of the circuit by its name             */
/* ------------------------------------------------------------------ */
import { state } from './state';
import './segedit';
import type { WebKind } from './webpage';
import { WEATHER } from './netgen';
import { board, boardPins, onEsp, pinName } from './boards';
import { blockItems, pageScreens, allScreens } from './menus';
import type { PartType } from './circuit';

const C_COMP = HUES.comp;

function partOptions(...types: PartType[]): () => [string, string][] {
  return Object.assign((): [string, string][] => {
    const list = state.circuit.parts.filter((p) => types.includes(p.type)).map((p) => [state.label(p), p.id] as [string, string]);
    if (!list.length && onEsp() && types[0] === 'bt') return [['l’ESP32', '']]; // the Bluetooth of the board
    return list.length ? list : [[t('(ajoute-le au montage)'), '']] as [string, string][];
  }, { types });
}
function lcdAnimOptions(): [string, string][] {
  return state.lcdAnims.length ? state.lcdAnims.map((a) => [a.name, a.id] as [string, string]) : [['(crée une animation LCD)', '']];
}
function drawingOptions(): [string, string][] {
  return state.drawings.length ? state.drawings.map((d) => [d.name, d.id] as [string, string]) : [[t('(crée un dessin)'), '']];
}
const RGB_COLORS: [string, string][] = [
  ['rouge', '255,0,0'], ['vert', '0,255,0'], ['bleu', '0,0,255'], ['jaune', '255,180,0'], ['violet', '160,0,255'],
  ['cyan', '0,255,255'], ['orange', '255,60,0'], ['rose', '255,0,120'], ['blanc', '255,255,255'], ['éteint', '0,0,0'],
];

/** A menu of colours that also accepts the colours of the project (« nuancier »): any 0xRRRR of 16 bits. */
class FieldColour565 extends Blockly.FieldDropdown {
  static fromJson(o: any) {
    return new this(o.options);
  }
  getOptions(cache?: boolean) {
    const base = super.getOptions(cache) as [string, string][], own = new Map(state.swatches.map((s) => [s.c, s.n]));
    const out = base.map(([n, v]) => [own.get(v) ?? n, v] as [string, string]);
    for (const [c, n] of own) if (!out.some((o) => o[1] === c)) out.push([n, c]);
    const v = this.getValue?.();
    if (v && !out.some((o) => o[1] === v)) out.push([v, v]);
    return out;
  }
  protected doClassValidation_(v?: string): any {
    return /^0x[0-9A-F]{4}$/.test(String(v)) ? v : super.doClassValidation_(v as string);
  }
}
/** The symbols of the project, by id of their definition (which may be loaded after the block). */
class FieldSymbol extends Blockly.FieldDropdown {
  static fromJson() {
    return new this([['?', '']]);
  }
  getOptions() {
    const l = symbolOptions(this.getSourceBlock()?.workspace), v = this.getValue?.();
    return v && !l.some((o) => o[1] === v) ? [...l, ['?', v] as [string, string]] : l;
  }
  protected doClassValidation_(v?: string): any {
    return typeof v === 'string' ? v : null;
  }
}
Blockly.fieldRegistry.register('field_symbol', FieldSymbol as any);
Blockly.fieldRegistry.register('field_colour565', FieldColour565 as any);
interface CompDef { type: string; msg: string; part: PartType[]; args?: any[]; output?: string | null; tooltip?: string }
export const TFT_COLORS: [string, string][] = [['noir', '0x0000'], ['blanc', '0xFFFF'], ['rouge', '0xF800'], ['vert', '0x07E0'], ['bleu', '0x001F'], ['jaune', '0xFFE0'], ['orange', '0xFD20'], ['cyan', '0x07FF'], ['magenta', '0xF81F'], ['violet', '0x780F'], ['rose', '0xFE19'], ['gris', '0x8410']];
defineBlocks([
  { type: 'tft_color', message0: 'couleur %1', args0: [{ type: 'field_colour565', name: 'COLOR', options: TFT_COLORS }], output: 'Number', colour: HUES.comp, tooltip: 'Une couleur toute prête pour l’écran couleur.' },
  { type: 'tft_rgb', message0: 'couleur rouge %1 vert %2 bleu %3 (0-255)', args0: [{ type: 'input_value', name: 'R', check: 'Number' }, { type: 'input_value', name: 'G', check: 'Number' }, { type: 'input_value', name: 'B', check: 'Number' }], inputsInline: true, output: 'Number', colour: HUES.comp, tooltip: 'Mélange ta propre couleur.' },
]);
const IR_KEYS: [string, string][] = [['⏻ marche', '0xA2'], ['menu', '0xE2'], ['test', '0x22'], ['+', '0x02'], ['↩ retour', '0xC2'], ['⏮ précédent', '0xE0'], ['▶ lecture', '0xA8'], ['⏭ suivant', '0x90'], ['−', '0x98'], ['C', '0xB0'], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n): [string, string] => [String(n), '0x' + [0x68, 0x30, 0x18, 0x7a, 0x10, 0x38, 0x5a, 0x42, 0x4a, 0x52][n].toString(16).toUpperCase().padStart(2, '0')])];
/** Ready-made animations, then the user's own: LCD animations and animated OLED drawings. */
function scrAnimOptions(): [string, string][] {
  return [
    ['barre de chargement', '0'], ['points qui défilent…', '1'], ['roue qui tourne', '2'], ['va-et-vient', '3'], ['compte à rebours 3-2-1', '4'], ['texte qui clignote', '5'],
    ...state.lcdAnims.map((a): [string, string] => ['🔤 ' + a.name + ' (LCD)', 'lcd:' + a.id]),
    ...state.drawings.filter((d) => d.frames.length > 1).map((d): [string, string] => ['🎨 ' + d.name + ' (OLED)', 'oled:' + d.id]),
  ];
}
/** The user's sprites, of some kinds. */
function gameSpriteOptions(): [string, string][] {
  return [['forme simple', ''], ...state.sprites.filter((x) => x.screen === 'oled' || x.screen === 'tft').map((x): [string, string] => [`${x.name} (${x.screen.toUpperCase()})`, x.id])];
}
function fontOptions(): [string, string][] {
  const list = state.fonts.map((f): [string, string] => [`${f.name} (${f.w}×${f.h})`, f.id]);
  return list.length ? list : [['(dessine une police : Écrans › Dessiner › Mes polices)', '']];
}
function photoOptions(): [string, string][] {
  const list = state.photos.map((p): [string, string] => [`${p.name} (${p.w}×${p.h})`, p.id]);
  return list.length ? list : [['(ajoute une photo : Écrans › Photo vers écran)', '']];
}
function spriteOptions(kinds?: string[], grey = false): [string, string][] {
  const list = state.sprites.filter((s) => (!kinds || kinds.includes(s.kind)) && (!grey || s.grey)).map((s): [string, string] => [`${s.name} (${s.screen.toUpperCase()})`, s.id]);
  return list.length ? list : [['(dessine un sprite : 👾 Sprites)', '']];
}
const FX_ARGS = [
  { type: 'field_dropdown', name: 'FX', options: FX_NAMES }, { type: 'field_dropdown', name: 'PX', options: FX_SIZES }, { type: 'field_dropdown', name: 'ZONE', options: FX_ZONES },
  { type: 'field_dropdown', name: 'DIR', options: FX_DIRS }, { type: 'field_dropdown', name: 'COLOR', options: FX_COLORS }, { type: 'input_value', name: 'MS', check: 'Number' },
];
const ALIGNS: [string, string][] = [['à gauche', '0'], ['au centre', '1'], ['à droite', '2']];
const MX_COLORS: [string, string][] = [['rouge', '255,0,0'], ['vert', '0,255,0'], ['bleu', '0,0,255'], ['jaune', '255,180,0'], ['blanc', '255,255,255'], ['violet', '160,0,255'], ['éteint', '0,0,0']];
const ICONS: [string, string][] = [['thermomètre', '0'], ['pile', '1'], ['wifi', '2'], ['cloche', '3'], ['cadenas', '4'], ['cœur', '5'], ['note', '6'], ['sablier', '7'], ['coche', '8'], ['sourire', '9'], ['flamme', '10'], ['flocon', '11'], ['goutte', '12'], ['alerte', '13'], ['soleil', '14']];
export const TITLE_COLORS: [string, string][] = [['bleu', '0x001F'], ['cyan', '0x07FF'], ['vert', '0x07E0'], ['jaune', '0xFFE0'], ['orange', '0xFD20'], ['rouge', '0xF800'], ['violet', '0x780F'], ['blanc', '0xFFFF'], ['gris', '0x4208']];
export const ICONS_OR_NOT: [string, string][] = [['sans icône', '-1'], ...ICONS];
const firstIcon = (v: string): [string, string][] => [...ICONS.filter((i) => i[1] === v), ['sans icône', '-1'], ...ICONS.filter((i) => i[1] !== v)];
const REACT_FX: [string, string][] = [['clignote', '1'], ['change de couleur (négatif sur un OLED)', '2'], ['clignote en couleur', '3'], ['ne change pas', '0']];
defineBlocks([
  { type: 'comp_scr_page', message0: 'page %1 %2', args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Une page : les blocs qui l’écrivent.' },
  { type: 'comp_scr_item', message0: 'choix %1 %2 %3', args0: [{ type: 'field_input', name: 'TITLE', text: 'Jouer' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Un choix du menu : les blocs à faire quand on le valide.' },
]);
defineBlocks([
  { type: 'qr_wifi', message0: 'connexion au Wi-Fi %1 mot de passe %2', args0: [{ type: 'field_input', name: 'SSID', text: 'MaBox' }, { type: 'field_input', name: 'PASS', text: 'motdepasse' }], output: 'String', colour: HUES.comp, tooltip: 'À mettre dans « QR code » : le téléphone qui le scanne se connecte à ce Wi-Fi.' },
  { type: 'qr_page', message0: 'adresse de la page web de la carte', output: 'String', colour: HUES.comp, tooltip: 'ESP32. À mettre dans « QR code » : le téléphone qui le scanne ouvre la page web de la carte (sur le même Wi-Fi).' },
]);
const DIM: PartType[] = ['lcd', 'oled', 'tm1637', 'ht16k33', 'max7219']; // screens whose light can change
const SEG: PartType[] = ['tm1637', 'ht16k33', 'max7219', 'seg4', 'display', 'seg7'];
defineBlocks([
  { type: 'film_val', message0: '⏱ %1 %2', args0: [{ type: 'field_film', name: 'KEYS', value: '0:0;1000:60' }, { type: 'field_dropdown', name: 'EASE', options: [['en douceur', '1'], ['régulier', '0']] }], output: 'Number', colour: HUES.comp, tooltip: 'Un nombre qui change avec le temps de la scène animée. Clique dessus pour ouvrir la ligne de temps.' },
  { type: 'film_on', message0: '⏱ %1 %2', args0: [{ type: 'field_dropdown', name: 'MODE', options: [['visible de', 'vu'], ['clignote de', 'blink']] }, { type: 'field_film', name: 'KEYS', value: '0-1000' }], output: 'Boolean', colour: HUES.comp, tooltip: 'Vrai pendant ce moment de la scène animée. Clique dessus pour ouvrir la ligne de temps.' },
  { type: 'ecran_symbole', message0: 'définir le symbole %1 %2 %3', args0: [{ type: 'field_input', name: 'NAME', text: 'météo' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.comp, tooltip: 'Ce que dessine le symbole, partout où il est posé.' },
]);
const COMP_BLOCKS: CompDef[] = [
  { type: 'comp_led', msg: '%2 %1', part: ['led'], args: [{ type: 'field_dropdown', name: 'STATE', options: [['allumer', 'HIGH'], ['éteindre', 'LOW']] }] },
  { type: 'comp_led_pwm', msg: 'intensité de %1 à %2 %', part: ['led'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }], tooltip: 'De 0 (éteinte) à 100 % (à fond). Marche sur les broches ~ (3, 5, 6, 9, 10, 11).' },
  { type: 'comp_button', msg: '%1 appuyé ?', part: ['button'], output: 'Boolean' },
  { type: 'comp_tone', msg: 'jouer note %2 Hz pendant %3 ms sur %1', part: ['buzzer'], args: [{ type: 'input_value', name: 'FREQ', check: 'Number' }, { type: 'input_value', name: 'DURATION', check: 'Number' }] },
  { type: 'comp_no_tone', msg: 'arrêter le son de %1', part: ['buzzer'] },
  { type: 'comp_pot', msg: 'valeur de %1 (0-1023)', part: ['pot'], output: 'Number' },
  { type: 'comp_pot_turn', msg: '%1 tourné d’un cran vers %2 ?', part: ['pot'], output: 'Boolean', args: [{ type: 'field_dropdown', name: 'DIR', options: [['la droite (+)', '1'], ['la gauche (−)', '-1']] }], tooltip: 'Vrai une fois chaque fois que le bouton tourne d’un cran (8 crans sur le tour). Pratique pour choisir dans un menu.' },
  { type: 'comp_servo_speed', msg: 'faire tourner %1 (servo 360°) à la vitesse %2 %', part: ['servo'], args: [{ type: 'input_value', name: 'SPEED', check: 'Number' }], tooltip: 'Pour un servo à rotation continue : de -100 (plein arrière) à 100 (plein avant), 0 = arrêt. Coche « rotation continue » sur le servo du montage.' },
  { type: 'comp_servo', msg: 'tourner %1 à %2 °', part: ['servo'], args: [{ type: 'input_value', name: 'ANGLE', check: 'Number' }], tooltip: 'De 0 à 180 degrés.' },
  { type: 'comp_distance', msg: 'distance mesurée par %1 (cm)', part: ['ultrasonic'], output: 'Number' },
  { type: 'comp_light', msg: 'lumière mesurée par %1 (%)', part: ['light'], output: 'Number', tooltip: '0 = noir complet, 100 = plein soleil.' },
  { type: 'comp_temp', msg: 'température mesurée par %1 (°C)', part: ['temp'], output: 'Number' },
  { type: 'comp_rgb', msg: 'mettre %1 en %2', part: ['rgb'], args: [{ type: 'field_dropdown', name: 'COLOR', options: RGB_COLORS }] },
  { type: 'comp_rgb_mix', msg: '%1 rouge %2 vert %3 bleu %4 (0-255)', part: ['rgb'], args: [{ type: 'input_value', name: 'R', check: 'Number' }, { type: 'input_value', name: 'G', check: 'Number' }, { type: 'input_value', name: 'B', check: 'Number' }] },
  { type: 'comp_display', msg: 'afficher le nombre %2 sur %1', part: ['display'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }] },
  { type: 'comp_screen_clear', msg: 'effacer %1', part: ['lcd', 'oled', 'tm1637', 'ht16k33', 'max7219'] },
  { type: 'comp_lcd_print', msg: 'écrire %2 sur %1 ligne %3 colonne %4', part: ['lcd'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }] },
  { type: 'comp_oled_print', msg: 'écrire %2 sur %1 ligne %3 colonne %4 %5', part: ['oled'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }, { type: 'field_dropdown', name: 'SIZE', options: [['petit', '1'], ['grand', '2']] }], tooltip: 'Petit : 8 lignes de 21 lettres. Grand : 4 lignes de 10 lettres.' },
  { type: 'comp_oled_draw', msg: 'afficher le dessin %2 image n° %3 sur %1', part: ['oled'], args: [{ type: 'field_dropdown', name: 'DRAWING', options: drawingOptions }, { type: 'input_value', name: 'FRAME', check: 'Number' }] },
  { type: 'comp_motor', msg: 'faire tourner %1 à %2 % vers %3', part: ['motor'], args: [{ type: 'input_value', name: 'SPEED', check: 'Number' }, { type: 'field_dropdown', name: 'DIR', options: [['l’avant', '1'], ['l’arrière', '-1']] }], tooltip: 'Vitesse de 0 à 100 %.' },
  { type: 'comp_motor_stop', msg: 'arrêter %1', part: ['motor'] },
  { type: 'comp_stepper', msg: 'tourner %1 de %2 degrés %3', part: ['stepper'], args: [{ type: 'input_value', name: 'DEG', check: 'Number' }, { type: 'field_dropdown', name: 'DIR', options: [['dans le sens des aiguilles', '1'], ['dans l’autre sens', '-1']] }], tooltip: 'Le programme attend que le moteur ait fini de tourner (environ 6 s par tour).' },
  { type: 'comp_strip_pixel', msg: 'colorier la LED n° %2 de %1 en %3', part: ['strip'], args: [{ type: 'input_value', name: 'N', check: 'Number' }, { type: 'field_dropdown', name: 'COLOR', options: RGB_COLORS }] },
  { type: 'comp_strip_rgb', msg: 'LED n° %2 de %1 : rouge %3 vert %4 bleu %5', part: ['strip'], args: [{ type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'R', check: 'Number' }, { type: 'input_value', name: 'G', check: 'Number' }, { type: 'input_value', name: 'B', check: 'Number' }] },
  { type: 'comp_mx_pixel', msg: 'pixel colonne %2 ligne %3 de %1 en %4', part: ['strip'], args: [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'field_dropdown', name: 'COLOR', options: MX_COLORS }], tooltip: 'Pour une matrice de LEDs : colonne et ligne partent de 1 en haut à gauche. « éteint » efface le pixel.' },
  { type: 'comp_mx_clear', msg: 'tout éteindre sur %1', part: ['strip'], tooltip: 'Éteint toutes les LEDs de la matrice.' },
  { type: 'comp_mx_char', msg: 'lettre %2 sur %1 en %3', part: ['strip'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'COLOR', options: MX_COLORS }], tooltip: 'Affiche une lettre ou un chiffre sur la matrice.' },
  { type: 'comp_mx_scroll', msg: 'faire défiler %2 sur %1 en %3 (%4 ms par pas)', part: ['strip'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'COLOR', options: MX_COLORS }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Un texte qui défile de droite à gauche sur la matrice.' },
  { type: 'comp_mx_icon', msg: 'icône %2 sur %1 en %3', part: ['strip'], args: [{ type: 'field_dropdown', name: 'ICON', options: ICONS }, { type: 'field_dropdown', name: 'COLOR', options: MX_COLORS }], tooltip: 'Affiche une petite image prête (cœur, wifi, thermomètre…) sur la matrice.' },
  { type: 'comp_mx_anim', msg: 'animation %2 sur %1 en %3 pendant %4 ms', part: ['strip'], args: [{ type: 'field_dropdown', name: 'ANIM', options: [['pluie', '0'], ['vague', '1'], ['chargement', '2'], ['cœur qui bat', '3'], ['étincelles', '4']] }, { type: 'field_dropdown', name: 'COLOR', options: MX_COLORS }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Une animation toute prête sur la matrice de LEDs.' },
  { type: 'comp_strip_fill', msg: 'colorier tout %1 en %2', part: ['strip'], args: [{ type: 'field_dropdown', name: 'COLOR', options: RGB_COLORS }] },
  { type: 'comp_key_is', msg: 'touche %2 appuyée sur %1 ?', part: ['keypad'], output: 'Boolean', args: [{ type: 'field_dropdown', name: 'KEY', options: '1 2 3 A 4 5 6 B 7 8 9 C * 0 # D'.split(' ').map((k) => [k, k]) }] },
  { type: 'comp_key_text', msg: 'touche appuyée sur %1', part: ['keypad'], output: null as any, tooltip: 'Le texte de la touche (« 5 », « A », « # »…), ou rien si aucune touche.' },
  { type: 'comp_key_digit', msg: 'chiffre appuyé sur %1', part: ['keypad'], output: 'Number', tooltip: 'Le chiffre 0 à 9, ou -1 si aucune touche chiffre.' },
  { type: 'comp_joy', msg: 'position %2 de %1 (-100 à 100)', part: ['joystick'], output: 'Number', args: [{ type: 'field_dropdown', name: 'AXIS', options: [['gauche/droite', 'HORZ'], ['haut/bas', 'VERT']] }] },
  { type: 'comp_joy_press', msg: '%1 appuyé ?', part: ['joystick'], output: 'Boolean' },
  { type: 'comp_tft_clear', msg: 'remplir tout l’écran %1 en %2', part: ['tft'], args: [{ type: 'input_value', name: 'COLOR', check: 'Number' }], tooltip: 'Peint tout l’écran d’une couleur.' },
  { type: 'comp_tft_text', msg: 'écrire %2 sur %1 x %3 y %4 taille %5 couleur %6 fond %7', part: ['tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'SIZE', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }, { type: 'input_value', name: 'BG', check: 'Number' }], tooltip: 'Écrit un texte à la position x (0 à 239) et y (0 à 319). Le fond efface l’ancien texte. Taille 1 = petit, 3 = gros.' },
  { type: 'comp_tft_rect', msg: 'rectangle %2 sur %1 x %3 y %4 largeur %5 hauteur %6 couleur %7', part: ['tft'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['plein', '1'], ['vide', '0']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }] },
  { type: 'comp_tft_circle', msg: 'cercle %2 sur %1 centre x %3 y %4 rayon %5 couleur %6', part: ['tft'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['plein', '1'], ['vide', '0']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'R', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }] },
  { type: 'comp_tft_line', msg: 'ligne sur %1 de x %2 y %3 à x %4 y %5 couleur %6', part: ['tft'], args: [{ type: 'input_value', name: 'X1', check: 'Number' }, { type: 'input_value', name: 'Y1', check: 'Number' }, { type: 'input_value', name: 'X2', check: 'Number' }, { type: 'input_value', name: 'Y2', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }] },
  { type: 'comp_tft_pixel', msg: 'point x %2 y %3 sur %1 couleur %4', part: ['tft'], args: [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }] },
  { type: 'comp_tft_bar', msg: 'barre de progression sur %1 : %2 % x %3 y %4 largeur %5 hauteur %6 couleur %7', part: ['tft'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }], tooltip: 'Une barre qui se remplit de 0 à 100 %.' },
  { type: 'comp_sd_append', msg: 'ajouter la ligne %2 au fichier %3 de %1', part: ['sd'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'FILE' }], tooltip: 'Écrit une ligne à la fin du fichier (créé s’il n’existe pas). Nom court : 8 lettres au plus, un point, 3 lettres (MESURES.TXT).' },
  { type: 'comp_sd_csv', msg: 'enregistrer dans %2 de %1 : temps ; %3 ; %4 ; %5', part: ['sd'], args: [{ type: 'input_value', name: 'FILE' }, { type: 'input_value', name: 'A' }, { type: 'input_value', name: 'B' }, { type: 'input_value', name: 'C' }], tooltip: 'Une ligne de tableau (CSV) : le temps en secondes puis jusqu’à 3 valeurs, séparés par « ; ». Le fichier s’ouvre dans un tableur.' },
  { type: 'comp_sd_delete', msg: 'effacer le fichier %2 de %1', part: ['sd'], args: [{ type: 'input_value', name: 'FILE' }] },
  { type: 'comp_sd_exists', msg: 'le fichier %2 existe sur %1 ?', part: ['sd'], output: 'Boolean', args: [{ type: 'input_value', name: 'FILE' }] },
  { type: 'comp_sd_ready', msg: '%1 prête ?', part: ['sd'], output: 'Boolean', tooltip: 'Faux si la carte manque ou n’est pas lisible.' },
  { type: 'comp_touch_pressed', msg: 'écran touché (%1) ?', part: ['touch'], output: 'Boolean', tooltip: 'Vrai tant qu’un doigt touche l’écran couleur.' },
  { type: 'comp_touch_xy', msg: 'position %2 du doigt sur %1', part: ['touch'], output: 'Number', args: [{ type: 'field_dropdown', name: 'AXIS', options: [['x (0 à 239)', 'X'], ['y (0 à 319)', 'Y']] }], tooltip: 'Où le doigt touche l’écran, en pixels (approché : chaque écran est un peu différent).' },
  { type: 'comp_touch_zone', msg: 'zone touchée sur %1 : x %2 y %3 largeur %4 hauteur %5 ?', part: ['touch'], output: 'Boolean', args: [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }], tooltip: 'Vrai si le doigt est dans ce rectangle : parfait pour un bouton dessiné avec « bouton sur l’écran couleur ».' },
  { type: 'comp_rfid_read', msg: 'un badge est posé sur %1 ?', part: ['rfid'], output: 'Boolean', tooltip: 'Vrai quand un badge (ou une carte) est sur le lecteur. Son numéro est ensuite dans « numéro du badge ».' },
  { type: 'comp_rfid_uid', msg: 'numéro du badge lu par %1', part: ['rfid'], output: null as any, tooltip: 'Le numéro du dernier badge lu, comme « A1 B2 C3 D4 ». Il s’affiche aussi dans le moniteur série.' },
  { type: 'comp_rfid_is', msg: 'le badge lu par %1 est %2 ?', part: ['rfid'], output: 'Boolean', args: [{ type: 'input_value', name: 'TEXT' }], tooltip: 'Compare le numéro du dernier badge lu (« A1 B2 C3 D4 ») : pour n’ouvrir qu’aux bons badges.' },
  { type: 'comp_bt_send', msg: 'envoyer par Bluetooth %1 : %2', part: ['bt'], args: [{ type: 'input_value', name: 'TEXT' }], tooltip: 'Envoie un message au téléphone (une ligne). Sur le téléphone : une appli « Serial Bluetooth Terminal ».' },
  { type: 'comp_bt_text', msg: 'message Bluetooth de %1', part: ['bt'], output: null as any, tooltip: 'Le dernier message reçu du téléphone (texte).' },
  { type: 'comp_bt_number', msg: 'message Bluetooth de %1 (nombre)', part: ['bt'], output: 'Number', tooltip: 'Le dernier message reçu, lu comme un nombre.' },
  { type: 'comp_bt_is', msg: 'message Bluetooth de %1 = %2 ?', part: ['bt'], output: 'Boolean', args: [{ type: 'input_value', name: 'TEXT' }], tooltip: 'Vrai si le dernier message reçu est exactement ce texte (par exemple « on »).' },
  { type: 'comp_df_play', msg: 'jouer la piste %2 sur %1', part: ['dfplayer'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }], tooltip: 'Joue le fichier 0001.mp3 (piste 1), 0002.mp3 (piste 2)… de la carte micro SD. Le programme continue pendant la musique.' },
  { type: 'comp_df_loop', msg: 'jouer en boucle la piste %2 sur %1', part: ['dfplayer'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }] },
  { type: 'comp_df_folder', msg: 'jouer le dossier %2 piste %3 sur %1', part: ['dfplayer'], args: [{ type: 'input_value', name: 'DIR', check: 'Number' }, { type: 'input_value', name: 'NUM', check: 'Number' }], tooltip: 'Joue 01/001.mp3 (dossier 1, piste 1)…' },
  { type: 'comp_df_volume', msg: 'volume de %1 : %2 (0 à 30)', part: ['dfplayer'], args: [{ type: 'input_value', name: 'VOL', check: 'Number' }] },
  { type: 'comp_df_cmd', msg: '%2 %1', part: ['dfplayer'], args: [{ type: 'field_dropdown', name: 'CMD', options: [['mettre en pause', '0x0E'], ['reprendre', '0x0D'], ['arrêter', '0x16'], ['piste suivante', '0x01'], ['piste précédente', '0x02']] }] },
  { type: 'comp_ir_key', msg: 'touche %2 de %1 appuyée ?', part: ['ir'], output: 'Boolean', args: [{ type: 'field_dropdown', name: 'KEY', options: IR_KEYS }], tooltip: 'Vrai une fois, juste après l’appui sur cette touche de la télécommande.' },
  { type: 'comp_ir_code', msg: 'code de la touche reçue par %1', part: ['ir'], output: 'Number', tooltip: 'Le code de la dernière touche (une seule fois), ou -1 si rien. Affiche-le au moniteur série pour connaître les codes d’une autre télécommande.' },
  { type: 'comp_tft_gauge', msg: 'jauge à aiguille sur %1 : %2 entre %3 et %4 centre x %5 y %6 rayon %7 couleur %8', part: ['tft'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'R', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }], tooltip: 'Un cadran en demi-cercle avec une aiguille, comme un compteur de vitesse.' },
  { type: 'comp_tft_graph', msg: 'courbe sur %1 : ajouter %2 (entre %3 et %4) zone x %5 y %6 largeur %7 hauteur %8 couleur %9', part: ['tft'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }], tooltip: 'Ajoute une mesure à une courbe qui défile (mets ce bloc dans la boucle).' },
  { type: 'comp_tft_button', msg: 'bouton dessiné %2 sur %1 x %3 y %4 largeur %5 hauteur %6 couleur %7 %8', part: ['tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }, { type: 'field_dropdown', name: 'STATE', options: [['normal', '0'], ['sélectionné', '1']] }], tooltip: 'Un bouton aux coins arrondis avec son texte au milieu. « sélectionné » le remplit de couleur (pour montrer le choix d’un menu).' },
  { type: 'comp_sound', msg: 'niveau de bruit mesuré par %1 (%)', part: ['sound'], output: 'Number', tooltip: '0 = silence, 100 = très fort.' },
  { type: 'comp_mpu_tilt', msg: 'inclinaison %2 de %1 (°)', part: ['mpu'], output: 'Number', args: [{ type: 'field_dropdown', name: 'AXIS', options: [['avant / arrière', 'P'], ['gauche / droite', 'R']] }], tooltip: 'De -90° à 90° : 0 quand le module est à plat.' },
  { type: 'comp_mpu_shake', msg: '%1 secoué ?', part: ['mpu'], output: 'Boolean', tooltip: 'Vrai quand on secoue le module (ou qu’il tombe).' },
  { type: 'comp_mpu_acc', msg: 'accélération %2 de %1 (g)', part: ['mpu'], output: 'Number', args: [{ type: 'field_dropdown', name: 'AXIS', options: [['X', 'X'], ['Y', 'Y'], ['Z', 'Z'], ['totale', 'T']] }], tooltip: '1 g = la pesanteur. À plat : Z vaut 1.' },
  { type: 'comp_seg7_digit', msg: 'afficher %2 sur %1', part: ['seg7'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }], tooltip: 'Un chiffre de 0 à 9 (10 à 15 : les lettres A à F ; autre chose : un tiret).' },
  { type: 'comp_seg7_dp', msg: 'point de %1 : %2', part: ['seg7'], args: [{ type: 'field_dropdown', name: 'ON', options: [['allumé', '1'], ['éteint', '0']] }] },
  { type: 'comp_seg7_clear', msg: 'éteindre %1', part: ['seg7'] },
  { type: 'comp_rain', msg: 'pluie mesurée par %1 (%)', part: ['rain'], output: 'Number', tooltip: '0 = sec, 100 = plaque couverte d’eau.' },
  { type: 'comp_slide', msg: 'position de %1 (0-1023)', part: ['slide'], output: 'Number', tooltip: 'Comme un potentiomètre, mais on le fait glisser.' },
  { type: 'comp_hx711', msg: 'poids mesuré par %1 (g)', part: ['hx711'], output: 'Number', tooltip: 'Le poids posé sur le capteur, en grammes (après la tare au démarrage).' },
  { type: 'comp_hx711_tare', msg: 'mettre %1 à zéro (tare)', part: ['hx711'], tooltip: 'Le poids actuel devient le zéro (par exemple avec un bol vide dessus).' },
  { type: 'comp_soil', msg: 'humidité du sol mesurée par %1 (%)', part: ['soil'], output: 'Number', tooltip: '0 = terre sèche, 100 = très mouillée. Arrose en dessous de 30 % environ.' },
  { type: 'comp_gas', msg: 'taux de gaz mesuré par %1 (%)', part: ['gas'], output: 'Number', tooltip: '0 = air pur, 100 = beaucoup de gaz ou de fumée.' },
  { type: 'comp_flame', msg: 'flamme vue par %1 (%)', part: ['flame'], output: 'Number', tooltip: '0 = rien, 100 = grande flamme.' },
  { type: 'comp_enc_right', msg: '%1 tourné vers la droite ?', part: ['encoder'], output: 'Boolean', tooltip: 'Vrai une fois par cran tourné vers la droite. Appelle-le souvent (dans la boucle ou un menu).' },
  { type: 'comp_enc_left', msg: '%1 tourné vers la gauche ?', part: ['encoder'], output: 'Boolean', tooltip: 'Vrai une fois par cran tourné vers la gauche.' },
  { type: 'comp_enc_pos', msg: 'position de %1', part: ['encoder'], output: 'Number', tooltip: 'Compte les crans : +1 vers la droite, −1 vers la gauche.' },
  { type: 'comp_enc_reset', msg: 'mettre la position de %1 à %2', part: ['encoder'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }] },
  { type: 'comp_enc_btn', msg: 'bouton de %1 appuyé ?', part: ['encoder'], output: 'Boolean', tooltip: 'Le bouton qu’on enfonce en appuyant sur l’axe.' },
  { type: 'comp_pir', msg: 'mouvement détecté par %1 ?', part: ['pir'], output: 'Boolean' },
  { type: 'comp_dht', msg: '%2 mesurée par %1', part: ['dht'], output: 'Number', args: [{ type: 'field_dropdown', name: 'WHAT', options: [['température (°C)', 'T'], ['humidité (%)', 'H']] }] },
  { type: 'comp_rtc', msg: '%2 de %1', part: ['rtc'], output: 'Number', args: [{ type: 'field_dropdown', name: 'WHAT', options: [['heures', '2'], ['minutes', '1'], ['secondes', '0'], ['jour', '4'], ['mois', '5'], ['année', '6']] }] },
  { type: 'comp_rtc_text', msg: 'heure de %1 en texte', part: ['rtc'], output: null as any, tooltip: 'Par exemple « 14:05:09 ».' },
  { type: 'comp_rtc_set', msg: 'régler %1 à %2 h %3 min %4 s', part: ['rtc'], args: [{ type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'M', check: 'Number' }, { type: 'input_value', name: 'S', check: 'Number' }] },
  { type: 'comp_pca_servo', msg: 'servo n° %2 de %1 à %3 °', part: ['pca9685'], args: [{ type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'ANGLE', check: 'Number' }], tooltip: 'Tourne le servo branché sur la sortie choisie (0 à 15), de 0 à 180 degrés.' },
  { type: 'comp_pca_level', msg: 'sortie n° %2 de %1 à %3 %', part: ['pca9685'], args: [{ type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'VALUE', check: 'Number' }], tooltip: 'Règle une sortie (0 à 15) de 0 à 100 % : la lumière d’une LED, la vitesse d’un moteur avec son pilote.' },
  { type: 'comp_pca_off', msg: 'couper toutes les sorties de %1', part: ['pca9685'], tooltip: 'Les LED s’éteignent, les servos ne forcent plus.' },
  { type: 'comp_relay', msg: '%2 %1', part: ['relay'], args: [{ type: 'field_dropdown', name: 'STATE', options: [['allumer', 'HIGH'], ['éteindre', 'LOW']] }] },
  { type: 'comp_lcd_anim', msg: 'animation %2 sur %1', part: ['lcd'], args: [{ type: 'field_dropdown', name: 'DRAWING', options: lcdAnimOptions }], tooltip: 'Affiche les images de l’animation créée avec « 🔤 Animations LCD », l’une après l’autre.' },
  { type: 'comp_lcd_scroll', msg: 'faire défiler %2 sur %1 ligne %3 (%4 ms par pas) vers %5', part: ['lcd'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'MS', check: 'Number' }, { type: 'field_dropdown', name: 'SENS', options: [['← gauche', 'gauche'], ['→ droite', 'droite'], ['↓ bas', 'bas'], ['↑ haut', 'haut']] }], tooltip: 'Fait défiler un texte dans le sens choisi. Vers le haut ou le bas, le texte passe d’une ligne à l’autre.' },
  { type: 'comp_lcd_center', msg: 'écrire %2 au centre de %1 ligne %3', part: ['lcd'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Efface la ligne puis écrit le texte bien centré.' },
  { type: 'comp_lcd_clear_line', msg: 'effacer la ligne %2 de %1', part: ['lcd'], args: [{ type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Efface une seule ligne, sans toucher aux autres.' },
  { type: 'comp_lcd_bar', msg: 'barre sur %1 : %2 % ligne %3', part: ['lcd'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Une barre de 0 à 100 % sur toute la largeur de la ligne (volume, batterie, chargement…).' },
  { type: 'comp_lcd_icon', msg: 'symbole %2 sur %1 ligne %3 colonne %4', part: ['lcd'], args: [{ type: 'field_dropdown', name: 'ICON', options: [['█ pavé plein', '255'], ['→ flèche droite', '126'], ['← flèche gauche', '127'], ['° degré', '223'], ['· point', '165'], ['caractère perso 1', '0'], ['caractère perso 2', '1'], ['caractère perso 3', '2'], ['caractère perso 4', '3']] }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }], tooltip: 'Affiche un symbole à un endroit précis. Les caractères perso se dessinent dans « 🔤 Animations LCD ».' },
  { type: 'comp_lcd_cursor', msg: 'curseur de %1 : %2', part: ['lcd'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['caché', '12'], ['trait', '14'], ['clignotant', '15']] }], tooltip: 'Montre où le prochain texte va s’écrire.' },
  { type: 'comp_lcd_menu', msg: 'menu sur %1 : choix %2 bouton suivant %3 bouton valider %4', part: ['lcd'], output: 'Number', args: [{ type: 'input_value', name: 'ITEMS' }, { type: 'input_value', name: 'NEXT', check: 'Boolean' }, { type: 'input_value', name: 'OK', check: 'Boolean' }], tooltip: 'Affiche un menu (choix séparés par « ; »). « suivant » passe au choix d’après, « valider » choisit. Donne le numéro du choix (1, 2, 3…). Le programme attend le choix.' },
  { type: 'comp_scr_splash', msg: 'page d’accueil sur %1 titre %2 sous-titre %3 pendant %4 ms effet %5', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TITLE' }, { type: 'input_value', name: 'SUB' }, { type: 'input_value', name: 'MS', check: 'Number' }, { type: 'field_dropdown', name: 'EFFECT', options: [['simple', '0'], ['lettre à lettre', '1'], ['clignote', '2']] }], tooltip: 'Écran de démarrage : un titre au milieu, un sous-titre dessous. Mets-le dans « au démarrage ».' },
  { type: 'comp_scr_align', msg: 'écrire %2 sur %1 ligne %3 %4', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'field_dropdown', name: 'ALIGN', options: ALIGNS }], tooltip: 'Efface la ligne puis écrit le texte à gauche, au centre ou à droite.' },
  { type: 'comp_scr_text', msg: 'écrire %2 sur %1 colonne %3 ligne %4', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'COL', check: 'Number' }, { type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Écrit à une case précise, sans effacer le reste (pratique pour les jeux : un personnage, un obstacle…).' },
  { type: 'comp_scr_font', msg: 'écrire %2 avec la police %3 sur %1 à x %4 y %5 taille %6 couleur %7', part: ['oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'FONT', options: () => fontOptions() }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'SIZE', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }], tooltip: 'Écrit avec une police que tu as dessinée (Écrans › Dessiner › Mes polices). La couleur ne compte que sur l’écran couleur.' },
  { type: 'game_play', msg: '🎮 jouer au jeu %2 sur %1 bouton 1 %3 bouton 2 %4 vitesse %5 position %6 joueur %7 objet %8', part: ['oled', 'lcd', 'tft'], args: [{ type: 'field_dropdown', name: 'GAME', options: [['course d’obstacles', 'course'], ['attrape les pommes', 'attrape'], ['serpent', 'serpent'], ['casse-briques', 'casse']] }, { type: 'input_value', name: 'B1', check: 'Boolean' }, { type: 'input_value', name: 'B2', check: 'Boolean' }, { type: 'input_value', name: 'SPEED', check: 'Number' }, { type: 'input_value', name: 'POS', check: 'Number' }, { type: 'field_dropdown', name: 'PLAYER', options: () => gameSpriteOptions() }, { type: 'field_dropdown', name: 'THING', options: () => gameSpriteOptions() }], tooltip: 'Tout un jeu, avec écran de début, score, record gardé dans la carte et sons (s’il y a un buzzer). Le jeu prend toute la carte : les blocs placés après ne servent plus. Vitesse de 1 à 10. « position » (facultatif, 0 à 100) : un potentiomètre ou l’inclinaison déplace le joueur. « joueur » et « objet » : tes sprites (👾 Sprites), dessinés pour le même écran, au lieu des formes simples (OLED et écran couleur).' },
  { type: 'comp_scr_transition', msg: '✨ afficher sur %1 avec l’effet %2 en %3 ms %4 %5', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'FX', options: [['glisse vers la gauche', '0'], ['glisse vers la droite', '1'], ['balayage', '2'], ['rideau', '3'], ['volet', '4'], ['dissolution', '5'], ['fondu', '6']] }, { type: 'input_value', name: 'MS', check: 'Number' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], tooltip: 'Mets dedans les blocs qui dessinent la nouvelle page : elle apparaît avec l’effet choisi (sur l’OLED elle se dévoile, sur le LCD et l’écran couleur l’ancienne s’efface avec l’effet).' },
  { type: 'comp_scr_chart', msg: '📈 graphique %2 sur %1 : %3 entre %4 et %5 titre %6 unité %7', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'STYLE', options: [['courbe', '0'], ['barres qui défilent', '1'], ['cadran à aiguille', '2'], ['barre', '3'], ['gros chiffres', '4']] }, { type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'TITLE' }, { type: 'input_value', name: 'UNIT' }], tooltip: 'Tout l’écran devient un graphique qui suit la valeur : le titre et la valeur en haut, le dessin en dessous. Mets ce bloc dans la boucle avec une petite attente.' },
  { type: 'comp_scr_value', msg: 'valeur %2 = %3 %4 sur %1 ligne %5', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'LABEL' }, { type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'UNIT' }, { type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Affiche une mesure avec son nom et son unité, par exemple « Temp : 23,5 °C ».' },
  { type: 'comp_scr_react', msg: 'valeur %2 = %3 %4 sur %1 ligne %5 au-dessus de %6 : %7 %8 au-dessous de %9 : %10 %11', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'LABEL' }, { type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'UNIT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'HIGH', check: 'Number' }, { type: 'field_dropdown', name: 'HICON', options: firstIcon('10') }, { type: 'field_dropdown', name: 'HFX', options: REACT_FX }, { type: 'input_value', name: 'LOW', check: 'Number' }, { type: 'field_dropdown', name: 'LICON', options: firstIcon('11') }, { type: 'field_dropdown', name: 'LFX', options: [REACT_FX[3], ...REACT_FX.slice(0, 3)] }], tooltip: 'Affiche une mesure qui se remarque quand elle est trop haute ou trop basse : une icône devant, un clignotement, une couleur.' },
  { type: 'comp_scr_title', msg: 'titre %2 sur %1 icône %3 style %4 lettres %5 couleur %6', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'ICON', options: ICONS_OR_NOT }, { type: 'field_dropdown', name: 'STYLE', options: [['barre pleine', '0'], ['étiquette', '1'], ['entre deux lignes', '2'], ['cadre', '3']] }, { type: 'field_dropdown', name: 'LETTERS', options: [['normales', '0'], ['grasses (OLED)', '1'], ['grandes', '2']] }, { type: 'field_colour565', name: 'COLOR', options: TITLE_COLORS }], tooltip: 'Le titre d’une page, sur la première ligne (deux lignes en grandes lettres). La couleur sert sur un écran couleur. Pour mettre le même style partout : « Style des pages » dans « Écrire sur l’écran ».' },
  { type: 'comp_scr_auto_light', msg: 'lumière automatique de %1 : suivre %2 (%), de %3 % dans le noir à %4 % en plein jour', part: DIM, args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'LOW', check: 'Number' }, { type: 'input_value', name: 'HIGH', check: 'Number' }], tooltip: 'À mettre « au démarrage ». Branche un capteur de lumière dans le premier trou : l’écran baisse en douceur quand il fait sombre. Un LCD I2C sait seulement s’allumer et s’éteindre (0 %).' },
  { type: 'comp_scr_night', msg: 'la nuit, de %2 h à %3 h, lumière de %1 à %4 % au plus, il est %5 h', part: DIM, args: [{ type: 'input_value', name: 'FROM', check: 'Number' }, { type: 'input_value', name: 'TO', check: 'Number' }, { type: 'input_value', name: 'LEVEL', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }], tooltip: 'À mettre « au démarrage ». L’heure vient de l’horloge ou d’une variable. 0 % : l’écran s’éteint la nuit.' },
  { type: 'comp_scr_message', msg: 'message %2 devant %1 pendant %3 s, %4', part: ['lcd', 'oled'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'SECS', check: 'Number' }, { type: 'field_dropdown', name: 'BLINK', options: [['fixe', '0'], ['qui clignote', '1']] }], tooltip: 'Le message passe devant ce qui est affiché, puis l’écran d’avant revient tout seul. Le programme continue pendant ce temps. 0 seconde : il reste jusqu’à « enlever le message ».' },
  { type: 'comp_scr_message_off', msg: 'enlever le message de %1', part: ['lcd', 'oled'], tooltip: 'L’écran d’avant revient tout de suite.' },
  { type: 'comp_scr_message_on', msg: 'un message est devant %1 ?', part: ['lcd', 'oled'], output: 'Boolean' },
  { type: 'comp_scr_ask', msg: 'faire écrire sur %1 %2 titre %3 dans %4 signes au plus %5 signe suivant %6 signe d’avant %7 OK %8', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'KIND', options: ASK_KINDS }, { type: 'input_value', name: 'LABEL' }, { type: 'field_variable', name: 'VAR', variable: 'réponse' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'UP', check: 'Boolean' }, { type: 'input_value', name: 'DOWN', check: 'Boolean' }, { type: 'input_value', name: 'OK', check: 'Boolean' }], tooltip: 'On choisit chaque lettre avec les boutons (ou une molette), OK la garde. « fin » ou un appui long sur OK termine. « ← » efface. « signe d’avant » n’est pas obligatoire : 2 boutons suffisent.' },
  { type: 'comp_scr_ask_keys', msg: 'faire écrire sur %1 avec %2 %3 titre %4 dans %5 signes au plus %6', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'PAD', options: partOptions('keypad') }, { type: 'field_dropdown', name: 'KIND', options: ASK_KINDS }, { type: 'input_value', name: 'LABEL' }, { type: 'field_variable', name: 'VAR', variable: 'réponse' }, { type: 'input_value', name: 'MAX', check: 'Number' }], tooltip: 'Avec le clavier 4×4 : * efface, # finit. Pour des lettres : appuie plusieurs fois sur la même touche (2 : A, B, C). « un texte (Aa) » : la touche A passe en minuscules.' },
  { type: 'comp_scr_read', msg: 'faire lire %2 %3 sur %1 lignes %4 à %5 descendre %6 monter %7', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['le texte', 'text'], ['la liste (un « ; » entre chaque)', 'list']] }, { type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'FROM', check: 'Number' }, { type: 'input_value', name: 'TO', check: 'Number' }, { type: 'input_value', name: 'DOWN', check: 'Boolean' }, { type: 'input_value', name: 'UP', check: 'Boolean' }], tooltip: 'Un texte ou une liste plus long que l’écran : les boutons le font défiler, la barre à droite dit où on en est. Les mots ne sont pas coupés. À mettre dans la boucle.' },
  { type: 'comp_scr_log', msg: 'journal sur %1 : ajouter %2 à partir de la ligne %3', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }], tooltip: 'Chaque nouvelle ligne arrive en bas et pousse les autres vers le haut. Les lignes au-dessus de celle choisie restent libres pour un titre.' },
  { type: 'comp_scr_qr', msg: 'QR code de %2 sur %1 légende %3', part: ['oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'TITLE' }], tooltip: 'Prend tout l’écran, à scanner avec l’appareil photo du téléphone. Jusqu’à 106 lettres ; sur un petit écran, 53 au plus se lisent bien mieux (points plus gros).' },
  { type: 'comp_scr_blink', msg: 'écrire %2 sur %1 ligne %3 %4 clignote si %5', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'field_dropdown', name: 'ALIGN', options: ALIGNS }, { type: 'input_value', name: 'COND', check: 'Boolean' }], tooltip: 'Le texte clignote tant que la condition est vraie (alerte). Mets-le dans la boucle.' },
  { type: 'comp_scr_marquee', msg: 'écrire %2 sur %1 ligne %3, trop long : défile (%4 ms par lettre)', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Un texte plus long que l’écran défile tout seul, même pendant un « attendre ». Mets ce bloc dans « répéter indéfiniment ».' },
  { type: 'comp_scr_show', msg: 'sur %1 %2 %3 arrivée %4 %5 %6', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['montrer seulement si', 'if'], ['faire clignoter si', 'blink']] }, { type: 'input_value', name: 'COND', check: 'Boolean' }, { type: 'field_dropdown', name: 'FX', options: [['normale', '0'], ['en clignotant', '1'], ['lettre à lettre', '2']] }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], tooltip: 'Les éléments posés dedans apparaissent quand la condition est vraie, et sont effacés quand elle ne l’est plus. Mets ce bloc dans « répéter indéfiniment ».' },
  { type: 'comp_scr_icon', msg: 'icône %2 sur %1 ligne %3 colonne %4', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'ICON', options: ICONS }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }], tooltip: 'Une petite image prête à placer (une case). Sur le LCD, jusqu’à 8 icônes différentes.' },
  { type: 'comp_scr_big', msg: 'gros nombre %2 sur %1 colonne %3', part: ['lcd'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }], tooltip: 'Des chiffres de 3 colonnes sur 2 lignes, lisibles de loin (écran 2 lignes). Ils utilisent les caractères perso.' },
  { type: 'comp_scr_sleep', msg: 'veille de %1 après %2 s sans activité, activité : %3', part: ['lcd', 'oled', 'tft', 'tm1637', 'ht16k33', 'max7219'], args: [{ type: 'input_value', name: 'SECS', check: 'Number' }, { type: 'input_value', name: 'ACTIVE', check: 'Boolean' }], tooltip: 'Éteint l’écran quand il ne se passe rien (mets par exemple « bouton appuyé » en activité), et le rallume ensuite. Mets-le dans la boucle.' },
  { type: 'comp_scr_film', msg: 'scène animée sur %1 %2 pendant %3 ms %4 %5', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['en boucle', 'loop'], ['une fois', 'once']] }, { type: 'field_number', name: 'MS', value: 3000, min: 100, max: 300000, precision: 10 }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], tooltip: 'Les blocs dedans sont redessinés sans arrêt pendant que le temps passe : leurs places et leurs tailles suivent la ligne de temps du Studio d’écran. En boucle : le programme continue pendant ce temps. Une fois : il attend la fin.' },
  { type: 'comp_scr_symbol', msg: 'symbole %2 sur %1 ligne %3 colonne %4', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_symbol', name: 'SYMBOL' }, { type: 'input_value', name: 'ROW', check: 'Number' }, { type: 'input_value', name: 'COL', check: 'Number' }], tooltip: 'Dessine un symbole fait dans le Studio d’écran. En changeant le symbole, il change sur toutes les pages.' },
  { type: 'comp_scr_pages', msg: 'pages sur %1 passage %2 suivante avec %3 ou toutes les %4 s %5 %6', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'TRANS', options: [['sans effet', '0'], ['glisse vers la gauche', '1'], ['glisse vers la droite', '2'], ['balayage', '3'], ['flash', '4'], ['fondu', '5']] }, { type: 'input_value', name: 'NEXT', check: 'Boolean' }, { type: 'input_value', name: 'SECS', check: 'Number' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'PAGES' }], tooltip: 'Plusieurs pages qui se suivent. Dans chaque « page », mets les blocs qui l’écrivent (les valeurs se mettent à jour). Mets le bloc dans la boucle. Le glissement marche sur les écrans LCD 2 lignes et OLED ; sur le TFT l’ancienne page monte et sort.' },
  { type: 'comp_scr_menu', msg: 'menu sur %1 suivant %2 valider %3 retour %4 après un choix %5 %6 %7', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'NEXT', check: 'Boolean' }, { type: 'input_value', name: 'OK', check: 'Boolean' }, { type: 'input_value', name: 'BACK', check: 'Boolean' }, { type: 'field_dropdown', name: 'AFTER', options: [['sortir du menu', 'sortir'], ['revenir au menu', 'menu']] }, { type: 'input_dummy' }, { type: 'input_statement', name: 'ITEMS' }], tooltip: 'Un menu : « suivant » change le choix (>), « valider » lance les blocs du choix. Avec « revenir au menu », mets un bouton « retour » pour en sortir.' },
  { type: 'comp_scr_setting', msg: 'régler la variable %3 de %1 titre %2 entre %4 et %5 pas %6 bouton + %7 valider %8 garder en mémoire %9', part: ['lcd', 'oled', 'tft'], args: [{ type: 'input_value', name: 'LABEL' }, { type: 'field_variable', name: 'VAR', variable: 'réglage' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'STEP', check: 'Number' }, { type: 'input_value', name: 'UP', check: 'Boolean' }, { type: 'input_value', name: 'OK', check: 'Boolean' }, { type: 'field_checkbox', name: 'SAVE', checked: true }], tooltip: 'Montre une valeur ; « + » l’augmente (elle revient au minimum après le maximum), « valider » la garde dans la variable.' },
  { type: 'menu_app', msg: 'menu %2 sur %1 suivant %3 précédent %4 OK %5 retour %6', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'MENU', options: () => (state.menus.length ? state.menus.map((m): [string, string] => [m.name, m.id]) : [['(crée un menu)', '']]) }, { type: 'input_value', name: 'NEXT', check: 'Boolean' }, { type: 'input_value', name: 'PREV', check: 'Boolean' }, { type: 'input_value', name: 'OK', check: 'Boolean' }, { type: 'input_value', name: 'BACK', check: 'Boolean' }], tooltip: 'Fait marcher le menu créé avec « 🧭 Éditeur de menus ». Mets-le dans « répéter indéfiniment » : il ne bloque pas le reste du programme. Sans bouton retour, un appui long sur OK revient en arrière.' },
  { type: 'comp_scr_anim', msg: 'animation %2 sur %1 texte %3 pendant %4 ms', part: ['lcd', 'oled', 'tft'], args: [{ type: 'field_dropdown', name: 'ANIM', options: scrAnimOptions }, { type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Une animation toute prête (par exemple au démarrage). Le programme attend qu’elle soit finie.' },
  { type: 'comp_fx_run', msg: 'effet %2 sur %1 pixels %3 place %4 sens %5 couleur %6, %7 ms par image', part: FX_PARTS, args: FX_ARGS, tooltip: 'Un effet tout prêt qui continue tout seul, même pendant les « attendre » : le reste du programme avance. Dans la boucle, il s’efface dès que le programme ne le demande plus (dans un « si », par exemple). Clic droit : le choisir en images.' },
  { type: 'comp_fx_play', msg: 'jouer l’effet %2 sur %1 pixels %3 place %4 sens %5 couleur %6, %7 ms par image, pendant %8 ms', part: FX_PARTS, args: [...FX_ARGS, { type: 'input_value', name: 'TIME', check: 'Number' }], tooltip: 'Joue un effet tout prêt, puis efface sa place. Le programme attend la fin. Clic droit : le choisir en images.' },
  { type: 'comp_tm_anim', msg: 'animation %2 sur %1 pendant %3 ms', part: ['tm1637'], args: [{ type: 'field_dropdown', name: 'ANIM', options: [['segment qui tourne', '0'], ['chargement', '1'], ['compte de 0 à 100', '2'], ['8888 qui clignote', '3']] }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Une animation toute prête sur l’afficheur 4 chiffres.' },
  { type: 'photo_show', msg: 'afficher la photo %2 sur %1 à x %3 y %4', part: ['oled', 'tft'], args: [{ type: 'field_dropdown', name: 'PHOTO', options: () => photoOptions() }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'Montre une photo ajoutée avec « Écrans › Photo vers écran ». x et y : le coin en haut à gauche, en points.' },
  { type: 'sprite_draw', msg: 'afficher le sprite %2 image n° %3 sur %1 à x %4 y %5', part: ['oled', 'tft', 'lcd', 'strip'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions(['game', 'image', 'cursor', 'states', 'button']) }, { type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'Dessine une image de ton sprite (bouton « 👾 Sprites ») : pose d’un personnage, image… Sur l’écran LCD, x = colonne et y = ligne ; sur la matrice, x et y partent de 1.' },
  { type: 'sprite_grey', msg: 'faire briller %2 image n° %3 en gris sur %1 à x %4 y %5 pendant %6 ms', part: ['oled'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions(undefined, true) }, { type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Les sprites OLED en « 4 niveaux de gris » : l’écran clignote très vite pour montrer les gris (le programme attend la fin).' },
  { type: 'sprite_value', msg: 'afficher %2 valeur %3 sur %1 à x %4 y %5', part: ['oled', 'tft', 'lcd', 'strip'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions(['gauge', 'bar', 'states']) }, { type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'Ta jauge, ta barre ou ton icône à états, selon la valeur (entre le mini et le maxi choisis dans l’éditeur de sprites).' },
  { type: 'sprite_button', msg: 'afficher le bouton %2 appuyé si %3 sur %1 à x %4 y %5', part: ['oled', 'tft', 'lcd', 'strip'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions(['button']) }, { type: 'input_value', name: 'ON', check: 'Boolean' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'L’image « appuyé » (ou ON) quand la condition est vraie, sinon l’image « relâché ».' },
  { type: 'sprite_number', msg: 'écrire %3 avec les chiffres %2 sur %1 à x %4 y %5', part: ['oled', 'tft'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions(['digits']) }, { type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'Un nombre (ou une heure 12:45) écrit avec tes chiffres dessinés.' },
  { type: 'sprite_erase', msg: 'effacer la place du sprite %2 sur %1 à x %3 y %4', part: ['oled', 'tft', 'lcd', 'strip'], args: [{ type: 'field_dropdown', name: 'SPRITE', options: () => spriteOptions() }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], tooltip: 'Remet du noir là où était le sprite (avant de le dessiner ailleurs).' },
  { type: 'comp_oled_pattern', msg: 'remplir un %2 sur %1 x %3 y %4 largeur %5 hauteur %6 avec %7 %8 densité %9 %', part: ['oled'], args: [{ type: 'field_dropdown', name: 'SHAPE', options: [['rectangle', 'rect'], ['cercle', 'circle']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'field_dropdown', name: 'PAT', options: [['trame fine', 'bayer'], ['points', 'dots'], ['points au hasard', 'random'], ['damier', 'checker'], ['lignes', 'hlines'], ['colonnes', 'vlines'], ['hachures', 'hatch'], ['quadrillage', 'cross'], ['briques', 'bricks']] }, { type: 'field_dropdown', name: 'GRAD', options: [['uniforme', 'none'], ['dégradé →', 'h'], ['dégradé ↓', 'v'], ['dégradé ↘', 'd'], ['dégradé rond', 'radial']] }, { type: 'input_value', name: 'DENS', check: 'Number' }], tooltip: 'Une zone pleine de points, de lignes… ou un dégradé tramé (la densité sert seulement sans dégradé).' },
  { type: 'comp_tft_pattern', msg: 'remplir un %2 sur %1 x %3 y %4 largeur %5 hauteur %6 avec %7 %8 densité %9 % couleur %10 fond %11', part: ['tft'], args: [{ type: 'field_dropdown', name: 'SHAPE', options: [['rectangle', 'rect'], ['cercle', 'circle']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'field_dropdown', name: 'PAT', options: [['trame fine', 'bayer'], ['points', 'dots'], ['points au hasard', 'random'], ['damier', 'checker'], ['lignes', 'hlines'], ['colonnes', 'vlines'], ['hachures', 'hatch'], ['quadrillage', 'cross'], ['briques', 'bricks']] }, { type: 'field_dropdown', name: 'GRAD', options: [['uniforme', 'none'], ['dégradé →', 'h'], ['dégradé ↓', 'v'], ['dégradé ↘', 'd'], ['dégradé rond', 'radial']] }, { type: 'input_value', name: 'DENS', check: 'Number' }, { type: 'input_value', name: 'COLOR', check: 'Number' }, { type: 'input_value', name: 'BG', check: 'Number' }], tooltip: 'Une zone pleine de points, de hachures… en deux couleurs.' },
  { type: 'comp_tft_gradient', msg: 'dégradé %2 sur %1 x %3 y %4 largeur %5 hauteur %6 sens %7 de %8 à %9', part: ['tft'], args: [{ type: 'field_dropdown', name: 'SHAPE', options: [['rectangle', 'rect'], ['cercle', 'circle']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'field_dropdown', name: 'GRAD', options: [['→', 'h'], ['↓', 'v'], ['↘', 'd'], ['rond', 'radial']] }, { type: 'input_value', name: 'COLOR', check: 'Number' }, { type: 'input_value', name: 'BG', check: 'Number' }], tooltip: 'Un vrai dégradé de couleurs, d’une couleur à l’autre (→ et ↓ sont rapides, ↘ et rond se dessinent point par point).' },
  { type: 'comp_scr_bgfx', msg: 'fond animé %2 sur %1 pendant %3 ms', part: ['oled', 'tft'], args: [{ type: 'field_dropdown', name: 'FX', options: [['étoiles qui défilent', '0'], ['pluie', '1'], ['neige', '2'], ['scintillement', '3']] }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Un fond qui bouge (le programme attend la fin).' },
  { type: 'comp_tm_number', msg: 'afficher le nombre %2 sur %1', part: ['tm1637'], args: [{ type: 'input_value', name: 'NUM', check: 'Number' }], tooltip: 'Affiche un nombre entier : de -999 à 9999 sur 4 chiffres, de -99999 à 999999 sur 6.' },
  { type: 'comp_tm_clock', msg: 'afficher l’heure %2 : %3 sur %1', part: ['tm1637'], args: [{ type: 'input_value', name: 'A', check: 'Number' }, { type: 'input_value', name: 'B', check: 'Number' }], tooltip: 'Affiche deux nombres de 0 à 99 séparés par les deux-points, comme une horloge (12:05).' },
  { type: 'comp_tm_bright', msg: 'luminosité de %1 : %2 (0 à 7)', part: ['tm1637', 'ht16k33', 'max7219'], args: [{ type: 'input_value', name: 'LEVEL', check: 'Number' }], tooltip: 'Règle la luminosité de l’afficheur, de 0 (faible) à 7 (fort).' },
  { type: 'comp_seg_text', msg: 'écrire %2 sur %1 %3 (trop long : défile, %4 ms par lettre)', part: SEG, args: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'ALIGN', options: [['à gauche', '0'], ['à droite', '1']] }, { type: 'input_value', name: 'MS', check: 'Number' }], tooltip: 'Écrit des lettres avec les 7 segments : HELP, Err, On, 21°C… Un texte trop long défile tout seul : le programme continue pendant ce temps.' },
  { type: 'comp_seg_number', msg: 'afficher %2 sur %1 avec %3 devant %4 unité %5 trop grand : %6', part: SEG, args: [{ type: 'input_value', name: 'NUM', check: 'Number' }, { type: 'field_dropdown', name: 'DEC', options: [['0 chiffre après la virgule', '0'], ['1 chiffre après la virgule', '1'], ['2 chiffres après la virgule', '2'], ['3 chiffres après la virgule', '3']] }, { type: 'field_dropdown', name: 'PAD', options: [['rien', '0'], ['des zéros', '1']] }, { type: 'field_dropdown', name: 'UNIT', options: [['aucune', ''], ['°C', '°C'], ['°', '°'], ['C', 'C'], ['h (humidité)', 'h'], ['U (volts)', 'U'], ['A', 'A'], ['L', 'L'], ['P', 'P']] }, { type: 'field_dropdown', name: 'BIG', options: [['des tirets', '0'], ['Err', '1'], ['9999', '2']] }], tooltip: 'Un nombre bien présenté : virgule, signe moins, zéros devant, unité. S’il manque de la place, l’afficheur enlève d’abord des chiffres après la virgule, puis l’unité.' },
  { type: 'comp_seg_draw', msg: 'dessiner %2 sur %1', part: SEG, args: [{ type: 'field_segments', name: 'DATA', value: '635c635c' }], tooltip: 'Clique sur l’image pour allumer les segments que tu veux.' },
  { type: 'comp_seg_anim', msg: 'animer %2 sur %1, %3 ms par image %4', part: SEG, args: [{ type: 'field_segments', name: 'DATA', value: '01000000|00010000|00000100|00000001|00000002|00000004|00000008|00000800|00080000|08000000|10000000|20000000' }, { type: 'input_value', name: 'MS', check: 'Number' }, { type: 'field_dropdown', name: 'LOOP', options: [['en boucle', '1'], ['une fois', '0']] }], tooltip: 'Joue les images l’une après l’autre pendant que le programme continue. Clique sur l’image pour les dessiner.' },
  { type: 'comp_seg_clock', msg: 'horloge %2 h %3 min sur %1, deux-points %4', part: SEG, args: [{ type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'M', check: 'Number' }, { type: 'field_dropdown', name: 'BLINK', options: [['qui clignotent', '1'], ['fixes', '0']] }], tooltip: 'Affiche l’heure. Les deux-points clignotent tout seuls. Avec le module horloge : heures et minutes de l’horloge. Sur 2 chiffres : les heures puis les minutes.' },
  { type: 'comp_seg_timer', msg: 'lancer un compte à rebours de %2 min %3 s sur %1', part: SEG, args: [{ type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'SEC', check: 'Number' }], tooltip: 'Le temps descend tout seul pendant que le programme continue, puis 00:00 clignote. S’il tourne déjà, ce bloc ne le relance pas.' },
  { type: 'comp_seg_chrono', msg: 'lancer le chronomètre sur %1', part: SEG, tooltip: 'Le temps monte tout seul pendant que le programme continue. S’il tourne déjà, ce bloc ne le relance pas.' },
  { type: 'comp_seg_pause', msg: '%2 le temps de %1', part: SEG, args: [{ type: 'field_dropdown', name: 'DO', options: [['mettre en pause ou reprendre', '2'], ['mettre en pause', '0'], ['reprendre', '1'], ['remettre à zéro', '3']] }], tooltip: 'Pour un compte à rebours ou un chronomètre déjà lancé.' },
  { type: 'comp_seg_end', msg: 'compte à rebours de %1 fini ?', part: SEG, output: 'Boolean', tooltip: 'Vrai une seule fois, au moment où le compte à rebours arrive à zéro : parfait pour faire sonner un buzzer.' },
  { type: 'comp_seg_time', msg: 'temps de %1 (secondes)', part: SEG, output: 'Number', tooltip: 'Les secondes qui restent (compte à rebours) ou qui sont passées (chronomètre).' },
  { type: 'comp_seg_score', msg: 'score %2 à %3 sur %1', part: SEG, args: [{ type: 'input_value', name: 'A', check: 'Number' }, { type: 'input_value', name: 'B', check: 'Number' }], tooltip: 'Les points de deux joueurs : 03:05. Sur 2 chiffres : un chiffre par joueur.' },
  { type: 'comp_seg_set_pair', msg: 'régler %2 %3 : %4 sur %1 bouton + %5 bouton suivant %6', part: SEG, args: [{ type: 'field_dropdown', name: 'KIND', options: [['l’heure (jusqu’à 23:59)', '23'], ['un temps (jusqu’à 99:59)', '99']] }, { type: 'field_variable', name: 'VAR', variable: 'heures' }, { type: 'field_variable', name: 'VAR2', variable: 'minutes' }, { type: 'input_value', name: 'UP', check: 'Boolean' }, { type: 'input_value', name: 'NEXT', check: 'Boolean' }], tooltip: 'Le chiffre à régler clignote : « + » l’augmente, « suivant » passe au chiffre d’après. Après le dernier chiffre, les deux variables gardent le réglage et le programme continue.' },
  { type: 'comp_seg_set_num', msg: 'régler le nombre %2 (%3 chiffres) sur %1 bouton + %4 bouton suivant %5', part: SEG, args: [{ type: 'field_variable', name: 'VAR', variable: 'réglage' }, { type: 'input_value', name: 'N', check: 'Number' }, { type: 'input_value', name: 'UP', check: 'Boolean' }, { type: 'input_value', name: 'NEXT', check: 'Boolean' }], tooltip: 'Le chiffre à régler clignote : « + » l’augmente, « suivant » passe au chiffre d’après. Après le dernier, la variable garde le nombre et le programme continue.' },
  { type: 'comp_seg_date', msg: 'date %2 / %3 et heure %4 h %5 sur %1', part: ['max7219'], args: [{ type: 'input_value', name: 'D', check: 'Number' }, { type: 'input_value', name: 'MO', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }, { type: 'input_value', name: 'M', check: 'Number' }], tooltip: 'La date à gauche et l’heure à droite : 25.12 14.30. À mettre dans la boucle : le point de l’heure clignote.' },
  { type: 'comp_seg_off', msg: 'éteindre les chiffres de %1', part: SEG, tooltip: 'Éteint tout et arrête ce qui défilait.' },
  { type: 'comp_lcd_contrast', msg: 'contraste de %1 : %2 %', part: ['lcd'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }], tooltip: 'Règle le contraste de l’écran LCD (0 à 100 %). Toutes les cases allumées : baisse-le. Texte trop pâle : monte-le. Écran 16 broches avec « contraste réglable » coché (V0 sur une broche ~).' },
  { type: 'comp_lcd_dim', msg: 'lumière de %1 : %2 %', part: ['lcd'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }], tooltip: 'Baisse ou monte la lumière de l’écran LCD (0 à 100 %). Écran 16 broches avec « lumière réglable » coché : la broche A va sur une broche ~. Module I2C : seulement allumé (plus de 0) ou éteint.' },
  { type: 'comp_lcd_backlight', msg: 'rétroéclairage de %1 : %2', part: ['lcd'], args: [{ type: 'field_dropdown', name: 'ON', options: [['allumé', 'true'], ['éteint', 'false']] }], tooltip: 'Allume ou éteint la lumière derrière l’écran LCD (module I2C).' },
  { type: 'comp_oled_brightness', msg: 'luminosité de %1 : %2 %', part: ['oled'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }], tooltip: 'Règle la luminosité de l’écran OLED, de 0 à 100 %.' },
  { type: 'comp_oled_text_xy', msg: 'écrire %2 sur %1 à x %3 y %4 taille %5 %6', part: ['oled'], args: [{ type: 'input_value', name: 'TEXT' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'field_dropdown', name: 'SIZE', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] }, { type: 'field_dropdown', name: 'STYLE', options: [['normal', '0'], ['gras', '1']] }], tooltip: 'Écrit un texte n’importe où, au pixel près (x de 0 à 127, y de 0 à 63), de taille 1 à 4.' },
  { type: 'comp_oled_pixel', msg: '%4 le pixel x %2 y %3 sur %1', part: ['oled'], args: [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'field_dropdown', name: 'ON', options: [['allumer', '1'], ['éteindre', '0']] }], tooltip: 'Allume ou éteint un seul point de l’écran.' },
  { type: 'comp_oled_line', msg: 'ligne sur %1 de x %2 y %3 à x %4 y %5', part: ['oled'], args: [{ type: 'input_value', name: 'X1', check: 'Number' }, { type: 'input_value', name: 'Y1', check: 'Number' }, { type: 'input_value', name: 'X2', check: 'Number' }, { type: 'input_value', name: 'Y2', check: 'Number' }], tooltip: 'Trace un trait entre deux points.' },
  { type: 'comp_oled_rect', msg: 'rectangle %2 sur %1 x %3 y %4 largeur %5 hauteur %6', part: ['oled'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['vide', '0'], ['plein', '1'], ['effacé', '2']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }], tooltip: 'Dessine un rectangle. « effacé » vide une zone de l’écran avant d’y écrire.' },
  { type: 'comp_oled_circle', msg: 'cercle %2 sur %1 centre x %3 y %4 rayon %5', part: ['oled'], args: [{ type: 'field_dropdown', name: 'MODE', options: [['vide', '0'], ['plein', '1'], ['effacé', '2']] }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'R', check: 'Number' }], tooltip: 'Dessine un cercle.' },
  { type: 'comp_oled_bar', msg: 'barre de progression sur %1 : %2 % à x %3 y %4 largeur %5 hauteur %6', part: ['oled'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }], tooltip: 'Une barre qui se remplit de 0 à 100 % (batterie, volume, chargement…).' },
  { type: 'comp_oled_gauge', msg: 'jauge sur %1 : %2 entre %3 et %4, centre x %5 y %6 rayon %7', part: ['oled'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'R', check: 'Number' }], tooltip: 'Un cadran en demi-cercle avec une aiguille qui montre la valeur.' },
  { type: 'comp_oled_graph', msg: 'courbe sur %1 : ajouter %2 (entre %3 et %4) zone x %5 y %6 largeur %7 hauteur %8', part: ['oled'], args: [{ type: 'input_value', name: 'VALUE', check: 'Number' }, { type: 'input_value', name: 'MIN', check: 'Number' }, { type: 'input_value', name: 'MAX', check: 'Number' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'W', check: 'Number' }, { type: 'input_value', name: 'H', check: 'Number' }], tooltip: 'Ajoute une mesure à une courbe qui défile, comme un oscilloscope. Mets ce bloc dans la boucle.' },
  { type: 'comp_oled_anim', msg: 'jouer le dessin animé %2 sur %1, %3 ms par image', part: ['oled'], args: [{ type: 'field_dropdown', name: 'DRAWING', options: drawingOptions }, { type: 'input_value', name: 'MS', check: 'Number' }] },
];

for (const d of COMP_BLOCKS) {
  Blockly.Blocks[d.type] = {
    init(this: Blockly.Block) {
      this.jsonInit(translateBlockJson({
        message0: d.msg,
        args0: [{ type: 'field_dropdown', name: 'PART', options: partOptions(...d.part) }, ...(d.args ?? [])],
        inputsInline: true,
        colour: C_COMP,
        tooltip: d.tooltip ?? '',
        ...(d.output !== undefined ? { output: d.output } : { previousStatement: null, nextStatement: null }),
      }));
    },
  };
}

const NUM_DEFAULTS: Record<string, Record<string, number>> = {
  comp_led_pwm: { VALUE: 50 }, comp_tone: { FREQ: 440, DURATION: 300 }, comp_servo: { ANGLE: 90 }, comp_pca_servo: { N: 0, ANGLE: 90 }, comp_pca_level: { N: 0, VALUE: 50 },
  comp_rgb_mix: { R: 255, G: 0, B: 128 }, comp_display: { NUM: 42 }, comp_lcd_print: { ROW: 1, COL: 1 },
  comp_oled_print: { ROW: 1, COL: 1 }, comp_oled_draw: { FRAME: 1 }, comp_oled_anim: { MS: 150 },
  comp_motor: { SPEED: 50 }, comp_stepper: { DEG: 90 }, comp_strip_pixel: { N: 1 }, comp_strip_rgb: { N: 1, R: 0, G: 100, B: 255 },
  comp_oled_brightness: { VALUE: 100 }, comp_tm_number: { NUM: 1234 }, comp_tm_clock: { A: 12, B: 5 }, comp_tm_bright: { LEVEL: 7 }, comp_oled_text_xy: { X: 0, Y: 0 }, comp_oled_pixel: { X: 64, Y: 32 }, comp_oled_line: { X1: 0, Y1: 0, X2: 127, Y2: 63 },
  comp_oled_rect: { X: 10, Y: 10, W: 50, H: 30 }, comp_oled_circle: { X: 64, Y: 32, R: 20 }, comp_oled_bar: { VALUE: 50, X: 4, Y: 50, W: 120, H: 10 },
  comp_oled_gauge: { VALUE: 50, MIN: 0, MAX: 100, X: 64, Y: 60, R: 28 }, comp_oled_graph: { VALUE: 50, MIN: 0, MAX: 100, X: 0, Y: 0, W: 128, H: 64 },
  comp_seg_text: { MS: 300 }, comp_seg_anim: { MS: 150 }, comp_seg_number: { NUM: 21.5 }, comp_seg_clock: { H: 12, M: 45 }, comp_seg_timer: { MIN: 1, SEC: 0 }, comp_seg_score: { A: 3, B: 5 }, comp_seg_set_num: { N: 4 }, comp_seg_date: { D: 25, MO: 12, H: 14, M: 30 },
  comp_rtc_set: { H: 12, M: 0, S: 0 }, comp_scr_splash: { MS: 2000 }, comp_lcd_dim: { VALUE: 30 }, comp_lcd_contrast: { VALUE: 70 }, sprite_grey: { N: 1, X: 0, Y: 0, MS: 2000 }, comp_oled_pattern: { X: 0, Y: 0, W: 64, H: 32, DENS: 50 }, comp_scr_bgfx: { MS: 3000 }, sprite_draw: { N: 1, X: 0, Y: 0 }, photo_show: { X: 0, Y: 0 }, sprite_value: { VALUE: 50, X: 0, Y: 0 }, sprite_button: { X: 0, Y: 0 }, sprite_number: { X: 0, Y: 0 }, sprite_erase: { X: 0, Y: 0 }, comp_scr_text: { COL: 1, ROW: 1 }, comp_df_play: { NUM: 1 }, comp_df_loop: { NUM: 1 }, comp_df_folder: { DIR: 1, NUM: 1 }, comp_df_volume: { VOL: 20 }, comp_scr_anim: { MS: 3000 }, comp_tm_anim: { MS: 3000 }, comp_mx_anim: { MS: 3000 }, comp_mx_pixel: { X: 1, Y: 1 }, comp_mx_scroll: { MS: 100 }, comp_enc_reset: { VALUE: 0 }, comp_scr_align: { ROW: 1 }, comp_scr_value: { VALUE: 23.5, ROW: 1 }, comp_scr_react: { VALUE: 31, ROW: 1, HIGH: 30, LOW: 5 }, comp_scr_chart: { VALUE: 50, MIN: 0, MAX: 100 }, comp_scr_font: { X: 0, Y: 0, SIZE: 1 }, game_play: { SPEED: 5 }, comp_scr_transition: { MS: 600 }, comp_servo_speed: { SPEED: 50 }, comp_seg7_digit: { NUM: 7 }, comp_touch_zone: { X: 20, Y: 20, W: 200, H: 50 }, comp_scr_blink: { ROW: 1 }, comp_scr_icon: { ROW: 1, COL: 1 }, comp_scr_big: { NUM: 42, COL: 1 }, comp_scr_sleep: { SECS: 30 }, comp_scr_pages: { SECS: 3 }, comp_scr_setting: { MIN: 0, MAX: 10, STEP: 1 }, comp_lcd_scroll: { ROW: 1, MS: 300 },
  comp_fx_run: { MS: 60 }, comp_fx_play: { MS: 60, TIME: 3000 }, comp_scr_message: { SECS: 2 }, comp_scr_auto_light: { VALUE: 50, LOW: 5, HIGH: 100 }, comp_scr_night: { FROM: 22, TO: 7, LEVEL: 5, H: 12 }, comp_scr_ask: { MAX: 8 }, comp_scr_ask_keys: { MAX: 4 }, comp_scr_read: { FROM: 1 }, comp_scr_log: { ROW: 1 },
  comp_scr_marquee: { ROW: 1, MS: 300 }, comp_lcd_center: { ROW: 1 }, comp_lcd_clear_line: { ROW: 2 }, comp_lcd_bar: { VALUE: 50, ROW: 2 }, comp_lcd_icon: { ROW: 1, COL: 16 },
};

/** "Mon montage" category: blocks for the components that are in the circuit. */
for (const [type, msg, field, opts, tip] of [
  ['menu_on_item', 'quand on choisit %1 %2 %3', 'ITEM', blockItems, 'Les blocs à lancer quand ce choix du menu est validé. Ensuite le menu revient.'],
  ['menu_on_page', 'page %1 : afficher %2 %3', 'SCREEN', pageScreens, 'Ce que montre cette page du menu (mesures, heure…). Elle est redessinée 2 fois par seconde. Utilise « écrire … ligne … » : la ligne 1 est sous le titre si la barre de titre est là, alors commence à la ligne 2.'],
] as const) {
  Blockly.Blocks[type] = {
    init(this: Blockly.Block) {
      this.jsonInit(translateBlockJson({ message0: msg, args0: [{ type: 'field_dropdown', name: field, options: opts }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.comp, tooltip: tip }));
    },
  };
}
defineGroup();
tintProcedures();
Blockly.Blocks['sprite_touch'] = {
  init(this: Blockly.Block) {
    this.jsonInit(translateBlockJson({ message0: '%1 à x %2 y %3 touche %4 à x %5 y %6 ?', args0: [{ type: 'field_dropdown', name: 'A', options: () => spriteOptions() }, { type: 'input_value', name: 'X1', check: 'Number' }, { type: 'input_value', name: 'Y1', check: 'Number' }, { type: 'field_dropdown', name: 'B', options: () => spriteOptions() }, { type: 'input_value', name: 'X2', check: 'Number' }, { type: 'input_value', name: 'Y2', check: 'Number' }], inputsInline: true, output: 'Boolean', colour: HUES.comp, tooltip: 'Vrai si les deux sprites se chevauchent (pour les jeux : collisions).' }));
  },
};
Blockly.Blocks['menu_goto'] = {
  init(this: Blockly.Block) {
    this.jsonInit(translateBlockJson({ message0: 'aller à l’écran de menu %1', args0: [{ type: 'field_dropdown', name: 'SCREEN', options: allScreens }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Ouvre cet écran du menu (par exemple après une alerte). Retour revient à l’écran d’avant.' }));
  },
};

export function registerCircuitCategory(ws: Blockly.WorkspaceSvg, openDrawings: () => void, openMenus?: () => void) {
  if (openMenus) ws.registerButtonCallback('MENUS', () => openMenus());
  ws.registerButtonCallback('DESSINS', () => openDrawings());
  ws.registerToolboxCategoryCallback('MODELES', () => recipeItems(state.circuit));
  ws.registerToolboxCategoryCallback('BIBLIO', () => libFlyout());
  ws.registerToolboxCategoryCallback('MONTAGE', () => {
    const items: any[] = [];
    let left = 0; // blocks kept for the complete interface
    const types = new Set(state.circuit.parts.map((p) => p.type));
    for (const d of COMP_BLOCKS) {
      const part = state.circuit.parts.find((p) => d.part.includes(p.type));
      if (!part) continue;
      if (state.hidden(d.type)) {
        left++;
        continue;
      }
      const inputs: any = {};
      for (const [k, v] of Object.entries(NUM_DEFAULTS[d.type] ?? {})) inputs[k] = num(v);
      if (d.type === 'comp_oled_text_xy') inputs.TEXT = { shadow: { type: 'text', fields: { TEXT: 'Bonjour' } } };
      if (d.type === 'comp_lcd_print' || d.type === 'comp_oled_print') inputs.TEXT = { shadow: { type: 'text', fields: { TEXT: 'Bonjour !' } } };
      if (d.type === 'comp_lcd_center') inputs.TEXT = { shadow: { type: 'text', fields: { TEXT: 'Bienvenue' } } };
      if (d.type === 'comp_lcd_menu') {
        inputs.ITEMS = { shadow: { type: 'text', fields: { TEXT: 'Jouer;Réglages;Infos' } } };
        const btns = state.circuit.parts.filter((p) => p.type === 'button');
        if (btns[0]) inputs.NEXT = { block: { type: 'comp_button', fields: { PART: btns[0].id } } };
        if (btns[1]) inputs.OK = { block: { type: 'comp_button', fields: { PART: btns[1].id } } };
      }
      if (d.type === 'game_play') {
        const btns = state.circuit.parts.filter((p) => p.type === 'button');
        if (btns[0]) inputs.B1 = { block: { type: 'comp_button', fields: { PART: btns[0].id } } };
        if (btns[1]) inputs.B2 = { block: { type: 'comp_button', fields: { PART: btns[1].id } } };
      }
      if (d.type === 'comp_scr_font') inputs.COLOR = { shadow: { type: 'tft_color', fields: { COLOR: '0xFFFF' } } };
      if (d.type.startsWith('comp_tft')) {
        const col = (v: string) => ({ shadow: { type: 'tft_color', fields: { COLOR: v } } });
        inputs.COLOR = col(d.type === 'comp_tft_clear' ? '0x0000' : d.type === 'comp_tft_bar' ? '0x07E0' : '0xFFFF');
        if (d.type === 'comp_tft_text') { inputs.BG = col('0x0000'); inputs.TEXT = { shadow: { type: 'text', fields: { TEXT: 'Bonjour' } } }; inputs.SIZE = num(2); inputs.X = num(10); inputs.Y = num(10); }
        if (d.type === 'comp_tft_rect') Object.assign(inputs, { X: num(20), Y: num(40), W: num(100), H: num(60) });
        if (d.type === 'comp_tft_circle') Object.assign(inputs, { X: num(120), Y: num(160), R: num(40) });
        if (d.type === 'comp_tft_line') Object.assign(inputs, { X1: num(0), Y1: num(0), X2: num(239), Y2: num(319) });
        if (d.type === 'comp_tft_pixel') Object.assign(inputs, { X: num(120), Y: num(160) });
        if (d.type === 'comp_tft_bar') Object.assign(inputs, { VALUE: num(50), X: num(20), Y: num(100), W: num(200), H: num(24) });
        if (d.type === 'comp_tft_pattern') { Object.assign(inputs, { X: num(20), Y: num(20), W: num(200), H: num(100), DENS: num(50) }); inputs.BG = col('0x0000'); }
        if (d.type === 'comp_tft_gradient') { Object.assign(inputs, { X: num(0), Y: num(0), W: num(240), H: num(320) }); inputs.COLOR = col('0xF800'); inputs.BG = col('0x001F'); }
        if (d.type === 'comp_tft_gauge') { Object.assign(inputs, { VALUE: num(50), MIN: num(0), MAX: num(100), X: num(120), Y: num(160), R: num(70) }); inputs.COLOR = col('0xF800'); }
        if (d.type === 'comp_tft_graph') Object.assign(inputs, { VALUE: num(50), MIN: num(0), MAX: num(100), X: num(10), Y: num(200), W: num(220), H: num(100) });
        if (d.type === 'comp_tft_button') { Object.assign(inputs, { X: num(20), Y: num(20), W: num(200), H: num(40), TEXT: { shadow: { type: 'text', fields: { TEXT: 'Jouer' } } } }); inputs.COLOR = col('0x07FF'); }
        if (part.tftChip === 'st7735') for (const n of ['X', 'Y', 'W', 'H', 'R', 'X1', 'Y1', 'X2', 'Y2', 'SIZE']) if (inputs[n]) inputs[n] = num(inputs[n].shadow.fields.NUM >> 1); // half the size of the others
      }
      const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
      const TX: Record<string, Record<string, string>> = { comp_seg_text: { TEXT: 'HELP' }, comp_scr_message: { TEXT: 'Enregistré !' }, comp_scr_ask: { LABEL: 'Ton prénom ?' }, comp_scr_ask_keys: { LABEL: 'Code secret :' }, comp_scr_log: { TEXT: 'Démarré' }, comp_scr_qr: { TEXT: 'https://arduino.cc', TITLE: 'Scanne-moi' }, comp_scr_read: { TEXT: 'Ceci est un texte trop long pour l’écran : on le lit ligne par ligne avec les boutons.' }, comp_scr_splash: { TITLE: 'Mon projet', SUB: 'v1.0' }, sprite_number: { TEXT: '12:45' }, comp_scr_text: { TEXT: '*' }, comp_scr_title: { TEXT: 'Mon projet' }, comp_scr_react: { LABEL: 'Temp', UNIT: '°C' }, comp_sd_append: { TEXT: 'Bonjour', FILE: 'NOTES.TXT' }, comp_rfid_is: { TEXT: 'A1 B2 C3 D4' }, comp_sd_csv: { FILE: 'MESURES.CSV' }, comp_sd_delete: { FILE: 'NOTES.TXT' }, comp_sd_exists: { FILE: 'NOTES.TXT' }, comp_scr_anim: { TEXT: 'Chargement' }, comp_mx_char: { TEXT: 'A' }, comp_mx_scroll: { TEXT: 'Bonjour ! ' }, comp_scr_align: { TEXT: 'Bienvenue' }, comp_scr_value: { LABEL: 'Temp', UNIT: '°C' }, comp_scr_chart: { TITLE: 'Température', UNIT: '°C' }, comp_scr_font: { TEXT: 'Bonjour' }, comp_bt_send: { TEXT: 'Bonjour !' }, comp_bt_is: { TEXT: 'on' }, comp_scr_blink: { TEXT: 'ALERTE !' }, comp_scr_marquee: { TEXT: 'Un texte trop long pour tenir sur une ligne' }, comp_scr_setting: { LABEL: 'Réglage' } };
      for (const [k, v] of Object.entries(TX[d.type] ?? {})) inputs[k] = txt(v);
      if (d.type === 'comp_seg_set_pair' || d.type === 'comp_seg_set_num') {
        state.circuit.parts.filter((p) => p.type === 'button').slice(0, 2).forEach((p, i) => (inputs[['UP', 'NEXT'][i]] = { block: { type: 'comp_button', fields: { PART: p.id } } }));
        if (inputs.N) inputs.N = num(Math.min(4, segSize(part)));
      }
      if (d.type === 'comp_scr_auto_light') {
        const eye = state.circuit.parts.find((p) => p.type === 'light');
        if (eye) inputs.VALUE.block = { type: 'comp_light', fields: { PART: eye.id } };
      }
      if (d.type === 'comp_scr_night') {
        const clock = state.circuit.parts.find((p) => p.type === 'rtc');
        if (clock) inputs.H.block = { type: 'comp_rtc', fields: { PART: clock.id, WHAT: '2' } };
      }
      if (d.type === 'comp_scr_sleep') {
        const who = state.circuit.parts.find((p) => p.type === 'button') ?? state.circuit.parts.find((p) => p.type === 'pir');
        if (who) inputs.ACTIVE = { block: { type: who.type === 'pir' ? 'comp_pir' : 'comp_button', fields: { PART: who.id } } };
      }
      if (d.type === 'comp_seg_date') {
        const clock = state.circuit.parts.find((p) => p.type === 'rtc');
        if (clock) for (const [k, w] of [['D', '4'], ['MO', '5'], ['H', '2'], ['M', '1']]) inputs[k].block = { type: 'comp_rtc', fields: { PART: clock.id, WHAT: w } };
      }
      if (d.type === 'comp_scr_ask' || d.type === 'comp_scr_read') {
        const press = state.circuit.parts.filter((p) => p.type === 'button').map((p) => ({ block: { type: 'comp_button', fields: { PART: p.id } } }));
        const enc = state.circuit.parts.find((p) => p.type === 'encoder'), turn = (type: string) => ({ block: { type, fields: { PART: enc!.id } } });
        const [up, down, ok] = enc ? [turn('comp_enc_right'), turn('comp_enc_left'), turn('comp_enc_btn')] : press.length > 2 ? press : [press[0], undefined, press[1]];
        if (d.type === 'comp_scr_ask') Object.assign(inputs, up && { UP: up }, down && { DOWN: down }, ok && { OK: ok });
        else {
          inputs.TO = num(part.type === 'tft' ? 20 : part.type === 'oled' ? (part.oledRows === 32 ? 4 : 8) : part.rows === 4 ? 4 : 2);
          Object.assign(inputs, up && { DOWN: up }, (enc ? down : press[1]) && { UP: enc ? down : press[1] });
        }
      }
      if (d.type === 'comp_scr_show') {
        const b1 = state.circuit.parts.find((p) => p.type === 'button');
        inputs.COND = b1 ? { block: { type: 'comp_button', fields: { PART: b1.id } } } : { shadow: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } };
        inputs.DO = { block: { type: 'comp_scr_align', fields: { PART: part.id, ALIGN: '1' }, inputs: { TEXT: txt('Coucou !'), ROW: num(1) } } };
      }
      if (d.type === 'comp_scr_symbol') {
        const s = symbolOptions(ws)[0];
        if (!s[1]) continue;
        Object.assign(inputs, { ROW: num(1), COL: num(1) });
      }
      if (d.type === 'comp_scr_film') {
        const go = { block: { type: 'film_val', fields: { KEYS: `0:${part.type === 'lcd' ? 1 : 0};1500:${part.type === 'lcd' ? 9 : part.type === 'oled' ? 80 : 140}`, EASE: '1' } } };
        const word = part.type === 'lcd' ? { type: 'comp_lcd_print', fields: { PART: part.id }, inputs: { TEXT: txt('Bonjour'), ROW: num(1), COL: go } }
          : part.type === 'oled' ? { type: 'comp_oled_text_xy', fields: { PART: part.id, SIZE: '1' }, inputs: { TEXT: txt('Bonjour'), X: go, Y: num(24) } }
            : { type: 'comp_tft_text', fields: { PART: part.id }, inputs: { TEXT: txt('Bonjour'), X: go, Y: num(100), SIZE: num(2), COLOR: { shadow: { type: 'tft_color', fields: { COLOR: '0xFFFF' } } }, BG: { shadow: { type: 'tft_color', fields: { COLOR: '0x0000' } } } } };
        inputs.DO = { block: part.type === 'tft' ? { type: 'comp_tft_clear', fields: { PART: part.id }, inputs: { COLOR: { shadow: { type: 'tft_color', fields: { COLOR: '0x0000' } } } }, next: { block: word } } : { type: 'comp_screen_clear', fields: { PART: part.id }, next: { block: word } } };
      }
      if (d.type === 'comp_scr_pages' || d.type === 'comp_scr_menu') {
        const say = (s: string) => ({ block: { type: 'comp_scr_align', fields: { PART: part.id, ALIGN: '1' }, inputs: { TEXT: txt(s), ROW: num(1) } } });
        const wrap = (kind: string, field: any, s: string, next?: any) => ({ block: { type: kind, ...field, inputs: { DO: say(s) }, ...(next ? { next } : {}) } });
        const btns = state.circuit.parts.filter((p) => p.type === 'button');
        const bt = (i: number) => (btns[i] ? { block: { type: 'comp_button', fields: { PART: btns[i].id } } } : undefined);
        if (d.type === 'comp_scr_pages') {
          inputs.PAGES = wrap('comp_scr_page', {}, 'Page 1', wrap('comp_scr_page', {}, 'Page 2'));
          if (bt(0)) inputs.NEXT = bt(0);
        } else {
          inputs.ITEMS = wrap('comp_scr_item', { fields: { TITLE: 'Jouer' } }, 'Jouer !', wrap('comp_scr_item', { fields: { TITLE: 'Réglages' } }, 'Réglages'));
          if (bt(0)) inputs.NEXT = bt(0);
          if (bt(1)) inputs.OK = bt(1);
        }
      }
      if (d.type === 'comp_lcd_scroll') inputs.TEXT = { shadow: { type: 'text', fields: { TEXT: 'Bonjour à tous, ça défile !' } } };

      const fields: any = { PART: part.id };
      if (d.type === 'comp_scr_ask_keys') {
        const pad = state.circuit.parts.find((p) => p.type === 'keypad');
        if (!pad) continue;
        Object.assign(fields, { PAD: pad.id, KIND: 'h' });
      }
      if (d.type === 'photo_show') {
        const own = state.photos.find((p) => p.screen === part.type);
        if (!own) continue;
        fields.PHOTO = own.id;
      }
      if (d.type.startsWith('sprite_')) {
        const sp = (d.args?.[0] as any)?.options?.() as [string, string][] | undefined;
        if (!sp?.[0]?.[1]) continue;
        fields.SPRITE = sp[0][1];
      }
      if (d.type === 'menu_app') {
        if (!state.menus.length) continue;
        fields.MENU = state.menus[0].id;
      }
      if (d.type === 'comp_lcd_anim') {
        if (!state.lcdAnims.length) continue;
        fields.DRAWING = state.lcdAnims[0].id;
      }
      if (d.type.startsWith('comp_oled_d') || d.type === 'comp_oled_anim') {
        if (!state.drawings.length) continue;
        fields.DRAWING = state.drawings[0].id;
      }
      items.push({ kind: 'block', type: d.type, fields, inputs });
    }
    const bz = state.circuit.parts.find((p) => p.type === 'buzzer');
    if (bz) items.push({ kind: 'block', type: 'music_preset', fields: { PART: bz.id } }, { kind: 'block', type: 'music_play', fields: { PART: bz.id }, inputs: { TEMPO: num(120) } });
    const btn = state.circuit.parts.find((p) => p.type === 'button');
    if (btn) items.unshift({ kind: 'block', type: 'event_button', fields: { PART: btn.id } });
    if (types.has('bt')) items.push({ kind: 'block', type: 'event_bt' });
    if (types.has('rfid')) items.push({ kind: 'block', type: 'event_rfid' });
    if (types.has('oled')) items.push({ kind: 'button', text: t('🎨 Dessiner pour l’écran OLED…'), callbackKey: 'DESSINS' });
    if (types.has('lcd') || types.has('oled') || types.has('tft')) {
      items.unshift({ kind: 'button', text: t('🧭 Éditeur de menus…'), callbackKey: 'MENUS' });
      if (state.menus.length) {
        const it = blockItems().find(([, v]) => v);
        const pg = pageScreens().find(([, v]) => v);
        if (it) items.push({ kind: 'block', type: 'menu_on_item', fields: { ITEM: it[1] } });
        if (pg) items.push({ kind: 'block', type: 'menu_on_page', fields: { SCREEN: pg[1] } });
        items.push({ kind: 'block', type: 'menu_goto', fields: { SCREEN: allScreens()[0][1] } });
      }
    }
    if (state.sprites.length >= 1) items.push({ kind: 'block', type: 'sprite_touch', fields: { A: state.sprites[0].id, B: state.sprites[0].id }, inputs: { X1: num(0), Y1: num(0), X2: num(10), Y2: num(0) } });
    if (types.has('tft')) items.push({ kind: 'block', type: 'tft_color', fields: { COLOR: '0xF800' } }, { kind: 'block', type: 'tft_rgb', inputs: { R: num(255), G: num(128), B: num(0) } });
    if (types.has('oled') || types.has('tft')) items.push({ kind: 'block', type: 'qr_wifi' }, ...(onEsp() ? [{ kind: 'block', type: 'qr_page' }] : []));
    if (left) items.push({ kind: 'button', text: '⋯ ' + t('Tous les blocs (interface complète)'), callbackKey: 'FULLUI' });
    if (!items.length) items.push({ kind: 'label', text: t('Ajoute des composants dans le montage : leurs blocs apparaîtront ici.') });
    // one group for each part, under its name
    const groups = new Map<string, any[]>();
    let name = '';
    for (const i of items) {
      const part = i.kind === 'block' && state.circuit.parts.find((p) => p.id === i.fields?.PART);
      if (part) name = state.label(part);
      const key = i.kind === 'block' ? name : '';
      groups.set(key, [...(groups.get(key) ?? []), i.kind === 'block' ? { gap: 14, ...i } : i]);
    }
    const free = groups.get('') ?? []; // buttons, blocks of no part
    groups.delete('');
    return [...free, ...[...groups].flatMap(([n, l]) => [{ kind: 'label', text: n }, ...l])];
  });
}

/* ---- Événements ---- */
Blockly.Blocks['event_button'] = {
  init(this: Blockly.Block) {
    this.jsonInit(translateBlockJson({
      message0: 'quand %1 est appuyé %2 %3',
      args0: [{ type: 'field_dropdown', name: 'PART', options: partOptions('button') }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }],
      colour: HUES.event,
      tooltip: 'S’exécute une fois à chaque appui, même pendant un « attendre ».',
    }));
  },
};
defineBlocks([{
  type: 'event_every',
  message0: 'toutes les %1 ms %2 %3',
  args0: [{ type: 'input_value', name: 'MS', check: 'Number' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }],
  colour: HUES.event,
  tooltip: 'S’exécute régulièrement, en même temps que le reste du programme.',
}]);

/* ---- Lot 5: music, serial input, stopwatch and timer ---- */
export const MELODIES: Record<string, [string, string, number]> = {
  lune: ['Au clair de la lune', 'do do do ré mi:2 ré:2 do mi ré ré do:1', 120],
  jacques: ['Frère Jacques', 'do ré mi do do ré mi do mi fa sol:2 mi fa sol:2', 120],
  anniv: ['Joyeux anniversaire', 'sol:8 sol:8 la sol do5 si:2 sol:8 sol:8 la sol ré5 do5:2', 110],
  joie: ['Ode à la joie', 'mi mi fa sol sol fa mi ré do do ré mi mi ré:8 ré:2', 120],
  victoire: ['Victoire', 'do:8 mi:8 sol:8 do5:4 sol:8 do5:2', 140],
};
const CHRONOS: [string, string][] = [['n° 1', '0'], ['n° 2', '1'], ['n° 3', '2']];
defineBlocks([
  {
    type: 'music_play', message0: 'jouer la mélodie %1 tempo %2 sur %3',
    args0: [{ type: 'field_input', name: 'NOTES', text: 'do ré mi fa sol:2' }, { type: 'input_value', name: 'TEMPO', check: 'Number' },
      { type: 'field_dropdown', name: 'PART', options: partOptions('buzzer') }],
    inputsInline: true, previousStatement: null, nextStatement: null, colour: C_SOUND,
    tooltip: 'Notes : do ré mi fa sol la si (+ chiffre d’octave : do5 = do aigu, # pour dièse : fa#). Durée après « : » : 1 ronde, 2 blanche, 4 noire (par défaut), 8 croche, 16 double croche. « - » = silence.',
  },
  {
    type: 'music_preset', message0: 'jouer %1 sur %2',
    args0: [{ type: 'field_dropdown', name: 'TUNE', options: Object.entries(MELODIES).map(([k, v]) => [v[0], k]) },
      { type: 'field_dropdown', name: 'PART', options: partOptions('buzzer') }],
    previousStatement: null, nextStatement: null, colour: C_SOUND,
  },
  { type: 'serial_received', message0: 'un message est arrivé du moniteur série ?', output: 'Boolean', colour: C_SERIAL, tooltip: 'Vrai quand une ligne complète a été tapée dans le moniteur série (touche Entrée).' },
  { type: 'serial_text', message0: 'message reçu (texte)', output: null, colour: C_SERIAL },
  { type: 'serial_number', message0: 'message reçu (nombre)', output: 'Number', colour: C_SERIAL },
  { type: 'wifi_connect', message0: '📶 se connecter au Wi-Fi %1 mot de passe %2', args0: [{ type: 'field_input', name: 'SSID', text: 'MaBox' }, { type: 'field_input', name: 'PASS', text: 'motdepasse' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 seulement. Attend la connexion 15 secondes au plus, puis écrit l’adresse de la carte dans le moniteur série (à taper dans le navigateur du téléphone, sur le même Wi-Fi).' },
  { type: 'wifi_portal', message0: '📱 choisir le Wi-Fi sur le téléphone, réseau de réglage %1', args0: [{ type: 'field_input', name: 'SSID', text: 'Regler-ma-carte' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 seulement. La première fois, la carte crée ce réseau Wi-Fi : le téléphone s’y connecte, une page montre les box autour, on choisit et on tape le mot de passe. La carte le garde. Pour changer de box : appuie sur BOOT juste après le démarrage. Le réglage se fait près de la carte, sur un réseau sans mot de passe.' },
  { type: 'ota_start', message0: '🛜 accepter le téléversement par Wi-Fi, carte %1 mot de passe %2', args0: [{ type: 'field_input', name: 'NAME', text: 'ma-carte' }, { type: 'field_input', name: 'PASS', text: 'change-moi' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 seulement, après la connexion au Wi-Fi. Téléverse une première fois avec le câble USB ; ensuite : Carte › Téléverser par Wi-Fi. Garde ce bloc dans chaque nouveau programme, sinon il faudra reprendre le câble. Le mot de passe empêche les autres d’envoyer un programme à ta carte : choisis le tien.' },
  { type: 'wifi_ok', message0: 'Wi-Fi connecté ?', output: 'Boolean', colour: HUES.comp },
  { type: 'wifi_ip', message0: 'adresse de la carte (IP)', output: null, colour: HUES.comp, tooltip: 'Par exemple 192.168.1.42 : tape-la dans le navigateur du téléphone.' },
  { type: 'web_start', message0: '🌐 ouvrir la page web %1', args0: [{ type: 'field_input', name: 'TITLE', text: 'Ma maison' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Après la connexion Wi-Fi : la carte devient un petit site, avec tes boutons et tes valeurs.' },
  { type: 'web_value', message0: 'montrer sur la page web %1 = %2', args0: [{ type: 'field_input', name: 'LABEL', text: 'Température' }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'La valeur s’affiche sur la page et se met à jour toute seule. Le même nom que dans l’éditeur de page : la jauge, la courbe ou le réglage de ce nom prend la valeur.' },
  { type: 'web_on_button', message0: 'quand on clique le bouton web %1 %2 %3', args0: [{ type: 'field_input', name: 'LABEL', text: 'Allumer' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.comp, tooltip: 'Un bouton sur la page web ; les blocs se lancent quand on le touche sur le téléphone.' },
  { type: 'wifi_create', message0: '📶 créer le Wi-Fi %1 mot de passe %2', args0: [{ type: 'field_input', name: 'SSID', text: 'MonESP32' }, { type: 'field_input', name: 'PASS', text: '' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 seulement. La carte fait son propre Wi-Fi, sans box ni Internet : le téléphone s’y connecte et la page s’ouvre (adresse 192.168.4.1). Mot de passe : 8 caractères au moins, ou rien.' },
  { type: 'web_on_change', message0: 'quand %1 change sur la page web %2 %3', args0: [{ type: 'field_dropdown', name: 'LABEL', options: webOptions('toggle', 'slider', 'color') }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.comp, tooltip: 'Les blocs se lancent quand on bouge ce curseur, cet interrupteur ou cette couleur sur le téléphone.' },
  { type: 'web_read', message0: 'réglage web %1', args0: [{ type: 'field_dropdown', name: 'LABEL', options: webOptions('slider') }], output: 'Number', colour: HUES.comp, tooltip: 'La position du curseur de la page web.' },
  { type: 'web_on', message0: 'interrupteur web %1 allumé ?', args0: [{ type: 'field_dropdown', name: 'LABEL', options: webOptions('toggle') }], output: 'Boolean', colour: HUES.comp },
  { type: 'web_color', message0: '%1 de la couleur web %2 (0-255)', args0: [{ type: 'field_dropdown', name: 'C', options: [['rouge', '16'], ['vert', '8'], ['bleu', '0']] }, { type: 'field_dropdown', name: 'LABEL', options: webOptions('color') }], output: 'Number', colour: HUES.comp, tooltip: 'Pour une LED RGB ou un ruban : la part de rouge, de vert ou de bleu de la couleur choisie sur le téléphone.' },
  { type: 'now_start', message0: '📡 parler aux cartes du groupe %1', args0: [{ type: 'field_input', name: 'GROUP', text: 'maison' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 seulement. Les cartes qui ont le même groupe s’entendent, sans box ni Internet (jusqu’à une centaine de mètres dehors). Dans la simulation, tu joues l’autre carte sur le téléphone. Les messages ne sont pas secrets.' },
  { type: 'now_send', message0: '📡 envoyer aux autres cartes %1 = %2', args0: [{ type: 'field_input', name: 'NAME', text: 'bouton' }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Un nombre ou un texte (200 lettres au plus), sous un nom. L’autre carte le reçoit avec le même nom. On peut le mettre dans « répéter indéfiniment » : une valeur qui ne change pas part 3 fois par seconde.' },
  { type: 'now_on', message0: 'quand une autre carte envoie %1 %2 %3', args0: [{ type: 'field_input', name: 'NAME', text: 'bouton' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.comp, tooltip: 'Les blocs se lancent à chaque message reçu sous ce nom.' },
  { type: 'now_value', message0: 'nombre reçu %1', args0: [{ type: 'field_input', name: 'NAME', text: 'bouton' }], output: 'Number', colour: HUES.comp, tooltip: 'Le dernier nombre envoyé par une autre carte sous ce nom.' },
  { type: 'now_text', message0: 'texte reçu %1', args0: [{ type: 'field_input', name: 'NAME', text: 'bouton' }], output: null, colour: HUES.comp, tooltip: 'Le dernier texte envoyé par une autre carte sous ce nom.' },
  { type: 'now_age', message0: 'secondes depuis le dernier %1 reçu', args0: [{ type: 'field_input', name: 'NAME', text: 'bouton' }], output: 'Number', colour: HUES.comp, tooltip: 'Pour savoir si l’autre carte répond encore. 9999 si rien n’est jamais arrivé.' },
  { type: 'net_weather', message0: '🌤 %1 à %2', args0: [{ type: 'field_dropdown', name: 'WHAT', options: WEATHER }, { type: 'field_input', name: 'CITY', text: 'Paris' }], output: null, colour: HUES.comp, tooltip: 'La météo d’Internet (open-meteo.com, gratuit, sans compte), relue toutes les 10 minutes. Trois villes au plus.' },
  { type: 'net_get', message0: '🌍 lire %1 donnée %2 toutes les %3 min, en %4', args0: [{ type: 'field_input', name: 'URL', text: 'https://api.coinbase.com/v2/prices/BTC-EUR/spot' }, { type: 'field_input', name: 'PATH', text: 'data.amount' }, { type: 'field_number', name: 'MIN', value: 10, min: 1, max: 1440, precision: 1 }, { type: 'field_dropdown', name: 'AS', options: [['nombre', 'n'], ['texte', 't']] }], output: null, colour: HUES.comp, tooltip: 'Lit une adresse qui répond en JSON et y prend une valeur : « data.amount », « results.0.name » (0 = le premier). Laisse vide pour toute la réponse. 8 blocs au plus.' },
  { type: 'net_notify', message0: '🔔 notification sur le canal %1 : %2', args0: [{ type: 'field_input', name: 'TOPIC', text: 'mon-canal-secret-4821' }, { type: 'input_value', name: 'TEXT' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'Envoie une notification au téléphone par Internet. Sur le téléphone : l’appli gratuite « ntfy », puis s’abonner au même canal. Le canal est public : choisis un nom difficile à deviner et n’envoie rien de privé. 5 secondes au moins entre deux.' },
  { type: 'bt_start', message0: '🔵 Bluetooth de la carte, nommée %1', args0: [{ type: 'field_input', name: 'NAME', text: 'MonESP32' }], previousStatement: null, nextStatement: null, colour: HUES.comp, tooltip: 'ESP32 : le Bluetooth est dans la carte, pas besoin de module. Android : associe « MonESP32 », puis ouvre l’appli « Serial Bluetooth Terminal ». Pas pour iPhone (Apple bloque ce Bluetooth-là).' },
  { type: 'wifi_time', message0: 'heure d’Internet (HH:MM:SS)', output: null, colour: HUES.comp, tooltip: 'L’heure exacte, prise sur Internet (heure de Paris, été/hiver automatiques).' },
  { type: 'event_rfid', message0: 'quand un badge est posé %1 %2', args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.event, tooltip: 'Les blocs à lancer une fois quand on pose un badge sur le lecteur RC522 (« numéro du badge » donne lequel).' },
  { type: 'event_bt', message0: 'quand un message Bluetooth arrive %1 %2', args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.event, tooltip: 'Les blocs à lancer quand le téléphone envoie un message (une ligne).' },
  {
    type: 'event_serial', message0: 'quand un message arrive du moniteur série %1 %2',
    args0: [{ type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: HUES.event,
  },
  { type: 'chrono_start', message0: 'démarrer le chrono %1', args0: [{ type: 'field_dropdown', name: 'N', options: CHRONOS }], previousStatement: null, nextStatement: null, colour: C_TIME, tooltip: 'Remet le chrono à zéro et le lance.' },
  { type: 'chrono_value', message0: 'temps du chrono %1 (secondes)', args0: [{ type: 'field_dropdown', name: 'N', options: CHRONOS }], output: 'Number', colour: C_TIME },
  { type: 'timer_start', message0: 'lancer le minuteur %1 pour %2 secondes', args0: [{ type: 'field_dropdown', name: 'N', options: CHRONOS }, { type: 'input_value', name: 'S', check: 'Number' }], inputsInline: true, previousStatement: null, nextStatement: null, colour: C_TIME },
  { type: 'timer_done', message0: 'minuteur %1 terminé ?', args0: [{ type: 'field_dropdown', name: 'N', options: CHRONOS }], output: 'Boolean', colour: C_TIME },
  { type: 'timer_left', message0: 'temps restant du minuteur %1 (secondes)', args0: [{ type: 'field_dropdown', name: 'N', options: CHRONOS }], output: 'Number', colour: C_TIME },
]);

/* ---- C++ code kept as it is (from « code → blocs ») ---- */
defineBlocks([
  {
    type: 'arduino_raw', message0: 'code C++ %1', args0: [{ type: 'field_input', name: 'CODE', text: '' }],
    previousStatement: null, nextStatement: null, colour: HUES.cpp, tooltip: 'Une ligne de C++ écrite telle quelle dans le programme.',
  },
  {
    type: 'arduino_raw_value', message0: 'valeur C++ %1', args0: [{ type: 'field_input', name: 'CODE', text: '0' }],
    output: null, colour: HUES.cpp, tooltip: 'Une valeur écrite en C++ : une case de tableau, la fonction d’une bibliothèque…',
  },
  {
    type: 'arduino_raw_def', message0: 'C++ gardé tel quel : %1', args0: [{ type: 'field_label_serializable', name: 'TITLE', text: '' }],
    colour: HUES.cpp, tooltip: 'Une fonction recopiée telle quelle depuis le code importé.',
  },
]);

/* ---- Unit tests: a block checks that a value is the expected one, shown green or red ---- */
defineBlocks([{
  type: 'test_egal', message0: 'tester %1 : %2 doit valoir %3', args0: [
    { type: 'field_input', name: 'NOM', text: 'calcul' }, { type: 'input_value', name: 'VALUE' }, { type: 'input_value', name: 'EXPECTED' }],
  inputsInline: true, previousStatement: null, nextStatement: null, colour: HUES.test,
  tooltip: 'Vérifie qu’une valeur est celle attendue. Le résultat (vert ou rouge) s’affiche dans l’onglet Aide, « Résultats des tests ».',
}]);

/* Maths with several choices and a scale change */
Blockly.Blocks['math_map'] = {
  init(this: Blockly.Block) {
    const v = (name: string) => ({ type: 'input_value', name, check: 'Number' });
    this.jsonInit(translateBlockJson({
      message0: 'convertir %1 de %2 à %3 vers %4 à %5',
      args0: [v('VALUE'), v('FROM_LOW'), v('FROM_HIGH'), v('TO_LOW'), v('TO_HIGH')],
      inputsInline: true,
      output: 'Number',
      colour: HUES.math,
      tooltip: 'Remet une valeur à l’échelle : 512 entre 0 et 1023 devient 128 entre 0 et 255. Utile pour un capteur ou un servo.',
    }));
  },
};
