/* A click on a number: a slider. On a colour: a colour picker. On a pin: the drawing of the board. The program played beside follows at once. */
import { StateEffect, StateField, Transaction, type Extension } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, showTooltip, ViewPlugin, type ViewUpdate, WidgetType } from '@codemirror/view';
import { callAt, pinNames, pinWanted, theWiring, values } from './smart';

export interface Thing { kind: 'number' | 'colour' | 'pin'; from: number; to: number; text: string; min?: number; max?: number; step?: number; say?: string; rgb?: string; form?: 'rgb888' | 'rgb565' | 'css' | 'triple'; choices?: [string, string][] }
const hex = (n: number) => n.toString(16).padStart(2, '0');
const to565 = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 8) & 0xf800) | ((n >> 5) & 0x7e0) | ((n >> 3) & 0x1f); };
const of565 = (v: number) => '#' + hex(Math.round((((v >> 11) & 31) * 255) / 31)) + hex(Math.round((((v >> 5) & 63) * 255) / 63)) + hex(Math.round(((v & 31) * 255) / 31));
const COLOURED = /colou?r|couleur|fill|draw|teinte|fond|encre|rgb|tft|BLEU|ROUGE|VERT|JAUNE|BLANC|NOIR|ORANGE/i;
/** The colours written between two places. */
export function coloursIn(text: string, from: number, to: number): Thing[] {
  const out: Thing[] = [], part = text.slice(from, to);
  for (const m of part.matchAll(/\b0x([0-9a-f]{6}|[0-9a-f]{4})\b|#[0-9a-f]{6}\b|\b(?:Color|setRGB|rgb|color565|CRGB|setPixelColor)\s*\(([^()]*)\)/gi)) {
    const a = from + m.index!, l = text.lastIndexOf('\n', a - 1) + 1, line = text.slice(l, text.indexOf('\n', a) < 0 ? undefined : text.indexOf('\n', a)), rest = line.slice(0, a - l);
    if (/^\s*\/\//.test(line)) continue;
    if (m[2] !== undefined) {
      const t = /(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(m[2]);
      if (!t || [t[1], t[2], t[3]].some((x) => Number(x) > 255)) continue;
      const at = a + m[0].indexOf('(') + 1 + t.index;
      out.push({ kind: 'colour', form: 'triple', from: at, to: at + t[0].trimEnd().length, text: t[0].trimEnd(), rgb: '#' + [t[1], t[2], t[3]].map((x) => hex(Number(x))).join('') });
    } else if (m[0][0] === '#') { if ((rest.match(/"/g)?.length ?? 0) % 2) out.push({ kind: 'colour', form: 'css', from: a, to: a + 7, text: m[0], rgb: m[0].toLowerCase() }); }
    else if (COLOURED.test(rest) && (m[1].length === 6 || /tft|fill|draw|setText|565|ILI|ST77|uint16_t/i.test(line))) out.push({ kind: 'colour', form: m[1].length === 6 ? 'rgb888' : 'rgb565', from: a, to: a + m[0].length, text: m[0], rgb: m[1].length === 6 ? '#' + m[1].toLowerCase() : of565(parseInt(m[1], 16)) });
  }
  return out;
}
export const colourText = (form: Thing['form'], c: string) => (form === 'css' ? c : form === 'rgb888' ? '0x' + c.slice(1).toUpperCase() : form === 'rgb565' ? '0x' + to565(c).toString(16).toUpperCase().padStart(4, '0') : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(', '));
const nice = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= x)!; };
/** What can be moved at this place. */
export function thingAt(text: string, pos: number): Thing | null {
  const l = text.lastIndexOf('\n', pos - 1) + 1, e = text.indexOf('\n', pos) < 0 ? text.length : text.indexOf('\n', pos), col = coloursIn(text, l, e).find((c) => c.from <= pos && pos <= c.to);
  if (col) return col;
  const line = text.slice(l, e), before = line.slice(0, pos - l);
  if (/^\s*#(?!define)/.test(line) || /\/\//.test(before.replace(/"(?:\\.|[^"\\])*"/g, '')) || (before.replace(/\\"/g, '').match(/"/g)?.length ?? 0) % 2) return null;
  const pinName = /\bA\d+\b/g, call = callAt(text, pos), wanted = call && pinWanted(text, call);
  for (const m of line.matchAll(pinName)) if (l + m.index! <= pos && pos <= l + m.index! + m[0].length && theWiring().pins.some((p) => p.n === m[0])) return { kind: 'pin', from: l + m.index!, to: l + m.index! + m[0].length, text: m[0], say: 'Broche' };
  const m = [...line.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?:[eE][-+]?\d+)?(?![\w.])(?:[fF]\b)?/g)].find((x) => l + x.index! <= pos && pos <= l + x.index! + x[0].length);
  if (!m) return null;
  let from = l + m.index!;
  const to = from + m[0].length, v = Number(m[0]);
  const define = /^\s*#define\s+(\w+)\s+$/.exec(line.slice(0, m.index!)), made = /\b(\w+)\s*(?:\[\s*\])?\s*=\s*-?\s*$/.exec(line.slice(0, m.index!)), name = define?.[1] ?? made?.[1] ?? '', pinsOf = pinNames(text);
  if (/^\s*#define/.test(line) && !define) return null;
  if (theWiring().pins.some((p) => p.n === m[0]) && (wanted || (name && pinsOf.has(name) && (new RegExp(`\\b(?:pinMode|digitalWrite|digitalRead|analogWrite|analogRead|tone|attach|pulseIn)\\s*\\(\\s*${name}\\b`).test(text) || /pin|broche|led|bouton|button|buzz|relai|trig|echo/i.test(name))))) return { kind: 'pin', from, to, text: m[0], say: 'Broche' };
  // the minus sign belongs to the number after « = », « ( », « , »
  if (/(?:^|[=(,<>?:]|return)\s*-$/.test(line.slice(0, m.index!))) from--;
  const value = Number(text.slice(from, to).replace(/f$/i, '')), float = /\./.test(m[0]);
  const t: Thing = { kind: 'number', from, to, text: text.slice(from, to), say: name || (call ? '' : ''), step: float ? 10 ** -Math.min(3, (/\.(\d+)/.exec(m[0])?.[1].length ?? 1)) : 1 };
  const c = call?.name ?? '', a = call?.arg ?? 0;
  const set = (min: number, max: number, say: string, step = t.step!) => ((t.min = Math.min(min, value)), (t.max = Math.max(max, value)), (t.say = say), (t.step = step), t);
  if (call) t.choices = values(text, call).filter(([x]) => /^-?\d+$/.test(x));
  if (/begin/.test(c) && t.choices?.length) return set(0, value, 'Vitesse'), (t.min = t.max = undefined), t;
  if (/^delay$/.test(c) || /^(temps|duree|durée|delai|attente|pause|periode|interval\w*|rythme)$/i.test(name) || /millis\(\)[^;]*[<>]=?\s*$/.test(line.slice(0, m.index!))) return set(0, nice(Math.max(1000, v * 3)), 'Durée, en ms', v >= 200 ? 10 : 1);
  if (c === 'analogWrite' && a === 1 || /^(Color|setRGB|CRGB|setBrightness)$/.test(c)) return set(0, 255, 'Force : 0 à 255');
  if (c === 'tone' && a === 1) return set(31, Math.max(2000, v * 2), 'Note, en hertz');
  if (/^(write|writeAngle)$/.test(c) && /Servo/.test(text) || /angle/i.test(name)) return set(0, 180, 'Angle : 0 à 180°');
  if (/analogRead\([^)]*\)\s*[<>]=?\s*$/.test(line.slice(0, m.index!))) return set(0, theWiring().esp ? 4095 : 1023, 'Seuil');
  if (/^(setCursor|drawPixel|drawLine|drawRect|fillRect|drawCircle|fillCircle|drawBitmap)$/.test(c)) return set(0, /setCursor/.test(c) && /LiquidCrystal/.test(text) ? (a ? 3 : 19) : /ST77|ILI9341|TFT_eSPI/.test(text) ? 320 : a % 2 ? 63 : 127, a % 2 ? 'Vers le bas' : 'Vers la droite');
  const top = float ? Math.max(1, nice(Math.abs(value) * 2 || 1)) : nice(Math.max(10, Math.abs(value) * 2));
  return set(value < 0 ? -top : 0, top, name || 'Valeur');
}
/** Which of the numbers of its line this one is: the simulation knows them like that. */
export function rankOf(text: string, from: number): { line: number; nth: number } {
  const l = text.lastIndexOf('\n', from - 1) + 1;
  return { line: text.slice(0, from).split('\n').length, nth: [...text.slice(l, from).matchAll(/(?<![\w.])\d[\w.]*/g)].length };
}

/* ---------- in the editor ---------- */
export interface Tuner { on(): boolean; moved(v: EditorView, at: { line: number; nth: number } | null, value: string): void; done(v: EditorView): void; board(): Promise<{ svg: string; w: number; h: number; pins: { n: string; x: number; y: number }[] } | null> }
const setThing = StateEffect.define<Thing | null>();
let host: Tuner;
const el = <K extends keyof HTMLElementTagNameMap>(t: K, cls = '', text = '') => { const e = document.createElement(t); e.className = cls; e.textContent = text; return e; };
/** Moves the text without filling the history: one step back undoes the whole move. */
class Mover {
  private was: string; now: string;
  from: number;
  constructor(private v: EditorView, private t: Thing) { this.was = this.now = t.text; this.from = t.from; }
  to(text: string) {
    if (text === this.now) return;
    const { v } = this;
    v.dispatch({ changes: { from: this.from, to: this.from + this.now.length, insert: text }, effects: keep.of(null), annotations: Transaction.addToHistory.of(false), userEvent: 'tune' });
    this.now = this.t.text = text, this.t.to = this.from + text.length; // the box may be made again
    host.moved(v, /^\d+$/.test(text) ? rankOf(v.state.doc.toString(), this.from) : null, text);
  }
  end() {
    const { v, was, now, from } = this;
    if (was === now) return;
    v.dispatch({ changes: { from, to: from + now.length, insert: was }, effects: keep.of(null), annotations: Transaction.addToHistory.of(false), userEvent: 'tune' });
    v.dispatch({ changes: { from, to: from + was.length, insert: now }, effects: keep.of(null), userEvent: 'tune' });
    this.was = now;
    host.done(v);
  }
}
const keep = StateEffect.define<null>();
const field = StateField.define<Thing | null>({
  create: () => null,
  update(t, tr) {
    for (const e of tr.effects) { if (e.is(setThing)) return e.value; if (e.is(keep)) return t; }
    return tr.docChanged || (tr.selection && t && !(tr.state.selection.main.head >= t.from && tr.state.selection.main.head <= t.to)) ? null : t;
  },
  provide: (f) => showTooltip.compute([f], (s) => { const t = s.field(f); return t && { pos: t.from, above: false, create: (v) => { const dom = t.kind === 'pin' ? pinBox(v, t) : t.kind === 'colour' ? colourBox(v, t) : numberBox(v, t); dom.onkeydown = (e) => { if (e.key === 'Escape') e.stopPropagation(), v.dispatch({ effects: setThing.of(null) }), v.focus(); }; return { dom, resize: false }; } }; }),
});
function numberBox(v: EditorView, t: Thing) {
  const d = el('div', 'tune'), m = new Mover(v, t), head = el('div', 'th'), say = el('b', '', t.say || 'Valeur'), out = el('output', '', t.text), suffix = /f$/i.test(t.text) ? 'f' : '', dec = /\.(\d+)/.exec(t.text)?.[1].length ?? 0;
  head.append(say, out), d.append(head);
  const show = (n: number) => { const x = n.toFixed(dec) + suffix; (out.textContent = x), m.to(x); };
  if (t.min !== undefined && t.max !== undefined && t.max > t.min) {
    const r = el('input'), row = el('div', 'tr'), less = el('button', '', '−'), more = el('button', '', '+');
    Object.assign(r, { type: 'range', min: String(t.min), max: String(t.max), step: String(t.step) }), (r.value = String(parseFloat(t.text)));
    r.oninput = () => show(Number(r.value)), (r.onchange = () => m.end());
    r.setAttribute('aria-label', t.say || 'Valeur');
    for (const [b, k] of [[less, -1], [more, 1]] as const) b.onclick = () => ((r.value = String(Number(r.value) + k * t.step!)), show(Number(r.value)), m.end());
    row.append(less, r, more), d.append(row);
  }
  if (t.choices?.length) { const row = el('div', 'tc'); for (const [x, s] of t.choices.slice(0, 9)) { const b = el('button', '', s && s.length < 14 ? `${x} · ${s}` : x); b.title = s; b.onclick = () => ((out.textContent = x), m.to(x), m.end()); row.append(b); } d.append(row); }
  return d;
}
const SWATCHES = ['#ffffff', '#ff0000', '#ff8000', '#ffff00', '#00ff00', '#00ffff', '#0080ff', '#0000ff', '#8000ff', '#ff00ff', '#ff6699', '#000000'];
function colourBox(v: EditorView, t: Thing) {
  const d = el('div', 'tune'), m = new Mover(v, t), head = el('div', 'th'), out = el('output', '', t.text), pick = el('input');
  pick.type = 'color', (pick.value = t.rgb!), pick.setAttribute('aria-label', 'Couleur');
  const go = (c: string) => ((out.textContent = colourText(t.form, c)), m.to(out.textContent));
  pick.oninput = () => go(pick.value), (pick.onchange = () => m.end());
  head.append(el('b', '', 'Couleur'), out);
  const row = el('div', 'tc sw');
  for (const c of SWATCHES) { const b = el('button'); b.style.background = c; b.title = c; b.onclick = () => ((pick.value = c), go(c), m.end()); row.append(b); }
  d.append(head, pick, row);
  return d;
}
function pinBox(v: EditorView, t: Thing) {
  const d = el('div', 'tune pins'), m = new Mover(v, t), head = el('div', 'th'), out = el('output', '', ''), w = theWiring();
  const say = (n: string) => { const p = w.pins.find((x) => x.n === n); return `${n}${p?.use ? ' · ' + p.use : p?.can ? ' · ' + p.can : ' · libre'}`; };
  out.textContent = say(t.text), head.append(el('b', '', w.board || 'Broche'), out);
  const put = (n: string) => { m.to(n), m.end(), (out.textContent = say(n)); d.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('on', (x as HTMLElement).dataset.n === n)); };
  const pic = el('div', 'tp'), call = callAt(v.state.doc.toString(), t.from), kind = call && pinWanted(v.state.doc.toString(), call), bad = (n: string) => { const p = w.pins.find((x) => x.n === n); return !p || (kind === 'pwm' && !p.pwm) || (kind === 'ana' && !p.ana) || (kind === 'out' && !p.out); };
  const dot = (n: string) => { const b = el('button', (w.pins.find((x) => x.n === n)?.use ? 'used' : '') + (n === t.text ? ' on' : '') + (bad(n) ? ' no' : ''), n); b.dataset.n = n; b.title = say(n) + (bad(n) ? ' (ne convient pas ici)' : ''); b.onmouseenter = () => (out.textContent = say(n)); b.onclick = () => put(n); return b; };
  d.append(head, pic);
  pic.onmouseleave = () => (out.textContent = say(m.now));
  const list = () => pic.append(...w.pins.map((p) => dot(p.n)));
  void host.board().then((b) => {
    if (!b || !b.pins.length) return pic.classList.add('flat'), list();
    // large enough for two neighbours not to touch
    const near = Math.min(...b.pins.flatMap((p, i) => b.pins.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y)).filter((d) => d > 4))), k = Math.min(640 / b.w, 430 / b.h, Math.max(1, 17 / near));
    pic.style.width = b.w * k + 'px', (pic.style.height = b.h * k + 'px');
    const img = el('img'); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg), (img.alt = ''), pic.append(img);
    const seen = new Set<string>();
    for (const p of b.pins) { if (seen.has(p.n) || !w.pins.some((x) => x.n === p.n)) continue; seen.add(p.n); const x = dot(p.n); x.style.left = p.x * k + 'px', (x.style.top = p.y * k + 'px'); pic.append(x); }
    v.requestMeasure();
  });
  return d;
}
/** A press anywhere else closes the box. */
const away = ViewPlugin.fromClass(class {
  private off = (e: Event) => { if (this.v.state.field(field) && !(e.target as HTMLElement).closest?.('.tune') && !this.v.contentDOM.contains(e.target as Node)) this.v.dispatch({ effects: setThing.of(null) }); };
  constructor(private v: EditorView) { v.dom.ownerDocument.addEventListener('pointerdown', this.off); }
  destroy() { this.v.dom.ownerDocument.removeEventListener('pointerdown', this.off); }
});
class Swatch extends WidgetType {
  constructor(private c: string) { super(); }
  eq(o: Swatch) { return o.c === this.c; }
  toDOM() { const e = document.createElement('span'); e.className = 'cm-swatch'; e.style.background = this.c; return e; }
  ignoreEvent() { return false; }
}
const swatches = ViewPlugin.fromClass(class {
  deco: DecorationSet;
  constructor(v: EditorView) { this.deco = this.make(v); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.deco = this.make(u.view); }
  make(v: EditorView) { const t = v.state.doc.toString(); return Decoration.set(v.visibleRanges.flatMap((r) => coloursIn(t, v.state.doc.lineAt(r.from).from, r.to)).map((c) => Decoration.widget({ widget: new Swatch(c.rgb!), side: -1 }).range(c.from)), true); }
}, { decorations: (p) => p.deco });
export const tuner = (o: Tuner): Extension => ((host = o), [field, swatches, away, EditorView.domEventHandlers({
  click: (e, v) => {
    if (!o.on() || e.ctrlKey || e.metaKey || e.shiftKey || e.detail > 1 || !v.state.selection.main.empty || (e.target as HTMLElement).closest('.cm-tooltip')) return false;
    const p = v.posAtCoords({ x: e.clientX, y: e.clientY }), t = p === null ? null : thingAt(v.state.doc.toString(), p), a = t && v.coordsAtPos(t.from), b = t && v.coordsAtPos(t.to);
    const on = t && a && b && e.clientX >= a.left - 16 && e.clientX <= b.right + 3 ? t : null;
    if (on || v.state.field(field)) v.dispatch({ effects: setThing.of(on) });
    return false;
  },
  keydown: (e, v) => { if (e.key === 'Escape' && v.state.field(field)) v.dispatch({ effects: setThing.of(null) }); return false; },
})]);
