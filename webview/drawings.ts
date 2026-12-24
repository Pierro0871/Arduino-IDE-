import { History, Tool, bindKeys, head, panel, syncUndo, toolColumn } from './edshell';
import { fontA00 } from '@wokwi/elements';
import { state, Drawing } from './state';
import { makeEffect, EffectKind, Direction } from './effects';
import { decodeFile, toIndices } from './imageimport';
import { PATTERNS, GRADIENTS, PatternKind, GradientKind, patternOn, fillColor, outline, shadow } from './patterns';

/* Pixel editor for the OLED screen: drawings made of frames (animation), text stamping. */

const W = 128;
let H = 64; // rows of the drawing being edited: 64, or 32 for a 128×32 screen
const toB64 = (a: Uint8Array) => btoa(String.fromCharCode(...a));
const fromB64 = (s: string, h = H) => {
  const n = (W * h) / 8;
  const out = new Uint8Array(n);
  out.set(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).subarray(0, n));
  return out;
};
const getPx = (f: Uint8Array, x: number, y: number) => (f[(y >> 3) * W + x] >> (y & 7)) & 1;
const setPx = (f: Uint8Array, x: number, y: number, on: boolean) => {
  if (x < 0 || y < 0 || x >= W || y >= (f.length * 8) / W) return;
  const i = (y >> 3) * W + x;
  f[i] = on ? f[i] | (1 << (y & 7)) : f[i] & ~(1 << (y & 7));
};

function stampText(f: Uint8Array, text: string, x0: number, y0: number, size: number) {
  let x = x0;
  for (const ch of text.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
    let code = ch === '°' ? 0xdf : ch.charCodeAt(0);
    if (code < 32 || (code > 126 && code !== 0xdf)) code = 63;
    for (let cx = 0; cx < 5; cx++)
      for (let cy = 0; cy < 8; cy++)
        if (fontA00[code * 8 + cy] & (1 << cx))
          for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) setPx(f, x + cx * size + dx, y0 + cy * size + dy, true);
    x += 6 * size;
  }
}

/* Ready-made pictures for the screen: 8×8, « # » is a lit pixel. They are stamped at 3× in the middle. */
const ICONES: [string, string[]][] = [
  ['Soleil', ['...##...', '.#.##.#.', '..####..', '##.##.##', '##.##.##', '..####..', '.#.##.#.', '...##...']],
  ['Cœur', ['........', '.##..##.', '########', '########', '.######.', '..####..', '...##...', '........']],
  ['Flèche haut', ['...##...', '..####..', '.######.', '########', '...##...', '...##...', '...##...', '...##...']],
  ['Flèche bas', ['...##...', '...##...', '...##...', '...##...', '########', '.######.', '..####..', '...##...']],
  ['Flèche gauche', ['...#....', '..##....', '.###....', '########', '.###....', '..##....', '...#....', '........']],
  ['Flèche droite', ['....#...', '....##..', '....###.', '########', '....###.', '....##..', '....#...', '........']],
  ['Pluie', ['..####..', '.######.', '########', '........', '.#..#..#', '#..#..#.', '.#..#..#', '........']],
  ['Coche', ['........', '......#.', '.....##.', '#...##..', '##.##...', '.###....', '..#.....', '........']],
  ['Croix', ['........', '##....##', '.##..##.', '..####..', '..####..', '.##..##.', '##....##', '........']],
  ['Alerte', ['...##...', '...##...', '...##...', '...##...', '...##...', '........', '...##...', '........']],
];

/** onInsert: puts the drawing in the program (a block showing it, or playing it when it has several images). */
export function openDrawings(onChange: () => void, onInsert?: (d: Drawing, ms: number) => void) {
  if (document.getElementById('drawings')) return;
  if (!state.drawings.length) state.drawings.push({ id: 'd' + Date.now().toString(36), name: 'smiley', frames: [toB64(smiley())] });
  let drawing: Drawing = state.drawings[0];
  H = drawing.h ?? 64;
  let frame = 0;
  let tool: 'pen' | 'eraser' | 'text' | 'line' | 'rect' | 'circle' | 'fill' | 'brush' | 'pfill' = 'pen';
  // undo / redo: all the drawings (pixels, images of the animation, new or deleted drawings)
  const hist = new History<string>(
    () => {
      drawing.frames[frame] = toB64(pixels);
      return JSON.stringify({ drawings: state.drawings, id: drawing.id, frame });
    },
    (v) => {
      const o = JSON.parse(v);
      state.drawings = o.drawings;
      drawing = state.drawings.find((d) => d.id === o.id) ?? state.drawings[0];
      H = drawing.h ?? 64;
      canvas.height = H * 4;
      frame = Math.min(o.frame, drawing.frames.length - 1);
      pixels = fromB64(drawing.frames[frame]);
      draw();
      thumbs();
      list();
      onChange();
      syncUndo(box, hist);
    },
  );
  const remember = () => {
    hist.push();
    syncUndo(box, hist);
  };
  let playing: number | null = null;

  const box = document.createElement('div');
  box.id = 'drawings';
  const TOOLS: Tool[] = [
    { id: 'pen', icon: '✏', label: 'Crayon' },
    { id: 'eraser', icon: '⌫', label: 'Gomme' },
    { id: 'line', icon: '╱', label: 'Trait' },
    { id: 'rect', icon: '▭', label: 'Rectangle' },
    { id: 'circle', icon: '◯', label: 'Cercle' },
    { id: 'fill', icon: '🪣', label: 'Remplir' },
    { id: 'brush', icon: '🖌', label: 'Brosse motif' },
    { id: 'pfill', icon: '▦', label: 'Remplir avec le motif' },
    { id: 'text', icon: 'T', label: 'Texte' },
  ];
  box.innerHTML = `
  <div class="dr-panel ed3">
    ${head('🎨 Dessins pour l’écran OLED', '<span id="dr-hint">Clic gauche : dessiner · clic droit : effacer · écran 128×64</span>').replace('data-ed="close"', 'id="dr-close"')}
    <div class="ps3">
      ${toolColumn(TOOLS, 'pen', '<button id="dr-help" data-label="Comment ça marche ?" title="Comment ça marche ?">?</button>').replace('data-ed="undo"', 'id="dr-undo"').replace('data-ed="redo"', 'id="dr-redo"')}
      <div class="ps3-stage">
        <div class="ed3-opts">
          <label title="Formes remplies"><input id="dr-filled" type="checkbox"> plein</label>
          <input id="dr-text" value="Bonjour" maxlength="21" hidden><select id="dr-size" hidden><option value="1">petit</option><option value="2">grand</option></select>
          <span class="dr-motif">Motif <select id="dr-mpat">${PATTERNS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><select id="dr-mgrad">${GRADIENTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><label title="Combien de points (sans dégradé)">densité <input id="dr-mdens" type="range" min="0" max="100" value="50"></label></span>
          <span class="ps-sep-v"></span>
          <span class="dr-move" title="Décaler tout le dessin d’un pixel (ou flèches du clavier)"><button data-move="-1,0">←</button><button data-move="1,0">→</button><button data-move="0,-1">↑</button><button data-move="0,1">↓</button></span>
          <button id="dr-clear">Tout effacer</button><button id="dr-invert">Inverser</button><button id="dr-outline" title="Un contour autour du dessin">◌ Contour</button><button id="dr-shadow" title="Une ombre en bas à droite">◢ Ombre</button>
        </div>
        <canvas id="dr-canvas" width="512" height="256"></canvas>
        <div class="dr-frames-head">Images de l’animation <button id="dr-add">+ Image vide</button><button id="dr-dup">⧉ Dupliquer</button><button id="dr-fx-toggle" title="Créer des images d’animation à partir de celle-ci : glissement, clignotement, rideau…">✨ Effets</button><button id="dr-rmf">Supprimer l’image</button><label title="Montre en transparence l’image d’avant, pour bien placer le mouvement"><input id="dr-onion" type="checkbox" checked> voir l’image d’avant</label>
          <button id="dr-play">▶ Aperçu</button><label><input id="dr-ms" type="number" value="150" min="20" step="10"> ms par image</label><button id="dr-insert" class="primary" title="Ajouter au programme un bloc qui affiche ce dessin (ou le joue, s’il a plusieurs images)">➕ Ajouter au programme</button></div>
        <div class="dr-fx" id="dr-fx-panel" hidden>
          <label>Effet <select id="dr-fx-kind"><option value="glisser">Glisser</option><option value="clignoter">Clignoter (image et négatif)</option><option value="rideau">Rideau qui se lève</option><option value="dissolution">Apparition pixel par pixel</option></select></label>
          <label id="dr-fx-dirlab">Sens <select id="dr-fx-dir"><option value="gauche">← gauche</option><option value="droite">→ droite</option><option value="haut">↑ haut</option><option value="bas">↓ bas</option><option value="haut-gauche">↖ haut-gauche</option><option value="haut-droite">↗ haut-droite</option><option value="bas-gauche">↙ bas-gauche</option><option value="bas-droite">↘ bas-droite</option></select></label>
          <label>Images <input id="dr-fx-n" type="number" value="12" min="2" max="64"></label>
          <label id="dr-fx-looplab"><input id="dr-fx-loop" type="checkbox" checked> boucle sans trou</label>
          <label>Où <select id="dr-fx-mode"><option value="ajouter">après cette image</option><option value="remplacer">remplacer toutes les images</option></select></label>
          <button id="dr-fx-go" class="primary">Créer l’effet</button>
        </div>
        <div id="dr-frames"></div>
        <div class="dr-guide" id="dr-guide" hidden>
          <b>Faire un dessin</b>
          <ol><li>Choisis un outil à gauche : ✏ crayon (B), ╱ trait (L), ▭ rectangle (U), ◯ cercle (O), 🪣 remplir (G), T texte (T). Clic droit = effacer.</li>
          <li>Pas d’idée ? Prends une <b>icône</b> ou une <b>animation toute prête</b> (à droite), puis modifie-la.</li>
          <li>Une photo ? <b>🖼 Importer une image</b> : elle devient noir et blanc.</li>
          <li>Une erreur ? <b>Ctrl+Z</b> annule, <b>Ctrl+Y</b> refait.</li></ol>
          <b>Faire une animation</b>
          <ol><li>Clique <b>⧉ Dupliquer</b> : tu as une 2ᵉ image identique.</li>
          <li>Change un peu la 2ᵉ image (décale avec ← → ↑ ↓). L’image d’avant se voit en transparence.</li>
          <li>Recommence, puis <b>▶ Aperçu</b>. Plus le nombre de ms est petit, plus ça va vite.</li>
          <li>Ou bien <b>✨ Effets</b> : glisser, clignoter, rideau… fabriquent les images pour toi.</li></ol>
          <b>Le mettre sur l’écran</b>
          <ol><li>Clique <b>➕ Ajouter au programme</b> : un bloc apparaît dans le programme.</li>
          <li>Teste avec <b>▶ Simuler</b>, puis téléverse sur la carte.</li></ol>
          <p>Astuce : un écran OLED a 128×64 pixels. Les traits d’1 pixel sont fins : fais-les de 2 pixels pour bien les voir.</p>
        </div>
      </div>
      <div class="ps3-side">
        ${panel('Dessins', `<div id="dr-items" class="ed3-list"></div>
          <div class="insp-row"><select id="dr-new-size" title="Taille de l’écran pour ce dessin"><option value="64">128×64</option><option value="32">128×32</option></select><button id="dr-new">+ Nouveau</button><button id="dr-dupdraw" title="Une copie de ce dessin (ou de cette animation), pour la modifier sans toucher à l’original">⧉ Dupliquer</button></div>`)}
        ${panel('Propriétés', `<div class="insp-row"><label>Nom <input id="dr-name" maxlength="20"></label></div><div class="insp-row"><button id="dr-del" class="danger">Supprimer le dessin</button></div>`)}
        ${panel('Ajouter', `<div class="insp-row"><select id="dr-icon" title="Dessin prêt à insérer au centre de l’image">${ICONES.map(([n], i) => `<option value="${i}">${n}</option>`).join('')}</select><button id="dr-stamp">+ Insérer l’icône</button></div>
          <div class="insp-row"><select id="dr-tpl" title="Animation toute prête, à modifier ensuite">${MODELES.map(([n], i) => `<option value="${i}">${n}</option>`).join('')}</select><button id="dr-tpl-go" title="Crée un nouveau dessin avec cette animation">✨ Animation toute prête</button></div>
          <div class="insp-row"><button id="dr-import" title="Charger une image (PNG, JPG…) et la convertir en noir et blanc pour l’écran">🖼 Importer une image</button><select id="dr-dither" title="Comment transformer les gris en noir et blanc"><option value="1">dégradés (tramé)</option><option value="0">net (seuil)</option></select><input type="file" id="dr-file" accept="image/*,.xbm,.pbm,.h,.c,.txt" hidden></div>`)}
      </div>
    </div>
  </div>`;
  document.body.appendChild(box);
  const $ = <T extends HTMLElement>(id: string) => box.querySelector('#' + id) as T;
  const canvas = $<HTMLCanvasElement>('dr-canvas');
  canvas.height = H * 4;
  const ctx = canvas.getContext('2d')!;
  let pixels = fromB64(drawing.frames[0]);

  const save = () => {
    drawing.frames[frame] = toB64(pixels);
    onChange();
  };

  function draw(f = pixels) {
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, 512, H * 4);
    if (f === pixels && playing === null && frame > 0 && $<HTMLInputElement>('dr-onion').checked) {
      const prev = fromB64(drawing.frames[frame - 1]);
      ctx.fillStyle = 'rgba(255,170,80,.28)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getPx(prev, x, y)) ctx.fillRect(x * 4, y * 4, 4, 4);
    }
    ctx.fillStyle = '#8cdcff';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getPx(f, x, y)) ctx.fillRect(x * 4, y * 4, 4, 4);
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) (ctx.moveTo(x * 4 + 0.5, 0), ctx.lineTo(x * 4 + 0.5, H * 4));
    for (let y = 0; y <= H; y += 8) (ctx.moveTo(0, y * 4 + 0.5), ctx.lineTo(512, y * 4 + 0.5));
    ctx.stroke();
  }

  function thumbs() {
    const host = $('dr-frames');
    host.innerHTML = '';
    drawing.frames.forEach((f64, i) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      c.className = i === frame ? 'on' : '';
      c.title = `Image n° ${i + 1}`;
      const g = c.getContext('2d')!;
      const f = i === frame ? pixels : fromB64(f64);
      g.fillStyle = '#060a14';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#8cdcff';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getPx(f, x, y)) g.fillRect(x, y, 1, 1);
      c.onclick = () => selectFrame(i);
      const wrap = document.createElement('div');
      wrap.className = 'dr-thumb';
      wrap.append(c, Object.assign(document.createElement('span'), { textContent: String(i + 1) }));
      host.appendChild(wrap);
    });
  }

  function list() {
    const host = $('dr-items');
    host.innerHTML = '';
    for (const d of state.drawings) {
      const b = document.createElement('button');
      b.textContent = `${d.name} (${d.frames.length}) · 128×${d.h ?? 64}`;
      b.className = d === drawing ? 'on' : '';
      b.onclick = () => selectDrawing(d);
      host.appendChild(b);
    }
    $<HTMLInputElement>('dr-name').value = drawing.name;
  }

  function selectFrame(i: number) {
    drawing.frames[frame] = toB64(pixels);
    frame = i;
    pixels = fromB64(drawing.frames[i]);
    draw();
    thumbs();
  }
  function selectDrawing(d: Drawing) {
    drawing.frames[frame] = toB64(pixels);
    drawing = d;
    H = d.h ?? 64;
    canvas.height = H * 4;
    frame = 0;
    pixels = fromB64(d.frames[0]);
    draw();
    thumbs();
    list();
  }

  // Drawing with the mouse
  let painting: boolean | null = null;
  let shape: { x: number; y: number; on: boolean; base: Uint8Array } | null = null;
  const HINTS: Record<string, string> = {
    pen: 'Clic gauche : dessiner · clic droit : effacer',
    eraser: 'Passe sur les pixels pour les effacer',
    line: 'Appuie, glisse puis lâche : un trait droit',
    rect: 'Appuie sur un coin, glisse jusqu’au coin opposé',
    circle: 'Appuie au centre, glisse pour choisir la taille',
    fill: 'Clique dans une zone fermée pour la remplir (clic droit : la vider)',
    text: 'Clique où le texte doit commencer',
    brush: 'Peins : seuls les points du motif choisi s’allument',
    pfill: 'Clique dans une zone : elle se remplit avec le motif ou le dégradé choisi',
  };
  let last = [0, 0];
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * W), Math.floor(((e.clientY - r.top) / r.height) * H)];
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const [x, y] = at(e);
    remember();
    if (tool === 'pfill') {
      // the zone of the same colour, filled with the pattern / gradient
      const from = getPx(pixels, x, y);
      const zone: [number, number][] = [];
      const seen = new Set<number>();
      const todo = [[x, y]];
      while (todo.length) {
        const [a, b] = todo.pop()!;
        if (a < 0 || b < 0 || a >= W || b >= H || seen.has(b * W + a) || getPx(pixels, a, b) !== from) continue;
        seen.add(b * W + a);
        zone.push([a, b]);
        todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
      const xs = zone.map(([a]) => a), ys = zone.map(([, b]) => b);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
      const o = { pattern: $<HTMLSelectElement>('dr-mpat').value as PatternKind, gradient: $<HTMLSelectElement>('dr-mgrad').value as GradientKind, density: Number($<HTMLInputElement>('dr-mdens').value) / 100, c1: 0, c2: e.button === 2 ? 0 : 1 };
      for (const [a, b] of zone) setPx(pixels, a, b, fillColor(o, a - x0, b - y0, w, h) === 1);
      draw();
      save();
      thumbs();
      return;
    }
    if (tool === 'fill') {
      fillArea(pixels, x, y, e.button !== 2, H);
      draw();
      save();
      thumbs();
      return;
    }
    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      shape = { x, y, on: e.button !== 2, base: pixels.slice() };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (tool === 'text') {
      stampText(pixels, $<HTMLInputElement>('dr-text').value, x, y, Number($<HTMLSelectElement>('dr-size').value));
      draw();
      save();
      thumbs();
      return;
    }
    painting = e.button !== 2 && (tool === 'pen' || tool === 'brush');
    canvas.setPointerCapture(e.pointerId);
    last = [x, y];
    if (!(tool === 'brush' && painting && !patternOn($<HTMLSelectElement>('dr-mpat').value as PatternKind, x, y, Number($<HTMLInputElement>('dr-mdens').value) / 100))) setPx(pixels, x, y, painting);
    draw();
  });
  const asList = () => Array.from({ length: W * H }, (_, k) => getPx(pixels, k % W, Math.floor(k / W)));
  const fromList = (l: number[]) => l.forEach((v, k) => setPx(pixels, k % W, Math.floor(k / W), !!v));
  $('dr-outline').onclick = () => {
    remember();
    fromList(outline(asList(), W, H, 1));
    draw();
    save();
    thumbs();
  };
  $('dr-shadow').onclick = () => {
    remember();
    fromList(shadow(asList(), W, H, 1));
    draw();
    save();
    thumbs();
  };
  canvas.addEventListener('pointermove', (e) => {
    if (shape) {
      const [x, y] = at(e);
      pixels.set(shape.base);
      drawShape(pixels, tool, shape.x, shape.y, x, y, shape.on, $<HTMLInputElement>('dr-filled').checked);
      draw();
      return;
    }
    if (painting === null) return;
    const [x, y] = at(e);
    // join with the previous point so fast strokes have no gaps
    const steps = Math.max(Math.abs(x - last[0]), Math.abs(y - last[1]), 1);
    for (let i = 1; i <= steps; i++) {
      const px = Math.round(last[0] + ((x - last[0]) * i) / steps), py = Math.round(last[1] + ((y - last[1]) * i) / steps);
      // the brush only paints the marks of the pattern
      if (tool === 'brush' && painting && !patternOn($<HTMLSelectElement>('dr-mpat').value as PatternKind, px, py, Number($<HTMLInputElement>('dr-mdens').value) / 100)) continue;
      setPx(pixels, px, py, painting);
    }
    last = [x, y];
    draw();
  });
  canvas.addEventListener('pointerup', () => {
    if (shape) {
      shape = null;
      save();
      thumbs();
      return;
    }
    if (painting === null) return;
    painting = null;
    save();
    thumbs();
  });

  box.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((b) => {
    b.onclick = () => {
      tool = b.dataset.tool as typeof tool;
      box.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('on', x === b));
      $('dr-text').hidden = $('dr-size').hidden = tool !== 'text';
      $('dr-hint').textContent = HINTS[tool] + ` · écran 128×${H}`;
    };
  });
  $('dr-name').oninput = () => {
    drawing.name = $<HTMLInputElement>('dr-name').value.trim() || 'dessin';
    onChange();
    list();
  };
  $('dr-import').onclick = () => $<HTMLInputElement>('dr-file').click();
  $<HTMLInputElement>('dr-file').onchange = async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (/\.(xbm|pbm|h|c|txt)$/i.test(file.name)) {
      // monochrome formats written as text (XBM, PBM, C array): read as they are
      try {
        const bm = await decodeFile(file); // its own size, centred; reduced only when it is larger than the screen
        const k = Math.min(1, W / bm.w, H / bm.h);
        const w = Math.max(1, Math.round(bm.w * k)), h = Math.max(1, Math.round(bm.h * k));
        const x0 = (W - w) >> 1, y0 = (H - h) >> 1;
        const idx = toIndices(bm, w, h, [[0, 0, 0], [255, 255, 255]], false, false);
        remember();
        pixels.fill(0);
        idx.forEach((v, i) => v && setPx(pixels, x0 + (i % w), y0 + Math.floor(i / w), true));
      } catch {
        $('dr-hint').textContent = 'Ce fichier ne contient pas d’image reconnue (XBM, PBM ou tableau 0x…).';
        return;
      }
    } else {
      let img: ImageBitmap;
      try {
        img = await createImageBitmap(file);
      } catch {
        $('dr-hint').textContent = 'Cette image ne peut pas être lue. Essaie un PNG, un JPG ou un BMP.';
        return;
      }
      remember();
      pixels.set(monochrome(img, $<HTMLSelectElement>('dr-dither').value === '1'));
    }
    draw();
    save();
    thumbs();
    $('dr-hint').textContent = `Image importée sur l’image n° ${frame + 1} (écran 128×64).`;
  };
  $('dr-stamp').onclick = () => {
    remember();
    const [, rows] = ICONES[Number($<HTMLSelectElement>('dr-icon').value) || 0];
    const k = 3;
    const x0 = Math.round((W - 8 * k) / 2);
    const y0 = Math.round((H - 8 * k) / 2);
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '#') return;
      for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) setPx(pixels, x0 + x * k + dx, y0 + y * k + dy, true);
    }));
    draw();
    save();
    thumbs();
  };
  $('dr-clear').onclick = () => {
    remember();
    pixels.fill(0);
    draw();
    save();
    thumbs();
  };
  $('dr-invert').onclick = () => {
    remember();
    for (let i = 0; i < pixels.length; i++) pixels[i] ^= 0xff;
    draw();
    save();
    thumbs();
  };
  $('dr-dupdraw').onclick = () => {
    remember();
    drawing.frames[frame] = toB64(pixels);
    const d: Drawing = { ...JSON.parse(JSON.stringify(drawing)), id: 'd' + Date.now().toString(36), name: (drawing.name + ' copie').slice(0, 20) };
    state.drawings.push(d);
    onChange();
    selectDrawing(d);
  };
  $('dr-new').onclick = () => {
    remember();
    const h = Number($<HTMLSelectElement>('dr-new-size').value) === 32 ? 32 : 64;
    const d: Drawing = { id: 'd' + Date.now().toString(36), name: 'dessin ' + (state.drawings.length + 1), frames: [toB64(new Uint8Array((W * h) / 8))], h };
    state.drawings.push(d);
    onChange();
    selectDrawing(d);
  };
  $('dr-del').onclick = () => {
    remember();
    if (state.drawings.length < 2) {
      pixels.fill(0);
      drawing.frames = [toB64(pixels)];
      frame = 0;
    } else {
      state.drawings.splice(state.drawings.indexOf(drawing), 1);
      drawing = state.drawings[0];
      frame = 0;
      pixels = fromB64(drawing.frames[0]);
    }
    onChange();
    draw();
    thumbs();
    list();
  };
  $('dr-add').onclick = () => {
    remember();
    drawing.frames.splice(frame + 1, 0, toB64(new Uint8Array((W * H) / 8)));
    onChange();
    selectFrame(frame + 1);
    list();
  };
  $('dr-dup').onclick = () => {
    remember();
    drawing.frames[frame] = toB64(pixels);
    drawing.frames.splice(frame + 1, 0, drawing.frames[frame]);
    onChange();
    selectFrame(frame + 1);
    list();
  };
  $('dr-rmf').onclick = () => {
    remember();
    if (drawing.frames.length < 2) return;
    drawing.frames.splice(frame, 1);
    frame = Math.min(frame, drawing.frames.length - 1);
    pixels = fromB64(drawing.frames[frame]);
    onChange();
    draw();
    thumbs();
    list();
  };
  $('dr-play').onclick = () => {
    if (playing !== null) {
      clearInterval(playing);
      playing = null;
      $('dr-play').textContent = '▶ Aperçu';
      draw();
      return;
    }
    drawing.frames[frame] = toB64(pixels);
    let k = 0;
    $('dr-play').textContent = '■ Stop';
    playing = window.setInterval(() => draw(fromB64(drawing.frames[k++ % drawing.frames.length])), Math.max(20, Number($<HTMLInputElement>('dr-ms').value) || 150));
  };
  // Effects: frames made from the picture shown now
  const fxKind = () => $<HTMLSelectElement>('dr-fx-kind').value as EffectKind;
  const syncFx = () => {
    const k = fxKind();
    $('dr-fx-dirlab').hidden = k !== 'glisser' && k !== 'rideau';
    $('dr-fx-looplab').hidden = k !== 'glisser';
  };
  $('dr-fx-kind').onchange = syncFx;
  syncFx();
  $('dr-fx-toggle').onclick = () => {
    $('dr-fx-panel').hidden = !$('dr-fx-panel').hidden;
  };
  $('dr-fx-go').onclick = () => {
    remember();
    drawing.frames[frame] = toB64(pixels);
    const made = makeEffect(fromB64(drawing.frames[frame]), {
      kind: fxKind(),
      frames: Number($<HTMLInputElement>('dr-fx-n').value) || 12,
      direction: $<HTMLSelectElement>('dr-fx-dir').value as Direction,
      loop: $<HTMLInputElement>('dr-fx-loop').checked,
      h: H as 32 | 64,
    }).map(toB64);
    if ($<HTMLSelectElement>('dr-fx-mode').value === 'remplacer') {
      drawing.frames = made;
      frame = 0;
    } else {
      drawing.frames.splice(frame + 1, 0, ...made);
      frame = frame + 1;
    }
    pixels = fromB64(drawing.frames[frame]);
    onChange();
    draw();
    thumbs();
    list();
  };
  $('dr-insert').onclick = () => {
    drawing.frames[frame] = toB64(pixels);
    onChange();
    onInsert?.(drawing, Math.max(20, Number($<HTMLInputElement>('dr-ms').value) || 150));
    $('dr-hint').textContent = `« ${drawing.name} » est dans le programme : regarde les blocs.`;
  };
  $('dr-undo').onclick = () => hist.undo();
  $('dr-redo').onclick = () => hist.redo();
  const shift = (dx: number, dy: number) => {
    remember();
    const old = pixels.slice();
    pixels.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getPx(old, x, y)) setPx(pixels, x + dx, y + dy, true);
    draw();
    save();
    thumbs();
  };
  box.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) => {
    const [dx, dy] = b.dataset.move!.split(',').map(Number);
    b.onclick = () => shift(dx, dy);
  });
  bindKeys(box, {
    undo: () => hist.undo(),
    redo: () => hist.redo(),
    close: () => $('dr-close').click(),
    tool: (id) => box.querySelector<HTMLButtonElement>(`.ps-tools [data-tool="${id}"]`)?.click(),
    arrow: (dx, dy) => shift(dx, dy),
  });
  $('dr-onion').onchange = () => draw();
  $('dr-help').onclick = () => ($('dr-guide').hidden = !$('dr-guide').hidden);
  $('dr-tpl-go').onclick = () => {
    remember();
    const i = Number($<HTMLSelectElement>('dr-tpl').value) || 0;
    const [name, make] = MODELES[i];
    const d: Drawing = { id: 'd' + Date.now().toString(36), name: name.toLowerCase().slice(0, 20), frames: make(H, $<HTMLInputElement>('dr-text').value || 'Bonjour').map(toB64), h: H as 32 | 64 };
    if (H === 64) delete d.h;
    state.drawings.push(d);
    onChange();
    selectDrawing(d);
    $('dr-hint').textContent = `« ${name} » créé (${d.frames.length} images). Clique ▶ Aperçu, puis ➕ Ajouter au programme.`;
  };
  $('dr-close').onclick = () => {
    if (playing !== null) clearInterval(playing);
    drawing.frames[frame] = toB64(pixels);
    onChange();
    box.remove();
  };

  draw();
  thumbs();
  list();
  syncUndo(box, hist);
}

/** An image as the screen shows it: 128×64, black and white. Dithering spreads the grey between the dots. */
function monochrome(img: ImageBitmap, dither: boolean): Uint8Array {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const k = Math.min(W / img.width, H / img.height); // proportions kept, centred
  g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  const data = g.getImageData(0, 0, W, H).data;
  const lum = new Float32Array(W * H);
  let sum = 0, seen = 0;
  for (let i = 0; i < W * H; i++) {
    const a = data[i * 4 + 3] / 255;
    lum[i] = a * (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]); // on black
    sum += lum[i];
    seen += a;
  }
  // a dark drawing on a transparent background would vanish on the black screen: the drawing is what lights up
  const area = img.width * k * img.height * k;
  if (seen < area * 0.95 && sum / (seen || 1) < 96) for (let i = 0; i < W * H; i++) lum[i] = 255 * (data[i * 4 + 3] / 255) - lum[i];
  const out = new Uint8Array((W * H) / 8);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const old = lum[y * W + x];
      const on = old >= 128;
      if (on) setPx(out, x, y, true);
      if (dither) {
        const err = old - (on ? 255 : 0);
        const spread = (xx: number, yy: number, f: number) => {
          if (xx >= 0 && xx < W && yy < H) lum[yy * W + xx] += err * f;
        };
        spread(x + 1, y, 7 / 16);
        spread(x - 1, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + 1, y + 1, 1 / 16);
      }
    }
  return out;
}

function smiley(): Uint8Array {
  const f = new Uint8Array(1024);
  for (let a = 0; a < 360; a += 1) {
    const r = (a * Math.PI) / 180;
    setPx(f, Math.round(64 + 28 * Math.cos(r)), Math.round(32 + 28 * Math.sin(r)), true);
    if (a > 20 && a < 160) setPx(f, Math.round(64 + 17 * Math.cos(r)), Math.round(34 + 14 * Math.sin(r)), true);
  }
  for (const [x, y] of [[54, 22], [74, 22]]) for (let dx = -2; dx <= 2; dx++) for (let dy = -3; dy <= 3; dy++) setPx(f, x + dx, y + dy, true);
  return f;
}

/** Line, rectangle or circle from (x0,y0) to (x1,y1). */
function drawShape(f: Uint8Array, kind: string, x0: number, y0: number, x1: number, y1: number, on: boolean, filled: boolean) {
  [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
  if (kind === 'line') {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) setPx(f, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), on);
  } else if (kind === 'rect') {
    const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
    const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) if (filled || x === ax || x === bx || y === ay || y === by) setPx(f, x, y, on);
  } else {
    const r = Math.round(Math.hypot(x1 - x0, y1 - y0));
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (filled ? d <= r + 0.5 : Math.abs(d - r) < 0.6) setPx(f, x0 + x, y0 + y, on);
      }
  }
}

/** Fills the area around (x,y) that has the same colour. */
function fillArea(f: Uint8Array, x: number, y: number, on: boolean, h: number) {
  const want = on ? 1 : 0;
  if (x < 0 || y < 0 || x >= W || y >= h || getPx(f, x, y) === want) return;
  const todo = [[x, y]];
  while (todo.length) {
    const [px, py] = todo.pop()!;
    if (px < 0 || py < 0 || px >= W || py >= h || getPx(f, px, py) === want) continue;
    setPx(f, px, py, on);
    todo.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
}

const blank = (h: number) => new Uint8Array((W * h) / 8);
/** Ready-made animations: [name, frames for a screen h rows high]. */
const MODELES: [string, (h: number, text: string) => Uint8Array[]][] = [
  ['Balle qui rebondit', (h) => Array.from({ length: 16 }, (_, k) => {
    const f = blank(h);
    const t = k / 16;
    const x = Math.round(8 + t * (W - 16));
    const y = Math.round(h - 7 - Math.abs(Math.sin(t * Math.PI * 3)) * (h - 16));
    drawShape(f, 'circle', x, y, x + 5, y, true, true);
    drawShape(f, 'line', 0, h - 1, W - 1, h - 1, true, false);
    return f;
  })],
  ['Chargement', (h) => Array.from({ length: 11 }, (_, k) => {
    const f = blank(h);
    stampText(f, `Chargement ${k * 10}%`, 4, h / 2 - 14, 1);
    drawShape(f, 'rect', 4, h / 2, W - 5, h / 2 + 10, true, false);
    if (k) drawShape(f, 'rect', 6, h / 2 + 2, 6 + Math.round(((W - 13) * k) / 10), h / 2 + 8, true, true);
    return f;
  })],
  ['Cœur qui bat', (h) => [3, 4, 5, 4].map((k) => {
    const f = blank(h);
    const rows = ICONES[1][1];
    const x0 = Math.round((W - 8 * k) / 2);
    const y0 = Math.round((h - 8 * k) / 2);
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '#') for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) setPx(f, x0 + x * k + dx, y0 + y * k + dy, true);
    }));
    return f;
  })],
  ['Texte qui défile', (h, text) => {
    const size = h === 64 ? 2 : 1;
    const len = text.length * 6 * size;
    const n = Math.ceil((W + len) / 4);
    return Array.from({ length: n }, (_, k) => {
      const f = blank(h);
      stampText(f, text, W - k * 4, Math.round((h - 8 * size) / 2), size);
      return f;
    });
  }],
  ['Compte à rebours 3-2-1', (h) => ['3', '2', '1', 'GO!'].map((t) => {
    const f = blank(h);
    const size = h === 64 ? 5 : 3;
    stampText(f, t, Math.round((W - t.length * 6 * size) / 2), Math.round((h - 8 * size) / 2), size);
    return f;
  })],
  ['Clin d’œil', (h) => [false, false, false, true].map((wink) => {
    const f = blank(h);
    const cy = h / 2;
    const r = Math.round(h / 2 - 3);
    drawShape(f, 'circle', 64, cy, 64 + r, cy, true, false);
    drawShape(f, 'circle', 64 - r / 3, cy - r / 3, 64 - r / 3 + 3, cy - r / 3, true, true);
    if (wink) drawShape(f, 'line', 64 + r / 3 - 4, cy - r / 3, 64 + r / 3 + 4, cy - r / 3, true, false);
    else drawShape(f, 'circle', 64 + r / 3, cy - r / 3, 64 + r / 3 + 3, cy - r / 3, true, true);
    for (let x = -r / 2; x <= r / 2; x++) setPx(f, Math.round(64 + x), Math.round(cy + r / 3 + Math.sqrt(Math.max(0, (r / 2) ** 2 - x * x)) / 2), true);
    return f;
  })],
];
