/* « Copie de sûreté »: dated copies of the projects in another folder (OneDrive, a USB key), and the way back to one of them. */
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const HOME = 'Copies Arduino IDE ++', OLD_HOME = 'Copies Blocs Studio', CARD = 'copie.json', OF = 'projet.json', DAY = 86400e3, MAX = 200e6;
export interface Copy { id: string; at: number; files: number; size: number; hash: string; hand?: boolean }
const ID = /^\d{4}-\d\d-\d\d \d\dh\d\dm\d\d(_\d+)?$/;
const two = (n: number) => String(n).padStart(2, '0');
export const idOf = (at: number) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}h${two(d.getMinutes())}m${two(d.getSeconds())}`; };
const json = (f: string) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return undefined; } };

/** Every file of a folder, by its path inside it. */
export function treeOf(dir: string, under = ''): string[] {
  return fs.readdirSync(path.join(dir, under), { withFileTypes: true }).flatMap((e) => {
    const n = under ? under + '/' + e.name : e.name;
    return e.name.startsWith('.') ? [] : e.isDirectory() ? treeOf(dir, n) : e.isFile() ? [n] : [];
  }).sort();
}
export function hashOfTree(dir: string): string {
  const h = createHash('sha1');
  for (const f of treeOf(dir)) h.update(f + '\0').update(fs.readFileSync(path.join(dir, f))).update('\0');
  return h.digest('hex').slice(0, 16);
}
/** The copies to take away: all those of the last day stay, then one a day for a month, then one a month. Those asked by hand stay. */
export function tooMany(l: Copy[], now = Date.now()): string[] {
  const seen = new Set<string>(), out: string[] = [];
  for (const c of [...l].sort((a, b) => b.at - a.at)) {
    if (c.hand || now - c.at < DAY) continue;
    const day = idOf(c.at).slice(0, now - c.at < 31 * DAY ? 10 : 7);
    if (seen.has(day)) out.push(c.id);
    seen.add(day);
  }
  return out;
}

export class Copies {
  constructor(private dest: string) {}
  private get home() { const old = path.join(this.dest, OLD_HOME); return fs.existsSync(old) ? old : path.join(this.dest, HOME); }
  /** The key is plugged in, the folder is there. */
  get there() { return !!this.dest && fs.existsSync(this.dest); }
  projects(): { name: string; of: string }[] {
    try {
      return fs.readdirSync(this.home, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(this.home, e.name, OF))).map((e) => ({ name: e.name, of: String(json(path.join(this.home, e.name, OF))?.of ?? '') }));
    } catch {
      return [];
    }
  }
  /** The place of a project among the copies; two projects of the same name do not mix. */
  place(folder: string, make = false): string | undefined {
    const old = this.projects().find((p) => p.of === folder);
    if (old || !make) return old?.name;
    const stem = path.basename(folder);
    let name = stem;
    for (let k = 2; fs.existsSync(path.join(this.home, name)); k++) name = `${stem} (${k})`;
    fs.mkdirSync(path.join(this.home, name), { recursive: true });
    fs.writeFileSync(path.join(this.home, name, OF), JSON.stringify({ of: folder }));
    return name;
  }
  private dir(name: string, id = '') {
    if (name !== path.basename(name) || /^\.*$/.test(name) || (id && !ID.test(id))) throw new Error('Copie inconnue.');
    return path.join(this.home, name, id);
  }
  list(name: string | undefined): Copy[] {
    if (!name) return [];
    try {
      return fs.readdirSync(this.dir(name)).filter((n) => ID.test(n)).map((id) => ({ ...json(path.join(this.dir(name, id), CARD)), id }) as Copy).filter((c) => c.at).sort((a, b) => b.at - a.at);
    } catch {
      return [];
    }
  }
  /** A copy of the project as it is now; nothing when the last one is the same. */
  make(folder: string, hand = false, now = Date.now()): Copy | undefined {
    if (!this.there) throw new Error('Le dossier des copies n’est pas là : branche la clé, ou choisis un autre dossier.');
    if (!path.relative(folder, this.dest).startsWith('..') && !path.isAbsolute(path.relative(folder, this.dest))) throw new Error('Choisis un dossier en dehors du projet.');
    const files = treeOf(folder), size = files.reduce((a, f) => a + fs.statSync(path.join(folder, f)).size, 0);
    if (size > MAX) throw new Error('Ce projet dépasse 200 Mo : il n’est pas copié.');
    const name = this.place(folder, true)!, l = this.list(name), hash = hashOfTree(folder);
    if (l[0]?.hash === hash) return undefined;
    let id = idOf(now);
    for (let k = 2; fs.existsSync(this.dir(name, id)); k++) id = `${idOf(now)}_${k}`;
    // written aside first: a key taken away in the middle leaves no half copy among the good ones
    const card: Copy = { id, at: now, files: files.length, size, hash, ...(hand ? { hand } : {}) }, aside = path.join(this.dir(name), 'en cours');
    fs.rmSync(aside, { recursive: true, force: true });
    for (const f of files) fs.mkdirSync(path.dirname(path.join(aside, 'projet', f)), { recursive: true }), fs.copyFileSync(path.join(folder, f), path.join(aside, 'projet', f));
    fs.writeFileSync(path.join(aside, CARD), JSON.stringify(card));
    fs.renameSync(aside, this.dir(name, id));
    for (const old of tooMany([card, ...l], now)) fs.rmSync(this.dir(name, old), { recursive: true, force: true });
    return card;
  }
  /** Puts the files of a copy in a folder; the program and the blocks take the name of that folder. With `look`, only says which files are not in the copy. */
  put(name: string, id: string, folder: string, look = false): string[] {
    const from = path.join(this.dir(name, id), 'projet'), files = treeOf(from), to = path.basename(folder);
    const main = files.includes(to + '.ino') ? to : files.map((f) => /^([^/]+)\.ino$/.exec(f)?.[1]).filter((n) => n && (n === name || files.includes(n + '.blocs')))[0] ?? files.map((f) => /^([^/]+)\.ino$/.exec(f)?.[1]).find(Boolean) ?? to;
    const as = (f: string) => (f === main + '.ino' ? to + '.ino' : f === main + '.blocs' ? to + '.blocs' : f), had = treeOf(folder);
    if (!files.length) throw new Error('Cette copie est vide.');
    if (!look) for (const f of files) fs.mkdirSync(path.dirname(path.join(folder, as(f))), { recursive: true }), fs.copyFileSync(path.join(from, f), path.join(folder, as(f)));
    const now = new Set(files.map(as));
    return had.filter((f) => !now.has(f));
  }
}
