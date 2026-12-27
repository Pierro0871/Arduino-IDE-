/* What the boards and the projects exchange with the Internet: the certificates and the Wi-Fi program of the official boards, the projects of Arduino Cloud. */
import { spawn, type ChildProcess } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { CERT_BOARDS } from './certs';
import { noSecrets } from './pack';
import { readZip, sketchIn, writeZip } from './zip';

const VERSION = '2.4.1', FROM = `https://github.com/arduino/arduino-fwuploader/releases/download/${VERSION}/arduino-fwuploader_${VERSION}_`;
const WIN = process.platform === 'win32', EXE = 'arduino-fwuploader' + (WIN ? '.exe' : '');
const ZIP = { url: FROM + 'Windows_64bit.zip', sha: '6fc728f8b9edb42eaf80e375abd07624396dbe218d91364116a761ae733fee59' };

type Run = { ok: boolean; out: string; err: string };
export interface OnlineCtx {
  dir: string; // where the tool is kept
  downloads: string;
  home: string;
  fetch(url: string): Promise<Response>;
  tell(kind: string, d?: unknown): void;
  freePort(): () => void;
  folder(): string | undefined;
  texts(): Record<string, string>;
  newProject(name: string, files: Record<string, string>, main: string): string;
  open(dir: string): void;
  show(file: string): void;
  pick(label: string, ext: string[]): Promise<string | undefined>;
}
const okPort = (p: unknown): p is string => typeof p === 'string' && /^[\w./:-]{2,80}$/.test(p) && !p.startsWith('-');
/** « https://api.meteo.fr/v1 » or « api.meteo.fr:8443 » → « api.meteo.fr:443 », « api.meteo.fr:8443 ». Undefined: not a site. */
export function siteOf(t: string): string | undefined {
  const m = /^(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,})(?::(\d{1,5}))?(?:[/?#].*)?$/i.exec(t.trim());
  return m && Number(m[2] ?? 443) < 65536 && Number(m[2] ?? 443) > 0 ? `${m[1].toLowerCase()}:${m[2] ?? 443}` : undefined;
}
const FILE = /\.(h|hpp|c|cpp|ino|txt|json|csv|html?|css|js|bmp|jpe?g|png|gif|wav|mp3|bin|local|ino)$/i;
/** The sites a program talks to: its https:// addresses, and the names alone (« api.meteo.fr »). */
export function sitesIn(code: string): string[] {
  const l = new Set<string>();
  for (const m of code.replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/"([^"\\\s]{4,300})"/g)) {
    if (/^http:/i.test(m[1]) || (!/^https:/i.test(m[1]) && (FILE.test(m[1]) || m[1].includes('/')))) continue;
    const s = siteOf(m[1]);
    if (s && !/^(www\.)?(pool\.ntp|time\.)|ntp/.test(s)) l.add(s);
  }
  return [...l];
}
/** What arduino-fwuploader says when it fails, in plain words. */
export function whyNoFw(t: string): string {
  if (/no such host|lookup .*(fail|no such)|dial tcp|i\/o timeout|x509|tls:/i.test(t) && !/opening port/i.test(t)) return 'Ce site ne répond pas en sécurisé (https) : vérifie son adresse et Internet.';
  if (/opening port|open(ing)? .*port|port (is )?busy|access is denied|permission denied/i.test(t)) return 'Le port ne s’ouvre pas : ferme les autres logiciels qui l’utilisent, puis débranche et rebranche la carte.';
  if (/no upload port|port not found|cannot find|no device/i.test(t)) return 'La carte n’est pas trouvée. Appuie deux fois vite sur son bouton RESET, puis réessaie.';
  return '';
}
const lastLine = (r: Run) => (r.err || r.out).replace(/\x1b\[[\d;]*m/g, '').trim().split('\n').filter(Boolean).pop() ?? '';
/** The names and passwords stay on this computer: Arduino Cloud asks for them on its page. */
export const forCloud = (name: string, text: string) => (/^arduino_secrets\.h$/i.test(name) ? text.replace(/^(\s*#define\s+\w+\s+)".*"/gm, '$1""') : noSecrets(name, text));

export function makeOnline(c: OnlineCtx) {
  let child: ChildProcess | undefined;
  const run = (exe: string, args: string[], heard?: (t: string) => void) => new Promise<Run>((done) => {
    let out = '', err = '';
    const p = (child = spawn(exe, args, { windowsHide: true }));
    p.stdout!.setEncoding('utf8').on('data', (d) => ((out += d), heard?.(d)));
    p.stderr!.setEncoding('utf8').on('data', (d) => ((err += d), heard?.(d)));
    p.on('error', (e) => done({ ok: false, out, err: err + e.message }));
    p.on('close', (k) => ((child = undefined), done({ ok: k === 0, out, err })));
  });
  /** The official tool, taken from Arduino the first time (10 MB) and checked. */
  async function tool(): Promise<string> {
    if (process.env.BLOCS_FWU) return process.env.BLOCS_FWU;
    const exe = path.join(c.dir, `arduino-fwuploader-${VERSION}`, EXE);
    if (fs.existsSync(exe)) return exe;
    if (!WIN) throw new Error('L’outil d’Arduino pour les certificats n’est prévu ici que pour Windows.');
    c.tell('fw', { text: 'Téléchargement de l’outil d’Arduino, une seule fois' });
    const r = await c.fetch(ZIP.url).catch(() => undefined);
    if (!r?.ok) throw new Error('L’outil d’Arduino n’a pas pu être téléchargé : vérifie Internet.');
    const b = Buffer.from(await r.arrayBuffer());
    if (crypto.createHash('sha256').update(b).digest('hex') !== ZIP.sha) throw new Error('L’outil d’Arduino reçu n’est pas le bon : rien n’a été gardé. Réessaie plus tard.');
    const f = readZip(b).find((x) => x.name.split('/').pop() === EXE);
    if (!f) throw new Error('L’outil d’Arduino est introuvable dans le fichier reçu.');
    fs.mkdirSync(path.dirname(exe), { recursive: true });
    fs.writeFileSync(exe + '.partiel', f.read()), fs.renameSync(exe + '.partiel', exe);
    return exe;
  }
  const boardOf = (fqbn: string) => { const b = fqbn.split(':').slice(0, 3).join(':'); if (!CERT_BOARDS[b]) throw new Error('Cette carte n’a pas de mémoire pour les certificats.'); return b; };
  async function flash(args: string[], fqbn: string, port: string, text: string) {
    const b = boardOf(fqbn);
    if (!okPort(port)) throw new Error('Choisis d’abord le port de la carte.');
    if (child) throw new Error('Attends la fin de ce qui est en cours.');
    const exe = await tool(), back = c.freePort();
    c.tell('fw', { text });
    try {
      const r = await run(exe, [args[0], 'flash', '-b', b, '-a', port, ...args.slice(1)]);
      return { ok: r.ok, why: r.ok ? '' : whyNoFw(r.out + r.err) || lastLine(r) };
    } finally { back(); }
  }
  /** The last projects taken from Arduino Cloud: they are .zip or .ino files in the downloads. */
  function fromCloud() {
    if (!fs.existsSync(c.downloads)) return [];
    const l = fs.readdirSync(c.downloads).filter((n) => /\.(zip|ino)$/i.test(n) && !n.includes('-pour-cloud')).map((n) => ({ n, file: path.join(c.downloads, n) })).map((x) => ({ ...x, s: fs.statSync(x.file) })).filter((x) => x.s.isFile() && x.s.size < 20e6).sort((a, b) => b.s.mtimeMs - a.s.mtimeMs).slice(0, 40);
    return l.flatMap(({ n, file, s }) => {
      if (/\.ino$/i.test(n)) return [{ file, name: n.slice(0, -4), at: s.mtimeMs, files: 1 }];
      try { const p = sketchIn(readZip(fs.readFileSync(file))); return p ? [{ file, name: p.name, at: s.mtimeMs, files: p.files.length }] : []; } catch { return []; }
    }).slice(0, 12);
  }
  /** A .zip that holds a program: opened as a new project. False: it is something else (a library). */
  function openZip(file: string): boolean {
    const p = sketchIn(readZip(fs.readFileSync(file)));
    if (!p) return false;
    const files: Record<string, string> = {}, left: string[] = [];
    for (const f of p.files) {
      const n = f.name.split('/').pop()!;
      if (n === 'sketch.json' || n.startsWith('.')) continue; // a note of the Cloud for itself
      if (/^[^<>:"|?*\x00-\x1f]+\.(ino|pde|h|hpp|hh|c|cpp|cc|cxx|S|txt|md|adoc|json|csv|yaml|yml)$/i.test(n) && f.size < 5e6) files[n] = f.read().toString('utf8');
      else left.push(n);
    }
    c.open(c.newProject(p.name.replace(/_copy$/, ''), files, p.main));
    c.tell('toast', { level: left.length ? 'warn' : 'info', text: `« ${p.name} » est ouvert comme nouveau projet.` + (left.length ? ` Laissé de côté : ${left.join(', ')}.` : '') });
    return true;
  }
  /** Folders that Windows keeps the same on several computers. */
  const synced = () => ([['OneDrive', process.env.OneDrive ?? path.join(c.home, 'OneDrive')], ['Google Drive', path.join(c.home, 'Google Drive')], ['Google Drive', 'G:\\Mon Drive'], ['Google Drive', 'G:\\My Drive'], ['Dropbox', path.join(c.home, 'Dropbox')]] as const).filter(([, d]) => d && path.isAbsolute(d) && fs.existsSync(d)).map(([name, dir]) => ({ name, dir: path.join(dir, 'Arduino IDE ++') }));
  return {
    openZip,
    calls: {
      certSites: () => sitesIn(Object.values(c.texts()).join('\n')),
      certSend: (fqbn: string, port: string, sites: string[]) => {
        const l = [...new Set((Array.isArray(sites) ? sites : []).map((s) => siteOf(String(s))))];
        if (!l.length || l.some((s) => !s)) throw new Error('Adresse de site incorrecte. Exemple : api.meteo.fr');
        return flash(['certificates', ...l.flatMap((s) => ['-u', s!])], fqbn, port, l.length > 1 ? `Envoi des ${l.length} certificats dans la carte` : 'Envoi du certificat dans la carte');
      },
      wifiProgram: (fqbn: string, port: string) => flash(['firmware'], fqbn, port, 'Mise à jour du programme Wi-Fi de la carte'),
      cloudList: () => ({ list: fromCloud(), synced: synced() }),
      cloudOpen: async (file?: string) => {
        const f = file ?? (await c.pick('Projet Arduino', ['zip', 'ino']));
        if (!f) return false;
        if (!/\.(zip|ino)$/i.test(f)) throw new Error('Il faut un fichier .zip ou .ino.');
        if (/\.ino$/i.test(f)) { const n = path.basename(f); return c.open(c.newProject(n.slice(0, -4), { [n]: fs.readFileSync(f, 'utf8') }, n)), true; }
        if (!openZip(f)) throw new Error('Ce fichier ne contient pas de programme Arduino.');
        return true;
      },
      /** The project in a .zip of the downloads, ready for the « Import » of Arduino Cloud. */
      cloudSave: () => {
        const dir = c.folder();
        if (!dir) throw new Error('Ouvre d’abord un projet.');
        // the .zip must not have the name of the program: the page of Arduino refuses it
        const name = path.basename(dir), texts = c.texts(), out = path.join(c.downloads, `${name}-pour-cloud.zip`);
        fs.mkdirSync(c.downloads, { recursive: true });
        fs.writeFileSync(out, writeZip(Object.entries(texts).map(([n, t]) => [`${name}/${n}`, Buffer.from(forCloud(n, t), 'utf8')])));
        c.show(out);
        return { file: path.basename(out), long: name.length > 32, secret: Object.entries(texts).some(([n, t]) => /(pass|passe|pwd|cle|key|token)\w*\s*(\[\])?\s*=\s*"[^"]{3,}"|\.begin\(\s*"[^"]+"\s*,\s*"[^"]{3,}"/i.test(forCloud(n, t))) };
      },
    } as Record<string, (...a: any[]) => unknown>,
  };
}
