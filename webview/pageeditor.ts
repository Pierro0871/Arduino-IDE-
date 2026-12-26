import { state } from './state';
import type { ScreenPage, PageEl } from './state';
import { screenSize, MENU_ICONS, pageScreens } from './menus';

/* Visual page editor: place texts, values, bars and icons on a picture of the screen with the mouse.
 * « Ajouter au programme » makes the blocks (in the loop, or in a page of a menu). */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const uid = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const ICON_CHAR = ['🌡', '🔋', '📶', '🔔', '🔒', '♥', '♪', '⏳', '✓', '☺', '🔥', '❄', '💧', '⚠', '☀', '🏠', '🎚', '💡', '🕒', '🌀', '🎮', 'ℹ', '🔊', '📊'];

export interface PageEditorHost {
  changed: () => void;
  insert: (page: ScreenPage, where: string) => void; // where: 'LOOP', 'SETUP' or a menu page « app/screen »
}

/** What an element shows in the preview: [column, text] cells of its row. */
function render(el: PageEl, cols: number): string {
  if (el.kind === 'text') return el.text ?? '';
  if (el.kind === 'value') return `${el.text ?? ''}12${el.unit ?? ''}`;
  if (el.kind === 'icon') return ICON_CHAR[el.icon ?? 0];
  const w = Math.max(2, Math.min(el.width ?? 8, cols - el.col + 1));
  return '█'.repeat(Math.ceil(w / 2)) + '░'.repeat(Math.floor(w / 2));
}

export function openPageEditor(host: PageEditorHost) {
  document.getElementById('page-dlg')?.remove();
  if (!state.pages.length) state.pages.push({ id: uid(), name: 'Page 1', els: [{ id: uid(), kind: 'text', col: 1, row: 1, text: 'Bonjour' }] });
  let page = state.pages[0];
  let sel: string | null = null;
  let where = 'LOOP';
  const box = document.createElement('div');
  box.id = 'page-dlg';
  document.body.appendChild(box);
  const size = screenSize();
  const rows = Math.min(size.rows, 20);
  const el = () => page.els.find((e) => e.id === sel) ?? null;
  const changed = () => {
    host.changed();
    draw();
  };
  const opt = (pairs: [string, string][], v: string) => pairs.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('');

  function gridHtml() {
    // each cell knows which element covers it, so a click selects it
    const cells: { ch: string; id: string | null }[][] = Array.from({ length: rows }, () => Array.from({ length: size.cols }, () => ({ ch: ' ', id: null as string | null })));
    for (const e of page.els) {
      const r = e.row - 1;
      if (r < 0 || r >= rows) continue;
      const txt = [...render(e, size.cols)];
      txt.forEach((ch, k) => {
        const c = e.col - 1 + k;
        if (c >= 0 && c < size.cols) cells[r][c] = { ch, id: e.id };
      });
    }
    return `<div class="pg-grid ${size.kind}" style="grid-template-columns:repeat(${size.cols}, 1fr)">${cells
      .map((row, r) => row.map((c, k) => `<div class="pg-cell${c.id && c.id === sel ? ' on' : ''}" data-r="${r + 1}" data-c="${k + 1}"${c.id ? ` data-el="${c.id}" draggable="true"` : ''}>${esc(c.ch)}</div>`).join(''))
      .join('')}</div>`;
  }

  function propsHtml() {
    const e = el();
    if (!e) return '<p class="hint">Clique sur un élément de l’écran pour le régler, ou ajoute-en un avec les boutons. Glisse un élément pour le déplacer.</p>';
    const vars = [...new Set(state.pageVars())];
    return `<h4>${{ text: 'Texte', value: 'Valeur', bar: 'Barre', icon: 'Icône' }[e.kind]}</h4>
      <label>Colonne <input data-k="col" type="number" min="1" max="${size.cols}" value="${e.col}" style="width:55px"></label>
      <label>Ligne <input data-k="row" type="number" min="1" max="${rows}" value="${e.row}" style="width:55px"></label>
      ${e.kind === 'text' ? `<label>Texte <input data-k="text" maxlength="${size.cols}" value="${esc(e.text ?? '')}"></label>` : ''}
      ${e.kind === 'value' ? `<label>Avant <input data-k="text" maxlength="12" value="${esc(e.text ?? '')}" style="width:90px"></label><label>Variable <input data-k="var" list="pg-vars" value="${esc(e.varName ?? '')}" style="width:110px"></label><label>Après <input data-k="unit" maxlength="6" value="${esc(e.unit ?? '')}" style="width:55px"></label>` : ''}
      ${e.kind === 'bar' ? `<label>Variable (0 à 100) <input data-k="var" list="pg-vars" value="${esc(e.varName ?? '')}" style="width:110px"></label>${size.kind === 'lcd' ? '<p class="hint">Sur l’écran LCD, la barre prend toute la ligne.</p>' : `<label>Largeur <input data-k="width" type="number" min="2" max="${size.cols}" value="${e.width ?? 8}" style="width:55px"> cases</label>`}` : ''}
      ${e.kind === 'icon' ? `<label>Icône <select data-k="icon">${opt(MENU_ICONS.map((n, i): [string, string] => [String(i), ICON_CHAR[i] + ' ' + n]), String(e.icon ?? 0))}</select></label>` : ''}
      <datalist id="pg-vars">${vars.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>
      <button data-a="del" class="danger">Supprimer</button>`;
  }

  function draw() {
    box.innerHTML = `<div class="dr-panel pg-panel">
      <div class="dr-head"><b>🖼 Éditeur de page</b><span class="dr-hint">Écran du montage : ${size.kind.toUpperCase()} · ${size.cols} cases × ${size.rows} lignes</span><button data-a="close">Fermer</button></div>
      <div class="insp-row"><select data-a="pick">${opt(state.pages.map((p): [string, string] => [p.id, p.name]), page.id)}</select><button data-a="new">+ Nouvelle page</button><input data-k="name" maxlength="20" value="${esc(page.name)}"><button data-a="delpage" class="danger">Supprimer la page</button></div>
      <div class="ps3">
        <div class="ps-tools">
          <button data-add="text" data-label="Ajouter un texte" title="Ajouter un texte">T</button>
          <button data-add="value" data-label="Ajouter une valeur (variable)" title="Ajouter une valeur (variable)">#</button>
          <button data-add="bar" data-label="Ajouter une barre" title="Ajouter une barre">▬</button>
          <button data-add="icon" data-label="Ajouter une icône" title="Ajouter une icône">☺</button>
          ${sel ? '<button data-a="del" data-label="Supprimer l’élément" title="Supprimer l’élément">🗑</button>' : ''}
        </div>
        <div class="ps3-stage">${gridHtml()}<span class="hint">Clique un élément pour le régler · glisse-le pour le déplacer</span></div>
        <div class="ps3-side">
          <div class="ps3-pnl"><div class="ps3-h">Éléments</div><div class="pg-list">${page.els.map((e) => `<div class="mn-item${e.id === sel ? ' on' : ''}" data-pick="${e.id}">${{ text: 'T', value: '#', bar: '▬', icon: '☺' }[e.kind]} ${esc(e.kind === 'value' ? (e.text ?? '') + '[' + (e.varName ?? '') + ']' : e.kind === 'bar' ? 'barre ' + (e.varName ?? '') : e.kind === 'icon' ? 'icône' : e.text ?? '')} <small>col ${e.col}, ligne ${e.row}</small></div>`).join('') || '<span class="hint">Vide : ajoute un élément avec les outils à gauche.</span>'}</div></div>
          <div class="ps3-pnl"><div class="ps3-h">Propriétés</div><div class="mn-edit">${propsHtml()}</div></div>
        </div>
      </div>
      <div class="insp-row"><label>Mettre les blocs <select data-k="where">${opt([['LOOP', 'dans « répéter indéfiniment »'], ['SETUP', 'dans « au démarrage »'], ...pageScreens().filter(([, v]) => v).map(([l, v]): [string, string] => [v, 'dans la page de menu ' + l])], where)}</select></label>
        <button class="primary" data-a="insert">➕ Ajouter au programme</button></div>
    </div>`;
  }

  box.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    const add = t.closest<HTMLElement>('[data-add]')?.dataset.add as PageEl['kind'] | undefined;
    if (add) {
      const e: PageEl = { id: uid(), kind: add, col: 1, row: Math.min(rows, page.els.length + 1), ...(add === 'text' ? { text: 'Texte' } : add === 'value' ? { text: 'Temp ', varName: 'temperature', unit: ' C' } : add === 'bar' ? { varName: 'niveau', width: 8 } : { icon: 5 }) };
      page.els.push(e);
      sel = e.id;
      return changed();
    }
    const pick = t.closest<HTMLElement>('[data-pick]')?.dataset.pick;
    if (pick) {
      sel = pick;
      return draw();
    }
    const cell = t.closest<HTMLElement>('.pg-cell');
    if (cell) {
      sel = cell.dataset.el ?? null;
      return draw();
    }
    const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close') box.remove();
    else if (a === 'del') {
      page.els = page.els.filter((e) => e.id !== sel);
      sel = null;
      changed();
    } else if (a === 'new') {
      page = { id: uid(), name: 'Page ' + (state.pages.length + 1), els: [] };
      state.pages.push(page);
      sel = null;
      changed();
    } else if (a === 'delpage') {
      state.pages = state.pages.filter((p) => p !== page);
      if (!state.pages.length) state.pages.push({ id: uid(), name: 'Page 1', els: [] });
      page = state.pages[0];
      sel = null;
      changed();
    } else if (a === 'insert') host.insert(page, where);
  });
  box.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (t.dataset.a === 'pick') {
      page = state.pages.find((p) => p.id === t.value) ?? page;
      sel = null;
      return draw();
    }
    const k = t.dataset.k;
    if (k === 'where') return void (where = t.value);
    if (k === 'name') {
      page.name = t.value.trim() || 'Page';
      return changed();
    }
    const e = el();
    if (!e || !k) return;
    if (k === 'col') e.col = Math.max(1, Math.min(size.cols, Number(t.value) || 1));
    else if (k === 'row') e.row = Math.max(1, Math.min(rows, Number(t.value) || 1));
    else if (k === 'text') e.text = t.value;
    else if (k === 'unit') e.unit = t.value;
    else if (k === 'var') e.varName = t.value.trim();
    else if (k === 'width') e.width = Math.max(2, Number(t.value) || 8);
    else if (k === 'icon') e.icon = Number(t.value) || 0;
    changed();
  });
  // drag an element to another cell
  box.addEventListener('dragstart', (ev) => {
    const id = (ev.target as HTMLElement).closest<HTMLElement>('[data-el]')?.dataset.el;
    if (!id) return;
    const e = page.els.find((x) => x.id === id)!;
    const c = Number((ev.target as HTMLElement).dataset.c);
    ev.dataTransfer?.setData('text/plain', JSON.stringify({ id, off: c - e.col }));
    sel = id;
  });
  box.addEventListener('dragover', (ev) => {
    if ((ev.target as HTMLElement).closest('.pg-cell')) ev.preventDefault();
  });
  box.addEventListener('drop', (ev) => {
    const cell = (ev.target as HTMLElement).closest<HTMLElement>('.pg-cell');
    const data = ev.dataTransfer?.getData('text/plain');
    if (!cell || !data) return;
    ev.preventDefault();
    const { id, off } = JSON.parse(data);
    const e = page.els.find((x) => x.id === id);
    if (!e) return;
    e.col = Math.max(1, Math.min(size.cols, Number(cell.dataset.c) - (off || 0)));
    e.row = Number(cell.dataset.r);
    changed();
  });
  draw();
}

/** The blocks of a page, as one stack (JSON for Blockly). */
export function pageBlocks(page: ScreenPage, screenId: string, kind: string, ensureVar: (name: string) => string): any | null {
  const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
  const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
  const list: any[] = [];
  for (const e of page.els) {
    if (e.kind === 'text') list.push({ type: 'comp_scr_text', fields: { PART: screenId }, inputs: { TEXT: txt(e.text ?? ''), COL: num(e.col), ROW: num(e.row) } });
    else if (e.kind === 'icon') list.push({ type: 'comp_scr_icon', fields: { PART: screenId, ICON: String(e.icon ?? 0) }, inputs: { ROW: num(e.row), COL: num(e.col) } });
    else if (e.kind === 'value') {
      const id = ensureVar(e.varName || 'valeur');
      list.push({
        type: 'comp_scr_text', fields: { PART: screenId },
        inputs: { TEXT: { block: { type: 'text_join', extraState: { itemCount: 3 }, inputs: { ADD0: txt(e.text ?? ''), ADD1: { block: { type: 'variables_get', fields: { VAR: { id } } } }, ADD2: txt((e.unit ?? '') + '  ') } } }, COL: num(e.col), ROW: num(e.row) },
      });
    } else {
      const id = ensureVar(e.varName || 'niveau');
      const v = { block: { type: 'variables_get', fields: { VAR: { id } } } };
      const w = e.width ?? 8;
      if (kind === 'lcd') list.push({ type: 'comp_lcd_bar', fields: { PART: screenId }, inputs: { VALUE: v, ROW: num(e.row) } });
      else if (kind === 'oled') list.push({ type: 'comp_oled_bar', fields: { PART: screenId }, inputs: { VALUE: v, X: num((e.col - 1) * 6), Y: num((e.row - 1) * 8), W: num(w * 6), H: num(7) } });
      else list.push({ type: 'comp_tft_bar', fields: { PART: screenId }, inputs: { VALUE: v, X: num((e.col - 1) * 12), Y: num((e.row - 1) * 16), W: num(w * 12), H: num(14), COLOR: { shadow: { type: 'tft_color', fields: { COLOR: '0x07E0' } } } } });
    }
  }
  for (let i = list.length - 1; i > 0; i--) list[i - 1].next = { block: list[i] };
  return list[0] ?? null;
}
