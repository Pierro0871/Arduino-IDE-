/* Help on hover, as in Photoshop: the name, one sentence and a small moving picture. Only for the tools; the other buttons keep their plain title. */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/* ---- the pictures: 200 × 84, a few shapes that move (SMIL, so no script runs while they play) ---- */
const an = (a: string, values: string, dur = 2.6, times = '') => `<animate attributeName="${a}" values="${values}" dur="${dur}s" repeatCount="indefinite"${times ? ` keyTimes="${times}"` : ''}/>`;
const mv = (values: string, dur = 2.6, times = '') => `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" repeatCount="indefinite"${times ? ` keyTimes="${times}"` : ''}/>`;
const arrow = (path: string, dur = 2.6, times = '') => `<g><path d="M0 0v13l3.4-3.2 2.4 5 2.2-1-2.4-5H10z" fill="#fff" stroke="#111" stroke-width=".8"/>${mv(path, dur, times)}</g>`;
const led = (x: number, y: number, c = '#e5484d') => `<g transform="translate(${x} ${y})"><path d="M-7 8V0a7 7 0 0 1 14 0v8z" fill="${c}"/><path d="M-9 8h18" stroke="${c}" stroke-width="3"/><path d="M-3 10v9M3 10v9" stroke="#aaa" stroke-width="1.6"/></g>`;
const board = (x: number, y: number, w = 50, h = 34) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="3" fill="#2473ab"/><path d="M5 4h${w - 10}M5 ${h - 4}h${w - 10}" stroke="#0d3654" stroke-width="3" stroke-dasharray="2.5 1.5"/><rect x="${w / 2 - 9}" y="${h / 2 - 4}" width="18" height="8" fill="#1b1b1b"/></g>`;
const block = (x: number, y: number, w: number, c: string) => `<path transform="translate(${x} ${y})" d="M3 0h5l3 3h6l3-3h${w - 23}a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H20l-3 3h-6l-3-3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z" fill="${c}"/>`;
const screen = (inner: string, x = 50, y = 12) => `<g transform="translate(${x} ${y})"><rect width="100" height="60" rx="4" fill="#1d4f91"/><rect x="6" y="8" width="88" height="46" fill="#05080f"/>${inner}</g>`;
const txt = (x: number, y: number, s: string, size = 9, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="#dfeaff" font-family="monospace" ${more}>${s}</text>`;
const A: Record<string, string> = {
  move: `<g>${led(0, 0)}${mv('60 34;60 34;130 40;130 40;60 34', 3)}</g>${arrow('62 40;62 40;132 46;132 46;62 40', 3)}`,
  frame: `${led(80, 32)}${led(110, 32, '#e5a03a')}<rect x="60" y="14" fill="rgba(90,160,255,.18)" stroke="#6cb0ff" stroke-dasharray="3 2">${an('width', '0;74;74;0', 2.6, '0;.5;.95;1')}${an('height', '0;52;52;0', 2.6, '0;.5;.95;1')}</rect>${arrow('60 14;134 66;134 66;60 14', 2.6, '0;.5;.95;1')}`,
  wire: `${led(50, 30)}${board(120, 24)}<path d="M53 50C60 74 110 74 130 58" fill="none" stroke="#38b26c" stroke-width="3" stroke-dasharray="110">${an('stroke-dashoffset', '110;0;0;110', 2.8, '0;.55;.95;1')}</path>`,
  measure: `${led(52, 30)}${led(148, 30)}<path d="M52 62h96" stroke="#ffd35c" stroke-width="2" stroke-dasharray="96">${an('stroke-dashoffset', '96;0;0;96', 2.6, '0;.5;.95;1')}</path>${txt(86, 76, '4 cm', 10, 'opacity="0"').replace('</text>', an('opacity', '0;0;1;1;0', 2.6, '0;.5;.55;.95;1') + '</text>')}`,
  add: `${board(30, 24)}<g opacity="0">${led(130, 32)}${an('opacity', '0;1;1;1;0', 2.6, '0;.25;.5;.95;1')}</g><path d="M133 52C130 74 80 74 60 58" fill="none" stroke="#38b26c" stroke-width="2.5" stroke-dasharray="100">${an('stroke-dashoffset', '100;100;0;0;100', 2.6, '0;.3;.65;.98;1')}</path>`,
  bread: `<rect x="30" y="38" width="140" height="36" rx="3" fill="#e8e4da"/><path d="M38 48h124M38 56h124M38 64h124" stroke="#8b8780" stroke-width="2.5" stroke-dasharray="2.5 4"/><g>${led(0, 0)}${mv('100 6;100 26;100 26;100 6', 2.6, '0;.4;.9;1')}</g>`,
  tidy: `<g>${led(0, 0)}${mv('46 20;70 30;70 30;46 20', 2.6, '0;.4;.9;1')}</g><g>${led(0, 0, '#e5a03a')}${mv('104 44;100 30;100 30;104 44', 2.6, '0;.4;.9;1')}</g><g>${led(0, 0, '#38b26c')}${mv('150 14;130 30;130 30;150 14', 2.6, '0;.4;.9;1')}</g>`,
  zoom: `<g transform="translate(100 42)"><g><g transform="translate(-25 -17)">${board(0, 0)}</g><animateTransform attributeName="transform" type="scale" values=".6;1.7;1.7;.6" dur="2.600s" repeatCount="indefinite"/></g></g>`,
  undo: `${block(40, 14, 90, '#3b82c4')}<g>${block(40, 34, 70, '#3f9142')}${an('opacity', '1;1;0;0;1', 2.6, '0;.4;.5;.9;1')}</g><path d="M160 50a12 12 0 1 0-4 9M160 50l5-7M160 50l-8-3" fill="none" stroke="#9cc7ff" stroke-width="2.5"/>`,
  blocks: `${block(50, 16, 90, '#3b82c4')}<g>${block(0, 0, 80, '#3f9142')}${mv('90 58;50 34;50 34;90 58', 2.6, '0;.45;.9;1')}</g>${arrow('110 64;70 40;70 40;110 64', 2.6, '0;.45;.9;1')}`,
  run: `${board(24, 24)}<g>${led(130, 30, '#6b2023')}</g><g>${led(130, 30, '#ff5a5f')}<circle cx="130" cy="32" r="16" fill="#ff5a5f" opacity=".3"/>${an('opacity', '0;0;1;1;0', 1.6, '0;.49;.5;.99;1')}</g><path d="M127 50C120 72 80 72 60 58" fill="none" stroke="#38b26c" stroke-width="2.5"/>`,
  upload: `<rect x="24" y="20" width="52" height="34" rx="3" fill="#444"/><rect x="28" y="24" width="44" height="26" fill="#16324a"/><path d="M18 58h64" stroke="#777" stroke-width="4"/>${board(126, 24)}<path d="M80 42h44" stroke="#888" stroke-width="3"/><circle r="4" cy="42" fill="#7cc4ff">${an('cx', '82;122', 1)}</circle>`,
  code: `${block(24, 22, 60, '#3b82c4')}${block(24, 42, 60, '#3f9142')}<path d="M92 42h14m-5-5 5 5-5 5" stroke="#9cc7ff" stroke-width="2" fill="none"/>${txt(114, 34, 'digitalWrite', 9).replace('</text>', an('opacity', '0;1;1;0', 2.6, '0;.3;.95;1') + '</text>')}${txt(114, 52, 'delay(500);', 9).replace('</text>', an('opacity', '0;0;1;1;0', 2.6, '0;.3;.6;.95;1') + '</text>')}`,
  panels: `<rect x="30" y="10" width="140" height="64" rx="3" fill="#1b1b1b" stroke="#555"/><g fill="#3a3a3a"><rect x="126" y="14" width="40" height="26"/><rect x="126" y="44" width="40" height="26"/></g><rect width="40" height="26" y="14" fill="#2f6fd6" opacity=".85">${an('x', '126;60;60;126', 3, '0;.4;.9;1')}</rect>`,
  layers: `${[0, 1, 2].map((k) => `<path d="M100 ${18 + k * 16}l36 13-36 13-36-13z" fill="${['#2f6fd6', '#3f9142', '#e5a03a'][k]}" opacity=".9">${mv(['0 0;0 -8;0 -8;0 0', '0 0;0 0', '0 0;0 8;0 8;0 0'][k], 2.6)}</path>`).reverse().join('')}`,
  past: `${[0, 1, 2, 3].map((k) => `<rect x="50" y="${10 + k * 17}" width="100" height="13" rx="2" fill="#3a3a3a"/>`).join('')}<rect x="50" width="100" height="13" rx="2" fill="#2f6fd6">${an('y', '61;61;27;27;61', 3, '0;.3;.4;.9;1')}</rect>${arrow('120 68;120 34;120 34;120 68', 3, '0;.35;.9;1')}`,
  text: screen(`${'Bonjour'.split('').map((c, k) => txt(14 + k * 9, 34, c, 14).replace('</text>', an('opacity', `0;0;1;1;0`, 2.8, `0;${0.08 + k * 0.07};${0.09 + k * 0.07};.96;1`) + '</text>')).join('')}`),
  value: screen(`${['21', '22', '23'].map((v, k) => txt(24, 38, v + ' °C', 16, 'opacity="0"').replace('</text>', an('opacity', [0, 1, 2].map((q) => (q === k ? '1' : '0')).join(';') + ';' + (k ? 0 : 1), 2.4).replace('<animate ', '<animate calcMode="discrete" ') + '</text>')).join('')}`),
  icon: screen(`<g transform="translate(50 31)"><path d="M0 12-11 1a6.5 6.5 0 0 1 11-8 6.5 6.5 0 0 1 11 8z" fill="#ff6b81"/><animateTransform attributeName="transform" additive="sum" type="scale" values="1;1.250;1" dur="1s" repeatCount="indefinite"/></g>`),
  bar: screen(`<rect x="16" y="26" width="68" height="12" fill="none" stroke="#dfeaff"/><rect x="18" y="28" height="8" fill="#6cb0ff">${an('width', '4;60;24;50;4', 3.2)}</rect>`),
  shape: screen(`<rect x="24" y="16" fill="none" stroke="#dfeaff" stroke-width="2">${an('width', '0;52;52;0', 2.6, '0;.5;.95;1')}${an('height', '0;30;30;0', 2.6, '0;.5;.95;1')}</rect>${arrow('24 16;76 46;76 46;24 16', 2.6, '0;.5;.95;1')}`),
  circle: screen(`<circle cx="50" cy="31" fill="none" stroke="#dfeaff" stroke-width="2">${an('r', '0;18;18;0', 2.6, '0;.5;.95;1')}</circle>`),
  line: screen(`<path d="M20 46 80 16" stroke="#dfeaff" stroke-width="2" stroke-dasharray="70">${an('stroke-dashoffset', '70;0;0;70', 2.6, '0;.5;.95;1')}</path>`),
  pages: screen(`<g>${txt(20, 34, '1 : 22 °C', 12)}${an('opacity', '1;1;0;0;1', 3, '0;.45;.5;.95;1')}</g><g>${txt(20, 34, '2 : 14:05', 12)}${an('opacity', '0;0;1;1;0', 3, '0;.45;.5;.95;1')}</g>`),
  time: `${screen(`<circle cy="31" r="7" fill="#6cb0ff">${an('cx', '16;84;16', 3)}</circle>`, 50, 2)}<path d="M50 74h100" stroke="#777" stroke-width="2"/><g fill="#ffd35c"><path d="m50 69 5 5-5 5-5-5zM100 69l5 5-5 5-5-5zM150 69l5 5-5 5-5-5z"/></g><path d="M0 66v16" stroke="#ff5a5f" stroke-width="2">${mv('50 0;150 0', 3)}</path>`,
  symbol: screen(['14 12', '42 24', '68 36'].map((p, k) => `<path transform="translate(${p})" d="M8 0 10 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z"><animate attributeName="fill" values="#6cb0ff;#6cb0ff;#ffd35c;#ffd35c;#6cb0ff" dur="2.600s" begin="${k * 0.05}s" repeatCount="indefinite"/></path>`).join('')),
  look: screen(`<rect x="6" y="8" width="88" height="13" fill="#6cb0ff">${an('height', '1;13;13;1', 2.6, '0;.3;.95;1')}</rect>${txt(30, 18, 'Titre', 9)}<path d="M14 32h60M14 42h44" stroke="#dfeaff" stroke-width="3"/>`),
  steps: `${['#3b82c4', '#3f9142', '#e5a03a', '#8b5cf6'].map((c, k) => `<circle cx="${40 + k * 40}" cy="42" r="12" fill="#3a3a3a"/><circle cx="${40 + k * 40}" cy="42" r="12" fill="${c}">${an('opacity', [0, 1, 2, 3, 4].map((q) => (q === k ? 1 : 0)).join(';'), 4)}</circle>`).join('')}<path d="M54 42h12M94 42h12M134 42h12" stroke="#777" stroke-width="2"/>`,
};

/** [where, name, sentence, picture, key] */
type Tip = [string, string, string, string, string?];
const TIPS: Tip[] = [
  ['#m-normal', 'Déplacer', 'Prends un composant et pose-le où tu veux : ses fils suivent. Dans le vide, tu déplaces la vue.', 'move', 'V'],
  ['#m-select', 'Sélection', 'Tire un cadre autour de plusieurs composants pour les déplacer ou les effacer ensemble.', 'frame', 'S'],
  ['#m-pencil', 'Fil au crayon', 'Dessine un fil d’une broche à l’autre, avec les coudes que tu veux.', 'wire', 'P'],
  ['#measure', 'Mesurer', 'Clique deux points : la distance s’affiche en centimètres, comme sur ta table.', 'measure', 'M'],
  ['#tc-add', 'Ajouter un composant', 'Choisis une LED, un écran, un capteur… Il arrive déjà branché si « câbler tout seul » est coché.', 'add', 'A'],
  ['#bb-mount', 'Plaque d’essai', 'Pose les petits composants sur une plaque, avec les fils qui partent des bons trous.', 'bread'],
  ['#c-tidy', 'Ranger les composants', 'Les aligne à droite de la carte. Ctrl+Z pour revenir.', 'tidy'],
  ['#zoom-in', 'Zoomer', 'Grossit le montage. La molette de la souris le fait aussi.', 'zoom'],
  ['#zoom-out', 'Dézoomer', 'Éloigne le montage. La molette de la souris le fait aussi.', 'zoom'],
  ['#fit', 'Tout voir', 'Cadre tout le montage dans la fenêtre.', 'zoom'],
  ['#b-undo', 'Revenir en arrière', 'Revient une action en arrière : blocs, montage ou dessins. Le panneau Historique les montre toutes.', 'undo', 'Ctrl+Z'],
  ['#b-redo', 'Refaire', 'Remet ce que tu viens d’annuler.', 'undo', 'Ctrl+Y'],
  ['#run', 'Lancer', 'Joue ton programme sur le montage à l’écran. Aucune carte n’est nécessaire.', 'run', 'F5'],
  ['#space-open', 'Espace de travail', 'Range les panneaux d’un coup selon ce que tu fais. Tu peux aussi garder ton propre rangement.', 'panels'],
  ['#steps [data-step=monter]', 'Monter ', 'Première étape : choisir les composants et tirer les fils.', 'wire', 'Alt+1'],
  ['#steps [data-step=programmer]', 'Programmer', 'Deuxième étape : assembler les blocs qui disent quoi faire.', 'blocks', 'Alt+2'],
  ['#steps [data-step=simuler]', 'Simuler', 'Troisième étape : essayer sans la carte, avec les boutons et les capteurs du montage.', 'run', 'Alt+3'],
  ['#steps [data-step=envoyer]', 'Envoyer', 'Dernière étape : le programme part sur ta vraie carte par le câble USB.', 'upload', 'Alt+4'],
  ['#ctx-opts [data-click=split-code]', 'C++ à côté', 'Montre le code que tes blocs écrivent. Clique un bloc : ses lignes s’allument.', 'code', 'Ctrl+E'],
  ['#ctx-opts [data-click=new-fn]', 'Nouvelle fonction', 'Un groupe de blocs avec un nom, à réutiliser partout dans le programme.', 'blocks'],
  ['#ctx-opts [data-click=tidy-blocks]', 'Ranger les blocs', 'Aligne les morceaux du programme les uns sous les autres.', 'tidy'],
  ['.pk-t[data-p=layers]', 'Calques', 'La liste de tout ce qu’il y a dans le projet. Un clic choisit, un double-clic renomme.', 'layers'],
  ['.pk-t[data-p=history]', 'Historique', 'Tes dernières actions, en mots. Un clic revient à ce moment.', 'past'],
  ['.dk-top [data-dk]', 'Panneaux en icônes', 'Replie la colonne pour gagner de la place. Un clic sur une icône ouvre son panneau.', 'panels'],
  ['#live-scr [data-l=arrow]', 'Choisir et déplacer', 'Prends un élément de la page et glisse-le. Maj + clic en choisit plusieurs.', 'move'],
  ['#live-scr [data-add=text]', 'Texte', 'Écris directement sur l’écran. Le bloc se crée tout seul.', 'text'],
  ['#live-scr [data-add=value]', 'Valeur', 'Affiche un capteur ou une variable : le nombre change pendant que le programme tourne.', 'value'],
  ['#live-scr [data-add=icon]', 'Icône', 'Un petit dessin tout prêt : cœur, soleil, pile, Wi-Fi…', 'icon'],
  ['#live-scr [data-add=bar]', 'Barre', 'Une jauge qui se remplit avec une valeur.', 'bar'],
  ['#live-scr [data-add=rect]', 'Rectangle', 'Tire un cadre sur l’écran, vide ou plein.', 'shape'],
  ['#live-scr [data-add=circle]', 'Cercle', 'Tire un rond sur l’écran, vide ou plein.', 'circle'],
  ['#live-scr [data-add=line]', 'Ligne', 'Tire un trait d’un point à un autre.', 'line'],
  ['#live-scr [data-add=clear]', 'Nouvelle page', 'Une page de plus : l’écran s’efface, puis montre la suite.', 'pages'],
  ['#live-scr [data-l=look]', 'Style des pages', 'Le même titre, le même cadre et les mêmes couleurs sur toutes les pages.', 'look'],
  ['#live-scr [data-foot=pages]', 'Pages', 'Toutes les pages de l’écran, en petit. Glisse-les pour changer l’ordre.', 'pages'],
  ['#live-scr [data-foot=time]', 'Ligne de temps', 'Fais bouger les éléments : place le curseur, déplace un élément, une image clé se crée.', 'time'],
  ['#live-scr [data-tab=layers]', 'Calques', 'Chaque élément de la page. L’œil le cache, le cadenas le bloque.', 'layers'],
  ['#live-scr [data-tab=symbols]', 'Symboles', 'Un groupe à poser plusieurs fois. Change-le une fois, il change partout.', 'symbol'],
  ['#live-scr [data-tab=try]', 'Essai', 'Donne de fausses valeurs aux capteurs pour voir la page réagir.', 'value'],
];

export function initTips(t: (s: string) => string, on: () => boolean, more: (el: HTMLElement) => { name: string; text: string } | null) {
  let timer = 0, card: HTMLElement | null = null, over: HTMLElement | null = null, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quiet = (el: HTMLElement) => { // the plain title would show on top
    if (el.title) (el.dataset.title = el.title), el.removeAttribute('title');
  };
  const back = (el: HTMLElement) => {
    if (el.dataset.title && !el.title) el.title = el.dataset.title;
    delete el.dataset.title;
  };
  const hide = () => {
    clearTimeout(timer);
    if (card) (last = performance.now()), card.remove(), (card = null);
    if (over) back(over);
    over = null;
  };
  const show = (el: HTMLElement, x: { name: string; text: string; pic?: string; key?: string }) => {
    if (!el.isConnected || document.querySelector('.mb-drop')) return;
    card?.remove();
    card = document.createElement('div');
    card.id = 'hover-tip';
    card.setAttribute('role', 'tooltip');
    card.innerHTML = `${x.pic ? `<svg viewBox="0 0 200 84" aria-hidden="true">${A[x.pic]}</svg>` : ''}<b>${esc(t(x.name))}${x.key ? `<kbd>${esc(x.key)}</kbd>` : ''}</b><p>${esc(t(x.text))}</p>`;
    document.body.append(card);
    if (still) card.querySelector('svg')?.pauseAnimations();
    const r = el.getBoundingClientRect(), c = card.getBoundingClientRect(), g = 8;
    const side = r.width < 60 && r.height < 60 && r.top > 100; // a tool in a column: beside it
    let left = side ? (r.right + g + c.width < innerWidth ? r.right + g : r.left - g - c.width) : r.left, top = side ? r.top : r.bottom + g;
    if (!side && top + c.height > innerHeight - 6) top = r.top - g - c.height;
    card.style.left = Math.max(6, Math.min(left, innerWidth - c.width - 6)) + 'px';
    card.style.top = Math.max(6, Math.min(top, innerHeight - c.height - 6)) + 'px';
  };
  document.addEventListener('mouseover', (e) => {
    const at = e.target as HTMLElement;
    if (over?.contains(at)) return;
    hide();
    if (!on() || (e as MouseEvent).buttons || !at.closest) return;
    const x = TIPS.find((q) => at.closest(q[0]));
    const el = x ? at.closest<HTMLElement>(x[0])! : at.closest<HTMLElement>('.palette [data-pal]');
    if (!el) return;
    const own = x ? { name: x[1], text: x[2], pic: x[3], key: x[4] } : more(el);
    if (!own) return;
    over = el;
    quiet(el);
    timer = window.setTimeout(() => show(el, own), performance.now() - last < 400 ? 80 : 650); // the next one comes at once
  });
  for (const k of ['pointerdown', 'keydown', 'wheel'] as const) document.addEventListener(k, hide, { capture: true, passive: true });
  document.addEventListener('mouseleave', hide);
  window.addEventListener('blur', hide);
}
export const TIP_SELECTORS = TIPS.map((x) => x[0]);
