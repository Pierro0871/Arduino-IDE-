/* The window of « Ranger en plusieurs fichiers ». */
import { coloured } from './bits';
import { $, esc, modal, toast } from './base';
import type { Files } from './lang';
import { ENGLISH, fileName, pieces, split } from './split';
import { lang } from './tr';

export function tidyFiles(h: { files: Files; main: string; apply(now: Files, before: Files): Promise<void> }) {
  const l = pieces(h.files[h.main]), free = l.filter((p) => !p.why);
  if (!free.length) return toast('info', 'Rien à ranger : ce programme n’a que setup() et loop(). Mets d’abord des morceaux dans des fonctions (sélection, puis clic droit).');
  if (lang === 'en') for (const p of l) p.to_ = ENGLISH[p.to_] ?? p.to_;
  const names = new Set([...(lang === 'en' ? Object.values(ENGLISH) : Object.keys(ENGLISH)), ...free.map((p) => p.to_)].filter(Boolean));
  for (const f of Object.keys(h.files)) if (/\.ino$/.test(f) && f !== h.main) names.add(f.slice(0, -4));
  let see = h.main;
  const d = modal(`<h2>Ranger en plusieurs fichiers</h2><p class="hint">Chaque fonction va dans l’onglet de son sujet. Le programme fait exactement la même chose. Change ce que tu veux avant de valider.</p>
    <div class="sf"><div class="scroll" id="sf-l"></div><div class="sf-see"><div class="tabs" role="tablist" id="sf-t"></div><pre class="scroll" id="sf-c"></pre></div></div>
    <footer><button id="sf-none">Tout laisser ensemble</button><button data-v="">Annuler</button><button class="main" id="sf-go">Ranger</button></footer>`, () => {});
  d.classList.add('huge');
  const draw = () => {
    const out = split(h.files, h.main, l), main = h.main.slice(0, -4);
    $('#sf-l', d).innerHTML = l.map((p, i) => `<label${p.why ? ' class="stay"' : ''}><span><code>${esc(p.name)}()</code><small>${p.why ? esc(p.why) : `${p.lines} ligne${p.lines > 1 ? 's' : ''}`}</small></span><select data-i="${i}"${p.why ? ' disabled' : ''}><option value="">${esc(main)}</option>${[...names].map((n) => `<option value="${esc(n)}"${p.to_ === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option value="+">Autre nom…</option></select></label>`).join('');
    if (out[see] === undefined) see = h.main;
    $('#sf-t', d).innerHTML = Object.keys(out).sort((a, b) => Number(b === h.main) - Number(a === h.main) || a.localeCompare(b)).map((f) => `<button role="tab" data-f="${esc(f)}" class="${f === see ? 'on' : ''}">${esc(f)} <small>${out[f].split('\n').length}</small></button>`).join('');
    $('#sf-c', d).innerHTML = coloured(out[see]);
    $<HTMLButtonElement>('#sf-go', d).disabled = Object.keys(out).length < 2;
  };
  draw();
  $('#sf-l', d).onchange = (e) => {
    const s = e.target as HTMLSelectElement, p = l[Number(s.dataset.i)];
    if (s.value !== '+') return (p.to_ = s.value), (see = p.to_ ? p.to_ + '.ino' : h.main), draw();
    const box = document.createElement('input');
    (box.placeholder = 'nom du fichier'), box.setAttribute('aria-label', 'Nom du fichier'), s.replaceWith(box), box.focus();
    const done = () => { const n = fileName(box.value); if (n && n + '.ino' !== h.main) names.add(n), (p.to_ = n), (see = n + '.ino'); draw(); };
    box.onblur = done, (box.onkeydown = (k) => { if (k.key === 'Enter') k.preventDefault(), box.blur(); });
  };
  $('#sf-t', d).onclick = (e) => { const f = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.f; if (f) (see = f), draw(); };
  $('#sf-none', d).onclick = () => { for (const p of l) p.to_ = ''; draw(); };
  $('#sf-go', d).onclick = () => { const out = split(h.files, h.main, l), before = Object.fromEntries(Object.keys(out).filter((f) => h.files[f] !== undefined).map((f) => [f, h.files[f]])); d.close(), void h.apply(out, before); };
}
