/* « Studio d'écran »: one bar for all the screen editors. It shows itself as soon as one of them opens, whatever opened it,
 * and offers only the tabs that make sense for the chosen screen. */
import type { CPart } from './circuit';
import { icon } from './icons';

export interface StudioTab { id: string; dlg: string; label: string; for: string[]; open: (p: CPart | undefined) => void }
export interface StudioHost { tabs: StudioTab[]; screens: () => { part: CPart; label: string }[]; t: (s: string) => string; swap: (p: CPart) => void; changed?: () => void }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** A tab without its little picture. */
const name = (s: string) => s.replace(/^[^\p{L}]+/u, '');
const CLOSE = '[data-l="close"], [data-ed="close"], #dr-close, [data-a="close"], .dr-head button:last-child';

let host: StudioHost, bar: HTMLElement | null = null, cur = '', lastTab = '';
const kindOf = (p?: CPart) => (!p ? 'rien' : ['lcd', 'oled', 'tft'].includes(p.type) ? p.type : p.type === 'strip' ? 'leds' : 'seg');
const shown = () => host.tabs.filter((x) => document.getElementById(x.dlg));
const part = () => {
  const all = host.screens();
  return (all.find((s) => s.part.id === cur) ?? all[0])?.part;
};
/** The screen that the studio is on (an editor opened for a screen says so). */
export const studioOn = (id: string) => void ((cur = id), render());
const closeOne = (x: StudioTab) => {
  const d = document.getElementById(x.dlg);
  d?.querySelector<HTMLElement>(CLOSE)?.click(); // its own button: it saves and stops what it plays
  document.getElementById(x.dlg)?.remove();
};
export function openStudio(id?: string) {
  if (id) cur = id;
  const p = part(), tabs = host.tabs.filter((x) => x.for.includes(kindOf(p)));
  go(tabs.find((x) => x.id === lastTab) ?? tabs[0]);
}
function go(x: StudioTab) {
  shown().forEach(closeOne);
  lastTab = x.id;
  x.open(part());
  render();
}
function render() {
  const open = shown().at(-1);
  document.body.classList.toggle('studio', !!open);
  // writing on the screen leaves the program visible: it moves down, under the bar
  const live = open?.dlg === 'live-scr';
  if (document.body.classList.contains('studio-live') !== live) document.body.classList.toggle('studio-live', live), window.dispatchEvent(new Event('resize'));
  host.changed?.();
  if (!open) return bar?.remove(), void (bar = null);
  const { t } = host, all = host.screens(), p = part(), kind = kindOf(p);
  lastTab = open.id;
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'studio-bar';
    bar.setAttribute('role', 'tablist');
    bar.onclick = (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      if (b.dataset.s === 'close') return shown().forEach(closeOne);
      if (b.dataset.s === 'swap') return shown().forEach(closeOne), host.swap(part()!);
      const x = host.tabs.find((k) => k.id === b.dataset.tab);
      if (x) go(x);
    };
    bar.onchange = (e) => {
      cur = (e.target as HTMLSelectElement).value;
      const k = kindOf(part()), now = shown().at(-1);
      const tabs = host.tabs.filter((x) => x.for.includes(k));
      go(tabs.find((x) => x.id === now?.id) ?? tabs[0]);
    };
    document.body.appendChild(bar);
  }
  // the tab that is open stays in the list, even when it is not made for this screen
  const tabs = host.tabs.filter((x) => x.for.includes(kind) || x === open);
  const html = `<b>${esc(t('Studio d’écran'))}</b>${all.length ? `<select title="${esc(t('Quel écran'))}">${all.map((s) => `<option value="${esc(s.part.id)}"${s.part === p ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select>` : ''}
    <div class="st-tabs">${tabs.map((x) => `<button role="tab" data-tab="${x.id}" aria-selected="${x === open}">${esc(name(t(x.label)))}</button>`).join('')}</div>
    ${p && kind !== 'seg' && kind !== 'leds' ? `<button data-s="swap">${esc(t('Changer d’écran'))}</button>` : ''}<button data-s="close" title="${esc(t('Fermer le studio'))}">${icon('close')}</button>`;
  if (bar.dataset.html !== html) (bar.innerHTML = html), (bar.dataset.html = html);
  bar.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
/** Where the studio is: the screen and the tab, for the path at the bottom. */
export const studioWhere = () => {
  const open = shown().at(-1), p = part();
  return open ? { live: open.dlg === 'live-scr', id: p?.id, screen: host.screens().find((s) => s.part === p)?.label ?? '', tab: name(host.t(open.label)) } : null;
};
export const closeStudio = () => shown().forEach(closeOne);
export function initStudio(h: StudioHost) {
  host = h;
  let soon = false;
  // every editor is a child of the body: when one comes or goes, the bar follows
  new MutationObserver((l) => {
    if (soon || l.every((m) => [...Array.from(m.addedNodes), ...Array.from(m.removedNodes)].every((n) => n === bar))) return;
    soon = true;
    queueMicrotask(() => ((soon = false), render()));
  }).observe(document.body, { childList: true });
}
