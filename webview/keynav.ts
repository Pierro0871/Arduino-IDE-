/* Everything with the keyboard: from one area to the next (F6), arrows in the menus, Tab that stays in the window on top,
 * lines that can be reached. Used by the blocks and by the app around them. */
const shown = (e: Element | null): e is HTMLElement => !!e && (e as HTMLElement).checkVisibility({ visibilityProperty: true } as any) && (e as HTMLElement).offsetWidth > 0;
const CAN = 'button:not(:disabled), a[href], input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), summary, [contenteditable=true], [tabindex]:not([tabindex="-1"])';
export const reachable = (box: Element) => Array.from(box.querySelectorAll<HTMLElement>(CAN)).filter(shown);
/** The last action came from the keyboard. */
export let byKeys = false;

export interface Nav {
  /** The areas of the page, in order; the first one that can be reached inside takes the focus. */
  areas: () => (string | HTMLElement)[];
  /** Past the last area (1) or before the first one (-1). */
  out?: (d: number) => boolean;
  /** The window that covers the rest. */
  top?: () => HTMLElement | null | undefined;
  /** What can be clicked without being a button: it becomes one for the keyboard. */
  lines?: string;
  doc?: Document;
}
let nav: Nav | undefined;
const areasNow = () => nav!.areas().map((a) => (typeof a === 'string' ? (nav!.doc ?? document).querySelector<HTMLElement>(a) : a)).filter(shown);
/** Puts the focus in an area: the current item of a list rather than the first. */
export function enter(a: HTMLElement) {
  const l = reachable(a), at = l.find((x) => x.matches('[aria-current=true], [aria-current=step], [aria-selected=true], .on')) ?? l[0] ?? a;
  if (at === a && !a.hasAttribute('tabindex')) a.tabIndex = -1;
  at.focus({ focusVisible: true } as any);
}
export function goArea(d: number, from?: 'start' | 'end') {
  const l = areasNow(), at = from ? (from === 'start' ? -1 : l.length) : l.findIndex((a) => a.contains(document.activeElement)), to = from || at >= 0 ? at + d : d > 0 ? 0 : l.length - 1;
  if (l[to]) return enter(l[to]);
  if (!nav!.out?.(d) && l.length) enter(l[(to + l.length) % l.length]);
}
/** Up and down in the menu where the focus is. */
const MENUS = '.mb-drop, .tb-menu, #menu, #board-menu, #more-menu, #pin-menu, [role=menu]';
export function initKeyNav(n: Nav) {
  nav = n;
  const doc = n.doc ?? document;
  doc.addEventListener('pointerdown', () => (byKeys = false), true);
  doc.addEventListener('keydown', (e) => {
    if (!/^(Control|Shift|Alt|Meta)$/.test(e.key)) byKeys = true;
    if (e.key === 'F6' && !e.ctrlKey && !e.altKey && !n.top?.()) return e.preventDefault(), e.stopPropagation(), goArea(e.shiftKey ? -1 : 1);
    const at = doc.activeElement as HTMLElement | null, menu = at?.closest<HTMLElement>(MENUS);
    if (menu && /^(ArrowUp|ArrowDown|Home|End)$/.test(e.key) && !at!.matches('select, input:not([type=checkbox]), textarea')) {
      const l = reachable(menu), k = l.indexOf(at!), to = e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : (k + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length;
      return e.preventDefault(), e.stopPropagation(), l[to]?.focus();
    }
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) {
      const top = n.top?.();
      if (!top) return;
      const l = reachable(top), k = l.indexOf(at!), last = e.shiftKey ? 0 : l.length - 1;
      if (l.length && (k < 0 || k === last)) e.preventDefault(), e.stopPropagation(), l[k < 0 ? (e.shiftKey ? l.length - 1 : 0) : e.shiftKey ? l.length - 1 : 0].focus();
      return;
    }
    // a line that is not a button answers like one
    if ((e.key === 'Enter' || e.key === ' ') && at?.dataset.asButton !== undefined && e.target === at) e.preventDefault(), e.stopPropagation(), at.click();
  }, true);
  // a menu opened with the keyboard gives the focus to its first line, and gives it back when it closes
  let back: HTMLElement | null = null, had = false;
  const look = () => {
    if (n.lines) doc.querySelectorAll<HTMLElement>(n.lines).forEach((x) => { if (x.tabIndex < 0 && !x.hasAttribute('tabindex')) (x.tabIndex = 0), x.setAttribute('role', x.getAttribute('role') ?? 'button'), (x.dataset.asButton = ''); });
    const open = Array.from(doc.querySelectorAll<HTMLElement>(MENUS)).filter(shown), win = n.top?.() ?? undefined, box = open.at(-1) ?? win;
    if (box && byKeys && !box.contains(doc.activeElement)) {
      if (!had) back = doc.activeElement as HTMLElement;
      const first = reachable(box).filter((x) => !x.matches('.win-x'))[0] ?? reachable(box)[0];
      first?.focus({ focusVisible: true } as any);
    } else if (!box && had && byKeys && back?.isConnected && (doc.activeElement === doc.body || !doc.activeElement)) back.focus({ focusVisible: true } as any);
    had = !!box;
  };
  let soon = 0;
  // the drawings (blocks, montage) change all the time and hold no menu
  new MutationObserver((l) => { if (!soon && l.some((m) => !(m.target instanceof SVGElement))) soon = window.setTimeout(() => ((soon = 0), look()), 30); }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  look();
}
/** A bar between two areas moves with the arrows. */
export function slides(bar: HTMLElement, name: string, vertical: boolean, by: (d: number) => void) {
  bar.tabIndex = 0, bar.setAttribute('role', 'separator'), bar.setAttribute('aria-label', name), bar.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');
  bar.addEventListener('keydown', (e) => {
    const d = vertical ? (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0) : e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (d) e.preventDefault(), e.stopPropagation(), by(d * (e.shiftKey ? 80 : 20));
  });
}
/** Said by a screen reader, seen by nobody. */
export function speak(text: string) {
  let p = document.getElementById('said');
  if (!p) (p = document.createElement('div')), (p.id = 'said'), p.setAttribute('role', 'status'), (p.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'), document.body.append(p);
  p.textContent = text;
}
export interface Pick { label: string; more?: string; run: () => void }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** A list where one types to find: arrows, then Enter. */
export function choose(title: string, all: Pick[], hint: string, order?: (words: string) => Pick[]) {
  document.getElementById('key-pick')?.remove();
  const back = document.activeElement as HTMLElement | null, box = document.createElement('div');
  box.id = 'key-pick';
  box.innerHTML = `<div class="cp-panel" role="dialog" aria-label="${esc(title)}"><b class="kp-t">${esc(title)}</b><input placeholder="${esc(hint)}" aria-label="${esc(hint)}" role="combobox" aria-expanded="true" aria-controls="kp-l" spellcheck="false"><div class="cp-list" id="kp-l" role="listbox"></div></div>`;
  document.body.append(box);
  const input = box.querySelector('input')!, list = box.querySelector<HTMLElement>('.cp-list')!;
  let l = all, sel = 0;
  const draw = () => {
    const w = fold(input.value).split(/\s+/).filter(Boolean);
    l = !w.length ? all : order ? order(input.value) : all.filter((x) => w.every((y) => fold(x.label + ' ' + (x.more ?? '')).includes(y)));
    sel = Math.max(0, Math.min(sel, l.length - 1));
    list.innerHTML = l.slice(0, 80).map((x, i) => `<div class="cp-it${i === sel ? ' on' : ''}" id="kp-${i}" role="option" aria-selected="${i === sel}" data-i="${i}"><span>${esc(x.label)}</span><small>${esc(x.more ?? '')}</small></div>`).join('');
    input.setAttribute('aria-activedescendant', 'kp-' + sel), list.children[sel]?.scrollIntoView({ block: 'nearest' });
  };
  const end = (x?: Pick) => (box.remove(), back?.isConnected && back.focus({ focusVisible: true } as any), x?.run());
  input.oninput = () => ((sel = 0), draw());
  box.onkeydown = (e) => {
    e.stopPropagation();
    const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
    if (d) e.preventDefault(), (sel = Math.max(0, Math.min(l.length - 1, sel + d))), draw();
    else if (e.key === 'Enter') e.preventDefault(), l[sel] && end(l[sel]);
    else if (e.key === 'Escape') e.preventDefault(), end();
    else if (e.key === 'Tab') e.preventDefault();
  };
  box.onclick = (e) => { const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i; if (i) end(l[Number(i)]); else if (e.target === box) end(); };
  draw(), input.focus();
}
