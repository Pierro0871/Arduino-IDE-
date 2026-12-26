/* « Revenir en arrière »: the last 2 minutes of the simulation, picture by picture. Only what changed is kept: the
 * properties of the Wokwi parts, the attributes of our drawings, the rows of the screens, the variables. */
type Val = string | number | boolean | null | undefined | ArrayLike<number>;
interface Frame { at: number; d: Map<string, Val>; size: number }
const SPAN = 120, MAX_BYTES = 40e6, BAND = 8;
const same = (a: Val, b: Val): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
const sizeOf = (v: Val) => (typeof v === 'string' ? v.length * 2 : v && typeof v === 'object' ? ((v as any).byteLength ?? v.length * 8) : 8) + 40;
export const litProps = (el: Element): string[] | null => {
  const m = (el.constructor as any).elementProperties;
  return m instanceof Map ? ([...m.keys()].filter((k) => typeof k === 'string') as string[]) : null;
};
const attrs = (el: Element) => Array.from(el.attributes, (a) => a.name + '\u0001' + a.value).join('\u0002');
const setAttrs = (el: Element, s: string) => {
  const want = new Map(s ? s.split('\u0002').map((x) => x.split('\u0001') as [string, string]) : []);
  for (const a of Array.from(el.attributes)) if (!want.has(a.name)) el.removeAttribute(a.name);
  for (const [k, v] of want) if (el.getAttribute(k) !== v) el.setAttribute(k, v);
};

export class Rewind {
  private base = new Map<string, Val>();
  private last = new Map<string, Val>();
  private shown: Map<string, Val> | null = null;
  private frames: Frame[] = [];
  private bytes = 0;
  /** `parts`: the drawings; `texts`: other values, by name (the variables…). */
  constructor(private parts: () => [string, HTMLElement][], private texts: () => [string, string][]) {}
  get length() { return this.frames.length; }
  get on() { return !!this.shown; }
  time(i: number) { return this.frames[i]?.at ?? 0; }
  /** The last picture at this moment, or the first one. */
  indexAt(at: number) { let a = 0, b = this.frames.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.frames[m].at <= at) a = m; else b = m - 1; } return Math.max(0, a); }
  /** From now on the pictures are drawn on other elements (a copy of the circuit). */
  on_(parts: () => [string, HTMLElement][]) { this.parts = parts; }
  /** What changed, picture by picture; the first one has everything. */
  each(f: (at: number, d: Map<string, Val>) => void) { this.frames.forEach((x, i) => f(x.at, i ? x.d : new Map([...this.base, ...x.d]))); }

  /** One look at everything: `see` gets each key and its value. */
  private look(see: (key: string, v: Val, put: (v: Val) => void) => void) {
    const visit = (el: Element, key: string) => {
      const props = litProps(el);
      if (el instanceof HTMLCanvasElement) return this.lookCanvas(el, key, see);
      see(key + '@', attrs(el), (v) => setAttrs(el, v as string));
      if (props) {
        for (const p of props) {
          const v = (el as any)[p];
          if (v === null || typeof v !== 'object') { if (typeof v !== 'function') see(key + '.' + p, v, (x) => ((el as any)[p] = x)); }
          else if (Array.isArray(v) ? v.every((x) => typeof x === 'number') : ArrayBuffer.isView(v)) see(key + '.' + p, (v as any).slice(), (x) => ((el as any)[p] = (x as any).slice()));
        }
        el.shadowRoot?.querySelectorAll('canvas').forEach((c, i) => this.lookCanvas(c, `${key}~${i}`, see));
        return;
      }
      const kids = [...Array.from(el.shadowRoot?.children ?? []), ...Array.from(el.children)];
      if (!kids.length) return el.tagName === 'STYLE' ? undefined : see(key + '#', el.textContent, (v) => (el.textContent = v as string));
      kids.forEach((k, i) => visit(k, key + '/' + i));
    };
    for (const [id, el] of this.parts()) visit(el, id);
    for (const [name, v] of this.texts()) see('=' + name, v, () => {});
  }
  private lookCanvas(c: HTMLCanvasElement, key: string, see: (key: string, v: Val, put: (v: Val) => void) => void) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx || !c.width || !c.height) return;
    const px = new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer);
    for (let y = 0; y < c.height; y += BAND) {
      const h = Math.min(BAND, c.height - y);
      see(`${key}:${y}`, px.subarray(y * c.width, (y + h) * c.width), (v) => ctx.putImageData(new ImageData(new Uint8ClampedArray((v as Uint32Array).slice().buffer), c.width, h), 0, y));
    }
  }

  /** Keeps what changed since the last time; `at`: seconds of the program. */
  record(at: number) {
    const d = new Map<string, Val>();
    let size = 60;
    this.look((key, v) => {
      if (this.last.has(key) && same(this.last.get(key), v)) return;
      const keep = v instanceof Uint32Array ? v.slice() : v;
      d.set(key, keep);
      this.last.set(key, keep);
      size += sizeOf(keep) + key.length * 2;
    });
    this.frames.push({ at, d, size });
    this.bytes += size;
    while (this.frames.length > 1 && (at - this.frames[0].at > SPAN || (this.bytes > MAX_BYTES && this.frames.length > 20))) {
      const old = this.frames.shift()!;
      this.bytes -= old.size;
      for (const [k, v] of old.d) this.base.set(k, v);
    }
  }
  private stateAt(i: number) {
    const s = new Map(this.base);
    for (let k = 0; k <= i && k < this.frames.length; k++) for (const [key, v] of this.frames[k].d) s.set(key, v);
    return s;
  }
  /** Shows a picture of the past. */
  show(i: number) {
    const s = this.stateAt(i), todo: (() => void)[] = [];
    this.look((key, v, put) => {
      if (s.has(key) && !same(s.get(key), v)) todo.push(() => put(s.get(key)));
    });
    for (const f of todo) f();
    this.shown = s;
  }
  /** One of the `texts`, at any picture. */
  valueAt(name: string, i: number) {
    for (let k = Math.min(i, this.frames.length - 1); k >= 0; k--) if (this.frames[k].d.has('=' + name)) return String(this.frames[k].d.get('=' + name));
    return String(this.base.get('=' + name) ?? '');
  }
  value(name: string) { return String(this.shown?.get('=' + name) ?? ''); }
  /** Everything as it was before looking back. */
  back() {
    if (!this.shown) return;
    this.show(this.frames.length - 1);
    this.shown = null;
  }
}
