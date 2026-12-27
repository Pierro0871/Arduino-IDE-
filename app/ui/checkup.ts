/* « Bilan de ma carte »: the window, step by step. */
import { icon } from '../../webview/icons';
import type { Part, Said } from '../src/checkup';
import { $, S, call, esc, modal, studio, toast } from './base';

const PARTS: [Part, string][] = [['port', 'Branchement USB'], ['model', 'Modèle de la carte'], ['send', 'Envoi d’un programme'], ['serial', 'Moniteur série'], ['wifi', 'Wi-Fi']];
const ACTS = { options: 'Options de la carte…', rescue: 'Ma carte ne répond plus…', cards: 'Voir les cartes' } as const;
let hear: ((s: Said) => void) | undefined;
studio.on((kind, d) => kind === 'checkup' && hear?.(d));
export function checkup(full: () => string, port: () => string, act: (a: keyof typeof ACTS) => void, back: () => void) {
  const at = port(), seen = new Map<Part, Said>();
  let going = false, sent = false;
  const d = modal(`<h2>Bilan de ma carte</h2><p>${at ? `Un petit programme d’essai est envoyé sur la carte (${esc(at)}), puis chaque fonction est essayée. Il ne touche à aucune broche.` : 'Branche d’abord la carte en USB.'}</p><p class="hint" id="ck-note">${icon('warn', 14)} Il remplace le programme qui est sur la carte. À la fin, un bouton remet celui de ton projet.</p><ol class="check" aria-live="polite"></ol><footer><button data-v="">Fermer</button><button id="ck-back" hidden>Remettre mon programme</button><button class="main" id="ck-go"${at ? '' : ' disabled'}>Commencer</button></footer>`, () => { hear = undefined; if (going) void call('stopWork'); if (sent) toast('info', 'Le programme d’essai est resté sur la carte.', ['Remettre mon programme'], (v) => v && back()); });
  d.classList.add('wide');
  const draw = () => {
    $('.check', d).innerHTML = PARTS.map(([id, name]) => { const s = seen.get(id); return `<li class="${s?.state ?? ''}"><i>${s?.state === 'doing' ? '<span class="spin"></span>' : s?.state === 'ok' ? icon('check', 16) : s?.state === 'bad' ? icon('warn', 16) : ''}</i><div><b>${name}</b>${s?.text ? `<p>${esc(s.text)}</p>` : ''}${s?.act ? `<button data-act="${s.act}">${ACTS[s.act]}</button>` : ''}</div></li>`; }).join('');
  };
  draw();
  $('.check', d).onclick = (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act; if (a) d.close(), act(a as 'options'); };
  $('#ck-back', d).onclick = () => { sent = false; d.close(), back(); };
  $('#ck-go', d).onclick = async () => {
    const b = $<HTMLButtonElement>('#ck-go', d);
    if (going) return void ((b.disabled = true), call('stopWork'));
    (going = true), (b.textContent = 'Arrêter'), seen.clear(), draw();
    $('#ck-back', d).hidden = true;
    hear = (s) => (seen.set(s.part, s), draw());
    let r: { sent: boolean; stopped?: boolean } | undefined;
    try { r = await call('checkup', full(), at); } catch { /* the message is shown */ }
    (going = false), (b.disabled = false), (b.textContent = 'Recommencer'), (sent = !!r?.sent);
    for (const [k, s] of seen) if (s.state === 'doing') seen.set(k, { part: k, state: 'skip', text: 'Arrêté.' });
    draw();
    if (!d.isConnected) return;
    $('#ck-back', d).hidden = !sent;
    const bad = [...seen.values()].filter((s) => s.state === 'bad').length;
    $('#ck-note', d).className = r && !r.stopped ? (bad ? 'bad' : 'good') : 'hint';
    $('#ck-note', d).textContent = r?.stopped ? 'Bilan arrêté.' : !r ? '' : bad ? 'Il y a quelque chose à corriger : regarde les lignes orange.' : 'Tout marche sur cette carte.';
  };
}
