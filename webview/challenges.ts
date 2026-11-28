import type { Circuit, SimMap } from './circuit';

/** What the simulation saw, sample by sample (filled by main.ts while it runs). */
export interface Sample {
  leds: Record<string, boolean>;
  buttons: Record<string, boolean>;
  buzz: boolean;
  servos: Record<string, number>;
  pots: Record<string, number>;
  distances: Record<string, number>;
  screenText: string;
  oledPixels: number;
}
export const recording: Sample[] = [];

interface Ctx {
  circuit: Circuit;
  sim: SimMap;
  code: string;
  rec: Sample[];
}
type Check = [string, (c: Ctx) => boolean];

export interface Challenge {
  id: string;
  title: string;
  goal: string;
  steps: string[];
  checks: Check[];
}

const ledsWired = (c: Ctx) => c.sim.leds.filter((l) => l.pin !== null);
const toggles = (rec: Sample[], id: string) => {
  let n = 0;
  for (let i = 1; i < rec.length; i++) if (rec[i].leds[id] !== rec[i - 1].leds[id]) n++;
  return n;
};
const ran = (c: Ctx) => c.rec.length > 20;

export const CHALLENGES: Challenge[] = [
  {
    id: 'blink',
    title: '1. Fais clignoter une LED',
    goal: 'Une LED branchée sur une broche s’allume et s’éteint toute seule.',
    steps: [
      'Ajoute une LED (bouton « LED », câblage automatique coché).',
      'Dans « Mon montage », prends « allumer LED rouge », puis « attendre 500 ms », « éteindre », « attendre 500 ms » dans « répéter indéfiniment ».',
      'Clique sur ▶ Simuler et laisse tourner 3 secondes, puis Vérifier.',
    ],
    checks: [
      ['Une LED est bien branchée (avec sa résistance)', (c) => c.sim.leds.some((l) => l.pin !== null && l.factor > 0.3)],
      ['La simulation a tourné', ran],
      ['La LED a clignoté au moins 2 fois', (c) => ledsWired(c).some((l) => toggles(c.rec, l.id) >= 4)],
    ],
  },
  {
    id: 'feu',
    title: '2. Feu tricolore',
    goal: 'Trois LEDs (verte, orange ou jaune, rouge) s’allument chacune leur tour, comme un feu.',
    steps: [
      'Ajoute 3 LEDs et choisis leur couleur dans le panneau (vert, orange ou jaune, rouge).',
      'Programme : vert 3 s, orange 1 s, rouge 3 s, en boucle.',
      'Simule au moins un tour complet, puis Vérifier.',
    ],
    checks: [
      ['3 LEDs branchées', (c) => ledsWired(c).length >= 3],
      ['Une verte, une rouge et une orange ou jaune', (c) => {
        const colors = new Set(ledsWired(c).map((l) => c.circuit.parts.find((p) => p.id === l.id)?.color));
        return colors.has('green') && colors.has('red') && (colors.has('orange') || colors.has('yellow'));
      }],
      ['Chaque LED s’est allumée', (c) => ran(c) && ledsWired(c).every((l) => c.rec.some((s) => s.leds[l.id]))],
      ['Le rouge et le vert ne sont jamais allumés ensemble', (c) => {
        const byColor = (col: string) => ledsWired(c).filter((l) => c.circuit.parts.find((p) => p.id === l.id)?.color === col).map((l) => l.id);
        const red = byColor('red');
        const green = byColor('green');
        const both = (s: Sample) => red.some((r) => s.leds[r]) && green.some((g) => s.leds[g]);
        // one sample at the switch can see both: only count it when it lasts
        return ran(c) && !c.rec.some((s, i) => i > 0 && both(s) && both(c.rec[i - 1]));
      }],
    ],
  },
  {
    id: 'bouton',
    title: '3. Le bouton allume la lumière',
    goal: 'La LED est allumée seulement pendant que tu appuies sur le bouton.',
    steps: [
      'Ajoute un bouton et une LED.',
      'Programme : si « Bouton appuyé ? » alors allumer la LED, sinon l’éteindre.',
      'Simule, appuie plusieurs fois sur le bouton (clic ou touche 1), puis Vérifier.',
    ],
    checks: [
      ['Un bouton et une LED branchés', (c) => c.sim.buttons.length > 0 && ledsWired(c).length > 0],
      ['Tu as appuyé sur le bouton pendant la simulation', (c) => c.rec.some((s) => Object.values(s.buttons).some(Boolean))],
      ['La LED suit le bouton', (c) => {
        const b = c.sim.buttons[0]?.id;
        const l = ledsWired(c)[0]?.id;
        if (!b || !l) return false;
        const same = c.rec.filter((s) => s.buttons[b] === s.leds[l]).length;
        return c.rec.some((s) => s.buttons[b] && s.leds[l]) && c.rec.some((s) => !s.buttons[b] && !s.leds[l]) && same / c.rec.length > 0.8;
      }],
    ],
  },
  {
    id: 'ecran',
    title: '4. Affiche ton prénom',
    goal: 'Ton prénom (ou un message) apparaît sur un écran LCD ou OLED.',
    steps: [
      'Dans « + Autres… », ajoute un écran LCD 16×2 ou OLED.',
      'Dans « Mon montage », prends « écrire … sur Écran » et tape ton prénom.',
      'Simule, puis Vérifier.',
    ],
    checks: [
      ['Un écran est branché', (c) => c.sim.lcds.length + c.sim.oleds.length > 0],
      ['Du texte s’est affiché', (c) => c.rec.some((s) => s.screenText.replace(/[^A-Za-z]/g, '').length >= 3 || s.oledPixels > 40)],
    ],
  },
  {
    id: 'recul',
    title: '5. Alarme de recul',
    goal: 'Le buzzer sonne quand un obstacle est à moins de 20 cm, et se tait quand il est loin.',
    steps: [
      'Ajoute un capteur ultrason et un buzzer.',
      'Programme : si « distance mesurée » < 20 alors jouer une note.',
      'Simule et bouge le curseur de distance (près puis loin), puis Vérifier.',
    ],
    checks: [
      ['Capteur ultrason et buzzer branchés', (c) => c.sim.ultrasonics.length > 0 && c.sim.buzzers.length > 0],
      ['Le buzzer sonne quand c’est près (< 20 cm)', (c) => c.rec.some((s) => s.buzz && Object.values(s.distances).some((d) => d < 20))],
      ['Il se tait quand c’est loin (> 50 cm)', (c) => c.rec.some((s) => !s.buzz && Object.values(s.distances).some((d) => d > 50))],
    ],
  },
  {
    id: 'servo',
    title: '6. Le servo suit le bouton tournant',
    goal: 'Quand tu tournes le potentiomètre, le bras du servo tourne avec lui.',
    steps: [
      'Ajoute un potentiomètre et un servomoteur.',
      'Programme : tourner Servo à (valeur de Potentiomètre × 180 ÷ 1023), en boucle.',
      'Simule et tourne le potentiomètre d’un bout à l’autre, puis Vérifier.',
    ],
    checks: [
      ['Potentiomètre et servo branchés', (c) => c.sim.pots.length > 0 && c.sim.servos.length > 0],
      ['Tu as tourné le potentiomètre', (c) => {
        const v = c.rec.flatMap((s) => Object.values(s.pots));
        return v.length > 0 && Math.max(...v) - Math.min(...v) > 600;
      }],
      ['Le servo a suivi (plus de 90° d’écart)', (c) => {
        const a = c.rec.flatMap((s) => Object.values(s.servos));
        return a.length > 0 && Math.max(...a) - Math.min(...a) > 90;
      }],
    ],
  },
];

export function runChecks(ch: Challenge, ctx: Omit<Ctx, 'rec'>): { label: string; ok: boolean }[] {
  const c = { ...ctx, rec: recording };
  return ch.checks.map(([label, f]) => {
    let ok = false;
    try {
      ok = f(c);
    } catch {
      ok = false;
    }
    return { label, ok };
  });
}
