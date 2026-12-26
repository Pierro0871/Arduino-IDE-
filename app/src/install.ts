/* Installing a family of boards, followed for real: what has to be downloaded (from the index), the bytes that arrive on the disk, the time left,
 * and a new try by itself when the connection is lost. The archives are downloaded here, because arduino-cli starts a cut file again from
 * its beginning; it then finds them ready, checks them and installs them. */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import type { ChildProcess } from 'child_process';

export interface Archive { name: string; version: string; file: string; size: number; what: string; url: string; sum: string }
export interface Plan { files: Archive[]; total: number }
export type Stage = 'list' | 'download' | 'unpack' | 'ready';
/** What the window shows: the same card as an upload (webview/sendcard.ts). */
export interface InstallView { id: string; stage: Stage; percent: number | null; left: number | null; say: string; right: string; waiting?: boolean }
type Run = { ok: boolean; out: string; err: string };

const HOSTS: Record<string, RegExp[]> = {
  win32: [/x86_64-(mingw32|cygwin)/, /i[3456]86-(mingw32|cygwin)/], linux: [/x86_64-(pc-)?linux-gnu/, /i[3456]86-(pc-)?linux-gnu/], darwin: [/(aarch64|arm64)-apple-darwin/, /x86_64-apple-darwin/, /i[3456]86-apple-darwin/],
};
const NAMES: [RegExp, string][] = [[/gcc|esp-(x|rv)32$|toolchain/, 'Compilateur'], [/gdb|openocd/, 'Débogueur'], [/esptool|avrdude|bossac|dfu/, 'Outil d’envoi'], [/libs$/, 'Bibliothèques de la puce'], [/python/, 'Python'], [/spiffs|littlefs/, 'Outil des fichiers']];
/** What this version of the family needs and is not installed yet, from the lists of boards. */
export function planOf(indexes: any[], id: string, version: string, platform: string, installed: (packager: string, tool: string, version: string) => boolean): Plan | null {
  const [pack, arch] = id.split(':'), packs = indexes.flatMap((i) => i?.packages ?? []), files: Archive[] = [];
  const p = packs.filter((k: any) => k.name === pack).flatMap((k: any) => k.platforms ?? []).find((x: any) => x.architecture === arch && x.version === version);
  if (!p) return null;
  for (const d of p.toolsDependencies ?? []) {
    if (installed(d.packager, d.name, d.version)) continue;
    const systems: any[] = packs.filter((k: any) => k.name === d.packager).flatMap((k: any) => k.tools ?? []).find((x: any) => x.name === d.name && x.version === d.version)?.systems ?? [];
    const s = (HOSTS[platform] ?? HOSTS.linux).map((h) => systems.find((x) => h.test(x.host))).find(Boolean);
    if (s) files.push({ name: d.name, version: d.version, file: s.archiveFileName, size: Number(s.size) || 0, what: NAMES.find(([r]) => r.test(d.name))?.[1] ?? 'Outil', url: s.url, sum: s.checksum ?? '' });
  }
  files.push({ name: id, version, file: p.archiveFileName, size: Number(p.size) || 0, what: 'Fichiers de la carte', url: p.url, sum: p.checksum ?? '' });
  return { files, total: files.reduce((n, f) => n + f.size, 0) };
}
/** Was it the connection (another try is worth it), or something else? */
export const isNetwork = (text: string) => /dial tcp|no such host|i\/o timeout|timed? ?out|connection|reset by peer|unexpected EOF|\bEOF\b|TLS|network|unreachable|proxy|Bad Gateway|Service Unavailable|\b50[234]\b|error downloading|download(ing)?[^\n]*(fail|error)|(fail|error)[^\n]*download|archive (hash|size) differs|checksum|wsarecv|forcibly closed/i.test(text);
export const size = (n: number) => (n >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' Go' : n >= 1e6 ? Math.round(n / 1e6) + ' Mo' : Math.max(1, Math.round(n / 1e3)) + ' Ko');

/** How far: the bytes there, then the archives unpacked. Everything in ms and bytes; `now` is given, for the tests. */
export class Meter {
  private marks: [number, number][] = []; // the last seconds: when, bytes
  private part = 0.6; // how much of the bar the download takes, once its speed is known
  private fixed = false;
  private best = 0;
  private unpacked = 0;
  private from = 0;
  private doing?: Archive;
  bytes = 0;
  private first = -1;
  constructor(readonly plan: Plan, private pace = 9e3) {} // bytes of archive unpacked per ms
  get speed() { const a = this.marks[0], b = this.marks[this.marks.length - 1]; return a && b[0] - a[0] > 900 ? Math.max(0, (b[1] - a[1]) / (b[0] - a[0])) : 0; }
  got(bytes: number, now: number) {
    if (this.first < 0) this.first = bytes;
    this.bytes = Math.min(this.plan.total, bytes);
    this.marks.push([now, bytes]);
    while (this.marks.length > 2 && now - this.marks[1][0] > 8000) this.marks.shift();
  }
  /** The connection was lost: the speed of before says nothing any more. */
  cut() { this.marks = []; }
  opening(name: string, now: number) { (this.doing = this.plan.files.find((f) => f.name === name || name.startsWith(f.name + '@') || name.split(':').pop()!.startsWith(f.name + '@'))), (this.from = now); }
  opened(now: number) {
    const f = this.doing;
    if (!f) return;
    this.unpacked += f.size;
    const ms = now - this.from;
    if (f.size > 5e6 && ms > 300) this.pace = this.pace * 0.4 + (f.size / ms) * 0.6;
    this.doing = undefined;
  }
  get learnt() { return this.pace; }
  look(now: number, stage: Stage): { percent: number | null; left: number | null } {
    const { total } = this.plan, toGet = total - this.bytes, v = this.speed, here = this.doing ? Math.min(this.doing.size * 0.96, (now - this.from) * this.pace) : 0;
    const toOpen = Math.max(0, total - this.unpacked - here), open = toOpen / this.pace;
    const known = toGet <= 0 || v > 0;
    if (!this.fixed && known && total) {
      const get = v > 0 ? (total - Math.max(0, this.first)) / v : 0;
      (this.part = Math.min(0.9, Math.max(0.15, get / (get + total / this.pace)))), (this.fixed = v > 0);
    }
    if (!total) return { percent: null, left: null };
    const at = stage === 'list' ? 0 : this.part * (this.bytes / total) + (1 - this.part) * ((this.unpacked + here) / total);
    this.best = Math.max(this.best, Math.min(0.99, at));
    return { percent: Math.round(this.best * 1000) / 10, left: stage === 'list' || !known ? null : Math.round((toGet > 0 ? toGet / v : 0) + open) };
  }
}

export interface Tools {
  cli(args: string[], heard?: (t: string) => void, begun?: (p: ChildProcess) => void): Promise<Run>;
  stop(p: ChildProcess): void;
  online(): boolean;
  fetch(url: string, o: { headers: Record<string, string>; signal: AbortSignal }): Promise<Response>;
  data: string; // where arduino-cli keeps the boards
  downloads: string;
  tell(v: InstallView): void;
  pace?: number;
  every?: number; // ms between two looks
}
const readJson = (f: string) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
export const indexesIn = (data: string) => { try { return fs.readdirSync(data).filter((f) => /^package_.*index\.json$/.test(f)).map((f) => readJson(path.join(data, f))); } catch { return []; } };
export const planIn = (data: string, id: string, version: string, platform = process.platform as string) => planOf(indexesIn(data), id, version, platform, (p, n, v) => fs.existsSync(path.join(data, 'packages', p, 'tools', n, v)));

const PART = '.partiel', sizeOf = (f: string) => { try { return fs.statSync(f).size; } catch { return 0; } };
/** What is already there, whole or not. */
export const got = (downloads: string, plan: Plan) => plan.files.reduce((n, f) => n + Math.min(f.size, Math.max(sizeOf(path.join(downloads, 'packages', f.file)), sizeOf(path.join(downloads, 'packages', f.file + PART)))), 0);

export class Install {
  private child?: ChildProcess;
  private wake?: () => void;
  private cut?: AbortController;
  stopped = false;
  meter?: Meter;
  constructor(private t: Tools, private id: string, private version: string) {}
  stop() {
    this.stopped = true;
    if (this.child) this.t.stop(this.child);
    this.cut?.abort();
    this.wake?.();
  }
  private there = (plan: Plan) => got(this.t.downloads, plan);
  /** One archive, from where it was left; its fingerprint is checked before it takes its name. */
  private async fetch(f: Archive) {
    const dir = path.join(this.t.downloads, 'packages'), end = path.join(dir, f.file), part = end + PART;
    if (sizeOf(end) === f.size) return;
    fs.mkdirSync(dir, { recursive: true });
    let from = sizeOf(part);
    if (from > f.size) fs.rmSync(part), (from = 0);
    if (from < f.size) {
      const stop = (this.cut = new AbortController());
      let still = setTimeout(() => stop.abort(), 30000);
      const out = await fs.promises.open(part, 'a');
      try {
        const r = await this.t.fetch(f.url, { headers: from ? { Range: `bytes=${from}-` } : {}, signal: stop.signal });
        if (!r.ok) throw Object.assign(new Error(`${f.file} : réponse ${r.status}`), { refused: r.status < 500 && r.status !== 408 && r.status !== 429 });
        if (from && r.status !== 206) await out.truncate(0); // this site cannot go on: from the start
        const reader = r.body!.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          clearTimeout(still), (still = setTimeout(() => stop.abort(), 30000)); // connected, but nothing comes
          await out.write(value);
        }
      } finally {
        clearTimeout(still), (this.cut = undefined);
        await out.close();
      }
    }
    if (sizeOf(part) !== f.size) throw new Error('connection: unexpected EOF');
    const [kind, sum] = f.sum.split(':');
    if (sum) {
      const h = crypto.createHash(kind.toLowerCase().replace('-', ''));
      for await (const b of fs.createReadStream(part)) h.update(b as Buffer);
      if (h.digest('hex') !== sum.toLowerCase()) throw fs.rmSync(part), new Error('checksum');
    }
    fs.renameSync(part, end);
  }
  private pause(ms: number) { return new Promise<void>((ok) => { const c = setTimeout(ok, ms); this.wake = () => (clearTimeout(c), ok()); }); }
  /** The whole of it. `first`: what comes before (the list of boards), tried again too. */
  async run(): Promise<Run & { network?: boolean }> {
    const { t, id } = this, target = `${id}@${this.version}`;
    let plan: Plan | null = null, meter: Meter | undefined, stage: Stage = 'list', tries = 0, most = -1, file: Archive | undefined, why = '';
    const show = (waiting = '') => {
      const now = Date.now(), l = meter?.look(now, stage) ?? { percent: null, left: null };
      const right = stage === 'download' && plan ? `${size(meter!.bytes)} sur ${size(plan.total)}${!waiting && meter!.speed ? ` · ${size(meter!.speed * 1000)}/s` : ''}` : stage === 'unpack' && plan && file ? `${plan.files.indexOf(file) + 1} sur ${plan.files.length}` : '';
      t.tell({ id, stage, percent: l.percent, left: waiting ? null : l.left, right, waiting: !!waiting, say: waiting || (stage === 'list' ? 'Je mets à jour la liste des cartes' : stage === 'download' ? `Je télécharge : ${file?.what ?? 'les fichiers'}` : stage === 'unpack' ? `J’installe : ${file?.what ?? 'les fichiers'}` : 'Je vérifie la carte') });
    };
    for (;;) {
      if (this.stopped) return { ok: false, out: '', err: 'Installation arrêtée.' };
      let r: Run;
      if (!plan) {
        show();
        r = await t.cli(['core', 'update-index'], undefined, (p) => (this.child = p));
        // an address of another family can be wrong: the list that is needed is what counts
        plan = planIn(t.data, id, this.version);
        if (plan) (this.meter = meter = new Meter(plan, t.pace)), (stage = 'download');
        else if (r.ok) plan = { files: [], total: 0 }, (this.meter = meter = new Meter(plan)), (stage = 'download');
      } else r = { ok: true, out: '', err: '' };
      if (plan && !this.stopped) {
        const p = plan, m = meter!;
        const look = () => {
          if (stage === 'download') m.got(this.there(p), Date.now());
          show();
        };
        const timer = setInterval(look, t.every ?? 400);
        look();
        let rest = '';
        const hear = (text: string) => {
          const lines = (rest + text).split(/\r?\n|\r/);
          rest = lines.pop()!;
          for (const l of lines) {
            let x = /^Installing (?:platform )?(\S+?)(?:\.{2,})?$/.exec(l.trim());
            if (x && !/^builtin:/.test(x[1])) (stage = 'unpack'), m.got(p.total, Date.now()), m.opening(x[1], Date.now()), (file = p.files.find((f) => x![1].includes(f.name + '@')) ?? file), show();
            else if ((x = /^(?:Tool |Platform )?(\S+@\S+) installed$/.exec(l.trim())) && !/^builtin:/.test(x[1])) m.opened(Date.now()), (x[1] === target && (stage = 'ready')), show();
          }
        };
        try {
          // a site that refuses this way of asking: arduino-cli does it
          for (const f of p.files) if (!this.stopped) (file = f), await this.fetch(f).catch((e) => { if (!e.refused) throw e; });
          if (!this.stopped) r = await t.cli(['core', 'install', target], hear, (c) => (this.child = c));
        } catch (e) {
          r = { ok: false, out: '', err: /ENOSPC|EACCES|EPERM|EBUSY/.test((e as any).code ?? '') ? (e as Error).message : 'connection: ' + (e as Error).message };
        }
        clearInterval(timer);
      }
      this.child = undefined;
      if (this.stopped) continue;
      if (r.ok && plan) return r;
      why = (r.err || r.out).trim();
      if (!isNetwork(why)) return r;
      // a damaged file would be refused for ever: it is downloaded again
      if (plan && /hash differs|checksum|size differs/i.test(why)) for (const f of plan.files) if (why.includes(f.name) || plan.files.length === 1) fs.rmSync(path.join(t.downloads, 'packages', f.file), { force: true });
      const have = plan ? this.there(plan) : 0;
      tries = have > most ? 1 : tries + 1;
      most = Math.max(most, have);
      if (t.online() && tries > 6) return { ...r, network: true };
      stage = plan ? 'download' : 'list';
      meter?.cut();
      // waits, longer and longer, or until the computer is connected again
      const until = Date.now() + Math.min(30000, 1500 * 2 ** (tries - 1));
      while (!this.stopped && (Date.now() < until || !t.online())) {
        const s = Math.ceil((until - Date.now()) / 1000);
        show(t.online() ? `Connexion coupée : je reprends dans ${Math.max(1, s)} s` : 'Pas d’Internet : je reprends dès qu’il revient');
        await this.pause(500);
      }
    }
  }
}
