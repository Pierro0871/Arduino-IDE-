/* What a screen reader says: every button, field and window has a name in words, also the ones that only show a sign.
 * The windows are written in many files and redraw themselves: the names are given here, after each change.
 * Used by the blocks and by the app around them. */
const WORDS = /[\p{L}\p{N}]{2}|^[\p{L}\p{N}]$/u;
const SIGN: Record<string, string> = {
  '✕': 'Fermer', '×': 'Fermer', '←': 'Vers la gauche', '→': 'Vers la droite', '↑': 'Vers le haut', '↓': 'Vers le bas', '▲': 'Précédent', '▼': 'Suivant', '▾': 'Autres actions', '…': 'Autres actions', '⋯': 'Autres actions',
  '‹': 'Précédent', '›': 'Suivant', '+': 'Ajouter', '−': 'Moins', '-': 'Moins', '▶': 'Lancer', '⏸': 'Pause', '⏹': 'Arrêter', '■': 'Arrêter', '↶': 'Annuler', '↷': 'Rétablir', '🗑': 'Supprimer', '✎': 'Modifier', '✏': 'Modifier', '⧉': 'Copier', '⚙': 'Réglages', '»': 'Replier', '«': 'Déplier', '➤': 'Envoyer', '✔': 'Oui', '✘': 'Non',
};
const CONTROLS = 'button, input:not([type=hidden]), select, textarea, a[href], [role=button], [role=slider], [tabindex="0"]';
const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').replace(/[\s:]+$/, '').trim();
const wordy = (s: string) => WORDS.test(s) && s.length < 90;

/** The words written just before a field, else those of its line, else the title of its group or window. */
function around(e: Element): string {
  for (let n: Node | null = e.previousSibling, k = 0; n && k < 3; n = n.previousSibling) {
    if (n.nodeType === 1 && (n as Element).matches(CONTROLS)) break; // the words belong to the field before
    const s = clean(n.textContent);
    if (s && n.nodeType !== 8) { if (wordy(s)) return s; k++; }
  }
  for (let p = e.parentElement, k = 0; p && k < 7; p = p.parentElement, k++) {
    const h = Array.from(p.children).find((c) => !c.contains(e) && !!(c.compareDocumentPosition(e) & 4) && c.matches('b, strong, label, legend, h2, h3, h4, .section-head, .dr-head, summary, small, span'));
    const s = clean(h?.matches('.dr-head') ? h.querySelector('b, strong')?.textContent : h?.textContent);
    if (s && wordy(s)) return s;
  }
  return '';
}
/** Names one control that has none, or keeps the name given here before up to date. */
export function nameOf(e: HTMLElement, t: (s: string) => string): string {
  if (e.hasAttribute('aria-labelledby') || (e.hasAttribute('aria-label') && !e.hasAttribute('data-named'))) return '';
  const field = /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName), title = clean(e.title);
  if (field) {
    if (Array.from((e as HTMLInputElement).labels ?? []).some((l) => wordy(clean(Array.from(l.childNodes).filter((n) => n !== e && !(n.nodeType === 1 && (n as Element).matches('select, input, textarea'))).map((n) => n.textContent).join(' '))))) return '';
    if (/^(submit|button)$/.test((e as HTMLInputElement).type)) return '';
    return title || clean((e as HTMLInputElement).placeholder) || around(e) || (e.tagName === 'SELECT' && /^\+/.test((e as HTMLSelectElement).options[0]?.text ?? '') ? clean((e as HTMLSelectElement).options[0].text.slice(1)) : '');
  }
  const text = clean(e.textContent);
  // the words of a button with a picture disappear in a small window: the name stays
  if (WORDS.test(text)) return e.firstElementChild?.tagName === 'svg' && !title && text.length < 90 ? text : '';
  const color = !text && e.style.background ? clean(e.dataset.c ?? e.dataset.color ?? '') : '';
  return title || (e.querySelector('svg title')?.textContent ?? '') || (SIGN[text.replace('\uFE0F', '')] ? t(SIGN[text.replace('\uFE0F', '')]) : '') || (color ? t('Couleur') + ' ' + color : '') || (text || e.matches('[tabindex]') ? around(e) : '');
}
const inBlocks = (n: Node) => n instanceof SVGElement || (n instanceof Element && !!n.closest('.blocklySvg, .blocklyWidgetDiv, .blocklyDropDownDiv, .cm-editor'));

export function initNames(t: (s: string) => string, doc: Document = document) {
  let ids = 0;
  const one = (e: HTMLElement) => {
    const n = nameOf(e, t);
    if (n) { if (e.getAttribute('aria-label') !== n) e.setAttribute('aria-label', n); e.setAttribute('data-named', ''); }
    else if (e.hasAttribute('data-named')) e.removeAttribute('data-named'), e.removeAttribute('aria-label');
    // one choice among several, shown by its color only
    if (e.tagName === 'BUTTON' && !e.hasAttribute('role') && e.parentElement) {
      const group = Array.from(e.parentElement.children).filter((x) => x.tagName === 'BUTTON');
      if (group.length > 1 && group.some((x) => x.classList.contains('on'))) e.setAttribute('aria-pressed', String(e.classList.contains('on'))), e.setAttribute('data-press', '');
      else if (e.hasAttribute('data-press')) e.removeAttribute('aria-pressed'), e.removeAttribute('data-press');
    }
  };
  const window_ = (p: HTMLElement) => {
    if (!p.hasAttribute('role') && p.tagName !== 'DIALOG') p.setAttribute('role', 'dialog');
    if (p.hasAttribute('aria-labelledby') ? doc.getElementById(p.getAttribute('aria-labelledby')!) : p.hasAttribute('aria-label')) return;
    const h = p.querySelector<HTMLElement>('.dr-head > b, .dr-head > strong, .lv-head > b, h2, :scope > p, :scope > form > p');
    if (h) p.setAttribute('aria-labelledby', (h.id ||= 'win-t' + ++ids));
  };
  const all = (r: Element) => {
    if (inBlocks(r)) return;
    if (r.matches(CONTROLS)) one(r as HTMLElement);
    r.querySelectorAll<HTMLElement>(CONTROLS).forEach((e) => inBlocks(e) || one(e));
    r.querySelectorAll<HTMLElement>('.dr-panel, dialog, #live-scr').forEach(window_);
    const w = r.closest<HTMLElement>('.dr-panel, dialog, #live-scr');
    if (w) window_(w);
  };
  const dirty = new Set<Element>();
  let soon = 0;
  const flush = () => {
    soon = 0;
    const l = Array.from(dirty).filter((e) => e.isConnected);
    dirty.clear();
    for (const e of l) if (!l.some((o) => o !== e && o.contains(e))) all(e);
  };
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData' && !m.target.parentElement?.closest('button')) continue;
      const e = m.target.nodeType === 1 ? (m.target as Element) : m.target.parentElement;
      if (!e || inBlocks(e) || (m.type === 'attributes' && !e.matches(CONTROLS))) continue;
      dirty.add(m.type === 'attributes' && m.attributeName === 'class' ? e.parentElement ?? e : e);
    }
    if (dirty.size) soon ||= window.setTimeout(flush, 120);
  }).observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'class', 'placeholder'] });
  all(doc.body);
}
