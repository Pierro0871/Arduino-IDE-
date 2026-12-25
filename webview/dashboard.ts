/* Dashboard for the colour screen: texts, values, dials, bars, curves and touch buttons placed with the mouse,
 * then the blocks are written (drawn once at start, updated in the loop). */
import { type Circuit, type CPart, tftDim } from './circuit';

export type WKind = 'text' | 'value' | 'gauge' | 'bar' | 'graph' | 'button';
export interface Widget { id: string; kind: WKind; x: number; y: number; w: number; h: number; text: string; src: string; min: number; max: number; unit: string; color: string }
export interface Dashboard { widgets: Widget[] }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const COLORS: [string, string, string][] = [['blanc', '0xFFFF', '#ffffff'], ['jaune', '0xFFE0', '#ffff00'], ['vert', '0x07E0', '#00ff00'], ['cyan', '0x07FF', '#00ffff'], ['rouge', '0xF800', '#ff0000'], ['orange', '0xFD20', '#ffa500'], ['bleu', '0x001F', '#3b6bff'], ['rose', '0xF81F', '#ff00ff']];
const css = (c: string) => COLORS.find((x) => x[1] === c)?.[2] ?? '#fff';
const SENSOR_BLOCK: Record<string, string> = { light: 'comp_light', temp: 'comp_temp', ultrasonic: 'comp_distance', pot: 'comp_pot', soil: 'comp_soil', gas: 'comp_gas', sound: 'comp_sound', rain: 'comp_rain', slide: 'comp_slide', hx711: 'comp_hx711' };
const DEF: Record<WKind, Partial<Widget>> = {
  text: { w: 200, h: 20, text: 'Titre', color: '0xFFFF' },
  value: { w: 220, h: 24, text: 'Temp', unit: '°C', color: '0xFFE0' },
  gauge: { w: 160, h: 90, text: '', min: 0, max: 100, color: '0xF800' },
  bar: { w: 200, h: 24, text: '', min: 0, max: 100, color: '0x07E0' },
  graph: { w: 220, h: 90, text: '', min: 0, max: 100, color: '0x07FF' },
  button: { w: 100, h: 44, text: 'Bouton', color: '0x07FF' },
};
export const newDashboard = (): Dashboard => ({ widgets: [] });

/* ---------------- The blocks ---------------- */
const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
const col = (c: string) => ({ shadow: { type: 'tft_color', fields: { COLOR: c } } });
const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const chain = (list: any[]) => {
  const l = list.filter(Boolean);
  for (let i = l.length - 1; i > 0; i--) {
    let tail = l[i - 1];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: l[i] };
  }
  return l[0] ?? null;
};
function srcBlock(src: string, c: Circuit): any {
  if (src.startsWith('var:')) return { type: 'variables_get', fields: { VAR: { name: src.slice(4) } } };
  const p = c.parts.find((x) => 'part:' + x.id === src);
  const bt = p && SENSOR_BLOCK[p.type];
  return bt ? { type: bt, fields: { PART: p!.id } } : { type: 'math_number', fields: { NUM: 0 } };
}
export function dashboardBlocks(d: Dashboard, c: Circuit): { setup: any; loop: any } {
  const tft = c.parts.find((p) => p.type === 'tft');
  const touch = c.parts.find((p) => p.type === 'touch');
  if (!tft) return { setup: null, loop: null };
  const T = tft.id;
  const setup: any[] = [{ type: 'comp_tft_clear', fields: { PART: T }, inputs: { COLOR: col('0x0000') } }];
  const loop: any[] = [];
  for (const w of d.widgets) {
    const v = () => ({ block: srcBlock(w.src, c) });
    switch (w.kind) {
      case 'text':
        setup.push({ type: 'comp_tft_text', fields: { PART: T }, inputs: { TEXT: txt(w.text), X: num(w.x), Y: num(w.y), SIZE: num(Math.max(1, Math.floor(w.h / 10))), COLOR: col(w.color), BG: col('0x0000') } });
        break;
      case 'value': {
        const join = { block: { type: 'text_join', extraState: { itemCount: 4 }, inputs: { ADD0: txt(w.text ? w.text + ' : ' : ''), ADD1: v(), ADD2: txt(w.unit ? ' ' + w.unit : ''), ADD3: txt('   ') } } };
        loop.push({ type: 'comp_tft_text', fields: { PART: T }, inputs: { TEXT: join, X: num(w.x), Y: num(w.y), SIZE: num(Math.max(1, Math.floor(w.h / 10))), COLOR: col(w.color), BG: col('0x0000') } });
        break;
      }
      case 'gauge':
        loop.push({ type: 'comp_tft_gauge', fields: { PART: T }, inputs: { VALUE: v(), MIN: num(w.min), MAX: num(w.max), X: num(w.x + Math.round(w.w / 2)), Y: num(w.y + w.h), R: num(Math.round(Math.min(w.w / 2, w.h))), COLOR: col(w.color) } });
        break;
      case 'bar':
        loop.push({ type: 'comp_tft_bar', fields: { PART: T }, inputs: { VALUE: { block: { type: 'math_map', inputs: { VALUE: v(), FROM_LOW: num(w.min), FROM_HIGH: num(w.max), TO_LOW: num(0), TO_HIGH: num(100) } } }, X: num(w.x), Y: num(w.y), W: num(w.w), H: num(w.h), COLOR: col(w.color) } });
        break;
      case 'graph':
        loop.push({ type: 'comp_tft_graph', fields: { PART: T }, inputs: { VALUE: v(), MIN: num(w.min), MAX: num(w.max), X: num(w.x), Y: num(w.y), W: num(w.w), H: num(w.h), COLOR: col(w.color) } });
        break;
      case 'button': {
        const btn = (on: boolean) => ({ type: 'comp_tft_button', fields: { PART: T, STATE: on ? '1' : '0' }, inputs: { TEXT: txt(w.text), X: num(w.x), Y: num(w.y), W: num(w.w), H: num(w.h), COLOR: col(w.color) } });
        setup.push(btn(false));
        const varName = w.src.startsWith('var:') ? w.src.slice(4) : 'bouton_' + w.text.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        if (touch) {
          // a touch inverts the variable (0 ↔ 1) and redraws the button lit or not
          const flip = { type: 'variables_set', fields: { VAR: { name: varName } }, inputs: { VALUE: { block: { type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: num(1), B: { block: { type: 'variables_get', fields: { VAR: { name: varName } } } } } } } } };
          const redraw = { type: 'controls_if', extraState: { hasElse: true }, inputs: { IF0: { block: { type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: { block: { type: 'variables_get', fields: { VAR: { name: varName } } } }, B: num(1) } } }, DO0: { block: btn(true) }, ELSE: { block: btn(false) } } };
          loop.push({ type: 'controls_if', inputs: { IF0: { block: { type: 'comp_touch_zone', fields: { PART: touch.id }, inputs: { X: num(w.x), Y: num(w.y), W: num(w.w), H: num(w.h) } } }, DO0: { block: chain([flip, redraw, { type: 'arduino_delay', inputs: { MS: num(250) } }]) } } });
        }
        break;
      }
    }
  }
  if (loop.length) loop.push({ type: 'arduino_delay', inputs: { MS: num(100) } });
  return { setup: chain(setup), loop: chain(loop) };
}

/* ---------------- The editor ---------------- */
export function openDashboard(d: Dashboard, c: Circuit, vars: string[], label: (p: CPart) => string, saved: () => void, insert: (d: Dashboard) => void) {
  document.getElementById('dash-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'dash-dlg';
  const [SW, SH] = tftDim(c.parts.find((p) => p.type === 'tft')), small = SW < 240;
  const K = small ? 3 : 1.5; // the screen is drawn bigger
  for (const w of d.widgets) { // made for a larger screen
    if (w.x + w.w <= SW && w.y + w.h <= SH) continue;
    if (small) d.widgets.forEach((v) => (v.x >>= 1, v.y >>= 1, v.w = Math.max(20, v.w >> 1), v.h = Math.max(10, v.h >> 1)));
    break;
  }
  let sel: string | null = d.widgets[0]?.id ?? null;
  const sources = () => [
    ...c.parts.filter((p) => SENSOR_BLOCK[p.type]).map((p): [string, string] => ['part:' + p.id, label(p)]),
    ...vars.map((v): [string, string] => ['var:' + v, 'variable ' + v]),
  ];
  const preview = (w: Widget) => {
    const st = `left:${w.x * K}px;top:${w.y * K}px;width:${w.w * K}px;height:${w.h * K}px;color:${css(w.color)};border-color:${css(w.color)}`;
    const name = sources().find(([v]) => v === w.src)?.[1] ?? '';
    const inner =
      w.kind === 'text' ? esc(w.text)
      : w.kind === 'value' ? `${esc(w.text)} : 23,5 ${esc(w.unit)}`
      : w.kind === 'gauge' ? `<svg viewBox="0 0 100 52" width="100%" height="100%"><path d="M5 50 A45 45 0 0 1 95 50" fill="none" stroke="currentColor" stroke-width="3"/><line x1="50" y1="50" x2="74" y2="18" stroke="currentColor" stroke-width="3"/></svg>`
      : w.kind === 'bar' ? `<div class="db-fill" style="background:${css(w.color)}"></div>`
      : w.kind === 'graph' ? `<svg viewBox="0 0 100 40" width="100%" height="100%" preserveAspectRatio="none"><polyline points="0,30 15,22 30,26 45,12 60,18 75,8 90,14 100,10" fill="none" stroke="currentColor" stroke-width="2"/></svg>`
      : `<span>${esc(w.text)}</span>`;
    return `<div class="db-w db-${w.kind}${w.id === sel ? ' on' : ''}" data-w="${w.id}" style="${st}" title="${esc(name)}">${inner}${w.id === sel ? '<span class="db-rs" data-rs="1"></span>' : ''}</div>`;
  };
  const render = () => {
    const W = d.widgets.find((x) => x.id === sel);
    const srcSel = (v: string) => `<select data-k="src"><option value="">— choisir —</option>${sources().map(([k, l]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    box.innerHTML = `<div class="dr-panel db-panel"><div class="dr-head"><b>📊 Tableau de bord (écran couleur)</b><span class="dr-hint">Place les éléments à la souris ; le coin en bas à droite change la taille.</span><button data-a="close">Fermer</button></div>
      <div class="insp-row"><b>Ajouter</b>${([['text', 'Texte'], ['value', 'Valeur'], ['gauge', 'Cadran'], ['bar', 'Barre'], ['graph', 'Courbe'], ['button', 'Bouton tactile']] as const).map(([k, l]) => `<button data-add="${k}">+ ${l}</button>`).join('')}</div>
      <div class="db-body"><div class="db-screen" style="width:${SW * K}px;height:${SH * K}px">${d.widgets.map(preview).join('')}</div>
      <div class="db-side">${W ? `<div class="section-head">${({ text: 'Texte', value: 'Valeur', gauge: 'Cadran', bar: 'Barre', graph: 'Courbe', button: 'Bouton tactile' } as const)[W.kind]}</div>
        ${W.kind === 'text' || W.kind === 'value' || W.kind === 'button' ? `<label>${W.kind === 'value' ? 'Nom' : 'Texte'} <input data-k="text" value="${esc(W.text)}" maxlength="20"></label>` : ''}
        ${W.kind !== 'text' ? `<label>${W.kind === 'button' ? 'Variable (0 / 1)' : 'Mesure'} ${W.kind === 'button' ? `<input data-k="srcvar" value="${esc(W.src.startsWith('var:') ? W.src.slice(4) : '')}" placeholder="bouton_${esc(W.text.toLowerCase())}">` : srcSel(W.src)}</label>` : ''}
        ${W.kind === 'value' ? `<label>Unité <input data-k="unit" value="${esc(W.unit)}" maxlength="6" style="width:60px"></label>` : ''}
        ${['gauge', 'bar', 'graph'].includes(W.kind) ? `<label>De <input type="number" data-k="min" value="${W.min}" style="width:70px"> à <input type="number" data-k="max" value="${W.max}" style="width:70px"></label>` : ''}
        <label>Couleur <span class="db-cols">${COLORS.map(([n, v, h]) => `<button class="sw${v === W.color ? ' on' : ''}" data-col="${v}" title="${n}" style="background:${h}"></button>`).join('')}</span></label>
        <div class="hint">x ${W.x} · y ${W.y} · ${W.w} × ${W.h}</div>
        <div class="insp-row"><button data-a="del" class="danger">Supprimer</button></div>`
        : '<p class="hint">Ajoute un élément, puis clique-le pour le régler.</p>'}
        ${!c.parts.some((p) => p.type === 'tft') ? '<p class="db-warn">⚠ Ajoute un écran couleur TFT au montage.</p>' : ''}
        ${d.widgets.some((w) => w.kind === 'button') && !c.parts.some((p) => p.type === 'touch') ? '<p class="db-warn">⚠ Pour les boutons : ajoute le tactile XPT2046 au montage.</p>' : ''}
      </div></div>
      <div class="insp-row"><button data-a="insert" class="primary">✨ Écrire les blocs</button><span class="hint">Remplace « au démarrage » et « répéter indéfiniment » (Ctrl+Z pour revenir).</span></div></div>`;
  };
  render();
  document.body.appendChild(box);
  let drag: { w: Widget; mode: 'move' | 'size'; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number } | null = null;
  box.addEventListener('pointerdown', (e) => {
    const el = e.target as HTMLElement;
    const wEl = el.closest<HTMLElement>('[data-w]');
    if (!wEl) return;
    const w = d.widgets.find((x) => x.id === wEl.dataset.w)!;
    if (sel !== w.id) {
      sel = w.id;
      render();
    }
    drag = { w, mode: el.dataset.rs ? 'size' : 'move', sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y, ow: w.w, oh: w.h };
    e.preventDefault();
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || !box.isConnected) return;
    const dx = Math.round((e.clientX - drag.sx) / K), dy = Math.round((e.clientY - drag.sy) / K);
    const w = drag.w;
    if (drag.mode === 'move') {
      w.x = Math.max(0, Math.min(SW - w.w, drag.ox + dx));
      w.y = Math.max(0, Math.min(SH - w.h, drag.oy + dy));
    } else {
      w.w = Math.max(20, Math.min(SW - w.x, drag.ow + dx));
      w.h = Math.max(10, Math.min(SH - w.y, drag.oh + dy));
    }
    render();
  });
  window.addEventListener('pointerup', () => {
    if (drag) saved();
    drag = null;
  });
  box.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (e.target === box) return box.remove();
    const add = el.closest<HTMLElement>('[data-add]')?.dataset.add as WKind | undefined;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const colv = el.closest<HTMLElement>('[data-col]')?.dataset.col;
    const W = d.widgets.find((x) => x.id === sel);
    if (add) {
      const y = Math.min(SH - 20, d.widgets.reduce((m, w) => Math.max(m, w.y + w.h + 8), 8));
      const w: Widget = { id: 'w' + Date.now().toString(36), kind: add, x: 10, y, src: sources()[0]?.[0] ?? '', min: 0, max: 100, unit: '', text: '', color: '0xFFFF', w: 100, h: 20, ...DEF[add] } as Widget;
      if (add === 'button') w.src = '';
      if (small) (w.x = 4), (w.w >>= 1), (w.h = Math.max(10, w.h >> 1));
      w.y = Math.min(w.y, SH - w.h);
      d.widgets.push(w);
      sel = w.id;
    } else if (colv && W) W.color = colv;
    else if (a === 'del' && W) (d.widgets = d.widgets.filter((x) => x !== W)), (sel = null);
    else if (a === 'close') return box.remove();
    else if (a === 'insert') return insert(d), box.remove();
    else return;
    saved();
    render();
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    const W = d.widgets.find((x) => x.id === sel);
    if (!W) return;
    const k = el.dataset.k;
    if (k === 'text') W.text = el.value;
    if (k === 'unit') W.unit = el.value;
    if (k === 'src') W.src = el.value;
    if (k === 'srcvar') W.src = el.value.trim() ? 'var:' + el.value.trim().replace(/[^A-Za-z0-9_]/g, '_') : '';
    if (k === 'min') W.min = Number(el.value);
    if (k === 'max') W.max = Number(el.value);
    saved();
    render();
  });
}
