/* One look for every window: a plain title at the top left, a cross at the top right, the main button at the bottom right.
 * The screen editors fill the whole space under the bar of the studio, with their main button at the top right.
 * The windows are written in many files and redraw themselves: they are dressed here, after each change. */
import { icon } from './icons';

/** Editors that take the whole window. */
const FULL = ['drawings', 'sprite-dlg', 'page-dlg', 'menu-dlg', 'lcd-dlg', 'glyph-dlg', 'font-dlg', 'dash-dlg', 'seg-dlg', 'web-dlg', 'sm-dlg'];
/** Windows that open at the right, over the panels: always the same place. */
const SIDE = ['imp-dlg', 'hist-dlg', 'prefs-dlg', 'share-dlg', 'board-dlg', 'cal-dlg', 'cmp-dlg', 'mem-dlg', 'mir-dlg', 'spd-dlg', 'scrfix-dlg', 'test-dlg', 'st-dlg', 'scn-dlg', 'ba-dlg', 'wup-dlg', 'explain-dlg', 'why-dlg', 'lib-dlg', 'tidy-dlg', 'rep-dlg', 'ideas', 'curve-dlg', 'custom-dlg', 'swap-dlg', 'sd-dlg'];
/** Signs used as icons in the buttons, and the drawn icon that replaces each. */
const SIGNS: Record<string, string> = { '✏': 'pencil', '⌫': 'eraser', '╱': 'line', '▭': 'rect', '◯': 'circle', '🪣': 'fill', '🖌': 'brush', '▦': 'pattern', '📥': 'export', '↶': 'undo', '↷': 'redo', '🗑': 'trash', '📋': 'menu', '📄': 'page', '➕': 'plus', '▬': 'bar', '☺': 'smile', '?': 'help' };
const LEAD = /^(?:(?![▶⏸⏹])[\p{Extended_Pictographic}▭▦ƒ↕]\uFE0F?\s*)+(?=\S)/u;
const plain = (el: Element | null) => {
  const n = el?.firstChild;
  if (n?.nodeType === 3 && LEAD.test(n.nodeValue!)) n.nodeValue = n.nodeValue!.replace(LEAD, '');
};
const CLOSERS = '[data-a="close"], [data-ed="close"], [data-l="close"], button[id$="-close"]';

function dress(box: HTMLElement, panel: HTMLElement) {
  const full = FULL.includes(box.id);
  box.classList.toggle('win-full', full);
  if (SIDE.includes(box.id) && !box.classList.contains('win-side')) {
    box.classList.add('win-side');
    document.querySelectorAll<HTMLElement>('body > .win-side').forEach((o) => o !== box && (Array.from(o.querySelectorAll<HTMLElement>('.dr-head button')).filter((b) => b.matches(CLOSERS)).pop()?.click(), 0)); // one at a time
  }
  const head = panel.querySelector<HTMLElement>(':scope > .dr-head');
  plain(head?.querySelector(':scope > b') ?? null);
  const x = head && Array.from(head.querySelectorAll<HTMLElement>(CLOSERS)).pop();
  if (x && !x.querySelector('svg')) {
    const name = x.textContent!.trim();
    if (name.length > 1) x.setAttribute('aria-label', name), (x.title ||= name);
    x.innerHTML = icon('close');
    x.classList.add('win-x');
  }
  panel.querySelectorAll<HTMLElement>('.dr-head button, .ps-tools button').forEach((b) => {
    const name = b.childElementCount ? undefined : SIGNS[b.textContent!.replace('\uFE0F', '').trim()];
    if (name) b.innerHTML = icon(name);
  });
  const mains = Array.from(panel.querySelectorAll<HTMLElement>('button.primary'));
  mains.forEach(plain);
  const seenMains = mains.filter((b) => b.offsetParent);
  // the main button: only when there is no doubt (one button, not a step of a list nor a card)
  const main = seenMains.length === 1 && !seenMains[0].closest('li, .dr-head, details, [class*=card], .ps3-side') ? seenMains[0] : null;
  const row = !full && main?.closest<HTMLElement>('.insp-row');
  panel.querySelectorAll('.win-main, .win-foot').forEach((e) => e !== main && e !== row && e.classList.remove('win-main', 'win-foot'));
  main?.classList.add('win-main');
  if (row) row.classList.add('win-foot');
  panel.classList.toggle('has-main', full && !!main);
  // the drawing takes the space there is (the pencil follows: it measures the canvas)
  const cv = ['drawings', 'sprite-dlg'].includes(box.id) && panel.querySelector<HTMLCanvasElement>('.ps3-stage > canvas');
  const stage = cv && cv.parentElement!;
  if (cv && stage && cv.width) {
    const k = Math.min(2, (stage.clientWidth - 24) / cv.width, (stage.clientHeight - 210) / cv.height);
    cv.style.width = k > 1 ? Math.floor(cv.width * k) + 'px' : '';
    if (k > 1) (cv.style.height = 'auto'), (cv.style.flex = 'none');
  }
}

const seen = new WeakSet<HTMLElement>();
function watch(box: HTMLElement) {
  if (seen.has(box)) return;
  const panel = () => box.querySelector<HTMLElement>(':scope > .dr-panel');
  if (!panel()) return;
  seen.add(box);
  box.classList.toggle('win-full', FULL.includes(box.id)); // its size, at once
  let soon = 0, late = 0;
  const run = () => {
    cancelAnimationFrame(soon), clearTimeout(late), (soon = 0);
    const p = panel();
    if (p) dress(box, p);
  };
  // on the next frame: after the translation, before the user sees anything
  // (and without a frame, when the window is not being drawn, a little later)
  const ask = () => { if (!soon) (soon = requestAnimationFrame(run)), (late = window.setTimeout(run, 150)); };
  new MutationObserver(ask).observe(box, { childList: true, subtree: true });
  ask();
}

const top = () => Array.from(document.querySelectorAll<HTMLElement>('body > *')).filter((b) => b.querySelector(':scope > .dr-panel') && b.offsetWidth && b.id !== 'shortcuts').pop();

export function initWindows() {
  const scan = () => Array.from(document.body.children).forEach((n) => n instanceof HTMLElement && watch(n));
  new MutationObserver(scan).observe(document.body, { childList: true });
  scan();
  // Escape closes the window on top, whatever it is (Blockly marks the key as used even when it did nothing)
  let open: HTMLElement | undefined;
  window.addEventListener('keydown', (e) => void (e.key === 'Escape' && (open = top())), true);
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open?.isConnected || open !== top()) return;
    open.querySelector<HTMLElement>('.win-x')?.click();
  });
}
