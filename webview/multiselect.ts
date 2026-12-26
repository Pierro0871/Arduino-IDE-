/* Several blocks at once: a frame drawn with Shift + mouse, or Shift + click. They move, copy and go away together. */
import * as Blockly from 'blockly/core';
import { t } from './i18n';
import { icon } from './icons';

const isStep = (b: Blockly.Block | null | undefined): b is Blockly.BlockSvg => !!b && !b.isInFlyout && !b.outputConnection && !!b.previousConnection && b.isDeletable();
const saveOne = (b: Blockly.Block): any => Blockly.serialization.blocks.save(b, { addCoordinates: false, addNextBlocks: false, addInputBlocks: true, doFullSerialization: false });
/** Without the ids of the blocks: the copy gets its own. The ids of the variables stay. */
const noIds = (j: any): any => JSON.parse(JSON.stringify(j, function (this: any, k, v) {
  return k === 'id' && typeof v === 'string' && typeof this.type === 'string' && !('name' in this) ? undefined : v;
}));

export function setupMultiSelect(ws: Blockly.WorkspaceSvg, host: HTMLElement, tools: { say: (text: string) => void; replace: (ids: string[]) => void; pack: (blocks: Blockly.BlockSvg[]) => void }) {
  const picked = new Set<string>();
  let clip: any = null;
  const bar = document.createElement('div');
  bar.id = 'ms-bar';
  bar.hidden = true;
  host.appendChild(bar);

  /** The blocks chosen, in the order of the program; those inside another chosen one go with it. */
  const list = (): Blockly.BlockSvg[] => {
    const all = ws.getAllBlocks(true).filter((b) => picked.has(b.id)) as Blockly.BlockSvg[];
    return all.filter((b) => {
      for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) if (picked.has(p.id)) return false;
      return true;
    });
  };
  const paint = () => {
    for (const id of picked) if (!isStep(ws.getBlockById(id))) picked.delete(id);
    host.querySelectorAll('.ms-on').forEach((el) => !picked.has(el.getAttribute('data-id') ?? '') && el.classList.remove('ms-on'));
    for (const id of picked) (ws.getBlockById(id) as Blockly.BlockSvg).getSvgRoot().classList.add('ms-on');
    const n = picked.size;
    bar.hidden = !n;
    if (!n) return;
    const off = list().every((b) => !b.isEnabled());
    const html = `<b>${n} ${n > 1 ? t('blocs choisis') : t('bloc choisi')}</b><button data-m="dup">${icon('plus', 14)}${t('Dupliquer')}</button><button data-m="copy">${t('Copier')}</button><button data-m="off">${off ? t('Activer') : t('Désactiver')}</button><button data-m="pack">${t('Grouper…')}</button><button data-m="rep">${t('Remplacer…')}</button><button data-m="del">${icon('trash', 14)}${t('Supprimer')}</button><button data-m="none" title="${t('Ne plus choisir')} (Esc)" aria-label="${t('Ne plus choisir')}">✕</button>`;
    if (bar.innerHTML !== html) bar.innerHTML = html;
  };
  const clear = () => (picked.clear(), paint());
  const group = (f: () => void) => {
    Blockly.Events.setGroup(true);
    try {
      f();
    } finally {
      Blockly.Events.setGroup(false);
    }
  };
  /** The chosen blocks as one stack, written in JSON. */
  const asStack = () => {
    const js = list().map((b) => noIds(saveOne(b)));
    for (let i = js.length - 2; i >= 0; i--) js[i].next = { block: js[i + 1] };
    return js[0];
  };
  const paste = (json: any, after?: Blockly.Block | null) => {
    let head: Blockly.BlockSvg | null = null;
    group(() => {
      const v = ws.getMetricsManager().getViewMetrics(true);
      head = Blockly.serialization.blocks.append({ ...json, x: Math.round(v.left + v.width / 3), y: Math.round(v.top + v.height / 3) }, ws, { recordUndo: true }) as Blockly.BlockSvg;
      if (after?.nextConnection) after.nextConnection.connect(head.previousConnection!);
    });
    picked.clear();
    for (let b = head as Blockly.Block | null, k = count(json); b && k--; b = b.getNextBlock()) picked.add(b.id);
    paint();
  };
  const count = (j: any): number => (j ? 1 + count(j.next?.block) : 0);
  const act = (a: string) => {
    const bs = list();
    if (a === 'none') return clear();
    if (!bs.length) return;
    if (a === 'copy') {
      clip = asStack();
      tools.say(t('Blocs copiés : Ctrl+V pour les coller'));
    } else if (a === 'dup') paste(asStack(), bs[bs.length - 1]);
    else if (a === 'pack') tools.pack(bs);
    else if (a === 'rep') tools.replace([...picked]);
    else if (a === 'off') {
      const on = bs.every((b) => !b.isEnabled());
      group(() => bs.forEach((b) => b.setEnabled(on)));
      paint();
    } else if (a === 'del') {
      group(() => bs.forEach((b) => b.dispose(true, true)));
      const n = bs.length;
      clear();
      tools.say(`${n} ${n > 1 ? t('blocs supprimés') : t('bloc supprimé')}. ${t('Ctrl+Z pour annuler')}`);
    }
  };
  bar.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')?.dataset.m;
    if (a) act(a);
  };

  const blockAt = (el: Element | null) => {
    const id = el?.closest('.blocklyDraggable')?.getAttribute('data-id');
    let b: Blockly.Block | null = id ? ws.getBlockById(id) : null;
    while (b && b.outputConnection) b = b.getParent(); // a value: the block that uses it
    return isStep(b) ? b : null;
  };
  /** One stack with all the chosen blocks, taken out of the program: Blockly then moves it as usual. */
  const gather = (held: Blockly.BlockSvg): Blockly.BlockSvg => {
    const bs = list(), at = held.getRelativeToSurfaceXY();
    for (const b of bs) b.unplug(true);
    for (let i = 1; i < bs.length; i++) bs[i - 1].nextConnection?.connect(bs[i].previousConnection!);
    const head = bs[0];
    Blockly.renderManagement.triggerQueuedRenders();
    const now = head.getRelativeToSurfaceXY();
    head.moveBy(at.x - now.x, at.y - now.y);
    return head;
  };
  const svg = ws.getParentSvg();
  svg.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted && (e as any).fromMs) return;
    if (e.button !== 0) return;
    const el = e.target as Element;
    if (el.closest('.blocklyFlyout, .blocklyScrollbarHandle, .blocklyZoom, .blocklyTrash')) return;
    const b = blockAt(el), onBlock = el.closest('.blocklyDraggable');
    if (e.shiftKey) {
      // Shift: choose
      if (onBlock && !b) return;
      e.stopPropagation();
      e.preventDefault();
      if (b) {
        // the block already selected the usual way joins in
        const cur = Blockly.common.getSelected() as Blockly.Block | null;
        if (!picked.size && isStep(cur) && cur !== b) picked.add(cur.id);
        if (!picked.delete(b.id)) picked.add(b.id);
        Blockly.common.setSelected(null as any);
        return paint();
      }
      return frame(e);
    }
    if (!picked.size) return;
    if (!b || !picked.has(b.id)) return clear();
    // on a chosen block: a click ends the choice, a move takes them all
    e.stopPropagation();
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY;
    const stop = () => (window.removeEventListener('pointermove', move, true), window.removeEventListener('pointerup', up, true));
    const up = () => {
      stop();
      clear();
      b.select();
    };
    const move = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
      stop();
      Blockly.Events.setGroup(true); // the drag and this are undone together
      const gid = Blockly.Events.getGroup();
      const head = gather(b);
      const again = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x0, clientY: y0, button: 0, buttons: 1, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true });
      (again as any).fromMs = true;
      Blockly.Events.setGroup(gid);
      head.pathObject.svgPath.dispatchEvent(again);
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
  }, true);

  function frame(e: PointerEvent) {
    const box = document.createElement('div');
    box.className = 'ms-frame';
    document.body.appendChild(box);
    const x0 = e.clientX, y0 = e.clientY;
    const before = new Set(picked);
    const move = (m: PointerEvent) => {
      const l = Math.min(x0, m.clientX), r = Math.max(x0, m.clientX), o = Math.min(y0, m.clientY), u = Math.max(y0, m.clientY);
      box.style.cssText = `left:${l}px;top:${o}px;width:${r - l}px;height:${u - o}px`;
      picked.clear();
      before.forEach((id) => picked.add(id));
      for (const b of ws.getAllBlocks(false)) {
        if (!isStep(b)) continue;
        const q = (b as Blockly.BlockSvg).pathObject.svgPath.getBoundingClientRect();
        // a block with others inside is taken only when the frame holds it whole: one can choose what is inside
        const holds = b.inputList.some((i) => i.type === Blockly.inputs.inputTypes.STATEMENT);
        if (holds ? q.left >= l && q.right <= r && q.top >= o && q.bottom <= u : q.left < r && q.right > l && q.top < u && q.bottom > o) picked.add(b.id);
      }
      paint();
    };
    const up = () => (window.removeEventListener('pointermove', move, true), window.removeEventListener('pointerup', up, true), box.remove());
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
  }

  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable || document.querySelector('.modal-dlg') || el.closest('#live-scr')) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    const one = Blockly.common.getSelected() as Blockly.Block | null;
    let a = '';
    if (picked.size) a = k === 'escape' ? 'none' : k === 'delete' || k === 'backspace' ? 'del' : mod && k === 'c' ? 'copy' : mod && k === 'x' ? 'cut' : mod && k === 'd' ? 'dup' : '';
    else if (mod && (k === 'c' || k === 'x')) clip = null; // something else is copied: that is what comes back
    if (mod && k === 'v' && clip && host.offsetParent) a = 'paste';
    if (!a) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (a === 'cut') act('copy'), act('del');
    else if (a === 'paste') paste(clip, picked.size ? list().pop() : isStep(one) ? one : null);
    else act(a);
  }, true);
  // the blocks that disappear (Ctrl+Z, another project) leave the choice
  ws.addChangeListener((e) => {
    if (picked.size && !e.isUiEvent) queueMicrotask(paint);
  });
  return { ids: () => [...picked], clear };
}
