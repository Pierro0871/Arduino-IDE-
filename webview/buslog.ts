/* Logic analyzer, decoded: the I2C, SPI and serial exchanges of the simulation, in plain words, on a timeline. */

export type Bus = 'i2c' | 'spi' | 'uart';
export interface BusEvent {
  bus: Bus;
  t0: number; // cycles at the start
  t1: number; // cycles at the end
  who: string; // the device (« LCD 0x27 », « SPI CS 10 », « Serial »)
  write?: number[]; // bytes from the Arduino
  read?: number[]; // bytes to the Arduino
  ack?: boolean; // I2C: someone answered at this address
  text?: string; // serial: the text
  n?: number; // the same exchange repeated n times in a row
}

const MAX = 400;
export class BusLog {
  events: BusEvent[] = [];
  paused = false;
  private i2c: BusEvent | null = null;
  private spi: BusEvent | null = null;
  private uart: BusEvent | null = null;
  constructor(private names: (bus: Bus, id: number) => string) {}
  private push(e: BusEvent) {
    if (this.paused) return;
    // the same exchange again (a program that polls): counted, not listed again
    const last = this.events[this.events.length - 1];
    if (last && last.bus === e.bus && last.who === e.who && e.bus !== 'uart' && String(last.write) === String(e.write) && String(last.read) === String(e.read)) {
      last.n = (last.n ?? 1) + 1;
      last.t1 = e.t1;
      return;
    }
    this.events.push(e);
    if (this.events.length > MAX) this.events.splice(0, this.events.length - MAX);
  }
  clear() {
    this.events = [];
  }
  // I2C: one event from START to STOP (or repeated START)
  i2cAddr(t: number, addr: number, write: boolean, ack: boolean) {
    this.i2cEnd(t);
    // back-to-back writes to the same device (an LCD sends one byte per exchange): one line
    const last = this.events[this.events.length - 1];
    const who = this.names('i2c', addr);
    if (!this.paused && last?.bus === 'i2c' && last.who === who && write && last.write && !last.read && last.ack === ack && t - last.t1 < 8000 && last.write.length < 2000) {
      this.events.pop();
      this.i2c = last;
      return;
    }
    this.i2c = { bus: 'i2c', t0: t, t1: t, who: this.names('i2c', addr), ack, write: write ? [] : undefined, read: write ? undefined : [] };
  }
  i2cByte(t: number, v: number, dir: 'w' | 'r') {
    if (!this.i2c) return;
    (dir === 'w' ? (this.i2c.write ??= []) : (this.i2c.read ??= [])).push(v);
    this.i2c.t1 = t;
  }
  i2cEnd(t: number) {
    if (!this.i2c) return;
    this.i2c.t1 = Math.max(this.i2c.t1, t);
    this.push(this.i2c);
    this.i2c = null;
  }
  // SPI: the bytes of one device in a row (a pause of more than 1 ms starts a new event)
  spiByte(t: number, cs: number | null, out: number, back: number) {
    const who = cs === null ? 'SPI (aucun CS actif)' : this.names('spi', cs);
    if (this.spi && (this.spi.who !== who || t - this.spi.t1 > 16000)) this.flushSpi();
    this.spi ??= { bus: 'spi', t0: t, t1: t, who, write: [], read: [] };
    this.spi.write!.push(out);
    this.spi.read!.push(back);
    this.spi.t1 = t;
    if (this.spi.write!.length >= 64) this.flushSpi();
  }
  /** CS back up: the exchange with this device is over. */
  spiEnd() {
    this.flushSpi();
  }
  private flushSpi() {
    if (this.spi) this.push(this.spi);
    this.spi = null;
  }
  // serial: one event per line (or after a pause of 5 ms)
  uartByte(t: number, v: number) {
    if (this.uart && t - this.uart.t1 > 80000) this.flushUart();
    this.uart ??= { bus: 'uart', t0: t, t1: t, who: 'Serial (TX, 9600 bauds)', write: [], text: '' };
    this.uart.write!.push(v);
    this.uart.t1 = t;
    if (v === 10 || this.uart.write!.length >= 80) this.flushUart();
  }
  private flushUart() {
    if (!this.uart) return;
    this.uart.text = new TextDecoder().decode(new Uint8Array(this.uart.write!)).replace(/\r?\n$/, '');
    this.push(this.uart);
    this.uart = null;
  }
  /** Ends what is open (to show it). */
  flush(t: number) {
    if (this.spi && t - this.spi.t1 > 16000) this.flushSpi();
    if (this.uart && t - this.uart.t1 > 80000) this.flushUart();
  }
}

const hex = (b: number[]) => b.map((v) => v.toString(16).toUpperCase().padStart(2, '0')).join(' ');
const shortHex = (b: number[], n = 12) => (b.length > n ? hex(b.slice(0, n)) + ` … (${b.length} octets)` : hex(b));
/** What a transaction means, when the device is known. */
export function decode(e: BusEvent): string {
  if (e.bus === 'uart') return `« ${e.text} »`;
  if (e.bus === 'i2c') {
    if (!e.ack) return 'personne ne répond à cette adresse !';
    const w = e.write ?? [], r = e.read ?? [];
    if (/LCD/.test(e.who) && w.length) {
      // LCD with PCF8574: each 4-bit half is sent with E high then low; bit 0 = RS (0 command, 1 letter)
      const nib: number[] = [];
      for (let i = 0; i < w.length; i++) if (w[i] & 4 && (i + 1 >= w.length || !(w[i + 1] & 4))) nib.push(w[i]);
      const chars: string[] = [];
      for (let i = 0; i + 1 < nib.length; i += 2) {
        const v = (nib[i] & 0xf0) | (nib[i + 1] >> 4);
        chars.push(nib[i] & 1 ? (v >= 32 && v < 127 ? String.fromCharCode(v) : '?') : v === 1 ? '[effacer]' : v >= 0x80 ? `[case ${v & 0x40 ? 2 : 1}:${(v & 0x3f) + 1}]` : '[cmd]');
      }
      return chars.length ? 'écrit ' + chars.join('').replace(/(\[cmd\])+/g, '[cmd]') : `écrit ${shortHex(w)}`;
    }
    if (/OLED/.test(e.who) && w.length) return w[0] === 0x40 ? `${w.length - 1} octets d’image` : `commandes ${shortHex(w.slice(1))}`;
    if (/RTC|Horloge/.test(e.who)) return w.length === 1 && !r.length ? `choisit le registre ${hex(w)}` : r.length ? `lit l’heure ${shortHex(r)}` : `règle l’heure ${shortHex(w)}`;
    if (/MPU/.test(e.who)) return w.length === 1 && !r.length ? `choisit le registre ${hex(w)}` : r.length ? `lit ${r.length} octets (mouvements)` : `écrit ${shortHex(w)}`;
    return [w.length ? `écrit ${shortHex(w)}` : '', r.length ? `lit ${shortHex(r)}` : ''].filter(Boolean).join(' · ') || 'appel';
  }
  // SPI
  const w = e.write ?? [], r = e.read ?? [];
  if (/RFID|RC522/.test(e.who) && w.length === 2) {
    const reg = (w[0] >> 1) & 0x3f;
    const name: Record<number, string> = { 1: 'Commande', 4: 'Interruptions', 6: 'Erreurs', 9: 'FIFO', 10: 'Niveau FIFO', 13: 'Bits', 0x14: 'Antenne', 0x37: 'Version' };
    return w[0] & 0x80 ? `lit ${name[reg] ?? 'reg ' + reg.toString(16)} = ${hex([r[1]])}` : `écrit ${name[reg] ?? 'reg ' + reg.toString(16)} ← ${hex([w[1]])}`;
  }
  return `envoie ${shortHex(w)}${r.some((v) => v !== 0xff && v !== 0) ? ' · reçoit ' + shortHex(r) : ''}`;
}

const COLORS: Record<Bus, string> = { i2c: '#378ef0', spi: '#e68619', uart: '#2fb67c' };
/** Draws the timeline (3 lanes) and the list. */
export function renderBus(box: HTMLElement, log: BusLog, now: number, filter: Set<Bus>) {
  const cv = box.querySelector<HTMLCanvasElement>('canvas')!;
  const g = cv.getContext('2d')!;
  const W = (cv.width = cv.clientWidth * 2 || 600), H = (cv.height = 120);
  g.clearRect(0, 0, W, H);
  const span = 16e6 * 2; // the last 2 seconds
  const lanes: Bus[] = ['i2c', 'spi', 'uart'];
  g.font = '18px sans-serif';
  lanes.forEach((b, i) => {
    const y = 10 + i * 37;
    g.fillStyle = 'rgba(127,127,127,.12)';
    g.fillRect(0, y, W, 28);
    g.fillStyle = COLORS[b];
    for (const e of log.events) {
      if (e.bus !== b || e.t1 < now - span) continue;
      const x0 = W * (1 - (now - e.t0) / span), x1 = W * (1 - (now - e.t1) / span);
      g.globalAlpha = filter.has(b) ? 1 : 0.25;
      g.fillRect(x0, y + 3, Math.max(3, x1 - x0), 22);
    }
    g.globalAlpha = 1;
    g.fillStyle = '#fff';
    g.fillText(b === 'uart' ? 'Série' : b.toUpperCase(), 6, y + 21);
  });
  const list = box.querySelector<HTMLElement>('.bus-list')!;
  const rows = log.events.filter((e) => filter.has(e.bus)).slice(-60).reverse();
  list.innerHTML = rows.length
    ? rows.map((e) => `<div class="bus-row"><span class="bus-t">${((e.t0 / 16e6)).toFixed(3).replace('.', ',')} s</span><span class="bus-k" style="background:${COLORS[e.bus]}">${e.bus === 'uart' ? 'Série' : e.bus.toUpperCase()}</span><b>${esc(e.who)}</b> <span>${esc(decode(e))}${e.n ? ` <i class="bus-n">×${e.n}</i>` : ''}</span></div>`).join('')
    : '<div class="hint">Rien pour l’instant : l’analyseur montre les échanges I2C (écrans, horloge…), SPI (carte SD, RFID, TFT…) et série.</div>';
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
