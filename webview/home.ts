/* Welcome page: what to make, as cards (examples by theme, lessons, my projects). */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const GROUPS: [string, [string, string, string][]][] = [
  ['Premiers pas', [['blink', '💡', 'Clignotement'], ['feu', '🚦', 'Feu tricolore'], ['piano', '🎹', 'Piano 4 touches'], ['de', '🎲', 'Dé électronique'], ['servopot', '🦾', 'Servo et potentiomètre']]],
  ['Écrans et menus', [['menu', '🧭', 'Menu sur LCD'], ['pages', '📄', 'Station météo à pages'], ['tft', '🌈', 'Tableau de bord couleur'], ['matrice', '🟩', 'Matrice de LEDs'], ['meteo', '🌤', 'Station météo OLED'], ['courbes', '📈', 'Textes et courbes']]],
  ['Mini-jeux', [['dino', '🦖', 'Le dino qui saute'], ['pommes', '🍎', 'Attrape les pommes'], ['simon', '🧠', 'Jeu Simon'], ['chrono', '⏱', 'Chrono de réflexe']]],
  ['Capteurs et modules', [['radar', '📡', 'Radar de recul'], ['alarme', '🚨', 'Alarme gaz'], ['encodeur', '🎚', 'Volume à la molette'], ['ventilo', '🌀', 'Ventilateur automatique'], ['horloge', '🕰', 'Horloge'], ['veilleuse', '🌙', 'Veilleuse à détecteur'], ['code', '🔐', 'Verrou au clavier'], ['joystick', '🕹', 'Moteur au joystick']]],
  ['Son et communication', [['musique', '🎵', 'Boîte à musique'], ['perroquet', '🦜', 'Perroquet (moniteur série)'], ['evenements', '👆', 'Compteur d’appuis']]],
];

export interface HomeHost {
  example: (id: string) => void;
  blank: () => void;
  projects: () => void;
  lessons: () => [string, () => void][];
  showAtStart: boolean;
  setShowAtStart: (on: boolean) => void;
}

export function openHome(host: HomeHost, known: Set<string>) {
  document.getElementById('home')?.remove();
  const box = document.createElement('div');
  box.id = 'home';
  const lessons = host.lessons();
  box.innerHTML = `<div class="home-panel">
    <div class="home-head"><div><h2>Que veux-tu créer ?</h2><p class="hint">Choisis un exemple pour démarrer, ou pars d’une page blanche.</p></div><button data-a="close" title="Fermer (Échap)">✕</button></div>
    <div class="home-actions">
      <button class="home-big primary" data-a="blank"><span>✨</span>Nouveau projet vide</button>
      <button class="home-big" data-a="projects"><span>📁</span>Mes projets</button>
    </div>
    ${GROUPS.map(([title, items]) => {
      const ok = items.filter(([id]) => known.has(id));
      return ok.length ? `<h3>${esc(title)}</h3><div class="home-cards">${ok.map(([id, emoji, label]) => `<button class="home-card" data-ex="${id}"><span class="home-emoji">${emoji}</span><span>${esc(label)}</span></button>`).join('')}</div>` : '';
    }).join('')}
    ${lessons.length ? `<h3>Leçons guidées</h3><div class="home-cards">${lessons.map(([t], i) => `<button class="home-card" data-lesson="${i}"><span class="home-emoji">🎓</span><span>${esc(t)}</span></button>`).join('')}</div>` : ''}
    <label class="home-foot"><input type="checkbox" data-a="atstart"${host.showAtStart ? ' checked' : ''}> Afficher cet accueil quand le projet est vide</label>
  </div>`;
  const close = () => {
    box.remove();
    document.removeEventListener('keydown', esc_);
  };
  const esc_ = (e: KeyboardEvent) => e.key === 'Escape' && close();
  document.addEventListener('keydown', esc_);
  box.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === box) return close();
    const ex = t.closest<HTMLElement>('[data-ex]')?.dataset.ex;
    if (ex) {
      close();
      return host.example(ex);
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
}
