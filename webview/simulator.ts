import {
  avrInstruction, AVRIOPort, AVRTimer, AVRUSART, AVRADC, CPU, PinState,
  portBConfig, portCConfig, portDConfig, timer0Config, timer1Config, timer2Config,
  usart0Config, adcConfig, AVRTWI, twiConfig, AVRSPI, spiConfig, AVREEPROM, EEPROMMemoryBackend, eepromConfig,
  portAConfig, portEConfig, portFConfig, portGConfig, portHConfig, portJConfig, portKConfig, portLConfig, AVRWatchdog, watchdogConfig, AVRClock, clockConfig,
} from 'avr8js';
import { boardPins, megaChip, onEsp, portOf } from './boards';

const PORT_CONFIGS: Record<string, any> = {
  A: portAConfig, B: portBConfig, C: portCConfig, D: portDConfig, E: portEConfig, F: portFConfig,
  G: portGConfig, H: portHConfig, J: portJConfig, K: portKConfig, L: portLConfig,
};
/**
 * Faster timers. avr8js wakes each timer at every step of its counter (every 64 cycles with the Arduino settings),
 * even timers nobody uses. Here a timer wakes only at its next useful moment: a compare match, the overflow,
 * or the turn of a phase-correct PWM. Flags and PWM pins change at the same cycle as before; reading TCNT catches up
 * on its own, and writing a setting (OCR, mode, interrupts) catches up then plans again.
 */
function lazyTimer(timer: AVRTimer, config: typeof timer0Config, cpu: CPU) {
  const t = timer as any;
  if ((globalThis as any).__noLazyTimers) return;
  const orig: (reschedule?: boolean, external?: boolean) => void = t.count;
  const steps = (): number => {
    const v: number = t.tcnt, TOP: number = t.TOP;
    const ocrs: number[] = [t.ocrA, t.ocrB];
    if (t.hasOCRC) ocrs.push(t.ocrC);
    const phase = t.timerMode === 1 || t.timerMode === 4; // PWMPhaseCorrect, PWMPhaseFrequencyCorrect
    let n: number;
    if (phase && !t.countingUp) {
      n = v > 0 ? v : 1; // down to 0
      for (const o of ocrs) if (o < v) n = Math.min(n, v - o);
    } else if (phase) {
      n = TOP > v ? TOP - v : 1; // up to TOP
      for (const o of ocrs) if (o > v && o <= TOP) n = Math.min(n, o - v);
    } else {
      // the overflow, in two jumps at least: after a whole lap the counter is back at the same value and avr8js would see no match
      n = Math.min(TOP + 1 - v, Math.max(1, (TOP + 1) >> 1));
      for (const o of ocrs) if (o > v && o <= TOP) n = Math.min(n, o - v);
    }
    return Math.max(1, Math.min(n, 0x10000));
  };
  const plan = () => {
    if (t.divider) cpu.addClockEvent(t.count, t.lastCycle + steps() * t.divider - cpu.cycles);
  };
  t.count = (reschedule = true, external = false) => {
    if (t.updateDivider) return orig(reschedule, external); // a new prescaler: avr8js plans the next tick itself
    orig(false, external);
    if (reschedule) plan();
  };
  // a setting changes: catch up with the old one, apply, then plan again
  const regs = [config.OCRA, config.OCRB, config.TCCRA, config.TIMSK, (config as any).OCRC, (config as any).ICR].filter((a) => a);
  for (const addr of regs) {
    const hook = cpu.writeHooks[addr];
    cpu.writeHooks[addr] = (value, old, a, mask) => {
      if (t.updateDivider) return hook ? hook(value, old, a, mask) : undefined;
      orig(false);
      const r = hook ? hook(value, old, a, mask) : undefined;
      if (cpu.clearClockEvent(t.count)) plan();
      return r;
    };
  }
}

/** ATmega2560: same registers as the 328P for timers 0-2, USART0, ADC and TWI, but other interrupt vectors. */
const megaTimer = (base: any, v: number[], pins: [string, number][], regs: any = {}) =>
  Object.assign({}, base, {
    captureInterrupt: v[0], compAInterrupt: v[1], compBInterrupt: v[2], compCInterrupt: v[3], ovfInterrupt: v[4],
    compPortA: PORT_CONFIGS[pins[0][0]].PORT, compPinA: pins[0][1],
    compPortB: PORT_CONFIGS[pins[1][0]].PORT, compPinB: pins[1][1],
    compPortC: pins[2] ? PORT_CONFIGS[pins[2][0]].PORT : 0, compPinC: pins[2]?.[1] ?? 0,
  }, regs);
const t16 = (a: number, timsk: number, tifr: number) => ({
  TCCRA: a, TCCRB: a + 1, TCCRC: a + 2, TCNT: a + 4, ICR: a + 6, OCRA: a + 8, OCRB: a + 10, OCRC: a + 12, TIMSK: timsk, TIFR: tifr,
});
const MEGA_TIMERS = () => [
  megaTimer(timer0Config, [0, 0x2a, 0x2c, 0, 0x2e], [['B', 7], ['G', 5]]),
  megaTimer(timer1Config, [0x20, 0x22, 0x24, 0x26, 0x28], [['B', 5], ['B', 6], ['B', 7]]),
  megaTimer(timer2Config, [0, 0x1a, 0x1c, 0, 0x1e], [['B', 4], ['H', 6]]),
  megaTimer(timer1Config, [0x3e, 0x40, 0x42, 0x44, 0x46], [['E', 3], ['E', 4], ['E', 5]], t16(0x90, 0x71, 0x38)),
  megaTimer(timer1Config, [0x52, 0x54, 0x56, 0x58, 0x5a], [['H', 3], ['H', 4], ['H', 5]], t16(0xa0, 0x72, 0x39)),
  megaTimer(timer1Config, [0x5c, 0x5e, 0x60, 0x62, 0x64], [['L', 3], ['L', 4], ['L', 5]], t16(0x120, 0x73, 0x3a)),
];

export const CPU_HZ = 16_000_000;

/** Parts of the virtual circuit. Pins use Arduino numbering (A0 = 14 … A5 = 19). */
export type Part =
  | { id: string; type: 'led'; pin: number; color: string }
  | { id: string; type: 'button'; pin: number; color: string }
  | { id: string; type: 'buzzer'; pin: number }
  | { id: string; type: 'pot'; pin: number }
  | { id: string; type: 'display'; data: number; clock: number; latch: number };

export function loadHex(source: string, target: Uint8Array) {
  let base = 0; // beyond 64 Ko, a line of its own says which part of the memory comes next
  for (const line of source.split('\n')) {
    const kind = line[0] === ':' ? line.substr(7, 2) : '';
    if (kind === '02') base = parseInt(line.substr(9, 4), 16) * 16;
    else if (kind === '04') base = parseInt(line.substr(9, 4), 16) * 65536;
    else if (kind === '00') {
      const bytes = parseInt(line.substr(1, 2), 16);
      const addr = parseInt(line.substr(3, 4), 16);
      for (let i = 0; i < bytes; i++) target[base + addr + i] = parseInt(line.substr(9 + i * 2, 2), 16);
    }
  }
}

type PinListener = (high: boolean, cycles: number) => void;

export class AVRRunner {
  /** The logic analyzer listens to the I2C bus here. */
  tap: { i2cAddr(t: number, a: number, w: boolean, ack: boolean): void; i2cByte(t: number, v: number, d: 'w' | 'r'): void; i2cEnd(t: number): void } | null = null;
  readonly program = new Uint16Array(megaChip() ? 0x20000 : 0x4000);
  readonly cpu: CPU;
  readonly ports = new Map<string, AVRIOPort>();
  readonly usart: AVRUSART;
  /** ESP32: the link with the simulated phone and Internet (Serial3 of the ATmega2560). */
  readonly phone: AVRUSART | null = null;
  readonly adc: AVRADC;
  readonly twi: AVRTWI;
  readonly spi: AVRSPI;
  readonly i2c = new Map<number, I2CDevice>();
  /** Time spent on the I2C bus since the start, in cycles. */
  busCycles = 0;
  private listeners = new Map<number, PinListener[]>();
  private stopped = false;
  /** Step-by-step: the program wrote to GPIOR0 (cmd) with a 16-bit value in GPIOR2:GPIOR1. */
  onDebug: ((cmd: number, value: number) => void) | null = null;
  paused = false;
  speed = 1; // ×0.1 to ×10: the program's time goes slower or faster than real time

  constructor(hex: string, rand: () => number = Math.random) {
    loadHex(hex, new Uint8Array(this.program.buffer));
    this.cpu = new CPU(this.program, megaChip() ? 0x2200 : 8192); // Mega: 8 Ko de RAM à partir de 0x200
    this.cpu.writeHooks[0x3e] = (value) => {
      this.onDebug?.(value, this.cpu.data[0x4a] | (this.cpu.data[0x4b] << 8));
      return false;
    };
    const mega = megaChip();
    for (const t of mega ? MEGA_TIMERS() : [timer0Config, timer1Config, timer2Config]) lazyTimer(new AVRTimer(this.cpu, t), t, this.cpu);
    for (const n of boardPins()) {
      const po = portOf(n);
      if (po && !this.ports.has(po[0])) this.ports.set(po[0], new AVRIOPort(this.cpu, PORT_CONFIGS[po[0]]));
    }
    this.usart = new AVRUSART(this.cpu, mega ? { ...usart0Config, rxCompleteInterrupt: 0x32, dataRegisterEmptyInterrupt: 0x34, txCompleteInterrupt: 0x36 } : usart0Config, CPU_HZ);
    // the bits that only the chip may change stay: a second Serial.begin() stopped the program for ever
    const own = this.cpu.writeHooks[0xc0], flags = (v: number, old: number) => (v & 0x03) | (old & 0xbc) | (old & ~v & 0x40);
    this.cpu.writeHooks[0xc0] = (v, old, at, mask) => (own?.(v, old, at, mask), (this.cpu.data[0xc0] = flags(v, old)), true);
    if (onEsp()) this.phone = new AVRUSART(this.cpu, { ...usart0Config, rxCompleteInterrupt: 0x6c, dataRegisterEmptyInterrupt: 0x6e, txCompleteInterrupt: 0x70, UCSRA: 0x130, UCSRB: 0x131, UCSRC: 0x132, UBRRL: 0x134, UBRRH: 0x135, UDR: 0x136 }, CPU_HZ);
    this.adc = new AVRADC(this.cpu, mega ? { ...adcConfig, adcInterrupt: 0x3a } : adcConfig);
    // Unconnected analog inputs float: give them random noise so randomSeed() varies.
    for (let i = 0; i < 8; i++) this.adc.channelValues[i] = rand() * 5;

    // Pin listeners: which Arduino pins sit on each port bit
    const byPort = new Map<string, [number, number][]>();
    for (const n of boardPins()) {
      const po = portOf(n);
      if (!po) continue;
      if (!byPort.has(po[0])) byPort.set(po[0], []);
      byPort.get(po[0])!.push([po[1], n]);
    }
    for (const [letter, bits] of byPort) {
      const port = this.ports.get(letter)!;
      port.addListener((value, old) => {
        const changed = value ^ old;
        for (const [bit, pin] of bits) {
          if (!(changed & (1 << bit))) continue;
          const ls = this.listeners.get(pin);
          if (ls) {
            const high = port.pinState(bit) === PinState.High;
            const off = this.cut.pins.has(pin);
            for (const l of ls) if (!off || (l as any).own) l(high, this.cpu.cycles);
          }
        }
      });
    }
    // EEPROM: without it, a program that writes there waits forever (the « busy » bit never clears)
    new AVREEPROM(this.cpu, new EEPROMMemoryBackend(mega ? 4096 : 1024), mega ? { ...eepromConfig, eepromReadyInterrupt: 0x3e } : eepromConfig);
    // watchdog: wakes the board from « dormir » (power-down sleep)
    new AVRWatchdog(this.cpu, mega ? { ...watchdogConfig, watchdogInterrupt: 0x18 } : watchdogConfig, new AVRClock(this.cpu, CPU_HZ, clockConfig));
    this.spi = new AVRSPI(this.cpu, megaChip() ? { ...spiConfig, spiInterrupt: 0x30 } : spiConfig, CPU_HZ);
    this.twi = new AVRTWI(this.cpu, megaChip() ? { ...twiConfig, twiInterrupt: 0x4e } : twiConfig, CPU_HZ);
    let current: I2CDevice | null = null;
    const twi = this.twi;
    // a real bus takes its time: 9 bits per byte, at the speed that the program chose
    const after = (bits: number, f: () => void) => {
      const c = Math.round((bits * CPU_HZ) / twi.sclFrequency);
      this.busCycles += c;
      this.cpu.addClockEvent(f, c);
    };
    twi.eventHandler = {
      start: () => after(1, () => twi.completeStart()),
      stop: () => {
        current?.stop?.();
        current = null;
        this.tap?.i2cEnd(this.cpu.cycles);
        after(1, () => twi.completeStop());
      },
      connectToSlave: (addr: number, write: boolean) => {
        current = this.cut.i2c.has(addr) ? null : this.i2c.get(addr) ?? null;
        current?.begin();
        this.tap?.i2cAddr(this.cpu.cycles, addr, write, !!current);
        const ok = !!current;
        after(9, () => twi.completeConnect(ok));
      },
      writeByte: (v: number) => {
        current?.write(v);
        this.tap?.i2cByte(this.cpu.cycles, v, 'w');
        const ok = !!current;
        after(9, () => twi.completeWrite(ok));
      },
      readByte: () => {
        const v = current?.read?.() ?? 0xff;
        this.tap?.i2cByte(this.cpu.cycles, v, 'r');
        after(9, () => twi.completeRead(v));
      },
    };
  }

  /** null for a pin without digital port (Nano A6/A7). */
  portFor(pin: number): [AVRIOPort, number] | null {
    const po = portOf(pin);
    return po ? [this.ports.get(po[0])!, po[1]] : null;
  }

  /** Unplugged on purpose (« Pannes à essayer »): what was joined to these pins neither sees nor gives anything. */
  readonly cut = { pins: new Set<number>(), ch: new Set<number>(), i2c: new Set<number>() };
  private given = new Map<number, boolean>(); // the level that each part gives
  private kept = new Map<number, number>(); // the voltage of the analog inputs before the cut
  unplug(pins: Set<number>, ch: Set<number>, i2c: Set<number>) {
    const { cut } = this, off = [...pins].filter((p) => !cut.pins.has(p)), on = [...cut.pins].filter((p) => !pins.has(p));
    for (const c of ch) if (!cut.ch.has(c)) this.kept.set(c, this.adc.channelValues[c]);
    for (const c of [...cut.ch]) if (!ch.has(c)) this.adc.channelValues[c] = this.kept.get(c) ?? 0;
    for (const p of off) for (const l of this.listeners.get(p) ?? []) if (!(l as any).own) l(false, this.cpu.cycles);
    Object.assign(cut, { pins: new Set(pins), ch: new Set(ch), i2c: new Set(i2c) });
    for (const p of on) {
      if (this.given.has(p)) this.setInput(p, this.given.get(p)!);
      else if (this.isHigh(p)) for (const l of this.listeners.get(p) ?? []) if (!(l as any).own) l(true, this.cpu.cycles);
    }
  }
  /** Each picture: a pin in the air stays high with its internal resistor, else it catches anything. */
  float() {
    for (const p of this.cut.pins) {
      const at = this.portFor(p);
      if (at && !this.probe(p).output) at[0].setPin(at[1], at[0].pinState(at[1]) === PinState.InputPullUp || Math.random() < 0.5);
    }
    for (const c of this.cut.ch) this.adc.channelValues[c] = Math.random() * 5;
  }

  onPin(pin: number, l: PinListener) {
    if (!this.listeners.has(pin)) this.listeners.set(pin, []);
    this.listeners.get(pin)!.push(l);
  }

  isHigh(pin: number) {
    const pb = this.portFor(pin);
    return !!pb && pb[0].pinState(pb[1]) === PinState.High;
  }

  /** Output (HIGH/LOW) or input, and the level the chip reads on the pin. */
  probe(pin: number): { output: boolean; high: boolean } {
    const pb = this.portFor(pin);
    if (!pb) return { output: false, high: false };
    const [port, bit] = pb;
    const st = port.pinState(bit);
    return { output: st === PinState.High || st === PinState.Low, high: !!((this.cpu.data[port.portConfig.PIN] >> bit) & 1) };
  }

  setInput(pin: number, high: boolean) {
    this.given.set(pin, high);
    if (this.cut.pins.has(pin)) return;
    this.portFor(pin)?.[0].setPin(this.portFor(pin)![1], high);
  }

  /** Things to do at exact instants (cycles, in order): the actions of a scenario. */
  schedule: { c: number; run: () => void }[] = [];
  /** Called at the start of each slice, before the program runs. */
  onBefore: (() => void) | null = null;
  /** Achieved speed (1 = real time), measured over the last frames: lower than speed when the computer cannot keep up. */
  realSpeed = 1;
  /** Runs the CPU in real time, calling onFrame after each slice. At most ~12 ms of computing per frame, so the screen stays smooth even when the computer cannot keep up;
   * when drawing itself is slow (big project), as long as the drawing takes, up to 40 ms: otherwise nearly all the time goes to drawing. */
  start(onFrame: (elapsedCycles: number) => void) {
    let last = performance.now();
    let busy = 0; // how long the last slice computed
    let drawing = 0; // how long the page takes between two slices, on average
    const frame = () => {
      if (this.stopped) return;
      const now = performance.now();
      const ms = Math.min(now - last, 100);
      drawing = drawing * 0.8 + 0.2 * Math.max(0, ms - busy);
      last = now;
      const start = this.cpu.cycles;
      const target = start + Math.floor(ms * this.speed * (CPU_HZ / 1000));
      const cpu = this.cpu;
      const deadline = now + Math.max(12, Math.min(40, drawing));
      this.onBefore?.();
      while (cpu.cycles < target && !this.paused) {
        while (this.schedule.length && this.schedule[0].c <= cpu.cycles) this.schedule.shift()!.run();
        const stop = Math.min(target, cpu.cycles + 4000, this.schedule[0]?.c ?? Infinity);
        while (cpu.cycles < stop && !this.paused) {
          avrInstruction(cpu);
          cpu.tick();
        }
        if (performance.now() > deadline) break;
      }
      if (!this.paused && ms > 0) this.realSpeed = this.realSpeed * 0.9 + 0.1 * Math.min(this.speed, (cpu.cycles - start) / (ms * (CPU_HZ / 1000)));
      busy = performance.now() - now;
      onFrame(cpu.cycles - start);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  stop() {
    this.stopped = true;
  }

  /** Values in RAM (little-endian), for the step-by-step variables panel. */
  readFloat(addr: number) {
    return new DataView(this.cpu.data.buffer).getFloat32(addr, true);
  }
  writeFloat(addr: number, v: number) {
    new DataView(this.cpu.data.buffer).setFloat32(addr, v, true);
  }
  /** Changes an Arduino String. A longer text needs a new place: it is taken at the top of the heap, as malloc() does
   * (brk: address of the C library's __brkval). false when there is no room. Call it between two blocks only. */
  writeString(addr: number, text: string, brk?: number): boolean {
    const d = this.cpu.data;
    const w = (a: number, v: number) => ((d[a] = v & 0xff), (d[a + 1] = v >> 8));
    const bytes = new TextEncoder().encode(text).slice(0, 200);
    let ptr = d[addr] | (d[addr + 1] << 8);
    const cap = d[addr + 2] | (d[addr + 3] << 8);
    if (!ptr || bytes.length > cap) {
      const top = brk === undefined ? 0 : d[brk] | (d[brk + 1] << 8);
      const size = bytes.length + 1;
      if (!top || top + size + 2 > this.cpu.SP - 128) return false; // 128: the margin malloc() keeps under the stack
      w(top, size);
      ptr = top + 2;
      w(brk!, ptr + size);
      w(addr, ptr);
      w(addr + 2, bytes.length);
    }
    d.set(bytes, ptr);
    d[ptr + bytes.length] = 0;
    w(addr + 4, bytes.length);
    return true;
  }
  /** Arduino String object on AVR: char *buffer, capacity, length (2 bytes each). */
  readString(addr: number) {
    const d = this.cpu.data;
    const ptr = d[addr] | (d[addr + 1] << 8);
    const len = d[addr + 4] | (d[addr + 5] << 8);
    if (!ptr || len > 200) return '';
    return new TextDecoder().decode(d.slice(ptr, ptr + len));
  }
}

/** Measures how long a pin stays high during a frame (for LED brightness / PWM). */
export class DutyMeter {
  private highSince: number | null = null;
  private acc = 0;
  private frameStart = 0;
  /** own: the light of the board itself, that no wire can unplug. */
  constructor(private runner: AVRRunner, pin: number, own = false) {
    this.frameStart = runner.cpu.cycles;
    if (runner.isHigh(pin)) this.highSince = this.frameStart;
    runner.onPin(pin, Object.assign((high: boolean, c: number) => {
      if (high && this.highSince === null) this.highSince = c;
      if (!high && this.highSince !== null) {
        this.acc += c - this.highSince;
        this.highSince = null;
      }
    }, { own }));
  }
  /** Returns the duty cycle (0…1) since the previous call. */
  sample(): number {
    const now = this.runner.cpu.cycles;
    let acc = this.acc;
    if (this.highSince !== null) {
      acc += now - this.highSince;
      this.highSince = now;
    }
    const total = now - this.frameStart || 1;
    this.acc = 0;
    this.frameStart = now;
    return Math.max(0, Math.min(1, acc / total));
  }
}

/** Detects the frequency of a square wave on a pin (Arduino tone()). */
export class ToneMeter {
  private lastEdge = 0;
  private halfPeriods: number[] = [];
  constructor(private runner: AVRRunner, pin: number) {
    runner.onPin(pin, (_h, c) => {
      if (this.lastEdge) {
        this.halfPeriods.push(c - this.lastEdge);
        if (this.halfPeriods.length > 8) this.halfPeriods.shift();
      }
      this.lastEdge = c;
    });
  }
  /** Current frequency in Hz, or 0 when silent. */
  frequency(): number {
    const idle = this.runner.cpu.cycles - this.lastEdge;
    if (!this.lastEdge || idle > CPU_HZ * 0.03 || this.halfPeriods.length < 2) return 0;
    const avg = this.halfPeriods.reduce((a, b) => a + b, 0) / this.halfPeriods.length;
    const f = CPU_HZ / (2 * avg);
    return f > 20 && f < 20000 ? f : 0;
  }
}

/** Two daisy-chained 74HC595 shift registers (16 bits). */
export class ShiftRegister16 {
  private shift = 0;
  output = 0;
  constructor(runner: AVRRunner, data: number, clock: number, latch: number, onLatch: (v: number) => void) {
    runner.onPin(clock, (high) => {
      if (high) this.shift = ((this.shift << 1) | (runner.isHigh(data) ? 1 : 0)) & 0xffff;
    });
    runner.onPin(latch, (high) => {
      if (high) {
        this.output = this.shift;
        onLatch(this.output);
      }
    });
  }
}

/** Simple square-wave beeper with WebAudio. */
export class Beeper {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  muted = false;

  set(freq: number) {
    if (this.muted) freq = 0;
    if (!freq) {
      if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.005);
      return;
    }
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.osc = this.ctx.createOscillator();
      this.osc.type = 'square';
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;
      this.osc.connect(this.gain).connect(this.ctx.destination);
      this.osc.start();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.osc!.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.002);
    this.gain!.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.005);
  }

  close() {
    this.set(0);
    void this.ctx?.close();
    this.ctx = null;
  }
}

/* ------------------------------------------------------------------ */
/* Servo: pulse width → angle                                          */
/* ------------------------------------------------------------------ */
export class ServoMeter {
  angle = 90;
  constructor(runner: AVRRunner, pin: number) {
    let rise = 0;
    runner.onPin(pin, (high, c) => {
      if (high) rise = c;
      else if (rise) {
        const us = (c - rise) / 16;
        if (us > 400 && us < 2600) this.angle = Math.max(0, Math.min(180, ((us - 544) / (2400 - 544)) * 180));
      }
    });
  }
}

/* ------------------------------------------------------------------ */
/* HC-SR04: a pulse on TRIG gives an ECHO pulse of 58 µs per cm        */
/* ------------------------------------------------------------------ */
export function ultrasonic(runner: AVRRunner, trig: number, echo: number, distance: () => number) {
  let rise = 0;
  runner.setInput(echo, false);
  runner.onPin(trig, (high, c) => {
    if (high) {
      rise = c;
      return;
    }
    if (!rise || c - rise < 16 * 8) return;
    rise = 0;
    const cm = Math.max(2, Math.min(400, distance()));
    runner.cpu.addClockEvent(() => {
      runner.setInput(echo, true);
      runner.cpu.addClockEvent(() => runner.setInput(echo, false), Math.round(cm * 58 * 16));
    }, 16 * 250);
  });
}

/* ------------------------------------------------------------------ */
/* I2C devices                                                         */
/* ------------------------------------------------------------------ */
export interface I2CDevice {
  begin(): void;
  write(v: number): void;
  read?(): number;
  stop?(): void;
}

/** DS1307 real-time clock: gives the computer's time (plus the offset set by the program). */
export class Ds1307 implements I2CDevice {
  private ptr = 0;
  private first = true;
  private offset = 0; // ms
  private pending: number[] = [];
  begin() {
    this.first = true;
    this.pending = [];
  }
  private now() {
    return new Date(Date.now() + this.offset);
  }
  private regs(): number[] {
    const d = this.now();
    const bcd = (n: number) => ((Math.floor(n / 10) << 4) | n % 10);
    return [bcd(d.getSeconds()), bcd(d.getMinutes()), bcd(d.getHours()), d.getDay() + 1, bcd(d.getDate()), bcd(d.getMonth() + 1), bcd(d.getFullYear() % 100)];
  }
  write(v: number) {
    if (this.first) {
      this.ptr = v;
      this.first = false;
      return;
    }
    this.pending.push(v);
  }
  stop() {
    if (!this.pending.length) return;
    // The program sets the time: keep the difference with the real clock
    const r = this.regs();
    this.pending.forEach((v, i) => (r[this.ptr + i] = v));
    const dec = (v: number) => (v >> 4) * 10 + (v & 15);
    const d = this.now();
    d.setHours(dec(r[2] & 0x3f), dec(r[1]), dec(r[0] & 0x7f));
    this.offset += d.getTime() - this.now().getTime();
    this.pending = [];
  }
  read() {
    return this.regs()[this.ptr++ % 7] ?? 0;
  }
}

/** WS2812 LED strip: a long high pulse is a 1, a short one a 0; 24 bits per LED (green, red, blue). */
export function ws2812(runner: AVRRunner, pin: number, onPixel: (i: number, r: number, g: number, b: number) => void) {
  let rise = 0;
  let lastFall = 0;
  let bits = 0;
  let value = 0;
  runner.onPin(pin, (high, c) => {
    if (high) {
      if (c - lastFall > 16 * 40) bits = value = 0; // > 40 µs at 0 V: a new frame starts
      rise = c;
      return;
    }
    lastFall = c;
    value = (value << 1) | (c - rise > 9 ? 1 : 0);
    bits++;
    if (bits % 24 === 0) {
      onPixel(bits / 24 - 1, (value >> 8) & 0xff, (value >> 16) & 0xff, value & 0xff);
      value = 0;
    }
  });
}

/** Stepper with 4 coil inputs: each change of the coil pattern is one step forward or back. */
export function stepper(runner: AVRRunner, pins: number[], onStep: (dir: number) => void) {
  const SEQ = [0b0011, 0b0110, 0b1100, 0b1001];
  let last = -1;
  const update = () => {
    const pattern = pins.reduce((v, p, i) => v | ((runner.isHigh(p) ? 1 : 0) << i), 0);
    const idx = SEQ.indexOf(pattern);
    if (idx < 0) return;
    if (last >= 0 && idx !== last) onStep(((idx - last + 4) % 4) === 1 ? 1 : -1);
    last = idx;
  };
  for (const p of pins) runner.onPin(p, update);
}

/** DHT22: answers the start signal with 40 bits (humidity, temperature, checksum). */
export function dht22(runner: AVRRunner, pin: number, read: () => { t: number; h: number }) {
  let fall = 0;
  runner.setInput(pin, true);
  runner.onPin(pin, (high, c) => {
    if (!high) {
      fall = c;
      return;
    }
    if (!fall || c - fall < 16 * 800) return; // not a start signal
    fall = 0;
    const { t, h } = read();
    const hv = Math.round(h * 10);
    const tv = Math.round(Math.abs(t) * 10) | (t < 0 ? 0x8000 : 0);
    const bytes = [hv >> 8, hv & 0xff, tv >> 8, tv & 0xff];
    bytes.push((bytes[0] + bytes[1] + bytes[2] + bytes[3]) & 0xff);
    const levels: [boolean, number][] = [[false, 80], [true, 80]];
    for (const byte of bytes) for (let i = 7; i >= 0; i--) levels.push([false, 50], [true, (byte >> i) & 1 ? 70 : 26]);
    levels.push([false, 50], [true, 0]);
    let at = 16 * 60; // the sensor answers ~60 µs after the start signal ends
    for (const [lvl, us] of levels) {
      runner.cpu.addClockEvent(() => runner.setInput(pin, lvl), at);
      at += us * 16;
    }
  });
}


/** HD44780 character LCD behind a PCF8574 I2C backpack. */
export class LcdI2C implements I2CDevice {
  readonly ddram = new Uint8Array(128).fill(32);
  private ac = 0;
  private shift = 0; // display shift (commands 0x18 / 0x1C)
  private on = true; // display on / off (command 0x08 / 0x0C)
  private fourBit = false;
  /** Custom characters: 8 glyphs × 8 rows, 5 bits each (bit 4 = leftmost column, as on a real HD44780). */
  readonly cgram = new Uint8Array(64);
  private cg = false;
  private cgAddr = 0;
  private high: number | null = null;
  private last = 0;
  dirty = true;
  constructor(readonly cols: number, readonly rows: number) {}
  begin() {}
  /** Backlight of the I2C module (bit 3 of each byte). */
  light = true;
  write(v: number) {
    const light = !!(v & 0x08);
    if (light !== this.light) (this.light = light), (this.dirty = true);
    const en = v & 0x04;
    if (this.last & 0x04 && !en) this.nibble(this.last >> 4, this.last & 0x01);
    this.last = v;
  }
  private nibble(n: number, rs: number) {
    if (!this.fourBit) {
      this.exec(n << 4, rs);
      return;
    }
    if (this.high === null) this.high = n;
    else {
      const byte = (this.high << 4) | n;
      this.high = null;
      this.exec(byte, rs);
    }
  }
  private exec(b: number, rs: number) {
    this.dirty = true;
    if (rs) {
      if (this.cg) {
        this.cgram[this.cgAddr & 63] = b & 0x1f;
        this.cgAddr = (this.cgAddr + 1) & 63;
        return;
      }
      this.ddram[this.ac & 0x7f] = b;
      this.ac = (this.ac + 1) & 0x7f;
      return;
    }
    if (b & 0x80) {
      this.cg = false;
      this.ac = b & 0x7f;
    } else if (b & 0x40) {
      this.cg = true;
      this.cgAddr = b & 0x3f;
    } else if (b & 0x20) this.fourBit = !(b & 0x10);
    else if (b === 0x01) {
      this.cg = false; // the next letters go to the screen again
      this.ddram.fill(32);
      this.ac = 0;
      this.shift = 0;
    } else if ((b & 0xfe) === 0x02) {
      this.cg = false;
      this.ac = 0;
      this.shift = 0;
    } else if ((b & 0xf8) === 0x18) this.shift = (this.shift + (b & 4 ? 39 : 1)) % 40;
    else if ((b & 0xf8) === 0x08) this.on = !!(b & 4);
  }
  /** Characters in display order (row by row). */
  characters(): Uint8Array {
    const start = [0x00, 0x40, 0x14, 0x54];
    const out = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) out[r * this.cols + c] = this.on ? this.ddram[start[r] + ((c + this.shift) % 40)] : 32;
    return out;
  }
}

/** Font for the Wokwi LCD element: its normal characters, with the custom glyphs in codes 0-7. */
export function lcdFontWithGlyphs(base: Uint8Array, cgram: Uint8Array): Uint8Array {
  const f = new Uint8Array(base);
  for (let row = 0; row < 64; row++) {
    const v = cgram[row] & 0x1f;
    let rev = 0; // Wokwi draws bit 0 as the leftmost column
    for (let x = 0; x < 5; x++) if (v & (1 << (4 - x))) rev |= 1 << x;
    f[row] = rev;
  }
  return f;
}

/** SSD1306 OLED 128×64 (horizontal and page addressing). */
/** TM1637 : bytes on two wires, least significant bit first, a 9th clock for the acknowledge.
 *  Start = DIO falls while CLK is high ; stop = DIO rises while CLK is high. */
export class Tm1637 {
  readonly seg = new Uint8Array(6);
  on = false;
  level = 7;
  dirty = true;
  private clk = true;
  private dio = true;
  private started = false;
  private bit = 0;
  private cur = 0;
  private bytes: number[] = [];
  setClk(high: boolean) {
    if (high && !this.clk && this.started) {
      if (this.bit < 8) {
        if (this.dio) this.cur |= 1 << this.bit;
        this.bit++;
      } else {
        this.bytes.push(this.cur); // 9th clock: acknowledge
        this.bit = this.cur = 0;
      }
    }
    this.clk = high;
  }
  setDio(high: boolean) {
    if (this.clk && high !== this.dio) {
      if (!high) (this.started = true), (this.bit = this.cur = 0), (this.bytes = []);
      else if (this.started) this.stop();
    }
    this.dio = high;
  }
  private stop() {
    this.started = false;
    const [cmd, ...data] = this.bytes;
    if (cmd === undefined) return;
    if ((cmd & 0xc0) === 0xc0) {
      let a = cmd & 0x0f;
      for (const d of data) if (a < 6) this.seg[a++] = d;
      this.dirty = true;
    } else if ((cmd & 0xc0) === 0x80) {
      this.on = !!(cmd & 0x08);
      this.level = cmd & 7;
      this.dirty = true;
    }
  }
}

/** HT16K33: 4 digits on the I2C bus (memory of 16 bytes: digits at 0, 2, 6, 8, the colon at 4). */
export class Ht16k33 implements I2CDevice {
  private ram = new Uint8Array(16);
  private ptr = 0;
  private first = true;
  private awake = false;
  private shown = false;
  level = 7;
  dirty = true;
  get on() { return this.awake && this.shown; }
  get cells() { return [0, 2, 6, 8].map((a) => this.ram[a]); }
  get colon() { return !!(this.ram[4] & 2); }
  begin() { this.first = true; }
  write(v: number) {
    if (this.first) {
      this.first = false;
      if (v < 0x10) this.ptr = v;
      else if ((v & 0xf0) === 0x20) this.awake = !!(v & 1);
      else if ((v & 0xf0) === 0x80) this.shown = !!(v & 1);
      else if ((v & 0xf0) === 0xe0) this.level = (v & 15) >> 1;
    } else this.ram[this.ptr++ & 15] = v;
    this.dirty = true;
  }
}
/** PCA9685: 16 outputs, 4 registers each from 0x06 (start and end of the pulse), the rate in 0xFE. */
export class Pca9685 implements I2CDevice {
  private reg = new Uint8Array(256);
  private ptr = 0;
  private first = true;
  dirty = true;
  constructor() { this.reg[0] = 0x11, this.reg[0xfe] = 0x1e; for (let i = 0; i < 16; i++) this.reg[9 + 4 * i] = 0x10; }
  get hz() { return 25e6 / 4096 / (this.reg[0xfe] + 1); }
  /** Part of the time each output is on, 0 to 1. */
  get duty() {
    return Array.from({ length: 16 }, (_, i) => {
      const [a, b, c, d] = this.reg.subarray(6 + 4 * i, 10 + 4 * i);
      if (this.reg[0] & 0x10 || d & 0x10) return 0;
      if (b & 0x10) return 1;
      return ((((d & 15) << 8) | c) - (((b & 15) << 8) | a) + 4096) % 4096 / 4096;
    });
  }
  begin() { this.first = true; }
  write(v: number) {
    if (this.first) return void ((this.first = false), (this.ptr = v));
    if (this.ptr !== 0xfe || this.reg[0] & 0x10) this.reg[this.ptr] = v; // the rate can only be set while it sleeps
    if (this.reg[0] & 0x20) this.ptr = (this.ptr + 1) & 255;
    this.dirty = true;
  }
  read() { const v = this.reg[this.ptr]; if (this.reg[0] & 0x20) this.ptr = (this.ptr + 1) & 255; return v; }
}
/** MAX7219: 8 digits, 16 bits at a time, taken when CS goes back up. */
export class Max7219 {
  private reg = new Uint8Array(16);
  private word = 0;
  private clk = false;
  din = false;
  dirty = true;
  /** Digit 8 is the one on the left; its segments are in the other order (bit 6 = A … bit 0 = G). */
  get cells() { return Array.from({ length: 8 }, (_, i) => { const v = this.reg[8 - i]; let o = v & 0x80; for (let b = 0; b < 7; b++) if (v & (1 << b)) o |= 64 >> b; return o; }); }
  get on() { return !!(this.reg[12] & 1) || !!(this.reg[15] & 1); }
  get level() { return (this.reg[10] & 15) >> 1; }
  setClk(high: boolean) {
    if (high && !this.clk) this.word = ((this.word << 1) | (this.din ? 1 : 0)) & 0xffff;
    this.clk = high;
  }
  latch() {
    this.reg[(this.word >> 8) & 15] = this.word & 255;
    this.dirty = true;
  }
}

export class Oled implements I2CDevice {
  readonly vram = new Uint8Array(1024);
  private mode: 'ctrl' | 'cmd' | 'data' = 'ctrl';
  private single = false;
  private args: number[] = [];
  private pending = 0;
  private addrMode = 2;
  private col = 0;
  private page = 0;
  private c0 = 0;
  private c1 = 127;
  private p0 = 0;
  private p1 = 7;
  dirty = true;
  /** SH1106 : its memory is 132 columns wide, the screen starts at column 2. */
  offset = 0;
  /** Contrast set by the program (command 0x81), 0 to 255. */
  contrast = 0xcf;
  /** Panel lit or asleep (0xAF / 0xAE): the picture stays in memory. */
  on = true;
  /** Rows of the screen: the program sets it with the multiplex command (0xA8): 64, or 32 for a 128×32 screen. */
  rows = 64;
  begin() {
    this.mode = 'ctrl';
  }
  write(v: number) {
    if (this.mode === 'ctrl') {
      this.single = !!(v & 0x80);
      this.mode = v & 0x40 ? 'data' : 'cmd';
      return;
    }
    if (this.mode === 'data') this.data(v);
    else this.cmd(v);
    if (this.single) this.mode = 'ctrl';
  }
  private data(v: number) {
    const x = this.col - this.offset;
    if (x >= 0 && x < 128) this.vram[this.page * 128 + x] = v;
    this.dirty = true;
    if (this.addrMode === 0) {
      if (++this.col > this.c1) {
        this.col = this.c0;
        if (++this.page > this.p1) this.page = this.p0;
      }
    } else if (this.col < 127 + this.offset) this.col++;
  }
  private cmd(v: number) {
    if (this.pending) {
      this.args.push(v);
      if (--this.pending) return;
      const [op, a, b] = this.args;
      if (op === 0x20) this.addrMode = a & 3;
      if (op === 0x21) [this.c0, this.c1, this.col] = [a & 127, b & 127, a & 127];
      if (op === 0x22) [this.p0, this.p1, this.page] = [a & 7, b & 7, a & 7];
      if (op === 0x81) (this.contrast = a), (this.dirty = true);
      if (op === 0xa8) {
        const rows = (a & 63) + 1;
        if (rows !== this.rows) this.dirty = true;
        this.rows = rows >= 16 ? rows : 64;
      }
      return;
    }
    const argc: Record<number, number> = { 0x20: 1, 0x21: 2, 0x22: 2, 0x81: 1, 0x8d: 1, 0xa8: 1, 0xd3: 1, 0xd5: 1, 0xd9: 1, 0xda: 1, 0xdb: 1 };
    if (argc[v]) {
      this.args = [v];
      this.pending = argc[v];
    } else if (v === 0xae || v === 0xaf) (this.on = v === 0xaf), (this.dirty = true);
    else if (v >= 0xb0 && v <= 0xb7) this.page = v & 7;
    else if (v <= 0x0f) this.col = (this.col & 0xf0) | v;
    else if (v >= 0x10 && v <= 0x1f) this.col = ((v & 0x0f) << 4) | (this.col & 0x0f);
  }
}

/** ILI9341 colour screen on the SPI bus: only the commands that draw (window, memory write) are followed. */
export class Ili9341 {
  readonly img: Uint8ClampedArray;
  dirty = true;
  dc = false; // the D/C pin: low = a command, high = data
  private cmd = 0;
  private params: number[] = [];
  private x0 = 0; private x1 = 239; private y0 = 0; private y1 = 319;
  private cx = 0; private cy = 0;
  private hi = -1;
  scroll = 0; // first memory row shown at the top (vertical scrolling, command 0x37)
  /** dx, dy: where the picture starts in the memory of the chip. */
  constructor(readonly w = 240, readonly h = 320, private dx = 0, private dy = 0) {
    this.img = new Uint8ClampedArray(w * h * 4);
    this.x1 = w - 1, this.y1 = h - 1;
    for (let i = 3; i < this.img.length; i += 4) this.img[i] = 255;
  }
  /** What the screen shows: the memory, moved up by the scrolling. */
  view(): Uint8ClampedArray {
    if (!this.scroll) return this.img;
    const n = this.scroll * this.w * 4;
    const out = new Uint8ClampedArray(this.img.length);
    out.set(this.img.subarray(n));
    out.set(this.img.subarray(0, n), this.img.length - n);
    return out;
  }
  feed(b: number) {
    if (!this.dc) {
      this.cmd = b;
      this.params = [];
      if (b === 0x2c) {
        this.cx = this.x0;
        this.cy = this.y0;
        this.hi = -1;
      }
      return;
    }
    if (this.cmd === 0x37) {
      this.params.push(b);
      if (this.params.length === 2) {
        this.scroll = ((this.params[0] << 8) | this.params[1]) % this.h;
        this.dirty = true;
      }
      return;
    }
    if (this.cmd === 0x2a || this.cmd === 0x2b) {
      this.params.push(b);
      if (this.params.length === 4) {
        const [a, c, d, e] = this.params;
        const lo = (a << 8) | c;
        const hi = (d << 8) | e;
        if (this.cmd === 0x2a) [this.x0, this.x1] = [lo - this.dx, hi - this.dx];
        else [this.y0, this.y1] = [lo - this.dy, hi - this.dy];
      }
    } else if (this.cmd === 0x2c) {
      if (this.hi < 0) {
        this.hi = b;
        return;
      }
      const c = (this.hi << 8) | b;
      this.hi = -1;
      if (this.cx >= 0 && this.cy >= 0 && this.cx < this.w && this.cy < this.h) {
        const i = (this.cy * this.w + this.cx) * 4;
        this.img[i] = ((c >> 11) & 31) * 255 / 31;
        this.img[i + 1] = ((c >> 5) & 63) * 255 / 63;
        this.img[i + 2] = (c & 31) * 255 / 31;
        this.dirty = true;
      }
      if (++this.cx > this.x1) {
        this.cx = this.x0;
        if (++this.cy > this.y1) this.cy = this.y0;
      }
    }
  }
}

/** micro SD card on the SPI bus: the SD commands the Arduino « SD » library uses, on an 8 MB FAT16 disk kept in memory.
 *  The files written by the program can then be read back (list and content). */
export class SdCard {
  private blocks = new Map<number, Uint8Array>();
  private out: number[] = [];
  private cmd: number[] = [];
  private writing: { block: number; got: number[] } | null = null;
  private waitToken = false;
  private appCmd = false;
  static readonly SECTORS = 16384; // 8 MB
  private static readonly SPC = 2; // sectors per cluster
  private static readonly FAT_SECTORS = 32;
  private static readonly ROOT_ENTRIES = 512;
  changed = 0; // goes up at each block written
  constructor() {
    // FAT16 « superfloppy » boot sector (no partition table)
    const b = new Uint8Array(512);
    b.set([0xeb, 0x3c, 0x90], 0);
    b.set([...'BLOCSARD'].map((c) => c.charCodeAt(0)), 3);
    const w16 = (o: number, v: number) => ((b[o] = v & 0xff), (b[o + 1] = v >> 8));
    w16(11, 512);
    b[13] = SdCard.SPC;
    w16(14, 1); // reserved sectors
    b[16] = 2; // FATs
    w16(17, SdCard.ROOT_ENTRIES);
    w16(19, SdCard.SECTORS);
    b[21] = 0xf8;
    w16(22, SdCard.FAT_SECTORS);
    w16(24, 32);
    w16(26, 64);
    b[36] = 0x80;
    b[38] = 0x29;
    b.set([...'BLOCS      FAT16   '].map((c) => c.charCodeAt(0)), 43);
    b[510] = 0x55;
    b[511] = 0xaa;
    this.blocks.set(0, b);
    for (const f of [1, 1 + SdCard.FAT_SECTORS]) this.blocks.set(f, Uint8Array.from([0xf8, 0xff, 0xff, 0xff, ...new Array(508).fill(0)]));
  }
  private block(n: number) {
    return this.blocks.get(n) ?? new Uint8Array(512);
  }
  /** One byte exchanged with the Arduino: what it sends in, what the card answers out. */
  transfer(v: number): number {
    const reply = this.out.length ? this.out.shift()! : 0xff;
    if (this.writing) {
      if (this.waitToken) {
        if (v === 0xfe) this.waitToken = false;
        return reply;
      }
      this.writing.got.push(v);
      if (this.writing.got.length === 514) {
        this.blocks.set(this.writing.block, Uint8Array.from(this.writing.got.slice(0, 512)));
        this.writing = null;
        this.changed++;
        this.out.push(0x05, 0x00, 0x00, 0xff); // accepted, busy, ready
      }
      return reply;
    }
    if (!this.cmd.length && (v & 0xc0) !== 0x40) return reply;
    this.cmd.push(v);
    if (this.cmd.length < 6) return reply;
    const [c0, a1, a2, a3, a4] = this.cmd;
    this.cmd = [];
    const n = c0 & 0x3f;
    const arg = ((a1 << 24) | (a2 << 16) | (a3 << 8) | a4) >>> 0;
    const app = this.appCmd;
    this.appCmd = false;
    this.out.push(0xff); // the answer comes one byte later
    if (n === 0) this.out.push(0x01);
    else if (n === 8) this.out.push(0x01, 0x00, 0x00, 0x01, 0xaa);
    else if (n === 55) (this.appCmd = true), this.out.push(0x01);
    else if (n === 41 && app) this.out.push(0x00);
    else if (n === 58) this.out.push(0x00, 0x80, 0xff, 0x80, 0x00); // standard capacity: addresses in bytes
    else if (n === 9 || n === 10) {
      // CSD / CID: an SD 1.0 card of 8 MB
      const csd = [0x00, 0x26, 0x00, 0x32, 0x5f, 0x59, 0x83, 0xc8, 0x3e, 0x48, 0x7f, 0x80, 0x0a, 0x40, 0x00, 0x01];
      this.out.push(0x00, 0xff, 0xfe, ...csd, 0xff, 0xff);
    } else if (n === 17) {
      const data = this.block(Math.floor(arg / 512));
      this.out.push(0x00, 0xff, 0xfe, ...data, 0xff, 0xff);
    } else if (n === 24) {
      this.out.push(0x00);
      this.writing = { block: Math.floor(arg / 512), got: [] };
      this.waitToken = true;
    } else if (n === 13) this.out.push(0x00, 0x00);
    else this.out.push(0x00);
    return reply;
  }
  /** The files of the root folder, with their content. */
  files(): { name: string; data: Uint8Array }[] {
    const fatStart = 1, rootStart = 1 + 2 * SdCard.FAT_SECTORS, rootSecs = (SdCard.ROOT_ENTRIES * 32) / 512, dataStart = rootStart + rootSecs;
    const fat = (cl: number) => {
      const s = this.block(fatStart + Math.floor((cl * 2) / 512));
      const o = (cl * 2) % 512;
      return s[o] | (s[o + 1] << 8);
    };
    const out: { name: string; data: Uint8Array }[] = [];
    for (let sec = 0; sec < rootSecs; sec++) {
      const s = this.block(rootStart + sec);
      for (let e = 0; e < 512; e += 32) {
        if (s[e] === 0) return out;
        if (s[e] === 0xe5 || s[e + 11] & 0x18) continue; // deleted, volume label or folder
        const nm = String.fromCharCode(...s.subarray(e, e + 8)).trimEnd();
        const ex = String.fromCharCode(...s.subarray(e + 8, e + 11)).trimEnd();
        let cl = s[e + 26] | (s[e + 27] << 8);
        const size = (s[e + 28] | (s[e + 29] << 8) | (s[e + 30] << 16) | (s[e + 31] << 24)) >>> 0;
        const data = new Uint8Array(size);
        let got = 0;
        for (let guard = 0; cl >= 2 && cl < 0xfff8 && got < size && guard < 10000; guard++) {
          for (let k = 0; k < SdCard.SPC && got < size; k++) {
            const blk = this.block(dataStart + (cl - 2) * SdCard.SPC + k);
            const n = Math.min(512, size - got);
            data.set(blk.subarray(0, n), got);
            got += n;
          }
          cl = fat(cl);
        }
        out.push({ name: ex ? `${nm}.${ex}` : nm, data });
      }
    }
    return out;
  }
}

/** The touch controller XPT2046 on the SPI bus: a command byte (0xD0 = x, 0x90 = y) then two bytes of answer (12 bits << 3). */
export class Xpt2046 {
  pressed = false;
  x = 0; // pixels of the screen
  y = 0;
  constructor(private w = 240, private h = 320) {}
  private out: number[] = [];
  transfer(v: number): number {
    const r = this.out.length ? this.out.shift()! : 0;
    if (v & 0x80) {
      const ch = (v >> 4) & 7;
      const raw = !this.pressed ? 0 : ch === 5 ? Math.round(200 + (this.x / (this.w - 1)) * 3700) : ch === 1 ? Math.round(200 + (this.y / (this.h - 1)) * 3700) : 0;
      const w = (raw & 0xfff) << 3;
      this.out = [(w >> 8) & 0xff, w & 0xff];
    }
    return r;
  }
}

/** MPU6050 accelerometer: registers 0x3B-0x48 give acceleration, temperature and rotation; the tilts come from the sliders. */
export class Mpu6050 implements I2CDevice {
  pitch = 0; // degrees, forward/backward
  roll = 0; // degrees, left/right
  shakeUntil = 0; // ms (performance.now): shaking until then
  private ptr = 0;
  private first = true;
  private regs = new Uint8Array(128);
  begin() {
    this.first = true;
  }
  write(v: number) {
    if (this.first) {
      this.ptr = v & 0x7f;
      this.first = false;
      if (this.ptr === 0x3b) this.sample();
      return;
    }
    this.regs[this.ptr] = v;
    this.ptr = (this.ptr + 1) & 0x7f;
  }
  private sample() {
    const p = (this.pitch * Math.PI) / 180, r = (this.roll * Math.PI) / 180;
    let ax = -Math.sin(p), ay = Math.sin(r) * Math.cos(p), az = Math.cos(r) * Math.cos(p);
    if (performance.now() < this.shakeUntil) {
      ax += (Math.random() - 0.5) * 3;
      ay += (Math.random() - 0.5) * 3;
      az += (Math.random() - 0.5) * 3;
    }
    const put = (i: number, v: number) => {
      const n = Math.max(-32768, Math.min(32767, Math.round(v))) & 0xffff;
      this.regs[i] = n >> 8;
      this.regs[i + 1] = n & 0xff;
    };
    put(0x3b, ax * 16384);
    put(0x3d, ay * 16384);
    put(0x3f, az * 16384);
    put(0x41, (25 - 36.53) * 340); // 25 °C
    for (const i of [0x43, 0x45, 0x47]) put(i, 0);
    this.regs[0x75] = 0x68; // WHO_AM_I
  }
  read() {
    if (this.ptr === 0x75) this.regs[0x75] = 0x68;
    const v = this.regs[this.ptr];
    this.ptr = (this.ptr + 1) & 0x7f;
    return v;
  }
}

/** MFRC522 badge reader on the SPI bus: enough registers for « wake up » (REQA/WUPA) and the anticollision that gives the badge number. */
export class Mfrc522 {
  uid: number[] | null = null; // the badge on the reader (4 bytes) or none
  private regs = new Uint8Array(64);
  private fifo: number[] = [];
  private addr = -1; // the register of the current SPI exchange, -1 = waiting for the address byte
  private read = false;
  end() {
    this.addr = -1;
  }
  transfer(v: number): number {
    if (this.addr < 0) {
      this.addr = (v >> 1) & 0x3f;
      this.read = !!(v & 0x80);
      return 0;
    }
    const reg = this.addr;
    this.addr = -1;
    if (this.read) return this.get(reg);
    this.set(reg, v);
    return 0;
  }
  private get(reg: number): number {
    if (reg === 0x09) return this.fifo.shift() ?? 0;
    if (reg === 0x0a) return this.fifo.length;
    if (reg === 0x06 || reg === 0x0c) return 0; // no error, all bits received
    if (reg === 0x37) return 0x92; // version 2.0
    return this.regs[reg];
  }
  private set(reg: number, v: number) {
    if (reg === 0x09) return void (this.fifo.length < 64 && this.fifo.push(v));
    if (reg === 0x0a) return void (v & 0x80 && (this.fifo = []));
    if (reg === 0x04) return void (v & 0x80 ? (this.regs[4] |= v & 0x7f) : (this.regs[4] &= ~v & 0x7f));
    if (reg === 0x01 && (v & 0x0f) === 0x0f) return void (this.regs = new Uint8Array(64), (this.fifo = []));
    this.regs[reg] = v;
    if (reg === 0x0d && v & 0x80 && (this.regs[1] & 0x0f) === 0x0c) this.transceive();
  }
  private transceive() {
    const d = this.fifo;
    this.fifo = [];
    const answer = (bytes: number[]) => ((this.fifo = bytes), (this.regs[4] |= 0x30));
    if (this.uid && (d[0] === 0x26 || d[0] === 0x52) && d.length === 1) answer([0x04, 0x00]);
    else if (this.uid && d[0] === 0x93 && d[1] === 0x20) answer([...this.uid, this.uid.reduce((a, b) => a ^ b, 0)]);
    else this.regs[4] |= 0x01; // timer: no badge answered
  }
}
