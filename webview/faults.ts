/* « Pannes à essayer »: while the simulation runs, a wire is unplugged, a part taken away or a measure falsified, to see what the program does.
 * Nothing changes in the project. */
import { UNO, analyze, partLabel, sensorRanges, splitRef, type CPart, type Circuit, type CircuitEditor, type SimMap } from './circuit';
import { t } from './i18n';
import { icon } from './icons';
import type { AVRRunner } from './simulator';

type Need = { pins: Set<number>; ch: Set<number> };
/** The pins and the analog inputs that each part uses. */
function needs(sim: SimMap): Map<string, Need> {
  const out = new Map<string, Need>();
  for (const list of Object.values(sim) as { id: string; [k: string]: any }[][]) for (const x of list) {
    const n = out.get(x.id) ?? { pins: new Set(), ch: new Set() };
    for (const k of ['pin', 'trig', 'echo', 'data', 'clock', 'latch', 'r', 'g', 'b']) if (typeof x[k] === 'number') n.pins.add(x[k]);
    for (const p of Object.values(x.pins ?? {}) as number[]) if (typeof p === 'number') n.pins.add(p);
    if (typeof x.channel === 'number' && x.powered !== false) n.ch.add(x.channel);
    out.set(x.id, n);
  }
  return out;
}
export interface Cut { pins: Set<number>; ch: Set<number>; i2c: Set<number>; dead: Set<string> }
/** What the board no longer sees when these wires and these parts are missing. */
export function cutOf(c: Circuit, wires: Set<string>, parts: Set<string>, addr: (p: CPart) => number | null): Cut {
  const quiet = (x: Circuit) => needs(analyze(x, null).sim);
  const was = quiet(c), left = c.parts.filter((p) => !parts.has(p.id)), on = (ref: string) => !parts.has(splitRef(ref)[0]);
  const now = quiet({ ...c, parts: left, wires: c.wires.filter((w) => !wires.has(w.id) && on(w.a) && on(w.b)), links: c.links?.filter(([a, b]) => on(a) && on(b)) });
  const cut: Cut = { pins: new Set(), ch: new Set(), i2c: new Set(), dead: new Set() }, alive = { pins: new Set<number>(), ch: new Set<number>() };
  for (const n of now.values()) n.pins.forEach((x) => alive.pins.add(x)), n.ch.forEach((x) => alive.ch.add(x));
  for (const [id, n] of was) {
    const m = now.get(id);
    if (!m) cut.dead.add(id);
    for (const k of ['pins', 'ch'] as const) for (const x of n[k]) if (!m?.[k].has(x) && !alive[k].has(x)) cut[k].add(x);
    if (!m) { const p = c.parts.find((x) => x.id === id), a = p && addr(p); if (a) cut.i2c.add(a); }
  }
  // two parts at the same address: the other one still answers
  for (const p of left) if (now.has(p.id)) { const a = addr(p); if (a) cut.i2c.delete(a); }
  return cut;
}

export type Lie = 'max' | 'min' | 'stuck' | 'mad';
const LIES: [Lie, string][] = [['max', 'Au maximum'], ['min', 'Au minimum'], ['stuck', 'Bloquée'], ['mad', 'Folle']];
export interface FaultHost {
  ed: CircuitEditor;
  runner(): AVRRunner | null;
  addr(p: CPart): number | null;
  reading(p: CPart): Record<string, any> | null;
  setReading(id: string, o: Record<string, any>): void;
  start(): void;
  esc(s: string): string;
}
let h: FaultHost;
const wires = new Set<string>(), parts = new Set<string>(), lies = new Map<string, { how: Lie; back: Record<string, any>; next: number }>();
let box: HTMLElement | null = null, last = '';
export const initFaults = (host: FaultHost) => (h = host);
export const faultsOn = () => !!box;
const any = () => wires.size + parts.size + lies.size;

/** What a missing thing does for real, and how a program protects itself. */
function advice(p: CPart): [string, string] {
  const k = p.type as string;
  if (['lcd', 'oled', 'ht16k33', 'pca9685'].includes(k)) return ['La carte lui parle dans le vide : le programme continue, mais il ralentit ou n’affiche plus rien.', 'Rebranché, un écran reste souvent vide : il faut redémarrer la carte.'];
  if (['dht', 'ds18b20', 'temp', 'light', 'soil', 'sound', 'gas', 'flame', 'pot', 'joystick', 'slide', 'mpu', 'bmp280', 'hx711'].includes(k)) return ['Le programme lit n’importe quoi, ou toujours la même valeur.', 'Ajoute un « si » : une mesure impossible (trop grande, trop petite) ne doit rien déclencher.'];
  if (k === 'ultrasonic') return ['L’écho ne revient jamais : la distance vaut 0.', 'Ajoute un « si distance > 0 » avant de t’en servir.'];
  if (['button', 'pir', 'encoder', 'keypad', 'ir', 'rfid', 'touch'].includes(k)) return ['La carte ne sent plus l’appui, ou en invente si l’entrée flotte.', 'Utilise l’entrée avec résistance interne (INPUT_PULLUP) : débranchée, elle reste calme.'];
  return ['Il ne réagit plus, mais le programme ne le sait pas : il continue comme avant.', 'Si c’est important (moteur, chauffage), prévois un capteur qui vérifie.'];
}
/** After each change: the board, the drawing, the list. */
function apply() {
  const r = h.runner(), c = h.ed.circuit;
  const cut = cutOf(c, wires, parts, h.addr);
  if (r) r.unplug(cut.pins, cut.ch, cut.i2c);
  h.ed.unplugged = wires.size || parts.size ? { wires: new Set([...wires, ...c.wires.filter((w) => [w.a, w.b].some((x) => parts.has(splitRef(x)[0]))).map((w) => w.id)]), parts: new Set(parts), dead: cut.dead } : null;
  h.ed.markUnplugged();
  draw();
}
/** Each picture: the false measures. */
export function faultTick() {
  const now = performance.now();
  for (const [id, l] of lies) {
    const p = h.ed.circuit.parts.find((x) => x.id === id);
    if (!p || now < l.next) continue;
    l.next = now + (l.how === 'mad' ? 350 : 120);
    const o: Record<string, any> = {};
    for (const { key, min, max } of sensorRanges(p)) {
      const k = key === 'pot' ? 'value' : key;
      o[k] = l.how === 'max' ? max : l.how === 'min' ? min : l.how === 'stuck' ? l.back[k] : Math.round((min + Math.random() * (max - min)) * 10) / 10;
    }
    h.setReading(id, o);
  }
}
const unlie = (id: string) => { const l = lies.get(id); if (l) lies.delete(id), h.setReading(id, l.back); };
export function toggleWire(id: string) {
  if (!wires.delete(id)) wires.add(id);
  const w = h.ed.circuit.wires.find((x) => x.id === id), p = w && h.ed.circuit.parts.find((x) => [w.a, w.b].some((r) => splitRef(r)[0] === x.id && x.type !== 'breadboard'));
  if (p) last = p.id;
  apply();
}
/** The simulation stops, or the window closes: all is as before. */
export function faultsEnd(close = false) {
  for (const id of [...lies.keys()]) unlie(id);
  wires.clear(), parts.clear(), (last = '');
  if (close) box?.remove(), (box = null), document.body.classList.remove('fl-on');
  if (h) apply();
}
function draw() {
  if (!box) return;
  const e = h.esc, c = h.ed.circuit, run = !!h.runner(), used = c.parts.filter((p) => !['breadboard', 'resistor', 'alim'].includes(p.type));
  const name = (ref: string) => { const [id, pin] = splitRef(ref), p = c.parts.find((x) => x.id === id); return id === UNO ? pin.replace(/\.\d$/, '') : `${p ? partLabel(c, p) : '?'} ${pin.replace(/\.[lr]$/, '')}`; };
  const at = box.querySelector('.fl-list')?.scrollTop ?? 0, tip = c.parts.find((x) => x.id === last), said = tip && (parts.has(tip.id) || h.ed.unplugged?.dead.has(tip.id) || wires.size) ? advice(tip) : null;
  box.innerHTML = `<div class="dr-head"><b>${e(t('Pannes à essayer'))}</b><button data-a="close" title="${e(t('Fermer'))}" aria-label="${e(t('Fermer'))}">✕</button></div>
    ${run ? `<p class="hint">${e(t('Clique sur un fil du montage pour le débrancher, encore une fois pour le remettre. Ton projet ne change pas.'))}</p>` : `<p class="hint">${e(t('Lance la simulation, puis casse ce que tu veux : le programme continue de tourner et tu vois sa réaction.'))}</p><button data-a="run" class="primary">${icon('play')} ${e(t('Lancer'))}</button>`}
    <div class="fl-list">${used.map((p) => {
      const off = parts.has(p.id), dead = h.ed.unplugged?.dead.has(p.id), lie = lies.get(p.id)?.how, can = sensorRanges(p).length > 0;
      return `<div class="fl-row${off || dead ? ' off' : ''}"><span class="fl-n">${e(partLabel(c, p))}${dead && !off ? ` <em>${e(t('ne répond plus'))}</em>` : ''}</span>
        <button data-part="${e(p.id)}" aria-pressed="${off}"${run ? '' : ' disabled'}>${e(t(off ? 'Remettre' : 'Enlever'))}</button>
        ${can ? `<label class="fl-m">${e(t('Mesure'))} <select data-lie="${e(p.id)}"${run && !off ? '' : ' disabled'}><option value="">${e(t('Vraie'))}</option>${LIES.map(([v, n]) => `<option value="${v}"${lie === v ? ' selected' : ''}>${e(t(n))}</option>`).join('')}</select></label>` : ''}</div>`;
    }).join('') || `<p class="hint">${e(t('Ajoute d’abord des composants au montage.'))}</p>`}</div>
    ${wires.size ? `<div class="fl-w"><b>${e(t('Fils débranchés'))}</b>${c.wires.filter((w) => wires.has(w.id)).map((w) => `<button data-wire="${e(w.id)}" title="${e(t('Rebrancher ce fil'))}"><i style="background:${e(w.color)}"></i>${e(name(w.a))} → ${e(name(w.b))} ✕</button>`).join('')}</div>` : ''}
    ${said ? `<div class="fl-tip" role="status"><b>${e(partLabel(c, tip!))}</b><p>${e(t(said[0]))}</p><p>${icon('help')} ${e(t(said[1]))}</p></div>` : ''}
    ${any() ? `<button data-a="all">${e(t('Tout réparer'))}</button>` : ''}`;
  box.querySelector('.fl-list')!.scrollTop = at;
}
export function faultsPanel() {
  if (box) return faultsEnd(true);
  box = document.createElement('div');
  box.id = 'fl-dlg';
  box.className = 'dr-panel';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('Pannes à essayer'));
  document.body.append(box);
  document.body.classList.add('fl-on');
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') faultsEnd(true); });
  box.addEventListener('change', (e) => {
    const s = e.target as HTMLSelectElement, id = s.dataset.lie, p = h.ed.circuit.parts.find((x) => x.id === id);
    if (!id || !p) return;
    unlie(id);
    if (s.value) lies.set(id, { how: s.value as Lie, back: { ...h.reading(p) }, next: 0 });
    last = id;
    draw();
    box?.querySelector<HTMLElement>(`[data-lie="${CSS.escape(id)}"]`)?.focus();
  });
  box.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    const { a, part, wire } = b.dataset;
    if (a === 'close') return faultsEnd(true);
    if (a === 'run') return h.start();
    if (a === 'all') return faultsEnd();
    if (wire) return toggleWire(wire);
    if (part) {
      if (!parts.delete(part)) parts.add(part), unlie(part);
      last = part;
      apply();
      box?.querySelector<HTMLElement>(`[data-part="${CSS.escape(part)}"]`)?.focus();
    }
  });
  draw();
  box.querySelector<HTMLElement>('button')?.focus();
}
/** The simulation has just started. */
export const faultsStart = () => { if (box) apply(); };
