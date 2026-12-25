/* « Lire mon programme »: the blocks told in plain sentences. A click on a sentence shows its block. */
import * as Blockly from 'blockly/core';
import { t } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface Line { id: string; text: string; depth: number; head?: boolean }

/** « %1 est plus grand que %2 »: the holes filled with what the inputs say. */
const fill = (key: string, ...v: string[]) => t(key).replace(/%(\d)/g, (_, n) => v[Number(n) - 1] ?? '');
const quote = (x: string) => t('« %1 »').replace('%1', () => x);
const COMPARE: Record<string, string> = { EQ: '%1 est égal à %2', NEQ: '%1 est différent de %2', LT: '%1 est plus petit que %2', LTE: '%1 est plus petit ou égal à %2', GT: '%1 est plus grand que %2', GTE: '%1 est plus grand ou égal à %2' };
const MATHS: Record<string, string> = { ADD: '%1 plus %2', MINUS: '%1 moins %2', MULTIPLY: '%1 fois %2', DIVIDE: '%1 divisé par %2', POWER: '%1 puissance %2' };
const number = (b?: Blockly.Block | null) => (b?.type === 'math_number' ? Number(b.getFieldValue('NUM')) : NaN);
const simple = (b?: Blockly.Block | null) => !b || !['logic_operation', 'math_arithmetic', 'logic_ternary'].includes(b.type);

/** What a value block says. */
function say(b: Blockly.Block | null | undefined): string {
  if (!b) return t('(rien : il manque un bloc)');
  const at = (n: string) => b.getInputTargetBlock(n);
  const v = (n: string) => (simple(at(n)) ? say(at(n)) : `(${say(at(n))})`);
  switch (b.type) {
    case 'math_number': return String(b.getFieldValue('NUM')).replace('.', ',');
    case 'text': return quote(b.getFieldValue('TEXT'));
    case 'logic_boolean': return b.getFieldValue('BOOL') === 'TRUE' ? t('vrai') : t('faux');
    case 'logic_compare': return fill(COMPARE[b.getFieldValue('OP')], v('A'), v('B'));
    case 'logic_operation': return fill(b.getFieldValue('OP') === 'AND' ? '%1 et %2' : '%1 ou %2', v('A'), v('B'));
    case 'logic_negate': return fill('ce n’est pas vrai que %1', v('BOOL'));
    case 'math_arithmetic': return fill(MATHS[b.getFieldValue('OP')], v('A'), v('B'));
    case 'variables_get': case 'texte_get': return quote(b.getField('VAR')!.getText());
    case 'text_join': return b.inputList.filter((i) => i.connection).map((i) => say(i.connection!.targetBlock())).join(` ${t('suivi de')} `);
  }
  // a question becomes a condition, the units between brackets are only for the block
  return parts(b).map((p) => p.text).join(' ').replace(/\s*\?$/, '').replace(/\s*\((?:%|cm|°C?|g|0-\d+)\)/g, '');
}
/** The sentence of a block, cut at each slot that holds other blocks. */
function parts(b: Blockly.Block): { text: string; inside?: Blockly.Block | null; slot: boolean }[] {
  const out: { text: string; inside?: Blockly.Block | null; slot: boolean }[] = [];
  let words: string[] = [];
  const cut = (slot: boolean, inside?: Blockly.Block | null) => {
    const text = words.join(' ').replace(/[\s\u00a0]+/g, ' ').replace(/ \((?:%|cm|°C?|g|0-\d+)\)/g, '').replace(/ ([,.])/g, '$1').trim();
    if (text || slot) out.push({ text, slot, inside });
    words = [];
  };
  for (const i of b.inputList) {
    for (const f of i.fieldRow) if (!(f instanceof Blockly.FieldImage)) words.push(f instanceof Blockly.FieldTextInput && !(f instanceof Blockly.FieldNumber) ? quote(f.getText()) : f.getText());
    if (i.type === Blockly.inputs.inputTypes.STATEMENT) cut(true, i.connection!.targetBlock());
    else if (i.connection) words.push(say(i.connection.targetBlock()));
  }
  cut(false);
  return out;
}
const upper = (s: string) => s.replace(/^\s*([\p{L}])/u, (_, c) => c.toUpperCase());

function step(b: Blockly.Block, depth: number, out: Line[]) {
  const at = (n: string) => b.getInputTargetBlock(n);
  const one = (text: string) => void out.push({ id: b.id, text: upper(text) + '.', depth });
  const open = (text: string, inside: Blockly.Block | null) => {
    out.push({ id: b.id, text: `${upper(text)}${t(' :')}`, depth });
    if (inside) run(inside, depth + 1, out);
    else out.push({ id: b.id, text: t('(rien à faire ici pour l’instant)'), depth: depth + 1 });
  };
  switch (b.type) {
    case 'arduino_delay': {
      const n = number(at('MS'));
      if (Number.isNaN(n)) break;
      return n >= 1000 ? one(fill(n === 1000 ? 'attendre %1 seconde' : 'attendre %1 secondes', String(n / 1000).replace('.', ','))) : one(fill('attendre %1 millisecondes', String(n)));
    }
    case 'variables_set': case 'texte_set': return one(fill('mettre %1 dans « %2 »', say(at('VALUE') ?? at('TEXT')), b.getField('VAR')!.getText()));
    case 'math_change': return one(number(at('DELTA')) < 0 ? fill('enlever %1 à « %2 »', String(-number(at('DELTA'))).replace('.', ','), b.getField('VAR')!.getText()) : fill('ajouter %1 à « %2 »', say(at('DELTA')), b.getField('VAR')!.getText()));
    case 'controls_repeat_ext': return open(fill('répéter %1 fois', say(at('TIMES'))), at('DO'));
    case 'controls_if': {
      for (let i = 0; b.getInput('IF' + i); i++) open(fill(i ? 'sinon, si %1' : 'si %1', say(at('IF' + i))), at('DO' + i));
      if (b.getInput('ELSE')) open(t('sinon'), at('ELSE'));
      return;
    }
  }
  const ps = parts(b);
  if (!ps.some((p) => p.slot)) return one(ps.map((p) => p.text).join(' '));
  for (const p of ps) p.slot ? open(p.text || t('puis'), p.inside ?? null) : out.push({ id: b.id, text: upper(p.text), depth });
}
function run(b: Blockly.Block | null, depth: number, out: Line[]) {
  for (; b; b = b.getNextBlock()) if (b.isEnabled()) step(b, depth, out);
}
/** One block in a few words, without what it holds. */
export function sentence(b: Blockly.Block): string {
  if (b.outputConnection) return say(b);
  const out: Line[] = [];
  step(b, 0, out);
  return (out[0]?.text ?? b.toString()).replace(/\s*[.:]$/, '');
}
export function readProgram(ws: Blockly.Workspace): Line[] {
  const out: Line[] = [];
  const tops = ws.getTopBlocks(true);
  for (const p of tops.filter((b) => b.type === 'arduino_programme')) {
    for (const [slot, title] of [['SETUP', 'Quand la carte s’allume'], ['LOOP', 'Ensuite, en boucle, sans jamais s’arrêter']]) {
      const first = p.getInputTargetBlock(slot);
      if (!first && slot === 'SETUP') continue;
      out.push({ id: p.id, text: t(title), depth: 0, head: true });
      if (first) run(first, 1, out);
      else out.push({ id: p.id, text: t('(rien à faire ici pour l’instant)'), depth: 1 });
    }
  }
  // the events and the functions
  for (const b of tops) {
    if (b.type === 'arduino_programme' || b.outputConnection || b.previousConnection || !b.isEnabled()) continue;
    const from = out.length;
    step(b, 0, out);
    if (out[from]) out[from].head = true;
  }
  return out;
}
export function readDialog(ws: Blockly.WorkspaceSvg, show: (id: string) => void, say_: (s: string) => void) {
  document.getElementById('read-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'read-dlg';
  const lines = readProgram(ws);
  const loose = ws.getTopBlocks(false).filter((b) => b.previousConnection || b.outputConnection).length;
  box.innerHTML = `<div class="rd-head"><b>${esc(t('Mon programme en phrases'))}</b><button data-a="copy">${esc(t('Copier'))}</button><button data-a="close" aria-label="${esc(t('Fermer'))}">✕</button></div>
    <div class="rd-list">${lines.map((l) => `<button data-id="${esc(l.id)}" class="${l.head ? 'h' : ''}" style="--d:${l.depth}">${esc(l.text)}</button>`).join('') || `<p class="hint">${esc(t('Le programme est vide.'))}</p>`}
    ${loose ? `<p class="hint">⚠ ${loose} ${esc(t('bloc(s) posés à côté du programme : la carte ne les lit pas.'))}</p>` : ''}</div>`;
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (el?.dataset.a === 'close') return box.remove();
    if (el?.dataset.a === 'copy') return void navigator.clipboard?.writeText(lines.map((l) => '  '.repeat(l.depth) + l.text).join('\n')).then(() => say_(t('Copié')), () => undefined);
    if (!el?.dataset.id) return;
    box.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
    el.classList.add('on');
    show(el.dataset.id);
  };
  return box;
}
