/* The « Historique » panel: each change in words, and a click goes back to it. The steps are those of Ctrl+Z (main.ts). */
import * as Blockly from 'blockly/core';
import { partLabel, type Circuit } from './circuit';
import { icon } from './icons';

export interface Act { k: 'blocs' | 'montage' | 'dessins'; at: number; group?: string; was?: string; now?: string; say?: string; /** what the words are about */ about?: { rank: number; id?: string; n: number; from?: string } }
type T = (s: string) => string;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const cut = (s: string, n = 38) => ((s = s.replace(/\s+/g, ' ').replace(/ \?(?= |$)/g, '').trim()), s.length > n ? s.slice(0, n - 1) + '…' : s);
export const blockName = (b: Blockly.Block | null, n?: number) => (b ? cut(b.toString(), n) : '');
/** The block that reads as a sentence: a number is shown with the block that holds it. */
const whole = (b: Blockly.Block | null) => {
  while (b?.outputConnection && b.getParent()) b = b.getParent();
  return b;
};
/** The words of a block that is gone: it is made again, out of sight. */
function goneName(json: any, ws: Blockly.Workspace): string {
  const w = new Blockly.Workspace();
  Blockly.Events.disable();
  try {
    for (const v of ws.getAllVariables()) w.createVariable(v.name, v.type, v.getId());
    return blockName(Blockly.serialization.blocks.append({ ...json, next: undefined }, w));
  } catch {
    return '';
  } finally {
    w.dispose();
    Blockly.Events.enable();
  }
}
const RANK: Record<string, number> = { create: 5, delete: 4, var_create: 2, var_rename: 3, var_delete: 3, change: 3, move: 1 };

/** Adds a change of the blocks to the words of its step: the strongest one names it (adding a block also moves it). */
export function sayBlocks(a: Act, e: any, ws: Blockly.Workspace, t: T) {
  const rank = RANK[e.type] ?? 0, was = a.about;
  if (was && (rank < was.rank || (rank === was.rank && e.type !== 'change' && e.type !== 'create' && e.type !== 'delete'))) return;
  const b = e.blockId ? ws.getBlockById(e.blockId) : null, top = whole(b), name = blockName(top);
  if (was && rank === was.rank && was.id !== e.blockId) {
    if (e.type !== 'change' && b?.getParent() && e.type === 'create') return;
    was.n++;
    a.say = a.say!.replace(/ \(\+\d+\)$/, '') + ` (+${was.n - 1})`;
    return;
  }
  a.about = { rank, id: e.blockId, n: 1, from: was?.id === e.blockId && was?.from !== undefined ? was.from : e.oldValue === undefined ? undefined : String(e.oldValue) };
  const v = (x: unknown) => cut(String(x ?? ''), 16), from = a.about.from;
  if (e.type === 'create') a.say = `${t('Ajouter')} : ${name}`;
  else if (e.type === 'delete') a.say = `${t('Supprimer')} : ${goneName(e.oldJson, ws) || t('un bloc')}`;
  else if (e.type === 'move') a.say = `${t('Déplacer')} : ${name}`;
  else if (e.type === 'change') {
    const field = e.element === 'field' && b?.getField(e.name), plain = field && !(field instanceof Blockly.FieldDropdown) && !(field instanceof Blockly.FieldVariable);
    a.say = plain && from !== undefined && from.length < 40 ? `${v(from) || '∅'} → ${v(e.newValue) || '∅'} : ${name}`
      : e.element === 'disabled' ? `${t(e.newValue ? 'Désactiver' : 'Activer')} : ${name}`
      : e.element === 'comment' ? `${t('Commentaire')} : ${name}`
      : e.element === 'collapsed' ? `${t(e.newValue ? 'Replier' : 'Déplier')} : ${name}` : `${t('Modifier')} : ${name}`;
  } else if (e.type?.startsWith('var_')) a.say = `${t('Variable')} : ${v(e.newName ?? e.varName)}`;
  else a.say = t('Changer les blocs');
}

/** What changed between two circuits. */
export function sayCircuit(before: string | undefined, after: Circuit, t: T): string {
  let old: Circuit;
  try {
    old = JSON.parse(before ?? '');
  } catch {
    return t('Changer le montage');
  }
  const names = (c: Circuit, l: Circuit['parts']) => cut(l.map((p) => partLabel(c, p)).join(', '), 44);
  const had = new Map(old.parts.map((p) => [p.id, p])), has = new Map(after.parts.map((p) => [p.id, p]));
  const plus = after.parts.filter((p) => !had.has(p.id)), minus = old.parts.filter((p) => !has.has(p.id));
  if ((old.board ?? 'uno') !== (after.board ?? 'uno')) return `${t('Carte')} : ${{ uno: 'Arduino Uno', nano: 'Arduino Nano', mega: 'Arduino Mega', esp32: 'ESP32' }[after.board ?? 'uno']}`;
  if (plus.length && minus.length) return `${t('Remplacer')} : ${names(old, minus)} → ${names(after, plus)}`;
  if (plus.length) return `${t('Ajouter')} : ${names(after, plus)}`;
  if (minus.length) return `${t('Supprimer')} : ${names(old, minus)}`;
  const place = (p: any) => JSON.stringify({ ...p, x: 0, y: 0, rot: 0 });
  const set = after.parts.filter((p) => place(p) !== place(had.get(p.id)));
  if (set.length) return `${t('Régler')} : ${names(after, set)}`;
  const key = (w: { a: string; b: string }) => [w.a, w.b].sort().join('|');
  const wOld = new Set(old.wires.map(key)), wNew = new Set(after.wires.map(key));
  const on = after.wires.filter((w) => !wOld.has(key(w))), off = old.wires.filter((w) => !wNew.has(key(w)));
  const ends = (c: Circuit, l: { a: string; b: string }[]) => {
    const ids = [...new Set(l.flatMap((w) => [w.a, w.b]).map((x) => x.split(':')[0]))];
    return names(c, c.parts.filter((p) => ids.includes(p.id))) || (l.length > 1 ? `${l.length} ${t('fils')}` : t('fil'));
  };
  const moved = after.parts.filter((p) => JSON.stringify(p) !== JSON.stringify(had.get(p.id)));
  if (moved.length) return `${t('Déplacer')} : ${names(after, moved)}`;
  if (on.length) return `${t(off.length ? 'Rebrancher' : 'Brancher')} : ${ends(after, on)}`;
  if (off.length) return `${t('Débrancher')} : ${ends(old, off)}`;
  if (JSON.stringify(old.notes ?? []) !== JSON.stringify(after.notes ?? [])) return t('Changer une étiquette');
  return JSON.stringify(old.wires) !== JSON.stringify(after.wires) ? t('Changer un fil') : t('Changer le montage');
}

const ART: Record<string, string> = { drawings: 'Dessins', lcdAnims: 'Animations LCD', web: 'Page web', menus: 'Menus', pages: 'Pages', sprites: 'Sprites', fonts: 'Polices', lcdGlyphs: 'Caractères LCD', swatches: 'Couleurs', layers: 'Calques' };
export function sayArt(keys: readonly string[], was: string | undefined, now: string, t: T): string {
  try {
    const a = JSON.parse(was ?? '[]'), b = JSON.parse(now);
    return `${t('Modifier')} : ${keys.filter((_, i) => JSON.stringify(a[i]) !== JSON.stringify(b[i])).map((k) => t(ART[k] ?? k)).join(', ')}`;
  } catch {
    return t('dessins et écrans');
  }
}

/** Changes made within the same moment come back together. */
export const steps = (l: Act[]) => l.reduce<Act[][]>((out, a) => {
  const last = out[out.length - 1];
  if (last && Math.abs(a.at - last[last.length - 1].at) <= 60) last.push(a);
  else out.push([a]);
  return out;
}, []);

export function drawPast(box: HTMLElement, acts: Act[], undone: Act[], first: string, t: T) {
  const past = steps(acts), next = steps([...undone].reverse()), from = Math.max(0, past.length - 150);
  const IC = { blocs: 'blocks', montage: 'wire', dessins: 'brush' };
  const line = (s: Act[], n: number, on: boolean, later: boolean) => {
    const says = [...new Set(s.map((a) => a.say).filter(Boolean))];
    return `<li data-n="${n}" tabindex="0" class="${on ? 'on' : ''}${later ? ' later' : ''}" title="${esc(says.join('\n'))}">${icon(IC[s[0].k], 15)}<span>${esc(says[0] ?? t(s[0].k))}</span></li>`;
  };
  const html = `<ul class="ly-l hy-l"><li data-n="0" tabindex="0" class="${past.length ? '' : 'on'}">${icon('page', 15)}<span>${esc(t('Ouvrir'))} : ${esc(first)}</span></li>${past.slice(from).map((s, i) => line(s, from + i + 1, from + i + 1 === past.length, false)).join('')}${next.map((s, i) => line(s, past.length + i + 1, false, true)).join('')}</ul>
    <p class="hint">${esc(t('Clique une ligne pour revenir à ce moment. Les lignes grises reviennent tant que tu ne changes rien.'))}</p>`;
  if (box.innerHTML === html) return;
  box.innerHTML = html;
  box.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}
