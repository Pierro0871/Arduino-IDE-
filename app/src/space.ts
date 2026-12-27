/* What fills the memory of the board: each function and each variable of the compiled program, with where it comes from. */
import { execFile } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export type From = 'mine' | 'lib' | 'core' | 'system';
export interface Item { name: string; size: number; from: From; lib?: string; file?: string; line?: number }
export interface Space { flash: { total: number; max: number; items: Item[] }; ram: { total: number; max: number; items: Item[] } }
/** The `nm` of the chip this program is made for, among the installed tools. */
export function nmTool(data: string, elf: string): string | undefined {
  const b = Buffer.alloc(20), h = fs.openSync(elf, 'r');
  fs.readSync(h, b, 0, 20, 0), fs.closeSync(h);
  const m = b.readUInt16LE(18), want = m === 83 ? /^avr-nm(\.exe)?$/ : m === 243 ? /^riscv32-.*-nm(\.exe)?$/ : m === 94 ? /^xtensa-.*-nm(\.exe)?$/ : m === 40 ? /^arm-none-eabi-nm(\.exe)?$/ : undefined;
  if (!want) return undefined;
  const sub = (d: string) => { try { return fs.readdirSync(d).map((x) => path.join(d, x)); } catch { return []; } };
  for (const v of sub(path.join(data, 'packages')).flatMap((p) => sub(path.join(p, 'tools'))).flatMap(sub).sort().reverse()) for (const f of sub(path.join(v, 'bin'))) if (want.test(path.basename(f)) && !/gcc-nm/.test(f)) return f;
  return undefined;
}
/** The lines of « nm -S -l -C ». `files`: those of the project. */
export function readNm(out: string, avr: boolean, files: string[], main: string): { flash: Item[]; ram: Item[] } {
  const flash = new Map<string, Item>(), ram = new Map<string, Item>(), names = new Set<string>();
  for (const l of out.split(/\r?\n/)) {
    const m = /^([\da-f]+) ([\da-f]+) (\w) ([^\t]+)(?:\t(.*):(\d+|\?))?$/i.exec(l);
    if (!m) continue;
    const at = parseInt(m[1], 16), size = parseInt(m[2], 16), kind = m[3].toLowerCase(), src = (m[5] ?? '').replace(/\\+/g, '/'), file = src.split('/').pop() ?? '';
    if (!size || /^_(flash|rodata|rtc|bss|data|iram|text|heap|ext_ram|instruction|thread)\w*(_start|_end|_length|_dummy\w*)$/.test(m[4])) continue;
    // the markers of the linker of the ESP32 are « variables » outside of the RAM
    const inRam = kind === 'b' || kind === 'd', real = avr ? at >= 0x800100 : at >= 0x1ffe0000 && at < 0x50000000 && !(at >= 0x3c000000 && at < 0x3f800000) && !(at >= 0x40070000 && at < 0x4ff00000);
    if (inRam && !real) continue;
    const lib = /\/libraries\/([^/]+)\//.exec(src)?.[1], mine = !lib && !/\/(packages|cores|variants|esp-idf|builds)\//.test(src) && files.includes(file);
    const name = m[4].replace(/ \[clone.*$/, '').replace(/^vtable for /, ''), short = name.replace(/^\(anonymous namespace\)::/, '').replace(/\((?!anonymous).*$/, '');
    names.add(short);
    const it: Item = mine ? { name: short, size, from: 'mine', file, line: Number(m[6]) || undefined } : { name: short, size, from: lib ? 'lib' : /\/cores\//.test(src) ? 'core' : 'system', ...(lib ? { lib } : {}) };
    const put = (l: Map<string, Item>) => { const k = (inRam ? 'd' : 't') + at, old = l.get(k); if (!old || (old.from === 'system' && it.from !== 'system')) l.set(k, it); }; // two names of the same thing
    if (inRam) put(ram);
    if (kind !== 'b') put(flash);
  }
  // the Uno: the compiler melts setup() and loop() into its own main()
  if (!names.has('setup') || !names.has('loop')) for (const i of flash.values()) if (i.name === 'main') Object.assign(i, { name: names.has('loop') ? 'setup' : 'setup + loop', from: 'mine', file: main, line: undefined });
  const sort = (l: Map<string, Item>) => [...l.values()].sort((a, b) => b.size - a.size);
  return { flash: sort(flash), ram: sort(ram) };
}
export async function space(data: string, elf: string, files: string[], main: string, sizes: { name: string; size: number; max: number }[]): Promise<Space | null> {
  const nm = nmTool(data, elf), of = (n: string) => sizes.find((s) => s.name === n);
  if (!nm || !of('text')) return null;
  const out = await new Promise<string>((ok) => execFile(nm, ['-S', '-l', '-C', elf], { windowsHide: true, timeout: 60000, maxBuffer: 64e6 }, (_e, o) => ok(String(o ?? ''))));
  const r = readNm(out, /avr-nm/.test(path.basename(nm)), files, main);
  if (!r.flash.length) return null;
  const t = of('text')!, d = of('data');
  return { flash: { total: t.size, max: t.max, items: r.flash }, ram: { total: d?.size ?? r.ram.reduce((a, x) => a + x.size, 0), max: d?.max ?? 0, items: r.ram } };
}
