/* « Mesures gardées »: what the board sends is written on the disk as it comes, for hours or days. One file for each recording:
 * a first line that says what it is, « #name » when a new measure appears, then « ms since the start;value;value… ». Only additions: a power cut loses nothing. */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

export type Row = (number | null)[];
export interface Kept { id: string; start: number; end: number; every: number; count: number; names: string[]; size: number }
const MOST = 500e6, OK = /^\d{12,14}$/;
export class Records {
  constructor(private root: string) {}
  private dir = (project: string) => path.join(this.root, crypto.createHash('sha1').update(project).digest('hex').slice(0, 12));
  private file(project: string, id: string) { if (!OK.test(String(id))) throw new Error('Enregistrement inconnu.'); return path.join(this.dir(project), id + '.txt'); }
  begin(project: string, every: number): string {
    fs.mkdirSync(this.dir(project), { recursive: true });
    let at = Date.now();
    while (fs.existsSync(path.join(this.dir(project), at + '.txt'))) at++;
    fs.writeFileSync(this.file(project, String(at)), JSON.stringify({ start: at, every, project: path.basename(project) }) + '\n');
    return String(at);
  }
  /** `names`: those that are new since the last time. Each row: its time (ms), then the values in the order of the names. */
  add(project: string, id: string, names: string[], rows: Row[]) {
    const f = this.file(project, id);
    if (!fs.existsSync(f)) throw new Error('Cet enregistrement n’existe plus.');
    if (fs.statSync(f).size > MOST) throw new Error('Cet enregistrement est trop gros : commence un nouveau, avec une mesure moins souvent.');
    const n = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? '' : String(Number(v.toPrecision(7))));
    fs.appendFileSync(f, names.map((x) => '#' + x.replace(/[\r\n]/g, ' ') + '\n').join('') + rows.map((r) => [Math.round(r[0]! - Number(id)), ...r.slice(1).map(n)].join(';') + '\n').join(''));
  }
  /** Reads it line by line: a file of several days does not fit in the memory. */
  private async read(f: string, row: (t: number, v: string[]) => void): Promise<{ start: number; every: number; names: string[] }> {
    const names: string[] = [];
    let head: any;
    for await (const l of readline.createInterface({ input: fs.createReadStream(f, 'utf8'), crlfDelay: Infinity })) {
      if (!head) { try { head = JSON.parse(l); } catch { throw new Error('Cet enregistrement est abîmé.'); } }
      else if (l[0] === '#') names.push(l.slice(1));
      else if (l) { const p = l.split(';'), t = Number(p[0]); if (p[0] && Number.isFinite(t)) row(t, p); }
    }
    return { start: head?.start ?? 0, every: head?.every ?? 0, names };
  }
  async list(project: string): Promise<Kept[]> {
    const d = this.dir(project), out: Kept[] = [];
    if (!fs.existsSync(d)) return out;
    for (const f of fs.readdirSync(d).filter((x) => /^\d+\.txt$/.test(x)).sort().reverse()) try {
      let count = 0, last = 0;
      const m = await this.read(path.join(d, f), (t) => (count++, (last = t)));
      out.push({ id: f.slice(0, -4), start: m.start, end: m.start + last, every: m.every, count, names: m.names, size: fs.statSync(path.join(d, f)).size });
    } catch { /* not one of ours */ }
    return out;
  }
  /** At most `most` rows, all the same time apart: where there are more measures, their mean; where the board said nothing, an empty row. */
  async rows(project: string, id: string, most: number): Promise<{ names: string[]; rows: Row[] }> {
    const f = this.file(project, id);
    let first = -1, last = 0, count = 0, near = Infinity;
    const m = await this.read(f, (t) => { if (first < 0) first = t; else if (t > last) near = Math.min(near, t - last); last = t; count++; });
    if (!count) return { names: m.names, rows: [] };
    // few measures: as they are, with a hole where the board was silent
    const gap = Math.max(5000, (m.every || Math.min(near, 60000)) * 3), rows: Row[] = [];
    if (count <= most) {
      let was = first;
      await this.read(f, (t, p) => { if (t - was > gap && rows.length) rows.push([m.start + was + gap / 3]); was = t; rows.push([m.start + t, ...m.names.map((_, i) => (p[i + 1] ? Number(p[i + 1]) : null))]); });
      return { names: m.names, rows };
    }
    const step = Math.max(1, (last - first) / (most - 1)), n = m.names.length, sum = new Float64Array(most * n), num = new Uint32Array(most * n), any = new Uint8Array(most);
    await this.read(f, (t, p) => { const b = Math.min(most - 1, Math.max(0, Math.floor((t - first) / step))); any[b] = 1; for (let i = 0; i < n; i++) if (p[i + 1]) (sum[b * n + i] += Number(p[i + 1])), num[b * n + i]++; });
    for (let b = 0; b < most; b++) rows.push(any[b] ? [m.start + first + b * step, ...m.names.map((_, i) => (num[b * n + i] ? sum[b * n + i] / num[b * n + i] : null))] : [m.start + first + b * step]);
    return { names: m.names, rows };
  }
  /** For a spreadsheet: a real date, a comma in the numbers when the language wants it. It holds a million lines at most. */
  async sheet(project: string, id: string, to: string, comma: boolean, date: string) {
    const { names, rows } = await this.rows(project, id, 1e6), cell = (s: string) => (/[";\r\n]/.test(s) || /^[=+@-]/.test(s) ? `"${(/^[=+@-]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s), two = (n: number) => String(n).padStart(2, '0');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const out = fs.openSync(to, 'w');
    try {
      fs.writeSync(out, '\ufeff' + [date, ...names].map(cell).join(';') + '\r\n');
      let part = '';
      for (const r of rows) {
        if (r.length < 2) continue;
        const d = new Date(r[0]!);
        part += `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())};` + r.slice(1).map((v) => { const s = v === null ? '' : String(Number(v.toPrecision(7))); return comma ? s.replace('.', ',') : s; }).join(';') + '\r\n';
        if (part.length > 1e6) fs.writeSync(out, part), (part = '');
      }
      fs.writeSync(out, part);
    } finally { fs.closeSync(out); }
  }
  remove(project: string, id: string) { fs.rmSync(this.file(project, id), { force: true }); }
}
