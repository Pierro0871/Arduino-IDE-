/* What the blocks did during the last run: how many times each one was played, what the conditions were worth.
 * « Pourquoi ce bloc ne fait rien ? » and « Blocs jamais joués » read it. */
import * as Blockly from 'blockly/core';
import { t } from './i18n';
import { sentence } from './readprog';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const HZ = 16e6;
const nb = (n: number) => (Math.abs(n) >= 1000 ? String(Math.round(n)) : String(+n.toFixed(2))).replace('.', ',');
const many = (n: number) => n.toLocaleString('fr-FR');

interface Num { min: number; max: number; last: number }
export interface Run {
  known: Set<string>; // the blocks that say when they are played
  n: Map<string, number>;
  last: Map<string, number>; // cycles
  tests: Map<string, { yes: number; no: number }>;
  nums: Map<string, Num>;
  undone: Map<string, { by: string; times: number; after: number }>; // the same part was set again at once
  now: string; // the block being played
  end: number; // cycles
}
export const newRun = (ids: string[]): Run => ({ known: new Set(ids), n: new Map(), last: new Map(), tests: new Map(), nums: new Map(), undone: new Map(), now: '', end: 0 });

const SHORT = 0.02 * HZ; // under 20 ms nobody sees it
const lastOn = new WeakMap<Run, Map<string, { id: string; at: number }>>();
/** `part`: the lamp, motor… that the block sets, if there is one. */
export function played(run: Run, id: string, at: number, part: string | null) {
  run.n.set(id, (run.n.get(id) ?? 0) + 1);
  run.last.set(id, at);
  run.now = id;
  if (!part) return;
  let on = lastOn.get(run);
  if (!on) lastOn.set(run, (on = new Map()));
  const was = on.get(part);
  if (was && was.id !== id && at - was.at < SHORT) {
    const u = run.undone.get(was.id);
    run.undone.set(was.id, { by: id, times: (u?.times ?? 0) + 1, after: at - was.at });
  }
  on.set(part, { id, at });
}
export function tested(run: Run, id: string, yes: boolean) {
  const x = run.tests.get(id) ?? { yes: 0, no: 0 };
  yes ? x.yes++ : x.no++;
  run.tests.set(id, x);
}
export function worth(run: Run, id: string, v: number) {
  const x = run.nums.get(id);
  if (!x) run.nums.set(id, { min: v, max: v, last: v });
  else (x.min = Math.min(x.min, v)), (x.max = Math.max(x.max, v)), (x.last = v);
}

export interface Why { head: string; lines: string[]; at?: string; ok?: boolean }
const name = (b: Blockly.Block) => t('« %1 »').replace('%1', () => { const s = sentence(b); return s.length > 70 ? s.slice(0, 68) + '…' : s; });

/** What the parts of a condition were worth. */
function condition(run: Run, c: Blockly.Block | null, wanted: boolean): string[] {
  if (!c) return [t('Il manque la condition.')];
  const out: string[] = [];
  const visit = (b: Blockly.Block, want: boolean, top: boolean) => {
    if (b.type === 'logic_negate') { const k = b.getInputTargetBlock('BOOL'); return void (k && visit(k, !want, false)); }
    const x = run.tests.get(b.id);
    if (b.type === 'logic_operation') {
      for (const k of ['A', 'B']) { const s = b.getInputTargetBlock(k); if (s) visit(s, want, false); }
      return;
    }
    if (x && !top) {
      const good = want ? x.yes : x.no;
      out.push(good ? `✔ ${name(b)} : ${want ? t('vrai') : t('faux')} ${many(good)} ${t('fois sur')} ${many(x.yes + x.no)}` : `✖ ${name(b)} : ${want ? t('jamais vrai') : t('toujours vrai')}`);
    } else if (!x && !top && b.type !== 'logic_boolean') out.push(`… ${name(b)} : ${t('pas regardé, l’autre côté décidait déjà')}`);
    if (b.type !== 'logic_compare') return;
    for (const k of ['A', 'B']) {
      const s = b.getInputTargetBlock(k), v = s && run.nums.get(s.id);
      if (v) out.push(`${name(s)} ${v.min === v.max ? `${t('valait toujours')} ${nb(v.last)}` : `${t('est allé de')} ${nb(v.min)} ${t('à')} ${nb(v.max)} (${t('à la fin')} : ${nb(v.last)})`}`);
    }
  };
  visit(c, wanted, true);
  return out;
}

/** Why a block was not played, or what it did. */
export function whyBlock(ws: Blockly.Workspace, b: Blockly.Block, run: Run | null, issue: (b: Blockly.Block) => string[]): Why {
  const issues = issue(b);
  for (let p: Blockly.Block | null = b; p; p = p.getSurroundParent())
    if (!p.isEnabled()) return { head: p === b ? t('Ce bloc est désactivé.') : t('Il est dans un bloc désactivé.'), lines: [t('Clic droit sur le bloc : « Activer le bloc ».')], at: p.id };
  const root = b.getRootBlock();
  if (root.previousConnection || root.outputConnection) return { head: t('Ce bloc n’est attaché à rien.'), lines: [t('Glisse-le dans « au démarrage », dans « répéter indéfiniment » ou dans un événement.')], at: root.id };
  if (!run) return { head: t('Je ne sais pas encore.'), lines: [t('Lance la simulation, essaie ton montage, puis repose la question.'), ...issues] };
  if (!run.known.has(b.id)) return { head: t('Ce bloc a été ajouté après le dernier essai.'), lines: [t('Relance la simulation.'), ...issues] };
  const n = run.n.get(b.id) ?? 0;
  if (n) {
    const lines = [`${t('La dernière fois')} : ${nb((run.last.get(b.id) ?? 0) / HZ)} s ${t('après le départ')} (${t('essai de')} ${nb(run.end / HZ)} s).`];
    const u = run.undone.get(b.id), by = u && ws.getBlockById(u.by);
    if (u && by && u.times >= n * 0.8) {
      const after = (u.after / HZ) * 1000;
      return { head: t('Il est joué, mais annulé tout de suite.'), lines: [`${name(by)} ${t('passe')} ${after < 1 ? t('moins de 1 ms') : `${nb(after)} ms`} ${t('après, sur le même composant.')}`, t('Mets un « attendre » entre les deux, ou enlève celui qui est en trop.'), ...lines], at: by.id };
    }
    return { ok: true, head: `${t('Il a été joué')} ${many(n)} ${t('fois.')}`, lines: [...lines, ...(issues.length ? issues : [t('S’il ne se passe rien sur le montage, regarde les fils du composant et la valeur donnée au bloc.')])] };
  }
  // up to the block that stops the program from getting here
  const seen = new Set<string>();
  let cur: Blockly.Block = b;
  for (;;) {
    if (seen.has(cur.id)) break;
    seen.add(cur.id);
    const parent = cur.getSurroundParent();
    let p = cur.getPreviousBlock();
    if (p && p !== parent) {
      if (!run.known.has(p.id) || !p.isEnabled()) { cur = p; continue; } // a silent block
      if (!run.n.get(p.id)) { cur = p; continue; }
      const loop = p.type === 'controls_whileUntil' || p.type.startsWith('controls_repeat') || p.type === 'controls_for';
      const now = ws.getBlockById(run.now);
      if (now) for (let q: Blockly.Block | null = now; q; q = q.getSurroundParent()) if (q === p && !loop) p = now;
      return { head: t('Le programme n’est pas arrivé jusqu’ici.'), lines: [`${t('Il est resté dans')} ${name(p)}${loop ? ` : ${t('cette boucle ne finit pas.')}` : ` (${t('essai de')} ${nb(run.end / HZ)} s).`}`, ...(loop && p.type === 'controls_whileUntil' ? condition(run, p.getInputTargetBlock('BOOL'), p.getFieldValue('MODE') === 'UNTIL') : [])], at: p.id };
    }
    if (parent) {
      const k = parent.getInputWithBlock(chainHead(cur))?.name ?? '';
      if (parent.type === 'arduino_programme') {
        const stuck = parent.getInputTargetBlock('SETUP') && ws.getBlockById(run.now);
        return k === 'LOOP' && stuck
          ? { head: t('« répéter indéfiniment » n’a pas encore commencé.'), lines: [`${t('Le programme est resté dans « au démarrage », sur')} ${name(stuck)}.`], at: stuck.id }
          : { head: t('Le programme n’a pas démarré.'), lines: [t('Laisse la simulation tourner un peu plus longtemps.')] };
      }
      if (!run.known.has(parent.id) && parent.previousConnection) { cur = parent; continue; } // a page, a choice of a menu…
      if (parent.previousConnection) {
        const times = run.n.get(parent.id) ?? 0;
        if (!times) { cur = parent; continue; }
        if (parent.type === 'controls_if' || parent.type === 'controls_ifelse') {
          const i = k === 'ELSE' ? -1 : Number(k.slice(2)), all = parent.inputList.filter((x) => /^IF\d+$/.test(x.name)).map((x) => parent.getInputTargetBlock(x.name));
          const own = i >= 0 ? all[i] ?? null : null, tested = own && run.tests.get(own.id);
          if (i >= 0 && (tested || i === 0)) return { head: t('Sa condition n’a jamais été vraie.'), lines: [`${own ? name(own) : t('(vide)')} : ${many(times)} ${times > 1 ? t('essais, toujours faux.') : t('essai, faux.')}`, ...condition(run, own, true)], at: parent.id };
          const before = (i >= 0 ? all.slice(0, i) : all).filter((x) => x && run.tests.get(x.id)?.yes);
          return { head: i >= 0 ? t('Une condition d’avant était toujours vraie.') : t('Le « sinon » n’a jamais servi : la condition était toujours vraie.'), lines: before.flatMap((x) => [`${name(x!)} : ${t('vrai')} ${many(run.tests.get(x!.id)!.yes)} ${t('fois.')}`, ...condition(run, x, false)]), at: parent.id };
        }
        if (parent.type === 'controls_whileUntil') return { head: t('La boucle n’a jamais commencé.'), lines: [`${name(parent)} : ${many(times)} ${t('fois.')}`, ...condition(run, parent.getInputTargetBlock('BOOL'), parent.getFieldValue('MODE') !== 'UNTIL')], at: parent.id };
        if (/^controls_(repeat|for)/.test(parent.type)) return { head: t('La boucle fait zéro tour.'), lines: [`${name(parent)} : ${t('regarde ses nombres.')}`], at: parent.id };
        return { head: t('Le bloc autour ne l’a pas encore lancé.'), lines: [`${name(parent)} : ${t('joué')} ${many(times)} ${t('fois, sans arriver ici.')}`], at: parent.id };
      }
    }
    const top = parent ?? cur;
    if (/^procedures_def/.test(top.type)) {
      const fn = top.getFieldValue('NAME'), calls = ws.getAllBlocks(false).filter((x) => /^procedures_call/.test(x.type) && x.getFieldValue('NAME') === fn && x.isEnabled() && !seen.has(x.id));
      if (!calls.length) return { head: `${t('La fonction')} ${t('« %1 »').replace('%1', () => fn)} ${t('n’est appelée nulle part.')}`, lines: [t('Mets son bloc (catégorie Fonctions) dans « répéter indéfiniment ».')], at: top.id };
      let c: Blockly.Block = calls[0];
      while (c.outputConnection && c.getParent()) c = c.getParent()!;
      if (run.n.get(c.id)) break;
      cur = c;
      continue;
    }
    if (top.type === 'event_every') return { head: t('Son moment n’est pas encore venu.'), lines: [`${name(top)} (${t('essai de')} ${nb(run.end / HZ)} s).`], at: top.id };
    return { head: t('L’événement n’est jamais arrivé.'), lines: [`${name(top)} : ${t('pendant l’essai, ça ne s’est pas produit.')}`], at: top.id };
  }
  return { head: t('Ce bloc n’a pas été joué.'), lines: issues, at: cur.id };
}
/** The first block of the list where this one is. */
function chainHead(b: Blockly.Block) {
  for (let p = b.getPreviousBlock(); p && p.getNextBlock() === b; p = b.getPreviousBlock()) b = p;
  return b;
}

export function whyDialog(b: Blockly.Block, w: Why, act: { show: (id: string) => void; run?: () => void }) {
  document.getElementById('why-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'why-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel" style="width:min(520px,94vw)"><div class="dr-head"><b>${esc(t('Pourquoi ce bloc ne fait rien ?'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <p class="hint">${esc(name(b))}</p><p class="why-head${w.ok ? ' ok' : ''}">${esc(w.head)}</p>${w.lines.length ? `<ul class="why-list">${w.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    <div class="insp-row">${w.at && w.at !== b.id ? `<button data-a="show" class="primary">${esc(t('Voir le bloc qui bloque'))}</button>` : ''}${act.run ? `<button data-a="run">▶ ${esc(t('Lancer la simulation'))}</button>` : ''}</div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (e.target !== box && !a) return;
    box.remove();
    if (a === 'show') act.show(w.at!);
    if (a === 'run') act.run!();
  };
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && box.remove());
  box.querySelector<HTMLElement>('.insp-row button, [data-a=close]')!.focus();
}

/* ---- « Blocs jamais joués »: the blocks that never ran are grey, the others say how many times ---- */
const NS = 'http://www.w3.org/2000/svg';
const short = (n: number) => (n < 1000 ? String(n) : n < 1e6 ? `${nb(Math.floor(n / 100) / 10)} k` : `${nb(Math.floor(n / 1e5) / 10)} M`);
export function paintRun(ws: Blockly.WorkspaceSvg, run: Run | null) {
  let never = 0, done = 0;
  for (const b of ws.getAllBlocks(false)) {
    const g = b.getSvgRoot(), known = !b.outputConnection && !!run?.known.has(b.id) && b.isEnabled(), n = run?.n.get(b.id) ?? 0;
    if (known) n ? done++ : never++;
    // grey goes with the block, not with what it holds or what follows
    b.getSvgRoot().classList.toggle('never', known && !n);
    let tag = g.querySelector<SVGGElement>(':scope > .run-n');
    if (!known || !n) { tag?.remove(); continue; }
    if (!tag) {
      tag = document.createElementNS(NS, 'g');
      tag.setAttribute('class', 'run-n');
      tag.innerHTML = '<rect rx="8" height="16"/><text y="12" text-anchor="middle"/>';
      g.appendChild(tag);
    }
    const text = '×' + short(n), w = text.length * 7 + 10, el = tag.querySelector('text')!;
    if (el.textContent !== text) (el.textContent = text), el.setAttribute('x', String(w / 2)), tag.querySelector('rect')!.setAttribute('width', String(w));
    tag.setAttribute('transform', `translate(${Math.round(b.width - w + 6)},-8)`);
  }
  return { never, done };
}
