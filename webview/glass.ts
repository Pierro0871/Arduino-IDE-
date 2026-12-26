/* « Effet verre » : what the style sheet (glass.css) cannot do alone.
   - the light that bends at the edge of a pane: an SVG filter whose map has the exact size of the pane;
   - the drop that slides under the current step. */
const NS = 'http://www.w3.org/2000/svg';
const PANES = '#tool-col, #dock > .pk, .mb-drop, .tb-menu';
const EDGE = 16; // px bent along the edge

/** Map of a w × h pane with corners r: red moves in x, green in y, 128 = stays there. */
export function lensMap(w: number, h: number, r: number): Uint8ClampedArray {
  const px = new Uint8ClampedArray(w * h * 4);
  r = Math.min(r, w / 2, h / 2);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const cx = x + 0.5 - w / 2, cy = y + 0.5 - h / 2;
      const qx = Math.abs(cx) - (w / 2 - r), qy = Math.abs(cy) - (h / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), out = Math.hypot(ox, oy);
      const deep = r - out - Math.min(Math.max(qx, qy), 0); // distance to the edge
      const k = deep < 0 || deep >= EDGE ? 0 : (1 - deep / EDGE) ** 2;
      const nx = out ? ox / out : qx > qy ? 1 : 0, ny = out ? oy / out : qx > qy ? 0 : 1;
      px[i] = 128 - Math.sign(cx) * nx * k * 127;
      px[i + 1] = 128 - Math.sign(cy) * ny * k * 127;
      px[i + 2] = 128;
      px[i + 3] = 255;
    }
  return px;
}

let defs: SVGSVGElement | null = null;
const made = new Map<string, string>();
function lens(w: number, h: number, r: number): string {
  const key = `${w}x${h}x${r}`;
  const known = made.get(key);
  if (known) return known;
  if (!defs) {
    defs = document.createElementNS(NS, 'svg');
    defs.id = 'glass-defs';
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    document.body.appendChild(defs);
  }
  if (made.size >= 24) made.clear(), defs.replaceChildren(); // sizes of a pane that was resized
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(lensMap(w, h, r) as any, w, h), 0, 0);
  const id = 'lens-' + key;
  defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="m" scale="44" xChannelSelector="R" yChannelSelector="G"/></filter>`);
  made.set(key, `url(#${id})`);
  return made.get(key)!;
}

const on = () => document.body.classList.contains('glass');
const seen = new WeakSet<Element>();
let sizes: ResizeObserver;
let wait = 0;
function later() {
  clearTimeout(wait);
  wait = window.setTimeout(refresh, 60);
}
function refresh() {
  if (!on()) return;
  const panes = Array.from(document.querySelectorAll<HTMLElement>(PANES));
  const need = panes.map((el) => [el, el.offsetWidth, el.offsetHeight, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0] as const);
  for (const [el, w, h, r] of need) {
    if (!seen.has(el)) seen.add(el), sizes.observe(el);
    if (w && h) el.style.setProperty('--lens', lens(w, h, r));
  }
  drop();
}
function drop() {
  const steps = document.querySelector<HTMLElement>('#steps'), cur = steps?.querySelector<HTMLElement>('[aria-current]');
  if (!steps || !cur) return;
  let d = steps.querySelector<HTMLElement>('.gl-drop');
  if (!d) (d = document.createElement('i')), (d.className = 'gl-drop'), steps.prepend(d);
  d.style.width = cur.offsetWidth + 'px';
  d.style.transform = `translateX(${cur.offsetLeft}px)`;
}

export function setGlass(yes: boolean) {
  document.body.classList.toggle('glass', yes);
  if (yes) later();
}
export function startGlass() {
  sizes = new ResizeObserver(() => later());
  const steps = document.querySelector('#steps');
  if (steps) new MutationObserver(() => on() && drop()).observe(steps, { subtree: true, attributeFilter: ['aria-current'] }), sizes.observe(steps);
  // menus and panels come and go
  new MutationObserver((l) => on() && l.some((m) => Array.from(m.addedNodes).some((n) => n instanceof HTMLElement && n.id !== 'glass-defs')) && later()).observe(document.body, { childList: true });
  const dock = document.querySelector('#dock');
  if (dock) new MutationObserver(later).observe(dock, { childList: true });
  const stage = document.querySelector('#stage-wrap');
  if (stage) new MutationObserver(later).observe(stage, { childList: true });
  later();
}
