/* « Ranger un grand programme »: blocks put in a group that has a name and a colour, folds into one line, and shows in a clickable plan. */
import * as Blockly from 'blockly/core';
import { BLOCK_TINTS, chain } from './extractfn';
import { t } from './i18n';
import { icon } from './icons';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type B = Blockly.BlockSvg;
export const GROUP = 'groupe_blocs';
export const TINTS = BLOCK_TINTS;
const swatch = (c: string) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"><circle cx="9" cy="9" r="7" fill="${c}" stroke="#fff" stroke-width="1.6"/></svg>`);
const inner = (b: Blockly.Block) => {
  const first = b.getInputTargetBlock('DO');
  return first ? first.getDescendants(false).filter((x) => !x.outputConnection).length : 0;
};
const many = (n: number) => `${n} ${t(n > 1 ? 'blocs' : 'bloc')}`;

export function defineGroup() {
  Blockly.Blocks[GROUP] = {
    init(this: B) {
      this.appendDummyInput('TOP').appendField(new Blockly.FieldTextInput(t('mon groupe'), (v: string) => String(v).replace(/[\r\n]/g, ' ').slice(0, 40)), 'NAME')
        .appendField(new Blockly.FieldDropdown(TINTS.map(([c, n]) => [{ src: swatch(c), width: 18, height: 18, alt: t(n) }, c]) as any, (v: string) => (this.setColour(v), v)), 'COLOR');
      this.appendStatementInput('DO');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(TINTS[0][0]);
      this.setTooltip(t('Range des blocs sous un nom. Le programme fait la même chose : c’est pour s’y retrouver. Double-clic pour replier ou déplier.'));
      // folded: its name, and how many blocks are inside
      this.toString = () => `${this.isCollapsed() ? '▸ ' : ''}${this.getFieldValue('NAME')} · ${many(inner(this))}`;
    },
  };
}
const grouped = <T>(f: () => T): T => {
  const old = Blockly.Events.getGroup();
  if (!old) Blockly.Events.setGroup(true);
  try {
    return f();
  } finally {
    Blockly.Events.setGroup(old);
  }
};
/** Puts a run of blocks in a new group, at the same place. */
export function wrapBlocks(ws: Blockly.WorkspaceSvg, run: Blockly.Block[], name: string, color: string): B {
  return grouped(() => {
    const first = run[0], last = run[run.length - 1], above = first.previousConnection?.targetConnection ?? null, below = last.getNextBlock(), at = (first as B).getRelativeToSurfaceXY();
    const g = Blockly.serialization.blocks.append({ type: GROUP, x: at.x, y: at.y, fields: { NAME: name, COLOR: color } }, ws, { recordUndo: true }) as B;
    below?.previousConnection?.disconnect();
    if (above) first.previousConnection!.disconnect();
    g.getInput('DO')!.connection!.connect(first.previousConnection!);
    above?.connect(g.previousConnection!);
    if (below) g.nextConnection!.connect(below.previousConnection!);
    return g;
  });
}
/** The blocks come out of the group, which goes away. */
export function unwrapGroup(g: B) {
  grouped(() => {
    g.setCollapsed(false);
    const first = g.getInputTargetBlock('DO'), above = g.previousConnection?.targetConnection ?? null, below = g.getNextBlock();
    first?.previousConnection?.disconnect();
    below?.previousConnection?.disconnect();
    if (above) g.previousConnection!.disconnect();
    let last = first;
    while (last?.getNextBlock()) last = last.getNextBlock();
    if (first && !above) (first as B).moveTo(g.getRelativeToSurfaceXY());
    g.dispose(false);
    if (first) above?.connect(first.previousConnection!);
    if (below) (last ? last.nextConnection : above)?.connect(below.previousConnection!);
  });
}
/** Blocks chosen together that follow one another: the run to put in the group. */
export function runOf(blocks: Blockly.Block[]): Blockly.Block[] | null {
  if (blocks.length < 2) return null;
  const set = new Set(blocks), heads = blocks.filter((b) => !set.has(b.getPreviousBlock() as Blockly.Block) || b.getPreviousBlock()!.getNextBlock() !== b);
  if (heads.length !== 1) return null;
  const all = chain(heads[0]);
  return all.slice(0, blocks.length).every((b) => set.has(b)) ? all.slice(0, blocks.length) : null;
}
export const allGroups = (ws: Blockly.Workspace) => ws.getBlocksByType(GROUP, true) as B[];
export const foldAll = (ws: Blockly.Workspace, on: boolean) => grouped(() => allGroups(ws).forEach((g) => g.setCollapsed(on)));

/** The window: the last block of the group, its name, its colour. */
export function groupDialog(ws: Blockly.WorkspaceSvg, first: Blockly.Block, picked: Blockly.Block[] | null, done: (g: B) => void) {
  document.getElementById('grp-dlg')?.remove();
  const all = picked ?? chain(first), box = document.createElement('div');
  let count = all.length, tint = TINTS[allGroups(ws).length % TINTS.length][0];
  // up to the next group: a group inside a group is rarely what is wanted
  const stop = picked ? -1 : all.findIndex((b) => b.type === GROUP);
  if (stop > 0) count = stop;
  box.id = 'grp-dlg';
  box.className = 'modal-dlg';
  const short = (b: Blockly.Block) => b.toString().replace(/\s+/g, ' ').slice(0, 60);
  box.innerHTML = `<div class="dr-panel share-panel"><div class="dr-head"><b>${esc(t('Ranger dans un groupe'))}</b><button data-a="close">${esc(t('Annuler'))}</button></div>
    <label class="gp-name">${esc(t('Nom du groupe'))}<input maxlength="40" placeholder="${esc(t('lire les capteurs'))}"></label>
    <div class="gp-tints" role="radiogroup" aria-label="${esc(t('Couleur'))}">${TINTS.map(([c, n]) => `<button role="radio" data-tint="${c}" style="--c:${c}" title="${esc(t(n))}" aria-label="${esc(t(n))}"></button>`).join('')}</div>
    ${picked ? `<p class="hint">${many(count)}</p>` : `<div class="section-head">${esc(t('Blocs du groupe'))}</div><p class="hint">${esc(t('Clique sur le dernier bloc à prendre.'))}</p><ol class="fn-list">${all.map((b, i) => `<li><button data-end="${i + 1}">${esc(short(b))}</button></li>`).join('')}</ol>`}
    <div class="insp-row"><button data-a="ok" class="primary">${esc(t('Ranger'))}</button></div></div>`;
  document.body.append(box);
  const paint = () => {
    box.querySelectorAll<HTMLElement>('[data-tint]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tint === tint)));
    box.querySelectorAll<HTMLElement>('[data-end]').forEach((b) => b.classList.toggle('in', Number(b.dataset.end) <= count));
  };
  paint();
  const input = box.querySelector('input')!;
  input.focus();
  const ok = () => {
    const run = all.slice(0, count), name = input.value.trim() || t('mon groupe');
    box.remove();
    done(wrapBlocks(ws, run, name, tint));
  };
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' ? box.remove() : e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && ok());
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || b?.dataset.a === 'close') box.remove();
    else if (b?.dataset.a === 'ok') ok();
    else if (b?.dataset.tint) (tint = b.dataset.tint), paint();
    else if (b?.dataset.end) (count = Number(b.dataset.end)), paint();
  };
}

/* ---------- the plan ---------- */
/** The groups of a slot, those inside « si » or a loop too. */
function groupsIn(first: Blockly.Block | null): B[] {
  const out: B[] = [];
  const go = (b: Blockly.Block | null) => {
    for (; b; b = b.getNextBlock()) {
      if (b.type === GROUP) out.push(b as B);
      else for (const i of b.inputList) if (i.type === Blockly.inputs.inputTypes.STATEMENT) go(i.connection!.targetBlock());
    }
  };
  go(first);
  return out;
}
const steps = (first: Blockly.Block | null) => (first ? first.getDescendants(false).filter((x) => !x.outputConnection && x.type !== GROUP).length : 0);
const row = (id: string, depth: number, name: string, n: number, more: { color?: string; ic?: string; fold?: boolean; slot?: string; on?: boolean } = {}) =>
  `<li data-block="${esc(id)}"${more.slot ? ` data-slot="${more.slot}"` : ''}${more.color ? ' data-group' : ''} class="${more.on ? 'on' : ''}" tabindex="0" style="--d:${depth}">${more.color ? `<button class="pl-f" data-fold tabindex="-1" aria-expanded="${!more.fold}" title="${esc(t(more.fold ? 'Déplier' : 'Replier'))}">▾</button><i class="pl-c" style="background:${more.color}"></i>` : icon(more.ic ?? 'step', 15)}<span>${esc(name)}</span><small>${n ? many(n) : esc(t('vide'))}</small></li>`;
export function planHtml(ws: Blockly.Workspace, sel: string | null): string {
  const out: string[] = [];
  const list = (first: Blockly.Block | null, depth: number) => {
    for (const g of groupsIn(first)) {
      const kid = g.getInputTargetBlock('DO');
      out.push(row(g.id, depth, g.getFieldValue('NAME'), steps(kid), { color: g.getFieldValue('COLOR'), fold: g.isCollapsed(), on: g.id === sel }));
      list(kid, depth + 1);
    }
  };
  for (const b of ws.getTopBlocks(true)) {
    if (b.type === 'arduino_programme') {
      for (const [slot, name] of [['SETUP', 'Au démarrage'], ['LOOP', 'En boucle']]) {
        const first = b.getInputTargetBlock(slot);
        out.push(row(b.id, 0, t(name), steps(first), { slot, ic: slot === 'LOOP' ? 'undo' : 'play' }));
        list(first, 1);
      }
      continue;
    }
    const holes = b.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.STATEMENT).map((i) => i.connection!.targetBlock());
    out.push(row(b.id, 0, b.toString().replace(/\?/g, '').slice(0, 44), holes.reduce((n, h) => n + steps(h), 0) || (holes.length ? 0 : 1), { ic: /symbole/.test(b.type) ? 'symbol' : /proc|fonct/.test(b.type) ? 'code' : 'step', on: b.id === sel }));
    for (const h of holes) list(h, 1);
    if (b.previousConnection) list(b, 1);
  }
  const g = allGroups(ws);
  return `<canvas class="pl-map" title="${esc(t('Clique ou glisse pour te déplacer dans les blocs'))}"></canvas><ul class="ly-l pl-l">${out.join('')}</ul>
    ${g.length ? `<div class="pl-b"><button data-foldall="1">${esc(t('Tout replier'))}</button><button data-foldall="0">${esc(t('Tout déplier'))}</button></div>` : `<p class="hint">${esc(t('Clic droit sur un bloc › « Ranger dans un groupe… » : un grand programme tient alors en quelques lignes.'))}</p>`}`;
}

/** The whole program in small, with the part that is on the screen. */
export function setupMap(ws: Blockly.WorkspaceSvg, host: HTMLElement) {
  let rects: [number, number, number, number, string][] = [], k = 1, ox = 0, oy = 0, soon = 0, old = true;
  /** From the top down: the place of a block is asked to Blockly once per pile, not once per block. */
  const measure = () => {
    old = false;
    rects = [];
    const pile = (from: B, x: number, y: number) => {
      for (let b: B | null = from; b; b = b.getNextBlock() as B | null) {
        if (b.isInsertionMarker()) continue;
        const next = b.getNextBlock() as B | null, h = next ? next.relativeCoords.y : b.height;
        rects.push([x, y, Math.min(b.width, 700), h, b.getColour()]);
        if (!b.isCollapsed()) for (const i of b.inputList) {
          const c = i.type === Blockly.inputs.inputTypes.STATEMENT ? (i.connection?.targetBlock() as B | null) : null;
          if (c) pile(c, x + c.relativeCoords.x, y + c.relativeCoords.y);
        }
        if (next) (x += next.relativeCoords.x), (y += next.relativeCoords.y);
      }
    };
    for (const b of ws.getTopBlocks(false) as B[]) if (!b.outputConnection) pile(b, b.relativeCoords.x, b.relativeCoords.y);
  };
  const draw = () => {
    soon = 0;
    const cv = host.querySelector<HTMLCanvasElement>('.pl-map');
    if (!cv || !cv.offsetWidth) return;
    if (old) measure();
    const dpr = devicePixelRatio || 1, W = cv.offsetWidth, H = cv.offsetHeight, g = cv.getContext('2d')!;
    if (cv.width !== Math.round(W * dpr)) (cv.width = Math.round(W * dpr)), (cv.height = Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!rects.length) return;
    const v = ws.getMetricsManager().getViewMetrics(true);
    const x0 = Math.min(...rects.map((r) => r[0])), y0 = Math.min(...rects.map((r) => r[1])), x1 = Math.max(...rects.map((r) => r[0] + r[2])), y1 = Math.max(...rects.map((r) => r[1] + r[3]));
    k = Math.min((W - 12) / (x1 - x0), (H - 12) / (y1 - y0), 0.5);
    (ox = (W - (x1 - x0) * k) / 2 - x0 * k), (oy = (H - (y1 - y0) * k) / 2 - y0 * k);
    for (const [x, y, w, h, c] of rects) (g.fillStyle = c), g.fillRect(x * k + ox, y * k + oy, Math.max(1.5, w * k), Math.max(1, h * k - 0.4));
    const st = getComputedStyle(cv);
    (g.strokeStyle = st.color), (g.lineWidth = 1.5);
    g.beginPath();
    const vx = Math.max(1, v.left * k + ox), vy = Math.max(1, v.top * k + oy);
    g.roundRect(vx, vy, Math.max(6, Math.min(W - 1, (v.left + v.width) * k + ox) - vx), Math.max(6, Math.min(H - 1, (v.top + v.height) * k + oy) - vy), 4);
    g.stroke();
  };
  const go = (e: PointerEvent) => {
    const cv = e.target as HTMLCanvasElement, r = cv.getBoundingClientRect(), v = ws.getMetricsManager().getViewMetrics(true), z = ws.scale;
    ws.scroll(-(((e.clientX - r.left - ox) / k) - v.width / 2) * z, -(((e.clientY - r.top - oy) / k) - v.height / 2) * z);
  };
  let held = false;
  host.addEventListener('pointerdown', (e) => (e.target as HTMLElement).matches('.pl-map') && ((held = true), (e.target as HTMLElement).setPointerCapture(e.pointerId), go(e)));
  host.addEventListener('pointermove', (e) => held && go(e));
  for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => (held = false));
  ws.addChangeListener((e) => e.type === Blockly.Events.VIEWPORT_CHANGE && (soon ||= requestAnimationFrame(draw)));
  new ResizeObserver(() => (soon ||= requestAnimationFrame(draw))).observe(host);
  return { refresh: () => ((old = true), (soon ||= requestAnimationFrame(draw))) };
}
