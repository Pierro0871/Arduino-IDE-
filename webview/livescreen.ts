/* « Écrire sur l'écran »: the big picture of a screen, drawn from the blocks. Every change made on it goes straight
 * into the blocks, and every change of the blocks is drawn again: there is no other copy of the page. */
import { icon as lineIcon } from './icons';
import * as Blockly from 'blockly/core';
import { state } from './state';
import type { CPart } from './circuit';
import { glyphBits } from './lcdpix';
import { ECR_ICONES } from './generator';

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
  select?: string; // a block to show first
  conds?: () => ValueChoice[]; // « bouton appuyé »…
}
interface Item { b: B; x: number; y: number; w: number; h: number; draw: (g: Pen) => void; over: number }
interface View { name: string; items: Item[]; other: B[]; blocks: B[]; after: B | null; into: Blockly.Connection | null; back?: View }
interface Pen { px: (x: number, y: number, w?: number, h?: number, c?: string) => void; text: (s: string, x: number, y: number, size: number, c?: string) => void; wipe: (x: number, y: number, w: number, h: number) => void }

export const screenKind = (p: CPart): Kind | null => (p.type === 'lcd' || p.type === 'oled' || p.type === 'tft' ? p.type : null);
/** Size in letters and in pixels; an LCD letter takes 6 × 9 pixels with its gap. */
export function screenGrid(p: CPart) {
  const k = screenKind(p)!;
  if (k === 'lcd') return { cols: p.rows === 4 ? 20 : 16, rows: p.rows === 4 ? 4 : 2, cw: 6, ch: 9, w: (p.rows === 4 ? 20 : 16) * 6, h: (p.rows === 4 ? 4 : 2) * 9 };
  if (k === 'oled') return { cols: 21, rows: (p.oledRows ?? 64) / 8, cw: 6, ch: 8, w: 128, h: p.oledRows ?? 64 };
  return { cols: 20, rows: 20, cw: 12, ch: 16, w: 240, h: 320 };
}

/* ---------- Values of the blocks ---------- */
const input = (b: B, n: string) => b.getInputTargetBlock(n);
const constant = (b: B, n: string): number | null => {
  const x = input(b, n);
  return x?.type === 'math_number' ? Number(x.getFieldValue('NUM')) : null;
};
const at = (b: B, n: string, def: number) => constant(b, n) ?? def;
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
  const base = g.cw === 12 ? 2 : 1;
  return { x, y, w: Math.max(1, n) * cw, h: ch, over: Math.max(0, col - 1 + n - cols), draw: (p) => (p.wipe(x, y, n * cw, ch), p.text([...s].slice(0, cols + 1).join(''), x, y, size * base)) };
};
const aligned = (b: B, g: ReturnType<typeof screenGrid>, s: string, mode: number, row: number) => {
  const n = Math.min(len(s), g.cols);
  const it = line(b, g, s, 1 + (mode === 0 ? 0 : mode === 1 ? Math.floor((g.cols - n) / 2) : g.cols - n), row);
  return { ...it, over: Math.max(0, len(s) - g.cols), draw: (p: Pen) => (p.wipe(0, it.y, g.w, g.ch), it.draw(p)) }; // these blocks write the whole line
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
  return { x, y, w: Math.max(1, len(s)) * 6 * size, h: 8 * size, over: Math.max(0, Math.ceil((x + len(s) * 6 * size - g.w - size) / (6 * size))), draw: (p) => p.text(s, x, y, size, hexColor(b, 'COLOR', '')) };
};
const icon = (b: B, g: ReturnType<typeof screenGrid>, bits: number[]): Omit<Item, 'b'> => {
  const x = (at(b, 'COL', 1) - 1) * g.cw, y = (at(b, 'ROW', 1) - 1) * g.ch, k = g.cw === 12 ? 2 : 1;
  return { x, y, w: 5 * k, h: 8 * k, over: 0, draw: (p) => bits.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) p.px(x + i * k, y + j * k, k, k); }) };
};
const SHAPES: Record<string, Shape> = {
  comp_lcd_print: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1)),
  comp_scr_text: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1)),
  comp_oled_print: (b, g) => line(b, g, txt(b), at(b, 'COL', 1), at(b, 'ROW', 1), Number(b.getFieldValue('SIZE')) || 1),
  comp_lcd_center: (b, g) => aligned(b, g, txt(b), 1, at(b, 'ROW', 1)),
  comp_scr_align: (b, g) => aligned(b, g, txt(b), Number(b.getFieldValue('ALIGN')) || 0, at(b, 'ROW', 1)),
  comp_scr_blink: (b, g) => aligned(b, g, txt(b), Number(b.getFieldValue('ALIGN')) || 0, at(b, 'ROW', 1)),
  comp_scr_marquee: (b, g) => ({ ...aligned(b, g, txt(b), 0, at(b, 'ROW', 1)), over: 0 }),
  comp_scr_log: (b, g) => ({ ...aligned(b, g, txt(b), 0, at(b, 'ROW', 1)), over: 0 }),
  comp_scr_read: (b, g) => {
    const from = at(b, 'FROM', 1), n = Math.max(1, Math.min(g.rows, at(b, 'TO', g.rows)) - from + 1), y = (from - 1) * g.ch, k = g.cw === 12 ? 2 : 1;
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
    const c = g.cw === 12 ? 240 : Math.min(64, g.h), z = Math.max(1, Math.floor((c - 2) / 21)), o = Math.floor((c - 21 * z) / 2), white = g.cw === 12 ? '#fff' : '';
    return { x: 0, y: 0, w: c, h: c, over: 0, draw: (p) => { // the shape of a QR code, not the true one: the board makes it
      p.px(0, 0, c, c, white);
      for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
        const eye = [[0, 0], [14, 0], [0, 14]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
        const d = eye ? Math.max(Math.abs(x - eye[0] - 3), Math.abs(y - eye[1] - 3)) : 0;
        if (eye ? d !== 2 : (x * 7 + y * 13 + x * y) % 5 < 2) p.px(o + x * z, o + y * z, z, z, 'off');
      }
      if (g.cw !== 12) p.text(txt(b, 'TITLE').slice(0, Math.floor((124 - c) / 6)), c + 4, 8, 1);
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
  comp_oled_draw: (b) => {
    const d = state.drawings.find((z) => z.id === b.getFieldValue('DRAWING'));
    if (!d) return null;
    const raw = Uint8Array.from(atob(d.frames[Math.max(0, Math.min(d.frames.length, at(b, 'FRAME', 1)) - 1)] ?? ''), (c) => c.charCodeAt(0));
    return { x: 0, y: 0, w: 128, h: d.h ?? 64, over: 0, draw: (p) => { for (let y = 0; y < (d.h ?? 64); y++) for (let x = 0; x < 128; x++) if ((raw[(y >> 3) * 128 + x] >> (y & 7)) & 1) p.px(x, y); } };
  },
};
const TEXTS: Record<string, string> = { comp_scr_value: 'LABEL' };
const textInput = (b: B) => TEXTS[b.type] ?? (b.getInput('TEXT') ? 'TEXT' : null);

/* ---------- The pages of a program ---------- */
export function screenViews(ws: Blockly.Workspace, part: CPart, t: (s: string) => string): View[] {
  const g = screenGrid(part);
  const out: View[] = [];
  const open = (name: string, into: Blockly.Connection | null): View => (out.push({ name, items: [], other: [], blocks: [], after: null, into }), out.at(-1)!);
  const walk = (first: B | null, v: View): View => {
    let n = 1;
    for (let b = first; b; b = b.getNextBlock()) {
      if (!b.isEnabled()) continue;
      const mine = b.getFieldValue('PART') === part.id;
      if ((b.type === 'comp_screen_clear' || b.type === 'comp_tft_clear') && mine) {
        if (v.items.length || v.other.length) v = open(`${v.name.replace(/ · \d+$/, '')} · ${++n}`, null);
        v.after = b;
        v.blocks.push(b);
        continue;
      }
      const shape = mine && SHAPES[b.type]?.(b, g);
      if (shape) {
        v.items.push({ b, ...shape });
        v.blocks.push(b);
        if (b.getSurroundParent() === (v.after ?? first)!.getSurroundParent() || !v.after) v.after = b;
        continue;
      }
      if (b.type === 'comp_scr_pages' && mine) {
        let k = 1;
        for (let p = input(b, 'PAGES'); p; p = p.getNextBlock()) walk(input(p, 'DO'), open(`${t('Page')} ${k++}`, p.getInput('DO')!.connection));
        continue;
      }
      if (mine && !/^comp_scr_(sleep|show)$/.test(b.type) && b.type.startsWith('comp_') && b.previousConnection) v.other.push(b);
      for (const i of b.inputList) if (i.type === Blockly.inputs.inputTypes.STATEMENT) v = walk(i.connection!.targetBlock(), v);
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
    const v = open(b.toString().replace(/\?/g, '').slice(0, 34), st.connection);
    walk(st.connection!.targetBlock(), v);
    if (!v.blocks.length) out.splice(out.indexOf(v), 1);
  }
  return out;
}

const INK: Record<Kind, { bg: string; on: string; cell?: string }> = { lcd: { bg: '#6fa410', on: '#12220a', cell: 'rgba(0,0,0,.05)' }, oled: { bg: '#05080f', on: '#d6ecff' }, tft: { bg: '#000', on: '#fff' } };
/** Draws a page as the screen shows it. */
export function paintView(cv: HTMLCanvasElement, part: CPart, v: View, k: number) {
  const g = screenGrid(part), ink = INK[screenKind(part)!];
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
  const dot = ink.cell && k > 2 ? 1 : 0; // the little gap between the dots of an LCD
  const pen: Pen = {
    wipe,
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
  for (const i of v.items) i.draw(pen);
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
  const K = kind === 'tft' ? 1 : kind === 'oled' ? 4 : g.cols === 20 ? 4 : 5;
  el.innerHTML = `<div class="lv-head"><b>${esc(t('Écrire sur'))} ${esc(host.label)}</b><select data-l="view" title="${esc(t('Quelle page du programme'))}"></select><button data-l="undo" title="${esc(t('Annuler'))} (Ctrl+Z)">${lineIcon('undo')}</button><button data-l="redo" title="${esc(t('Refaire'))} (Ctrl+Y)">${lineIcon('redo')}</button><button data-l="close" class="win-x" title="${esc(t('Fermer'))}" aria-label="${esc(t('Fermer'))}">${lineIcon('close')}</button></div>
    <div class="lv-tools"><button data-add="text">T ${esc(t('Texte'))}</button><button data-add="value"># ${esc(t('Valeur'))}</button><button data-add="icon">☺ ${esc(t('Icône'))}</button><button data-add="bar">▬ ${esc(t('Barre'))}</button>${kind === 'lcd' ? '' : `<button data-add="rect">▭ ${esc(t('Rectangle'))}</button>`}<button data-add="clear" title="${esc(t('Commencer une nouvelle page : efface l’écran avant d’écrire'))}">⎚ ${esc(t('Nouvelle page'))}</button>
      ${host.tools.map(([l], i) => `<button data-tool="${i}">${esc(l)}</button>`).join('')}</div>
    <div class="lv-stage" tabindex="0"><div class="lv-wrap"><canvas></canvas><div class="lv-sel" hidden></div><input class="lv-in" hidden spellcheck="false"></div></div>
    <div class="lv-prop"></div>`;
  document.body.appendChild(el);
  const $ = <E extends HTMLElement>(s: string) => el.querySelector<E>(s)!;
  const cv = $<HTMLCanvasElement>('canvas'), selBox = $('.lv-sel'), field = $<HTMLInputElement>('.lv-in'), prop = $('.lv-prop');
  let views: View[] = [], cur = 0, sel: string | null = null, moving: { dx: number; dy: number } | null = null, group = '';
  const view = () => views[cur];
  const item = () => view()?.items.find((i) => i.b.id === sel) ?? null;
  const scale = () => cv.getBoundingClientRect().width / g.w || K;
  const step = (f: () => void, id?: string) => {
    const old = Blockly.Events.getGroup();
    Blockly.Events.setGroup(id || old || true); // a step inside a step: undone together
    try { f(); } finally { Blockly.Events.setGroup(old); }
    refresh();
  };
  const place = () => {
    const i = item();
    selBox.hidden = !i;
    if (!i) return;
    const k = scale();
    selBox.style.cssText = `left:${i.x * k - 2}px;top:${i.y * k - 2}px;width:${Math.min(i.w, g.w - i.x + 1) * k + 3}px;height:${i.h * k + 3}px;${moving ? `transform:translate(${moving.dx * k}px,${moving.dy * k}px)` : ''}`;
    selBox.classList.toggle('over', i.over > 0);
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
  const setShow = (what: string, value: string) => {
    const b = item()!.b, s = showOf(b);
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
        if (inSetup && loop) prev = loop; // the condition must be looked at all the time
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
  const props = () => {
    const i = item();
    if (!i) {
      const o = view()?.other ?? [];
      prop.innerHTML = `<p class="hint">${esc(t('Double-clic sur l’écran : écrire à cet endroit. Glisse un élément pour le déplacer, Suppr pour l’enlever.'))}</p>${o.length ? `<p class="hint">${esc(t('Cette page a aussi'))} : ${o.map((b) => `<button data-go="${b.id}">${esc(b.toString().slice(0, 40))}</button>`).join(' ')}</p>` : ''}`;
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
      ${drop('SIZE', t('Taille'))}${drop('ALIGN', t('Place'))}${drop('ICON', t('Icône'))}${drop('MODE', t('Dessin'))}${drop('STYLE', t('Style'))}<button data-l="go">${esc(t('Voir le bloc'))}</button><button data-l="del" class="danger">${esc(t('Supprimer'))}</button></div>${b.type === 'comp_scr_marquee' ? `<div class="lv-row"><label>${esc(t('Vitesse'))} <select data-ms>${[[500, 'lente'], [300, 'normale'], [150, 'rapide']].map(([v, l]) => `<option value="${v}"${constant(b, 'MS') === v ? ' selected' : ''}>${esc(t(String(l)))}</option>`).join('')}</select></label></div>` : ''}${showProps(b)}`;
  };
  const refresh = (withProps = true) => {
    choicesNow = host.values();
    views = screenViews(ws, part, t);
    cur = Math.min(cur, Math.max(0, views.length - 1));
    const s = $<HTMLSelectElement>('[data-l=view]');
    s.innerHTML = views.map((v, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(v.name)}${v.items.length ? '' : ' (' + esc(t('vide')) + ')'}</option>`).join('');
    if (!views.length) return close();
    paintView(cv, part, view(), K);
    place();
    if (withProps && !prop.contains(document.activeElement)) props();
  };
  const pick = (id: string | null) => {
    sel = id;
    refresh(false);
    props();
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
  const hit = (p: { x: number; y: number }) => [...view().items].reverse().find((i) => p.x >= i.x - 1 && p.x <= i.x + i.w + 1 && p.y >= i.y - 1 && p.y <= i.y + i.h + 1);
  const wrap = $('.lv-wrap');
  wrap.onpointerdown = (e) => {
    if (e.target === field || e.button) return;
    endEdit();
    const p = point(e), h = hit(p);
    pick(h?.b.id ?? null);
    if (!h) return;
    wrap.setPointerCapture(e.pointerId);
    const free = !!h.b.getInput('X') || !!h.b.getInput('X1');
    wrap.onpointermove = (m) => {
      const q = point(m);
      let dx = q.x - p.x, dy = q.y - p.y;
      const cw = g.cw * sizeOf(h.b), ch = g.ch * sizeOf(h.b);
      if (!free) (dx = Math.round(dx / cw) * cw), (dy = Math.round(dy / ch) * ch);
      else (dx = Math.round(dx)), (dy = Math.round(dy));
      moving = dx || dy ? { dx, dy } : null;
      place();
    };
    wrap.onpointerup = wrap.onpointercancel = () => {
      wrap.onpointermove = wrap.onpointerup = wrap.onpointercancel = null;
      const m = moving;
      moving = null;
      if (m) move(m.dx, m.dy);
    };
  };
  const nudge = (b: B, n: string, d: number, min: number, max: number) => {
    const v = constant(b, n);
    if (v !== null && d) input(b, n)!.setFieldValue(Math.max(min, Math.min(max, v + d)), 'NUM');
  };
  const move = (dx: number, dy: number) => {
    const i = item();
    if (!i) return;
    const b = i.b;
    step(() => {
      if (b.getInput('X')) nudge(b, 'X', dx, 0, g.w - 1), nudge(b, 'Y', dy, 0, g.h - 1);
      else if (b.getInput('X1')) for (const n of ['1', '2']) nudge(b, 'X' + n, dx, 0, g.w - 1), nudge(b, 'Y' + n, dy, 0, g.h - 1);
      else {
        const z = sizeOf(b);
        nudge(b, 'ROW', Math.round(dy / (g.ch * z)), 1, Math.floor(g.rows / z));
        if (b.getInput('COL')) nudge(b, 'COL', Math.round(dx / (g.cw * z)), 1, Math.floor(g.cols / z));
        else if (b.getField('ALIGN') && Math.abs(dx) > g.w / 8) b.setFieldValue(String(Math.max(0, Math.min(2, Number(b.getFieldValue('ALIGN')) + Math.sign(dx)))), 'ALIGN');
      }
    });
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
    const i = item();
    if (i) step(() => i.b.dispose(true)), pick(null);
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
    if (d.l === 'go') return go(sel!);
    if (/^(cut|small|roll|line|page)$/.test(d.l ?? '')) return void tooLong(d.l!);
    if (d.go) return go(d.go);
    if (d.tool) return void (close(), host.tools[Number(d.tool)][1]());
    const r = d.add ? freeRow() : 1, v0 = host.values()[0]?.json ?? N(42);
    if (d.add === 'text') put(textJson(sh(T(t('Bonjour'))), 1, r)), edit();
    else if (d.add === 'value') put({ type: 'comp_scr_value', fields: { PART: part.id }, inputs: { LABEL: sh(T(host.values()[0] ? shortOf(host.values()[0]) : t('Valeur'))), VALUE: { shadow: N(0), ...(v0 ? { block: v0 } : {}) }, UNIT: sh(T(host.values()[0]?.unit ?? '')), ROW: sh(N(r)) } }, true);
    else if (d.add === 'icon') put({ type: 'comp_scr_icon', fields: { PART: part.id, ICON: '5' }, inputs: { ROW: sh(N(r)), COL: sh(N(1)) } });
    else if (d.add === 'rect') put({ type: `comp_${kind}_rect`, fields: { PART: part.id, MODE: '0' }, inputs: { X: sh(N(10)), Y: sh(N(10)), W: sh(N(50)), H: sh(N(24)), ...(kind === 'tft' ? { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0xFFFF' } }) } : {}) } });
    else if (d.add === 'bar') {
      const V = { shadow: N(50), ...(host.values().length ? { block: v0 } : {}) };
      put(kind === 'lcd' ? { type: 'comp_lcd_bar', fields: { PART: part.id }, inputs: { VALUE: V, ROW: sh(N(r)) } }
        : { type: `comp_${kind}_bar`, fields: { PART: part.id }, inputs: { VALUE: V, X: sh(N(4)), Y: sh(N((r - 1) * g.ch)), W: sh(N(g.w - 8)), H: sh(N(kind === 'tft' ? 16 : 8)), ...(kind === 'tft' ? { COLOR: sh({ type: 'tft_color', fields: { COLOR: '0x07E0' } }) } : {}) } }, true);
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
    const f = e.target as HTMLInputElement, i = item(), d = f.dataset;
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
      const now = sizeOf(i.b);
      // the text stays where it is when its letters change size
      if (z !== now) for (const [n, max] of [['ROW', g.rows], ['COL', g.cols]] as const) {
        const v = constant(i.b, n);
        if (v !== null) input(i.b, n)!.setFieldValue(Math.max(1, Math.min(Math.floor(max / now), Math.floor(((v - 1) * z) / now) + 1)), 'NUM');
      }
    });
    else if (d.n && f.value !== '') step(() => plug(i.b, d.n!, N(Math.max(Number(f.min), Math.min(Number(f.max), Number(f.value))))));
    else return;
    f.blur();
    props();
  });
  $('.lv-stage').onkeydown = (e) => {
    if (e.target === field) return;
    const i = item(), one = i?.b.getInput('X') || i?.b.getInput('X1');
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') i ? pick(null) : close();
    else if (i && (e.key === 'Delete' || e.key === 'Backspace')) remove();
    else if (i && e.key === 'Enter') edit();
    else if (i && arrow) move(arrow[0] * (one ? 1 : g.cw * sizeOf(i.b)), arrow[1] * (one ? 1 : g.ch * sizeOf(i.b)));
    else if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) state.undo(e.key.toLowerCase() === 'y' || e.shiftKey), setTimeout(refresh, 0);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  // the window moves by its title
  const headBar = $('.lv-head');
  headBar.onpointerdown = (e) => {
    if ((e.target as HTMLElement).closest('button,select')) return;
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
    clearTimeout(soon);
    el.remove();
    if (box === el) box = null;
    host.closed?.();
  };
  el.addEventListener('live-close', close);
  ws.addChangeListener(listen);
  choicesNow = host.values();
  views = screenViews(ws, part, t);
  const full = views.findIndex((v) => v.items.length);
  const loopAt = views.findIndex((v) => v.name === t('En boucle') && v.items.length);
  cur = loopAt >= 0 ? loopAt : Math.max(0, full);
  const asked = views.findIndex((v) => v.items.some((i) => i.b.id === host.select));
  if (host.select && asked >= 0) (cur = asked), pick(host.select);
  else refresh();
  $('.lv-stage').focus();
}
