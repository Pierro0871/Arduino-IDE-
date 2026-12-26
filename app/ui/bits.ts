/* The panel « Morceaux »: pieces of program with a preview, put at the right places in one click; one can keep one's own. */
import { cppLanguage } from '@codemirror/lang-cpp';
import { classHighlighter, highlightCode } from '@lezer/highlight';
import type { EditorView } from '@codemirror/view';
import { type Piece, PIECES, insertPiece, preview, usable } from './pieces';
import { headerOf } from './smart';
import { startStops } from './stops';

interface Host { box: HTMLElement; view(): EditorView | undefined; ino(): Promise<EditorView | undefined>; icon(n: string, s?: number): string; load(): Promise<Piece[] | undefined>; save(l: Piece[]): void; ask(title: string, was: string, hint: string): Promise<string | undefined>; toast(t: string): void; toggled(on: boolean): void }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** C++ with its colours, for a picture of code. */
export function coloured(code: string): string {
  let out = '';
  highlightCode(code, cppLanguage.parser.parse(code), classHighlighter, (t, c) => (out += c ? `<span class="${c}">${esc(t)}</span>` : esc(t)), () => (out += '\n'));
  return out;
}
let h: Host, mine: Piece[] = [], open = '', find = '';
const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function setupBits(host: Host) {
  h = host;
  h.box.innerHTML = `<header><b>Morceaux</b><button data-b="close" title="Fermer" aria-label="Fermer">×</button></header><input type="search" placeholder="Chercher : bouton, écran, Wi-Fi…" spellcheck="false"><div class="bl"></div><footer><button data-b="keep" title="Garde les lignes choisies dans le programme">${h.icon('plus', 14)}Garder la sélection</button></footer>`;
  h.box.querySelector('input')!.oninput = (e) => ((find = flat((e.target as HTMLInputElement).value)), draw());
  h.box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]');
    if (!b) return;
    const id = b.closest<HTMLElement>('[data-id]')?.dataset.id ?? '', p = [...mine, ...PIECES].find((x) => x.id === id);
    if (b.dataset.b === 'close') showBits(false);
    else if (b.dataset.b === 'keep') void keep();
    else if (b.dataset.b === 'drop') (mine = mine.filter((x) => x !== p)), h.save(mine), draw();
    else if (b.dataset.b === 'open') (open = open === id ? '' : id), draw(), h.box.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    else if (b.dataset.b === 'put' && p) void put(p);
  };
  h.box.ondblclick = (e) => { const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id, p = [...mine, ...PIECES].find((x) => x.id === id); if (p && !(e.target as HTMLElement).closest('pre, [data-b=put]')) void put(p); };
}
export async function showBits(on = h.box.hidden) {
  h.box.hidden = !on, h.toggled(on);
  if (on) (mine = (await h.load()) ?? []), draw(), h.box.querySelector('input')!.focus();
}
export const redrawBits = () => void (h && !h.box.hidden && draw());
function draw() {
  const list = [...mine, ...PIECES].filter((p) => usable(p) && (!find || find.split(/\s+/).every((w) => flat(`${p.title} ${p.say} ${p.cat} ${(p.inc ?? []).join(' ')}`).includes(w)))), cats = [...new Set(list.map((p) => p.cat))];
  h.box.querySelector('.bl')!.innerHTML = cats.map((c) => `<h3>${esc(c)}</h3>` + list.filter((p) => p.cat === c).map((p) => `<article data-id="${esc(p.id)}"${p.id === open ? ' class="on"' : ''}><button data-b="open" aria-expanded="${p.id === open}"><b>${esc(p.title)}</b><small>${esc(p.say)}</small></button>${p.id !== open ? '' : `<pre>${coloured(preview(p))}</pre>${(p.inc ?? []).some((i) => !/^(Wire|SPI|EEPROM|WiFi|WebServer|Preferences)$/.test(i)) ? `<small>Avec ${esc(p.inc!.filter((i) => i !== 'Wire').map(headerOf).join(', '))}</small>` : ''}<div class="row"><button class="main" data-b="put">Mettre dans mon programme</button>${p.mine ? '<button data-b="drop">Oublier</button>' : ''}</div>`}</article>`).join('')).join('') || '<p class="hint">Rien de ce nom.</p>';
}
async function put(p: Piece) {
  const v = p.mine ? h.view() : await h.ino();
  if (!v) return;
  const r = insertPiece(v.state.doc.toString(), p, v.state.selection.main.head), first = r.stops[0]?.ranges[0][0] ?? r.text.length;
  v.dispatch({ changes: r.changes, userEvent: 'input.piece' }), v.focus();
  if (r.stops.length) startStops(v, r.stops);
  else v.dispatch({ selection: { anchor: r.changes.length ? Math.min(first, r.changes[r.changes.length - 1].from + r.changes.reduce((n, c) => n + c.insert.length, 0)) : first }, scrollIntoView: true });
}
async function keep() {
  const v = h.view(), m = v?.state.selection.main;
  if (!v || !m || m.empty) return h.toast('Choisis d’abord des lignes dans ton programme.');
  const a = v.state.doc.lineAt(m.from), b = v.state.doc.lineAt(m.to), lines = v.state.sliceDoc(a.from, b.to).split('\n'), pad = Math.min(...lines.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)![0].length));
  const name = await h.ask('Nom du morceau', '', 'Astuce : écris ‹valeur› dans ces lignes avant de les garder, et Tab ira remplir cette case.');
  if (!name) return;
  mine = [{ id: 'moi' + Date.now().toString(36), cat: 'Mes morceaux', title: name, say: `${lines.length} ligne${lines.length > 1 ? 's' : ''}`, mine: true, blanks: {}, text: lines.map((l) => l.slice(Number.isFinite(pad) ? pad : 0)).join('\n') }, ...mine];
  open = mine[0].id, h.save(mine), draw();
}
