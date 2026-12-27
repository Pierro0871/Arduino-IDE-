/* Small movements that a style sheet cannot do alone, the same in the blocks and in the app.
   What is drawn over the page (light, wave, bubble) is in one layer beside the body: the buttons themselves are never changed. */
export const LEVELS = ['Aucune', 'Discrètes', 'Normales', 'Généreuses'] as const;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
/** What the person chose; 2 when nothing was chosen. */
export function chosen(): number {
  try {
    const n = JSON.parse(localStorage.getItem('blocs-prefs') ?? '{}').motion;
    return Number.isInteger(n) && n >= 0 && n <= 3 ? n : 2;
  } catch {
    return 2;
  }
}
/** 0 none, 1 discreet, 2 normal, 3 generous. The setting of the system always wins. */
export const level = () => (reduced.matches ? 0 : Number(document.documentElement.dataset.motion ?? 2));
export const asked = () => reduced.matches;
export function setLevel(n = chosen()) { document.documentElement.dataset.motion = String(n); if (!n) hideGlow(); }
/** A duration at the chosen level. */
export const ms = (n: number) => n * [0, 0.7, 1, 1.3][level()];
export const OUT = 'cubic-bezier(.2, .8, .2, 1)';
export function move(el: Element | null | undefined, frames: Keyframe[], time: number, more: KeyframeAnimationOptions = {}): Animation | undefined {
  return el && level() && !document.hidden ? el.animate(frames, { easing: OUT, ...more, duration: ms(time) }) : undefined;
}

/* ---------- the layer ---------- */
interface Layer { box: HTMLElement; glow: HTMLElement; bubble: HTMLElement; over?: Element | null }
const layers = new WeakMap<Document, Layer>();
function layerOf(d: Document): Layer {
  const old = layers.get(d);
  if (old) return old;
  const box = d.createElement('div');
  box.id = 'm-layer';
  box.setAttribute('aria-hidden', 'true'), box.setAttribute('popover', 'manual');
  box.innerHTML = '<i class="m-glow"></i><output class="m-bubble"></output>';
  d.documentElement.append(box);
  const l = { box, glow: box.children[0] as HTMLElement, bubble: box.children[1] as HTMLElement };
  layers.set(d, l);
  return l;
}
/** Over the open window, if the element is in one: only what was shown last is above. */
function layerFor(el: Element): Layer {
  const l = layerOf(el.ownerDocument), over = el.closest('dialog[open]');
  if (over !== (l.over ?? null)) {
    l.over = over;
    try { if (l.box.matches(':popover-open')) l.box.hidePopover(); if (over) l.box.showPopover(); } catch { /* older browser: under the window */ }
  }
  return l;
}
/** Dark text: the light must be a colour, white on white is not seen. */
const onLight = (el: Element) => { const c = getComputedStyle(el).color.match(/[\d.]+/g)?.map(Number) ?? [255, 255, 255]; return c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 < 120; };

const TARGET = 'button, select, article, [role=button]';
const target = (n: EventTarget | null): HTMLElement | null => {
  const el = (n as Element | null)?.closest?.<HTMLElement>(TARGET);
  return !el || el.matches(':disabled') || el.closest('[data-ghost], .cm-content') || el.offsetWidth * el.offsetHeight > 260000 ? null : el;
};
let lit: HTMLElement | null = null, litLayer: Layer | null = null, watch = 0;
function hideGlow() { lit = null, clearInterval(watch), litLayer?.glow.classList.remove('on'); }
function place() {
  if (!lit || !litLayer) return;
  const r = lit.getBoundingClientRect();
  if (!lit.isConnected || !r.width) return hideGlow();
  const s = litLayer.glow.style;
  s.width = r.width + 'px', s.height = r.height + 'px', s.transform = `translate(${r.left}px, ${r.top}px)`;
}
function light(e: PointerEvent) {
  if (e.pointerType === 'touch' || !level()) return;
  const el = target(e.target);
  if (el !== lit) {
    hideGlow();
    if (!el) return;
    lit = el, (litLayer = layerFor(el));
    litLayer.glow.style.borderRadius = getComputedStyle(el).borderRadius;
    litLayer.glow.classList.toggle('day', onLight(el)), litLayer.glow.classList.add('on');
    place(), (watch = window.setInterval(place, 150));
  }
  if (!lit || !litLayer) return;
  const r = lit.getBoundingClientRect();
  litLayer.glow.style.setProperty('--x', e.clientX - r.left + 'px'), litLayer.glow.style.setProperty('--y', e.clientY - r.top + 'px');
}
function wave(e: PointerEvent) {
  const el = target(e.target);
  if (!el || level() < 2 || e.button || el.matches('select, article')) return;
  const r = el.getBoundingClientRect(), l = layerFor(el), at = el.ownerDocument.createElement('i');
  const x = e.clientX - r.left, y = e.clientY - r.top, far = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
  at.className = 'm-wave';
  at.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius};color:${getComputedStyle(el).color}`;
  at.innerHTML = `<b style="left:${x - far}px;top:${y - far}px;width:${2 * far}px;height:${2 * far}px"></b>`;
  l.box.append(at);
  const a = move(at.firstElementChild, [{ transform: 'scale(.1)', opacity: 0.26 }, { transform: 'scale(1)', opacity: 0 }], 520, { fill: 'forwards' });
  if (a) a.onfinish = a.oncancel = () => at.remove(); else at.remove();
}
/** Where the person clicked last: a window opened just after comes from there. */
export let last: { el: Element; box: DOMRect; at: number } | null = null;

/* ---------- the value of a slider ---------- */
let gone = 0;
function bubble(e: Event) {
  const i = e.target as HTMLInputElement;
  if (i.tagName !== 'INPUT' || i.type !== 'range' || !level() || !i.offsetWidth) return;
  const l = layerFor(i), r = i.getBoundingClientRect(), min = Number(i.min || 0), max = Number(i.max || 100), k = max > min ? (Number(i.value) - min) / (max - min) : 0;
  l.bubble.textContent = i.value.replace('.', ',');
  l.bubble.style.left = r.left + 8 + k * (r.width - 16) + 'px', l.bubble.style.top = r.top - 6 + 'px';
  l.bubble.classList.add('on');
  clearTimeout(gone), (gone = window.setTimeout(() => l.bubble.classList.remove('on'), 800));
}

/* ---------- menus: the background goes from one line to the next ---------- */
function overMenu(e: Event) {
  const it = (e.target as Element | null)?.closest?.<HTMLElement>('#menu button, .mb-item'), m = it?.closest<HTMLElement>('#menu, .mb-drop');
  if (!it || !m || (it as HTMLButtonElement).disabled || !level() || it.offsetParent !== m) return;
  const s = m.style;
  s.setProperty('--hx', it.offsetLeft + 'px'), s.setProperty('--hy', it.offsetTop + 'px'), s.setProperty('--hw', it.offsetWidth + 'px'), s.setProperty('--hh', it.offsetHeight + 'px');
  if (!m.classList.contains('m-on')) m.classList.add('m-first', 'm-on'), requestAnimationFrame(() => requestAnimationFrame(() => m.classList.remove('m-first')));
}
function outMenu(e: MouseEvent) {
  const m = (e.target as Element | null)?.closest?.('.m-on');
  if (m && !(e.relatedTarget instanceof Element && m.contains(e.relatedTarget))) m.classList.remove('m-on');
}

/** The mark of what is chosen slides to its new place, instead of jumping. */
export function follow(box: HTMLElement | null, sel: string) {
  if (!box || box.classList.contains('m-follow')) return;
  const put = () => {
    const el = box.querySelector<HTMLElement>(sel), s = box.style;
    if (!el?.offsetWidth) return void (el || box.classList.remove('m-set'), s.setProperty('--go', '0'));
    s.setProperty('--gx', el.offsetLeft + 'px'), s.setProperty('--gy', el.offsetTop + 'px'), s.setProperty('--gw', el.offsetWidth + 'px'), s.setProperty('--gh', el.offsetHeight + 'px'), s.setProperty('--go', '1');
    if (!box.classList.contains('m-set')) requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('m-set')));
  };
  box.classList.add('m-follow');
  new MutationObserver((l) => l.some((m) => m.target !== box || m.type === 'childList') && put()).observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'class', 'hidden'] });
  new ResizeObserver(put).observe(box);
  put();
}

/** Listens in a window: the main one, or a page taken out in its own. */
export function lively(d: Document = document) {
  d.addEventListener('pointermove', light, { capture: true, passive: true });
  d.documentElement.addEventListener('pointerleave', hideGlow);
  d.addEventListener('scroll', place, { capture: true, passive: true });
  d.addEventListener('pointerdown', (e) => { const el = (e.target as Element | null)?.closest?.('button, [role=button], a, summary') ?? null; last = el && { el, box: el.getBoundingClientRect(), at: performance.now() }; wave(e); }, true);
  // the spring, when the button is let go (also with the keyboard)
  d.addEventListener('click', (e) => {
    const el = target(e.target);
    if (!el || level() < 2 || el.matches('select, article') || el.offsetWidth > 420) return;
    const k = level() === 3 ? 2 : 1;
    move(el, [{ scale: String(1 - 0.04 * k) }, { scale: String(1 + 0.025 * k), offset: 0.45 }, { scale: String(1 - 0.008 * k), offset: 0.75 }, { scale: '1' }], 340, { easing: 'ease-out' });
  }, true);
  d.addEventListener('input', bubble, true);
  d.addEventListener('pointerover', overMenu, true), d.addEventListener('mouseout', outMenu, true);
}
/** At the start: the chosen level, also when it is changed in the other part of the app. */
export function startLively(changed?: () => void) {
  setLevel();
  addEventListener('storage', (e) => { if (e.key === 'blocs-prefs') setLevel(), changed?.(); });
  reduced.addEventListener('change', () => reduced.matches && hideGlow());
  lively();
}

/* ---------- answers ---------- */
/** A button says that it worked, or that it did not. */
export function cheer(b: HTMLElement | null, ok: boolean, check = '') {
  if (!b || !level()) return;
  if (!ok) return void move(b, [0, -6, 5, -4, 3, 0].map((x) => ({ translate: `${x * (level() === 1 ? 0.4 : level() === 3 ? 1.5 : 1)}px` })), 380, { easing: 'ease-in-out' });
  const ic = b.querySelector('.ic'), was = ic?.outerHTML;
  if (ic && check) ic.outerHTML = check;
  b.classList.add('m-won');
  setTimeout(() => { b.classList.remove('m-won'); const now = b.querySelector('.ic'); if (check && now?.matches('.i-check') && was) now.outerHTML = was; }, 1500);
}
/** A part put down on the assembly. */
export function drop(el: HTMLElement) {
  if (!last || performance.now() - last.at > 1500) return; // a whole project that is opened: at once
  const k = [0, 0, 1, 1.8][level()];
  move(el, [{ opacity: 0, scale: String(1 + 0.12 * k), translate: `0 ${-14 * k}px` }, { opacity: 1, scale: String(1 - 0.03 * k), translate: '0 0', offset: 0.6 }, { opacity: 1, scale: '1', translate: '0 0' }], 300, { easing: 'ease-out' });
}
/** Taken away: it shrinks, and nothing can touch it any more. */
export function vanish(el: HTMLElement | undefined) {
  if (!el) return;
  const a = el.isConnected && last && performance.now() - last.at < 4000 ? null : undefined;
  if (a === undefined || !level() || document.hidden) return el.remove();
  el.className = 'm-gone', el.inert = true, el.style.position = 'absolute', el.style.pointerEvents = 'none';
  for (const k of Object.keys(el.dataset)) delete el.dataset[k];
  const end = move(el, [{ scale: '1', opacity: 1 }, { scale: '.4', opacity: 0 }], 170, { easing: 'ease-in', fill: 'forwards' });
  if (end) end.onfinish = end.oncancel = () => el.remove(); else el.remove();
}
/** A block that has just been fitted. */
export function snap(path: SVGElement | undefined) {
  const k = [0, 0.4, 1, 1.8][level()];
  if (!path) return;
  (path as SVGGraphicsElement).style.transformBox = 'fill-box', (path as SVGGraphicsElement).style.transformOrigin = '0 0';
  move(path, [{ scale: String(1 + 0.035 * k), filter: `brightness(${1 + 0.35 * k})` }, { scale: String(1 - 0.012 * k), offset: 0.55 }, { scale: '1', filter: 'brightness(1)' }], 260, { easing: 'ease-out' });
}
