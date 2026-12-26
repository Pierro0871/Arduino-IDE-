/* « Port trouvé tout seul »: which of the ports is the board of this program. What a board turned out to be is remembered by its USB identity. */
import { execFile, spawn, type ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { chipOf } from './plugged';
import type { Port } from './uploadHelp';

export interface Known { fqbn: string; chip?: string; how?: How; at: number }
/** Another way to send: slower (ESP), or for the old start program of a Nano. */
export type How = 'slow' | 'old';
export const modelOf = (fqbn: string) => fqbn.split(':').slice(0, 3).join(':');
export const fqbnOf = (chip: string) => (chip === 'esp8266' ? 'esp8266:esp8266:nodemcuv2' : 'esp32:esp32:' + chip);
/** The USB chips that may hide an ESP: its maker, CP210x, CH340, FTDI. */
export const MAYBE_ESP = /^(303a|10c4|1a86|0403)$/;

/** Only the real USB ports. A Bluetooth or COM1 port is never a board; when nothing says USB (old arduino-cli), all are kept. */
export function usable(list: Port[]): Port[] {
  const usb = (p: Port) => !!p.vid || !!p.fqbn || /usb/i.test(p.name) || /usb|acm/i.test(p.address);
  return list.filter(usb);
}
/** A serial number that is the same on every chip (« 0001 ») names nobody: then the port counts too. */
const strong = (p: Port) => !!p.serial && p.serial.length >= 6 && !/^0*1?$/.test(p.serial);
const idOf = (p: Port) => (p.vid ? `${p.vid}:${p.pid ?? ''}:${strong(p) ? p.serial : '@' + p.address}` : '');

export class BoardMemory {
  constructor(private file: string) {}
  private all(): Record<string, Known> {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      return {};
    }
  }
  private write(a: Record<string, Known>) {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(Object.fromEntries(Object.entries(a).sort((x, y) => y[1].at - x[1].at).slice(0, 60))));
    } catch {
      /* only a comfort */
    }
  }
  of(p: Port): Known | undefined {
    const id = idOf(p);
    return id ? this.all()[id] : undefined;
  }
  learn(p: Port, fqbn: string, o: { chip?: string; how?: How } = {}) {
    const id = idOf(p), a = this.all(), was = a[id], model = modelOf(fqbn);
    if (id) (a[id] = { ...(was?.fqbn === model ? was : {}), fqbn: model, at: Date.now(), ...(o.chip ? { chip: o.chip } : {}), ...(o.how ? { how: o.how } : {}) }), this.write(a);
  }
  forget(p: Port) {
    const id = idOf(p), a = this.all();
    if (id && a[id]) delete a[id], this.write(a);
  }
  /** What is known is added to what arduino-cli says. `sure`: this very board was seen before, no need to ask it. */
  name(list: Port[]): Port[] {
    return list.map((p) => {
      const k = p.fqbn ? undefined : this.of(p);
      return k ? { ...p, fqbn: k.fqbn, chip: k.chip, name: k.chip ? k.chip.toUpperCase().replace(/(\d)([SC]\d)$/, '$1-$2') : NAMES[k.fqbn] ?? p.name, sure: strong(p) } : p;
    });
  }
}
const NAMES: Record<string, string> = { 'arduino:avr:uno': 'Arduino Uno', 'arduino:avr:nano': 'Arduino Nano', 'arduino:avr:mega': 'Arduino Mega' };

/** 2: this model. 1: perhaps. 0: another one. */
export function fits(p: Port, fqbn: string): 0 | 1 | 2 {
  const model = modelOf(fqbn), chip = p.chip && fqbnOf(p.chip);
  if ((p.fqbn && modelOf(p.fqbn) === model) || chip === model) return 2;
  if (!p.fqbn) return p.vid === '303a' && !model.startsWith('esp32:') ? 0 : 1;
  const family = (x: string) => x.split(':').slice(0, 2).join(':');
  if (family(p.fqbn) !== family(model)) return 0;
  // two boards of the same family: another name for the same chip is possible, except between chips that say their name
  const named = /:esp32(s2|s3|c3|c6|h2)?$/;
  return named.test(p.fqbn) && named.test(model) ? 0 : /^arduino:avr:(uno|nano|mega)$/.test(model) ? 0 : 1;
}
/** The port for this program; `ask`: those between which nothing decides. */
export function choose(list: Port[], fqbn: string): { port?: Port; ask: Port[] } {
  if (list.length < 2) return { port: list[0], ask: [] };
  const best = Math.max(...list.map((p) => fits(p, fqbn))), top = list.filter((p) => fits(p, fqbn) === best);
  return best > 0 && top.length === 1 ? { port: top[0], ask: [] } : { ask: best > 0 ? top : list };
}
/** esp32, esp32s3, esp32c3 or esp8266, asked to the board with esptool. The board only restarts. */
export const readChip = (exe: string, port: string) =>
  new Promise<string | undefined>((ok) => execFile(exe, ['--port', port, '--connect-attempts', '2', 'chip_id'], { timeout: 15000, windowsHide: true }, (_e, out, err) => ok(chipOf(String(out) + err))));

/** Nothing decides: each unknown board is asked for its chip, then the person if it is still not clear. */
export async function findPort(list: Port[], fqbn: string, o: { ask: (l: Port[]) => Promise<Port | undefined>; chip?: (p: Port) => Promise<string | undefined>; memory?: BoardMemory; last?: string }): Promise<Port | undefined> {
  let r = choose(list, fqbn);
  if (!r.port && o.chip) {
    let learnt = false;
    for (const p of r.ask) {
      if (p.fqbn || !MAYBE_ESP.test(p.vid ?? '')) continue;
      const chip = await o.chip(p);
      if (chip) (learnt = true), o.memory?.learn(p, fqbnOf(chip), { chip }), (p.chip = chip), (p.fqbn = fqbnOf(chip));
    }
    if (learnt) r = choose(list, fqbn);
  }
  return r.port ?? r.ask.find((p) => p.address === o.last) ?? o.ask(r.ask);
}

/** What can be tried after a failure. */
export interface Retry { again: boolean; how?: How; boot?: boolean }
export function retryOf(text: string, fqbn: string): Retry {
  const esp = fqbn.startsWith('esp'), boot = esp && /failed to connect|timed out waiting for packet|wrong boot mode|no serial data received/i.test(text);
  if (/sketch too big|exceeds|unknown fqbn|is not installed/i.test(text)) return { again: false };
  if (esp && !/UploadSpeed=115200|baud=115200/.test(fqbn)) return { again: true, boot, how: 'slow' };
  if (/^arduino:avr:nano/.test(fqbn) && !/atmega328old/.test(fqbn) && /not in sync|stk500|not responding/i.test(text)) return { again: true, how: 'old' };
  return { again: true, boot };
}
export function withHow(fqbn: string, how?: How): string {
  if (!how) return fqbn;
  const [k, v] = how === 'old' ? ['cpu', 'atmega328old'] : fqbn.startsWith('esp8266') ? ['baud', '115200'] : ['UploadSpeed', '115200'];
  if (how === 'old' ? !fqbn.startsWith('arduino:avr:nano') : !fqbn.startsWith('esp')) return fqbn;
  const opts = (fqbn.split(':')[3] ?? '').split(',').filter((x) => x && !x.startsWith(k + '='));
  return modelOf(fqbn) + ':' + [...opts, `${k}=${v}`].join(',');
}

/** Stops a program and those it started (the compiler, esptool). */
export function stopTree(p: ChildProcess) {
  if (!p.pid) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }).on('error', () => p.kill());
  else spawn('pkill', ['-TERM', '-P', String(p.pid)]).on('error', () => p.kill()).on('close', () => p.kill());
}
/** A compiler that was stopped may leave half a file: what was just written is made again the next time. */
export function dropFresh(dir: string, since: number) {
  let list: fs.Dirent[] = [];
  try {
    list = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of list) {
    const f = path.join(dir, e.name);
    try {
      if (e.isDirectory()) dropFresh(f, since);
      else if (/\.(o|a|elf|bin|hex)$/.test(e.name) && fs.statSync(f).mtimeMs >= since) fs.rmSync(f, { force: true });
    } catch {
      /* already gone, or still held: arduino-cli makes it again */
    }
  }
}
