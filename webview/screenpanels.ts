/* The panels of the screen studio, beside the big picture (livescreen.ts): the layers, the pages in small pictures,
 * the values to try and the colours of the project. */
import * as Blockly from 'blockly/core';
import { icon } from './icons';
import { state } from './state';

type B = Blockly.Block;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const isClear = (b: B | null) => b?.type === 'comp_screen_clear' || b?.type === 'comp_tft_clear';

/** What begins a page: « effacer », or an animated scene. */
export const startsPage = (b: B | null, part: string) => (isClear(b) || b?.type === 'comp_scr_film' || (b?.type === 'comp_scr_transition' && isClear(b.getInputTargetBlock('DO')))) && b!.getFieldValue('PART') === part;

/* ---------- Moving blocks: all inside one step of undo ---------- */
/** « Montrer si… » around one element only moves with it. */
export const unitOf = (b: B): B => {
  const p = b.getSurroundParent();
  return p?.type === 'comp_scr_show' && b.getPreviousBlock() === p && !b.getNextBlock() ? p : b;
};
/** Puts a block just before or just after another one. */
export function moveNextTo(a: B, b: B, after: boolean) {
  const A = unitOf(a), C = unitOf(b);
  const holds = (o: B, i: B) => { for (let x: B | null = i; x; x = x.getSurroundParent()) if (x === o) return true; return false; };
  if (holds(A, C) || holds(C, A)) return;
  A.unplug(true);
  insert(A, C, after);
}
function insert(first: B, near: B, after: boolean) {
  if (after) return void near.nextConnection!.connect(first.previousConnection!);
  const prev = near.previousConnection!.targetConnection;
  prev?.connect(first.previousConnection!);
}
/** A page made of blocks one after the other: from « effacer l'écran » to the next one. */
export interface Stretch { first: B; last: B; page?: boolean }
export function stretchOf(first: B, part: string): Stretch {
  let last = first;
  for (let n = first.getNextBlock(); n && !startsPage(n, part); n = n.getNextBlock()) last = n;
  return { first, last };
}
const inside = (s: Stretch) => {
  const l: B[] = [];
  for (let b: B | null = s.first; b; b = b === s.last ? null : b.getNextBlock()) l.push(b);
  return l;
};
export function moveStretch(a: Stretch, b: Stretch, after: boolean) {
  const next = a.last.getNextBlock(), prev = a.first.previousConnection!.targetConnection;
  next?.previousConnection!.disconnect();
  a.first.previousConnection!.disconnect();
  if (next) prev?.connect(next.previousConnection!);
  insert(a.first, after ? b.last : b.first, after);
}
export const dropStretch = (s: Stretch) => inside(s).reverse().forEach((b) => b.dispose(true));
export function copyStretch(s: Stretch): string {
  const json = inside(s).map((b) => { const j: any = Blockly.serialization.blocks.save(b, { addCoordinates: false, saveIds: false }); delete j.next; return j; })
    .reduceRight((n, j) => (n ? { ...j, next: { block: n } } : j), null as any);
  const made = Blockly.serialization.blocks.append(json, s.first.workspace, { recordUndo: true });
  s.last.nextConnection!.connect(made.previousConnection!);
  return made.id;
}
/** Every page but the last one stays a moment: otherwise nobody sees it. */
export function keepSeen(first: B, part: string) {
  let head = first;
  while (head.getPreviousBlock() && head.getPreviousBlock()!.getNextBlock() === head) head = head.getPreviousBlock()!;
  for (let b: B | null = head; b; b = b.getNextBlock()) {
    if (!startsPage(b, part)) continue;
    const s = stretchOf(b, part);
    if (b.type === 'comp_scr_film' && s.last.getNextBlock()) b.setFieldValue('once', 'MODE');
    if (!s.last.getNextBlock() || b.type === 'comp_scr_film' || inside(s).some((x) => x.type === 'arduino_delay')) continue;
    const wait = Blockly.serialization.blocks.append({ type: 'arduino_delay', inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 2000 } } } } } as any, b.workspace, { recordUndo: true });
    s.last.nextConnection!.connect(wait.previousConnection!);
  }
}

/* ---------- Lists whose rows are dragged ---------- */
/** Drag a row of `host` over another one: `drop(from, to, after)`. */
export function sortable(host: HTMLElement, row: string, across: boolean, drop: (from: string, to: string, after: boolean) => void) {
  host.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(row);
    if (!el || e.button || (e.target as HTMLElement).closest('button,input,select')) return;
    const x0 = e.clientX, y0 = e.clientY;
    let to: HTMLElement | null = null, after = false, on = false;
    const clean = () => host.querySelectorAll('.drop-a,.drop-b,.dragged').forEach((x) => x.classList.remove('drop-a', 'drop-b', 'dragged'));
    const move = (m: PointerEvent) => {
      if (!on && Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
      on = true;
      clean();
      el.classList.add('dragged');
      to = document.elementsFromPoint(m.clientX, m.clientY).map((x) => (x as HTMLElement).closest<HTMLElement>(row)).find((x) => x && host.contains(x)) ?? null;
      if (!to || to === el) return void (to = null);
      const r = to.getBoundingClientRect();
      after = across ? m.clientX > r.left + r.width / 2 : m.clientY > r.top + r.height / 2;
      to.classList.add(after ? 'drop-b' : 'drop-a');
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      clean();
      if (on && to) drop(el.dataset.id!, to.dataset.id!, after);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}

/* ---------- Layers ---------- */
export interface LayerRow { id: string; auto: string; kind: string; off: boolean; on: boolean }
export const layerInfo = (id: string) => state.layers[id] ?? {};
export function setLayer(id: string, v: { n?: string; l?: 1 }) {
  const x = { ...state.layers[id], ...v };
  if (!x.n) delete x.n;
  if (!x.l) delete x.l;
  if (x.n || x.l) state.layers[id] = x;
  else delete state.layers[id];
}
const KINDS: Record<string, string> = { symbol: '◈', text: 'T', value: '#', react: '#', icon: '☺', bar: '▬', rect: '▭', circle: '◯', line: '╱', draw: '✎', title: 'T̲', pixel: '·', qr: '▦' };
export const kindOf = (type: string) => Object.entries(KINDS).find(([k]) => type.includes(k))?.[1] ?? 'T';
export function layersHtml(rows: LayerRow[], t: (s: string) => string): string {
  if (!rows.length) return `<p class="hint">${esc(t('Rien sur cette page. Ajoute un texte, une valeur ou une forme avec les outils de gauche.'))}</p>`;
  return `<div class="ly-list">${rows.map((r) => {
    const i = layerInfo(r.id);
    return `<div class="ly${r.on ? ' on' : ''}${r.off ? ' off' : ''}" data-id="${esc(r.id)}"><button data-ly="eye" title="${esc(t(r.off ? 'Montrer' : 'Cacher'))}" aria-pressed="${!r.off}">${icon(r.off ? 'eyeoff' : 'eye', 15)}</button><span class="ly-k">${r.kind}</span><span class="ly-n">${esc(i.n ?? r.auto)}</span><button data-ly="lock" class="${i.l ? 'set' : ''}" title="${esc(t(i.l ? 'Déverrouiller' : 'Verrouiller'))}" aria-pressed="${!!i.l}">${icon(i.l ? 'lock' : 'unlock', 14)}</button></div>`;
  }).join('')}</div><p class="hint">${esc(t('Le premier de la liste est devant. Glisse une ligne pour changer l’ordre, double-clic pour la renommer. Un élément caché n’est pas envoyé à la carte.'))}</p>`;
}

/* ---------- Colours ---------- */
export const hexOf = (c: string) => { const v = Number(c); return '#' + [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31].map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
export const c565 = (hex: string) => { const v = parseInt(hex.slice(1), 16); return '0x' + (((v >> 19) & 31) << 11 | ((v >> 10) & 63) << 5 | (v >> 3) & 31).toString(16).toUpperCase().padStart(4, '0'); };
/** The blocks that hold a colour of the colour screen. */
export const colourBlocks = (ws: Blockly.Workspace) => ws.getAllBlocks(false).filter((b) => b.type === 'tft_color' || (b.type === 'comp_scr_title' && state.circuit.parts.find((p) => p.id === b.getFieldValue('PART'))?.type === 'tft'));
export function coloursHtml(ws: Blockly.Workspace, names: Map<string, string>, chosen: string | null, t: (s: string) => string): string {
  const used = new Map<string, number>();
  for (const b of colourBlocks(ws)) used.set(b.getFieldValue('COLOR'), (used.get(b.getFieldValue('COLOR')) ?? 0) + 1);
  const all = [...new Set([...state.swatches.map((s) => s.c), ...used.keys()])];
  return `<div class="cl-list">${all.map((c) => {
    const s = state.swatches.find((x) => x.c === c);
    return `<div class="cl${c === chosen ? ' on' : ''}" data-c="${c}"><input type="color" value="${hexOf(c)}" title="${esc(t('Changer cette couleur partout'))}" aria-label="${esc(t('Changer cette couleur partout'))}"><input class="cl-n" maxlength="18" value="${esc(s?.n ?? names.get(c) ?? c)}" aria-label="${esc(t('Nom de la couleur'))}"><small title="${esc(t('Nombre de fois dans le programme'))}">×${used.get(c) ?? 0}</small>${chosen !== null ? `<button data-cl="use">${esc(t('Mettre'))}</button>` : ''}${s && !used.get(c) ? `<button data-cl="del" title="${esc(t('Enlever'))}">✕</button>` : ''}</div>`;
  }).join('')}</div><div class="lv-row"><button data-cl="add">+ ${esc(t('Couleur'))}</button><button data-cl="pick">${icon('pipette', 15)} ${esc(t('Pipette'))}</button></div>
  <p class="hint">${esc(t(chosen === null ? 'Clique sur un carré pour changer une couleur : elle change partout dans le programme.' : '« Mettre » donne la couleur à l’élément choisi. Clique sur un carré pour la changer partout.'))}</p>`;
}

/* ---------- Values to try ---------- */
export interface TryRow { name: string; text: boolean; min: number; max: number; now: string; fits: string }
export function tryHtml(rows: TryRow[], t: (s: string) => string): string {
  if (!rows.length) return `<p class="hint">${esc(t('Cette page ne montre aucune valeur. Ajoute une variable ou un capteur avec l’outil « Valeur ».'))}</p>`;
  return `<div class="lv-row">${[['low', 'Petites'], ['high', 'Grandes'], ['neg', 'Négatives'], ['', 'Normales']].map(([k, l]) => `<button data-try="${k}">${esc(t(l))}</button>`).join('')}</div>
  ${rows.map((r) => `<div class="tr" data-n="${esc(r.name)}"><b>${esc(r.name)}</b>${r.text ? `<input data-v type="text" value="${esc(r.now)}">` : `<div><input data-v type="range" min="${r.min}" max="${r.max}" step="${r.max - r.min <= 20 ? 0.1 : 1}" value="${esc(r.now)}"><input data-v type="number" step="any" value="${esc(r.now)}"></div>`}<small class="${r.fits.startsWith('⚠') ? 'bad' : ''}">${esc(r.fits)}</small></div>`).join('')}
  <p class="hint">${esc(t('Seulement pour voir : le programme ne change pas.'))}</p>`;
}
