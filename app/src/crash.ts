/* A crash told by an ESP32 or an ESP8266 on the serial link: what it means, and the addresses to look for in the program. */
export interface Crash { title: string; why: string; addrs: number[]; maybe: number[]; sha?: string; again?: boolean }

/** The line that begins a crash. */
export const CRASH = /Guru Meditation Error|abort\(\) was called|assert failed:|\*\*\*ERROR\*\*\* A stack overflow|Brownout detector was triggered|Task watchdog got triggered|^Backtrace:|^Exception \(\d+\):|Soft WDT reset|Stack smashing protect failure|^CORRUPT HEAP/;
/** The last line of the report. */
export const CRASH_END = /^Rebooting\.\.\.|^<<<stack<<<|^ELF file SHA256|^ets \w+ +\d+ \d{4}|^ESP-ROM:/;

const WHY: [RegExp, string, string][] = [
  [/LoadProhibited|StoreProhibited|Load access fault|Store access fault|Exception \((28|29)\)|Unhandled debug exception.*Watchpoint/i, 'Accès à une mémoire interdite', 'Souvent un numéro trop grand pour un tableau, ou un objet utilisé avant d’être prêt (begin() oublié ou raté).'],
  [/IntegerDivideByZero|Exception \(6\)/i, 'Division par zéro', 'Vérifie que le diviseur n’est pas 0 avant de diviser.'],
  [/stack overflow|Stack canary|Stack protection fault|Stack smashing/i, 'La pile est pleine', 'Une fonction s’appelle elle-même sans fin, ou un tableau trop grand est créé dans une fonction : mets-le en dehors.'],
  [/Brownout/i, 'Pas assez de courant', 'L’alimentation est trop faible : autre câble ou autre prise USB, et une alimentation à part pour les moteurs, servos et rubans de LED. Le programme n’est pas en cause.'],
  [/Interrupt wdt timeout|Interrupt watchdog/i, 'Une interruption dure trop longtemps', 'Dans la fonction donnée à attachInterrupt : pas de delay(), de Serial ni d’écran. Change seulement une variable, et fais le reste dans loop().'],
  [/Task watchdog|Soft WDT|Exception \(4\)/i, 'Le programme est resté bloqué', 'Une boucle tourne sans laisser la carte respirer : ajoute delay(1) dedans.'],
  [/Cache disabled/i, 'Fonction trop lente dans une interruption', 'Ajoute IRAM_ATTR devant la fonction donnée à attachInterrupt.'],
  [/CORRUPT HEAP|heap_caps|multi_heap|free\(\) target|tlsf/i, 'La mémoire a été abîmée', 'Le programme a écrit plus loin que la fin d’un tableau ou d’un texte.'],
  [/InstrFetchProhibited|Instruction access fault|IllegalInstruction|Illegal instruction|Exception \((0|2|3|9)\)/i, 'Le programme est parti au mauvais endroit', 'Souvent une fonction qui doit rendre une valeur (return oublié), ou un objet détruit trop tôt.'],
  [/assert failed|abort\(\)/i, 'Le système s’est arrêté lui-même', 'Une fonction a reçu une valeur impossible, ou un matériel a été utilisé avant d’être prêt.'],
];
export function readCrash(text: string): Crash {
  const w = WHY.find(([r]) => r.test(text)), hex = (s: string) => parseInt(s, 16), code = (n: number) => (n >= 0x40080000 && n < 0x40480000) || (n >= 0x42000000 && n < 0x44000000) || (n >= 0x40200000 && n < 0x40300000);
  const addrs: number[] = [], maybe: number[] = [], add = (l: number[], n: number) => code(n) && !addrs.includes(n) && !maybe.includes(n) && l.push(n);
  // the place itself, then those that called it
  for (const m of text.matchAll(/\b(?:MEPC|PC|epc1)\s*[:=]\s*(?:0x)?([0-9a-f]{8})/gi)) add(addrs, hex(m[1]));
  for (const l of text.matchAll(/Backtrace:\s*(.*)/g)) for (const m of l[1].matchAll(/(?:0x)?([0-9a-f]{8}):(?:0x)?[0-9a-f]{8}/gi)) add(addrs, hex(m[1]));
  for (const m of text.matchAll(/abort\(\) was called at PC 0x([0-9a-f]{8})/gi)) add(addrs, hex(m[1]));
  for (const m of text.matchAll(/\bRA\s*:\s*0x([0-9a-f]{8})/g)) add(maybe, hex(m[1]) - 2);
  // the C3 and the ESP8266 give their stack as it is: the calls are among these numbers
  const stack = /(?:Stack memory:|>>>stack>>>)([\s\S]*)/.exec(text)?.[1] ?? '';
  for (const l of stack.split('\n')) for (const m of l.replace(/^\s*(0x)?[0-9a-f]{8}\s*:/i, '').matchAll(/\b(?:0x)?([0-9a-f]{8})\b/gi)) if (maybe.length < 120) add(maybe, hex(m[1]) - 2);
  const assert = /assert failed: (.*)/.exec(text)?.[1];
  return { title: w?.[1] ?? 'Le programme s’est arrêté', why: (w?.[2] ?? '') + (assert ? ` (${assert.slice(0, 120)})` : ''), addrs, maybe, sha: /ELF file SHA256:\s*([0-9a-f]+)/.exec(text)?.[1] };
}
export interface Step { func: string; file: string; line: number }
/** What addr2line says (« -fiaC »), an address after the other. */
export function readPlaces(out: string): Map<number, Step[]> {
  const r = new Map<number, Step[]>(), l = out.split(/\r?\n/);
  let now: Step[] = [];
  for (let i = 0; i < l.length; i++) {
    const a = /^0x([0-9a-f]+)$/i.exec(l[i]);
    if (a) { r.set(parseInt(a[1], 16), (now = [])); continue; }
    const p = /^(.*):(\d+|\?)(?: \(discriminator \d+\))?$/.exec(l[i + 1] ?? '');
    if (p) now.push({ func: l[i].replace(/\(.*/, ''), file: p[1], line: Number(p[2]) || 0 }), i++;
  }
  return r;
}
