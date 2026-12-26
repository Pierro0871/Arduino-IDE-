/* The debugger: a panel beside the program. The board stops on a line, its variables are read, line by line. */
import { icon } from '../../webview/icons';
import { $, call, esc, toast } from './base';

type Var = { name: string; value: string };
type State = { state: 'off' | 'wait' | 'running' | 'stopped'; text?: string; error?: string; file?: string; line?: number; func?: string; deep?: boolean; crash?: string; vars?: Var[]; globals?: Var[]; watches?: Var[]; stack?: { func: string; file: string; line: number }[] };
export interface Lend { start(): Promise<any>; names(): string[]; show(file: string, line: number | null): void; can(): string }
let lend: Lend, now: State = { state: 'off' }, before = new Map<string, string>(), watches: string[] = [], asked = false;
export const debugging = () => now.state !== 'off' || asked;
const names = () => call('debugNames', lend.names(), watches);

export function setupDebug(l: Lend) {
  lend = l;
  $('#c-dbg').innerHTML = `<header><b>Débogueur</b><span class="fill"></span><button data-d="close" title="Fermer (Maj+F5)">${icon('close', 14)}</button></header>
    <div class="bar"><button data-d="continue" title="Continuer jusqu’au prochain point d’arrêt (F5)">${icon('play', 16)}</button><button data-d="pause" title="Arrêter maintenant">${icon('pause', 16)}</button><button data-d="next" title="Ligne suivante (F10)">${icon('step', 16)}</button><button data-d="step" title="Entrer dans la fonction (F11)">${icon('write', 16)}</button><button data-d="finish" title="Finir la fonction (Maj+F11)">${icon('upload', 16)}</button><button data-d="restart" title="Recommencer le programme">${icon('sync', 16)}</button></div>
    <p id="d-say" aria-live="polite"></p><div id="d-vars"></div><form id="d-watch"><input placeholder="Suivre : compteur * 2" spellcheck="false" autocomplete="off"></form>`;
  $('#c-dbg').onclick = (e) => {
    const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-d]'), s = t.closest<HTMLElement>('[data-line]');
    if (b) return void act(b.dataset.d!);
    if (s) lend.show(s.dataset.file!, Number(s.dataset.line));
    const w = t.closest<HTMLElement>('[data-unwatch]');
    if (w) (watches = watches.filter((x) => x !== w.dataset.unwatch)), void names().then(() => now.state === 'stopped' && call('debugDo', 'refresh')), draw();
  };
  // a value typed in its box goes to the board
  $('#d-vars').onchange = (e) => { const i = e.target as HTMLInputElement; void call('debugSet', i.dataset.set, i.value.trim()).catch(() => (i.value = i.defaultValue)); };
  $('#d-watch').onsubmit = (e) => {
    e.preventDefault();
    const i = $<HTMLInputElement>('input', $('#d-watch')), x = i.value.trim();
    if (!x || watches.includes(x)) return;
    if (/[=;`$]|\+\+|--/.test(x)) return toast('warn', 'Seulement une variable ou un calcul, sans la changer.');
    watches.push(x), (i.value = '');
    void names().then(() => now.state === 'stopped' && call('debugDo', 'refresh'));
    draw();
  };
}
export async function act(what: string) {
  if (what === 'close') return stop();
  if (what === 'continue' && now.state === 'off') return start();
  if (now.state === 'off' || now.state === 'wait' || (now.state === 'running') !== (what === 'pause') && what !== 'restart') return;
  if (what === 'restart' && now.state === 'running') await call('debugDo', 'pause'), await new Promise((ok) => setTimeout(ok, 400));
  await call('debugDo', what);
}
export async function start() {
  const no = lend.can();
  if (no) return toast('warn', no);
  if (debugging()) return;
  asked = true, before.clear();
  $('#c-dbg').hidden = false;
  told({ state: 'wait', text: 'Préparation' });
  try { await names(); const r = await lend.start(); if (r && !r.ok && now.state === 'wait') told({ state: 'off' }); } catch { told({ state: 'off' }); } finally { asked = false; }
}
export function stop() {
  $('#c-dbg').hidden = true;
  if (now.state !== 'off') void call('debugStop');
}
/** What the app says of the board. */
export function told(d: State) {
  now = d;
  if (d.state === 'off') { lend.show('', null); if (d.error) toast('error', d.error); if (!asked) $('#c-dbg').hidden = !d.error && $('#c-dbg').hidden; }
  else $('#c-dbg').hidden = false;
  if (d.state === 'running') lend.show('', null);
  if (d.state === 'stopped' && d.file && d.line) lend.show(d.file, d.line);
  draw();
}
const NUMBER = /^-?[\d.]+(e[-+]?\d+)?( '.*')?$|^(true|false)$/;
function rows(title: string, l: Var[], kind = '') {
  return !l.length ? '' : `<h3>${title}</h3>` + l.map((v) => {
    const old = before.get(kind + v.name), edit = kind !== 'w' && NUMBER.test(v.value);
    return `<div class="v${old !== undefined && old !== v.value ? ' new' : ''}"><span title="${esc(v.name)}">${esc(v.name)}</span>${edit ? `<input data-set="${esc(v.name)}" value="${esc(v.value.replace(/ '.*/, ''))}" title="Change la valeur sur la carte" aria-label="${esc(v.name)}">` : `<code>${esc(v.value)}</code>`}${kind === 'w' ? `<button data-unwatch="${esc(v.name)}" title="Ne plus suivre">${icon('close', 12)}</button>` : ''}</div>`;
  }).join('');
}
function draw() {
  const s = now, halt = s.state === 'stopped';
  const say = s.state === 'wait' ? `<span class="spin"></span>${esc(s.text)}…` : s.state === 'running' ? '<span class="spin"></span>Le programme tourne. Clique à gauche d’une ligne pour qu’il s’y arrête.' : halt ? (s.crash ? `<b class="bad">Le programme a planté ici${s.func ? ` (${esc(s.func)})` : ''}.</b>` : s.line ? `Arrêté ${s.deep ? 'dans une fonction appelée ' : ''}ligne ${s.line} (${esc(s.file)}), avant de la faire.` : 'Arrêté dans le système de la carte. Continue, ou mets un point d’arrêt dans ton programme.') : 'Clique à gauche d’une ligne pour y mettre un point d’arrêt, puis lance avec ▶.';
  $('#d-say').innerHTML = say;
  document.querySelectorAll<HTMLButtonElement>('#c-dbg .bar button').forEach((b) => { const d = b.dataset.d!; b.disabled = s.state === 'wait' || (d === 'pause' ? s.state !== 'running' : d === 'continue' ? s.state === 'running' : d === 'restart' ? s.state === 'off' : !halt); });
  const w = halt ? s.watches ?? [] : watches.map((name) => ({ name, value: '…' }));
  if (halt || s.state === 'off') $('#d-vars').innerHTML = halt ? rows('Dans cette fonction', s.vars ?? []) + rows('Variables du programme', s.globals ?? [], 'g') + rows('Suivi', w, 'w') + ((s.stack?.length ?? 0) > 1 ? `<h3>Appelé par</h3>` + s.stack!.slice(1).map((f) => `<button data-file="${esc(f.file)}" data-line="${f.line}">${esc(f.func)}, ligne ${f.line}</button>`).join('') : '') : rows('Suivi', w, 'w');
  if (halt) before = new Map([...(s.vars ?? []).map((v) => [v.name, v.value] as const), ...(s.globals ?? []).map((v) => ['g' + v.name, v.value] as const), ...(s.watches ?? []).map((v) => ['w' + v.name, v.value] as const)]);
}
export function debugKey(e: KeyboardEvent): boolean {
  const k = `${e.shiftKey ? 'Maj+' : ''}${e.key}`, what = ({ F5: 'continue', 'Maj+F5': 'close', F10: 'next', F11: 'step', 'Maj+F11': 'finish' } as Record<string, string>)[k];
  if (!what || (what !== 'continue' && now.state === 'off')) return false;
  void act(what);
  return true;
}
