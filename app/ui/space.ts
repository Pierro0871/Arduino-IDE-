/* « Où part la place »: the memory of the board, what fills it, and the way to the line. */
import { icon } from '../../webview/icons';
import type { From, Item, Space } from '../src/space';
import { $, call, esc, modal } from './base';
import { advise, type Advice } from './advice';
import { functionsOf, look, lineOf, type Files } from './lang';

const GROUPS: [From | 'rest', string, string][] = [['mine', 'Ton programme', '#5b9dff'], ['lib', 'Bibliothèques', '#ff9f43'], ['core', 'Base d’Arduino', '#4cc38a'], ['system', 'Système de la carte', '#9b8cff'], ['rest', 'Textes entre guillemets et divers', '#8a94a6']];
export const octets = (n: number) => (n < 1024 ? `${n} o` : n < 1048576 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0).replace('.', ',')} Ko` : `${(n / 1048576).toFixed(1).replace('.', ',')} Mo`);
export async function space(h: { fqbn: string; files: Files; go(file: string, line: number): void; fix(a: Advice): void }) {
  const d = modal(`<h2>Où part la place</h2><div id="sp-body"><p><span class="spin"></span> Le programme est compilé, puis pesé…</p></div><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  let r: (Space & { ok: true }) | { ok: false; why?: string } | null = null;
  try { r = await call('space', h.fqbn); } catch { /* told */ }
  if (!d.isConnected) return;
  const body = $('#sp-body', d);
  if (!r || !r.ok) return void (body.innerHTML = `<p>${esc((r && !r.ok && r.why) || 'Le détail n’est pas disponible pour cette carte.')}</p>`);
  const s = r, tips = advise(h.files).filter((a) => a.kind === 'memoire' && a.fix).slice(0, 4);
  let which: 'flash' | 'ram' = s.ram.max && s.ram.total / s.ram.max > s.flash.total / Math.max(1, s.flash.max) ? 'ram' : 'flash';
  /** Where a name of the program is written, when the compiler does not say it. */
  const place = (i: Item): [string, number] | undefined => {
    if (i.file && i.line) return [i.file, i.line];
    const n = i.name.split(' + ').pop()!.split('::').pop()!;
    for (const [f, t] of Object.entries(h.files)) { const fn = functionsOf(t).find((x) => x.name.split('::').pop() === n)?.pos ?? look(t).decls.find((x) => x.name === n && !x.scope)?.from; if (fn !== undefined) return [f, lineOf(t, fn)]; }
  };
  const draw = () => {
    const m = s[which], sum = (k: From) => m.items.filter((i) => i.from === k).reduce((a, i) => a + i.size, 0), big = Math.max(1, m.items.find((i) => i.from === 'mine')?.size ?? 1);
    const sizes = Object.fromEntries((['mine', 'lib', 'core', 'system'] as From[]).map((k) => [k, sum(k)])) as Record<string, number>;
    sizes.rest = Math.max(0, m.total - sizes.mine - sizes.lib - sizes.core - sizes.system);
    const all = Math.max(m.max || 0, m.total, 1), pc = (n: number) => (100 * n) / all, full = m.max ? Math.round((100 * m.total) / m.max) : 0;
    const row = (i: Item, k: number) => { const p = i.from === 'mine' ? place(i) : undefined; return `<${p ? `button data-i="${k}"` : 'div'} class="it"><span><code>${esc(i.name)}</code>${p ? `<small>${esc(p[0])} ligne ${p[1]}</small>` : ''}</span><i><u style="width:${Math.min(100, (100 * i.size) / big)}%"></u></i><b>${octets(i.size)}</b></${p ? 'button' : 'div'}>`; };
    const list = (k: From) => {
      const l = m.items.map((i, n) => ({ i, n })).filter((x) => x.i.from === k);
      if (k !== 'lib') return l.slice(0, 25).map((x) => row(x.i, x.n)).join('') + (l.length > 25 ? `<p class="hint">et ${l.length - 25} plus petits</p>` : '');
      const by = new Map<string, number>();
      for (const { i } of l) by.set(i.lib!, (by.get(i.lib!) ?? 0) + i.size);
      return [...by].sort((a, b) => b[1] - a[1]).map(([n, z]) => `<div class="it"><span>${esc(n)}</span><i><u style="width:${(100 * z) / Math.max(...by.values())}%"></u></i><b>${octets(z)}</b></div>`).join('');
    };
    body.innerHTML = `<div class="seg" role="tablist"><button role="tab" data-w="flash" class="${which === 'flash' ? 'on' : ''}">Programme</button><button role="tab" data-w="ram" class="${which === 'ram' ? 'on' : ''}">Mémoire vive</button></div>
      <p><b>${octets(m.total)}</b>${m.max ? ` sur ${octets(m.max)} : ${full} % ${full > 90 ? '<b class="warn">presque plein</b>' : ''}` : ''}</p>
      <div class="sp-bar">${GROUPS.map(([k, n, c]) => (sizes[k] ? `<i style="width:${pc(sizes[k])}%;background:${c}" title="${n} : ${octets(sizes[k])}"></i>` : '')).join('')}</div>
      ${which === 'ram' ? tips.map((t, k) => `<p class="sp-tip">${icon('bulb', 16)}<span><b>${esc(t.title)}</b> <small>${esc(t.file)} ligne ${t.line}</small></span><button data-tip="${k}">${esc(t.fix!.label)}</button></p>`).join('') : ''}
      <div class="scroll sp-list">${GROUPS.map(([k, n, c]) => (sizes[k] ? (k === 'rest' ? `<div class="sp-g"><i style="background:${c}"></i>${n}<b>${octets(sizes[k])}</b></div>` : `<details${k === 'mine' ? ' open' : ''}><summary class="sp-g"><i style="background:${c}"></i>${n}<b>${octets(sizes[k])}</b></summary>${list(k)}</details>`) : '')).join('')}</div>
      ${which === 'ram' ? '<p class="hint">Les variables créées dans une fonction ne sont pas comptées : elles prennent leur place pendant que la fonction tourne.</p>' : ''}`;
  };
  draw();
  body.onclick = async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (b?.dataset.w) (which = b.dataset.w as 'ram'), draw();
    else if (b?.dataset.i) { const p = place(s[which].items[Number(b.dataset.i)]); if (p) d.close(), h.go(...p); }
    else if (b?.dataset.tip) d.close(), h.fix(tips[Number(b.dataset.tip)]);
  };
}
