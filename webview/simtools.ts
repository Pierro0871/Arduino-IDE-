/* Two helpers of the simulator: sensors that follow a curve, and scenarios (what the user did, replayed at the same instants). */
import { t } from './i18n';
import type { CPart } from './circuit';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/* ---------------- Curves ---------------- */
/** Values at regular instants over dur seconds; between two of them, a straight line. */
export interface Curve {
  dur: number;
  loop: boolean;
  v: number[];
}
export interface Range {
  key: 'sensor' | 'sensor2' | 'pot';
  label: string;
  min: number;
  max: number;
}
const N = 60; // points of a curve

export function curveAt(c: Curve, seconds: number): number {
  const n = c.v.length - 1;
  let x = c.dur > 0 ? seconds / c.dur : 1;
  x = c.loop ? x % 1 : Math.min(1, x);
  const i = Math.min(n - 1, Math.floor(x * n));
  const k = x * n - i;
  return c.v[i] + (c.v[i + 1] - c.v[i]) * k;
}
/** The shape of a ready-made curve, from 0 to 1. */
const SHAPES: [string, string, (x: number) => number][] = [
  ['jour', 'Jour et nuit', (x) => 0.5 - 0.5 * Math.cos(2 * Math.PI * x)],
  ['monte', 'Monte', (x) => x],
  ['baisse', 'Baisse', (x) => 1 - x],
  ['marche', 'D’un coup', (x) => (x < 0.5 ? 0.1 : 0.9)],
  ['vagues', 'Vagues', (x) => 0.5 + 0.4 * Math.sin(2 * Math.PI * 4 * x)],
  ['pics', 'Pics', (x) => ((x * 4) % 1 > 0.8 ? 0.95 : 0.1)],
];
export const shape = (id: string, min: number, max: number): number[] => {
  const f = SHAPES.find((s) => s[0] === id)![2];
  return Array.from({ length: N + 1 }, (_, i) => min + (max - min) * f(i / N));
};

/** The window where the curve is drawn with the mouse. done(null): no curve. */
export function curveDialog(name: string, ranges: Range[], part: CPart, done: () => void) {
  document.getElementById('curve-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'curve-dlg';
  box.className = 'modal-dlg';
  document.body.appendChild(box);
  const cur: Record<string, Curve | undefined> = JSON.parse(JSON.stringify(part.curves ?? {}));
  let r = ranges[0];
  const get = () => (cur[r.key] ??= { dur: 20, loop: true, v: shape('jour', r.min, r.max) });
  get();
  const W = 620, H = 260, L = 46, B = 24;
  const render = () => {
    const c = get();
    box.innerHTML = `<div class="dr-panel curve-panel"><div class="dr-head"><b>📈 ${esc(name)} : ${esc(t('bouge tout seul'))}</b><button data-a="close">${esc(t('Annuler'))}</button></div>
      <p class="hint">${esc(t('Dessine la courbe avec la souris, ou pars d’une forme. Pendant la simulation, le capteur la suit.'))}</p>
      ${ranges.length > 1 ? `<div class="insp-row">${ranges.map((x) => `<button data-key="${x.key}" class="${x === r ? 'primary' : ''}">${esc(t(x.label))}</button>`).join('')}</div>` : ''}
      <div class="insp-row">${SHAPES.map(([id, l]) => `<button data-shape="${id}">${esc(t(l))}</button>`).join('')}</div>
      <canvas width="${W * 2}" height="${H * 2}" style="width:100%;aspect-ratio:${W}/${H}"></canvas>
      <div class="insp-row"><label>${esc(t('Durée'))} <input id="cv-dur" type="number" min="1" max="3600" value="${c.dur}"> s</label>
      <label><input type="checkbox" id="cv-loop"${c.loop ? ' checked' : ''}> ${esc(t('recommencer sans fin'))}</label></div>
      <div class="insp-row"><button data-a="ok" class="primary">${esc(t('Utiliser cette courbe'))}</button>${part.curves ? `<button data-a="del" class="danger">${esc(t('Enlever la courbe'))}</button>` : ''}</div></div>`;
    draw();
    const cv = box.querySelector('canvas')!;
    let last: [number, number] | null = null;
    const at = (e: PointerEvent): [number, number] => {
      const b = cv.getBoundingClientRect();
      const x = (((e.clientX - b.left) / b.width) * W - L) / (W - L - 8);
      const y = 1 - (((e.clientY - b.top) / b.height) * H - 8) / (H - B - 8);
      return [Math.max(0, Math.min(1, x)) * N, r.min + Math.max(0, Math.min(1, y)) * (r.max - r.min)];
    };
    const stroke = (e: PointerEvent) => {
      const p = at(e);
      const from = last ?? p;
      const [a, b] = from[0] <= p[0] ? [from, p] : [p, from];
      for (let i = Math.round(a[0]); i <= Math.round(b[0]); i++) c.v[i] = b[0] - a[0] < 0.01 ? p[1] : a[1] + ((b[1] - a[1]) * Math.max(0, Math.min(1, (i - a[0]) / (b[0] - a[0]))));
      last = p;
      draw();
    };
    cv.onpointerdown = (e) => (cv.setPointerCapture(e.pointerId), stroke(e));
    cv.onpointermove = (e) => last && stroke(e);
    cv.onpointerup = cv.onpointercancel = () => (last = null);
  };
  const draw = () => {
    const g = box.querySelector('canvas')!.getContext('2d')!;
    const c = get();
    const st = getComputedStyle(box.querySelector('.dr-panel')!);
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, W, H);
    g.font = '11px sans-serif';
    g.fillStyle = st.color;
    g.strokeStyle = 'rgba(128,128,128,.35)';
    const y = (v: number) => 8 + (1 - (v - r.min) / (r.max - r.min)) * (H - B - 8);
    const x = (k: number) => L + k * (W - L - 8);
    for (let i = 0; i <= 4; i++) {
      const v = r.min + ((r.max - r.min) * i) / 4;
      g.beginPath(), g.moveTo(L, y(v)), g.lineTo(W - 8, y(v)), g.stroke();
      g.textAlign = 'right';
      g.fillText(String(Math.round(v)), L - 6, y(v) + 4);
      g.textAlign = i === 4 ? 'right' : i ? 'center' : 'left';
      g.fillText(((c.dur * i) / 4).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' s', x(i / 4), H - 6);
    }
    g.strokeStyle = '#4a9eff';
    g.lineWidth = 2.5;
    g.beginPath();
    c.v.forEach((v, i) => (i ? g.lineTo(x(i / N), y(v)) : g.moveTo(x(0), y(v))));
    g.stroke();
    g.lineWidth = 1;
  };
  const close = () => (box.remove(), document.removeEventListener('keydown', esc_, true));
  const esc_ = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), close());
  document.addEventListener('keydown', esc_, true);
  box.oninput = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'cv-dur') get().dur = Math.max(1, Math.min(3600, Number(el.value) || 20)), draw();
    if (el.id === 'cv-loop') get().loop = el.checked;
  };
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.shape) (get().v = shape(b.dataset.shape, r.min, r.max)), draw();
    else if (b.dataset.key) (r = ranges.find((x) => x.key === b.dataset.key)!), render();
    else if (b.dataset.a === 'close') close();
    else {
      if (b.dataset.a === 'ok') part.curves = cur as CPart['curves'];
      else delete part.curves;
      close();
      done();
    }
  };
  render();
}

/* ---------------- Scenarios ---------------- */
/** c: instant, in clock cycles of the board. k: event of the element, change of a value, or special input. */
export interface ScEvent {
  c: number;
  p: string; // id of the part ('serial': typed in the serial monitor)
  k: 'ev' | 'set' | 'raw';
  n?: string; // name of the event
  r?: 1; // on the remote control, not on the receiver
  d?: any;
}
export interface Scenario {
  id: string;
  name: string;
  dur: number; // cycles
  seed: number;
  init: Record<string, Record<string, any>>;
  ev: ScEvent[];
  serial: string;
}
export const SC_EVENTS = ['button-press', 'button-release', 'rotate-cw', 'rotate-ccw', 'mpu-shake', 'bt-send', 'rfid-badge'];

/** Always the same « random » numbers for a given seed. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** First line that differs between two texts of the serial monitor (null: same). The last line may be cut. */
export function firstDiff(before: string, now: string): { line: number; before: string; now: string } | null {
  const a = before.replace(/\r/g, '').split('\n'), b = now.replace(/\r/g, '').split('\n');
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) continue;
    const last = i >= Math.min(a.length, b.length) - 1;
    if (last && ((a[i] ?? '').startsWith(b[i] ?? '') || (b[i] ?? '').startsWith(a[i] ?? '')) && Math.abs(a.length - b.length) <= 1) return null;
    return { line: i + 1, before: a[i] ?? '', now: b[i] ?? '' };
  }
  return null;
}

export function scenarioDialog(o: {
  list: Scenario[];
  results: Map<string, string>;
  notes: string[];
  record(): void;
  play(s: Scenario): void;
  changed(): void;
}) {
  document.getElementById('scn-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'scn-dlg';
  box.className = 'modal-dlg';
  document.body.appendChild(box);
  const secs = (c: number) => (c / 16e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' s';
  const render = () => {
    box.innerHTML = `<div class="dr-panel share-panel"><div class="dr-head"><b>⏺ ${esc(t('Scénarios'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      <p class="hint">${esc(t('Enregistre tes appuis et tes réglages de capteurs pendant une simulation. Rejoue-les ensuite, exactement aux mêmes instants, même après avoir changé le programme.'))}</p>
      <div class="insp-row"><button data-a="rec" class="primary">⏺ ${esc(t('Enregistrer un scénario'))}</button></div>
      ${o.notes.map((n) => `<p class="hint">⚠ ${esc(n)}</p>`).join('')}
      ${o.list.map((s) => `<div class="sc-item" data-id="${esc(s.id)}"><input data-a="name" value="${esc(s.name)}" maxlength="40" aria-label="${esc(t('Nom'))}"><span class="hint">${secs(s.dur)} · ${s.ev.length} ${esc(t('actions'))}</span><button data-a="play" class="primary">▶ ${esc(t('Rejouer'))}</button><button data-a="del" title="${esc(t('Supprimer'))}">🗑</button>${o.results.has(s.id) ? `<div class="sc-res">${o.results.get(s.id)}</div>` : ''}</div>`).join('') || `<p>${esc(t('Pas encore de scénario.'))}</p>`}</div>`;
  };
  render();
  box.oninput = (e) => {
    const el = e.target as HTMLInputElement;
    const s = o.list.find((x) => x.id === el.closest<HTMLElement>('.sc-item')?.dataset.id);
    if (s && el.value.trim()) (s.name = el.value.trim()), o.changed();
  };
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button[data-a]');
    if (!el) return;
    const s = o.list.find((x) => x.id === el.closest<HTMLElement>('.sc-item')?.dataset.id);
    if (el.dataset.a === 'del' && s) return o.list.splice(o.list.indexOf(s), 1), o.changed(), render();
    box.remove();
    if (el.dataset.a === 'rec') o.record();
    else if (el.dataset.a === 'play' && s) o.play(s);
  };
}
export const diffHtml = (d: ReturnType<typeof firstDiff>, had: boolean) =>
  !had ? esc(t('Rejoué jusqu’au bout.'))
  : !d ? '✅ ' + esc(t('Le moniteur série affiche la même chose que pendant l’enregistrement.'))
  : `⚠ ${esc(t('Le moniteur série change à la ligne'))} ${d.line} : <s>${esc(d.before || '—')}</s> → <b>${esc(d.now || '—')}</b>`;
