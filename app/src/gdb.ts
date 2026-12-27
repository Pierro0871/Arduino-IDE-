/* The debugger: speaks with gdb (« machine interface »). */
import { spawn, type ChildProcess } from 'child_process';

/** One line of gdb → its mark, its class and its values. */
export function parseMi(line: string): { mark: string; id?: number; kind: string; data: any; text?: string } | null {
  const m = /^(\d*)([\^*=+~@&])(.*)$/.exec(line.trim());
  if (!m) return null;
  const [, id, mark, rest] = m;
  let i = 0;
  const str = () => {
    let out = '';
    for (i++; i < rest.length && rest[i] !== '"'; i++) {
      if (rest[i] !== '\\') { out += rest[i]; continue; }
      const oct = /^[0-7]{3}/.exec(rest.slice(i + 1));
      if (oct) (out += String.fromCharCode(parseInt(oct[0], 8))), (i += 3);
      else (out += ({ n: '\n', t: '\t', r: '\r' } as Record<string, string>)[rest[++i]] ?? rest[i]);
    }
    i++;
    return out;
  };
  const value = (): any => {
    if (rest[i] === '"') return str();
    if (rest[i] === '{') return i++, pairs('}');
    if (rest[i] === '[') {
      i++;
      const out: any[] = [];
      while (i < rest.length && rest[i] !== ']') {
        const k = /^[\w-]+=/.exec(rest.slice(i));
        if (k) i += k[0].length;
        out.push(value());
        if (rest[i] === ',') i++;
      }
      i++;
      return out;
    }
    i++;
    return undefined;
  };
  const pairs = (end: string) => {
    const out: any = {};
    while (i < rest.length && rest[i] !== end) {
      const k = /^([\w-]+)=/.exec(rest.slice(i));
      if (!k) { if (rest[i] === '{') Object.assign(out, value()); else i++; continue; }
      i += k[0].length;
      out[k[1]] = value();
      if (rest[i] === ',') i++;
    }
    i++;
    return out;
  };
  if ('~@&'.includes(mark)) return { mark, kind: 'text', data: {}, text: rest[0] === '"' ? str() : rest };
  const kind = /^[\w-]+/.exec(rest)?.[0] ?? '';
  i = kind.length + 1;
  return { mark, ...(id ? { id: Number(id) } : {}), kind, data: pairs('\0') };
}

export interface Stop { reason: string; file?: string; line?: number; func?: string; signal?: string }
export class Gdb {
  private p: ChildProcess;
  private no = 0;
  private waits = new Map<number, (r: { ok: boolean; data: any }) => void>();
  private rest = '';
  running = false;
  over = false;
  constructor(exe: string, args: string[], private stopped: (s: Stop) => void, private went: () => void, private ended: (why: string) => void) {
    let err = '';
    this.p = spawn(exe, ['--interpreter=mi2', '-q', '-nx', ...args], { windowsHide: true });
    this.p.stdout!.setEncoding('utf8').on('data', (d: string) => {
      const l = (this.rest + d).split(/\r?\n/);
      this.rest = l.pop()!;
      l.forEach((x) => this.heard(x));
    });
    this.p.stdin!.on('error', () => {});
    this.p.stderr!.on('data', (d) => (err += d));
    const end = (why: string) => { if (this.over) return; this.over = true; for (const w of this.waits.values()) w({ ok: false, data: { msg: 'fini' } }); this.waits.clear(); this.ended(why); };
    this.p.on('error', (e) => end(e.message));
    this.p.on('close', () => end(err));
  }
  private heard(line: string) {
    const r = parseMi(line);
    if (!r) return;
    if (r.mark === '^' && r.id !== undefined) this.waits.get(r.id)?.({ ok: r.kind !== 'error', data: r.data }), this.waits.delete(r.id);
    if (r.mark !== '*') return;
    if (r.kind === 'running') (this.running = true), this.went();
    else if (r.kind === 'stopped') {
      this.running = false;
      const f = r.data.frame ?? {};
      this.stopped({ reason: r.data.reason ?? '', file: f.file ?? f.fullname, line: Number(f.line) || undefined, func: f.func, signal: r.data['signal-name'] });
    }
  }
  cmd(text: string, ms = 8000): Promise<{ ok: boolean; data: any }> {
    if (this.over) return Promise.resolve({ ok: false, data: { msg: 'fini' } });
    const id = ++this.no;
    return new Promise((done) => {
      const t = setTimeout(() => (this.waits.delete(id), done({ ok: false, data: { msg: 'pas de réponse' } })), ms);
      this.waits.set(id, (r) => (clearTimeout(t), done(r)));
      this.p.stdin!.write(`${id}${text.startsWith('-') ? text : `-interpreter-exec console ${JSON.stringify(text)}`}\n`);
    });
  }
  kill() {
    this.over = true;
    this.p.stdin!.end('-gdb-exit\n');
    setTimeout(() => this.p.kill(), 700);
  }
}
/** A value of gdb made easy to read: « 0x3fc8 "bras" » → « "bras" », « 97 'a' » stays. */
export const plain = (v: unknown) => String(v ?? '…').replace(/^0x[0-9a-f]+ (<[^>]*> )?(?=")/, '').replace(/^0x[0-9a-f]+ <([^>+]+)[^>]*>$/, '$1').replace(/\\000/g, '').replace(/(, )?'\\0' <repeats \d+ times>/g, '');
/** What openocd says when it cannot reach the board → plain words. */
export function whyNoProbe(text: string, arm = false): string {
  if (arm && !/address already in use|couldn't bind/i.test(text)) return /unable to find|no device found|could not find|unable to open|No J-Link/i.test(text) ? 'La sonde n’est pas trouvée. Zero : branche la prise « Programming ». MKR, Nano 33 IoT, Uno R4 : branche une sonde (Atmel-ICE, J-Link…) en USB.' : 'La sonde est là, mais la puce ne répond pas : vérifie les fils SWDIO, SWCLK, RESET, GND et l’alimentation de la carte.';
  if (/could not find or open device|unable to open|LIBUSB_ERROR_(NOT_SUPPORTED|NOT_FOUND|ACCESS)|no device found|esp_usb_jtag: (?!serial)/i.test(text) && !/Listening on port/.test(text)) return 'La carte n’est pas joignable pour le débogage. Il faut une ESP32-S3 ou C3 branchée par sa propre prise USB (sur une S3, celle marquée « USB », pas « UART »). Sous Windows, il manque peut-être son pilote : Windows Update l’installe d’habitude à la première connexion, débranche et rebranche la carte avec Internet.';
  if (/address already in use|couldn't bind/i.test(text)) return 'Un autre débogueur est déjà ouvert : ferme-le, puis réessaie.';
  return 'Le débogueur n’a pas pu parler à la carte. Débranche-la, rebranche-la, puis réessaie.';
}
