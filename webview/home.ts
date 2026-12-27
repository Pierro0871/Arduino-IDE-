/* Home page, like the Adobe apps: a column on the left (new, open, pages), then what can be started, with real pictures. */
import { icon } from './icons';
import { follow } from './lively';
import { t } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const GROUPS: [string, string[]][] = [
  ['Pour la maison', ['minuteur', 'reveil', 'coffre', 'parking', 'thermostat', 'incendie', 'antivol', 'journal', 'sonnette', 'maison', 'arrosage', 'balance', 'fenetre', 'badge']],
  ['Mini-jeux', ['duel', 'boule', 'ciseaux', 'score', 'dino', 'pommes', 'simon', 'chrono']],
  ['Lumières et décoration', ['guirlande', 'cheminee', 'ambiance', 'vumetre', 'veilleuse', 'matrice']],
  ['Premiers pas', ['feu', 'blink', 'piano', 'de', 'servopot', 'evenements', 'compteur7', 'de7']],
  ['Écrans et menus', ['tactile', 'thermo7', 'menu', 'pages', 'horloge', 'tft', 'meteo', 'thermo', 'courbes']],
  ['Capteurs et modules', ['bras', 'radar', 'alarme', 'niveau', 'encodeur', 'ventilo', 'joystick']],
  ['Son et communication', ['musique', 'carillon', 'perroquet', 'code', 'telecommande']],
];
/** The examples shown on the first page. */
const PICKS = ['minuteur', 'boule', 'coffre', 'guirlande', 'tactile', 'reveil', 'feu', 'radar', 'dino', 'maison'];

export interface Recent { id: string; name: string; date: number; thumb?: string }
export type Page = 'home' | 'recent' | 'examples' | 'learn' | 'tools';
export interface HomeHost {
  /** Something to create or open was chosen: an example, a saved project, « blank », « wizard »… */
  choose: (kind: string, arg?: string) => void;
  /** Settings of the board and of the software: they open over the home page. */
  tool: (name: string) => void;
  /** The IDE has just started: the last sketch can be taken up again, and a choice takes a moment (a new window opens). */
  start?: { resume?: string; back: () => void };
  lessons: string[];
  showAtStart: boolean;
  setShowAtStart: (on: boolean) => void;
  /** Address of a picture of the extension. */
  pic: (name: string) => string;
  /** Asks for the saved projects; setRecent is called when they arrive. */
  askRecent?: () => void;
  demos: string[];
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Labels are « Exemple : radar de recul (ultrason, LCD) »: a title and what it is made of. */
function split(label: string): [string, string] {
  const m = t(label).replace(/^[^:]*:\s*/, '').match(/^(.*?)(?:\s*\((.*)\))?$/)!;
  return [m[1].charAt(0).toUpperCase() + m[1].slice(1), (m[2] ?? '').replace(/^./, (c) => c.toUpperCase())];
}

export function openHome(host: HomeHost, labels: Record<string, string>, first: Page = 'home'): { failed: () => void; setRecent: (items: Recent[]) => void } {
  document.getElementById('home')?.remove();
  const box = document.createElement('div');
  box.id = 'home';
  box.className = 'home-adobe';
  const { lessons, demos } = host;
  const known = (ids: string[]) => ids.filter((id) => labels[id]);
  const card = (id: string) => {
    const [name, made] = split(labels[id]);
    return `<button class="hm-card" data-ex="${id}" data-find="${esc(plain(name + ' ' + made))}"><img loading="lazy" src="${esc(host.pic('ex/' + id + '.webp'))}" alt=""><span class="hm-cap">${esc(name)}</span><small>${esc(made)}</small></button>`;
  };
  const start = (a: string, ic: string, name: string, what: string, main = false) => `<button class="hm-start${main ? ' main' : ''}" data-a="${a}"><i>${icon(ic, 22)}</i><b>${esc(t(name))}</b><small>${esc(t(what))}</small></button>`;
  const row = (attr: string, ic: string, name: string) => `<button class="hm-row" ${attr}><i>${icon(ic)}</i><span>${esc(t(name))}</span></button>`;
  const link = (p: Page, ic: string, name: string) => `<button data-page="${p}">${icon(ic)}<span>${esc(t(name))}</span></button>`;
  box.innerHTML = `
  <nav class="hm-nav">
    <div class="hm-brand">${icon('chip', 22)}<b>${document.documentElement.dataset.studio ? 'Arduino IDE ++' : 'Blocs Arduino'}</b></div>
    <button class="hm-new primary" data-a="blank">${esc(t('Nouveau projet'))}</button>
    <button class="hm-open" data-a="projects">${esc(t('Ouvrir…'))}</button>
    <div class="hm-links">${link('home', 'home', 'Accueil')}${link('recent', 'folder', 'Mes projets')}${link('examples', 'blocks', 'Exemples')}${link('learn', 'book', 'Apprendre')}${link('tools', 'gear', 'Carte et réglages')}</div>
    <label class="hm-foot"><input type="checkbox" data-a="atstart"${host.showAtStart ? ' checked' : ''}> ${esc(t('Afficher l’accueil au démarrage'))}</label>
  </nav>
  <main class="hm-main">
    <button class="hm-close" data-a="close" title="${esc(t('Fermer (Échap)'))}" aria-label="${esc(t('Fermer (Échap)'))}">${icon('close')}</button>
    <section data-in="home">
      <h1>${esc(t('Que veux-tu créer ?'))}</h1>
      ${host.start?.resume ? `<button class="hm-resume" data-a="close">${icon('clock', 20)}<span>${esc(t('Reprendre mon dernier programme'))}</span><b>${esc(host.start.resume)}</b></button>` : ''}
      <div class="hm-starts">
        ${start('blank', 'plus', 'Projet vide', 'Choisis tes composants, puis assemble les blocs', true)}
        ${start('phrase', 'bulb', 'Dis-moi ce que tu veux', '« Allume la LED quand il fait noir »')}
        ${start('wizard', 'gear', 'Assistant de projet', 'Station météo, alarme… montage et blocs prêts')}
        ${start('games', 'sprite', 'Créer un jeu', 'Course, serpent, casse-briques sur écran OLED')}
        ${start('code', 'code', 'Écrire en C++', document.documentElement.dataset.studio ? 'Le programme complet au clavier, avec l’aide à la frappe' : 'L’éditeur de code de l’Arduino IDE, sans les blocs')}
      </div>
    </section>
    <section data-in="home recent"><h2>${esc(t('Mes projets'))}</h2><div class="hm-recent"><p class="hm-empty">${esc(t('Chargement…'))}</p></div></section>
    <section data-in="home"><h2>${esc(t('Partir d’un exemple'))} <button class="hm-more" data-page="examples">${esc(t('Voir tous les exemples'))}</button></h2><div class="hm-cards">${known(PICKS).map(card).join('')}</div></section>
    <section data-in="examples">
      <h1>${esc(t('Exemples'))}</h1>
      <input type="search" class="hm-find" placeholder="${esc(t('Chercher : écran, moteur, jeu…'))}">
      ${GROUPS.map(([title, ids]) => `<div class="hm-group"><h2>${esc(t(title))}</h2><div class="hm-cards">${known(ids).map(card).join('')}</div></div>`).join('')}
      <p class="hm-empty hm-none" hidden>${esc(t('Aucun exemple ne correspond.'))}</p>
    </section>
    <section data-in="learn">
      <h1>${esc(t('Apprendre'))}</h1>
      ${lessons.length ? `<h2>${esc(t('Leçons pas à pas'))}</h2><p class="hm-sub">${esc(t('Des bulles te guident, et tu fais chaque geste.'))}</p><div class="hm-rows">${lessons.map((n, i) => row(`data-lesson="${i}"`, 'book', n)).join('')}</div>` : ''}
      ${demos.length ? `<h2>${esc(t('Tutoriels vidéo'))}</h2><p class="hm-sub">${esc(t('Regarde le logiciel faire, en une demi-minute.'))}</p><div class="hm-rows">${demos.map((n, i) => row(`data-demo="${i}"`, 'play', n)).join('')}</div>` : ''}
    </section>
    <section data-in="tools">
      <h1>${esc(t('Carte et réglages'))}</h1>
      <div class="hm-rows">${row('data-tool="board"', 'usb', 'Ma carte')}${row('data-tool="libs"', 'library', 'Bibliothèques Arduino')}${row('data-tool="update"', 'sync', 'Mise à jour')}${row('data-tool="prefs"', 'gear', 'Préférences')}${row('data-tool="settings"', 'tools', 'Réglages de l’extension')}${row('data-tool="report"', 'warn', 'Signaler un problème')}</div>
    </section>
  </main>`;
  const close = () => {
    box.remove();
    document.removeEventListener('keydown', onKey);
  };
  const leave = () => (close(), host.start?.back());
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('body > * > .dr-panel:not(#shortcuts > *)') && !box.classList.contains('busy') && leave();
  document.addEventListener('keydown', onKey);
  follow(box.querySelector<HTMLElement>('.hm-links'), 'button.on');
  const main = box.querySelector<HTMLElement>('.hm-main')!;
  const show = (p: Page) => {
    box.querySelectorAll<HTMLElement>('[data-in]').forEach((s) => (s.hidden = !s.dataset.in!.split(' ').includes(p)));
    box.querySelectorAll<HTMLElement>('.hm-links button').forEach((b) => b.classList.toggle('on', b.dataset.page === p));
    main.scrollTop = 0;
  };
  // a picture that is missing leaves its place empty, not a broken image
  box.addEventListener('error', (e) => e.target instanceof HTMLImageElement && (e.target.style.visibility = 'hidden'), true);
  box.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!el) return;
    const d = el.dataset;
    if (d.page) return show(d.page as Page);
    if (d.tool) return host.tool(d.tool);
    if (d.a === 'close') return leave();
    const pick: [string, string?] | null = d.ex ? ['example', d.ex] : d.recent ? ['recent', d.recent] : d.demo ? ['demo', d.demo] : d.lesson ? ['lesson', d.lesson] : d.a ? [d.a] : null;
    if (!pick) return;
    if (host.start) {
      // the new window takes a few seconds: the page stays, and says so
      box.classList.add('busy');
      box.insertAdjacentHTML('beforeend', `<div class="hm-wait"><p><i class="hm-spin"></i>${esc(t('Ouverture d’un nouveau projet…'))}</p></div>`);
    } else close();
    host.choose(...pick);
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.a === 'atstart') host.setShowAtStart(el.checked);
  });
  box.querySelector<HTMLInputElement>('.hm-find')!.addEventListener('input', (e) => {
    const words = plain((e.target as HTMLInputElement).value).split(/\s+/).filter(Boolean);
    let any = false;
    box.querySelectorAll<HTMLElement>('.hm-group').forEach((g) => {
      const inTitle = words.every((w) => plain(g.querySelector('h2')!.textContent!).includes(w));
      let n = 0;
      g.querySelectorAll<HTMLElement>('.hm-card').forEach((c) => {
        c.hidden = !(inTitle || words.every((w) => c.dataset.find!.includes(w)));
        if (!c.hidden) n++;
      });
      g.hidden = !n;
      any ||= n > 0;
    });
    box.querySelector<HTMLElement>('.hm-none')!.hidden = any;
  });
  document.body.appendChild(box);
  show(first);
  const setRecent = (items: Recent[]) => {
    const list = box.querySelector('.hm-recent');
    if (!list) return;
    list.innerHTML = items.length
      ? [...items].sort((a, b) => b.date - a.date).map((r) => `<button class="hm-card" data-recent="${esc(r.id)}">${r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : `<span class="hm-noimg">${icon('board', 28)}</span>`}<span class="hm-cap">${esc(r.name)}</span><small>${new Date(r.date).toLocaleDateString('fr-FR')}</small></button>`).join('')
      : `<p class="hm-empty">${esc(t('Rien pour l’instant. Avec Fichier › Mes projets…, tu gardes tes créations ici.'))}</p>`;
  };
  if (host.askRecent) host.askRecent();
  else setRecent([]);
  const failed = () => {
    box.classList.remove('busy');
    box.querySelector('.hm-wait')?.remove();
    main.querySelector('.hm-fail')?.remove();
    main.insertAdjacentHTML('afterbegin', `<p class="hm-fail">${esc(t('Le nouveau projet ne s’est pas ouvert. Réessaie, ou fais Fichier › Nouveau dans l’Arduino IDE.'))}</p>`);
  };
  return { setRecent, failed };
}
