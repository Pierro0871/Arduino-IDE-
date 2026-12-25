/* « Luminosité automatique »: the C++ that dims a screen in the dark or at night, and puts it out when nobody uses it. */
export interface AutoScreen {
  name: string;
  /** C++ that sets the light: `pc` is 0 (off) to 100, `avant` the light it had (-1 at the start). */
  set: string;
  sensor?: { read: string; low: string; high: string };
  night?: { hour: string; from: string; to: string; level: string };
  sleep?: { seconds: string; active: string };
}
export function autoCode(list: AutoScreen[]): string {
  const n = list.length, has = (k: 'sensor' | 'night' | 'sleep') => list.some((x) => x[k]);
  const each = (k: 'sensor' | 'night' | 'sleep', f: (x: any, i: number) => string) => list.map((x, i) => (x[k] ? f(x[k], i) : '')).filter(Boolean).join('\n');
  return `// Lumière automatique des écrans
int autoLum[${n}] = {${list.map(() => -1).join(', ')}};  // la lumière donnée à chaque écran, en % (-1 : pas encore)
${has('sensor') ? `float autoMesure[${n}] = {${list.map(() => -1).join(', ')}};  // la mesure du capteur, adoucie\n` : ''}${has('sleep') ? `unsigned long autoVu[${n}];  // la dernière activité\n` : ''}void autoPoser(uint8_t e, int pc) {
  int avant = autoLum[e];
  if (pc == avant) return;
  autoLum[e] = pc;
${list.map((x, i) => `  if (e == ${i}) {  // ${x.name}\n    ${x.set.replace(/\n/g, '\n    ')}\n  }`).join('\n')}
}
int autoVoulu(uint8_t autoE) {
  float autoV = 100;
${each('sensor', (s, i) => `  if (autoE == ${i}) {
    float autoM = constrain((float)(${s.read}), 0.0f, 100.0f);
    autoMesure[autoE] += autoMesure[autoE] < 0 ? autoM + 1 : (autoM - autoMesure[autoE]) * 0.1;  // sans à-coups
    autoV = ${s.low} + (${s.high} - (${s.low})) * autoMesure[autoE] / 100;
  }`)}
${each('night', (s, i) => `  if (autoE == ${i}) {
    static int autoH = -1;
    static unsigned long autoLue;
    if (autoH < 0 || millis() - autoLue > 2000) { autoH = ${s.hour}; autoLue = millis(); }
    int autoDe = ${s.from}, autoA = ${s.to};
    if (autoDe <= autoA ? autoH >= autoDe && autoH < autoA : autoH >= autoDe || autoH < autoA) autoV = min(autoV, (float)(${s.level}));
  }`)}
${each('sleep', (s, i) => `  if (autoE == ${i} && millis() - autoVu[autoE] > (${s.seconds}) * 1000UL) autoV = 0;`)}
  return constrain((int)(autoV + 0.5), 0, 100);
}
void autoTour() {
  static unsigned long autoDernier;
${each('sleep', (s, i) => `  if (${s.active}) {
    autoVu[${i}] = millis();
    if (autoLum[${i}] == 0) autoDernier = millis() - 100;  // on se réveille tout de suite
  }`)}
  if (millis() - autoDernier < 100) return;
  autoDernier = millis();
  for (uint8_t e = 0; e < ${n}; e++) {
    int but = autoVoulu(e), ici = autoLum[e];
    if (ici > 0 && but > 0) {  // en douceur, et sans trembler pour 1 %
      if (abs(but - ici) < 2) continue;
      but = ici + constrain(but - ici, -5, 5);
    }
    autoPoser(e, but);
  }
}`.replace(/\n{2,}/g, '\n');
}
