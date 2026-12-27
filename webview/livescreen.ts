/* « Écrire sur l'écran »: the big picture of a screen, drawn from the blocks. Every change made on it goes straight
 * into the blocks, and every change of the blocks is drawn again: there is no other copy of the page. */
import { icon as lineIcon } from './icons';
import * as Blockly from 'blockly/core';
import { state } from './state';
import { type CPart, tftDim } from './circuit';
import { filmOf, keysText, now, parseKeys, parseSpans, seenNow, spansText, symbolOf, symbolOrigin, valueNow } from './film';
import { timeline } from './timeline';
import { glyphBits } from './lcdpix';
import { type Photo, photoRgba } from './photo';
import { alone, moment, setWay, together, wayOf } from './passages';
import { contrast, type Fault, faults, readable, type Thing } from './legible';
import { css565, inkOf565, paperOf } from './tftpaper';
import { styleDialog } from './screenall';
import { ECR_ICONES } from './generator';
import { c565, colourBlocks, coloursHtml, copyStretch, dropStretch, isClear, keepSeen, kindOf, layerInfo, layersHtml, moveNextTo, moveStretch, setLayer, sortable, startsPage, Stretch, stretchOf, tryHtml, TryRow, unitOf } from './screenpanels';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type B = Blockly.Block;
type Kind = 'lcd' | 'oled' | 'tft';
export interface ValueChoice { label: string; json: any; unit?: string; short?: string } // what can be shown: variables, sensors
export interface LiveHost {
  ws: Blockly.WorkspaceSvg;
  part: CPart;
  label: string;
  values: () => ValueChoice[];
  t: (s: string) => string;
  tools: [string, () => void][]; // other windows: drawings, animations…
  closed?: () => void;
  blocks?: () => void; // shows the blocks beside the small window
  changed?: () => void; // something outside the blocks: the name of a layer, a colour
  colours?: [string, string][]; // the ready-made colours: [name, 0xRRRR]
  speed?: () => void; // plays the program and measures the pictures per second
  look?: (done: () => void) => void; // the same style on every page
  together?: (f: () => void) => void; // the part and the blocks changed in one Ctrl+Z
  patch?: (p: Partial<CPart>) => void; // changes the part itself (its default colours)
  say?: (text: string, ok?: boolean) => void;
  others?: () => { label: string; run: () => void }[]; // the other screens of the project, checked too
  kept?: (page: any[] | null, pic: string, put: (blocks: any[], colour?: string) => void) => void; // « Mes pages »
  time?: boolean; // open on the timeline
  where?: (l: { label: string; run: () => void }[]) => void; // the page and the element shown
  select?: string; // a block to show first
  /** The real screen follows: off (not linked), on, old (the program of the board is another one). */
  real?: { state: () => 'off' | 'on' | 'old'; open: () => void };
  conds?: () => ValueChoice[]; // « bouton appuyé »…
}
interface Item { b: B; x: number; y: number; w: number; h: number; draw: (g: Pen) => void; over: number; off?: boolean; gone?: boolean }
interface View { name: string; items: Item[]; all: Item[]; other: B[]; blocks: B[]; after: B | null; into: Blockly.Connection | null; back?: View; film?: B; symbol?: string }
interface Pen { px: (x: number, y: number, w?: number, h?: number, c?: string) => void; text: (s: string, x: number, y: number, size: number, c?: string) => void; wipe: (x: number, y: number, w: number, h: number) => void; pic: (img: CanvasImageSource, x: number, y: number, w: number, h: number) => void }

export const screenKind = (p: CPart): Kind | null => (p.type === 'lcd' || p.type === 'oled' || p.type === 'tft' ? p.type : null);
/** Size in letters and in pixels; an LCD letter takes 6 × 9 pixels with its gap. */
export function screenGrid(p: CPart) {
  const kind = screenKind(p)!, [tw, th] = tftDim(p), k = kind === 'tft' && tw === 240 ? 2 : 1; // k: dots of the screen for one dot of a letter
  return { ...gridOf(p, kind, tw, th, k), kind, k };
}
function gridOf(p: CPart, k: Kind, tw: number, th: number, dot: number) {
  if (k === 'lcd') return { cols: p.rows === 4 ? 20 : 16, rows: p.rows === 4 ? 4 : 2, cw: 6, ch: 9, w: (p.rows === 4 ? 20 : 16) * 6, h: (p.rows === 4 ? 4 : 2) * 9 };
  if (k === 'oled') return { cols: 21, rows: (p.oledRows ?? 64) / 8, cw: 6, ch: 8, w: 128, h: p.oledRows ?? 64 };
  return { cols: 20, rows: 20, cw: 6 * dot, ch: 8 * dot, w: tw, h: th };
}

/* ---------- Values of the blocks ---------- */
const input = (b: B, n: string) => b.getInputTargetBlock(n);
const constant = (b: B, n: string): number | null => {
  const x = input(b, n);
  return x?.type === 'math_number' ? Number(x.getFieldValue('NUM')) : x?.type === 'film_val' ? valueNow(x) : null;
};
/** While the timeline is open, a change makes a key frame. */
let recording = false;
const ANIMATED = /^(X|Y|X1|Y1|X2|Y2|W|H|R|COL|ROW|VALUE)$/;
const keyTime = () => Math.round(now.t / 50) * 50;
/** Writes a number: in the block, or at the moment shown when it changes with time. */
function setValue(b: B, n: string, v: number) {
  const x = input(b, n);
  if (x?.type === 'film_val') {
    const k = parseKeys(x.getFieldValue('KEYS')), t = now.t > 1e8 ? k.at(-1)?.[0] ?? 0 : keyTime();
    x.setFieldValue(keysText([...k.filter((q) => q[0] !== t), [t, v]]), 'KEYS');
  } else if (x?.type === 'math_number') {
    const old = Number(x.getFieldValue('NUM'));
    if (old === v) return;
    if (recording && now.t > 0 && now.t < 1e8 && ANIMATED.test(n) && filmOf(b)) plug(b, n, { type: 'film_val', fields: { KEYS: keysText([[0, old], [keyTime(), v]]), EASE: '1' } });
    else x.setFieldValue(v, 'NUM');
  }
}
/** A symbol is drawn from its own place: what it moves by, in letters. */
let shiftBy = { col: 0, row: 0 };
/** « Essai »: the values tried in the editor, by name. */
const tries = new Map<string, string>();
const tried = (x: B | null) => (x && tries.size ? tries.get(nameOf(x)) : undefined);
const at = (b: B, n: string, def: number) => {
  const c = constant(b, n), v = c === null ? Number(tried(input(b, n)) ?? NaN) : c;
  const o = Number.isNaN(v) ? def : v;
  if (!(shiftBy.col || shiftBy.row) || !/^(COL|ROW|FROM|TO|[XY][12]?)$/.test(n)) return o;
  const g = screenGrid(state.circuit.parts.find((p) => p.id === b.getFieldValue('PART'))!), z = sizeOf(b);
  return o + (/^(COL|X)/.test(n) ? shiftBy.col : shiftBy.row) * (n[0] === 'X' ? g.cw : n[0] === 'Y' ? g.ch : 1 / z);
};
/** The names shown for the values: those of the menu of values. */
let choicesNow: ValueChoice[] = [];
const shortOf = (c: ValueChoice) => c.short ?? c.label.slice(0, 10);
const choiceOf = (x: B) => choicesNow.find((c) => c.json.type === x.type && Object.entries(c.json.fields).every(([k, v]) => x.getFieldValue(k) === ((v as any).id ?? v)));
const nameOf = (x: B): string => choiceOf(x)?.label ?? (x.type === 'variables_get' || x.type === 'texte_get' ? (x.getField('VAR')?.getText() ?? '?') : x.toString().replace(/[{}]/g, '').slice(0, 24));
/** « Temp : {temperature} °C » : the text of an input, with its values between braces. */
export function markup(x: B | null, sample = false): string {
  if (!x) return '';
  if (x.type === 'text') return String(x.getFieldValue('TEXT') ?? '');
  if (x.type === 'math_number') return String(x.getFieldValue('NUM')).replace('.', ',');
  if (x.type === 'text_join') return x.inputList.filter((i) => i.connection).map((i) => markup(i.connection!.targetBlock(), sample)).join('');
  if (!sample) return `{${nameOf(x)}}`;
  const v = tried(x);
  if (v !== undefined) return v;
  return x.outputConnection?.getCheck()?.includes('String') ? 'texte' : x.outputConnection?.getCheck()?.includes('Boolean') ? 'oui' : '12';
}
const values = (x: B | null, out = new Map<string, any>()): Map<string, any> => {
  if (!x || x.type === 'text' || x.type === 'math_number') return out;
  if (x.type === 'text_join') x.inputList.forEach((i) => i.connection && values(i.connection.targetBlock(), out));
  else out.set(nameOf(x), Blockly.serialization.blocks.save(x));
  return out;
};
function plug(b: B, name: string, json: any) {
  const c = b.getInput(name)!.connection!;
  const old = c.targetBlock();
  if (json.type === 'text' && old?.type === 'text') return old.setFieldValue(json.fields.TEXT, 'TEXT');
  if (json.type === 'math_number' && old?.type === 'math_number') return old.setFieldValue(json.fields.NUM, 'NUM');
  if (old && !old.isShadow()) old.dispose(false);
  const back = c.targetBlock(); // the shadow that comes back
  if (back && back.type === json.type && (json.type === 'text' || json.type === 'math_number')) return plug(b, name, json);
  const made = Blockly.serialization.blocks.append({ ...json, x: undefined, y: undefined }, b.workspace, { recordUndo: true });
  c.connect(made.outputConnection!);
}
const T = (s: string) => ({ type: 'text', fields: { TEXT: s } });
const N = (n: number) => ({ type: 'math_number', fields: { NUM: n } });
/** The text typed by the user → the blocks. An unknown {name} stays as it is written. */
function setMarkup(b: B, name: string, s: string, choices: ValueChoice[]) {
  if (markup(input(b, name)) === s) return;
  const known = values(input(b, name));
  const parts: any[] = [];
  const add = (txt: string) => { if (!txt) return; const l = parts.at(-1); if (l?.type === 'text') l.fields.TEXT += txt; else parts.push(T(txt)); };
  let last = 0;
  for (const m of s.matchAll(/\{([^{}]+)\}/g)) {
    const json = known.get(m[1]) ?? choices.find((c) => c.label === m[1])?.json;
    if (!json) continue;
    add(s.slice(last, m.index));
    parts.push(json);
    last = m.index! + m[0].length;
  }
  add(s.slice(last));
  if (parts.length <= 1) return plug(b, name, parts[0] ?? T(''));
  plug(b, name, { type: 'text_join', extraState: { itemCount: parts.length }, inputs: Object.fromEntries(parts.map((p, i) => ['ADD' + i, { block: p }])) });
}

/* ---------- What each block draws ---------- */
const len = (s: string) => [...s].length;
type Shape = (b: B, g: ReturnType<typeof screenGrid>) => Omit<Item, 'b'> | null;
/** Letters of a double size: only the « grand » text of the OLED, whose lines and columns count double. */
const sizeOf = (b: B) => (b.type === 'comp_oled_print' && b.getFieldValue('SIZE') === '2' ? 2 : 1);
const line = (b: B, g: ReturnType<typeof screenGrid>, s: string, col: number, row: number, size = 1): Omit<Item, 'b'> => {
  const n = len(s), cols = Math.floor(g.cols / size);
  const cw = g.cw * size, ch = g.ch * size;
  const x = (col - 1) * cw, y = (row - 1) * ch; // the lines and columns of big letters are big too, as on the board
  const base = g.k;
  return { x, y, w: Math.max(1, n) * cw, h: ch, over: Math.max(0, col - 1 + n - cols), draw: (p) => (p.wipe(x, y, n * cw, ch), p.text([...s].slice(0, cols + 1).join(''), x, y, size * base)) };
};
/** Inside a frame, the whole lines leave one letter on each side. */
let margin = 0;
const aligned = (b: B, g: ReturnType<typeof screenGrid>, s: string, mode: number, row: number) => {
  const m = margin, cols = g.cols - 2 * m, n = Math.min(len(s), cols);
  const it = line(b, g, s, 1 + m + (mode === 0 ? 0 : mode === 1 ? Math.floor((cols - n) / 2) : cols - n), row);
  return { ...it, over: Math.max(0, len(s) - cols), draw: (p: Pen) => (p.wipe(m * g.cw, it.y, cols * g.cw, g.ch), it.draw(p)) }; // these blocks write the whole line
};
const hexColor = (b: B, n: string, def: string) => {
  const v = Number(input(b, n)?.getFieldValue('COLOR') ?? NaN);
  return Number.isNaN(v) ? def : `rgb(${((v >> 11) & 31) * 8},${((v >> 5) & 63) * 4},${(v & 31) * 8})`;
};
const txt = (b: B, n = 'TEXT') => markup(input(b, n), true);
const frame = (b: B): Omit<Item, 'b'> => {
  const x = at(b, 'X', 0), y = at(b, 'Y', 0), w = at(b, 'W', 40), h = at(b, 'H', 10), c = hexColor(b, 'COLOR', '');
  const mode = b.type.endsWith('_bar') ? 'bar' : String(b.getFieldValue('MODE') ?? '0');
  return { x, y, w, h, over: 0, draw: (p) => {
    if (mode === '2') return p.px(x, y, w, h, 'off');
    if (mode === '1') return p.px(x, y, w, h, c);
    p.px(x, y, w, 1, c); p.px(x, y + h - 1, w, 1, c); p.px(x, y, 1, h, c); p.px(x + w - 1, y, 1, h, c);
    if (mode === 'bar') p.px(x + 2, y + 2, Math.round(((w - 4) * Math.max(0, Math.min(100, at(b, 'VALUE', 60)))) / 100), h - 4, c);
  } };
};
const circle = (b: B): Omit<Item, 'b'> => {
  const cx = at(b, 'X', 64), cy = at(b, 'Y', 32), r = at(b, 'R', 10), full = b.getFieldValue('MODE') !== '0', c = b.getFieldValue('MODE') === '2' ? 'off' : hexColor(b, 'COLOR', '');
  return { x: cx - r, y: cy - r, w: 2 * r + 1, h: 2 * r + 1, over: 0, draw: (p) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.round(Math.hypot(x, y)); if (full ? d <= r : d === r) p.px(cx + x, cy + y, 1, 1, c); }
  } };
};
const lineShape = (b: B): Omit<Item, 'b'> => {
  const [x1, y1, x2, y2] = [at(b, 'X1', 0), at(b, 'Y1', 0), at(b, 'X2', 40), at(b, 'Y2', 20)], c = hexColor(b, 'COLOR', '');
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) + 1, h: Math.abs(y2 - y1) + 1, over: 0, draw: (p) => {
    const n = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i <= n; i++) p.px(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), 1, 1, c);
  } };
};
const xyText = (b: B, size: number): Omit<Item, 'b'> => {
  const x = at(b, 'X', 0), y = at(b, 'Y', 0), s = txt(b);
  const g = screenGrid(state.circuit.parts.find((p) => p.id === b.getFieldValue('PART'))!);
  return { x, y, w: Math.max(1, len(s)) * 6 * size, h: 8 * size, over: Math.max(0, Math.ceil((x + len(s) * 6 * size - g.w - size) / (6 * size))), draw: (p) => {
    if (b.type === 'comp_tft_text') p.px(x, y, Math.max(1, len(s)) * 6 * size, 8 * size, hexColor(b, 'BG', 'off')); // the colour screen writes each letter with its background
    p.text(s, x, y, size, hexColor(b, 'COLOR', ''));
  } };
};
const icon = (b: B, g: ReturnType<typeof screenGrid>, bits: number[]): Omit<Item, 'b'> => {
  const x = (at(b, 'COL', 1) - 1) * g.cw, y = (at(b, 'ROW', 1) - 1) * g.ch, k = g.k;
  return { x, y, w: 5 * k, h: 8 * k, over: 0, draw: (p) => bits.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) p.px(x + i * k, y + j * k, k, k); }) };
};
/** The title of a page, as the board draws it. */
export function titleShape(g: ReturnType<typeof screenGrid>, kind: Kind, s: string, o: { style: string; icon: string; letters: string; color: string }): Omit<Item, 'b'> {
  const st = Number(o.style), bits = Number(o.icon) >= 0 ? ECR_ICONES[Number(o.icon)][1].split(',').map(Number) : null;
  const ico = (p: Pen, x: number, y: number, k: number, c: string) => bits?.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) p.px(x + i * k, y + j * k, k, k, c); });
  if (kind === 'lcd') {
    const n = Math.min(len(s) + (bits ? 2 : 0), g.cols - 2), c0 = st === 1 ? 1 : Math.floor((g.cols - n) / 2);
    return { x: 0, y: 0, w: g.w, h: 8, over: Math.max(0, len(s) + (bits ? 2 : 0) - g.cols + 2), draw: (p) => {
      p.wipe(0, 0, g.w, g.ch);
      for (let c = 0; c < g.cols; c++) {
        if (c >= c0 && c < c0 + n) continue;
        const a = c === c0 - 1, z = c === c0 + n;
        if (st === 0) { if (!a && !z) p.px(c * 6, 0, 5, 8); } else p.text(st === 1 ? (a ? '[' : z ? ']' : ' ') : st === 2 ? (a || z ? ' ' : '-') : a ? '→' : z ? '←' : ' ', c * 6, 0, 1);
      }
      if (bits) ico(p, c0 * 6, 0, 1, '');
      p.text([...s].slice(0, n - (bits ? 2 : 0)).join(''), (c0 + (bits ? 2 : 0)) * 6, 0, 1);
    } };
  }
  const v = Number(o.color), big = o.letters === '2', bold = o.letters === '1' && kind === 'oled';
  const T_ = kind === 'tft', z = T_ ? (big ? (g.k === 1 ? 2 : 3) : g.k) : big ? 2 : 1, h = T_ ? (big ? 16 : 8) * g.k : 8 * z, yt = T_ ? (h - 8 * z) / 2 : 0;
  const c = T_ ? `rgb(${((v >> 11) & 31) * 8},${((v >> 5) & 63) * 4},${(v & 31) * 8})` : '', ink = st < 2 ? (T_ && ['0x001F', '0xF800', '0x780F', '0x03E0', '0x4208'].includes(o.color) ? '#fff' : T_ ? '#000' : 'off') : '';
  const w = len(s) * (6 * z + (bold ? 1 : 0)) + (bits ? 7 * (T_ ? z : 1) : 0) - (T_ ? 0 : 1), x = st === 1 ? 4 * g.k : Math.max(0, Math.floor((g.w - w) / 2)), k = g.k;
  return { x: 0, y: 0, w: g.w, h, over: Math.max(0, Math.ceil((x + w - g.w) / (6 * z))), draw: (p) => {
    p.wipe(0, 0, g.w, h);
    if (st === 0) p.px(0, 0, g.w, h, c);
    if (st === 1) p.px(x - 3 * k, 0, w + 6 * k, h, c), p.px(0, h - k, g.w, k, c);
    const m = T_ ? h / 2 - 1 : 4 * z - 1;
    if (st >= 2) p.px(0, m, x - 3 * k, k, c), p.px(x + w + 3 * k, m, g.w - x - w - 3 * k, k, c);
    if (st === 3) p.px(0, m, k, g.h - m, c), p.px(g.w - k, m, k, g.h - m, c), p.px(0, g.h - k, g.w, k, c);
    const at0 = x + (bits ? 7 * (T_ ? z : 1) : 0);
    if (bits) ico(p, x, T_ ? yt : (z - 1) * 4, T_ ? z : 1, ink);
    if (bold) [...s].forEach((l, i) => (p.text(l, at0 + i * 7, 0, 1, ink), p.text(l, at0 + i * 7 + 1, 0, 1, ink)));
    else p.text(s, at0, yt, z, ink);
  } };
}
const SHAPES: Record<string, Shape> = {
  comp_scr_title: (b, g) => titleShape(g, g.kind, txt(b), { style: b.getFieldValue('STYLE'), icon: b.getFieldValue('ICON'), letters: g.ch === 9 ? '0' : b.getFieldValue('LETTERS'), color: b.getFieldValue('COLOR') }),
  comp_scr_react: (b, g) => {
    const v = at(b, 'VALUE', 12), hi = v > at(b, 'HIGH', 1e9), lo = !hi && v < at(b, 'LOW', -1e9), ic = Number(hi ? b.getFieldValue('HICON') : lo ? b.getFieldValue('LICON') : -1), fx = Number(hi ? b.getFieldValue('HFX') : lo ? b.getFieldValue('LFX') : 0);
    const name = txt(b, 'LABEL'), s = `${name ? name + ' : ' : ''}${markup(input(b, 'VALUE'), true)}${txt(b, 'UNIT') ? ' ' + txt(b, 'UNIT') : ''}${g.ch === 9 && fx & 2 ? ' !' : ''}`;
    const y = (at(b, 'ROW', 1) - 1) * g.ch, m = margin * g.cw, x = m + (ic >= 0 ? (g.ch === 9 ? 12 : 8 * g.k) : 0), k = g.k, neg = g.kind === 'oled' && !!(fx & 2);
    return { x: m, y, w: Math.max(g.cw, x - m + len(s) * g.cw), h: g.ch === 9 ? 8 : g.ch, over: Math.max(0, Math.ceil((x + len(s) * g.cw - g.w + m) / g.cw)), draw: (p) => {
      p.wipe(m, y, g.w - 2 * m, g.ch);
      if (ic >= 0) ECR_ICONES[ic][1].split(',').map(Number).forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) p.px(m + i * k, y + j * k, k, k, g.kind === 'tft' ? (hi ? 'orange' : '#5cbcff') : ''); });
      if (neg) p.px(x, y, len(s) * 6 + 3, 8);
      p.text(s, x + (neg ? 2 : 0), y, k, neg ? 'off' : g.kind === 'tft' && fx & 2 ? (hi ? '#ff2020' : '#5cbcff') : '');
    } };
  },
  comp_scr_symbol: (b, g) => {
    const def = b.workspace.getBlockById(String(b.getFieldValue('SYMBOL')));
    if (def?.type !== 'ecran_symbole' || symbolOf(b)) return null;
    const o = symbolOrigin(def, g.cw, g.ch), l: Omit<Item, 'b'>[] = [];
    shiftBy = { col: at(b, 'COL', 1) - o.col, row: at(b, 'ROW', 1) - o.row };
    const go = (x: B | null) => { for (; x; x = x.getNextBlock()) { if (!x.isEnabled()) continue; const s = x.type !== 'comp_scr_symbol' && SHAPES[x.type]?.(x, g); if (s) l.push(s); else if (x.type === 'comp_scr_show') go(input(x, 'DO')); } };
    go(input(def, 'DO'));
    shiftBy = { col: 0, row: 0 };
    if (!l.length) return { x: (at(b, 'COL', 1) - 1) * g.cw, y: (at(b, 'ROW', 1) - 1) * g.ch, w: g.cw, h: g.ch, over: 0, draw: () => {} };
    const x = Math.min(...l.map((i) => i.x)), y = Math.min(...l.map((i) => i.y));
    return { x, y, w: Math.max(...l.map((i) => i.x + i.w)) - x, h: Math.max(...l.map((i) => i.y + i.h)) - y, over: 0, draw: (p) => l.forEach((i) => i.draw(p)) };
  },
  comp_lcd_print: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1)),
  comp_scr_text: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1)),
  comp_oled_print: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1), Number(b.getFieldValue('SIZE')) || 1),
  comp_lcd_center: (b, g) => aligned(b, g, txt(b), 1, at(b, 'ROW', 1)),
  comp_scr_align: (b, g) => aligned(b, g, txt(b), Number(b.getFieldValue('ALIGN')) || 0, at(b, 'ROW', 1)),
  comp_scr_blink: (b, g) => aligned(b, g, txt(b), Number(b.getFieldValue('ALIGN')) || 0, at(b, 'ROW', 1)),
  comp_scr_marquee: (b, g) => ({ ...aligned(b, g, txt(b), 0, at(b, 'ROW', 1)), over: 0 }),
  comp_scr_log: (b, g) => ({ ...aligned(b, g, txt(b), 0, at(b, 'ROW', 1)), over: 0 }),
  comp_scr_read: (b, g) => {
    const from = at(b, 'FROM', 1), n = Math.max(1, Math.min(g.rows, at(b, 'TO', g.rows)) - from + 1), y = (from - 1) * g.ch, k = g.k;
    const rows: string[] = [];
    for (const piece of txt(b).split(b.getFieldValue('MODE') === 'list' ? /[;\n] */ : '\n')) {
      let l = '';
      for (const w of piece.split(' ')) { if (l && len(l) + 1 + len(w) > g.cols - 1) { rows.push(l); l = w; } else l += (l ? ' ' : '') + w; }
      rows.push(l);
    }
    return { x: 0, y, w: g.w, h: n * g.ch, over: 0, draw: (p) => {
      p.wipe(0, y, g.w, n * g.ch);
      rows.slice(0, n).forEach((r, i) => p.text([...r].slice(0, g.cols).join(''), 0, y + i * g.ch, k));
      if (rows.length > n) p.px(g.w - 4, y, 3, Math.max(g.ch, Math.round((n * n * g.ch) / rows.length)));
    } };
  },
  comp_scr_qr: (b, g) => {
    const c = g.kind === 'tft' ? g.w : Math.min(64, g.h), z = Math.max(1, Math.floor((c - 2) / 21)), o = Math.floor((c - 21 * z) / 2), white = g.kind === 'tft' ? '#fff' : '';
    return { x: 0, y: 0, w: c, h: c, over: 0, draw: (p) => { // the shape of a QR code, not the true one: the board makes it
      p.px(0, 0, c, c, white);
      for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
        const eye = [[0, 0], [14, 0], [0, 14]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
        const d = eye ? Math.max(Math.abs(x - eye[0] - 3), Math.abs(y - eye[1] - 3)) : 0;
        if (eye ? d !== 2 : (x * 7 + y * 13 + x * y) % 5 < 2) p.px(o + x * z, o + y * z, z, z, g.kind === 'tft' ? '#000' : 'off');
      }
      if (g.kind !== 'tft') p.text(txt(b, 'TITLE').slice(0, Math.floor((124 - c) / 6)), c + 4, 8, 1);
    } };
  },
  comp_lcd_scroll: (b, g) => ({ ...line(b, g, txt(b), 1, at(b, 'ROW', 1)), over: 0 }),
  comp_scr_value: (b, g) => aligned(b, g, `${txt(b, 'LABEL')} : ${markup(input(b, 'VALUE'), true)}${txt(b, 'UNIT') ? ' ' + txt(b, 'UNIT') : ''}`, 0, at(b, 'ROW', 1)),
  comp_scr_icon: (b, g) => icon(b, g, ECR_ICONES[Number(b.getFieldValue('ICON')) || 0][1].split(',').map(Number)),
  comp_lcd_icon: (b, g) => {
    const c = Number(b.getFieldValue('ICON'));
    return icon(b, g, c === 255 ? Array(8).fill(31) : c < 8 ? state.lcdGlyphs[c] : glyphBits({ 126: '→', 127: '←', 223: '°' }[c] ?? '.'));
  },
  comp_lcd_bar: (b, g) => {
    const y = (at(b, 'ROW', 2) - 1) * g.ch;
    return { x: 0, y, w: g.w, h: 8, over: 0, draw: (p) => { const n = Math.round((g.cols * at(b, 'VALUE', 60)) / 100); for (let i = 0; i < n; i++) p.px(i * g.cw, y, 5, 8); } };
  },
  comp_oled_text_xy: (b) => xyText(b, Number(b.getFieldValue('SIZE')) || 1),
  comp_tft_text: (b) => xyText(b, at(b, 'SIZE', 2)),
  comp_oled_rect: frame, comp_oled_bar: frame, comp_tft_rect: frame, comp_tft_bar: frame,
  comp_oled_circle: circle, comp_tft_circle: circle, comp_oled_line: lineShape, comp_tft_line: lineShape,
  comp_oled_pixel: (b) => { const x = at(b, 'X', 0), y = at(b, 'Y', 0); return { x, y, w: 1, h: 1, over: 0, draw: (p) => p.px(x, y) }; },
  comp_tft_pixel: (b) => { const x = at(b, 'X', 0), y = at(b, 'Y', 0); return { x, y, w: 1, h: 1, over: 0, draw: (p) => p.px(x, y, 1, 1, hexColor(b, 'COLOR', '')) }; },
  photo_show: (b) => {
    const f = state.photos.find((z) => z.id === b.getFieldValue('PHOTO')), x = at(b, 'X', 0), y = at(b, 'Y', 0);
    if (!f) return null;
    return { x, y, w: f.w, h: f.h, over: 0, draw: (p) => p.pic(photoPicture(f), x, y, f.w, f.h) };
  },
  comp_oled_draw: (b) => {
    const d = state.drawings.find((z) => z.id === b.getFieldValue('DRAWING'));
    if (!d) return null;
    const raw = Uint8Array.from(atob(d.frames[Math.max(0, Math.min(d.frames.length, at(b, 'FRAME', 1)) - 1)] ?? ''), (c) => c.charCodeAt(0));
    return { x: 0, y: 0, w: 128, h: d.h ?? 64, over: 0, draw: (p) => { for (let y = 0; y < (d.h ?? 64); y++) for (let x = 0; x < 128; x++) if ((raw[(y >> 3) * 128 + x] >> (y & 7)) & 1) p.px(x, y); } };
  },
};
const TEXTS: Record<string, string> = { comp_scr_value: 'LABEL', comp_scr_react: 'LABEL' };
const textInput = (b: B) => TEXTS[b.type] ?? (b.getInput('TEXT') ? 'TEXT' : null);

/** A photo is turned into a picture once. */
const pictures = new WeakMap<Photo, HTMLCanvasElement>();
function photoPicture(f: Photo) {
  let cv = pictures.get(f);
  if (!cv) {
    pictures.set(f, (cv = document.createElement('canvas')));
    (cv.width = f.w), (cv.height = f.h);
    cv.getContext('2d')!.putImageData(new ImageData(photoRgba(f) as any, f.w, f.h), 0, 0);
  }
  return cv;
}

/* ---------- The pages of a program ---------- */
export function screenViews(ws: Blockly.Workspace, part: CPart, t: (s: string) => string): View[] {
  const g = screenGrid(part);
  let unseen = 0; // inside « visible de … à … », at another moment
  const out: View[] = [];
  margin = 0;
  const open = (name: string, into: Blockly.Connection | null): View => (out.push({ name, items: [], all: [], other: [], blocks: [], after: null, into }), out.at(-1)!);
  const walk = (first: B | null, v: View): View => {
    let n = 1, closed = false;
    const fresh = () => { if (closed) (closed = false), (v = open(`${v.name.replace(/ · \d+$/, '')} · ${++n}`, null)); };
    for (let b = first; b; b = b.getNextBlock()) {
      if (!b.isEnabled()) { // hidden in the layers: still in the list
        const s = b.getFieldValue('PART') === part.id && SHAPES[b.type]?.(b, g);
        if (s) v.all.push({ b, ...s, off: true });
        continue;
      }
      const mine = b.getFieldValue('PART') === part.id;
      if (b.type === 'comp_scr_film' && mine) { // an animated page: what follows is on another one
        fresh();
        if (v.all.length || v.other.length) v = open(`${v.name.replace(/ · \d+$/, '')} · ${++n}`, null);
        v.film = b;
        v.into = b.getInput('DO')!.connection;
        v.after = null;
        walk(input(b, 'DO'), v);
        closed = true;
        continue;
      }
      if (mine && /^(comp|photo)_/.test(b.type)) fresh();
      if ((b.type === 'comp_screen_clear' || b.type === 'comp_tft_clear') && mine) {
        if (v.all.length || v.other.length) v = open(`${v.name.replace(/ · \d+$/, '')} · ${++n}`, null);
        v.after = b;
        v.blocks.push(b);
        margin = 0;
        continue;
      }
      if (mine && b.type === 'comp_scr_title') margin = b.getFieldValue('STYLE') === '3' && g.ch !== 9 ? 1 : 0;
      const shape = mine && SHAPES[b.type]?.(b, g);
      if (shape) {
        v.items.push({ b, ...shape, ...(unseen ? { gone: true } : {}) });
        v.all.push(v.items.at(-1)!);
        v.blocks.push(b);
        if (b.getSurroundParent() === (v.after ?? first)!.getSurroundParent() || !v.after) v.after = b;
        continue;
      }
      if (b.type === 'comp_scr_pages' && mine) {
        let k = 1;
        for (let p = input(b, 'PAGES'); p; p = p.getNextBlock()) (margin = 0), walk(input(p, 'DO'), open(`${t('Page')} ${k++}`, p.getInput('DO')!.connection));
        continue;
      }
      if (mine && !/^comp_scr_(sleep|show)$/.test(b.type) && b.type.startsWith('comp_') && b.previousConnection) v.other.push(b);
      for (const i of b.inputList) if (i.type === Blockly.inputs.inputTypes.STATEMENT) {
        const cond = b.type === 'comp_scr_show' ? input(b, 'COND') : null, no = cond?.type === 'film_on' && !seenNow(cond);
        if (no) unseen++;
        v = walk(i.connection!.targetBlock(), v);
        if (no) unseen--;
      }
      if (b.type === 'comp_scr_show' && mine && v.after?.getSurroundParent() === b) v.after = b; // what is added comes after, not under the same condition
    }
    return v;
  };
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  let setup: View | null = null, loop: View | null = null;
  if (prog) {
    setup = walk(input(prog, 'SETUP'), open(t('Au démarrage'), prog.getInput('SETUP')!.connection));
    const at = out.length;
    walk(input(prog, 'LOOP'), open(t('En boucle'), prog.getInput('LOOP')!.connection));
    loop = out[at];
    if (!loop.blocks.some((b) => b.type.endsWith('_clear'))) loop.back = setup; // what the start wrote is still there
  }
  for (const b of ws.getTopBlocks(true)) {
    if (b === prog || !b.isEnabled()) continue;
    const st = b.inputList.find((i) => i.type === Blockly.inputs.inputTypes.STATEMENT);
    if (!st) continue;
    const v = open(b.type === 'ecran_symbole' ? `◈ ${b.getFieldValue('NAME')}` : b.toString().replace(/\?/g, '').slice(0, 34), st.connection);
    if (b.type === 'ecran_symbole') v.symbol = b.id;
    walk(st.connection!.targetBlock(), v);
    if (!v.blocks.length) out.splice(out.indexOf(v), 1);
  }
  return out;
}

const inkFor = (p: CPart) => (p.type === 'tft' ? { bg: css565(paperOf(p)), on: css565(inkOf565(p)) } : INK[screenKind(p)!]) as { bg: string; on: string; cell?: string };
const INK: Record<Kind, { bg: string; on: string; cell?: string }> = { lcd: { bg: '#6fa410', on: '#12220a', cell: 'rgba(0,0,0,.05)' }, oled: { bg: '#05080f', on: '#d6ecff' }, tft: { bg: '#000', on: '#fff' } };
/** Draws a page as the screen shows it. */
export function paintView(cv: HTMLCanvasElement, part: CPart, v: View, k: number) {
  const g = screenGrid(part), ink = inkFor(part);
  cv.width = g.w * k;
  cv.height = g.h * k;
  const c = cv.getContext('2d')!;
  const wipe = (x: number, y: number, w: number, h: number) => {
    const a = c.globalAlpha;
    c.globalAlpha = 1;
    c.fillStyle = ink.bg;
    c.fillRect(x * k, y * k, w * k, h * k);
    if (ink.cell) {
      c.fillStyle = ink.cell;
      for (let j = y; j < y + h - 1; j += g.ch) for (let i = x; i < x + w - 1; i += g.cw) c.fillRect(i * k, j * k, 5 * k, 8 * k);
    }
    c.globalAlpha = a;
  };
  wipe(0, 0, g.w, g.h);
  const clear = v.blocks.find((b) => b.type === 'comp_tft_clear');
  if (clear) (c.fillStyle = hexColor(clear, 'COLOR', ink.bg)), c.fillRect(0, 0, cv.width, cv.height);
  const dot = ink.cell && k > 2 ? 1 : 0; // the little gap between the dots of an LCD
  const pen: Pen = {
    wipe,
    pic: (img, x, y, w, h) => ((c.imageSmoothingEnabled = false), c.drawImage(img, x * k, y * k, w * k, h * k)),
    px: (x, y, w = 1, h = 1, col) => {
      c.fillStyle = col === 'off' ? ink.bg : col || ink.on;
      if (!dot) return c.fillRect(x * k, y * k, w * k, h * k);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.fillRect((x + i) * k, (y + j) * k, k - dot, k - dot);
    },
    text: (s, x, y, size, col) => [...s].forEach((ch, n) => glyphBits(ch).forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) pen.px(x + (n * 6 + i) * size, y + j * size, size, size, col); })),
  };
  if (v.back) {
    c.globalAlpha = 0.45;
    v.back.items.forEach((i) => i.draw(pen));
    c.globalAlpha = 1;
  }
  for (const i of v.items) if (!i.gone) i.draw(pen);
}

/* ---------- A text that is too long ---------- */
const TOKENS = /\{[^{}]+\}|\s+|[^\s{}]+|[{}]/g;
const sampleLen = (s: string) => len(s.replace(/\{[^{}]+\}/g, '12'));
/** The words that fit in `room` letters, and what remains. */
export function cutText(s: string, room: number): [string, string] {
  let a = '';
  for (const w of s.match(TOKENS) ?? []) {
    if (sampleLen(a + w.trimEnd()) > room) break;
    a += w;
  }
  if (!a.trim()) a = [...s].slice(0, Math.max(1, room)).join('');
  return [a.trimEnd(), s.slice(a.length).trimStart()];
}
/** Takes letters away from the longest word until it fits; the values are never touched. */
export function shorten(s: string, extra: number): string {
  if (!/\{[^{}]+\}/.test(s)) return [...s].slice(0, Math.max(1, len(s) - extra)).join('').trimEnd();
  const parts = s.match(TOKENS) ?? [];
  for (; extra > 0; extra--) {
    let k = -1;
    parts.forEach((w, i) => { if (!/^\{.+\}$|^\s+$/.test(w) && len(w) > 1 && (k < 0 || len(w) > len(parts[k]))) k = i; });
    if (k < 0) { // only values and spaces remain
      k = parts.findIndex((w) => /^\s+$/.test(w));
      if (k < 0) break;
      parts.splice(k, 1);
    } else parts[k] = [...parts[k]].slice(0, -1).join('');
  }
  return parts.join('');
}

/* ---------- The window ---------- */
/** What was copied: it can be put on another page, or on another screen. */
let clip: any[] = [];
const AL = (d: string) => `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="1.4"><path d="${d}"/></svg>`;
const bars = (v: boolean, line: number, a: [number, number], b: [number, number]) => {
  const r = (x: number, y: number, w: number, h: number) => (v ? `M${x} ${y}h${w}v${h}h${-w}z` : `M${y} ${x}h${h}v${w}h${-h}z`);
  return AL(`${v ? `M${line} 1v14` : `M1 ${line}h14`}${r(a[0], 3, a[1], 3)}${r(b[0], 10, b[1], 3)}`);
};
const ARRANGE: [string, string, string][] = [
  ['l', 'À gauche', bars(true, 1.5, [4, 10], [4, 6])], ['c', 'Au centre', bars(true, 8, [3, 10], [5, 6])], ['r', 'À droite', bars(true, 14.5, [2, 10], [6, 6])],
  ['t', 'En haut', bars(false, 1.5, [4, 10], [4, 6])], ['m', 'Au milieu', bars(false, 8, [3, 10], [5, 6])], ['b', 'En bas', bars(false, 14.5, [2, 10], [6, 6])],
  ['gh', 'Même écart entre eux, de gauche à droite', AL('M1.5 1v14M14.5 1v14M6 4h4v8H6z')], ['gv', 'Même écart entre eux, de haut en bas', AL('M1 1.5h14M1 14.5h14M4 6h8v4H4z')],
];
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem('blocs-studio-' + k) ?? ''; localStorage.setItem('blocs-studio-' + k, v); } catch { /* not kept */ } return v ?? ''; };
let box: HTMLElement | null = null;
export function closeLiveScreen() {
  box?.dispatchEvent(new Event('live-close'));
}
export function openLiveScreen(host: LiveHost) {
  closeLiveScreen();
  const { ws, part, t } = host;
  const kind = screenKind(part)!;
  const g = screenGrid(part);
  const el = (box = document.createElement('div'));
  el.id = 'live-scr';
  el.setAttribute('role', 'dialog');
  const K0 = kind === 'tft' ? 3 - g.k : kind === 'oled' ? 4 : g.cols === 20 ? 4 : 5;
  let K = K0, zoom = 0; // dots of the picture, and pixels of the page, for one dot of the screen (0: as wide as the window)
  const shape = (id: string, ic: string, label: string) => (kind === 'lcd' ? '' : `<button data-add="${id}" title="${esc(t(label))}">${lineIcon(ic)}<span>${esc(t(label))}</span></button>`);
  const tabBtn = (id: string, ic: string, label: string) => `<button role="tab" data-tab="${id}">${lineIcon(ic, 15)} ${esc(t(label))}</button>`;
  el.innerHTML = `<div class="lv-head"><b>${esc(t('Écrire sur'))} ${esc(host.label)}</b><select data-l="view" title="${esc(t('Quelle page du programme'))}"></select>
      <span class="lv-only"><button data-z="-" title="${esc(t('Dézoomer'))} (Ctrl+molette)">${lineIcon('zoomout')}</button><button data-z="0" class="lv-pc" title="${esc(t('Adapter à la fenêtre'))}"></button><button data-z="+" title="${esc(t('Zoomer'))} (Ctrl+molette)">${lineIcon('zoom')}</button><button data-l="grid" title="${esc(t('Grille'))}">${lineIcon('grid')}</button></span>
      ${host.speed ? `<button data-l="speed" title="${esc(t('Mesurer les images par seconde et trouver ce qui ralentit'))}">${lineIcon('pulse')} ${esc(t('Fluidité'))}</button>` : ''}${host.real ? '<button data-l="real" class="lv-real"></button>' : ''}<button data-l="undo" title="${esc(t('Annuler'))} (Ctrl+Z)">${lineIcon('undo')}</button><button data-l="redo" title="${esc(t('Refaire'))} (Ctrl+Y)">${lineIcon('redo')}</button><button data-l="mini"></button><button data-l="close" class="win-x" title="${esc(t('Fermer'))}" aria-label="${esc(t('Fermer'))}">${lineIcon('close')}</button></div>
    <div class="lv-tools"><button data-l="arrow" class="lv-only" title="${esc(t('Choisir et déplacer'))}">${lineIcon('select')}<span>${esc(t('Choisir'))}</span></button><button data-add="text" title="${esc(t('Texte'))}">${lineIcon('text')}<span>${esc(t('Texte'))}</span></button><button data-add="value" title="${esc(t('Valeur'))}">${lineIcon('hash')}<span>${esc(t('Valeur'))}</span></button><button data-add="icon" title="${esc(t('Icône'))}">${lineIcon('smile')}<span>${esc(t('Icône'))}</span></button><button data-add="bar" title="${esc(t('Barre'))}">${lineIcon('bar')}<span>${esc(t('Barre'))}</span></button>${shape('rect', 'rect', 'Rectangle')}${shape('circle', 'circle', 'Cercle')}${shape('line', 'line', 'Ligne')}<button data-add="clear" title="${esc(t('Commencer une nouvelle page : efface l’écran avant d’écrire'))}">${lineIcon('page')}<span>${esc(t('Nouvelle page'))}</span></button>
      <button data-l="look" title="${esc(t('Style des pages'))}">${lineIcon('brush')}<span>${esc(t('Style des pages'))}</span></button>${kind === 'lcd' ? '' : `<button data-l="style" title="${esc(t('Changer les couleurs et la taille des textes de toutes les pages'))}">${lineIcon('fill')}<span>${esc(t('Couleurs et tailles'))}</span></button>`}${host.tools.map(([l], i) => `<button data-tool="${i}">${esc(l)}</button>`).join('')}</div>
    <div class="lv-main"><div class="lv-stage" tabindex="0"><div class="lv-wrap"><canvas class="lv-cv"></canvas><div class="lv-grid" hidden></div><div class="lv-more"></div><div class="lv-sel lv-one" hidden></div><input class="lv-in" hidden spellcheck="false"></div></div><canvas class="lv-rx"></canvas><canvas class="lv-ry"></canvas></div>
    <div class="lv-foot lv-only"><div class="lv-tabs" role="tablist"><button role="tab" data-foot="pages">${lineIcon('page', 15)} ${esc(t('Pages'))}</button><button role="tab" data-foot="time">${lineIcon('anim', 15)} ${esc(t('Ligne de temps'))}</button></div><div class="lv-pages" aria-label="${esc(t('Pages'))}"></div><div class="lv-time" hidden></div></div>
    <div class="lv-side"><div class="lv-prop"></div><div class="lv-tabs lv-only" role="tablist">${tabBtn('layers', 'layers', 'Calques')}${tabBtn('symbols', 'symbol', 'Symboles')}${tabBtn('try', 'press', 'Essai')}${tabBtn('read', 'eye', 'Lisible')}${kind === 'tft' ? tabBtn('colours', 'fill', 'Couleurs') : ''}</div><div class="lv-panel lv-only"></div></div>`;
  document.body.appendChild(el);
  const $ = <E extends HTMLElement>(s: string) => el.querySelector<E>(s)!;
  const cv = $<HTMLCanvasElement>('.lv-cv'), selBox = $('.lv-one'), field = $<HTMLInputElement>('.lv-in'), prop = $('.lv-prop');
  let views: View[] = [], cur = 0, sel: string | null = null, moving: { dx: number; dy: number } | null = null, group = '';
  const more = new Set<string>(); // the other chosen elements, besides `sel`
  let guides: { v?: number; h?: number }[] = [], frameNow: { x: number; y: number; w: number; h: number } | null = null;
  let tool: 'sel' | 'rect' | 'circle' | 'line' | 'bar' | 'pipette' = 'sel', tab = remember('tab') || 'layers', grid = remember('grid') === '1', shown = { rows: '', pages: '' };
  let full = remember('mini') !== '1' && innerWidth > 560;
  const stage = $('.lv-stage'), panel = $('.lv-panel'), strip = $('.lv-pages');
  const locked = (b: B) => !!layerInfo(b.id).l;
  const view = () => views[cur];
  const picked = () => view()?.all.filter((i) => i.b.id === sel || more.has(i.b.id)) ?? [];
  const around = (l: Item[]) => {
    const x = Math.min(...l.map((i) => i.x)), y = Math.min(...l.map((i) => i.y));
    return { x, y, w: Math.max(...l.map((i) => i.x + i.w)) - x, h: Math.max(...l.map((i) => i.y + i.h)) - y };
  };
  const item = () => view()?.all.find((i) => i.b.id === sel) ?? null;
  const scale = () => cv.getBoundingClientRect().width / g.w || K;
  const step = (f: () => void, id?: string) => {
    const old = Blockly.Events.getGroup();
    Blockly.Events.setGroup(id || old || true); // a step inside a step: undone together
    try { f(); } finally { Blockly.Events.setGroup(old); }
    refresh();
  };
  const place = () => {
    const i = item(), k = scale();
    const css = (b: { x: number; y: number; w: number; h: number }) => `left:${b.x * k - 2}px;top:${b.y * k - 2}px;width:${Math.min(b.w, g.w - b.x + 1) * k + 3}px;height:${b.h * k + 3}px;${moving ? `transform:translate(${moving.dx * k}px,${moving.dy * k}px)` : ''}`;
    selBox.hidden = !i;
    $('.lv-more').innerHTML = picked().filter((x) => x !== i).map((x) => `<div class="lv-sel" style="${css(x)}"></div>`).join('')
      + guides.map((l) => (l.v !== undefined ? `<i style="left:${l.v * k}px;top:0;bottom:0;width:1px"></i>` : `<i style="top:${l.h! * k}px;left:0;right:0;height:1px"></i>`)).join('')
      + (frameNow ? `<b style="left:${frameNow.x * k}px;top:${frameNow.y * k}px;width:${frameNow.w * k}px;height:${frameNow.h * k}px"></b>` : '');
    rulers();
    if (!i) return;
    selBox.style.cssText = css(i);
    selBox.classList.toggle('over', i.over > 0);
    selBox.classList.toggle('ghost', !!i.off || !!i.gone);
    selBox.innerHTML = moving ? '' : handles(i).map((h) => `<i data-h="${h}" style="${spot(i, h, k)}"></i>`).join('');
  };
  /* ---- Space: zoom, rulers, grid ---- */
  const fit = () => {
    const m = $('.lv-main'), z = Math.min((m.clientWidth - 64) / g.w, (m.clientHeight - 64) / g.h, 10);
    return z >= 2 ? Math.floor(z) : z >= 1 ? Math.floor(z * 2) / 2 : Math.max(0.2, z);
  };
  const size = () => {
    el.classList.toggle('full', full);
    const z = zoom || (full ? fit() : 0);
    K = z ? Math.max(1, Math.ceil(z)) : K0;
    cv.style.width = z ? g.w * z + 'px' : '';
    $('.lv-pc').textContent = Math.round((z || K0) * 100) + ' %';
    const b = $('[data-l=mini]');
    b.innerHTML = lineIcon(full ? 'split' : 'fit') + `<span>${esc(t(full ? 'Voir les blocs' : 'Plein espace'))}</span>`;
    b.title = t(full ? 'Petite fenêtre, à côté des blocs' : 'L’écran au centre, les outils autour');
    const gr = $('.lv-grid');
    gr.hidden = !grid;
    if (z) gr.style.backgroundSize = `${g.cw * z}px ${g.ch * z}px`;
    $('[data-l=grid]').classList.toggle('on', grid);
  };
  const setFull = (on: boolean) => {
    full = on;
    if (!on) (zoom = 0), host.blocks?.();
    remember('mini', on ? '0' : '1');
    el.style.left = el.style.top = el.style.right = '';
    refresh();
  };
  const zoomTo = (z: number) => {
    const now = zoom || fit();
    zoom = z ? Math.max(0.5, Math.min(24, z > 0 ? (now < 2 ? now + 0.5 : now + 1) : now <= 2 ? now - 0.5 : now - 1)) : 0;
    refresh(false);
  };
  /** The graduated edges, in dots of the screen. */
  function rulers() {
    if (!full) return;
    const at0 = cv.getBoundingClientRect(), k = scale(), dpr = devicePixelRatio || 1, every = [5, 10, 20, 50, 100].find((s) => s * k >= 34) ?? 100;
    const style = getComputedStyle(el), i = picked().length ? around(picked()) : null;
    for (const [cls, across] of [['.lv-rx', true], ['.lv-ry', false]] as const) {
      const r = $<HTMLCanvasElement>(cls), b = r.getBoundingClientRect(), long = across ? b.width : b.height, o = across ? at0.left - b.left : at0.top - b.top, max = across ? g.w : g.h;
      r.width = b.width * dpr;
      r.height = b.height * dpr;
      const c = r.getContext('2d')!;
      c.scale(dpr, dpr);
      if (i) {
        c.fillStyle = 'rgba(59,142,255,.35)';
        const a = o + (across ? i.x + (moving?.dx ?? 0) : i.y + (moving?.dy ?? 0)) * k, l = (across ? i.w : i.h) * k;
        across ? c.fillRect(a, 0, l, 18) : c.fillRect(0, a, 18, l);
      }
      c.strokeStyle = c.fillStyle = style.color;
      c.globalAlpha = 0.7;
      c.font = '9px system-ui';
      c.beginPath();
      for (let n = 0; n <= max; n += every / 5) {
        const q = Math.round(o + n * k) + 0.5, big = n % every === 0;
        if (q < 0 || q > long) continue;
        across ? (c.moveTo(q, 18), c.lineTo(q, big ? 6 : 14)) : (c.moveTo(18, q), c.lineTo(big ? 6 : 14, q));
        if (!big) continue;
        if (across) c.fillText(String(n), q + 2, 9);
        else { c.save(); c.translate(8, q - 2); c.rotate(-Math.PI / 2); c.fillText(String(n), 0, 0); c.restore(); }
      }
      c.stroke();
    }
  }
  /* ---- Handles ---- */
  const isLine = (b: B) => !!b.getInput('X1');
  const handles = (i: Item): string[] => {
    const b = i.b, has = (n: string) => !!b.getInput(n) && constant(b, n) !== null;
    if (locked(b) || i.off || i.gone || more.size) return [];
    if (isLine(b)) return ['X1', 'Y1', 'X2', 'Y2'].every(has) ? ['p1', 'p2'] : [];
    if (has('R')) return ['nw', 'ne', 'se', 'sw'];
    const w = has('W') && has('X'), h = has('H') && has('Y');
    if (w || h) return [...(w && h ? ['nw', 'ne', 'se', 'sw'] : []), ...(h ? ['n', 's'] : []), ...(w ? ['e', 'w'] : [])];
    const f = b.getField('SIZE'), big = f instanceof Blockly.FieldDropdown || has('SIZE');
    return big && textInput(b) === 'TEXT' ? ['se'] : [];
  };
  const spot = (i: Item, h: string, k: number) => {
    const [x, y] = h[0] === 'p' ? [at(i.b, 'X' + h[1], 0) - i.x + 0.5, at(i.b, 'Y' + h[1], 0) - i.y + 0.5] : [h.includes('w') ? 0 : h.includes('e') ? Math.min(i.w, g.w - i.x + 1) : i.w / 2, h.includes('n') ? 0 : h.includes('s') ? i.h : i.h / 2];
    return `left:${x * k}px;top:${y * k}px;cursor:${h[0] === 'p' ? 'crosshair' : (h.length === 2 ? h : h) + '-resize'}`;
  };
  const setNum = (b: B, n: string, v: number) => { if (constant(b, n) !== null && constant(b, n) !== v) setValue(b, n, v); };
  /** Pulls a handle to a point of the screen. */
  const resize = (b: B, h: string, box0: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }, keep: boolean, id: string) => {
    const x = Math.round(Math.max(0, Math.min(g.w, p.x))), y = Math.round(Math.max(0, Math.min(g.h, p.y)));
    step(() => {
      if (h[0] === 'p') {
        const o = h[1] === '1' ? '2' : '1', ox = at(b, 'X' + o, 0), oy = at(b, 'Y' + o, 0);
        const flat = keep && Math.abs(x - ox) >= Math.abs(y - oy);
        setNum(b, 'X' + h[1], Math.min(g.w - 1, keep && !flat ? ox : x));
        setNum(b, 'Y' + h[1], Math.min(g.h - 1, flat ? oy : y));
      } else if (b.getInput('R')) setNum(b, 'R', Math.max(1, Math.round(Math.max(Math.abs(p.x - at(b, 'X', 0)), Math.abs(p.y - at(b, 'Y', 0))))));
      else if (b.getInput('W') || b.getInput('H')) {
        let l = box0.x, r = box0.x + box0.w, u = box0.y, d = box0.y + box0.h;
        if (h.includes('w')) l = Math.min(x, r - 1);
        if (h.includes('e')) r = Math.max(x, l + 1);
        if (h.includes('n')) u = Math.min(y, d - 1);
        if (h.includes('s')) d = Math.max(y, u + 1);
        if (keep && h.length === 2) { // the same proportions
          const q = Math.max((r - l) / box0.w, (d - u) / box0.h), w = Math.round(box0.w * q), hh = Math.round(box0.h * q);
          h.includes('w') ? (l = r - w) : (r = l + w);
          h.includes('n') ? (u = d - hh) : (d = u + hh);
        }
        if (h.includes('w')) setNum(b, 'X', l);
        if (h.includes('n')) setNum(b, 'Y', u);
        setNum(b, 'W', r - l);
        setNum(b, 'H', d - u);
      } else {
        const f = b.getField('SIZE'), now = Number(b.getInput('SIZE') ? at(b, 'SIZE', 1) : f?.getValue()) || 1, want = Math.max(1, Math.round((p.y - box0.y) / (box0.h / Number(startSize))));
        if (f instanceof Blockly.FieldDropdown) {
          const all = f.getOptions(false).map((o) => (Array.isArray(o) ? Number(o[1]) : NaN)).filter((n) => n), best = all.sort((m, n) => Math.abs(m - want) - Math.abs(n - want))[0];
          if (best && best !== now) f.setValue(String(best)), keepPlace(b, now);
        } else setNum(b, 'SIZE', Math.min(12, want));
      }
    }, id);
  };
  let startSize = 1;
  /** The text stays where it is when its letters change size. */
  const keepPlace = (b: B, z: number) => {
    const big = sizeOf(b);
    if (z !== big && b.getInput('ROW')) for (const [n, max] of [['ROW', g.rows], ['COL', g.cols]] as const) {
      const v = constant(b, n);
      if (v !== null) setValue(b, n, Math.max(1, Math.min(Math.floor(max / big), Math.floor(((v - 1) * z) / big) + 1)));
    }
  };
  /* ---- Tools that draw ---- */
  const HELP: Record<string, string> = { rect: 'Glisse sur l’écran pour tracer le rectangle. Maj : carré.', circle: 'Clique au centre du cercle et glisse.', line: 'Glisse d’un bout à l’autre de la ligne. Maj : bien droite.', bar: 'Glisse sur l’écran pour placer la barre.', pipette: 'Clique sur une couleur de l’écran.' };
  const setTool = (x: typeof tool) => {
    tool = x;
    el.querySelectorAll<HTMLElement>('.lv-tools [data-add], .lv-tools [data-l=arrow]').forEach((b) => b.classList.toggle('on', (b.dataset.add ?? 'sel') === x));
    wrap.style.cursor = x === 'sel' ? '' : 'crosshair';
    if (x !== 'sel') prop.innerHTML = `<p class="hint">${esc(t(HELP[x]))}</p>`;
    else props();
  };
  const WHITE = { type: 'tft_color', fields: { COLOR: '0xFFFF' } };
  const shapeJson = (kind_: string, p: { x: number; y: number }, q: { x: number; y: number } | null, keep = false) => {
    const lim = (v: number, m: number) => Math.max(0, Math.min(m - 1, Math.round(v))), col = kind === 'tft' ? { COLOR: sh(kind_ === 'bar' ? { type: 'tft_color', fields: { COLOR: '0x07E0' } } : WHITE) } : {};
    const x = lim(p.x, g.w), y = lim(p.y, g.h), un = g.k;
    let x2 = q ? lim(q.x, g.w) : lim(p.x + 40 * un, g.w), y2 = q ? lim(q.y, g.h) : lim(p.y + 20 * un, g.h);
    if (keep && kind_ === 'line') Math.abs(x2 - x) >= Math.abs(y2 - y) ? (y2 = y) : (x2 = x);
    if (keep && kind_ === 'rect') { const s = Math.max(Math.abs(x2 - x), Math.abs(y2 - y)); x2 = lim(x + s * (x2 < x ? -1 : 1), g.w); y2 = lim(y + s * (y2 < y ? -1 : 1), g.h); }
    const nums = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, sh(N(v))]));
    const b0 = { X: Math.min(x, x2), Y: Math.min(y, y2), W: Math.max(2, Math.abs(x2 - x) + 1), H: Math.max(2, Math.abs(y2 - y) + 1) };
    if (kind_ === 'line') return { type: `comp_${kind}_line`, fields: { PART: part.id }, inputs: { ...nums({ X1: x, Y1: y, X2: x2, Y2: y2 }), ...col } };
    if (kind_ === 'circle') return { type: `comp_${kind}_circle`, fields: { PART: part.id, MODE: '0' }, inputs: { ...nums({ X: x, Y: y, R: q ? Math.max(1, Math.round(Math.hypot(q.x - p.x, q.y - p.y))) : 10 * un }), ...col } };
    if (kind_ === 'bar') return { type: `comp_${kind}_bar`, fields: { PART: part.id }, inputs: { VALUE: { shadow: N(50), ...(host.values().length ? { block: host.values()[0].json } : {}) }, ...nums({ ...b0, W: Math.max(6, b0.W), H: Math.max(6, b0.H) }), ...col } };
    return { type: `comp_${kind}_rect`, fields: { PART: part.id, MODE: '0' }, inputs: { ...nums(b0), ...col } };
  };
  /* ---- Colours ---- */
  const colourOf = (b: B | undefined) => (kind !== 'tft' || !b ? null : b.type === 'comp_scr_title' ? String(b.getFieldValue('COLOR')) : b.getInput('COLOR') ? String(input(b, 'COLOR')?.getFieldValue('COLOR') ?? '') : null);
  const giveColour = (c: string) => step(() => picked().forEach(({ b }) => {
    if (colourOf(b) === null) return;
    const x = b.type === 'comp_scr_title' ? b : input(b, 'COLOR');
    if (x?.getField('COLOR')) x.setFieldValue(c, 'COLOR');
    else plug(b, 'COLOR', { type: 'tft_color', fields: { COLOR: c } });
  }));
  const names = new Map((host.colours ?? []).map(([n, c]) => [c, t(n)]));
  const swatch = (c: string, n?: string) => {
    const s = state.swatches.find((x) => x.c === c);
    if (s) n && (s.n = n);
    else state.swatches.push({ c, n: n ?? names.get(c) ?? t('Couleur') + ' ' + (state.swatches.length + 1) });
  };
  /** The same colour everywhere: every block that has it follows. */
  const recolour = (from: string, to: string) => {
    if (from === to) return;
    const list = colourBlocks(ws).filter((b) => b.getFieldValue('COLOR') === from), s = state.swatches.find((x) => x.c === from), other = state.swatches.find((x) => x.c === to);
    if (s && other) state.swatches.splice(state.swatches.indexOf(s), 1);
    else if (s) s.c = to;
    else if (!other) state.swatches.push({ c: to, n: t('Couleur') + ' ' + (state.swatches.length + 1) });
    host.changed?.();
    step(() => list.forEach((b) => b.setFieldValue(to, 'COLOR')));
  };
  /* ---- Panels ---- */
  const autoName = (b: B) => {
    const tx = textInput(b), s = tx ? markup(input(b, tx)).trim() : '', v = b.getInput('VALUE') ? markup(input(b, 'VALUE')) : '';
    return s && v ? `${s} : ${v}` : s || v || t({ rect: 'Rectangle', circle: 'Cercle', line: 'Ligne', bar: 'Barre', icon: 'Icône', pixel: 'Point', draw: 'Dessin', qr: 'QR code' }[b.type.match(/rect|circle|line|bar|icon|pixel|draw|qr/)?.[0] ?? ''] ?? 'Élément');
  };
  const tryRows = (v0 = view()): TryRow[] => {
    const at0 = views.indexOf(v0);
    const seen = new Map<string, any>();
    for (const { b } of v0?.items ?? []) for (const inp of b.inputList) {
      const x = inp.connection?.targetBlock();
      if (x && x.outputConnection && !/^tft_|^logic_/.test(x.type)) values(x, seen);
    }
    const over = (name: string, v: string) => {
      const old = tries.get(name);
      tries.set(name, v);
      const bad = screenViews(ws, part, t)[at0]?.items.some((i) => i.over > 0 && i.b.inputList.some((n) => values(n.connection?.targetBlock() ?? null).has(name)));
      old === undefined ? tries.delete(name) : tries.set(name, old);
      return bad;
    };
    return [...seen].map(([name, json]) => {
      const x = Object.assign({}, json), text = /texte|text|time|uid|city/i.test(x.type) || (x.type === 'net_weather' && x.fields?.WHAT === '4');
      const [min, max] = ({ comp_temp: [-20, 60], comp_dht: x.fields?.WHAT === 'H' ? [0, 100] : [-20, 60], comp_light: [0, 100], comp_soil: [0, 100], comp_sound: [0, 100], comp_gas: [0, 100], comp_distance: [0, 400], comp_hx711: [0, 5000], comp_pot: [0, 1023], web_read: [0, 100], net_weather: [-20, 60] } as Record<string, [number, number]>)[x.type] ?? [-999, 9999];
      const big = text ? over(name, 'un texte assez long') : over(name, String(max)), small = !text && over(name, String(min));
      const fits = text ? (big ? `⚠ ${t('Un texte long déborde')}` : `✓ ${t('Un texte long tient')}`) : big || small ? `⚠ ${t('Déborde avec')} ${[...(small ? [min] : []), ...(big ? [max] : [])].join(` ${t('et')} `)}` : `✓ ${t('Tient de')} ${min} ${t('à')} ${max}`;
      return { name, text, min, max, now: tries.get(name) ?? (text ? 'texte' : '12'), fits };
    });
  };
  const panels = () => {
    if (!full || !view()) return;
    el.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    if (panel.contains(document.activeElement) && document.activeElement?.matches('input')) return void (tab === 'try' && tryFits());
    const on = new Set(picked().map((i) => i.b.id)), one = item();
    const html = tab === 'read' ? readHtml() : tab === 'symbols' ? symbolsHtml() : tab === 'try' ? tryHtml(tryRows(), t) : tab === 'colours' && kind === 'tft' ? coloursHtml(ws, names, one ? colourOf(one.b) : null, t)
      : layersHtml([...view().all].reverse().map((i) => ({ id: i.b.id, auto: autoName(i.b), kind: kindOf(i.b.type), off: !!i.off, on: on.has(i.b.id) })), t);
    if (html !== shown.rows) panel.innerHTML = shown.rows = html;
    if (tab === 'symbols') drawSymbols();
  };
  const tryFits = () => tryRows().forEach((r) => {
    const s = Array.from(panel.querySelectorAll<HTMLElement>('.tr')).find((x) => x.dataset.n === r.name)?.querySelector('small');
    if (s) (s.textContent = r.fits), s.classList.toggle('bad', r.fits.startsWith('⚠'));
  });
  /* ---- Can it be read? ---- */
  let wrong = new Map<View, Fault[]>(), lookTimer = 0;
  const behind = new Map<string, { ink: number; on: number; page: number }>();
  const things = (v: View): Thing[] => v.items.filter((i) => !i.gone).map((i) => {
    let when = '', waits = 0;
    for (let b: B = i.b, up = b.getSurroundParent(); up; b = up, up = b.getSurroundParent()) if (/^controls_if|^comp_scr_show$|^logic_|^evt_|^quand/.test(up.type)) when ||= up.id + ' ' + (up.inputList.find((x) => { for (let q = x.connection?.targetBlock() ?? null; q; q = q.getNextBlock()) if (q === b || q.getDescendants(false).includes(i.b)) return true; return false; })?.name ?? '');
    for (let b: B | null = i.b; b; b = b.getPreviousBlock() ?? null) if (b.type === 'arduino_delay') waits++;
    const letters = !!textInput(i.b) || /_(title|symbol|read)$/.test(i.b.type), own = i.b.type === 'comp_tft_text' ? constant(i.b, 'SIZE') : /^comp_oled_(print|text_xy)$/.test(i.b.type) ? Number(i.b.getFieldValue('SIZE')) : null;
    return { id: i.b.id, x: i.x, y: i.y, w: i.w, h: i.h, over: i.over, draw: i.draw, when, moment: (i.b.getSurroundParent()?.id ?? '') + waits, kind: /_(symbol|qr|marquee|scroll)$/.test(i.b.type) ? 'shape' : letters ? 'text' : /_bar$/.test(i.b.type) ? 'bar' : 'shape', ...(own ? { size: own } : {}) };
  });
  const lookAt = (v: View, p = part, under = behind) => {
    const clear = v.blocks.find((b) => b.type === 'comp_tft_clear'), back = clear && hexColor(clear, 'COLOR', ''), ink = inkFor(p);
    return faults(things(v), { w: g.w, h: g.h, bg: ink.bg, on: ink.on, ...(back ? { back } : {}), mm: kind === 'lcd' || (kind === 'oled' && part.oledChip === 'st7567') ? 0 : kind === 'oled' ? 0.17 : part.tftChip === 'st7735' ? 0.219 : part.tftChip === 'st7789' ? 0.127 : 0.18, normal: kind === 'oled' }, under);
  };
  /* ---- All the pages, with the smallest and the longest values ---- */
  const TESTS = ['now', 'low', 'high'] as const;
  type Test = (typeof TESTS)[number];
  const setTest = (m: Test, v: View, base: Map<string, string>) => {
    tries.clear();
    base.forEach((x, k) => tries.set(k, x));
    if (m !== 'now') for (const r of tryRows(v)) tries.set(r.name, r.text ? (m === 'low' ? 'a' : 'un texte assez long') : String(m === 'low' ? r.min : r.max));
  };
  const putBack = (base: Map<string, string>) => (tries.clear(), base.forEach((x, k) => tries.set(k, x)));
  const scan = () => {
    const base = new Map(tries), out: { page: number; f: Fault; test: Test }[] = [];
    const seen = new Set<string>();
    for (const m of TESTS) for (let k = 0; k < views.length; k++) {
      if (!views[k].items.length) continue;
      setTest(m, views[k], base);
      const v = m === 'now' ? views[k] : screenViews(ws, part, t)[k];
      for (const f of lookAt(v, part, new Map())) if (!f.idea && !seen.has(k + f.id + f.what)) seen.add(k + f.id + f.what), out.push({ page: k, f, test: m });
    }
    putBack(base);
    return out;
  };
  const fixPages = () => {
    const base = new Map(tries), was = cur, grp = Blockly.utils.idGenerator.genUid();
    try {
      for (let k = 0; k < views.length; k++) for (const m of TESTS) {
        cur = k;
        if (!view().items.length) break;
        setTest(m, view(), base), refresh(false);
        const done = new Set<string>();
        for (let n = 0; n < 40; n++) {
          const f = lookAt(view()).find((x) => !x.idea && !done.has(x.id + x.what) && repair(x));
          if (!f) break;
          done.add(f.id + f.what), step(repair(f)!, grp);
        }
      }
    } finally {
      putBack(base), (cur = was), pick(null);
    }
  };
  const checkDialog = () => {
    document.getElementById('chk-dlg')?.remove();
    const d = document.createElement('div');
    d.id = 'chk-dlg', d.className = 'modal-dlg', d.setAttribute('role', 'dialog'), d.setAttribute('aria-label', t('Vérifier toutes les pages'));
    document.body.append(d);
    let fixed = -1;
    const draw = () => {
      const l = scan(), n = l.length, base = new Map(tries), list = views.map((v, k) => [v, l.filter((x) => x.page === k)] as const);
      d.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>${esc(t('Vérifier toutes les pages'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
        <p aria-live="polite" class="${n ? '' : 'rd-ok'}">${n ? `<b>${n}</b> ${esc(t(n > 1 ? 'choses à voir' : 'chose à voir'))}` : `${lineIcon('check', 16)} ${esc(t('Tout se lit bien, même avec les plus grandes valeurs.'))}`}${fixed > 0 ? ` · ${fixed} ${esc(t(fixed > 1 ? 'corrigées' : 'corrigée'))} (${esc(t('Ctrl+Z pour annuler'))})` : ''}</p>
        ${n && fixed < 0 ? `<div class="insp-row"><button data-a="fix" class="primary">${lineIcon('check', 15)} ${esc(t('Tout corriger'))}</button></div>` : n ? `<p class="hint">${esc(t('Le reste demande ton choix : clique sur la page.'))}</p>` : ''}
        <div class="chk-list">${list.filter(([v]) => v.items.length).map(([v, q]) => `<button data-p="${views.indexOf(v)}"><canvas></canvas><span><b>${esc(v.name)}</b>${q.length ? q.map(({ f, test }) => `<small>⚠ ${esc(layerInfo(f.id).n ?? autoName(ws.getBlockById(f.id)!))} : ${esc(sayFault(f, v))}${test === 'now' ? '' : ` (${esc(t(test === 'low' ? 'avec la plus petite valeur' : 'avec la plus grande valeur'))})`}</small>`).join('') : `<small class="rd-ok">${lineIcon('check', 13)} ${esc(t('Tout va bien'))}</small>`}</span></button>`).join('')}</div>
        ${(host.others?.() ?? []).map((o, i) => `<button data-o="${i}">${esc(t('Vérifier aussi'))} : ${esc(o.label)}</button>`).join(' ')}</div>`;
      d.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => { // the page as it is when it goes wrong
        const k = Number(b.dataset.p), m = l.find((x) => x.page === k)?.test ?? 'now';
        setTest(m, views[k], base);
        paintView(b.querySelector('canvas')!, part, screenViews(ws, part, t)[k], kind === 'tft' ? 1 : 2);
      });
      putBack(base);
      d.querySelector<HTMLElement>('button.primary, [data-a=close]')?.focus();
      return n;
    };
    let left = draw();
    const close = () => (d.remove(), stage.focus());
    d.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
    d.onclick = (e) => {
      const b = (e.target as HTMLElement).closest('button')?.dataset;
      if (e.target === d || b?.a === 'close') return close();
      if (b?.a === 'fix') return fixPages(), (fixed = Math.max(0, left - scan().length)), void (left = draw());
      if (b?.p) return close(), (cur = Number(b.p)), (tab = 'read'), pick(null);
      if (b?.o) return close(), host.others!()[Number(b.o)].run();
    };
  };
  const lookSoon = () => {
    if (!full || playing || lookTimer) return;
    lookTimer = window.setTimeout(() => {
      lookTimer = 0;
      if (box !== el) return;
      wrong = new Map(views.map((v) => [v, v.items.length ? lookAt(v) : []]));
      const n = (wrong.get(view()) ?? []).filter((f) => !f.idea).length, tabBox = $('[data-tab=read]');
      tabBox.innerHTML = `${lineIcon('eye', 15)} ${esc(t('Lisible'))}${n ? ` <em>${n}</em>` : ''}`;
      strip.querySelectorAll<HTMLElement>('.pg').forEach((d, k) => d.classList.toggle('wrong', !!wrong.get(views[k])?.some((f) => !f.idea)));
      if (tab === 'read') panels();
    }, 250);
  };
  const sayName = (id?: string, v = view()) => { const i = v?.all.find((x) => x.b.id === id); return i ? layerInfo(i.b.id).n ?? autoName(i.b) : ''; };
  const num1 = (v: number) => v.toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'fr', { maximumFractionDigits: 1 });
  const sayFault = (f: Fault, v = view()) => f.what === 'cut' ? t(f.n! > 1 ? '%1 lettres sortent de l’écran' : '%1 lettre sort de l’écran').replace('%1', String(f.n)) : f.what === 'out' ? t('Sort de l’écran') : f.what === 'pale' ? t('Trop pâle sur ce fond (contraste %1, il faut 4,5)').replace('%1', num1(f.n!))
    : f.what === 'small' ? t(f.idea ? 'Lettres de %1 mm : il y a la place de l’écrire deux fois plus grand' : 'Trop petit : lettres de %1 mm').replace('%1', num1(f.n!)) : t('Caché par « %1 »').replace('%1', sayName(f.by, v));
  /** What is done to repair, or nothing when only the person can choose. */
  const repair = (f: Fault): (() => void) | null => {
    const i = view()?.items.find((x) => x.b.id === f.id), b = i?.b;
    if (!i || !b || locked(b)) return null;
    const known = () => [...[...values(input(b, 'VALUE')), ...values(input(b, 'TEXT'))].map(([label, json]) => ({ label, json })), ...host.values()], tx = textInput(b);
    if (f.what === 'pale') {
      const c = behind.get(b.id), own = colourOf(b);
      if (!c || own === null) return null;
      const good = readable(c.ink, c.on), code = c565('#' + good.toString(16).padStart(6, '0')), x = b.type === 'comp_scr_title' ? null : input(b, 'COLOR');
      if (b.type === 'comp_tft_text' && c.page >= 0 && c.page !== c.on && contrast(c.ink, c.page) >= 3) return () => plug(b, 'BG', { type: 'tft_color', fields: { COLOR: c565('#' + c.page.toString(16).padStart(6, '0')) } }); // only the background of the letters is wrong
      if (!x) return null;
      return () => (x.getField('COLOR') ? x.setFieldValue(code, 'COLOR') : plug(b, 'COLOR', { type: 'tft_color', fields: { COLOR: code } }));
    }
    if (f.what === 'small') {
      const now = i.w > g.w / 2 && !f.idea ? null : b.getInput('SIZE') ? constant(b, 'SIZE') : Number(b.getFieldValue('SIZE'));
      if (!now) return null;
      return () => (b.getInput('SIZE') ? setValue(b, 'SIZE', now * 2) : (b.setFieldValue(String(now * 2), 'SIZE'), keepPlace(b, now)));
    }
    if (f.what === 'out') {
      const y = Math.max(0, g.h - i.h), x = Math.max(0, Math.min(i.x, g.w - i.w));
      if (constant(b, 'Y') !== null) return () => (setValue(b, 'Y', Math.max(0, Math.min(i.y, y))), constant(b, 'X') !== null && setValue(b, 'X', x), i.w > g.w && constant(b, 'W') !== null && setValue(b, 'W', g.w));
      if (constant(b, 'ROW') !== null) return () => setValue(b, 'ROW', Math.max(1, Math.min(constant(b, 'ROW')!, Math.floor(g.rows / sizeOf(b)))));
      return null;
    }
    if (f.what === 'cut') {
      const cell = i.w / Math.max(1, len(markup(input(b, tx ?? 'TEXT'), true)));
      if (sizeOf(b) === 2) return () => (b.setFieldValue('1', 'SIZE'), keepPlace(b, 2));
      if (constant(b, 'X') !== null && i.x > 0 && i.w <= g.w) return () => setValue(b, 'X', Math.max(0, Math.floor(g.w - i.w)));
      if (constant(b, 'COL') !== null && constant(b, 'COL')! > 1 && i.w <= g.w && cell) return () => setValue(b, 'COL', Math.max(1, constant(b, 'COL')! - i.over));
      if (b.type === 'comp_tft_text' && (constant(b, 'SIZE') ?? 1) > (g.k === 2 ? 2 : 1)) return () => setValue(b, 'SIZE', constant(b, 'SIZE')! - 1);
      return tx ? () => setMarkup(b, tx, shorten(markup(input(b, tx)), i.over), known()) : null;
    }
    const by = view().items.find((x) => x.b.id === f.by);
    if (!by) return null;
    if (!textInput(by.b)) return () => moveNextTo(b, by.b, true); // the text goes in front of the shape
    // two texts at the same place: the last one goes to a free line
    const m = locked(by.b) ? i : by, rest = [...view().items, ...(view().back?.items ?? [])].filter((x) => x !== m && textInput(x.b));
    const free = (y: number) => y >= 0 && y + m.h <= g.h + 1 && !rest.some((x) => y < x.y + x.h && y + m.h > x.y && m.x < x.x + x.w && m.x + m.w > x.x);
    const step1 = constant(m.b, 'Y') !== null ? 2 : m.h, tops = Array.from({ length: Math.ceil(g.h / step1) }, (_, k) => (step1 === 2 ? k * 2 : k * m.h)).filter(free).sort((p, q) => Math.abs(p - m.y) - Math.abs(q - m.y));
    if (!tops.length) return null;
    return constant(m.b, 'Y') !== null ? () => setValue(m.b, 'Y', tops[0]) : constant(m.b, 'ROW') !== null ? () => setValue(m.b, 'ROW', Math.round(tops[0] / m.h) + 1) : null;
  };
  const MARK: Record<Fault['what'], string> = { cut: 'warn', out: 'warn', small: 'zoom', pale: 'fill', hidden: 'eyeoff' };
  const readHtml = () => {
    const l = wrong.get(view()) ?? [], others = views.map((v, k) => [k, (wrong.get(v) ?? []).filter((f) => !f.idea).length]).filter(([k, n]) => k !== cur && n);
    const can = l.filter((f) => !f.idea && repair(f)).length;
    return `<div class="lv-row"><button data-l="check">${lineIcon('page', 15)} ${esc(t('Vérifier toutes les pages'))}</button></div>${can > 1 ? `<div class="lv-row"><button data-rd="all" class="primary">${lineIcon('check', 15)} ${esc(t('Tout corriger'))}</button></div>` : ''}${l.length ? `<div class="rd-list">${l.map((f, k) => `<div class="rd${f.idea ? ' idea' : ''}" data-id="${esc(f.id)}"><span>${lineIcon(MARK[f.what], 16)}</span><div><b>${esc(sayName(f.id))}</b><small>${esc(sayFault(f))}</small></div>${repair(f) ? `<button data-rd="${k}">${esc(t(f.idea ? 'Agrandir' : 'Corriger'))}</button>` : ''}</div>`).join('')}</div>` : `<p class="rd-ok">${lineIcon('check', 16)} ${esc(t(view()?.items.length ? 'Tout se lit bien sur cette page.' : 'Rien sur cette page.'))}</p>`}
      ${others.map(([k, n]) => `<button class="rd-page" data-rp="${k}">${esc(views[k].name)} : ${n} ${esc(t('à voir'))}</button>`).join('')}<p class="hint">${esc(t('Regardé en direct : texte coupé, trop petit, trop pâle ou caché. L’onglet « Essai » vérifie avec d’autres valeurs.'))}</p>`;
  };
  const readClick = (d: DOMStringMap) => {
    const l = wrong.get(view()) ?? [];
    if (d.rd !== 'all') { const f = l[Number(d.rd)], r = f && repair(f); if (r) step(r), lookNow(), pick(f.id); return; }
    // one repair can change the others: the page is looked at again after each one, all in one Ctrl+Z
    const grp = Blockly.utils.idGenerator.genUid(), done = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const f = lookAt(view()).find((x) => !x.idea && !done.has(x.id + x.what) && repair(x));
      if (!f) break;
      done.add(f.id + f.what), step(repair(f)!, grp);
    }
    lookNow(), pick(null);
  };
  const lookNow = () => (clearTimeout(lookTimer), (lookTimer = 0), (wrong = new Map([...wrong, [view(), lookAt(view())]])), lookSoon());
  /* ---- Symbols ---- */
  const symbols = () => views.filter((v) => v.symbol);
  const symbolsHtml = () => {
    const l = symbols(), used = (id: string) => ws.getBlocksByType('comp_scr_symbol', false).filter((b) => b.getFieldValue('SYMBOL') === id).length;
    return `${picked().length && !view().symbol ? `<div class="lv-row"><button data-sy="make" class="primary">${lineIcon('symbol', 15)} ${esc(t(picked().length > 1 ? 'Faire un symbole avec ces éléments' : 'Faire un symbole avec cet élément'))}</button></div>` : ''}
    ${l.map((v) => `<div class="sy" data-id="${esc(v.symbol!)}"><canvas></canvas><div><input value="${esc(String(ws.getBlockById(v.symbol!)?.getFieldValue('NAME') ?? ''))}" maxlength="24" aria-label="${esc(t('Nom du symbole'))}"><small>${esc(t('posé'))} ×${used(v.symbol!)}</small><span>${view().symbol ? '' : `<button data-sy="put">${esc(t('Poser'))}</button>`}<button data-sy="edit">${esc(t('Modifier'))}</button>${used(v.symbol!) ? '' : `<button data-sy="del" title="${esc(t('Supprimer'))}">${lineIcon('trash', 14)}</button>`}</span></div></div>`).join('')}
    <p class="hint">${esc(t(l.length ? 'Modifie un symbole une fois : il change partout où il est posé.' : 'Choisis plusieurs éléments (icône, valeur, unité), puis fais-en un symbole. Tu pourras le poser sur toutes les pages, et le modifier une seule fois pour toutes.'))}</p>`;
  };
  const drawSymbols = () => panel.querySelectorAll<HTMLElement>('.sy').forEach((d) => {
    const v = views.find((x) => x.symbol === d.dataset.id);
    if (v) paintView(d.querySelector('canvas')!, part, v, kind === 'tft' ? 1 : 2);
  });
  const saveOne = (b: B) => { const j: any = Blockly.serialization.blocks.save(b, { addCoordinates: false, saveIds: false }); delete j.next; return j; };
  const chained = (l: any[]) => l.reduceRight((n, j) => (n ? { ...j, next: { block: n } } : j), null as any);
  const symbolJson = (id: string, row: number, col: number) => ({ type: 'comp_scr_symbol', fields: { PART: part.id, SYMBOL: id }, inputs: { ROW: sh(N(row)), COL: sh(N(col)) } });
  const makeSymbol = () => {
    const l = picked().filter((i) => i.b.type !== 'comp_scr_symbol').map((i) => i.b);
    if (!l.length) return;
    let id = '';
    step(() => {
      const right = Math.max(200, ...(ws.getTopBlocks(false) as Blockly.BlockSvg[]).map((b) => b.getBoundingRectangle().right)), n = symbols().length;
      const def = Blockly.serialization.blocks.append({ type: 'ecran_symbole', x: right + 60, y: 40 + n * 180, fields: { NAME: `${t('symbole')} ${n + 1}` }, inputs: { DO: { block: chained(l.map(saveOne)) } } } as any, ws, { recordUndo: true });
      const o = symbolOrigin(def, g.cw, g.ch);
      def.data = `o:${o.col},${o.row}`;
      const one = Blockly.serialization.blocks.append(symbolJson(def.id, o.row, o.col), ws, { recordUndo: true });
      const prev = unitOf(l[0]).previousConnection!.targetConnection;
      prev?.connect(one.previousConnection!);
      l.forEach((b) => unitOf(b).dispose(true));
      id = one.id;
    });
    pick(id);
  };
  /** The symbol becomes ordinary elements again, at this place only. */
  const detach = (b: B) => {
    const def = ws.getBlockById(String(b.getFieldValue('SYMBOL'))), ids: string[] = [];
    if (!def) return;
    const o = symbolOrigin(def, g.cw, g.ch), dc = at(b, 'COL', 1) - o.col, dr = at(b, 'ROW', 1) - o.row;
    step(() => {
      const l: any[] = [];
      for (let x = input(def, 'DO'); x; x = x.getNextBlock()) if (x.isEnabled()) l.push(saveOne(x));
      if (!l.length) return;
      const big = (j: any) => (j.type === 'comp_oled_print' && j.fields.SIZE === '2' ? 2 : 1);
      const go = (j: any) => {
        for (const [n, i] of Object.entries<any>(j.inputs ?? {})) {
          const q = i.block ?? i.shadow;
          const d = (/^(COL|X)/.test(n) ? dc : dr) * (n[0] === 'X' ? g.cw : n[0] === 'Y' ? g.ch : 1 / big(j)), place_ = /^(COL|ROW|FROM|TO|[XY][12]?)$/.test(n);
          if (place_ && q?.fields?.KEYS) q.fields.KEYS = keysText(parseKeys(q.fields.KEYS).map(([k, v]) => [k, v + d]));
          else if (place_ && q?.fields?.NUM !== undefined) q.fields.NUM = Math.round(Number(q.fields.NUM) + d);
          else if (n === 'DO') for (let y = i.block; y; y = y.next?.block) go(y);
        }
      };
      l.forEach(go);
      const first = Blockly.serialization.blocks.append(chained(l), ws, { recordUndo: true }), prev = b.previousConnection!.targetConnection;
      b.unplug(true);
      prev?.connect(first.previousConnection!);
      for (let x: B | null = first, k = l.length; x && k--; x = x.getNextBlock()) ids.push(x.id);
      b.dispose(true);
    });
    pick(ids[0] ?? null, ids);
  };
  /* ---- Timeline ---- */
  let foot: 'pages' | 'time' = 'pages', playing = 0;
  const timeBox = $('.lv-time');
  const POS = ['X', 'Y', 'X1', 'Y1', 'X2', 'Y2', 'COL', 'ROW'];
  const animIn = (b: B) => b.inputList.map((i) => i.name).filter((n) => input(b, n)?.type === 'film_val');
  const onOf = (b: B) => { const s = showOf(b), c = s && input(s, 'COND'); return c?.type === 'film_on' ? c : null; };
  const msOf = () => Number(view()?.film?.getFieldValue('MS') ?? 3000);
  const seek = (x: number) => {
    stop();
    now.t = x;
    refresh();
    if (!prop.contains(document.activeElement)) props();
  };
  const stop = () => {
    if (!playing) return;
    cancelAnimationFrame(playing);
    playing = 0;
  };
  const play = () => {
    if (playing) return stop(), seek(Math.round(now.t / 50) * 50);
    const ms = msOf(), loop = view().film?.getFieldValue('MODE') === 'loop', from = performance.now() - (now.t >= ms ? 0 : now.t);
    const turn = () => {
      const x = performance.now() - from;
      if (box !== el || (!loop && x >= ms)) return (playing = 0), box === el && seek(ms);
      now.t = x % ms;
      views = screenViews(ws, part, t);
      paintView(cv, part, view(), K);
      place();
      tl.tick(now.t, ms);
      playing = requestAnimationFrame(turn);
    };
    playing = requestAnimationFrame(turn);
    tl.draw();
  };
  /** The page goes into an animated scene. */
  const startFilm = () => {
    const v = view();
    if (v.film || v.symbol) return;
    let film: B | null = null;
    step(() => {
      const inPages = v.into?.getSourceBlock().type === 'comp_scr_page', setup = !!prog()?.getInputTargetBlock('SETUP')?.getDescendants(false).includes(v.blocks[0]) || (!v.blocks.length && v.into === prog()?.getInput('SETUP')?.connection);
      film = Blockly.serialization.blocks.append({ type: 'comp_scr_film', fields: { PART: part.id, MODE: setup ? 'once' : 'loop', MS: 3000 } }, ws, { recordUndo: true });
      const inner = film.getInput('DO')!.connection!, first = v.blocks[0] ?? null;
      if (first) {
        const home = first.getSurroundParent(), top = (b: B) => { let x: B | null = b; while (x && x.getSurroundParent() !== home) x = x.getSurroundParent(); return x; };
        const mine = new Set(v.blocks.map(top).filter(Boolean));
        let last = first;
        for (let b: B | null = first; b && b.type !== 'arduino_delay'; b = b.getNextBlock()) if (mine.has(b)) last = b;
        const prev = first.previousConnection!.targetConnection, next = last.getNextBlock();
        next?.previousConnection!.disconnect();
        first.previousConnection!.disconnect();
        inner.connect(first.previousConnection!);
        prev?.connect(film.previousConnection!);
        if (next) film.nextConnection!.connect(next.previousConnection!);
      } else {
        const old = v.into!.targetBlock();
        old?.previousConnection!.disconnect();
        v.into!.connect(film.previousConnection!);
        if (old) film.nextConnection!.connect(old.previousConnection!);
      }
      if (!v.blocks.some(isClear)) { // the scene is drawn again and again: it starts from an empty screen
        const clear: any = kind === 'tft' ? { type: 'comp_tft_clear', fields: { PART: part.id }, inputs: { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0x0000' } }) } } : { type: 'comp_screen_clear', fields: { PART: part.id } };
        const made = Blockly.serialization.blocks.append(chained([clear, ...(v.back?.items ?? []).map((i) => saveOne(unitOf(i.b)))]), ws, { recordUndo: true });
        let tail = made as B;
        while (tail.getNextBlock()) tail = tail.getNextBlock()!;
        const old = inner.targetBlock();
        old?.previousConnection!.disconnect();
        inner.connect(made.previousConnection!);
        if (old) tail.nextConnection!.connect(old.previousConnection!);
      }
      const wait = film.getNextBlock();
      let others = false;
      for (let b: B | null = film; b; b = b.getPreviousBlock()) if (b !== film && startsPage(b, part.id) && b.getSurroundParent() === film.getSurroundParent()) others = true;
      for (let b = film.getNextBlock(); b; b = b.getNextBlock()) if (startsPage(b, part.id)) others = true;
      if (wait?.type === 'arduino_delay' && !setup) {
        if (others && !inPages) film.setFieldValue(Math.max(1000, constant(wait, 'MS') ?? 3000), 'MS');
        wait.dispose(true);
      }
      if (others && !inPages) film.setFieldValue('once', 'MODE');
    });
    const k = views.findIndex((x) => x.film?.id === film!.id);
    if (k >= 0) cur = k;
    now.t = 0;
    pick(null);
  };
  const prog = () => ws.getBlocksByType('arduino_programme', false)[0];
  /** Writes when an element is there; the whole scene: the condition goes away. */
  const setSpan = (b: B, l: [number, number][] | null, blink?: boolean) => {
    const c = onOf(b), ms = msOf(), all = !l || (l.length === 1 && l[0][0] <= 0 && l[0][1] >= ms);
    if (c && all && !(blink ?? c.getFieldValue('MODE') === 'blink')) return setShow('mode', '', b);
    if (c) return void (l && c.setFieldValue(spansText(l), 'KEYS'), blink !== undefined && c.setFieldValue(blink ? 'blink' : 'vu', 'MODE'));
    if (all && !blink) return;
    const json = { type: 'film_on', fields: { MODE: blink ? 'blink' : 'vu', KEYS: spansText(l ?? [[0, ms]]) } }, s = showOf(b);
    if (s) return plug(s, 'COND', json);
    const made = Blockly.serialization.blocks.append({ type: 'comp_scr_show', fields: { PART: part.id, MODE: 'if', FX: '0' }, inputs: { COND: { block: json } } }, ws, { recordUndo: true }), prev = b.previousConnection!.targetConnection;
    b.unplug(true);
    prev?.connect(made.previousConnection!);
    made.getInput('DO')!.connection!.connect(b.previousConnection!);
  };
  /** Gives key frames to a number. */
  const animate = (b: B, n: string, k: [number, number][], soft = true) => {
    if (constant(b, n) === null) return;
    if (input(b, n)?.type === 'film_val') input(b, n)!.setFieldValue(keysText(k), 'KEYS'), input(b, n)!.setFieldValue(soft ? '1' : '0', 'EASE');
    else plug(b, n, { type: 'film_val', fields: { KEYS: keysText(k), EASE: soft ? '1' : '0' } });
  };
  const FX: [string, string][] = [['left', 'Arrive par la gauche'], ['right', 'Arrive par la droite'], ['top', 'Arrive par le haut'], ['bottom', 'Arrive par le bas'], ['cross', 'Traverse l’écran'], ['grow', 'Grandit'], ['on', 'Apparaît maintenant'], ['off', 'Disparaît maintenant'], ['blink', 'Clignote']];
  const fxFor = (b: B) => FX.filter(([k]) => {
    const px = isFree(b), has = (n: string) => constant(b, n) !== null;
    if (/^(left|top)$/.test(k)) return px;
    if (k === 'right' || k === 'cross') return px || has('COL');
    if (k === 'bottom') return px || has('ROW');
    if (k === 'grow') return has('R') || has('W');
    return true;
  });
  const effect = (b: B, k: string) => {
    const i = view().all.find((x) => x.b === b);
    if (!i) return;
    const ms = msOf(), t0 = now.t < 1e8 ? Math.min(keyTime(), ms - 300) : 0, t1 = Math.min(ms, t0 + 800), xs = ['X', 'X1', 'X2'].filter((n) => constant(b, n) !== null), ys = ['Y', 'Y1', 'Y2'].filter((n) => constant(b, n) !== null);
    const slide = (l: string[], d: number) => l.forEach((n) => { const v = constant(b, n)!; animate(b, n, [[t0, v + d], [t1, v]]); });
    if (k === 'left') slide(xs, -(i.x + i.w));
    else if (k === 'top') slide(ys, -(i.y + i.h));
    else if (k === 'right') xs.length ? slide(xs, g.w - i.x) : animate(b, 'COL', [[t0, Math.floor(g.cols / sizeOf(b))], [t1, constant(b, 'COL')!]]);
    else if (k === 'bottom') ys.length ? slide(ys, g.h - i.y) : animate(b, 'ROW', [[t0, Math.floor(g.rows / sizeOf(b))], [t1, constant(b, 'ROW')!]]);
    else if (k === 'cross') xs.length ? xs.forEach((n) => { const v = constant(b, n)!; animate(b, n, [[0, v - i.x - i.w], [ms, v - i.x + g.w]], false); }) : animate(b, 'COL', [[0, 1], [ms, Math.floor(g.cols / sizeOf(b))]], false);
    else if (k === 'grow') ['R', 'W', 'H'].forEach((n) => { const v = constant(b, n); if (v !== null) animate(b, n, [[t0, n === 'R' ? 1 : 2], [t1, v]]); });
    else if (k === 'on') setSpan(b, [[t0, ms]]);
    else if (k === 'off') setSpan(b, [[0, Math.max(50, keyTime())]]);
    else if (k === 'blink') setSpan(b, onOf(b) ? parseSpans(onOf(b)!.getFieldValue('KEYS')) : [[0, ms]], true);
  };
  const eachKey = (b: B, f: (k: [number, number][]) => [number, number][]) => animIn(b).forEach((n) => {
    const x = input(b, n)!, k = f(parseKeys(x.getFieldValue('KEYS')));
    if (k.length > 1) x.setFieldValue(keysText(k), 'KEYS');
    else { // a single place left: a simple number again
      const v = k[0]?.[1] ?? valueNow(x);
      x.dispose(true);
      plug(b, n, N(v));
    }
  });
  const blockOf = (id: string) => ws.getBlockById(id)!;
  const tl = timeline(timeBox, {
    t,
    state: () => {
      const v = view();
      if (!v?.film) return null;
      const on = new Set(picked().map((i) => i.b.id)), one = item();
      return {
        ms: msOf(), loop: v.film.getFieldValue('MODE') === 'loop', t: Math.min(now.t, msOf()), playing: !!playing, key: null, fx: one ? fxFor(one.b) : [],
        rows: [...v.all].reverse().map((i) => ({ id: i.b.id, name: layerInfo(i.b.id).n ?? autoName(i.b), kind: kindOf(i.b.type), on: on.has(i.b.id), spans: onOf(i.b) ? parseSpans(onOf(i.b)!.getFieldValue('KEYS')) : null, blink: onOf(i.b)?.getFieldValue('MODE') === 'blink', keys: [...new Set(animIn(i.b).flatMap((n) => parseKeys(input(i.b, n)!.getFieldValue('KEYS')).map((k) => k[0])))].sort((a, b) => a - b) })),
      };
    },
    start: startFilm, seek, play: () => play(),
    select: (id) => sel !== id && pick(id),
    key: (id) => {
      const b = blockOf(id), at0 = keyTime();
      step(() => POS.concat(['W', 'H', 'R']).forEach((n) => {
        const v = constant(b, n), x = input(b, n);
        if (v === null || (/^[WHR]$/.test(n) && x?.type !== 'film_val')) return;
        if (x?.type === 'film_val') setValue(b, n, v);
        else animate(b, n, at0 ? [[0, v], [at0, v]] : [[0, v], [Math.min(1000, msOf()), v]]);
      }));
      props();
    },
    moveKey: (id, a, b, grp) => step(() => eachKey(blockOf(id), (k) => k.map((q) => (q[0] === a ? [b, q[1]] : q))), grp),
    dropKey: (id, x) => (step(() => eachKey(blockOf(id), (k) => k.filter((q) => q[0] !== x))), props()),
    span: (id, a, b, grp) => (step(() => setSpan(blockOf(id), [[a, b]]), grp), sel !== id && pick(id)),
    fx: (id, k) => (step(() => effect(blockOf(id), k)), (now.t = /^(on|off)$/.test(k) ? now.t : 0), refresh(), props(), play()),
    clean: (id) => (step(() => (setSpan(blockOf(id), null, false), eachKey(blockOf(id), (k) => k.slice(-1)))), props()),
    set: (o) => step(() => { const f = view().film!; if (o.ms) f.setFieldValue(o.ms, 'MS'); if (o.loop !== undefined) f.setFieldValue(o.loop ? 'loop' : 'once', 'MODE'); }),
  });
  const setFoot = (x: typeof foot) => {
    stop();
    foot = x;
    recording = x === 'time';
    now.t = recording ? 0 : 1e9;
    strip.hidden = recording;
    timeBox.hidden = !recording;
    el.classList.toggle('timing', recording);
    el.querySelectorAll<HTMLElement>('[data-foot]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.foot === x)));
    refresh(false);
    props();
  };
  /* ---- Pages ---- */
  const pageOf = (v: View | undefined): Stretch | null => {
    if (!v) return null;
    const p = v.into?.getSourceBlock();
    if (p?.type === 'comp_scr_page') return { first: p, last: p, page: true };
    const c = v.film ?? v.blocks.find(isClear), way = c?.getSurroundParent();
    return c ? stretchOf(way?.type === 'comp_scr_transition' && way.getInputTargetBlock('DO') === c ? way : c, part.id) : null;
  };
  const chain = (b: B) => { while (b.getPreviousBlock()?.getNextBlock() === b) b = b.getPreviousBlock()!; return b; };
  /** The passage to a page: the page before it, and what can be chosen. */
  const passage = (i: number) => {
    const v = views[i], s = pageOf(v);
    if (!s || v.film || v.symbol) return null;
    if (s.page) {
      const all = s.first.getSurroundParent()!, mine = views.map((x, k) => [x, k] as const).filter(([x]) => { const q = pageOf(x); return q?.page && q.first.getSurroundParent() === all; }).map(([, k]) => k), at0 = mine.indexOf(i);
      if (all.type !== 'comp_scr_pages' || mine.length < 2) return null;
      return { from: mine[(at0 + mine.length - 1) % mine.length], list: together(kind, g.rows), now: String(all.getFieldValue('TRANS')).replace(/^0$/, ''), ms: null, set: (x: string, _ms: number) => all.setFieldValue(x || '0', 'TRANS') };
    }
    const top = chain(s.first), mine = views.map((x, k) => [pageOf(x), k] as const).filter(([q]) => q && !q.page && chain(q.first) === top).map(([, k]) => k), at0 = mine.indexOf(i), back = v.back ? views.indexOf(v.back) : -1;
    // the first page of the loop comes after the last one
    const from = at0 > 0 ? mine[at0 - 1] : mine.length > 1 && top === prog()?.getInputTargetBlock('LOOP') ? mine[mine.length - 1] : back;
    if (from < 0) return null;
    const w = wayOf(s);
    return { from, list: alone(kind), now: w ? String(w.getFieldValue('FX')) : '', ms: w ? constant(w, 'MS') ?? 600 : 600, set: (x: string, ms: number) => setWay(pageOf(views[i])!, part.id, x, ms) };
  };
  /** Every effect plays on the two real pages, and one click takes it. */
  const chooseWay = (i: number) => {
    const p0 = passage(i);
    if (!p0) return;
    document.getElementById('way-dlg')?.remove();
    const d = document.createElement('div'), k = kind === 'tft' ? 1 : 2, shot = (v: View) => { const c = document.createElement('canvas'); paintView(c, part, v, k); return c; }, a = shot(views[p0.from]), b = shot(views[i]);
    let ms = p0.ms ?? 600;
    d.id = 'way-dlg', d.className = 'modal-dlg', d.setAttribute('role', 'dialog');
    const list = p0.list;
    d.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>${esc(t('Passage'))} : ${esc(views[p0.from].name)} → ${esc(views[i].name)}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      <div class="way-list">${list.map((x, n) => `<button data-n="${n}" aria-pressed="${x.value === p0.now || (!p0.now && x.way === 'none')}"><canvas width="${a.width}" height="${a.height}"></canvas><span>${esc(t(x.name))}</span></button>`).join('')}</div>
      <div class="insp-row">${p0.ms === null ? `<p class="hint">${esc(t('Le même passage sert pour toutes les pages de ce bloc.'))}</p>` : `<label>${esc(t('Durée'))} <input type="range" min="200" max="2000" step="100" value="${ms}"> <b>${ms} ms</b></label><button data-a="all">${esc(t('Mettre sur toutes les pages'))}</button>`}</div></div>`;
    document.body.append(d);
    const cvs = Array.from(d.querySelectorAll('canvas')).map((c) => c.getContext('2d')!), t0 = performance.now();
    const turn = () => {
      if (!d.isConnected) return;
      const long = ms + 1700, x = (performance.now() - t0) % long, q = (x - 700) / ms; // the page before, the passage, then the new page
      cvs.forEach((c, n) => moment(c, a, b, a.width, a.height, list[n].way, q, kind, inkFor(part).bg));
      requestAnimationFrame(turn);
    };
    turn();
    const close = () => (d.remove(), stage.focus());
    d.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
    d.oninput = (e) => { ms = Number((e.target as HTMLInputElement).value), (d.querySelector('label b')!.textContent = ms + ' ms'); };
    d.onchange = () => { const p = passage(i); if (p?.now) step(() => p.set(p.now, ms)); };
    d.onclick = (e) => {
      const q = (e.target as HTMLElement).closest('button');
      if (e.target === d || q?.dataset.a === 'close') return close();
      if (q?.dataset.a === 'all') {
        const now = passage(i)?.now ?? '', grp = Blockly.utils.idGenerator.genUid();
        for (let n = 0; n < views.length; n++) { const p = passage(n); if (p?.ms != null) step(() => p.set(now, ms), grp); }
      } else if (q?.dataset.n) {
        const c = list[Number(q.dataset.n)], p = passage(i);
        if (p) step(() => p.set(c.way === 'none' ? '' : c.value, ms));
        d.querySelectorAll('[data-n]').forEach((o) => o.setAttribute('aria-pressed', String(o === q)));
      }
    };
    d.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
  };
  const pages = () => {
    if (!full) return;
    if (foot === 'time') return tl.draw();
    const sig = views.map((v) => v.name).join('|') + g.w; // the passages between them are only shown or hidden
    if (sig !== shown.pages) {
      shown.pages = sig;
      const k = kind === 'tft' ? 1 : 2;
      strip.innerHTML = views.map((v, i) => `<button class="ps" data-ps="${i}" aria-label="${esc(t('Passage vers cette page'))}" hidden>${lineIcon('split', 14)}</button><div class="pg" data-id="${i}" title="${esc(v.name)}"><canvas></canvas><span>${esc(v.name)}</span><i><button data-pg="dup" title="${esc(t('Dupliquer la page'))}">${lineIcon('copy', 13)}</button><button data-pg="del" title="${esc(t('Supprimer la page'))}">${lineIcon('trash', 13)}</button></i></div>`).join('') + `<button data-add="clear" class="pg-new" title="${esc(t('Nouvelle page'))}">${lineIcon('plus')}</button>${host.kept ? `<button data-l="kept" class="pg-new" title="${esc(t('Mes pages : garder celle-ci ou en reprendre une'))}">${lineIcon('library')}</button>` : ''}`;
      strip.dataset.k = String(k);
    }
    strip.querySelectorAll<HTMLElement>('.ps').forEach((b, i) => { const p = passage(i), on = !!p && !!p.now; b.hidden = !p, b.classList.toggle('on', on), (b.title = p ? t('Passage vers cette page') + ' : ' + t(p.list.find((x) => x.value === p.now)?.name ?? 'Sans effet') : ''); });
    strip.querySelectorAll<HTMLElement>('.pg').forEach((d, i) => {
      paintView(d.querySelector('canvas')!, part, views[i], Number(strip.dataset.k));
      d.classList.toggle('on', i === cur);
      d.classList.toggle('fixed', !pageOf(views[i]));
      d.querySelector<HTMLElement>('[data-pg=dup]')!.hidden = !views[i].all.length || !!views[i].symbol;
      d.querySelector<HTMLElement>('[data-pg=del]')!.hidden = !pageOf(views[i]);
    });
  };
  const showPageOf = (id: string) => {
    const k = views.findIndex((v) => pageOf(v)?.first.id === id);
    if (k >= 0) cur = k;
    pick(null);
  };
  const dupPage = (i: number) => {
    const s = pageOf(views[i]);
    if (s) {
      let id = '';
      step(() => ((id = copyStretch(s)), s.page || keepSeen(s.first, part.id)));
      return showPageOf(id);
    }
    const grp = Blockly.utils.idGenerator.genUid(), old = clip;
    cur = i;
    pick(null);
    pick(view().items.at(-1)?.b.id ?? null, view().items.map((x) => x.b.id));
    copy();
    step(() => (newPage(), pick(null), paste()), grp);
    clip = old;
  };
  const num = (n: string, label: string, min: number, max: number) => {
    const b = item()!.b;
    if (!b.getInput(n)) return '';
    const v = constant(b, n);
    return v === null ? `<span class="hint">${esc(label)} : ${esc(markup(input(b, n)))}</span>` : `<label>${esc(label)} <input data-n="${n}" type="number" min="${min}" max="${max}" value="${v}"></label>`;
  };
  const drop = (n: string, label: string) => {
    const f = item()!.b.getField(n) as Blockly.FieldDropdown | null;
    if (!(f instanceof Blockly.FieldDropdown)) return '';
    return `<label>${esc(label)} <select data-f="${n}">${f.getOptions(false).map((o) => (!Array.isArray(o) ? '' : `<option value="${esc(o[1])}"${o[1] === f.getValue() ? ' selected' : ''}>${esc(String(o[0]))}</option>`)).join('')}</select></label>`;
  };
  const choices = (sel_: string, attr: string) => `<select ${attr}><option value="">${esc(sel_)}</option>${host.values().map((v) => `<option>${esc(v.label)}</option>`).join('')}</select>`;
  /** The line under a text is free and there is one. */
  const nextFree = (b: B, row: number) => {
    const y = row * g.ch * sizeOf(b);
    return y + g.ch * sizeOf(b) <= g.h && ![...view().items, ...(view().back?.items ?? [])].some((i) => i.b !== b && i.y < y + g.ch * sizeOf(b) && i.y + i.h > y);
  };
  const OPS: [string, string][] = [['GT', '>'], ['LT', '<'], ['GTE', '≥'], ['LTE', '≤'], ['EQ', '='], ['NEQ', '≠']];
  const showOf = (b: B) => { const p = b.getSurroundParent(); return p?.type === 'comp_scr_show' ? p : null; };
  const conds = () => host.conds?.() ?? [];
  /** « Le montrer » : always, only if…, blinking if… */
  const showProps = (b: B) => {
    const s = showOf(b), c = s && input(s, 'COND');
    const mode = s ? s.getFieldValue('MODE') : '';
    const opt = (v: string, l: string, on: boolean) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
    let what = '';
    if (s) {
      const cmp = c?.type === 'logic_compare' && input(c, 'B')?.type === 'math_number' ? c : null;
      const name = cmp ? nameOf(input(cmp, 'A') ?? c!) : c ? nameOf(c) : '';
      const all = [...host.values(), ...conds()];
      what = `<select data-show="what">${all.some((v) => v.label === name) ? '' : opt('', name || '?', true)}${all.map((v) => opt(v.label, v.label, v.label === name)).join('')}</select>${cmp ? `<select data-show="op">${OPS.map(([v, l]) => opt(v, l, cmp.getFieldValue('OP') === v)).join('')}</select><input data-show="n" type="number" step="any" value="${constant(cmp, 'B')}">` : ''}`;
      const n = b.getPreviousBlock() !== s || b.getNextBlock() ? `<span class="hint">${esc(t('avec les autres éléments du même groupe'))}</span>` : '';
      what += n;
    }
    return `<div class="lv-row lv-show"><label>👁 ${esc(t('Le montrer'))} <select data-show="mode">${opt('', t('toujours'), !s)}${opt('if', t('seulement si'), mode === 'if')}${opt('blink', t('il clignote si'), mode === 'blink')}</select></label>${what}${s ? `<label>${esc(t('Arrivée'))} <select data-show="fx">${[['0', 'normale'], ['1', 'en clignotant'], ['2', 'lettre à lettre']].map(([v, l]) => opt(v, t(l), s.getFieldValue('FX') === v)).join('')}</select></label>` : ''}</div>`;
  };
  const condJson = (c: ValueChoice | undefined): any => !c ? { type: 'logic_boolean', fields: { BOOL: 'TRUE' } }
    : conds().some((x) => x.label === c.label) ? c.json
      : { type: 'logic_compare', fields: { OP: 'GT' }, inputs: { A: { block: c.json }, B: { shadow: N(25) } } };
  const setShow = (what: string, value: string, of?: B) => {
    const b = of ?? item()!.b, s = showOf(b);
    step(() => {
      if (what === 'mode' && !value && s) {
        const first = input(s, 'DO')!, prev = s.previousConnection!.targetConnection;
        first.previousConnection!.disconnect();
        const next = s.getNextBlock();
        next?.previousConnection!.disconnect();
        s.dispose(false);
        prev?.connect(first.previousConnection!);
        let last = first;
        while (last.getNextBlock()) last = last.getNextBlock()!;
        if (next) last.nextConnection!.connect(next.previousConnection!);
      } else if (what === 'mode' && !s) {
        const made = Blockly.serialization.blocks.append({ type: 'comp_scr_show', fields: { PART: part.id, MODE: value, FX: '0' }, inputs: { COND: { block: condJson(host.values()[0] ?? conds()[0]) } } }, ws, { recordUndo: true });
        let prev = b.previousConnection!.targetConnection;
        const loop = ws.getBlocksByType('arduino_programme', false)[0]?.getInput('LOOP')?.connection;
        const inSetup = !!ws.getBlocksByType('arduino_programme', false)[0]?.getInputTargetBlock('SETUP')?.getDescendants(false).includes(b);
        b.unplug(true);
        if (inSetup && loop && !filmOf(b)) prev = loop; // the condition must be looked at all the time
        prev?.connect(made.previousConnection!);
        made.getInput('DO')!.connection!.connect(b.previousConnection!);
      } else if (!s) return;
      else if (what === 'mode' || what === 'fx') s.setFieldValue(value, what === 'mode' ? 'MODE' : 'FX');
      else {
        const c = input(s, 'COND');
        if (what === 'op') c?.setFieldValue(value, 'OP');
        else if (what === 'n') plug(c!, 'B', N(Number(value) || 0));
        else {
          const v = [...host.values(), ...conds()].find((x) => x.label === value);
          if (!v) return;
          if (c?.type === 'logic_compare' && !conds().includes(v) && !conds().some((x) => x.label === value)) plug(c, 'A', v.json);
          else plug(s, 'COND', condJson(v));
        }
      }
    });
    if (of) return;
    const k = views.findIndex((v) => v.items.some((i) => i.b.id === b.id));
    if (k >= 0) cur = k;
    pick(b.id);
  };
  /** The four ways to make a long text fit. */
  const tooLong = (how: string) => {
    const i = item()!, b = i.b, tx = textInput(b)!;
    const known = [...values(input(b, 'VALUE'))].map(([label, json]) => ({ label, json }));
    const choices = [...known, ...host.values()];
    if (how === 'cut') return step(() => setMarkup(b, tx, shorten(markup(input(b, tx)), i.over), choices), undefined), props();
    if (how === 'small') return step(() => b.setFieldValue('1', 'SIZE')), props();
    if (how === 'roll') {
      let id = '';
      step(() => {
        const row = input(b, 'ROW');
        const whole = b.type === 'comp_scr_value' ? `${markup(input(b, 'LABEL'))} : ${markup(input(b, 'VALUE'))} ${markup(input(b, 'UNIT'))}`.trim() : markup(input(b, 'TEXT'));
        const made = Blockly.serialization.blocks.append({ type: 'comp_scr_marquee', fields: { PART: part.id }, inputs: { TEXT: sh(T('')), ROW: { shadow: N(1), ...(row && !row.isShadow() ? { block: Blockly.serialization.blocks.save(row) } : { shadow: N(constant(b, 'ROW') ?? 1) }) }, MS: sh(N(300)) } } as any, ws, { recordUndo: true });
        setMarkup(made, 'TEXT', whole, [...[...values(input(b, 'TEXT'))].map(([label, json]) => ({ label, json })), ...choices]);
        const prev = b.previousConnection!.targetConnection;
        b.unplug(true);
        prev?.connect(made.previousConnection!);
        b.dispose(false);
        id = made.id;
      });
      return pick(id);
    }
    const col = constant(b, 'COL') ?? 1, row = constant(b, 'ROW')!, cols = Math.floor(g.cols / sizeOf(b));
    const src = [...[...values(input(b, 'TEXT'))].map(([label, json]) => ({ label, json })), ...choices];
    const [keep, rest] = cutText(markup(input(b, 'TEXT')), cols - col + 1);
    const again = (r: number): any => { // the same block for what remains
      const j: any = Blockly.serialization.blocks.save(b, { addCoordinates: false, saveIds: false });
      delete j.next;
      j.inputs.TEXT = sh(T(''));
      j.inputs.ROW = sh(N(r));
      return j;
    };
    if (how === 'line') {
      let id = '';
      step(() => {
        const made = Blockly.serialization.blocks.append(again(row + 1), ws, { recordUndo: true });
        setMarkup(made, 'TEXT', rest, src);
        setMarkup(b, 'TEXT', keep, src);
        b.nextConnection!.connect(made.previousConnection!);
        id = made.id;
      });
      return pick(id);
    }
    const page = b.getSurroundParent();
    const fill = (made: B) => (setMarkup(made, 'TEXT', rest, src), setMarkup(b, 'TEXT', keep, src));
    if (page?.type === 'comp_scr_page') {
      let id = '';
      step(() => {
        const made = Blockly.serialization.blocks.append(again(row), ws, { recordUndo: true });
        const next = Blockly.serialization.blocks.append({ type: 'comp_scr_page' }, ws, { recordUndo: true });
        next.getInput('DO')!.connection!.connect(made.previousConnection!);
        page.nextConnection!.connect(next.previousConnection!);
        fill(made);
        id = made.id;
      });
      return void ((cur = views.findIndex((v) => v.items.some((x) => x.b.id === id))), pick(id));
    }
    const grp = Blockly.utils.idGenerator.genUid();
    step(() => newPage(), grp);
    const v = view();
    let id = '';
    step(() => {
      const made = Blockly.serialization.blocks.append(again(row), ws, { recordUndo: true });
      v.after!.nextConnection!.connect(made.previousConnection!);
      fill(made);
      id = made.id;
    }, grp);
    pick(id);
  };
  const arrangeRow = (n: number) => `<div class="lv-row lv-al">${ARRANGE.filter(([k]) => k.length === 1 || n > 2).map(([k, l, svg]) => `<button data-al="${k}" title="${esc(t(l))}${n > 1 || k.length > 1 ? '' : ' ' + esc(t('de l’écran'))}">${svg}</button>`).join('')}${n > 1 ? `<button data-al="s">${esc(t('Centrer sur l’écran'))}</button>` : ''}<button data-l="dup">${esc(t('Dupliquer'))}</button></div>`;
  const props = () => {
    const i = item(), n = picked().length;
    if (tool !== 'sel') return;
    if (n > 1) return void (prop.innerHTML = `<div class="lv-row"><b>${n} ${esc(t('éléments choisis'))}</b><button data-l="del" class="danger">${esc(t('Supprimer'))}</button></div>${arrangeRow(n)}<p class="hint">${esc(t('Glisse-les ensemble, ou avec les flèches. Ctrl+C puis Ctrl+V : les mettre aussi sur une autre page.'))}</p>`);
    if (!i) {
      const o = view()?.other ?? [];
      prop.innerHTML = `<p class="hint">${esc(t('Double-clic sur l’écran : écrire à cet endroit. Glisse un élément pour le déplacer, Suppr pour l’enlever. Maj + clic, ou un cadre à la souris : plusieurs à la fois.'))}</p>${o.length ? `<p class="hint">${esc(t('Cette page a aussi'))} : ${o.map((b) => `<button data-go="${b.id}">${esc(b.toString().slice(0, 40))}</button>`).join(' ')}</p>` : ''}`;
      return;
    }
    const b = i.b, tx = textInput(b);
    const row = constant(b, 'ROW'), fixes = i.over ? [
      `<button data-l="cut">✂ ${esc(t('Raccourcir'))}</button>`,
      ...(sizeOf(b) === 2 ? [`<button data-l="small">${esc(t('Petites lettres'))}</button>`] : []),
      ...(b.getInput('ROW') && sizeOf(b) === 1 ? [`<button data-l="roll">⇠ ${esc(t('Faire défiler'))}</button>`] : []),
      ...(row !== null && tx === 'TEXT' && nextFree(b, row) ? [`<button data-l="line">↵ ${esc(t('Suite sur la ligne'))} ${row + 1}</button>`] : []),
      ...(row !== null && tx === 'TEXT' ? [`<button data-l="page">⧉ ${esc(t('Suite sur une autre page'))}</button>`] : []),
    ].join('') : '';
    prop.innerHTML = `${i.over ? `<div class="lv-warn">⚠ ${esc(t('Trop long'))} : ${i.over} ${esc(t(i.over > 1 ? 'lettres sortent de l’écran' : 'lettre sort de l’écran'))} ${fixes}</div>` : ''}<div class="lv-row">
      ${tx ? `<label class="lv-text">${esc(t(tx === 'LABEL' ? 'Nom' : 'Texte'))} <input data-t="${tx}" value="${esc(markup(input(b, tx)))}"></label>${tx === 'TEXT' ? choices('+ ' + t('valeur'), 'data-ins="TEXT"') : ''}` : ''}
      ${b.getInput('VALUE') ? `<label>${esc(t('Valeur'))} <b>${esc(markup(input(b, 'VALUE')))}</b></label>${choices(t('changer…'), 'data-src="VALUE"')}` : ''}${b.getInput('UNIT') ? `<label>${esc(t('Unité'))} <input data-t="UNIT" size="4" value="${esc(markup(input(b, 'UNIT')))}"></label>` : ''}</div>
      <div class="lv-row">${num('ROW', t('Ligne'), 1, g.rows)}${num('COL', t('Colonne'), 1, g.cols)}${num('X', 'x', 0, g.w - 1)}${num('Y', 'y', 0, g.h - 1)}${num('W', t('Largeur'), 1, g.w)}${num('H', t('Hauteur'), 1, g.h)}${num('R', t('Rayon'), 1, 200)}
      ${drop('SIZE', t('Taille'))}${drop('ALIGN', t('Place'))}${drop('ICON', t('Icône'))}${drop('MODE', t('Dessin'))}${drop('STYLE', t('Style'))}${kind === 'lcd' ? '' : drop('LETTERS', t('Lettres'))}${kind === 'tft' ? drop('COLOR', t('Couleur')) : ''}<button data-l="go">${esc(t('Voir le bloc'))}</button><button data-l="del" class="danger">${esc(t('Supprimer'))}</button></div>${b.type === 'comp_scr_react' ? `<div class="lv-row lv-show">🔥 ${num('HIGH', t('Au-dessus de'), -1e6, 1e6)}${drop('HICON', '')}${drop('HFX', '')}</div><div class="lv-row lv-show">❄ ${num('LOW', t('Au-dessous de'), -1e6, 1e6)}${drop('LICON', '')}${drop('LFX', '')}<button data-l="calm">${esc(t('Ne plus réagir'))}</button></div>` : b.type === 'comp_scr_value' ? `<div class="lv-row lv-show"><button data-l="react">🔥 ${esc(t('Faire réagir à un seuil'))}</button></div>` : ''}${b.type === 'comp_scr_symbol' ? `<div class="lv-row"><button data-l="edsym">${lineIcon('pencil', 15)} ${esc(t('Modifier le symbole'))}</button><button data-l="detach">${esc(t('Détacher'))}</button></div>` : ''}${arrangeRow(1)}${b.type === 'comp_scr_marquee' ? `<div class="lv-row"><label>${esc(t('Vitesse'))} <select data-ms>${[[500, 'lente'], [300, 'normale'], [150, 'rapide']].map(([v, l]) => `<option value="${v}"${constant(b, 'MS') === v ? ' selected' : ''}>${esc(t(String(l)))}</option>`).join('')}</select></label></div>` : ''}${showProps(b)}`;
  };
  const refresh = (withProps = true) => {
    choicesNow = host.values();
    const real = state.circuit.parts.find((p) => p.id === part.id); // a Ctrl+Z makes the parts again
    if (real && real !== part) (part.tftPaper = real.tftPaper), (part.tftInk = real.tftInk);
    views = screenViews(ws, part, t);
    cur = Math.min(cur, Math.max(0, views.length - 1));
    const s = $<HTMLSelectElement>('[data-l=view]');
    s.innerHTML = views.map((v, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(v.name)}${v.items.length ? '' : ' (' + esc(t('vide')) + ')'}</option>`).join('');
    if (!views.length) return close();
    size();
    paintView(cv, part, view(), K);
    place();
    panels();
    pages();
    lookSoon();
    if (withProps && !prop.contains(document.activeElement)) props();
    where();
  };
  const where = () => {
    const v = view(), one = item();
    host.where?.(v ? [{ label: v.name, run: () => pick(null) }, ...(more.size ? [{ label: `${more.size + 1} ${t('éléments')}`, run: () => {} }] : one ? [{ label: layerInfo(one.b.id).n ?? autoName(one.b), run: () => {} }] : [])] : []);
  };
  const pick = (id: string | null, others: string[] = []) => {
    sel = id;
    more.clear();
    others.forEach((x) => x !== id && more.add(x));
    refresh(false);
    props();
    if (full && !el.contains(document.activeElement?.closest('input,select') ?? null)) stage.focus();
  };
  /** Adds a block to the page shown, after what it already writes. */
  const put = (json: any, dynamic = false) => {
    if (dynamic && views[cur].name.startsWith(t('Au démarrage'))) cur = Math.max(0, views.findIndex((v) => v.name === t('En boucle'))); // a value must be written again and again
    const v = view();
    let id = '';
    step(() => {
      const b = Blockly.serialization.blocks.append(json, ws, { recordUndo: true });
      id = b.id;
      if (v.after) {
        const next = v.after.getNextBlock();
        let tail = b as B;
        while (tail.getNextBlock()) tail = tail.getNextBlock()!;
        next?.previousConnection!.disconnect();
        v.after.nextConnection!.connect(b.previousConnection!);
        if (next && next.previousConnection!.targetBlock() !== tail) tail.nextConnection!.connect(next.previousConnection!);
      } else if (v.into) {
        let last = v.into.targetBlock();
        while (last?.getNextBlock()) last = last.getNextBlock();
        (last ? last.nextConnection! : v.into).connect(b.previousConnection!);
      }
    });
    pick(id);
  };
  const sh = (j: any) => ({ shadow: j });
  const textJson = (s: any, col: number, row: number) =>
    ({ type: kind === 'lcd' ? 'comp_lcd_print' : kind === 'oled' ? 'comp_oled_print' : 'comp_scr_text', fields: { PART: part.id, ...(kind === 'oled' ? { SIZE: '1' } : {}) }, inputs: { TEXT: s, ROW: sh(N(row)), COL: sh(N(col)) } });
  const freeRow = () => {
    const used = new Set([...view().items, ...(view().back?.items ?? [])].flatMap((i) => Array.from({ length: Math.ceil(i.h / g.ch) }, (_, k) => Math.floor(i.y / g.ch) + 1 + k)));
    for (let r = 1; r <= g.rows; r++) if (!used.has(r)) return r;
    return g.rows;
  };
  const edit = () => {
    if (item()?.b.type === 'comp_scr_symbol') return void ((cur = Math.max(0, views.findIndex((v) => v.symbol === item()!.b.getFieldValue('SYMBOL')))), pick(null));
    const i = item(), tx = i && textInput(i.b);
    if (!i || !tx) return;
    const k = scale();
    field.hidden = false;
    field.value = markup(input(i.b, tx));
    field.style.cssText = `left:${Math.max(0, i.x * k - 4)}px;top:${i.y * k - 4}px;height:${Math.max(26, i.h * k + 8)}px;font-size:${Math.max(14, Math.min(30, i.h * k * 0.75))}px;min-width:${Math.min(cv.clientWidth, 160)}px;width:${Math.min(cv.clientWidth - Math.max(0, i.x * k - 4), Math.max(160, i.w * k + 40))}px`;
    group = Blockly.utils.idGenerator.genUid();
    field.dataset.old = field.value;
    field.focus();
    field.select();
  };
  const endEdit = (cancel = false) => {
    if (field.hidden) return;
    field.hidden = true;
    const i = item();
    if (cancel && i) step(() => setMarkup(i.b, textInput(i.b)!, field.dataset.old!, host.values()), group);
    const now = item();
    if (now && now.b.type !== 'comp_scr_value' && markup(input(now.b, textInput(now.b)!)) === '') step(() => now.b.dispose(true), group), (sel = null);
    $('.lv-stage').focus();
    refresh();
  };
  field.oninput = () => {
    const i = item();
    if (i) step(() => setMarkup(i.b, textInput(i.b)!, field.value, host.values()), group);
  };
  field.onblur = () => endEdit();
  field.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') endEdit();
    else if (e.key === 'Escape') endEdit(true);
  };
  const point = (e: MouseEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * g.w, y: ((e.clientY - r.top) / r.height) * g.h };
  };
  const hit = (p: { x: number; y: number }) => [...view().items].reverse().find((i) => !i.gone && !locked(i.b) && p.x >= i.x - 1 && p.x <= i.x + i.w + 1 && p.y >= i.y - 1 && p.y <= i.y + i.h + 1);
  const wrap = $('.lv-wrap');
  /** The edges and the middle of the others, and of the screen, pull what is moved. */
  const magnet = (box0: { x: number; y: number; w: number; h: number }, dx: number, dy: number, pull: boolean) => {
    const rest = view().items.filter((i) => !picked().includes(i)), tol = pull ? Math.max(1, 5 / scale()) : 0.6;
    const axis = (p: 'x' | 'y', s_: 'w' | 'h', d: number, size: number) => {
      const lines = [0, size / 2, size, ...rest.flatMap((i) => [i[p], i[p] + i[s_] / 2, i[p] + i[s_]])];
      let best: { gap: number; line: number } | null = null;
      for (const a of [0, box0[s_] / 2, box0[s_]]) for (const line of lines) {
        const gap = line - (box0[p] + d + a);
        if (Math.abs(gap) <= tol && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { gap, line };
      }
      return best;
    };
    const v = axis('x', 'w', dx, g.w), h = axis('y', 'h', dy, g.h);
    guides = [...(v ? [{ v: v.line }] : []), ...(h ? [{ h: h.line }] : [])];
    return pull ? { dx: Math.round(dx + (v?.gap ?? 0)), dy: Math.round(dy + (h?.gap ?? 0)) } : { dx, dy };
  };
  const drawWith = (e: PointerEvent) => {
    const p = point(e), what = tool;
    if (what === 'pipette') {
      const r = cv.getBoundingClientRect(), d = cv.getContext('2d')!.getImageData(Math.min(cv.width - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * cv.width))), Math.min(cv.height - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * cv.height))), 1, 1).data;
      const c = c565('#' + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, '0')).join(''));
      swatch(c);
      host.changed?.();
      setTool('sel');
      if (picked().some((i) => colourOf(i.b) !== null)) giveColour(c);
      else refresh();
      return;
    }
    let q: { x: number; y: number } | null = null, keep = false;
    wrap.setPointerCapture(e.pointerId);
    const c = cv.getContext('2d')!;
    wrap.onpointermove = (m) => {
      const n = point(m);
      if (!q && Math.hypot(n.x - p.x, n.y - p.y) < 2) return;
      (q = n), (keep = m.shiftKey);
      paintView(cv, part, view(), K);
      const j: any = shapeJson(what, p, q, keep), v = (n_: string) => (j.inputs[n_]?.shadow.fields.NUM ?? 0) * K;
      c.strokeStyle = '#3b8eff';
      c.lineWidth = Math.max(1, K * 0.6);
      c.beginPath();
      if (what === 'line') c.moveTo(v('X1') + K / 2, v('Y1') + K / 2), c.lineTo(v('X2') + K / 2, v('Y2') + K / 2);
      else if (what === 'circle') c.arc(v('X') + K / 2, v('Y') + K / 2, v('R'), 0, 7);
      else c.rect(v('X') + K / 2, v('Y') + K / 2, v('W') - K, v('H') - K);
      c.stroke();
    };
    wrap.onpointerup = wrap.onpointercancel = () => {
      wrap.onpointermove = wrap.onpointerup = wrap.onpointercancel = null;
      setTool('sel');
      put(shapeJson(what, p, q, keep), what === 'bar');
    };
  };
  wrap.onpointerdown = (e) => {
    if (e.target === field || e.button) return;
    endEdit();
    const grip = (e.target as HTMLElement).dataset.h, own = item();
    if (grip && own) {
      const id = Blockly.utils.idGenerator.genUid(), box0 = { x: own.x, y: own.y, w: own.w, h: own.h };
      startSize = Number(own.b.getInput('SIZE') ? at(own.b, 'SIZE', 1) : own.b.getFieldValue('SIZE')) || 1;
      wrap.setPointerCapture(e.pointerId);
      wrap.onpointermove = (m) => resize(own.b, grip, box0, point(m), m.shiftKey, id);
      wrap.onpointerup = wrap.onpointercancel = () => ((wrap.onpointermove = wrap.onpointerup = wrap.onpointercancel = null), props());
      return;
    }
    if (tool !== 'sel') return drawWith(e);
    const p = point(e), h = hit(p), add = e.shiftKey || e.ctrlKey || e.metaKey;
    const now = picked().map((i) => i.b.id);
    wrap.setPointerCapture(e.pointerId);
    const stop = (f: () => void) => {
      wrap.onpointerup = wrap.onpointercancel = () => {
        wrap.onpointermove = wrap.onpointerup = wrap.onpointercancel = null;
        guides = [];
        f();
      };
    };
    if (h && add) {
      const rest = now.filter((x) => x !== h.b.id);
      return pick(rest.length < now.length ? rest.at(-1) ?? null : h.b.id, rest);
    }
    if (!h) { // a frame around several elements
      if (!add) pick(null);
      wrap.onpointermove = (m) => {
        const q = point(m);
        frameNow = { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) };
        place();
      };
      return stop(() => {
        const f = frameNow;
        frameNow = null;
        const inside = f && f.w + f.h > 3 ? view().items.filter((i) => i.x < f.x + f.w && i.x + i.w > f.x && i.y < f.y + f.h && i.y + i.h > f.y).map((i) => i.b.id) : [];
        const all = [...new Set([...(add ? now : []), ...inside])];
        if (inside.length) pick(all.at(-1)!, all);
        else place();
      });
    }
    const several = now.length > 1 && now.includes(h.b.id);
    pick(h.b.id, several ? now : []);
    const all = picked(), free = all.every((i) => isFree(i.b)), box0 = around(all);
    const cw = g.cw * Math.max(...all.map((i) => sizeOf(i.b))), ch = g.ch * Math.max(...all.map((i) => sizeOf(i.b)));
    wrap.onpointermove = (m) => {
      const q = point(m);
      let dx = q.x - p.x, dy = q.y - p.y;
      if (!free) (dx = Math.round(dx / cw) * cw), (dy = Math.round(dy / ch) * ch);
      if (dx || dy) ({ dx, dy } = m.altKey ? ((guides = []), { dx: Math.round(dx), dy: Math.round(dy) }) : magnet(box0, dx, dy, free));
      moving = dx || dy ? { dx, dy } : null;
      place();
    };
    stop(() => {
      const m = moving;
      moving = null;
      if (m) move(m.dx, m.dy);
      else if (several) pick(h.b.id); // a simple click on one of them
      else place();
    });
  };
  const nudge = (b: B, n: string, d: number, min: number, max: number) => {
    const v = constant(b, n);
    if (v !== null && d) setValue(b, n, Math.max(min, Math.min(max, v + d)));
  };
  const isFree = (b: B) => !!b.getInput('X') || !!b.getInput('X1');
  const shift = (b: B, dx: number, dy: number) => {
    if (b.getInput('X')) nudge(b, 'X', dx, 0, g.w - 1), nudge(b, 'Y', dy, 0, g.h - 1);
    else if (b.getInput('X1')) for (const n of ['1', '2']) nudge(b, 'X' + n, dx, 0, g.w - 1), nudge(b, 'Y' + n, dy, 0, g.h - 1);
    else {
      const z = sizeOf(b);
      nudge(b, 'ROW', Math.round(dy / (g.ch * z)), 1, Math.floor(g.rows / z));
      if (b.getInput('COL')) nudge(b, 'COL', Math.round(dx / (g.cw * z)), 1, Math.floor(g.cols / z));
      else if (b.getField('ALIGN') && Math.abs(dx) > g.w / 8) b.setFieldValue(String(Math.max(0, Math.min(2, Number(b.getFieldValue('ALIGN')) + Math.sign(dx)))), 'ALIGN');
    }
  };
  const loose = () => picked().filter((i) => !locked(i.b));
  const move = (dx: number, dy: number) => {
    const all = loose();
    if (!all.length) return;
    if (all.length > 1) { // together they stop at the edge: their places do not change between them
      const a = around(all);
      dx = Math.max(-a.x, Math.min(Math.max(0, g.w - a.x - a.w), dx));
      dy = Math.max(-a.y, Math.min(Math.max(0, g.h - a.y - a.h), dy));
    }
    step(() => all.forEach((i) => shift(i.b, dx, dy)));
    props();
  };
  /** Lines up, spreads out or centres what is chosen; one element alone is placed on the screen. */
  const arrange = (how: string) => {
    const all = loose(), a = around(all), one = all.length < 2;
    if (!all.length) return;
    const to = one ? { x: 0, y: 0, w: g.w, h: g.h } : a;
    const plan: [Item, number, number][] = [];
    if (how === 's') all.forEach((i) => plan.push([i, (g.w - a.w) / 2 - a.x, (g.h - a.h) / 2 - a.y]));
    else if (how[0] === 'g') {
      const [p, z] = how === 'gh' ? (['x', 'w'] as const) : (['y', 'h'] as const);
      const l = [...all].sort((x, y) => x[p] - y[p]), gap = (a[z] - l.reduce((n, i) => n + i[z], 0)) / (l.length - 1);
      let at = a[p];
      for (const i of l) plan.push([i, p === 'x' ? at - i.x : 0, p === 'y' ? at - i.y : 0]), (at += i[z] + gap);
    } else for (const i of all) {
      const dx = how === 'l' ? to.x - i.x : how === 'c' ? to.x + (to.w - i.w) / 2 - i.x : how === 'r' ? to.x + to.w - i.w - i.x : 0;
      const dy = how === 't' ? to.y - i.y : how === 'm' ? to.y + (to.h - i.h) / 2 - i.y : how === 'b' ? to.y + to.h - i.h - i.y : 0;
      plan.push([i, dx, dy]);
    }
    step(() => plan.forEach(([i, dx, dy]) => {
      if ('lcr'.includes(how) && i.b.getField('ALIGN')) i.b.setFieldValue(String('lcr'.indexOf(how)), 'ALIGN');
      else shift(i.b, Math.round(dx), Math.round(dy));
    }));
    props();
  };
  const copy = () => {
    const l = picked();
    if (l.length) clip = l.map((i) => { const j: any = Blockly.serialization.blocks.save(i.b, { addCoordinates: false, saveIds: false }); delete j.next; return j; });
  };
  const paste = () => {
    const ok = clip.filter((j) => j.type.startsWith('comp_scr_') || j.type.startsWith(`comp_${kind}_`)).map((j) => ({ ...structuredClone(j), fields: { ...j.fields, PART: part.id } }));
    if (!ok.length) return;
    const n0 = (j: any, n: string) => { const c = j.inputs?.[n]; return (c?.block ?? c?.shadow)?.fields?.NUM as number | undefined; };
    const add = (j: any, n: string, d: number, max: number) => { const c = j.inputs?.[n], b = c?.block ?? c?.shadow; if (b?.fields?.NUM !== undefined) b.fields.NUM = Math.max(0, Math.min(max, Number(b.fields.NUM) + d)); };
    // already something at the same place: a little further
    const same = (j: any) => view().items.some((i) => i.b.type === j.type && ['X', 'Y', 'X1', 'Y1', 'ROW', 'COL'].every((n) => !i.b.getInput(n) || constant(i.b, n) === Number(n0(j, n))));
    if (ok.some(same)) {
      const rows = ok.map((j) => Number(n0(j, 'ROW'))).filter((r) => r), d = rows.length ? freeRow() - Math.min(...rows) : 0;
      const down = Math.max(1 - Math.min(...rows, 1), Math.min(d, g.rows - Math.max(...rows, 1)));
      for (const j of ok) {
        for (const n of ['X', 'X1', 'X2']) add(j, n, 6, g.w - 1);
        for (const n of ['Y', 'Y1', 'Y2']) add(j, n, 6, g.h - 1);
        add(j, 'ROW', down, g.rows);
      }
    }
    const ids: string[] = [];
    put(ok.reduceRight((next, j) => (next ? { ...j, next: { block: next } } : j), null as any));
    for (let b: B | null = ws.getBlockById(sel!), k = ok.length; b && k--; b = b.getNextBlock()) ids.push(b.id);
    pick(ids[0], ids);
  };
  wrap.ondblclick = (e) => {
    if (e.target === field) return;
    const p = point(e);
    if (hit(p)) return edit();
    put(textJson(sh(T('')), Math.min(g.cols, Math.floor(p.x / g.cw) + 1), Math.min(g.rows, Math.floor(p.y / g.ch) + 1)));
    edit();
  };
  function newPage() {
    // the page before stays 2 seconds, and in the loop the new one too
    const v = view(), wait = () => ({ type: 'arduino_delay', inputs: { MS: sh(N(2000)) } });
    const loops = v.name.startsWith(t('En boucle')), waits = v.after?.getNextBlock()?.type === 'arduino_delay';
    const clear: any = kind === 'tft' ? { type: 'comp_tft_clear', fields: { PART: part.id }, inputs: { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0x0000' } }) } } : { type: 'comp_screen_clear', fields: { PART: part.id } };
    if (v.film) { // after the scene, which now ends
      const film = v.film, next = film.getNextBlock();
      let id = '';
      step(() => {
        film.setFieldValue('once', 'MODE');
        const made = Blockly.serialization.blocks.append({ ...clear, ...(loops ? { next: { block: wait() } } : {}) }, ws, { recordUndo: true }), last = made.getNextBlock() ?? made;
        id = made.id;
        next?.previousConnection!.disconnect();
        film.nextConnection!.connect(made.previousConnection!);
        if (next) last.nextConnection!.connect(next.previousConnection!);
      });
      return void (cur = Math.max(0, views.findIndex((x) => x.blocks.some((b) => b.id === id))));
    }
    if (loops && v.back && v.items.length) step(() => { // the first page also starts by clearing: the last one comes before it
      const first = Blockly.serialization.blocks.append(clear, ws, { recordUndo: true });
      let head = v.blocks[0];
      while (head.getSurroundParent()?.previousConnection) head = head.getSurroundParent()!; // not inside a « si »
      const prev = head.previousConnection!.targetConnection;
      prev?.disconnect();
      prev?.connect(first.previousConnection!);
      first.nextConnection!.connect(head.previousConnection!);
    });
    if (loops && !waits) clear.next = { block: wait() };
    put(v.items.length ? { ...wait(), next: { block: clear } } : clear);
    const made = ws.getBlockById(sel!)!, at = made.type === 'arduino_delay' ? made.getNextBlock()! : made;
    const k = views.findIndex((x) => x.blocks.some((b) => b.id === at.id));
    if (k >= 0) cur = k;
  }
  const remove = () => {
    const all = loose();
    if (all.length) step(() => all.forEach((i) => i.b.dispose(true))), pick(null);
  };
  const go = (id: string) => {
    const b = ws.getBlockById(id);
    if (b) b.select(), ws.centerOnBlock(id);
  };
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.l === 'close') return close();
    if (d.l === 'undo' || d.l === 'redo') return void (state.undo(d.l === 'redo'), setTimeout(refresh, 0));
    if (d.l === 'del') return remove();
    if (d.l === 'real') return host.real!.open();
    if (d.l === 'speed') return host.speed!();
    if (d.l === 'mini') return setFull(!full);
    if (d.l === 'arrow') return setTool('sel');
    if (d.l === 'grid') return (grid = !grid), remember('grid', grid ? '1' : ''), refresh(false);
    if (d.z) return zoomTo(d.z === '0' ? 0 : d.z === '+' ? 1 : -1);
    if (d.tab) return (tab = d.tab), remember('tab', tab), panels();
    if (d.ps) return chooseWay(Number(d.ps));
    if (d.rd) return readClick(d);
    if (d.rp) return (cur = Number(d.rp)), pick(null);
    if (d.foot) return setFoot(d.foot as typeof foot);
    if (d.l === 'detach') return detach(item()!.b);
    if (d.l === 'edsym' || d.sy === 'edit') {
      const id = d.sy ? b.closest<HTMLElement>('.sy')!.dataset.id : item()!.b.getFieldValue('SYMBOL');
      return (cur = Math.max(0, views.findIndex((v) => v.symbol === id))), pick(null);
    }
    if (d.sy === 'make') return makeSymbol();
    if (d.sy) {
      const id = b.closest<HTMLElement>('.sy')!.dataset.id!, o = symbolOrigin(blockOf(id), g.cw, g.ch);
      if (d.sy === 'put') return put(symbolJson(id, o.row, o.col), true);
      return step(() => blockOf(id).dispose(false)), pick(null);
    }
    if (d.ly) {
      const id = b.closest<HTMLElement>('.ly')!.dataset.id!, x = ws.getBlockById(id)!;
      if (d.ly === 'lock') setLayer(id, { l: layerInfo(id).l ? undefined : 1 }), host.changed?.(), refresh();
      else step(() => x.setEnabled(!x.isEnabled()));
      return void props();
    }
    if (d.try !== undefined) {
      for (const r of tryRows()) !d.try ? tries.delete(r.name) : tries.set(r.name, r.text ? (d.try === 'low' ? 'a' : 'un texte assez long') : String(d.try === 'low' ? Math.max(0, r.min) : d.try === 'high' ? r.max : r.min < 0 ? r.min : -r.max));
      return refresh(false);
    }
    if (d.cl) {
      const c = b.closest<HTMLElement>('.cl')?.dataset.c;
      if (d.cl === 'use') return giveColour(c!);
      if (d.cl === 'pick') return setTool('pipette');
      if (d.cl === 'del') state.swatches = state.swatches.filter((s) => s.c !== c);
      else {
        const free = ['0xF9A6', '0x2D7F', '0x4D6A', '0xFBE0', '0x8C71', '0x9A9F'].find((x) => !state.swatches.some((s) => s.c === x)) ?? '0xFFFF';
        swatch(free);
      }
      return host.changed?.(), refresh();
    }
    if (d.pg) {
      const i = Number(b.closest<HTMLElement>('.pg')!.dataset.id), s = pageOf(views[i]);
      if (d.pg === 'dup') return dupPage(i);
      if (s) step(() => dropStretch(s)), (cur = Math.max(0, i - 1)), pick(null);
      return;
    }
    if (d.l === 'go' || d.go) full && setFull(false);
    if (d.l === 'go') return go(sel!);
    if (d.al) return arrange(d.al);
    if (d.l === 'check') return checkDialog();
    if (d.l === 'style') return styleDialog({ ws, part, t, say: (x) => host.say?.(x),
      bad: (w, p) => screenViews(w, p, t).reduce((n, v) => n + (v.items.length ? lookAt(v, p, new Map()).filter((f) => !f.idea).length : 0), 0),
      apply: (f) => (host.together ?? ((x) => x()))(() => (step(() => { const c = f(); if (Object.entries(c).some(([k, x]) => (part as any)[k] !== x)) host.patch?.(c); }), refresh())) });
    if (d.l === 'kept') {
      const s = pageOf(view()), l: any[] = [];
      if (s) for (let x: B | null = s.page ? input(s.first, 'DO') : s.first; x; x = x === s.last && !s.page ? null : x.getNextBlock()) { if (!isClear(x) && x.type !== 'arduino_delay') l.push(saveOne(x)); }
      else for (const u of new Set(view().items.map((i) => unitOf(i.b)))) l.push(saveOne(u));
      const clear = view().blocks.find((x) => x.type === 'comp_tft_clear'), cv1 = document.createElement('canvas');
      paintView(cv1, part, view(), kind === 'tft' ? 1 : 2);
      return host.kept!(view().items.length && !view().symbol ? [...l, ...(clear ? [{ paper: input(clear, 'COLOR')?.getFieldValue('COLOR') }] : [])] : null, cv1.toDataURL('image/png'), (blocks, colour) => {
        const grp = Blockly.utils.idGenerator.genUid();
        step(() => {
          if (view().items.length || view().symbol) newPage();
          const own = view().blocks.find((x) => x.type === 'comp_tft_clear');
          if (own && colour) plug(own, 'COLOR', { type: 'tft_color', fields: { COLOR: colour } });
          put(chained(blocks));
        }, grp);
        pick(null);
      });
    }
    if (d.l === 'look') return host.look?.(refresh);
    if (d.l === 'react' || d.l === 'calm') {
      const b0 = item()!.b, j: any = Blockly.serialization.blocks.save(b0, { addCoordinates: false, saveIds: false });
      let id = '';
      step(() => {
        const v = constant(b0, 'VALUE'), inputs: any = { LABEL: j.inputs.LABEL, VALUE: j.inputs.VALUE, UNIT: j.inputs.UNIT, ROW: j.inputs.ROW };
        const made = Blockly.serialization.blocks.append({ type: d.l === 'react' ? 'comp_scr_react' : 'comp_scr_value', fields: { PART: part.id }, inputs: d.l === 'react' ? { ...inputs, HIGH: sh(N(v === null ? 30 : Math.round(v * 0.9))), LOW: sh(N(v === null ? 5 : Math.round(v * 0.1))) } : inputs }, ws, { recordUndo: true });
        const prev = b0.previousConnection!.targetConnection;
        b0.unplug(true);
        prev?.connect(made.previousConnection!);
        b0.dispose(false);
        id = made.id;
      });
      return pick(id);
    }
    if (d.l === 'dup') return copy(), paste();
    if (/^(cut|small|roll|line|page)$/.test(d.l ?? '')) return void tooLong(d.l!);
    if (d.go) return go(d.go);
    if (d.tool) return void (close(), host.tools[Number(d.tool)][1]());
    const r = d.add ? freeRow() : 1, v0 = host.values()[0]?.json ?? N(42);
    if (d.add && full && kind !== 'lcd' && /^(rect|circle|line|bar)$/.test(d.add)) return setTool(tool === d.add ? 'sel' : (d.add as typeof tool));
    if (d.add) setTool('sel');
    if (d.add === 'text') put(textJson(sh(T(t('Bonjour'))), 1, r)), edit();
    else if (d.add === 'value') put({ type: 'comp_scr_value', fields: { PART: part.id }, inputs: { LABEL: sh(T(host.values()[0] ? shortOf(host.values()[0]) : t('Valeur'))), VALUE: { shadow: N(0), ...(v0 ? { block: v0 } : {}) }, UNIT: sh(T(host.values()[0]?.unit ?? '')), ROW: sh(N(r)) } }, true);
    else if (d.add === 'icon') put({ type: 'comp_scr_icon', fields: { PART: part.id, ICON: '5' }, inputs: { ROW: sh(N(r)), COL: sh(N(1)) } });
    else if (d.add === 'rect') put({ type: `comp_${kind}_rect`, fields: { PART: part.id, MODE: '0' }, inputs: { X: sh(N(10)), Y: sh(N(10)), W: sh(N(50)), H: sh(N(24)), ...(kind === 'tft' ? { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0xFFFF' } }) } : {}) } });
    else if (d.add === 'circle' || d.add === 'line') put(shapeJson(d.add, { x: g.w / 3, y: g.h / 2 }, null));
    else if (d.add === 'bar') {
      const V = { shadow: N(50), ...(host.values().length ? { block: v0 } : {}) };
      put(kind === 'lcd' ? { type: 'comp_lcd_bar', fields: { PART: part.id }, inputs: { VALUE: V, ROW: sh(N(r)) } }
        : { type: `comp_${kind}_bar`, fields: { PART: part.id }, inputs: { VALUE: V, X: sh(N(4)), Y: sh(N((r - 1) * g.ch)), W: sh(N(g.w - 8)), H: sh(N(8 * g.k)), ...(kind === 'tft' ? { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0x07E0' } }) } : {}) } }, true);
    } else if (d.add === 'clear') {
      newPage();
      pick(null);
    }
  };
  prop.addEventListener('input', (e) => {
    const f = e.target as HTMLInputElement, i = item();
    if (i && f.dataset.t) step(() => setMarkup(i.b, f.dataset.t!, f.value, host.values()), (group ||= Blockly.utils.idGenerator.genUid()));
  });
  prop.addEventListener('focusin', () => (group = ''));
  prop.addEventListener('keydown', (e) => e.stopPropagation());
  el.addEventListener('change', (e) => {
    const f = e.target as HTMLInputElement, i = item(), d = f.dataset, cl = f.closest<HTMLElement>('.cl')?.dataset.c;
    if (cl) {
      if (f.type === 'color') return recolour(cl, c565(f.value));
      swatch(cl, f.value.trim() || cl);
      return host.changed?.(), f.blur(), refresh();
    }
    if ('v' in d) return;
    const sy = f.closest<HTMLElement>('.sy')?.dataset.id;
    if (sy) return f.blur(), step(() => f.value.trim() && blockOf(sy).setFieldValue(f.value.trim(), 'NAME'));
    if (d.l === 'view') return void ((cur = Number(f.value)), pick(null));
    if (!i) return;
    if (d.show) return setShow(d.show, f.value);
    if ('ms' in d) return step(() => plug(i.b, 'MS', N(Number(f.value))));
    const c = d.ins || d.src ? host.values().find((v) => v.label === f.value) : null;
    if (d.ins && c) step(() => setMarkup(i.b, 'TEXT', `${markup(input(i.b, 'TEXT'))}{${c.label}}`, host.values()));
    else if (d.src && c) step(() => {
      // the name and the unit follow, unless the user wrote their own
      const old = choicesNow.find((v) => shortOf(v) === markup(input(i.b, 'LABEL')));
      plug(i.b, 'VALUE', c.json);
      if (old && i.b.getInput('LABEL')) plug(i.b, 'LABEL', T(shortOf(c)));
      if (i.b.getInput('UNIT') && (old?.unit ?? '') === markup(input(i.b, 'UNIT'))) plug(i.b, 'UNIT', T(c.unit ?? ''));
    });
    else if (d.f) step(() => {
      const z = sizeOf(i.b);
      i.b.setFieldValue(f.value, d.f!);
      keepPlace(i.b, z);
    });
    else if (d.n && f.value !== '') step(() => setValue(i.b, d.n!, Math.max(Number(f.min), Math.min(Number(f.max), Number(f.value)))));
    else return;
    f.blur();
    props();
  });
  panel.addEventListener('keydown', (e) => (e.stopPropagation(), e.key === 'Enter' && (e.target as HTMLElement).blur()));
  panel.addEventListener('input', (e) => {
    const f = e.target as HTMLInputElement, row = f.closest<HTMLElement>('.tr');
    if (!row || !('v' in f.dataset)) return;
    tries.set(row.dataset.n!, f.value);
    row.querySelectorAll<HTMLInputElement>('[data-v]').forEach((x) => x !== f && (x.value = f.value));
    refresh(false);
  });
  panel.addEventListener('click', (e) => {
    const rd = (e.target as HTMLElement).closest<HTMLElement>('.rd');
    if (rd && !(e.target as HTMLElement).closest('button')) return pick(rd.dataset.id!);
    const row = (e.target as HTMLElement).closest<HTMLElement>('.ly');
    if (!row || (e.target as HTMLElement).closest('button,input')) return;
    const id = row.dataset.id!, add = e.shiftKey || e.ctrlKey || e.metaKey, now = picked().map((i) => i.b.id);
    if (e.detail > 1) return;
    if (tool !== 'sel') setTool('sel');
    add ? pick(now.includes(id) ? now.find((x) => x !== id) ?? null : id, now.filter((x) => x !== id)) : pick(id);
  });
  panel.addEventListener('dblclick', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.ly'), n = row?.querySelector<HTMLElement>('.ly-n');
    if (!row || !n || (e.target as HTMLElement).closest('button')) return;
    const f = document.createElement('input');
    f.maxLength = 30;
    f.value = n.textContent ?? '';
    n.replaceWith(f);
    f.select();
    f.onblur = () => {
      const b = ws.getBlockById(row.dataset.id!), v = f.value.trim();
      if (b) setLayer(b.id, { n: v === autoName(b) ? '' : v });
      shown.rows = '';
      host.changed?.();
      f.remove();
      refresh(false);
    };
  });
  sortable(panel, '.ly', false, (from, to, after) => {
    const a = ws.getBlockById(from), b = ws.getBlockById(to);
    if (a && b) step(() => moveNextTo(a, b, !after)), pick(from); // the list goes from front to back
  });
  strip.addEventListener('click', (e) => {
    const d = (e.target as HTMLElement).closest<HTMLElement>('.pg');
    if (d && !(e.target as HTMLElement).closest('button')) (cur = Number(d.dataset.id)), pick(null);
  });
  sortable(strip, '.pg', true, (from, to, after) => {
    const a = pageOf(views[Number(from)]), b = pageOf(views[Number(to)]);
    if (!a || !b || a.page !== b.page || chain(a.first) !== chain(b.first)) return void (prop.innerHTML = `<p class="hint">⚠ ${esc(t('Ces deux pages ne sont pas au même endroit du programme : elles ne peuvent pas changer d’ordre.'))}</p>`);
    step(() => (moveStretch(a, b, after), a.page || keepSeen(a.first, part.id)));
    showPageOf(a.first.id);
  });
  $('.lv-main').addEventListener('wheel', (e) => {
    if (!full || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    zoomTo(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  stage.addEventListener('scroll', () => rulers());
  const resized = () => (full ? refresh(false) : place());
  window.addEventListener('resize', resized);
  $('.lv-stage').onkeydown = (e) => {
    if (e.target === field) return;
    const i = item(), all = picked(), free = all.every((x) => isFree(x.b)), far = e.shiftKey ? 8 : 1;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], key = e.ctrlKey || e.metaKey ? e.key.toLowerCase() : '';
    if (e.key === 'Escape') tool !== 'sel' ? setTool('sel') : i ? pick(null) : close();
    else if (full && !key && /^[+=\-0]$/.test(e.key)) zoomTo(e.key === '0' ? 0 : e.key === '-' ? -1 : 1);
    else if (recording && e.key === ' ' && view().film) play();
    else if (i && (e.key === 'Delete' || e.key === 'Backspace')) (recording && tl.dropPicked()) || remove();
    else if (i && e.key === 'Enter') edit();
    else if (i && arrow) move(arrow[0] * (free ? far : g.cw * Math.max(...all.map((x) => sizeOf(x.b)))), arrow[1] * (free ? far : g.ch * Math.max(...all.map((x) => sizeOf(x.b)))));
    else if (key === 'a') pick(view().items.at(-1)?.b.id ?? null, view().items.map((x) => x.b.id));
    else if (key === 'c' && i) copy();
    else if (key === 'x' && i) copy(), remove();
    else if (key === 'v') paste();
    else if (key === 'd' && i) copy(), paste();
    else if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) state.undo(e.key.toLowerCase() === 'y' || e.shiftKey), setTimeout(refresh, 0);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  // the window moves by its title
  const headBar = $('.lv-head');
  headBar.onpointerdown = (e) => {
    if (full || (e.target as HTMLElement).closest('button,select')) return;
    const r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
    headBar.setPointerCapture(e.pointerId);
    headBar.onpointermove = (m) => {
      el.style.left = Math.max(0, Math.min(innerWidth - 80, m.clientX - ox)) + 'px';
      el.style.top = Math.max(0, Math.min(innerHeight - 40, m.clientY - oy)) + 'px';
      el.style.right = 'auto';
    };
    headBar.onpointerup = () => (headBar.onpointermove = null);
  };
  let soon = 0;
  const listen = (e: Blockly.Events.Abstract) => {
    if (e.type === Blockly.Events.SELECTED) {
      const id = (e as Blockly.Events.Selected).newElementId;
      if (id && id !== sel && field.hidden) {
        const k = views.findIndex((v) => v.items.some((i) => i.b.id === id));
        if (k >= 0) (cur = k), pick(id);
      }
      return;
    }
    if (e.isUiEvent) return;
    if (!state.circuit.parts.some((p) => p.id === part.id)) return close();
    soon ||= window.setTimeout(() => ((soon = 0), box === el && refresh()), 30);
  };
  const close = () => {
    ws.removeChangeListener(listen);
    window.removeEventListener('resize', resized);
    tries.clear();
    stop();
    recording = false;
    now.t = 1e9;
    clearTimeout(soon);
    el.remove();
    if (box === el) box = null;
    host.closed?.();
  };
  const REAL = {
    off: ['usb', 'Vrai écran', 'Envoyer le programme : ensuite, ce que tu déplaces ici bouge aussi sur le vrai écran'],
    on: ['check', 'Vrai écran', 'Le vrai écran suit : déplace un élément ou change sa taille, sans renvoyer le programme'],
    old: ['upload', 'Renvoyer', 'Un texte, une couleur ou un élément a changé : renvoie le programme pour le voir sur le vrai écran'],
  };
  let realWas = '';
  const showReal = () => {
    const s = host.real?.state() ?? 'off', b = el.querySelector<HTMLElement>('[data-l=real]');
    if (!b || s === realWas) return;
    realWas = s;
    b.className = 'lv-real ' + s;
    b.title = t(REAL[s][2]);
    b.innerHTML = `${lineIcon(REAL[s][0], 15)} ${esc(t(REAL[s][1]))}`;
  };
  showReal();
  const realTimer = window.setInterval(() => (el.isConnected ? showReal() : clearInterval(realTimer)), 500);
  el.addEventListener('live-close', close);
  ws.addChangeListener(listen);
  choicesNow = host.values();
  views = screenViews(ws, part, t);
  const written = views.findIndex((v) => v.items.length);
  const loopAt = views.findIndex((v) => v.name === t('En boucle') && v.items.length);
  cur = loopAt >= 0 ? loopAt : Math.max(0, written);
  const asked = views.findIndex((v) => v.items.some((i) => i.b.id === host.select));
  setFoot(host.time && full ? 'time' : 'pages');
  if (host.select && asked >= 0) (cur = asked), pick(host.select);
  else refresh();
  $('.lv-stage').focus();
}
