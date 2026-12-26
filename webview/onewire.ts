/* « Un fil à la fois »: the real wiring, full screen: one wire, both of its ends enlarged, and what is written there. */
import type { CircuitEditor, Circuit, CPart, Wire } from './circuit';
import { UNO } from './circuit';
import { t } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface Todo { kind: 'plug' | 'unplug'; k: string; refs: string[]; names: [string, string]; wire?: Wire }
export interface End { on: string; pin: string; also?: string }

const idOf = (ref: string) => ref.slice(0, ref.indexOf(':')), pinOf = (ref: string) => ref.slice(ref.indexOf(':') + 1);
/** 0: GND, 1: a signal, 2: the power, plugged last. */
const rank = (w: Wire) => {
  const names = [w.a, w.b].map(pinOf);
  if (names.some((n) => /^(GND|C$|COM$|−|-$)/i.test(n))) return 0;
  return names.some((n) => /^(5V|3V3|3\.3V|VCC|VIN|VDD|V\+|\+)/i.test(n)) ? 2 : 1;
};
/** The order a person would follow: what must be unplugged, then part by part, GND first; the wires that bring the power at the end. */
export function inOrder(c: Circuit, unplug: Todo[], plug: Todo[]): Todo[] {
  const at = (x: Todo) => Math.min(...x.refs.map((r) => c.parts.findIndex((p) => p.id === idOf(r))).filter((i) => i >= 0), 999);
  const power = (x: Todo) => (x.wire && rank(x.wire) === 2 ? 1 : 0);
  return [...unplug, ...[...plug].sort((a, b) => power(a) - power(b) || at(a) - at(b) || (a.wire ? rank(a.wire) : 1) - (b.wire ? rank(b.wire) : 1))];
}
/** What is written next to a pin. */
export function endOf(c: Circuit, ref: string, h: { label: (p: CPart) => string; board: string; printed: (pin: string) => { pin: string; also?: string } }): End {
  const p = c.parts.find((x) => x.id === idOf(ref)), pin = pinOf(ref);
  if (!p) return { on: h.board, ...h.printed(pin) };
  if (p.type === 'breadboard') {
    const m = /^(\d+)([a-j]|[tb][pn])/.exec(pin);
    return { on: h.label(p), pin: m ? (m[2].length === 1 ? m[2].toUpperCase() + m[1] : (m[2][1] === 'p' ? '+' : '−') + ' ' + m[1]) : pin };
  }
  const bare = pin.replace(/\.\d+$/, '').replace(/\.[lr]$/, '');
  const LEGS: Record<string, Record<string, string>> = {
    led: { A: t('patte longue (+)'), C: t('patte courte (–)') }, button: { 1: t('patte 1'), 2: t('patte 2') }, resistor: { 1: t('une patte'), 2: t('l’autre patte') }, buzzer: { 1: '−', 2: '+' },
  };
  return { on: h.label(p), pin: LEGS[p.type]?.[bare] ?? bare };
}

export interface WireHost {
  ed: CircuitEditor;
  todo: () => Todo[]; // computed again after each « done »
  end: (ref: string) => End;
  done: (x: Todo) => void;
  finished: () => void;
}
export function openWires(h: WireHost) {
  document.getElementById('onewire')?.remove();
  const start = h.todo(), skipped = new Set<string>(), total = start.length;
  const box = document.createElement('div');
  box.id = 'onewire';
  box.tabIndex = -1;
  document.body.appendChild(box);
  const close = () => (box.remove(), h.finished());
  const undo: Todo[] = [];
  let made = 0;
  const draw = () => {
    const left = h.todo().filter((x) => !skipped.has(x.k)), x = left[0];
    if (!x) {
      box.innerHTML = `<div class="ow-end"><div class="ow-tick">✓</div><h1>${esc(total ? (skipped.size ? t('Il reste des fils passés') : t('Ta carte est câblée')) : t('Rien à changer sur ta vraie carte'))}</h1><p>${esc(skipped.size ? `${skipped.size} ${t('fil(s) passé(s). Tu peux y revenir maintenant.')}` : t('Relis une dernière fois le + et le GND, puis branche l’USB.'))}</p>
        <div class="ow-btns">${skipped.size ? `<button data-a="back">${esc(t('Voir les fils passés'))}</button>` : ''}<button data-a="close" class="primary">${esc(t('Terminé'))}</button></div></div>`;
      box.querySelector<HTMLElement>('.primary')!.focus();
      return;
    }
    const plug = x.kind === 'plug', refs = [...x.refs].sort((a, b) => Number(idOf(a) === UNO) - Number(idOf(b) === UNO)); // the module, then the board
    const ends = refs.map((r) => h.end(r)), title = (i: number) => (idOf(refs[i]) === UNO ? ends[i].pin : `${ends[i].on} : ${ends[i].pin}`);
    box.innerHTML = `<header><span>${esc(t('Un fil à la fois'))}</span><div class="ow-bar" role="progressbar" aria-valuenow="${made}" aria-valuemax="${total}"><i style="width:${(100 * made) / Math.max(1, total)}%"></i></div><b>${Math.min(total, made + 1)} / ${total}</b><button data-a="close">${esc(t('Quitter'))}</button></header>
      <h1>${plug ? esc(t('Branche')) : esc(t('Débranche'))} <span style="--w:${esc(x.wire?.color ?? '#888')}">${esc(title(0))}</span> ${plug ? '→' : '✕'} <span style="--w:${esc(x.wire?.color ?? '#888')}">${esc(title(1))}</span></h1>
      <div class="ow-views">${ends.map((e, i) => `<figure><div class="ow-lens" data-i="${i}"></div><figcaption><small>${esc(e.on)}</small><b>${esc(e.pin)}</b>${e.also ? `<em>${esc(e.also)}</em>` : ''}</figcaption></figure>`).join(`<div class="ow-link${plug ? '' : ' off'}" style="background:${esc(x.wire?.color ?? '#888')}"></div>`)}</div>
      <div class="ow-btns"><button data-a="prev"${undo.length ? '' : ' disabled'}>${esc(t('Revenir'))}</button><button data-a="skip">${esc(t('Passer'))}</button><button data-a="done" class="primary">✓ ${esc(plug ? t('C’est branché') : t('C’est débranché'))}</button></div>`;
    refs.forEach((r, i) => {
      const lens = box.querySelector<HTMLElement>(`.ow-lens[data-i="${i}"]`)!;
      if (!h.ed.lens(lens, r, x.wire?.id)) lens.classList.add('gone'), (lens.textContent = t('Ce composant n’est plus dans le montage.'));
    });
    box.querySelector<HTMLElement>('[data-a=done]')!.focus();
    current = x;
  };
  let current: Todo | undefined;
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close') return close();
    if (a === 'back') return skipped.clear(), draw();
    if (!current) return;
    if (a === 'done') h.done(current), undo.push(current), made++, draw();
    else if (a === 'skip') skipped.add(current.k), draw();
    else if (a === 'prev') {
      const last = undo.pop()!;
      h.done({ ...last, kind: last.kind === 'plug' ? 'unplug' : 'plug' }); // the opposite: it must be done again
      made--;
      draw();
    }
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') box.querySelector<HTMLElement>('[data-a=skip]')?.click();
    if (e.key === 'ArrowLeft') box.querySelector<HTMLElement>('[data-a=prev]:not(:disabled)')?.click();
  };
  draw();
}
