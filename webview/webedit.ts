/* « Éditeur de page web »: the page of the ESP32 on a phone, made by hand. What each item shows or commands is written
 * into the blocks; the look of the page is kept in the project. */
import * as Blockly from 'blockly/core';
import { state } from './state';
import type { CPart } from './circuit';
import type { ValueChoice } from './livescreen';
import { boardFacts, isDay, noRoom, webLimits, webLoad } from './webload';
import { board } from './boards';
import { WEB_COLORS, WEB_CSS, WEB_THEMES, WebItem, WebKind, WebPage, pageClient, pageOf, pageSpec, isInput } from './webpage';

export interface WebHost {
  ws: Blockly.WorkspaceSvg;
  t: (s: string) => string;
  values: () => ValueChoice[];
  parts: () => { part: CPart; label: string }[];
  done: (made: number) => void;
  code: () => string; // the program as it is now
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const KINDS: [WebKind, string, string][] = [
  ['button', '⏺', 'Bouton'], ['toggle', '◐', 'Interrupteur'], ['slider', '🎚', 'Curseur'], ['color', '🎨', 'Couleur'],
  ['value', '#', 'Valeur'], ['gauge', '◠', 'Jauge'], ['chart', '📈', 'Courbe'], ['text', 'T', 'Texte'],
];
type Draft = WebItem & { id: number; was?: string; link?: string }; // was: its name in the blocks ; link: '' = the blocks decide
const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });

/** What an item can command: the parts that fit, with the blocks that do it. */
function commands(k: WebKind, parts: { part: CPart; label: string }[]): { label: string; json: (name: string) => any }[] {
  const out: { label: string; json: (name: string) => any }[] = [];
  const on = (type: string, id: string, s: string) => ({ block: { type, fields: { PART: id, STATE: s } } });
  const read = (name: string) => ({ block: { type: 'web_read', fields: { LABEL: name } } });
  for (const { part: p, label } of parts) {
    const F = { PART: p.id };
    const sw = p.type === 'led' ? 'comp_led' : p.type === 'relay' ? 'comp_relay' : null;
    if (k === 'button') {
      if (sw) for (const [w, s] of [['allumer', 'HIGH'], ['éteindre', 'LOW']]) out.push({ label: `${w} ${label}`, json: () => on(sw, p.id, s).block });
      if (p.type === 'buzzer') out.push({ label: `faire sonner ${label}`, json: () => ({ type: 'comp_tone', fields: F, inputs: { FREQ: num(880), DURATION: num(200) } }) });
      if (p.type === 'servo') for (const a of [0, 90, 180]) out.push({ label: `${label} à ${a} °`, json: () => ({ type: 'comp_servo', fields: F, inputs: { ANGLE: num(a) } }) });
    }
    if (k === 'toggle' && sw) out.push({ label: `allumer / éteindre ${label}`, json: (name) => ({ type: 'controls_if', extraState: { hasElse: true }, inputs: { IF0: { block: { type: 'web_on', fields: { LABEL: name } } }, DO0: on(sw, p.id, 'HIGH'), ELSE: on(sw, p.id, 'LOW') } }) });
    if (k === 'slider') {
      if (p.type === 'led') out.push({ label: `intensité de ${label} (0 à 100)`, json: (name) => ({ type: 'comp_led_pwm', fields: F, inputs: { VALUE: read(name) } }) });
      if (p.type === 'servo') out.push({ label: `angle de ${label} (0 à 180)`, json: (name) => ({ type: 'comp_servo', fields: F, inputs: { ANGLE: read(name) } }) });
      if (p.type === 'motor') out.push({ label: `vitesse de ${label} (0 à 100)`, json: (name) => ({ type: 'comp_motor', fields: { ...F, DIR: '1' }, inputs: { SPEED: read(name) } }) });
    }
    if (k === 'color') {
      const c = (name: string, bit: string) => ({ block: { type: 'web_color', fields: { C: bit, LABEL: name } } });
      const mix = (name: string) => ({ R: c(name, '16'), G: c(name, '8'), B: c(name, '0') });
      if (p.type === 'rgb') out.push({ label: `couleur de ${label}`, json: (name) => ({ type: 'comp_rgb_mix', fields: F, inputs: mix(name) }) });
    }
  }
  return out;
}

const MODELS: [string, Partial<WebPage>][] = [
  ['Télécommande', { items: [{ kind: 'button', name: 'Allumer', color: '#2ea55a', half: true }, { kind: 'button', name: 'Éteindre', color: '#e0483e', half: true }, { kind: 'slider', name: 'Intensité', min: 0, max: 100, unit: '%' }] }],
  ['Station météo', { theme: 2, items: [{ kind: 'gauge', name: 'Température', min: -10, max: 40, unit: '°C', color: '#e8912d', half: true }, { kind: 'gauge', name: 'Humidité', min: 0, max: 100, unit: '%', color: '#14a3a8', half: true }, { kind: 'chart', name: 'Évolution', unit: '°C', color: '#e8912d' }] }],
  ['Lampe de couleur', { theme: 4, items: [{ kind: 'color', name: 'Couleur' }, { kind: 'toggle', name: 'Lampe', color: '#d84f94' }] }],
  ['Serre', { theme: 3, items: [{ kind: 'gauge', name: 'Terre', min: 0, max: 100, unit: '%', color: '#2ea55a', half: true }, { kind: 'value', name: 'Température', unit: '°C', half: true }, { kind: 'toggle', name: 'Pompe', color: '#2ea55a' }, { kind: 'text', name: 'Arrose quand la terre passe sous 30 %.' }] }],
];

export function openWebEditor(host: WebHost) {
  const { t, ws } = host;
  document.getElementById('web-dlg')?.remove();
  let next = 1;
  const first = pageOf(ws);
  let title = first.title, theme = first.theme;
  let items: Draft[] = first.items.map((i) => ({ ...i, id: next++, was: i.name }));
  let sel: number | null = items[0]?.id ?? null;
  const past: string[] = [], future: string[] = [];
  const snap = () => JSON.stringify({ title, theme, items, sel });
  const back = (s: string) => ({ title, theme, items, sel } = JSON.parse(s));
  let typing = '';
  const change = (f: () => void, group = '') => {
    if (!group || group !== typing) { past.push(snap()); if (past.length > 80) past.shift(); }
    typing = group;
    future.length = 0;
    f();
    draw();
  };
  const blocksOf = (name: string) => ws.getAllBlocks(false).filter((b) => b.type.startsWith('web_') && b.type !== 'web_start' && b.getFieldValue('LABEL') === name);
  const box = document.createElement('div');
  box.id = 'web-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel we-panel"><div class="dr-head"><b>🌐 ${esc(t('Éditeur de page web'))}</b><span class="hint"></span><button data-a="undo" title="${esc(t('Annuler'))} (Ctrl+Z)">↶</button><button data-a="redo" title="${esc(t('Refaire'))} (Ctrl+Y)">↷</button><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="we-body"><div class="we-left"><b>${esc(t('Ajouter'))}</b>${KINDS.map(([k, i, l]) => `<button data-add="${k}"><i>${i}</i> ${esc(t(l))}</button>`).join('')}
      <select data-a="model"><option value="">${esc(t('Page toute prête…'))}</option>${MODELS.map(([n], i) => `<option value="${i}">${esc(t(n))}</option>`).join('')}</select></div>
      <div class="ph-case we-phone"><div class="ph-web"></div></div>
      <div class="we-right"></div></div>
    <div class="we-load"></div>
    <div class="we-end"><span class="hint we-note"></span><button data-a="ok" class="primary">${esc(t('Mettre dans le programme'))}</button></div></div>`;
  document.body.appendChild(box);
  const q = <E extends HTMLElement>(s: string) => box.querySelector<E>(s)!;
  const sh = q('.ph-web').attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>:host{display:block;height:100%}${WEB_CSS}.pg .i{cursor:grab;outline:2px solid transparent;outline-offset:2px;user-select:none;touch-action:none}.pg .i>*{pointer-events:none}.pg .i.sel{outline-color:#378ef0}.pg .none{color:var(--s);text-align:center;padding:40px 10px}</style><div></div>`;
  const root = sh.lastElementChild as HTMLElement;
  const cur = () => items.find((i) => i.id === sel) ?? null;
  const linkNow = (i: Draft): string => {
    if (i.link !== undefined) return i.link;
    const b = i.was ? blocksOf(i.was) : [];
    return b.length ? '*' : '';
  };
  const choices = (i: Draft): string[] => (isInput(i.kind) ? commands(i.kind, host.parts()).map((c) => c.label) : host.values().map((v) => v.label));
  function draw() {
    const page: WebPage = { title, theme, items };
    const top = root.scrollTop;
    const show = pageClient(root, pageSpec(page), () => {});
    const demo = (i: Draft, v: number) => { const lo = i.min ?? 0, hi = i.max ?? 100; return { gauge: String(Math.round((lo + (hi - lo) * 0.6) * 10) / 10), slider: String((lo + hi) / 2), toggle: '1', value: '12', color: '3641072', text: '', button: '', chart: String(v) }[i.kind]; };
    for (const v of [20, 22, 21, 24, 26, 25, 28, 27]) show(items.map((i) => demo(i, v)));
    root.scrollTop = top;
    if (!items.length) root.insertAdjacentHTML('beforeend', `<p class="none">${esc(t('Ajoute un bouton, une jauge… ou choisis une page toute prête.'))}</p>`);
    root.querySelectorAll<HTMLElement>('.i').forEach((e, n) => e.classList.toggle('sel', items[n].id === sel));
    q<HTMLButtonElement>('[data-a=undo]').disabled = !past.length;
    q<HTMLButtonElement>('[data-a=redo]').disabled = !future.length;
    props();
    weigh();
  }
  /** What the page asks of this board, and what it can no longer take. */
  const code = host.code();
  let limits = false;
  function weigh() {
    const l = webLoad({ title, theme, items }, code, first), more = noRoom(l), day = noRoom(l, true), f = boardFacts();
    const ko = (n: number) => (n >= 1e6 ? (n / 1048576).toFixed(2).replace('.', ',') + ' Mo' : Math.round(n / 1024) + ' ko');
    const bar = (id: string, name: string, n: number, max: number, text: string, tip: string) => {
      const pc = Math.round((n * 100) / max), c = pc >= 97 ? 'bad' : pc >= 80 ? 'mid' : '';
      return `<div class="we-g ${c}" data-g="${id}" title="${esc(t(tip))}"><span>${esc(t(name))}</span><b>${esc(text)}</b><div><i style="width:${Math.min(100, pc)}%"></i></div></div>`;
    };
    const said = !l.fits ? (l.flash > l.flashMax * 0.98 ? t('Trop gros pour cette carte : enlève des éléments ou des blocs.') : t('Trop de mémoire demandée : enlève des courbes sur 24 heures ou des éléments.'))
      : l.items > l.itemsMax ? t('Trop d’éléments pour cette carte : la page sera lente.') : l.days > l.daysMax ? t('Trop de courbes sur 24 heures pour cette carte.') : '';
    q('.we-load').innerHTML = `<div class="we-lt ${!l.fits ? 'bad' : said || more ? 'mid' : 'ok'}"><b>${esc(board.label)}</b><span>${esc(said || (more ? t(more) : t('Cette page convient à ta carte.')))}</span></div>
      ${bar('items', 'Éléments', l.items, l.itemsMax, `${l.items} / ${l.itemsMax}`, 'Nombre d’éléments conseillé au plus sur cette carte')}
      ${bar('ram', 'Mémoire au travail', l.ram, l.ramMax, `≈ ${ko(l.ram)} / ${ko(l.ramMax)}`, 'Estimation, Wi-Fi allumé et page ouverte. Une marge est gardée pour que la carte ne redémarre pas.')}
      ${bar('flash', 'Programme', l.flash, l.flashMax, `≈ ${ko(l.flash)} / ${ko(l.flashMax)}`, 'Estimation du programme entier, page comprise')}
      <div class="we-g plain" data-g="page" title="${esc(t('Temps estimé pour ouvrir la page sur un Wi-Fi ordinaire'))}"><span>${esc(t('Poids de la page'))}</span><b>≈ ${ko(l.page)} · ${l.seconds.toFixed(1).replace('.', ',')} s</b></div>
      <button data-a="limits" aria-expanded="${limits}">${esc(t('Ce que cette carte ne peut pas faire'))}</button>
      ${limits ? `<div class="we-no"><p>${f.cores === 2 ? esc(t('2 cœurs')) : esc(t('1 cœur'))} · ${f.mhz} MHz · ${f.ram} ${esc(t('ko de mémoire'))}</p>${webLimits().map(([a, b]) => `<div><b>${esc(t(a))}</b><span>${esc(t(b))}</span></div>`).join('')}</div>` : ''}`;
    box.querySelectorAll<HTMLButtonElement>('[data-add]').forEach((b) => { b.disabled = !!more; b.title = more ? t(more) : ''; });
    const copy = box.querySelector<HTMLButtonElement>('[data-a=copy]'), i = cur(), c = i && isDay(i) ? day || more : more;
    if (copy) { copy.disabled = !!c; copy.title = c ? t(c) : ''; }
    const d = box.querySelector<HTMLInputElement>('[data-f=day]');
    if (d && !d.checked && day) { d.disabled = true; d.parentElement!.title = t(day); d.parentElement!.insertAdjacentHTML('afterend', `<p class="hint we-why">${esc(t(day))}</p>`); }
    if (!l.fits) q<HTMLButtonElement>('[data-a=ok]').disabled = true;
  }
  function props() {
    const right = q('.we-right'), i = cur();
    const active = (document.activeElement as HTMLElement)?.dataset?.f, pos = (document.activeElement as HTMLInputElement)?.selectionStart;
    const swatch = WEB_COLORS.map((c) => `<button class="we-sw${(i?.color ?? WEB_COLORS[0]) === c ? ' on' : ''}" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('');
    const link = i && linkNow(i), list = i ? choices(i) : [];
    right.innerHTML = `<label>${esc(t('Titre de la page'))}<input data-f="title" value="${esc(title)}" maxlength="40"></label>
      <label>${esc(t('Couleurs'))}<select data-f="theme">${WEB_THEMES.map((n, k) => `<option value="${k}"${k === theme ? ' selected' : ''}>${esc(t(n))}</option>`).join('')}</select></label><hr>
      ${!i ? `<p class="hint">${esc(t('Clique sur un élément du téléphone pour le régler, glisse-le pour le déplacer.'))}</p>` : `
      <b>${esc(t(KINDS.find(([k]) => k === i.kind)![2]))}</b>
      <label>${esc(t(i.kind === 'text' ? 'Texte' : 'Nom'))}<input data-f="name" value="${esc(i.name)}" maxlength="${i.kind === 'text' ? 120 : 30}"></label>
      ${i.kind === 'text' ? '' : `<label>${esc(t(isInput(i.kind) ? 'Commande' : 'Montre'))}<select data-f="link">${link === '*' ? `<option value="*" selected>${esc(t('ce que disent les blocs'))}</option>` : ''}<option value=""${link === '' ? ' selected' : ''}>${esc(t('rien pour l’instant'))}</option>${list.map((l) => `<option${l === link ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${list.length ? '' : `<p class="hint">${esc(t(isInput(i.kind) ? 'Aucun composant du montage ne va avec : ajoute une LED, un servo, un relais…' : 'Ajoute un capteur au montage, ou crée une variable.'))}</p>`}`}
      ${i.kind === 'gauge' || i.kind === 'slider' ? `<div class="we-two"><label>${esc(t('De'))}<input data-f="min" type="number" value="${i.min ?? 0}"></label><label>${esc(t('à'))}<input data-f="max" type="number" value="${i.max ?? 100}"></label></div>` : ''}
      ${['value', 'gauge', 'chart', 'slider'].includes(i.kind) ? `<label>${esc(t('Unité'))}<input data-f="unit" value="${esc(i.unit ?? '')}" maxlength="8" placeholder="°C, %…"></label>` : ''}
      ${['value', 'text', 'color'].includes(i.kind) ? '' : `<div class="we-sws">${swatch}</div>`}
      ${i.kind === 'chart' ? `<label class="we-check"><input data-f="day" type="checkbox"${i.day ? ' checked' : ''}> ${esc(t('garder 24 heures (une mesure toutes les 10 min, à télécharger)'))}</label>` : ''}
      <label class="we-check"><input data-f="half" type="checkbox"${i.half ? ' checked' : ''}> ${esc(t('demi-largeur (deux côte à côte)'))}</label>
      <div class="we-two"><button data-a="up" title="${esc(t('Monter'))}">↑</button><button data-a="down" title="${esc(t('Descendre'))}">↓</button><button data-a="copy">${esc(t('Copier'))}</button><button data-a="del">${esc(t('Supprimer'))}</button></div>`}`;
    if (active) {
      const e = right.querySelector<HTMLInputElement>(`[data-f="${active}"]`);
      e?.focus();
      try { if (e && pos !== null) e.setSelectionRange(pos, pos); } catch { /* a number field has no cursor position */ }
    }
    const twice = items.find((x, n) => x.kind !== 'text' && items.findIndex((y) => y.kind !== 'text' && y.name.trim() === x.name.trim()) !== n);
    const empty = items.some((x) => !x.name.trim());
    q('.we-note').textContent = twice ? `⚠ ${t('Deux éléments ont le même nom')} : ${twice.name}` : empty ? `⚠ ${t('Un élément n’a pas de nom')}` : '';
    q<HTMLButtonElement>('[data-a=ok]').disabled = !!twice || empty;
  }
  const free = (base: string) => { let s = base; for (let n = 2; items.some((i) => i.name === s); n++) s = `${base} ${n}`; return s; };
  const full = () => !!noRoom(webLoad({ title, theme, items }, code, first));
  const add = (k: WebKind) => !full() && change(() => {
    const d: Draft = { id: next++, kind: k, name: free(t(KINDS.find((x) => x[0] === k)![2])), color: WEB_COLORS[items.length % WEB_COLORS.length], ...(k === 'gauge' || k === 'slider' ? { min: 0, max: 100 } : {}) };
    const at = items.findIndex((i) => i.id === sel);
    items.splice(at < 0 ? items.length : at + 1, 0, d);
    sel = d.id;
  });
  const act = (a: string) => {
    const n = items.findIndex((i) => i.id === sel);
    if (a === 'close') return close();
    if (a === 'undo' && past.length) { future.push(snap()); back(past.pop()!); typing = ''; return draw(); }
    if (a === 'redo' && future.length) { past.push(snap()); back(future.pop()!); typing = ''; return draw(); }
    if (a === 'limits') { limits = !limits; weigh(); return box.querySelector<HTMLElement>('[data-a=limits]')!.focus(); }
    if (a === 'ok') return save();
    if (n < 0) return;
    if (a === 'up' && n > 0) change(() => items.splice(n - 1, 0, ...items.splice(n, 1)));
    if (a === 'down' && n < items.length - 1) change(() => items.splice(n + 1, 0, ...items.splice(n, 1)));
    if (a === 'del') change(() => { items.splice(n, 1); sel = items[Math.min(n, items.length - 1)]?.id ?? null; });
    if (a === 'copy') change(() => { const c = { ...items[n], id: next++, was: undefined, link: linkNow(items[n]) === '*' ? '' : items[n].link, name: free(items[n].name) }; items.splice(n + 1, 0, c); sel = c.id; });
  };
  box.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.add) add(b.dataset.add as WebKind);
    else if (b.dataset.color) change(() => (cur()!.color = b.dataset.color));
    else if (b.dataset.a) act(b.dataset.a);
  });
  const edit = (e: Event) => {
    const f = e.target as HTMLInputElement, k = f.dataset.f;
    if (f.dataset.a === 'model' && f.value) {
      const m = MODELS[Number(f.value)][1];
      f.value = '';
      return change(() => { theme = m.theme ?? theme; items = m.items!.map((i) => ({ ...i, name: t(i.name), id: next++ })); sel = items[0].id; });
    }
    if (!k || (e.type === 'input') !== !(f instanceof HTMLSelectElement || f.type === 'checkbox')) return;
    change(() => {
      const i = cur();
      if (k === 'title') title = f.value;
      else if (k === 'theme') theme = Number(f.value);
      else if (!i) return;
      else if (k === 'half') i.half = f.checked;
      else if (k === 'day') i.day = f.checked;
      else if (k === 'min' || k === 'max') i[k] = Number(f.value) || 0;
      else if (k === 'link') {
        i.link = f.value;
        const u = host.values().find((v) => v.label === f.value);
        if (!isInput(i.kind) && u?.unit !== undefined) i.unit = u.unit;
        if (i.kind === 'slider' && f.value) i.max = f.value.startsWith('angle') ? 180 : 100;
      } else (i as any)[k] = f.value;
    }, k === 'name' || k === 'title' || k === 'min' || k === 'max' || k === 'unit' ? k + sel : '');
  };
  box.addEventListener('input', edit);
  box.addEventListener('change', edit);
  // on the phone: click to choose, drag to move
  root.addEventListener('pointerdown', (e) => {
    const n = Array.from(root.querySelectorAll('.i')).indexOf((e.target as HTMLElement).closest('.i')!);
    if (n < 0) return;
    e.preventDefault();
    (document.activeElement as HTMLElement)?.blur();
    sel = items[n].id;
    typing = '';
    draw();
    const before = snap();
    let moved = false;
    const move = (m: PointerEvent) => {
      const over = Array.from(root.querySelectorAll<HTMLElement>('.i')).findIndex((x) => { const r = x.getBoundingClientRect(); return m.clientX >= r.left && m.clientX <= r.right && m.clientY >= r.top && m.clientY <= r.bottom; });
      const from = items.findIndex((i) => i.id === sel);
      if (over < 0 || over === from) return;
      if (!moved) { past.push(before); future.length = 0; moved = true; }
      items.splice(over, 0, ...items.splice(from, 1));
      draw();
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
  const key = (e: KeyboardEvent) => {
    const typing_ = (e.target as HTMLElement).matches?.('input,select');
    if (e.key === 'Escape') close();
    else if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) act(e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo');
    else if (!typing_ && e.key === 'Delete') act('del');
    else if (!typing_ && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) act(e.key === 'ArrowUp' ? 'up' : 'down');
    else return void (typing_ && e.stopPropagation());
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('keydown', key, true);
  function close() {
    document.removeEventListener('keydown', key, true);
    box.remove();
  }
  /** The page goes into the project, and the blocks follow: names changed, items removed, commands and values asked. */
  function save() {
    items.forEach((i) => (i.name = i.name.trim()));
    const parts = host.parts(), vals = host.values();
    const append = (json: any) => Blockly.serialization.blocks.append(json, ws, { recordUndo: true }) as Blockly.BlockSvg;
    let made = 0;
    const events: Blockly.BlockSvg[] = [];
    Blockly.Events.setGroup(true);
    try {
      const old = first.items;
      state.web = { title: title.trim() || t('Ma carte'), theme, items: items.map(({ id, was, link, ...i }) => i) };
      // all the blocks of a name are found before any name changes
      const found = old.map((o) => ({ o, blocks: o.kind === 'text' ? [] : blocksOf(o.name), now: items.find((i) => i.was === o.name) }));
      for (const { blocks, now, o } of found) for (const b of blocks) {
        if (b.isDisposed()) continue;
        if (!now) b.dispose(true);
        else if (now.name !== o.name) { (b.getField('LABEL') as any).getOptions?.(false); b.setFieldValue(now.name, 'LABEL'); }
      }
      const prog = ws.getBlocksByType('arduino_programme', false)[0];
      const put = (where: 'SETUP' | 'LOOP', json: any, last = false) => {
        const c = prog?.getInput(where)?.connection;
        const b = append(json);
        made++;
        if (!c) return;
        let end = c.targetBlock();
        if (last && end) { while (end.getNextBlock()) end = end.getNextBlock()!; end.nextConnection?.connect(b.previousConnection!); return; }
        c.connect(b.previousConnection!); // what was there goes after it
      };
      const start = ws.getBlocksByType('web_start', false)[0];
      if (start) start.setFieldValue(state.web.title, 'TITLE');
      const net = ['wifi_connect', 'wifi_create', 'wifi_portal'].some((x) => ws.getBlocksByType(x, false).length);
      if (!net) put('SETUP', { type: 'wifi_connect' }, true);
      if (!start) put('SETUP', { type: 'web_start', fields: { TITLE: state.web.title } }, true);
      for (const i of [...items].reverse()) {
        if (i.link === undefined || i.link === '*' || i.kind === 'text') continue;
        for (const b of blocksOf(i.name)) if (!b.isDisposed() && (isInput(i.kind) ? b.type.startsWith('web_on_') : b.type === 'web_value')) b.dispose(true);
        if (!i.link) continue;
        if (isInput(i.kind)) {
          const c = commands(i.kind, parts).find((x) => x.label === i.link);
          if (!c) continue;
          events.push(append({ type: i.kind === 'button' ? 'web_on_button' : 'web_on_change', fields: { LABEL: i.name }, inputs: { DO: { block: c.json(i.name) } } }));
          made++;
        } else {
          const v = vals.find((x) => x.label === i.link);
          if (v) put('LOOP', { type: 'web_value', fields: { LABEL: i.name }, inputs: { VALUE: { block: v.json } } });
        }
      }
      // the new events, one under the other, beside the program
      const others = ws.getTopBlocks(false).filter((b) => !events.includes(b as any)) as Blockly.BlockSvg[];
      const x = prog ? (prog as Blockly.BlockSvg).getBoundingRectangle().right + 60 : 40;
      let y = Math.max(20, ...others.map((b) => b.getBoundingRectangle()).filter((r) => r.right > x).map((r) => r.bottom + 30));
      for (const b of events.reverse()) { const r = b.getRelativeToSurfaceXY(); b.moveBy(x - r.x, y - r.y); y += b.getHeightWidth().height + 30; }
    } finally {
      Blockly.Events.setGroup(false);
    }
    close();
    host.done(made);
  }
  draw();
}
