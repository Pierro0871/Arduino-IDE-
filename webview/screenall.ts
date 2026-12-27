/* The whole screen at once: the same colours and the same size of letters on every page (seen before it is accepted),
 * and the pages the user keeps to use them again in another project. */
import * as Blockly from 'blockly/core';
import type { CPart } from './circuit';
import { paintView, screenKind, screenViews } from './livescreen';
import { contrast, readable } from './legible';
import { c565, hexOf } from './screenpanels';
import { paperOf, inkOf565 } from './tftpaper';

type B = Blockly.Block;
type T = (s: string) => string;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/* ---------- Colours and size ---------- */
export interface Style { paper: string; ink: string; accent: string } // #rrggbb
export const THEMES: [string, Style][] = [
  ['Nuit', { paper: '#000000', ink: '#ffffff', accent: '#00ffff' }],
  ['Papier', { paper: '#ffffff', ink: '#000000', accent: '#0050d0' }],
  ['Océan', { paper: '#00203f', ink: '#e8f4ff', accent: '#39c5ff' }],
  ['Forêt', { paper: '#0b2a14', ink: '#f0ffe8', accent: '#7ddc4a' }],
  ['Ambre', { paper: '#000000', ink: '#ffb000', accent: '#ff7000' }],
  ['Sable', { paper: '#fff3d6', ink: '#3a2410', accent: '#b8420a' }],
];
const rgb = (hex: string) => parseInt(hex.slice(1), 16);
const num = (c: string) => rgb(hexOf(c));
/** Black, white and the greys: they are not chosen for their colour. */
const grey = (c: string) => { const v = num(c), l = [v >> 16, (v >> 8) & 255, v & 255]; return Math.max(...l) - Math.min(...l) < 24; };
const shadeOf = (b: B, n: string) => { const x = b.getInputTargetBlock(n); return x?.type === 'tft_color' ? x : null; };
const colour = (b: B, n: string) => (shadeOf(b, n) ? String(shadeOf(b, n)!.getFieldValue('COLOR')) : null);
const constant = (b: B, n: string) => { const x = b.getInputTargetBlock(n); return x?.type === 'math_number' ? Number(x.getFieldValue('NUM')) : null; };
const setNum = (b: B, n: string, v: number) => b.getInputTargetBlock(n)?.setFieldValue(v, 'NUM');
const inside = (ws: Blockly.Workspace, part: string) => ws.getAllBlocks(true).filter((b) => b.getFieldValue('PART') === part);

/** The colour that stands out the most in the pages: the accent. */
export function mainColour(ws: Blockly.Workspace, part: CPart): string | null {
  const n = new Map<string, number>();
  for (const b of inside(ws, part.id)) for (const c of [colour(b, 'COLOR'), b.type === 'comp_scr_title' ? String(b.getFieldValue('COLOR')) : null]) if (c && b.type !== 'comp_tft_clear' && !grey(c)) n.set(c, (n.get(c) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
/** Colours of a colour screen. Gives back what changes in the part itself: the lines that have no colour of their own follow it. */
export function recolour(ws: Blockly.Workspace, part: CPart, s: Style): Partial<CPart> {
  const paper = c565(s.paper), ink = c565(s.ink), accent = c565(s.accent), all = inside(ws, part.id), main = mainColour(ws, part);
  const olds = new Set([paperOf(part), '0x0000', ...all.filter((b) => b.type === 'comp_tft_clear').map((b) => colour(b, 'COLOR') ?? '')]);
  const good = (c: string, on: string, min: number) => (contrast(num(c), num(on)) >= min ? c : c565('#' + readable(num(c), num(on)).toString(16).padStart(6, '0')));
  const turn = (c: string) => (grey(c) ? ink : c === main ? accent : good(c, paper, 2.5));
  for (const b of all) {
    const c = colour(b, 'COLOR');
    if (b.type === 'comp_tft_clear') shadeOf(b, 'COLOR')?.setFieldValue(paper, 'COLOR');
    else if (b.type === 'comp_tft_text') {
      const bg = colour(b, 'BG');
      if (bg !== null && !olds.has(bg)) { // a label on a shape: its background follows the shape
        const on = grey(bg) ? bg : turn(bg);
        shadeOf(b, 'BG')!.setFieldValue(on, 'COLOR');
        if (c) shadeOf(b, 'COLOR')!.setFieldValue(good(c, on, 4.5), 'COLOR');
        continue;
      }
      shadeOf(b, 'BG')?.setFieldValue(paper, 'COLOR');
      if (c) shadeOf(b, 'COLOR')!.setFieldValue(good(turn(c), paper, 4.5), 'COLOR');
    } else if (b.type === 'comp_scr_title') { // its colours are in a list: the closest one
      const f = b.getField('COLOR') as Blockly.FieldDropdown, l = f.getOptions(false).map((o) => (Array.isArray(o) ? String(o[1]) : '')).filter(Boolean), d = (x: string) => [16, 8, 0].reduce((n, k) => n + (((num(x) >> k) & 255) - ((num(accent) >> k) & 255)) ** 2, 0);
      const best = l.sort((x, y) => d(x) - d(y))[0];
      if (best) f.setValue(best);
    } else if (c) shadeOf(b, 'COLOR')!.setFieldValue(olds.has(c) && /_(rect|circle)$/.test(b.type) && b.getFieldValue('MODE') === '1' ? paper : turn(c), 'COLOR');
  }
  return { tftPaper: paper === '0x0000' ? undefined : paper, tftInk: ink === '0xFFFF' ? undefined : ink };
}
/** One size more or less for every text that can change, only where it stays readable. `bad` counts what is wrong on the pages. */
export function resizeText(ws: Blockly.Workspace, part: CPart, d: 1 | -1, bad: () => number): { done: number; kept: number } {
  let done = 0, kept = 0, was = bad();
  for (const b of inside(ws, part.id)) {
    const list = b.getField('SIZE') instanceof Blockly.FieldDropdown || b.type === 'comp_scr_title' ? (b.type === 'comp_scr_title' ? 'LETTERS' : 'SIZE') : '', free = !list && b.type === 'comp_tft_text' ? constant(b, 'SIZE') : null;
    if (!list && free === null) { if (/^comp_(scr_(text|align|value|react)|lcd_print)$/.test(b.type)) kept++; continue; }
    if (list && screenKind(part) === 'lcd') { kept++; continue; }
    const old = list ? String(b.getFieldValue(list)) : String(free), rc = ['ROW', 'COL'].map((n) => constant(b, n));
    const to = list === 'LETTERS' ? (d > 0 ? '2' : '0') : String(Number(old) + d);
    if (to === old) continue;
    if (list ? !(b.getField(list) as Blockly.FieldDropdown).getOptions(false).some((o) => Array.isArray(o) && o[1] === to) : Number(to) < 1 || Number(to) > 12) { kept++; continue; }
    const put = (v: string) => (list ? b.setFieldValue(v, list) : setNum(b, 'SIZE', Number(v)));
    put(to);
    if (list === 'SIZE' && b.getInput('ROW')) ['ROW', 'COL'].forEach((n, k) => rc[k] !== null && setNum(b, n, Math.max(1, Math.floor(((rc[k]! - 1) * Number(old)) / Number(to)) + 1)));
    const now = bad();
    if (now > was) {
      put(old);
      ['ROW', 'COL'].forEach((n, k) => rc[k] !== null && setNum(b, n, rc[k]!));
      kept++;
    } else (was = now), done++;
  }
  return { done, kept };
}

export interface StyleHost {
  ws: Blockly.WorkspaceSvg; part: CPart; t: T;
  /** What cannot be read on all the pages of a workspace. */
  bad: (ws: Blockly.Workspace, part: CPart) => number;
  /** Everything in one Ctrl+Z. */
  apply: (f: () => Partial<CPart>) => void;
  say: (text: string) => void;
}
export function styleDialog(h: StyleHost) {
  const { ws, part, t } = h, tft = screenKind(part) === 'tft';
  document.getElementById('sty-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'sty-dlg', box.className = 'modal-dlg', box.setAttribute('role', 'dialog'), box.setAttribute('aria-label', t('Couleurs et tailles partout'));
  const clear = ws.getBlocksByType('comp_tft_clear', false).find((b) => b.getFieldValue('PART') === part.id), first = clear && colour(clear, 'COLOR');
  const now: Style = { paper: hexOf(first ?? paperOf(part)), ink: hexOf(inkOf565(part)), accent: hexOf(mainColour(ws, part) ?? '0x07FF') };
  let style = { ...now }, colours = false, size: -1 | 0 | 1 = 0;
  const saved = Blockly.serialization.workspaces.save(ws);
  const change = (w: Blockly.Workspace) => {
    const patch = colours && tft ? recolour(w, part, style) : {}, p = { ...part, ...patch };
    return { patch, p, r: size ? resizeText(w, p, size, () => h.bad(w, p)) : { done: 0, kept: 0 } };
  };
  box.innerHTML = `<div class="dr-panel sty-panel"><div class="dr-head"><b>${esc(t('Couleurs et tailles partout'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${tft ? `<div class="sty-themes">${THEMES.map(([n, s], i) => `<button data-t="${i}" style="background:${s.paper};color:${s.ink}"><b style="color:${s.accent}">22°</b> ${esc(t(n))}</button>`).join('')}</div>
    <div class="insp-row">${([['paper', 'Fond'], ['ink', 'Texte'], ['accent', 'Couleur principale']] as const).map(([k, l]) => `<label>${esc(t(l))} <input type="color" data-c="${k}" value="${now[k]}"></label>`).join('')}</div>` : ''}
    <div class="insp-row" role="group" aria-label="${esc(t('Taille des textes'))}"><span>${esc(t('Taille des textes'))}</span>${([[-1, 'Plus petits'], [0, 'Comme maintenant'], [1, 'Plus grands']] as const).map(([v, l]) => `<button data-s="${v}" aria-pressed="${!v}">${esc(t(l))}</button>`).join('')}</div>
    <div class="sty-pages"></div><p class="hint" aria-live="polite"></p>
    <div class="insp-row"><button data-a="go" class="primary" disabled>${esc(t('Mettre sur toutes les pages'))}</button><button data-a="was">${esc(t('Voir avant'))}</button></div></div>`;
  document.body.append(box);
  const draw = (before = false) => {
    const w = new Blockly.Workspace(), pages = box.querySelector<HTMLElement>('.sty-pages')!, on = colours || !!size;
    Blockly.Events.disable();
    try {
      Blockly.serialization.workspaces.load(saved, w);
      const c = before ? { p: part, r: { done: 0, kept: 0 } } : change(w), views = screenViews(w, c.p, t).filter((v) => v.items.length);
      pages.replaceChildren(...views.map((v) => { const d = document.createElement('figure'), cv = document.createElement('canvas'), n = document.createElement('figcaption'); paintView(cv, c.p, v, tft ? 1 : 2); n.textContent = v.name; d.append(cv, n); return d; }));
      const worse = on && !before ? h.bad(w, c.p) : 0;
      box.querySelector('.hint')!.textContent = !views.length ? t('Aucun bloc n’écrit encore sur cet écran') : before ? t('Tes pages maintenant') : [size ? `${c.r.done} ${t('textes changés')}${c.r.kept ? `, ${c.r.kept} ${t('sans changement (pas de place, ou taille fixe)')}` : ''}.` : '', worse ? `${worse} ${t('textes resteront difficiles à lire : regarde l’onglet « Lisible » après.')}` : ''].filter(Boolean).join(' ') || t('Choisis des couleurs ou une taille : rien ne change dans ton programme avant « Mettre ».');
      box.querySelector<HTMLButtonElement>('[data-a=go]')!.disabled = !on || !views.length;
    } finally {
      w.dispose();
      Blockly.Events.enable();
    }
  };
  const close = () => box.remove();
  let soon = 0;
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.oninput = (e) => {
    const f = e.target as HTMLInputElement;
    if (!f.dataset.c) return;
    style = { ...style, [f.dataset.c]: f.value }, (colours = true);
    cancelAnimationFrame(soon), (soon = requestAnimationFrame(() => draw()));
  };
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), d = b?.dataset;
    if (e.target === box || d?.a === 'close') return close();
    if (d?.t) {
      style = { ...THEMES[Number(d.t)][1] }, (colours = true);
      box.querySelectorAll<HTMLInputElement>('[data-c]').forEach((i) => (i.value = style[i.dataset.c as keyof Style]));
      box.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    } else if (d?.s) (size = Number(d.s) as typeof size), box.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))), draw();
    else if (d?.a === 'was') {
      const on = b!.classList.toggle('on');
      b!.textContent = t(on ? 'Voir après' : 'Voir avant'), draw(on);
    } else if (d?.a === 'go') {
      close();
      h.apply(() => change(ws).patch);
      h.say(t('Style mis sur toutes les pages. Ctrl+Z pour revenir.'));
    }
  };
  draw();
}
