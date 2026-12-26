/* « Compilation plus rapide »: what is compiled for a project serves for the next ones. */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/** The mark of everything that counts in the folder of a project. */
export function hashOf(dir: string): string {
  const h = crypto.createHash('sha1');
  const look = (d: string, deep: number) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.name.startsWith('.') || /\.blocs$|^blocs\.json$|^build$/.test(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (deep) look(p, deep - 1); } else if (e.isFile()) h.update(p).update(fs.statSync(p).size > 4e6 ? String(fs.statSync(p).mtimeMs) : fs.readFileSync(p));
    }
  };
  look(dir, 3);
  return h.digest('hex');
}
const optionsOf = (dir: string) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'build.options.json'), 'utf8')); } catch { return undefined; } };

/** Starts the folder of a new project from the last one compiled for the same board: its core and its libraries do not need compiling again.
 *  arduino-cli compares the paths written in the files: the name of the folder (12 characters of its own) is changed everywhere. */
export function adopt(root: string, to: string, sketch: string, fqbn: string, debug: boolean): boolean {
  if (!fs.existsSync(root)) return false;
  const flags = debug ? /-Og/ : /^(?!.*-Og)/;
  const from = fs.readdirSync(root).filter((x) => /^[0-9a-f]{12}$/.test(x) && x !== path.basename(to)).map((x) => path.join(root, x)).filter((d) => {
    const o = optionsOf(d);
    return o?.fqbn === fqbn && flags.test(o['compiler.optimization_flags'] ?? '') && fs.existsSync(path.join(d, 'core'));
  }).map((d) => ({ d, at: fs.statSync(path.join(d, 'build.options.json')).mtimeMs, n: fs.existsSync(path.join(d, 'libraries')) ? fs.readdirSync(path.join(d, 'libraries')).length : 0 })).sort((a, b) => b.n - a.n || b.at - a.at)[0]?.d;
  if (!from) return false;
  try {
    const a = path.basename(from), b = path.basename(to), project = path.basename(optionsOf(from).sketchLocation.replace(/\\/g, '/'));
    fs.cpSync(from, to, { recursive: true, preserveTimestamps: true, filter: (s) => { const r = path.relative(from, s); return r !== 'sketch' && !r.startsWith(project + '.ino'); } });
    const look = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) look(p);
        else if (/\.(d|cache|json|txt)$/.test(e.name)) {
          const t = fs.readFileSync(p, 'latin1');
          if (!t.includes(a)) continue;
          const { atime, mtime } = fs.statSync(p);
          fs.writeFileSync(p, t.split(a).join(b), 'latin1');
          fs.utimesSync(p, atime, mtime);
        }
      }
    };
    look(to);
    fs.writeFileSync(path.join(to, 'build.options.json'), JSON.stringify({ ...optionsOf(to), sketchLocation: sketch }, null, 2));
    return true;
  } catch {
    fs.rmSync(to, { recursive: true, force: true }); // from nothing, as before
    return false;
  }
}
/** Only the last ones are kept: an ESP32 takes 20 to 50 MB. */
export function prune(root: string, keep: number) {
  if (!fs.existsSync(root)) return;
  const l = fs.readdirSync(root).filter((x) => /^[0-9a-f]{12}$/.test(x)).map((x) => ({ d: path.join(root, x), at: fs.statSync(path.join(root, x)).mtimeMs })).sort((a, b) => b.at - a.at);
  for (const x of l.slice(keep)) fs.rmSync(x.d, { recursive: true, force: true });
}
