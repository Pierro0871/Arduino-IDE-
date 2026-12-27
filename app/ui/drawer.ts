/* The window of « Dessiner un écran »: the Studio in its own frame, apart from the project of the blocks, until its C++ goes in the program. */
import { icon } from '../../webview/icons';
import { $, confirm_, esc, modal, toast } from './base';
import { DRAWN, otherScreen, screenFile, varsOf, withCalls } from './drawn';
import type { Files } from './lang';

const KEPT = 'ecran.json';
export interface DrawHost {
  files: Files; main: string; fqbn: string;
  kept(): Promise<string | undefined>;
  circuit(): Promise<unknown>;
  adopt(f: HTMLIFrameElement): void;
  apply(now: Files, kept: string, circuit: unknown): Promise<void>;
}
export async function drawScreen(h: DrawHost) {
  let kept: { project?: any; made?: string } = {};
  try { kept = JSON.parse((await h.kept()) || '{}'); } catch { toast('warn', 'Le dessin gardé est illisible : tu repars d’un écran vide.'); }
  const project = kept.project ?? { version: 1, circuit: await h.circuit() };
  const d = modal(`<header class="dw-h"><b>${icon('screen', 17)}Dessiner un écran</b><span class="seg"><button data-w="draw" class="on">Dessin</button><button data-w="wire">Branchements</button></span><span class="hint">Tes variables sont dans « Valeur ».</span><span class="fill"></span><button data-v="">Annuler</button><button class="main" id="dw-go" disabled>Écrire dans le programme</button></header>`, () => window.removeEventListener('message', hear));
  d.classList.add('whole');
  d.addEventListener('cancel', (e) => e.preventDefault()); // Esc belongs to the drawing
  const f = document.createElement('iframe'), tell = (m: unknown) => f.contentWindow?.postMessage(m, '*'), go = $<HTMLButtonElement>('#dw-go', d);
  f.title = 'Studio d’écran', f.src = 'blocs://app/view/blocsArduino?draw';
  f.onload = () => h.adopt(f);
  const face = (w: string) => d.querySelectorAll<HTMLElement>('[data-w]').forEach((b) => b.classList.toggle('on', b.dataset.w === w));
  d.querySelectorAll<HTMLElement>('[data-w]').forEach((b) => (b.onclick = () => (face(b.dataset.w!), tell({ type: 'drawPage', page: b.dataset.w }))));
  async function hear(e: MessageEvent) {
    if (e.source !== f.contentWindow) return;
    const m = e.data;
    if (m?.blocs && m.m?.type === 'ready') {
      tell({ type: 'load', project: project.circuit ? project : undefined, sketch: h.main.replace(/\.ino$/, '') });
      if (h.fqbn) tell({ type: 'shellBoard', fqbn: h.fqbn, force: true });
      tell({ type: 'drawStart', vars: varsOf(h.files) });
      go.disabled = false;
    } else if (m?.shell === 'drawFace') face(m.page);
    else if (m?.shell === 'drawn') await write(m);
  }
  window.addEventListener('message', hear);
  d.append(f);
  go.onclick = () => ((go.disabled = true), tell({ type: 'drawAsk' }));
  async function write(m: { code: string; project: any; names: Record<string, string>; screens: number; pins: string }) {
    go.disabled = false;
    if (!m.screens) return toast('warn', 'Il n’y a pas encore d’écran : choisis un modèle, ou ajoute un écran dans « Branchements ».');
    const was = h.files[DRAWN];
    if (was !== undefined && was.trimEnd() !== kept.made?.trimEnd() && !(await confirm_(`${DRAWN} a été changé à la main. Le nouveau dessin remplace ces changements (l’historique du fichier les garde).`, 'Remplacer'))) return;
    const own = new Set(varsOf(h.files).map((v) => v.name));
    const { text, loop } = screenFile(m.code, h.files, h.main, Object.fromEntries(Object.entries(m.names).filter(([, n]) => own.has(n)))), main = withCalls(h.files[h.main] ?? '', loop);
    if (main === undefined) return toast('error', 'Il faut setup() et loop() dans le programme pour y mettre l’écran.');
    d.close();
    await h.apply({ [DRAWN]: text, [h.main]: main }, JSON.stringify({ project: m.project, made: text }), m.project.circuit);
    const other = otherScreen(h.files);
    toast(other ? 'warn' : 'info', other ? `Écran écrit dans ${DRAWN}. Ton programme utilise aussi ${other} : enlève-la si c’est pour le même écran.` : `Écran écrit dans ${DRAWN}. Branche : ${m.pins}`);
  }
}
export { KEPT };
