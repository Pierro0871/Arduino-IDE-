/* « Chercher et remplacer »: a component, a pin, a variable, a text or a number, everywhere, after a look at what will change. */
import * as Blockly from 'blockly/core';
import { t } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Kind = 'part' | 'pin' | 'var' | 'text' | 'num';
interface Hit { block: Blockly.Block; field: Blockly.Field; value: string }
const KINDS: [Kind, string][] = [['part', 'un composant'], ['pin', 'une broche'], ['var', 'une variable'], ['text', 'un texte'], ['num', 'un nombre']];

function kindOf(f: Blockly.Field): Kind | null {
  if (f instanceof Blockly.FieldVariable) return 'var';
  if (f instanceof Blockly.FieldNumber) return 'num';
  if (f instanceof Blockly.FieldDropdown) return /^PART\d*$/.test(f.name ?? '') ? 'part' : /PIN|BROCHE/.test(f.name ?? '') ? 'pin' : null;
  if (f instanceof Blockly.FieldTextInput) return 'text';
  return null;
}
const optionsOf = (f: Blockly.Field) => (f as Blockly.FieldDropdown).getOptions(false).map(([l, v]) => [typeof l === 'string' ? l : v, v] as [string, string]);

export function replaceDialog(ws: Blockly.WorkspaceSvg, tools: { partName: (id: string) => string; done: (text: string) => void }, only: string[] = []) {
  document.getElementById('rep-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'rep-dlg';
  box.className = 'modal-dlg';
  const inside = new Set(only.flatMap((id) => ws.getBlockById(id)?.getDescendants(false).filter((b) => {
    for (let p: Blockly.Block | null = b; p; p = p.getSurroundParent()) if (p.id === id) return true;
    return false;
  }).map((b) => b.id) ?? []));
  const fields: Record<Kind, Hit[]> = { part: [], pin: [], var: [], text: [], num: [] };
  for (const b of ws.getAllBlocks(true)) {
    if (only.length && !inside.has(b.id)) continue;
    for (const i of b.inputList) for (const f of i.fieldRow) {
      const k = kindOf(f);
      if (k) fields[k].push({ block: b, field: f, value: String(f.getValue()) });
    }
  }
  let kind: Kind = KINDS.find(([k]) => fields[k].length)?.[0] ?? 'part';
  const from: Partial<Record<Kind, string>> = {}, to: Partial<Record<Kind, string>> = {};
  const skip = new Set<Hit>();
  const label = (k: Kind, v: string) => (k === 'part' ? tools.partName(v) : k === 'var' ? ws.getVariableById(v)?.name ?? v : k === 'num' ? v.replace('.', ',') : v);
  const hits = () => fields[kind].filter((h) => (kind === 'text' ? !!from.text && h.value.toLowerCase().includes(from.text.toLowerCase()) : h.value === from[kind]));
  const after = (h: Hit): string => (kind === 'text' ? h.value.split(new RegExp(from.text!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')).join(to.text ?? '') : to[kind] ?? '');
  /** A block for LEDs does not accept a screen: it stays as it is. */
  const accepts = (h: Hit) => {
    if (kind === 'text') return true;
    const v = to[kind];
    if (v === undefined || v === '') return false;
    if (kind === 'num') return Number.isFinite(Number(v));
    if (kind === 'var') return ws.getVariableById(v)?.type === ws.getVariableById(h.value)?.type;
    return optionsOf(h.field).some(([, o]) => o === v);
  };
  const stmt = (b: Blockly.Block) => {
    while (b.outputConnection && b.getParent()) b = b.getParent()!;
    return b;
  };
  const text = (b: Blockly.Block) => {
    // only the first row of a block that holds others
    const s = stmt(b).inputList.filter((i) => i.type !== Blockly.inputs.inputTypes.STATEMENT).flatMap((i) => [...i.fieldRow.map((f) => f.getText()), i.connection?.targetBlock()?.toString() ?? '']).join(' ').replace(/\s+/g, ' ').trim();
    return s.length > 90 ? s.slice(0, 90) + '…' : s;
  };
  const choices = () => {
    const seen = new Map<string, number>();
    for (const h of fields[kind]) seen.set(h.value, (seen.get(h.value) ?? 0) + 1);
    return [...seen];
  };
  const targets = (): [string, string][] => {
    if (kind === 'var') {
      const type = from.var ? ws.getVariableById(from.var)?.type : '';
      return ws.getAllVariables().filter((v) => v.type === type && v.getId() !== from.var).map((v) => [v.name, v.getId()]);
    }
    const all = new Map<string, string>();
    for (const h of hits()) for (const [l, v] of optionsOf(h.field)) if (v !== from[kind] && v !== '') all.set(v, l);
    return [...all].map(([v, l]) => [l, v]);
  };
  const draw = () => {
    if (kind !== 'text' && from[kind] === undefined) from[kind] = choices()[0]?.[0];
    const typed = kind === 'text' || kind === 'num';
    const tg = typed ? [] : targets();
    if (!typed && !tg.some(([, v]) => v === to[kind])) to[kind] = tg[0]?.[1];
    box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>${esc(t('Chercher et remplacer'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      ${only.length ? `<p class="hint">${esc(t('Seulement dans les blocs choisis.'))}</p>` : ''}
      <div class="rep-kinds">${KINDS.map(([k, l]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}"${fields[k].length ? '' : ' disabled'}>${esc(t(l))}</button>`).join('')}</div>
      <div class="rep-row"><label>${esc(t('Remplacer'))}<br>${kind === 'text' ? `<input data-f="from" value="${esc(from.text ?? '')}" placeholder="${esc(t('texte à chercher'))}">` : `<select data-f="from">${choices().map(([v, n]) => `<option value="${esc(v)}"${v === from[kind] ? ' selected' : ''}>${esc(label(kind, v))} (${n})</option>`).join('')}</select>`}</label>
      <span>→</span><label>${esc(t('par'))}<br>${typed ? `<input data-f="to" value="${esc(to[kind] ?? '')}"${kind === 'num' ? ' inputmode="decimal"' : ''}>` : tg.length ? `<select data-f="to">${tg.map(([l, v]) => `<option value="${esc(v)}"${v === to[kind] ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : `<i>${esc(kind === 'part' ? t('aucun autre composant du même genre dans le montage') : t('rien d’autre à mettre'))}</i>`}</label></div>
      <div class="rep-list"></div><div class="insp-row"><button data-a="go" class="primary"></button></div></div>`;
    rows();
  };
  const rows = () => {
    const hs = hits(), ok = hs.filter((h) => accepts(h));
    box.querySelector('.rep-list')!.innerHTML = hs.map((h, i) => {
      const can = accepts(h);
      return `<label class="${can ? '' : 'no'}"><input type="checkbox" data-i="${i}"${can && !skip.has(h) ? ' checked' : ''}${can ? '' : ' disabled'}><span>${esc(text(h.block))}${can && kind === 'text' ? `<small>${esc(h.value)} → <b>${esc(after(h))}</b></small>` : ''}${can || to[kind] === undefined || to[kind] === '' ? '' : `<small>${esc(t('ce bloc ne l’accepte pas : il ne change pas'))}</small>`}</span></label>`;
    }).join('') || `<p class="hint">${esc(kind === 'text' && !from.text ? t('Écris le texte à chercher.') : t('rien'))}</p>`;
    const n = ok.filter((h) => !skip.has(h)).length, go = box.querySelector<HTMLButtonElement>('[data-a="go"]')!;
    go.textContent = n ? `${t('Remplacer')} (${n})` : t('Remplacer');
    go.disabled = !n;
  };
  box.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.i !== undefined) {
      const h = hits()[Number(el.dataset.i)];
      if (el.checked) skip.delete(h);
      else skip.add(h);
      return rows();
    }
    const v = kind === 'num' ? el.value.trim().replace(',', '.') : el.value;
    if (el.dataset.f === 'from') {
      from[kind] = v;
      if (kind === 'text') rows();
      else draw();
    } else if (el.dataset.f === 'to') (to[kind] = v), rows();
  });
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && box.remove());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return box.remove();
    if (el?.dataset.k) (kind = el.dataset.k as Kind), draw();
    if (el?.dataset.a !== 'go') return;
    const todo = hits().filter((h) => accepts(h) && !skip.has(h));
    Blockly.Events.setGroup(true);
    try {
      for (const h of todo) h.field.setValue(after(h));
    } finally {
      Blockly.Events.setGroup(false);
    }
    box.remove();
    tools.done(`${todo.length} ${todo.length > 1 ? t('endroits remplacés') : t('endroit remplacé')}. ${t('Ctrl+Z pour annuler')}`);
  };
  draw();
  document.body.appendChild(box);
  box.querySelector<HTMLElement>('.rep-row input, .rep-row select')?.focus();
}
