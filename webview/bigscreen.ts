/* « Grand écran »: during the simulation, a screen of the circuit in big, sharp pixels, with its buttons under it. */
import { type CPart, tftDim } from './circuit';
import { segSvg } from './segedit';
import { dragWindow } from './phone';

export interface BigHost {
  screens: { part: CPart; label: string }[];
  controls: { part: CPart; label: string }[]; // buttons, encoders, knobs of the circuit
  first: string;
  el: (id: string) => any;
  t: (s: string) => string;
  tactile: boolean;
}
export const BIG_CONTROLS = ['button', 'encoder', 'pot', 'slide'];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let win: { el: HTMLElement; close: () => void } | null = null;
let last: { left: string; top: string; width: string; height: string } | null = null; // where the user put it
export const closeBigScreen = () => win?.close();

/** The size of a screen in its own pixels, gaps between the letters of an LCD included. */
const sizeOf = (p: CPart): [number, number] => {
  if (p.type === 'lcd') return p.rows === 4 ? [20 * 6 + 3, 4 * 9 + 3] : [16 * 6 + 3, 2 * 9 + 3];
  if (p.type === 'oled') return [128, p.oledRows ?? 64];
  return tftDim(p);
};

export function openBigScreen(host: BigHost) {
  closeBigScreen();
  const { t } = host;
  const el = document.createElement('div');
  el.id = 'big-scr';
  let cur = host.first, full = false, timer = 0, seen = '';
  const part = () => host.screens.find((s) => s.part.id === cur)!.part;
  el.innerHTML = `<div class="ph-head"><b>🔍</b><select title="${esc(t('Quel écran'))}">${host.screens.map((s) => `<option value="${s.part.id}"${s.part.id === cur ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select><span class="bs-grow"></span><button data-b="full" title="${esc(t('Plein écran'))}">⛶</button><button data-b="close" title="${esc(t('Fermer'))} (Échap)">✕</button></div><div class="bs-stage"></div><div class="bs-ctl"></div>`;
  document.body.appendChild(el);
  const q = <E extends HTMLElement>(s: string) => el.querySelector<E>(s)!;
  if (last) Object.assign(el.style, last, { right: 'auto', bottom: 'auto' });
  dragWindow(el, q('.ph-head'));
  const stage = q('.bs-stage');
  let cv: HTMLCanvasElement | null = null;
  const show = () => {
    seen = '';
    const p = part(), pixels = p.type === 'lcd' || p.type === 'oled' || p.type === 'tft';
    stage.innerHTML = pixels ? '<canvas></canvas>' : '<div class="bs-seg"></div>';
    cv = stage.querySelector('canvas');
    if (!cv || p.type !== 'tft' || !host.tactile) return;
    // the finger on the big picture is the finger on the screen of the circuit
    const pass = (e: PointerEvent) => {
      const src = (host.el(p.id)?.canvas ?? host.el(p.id)) as HTMLElement | null;
      if (!src || (e.type === 'pointermove' && !e.buttons)) return;
      e.preventDefault();
      const a = cv!.getBoundingClientRect(), b = src.getBoundingClientRect();
      if (e.type === 'pointerdown') cv!.setPointerCapture(e.pointerId);
      src.dispatchEvent(new PointerEvent(e.type, { bubbles: true, clientX: b.left + ((e.clientX - a.left) / a.width) * b.width, clientY: b.top + ((e.clientY - a.top) / a.height) * b.height, buttons: e.buttons }));
    };
    cv.onpointerdown = cv.onpointermove = cv.onpointerup = pass;
    cv.style.cursor = 'pointer';
    cv.style.touchAction = 'none';
  };
  const paintLcd = (c: CanvasRenderingContext2D, k: number, src: any, p: CPart) => {
    const cols = p.rows === 4 ? 20 : 16, rows = p.rows === 4 ? 4 : 2, chars: ArrayLike<number> = src.characters ?? [], font: Uint8Array = src.font;
    const blue = src.background === 'blue', lit = src.backlight !== false;
    c.fillStyle = blue ? (lit ? '#1f3fd0' : '#0b1550') : lit ? '#6cb201' : '#44670d';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    const ink = src.color && src.color !== 'black' ? src.color : blue ? '#fff' : '#0b1600';
    const gap = k >= 4 ? Math.max(1, Math.round(k / 7)) : 0;
    for (let n = 0; n < cols * rows; n++) {
      const x = 2 + (n % cols) * 6, y = 2 + Math.floor(n / cols) * 9, code = chars[n] ?? 32;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) {
        const on = font && font[code * 8 + j] & (1 << i);
        c.fillStyle = on ? ink : 'rgba(0,0,0,.05)';
        c.fillRect((x + i) * k, (y + j) * k, k - gap, k - gap);
      }
    }
  };
  const frame = () => {
    timer = requestAnimationFrame(frame);
    const p = part(), src = host.el(p.id);
    if (!src) return;
    if (cv) {
      const [w, h] = sizeOf(p), dpr = window.devicePixelRatio || 1;
      // whole pixels only: they all have the same size
      const k = Math.max(1, Math.floor(Math.min((stage.clientWidth * dpr) / w, (stage.clientHeight * dpr) / h)));
      if (cv.width !== w * k || cv.height !== h * k) {
        [cv.width, cv.height] = [w * k, h * k];
        cv.style.width = (w * k) / dpr + 'px';
        cv.style.height = (h * k) / dpr + 'px';
        seen = '';
      }
      const c = cv.getContext('2d')!;
      if (p.type === 'lcd') {
        const key = [Array.from(src.characters ?? []).join(), src.backlight, src.color, src.background, src.font && Array.from((src.font as Uint8Array).slice(0, 64)).join()].join('|');
        if (key !== seen) (seen = key), paintLcd(c, k, src, p);
        cv.style.filter = src.style.filter;
      } else if (src.canvas) {
        c.imageSmoothingEnabled = false;
        c.drawImage(src.canvas, 0, 0, w * k, h * k);
        cv.style.opacity = src.canvas.style.opacity;
      }
      return;
    }
    const seg = src.matches?.('wokwi-7segment') ? src : src.querySelector?.('wokwi-7segment');
    const v = Array.from((seg?.values ?? []) as number[]), digits = Math.max(1, Math.round(v.length / 8));
    const bytes = Array.from({ length: digits }, (_, d) => v.slice(d * 8, d * 8 + 8).reduce((a, x, i) => a | (x ? 1 << i : 0), 0));
    const key = bytes.join() + seg?.colonValue + stage.clientWidth + 'x' + stage.clientHeight;
    if (key === seen) return;
    seen = key;
    const box = stage.firstElementChild as HTMLElement;
    box.innerHTML = segSvg(bytes as any, digits, Math.min(stage.clientWidth / (digits * 14 + 2), stage.clientHeight / 21));
    box.style.opacity = seg?.style.opacity ?? '';
    if (seg?.colon) {
      const s = box.querySelector('svg')!, x = (Number(s.getAttribute('viewBox')!.split(' ')[2]) - 1) / 2 - 0.9;
      for (const y of [6, 12]) s.insertAdjacentHTML('beforeend', `<circle class="${seg.colonValue ? 'on' : ''}" cx="${x}" cy="${y}" r="1"/>`);
    }
  };
  // the controls: the same events as on the parts of the circuit
  const fire = (id: string, ev: string) => host.el(id)?.dispatchEvent(new CustomEvent(ev));
  q('.bs-ctl').innerHTML = host.controls.map(({ part: p, label }) => {
    const id = `data-id="${p.id}"`;
    if (p.type === 'button') return `<button ${id} data-ev="button" class="bs-btn"><i style="background:${esc(p.color ?? 'red')}"></i>${esc(label)}</button>`;
    if (p.type === 'encoder') return `<span class="bs-enc">${esc(label)} <button ${id} data-ev="rotate-ccw">⟲</button><button ${id} data-ev="button">●</button><button ${id} data-ev="rotate-cw">⟳</button></span>`;
    return `<label>${esc(label)} <input type="range" ${id} min="0" max="1023" value="${Number(host.el(p.id)?.value ?? 0)}"></label>`;
  }).join('');
  el.querySelectorAll<HTMLElement>('[data-ev]').forEach((b) => {
    const id = b.dataset.id!, ev = b.dataset.ev!;
    if (ev !== 'button') return void (b.onclick = () => fire(id, ev));
    let down = false;
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); down = true; fire(id, 'button-press'); };
    b.onpointerup = b.onpointercancel = () => { if (down) fire(id, 'button-release'); down = false; };
  });
  el.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((i) => (i.oninput = () => {
    const src = host.el(i.dataset.id!);
    if (!src) return;
    src.value = Number(i.value);
    src.dispatchEvent(new InputEvent('input', { detail: Number(i.value) as any }));
  }));
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); full ? toggle() : close(); } };
  const toggle = () => el.classList.toggle('full', (full = !full));
  const close = () => {
    if (!full && el.style.left) last = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height };
    cancelAnimationFrame(timer);
    document.removeEventListener('keydown', key, true);
    el.remove();
    win = null;
  };
  document.addEventListener('keydown', key, true);
  q('[data-b=full]').onclick = toggle;
  q('[data-b=close]').onclick = close;
  q<HTMLSelectElement>('select').onchange = (e) => { cur = (e.target as HTMLSelectElement).value; show(); };
  win = { el, close };
  show();
  frame();
}
