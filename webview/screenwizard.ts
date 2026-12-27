import type { CPart, PartType } from './circuit';
import { SCREEN_MODELS, type ScreenModel, modelPreview } from './screenmodels';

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

/** Where the blocks go: a screen of the circuit, or a new one. */
export interface ScreenChoice { id: string; label: string; part: Partial<CPart> & { type: PartType } }
/** The card list: complete screens, then small layouts. onPick puts the blocks in the program. */
export function openScreenWizard(o: { screens: ScreenChoice[]; first: string; t: (s: string) => string; onPick: (what: ScreenModel | ScreenTemplate | { id: string; name: string }, on: ScreenChoice, fresh: boolean) => void; mine: () => { id: string; name: string; on: string; pic: string }[]; keep: (on: ScreenChoice, done: () => void) => void; forget: (id: string, done: () => void) => void }) {
  const { t } = o;
  document.getElementById('scr-wiz')?.remove();
  const box = document.createElement('div');
  box.id = 'scr-wiz';
  let cur = o.screens.find((s) => s.id === o.first) ?? o.screens[0], fresh = false;
  const card = (id: string, pic: string, title: string, info: string, uses: string) => `<div class="scr-card">${pic}<b>${esc(t(title))}</b><span class="hint">${esc(t(info))}</span>${uses ? `<span class="hint">${esc(t('Utilise'))} ${esc(t(uses))} ${esc(t('(ajouté si besoin)'))}.</span>` : ''}
      <button class="primary" data-a="pick" data-id="${id}">➕ ${esc(t(fresh ? 'Commencer avec' : 'Ajouter au programme'))}</button></div>`;
  /** The user's own models: the screens go from one to the other, a 4-digit display only to another one. */
  const own = (seg: boolean) => {
    const list = o.mine();
    return `<div class="dr-head"><b>⭐ ${esc(t('Mes modèles'))}</b>${cur.id.startsWith('+') ? '' : `<button data-a="keep">⭐ ${esc(t('Garder cet écran comme modèle'))}</button>`}</div>${list.length ? `<div class="scr-cards">${list.map((m) => {
      const fits = seg === !['lcd16', 'lcd20', 'oled64', 'oled32', 'tft'].includes(m.on);
      return `<div class="scr-card${fits ? '' : ' off'}">${m.pic ? `<img class="scr-pic" src="${esc(m.pic)}" alt="">` : ''}<b>${esc(m.name)}</b>${fits ? '' : `<span class="hint">${esc(t('Pour un autre genre d’écran'))}</span>`}
        <div class="insp-row"><button class="primary" data-a="pick" data-id="${m.id}"${fits ? '' : ' disabled'}>➕ ${esc(t(fresh ? 'Commencer avec' : 'Ajouter au programme'))}</button><button data-a="forget" data-id="${m.id}" title="${esc(t('Supprimer ce modèle'))}">🗑</button></div></div>`;
    }).join('')}</div>` : `<p class="hint">${esc(t('Garde un écran que tu as fait : tu le retrouves ici dans tous tes projets, même pour un autre écran.'))}</p>`}`;
  };
  const render = () => {
    const seg = !['lcd', 'oled', 'tft'].includes(cur.part.type), big = cur.part.type === 'lcd' && cur.part.rows !== 4;
    box.innerHTML = `<div class="dr-panel scr-panel">
    <div class="dr-head"><b>🧩 ${esc(t('Modèles d’écran'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="insp-row"><label>${esc(t('Écran'))} <select data-a="screen">${o.screens.map((s) => `<option value="${esc(s.id)}"${s === cur ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-a="fresh"${fresh ? ' checked' : ''}> ${esc(t('à la place de mon programme'))}</label>${seg ? '' : `<button data-a="blank" class="primary">${esc(t('Page vide'))}</button>`}</div>
    ${own(seg)}<div class="dr-head"><b>${esc(t('Écrans complets'))}</b></div>
    <div class="scr-cards">${SCREEN_MODELS.map((m) => card(m.id, modelPreview(m, cur.part), m.title, m.info, m.uses)).join('')}</div>
    ${seg ? '' : `<div class="dr-head"><b>${esc(t('Mises en page à compléter'))}</b></div><div class="scr-cards">${SCREEN_TEMPLATES.filter((x) => big || !x.lcdOnly).map((x) => card(x.id, `<div class="lcd-screen">${x.preview.map((l) => `<div>${esc(l || ' ').replace(/ /g, '&nbsp;')}</div>`).join('')}</div>`, x.title, x.info, x.buttons ? `${x.buttons} bouton${x.buttons > 1 ? 's' : ''}` : '')).join('')}</div>`}</div>`;
  };
  box.onchange = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.a === 'screen') cur = o.screens.find((s) => s.id === el.value)!;
    else if (el.dataset.a === 'fresh') fresh = el.checked;
    render();
  };
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button[data-a]');
    if (!el) return;
    if (el.dataset.a === 'close') return box.remove();
    if (el.dataset.a === 'blank') return box.remove(), o.onPick({ id: 'vide', title: 'Page vide', info: '', preview: [], buttons: 0, make: () => ({}) }, cur, fresh);
    if (el.dataset.a === 'keep') return o.keep(cur, render);
    if (el.dataset.a === 'forget') return o.forget(el.dataset.id!, render);
    const own = o.mine().find((x) => x.id === el.dataset.id);
    if (own) return void (box.remove(), o.onPick(own, cur, fresh));
    const what = [...SCREEN_MODELS, ...SCREEN_TEMPLATES].find((x) => x.id === el.dataset.id);
    if (what) box.remove(), o.onPick(what, cur, fresh);
  };
  render();
  document.body.appendChild(box);
}
