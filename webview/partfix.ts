/* « Dépanneur » of every component: a small test program tries the usual mistakes (wires swapped, polarity, address…) and what the person sees,
 * or what the board reads by itself, tells which one it is. The screens have their own (screenfix.ts, tftfix.ts). */
import type { PartType } from './circuit';

export type Pins = Record<string, string>; // name on the module → pin in the code
export interface Say { ok: boolean; text: string; fix?: { label: string; do: 'anode' | 'address'; value?: number } }
export interface FixPlan {
  code: string;
  todo: string; // what to do, in one or two sentences
  /** Clicked when it is seen: the number shown, « now », or the answer for the step under way. */
  look?: { kind: 'number'; count: number } | { kind: 'now'; label: string; count: number; steps?: string[] } | { kind: 'each'; steps: string[]; options: [string, string, string?][]; segments?: boolean };
  /** From what the board wrote (lines « @… »): null while nothing is sure. `turns`: how many times the program went round. */
  heard?: (lines: string[]) => Say | null;
  answer?: (a: Record<number, string>) => Say; // number of the try → answer
  none: string; // nothing worked
}
export interface FixPart { type: PartType; pins: Pins; anode?: boolean; address?: number; digits?: number; avr: boolean; toPrint?: (pin: string) => string; vcc: string }

const perms = <T>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
const HEAD = 'void dire(int n) { Serial.print("@essai "); Serial.println(n); }\n';
const SEGS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39]; // 0-9, A, b, C
const nums = (l: string[], tag: string) => l.filter((x) => x.startsWith('@' + tag + ' ')).map((x) => x.slice(tag.length + 2).trim().split(/\s+/).map(Number));

export function partPlan(p: FixPart): FixPlan | null {
  const at = p.toPrint ?? ((x: string) => x), P = p.pins, has = (...k: string[]) => k.every((x) => P[x] !== undefined);
  /** Which wires to move, when the try `t` (module pin → board pin) is the one that works. */
  const move = (keys: string[], t: string[]) => {
    const wrong = keys.filter((k, i) => P[k] !== t[i]);
    return wrong.length ? `Des fils sont échangés. ${wrong.map((k) => `« ${k} » est sur ${at(t[keys.indexOf(k)])} : mets-le sur ${at(P[k])}`).join('. ')}.` : 'Tout est bien branché : ce composant marche. Le problème vient du programme.';
  };
  const power = `Vérifie VCC (${p.vcc}) et GND, puis chaque fil, un par un : un fil peut être coupé, et des broches juste posées sans soudure ne font pas contact.`;
  const start = (setup: string, loop: string, tools = '') => `${HEAD}${tools}void setup() {\n  Serial.begin(9600);\n${setup}}\nvoid loop() {\n${loop}}\n`;
  const analog = (pins: string[], names: string[]): FixPlan => ({
    todo: 'Fais changer la mesure : tourne, bouge, cache ou mouille le capteur, d’un extrême à l’autre.',
    // with the pull-up of the pin, a wire that hangs in the air goes to the top
    code: start(p.avr ? '' : '#ifdef ESP32\n  analogReadResolution(10);\n#endif\n', pins.map((x, i) => `  { pinMode(${x}, INPUT); delay(5); analogRead(${x}); int v = analogRead(${x});\n    pinMode(${x}, INPUT_PULLUP); delay(5); analogRead(${x}); int h = analogRead(${x}); pinMode(${x}, INPUT);\n    Serial.print("@lu ${i} "); Serial.print(v); Serial.print(' '); Serial.println(h); }\n`).join('') + '  delay(150);\n'),
    heard: (l) => {
      const all = nums(l, 'lu'), out: string[] = [];
      let sure = true, ok = true;
      names.forEach((n, i) => {
        const r = all.filter((x) => x[0] === i), v = r.map((x) => x[1]), lo = Math.min(...v), hi = Math.max(...v);
        if (r.length < 8) return void (sure = false);
        if (hi - lo > 150 && r.filter((x) => x[2] >= 1000 && x[1] < 850).length < r.length * 0.6) return void out.push(`${n} : la mesure change (de ${lo} à ${hi})`);
        if (r.length < 60) return void (sure = false);
        ok = false;
        out.push(`${n} : ${r.filter((x) => x[2] >= 1000 && x[1] < 850).length > r.length * 0.6 ? `rien n’est relié à ${at(pins[i])}, le fil du signal ne fait pas contact` : hi < 12 ? `toujours 0. Le capteur n’a pas de courant, ou le signal est relié au GND. Vérifie VCC (${p.vcc})` : lo > 1010 ? 'toujours au maximum. Le GND ne fait pas contact, ou VCC et le signal sont échangés' : `la mesure ne bouge presque pas (${lo} à ${hi}). Règle la petite vis du module s’il en a une, et vérifie que tu as bien fait changer la mesure`}`);
      });
      return sure ? { ok, text: (ok ? 'Le capteur marche. ' : '') + out.join('. ') + '.' } : null;
    },
    none: power,
  });
  const digital = (pin: string, todo: string, stuck: [string, string]): FixPlan => ({
    todo,
    code: start(`  pinMode(${pin}, INPUT_PULLUP);\n`, `  static int avant = -1; static unsigned long t = 0;\n  int v = digitalRead(${pin});\n  if (v != avant || millis() - t > 300) { avant = v; t = millis(); Serial.print("@lu "); Serial.println(v); }\n  delay(5);\n`),
    heard: (l) => {
      const v = nums(l, 'lu').map((x) => x[0]);
      if (v.filter((x, i) => i && x !== v[i - 1]).length >= 2) return { ok: true, text: 'La carte voit bien le composant changer : il marche. Le problème vient du programme.' };
      return v.length > 45 ? { ok: false, text: stuck[v[v.length - 1]] } : null;
    },
    none: power,
  });
  const i2c = (address: number, chip: string, others: number[] = []): FixPlan => ({
    todo: 'La carte cherche le module toute seule, avec les fils dans l’ordre, puis échangés.',
    code: start('', `  cherche("normal", ${P.SDA}, ${P.SCL});\n  cherche("inverse", ${P.SCL}, ${P.SDA});\n  delay(700);\n`, `// one bit at a time: the wires can be tried in both orders
int D, C;
void haut(int b) { pinMode(b, INPUT_PULLUP); }
void bas(int b) { digitalWrite(b, LOW); pinMode(b, OUTPUT); }
bool la(int a) {
  haut(D); haut(C); delayMicroseconds(10); bas(D); delayMicroseconds(10); bas(C);
  for (int i = 7; i >= 0; i--) { if ((a << 1) >> i & 1) haut(D); else bas(D); delayMicroseconds(8); haut(C); delayMicroseconds(10); bas(C); delayMicroseconds(4); }
  haut(D); delayMicroseconds(8); haut(C); delayMicroseconds(10); bool ok = !digitalRead(D); bas(C);
  bas(D); delayMicroseconds(8); haut(C); delayMicroseconds(10); haut(D); delayMicroseconds(10);
  return ok;
}
void cherche(const char *nom, int d, int c) {
  D = d; C = c; haut(D); haut(C); delay(2);
  Serial.print("@"); Serial.print(nom);
  if (!digitalRead(D) || !digitalRead(C)) Serial.print(" -1");
  else for (int a = 8; a < 120; a++) if (la(a)) { Serial.print(' '); Serial.print(a); }
  Serial.println();
}
`),
    heard: (l) => {
      const line = (n: string) => l.filter((x) => x.startsWith('@' + n)).map((x) => x.split(/\s+/).slice(1).filter(Boolean).map(Number)).slice(-3);
      const a = line('normal'), b = line('inverse'), hex = (n: number) => '0x' + n.toString(16).toUpperCase();
      if (a.length < 3 || b.length < 2) return null;
      const found = [...new Set(a.flat())], swapped = [...new Set(b.flat())].filter((x) => x > 0);
      if (found.includes(address)) return { ok: true, text: `${chip} répond à l’adresse ${hex(address)} : il est bien branché. Le problème vient du programme.` };
      if (swapped.length) return { ok: false, text: `SDA et SCL sont échangés : mets SDA sur ${at(P.SDA)} et SCL sur ${at(P.SCL)}.` };
      const near = found.find((x) => others.includes(x));
      if (near) return { ok: false, text: `${chip} répond, mais à l’adresse ${hex(near)} au lieu de ${hex(address)}.${p.type === 'mpu' ? ' Relie sa broche AD0 au GND.' : ''}`, fix: p.type === 'mpu' ? undefined : { label: `Utiliser ${hex(near)}`, do: 'address', value: near } };
      if (found.includes(-1)) return { ok: false, text: `Un des deux fils est relié au GND, ou le module n’a pas de courant. ${power}` };
      return { ok: false, text: found.length ? `La carte entend un autre module (${found.map(hex).join(', ')}), mais pas ${chip}. ${power}` : `Aucun module ne répond. ${power}` };
    },
    none: power,
  });

  switch (p.type) {
    case 'tm1637': {
      if (!has('CLK', 'DIO')) return null;
      const keys = ['CLK', 'DIO'], tries = perms(keys.map((k) => P[k]));
      return {
        todo: 'Un numéro apparaît sur l’afficheur. La carte écoute aussi sa réponse.',
        look: { kind: 'number', count: 2 },
        code: start('', tries.map((t, i) => `  essai(${i + 1}, ${t.join(', ')});\n`).join(''), `int C, D;
void demi() { delayMicroseconds(60); }
void debut() { digitalWrite(D, HIGH); digitalWrite(C, HIGH); demi(); digitalWrite(D, LOW); demi(); }
void fin() { digitalWrite(C, LOW); demi(); digitalWrite(D, LOW); demi(); digitalWrite(C, HIGH); demi(); digitalWrite(D, HIGH); demi(); }
bool octet8(byte b) {
  for (int i = 0; i < 8; i++) { digitalWrite(C, LOW); demi(); digitalWrite(D, b >> i & 1); demi(); digitalWrite(C, HIGH); demi(); }
  digitalWrite(C, LOW); pinMode(D, INPUT_PULLUP); demi(); demi(); digitalWrite(C, HIGH); demi();
  bool ok = !digitalRead(D);
  digitalWrite(C, LOW); demi(); pinMode(D, OUTPUT);
  return ok;
}
void essai(int n, int c, int d) {
  C = c; D = d; pinMode(C, OUTPUT); pinMode(D, OUTPUT);
  debut(); bool ok = octet8(0x40); fin();
  debut(); ok &= octet8(0xC0); for (int i = 0; i < 6; i++) ok &= octet8(n == 1 ? 0x06 : 0x5B); fin();
  debut(); ok &= octet8(0x8C); fin();
  Serial.print("@essai "); Serial.println(n); Serial.print("@rep "); Serial.print(n); Serial.print(' '); Serial.println(ok);
  delay(1500);
}
`),
        heard: (l) => {
          const r = nums(l, 'rep'), good = [1, 2].find((n) => r.filter((x) => x[0] === n && x[1]).length >= 2);
          if (good) return { ok: good === 1, text: move(keys, tries[good - 1]) + (good === 1 ? ' Si rien ne s’allume, la luminosité est à 0 ou l’afficheur est abîmé.' : '') };
          return r.length >= 6 ? { ok: false, text: `L’afficheur ne répond pas du tout. ${power}` } : null;
        },
        answer: (a) => ({ ok: !!a[1], text: move(keys, tries[a[1] ? 0 : 1]) }), none: power,
      };
    }
    case 'max7219': case 'display': {
      const keys = p.type === 'max7219' ? ['DIN', 'CS', 'CLK'] : ['DATA', 'CLOCK', 'LATCH'];
      if (!has(...keys)) return null;
      const tries = perms(keys.map((k) => P[k])), both = p.type === 'display', count = tries.length * (both ? 2 : 1);
      return {
        todo: `Des numéros passent, environ 2 secondes chacun. Clique sur celui qui se lit bien${both ? ' (10 s’écrit A, 11 : b, 12 : C)' : ''}.`,
        look: { kind: 'number', count },
        code: start('', [...tries, ...(both ? tries : [])].map((t, i) => `  essai(${i + 1}, ${t.join(', ')}${both ? `, ${i >= tries.length}` : ''});\n`).join(''), `const byte FORME[] = {${SEGS.join(', ')}};\n` + (both
          ? `void essai(int n, int data, int clock, int latch, bool inverse) {
  pinMode(data, OUTPUT); pinMode(clock, OUTPUT); pinMode(latch, OUTPUT);
  dire(n);
  byte f = inverse ? ~FORME[n] : FORME[n];
  digitalWrite(clock, LOW); digitalWrite(latch, LOW);
  for (int i = 0; i < 4; i++) shiftOut(data, clock, MSBFIRST, f);
  digitalWrite(latch, HIGH);
  delay(2000);
}
` : `int dD, cS, cK;
void ordre(byte r, byte v) { digitalWrite(cS, LOW); shiftOut(dD, cK, MSBFIRST, r); shiftOut(dD, cK, MSBFIRST, v); digitalWrite(cS, HIGH); }
byte ordreSegments(byte f) { byte r = f & 0x80; for (int i = 0; i < 7; i++) if (f >> i & 1) r |= 0x40 >> i; return r; }
void essai(int n, int d, int s, int k) {
  dD = d; cS = s; cK = k; pinMode(d, OUTPUT); pinMode(s, OUTPUT); pinMode(k, OUTPUT); digitalWrite(k, LOW); digitalWrite(s, HIGH);
  dire(n);
  ordre(15, 0); ordre(12, 1); ordre(11, 7); ordre(9, 0); ordre(10, 4);
  for (int i = 1; i <= 8; i++) ordre(i, ordreSegments(FORME[n]));
  delay(2000);
}
`)),
        answer: (a) => {
          const n = Number(Object.keys(a)[0]) - 1, t = tries[n % tries.length], flip = both && n >= tries.length;
          return { ok: n === 0, text: (flip ? `Ton afficheur a la polarité inverse. ` : '') + (flip && keys.every((k, i) => P[k] === t[i]) ? 'Les fils sont bons.' : move(keys, t)) + (flip ? ' Relie son COM à l’autre borne (+ au lieu de GND), ou prends un afficheur à cathode commune.' : p.type === 'max7219' && n > 0 ? '' : '') };
        },
        none: `${power}${both ? ' Vérifie aussi OE (au GND) et MR ou SRCLR (au +) du 74HC595.' : ' Les fils arrivent du côté DIN, pas DOUT.'}`,
      };
    }
    case 'seg7': case 'seg4': {
      const keys = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].filter((k) => has(k)), digs = ['DIG1', 'DIG2', 'DIG3', 'DIG4'].filter((k) => has(k));
      if (keys.length < 7) return null;
      const on = p.anode ? 'LOW' : 'HIGH', off = p.anode ? 'HIGH' : 'LOW';
      return {
        todo: 'Les segments s’allument un par un. Pour chaque étape, clique sur le segment que tu vois allumé.',
        look: { kind: 'each', steps: keys.map((k) => k), options: keys.map((k) => [k, k]), segments: true },
        code: start(`  for (int i = 0; i < ${keys.length}; i++) { pinMode(SEG[i], OUTPUT); digitalWrite(SEG[i], ${off}); }\n${digs.length ? `  for (int i = 0; i < ${digs.length}; i++) { pinMode(DIG[i], OUTPUT); digitalWrite(DIG[i], ${off}); }\n` : ''}`,
          `  for (int i = 0; i < ${keys.length}; i++) {\n    dire(i + 1);\n    digitalWrite(SEG[i], ${on});\n    delay(2500);\n    digitalWrite(SEG[i], ${off});\n    delay(300);\n  }\n`,
          `const int SEG[] = {${keys.map((k) => P[k]).join(', ')}};\n${digs.length ? `const int DIG[] = {${digs.map((k) => P[k]).join(', ')}};\n` : ''}`),
        answer: (a) => {
          const said = Object.entries(a), all = said.filter(([, v]) => v === 'all').length, none = said.filter(([, v]) => v === 'none');
          if (all >= 2) return { ok: false, text: `Tout est inversé : ton afficheur est à ${p.anode ? 'cathode' : 'anode'} commune.`, fix: { label: `Passer à ${p.anode ? 'cathode' : 'anode'} commune`, do: 'anode' } };
          const wrong = said.filter(([n, v]) => v !== 'none' && v !== keys[Number(n) - 1]);
          const bad = none.map(([n]) => `« ${keys[Number(n) - 1]} » ne s’allume pas : vérifie son fil sur ${at(P[keys[Number(n) - 1]])} et sa résistance`);
          if (none.length >= keys.length - 1) return { ok: false, text: `Rien ne s’allume : vérifie la patte commune (${p.anode ? 'au +' : 'au GND'})${digs.length ? ' et les fils des chiffres' : ''}, puis essaie l’autre polarité.`, fix: { label: `Essayer en ${p.anode ? 'cathode' : 'anode'} commune`, do: 'anode' } };
          return wrong.length || bad.length
            ? { ok: false, text: [...wrong.map(([n, v]) => `Le fil de ${at(P[keys[Number(n) - 1]])} va sur la patte « ${v} » : mets-le sur « ${keys[Number(n) - 1]} »`), ...bad].join('. ') + '.' }
            : { ok: true, text: 'Tous les segments sont bien branchés.' };
        },
        none: power,
      };
    }
    case 'led': case 'relay': case 'buzzer': {
      const pin = P[Object.keys(P)[0]];
      if (pin === undefined) return null;
      const buzz = p.type === 'buzzer', step = buzz ? ['note', 'courant continu'] : ['broche à HIGH', 'broche à LOW'];
      return {
        todo: buzz ? 'Écoute : clique sur le bouton pendant que tu entends un son.' : p.type === 'led' ? 'Regarde la LED : clique sur le bouton pendant qu’elle est allumée.' : 'Clique sur le bouton pendant que la petite LED du relais est allumée (il fait « clic »).',
        look: { kind: 'now', label: buzz ? 'Ça sonne maintenant' : 'C’est allumé maintenant', count: 2, steps: step },
        code: start(`  pinMode(${pin}, OUTPUT);\n`, buzz
          ? `  dire(1);\n  for (int i = 0; i < 2000; i++) { digitalWrite(${pin}, HIGH); delayMicroseconds(500); digitalWrite(${pin}, LOW); delayMicroseconds(500); }\n  dire(0);\n  delay(1000);\n  dire(2);\n  digitalWrite(${pin}, HIGH);\n  delay(2000);\n  digitalWrite(${pin}, LOW);\n  dire(0);\n  delay(1000);\n`
          : `  dire(1);\n  digitalWrite(${pin}, HIGH);\n  delay(2500);\n  dire(2);\n  digitalWrite(${pin}, LOW);\n  delay(2500);\n`),
        answer: (a) => buzz
          ? { ok: true, text: a[1] && !a[2] ? 'Ton buzzer est « passif » : il marche avec les blocs qui jouent des notes.' : 'Ton buzzer est « actif » : il fait toujours la même note. Allume-le et éteins-le, sans choisir de note.' }
          : a[1] && a[2] ? { ok: false, text: `Toujours allumé : le fil n’est pas sur ${at(pin)}, mais sur le + de la carte.` }
            : a[1] ? { ok: true, text: 'Le composant marche et il est bien branché. Le problème vient du programme.' }
              : { ok: false, text: p.type === 'led' ? 'La LED est branchée entre le + et la broche : mets sa patte courte au GND, et la patte longue du côté de la broche.' : 'Ce relais s’active quand la broche est à LOW : échange « allumer » et « éteindre » dans les blocs.' },
        none: p.type === 'led' ? `Retourne la LED : la patte longue va du côté de ${at(pin)}. Vérifie aussi la résistance et le GND. Si elle reste éteinte, essaie une autre LED.` : buzz ? `Retourne le buzzer : le + va sur ${at(pin)}, le − au GND.` : power,
      };
    }
    case 'servo': {
      const pin = P[Object.keys(P)[0]];
      if (pin === undefined) return null;
      return {
        todo: 'Le servo va d’un côté, puis de l’autre, sans arrêt. Dis ce que tu vois.',
        look: { kind: 'each', steps: ['le servo'], options: [['ok', 'Il va d’un côté à l’autre'], ['tremble', 'Il tremble ou s’arrête'], ['spin', 'Il tourne sans s’arrêter'], ['none', 'Il ne bouge pas']] },
        code: start(`  pinMode(${pin}, OUTPUT);\n`, '  dire(1);\n  va(700);\n  va(2300);\n', `void va(int us) {\n  for (int i = 0; i < 60; i++) { digitalWrite(${pin}, HIGH); delayMicroseconds(us); digitalWrite(${pin}, LOW); delay(18); }\n}\n`),
        answer: (a) => ({
          ok: { ok: true, text: 'Le servo marche et il est bien branché. Le problème vient du programme.' },
          tremble: { ok: false, text: 'Il manque de courant : alimente-le à part (5 V, 1 A), et relie le GND de cette alimentation au GND de la carte.' },
          spin: { ok: true, text: 'C’est un servo à rotation continue : coche « rotation continue » dans ses réglages. L’angle devient une vitesse.' },
          none: { ok: false, text: `Vérifie les trois fils : marron ou noir au GND, rouge au 5 V, orange ou jaune sur ${at(pin)}. S’il est chaud, débranche-le : il est abîmé.` },
        })[a[1]] ?? { ok: false, text: power },
        none: power,
      };
    }
    case 'rgb': {
      const keys = ['R', 'G', 'B'].filter((k) => has(k)), name: Record<string, string> = { R: 'rouge', G: 'vert', B: 'bleu' };
      if (keys.length < 3) return null;
      return {
        todo: 'Une seule couleur à la fois. Pour chaque étape, clique sur la couleur que tu vois.',
        look: { kind: 'each', steps: keys.map((k) => name[k]), options: [['R', 'Rouge', '#e5484d'], ['G', 'Vert', '#30a46c'], ['B', 'Bleu', '#3b82f6'], ['all', 'Un mélange clair'], ['none', 'Rien']] },
        code: start(keys.map((k) => `  pinMode(${P[k]}, OUTPUT);\n`).join(''), keys.map((k, i) => `  dire(${i + 1});\n  digitalWrite(${P[k]}, HIGH);\n  delay(2500);\n  digitalWrite(${P[k]}, LOW);\n`).join('')),
        answer: (a) => {
          const v = Object.entries(a);
          if (v.filter(([, x]) => x === 'all').length >= 2) return { ok: false, text: 'Ta LED est à anode commune : sa patte la plus longue va au +, et les couleurs sont inversées. Prends une LED à cathode commune, ou inverse les valeurs (255 moins la couleur).' };
          const wrong = v.filter(([n, x]) => x !== keys[Number(n) - 1]);
          return wrong.length
            ? { ok: false, text: wrong.map(([n, x]) => x === 'none' ? `Le ${name[keys[Number(n) - 1]]} reste éteint : vérifie son fil sur ${at(P[keys[Number(n) - 1]])} et sa résistance` : `Le fil de ${at(P[keys[Number(n) - 1]])} va sur la patte du ${name[x] ?? x} : mets-le sur celle du ${name[keys[Number(n) - 1]]}`).join('. ') + '.' }
            : { ok: true, text: 'Les trois couleurs sont bien branchées.' };
        },
        none: power,
      };
    }
    case 'motor': {
      const keys = ['ENA', 'IN1', 'IN2'];
      if (!has(...keys)) return null;
      return {
        todo: 'Trois essais passent. Clique sur le bouton chaque fois que le moteur tourne.',
        look: { kind: 'now', label: 'Il tourne maintenant', count: 3 },
        code: start(keys.map((k) => `  pinMode(${P[k]}, OUTPUT);\n`).join(''), [['ENA', 'IN1'], ['ENA', 'IN2'], ['IN1', 'IN2']].map((on, i) => `  dire(${i + 1});\n${keys.map((k) => `  digitalWrite(${P[k]}, ${on.includes(k) ? 'HIGH' : 'LOW'});\n`).join('')}  delay(2500);\n  dire(0);\n${keys.map((k) => `  digitalWrite(${P[k]}, LOW);\n`).join('')}  delay(1200);\n`).join('')),
        answer: (a) => {
          const t = [1, 2, 3].filter((n) => a[n]).join('');
          if (t === '12') return { ok: true, text: 'Le moteur est bien branché. S’il tourne dans le mauvais sens, échange ses deux fils.' };
          // the wire that is on in both tries is the real ENA
          if (t === '13' || t === '23') { const x = t === '13' ? 'IN1' : 'IN2'; return { ok: false, text: `ENA et ${x} sont échangés : mets ENA sur ${at(P.ENA)} et ${x} sur ${at(P[x])}.` }; }
          if (t === '1' || t === '2') return { ok: false, text: `Il ne tourne que dans un sens : vérifie le fil ${t === '1' ? 'IN2' : 'IN1'}, sur ${at(P[t === '1' ? 'IN2' : 'IN1'])}.` };
          return { ok: false, text: t === '123' ? 'Il tourne tout le temps : le petit cavalier est encore sur ENA. C’est normal pour le premier et le deuxième essai ; enlève-le pour régler la vitesse.' : power };
        },
        none: 'Le module a besoin de sa propre alimentation (6 à 12 V sur la borne 12V), et son GND doit être relié au GND de la carte. Vérifie ensuite ENA, IN1 et IN2.',
      };
    }
    case 'stepper': {
      const keys = ['IN1', 'IN2', 'IN3', 'IN4'];
      if (!has(...keys)) return null;
      const orders: [number, number][] = [[-1, -1], [1, 2], [2, 3]];
      const swap = ([a, b]: [number, number]) => { const k = keys.map((x) => P[x]); if (a >= 0) [k[a], k[b]] = [k[b], k[a]]; return k; };
      return {
        todo: 'Trois essais passent. Clique sur le bouton quand l’axe tourne vraiment, sans trembler.',
        look: { kind: 'now', label: 'Il tourne bien maintenant', count: 3 },
        code: start(keys.map((k) => `  pinMode(${P[k]}, OUTPUT);\n`).join(''), orders.map((o, i) => `  essai(${i + 1}, ${swap(o).join(', ')});\n`).join(''), `void essai(int n, int a, int b, int c, int d) {
  int p[] = {a, b, c, d};
  dire(n);
  for (int i = 0; i < 1024; i++) { for (int k = 0; k < 4; k++) digitalWrite(p[k], k == i % 4 || k == (i + 1) % 4); delay(3); }
  for (int k = 0; k < 4; k++) digitalWrite(p[k], LOW);
  dire(0);
  delay(1000);
}
`),
        answer: (a) => {
          const n = [1, 2, 3].find((x) => a[x]) ?? 1, o = orders[n - 1];
          return n === 1 ? { ok: true, text: 'Le moteur est bien branché. Le problème vient du programme : garde au moins 2 ms entre deux pas.' } : { ok: false, text: `${keys[o[0]]} et ${keys[o[1]]} sont échangés : mets ${keys[o[0]]} sur ${at(P[keys[o[0]]])} et ${keys[o[1]]} sur ${at(P[keys[o[1]]])}.` };
        },
        none: 'Les quatre petites LED du module doivent s’allumer. Sinon, vérifie IN1 à IN4. Si elles s’allument, le moteur manque de courant : alimente le module en 5 V à part, avec le GND en commun.',
      };
    }
    case 'dfplayer': {
      if (!has('RX')) return null;
      return {
        todo: 'Le module joue le premier son de la carte SD, toutes les 5 secondes. Clique quand tu l’entends.',
        look: { kind: 'now', label: 'J’entends le son', count: 1 },
        code: start(`  pinMode(${P.RX}, OUTPUT);\n  digitalWrite(${P.RX}, HIGH);\n  delay(2000);\n`, '  ordre(0x06, 20);\n  delay(200);\n  dire(1);\n  ordre(0x03, 1);\n  delay(5000);\n', `void lettre(byte b) {
  noInterrupts();
  digitalWrite(${P.RX}, LOW); delayMicroseconds(${p.avr ? 98 : 103});
  for (int i = 0; i < 8; i++) { digitalWrite(${P.RX}, b >> i & 1); delayMicroseconds(${p.avr ? 98 : 103}); }
  digitalWrite(${P.RX}, HIGH); delayMicroseconds(${p.avr ? 98 : 103});
  interrupts();
}
void ordre(byte c, int v) {
  int s = -(0xFF + 6 + c + (v >> 8) + (v & 255));
  byte m[] = {0x7E, 0xFF, 6, c, 0, (byte)(v >> 8), (byte)v, (byte)(s >> 8), (byte)s, 0xEF};
  for (int i = 0; i < 10; i++) lettre(m[i]);
}
`),
        answer: () => ({ ok: true, text: 'Le module marche. Le problème vient du programme : vérifie le numéro du son et le volume.' }),
        none: `Vérifie que RX du module est sur ${at(P.RX)}, avec une résistance de 1 kΩ. La carte SD doit être en FAT32, avec des fichiers nommés 0001.mp3, 0002.mp3. Le haut-parleur va sur SPK1 et SPK2.`,
      };
    }
    case 'ultrasonic': case 'hx711': {
      const keys = p.type === 'hx711' ? ['DT', 'SCK'] : ['TRIG', 'ECHO'];
      if (!has(...keys)) return null;
      const tries = perms(keys.map((k) => P[k])), hx = p.type === 'hx711';
      return {
        todo: hx ? 'La carte cherche le module toute seule, dans les deux sens.' : 'Mets la main à 20 cm devant le capteur. La carte essaie les fils dans les deux sens.',
        code: start('', tries.map((t, i) => `  essai(${i + 1}, ${t.join(', ')});\n`).join(''), hx ? `void essai(int n, int dt, int sck) {
  pinMode(sck, OUTPUT); digitalWrite(sck, LOW); pinMode(dt, INPUT_PULLUP);
  unsigned long t = millis();
  while (digitalRead(dt) && millis() - t < 700) delay(1);
  long v = 0;
  if (!digitalRead(dt)) { for (int i = 0; i < 24; i++) { digitalWrite(sck, HIGH); delayMicroseconds(2); v = v << 1 | digitalRead(dt); digitalWrite(sck, LOW); delayMicroseconds(2); } digitalWrite(sck, HIGH); delayMicroseconds(2); digitalWrite(sck, LOW); }
  delay(1); // a real module lets go of the line right after
  bool ok = v != 0 && v != 0xFFFFFF && digitalRead(dt);
  Serial.print("@rep "); Serial.print(n); Serial.print(' '); Serial.println(ok ? v & 0x7FFFFF : 0);
  pinMode(sck, INPUT);
  delay(100);
}
` : `void essai(int n, int trig, int echo) {
  pinMode(trig, OUTPUT); pinMode(echo, INPUT);
  digitalWrite(trig, LOW); delayMicroseconds(4); digitalWrite(trig, HIGH); delayMicroseconds(12); digitalWrite(trig, LOW);
  unsigned long us = pulseIn(echo, HIGH, 30000);
  Serial.print("@rep "); Serial.print(n); Serial.print(' '); Serial.println(us / 58);
  pinMode(trig, INPUT);
  delay(200);
}
`),
        heard: (l) => {
          const r = nums(l, 'rep'), good = [1, 2].find((n) => r.filter((x) => x[0] === n && x[1] > 0).length >= 3), v = r.filter((x) => x[0] === good).pop()?.[1];
          if (good) return { ok: good === 1, text: move(keys, tries[good - 1]) + (good === 1 ? ` ${hx ? 'Lecture' : 'Distance'} : ${v}${hx ? '' : ' cm'}.` : '') };
          return r.length >= 24 ? { ok: false, text: `Le module ne répond pas. ${power}` } : null;
        },
        none: power,
      };
    }
    case 'dht': {
      const pin = P.SDA ?? P.DATA ?? P.OUT;
      if (pin === undefined) return null;
      return {
        todo: 'La carte interroge le capteur toutes les 2 secondes.',
        code: start('', `  byte b[5] = {0};
  pinMode(${pin}, OUTPUT); digitalWrite(${pin}, LOW); delay(20); pinMode(${pin}, INPUT_PULLUP);
  int n = 0;
  if (pulseIn(${pin}, HIGH, 1000) > 60) for (; n < 40; n++) { unsigned long us = pulseIn(${pin}, HIGH, 1000); if (!us) break; b[n / 8] = b[n / 8] << 1 | (us > 45); }
  Serial.print("@dht "); Serial.print(n);
  for (int i = 0; i < 5; i++) { Serial.print(' '); Serial.print(b[i]); }
  Serial.print(' '); Serial.println(digitalRead(${pin}));
  delay(2000);
`),
        heard: (l) => {
          const r = nums(l, 'dht'), good = r.find((x) => x[0] === 40 && ((x[1] + x[2] + x[3] + x[4]) & 255) === x[5] && x[1] + x[2] > 0);
          if (good) { const d11 = !good[2] && good[4] < 10 && good[1] > 3; return { ok: true, text: `Le capteur répond (${d11 ? `DHT11 : ${good[3]} °C, ${good[1]} %` : `DHT22 : ${(((good[3] & 127) * 256 + good[4]) / 10).toLocaleString('fr-FR')} °C, ${((good[1] * 256 + good[2]) / 10).toLocaleString('fr-FR')} %`}). Le problème vient du programme.` }; }
          if (r.length < 4) return null;
          return { ok: false, text: r.some((x) => x[0] > 0) ? 'Le capteur répond, mais mal : ajoute une résistance de 10 kΩ entre DATA et le +, et raccourcis le fil.' : r.every((x) => x[6] === 0) ? `DATA reste à 0 : il est relié au GND, ou le capteur est à l’envers. Débranche-le vite s’il chauffe. ${power}` : `Le capteur ne répond pas : son fil DATA doit être sur ${at(pin)}. ${power}` };
        },
        none: power,
      };
    }
    case 'rfid': {
      const keys = ['SDA', 'SCK', 'MOSI', 'MISO', 'RST'];
      if (!has(...keys)) return null;
      return {
        todo: 'La carte demande sa version au lecteur.',
        code: start(`  pinMode(${P.SDA}, OUTPUT); digitalWrite(${P.SDA}, HIGH);\n  pinMode(${P.SCK}, OUTPUT); pinMode(${P.MOSI}, OUTPUT); pinMode(${P.RST}, OUTPUT);\n  pinMode(${P.MISO}, INPUT_PULLUP);\n  digitalWrite(${P.RST}, LOW); delay(20); digitalWrite(${P.RST}, HIGH); delay(60);\n`, `  digitalWrite(${P.SDA}, LOW);
  octet8(0x80 | 0x37 << 1);
  int v = octet8(0);
  digitalWrite(${P.SDA}, HIGH);
  Serial.print("@ver "); Serial.println(v);
  delay(400);
`, `int octet8(int b) {
  int r = 0;
  for (int i = 7; i >= 0; i--) { digitalWrite(${P.MOSI}, b >> i & 1); delayMicroseconds(4); digitalWrite(${P.SCK}, HIGH); r = r << 1 | digitalRead(${P.MISO}); delayMicroseconds(4); digitalWrite(${P.SCK}, LOW); }
  return r;
}
`),
        heard: (l) => {
          const v = nums(l, 'ver').map((x) => x[0]), good = v.find((x) => [0x88, 0x90, 0x91, 0x92, 0x12, 0xb2].includes(x));
          if (good && v.filter((x) => x === good).length >= 2) return { ok: true, text: 'Le lecteur répond : il est bien branché. Approche un badge à moins de 3 cm, à plat. Le problème vient du programme ou du badge.' };
          return v.length < 8 ? null : { ok: false, text: v.every((x) => x === 255) ? `Le lecteur ne dit rien : il n’a pas de courant (VCC au 3,3 V), MISO ne fait pas contact, ou MOSI et MISO sont échangés. MOSI va sur ${at(P.MOSI)}, MISO sur ${at(P.MISO)}.` : v.every((x) => x === 0) ? `Le lecteur reste muet : souvent MOSI et MISO sont échangés (MOSI sur ${at(P.MOSI)}, MISO sur ${at(P.MISO)}), ou RST n’est pas sur ${at(P.RST)}.` : `Le lecteur répond n’importe quoi : fils trop longs ou broches non soudées. Vérifie SCK (${at(P.SCK)}) et SDA (${at(P.SDA)}).` };
        },
        none: power,
      };
    }
    case 'encoder': {
      if (!has('CLK', 'DT')) return null;
      return {
        todo: 'Tourne le bouton vers la droite, d’au moins 6 crans.',
        code: start(`  pinMode(${P.CLK}, INPUT_PULLUP);\n  pinMode(${P.DT}, INPUT_PULLUP);\n`, `  static int avant = digitalRead(${P.CLK}), bouge = 0; static long n = 0; static unsigned long t = 0;
  static int dt = digitalRead(${P.DT});
  int c = digitalRead(${P.CLK}), d = digitalRead(${P.DT});
  if (d != dt) { dt = d; bouge |= 2; }
  if (c != avant) { avant = c; bouge |= 1; if (!c) n += digitalRead(${P.DT}) ? 1 : -1; delay(2); }
  if (millis() - t > 300) { t = millis(); Serial.print("@enc "); Serial.print(n); Serial.print(' '); Serial.println(bouge); }
`),
        heard: (l) => {
          const r = nums(l, 'enc'), last = r[r.length - 1];
          if (!last) return null;
          if (last[1] === 3 && last[0] >= 5) return { ok: true, text: 'L’encodeur marche et tourne dans le bon sens. Le problème vient du programme.' };
          if (last[1] === 3 && last[0] <= -5) return { ok: false, text: `CLK et DT sont échangés : mets CLK sur ${at(P.CLK)} et DT sur ${at(P.DT)}.` };
          return r.length > 45 ? { ok: false, text: last[1] === 1 ? `DT ne bouge pas : vérifie son fil sur ${at(P.DT)}.` : last[1] === 2 ? `CLK ne bouge pas : vérifie son fil sur ${at(P.CLK)}.` : `Rien ne bouge. ${power}` } : null;
        },
        none: power,
      };
    }
    case 'keypad': {
      const R = ['R1', 'R2', 'R3', 'R4'], C = ['C1', 'C2', 'C3', 'C4'];
      if (!has(...R, ...C)) return null;
      const all = [...R, ...C];
      return {
        todo: 'Appuie longtemps sur la touche 1, puis sur la touche D (en bas à droite).',
        // every pair of wires is looked at: the real order does not matter
        code: start('', `  for (int i = 0; i < 8; i++) pinMode(F[i], INPUT_PULLUP);
  static int fois = 0;
  for (int a = 0; a < 7; a++) {
    pinMode(F[a], OUTPUT); digitalWrite(F[a], LOW); delayMicroseconds(50);
    for (int b = a + 1; b < 8; b++) if (!digitalRead(F[b])) { Serial.print("@key "); Serial.print(a); Serial.print(' '); Serial.println(b); }
    pinMode(F[a], INPUT_PULLUP);
  }
  if (++fois % 5 == 0) Serial.println("@tour 1");
  delay(60);
`, `const int F[] = {${all.map((k) => P[k]).join(', ')}};\n`),
        heard: (l) => {
          const seen = new Map<string, number>();
          for (const [a, b] of nums(l, 'key')) seen.set(a + ' ' + b, (seen.get(a + ' ' + b) ?? 0) + 1);
          const keys = [...seen].filter(([, n]) => n >= 4).map(([k]) => k.split(' ').map(Number));
          if (keys.length >= 2) {
            const [one, d] = keys;
            if (one.join() === '0,4' && d.join() === '3,7') return { ok: true, text: 'Le clavier marche et ses 8 fils sont dans l’ordre. Le problème vient du programme.' };
            if (one.join() === '3,7' && d.join() === '0,4') return { ok: false, text: 'Les 8 fils sont dans l’ordre inverse : retourne la nappe, ou débranche tout et recommence par l’autre bout.' };
            return { ok: false, text: `Les fils ne sont pas dans l’ordre. La touche 1 doit relier ${at(P.R1)} (R1) et ${at(P.C1)} (C1), mais elle relie ${at(P[all[one[0]]])} et ${at(P[all[one[1]]])}. De gauche à droite, touches vers toi : R1, R2, R3, R4, C1, C2, C3, C4.` };
          }
          return nums(l, 'tour').length > 60 ? { ok: false, text: keys.length ? 'Une seule touche répond : appuie bien sur 1, puis sur D. Sinon, un fil ne fait pas contact.' : 'Aucune touche ne répond : la nappe n’est pas enfoncée, ou décalée d’une broche.' } : null;
        },
        none: power,
      };
    }
    case 'temp': return has('OUT') ? {
      todo: 'Pose un doigt sur le capteur.',
      code: start(p.avr ? '' : '#ifdef ESP32\n  analogReadResolution(10);\n#endif\n', `  Serial.print("@lu "); Serial.println(analogRead(${P.OUT}));\n  delay(150);\n`),
      heard: (l) => {
        const v = nums(l, 'lu').map((x) => x[0]).sort((a, b) => a - b), m = v[v.length >> 1], c = (m * (p.avr ? 5 : 3.3) / 1024 - 0.5) * 100;
        if (v.length < 15) return null;
        return c > 0 && c < 50 ? { ok: true, text: `Le capteur marche : environ ${Math.round(c)} °C.` } : { ok: false, text: m < 20 ? `La mesure reste à 0 : le capteur n’a pas de courant. ${power}` : 'La mesure est impossible. Si le capteur chauffe, il est à l’envers : débranche-le vite. Côté plat vers toi : + à gauche, signal au milieu, GND à droite.' };
      },
      none: power,
    } : null;
    case 'button': {
      const pin = P[Object.keys(P)[0]];
      return pin === undefined ? null : digital(pin, 'Appuie plusieurs fois sur le bouton.', [`La broche est toujours à 0 : les deux fils sont sur des pattes déjà reliées entre elles. Branche-les en diagonale.`, `La carte ne voit aucun appui : vérifie le fil sur ${at(pin)} et celui du GND, puis branche les fils en diagonale sur le bouton.`]);
    }
    case 'pir': return has('OUT') ? digital(P.OUT, 'Attends 1 minute après avoir branché le capteur, puis passe la main devant.', ['Le capteur ne voit rien : attends encore, et tourne la vis de sensibilité vers la droite.', `Toujours à 1 : rien n’est relié à ${at(P.OUT)}, ou le capteur se réveille encore. Tourne la vis du temps au minimum.`]) : null;
    case 'ir': return has('DAT') ? digital(P.DAT, 'Vise le capteur avec une télécommande et appuie plusieurs fois.', [`Toujours à 0 : le capteur est à l’envers. Débranche-le vite. ${power}`, `La carte ne reçoit rien : vérifie la pile de la télécommande, puis le fil du signal sur ${at(P.DAT)}.`]) : null;
    case 'pot': return has('SIG') ? analog([P.SIG], ['Potentiomètre']) : null;
    case 'light': return has('AO') ? analog([P.AO], ['Lumière']) : null;
    case 'sound': case 'gas': case 'flame': case 'soil': case 'rain': case 'slide': return has('AOUT') ? analog([P.AOUT], ['Mesure']) : null;
    case 'joystick': return has('HORZ', 'VERT') ? analog([P.HORZ, P.VERT], ['Gauche-droite', 'Haut-bas']) : null;
    case 'rtc': return has('SDA', 'SCL') ? i2c(0x68, 'L’horloge') : null;
    case 'mpu': return has('SDA', 'SCL') ? i2c(0x68, 'Le capteur de mouvement', [0x69]) : null;
    case 'pca9685': return has('SDA', 'SCL') ? i2c(p.address ?? 0x40, 'La carte de servos', [0x40, 0x41, 0x42, 0x44, 0x48]) : null;
    case 'ht16k33': return has('SDA', 'SCL') ? i2c(p.address ?? 0x70, 'L’afficheur', [0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77]) : null;
    default: return null;
  }
}
/** The strip of LEDs, driven by the code of the blocks (`fill(color)` gives it). */
export function stripAnswer(a: Record<number, string>, pin: string): Say {
  const v = Object.entries(a), want = ['R', 'G', 'B'], name: Record<string, string> = { R: 'rouge', G: 'vert', B: 'bleu' };
  if (v.every(([, x]) => x === 'none')) return { ok: false, text: `Rien ne s’allume : le fil du signal va sur DIN (du côté où partent les flèches), depuis ${pin}. Vérifie le 5V et le GND.` };
  if (v.some(([, x]) => x === 'all')) return { ok: false, text: 'Les couleurs sont fausses ou changent toutes seules : mets une résistance de 330 Ω sur DIN, raccourcis le fil, et relie le GND du ruban à celui de la carte.' };
  const wrong = v.filter(([n, x]) => x !== want[Number(n) - 1]);
  return wrong.length ? { ok: false, text: `Ton ruban range ses couleurs dans un autre ordre : ${wrong.map(([n, x]) => `demande « ${name[want[Number(n) - 1]]} », il montre du ${name[x] ?? x}`).join(', ')}. Échange ces couleurs dans les blocs.` } : { ok: true, text: 'Le ruban marche et ses couleurs sont justes. Le problème vient du programme.' };
}
