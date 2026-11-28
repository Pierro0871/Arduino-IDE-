/* Code review of the generated program: bad habits, explained in plain words.
 * Works on the C++ text, so it also checks programs that came from « code → blocs ». */

export interface Finding {
  level: 'warn' | 'info';
  text: string;
  line?: number; // 1-based line in the code
}

export function analyzeCode(code: string, pwm: Set<number>): Finding[] {
  const lines = code.split('\n');
  const out: Finding[] = [];
  const lineOf = (needle: RegExp) => {
    const i = lines.findIndex((l) => needle.test(l));
    return i >= 0 ? i + 1 : undefined;
  };
  const block = (name: string) => {
    const m = new RegExp(`void ${name}\\(\\) \\{([\\s\\S]*?)\\n\\}`).exec(code);
    return m ? m[1] : '';
  };
  const setupCode = block('setup');
  const loopCode = block('loop');

  // 1. Variables that are declared and never used
  for (const m of code.matchAll(/^(?:float|long|int|String|bool|byte|char)\s+(\w+)(?:\s*\[[^\]]*\])?\s*(?:=[^;]*)?;/gm)) {
    const name = m[1];
    const uses = (code.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length;
    if (uses <= 1) {
      out.push({ level: 'info', text: `La variable « ${name} » est créée mais jamais utilisée. Tu peux la supprimer.`, line: lineOf(new RegExp(`\\b${name}\\b`)) });
    }
  }

  // 2. Long pauses in loop(): nothing else runs during them
  for (const d of loopCode.matchAll(/delay\((\d+)\)/g)) {
    const ms = Number(d[1]);
    if (ms >= 1000) {
      out.push({
        level: 'warn',
        text: `delay(${ms}) bloque le programme pendant ${ms / 1000} s : pendant ce temps, les boutons et capteurs ne sont pas lus. Pour une pause courte, garde-la petite ; pour un rythme, utilise une minuterie avec millis().`,
        line: lineOf(new RegExp(`delay\\(${ms}\\)`)),
      });
    }
  }

  // 3. Pins: configured before use?
  const modes = new Map<string, string>();
  for (const m of setupCode.matchAll(/pinMode\(([^,]+),\s*(\w+)\)/g)) modes.set(m[1].trim(), m[2]);
  // only plain pin names or numbers: a pin taken from a list (boutons[i]) is not checked
  for (const m of loopCode.matchAll(/digitalWrite\((\w+),/g)) {
    const pin = m[1].trim();
    if (modes.get(pin) !== 'OUTPUT') {
      out.push({ level: 'warn', text: `La broche ${pin} reçoit digitalWrite sans avoir été configurée en sortie (pinMode(${pin}, OUTPUT)) dans « au démarrage ».`, line: lineOf(new RegExp(`digitalWrite\\(${pin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},`)) });
    }
  }
  for (const m of code.matchAll(/digitalRead\((\w+)\)/g)) {
    const pin = m[1].trim();
    const mode = modes.get(pin);
    if (mode !== 'INPUT' && mode !== 'INPUT_PULLUP') {
      out.push({ level: 'warn', text: `La broche ${pin} est lue sans avoir été configurée en entrée (pinMode(${pin}, INPUT_PULLUP) pour un bouton).`, line: lineOf(new RegExp(`digitalRead\\(${pin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`)) });
      break; // one message is enough
    }
  }
  for (const m of code.matchAll(/analogWrite\((\d+),/g)) {
    const n = Number(m[1]);
    if (!pwm.has(n)) {
      out.push({ level: 'warn', text: `La broche ${n} n’a pas de sortie PWM (~) : analogWrite ne fera qu’allumer ou éteindre. Utilise une broche marquée ~.`, line: lineOf(new RegExp(`analogWrite\\(${n},`)) });
    }
  }

  // 4. Serial without its start
  if (/Serial\.print/.test(code) && !/Serial\.begin/.test(code)) {
    out.push({ level: 'warn', text: 'Serial.print est utilisé sans Serial.begin(9600) dans « au démarrage » : le moniteur restera vide.', line: lineOf(/Serial\.print/) });
  }

  return out;
}
