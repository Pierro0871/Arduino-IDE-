/* « Signaler un problème »: a diary of what the app does, kept on this computer, and a file made of it that the person can read before sending it.
 * No password, no Wi-Fi name, no name of a person's folder ever goes in: taken out when it is written, and again when the file is made. */
import * as fs from 'fs';

const MAX = 200e3, HIDDEN = '•••', SECRET = /pass|mot.?de.?passe|pwd|secret|token|ssid|reseau|auth|\bkey$|^key/i;
/** Every text kept under a name like « password » or « ssid », in the settings or a project; and those of the program. */
export function secretsIn(o: unknown, out = new Set<string>()): Set<string> {
  if (typeof o === 'string') {
    for (const m of o.matchAll(/(?:pass\w*|pwd|ssid|secret|token|mot_?de_?passe|reseau|cle)\w*\s*(?:\[\s*\d*\s*\])?\s*[=(]?\s*"((?:[^"\\\n]|\\.)*)"/gi)) out.add(m[1]);
    for (const m of o.matchAll(/(?:begin|softAP|wifiConnecter|wifiCreer|otaDemarrer|setPassword|wifiPortail)\s*\(\s*"((?:[^"\\\n]|\\.)*)"(?:\s*,\s*"((?:[^"\\\n]|\\.)*)")?/g)) out.add(m[1]), m[2] && out.add(m[2]);
  } else if (Array.isArray(o)) o.forEach((x) => secretsIn(x, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
    if (SECRET.test(k) && typeof v === 'string') out.add(v);
    secretsIn(v, out);
  }
  return out;
}
/** The text without what is private. */
export function clean(text: string, home: string, secrets: Iterable<string> = []): string {
  let s = text;
  for (const x of [...new Set(secrets)].filter((x) => x.length > 2).sort((a, b) => b.length - a.length)) for (const y of new Set([x, JSON.stringify(x).slice(1, -1), encodeURIComponent(x)])) s = s.split(y).join(HIDDEN);
  if (home.length > 3) for (const h of new Set([home, home.replace(/\\/g, '\\\\'), home.replace(/\\/g, '/'), encodeURI(home.replace(/\\/g, '/'))])) s = s.split(h).join('~');
  const who = home.split(/[\\/]/).pop() ?? '';
  if (who.length > 3) s = s.replace(new RegExp(`([\\\\/])${who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\\\/])`, 'gi'), '$1~');
  return s.replace(/(--auth[= ]|password["']?\s*[:=]\s*["']?|Authorization:\s*)[^\s"',}]+/gi, `$1${HIDDEN}`).replace(/[\w.+-]+@[\w-]+\.[a-z]{2,}\b(?!:)/gi, HIDDEN).replace(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, HIDDEN).replace(/(https?:\/\/)[^/\s:@]+:[^/\s@]+@/g, `$1${HIDDEN}@`);
}

export class Journal {
  private last = '';
  private same = 0;
  constructor(private file: string, private home: string) {}
  add(what: string, text = '') {
    const line = clean(`${what}${text ? ' : ' + text.trim().slice(0, 1500) : ''}`, this.home);
    if (line === this.last && ++this.same > 3) return; // the same thing again and again
    if (line !== this.last) (this.last = line), (this.same = 0);
    try {
      if (fs.existsSync(this.file) && fs.statSync(this.file).size > MAX) fs.writeFileSync(this.file, this.read(MAX / 2));
      fs.appendFileSync(this.file, `${new Date().toLocaleString('sv')}  ${line}\n`);
    } catch { /* a full disk must not stop the app */ }
  }
  read(most = 60e3) {
    try { const s = fs.readFileSync(this.file, 'utf8'); return s.length > most ? s.slice(s.indexOf('\n', s.length - most) + 1) : s; } catch { return ''; }
  }
}
export function reportText(o: { say: string; facts: [string, string][]; settings: Record<string, unknown>; journal: string; project?: Record<string, string>; home: string; secrets: Iterable<string> }): string {
  const part = (t: string, s: string) => `\n===== ${t} =====\n${s.trim() || '(rien)'}\n`;
  const text = ['Arduino IDE ++ : rapport de problème', part('Ce qui se passe', o.say), part('Ordinateur et appli', o.facts.map(([k, v]) => `${k} : ${v}`).join('\n')),
    part('Réglages', Object.entries(o.settings).map(([k, v]) => `${k} : ${SECRET.test(k) ? HIDDEN : JSON.stringify(v)}`).join('\n')), part('Journal', o.journal),
    ...Object.entries(o.project ?? {}).map(([f, t]) => part(f, t))].join('');
  return clean(text, o.home, o.secrets);
}
