/* « Versions du projet »: what changed between two versions (blocks, components, wires, drawings), in words. */
import * as Blockly from 'blockly/core';
import type { Circuit, CPart } from './circuit';
import type { Project } from './examples';

export interface Change { what: 'blocs' | 'composants' | 'fils' | 'dessins'; kind: '+' | '-' | '~' | '↕'; text: string; before?: string }

/** The words of a block, without the blocks nested in it (they have their own line). */
function words(b: Blockly.Block): string {
  const out: string[] = [];
  for (const i of b.inputList) {
    for (const f of i.fieldRow) out.push(f.getText());
    const v = i.type === Blockly.inputs.inputTypes.VALUE ? i.connection?.targetBlock() : null;
    if (v) out.push(v.outputConnection && v.inputList.some((x) => x.connection) ? `(${words(v)})` : words(v));
  }
  return out.join(' ').replace(/\s+/g, ' ').trim();
}
interface Line { id: string; text: string; depth: number }
function lines(json: any): Line[] {
  const w = new Blockly.Workspace();
  const out: Line[] = [];
  Blockly.Events.disable(); // nobody must hear about this workspace
  try {
    Blockly.serialization.workspaces.load(json, w);
    const go = (b: Blockly.Block | null, depth: number) => {
      for (; b; b = b.getNextBlock()) {
        out.push({ id: b.id, text: words(b), depth });
        for (const i of b.inputList) if (i.type === Blockly.inputs.inputTypes.STATEMENT) go(i.connection!.targetBlock(), depth + 1);
      }
    };
    for (const b of w.getTopBlocks(true)) go(b, 0);
  } catch {
    /* a block of an older version that no longer exists: what was read is compared */
  } finally {
    w.dispose();
    Blockly.Events.enable();
  }
  return out;
}
/** The longest list of things that stayed in the same order. */
function kept(a: string[], b: string[]): Set<string> {
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = new Set<string>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) out.add(a[i]), i++, j++;
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return out;
}

type Names = { part: (c: Circuit, p: CPart) => string; pin: (c: Circuit, ref: string) => string };
/** From « old » to « now ». */
export function changes(old: Project, now: Project, names: Names, withCircuit: <T>(c: Circuit, f: () => T) => T): Change[] {
  const out: Change[] = [];
  const cOld = old.circuit as Circuit, cNow = now.circuit as Circuit;
  // blocks
  const A = withCircuit(cOld, () => lines(old.workspace)), B = withCircuit(cNow, () => lines(now.workspace));
  const a = new Map(A.map((l) => [l.id, l])), b = new Map(B.map((l) => [l.id, l]));
  const same = kept(A.filter((l) => b.has(l.id)).map((l) => l.id), B.filter((l) => a.has(l.id)).map((l) => l.id));
  for (const l of A) if (!b.has(l.id)) out.push({ what: 'blocs', kind: '-', text: l.text });
  for (const l of B) {
    const o = a.get(l.id);
    if (!o) out.push({ what: 'blocs', kind: '+', text: l.text });
    else if (o.text !== l.text) out.push({ what: 'blocs', kind: '~', text: l.text, before: o.text });
    else if (!same.has(l.id) || o.depth !== l.depth) out.push({ what: 'blocs', kind: '↕', text: l.text });
  }
  // components: the place on the stage does not count
  const list = (c: Circuit) => (Array.isArray(c?.parts) ? c.parts : []);
  const strip = ({ x: _x, y: _y, rot: _r, want: _w, sensor: _s, sensor2: _t, ...rest }: CPart) => JSON.stringify(rest, Object.keys(rest).sort());
  const deep = (p: CPart) => strip(p) + JSON.stringify([p.cal, p.curves, p.custom]);
  for (const p of list(cOld)) if (!list(cNow).some((x) => x.id === p.id)) out.push({ what: 'composants', kind: '-', text: names.part(cOld, p) });
  for (const p of list(cNow)) {
    const o = list(cOld).find((x) => x.id === p.id);
    if (!o) out.push({ what: 'composants', kind: '+', text: names.part(cNow, p) });
    else if (deep(o) !== deep(p)) {
      const n = names.part(cNow, p), was = names.part(cOld, o);
      out.push({ what: 'composants', kind: '~', text: n === was ? `${n} (réglages)` : n, ...(n === was ? {} : { before: was }) });
    }
  }
  // wires: the same two ends = the same wire, whatever its colour or its path
  const key = (w: { a: string; b: string }) => [w.a, w.b].sort().join('|');
  const wires = (c: Circuit) => (Array.isArray(c?.wires) ? c.wires : []);
  const wOld = new Set(wires(cOld).map(key)), wNow = new Set(wires(cNow).map(key));
  const say = (c: Circuit, w: { a: string; b: string }) => `${names.pin(c, w.a)} ↔ ${names.pin(c, w.b)}`;
  for (const w of wires(cOld)) if (!wNow.has(key(w))) out.push({ what: 'fils', kind: '-', text: say(cOld, w) });
  for (const w of wires(cNow)) if (!wOld.has(key(w))) out.push({ what: 'fils', kind: '+', text: say(cNow, w) });
  // drawings, sprites, fonts, pages, menus
  for (const [k, label] of [['drawings', 'Dessin'], ['sprites', 'Sprite'], ['fonts', 'Police'], ['pages', 'Page'], ['menus', 'Menu'], ['lcdAnims', 'Animation LCD']] as const) {
    const x = ((old as any)[k] ?? []) as any[], y = ((now as any)[k] ?? []) as any[];
    const name = (d: any) => `${label} « ${d.name ?? d.title ?? d.id} »`;
    for (const d of x) if (!y.some((e) => e.id === d.id)) out.push({ what: 'dessins', kind: '-', text: name(d) });
    for (const d of y) {
      const o = x.find((e) => e.id === d.id);
      if (!o) out.push({ what: 'dessins', kind: '+', text: name(d) });
      else if (JSON.stringify(o) !== JSON.stringify(d)) out.push({ what: 'dessins', kind: '~', text: name(d) });
    }
  }
  return out;
}
