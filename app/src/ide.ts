/* « Reprendre mes projets de l'IDE »: what the Arduino IDE keeps, read without moving anything. */
import * as fs from 'fs';
import * as path from 'path';

/** The two things we need of arduino-cli.yaml: the folder of the sketches, the addresses of the other boards. */
export function readYaml(text: string): { user?: string; urls: string[] } {
  const clean = (s: string) => { const t = s.trim(); return /^"/.test(t) ? (() => { try { return JSON.parse(t); } catch { return t.slice(1, -1); } })() : t.replace(/^'(.*)'$/, '$1').replace(/''/g, "'"); };
  const user = /^\s+user:\s*(.+)$/m.exec(text)?.[1], block = /additional_urls:[ \t]*(\[[^\]]*\]|(?:\r?\n\s*-\s*.+)*)/.exec(text)?.[1] ?? '';
  const urls = block.startsWith('[') ? block.slice(1, -1).split(',') : block.split(/\r?\n/).map((l) => l.replace(/^\s*-\s*/, ''));
  return { user: user && clean(user), urls: urls.map(clean).filter((u) => /^https?:\/\/\S+$/.test(u)) };
}
export interface Sketch { dir: string; name: string; at: number }
/** The sketches of a folder: a folder that has a program of its name. The libraries are not projects. */
export function sketchesIn(root: string, deep = 3, max = 500): Sketch[] {
  const out: Sketch[] = [];
  const look = (d: string, left: number) => {
    let l: fs.Dirent[];
    try {
      l = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of l) {
      if (out.length >= max || !e.isDirectory() || /^(libraries|hardware|tools|node_modules|build|\..*)$/i.test(e.name)) continue;
      const dir = path.join(d, e.name), ino = path.join(dir, e.name + '.ino');
      if (fs.existsSync(ino)) out.push({ dir, name: e.name, at: fs.statSync(ino).mtimeMs });
      else if (left > 1) look(dir, left - 1);
    }
  };
  look(root, deep);
  return out.sort((a, b) => b.at - a.at);
}
export function ofIde(home: string, documents: string): { sketches: Sketch[]; urls: string[]; root?: string } {
  let conf: ReturnType<typeof readYaml> = { urls: [] };
  try {
    conf = readYaml(fs.readFileSync(path.join(home, '.arduinoIDE', 'arduino-cli.yaml'), 'utf8'));
  } catch {
    /* no IDE 2 here */
  }
  const root = [conf.user, path.join(documents, 'Arduino')].find((d) => d && fs.existsSync(d));
  return { sketches: root ? sketchesIn(root) : [], urls: conf.urls, root };
}
