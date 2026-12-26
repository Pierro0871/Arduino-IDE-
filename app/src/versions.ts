/* « Historique du fichier »: the earlier texts of each file of a project, kept by themselves while one writes. */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface Version { at: number; size: number }
const HOUR = 3600e3, DAY = 24 * HOUR, PAUSE = 4 * 60e3, MAX = 300;
/** Those to take away: all of the last day stay, then one an hour for a week, then one a day. The newest and the oldest stay. */
export function tooMany(at: number[], now: number): number[] {
  const seen = new Set<string>(), out: number[] = [], l = [...at].sort((a, b) => b - a);
  l.forEach((t, i) => {
    const age = now - t, key = age < DAY ? 't' + t : age < 7 * DAY ? 'h' + Math.floor(t / HOUR) : 'd' + Math.floor(t / DAY);
    if (i && i < l.length - 1 && (seen.has(key) || i >= MAX)) out.push(t);
    seen.add(key);
  });
  return out;
}
export class Versions {
  constructor(private root: string) {}
  private dir(project: string, file: string) { const h = (s: string) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12); return path.join(this.root, h(project), h(file)); }
  private times(d: string): number[] { try { return fs.readdirSync(d).map((f) => /^(\d+)\.txt$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => b - a); } catch { return []; } }
  /** The newest first. */
  list(project: string, file: string): Version[] { const d = this.dir(project, file); return this.times(d).map((at) => ({ at, size: fs.statSync(path.join(d, at + '.txt')).size })); }
  read(project: string, file: string, at: number): string { return fs.readFileSync(path.join(this.dir(project, file), Number(at) + '.txt'), 'utf8'); }
  /** `was`: the text before this writing. While one writes without a stop, the last version moves forward; a big change always leaves the one before. */
  keep(project: string, file: string, was: string | undefined, text: string, now = Date.now()): void {
    if (text.length > 400e3 || was === text) return;
    const d = this.dir(project, file), l = this.times(d), put = (at: number, t: string) => { const p = path.join(d, at + '.txt'); fs.writeFileSync(p + '~', t); fs.renameSync(p + '~', p); };
    fs.mkdirSync(d, { recursive: true });
    const last = l[0] ? this.read(project, file, l[0]) : undefined;
    if (was?.trim() && last !== was) put(now - 1, was);
    if (last === text) return;
    // the first moment of this stretch of work: its name does not move, so that a long one still leaves steps
    const grown = last !== undefined && last === was && l.length > 1 && now - l[0] < PAUSE && Math.abs(text.length - last.length) < 400 && sameLines(last, text);
    put(now, text);
    if (grown && l[0] - l[1] < PAUSE) fs.rmSync(path.join(d, l[0] + '.txt'), { force: true });
    for (const t of tooMany(this.times(d), now)) fs.rmSync(path.join(d, t + '.txt'), { force: true });
  }
}
/** Few lines differ. */
function sameLines(a: string, b: string): boolean { const x = new Set(a.split('\n')); return b.split('\n').filter((l) => !x.has(l)).length < 8; }
