/* Boards of the « Cartes » page and symbols of the libraries for the completion: what arduino-cli says, made short. */
import * as fs from 'fs';
import * as path from 'path';

export interface Card { id: string; name: string; by: string; site: string; installed: string; latest: string; versions: string[]; boards: string[] }
const newer = (a: string, b: string) => {
  const x = a.split(/[.-]/), y = b.split(/[.-]/);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = Number(x[i] ?? 0), q = Number(y[i] ?? 0);
    if (Number.isNaN(p) || Number.isNaN(q)) return Number.isNaN(q) && !Number.isNaN(p) ? -1 : Number.isNaN(p) && !Number.isNaN(q) ? 1 : 0;
    if (p !== q) return q - p;
  }
  return 0;
};
export function parseCards(json: string): Card[] {
  return (JSON.parse(json).platforms ?? []).map((p: any): Card => {
    const versions = Object.keys(p.releases ?? {}).sort(newer), latest = p.latest_version || versions[0] || '';
    const r = p.releases?.[p.installed_version] ?? p.releases?.[latest] ?? {};
    return { id: p.id, name: r.name ?? p.id, by: p.maintainer ?? '', site: /^https?:/.test(p.website ?? '') ? p.website : '', installed: p.installed_version ?? '', latest, versions, boards: (r.boards ?? []).map((b: any) => String(b.name)) };
  }).sort((a: Card, b: Card) => Number(!!b.installed) - Number(!!a.installed) || Number(b.by === 'Arduino') - Number(a.by === 'Arduino') || a.name.localeCompare(b.name));
}
/** A line of arduino-cli while it installs → the step and how far (0 to 100, or null). */
export function installStep(line: string): { text: string; percent: number | null } | null {
  const l = line.trim();
  if (!l) return null;
  const pc = /(\d+(?:[.,]\d+)?)\s*%/.exec(l);
  const what = /^([\w:.\-@]+)\s/.exec(l)?.[1] ?? '';
  if (/^Downloading index/i.test(l)) return { text: 'Liste des cartes…', percent: pc ? Number(pc[1].replace(',', '.')) : null };
  if (pc) return { text: `Téléchargement de ${what}`, percent: Number(pc[1].replace(',', '.')) };
  if (/^Installing/i.test(l)) return { text: 'Installation de ' + l.replace(/^Installing( platform)?\s*/i, '').replace(/\.+$/, ''), percent: null };
  return null;
}

export interface Sym { name: string; kind: 'class' | 'method' | 'function' | 'constant'; of?: string; sig?: string; note?: string; from?: string }
/** The names a header gives: classes, their public methods, functions, constants. */
export function symbolsOf(source: string): Sym[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, ''), out: Sym[] = [];
  for (const m of text.matchAll(/^[ \t]*#define[ \t]+([A-Z][A-Z0-9_]{2,})[ \t]+\S/gm)) out.push({ name: m[1], kind: 'constant' });
  for (const m of text.matchAll(/\b(class|struct)\s+(?:[A-Z_]+\s+)?(\w+)\s*(?:final\s*)?(?::[^{;]*)?\{/g)) {
    const name = m[2];
    out.push({ name, kind: 'class' });
    let depth = 1, i = m.index! + m[0].length, open = m[1] === 'struct', from = i, body = '';
    for (; i < text.length && depth; i++) {
      if (text[i] === '{') { if (depth++ === 1) body += text.slice(from, i) + ';'; }
      else if (text[i] === '}') { if (--depth === 1) from = i + 1; else if (!depth) body += text.slice(from, i); }
    }
    for (const line of body.split(/;|(?<=\b(?:public|private|protected)\s*):/)) {
      if (/\b(public)\s*$/.test(line)) open = true;
      else if (/\b(private|protected)\s*$/.test(line)) open = false;
      const f = /^\s*((?:[\w:<>*&,]+\s+)+[*&]?)(\w+)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(line.replace(/\s+/g, ' '));
      if (open && f && !/\b(return|operator|friend|typedef|else)\b/.test(line) && f[2] !== name && !out.some((s) => s.of === name && s.name === f[2]))
        out.push({ name: f[2], kind: 'method', of: name, sig: `(${f[3].trim()})` });
    }
  }
  for (const m of text.matchAll(/^extern\s+(\w+)\s+(\w+)\s*;/gm)) out.push({ name: m[2], kind: 'constant', of: undefined, sig: m[1] });
  return out.slice(0, 1500);
}
/** The headers of a program, looked for in the installed libraries. */
export function headersOf(code: string, dirs: string[]): string[] {
  const want = [...code.matchAll(/^\s*#include\s*[<"]([\w./+-]+\.h(?:pp)?)[>"]/gm)].map((m) => m[1]).slice(0, 30), found: string[] = [];
  for (const h of want)
    for (const d of dirs) {
      const f = [path.join(d, h), path.join(d, 'src', h)].find((x) => fs.existsSync(x));
      if (f) { found.push(f); break; }
    }
  return found;
}
