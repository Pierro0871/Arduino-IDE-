/* Arduino IDE ++: the real board (ESP32-S3 / C3) stops on a block and shows its variables. The debugger itself is the one of the page
 * « Code »; here its lines become blocks, and its names the names of the project. */
import { icon } from './icons';
import { t } from './i18n';

type Var = { name: string; value: string };
export interface DebugState { state: 'off' | 'wait' | 'running' | 'stopped'; text?: string; error?: string; file?: string; line?: number; func?: string; crash?: string; vars?: Var[]; globals?: Var[] }
export interface DebugHost {
  /** Block of a line of the program (0-based). */
  blockOf(line: number): string | null;
  /** Lines (1-based) of the stop marks. */
  breaks(): number[];
  fqbn(): string;
  /** Line of the first block that runs: where to stop when no mark is set. */
  first(): number | null;
  names(): { name: string; label: string }[];
  /** Does this block call a function of the user? Then the next block is inside. */
  enters(id: string): boolean;
  /** Is this function made of blocks (setup, loop, one of the user)? */
  mine(func: string): boolean;
  light(id: string | null): void;
  tell(m: any): void;
  say(text: string, kind: 'ok' | 'busy' | 'err'): void;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
let h: DebugHost, box: HTMLElement | null = null, on = false, once = false, at: string | null = null, hunt = 0, names: { name: string; label: string }[] = [], old = new Map<string, string>(), now: DebugState = { state: 'off' };
export const blockDebugging = () => on;
export const initBlockDebug = (host: DebugHost) => (h = host);
const act = (what: string) => h.tell({ op: 'do', what });

export function startBlockDebug() {
  names = h.names();
  on = true;
  at = null;
  old.clear();
  open();
  heardDebug({ state: 'wait', text: t('Préparation') });
  const l = h.breaks(), f = l.length ? null : h.first();
  once = !!f;
  h.tell({ op: 'start', fqbn: h.fqbn(), breaks: f ? [f] : l, names: names.map((n) => n.name) });
}
export function stopBlockDebug() {
  if (on) h.tell({ op: 'stop' });
  finish();
}
export const breaksChanged = () => on && h.tell({ op: 'breaks', breaks: h.breaks() });
function finish() {
  on = false;
  hunt = 0;
  box?.remove();
  box = null;
  h.light(null);
}
function step() {
  hunt = 40;
  act(at && h.enters(at) ? 'step' : 'next');
}
function open() {
  box?.remove();
  box = document.createElement('div');
  box.id = 'blk-dbg';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', t('Débogueur'));
  box.innerHTML = `<header><b>${icon('pulse', 14)} ${esc(t('La carte, bloc par bloc'))}</b><button data-g="stop" title="${esc(t('Arrêter le débogueur'))}">${icon('close', 14)}</button></header>
    <div class="bd-bar"><button data-g="next" class="primary">${icon('step', 14)} ${esc(t('Bloc suivant'))}</button><button data-g="continue">${icon('play', 14)} ${esc(t('Continuer'))}</button><button data-g="pause">${icon('pause', 14)} ${esc(t('Pause'))}</button></div>
    <p aria-live="polite"></p><div class="bd-v"></div>`;
  document.getElementById('center')!.append(box);
  box.onclick = (e) => {
    const g = (e.target as HTMLElement).closest<HTMLElement>('[data-g]')?.dataset.g;
    if (g === 'stop') stopBlockDebug();
    else if (g === 'next') step();
    else if (g) (hunt = 0), act(g);
  };
  box.onkeydown = (e) => e.stopPropagation();
  box.onchange = (e) => { const i = e.target as HTMLInputElement; h.tell({ op: 'set', name: i.dataset.set, value: i.value.trim().replace(',', '.') }); };
}
/** What the board says. */
export function heardDebug(d: DebugState) {
  if (!on) return;
  if (d.state === 'off') {
    if (d.error) h.say(d.error, 'err');
    return finish();
  }
  now = d;
  if (once && d.state === 'stopped') (once = false), breaksChanged();
  if (d.state === 'stopped' && d.line) {
    const id = h.blockOf(d.line - 1);
    // a line that no block wrote, or the same block again: the next one is looked for
    if (hunt > 0 && !d.crash && (!id || id === at)) {
      hunt--;
      return act(id || !d.func || h.mine(d.func.replace(/\(.*/, '')) ? 'next' : 'finish');
    }
    hunt = 0;
    at = id;
    h.light(id);
  } else if (d.state === 'stopped' && hunt > 0 && !d.crash) return void (hunt--, act('finish'));
  if (d.state === 'running' && !hunt) h.light(null);
  draw();
}
const NUM = /^-?[\d.]+(e[-+]?\d+)?$|^(true|false)$/;
function draw() {
  if (!box) return;
  const halt = now.state === 'stopped', busy = hunt > 0;
  box.querySelector('p')!.innerHTML = now.state === 'wait' ? `<span class="spin"></span> ${esc(now.text ?? '')}…` : !halt ? `<span class="spin"></span> ${esc(t('Le programme tourne sur la carte. Clic droit sur un bloc › « Arrêter ici » pour qu’il s’y arrête.'))}` : now.crash ? `<b class="bad">${esc(t('Le programme a planté sur le bloc allumé.'))}</b>` : at ? esc(t('La carte attend, juste avant le bloc allumé.')) : esc(t('La carte est arrêtée entre deux blocs. Clique sur « Bloc suivant ».'));
  for (const b of Array.from(box.querySelectorAll<HTMLButtonElement>('.bd-bar button'))) b.disabled = busy || now.state === 'wait' || (b.dataset.g === 'pause' ? halt : !halt);
  if (!halt) return;
  const label = new Map(names.map((n) => [n.name, n.label]));
  // the settings of a function first, then the variables of the project
  const rows = [...(now.vars ?? []).map((v) => ({ ...v, label: v.name })), ...(now.globals ?? []).filter((g) => !now.vars?.some((v) => v.name === g.name)).map((v) => ({ ...v, label: label.get(v.name) ?? v.name }))];
  box.querySelector('.bd-v')!.innerHTML = rows.length ? rows.map((v) => {
    const x = v.value.replace(/^(-?\d+)\.0+$/, '$1'), fresh = old.has(v.name) && old.get(v.name) !== v.value;
    return `<div class="${fresh ? 'new' : ''}"><span title="${esc(v.label)}">${esc(v.label)}</span>${NUM.test(x) ? `<input data-set="${esc(v.name)}" value="${esc(x)}" aria-label="${esc(v.label)}" title="${esc(t('Change la valeur sur la carte'))}">` : `<code title="${esc(x)}">${esc(x.slice(0, 60))}</code>`}</div>`;
  }).join('') : `<p class="hint">${esc(t('Ce programme n’a pas de variable.'))}</p>`;
  old = new Map(rows.map((v) => [v.name, v.value]));
}
