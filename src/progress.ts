/* How far an upload is, and how long is left. The sending is measured: esptool, avrdude and espota say where they are.
 * The compiling gives no percentage: it is compared with the last time on the same board (duration, files made). */
import * as fs from 'fs';
import * as path from 'path';

export type Step = 'build' | 'send';
export type Phase = 'build' | 'connect' | 'write' | 'check' | 'restart';
export type Kind = 'esp' | 'avr' | 'wifi';
export interface View {
  step: Step; steps: number; percent: number | null; left: number | null; files: number;
  phase: Phase; phases: Phase[];
  where?: string; // compiling: « core », « sketch », « link », or the name of a library
  chip?: string; bytes?: [number, number];
  rough?: boolean; // never measured with this board: a guess
  late?: boolean; // longer than foreseen: no time to give
  again?: boolean; // already compiled
}
export const kindOf = (fqbn: string): Kind => (fqbn.startsWith('esp') ? 'esp' : 'avr');
// avrdude does not read the program again: arduino-cli does not ask for it
const PHASES: Record<Kind, Phase[]> = { esp: ['connect', 'write', 'check', 'restart'], avr: ['connect', 'write', 'restart'], wifi: ['connect', 'write', 'check', 'restart'] };
/** Which moment of the sending the tool has reached, from what it wrote. */
export function sendPhase(text: string, kind: Kind, part: number | null): Phase {
  if (/Hard resetting|Soft resetting|Staying in bootloader|Leaving\.\.\.|avrdude(?:\.exe)?(?::)? done|Result: OK/i.test(text)) return 'restart';
  const wrote = Math.max(text.lastIndexOf('Writing at'), text.lastIndexOf('Uploading:'));
  if (part === 1 && kind !== 'avr' && /Hash of data verified|Waiting for result/i.test(text.slice(wrote))) return 'check';
  return part !== null || /Erasing flash|Flash will be erased|Compressed \d+ bytes|Writing \d+ bytes|writing (?:\d+ bytes )?(?:to )?flash/i.test(text) ? 'write' : 'connect';
}
/** How much there is to send, when the tool says it. */
export function sentBytes(text: string, part: number | null): [number, number] | undefined {
  const last = (r: RegExp) => [...text.matchAll(r)].pop(), now = last(/(\d+)\/(\d+) bytes/g);
  if (part && now) return [Number(now[1]), Number(now[2])];
  const all = last(/Compressed \d+ bytes to (\d+)/g) ?? last(/Writing (\d+) bytes/gi) ?? last(/writing flash \((\d+) bytes/gi);
  return part && all ? [Math.round(part * Number(all[1])), Number(all[1])] : undefined;
}
export interface Past { build?: number; files?: number; send?: number }

/** What the sending tool has written so far → 0 to 1, null when it has not said yet. */
export function sentPart(text: string, esp32: boolean): number | null {
  const last = <T>(l: T[]) => l[l.length - 1];
  const wifi = last([...text.matchAll(/Uploading: *\[[^\]]*\] *(\d+) *%/g)]);
  if (wifi) return Number(wifi[1]) / 100;
  // esptool 4: « Writing at 0x0001a2b0... (12 %) », esptool 5: « Writing at 0x0001a2b0 [==>   ]  12.3% »
  const esp = last([...text.matchAll(/Writing at 0x([0-9a-f]+)[^\r\n%]*?([\d.]+) ?%/gi)]);
  // on the ESP32, three small files go first: the program starts at 0x10000
  if (esp) return esp32 && parseInt(esp[1], 16) < 0x10000 ? 0 : Math.min(1, Number(esp[2]) / 100);
  // avrdude: one # for each 2 %
  const at = text.lastIndexOf('Writing |');
  return at < 0 ? null : Math.min(1, (text.slice(at).split(/\d+%/)[0].match(/#/g) ?? []).length / 50);
}

/** Reaches the end more and more slowly when it takes longer than the last time. */
const slow = (x: number) => (x < 0.85 ? x : 1 - 0.15 * Math.exp(-(x - 0.85) / 0.15));

export class Track {
  private step: Step = 'build';
  private t0: number;
  private text = '';
  private files = 0;
  private first?: { t: number; p: number };
  private top = 0;
  private built = true;
  private phase: Phase = 'build';
  private chip?: string;
  private total?: [number, number];
  private place?: string;
  /** Told at once when the work changes. */
  changed?: () => void;
  kind: Kind;
  /** No compiling at all: a file that is ready. */
  only = false;
  /** `sends`: the program goes to the board after the compiling. */
  constructor(private past: Past, private esp32: boolean, public sends: boolean, private guess = 10000, private now = () => Date.now()) {
    this.t0 = this.now();
    this.kind = esp32 ? 'esp' : 'avr';
  }
  /** The person wants to send what is being compiled ahead. */
  toSend() {
    if (!this.sends) (this.sends = true), (this.top = 0);
  }
  begin(step: Step, built = true) {
    (this.step = step), (this.t0 = this.now()), (this.text = ''), (this.first = undefined), (this.built = built), (this.phase = step === 'build' ? 'build' : 'connect');
  }
  made(m: { n: number; where?: string }) {
    (this.files = m.n), (this.place = m.where ?? this.place);
  }
  heard(text: string) {
    this.text = (this.text + text).slice(-6000);
    if (this.step !== 'send') return;
    const p = sentPart(this.text, this.esp32), was = this.phase, chip = /Chip (?:is|type:)\s+(ESP32-[CHPS]\d+|ESP32|ESP8266)/.exec(this.text)?.[1];
    this.phase = sendPhase(this.text, this.kind, p);
    this.total = sentBytes(this.text, p) ?? this.total;
    if (was !== this.phase || (chip && !this.chip)) (this.chip = chip ?? this.chip), this.changed?.();
  }
  get elapsed() {
    return this.now() - this.t0;
  }
  get count() {
    return this.files;
  }
  look(): View {
    const { files, send = this.guess } = this.past, t = this.elapsed, rough = !this.past.build;
    const build = this.past.build ?? (this.kind === 'avr' ? 9000 : 75000); // the first time: a guess, said as such
    const steps = this.step === 'send' ? (this.built ? 2 : 1) : this.sends ? 2 : 1, S = this.sends ? send : 0;
    let done: number, total: number, left: number, late: boolean;
    if (this.step === 'build') {
      const f = slow(Math.max(t / build, files && files > 3 ? Math.min(0.95, (0.95 * this.files) / files) : 0));
      (total = build + S), (done = build * f), (left = total - done), (late = t > build * 1.25 + 2000);
    } else {
      const p = sentPart(this.text, this.esp32), n = this.now();
      if (p !== null && p > 0) this.first ??= { t: n, p };
      const f = p ? 0.1 + 0.87 * p : Math.min(0.1, (0.3 * t) / send), B = steps === 2 ? build : 0;
      (total = B + send), (done = B + send * f);
      const w = this.first;
      // its real speed, as soon as it is known; then the board restarts
      left = p && w && p - w.p > 0.04 && n - w.t > 600 ? ((n - w.t) / (p - w.p)) * (1 - p) + 1000 : (1 - f) * send;
      late = !p && t > send + 8000;
    }
    this.top = Math.max(this.top, Math.min(99, (100 * done) / total));
    return { step: this.step, steps, percent: Math.floor(this.top), left: Math.round(left), files: this.files, phase: this.phase, phases: [...(this.only ? [] : ['build' as const]), ...(this.sends ? PHASES[this.kind] : [])], where: this.place, chip: this.chip, bytes: this.total, rough: rough && this.step === 'build', late, again: this.step === 'send' && !this.built };
  }
}

/** The .o files written since `since`: what the compiler has already made. */
export const filesMade = (dir: string, since: number) => making(dir, since).n;
/** … and what it works on now. */
export function making(dir: string, since: number): { n: number; where?: string } {
  let n = 0, newest = 0, where: string | undefined;
  const walk = (d: string) => {
    let list: fs.Dirent[] = [];
    try {
      list = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return; // not there yet
    }
    for (const e of list) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(o|elf)$/.test(e.name)) try {
        const t = fs.statSync(p).mtimeMs;
        if (t < since) continue;
        if (e.name.endsWith('.o')) n++;
        const [a, b] = path.relative(dir, p).split(path.sep);
        if (t > newest) (newest = t), (where = e.name.endsWith('.elf') ? 'link' : a === 'libraries' ? b : a === 'core' || a === 'sketch' ? a : where);
      } catch {
        /* just removed */
      }
    }
  };
  walk(dir);
  return { n, where };
}

/** The durations of the last time, kept for each board. */
export class Times {
  constructor(private file: string) {}
  private all(): Record<string, Past> {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      return {};
    }
  }
  /** `first`: nothing is compiled yet for this board, much longer than the next times. */
  of(key: string, first = false): Past {
    const a = this.all(), send = a[key]?.send, b = a[key + (first ? ' 1' : '')];
    if (b?.build || first) return { ...b, send };
    const one = a[key + ' 1']?.build; // the second time ever: about half of the first
    return { send, build: one && one / 2 };
  }
  keep(key: string, p: Past, first = false) {
    const a = this.all(), k = key + (first && p.build ? ' 1' : '');
    a[k] = { ...a[k], ...p };
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(a));
    } catch {
      /* only a comfort: the upload goes on */
    }
  }
}
/** Tells where it is, twice a second, while `work` runs. */
export async function watching<T>(track: Track, tell: (v: View) => void, work: () => Promise<T>, look?: () => void): Promise<T> {
  const tick = () => (look?.(), tell(track.look()));
  tick();
  track.changed = () => tell(track.look());
  const timer = setInterval(tick, 500);
  try {
    return await work();
  } finally {
    clearInterval(timer);
    track.changed = undefined;
  }
}
