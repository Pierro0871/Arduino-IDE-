/* The window in the chosen language: it is written in French, and each text is changed as it arrives on the page. */
import { lang, setLang, t } from '../../webview/i18n';
import { toEnglish } from './words';

export { lang };
/** How dates are written. */
export const LOC = lang === 'en' ? 'en-GB' : 'fr-FR';
export const say = (s: string) => (lang === 'en' ? toEnglish(s, t) : s);
/** The code, what the person writes and what the board says are never changed. */
const OWN = '.cm-content, .cm-gutters, .cm-panels code, pre, code, textarea, script, style, [data-own]', INSIDE = '.cm-content [contenteditable=false]:not(.cm-ghost)';
const ATTRS = ['title', 'placeholder', 'aria-label', 'data-tip', 'alt', 'label'];
const mine = (e: Element | null | undefined) => { const o = e?.closest(OWN); return !!o && !(o.matches('.cm-content') && e!.closest(INSIDE)); };
function text(n: Node) {
  const v = n.nodeValue ?? '', s = v.trim();
  if (!s || mine(n.parentElement)) return;
  const e = say(s);
  if (e !== s) n.nodeValue = v.replace(s, () => e);
}
function attrs(el: Element) {
  for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const e = say(v); if (e !== v) el.setAttribute(a, e); } }
}
function all(root: Element) {
  attrs(root), root.querySelectorAll('[title],[placeholder],[aria-label],[data-tip],[alt],[label]').forEach(attrs);
  const w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT), l: Node[] = [];
  while (w.nextNode()) l.push(w.currentNode);
  l.forEach(text);
}
/** Follows a page: this one, or one taken out in its own window. */
export function follow(d: Document) {
  if (lang === 'fr') return;
  d.documentElement.lang = lang;
  all(d.body);
  const W = d.defaultView as Window & typeof globalThis;
  new W.MutationObserver((l) => {
    for (const m of l) {
      if (m.type === 'attributes') attrs(m.target as Element);
      else if (m.type === 'characterData') text(m.target);
      else m.addedNodes.forEach((n) => (n.nodeType === 1 ? all(n as Element) : n.nodeType === 3 && text(n)));
    }
  }).observe(d.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
export const speak = (l: string) => setLang(l === 'en' ? 'en' : 'fr');
