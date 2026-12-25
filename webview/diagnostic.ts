/* « Tester ma carte » : a test programme made from the circuit (each output shown in turn, each input written
 * on the serial monitor), then a checklist with the usual fix for each thing that does not work. */
import type { Circuit, CPart, PartType } from './circuit';

const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const say = (s: string) => ({ type: 'arduino_serial_print', inputs: { TEXT: txt(s) } });
const sayVal = (label: string, value: any) => ({ type: 'arduino_serial_print', inputs: { TEXT: { block: { type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: txt(label + ' : '), ADD1: { block: value } } } } } });
const wait = (ms: number) => ({ type: 'arduino_delay', inputs: { MS: num(ms) } });
const chain = (blocks: any[]) => {
  const list = blocks.filter(Boolean);
  for (let i = list.length - 1; i > 0; i--) {
    let tail = list[i - 1];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: list[i] };
  }
  return list[0];
};
const repeat = (n: number, body: any[]) => ({ type: 'controls_repeat_ext', inputs: { TIMES: num(n), DO: { block: chain(body) } } });

/** What the user should see for each part, and what to check when it is not the case. */
const CHECKS: Partial<Record<PartType, { see: string; fix: string }>> = {
  led: { see: 'clignote 3 fois', fix: 'Retourne la LED (la patte longue va du côté de la broche), vérifie la résistance et le numéro de la broche (onglet Câblage).' },
  rgb: { see: 'devient rouge, puis verte, puis bleue', fix: 'Vérifie la patte commune (la plus longue) sur GND et une résistance sur chaque couleur.' },
  buzzer: { see: 'fait un bip aigu', fix: 'Vérifie le sens du buzzer (+ vers la broche) ; un buzzer « actif » ne fait qu’un seul son.' },
  servo: { see: 'tourne d’un côté, de l’autre, puis revient au milieu', fix: 'Fil marron/noir au GND, rouge au 5V, orange/jaune sur la broche. Un servo qui tremble manque de courant : alimente-le à part.' },
  lcd: { see: 'affiche « Test OK »', fix: 'Écran allumé mais vide ou plein de cases : règle le contraste (vis bleue derrière, ou V0). Rien du tout : vérifie l’adresse I2C (0x27 / 0x3F) et SDA/SCL.' },
  oled: { see: 'affiche « Test OK »', fix: 'Vérifie SDA (A4) et SCL (A5), l’adresse (0x3C / 0x3D) et la puce (SSD1306 ou SH1106 pour un 1,3").' },
  tft: { see: 'affiche « Test OK »', fix: 'Vérifie les fils SPI (13, 11, CS, DC, RESET) et que l’écran est bien alimenté (LED sur 3,3 V ou 5 V selon le modèle).' },
  display: { see: 'affiche des chiffres', fix: 'Vérifie les fils DATA, CLOCK et LATCH.' },
  seg4: { see: 'affiche 1234', fix: 'Vérifie les broches des segments et des chiffres, et le modèle (cathode ou anode commune).' },
  tm1637: { see: 'affiche 1234', fix: 'Vérifie CLK et DIO, et l’alimentation 5V.' },
  pca9685: { see: 'fait tourner le servo de la sortie 0', fix: 'Vérifie SDA et SCL, le courant des servos sur le bornier V+ (5 V), et le GND commun avec la carte.' },
  ht16k33: { see: 'affiche 1234', fix: 'Vérifie SDA et SCL, l’alimentation, et l’adresse (0x70 si aucun pont n’est soudé au dos).' },
  max7219: { see: 'affiche 12345678', fix: 'Vérifie DIN, CS et CLK, et l’alimentation 5V. Le côté des fils est l’entrée (DIN, pas DOUT).' },
  strip: { see: 's’allume en couleur', fix: 'Vérifie le sens du ruban (flèche DIN vers la sortie), une résistance de 330 Ω sur DIN, et une alimentation assez forte.' },
  button: { see: 'passe de 0 à 1 quand tu appuies', fix: 'Le bouton doit être relié entre la broche et GND, en diagonale sur un bouton à 4 pattes.' },
  pot: { see: 'donne une valeur qui change de 0 à 1023 quand tu tournes', fix: 'La patte du milieu va sur une broche A0-A5, les deux autres sur 5V et GND.' },
  light: { see: 'donne une valeur qui change quand tu caches le capteur', fix: 'Vérifie la résistance de 10 kΩ du pont diviseur et la broche analogique.' },
  temp: { see: 'donne une température normale (15 à 30 °C)', fix: 'Valeur folle : le capteur est peut-être monté à l’envers (il chauffe !) ; débranche-le vite et retourne-le.' },
  ultrasonic: { see: 'donne une distance qui change quand tu approches la main', fix: 'TRIG et ECHO ne doivent pas être inversés ; 0 cm ou rien : vérifie le 5V.' },
  dht: { see: 'donne température et humidité', fix: 'Il faut une résistance de 10 kΩ entre DATA et 5V (déjà présente sur les modules à 3 broches).' },
  joystick: { see: 'donne des valeurs qui changent quand tu le bouges', fix: 'VRx et VRy sur des broches A0-A5, et le 5V.' },
  pir: { see: 'passe à 1 quand tu bouges devant', fix: 'Le capteur met environ 1 minute à se réveiller après la mise sous tension.' },
};

/** The test programme, as a Blockly workspace (JSON), and the list of checks for the user. */
export function diagnosticProgramme(c: Circuit, label: (p: CPart) => string) {
  const outs: any[] = [say('=== Test de la carte ===')];
  const ins: any[] = [];
  const checks: { id: string; name: string; see: string; fix: string; input: boolean }[] = [];
  for (const p of c.parts) {
    const ck = CHECKS[p.type];
    if (!ck) continue;
    const name = label(p);
    const P = { PART: p.id };
    let out: any[] | null = null, val: any = null;
    switch (p.type) {
      case 'led': out = [repeat(3, [{ type: 'comp_led', fields: { ...P, STATE: 'HIGH' } }, wait(300), { type: 'comp_led', fields: { ...P, STATE: 'LOW' } }, wait(300)])]; break;
      case 'rgb': out = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [0, 0, 0]].flatMap(([r, g, b]) => [{ type: 'comp_rgb_mix', fields: P, inputs: { R: num(r), G: num(g), B: num(b) } }, wait(500)]); break;
      case 'buzzer': out = [{ type: 'comp_tone', fields: P, inputs: { FREQ: num(1000), DURATION: num(300) } }, wait(400)]; break;
      case 'servo': out = [0, 180, 90].flatMap((a) => [{ type: 'comp_servo', fields: P, inputs: { ANGLE: num(a) } }, wait(700)]); break;
      case 'pca9685': out = [0, 180, 90].flatMap((a) => [{ type: 'comp_pca_servo', fields: P, inputs: { N: num(0), ANGLE: num(a) } }, wait(700)]); break;
      case 'lcd': case 'oled': case 'tft':
        out = [{ type: 'comp_scr_align', fields: { ...P, ALIGN: '1' }, inputs: { TEXT: txt('Test OK'), ROW: num(1) } }, { type: 'comp_scr_align', fields: { ...P, ALIGN: '1' }, inputs: { TEXT: txt(name.slice(0, 16)), ROW: num(2) } }, wait(1000)];
        break;
      case 'tm1637': out = [{ type: 'comp_tm_number', fields: P, inputs: { NUM: num(1234) } }, wait(1000)]; break;
      case 'max7219': out = [{ type: 'comp_seg_text', fields: { ...P, ALIGN: '0' }, inputs: { TEXT: txt('12345678'), MS: num(300) } }, wait(1000)]; break;
      case 'seg4': case 'ht16k33': out = [{ type: 'comp_seg_number', fields: { ...P, DEC: '0', PAD: '0', UNIT: '', BIG: '0' }, inputs: { NUM: num(1234) } }, wait(1000)]; break;
      case 'display': out = [{ type: 'comp_display', fields: P, inputs: { NUM: num(42) } }, wait(1000)]; break;
      case 'button': val = { type: 'comp_button', fields: P }; break;
      case 'pot': val = { type: 'comp_pot', fields: P }; break;
      case 'light': val = { type: 'comp_light', fields: P }; break;
      case 'temp': val = { type: 'comp_temp', fields: P }; break;
      case 'ultrasonic': val = { type: 'comp_distance', fields: P }; break;
      case 'pir': val = { type: 'comp_pir', fields: P }; break;
      default: break;
    }
    if (out) outs.push(say(`${name} : ${ck.see}`), ...out);
    if (val) ins.push(sayVal(name, val));
    if (out || val) checks.push({ id: p.id, name, see: ck.see, fix: ck.fix, input: !!val });
  }
  outs.push(say('=== Fin des sorties. Les entrées sont écrites toutes les 0,5 s ==='));
  if (ins.length) ins.push(say('---'), wait(500));
  const workspace = {
    blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', x: 20, y: 20, inputs: { SETUP: { block: chain(outs) }, ...(ins.length ? { LOOP: { block: chain(ins) } } : {}) } }] },
  };
  return { workspace, checks };
}
