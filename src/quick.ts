/* « Téléversement rapide »: the program is compiled in its own folder, which is kept, and as soon as the « Envoyer » page opens.
 * The click then only sends it. Nothing here depends on the IDE: the tests drive it with a false arduino-cli. */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { Port } from './uploadHelp';
import { filesMade, kindOf, making, Times, Track, View, watching } from './progress';

export interface Ran { ok: boolean; out: string; err: string }
export interface QuickTools {
  dir: string; // where the folders of the builds are kept
  run: (args: string[], heard?: (text: string) => void) => Promise<Ran>;
  ports: () => Promise<Port[]>;
  choose: (ports: Port[]) => Promise<Port | undefined>;
  progress?: (v: View) => void;
}
export interface QuickResult { ok: boolean; at: 'ready' | 'build' | 'port' | 'send'; text: string; port?: string; buildMs: number; sendMs: number; again: boolean }
const NAME = 'rapide';
const PORTS_FRESH = 15000;

export class QuickUpload {
  private line: Promise<unknown> = Promise.resolve();
  private wanted = '';
  private seen?: { t: number; list: Promise<Port[]> };
  private track?: Track;
  private sending = false;
  private times: Times;
  constructor(private tools: QuickTools) {
    this.times = new Times(path.join(tools.dir, 'durees.json'));
  }
  private tell = (v: View) => this.tools.progress?.(v);
  private newTrack(fqbn: string, first = false) {
    this.track = new Track(this.times.of(fqbn, first), fqbn.startsWith('esp32'), this.sending, fqbn.startsWith('esp') ? 15000 : 6000);
    this.track.kind = kindOf(fqbn);
    return this.track;
  }

  buildOf(fqbn: string) { return this.folders(fqbn).build; }
  private folders(fqbn: string) {
    const base = path.join(this.tools.dir, fqbn.replace(/[^\w]+/g, '-'));
    return { sketch: path.join(base, NAME), build: path.join(base, 'build'), key: path.join(base, 'fait.txt') };
  }
  private ports(fresh = false) {
    if (fresh || !this.seen || Date.now() - this.seen.t > PORTS_FRESH) this.seen = { t: Date.now(), list: this.tools.ports() };
    return this.seen.list;
  }
  /** Compiles ahead; a program replaced by a newer one before its turn is skipped. */
  prepare(code: string, fqbn: string): Promise<(Ran & { again: boolean }) | null> {
    const key = crypto.createHash('sha1').update(fqbn + '\0' + code).digest('hex');
    this.wanted = key;
    void this.ports();
    // one build at a time: two of them in the same folder would break each other
    const turn = this.line.then(() => (this.wanted === key ? this.build(code, fqbn, key) : null));
    this.line = turn.catch(() => undefined);
    return turn;
  }
  private async build(code: string, fqbn: string, key: string) {
    const f = this.folders(fqbn);
    const done = fs.existsSync(f.key) ? fs.readFileSync(f.key, 'utf8') : '';
    if (done === key && fs.existsSync(f.build)) return { ok: true, out: '', err: '', again: true };
    fs.rmSync(f.key, { force: true });
    fs.mkdirSync(f.sketch, { recursive: true });
    fs.writeFileSync(path.join(f.sketch, NAME + '.ino'), code);
    const first = !fs.existsSync(path.join(f.build, 'core')), track = this.newTrack(fqbn, first), since = Date.now() - 1000;
    const r = await watching(track, this.tell, () => this.tools.run(['compile', '--fqbn', fqbn, '--build-path', f.build, f.sketch]), () => track.made(making(f.build, since)));
    if (r.ok) fs.writeFileSync(f.key, key), this.times.keep(fqbn, { build: track.elapsed, files: filesMade(f.build, since) }, first);
    return { ...r, again: false };
  }
  async send(code: string, fqbn: string, tell: (state: 'build' | 'send', text: string) => void): Promise<QuickResult> {
    const t0 = Date.now();
    tell('build', '');
    this.sending = true;
    this.track?.toSend(); // already compiling: the sending comes after
    const made = await this.prepare(code, fqbn).finally(() => (this.sending = false));
    const buildMs = Date.now() - t0;
    if (!made) return { ok: false, at: 'build', text: '', buildMs, sendMs: 0, again: false };
    const base = { buildMs, again: made.again };
    if (!made.ok) return { ok: false, at: 'build', text: made.out + made.err, sendMs: 0, ...base };
    const pick = async (fresh: boolean) => {
      let list = await this.ports(fresh);
      if (!list.length && !fresh) list = await this.ports(true); // plugged in a moment ago
      const model = fqbn.split(':').slice(0, 3).join(':'), same = list.filter((p) => p.fqbn === model);
      return same.length === 1 ? same[0] : list.length < 2 ? list[0] : this.tools.choose(list);
    };
    let port = await pick(false);
    if (!port) return { ok: false, at: 'port', text: (await this.ports()).length ? 'Aucun port choisi.' : 'Aucune carte trouvée : branche l’Arduino en USB, puis réessaie.', sendMs: 0, ...base };
    const t1 = Date.now();
    const go = (p: Port) => {
      tell('send', p.address);
      const track = made.again || !this.track ? this.newTrack(fqbn) : this.track;
      track.sends = true;
      track.begin('send', !made.again);
      // avrdude only shows its progress when asked for the details
      const say = fqbn.startsWith('arduino:') ? ['--verbose'] : [];
      return watching(track, this.tell, () => this.tools.run(['upload', '-p', p.address, '--fqbn', fqbn, '--input-dir', this.folders(fqbn).build, this.folders(fqbn).sketch, ...say], (x) => track.heard(x))).then((r) => (r.ok && this.times.keep(fqbn, { send: track.elapsed }), r));
    };
    let r = await go(port);
    if (!r.ok) {
      // the board may have changed its port since the list was read
      const now = await this.ports(true);
      if (now.length && !now.some((p) => p.address === port!.address)) {
        port = (await pick(false)) ?? port;
        r = await go(port);
      }
    }
    return { ok: r.ok, at: 'send', text: r.out + r.err, port: port.address, sendMs: Date.now() - t1, ...base };
  }
}
