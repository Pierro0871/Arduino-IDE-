/* « Avant / après »: two versions of the program played with the same presses, then shown side by side with one time bar. */
import { t } from './i18n';
import { CircuitEditor, UNO, type CPart, type Circuit } from './circuit';
import { board } from './boards';
import type { Rewind } from './rewind';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const sec = (n: number) => n.toFixed(1).replace('.', ',');
export interface Span { part: string; from: number; to: number }

/** What each part looked like, and since when. Tiny changes (a light that trembles) do not count. */
function looks(rw: Rewind, ids: string[]) {
  const now = new Map(ids.map((id) => [id, new Map<string, string>()])), out = new Map(ids.map((id) => [id, [] as { at: number; look: string }[]]));
  const flat = (v: any): string => (typeof v === 'number' ? String(Math.round(v * 5) / 5) : typeof v === 'string' ? v.replace(/-?\d+\.\d+/g, (x) => String(Math.round(Number(x) * 5) / 5)) : v && typeof v === 'object' ? hash(v) : String(v));
  rw.each((at, d) => {
    const moved = new Set<string>();
    for (const [k, v] of d) {
      const id = /^[^@/.~:#=]+/.exec(k)?.[0] ?? '';
      if (!now.has(id) || /\.(ledTX|ledRX|ledPower)$/.test(k)) continue;
      const s = flat(v), m = now.get(id)!;
      if (m.get(k) !== s) m.set(k, s), moved.add(id);
    }
    for (const id of moved) out.get(id)!.push({ at, look: [...now.get(id)!].map(([k, v]) => k + v).sort().join('|') });
  });
  return out;
}
const hash = (a: ArrayLike<number>) => { let h = 0; for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + (a[i] | 0)) | 0; return `${a.length}:${h}`; };
const lookAt = (l: { at: number; look: string }[], at: number) => { let r = l[0]?.look ?? ''; for (const x of l) { if (x.at > at) break; r = x.look; } return r; };

/** When the parts did not show the same thing in the two runs, for more than a quarter of a second. */
export function differences(a: Rewind, b: Rewind, ids: string[]): Span[] {
  const A = looks(a, ids), B = looks(b, ids), end = Math.min(a.time(a.length - 1), b.time(b.length - 1)), out: Span[] = [];
  for (const id of ids) {
    let from = -1;
    for (let x = 0.1; ; x += 0.1) {
      const last = x > end, not = !last && lookAt(A.get(id)!, x) !== lookAt(B.get(id)!, x);
      if (not && from < 0) from = x;
      if (!not && from >= 0) {
        if (x - from > 0.25) {
          const was = out[out.length - 1];
          if (was?.part === id && from - was.to < 0.6) was.to = x; // the same difference, that blinks
          else out.push({ part: id, from, to: Math.min(x, end) });
        }
        from = -1;
      }
      if (last) break;
    }
  }
  return out.sort((x, y) => x.from - y.from);
}

export interface Result { names: [string, string]; rw: [Rewind, Rewind]; serial: [string, string]; circuit: Circuit; label: (p: CPart) => string; wires: string; note: string }
export async function resultDialog(o: Result, again: () => void) {
  document.getElementById('ba-dlg')?.remove();
  const parts = o.circuit.parts.filter((p) => !['resistor', 'breadboard'].includes(p.type)), ids = [UNO, ...parts.map((p) => p.id)];
  const spans = differences(o.rw[0], o.rw[1], ids), end = Math.max(...o.rw.map((r) => r.time(r.length - 1)));
  const name = (id: string) => (id === UNO ? t('LED L de la carte') : o.label(parts.find((p) => p.id === id)!));
  const talk = o.serial[0] !== o.serial[1];
  const box = document.createElement('div');
  box.id = 'ba-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel ba-panel"><div class="dr-head"><b>${esc(t('Avant / après'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${o.note ? `<p class="hint">${esc(o.note)}</p>` : ''}
    <div class="ba-two">${o.names.map((n, k) => `<div><b>${esc(t(k ? 'Après' : 'Avant'))}</b> <small>${esc(n)}</small><div class="ba-view" data-k="${k}"></div></div>`).join('')}</div>
    <div class="ba-bar"><button data-a="play" title="${esc(t('Jouer'))}">▶</button><div class="ba-line"><div class="ba-marks">${spans.map((s) => `<i style="left:${(s.from / end) * 100}%;width:${Math.max(0.6, ((s.to - s.from) / end) * 100)}%"></i>`).join('')}</div><input type="range" min="0" max="${end}" step="0.05" value="${spans[0] ? Math.min(end, spans[0].from + 0.15) : end}" aria-label="${esc(t('Moment'))}"></div><b class="ba-at"></b></div>
    <div class="ba-diffs">${spans.length ? spans.slice(0, 30).map((s) => `<button data-at="${s.from + 0.15}">${esc(name(s.part))} <small>${sec(s.from)} → ${sec(s.to)} s</small></button>`).join('') : `<p>✔ ${esc(t('Les composants ont fait exactement la même chose.'))}</p>`}</div>
    ${talk ? `<details><summary>${esc(t('Le moniteur série n’a pas dit la même chose'))}</summary><div class="ba-two">${o.serial.map((s) => `<pre>${esc(s.slice(0, 4000)) || '–'}</pre>`).join('')}</div></details>` : ''}
    <div class="insp-row"><button data-a="again">${esc(t('Comparer autre chose'))}</button></div></div>`;
  document.body.appendChild(box);
  // two copies of the circuit
  const x0 = Math.min(0, ...parts.map((p) => p.x)) - 20, y0 = Math.min(0, ...parts.map((p) => p.y)) - 20;
  const views = o.rw.map((rw, k) => {
    const host = box.querySelector<HTMLElement>(`.ba-view[data-k="${k}"]`)!, world = document.createElement('div'), els: [string, HTMLElement][] = [];
    world.className = 'world';
    const layer = document.createElement('div');
    layer.className = 'part-layer';
    for (const p of [{ id: UNO, x: 0, y: 0 } as CPart, ...o.circuit.parts]) {
      const el = p.id === UNO ? document.createElement(board.tag) : CircuitEditor.pictureOf(p), wrap = document.createElement('div');
      if (p.id !== UNO && p.color) el.setAttribute('color', p.color);
      if (p.type === 'resistor') el.setAttribute('value', String(p.value ?? 220));
      wrap.className = 'cpart';
      wrap.dataset.part = p.id;
      wrap.appendChild(el);
      // placed and turned like the real one
      const real = document.querySelector<HTMLElement>(`#stage .cpart[data-id="${p.id}"]`);
      wrap.style.cssText = real?.style.cssText ?? `left:${p.x}px;top:${p.y}px`;
      if (real?.firstElementChild instanceof HTMLElement) el.style.cssText = real.firstElementChild.style.cssText;
      p.type === 'breadboard' ? layer.prepend(wrap) : layer.appendChild(wrap);
      els.push([p.id, el]);
    }
    world.appendChild(layer);
    world.insertAdjacentHTML('beforeend', `<svg class="wires" width="1" height="1">${o.wires}</svg>`);
    host.appendChild(world);
    return { rw, els, host, world, layer };
  });
  await Promise.all(views.flatMap((v) => v.els.map(([, el]) => (el as any).updateComplete)));
  await new Promise(requestAnimationFrame);
  for (const v of views) {
    let w = 0, h = 0;
    for (const c of Array.from(v.layer.children) as HTMLElement[]) (w = Math.max(w, c.offsetLeft + c.offsetWidth)), (h = Math.max(h, c.offsetTop + c.offsetHeight));
    const k = Math.min(v.host.clientWidth / (w - x0 + 20), v.host.clientHeight / (h - y0 + 20), 1.2);
    v.world.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;transform:translateX(${Math.max(0, (v.host.clientWidth - (w - x0 + 20) * k) / 2)}px) scale(${k}) translate(${-x0}px,${-y0}px)`;
    v.rw.on_(() => v.els);
  }
  const range = box.querySelector<HTMLInputElement>('input[type=range]')!, at = box.querySelector<HTMLElement>('.ba-at')!;
  let timer = 0;
  const show = () => {
    const x = Number(range.value);
    at.textContent = `${sec(x)} s`;
    for (const v of views) v.rw.show(v.rw.indexAt(x));
    const bad = new Set(spans.filter((s) => x >= s.from - 0.01 && x <= s.to).map((s) => s.part));
    box.querySelectorAll<HTMLElement>('.ba-view .cpart').forEach((c) => c.classList.toggle('ba-not', bad.has(c.dataset.part!)));
  };
  const play = (on: boolean) => {
    clearInterval(timer);
    box.querySelector('[data-a=play]')!.textContent = on ? '⏸' : '▶';
    if (!on) return void (timer = 0);
    if (Number(range.value) >= end - 0.05) range.value = '0';
    timer = window.setInterval(() => {
      if (!box.isConnected) return clearInterval(timer);
      range.value = String(Number(range.value) + 0.1);
      show();
      if (Number(range.value) >= end) play(false);
    }, 100);
  };
  range.oninput = () => (play(false), show());
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a],[data-at]');
    if (!b) return;
    if (b.dataset.at) return play(false), (range.value = b.dataset.at), show();
    if (b.dataset.a === 'play') return play(!timer);
    clearInterval(timer);
    box.remove();
    if (b.dataset.a === 'again') again();
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') clearInterval(timer), box.remove();
  };
  show();
}
