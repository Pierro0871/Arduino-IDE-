/* « Mes blocs »: a function kept with all that it needs (the functions it calls, its settings, its parts), to be used in the other projects. */
import * as Blockly from 'blockly/core';
import { libEntries, saveEntries, type LibEntry } from './blocklib';

type Json = any;
export interface FnPack { name: string; ret?: true; params: string[]; color?: string; inputs: Json; defs: Json[]; parts: { id: string; type: string; set: Json }[] }
const DEFS = ['procedures_defnoreturn', 'procedures_defreturn'], CALLS = ['procedures_callnoreturn', 'procedures_callreturn'];
export const isDef = (b?: Blockly.Block | null) => !!b && DEFS.includes(b.type);
export const isCall = (b?: Blockly.Block | null) => !!b && CALLS.includes(b.type);

/** The colour of a function, written with it and with its calls. */
export function tintProcedures() {
  for (const type of [...DEFS, ...CALLS]) {
    const d: any = Blockly.Blocks[type];
    if (!d || d.tinted) continue;
    const { loadExtraState, saveExtraState } = d;
    d.tinted = true;
    d.loadExtraState = function (s: any) {
      loadExtraState.call(this, s);
      if (/^#[\da-f]{6}$/i.test(s?.color ?? '')) (this.tint = s.color), this.setColour(s.color);
    };
    d.saveExtraState = function (...a: any[]) {
      const s = saveExtraState.apply(this, a);
      return this.tint ? { ...(s ?? {}), color: this.tint } : s;
    };
  }
}
export const defOf = (ws: Blockly.Workspace, name: string) => ws.getAllBlocks(false).find((b) => isDef(b) && Blockly.Names.equals(b.getFieldValue('NAME'), name)) ?? null;
export function setTint(def: Blockly.Block, color: string) {
  (def as any).tint = color;
  def.setColour(color);
  syncTints(def.workspace);
}
export function syncTints(ws: Blockly.Workspace) {
  const by = new Map(ws.getAllBlocks(false).filter((b) => isDef(b) && (b as any).tint).map((b) => [b.getFieldValue('NAME').toLowerCase(), (b as any).tint as string]));
  if (!by.size) return;
  for (const b of ws.getAllBlocks(false)) {
    const c = isCall(b) && by.get(String((b as any).getProcedureCall()).toLowerCase());
    if (c && (b as any).tint !== c) ((b as any).tint = c), b.setColour(c);
  }
}
const each = (j: Json, f: (b: Json) => void) => {
  if (!j) return;
  f(j);
  for (const i of Object.values<Json>(j.inputs ?? {})) each(i.block, f), each(i.shadow, f);
  each(j.next?.block, f);
};
const save = (b: Blockly.Block) => Blockly.serialization.blocks.save(b, { addCoordinates: false, addNextBlocks: true, doFullSerialization: true, saveIds: false }) as Json;

export function packFn(ws: Blockly.Workspace, def: Blockly.Block, parts: { id: string; type: string; [k: string]: any }[]): FnPack {
  const defs: Json[] = [], seen = new Set<string>(), used = new Set<string>();
  const take = (d: Blockly.Block) => {
    const name = d.getFieldValue('NAME');
    if (seen.has(name)) return;
    seen.add(name);
    const j = save(d);
    defs.push(j);
    each(j, (b) => {
      for (const [k, v] of Object.entries<any>(b.fields ?? {})) if (/^PART/.test(k) && typeof v === 'string') used.add(v);
      if (CALLS.includes(b.type)) { const other = defOf(ws, b.extraState?.name ?? ''); if (other) take(other); }
    });
  };
  take(def);
  const name = def.getFieldValue('NAME'), call = ws.getAllBlocks(false).find((b) => isCall(b) && Blockly.Names.equals((b as any).getProcedureCall(), name));
  const params: string[] = (def as any).getVars(), inputs: Json = {};
  // the values of a call are the ones shown in the list; anything else than a number or a text belongs to this project
  const now = call ? save(call).inputs ?? {} : {};
  params.forEach((_, i) => {
    const v = now['ARG' + i]?.block ?? now['ARG' + i]?.shadow;
    inputs['ARG' + i] = { shadow: v && (v.type === 'math_number' || v.type === 'text') ? { type: v.type, fields: v.fields } : { type: 'math_number', fields: { NUM: 0 } } };
  });
  return {
    name, ...(def.type.endsWith('defreturn') ? { ret: true as const } : {}), params, color: (def as any).tint, inputs, defs,
    parts: parts.filter((p) => used.has(p.id)).map(({ id, type, x: _x, y: _y, ...set }) => ({ id, type, set })),
  };
}
/** Kept, in place of the one with the same name. */
export function keepFn(pack: FnPack): 'new' | 'same' {
  const list = libEntries(), old = list.find((e) => e.fn && e.fn.name.toLowerCase() === pack.name.toLowerCase());
  const entry: LibEntry = { id: old?.id ?? 'f' + Date.now().toString(36), name: pack.name, date: Date.now(), block: callOf(pack), fn: pack };
  saveEntries([entry, ...list.filter((e) => e !== old)]);
  return old ? 'same' : 'new';
}
export const callOf = (p: FnPack): Json => ({ type: p.ret ? CALLS[1] : CALLS[0], extraState: { name: p.name, params: p.params, ...(p.color ? { color: p.color } : {}) }, inputs: p.inputs });
export const keptFn = (name: string) => libEntries().find((e) => e.fn && e.fn.name.toLowerCase() === name.toLowerCase())?.fn;

/** Writes in the project the functions it does not have yet. partFor: the part of this project that does the same job. */
export function installFn(ws: Blockly.WorkspaceSvg, pack: FnPack, partFor: (p: FnPack['parts'][0], taken: Set<string>) => string) {
  const map = new Map<string, string>(), taken = new Set<string>();
  for (const p of pack.parts) {
    const id = partFor(p, taken);
    taken.add(id);
    map.set(p.id, id);
  }
  const box = ws.getBlocksBoundingBox();
  let y = box.top;
  for (const d of pack.defs) {
    if (defOf(ws, d.fields.NAME)) continue;
    const j = JSON.parse(JSON.stringify(d));
    each(j, (b) => { for (const [k, v] of Object.entries<any>(b.fields ?? {})) if (/^PART/.test(k) && map.has(v)) b.fields[k] = map.get(v); });
    const made = Blockly.serialization.blocks.append({ ...j, x: Math.max(box.right, 400) + 60, y }, ws, { recordUndo: true }) as Blockly.BlockSvg;
    y += made.getHeightWidth().height + 40;
  }
  return map.size;
}
