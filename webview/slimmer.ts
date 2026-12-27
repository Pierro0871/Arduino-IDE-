/* « Alléger mes blocs »: what is written several times or does nothing, with the program before and after. */
import * as Blockly from 'blockly/core';
import { canon, cannotExtract, chain, constants, extract, occurrences, save, type Plan } from './extractfn';
import { short } from './blocklint';
import { t } from './i18n';
import { icon } from './icons';

type B = Blockly.Block;
type Ws = Blockly.Workspace;
export interface Slim { kind: 'useless' | 'loop' | 'fn'; text: string; why: string; at: string; gain: number; on: boolean; name?: string; run(ws: Ws, name?: string): void }
const isStep = (b: B) => !!b.previousConnection && !b.isShadow();
/** The blocks of these steps, with what they hold. */
const inside = (g: B[]) => g.flatMap((b) => { const below = b.getNextBlock(), skip = new Set(below ? below.getDescendants(false) : []); return b.getDescendants(false).filter((x) => !skip.has(x)); });
const size = (g: B[]) => inside(g).filter((b) => !b.isShadow()).length;
const text = (b: B) => canon([save(b)], new Set());
const num = (b: B | null) => (b?.type === 'math_number' ? Number(b.getFieldValue('NUM')) : NaN);
/** Values without any effect: they can go. */
const CALM = /^(math_|logic_|text$|text_join|variables_get|texte_get|colour|tft_color|arduino_(analog|digital)_read|arduino_millis)/;
const calm = (b: B | null | undefined): boolean => !b || b.getDescendants(false).every((x) => CALM.test(x.type) && x.type !== 'math_random_int');
/** Doing it twice in a row changes nothing more. */
const SAME = new Set(['variables_set', 'arduino_digital_write', 'arduino_analog_write', 'arduino_pin_mode', 'comp_led', 'comp_servo', 'comp_lcd_backlight', 'comp_lcd_print', 'comp_lcd_clear', 'comp_oled_clear', 'comp_oled_print', 'comp_tft_clear', 'texte_set']);

const take = (b: B) => b.dispose(true);
const by = (ws: Ws, id: string) => ws.getBlockById(id);

export function findSlims(ws: Ws): Slim[] {
  const out: Slim[] = [], taken = new Set<B>(), all = ws.getAllBlocks(true).filter((b) => !b.isInFlyout), steps = all.filter(isStep);
  const useless = (b: B, why: string, on = true, run?: Slim['run'], whole = false) => {
    if (taken.has(b)) return;
    const g = whole ? chain(b) : [b], id = b.id;
    inside(g).forEach((x) => taken.add(x));
    out.push({ kind: 'useless', text: short(b), why, at: id, gain: size(g), on, run: run ?? ((w) => { const x = by(w, id); if (x) take(x); }) });
  };
  const lift = (id: string, slot: string): Slim['run'] => (w) => { // what is in the slot takes the place of the block
    const b = by(w, id), first = b?.getInputTargetBlock(slot);
    if (!b) return;
    if (first) {
      const up = b.previousConnection?.targetConnection, below = b.getNextBlock(), last = chain(first).pop()!;
      first.previousConnection!.disconnect(), below?.previousConnection?.disconnect(), b.previousConnection?.disconnect();
      up?.connect(first.previousConnection!);
      if (below) last.nextConnection?.connect(below.previousConnection!);
    }
    take(b);
  };
  for (const b of steps) {
    if (taken.has(b)) continue;
    const next = b.getNextBlock(), empty = (s: string) => !b.getInputTargetBlock(s);
    if (b.type === 'arduino_delay' && num(b.getInputTargetBlock('MS')) === 0) useless(b, t('Une attente de 0 ne fait rien.'));
    else if (b.type === 'math_change' && num(b.getInputTargetBlock('DELTA')) === 0) useless(b, t('Ajouter 0 ne change rien.'));
    else if (/^controls_if/.test(b.type)) {
      const c = b.getInputTargetBlock('IF0'), one = !b.getInput('IF1'), other = !!b.getInput('ELSE') && !empty('ELSE');
      if (one && empty('DO0') && !other && calm(c)) useless(b, t('Ce « si » est vide.'));
      else if (one && c?.type === 'logic_boolean') c.getFieldValue('BOOL') === 'TRUE' ? useless(b, t('La condition est toujours vraie : le contenu peut sortir du « si ».'), true, lift(b.id, 'DO0')) : useless(b, t('La condition est toujours fausse : rien n’est jamais fait ici.'), true, other ? lift(b.id, 'ELSE') : undefined);
    } else if (/^controls_repeat/.test(b.type)) {
      const n = num(b.getInputTargetBlock('TIMES'));
      if (empty('DO') && (isNaN(n) ? calm(b.getInputTargetBlock('TIMES')) : true)) useless(b, t('Cette boucle est vide.'));
      else if (n === 1) useless(b, t('Répéter 1 fois : la boucle ne sert à rien.'), true, lift(b.id, 'DO'));
    } else if (next && next.type === b.type && SAME.has(b.type) && calm(b) && text(b) === text(next)) useless(b, t('Le même bloc est juste en dessous : une seule fois suffit.'));
    else if (next && b.type === 'variables_set' && next.type === 'variables_set' && b.getFieldValue('VAR') === next.getFieldValue('VAR') && calm(b.getInputTargetBlock('VALUE')) && !next.getDescendants(false).some((x) => x.type === 'variables_get' && x.getFieldValue('VAR') === b.getFieldValue('VAR') && x.getSurroundParent() && inside([next]).includes(x))) useless(b, t('Cette valeur est remplacée tout de suite par la suivante.'));
  }
  // a function that nobody calls, blocks beside the program: the user may keep them on purpose, so they are not ticked
  const called = new Set(all.filter((b) => /^procedures_call/.test(b.type)).map((b) => String(b.getFieldValue('NAME')).toLowerCase())), raw = all.filter((b) => /raw/.test(b.type)).map((b) => b.toString()).join('\n');
  for (const b of ws.getTopBlocks(true)) {
    if (/^procedures_def/.test(b.type)) { if (!called.has(String(b.getFieldValue('NAME')).toLowerCase()) && !raw.includes(String(b.getFieldValue('NAME')))) useless(b, t('Aucun bloc n’appelle cette fonction.'), false); }
    else if (isStep(b)) useless(b, t('À côté du programme : jamais joué.'), false, (w) => { const x = by(w, b.id); if (x) for (const y of chain(x).reverse()) y.dispose(false); }, true);
    else if (b.outputConnection) useless(b, t('À côté du programme : jamais joué.'), false);
  }
  const vars = ws.getAllVariables().filter((v) => !ws.getVariableUsesById(v.getId()).length && !raw.includes(v.name));
  if (vars.length) { const ids = vars.map((v) => v.getId()); out.push({ kind: 'useless', text: vars.map((v) => v.name).join(', '), why: t('Variables qui ne servent nulle part.'), at: '', gain: vars.length, on: true, run: (w) => ids.forEach((i) => w.getVariableById(i) && !w.getVariableUsesById(i).length && w.deleteVariableById(i)) }); }

  // the runs of steps, each step with its text
  const heads = steps.filter((b) => !b.getPreviousBlock() || b.getPreviousBlock()!.getNextBlock() !== b), runs = heads.map(chain), key = new Map(steps.map((b) => [b, text(b)]));
  // the same steps one after the other
  for (const l of runs) for (let i = 0; i < l.length; i++) for (let n = 1; n <= 6 && i + 3 * n <= l.length; n++) {
    let times = 1;
    while (i + (times + 1) * n <= l.length && Array.from({ length: n }, (_, k) => key.get(l[i + times * n + k]) === key.get(l[i + k])).every(Boolean)) times++;
    const g = l.slice(i, i + n * times);
    if (times < 3 || g.some((b) => taken.has(b) || inside([b]).some((x) => taken.has(x)))) continue;
    inside(g).forEach((x) => taken.add(x));
    const id = g[0].id;
    out.push({ kind: 'loop', text: `${short(g[0])}${n > 1 ? ' …' : ''}`, why: t('Écrit %1 fois de suite : une boucle « répéter » le fait.').replace('%1', String(times)), at: id, gain: size(g) - size(g.slice(0, n)) - 1, on: true, run: (w) => {
      const first = by(w, id);
      if (!first) return;
      const all0 = chain(first).slice(0, n * times), up = first.previousConnection!.targetConnection, below = all0[all0.length - 1].getNextBlock();
      const loop = Blockly.serialization.blocks.append({ type: 'controls_repeat_ext', inputs: { TIMES: { shadow: { type: 'math_number', fields: { NUM: times } } } } } as any, w, { recordUndo: true });
      below?.previousConnection?.disconnect(), first.previousConnection!.disconnect(), all0[n - 1].nextConnection?.disconnect();
      all0.slice(n).reverse().forEach((b) => b.dispose(false));
      loop.getInput('DO')!.connection!.connect(first.previousConnection!);
      up?.connect(loop.previousConnection!);
      if (below) loop.nextConnection!.connect(below.previousConnection!);
    } });
  }
  // the same steps in several places, with a few different numbers or texts: a function
  interface Bag { groups: B[][]; paths: string[] }
  const bags = new Map<string, Bag>(), info = new Map(steps.map((b) => { const j = [save(b)], cs = constants(j); return [b, { cs, k: canon(j, new Set(cs.map((c) => c.path))), n: size([b]) }]; }));
  if (steps.length < 1500) for (const l of runs) for (let i = 0; i < l.length; i++) for (let n = 1; n <= 12 && i + n <= l.length; n++) {
    const g = l.slice(i, i + n);
    if (inside([g[n - 1]]).some((x) => taken.has(x))) break;
    if (g.reduce((s, b) => s + info.get(b)!.n, 0) < 3) continue;
    const k = g.map((b) => info.get(b)!.k).join('\n'), bag = bags.get(k);
    if (bag) bag.groups.push(g); else bags.set(k, { groups: [g], paths: [] });
  }
  const plans: { g: B[]; plan: Plan; gain: number; places: number }[] = [];
  for (const { groups } of bags.values()) {
    if (groups.length < 2) continue;
    const vals = groups.map((g) => g.flatMap((b, i) => info.get(b)!.cs.map((c) => ({ path: c.path.replace(/^0/, String(i)), text: c.json.type + c.text, type: c.json.type as string }))));
    const by0 = new Map<string, { paths: string[]; type: string }>();
    vals[0].forEach((c, k) => { const row = vals.map((v) => v[k].text); if (new Set(row).size > 1) { const id = row.join('\u0001'), had = by0.get(id); if (had) had.paths.push(c.path); else by0.set(id, { paths: [c.path], type: c.type }); } });
    if (by0.size > 3 || cannotExtract(groups[0])) continue;
    const params = [...by0.values()], paths = params.flatMap((p) => p.paths), places = occurrences(groups[0][0], groups[0].length, paths).filter((g) => !inside(g).some((x) => taken.has(x))).length, n = size(groups[0]);
    const gain = (places - 1) * n - places - 1;
    if (places < 2 || n < 4 || gain < 1) continue;
    plans.push({ g: groups[0], gain, places, plan: { name: '', count: groups[0].length, everywhere: true, params: params.map((p) => ({ paths: p.paths, name: p.type === 'text' ? 'texte' : 'valeur' })) } });
  }
  plans.sort((a, b) => b.gain - a.gain);
  let no = 1;
  const names = new Set([...ws.getAllVariables().map((v) => v.name.toLowerCase()), ...called, ...all.filter((b) => /^procedures_def/.test(b.type)).map((b) => String(b.getFieldValue('NAME')).toLowerCase())]);
  const fresh = (base: string) => { let n = base; for (let k = 2; names.has(n.toLowerCase()); k++) n = `${base}${k}`; names.add(n.toLowerCase()); return n; };
  for (const p of plans) {
    if (no > 8) break;
    const paths = p.plan.params.flatMap((x) => x.paths), places = occurrences(p.g[0], p.plan.count, paths);
    if (places.length < 2 || places.some((g) => inside(g).some((x) => taken.has(x)))) continue;
    places.forEach((g) => inside(g).forEach((x) => taken.add(x)));
    const plan = { ...p.plan, params: p.plan.params.map((x) => ({ ...x, name: fresh(x.name) })) }, id = p.g[0].id, name = fresh(t('partie') + ' ' + no++);
    out.push({ kind: 'fn', text: `${short(p.g[0])}${p.plan.count > 1 ? ' …' : ''}`, why: t('Écrit à %1 endroits : une seule fonction suffit.').replace('%1', String(places.length)) + (plan.params.length ? ' ' + t('Ce qui change (%1) devient un réglage.').replace('%1', String(plan.params.length)) : ''), at: id, gain: p.gain, on: p.gain > 2, name, run: (w, title) => { const f = by(w, id); if (f) extract(w as Blockly.WorkspaceSvg, f, { ...plan, name: title?.trim() || name }); } });
  }
  return out;
}
export function applySlims(ws: Ws, list: Slim[], names: (string | undefined)[] = []) {
  const old = Blockly.Events.getGroup();
  if (!old) Blockly.Events.setGroup(true);
  try {
    // the variables last: what used them may just have gone
    list.map((s, k) => [s, names[k]] as const).sort((a, b) => Number(!a[0].at) - Number(!b[0].at)).forEach(([s, n]) => s.run(ws, n));
  } finally { Blockly.Events.setGroup(old || false); }
}

const count = (ws: Ws) => ws.getAllBlocks(false).filter((b) => !b.isShadow()).length;
export interface SlimHost { ws: Blockly.WorkspaceSvg; theme: any; renderer: string; media?: string; esc(s: string): string; show(id: string): void; done(n: number): void; flash(ws: Ws): string }
export function slimDialog(h: SlimHost) {
  document.getElementById('slm-dlg')?.remove();
  const list = findSlims(h.ws), on = list.map((s) => s.on), names = list.map((s) => s.name), e = h.esc, box = document.createElement('div');
  box.id = 'slm-dlg', (box.className = 'modal-dlg');
  const KINDS: [Slim['kind'], string][] = [['fn', 'Répété à plusieurs endroits'], ['loop', 'Répété à la suite'], ['useless', 'Inutile']];
  box.innerHTML = `<div class="dr-panel" role="dialog" aria-modal="true" aria-label="${e(t('Alléger mes blocs'))}"><div class="dr-head"><b>${e(t('Alléger mes blocs'))}</b><button data-a="close" title="${e(t('Fermer'))}" aria-label="${e(t('Fermer'))}">✕</button></div>
    ${list.length ? `<div class="slm-list">${KINDS.map(([k, n]) => { const l = list.map((s, i) => [s, i] as const).filter(([s]) => s.kind === k); return l.length ? `<h4>${e(t(n))}</h4>` + l.map(([s, i]) => `<div class="slm-row"><label><input type="checkbox" data-i="${i}"${on[i] ? ' checked' : ''}><span><b>${e(s.text)}</b><small>${e(s.why)}</small></span></label>${s.name ? `<input data-n="${i}" value="${e(s.name)}" maxlength="30" aria-label="${e(t('Nom de la fonction'))}">` : ''}${s.at ? `<button data-see="${e(s.at)}" title="${e(t('Montrer dans le programme'))}" aria-label="${e(t('Montrer dans le programme'))}">${icon('eye')}</button>` : ''}</div>`).join('') : ''; }).join('')}</div>
    <div class="slm-sum" role="status"></div><div class="slm-two"><figure><figcaption>${e(t('Avant'))}</figcaption><div class="slm-ws" data-w="0"></div></figure><figure><figcaption>${e(t('Après'))}</figcaption><div class="slm-ws" data-w="1"></div></figure></div>
    <p class="hint">${e(t('Le programme fait la même chose. Rien ne change avant « Alléger », et Ctrl+Z revient en arrière.'))}</p><div class="insp-row"><button data-a="go" class="primary">${e(t('Alléger'))}</button></div>`
      : `<p>${icon('check')} ${e(t('Rien à alléger : pas de blocs répétés ni inutiles.'))}</p>`}</div>`;
  document.body.append(box);
  const state = Blockly.serialization.workspaces.save(h.ws), two = Array.from(box.querySelectorAll<HTMLElement>('.slm-ws')).map((el) => Blockly.inject(el, { readOnly: true, theme: h.theme, renderer: h.renderer, media: h.media, sounds: false, move: { scrollbars: true, drag: true, wheel: true }, zoom: { wheel: true, startScale: 0.5, minScale: 0.15 } }));
  const close = () => { two.forEach((w) => w.dispose()); box.remove(); };
  const draw = () => {
    if (!list.length) return;
    const picked = list.filter((_, i) => on[i]), was = h.flash(h.ws);
    Blockly.Events.disable();
    try {
      two.forEach((w) => Blockly.serialization.workspaces.load(state, w));
      applySlims(two[1], picked, names.filter((_, i) => on[i]));
    } finally { Blockly.Events.enable(); }
    two.forEach((w) => { w.zoomToFit(); if (w.getScale() > 0.7) w.setScale(0.7), w.scrollCenter(); });
    for (const s of picked) s.at && (two[0].getBlockById(s.at) as Blockly.BlockSvg | null)?.addSelect();
    const a = count(two[0]), b = count(two[1]), now = h.flash(two[1]);
    box.querySelector('.slm-sum')!.innerHTML = `<b>${a}</b> → <b>${b}</b> ${e(t('blocs'))}${was && now ? ` · C++ : ${e(was)} → ${e(now)}` : ''}`;
    box.querySelector<HTMLButtonElement>('[data-a=go]')!.disabled = !picked.length;
  };
  box.onchange = (ev) => { const i = ev.target as HTMLInputElement; if (i.dataset.i) on[Number(i.dataset.i)] = i.checked; if (i.dataset.n) names[Number(i.dataset.n)] = i.value; draw(); };
  box.onkeydown = (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') close(); };
  box.onclick = (ev) => {
    const b = (ev.target as HTMLElement).closest('button');
    if (ev.target === box || b?.dataset.a === 'close') return close();
    if (b?.dataset.see) return close(), h.show(b.dataset.see);
    if (b?.dataset.a !== 'go') return;
    const a = count(h.ws);
    applySlims(h.ws, list.filter((_, i) => on[i]), names.filter((_, i) => on[i]));
    close();
    h.done(a - count(h.ws));
  };
  draw();
  box.querySelector<HTMLElement>('input, button')?.focus();
}
