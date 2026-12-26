/* A page taken out in its own window. The page itself moves: same program, same memory, nothing to keep in step. */
import { icon } from '../../webview/icons';

export interface Out { page: string; w: Window; back(): void }
export const outs = new Map<string, Out>();
/** The document that the person is using: the messages and small windows go there. */
export const where = (): Document => [...outs.values()].find((o) => o.w.document.hasFocus())?.w.document ?? document;
export const outOf = (e: Event) => [...outs.values()].find((o) => o.w.document === ((e.target as Node)?.ownerDocument ?? e.target));

const root = document.documentElement;
const look = (d: Document) => { d.documentElement.dataset.theme = root.dataset.theme ?? ''; d.documentElement.className = root.className; };
new MutationObserver(() => outs.forEach((o) => look(o.w.document))).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });

export function takeOut(page: string, title: string, section: HTMLElement, hears: (d: Document) => void, closed: () => void): Out | undefined {
  const old = outs.get(page);
  if (old) return old.w.focus(), old;
  const w = window.open('about:blank', 'blocs-' + page), home = section.parentElement!;
  if (!w) return undefined;
  const d = w.document, css = document.createElement('link');
  d.documentElement.lang = 'fr';
  d.title = title;
  css.rel = 'stylesheet', css.href = new URL('shell.css', location.href).href;
  d.head.append(css);
  d.body.className = 'out';
  d.body.innerHTML = '<main class="pages"></main><div class="toasts" aria-live="polite"></div>';
  look(d);
  d.querySelector('main')!.append(section);
  section.hidden = false;
  const back = () => {
    if (!outs.delete(page)) return;
    home.append(section);
    closed();
    if (!w.closed) w.close();
  };
  const one: Out = { page, w, back };
  outs.set(page, one);
  for (const e of ['beforeunload', 'pagehide']) w.addEventListener(e, back); // before its document goes: the page comes home alive
  hears(d);
  return one;
}
export const outButton = (page: string) => `<button class="take" data-take="${page}" title="Dans sa propre fenêtre" aria-label="Dans sa propre fenêtre">${icon('popout', 16)}</button>`;
window.addEventListener('beforeunload', () => outs.forEach((o) => o.w.close()));
