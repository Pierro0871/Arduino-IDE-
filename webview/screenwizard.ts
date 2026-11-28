const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/* Ready-made screen layouts: a card with a preview, and the blocks that make it. */
type Json = any;
export interface ScreenTemplate {
  id: string;
  title: string;
  info: string;
  preview: string[]; // what a 16×2 screen shows
  buttons: number; // buttons the blocks use
  lcdOnly?: boolean;
  make: (part: string, btn: string[]) => { setup?: Json[]; loop?: Json[] };
}
const txt = (s: string) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const press = (id: string) => ({ block: { type: 'comp_button', fields: { PART: id } } });
const say = (part: string, s: string, row: number, align = '1') => ({ type: 'comp_scr_align', fields: { PART: part, ALIGN: align }, inputs: { TEXT: txt(s), ROW: num(row) } });
const chain = (blocks: Json[]) => {
  for (let i = blocks.length - 1; i > 0; i--) blocks[i - 1].next = { block: blocks[i] };
  return { block: blocks[0] };
};

export const SCREEN_TEMPLATES: ScreenTemplate[] = [
  {
    id: 'splash', title: 'Page d’accueil', info: 'Un titre et un sous-titre au démarrage, lettre à lettre.', preview: ['   Mon projet', '      v1.0'], buttons: 0,
    make: (p) => ({ setup: [{ type: 'comp_scr_splash', fields: { PART: p, EFFECT: '1' }, inputs: { TITLE: txt('Mon projet'), SUB: txt('v1.0'), MS: num(2000) } }] }),
  },
  {
    id: 'menu', title: 'Menu à 3 choix', info: 'Un bouton change de choix, l’autre valide. Remplis les blocs de chaque choix.', preview: ['>Jouer', ' Réglages'], buttons: 2,
    make: (p, b) => ({
      loop: [{
        type: 'comp_scr_menu', fields: { PART: p, AFTER: 'sortir' },
        inputs: {
          NEXT: press(b[0]), OK: press(b[1]),
          ITEMS: chain([
            { type: 'comp_scr_item', fields: { TITLE: 'Jouer' }, inputs: { DO: { block: say(p, 'Jouer !', 1) } } },
            { type: 'comp_scr_item', fields: { TITLE: 'Réglages' }, inputs: { DO: { block: say(p, 'Réglages', 1) } } },
            { type: 'comp_scr_item', fields: { TITLE: 'Infos' }, inputs: { DO: { block: say(p, 'Infos', 1) } } },
          ]),
        },
      }],
    }),
  },
  {
    id: 'pages', title: 'Pages qui changent', info: '3 pages ; le bouton passe à la suivante, ou toutes les 5 secondes. Avec glissement.', preview: ['    Page 1', '  sur 3'], buttons: 1,
    make: (p, b) => ({
      loop: [{
        type: 'comp_scr_pages', fields: { PART: p, TRANS: '1' },
        inputs: {
          NEXT: press(b[0]), SECS: num(5),
          PAGES: chain([1, 2, 3].map((n) => ({ type: 'comp_scr_page', inputs: { DO: { block: chain([say(p, 'Page ' + n, 1), say(p, 'sur 3', 2)]).block } } }))),
        },
      }],
    }),
  },
  {
    id: 'value', title: 'Mesure avec son unité', info: 'Une ligne « Nom : valeur unité », mise à jour dans la boucle. Remplace la valeur par ton capteur.', preview: ['Temp : 23,5 °C', ''], buttons: 0,
    make: (p) => ({ loop: [{ type: 'comp_scr_value', fields: { PART: p }, inputs: { LABEL: txt('Temp'), VALUE: num(23.5), UNIT: txt('°C'), ROW: num(1) } }] }),
  },
  {
    id: 'alert', title: 'Alerte qui clignote', info: 'Le texte clignote tant que le bouton est appuyé (remplace par ta condition).', preview: ['    ALERTE !', ''], buttons: 1,
    make: (p, b) => ({ loop: [{ type: 'comp_scr_blink', fields: { PART: p, ALIGN: '1' }, inputs: { TEXT: txt('ALERTE !'), ROW: num(1), COND: press(b[0]) } }] }),
  },
  {
    id: 'big', title: 'Gros nombre', info: 'Un nombre en gros chiffres, lisible de loin (écran LCD).', preview: ['┏┓ ┏┓', '┗┛ ┗┛'], buttons: 0, lcdOnly: true,
    make: (p) => ({ loop: [{ type: 'comp_scr_big', fields: { PART: p }, inputs: { NUM: num(42), COL: num(1) } }] }),
  },
  {
    id: 'sleep', title: 'Veille automatique', info: 'L’écran s’éteint après 30 s sans appui et se rallume au premier appui.', preview: ['(écran éteint)', ''], buttons: 1,
    make: (p, b) => ({ loop: [{ type: 'comp_scr_sleep', fields: { PART: p }, inputs: { SECS: num(30), ACTIVE: press(b[0]) } }] }),
  },
];

/** The card list. onPick(template) puts the blocks in the program. */
export function openScreenWizard(isLcd: boolean, onPick: (t: ScreenTemplate) => void) {
  document.getElementById('scr-wiz')?.remove();
  const box = document.createElement('div');
  box.id = 'scr-wiz';
  box.innerHTML = `<div class="dr-panel scr-panel">
    <div class="dr-head"><b>🧩 Assistant d’écran</b><span class="dr-hint">Choisis une mise en page : les blocs sont ajoutés au programme, tu les modifies ensuite.</span><button data-a="close">Fermer</button></div>
    <div class="scr-cards">${SCREEN_TEMPLATES.filter((t) => isLcd || !t.lcdOnly).map((t) => `<div class="scr-card">
      <div class="lcd-screen">${t.preview.map((l) => `<div>${esc(l || ' ').replace(/ /g, '&nbsp;')}</div>`).join('')}</div>
      <b>${esc(t.title)}</b><span class="hint">${esc(t.info)}</span>${t.buttons ? `<span class="hint">Utilise ${t.buttons} bouton${t.buttons > 1 ? 's' : ''} (ajouté${t.buttons > 1 ? 's' : ''} si besoin).</span>` : ''}
      <button class="primary" data-a="pick" data-id="${t.id}">➕ Ajouter au programme</button></div>`).join('')}</div></div>`;
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!el) return;
    if (el.dataset.a === 'close') box.remove();
    else {
      const t = SCREEN_TEMPLATES.find((x) => x.id === el.dataset.id);
      if (t) onPick(t);
    }
  };
  document.body.appendChild(box);
}
