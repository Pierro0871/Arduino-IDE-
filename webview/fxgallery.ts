/* « Effets »: the gallery of the ready-made animations, played live as the chosen screen will show them. */
import { type CPart, tftDim } from './circuit';
import { FX, FX_COLORS, FX_DIRS, FX_TURN, FX_ZONES, type Fx, type FxGrid, fxAt, fxDir, fxGrid, sizesOf } from './fx';
import { isSeg, segSize } from './segments';
import { segPresets, segSvg, writeFrames } from './segedit';

export interface FxHost {
  part: CPart;
  label: string;
  t: (s: string) => string;
  /** The Arduino Uno and its family are slow: say so before the program is on the board. */
  slow: boolean;
  /** The values of the block to change, or none: a new one is made. */
  now?: { type: string; fields: Record<string, string>; ms?: number };
  insert: (json: any) => void;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const last: { size?: number; zone: string; color: string; group: string } = { zone: 'tout', color: '0,220,255', group: '' };

/** Pictures that cannot be recognised on less than 4 squares high. */
const TALL = new Set('roue sablier alerte croix coeur respire radar vague cardio reseau tunnel spirale liquide egaliseur barresvague feu glouton'.split(' '));

/** The dots of the whole screen in the preview. */
const dots = (p: CPart): [number, number] =>
  p.type === 'lcd' ? (p.rows === 4 ? [119, 35] : [95, 17]) : p.type === 'oled' ? [128, p.oledRows === 32 ? 32 : 64] : p.type === 'tft' ? tftDim(p) : [(p.cols ?? p.count ?? 8) * 4, (p.cols ? Math.max(1, Math.floor((p.count ?? 8) / p.cols)) : 1) * 4];
function paint(c: CanvasRenderingContext2D, p: CPart, f: Fx, g: FxGrid, dir: number, rgb: string, k: number) {
  const [W, H] = dots(p), lcd = p.type === 'lcd', led = p.type === 'strip';
  const main = lcd ? '#1f2a08' : p.type === 'oled' ? '#cfeaff' : `rgb(${rgb})`, dim = `rgb(${rgb.split(',').map((v) => Math.round(Number(v) / 3))})`;
  c.fillStyle = lcd ? '#a4c639' : '#000';
  c.fillRect(0, 0, W, H);
  if (lcd) {
    c.fillStyle = '#98b933';
    for (let y = 0; y < H; y += 9) for (let x = 0; x < W; x += 6) c.fillRect(x, y, 5, 8);
  }
  if (led) {
    c.fillStyle = '#1c1c1c';
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) c.fillRect(x, y, 3, 3);
  }
  // half lit: one dot out of two on the screens with a single colour
  const half = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = (x + y + j + 1) & 1; i < w; i += 2) c.fillRect(x + i, y + j, 1, 1); };
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const v = fxAt(f, dir, x, y, g.w, g.h, k);
      if (!v) continue;
      c.fillStyle = v === 1 || lcd || p.type === 'oled' ? main : dim;
      if (lcd) {
        const px = g.t === 1 ? g.x * 6 + x + Math.floor(x / 5) : (g.x + x) * 6, py = g.t === 1 ? g.y * 9 + y + (y >> 3) : g.t === 4 ? g.y * 9 + (y >> 1) * 9 + (y & 1) * 4 : (g.y + y) * 9;
        const w = g.t === 1 ? 1 : 5, h = g.t === 1 ? 1 : g.t;
        if (v === 2 && g.t > 1) half(px, py, w, h);
        else if (v !== 2 || (x + y) & 1) c.fillRect(px, py, w, h);
      } else if (led) {
        for (let j = 0; j < g.t; j++) for (let i = 0; i < g.t; i++) c.fillRect((g.x + x * g.t + i) * 4, (g.y + y * g.t + j) * 4, 3, 3);
      } else {
        const px = g.x + x * g.t, py = g.y + y * g.t;
        if (v === 2 && p.type === 'oled') half(px, py, g.t, g.t);
        else c.fillRect(px, py, g.t, g.t);
      }
    }
}

export function openFxGallery(host: FxHost) {
  const { part: p, t } = host, seg = isSeg(p), o = host.now?.fields;
  document.getElementById('fx-dlg')?.remove();
  const sizes = seg ? [] : sizesOf(p), cells = seg ? segSize(p) : 0;
  const set = seg ? segPresets(cells) : [];
  const near = (n: number) => sizes.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), sizes[0]);
  let size = near(Number(o?.PX) || last.size || (p.type === 'oled' || p.type === 'lcd' ? 4 : p.type === 'strip' ? 1 : 8)), zone = o?.ZONE ?? last.zone, color = o?.COLOR ?? last.color, dir = o?.DIR ?? '-', group = o ? '' : last.group;
  let sel = seg ? 0 : Math.max(0, FX.findIndex((f) => f.id === o?.FX)), ms = host.now?.ms ?? (seg ? 150 : FX[sel].ms), own = !!host.now?.ms;
  const names = seg ? set.map((s) => ({ name: s.name, group: s.group })) : FX.map((f) => ({ name: f.name, group: f.group }));
  const groups = [...new Set(names.map((n) => n.group))];
  if (!groups.includes(group)) group = '';
  const mono = p.type === 'lcd' || p.type === 'oled';
  const opts = (l: [string, string][], v: string) => l.map(([n, id]) => `<option value="${id}"${id === v ? ' selected' : ''}>${esc(t(n))}</option>`).join('');
  const box = document.createElement('div');
  box.id = 'fx-dlg';
  box.className = 'modal-dlg';
  const sizeName = (n: number) => (p.type === 'lcd' ? { 1: 'un point', 4: 'une demi-case', 8: 'une case' }[n]! : `${n} × ${n}`);
  box.innerHTML = `<div class="dr-panel fx-panel"><div class="dr-head"><b>${esc(t('Effets tout prêts'))}</b><span class="hint">${esc(host.label)}</span><button data-a="close" title="${esc(t('Fermer (Échap)'))}">✕</button></div>
    <div class="fx-body"><div class="fx-left"><div class="fx-groups" role="tablist">${['', ...groups].map((g) => `<button role="tab" data-g="${esc(g)}">${esc(t(g || 'Tous'))}</button>`).join('')}</div>
    <div class="fx-cards">${names.map((n, i) => `<button class="fx-card" data-i="${i}" title="${esc(t(n.name))}">${seg ? '<div class="fx-seg"></div>' : '<canvas></canvas>'}<span>${esc(t(n.name))}</span></button>`).join('')}</div></div>
    <div class="fx-side"><div class="fx-big">${seg ? '<div class="fx-seg"></div>' : '<canvas></canvas>'}</div><b class="fx-name"></b>
      ${seg ? '' : `<div class="fx-l">${esc(t('Taille des pixels'))}</div><div class="fx-sizes">${sizes.map((n) => `<button data-size="${n}">${esc(t(sizeName(n)))}</button>`).join('')}</div>
      <label class="fx-l">${esc(t('Place'))}<select data-a="zone">${opts(FX_ZONES, zone)}</select></label>
      <label class="fx-l">${esc(t('Sens'))}<select data-a="dir">${opts(FX_DIRS, dir)}</select></label>
      ${mono ? '' : `<label class="fx-l">${esc(t('Couleur'))}<select data-a="color">${opts(FX_COLORS, color)}</select></label>`}`}
      <label class="fx-l">${esc(t('Vitesse'))}<span class="fx-ms"></span><input data-a="ms" type="range" min="0" max="100"></label>
      <p class="hint fx-note"></p>
      <div class="fx-end">${host.now ? `<button data-a="put" class="primary">${esc(t('Mettre dans le bloc'))}</button>` : `<button data-a="run" class="primary">${esc(t('Ajouter, en continu'))}</button><button data-a="play">${esc(t(seg ? 'Ajouter, une fois' : 'Ajouter, pendant 3 s'))}</button>`}</div></div></div></div>`;
  document.body.appendChild(box);
  const q = <E extends HTMLElement>(s: string) => box.querySelector<E>(s)!;
  const cards = Array.from(box.querySelectorAll<HTMLElement>('.fx-card')), seen = new Set<number>(), speed = q<HTMLInputElement>('[data-a=ms]');
  // the slider: from 1 s to 20 ms per picture
  const toMs = (v: number) => Math.round((1000 * Math.pow(0.02, v / 100)) / 5) * 5, toBar = (m: number) => Math.round((100 * Math.log(Math.min(1000, Math.max(20, m)) / 1000)) / Math.log(0.02));
  const grid = () => fxGrid(p, zone, size);
  const [W, H] = seg ? [0, 0] : dots(p);
  const sizeCanvas = (c: HTMLCanvasElement, w: number, h: number) => {
    const s = Math.min(w / W, h / H);
    (c.width = W), (c.height = H), (c.style.width = `${Math.round(W * s)}px`), (c.style.height = `${Math.round(H * s)}px`);
  };
  if (!seg) box.querySelectorAll<HTMLCanvasElement>('canvas').forEach((c) => (c.closest('.fx-big') ? sizeCanvas(c, 264, 220) : sizeCanvas(c, 132, p.type === 'tft' ? 110 : 66)));
  const shown = new Map<Element, string>();
  const show = (host_: Element, i: number, step: number, now: number) => {
    if (seg) {
      const list = set[i].frames, n = Math.floor(now / step) % list.length, key = `${i}/${n}`, el = host_.querySelector('.fx-seg')!;
      if (shown.get(el) !== key) shown.set(el, key), (el.innerHTML = segSvg(list[n], cells, Math.min((host_.classList.contains('fx-big') ? 250 : 120) / (cells * 16), host_.classList.contains('fx-big') ? 5 : 2.2)));
      return;
    }
    const c = host_.querySelector('canvas')!, k = Math.floor(now / step) % FX_TURN, key = [i, k, size, zone, dir, color].join();
    if (shown.get(c) === key) return;
    shown.set(c, key);
    paint(c.getContext('2d')!, p, FX[i], grid(), fxDir(FX[i], dir), color, k);
  };
  const eye = new IntersectionObserver((l) => l.forEach((e) => { const i = Number((e.target as HTMLElement).dataset.i); e.isIntersecting ? seen.add(i) : seen.delete(i); }), { root: q('.fx-cards') });
  cards.forEach((c) => eye.observe(c));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  const tick = (now: number) => {
    if (!box.isConnected) return stop();
    for (const i of seen) show(cards[i], i, seg ? 150 : FX[i].ms, still ? 9 * (seg ? 150 : FX[i].ms) : now);
    show(q('.fx-big'), sel, ms, now); // the chosen one moves in any case
    frame = requestAnimationFrame(tick);
  };
  const stop = () => (cancelAnimationFrame(frame), eye.disconnect(), document.removeEventListener('keydown', key, true));
  const close = () => (stop(), box.remove());
  const refresh = () => {
    const low = !seg && Math.min(grid().w, grid().h) < 4;
    if (low && TALL.has(FX[sel].id) && !host.now) sel = 0;
    cards.forEach((c, i) => ((c.hidden = (!!group && names[i].group !== group) || (low && TALL.has(FX[i].id))), c.classList.toggle('on', i === sel), c.setAttribute('aria-pressed', String(i === sel))));
    box.querySelectorAll<HTMLElement>('[data-g]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.g === group)));
    q('.fx-name').textContent = t(names[sel].name);
    speed.value = String(toBar(ms));
    q('.fx-ms').textContent = `${ms} ms`;
    if (seg) return void (q('.fx-note').textContent = t('Pour changer les segments un par un : onglet Segments, ou un clic sur l’image du bloc.'));
    const g = grid(), n = g.w * g.h;
    box.querySelectorAll<HTMLElement>('[data-size]').forEach((b) => b.classList.toggle('on', Number(b.dataset.size) === g.t));
    // milliseconds for a picture, measured on the simulated Uno
    const cost = p.type === 'oled' ? 10 + n * 0.055 : p.type === 'tft' ? n * (0.07 + g.t * g.t * 0.0035) : p.type === 'lcd' ? (g.t === 1 ? 70 : 30) : 3 + n * 0.06;
    q('.fx-note').textContent = [t('Grille de %1 × %2 pixels.').replace('%1', String(g.w)).replace('%2', String(g.h)),
      size !== g.t ? t('Si fins sur une si grande place, la carte ne suivrait pas : ils sont agrandis.') : '',
      p.type === 'lcd' && g.t === 1 ? t('Cet écran ne sait dessiner que 8 cases à la fois : l’effet tient dans 8 cases.') : '',
      host.slow && cost > ms * 1.5 ? t('Lent sur cette carte : environ %1 images par seconde. Prends des pixels plus gros ou une bande.').replace('%1', String(Math.max(1, Math.round(1000 / cost)))) : ''].filter(Boolean).join(' ');
  };
  const json = (type: string): any => {
    const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
    if (seg) return { type: 'comp_seg_anim', fields: { PART: p.id, DATA: writeFrames(set[sel].frames), LOOP: type === 'play' ? '0' : '1' }, inputs: { MS: num(ms) } };
    return { type: type === 'play' ? 'comp_fx_play' : 'comp_fx_run', fields: { PART: p.id, FX: FX[sel].id, PX: String(grid().t), ZONE: zone, DIR: dir, COLOR: color }, inputs: { MS: num(ms), ...(type === 'play' ? { TIME: num(3000) } : {}) } };
  };
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.i !== undefined) (sel = Number(b.dataset.i)), !own && !seg && (ms = FX[sel].ms);
    else if (b.dataset.g !== undefined) (group = last.group = b.dataset.g), (q('.fx-cards').scrollTop = 0);
    else if (b.dataset.size) (size = Number(b.dataset.size)), (last.size = size);
    else if (b.dataset.a === 'close') return close();
    else if (b.dataset.a) {
      const j = json(b.dataset.a === 'put' ? (host.now!.type === 'comp_fx_play' ? 'play' : 'run') : b.dataset.a);
      close();
      return host.insert(j);
    }
    refresh();
  });
  box.addEventListener('dblclick', (e) => (e.target as Element).closest('.fx-card') && box.querySelector<HTMLElement>('.fx-end .primary')!.click());
  box.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.a === 'zone') zone = last.zone = el.value;
    if (el.dataset.a === 'dir') dir = el.value;
    if (el.dataset.a === 'color') color = last.color = el.value;
    if (el.dataset.a === 'ms') (ms = toMs(Number(el.value))), (own = true);
    refresh();
  });
  const key = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), close());
  document.addEventListener('keydown', key, true);
  refresh();
  cards[sel].scrollIntoView({ block: 'nearest' });
  frame = requestAnimationFrame(tick);
}
