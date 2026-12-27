/* « Transformer en fonction »: a run of blocks becomes a function, and a call takes its place (everywhere the same run is found). */
import * as Blockly from 'blockly/core';
import { t } from './i18n';

export const BLOCK_TINTS: [string, string][] = [['#3f7fd6', 'bleu'], ['#2a9d74', 'vert'], ['#c98a1b', 'jaune'], ['#d4603a', 'orange'], ['#c9446a', 'rose'], ['#8659c9', 'violet'], ['#2b93a8', 'turquoise'], ['#66717f', 'gris']];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Json = any;
export interface Const { path: string; json: Json; text: string; parent: string }

/** This block and those below it, in the same slot. */
export function chain(b: Blockly.Block): Blockly.Block[] {
  const out = [b];
  for (let n = b.getNextBlock(); n; n = n.getNextBlock()) out.push(n);
  return out;
}
export const save = (b: Blockly.Block): Json => Blockly.serialization.blocks.save(b, { addCoordinates: false, addNextBlocks: false, addInputBlocks: true, doFullSerialization: false });

/** Goes through the value blocks written in the JSON: f gets the holder ({block} or {shadow}) and its path. */
function walk(j: Json, path: string, parent: string, f: (holder: Json, path: string, parent: string) => void) {
  for (const [name, inp] of Object.entries<Json>(j.inputs ?? {})) {
    const inner = inp.block ?? inp.shadow;
    if (!inner) continue;
    f(inp, `${path}/${name}`, j.type);
    walk(inner, `${path}/${name}`, j.type, f);
  }
  if (j.next?.block) walk(j.next.block, path + '/+', j.type, f);
}
const isConst = (j: Json) => j?.type === 'math_number' || j?.type === 'text';
const constText = (j: Json) => (j.type === 'text' ? `« ${j.fields.TEXT} »` : String(j.fields.NUM).replace('.', ','));

export function constants(group: Json[]): Const[] {
  const out: Const[] = [];
  group.forEach((j, i) => walk(j, String(i), j.type, (h, path, parent) => {
    const v = h.block ?? h.shadow;
    if (isConst(v)) out.push({ path, json: v, text: constText(v), parent });
  }));
  return out;
}
/** Two runs are the same when this text is the same: no ids, and « ¤ » in place of the values that become parameters. */
export function canon(group: Json[], params: Set<string>): string {
  const copy: Json[] = JSON.parse(JSON.stringify(group));
  copy.forEach((j, i) => walk(j, String(i), j.type, (h, path) => {
    if (params.has(path) && isConst(h.block ?? h.shadow)) for (const k of Object.keys(h)) delete h[k];
    else if (h.block && h.shadow) delete h.shadow; // hidden behind the block
  }));
  return JSON.stringify(copy, (k, v) => (k === 'id' && typeof v === 'string' ? undefined : v));
}
/** Parameters of the function the blocks are in: the new function needs them too. */
function outerParams(first: Blockly.Block, group: Blockly.Block[]): Blockly.VariableModel[] {
  const root = first.getRootBlock() as any;
  if (!/^procedures_def/.test(root.type)) return [];
  const used = new Set(group.flatMap((b) => b.getDescendants(false)).flatMap((b) => b.getVars()));
  return (root.getVarModels() as Blockly.VariableModel[]).filter((v) => used.has(v.getId()));
}
/** Why the run cannot be moved (null: it can). */
export function cannotExtract(group: Blockly.Block[]): string | null {
  const inside = new Set(group.flatMap((b) => b.getDescendants(false)).filter((b) => b === group[0] || group.some((g) => g === b || inInputs(g, b))));
  for (const b of inside) {
    if (b.type === 'procedures_ifreturn') return t('Ce groupe contient « si… retourner » : il doit rester dans sa fonction.');
    if (b.type === 'controls_flow_statements') {
      let p = b.getSurroundParent();
      while (p && inside.has(p) && !/^controls_(repeat|while|for)/.test(p.type)) p = p.getSurroundParent();
      if (!p || !inside.has(p)) return t('Ce groupe contient « sortir de la boucle » : prends aussi la boucle.');
    }
  }
  return null;
}
/** Is b inside g (not below it)? */
function inInputs(g: Blockly.Block, b: Blockly.Block): boolean {
  for (let p: Blockly.Block | null = b; p; p = p.getSurroundParent()) if (p === g) return true;
  return false;
}

export interface Plan { color?: string; keep?: boolean; name: string; count: number; params: { paths: string[]; name: string }[]; everywhere: boolean }

/** Other places with the same run. */
export function occurrences(first: Blockly.Block, count: number, params: string[]): Blockly.Block[][] {
  const own = chain(first).slice(0, count);
  const set = new Set(params);
  const want = canon(own.map(save), set);
  const outer = outerParams(first, own).length > 0;
  const taken = new Set<Blockly.Block>(own.flatMap((b) => b.getDescendants(false).filter((x) => inInputs(b, x))));
  const found: Blockly.Block[][] = [own];
  for (const b of first.workspace.getAllBlocks(true)) {
    if (b.type !== first.type || b.isInFlyout || taken.has(b) || !b.previousConnection || (outer && b.getRootBlock() !== first.getRootBlock())) continue;
    const g = chain(b).slice(0, count);
    if (g.length < count || g.some((x) => taken.has(x)) || canon(g.map(save), set) !== want) continue;
    for (const x of g) for (const d of x.getDescendants(false)) if (inInputs(x, d)) taken.add(d);
    found.push(g);
  }
  return found;
}

/** Makes the function and replaces the run(s) by a call. One Ctrl+Z undoes it all. */
export function extract(ws: Blockly.WorkspaceSvg, first: Blockly.Block, plan: Plan): Blockly.BlockSvg {
  const paths = plan.params.flatMap((p) => p.paths);
  const runs = plan.everywhere ? occurrences(first, plan.count, paths) : [chain(first).slice(0, plan.count)];
  const outer = outerParams(first, runs[0]);
  const outside = Blockly.Events.getGroup();
  if (!outside) Blockly.Events.setGroup(true);
  try {
    const vars = plan.params.map((p) => ws.getVariable(p.name, '') ?? ws.createVariable(p.name, ''));
    const all = [...outer, ...vars];
    const group = runs[0].map(save);
    // ids of variables are kept: only the ids of the blocks go
    const clean = (j: Json): Json => {
      const c = JSON.parse(JSON.stringify(j));
      const drop = (b: Json) => {
        delete b.id;
        for (const i of Object.values<Json>(b.inputs ?? {})) for (const k of ['block', 'shadow']) i[k] && drop(i[k]);
        if (b.next?.block) drop(b.next.block);
      };
      drop(c);
      return c;
    };
    const body = group.map(clean);
    body.forEach((j, i) => walk(j, String(i), j.type, (h, path) => {
      const k = plan.params.findIndex((p) => p.paths.includes(path));
      if (k >= 0) h.block = { type: 'variables_get', fields: { VAR: { id: vars[k].getId() } } };
    }));
    for (let i = body.length - 2; i >= 0; i--) body[i].next = { block: body[i + 1] };
    const box = ws.getBlocksBoundingBox();
    const at = (first as Blockly.BlockSvg).getRelativeToSurfaceXY();
    const def = Blockly.serialization.blocks.append({
      type: 'procedures_defnoreturn', x: box.right + 60, y: at.y,
      fields: { NAME: plan.name },
      extraState: { ...(all.length ? { params: all.map((v) => ({ name: v.name, id: v.getId() })) } : {}), ...(plan.color ? { color: plan.color } : {}) },
      inputs: { STACK: { block: body[0] } },
    } as any, ws, { recordUndo: true }) as Blockly.BlockSvg;
    const name = def.getFieldValue('NAME');
    for (const run of runs) {
      const consts = new Map(constants(run.map(save)).map((c) => [c.path, clean(c.json)]));
      const inputs: Json = {};
      outer.forEach((v, i) => (inputs['ARG' + i] = { block: { type: 'variables_get', fields: { VAR: { id: v.getId() } } } }));
      plan.params.forEach((p, i) => (inputs['ARG' + (outer.length + i)] = { shadow: consts.get(p.paths[0]) }));
      const above = run[0].previousConnection?.targetConnection ?? null;
      const below = run[run.length - 1].getNextBlock();
      const pos = (run[0] as Blockly.BlockSvg).getRelativeToSurfaceXY();
      below?.previousConnection?.disconnect();
      if (above) run[0].previousConnection!.disconnect();
      run[0].dispose(false);
      const call = Blockly.serialization.blocks.append({ type: 'procedures_callnoreturn', x: pos.x, y: pos.y, extraState: { name, params: all.map((v) => v.name), ...(plan.color ? { color: plan.color } : {}) }, inputs } as any, ws, { recordUndo: true });
      above?.connect(call.previousConnection!);
      if (below) call.nextConnection!.connect(below.previousConnection!);
    }
    return def;
  } finally {
    Blockly.Events.setGroup(outside || false);
  }
}

/** The window: where the group ends, its name, the values that become settings. */
export function extractDialog(ws: Blockly.WorkspaceSvg, first: Blockly.BlockSvg, done: (def: Blockly.BlockSvg, runs: number, keep: boolean) => void) {
  document.getElementById('fn-dlg')?.remove();
  const all = chain(first);
  let count = all.length;
  const picked = new Map<string, string>(); // path → name of the parameter
  let name = '', everywhere = true, keep = true, tint = BLOCK_TINTS[5][0];
  const box = document.createElement('div');
  box.id = 'fn-dlg';
  box.className = 'modal-dlg';
  document.body.appendChild(box);
  const short = (b: Blockly.Block) => {
    const s = b.toString().replace(/\s+/g, ' ');
    return s.length > 60 ? s.slice(0, 60) + '…' : s;
  };
  const free = (base: string) => {
    const used = new Set([...ws.getAllVariables().map((v) => v.name.toLowerCase()), ...picked.values()]);
    let n = base;
    for (let i = 2; used.has(n); i++) n = base + i;
    return n;
  };
  const render = () => {
    const group = all.slice(0, count);
    const consts = constants(group.map(save));
    for (const p of picked.keys()) if (!consts.some((c) => c.path === p)) picked.delete(p);
    const why = cannotExtract(group);
    const n = why ? 1 : occurrences(first, count, [...picked.keys()]).length;
    box.innerHTML = `<div class="dr-panel share-panel"><div class="dr-head"><b>${esc(t('Créer mon bloc'))}</b><button data-a="close">${esc(t('Annuler'))}</button></div>
      <div class="insp-row"><label style="flex:1">${esc(t('Nom du bloc'))} <input id="fn-name" maxlength="30" value="${esc(name)}" placeholder="${esc(t('clignoter'))}"></label></div>
      <div class="gp-tints" role="radiogroup" aria-label="${esc(t('Couleur'))}">${BLOCK_TINTS.map(([c, n]) => `<button role="radio" data-tint="${c}" aria-checked="${c === tint}" style="--c:${c}" title="${esc(t(n))}" aria-label="${esc(t(n))}"></button>`).join('')}</div>
      <div class="section-head">${esc(t('Blocs du groupe'))}</div><p class="hint">${esc(t('Clique sur le dernier bloc à prendre.'))}</p>
      <ol class="fn-list">${all.map((b, i) => `<li><button data-end="${i + 1}" class="${i < count ? 'in' : ''}">${esc(short(b))}</button></li>`).join('')}</ol>
      ${consts.length ? `<div class="section-head">${esc(t('Valeurs à régler à chaque appel (facultatif)'))}</div><div class="fn-consts">${consts.slice(0, 12).map((c) => `<div><label><input type="checkbox" data-c="${esc(c.path)}"${picked.has(c.path) ? ' checked' : ''}> ${esc(c.text)}</label>${picked.has(c.path) ? ` <input data-n="${esc(c.path)}" maxlength="20" value="${esc(picked.get(c.path)!)}" aria-label="${esc(t('Nom du réglage'))}">` : ''}</div>`).join('')}</div>` : ''}
      ${n > 1 ? `<label><input type="checkbox" id="fn-all"${everywhere ? ' checked' : ''}> ${esc(t('Remplacer aussi les autres groupes identiques'))} (${n - 1})</label>` : ''}
      <label><input type="checkbox" id="fn-keep"${keep ? ' checked' : ''}> ${esc(t('Le garder pour mes autres projets (Ma bibliothèque)'))}</label>
      <p class="hint" id="fn-msg">${why ? '⚠ ' + esc(why) : ''}</p>
      <div class="insp-row"><button data-a="ok" class="primary"${why ? ' disabled' : ''}>${esc(t('Créer le bloc'))}</button></div></div>`;
  };
  render();
  box.querySelector<HTMLInputElement>('#fn-name')!.focus();
  const ok = () => {
    const msg = (s: string) => (box.querySelector('#fn-msg')!.textContent = '⚠ ' + s);
    const clean = name.trim();
    if (!clean) return msg(t('Donne un nom à la fonction.'));
    if (Blockly.Procedures.isNameUsed(clean, ws)) return msg(t('Une fonction a déjà ce nom.'));
    const names = [...picked.values()].map((v) => v.trim());
    if (names.some((v) => !v)) return msg(t('Donne un nom à chaque réglage.'));
    // the same name twice: one setting for both values, when they are equal everywhere
    const params = [...new Set(names)].map((n) => ({ name: n, paths: [...picked].filter(([, v]) => v.trim() === n).map(([p]) => p) }));
    const places = everywhere ? occurrences(first, count, [...picked.keys()]) : [all.slice(0, count)];
    for (const run of places) {
      const c = new Map(constants(run.map(save)).map((x) => [x.path, x.text]));
      const bad = params.find((p) => new Set(p.paths.map((x) => c.get(x))).size > 1);
      if (bad) return msg(`« ${bad.name} » : ${t('ces valeurs ne sont pas toujours égales, donne-leur deux noms.')}`);
    }
    if (names.some((v) => ws.getVariable(v, ''))) return msg(t('Un réglage porte le nom d’une variable du programme : choisis un autre nom.'));
    const plan = { name: clean, count, everywhere, params, color: tint };
    const runs = places.length;
    box.remove();
    done(extract(ws, first, plan), runs, keep);
  };
  box.oninput = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'fn-name') name = el.value;
    else if (el.id === 'fn-all') everywhere = el.checked;
    else if (el.id === 'fn-keep') keep = el.checked;
    else if (el.dataset.n) picked.set(el.dataset.n, el.value);
    else if (el.dataset.c) {
      if (el.checked) {
        const consts = constants(all.slice(0, count).map(save));
        const c = consts.find((x) => x.path === el.dataset.c)!;
        const twin = consts.find((x) => picked.has(x.path) && x.text === c.text && x.parent === c.parent);
        picked.set(c.path, twin ? picked.get(twin.path)! : free(c.parent === 'arduino_delay' ? 'temps' : c.json.type === 'text' ? 'message' : 'valeur'));
      } else picked.delete(el.dataset.c);
      render();
    }
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') ok();
    if (e.key === 'Escape') box.remove();
  };
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!el) return;
    if (el.dataset.tint) (tint = el.dataset.tint), render();
    else if (el.dataset.end) (count = Number(el.dataset.end)), render();
    else if (el.dataset.a === 'close') box.remove();
    else if (el.dataset.a === 'ok') ok();
  };
}
