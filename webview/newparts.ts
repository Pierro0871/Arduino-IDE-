/* Parts and boards drawn here: small colour screens (ST7735, ST7789), 6 digits TM1637, 16-channel PCA9685, breadboard power supply. */
const pin = (name: string, x: number, y: number) => ({ name, x, y, signals: [] });

/* ---------- Colour screens: 1.8" ST7735 (128 × 160) and 2.0" ST7789 (240 × 320) ---------- */
const TFTS: Record<string, { w: number; h: number; px: [number, number]; at: [number, number, number, number]; pcb: string; name: string; pins: [string, string][]; x0: number; step: number }> = {
  // [our name, what is printed on the module]
  st7735: { w: 140, h: 224, px: [128, 160], at: [6, 24, 128, 160], pcb: '#a8202a', name: '1.8 TFT SPI 128*160', x0: 17, step: 15.2, pins: [['LED', 'LED'], ['SCK', 'SCK'], ['MOSI', 'SDA'], ['D/C', 'A0'], ['RST', 'RESET'], ['CS', 'CS'], ['GND', 'GND'], ['VCC', 'VCC']] },
  st7789: { w: 140, h: 226, px: [240, 320], at: [8, 20, 124, 165], pcb: '#1b2f5e', name: 'GMT020-02-7P', x0: 19, step: 17, pins: [['GND', 'GND'], ['VCC', 'VCC'], ['SCK', 'SCL'], ['MOSI', 'SDA'], ['RST', 'RST'], ['D/C', 'DC'], ['CS', 'CS']] },
};
export const tftPinNames = (chip: string): Record<string, string> => Object.fromEntries(TFTS[chip].pins);
class TftModule extends HTMLElement {
  canvas: HTMLCanvasElement | null = null;
  private get m() { return TFTS[this.getAttribute('chip') ?? ''] ?? TFTS.st7789; }
  connectedCallback() {
    if (this.canvas) return;
    const m = this.m, [x, y, w, h] = m.at;
    this.innerHTML = `<div class="mod" style="width:${m.w}px;height:${m.h}px">
      <svg width="${m.w}" height="${m.h}" style="position:absolute;left:0;top:0"><rect width="${m.w}" height="${m.h}" rx="5" fill="${m.pcb}"/>
        ${[[8, 8], [m.w - 8, 8], [8, m.h - 30], [m.w - 8, m.h - 30]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.6" fill="#d9c27a"/><circle cx="${a}" cy="${b}" r="2.2" fill="#fff"/>`).join('')}
        <rect x="${x - 3}" y="${y - 5}" width="${w + 6}" height="${h + 14}" rx="2" fill="#15171b"/><text x="${m.w / 2}" y="11" font-size="7" fill="#fff" text-anchor="middle" font-family="sans-serif">${m.name}</text>
        ${m.pins.map(([, s], i) => `<text x="${m.x0 + i * m.step}" y="${m.h - 14}" font-size="5.4" fill="#fff" text-anchor="middle" font-family="monospace">${s}</text><circle cx="${m.x0 + i * m.step}" cy="${m.h - 7}" r="3" fill="#d9c27a"/><circle cx="${m.x0 + i * m.step}" cy="${m.h - 7}" r="1.5" fill="#333"/>`).join('')}</svg>
      <canvas width="${m.px[0]}" height="${m.px[1]}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:#000"></canvas></div>`;
    this.canvas = this.querySelector('canvas');
  }
  get pinInfo() { const m = this.m; return m.pins.map(([name], i) => pin(name, m.x0 + i * m.step, m.h - 7)); }
}

/* ---------- 6 digits on a TM1637: a point after each digit ---------- */
class Tm1637SixModule extends HTMLElement {
  private seg: any[] = [];
  connectedCallback() {
    if (this.seg.length) return;
    this.innerHTML = `<div class="mod" style="width:190px;height:84px"><div class="mod-board" style="left:0;top:0;width:190px;height:84px;background:#1c4f8a"></div>
      ${[0, 1].map((k) => `<wokwi-7segment digits="3" pins="none" color="red" style="position:absolute;left:${7 + k * 88}px;top:9px;transform:scale(.618);transform-origin:0 0"></wokwi-7segment>`).join('')}
      <div class="mod-pins" style="left:63px;top:70px">${['CLK', 'DIO', 'VCC', 'GND'].map((n) => `<span style="width:16px;font-size:7px">${n}</span>`).join('')}</div></div>`;
    this.seg = Array.from(this.querySelectorAll('wokwi-7segment'));
    this.show([], false, 7);
  }
  /** cells: 6 bytes from left to right (bit 0 = A … bit 7 = the point) */
  show(cells: ArrayLike<number>, on: boolean, level: number) {
    this.seg.forEach((e, k) => {
      e.values = Array.from({ length: 24 }, (_, i) => (on && (cells[k * 3 + (i >> 3)] ?? 0) & (1 << (i & 7)) ? 1 : 0));
      e.style.opacity = String(0.45 + (0.55 * level) / 7);
    });
  }
  get pinInfo() { return ['CLK', 'DIO', 'VCC', 'GND'].map((n, i) => pin(n, 71 + i * 16, 80)); }
}

/* ---------- PCA9685: 16 PWM outputs on the I2C bus ---------- */
class PcaModule extends HTMLElement {
  private horns: SVGElement[] = [];
  private bars: SVGElement[] = [];
  private vals: SVGElement[] = [];
  connectedCallback() {
    if (this.firstChild) return;
    const x = (i: number) => 34 + i * 15.6 + Math.floor(i / 4) * 5;
    this.innerHTML = `<svg width="300" height="130" viewBox="0 0 300 130" font-family="monospace"><rect width="300" height="130" rx="6" fill="#14508c"/>
      <text x="160" y="124" font-size="8" fill="#cfe0f5" text-anchor="middle">PCA9685 · 16 × 12 bits PWM</text>
      <rect x="128" y="98" width="46" height="14" rx="1" fill="#1b1d22"/><rect x="190" y="96" width="34" height="18" rx="2" fill="#2c8a4a"/><text x="207" y="108" font-size="7" fill="#fff" text-anchor="middle">V+ GND</text>
      ${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${x(i)} 0)"><rect x="-6" y="70" width="12" height="7" fill="#e6c229"/><rect x="-6" y="77" width="12" height="7" fill="#c33"/><rect x="-6" y="84" width="12" height="7" fill="#222"/>
        <text y="67" font-size="6.5" fill="#fff" text-anchor="middle">${i}</text>
        <rect x="-5.5" y="8" width="11" height="22" rx="2" fill="#0c355f"/><rect data-bar="${i}" x="-4.5" y="29" width="9" height="0" fill="#ffd34d"/>
        <circle cy="45" r="7" fill="#e9edf2"/><path data-horn="${i}" d="M-1.6 0 L0 -7 L1.6 0 Z" transform="translate(0 45) rotate(-90)" fill="#1f2a37"/><text data-val="${i}" y="59" font-size="5" fill="#cfe0f5" text-anchor="middle"></text></g>`).join('')}
      ${PcaModule.PINS.map((n, i) => `<text x="17" y="${22 + i * 16}" font-size="6.5" fill="#fff">${n}</text><circle cx="8" cy="${20 + i * 16}" r="3.2" fill="#d9c27a"/>`).join('')}</svg>`;
    const all = (k: string) => Array.from(this.querySelectorAll<SVGElement>(`[data-${k}]`));
    this.horns = all('horn'), this.bars = all('bar'), this.vals = all('val');
  }
  static PINS = ['GND', 'OE', 'SCL', 'SDA', 'VCC', 'V+'];
  /** duty: 0 to 1 for each output; hz: a servo is read when the outputs work at 40 to 70 Hz. */
  show(duty: number[], hz: number) {
    const servo = hz >= 40 && hz <= 70;
    duty.forEach((d, i) => {
      if (!this.bars[i]) return;
      this.bars[i].setAttribute('height', String(20 * d)), this.bars[i].setAttribute('y', String(29 - 20 * d));
      const us = (d * 1e6) / hz, on = servo && us >= 400 && us <= 2600, a = Math.max(0, Math.min(180, Math.round(((us - 544) * 180) / 1856)));
      if (on) this.horns[i].setAttribute('transform', `translate(0 45) rotate(${a - 90})`);
      this.vals[i].textContent = !d ? '' : on ? a + '°' : Math.round(d * 100) + '%';
    });
  }
  get pinInfo() { return PcaModule.PINS.map((n, i) => pin(n, 8, 20 + i * 16)); }
}

/* ---------- Power supply for a breadboard (Elegoo Power MB V2) ---------- */
class PowerModule extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    const p = (n: string, x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#d9c27a"/><text x="${x}" y="${y < 50 ? y + 11 : y - 6}" font-size="6.5" fill="#fff" text-anchor="middle">${n}</text>`;
    this.innerHTML = `<svg width="170" height="100" viewBox="0 0 170 100" font-family="monospace"><rect width="170" height="100" rx="5" fill="#23262d"/>
      <rect x="-4" y="30" width="34" height="38" rx="3" fill="#0d0e11"/><circle cx="6" cy="49" r="9" fill="#333"/><circle cx="6" cy="49" r="3" fill="#c9ccd2"/>
      <rect x="142" y="34" width="30" height="30" rx="2" fill="#c9ccd2"/><text x="157" y="52" font-size="7" fill="#333" text-anchor="middle">USB</text>
      <rect x="44" y="38" width="20" height="22" rx="2" fill="#f2f2f2"/><rect x="48" y="42" width="12" height="14" rx="1" fill="#2f6fd0"/>
      <circle cx="76" cy="49" r="3.5" fill="#46e06a"/><rect x="88" y="40" width="18" height="18" fill="#111"/><rect x="112" y="40" width="18" height="18" fill="#111"/>
      <text x="85" y="72" font-size="8" fill="#fff" text-anchor="middle">Power MB V2</text>
      ${PowerModule.PINS.map(([n, s, x, y]) => p(s, x, y) .replace('<circle', `<circle data-n="${n}"`)).join('')}</svg>`;
  }
  static PINS: [string, string, number, number][] = [['5V', '5V', 40, 9], ['GND', 'GND', 60, 9], ['3.3V', '3.3V', 110, 9], ['GND.2', 'GND', 130, 9]];
  get pinInfo() { return PowerModule.PINS.map(([n, , x, y]) => pin(n, x, y)); }
}

/* ---------- Boards ---------- */
interface Pcb { w: number; h: number; pcb: string; ink: string; name: string; chip: [number, number, number, number, string]; usb: [number, number][]; led: [number, number, string]; pins: [string, string, number, number, number][] } // name, printed, x, y, side of the text
/** A row of pins: « printed=name », « -printed » for a pin that nothing uses here. */
const row = (list: string, x0: number, y: number, step: number, side: number): Pcb['pins'] =>
  list.split(' ').map((v, i) => { const [a, b] = v.split('='); return [a.startsWith('-') ? '' : b ?? (/^\d+$/.test(a) ? 'D' + a : a), a.replace(/^-/, ''), x0 + i * step, y, side]; });
const S3_ROWS = [
  ...row('3V3 -3V3 RST=EN 4 5 6 7 15 16 17 18 8 3 46 9 10 11 12 13 14 5V G=GND.1', 13, 8, 14.4, 1),
  ...row('G=GND.2 TX RX 1 2 42 41 40 39 38 37 36 35 0 45 48 47 21 20 19 G=GND.3 G=GND.4', 13, 112, 14.4, -1),
];
const s3 = (name: string): Pcb => ({ w: 330, h: 120, pcb: '#17191d', ink: '#fff', name, chip: [24, 32, 104, 56, 'ESP32-S3'], usb: [[312, 28], [312, 68]], led: [226, 60, '#fff'], pins: S3_ROWS });
const PCBS: Record<string, Pcb> = {
  esp32s3: s3('ESP32-S3-WROOM-1'), s3n16r8: s3('ESP32-S3 · N16R8'),
  esp32c3: { w: 170, h: 120, pcb: '#14161a', ink: '#fff', name: 'C3 SuperMini', chip: [66, 42, 34, 34, 'C3'], usb: [[-6, 42]], led: [118, 48, '#3aa0ff'], pins: [...row('5V G=GND.1 3.3=3V3 4 3 2 1 0', 22, 9, 18, 1), ...row('5 6 7 8 9 10 20 21', 22, 111, 18, -1)] },
  esp8266: { w: 240, h: 130, pcb: '#17212c', ink: '#fff', name: 'NodeMCU', chip: [22, 38, 72, 54, 'ESP8266MOD'], usb: [[222, 50]], led: [106, 48, '#3aa0ff'], pins: [
    ...row('A0 -RSV -RSV -SD3 -SD2 -SD1 -CMD -SD0 -CLK G=GND.1 3V3 EN RST G=GND.2 VIN', 15, 8, 15, 1), ...row('D0 D1 D2 D3 D4 -3V3 G=GND.3 D5 D6 D7 D8 RX TX G=GND.4 -3V3', 15, 122, 15, -1)] },
  megapro: { w: 200, h: 300, pcb: '#1c4fa0', ink: '#fff', name: 'MEGA 2560 PRO', chip: [74, 120, 44, 44, '2560'], usb: [[80, -6]], led: [96, 86, '#ffb13d'], pins: [
    ...Array.from({ length: 32 }, (_, i): Pcb['pins'][0] => [String(22 + i), String(22 + i), i % 2 ? 26 : 12, 30 + (i >> 1) * 16, i % 2 ? 3 : 2]),
    ...['5V', '5V.1', 'GND.1', 'GND.2', '3.3V', 'RESET', ...Array.from({ length: 22 }, (_, i) => String(i)), ...Array.from({ length: 16 }, (_, i) => 'A' + i), 'GND.3', 'GND.4', 'VIN', 'AREF']
      .map((n, i): Pcb['pins'][0] => [n, n.replace(/^GND.*/, 'G').replace(/\.1$/, '').replace('RESET', 'RST'), i % 2 ? 188 : 174, 14 + (i >> 1) * 11.6, i % 2 ? 2 : 4])] },
};
class BoardPicture extends HTMLElement {
  private get m() { return PCBS[this.tagName.slice(3).toLowerCase()]; }
  connectedCallback() {
    if (this.firstChild) return;
    const m = this.m, [cx, cy, cw, ch, chip] = m.chip, small = m.w === 200 ? 5 : 6;
    const text = ([, s, x, y, side]: Pcb['pins'][0]) => side === 1 ? [x, y + 12, 'middle'] : side === -1 ? [x, y - 7, 'middle'] : side === 3 ? [x + 6, y + 2, 'start'] : side === 4 ? [x - 6, y + 2, 'end'] : [x, y - 4.6, 'middle'];
    this.innerHTML = `<svg width="${m.w}" height="${m.h}" viewBox="0 0 ${m.w} ${m.h}" style="overflow:visible" font-family="monospace"><rect width="${m.w}" height="${m.h}" rx="6" fill="${m.pcb}"/>
      ${m.usb.map(([x, y]) => `<rect x="${x}" y="${y}" width="${m.w === 200 ? 34 : 24}" height="${m.w === 200 ? 22 : m.w === 330 ? 24 : 32}" rx="4" fill="#c9ccd2"/>`).join('')}
      <rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="2" fill="${cw > 50 ? '#b9bdc4' : '#0b0c0e'}"/><text x="${cx + cw / 2}" y="${cy + ch / 2 + 3}" font-size="${cw > 50 ? 9 : 8}" fill="${cw > 50 ? '#33373d' : '#cfd3da'}" text-anchor="middle">${chip}</text>
      <text x="${m.w === 330 ? 232 : m.w === 240 ? 160 : m.w === 200 ? 96 : 132}" y="${m.w === 200 ? 186 : m.w === 170 ? 72 : m.h / 2 + 22}" font-size="${m.w === 170 ? 7.5 : 9}" font-weight="700" fill="${m.ink}" text-anchor="middle">${m.name}</text>
      <circle data-led cx="${m.led[0]}" cy="${m.led[1]}" r="4" fill="#3a3f47"/>
      ${m.pins.map((p) => { const [x, y, a] = text(p); return `<circle cx="${p[2]}" cy="${p[3]}" r="${small === 5 ? 2.8 : 3.4}" fill="#d9c27a"/><circle cx="${p[2]}" cy="${p[3]}" r="1.4" fill="#222"/><text x="${x}" y="${y}" font-size="${small}" fill="${p[0] ? m.ink : '#8b929c'}" text-anchor="${a}">${p[1]}</text>`; }).join('')}</svg>`;
  }
  /** The LED on the board (the same names as the pictures of Wokwi). */
  set led1(on: boolean) { this.querySelector('[data-led]')?.setAttribute('fill', on ? this.m.led[2] : '#3a3f47'); }
  set led13(on: boolean) { this.led1 = on; }
  get pinInfo() { return this.m.pins.filter((p) => p[0]).map(([n, , x, y]) => pin(n, x, y)); }
}
for (const id of Object.keys(PCBS)) if (!customElements.get('ba-' + id)) customElements.define('ba-' + id, class extends BoardPicture {});

for (const [tag, cls] of [['ba-tft', TftModule], ['ba-tm1637-6', Tm1637SixModule], ['ba-pca9685', PcaModule], ['ba-alim', PowerModule]] as const)
  if (!customElements.get(tag)) customElements.define(tag, cls as any);
