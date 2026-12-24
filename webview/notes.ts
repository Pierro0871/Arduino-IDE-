/* « Notes sur le montage »: labels and coloured frames, only for the people who read the circuit. */
import type { CircuitEditor } from './circuit';
import { sizeOf } from './circuit';
import { t } from './i18n';

export interface Note { id: string; kind: 'label' | 'frame'; x: number; y: number; w?: number; h?: number; text: string; color: string }
export const NOTE_COLORS = ['#f5c542', '#4a9eff', '#2fb67c', '#e5484d', '#a06cf0', '#f08c3a'];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const LINE = 17, FONT = 'system-ui, sans-serif';
const lines = (n: Note) => n.text.split('\n');

/** Space taken by a note, in the units of the stage. */
let measure: CanvasRenderingContext2D | null = null;
export function noteBox(n: Note): { x: number; y: number; w: number; h: number } {
  if (n.kind === 'frame') return { x: n.x, y: n.y - (n.text ? 22 : 0), w: n.w ?? 100, h: (n.h ?? 80) + (n.text ? 22 : 0) };
  measure ??= document.createElement('canvas').getContext('2d')!;
  measure.font = `600 13px ${FONT}`;
  return { x: n.x, y: n.y, w: Math.max(...lines(n).map((l) => measure!.measureText(l).width)) + 18, h: lines(n).length * LINE + 8 };
}
/** The notes on an exported picture: 'under' the components (frames) or 'over' them (labels). */
export function drawNotes(g: CanvasRenderingContext2D, notes: Note[], where: 'under' | 'over') {
  for (const n of notes) {
    if ((n.kind === 'frame') !== (where === 'under')) continue;
    const b = noteBox(n);
    g.save();
    g.font = `600 13px ${FONT}`;
    g.textBaseline = 'middle';
    const tag = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = n.color;
      g.beginPath();
      g.roundRect(x, y, w, h, 5);
      g.fill();
      g.fillStyle = '#1a1a1a';
      lines(n).forEach((l, i) => g.fillText(l, x + 9, y + 4 + LINE * (i + 0.5)));
    };
    if (n.kind === 'frame') {
      g.beginPath();
      g.roundRect(n.x, n.y, n.w ?? 100, n.h ?? 80, 8);
      g.globalAlpha = 0.12;
      g.fillStyle = n.color;
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = n.color;
      g.lineWidth = 2;
      g.stroke();
      if (n.text) tag(n.x, n.y - 22, g.measureText(n.text).width + 18, 21);
    } else tag(b.x, b.y, b.w, b.h);
    g.restore();
  }
}

export function setupNotes(ed: CircuitEditor, stage: HTMLElement) {
  const world = stage.querySelector('.world')!;
  const under = document.createElement('div'), over = document.createElement('div');
  under.className = over.className = 'note-layer';
  world.prepend(under);
  world.append(over);
  let drawn = '';
  const all = () => (ed.circuit.notes ??= []);
  const paint = () => {
    const notes = ed.circuit.notes ?? [];
    const key = JSON.stringify(notes) + ed.locked;
    if (key === drawn) return;
    drawn = key;
    const html = (n: Note) => n.kind === 'frame'
      ? `<div class="note-frame" data-note="${esc(n.id)}" style="left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;--c:${esc(n.color)}"><i class="s t"></i><i class="s b"></i><i class="s l"></i><i class="s r"></i>${n.text ? `<b>${esc(n.text)}</b>` : ''}<i class="grip" title="${esc(t('Tirer pour agrandir'))}"></i></div>`
      : `<div class="note-label" data-note="${esc(n.id)}" style="left:${n.x}px;top:${n.y}px;--c:${esc(n.color)}">${esc(n.text)}</div>`;
    under.innerHTML = notes.filter((n) => n.kind === 'frame').map(html).join('');
    over.innerHTML = notes.filter((n) => n.kind === 'label').map(html).join('');
  };
  ed.afterRefresh = paint;
  const done = () => {
    if (!ed.circuit.notes?.length) delete ed.circuit.notes;
    paint();
    ed.onChange();
  };
  const edit = (n: Note, fresh = false) => {
    document.getElementById('note-dlg')?.remove();
    const box = document.createElement('div');
    box.id = 'note-dlg';
    box.className = 'modal-dlg';
    let color = n.color;
    const field = n.kind === 'frame' ? `<input id="nt-text" maxlength="40" value="${esc(n.text)}">` : `<textarea id="nt-text" rows="3" maxlength="200">${esc(n.text)}</textarea>`;
    box.innerHTML = `<div class="dr-panel" style="width:min(400px,92vw)"><div class="dr-head"><b>${esc(t(n.kind === 'frame' ? '▭ Cadre' : '🏷 Étiquette'))}</b><button data-a="close">${esc(t('Annuler'))}</button></div>
      <label class="nt-l">${esc(t(n.kind === 'frame' ? 'Titre du cadre' : 'Texte'))}${field}</label>
      <div class="nt-colors">${NOTE_COLORS.map((c, i) => `<button data-c="${c}" style="background:${c}" class="${c === color ? 'on' : ''}" aria-label="${esc(t('Couleur'))} ${i + 1}"></button>`).join('')}</div>
      <div class="insp-row"><button data-a="ok" class="primary">OK</button>${fresh ? '' : `<button data-a="del">${esc(t('Supprimer'))}</button>`}</div></div>`;
    document.body.appendChild(box);
    const input = box.querySelector<HTMLInputElement>('#nt-text')!;
    input.focus();
    const ok = () => {
      const text = input.value.trim();
      if (!text && n.kind === 'label') return input.focus();
      Object.assign(n, { text, color });
      if (fresh) all().push(n);
      box.remove();
      done();
    };
    box.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') box.remove();
      if (e.key === 'Enter' && (n.kind === 'frame' || e.ctrlKey)) ok();
    };
    box.onclick = (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (e.target === box || el?.dataset.a === 'close') return box.remove();
      if (el?.dataset.c) {
        color = el.dataset.c;
        box.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b === el));
      } else if (el?.dataset.a === 'ok') ok();
      else if (el?.dataset.a === 'del') {
        ed.circuit.notes = all().filter((x) => x.id !== n.id);
        box.remove();
        done();
      }
    };
  };
  // capture: before the stage starts to move the view
  stage.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-note]');
    if (!el || ed.locked || ed.measuring || e.button) return;
    const n = all().find((x) => x.id === el.dataset.note);
    if (!n) return;
    e.preventDefault();
    e.stopPropagation();
    const size = (e.target as HTMLElement).classList.contains('grip');
    const from = { x: e.clientX, y: e.clientY, nx: n.x, ny: n.y, w: n.w ?? 0, h: n.h ?? 0 };
    let moved = false;
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - from.x) / ed.zoomLevel, dy = (m.clientY - from.y) / ed.zoomLevel;
      if (!moved && Math.hypot(m.clientX - from.x, m.clientY - from.y) < 4) return;
      moved = true;
      if (size) (n.w = Math.max(40, Math.round(from.w + dx))), (n.h = Math.max(30, Math.round(from.h + dy)));
      else (n.x = Math.round(from.nx + dx)), (n.y = Math.round(from.ny + dy));
      paint();
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      moved ? done() : edit(n);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }, true);

  const id = () => 'note' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  /** Around (or under) what is selected; otherwise in the middle of the view. */
  const picked = () => ed.circuit.parts.filter((p) => ed.isPicked(p.id)).map((p) => {
    const [w, h] = sizeOf(p);
    return { x0: p.x, y0: p.y, x1: p.x + w, y1: p.y + h };
  });
  const middle = () => {
    const r = stage.getBoundingClientRect();
    return ed.toWorld({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
  };
  return {
    label() {
      const s = picked(), m = middle();
      const at = s.length ? { x: Math.min(...s.map((b) => b.x0)), y: Math.max(...s.map((b) => b.y1)) + 12 } : { x: m.x - 40, y: m.y - 12 };
      edit({ id: id(), kind: 'label', x: Math.round(at.x), y: Math.round(at.y), text: '', color: NOTE_COLORS[0] }, true);
    },
    frame() {
      const s = picked(), m = middle();
      const b = s.length ? { x: Math.min(...s.map((v) => v.x0)) - 16, y: Math.min(...s.map((v) => v.y0)) - 16, x1: Math.max(...s.map((v) => v.x1)) + 16, y1: Math.max(...s.map((v) => v.y1)) + 16 } : { x: m.x - 90, y: m.y - 60, x1: m.x + 90, y1: m.y + 60 };
      edit({ id: id(), kind: 'frame', x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.x1 - b.x), h: Math.round(b.y1 - b.y), text: '', color: NOTE_COLORS[1] }, true);
    },
  };
}
