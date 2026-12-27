/* « Contrôle après l'envoi »: the copy sent to the board gives a few signs of life at the start, and they are listened to for a few seconds. */

const START = '@depart', TURN = '@tourne';
const AVR = /^arduino:avr/;
/** The speed of the program's own serial link; 9600 when it has none. */
export function baudOf(code: string): number {
  return Number(/\bSerial\s*\.\s*begin\s*\(\s*(\d+)/.exec(code)?.[1]) || 9600;
}
/** The program with its signs of life, or null when they would disturb it (the serial pins are used for something else). */
export function withSigns(code: string, fqbn: string, serialPinsUsed: boolean): string | null {
  const setup = /^([ \t]*)void\s+setup\s*\(\s*(?:void)?\s*\)/m, loop = /^([ \t]*)void\s+loop\s*\(\s*(?:void)?\s*\)/m;
  if (serialPinsUsed || !setup.test(code) || !loop.test(code)) return null;
  const own = /\bSerial\s*\./.test(code), baud = baudOf(code);
  // without the serial library on the small boards: it would take 1.5 KB and 180 bytes of RAM
  const bare = AVR.test(fqbn) && !own;
  const say = bare
    ? `static void blocsSigne(const char *s) {
  UCSR0A = 0; UBRR0 = F_CPU / 16 / 9600 - 1; UCSR0C = 6; UCSR0B = _BV(TXEN0);
  for (char c; (c = pgm_read_byte(s)); s++) { while (!(UCSR0A & _BV(UDRE0))) {} UDR0 = c; }
  while (!(UCSR0A & _BV(UDRE0))) {}
  delayMicroseconds(2500);
  UCSR0B = 0;
}`
    : `static void blocsSigne(const char *s) {
  Serial.println((const __FlashStringHelper *)s);
}`;
  return `${code.replace(setup, '$1void blocsSetup()').replace(loop, '$1void blocsLoop()')}

/* Arduino IDE ++ : signes de vie des 15 premières secondes (seulement dans la copie envoyée) */
${say}
void setup() {
  ${bare ? '' : `Serial.begin(${baud});\n  `}blocsSigne(PSTR("\\n${START}\\n"));
  blocsSetup();
}
void loop() {
  static byte blocsN = 0;
  static unsigned long blocsT = 0;
  if (blocsN < 15 && (!blocsN || millis() - blocsT >= 1000)) {
    blocsN++;
    blocsT = millis();
    blocsSigne(PSTR("\\n${TURN}\\n"));
  }
  blocsLoop();
}
`;
}

export type Verdict = 'wait' | 'runs' | 'stuck' | 'reboots' | 'power' | 'crash' | 'silent';
/** What the lines received say, after `ms` of listening. */
export function judge(text: string, ms: number): Verdict {
  if (/Brownout detector/i.test(text)) return 'power';
  if (/Guru Meditation|abort\(\) was called|Stack smashing|Exception \(\d+\)|rst cause:[24]/i.test(text)) return 'crash';
  // the first start is normal, and opening the port starts an Arduino once more
  if (text.split(START).length - 1 >= 4) return 'reboots';
  if (text.lastIndexOf(TURN) > text.lastIndexOf(START)) return ms > 2500 ? 'runs' : 'wait';
  if (ms < 9000) return 'wait';
  return text.includes(START) ? 'stuck' : 'silent';
}
/** The signs taken away: what the program itself wrote. */
export const withoutSigns = (text: string) => text.replace(new RegExp(`\\r?\\n?(${START}|${TURN})\\r?\\n?`, 'g'), '');

export const VERDICTS: Record<Verdict, { ok?: boolean; title: string; text: string }> = {
  wait: { title: 'Contrôle : je regarde si le programme démarre…', text: '' },
  runs: { ok: true, title: 'Ton programme tourne sur la carte', text: '' },
  stuck: { title: 'Le programme démarre, mais reste bloqué dans « au démarrage »', text: 'Une longue attente, un écran ou un module qui ne répond pas, ou une connexion Wi-Fi qui n’aboutit pas. Vérifie les fils des modules, puis raccourcis les attentes.' },
  reboots: { title: 'La carte redémarre sans arrêt', text: 'Souvent, le courant manque : débranche les moteurs, les servos et les rubans, puis réessaie. Sinon, le programme utilise trop de mémoire.' },
  power: { title: 'Le courant est trop faible', text: 'La carte s’éteint dès qu’un composant démarre. Change de câble ou de prise USB, et alimente à part les moteurs, les servos et les rubans.' },
  crash: { title: 'Le programme plante', text: 'La carte s’arrête sur une erreur : une liste lue trop loin, ou une mémoire trop pleine. « Carte en direct » montre le dernier bloc exécuté.' },
  silent: { title: 'La carte ne répond pas', text: 'Appuie une fois sur son bouton RST. Si rien ne change, débranche-la, rebranche-la, puis envoie de nouveau.' },
};
