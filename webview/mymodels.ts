/* The user's own screen models: the blocks of a screen, with the parts, variables and drawings they need. They fit in any project and on any screen. */
import * as Blockly from 'blockly/core';
import { paintView, screenKind, screenViews } from './livescreen';
import type { ModelHost, ScreenModel } from './screenmodels';
import { type Target, swapScreen, targetOf } from './screenswap';
import type { CPart } from './circuit';
import { state } from './state';

type Json = any;
const KEY = 'blocs-modeles-ecran';
/** Lists of the project that the blocks name by id. */
const LISTS = ['drawings', 'lcdAnims', 'menus', 'pages', 'sprites', 'fonts'] as const;
export interface MyModel { id: string; name: string; date: number; on: string; part: string; pic: string; project: Json }

const PAGES = 'blocs-pages-ecran';
export const myPages = () => myModels(PAGES);
export const forgetPage = (id: string) => store(myPages().filter((m) => m.id !== id), PAGES);
/** One page alone: its blocks become the whole program, then only what it needs is kept. */
export function keepPage(project: Json, part: CPart, name: string, page: Json[], pic: string): boolean {
  const p = structuredClone(project), tops: Json[] = p.workspace.blocks?.blocks ?? [], paper = page.find((b) => b.paper)?.paper;
  const list = structuredClone(page.filter((b) => b.type)), named = new Set(list.flatMap((b) => [...idsIn(b)]));
  const hats = tops.filter((b) => /^procedures_def/.test(b.type) || (b.type === 'ecran_symbole' && named.has(b.id)));
  p.workspace.blocks.blocks = [{ type: 'arduino_programme', x: 20, y: 20, inputs: { LOOP: { block: link(list) } } }, ...hats];
  const small = onlyScreen(p, part.id);
  if (paper) small.paper = paper;
  return store([{ id: 'p' + Date.now().toString(36), name, date: Date.now(), on: targetOf(part), part: part.id, pic, project: small }, ...myPages().filter((x) => x.name !== name)], PAGES);
}
export function myModels(key = KEY): MyModel[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function store(list: MyModel[], key = KEY): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}
export const forgetModel = (id: string) => store(myModels().filter((m) => m.id !== id));

/** Every block of a tree, the ones below it included. */
function* tree(b: Json): Generator<Json> {
  for (; b; b = b.next?.block) {
    yield b;
    for (const i of Object.values<Json>(b.inputs ?? {})) for (const x of [i?.block, i?.shadow]) if (x) yield* tree(x);
  }
}
const chainOf = (b: Json): Json[] => { const out: Json[] = []; for (; b; b = b.next?.block) out.push(b); return out; };
const alone = (b: Json) => ({ ...b, next: undefined });
const link = (list: Json[]): Json => list.reduceRight((next, b) => ({ ...b, next: next ? { block: next } : undefined }), undefined);
/** The values of the fields of a tree, replaced in place. */
function mapFields(b: Json, f: (v: any, name: string, b: Json) => any) {
  for (const x of tree(b)) for (const k of Object.keys(x.fields ?? {})) x.fields[k] = f(x.fields[k], k, x);
}
const idsIn = (b: Json) => {
  const out = new Set<string>();
  mapFields(structuredClone(b), (v) => (out.add(typeof v === 'object' && v ? v.id : String(v)), v));
  return out;
};
const SETS = /^(variables_set|math_change|texte_set|texte_append|liste_\w+|event_\w+)$/;

/** Keeps in the project only what the screen needs: its blocks, what computes its values, the parts and the drawings they use. */
export function onlyScreen(project: Json, id: string): Json {
  const p = structuredClone(project), tops: Json[] = p.workspace.blocks?.blocks ?? [];
  const prog = tops.find((b) => b.type === 'arduino_programme');
  const vars = new Set<string>(), procs = new Set<string>(), kept = new Set<Json | string>();
  const names = new Set<string>((p.workspace.variables ?? []).map((v: Json) => v.id));
  const steps: Json[] = [...['SETUP', 'LOOP'].flatMap((n) => chainOf(prog?.inputs?.[n]?.block)), ...tops.filter((b) => b !== prog)];
  const calls = (b: Json) => [...tree(b)].filter((x) => /^procedures_call/.test(x.type)).map((x) => x.extraState?.name);
  const wanted = (b: Json) => {
    const all = [...tree(alone(b))];
    if (all.some((x) => x.fields?.PART === id || x.fields?.SEG === id)) return true;
    if (/^procedures_def/.test(b.type)) return procs.has(b.fields?.NAME);
    return all.some((x) => SETS.test(x.type) && vars.has(x.fields?.VAR?.id ?? x.fields?.LIST?.id)) || calls(alone(b)).some((n) => procs.has(n) && kept.has('def:' + n));
  };
  const keep = (b: Json) => {
    kept.add(b);
    if (/^procedures_def/.test(b.type)) kept.add('def:' + b.fields?.NAME);
    for (const v of idsIn(alone(b))) if (names.has(v)) vars.add(v);
    for (const n of calls(alone(b))) procs.add(n);
  };
  for (let more = true; more; ) {
    more = false;
    for (const b of steps) if (!kept.has(b) && wanted(b)) keep(b), (more = true);
  }
  const net = steps.some((b) => kept.has(b) && [...tree(alone(b))].some((x) => /^(net_|web_|wifi_)/.test(x.type)));
  if (prog) for (const n of ['SETUP', 'LOOP']) {
    const list = chainOf(prog.inputs?.[n]?.block), some = list.some((b) => kept.has(b));
    const first = link(list.filter((b) => kept.has(b) || (some && b.type === 'arduino_delay') || (net && /^wifi_(connect|portal|create)$/.test(b.type))));
    prog.inputs = { ...prog.inputs, [n]: first ? { block: first } : undefined };
  }
  p.workspace.blocks.blocks = tops.filter((b) => b === prog || kept.has(b));
  const used = new Set<string>();
  for (const b of p.workspace.blocks.blocks) for (const v of idsIn(b)) used.add(v);
  p.workspace.variables = (p.workspace.variables ?? []).filter((v: Json) => used.has(v.id));
  p.circuit = { parts: p.circuit.parts.filter((x: CPart) => x.id === id || used.has(x.id)), wires: [] };
  const text = JSON.stringify(p.menus?.filter((m: Json) => used.has(m.id)) ?? []) + JSON.stringify(p.pages?.filter((m: Json) => used.has(m.id)) ?? []) + [...used].map((u) => `"${u}"`).join();
  for (const k of LISTS) p[k] = (p[k] ?? []).filter((x: Json) => text.includes(`"${x.id}"`));
  for (const k of ['scenarios', 'breakpoints', 'wiredRef', 'machine', 'dashboard', 'web']) delete p[k];
  return p;
}

export function keepModel(project: Json, part: CPart, name: string, ws: Blockly.Workspace, t: (s: string) => string): 'ok' | 'empty' | 'full' {
  const small = onlyScreen(project, part.id);
  const has = small.workspace.blocks.blocks.some((b: Json) => [...tree(b)].some((x) => x.fields?.PART === part.id || x.fields?.SEG === part.id));
  if (!has) return 'empty';
  let pic = '';
  if (screenKind(part)) {
    const v = screenViews(ws, part, t).sort((a, b) => b.items.length - a.items.length)[0];
    if (v) {
      const cv = document.createElement('canvas');
      paintView(cv, part, v, screenKind(part) === 'tft' ? 1 : 2);
      pic = cv.toDataURL('image/png');
    }
  }
  const m: MyModel = { id: 'm' + Date.now().toString(36), name, date: Date.now(), on: targetOf(part), part: part.id, pic, project: small };
  return store([m, ...myModels().filter((x) => x.name !== name)]) ? 'ok' : 'full';
}

/** The model as the wizard expects it, turned for the chosen screen. */
export function asScreenModel(m: MyModel, adopt: (p: CPart, taken: Set<string>) => string, notes: (n: number) => void): ScreenModel {
  return {
    id: m.id, title: m.name, info: '', uses: '', lines: () => [], seg: '',
    make: (h: ModelHost) => {
      let project = structuredClone(m.project);
      const to = targetOf(h.part);
      if (screenKind(h.part) && to !== m.on) {
        const kind = screenKind(h.part)!;
        const r = swapScreen(project, m.part, { id: to, label: to, icon: '', type: kind, set: { ...(kind === 'lcd' && h.part.rows === 4 ? { rows: 4 } : {}), ...(kind === 'oled' && h.part.oledRows === 32 ? { oledRows: 32 } : {}), ...(h.part.oledChip === 'st7567' ? { oledChip: 'st7567', i2cAddr: h.part.i2cAddr } : {}), ...(h.part.tftChip ? { tftChip: h.part.tftChip } : {}) } } as Target);
        project = r.project;
        notes(r.notes.filter((n) => n.kind === 'off').length);
      }
      const ids = new Map<string, string>([[m.part, h.part.id]]), again = new Map<string, string>();
      for (const b of project.workspace.blocks.blocks as Json[]) if (b.type === 'ecran_symbole' && b.id) again.set(b.id, Blockly.utils.idGenerator.genUid()); // the blocks « symbole » name it by its id
      const taken = new Set([h.part.id]);
      for (const p of project.circuit.parts as CPart[]) if (p.id !== m.part) { const id = adopt(p, taken); taken.add(id); ids.set(p.id, id); }
      for (const v of project.workspace.variables ?? []) {
        const old = h.ws.getAllVariables().find((x) => x.name === v.name && x.type === (v.type ?? ''));
        ids.set(v.id, (old ?? h.ws.createVariable(h.ws.getAllVariables().some((x) => x.name === v.name) ? v.name + ' 2' : v.name, v.type ?? '')).getId());
      }
      // drawings, menus…: the same one is not added twice; another one with the same id gets a new id
      const text = () => JSON.stringify(LISTS.map((k) => project[k]));
      for (const k of LISTS) for (const x of project[k] ?? []) {
        const same = (state[k] as Json[]).find((y) => y.id === x.id);
        if (same && JSON.stringify(same) !== JSON.stringify(x)) ids.set(x.id, x.id + Math.random().toString(36).slice(2, 6));
      }
      let lists = text();
      for (const [a, b] of ids) if (a !== b) lists = lists.split(`"${a}"`).join(`"${b}"`);
      (JSON.parse(lists) as (Json[] | null)[]).forEach((l, i) => l?.forEach((x) => { const at = state[LISTS[i]] as Json[]; if (!at.some((y) => y.id === x.id)) at.push(x); }));
      // the characters drawn by the user (8 places on the screen)
      const blocks: Json[] = project.workspace.blocks.blocks, glyphs = new Map<string, string>();
      const drawn = (g?: number[]) => !!g?.some(Boolean);
      for (const b of blocks) for (const x of tree(b)) if (x.type === 'comp_lcd_icon' && Number(x.fields?.ICON) < 8 && drawn(project.lcdGlyphs?.[Number(x.fields.ICON)])) {
        const n = String(x.fields.ICON), g: number[] = project.lcdGlyphs[Number(n)];
        if (glyphs.has(n)) continue;
        const same = state.lcdGlyphs.findIndex((y) => String(y) === String(g));
        const free = same >= 0 ? same : !drawn(state.lcdGlyphs[Number(n)]) ? Number(n) : state.lcdGlyphs.findIndex((y) => !drawn(y));
        if (free < 0) continue;
        state.lcdGlyphs[free] = [...g];
        glyphs.set(n, String(free));
      }
      // a function of the project with the same name stays as it is
      const mine = new Set(h.ws.getTopBlocks(false).filter((b) => /^procedures_def/.test(b.type)).map((b) => b.getFieldValue('NAME')));
      const fn = new Map<string, string>();
      for (const b of blocks) if (/^procedures_def/.test(b.type) && mine.has(b.fields.NAME)) fn.set(b.fields.NAME, b.fields.NAME + ' 2');
      for (const b of blocks) {
        for (const x of tree(b)) {
          if (again.has(x.id)) x.id = again.get(x.id);
          else delete x.id;
          if (x.data) for (const [a, c] of ids) if (x.data.endsWith(':' + a)) { x.data = x.data.slice(0, -a.length) + c; break; }
          if (x.extraState?.name && fn.has(x.extraState.name)) x.extraState.name = fn.get(x.extraState.name);
          for (const q of x.extraState?.params ?? []) if (ids.has(q.id)) q.id = ids.get(q.id);
        }
        mapFields(b, (v, k, x) => {
          if (typeof v === 'object' && v) return ids.has(v.id) ? { id: ids.get(v.id) } : v;
          if (k === 'NAME' && /^procedures_def/.test(x.type)) return fn.get(v) ?? v;
          if (k === 'ICON' && x.type === 'comp_lcd_icon') return glyphs.get(String(v)) ?? v;
          if (k === 'SYMBOL' && again.has(v)) return again.get(v);
          const words = x.type === 'text' || /^(TITLE|NAME|NOM|TEXT|LABEL)$/.test(k); // written by the user: never an id
          return words || h.ws.getVariableMap().getVariableById(ids.get(v) ?? '') ? v : (ids.get(v) ?? v);
        });
      }
      const prog = blocks.find((b) => b.type === 'arduino_programme');
      const part = (n: string) => (prog?.inputs?.[n]?.block ? [prog.inputs[n].block] : []);
      return { setup: part('SETUP'), loop: part('LOOP'), hats: blocks.filter((b) => b !== prog).map(({ x, y, ...b }) => b) };
    },
  };
}
