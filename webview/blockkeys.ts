/* The blocks and the montage without the mouse. In the blocks: arrows to walk, Enter for all that can be done, A to add.
 * In the montage: Tab from part to part, Enter to wire them. */
import * as Blockly from 'blockly/core';
import type { CircuitEditor } from './circuit';
import { choose, speak, type Pick } from './keynav';

type B = Blockly.BlockSvg;
export interface KeyHost {
  t: (s: string) => string;
  /** Every block of the shelves that fits the words, best first. */
  shelf: (words: string) => { item: any; label: string; cat: string }[];
  menu: (items: any[], x: number, y: number) => void;
  busy: () => boolean;
}
const real = (b: Blockly.Block | null | undefined): b is B => !!b && !b.isShadow() && !b.isInsertionMarker();
const text = (b: Blockly.Block) => b.toString(60).replace(/\s+/g, ' ');
/** The blocks one under the other, as they are read: the step, then what is inside it. */
export function lines(ws: Blockly.Workspace): B[] {
  const out: B[] = [], walk = (b: Blockly.Block | null) => {
    for (let x = b; x; x = x.getNextBlock()) {
      if (real(x)) out.push(x);
      if (!x.isCollapsed()) for (const i of x.inputList) if (i.type === Blockly.inputs.inputTypes.STATEMENT) walk(i.connection!.targetBlock());
    }
  };
  ws.getTopBlocks(true).forEach(walk);
  return out;
}
const stepOf = (b: B): B => { let x: Blockly.Block = b; while (x.outputConnection && x.getParent()) x = x.getParent()!; return x as B; };
const values = (b: Blockly.Block): B[] => b.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.VALUE).map((i) => i.connection!.targetBlock()).filter(real);

/** Moves a step one place up or down, into and out of the blocks that hold others. */
export function shift(b: B, d: number): boolean {
  const from = b.previousConnection?.targetConnection;
  if (!from || !b.isMovable()) return false;
  const next = b.getNextBlock();
  let to: Blockly.Connection | null = null;
  if (d < 0) to = from.getSourceBlock().previousConnection?.targetConnection ?? null; // before the one above, or out of the block around
  else to = next ? next.nextConnection : b.getSurroundParent()?.nextConnection ?? null;
  if (!to || to === from) return false;
  const old = Blockly.Events.getGroup();
  if (!old) Blockly.Events.setGroup(true);
  try {
    b.unplug(true); // the ones under it close the gap
    const under = to.targetConnection;
    if (!to.getConnectionChecker().canConnect(to, b.previousConnection!, false)) return from.connect(b.previousConnection!), false;
    to.connect(b.previousConnection!);
    if (under && b.nextConnection && !b.nextConnection.isConnected()) b.nextConnection.connect(under);
    return true;
  } finally {
    if (!old) Blockly.Events.setGroup(false);
  }
}
/** What a kind of block can be plugged into, tried once in a workspace nobody sees. */
const probe = new Blockly.Workspace(), kinds = new Map<string, Blockly.Block | null>();
const kindOf = (type: string) => {
  if (!kinds.has(type)) {
    let b: Blockly.Block | null = null;
    Blockly.Events.disable();
    try { b = probe.newBlock(type); } catch { /* needs the real workspace: not offered */ } finally { Blockly.Events.enable(); }
    kinds.set(type, b);
  }
  return kinds.get(type)!;
};
const fits = (to: Blockly.Connection, type: string) => {
  const b = kindOf(type), plug = b && (to.type === Blockly.ConnectionType.INPUT_VALUE ? b.outputConnection : b.previousConnection);
  if (!plug) return false;
  const a = to.getCheck(), c = plug.getCheck();
  return !a || !c || a.some((x) => c.includes(x));
};

export function blockKeys(ws: Blockly.WorkspaceSvg, ed: CircuitEditor, h: KeyHost) {
  const { t } = h;
  const pick = (b: B | undefined | null) => { if (!b) return; Blockly.common.setSelected(b), ws.markFocused(); const r = b.getBoundingRectangle(), v = ws.getMetricsManager().getViewMetrics(true); if (r.top < v.top || r.left < v.left || r.top + 30 > v.top + v.height || r.left + 60 > v.left + v.width) ws.centerOnBlock(b.id); speak([text(b), b.isEnabled() ? '' : t('Désactivé'), b.getIcon(Blockly.icons.WarningIcon.TYPE)?.getText() ?? ''].filter(Boolean).join('. ')); };
  const add = (to: Blockly.Connection, title: string) => {
    const make = (words: string): Pick[] => h.shelf(words).filter((x) => fits(to, x.item.type)).map((x) => ({ label: x.label, more: x.cat, run: () => {
      Blockly.Events.setGroup(true);
      try {
        const b = Blockly.serialization.blocks.append({ ...x.item, kind: undefined }, ws, { recordUndo: true }) as B, plug = to.type === Blockly.ConnectionType.INPUT_VALUE ? b.outputConnection! : b.previousConnection!, under = to.targetConnection;
        to.connect(plug);
        if (under && plug === b.previousConnection && b.nextConnection && !b.nextConnection.isConnected() && !under.isConnected()) b.nextConnection.connect(under);
        pick(b);
      } finally { Blockly.Events.setGroup(false); }
      focus();
    } }));
    choose(title, make(''), t('Tape un mot : allumer, attendre, écran, si…'), make);
  };
  const focus = () => ws.getParentSvg().focus({ preventScroll: true, focusVisible: true } as any);
  const name = (i: Blockly.Input) => { const s = i.fieldRow.filter((f) => !f.EDITABLE).map((f) => f.getText().trim()).filter(Boolean).join(' '); return s; };
  /** Everything that can be done with this block. */
  const doMenu = (b: B) => {
    const items: any[] = [], undo = (f: () => void) => () => { Blockly.Events.setGroup(true); try { f(); } finally { Blockly.Events.setGroup(false); } };
    const fields = (x: Blockly.Block, own = '') => {
      let before = own;
      for (const i of x.inputList) {
        for (const f of i.fieldRow) {
          if (f.EDITABLE && f.isVisible() && f.isCurrentlyEditable()) {
            const isBox = f instanceof Blockly.FieldCheckbox, list = f instanceof Blockly.FieldDropdown;
            const say = `${before ? before + ' : ' : ''}${isBox ? (f.getValueBoolean() ? t('oui') : t('non')) : f.getText()}`;
            items.push({ label: `${t('Changer')} ${say}`, run: () => {
              if (isBox) return f.setValue(!f.getValueBoolean()), focus();
              if (list) return choose(t('Changer') + ' ' + before, f.getOptions(false).map((o) => { const [n, v] = o as [any, string]; return { label: typeof n === 'string' ? n : n?.alt ?? v, run: () => (f.setValue(v), focus()) }; }), t('Tape pour chercher'));
              f.showEditor();
            } });
          } else if (f.getText().trim()) before = f.getText().trim();
        }
        const in_ = i.connection?.targetBlock();
        if (in_?.isShadow()) fields(in_, before);
      }
    };
    fields(b);
    if (items.length) items.push('-');
    for (const i of b.inputList) if (i.connection && i.isVisible()) {
      const n = name(i), inside = i.type === Blockly.inputs.inputTypes.STATEMENT;
      if (inside) { let c = i.connection; items.push({ label: t('Ajouter dedans') + (n ? ` « ${n} »` : '') + '…', run: () => { while (c.targetBlock()?.nextConnection) c = c.targetBlock()!.nextConnection as Blockly.RenderedConnection; add(c, t('Ajouter dedans')); } }); }
      else if (!real(i.connection.targetBlock())) items.push({ label: t('Mettre un bloc à la place de') + ` « ${i.connection.targetBlock()?.toString(20) ?? (n || '…')} »…`, run: () => add(i.connection!, t('Choisir une valeur')) });
    }
    if (b.nextConnection) items.push({ label: t('Ajouter après') + '…', key: 'A', run: () => add(b.nextConnection!, t('Ajouter après')) });
    items.push('-', { label: t('Monter d’une place'), key: 'Alt+↑', off: () => !b.previousConnection?.isConnected(), run: undo(() => (shift(b, -1), pick(b), focus())) }, { label: t('Descendre d’une place'), key: 'Alt+↓', off: () => !b.previousConnection?.isConnected(), run: undo(() => (shift(b, 1), pick(b), focus())) },
      { label: b.isEnabled() ? t('Désactiver') : t('Activer'), run: () => (b.setEnabled(!b.isEnabled()), focus()) }, { label: t('Supprimer'), key: 'Suppr', off: () => !b.isDeletable(), run: () => remove(b) });
    const r = (b.pathObject as any).svgPath.getBoundingClientRect();
    h.menu(items, Math.min(r.left + 24, innerWidth - 300), Math.max(8, Math.min(r.top + 30, innerHeight - 260)));
  };
  const remove = (b: B) => { const l = lines(ws), k = l.indexOf(stepOf(b)), up = b.outputConnection ? b.getParent() : null; b.checkAndDelete(), pick((up as B) ?? lines(ws)[Math.max(0, k - 1)]), focus(); };

  document.getElementById('blockly')!.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || h.busy() || el.matches('input, textarea, select') || el.closest('.blocklyToolboxDiv, .blocklyWidgetDiv, .blocklyDropDownDiv, #block-search')) return;
    const now = Blockly.common.getSelected(), b = now instanceof Blockly.BlockSvg && !now.isInFlyout ? now : null, l = lines(ws), stop = () => (e.preventDefault(), e.stopPropagation());
    if (/^Arrow/.test(e.key)) {
      stop();
      if (!b) return pick(l[0]);
      const at = l.indexOf(stepOf(b)), up = e.key === 'ArrowUp', down = e.key === 'ArrowDown';
      if (e.altKey) { if (up || down) shift(stepOf(b), up ? -1 : 1), pick(stepOf(b)); return; }
      if (up || down) return pick(l[at + (up ? -1 : 1)]);
      if (e.key === 'ArrowRight') { const inside = values(b)[0]; if (inside) return pick(inside); const p = b.outputConnection && b.getParent(), mates = p ? values(p) : []; return pick(mates[mates.indexOf(b) + 1]); }
      const p = b.outputConnection ? b.getParent() : null, mates = p ? values(p) : [], k = mates.indexOf(b);
      return pick(k > 0 ? mates[k - 1] : (p as B) ?? (b.getSurroundParent() as B));
    }
    if (e.altKey) return;
    if (e.key === 'Enter' && b) return stop(), doMenu(b);
    if (e.key.toLowerCase() === 'a' && (b || l.length)) {
      const x = stepOf(b ?? l[0]);
      stop();
      if (x.nextConnection) return add(x.nextConnection, t('Ajouter après'));
      // the program itself: inside, at the end of its last part
      let c = x.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.STATEMENT).at(-1)?.connection ?? null;
      while (c?.targetBlock()?.nextConnection) c = c.targetBlock()!.nextConnection as Blockly.RenderedConnection;
      if (c) add(c, t('Ajouter dedans'));
    }
  });
  ws.getParentSvg().setAttribute('aria-label', t('Blocs : flèches pour se déplacer, Entrée pour agir, A pour ajouter'));

  /* ---- the montage ---- */
  const world = document.getElementById('stage')!;
  world.addEventListener('focusin', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.cpart');
    if (c && c === e.target && c.matches(':focus-visible') && !h.busy() && c.dataset.id !== 'uno') ed.select({ part: c.dataset.id! });
  });
  const wires = (id: string) => ed.circuit.wires.filter((w) => w.a.startsWith(id + ':') || w.b.startsWith(id + ':'));
  const pins = (): { ref: string; label: string }[] => Array.from(world.querySelectorAll<HTMLElement>('.pin')).map((p) => ({ ref: p.dataset.ref!, label: p.title }));
  const other = (r: string) => ed.circuit.wires.filter((w) => w.a === r || w.b === r).map((w) => pins().find((p) => p.ref === (w.a === r ? w.b : w.a))?.label ?? '').filter(Boolean).join(', ');
  const wire = (id: string) => choose(t('Quelle broche relier ?'), pins().filter((p) => p.ref.startsWith(id + ':')).map((p) => ({ label: p.label, more: other(p.ref) ? '→ ' + other(p.ref) : t('libre'), run: () =>
    choose(`${p.label} →`, pins().filter((q) => !q.ref.startsWith(id + ':')).sort((a, b) => Number(b.ref.startsWith('uno:')) - Number(a.ref.startsWith('uno:'))).map((q) => ({ label: q.label, more: other(q.ref) ? t('déjà pris') : '', run: () => (ed.addWire(p.ref, q.ref), ed.changed(), speak(`${p.label} → ${q.label}`), world.querySelector<HTMLElement>(`.cpart[data-id="${id}"]`)?.focus()) })), t('Tape une broche : 9, A0, GND, 5V…')) })), t('Tape pour chercher'));
  world.addEventListener('keydown', (e) => {
    const c = e.target as HTMLElement;
    if (e.key !== 'Enter' || !c.classList.contains('cpart') || h.busy()) return;
    e.preventDefault(), e.stopPropagation();
    const id = c.dataset.id!, part = ed.circuit.parts.find((p) => p.id === id), r = c.getBoundingClientRect(), mine = wires(id), named = (w: { a: string; b: string }) => { const p = pins(); return `${p.find((x) => x.ref === w.a)?.label ?? w.a} — ${p.find((x) => x.ref === w.b)?.label ?? w.b}`; };
    h.menu([{ label: t('Relier une broche') + '…', run: () => wire(id) }, { label: t('Enlever un fil') + '…', off: () => !mine.length, run: () => choose(t('Enlever un fil'), mine.map((w) => ({ label: named(w), run: () => (ed.removeWire(w), c.focus()) })), t('Tape pour chercher')) },
      ...(part ? ['-', { label: t('Dupliquer'), key: 'Ctrl+D', run: () => ed.paste(part) }, { label: t('Supprimer'), key: 'Suppr', run: () => ed.removePart(part) }] : [])], Math.min(r.left + r.width / 2, innerWidth - 300), Math.min(r.top + r.height / 2, innerHeight - 200));
  });
}
