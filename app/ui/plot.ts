/* The curves of the serial monitor. « 12 », « 12,5;30 », « temp:21.5 lum:300 » : each number has its curve. */
export type Row = (number | undefined)[];
/** Measures kept beside the live ones, to compare. */
export interface Kept { title: string; names: string[]; rows: Row[]; times: number[] }
export interface Stat { name: string; i: number; min: number; max: number; mean: number; first: number; last: number }
export interface Look { colors: string[]; text: string; grid: string; back: string; limits: { name: string; value: number }[] }
const MAX = 20000;
export class Curves {
  names: string[] = [];
  rows: Row[] = [];
  /** When each row came, in ms. */
  times: number[] = [];
  hidden = new Set<string>();
  /** How many measures are shown when the curves follow the board. */
  width = 300;
  /** The part looked at; none: the last ones, live. */
  view: { from: number; to: number } | null = null;
  /** The part being measured, in rows. */
  zone: { a: number; b: number } | null = null;
  other: Kept | null = null;
  /** What is looked at comes from a recording, with its dates; the live measures go on beside, unseen. */
  aside: { names: string[]; rows: Row[]; times: number[] } | null = null;
  constructor(private cv: HTMLCanvasElement) {}
  clear() { (this.names = []), (this.rows = []), (this.times = []), (this.view = this.zone = null), (this.aside = null); }
  look(k: Kept) { const live = this.aside ?? { names: this.names, rows: this.rows, times: this.times }; this.load(k), (this.aside = live); }
  back() { const a = this.aside; if (a) this.clear(), (this.names = a.names), (this.rows = a.rows), (this.times = a.times); }
  /** A full line of the board. The names and numbers read: none when there is no number in it. */
  feed(line: string, at = Date.now()): [string, number][] {
    const row = readLine(line);
    if (!row.length) return row;
    const r: Row = [], to = this.aside ?? this;
    for (const [name, v] of row) {
      let k = to.names.indexOf(name);
      if (k < 0) { if (to.names.length >= 10) continue; k = to.names.push(name) - 1; }
      r[k] = v;
    }
    to.rows.push(r), to.times.push(at);
    if (to.rows.length > MAX) {
      const n = 5000;
      to.rows.splice(0, n), to.times.splice(0, n);
      if (this.aside) return row;
      // what is looked at stays the same, or is gone
      if (this.view) { const w = this.view.to - this.view.from; this.view.from = Math.max(0, this.view.from - n), (this.view.to = this.view.from + w); }
      if (this.zone) (this.zone.a -= n), (this.zone.b -= n), Math.min(this.zone.a, this.zone.b) < 0 && (this.zone = null);
    }
    return row;
  }
  /** The rows at the left and right edges. */
  span(): [number, number] {
    if (this.view) return [this.view.from, this.view.to];
    // two recordings: both from their beginning, the new one goes along the other
    if (this.other) { const s = Math.max(0, this.rows.length - this.width); return [s, s + Math.max(8, Math.min(this.width, Math.max(this.other.rows.length, this.rows.length))) - 1]; }
    return [this.rows.length - this.width, this.rows.length - 1];
  }
  private get last() { return Math.max(this.rows.length, this.other?.rows.length ?? 0) - 1; }
  private get inner() { return { L: 56, W: this.cv.clientWidth - 66 }; }
  /** The row under this place of the drawing. */
  rowAt(x: number) { const [a, b] = this.span(), { L, W } = this.inner; return a + ((x - L) / Math.max(1, W)) * (b - a); }
  private clampRow(r: number) { return Math.max(0, Math.min(this.rows.length - 1, Math.round(r))); }
  /** `k` under 1 goes closer; the row `at` does not move. */
  zoom(k: number, at?: number) {
    if (this.last < 2) return;
    const [a, b] = this.span(), c = at ?? (a + b) / 2, w = Math.max(8, Math.min(this.last, (b - a) * k)), f = (c - a) / (b - a);
    this.show(c - w * f, c + w * (1 - f));
  }
  pan(part: number) { const [a, b] = this.span(), d = (b - a) * part; this.show(a + d, b + d); }
  show(from: number, to: number) {
    const last = this.last, w = Math.min(to - from, last);
    from = Math.max(0, Math.min(last - w, from));
    this.view = { from, to: from + w };
  }
  live() { this.view = null; }
  mark(a: number, b: number) { this.zone = { a: this.clampRow(a), b: this.clampRow(b) }; if (this.zone.a === this.zone.b) this.zone = null; }
  /** Between the two marks: the time, and what each curve did. */
  stats(): { ms: number; count: number; of: Stat[] } | null {
    if (!this.zone) return null;
    const a = Math.min(this.zone.a, this.zone.b), b = Math.max(this.zone.a, this.zone.b), rows = this.rows.slice(a, b + 1), of: Stat[] = [];
    this.names.forEach((name, i) => {
      const v = rows.map((r) => r[i]).filter((x): x is number => x !== undefined);
      if (v.length && !this.hidden.has(name)) of.push({ name, i, min: v.reduce((x, y) => Math.min(x, y)), max: v.reduce((x, y) => Math.max(x, y)), mean: v.reduce((x, y) => x + y, 0) / v.length, first: v[0], last: v[v.length - 1] });
    });
    return { ms: this.times[b] - this.times[a], count: rows.length, of };
  }
  load(k: Kept) { this.clear(), (this.names = [...k.names]), (this.rows = k.rows.map((r) => [...r])), (this.times = [...k.times]), this.show(0, this.rows.length - 1); }
  keep(title: string): Kept { return { title, names: [...this.names], rows: this.rows.map((r) => [...r]), times: [...this.times] }; }
  draw(o: Look, hover?: number) {
    const cv = this.cv, k = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * k)) cv.width = Math.round(W * k);
    if (cv.height !== Math.round(H * k)) cv.height = Math.round(H * k);
    const g = cv.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    const [a, b] = this.span(), seen = (n: string) => !this.hidden.has(n), other = this.other, near = (n: number, l: number) => Math.max(0, Math.min(l, n)), A = near(Math.floor(a), this.rows.length), B = near(Math.ceil(b) + 1, this.rows.length);
    let lo = Infinity, hi = -Infinity;
    const count = (v?: number) => { if (v !== undefined) (lo = Math.min(lo, v)), (hi = Math.max(hi, v)); };
    for (let n = A; n < B; n++) this.rows[n].forEach((v, i) => seen(this.names[i]) && count(v));
    const oA = near(Math.floor(a), other?.rows.length ?? 0), oB = near(Math.ceil(b) + 1, other?.rows.length ?? 0);
    if (other) for (let n = oA; n < oB; n++) other.rows[n].forEach((v, i) => seen(other.names[i]) && count(v));
    if (lo > hi) return;
    for (const l of o.limits) if (seen(l.name) && this.names.includes(l.name)) { const h = Math.max(hi - lo, Math.abs(hi) * 0.02, 1); if (l.value > lo - h && l.value < hi + h) count(l.value); }
    if (lo === hi) (lo -= 1), (hi += 1);
    const step = nice((hi - lo) / 5);
    (lo = Math.floor(lo / step) * step), (hi = Math.ceil(hi / step) * step);
    const { L } = this.inner, y = (v: number) => H - 32 - ((v - lo) / (hi - lo)) * (H - 44), x = (i: number) => L + ((i - a) / Math.max(1, b - a)) * (W - L - 10);
    if (this.zone) { const p = x(Math.min(this.zone.a, this.zone.b)), q = x(Math.max(this.zone.a, this.zone.b)); (g.fillStyle = o.grid), (g.globalAlpha = 0.55), g.fillRect(Math.max(L, p), 12, Math.min(W - 10, q) - Math.max(L, p), H - 44), (g.globalAlpha = 1); }
    g.font = '11px Segoe UI, sans-serif';
    g.textAlign = 'right';
    g.lineWidth = 1;
    for (let v = lo; v <= hi + step / 2; v += step) {
      g.strokeStyle = o.grid;
      g.beginPath(), g.moveTo(L, Math.round(y(v)) + 0.5), g.lineTo(W - 10, Math.round(y(v)) + 0.5), g.stroke();
      g.fillStyle = o.text;
      g.fillText(num(v), L - 8, y(v) + 4);
    }
    // the time: 0 is the last measure; from the beginning when two recordings are compared
    g.textAlign = 'center';
const end = this.times[this.times.length - 1], said = (n: number) => { if (this.aside) return this.times[n] === undefined ? '' : when(this.times[n], this.times[Math.min(this.rows.length - 1, Math.round(b))] - this.times[Math.max(0, Math.round(a))]); if (other) { const l = this.times[n] !== undefined ? this.times : other.times; return l[n] === undefined ? '' : l[n] === l[0] ? '0 s' : secs(l[n] - l[0]); } const t = this.times[n]; return t === undefined ? '' : t === end ? '0 s' : '−' + secs(end - t); };
    for (let p = 0; p <= 4; p++) (g.textAlign = p === 4 ? 'right' : p ? 'center' : 'left'), g.fillText(said(Math.round(a + ((b - a) * p) / 4)), p === 4 ? W - 10 : x(Math.round(a + ((b - a) * p) / 4)), H - 8);
    g.save();
    g.beginPath(), g.rect(L, 0, W - L - 8, H), g.clip();
    const curve = (rows: Row[], i: number, s: number, e: number) => {
      // several measures on the same pixel: only the lowest and the highest are drawn
      const dense = (e - s) / Math.max(1, W - L) > 3;
      g.beginPath();
      let pen = false, px = -1, mn = 0, mx = 0;
      const to = (X: number, Y: number) => (pen ? g.lineTo(X, Y) : g.moveTo(X, Y), (pen = true));
      for (let n = s; n < e; n++) {
        const v = rows[n][i];
        // the board said nothing for a while: a hole, not a line
        if (!rows[n].length) { if (dense && px >= 0) to(px, y(mn)), to(px, y(mx)); (pen = false), (px = -1); continue; }
        if (v === undefined) continue;
        if (!dense) { to(x(n), y(v)); continue; }
        const X = Math.round(x(n));
        if (X !== px) { if (px >= 0) to(px, y(mn)), to(px, y(mx)); (px = X), (mn = mx = v); } else (mn = Math.min(mn, v)), (mx = Math.max(mx, v));
      }
      if (dense && px >= 0) to(px, y(mn)), to(px, y(mx));
      g.stroke();
    };
    g.lineJoin = 'round';
    const colour = (n: string, i: number) => { const at = this.names.indexOf(n); return o.colors[(at < 0 ? i : at) % o.colors.length]; };
    if (other) (g.lineWidth = 1.5), (g.globalAlpha = 0.6), g.setLineDash([5, 4]), other.names.forEach((n, i) => { if (seen(n)) (g.strokeStyle = colour(n, i)), curve(other.rows, i, oA, oB); }), g.setLineDash([]), (g.globalAlpha = 1);
    g.lineWidth = 2;
    this.names.forEach((n, i) => { if (seen(n)) (g.strokeStyle = colour(n, i)), curve(this.rows, i, A, B); });
    g.lineWidth = 1;
    for (const l of o.limits) if (seen(l.name) && this.names.includes(l.name)) (g.strokeStyle = colour(l.name, 0)), g.setLineDash([2, 3]), g.beginPath(), g.moveTo(L, y(l.value)), g.lineTo(W, y(l.value)), g.stroke(), g.setLineDash([]);
    const at = hover === undefined ? -1 : this.clampRow(hover);
    if (at >= 0 && at >= a && at <= b) {
      (g.strokeStyle = o.text), g.beginPath(), g.moveTo(x(at), 12), g.lineTo(x(at), H - 32), g.stroke();
      this.names.forEach((n, i) => { const v = this.rows[at][i]; if (seen(n) && v !== undefined) (g.fillStyle = colour(n, i)), g.beginPath(), g.arc(x(at), y(v), 4, 0, 7), g.fill(), (g.strokeStyle = o.back), g.stroke(); });
    }
    g.restore();
  }
}
const nice = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
let point = ',';
let place: string | undefined;
/** A date as short as what is shown allows: the hour, or the day with it. */
export const when = (t: number, span = 0) => new Date(t).toLocaleString(place, span > 36 * 3600e3 ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit', ...(span < 600e3 ? { second: '2-digit' as const } : {}) });
/** The decimal sign of the language of the window. */
export const decimals = (p: string, loc?: string) => void ((point = p), (place = loc));
export const num = (v: number) => String(Number(v.toPrecision(5))).replace('.', point);
export const secs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : ms < 60000 ? `${num(Math.round(ms / 100) / 10)} s` : ms < 3600000 ? `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s` : `${Math.floor(ms / 3600000)} h ${Math.round((ms % 3600000) / 60000)} min`);
export function readLine(line: string): [string, number][] {
  const l = line.trim(), named = [...l.matchAll(/([\p{L}_][\p{L}\w .°%/-]*?)\s*[:=]\s*(-?\d+(?:\.\d+)?)/gu)];
  if (named.length) return named.map((m) => [m[1].trim(), Number(m[2])]);
  const parts = l.split(/[\s;,]+/).filter(Boolean);
  return parts.length && parts.every((p) => /^-?\d+(\.\d+)?$/.test(p)) ? parts.map((p, i) => ['valeur ' + (i + 1), Number(p)]) : [];
}
/* the file of the measures: a spreadsheet opens it, and it comes back here to compare */
const TIME = 'temps (s)';
export function toCsv(k: { names: string[]; rows: Row[]; times: number[] }): string {
  const t0 = k.times[0] ?? 0, cell = (v: unknown) => String(v ?? '').replace('.', ',');
  return '\ufeff' + [[TIME, ...k.names].join(';'), ...k.rows.map((r, n) => [cell(Number(((k.times[n] - t0) / 1000).toFixed(3))), ...k.names.map((_, i) => cell(r[i]))].join(';'))].join('\r\n');
}
/** Null: not a file of measures. */
export function fromCsv(text: string, title: string): Kept | null {
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return null;
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',', cut = (l: string) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1')), head = cut(lines[0]), val = (c?: string) => (c && /^-?\d+([.,]\d+)?(e-?\d+)?$/i.test(c) ? Number(c.replace(',', '.')) : undefined);
  const bare = head.every((c) => val(c) !== undefined), names = bare ? head.map((_, i) => 'valeur ' + (i + 1)) : head, timed = names[0] === TIME, rows: Row[] = [], times: number[] = [];
  for (const l of lines.slice(bare ? 0 : 1, MAX + 1)) { const v = cut(l).map(val); if (v.every((x) => x === undefined)) continue; times.push(timed ? (v[0] ?? 0) * 1000 : rows.length * 1000), rows.push((timed ? v.slice(1) : v).slice(0, 10)); }
  return rows.length ? { title, names: (timed ? names.slice(1) : names).slice(0, 10), rows, times } : null;
}
