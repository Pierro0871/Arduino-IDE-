/* The C++ beside the blocks: a number, a text or a state changed there changes the block that wrote it.
 * How the block is found: each setting that could have written the word is tried, and kept if the line becomes the wanted one. */
import * as Blockly from 'blockly/core';
import { blockAt, STATES } from './codewords';

export interface LinkHost {
  ws: Blockly.WorkspaceSvg;
  generate(): string;
  lines(): Map<string, [number, number]>;
  say(text: string, kind: 'ok' | 'err' | 'busy'): void;
  t(s: string): string;
  /** A program typed by hand: the words cannot be changed here. */
  locked(): boolean;
}
const same = (a: string, b: string) => {
  const n = (s: string) => s.replace(/\b(\d+\.\d*?)0+\b/g, '$1').replace(/\s+/g, ' ');
  return n(a) === n(b);
};
/** The block and the values put in it, without the blocks that follow or are inside. */
function near(b: Blockly.Block): Blockly.Block[] {
  const out = [b];
  for (const i of b.inputList) if (i.connection && i.connection.type === Blockly.ConnectionType.INPUT_VALUE) { const c = i.connection.targetBlock(); if (c) out.push(...near(c)); }
  return out;
}
/** Which setting gives this line? Gives back what to put in it. */
export function findSetting(h: Pick<LinkHost, 'generate' | 'lines'>, b: Blockly.Block, l: number, line: string, col: number, old: string, now: string): { f: Blockly.Field; v: any } | null {
  const want = line.slice(0, col) + now + line.slice(col + old.length), bare = (s: string) => (s[0] === '"' ? s.slice(1, -1).replace(/\\(["\\])/g, '$1').replace(/\\n/g, '\n') : s);
  const a = bare(old), z = bare(now), tries: { f: Blockly.Field; v: any; first: boolean }[] = [];
  for (const x of near(b)) for (const i of x.inputList) for (const f of i.fieldRow) {
    const v = f.getValue();
    if (!f.name || v === null || v === undefined || f instanceof Blockly.FieldVariable || f instanceof Blockly.FieldLabel) continue;
    if (f instanceof Blockly.FieldDropdown) {
      const all = f.getOptions(false).map((o) => o[1]);
      for (const o of all.length <= 60 ? all : all.filter((o) => String(o) === z)) if (o !== v) tries.push({ f, v: o, first: String(v) === a && String(o) === z });
    } else {
      const s = String(v);
      if (s === a) tries.push({ f, v: z, first: true });
      else if (f instanceof Blockly.FieldNumber) { if (!Number.isNaN(Number(z)) && !Number.isNaN(Number(a))) tries.push({ f, v: Number(s) + Number(z) - Number(a), first: false }); }
      // a line of C++, a list of values: the word inside the text
      else for (let k = s.indexOf(a), n = 0; k >= 0 && a && n < 12; k = s.indexOf(a, k + 1), n++) tries.push({ f, v: s.slice(0, k) + z + s.slice(k + a.length), first: false });
      if (old !== a) for (let k = s.indexOf(old); k >= 0; k = -1) tries.push({ f, v: s.slice(0, k) + now + s.slice(k + old.length), first: false });
    }
  }
  // another setting can add lines above (pinMode of a new pin): the line is counted from the start of its block
  const from = l - (h.lines().get(b.id)?.[0] ?? 0);
  tries.sort((p, q) => Number(q.first) - Number(p.first));
  const end = Date.now() + 2500;
  Blockly.Events.disable();
  try {
    for (const t of tries) {
      if (Date.now() > end) return null;
      const was = t.f.getValue();
      t.f.setValue(t.v);
      const ok = String(t.f.getValue()) !== String(was) && same(h.generate().split('\n')[(h.lines().get(b.id)?.[0] ?? -9999) + from] ?? '', want);
      t.f.setValue(was);
      if (ok) return t;
    }
  } finally {
    Blockly.Events.enable();
  }
  return null;
}

export function initCodeLink(pre: HTMLElement, h: LinkHost) {
  const change = (l: number, col: number, old: string, now: string) => {
    const code = h.generate(), line = code.split('\n')[l] ?? '', id = blockAt(h.lines(), l), b = id && h.ws.getBlockById(id);
    if (!b || line.substr(col, old.length) !== old) return h.say(h.t('Cette ligne est écrite par l’application : elle se règle toute seule.'), 'busy');
    const hit = findSetting(h, b, l, line, col, old, now);
    if (!hit) {
      h.ws.centerOnBlock(b.id);
      return h.say(h.t('Cette valeur ne se change pas ici : regarde le bloc allumé.'), 'busy');
    }
    Blockly.Events.setGroup(true);
    hit.f.setValue(hit.v);
    Blockly.Events.setGroup(false);
    h.say(`${old} → ${now} : ${h.t('le bloc a changé')}`, 'ok');
  };
  pre.addEventListener('click', (e) => {
    const w = (e.target as HTMLElement).closest<HTMLElement>('i.cw'), span = w?.closest<HTMLElement>('span[data-l]');
    if (!w || !span || w.querySelector('input') || h.locked()) return;
    const l = Number(span.dataset.l), col = Number(w.dataset.c), old = w.textContent!;
    if (!blockAt(h.lines(), l)) return;
    if (old in STATES) return void setTimeout(() => change(l, col, old, STATES[old]));
    const text = old[0] === '"', i = document.createElement('input');
    i.value = text ? old.slice(1, -1) : old;
    i.setAttribute('aria-label', h.t('Nouvelle valeur'));
    i.style.width = Math.max(3, i.value.length + 2) + 'ch';
    i.oninput = () => (i.style.width = Math.max(3, i.value.length + 2) + 'ch');
    w.replaceChildren(i);
    i.focus();
    i.select();
    let over = false;
    const end = (ok: boolean) => {
      if (over) return;
      over = true;
      const v = text ? '"' + i.value.replace(/(^|[^\\])"/g, '$1\\"') + '"' : i.value.trim().replace(',', '.');
      if (i.isConnected) w.textContent = old;
      if (!ok || v === old) return;
      if (!text && !/^-?\d+(\.\d+)?$/.test(v)) return h.say(h.t('Il faut un nombre.'), 'err');
      change(l, col, old, v);
    };
    i.onkeydown = (k) => { k.stopPropagation(); if (k.key === 'Enter') end(true); if (k.key === 'Escape') end(false); };
    i.onblur = () => end(true);
    i.onclick = (k) => k.stopPropagation();
  });
}
