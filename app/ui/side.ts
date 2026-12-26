/* The panel beside the program: « Plan », all that it holds, or « Expliquer », the chosen lines in plain French. */
import type { EditorView } from '@codemirror/view';
import { coloured } from './bits';
import { explain } from './explain';
import { functionsOf, look, type Files } from './lang';
import { tellLine } from './live';
import { outline, type Item } from './outline';
import { theWiring } from './smart';

type What = 'plan' | 'why';
interface Host { box: HTMLElement; view(): EditorView | undefined; file(): string; files(): Files; icon(n: string, s?: number): string; go(file: string, pos: number): void; toggled(w: What | null): void }
let h: Host, what: What | null = null, timer = 0, find = '', items: (Item & { file: string })[] = [];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const IC: Record<Item['kind'], string> = { title: 'list', const: 'lock', var: 'box', object: 'symbol', fn: 'fn', type: 'layers' };
export function setupSide(host: Host) {
  h = host;
  h.box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i], [data-l], [data-x]');
    if (!b) return;
    if (b.dataset.x) return showSide(null);
    if (b.dataset.i) { const it = items[Number(b.dataset.i)]; return h.go(it.file, it.pos); }
    const v = h.view(); if (v) h.go(h.file(), v.state.doc.line(Math.min(v.state.doc.lines, Number(b.dataset.l))).from);
  };
  // a line of the explanation under the mouse: its line of program is lit
  h.box.onmouseover = (e) => { const l = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')?.dataset.l, v = h.view(); if (v && what === 'why') light(v, l ? Number(l) : 0); };
  h.box.onmouseleave = () => { const v = h.view(); if (v) light(v, 0); };
}
let lit = 0;
function light(v: EditorView, line: number) { if (line !== lit) tellLine(v, (lit = line)); }
/** `turn`: the button, which also closes. */
export function showSide(w: What | null, turn = false) {
  if (!h) return;
  if (turn && w === what && !(w === 'why' && chosen())) w = null;
  if (w === what && !w) return;
  what = w, find = '';
  h.box.hidden = !w, h.toggled(w);
  if (w) draw(true);
}
export function drawSide() { if (what) clearTimeout(timer), (timer = window.setTimeout(() => what && draw(), 250)); }
/** The cursor has moved: the function where it is, in the plan; the lines told, in the explanation. */
export function sideCursor() { if (what === 'plan') here(); else if (what === 'why') drawSide(); }
const chosen = () => { const m = h.view()?.state.selection.main; return m && !m.empty && h.view()!.state.doc.lineAt(m.from).number !== h.view()!.state.doc.lineAt(m.to).number || (m && m.to - m.from > 8) ? { from: h.view()!.state.doc.lineAt(m!.from).from, to: h.view()!.state.doc.lineAt(m!.to).to } : null; };
function draw(first = false) {
  if (what === 'plan') plan(first); else why();
}
function plan(first: boolean) {
  const files = h.files(), many = Object.keys(files).length > 1;
  items = Object.entries(files).flatMap(([file, t]) => outline(t).map((x) => ({ ...x, file })));
  if (first || !h.box.querySelector('.sl')) {
    h.box.innerHTML = `<header><b>Plan</b><button data-x="1" title="Fermer" aria-label="Fermer">×</button></header><input type="search" placeholder="Chercher un nom" spellcheck="false"><div class="sl"></div>`;
    h.box.querySelector('input')!.oninput = (e) => ((find = flat((e.target as HTMLInputElement).value.trim())), plan(false));
  }
  let last = '';
  const html = items.map((x, i) => {
    if (find && !flat(x.name).includes(find)) return '';
    const head = many && x.file !== last ? `<h3>${esc((last = x.file))}</h3>` : '';
    return `${head}<button data-i="${i}" class="k-${x.kind}">${h.icon(IC[x.kind], 14)}<span>${esc(x.name)}${x.kind === 'fn' ? '<i>()</i>' : ''}</span><small>${esc(x.more)}</small></button>`;
  }).join('') || `<p class="hint">${find ? 'Aucun nom comme cela.' : 'Rien encore : écris une fonction ou une variable.'}</p>`;
  const box = h.box.querySelector<HTMLElement>('.sl')!;
  if (box.innerHTML !== html) box.innerHTML = html;
  here();
}
function here() {
  const v = h.view(), p = v?.state.selection.main.head ?? 0, f = h.file();
  let on = -1;
  items.forEach((x, i) => { if (x.file === f && x.kind !== 'title' && x.pos <= p + 80 && p <= x.end && (v!.state.doc.lineAt(Math.min(x.pos, v!.state.doc.length)).from <= p)) on = i; });
  h.box.querySelectorAll<HTMLElement>('[data-i]').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === on));
}
function why() {
  const v = h.view();
  if (!v) return;
  const text = v.state.doc.toString(), sel = chosen(), head = v.state.selection.main.head, fn = functionsOf(text).length ? look(text).decls.find((d) => d.node.name === 'FunctionDefinition' && !d.scope && d.node.from <= head && head <= d.node.to) : undefined;
  const part = sel ?? (fn ? { from: fn.node.from, to: fn.node.to } : { from: 0, to: text.length }), files = { ...h.files(), [h.file()]: text }, said = explain(text, part.from, part.to, files);
  const a = v.state.doc.lineAt(part.from).number, b = v.state.doc.lineAt(part.to).number, src = text.split('\n');
  const title = sel ? (a === b ? `Ligne ${a}` : `Lignes ${a} à ${b}`) : fn ? `La fonction ${fn.name}` : 'Tout le programme', w = theWiring();
  const html = `<header><b>Expliquer</b><button data-x="1" title="Fermer" aria-label="Fermer">×</button></header><p class="st">${esc(title)}</p><div class="sl">${said.map((x) => `<button data-l="${x.line}" style="--d:${Math.min(6, x.depth)}"${/:$/.test(x.text) ? ' class="hd"' : ''}><span>${rich(x.text)}</span><code>${coloured(src[x.line - 1].trim())}</code></button>`).join('') || '<p class="hint">Rien à raconter ici : choisis des lignes de programme.</p>'}</div><p class="hint">${sel ? 'Choisis d’autres lignes pour les raconter à leur tour.' : 'Choisis des lignes pour ne raconter que celles-là.'}${w.pins.some((p) => p.use) ? '' : ' Avec un montage dessiné, les broches prennent le nom de leur composant.'}</p>`;
  if (h.box.innerHTML === html) return;
  const top = h.box.querySelector('.sl')?.scrollTop ?? 0, same = h.box.querySelector('.st')?.textContent === title;
  h.box.innerHTML = html;
  if (same) h.box.querySelector('.sl')!.scrollTop = top;
}
const rich = (t: string) => esc(t).replace(/« ([^»]+) »/g, '<b>$1</b>');
