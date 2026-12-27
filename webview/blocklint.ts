import { onEsp } from './boards';
/* Clear block errors: what is wrong with a block, in one sentence, and a « Réparer » that does the usual fix. */
import * as Blockly from 'blockly/core';
import { state } from './state';
import type { PartType } from './circuit';
import { wanted } from './libblocks';

export interface BlockIssue { block: Blockly.BlockSvg; text: string; fixLabel?: string; fix?: () => void }

/** Inputs that may stay empty (the block works without them). */
const OPTIONAL: Record<string, string[]> = { serial_plot: ['V2', 'V3'], game_play: ['B2', 'POS'], comp_scr_menu: ['BACK'], comp_scr_ask: ['DOWN'], comp_scr_read: ['UP'], comp_scr_qr: ['TITLE'], procedures_defreturn: ['RETURN'] };
const HATS = new Set(['ecran_symbole', 'arduino_programme', 'procedures_defnoreturn', 'procedures_defreturn']);

/** A block to put in an empty slot: a number, a text or « vrai », from what the slot accepts. */
function filler(input: Blockly.Input): any {
  const check = input.connection?.getCheck();
  if (check?.includes('Boolean')) return { type: 'logic_boolean', fields: { BOOL: 'TRUE' } };
  if (/TEXT|LABEL|UNIT|TITLE|ITEMS|SUB|FILE/.test(input.name) || (check && check.includes('String') && !check.includes('Number'))) return { type: 'text', fields: { TEXT: '' } };
  return { type: 'math_number', fields: { NUM: 0 } };
}
export const short = (b: Blockly.Block) => {
  const s = b.toString().replace(/\s+/g, ' ').trim();
  return s.length > 40 ? s.slice(0, 40) + '…' : s;
};

export function lintBlocks(ws: Blockly.WorkspaceSvg, probe: (b: Blockly.Block) => string, rewire?: (partId: string) => void, add?: (type: PartType) => string): BlockIssue[] {
  const out: BlockIssue[] = [];
  const partIds = new Set(state.circuit.parts.map((p) => p.id));
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  for (const b of ws.getAllBlocks(false) as Blockly.BlockSvg[]) {
    if (b.isShadow() || b.isInFlyout) continue;
    // 1. left beside the programme: it never runs
    if (!b.getParent() && !HATS.has(b.type) && !b.type.startsWith('event_') && !b.type.startsWith('menu_on_') && !b.type.startsWith('web_on_') && (b.previousConnection || b.outputConnection)) {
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
    if (part !== null && b.type !== 'comp_button' && !(onEsp() && !part && b.type.startsWith('comp_bt_') && ws.getBlocksByType('bt_start', false).length) && (!part || (!partIds.has(part) && part !== 'uno'))) {
      out.push({ block: b, text: `« ${short(b)} » : ce composant n’est pas dans le montage. Ajoute-le (Montage › Ajouter) ou choisis-en un autre dans le bloc.`, ...addMissing(b, add) });
      continue;
    }
    if (part !== null && b.type === 'comp_button' && part && !partIds.has(part)) {
      out.push({ block: b, text: `Ce bouton n’est plus dans le montage : choisis-en un autre dans le bloc.`, ...addMissing(b, add) });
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
    // an object of a library that waits for another one
    const other = b.type.startsWith('lib_') ? ((b as any).api?.ps ?? []).find((_: unknown, k: number) => wanted(b, k) === null) : undefined;
    if (other) out.push({ block: b, text: `« ${short(b)} » attend un objet ${String(other.t).replace(/^const |\s*[*&]$/g, '')} : crée-le avec un bloc « créer ». Il se branchera tout seul.` });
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
  const w = blockingWait(prog, ws);
  if (w) out.push(w);
  return out;
}

/** Its component is missing: another one of the same kind, else a new one with its wires. */
function addMissing(b: Blockly.Block, add?: (type: PartType) => string): Pick<BlockIssue, 'fix' | 'fixLabel'> {
  const field = b.getField('PART') as Blockly.FieldDropdown | null;
  const types = ((field as any)?.menuGenerator_?.types ?? (b.type === 'comp_button' ? ['button'] : [])) as PartType[];
  if (!field || !types.length) return {};
  const same = state.circuit.parts.find((p) => types.includes(p.type));
  if (!same && !add) return {};
  return {
    fixLabel: same ? `Utiliser « ${state.label(same)} »` : 'Ajouter le composant et ses fils',
    fix: () => {
      const id = state.circuit.parts.find((p) => types.includes(p.type))?.id ?? add!(types[0]);
      field.getOptions(false); // the list with the new part
      b.setFieldValue(id, 'PART');
    },
  };
}

/** What answers at once: it must be looked at all the time. */
const QUICK = new Set(['arduino_button', 'arduino_button_var', 'arduino_digital_read', 'comp_button', 'comp_enc_btn', 'comp_enc_left', 'comp_enc_right', 'comp_ir_key', 'comp_joy_press', 'comp_key_is', 'comp_mpu_shake', 'comp_pir', 'comp_pot_turn', 'comp_rfid_is', 'comp_rfid_read', 'comp_touch_pressed', 'comp_touch_zone', 'comp_bt_is', 'serial_received']);
/** Things that must happen once per press, not at every turn. */
const ONCE = new Set(['math_change', 'texte_append', 'arduino_serial_print', 'serial_plot', 'liste_set', 'comp_enc_reset']);
const contents = (b: Blockly.Block) => {
  const next = b.getNextBlock();
  return [b, ...b.getChildren(false).filter((c) => c !== next).flatMap((c) => c.getDescendants(false))]; // never walks the rest of the program
};
/** « répéter indéfiniment » that waits a long time while a button must be looked at: the press is missed. */
export function blockingWait(prog: Blockly.Block | undefined, ws: Blockly.WorkspaceSvg): BlockIssue | null {
  const first = prog?.getInputTargetBlock('LOOP');
  if (!first) return null;
  const chain: Blockly.Block[] = [];
  for (let b: Blockly.Block | null = first; b; b = b.getNextBlock()) chain.push(b);
  const wait = (b: Blockly.Block) => {
    if (b.type !== 'arduino_delay' || !b.isEnabled()) return 0;
    const v = b.getInputTargetBlock('MS');
    return v?.type === 'math_number' ? Number(v.getFieldValue('NUM')) : 0;
  };
  const total = chain.reduce((a, b) => a + wait(b), 0);
  // « si … appuyé » without any wait inside, looked at only once per turn
  const quick = chain.filter((b) => b.type === 'controls_if' && b.isEnabled() && contents(b).some((x) => QUICK.has(x.type)) && !contents(b).some((x) => x.type === 'arduino_delay'));
  if (total < 250 || !quick.length) return null;
  const longest = chain.reduce((m, b) => (wait(b) > wait(m) ? b : m), chain.find((b) => wait(b) > 0)!);
  /** « si bouton appuyé: compter » → « quand le bouton est appuyé » (once per press); the others stay in the loop. */
  const asEvent = (b: Blockly.Block): string | null | false => {
    if (!contents(b).some((x) => ONCE.has(x.type))) return false;
    const c = b.getInputTargetBlock('IF0');
    const simple = !b.getInput('IF1') && !b.getInput('ELSE');
    if (!simple || !c) return null;
    if (c.type === 'comp_button') return c.getFieldValue('PART');
    if (c.type === 'arduino_button') return state.sim?.buttons.find((x) => String(x.pin) === String(c.getFieldValue('PIN')))?.id ?? null;
    return null;
  };
  const plans = quick.map((b) => [b, asEvent(b)] as const);
  const ok = plans.every(([, p]) => p !== null);
  return {
    block: longest as Blockly.BlockSvg,
    text: `Le programme attend ${(total / 1000).toLocaleString('fr-FR')} s à chaque tour : pendant ce temps, « ${short(quick[0].getInputTargetBlock('IF0') ?? quick[0])} » n’est pas regardé et un appui court est raté.`,
    ...(ok
      ? {
          fixLabel: 'Attendre sans bloquer',
          fix: () => {
            const loop = prog!.getInput('LOOP')!.connection!;
            const seq = ws.newBlock('arduino_sequence');
            seq.initSvg();
            seq.render();
            const inside = seq.getInput('DO')!.connection!;
            const quickSet = new Set(quick);
            for (const b of chain) b.unplug(true); // each block alone
            let end: Blockly.Connection = inside;
            for (const b of chain) if (!quickSet.has(b)) end.connect(b.previousConnection!), (end = b.nextConnection!);
            loop.connect(seq.previousConnection!);
            end = seq.nextConnection!;
            let y = 0;
            const box = ws.getBlocksBoundingBox();
            for (const [b, part] of plans) {
              if (part === false) {
                end.connect(b.previousConnection!);
                end = b.nextConnection!;
                continue;
              }
              const hat = Blockly.serialization.blocks.append({ type: 'event_button', fields: { PART: part }, x: box.right + 60, y: box.top + y } as any, ws, { recordUndo: true }) as Blockly.BlockSvg;
              const body = b.getInputTargetBlock('DO0');
              if (body) {
                body.previousConnection!.disconnect();
                hat.getInput('DO')!.connection!.connect(body.previousConnection!);
              }
              b.dispose(false);
              y += hat.getHeightWidth().height + 30;
            }
          },
        }
      : {}),
  };
}
