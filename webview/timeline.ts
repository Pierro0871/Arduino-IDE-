/* « Ligne de temps »: the panel under the big picture of the screen studio. One line for each element: the bar says when it is
 * there, the diamonds are its key frames. Every change goes into the blocks (livescreen.ts). */
import { icon } from './icons';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface TimeRow { id: string; name: string; kind: string; on: boolean; spans: [number, number][] | null; blink: boolean; keys: number[] }
export interface TimeState { ms: number; loop: boolean; t: number; playing: boolean; rows: TimeRow[]; fx: [string, string][]; key: { id: string; t: number } | null }
export interface TimeHost {
  t: (s: string) => string;
  state: () => TimeState | null; // null: this page is not animated yet
  start: () => void;
  seek: (t: number) => void;
  play: () => void;
  select: (id: string) => void;
  key: (id: string) => void;
  moveKey: (id: string, from: number, to: number, group: string) => void;
  dropKey: (id: string, t: number) => void;
  span: (id: string, a: number, b: number, group: string) => void;
  fx: (id: string, name: string) => void;
  clean: (id: string) => void;
  set: (o: { ms?: number; loop?: boolean }) => void;
}
export const secs = (ms: number) => (ms / 1000).toFixed(2).replace(/0$/, '').replace('.', ',') + ' s';
export const SNAP = 50;

export function timeline(el: HTMLElement, h: TimeHost) {
  const t = h.t;
  let picked: { id: string; t: number } | null = null, last = '';
  const pct = (x: number, ms: number) => `${Math.max(0, Math.min(100, (x / ms) * 100))}%`;
  const draw = () => {
    const s = h.state();
    if (!s) {
      last = '';
      el.innerHTML = `<div class="tm-none"><b>${esc(t('Cette page ne bouge pas encore.'))}</b><p class="hint">${esc(t('Anime-la : place le trait bleu à un moment, déplace un élément sur l’écran, et il ira tout seul d’une place à l’autre. La page est alors redessinée sans arrêt, et la pause écrite juste après elle est enlevée.'))}</p><button data-tm="start" class="primary">${icon('anim', 16)} ${esc(t('Animer cette page'))}</button></div>`;
      return;
    }
    const on = s.rows.find((r) => r.on), every = [250, 500, 1000, 2000, 5000, 10000, 30000].find((x) => s.ms / x <= 12) ?? 60000;
    const marks = Array.from({ length: Math.floor(s.ms / every) + 1 }, (_, i) => `<i style="left:${pct(i * every, s.ms)}">${String((i * every) / 1000).replace('.', ',')}</i>`).join('');
    const html = `<div class="tm-top"><button data-tm="first" title="${esc(t('Revenir au début'))}">${icon('undo', 15)}</button><button data-tm="play" title="${esc(t('Jouer (Espace)'))}">${icon(s.playing ? 'pause' : 'play', 15)}</button><b class="tm-now">${secs(s.t)}</b>
      <label>${esc(t('Durée'))} <input data-tm="ms" type="number" min="0.1" max="300" step="0.1" value="${s.ms / 1000}"> s</label><select data-tm="loop" title="${esc(t('En boucle : le programme continue. Une fois : il attend la fin.'))}"><option value="1"${s.loop ? ' selected' : ''}>${esc(t('en boucle'))}</option><option value="0"${s.loop ? '' : ' selected'}>${esc(t('une fois'))}</option></select>
      <span class="tm-sep"></span>${on ? `<button data-tm="key" title="${esc(t('Garde la place de l’élément à ce moment'))}">◆ ${esc(t('Image clé'))}</button><select data-tm="fx"><option value="">✨ ${esc(t('Effet tout prêt…'))}</option>${s.fx.map(([v, l]) => `<option value="${v}">${esc(t(l))}</option>`).join('')}</select>${on.keys.length || on.spans ? `<button data-tm="clean">${esc(t('Enlever l’animation'))}</button>` : ''}` : `<span class="hint">${esc(t('Choisis un élément, place le trait bleu, puis déplace l’élément.'))}</span>`}</div>
      <div class="tm-body"><div class="tm-row tm-ruler"><span></span><div class="tm-track">${marks}</div></div>${s.rows.map((r) => `<div class="tm-row${r.on ? ' cur' : ''}" data-id="${esc(r.id)}"><span title="${esc(r.name)}">${r.kind} ${esc(r.name)}</span><div class="tm-track">${(r.spans ?? [[0, s.ms]]).map(([a, b]) => `<div class="tm-bar${r.blink ? ' blink' : ''}" style="left:${pct(a, s.ms)};width:${pct(b - a, s.ms)}"><u data-e="a"></u><u data-e="b"></u></div>`).join('')}${r.keys.map((k) => `<em data-k="${k}" class="${picked?.id === r.id && picked.t === k ? 'sel' : ''}" style="left:${pct(k, s.ms)}" title="${secs(k)}"></em>`).join('')}</div></div>`).join('')}<div class="tm-line"><div class="tm-head" style="left:${pct(s.t, s.ms)}"></div></div></div>`;
    if (html === last || (el.contains(document.activeElement) && document.activeElement?.matches('input'))) return;
    const y = el.querySelector('.tm-body')?.scrollTop ?? 0;
    el.innerHTML = last = html;
    el.querySelector('.tm-body')!.scrollTop = y;
  };
  /** Only the blue line and the clock: while it plays. */
  const tick = (now: number, ms: number) => {
    const b = el.querySelector<HTMLElement>('.tm-head'), n = el.querySelector('.tm-now');
    if (b) b.style.left = pct(now, ms);
    if (n) n.textContent = secs(now);
    last = '';
  };
  const timeAt = (x: number, ms: number) => {
    const r = el.querySelector('.tm-ruler .tm-track')!.getBoundingClientRect();
    return Math.max(0, Math.min(ms, Math.round((((x - r.left) / r.width) * ms) / SNAP) * SNAP));
  };
  el.addEventListener('pointerdown', (e) => {
    const x = e.target as HTMLElement, s = h.state(), track = x.closest('.tm-track');
    if (!s || e.button || !x.closest('.tm-body')) return;
    e.preventDefault();
    const id = x.closest<HTMLElement>('.tm-row')?.dataset.id, group = 'tm' + Date.now(), edge = x.dataset.e, r = s.rows.find((q) => q.id === id);
    let k = x.dataset.k ? Number(x.dataset.k) : null, move: ((m: PointerEvent) => void) | null = null;
    picked = k !== null && id ? { id, t: k } : null;
    if (id) h.select(id);
    if (k !== null && id) {
      h.seek(k);
      move = (m) => {
        const to = timeAt(m.clientX, s.ms);
        if (to === k || h.state()?.rows.find((q) => q.id === id)?.keys.includes(to)) return;
        h.moveKey(id, k!, to, group);
        picked = { id, t: (k = to) };
        h.seek(to);
      };
    } else if (edge && r) {
      let [a, b] = r.spans?.[0] ?? [0, s.ms];
      move = (m) => {
        const to = timeAt(m.clientX, s.ms);
        edge === 'a' ? (a = Math.min(to, b - SNAP)) : (b = Math.max(to, a + SNAP));
        h.span(id!, a, b, group);
      };
    } else if (track) {
      h.seek(timeAt(e.clientX, s.ms));
      move = (m) => h.seek(timeAt(m.clientX, s.ms));
    }
    if (!move) return;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = move;
    el.onpointerup = el.onpointercancel = () => (el.onpointermove = el.onpointerup = el.onpointercancel = null);
  });
  el.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.tm, id = h.state()?.rows.find((r) => r.on)?.id;
    if (a === 'start') h.start();
    else if (a === 'play') h.play();
    else if (a === 'first') h.seek(0);
    else if (a === 'key' && id) h.key(id);
    else if (a === 'clean' && id) h.clean(id);
  });
  el.addEventListener('change', (e) => {
    const f = e.target as HTMLInputElement, a = f.dataset.tm, id = h.state()?.rows.find((r) => r.on)?.id, v = f.value;
    f.blur();
    if (a === 'ms' && Number(v) > 0) h.set({ ms: Math.round(Math.max(0.1, Math.min(300, Number(v))) * 100) * 10 });
    else if (a === 'loop') h.set({ loop: v === '1' });
    else if (a === 'fx' && id && v) h.fx(id, v);
  });
  el.addEventListener('keydown', (e) => (e.target as HTMLElement).matches('input') && (e.stopPropagation(), e.key === 'Enter' && (e.target as HTMLElement).blur()));
  return { draw, tick, dropPicked: () => { if (!picked) return false; h.dropKey(picked.id, picked.t); picked = null; return true; }, forget: () => (picked = null) };
}
