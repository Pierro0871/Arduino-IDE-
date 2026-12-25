/* « Changer d'écran »: the same program on another screen. Works on the saved project (JSON): the ids of the blocks stay. */
import type { CPart } from './circuit';
import { screenGrid, screenKind } from './livescreen';

type Json = any;
export interface Target { id: string; label: string; icon: string; type: 'lcd' | 'oled' | 'tft'; set: Partial<CPart> }
export const TARGETS: Target[] = [
  { id: 'lcd16', label: 'LCD 16×2', icon: '▭', type: 'lcd', set: {} },
  { id: 'lcd20', label: 'LCD 20×4', icon: '▬', type: 'lcd', set: { rows: 4 } },
  { id: 'oled64', label: 'OLED 128×64', icon: '◼', type: 'oled', set: {} },
  { id: 'oled32', label: 'OLED 128×32', icon: '▪', type: 'oled', set: { oledRows: 32 } },
  { id: 'tft', label: 'Écran couleur TFT 240×320', icon: '🎨', type: 'tft', set: {} },
  { id: 'tft18', label: 'Écran couleur 1,8" 128×160', icon: '🎨', type: 'tft', set: { tftChip: 'st7735' } },
  { id: 'tft20', label: 'Écran couleur 2,0" 240×320', icon: '🎨', type: 'tft', set: { tftChip: 'st7789' } },
  { id: 'gm12864', label: 'LCD graphique 128×64', icon: '◻', type: 'oled', set: { oledChip: 'st7567', i2cAddr: 0x3f } },
];
export const targetOf = (p: CPart) => (p.type === 'lcd' ? (p.rows === 4 ? 'lcd20' : 'lcd16') : p.type === 'oled' ? (p.oledChip === 'st7567' ? 'gm12864' : p.oledRows === 32 ? 'oled32' : 'oled64') : p.tftChip === 'st7735' ? 'tft18' : p.tftChip ? 'tft20' : p.type);
/** What happened to a block. off: put to sleep; back: awake again; check: to look at; same: another block, same result. */
export interface SwapNote { kind: 'off' | 'back' | 'check' | 'same'; id: string; text: string }

const OFF = 'changer-ecran'; // mark of the blocks put to sleep here: they wake up on a screen that has what they need
const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const str = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const colour = (c: string) => ({ shadow: { type: 'tft_color', fields: { COLOR: c } } });
const inner = (b: Json, n: string): Json => b.inputs?.[n]?.block ?? b.inputs?.[n]?.shadow;
/** A fixed number, null when it is computed, the default when nothing is plugged. */
const fixed = (b: Json, n: string, def: number): number | null => {
  const x = inner(b, n);
  return !x ? def : x.type === 'math_number' ? Number(x.fields?.NUM) : null;
};
const setNum = (b: Json, n: string, v: number) => ((b.inputs ??= {})[n] = num(v));

const DRAW = /^comp_(oled|tft)_(pixel|line|rect|circle|bar|gauge|graph|pattern)$/;
const STEADY = new Set(['comp_scr_splash', 'comp_scr_transition', 'comp_scr_chart', 'comp_scr_sleep', 'comp_scr_pages', 'comp_scr_menu', 'comp_scr_setting', 'comp_scr_anim']);

/** The big letters of the OLED: their lines and columns are twice as large. */
const twice = (b: Json) => b.type === 'comp_oled_print' && b.fields?.SIZE === '2';

interface Ctx { ys: Set<number> }
/** Changes the screen of a project. Returns the new project; `old` is not touched. */
export function swapScreen(old: Json, id: string, target: Target): { project: Json; notes: SwapNote[] } {
  const project = structuredClone(old), notes: SwapNote[] = [];
  const part: CPart = project.circuit.parts.find((p: CPart) => p.id === id);
  const from = screenKind(part)!, to = target.type, gf = screenGrid(part);
  // the part keeps its id, its name and its place; its wiring is made again when the kind of screen changes
  const lcdIn = part.oledChip === 'st7567' || target.set.oledChip === 'st7567';
  for (const k of ['rows', 'oledRows', 'tftChip', 'tftSwap', 'tftNeg', 'tftShift', 'tftSlow', ...(lcdIn ? ['oledChip', 'i2cAddr', 'officialLib'] : []), ...(from === to ? [] : ['oledChip', 'i2cAddr', 'lcdBus', 'lcdDim', 'lcdContrast', 'want'])]) delete (part as any)[k];
  Object.assign(part, { type: to }, target.set);
  const gt = screenGrid(part);
  // a sleeping block keeps the id of its screen in its data: its own menu may not list that screen any more
  const slept = OFF + ':' + id;
  const mine = (b: Json) => b.fields?.PART === id || b.data === slept;

  // 1. the height of everything that is written, page by page (counted in lines of the old screen)
  const where = new Map<Json, { y: number; ctx: Ctx }>();
  const all: Ctx = { ys: new Set() };
  const yOf = (b: Json): number | null => {
    if (b.inputs?.ROW) return ((fixed(b, 'ROW', 1) ?? NaN) - 1) * (twice(b) ? 2 : 1);
    if (b.inputs?.Y && !(DRAW.test(b.type) && !/_bar$/.test(b.type))) return (fixed(b, 'Y', 0) ?? NaN) / gf.ch;
    return null;
  };
  const walk = (b: Json, ctx: Ctx): Ctx => {
    for (; b; b = b.next?.block) {
      if (mine(b) && /_clear$/.test(b.type)) ctx = { ys: new Set() };
      const asleep = b.disabledReasons?.length && b.data !== slept;
      const y = mine(b) && !asleep && !DRAW_ONLY(b, to) ? yOf(b) : null;
      if (y !== null && !Number.isNaN(y)) where.set(b, { y, ctx }), ctx.ys.add(y), all.ys.add(y);
      for (const [n, i] of Object.entries<Json>(b.inputs ?? {})) {
        const own = /^comp_scr_(page|item)$/.test(b.type) || (b.type === 'comp_scr_transition' && n === 'DO');
        if (i.block) own ? walk(i.block, { ys: new Set() }) : (ctx = walk(i.block, ctx));
      }
    }
    return ctx;
  };
  const tops: Json[] = project.workspace?.blocks?.blocks ?? [];
  for (const b of tops) walk(b, { ys: new Set() });

  // 2. the line on the new screen
  const spread = from === 'lcd' && to !== 'lcd' ? Math.min(2, Math.max(1, Math.floor(gt.rows / gf.rows))) : 1;
  const tall = from === 'tft' && to === 'oled' ? Math.min((gf.ch * 128) / gf.w / gt.ch, gt.rows / Math.max(1, ...[...all.ys].map((y) => y + 1))) : 1;
  const plain = (y: number) => Math.floor(y * spread * tall + 1e-6) + 1;
  const fits = (ys: Set<number>) => {
    const r = [...ys].map(plain);
    return r.every((x) => x <= gt.rows) && new Set(r).size === r.length;
  };
  const rank = (ys: Set<number>, y: number) => [...ys].sort((a, b) => a - b).indexOf(y) + 1;
  const rowOf = (b: Json): number | null => {
    const w = where.get(b);
    if (!w) return null;
    if (fits(all.ys)) return plain(w.y);
    return rank(all.ys.size <= gt.rows ? all.ys : w.ctx.ys, w.y);
  };

  // 3. the blocks
  const note = (kind: SwapNote['kind'], b: Json, text: string) => notes.push({ kind, id: b.id, text });
  const off = (b: Json, text: string) => {
    b.disabledReasons = ['MANUALLY_DISABLED'];
    b.data = slept;
    note('off', b, text);
  };
  const become = (b: Json, type: string, fields: Json, inputs: Json) => {
    b.type = type;
    b.fields = { PART: id, ...fields };
    b.inputs = Object.fromEntries(Object.entries(inputs).filter(([, v]) => v));
    delete b.extraState;
  };
  /** The line and the column of a text. False when it does not fit: the block sleeps. */
  const place = (b: Json, text: Json): { ROW: Json; COL: Json } | null => {
    const r = rowOf(b);
    let row: Json, col: Json;
    if (r !== null) {
      if (r > gt.rows) return off(b, 'pas assez de lignes : mets-le sur une autre page'), null;
      row = num(r);
    } else if (b.inputs?.ROW) (row = b.inputs.ROW), note('check', b, 'la ligne est calculée : vérifie qu’elle existe sur le nouvel écran');
    else (row = num(1)), note('check', b, 'la hauteur est calculée : choisis la ligne');
    const c = b.inputs?.X ? fixed(b, 'X', 0) : fixed(b, 'COL', 1);
    if (c === null) col = b.inputs.X ? num(1) : b.inputs.COL;
    else {
      const len = text?.type === 'text' ? [...String(text.fields?.TEXT ?? '')].length : 1;
      const wide = b.inputs?.X ? Math.floor(((c / gf.w) * gt.w) / gt.cw) + 1 : twice(b) ? (c - 1) * 2 + 1 : c;
      col = num(Math.max(1, Math.min(wide, gt.cols - len + 1)));
    }
    return { ROW: row, COL: col };
  };
  const print = (b: Json, big = false) => {
    const p = place(b, inner(b, 'TEXT'));
    if (!p) return;
    const TEXT = b.inputs?.TEXT;
    if (to === 'lcd') become(b, 'comp_lcd_print', {}, { TEXT, ...p });
    else if (to === 'oled') {
      const r = fixed({ inputs: p }, 'ROW', 1) ?? 0, two = big && r % 2 === 1 && fits(all.ys) && ![...all.ys].some((y) => plain(y) === r + 1);
      become(b, 'comp_oled_print', { SIZE: two ? '2' : '1' }, two ? { TEXT, ROW: num((r + 1) / 2), COL: num(Math.ceil(((fixed({ inputs: p }, 'COL', 1) ?? 1) + 1) / 2)) } : { TEXT, ...p });
    }
    else become(b, 'comp_scr_text', {}, { TEXT, ...p });
  };
  const k = gt.w / gf.w; // drawings keep their shape
  const scaled = (b: Json, n: string, f: number) => {
    const v = fixed(b, n, 0);
    if (v !== null && b.inputs?.[n]) setNum(b, n, Math.round(v * f));
    else if (v === null) note('check', b, 'une position est calculée : adapte-la à la nouvelle taille');
  };
  const change = (b: Json) => {
    const kind = /^comp_(lcd|oled|tft|scr|screen)_(\w+)$/.exec(b.type);
    if (!kind) return;
    const [, fam, name] = kind;
    if (b.data === slept) {
      // asleep since an earlier change: does this screen have it?
      const ok = fam === to || (fam === 'scr' && (to !== 'lcd' || name === 'big'));
      if (!ok) return;
      delete b.disabledReasons;
      delete b.data;
      b.fields.PART = id;
      if (b.inputs?.ROW && (fixed(b, 'ROW', 1) ?? 1) > gt.rows) return off(b, 'pas assez de lignes : mets-le sur une autre page');
      return note('back', b, 'réveillé : cet écran sait le faire');
    }
    if (b.disabledReasons?.length) return;
    // blocks for every screen: only the line can change
    if (fam === 'scr' || fam === 'screen') {
      if (name === 'clear') {
        if (to === 'tft') become(b, 'comp_tft_clear', {}, { COLOR: colour('0x0000') });
        return;
      }
      if (name === 'big' && to !== 'lcd') {
        if (to === 'oled') become(b, 'comp_oled_print', { SIZE: '2' }, { TEXT: b.inputs?.NUM, ROW: num(gt.rows > 4 ? 2 : 1), COL: num(1) });
        else become(b, 'comp_tft_text', {}, { TEXT: b.inputs?.NUM, X: num(10 * gt.k), Y: num(30 * gt.k), SIZE: num(3 * gt.k), COLOR: colour('0xFFFF'), BG: colour('0x0000') });
        return note('same', b, 'gros nombre : écrit en grand');
      }
      if (name === 'bgfx' && to === 'lcd') return off(b, 'un LCD n’a pas de fond animé');
      if (name === 'font' && to === 'lcd') return print(b), note('check', b, 'écrit avec les lettres du LCD');
      if (name === 'font') return scaled(b, 'X', k), scaled(b, 'Y', from === to ? k : from === 'tft' ? Math.min(k, gt.h / gf.h) : k);
      if (STEADY.has(b.type) || !b.inputs?.ROW) return;
      const p = place(b, inner(b, 'TEXT'));
      if (p) (b.inputs.ROW = p.ROW), b.inputs.COL && (b.inputs.COL = p.COL);
      return;
    }
    if (from === to && to === 'tft') {
      // the same drawing on a colour screen of another size
      if (gt.w === gf.w) return;
      for (const n of ['X', 'Y', 'W', 'H', 'X1', 'Y1', 'X2', 'Y2', 'R']) if (b.inputs?.[n]) scaled(b, n, k);
      if (b.inputs?.SIZE) setNum(b, 'SIZE', Math.max(1, Math.round((fixed(b, 'SIZE', 2) ?? 2) * k)));
      return;
    }
    if (from === to) {
      // same family, another size
      if (DRAW.test(b.type)) {
        const low = Math.max(fixed(b, 'Y', 0) ?? 0, fixed(b, 'Y1', 0) ?? 0, fixed(b, 'Y2', 0) ?? 0);
        if (low >= gt.h) off(b, 'plus bas que le bord du nouvel écran');
        else if (low + (fixed(b, 'H', 1) ?? 1) > gt.h) note('check', b, 'dépasse en bas du nouvel écran');
      } else if (b.inputs?.ROW) {
        if (twice(b) && fits(all.ys)) return;
        const p = place(b, inner(b, 'TEXT'));
        if (twice(b)) b.fields.SIZE = '1'; // no room for a line that takes two
        if (p) (b.inputs.ROW = p.ROW), b.inputs.COL && (b.inputs.COL = p.COL);
      } else if (b.type === 'comp_oled_text_xy' && (fixed(b, 'Y', 0) ?? 0) >= gt.h) off(b, 'plus bas que le bord du nouvel écran');
      return;
    }
    switch (fam + '_' + name) {
      case 'lcd_print': case 'oled_print': return print(b, b.fields?.SIZE === '2');
      case 'oled_text_xy':
        if (to === 'lcd') return print(b);
        return become(b, 'comp_tft_text', {}, { ...b.inputs, SIZE: num(gt.k * Number(b.fields?.SIZE ?? 1)), COLOR: colour('0xFFFF'), BG: colour('0x0000') }), scaled(b, 'X', k), scaled(b, 'Y', gt.k);
      case 'tft_text': return print(b, (fixed(b, 'SIZE', 2) ?? 2) > 2 * gf.k - 1);
      case 'lcd_center': case 'lcd_clear_line': {
        const p = place(b, null);
        if (p) become(b, 'comp_scr_align', { ALIGN: name === 'center' ? '1' : '0' }, { TEXT: b.inputs?.TEXT ?? str(''), ROW: p.ROW });
        return;
      }
      case 'lcd_scroll': {
        const p = place(b, null);
        if (p) become(b, 'comp_scr_marquee', {}, { TEXT: b.inputs?.TEXT, ROW: p.ROW, MS: b.inputs?.MS ?? num(300) });
        return;
      }
      case 'lcd_bar': {
        const p = place(b, null), y = p && ((fixed({ inputs: p }, 'ROW', 1) ?? 1) - 1) * gt.ch;
        if (p) become(b, `comp_${to}_bar`, {}, { VALUE: b.inputs?.VALUE, X: num(2), Y: num(y!), W: num(gt.w - 4), H: num(gt.ch - 1), ...(to === 'tft' ? { COLOR: colour('0x07E0') } : {}) });
        return;
      }
      case 'lcd_icon': {
        const p = place(b, null), sign = ({ 255: '█', 126: '>', 127: '<', 223: '°', 165: '.' } as Record<string, string>)[b.fields?.ICON];
        if (!p) return;
        if (!sign) return off(b, 'caractère dessiné pour le LCD : prends le bloc « icône »');
        if (sign === '█') return off(b, 'le pavé plein n’existe que sur le LCD : prends un rectangle');
        become(b, to === 'oled' ? 'comp_oled_print' : 'comp_scr_text', to === 'oled' ? { SIZE: '1' } : {}, { TEXT: str(sign), ...p });
        return;
      }
      case 'lcd_dim': case 'oled_brightness':
        if (to === 'tft') return off(b, 'la lumière de l’écran couleur ne se règle pas');
        return become(b, to === 'oled' ? 'comp_oled_brightness' : 'comp_lcd_dim', {}, { VALUE: b.inputs?.VALUE });
      case 'lcd_backlight':
        if (to === 'tft') return off(b, 'la lumière de l’écran couleur ne se règle pas');
        return become(b, 'comp_oled_brightness', {}, { VALUE: num(b.fields?.ON === 'false' ? 0 : 100) }), note('same', b, 'rétroéclairage : devient la luminosité');
      case 'tft_clear': return become(b, 'comp_screen_clear', {}, {});
    }
    if (DRAW.test(b.type)) {
      if (to === 'lcd') {
        if (name === 'bar') {
          const p = place(b, null);
          if (p) become(b, 'comp_lcd_bar', {}, { VALUE: b.inputs?.VALUE, ROW: p.ROW });
        } else if (name === 'graph' || name === 'gauge') {
          const { VALUE, MIN, MAX } = b.inputs ?? {};
          become(b, 'comp_scr_chart', { STYLE: name === 'gauge' ? '3' : '0' }, { VALUE, MIN, MAX, TITLE: str(''), UNIT: str('') });
          note('check', b, 'devient un graphique qui prend tout l’écran');
        } else off(b, 'un LCD n’écrit que des lettres : pas de dessin');
        return;
      }
      b.type = `comp_${to}_${name}`;
      if (to === 'tft') {
        b.inputs = { ...b.inputs, COLOR: colour('0xFFFF'), ...(name === 'pattern' ? { BG: colour('0x0000') } : {}) };
        if (b.fields?.ON === '0') b.inputs.COLOR = colour('0x0000');
        delete b.fields.ON;
      } else {
        delete b.inputs?.COLOR;
        delete b.inputs?.BG;
        if (name === 'pixel') b.fields.ON = '1';
      }
      const v = Math.min(k, gt.h / Math.max(1, bottom)); // everything stays inside
      for (const n of ['X', 'X1', 'X2', 'W']) if (b.inputs?.[n]) scaled(b, n, k);
      for (const n of ['Y', 'Y1', 'Y2', 'H']) if (b.inputs?.[n]) scaled(b, n, v);
      if (b.inputs?.R) scaled(b, 'R', Math.min(k, v));
      return;
    }
    off(b, ({ lcd_anim: 'animation dessinée pour le LCD', lcd_cursor: 'le curseur n’existe que sur le LCD', oled_draw: 'dessin fait pour l’OLED', oled_anim: 'dessin animé fait pour l’OLED', tft_button: 'bouton tactile : seulement sur l’écran couleur', tft_gradient: 'dégradé : seulement sur l’écran couleur' } as Record<string, string>)[`${fam}_${name}`] ?? 'ce bloc n’existe pas sur le nouvel écran');
  };
  const bottom = low(tops, mine);
  const visit = (b: Json) => {
    for (; b; b = b.next?.block) {
      for (const i of Object.values<Json>(b.inputs ?? {})) i.block && visit(i.block);
      if (mine(b)) change(b);
    }
  };
  tops.forEach(visit);
  if (from !== to) {
    project.circuit.wires = project.circuit.wires.filter((w: Json) => !w.a.startsWith(id + ':') && !w.b.startsWith(id + ':'));
  }
  // one line per block
  const seen = new Set<string>();
  return { project, notes: notes.filter((n) => !seen.has(n.id + n.text) && seen.add(n.id + n.text)) };
}
/** Blocks that only draw and that the new screen cannot show do not take a line. */
const DRAW_ONLY = (b: Json, to: string) => to === 'lcd' && DRAW.test(b.type) && !/_bar$/.test(b.type);
/** The lowest pixel of the drawings. */
function low(tops: Json[], mine: (b: Json) => boolean): number {
  let m = 0;
  const go = (b: Json) => {
    for (; b; b = b.next?.block) {
      if (mine(b)) {
        const y = Math.max(fixed(b, 'Y', 0) ?? 0, fixed(b, 'Y1', 0) ?? 0, fixed(b, 'Y2', 0) ?? 0);
        m = Math.max(m, y + (/circle|gauge/.test(b.type) ? fixed(b, 'R', 0) ?? 0 : fixed(b, 'H', 0) ?? 0));
      }
      for (const i of Object.values<Json>(b.inputs ?? {})) i.block && go(i.block);
    }
  };
  tops.forEach(go);
  return m;
}
