/* « Historique du fichier »: a line of time, what differs from now, and the way back for all the file or for one function. */
import { LOC } from './tr';
import { coloured } from './bits';
import { diff } from './diff';
import { look } from './lang';

export interface Version { at: number; size: number }
interface Host { files: string[]; file: string; list(f: string): Promise<Version[]>; read(f: string, at: number): Promise<string>; now(f: string): string; put(f: string, text: string, what: string): Promise<void>; modal(html: string): HTMLDialogElement; icon(n: string, s?: number): string }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const day = (t: number) => { const d = new Date(t), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? 'aujourd’hui' : d.toDateString() === y.toDateString() ? 'hier' : d.toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' }); };
const hour = (t: number) => new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
/** The functions of a text, each with the comment stuck above it. */
export function blocksOf(text: string): Map<string, { from: number; to: number }> {
  const out = new Map<string, { from: number; to: number }>();
  for (const d of look(text).decls) if (d.node.name === 'FunctionDefinition' && !d.scope && !d.member && !out.has(d.name)) {
    let from = text.lastIndexOf('\n', d.node.from - 1) + 1;
    for (;;) { const p = text.lastIndexOf('\n', from - 2) + 1; if (from > 0 && p < from && /^\s*\/\//.test(text.slice(p, from))) from = p; else break; }
    out.set(d.name, { from, to: d.node.to });
  }
  return out;
}
/** One function takes the text that it had; the rest does not move. */
export function backOne(now: string, was: string, name: string): string | null {
  const a = blocksOf(was).get(name), b = blocksOf(now).get(name);
  if (!a) return null;
  const t = was.slice(a.from, a.to);
  return b ? now.slice(0, b.from) + t + now.slice(b.to) : now.trimEnd() + '\n\n' + t + '\n';
}
/** Two texts side by side. `take`: each change can be taken from the left. */
export function table(was: string, now: string, heads: [string, string] = ['Cette version', 'Maintenant'], take = false): string {
  const a = was.split('\n'), b = now.split('\n'), h = diff(a, b);
  if (!h.length) return '<p class="hint">Pareil que maintenant.</p>';
  let html = '', ia = 0, ib = 0;
  const row = (l: string | undefined, ln: number, r: string | undefined, rn: number, cls = '') => (html += `<tr${cls ? ` class="${cls}"` : ''}><td>${l === undefined ? '' : ln}</td><td class="${cls && l !== undefined ? 'was' : ''}"><code>${l === undefined ? '' : coloured(l) || ' '}</code></td><td>${r === undefined ? '' : rn}</td><td class="${cls && r !== undefined ? 'now' : ''}"><code>${r === undefined ? '' : coloured(r) || ' '}</code></td></tr>`);
  const same = (n: number, first: boolean, last: boolean) => { for (let i = 0; i < n; i++, ia++, ib++) { if (n > 7 && (first ? i < n - 3 : last ? i > 2 : i > 2 && i < n - 3)) { if (i === (first ? 0 : 3)) html += '<tr class="gap"><td colspan="4">⋯</td></tr>'; continue; } row(a[ia], ia + 1, b[ib], ib + 1); } };
  h.forEach((k, i) => { same(k.a0 - ia, !i, false); if (take) html += `<tr class="take"><td colspan="4"><button data-grab="${i}">${k.a1 === k.a0 ? 'Enlever ces lignes chez moi' : k.b1 === k.b0 ? 'Ajouter ces lignes chez moi' : 'Reprendre ces lignes'}</button></td></tr>`; for (let j = 0; j < Math.max(k.a1 - k.a0, k.b1 - k.b0); j++) row(k.a0 + j < k.a1 ? a[k.a0 + j] : undefined, k.a0 + j + 1, k.b0 + j < k.b1 ? b[k.b0 + j] : undefined, k.b0 + j + 1, 'dif'); (ia = k.a1), (ib = k.b1); });
  same(a.length - ia, false, true);
  return `<table><thead><tr><th></th><th>${esc(heads[0])}</th><th></th><th>${esc(heads[1])}</th></tr></thead><tbody>${html}</tbody></table>`;
}
export async function showPast(h: Host) {
  let file = h.file, l: Version[] = [], at = 0, fn = '', was = '', turn = 0;
  const d = h.modal(`<h2>Historique</h2><div class="row"><select id="h-file" aria-label="Fichier">${h.files.map((f) => `<option${f === file ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select><select id="h-fn" aria-label="Partie du fichier"></select><span class="fill"></span><b id="h-when"></b></div><div id="h-line"><button data-h="-1" title="Plus ancienne">${h.icon('undo', 14)}</button><div id="h-track"></div><button data-h="1" title="Plus récente">${h.icon('redo', 14)}</button></div><div id="h-dif"></div><div class="row"><span id="h-sum" class="hint"></span><span class="fill"></span><button data-v="">Fermer</button><button class="main" id="h-back">Revenir à cette version</button></div>`);
  d.classList.add('huge', 'past');
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => d.querySelector<T>(s)!;
  /** The oldest at the left. The days are told where they begin. */
  const line = () => { let last = ''; $('#h-track').innerHTML = [...l].reverse().map((v, i) => { const k = l.length - 1 - i, dd = day(v.at), first = dd !== last; last = dd; return `<button data-k="${k}"${k === at ? ' class="on" aria-current="true"' : ''} title="${dd} ${hour(v.at)}" aria-label="${dd} ${hour(v.at)}"><i></i>${first ? `<small>${esc(dd)}</small>` : ''}</button>`; }).join(''); };
  const draw = async () => {
    const mine = ++turn, v = l[at], now = h.now(file);
    d.querySelectorAll<HTMLElement>('#h-track [data-k]').forEach((b) => b.classList.toggle('on', Number(b.dataset.k) === at));
    d.querySelector('#h-track .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $<HTMLButtonElement>('#h-back').disabled = true;
    if (!v) { $('#h-dif').innerHTML = '<p class="hint">Pas encore de version. Elles se gardent toutes seules pendant que tu écris.</p>'; return; }
    was = await h.read(file, v.at);
    if (mine !== turn) return;
    $('#h-when').textContent = `${day(v.at)} à ${hour(v.at)}`;
    const names = [...new Set([...blocksOf(was).keys(), ...blocksOf(now).keys()])];
    if (fn && !names.includes(fn)) fn = '';
    $('#h-fn').innerHTML = `<option value="">Tout le fichier</option>` + names.map((n) => `<option value="${esc(n)}"${n === fn ? ' selected' : ''}>${esc(n)}()</option>`).join('');
    const cut = (t: string) => { const b = fn ? blocksOf(t).get(fn) : undefined; return fn ? (b ? t.slice(b.from, b.to) : '') : t; }, a = cut(was), b = cut(now), n = diff(a.split('\n'), b.split('\n')).reduce((x, k) => x + Math.max(k.a1 - k.a0, k.b1 - k.b0), 0);
    $('#h-dif').innerHTML = table(a, b);
    $('#h-dif .dif')?.scrollIntoView({ block: 'center' });
    $('#h-sum').textContent = n ? `${n} ligne${n > 1 ? 's' : ''} différente${n > 1 ? 's' : ''}` : '';
    $('#h-back').textContent = fn ? `Remettre seulement ${fn}()` : 'Revenir à cette version';
    $<HTMLButtonElement>('#h-back').disabled = !n || (!!fn && !a);
  };
  const load = async () => { l = await h.list(file); const now = h.now(file); at = 0; if (l[0] && (await h.read(file, l[0].at)) === now && l[1]) at = 1; line(), await draw(); };
  $('#h-file').onchange = (e) => { file = (e.target as HTMLSelectElement).value, (fn = ''), void load(); };
  $('#h-fn').onchange = (e) => { fn = (e.target as HTMLSelectElement).value, void draw(); };
  const step = (n: number) => { at = Math.max(0, Math.min(l.length - 1, at - n)), void draw(); };
  $('#h-line').onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (b?.dataset.h) step(Number(b.dataset.h)); else if (b?.dataset.k) (at = Number(b.dataset.k)), void draw(); };
  d.addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key) && !(e.target as HTMLElement).closest('select')) e.preventDefault(), step(e.key === 'ArrowLeft' ? -1 : 1); });
  $('#h-back').onclick = async () => { const now = h.now(file), text = fn ? backOne(now, was, fn) : was; if (text === null) return; d.close(); await h.put(file, text, fn ? `${fn}() a repris son texte de ${day(l[at].at)} à ${hour(l[at].at)}` : `${file} est revenu à ${day(l[at].at)} ${hour(l[at].at)}`); };
  await load();
}
