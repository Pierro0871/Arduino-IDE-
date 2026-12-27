/* The tools of the window, outside of the ordinary « compile and send »: options of the board, rescue, compiled files, examples, complete projects, Wi-Fi, debugger. */
import { spawn, type ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { notFor, whatIs } from './bins';
import { compare, filesIn, filesZone, kindOf, niceName, readZones, TABLE_AT, TABLE_SIZE, taken, takeIn, wantedKind, type Found, type Kind } from './flash';
import { Gdb, plain, whyNoProbe, type Stop } from './gdb';
import { ofIde } from './ide';
import { baseOf, optsOf, parseOptions, readBoard, withOpts, type Seen } from './options';
import { makePack, missing, OTA_FILE, readPack, type Lib, type Studio } from './pack';
import { explainFix } from '../../src/uploadHelp';
import { otaArgs, otaWhy } from '../../src/ota';

type Run = { ok: boolean; out: string; err: string };
export interface Ctx {
  cli(args: string[], heard?: (t: string) => void, env?: Record<string, string>, begun?: (p: ChildProcess) => void): Promise<Run>;
  tell(kind: string, d?: unknown): void;
  get(name: string): any;
  put(name: string, v: unknown): void;
  setting(name: string): unknown;
  folder(): string | undefined;
  files(): string[];
  verify(fqbn: string, o?: { quiet?: boolean; sends?: boolean; debug?: boolean; fresh?: boolean }): Promise<any>;
  buildDir(fqbn: string, debug?: boolean): string;
  /** Shows how far a long job is, in the output of the C++ page. */
  tracked(fqbn: string, job: (heard: (t: string) => void, begun: (p: ChildProcess) => void) => Promise<Run>, o?: { port?: string; kind?: 'wifi'; file?: boolean; programmer?: boolean }): Promise<Run>;
  freePort(): () => void;
  newProject(name: string, files: Record<string, string>, main: string): string;
  open(dir: string): void;
  save(name: string, ext: string, label: string): Promise<string | undefined>;
  pick(label: string, ext: string[]): Promise<string | undefined>;
  resource(name: string): string;
  home: string;
  documents: string;
  libsChanged(): void;
  texts(): Record<string, string>;
  trash(p: string): Promise<void>;
  sent(project: string, fqbn: string, files: Record<string, string>, elf?: string): void;
}
const json = (t: string, d: any = {}) => { try { return JSON.parse(t); } catch { return d; } };
const newest = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => !x.startsWith('.')).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0] : undefined);
const last = (r: Run) => (r.err || r.out).replace(/\x1b\[[\d;]*m/g, '').trim().split('\n').filter(Boolean).pop() ?? '';
const WIN = process.platform === 'win32';
const okPort = (p: unknown): p is string => typeof p === 'string' && /^[\w./:-]{2,80}$/.test(p) && !p.startsWith('-');
const okHost = (a: unknown): a is string => typeof a === 'string' && /^[A-Za-z0-9][A-Za-z0-9.-]{1,80}$/.test(a);

export function makeTools(c: Ctx) {
  let dirs: { data: string; user: string } | undefined;
  async function places() {
    if (dirs) return dirs;
    const get = async (k: string) => json((await c.cli(['config', 'get', 'directories.' + k, '--json'])).out, '');
    const [data, user] = [await get('data'), await get('user')];
    const dflt = WIN ? path.join(process.env.LOCALAPPDATA ?? c.home, 'Arduino15') : path.join(c.home, '.arduino15');
    return (dirs = { data: typeof data === 'string' && data ? data : dflt, user: typeof user === 'string' && user ? user : path.join(c.documents, 'Arduino') });
  }
  const run = (exe: string, args: string[], heard?: (t: string) => void, begun?: (p: ChildProcess) => void) => new Promise<Run>((done) => {
    let out = '', err = '';
    const p = spawn(exe, args, { windowsHide: true });
    begun?.(p);
    p.stdout.setEncoding('utf8').on('data', (d) => ((out += d), heard?.(d)));
    p.stderr.setEncoding('utf8').on('data', (d) => ((err += d), heard?.(d)));
    p.on('error', (e) => done({ ok: false, out, err: err + e.message }));
    p.on('close', (k) => done({ ok: k === 0, out, err }));
  });
  async function esptool(): Promise<string> {
    const dir = path.join((await places()).data, 'packages', 'esp32', 'tools', 'esptool_py'), v = newest(dir);
    const f = v && ['esptool.exe', 'esptool'].map((n) => path.join(dir, v, n)).find((x) => fs.existsSync(x));
    if (!f) throw new Error('L’outil des ESP32 manque : installe « ESP32 » dans la page Cartes.');
    return f;
  }

  /* ---------- files kept in an ESP32 ---------- */
  interface Memory { kind: Kind; at: number; size: number; files?: Found }
  const dataOf = () => path.join(c.folder()!, 'data');
  const memoryOf = (): Memory | undefined => c.get('fichiers:' + c.folder());
  const fileState = () => {
    const m = memoryOf(), mine = filesIn(dataOf());
    return { files: compare(mine, m?.files), size: m?.size ?? 0, used: taken(mine), kind: m?.kind, read: !!m?.files };
  };
  async function packer(kind: Kind): Promise<string> {
    const name = kind === 'littlefs' ? 'mklittlefs' : 'mkspiffs', dir = path.join((await places()).data, 'packages', 'esp32', 'tools', name), v = newest(dir);
    const f = v && [name + '.exe', name].map((n) => path.join(dir, v, n)).find((x) => fs.existsSync(x));
    if (!f) throw new Error('L’outil des fichiers manque : installe « ESP32 » dans la page Cartes.');
    return f;
  }
  const steps = (text: string, from: number, to: number) => (d: string) => { const n = Number([...d.matchAll(/(\d+(?:\.\d+)?)\s?%/g)].pop()?.[1] ?? NaN); if (n >= 0) c.tell('filesAt', { text, percent: Math.round(from + ((to - from) * n) / 100) }); };
  /** Talks with the board while nothing else uses its cable; the working files go away at the end. */
  async function withBoard<T>(port: string, f: (flash: (args: string[], heard?: (t: string) => void) => Promise<void>, dir: string) => Promise<T>): Promise<T> {
    if (!okPort(port)) throw new Error('Branche d’abord la carte en USB.');
    const exe = await esptool(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blocs-fichiers-')), back = c.freePort();
    try {
      return await f(async (args, heard) => {
        const r = await run(exe, ['--port', port, '--baud', '460800', ...args], heard);
        if (!r.ok) throw new Error(explainFix(r.out + r.err)?.text ?? 'La carte n’a pas répondu : ' + last(r));
      }, dir);
    } finally { back(), fs.rmSync(dir, { recursive: true, force: true }), c.tell('filesAt', null); }
  }
  async function zoneOf(flash: (args: string[]) => Promise<void>, dir: string) {
    const t = path.join(dir, 'table.bin');
    await flash(['read_flash', String(TABLE_AT), String(TABLE_SIZE), t]);
    const z = filesZone(readZones(fs.readFileSync(t)));
    if (typeof z === 'string') throw new Error(z);
    return z;
  }
  const code = () => Object.values(c.texts()).join('\n');
  const fileCalls = {
    fileList: () => fileState(),
    fileRead: (port: string) => withBoard(port, async (flash, dir) => {
      c.tell('filesAt', { text: 'Lecture de la carte…', percent: 0 });
      const z = await zoneOf(flash, dir), img = path.join(dir, 'fichiers.bin'), out = path.join(dir, 'lus');
      await flash(['read_flash', String(z.at), '8192', img]);
      let kind = kindOf(fs.readFileSync(img));
      fs.mkdirSync(out);
      if (kind !== 'empty') {
        await flash(['read_flash', String(z.at), String(z.size), img], steps('Lecture de la carte…', 3, 100));
        const known = kind === 'littlefs', r = await run(await packer(known ? 'littlefs' : 'spiffs'), ['-u', out, '-b', '4096', '-p', '256', '-s', String(z.size), img]);
        if (known && !r.ok) throw new Error('Les fichiers de la carte sont abîmés. « Envoyer » les remplacera par ceux du projet.');
        // SPIFFS has no mark of its own: nothing found means that the place was never prepared
        kind = known ? 'littlefs' : r.ok && Object.keys(filesIn(out)).length ? 'spiffs' : 'empty';
      }
      const got = takeIn(dataOf(), out, memoryOf()?.files);
      c.put('fichiers:' + c.folder(), { kind: kind === 'empty' ? wantedKind(code()) : kind, at: z.at, size: z.size, files: filesIn(out) } as Memory);
      return { ...fileState(), got };
    }),
    fileSend: (port: string) => withBoard(port, async (flash, dir) => {
      c.tell('filesAt', { text: 'Préparation…', percent: 0 });
      const z = await zoneOf(flash, dir), img = path.join(dir, 'fichiers.bin'), mine = filesIn(dataOf()), all = code(), kind = /\b(SPIFFS|LittleFS)\s*\./.test(all) ? wantedKind(all) : memoryOf()?.kind ?? 'littlefs';
      const long = kind === 'spiffs' ? Object.keys(mine).find((n) => Buffer.byteLength(n) > 30) : undefined;
      if (long) throw new Error(`Le nom « ${long} » est trop long : 30 lettres au plus.`);
      fs.mkdirSync(dataOf(), { recursive: true });
      const r = await run(await packer(kind), ['-c', dataOf(), '-b', '4096', '-p', '256', '-s', String(z.size), img]);
      if (!r.ok || !fs.existsSync(img)) throw new Error(/full|no space|unable to|error adding/i.test(r.out + r.err) ? `Il n’y a pas assez de place : la carte garde ${Math.round(z.size / 1024)} Ko pour les fichiers.` : 'Les fichiers n’ont pas pu être préparés : ' + last(r));
      await flash(['write_flash', String(z.at), img], steps('Envoi des fichiers…', 5, 100));
      c.put('fichiers:' + c.folder(), { kind, at: z.at, size: z.size, files: mine } as Memory);
      return fileState();
    }),
    fileAdd: (l: { name: string; b64: string }[]) => {
      fs.mkdirSync(dataOf(), { recursive: true });
      for (const f of l) fs.writeFileSync(path.join(dataOf(), niceName(String(f.name))), Buffer.from(String(f.b64), 'base64'));
      return fileState();
    },
    fileGet: (name: string) => {
      const p = path.resolve(dataOf(), String(name));
      if (!p.startsWith(path.resolve(dataOf()) + path.sep)) throw new Error('Nom de fichier impossible.');
      return fs.readFileSync(p).toString('base64');
    },
    fileRemove: async (name: string) => {
      const p = path.resolve(dataOf(), String(name));
      if (!p.startsWith(path.resolve(dataOf()) + path.sep)) throw new Error('Nom de fichier impossible.');
      await c.trash(p); // the bin of the computer: it can be taken back
      return fileState();
    },
  };

  /* ---------- options of the board ---------- */
  const seen = new Map<string, Seen>(); // port → what was read on the board
  const full = (base: string): string => {
    const here = c.get('board:' + c.folder()), all = c.get('options') ?? {};
    return typeof here === 'string' && baseOf(here) === baseOf(base) ? here : withOpts(base, optsOf(':::' + (all[baseOf(base)] ?? '')));
  };

  /* ---------- libraries and boards given with the app ---------- */
  const given = () => json(fs.existsSync(c.resource('hors-ligne/liste.json')) ? fs.readFileSync(c.resource('hors-ligne/liste.json'), 'utf8') : '{}') as { cards?: string[]; libs?: { name: string; file: string; headers: string[]; needs: string[] }[] };
  /** Puts the files of the Uno boards where arduino-cli looks before it downloads: they install without Internet. */
  async function seed() {
    const g = given(), { data } = await places();
    if (!g.cards?.length || fs.existsSync(path.join(data, 'packages', 'arduino', 'hardware', 'avr'))) return false;
    fs.mkdirSync(path.join(data, 'staging', 'packages'), { recursive: true });
    for (const f of ['package_index.json', 'package_index.json.sig']) if (!fs.existsSync(path.join(data, 'package_index.json')) || f.endsWith('.sig')) { const from = c.resource('hors-ligne/' + f), to = path.join(data, f); if (fs.existsSync(from) && !fs.existsSync(to)) await fs.promises.copyFile(from, to); }
    for (const f of g.cards) { const to = path.join(data, 'staging', 'packages', f); if (!fs.existsSync(to)) await fs.promises.copyFile(c.resource('hors-ligne/cartes/' + f), to); }
    return true;
  }
  /** The copies are of no use once installed. */
  async function unseed() {
    const { data } = await places();
    for (const f of given().cards ?? []) await fs.promises.rm(path.join(data, 'staging', 'packages', f), { force: true });
  }
  const zip = (f: string) => c.cli(['lib', 'install', '--zip-path', f], undefined, { ARDUINO_LIBRARY_ENABLE_UNSAFE_INSTALL: 'true' });
  async function installLib(name: string): Promise<Run> {
    const r = await c.cli(['lib', 'install', name]);
    // without Internet: those given with the app, with what they need themselves
    const all = given().libs ?? [], own = r.ok ? undefined : all.find((l) => l.name === name.split('@')[0]);
    let k = r;
    if (own) for (const l of [...own.needs.map((n) => all.find((x) => x.name === n)!), own]) k = await zip(c.resource('hors-ligne/bibliotheques/' + l.file));
    c.libsChanged();
    return k;
  }

  /* ---------- examples ---------- */
  let examples: { id: string; name: string; group: string; dir: string; mine: boolean }[] = [];
  async function loadExamples() {
    const own = c.resource('exemples'), out: typeof examples = [];
    const look = (dir: string, group: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) {
        const d = path.join(dir, e.name);
        if (fs.existsSync(path.join(d, e.name + '.ino'))) out.push({ id: '', name: e.name, group, dir: d, mine: true });
        else look(d, group || e.name);
      }
    };
    if (fs.existsSync(own)) look(own, '');
    for (const l of json((await c.cli(['lib', 'examples', '--json'])).out).examples ?? []) for (const d of l.examples ?? []) out.push({ id: '', name: path.basename(d), group: l.library?.name ?? '', dir: d, mine: false });
    out.forEach((e, i) => (e.id = String(i)));
    return (examples = out);
  }

  /* ---------- debugger ---------- */
  let gdb: Gdb | undefined, probe: ChildProcess | undefined, turn = 0, names: string[] = [], watches: string[] = [], breaks: { file: string; line: number }[] = [], quietStop = false, onStop: (() => void) | undefined, onHalt: (() => void) | undefined;
  const mine = (f?: string) => !!f && !!c.folder() && c.files().includes(path.basename(f)) && !/[\\/]packages[\\/]/.test(f);
  function stopDebug() {
    turn++;
    const g = gdb, p = probe;
    gdb = probe = undefined;
    if (g && !g.running) void g.cmd('monitor resume', 600);
    g?.kill();
    setTimeout(() => p?.kill(), g ? 900 : 0);
    c.tell('debug', { state: 'off' });
  }
  async function setBreaks() {
    await gdb!.cmd('-break-delete');
    const bad: string[] = [];
    for (const b of breaks) { const r = await gdb!.cmd(`-break-insert -h ${JSON.stringify(`${b.file}:${b.line}`)}`); if (!r.ok) bad.push(`${b.file} ligne ${b.line}`); }
    if (bad.length) c.tell('toast', { level: 'warn', text: `Point d’arrêt impossible : ${bad.join(', ')}. La ligne ne fait rien, ou la carte n’en accepte pas plus (2 sur une S3, 8 sur une C3).` });
  }
  let arm = false; // the chip: ARM (Zero, MKR, R4), or that of an ESP32
  const value = async (x: string) => { const r = await gdb!.cmd('-data-evaluate-expression ' + JSON.stringify(x)); return r.ok ? plain(r.data.value) : null; };
  async function show(s: Stop) {
    const g = gdb!;
    let l = ((await g.cmd('-stack-list-frames 0 11')).data.stack ?? []) as any[], at = l.find((f) => mine(f.file ?? f.fullname));
    if (!at) {
      // stopped inside the system: the program itself is in another task
      const t = ((await g.cmd('-thread-info')).data.threads ?? []).find((x: any) => /loopTask/.test(`${x.name} ${x['target-id']} ${x.details}`));
      if (t && (await g.cmd('-thread-select ' + t.id)).ok) (l = (await g.cmd('-stack-list-frames 0 11')).data.stack ?? []), (at = l.find((f) => mine(f.file ?? f.fullname)));
    }
    if (at) await g.cmd('-stack-select-frame ' + at.level);
    const vars = at ? ((await g.cmd('-stack-list-variables --all-values')).data.variables ?? []).map((v: any) => ({ name: v.name, value: plain(v.value) })).filter((v: any) => !/@entry$/.test(v.name)) : [];
    const globals: { name: string; value: string }[] = [];
    for (const n of names) { const v = await value(n); if (v !== null) globals.push({ name: n, value: v }); }
    const seenAt: { name: string; value: string }[] = [];
    for (const n of watches) seenAt.push({ name: n, value: (await value(n)) ?? 'inconnu ici' });
    c.tell('debug', { state: 'stopped', file: at && path.basename(at.file ?? at.fullname), line: at && Number(at.line), func: at?.func, deep: !!at && at.level !== '0', crash: s.signal && !/^(0|SIGINT|SIGTRAP)$/.test(s.signal) ? s.signal : undefined, vars, globals, watches: seenAt, stack: l.filter((f) => mine(f.file ?? f.fullname)).map((f) => ({ func: f.func, file: path.basename(f.file ?? f.fullname), line: Number(f.line) })) });
  }
  let stepping: '' | 'next' | 'step' | 'finish' = '', leaving = false, hops = 0, from = ''; // from: the line where the step began
  async function stopped(s: Stop) {
    onStop?.();
    if (quietStop || !gdb) return;
    // the end of loop(): the next line of the program is the first one of loop()
    const back = leaving && (s.reason !== 'breakpoint-hit' || `${s.func}:${s.line}` === from), crash = !!s.signal && !/^(0|SIGINT|SIGTRAP)$/.test(s.signal);
    leaving = false;
    if (stepping && back && mine(s.file) && `${s.func}:${s.line}` === from) return void gdb.cmd('-exec-' + stepping); // the rest of the same line
    if (stepping && !mine(s.file) && !crash && (back || s.reason !== 'breakpoint-hit')) {
      // inside a function of the system: out of it at once (« skip -gfi » of gdb also skips the functions of the program)
      if (hops++ < 40) {
        const l = ((await gdb.cmd('-stack-list-frames 0 11')).data.stack ?? []) as any[], k = l.findIndex((f) => mine(f.file ?? f.fullname));
        if (k > 0 && (await gdb.cmd('-stack-select-frame ' + (k - 1))).ok && (await gdb.cmd('-exec-finish')).ok) return void (leaving = true);
        // a function of the chip itself, unknown to gdb: the address where it goes back
        if (k < 0 && !s.file) {
          const b = (await gdb.cmd(`-break-insert -t -h *$${arm ? 'lr' : 'ra'}`)).data.bkpt;
          if (mine(b?.file ?? b?.fullname)) return (leaving = true), void gdb.cmd('-exec-continue');
          if (b) await gdb.cmd('-break-delete ' + b.number);
        }
      }
      stepping = '';
      if ((await gdb.cmd('-break-insert -t -h loop')).ok) return void gdb.cmd('-exec-continue');
    }
    stepping = '';
    from = `${s.func}:${s.line}`;
    await show(s);
  }
  /** Runs something while the board is stopped, then lets it go on. */
  async function paused(job: () => Promise<unknown>) {
    const g = gdb;
    if (!g) return;
    if (!g.running) return void (await job());
    quietStop = true;
    const halted = new Promise<void>((ok) => ((onStop = ok), setTimeout(ok, 3000)));
    await g.cmd('-exec-interrupt');
    await halted;
    onStop = undefined;
    await job();
    quietStop = false;
    await g.cmd('-exec-continue');
  }
  const infoOf = async (fqbn: string, more: string[]) => json((await c.cli(['debug', '--info', '--json', '-b', fqbn, ...more, c.folder()!])).out);
  const programmersOf = async (base: string) => (json((await c.cli(['board', 'details', '--fqbn', baseOf(base), '--json'])).out).programmers ?? []).map((p: any) => ({ id: String(p.id), name: String(p.name) })) as { id: string; name: string }[];
  /** How this board can be debugged: with what it has, or with which probes. */
  async function debugWays(fqbn: string): Promise<{ ok: boolean; own: boolean; probes: { id: string; name: string }[] }> {
    const check = async (more: string[]) => json((await c.cli(['debug', 'check', '--json', '-b', fqbn, ...more])).out).debugging_supported === true;
    if (!(await check([]))) return { ok: false, own: false, probes: [] };
    const all = await programmersOf(fqbn), good = await Promise.all(all.map((p) => check(['-P', p.id])));
    return { ok: true, own: /:arduino_zero_edbg/.test(fqbn), probes: all.filter((p, i) => good[i] && p.id !== 'edbg') };
  }
  async function debug(fqbn: string, port: string, probeId = '') {
    if (probeId && !/^[\w-]+$/.test(probeId)) throw new Error('Sonde inconnue.');
    stopDebug();
    arm = !fqbn.startsWith('esp32:');
    const me = turn, on = () => me === turn, say = (text: string) => on() && c.tell('debug', { state: 'wait', text }), fail = (text: string) => { if (on()) stopDebug(), c.tell('debug', { state: 'off', error: text }); return { ok: false, text }; };
    say('Compilation pour le débogueur');
    const v = await c.verify(fqbn, { debug: true, sends: true });
    if (!on()) return;
    if (!v?.ok) return on() && stopDebug(), v;
    const dir = c.buildDir(fqbn, true), info = await infoOf(fqbn, [...(okPort(port) ? ['-p', port] : []), ...(probeId ? ['-P', probeId] : []), '--input-dir', dir]), elf = path.join(dir, path.basename(c.folder()!) + '.ino.elf');
    const s = info.server_configuration;
    if (!info.toolchain_path || !s?.path || !s.scripts?.length) return fail(`Cette carte ne peut pas être déboguée ici${info.error ? ' : ' + info.error : ''}.`);
    if (s.scripts.some((x: string) => x.includes('{'))) return fail('Choisis d’abord la sonde branchée à la carte.'); // a name left to fill
    say('Lecture du programme');
    const g = (gdb = new Gdb(path.join(info.toolchain_path, info.toolchain_prefix + '-gdb'), [elf], (x) => void stopped(x), () => { if (!quietStop) c.tell('debug', { state: 'running' }); }, (why) => { if (gdb === g) fail('Le débogueur s’est arrêté. ' + why.trim().split('\n').pop()); }));
    for (const x of ['mi-async on', 'trust-readonly-sections on', 'backtrace limit 12', 'print elements 80', 'breakpoint pending off']) await g.cmd('-gdb-set ' + x);
    // reading the names of the system takes a few seconds: during the sending, not at the first stop
    const warm = (async () => { for (const x of ['vPortTaskWrapper', 'loopTask', 'println']) await g.cmd('info scope ' + x, 60000); })();
    const testing = process.env.BLOCS_GDB; // the tests: a simulated board
    const byUsb = okPort(port);
    if (!testing) {
      if (byUsb) {
        say('Envoi sur la carte');
        const back = c.freePort(), r = await c.tracked(fqbn, (h, b) => c.cli(['upload', '-p', port, '--fqbn', fqbn, '--input-dir', dir, c.folder()!], h, undefined, b), { port });
        back();
        if (!r.ok) return fail(explainFix(r.out + r.err)?.text ?? 'L’envoi a échoué : ' + last(r));
        if (!on()) return;
      }
      say('Connexion à la carte');
      const args = ['-s', s.scripts_dir, ...s.scripts.flatMap((f: string) => ['-f', f]), '-c', 'gdb_port 3333', '-c', 'telnet_port disabled', '-c', 'tcl_port disabled'];
      const text = await new Promise<string>((done) => {
        let out = '';
        const p = (probe = spawn(s.path, args, { windowsHide: true })), hear = (d: Buffer) => { out += d; if (/Listening on port 3333/.test(out)) done(out); };
        p.stdout!.on('data', hear), p.stderr!.on('data', hear);
        p.on('error', (e) => done(out + e.message)), p.on('close', () => { done(out); if (probe === p && gdb) fail('La carte s’est déconnectée du débogueur.'); });
        setTimeout(() => done(out), 15000);
      });
      if (!on()) return;
      if (!/Listening on port 3333/.test(text)) return fail(whyNoProbe(text, arm));
    }
    await warm;
    if (!on()) return;
    quietStop = true;
    if (!(await g.cmd('-target-select extended-remote localhost:' + (testing ?? 3333), 20000)).ok) return (quietStop = false), fail(whyNoProbe('', arm));
    if (!testing) {
      await g.cmd('monitor reset halt');
      // no USB cable: the probe writes the program itself, and leaves the bootloader as it is
      if (!byUsb) {
        say('Envoi par la sonde');
        const r = await g.cmd('-target-download', 90000);
        if (!r.ok) return (quietStop = false), fail('La sonde n’a pas pu écrire le programme : ' + (r.data?.msg ?? ''));
        await g.cmd('monitor reset halt');
      }
      await g.cmd('maintenance flush register-cache');
    }
    await setBreaks();
    quietStop = false;
    await g.cmd('-exec-continue');
    return { ok: true, sizes: v.sizes, diags: v.diags, text: v.text };
  }

  return {
    seed, unseed, stopDebug, full, installLib, givenLibs: () => given().libs ?? [], examplesOf: loadExamples,
    esptool,
    dataDir: async () => (await places()).data,
    calls: {
      ...fileCalls,
      options: async (base: string, port?: string) => parseOptions((await c.cli(['board', 'details', '--fqbn', baseOf(base), '--json'])).out || '{}', full(base), seen.get(port ?? '')),
      fqbn: (base: string) => full(base),
      setOptions: (base: string, o: Record<string, string>) => {
        const f = withOpts(base, o);
        c.put('board:' + c.folder(), f), c.put('options', { ...(c.get('options') ?? {}), [baseOf(base)]: f.split(':')[3] ?? '' });
        return f;
      },
      readBoard: async (port: string, usb?: boolean) => {
        if (!okPort(port)) throw new Error('Branche d’abord la carte.');
        const back = c.freePort(), r = await run(await esptool(), ['--port', port, '--connect-attempts', '3', 'flash_id']).finally(back);
        const s = { ...readBoard(r.out + r.err), usb };
        if (!s.chip) throw new Error(explainFix(r.out + r.err)?.text ?? 'La carte n’a pas répondu : ' + last(r));
        seen.set(port, s);
        return s;
      },
      /* rescue */
      erase: async (port: string) => {
        if (!okPort(port)) throw new Error('Branche d’abord la carte.');
        const back = c.freePort(), r = await run(await esptool(), ['--port', port, 'erase_flash']).finally(back);
        return r.ok ? { ok: true } : { ok: false, text: explainFix(r.out + r.err)?.text ?? last(r) };
      },
      programmers: programmersOf, debugWays,
      /** Straight into the chip, through its programming pins: it no longer has its bootloader, the program starts at once. */
      sendProg: async (fqbn: string, programmer: string, port?: string) => {
        if (!/^[\w-]+$/.test(programmer)) throw new Error('Programmateur inconnu.');
        const v = await c.verify(fqbn, { sends: true });
        if (!v?.ok) return v;
        const back = c.freePort(), r = await c.tracked(fqbn, (h, b) => c.cli(['upload', '-P', programmer, ...(okPort(port) ? ['-p', port] : []), '--fqbn', fqbn, '--input-dir', c.buildDir(fqbn), '--verbose', c.folder()!], h, undefined, b), { port: okPort(port) ? port : undefined, programmer: true });
        back();
        const t = r.out + r.err;
        return { ...v, ok: r.ok, sent: r.ok, text: t, why: r.ok ? '' : whyNoProgrammer(t) || explainFix(t)?.text || last(r) };
      },
      bootloader: async (fqbn: string, programmer: string, port?: string) => {
        if (!/^[\w-]+$/.test(programmer)) throw new Error('Programmateur inconnu.');
        const back = c.freePort(), r = await c.cli(['burn-bootloader', '--fqbn', full(fqbn), '-P', programmer, ...(okPort(port) ? ['-p', port] : [])], (t) => c.tell('output', { text: t })).finally(back);
        return r.ok ? { ok: true } : { ok: false, text: /not in sync|programmer is not responding|initialization failed|signature/i.test(r.out + r.err) ? 'La carte à réparer ne répond pas à l’autre : vérifie les 6 fils, et que l’autre carte a bien reçu le programme « ArduinoISP ».' : last(r) };
      },
      /* compiled files */
      saveBin: async (fqbn: string) => {
        const v = await c.verify(fqbn);
        if (!v?.ok) return v;
        const dir = c.buildDir(fqbn), name = path.basename(c.folder()!), avr = fqbn.startsWith('arduino:avr'), from = [avr ? '.ino.hex' : '.ino.merged.bin', '.ino.bin', '.ino.hex', '.ino.uf2'].map((e) => path.join(dir, name + e)).find((f) => fs.existsSync(f));
        if (!from) throw new Error('Cette carte ne donne pas de fichier .bin ou .hex.');
        const ext = path.extname(from).slice(1), to = await c.save(`${name}-${fqbn.split(':')[2]}.${ext}`, ext, 'Programme compilé');
        if (to) fs.copyFileSync(from, to);
        return { ...v, saved: to && path.basename(to) };
      },
      sendBin: async (fqbn: string, port: string) => {
        if (!okPort(port)) throw new Error('Aucune carte trouvée : branche-la en USB.');
        const f = await c.pick('Programme compilé', ['bin', 'hex']);
        if (!f) return;
        const bin = whatIs(f, fs.readFileSync(f)), no = notFor(bin, fqbn);
        if (no) throw new Error(no);
        const back = c.freePort(), esp = bin.kind !== 'hex' ? await esptool() : '';
        const r = await c.tracked(fqbn, (h, b) => (esp ? run(esp, ['--port', port, '--baud', '460800', 'write_flash', bin.kind === 'app' ? '0x10000' : '0x0', f], h, b) : c.cli(['upload', '-p', port, '--fqbn', full(fqbn), '--input-file', f, '--verbose'], h, undefined, b)), { port, file: true }).finally(back);
        return { ok: r.ok, sent: r.ok, text: r.out + r.err, why: r.ok ? '' : explainFix(r.out + r.err)?.text ?? '', name: path.basename(f) };
      },
      /* examples */
      examples: async () => (await loadExamples()).map(({ dir, ...e }) => e),
      openExample: (id: string) => {
        const e = examples.find((x) => x.id === id);
        if (!e) throw new Error('Exemple introuvable.');
        const all: Record<string, string> = {};
        for (const f of fs.readdirSync(e.dir)) if (/\.(ino|h|hpp|c|cpp|txt|csv)$/i.test(f) && fs.statSync(path.join(e.dir, f)).isFile()) all[f] = fs.readFileSync(path.join(e.dir, f), 'utf8');
        c.open(c.newProject(e.name, all, fs.existsSync(path.join(e.dir, e.name + '.ino')) ? e.name + '.ino' : Object.keys(all).find((f) => /\.ino$/i.test(f))!));
      },
      exampleText: (id: string) => { const e = examples.find((x) => x.id === id), f = e && (fs.readdirSync(e.dir).includes(e.name + '.ino') ? e.name + '.ino' : fs.readdirSync(e.dir).find((x) => /\.ino$/i.test(x))); return f ? fs.readFileSync(path.join(e!.dir, f), 'utf8').slice(0, 20000) : ''; },
      zipLib: async (f?: string) => {
        const p = f ?? (await c.pick('Bibliothèque', ['zip']));
        if (!p) return;
        if (!/\.zip$/i.test(p) || !fs.existsSync(p)) throw new Error('Il faut un fichier .zip.');
        const { user } = await places(), before = new Set(fs.existsSync(path.join(user, 'libraries')) ? fs.readdirSync(path.join(user, 'libraries')) : []), r = await zip(p);
        c.libsChanged();
        const now = r.ok ? fs.readdirSync(path.join(user, 'libraries')).find((x) => !before.has(x)) : undefined;
        return r.ok ? { ok: true, name: now ?? path.basename(p, '.zip') } : { ok: false, text: /already installed/i.test(r.err) ? 'elle est déjà installée' : /supported archive/i.test(r.err) ? 'ce fichier .zip est abîmé' : /not valid|no valid|not a valid|cannot find|library.properties/i.test(r.err) ? 'ce fichier n’est pas une bibliothèque Arduino' : last(r) };
      },
      /* the Arduino IDE */
      ide: () => ofIde(c.home, c.documents),
      /* complete project */
      savePack: async (fqbn: string) => {
        const folder = c.folder()!, name = path.basename(folder), v = await c.verify(fqbn, { fresh: true }), files: Record<string, string> = {};
        for (const f of c.files()) files[f] = fs.readFileSync(path.join(folder, f), 'utf8');
        const libs: Lib[] = [];
        for (const l of (v?.libs ?? []) as { name: string; version: string; dir: string }[]) {
          const known = (json((await c.cli(['lib', 'search', l.name, '--names', '--json'])).out).libraries ?? []).some((x: any) => x.name === l.name);
          libs.push({ name: l.name, version: l.version, ...(known ? {} : { files: folderIn(l.dir) }) });
        }
        const id = fqbn.split(':').slice(0, 2).join(':'), core = (json((await c.cli(['core', 'list', '--json'])).out).platforms ?? []).find((p: any) => p.id === id);
        const studio: Studio = { files, main: name + '.ino', fqbn, libs, core: core && { id, version: core.installed_version, urls: id.startsWith('arduino:') ? [] : (c.setting('urls') as string[]) } };
        const to = await c.save(name + '-complet.blocs', 'blocs', 'Projet complet');
        if (!to) return v;
        const blocs = path.join(folder, 'blocs.json');
        fs.writeFileSync(to, makePack(fs.existsSync(blocs) ? json(fs.readFileSync(blocs, 'utf8'), undefined) : undefined, studio));
        return { ...v, saved: path.basename(to), count: libs.length, compiled: !!v?.ok, wifi: OTA_FILE in files };
      },
      installPack: async (want: { core?: string; libs: Lib[] }) => {
        const bad: string[] = [], { user } = await places();
        for (const l of want.libs) {
          if (l.files && Object.keys(l.files).length) {
            const dir = path.join(user, 'libraries', l.name.replace(/[^\w.-]+/g, '_'));
            if (!fs.existsSync(dir)) for (const [n, b] of Object.entries(l.files)) { const f = path.join(dir, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b, 'base64')); }
          } else if (!/^[\w .+()&-]+$/.test(l.name) || !(await installLib(l.version ? `${l.name}@${l.version}` : l.name)).ok) bad.push(l.name);
        }
        c.libsChanged();
        return { bad };
      },
      /* Wi-Fi */
      otaOf: () => { const f = path.join(c.folder()!, OTA_FILE), t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', v = (k: string) => { const m = new RegExp(`^#define ENVOI_${k} (".*")$`, 'm').exec(t); return m ? json(m[1], '') : ''; }; return { on: !!t, ssid: v('RESEAU'), key: v('CLE'), name: v('NOM'), password: v('MOT_DE_PASSE'), own: c.files().some((x) => x !== OTA_FILE && /ArduinoOTA/.test(fs.readFileSync(path.join(c.folder()!, x), 'utf8'))), address: c.get('ota:' + c.folder())?.address ?? '', pass: c.get('ota:' + c.folder())?.password ?? '' }; },
      otaSet: (o: { ssid: string; key: string; name: string; password: string } | null) => {
        const f = path.join(c.folder()!, OTA_FILE);
        if (!o) return fs.rmSync(f, { force: true }), c.files();
        const [ssid, key, name, password] = [o.ssid, o.key, o.name, o.password].map((x) => String(x ?? '').replace(/[\x00-\x1f]/g, '').slice(0, 64));
        fs.writeFileSync(f, otaCode(ssid, key, name.normalize('NFD').replace(/[^\w-]/g, '').slice(0, 30) || 'ma-carte', password));
        return c.files();
      },
      otaSend: async (fqbn: string, address: string, password: string) => {
        if (!okHost(address)) throw new Error('Adresse incorrecte : par exemple 192.168.1.42.');
        if (!fqbn.startsWith('esp32:')) throw new Error('L’envoi par Wi-Fi depuis cette page est pour les ESP32.');
        const t = c.texts(), dir = c.folder()!, v = await c.verify(fqbn, { sends: true });
        if (!v?.ok) return v;
        const home = path.join((await places()).data, 'packages', 'esp32', 'hardware', 'esp32'), tool = path.join(home, newest(home) ?? '', 'tools', WIN ? 'espota.exe' : 'espota.py');
        if (!fs.existsSync(tool)) throw new Error('L’outil d’envoi par Wi-Fi manque : mets à jour « ESP32 » dans la page Cartes.');
        const args = otaArgs(address, 3232, password, path.join(c.buildDir(fqbn), path.basename(c.folder()!) + '.ino.bin'));
        const r = await c.tracked(fqbn, (h, b) => (WIN ? run(tool, args, h, b) : run('python3', [tool, ...args], h, b)), { kind: 'wifi' });
        if (r.ok) c.put('ota:' + c.folder(), { address, password }), c.sent(dir, fqbn, t, path.join(c.buildDir(fqbn), path.basename(dir) + '.ino.elf'));
        return { ...v, ok: r.ok, sent: r.ok, text: (r.out + r.err).split(password || '\0').join('•••'), why: r.ok ? '' : otaWhy(r.out + r.err).replace(/ Le détail.*/, '') };
      },
      /* debugger */
      debug, debugStop: stopDebug,
      debugBreaks: async (l: { file: string; line: number }[]) => { breaks = l.filter((b) => c.files().includes(b.file) && Number.isInteger(b.line)).slice(0, 20); await paused(setBreaks); },
      debugNames: (l: string[], w: string[]) => { names = l.filter((x) => /^\w+$/.test(x)).slice(0, 60); watches = w.map(String).slice(0, 20); },
      debugDo: async (what: string) => {
        const g = gdb;
        if (!g) return;
        if (what === 'pause') return void (await g.cmd('-exec-interrupt'));
        if (g.running) return;
        if (what === 'refresh') return show({ reason: '' });
        if (what === 'restart') { quietStop = true; await g.cmd('monitor reset halt'), await g.cmd('maintenance flush register-cache'); quietStop = false; return void (await g.cmd('-exec-continue')); }
        const x = ({ continue: '-exec-continue', next: '-exec-next', step: '-exec-step', finish: '-exec-finish' } as Record<string, string>)[what];
        if (!x) return;
        stepping = what === 'continue' ? '' : what as 'next', hops = 0, leaving = false;
        const r = await g.cmd(x);
        if (!r.ok) (stepping = ''), c.tell('toast', { level: 'warn', text: 'Impossible ici : ' + r.data.msg });
      },
      debugSet: async (name: string, v: string) => {
        if (!gdb || gdb.running) return;
        if (!/^[\w.\[\]]+$/.test(name) || !/^(-?[\w.]+|'.')$/.test(v)) throw new Error('Valeur incorrecte : un nombre, par exemple 12 ou 3.5.');
        const r = await gdb.cmd(`-gdb-set var ${name}=${v}`);
        if (!r.ok) throw new Error('Valeur refusée : ' + r.data.msg);
        await show({ reason: '' });
      },
    },
    /** A project that carries its files, opened as a new project. What is missing is told to the window. */
    openPack: async (project: any, name: string): Promise<boolean> => {
      const s = readPack(project);
      if (!s) return false;
      const { studio: _, ...blocs } = project, dir = c.newProject(name, { ...s.files, ...(blocs.workspace?.blocks ? { 'blocs.json': JSON.stringify(blocs) } : {}) }, s.main);
      if (s.fqbn) c.put('board:' + dir, s.fqbn);
      c.open(dir);
      const cores = json((await c.cli(['core', 'list', '--json'])).out).platforms ?? [], libs = new Map<string, string>((json((await c.cli(['lib', 'list', '--json'])).out).installed_libraries ?? []).map((x: any) => [x.library.name, x.library.version]));
      const m = missing(s, cores.find((p: any) => p.id === s.core?.id)?.installed_version, libs);
      const urls = (s.core?.urls ?? []).filter((u) => m.core && !(c.setting('urls') as string[]).includes(u));
      if (m.core || m.libs.length || m.other.length) c.tell('pack', { ...m, urls });
      return true;
    },
  };
}
/** What the programmer says when it fails, in plain words. */
export function whyNoProgrammer(t: string): string {
  if (/could not find USB|no device found|unable to open programmer|did not find any USB|usbdev_open|unable to find a matching CMSIS-DAP|No J-Link|port_open|can't open device/i.test(t)) return 'Le programmateur n’est pas trouvé : vérifie son câble USB, et son pilote dans Windows.';
  if (/signature/i.test(t) && /expected|0x000000|doesn't match/i.test(t)) return 'Le programmateur répond, mais pas la puce attendue : vérifie les 6 fils, l’alimentation et le modèle de carte choisi.';
  if (/not in sync|programmer is not responding|initialization failed|rc=-1|target .*not (responding|examined)|cannot read IDR/i.test(t)) return 'La carte ne répond pas au programmateur : vérifie les fils et l’alimentation. Une carte Arduino utilisée comme programmateur doit d’abord recevoir « ArduinoISP ».';
  return '';
}
/** The files of a library that cannot be downloaded, 3 MB at most. */
function folderIn(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  let left = 3 << 20;
  const look = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!/^(\.git|examples|extras|docs)$/.test(e.name)) look(p); } else if (e.isFile() && (left -= fs.statSync(p).size) > 0) out[path.relative(dir, p).split(path.sep).join('/')] = fs.readFileSync(p).toString('base64');
    }
  };
  if (fs.existsSync(dir)) look(dir);
  return left > 0 ? out : {};
}
/** Beside the program, never in it: a small task of its own accepts the programs sent by Wi-Fi, even when loop() is busy. */
export const otaCode = (ssid: string, key: string, name: string, password: string) => `// Écrit par Arduino IDE ++ : ta carte accepte les programmes par Wi-Fi.
// Ce fichier travaille tout seul, à côté de ton programme. Pour l'enlever : Outils > Envoi par Wi-Fi.
#define ENVOI_RESEAU ${JSON.stringify(ssid)}
#define ENVOI_CLE ${JSON.stringify(key)}
#define ENVOI_NOM ${JSON.stringify(name)}
#define ENVOI_MOT_DE_PASSE ${JSON.stringify(password)}

#ifdef ESP32
#include <Arduino.h>
#include <WiFi.h>
#include <ArduinoOTA.h>

static void envoiWifi(void *) {
  delay(3000); // ton programme d'abord : s'il se connecte lui-même au Wi-Fi, sa connexion est gardée
  if (!(WiFi.getMode() & WIFI_MODE_STA)) {
    WiFi.mode(WiFi.getMode() == WIFI_MODE_NULL ? WIFI_MODE_STA : WIFI_MODE_APSTA);
    WiFi.begin(ENVOI_RESEAU, ENVOI_CLE);
  }
  while (WiFi.status() != WL_CONNECTED) delay(200);
  ArduinoOTA.setHostname(ENVOI_NOM);
  if (sizeof(ENVOI_MOT_DE_PASSE) > 1) ArduinoOTA.setPassword(ENVOI_MOT_DE_PASSE);
  ArduinoOTA.begin();
  Serial.printf("Envoi par Wi-Fi pret : %s\\n", WiFi.localIP().toString().c_str());
  for (;;) {
    ArduinoOTA.handle();
    delay(20);
  }
}
// appelée par la carte juste avant setup()
extern "C" void init() {
  xTaskCreate(envoiWifi, "envoiWifi", 8192, NULL, 1, NULL);
}
#endif
`;
