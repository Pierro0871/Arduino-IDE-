/* Welcome page: what to make, as cards (examples by theme, lessons, my projects). */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const GROUPS: [string, [string, string, string][]][] = [
  ['Premiers pas', [['blink', '💡', 'Clignotement'], ['feu', '🚦', 'Feu tricolore'], ['piano', '🎹', 'Piano 4 touches'], ['de', '🎲', 'Dé électronique'], ['servopot', '🦾', 'Servo et potentiomètre']]],
  ['Écrans et menus', [['menu', '🧭', 'Menu sur LCD'], ['pages', '📄', 'Station météo à pages'], ['tft', '🌈', 'Tableau de bord couleur'], ['matrice', '🟩', 'Matrice de LEDs'], ['meteo', '🌤', 'Station météo OLED'], ['courbes', '📈', 'Textes et courbes']]],
  ['Mini-jeux', [['dino', '🦖', 'Le dino qui saute'], ['pommes', '🍎', 'Attrape les pommes'], ['simon', '🧠', 'Jeu Simon'], ['chrono', '⏱', 'Chrono de réflexe']]],
  ['Capteurs et modules', [['radar', '📡', 'Radar de recul'], ['alarme', '🚨', 'Alarme gaz'], ['encodeur', '🎚', 'Volume à la molette'], ['ventilo', '🌀', 'Ventilateur automatique'], ['horloge', '🕰', 'Horloge'], ['veilleuse', '🌙', 'Veilleuse à détecteur'], ['code', '🔐', 'Verrou au clavier'], ['joystick', '🕹', 'Moteur au joystick']]],
  ['Son et communication', [['musique', '🎵', 'Boîte à musique'], ['perroquet', '🦜', 'Perroquet (moniteur série)'], ['evenements', '👆', 'Compteur d’appuis']]],
];

export interface Recent { id: string; name: string; date: number; thumb?: string }
export interface HomeHost {
  example: (id: string) => void;
  blank: () => void;
  projects: () => void;
  lessons: () => [string, () => void][];
  showAtStart: boolean;
  setShowAtStart: (on: boolean) => void;
  /** Asks for the saved projects; setRecent is called when they arrive. */
  askRecent?: () => void;
  wizard?: () => void;
  games?: () => void;
  demos?: () => [string, () => void][];
  openRecent?: (id: string) => void;
}

const LOGO = '<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="10" height="10" rx="1"/><path d="M8 2.5v2.5M12 2.5v2.5M8 15v2.5M12 15v2.5M2.5 8H5M2.5 12H5M15 8h2.5M15 12h2.5"/></svg>';

/** Home page, like the Adobe apps: a column on the left (new, open, sections), recent projects, lessons and examples. */
export function openHome(host: HomeHost, known: Set<string>): { setRecent: (items: Recent[]) => void } {
  document.getElementById('home')?.remove();
  const box = document.createElement('div');
  box.id = 'home';
  box.className = 'home-adobe';
  const lessons = host.lessons();
  const demos = host.demos?.() ?? [];
  const groups = GROUPS.map(([title, items]) => [title, items.filter(([id]) => known.has(id))] as const).filter(([, l]) => l.length);
  box.innerHTML = `
  <nav class="hm-nav">
    <div class="hm-brand">${LOGO}<b>Blocs Arduino</b></div>
    <button class="hm-new" data-a="blank">＋ Nouveau projet</button>
    <button class="hm-open" data-a="projects">Ouvrir…</button>
    <div class="hm-links">
      <button class="on" data-go="hm-top">Accueil</button>
      <button data-go="hm-recent">Récents</button>
      ${lessons.length || demos.length ? '<button data-go="hm-learn">Apprendre</button>' : ''}
      <button data-go="hm-examples">Exemples</button>
    </div>
    <label class="hm-foot"><input type="checkbox" data-a="atstart"${host.showAtStart ? ' checked' : ''}> Afficher l’accueil au démarrage</label>
  </nav>
  <main class="hm-main">
    <button class="hm-close" data-a="close" title="Fermer (Échap)">✕</button>
    <section id="hm-top" class="hm-hero">
      <h1>Bienvenue dans Blocs Arduino</h1>
      <p>Assemble des blocs, câble ton montage, simule-le, puis envoie-le sur ta carte.</p>
      <div class="hm-quick">
        <button data-a="blank"><span class="hm-q-ic">＋</span><b>Partir de zéro</b><small>Un projet vide, à toi de jouer</small></button>
        ${host.wizard ? '<button data-a="wizard"><span class="hm-q-ic">🧙</span><b>Assistant de projet</b><small>Station météo, alarme, radar… montage et blocs faits pour toi</small></button>' : ''}
        ${lessons.length ? '<button data-go="hm-learn"><span class="hm-q-ic">🎓</span><b>Suivre une leçon</b><small>Pas à pas, avec des bulles d’aide</small></button>' : ''}
        ${host.games ? '<button data-a="games"><span class="hm-q-ic">🎮</span><b>Créer un jeu</b><small>Course, serpent, casse-briques… sur écran OLED</small></button>' : ''}
        <button data-go="hm-examples"><span class="hm-q-ic">⚡</span><b>Partir d’un exemple</b><small>Un montage qui marche déjà</small></button>
      </div>
    </section>
    <section id="hm-recent"><h2>Récents</h2><div class="hm-recent"><p class="hm-empty">Chargement…</p></div></section>
    ${lessons.length || demos.length ? `<section id="hm-learn"><h2>Apprendre</h2>${demos.length ? `<h3>Tutoriels vidéo</h3><div class="hm-cards">${demos.map(([t], i) => `<button class="hm-card" data-demo="${i}"><span class="hm-tile t${(i + 3) % 6}">▶</span><span class="hm-cap">${esc(t)}</span></button>`).join('')}</div>` : ''}${lessons.length ? `<h3>Leçons guidées</h3><div class="hm-cards">${lessons.map(([t], i) => `<button class="hm-card" data-lesson="${i}"><span class="hm-tile t${i % 6}">🎓</span><span class="hm-cap">${esc(t)}</span></button>`).join('')}</div>` : ''}</section>` : ''}
    <section id="hm-examples"><h2>Exemples</h2>
      ${groups.map(([title, items], g) => `<h3>${esc(title)}</h3><div class="hm-cards">${items.map(([id, emoji, label]) => `<button class="hm-card" data-ex="${id}"><span class="hm-tile t${g % 6}">${emoji}</span><span class="hm-cap">${esc(label)}</span></button>`).join('')}</div>`).join('')}
    </section>
  </main>`;
  const close = () => {
    box.remove();
    document.removeEventListener('keydown', esc_);
  };
  const esc_ = (e: KeyboardEvent) => e.key === 'Escape' && close();
  document.addEventListener('keydown', esc_);
  const main = box.querySelector<HTMLElement>('.hm-main')!;
  box.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const go = t.closest<HTMLElement>('[data-go]')?.dataset.go;
    if (go) {
      box.querySelector(`#${go}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      box.querySelectorAll('.hm-links button').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.go === go));
      return;
    }
    const ex = t.closest<HTMLElement>('[data-ex]')?.dataset.ex;
    if (ex) {
      close();
      return host.example(ex);
    }
    const rc = t.closest<HTMLElement>('[data-recent]')?.dataset.recent;
    if (rc) {
      close();
      return host.openRecent?.(rc);
    }
    const dm = t.closest<HTMLElement>('[data-demo]')?.dataset.demo;
    if (dm !== undefined) {
      close();
      return demos[Number(dm)][1]();
    }
    const ls = t.closest<HTMLElement>('[data-lesson]')?.dataset.lesson;
    if (ls !== undefined) {
      close();
      return lessons[Number(ls)][1]();
    }
    const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close') close();
    else if (a === 'blank') {
      close();
      host.blank();
    } else if (a === 'games') {
      close();
      host.games?.();
    } else if (a === 'wizard') {
      close();
      host.wizard?.();
    } else if (a === 'projects') {
      close();
      host.projects();
    }
  });
  box.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.a === 'atstart') host.setShowAtStart(t.checked);
  });
  document.body.appendChild(box);
  main.scrollTop = 0;
  const setRecent = (items: Recent[]) => {
    const host2 = box.querySelector('.hm-recent');
    if (!host2) return;
    const list = [...items].sort((a, b) => b.date - a.date).slice(0, 8);
    host2.innerHTML = list.length
      ? list.map((r) => `<button class="hm-rcard" data-recent="${esc(r.id)}">${r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : '<span class="hm-noimg">▦</span>'}<span class="hm-cap">${esc(r.name)}</span><small>${new Date(r.date).toLocaleDateString('fr-FR')}</small></button>`).join('')
      : '<p class="hm-empty">Pas encore de projet enregistré : « Fichier › Mes projets… » garde tes créations ici.</p>';
  };
  if (host.askRecent) host.askRecent();
  else setRecent([]);
  return { setRecent };
}
