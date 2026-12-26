/* The window of Blocs Studio: pages (blocks, C++, serial, boards, libraries, settings), messages and state bar. */
import { icon } from '../../webview/icons';
import { explainError } from '../../webview/errors';
import { EditorView, goTo, newState, restyle, setOthers, setSymbols, showMarks, tidy, type Mark } from './editor';
import { Curves, readLine } from './plot';
import type { Card } from '../src/cards';
import type { EditorState } from '@codemirror/state';

declare const studio: { call(name: string, ...a: any[]): Promise<any>; on(f: (kind: string, d: any) => void): void; pathOf(f: File): string };
const call = (name: string, ...a: unknown[]) => studio.call(name, ...a).catch((e: Error) => { toast('error', String(e.message).replace(/^Error invoking remote method '[^']*': (Error: )?/, '')); throw e; });
const $ = <T extends HTMLElement = HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
interface Port { address: string; name: string; fqbn?: string }
let S: { name: string; folder: string; blocks: boolean; recents: { dir: string; name: string; at: number }[]; files: string[]; version: string; settings: any; ports: Port[]; noCli: boolean } = {} as any;

/* ---------- pages ---------- */
type Page = 'blocs' | 'code' | 'serie' | 'cartes' | 'biblio' | 'reglages';
const PAGES: [Page, string, string][] = [['blocs', 'blocks', 'Blocs'], ['code', 'code', 'Code'], ['serie', 'pulse', 'Série'], ['cartes', 'chip', 'Cartes'], ['biblio', 'book', 'Biblio.'], ['reglages', 'gear', 'Réglages']];
let page: Page = 'blocs';
$('#rail').innerHTML = `<button id="r-menu" title="Projets : nouveau, ouvrir, récents">${icon('folder', 20)}<span>Projet</span></button>` + PAGES.map(([id, ic, label], i) => `<button data-page="${id}" title="${label} (Ctrl+${i + 1})">${icon(ic, 20)}<span>${label}</span></button>`).join('');
$('#pages').innerHTML = PAGES.map(([id]) => `<section id="p-${id}" hidden></section>`).join('');
async function go(to: Page) {
  if (page === 'code' && to !== 'code') await saveNow();
  page = to;
  for (const [id] of PAGES) $('#p-' + id).hidden = id !== to;
  document.querySelectorAll('#rail [data-page]').forEach((b) => b.setAttribute('aria-current', String((b as HTMLElement).dataset.page === to)));
  if (to === 'blocs' && !frames.has('blocsArduino')) void call('command', 'blocsArduino.open');
  if (to === 'code') sendTo('blocsArduino', { type: 'askCode' }), await openCode();
  if (to === 'biblio') void call('command', 'blocsArduino.libraries');
  if (to === 'cartes' && !cards) void loadCards(false);
  if (to === 'serie') drawPlot(), $('#s-send').focus();
  if (to === 'reglages') drawSettings();
}

/* ---------- the pages of the extension, each in its frame ---------- */
const frames = new Map<string, HTMLIFrameElement>();
const PLACE: Record<string, Page> = { blocsArduino: 'blocs', blocsArduinoLibs: 'biblio' };
const sendTo = (view: string, m: unknown) => frames.get(view)?.contentWindow?.postMessage(m, '*');
let viewNo = 0;
function showView(view: string) {
  frames.get(view)?.remove();
  const f = document.createElement('iframe');
  f.src = `blocs://app/view/${view}?${++viewNo}`;
  frames.set(view, f);
  $('#p-' + PLACE[view]).replaceChildren(f);
}
window.addEventListener('message', (e) => {
  if (!e.data?.blocs) return;
  for (const [view, f] of frames) if (e.source === f.contentWindow) return void call('toExtension', view, e.data.m);
});
/** Ctrl+1… and the theme also work from inside a frame: same origin. */
function adopt(f: HTMLIFrameElement) {
  f.contentWindow?.addEventListener('keydown', keys, true);
  dress(f);
  themeNow();
}
/** The pages of the extension made with the colours of the IDE get ours. */
function dress(f: HTMLIFrameElement) {
  const to = f.contentDocument?.documentElement.style, c = getComputedStyle(document.documentElement), v = (n: string) => c.getPropertyValue('--' + n);
  if (!to) return;
  const IDE: Record<string, string> = { 'editor-background': v('bg'), foreground: v('fg'), 'editor-foreground': v('fg'), descriptionForeground: v('muted'), 'input-background': v('field'), 'input-foreground': v('fg'), 'input-border': v('border'), 'button-background': v('primary'), 'button-foreground': '#fff', 'button-secondaryBackground': v('btn'), 'button-secondaryForeground': v('fg'), 'panel-border': v('border'), 'widget-border': v('border'), focusBorder: v('accent'), 'textLink-foreground': v('accent'), errorForeground: v('bad'), 'progressBar-background': v('primary'), 'list-hoverBackground': v('btn'), 'font-family': "'Segoe UI', system-ui, sans-serif" };
  for (const [k, x] of Object.entries(IDE)) to.setProperty('--vscode-' + k, x);
  to.colorScheme = c.colorScheme;
}

/* ---------- messages, choices, progress ---------- */
function toast(level: string, text: string, buttons: string[] = [], done?: (v?: string) => void) {
  const el = document.createElement('div');
  el.className = 'toast ' + level;
  el.innerHTML = `${icon(level === 'info' ? 'check' : 'warn', 18)}<p>${esc(text)}</p><button class="x" title="Fermer">${icon('close', 14)}</button>${buttons.length ? `<div>${buttons.map((b) => `<button class="main" data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div>` : ''}`;
  $('#toasts').append(el);
  let over = false;
  const end = (v?: string) => { if (!over) (over = true), el.remove(), done?.(v); };
  el.onclick = (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) end(b.dataset.b); };
  if (!buttons.length) setTimeout(end, level === 'info' ? 6000 : 12000);
}
function modal(html: string, done: (v?: string) => void) {
  const back = document.activeElement as HTMLElement | null, d = document.createElement('dialog');
  d.innerHTML = html;
  document.body.append(d);
  d.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]'); if (b) d.close(b.dataset.v); };
  d.onclose = () => (d.remove(), back?.focus(), done(d.returnValue || undefined));
  d.showModal();
  return d;
}
/** undefined: cancelled. */
function askName(title: string, value: string, hint: string): Promise<string | undefined> {
  return new Promise((ok) => {
    let said: string | undefined;
    const d = modal(`<form><h2>${esc(title)}</h2><input value="${esc(value)}" maxlength="60" spellcheck="false"><p class="hint">${esc(hint)}</p><footer><button type="button" data-v="">Annuler</button><button class="main" type="submit">D’accord</button></footer></form>`, () => ok(said));
    const i = $<HTMLInputElement>('input', d);
    i.select();
    $('form', d).onsubmit = (e) => (e.preventDefault(), (said = i.value.trim()), d.close());
  });
}
const confirm_ = (text: string, yes: string) => new Promise<boolean>((ok) => modal(`<h2>${esc(text)}</h2><footer><button data-v="">Annuler</button><button class="main" data-v="1">${esc(yes)}</button></footer>`, (v) => ok(v === '1')));
const works = new Map<string, string>();
function drawWorks() { $('#b-work').innerHTML = [...works.values()].map((t) => `<span class="spin"></span>${esc(t)}`).join(' · '); }

/* ---------- project menu ---------- */
$('#r-menu').onclick = () => {
  const old = $('#menu');
  if (old) return old.remove();
  const m = document.createElement('div');
  m.id = 'menu';
  m.innerHTML = `<b>${esc(S.name)}</b><button data-m="new">${icon('plus', 15)}Nouveau projet…<kbd>Ctrl+N</kbd></button><button data-m="open">${icon('folder', 15)}Ouvrir…<kbd>Ctrl+O</kbd></button><button data-m="copy">${icon('copy', 15)}Dupliquer…</button><button data-m="show">${icon('folder', 15)}Voir le dossier</button><hr>
    <small>Récents</small>${S.recents.filter((r) => r.dir !== S.folder).slice(0, 8).map((r, i) => `<button data-r="${i}" title="${esc(r.dir)}">${icon('clock', 15)}${esc(r.name)}</button>`).join('') || '<p>Aucun autre projet</p>'}`;
  document.body.append(m);
  const others = S.recents.filter((r) => r.dir !== S.folder);
  m.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    m.remove();
    if (b.dataset.r) void saveNow().then(() => call('openPath', others[Number(b.dataset.r)].dir));
    else void menu(b.dataset.m!);
  };
};
document.addEventListener('mousedown', (e) => !(e.target as HTMLElement).closest('#menu, #r-menu') && $('#menu')?.remove());
window.addEventListener('blur', () => $('#menu')?.remove());
async function menu(what: string) {
  await saveNow();
  if (what === 'open') return call('openProject');
  if (what === 'show') return call('showFolder');
  const name = await askName(what === 'copy' ? 'Nom de la copie' : 'Nom du projet', what === 'copy' ? S.name + '_copie' : '', what === 'copy' ? 'Tous les fichiers du projet sont copiés.' : 'Sans nom, le projet prend la date du jour.');
  if (name !== undefined) await call(what === 'copy' ? 'duplicate' : 'newProject', name);
}

/* ---------- C++ ---------- */
$('#p-code').innerHTML = `<div class="tools"><button id="c-verify" title="Compiler sans envoyer (Ctrl+R)">${icon('check', 16)}Vérifier</button><button id="c-send" class="main" title="Compiler et envoyer (Ctrl+U)">${icon('upload', 16)}Téléverser</button>
  <select id="c-board" title="Modèle de carte"></select><select id="c-port" title="Port de la carte"></select><span class="fill"></span>
  <button id="c-tidy" title="Remet les décalages au bon endroit (Ctrl+T)">${icon('tidy', 16)}Ranger</button><button id="c-blocks" title="Remplace ce programme par celui des blocs">${icon('blocks', 16)}Reprendre les blocs</button></div>
  <div class="tabs" role="tablist"></div><div id="c-ed"></div><div id="c-split"></div>
  <div id="c-out"><header><b id="c-sum">Sortie</b><span class="fill"></span><button id="c-copy" title="Copier">${icon('copy', 14)}</button><button id="c-fold" title="Réduire ou agrandir">–</button></header><div id="c-bar" hidden><i></i></div><div id="c-list"></div><pre id="c-text"></pre></div>`;
let ed: EditorView | undefined, cur = '';
const states = new Map<string, EditorState>(), saved = new Map<string, string>(), marks = new Map<string, Mark[]>();
const dark = () => document.documentElement.dataset.theme !== 'light';
let saveTimer = 0, checkTimer = 0, symTimer = 0;
const textOf = (f: string) => (f === cur && ed ? ed.state : states.get(f))?.doc.toString();
function changed() {
  clearTimeout(saveTimer), clearTimeout(checkTimer), clearTimeout(symTimer);
  saveTimer = window.setTimeout(() => void saveNow(), 800);
  symTimer = window.setTimeout(() => void loadSymbols(), 1500);
  // the errors are looked for while typing on the small boards; the others compile too slowly
  if (S.settings.liveCheck && /^arduino:avr/.test(board())) checkTimer = window.setTimeout(() => void verify(true), 1800);
}
async function saveNow() {
  clearTimeout(saveTimer);
  const f = cur, t = f && textOf(f);
  if (!f || t === undefined || t === '' && !saved.has(f) || saved.get(f) === t) return;
  await call('write', f, t);
  saved.set(f, t as string);
}
let incl = '';
async function loadSymbols() {
  const all = S.files.map((f) => textOf(f) ?? '').join('\n'), now = (all.match(/^\s*#include.*$/gm) ?? []).join('\n');
  if (now === incl) return;
  incl = now;
  setSymbols(now ? await call('symbols', now) : []);
}
setOthers(() => S.files.filter((f) => f !== cur).map((f) => textOf(f) ?? '').join('\n'));
async function openCode(file = cur && S.files.includes(cur) ? cur : S.files[0]) {
  if (!boardList) void loadBoards();
  await openFile(file);
}
async function openFile(f: string) {
  if (!f) return;
  await saveNow();
  if (cur && ed) states.set(cur, ed.state);
  const disk: string = await call('read', f), known = states.get(f);
  // changed on the disk since (by the blocks): the new text
  const st = known && saved.get(f) === disk.replace(/\r\n/g, '\n') ? known : newState(disk, { dark: dark(), size: S.settings.fontSize, changed });
  cur = f;
  saved.set(f, st.doc.toString());
  if (ed) ed.setState(st);
  else ed = new EditorView({ state: st, parent: $('#c-ed') });
  restyle(ed, dark(), S.settings.fontSize);
  showMarks(ed, marks.get(f) ?? []);
  drawTabs();
  void loadSymbols();
}
function drawTabs() {
  $('.tabs').innerHTML = S.files.map((f) => `<button role="tab" data-f="${esc(f)}" aria-selected="${f === cur}"${marks.get(f)?.some((m) => m.error) ? ' class="err"' : ''}>${esc(f)}${f === cur && f !== S.name + '.ino' ? `<i data-x title="Renommer ou supprimer">⋯</i>` : ''}</button>`).join('') + `<button id="c-new" title="Nouveau fichier">${icon('plus', 14)}</button>`;
  $('#c-blocks').hidden = !S.blocks;
}
$('.tabs').onclick = async (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.id === 'c-new') {
    const n = await askName('Nouveau fichier', 'fonctions.h', 'Par exemple : fonctions.h, moteur.cpp ou autre.ino');
    if (n) (S.files = await call('create', n)), await openFile(n);
  } else if ((e.target as HTMLElement).closest('[data-x]')) {
    const v = await new Promise<string | undefined>((ok) => modal(`<h2>${esc(cur)}</h2><footer><button data-v="">Annuler</button><button data-v="del">Mettre à la corbeille</button><button class="main" data-v="ren">Renommer…</button></footer>`, ok));
    await saveNow();
    if (v === 'del') { const f = cur; (cur = ''), (S.files = await call('remove', f)), states.delete(f), await openFile(S.files[0]); }
    if (v === 'ren') {
      const n = await askName('Nouveau nom', cur, 'Garde la fin du nom (.h, .cpp ou .ino).');
      if (n && n !== cur) { const f = cur; (S.files = await call('rename', f, n)), states.delete(f), (cur = ''), await openFile(n); }
    }
  } else await openFile(b.dataset.f!);
};
let boardList: { name: string; fqbn: string; of: string }[] | null = null;
const board = () => $<HTMLSelectElement>('#c-board').value;
async function loadBoards() {
  boardList = [];
  const list = (boardList = await call('boards')) as { name: string; fqbn: string; of: string }[];
  const want = (await call('remember', 'board:' + S.folder)) ?? (await call('remember', 'board')) ?? 'arduino:avr:uno';
  const groups = new Map<string, typeof list>();
  for (const b of list) groups.set(b.of, [...(groups.get(b.of) ?? []), b]);
  // the usual ones first: the ESP32 list has hundreds of names
  const FIRST = ['arduino:avr:uno', 'arduino:avr:nano', 'arduino:avr:mega', 'esp32:esp32:esp32', 'esp32:esp32:esp32s3', 'esp32:esp32:esp32c3', 'esp8266:esp8266:nodemcuv2'];
  const opt = (b: { name: string; fqbn: string }) => `<option value="${esc(b.fqbn)}">${esc(b.name)}</option>`;
  $('#c-board').innerHTML = `<optgroup label="Les plus courantes">${FIRST.map((f) => list.find((b) => b.fqbn === f)).filter(Boolean).map((b) => opt(b!)).join('')}</optgroup>` + [...groups].map(([g, l]) => `<optgroup label="${esc(g)}">${l.sort((a, b) => a.name.localeCompare(b.name)).map(opt).join('')}</optgroup>`).join('') || '<option value="">Aucune carte installée</option>';
  $<HTMLSelectElement>('#c-board').value = want;
  if (!board() && list.length) $<HTMLSelectElement>('#c-board').selectedIndex = 0;
  drawPorts();
}
$('#c-board').onchange = () => (void call('remember', 'board:' + S.folder, board()), void call('remember', 'board', board()), drawPorts());
const portText = (p: Port) => `${p.address}${p.name && p.name !== 'Serial Port' ? ' · ' + p.name.replace('Serial Port (USB)', 'USB') : ''}`;
let portWanted = '';
function drawPorts() {
  for (const q of ['#c-port', '#s-port']) {
    const s = $<HTMLSelectElement>(q);
    s.innerHTML = S.ports.map((p) => `<option value="${esc(p.address)}">${esc(portText(p))}</option>`).join('') || '<option value="">Aucune carte branchée</option>';
    const same = S.ports.find((p) => p.fqbn && p.fqbn === board());
    s.value = S.ports.some((p) => p.address === portWanted) ? portWanted : (same ?? S.ports[S.ports.length - 1])?.address ?? '';
  }
  $('#b-port').innerHTML = `${icon('usb', 14)} ${S.ports.length ? S.ports.map((p) => esc(portText(p))).join(' · ') : 'Aucune carte branchée'}`;
}
for (const q of ['#c-port']) $(q).onchange = (e) => ((portWanted = (e.target as HTMLSelectElement).value), drawPorts());
let busy = false;
interface Diag { severity: string; message: string; file: string; here: boolean; line: number; column: number }
function showResult(r: any, quiet: boolean) {
  const diags: Diag[] = r.diags ?? [], errs = diags.filter((d) => d.severity !== 'WARNING' && d.severity !== 'NOTE');
  marks.clear();
  for (const d of diags) if (d.here && d.severity !== 'NOTE') marks.set(d.file, [...(marks.get(d.file) ?? []), { line: d.line, column: d.column, error: d.severity !== 'WARNING', text: said(d) }]);
  if (ed) showMarks(ed, marks.get(cur) ?? []);
  drawTabs();
  $('#c-list').innerHTML = [...errs, ...diags.filter((d) => d.severity === 'WARNING' && d.here)].slice(0, 30).map((d) => `<button data-f="${esc(d.here ? d.file : '')}" data-l="${d.line}" data-c="${d.column}" class="${d.severity === 'WARNING' ? 'warn' : 'err'}">${icon('warn', 14)}<span>${esc(said(d))}</span><small>${esc(d.file)} ligne ${d.line}</small></button>`).join('') || (r.why ? `<p class="why">${esc(r.why)}</p>` : '');
  if (r.header) void offerLib(r.header);
  const size = (r.sizes ?? []).map((s: any) => `${s.name === 'text' ? 'programme' : 'mémoire vive'} ${s.max ? Math.round((100 * s.size) / s.max) + ' %' : s.size + ' o'}`).join(', ');
  const sum = r.ok ? (r.sent ? 'Programme envoyé' : 'Aucune erreur') + (size ? ` · ${size}` : '') : errs.length ? `${errs.length} erreur${errs.length > 1 ? 's' : ''}` : r.sent === false ? 'L’envoi a échoué' : 'La compilation a échoué';
  $('#c-sum').textContent = sum;
  $('#c-out').className = r.ok ? 'good' : 'bad';
  if (!quiet) $('#c-text').textContent = r.text.trim();
  if (!quiet && !r.ok) $('#p-code').classList.remove('folded');
}
/** A header is missing: its library, one click away. */
const libsOf = new Map<string, { name: string; by: string; text: string }[]>();
async function offerLib(header: string) {
  if (!libsOf.has(header)) libsOf.set(header, await call('libsFor', header));
  const libs = libsOf.get(header)!;
  if (!libs.length || $('#c-list [data-lib]')) return;
  $('#c-list').insertAdjacentHTML('afterbegin', libs.slice(0, 3).map((l, i) => `<button data-lib="${esc(l.name)}">${icon('book', 14)}<span><b>Installer « ${esc(l.name)} »</b>${i ? '' : ' (conseillée)'} <small>${esc(l.text)} · ${esc(l.by)}</small></span></button>`).join(''));
}
async function installLib(name: string) {
  works.set('lib', `Installation de « ${name} »…`), drawWorks();
  const r = await call('installLib', name).finally(() => (works.delete('lib'), drawWorks()));
  if (!r.ok) return toast('error', `Installation impossible : ${r.text}`);
  toast('info', `« ${name} » est installée.`);
  incl = '';
  void loadSymbols();
  await verify();
}
const said = (d: Diag) => { const x = explainError(`${d.file}:${d.line}:${d.column}: error: ${d.message}`); return x.text && !/^Le compilateur/.test(x.text) ? x.text : d.message; };
$('#c-list').onclick = async (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b?.dataset.lib) return void installLib(b.dataset.lib);
  if (!b?.dataset.f) return;
  if (b.dataset.f !== cur) await openFile(b.dataset.f);
  goTo(ed!, Number(b.dataset.l), Number(b.dataset.c));
};
async function verify(quiet = false, send = false) {
  if (busy) return;
  await saveNow();
  if (!board()) return quiet ? undefined : (toast('warn', 'Aucune carte installée : ouvre la page « Cartes ».'), go('cartes'));
  const port = $<HTMLSelectElement>('#c-port').value;
  if (send && !port) return toast('warn', 'Aucune carte trouvée : branche-la en USB. Si rien ne se passe, essaie un autre câble : certains ne font que charger.');
  if (!quiet) (busy = true), document.body.classList.add('busy');
  try {
    const r = send ? await call('send', board(), port) : await call('verify', board(), quiet);
    if (r) showResult(r, quiet);
  } finally {
    if (!quiet) (busy = false), document.body.classList.remove('busy');
  }
}
$('#c-verify').onclick = () => void verify();
$('#c-send').onclick = () => void verify(false, true);
$('#c-copy').onclick = () => void navigator.clipboard.writeText($('#c-text').textContent ?? '').then(() => toast('info', 'Copié'));
$('#c-fold').onclick = () => $('#p-code').classList.toggle('folded');
const tidyNow = () => { if (!ed) return; const t = ed.state.doc.toString(), n = tidy(t); if (n !== t) { const l = ed.state.doc.lineAt(ed.state.selection.main.head).number; ed.dispatch({ changes: { from: 0, to: t.length, insert: n } }); goTo(ed, l); } };
$('#c-tidy').onclick = tidyNow;
$('#c-blocks').onclick = async () => {
  if (!(await confirm_('Remplacer ce programme par celui des blocs ? Ce que tu as tapé ici sera perdu.', 'Remplacer'))) return;
  await call('write', S.name + '.ino', '');
  saved.delete(S.name + '.ino'), states.delete(S.name + '.ino'), (cur = '');
  if (!frames.has('blocsArduino')) return go('blocs');
  sendTo('blocsArduino', { type: 'askCode' });
};
{
  // the height of the output
  const s = $('#c-split');
  s.onpointerdown = (e) => {
    s.setPointerCapture(e.pointerId);
    s.onpointermove = (m) => $('#p-code').style.setProperty('--out', Math.max(90, Math.min(innerHeight * 0.7, innerHeight - 26 - m.clientY)) + 'px');
    s.onpointerup = () => (s.onpointermove = null);
  };
}

/* ---------- serial ---------- */
const BAUDS = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 74880, 115200, 230400, 250000, 460800, 500000, 921600, 1000000, 2000000];
const COLORS = ['#5b9dff', '#ff9f43', '#4cc38a', '#e879c6', '#f4d03f', '#9b8cff', '#ff6b6b', '#3fd0d4', '#b0bec5', '#a3d65c'], COLORS_L = ['#1f5fc4', '#b45f06', '#1c7c4c', '#b02a86', '#8a6d00', '#5b48c9', '#c62828', '#0b7a80', '#546e7a', '#557a12'];
$('#p-serie').innerHTML = `<div class="tools"><button id="s-go" class="main">${icon('play', 16)}Écouter</button><select id="s-port" title="Port"></select><select id="s-baud" title="Vitesse : la même que dans Serial.begin(…)">${BAUDS.map((b) => `<option value="${b}"${b === 9600 ? ' selected' : ''}>${b} bauds</option>`).join('')}</select>
  <span class="seg" id="s-view"><button data-w="texte">Texte</button><button data-w="deux" class="on">Les deux</button><button data-w="courbes">Courbes</button></span><span class="fill"></span>
  <label><input type="checkbox" id="s-time"> heure</label><label><input type="checkbox" id="s-follow" checked> suivre</label><button id="s-save" title="Enregistrer le texte">${icon('export', 16)}Enregistrer</button><button id="s-clear">${icon('eraser', 16)}Effacer</button></div>
  <div id="s-body" class="deux"><pre id="s-text" tabindex="0"></pre><div id="s-plot"><div id="s-names"></div><canvas></canvas><div id="s-range"><label>Largeur <input type="range" min="50" max="2000" step="50" value="300"></label><button id="s-csv">Enregistrer les mesures (.csv)</button><p class="hint" id="s-none">Les nombres envoyés par la carte se dessinent ici. Exemple : Serial.print("temp:"); Serial.println(t);</p></div></div></div>
  <form id="s-form"><input id="s-send" placeholder="Écrire à la carte, puis Entrée" spellcheck="false" autocomplete="off"><select id="s-end" title="Ce qui est ajouté à la fin"><option value="\\n">nouvelle ligne</option><option value="">rien</option><option value="\\r">retour chariot</option><option value="\\r\\n">les deux</option></select><button>Envoyer</button></form>`;
const curves = new Curves($<HTMLCanvasElement>('#s-plot canvas'));
let listening: '' | 'on' | 'pause' = '', half = '', plotWait = 0, lines: string[] = [], pendingText = '';
const sayLine = (l: string) => ($<HTMLInputElement>('#s-time').checked ? new Date().toLocaleTimeString('fr-FR', { hour12: false }) + '.' + String(Date.now() % 1000).padStart(3, '0') + '  ' : '') + l;
function serialText(t: string) {
  const all = (half + t).split(/\r?\n/);
  half = all.pop()!;
  for (const l of all) curves.feed(l), lines.push(sayLine(l));
  if (lines.length > 6000) lines = lines.slice(-5000);
  if (!plotWait) plotWait = window.setTimeout(() => {
    plotWait = 0;
    const pre = $('#s-text');
    pre.textContent = lines.slice(-2000).join('\n') + (lines.length ? '\n' : '') + half;
    if ($<HTMLInputElement>('#s-follow').checked) pre.scrollTop = pre.scrollHeight;
    drawPlot();
  }, 60);
}
let namesDrawn = '';
function drawPlot() {
  const d = dark(), C = d ? COLORS : COLORS_L, key = curves.names.join('|') + [...curves.hidden] + d;
  $('#s-none').hidden = !!curves.names.length;
  if (key !== namesDrawn) (namesDrawn = key), ($('#s-names').innerHTML = curves.names.map((n, i) => `<button data-n="${esc(n)}" class="${curves.hidden.has(n) ? 'off' : ''}" title="Montrer ou cacher"><i style="background:${C[i % C.length]}"></i>${esc(n)} <b></b></button>`).join(''));
  const last = curves.rows[curves.rows.length - 1] ?? [];
  document.querySelectorAll('#s-names b').forEach((b, i) => (b.textContent = last[i] === undefined ? '' : String(last[i]).replace('.', ',')));
  curves.draw(Number($<HTMLInputElement>('#s-range input').value), C, d ? '#a6a6a6' : '#555', d ? '#333' : '#ddd');
}
$('#s-names').onclick = (e) => { const n = (e.target as HTMLElement).closest('button')?.dataset.n; if (n) curves.hidden.has(n) ? curves.hidden.delete(n) : curves.hidden.add(n), drawPlot(); };
$('#s-range input').oninput = drawPlot;
new ResizeObserver(drawPlot).observe($('#s-plot'));
function drawSerial(state: typeof listening) {
  listening = state;
  $('#s-go').innerHTML = state ? `${icon('stop', 16)}Arrêter` : `${icon('play', 16)}Écouter`;
  $('#s-go').classList.toggle('main', !state);
  $('#rail [data-page=serie]').classList.toggle('live', state === 'on');
}
async function listen() {
  const p = $<HTMLSelectElement>('#s-port').value;
  if (!p) return toast('warn', 'Aucune carte trouvée : branche-la en USB.');
  await call('monitor', p, Number($<HTMLSelectElement>('#s-baud').value));
}
$('#s-go').onclick = () => (listening ? void call('monitorStop') : void listen());
$('#s-baud').onchange = () => void (listening && listen());
$('#s-port').onchange = (e) => ((portWanted = (e.target as HTMLSelectElement).value), drawPorts(), listening && void listen());
$('#s-view').onclick = (e) => { const w = (e.target as HTMLElement).dataset.w; if (!w) return; $('#s-body').className = w; $('#s-view').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.w === w)); drawPlot(); };
$('#s-clear').onclick = () => ((lines = []), (half = ''), curves.clear(), ($('#s-text').textContent = ''), drawPlot());
$('#s-save').onclick = () => void call('saveText', 'moniteur.txt', lines.join('\r\n'));
$('#s-csv').onclick = () => void call('saveText', 'mesures.csv', '\ufeff' + [curves.names.join(';'), ...curves.rows.map((r) => curves.names.map((_, i) => String(r[i] ?? '').replace('.', ',')).join(';'))].join('\r\n'));
const sent: string[] = [];
let sentAt = 0;
$('#s-form').onsubmit = (e) => {
  e.preventDefault();
  const i = $<HTMLInputElement>('#s-send');
  if (!listening) return toast('warn', 'Clique d’abord sur « Écouter ».');
  const end = $<HTMLSelectElement>('#s-end').value.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
  void call('monitorSend', i.value + end);
  if (i.value) sent.push(i.value), (sentAt = sent.length);
  i.value = '';
};
$('#s-send').onkeydown = (e) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (d && sent.length) (sentAt = Math.max(0, Math.min(sent.length, sentAt + d))), (($('#s-send') as HTMLInputElement).value = sent[sentAt] ?? ''), e.preventDefault(); };

/* ---------- boards ---------- */
$('#p-cartes').innerHTML = `<div class="page"><h1>Cartes</h1><p>Chaque famille de cartes s’installe une fois. Il faut Internet pendant l’installation, plus ensuite.</p><div class="row"><input id="k-find" placeholder="Chercher une carte : Uno, ESP32, Pico…" spellcheck="false"><button id="k-new">${icon('sync', 15)}Actualiser la liste</button></div><div id="k-list"></div></div>`;
let cards: Card[] | null = null;
const cardNow = new Map<string, { text: string; percent: number | null }>();
const STARS: Record<string, string> = { 'arduino:avr': 'Uno, Nano, Mega : à installer en premier', 'esp32:esp32': 'ESP32, ESP32-S3, ESP32-C3', 'esp8266:esp8266': 'ESP8266, NodeMCU, Wemos D1' };
async function loadCards(refresh: boolean) {
  $('#k-list').innerHTML = `<p class="wait"><span class="spin"></span>${refresh ? 'Téléchargement de la liste…' : 'Lecture de la liste…'}</p>`;
  let r = await call('cards', refresh);
  if (!refresh && !r.items.length) r = await call('cards', true);
  cards = r.items;
  if (r.error) toast('error', r.error);
  drawCards();
}
function drawCards() {
  const q = $<HTMLInputElement>('#k-find').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const list = (cards ?? []).filter((c) => !q || (c.name + c.id + c.by + c.boards.join(' ')).toLowerCase().includes(q)).sort((a, b) => Number(!!b.installed) - Number(!!a.installed) || Number(/DEPRECATED/i.test(a.name)) - Number(/DEPRECATED/i.test(b.name)) || Number(b.id in STARS) - Number(a.id in STARS));
  $('#k-list').innerHTML = list.slice(0, 60).map((c) => {
    const w = cardNow.get(c.id), newer = c.installed && c.installed !== c.latest, hit = q ? c.boards.filter((b) => b.toLowerCase().includes(q)) : [];
    const shown = [...hit, ...c.boards.filter((b) => !hit.includes(b))].slice(0, 6);
    return `<article class="${c.installed ? 'in' : ''}" data-id="${esc(c.id)}"><div><h2>${esc(c.name)} ${c.installed ? `<em>${icon('check', 13)} ${esc(c.installed)}</em>` : ''}</h2><p>${esc(STARS[c.id] ?? '')}${STARS[c.id] ? '<br>' : ''}<small>${esc(shown.join(', '))}${c.boards.length > shown.length ? ` et ${c.boards.length - shown.length} autres` : ''} · par ${esc(c.by)}</small></p></div>
      <div class="act">${w ? `<div class="prog"><span>${esc(w.text)}${w.percent === null ? '…' : ` ${Math.round(w.percent)} %`}</span><div class="bar"><i style="width:${w.percent ?? 100}%"${w.percent === null ? ' class="any"' : ''}></i></div></div>` : `<select title="Version">${c.versions.map((v) => `<option${v === (newer ? c.latest : c.installed || c.latest) ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select><button data-k="install" class="${!c.installed || newer ? 'main' : ''}"${cardNow.size ? ' disabled' : ''}>${!c.installed ? 'Installer' : newer ? 'Mettre à jour' : 'Changer'}</button>${c.installed ? `<button data-k="uninstall"${cardNow.size ? ' disabled' : ''}>Supprimer</button>` : ''}`}</div></article>`;
  }).join('') || '<p>Aucune carte trouvée. Pour une carte moins courante, ajoute son adresse dans les Réglages.</p>';
}
$('#k-find').oninput = drawCards;
$('#k-new').onclick = () => void loadCards(true);
async function runCard(op: 'install' | 'uninstall', id: string, version?: string): Promise<boolean> {
  cardNow.set(id, { text: op === 'install' ? 'Préparation' : 'Suppression', percent: null });
  drawCards();
  try {
    const r = await call('card', op, id, version);
    if (!r.ok) toast('error', `${op === 'install' ? 'Installation' : 'Suppression'} impossible : ${r.text}`);
    return r.ok;
  } finally {
    cardNow.delete(id);
    boardList = null;
    void loadBoards();
    cards = (await call('cards', false)).items;
    drawCards();
  }
}
$('#k-list').onclick = async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'), a = b?.closest<HTMLElement>('article');
  if (!b || !a) return;
  const op = b.dataset.k as 'install' | 'uninstall', name = cards!.find((c) => c.id === a.dataset.id)!.name;
  if (op === 'uninstall' && !(await confirm_(`Supprimer « ${name} » de l’ordinateur ? L’Arduino IDE ne l’aura plus non plus.`, 'Supprimer'))) return;
  if (await runCard(op, a.dataset.id!, op === 'install' ? $<HTMLSelectElement>('select', a).value : undefined)) toast('info', op === 'install' ? `« ${name} » est installée.` : `« ${name} » est supprimée.`);
};
/** The very first start: nothing can be compiled without a board. */
async function welcome() {
  if (S.noCli || (await call('installed')).includes('arduino:avr') || (await call('remember', 'welcomed'))) return;
  const d = modal(`<h2>Bienvenue dans Blocs Studio</h2><p>Coche tes cartes : l’appli les télécharge une seule fois. Il faut Internet.</p>
    <label class="big"><input type="checkbox" value="arduino:avr" checked><span><b>Arduino</b> Uno, Nano, Mega. Nécessaire aussi pour la simulation.</span></label>
    <label class="big"><input type="checkbox" value="esp32:esp32"><span><b>ESP32</b> ESP32, S3, C3. Plusieurs centaines de Mo, l’installation est longue.</span></label>
    <label class="big"><input type="checkbox" value="esp8266:esp8266"><span><b>ESP8266</b> NodeMCU, Wemos D1</span></label>
    <footer><button data-v="non">Plus tard</button><button class="main" data-v="oui">Installer</button></footer>`, async (v) => {
    void call('remember', 'welcomed', true);
    if (v !== 'oui') return;
    await go('cartes');
    if (!cards) await loadCards(true);
    for (const id of want) if (!(await runCard('install', id))) return;
    toast('info', 'Tout est prêt : tu peux simuler et téléverser.');
  });
  let want: string[] = [];
  d.addEventListener('click', () => (want = [...d.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value)), true);
}

/* ---------- settings ---------- */
function drawSettings() {
  const s = S.settings, box = (k: string, t: string) => `<label class="big"><input type="checkbox" data-s="${k}"${s[k] ? ' checked' : ''}><span>${t}</span></label>`;
  $('#p-reglages').innerHTML = `<div class="page"><h1>Réglages</h1>
    <h2>Éditeur C++</h2>${box('liveCheck', '<b>Chercher les erreurs pendant que je tape</b> Pour les cartes Uno, Nano et Mega. Les autres compilent trop lentement : utilise « Vérifier ».')}
    <label class="line">Taille du texte <input type="number" data-s="fontSize" min="10" max="28" value="${s.fontSize}"></label>
    <h2>Projets</h2><label class="line">Dossier des projets <input data-s="projects" value="${esc(s.projects)}" placeholder="Documents/Blocs Studio" readonly><button id="g-dir">Changer…</button></label>
    ${box('newSketchAtStart', '<b>Ouvrir ce que je choisis dans l’accueil comme nouveau projet</b> Sinon, dans le dernier projet ouvert.')}
    <h2>Cartes</h2><label class="col">Adresses des autres cartes, une par ligne<textarea data-s="urls" rows="4" spellcheck="false">${esc(s.urls.join('\n'))}</textarea></label>
    <h2>Appli</h2>${box('autoUpdate', '<b>Chercher une nouvelle version au démarrage</b>')}
    <p>Version ${esc(S.version)} <button id="g-up">Chercher une mise à jour</button> <button id="g-lic">Projet sur GitHub</button></p>
    <p class="hint">La compilation et l’envoi utilisent arduino-cli, un programme libre d’Arduino (licence GPL 3), livré à côté de l’appli. Ses cartes et ses bibliothèques sont partagées avec l’Arduino IDE.</p></div>`;
  $('#g-up').onclick = () => void call('update');
  $('#g-lic').onclick = () => void call('link', 'https://github.com/Pierro0871/Arduino-IDE-');
  $('#g-dir').onclick = async () => { const d = await call('pickFolder'); if (d) set('projects', d), drawSettings(); };
}
function set(k: string, v: unknown) { S.settings[k] = v; void call('set', k, v); if (k === 'fontSize' && ed) restyle(ed, dark(), v as number); if (k === 'urls') cards = null; }
$('#p-reglages').onchange = (e) => {
  const i = e.target as HTMLInputElement, k = i.dataset.s;
  if (k) set(k, i.type === 'checkbox' ? i.checked : k === 'fontSize' ? Math.max(10, Math.min(28, Number(i.value) || 14)) : k === 'urls' ? i.value.split(/\s+/).filter(Boolean) : i.value);
};

/* ---------- theme: the one chosen in the blocks ---------- */
function themeNow() {
  const th = localStorage.getItem('blocs-theme') ?? 'adobe', b = frames.get('blocsArduino')?.contentDocument?.body;
  // the frame has its class « dark » or not once its page is made
  const light = b?.querySelector('#toolbar') ? !b.classList.contains('dark') : /clair|light/.test(th);
  let p: { glass?: boolean; contrast?: boolean } = {};
  try {
    p = JSON.parse(localStorage.getItem('blocs-prefs') ?? '{}');
  } catch {
    /* unreadable: the usual look */
  }
  const root = document.documentElement, glass = p.glass !== false && !p.contrast;
  if (root.classList.contains('glass') !== glass) root.classList.toggle('glass', glass), frames.forEach(dress);
  if (dark() !== light) return;
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  frames.forEach(dress);
  if (ed) restyle(ed, !light, S.settings.fontSize);
  drawPlot();
}
window.addEventListener('storage', () => setTimeout(themeNow, 50));

/* ---------- state bar, keys, files dropped ---------- */
$('#bar').innerHTML = `<span id="b-name"></span><span id="b-work"></span><span class="fill"></span><span id="b-port"></span>`;
function keys(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(), n = /^Digit([1-6])$/.exec(e.code)?.[1], stop = () => (e.preventDefault(), e.stopPropagation());
  if (n) return stop(), void go(PAGES[Number(n) - 1][0]);
  if (e.shiftKey) return;
  if (k === 'n') stop(), void menu('new');
  else if (k === 'o') stop(), void menu('open');
  else if (page !== 'code') return;
  else if (k === 'r') stop(), void verify();
  else if (k === 'u') stop(), void verify(false, true);
  else if (k === 't') stop(), tidyNow();
  else if (k === 's') stop(), void saveNow().then(() => toast('info', 'Enregistré'));
}
document.addEventListener('keydown', keys);
$('#rail').addEventListener('click', (e) => { const p = (e.target as HTMLElement).closest<HTMLElement>('[data-page]')?.dataset.page as Page; if (p) void go(p); });
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) void call('openPath', studio.pathOf(f)); });

/* ---------- what the app tells ---------- */
studio.on((kind, d) => {
  if (kind === 'project') {
    Object.assign(S, d);
    document.title = `${S.name} — Blocs Studio`;
    $('#b-name').textContent = S.name;
    for (const f of frames.values()) f.remove();
    frames.clear(), states.clear(), saved.clear(), marks.clear(), (cur = ''), (incl = ''), clearTimeout(saveTimer), clearTimeout(checkTimer);
    $('#c-list').innerHTML = $('#c-text').textContent = '';
    $('#c-sum').textContent = 'Sortie';
    $('#c-out').className = '';
    if (boardList) void loadBoards();
    // a program written by hand opens on its code
    if (page === 'code') setTimeout(() => page === 'code' && void openCode(), 0);
    else if (page === 'blocs') setTimeout(() => page === 'blocs' && !frames.size && void go('code'), 1500);
  } else if (kind === 'view') {
    showView(d.view);
    const f = frames.get(d.view)!;
    f.addEventListener('load', () => adopt(f));
    if (page !== PLACE[d.view]) void go(PLACE[d.view]);
  } else if (kind === 'viewClosed') frames.get(d.view)?.remove(), frames.delete(d.view);
  else if (kind === 'toView') sendTo(d.view, d.msg);
  else if (kind === 'reveal') PLACE[d.view] !== page && void go(PLACE[d.view]);
  else if (kind === 'go') void go(d.page);
  else if (kind === 'showCode') void go('code');
  else if (kind === 'fileChanged') { if (cur === d.file) saved.delete(d.file), states.delete(d.file), (cur = ''); if (page === 'code') void openFile(d.file); }
  else if (kind === 'toast') toast(d.level, d.text);
  else if (kind === 'ask') {
    const answer = (v: unknown) => void call('answer', d.id, v);
    if (d.kind === 'pick') modal(`<h2>${esc(d.title ?? 'Choisis')}</h2><div class="pick">${d.items.map((i: any, k: number) => `<button data-v="${k}"><b>${esc(i.label)}</b><small>${esc(i.description)}</small></button>`).join('')}</div><footer><button data-v="">Annuler</button></footer>`, (v) => answer(v ? Number(v) : undefined));
    else if (d.modal) modal(`<h2>${esc(d.text)}</h2><footer><button data-v="">Annuler</button>${d.buttons.map((b: string) => `<button class="main" data-v="${esc(b)}">${esc(b)}</button>`).join('')}</footer>`, answer);
    else toast(d.level, d.text, d.buttons, answer);
  } else if (kind === 'progress') d.done ? works.delete(d.id) : works.set(d.id, d.title), drawWorks();
  else if (kind === 'output') {
    const p = $('#c-text');
    if (d.clear) p.textContent = '';
    if (d.text) (p.textContent += d.text), (p.scrollTop = p.scrollHeight);
  } else if (kind === 'work') {
    const b = $('#c-bar');
    b.hidden = !!d.done;
    if (d.done) return;
    $('#c-sum').textContent = `${d.step === 'build' ? 'Compilation' : 'Envoi sur la carte'}${d.percent === null ? (d.files ? ` · ${d.files} fichiers` : '…') : ` ${d.percent} %`}${d.left ? ` · ≈ ${Math.max(1, Math.round(d.left / 1000))} s` : ''}`;
    $('i', b).style.width = (d.percent ?? 100) + '%';
    $('i', b).className = d.percent === null ? 'any' : '';
  } else if (kind === 'ports') {
    S.ports = d.ports;
    drawPorts();
    if (d.added) {
      portWanted = d.added.address;
      drawPorts();
      toast('info', `Carte branchée : ${portText(d.added)}`);
    }
  } else if (kind === 'serial') {
    if (d.text !== undefined) return serialText(d.text);
    drawSerial(d.state === 'off' ? '' : d.state);
    if (d.error) toast('error', d.error);
  } else if (kind === 'card') {
    if (d.done) return;
    const old = cardNow.get(d.id);
    cardNow.set(d.id, { text: d.text, percent: d.percent });
    if (old?.text !== d.text || Math.round(old?.percent ?? -1) !== Math.round(d.percent ?? -1)) drawCards();
  }
});
void go('blocs');
void call('start').then((r) => {
  Object.assign(S, r);
  drawPorts();
  document.title = `${S.name} — Blocs Studio`;
  $('#b-name').textContent = S.name;
  if (S.noCli) toast('warn', 'arduino-cli n’est pas à côté de l’appli : la simulation et l’envoi utilisent celui de l’Arduino IDE s’il est installé.');
  void loadBoards();
  void welcome();
});
