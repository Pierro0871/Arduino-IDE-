import type { MenuApp, MenuItem, MenuScreen, MenuSetting } from './state';
import { state } from './state';
import { tftDim } from './circuit';
import { LOOKS, paintMenu, THEMES } from './menulook';

/* Screen menus: the editor (tree, map, clickable preview) and the rules shared with the C++ code.
 * The preview follows exactly what the generated program does, so what you try here is what the board shows. */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const uid = (p: string) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export const MENU_ICONS = ['thermomètre', 'pile', 'wifi', 'cloche', 'cadenas', 'cœur', 'note', 'sablier', 'coche', 'sourire', 'flamme', 'flocon', 'goutte', 'alerte', 'soleil', 'maison', 'réglages', 'ampoule', 'horloge', 'ventilateur', 'manette', 'info', 'haut-parleur', 'graphique'];
const ICON_CHAR = ['🌡', '🔋', '📶', '🔔', '🔒', '♥', '♪', '⏳', '✓', '☺', '🔥', '❄', '💧', '⚠', '☀', '🏠', '🎚', '💡', '🕒', '🌀', '🎮', 'ℹ', '🔊', '📊'];
export const NAVS: [MenuApp['nav'], string][] = [
  ['b2', '2 boutons : suivant, OK (appui long = retour)'],
  ['b3', '3 boutons : haut, bas, OK (appui long = retour)'],
  ['b4', '4 boutons : haut, bas, OK, retour'],
  ['pot', 'potentiomètre + bouton (tourner pour choisir)'],
  ['enc', 'encodeur rotatif (tourner, appuyer, appui long = retour)'],
  ['joy', 'joystick (haut, bas, appui = OK, gauche = retour)'],
  ['key', 'clavier 4×4 (2 haut, 8 bas, 5 OK, * retour)'],
  ['ir', 'télécommande infrarouge (⏮ ⏭ ▶ ↩)'],
];

export function newSetting(name: string): MenuSetting {
  return { var: name, kind: 'number', min: 0, max: 10, step: 1, options: ['Facile', 'Normal', 'Difficile'], unit: '', save: true };
}

/** A small menu to start from: main menu, a settings submenu, an information page. */
export function exampleMenu(n: number): MenuApp {
  const tft = screenSize().kind === 'tft'; // colour screen: a beautiful menu from the start
  const main = uid('e');
  const sett = uid('e');
  const info = uid('e');
  const screens: MenuScreen[] = [
    {
      id: main, title: 'Menu', kind: 'menu', items: [
        { id: uid('c'), label: 'Jouer', icon: tft ? 20 : 9, action: 'blocks' },
        { id: uid('c'), label: 'Réglages', icon: tft ? 16 : 4, action: 'goto', target: sett },
        { id: uid('c'), label: 'Mesures', icon: tft ? 23 : 0, action: 'goto', target: info },
      ],
    },
    {
      id: sett, title: 'Réglages', kind: 'menu', items: [
        { id: uid('c'), label: 'Son', icon: tft ? 22 : 6, action: 'setting', setting: { ...newSetting('son'), kind: 'bool' } },
        { id: uid('c'), label: 'Lumière', icon: tft ? 17 : 7, action: 'setting', setting: { ...newSetting('lumiere'), min: 0, max: 100, step: 10, unit: '%' } },
        { id: uid('c'), label: 'Niveau', ...(tft ? { icon: 10 } : {}), action: 'setting', setting: { ...newSetting('niveau'), kind: 'list' } },
        { id: uid('c'), label: 'Retour', ...(tft ? { icon: 15 } : {}), action: 'back' },
      ],
    },
    { id: info, title: 'Mesures', kind: 'page', items: [] },
  ];
  return { id: uid('m'), name: 'Menu ' + n, start: main, screens, nav: 'b2', title: true, idle: 30, idleAction: 'home', slide: true, ...(tft ? { look: 'liste' as const, theme: 'nuit' } : {}) };
}

/** The text of a setting's value, as the screen shows it. */
export function settingText(s: MenuSetting, v: number): string {
  if (s.kind === 'bool') return v ? 'Oui' : 'Non';
  if (s.kind === 'list') return s.options[Math.max(0, Math.min(s.options.length - 1, Math.round(v)))] ?? '';
  return String(Math.round(v * 100) / 100).replace('.', ',') + (s.unit ? ' ' + s.unit : '');
}
export const itemText = (it: MenuItem, v?: number) => (it.action === 'setting' && it.setting ? `${it.label} : ${settingText(it.setting, v ?? 0)}` : it.label);

/** Text size of each screen: columns and lines. */
export function screenSize(): { cols: number; rows: number; kind: string } {
  const p = state.circuit.parts.find((x) => x.type === 'lcd' || x.type === 'oled' || x.type === 'tft');
  if (!p || p.type === 'lcd') return { cols: p?.rows === 4 ? 20 : 16, rows: p?.rows === 4 ? 4 : 2, kind: 'lcd' };
  if (p.type === 'oled') return { cols: 21, rows: (p.oledRows ?? 64) / 8, kind: 'oled' };
  return { cols: 20, rows: 20, kind: 'tft' };
}

/** The same navigation as the C++ code, for the preview. */
export class MenuSim {
  screen: string;
  choice = 0;
  top = 0;
  stack: { screen: string; choice: number; top: number }[] = [];
  edit = false;
  before = 0;
  mode: 0 | 2 | 3 = 0;
  pending: MenuItem | null = null;
  typed = '';
  digit = 0;
  yes = false;
  asleep = false;
  values = new Map<string, number>();
  log = '';
  constructor(public app: MenuApp, public cols: number, public rows: number) {
    this.screen = app.start;
    for (const s of app.screens) for (const it of s.items) if (it.setting) this.values.set(it.setting.var, it.setting.kind === 'number' ? it.setting.min : 0);
  }
  get cur() {
    return this.app.screens.find((s) => s.id === this.screen) ?? this.app.screens[0];
  }
  private go(id: string) {
    if (!this.app.screens.some((s) => s.id === id)) return;
    if (this.stack.length < 8) this.stack.push({ screen: this.screen, choice: this.choice, top: this.top });
    this.screen = id;
    this.choice = 0;
    this.top = 0;
  }
  back() {
    const p = this.stack.pop();
    if (p) Object.assign(this, { screen: p.screen, choice: p.choice, top: p.top });
  }
  key(k: 'next' | 'prev' | 'ok' | 'back') {
    this.log = '';
    if (this.asleep) return void (this.asleep = false);
    if (this.mode === 2 && this.pending) {
      const code = (this.pending.code ?? '').replace(/\D/g, '');
      if (k === 'next') this.digit = (this.digit + 1) % 10;
      else if (k === 'prev') this.digit = (this.digit + 9) % 10;
      else if (k === 'back') this.mode = 0;
      else {
        this.typed += String(this.digit);
        this.digit = 0;
        if (this.typed.length >= code.length) {
          this.mode = 0;
          if (this.typed === code) this.run(this.pending);
          else this.log = 'Code faux !';
        }
      }
      return;
    }
    if (this.mode === 3 && this.pending) {
      if (k === 'next' || k === 'prev') this.yes = !this.yes;
      else if (k === 'back') this.mode = 0;
      else {
        this.mode = 0;
        if (this.yes) this.run(this.pending);
      }
      return;
    }
    const s = this.cur;
    if (!s) return;
    if (s.kind === 'page') {
      if (k === 'ok' || k === 'back') this.back();
      return;
    }
    const n = s.items.length;
    const it = s.items[this.choice];
    if (this.edit && it?.setting) {
      const st = it.setting;
      const v = this.values.get(st.var) ?? 0;
      if (k === 'next' || k === 'prev') {
        const d = k === 'next' ? 1 : -1;
        let nv: number;
        if (st.kind === 'list') nv = (v + d + st.options.length) % Math.max(1, st.options.length);
        else {
          nv = v + d * st.step;
          if (nv > st.max) nv = st.min;
          if (nv < st.min) nv = st.max;
        }
        this.values.set(st.var, nv);
      } else if (k === 'ok') this.edit = false;
      else {
        this.values.set(st.var, this.before);
        this.edit = false;
      }
      return;
    }
    if (!n) {
      if (k === 'back' || k === 'ok') this.back();
      return;
    }
    if (k === 'next') this.choice = (this.choice + 1) % n;
    else if (k === 'prev') this.choice = (this.choice + n - 1) % n;
    else if (k === 'back') this.back();
    else if (it) {
      if ((it.code ?? '').replace(/\D/g, '')) {
        this.mode = 2;
        this.pending = it;
        this.typed = '';
        this.digit = 0;
      } else if (it.confirm) {
        this.mode = 3;
        this.pending = it;
        this.yes = false;
      } else this.run(it);
    }
  }
  private run(it: MenuItem) {
    {
      if (it.action === 'goto' && it.target) this.go(it.target);
      else if (it.action === 'back') this.back();
      else if (it.action === 'blocks') this.log = `→ les blocs « quand on choisit ${it.label} » tournent, puis le menu revient`;
      else if (it.setting) {
        if (it.setting.kind === 'bool') this.values.set(it.setting.var, this.values.get(it.setting.var) ? 0 : 1);
        else {
          this.edit = true;
          this.before = this.values.get(it.setting.var) ?? 0;
        }
      }
    }
  }
  /** The lines of the screen, exactly as the C++ code writes them. */
  lines(): string[] {
    const out: string[] = Array(this.rows).fill('');
    if (this.asleep) return out;
    const lm = Math.max(0, Math.floor(this.rows / 2) - 1);
    if (this.mode === 2 && this.pending) {
      const code = (this.pending.code ?? '').replace(/\D/g, '');
      out[lm] = center('Code secret ?', this.cols);
      if (this.rows > 1) out[lm + 1] = center([...code].map((_, k) => (k < this.typed.length ? '*' : k === this.typed.length ? String(this.digit) : '_')).join(''), this.cols);
      return out.map((l) => pad(l, this.cols));
    }
    if (this.mode === 3 && this.pending) {
      out[lm] = center(this.pending.label + ' : sur ?', this.cols);
      if (this.rows > 1) out[lm + 1] = center(this.yes ? ' Non   >Oui' : '>Non    Oui', this.cols);
      return out.map((l) => pad(l, this.cols));
    }
    const s = this.cur;
    if (!s) return out;
    let l0 = 0;
    if (this.app.title) {
      out[0] = center(s.title, this.cols);
      l0 = 1;
    }
    if (s.kind === 'page') {
      if (l0 < this.rows) out[l0] = '(tes blocs « page »)';
      return out.map((l) => pad(l, this.cols));
    }
    const vis = this.rows - l0;
    if (this.choice < this.top) this.top = this.choice;
    if (this.choice >= this.top + vis) this.top = this.choice - vis + 1;
    for (let k = 0; k < vis; k++) {
      const i = this.top + k;
      const it = s.items[i];
      let line = '';
      if (it) {
        line = (i === this.choice ? (this.edit ? '*' : '>') : ' ') + (it.icon !== undefined ? ICON_CHAR[it.icon] + ' ' : '') + itemText(it, it.setting ? this.values.get(it.setting.var) : undefined);
      }
      line = pad(line, this.cols - 1).slice(0, this.cols - 1);
      const arrow = k === 0 && this.top > 0 ? '^' : k === vis - 1 && this.top + vis < s.items.length ? 'v' : ' ';
      out[l0 + k] = line + arrow;
    }
    return out.map((l) => pad(l, this.cols));
  }
}
const pad = (s: string, n: number) => (s.length >= n ? s : s + ' '.repeat(n - s.length));
const center = (s: string, n: number) => pad(' '.repeat(Math.max(0, Math.floor((n - s.length) / 2))) + s, n);

/** Problems the editor shows: a choice that leads nowhere, a screen nobody can reach… */
export function checkMenu(app: MenuApp): string[] {
  const warn: string[] = [];
  const ids = new Set(app.screens.map((s) => s.id));
  const reach = new Set<string>([app.start]);
  const todo = [app.start];
  while (todo.length) {
    const s = app.screens.find((x) => x.id === todo.pop());
    for (const it of s?.items ?? [])
      if (it.action === 'goto' && it.target && ids.has(it.target) && !reach.has(it.target)) {
        reach.add(it.target);
        todo.push(it.target);
      }
  }
  for (const s of app.screens) {
    if (!reach.has(s.id)) warn.push(`L’écran « ${s.title} » n’est relié à aucun choix : on ne peut pas y aller.`);
    if (s.kind === 'menu' && !s.items.length) warn.push(`Le menu « ${s.title} » n’a aucun choix.`);
    for (const it of s.items) {
      if (it.action === 'goto' && (!it.target || !ids.has(it.target))) warn.push(`« ${it.label} » (${s.title}) ne mène à aucun écran.`);
      if (it.action === 'setting' && !/^[A-Za-z_]\w*$/.test(it.setting?.var ?? '')) warn.push(`« ${it.label} » : le nom de variable doit être fait de lettres, chiffres et _ (sans accent).`);
    }
  }
  return warn;
}

/** For the blocks' menus: the choices that run blocks, and the pages. */
export function blockItems(): [string, string][] {
  const out: [string, string][] = [];
  for (const a of state.menus) for (const s of a.screens) for (const it of s.items) if (it.action === 'blocks') out.push([`${a.name} › ${s.title} › ${it.label}`, `${a.id}/${it.id}`]);
  return out.length ? out : [['(aucun choix « lancer des blocs »)', '']];
}
export function pageScreens(): [string, string][] {
  const out: [string, string][] = [];
  for (const a of state.menus) for (const s of a.screens) if (s.kind === 'page') out.push([`${a.name} › ${s.title}`, `${a.id}/${s.id}`]);
  return out.length ? out : [['(aucune page)', '']];
}
export function allScreens(): [string, string][] {
  const out: [string, string][] = [];
  for (const a of state.menus) for (const s of a.screens) out.push([`${a.name} › ${s.title}`, `${a.id}/${s.id}`]);
  return out.length ? out : [['(aucun écran)', '']];
}

/* ------------------------------------------------------------------ */
/* The editor window                                                   */
/* ------------------------------------------------------------------ */
export interface MenuEditorHost {
  changed: () => void; // save the project, refresh the code
  insert: (app: MenuApp) => void; // put / update the blocks of this menu in the program
}

export function openMenuEditor(host: MenuEditorHost) {
  document.getElementById('menu-dlg')?.remove();
  if (!state.menus.length) state.menus.push(exampleMenu(1));
  let app = state.menus[0];
  let selScreen = app.start;
  let selItem: string | null = null;
  let tab: 'tree' | 'map' = 'tree';
  let sim: MenuSim | null = null;
  const box = document.createElement('div');
  box.id = 'menu-dlg';
  document.body.appendChild(box);

  const scr = () => app.screens.find((s) => s.id === selScreen) ?? app.screens[0];
  const item = () => scr()?.items.find((i) => i.id === selItem) ?? null;
  const changed = () => {
    host.changed();
    sim = null;
    render();
  };
  const opt = (pairs: [string, string][], v: string) => pairs.map(([val, lab]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(lab)}</option>`).join('');

  function treeHtml() {
    return app.screens
      .map((s) => `<div class="mn-screen${s.id === selScreen && !selItem ? ' on' : ''}" data-screen="${s.id}">
        <div class="mn-row" data-a="selscreen" data-id="${s.id}">${s.kind === 'page' ? '📄' : '📋'} <b>${esc(s.title)}</b>${s.id === app.start ? ' <span class="mn-tag">départ</span>' : ''}</div>
        ${s.items.map((it, i) => `<div class="mn-item${it.id === selItem ? ' on' : ''}" draggable="true" data-item="${it.id}" data-screen="${s.id}" data-a="selitem" data-id="${it.id}">
          <span class="mn-grip" title="Glisser pour changer l’ordre">⋮⋮</span>${it.icon !== undefined ? ICON_CHAR[it.icon] + ' ' : ''}${esc(it.label)}
          <span class="mn-act">${it.action === 'goto' ? '→ ' + esc(app.screens.find((x) => x.id === it.target)?.title ?? '?') : it.action === 'blocks' ? '▶ blocs' : it.action === 'setting' ? '⚙ ' + esc(it.setting?.var ?? '') : '↩ retour'}</span>
          <span class="mn-ud"><button data-a="up" data-id="${it.id}" title="Monter"${i === 0 ? ' disabled' : ''}>↑</button><button data-a="down" data-id="${it.id}" title="Descendre"${i === s.items.length - 1 ? ' disabled' : ''}>↓</button></span></div>`).join('')}
        ${s.kind === 'menu' ? `<button class="mn-add" data-a="additem" data-id="${s.id}">+ choix</button>` : ''}
      </div>`)
      .join('');
  }

  function mapHtml() {
    // columns = depth from the start screen; arrows from each « go to » choice to its screen
    const depth = new Map<string, number>([[app.start, 0]]);
    const q = [app.start];
    while (q.length) {
      const id = q.shift()!;
      const s = app.screens.find((x) => x.id === id);
      for (const it of s?.items ?? []) if (it.action === 'goto' && it.target && !depth.has(it.target)) depth.set(it.target, depth.get(id)! + 1), q.push(it.target);
    }
    const maxD = Math.max(0, ...depth.values());
    for (const s of app.screens) if (!depth.has(s.id)) depth.set(s.id, maxD + 1);
    const W = 170, RH = 18, GAP = 60;
    const col = new Map<number, number>();
    const pos = new Map<string, { x: number; y: number; h: number }>();
    for (const s of app.screens) {
      const d = depth.get(s.id)!;
      const y = col.get(d) ?? 10;
      const h = RH * (1 + Math.max(1, s.items.length)) + 8;
      pos.set(s.id, { x: 10 + d * (W + GAP), y, h });
      col.set(d, y + h + 20);
    }
    const width = Math.max(...[...pos.values()].map((p) => p.x + W)) + 10;
    const height = Math.max(...[...pos.values()].map((p) => p.y + p.h)) + 10;
    let svg = '';
    for (const s of app.screens) {
      const p = pos.get(s.id)!;
      svg += `<g class="mn-box${s.id === selScreen ? ' on' : ''}" data-a="selscreen" data-id="${s.id}"><rect x="${p.x}" y="${p.y}" width="${W}" height="${p.h}" rx="6"/><text x="${p.x + 8}" y="${p.y + 14}" class="t">${s.kind === 'page' ? '📄' : '📋'} ${esc(s.title)}${s.id === app.start ? ' (départ)' : ''}</text>`;
      s.items.forEach((it, i) => {
        const y = p.y + RH * (i + 1) + 14;
        svg += `<text x="${p.x + 12}" y="${y}">${esc(itemText(it).slice(0, 22))}</text>`;
        if (it.action === 'goto' && it.target && pos.has(it.target)) {
          const t = pos.get(it.target)!;
          const x1 = p.x + W, y1 = y - 4, x2 = t.x, y2 = t.y + 10;
          const back = x2 <= x1;
          const path = back ? `M${x1} ${y1} C ${x1 + 40} ${y1}, ${x2 - 40} ${y2 - 60}, ${x2} ${y2}` : `M${x1} ${y1} C ${x1 + 30} ${y1}, ${x2 - 30} ${y2}, ${x2} ${y2}`;
          svg += `<path d="${path}" class="mn-arrow" marker-end="url(#mn-head)"/>`;
        }
        if (it.action === 'back') svg += `<text x="${p.x + W - 18}" y="${y}">↩</text>`;
      });
      if (s.kind === 'page') svg += `<text x="${p.x + 12}" y="${p.y + RH + 14}" class="h">blocs « page »</text>`;
      svg += '</g>';
    }
    return `<svg class="mn-map" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="mn-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="mn-head"/></marker></defs>${svg}</svg>`;
  }

  function editorHtml() {
    const s = scr();
    const it = item();
    if (it) {
      const st = it.setting;
      return `<h4>Choix « ${esc(it.label)} »</h4>
        <label>Texte <input data-k="label" maxlength="18" value="${esc(it.label)}"></label>
        <label>Icône <select data-k="icon">${opt([['', '(aucune)'], ...MENU_ICONS.map((n, i): [string, string] => [String(i), ICON_CHAR[i] + ' ' + n])], it.icon === undefined ? '' : String(it.icon))}</select></label>
        <label>Quand on valide <select data-k="action">${opt([['goto', 'aller à un écran'], ['blocks', 'lancer des blocs'], ['setting', 'régler une valeur'], ['back', 'revenir en arrière']], it.action)}</select></label>
        ${it.action === 'goto' ? `<label>Écran <select data-k="target">${opt([['', '(choisir)'], ...app.screens.filter((x) => x.id !== s.id).map((x): [string, string] => [x.id, x.title])], it.target ?? '')}</select></label><button data-a="newtarget">+ nouvel écran pour ce choix</button>` : ''}
        ${it.action === 'blocks' ? `<p class="hint">Les blocs « quand on choisit ${esc(it.label)} » (catégorie Mon montage) sont lancés, puis le menu revient. « Ajouter au programme » les crée pour toi.</p>` : ''}
        ${it.action === 'setting' && st ? `
          <label>Variable <input data-k="var" maxlength="20" value="${esc(st.var)}"></label>
          <label>Sorte <select data-k="kind">${opt([['number', 'nombre'], ['bool', 'oui / non'], ['list', 'liste de choix']], st.kind)}</select></label>
          ${st.kind === 'number' ? `<label>De <input data-k="min" type="number" value="${st.min}"></label><label>à <input data-k="max" type="number" value="${st.max}"></label><label>pas <input data-k="step" type="number" value="${st.step}" min="0.01" step="any"></label><label>Unité <input data-k="unit" maxlength="4" value="${esc(st.unit)}"></label>` : ''}
          ${st.kind === 'list' ? `<label>Choix (séparés par ;) <input data-k="options" value="${esc(st.options.join(';'))}"></label>` : ''}
          <label><input type="checkbox" data-k="save"${st.save ? ' checked' : ''}> garder en mémoire (même éteint)</label>
          <p class="hint">Dans le programme, la variable « ${esc(st.var)} » contient la valeur${st.kind === 'list' ? ' : 0 pour le 1er choix, 1 pour le 2e…' : st.kind === 'bool' ? ' : 1 = oui, 0 = non' : ''}.</p>` : ''}
        <label><input type="checkbox" data-k="confirm"${it.confirm ? ' checked' : ''}> demander « Sûr ? » avant</label>
        <label>Code secret <input data-k="code" maxlength="8" inputmode="numeric" placeholder="aucun" value="${esc(it.code ?? '')}" style="width:80px"></label>
        <button data-a="delitem" class="danger">Supprimer ce choix</button>`;
    }
    if (!s) return '';
    return `<h4>Écran « ${esc(s.title)} »</h4>
      <label>Titre <input data-k="title" maxlength="18" value="${esc(s.title)}"></label>
      <label>Sorte <select data-k="skind">${opt([['menu', 'liste de choix'], ['page', 'page d’information (blocs)']], s.kind)}</select></label>
      ${s.kind === 'page' ? '<p class="hint">Une page montre ce que dessinent les blocs « page … : afficher » (mesures, heure…). Elle se redessine 2 fois par seconde. OK ou retour pour quitter.</p>' : ''}
      ${s.id !== app.start ? '<button data-a="setstart">En faire l’écran de départ</button>' : ''}
      <button data-a="delscreen" class="danger"${app.screens.length < 2 ? ' disabled' : ''}>Supprimer cet écran</button>`;
  }

  /** The colour screen of the montage, when the menu has a beautiful look. */
  const nice = () => (app.look ? state.circuit.parts.find((x) => x.type === 'tft') : undefined);
  function paint() {
    const cv = box.querySelector<HTMLCanvasElement>('.mn-nice'), p = nice(), m = sim;
    if (!cv || !p || !m) return;
    const c = m.cur;
    paintMenu(cv, app, ...tftDim(p), { title: c.title, depth: m.stack.length, items: c.items, choice: m.choice, get top() { return m.top; }, set top(v) { m.top = v; }, edit: m.edit, value: (it) => m.values.get(it.setting!.var) ?? 0, text: (it) => settingText(it.setting!, m.values.get(it.setting!.var) ?? 0), mode: m.mode, asked: m.pending?.label ?? '', typed: m.typed.length, digit: m.digit, digits: (m.pending?.code ?? '').replace(/\D/g, '').slice(0, 8).length, yes: m.yes, page: c.kind === 'page', asleep: m.asleep });
  }
  function previewHtml() {
    const size = screenSize();
    sim ??= new MenuSim(app, size.cols, Math.min(size.rows, 8));
    const lines = sim.lines();
    const keys = `<div class="mn-keys"><button data-k2="prev">▲</button><button data-k2="next">▼</button><button data-k2="ok">OK</button><button data-k2="back">↩</button></div>
      <p class="hint" id="mn-log">${esc(sim.log || 'Essaie la navigation avec ces boutons.')}</p>`;
    if (nice()) return `<canvas class="mn-nice"></canvas>${keys}`;
    return `<div class="mn-prev-screen ${size.kind}">${lines.map((l) => `<div>${esc(l).replace(/ /g, '&nbsp;')}</div>`).join('')}</div>
${keys}`;
  }

  function render() {
    const warn = checkMenu(app);
    const size = screenSize();
    box.innerHTML = `<div class="dr-panel mn-panel">
      <div class="dr-head"><b>🧭 Éditeur de menus</b><span class="dr-hint">Écran du montage : ${size.kind === 'lcd' ? `LCD ${size.cols}×${size.rows}` : size.kind === 'oled' ? 'OLED' : 'TFT'} · ${size.cols} lettres × ${size.rows} lignes</span><button data-a="close">Fermer</button></div>
      <div class="insp-row">
        <select data-a="pick">${opt(state.menus.map((m): [string, string] => [m.id, m.name]), app.id)}</select>
        <button data-a="newapp">+ Nouveau menu</button>
        <input data-k="name" maxlength="24" value="${esc(app.name)}">
        <label>Navigation <select data-k="nav">${opt(NAVS, app.nav)}</select></label>
      </div>
      <div class="insp-row">
        <label><input type="checkbox" data-k="titlebar"${app.title ? ' checked' : ''}> barre de titre</label>
        ${size.kind === 'tft' ? `<label>Style <select data-k="look">${opt(LOOKS, app.look ?? '')}</select></label>${app.look ? `<label>Couleurs <select data-k="theme">${opt(Object.entries(THEMES).map(([k, v]): [string, string] => [k, v[0]]), app.theme ?? 'nuit')}</select></label>` : ''}` : ''}
        ${nice() ? '' : `<label>Curseur <select data-k="cursor">${opt([['', '> (normal)'], ...state.sprites.filter((x) => x.kind === 'cursor' || x.kind === 'image').map((x): [string, string] => [x.id, '👾 ' + x.name + ' (' + x.screen.toUpperCase() + ')'])], app.cursor ?? '')}</select></label>`}
        ${nice() ? '' : `<label><input type="checkbox" data-k="slide"${app.slide ? ' checked' : ''}> glissement entre écrans</label>`}
        <label>Sans appui pendant <input data-k="idle" type="number" min="0" value="${app.idle}" style="width:55px"> s :</label>
        <select data-k="idleAction">${opt([['home', 'retour au départ'], ['sleep', 'écran en veille']], app.idleAction)}</select>
      </div>
      <div class="ps3">
        <div class="ps-tools">
          <button data-a="addscreen" data-k="menu" data-label="Nouvel écran menu" title="Nouvel écran menu">📋</button>
          <button data-a="addscreen" data-k="page" data-label="Nouvelle page d’information" title="Nouvelle page d’information">📄</button>
          ${scr()?.kind === 'menu' ? `<button data-a="additem" data-id="${scr().id}" data-label="Ajouter un choix" title="Ajouter un choix">➕</button>` : ''}
          ${selItem ? `<button data-a="up" data-id="${selItem}" data-label="Monter le choix" title="Monter le choix">↑</button><button data-a="down" data-id="${selItem}" data-label="Descendre le choix" title="Descendre le choix">↓</button><button data-a="delitem" data-label="Supprimer le choix" title="Supprimer le choix">🗑</button>` : app.screens.length > 1 ? '<button data-a="delscreen" data-label="Supprimer l’écran" title="Supprimer l’écran">🗑</button>' : ''}
        </div>
        <div class="ps3-stage">
          <div class="mn-tabs"><button data-a="tab" data-t="tree" class="${tab === 'tree' ? 'on' : ''}">▶ Aperçu</button><button data-a="tab" data-t="map" class="${tab === 'map' ? 'on' : ''}">🗺 Carte</button></div>
          ${tab === 'tree' ? `<div class="mn-prev">${previewHtml()}</div>` : `<div class="mn-view">${mapHtml()}</div>`}
        </div>
        <div class="ps3-side">
          <div class="ps3-pnl"><div class="ps3-h">Écrans et choix</div><div class="mn-view">${treeHtml()}</div></div>
          <div class="ps3-pnl"><div class="ps3-h">Propriétés</div><div class="mn-edit">${editorHtml()}</div></div>
        </div>
      </div>
      ${warn.length ? `<div class="mn-warn">${warn.map((w) => `<div>⚠ ${esc(w)}</div>`).join('')}</div>` : ''}
      <div class="insp-row"><button class="primary" data-a="insert">➕ Ajouter au programme</button><button data-a="delapp" class="danger">Supprimer ce menu</button>
        <span class="hint">Crée le bloc « menu » dans la boucle, les blocs des choix « lancer des blocs » et des pages, les variables des réglages et les boutons qui manquent.</span></div>
    </div>`;
    paint();
  }

  box.addEventListener('click', (e) => {
    const k2 = (e.target as HTMLElement).closest<HTMLElement>('[data-k2]');
    if (k2) {
      sim?.key(k2.dataset.k2 as any);
      box.querySelector('.mn-prev')!.innerHTML = previewHtml();
      paint();
      return;
    }
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!el) return;
    const a = el.dataset.a;
    const s = scr();
    if (a === 'close') return box.remove();
    if (a === 'tab') {
      tab = el.dataset.t as any;
      return render();
    }
    if (a === 'selscreen') {
      selScreen = el.dataset.id!;
      selItem = null;
      return render();
    }
    if (a === 'selitem' && !(e.target as HTMLElement).closest('button')) {
      selItem = el.dataset.id!;
      selScreen = (el.dataset.screen ?? selScreen);
      return render();
    }
    if (a === 'up' || a === 'down') {
      for (const sc of app.screens) {
        const i = sc.items.findIndex((x) => x.id === el.dataset.id);
        if (i < 0) continue;
        const j = a === 'up' ? i - 1 : i + 1;
        if (j < 0 || j >= sc.items.length) return;
        [sc.items[i], sc.items[j]] = [sc.items[j], sc.items[i]];
      }
      return changed();
    }
    if (a === 'additem') {
      const sc = app.screens.find((x) => x.id === el.dataset.id)!;
      const it: MenuItem = { id: uid('c'), label: 'Choix ' + (sc.items.length + 1), action: 'blocks' };
      sc.items.push(it);
      selScreen = sc.id;
      selItem = it.id;
      return changed();
    }
    if (a === 'addscreen') {
      const kind = el.dataset.k === 'page' ? 'page' : 'menu';
      const sc: MenuScreen = { id: uid('e'), title: kind === 'page' ? 'Page' : 'Sous-menu', kind, items: kind === 'menu' ? [{ id: uid('c'), label: 'Retour', action: 'back' }] : [] };
      app.screens.push(sc);
      selScreen = sc.id;
      selItem = null;
      return changed();
    }
    if (a === 'newtarget') {
      const it = item();
      if (!it) return;
      const sc: MenuScreen = { id: uid('e'), title: it.label, kind: 'menu', items: [{ id: uid('c'), label: 'Retour', action: 'back' }] };
      app.screens.push(sc);
      it.target = sc.id;
      return changed();
    }
    if (a === 'delitem' && s) {
      s.items = s.items.filter((x) => x.id !== selItem);
      selItem = null;
      return changed();
    }
    if (a === 'delscreen' && s && app.screens.length > 1) {
      app.screens = app.screens.filter((x) => x.id !== s.id);
      for (const sc of app.screens) for (const it of sc.items) if (it.target === s.id) it.target = undefined;
      if (app.start === s.id) app.start = app.screens[0].id;
      selScreen = app.start;
      return changed();
    }
    if (a === 'setstart' && s) {
      app.start = s.id;
      return changed();
    }
    if (a === 'newapp') {
      app = exampleMenu(state.menus.length + 1);
      state.menus.push(app);
      selScreen = app.start;
      selItem = null;
      return changed();
    }
    if (a === 'delapp') {
      state.menus = state.menus.filter((x) => x !== app);
      if (!state.menus.length) state.menus.push(exampleMenu(1));
      app = state.menus[0];
      selScreen = app.start;
      selItem = null;
      return changed();
    }
    if (a === 'insert') {
      host.insert(app);
      return;
    }
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.a === 'pick') {
      app = state.menus.find((x) => x.id === el.value) ?? app;
      selScreen = app.start;
      selItem = null;
      return changed();
    }
    const k = el.dataset.k;
    if (!k) return;
    const s = scr();
    const it = item();
    const v = el.value;
    if (k === 'name') app.name = v.trim() || 'Menu';
    else if (k === 'nav') app.nav = v as any;
    else if (k === 'titlebar') app.title = el.checked;
    else if (k === 'slide') app.slide = el.checked;
    else if (k === 'cursor') app.cursor = v || undefined;
    else if (k === 'look') app.look = (v || undefined) as MenuApp['look'];
    else if (k === 'theme') app.theme = v;
    else if (k === 'idle') app.idle = Math.max(0, Number(v) || 0);
    else if (k === 'idleAction') app.idleAction = v === 'sleep' ? 'sleep' : 'home';
    else if (k === 'title' && s) s.title = v.trim() || 'Écran';
    else if (k === 'skind' && s) {
      s.kind = v === 'page' ? 'page' : 'menu';
      if (s.kind === 'page') s.items = [];
    } else if (it) {
      if (k === 'label') it.label = v.trim() || 'Choix';
      else if (k === 'confirm') it.confirm = el.checked || undefined;
      else if (k === 'code') it.code = v.replace(/\D/g, '').slice(0, 8) || undefined;
      else if (k === 'icon') it.icon = v === '' ? undefined : Number(v);
      else if (k === 'action') {
        it.action = v as any;
        if (it.action === 'setting' && !it.setting) it.setting = newSetting(('reglage' + it.label).normalize('NFD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 20) || 'reglage');
      } else if (k === 'target') it.target = v || undefined;
      else if (it.setting) {
        const st = it.setting;
        if (k === 'var') st.var = v.trim();
        else if (k === 'kind') st.kind = v as any;
        else if (k === 'min') st.min = Number(v) || 0;
        else if (k === 'max') st.max = Number(v) || 0;
        else if (k === 'step') st.step = Math.abs(Number(v)) || 1;
        else if (k === 'unit') st.unit = v.trim();
        else if (k === 'options') st.options = v.split(';').map((x) => x.trim()).filter(Boolean);
        else if (k === 'save') st.save = el.checked;
      }
    }
    changed();
  });
  // drag and drop to reorder the choices (also between screens)
  let dragId: string | null = null;
  box.addEventListener('dragstart', (e) => {
    dragId = (e.target as HTMLElement).closest<HTMLElement>('[data-item]')?.dataset.item ?? null;
  });
  box.addEventListener('dragover', (e) => {
    if (dragId && (e.target as HTMLElement).closest('[data-item], [data-screen]')) e.preventDefault();
  });
  box.addEventListener('drop', (e) => {
    e.preventDefault();
    const over = (e.target as HTMLElement).closest<HTMLElement>('[data-item]');
    const into = (e.target as HTMLElement).closest<HTMLElement>('.mn-screen');
    if (!dragId || !into) return;
    const from = app.screens.find((s) => s.items.some((i) => i.id === dragId));
    const to = app.screens.find((s) => s.id === into.dataset.screen);
    if (!from || !to || to.kind !== 'menu') return;
    const it = from.items.find((i) => i.id === dragId)!;
    from.items = from.items.filter((i) => i !== it);
    const at = over ? to.items.findIndex((i) => i.id === over.dataset.item) : to.items.length;
    to.items.splice(at < 0 ? to.items.length : at, 0, it);
    dragId = null;
    changed();
  });
  render();
}
