/* What closes leaves gently: the windows are taken out at once by the code that closes them, and a picture of them fades in their place. */
const LEAVES = (e: Element) => e.matches('dialog, .toast') || (e.parentElement === document.body && !!e.querySelector(':scope > .dr-panel'));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let ghosts: HTMLElement[] = [];
const clear = () => (ghosts.forEach((g) => Element.prototype.remove.call(g)), (ghosts = []));

function ghostOf(el: HTMLElement): HTMLElement | null {
  if (calm.matches || document.hidden || !el.isConnected || !el.offsetWidth && !(el as HTMLDialogElement).open || el.querySelector('iframe') || el.getElementsByTagName('*').length > 1200) return null;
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
/** Every window that appears in the page will leave this way. */
export function setupMotion() {
  const mark = (el: Element) => {
    if (!(el instanceof HTMLElement) || el.dataset.ghost !== undefined || !LEAVES(el)) return;
    let g: HTMLElement | null = null;
    // a dialog is already closed when it is taken out: its picture is made just before
    if (el instanceof HTMLDialogElement) { const close = el.close; el.close = function (v?: string) { g = ghostOf(el); close.call(el, v); }; }
    el.remove = () => {
      g ??= ghostOf(el);
      Element.prototype.remove.call(el);
      if (!g) return;
      const it = g;
      put.call(document.body, it), ghosts.push(it);
      setTimeout(() => (Element.prototype.remove.call(it), (ghosts = ghosts.filter((x) => x !== it))), 130);
    };
  };
  // a new window: the pictures go at once, nothing must be found twice in the page
  const put = document.body.appendChild, append = document.body.append;
  document.body.appendChild = function <T extends Node>(n: T) { clear(); return put.call(document.body, n) as T; };
  document.body.append = function (...n: (Node | string)[]) { clear(); append.apply(document.body, n); };
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && mark(n as Element)))).observe(document.body, { childList: true });
  const toasts = document.getElementById('toasts');
  if (toasts) new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && mark(n as Element)))).observe(toasts, { childList: true });
}
