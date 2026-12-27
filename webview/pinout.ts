/* « Schéma des broches »: the mouse stays 2 seconds on a part or on the board, and its drawing appears with a coloured label on each pin. */
import { A, board, boardPins, chip, pinCode, pinName, pinNumber } from './boards';
import { type Circuit, type CPart, CircuitEditor, UNO, describePin, netSignals, partLabel, partPins, pinNeeds, sizeOf, wiringGuide } from './circuit';
import { ficheOf } from './fiches';
import { tftPinNames } from './newparts';
import { t } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

type Kind = 'num' | 'ana' | 'i2c' | 'spi' | 'uart' | 'plus' | 'gnd' | 'other';
const COLOUR: Record<Kind, string> = { num: '#7d1a86', ana: '#8a4300', i2c: '#6d6d00', spi: '#0b780b', uart: '#5454d4', plus: '#d42a35', gnd: '#000', other: 'none' };
const LEGEND: Record<Kind, string> = { num: 'Broche numérique', ana: 'Entrée analogique', i2c: 'I2C (écrans, capteurs)', spi: 'SPI (écran couleur, carte SD)', uart: 'Liaison série', plus: 'Alimentation +', gnd: 'GND (–)', other: 'Rôle spécial' };
interface Label { kind: Kind; text: string }
interface Pin { x: number; y: number; labels: Label[]; note: string; bad?: boolean; edge?: Edge }
type Edge = 'top' | 'bottom' | 'left' | 'right';

/* ---- the board: what each pin can do on the real chip ---- */
interface Roles { adc: (n: number) => string; ss: number; uart: Record<number, string>; extra: Record<number, string> }
const among = (list: number[], text: string): Record<number, string> => Object.fromEntries(list.map((n) => [n, text]));
const ESP32_ADC2 = [4, 0, 2, 15, 13, 12, 14, 27, 25, 26];
/** From the pins_arduino.h files of the cores and the datasheets of the chips. Keys: numbers printed on the board. */
const roles = (): Roles => {
  switch (chip()) {
    case 'esp32': return { ss: 5, uart: { 16: 'RX2', 17: 'TX2' }, extra: { ...among([34, 35, 36, 39], 'entrée seulement'), 25: 'DAC1', 26: 'DAC2', 2: 'LED · BOOT', 12: 'BOOT' },
      adc: (n) => (n >= 32 && n <= 39 ? 'ADC1' : ESP32_ADC2.includes(n) ? 'ADC2' : '') };
    case 's3': return { ss: 10, uart: {}, extra: { ...among([0, 3, 45, 46], 'BOOT'), 19: 'USB D–', 20: 'USB D+', 48: 'LED RGB', ...(board.id === 's3n16r8' ? among([35, 36, 37], 'prise par la mémoire') : {}) },
      adc: (n) => (n >= 1 && n <= 10 ? 'ADC1' : n >= 11 && n <= 20 ? 'ADC2' : '') };
    case 'c3': return { ss: 7, uart: { 20: 'RX', 21: 'TX' }, extra: { 2: 'BOOT', 8: 'LED · BOOT', 9: 'bouton BOOT' }, adc: (n) => (n <= 5 ? 'A' + n : '') };
    case '8266': return { ss: 8, uart: {}, extra: { 0: 'GPIO16', 1: 'GPIO5', 2: 'GPIO4', 3: 'GPIO0 · BOOT', 4: 'GPIO2 · LED · BOOT', 5: 'GPIO14', 6: 'GPIO12', 7: 'GPIO13', 8: 'GPIO15 · BOOT' }, adc: () => '' };
  }
  const mega = board.digital > 20;
  return { ss: mega ? 53 : 10, adc: () => '', uart: mega ? { 0: 'RX', 1: 'TX', 19: 'RX1', 18: 'TX1', 17: 'RX2', 16: 'TX2', 15: 'RX3', 14: 'TX3' } : { 0: 'RX', 1: 'TX' }, extra: { ...among(mega ? [2, 3, 18, 19, 20, 21] : [2, 3], 'interruption'), 13: 'LED' } };
};
function boardLabels(name: string, r: Roles): Label[] {
  const bare = name.replace(/\.\d$/, '');
  if (bare === 'GND') return [{ kind: 'gnd', text: 'GND' }];
  if (bare === '5V') return [{ kind: 'plus', text: '5 V' }];
  if (/^3(\.3V|V3)$/.test(bare)) return [{ kind: 'plus', text: '3,3 V' }];
  if (bare === 'VIN') return [{ kind: 'plus', text: 'VIN' }];
  if (/^[RT]X\d?$/.test(bare) && pinNumber(name) === null) { // the USB cable's serial port
    const n = chip() === 'esp32' ? (bare[0] === 'T' ? 1 : 3) : chip() === 's3' ? (bare[0] === 'T' ? 43 : 44) : -1;
    return [...(n < 0 ? [] : [{ kind: 'num' as Kind, text: String(n) }]), { kind: 'uart', text: bare }];
  }
  const plain = bare === 'SDA' ? board.sda : bare === 'SCL' ? board.scl : null;
  const n = plain ?? pinNumber(bare);
  if (n === null) return [{ kind: 'other', text: bare === 'EN' || bare === 'RST' ? 'RESET' : bare }];
  const esp = !!board.esp, old = chip() === '8266', analog = n >= A;
  // the number printed on the board (on an ESP32, A0 of the blocks has a GPIO number too)
  const gpio = analog ? (esp && !old ? board.esp!.analog[n - A] : -1) : n;
  const out: Label[] = [];
  if (gpio >= 0) out.push({ kind: 'num', text: old ? 'D' + gpio : (!esp && board.pwm.has(n) ? '~' : '') + gpio });
  const adc = analog && (!esp || old) ? 'A' + (n - A) : r.adc(gpio);
  if (adc) out.push({ kind: 'ana', text: adc });
  if (n === board.sda) out.push({ kind: 'i2c', text: 'SDA' });
  if (n === board.scl) out.push({ kind: 'i2c', text: 'SCL' });
  if (n === board.mosi) out.push({ kind: 'spi', text: 'MOSI' });
  if (n === board.miso) out.push({ kind: 'spi', text: 'MISO' });
  if (n === board.sck) out.push({ kind: 'spi', text: 'SCK' });
  if (gpio === r.ss) out.push({ kind: 'spi', text: 'SS' });
  if (r.uart[gpio]) out.push({ kind: 'uart', text: r.uart[gpio] });
  if (r.extra[gpio]) out.push({ kind: 'other', text: t(r.extra[gpio]) });
  return out;
}
/** What is wired on each pin of the board. */
function usesOf(c: Circuit): Map<number, string> {
  const out = new Map<number, Set<string>>();
  for (const p of c.parts) {
    if (p.type === 'resistor' || p.type === 'breadboard') continue;
    for (const x of partPins(p)) for (const n of netSignals(c, `${p.id}:${x}`).sigs) if (typeof n === 'number') out.set(n, (out.get(n) ?? new Set()).add(partLabel(c, p)));
  }
  return new Map([...out].map(([n, l]) => [n, [...l].join(', ')]));
}

/* ---- the parts: where each pin goes ---- */
const NEED_KIND: Record<string, Kind> = { GND: 'gnd', '5V': 'plus', fort: 'plus', '3.3V': 'plus', digital: 'num', pwm: 'num', analog: 'ana', sda: 'i2c', scl: 'i2c', mosi: 'spi', miso: 'spi', sck: 'spi' };
function partPinsLabelled(c: Circuit, p: CPart, info: { name: string; x: number; y: number }[], placed: boolean): Pin[] {
  if (p.type === 'breadboard') {
    const say: [string, Kind, string, string][] = [['tn1', 'gnd', '–', 'toute la ligne est reliée'], ['tp1', 'plus', '+', 'toute la ligne est reliée'], ['c1', 'other', 'a b c d e', 'les 5 trous d’une colonne sont reliés'], ['h1', 'other', 'f g h i j', 'les 5 trous d’une colonne sont reliés'], ['bp1', 'plus', '+', 'toute la ligne est reliée'], ['bn1', 'gnd', '–', 'toute la ligne est reliée']];
    return say.flatMap(([n, kind, text, note]): Pin[] => { const at = info.find((x) => x.name === n); return at ? [{ x: at.x, y: at.y, labels: [{ kind, text }], note: t(note), edge: 'left' }] : []; });
  }
  const needs = pinNeeds(p), guide = new Map(wiringGuide(c, p).map((g) => [g.raw, g])), printed = p.type === 'tft' && p.tftChip ? tftPinNames(p.tftChip) : {};
  return info.flatMap((x): Pin[] => {
    const g = guide.get(x.name);
    if (!g && /^[12]\.r$/.test(x.name)) return []; // the other side of a button: the same contact
    const kind = NEED_KIND[needs[x.name]] ?? 'other';
    const text = printed[x.name] ?? (g ? g.pin.replace(/ \(.*/, '') : x.name.replace(/\.\d$/, ''));
    if (!g) return [{ ...x, labels: [{ kind, text: p.type === 'resistor' ? describePin(c, `${p.id}:${x.name}`).split(' : ').pop()! : text }], note: ['custom', 'alim', 'resistor'].includes(p.type) ? '' : t(x.name === 'COM.2' ? 'la même que COM.1' : 'non utilisée') }];
    return [{ ...x, edge: p.type === 'ir' || p.type === 'rgb' ? 'bottom' : undefined, labels: [{ kind, text }], note: '→ ' + t(placed && g.now !== 'rien' ? g.now.replace('3.3V, 5V', '3V3 (3,3 V)') : g.need.replace(/ \(sinon.*/, '')), bad: placed && g.now !== 'rien' && !g.ok }];
  });
}

/* ---- the drawing ---- */
const CHIP = (s: string) => s.length * 6.7 + 12;
function layout(pins: Pin[], w: number, h: number, isBoard: boolean): { svg: string; W: number; H: number; pic: [number, number]; s: number; turn: boolean } {
  const near = (p: Pin, W: number, H: number): Edge => {
    const d: [number, Edge][] = [[p.y, 'top'], [H - p.y, 'bottom'], [p.x, 'left'], [W - p.x, 'right']];
    return d.sort((a, b) => a[0] - b[0])[0][1];
  };
  /** On a part: pins side by side go up or down, pins one above the other go left or right. */
  const ofPart = (p: Pin): Edge => {
    const next = pins.filter((q) => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return next && (pins.length > 2 || Math.abs(next.x - p.x) < w / 2) && Math.abs(next.x - p.x) > Math.abs(next.y - p.y) ? (p.y < h / 2 ? 'top' : 'bottom') : p.x < w / 2 ? 'left' : 'right';
  };
  for (const p of pins) p.edge ??= !isBoard ? ofPart(p) : board.id === 'megapro' ? (p.x < w / 2 ? 'left' : 'right') : board.id === 'mega' && p.x > 360 ? 'right' : near(p, w, h);
  // a board with its pins above and below is turned: its labels then stand in two columns
  const turn = isBoard && pins.filter((p) => p.edge === 'top' || p.edge === 'bottom').length > pins.length / 2;
  if (turn) {
    const next: Record<Edge, Edge> = { top: 'right', right: 'bottom', bottom: 'left', left: 'top' };
    for (const p of pins) [p.x, p.y, p.edge] = [h - p.y, p.x, next[p.edge!]];
    [w, h] = [h, w];
  }
  const row = pins.length > 40 ? 17 : 20;
  const pitchOf = (e: Edge) => {
    const ys = [...new Set(pins.filter((p) => p.edge === e).map((p) => Math.round(p.y)))].sort((a, b) => a - b);
    return ys.length > 1 ? (ys[ys.length - 1] - ys[0]) / (ys.length - 1) : 10;
  };
  const gap = { left: pitchOf('left'), right: pitchOf('right') }, pitch = Math.min(gap.left, gap.right);
  const s = isBoard ? board.id === 'megapro' ? 2.1 : Math.min(Math.max(row / pitch, 0.9), 2.4, 640 / Math.max(w, h)) : Math.min(2, 380 / w, 260 / h);
  for (const p of pins) (p.x *= s), (p.y *= s);
  w *= s, h *= s;
  // two pins on the same line: the wire of the inner one goes between two holes
  const step = (p: Pin) => {
    const flat = p.edge === 'left' || p.edge === 'right', along = flat ? p.y : p.x;
    const out = (q: Pin) => ({ left: q.x, right: w - q.x, top: q.y, bottom: h - q.y })[p.edge!];
    return pins.some((q) => q !== p && q.edge === p.edge && Math.abs((flat ? q.y : q.x) - along) < 2 && out(q) < out(p) - 2) ? (p.edge === 'left' ? gap.left * s : p.edge === 'right' ? -gap.right * s : 9.6 * s) / 2 : 0;
  };
  const part = (e: Edge) => pins.filter((p) => p.edge === e).sort((a, b) => a.x + step(a) - b.x - step(b));
  const top = part('top'), bottom = part('bottom'), cut = (l: Pin[]) => Math.ceil(l.length / 2);
  const cols: { left: [Pin, number][]; right: [Pin, number][] } = { left: [], right: [] };
  for (const k of ['left', 'right'] as const) {
    const up = k === 'left' ? top.slice(0, cut(top)).reverse() : top.slice(cut(top)), down = k === 'left' ? bottom.slice(0, cut(bottom)) : bottom.slice(cut(bottom)).reverse();
    const mid = pins.filter((p) => p.edge === k).sort((a, b) => a.y + step(a) - b.y - step(b));
    const at: number[] = [];
    mid.forEach((p, i) => at.push(i ? Math.max(p.y + step(p), at[i - 1] + row) : p.y + step(p)));
    const shift = mid.reduce((a, p, i) => a + at[i] - p.y - step(p), 0) / (mid.length || 1);
    const first = Math.min(-14, (mid.length ? at[0] - shift : 0) - row), last = Math.max(h + 14, (mid.length ? at[at.length - 1] - shift : 0) + row);
    up.forEach((p, i) => cols[k].push([p, first - (up.length - 1 - i) * row]));
    mid.forEach((p, i) => cols[k].push([p, at[i] - shift]));
    down.forEach((p, i) => cols[k].push([p, last + i * row]));
  }
  const all = [...cols.left, ...cols.right].map(([, y]) => y), y0 = Math.min(0, ...all.map((y) => y - 12)), y1 = Math.max(h, ...all.map((y) => y + 12));
  const wide = (p: Pin) => p.labels.reduce((a, l) => a + CHIP(l.text) + 3, 0) + (p.note ? p.note.length * 5.9 + 8 : 0);
  const L = Math.max(0, ...cols.left.map(([p]) => wide(p))) + (cols.left.length ? 26 : 0), R = Math.max(0, ...cols.right.map(([p]) => wide(p))) + (cols.right.length ? 26 : 0);
  let svg = '', text = '';
  for (const k of ['left', 'right'] as const) for (const [p, y] of cols[k]) {
    const dir = k === 'left' ? -1 : 1, edge = k === 'left' ? 0 : w, main = p.labels[0]?.kind ?? 'other', ink = main === 'gnd' ? '#8b929c' : main === 'other' ? '#8b929c' : COLOUR[main], q = step(p);
    const path = p.edge === 'left' || p.edge === 'right' ? `M${p.x} ${p.y}${q ? `l${5 * dir} ${q}` : ''}H${edge + 5 * dir}L${edge + 16 * dir} ${y}H${edge + 24 * dir}` : `M${p.x} ${p.y}${q ? `l${q} ${p.edge === 'top' ? -5 : 5}` : ''}V${y}H${edge + 24 * dir}`;
    svg += `<path d="${path}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="3.4"/><path d="${path}" fill="none" stroke="${ink}" stroke-width="1.7"/><circle cx="${p.x}" cy="${p.y}" r="3.2" fill="${ink}" stroke="#fff"/>`;
    let x = edge + 26 * dir;
    for (const l of p.labels) {
      const lw = CHIP(l.text), at = dir < 0 ? x - lw : x;
      text += `<rect x="${at}" y="${y - 8}" width="${lw}" height="16" rx="2.5" fill="${COLOUR[l.kind]}"${l.kind === 'gnd' || l.kind === 'other' ? ' stroke="#8b929c"' : ''}/><text class="${l.kind === 'other' ? 'po-t' : 'po-w'}" x="${at + lw / 2}" y="${y + 3.8}" text-anchor="middle">${esc(l.text)}</text>`;
      x += (lw + 3) * dir;
    }
    if (p.note) text += `<text class="po-n${p.bad ? ' po-bad' : ''}" x="${x + 4 * dir}" y="${y + 3.8}" text-anchor="${dir < 0 ? 'end' : 'start'}">${esc(p.note)}${p.bad ? ' ⚠' : ''}</text>`;
  }
  return { svg: svg + text, W: L + w + R, H: y1 - y0, pic: [L, -y0], s, turn };
}

/** The models whose sentence is not the one of their family. */
const roleOf = (p: CPart): string | null =>
  p.type === 'lcd' && p.lcdBus === 'parallele' ? 'Deux lignes de 16 lettres, branché directement, sans module I2C.' :
  p.type === 'lcd' && p.rows === 4 ? 'Quatre lignes de 20 lettres, branché sur 4 fils (SDA, SCL, VCC, GND).' :
  p.type === 'oled' && p.oledChip === 'st7567' ? 'Écran LCD à points, avec une lumière derrière : dessins et texte.' :
  p.type === 'tft' && p.tftChip === 'st7735' ? 'Un écran 128×160 en 65 000 couleurs, commandé par le bus SPI.' : null;

/** Fills the card. `part` null: the board. */
async function draw(card: HTMLElement, c: Circuit, part: CPart | null, placed: boolean): Promise<void> {
  const el: any = part ? CircuitEditor.pictureOf(part) : document.createElement(board.tag);
  if (part?.type === 'led' || part?.type === 'button') el.setAttribute('color', part.color ?? (part.type === 'led' ? 'red' : 'blue'));
  if (part?.type === 'resistor') el.setAttribute('value', String(part.value ?? 220));
  const pic = document.createElement('div');
  pic.className = 'po-pic';
  pic.append(el);
  card.append(pic);
  await el.updateComplete;
  const info: { name: string; x: number; y: number }[] = (el.pinInfo ?? []).map((p: any) => ({ name: p.name, x: p.x, y: p.y }));
  // the drawings of Wokwi: their real size, without the margin kept for the wires
  const art = part && el.tagName.startsWith('WOKWI') ? el.shadowRoot?.querySelector('svg')?.getBoundingClientRect() : null, o = pic.getBoundingClientRect();
  const [w, h] = part ? (art?.width ? [Math.max(art.right - o.left, ...info.map((p) => p.x)), Math.max(art.bottom - o.top, ...info.map((p) => p.y))] : sizeOf(part)) : [Math.max(pic.offsetWidth, ...info.map((p) => p.x + 5)), Math.max(pic.offsetHeight, ...info.map((p) => p.y + 5))];
  let pins: Pin[];
  if (part) pins = partPinsLabelled(c, part, info, placed);
  else {
    const r = roles(), uses = usesOf(c);
    pins = info.map((p) => {
      const n = pinNumber(p.name.replace(/\.\d$/, ''));
      return { x: p.x, y: p.y, labels: boardLabels(p.name, r), note: n !== null && uses.has(n) ? '◂ ' + uses.get(n) : '' };
    });
  }
  const kinds = [...new Set(pins.flatMap((p) => p.labels.map((l) => l.kind)))], f = part && ficheOf(part.type);
  const d = layout(pins, w, h, !part), title = part ? (placed ? partLabel(c, part) : card.dataset.name || partLabel(c, part)) : board.label;
  const about = part ? (f ? `${t(roleOf(part) ?? f.role)}${f.tension === '—' ? '' : ` ${t('Tension')} : ${t(f.tension)}.`}` : '') : t(board.esp ? 'Toutes les broches travaillent en 3,3 V : jamais 5 V dessus.' : 'Le signe ~ marque les broches PWM (lumière ou vitesse réglable).');
  const more = !part && ['esp32', 's3'].includes(chip()) ? t('ADC2 : ne marche pas pendant que le Wi-Fi est allumé.') : '';
  pic.style.cssText = `left:${d.pic[0]}px;top:${d.pic[1]}px;width:${w}px;height:${h}px;transform:${d.turn ? `translate(${h * d.s}px,0) rotate(90deg) ` : ''}scale(${d.s})`;
  const stage = document.createElement('div');
  stage.className = 'po-stage';
  stage.style.cssText = `width:${d.W}px;height:${d.H}px`;
  stage.append(pic);
  stage.insertAdjacentHTML('beforeend', `<svg width="${d.W}" height="${d.H}"><g transform="translate(${d.pic[0]} ${d.pic[1]})">${d.svg}</g></svg>`);
  card.insertAdjacentHTML('afterbegin', `<b class="po-h">${esc(title)}</b><p>${esc([about, more].filter(Boolean).join(' '))}</p>`);
  card.append(stage);
  card.insertAdjacentHTML('beforeend', `<div class="po-legend">${(Object.keys(LEGEND) as Kind[]).filter((k) => kinds.includes(k)).map((k) => `<span><i style="background:${COLOUR[k]}"></i>${esc(t(k === 'num' && board.esp && !part ? 'Broche numérique (et PWM)' : k === 'other' && part ? 'Autre' : LEGEND[k]))}</span>`).join('')}</div>`);
}

/** The name in the list of components, without the words written in its picture. */
export const palName = (el: HTMLElement) => (Array.from(el.childNodes).filter((n) => n.textContent!.trim()).pop()?.textContent ?? '').trim();

export interface PinoutHost {
  on: () => boolean;
  /** False while the simulation runs or a wire is being drawn. */
  free: () => boolean;
  circuit: () => Circuit;
  /** A part of the list of components. */
  sample: (key: string) => CPart | null;
}
const WAIT = 2000;
export function initPinout(host: PinoutHost) {
  let over = '', timer = 0, leave = 0, turn = 0, card: HTMLElement | null = null;
  const hide = () => {
    clearTimeout(timer), clearTimeout(leave);
    turn++;
    card?.remove();
    card = null, over = '';
  };
  /** « c:<id> » in the montage (also under a wire or on a pin), « l:<name> » in the list. */
  const under = (e: MouseEvent): [string, HTMLElement] | null => {
    const at = e.target as HTMLElement, item = at.closest?.<HTMLElement>('.palette [data-pal]');
    if (item) return ['l:' + item.dataset.pal, item];
    if (!at.closest?.('#stage') || document.getElementById('board-menu')) return null;
    const el = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>('.cpart')).find(Boolean);
    return el ? ['c:' + el.dataset.id, el] : null;
  };
  const show = async (key: string, el: HTMLElement) => {
    const id = key.slice(2), placed = key[0] === 'c', mine = ++turn;
    const part = !placed ? host.sample(id) : id === UNO ? null : host.circuit().parts.find((p) => p.id === id);
    if (part === undefined || (!placed && !part) || !el.isConnected || !host.free()) return;
    const box = document.createElement('div');
    box.id = 'pinout';
    box.setAttribute('role', 'tooltip');
    box.style.visibility = 'hidden';
    if (!placed) box.dataset.name = palName(el);
    document.body.append(box);
    card = box;
    await draw(box, placed ? host.circuit() : { ...host.circuit(), parts: [part!], wires: [] }, part, placed);
    if (mine !== turn) return box.remove();
    document.getElementById('hover-tip')?.remove();
    const m = 10, k = Math.min(1, (innerWidth - 2 * m) / box.offsetWidth, (innerHeight - 2 * m) / box.offsetHeight), w = box.offsetWidth * k, h = box.offsetHeight * k, r = el.getBoundingClientRect();
    // beside the part when there is room, over it otherwise
    const left = r.right + m + w < innerWidth ? r.right + m : r.left - m - w > 0 ? r.left - m - w : (innerWidth - w) / 2;
    box.style.transform = `scale(${k})`;
    box.style.left = left + 'px';
    box.style.top = Math.max(m, Math.min(r.top + r.height / 2 - h / 2, innerHeight - h - m)) + 'px';
    box.style.visibility = '';
  };
  document.addEventListener('mouseover', (e) => {
    if (card?.contains(e.target as Node)) return clearTimeout(leave);
    const hit = under(e);
    if (hit && hit[0] === over) return clearTimeout(leave);
    if (card) { // a short moment to reach the card
      clearTimeout(leave);
      leave = window.setTimeout(hide, 300);
      return;
    }
    hide();
    if (!hit || e.buttons || !host.on() || !host.free()) return;
    over = hit[0];
    timer = window.setTimeout(() => void show(hit[0], hit[1]), WAIT);
  });
  for (const k of ['pointerdown', 'keydown', 'wheel'] as const) document.addEventListener(k, hide, { capture: true, passive: true });
  document.addEventListener('mouseleave', hide);
  window.addEventListener('blur', hide);
}

/** For the C++ editor of the app: every pin, what it can do and what is wired on it. */
export interface PinFact { n: string; can: string; use: string; parts: string[]; pwm: boolean; ana: boolean; out: boolean; inn: boolean }
export function pinFacts(c: Circuit): PinFact[] {
  const names = usesOf(c), types = new Map<number, Set<string>>(), r = roles();
  for (const p of c.parts) if (p.type !== 'resistor' && p.type !== 'breadboard' && p.type !== 'alim') for (const x of partPins(p)) for (const n of netSignals(c, `${p.id}:${x}`).sigs) if (typeof n === 'number') types.set(n, (types.get(n) ?? new Set()).add(p.type));
  const out = new Map<string, PinFact>();
  for (const n of boardPins()) {
    const code = pinCode(n), l = boardLabels(pinName(n), r), inputOnly = (r.extra[Number(code)] ?? '') === 'entrée seulement', old = out.get(code);
    out.set(code, {
      n: code, can: l.filter((x) => !/^(num|plus|gnd)$/.test(x.kind)).map((x) => x.text).join(' · '), use: names.get(n) ?? old?.use ?? '', parts: [...(types.get(n) ?? old?.parts ?? [])],
      pwm: board.pwm.has(n) && !inputOnly, ana: n >= A || (!!board.esp && l.some((x) => x.kind === 'ana')), out: !inputOnly && !board.analogOnly.includes(n), inn: !board.analogOnly.includes(n),
    });
  }
  return [...out.values()];
}

/** The drawing of the board for the C++ editor: its picture as text, and the place of each pin in per cent. */
export async function boardPicture(): Promise<{ svg: string; w: number; h: number; pins: { n: string; x: number; y: number }[] } | null> {
  const el: any = document.createElement(board.tag), box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-3000px;top:0;visibility:hidden';
  box.append(el), document.body.append(box);
  try {
    await el.updateComplete;
    const root: ParentNode = el.shadowRoot ?? el, svg = root.querySelector('svg');
    if (!svg) return null;
    const css = [...((el.constructor as any).elementStyles ?? [])].map((s: any) => s.cssText ?? '').join('');
    // the sizes written in the drawing: nothing is laid out while the page of the blocks is hidden
    const box4 = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number), len = (k: 'width' | 'height', i: number) => { const m = /^([\d.]+)(mm|px)?$/.exec(svg.getAttribute(k) ?? ''); return m ? Number(m[1]) * (m[2] === 'mm' ? 96 / 25.4 : 1) : box4[i] || 300; };
    const w = len('width', 2), h = len('height', 3), copy = svg.cloneNode(true) as SVGSVGElement, style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = css, copy.prepend(style);
    copy.setAttribute('width', String(w)), copy.setAttribute('height', String(h));
    const pins = ((el.pinInfo ?? []) as { name: string; x: number; y: number }[]).flatMap((p) => { const bare = p.name.replace(/\.\d$/, ''), n = bare === 'SDA' ? board.sda : bare === 'SCL' ? board.scl : pinNumber(bare); return n === null ? [] : [{ n: pinCode(n), x: p.x, y: p.y }]; });
    return { svg: new XMLSerializer().serializeToString(copy), w, h, pins };
  } finally { box.remove(); }
}
