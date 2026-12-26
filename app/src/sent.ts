/* The programs sent to the boards are kept: what changed since, the way back, and the line of a crash. */
import { execFile } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { readCrash, readPlaces, type Crash, type Step } from './crash';

export interface Sent { id: string; at: number; fqbn: string; files: Record<string, string>; sha?: string; crashed?: string }
const KEEP = 15, ELFS = 3; // the compiled ones are heavy: the last ones only
export class SentLog {
  constructor(private root: string) {}
  private dir(project: string) { return path.join(this.root, crypto.createHash('sha1').update(project).digest('hex').slice(0, 12)); }
  list(project: string): Sent[] { try { return JSON.parse(fs.readFileSync(path.join(this.dir(project), 'liste.json'), 'utf8')); } catch { return []; } }
  private write(project: string, l: Sent[]) { const d = this.dir(project); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'liste.json'), JSON.stringify(l)); }
  /** The newest first. The same program again takes the place of the one before. */
  keep(project: string, fqbn: string, files: Record<string, string>, elf?: string): Sent {
    const d = this.dir(project), old = this.list(project), same = old[0] && old[0].fqbn === fqbn && JSON.stringify(old[0].files) === JSON.stringify(files), one: Sent = { id: same ? old[0].id : Date.now().toString(36), at: Date.now(), fqbn, files, ...(same && old[0].crashed ? { crashed: old[0].crashed } : {}) };
    const l = [one, ...(same ? old.slice(1) : old)].slice(0, KEEP);
    fs.mkdirSync(d, { recursive: true });
    if (elf && /^esp/.test(fqbn)) try { fs.copyFileSync(elf, path.join(d, one.id + '.elf')); one.sha = crypto.createHash('sha256').update(fs.readFileSync(elf)).digest('hex'); } catch { /* the crash will be said without its line */ }
    this.write(project, l);
    for (const f of fs.readdirSync(d)) if (f.endsWith('.elf') && !l.slice(0, ELFS).some((x) => x.id + '.elf' === f)) fs.rmSync(path.join(d, f), { force: true });
    return one;
  }
  /** The program that crashed: the one the board names, or the last one sent. */
  async crash(project: string, text: string, tool: (fqbn: string, elf: string) => string | undefined): Promise<Crash & { steps: Step[]; id?: string; files?: Record<string, string>; unsure?: boolean }> {
    const c = readCrash(text), l = this.list(project), one = (c.sha ? l.find((x) => x.sha?.startsWith(c.sha!)) : l[0]), elf = one && path.join(this.dir(project), one.id + '.elf');
    if (!one) return { ...c, steps: [] };
    one.crashed = c.title;
    this.write(project, l);
    const base = { ...c, id: one.id, files: one.files }, exe = elf && fs.existsSync(elf) ? tool(one.fqbn, elf) : undefined, all = [...c.addrs, ...c.maybe];
    if (!exe || !all.length) return { ...base, steps: [] };
    const out = await new Promise<string>((ok) => execFile(exe, ['-fiaC', '-e', elf!, ...all.map((n) => '0x' + n.toString(16))], { windowsHide: true, timeout: 20000, maxBuffer: 8e6 }, (_e, o) => ok(String(o ?? ''))));
    const places = readPlaces(out), main = path.basename(project) + '.ino', names = Object.keys(one.files);
    /** A file of the project, whatever the folder where it was compiled. */
    const mine = (f: string) => { const n = f.split(/[\\/]/).pop()!; return /[\\/](packages|libraries)[\\/]/.test(f) ? undefined : names.includes(n) ? n : /\.ino(\.cpp)?$/.test(n) ? main : undefined; };
    const steps: Step[] = [];
    for (const a of all) for (const s of places.get(a) ?? []) {
      const file = mine(s.file);
      if (file && s.line && s.line <= one.files[file].split('\n').length && !(steps.at(-1)?.file === file && steps.at(-1)?.line === s.line)) steps.push({ ...s, file, func: s.func.replace(/^blocs(Setup|Loop)$/, (_m, x) => x.toLowerCase()) });
    }
    return { ...base, steps: steps.slice(0, 8), unsure: !c.addrs.some((a) => places.get(a)?.some((s) => mine(s.file) && s.line)) };
  }
}
/** The tool that turns an address into a line, among those of the installed boards. */
export function lineTool(data: string, fqbn: string, elf: string): string | undefined {
  const b = Buffer.alloc(20), h = fs.openSync(elf, 'r');
  fs.readSync(h, b, 0, 20, 0), fs.closeSync(h);
  const risc = b.readUInt16LE(18) === 243, home = path.join(data, 'packages', fqbn.split(':')[0], 'tools'), want = risc ? /^riscv32-esp-elf-addr2line(\.exe)?$/ : fqbn.startsWith('esp8266') ? /^xtensa-lx106-elf-addr2line(\.exe)?$/ : /^xtensa-esp(32s?\d?)?-elf-addr2line(\.exe)?$/;
  const sub = (d: string) => { try { return fs.readdirSync(d).map((x) => path.join(d, x)); } catch { return []; } };
  for (const v of sub(home).flatMap(sub).sort().reverse()) for (const f of sub(path.join(v, 'bin'))) if (want.test(path.basename(f))) return f;
  return undefined;
}
