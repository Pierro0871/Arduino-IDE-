/* Arduino IDE ++: the window, the projects, the C++ editor's tools, the serial monitor and the boards. The blocks come from the extension, unchanged. */
import { isHand } from '../../src/onetext';
import { lineTool, SentLog } from './sent';
import { app, BrowserWindow, dialog, ipcMain, net, Notification, powerSaveBlocker, protocol, screen, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import { spawn, type ChildProcess } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { makeSession, Memento, type Host, type Session } from './vscode';
import { headersOf, installStep, parseCards, symbolsOf, type Sym } from './cards';
import { LIB_OF_HEADER, explainFix, parsePorts, type Port } from '../../src/uploadHelp';
import { Track, Times, watching, filesMade, kindOf, making, Kind, type View } from '../../src/progress';
import { toEnglish } from '../ui/words';
import { makeOnline } from './online';
import { checkup } from './checkup';
import { space } from './space';
import { makeTools } from './tools';
import { Install, got, planIn, size } from './install';
import { Journal, reportText, secretsIn } from './journal';
import { adopt, hashOf, prune } from './fast';
import { Copies } from './backup';
import { Records, type Row as RecRow } from './records';
import { Versions } from './versions';
import { watchPorts } from '../../src/plugged';
import { BoardMemory, choose, dropFresh, findPort, readChip, retryOf, stopTree, usable, withHow, type How as Way } from '../../src/boards';

const URLS = ['https://espressif.github.io/arduino-esp32/package_esp32_index.json', 'https://arduino.esp8266.com/stable/package_esp8266com_index.json'];
const ROOT = path.join(__dirname, '..'); // the app: out/, ui/, ext/
const EXT = path.join(ROOT, 'ext');
// the app was called « Blocs Studio »: its settings and its memory stay where they are. BLOCS_DATA: the tests, apart from the real one
app.setPath('userData', process.env.BLOCS_DATA || path.join(app.getPath('appData'), 'Blocs Studio'));
app.setAppUserModelId('fr.blocs.studio');
if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'blocs', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);

let win: BrowserWindow, store: Memento, session: Session | undefined, folder: string | undefined;
const data = (...p: string[]) => path.join(app.getPath('userData'), ...p);
process.env.BLOCS_CARTES = data('cartes.json');
let journal: Journal | undefined;
const tell = (kind: string, d: unknown = {}) => {
  if (kind === 'toast' && /error|warn/.test((d as any).level)) journal?.add('Message', (d as any).text);
  return win && !win.isDestroyed() && win.webContents.send('tell', kind, d);
};

/* ---------- settings ---------- */
/** What Windows shows itself (notifications, choice of a file). */
const T = (s: string) => (store.get('studio.lang') === 'en' ? toEnglish(s) : s);
const WARN = ['none', 'default', 'more', 'all'];
const DEFAULTS: Record<string, unknown> = { warnings: 'default', verbose: false, verboseSend: false, autoUpdate: true, newSketchAtStart: true, urls: URLS, liveCheck: true, prepare: true, tellEnd: true, ghost: true, formatType: true, formatPaste: true, formatSave: false, tuner: true, liveVals: true, uses: true, minimap: true, lineErrors: true, quickCheck: true, selBar: true, codeDark: 'verre', codeLight: 'verre-clair', codeFont: '', codeLine: 1.55, codeJoined: false, glide: true, braces: true, guides: true, zenDim: true, fontSize: 14, cliPath: '', projects: '' };
const setting = (name: string) => name === 'sketchBoard' ? store.get('studio.board:' + folder) ?? undefined : name === 'boardOptions' ? store.get('studio.options') : (store.get<Record<string, unknown>>('studio.settings') ?? {})[name] ?? DEFAULTS[name];

/* ---------- arduino-cli ---------- */
const exe = process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli';
function cliPath(): string | undefined {
  for (const p of [setting('cliPath') as string, process.env.BLOCS_CLI, path.join(process.resourcesPath, exe)]) if (p && fs.existsSync(p)) return p;
  return undefined; // the extension looks for it elsewhere (Arduino IDE, PATH)
}
/** The settings of the Arduino IDE when it is there (its boards and libraries are shared), and the addresses of the other boards. */
function cliArgs(): string[] {
  const ide = path.join(app.getPath('home'), '.arduinoIDE', 'arduino-cli.yaml');
  const urls = (setting('urls') as string[]).filter((u) => /^https?:\/\/\S+$/.test(u));
  return [...(fs.existsSync(ide) ? ['--config-file', ide] : []), ...(urls.length ? ['--additional-urls', urls.join(',')] : [])];
}
const running = new Set<ChildProcess>(), PLAIN = 'sans les autres adresses';
function start(args: string[], env?: Record<string, string>): ChildProcess {
  const cli = cliPath();
  if (!cli) throw new Error('arduino-cli est introuvable : réinstalle Arduino IDE ++, ou indique son chemin dans les réglages.');
  const p = spawn(cli, args[0] === PLAIN ? args.slice(1) : [...args, ...cliArgs()], { windowsHide: true, ...(env ? { env: { ...process.env, ...env } } : {}) });
  running.add(p);
  p.on('close', () => running.delete(p));
  return p;
}
function cli(args: string[], heard?: (text: string) => void, env?: Record<string, string>, begun?: (p: ChildProcess) => void): Promise<{ ok: boolean; out: string; err: string }> {
  return new Promise((done) => {
    let p: ChildProcess, out = '', err = '';
    try {
      p = start(args, env);
      begun?.(p);
    } catch (e) {
      return done({ ok: false, out, err: (e as Error).message });
    }
    p.stdout!.setEncoding('utf8').on('data', (d: string) => ((out += d), heard?.(d)));
    p.stderr!.setEncoding('utf8').on('data', (d: string) => ((err += d), heard?.(d)));
    p.on('error', (e) => done({ ok: false, out, err: err + e.message }));
    p.on('close', (c) => c && !stopped && !inst?.stopped && journal?.add(`arduino-cli ${args.filter((a) => !/^--(auth|config|additional)|^https?:/.test(a)).slice(0, 5).join(' ')} → ${c}`, (err || out).trim().slice(-1200)));
    // before the answer, arduino-cli may write what it tried to download
    p.on('close', (c) => done({ ok: c === 0, out: args.includes('--json') && /^[^{[]+[{[]/.test(out) ? out.slice(out.search(/^\s*[{[]/m)) : out, err }));
  });
}
const json = (text: string, dflt: any = {}) => {
  try {
    return JSON.parse(text);
  } catch {
    return dflt;
  }
};

/* ---------- ports: a board plugged in is seen at once ---------- */
let ports: Port[] = [], rawPorts: Port[] = [];
const boardMemory = () => new BoardMemory(process.env.BLOCS_CARTES!); // the blocks read the same
/** After a board was recognised: its name shows everywhere. */
function tellPorts(added?: Port) {
  ports = boardMemory().name(rawPorts);
  tell('ports', { ports, added: added && ports.find((p) => p.address === added.address) });
}
let stopPorts: (() => void) | undefined;
const portHears = new Set<(p: Port[], added?: Port) => void>();
function followPorts() {
  stopPorts?.();
  const c = cliPath();
  if (!c) return;
  stopPorts = watchPorts(c, cliArgs(), (list, added) => {
    rawPorts = usable(list);
    added = added && rawPorts.find((p) => p.address === added!.address);
    tellPorts(added);
    portHears.forEach((f) => f(rawPorts, added));
  });
}

/* ---------- projects ---------- */
const base = () => {
  const docs = app.getPath('documents'), old = path.join(docs, 'Blocs Studio'); // the projects made before the new name
  const d = (setting('projects') as string) || (fs.existsSync(old) ? old : path.join(docs, 'Arduino IDE ++'));
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const EMPTY = 'void setup() {\n  // ce qui se fait une seule fois, au démarrage\n\n}\n\nvoid loop() {\n  // ce qui se répète sans arrêt\n\n}\n';
/** A name for a sketch: the rules of Arduino (letters without accents, digits, _ . -). */
const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').replace(/^[^A-Za-z0-9]+/, '').replace(/[_.]+$/, '').slice(0, 60);
function newFolder(name?: string): string {
  const now = new Date(), stem = clean(name ?? '') || `projet_${String(now.getDate()).padStart(2, '0')}_${String(now.getMonth() + 1).padStart(2, '0')}`;
  let dir = path.join(base(), stem);
  for (let k = 2; fs.existsSync(dir); k++) dir = path.join(base(), `${stem}_${k}`);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, path.basename(dir) + '.ino'), EMPTY);
  return dir;
}
/** A new project made of these files; the main one takes the name of the project. */
function newProject(name: string, files: Record<string, string>, main: string): string {
  const dir = newFolder(name);
  for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(dir, n === main ? path.basename(dir) + '.ino' : n), t);
  return dir;
}
const isProject = (d: string) => fs.existsSync(path.join(d, path.basename(d) + '.ino')) || fs.existsSync(path.join(d, 'blocs.json'));
const recents = () => (store.get<{ dir: string; at: number }[]>('studio.recents') ?? []).filter((r) => fs.existsSync(r.dir));
const withBlocks = () => { const f = folder && path.join(folder, 'blocs.json'); return !!f && fs.existsSync(f) && !isHand(fs.readFileSync(f, 'utf8')); };
const state = () => ({ folder, name: folder && path.basename(folder), blocks: withBlocks(), recents: recents().map((r) => ({ ...r, name: path.basename(r.dir) })), files: files() });

/** Opens a project: a new session of the extension, as a new window of the Arduino IDE would do. */
function openFolder(dir: string) {
  stopMonitor();
  tools.stopDebug();
  if (folder && folder !== dir) autoCopy(true);
  copiedAt = 0;
  session?.dispose();
  folder = dir;
  const ino = path.join(dir, path.basename(dir) + '.ino');
  if (!fs.existsSync(ino)) fs.writeFileSync(ino, EMPTY);
  void store.update('studio.recents', [{ dir, at: Date.now() }, ...recents().filter((r) => r.dir !== dir)].slice(0, 12));
  tell('project', state());
  const s = (session = makeSession(host, store, EXT, data('stockage')));
  const m = { exports: {} as any };
  // a fresh copy of the extension: nothing is left of the project before
  new Function('require', 'module', 'exports', '__dirname', '__filename', extension)((id: string) => (id === 'vscode' ? s.api : require(id)), m, m.exports, path.join(EXT, 'dist'), path.join(EXT, 'dist', 'extension.js'));
  m.exports.activate(s.context);
}
let extension = '';
/** A file given by Windows (double-click) or dropped on the window: a sketch, a project folder, or a project file. */
function openPath(p: string): boolean {
  try {
    if (fs.statSync(p).isDirectory()) return isProject(p) ? (openFolder(p), true) : (tell('toast', { level: 'warn', text: 'Ce dossier n’est pas un projet : il n’a pas de programme .ino à son nom.' }), false);
    const dir = path.dirname(p), name = path.basename(p);
    if (/\.ino$/i.test(name)) {
      if (name.slice(0, -4) === path.basename(dir)) return openFolder(dir), true;
      const made = newFolder(name.slice(0, -4)); // a program alone: Arduino wants it in a folder of its name
      fs.copyFileSync(p, path.join(made, path.basename(made) + '.ino'));
      return openFolder(made), true;
    }
    if (/\.zip$/i.test(name)) {
      // a project, or else a library; a damaged file goes the second way, which says what is wrong
      let project = false;
      try { project = online.openZip(p); } catch { /* not readable as a project */ }
      return project || (tell('zip', { file: p }), true);
    }
    if (!/\.(blocs|json)$/i.test(name)) return false;
    if (name === path.basename(dir) + '.blocs' && fs.existsSync(path.join(dir, 'blocs.json'))) return openFolder(dir), true;
    if (name === 'blocs.json') return openFolder(dir), true;
    const text = fs.readFileSync(p, 'utf8'), project = JSON.parse(text);
    if (project?.studio) return void tools.openPack(project, name.replace(/(-complet)?\.(blocs|json)/gi, '')).then((ok) => ok || tell('toast', { level: 'error', text: `${name} est abîmé : il ne contient pas de programme.` })), true;
    if (project?.version !== 1 || typeof project.workspace !== 'object' || typeof project.circuit !== 'object') throw new Error('ce n’est pas un projet Blocs');
    const made = newFolder(name.replace(/\.(blocs|json)/gi, ''));
    fs.writeFileSync(path.join(made, 'blocs.json'), text);
    openFolder(made);
    tell('toast', { level: 'info', text: `Projet copié dans ${made}. Tes changements s’enregistrent dans cette copie.` });
    return true;
  } catch (e) {
    tell('toast', { level: 'error', text: `Impossible d’ouvrir ${path.basename(p)} : ${(e as Error).message}` });
    return false;
  }
}
const given = (argv: string[]) => argv.slice(1).find((a) => /\.(blocs|ino|json)$/i.test(a) && fs.existsSync(a));

/* ---------- files of the project ---------- */
const CODE = /\.(ino|h|hpp|c|cpp|S|txt|md|csv|yaml|json)$/i;
const files = () => (folder ? fs.readdirSync(folder).filter((f) => CODE.test(f) && f !== 'blocs.json' && f !== 'ecran.json' && fs.statSync(path.join(folder!, f)).isFile()).sort((a, b) => Number(b === main()) - Number(a === main()) || a.localeCompare(b)) : []);
const main = () => path.basename(folder!) + '.ino';
/** Only a file directly in the project. */
function inside(name: unknown): string {
  const n = String(name);
  if (!folder || !CODE.test(n) || n !== path.basename(n) || /[\\/:*?"<>|]/.test(n) || n.startsWith('.')) throw new Error('Nom de fichier refusé : des lettres et des chiffres, puis .ino, .h ou .cpp.');
  return path.join(folder, n);
}

/* ---------- compiling and sending the C++ ---------- */
/** What the person can stop: the compiling or the sending asked for (not what is made ahead). */
let child: ChildProcess | undefined, stopped = false;
const begun = (p: ChildProcess) => { (child = p), p.on('close', () => child === p && (child = undefined)); if (stopped) stopTree(p); };
interface Going { step?: string; left?: number | null; retry?: object; port?: string; percent?: number | null; done?: boolean; ok?: boolean; sent?: boolean; stopped?: boolean; nth?: number; of?: number }
/** The icon of the task bar fills up; when the person is elsewhere, Windows says that it is over. */
function onIcon(d: Going) {
  if (!win || win.isDestroyed()) return;
  if (!d.done) return win.setProgressBar(d.percent == null ? 2 : Math.max(0.02, d.percent / 100));
  const away = !BrowserWindow.getFocusedWindow();
  if (d.ok || d.stopped || !away) win.setProgressBar(-1);
  else win.setProgressBar(1, { mode: 'error' }), win.once('focus', () => win.setProgressBar(-1));
  if (!away || !d.sent || d.stopped || !setting('tellEnd') || (d.of ?? 1) > (d.nth ?? 1)) return;
  win.flashFrame(true);
  win.once('focus', () => win.flashFrame(false));
  told(d.ok ? 'Programme envoyé' : 'L’envoi a échoué', d.ok ? `« ${path.basename(folder ?? '')} » est sur la carte.` : 'Ouvre Arduino IDE ++ pour voir quoi faire.');
}
function told(title: string, body: string) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: T(title), body: T(body) });
  n.on('click', () => (win.isMinimized() && win.restore(), win.focus()));
  n.show();
}
const work = (d: Going & object) => (tell('work', d), onIcon(d));
const compiled = () => data('compile');
const buildDir = (fqbn: string, debug = false) => path.join(compiled(), crypto.createHash('sha1').update(folder + fqbn + (debug ? 'debug' : '')).digest('hex').slice(0, 12));
const okFqbn = (s: unknown): s is string => typeof s === 'string' && /^[\w.-]+:[\w.-]+:[\w.-]+(:[\w.=,-]+)?$/.test(s);
let line: Promise<unknown> = Promise.resolve();
/** One build at a time: two in the same folder would break each other. */
const inLine = <T>(f: () => Promise<T>): Promise<T> => {
  const r = line.then(f, f);
  line = r.catch(() => undefined);
  return r;
};
let wanted = 0;
/** What is already compiled: the same text is not compiled twice. */
const known = new Map<string, { hash: string; result: any }>();
let ahead: { hash: string; p?: ChildProcess } | undefined;
interface How { quiet?: boolean; sends?: boolean; debug?: boolean; fresh?: boolean }
/** The compiler only tells the warnings of what it compiles again: with another level, the program is compiled again (not the core nor the libraries). */
function sameWarnings(b: string) {
  const at = path.join(b, 'avertissements.txt'), now = String(setting('warnings')), was = fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : 'default', dir = path.join(b, 'sketch');
  if (was === now) return;
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.o')) fs.unlinkSync(path.join(dir, f));
  fs.mkdirSync(b, { recursive: true }), fs.writeFileSync(at, now);
}
async function verify(fqbn: string, { quiet = false, sends = false, debug = false, fresh = false }: How = {}) {
  if (!folder || !okFqbn(fqbn)) return { ok: false, text: 'Choisis d’abord une carte.', diags: [] };
  const mine = ++wanted, dir = folder, b = buildDir(fqbn, debug), hash = b + hashOf(dir) + setting('warnings') + setting('verbose');
  // a compilation ahead of an older text is of no use any more
  if (ahead && ahead.hash !== hash) ahead.p?.kill();
  if (!quiet) work({ step: 'build', percent: null, left: null });
  return inLine(async () => {
    if (!quiet && stopped) return work({ done: true, ok: false, stopped: true }), { ok: false, stopped: true, text: '', diags: [] };
    if (quiet && mine !== wanted) return null; // a newer text is waiting
    const old = known.get(b), key = (debug ? 'debug ' : 'code ') + fqbn;
    going = undefined;
    if (old?.hash === hash && !fresh && fs.existsSync(path.join(b, path.basename(dir) + '.ino.elf'))) return quiet || sends || work({ done: true, ok: true }), { ...old.result, again: true };
    known.delete(b);
    if (!fs.existsSync(b)) prune(compiled(), 24), adopt(compiled(), b, dir, fqbn, debug); // the libraries compiled for another project serve again
    sameWarnings(b);
    const first = !fs.existsSync(path.join(b, 'core')), since = Date.now() - 1000;
    const track = new Track(times.of(key, first), fqbn.startsWith('esp32'), sends), show = (v: View) => !quiet && work(v);
    track.kind = kindOf(fqbn);
    if (sends) going = track;
    const me = (quiet ? (ahead = { hash }) : undefined) as typeof ahead;
    // ahead: slowly, the computer stays free
    const spare = quiet && !fqbn.startsWith('arduino:avr') ? ['--jobs', String(Math.max(1, os.cpus().length - 1))] : [];
    const r = await watching(track, show, () => cli(['compile', '--fqbn', fqbn, '--build-path', b, '--warnings', WARN.includes(setting('warnings') as string) ? (setting('warnings') as string) : 'default', '--json', ...(setting('verbose') ? ['--verbose'] : []), ...(debug ? ['--optimize-for-debug'] : []), ...spare, dir], undefined, undefined, (p) => {
      if (!me) return quiet ? undefined : begun(p);
      me.p = p;
      try { os.setPriority(p.pid!, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed: at the usual speed */ }
    }), () => track.made(making(b, since)));
    if (ahead === me) ahead = undefined;
    if (!quiet && stopped) return dropFresh(b, Date.now() - 6000), work({ done: true, ok: false, stopped: true }), { ok: false, stopped: true, text: '', diags: [] };
    if (quiet && mine !== wanted && !r.ok) return null; // stopped by a newer text
    const j = json(r.out);
    if (r.ok && !quiet) times.keep(key, { build: track.elapsed, files: filesMade(b, since) }, first);
    if (!quiet && !(sends && r.ok)) work({ done: true, ok: r.ok }); // else the sending follows
    const diags = (j.builder_result?.diagnostics ?? []).map((d: any) => ({ severity: d.severity, message: String(d.message).split('\n')[0], file: path.basename(d.file ?? ''), here: path.dirname(d.file ?? '') === dir, line: d.line ?? 1, column: d.column ?? 1 }));
    const sizes = (j.builder_result?.executable_sections_size ?? []).map((s: any) => ({ name: s.name, size: s.size, max: s.max_size }));
    const libs = (j.builder_result?.used_libraries ?? []).filter((l: any) => l.location === 'user').map((l: any) => ({ name: l.name, version: l.version, dir: l.install_dir }));
    const raw = [j.compiler_err, j.error, r.ok ? '' : r.err].filter(Boolean).join('\n');
    const result = { ok: r.ok, text: (j.compiler_out ?? '') + raw, why: r.ok ? '' : explainFix(raw)?.text ?? '', diags, sizes, libs, header: r.ok ? undefined : /([\w.+/-]+\.h(?:pp)?): No such file/i.exec(raw + diags.map((d: any) => d.message).join('\n'))?.[1] };
    if (r.ok) known.set(b, { hash, result });
    return result;
  });
}
const times = { get t() { return new Times(data('durees.json')); }, of(k: string, f: boolean) { return this.t.of(k, f); }, keep(k: string, p: object, f?: boolean) { this.t.keep(k, p, f); } };
/** The compilation just made for a sending: the same bar goes on. */
let going: Track | undefined;
/** A sending, with its percentage. */
async function tracked(fqbn: string, job: (heard: (t: string) => void, begun: (p: ChildProcess) => void) => Promise<{ ok: boolean; out: string; err: string }>, o: { port?: string; nth?: number; of?: number; kind?: Kind; file?: boolean; programmer?: boolean } = {}) {
  const { kind, file, programmer, ...where } = o, key = (kind === 'wifi' ? 'wifi ' : 'code ') + fqbn, made = file ? undefined : going;
  going = undefined;
  const track = made ?? new Track(times.of(key, false), fqbn.startsWith('esp32') && kind !== 'wifi', true, fqbn.startsWith('esp') ? 15000 : 6000);
  (track.kind = kind ?? kindOf(fqbn)), (track.only = !!file);
  track.begin('send', !!made);
  const r = await inLine(() => watching(track, (x) => work({ ...x, ...where }), () => job((x) => track.heard(x), begun)));
  const halt = stopped && !r.ok;
  work({ done: true, ok: r.ok, sent: true, ...(halt ? { stopped: true } : r.ok || file || programmer || kind === 'wifi' ? {} : { retry: retryOf(r.out + r.err, fqbn) }), ...where });
  if (r.ok) times.keep(key, { send: track.elapsed });
  return r;
}
/** The text of every file of the project, as it is on the disk. */
const texts = () => Object.fromEntries(files().map((f) => [f, fs.readFileSync(path.join(folder!, f), 'utf8').replace(/\r\n/g, '\n')]));
const records = new Records(data('mesures'));
/** While measures are kept, the computer does not go to sleep (its screen may). */
let awake = -1;
const sentLog = () => new SentLog(data('envois'));
const versions = () => new Versions(data('versions'));
/** What the board has now: the window shows what changed since. */
function keepSent(project: string, fqbn: string, t: Record<string, string>, elf?: string) {
  try { sentLog().keep(project, fqbn, t, elf); } catch { return; /* full disk… */ }
  if (project === folder) tell('sent');
}
/** The same program to one board or to several, one after the other. */
async function sendCode(fqbn: string, to: string[], how?: Way) {
  const t = texts(), dir = folder!;
  const v = await verify(fqbn, { sends: true });
  if (!v || !v.ok) return v;
  const again = freePort(), sent: { port: string; ok: boolean; why: string }[] = [];
  let text = setting('verbose') ? v.text + '\n' : '';
  for (const port of to) {
    if (stopped) break;
    const p = rawPorts.find((x) => x.address === port), was = p && boardMemory().of(p), way = how ?? (was && fqbn.startsWith(was.fqbn) ? was.how : undefined), full = withHow(fqbn, way);
    if (to.length > 1) tell('progress', { id: 'envois', title: `Envoi ${sent.length + 1} sur ${to.length} : ${port}` });
    const r = await tracked(fqbn, (h, b) => cli(['upload', '-p', port, '--fqbn', full, '--input-dir', buildDir(fqbn), ...(fqbn.startsWith('arduino:') || setting('verboseSend') ? ['--verbose'] : []), folder!], h, undefined, b), { port, nth: sent.length + 1, of: to.length });
    text += r.out + r.err;
    if (p && r.ok) boardMemory().learn(p, fqbn, { how: way }), tellPorts();
    else if (p && !stopped && !boardMemory().name([p])[0].sure) boardMemory().forget(p), tellPorts();
    sent.push({ port, ok: r.ok, why: r.ok ? '' : explainFix(r.out + r.err)?.text ?? '' });
  }
  if (to.length > 1) tell('progress', { id: 'envois', done: true });
  again();
  if (stopped) return { ...v, ok: false, stopped: true, text };
  const bad = sent.filter((x) => !x.ok);
  if (bad.length < sent.length) keepSent(dir, fqbn, t, path.join(buildDir(fqbn), path.basename(dir) + '.ino.elf'));
  return { ...v, ok: !bad.length, sent: !bad.length, text, boards: to.length > 1 ? sent : undefined, why: bad.map((x) => (to.length > 1 ? x.port + ' : ' : '') + x.why).join(' ').trim() };
}

/* ---------- serial monitor ---------- */
interface Listen { p: ChildProcess; baud: number }
const monitors = new Map<string, Listen>();
function stopMonitor(port?: string) {
  for (const [k, m] of [...monitors]) if (!port || k === port) monitors.delete(k), m.p.stdin?.end(), m.p.kill();
}
function startMonitor(port: string, baud: number) {
  stopMonitor(port);
  try {
    const p = start(['monitor', '-p', port, '--config', 'baudrate=' + baud, '--quiet']), on = () => monitors.get(port)?.p === p;
    monitors.set(port, { p, baud });
    let err = '';
    p.stdin!.on('error', () => {});
    p.stdout!.setEncoding('utf8').on('data', (text: string) => on() && tell('serial', { port, text }));
    p.stderr!.on('data', (d: Buffer) => (err += d));
    p.on('error', (e) => on() && (monitors.delete(port), tell('serial', { port, state: 'off', error: e.message })));
    p.on('close', () => {
      if (!on()) return;
      monitors.delete(port);
      tell('serial', { port, state: 'off', error: explainFix(err)?.text ?? err.trim().split('\n')[0] });
    });
    tell('serial', { port, state: 'on', baud });
  } catch (e) {
    tell('serial', { port, state: 'off', error: (e as Error).message });
  }
}
/** The ports are needed for something else. Gives back what listens again after. */
function freePort(): () => void {
  const was = [...monitors].map(([port, m]) => [port, m.baud] as const);
  stopMonitor();
  for (const [port] of was) tell('serial', { port, state: 'pause' });
  return () => was.length && setTimeout(() => was.forEach(([p, b]) => !monitors.has(p) && startMonitor(p, b)), 1200);
}

/* ---------- the other tools ---------- */
const tools = makeTools({
  trash: (p) => shell.trashItem(p),
  cli, tell, get: (n) => store.get('studio.' + n), put: (n, v) => void store.update('studio.' + n, v), setting, folder: () => folder, files: () => files(), verify, buildDir, tracked, freePort, newProject, open: openFolder,
  save: async (name, ext, label) => (await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: T(label), extensions: [ext] }] })).filePath || undefined,
  pick: async (label, extensions) => (await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: T(label), extensions }] })).filePaths[0],
  resource: (n) => path.join(app.isPackaged ? process.resourcesPath : ROOT, n),
  home: app.getPath('home'), documents: app.getPath('documents'),
  texts: () => texts(), sent: keepSent,
  libsChanged: () => ((libDirs = undefined), symsOf.clear(), known.clear()),
});

const online = makeOnline({
  dir: data('outils'), downloads: process.env.BLOCS_DOWNLOADS ?? app.getPath('downloads'), home: app.getPath('home'), fetch: (u) => net.fetch(u), tell, freePort, folder: () => folder, texts: () => texts(), newProject, open: openFolder,
  show: (f) => shell.showItemInFolder(f), pick: async (label, extensions) => (await dialog.showOpenDialog(win, { defaultPath: app.getPath('downloads'), properties: ['openFile'], filters: [{ name: T(label), extensions }] })).filePaths[0],
});

/* ---------- dated copies in another folder ---------- */
interface CopySet { dir: string; on: boolean }
const copySet = () => store.get<CopySet>('studio.copies') ?? { dir: '', on: false };
let copiedAt = 0, copySaid = '';
/** Every ten minutes at most, when something changed; also when the project is left. */
function autoCopy(leaving = false) {
  const c = copySet();
  if (!c.on || !folder || (!leaving && Date.now() - copiedAt < 600e3)) return;
  try {
    if (!new Copies(c.dir).there) return void (copySaid || ((copySaid = 'absent'), tell('toast', { level: 'warn', text: 'Copie de sûreté : le dossier choisi n’est pas là. Si c’est une clé, branche-la.' })));
    if (new Copies(c.dir).make(folder)) copiedAt = Date.now();
    copySaid = '';
  } catch (e) {
    if (copySaid !== (e as Error).message) tell('toast', { level: 'warn', text: 'Copie de sûreté : ' + (copySaid = (e as Error).message) });
  }
}
const copyCalls = {
  copies: (name?: string) => {
    const s = copySet(), c = new Copies(s.dir), mine = folder ? c.place(folder) : undefined, now = name ?? mine;
    return { ...s, there: c.there, mine, name: now, projects: c.projects().map((p) => p.name), list: c.list(now) };
  },
  copySet: (s: CopySet) => (store.update('studio.copies', { dir: String(s.dir), on: !!s.on }), (copySaid = ''), (copiedAt = 0)),
  copyNow: () => (folder ? new Copies(copySet().dir).make(folder, true) ?? null : null),
  /** Back to a date: the project as it is now is copied first. */
  copyBack: async (name: string, id: string) => {
    if (!folder) return;
    const c = new Copies(copySet().dir), here = folder;
    c.make(here, true);
    for (const f of c.put(name, id, here, true)) await shell.trashItem(path.join(here, f)).catch(() => {});
    if (folder !== here) return;
    c.put(name, id, here); // then nothing may write between the files and the opening
    openFolder(here);
  },
  copyOpen: (name: string, id: string) => {
    const to = newFolder(`${name.replace(/ \(\d+\)$/, '')}_${id.slice(8, 10)}_${id.slice(5, 7)}`);
    new Copies(copySet().dir).put(name, id, to);
    openFolder(to);
  },
};

/* ---------- a page made into a PDF ---------- */
async function pdf(name: string, html: string) {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(folder ?? base(), path.basename(String(name))), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (!r.filePath) return;
  const w = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } }), page = data('fiche.html');
  tell('progress', { id: 'pdf', title: 'Création de la fiche…' });
  try {
    fs.writeFileSync(page, String(html));
    await w.loadFile(page);
    fs.writeFileSync(r.filePath, await w.webContents.printToPDF({
      pageSize: 'A4', printBackground: true, displayHeaderFooter: true, margins: { top: 0.5, bottom: 0.6, left: 0.5, right: 0.5 }, headerTemplate: '<i></i>',
      footerTemplate: '<div style="width:100%;font:8px sans-serif;color:#777;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    }));
    const file = r.filePath;
    if ((await ask('message', { level: 'info', text: `Fiche enregistrée : ${path.basename(file)}`, buttons: ['Ouvrir'] })) === 'Ouvrir') void shell.openPath(file);
  } catch (e) {
    tell('toast', { level: 'error', text: `La fiche n’a pas pu être enregistrée : ${(e as Error).message}` });
  } finally {
    tell('progress', { id: 'pdf', done: true });
    w.destroy();
    fs.rmSync(page, { force: true });
  }
}

/* ---------- updates of the app ---------- */
let updating = false;
async function update(quiet: boolean) {
  if (!app.isPackaged) return quiet ? undefined : tell('toast', { level: 'info', text: 'Version de développement : pas de mise à jour.' });
  if (updating) return;
  updating = true;
  try {
    autoUpdater.autoDownload = false;
    const r = await autoUpdater.checkForUpdates(), v = r?.updateInfo.version;
    if (!v || !r?.isUpdateAvailable) return quiet ? undefined : void tell('toast', { level: 'info', text: `Tu as déjà la dernière version (${app.getVersion()}).` });
    if ((await ask('message', { level: 'info', text: `La version ${v} de Arduino IDE ++ est disponible (tu as ${app.getVersion()}).`, buttons: ['Installer'] })) !== 'Installer') return;
    const show = (p: { percent: number }) => tell('progress', { id: 'maj', title: `Téléchargement de la version ${v}… ${Math.round(p.percent)} %` });
    autoUpdater.on('download-progress', show);
    show({ percent: 0 });
    await autoUpdater.downloadUpdate().finally(() => (autoUpdater.off('download-progress', show), tell('progress', { id: 'maj', done: true })));
    store.flush();
    autoUpdater.quitAndInstall(true, true);
  } catch (e) {
    if (!quiet) tell('toast', { level: 'error', text: `Mise à jour impossible : ${(e as Error).message.split('\n')[0]}` });
  } finally {
    updating = false;
  }
}

/* ---------- what the extension may ask ---------- */
const asks = new Map<number, (v: any) => void>();
let askNo = 0;
const ask = (kind: string, d: object) => new Promise<any>((ok) => (asks.set(++askNo, ok), tell('ask', { id: askNo, kind, ...d })));
const views = new Map<string, string>();
const host: Host = {
  win: () => win, ask, setting, cliPath, version: app.getVersion(), folder: () => folder,
  tell: (kind, d: any) => {
    // the page of the panel: ours, with the small door to talk to the window
    if (kind === 'view') {
      const nonce = /nonce="([^"]+)"/.exec(d.html)?.[1] ?? '';
      views.set(d.view, d.html.replace(/<html/, '<html data-studio="1"').replace(/<\/head>/, `<script nonce="${nonce}">window.acquireVsCodeApi=()=>({postMessage:(m)=>parent.postMessage({blocs:1,m},'*')})</script></head>`));
      return void tell('view', { view: d.view });
    }
    tell(kind, d);
  },
  commands: new Map<string, (...a: any[]) => unknown>([
    ['arduino-new-sketch', () => openFolder(newFolder())],
    ['arduino-boards-manager:toggle', () => tell('go', { page: 'cartes' })],
    ['workbench.action.openSettings', () => tell('go', { page: 'reglages' })],
    ['blocsStudio.report', () => tell('report')],
    ['blocsStudio.update', () => update(false)],
    ['blocsStudio.pdf', (name: string, html: string) => void pdf(name, html)],
    ['blocsStudio.freePort', () => freePort()],
    ['blocsStudio.installLib', (name: string) => tools.installLib(name)],
    ['blocsStudio.saved', (project: unknown) => folder && fs.writeFileSync(path.join(folder, path.basename(folder) + '.blocs'), JSON.stringify(project))],
    // sent by the blocks
    ['blocsStudio.sent', (code: string, fqbn: string, build: string) => { if (!folder) return; let elf: string | undefined; try { elf = fs.readdirSync(build).find((f) => f.endsWith('.ino.elf')); } catch { /* compiled elsewhere */ } keepSent(folder, fqbn, { ...texts(), [main()]: String(code).replace(/\r\n/g, '\n') }, elf && path.join(build, elf)); }],
    ['blocsStudio.ports', (f: (p: Port[], added?: Port) => void) => (portHears.add(f), f(rawPorts), () => portHears.delete(f))],
    ['blocsStudio.portsAgain', () => tellPorts()], ['blocsStudio.sending', (d: Going) => onIcon(d)],
  ]),
};

/* ---------- what the window may ask ---------- */
let libDirs: string[] | undefined;
async function dirsOfLibs(): Promise<string[]> {
  if (libDirs) return libDirs;
  const l = json((await cli(['lib', 'list', '--all', '--json'])).out).installed_libraries ?? [];
  return (libDirs = [...new Set<string>(l.map((x: any) => x.library?.source_dir ?? x.library?.install_dir).filter(Boolean))]);
}
const symsOf = new Map<string, Sym[]>();
let installing = false, inst: Install | undefined;
let places: { data: string; downloads: string } | undefined;
/** Where arduino-cli keeps the boards, and what it downloads. */
async function cliPlaces() {
  const one = async (k: string) => (await cli(['config', 'get', k])).out.trim().split('\n').pop()!.trim().replace(/^"|"$/g, '');
  if (places) return places;
  const data = await one('directories.data'), downloads = await one('directories.downloads');
  return (places = { data, downloads: downloads || path.join(data, 'staging') });
}
const freeAt = (dir: string) => { for (let d = dir; ; d = path.dirname(d)) try { const s = fs.statfsSync(d); return s.bavail * s.bsize; } catch { if (d === path.dirname(d)) return Infinity; } };
const calls: Record<string, (...a: any[]) => unknown> = {
  ...tools.calls, ...copyCalls, ...online.calls,
  start: async () => {
    // never used on this computer: the window may take its language
    const firstTime = store.get('studio.lang') === undefined && !recents().length && !folder;
    if (cliPath()) await tools.seed().catch(() => false);
    if (!folder) {
      const file = given(process.argv), last = recents()[0]?.dir;
      // a file opened from Windows is wanted at once: no home page before it
      if (file) void store.update('blocsArduino.newSketch', { run: process.ppid, at: Date.now() });
      if (!(file && openPath(file))) openFolder(last ?? newFolder());
    }
    followPorts();
    return { ...state(), version: app.getVersion(), settings: Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, setting(k)])), ports, noCli: !cliPath(), platform: process.platform, firstTime };
  },
  toExtension: (view: string, m: unknown) => session?.heard(view, m),
  viewClosed: (view: string) => session?.closed(view),
  answer: (id: number, v: unknown) => (asks.get(id)?.(v), asks.delete(id)),
  command: (id: string) => (/^blocsArduino\.\w+$/.test(id) ? session?.api.commands.executeCommand(id) : undefined),
  newProject: (name?: string) => openFolder(newFolder(name)),
  openProject: async () => {
    const r = await dialog.showOpenDialog(win, { defaultPath: base(), properties: ['openFile'], filters: [{ name: T('Projet ou programme'), extensions: ['blocs', 'ino', 'json', 'zip'] }] });
    if (r.filePaths[0]) openPath(r.filePaths[0]);
  },
  openPath: (p: string) => openPath(String(p)),
  showFolder: () => folder && shell.openPath(folder),
  duplicate: async (name: string) => {
    if (!folder) return;
    const from = folder, to = newFolder(name || path.basename(from) + '_copie');
    for (const f of fs.readdirSync(from)) if (fs.statSync(path.join(from, f)).isFile() && !/\.blocs$/.test(f)) fs.copyFileSync(path.join(from, f), path.join(to, f === path.basename(from) + '.ino' ? path.basename(to) + '.ino' : f));
    if (fs.existsSync(path.join(from, 'data'))) fs.cpSync(path.join(from, 'data'), path.join(to, 'data'), { recursive: true });
    openFolder(to);
  },
  /** The drawing of the screen, for the next time. */
  drawing: () => (folder && fs.existsSync(path.join(folder, 'ecran.json')) ? fs.readFileSync(path.join(folder, 'ecran.json'), 'utf8') : ''),
  files, read: (n: string) => fs.readFileSync(inside(n), 'utf8'),
  write: (n: string, text: string) => {
    const p = inside(n);
    let was: string | undefined;
    try { was = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); } catch { /* a new file */ }
    fs.writeFileSync(p, String(text));
    if (/\.(ino|h|hpp|c|cpp)$/i.test(n)) try { versions().keep(folder!, n, was, String(text)); } catch { /* full disk: the program itself is written */ }
  },
  fullScreen: (on: boolean) => void win.setFullScreen(!!on),
  pastList: (n: string) => versions().list(folder!, n),
  pastRead: (n: string, at: number) => versions().read(folder!, n, Number(at)),
  create: (n: string) => {
    const p = inside(n);
    if (fs.existsSync(p)) throw new Error('Ce fichier existe déjà.');
    fs.writeFileSync(p, /\.h(pp)?$/i.test(n) ? '#pragma once\n\n' : '');
    return files();
  },
  rename: (a: string, b: string) => {
    if (a === main()) throw new Error('Le programme principal garde le nom du projet.');
    if (fs.existsSync(inside(b))) throw new Error('Ce nom est déjà pris.');
    fs.renameSync(inside(a), inside(b));
    return files();
  },
  remove: async (n: string) => {
    if (n === main()) throw new Error('Le programme principal ne peut pas être supprimé.');
    await shell.trashItem(inside(n)); // the bin of the computer: it can be taken back
    return files();
  },
  sentList: () => (folder ? sentLog().list(folder) : []),
  crash: async (text: string) => {
    if (!folder) return null;
    const home = await tools.dataDir();
    return sentLog().crash(folder, String(text).slice(0, 60000), (f, elf) => lineTool(home, f, elf));
  },
  verify: (fqbn: string, quiet = false) => verify(fqbn, { quiet, fresh: !quiet }), send: (fqbn: string, to: string | string[], how?: string) => (okFqbn(fqbn) ? sendCode(fqbn, [to].flat().map(String).slice(0, 20), how === 'slow' || how === 'old' ? how : undefined) : null),
  stopWork: () => { (stopped = true), child && stopTree(child); },
  /** Which port has this board: from what is known, else by asking the boards. Several: the window asks the person. */
  whichPort: async (fqbn: string) => {
    if (!okFqbn(fqbn)) return { ask: [] };
    let left: Port[] = [];
    const list = boardMemory().name(rawPorts), exe = choose(list, fqbn).port || !fqbn.startsWith('esp') ? '' : await tools.esptool().catch(() => '');
    const port = await findPort(list, fqbn, { memory: boardMemory(), ask: async (l) => void (left = l), chip: exe ? async (p) => { const back = freePort(); return readChip(exe, p.address).finally(back); } : undefined });
    if (exe) tellPorts();
    return { port: port?.address, ask: left };
  },
  boards: async () => (json((await cli(['board', 'listall', '--json'])).out).boards ?? []).map((b: any) => ({ name: b.name, fqbn: b.fqbn, of: b.platform?.release?.name ?? '' })),
  monitor: (port: string, baud: number) => startMonitor(String(port), Number(baud) || 9600), monitorStop: (port: string) => (stopMonitor(String(port)), tell('serial', { port, state: 'off' })),
  monitorSend: (port: string, text: string) => monitors.get(port)?.p.stdin?.write(String(text)),
  /** Another project, only read: its programs. */
  peek: async (dir?: string) => {
    const d = dir ? recents().find((r) => r.dir === dir)?.dir : (await dialog.showOpenDialog(win, { defaultPath: base(), properties: ['openDirectory'] })).filePaths[0];
    if (!d) return null;
    if (folder && path.resolve(d) === path.resolve(folder)) throw new Error('C’est le projet ouvert : choisis-en un autre.');
    const l = fs.readdirSync(d).filter((f) => /\.(ino|h|hpp|c|cpp)$/i.test(f) && fs.statSync(path.join(d, f)).size < 2e6);
    if (!l.some((f) => /\.ino$/i.test(f))) throw new Error('Ce dossier n’a pas de programme .ino.');
    const main_ = path.basename(d) + '.ino', name = l.includes(main_) ? path.basename(d) : l.find((f) => /\.ino$/i.test(f))!.slice(0, -4);
    return { dir: d, name, files: Object.fromEntries(l.map((f) => [f, fs.readFileSync(path.join(d, f), 'utf8').replace(/\r\n/g, '\n')])) };
  },
  space: async (fqbn: string) => {
    stopped = false;
    const v = await verify(fqbn, { quiet: false });
    if (!v?.ok) return { ok: false, why: v?.why || 'Le programme a une erreur : corrige-la d’abord (page Code).' };
    const elf = path.join(buildDir(fqbn), main() + '.elf'), s = fs.existsSync(elf) ? await space(await tools.dataDir(), elf, files(), main(), v.sizes ?? []) : null;
    return s ? { ok: true, ...s } : { ok: false };
  },
  /** The check-up of the board: what listens to the ports waits. */
  checkup: async (fqbn: string, port: string) => {
    if (!okFqbn(fqbn) || !rawPorts.some((p) => p.address === port) && port !== '') throw new Error('Branche d’abord la carte en USB.');
    stopped = false;
    const back = freePort(), both = (r: { ok: boolean; out: string; err: string }) => ({ ok: r.ok, text: r.out + r.err });
    try {
      return await inLine(() => checkup({
        dir: data('bilan'), port: (a) => rawPorts.find((p) => p.address === a), chip: (a, usb) => tools.calls.readBoard(a, usb),
        compile: async (s, b) => both(await cli(['compile', '--fqbn', fqbn, '--build-path', b, s], undefined, undefined, begun)),
        upload: async (s, b) => { const p = rawPorts.find((x) => x.address === port), was = p && boardMemory().of(p); return both(await cli(['upload', '-p', port, '--fqbn', withHow(fqbn, was && fqbn.startsWith(was.fqbn) ? was.how : undefined), '--input-dir', b, s], undefined, undefined, begun)); },
        listen: (baud) => start(['monitor', '-p', port, '--config', 'baudrate=' + baud, '--quiet']), halted: () => stopped, say: (s) => tell('checkup', s),
      }, fqbn, port));
    } finally { back(); }
  },
  /** A measure went past its limit: Windows says it when the person is in another window. */
  notify: (title: string, text: string) => { if (!BrowserWindow.getFocusedWindow()) told(String(title).slice(0, 120), String(text).slice(0, 300)); },
  recBegin: (every: number) => { if (!folder) throw new Error('Ouvre d’abord un projet.'); return records.begin(folder, Math.max(0, Number(every) || 0)); },
  recAdd: (id: string, names: string[], rows: RecRow[]) => records.add(folder!, String(id), names.map(String), rows),
  recList: () => (folder ? records.list(folder) : []), recRows: (id: string) => records.rows(folder!, String(id), 15000), recRemove: (id: string) => records.remove(folder!, String(id)),
  recAwake: (on: boolean) => { if (on === (awake >= 0)) return; if (on) awake = powerSaveBlocker.start('prevent-app-suspension'); else powerSaveBlocker.stop(awake), (awake = -1); },
  /** In the project, folder « mesures », then opened by what opens such files: Excel, LibreOffice… */
  recSheet: async (id: string, comma: boolean, date: string) => {
    const d = new Date(Number(id)), f = path.join(folder!, 'mesures', `mesures ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}.csv`);
    try { await records.sheet(folder!, String(id), f, !!comma, String(date)); } catch (e) { throw /EBUSY|EPERM|EACCES/.test(String((e as any).code)) ? new Error('Ce fichier est déjà ouvert dans le tableur : ferme-le d’abord.') : e; }
    if (process.env.BLOCS_NOOPEN) return { file: f, opened: true };
    const bad = await shell.openPath(f);
    if (bad) shell.showItemInFolder(f);
    return { file: f, opened: !bad };
  },
  /** « Réglages en direct »: a copy of the program, changed by the window, goes to the board. The project stays as it is. */
  tuneSend: async (fqbn: string, port: string, all: Record<string, string>) => {
    if (!folder || !okFqbn(fqbn)) return { ok: false, text: 'Choisis d’abord une carte.' };
    if (!rawPorts.some((p) => p.address === port)) throw new Error('Branche d’abord la carte en USB.');
    stopped = false;
    const dir = data('reglage', path.basename(folder)), b = buildDir(fqbn + '#reglage');
    fs.rmSync(data('reglage'), { recursive: true, force: true }), fs.mkdirSync(dir, { recursive: true });
    for (const [f, t] of Object.entries(all)) { const to = path.resolve(dir, f); if (!to.startsWith(dir + path.sep)) throw new Error('Nom de fichier impossible.'); fs.mkdirSync(path.dirname(to), { recursive: true }), fs.writeFileSync(to, String(t)); }
    const made = await inLine(async () => {
      if (!fs.existsSync(b)) prune(compiled(), 24), adopt(compiled(), b, dir, fqbn, false);
      return cli(['compile', '--fqbn', fqbn, '--build-path', b, '--json', dir], undefined, undefined, begun);
    });
    if (stopped) return { ok: false, stopped: true, text: '' };
    if (!made.ok) {
      const j = json(made.out), d = (j.builder_result?.diagnostics ?? []).find((x: any) => x.severity !== 'WARNING' && x.severity !== 'NOTE');
      return { ok: false, text: d ? String(d.message).split('\n')[0] : explainFix([j.compiler_err, j.error, made.err].join('\n'))?.text ?? 'La compilation a échoué.', file: d && path.basename(d.file ?? ''), line: d?.line };
    }
    const p = rawPorts.find((x) => x.address === port)!, was = boardMemory().of(p);
    freePort();
    const r = await tracked(fqbn, (h, g) => cli(['upload', '-p', port, '--fqbn', withHow(fqbn, was && fqbn.startsWith(was.fqbn) ? was.how : undefined), '--input-dir', b, ...(fqbn.startsWith('arduino:') ? ['--verbose'] : []), dir], h, undefined, g), { port });
    if (r.ok) keepSent(folder, fqbn, texts(), path.join(b, path.basename(dir) + '.ino.elf')); // the same lines: a crash still finds its place
    return { ok: r.ok, stopped, text: r.ok ? '' : explainFix(r.out + r.err)?.text ?? 'L’envoi a échoué' };
  },
  openCsv: async () => {
    const f = (await dialog.showOpenDialog(win, { defaultPath: folder ?? base(), properties: ['openFile'], filters: [{ name: T('Mesures'), extensions: ['csv', 'txt', 'tsv'] }] })).filePaths[0];
    if (!f) return null;
    if (fs.statSync(f).size > 20e6) throw new Error('Ce fichier est trop gros.');
    return { name: path.basename(f), text: fs.readFileSync(f, 'utf8') };
  },
  saveText: async (name: string, text: string) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(folder ?? base(), path.basename(String(name))) });
    if (r.filePath) fs.writeFileSync(r.filePath, String(text));
  },
  cards: async (refresh: boolean) => {
    if (refresh) {
      const r = await cli(['core', 'update-index']);
      if (!r.ok) return { error: 'La liste n’a pas pu être mise à jour : vérifie la connexion Internet.', items: await cardList() };
    }
    return { items: await cardList() };
  },
  offline: () => tools.givenLibs().length > 0,
  installed: async () => (json((await cli(['core', 'list', '--json'])).out).platforms ?? []).map((p: any) => p.id),
  card: async (op: 'install' | 'uninstall', id: string, version?: string) => {
    if (installing) throw new Error('Une installation est déjà en cours.');
    if (!/^[\w.-]+:[\w.-]+$/.test(id) || (version && !/^[\w.+-]+$/.test(version)) || !['install', 'uninstall'].includes(op)) throw new Error('Carte inconnue.');
    installing = true;
    try {
      const local = op === 'install' && id === 'arduino:avr' && !version && (await tools.seed().catch(() => false));
      let r: { ok: boolean; out: string; err: string; network?: boolean };
      if (op === 'install' && !local && version) {
        const at = await cliPlaces(), plan = planIn(at.data, id, version), need = (plan?.total ?? 0) * 4, free = freeAt(at.data);
        if (need > free) return { ok: false, text: `Il faut environ ${size(need)} libres sur le disque, il en reste ${size(free)}.` };
        void store.update('studio.toInstall', { id, version });
        inst = new Install({ ...at, cli: (a, h, b) => cli(a, h, undefined, b), stop: stopTree, online: () => net.isOnline(), fetch: (u, o) => net.fetch(u, o), pace: store.get<number>('studio.pace'), tell: (v) => (tell('card', v), onIcon({ percent: v.percent })) }, id, version);
        r = await inst.run();
        if (r.ok && inst.meter) void store.update('studio.pace', Math.round(inst.meter.learnt));
        const off = inst.stopped;
        // what was downloaded stays: « Reprendre » goes on from there
        if (r.ok || off) void store.update('studio.toInstall', undefined);
        onIcon({ done: true, ok: r.ok, stopped: off });
        if (off) return { ok: false, stopped: true, text: 'Installation arrêtée. Ce qui est déjà téléchargé est gardé.' };
        if (r.network) return { ok: false, network: true, text: 'Internet ne répond pas. Ce qui est déjà téléchargé est gardé : tu peux reprendre plus tard.' };
      } else r = await cli(['core', op, version ? `${id}@${version}` : id], (t) => heard(id, t));
      libDirs = undefined;
      known.clear();
      if (r.ok && id === 'arduino:avr') await tools.unseed().catch(() => {});
      return r.ok ? { ok: true } : { ok: false, text: (r.err || r.out).trim().split('\n').pop() };
    } finally {
      installing = false;
      inst = undefined;
      tell('card', { id, done: true });
    }
  },
  noted: (text: string) => journal?.add('Erreur de la fenêtre', String(text)),
  /** The report as text: shown first, then written where the person wants. */
  report: async (say: string, withProject: boolean) => {
    const b = screen.getPrimaryDisplay(), g = `${b.size.width} × ${b.size.height}, échelle ${b.scaleFactor}`, mem = store.get<any>('studio.settings') ?? {}, now: Record<string, string> = {};
    for (const f of files()) now[f] = fs.readFileSync(path.join(folder!, f), 'utf8');
    const blocks = folder && path.join(folder, 'blocs.json'), project = blocks && fs.existsSync(blocks) ? fs.readFileSync(blocks, 'utf8') : '';
    let parsed: unknown = null;
    try { parsed = JSON.parse(project); } catch { /* damaged: shown as it is, cleaned like the rest */ }
    const secrets = secretsIn(store.all());
    for (const t of [...Object.values(now), parsed]) secretsIn(t, secrets);
    const cores = await cli(['core', 'list', '--json']).then((r) => (json(r.out).platforms ?? []).map((p: any) => `${p.id} ${p.installed_version}`).join(', '), () => '');
    return reportText({
      say: String(say), home: app.getPath('home'), secrets, journal: journal!.read(),
      facts: [['Arduino IDE ++', app.getVersion()], ['Système', `${os.type()} ${os.release()} ${process.arch}`], ['Mémoire', `${size(os.freemem())} libres sur ${size(os.totalmem())}`], ['Disque libre', size(freeAt(app.getPath('userData')))], ['Écran', g], ['arduino-cli', cliPath() ? 'trouvé' : 'introuvable'], ['Cartes installées', cores || 'aucune'], ['Branchées', ports.map((p) => `${p.address} ${p.name}`).join(', ') || 'rien']],
      settings: { ...DEFAULTS, ...mem }, project: withProject ? { ...now, ...(project ? { 'blocs.json': project } : {}) } : undefined,
    });
  },
  reportSave: async (text: string) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('desktop'), `rapport-arduino-ide-plus-plus-${new Date().toLocaleDateString('sv')}.txt`), filters: [{ name: 'Texte', extensions: ['txt'] }] });
    if (!r.filePath) return false;
    fs.writeFileSync(r.filePath, String(text));
    shell.showItemInFolder(r.filePath);
    return true;
  },
  cardStop: () => inst?.stop(),
  /** What an installation will download, and what is already there. */
  cardSize: async (id: string, version: string) => {
    const at = await cliPlaces(), p = planIn(at.data, String(id), String(version));
    return p && { total: p.total, have: got(at.downloads, p) };
  },
  /** The libraries that give this header: the one of the same name first, then those of Arduino. */
  libsFor: async (header: string) => {
    const h = path.basename(String(header)), stem = h.replace(/\.h(pp)?$/i, '');
    const find = async (q: string) => (json((await cli(['lib', 'search', q, '--json', '--omit-releases-details'])).out).libraries ?? []) as any[];
    let l = await find(stem);
    if (!l.length) await cli(['lib', 'update-index']), (l = await find(stem));
    const flat = (n: string) => n.replace(/[ _-]/g, '').toLowerCase(), usual = LIB_OF_HEADER[stem];
    const rank = (x: any) => (x.name === usual ? 32 : 0) + (flat(x.name) === flat(stem) ? 16 : 0) + (x.latest?.provides_includes?.includes(h) ? 8 : 0) + (/arduino/i.test(x.latest?.maintainer ?? '') ? 1 : 0);
    const found = l.filter((x) => rank(x) >= 8).sort((a, b) => rank(b) - rank(a)).slice(0, 5).map((x) => ({ name: x.name, by: x.latest?.maintainer?.replace(/<.*/, '').trim() ?? '', text: x.latest?.sentence ?? '' }));
    return found.length ? found : tools.givenLibs().filter((x) => x.headers.includes(h) || x.name === usual).map((x) => ({ name: x.name, by: 'dans l’appli', text: 'Livrée avec Arduino IDE ++' }));
  },
  installLib: async (name: string) => {
    if (!/^[\w .+()&-]+$/.test(name) || name.startsWith('-')) throw new Error('Bibliothèque inconnue.');
    const r = await tools.installLib(name);
    return r.ok ? { ok: true } : { ok: false, text: (r.err || r.out).trim().split('\n').pop() };
  },
  symbols: async (code: string) => {
    const out: Sym[] = [];
    for (const f of headersOf(String(code), await dirsOfLibs())) {
      if (!symsOf.has(f)) symsOf.set(f, symbolsOf(fs.readFileSync(f, 'utf8')).map((s) => ({ ...s, from: path.basename(f) })));
      out.push(...symsOf.get(f)!);
    }
    return out;
  },
  /** The size of everything in the window (100 to 200 %). */
  size: (k: number) => { const z = Math.min(2, Math.max(0.8, Number(k) || 1)); void store.update('studio.zoom', z); for (const w of BrowserWindow.getAllWindows()) if (w === win || w.webContents.getURL() === 'about:blank') w.webContents.setZoomFactor(z); return z; },
  set: (name: string, value: unknown) => {
    if (!(name in DEFAULTS)) return;
    void store.update('studio.settings', { ...(store.get<object>('studio.settings') ?? {}), [name]: value });
    if (name === 'cliPath' || name === 'urls') followPorts();
  },
  lang: (l: string) => store.update('studio.lang', l === 'en' ? 'en' : 'fr'),
  remember: (name: string, value?: unknown) => (value === undefined ? store.get('studio.' + name) : store.update('studio.' + name, value)),
  pickFolder: async () => (await dialog.showOpenDialog(win, { defaultPath: base(), properties: ['openDirectory', 'createDirectory'] })).filePaths[0],
  update: () => update(false), link: (u: string) => /^https:\/\//.test(u) && shell.openExternal(u),
};
/** Without Internet, a list never downloaded makes the whole search fail: then only the boards of Arduino. */
async function cardList() {
  const search = ['core', 'search', '', '--json'], all = safeCards((await cli(search)).out);
  return all.length ? all : safeCards((await cli([PLAIN, ...search])).out);
}
const safeCards = (out: string) => {
  try {
    return parseCards(out);
  } catch {
    return [];
  }
};
const heard = (id: string, text: string) => {
  const s = text.split(/[\r\n]+/).map(installStep).filter(Boolean).pop();
  if (s) tell('card', { id, ...s });
};

/* ---------- the window ---------- */
const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
app.on('second-instance', (_e, argv) => {
  const f = given(argv);
  if (win.isMinimized()) win.restore();
  win.focus();
  if (f) openPath(f);
});
app.whenReady().then(() => {
  store = new Memento(data('memoire.json'));
  journal = new Journal(data('journal.txt'), app.getPath('home'));
  journal.add(`Démarrage ${app.getVersion()}`, `${os.type()} ${os.release()}`);
  process.on('uncaughtExceptionMonitor', (e) => journal!.add('Erreur de l’appli', String(e.stack ?? e)));
  process.on('unhandledRejection', (e: any) => journal!.add('Erreur de l’appli', String(e?.stack ?? e)));
  app.on('child-process-gone', (_e, d) => journal!.add('Partie arrêtée', `${d.type} ${d.reason}`));
  void store.update('blocsArduino.newSketch', undefined); // a new run: the home page first
  extension = fs.readFileSync(path.join(EXT, 'dist', 'extension.js'), 'utf8');
  protocol.handle('blocs', (req) => {
    const u = new URL(req.url), p = decodeURIComponent(u.pathname);
    if (p.startsWith('/view/')) {
      const h = views.get(p.slice(6));
      return new Response(h ?? '', { status: h ? 200 : 404, headers: { 'content-type': TYPES.html } });
    }
    const root = p.startsWith('/ext/') ? EXT : path.join(__dirname, 'ui'), f = path.join(root, p.replace(/^\/ext\//, '/'));
    if (!f.startsWith(root + path.sep)) return new Response('', { status: 403 });
    const type = TYPES[path.extname(f).slice(1)];
    if (type) return fs.existsSync(f) ? new Response(new Uint8Array(fs.readFileSync(f)), { headers: { 'content-type': type } }) : new Response('', { status: 404 });
    return net.fetch(pathToFileURL(f).toString());
  });
  const size = store.get<{ width: number; height: number; max?: boolean }>('studio.window') ?? { width: 1400, height: 880, max: true };
  win = new BrowserWindow({ width: size.width, height: size.height, minWidth: 900, minHeight: 600, backgroundColor: '#1a1a1a', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'ui', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true } });
  win.removeMenu();
  if (size.max && !process.env.BLOCS_DATA) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(store.get<number>('studio.zoom') ?? 1));
  win.webContents.on('console-message', (e) => e.level === 'error' && journal!.add('Erreur de la fenêtre', `${e.message} (${path.basename(e.sourceId ?? '')}:${e.lineNumber})`));
  win.webContents.on('render-process-gone', (_e, d) => journal!.add('Fenêtre arrêtée', d.reason));
  // the tools of the browser, for looking into a problem
  win.webContents.on('before-input-event', (_e, i) => i.type === 'keyDown' && i.key === 'F12' && i.control && win.webContents.toggleDevTools());
  const outside = ({ url }: { url: string }) => (/^https:\/\//.test(url) && void shell.openExternal(url), { action: 'deny' as const });
  // the parts of the window taken out: a page of ours, still empty, that the window fills itself
  win.webContents.setWindowOpenHandler((d) => {
    if (d.url !== 'about:blank' || !/^blocs-(code|serie|sim)$/.test(d.frameName)) return outside(d);
    const at = store.get<Electron.Rectangle>('studio.' + d.frameName);
    return { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 700, ...at, minWidth: 420, minHeight: 320, autoHideMenuBar: true, backgroundColor: '#1a1a1a', icon: path.join(__dirname, 'ui', 'icon.png') } };
  });
  const out = new Set<BrowserWindow>();
  win.webContents.on('did-create-window', (w, d) => {
    out.add(w);
    w.webContents.setZoomFactor(store.get<number>('studio.zoom') ?? 1);
    w.removeMenu();
    win.webContents.setBackgroundThrottling(false); // what they show is drawn by the main window, even hidden
    w.webContents.setWindowOpenHandler(outside);
    w.webContents.on('will-navigate', (e) => e.preventDefault());
    w.on('close', () => void store.update('studio.' + d.frameName, w.getNormalBounds()));
    w.on('closed', () => (out.delete(w), out.size || win.isDestroyed() || win.webContents.setBackgroundThrottling(true)));
  });
  win.on('closed', () => out.forEach((w) => w.destroy()));
  setInterval(autoCopy, 60e3);
  win.webContents.on('will-navigate', (e, url) => !url.startsWith('blocs://app/') && e.preventDefault());
  win.on('close', () => {
    autoCopy(true);
    const b = win.getNormalBounds();
    void store.update('studio.window', { width: b.width, height: b.height, max: win.isMaximized() });
  });
  ipcMain.handle('call', async (e, name: string, args: unknown[]) => {
    if (e.senderFrame !== win.webContents.mainFrame || !Object.hasOwn(calls, name)) throw new Error('refusé');
    if (['verify', 'send', 'sendProg', 'otaSend', 'sendBin', 'debug'].includes(name) && !(name === 'verify' && args[1])) stopped = false; // a new work
    return calls[name](...args);
  });
  void win.loadURL('blocs://app/index.html');
  if (setting('autoUpdate')) setTimeout(() => void update(true), 12000);
});
app.on('window-all-closed', () => app.quit());
app.on('quit', () => {
  tools.stopDebug();
  stopPorts?.();
  running.forEach((p) => p.kill());
  store?.flush();
});
