/* « Comparer deux projets »: the other one at the left, this one at the right; a change, a function or a file can be taken. The other project is only read. */
import { icon } from '../../webview/icons';
import { $, call, esc, modal } from './base';
import { diff, pairs, undo, type Other } from './diff';
import type { Files } from './lang';
import { backOne, blocksOf, table } from './past';

export async function compare(h: { name: string; files(): Files; put(file: string, text: string, what: string): Promise<void>; projects: { dir: string; name: string }[] }) {
  const main = h.name + '.ino', SAID = { same: 'identique', changed: 'différent', other: 'seulement dans l’autre', mine: 'seulement ici' };
  let o: Other | null = null, file = main, fn = '';
  const d = modal(`<h2>Comparer deux projets</h2><div class="row"><select id="cp-p" aria-label="Autre projet"><option value="">Choisis l’autre projet…</option>${h.projects.map((p) => `<option value="${esc(p.dir)}">${esc(p.name)}</option>`).join('')}</select><button id="cp-o">${icon('folder', 15)}Autre dossier…</button><select id="cp-fn" aria-label="Partie du fichier" hidden></select><span class="fill"></span><span id="cp-sum" role="status"></span></div>
    <div class="cp"><div id="cp-f" class="scroll"></div><div id="cp-d" class="scroll"><p class="hint">L’autre projet est seulement lu : il ne change pas.</p></div></div><footer><button data-v="">Fermer</button><button class="main" id="cp-all" disabled>Reprendre ce fichier</button></footer>`, () => {});
  d.classList.add('huge', 'past');
  const cut = (t: string) => { const b = fn ? blocksOf(t).get(fn) : undefined; return fn ? (b ? t.slice(b.from, b.to) : '') : t; };
  const draw = () => {
    if (!o) return;
    const l = pairs(o, h.files(), main), p = l.find((x) => x.file === file) ?? l[0];
    file = p.file;
    $('#cp-f', d).innerHTML = l.map((x) => `<button data-f="${esc(x.file)}" class="${x.file === file ? 'on ' : ''}${x.state}"><b>${esc(x.file)}</b><small>${SAID[x.state]}</small></button>`).join('');
    const names = [...new Set([...blocksOf(p.was).keys(), ...blocksOf(p.now).keys()])], sel = $<HTMLSelectElement>('#cp-fn', d);
    if (!names.includes(fn)) fn = '';
    sel.hidden = !names.length;
    sel.innerHTML = '<option value="">Tout le fichier</option>' + names.map((n) => `<option value="${esc(n)}"${n === fn ? ' selected' : ''}>${esc(n)}()${cutOf(p.was, n) === cutOf(p.now, n) ? '' : ' ≠'}</option>`).join('');
    const a = cut(p.was), b = cut(p.now), hunks = diff(a.split('\n'), b.split('\n')), n = hunks.reduce((x, k) => x + Math.max(k.a1 - k.a0, k.b1 - k.b0), 0);
    $('#cp-d', d).innerHTML = a === b ? '<p class="hint">Pareil dans les deux projets.</p>' : table(a, b, [o.name, h.name], !fn);
    $('#cp-d .dif', d)?.scrollIntoView({ block: 'center' });
    $('#cp-sum', d).textContent = n ? `${n} ligne${n > 1 ? 's' : ''} différente${n > 1 ? 's' : ''}` : '';
    const all = $<HTMLButtonElement>('#cp-all', d);
    all.textContent = fn ? `Reprendre ${fn}()` : 'Reprendre ce fichier', (all.disabled = a === b || (fn ? !a : p.state === 'mine'));
  };
  const cutOf = (t: string, n: string) => { const b = blocksOf(t).get(n); return b ? t.slice(b.from, b.to) : ''; };
  const load = async (dir?: string) => {
    const r: (Other & { dir: string }) | null = await call('peek', dir);
    if (!r) return;
    const s = $<HTMLSelectElement>('#cp-p', d);
    if (![...s.options].some((x) => x.value === r.dir)) s.add(new Option(r.name, r.dir));
    (s.value = r.dir), (o = r), (file = main), (fn = ''), draw();
  };
  $('#cp-p', d).onchange = (e) => { const v = (e.target as HTMLSelectElement).value; if (v) void load(v); };
  $('#cp-o', d).onclick = () => void load();
  $('#cp-fn', d).onchange = (e) => { (fn = (e.target as HTMLSelectElement).value), draw(); };
  $('#cp-f', d).onclick = (e) => { const f = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.f; if (f) (file = f), (fn = ''), draw(); };
  const take = async (text: string, what: string) => { await h.put(file, text, what), draw(); };
  $('#cp-d', d).onclick = async (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-grab]')?.dataset.grab, p = o && pairs(o, h.files(), main).find((x) => x.file === file);
    if (k === undefined || !p) return;
    const a = p.was.split('\n'), b = p.now.split('\n'), x = diff(a, b)[Number(k)];
    if (x) await take(undo(a, b, x).join('\n'), 'Lignes reprises');
  };
  $('#cp-all', d).onclick = async () => {
    const p = o && pairs(o, h.files(), main).find((x) => x.file === file);
    if (!p) return;
    const t = fn ? backOne(p.now, p.was, fn) : p.was;
    if (t !== null) await take(t, fn ? `${fn}() reprise` : `${file} repris`);
  };
}
