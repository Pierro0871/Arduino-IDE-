/* Guided lessons: a bubble explains each step and highlights where to click. */

export interface TutoStep {
  text: string;
  target?: string; // CSS selector of the element to show
}
export interface Tutorial {
  title: string;
  steps: TutoStep[];
}

export const TUTORIALS: Tutorial[] = [
  {
    title: 'Ma première LED',
    steps: [
      { text: 'Bienvenue ! On va faire clignoter une LED.' },
      { text: 'Clique sur « LED » pour ajouter une LED au montage.', target: '#circuit-bar [data-add=led]' },
      { text: 'Tire un fil de la patte + de la LED vers la broche 9 de l’Arduino. Avec « câbler tout seul » coché, le fil et la résistance sont faits pour toi.', target: '#stage' },
      { text: 'Dans « Mon montage », prends « allumer » et « éteindre » et mets-les dans « répéter indéfiniment ».', target: '#blockly' },
      { text: 'Ajoute « attendre 500 ms » entre les deux, puis clique sur Simuler.', target: '#run' },
      { text: 'Quand ça marche, « Téléverser » envoie le programme sur ta vraie carte.', target: '#upload' },
    ],
  },
  {
    title: 'Un bouton qui allume',
    steps: [
      { text: 'On va allumer la LED seulement quand on appuie sur un bouton.' },
      { text: 'Ajoute un bouton avec « Bouton ».', target: '#circuit-bar [data-add=button]' },
      { text: 'Chaque bouton doit être relié à une broche et au GND. Le câblage automatique s’en charge.', target: '#stage' },
      { text: 'Dans « Mon montage », prends « si bouton appuyé ? » et mets « allumer » dedans, « éteindre » dans « sinon ».', target: '#blockly' },
      { text: 'Clique sur Simuler, puis sur le bouton du montage : la LED s’allume.', target: '#run' },
    ],
  },
];

let box: HTMLElement | null = null;
let current: { tuto: Tutorial; i: number } | null = null;
let highlighted: HTMLElement | null = null;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function clearTarget() {
  highlighted?.classList.remove('tuto-target');
  highlighted = null;
}

function showStep() {
  if (!current || !box) return;
  const { tuto, i } = current;
  const step = tuto.steps[i];
  clearTarget();
  const el = step.target ? document.querySelector<HTMLElement>(step.target) : null;
  if (el) {
    // the lesson may point at a hidden tab: open it
    const tab = el.closest<HTMLElement>('.tab');
    if (tab) document.querySelector<HTMLButtonElement>(`#tabs button[data-tab="${tab.id.replace('tab-', '')}"]`)?.click();
    el.classList.add('tuto-target');
    highlighted = el;
    el.scrollIntoView({ block: 'nearest' });
  }
  const last = i === tuto.steps.length - 1;
  box.innerHTML = `<div class="tuto-head"><b>${esc(tuto.title)}</b><span>${i + 1} / ${tuto.steps.length}</span></div>
    <p>${esc(step.text)}</p>
    <div class="insp-row"><button data-n="-1"${i === 0 ? ' disabled' : ''}>← Précédent</button>
    <button data-n="1" class="primary">${last ? 'Terminer' : 'Suivant →'}</button>
    <button data-n="0">Fermer</button></div>`;
  box.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    b.onclick = () => {
      const n = Number(b.dataset.n);
      if (n === 0 || (n === 1 && last)) return stopTutorial();
      if (current) current.i += n;
      showStep();
    };
  });
}

export function startTutorial(tuto: Tutorial) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'tuto';
    document.body.appendChild(box);
  }
  current = { tuto, i: 0 };
  showStep();
}

export function stopTutorial() {
  clearTarget();
  box?.remove();
  box = null;
  current = null;
}
