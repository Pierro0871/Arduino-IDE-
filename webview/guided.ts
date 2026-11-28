import type { Project } from './examples';
import { blinkProject, feuProject, chronoProject, radarProject, meteoProject, ventiloProject, codeProject } from './examples';

/* Guided projects: a complete project, its level, and the steps the lesson bubbles follow. */

type Blk = { type: string; fields?: any; inputs?: any; extraState?: any; next?: any; x?: number; y?: number };
const B = (type: string, fields: any = {}, inputs: Record<string, Blk> = {}, extraState?: any): Blk => {
  const ins: any = {};
  for (const k of Object.keys(inputs)) ins[k] = { block: inputs[k] };
  return { type, fields, inputs: ins, ...(extraState ? { extraState } : {}) };
};
const seq = (...blocks: Blk[]): Blk => {
  for (let i = 0; i < blocks.length - 1; i++) {
    let tail = blocks[i];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: blocks[i + 1] };
  }
  return blocks[0];
};
const N = (n: number): Blk => B('math_number', { NUM: n });
const T = (t: string): Blk => B('text', { TEXT: t });
const get = (id: string): Blk => B('variables_get', { VAR: { id } });
const set = (id: string, v: Blk): Blk => B('variables_set', { VAR: { id } }, { VALUE: v });
const add = (a: Blk, b: Blk): Blk => B('math_arithmetic', { OP: 'ADD' }, { A: a, B: b });
const mul = (a: Blk, b: Blk): Blk => B('math_arithmetic', { OP: 'MULTIPLY' }, { A: a, B: b });
const cmp = (op: string, a: Blk, b: Blk): Blk => B('logic_compare', { OP: op }, { A: a, B: b });
const join = (...items: Blk[]): Blk => {
  const inputs: any = {};
  items.forEach((x, i) => (inputs['ADD' + i] = x));
  return B('text_join', {}, inputs, { itemCount: items.length });
};
const programme = (setup: Blk | null, loop: Blk | null): Blk => {
  const inputs: any = {};
  if (setup) inputs.SETUP = setup;
  if (loop) inputs.LOOP = loop;
  return { ...B('arduino_programme', {}, inputs), x: 20, y: 20 };
};
const project = (blocks: Blk[], circuit: any[], variables?: { name: string; id: string }[]): Project => ({
  version: 1,
  workspace: { blocks: { languageVersion: 0, blocks }, ...(variables ? { variables } : {}) },
  circuit,
});

/** Lock: type a 4-digit code on the keypad, the servo opens if it is right. */
function serrureProject(): Project {
  const vars = [{ name: 'essai', id: 'v_essai' }, { name: 'compteur', id: 'v_cpt' }, { name: 'touche', id: 'v_k' }];
  const loop = seq(
    set('v_k', B('comp_key_digit', { PART: 'clavier' })),
    B('controls_if', {}, {
      IF0: cmp('GTE', get('v_k'), N(0)),
      DO0: seq(
        set('v_essai', add(mul(get('v_essai'), N(10)), get('v_k'))),
        B('math_change', { VAR: { id: 'v_cpt' } }, { DELTA: N(1) }),
        B('arduino_delay', {}, { MS: N(300) }),
      ),
    }),
    B('controls_if', {}, {
      IF0: cmp('EQ', get('v_cpt'), N(4)),
      DO0: seq(
        B('controls_if', {}, {
          IF0: cmp('EQ', get('v_essai'), N(1234)),
          DO0: seq(
            B('comp_servo', { PART: 'bras' }, { ANGLE: N(90) }),
            B('arduino_delay', {}, { MS: N(2000) }),
            B('comp_servo', { PART: 'bras' }, { ANGLE: N(0) }),
          ),
        }),
        set('v_essai', N(0)),
        set('v_cpt', N(0)),
        B('arduino_delay', {}, { MS: N(200) }),
      ),
    }),
    B('arduino_delay', {}, { MS: N(20) }),
  );
  return {
    ...project([programme(null, loop)], [
      { id: 'clavier', type: 'keypad', name: 'Clavier' },
      { id: 'bras', type: 'servo', name: 'Verrou', pin: 9 },
    ], vars),
  };
}

/** Countdown on the two-digit display: 10, 9… 0. */
function compteProject(): Project {
  const loop = B('controls_for', { VAR: { id: 'v_i' } }, {
    FROM: N(1), TO: N(10), BY: N(1),
    DO: seq(
      B('comp_display', { PART: 'aff' }, { NUM: B('math_arithmetic', { OP: 'MINUS' }, { A: N(10), B: get('v_i') }) }),
      B('arduino_delay', {}, { MS: N(1000) }),
    ),
  });
  return project([programme(null, seq(loop, B('arduino_delay', {}, { MS: N(2000) })))], [
    { id: 'aff', type: 'display', name: 'Afficheur' },
  ], [{ name: 'i', id: 'v_i' }]);
}

/** A button lights the LED while it is held. */
function boutonLedProject(): Project {
  const loop = B('controls_if', {}, {
    IF0: B('comp_button', { PART: 'bouton' }),
    DO0: B('comp_led', { PART: 'led', STATE: 'HIGH' }),
    ELSE: B('comp_led', { PART: 'led', STATE: 'LOW' }),
  }, { hasElse: true });
  return project([programme(null, loop)], [
    { id: 'bouton', type: 'button', name: 'Bouton', color: 'blue', pin: 2 },
    { id: 'led', type: 'led', name: 'LED', color: 'red', pin: 9 },
  ]);
}

/** Temperature and humidity on the 16×2 screen. */
function thermoProject(): Project {
  const loop = seq(
    B('comp_lcd_print', { PART: 'ecran' }, { TEXT: join(T('Temp : '), B('comp_dht', { PART: 'dht', WHAT: 'T' }), T(' C')), ROW: N(1), COL: N(1) }),
    B('comp_lcd_print', { PART: 'ecran' }, { TEXT: join(T('Humidite : '), B('comp_dht', { PART: 'dht', WHAT: 'H' }), T(' %')), ROW: N(2), COL: N(1) }),
    B('arduino_delay', {}, { MS: N(1000) }),
  );
  return project([programme(null, loop)], [
    { id: 'dht', type: 'dht', name: 'Capteur' },
    { id: 'ecran', type: 'lcd', name: 'Écran' },
  ]);
}

/** A small robot: two wheels, it turns when the radar sees something closer than 15 cm. */
function robotProject(): Project {
  const loop = seq(
    set('v_d', B('comp_distance', { PART: 'radar' })),
    B('controls_if', {}, {
      IF0: cmp('LT', get('v_d'), N(15)),
      DO0: seq(
        B('comp_motor', { PART: 'roueG', DIR: '-1' }, { SPEED: N(60) }),
        B('comp_motor', { PART: 'roueD', DIR: '1' }, { SPEED: N(60) }),
        B('arduino_delay', {}, { MS: N(400) }),
      ),
      ELSE: seq(
        B('comp_motor', { PART: 'roueG', DIR: '1' }, { SPEED: N(70) }),
        B('comp_motor', { PART: 'roueD', DIR: '1' }, { SPEED: N(70) }),
      ),
    }),
    B('arduino_delay', {}, { MS: N(50) }),
  );
  return project([programme(null, loop)], [
    { id: 'radar', type: 'ultrasonic', name: 'Radar' },
    { id: 'roueG', type: 'motor', name: 'Roue gauche' },
    { id: 'roueD', type: 'motor', name: 'Roue droite' },
  ], [{ name: 'distance', id: 'v_d' }]);
}

export interface GuidedProject {
  id: string;
  title: string;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé';
  goal: string;
  make: () => Project;
  steps: string[];
}

export const GUIDED: GuidedProject[] = [
  { id: 'blink', level: 'Débutant', title: 'Clignotement', goal: 'Une LED qui clignote toute seule.', make: blinkProject,
    steps: ['Le programme s’exécute dans « répéter indéfiniment » : allumer, attendre, éteindre, attendre.', 'Change le temps d’attente pour accélérer ou ralentir le clignotement.', 'Lance la simulation pour voir la LED clignoter.'] },
  { id: 'bouton', level: 'Débutant', title: 'Bouton et LED', goal: 'La LED s’allume tant qu’on tient le bouton.', make: boutonLedProject,
    steps: ['Le bouton est relié à la broche 2 et au GND : la broche est lue avec « entrée (bouton) ».', 'Si le bouton est appuyé, on allume la LED ; sinon on l’éteint.', 'Simule et clique sur le bouton du montage.'] },
  { id: 'compte', level: 'Débutant', title: 'Compte à rebours', goal: 'L’afficheur compte de 10 à 0.', make: compteProject,
    steps: ['Une boucle « pour i de 1 à 10 » fait le décompte.', 'À chaque tour, l’afficheur reçoit 10 moins i.', 'Une pause de 1 seconde rend le décompte lisible.'] },
  { id: 'feu', level: 'Débutant', title: 'Feu tricolore', goal: 'Trois LEDs qui se suivent comme un feu.', make: feuProject,
    steps: ['Chaque LED a sa propre étape : allumer, attendre, éteindre.', 'Les durées sont différentes pour le vert, l’orange et le rouge.', 'Vérifie avec les défis (onglet Défis) que les trois LEDs s’allument.'] },
  { id: 'thermo', level: 'Intermédiaire', title: 'Thermomètre sur écran', goal: 'Température et humidité affichées sur un écran LCD.', make: thermoProject,
    steps: ['Le capteur DHT22 donne la température et l’humidité.', 'Chaque ligne de l’écran reçoit un texte assemblé avec « créer un texte avec ».', 'Le capteur n’est lu qu’une fois toutes les deux secondes : c’est normal.'] },
  { id: 'serrure', level: 'Intermédiaire', title: 'Serrure à code', goal: 'Un code à 4 chiffres ouvre le verrou (le servo).', make: serrureProject,
    steps: ['On lit une touche : « chiffre appuyé » donne le chiffre, ou -1 si rien.', 'Le code se construit : essai × 10 + chiffre, à chaque touche.', 'Au 4e chiffre, on compare à 1234 : si c’est juste, le servo tourne à 90°.'] },
  { id: 'reflexe', level: 'Intermédiaire', title: 'Jeu de réflexes', goal: 'Appuie le plus vite possible quand la LED s’allume.', make: chronoProject,
    steps: ['Le chrono démarre quand la LED s’allume.', 'Le temps est arrêté dès que tu appuies sur le bouton.', 'Le temps de réaction s’affiche sur l’écran.'] },
  { id: 'radar', level: 'Avancé', title: 'Radar de recul', goal: 'Une alarme qui s’accélère quand un obstacle approche.', make: radarProject,
    steps: ['Le capteur ultrason mesure la distance en cm.', 'Trois zones : loin, moyen, près, avec une couleur et un son différents.', 'Bouge le curseur du capteur pour simuler un obstacle.'] },
  { id: 'ventilo', level: 'Avancé', title: 'Ventilateur automatique', goal: 'Le moteur tourne plus vite quand il fait chaud.', make: ventiloProject,
    steps: ['La vitesse dépend de la température : 0 % à 20 °C, 100 % à 30 °C.', '« contraindre » garde la vitesse entre 0 et 100.', 'Règle la température avec le curseur du capteur.'] },
  { id: 'robot', level: 'Avancé', title: 'Robot simple', goal: 'Un robot à deux roues qui évite les obstacles.', make: robotProject,
    steps: ['Les deux roues avancent ; le radar mesure la distance devant.', 'Si un obstacle est à moins de 15 cm, la roue gauche recule et la droite avance : le robot tourne.', 'Chaque roue est un moteur avec son pont en H (L298N) : relie-les en vérifiant les broches.'] },
  { id: 'verrou', level: 'Avancé', title: 'Verrou au clavier', goal: 'Le servo tourne selon la touche tapée sur le clavier.', make: codeProject,
    steps: ['Le clavier 4×4 donne la touche appuyée.', 'La touche A tourne le verrou, la touche B le ramène.', 'Ce projet est une base pour une vraie serrure.'] },
];
