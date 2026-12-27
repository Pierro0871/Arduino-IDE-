/* The window of Arduino IDE ++: pages (blocks, C++, serial, boards, libraries, settings), messages and state bar. */
import { follow as speakIn, lang, LOC, say, speak } from './tr';
import { cheer, follow, asked, chosen, LEVELS, lively, move, setLevel } from '../../webview/lively';
import { pushed, setupMotion } from '../../webview/motion';
import { redrawBits, setupBits, showBits } from './bits';
import { HEADERS, setWiring } from './smart';
import { hideLive, showLive, type Value } from './live';
import { trace, type Traced } from './trace';
import { counted, drawSide, onTips, setupSide, showSide, sideCursor } from './side';
import { check } from './check';
import { doOption, optionsAt, type Changer } from './say';
import { showPast } from './past';
import { compare } from './compare';
import { drawScreen, KEPT } from './drawer';
import { fromBlocksNow } from './drawn';
import { space } from './space';
import { tidyFiles } from './tidyfiles';
import { dress as looksOf, FONTS, LOOKS, styleOf, tint, type Style } from './looks';
import { ease, everywhere } from './smooth';
import { outcomes, timeText, trial, type Trial } from './try';
import { cpp } from '@codemirror/lang-cpp';
import { lineNumbers } from '@codemirror/view';
import { SendCard, type Retry } from '../../webview/sendcard';
import { filesAt } from './boardfiles';
import { icon } from '../../webview/icons';
import { explainError } from '../../webview/errors';
import { breaksOf, changesOf, EditorView, goTo, isTwin, mirror, nextChange, setSince, newState, quickMarks, restyle, setHooks, setOthers, setSymbols, showMarks, stopAt, symbols, tidyView, type Mark } from './editor';
import { API, MEANS, MEMBERS, TYPES, WORDS } from './api';
import { badName, findAll, globalsOf, look, put, target, usesOf, functionsOf, type Files, type Hit } from './lang';
import { fixOf, traps, TRAP, type Fix } from './fixes';
import { baseOf } from '../src/options';
import { act, debugKey, debugging, setupDebug, start as startDebug, told } from './debug';
import { moved, diff, oneText } from './diff';
import { examples, forNow, meetIde, setShell, tool, TOOLS, unpack, zip, probeFor, fwSays, type Ways } from './tools';
import { Alerts, NONE as NO_RULES, type Rules } from './alerts';
import { whyLine } from './crashwhy';
import { dates, Keeper } from './keeper';
import { Tuning } from './tuning';
import { Curves, decimals, fromCsv, num, readLine, secs, toCsv, type Kept } from './plot';
import { CRASH, CRASH_END } from '../src/crash';
import type { Card } from '../src/cards';
import { EditorState } from '@codemirror/state';
import type { ViewUpdate } from '@codemirror/view';

import { outButton, outOf, outs, takeOut, where } from './outs';
import { enter, initKeyNav, slides } from '../../webview/keynav';
import { initNames } from '../../webview/names';
import { movable } from './livetune';
import { $, S, askName, call, confirm_, esc, modal, studio, toast, type Port } from './base';

/* ---------- pages ---------- */
type Page = 'blocs' | 'code' | 'serie' | 'cartes' | 'biblio' | 'reglages';
const PAGES: [Page, string, string][] = [['blocs', 'blocks', 'Blocs'], ['code', 'code', 'Code'], ['serie', 'pulse', 'Série'], ['cartes', 'chip', 'Cartes'], ['biblio', 'book', 'Biblio.'], ['reglages', 'gear', 'Réglages']];
let page: Page = 'blocs';
const pageNow = () => page;
$('#rail').innerHTML = `<button id="r-menu" title="Projets : nouveau, ouvrir, récents">${icon('folder', 20)}<span>Projet</span></button>` + PAGES.map(([id, ic, label], i) => `<button data-page="${id}" title="${label} (Ctrl+${i + 1})">${icon(ic, 20)}<span>${label}</span></button>`).join('') + `<button id="r-tools" title="Options de la carte, exemples, secours…">${icon('tools', 20)}<span>Outils</span></button>`;
$('#pages').innerHTML = PAGES.map(([id]) => `<section id="p-${id}" hidden></section>`).join('');
let begun = 0; // when the project was opened: the blocks that arrive late do not take the place of a page chosen meanwhile
const late = (view: string) => view === 'blocsArduino' && Date.now() - begun < 8000;
let beside = false; // the assembly is played beside the program
/** Seen now: in the window, or in its own one. */
const seen = (p: Page) => page === p || outs.has(p);
async function go(to: Page) {
  if (outs.has(to)) {
    if (to === 'code') sendTo('blocsArduino', { type: 'askCode' }), await openCode();
    return outs.get(to)!.w.focus();
  }
  if (page === 'code' && to !== 'code') await saveNow();
  // the new page comes from where it is in the bar
  const at = (p: Page) => PAGES.findIndex(([id]) => id === p);
  $('#pages').style.setProperty('--way', String(Math.sign(at(to) - at(page))));
  page = to;
  const both = beside && to === 'code';
  $('#pages').classList.toggle('beside', both);
  for (const [id] of PAGES) if (!outs.has(id)) $('#p-' + id).hidden = id !== to && !(both && id === 'blocs');
  if (beside && to === 'blocs' && !outs.has('code')) closeSim();
  document.querySelectorAll('#rail [data-page]').forEach((b) => b.setAttribute('aria-current', String((b as HTMLElement).dataset.page === to)));
  if (to === 'blocs' && !frames.has('blocsArduino')) void call('command', 'blocsArduino.open');
  if (to === 'code') sendTo('blocsArduino', { type: 'askCode' }), await openCode();
  if (to === 'biblio') void call('command', 'blocsArduino.libraries');
  if (to === 'cartes' && !cards) void loadCards(false);
  if (to === 'serie') drawPlot(), $('#s-send').focus();
  if (to === 'reglages') drawSettings();
}

/** « Dans sa propre fenêtre »: the program or the serial monitor beside the rest, on another screen. */
async function detach(p: Page) {
  if (outs.has(p)) return outs.get(p)!.w.focus();
  if (page !== p) await go(p);
  if (p === 'code' && beside) closeSim();
  const views = () => { for (const v of [ed, ed2]) v?.setRoot(v.dom.ownerDocument); };
  const o = takeOut(p, `${p === 'code' ? 'Code' : say('Moniteur série')} — ${S.name}`, $('#p-' + p), (d) => {
    speakIn(d);
    lively(d), pushed(d.querySelector<HTMLElement>('.toasts')!);
    d.addEventListener('keydown', keys), d.addEventListener('mousedown', noMenu), d.addEventListener('focusin', otherHalf);
    d.addEventListener('dragover', (e) => e.preventDefault()), d.addEventListener('drop', dropped);
    d.defaultView!.addEventListener('blur', () => { if (p === 'code') void saveNow(); });
    d.defaultView!.addEventListener('resize', () => drawPlot());
  }, () => {
    if (p === 'code' && beside) closeSim();
    $('#p-' + p).hidden = page !== p;
    $(`#rail [data-page=${p}]`).classList.remove('away');
    views(), drawPlot();
  });
  if (!o) return toast('error', 'La fenêtre n’a pas pu s’ouvrir.');
  $(`#rail [data-page=${p}]`).classList.add('away');
  page = 'blocs';
  views(), await go('blocs'), drawPlot();
}
document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-take]'); if (b) void detach(b.dataset.take as Page); });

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
  if (e.data?.shell === 'zone') return enter($('#rail')); // past the last area of a page: the bar on the left
  if (e.data?.shell === 'size' && e.source === frames.get('blocsArduino')?.contentWindow) return void resize(Number(e.data.k));
  if (/^(board|tool|out|ota|pins|boardPic|circuit)$/.test(e.data?.shell) && e.source === frames.get('blocsArduino')?.contentWindow) return void fromBlocks(e.data);
  if (e.data?.shell === 'debug' && e.source === frames.get('blocsArduino')?.contentWindow) return void blockDebug(e.data);
  if (e.data?.shell === 'sim' && e.source === frames.get('blocsArduino')?.contentWindow) return void simSaid(e.data);
  if (!e.data?.blocs) return;
  for (const [view, f] of frames) if (e.source === f.contentWindow) return void call('toExtension', view, e.data.m);
});
/** Ctrl+1… and the theme also work from inside a frame: same origin. */
function adopt(f: HTMLIFrameElement) {
  f.contentWindow?.addEventListener('keydown', keys, true);
  // a library or a complete project dropped on the blocks: for the app
  f.contentWindow?.addEventListener('dragover', (e) => e.dataTransfer?.types.includes('Files') && e.preventDefault(), true);
  f.contentWindow?.addEventListener('drop', (e) => { const x = e.dataTransfer?.files[0]; if (x && /\.(zip|blocs|ino)$/i.test(x.name)) e.preventDefault(), e.stopPropagation(), void call('openPath', studio.pathOf(x)); }, true);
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

/* ---------- progress ---------- */
const works = new Map<string, string>();
function drawWorks() { $('#b-work').innerHTML = [...works.values()].map((t) => `<span class="spin"></span>${esc(t)}`).join(' · '); }

/* ---------- project menu ---------- */
$('#r-menu').onclick = () => {
  const old = $('#menu');
  if (old) return old.remove();
  const m = document.createElement('div');
  m.id = 'menu';
  m.innerHTML = `<b>${esc(S.name)}</b><button data-m="new">${icon('plus', 15)}Nouveau projet…<kbd>Ctrl+N</kbd></button><button data-m="open">${icon('folder', 15)}Ouvrir…<kbd>Ctrl+O</kbd></button><button data-m="copy">${icon('copy', 15)}Dupliquer…</button><button data-m="show">${icon('folder', 15)}Voir le dossier</button><button data-m="examples">${icon('book', 15)}Exemples…<kbd>Ctrl+E</kbd></button><button data-m="ide">${icon('folder', 15)}Mes projets de l’Arduino IDE…</button><hr>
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
$('#r-tools').onclick = () => {
  const old = $('#menu');
  if (old) return old.remove();
  const m = document.createElement('div');
  m.id = 'menu', m.className = 'low';
  m.classList.add('needs'), m.setAttribute('role', 'menu'), m.setAttribute('aria-label', 'Outils');
  const files = filesNow(), all = TOOLS.flatMap((g) => g[1]), now = forNow(Object.values(files).join('\n'), Object.keys(files).length, board(), S.ports.filter((p) => p.fqbn).length, () => { try { return movable(files, S.name + '.ino').length; } catch { return 0; } });
  const line = ([id, ic, t, k]: (typeof all)[0], why = '') => `<button role="menuitem" data-t="${id}">${icon(ic, 15)}<span>${esc(t)}${why ? `<small>${esc(why)}</small>` : ''}</span>${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  m.innerHTML = (now.length ? `<section class="now" role="group" aria-label="Pour ce projet"><b>Pour ce projet</b><div>${now.map(([id, why]) => line(all.find((x) => x[0] === id)!, why)).join('')}</div></section>` : '')
    + `<div class="cols">${TOOLS.map(([name, l]) => `<section role="group" aria-label="${esc(name)}"><b>${esc(name)}</b>${l.map((x) => line(x)).join('')}</section>`).join('')}</div>`;
  document.body.append(m);
  m.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]'); if (b) m.remove(), void saveNow().then(async () => { if (!boardList?.length) await loadBoards(); tool(b.dataset.t!); }); };
};
const noMenu = (e: Event) => { if (!(e.target as HTMLElement).closest('#menu, #r-menu, #r-tools')) $('#menu')?.remove(); };
document.addEventListener('mousedown', noMenu);
window.addEventListener('blur', () => $('#menu')?.remove());
async function menu(what: string) {
  await saveNow();
  if (what === 'open') return call('openProject');
  if (what === 'show') return call('showFolder');
  if (what === 'examples' || what === 'ide') return tool(what);
  const name = await askName(what === 'copy' ? 'Nom de la copie' : 'Nom du projet', what === 'copy' ? S.name + '_copie' : '', what === 'copy' ? 'Tous les fichiers du projet sont copiés.' : 'Sans nom, le projet prend la date du jour.');
  if (name !== undefined) await call(what === 'copy' ? 'duplicate' : 'newProject', name);
}

/* ---------- C++ ---------- */
$('#p-code').innerHTML = `<div class="tools"><button id="c-verify" title="Compiler sans envoyer (Ctrl+R)">${icon('check', 16)}Vérifier</button><button id="c-send" class="main" title="Compiler et envoyer (Ctrl+U)">${icon('upload', 16)}Téléverser</button><button id="c-sim" title="Joue ce programme sur ton montage, à côté">${icon('play', 16)}Simuler</button>
  <select id="c-board" title="Modèle de carte"></select><button id="c-opt" title="Options de la carte" aria-label="Options de la carte">${icon('gear', 16)}</button><select id="c-port" title="Port de la carte"></select><button id="c-debug" title="Arrête le programme sur une ligne et montre les variables (F5)">${icon('pulse', 16)}Déboguer</button><span class="fill"></span>
  ${outButton('code')}<button id="c-find" title="Chercher dans tous les fichiers (Ctrl+Maj+F)" aria-label="Chercher dans tous les fichiers">${icon('search', 16)}</button><button id="c-draw" title="Dessiner un écran à la souris : le C++ s’écrit dans le programme">${icon('screen', 16)}Écran</button><button id="c-ren" title="Renommer partout une variable ou une fonction (F2)" aria-label="Renommer partout">${icon('pencil', 16)}</button><button id="c-tidy" title="Remet les décalages et les espaces au bon endroit (Ctrl+T)">${icon('tidy', 16)}Ranger</button><button id="c-toblocks" title="Ce programme devient des blocs ; ce qui n’a pas de bloc reste en C++">${icon('fork', 16)}Vers les blocs</button><button id="c-blocks" title="Remplace ce programme par celui des blocs">${icon('blocks', 16)}Reprendre les blocs</button></div>
  <div id="c-head"><div class="tabs" role="tablist"></div><button id="c-since" hidden></button><button id="c-prev" disabled title="Endroit précédent (Alt+←)" aria-label="Endroit précédent">${icon('undo', 15)}</button><button id="c-next" disabled title="Endroit suivant (Alt+→)" aria-label="Endroit suivant">${icon('redo', 15)}</button><button id="c-plan" title="Tout ce que contient le programme, d’un coup d’œil (Ctrl+Maj+P)">${icon('layers', 15)}Plan</button><button id="c-fn" title="Aller à une fonction (Ctrl+Maj+O)" aria-label="Aller à une fonction">${icon('fn', 15)}</button><button id="c-why" title="Raconte en français les lignes choisies, ou la fonction où est le curseur (Ctrl+Maj+E)">${icon('bulb', 15)}Expliquer</button><button id="c-tips" title="Ce qui peut être mieux dans ce programme, avec la correction">${icon('check', 15)}Conseils<i hidden></i></button><button id="c-past" title="Toutes les versions de ce fichier (Ctrl+Maj+H)" aria-label="Historique du fichier">${icon('clock', 15)}</button><button id="c-bitb" title="Des bouts de programme prêts à remplir">${icon('box', 15)}Morceaux</button><button id="c-zen" title="Mode concentration : le code seul, en plein écran (F11)" aria-label="Mode concentration">${icon('focus', 15)}</button><button id="c-two" title="Deux fichiers côte à côte">${icon('split', 15)}Deux fichiers</button></div><div id="c-row"><div id="c-ed"></div><div id="c-ed2" hidden></div><aside id="c-bits" hidden></aside><aside id="c-side" hidden></aside><aside id="c-dbg" hidden></aside></div><section id="c-try" hidden aria-label="Essayer"></section><div id="c-split"></div>
  <div id="c-out"><header><b id="c-sum">Sortie</b><button id="c-size" hidden title="Ce qui remplit la mémoire de la carte">${icon('chart', 14)}Où part la place…</button><span class="fill"></span><button id="c-copy" title="Copier">${icon('copy', 14)}</button><button id="c-fold" title="Réduire ou agrandir">–</button></header><div id="c-bar" hidden><i></i></div><div id="c-work" hidden></div><div id="c-list"></div><pre id="c-text"></pre><form id="c-say"><input placeholder="Écrire au programme simulé, puis Entrée" spellcheck="false" autocomplete="off"></form></div>`;
let ed: EditorView | undefined, cur = ''; // the half where the person types
let ed2: EditorView | undefined, cur2 = ''; // the other half
const states = new Map<string, EditorState>(), saved = new Map<string, string>(), marks = new Map<string, Mark[]>();
const dark = () => document.documentElement.dataset.theme !== 'light';
/** Every program file, as it is now in the editor or on the disk. */
const disk = new Map<string, string>(), CPP = /\.(ino|h|hpp|c|cpp)$/i;
const filesNow = (all = false): Files => Object.fromEntries(S.files.filter((f) => all || CPP.test(f)).map((f) => [f, textOf(f) ?? disk.get(f) ?? '']));
async function readAll() { await Promise.all(S.files.filter((f) => textOf(f) === undefined).map(async (f) => disk.set(f, (await call('read', f)).replace(/\r\n/g, '\n')))); }
/** Changes a file, open or not; in the editor, Ctrl+Z takes it back. */
async function change(f: string, places: { from: number; to: number; insert: string }[]) {
  if (f === cur && ed) return ed.dispatch({ changes: places });
  if (f === cur2 && ed2) return ed2.dispatch({ changes: places });
  const st = states.get(f), text = st ? st.update({ changes: places }).state : undefined;
  if (text) states.set(f, text);
  const now = text ? text.doc.toString() : [...places].sort((a, b) => b.from - a.from).reduce((t, p) => put(t, [p], p.insert), disk.get(f) ?? '');
  await call('write', f, now);
  saved.set(f, now), disk.set(f, now);
}
const jumpTo = async (f: string, pos: number) => { if (!seen('code')) await go('code'); else if (outs.has('code')) outs.get('code')!.w.focus(); keepPlace(); await reach(f, pos); };
/** In the half that already shows this file, if there is one. */
const reach = async (f: string, pos: number) => { if (f !== cur && f === cur2) swap(); if (f !== cur) await openFile(f); if (ed) goTo(ed, ed.state.doc.lineAt(Math.min(pos, ed.state.doc.length)).number, pos - ed.state.doc.lineAt(Math.min(pos, ed.state.doc.length)).from + 1); };
let saveTimer = 0, checkTimer = 0, symTimer = 0;
const stateOf = (f: string) => (f === cur && ed ? ed.state : f === cur2 && ed2 ? ed2.state : states.get(f));
const textOf = (f: string) => stateOf(f)?.doc.toString();
function changed(u: ViewUpdate) {
  if (isTwin(u)) return;
  if (ed && ed2 && cur === cur2) mirror(u.view === ed ? ed2 : ed, u.changes);
  if (beside && u.transactions.some((t) => t.isUserEvent('tune')) && !tuning) tuning = simOn === 'on' && simOf?.text === oneText({ ...filesNow(), [u.view === ed ? cur : cur2]: u.startState.doc.toString() }, S.name + '.ino').text;
  drawSince(), beside && drawSim(), beside && drawLive(), drawSide();
  clearTimeout(saveTimer), clearTimeout(checkTimer), clearTimeout(symTimer);
  saveTimer = window.setTimeout(() => void saveNow(), 800);
  symTimer = window.setTimeout(() => void loadSymbols().then(() => seen('code') && counted()), 1500);
  clearTimeout(quickTimer), (quickTimer = window.setTimeout(() => (quick(), (quickTimer = window.setTimeout(() => quick(true), 1300))), 450));
  // the errors are looked for while typing on the small boards; the others compile too slowly
  if (/^arduino:avr/.test(board()) ? S.settings.liveCheck : S.settings.prepare && board()) checkTimer = window.setTimeout(() => !debugging() && void verify(true), /^arduino:avr/.test(board()) ? 1800 : 4000);
}
async function saveNow() {
  clearTimeout(saveTimer);
  await Promise.all([...new Set([cur, cur2])].map(saveFile));
}
async function saveFile(f: string) {
  const t = f && textOf(f);
  if (!f || t === undefined || t === '' && !saved.has(f) || saved.get(f) === t) return;
  await call('write', f, t);
  saved.set(f, t as string);
}
let zen = false, quickTimer = 0;
const allowed = new Set<string>(); // the compiler accepts these lines: nothing to say of them
const namesOf = (files: Files) => new Set([...Object.values(files).flatMap((t) => look(t).decls.map((d) => d.name)), ...API.map((a) => a[0]), ...WORDS, ...TYPES, 'boolean', ...Object.keys(MEMBERS), ...symbols().map((x) => x.name)]);
const quickErrors = (files: Files, f: string) => check(files[f], new Set([...namesOf(files), ...Object.keys(HEADERS)]), symbols().length > 0 || !/^\s*#\s*include\s*[<"](?!Arduino)/m.test(Object.values(files).join('\n')));
const rowOf = (t: string, line: number) => t.split('\n')[line - 1]?.trim() ?? '';
/** What is surely wrong, without compiling: on every board, half a second after the last key. The line being written is left alone a little longer. */
function quick(all = false) {
  if (!S.settings.quickCheck || busy || (beside && simOn === 'build')) return;
  const files = filesNow();
  for (const [v, f] of [[ed, cur], [ed2, cur2]] as const) {
    if (!v || !CPP.test(f) || files[f] === undefined) continue;
    const text = files[f], at = v.state.doc.lineAt(v.state.selection.main.head).number;
    let l: Mark[] = [];
    try { l = quickErrors(files, f).filter((e) => !allowed.has(e.message + rowOf(text, e.line))).slice(0, 12).map((e) => {
      const fix = fixOf(e, text, namesOf(files)), line = placeOf(e, fix, text);
      return { line, column: line === e.line ? e.column : 1e6, error: !TRAP[e.message], text: TRAP[e.message] ?? short(e.message, fix) ?? said({ ...e, severity: 'ERROR', file: f, here: true }), ...(fix ? { fix: { label: fix.label, run: () => { if (v.state.doc.toString() === text) v.dispatch({ changes: { from: fix.from, to: fix.to, insert: fix.insert }, userEvent: 'fix' }); } } } : {}) };
    }).filter((m) => all || m.line !== at || !v.hasFocus); } catch { /* a text that the check does not understand */ }
    quickMarks(v, l);
  }
}
/** At the end of a line there is little room: what is wrong, and what is meant. */
const short = (m: string, fix: Fix | null) => { const w = /^'(\w+)' was not declared/.exec(m)?.[1]; return fix && /^expected ';'/.test(m) ? 'Il manque un point-virgule « ; » au bout de cette ligne.' : fix && w && /^\w+$/.test(fix.insert) ? `« ${w} » n’existe pas : c’est sans doute « ${fix.insert} ».` : undefined; };
/** A missing semicolon is told on its own line, not on the next one. */
const placeOf = (e: { line: number; message: string }, fix: Fix | null, text: string) => (fix && !fix.insert.includes('}') && /^expected '[;)]/.test(e.message) ? text.slice(0, fix.from).split('\n').length : e.line);
let incl = '';
async function loadSymbols() {
  const all = S.files.map((f) => textOf(f) ?? '').join('\n'), now = (all.match(/^\s*#include.*$/gm) ?? []).join('\n');
  if (now === incl) return;
  incl = now;
  setSymbols(now ? await call('symbols', now) : []);
}
setOthers(() => Object.entries(filesNow()).filter(([f]) => f !== cur).map(([, t]) => t).join('\n'));
async function openCode(file = cur && S.files.includes(cur) ? cur : S.files[0]) {
  if (!boardList) void loadBoards();
  await openFile(file);
  void readAll();
}
async function openFile(f: string) {
  if (!f) return;
  await saveNow();
  if (cur && ed) states.set(cur, ed.state);
  const text: string = await call('read', f), known = states.get(f);
  // changed on the disk since (by the blocks): the new text
  const st = f !== cur2 && known && saved.get(f) === text.replace(/\r\n/g, '\n') ? known : newState(text, { dark: dark(), style: styleOf(S.settings, dark()), changed, base: baseOfFile(f) });
  cur = f;
  saved.set(f, st.doc.toString());
  if (ed) ed.setState(st);
  else ed = new EditorView({ state: st, parent: $('#c-ed'), root: $('#c-ed').ownerDocument });
  restyle(ed, dark(), styleOf(S.settings, dark()));
  showMarks(ed, marks.get(f) ?? []);
  if (stopLine && stopLine.file === f) stopAt(ed, stopLine.line);
  setSince(ed, baseOfFile(f)), drawSince();
  drawTabs(), drawSide(), beside && drawLive();
  void loadSymbols();
}
/* two files side by side: the half that has the cursor is the one of the tabs */
async function split() {
  if (ed2) {
    await saveNow();
    states.set(cur2, ed2.state), ed2.destroy(), (ed2 = undefined), (cur2 = '');
  } else if (ed) {
    const f = S.files.find((x) => x !== cur && CPP.test(x)) ?? cur, text = textOf(f) ?? (await call('read', f)).replace(/\r\n/g, '\n');
    cur2 = f;
    if (!saved.has(f)) saved.set(f, text);
    ed2 = new EditorView({ state: (f !== cur && states.get(f)) || newState(text, { dark: dark(), style: styleOf(S.settings, dark()), changed, base: baseOfFile(f) }), parent: $('#c-ed2'), root: $('#c-ed2').ownerDocument });
    restyle(ed2, dark(), styleOf(S.settings, dark())), showMarks(ed2, marks.get(f) ?? []), setSince(ed2, baseOfFile(f));
  }
  halves();
}
function swap() { void saveNow(); [ed, ed2, cur, cur2] = [ed2, ed, cur2, cur]; halves(); }
function halves() {
  $('#c-ed2').hidden = !(ed2 && ed);
  $('#c-two').classList.toggle('on', !!ed2);
  for (const id of ['c-ed', 'c-ed2']) { const h = $('#' + id), mine = !!ed && h.contains(ed.dom); h.classList.toggle('here', !!ed2 && mine), (h.dataset.file = ed2 ? (mine ? cur : cur2) : ''); }
  drawTabs(), drawSince();
}
const otherHalf = (e: Event) => { if (ed2?.dom.contains(e.target as Node)) swap(); };
document.addEventListener('focusin', otherHalf);
/* where the person was before a jump */
const trail: { file: string; pos: number }[] = [];
let trailAt = 0;
const here = () => ({ file: cur, pos: ed?.state.selection.main.head ?? 0 });
function keepPlace() { const h = here(), o = trail[trailAt - 1]; if (h.file && !(o && o.file === h.file && Math.abs(o.pos - h.pos) < 40)) trail.splice(trailAt), trail.push(h), (trailAt = trail.length); drawTrail(); }
async function walk(d: number) {
  if (d < 0 && trailAt === trail.length) { const h = here(), o = trail[trailAt - 1]; if (o && (o.file !== h.file || o.pos !== h.pos)) trail.push(h); }
  const to = trail[trailAt + d];
  if (!to) return;
  trailAt += d, drawTrail();
  if (S.files.includes(to.file)) await reach(to.file, to.pos);
}
function drawTrail() { $<HTMLButtonElement>('#c-prev').disabled = !trail[trailAt - 1]; $<HTMLButtonElement>('#c-next').disabled = !trail[trailAt + 1]; }
/** The functions of the program, all files together: one click to go there. */
async function functions() {
  const old = $('#menu');
  if (old) return old.remove();
  await readAll();
  const m = document.createElement('div'), list = Object.entries(filesNow()).flatMap(([file, t]) => functionsOf(t).map((x) => ({ file, ...x })));
  m.id = 'menu', m.className = 'fns';
  const r = $('#c-fn').getBoundingClientRect();
  m.style.cssText = `left:${Math.min(r.left, (where().defaultView ?? window).innerWidth - 340)}px;top:${r.bottom + 6}px;bottom:auto`;
  let last = '';
  m.innerHTML = (list.length > 8 ? '<input placeholder="Chercher une fonction" spellcheck="false">' : '') + (list.map((x, i) => `${x.file !== last && S.files.length > 1 ? `<small>${esc((last = x.file))}</small>` : ''}<button data-i="${i}" title="ligne ${x.line}"><span>${esc(x.name)}</span><kbd>${x.line}</kbd></button>`).join('') || '<p>Pas encore de fonction</p>');
  where().body.append(m);
  const q = m.querySelector('input'), pick = (i: number) => { m.remove(); void jumpTo(list[i].file, list[i].pos); };
  if (q) q.focus(), (q.oninput = () => m.querySelectorAll<HTMLElement>('[data-i]').forEach((b) => (b.hidden = !list[Number(b.dataset.i)].name.toLowerCase().includes(q.value.trim().toLowerCase())))), (q.onkeydown = (e) => { if (e.key === 'Enter') { const b = m.querySelector<HTMLElement>('[data-i]:not([hidden])'); if (b) pick(Number(b.dataset.i)); } if (e.key === 'Escape') m.remove(); });
  m.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) pick(Number(b.dataset.i)); };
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
    if (v === 'del') { const f = cur; if (cur2 === f) await split(); (cur = ''), (S.files = await call('remove', f)), states.delete(f), await openFile(S.files[0]); }
    if (v === 'ren') {
      const n = await askName('Nouveau nom', cur, 'Garde la fin du nom (.h, .cpp ou .ino).');
      if (n && n !== cur) { const f = cur; if (cur2 === f) await split(); (S.files = await call('rename', f, n)), states.delete(f), (cur = ''), await openFile(n); }
    }
  } else if (b.dataset.f !== cur) keepPlace(), await openFile(b.dataset.f!), halves();
};
let boardList: { name: string; fqbn: string; of: string }[] | null = null;
const board = () => $<HTMLSelectElement>('#c-board').value;
let fq = ''; // the board with its options
async function loadBoards() {
  boardList = [];
  const list = (boardList = await call('boards')) as { name: string; fqbn: string; of: string }[];
  const want = (await call('remember', 'board:' + S.folder)) ?? (await call('remember', 'board')) ?? 'arduino:avr:uno';
  S.ota = (await call('remember', 'ota:' + S.folder)) ?? undefined;
  const groups = new Map<string, typeof list>();
  for (const b of list) groups.set(b.of, [...(groups.get(b.of) ?? []), b]);
  // the usual ones first: the ESP32 list has hundreds of names
  const FIRST = ['arduino:avr:uno', 'arduino:avr:nano', 'arduino:avr:mega', 'esp32:esp32:esp32', 'esp32:esp32:esp32s3', 'esp32:esp32:esp32c3', 'esp8266:esp8266:nodemcuv2'];
  const opt = (b: { name: string; fqbn: string }) => `<option value="${esc(b.fqbn)}">${esc(b.name)}</option>`;
  $('#c-board').innerHTML = `<optgroup label="Les plus courantes">${FIRST.map((f) => list.find((b) => b.fqbn === f)).filter(Boolean).map((b) => opt(b!)).join('')}</optgroup>` + [...groups].map(([g, l]) => `<optgroup label="${esc(g)}">${l.sort((a, b) => a.name.localeCompare(b.name)).map(opt).join('')}</optgroup>`).join('') || '<option value="">Aucune carte installée</option>';
  $<HTMLSelectElement>('#c-board').value = baseOf(want);
  if (!board() && list.length) $<HTMLSelectElement>('#c-board').selectedIndex = 0;
  if (board()) fq = await call('fqbn', board());
  if (blocksBoard && S.blocks) await takeBoard(blocksBoard, false);
  drawPorts();
}
function setFull(f: string) {
  fq = f;
  void call('remember', 'board:' + S.folder, fq), void call('remember', 'board', baseOf(fq));
  drawPorts();
}
$('#c-board').onchange = async () => (setFull(await call('fqbn', board())), sendTo('blocsArduino', { type: 'shellBoard', fqbn: board() }));

/* ---------- the same board and the same tools in the blocks and in the program ---------- */
/** Boards that the blocks take for the same one. */
const kin = (f: string) => { const [a, , c = ''] = f.split(':'); return a === 'arduino' ? c.replace(/^mega.*/, 'mega') : a === 'esp32' ? /s3|c3|c6|h2|s2/i.exec(c)?.[0].toLowerCase() ?? 'esp32' : a; };
let blocksBoard = '', askedOf = '';
let gotCircuit: ((c: unknown) => void) | undefined;
async function fromBlocks(m: any) {
  if (m.shell === 'out') return void detach(m.page);
  if (m.shell === 'pins') return setWiring(m), redrawBits(), drawSide();
  if (m.shell === 'circuit') return void (gotCircuit?.(m.circuit), (gotCircuit = undefined));
  if (m.shell === 'boardPic') return void (gotPic?.(m.pic), (gotPic = undefined));
  if (m.shell === 'ota') return void ((S.ota = { address: String(m.address), password: String(m.password) }), call('remember', 'ota:' + S.folder, S.ota), drawPorts());
  if (m.shell === 'tool') {
    if (!boardList?.length) await loadBoards();
    await takeBoard(blocksBoard, true);
    sendTo('blocsArduino', { type: 'askCode' }); // some of them send the program: the one of the blocks, as it is now
    await new Promise((ok) => setTimeout(ok, 500));
    return void tool(m.id);
  }
  if (m.ask) {
    const key = S.folder + m.ask + m.fqbn;
    if (askedOf === key) return;
    askedOf = key;
    return toast('info', `Ton montage utilise encore ${m.ask}. Ses fils peuvent suivre la nouvelle carte.`, ['Changer aussi le montage'], (v) => v && sendTo('blocsArduino', { type: 'shellBoard', fqbn: board(), force: true }));
  }
  blocksBoard = m.fqbn;
  if (boardList && (m.chosen || S.blocks)) await takeBoard(m.fqbn, m.chosen);
}
async function takeBoard(fqbn: string, chosen: boolean) {
  const base = baseOf(fqbn);
  if (!base || (board() && kin(base) === kin(board())) || !boardList?.some((b) => b.fqbn === base)) return void (chosen && base && boardList && !boardList.some((b) => b.fqbn === base) && void toast('info', 'Cette carte n’est pas encore installée : ouvre la page « Cartes ».'));
  $<HTMLSelectElement>('#c-board').value = base;
  setFull(await call('fqbn', base));
}
const portText = (p: Port) => `${p.address}${p.name && p.name !== 'Serial Port' ? ' · ' + p.name.replace('Serial Port (USB)', 'USB') : ''}`;
let portWanted = '', picked = '', special = ''; // `picked`: chosen by hand; // « wifi » or « many » instead of a port
const has = (a: string) => S.ports.some((p) => p.address === a), model = (f: string) => f.split(':').slice(0, 3).join(':');
/** The one chosen by hand, else the one of this board, else the last plugged in when it may be this board. */
const portNow = () => {
  if (has(picked)) return picked;
  const mine = S.ports.filter((p) => p.fqbn && model(p.fqbn) === model(board())), free = S.ports.filter((p) => !p.fqbn);
  if (mine.length) return (mine.find((p) => p.address === portWanted) ?? mine[0]).address;
  return (S.ports.find((p) => p.address === portWanted && (!p.fqbn || !free.length)) ?? free[free.length - 1] ?? S.ports[S.ports.length - 1])?.address ?? '';
};
/** Just before sending: nothing is left to chance when several boards are plugged in. */
async function portToSend(): Promise<string> {
  if (has(picked) || S.ports.length < 2) return portNow();
  const r: { port?: string; ask: Port[] } = await call('whichPort', board());
  if (r.port) return (portWanted = r.port), drawPorts(), r.port;
  const l = r.ask.length ? r.ask : S.ports;
  return new Promise((ok) => modal(`<h2>Sur quelle carte ?</h2><p class="hint">Plusieurs cartes peuvent convenir. Ton choix sera retenu après l’envoi.</p><div class="pick">${l.map((p) => `<button data-v="${esc(p.address)}"><b>${esc(p.address)}</b><small>${esc(p.name.replace('Serial Port (USB)', 'carte USB'))}</small></button>`).join('')}</div><footer><button data-v="">Annuler</button></footer>`, (v) => (v && (portWanted = v), drawPorts(), ok(v || ''))));
}
function drawPorts() {
  const real = S.ports.map((p) => `<option value="${esc(p.address)}">${esc(portText(p))}</option>`).join(''), wifi = !!S.ota?.address && board().startsWith('esp32:');
  if (special === 'wifi' && !wifi) special = '';
  // the only way to the board is the air
  if (wifi && !S.ports.length) special = 'wifi';
  $('#c-port').innerHTML = (real || (wifi ? '' : '<option value="">Aucune carte branchée</option>')) + (wifi ? `<option value="wifi">Wi-Fi · ${esc(S.ota!.address)}</option>` : '') + (S.ports.length > 1 ? '<option value="many">Plusieurs cartes…</option>' : '');
  $<HTMLSelectElement>('#c-port').value = special || portNow();
  $('#s-port').innerHTML = real || '<option value="">Aucune carte branchée</option>';
  $<HTMLSelectElement>('#s-port').value = portNow();
  $('#b-port').innerHTML = `${icon('usb', 14)} ${S.ports.length ? S.ports.map((p) => esc(portText(p))).join(' · ') : 'Aucune carte branchée'}`;
  $('#s-more').hidden = S.ports.length < 2;
  $('#c-debug').hidden = !/^esp32:/.test(board()) && !ways()?.ok;
}
/** A board comes or goes: a small cable is plugged in, or out, at the bottom of the window. */
function plug(on: boolean) {
  const bar = $('#b-port');
  $('#b-plug')?.remove();
  bar.insertAdjacentHTML('beforebegin', `<svg id="b-plug" class="${on ? 'in' : 'off'}" viewBox="0 0 74 20" width="74" height="20" aria-hidden="true"><g class="wire"><path d="M-8 10C8 10 8 4 18 5S26 10 34 10"/><rect x="34" y="5" width="11" height="10" rx="2"/><path d="M45 8h5M45 12h5"/></g><path class="sock" d="M53 4h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H53z"/><circle class="led" cx="62" cy="10" r="2"/></svg>`);
  setTimeout(() => $('#b-plug')?.remove(), 1700);
  if (on) for (const q of ['#b-port', '#c-port']) move($(q), [{ boxShadow: '0 0 0 0 rgba(70, 200, 140, 0)' }, { boxShadow: '0 0 0 4px rgba(70, 200, 140, .55)', offset: 0.35 }, { boxShadow: '0 0 0 9px rgba(70, 200, 140, 0)' }], 1000, { delay: 420, easing: 'ease-out' });
}
$('#c-port').onchange = (e) => {
  const v = (e.target as HTMLSelectElement).value;
  special = v === 'wifi' ? v : '';
  if (v === 'many') tool('many');
  else if (v !== 'wifi') picked = portWanted = v;
  drawPorts();
};
let busy = false;
interface Diag { severity: string; message: string; file: string; here: boolean; line: number; column: number }
let fixes: { file: string; fix: Fix; line: number; say: string; bad: boolean }[] = [], based: Files = {}, missing = '', round = 0;
/** Repairs, then looks again. The program changed since: only looks again. */
async function repair(list: typeof fixes) { await applyFixes(list), await verify(); }
async function applyFixes(list: typeof fixes) {
  const now = filesNow();
  if (list.every((x) => now[x.file] === based[x.file])) for (const f of new Set(list.map((x) => x.file))) {
    let end = Infinity;
    // two repairs at the same place: the first one only
    const ok = list.filter((x) => x.file === f).map((x) => x.fix).sort((a, b) => b.from - a.from || b.to - a.to).filter((x) => x.to < end && ((end = x.from), true));
    await change(f, ok.map(({ from, to, insert }) => ({ from, to, insert })));
  }
}
/** « Réparer plusieurs erreurs »: every repair that is known, with its line before and after, to tick. Then the program is compiled again; what appears next is offered too. */
async function mendAll() {
  round = 0;
  for (;;) {
    round++;
    const l = fixes, header = missing, libs = header ? (libsOf.has(header) ? libsOf.get(header)! : (libsOf.set(header, await call('libsFor', header)), libsOf.get(header)!)).slice(0, 1) : [];
    if (!l.length && !libs.length) break;
    const row = (x: (typeof fixes)[number], i: number) => {
      const t = based[x.file], a = t.lastIndexOf('\n', x.fix.from - 1) + 1, e = t.indexOf('\n', x.fix.to), was = t.slice(a, e < 0 ? undefined : e), now = t.slice(a, x.fix.from) + x.fix.insert + t.slice(x.fix.to, e < 0 ? undefined : e);
      return `<label class="mend"><input type="checkbox" data-i="${i}" ${x.bad || round === 1 ? 'checked' : ''}><span><b>${esc(x.fix.label)}</b><small>${esc(x.file)}, ligne ${x.line} · ${esc(x.say)}</small><code class="was">${esc(was.trim() || ' ')}</code><code class="now">${esc(now.trim().split('\n').slice(0, 3).join('\n') || '(ligne enlevée)')}</code></span></label>`;
    };
    const ok = await new Promise<{ fix: number[]; lib: boolean } | undefined>((done) => {
      let out: { fix: number[]; lib: boolean } | undefined;
      const d = modal(`<h2>Réparer plusieurs erreurs</h2><p class="hint">${round > 1 ? 'La vérification a trouvé la suite. ' : ''}Coche ce qui est juste. Le programme est vérifié de nouveau après.</p><div class="mends">${libs.map((x) => `<label class="mend"><input type="checkbox" data-lib checked><span><b>Installer « ${esc(x.name)} »</b><small>${esc(header)} · ${esc(x.text)}</small></span></label>`).join('')}${l.map(row).join('')}</div><footer><button data-v="">Annuler</button><button class="main" data-ok></button></footer>`, () => done(out));
      d.classList.add('wide');
      const ticks = () => [...d.querySelectorAll<HTMLInputElement>('.mend input')].filter((x) => x.checked), b = $<HTMLButtonElement>('[data-ok]', d), draw = () => ((b.textContent = `Réparer et vérifier (${ticks().length})`), (b.disabled = !ticks().length));
      $('.mends', d).onchange = draw, draw();
      b.onclick = () => ((out = { fix: ticks().filter((x) => x.dataset.i).map((x) => Number(x.dataset.i)), lib: ticks().some((x) => x.dataset.lib !== undefined) }), d.close());
    });
    if (!ok) return;
    const before = JSON.stringify(l.map((x) => x.fix)) + header;
    if (ok.fix.length) await applyFixes(ok.fix.map((i) => l[i]));
    if (ok.lib) { works.set('lib', `Installation de « ${libs[0].name} »…`), drawWorks(); const r = await call('installLib', libs[0].name).finally(() => (works.delete('lib'), drawWorks())); if (!r.ok) return toast('error', `Installation impossible : ${r.text}`); (incl = ''), void loadSymbols(); }
    await verify();
    if (before === JSON.stringify(fixes.map((x) => x.fix)) + missing || round > 8) break; // nothing changes any more
  }
  const left = $('#c-list').querySelectorAll('.err').length;
  if (round > 1 || left) toast(left ? 'warn' : 'info', left ? `Il reste ${left} erreur${left > 1 ? 's' : ''} sans réparation toute faite : clique dessus pour voir la ligne.` : 'Tout est réparé : le programme se compile. Ctrl+Z annule une réparation.');
}
function showResult(r: any, quiet: boolean, files: Files) {
  const diags: Diag[] = r.diags ?? [], errs = diags.filter((d) => d.severity !== 'WARNING' && d.severity !== 'NOTE');
  // what compiles but surely is a mistake
  const odd: Diag[] = Object.entries(files).flatMap(([file, t]) => traps(t).map((e) => ({ ...e, severity: 'WARNING', file, here: true })));
  const names = namesOf(files);
  if (r.ok && !diags.some((d) => d.severity !== 'WARNING' && d.severity !== 'NOTE')) for (const f of Object.keys(files)) if (CPP.test(f)) for (const e of quickErrors(files, f)) if (!TRAP[e.message]) allowed.add(e.message + rowOf(files[f], e.line));
  marks.clear(), (fixes = []), (based = files);
  const rows = [...errs, ...odd, ...diags.filter((d) => d.severity === 'WARNING' && d.here)].slice(0, 30).map((d) => {
    const fix = d.here && files[d.file] !== undefined ? fixOf(d, files[d.file], names) : null, n = fix && !fixes.some((x) => x.file === d.file && x.fix.from === fix.from && x.fix.label === fix.label) ? fixes.push({ file: d.file, fix, line: d.line, say: said(d), bad: d.severity !== 'WARNING' }) - 1 : -1, one = n < 0 ? undefined : fixes[n];
    if (d.here) marks.set(d.file, [...(marks.get(d.file) ?? []), { line: placeOf(d, fix, files[d.file] ?? ''), column: placeOf(d, fix, files[d.file] ?? '') === d.line ? d.column : 1e6, error: d.severity !== 'WARNING', text: short(d.message, fix) ?? said(d), ...(one ? { fix: { label: one.fix.label, run: () => void repair([one]) } } : {}) }]);
    return `<div><button data-f="${esc(d.here ? d.file : '')}" data-l="${d.line}" data-c="${d.column}" class="${d.severity === 'WARNING' ? 'warn' : 'err'}">${icon('warn', 14)}<span>${esc(said(d))}</span><small>${esc(d.file)} ligne ${d.line}</small></button>${one ? `<button class="fix" data-fix="${n}">${icon('check', 13)}${esc(one.fix.label)}</button>` : ''}</div>`;
  });
  if (ed) showMarks(ed, marks.get(cur) ?? []);
  if (ed2) showMarks(ed2, marks.get(cur2) ?? []);
  drawTabs();
  const boards = (r.boards ?? []).map((b: any) => `<p class="why">${icon(b.ok ? 'check' : 'warn', 14)} <b>${esc(b.port)}</b> ${b.ok ? 'programme envoyé' : esc(b.why || 'l’envoi a échoué')}</p>`).join('');
  $('#c-list').innerHTML = boards + (fixes.length > 1 ? `<div><button class="fix all" data-fix="all">${icon('check', 13)}Réparer plusieurs erreurs (${fixes.length})…</button></div>` : '') + (rows.join('') || (r.why && !boards ? `<p class="why">${esc(r.why)}</p>` : ''));
  missing = r.header ?? '';
  if (r.header) void offerLib(r.header);
  const size = (r.sizes ?? []).map((s: any) => `${s.name === 'text' ? 'programme' : 'mémoire vive'} ${s.max ? Math.round((100 * s.size) / s.max) + ' %' : s.size + ' o'}`).join(', ');
  const sum = r.ok ? (r.sent ? 'Programme envoyé' : 'Aucune erreur') + (size ? ` · ${size}` : '') : errs.length ? `${errs.length} erreur${errs.length > 1 ? 's' : ''}` : r.sent === false ? 'L’envoi a échoué' : 'La compilation a échoué';
  $('#c-sum').textContent = sum, ($('#c-size').hidden = !r.ok || !size);
  if (r.boards) shut(); // the list says it for each board
  else if (card?.state === 'bad' && r.why) card.finish(false, 'L’envoi a échoué', r.why, retry);
  $('#c-out').className = r.ok ? 'good' : 'bad';
  if (!quiet) $('#c-text').textContent = (r.text ?? '').trim();
  if (!quiet && (!r.ok || rows.length)) $('#p-code').classList.remove('folded');
  $('#p-code').classList.toggle('quiet', r.ok || quiet);
  if (!quiet) {
    cheer($(r.sent === undefined ? '#c-verify' : '#c-send'), !!r.ok, icon('check', 16));
    const bad = !r.ok && errs.find((d) => d.here && d.file === cur), n = bad ? placeOf(bad, fixes.find((x) => x.file === bad.file)?.fix ?? null, files[cur] ?? '') : 0;
    if (ed && n) setTimeout(() => flash(ed!, n), 60);
  }
  if (zen && r.ok && !quiet) setTimeout(() => toast('info', $('#c-sum').textContent || 'Aucune erreur'), 60);
}
/** The line at fault lights up once. */
function flash(v: EditorView, n: number) {
  if (n < 1 || n > v.state.doc.lines) return;
  let el = v.domAtPos(v.state.doc.line(n).from).node as Node | null;
  while (el && !(el instanceof v.dom.ownerDocument.defaultView!.HTMLElement && el.classList.contains('cm-line'))) el = el.parentNode;
  move(el as HTMLElement | null, [{ backgroundColor: 'transparent' }, { backgroundColor: 'rgba(255, 95, 80, .42)', offset: 0.25 }, { backgroundColor: 'transparent' }], 900, { easing: 'ease-in-out' });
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
const said = (d: Diag) => { if (TRAP[d.message]) return TRAP[d.message]; const x = explainError(`${d.file}:${d.line}:${d.column}: error: ${d.message}`); return x.text && !/^Le compilateur/.test(x.text) ? x.text : d.message; };
$('#c-list').onclick = async (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b?.dataset.lib) return void installLib(b.dataset.lib);
  if (b?.dataset.fix) return void (b.dataset.fix === 'all' ? mendAll() : repair([fixes[Number(b.dataset.fix)]]));
  if (!b?.dataset.f) return;
  keepPlace();
  if (b.dataset.f !== cur && b.dataset.f === cur2) swap();
  if (b.dataset.f !== cur) await openFile(b.dataset.f);
  goTo(ed!, Number(b.dataset.l), Number(b.dataset.c));
};
/** A compilation or a sending asked by the person: one at a time, with its result in the page. */
/** The card of the work in progress: in the output of the code, or floating when another page is shown. */
let card: SendCard | undefined, sentTo = '', idle = 0, holdBoot = false, retry: Retry | undefined;
const shut = () => { clearTimeout(idle), card?.el.remove(), (card = undefined), ($('#c-bar').hidden = $('#c-work').hidden = true), document.getElementById('work-float')?.remove(), $('#c-out').removeAttribute('data-work'); };
function place() {
  const el = card!.el, open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop(), code = seen('code') && !open;
  $('#c-work').hidden = !code, $('#c-out').toggleAttribute('data-work', code);
  if (code) document.getElementById('work-float')?.remove();
  else if (!document.getElementById('work-float') || (open && !open.contains(el))) {
    document.getElementById('work-float')?.remove();
    const f = document.createElement('div');
    (f.id = 'work-float'), f.classList.toggle('in', !!open), (open ?? document.body).append(f);
  }
  const box = code ? $('#c-work') : document.getElementById('work-float')!;
  if (el.parentElement !== box) box.append(el);
}
function newCard() {
  const c = new SendCard(document, (x) => x);
  (c.boot = holdBoot), (holdBoot = false);
  c.act = (a) => (a === 'stop' ? void call('stopWork') : void verify(false, true, a === 'slow' || a === 'old' ? a : undefined, a === 'boot'));
  return c;
}
function work(d: any) {
  const port = S.ports.find((p) => p.address === d.port), many = d.of > 1 ? `Carte ${d.nth} sur ${d.of}` : '';
  const again = !special;
  if (d.done && !card) return;
  if (!card || (!d.done && card.state !== 'going')) shut(), (card = newCard()), card.start();
  if (d.port) sentTo = port ? port.address : d.port;
  place();
  clearTimeout(idle);
  if (!d.done) {
    card.show(d, { port: d.port, before: many });
    $('#c-sum').textContent = `${d.step === 'build' ? 'Compilation' : 'Envoi sur la carte'}${d.percent !== null && $('#p-code').classList.contains('folded') ? ` ${d.percent} %` : ''}`; // the card says it when it is there
    $('#c-bar').hidden = false;
    $('i', $('#c-bar')).style.width = (d.percent ?? 0) + '%';
    idle = window.setTimeout(shut, 20000); // nothing more is said
    return;
  }
  $('#c-bar').hidden = true;
  const took = `${Math.max(1, Math.round(card.total / 1000))} s en tout`;
  if (d.stopped) card.finish('off', 'Arrêté', d.sent ? 'Renvoie le programme quand tu veux : la carte n’est pas abîmée.' : 'Rien n’a été envoyé : la carte garde son programme.');
  else if (d.sent) card.finish(d.ok, d.ok ? (many ? `${many} : programme envoyé` : 'Programme envoyé') : many ? `${many} : l’envoi a échoué` : 'L’envoi a échoué', d.ok ? [sentTo, took].filter(Boolean).join(' · ') : 'L’étape en rouge n’a pas marché.', many || !again ? undefined : d.retry);
  else if (d.ok) card.finish(true, 'Aucune erreur', took);
  else return shut(); // the list of the errors takes its place
  retry = again && !many ? d.retry : undefined;
  // a compiling is told by the title of the output; a sending stays to be read
  idle = window.setTimeout(shut, d.stopped ? 5000 : d.sent ? (d.ok ? 9000 : 120000) : 1600);
}
async function job(f: () => Promise<any>, stay = false): Promise<any> {
  if (busy) return toast('warn', 'Attends la fin de ce qui est en cours.');
  if (!seen('code') && !stay) await go('code');
  await saveNow();
  await readAll();
  const files = filesNow();
  (busy = true), document.body.classList.add('busy'), clearTimeout(checkTimer);
  try {
    const r = await f();
    if (r?.stopped) return $('#c-sum').textContent = 'Arrêté', ($('#c-out').className = ''), r;
    if (r?.text !== undefined) showResult(r, false, files);
    return r;
  } catch { return undefined; } finally {
    (busy = false), document.body.classList.remove('busy');
    if (card?.state === 'going') shut(); // stopped before its end
  }
}
async function verify(quiet = false, send = false, how?: 'slow' | 'old', boot = false) {
  if (busy) return;
  if (!board()) return quiet ? undefined : (toast('warn', 'Aucune carte installée : ouvre la page « Cartes ».'), go('cartes'));
  if (quiet) {
    await saveNow();
    const files = filesNow(), r = await call('verify', fq, true);
    return r && !busy ? showResult(r, true, files) : undefined;
  }
  if (send && special === 'wifi') return void (await job(() => call('otaSend', fq, S.ota!.address, S.ota!.password)));
  if (send && !portNow()) return toast('warn', 'Aucune carte trouvée : branche-la en USB. Si rien ne se passe, essaie un autre câble : certains ne font que charger.');
  const to = send ? await portToSend() : '';
  if (send && !to) return;
  holdBoot = boot;
  await job(() => (send ? call('send', fq, to, how) : call('verify', fq, false)));
}
$('#c-verify').onclick = () => void verify();
$('#c-send').onclick = () => void verify(false, true);
$('#c-copy').onclick = () => void navigator.clipboard.writeText($('#c-text').textContent ?? '').then(() => toast('info', 'Copié'));
$('#c-fold').onclick = () => $('#p-code').classList.toggle('folded');
const tidyNow = () => { if (ed && CPP.test(cur)) tidyView(ed); };
setupBits({
  box: $('#c-bits'), view: () => ed, icon, load: () => call('remember', 'morceaux'), save: (l) => void call('remember', 'morceaux', l), ask: askName, toast: (t) => toast('info', t), toggled: (on) => ($('#c-bitb').classList.toggle('on', on), on && showSide(null)),
  ino: async () => { if (!cur.endsWith('.ino')) await openFile(S.files.find((f) => f.endsWith('.ino')) ?? cur); return ed; },
});
setupSide({ box: $('#c-side'), view: () => ed, file: () => cur, files: filesNow, icon, go: (f, p) => void jumpTo(f, p), toggled: (w) => ($('#c-plan').classList.toggle('on', w === 'plan'), $('#c-why').classList.toggle('on', w === 'why'), $('#c-tips').classList.toggle('on', w === 'tips'), w && void showBits(false)),
  fix: async (a) => { await change(a.file, a.fix!.changes); toast('info', `${a.fix!.label} : fait. Ctrl+Z pour annuler.`); }, hidden: () => S.hiddenTips ?? [], hide: (id) => { S.hiddenTips = id ? [...(S.hiddenTips ?? []), id] : []; void call('remember', 'conseils:' + S.folder, S.hiddenTips); } });
onTips((n) => { const i = $('#c-tips i'); i.hidden = !n, (i.textContent = String(n)); });
$('#c-tips').onclick = () => showSide('tips', true);
async function putText(f: string, text: string, what: string) {
  if (!S.files.includes(f)) return void (await putTexts({ [f]: text }), toast('info', what + '.'));
  // the smallest changes: the cursor and the marks stay in place, and Ctrl+Z undoes
  const now = textOf(f) ?? disk.get(f) ?? '', a = now.split('\n'), b = text.split('\n'), at = (n: number) => a.slice(0, n).reduce((x, l) => x + l.length + 1, 0);
  await change(f, diff(a, b).map((k) => { const end = k.a1 >= a.length, from = Math.min(now.length, at(k.a0)), to = end ? now.length : at(k.a1), ins = b.slice(k.b0, k.b1).join('\n'); return end && k.a0 > 0 && k.b0 === k.b1 ? { from: from - 1, to, insert: '' } : { from, to, insert: (from === now.length && k.a0 >= a.length ? '\n' : '') + ins + (!end && k.b1 > k.b0 ? '\n' : '') }; }));
  await saveNow(), toast('info', what + '. Ctrl+Z pour annuler.');
}
const past = () => showPast({ files: S.files.filter((f) => CPP.test(f)), file: cur, icon, list: (f) => call('pastList', f), read: (f, at) => call('pastRead', f, at), now: (f) => textOf(f) ?? disk.get(f) ?? '', modal: (html) => modal(html, () => {}), put: putText });
$('#c-size').onclick = () => tool('space');
$('#c-draw').onclick = () => tool('draw');
$('#c-past').onclick = async () => { await saveNow(), await readAll(), await past(); };
$('#c-plan').onclick = () => showSide('plan', true);
$('#c-why').onclick = () => showSide('why', true);
$('#c-bitb').onclick = () => void showBits();
$('#c-tidy').onclick = tidyNow;
$('#c-toblocks').onclick = async () => {
  await saveNow();
  const code = await call('read', S.name + '.ino');
  if (!/\bloop\s*\(/.test(code)) return toast('warn', 'Il faut un programme avec setup() et loop().');
  if (!(await confirm_('Transformer ce programme en blocs ? Les blocs actuels du projet seront remplacés (Ctrl+Z dans les blocs les fait revenir).', 'Transformer'))) return;
  const fresh = !frames.has('blocsArduino');
  await go('blocs');
  // a page of blocks that opens needs a moment before it listens
  if (fresh) await new Promise((ok) => setTimeout(ok, 3000));
  sendTo('blocsArduino', { type: 'importCode', code });
};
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

$('#c-two').onclick = () => void split();
$('#c-prev').onclick = () => void walk(-1);
$('#c-next').onclick = () => void walk(1);
$('#c-fn').onclick = () => void functions();

/* ---------- what changed since the last sending ---------- */
interface Sent { id: string; at: number; fqbn: string; files: Files; crashed?: string }
let sentNow: Sent | undefined;
const when = (at: number) => { const d = new Date(at), h = d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `à ${h}` : `le ${d.toLocaleDateString(LOC, { day: 'numeric', month: 'short' })} à ${h}`; };
const baseOfFile = (f: string) => (sentNow ? sentNow.files[f] ?? '' : null);
async function loadSent() {
  S.hiddenTips = (await call('remember', 'conseils:' + S.folder)) ?? [];
  sentNow = ((await call('sentList')) as Sent[])[0];
  if (ed) setSince(ed, baseOfFile(cur));
  if (ed2) setSince(ed2, baseOfFile(cur2));
  drawSince();
}
function drawSince() {
  const b = $('#c-since'), n = ed && sentNow ? changesOf(ed.state) : 0;
  b.hidden = !sentNow;
  if (sentNow) b.innerHTML = `${icon('clock', 15)}${n ? `${n} ligne${n > 1 ? 's' : ''} changée${n > 1 ? 's' : ''}` : 'Comme sur la carte'}`, b.classList.toggle('on', !!n), (b.title = `Dernier envoi ${when(sentNow.at)}. Clique pour voir ce qui a changé ou revenir à un envoi précédent.`);
}
$('#c-since').onclick = async () => {
  await saveNow(), await readAll();
  const l = (await call('sentList')) as Sent[], now = filesNow();
  const count = (s: Sent) => [...new Set([...Object.keys(s.files), ...Object.keys(now)])].reduce((n, f) => n + diff((s.files[f] ?? '').split('\n'), (now[f] ?? '').split('\n')).reduce((k, h) => k + Math.max(h.a1 - h.a0, h.b1 - h.b0), 0), 0);
  const d = modal(`<h2>Programmes envoyés</h2><p class="hint">Remettre un programme change l’éditeur, pas la carte : il faut ensuite téléverser. Le programme d’avant reste dans l’historique (Ctrl+Z).</p><div class="pick sent">${l.map((s, i) => { const n = count(s), c = boardList?.find((b) => b.fqbn === baseOf(s.fqbn))?.name ?? baseOf(s.fqbn).split(':').pop(); return `<div><span><b>Envoyé ${esc(when(s.at))}</b><small>${esc(c)} · ${n ? `${n} ligne${n > 1 ? 's' : ''} différente${n > 1 ? 's' : ''}` : 'identique à ton programme'}${s.crashed ? ` · <i>a planté : ${esc(s.crashed)}</i>` : ''}</small></span>${n ? `<button data-back="${i}">Remettre celui-ci</button>` : icon('check', 16)}</div>`; }).join('')}</div><footer>${ed && changesOf(ed.state) ? '<button data-v="" data-see>Voir les changements</button>' : ''}<button class="main" data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  d.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-back]');
    if (t.closest('[data-see]') && ed) return setTimeout(() => ed && nextChange(ed), 50);
    if (!b) return;
    d.close();
    await putFiles(l[Number(b.dataset.back)]);
  });
};
/** The program of a sending comes back in the editor. */
/** Writes these texts in the program, with a step to take them back; new tabs are made. */
async function putTexts(l: Record<string, string>) {
  for (const [f, text] of Object.entries(l)) {
    if (!S.files.includes(f)) S.files = await call('create', f), saved.delete(f), disk.set(f, ''), await call('write', f, '');
    const now = textOf(f) ?? disk.get(f) ?? '';
    if (now !== text) await change(f, [{ from: 0, to: now.length, insert: text }]);
  }
  await saveNow(), drawTabs();
}
async function putFiles(s: Sent) {
  await putTexts(s.files);
  toast('info', `Programme envoyé ${when(s.at)} remis. Téléverse pour le remettre sur la carte.`);
}

/* ---------- the assembly played beside the program ---------- */
let traced: Traced = { code: '', watches: [], knobs: [] }, tuning = false, mustRestart = false, gotPic: ((p: any) => void) | undefined;
const heard = new Map<number, string | number>();
let hereNow = 0;
const valueText = (x: string | number) => (typeof x === 'string' ? x : Number.isInteger(x) ? String(x) : String(+x.toPrecision(4)));
/** The values at the end of the lines, in the files as they are played. */
function drawLive() {
  const ok = beside && simOn === 'on' && S.settings.liveVals && simOf && simOf.text === oneText(filesNow(), S.name + '.ino').text;
  for (const [v, file] of [[ed, cur], [ed2, cur2]] as const) {
    if (!v) continue;
    if (!ok) { hideLive(v); continue; }
    const vals = new Map<number, Value[]>(), at = hereNow ? simOf!.at(hereNow) : null;
    for (const [k, x] of heard) {
      const w = traced.watches[k], p = w && simOf!.at(w.line);
      if (!p || p.file !== file) continue;
      const l = vals.get(p.line) ?? vals.set(p.line, []).get(p.line)!, old = l.find((y) => y.name === w.name && y.test === w.test);
      if (old) old.text = valueText(x); else l.push({ name: w.name, text: valueText(x), test: w.test });
    }
    showLive(v, at?.file === file ? at.line : 0, vals);
  }
}
const tune = {
  on: () => !!S.settings.tuner,
  moved: (v: EditorView, at: { line: number; nth: number } | null, value: string) => {
    if (!tuning || !simOf) return;
    const file = v === ed2 ? cur2 : cur, n = Number(value.replace(/f$/i, '')), hits = at && !Number.isNaN(n) ? traced.knobs.flatMap((k, i) => { const p = k.nth === at.nth ? simOf!.at(k.line) : null; return p && p.file === file && p.line === at.line ? [[k, i] as const] : []; }) : [];
    for (const [k, i] of hits) sendTo('blocsArduino', { type: 'simText', knob: i, value: k.neg ? -n : n });
    if (hits.some(([k]) => !k.once)) simOf = oneText(filesNow(), S.name + '.ino');
    if (!hits.length || hits.some(([k]) => k.once)) mustRestart = true;
    drawSim(), drawLive();
  },
  done: () => { const again = tuning && mustRestart; tuning = mustRestart = false; if (again) void simulate(); },
  board: () => new Promise<any>((ok) => { gotPic = ok; sendTo('blocsArduino', { type: 'askBoard' }); setTimeout(() => ok(null), 1500); }),
};
let simOf: { at(line: number): { file: string; line: number }; text: string } | undefined, simOn = '';
/** The assembly made from a program written by hand, beside it. `again`: the parts added to the program since are added. */
async function showAssembly(again = false) {
  const main = S.name + '.ino', mine = begun;
  await saveNow(), await readAll();
  const bare = (textOf(main) ?? disk.get(main) ?? '').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/\s+/g, '');
  if (begun !== mine || (!again && (page !== 'code' || beside)) || !bare.replace('voidsetup(){}', '').replace('voidloop(){}', '')) return;
  if (S.blocks) return void toast('info', 'Ce programme vient des blocs : son montage est déjà dans la page Blocs.');
  const had = frames.has('blocsArduino');
  await openBeside();
  if (again && had) sendTo('blocsArduino', { type: 'handCode', then: 'build', code: oneText(filesNow(), main).text, fqbn: board() });
  sendTo('blocsArduino', { type: 'simText', show: true });
}
async function openBeside() {
  const fresh = !frames.has('blocsArduino');
  beside = true;
  if (fresh) void call('command', 'blocsArduino.open'), await new Promise<void>((ok) => { let n = 0; const t = setInterval(() => { if (frames.get('blocsArduino')?.contentDocument?.querySelector('#stage-wrap') || ++n > 60) clearInterval(t), setTimeout(ok, 1200); }, 150); });
  await go('code');
  if (outs.has('code')) await go('blocs'), $('#pages').classList.add('closing');
}
/** Plays a text on the assembly, beside the program. */
async function play(code: string, live?: string) {
  (simOn = 'build'), drawSim();
  await openBeside();
  sendTo('blocsArduino', { type: 'simText', code, live, fqbn: board() });
}
async function simulate() {
  if (!$('#c-try').hidden) ($('#c-try').hidden = true), clearTimeout(tryTimer), trying && ((trying = false), (simOn = ''));
  if (beside && simOn === 'on' && simOf?.text === oneText(filesNow(), S.name + '.ino').text) return sendTo('blocsArduino', { type: 'simText', off: true });
  await saveNow(), await readAll();
  const one = oneText(filesNow(), S.name + '.ino');
  if (!/\bloop\s*\(/.test(one.text)) return toast('warn', 'Il faut un programme avec setup() et loop().');
  simOf = one;
  traced = S.settings.liveVals || S.settings.tuner ? trace(one.text, { knobs: !!S.settings.tuner }) : { code: '', watches: [], knobs: [] };
  heard.clear(), (hereNow = 0);
  await play(one.text, traced.watches.length + traced.knobs.length ? traced.code : undefined);
}
function closeSim() {
  if (!beside) return;
  beside = false, trying = false, simOn = '', drawLive();
  sendTo('blocsArduino', { type: 'simText', close: true });
  $('#pages').classList.remove('beside', 'closing'), ($('#p-blocs').hidden = page !== 'blocs'), drawSim();
}
let simFace = '';
function drawSim() {
  const old = simOn === 'on' && simOf && simOf.text !== oneText(filesNow(), S.name + '.ino').text;
  const face = simOn === 'on' && !old ? `${icon('stop', 16)}Arrêter` : simOn === 'build' ? '<span class="spin"></span>Simuler' : `${icon(old ? 'sync' : 'play', 16)}${old ? 'Relancer' : 'Simuler'}`;
  if (simFace !== face) $('#c-sim').innerHTML = simFace = face; // only when it changes: the drawing turns into the other one
  $('#c-sim').title = old ? 'Le programme a changé : rejoue la nouvelle version' : 'Joue ce programme sur ton montage, à côté';
}
/** What the assembly says of the program that it plays. */
function simSaid(m: any) {
  if (m.state === 'close') return closeSim();
  if (!beside) return;
  if (m.state === 'made') { if (!m.parts) closeSim(); return void (m.text && toast('info', m.text)); }
  if (m.state === 'live') { hereNow = m.line; for (const [k, x] of m.vals) heard.set(k, x); return drawLive(); }
  if (m.state === 'plain') return void ((traced = { code: '', watches: [], knobs: [] }), heard.clear());
  if (m.state === 'serial' && trying) return tryHeard(m.text);
  if (m.state === 'serial') { const p = $('#c-text'), low = p.scrollHeight - p.scrollTop - p.clientHeight < 30; p.textContent = (p.textContent + m.text).slice(-20000); if (low) p.scrollTop = p.scrollHeight; return; }
  if (trying && tryState(m)) return;
  if (m.state === 'on') marks.clear(), ed && showMarks(ed, []), ed2 && showMarks(ed2, []), drawTabs(), ($('#c-list').textContent = $('#c-text').textContent = ''), ($('#c-sum').textContent = 'Moniteur série de la simulation'), ($('#c-out').className = ''), $('#p-code').classList.remove('folded');
  $('#c-say').classList.toggle('on', m.state === 'on');
  simOn = m.state === 'on' || m.state === 'build' ? m.state : '';
  drawSim(), drawLive();
  if (m.state !== 'error' || !simOf) return;
  // the lines of the single text, given back to their files
  const files = filesNow(), diags = [...String(m.text).matchAll(/^.*?\.ino:(\d+):(\d+): (?:fatal )?error: (.*)$/gm)].map((x) => ({ severity: 'ERROR', message: x[3], ...simOf!.at(Number(x[1])), here: true, column: Number(x[2]) }));
  showResult({ ok: false, diags, text: m.text, why: diags.length ? '' : String(m.text).split('\n').find((l) => l.trim())?.slice(0, 300) }, false, files);
}
$('#c-sim').onclick = () => void simulate();

/* ---------- « Essayer »: a function or some lines, alone ---------- */
let tried: Trial | undefined, trying = false, tryRaw = '', tryTimer = 0;
/** The place in the single text that the simulation plays. */
function inOne(one: ReturnType<typeof oneText>, file: string, text: string, pos: number): number {
  const row = text.slice(0, pos).split('\n').length, lines = one.text.split('\n');
  for (let i = 0, p = 0; i < lines.length; p += lines[i++].length + 1) { const a = one.at(i + 1); if (a.file === file && a.line === row) return p + pos - (text.lastIndexOf('\n', pos - 1) + 1); }
  return -1;
}
async function tryOpen(v: EditorView) {
  await readAll();
  const file = v === ed2 ? cur2 : cur, one = oneText(filesNow(), S.name + '.ino'), m = v.state.selection.main, text = v.state.doc.toString(), a = inOne(one, file, text, m.from), b = inOne(one, file, text, m.to), t = a < 0 || b < 0 ? 'Ce fichier ne fait pas partie du programme joué.' : trial(one.text, a, b);
  if (typeof t === 'string') return toast('info', t);
  tried = t, simOf = one;
  const box = $('#c-try'), old = $<HTMLInputElement>('#y-before', box);
  box.hidden = false;
  box.innerHTML = `<form><b>Essayer</b><code>${esc(t.title.length > 60 ? t.title.slice(0, 60) + '…' : t.title)}</code>${t.inputs.map((x, i) => `<label title="${esc(x.type)}">${esc(x.name)} <input data-i="${i}" value="${esc(x.value)}" size="${Math.max(4, Math.min(16, x.value.length + 1))}" spellcheck="false" autocomplete="off"></label>`).join('')}<span class="fill"></span><label title="Combien de fois de suite"><input id="y-n" type="number" min="1" max="50" value="1"> fois</label><label><input id="y-before" type="checkbox"${old && !old.checked ? '' : ' checked'}> après setup()</label><button class="main" id="y-go">${icon('play', 14)}Essayer</button><button type="button" id="y-x" title="Fermer" aria-label="Fermer">×</button></form><div id="y-out" aria-live="polite"></div>`;
  $('form', box).onsubmit = (e) => { e.preventDefault(), void tryRun(); };
  $('#y-x', box).onclick = tryClose;
  box.onkeydown = (e) => { if (e.key === 'Escape') tryClose(), v.focus(); };
  if (t.inputs.length) $<HTMLInputElement>('[data-i]', box).focus(), $<HTMLInputElement>('[data-i]', box).select(); else void tryRun();
}
function tryClose() { $('#c-try').hidden = true, clearTimeout(tryTimer); if (trying) (trying = false), closeSim(); }
async function tryRun() {
  if (!tried || simOn === 'build') return;
  const box = $('#c-try'), n = Number($<HTMLInputElement>('#y-n', box).value) || 1, code = tried.code([...box.querySelectorAll<HTMLInputElement>('[data-i]')].map((i) => i.value), n, $<HTMLInputElement>('#y-before', box).checked);
  (tryRaw = ''), (trying = true), clearTimeout(tryTimer), ($('#y-out').innerHTML = '<p class="hint"><span class="spin"></span> Préparation…</p>');
  await play(code);
}
function tryHeard(t: string) { tryRaw = (tryRaw + t).slice(-60000), tryDraw(); }
function tryDraw(late = false) {
  const l = outcomes(tryRaw), pins = !/^esp/.test(board()), row = (k: string, v: string) => `<dt>${k}</dt><dd>${v}</dd>`;
  $('#y-out').innerHTML = l.map((o, i) => `<dl${o.done ? '' : ' class="run"'}>${l.length > 1 ? `<h3>Tour ${i + 1}</h3>` : ''}${o.value !== undefined ? row('Résultat', `<b>${esc(o.value === '' ? '(texte vide)' : o.value)}</b>`) : ''}${o.time !== undefined ? row('Durée', timeText(o.time)) : ''}${o.said.trim() ? row('Écrit', `<pre>${esc(o.said.trim())}</pre>`) : ''}${o.changed.length ? row('Changé', o.changed.map((c) => `<span><code>${esc(c.name)}</code> ${esc(c.was)} → <b>${esc(c.now)}</b></span>`).join('')) : ''}${pins && o.pins.length ? row('Broches', o.pins.map((p) => `<span>${esc(p.pin)} : <b>${p.out ? (p.high ? 'allumée' : 'éteinte') : 'entrée'}</b></span>`).join('')) : ''}${o.done && o.value === undefined && !o.said.trim() && !o.changed.length && !(pins && o.pins.length) ? row('Résultat', 'Fini, sans rien rendre ni rien changer.') : ''}${o.done ? '' : row('', late ? 'Toujours en cours : ces lignes attendent quelque chose, ou tournent sans fin.' : '<span class="spin"></span> En cours…')}</dl>`).join('') || `<p class="hint"><span class="spin"></span> ${late ? 'setup() n’est pas encore fini.' : 'En cours…'}</p>`;
  if (l.length && l[l.length - 1].done) clearTimeout(tryTimer);
}
/** What the simulation says while one tries: true, it is for the box. */
function tryState(m: any): boolean {
  if (!/^(on|off|build|error)$/.test(m.state)) return false;
  simOn = m.state === 'on' || m.state === 'build' ? m.state : '', drawSim();
  if (m.state === 'on') tryDraw(), (tryTimer = window.setTimeout(() => tryDraw(true), 6000));
  if (m.state !== 'error') return true;
  trying = false;
  const e = /\.ino:(\d+):(\d+): (?:fatal )?error: (.*)/.exec(String(m.text)), own = !!e && Number(e[1]) <= tried!.lines;
  $('#y-out').innerHTML = `<p class="bad">${own ? 'Il y a une erreur dans le programme.' : 'Ça ne peut pas s’essayer avec ces valeurs.'}${e ? ' ' + esc(said({ severity: 'ERROR', message: e[3], file: '', here: true, line: 1, column: 1 })) : ''}</p>`;
  return !own;
}
$('#c-say').onsubmit = (e) => { e.preventDefault(); const i = $<HTMLInputElement>('#c-say input'); sendTo('blocsArduino', { type: 'simText', say: i.value }), (i.value = ''); };
$('#pages').insertAdjacentHTML('beforeend', `<button id="c-simx" title="Fermer le montage" aria-label="Fermer le montage">${icon('close', 14)}</button>`);
$('#c-simx').onclick = closeSim;


/* ---------- rename, search, help on the words ---------- */
async function rename(pos?: number) {
  if (!ed) return;
  await readAll();
  const files = filesNow(), t = CPP.test(cur) ? target(files, cur, pos ?? ed.state.selection.main.head) : undefined;
  if (!t) return toast('info', 'Place le curseur sur une variable ou une fonction de ton programme, puis F2.');
  const old = t.decl.name, places = usesOf(files, t), n = await askName(`Renommer « ${old} »`, old, `${places.length} endroit${places.length > 1 ? 's' : ''}${new Set(places.map((p) => p.file)).size > 1 ? `, dans ${new Set(places.map((p) => p.file)).size} fichiers` : ''}. Les autres variables du même nom ne changent pas.`);
  if (!n || n === old) return;
  const no = badName(files, t, n, (x) => API.some((a) => a[0] === x) || x in MEANS || symbols().some((y) => y.kind !== 'method' && y.name === x));
  if (no) return toast('warn', no);
  for (const f of new Set(places.map((p) => p.file))) await change(f, places.filter((p) => p.file === f).map((p) => ({ from: p.from, to: p.to, insert: n })));
  toast('info', `« ${old} » s’appelle maintenant « ${n} » (${places.length} endroit${places.length > 1 ? 's' : ''}).`);
}
async function search() {
  if (!seen('code')) await go('code');
  await readAll();
  const sel = ed ? ed.state.sliceDoc(ed.state.selection.main.from, ed.state.selection.main.to) : '';
  let hits: Hit[] = [];
  const d = modal(`<h2>Chercher dans tous les fichiers</h2><input id="f-what" value="${esc(sel.includes('\n') ? '' : sel)}" placeholder="Chercher" spellcheck="false"><div class="row"><label><input type="checkbox" id="f-word"> mot entier</label><label><input type="checkbox" id="f-exact"> majuscules</label><span class="fill"></span><span id="f-n" class="hint"></span></div><div class="scroll" id="f-list"></div><div class="row"><input id="f-by" placeholder="Remplacer par" spellcheck="false"><button id="f-all" disabled>Tout remplacer</button></div><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  const q = $<HTMLInputElement>('#f-what', d), box = (id: string) => $<HTMLInputElement>('#' + id, d);
  const draw = () => {
    hits = findAll(filesNow(true), q.value, { word: box('f-word').checked, exact: box('f-exact').checked });
    $('#f-n', d).textContent = q.value ? `${hits.length}${hits.length === 500 ? ' ou plus' : ''} résultat${hits.length > 1 ? 's' : ''}` : '';
    $<HTMLButtonElement>('#f-all', d).disabled = !hits.length;
    $('#f-list', d).innerHTML = hits.slice(0, 200).map((h, i) => `<button data-h="${i}"><small>${esc(h.file)} : ${h.line}</small><code>${esc(h.text)}</code></button>`).join('');
  };
  d.oninput = (e) => (e.target as HTMLElement).id !== 'f-by' && draw();
  draw(), q.select();
  q.onkeydown = (e) => { if (e.key === 'Enter' && hits[0]) d.close(), void jumpTo(hits[0].file, hits[0].from); };
  $('#f-list', d).onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-h]'); if (b) { const h = hits[Number(b.dataset.h)]; d.close(), void jumpTo(h.file, h.from); } };
  $('#f-all', d).onclick = async () => {
    const by = box('f-by').value, n = hits.length;
    for (const f of new Set(hits.map((h) => h.file))) await change(f, hits.filter((h) => h.file === f).map((h) => ({ from: h.from, to: h.to, insert: by })));
    d.close(), toast('info', `${n} remplacement${n > 1 ? 's' : ''} fait${n > 1 ? 's' : ''}.`);
  };
}
$('#c-ren').onclick = () => void rename();
$('#c-find').onclick = () => void search();
$('#c-opt').onclick = () => tool('options');

/* ---------- debugger ---------- */
let stopLine: { file: string; line: number } | null = null;
const allBreaks = () => S.files.flatMap((f) => { const st = stateOf(f); return st ? breaksOf(st).map((line) => ({ file: f, line })) : []; });
const changer: Changer = { tryIt: (v) => void tryOpen(v), on: () => !!S.settings.selBar, ino: (v) => /\.ino$/i.test(v === ed2 ? cur2 : cur), explain: () => showSide('why'), toast: (t) => toast('info', t) };
/** Right click, or Alt+Entrée: what can be done here. */
function codeMenu(v: EditorView, x: number, y: number) {
  $('#menu')?.remove();
  const m = document.createElement('div'), sel = v.state.selection.main, text = v.state.sliceDoc(sel.from, sel.to), word = v.state.wordAt(sel.head), l = optionsAt(v, changer), own = word && CPP.test(cur) && target(filesNow(), cur, word.from);
  const items: [string, string, string, () => void][] = [
    ...l.map((o): [string, string, string, () => void] => ['wand', o.label, o.hint ?? '', () => doOption(v, o, changer)]),
    ['play', sel.empty ? 'Essayer cette fonction' : 'Essayer ces lignes', 'Ctrl+Entrée', () => void tryOpen(v)],
    ['bulb', sel.empty ? 'Expliquer cette fonction' : 'Expliquer ces lignes', 'Ctrl+Maj+E', () => showSide('why')],
    ...(own ? [['fork', 'Aller où c’est créé', 'F12', () => void jumpTo(own.file, own.decl.from)], ['pencil', `Renommer « ${own.decl.name} »`, 'F2', () => void rename(word!.from)], ['text', `Un curseur à chaque « ${own.decl.name} »`, 'Ctrl+Maj+L', () => everywhere(v)]] as [string, string, string, () => void][] : []),
    ...(sel.empty ? [] : [['copy', 'Copier', 'Ctrl+C', () => void navigator.clipboard.writeText(text)], ['trash', 'Couper', 'Ctrl+X', () => { void navigator.clipboard.writeText(text); v.dispatch({ changes: { from: sel.from, to: sel.to }, userEvent: 'delete.cut' }); }]] as [string, string, string, () => void][]),
    ['tidy', 'Ranger tout le fichier', 'Ctrl+T', tidyNow],
  ];
  m.id = 'menu', m.className = 'does';
  m.innerHTML = items.map(([ic, t, k], i) => `${i === l.length && l.length ? '<hr>' : ''}<button data-i="${i}">${icon(ic, 15)}<span>${esc(t)}</span><small>${esc(k)}</small></button>`).join('');
  where().body.append(m);
  const win = where().defaultView ?? window;
  m.style.cssText = `left:${Math.max(6, Math.min(x, win.innerWidth - m.offsetWidth - 8))}px;top:${Math.max(6, Math.min(y, win.innerHeight - m.offsetHeight - 8))}px;bottom:auto`;
  m.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) m.remove(), v.focus(), items[Number(b.dataset.i)][3](); };
  m.onkeydown = (e) => { const all = [...m.querySelectorAll('button')], k = all.indexOf(where().activeElement as HTMLButtonElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') e.preventDefault(), all[(k + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus(); if (e.key === 'Escape') m.remove(), v.focus(); };
  m.querySelector('button')!.focus();
}
for (const id of ['#c-ed', '#c-ed2']) $(id).addEventListener('contextmenu', (e) => {
  const v = id === '#c-ed' ? ed : ed2, p = v?.posAtCoords({ x: e.clientX, y: e.clientY });
  if (!v || p === null || p === undefined || !(e.target as HTMLElement).closest('.cm-content')) return;
  e.preventDefault();
  const m = v.state.selection.main;
  if (p < m.from || p > m.to || m.empty) v.dispatch({ selection: { anchor: p } });
  codeMenu(v, e.clientX, e.clientY);
});
const easy = { glide: () => !!S.settings.glide, braces: () => !!S.settings.braces, guides: () => !!S.settings.guides, focus: () => zen && !!S.settings.zenDim };
setHooks({ tune, changer, ease: easy, cursor: sideCursor, fileOf: (v) => (v === ed2 ? cur2 : cur), set: (n) => S.settings[n], since: () => (sentNow ? 'envoyé ' + when(sentNow.at) : ''), files: filesNow, file: () => cur, go: (f, pos) => void jumpTo(f, pos), rename: (pos) => void rename(pos), breaks: () => { if (debugging()) void call('debugBreaks', allBreaks()); else if (allBreaks().length === 1 && !/^esp32:/.test(board())) toast('info', 'Point d’arrêt posé. Le débogueur marche avec les ESP32-S3 et C3, par leur prise USB.'); } });
setupDebug({
  names: () => globalsOf(filesNow()),
  can: () => (busy ? 'Attends la fin de ce qui est en cours.' : ways()?.ok ? '' : !/^esp32:esp32:.*(s3|c3|c6|h2)/i.test(board()) ? 'Le débogueur marche avec les ESP32-S3, C3, C6 et H2, et avec une sonde sur les Zero, MKR, Nano 33 IoT et Uno R4. Choisis ta carte dans la liste.' : !portNow() ? 'Branche d’abord la carte en USB.' : ''),
  show: (file, line) => {
    stopLine = line ? { file, line } : null;
    if (!line) return void (ed && stopAt(ed, null), ed2 && stopAt(ed2, null));
    if (file === cur2 && file !== cur) return void (ed2 && stopAt(ed2, line));
    if (file !== cur) return void (S.files.includes(file) && openFile(file));
    if (ed) stopAt(ed, line);
  },
  start: async () => {
    const w = ways(), probe = w?.ok ? await probeFor(board(), w) : '';
    if (probe === undefined) return { ok: false };
    return job(async () => { await call('debugBreaks', allBreaks()); return call('debug', fq, portNow(), probe); });
  },
});
/** The other boards: whether the tools of Arduino can debug them, asked once for each. */
const waysOf = new Map<string, Ways | null>();
function ways(): Ways | undefined {
  const b = board();
  if (!b || /^esp|^arduino:avr/.test(b)) return undefined;
  if (!waysOf.has(b)) waysOf.set(b, null), void call('debugWays', b).then((w: Ways) => (waysOf.set(b, w), drawPorts()), () => waysOf.delete(b));
  return waysOf.get(b) ?? undefined;
}
/** The debugger asked by the blocks: they know their lines, the board and its port are here. */
let byBlocks = false, starting = false;
/** The options that the board of the blocks needs (flash of the C3 SuperMini…), and those that the person chose. */
async function fullOf(f: string) {
  const opts = (x: string) => Object.fromEntries((x.split(':')[3] ?? '').split(',').filter(Boolean).map((o) => o.split('=') as [string, string])), all = { ...opts(await call('fqbn', baseOf(f))), ...opts(f) };
  return baseOf(f) + (Object.keys(all).length ? ':' + Object.entries(all).map((o) => o.join('=')).join(',') : '');
}
async function blockDebug(m: any) {
  const file = S.name + '.ino', lines = (l: number[]) => l.map((line) => ({ file, line }));
  if (m.op === 'do') return call('debugDo', m.what);
  if (m.op === 'stop') return call('debugStop');
  if (m.op === 'breaks') return call('debugBreaks', lines(m.breaks));
  if (m.op === 'set') return call('debugSet', m.name, m.value).catch(() => call('debugDo', 'refresh'));
  const no = (error: string) => sendTo('blocsArduino', { type: 'debugState', d: { state: 'off', error } });
  if (busy) return no('Attends la fin de ce qui est en cours.');
  if (!portNow()) return no('Branche d’abord la carte en USB.');
  byBlocks = starting = true;
  try {
    await job(async () => {
      await call('debugBreaks', lines(m.breaks)), await call('debugNames', m.names, []);
      const r = await call('debug', await fullOf(m.fqbn), portNow());
      if (r && !r.ok && byBlocks) no(r.text?.split('\n')[0] || 'Le programme ne se compile pas : regarde la page Code.'), (byBlocks = false), void go('code');
      return r;
    }, true);
  } catch { no('Le débogueur n’a pas démarré.'), (byBlocks = false); } finally { starting = false; }
}
$('#c-debug').onclick = () => (debugging() ? void act('close') : void startDebug());
const tuner_ = new Tuning({
  icon, files: () => filesNow(true), fqbn: () => fq, ready: async () => { await go('code'), await saveNow(), await readAll(); },
  port: async () => (portNow() ? portToSend() : (toast('warn', 'Aucune carte trouvée : branche-la en USB. Si rien ne se passe, essaie un autre câble : certains ne font que charger.'), '')),
  listen: async (p, baud) => { (picked = portWanted = p), drawPorts(), ($<HTMLSelectElement>('#s-port').value = p), ($<HTMLSelectElement>('#s-baud').value = String(baud)); if ($<HTMLSelectElement>('#s-baud').value !== String(baud)) $('#s-baud').insertAdjacentHTML('beforeend', `<option value="${baud}" selected>${baud} bauds</option>`); await listen(); },
  write: (p, t) => void call('monitorSend', p, t), change, save: saveNow, send: () => void verify(false, true),
  go: (f, l) => void jumpTo(f, (textOf(f) ?? disk.get(f) ?? '').split('\n').slice(0, l - 1).join('\n').length + (l > 1 ? 1 : 0)),
});
setShell({
  mount: () => void showAssembly(true),
  tune: () => void tuner_.open(),
  board, full: () => fq, setFull, port: portNow, job, debug: () => void startDebug(), send: () => void verify(false, true), search: () => void search(),
  card: async (id, v) => { await go('cartes'); if (!cards) await loadCards(true); return runCard('install', id, v); },
  files: (l) => { S.files = l; if (!l.includes(cur) || states.has('envoi_wifi.cpp') || cur === 'envoi_wifi.cpp') states.delete('envoi_wifi.cpp'), cur === 'envoi_wifi.cpp' && ((cur = ''), void openFile(S.files[0])); drawTabs(), void readAll(); },
  space: async () => { await saveNow(), await readAll(); if (!fq) return toast('warn', 'Choisis d’abord une carte dans la page Code.'); await space({ fqbn: fq, files: filesNow(), go: (f, l) => { const t = textOf(f) ?? disk.get(f) ?? ''; void jumpTo(f, t.split('\n').slice(0, l - 1).reduce((a, x) => a + x.length + 1, 0)); }, fix: async (a) => { await go('code'), await change(a.file, a.fix!.changes); toast('info', `${a.fix!.label} : fait. Ctrl+Z pour annuler.`); } }); },
  split: async () => {
    if (S.blocks) return toast('warn', 'Ce programme vient des blocs : range-le plutôt dans la page Blocs (bouton « Ranger »).');
    await saveNow(), await readAll();
    const main = S.name + '.ino';
    tidyFiles({ files: filesNow(), main, apply: async (now, before) => {
      await go('code'), await putTexts(now), await openFile(main);
      const back = async () => { await putTexts(before); for (const f of Object.keys(now)) if (before[f] === undefined) states.delete(f), saved.delete(f), disk.delete(f), (S.files = await call('remove', f)); await openFile(main), drawTabs(); };
      toast('info', `Programme rangé en ${Object.keys(now).length} fichiers.`, ['Vérifier', 'Annuler'], (v) => (v === 'Annuler' ? void back() : v && void verify(false)));
    } });
  },
  compare: async () => { await saveNow(), await readAll(); await compare({ name: S.name, files: () => filesNow(), put: putText, projects: S.recents.filter((x) => x.dir !== S.folder) }); },
  draw: async () => {
    await saveNow(), await readAll();
    const main = S.name + '.ino', files = filesNow();
    if (fromBlocksNow(files[main] ?? '')) return await go('blocs'), sendTo('blocsArduino', { type: 'drawStart' });
    await drawScreen({
      files, main, fqbn: board(), adopt,
      kept: () => call('drawing'),
      circuit: () => new Promise((ok) => { gotCircuit = ok, sendTo('blocsArduino', { type: 'askCircuit' }), setTimeout(() => ok(undefined), 1500); }),
      apply: async (now, kept, circuit) => {
        await go('code'), await putTexts(now), await call('write', KEPT, kept);
        sendTo('blocsArduino', { type: 'takeCircuit', circuit }); // the simulation beside has the same screen
        await openFile(main), void verify(false);
      },
    });
  },
  urls: (l) => set('urls', l), set, page: (n) => void go(n as 'code'),
  tab: (n, text) => putTexts({ [n]: text }),
});

/* ---------- serial ---------- */
const BAUDS = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 74880, 115200, 230400, 250000, 460800, 500000, 921600, 1000000, 2000000];
const COLORS = ['#5b9dff', '#ff9f43', '#4cc38a', '#e879c6', '#f4d03f', '#9b8cff', '#ff6b6b', '#3fd0d4', '#b0bec5', '#a3d65c'], COLORS_L = ['#1f5fc4', '#b45f06', '#1c7c4c', '#b02a86', '#8a6d00', '#5b48c9', '#c62828', '#0b7a80', '#546e7a', '#557a12'];
$('#p-serie').innerHTML = `<div class="tools"><button id="s-go" class="main">${icon('play', 16)}Écouter</button><select id="s-port" title="Port"></select><select id="s-baud" title="Vitesse : la même que dans Serial.begin(…)">${BAUDS.map((b) => `<option value="${b}"${b === 9600 ? ' selected' : ''}>${b} bauds</option>`).join('')}</select>
  <span class="seg" id="s-view"><button data-w="texte">Texte</button><button data-w="deux" class="on">Les deux</button><button data-w="courbes">Courbes</button></span><button id="s-more" hidden title="Écouter une autre carte en même temps">${icon('plus', 16)}Autre carte</button><span class="fill"></span>
  <label><input type="checkbox" id="s-time"> heure</label><label><input type="checkbox" id="s-follow" checked> suivre</label><button id="s-save" title="Enregistrer le texte">${icon('export', 16)}Enregistrer</button><button id="s-clear">${icon('eraser', 16)}Effacer</button>${outButton('serie')}</div>
  <div id="s-find"><input id="s-filter" placeholder="Filtrer : temp, -debug" title="Garde les lignes qui ont un de ces mots. Un tiret devant un mot cache ses lignes." spellcheck="false" autocomplete="off"><button id="s-errs" aria-pressed="false" title="Seulement les erreurs et les avertissements">${icon('warn', 15)}Erreurs <b></b></button><span id="s-favs"></span><button id="s-fav" title="Garder une commande que tu envoies souvent">${icon('plus', 14)}Commande</button></div><div id="s-crash" hidden></div>
  <div id="s-all"><div id="s-body" class="deux"><pre id="s-text" role="log" aria-label="Messages de la carte" tabindex="0"></pre><div id="s-plot"><div id="s-names"></div><canvas tabindex="0" aria-label="Courbes" title="Molette : agrandir. Glisser : mesurer. Double-clic : revenir au direct."></canvas><p id="s-tip" hidden></p><div id="s-zone" hidden></div><div id="s-range"><span id="s-zoom" class="seg" hidden><button data-z="in" title="Agrandir (+)" aria-label="Agrandir">+</button><button data-z="out" title="Réduire (-)" aria-label="Réduire">−</button><button data-z="live" id="s-live" hidden>En direct</button></span><label>Largeur <input type="range" min="50" max="2000" step="50" value="300"></label><button id="s-csv">Enregistrer les mesures (.csv)</button><button id="s-rec" title="Garde les mesures sur l’ordinateur pendant des heures ou des jours"><i class="rec"></i>Mesures gardées… <b></b></button><button id="s-comp">Comparer…</button><button id="s-bell">Alertes… <b></b></button><p class="hint" id="s-none">Les nombres envoyés par la carte se dessinent ici. Exemple : Serial.print("temp:"); Serial.println(t);</p></div></div></div></div>
  <form id="s-form"><input id="s-send" placeholder="Écrire à la carte, puis Entrée" spellcheck="false" autocomplete="off"><select id="s-end" title="Ce qui est ajouté à la fin"><option value="\\n">nouvelle ligne</option><option value="">rien</option><option value="\\r">retour chariot</option><option value="\\r\\n">les deux</option></select><button>Envoyer</button></form>`;
decimals(lang === 'en' ? '.' : ',', LOC);
const curves = new Curves($<HTMLCanvasElement>('#s-plot canvas'));
let ipSeen = '', mainPort = '', listening: '' | 'on' | 'pause' = '', half = '', plotWait = 0, lines: string[] = [], pendingText = '';
const sayLine = (l: string) => ($<HTMLInputElement>('#s-time').checked ? new Date().toLocaleTimeString(LOC, { hour12: false }) + '.' + String(Date.now() % 1000).padStart(3, '0') + '  ' : '') + l;
/** What an ESP32 says when it starts: no measure there. */
const BOOT = /^(ESP-ROM|Build:|rst:|SPIWP|mode:|load:|entry |clock div|configsip|ets |Saved PC|Rebooting|ELF file|[EWIDV] \(\d+\))/;
function serialText(t: string) {
  alerts.text(Date.now());
  const all = (half + t).split(/\r?\n/);
  half = all.pop()!;
  for (const l of all) {
    hearCrash(l);
    if (!crash && !BOOT.test(l)) { const row = curves.feed(l); if (row.length) keeper.take(row); for (const [name, v] of row) alerts.value(name, v, Date.now()); }
    lines.push(sayLine(l.replace(/\x1b\[[\d;]*m/g, '')));
  }
  // the board says where it is: one click and it can be sent by Wi-Fi
  const ip = all.map((l) => /^Envoi par Wi-Fi pret : (\d+\.\d+\.\d+\.\d+)/.exec(l)?.[1]).find(Boolean);
  if (ip && ip !== '0.0.0.0' && ip !== S.ota?.address && ip !== ipSeen) (ipSeen = ip), toast('info', `Ta carte est joignable par Wi-Fi : ${ip}`, ['Utiliser'], async (v) => {
    if (!v) return;
    const o = await call('otaOf');
    S.ota = { address: ip, password: o.password || o.pass };
    void call('remember', 'ota:' + S.folder, S.ota);
    (special = 'wifi'), drawPorts();
  });
  if (lines.length > 6000) (drawn -= lines.length - 5000), (lines = lines.slice(-5000));
  if (!plotWait) plotWait = window.setTimeout(() => {
    plotWait = 0;
    drawLines();
    drawPlot();
  }, 60);
}
/* only the new lines are added; the filter changed: everything again */
let drawn = 0, errors = 0, onlyErrs = false, words: { yes: string[]; no: string[] } = { yes: [], no: [] };
const BAD = /\b(error|erreurs?|fail(ed|ure)?|échec|échoué|panic|abort(ed)?|assert|exception|brownout|Guru Meditation|Backtrace|overflow|timeout|corrupt)\b|\bE \(\d+\)|\[E\]/i, SOFT = /\b(warn(ing)?|attention|avertissement)\b|\bW \(\d+\)|\[W\]/i, NONE = /\b(erreurs?|errors?|fail(ed|ures?)?)\s*[:=]\s*0\b|\b(0|no|aucune|sans|pas d['’]) ?(erreurs?|errors?)\b/i;
const kindOf = (l: string) => (NONE.test(l) ? '' : BAD.test(l) ? 'e' : SOFT.test(l) ? 'w' : '');
const shown = (l: string, k: string) => { const t = l.toLowerCase(); return (!onlyErrs || !!k) && (!words.yes.length || words.yes.some((w) => t.includes(w))) && !words.no.some((w) => t.includes(w)); };
function drawLines(all = false) {
  const pre = $('#s-text'), f = document.createDocumentFragment();
  if (all || drawn < 0 || drawn > lines.length) (pre.textContent = ''), (drawn = Math.max(0, all ? 0 : lines.length - 2000)), (errors = 0);
  pre.querySelector('.half')?.remove();
  for (; drawn < lines.length; drawn++) {
    const l = lines[drawn], k = kindOf(l);
    if (k) errors++;
    if (!shown(l, k)) continue;
    const e = document.createElement('div');
    if (k) e.className = k;
    e.textContent = l || ' ';
    f.append(e);
  }
  if (half && !onlyErrs && shown(half, '')) { const e = document.createElement('div'); (e.className = 'half'), (e.textContent = half), f.append(e); }
  pre.append(f);
  while (pre.childElementCount > 2000) pre.firstElementChild!.remove();
  $('#s-errs b').textContent = errors ? String(errors) : '';
  if ($<HTMLInputElement>('#s-follow').checked) pre.scrollTop = pre.scrollHeight;
}
$('#s-filter').oninput = (e) => {
  const w = (e.target as HTMLInputElement).value.toLowerCase().split(/[,;]\s*|\s+/).filter((x) => x && x !== '-');
  words = { yes: w.filter((x) => x[0] !== '-'), no: w.filter((x) => x[0] === '-').map((x) => x.slice(1)) };
  drawLines(true);
};
$('#s-errs').onclick = () => { onlyErrs = !onlyErrs; $('#s-errs').setAttribute('aria-pressed', String(onlyErrs)); drawLines(true); };

/* the commands often sent: one button each */
let favs: { name: string; text: string }[] = [];
async function loadFavs() { favs = (await call('remember', 'cmds:' + S.folder)) ?? []; drawFavs(); }
function drawFavs() { $('#s-favs').innerHTML = favs.map((f, i) => `<span class="fav"><button data-i="${i}" title="Envoie « ${esc(f.text)} »">${esc(f.name)}</button><button data-del="${i}" title="Enlever ce bouton" aria-label="Enlever ${esc(f.name)}">${icon('close', 11)}</button></span>`).join(''); }
const keepFavs = () => (drawFavs(), void call('remember', 'cmds:' + S.folder, favs));
$('#s-favs').onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (b?.dataset.del) favs.splice(Number(b.dataset.del), 1), keepFavs();
  else if (b) sendText(favs[Number(b.dataset.i)].text);
};
$('#s-fav').onclick = () => {
  const now = $<HTMLInputElement>('#s-send').value || sent[sent.length - 1] || '';
  const d = modal(`<form><h2>Une commande en un clic</h2><div class="form"><label>Ce qui est envoyé<input name="t" value="${esc(now)}" maxlength="200" spellcheck="false" placeholder="LED 1"></label><label>Nom du bouton<input name="n" maxlength="24" spellcheck="false" placeholder="Allumer"></label></div><footer><button type="button" data-v="">Annuler</button><button class="main" type="submit">Ajouter</button></footer></form>`, () => {});
  $('form', d).onsubmit = (e) => { e.preventDefault(); const v = (n: string) => $<HTMLInputElement>(`[name=${n}]`, d).value.trim(); if (!v('t')) return; favs.push({ text: v('t'), name: v('n') || v('t').slice(0, 24) }); d.close(), keepFavs(); };
};

/* a crash of an ESP32: what it means, and the line of the program */
let crash: string[] | null = null, crashWait = 0;
function hearCrash(l: string) {
  if (!crash && CRASH.test(l)) crash = [];
  if (!crash) return;
  crash.push(l);
  clearTimeout(crashWait);
  if (crash.length > 400 || (crash.length > 1 && CRASH_END.test(l))) return void tellCrash();
  crashWait = window.setTimeout(tellCrash, 900); // nothing more comes
}
let crashSaid = '', crashTimes = 0;
async function tellCrash() {
  clearTimeout(crashWait);
  const text = crash?.join('\n');
  crash = null;
  if (!text) return;
  const c = await call('crash', text);
  if (!c) return;
  const key = c.title + JSON.stringify(c.steps[0] ?? ''), box = $('#s-crash'), at = c.steps[0];
  crashTimes = key === crashSaid && !box.hidden ? crashTimes + 1 : 1, crashSaid = key;
  // the program may have changed since it was sent
  await readAll();
  const lineNow = (s: { file: string; line: number }) => { const a = c.files?.[s.file], b = textOf(s.file) ?? disk.get(s.file); return a === undefined || b === undefined ? s.line : moved(diff(a.split('\n'), b.split('\n')), s.line); };
  // the cause, read in the program as it was sent; the change is offered only if the line is still the same
  const seen = c.steps.map((s: any) => ({ s, w: c.files && whyLine(c.files, s.file, s.line, c.title) })).find((x: any) => x.w), fix = seen?.w?.fix, same = fix && (textOf(fix.file) ?? disk.get(fix.file)) === c.files[fix.file];
  box.innerHTML = `${icon('warn', 20)}<div><b>${esc(c.title)}</b>${crashTimes > 1 ? ` <small>${crashTimes} fois</small>` : ''}<p>${esc(seen?.w ? seen.w.say : c.why)}</p>${at ? `<p>${c.unsure ? 'Le plus probable : ' : ''}<code>${esc((c.files?.[at.file] ?? '').split('\n')[at.line - 1]?.trim().slice(0, 90))}</code></p>` : c.id ? '<p class="hint">La ligne n’a pas pu être retrouvée.</p>' : '<p class="hint">Envoie le programme depuis Arduino IDE ++ pour que la ligne soit retrouvée.</p>'}</div>${same ? `<button class="main" data-fix>${esc(fix.label)}</button>` : ''}${at ? `<button${same ? '' : ' class="main"'} data-go="0">Voir la ligne ${lineNow(at)}</button>` : ''}${c.steps.slice(1, 4).map((s: any, i: number) => `<button data-go="${i + 1}" title="${esc(s.file)}">${esc(s.func)}, ligne ${lineNow(s)}</button>`).join('')}<button data-x title="Fermer" aria-label="Fermer">${icon('close', 14)}</button>`;
  box.hidden = false;
  box.onclick = async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.fix !== undefined && fix) {
      box.hidden = true;
      await go('code'), await openFile(fix.file), await change(fix.file, fix.edits), await saveNow();
      return void toast('info', 'Corrigé. Téléverse pour essayer.', ['Téléverser'], (v) => v && $('#c-send').click());
    }
    if (b.dataset.go === undefined) return void (box.hidden = true);
    const s = c.steps[Number(b.dataset.go)], t = textOf(s.file) ?? disk.get(s.file) ?? '';
    await jumpTo(s.file, t.split('\n').slice(0, lineNow(s) - 1).join('\n').length + (lineNow(s) > 1 ? 1 : 0));
  };
}
let namesDrawn = '';
function drawPlot() {
  const d = dark(), C = d ? COLORS : COLORS_L, key = curves.names.join('|') + [...curves.hidden] + d;
  $('#s-none').hidden = !!curves.names.length;
  if (key !== namesDrawn) (namesDrawn = key), ($('#s-names').innerHTML = curves.names.map((n, i) => `<button data-n="${esc(n)}" class="${curves.hidden.has(n) ? 'off' : ''}" title="Montrer ou cacher"><i style="background:${C[i % C.length]}"></i>${esc(n)} <b></b></button>`).join(''));
  const last = curves.rows[curves.rows.length - 1] ?? [];
  document.querySelectorAll('#s-names b').forEach((b, i) => (b.textContent = last[i] === undefined ? '' : num(last[i]!)));
  curves.width = Number($<HTMLInputElement>('#s-range input').value);
  curves.draw({ colors: C, text: d ? '#a6a6a6' : '#555', grid: d ? '#333' : '#ddd', back: d ? '#1b1b1b' : '#fff', limits: alerts.rules.list }, hover);
  drawZone();
}
$('#s-names').onclick = (e) => { const n = (e.target as HTMLElement).closest('button')?.dataset.n; if (n) curves.hidden.has(n) ? curves.hidden.delete(n) : curves.hidden.add(n), drawPlot(); };
$('#s-range input').oninput = () => (curves.live(), drawPlot());
/* looking closer: the wheel goes nearer, dragging measures, a double click comes back to the live curves */
let hover: number | undefined, dragging: number | undefined;
function drawZone() {
  const z = curves.stats(), box = $('#s-zone'), t = $('#s-tip'), C = dark() ? COLORS : COLORS_L;
  $('#s-live').hidden = !curves.view || !!curves.aside;
  $('#s-none').hidden = !!curves.names.length || !!curves.aside;
  $('#s-zoom').hidden = curves.rows.length < 3;
  box.hidden = !z && !curves.other && !curves.aside;
  const html = (curves.aside ? `<p>${icon('clock', 13)}Mesures gardées, ${esc(dates(curves.times[0], curves.times[curves.times.length - 1]))} <button data-x="back">Revenir au direct</button></p>` : '') + (curves.other ? `<p><i class="dash"></i>En pointillés : ${esc(curves.other.title)} <button data-x="other" title="Enlever la comparaison" aria-label="Enlever la comparaison">${icon('close', 12)}</button></p>` : '') + (z ? `<p><b>${secs(z.ms)}</b> · ${z.count} mesures <button data-x="near">Agrandir cette partie</button><button data-x="zone" title="Enlever la mesure" aria-label="Enlever la mesure">${icon('close', 12)}</button></p><table><tr><th></th><th>Début</th><th>Fin</th><th>Écart</th><th>Mini</th><th>Maxi</th><th>Moyenne</th></tr>${z.of.map((s) => `<tr><th><i style="background:${C[s.i % C.length]}"></i>${esc(s.name)}</th>${[s.first, s.last, s.last - s.first, s.min, s.max, s.mean].map((v) => `<td>${num(v)}</td>`).join('')}</tr>`).join('')}</table>` : '');
  if (box.dataset.h !== html) (box.dataset.h = html), (box.innerHTML = html);
  const n = hover === undefined ? -1 : Math.round(hover), r = curves.rows[n];
  t.hidden = !r;
  if (r) t.textContent = (curves.aside ? new Date(curves.times[n]).toLocaleString(LOC) + '   ' : `−${secs(curves.times[curves.times.length - 1] - curves.times[n])}   `) + curves.names.map((x, i) => (r[i] === undefined || curves.hidden.has(x) ? '' : `${x} ${num(r[i]!)}`)).filter(Boolean).join('   ');
}
{
  const cv = $('#s-plot canvas'), at = (e: PointerEvent | WheelEvent | MouseEvent) => curves.rowAt(e.clientX - cv.getBoundingClientRect().left);
  cv.addEventListener('wheel', (e) => { if (!curves.rows.length) return; e.preventDefault(); e.shiftKey ? curves.pan(Math.sign(e.deltaY || e.deltaX) * 0.15) : curves.zoom(e.deltaY > 0 ? 1.25 : 0.8, at(e)); drawPlot(); }, { passive: false });
  cv.onpointerdown = (e) => { if (e.button || !curves.rows.length) return; if (!curves.view) { const [a, b] = curves.span(); curves.show(a, b); } (dragging = at(e)), cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { hover = at(e); if (dragging !== undefined) curves.mark(dragging, hover); drawPlot(); };
  cv.onpointerup = cv.onpointercancel = () => { if (dragging !== undefined && !curves.zone && !curves.view) curves.live(); dragging = undefined; drawPlot(); };
  cv.onpointerleave = () => ((hover = undefined), drawPlot());
  cv.ondblclick = () => (curves.live(), (curves.zone = null), drawPlot());
  cv.onkeydown = (e) => {
    const k = e.key;
    if (k === '+' || k === '=') curves.zoom(0.8); else if (k === '-') curves.zoom(1.25); else if (k === 'ArrowLeft') curves.pan(-0.15); else if (k === 'ArrowRight') curves.pan(0.15); else if (k === 'End' || k === 'Escape') curves.live(), (curves.zone = null); else return;
    e.preventDefault(), e.stopPropagation(), drawPlot();
  };
}
$('#s-zoom').onclick = (e) => { const w = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.z; if (!w) return; w === 'in' ? curves.zoom(0.6) : w === 'out' ? curves.zoom(1.7) : curves.live(); drawPlot(); };
$('#s-zone').onclick = (e) => {
  const w = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.x, z = curves.zone;
  if (w === 'back') curves.back(); else if (w === 'other') curves.other = null; else if (w === 'zone') curves.zone = null; else if (w === 'near' && z) curves.show(Math.min(z.a, z.b), Math.max(z.a, z.b), ), (curves.zone = null);
  if (w) drawPlot();
};
/** Another run beside this one: the one on the screen, or one kept in a file. */
$('#s-comp').onclick = () => {
  const d = modal(`<h2>Comparer deux enregistrements</h2><p class="hint">Le premier reste en pointillés, le nouveau se dessine par-dessus.</p><div class="pick"><button data-w="now"${curves.rows.length ? '' : ' disabled'}><b>Garder les courbes de l’écran</b><small>Puis recommencer les mesures à zéro, pour comparer avec elles.</small></button><button data-w="file"><b>Ouvrir des mesures enregistrées (.csv)</b><small>Elles se mettent derrière les courbes de l’écran.</small></button></div><footer><button data-v="">Annuler</button></footer>`, () => {});
  $('.pick', d).onclick = async (e) => {
    const w = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.w;
    if (!w) return;
    let k: Kept | null = null;
    if (w === 'now') (k = curves.keep(`courbes gardées à ${new Date().toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' })}`)), curves.clear();
    else { const f = await call('openCsv'); if (!f) return; k = fromCsv(f.text, f.name); if (!k) return toast('warn', 'Ce fichier ne contient pas de mesures.'); if (!curves.rows.length) return curves.load(k), d.close(), drawPlot(); }
    (curves.other = k), d.close(), drawPlot();
  };
};
/* the alerts: a limit on a value, or a silent board */
const alerts = new Alerts((title, text) => (toast('warn', `${title}. ${text}`), void call('notify', title, text)));
setInterval(() => alerts.tick(Date.now()), 1000);
const drawBell = () => { const n = alerts.rules.list.length + Number(!!alerts.rules.quiet); $('#s-bell b').textContent = n ? String(n) : ''; $('#s-bell').classList.toggle('on', !!n); };
/* the measures kept on the disk, for days */
const keeper = new Keeper({ curves, modal, icon, show: () => { if ($('#s-body').className === 'texte') $<HTMLElement>('#s-view [data-w=deux]').click(); drawPlot(); }, listening: () => listening === 'on', listen: async (quiet) => { if (!quiet) await go('serie'); if (!listening && (!quiet || $<HTMLSelectElement>('#s-port').value)) await listen(); } });
$('#s-rec').onclick = () => void keeper.open();
async function loadAlerts() { alerts.set((await call('remember', 'alerts:' + S.folder)) ?? { ...NO_RULES, list: [] }); drawBell(); }
$('#s-bell').onclick = () => {
  const r: Rules = { list: alerts.rules.list.map((x) => ({ ...x })), quiet: alerts.rules.quiet };
  const row = (x: { name: string; op: string; value: number | string }) => `<div class="row al"><span>Prévenir si</span><input data-f="name" list="al-names" value="${esc(x.name)}" placeholder="temp" aria-label="Nom de la valeur" spellcheck="false"><select data-f="op" aria-label="Sens"><option value=">"${x.op === '>' ? ' selected' : ''}>dépasse</option><option value="<"${x.op === '<' ? ' selected' : ''}>est sous</option></select><input data-f="value" inputmode="decimal" value="${esc(String(x.value).replace('.', ','))}" aria-label="Limite"><button type="button" data-del title="Enlever" aria-label="Enlever">${icon('close', 13)}</button></div>`;
  const d = modal(`<form><h2>Alertes</h2><p class="hint">Pendant l’écoute, un message apparaît, et une notification Windows si tu es dans une autre fenêtre. La limite se dessine sur la courbe.</p><datalist id="al-names">${curves.names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist><div id="al-list">${r.list.map(row).join('')}</div><div class="row"><button type="button" data-add>${icon('plus', 15)}Ajouter une limite</button></div>
    <label class="big"><input type="checkbox" id="al-q"${r.quiet ? ' checked' : ''}><span><b>Prévenir si la carte ne dit plus rien</b> pendant <input id="al-s" inputmode="numeric" value="${r.quiet || 10}" aria-label="Secondes"> secondes.</span></label><footer><button type="button" data-v="">Annuler</button><button class="main" type="submit">Enregistrer</button></footer></form>`, () => {});
  const list = $('#al-list', d), add = () => { list.insertAdjacentHTML('beforeend', row({ name: curves.names[0] ?? '', op: '>', value: '' })); $<HTMLInputElement>('.al:last-child [data-f=value]', list).focus(); };
  if (!r.list.length) add();
  d.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b?.hasAttribute('data-add')) add(); else if (b?.hasAttribute('data-del')) b.closest('.al')!.remove(); });
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const out: Rules = { list: [], quiet: $<HTMLInputElement>('#al-q', d).checked ? Math.max(2, Math.min(3600, Number($<HTMLInputElement>('#al-s', d).value) || 10)) : 0 };
    for (const x of list.querySelectorAll<HTMLElement>('.al')) {
      const v = (f: string) => $<HTMLInputElement>(`[data-f=${f}]`, x).value.trim(), value = Number(v('value').replace(',', '.'));
      if (!v('value')) continue;
      if (!v('name') || Number.isNaN(value)) return void $<HTMLInputElement>(`[data-f=${v('name') ? 'value' : 'name'}]`, x).focus();
      out.list.push({ name: v('name'), op: v('op') as '>', value });
    }
    alerts.set(out), void call('remember', 'alerts:' + S.folder, out), drawBell(), drawPlot(), d.close();
  };
};
new ResizeObserver(drawPlot).observe($('#s-plot'));
function drawSerial(state: typeof listening) {
  if ((state === 'on') !== (listening === 'on')) alerts.begin(state === 'on' ? Date.now() : 0);
  listening = state;
  $('#s-go').innerHTML = state ? `${icon('stop', 16)}Arrêter` : `${icon('play', 16)}Écouter`;
  $('#s-go').classList.toggle('main', !state);
  $('#rail [data-page=serie]').classList.toggle('live', state === 'on');
}
async function listen() {
  const p = $<HTMLSelectElement>('#s-port').value;
  if (!p) return toast('warn', 'Aucune carte trouvée : branche-la en USB.');
  if (mainPort && mainPort !== p && listening) await call('monitorStop', mainPort);
  sides.get(p)?.close();
  mainPort = p;
  await call('monitor', p, Number($<HTMLSelectElement>('#s-baud').value));
}
/* the other boards, side by side: their text only */
const sides = new Map<string, { hear(d: any): void; close(): void }>();
function side() {
  const free = S.ports.filter((p) => !(listening && p.address === mainPort) && !sides.has(p.address)), p = free.find((x) => x.address !== portNow()) ?? free[0];
  if (!p) return toast('info', 'Toutes les cartes branchées sont déjà écoutées.');
  const e = document.createElement('section'), at = p.address;
  let text = '', wait = 0, live = '';
  e.className = 'side';
  e.innerHTML = `<header><i></i><b title="${esc(portText(p))}">${esc(portText(p))}</b><select title="Vitesse">${$('#s-baud').innerHTML}</select><button data-x="clear" title="Effacer">${icon('eraser', 14)}</button><button data-x="close" title="Fermer">${icon('close', 14)}</button></header><pre tabindex="0"></pre><form><input placeholder="Écrire à ${esc(at)}" spellcheck="false" autocomplete="off"></form>`;
  $('#s-all').append(e);
  const baud = $<HTMLSelectElement>('select', e), pre = $('pre', e), go = () => call('monitor', at, Number(baud.value));
  baud.value = $<HTMLSelectElement>('#s-baud').value;
  baud.onchange = () => void go();
  const close = () => (sides.delete(at), e.remove(), live && void call('monitorStop', at), drawPlot());
  $('header', e).onclick = (x) => { const w = (x.target as HTMLElement).closest('button')?.dataset.x; if (w === 'close') close(); else if (w) (text = ''), (pre.textContent = ''); };
  $('form', e).onsubmit = (x) => { x.preventDefault(); const i = $<HTMLInputElement>('input', e); void call('monitorSend', at, i.value + '\n'), (i.value = ''); };
  sides.set(at, { close, hear: (d) => {
    if (d.text === undefined) { live = d.state === 'off' ? '' : d.state; e.classList.toggle('live', live === 'on'); if (d.error) toast('error', `${at} : ${d.error}`); return; }
    text = (text + d.text.replace(/\r/g, '')).slice(-80000);
    if (!wait) wait = window.setTimeout(() => { wait = 0; const low = pre.scrollHeight - pre.scrollTop - pre.clientHeight < 40; pre.textContent = text; if (low) pre.scrollTop = pre.scrollHeight; }, 60);
  } });
  void go();
}
$('#s-more').onclick = side;
$('#s-go').onclick = () => (listening ? void call('monitorStop', mainPort) : void listen());
$('#s-baud').onchange = () => void (listening && listen());
$('#s-port').onchange = (e) => ((picked = portWanted = (e.target as HTMLSelectElement).value), drawPorts(), listening && void listen());
$('#s-view').onclick = (e) => { const w = (e.target as HTMLElement).dataset.w; if (!w) return; $('#s-body').className = w; $('#s-view').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.w === w)); drawPlot(); };
$('#s-clear').onclick = () => ((lines = []), (half = ''), curves.clear(), drawLines(true), ($('#s-crash').hidden = true), drawPlot());
$('#s-save').onclick = () => void call('saveText', 'moniteur.txt', lines.join('\r\n'));
$('#s-csv').onclick = () => void call('saveText', 'mesures.csv', toCsv(curves));
function sendText(t: string): boolean {
  if (!listening) return toast('warn', 'Clique d’abord sur « Écouter ».'), false;
  void call('monitorSend', mainPort, t + $<HTMLSelectElement>('#s-end').value.replace(/\\n/g, '\n').replace(/\\r/g, '\r'));
  return true;
}
const sent: string[] = [];
let sentAt = 0;
$('#s-form').onsubmit = (e) => {
  e.preventDefault();
  const i = $<HTMLInputElement>('#s-send');
  if (!sendText(i.value)) return;
  if (i.value) sent.push(i.value), (sentAt = sent.length);
  i.value = '';
};
$('#s-send').onkeydown = (e) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (d && sent.length) (sentAt = Math.max(0, Math.min(sent.length, sentAt + d))), (($('#s-send') as HTMLInputElement).value = sent[sentAt] ?? ''), e.preventDefault(); };

/* ---------- boards ---------- */
$('#p-cartes').innerHTML = `<div class="page"><h1>Cartes</h1><p>Chaque famille de cartes s’installe une fois. Il faut Internet pendant l’installation, plus ensuite. Uno, Nano et Mega sont déjà dans l’appli.</p><div class="row"><input id="k-find" placeholder="Chercher une carte : Uno, ESP32, Pico…" spellcheck="false"><button id="k-new">${icon('sync', 15)}Actualiser la liste</button></div><div id="k-list"></div></div>`;
let cards: Card[] | null = null;
const cardNow = new Map<string, { text: string; percent: number | null }>(), cardSizes = new Map<string, string>();
/** The installation that is going on: the same card as an upload. It stays on the page while the list is drawn again. */
const instCard = new SendCard(document, (x) => x), INST = { list: 'Liste', download: 'Télécharger', unpack: 'Installer', ready: 'Vérifier' };
let instId = '', instVersion = '';
instCard.act = (a) => { if (a === 'stop') void call('cardStop'); else if (instId) void runCard('install', instId, instVersion); };
const sizeText = (n: number) => (n >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' Go' : Math.max(1, Math.round(n / 1e6)) + ' Mo');
/** What the usual families would download, said before the click. */
async function loadSizes() {
  for (const c of cards ?? []) if (c.id in STARS && !c.installed && !cardSizes.has(c.id)) {
    const s = await call('cardSize', c.id, c.latest);
    if (s?.total) cardSizes.set(c.id, `${sizeText(s.total - s.have)} à télécharger${s.have > 1e6 ? ` (${sizeText(s.have)} déjà là)` : ''}, une seule fois`), drawCards();
  }
}
const STARS: Record<string, string> = { 'arduino:avr': 'Uno, Nano, Mega : à installer en premier', 'esp32:esp32': 'ESP32, ESP32-S3, ESP32-C3', 'esp8266:esp8266': 'ESP8266, NodeMCU, Wemos D1' };
async function loadCards(refresh: boolean) {
  $('#k-list').innerHTML = `<p class="wait"><span class="spin"></span>${refresh ? 'Téléchargement de la liste…' : 'Lecture de la liste…'}</p>`;
  let r = await call('cards', refresh);
  if (!refresh && !r.items.length) r = await call('cards', true);
  cards = r.items;
  if (r.error) toast('error', r.error);
  drawCards();
  void loadSizes();
}
function drawCards() {
  const q = $<HTMLInputElement>('#k-find').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const list = (cards ?? []).filter((c) => !q || (c.name + c.id + c.by + c.boards.join(' ')).toLowerCase().includes(q)).sort((a, b) => Number(b.id === instId && instCard.state !== 'idle') - Number(a.id === instId && instCard.state !== 'idle') || Number(!!b.installed) - Number(!!a.installed) || Number(/DEPRECATED/i.test(a.name)) - Number(/DEPRECATED/i.test(b.name)) || Number(b.id in STARS) - Number(a.id in STARS));
  const held = instCard.state !== 'idle' && instId;
  $('#k-list').innerHTML = list.slice(0, 60).map((c) => {
    const w = cardNow.get(c.id), newer = c.installed && c.installed !== c.latest, hit = q ? c.boards.filter((b) => b.toLowerCase().includes(q)) : [];
    const shown = [...hit, ...c.boards.filter((b) => !hit.includes(b))].slice(0, 6);
    return `<article class="${c.installed ? 'in' : ''}" data-id="${esc(c.id)}"><div><h2>${esc(c.name)} ${c.installed ? `<em>${icon('check', 13)} ${esc(c.installed)}</em>` : ''}</h2><p>${esc(STARS[c.id] ?? '')}${STARS[c.id] ? '<br>' : ''}<small>${esc(shown.join(', '))}${c.boards.length > shown.length ? ` et ${c.boards.length - shown.length} autres` : ''} · par ${esc(c.by)}</small>${!c.installed && cardSizes.has(c.id) ? `<br><small>${icon('download', 12)} ${esc(cardSizes.get(c.id))}</small>` : ''}</p></div>
      <div class="act">${held === c.id && instCard.state === 'going' ? '' : w ? `<div class="prog"><span>${esc(w.text)}${w.percent === null ? '…' : ` ${Math.round(w.percent)} %`}</span><div class="bar"><i style="width:${w.percent ?? 100}%"${w.percent === null ? ' class="any"' : ''}></i></div></div>` : `<select title="Version">${c.versions.map((v) => `<option${v === (newer ? c.latest : c.installed || c.latest) ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select><button data-k="install" class="${!c.installed || newer ? 'main' : ''}"${cardNow.size ? ' disabled' : ''}>${!c.installed ? 'Installer' : newer ? 'Mettre à jour' : 'Changer'}</button>${c.installed ? `<button data-k="uninstall"${cardNow.size ? ' disabled' : ''}>Supprimer</button>` : ''}`}</div>${held === c.id ? '<div class="inst"></div>' : ''}</article>`;
  }).join('') || '<p>Aucune carte trouvée. Pour une carte moins courante, ajoute son adresse dans les Réglages.</p>';
  $('#k-list').querySelector('.inst')?.append(instCard.el);
}
$('#k-find').oninput = drawCards;
$('#k-new').onclick = () => void loadCards(true);
async function runCard(op: 'install' | 'uninstall', id: string, version?: string): Promise<boolean> {
  const c = cards?.find((x) => x.id === id);
  if (op === 'install') version ||= c?.latest;
  const big = op === 'install' && !!version;
  if (big) {
    (instId = id), (instVersion = version!), cardSizes.delete(id);
    instCard.start();
    $('#p-cartes').scrollTo({ top: 0, behavior: 'smooth' });
    instCard.show({ step: 'build', steps: 1, percent: null, left: null, files: 0, phase: 'list', phases: Object.keys(INST), names: INST, say: 'Je prépare l’installation', right: '' });
  }
  cardNow.set(id, { text: op === 'install' ? 'Préparation' : 'Suppression', percent: null });
  drawCards();
  try {
    const r = await call('card', op, id, version);
    if (big) instCard.finish(r.ok || (r.stopped ? 'off' : false), r.ok ? `${c?.name ?? 'La carte'} : c’est installé` : r.stopped ? 'Installation arrêtée' : r.network ? 'Internet ne répond pas' : 'L’installation a échoué', r.ok ? 'Branche ta carte : l’appli la reconnaît toute seule.' : r.stopped ? 'Ce qui est déjà téléchargé est gardé.' : r.text, r.ok ? undefined : { again: true, label: 'Reprendre' });
    else if (!r.ok) toast('error', `${op === 'install' ? 'Installation' : 'Suppression'} impossible : ${r.text}`);
    return r.ok;
  } finally {
    cardNow.delete(id);
    boardList = null;
    void loadBoards();
    cards = (await call('cards', false)).items;
    drawCards();
    void loadSizes();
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
  const local = await call('offline');
  const d = modal(`<h2>Bienvenue dans Arduino IDE ++</h2><p>Coche tes cartes : elles s’installent une seule fois.${local ? '' : ' Il faut Internet.'}</p>
    <label class="big"><input type="checkbox" value="arduino:avr" checked><span><b>Arduino</b> Uno, Nano, Mega. Nécessaire aussi pour la simulation.${local ? ' Déjà dans l’appli : pas besoin d’Internet.' : ''}</span></label>
    <label class="big"><input type="checkbox" value="esp32:esp32"><span><b>ESP32</b> ESP32, S3, C3. Gros téléchargement : tu peux continuer à utiliser l’appli pendant ce temps.</span></label>
    <label class="big"><input type="checkbox" value="esp8266:esp8266"><span><b>ESP8266</b> NodeMCU, Wemos D1</span></label>
    <footer><button data-v="non">Plus tard</button><button class="main" data-v="oui">Installer</button></footer>`, async (v) => {
    void call('remember', 'welcomed', true);
    if (v !== 'oui') return;
    await go('cartes');
    if (!cards) await loadCards(want.some((id) => id !== 'arduino:avr') || !local);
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
    <h2>Langue</h2><label class="line">Langue de l’appli <select id="g-lang" aria-label="Langue de l’appli"><option value="fr"${lang === 'fr' ? ' selected' : ''}>Français</option><option value="en"${lang === 'en' ? ' selected' : ''}>English</option></select></label>
    <p class="hint">Toute l’appli change : blocs, code, aide, messages. Le code que tu écris ne change pas.</p>
    <h2>Taille de l’appli</h2><div id="g-size"><div class="seg" role="radiogroup" aria-label="Taille de l’appli">${SIZES.map((k) => `<button data-zoom="${k}" role="radio" aria-checked="${k === zoomNow()}">${Math.round(k * 100)} %</button>`).join('')}</div></div>
    <p class="hint">Textes, boutons, blocs et fenêtres grandissent ensemble. Partout : Ctrl et + ou −, Ctrl+0 pour revenir à 100 %.</p>
    <h2>Éditeur C++</h2>${box('liveCheck', '<b>Chercher les erreurs pendant que je tape</b> Pour les cartes Uno, Nano et Mega.')}${box('tellEnd', '<b>Me prévenir quand l’envoi est fini</b> Une notification de Windows, seulement si tu es dans une autre fenêtre.')}${box('prepare', '<b>Préparer la compilation pendant que je tape</b> Pour les ESP32 et les autres grosses cartes : dès que tu fais une pause, l’appli compile doucement en arrière-plan. L’envoi démarre ensuite presque tout de suite.')}
    ${box('ghost', '<b>Montrer la suite probable en gris</b> Tab l’accepte, Ctrl+→ prend un seul mot. Tout se passe sur ton ordinateur.')}${box('formatType', '<b>Mettre en forme pendant que je tape</b> Les espaces, les décalages et les accolades, à chaque Entrée.')}${box('formatPaste', '<b>Mettre en forme ce que je colle</b> Enlève aussi les numéros de ligne copiés d’une page web.')}${box('formatSave', '<b>Mettre en forme quand j’enregistre (Ctrl+S)</b>')}
    ${box('tuner', '<b>Régler d’un clic</b> Un clic sur un nombre montre un curseur, sur une couleur un nuancier, sur une broche la carte.')}${box('liveVals', '<b>Montrer les valeurs pendant la simulation</b> Au bout de chaque ligne ; la ligne en cours est éclairée.')}${box('uses', '<b>Au survol d’un nom, éclairer tous les endroits où il est</b>')}${box('lineErrors', '<b>Écrire les erreurs au bout de la ligne</b> Avec le bouton « Réparer » quand c’est possible.')}${box('quickCheck', '<b>Chercher les erreurs évidentes sans compiler</b> Point-virgule oublié, parenthèse, faute de frappe : une demi-seconde après la dernière touche, sur toutes les cartes.')}${box('selBar', '<b>Proposer des transformations quand je choisis des lignes</b> Aussi avec un clic droit ou Alt+Entrée.')}${box('minimap', '<b>Montrer la miniature du programme à droite</b>')}
    <h2>Allure du code</h2><div id="g-look"><div id="g-cards" role="radiogroup" aria-label="Couleurs">${LOOKS.filter((l) => l.dark === dark()).map((l) => `<button data-look="${l.id}" role="radio" aria-checked="${l.id === styleOf(s, dark()).look}" style="${l.bg ? `background:${l.bg};` : ''}color:${l.fg}"><span><i style="color:${l.key}">if</i> (<i style="color:${l.fn}">lu</i> &gt; <i style="color:${l.num}">9</i>) <i style="color:${l.str}">"ok"</i></span><b>${l.name}</b></button>`).join('')}</div><div id="g-show"></div></div>
    <p class="hint">Ces couleurs vont avec le thème ${dark() ? 'sombre' : 'clair'} de l’appli ; l’autre a les siennes.</p>
    <label class="line">Police <select data-s="codeFont">${FONTS.map(([id, n]) => `<option value="${id}"${id === (s.codeFont ?? '') ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="line">Taille du texte <input type="range" data-s="fontSize" min="10" max="28" value="${s.fontSize}"><output>${s.fontSize}</output></label>
    <label class="line">Espace entre les lignes <input type="range" data-s="codeLine" min="1.2" max="2.2" step="0.05" value="${s.codeLine}"><output>${String(s.codeLine).replace('.', ',')}</output></label>
    ${box('codeJoined', '<b>Lier les signes</b> « != », « >= » et « -> » deviennent un seul dessin, avec JetBrains Mono, Fira Code et Cascadia Code.')}
    <h2>Écriture</h2>${box('glide', '<b>Curseur et défilement doux</b> Le curseur glisse d’une place à l’autre.')}${box('braces', '<b>Accolades et parenthèses en couleur</b> Une couleur par niveau.')}${box('guides', '<b>Repères de décalage</b> Un trait fin par niveau.')}${box('zenDim', '<b>Mode concentration : mettre en avant la fonction en cours</b> Le reste du programme s’estompe (F11).')}
    <p class="hint">Plusieurs curseurs : Alt+clic en ajoute un, Alt+glisser choisit une colonne, Ctrl+D prend le même mot plus loin, Ctrl+Maj+L les prend tous, Échap revient à un seul.</p>
    <h2>Animations</h2><div id="g-anim"><div class="seg" role="radiogroup" aria-label="Animations">${LEVELS.map((n, i) => `<button data-anim="${i}" role="radio" aria-checked="${i === chosen()}">${n}</button>`).join('')}</div><div id="g-demo" aria-hidden="true"><i class="d-btn">${icon('gear', 15)}</i><div class="d-win"><b></b><s></s><s></s></div></div></div>
    <p class="hint">${asked() ? 'Windows demande de réduire les animations : elles restent éteintes. Pour les revoir : Paramètres de Windows, Accessibilité, Effets visuels.' : 'Boutons, menus, fenêtres et pages, partout dans l’appli. « Aucune » convient aussi à un ordinateur lent.'}</p>
    <h2>Compilation</h2><label class="line">Avertissements du compilateur <select data-s="warnings">${[['none', 'Aucun'], ['default', 'Les plus utiles'], ['more', 'Plus'], ['all', 'Tous']].map(([v, n]) => `<option value="${v}"${v === s.warnings ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <p class="hint">Un avertissement n’empêche pas le programme de marcher, mais montre souvent un oubli.</p>
    ${box('verbose', '<b>Messages détaillés pendant la compilation</b> Toutes les commandes du compilateur, dans la sortie sous le code.')}${box('verboseSend', '<b>Messages détaillés pendant l’envoi</b> Utile pour comprendre un envoi qui échoue.')}
    <h2>Projets</h2><label class="line">Dossier des projets <input data-s="projects" value="${esc(s.projects)}" placeholder="Documents/Arduino IDE ++" readonly><button id="g-dir">Changer…</button></label>
    ${box('newSketchAtStart', '<b>Ouvrir ce que je choisis dans l’accueil comme nouveau projet</b> Sinon, dans le dernier projet ouvert.')}
    <h2>Cartes</h2><label class="col">Adresses des autres cartes, une par ligne<textarea data-s="urls" rows="4" spellcheck="false">${esc(s.urls.join('\n'))}</textarea></label>
    <h2>Appli</h2>${box('autoUpdate', '<b>Chercher une nouvelle version au démarrage</b>')}
    <p>Version ${esc(S.version)} <button id="g-up">Chercher une mise à jour</button> <button id="g-rep">Signaler un problème</button> <button id="g-lic">Projet sur GitHub</button></p>
    <p class="hint">La compilation et l’envoi utilisent arduino-cli, un programme libre d’Arduino (licence GPL 3), livré à côté de l’appli. Ses cartes et ses bibliothèques sont partagées avec l’Arduino IDE.</p></div>`;
  sample(styleOf(s, dark()));
  $('#g-up').onclick = () => void call('update');
  $('#g-rep').onclick = () => tool('report');
  $('#g-lic').onclick = () => void call('link', 'https://github.com/Pierro0871/Arduino-IDE-');
  $('#g-dir').onclick = async () => { const d = await call('pickFolder'); if (d) set('projects', d), drawSettings(); };
}
/** The example of the animations: a window that comes out of its button. */
function animDemo() {
  const w = $('#g-demo .d-win'), b = $('#g-demo .d-btn');
  if (!w || !b) return;
  w.getAnimations().forEach((a) => a.cancel());
  move(b, [{ scale: '.9' }, { scale: '1.08', offset: 0.5 }, { scale: '1' }], 320);
  move(w, [{ opacity: 0, translate: '-118px 0', scale: '.15' }, { opacity: 1, translate: '0 0', scale: '1' }], 420);
}
$('#p-reglages').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-zoom]'); if (b) void resize(Number(b.dataset.zoom)); });
$('#p-reglages').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-anim]');
  if (!b) return;
  let p = {};
  try { p = JSON.parse(localStorage.getItem('blocs-prefs') ?? '{}'); } catch { /* unreadable: written again */ }
  localStorage.setItem('blocs-prefs', JSON.stringify({ ...p, motion: Number(b.dataset.anim) })); // the blocks hear it
  setLevel(), $('#g-anim').querySelectorAll('[data-anim]').forEach((x) => x.setAttribute('aria-checked', String(x === b))), animDemo();
});
function set(k: string, v: unknown) { S.settings[k] = v; void call('set', k, v); if (/^(code|fontSize|glide|braces|guides|zenDim)/.test(k)) dressAll(); if (k === 'urls') cards = null; }
function dressAll() { const s = styleOf(S.settings, dark()); tint(document.documentElement, s, dark()); for (const v of [ed, ed2]) if (v) restyle(v, dark(), s); for (const o of outs.values()) tint(o.w.document.documentElement, s, dark()); }
let exampleEd: EditorView | undefined;
const SAMPLE = 'const int LED = 9; // la rouge\n\nvoid loop() {\n  int lu = analogRead(A0);\n  if (lu >= 512 && lu != 600) {\n    digitalWrite(LED, HIGH);\n    Serial.println("Il fait clair");\n  }\n}';
/** The example that follows each choice at once. */
function sample(st: Style) {
  const at = $('#g-show');
  if (!at) return;
  const state = EditorState.create({ doc: SAMPLE, extensions: [EditorView.contentAttributes.of({ 'aria-label': 'Exemple de programme' }), lineNumbers(), cpp(), looksOf(st, dark()), ease({ ...easy, focus: () => false }), EditorState.readOnly.of(true), EditorView.editable.of(false)] });
  if (exampleEd?.dom.parentElement === at) exampleEd.setState(state); else exampleEd?.destroy(), (exampleEd = new EditorView({ state, parent: at }));
}
const lookKey = () => (dark() ? 'codeDark' : 'codeLight');
$('#p-reglages').addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-look]'); if (b) sample({ ...styleOf(S.settings, dark()), look: b.dataset.look! }); });
$('#p-reglages').addEventListener('pointerout', (e) => { if ((e.target as HTMLElement).closest('[data-look]')) sample(styleOf(S.settings, dark())); });
$('#p-reglages').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-look]');
  if (b) set(lookKey(), b.dataset.look), $('#g-cards').querySelectorAll('[data-look]').forEach((x) => x.setAttribute('aria-checked', String(x === b))), sample(styleOf(S.settings, dark()));
});
// while the slider moves: the example only; the setting is written when it stops
$('#p-reglages').oninput = (e) => { const i = e.target as HTMLInputElement; if (i.type !== 'range') return; i.nextElementSibling!.textContent = i.value.replace('.', ','); sample(styleOf({ ...S.settings, [i.dataset.s!]: Number(i.value) }, dark())); };
$('#p-reglages').onchange = (e) => {
  const i = e.target as HTMLInputElement, k = i.dataset.s;
  if (!k) return;
  set(k, i.type === 'checkbox' ? i.checked : i.type === 'range' ? Number(i.value) : k === 'urls' ? i.value.split(/\s+/).filter(Boolean) : i.value);
  sample(styleOf(S.settings, dark()));
};

/* ---------- « Mode concentration » ---------- */
async function setZen(on = !zen) {
  if (on && outs.has('code')) return toast('info', 'Le code est dans sa propre fenêtre : agrandis-la.');
  if (on && !seen('code')) await go('code');
  zen = on;
  document.body.classList.toggle('zen', on), $('#p-code').classList.add('quiet');
  void call('fullScreen', on), dressAll(), ed?.focus();
  if (on) toast('info', 'Mode concentration. Les boutons reviennent quand la souris touche le haut de l’écran. F11 pour sortir.');
  setTimeout(() => ed?.dispatch({ effects: EditorView.scrollIntoView(ed.state.selection.main.head, { y: 'center' }) }), 350);
}
document.addEventListener('mousemove', (e) => { if (!zen) return; const p = $('#p-code'), on = p.classList.contains('top'); if (!on && e.clientY < 8) p.classList.add('top'); else if (on && e.clientY > $('#c-head').getBoundingClientRect().bottom + 30 && !$('#menu')) p.classList.remove('top'); });
$('#c-zen').onclick = () => void setZen();

/* ---------- theme: the one chosen in the blocks ---------- */
let dressed = false; // the colours of the code are set once, even when the theme does not change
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
  document.body.classList.toggle('nomap', !S.settings?.minimap);
  if (dark() !== light && (dressed || !S.settings)) return;
  dressed = !!S.settings;
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  frames.forEach(dress);
  dressAll();
  if (pageNow() === 'reglages') drawSettings();
  drawPlot();
}
window.addEventListener('storage', () => setTimeout(themeNow, 50));

/* ---------- from one area to the next: F6 ---------- */
const inFrame = () => (pageNow() === 'blocs' || pageNow() === 'biblio' ? $<HTMLIFrameElement>(`#p-${pageNow()} iframe`) : null);
initKeyNav({
  areas: () => ['#rail', ...(inFrame() ? [] : [`#p-${pageNow()} > .tools`, '#c-head', '#c-side', '#c-ed .cm-content', '#c-ed2 .cm-content', '#c-out', '#s-find', '#s-all', '#s-form', ...(/code|serie/.test(pageNow()) ? [] : [`#p-${pageNow()}`])])],
  out: (d) => {
    const f = inFrame();
    if (!f || (d < 0 && pageNow() === 'biblio')) return false;
    f.focus(), f.contentWindow?.postMessage({ type: 'zone', d }, '*');
    return true;
  },
  top: () => (document.querySelector('dialog[open]') as HTMLElement | null),
  lines: '#c-side li[data-at]',
});
initNames((x) => x); // in French: the page is translated after
slides($('#c-split'), 'Hauteur de la sortie', false, (d) => $('#p-code').style.setProperty('--out', Math.max(90, Math.min(innerHeight * 0.7, $('#c-out').offsetHeight - d)) + 'px'));

/* ---------- the size of everything ---------- */
const SIZES = [1, 1.1, 1.25, 1.5, 1.75, 2];
const prefsNow = () => { try { return JSON.parse(localStorage.getItem('blocs-prefs') ?? '{}'); } catch { return {}; } };
const zoomNow = (): number => prefsNow().zoom ?? 1;
async function resize(k: number) {
  localStorage.setItem('blocs-prefs', JSON.stringify({ ...prefsNow(), zoom: k, size: undefined })); // the blocks read it too
  await call('size', k);
  if (pageNow() === 'reglages') $('#g-size').querySelectorAll<HTMLElement>('[data-zoom]').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.zoom) === k)));
  $('.zoomed')?.remove();
  const n = document.createElement('div');
  n.className = 'zoomed', n.setAttribute('role', 'status'), (n.textContent = Math.round(k * 100) + ' %');
  document.body.append(n), setTimeout(() => n.remove(), 1200);
  setTimeout(drawPlot, 60);
}
const sizeStep = (d: number) => { const now = zoomNow(), l = d > 0 ? SIZES.filter((x) => x > now + 0.01) : SIZES.filter((x) => x < now - 0.01).reverse(); if (d === 0) void resize(1); else if (l.length) void resize(l[0]); };
// the size that only the blocks had becomes the one of the whole app
if (prefsNow().size > 1 && !prefsNow().zoom) void resize(prefsNow().size >= 1.4 ? 1.5 : 1.25);

/* ---------- state bar, keys, files dropped ---------- */
$('#bar').innerHTML = `<span id="b-name"></span><span id="b-work"></span><span class="fill"></span><span id="b-port"></span>`;
function keys(e: KeyboardEvent) {
  if (e.key === 'Escape' && $('#menu')) return void (e.preventDefault(), e.stopPropagation(), $('#menu').remove());
  const page = outOf(e)?.page ?? pageNow();
  if (e.key === 'F11' && !outOf(e) && !(page === 'code' && debugging())) return void (e.preventDefault(), e.stopPropagation(), setZen());
  if (page === 'code' && e.altKey && !e.ctrlKey && /^Arrow(Left|Right)$/.test(e.key) && !$('dialog')) return void (e.preventDefault(), e.stopPropagation(), walk(e.key === 'ArrowLeft' ? -1 : 1));
  if (page === 'code' && !e.ctrlKey && !e.altKey && !$('dialog') && debugKey(e)) return void (e.preventDefault(), e.stopPropagation());
  if (page === 'code' && e.altKey && !e.ctrlKey && e.key === 'Enter' && ed?.hasFocus) { const c = ed.coordsAtPos(ed.state.selection.main.head); return e.preventDefault(), e.stopPropagation(), c ? codeMenu(ed, c.left, c.bottom + 4) : undefined; }
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(), n = /^Digit([1-6])$/.exec(e.code)?.[1], stop = () => (e.preventDefault(), e.stopPropagation());
  if (k === '+' || k === '=' || e.code === 'NumpadAdd') return stop(), sizeStep(1);
  if (k === '-' || e.code === 'NumpadSubtract' || (e.code === 'Digit6' && k === '-')) return stop(), sizeStep(-1);
  if (e.code === 'Digit0' || e.code === 'Numpad0') return stop(), sizeStep(0);
  if (n) return stop(), void go(PAGES[Number(n) - 1][0]);
  if (e.shiftKey && k === 'o' && page === 'code') return stop(), void functions();
  if (e.shiftKey && page === 'code' && k === 'h' && !$('dialog')) return stop(), $('#c-past').click();
  if (e.shiftKey && page === 'code' && (k === 'e' || k === 'p') && !$('dialog')) return stop(), showSide(k === 'e' ? 'why' : 'plan', true);
  if (e.shiftKey) return k === 'f' ? (stop(), void ($('dialog') || search())) : undefined;
  if (k === 'e' && !$('dialog')) return stop(), void saveNow().then(examples);
  if (k === 'n') stop(), void menu('new');
  else if (k === 'o') stop(), void menu('open');
  else if (page !== 'code') return;
  else if (k === 'r') stop(), void verify();
  else if (k === 'u') stop(), void verify(false, true);
  else if (k === 't') stop(), tidyNow();

  else if (k === 's') stop(), S.settings.formatSave && page === 'code' && tidyNow(), void saveNow().then(() => toast('info', 'Enregistré'));
}
document.addEventListener('keydown', keys);
$('#rail').addEventListener('click', (e) => { const p = (e.target as HTMLElement).closest<HTMLElement>('[data-page]')?.dataset.page as Page; if (p) void go(p); });
document.addEventListener('dragover', (e) => e.preventDefault());
const dropped = (e: DragEvent) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) void call('openPath', studio.pathOf(f)); };
document.addEventListener('drop', dropped);

/* ---------- what the app tells ---------- */
studio.on((kind, d) => {
  if (kind === 'filesAt') return filesAt(d);
  if (kind === 'project') {
    begun = Date.now();
    Object.assign(S, d);
    document.title = `${S.name} — Arduino IDE ++`;
    $('#b-name').textContent = S.name;
    for (const f of frames.values()) f.remove();
    (beside = false), $('#pages').classList.remove('beside', 'closing'), outs.forEach((o) => (o.w.document.title = o.w.document.title.replace(/— .*$/, '— ' + S.name))), (askedOf = ''), ed2?.destroy(), (ed2 = undefined), (cur2 = ''), $('#c-ed2').hidden = true, (trail.length = trailAt = 0), (sentNow = undefined), void loadSent(), void loadFavs(), void loadAlerts(), ($('#s-crash').hidden = true), frames.clear(), states.clear(), saved.clear(), disk.clear(), marks.clear(), (special = ''), (stopLine = null), sides.forEach((x) => x.close()), listening && drawSerial(''), ($('#c-dbg').hidden = true), (cur = ''), (incl = ''), clearTimeout(saveTimer), clearTimeout(checkTimer);
    $('#c-list').innerHTML = $('#c-text').textContent = '';
    $('#c-sum').textContent = 'Sortie';
    $('#c-out').className = '';
    if (boardList) void loadBoards();
    // a program written by hand opens on its code
    if (seen('code')) setTimeout(() => seen('code') && void openCode(), 0);
    else if (page === 'blocs') setTimeout(() => page === 'blocs' && !frames.size && void go('code'), 1500);
    // … with its assembly beside, made from it
    if (!S.blocks) { const at = begun; setTimeout(() => begun === at && void showAssembly(), 1800); }
    // the editor is made while nothing happens: the first visit to the code does not wait for it
    const mine = begun;
    setTimeout(() => requestIdleCallback(() => { if (!ed && begun === mine && !seen('code')) void openFile(S.files.find((f) => CPP.test(f)) ?? ''); }), 2500);
  } else if (kind === 'view') {
    showView(d.view);
    const f = frames.get(d.view)!;
    f.addEventListener('load', () => (adopt(f), d.view !== 'blocsArduino' && f.contentDocument && speakIn(f.contentDocument)));
    if (page !== PLACE[d.view] && !late(d.view)) void go(PLACE[d.view]);
  } else if (kind === 'viewClosed') frames.get(d.view)?.remove(), frames.delete(d.view);
  else if (kind === 'toView') sendTo(d.view, d.msg);
  else if (kind === 'reveal') PLACE[d.view] !== page && !late(d.view) && void go(PLACE[d.view]);
  else if (kind === 'go') void go(d.page);
  else if (kind === 'showCode') void go('code').then(() => S.blocks || showAssembly());
  else if (kind === 'sent') void loadSent();
  else if (kind === 'fileChanged') { if (cur2 === d.file) { saved.delete(d.file); if (cur !== d.file) void split(); } if (cur === d.file) saved.delete(d.file), states.delete(d.file), (cur = ''); if (seen('code')) void openFile(d.file); }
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
    work(d);
  } else if (kind === 'ports') {
    const had = (S.ports ?? []).map((p) => p.address), left = had.some((a) => !d.ports.some((p: Port) => p.address === a));
    S.ports = d.ports;
    drawPorts();
    if (d.added || left) plug(!!d.added);
    if (d.added) {
      if (d.added.address !== picked) picked = '';
      portWanted = d.added.address;
      drawPorts();
      toast('info', `Carte branchée : ${portText(d.added)}`);
    }
  } else if (kind === 'serial') {
    const other = sides.get(d.port);
    if (other) return other.hear(d);
    if (d.port !== mainPort) return;
    if (d.text !== undefined) return serialText(tuner_.hear(d.text));
    drawSerial(d.state === 'off' ? '' : d.state), tuner_.state(d.state);
    if (d.state === 'on') keeper.heard();
    if (keeper.state(d)) return;
    if (d.error) toast('error', d.error);
  } else if (kind === 'debug') { if (starting && d.state !== 'off') starting = false; told(d); if (byBlocks && !starting) sendTo('blocsArduino', { type: 'debugState', d }), d.state === 'off' && (byBlocks = false); }
  else if (kind === 'report') tool('report');
  else if (kind === 'zip') void zip(d.file);
  else if (kind === 'fw') fwSays(d.text);
  else if (kind === 'pack') setTimeout(() => unpack(d), 600);
  else if (kind === 'card') {
    if (d.done) return;
    if (d.stage) return instCard.state === 'going' && instCard.show({ step: 'build', steps: 1, percent: d.percent, left: d.left, files: 0, phase: d.stage, phases: Object.keys(INST), names: INST, say: d.say, right: d.right });
    const old = cardNow.get(d.id);
    cardNow.set(d.id, { text: d.text, percent: d.percent });
    if (old?.text !== d.text || Math.round(old?.percent ?? -1) !== Math.round(d.percent ?? -1)) drawCards();
  }
});
setupMotion(() => { if (pageNow() === 'reglages') drawSettings(); });
follow($('#rail'), '[data-page][aria-current=true]'), follow($('#c-head .tabs'), '[aria-selected=true]');
// the drawing of the start goes as soon as the blocks are there: it never makes anyone wait
const booting = setInterval(() => {
  if (!frames.get('blocsArduino')?.contentDocument?.querySelector('#toolbar') && performance.now() < 7000) return;
  clearInterval(booting);
  const b = $('#boot');
  b?.classList.add('done'), setTimeout(() => b?.remove(), 260);
}, 60);
/** The language changes everywhere at once: the window starts again, with the same project. */
async function talk(l: string) {
  await saveNow();
  speak(l);
  await call('lang', l);
  // the pages are asked again by the new window
  for (const v of frames.keys()) await call('viewClosed', v);
  location.reload();
}
$('#p-reglages').addEventListener('change', (e) => { const i = e.target as HTMLSelectElement; if (i.id === 'g-lang') void talk(i.value); });
// chosen in the page of the blocks
addEventListener('storage', (e) => { if (e.key === 'blocs-lang' && (e.newValue ?? 'fr') !== lang) void talk(e.newValue ?? 'fr'); });
speakIn(document);
addEventListener('error', (e) => void studio.call('noted', `${e.message} (${e.lineno})`).catch(() => {}));
void go('blocs');
void call('start').then((r) => {
  Object.assign(S, r);
  // the first time, the language of the computer
  if (r.firstTime && lang === 'fr' && !/^fr/i.test(navigator.language)) return void talk('en');
  drawPorts();
  document.title = `${S.name} — Arduino IDE ++`;
  $('#b-name').textContent = S.name;
  if (S.noCli) toast('warn', 'arduino-cli n’est pas à côté de l’appli : la simulation et l’envoi utilisent celui de l’Arduino IDE s’il est installé.');
  void loadBoards();
  setTimeout(() => void keeper.load(), 2500);
  void welcome().then(meetIde).then(async () => {
    const w = await call('remember', 'toInstall');
    if (w?.id) toast('info', `L’installation de la carte ${w.id.split(':')[1].toUpperCase()} n’est pas finie. Ce qui est téléchargé est gardé.`, ['Reprendre', 'Plus tard'], async (v) => {
      if (v === 'Plus tard') return void call('remember', 'toInstall', null);
      if (v !== 'Reprendre') return;
      await go('cartes');
      if (!cards) await loadCards(false);
      void runCard('install', w.id, w.version);
    });
  });
});
