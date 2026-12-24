/* Font editor: the user draws each character of a font for the OLED and colour screens. */
import { fontA00 } from '@wokwi/elements';
import { LETTERS, letterOf } from './letters';
import { state, UserFont } from './state';
import { History, bindKeys, head, panel, syncUndo, toolColumn } from './edshell';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const FONT_CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).concat(['°']);
/** All that can be drawn: the accents and symbols too. */
export const FONT_ALL = [...FONT_CHARS, ...LETTERS.map((l) => l.ch)];
export const FONT_SIZES: [string, number, number][] = [['petite 5×7', 5, 7], ['moyenne 8×12', 8, 12], ['grande 10×16', 10, 16]];

/** The built-in 5×7 picture of a character (rows, left column = high bit). */
function base5x7(ch: string): number[] {
  const own = letterOf(ch);
  if (own) return own.rows.slice(0, 7);
  const code = ch === '°' ? 0xdf : ch.charCodeAt(0);
  return Array.from({ length: 7 }, (_, y) => {
    let v = 0;
    for (let x = 0; x < 5; x++) if (fontA00[code * 8 + y] & (1 << x)) v |= 1 << (4 - x);
    return v;
  });
}
/** The built-in picture scaled to w×h (a start to redraw). */
export function baseGlyph(ch: string, w: number, h: number): number[] {
  const src = base5x7(ch);
  if (w === 5 && h === 7) return src;
  const sw = Math.min(w, Math.round((w * 5) / 6) || 1); // keep a free column on the right
  return Array.from({ length: h }, (_, y) => {
    let v = 0;
    const sy = Math.min(6, Math.floor((y * 7) / h));
    for (let x = 0; x < sw; x++) {
      const sx = Math.min(4, Math.floor((x * 5) / sw));
      if (src[sy] & (1 << (4 - sx))) v |= 1 << (w - 1 - x);
    }
    return v;
  });
}
export function newFont(name: string, w: number, h: number): UserFont {
  const g: Record<string, number[]> = {};
  for (const ch of FONT_ALL) g[ch] = baseGlyph(ch, w, h);
  return { id: 'f' + Date.now().toString(36), name, w, h, g };
}
const isOn = (f: UserFont, ch: string, x: number, y: number) => !!((f.g[ch]?.[y] ?? 0) & (1 << (f.w - 1 - x)));

/** Draws a text with the font on a canvas (preview). */
function drawText(cv: HTMLCanvasElement, f: UserFont, text: string, scale: number) {
  const chars = [...text];
  cv.width = Math.max(1, chars.length * (f.w + 1) * scale + 8);
  cv.height = (f.h + 2) * scale + 8;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#0b1020';
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#7fd4ff';
  chars.forEach((ch, i) => {
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (isOn(f, ch, x, y)) g.fillRect(4 + (i * (f.w + 1) + x) * scale, 4 + (y + 1) * scale, scale, scale);
  });
}

export function openFonts(changed: () => void) {
  document.getElementById('font-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'font-dlg';
  let cur: UserFont | null = state.fonts[0] ?? null;
  let ch = 'A';
  let preview = 'Bonjour 123';
  let tool: 'pen' | 'eraser' = 'pen';
  // undo / redo: the whole list of fonts (a letter, a new font, a deletion…)
  const hist = new History<string>(
    () => JSON.stringify({ fonts: state.fonts, cur: cur?.id }),
    (v) => {
      const o = JSON.parse(v);
      state.fonts = o.fonts;
      cur = state.fonts.find((x) => x.id === o.cur) ?? state.fonts[0] ?? null;
      changed();
      render();
    },
  );
  const close = () => box.remove();
  const render = () => {
    const f = cur;
    box.innerHTML = `<div class="dr-panel ed3 font-panel">${head('🔤 Mes polices', 'Redessine les lettres : elles servent avec le bloc « écrire avec ma police » (OLED, écran couleur).')}
      <div class="ps3">
        ${toolColumn([{ id: 'pen', icon: '✏', label: 'Crayon : allumer' }, { id: 'eraser', icon: '⌫', label: 'Gomme : éteindre' }], tool)}
        <div class="ps3-stage">
          ${f ? `<div class="ed3-opts"><b>Lettre « ${ch === ' ' ? 'espace' : esc(ch)} »</b><button data-a="clear">Effacer</button><button data-a="invert">Inverser</button><button data-a="reset" title="Reprendre la lettre de base">Lettre de base</button>
            <span title="Décaler la lettre (ou flèches du clavier)"><button data-a="mv" data-d="l">←</button><button data-a="mv" data-d="r">→</button><button data-a="mv" data-d="u">↑</button><button data-a="mv" data-d="d">↓</button></span></div>
          <canvas id="font-cv"></canvas>
          <span class="hint">Clic : dessiner avec l’outil choisi · clic droit : éteindre · glisser pour peindre.</span>
          <div class="ed3-opts" style="border:0"><b>Aperçu</b><input data-a="preview" value="${esc(preview)}" maxlength="24"></div>
          <canvas id="font-prev"></canvas>` : '<p class="hint">Crée une police à droite : elle part des lettres de base, que tu redessines.</p>'}
        </div>
        <div class="ps3-side">
          ${panel('Polices', `<div class="ed3-list">${state.fonts.map((x) => `<button data-pick="${x.id}" class="${x === f ? 'on' : ''}">${esc(x.name)} <small>${x.w}×${x.h}</small></button>`).join('') || '<span class="hint">Aucune police.</span>'}</div>
            <div class="insp-row"><select data-a="new"><option value="">+ Nouvelle police…</option>${FONT_SIZES.map(([l, w, h]) => `<option value="${w}x${h}">${l}</option>`).join('')}</select></div>`)}
          ${f ? panel('Propriétés', `<div class="insp-row"><label>Nom <input data-a="name" maxlength="20" value="${esc(f.name)}"></label></div>
            <div class="insp-row"><button data-a="bold" title="Épaissir toutes les lettres">Gras (toute la police)</button><button data-a="del" class="danger">Supprimer</button></div>`) : ''}
          ${f ? panel('Lettres', `<div class="font-chars">${FONT_ALL.map((c) => `<button class="fc${c === ch ? ' on' : ''}" data-ch="${esc(c)}" title="${c === ' ' ? 'espace' : esc(c)}"><canvas width="${f.w}" height="${f.h}"></canvas><span>${c === ' ' ? '␣' : esc(c)}</span></button>`).join('')}</div>`, 'ed3-grow') : ''}
        </div>
      </div></div>`;
    syncUndo(box, hist);
    if (!f) return;
    for (const l of LETTERS) f.g[l.ch] ??= [...(f.g[l.base] ?? baseGlyph(l.ch, f.w, f.h))]; // a font made before the accents
    box.querySelectorAll<HTMLElement>('.fc').forEach((b) => {
      const cv = b.querySelector('canvas')!;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#7fd4ff';
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (isOn(f, b.dataset.ch!, x, y)) g.fillRect(x, y, 1, 1);
    });
    paint();
    drawText(box.querySelector('#font-prev')!, f, preview, 3);
    const cv = box.querySelector<HTMLCanvasElement>('#font-cv')!;
    let painting: boolean | null = null;
    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return [Math.floor(((e.clientX - r.left) / r.width) * f.w), Math.floor(((e.clientY - r.top) / r.height) * f.h)];
    };
    const set = (e: PointerEvent) => {
      const [x, y] = at(e);
      if (x < 0 || y < 0 || x >= f.w || y >= f.h || painting === null) return;
      const rows = f.g[ch] ?? (f.g[ch] = Array(f.h).fill(0));
      const bit = 1 << (f.w - 1 - x);
      rows[y] = painting ? rows[y] | bit : rows[y] & ~bit;
      paint();
    };
    cv.oncontextmenu = (e) => e.preventDefault();
    cv.onpointerdown = (e) => {
      hist.push();
      painting = e.button !== 2 && tool === 'pen';
      cv.setPointerCapture(e.pointerId);
      set(e);
    };
    cv.onpointermove = (e) => painting !== null && set(e);
    cv.onpointerup = () => {
      painting = null;
      changed();
      render();
    };
  };
  const paint = () => {
    const f = cur!;
    const cv = box.querySelector<HTMLCanvasElement>('#font-cv');
    if (!cv) return;
    const s = Math.floor(Math.min(300 / f.w, 340 / f.h));
    cv.width = f.w * s;
    cv.height = f.h * s;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        g.fillStyle = isOn(f, ch, x, y) ? '#7fd4ff' : '#1b2338';
        g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
  };
  const move = (d: string) => {
    const f = cur;
    if (!f) return;
    hist.push();
    const rows = f.g[ch] ?? (f.g[ch] = Array(f.h).fill(0));
    const full = (1 << f.w) - 1;
    if (d === 'l') rows.forEach((v, i) => (rows[i] = (v << 1) & full));
    if (d === 'r') rows.forEach((v, i) => (rows[i] = v >> 1));
    if (d === 'u') rows.push(rows.shift()!);
    if (d === 'd') rows.unshift(rows.pop()!);
    changed();
    render();
  };
  render();
  document.body.appendChild(box);
  bindKeys(box, {
    undo: () => hist.undo(),
    redo: () => hist.redo(),
    close,
    tool: (id) => ((tool = id as typeof tool), render()),
    arrow: (dx, dy) => move(dx < 0 ? 'l' : dx > 0 ? 'r' : dy < 0 ? 'u' : 'd'),
  });
  box.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (e.target === box) return close();
    const ed = el.closest<HTMLElement>('[data-ed]')?.dataset.ed;
    if (ed === 'close') return close();
    if (ed === 'undo') return hist.undo();
    if (ed === 'redo') return hist.redo();
    const tl = el.closest<HTMLElement>('[data-tool]')?.dataset.tool;
    if (tl) return (tool = tl as typeof tool), render();
    const pick = el.closest<HTMLElement>('[data-pick]')?.dataset.pick;
    if (pick) return (cur = state.fonts.find((x) => x.id === pick) ?? cur), render();
    const c = el.closest<HTMLElement>('[data-ch]')?.dataset.ch;
    if (c !== undefined) {
      ch = c;
      return render();
    }
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const f = cur;
    if (!f) return;
    if (a === 'mv') return move(el.closest<HTMLElement>('[data-d]')!.dataset.d!);
    if (!['clear', 'invert', 'reset', 'bold', 'del'].includes(a ?? '')) return;
    hist.push();
    const rows = f.g[ch] ?? (f.g[ch] = Array(f.h).fill(0));
    const full = (1 << f.w) - 1;
    if (a === 'clear') rows.fill(0);
    else if (a === 'invert') rows.forEach((v, i) => (rows[i] = ~v & full));
    else if (a === 'reset') f.g[ch] = baseGlyph(ch, f.w, f.h);
    else if (a === 'bold') for (const k of Object.keys(f.g)) f.g[k] = f.g[k].map((v) => (v | (v >> 1)) & full);
    else if (a === 'del') {
      state.fonts = state.fonts.filter((x) => x !== f);
      cur = state.fonts[0] ?? null;
    }
    changed();
    render();
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement & HTMLSelectElement;
    const a = el.dataset.a;
    if (a === 'new' && el.value) {
      hist.push();
      const [w, h] = el.value.split('x').map(Number);
      cur = newFont(`Police ${state.fonts.length + 1}`, w, h);
      state.fonts.push(cur);
      changed();
    } else if (a === 'name' && cur) {
      hist.push();
      cur.name = el.value.trim() || 'Police';
      changed();
    } else if (a === 'preview') preview = el.value;
    else return;
    render();
  });
  box.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.a === 'preview' && cur) {
      preview = el.value;
      drawText(box.querySelector('#font-prev')!, cur, preview, 3);
    }
  });
}
