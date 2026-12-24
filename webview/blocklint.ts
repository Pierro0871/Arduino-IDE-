/* Clear block errors: what is wrong with a block, in one sentence, and a « Réparer » that does the usual fix. */
import * as Blockly from 'blockly/core';
import { state } from './state';

export interface BlockIssue { block: Blockly.BlockSvg; text: string; fixLabel?: string; fix?: () => void }

/** Inputs that may stay empty (the block works without them). */
const OPTIONAL: Record<string, string[]> = { serial_plot: ['V2', 'V3'], game_play: ['B2', 'POS'], procedures_defreturn: ['RETURN'] };
const HATS = new Set(['arduino_programme', 'procedures_defnoreturn', 'procedures_defreturn']);

/** A block to put in an empty slot: a number, a text or « vrai », from what the slot accepts. */
function filler(input: Blockly.Input): any {
  const check = input.connection?.getCheck();
  if (check?.includes('Boolean')) return { type: 'logic_boolean', fields: { BOOL: 'TRUE' } };
  if (/TEXT|LABEL|UNIT|TITLE|ITEMS|SUB|FILE/.test(input.name) || (check && check.includes('String') && !check.includes('Number'))) return { type: 'text', fields: { TEXT: '' } };
  return { type: 'math_number', fields: { NUM: 0 } };
}
const short = (b: Blockly.Block) => {
  const s = b.toString().replace(/\s+/g, ' ').trim();
  return s.length > 40 ? s.slice(0, 40) + '…' : s;
};

export function lintBlocks(ws: Blockly.WorkspaceSvg, probe: (b: Blockly.Block) => string, rewire?: (partId: string) => void): BlockIssue[] {
  const out: BlockIssue[] = [];
  const partIds = new Set(state.circuit.parts.map((p) => p.id));
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  for (const b of ws.getAllBlocks(false) as Blockly.BlockSvg[]) {
    if (b.isShadow() || b.isInFlyout) continue;
    // 1. left beside the programme: it never runs
    if (!b.getParent() && !HATS.has(b.type) && !b.type.startsWith('event_') && !b.type.startsWith('menu_on_') && b.type !== 'web_on_button' && (b.previousConnection || b.outputConnection)) {
      out.push({
        block: b,
        text: `« ${short(b)} » n’est pas dans le programme : il ne fait rien.`,
        ...(b.previousConnection && prog
          ? {
              fixLabel: 'L’accrocher dans « répéter indéfiniment »',
              fix: () => {
                const loop = prog.getInput('LOOP')!.connection!;
                let last = loop.targetBlock();
                while (last?.getNextBlock()) last = last.getNextBlock();
                (last ? last.nextConnection! : loop).connect(b.previousConnection!);
              },
            }
          : { fixLabel: 'Le supprimer', fix: () => b.dispose(true) }),
      });
      continue;
    }
    // 2. a component that is no longer in the circuit
    const part = b.getField('PART') ? String(b.getFieldValue('PART') ?? '') : null;
    if (part !== null && b.type !== 'comp_button' && (!part || (!partIds.has(part) && part !== 'uno'))) {
      out.push({ block: b, text: `« ${short(b)} » : ce composant n’est pas dans le montage. Ajoute-le (Montage › Ajouter) ou choisis-en un autre dans le bloc.` });
      continue;
    }
    if (part !== null && b.type === 'comp_button' && part && !partIds.has(part)) {
      out.push({ block: b, text: `Ce bouton n’est plus dans le montage : choisis-en un autre dans le bloc.` });
      continue;
    }
    // 3. an empty slot
    const empty = b.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.VALUE && i.connection && !i.connection.targetBlock() && !(OPTIONAL[b.type] ?? []).includes(i.name) && i.isVisible());
    if (empty.length && !b.type.startsWith('procedures_call')) {
      out.push({
        block: b,
        text: `Il manque ${empty.length > 1 ? empty.length + ' valeurs' : 'une valeur'} dans « ${short(b)} ».`,
        fixLabel: 'Mettre une valeur par défaut',
        fix: () => {
          for (const i of empty) {
            const nb = Blockly.serialization.blocks.append(filler(i), ws, { recordUndo: true }) as Blockly.BlockSvg;
            nb.setShadow(true);
            i.connection!.connect(nb.outputConnection!);
          }
        },
      });
      continue;
    }
    // 4. what the code generator already says (not wired, wrong screen…)
    let code = '';
    try {
      code = probe(b);
    } catch {
      code = '';
    }
    const m = /⚠\s*([^*\n\u0001-\u0003]+?)\s*(?:\*\/|\n|[\u0001-\u0003]|$)/.exec(code);
    if (m) {
      const text = m[1].replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase());
      const canWire = rewire && part && /branché/.test(text);
      out.push({ block: b, text, ...(canWire ? { fixLabel: 'Câbler automatiquement', fix: () => rewire!(part!) } : {}) });
    }
  }
  return out;
}
