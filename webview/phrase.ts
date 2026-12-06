/* « Dis-moi ce que tu veux » : a French sentence → parts + blocks. Simple rules, offline.
   « allume la LED quand il fait noir » → light sensor + LED + if/else. */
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
  return list[0] ?? null;
};

interface Sensor { role: string; type: PartType; words: RegExp; label: string; read: (id: string) => any; op?: 'LT' | 'GT'; def?: number; unit: string; bool?: boolean; extra?: Record<string, string> }
// order matters: the first that matches wins (« bouton » before « son »…)
const SENSORS: (Sensor & { lowWords?: RegExp; lowDef?: number })[] = [
  { role: 'rfid', type: 'rfid', words: /badge|rfid|carte sans contact/, label: 'on pose un badge', read: (id) => ({ type: 'comp_rfid_read', fields: { PART: id } }), unit: '', bool: true },
  { role: 'button', type: 'button', words: /bouton|appui|appuie|presse|clique/, label: 'on appuie sur le bouton', read: (id) => ({ type: 'comp_button', fields: { PART: id } }), unit: '', bool: true },
  { role: 'pir', type: 'pir', words: /mouvement|bouge|(?<![a-zé])passe|quelqu.un|intrus|pr[ée]sence/, label: 'un mouvement est détecté', read: (id) => ({ type: 'comp_pir', fields: { PART: id } }), unit: '', bool: true },
  { role: 'dist', type: 'ultrasonic', words: /distance|proche|pr[eè]s|obstacle|approche|cm\b|recul/, label: 'la distance', read: (id) => ({ type: 'comp_distance', fields: { PART: id } }), op: 'LT', def: 20, unit: 'cm' },
  { role: 'soil', type: 'soil', words: /plante|terre|sol\b|arros|pot de fleur/, label: 'l’humidité de la terre', read: (id) => ({ type: 'comp_soil', fields: { PART: id } }), op: 'LT', def: 30, unit: '%' },
  { role: 'rain', type: 'rain', words: /pluie|pleut/, label: 'la pluie', read: (id) => ({ type: 'comp_rain', fields: { PART: id } }), op: 'GT', def: 30, unit: '%' },
  { role: 'gas', type: 'gas', words: /gaz|fum[ée]e/, label: 'le gaz', read: (id) => ({ type: 'comp_gas', fields: { PART: id } }), op: 'GT', def: 40, unit: '%' },
  { role: 'flame', type: 'flame', words: /flamme|incendie|feu\b/, label: 'la flamme', read: (id) => ({ type: 'comp_flame', fields: { PART: id } }), op: 'GT', def: 30, unit: '%' },
  { role: 'hum', type: 'dht', words: /humidit|humide/, label: 'l’humidité de l’air', read: (id) => ({ type: 'comp_dht', fields: { PART: id, WHAT: 'H' } }), op: 'GT', def: 70, unit: '%' },
  { role: 'temp', type: 'temp', words: /chaud|temp[ée]rature|degr|°|froid|chauffe/, lowWords: /froid|gel/, lowDef: 15, label: 'la température', read: (id) => ({ type: 'comp_temp', fields: { PART: id } }), op: 'GT', def: 28, unit: '°C' },
  { role: 'sound', type: 'sound', words: /bruit|son\b|sonore|tape|claque|crie|fort\b/, label: 'le bruit', read: (id) => ({ type: 'comp_sound', fields: { PART: id } }), op: 'GT', def: 60, unit: '%' },
  { role: 'light', type: 'light', words: /noir|nuit|sombre|lumi[eè]re|jour|clair|soleil|obscur/, lowWords: /noir|nuit|sombre|obscur/, lowDef: 30, label: 'la lumière', read: (id) => ({ type: 'comp_light', fields: { PART: id } }), op: 'GT', def: 60, unit: '%' },
  { role: 'pot', type: 'pot', words: /potentiom|molette/, label: 'le potentiomètre', read: (id) => ({ type: 'comp_pot', fields: { PART: id } }), op: 'GT', def: 512, unit: '' },
];

interface Action { role: string; type: PartType; words: RegExp; label: string; on: (id: string, s: string) => any; off?: (id: string) => any }
const ACTIONS: Action[] = [
  { role: 'servo', type: 'servo', words: /servo|porte|barri[eè]re|ouvr|trappe|bras/, label: 'tourner le servo (ouvrir)', on: (id) => ({ type: 'comp_servo', fields: { PART: id }, inputs: { ANGLE: num(90) } }), off: (id) => ({ type: 'comp_servo', fields: { PART: id }, inputs: { ANGLE: num(0) } }) },
  { role: 'relay', type: 'relay', words: /relais|ventilat|ventilo|pompe|lampe|chauffage|radiateur|arros/, label: 'allumer le relais', on: (id) => ({ type: 'comp_relay', fields: { PART: id, STATE: 'HIGH' } }), off: (id) => ({ type: 'comp_relay', fields: { PART: id, STATE: 'LOW' } }) },
  { role: 'motor', type: 'motor', words: /moteur|roue|tourne(r)? le moteur/, label: 'faire tourner le moteur', on: (id) => ({ type: 'comp_motor', fields: { PART: id, DIR: '1' }, inputs: { SPEED: num(80) } }), off: (id) => ({ type: 'comp_motor_stop', fields: { PART: id } }) },
  { role: 'rgb', type: 'rgb', words: /rouge|vert|bleu|couleur|rgb/, label: 'mettre la LED RGB en couleur', on: (id, s) => ({ type: 'comp_rgb', fields: { PART: id, COLOR: /vert/.test(s) ? '0,255,0' : /bleu/.test(s) ? '0,0,255' : '255,0,0' } }), off: (id) => ({ type: 'comp_rgb', fields: { PART: id, COLOR: '0,0,0' } }) },
  { role: 'buzzer', type: 'buzzer', words: /buzzer|sonne|bip|alarme|sir[eè]ne|son |musique|alerte|pr[ée]vien/, label: 'faire sonner le buzzer', on: (id) => ({ type: 'comp_tone', fields: { PART: id }, inputs: { FREQ: num(1000), DURATION: num(200) } }) },
  { role: 'led', type: 'led', words: /led|lumi[eè]re|lampe|allume|[ée]claire|clignot|veilleuse/, label: 'allumer la LED', on: (id) => ({ type: 'comp_led', fields: { PART: id, STATE: 'HIGH' } }), off: (id) => ({ type: 'comp_led', fields: { PART: id, STATE: 'LOW' } }) },
];

export interface Understood { parts: [string, PartType][]; summary: string[]; program: (ids: Record<string, string>) => any; ok: boolean }

const norm = (s: string) => s.toLowerCase().normalize('NFC').replace(/[’']/g, ' ');

export function understand(sentence: string): Understood {
  const s = norm(' ' + sentence + ' ');
  // split « quand / si / dès que / lorsque » : before = what to do, after = the condition
  const m = /\b(quand\b|si\b|s il\b|lorsqu|d[eè]s qu|chaque fois qu)/.exec(s);
  const condPart = m ? s.slice(m.index) : '';
  const actPart = m ? s.slice(0, m.index) + ' ' + s.slice(m.index).replace(/^[^,]*,/, '') : s;
  const screenWords = /[ée]cran|affich|lcd|montre|[ée]cri/;
  let sensor = condPart ? SENSORS.find((x) => x.words.test(condPart)) : SENSORS.find((x) => x.bool && x.words.test(s));
  if (!sensor && screenWords.test(s)) sensor = SENSORS.find((x) => x.words.test(s)); // « affiche la température »
  const measureOnly = !!sensor && !sensor.bool && !condPart;
  // actions: every one named (the light sensor's « lumière » is not an LED when it is in the condition)
  const actText = measureOnly ? '' : sensor ? actPart : s;
  let acts = ACTIONS.filter((a) => a.words.test(actText));
  if (acts.some((a) => a.role === 'relay') && !/led/.test(actText)) acts = acts.filter((a) => a.role !== 'led' || /clignot/.test(actText));
  if (acts.some((a) => a.role === 'rgb')) acts = acts.filter((a) => a.role !== 'led');
  const screen = screenWords.test(s);
  const blink = /clignot/.test(s);
  const neg = /[ée]tein|arr[eê]te|ferme|coupe/.test(actText);
  const parts: [string, PartType][] = [];
  if (sensor) parts.push([sensor.role, sensor.type]);
  for (const a of acts) parts.push([a.role, a.type]);
  if (screen) parts.push(['screen', 'lcd']);
  if (!acts.length && !screen && sensor) parts.push(['screen', 'lcd']); // a sensor alone: show its value
  // threshold: a number in the sentence, else the low/high default
  let op = sensor?.op, thr = sensor?.def;
  if (sensor?.lowWords?.test(condPart)) (op = 'LT'), (thr = sensor.lowDef);
  if (sensor && !sensor.bool) {
    if (/moins|en dessous|inf[ée]rieur|sous /.test(condPart)) op = 'LT';
    if (/plus de|au.dessus|sup[ée]rieur|d[ée]passe/.test(condPart)) op = 'GT';
    const n = /(\d+(?:[.,]\d+)?)/.exec(condPart);
    if (n) thr = Number(n[1].replace(',', '.'));
  }
  const condLabel = !sensor ? '' : sensor.bool ? sensor.label : `${sensor.label} ${op === 'LT' ? 'est sous' : 'dépasse'} ${thr} ${sensor.unit}`.trim();
  const summary: string[] = [];
  if (sensor && !measureOnly) summary.push(`👀 Quand ${condLabel}`);
  for (const a of acts) summary.push(`👉 ${neg && a.off ? a.label.replace(/allumer|tourner|faire tourner|ouvrir/, 'arrêter') : blink && a.role === 'led' ? 'faire clignoter la LED' : a.role === 'rgb' ? `mettre la LED RGB en ${/vert/.test(s) ? 'vert' : /bleu/.test(s) ? 'bleu' : 'rouge'}` : a.label}${sensor && a.off ? ' — sinon le contraire' : ''}`);
  if (screen || (!acts.length && sensor)) summary.push(sensor && !sensor.bool ? `🖥 afficher la mesure sur l’écran LCD` : '🖥 écrire un message sur l’écran LCD');
  const program = (ids: Record<string, string>) => {
    const doOn = (a: Action) => (neg && a.off ? a.off(ids[a.role]) : blink && a.role === 'led' ? chain(a.on(ids[a.role], s), wait(250), a.off!(ids[a.role]), wait(250)) : a.on(ids[a.role], s));
    const doOff = (a: Action) => (neg ? a.on(ids[a.role], s) : a.off ? a.off(ids[a.role]) : null);
    const show = screen || (!acts.length && sensor);
    const scr = (text: string, row: number) => ({ type: 'comp_scr_align', fields: { PART: ids.screen, ALIGN: '1' }, inputs: { TEXT: txt(text), ROW: num(row) } });
    const value = sensor && !sensor.bool && show ? { type: 'comp_scr_value', fields: { PART: ids.screen }, inputs: { LABEL: txt(sensor.role === 'temp' ? 'Temp' : sensor.role === 'dist' ? 'Distance' : 'Mesure'), VALUE: { block: sensor.read(ids[sensor.role]) }, UNIT: txt(sensor.unit), ROW: num(1) } } : null;
    if (!sensor) return chain(...acts.map(doOn), show ? scr('Bonjour !', 1) : null, acts.some((a) => a.role === 'buzzer') ? wait(800) : null);
    if (measureOnly) return chain(value, wait(500));
    const read = sensor.read(ids[sensor.role]);
    const cond = sensor.bool ? { block: read } : { block: { type: 'logic_compare', fields: { OP: op }, inputs: { A: { block: read }, B: num(thr!) } } };
    const yes = chain(...acts.map(doOn), show && sensor.bool ? scr('Détecté !', 2) : null, show && !sensor.bool ? scr('ATTENTION', 2) : null);
    const no = chain(...acts.map(doOff), show ? scr('', 2) : null);
    const ifb = yes ? { type: 'controls_if', ...(no ? { extraState: { hasElse: true } } : {}), inputs: { IF0: cond, DO0: { block: yes }, ...(no ? { ELSE: { block: no } } : {}) } } : null;
    return chain(value, ifb, wait(sensor.bool ? 50 : 200));
  };
  return { parts, summary, program, ok: !!(sensor || acts.length || screen) };
}

export const PHRASE_EXAMPLES = [
  'allume la LED quand il fait noir',
  'fais sonner le buzzer quand quelqu’un passe',
  'ouvre la porte quand on appuie sur le bouton',
  'allume le ventilateur quand la température dépasse 30 degrés',
  'arrose la plante quand la terre est sèche',
  'fais clignoter la LED',
  'mets la LED en rouge si un objet est à moins de 10 cm',
  'affiche la température sur l’écran',
];
