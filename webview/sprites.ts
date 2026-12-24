import { state } from './state';
import type { Sprite, SpritePart } from './state';
import { fontA00 } from '@wokwi/elements';
import { tell } from './blocklib';
import { decodeFile, decodeText, toIndices, hexToRgb, Bitmap } from './imageimport';
import { PATTERNS, GRADIENTS, PatternKind, GradientKind, patternOn, fillColor, outline, shadow, to565, css565, mix565 } from './patterns';
import { History, Tool, bindKeys, head, panel, syncUndo, toolColumn } from './edshell';

/* Sprites: drawings made of named parts the user redraws (a gauge = a dial + a needle, a bar = empty + full…).
 * The same rules draw them here (preview) and on the board (generated code). */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const uid = () => 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export type SpriteKind = Sprite['kind'];
export type SpriteScreen = Sprite['screen'];

/** Colours of each screen: index 0 is « off » (black), and is transparent where a part is laid over another. */
export const PALETTES: Record<SpriteScreen, [string, number][]> = {
  oled: [['#060a14', 0], ['#8cdcff', 1]],
  lcd: [['#1d6b3a', 0], ['#0b2a14', 1]],
  tft: [['#000000', 0x0000], ['#ffffff', 0xffff], ['#ff0000', 0xf800], ['#00ff00', 0x07e0], ['#0000ff', 0x001f], ['#ffff00', 0xffe0], ['#ffa500', 0xfd20], ['#00ffff', 0x07ff], ['#ff00ff', 0xf81f], ['#7b00ff', 0x780f], ['#ffc0cb', 0xfe19], ['#808080', 0x8410], ['#404040', 0x4208], ['#8b4513', 0x8a22], ['#006400', 0x0320], ['#000080', 0x0010]],
  matrix: [['#202020', 0], ['#ff0000', 0xff0000], ['#00ff00', 0x00ff00], ['#0000ff', 0x0000ff], ['#ffb400', 0xffb400], ['#ffffff', 0xffffff], ['#a000ff', 0xa000ff], ['#ff6000', 0xff6000]],
};
/** Grey levels of an OLED sprite (shown by blinking fast on the screen). */
export const GREYS: [string, number][] = [['#060a14', 0], ['#2e4a5a', 1], ['#5d9ab5', 2], ['#8cdcff', 3]];
export const SCREENS: [SpriteScreen, string][] = [['oled', 'OLED'], ['tft', 'TFT couleur'], ['lcd', 'LCD (cases 5×8)'], ['matrix', 'matrice 8×8']];
export const KINDS: [SpriteKind, string, string][] = [
  ['gauge', '🧭 Jauge', 'un cadran et une aiguille qui tourne selon la valeur'],
  ['bar', '▬ Barre', 'une image vide et une image pleine : la barre se remplit selon la valeur'],
  ['states', '🔋 Icône à états', 'une image par niveau (pile, wifi…), choisie selon la valeur'],
  ['button', '🔘 Bouton', 'une image relâché et une image appuyé (ou OFF / ON)'],
  ['digits', '🔢 Chiffres', 'ta propre police : 0 à 9, le signe moins et les deux-points'],
  ['game', '👾 Personnage', 'plusieurs poses, à placer où tu veux (jeux)'],
  ['cursor', '▶ Curseur de menu', 'la flèche qui montre le choix dans les menus'],
  ['image', '🖼 Image', 'une seule image'],
];
/** What can be drawn on each screen. */
export function kindsFor(s: SpriteScreen): SpriteKind[] {
  if (s === 'lcd') return ['bar', 'states', 'button', 'game', 'cursor', 'image'];
  if (s === 'matrix') return ['bar', 'states', 'button', 'game', 'image'];
  return ['gauge', 'bar', 'states', 'button', 'digits', 'game', 'cursor', 'image'];
}

/* ---------- ready-made parts, drawn with code (the user then redraws them) ---------- */
const blank = (w: number, h: number) => new Array(w * h).fill(0);
function part(name: string, w: number, h: number, draw?: (set: (x: number, y: number, c?: number) => void) => void): SpritePart {
  const px = blank(w, h);
  draw?.((x, y, c = 1) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c;
  });
  return { name, w, h, px };
}
const rect = (set: (x: number, y: number, c?: number) => void, x0: number, y0: number, w: number, h: number, c = 1, fill = false) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (fill || x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1) set(x, y, c);
};
const glyph = (set: (x: number, y: number, c?: number) => void, ch: string, x0: number, y0: number, k: number, c = 1) => {
  const code = ch.charCodeAt(0);
  for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 8; cy++) if (fontA00[code * 8 + cy] & (1 << cx)) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) set(x0 + cx * k + a, y0 + cy * k + b, c);
};

export function newSprite(kind: SpriteKind, screen: SpriteScreen, n: number): Sprite {
  const col = screen === 'tft' || screen === 'matrix';
  const C = (i: number) => (col ? i : 1); // colour index, or « on » on black and white screens
  const S = screen === 'matrix' ? 8 : 0;
  const lcd = screen === 'lcd';
  const parts: SpritePart[] = [];
  if (kind === 'gauge') {
    const w = 48, h = 28;
    parts.push(part('fond', w, h, (set) => {
      for (let a = 0; a <= 180; a += 2) {
        const t = (a * Math.PI) / 180;
        set(w / 2 - (w / 2 - 1) * Math.cos(t), h - 1 - (h - 2) * Math.sin(t), C(1));
        if (a % 30 === 0) for (let r = h - 6; r < h - 1; r++) set(w / 2 - r * Math.cos(t) * ((w / 2 - 1) / (h - 2)), h - 1 - r * Math.sin(t), C(5));
      }
    }));
    parts.push(part('aiguille', 20, 3, (set) => {
      for (let x = 0; x < 20; x++) set(x, 1, C(2));
      set(0, 0, C(2)), set(0, 2, C(2)), set(1, 0, C(2)), set(1, 2, C(2));
    }));
  } else if (kind === 'bar') {
    const [w, h] = S ? [8, 8] : lcd ? [5, 8] : [60, 10];
    parts.push(part(lcd ? 'case vide' : 'vide', w, h, (set) => (S ? undefined : rect(set, 0, 0, w, h, C(11)))));
    parts.push(part(lcd ? 'case pleine' : 'pleine', w, h, (set) => rect(set, 0, 0, w, h, C(3), !S || true)));
  } else if (kind === 'states') {
    const [w, h] = S ? [8, 8] : lcd ? [5, 8] : [16, 16];
    for (let k = 0; k < 5; k++)
      parts.push(part(`niveau ${k}`, w, h, (set) => {
        // a battery that fills up
        rect(set, 1, 2, w - 2, h - 3, C(1));
        rect(set, Math.floor(w / 2) - 1, 1, 2 + (w > 6 ? 0 : 0), 1, C(1), true);
        const inner = h - 5;
        const full = Math.round((inner * k) / 4);
        for (let y = 0; y < full; y++) for (let x = 2; x < w - 2; x++) set(x, h - 3 - y, C(k < 2 ? 2 : 3));
      }));
  } else if (kind === 'button') {
    const [w, h] = S ? [8, 8] : lcd ? [10, 8] : [32, 16];
    parts.push(part(S || lcd ? 'éteint' : 'relâché', w, h, (set) => {
      rect(set, 0, 0, w, h, C(11));
      if (!S && !lcd) glyph(set, 'O', w / 2 - 8, h / 2 - 4, 1, C(1)), glyph(set, 'F', w / 2 - 2, h / 2 - 4, 1, C(1)), glyph(set, 'F', w / 2 + 4, h / 2 - 4, 1, C(1));
    }));
    parts.push(part(S || lcd ? 'allumé' : 'appuyé', w, h, (set) => {
      rect(set, 0, 0, w, h, C(3), true);
      if (!S && !lcd) glyph(set, 'O', w / 2 - 5, h / 2 - 4, 1, 0), glyph(set, 'N', w / 2 + 1, h / 2 - 4, 1, 0);
    }));
  } else if (kind === 'digits') {
    const w = 10, h = 16;
    for (const ch of '0123456789-:') parts.push(part(ch === '-' ? 'moins' : ch === ':' ? 'deux-points' : `chiffre ${ch}`, w, h, (set) => glyph(set, ch, 0, 0, 2, C(1))));
  } else if (kind === 'game') {
    const [w, h] = S ? [8, 8] : lcd ? [5, 8] : [16, 16];
    for (const [name, up] of [['debout', 0], ['marche', 1], ['saut', 3]] as const)
      parts.push(part(name, w, h, (set) => {
        const sx = w / 16, sy = h / 16;
        const dot = (x: number, y: number, c: number) => rect(set, Math.floor(x * sx), Math.floor((y - up) * sy), Math.max(1, Math.round(sx * 2)), Math.max(1, Math.round(sy * 2)), c, true);
        for (let y = 2; y < 8; y += 2) for (let x = 4; x < 12; x += 2) dot(x, y, C(5));
        dot(6, 4, C(0) || 0), dot(10, 4, 0);
        for (let y = 8; y < 13; y += 2) for (let x = 5; x < 11; x += 2) dot(x, y, C(4));
        dot(name === 'marche' ? 3 : 5, 14, C(1)), dot(name === 'marche' ? 11 : 9, 14, C(1));
      }));
  } else if (kind === 'cursor') {
    const [w, h] = lcd ? [5, 8] : [8, 8];
    parts.push(part('curseur', w, h, (set) => {
      for (let y = 0; y < h; y++) for (let x = 0; x <= Math.min(y, h - 1 - y) && x < w; x++) set(x + (w > 5 ? 1 : 0), y, C(1));
    }));
  } else {
    const [w, h] = S ? [8, 8] : lcd ? [5, 8] : [32, 32];
    parts.push(part('image', w, h, (set) => rect(set, 0, 0, w, h, C(1))));
  }
  const label = KINDS.find(([k]) => k === kind)![1].replace(/^\S+\s/, '');
  return { id: uid(), name: `${label} ${n}`.slice(0, 24), kind, screen, parts, min: 0, max: 100 };
}

/* ---------- drawing a sprite (the same rules as the C++ code) ---------- */
type Plot = (x: number, y: number, c: number) => void;
/** A part at (x, y): every pixel, or only the lit ones; only columns < cols. */
export function drawPart(p: SpritePart, x: number, y: number, plot: Plot, transparent = false, cols = p.w) {
  for (let j = 0; j < p.h; j++)
    for (let i = 0; i < Math.min(cols, p.w); i++) {
      const c = p.px[j * p.w + i];
      if (c || !transparent) plot(x + i, y + j, c);
    }
}
/** The needle of a gauge: drawn pointing right from its middle-left pixel, turned by the value. */
export function drawNeedle(p: SpritePart, cx: number, cy: number, frac: number, plot: Plot) {
  const t = Math.PI * (1 - Math.max(0, Math.min(1, frac)));
  const cos = Math.cos(t), sin = Math.sin(t), mid = Math.floor(p.h / 2);
  for (let j = 0; j < p.h; j++)
    for (let i = 0; i < p.w; i++) {
      const c = p.px[j * p.w + i];
      if (!c) continue;
      const ry = j - mid;
      plot(Math.round(cx + i * cos - ry * sin), Math.round(cy - i * sin - ry * cos), c);
    }
}
/** A whole sprite for a value (gauge, bar, states), a state (button, game) or a number (digits). */
export function drawSprite(s: Sprite, x: number, y: number, plot: Plot, value: number, text = '') {
  const frac = (value - (s.min ?? 0)) / ((s.max ?? 100) - (s.min ?? 0) || 1);
  const P = s.parts;
  if (s.kind === 'gauge') {
    drawPart(P[0], x, y, plot);
    drawNeedle(P[1], x + Math.floor(P[0].w / 2), y + P[0].h - 1, frac, plot);
  } else if (s.kind === 'bar') {
    if (s.screen === 'lcd') {
      // a row of cells: full cells, then empty ones
      const n = Math.max(1, s.cells ?? 8);
      for (let k = 0; k < n; k++) drawPart(k < Math.round(frac * n) ? P[1] : P[0], x + k * 5, y, plot);
    } else {
      drawPart(P[0], x, y, plot);
      drawPart(P[1], x, y, plot, false, Math.round(Math.max(0, Math.min(1, frac)) * P[1].w));
    }
  } else if (s.kind === 'states') drawPart(P[Math.max(0, Math.min(P.length - 1, Math.round(frac * (P.length - 1))))], x, y, plot);
  else if (s.kind === 'digits') {
    let cx = x;
    for (const ch of text) {
      const k = ch === '-' ? 10 : ch === ':' ? 11 : '0123456789'.indexOf(ch);
      if (k < 0) continue;
      drawPart(P[k], cx, y, plot);
      cx += P[k].w + 1;
    }
  } else drawPart(P[Math.max(0, Math.min(P.length - 1, Math.round(value)))], x, y, plot, s.kind === 'game');
}
/** Size of the whole sprite on the screen. */
export function spriteSize(s: Sprite): [number, number] {
  if (s.kind === 'bar' && s.screen === 'lcd') return [5 * (s.cells ?? 8), 8];
  if (s.kind === 'digits') return [4 * (s.parts[0].w + 1), s.parts[0].h];
  return [s.parts[0].w, s.parts[0].h];
}

/* ---------- personal library (kept by the browser of the IDE, for all projects) ---------- */
const LIB_KEY = 'blocs-sprites';
/** A sprite received as text: a wrong size or a missing part would break the editor and the program. */
const validSprite = (x: any): x is Sprite =>
  x && KINDS.some(([k]) => k === x.kind) && SCREENS.some(([k]) => k === x.screen) && typeof x.name === 'string' && Array.isArray(x.parts) && x.parts.length > 0 &&
  x.parts.every((p: any) => p && p.w > 0 && p.h > 0 && p.w <= 320 && p.h <= 320 && Array.isArray(p.px) && p.px.length === p.w * p.h && p.px.every((v: any) => Number.isInteger(v) && v >= 0 && v <= 0xffff));
export function libraryList(): Sprite[] {
  try {
    return JSON.parse(localStorage.getItem(LIB_KEY) ?? '[]');
  } catch {
    return [];
  }
}
function librarySave(list: Sprite[]) {
  try {
    localStorage.setItem(LIB_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/* ---------- the editor window ---------- */
export function openSpriteEditor(changed: () => void) {
  document.getElementById('sprite-dlg')?.remove();
  let cur: Sprite | null = state.sprites[0] ?? null;
  let partIdx = 0;
  let color = 1;
  let tool: 'pen' | 'fill' | 'line' | 'rect' | 'pfill' | 'brush' = 'pen';
  const mo = { pattern: 'bayer' as PatternKind, gradient: 'none' as GradientKind, density: 0.5, bg: 0 };
  let test = 50;
  let sharing = false;
  let importing = false;
  let imported: Bitmap | null = null;
  const imo = { fit: true, dither: false, invert: false, vertical: false, w: 0, h: 0 };
  let newScreen: SpriteScreen = (state.circuit.parts.find((p) => p.type === 'tft') ? 'tft' : state.circuit.parts.find((p) => p.type === 'oled') ? 'oled' : state.circuit.parts.find((p) => p.type === 'lcd') ? 'lcd' : state.circuit.parts.find((p) => p.type === 'strip' && p.cols) ? 'matrix' : 'oled') as SpriteScreen;
  const box = document.createElement('div');
  box.id = 'sprite-dlg';
  document.body.appendChild(box);
  const pal = () => (cur?.grey ? GREYS : PALETTES[cur?.screen ?? 'oled']);
  /** The CSS colour of a pixel value (palette index, or RGB 565 for free colours). */
  const cssOf = (c: number) => (cur?.fullColor ? css565(c) : pal()[c]?.[0] ?? '#000');
  const P = () => cur?.parts[partIdx];
  const opt = (pairs: [string, string][], v: string) => pairs.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('');
  const save = () => changed();

  const hist = new History<string>(
    () => JSON.stringify({ sprites: state.sprites, cur: cur?.id, partIdx }),
    (v) => {
      const o = JSON.parse(v);
      state.sprites = o.sprites;
      cur = state.sprites.find((x) => x.id === o.cur) ?? state.sprites[0] ?? null;
      partIdx = Math.min(o.partIdx ?? 0, (cur?.parts.length ?? 1) - 1);
      save();
      render();
    },
  );
  const TOOLS: Tool[] = [
    { id: 'pen', icon: '✏', label: 'Crayon' },
    { id: 'line', icon: '╱', label: 'Trait' },
    { id: 'rect', icon: '▭', label: 'Rectangle' },
    { id: 'fill', icon: '🪣', label: 'Remplir' },
    { id: 'brush', icon: '🖌', label: 'Brosse motif' },
    { id: 'pfill', icon: '▦', label: 'Remplir avec le motif' },
  ];
  function render() {
    const s = cur;
    box.innerHTML = `<div class="dr-panel ed3 sp-panel">${head('👾 Sprites', 'Chaque sprite est fait de pièces que tu redessines : la jauge = un fond et une aiguille, la barre = vide et pleine…')}
      <div class="ps3">
        ${toolColumn(TOOLS, tool, `<button data-a="importimg" class="${importing ? 'on' : ''}" data-label="Importer une image" title="Importer une image">📥</button>`)}
        <div class="ps3-stage">
        ${s ? `<div class="ed3-opts">
            <div class="sp-parts">${s.parts.map((p, i) => `<button class="${i === partIdx ? 'on' : ''}" data-part="${i}">${esc(p.name)}</button>`).join('')}
            ${['states', 'game'].includes(s.kind) ? '<button data-a="addpart">+ image</button>' : ''}${['states', 'game'].includes(s.kind) && s.parts.length > 1 ? '<button data-a="rmpart">− image</button>' : ''}</div>
            <span class="ps-sep-v"></span>
            <button data-a="clear">Effacer</button><button data-a="invert">Inverser</button><button data-a="mirror">⇋ Miroir</button>${partIdx > 0 ? '<button data-a="copyprev">Copier l’image d’avant</button>' : ''}
          </div>
          <div class="sp-pal">${s.fullColor ? `<input type="color" data-k="fc" value="${css565(color)}" title="N’importe quelle couleur">${PALETTES.tft.map(([css, v]) => `<button class="${v === color ? 'on' : ''}" data-color565="${v}" style="background:${css}"></button>`).join('')}` : pal().map(([css], i) => `<button class="${i === color ? 'on' : ''}" data-color="${i}" style="background:${css}" title="${i === 0 ? 'éteint / fond' : s.grey ? 'gris ' + i : 'couleur ' + i}"></button>`).join('')}<span class="hint">clic droit = éteint</span></div>
          ${importing ? `<div class="sp-import">
            <div class="insp-row"><button data-a="pickfile">📂 Choisir un fichier…</button><input type="file" id="sp-file" hidden accept="image/*,.xbm,.pbm,.h,.c,.txt,.bmp"><span class="hint">PNG, JPG, BMP, GIF, XBM, PBM ou tableau C</span></div>
            <textarea id="sp-paste" rows="3" spellcheck="false" placeholder="… ou colle ici un tableau C (0x00, 0x3C…), un XBM ou un PBM, puis « Importer le texte »"></textarea>
            <div class="insp-row">
              <button data-a="pastetext">Importer le texte</button>
              <label title="Pour un tableau C sans taille écrite">Largeur <input data-k="imw" type="number" min="0" max="320" value="${imo.w || ''}" placeholder="auto" style="width:55px"></label>
              <label>Hauteur <input data-k="imh" type="number" min="0" max="320" value="${imo.h || ''}" placeholder="auto" style="width:55px"></label>
              <label title="Octets de 8 pixels verticaux, comme la mémoire de l’écran SSD1306"><input type="checkbox" data-k="imvert"${imo.vertical ? ' checked' : ''}> octets verticaux</label>
            </div>
            <div class="insp-row">
              <label><input type="checkbox" data-k="imfit"${imo.fit ? ' checked' : ''}> la pièce prend la taille de l’image</label>
              ${s.screen === 'oled' || s.screen === 'lcd' ? `<label><input type="checkbox" data-k="imdither"${imo.dither ? ' checked' : ''}> tramé (dégradés)</label>` : ''}
              <label><input type="checkbox" data-k="iminv"${imo.invert ? ' checked' : ''}> inverser</label>
              <span class="hint" id="sp-imsg"></span>
            </div>
          </div>` : ''}
          <canvas id="sp-cv"></canvas>
          ${s.kind === 'gauge' && partIdx === 1 ? '<span class="hint">L’aiguille se dessine couchée, pointe vers la droite : son pixel du milieu à gauche est l’axe, au milieu du bas du fond.</span>' : ''}
          ${tool === 'brush' || tool === 'pfill' ? `<div class="ed3-opts sp-motif" style="border:0"><b>Motif</b>
            <select data-k="mpat">${opt(PATTERNS, mo.pattern)}</select>
            <select data-k="mgrad">${opt(GRADIENTS, mo.gradient)}</select>
            <label title="Combien de points (sans dégradé)">densité <input data-k="mdens" type="range" min="0" max="100" value="${Math.round(mo.density * 100)}"></label>
            ${s.fullColor ? `<label title="La couleur entre les points (et le début du dégradé)">fond <input type="color" data-k="mbgc" value="${css565(mo.bg)}"></label>` : `<label title="La couleur entre les points (et le début du dégradé)">fond <select data-k="mbg">${pal().map(([css], i) => `<option value="${i}"${i === mo.bg ? ' selected' : ''}>${i === 0 ? 'éteint' : 'couleur ' + i}</option>`).join('')}</select></label>`}
            <button data-a="fillall" title="Toute la pièce avec le motif">▦ tout</button></div>` : ''}
          <div class="ed3-opts" style="border:0"><button data-a="outline" title="Un contour de la couleur choisie autour du dessin">◌ Contour</button><button data-a="shadow" title="Une ombre de la couleur choisie, en bas à droite">◢ Ombre</button></div>`
          : '<p class="hint">Choisis un type à droite (« Nouveau sprite ») pour créer ton premier sprite.</p>'}
        </div>
        <div class="ps3-side">
          ${panel('Sprites', `<div class="ed3-list">${state.sprites.map((x) => `<button class="${x === cur ? 'on' : ''}" data-pick="${x.id}">${esc(KINDS.find(([k]) => k === x.kind)![1].split(' ')[0])} ${esc(x.name)}<small> · ${esc(x.screen.toUpperCase())}</small></button>`).join('') || '<span class="hint">Aucun sprite.</span>'}</div>`)}
          ${s ? panel('Aperçu', `<canvas id="sp-prev"></canvas>
            ${['gauge', 'bar', 'states'].includes(s.kind) ? `<div class="insp-row"><label>Valeur <input data-k="test" type="range" min="${s.min}" max="${s.max}" value="${test}"></label></div><div class="insp-row"><label>De <input data-k="min" type="number" value="${s.min}" style="width:60px"></label><label>à <input data-k="max" type="number" value="${s.max}" style="width:60px"></label></div>` : ''}
            ${['button', 'game'].includes(s.kind) ? `<div class="insp-row"><label>Image <input data-k="test" type="range" min="0" max="${s.parts.length - 1}" value="${Math.min(test, s.parts.length - 1)}"></label></div>` : ''}
            ${s.kind === 'digits' ? `<div class="insp-row"><label>Texte <input data-k="text" value="12:45" style="width:80px"></label></div>` : ''}`) : ''}
          ${s ? panel('Propriétés', `<div class="insp-row"><label>Nom <input data-k="name" maxlength="24" value="${esc(s.name)}"></label></div>
            <div class="insp-row"><label>Taille de la pièce <input data-k="w" type="number" min="1" max="128" value="${P()?.w}" style="width:52px"> × <input data-k="h" type="number" min="1" max="128" value="${P()?.h}" style="width:52px"></label></div>
            ${s.kind === 'bar' && s.screen === 'lcd' ? `<div class="insp-row"><label>Cases <input data-k="cells" type="number" min="1" max="20" value="${s.cells ?? 8}" style="width:55px"></label></div>` : ''}
            ${s.screen === 'tft' ? `<div class="insp-row"><label title="Chaque point peut prendre n’importe laquelle des 65 000 couleurs (prend plus de mémoire)"><input type="checkbox" data-k="full"${s.fullColor ? ' checked' : ''}> couleurs libres (65 000)</label></div>` : ''}
            ${s.screen === 'oled' ? `<div class="insp-row"><label title="4 niveaux : l’écran clignote très vite pour montrer les gris (bloc « faire briller … en gris »)"><input type="checkbox" data-k="grey"${s.grey ? ' checked' : ''}> 4 niveaux de gris</label></div>` : ''}
            <div class="insp-row"><button data-a="dup">⧉ Dupliquer</button><button data-a="tolib">⭐ Garder</button><button data-a="del" class="danger">Supprimer</button></div>
            <span class="hint">Dans les blocs (Mon montage) : « afficher le sprite … ». Ils apparaissent quand l’écran ${esc(s.screen.toUpperCase())} est dans le montage.</span>`) : ''}
          ${panel('Nouveau sprite', `<div class="insp-row"><select data-k="newscreen">${opt(SCREENS, newScreen)}</select></div>
            <div class="sp-newgrid">${KINDS.filter(([k]) => kindsFor(newScreen).includes(k)).map(([k, l, info]) => `<button data-new="${k}" title="${esc(info)}">${esc(l)}</button>`).join('')}</div>`)}
          ${panel('Ma bibliothèque', `<div class="ed3-list">${libraryList().map((x, i) => `<button data-lib="${i}" title="Copier dans ce projet">📥 ${esc(x.name)}</button>`).join('') || '<span class="hint">Vide : « ⭐ Garder » range un sprite ici pour tes autres projets.</span>'}</div>
            <div class="insp-row"><button data-a="share">⇄ Exporter / importer</button></div>
            ${sharing ? `<textarea id="sp-share" rows="5" spellcheck="false" placeholder="Colle ici des sprites exportés">${esc(JSON.stringify(libraryList()))}</textarea><div class="insp-row"><button data-a="import">Importer ce texte</button></div><span class="hint">Pour donner tes sprites : copie ce texte et envoie-le. Pour en recevoir : colle le texte reçu puis « Importer ».</span>` : ''}`)}
        </div>
      </div></div>`;
    syncUndo(box, hist);
    paint();
  }

  let previewText = '12:45';
  function paint() {
    const s = cur;
    const p = P();
    if (!s || !p) return;
    const cv = box.querySelector<HTMLCanvasElement>('#sp-cv')!;
    const k = Math.max(4, Math.min(20, Math.floor(560 / Math.max(p.w, p.h * 1.3))));
    cv.width = p.w * k;
    cv.height = p.h * k;
    const g = cv.getContext('2d')!;
    for (let j = 0; j < p.h; j++)
      for (let i = 0; i < p.w; i++) {
        g.fillStyle = cssOf(p.px[j * p.w + i]);
        g.fillRect(i * k, j * k, k - (k > 5 ? 1 : 0), k - (k > 5 ? 1 : 0));
      }
    if (s.screen === 'lcd') {
      g.strokeStyle = 'rgba(255,255,255,.35)';
      for (let x = 5; x < p.w; x += 5) g.strokeRect(x * k - 0.5, 0, 0, p.h * k);
    }
    // preview of the whole sprite
    const pv = box.querySelector<HTMLCanvasElement>('#sp-prev')!;
    const [w, h] = spriteSize(s);
    const z = Math.max(2, Math.min(6, Math.floor(240 / Math.max(w, h))));
    pv.width = (w + 4) * z;
    pv.height = (h + 4) * z;
    const pg = pv.getContext('2d')!;
    pg.fillStyle = pal()[0][0];
    pg.fillRect(0, 0, pv.width, pv.height);
    drawSprite(s, 2, 2, (x, y, c) => {
      pg.fillStyle = cssOf(c);
      pg.fillRect(x * z, y * z, z, z);
    }, test, previewText);
  }

  // drawing with the mouse
  let down: { c: number; x: number; y: number; before: number[] } | null = null;
  const cell = (e: PointerEvent) => {
    const cv = box.querySelector<HTMLCanvasElement>('#sp-cv')!;
    const r = cv.getBoundingClientRect();
    const p = P()!;
    return [Math.floor(((e.clientX - r.left) / r.width) * p.w), Math.floor(((e.clientY - r.top) / r.height) * p.h)];
  };
  const set = (p: SpritePart, x: number, y: number, c: number) => {
    if (tool === 'brush' && c && !patternOn(mo.pattern, x, y, mo.density)) return; // the brush only paints the marks of the pattern
    if (x >= 0 && y >= 0 && x < p.w && y < p.h) p.px[y * p.w + x] = c;
  };
  /** Pixels of a zone, coloured by the pattern / gradient between the background colour and the colour chosen. */
  const fillZone = (p: SpritePart, zone: [number, number][], c: number) => {
    if (!zone.length) return;
    const xs = zone.map(([a]) => a), ys = zone.map(([, b]) => b);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
    for (const [a, b] of zone) p.px[b * p.w + a] = fillColor({ ...mo, c1: mo.bg, c2: c, mix: cur?.fullColor ? mix565 : cur?.grey ? (x: number, y: number, t: number) => Math.round(x + (y - x) * t) : undefined }, a - x0, b - y0, w, h);
  };
  const shape = (p: SpritePart, x0: number, y0: number, x1: number, y1: number, c: number) => {
    if (tool === 'line') {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) set(p, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
    } else for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (x === x0 || x === x1 || y === y0 || y === y1) set(p, x, y, c);
  };
  box.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).id !== 'sp-cv') return;
    e.preventDefault();
    const p = P()!;
    const [x, y] = cell(e);
    const c = e.button === 2 ? 0 : color;
    hist.push();
    if (tool === 'pfill') {
      // the zone of the same colour as the clicked pixel, filled with the pattern / gradient
      const from = p.px[y * p.w + x];
      const zone: [number, number][] = [];
      const seen = new Set<number>();
      const todo = [[x, y]];
      while (todo.length) {
        const [a, b] = todo.pop()!;
        if (a < 0 || b < 0 || a >= p.w || b >= p.h || seen.has(b * p.w + a) || p.px[b * p.w + a] !== from) continue;
        seen.add(b * p.w + a);
        zone.push([a, b]);
        todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
      fillZone(p, zone, c);
      paint();
      return save();
    }
    if (tool === 'fill') {
      const from = p.px[y * p.w + x];
      if (from === c) return;
      const todo = [[x, y]];
      while (todo.length) {
        const [a, b] = todo.pop()!;
        if (a < 0 || b < 0 || a >= p.w || b >= p.h || p.px[b * p.w + a] !== from) continue;
        p.px[b * p.w + a] = c;
        todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
      paint();
      return save();
    }
    down = { c, x, y, before: [...p.px] };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (tool === 'pen' || tool === 'brush') set(p, x, y, c);
    paint();
  });
  box.addEventListener('pointermove', (e) => {
    if (!down) return;
    const p = P()!;
    const [x, y] = cell(e);
    if (tool === 'pen' || tool === 'brush') {
      shape(p, down.x, down.y, x, y, down.c);
      down.x = x;
      down.y = y;
    } else {
      p.px = [...down.before];
      shape(p, down.x, down.y, x, y, down.c);
    }
    paint();
  });
  box.addEventListener('pointerup', () => {
    if (!down) return;
    down = null;
    save();
  });
  box.addEventListener('contextmenu', (e) => {
    if ((e.target as HTMLElement).id === 'sp-cv') e.preventDefault();
  });

  box.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const d = (k: string) => t.closest<HTMLElement>(`[data-${k}]`)?.dataset[k];
    const s = cur;
    if (d('pick')) {
      cur = state.sprites.find((x) => x.id === d('pick')) ?? cur;
      partIdx = 0;
      color = 1;
      return render();
    }
    if (d('new')) {
      hist.push();
      cur = newSprite(d('new') as SpriteKind, newScreen, state.sprites.length + 1);
      state.sprites.push(cur);
      partIdx = 0;
      color = 1;
      save();
      return render();
    }
    if (d('lib')) {
      hist.push();
      const src = libraryList()[Number(d('lib'))];
      if (src) {
        cur = { ...JSON.parse(JSON.stringify(src)), id: uid() };
        state.sprites.push(cur!);
        partIdx = 0;
        save();
      }
      return render();
    }
    if (d('part')) {
      partIdx = Number(d('part'));
      return render();
    }
    if (d('color565')) {
      color = Number(d('color565'));
      return render();
    }
    if (d('color')) {
      color = Number(d('color'));
      return render();
    }
    if (d('tool')) {
      tool = d('tool') as any;
      return render();
    }
    const ed = d('ed');
    if (ed === 'close' || e.target === box) return close();
    if (ed === 'undo') return hist.undo();
    if (ed === 'redo') return hist.redo();
    const a = d('a');
    if (a === 'importimg') {
      importing = !importing;
      return render();
    }
    if (a === 'pickfile') return (box.querySelector('#sp-file') as HTMLInputElement).click();
    if (a === 'pastetext') {
      const bm = decodeText((box.querySelector('#sp-paste') as HTMLTextAreaElement).value, { w: imo.w, h: imo.h, vertical: imo.vertical });
      if (!bm) return msg('Aucune image trouvée dans ce texte (il faut des 0x.., un XBM ou un PBM).');
      imported = bm;
      return applyImport();
    }
    if (a === 'share') {
      sharing = !sharing;
      return render();
    }
    if (a === 'import') {
      let list: Sprite[] = [];
      try {
        const got = JSON.parse((box.querySelector('#sp-share') as HTMLTextAreaElement).value);
        list = (Array.isArray(got) ? got : [got]).filter(validSprite);
      } catch {
        /* not JSON: the message below says it */
      }
      const lib = libraryList();
      const text = (x: Sprite) => JSON.stringify({ ...x, id: '' });
      const known = new Set(lib.map(text));
      const fresh = list.filter((x) => !known.has(text(x))); // the list shown is the library itself: importing it again must not double it
      for (const x of fresh) lib.push({ ...x, id: uid() });
      librarySave(lib);
      tell(!list.length ? 'Ce texte ne contient pas de sprite. Colle le texte entier copié depuis « Exporter / importer ».' : fresh.length ? `${fresh.length} sprite(s) ajouté(s) à la bibliothèque.` : 'Ces sprites sont déjà dans la bibliothèque.');
      return render();
    }
    if (!s) return;
    const p = P()!;
    if (['dup', 'del', 'addpart', 'rmpart', 'fillall', 'outline', 'shadow', 'clear', 'invert', 'mirror', 'copyprev'].includes(a ?? '')) hist.push();
    if (a === 'dup') {
      cur = { ...JSON.parse(JSON.stringify(s)), id: uid(), name: (s.name + ' copie').slice(0, 24) };
      state.sprites.push(cur!);
    } else if (a === 'del') {
      state.sprites = state.sprites.filter((x) => x !== s);
      cur = state.sprites[0] ?? null;
      partIdx = 0;
    } else if (a === 'tolib') {
      const list = libraryList().filter((x) => x.name !== s.name);
      list.push(JSON.parse(JSON.stringify(s)));
      librarySave(list);
    } else if (a === 'addpart') {
      s.parts.splice(partIdx + 1, 0, { ...JSON.parse(JSON.stringify(p)), name: s.kind === 'states' ? `niveau ${s.parts.length}` : `pose ${s.parts.length + 1}` });
      partIdx++;
    } else if (a === 'rmpart' && s.parts.length > 1) {
      s.parts.splice(partIdx, 1);
      partIdx = Math.max(0, partIdx - 1);
    } else if (a === 'fillall') {
      const zone: [number, number][] = [];
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) zone.push([x, y]);
      fillZone(p, zone, color);
    } else if (a === 'outline') p.px = outline(p.px, p.w, p.h, color);
    else if (a === 'shadow') p.px = shadow(p.px, p.w, p.h, color);
    else if (a === 'clear') p.px.fill(0);
    else if (a === 'invert') p.px = p.px.map((c) => (c ? 0 : color || 1));
    else if (a === 'mirror') {
      const old = [...p.px];
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.px[y * p.w + x] = old[y * p.w + (p.w - 1 - x)];
    } else if (a === 'copyprev' && partIdx > 0) {
      const q = s.parts[partIdx - 1];
      if (q.w === p.w && q.h === p.h) p.px = [...q.px];
    } else return;
    save();
    render();
  });
  const msg = (t: string) => {
    const el = box.querySelector('#sp-imsg');
    if (el) el.textContent = t;
  };
  /** The imported picture into the part shown (all the parts of a set keep the same size). */
  function applyImport() {
    const s = cur;
    const p = P();
    if (!s || !p || !imported) return;
    hist.push();
    let w = p.w, h = p.h;
    if (imo.fit) {
      const max = s.screen === 'matrix' ? [8, 8] : s.screen === 'lcd' ? [40, 16] : s.screen === 'tft' ? [160, 160] : [128, 64];
      const k = Math.min(1, max[0] / imported.w, max[1] / imported.h);
      w = Math.max(1, Math.round(imported.w * k));
      h = Math.max(1, Math.round(imported.h * k));
      if (s.screen === 'lcd') {
        w = Math.max(5, Math.round(w / 5) * 5);
        h = Math.max(8, Math.round(h / 8) * 8);
      }
    }
    const rgb = pal().map(([css]) => hexToRgb(css));
    const mono = (s.screen === 'oled' && !s.grey) || s.screen === 'lcd';
    let px: number[];
    if (s.fullColor && imported.rgba) {
      // free colours: each point keeps its own colour (transparent points become black)
      px = [];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const k = (Math.floor((y * imported.h) / h) * imported.w + Math.floor((x * imported.w) / w)) * 4;
          const a = imported.rgba[k + 3] / 255;
          px.push(a < 0.3 ? 0 : to565(imported.rgba[k], imported.rgba[k + 1], imported.rgba[k + 2]) || 0x0841);
        }
    } else px = toIndices(imported, w, h, mono ? rgb.slice(0, 2) : s.grey ? [[0, 0, 0], [85, 85, 85], [170, 170, 170], [255, 255, 255]] : rgb, imo.dither, imo.invert, mono ? 1 : s.fullColor ? color || 0xffff : Math.max(1, color));
    if (w !== p.w || h !== p.h) {
      for (const q of s.kind === 'gauge' ? [p] : s.parts) {
        const nq = new Array(w * h).fill(0);
        for (let y = 0; y < Math.min(h, q.h); y++) for (let x = 0; x < Math.min(w, q.w); x++) nq[y * w + x] = q.px[y * q.w + x];
        Object.assign(q, { w, h, px: nq });
      }
    }
    p.px = px;
    save();
    render();
    msg(`Importée : ${imported.w}×${imported.h} → ${w}×${h}`);
  }
  box.addEventListener('change', async (e) => {
    const t = e.target as HTMLInputElement;
    if (t.id === 'sp-file') {
      const file = t.files?.[0];
      t.value = '';
      if (!file) return;
      try {
        imported = await decodeFile(file, { w: imo.w, h: imo.h, vertical: imo.vertical });
        applyImport();
      } catch {
        msg('Ce fichier ne peut pas être lu (PNG, JPG, BMP, GIF, XBM, PBM ou tableau C).');
      }
      return;
    }
    const k = t.dataset.k;
    if (!k?.startsWith('im')) return;
    if (k === 'imfit') imo.fit = t.checked;
    else if (k === 'imdither') imo.dither = t.checked;
    else if (k === 'iminv') imo.invert = t.checked;
    else if (k === 'imvert') imo.vertical = t.checked;
    else if (k === 'imw') imo.w = Number(t.value) || 0;
    else if (k === 'imh') imo.h = Number(t.value) || 0;
    e.stopImmediatePropagation();
    // the options apply again to the last picture
    if (imported && (k === 'imfit' || k === 'imdither' || k === 'iminv')) applyImport();
  }, true);
  box.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.k === 'mdens') {
      mo.density = Number(t.value) / 100;
      return;
    }
    if (t.dataset.k === 'test') {
      test = Number(t.value);
      return paint();
    }
    if (t.dataset.k === 'text') {
      previewText = t.value;
      return paint();
    }
  });
  box.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    const k = t.dataset.k;
    const s = cur;
    if (k === 'fc' || k === 'mbgc') {
      const v = to565(parseInt(t.value.slice(1, 3), 16), parseInt(t.value.slice(3, 5), 16), parseInt(t.value.slice(5, 7), 16));
      if (k === 'fc') color = v || 0x0841;
      else mo.bg = v;
      return;
    }
    if (s && ['full', 'grey', 'name', 'min', 'max', 'cells', 'w', 'h'].includes(k ?? '')) hist.push();
    if (k === 'full' && s) {
      // palette ↔ free colours: the drawing keeps its colours
      s.fullColor = t.checked || undefined;
      const P16 = PALETTES.tft.map(([, v]) => v);
      for (const q of s.parts) q.px = q.px.map((c) => (s.fullColor ? P16[c] ?? 0 : nearest565(c, P16)));
      color = s.fullColor ? P16[color] ?? 0xffff : 1;
      mo.bg = 0;
      save();
      return render();
    }
    if (k === 'grey' && s) {
      s.grey = t.checked || undefined;
      for (const q of s.parts) q.px = q.px.map((c) => (s.grey ? (c ? 3 : 0) : c >= 2 ? 1 : 0));
      color = s.grey ? 3 : 1;
      mo.bg = 0;
      save();
      return render();
    }
    if (k === 'mpat' || k === 'mgrad' || k === 'mbg') {
      if (k === 'mpat') mo.pattern = t.value as PatternKind;
      else if (k === 'mgrad') mo.gradient = t.value as GradientKind;
      else mo.bg = Number(t.value) || 0;
      return;
    }
    if (k === 'newscreen') {
      newScreen = t.value as SpriteScreen;
      return render();
    }
    if (!s) return;
    if (k === 'name') s.name = t.value.trim() || 'sprite';
    else if (k === 'min') s.min = Number(t.value) || 0;
    else if (k === 'max') s.max = Number(t.value) || 100;
    else if (k === 'cells') s.cells = Math.max(1, Math.min(20, Number(t.value) || 8));
    else if (k === 'w' || k === 'h') {
      // a new size: the drawing is kept in the top-left corner (all the parts of a set keep the same size)
      const p = P()!;
      const lcd = s.screen === 'lcd';
      let nw = k === 'w' ? Math.max(1, Math.min(lcd ? 40 : 128, Number(t.value) || p.w)) : p.w;
      let nh = k === 'h' ? Math.max(1, Math.min(lcd ? 16 : 128, Number(t.value) || p.h)) : p.h;
      if (lcd) {
        nw = Math.max(5, Math.round(nw / 5) * 5);
        nh = Math.max(8, Math.round(nh / 8) * 8);
      }
      const same = s.kind === 'gauge' ? [p] : s.parts;
      for (const q of same) {
        const px = new Array(nw * nh).fill(0);
        for (let y = 0; y < Math.min(nh, q.h); y++) for (let x = 0; x < Math.min(nw, q.w); x++) px[y * nw + x] = q.px[y * q.w + x];
        Object.assign(q, { w: nw, h: nh, px });
      }
    } else return;
    save();
    render();
  });
  const close = () => box.remove();
  render();
  bindKeys(box, {
    undo: () => hist.undo(),
    redo: () => hist.redo(),
    close,
    tool: (id) => ((tool = id as typeof tool), render()),
  });
}

/** The palette index nearest to an RGB 565 colour. */
function nearest565(c: number, pal: number[]): number {
  if (!c) return 0;
  const f = (v: number) => [(v >> 11) & 31, ((v >> 5) & 63) / 2, v & 31];
  const [r, g, b] = f(c);
  let best = 1, d = Infinity;
  pal.forEach((p, i) => {
    const [r2, g2, b2] = f(p);
    const e = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (e < d) [d, best] = [e, i];
  });
  return best;
}
