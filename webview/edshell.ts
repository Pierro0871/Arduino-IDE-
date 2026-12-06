/* The common frame of the screen editors (drawings, sprites, fonts, LCD animations, LCD characters):
   same layout (tools | work area | panels), same shortcuts, undo / redo everywhere. */

export interface Tool {
  id: string;
  icon: string;
  label: string;
}
/** Same letters as in Photoshop, the same in every editor. */
export const TOOL_KEYS: Record<string, string> = { pen: 'B', eraser: 'E', line: 'L', rect: 'U', circle: 'O', fill: 'G', text: 'T', brush: 'J', pfill: 'K' };

/** The tools column: one icon per tool, then undo / redo. */
export function toolColumn(tools: Tool[], current: string, extra = ''): string {
  const b = (id: string, icon: string, label: string, attr: string, on = false) => {
    const k = TOOL_KEYS[id];
    const l = label + (k ? ` (${k})` : '');
    return `<button ${attr} class="${on ? 'on' : ''}" data-label="${esc(l)}" title="${esc(l)}" aria-label="${esc(l)}">${icon}</button>`;
  };
  return `<div class="ps-tools">${tools.map((t) => b(t.id, t.icon, t.label, `data-tool="${t.id}"`, t.id === current)).join('')}${extra}
    <span class="ps-sep"></span>${b('', '↶', 'Annuler (Ctrl+Z)', 'data-ed="undo"')}${b('', '↷', 'Refaire (Ctrl+Y)', 'data-ed="redo"')}</div>`;
}

/** A panel of the right column. */
export const panel = (title: string, body: string, cls = '') => `<div class="ps3-pnl ${cls}"><div class="ps3-h">${esc(title)}</div><div>${body}</div></div>`;

/** The head of the window: title, hint, close. */
export const head = (title: string, hint: string, extra = '') => `<div class="dr-head"><b>${title}</b><span class="dr-hint">${hint}</span>${extra}<button data-ed="close" title="Fermer (Échap)">Fermer</button></div>`;

/** Snapshots before each change: undo goes back, redo forward again. */
export class History<T> {
  private back: T[] = [];
  private fwd: T[] = [];
  constructor(private snap: () => T, private restore: (v: T) => void, private max = 60) {}
  /** Call before a change. */
  push() {
    this.back.push(this.snap());
    if (this.back.length > this.max) this.back.shift();
    this.fwd.length = 0;
  }
  undo() {
    const v = this.back.pop();
    if (v === undefined) return false;
    this.fwd.push(this.snap());
    this.restore(v);
    return true;
  }
  redo() {
    const v = this.fwd.pop();
    if (v === undefined) return false;
    this.back.push(this.snap());
    this.restore(v);
    return true;
  }
  clear() {
    this.back.length = this.fwd.length = 0;
  }
  get canUndo() {
    return this.back.length > 0;
  }
  get canRedo() {
    return this.fwd.length > 0;
  }
}

export interface Keys {
  undo(): void;
  redo(): void;
  close(): void;
  tool?(id: string): void;
  arrow?(dx: number, dy: number): void;
}
/** The same keyboard in every editor, as long as the window is open. */
export function bindKeys(box: HTMLElement, k: Keys) {
  const byKey = Object.fromEntries(Object.entries(TOOL_KEYS).map(([id, key]) => [key.toLowerCase(), id]));
  const on = (e: KeyboardEvent) => {
    if (!box.isConnected) return document.removeEventListener('keydown', on, true);
    // the topmost editor only (another window may be open above it)
    const top = Array.from(document.querySelectorAll<HTMLElement>('.ed3-host')).pop();
    if (top && top !== box) return;
    const el = e.target as HTMLElement;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !['checkbox', 'radio', 'range', 'button', 'color'].includes((el as HTMLInputElement).type);
    const key = e.key.toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') k.close();
    else if (typing) return;
    else if (mod && key === 'z' && !e.shiftKey) k.undo();
    else if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) k.redo();
    else if (!mod && !e.altKey && k.tool && byKey[key] && box.querySelector(`.ps-tools [data-tool="${byKey[key]}"]`)) k.tool(byKey[key]);
    else if (!mod && k.arrow && e.key.startsWith('Arrow')) k.arrow(e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('keydown', on, true);
  box.classList.add('ed3-host');
}

/** Greys out undo / redo when there is nothing to undo / redo. */
export function syncUndo(box: HTMLElement, h: { canUndo: boolean; canRedo: boolean }) {
  box.querySelector<HTMLButtonElement>('[data-ed=undo]')?.toggleAttribute('disabled', !h.canUndo);
  box.querySelector<HTMLButtonElement>('[data-ed=redo]')?.toggleAttribute('disabled', !h.canRedo);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
