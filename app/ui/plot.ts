/* The curves of the serial monitor. « 12 », « 12,5;30 », « temp:21.5 lum:300 » : each number has its curve. */
export class Curves {
  names: string[] = [];
  rows: (number | undefined)[][] = [];
  hidden = new Set<string>();
  constructor(private cv: HTMLCanvasElement) {}
  clear() { (this.names = []), (this.rows = []); }
  /** A full line of the board. False: no number in it. */
  feed(line: string): boolean {
    const row = readLine(line);
    if (!row.length) return false;
    const r: (number | undefined)[] = [];
    for (const [name, v] of row) {
      let k = this.names.indexOf(name);
      if (k < 0) { if (this.names.length >= 10) continue; k = this.names.push(name) - 1; }
      r[k] = v;
    }
    this.rows.push(r);
    if (this.rows.length > 20000) this.rows.splice(0, 5000);
    return true;
  }
  draw(width: number, colors: string[], text: string, grid: string) {
    const cv = this.cv, k = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * k)) cv.width = Math.round(W * k);
    if (cv.height !== Math.round(H * k)) cv.height = Math.round(H * k);
    const g = cv.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    const rows = this.rows.slice(-width), seen = this.names.map((n) => !this.hidden.has(n));
    let lo = Infinity, hi = -Infinity;
    for (const r of rows) r.forEach((v, i) => { if (v !== undefined && seen[i]) (lo = Math.min(lo, v)), (hi = Math.max(hi, v)); });
    if (lo > hi) return;
    if (lo === hi) (lo -= 1), (hi += 1);
    const step = nice((hi - lo) / 5);
    (lo = Math.floor(lo / step) * step), (hi = Math.ceil(hi / step) * step);
    const L = 56, y = (v: number) => H - 18 - ((v - lo) / (hi - lo)) * (H - 30), x = (i: number) => L + ((i + width - rows.length) / Math.max(1, width - 1)) * (W - L - 10);
    g.font = '11px Segoe UI, sans-serif';
    g.textAlign = 'right';
    for (let v = lo; v <= hi + step / 2; v += step) {
      g.strokeStyle = grid;
      g.lineWidth = 1;
      g.beginPath(), g.moveTo(L, Math.round(y(v)) + 0.5), g.lineTo(W - 10, Math.round(y(v)) + 0.5), g.stroke();
      g.fillStyle = text;
      g.fillText(String(Number(v.toPrecision(6))).replace('.', ','), L - 8, y(v) + 4);
    }
    this.names.forEach((_, i) => {
      if (!seen[i]) return;
      g.strokeStyle = colors[i % colors.length];
      g.lineWidth = 2;
      g.lineJoin = 'round';
      g.beginPath();
      let pen = false;
      rows.forEach((r, n) => { const v = r[i]; if (v === undefined) return; pen ? g.lineTo(x(n), y(v)) : g.moveTo(x(n), y(v)); pen = true; });
      g.stroke();
    });
  }
}
const nice = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
export function readLine(line: string): [string, number][] {
  const l = line.trim(), named = [...l.matchAll(/([\p{L}_][\p{L}\w .°%/-]*?)\s*[:=]\s*(-?\d+(?:\.\d+)?)/gu)];
  if (named.length) return named.map((m) => [m[1].trim(), Number(m[2])]);
  const parts = l.split(/[\s;,]+/).filter(Boolean);
  return parts.length && parts.every((p) => /^-?\d+(\.\d+)?$/.test(p)) ? parts.map((p, i) => ['valeur ' + (i + 1), Number(p)]) : [];
}
