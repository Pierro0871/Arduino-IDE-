import { last, level, move, ms, startLively } from './lively';

/* What closes leaves gently: the windows are taken out at once by the code that closes them, and a picture of them fades in their place. */
const LEAVES = (e: Element) => e.matches('dialog, .toast') || (e.parentElement === document.body && !!e.querySelector(':scope > .dr-panel'));
let ghosts: HTMLElement[] = [];
const clear = () => (ghosts.forEach((g) => Element.prototype.remove.call(g)), (ghosts = []));

function ghostOf(el: HTMLElement): HTMLElement | null {
  if (!level() || document.hidden || !el.isConnected || !el.offsetWidth && !(el as HTMLDialogElement).open || el.querySelector('iframe') || el.getElementsByTagName('*').length > 1200) return null;
  const g = el.cloneNode(true) as HTMLElement, box = el.getBoundingClientRect();
  g.dataset.ghost = '', (g.inert = true), g.setAttribute('aria-hidden', 'true');
  const all = el.querySelectorAll<HTMLElement>('canvas, input, textarea, select, .dr-panel, .scroll'), its = g.querySelectorAll<HTMLElement>('canvas, input, textarea, select, .dr-panel, .scroll');
  its.forEach((x, i) => {
    const o = all[i];
    if (x instanceof HTMLCanvasElement) { if (x.width && x.height) x.getContext('2d')?.drawImage(o as HTMLCanvasElement, 0, 0); }
    else if ('value' in o) ((x as HTMLInputElement).value !== (o as HTMLInputElement).value && (x as HTMLInputElement).type !== 'file' && ((x as HTMLInputElement).value = (o as HTMLInputElement).value)), ((x as HTMLInputElement).checked = (o as HTMLInputElement).checked);
  });
  if (el.matches('dialog, .toast')) g.style.cssText += `;position:fixed;margin:0;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;box-sizing:border-box;z-index:40`;
  return g;
}
const panelOf = (el: HTMLElement) => (el.matches('dialog') ? el : el.querySelector<HTMLElement>(':scope > .dr-panel'));
/** From the panel to the button that opened it: the movement, and how small. */
function wayTo(panel: HTMLElement, from: Element, then?: DOMRect): Keyframe | null {
  // a line of a menu is gone when its window opens: from where it was
  const a = from.isConnected || !then ? from.getBoundingClientRect() : then, b = panel.getBoundingClientRect();
  if (!a.width || !b.width || from.ownerDocument !== panel.ownerDocument) return null;
  return { translate: `${a.left + a.width / 2 - b.left - b.width / 2}px ${a.top + a.height / 2 - b.top - b.height / 2}px`, scale: String(Math.max(0.08, Math.min(0.5, a.width / b.width))), opacity: 0 };
}
/** Every window that appears in the page will leave this way. */
export function setupMotion(changed?: () => void) {
  startLively(changed);
  const mark = (el: Element) => {
    if (!(el instanceof HTMLElement) || el.dataset.ghost !== undefined || !LEAVES(el)) return;
    let g: HTMLElement | null = null, from: Element | null = null;
    // asked with a button of this page: it grows out of it, and goes back to it
    const p = panelOf(el), here = last && performance.now() - last.at < 1500 && !el.contains(last.el) ? last.el : null;
    if (p && here && level() > 1 && !el.matches('.toast, .win-full, .win-side') && !el.closest('.shown')) {
      p.style.animation = 'none'; // its own way in would shift what is measured
      const way = wayTo(p, here, last!.box);
      if (!way) p.style.animation = '';
      else (from = here), move(p, [way, { translate: '0 0', scale: '1', opacity: 1, offset: 1 }], 300);
    }
    // a dialog is already closed when it is taken out: its picture is made just before
    if (el instanceof HTMLDialogElement) { const close = el.close; el.close = function (v?: string) { g = ghostOf(el); close.call(el, v); }; }
    el.remove = () => {
      g ??= el.dataset.thrown === undefined ? ghostOf(el) : null;
      Element.prototype.remove.call(el);
      if (!g) return;
      const it = g;
      put.call(document.body, it), ghosts.push(it);
      const q = panelOf(it), way = q && from && level() > 1 ? wayTo(q, from) : null, time = way ? 190 : 130;
      if (way) it.style.setProperty('animation-duration', `${ms(190)}ms`, 'important'), move(q, [{ translate: '0 0', scale: '1', opacity: 1 }, way], 190, { easing: 'cubic-bezier(.4, 0, .8, .4)', fill: 'forwards' });
      setTimeout(() => (Element.prototype.remove.call(it), (ghosts = ghosts.filter((x) => x !== it))), way ? ms(time) : time);
    };
  };
  // a new window: the pictures go at once, nothing must be found twice in the page
  const put = document.body.appendChild, append = document.body.append;
  document.body.appendChild = function <T extends Node>(n: T) { clear(); return put.call(document.body, n) as T; };
  document.body.append = function (...n: (Node | string)[]) { clear(); append.apply(document.body, n); };
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && mark(n as Element)))).observe(document.body, { childList: true });
  const toasts = document.getElementById('toasts');
  if (toasts) new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && mark(n as Element)))).observe(toasts, { childList: true });
  if (toasts) pushed(toasts);
}
/** The messages that stay make room, or close the gap, gently. */
export function pushed(box: HTMLElement) {
  let was = new Map<Element, number>();
  new MutationObserver(() => {
    const now = new Map(Array.from(box.children).map((x) => [x, x.getBoundingClientRect().top] as const));
    now.forEach((y, x) => { const old = was.get(x); if (old !== undefined && Math.abs(old - y) > 1) move(x, [{ translate: `0 ${old - y}px` }, { translate: '0 0' }], 260); });
    was = now;
  }).observe(box, { childList: true });
}
