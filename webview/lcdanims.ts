/* Ready-made animations for the LCD 16×2 text screen.
 * A frame = 2 lines of text + drawn cells (px: cell index 0-31 → 8 rows of 5 bits).
 * The screen holds only 8 drawn characters at once: each frame uses 8 different drawn cells at most. */

export interface TplFrame { l1: string; l2: string; ms: number; px?: Record<number, number[]> }

export const LCD_ANIM_GROUPS: [string, [string, string][]][] = [
  ['Chargement', [
    ['chargement', 'Barre de chargement'], ['barrefine', 'Barre fine (pixel par pixel)'], ['points', 'Chargement…'], ['roue', 'Roue qui tourne'],
    ['vaet', 'Va-et-vient'], ['sablier', 'Sablier'], ['batterie', 'Batterie qui se charge'], ['wifi', 'Connexion Wi-Fi'],
  ]],
  ['Texte', [
    ['defile', 'Texte qui défile'], ['machine', 'Machine à écrire'], ['clignote', 'Texte qui clignote'], ['fondu', 'Texte qui apparaît en fondu'],
    ['compte', 'Compte à rebours 3-2-1'], ['horloge', 'Horloge qui tourne'], ['rideau', 'Rideau qui se ferme'],
  ]],
  ['Effets', [
    ['vague', 'Vague'], ['egaliseur', 'Égaliseur de musique'], ['cardio', 'Battement de cœur (électro)'], ['pluie', 'Pluie'],
    ['neige', 'Neige'], ['etoiles', 'Étoiles qui scintillent'], ['feu', 'Feu de camp'],
  ]],
  ['Personnages et jeux', [
    ['pacman', 'Glouton qui mange des points'], ['coeur', 'Cœur qui bat'], ['smiley', 'Smiley qui fait un clin d’œil'], ['balle', 'Balle qui rebondit'],
    ['serpent', 'Serpent qui fait le tour'], ['voiture', 'Voiture qui passe'], ['fusee', 'Fusée qui décolle'], ['pong', 'Partie de pong'],
  ]],
];
export const LCD_ANIM_TEMPLATES: [string, string][] = LCD_ANIM_GROUPS.flatMap(([, l]) => l);

/** A drawn cell from 8 strings of 5 characters ('#' = lit). */
const gl = (...rows: string[]) => rows.map((r) => [...r.padEnd(5, '.')].reduce((v, c) => (v << 1) | (c === '#' ? 1 : 0), 0));
const FULL = () => Array(8).fill(0x1f);
const center = (s: string) => (' '.repeat(Math.max(0, Math.floor((16 - s.length) / 2))) + s).slice(0, 16);
/** A cell with only the rows from `from` to 7 lit (a bar of height 8-from). */
const barH = (h: number) => Array.from({ length: 8 }, (_, r) => (r >= 8 - h ? 0x1f : 0));
/** A cell with the first n columns lit (left to right). */
const barW = (n: number) => Array(8).fill(((0x1f << (5 - n)) & 0x1f));
/** A small round ball at pixel row y (0-6) inside a cell. */
const ballAt = (y: number) => Array.from({ length: 8 }, (_, r) => (r === y || r === y + 1 ? 0x0e : 0));
/** Same random numbers each time. */
const rnd = (() => {
  let s = 7;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
})();

export function lcdTemplateFrames(id: string): TplFrame[] {
  const F: TplFrame[] = [];
  const push = (l1: string, l2: string, ms: number, px?: Record<number, number[]>) => F.push({ l1, l2, ms, px });
  switch (id) {
    case 'chargement':
      for (let i = 0; i <= 16; i++) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < i; c++) px[16 + c] = FULL();
        push(center(`Chargement ${Math.round((i * 100) / 16)}%`), '', 150, px);
      }
      break;
    case 'barrefine':
      for (let i = 0; i <= 80; i += 2) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < Math.floor(i / 5); c++) px[16 + c] = FULL();
        if (i % 5) px[16 + Math.floor(i / 5)] = barW(i % 5);
        push(center(`${Math.round((i * 100) / 80)}%`), '', 60, px);
      }
      break;
    case 'points':
      for (let i = 0; i < 4; i++) push(center('Chargement'), center('.'.repeat(i).padEnd(3)), 300);
      break;
    case 'roue':
      for (let i = 0; i < 8; i++) push(center('Patiente ' + '|/-*'[i % 4]), '', 150);
      break;
    case 'vaet':
      for (let i = 0; i < 26; i++) {
        const k = i < 13 ? i : 26 - i;
        const px: Record<number, number[]> = {};
        for (let c = k; c < k + 3 && c < 16; c++) px[16 + c] = FULL();
        push(center('Chargement'), '', 80, px);
      }
      break;
    case 'sablier': {
      const sand = (top: number) => {
        const r = ['#####', '#...#', '.#.#.', '..#..', '..#..', '.#.#.', '#...#', '#####'].map((x) => [...x]);
        const tops = [[1, 1, 3], [2, 2, 2]]; // sand cells in the top half
        const bots = [[6, 1, 3], [5, 2, 2]];
        tops.slice(0, top).forEach(([y, a, b]) => { for (let x = a; x <= b; x++) r[y][x] = '#'; });
        bots.slice(0, 2 - top).forEach(([y, a, b]) => { for (let x = a; x <= b; x++) r[y][x] = '#'; });
        return gl(...r.map((x) => x.join('')));
      };
      for (let k = 0; k < 2; k++) for (const top of [2, 1, 0]) push(center('Patiente'), '', 400, { 23: sand(top) });
      break;
    }
    case 'batterie': {
      const mid = (r: string) => gl('#####', r, r, r, r, r, r, '#####');
      const tip = gl('.....', '.....', '##...', '##...', '##...', '##...', '.....', '.....');
      for (let lv = 0; lv <= 7; lv++) {
        const a = Math.min(4, lv), b = Math.max(0, lv - 4);
        push(center(`Charge ${Math.round((lv * 100) / 7)}%`), '', 250, { 22: mid('#' + '#'.repeat(a).padEnd(4, '.')), 23: mid('#'.repeat(b).padEnd(4, '.') + '#'), 24: tip });
      }
      break;
    }
    case 'wifi': {
      const arcs = [
        ['.....', '.....', '.....', '.....', '.....', '.....', '.....', '..#..'],
        ['.....', '.....', '.....', '.....', '.....', '.###.', '.....', '..#..'],
        ['.....', '.....', '.....', '#...#', '.###.', '.....', '.###.', '..#..'],
        ['.###.', '#...#', '.....', '.###.', '#...#', '.....', '.###.', '..#..'],
      ];
      for (let k = 0; k < 2; k++) arcs.forEach((a, i) => push(center('Connexion'), center('.'.repeat(i)), 350, { 7: gl(...a) }));
      push(center('Connecte !'), '', 900, { 7: gl(...arcs[3]) });
      break;
    }
    case 'defile': {
      const s = ' '.repeat(16) + 'Bienvenue ! Bonne journee :)' + ' '.repeat(16);
      for (let i = 0; i + 16 <= s.length; i++) push(s.slice(i, i + 16), '', 180);
      break;
    }
    case 'machine': {
      const a = 'Bonjour !', b = 'Pret a jouer ?';
      for (let i = 0; i <= a.length; i++) push(a.slice(0, i) + '_', '', 120);
      for (let i = 0; i <= b.length; i++) push(a, b.slice(0, i) + '_', 120);
      for (let k = 0; k < 3; k++) { push(a, b, 300); push(a, b + '_', 300); }
      break;
    }
    case 'clignote':
      for (let k = 0; k < 4; k++) { push(center('ATTENTION'), center('!!!'), 400); push('', '', 250); }
      break;
    case 'fondu': {
      const a = center('Arduino IDE ++'), b = center('Bienvenue');
      const order = Array.from({ length: 32 }, (_, i) => i).sort(() => rnd() - 0.5);
      for (let n = 0; n <= 32; n += 4) {
        const show = new Set(order.slice(0, n));
        const mask = (s: string, row: number) => [...s.padEnd(16)].map((c, i) => (show.has(row * 16 + i) ? c : c === ' ' ? ' ' : '.')).join('');
        push(mask(a, 0), mask(b, 1), 120);
      }
      push(a, b, 1200);
      break;
    }
    case 'compte':
      for (const s of ['3', '2', '1', 'GO !']) push(center(s), '', 700);
      break;
    case 'horloge':
      for (let s = 55; s < 65; s++) {
        const m = 59 + Math.floor(s / 60), ss = s % 60;
        const hh = m >= 60 ? '13' : '12', mm = String(m % 60).padStart(2, '0');
        push(center('Il est'), center(`${hh}:${mm}:${String(ss).padStart(2, '0')}`), 1000);
      }
      break;
    case 'rideau':
      for (let k = 0; k <= 8; k++) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < k; c++) for (const row of [0, 16]) { px[row + c] = FULL(); px[row + 15 - c] = FULL(); }
        push(center('Au revoir'), center('A bientot'), 120, px);
      }
      push('', '', 600);
      break;
    case 'vague':
      for (let t = 0; t < 24; t++) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < 16; c++) {
          const h = Math.round(4 + 3.5 * Math.sin((c + t) * 0.6)); // 1 to 8 pixels → 8 cells at most
          px[16 + c] = barH(Math.max(1, Math.min(8, h)));
        }
        push(center('Vague'), '', 90, px);
      }
      break;
    case 'egaliseur':
      for (let t = 0; t < 20; t++) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < 16; c += 2) {
          const h = 2 + Math.floor(rnd() * 14); // 2 to 15 pixels high, on the 2 lines
          px[16 + c] = barH(Math.min(8, h));
          if (h > 8) px[c] = barH(h - 8);
        }
        push('', '', 110, px);
      }
      break;
    case 'cardio': {
      // a line of 80 pixels: flat with a spike; each frame shifts it by 2 pixels
      const wave = Array.from({ length: 80 }, (_, x) => [6, 6, 6, 5, 2, 0, 7, 6][x - 30] ?? 6);
      const rowsOf = (x0: number) => Array.from({ length: 8 }, (_, r) => {
        let v = 0;
        for (let i = 0; i < 5; i++) v = (v << 1) | (wave[(x0 + i) % 80] === r ? 1 : 0);
        return v;
      });
      for (let t = 0; t < 40; t++) {
        const px: Record<number, number[]> = {};
        for (let c = 0; c < 16; c++) px[16 + c] = rowsOf((c * 5 + t * 2) % 80);
        push(center('72 bpm'), '', 70, px);
      }
      break;
    }
    case 'pluie':
    case 'neige': {
      const drop = id === 'pluie' ? (y: number) => Array.from({ length: 8 }, (_, r) => (r === y || r === y + 1 ? 0x04 : 0)) : (y: number) => Array.from({ length: 8 }, (_, r) => (r === y ? 0x04 : r === (y + 4) % 8 ? 0x10 : 0));
      const cols = [1, 4, 6, 9, 12, 14];
      for (let t = 0; t < 16; t++) {
        const px: Record<number, number[]> = {};
        cols.forEach((c, i) => {
          const y = (t * (id === 'pluie' ? 3 : 1) + i * 5) % 16; // 0-15: line 1 then line 2
          px[(y < 8 ? 0 : 16) + c] = drop(y % 7);
        });
        push('', '', id === 'pluie' ? 90 : 200, px);
      }
      break;
    }
    case 'etoiles':
      for (let t = 0; t < 12; t++) {
        const a = [...' '.repeat(16)], b = [...' '.repeat(16)];
        for (let k = 0; k < 6; k++) (rnd() < 0.5 ? a : b)[Math.floor(rnd() * 16)] = rnd() < 0.5 ? '*' : '.';
        push(a.join(''), b.join(''), 250);
      }
      break;
    case 'feu': {
      const flame = (h: number, s: number) => Array.from({ length: 8 }, (_, r) => (r >= 8 - h ? [0x04, 0x0e, 0x1f, 0x0e, 0x1b][(r + s) % 5] : 0));
      for (let t = 0; t < 16; t++) {
        const px: Record<number, number[]> = {};
        for (let c = 5; c < 11; c++) {
          const h = 3 + Math.floor(rnd() * 5) - Math.abs(c - 7.5) * 0.6;
          px[16 + c] = flame(Math.max(2, Math.min(8, Math.round(h))), (t + c) % 2);
        }
        push(center('Feu de camp'), '', 120, px);
      }
      break;
    }
    case 'pacman': {
      const open = gl('.###.', '##.##', '####.', '###..', '####.', '#####', '.###.', '.....');
      const shut = gl('.###.', '##.##', '#####', '#####', '#####', '#####', '.###.', '.....');
      for (let x = 0; x < 16; x++) {
        const dots = [...' '.repeat(16)].map((_, i) => (i > x && i % 2 === 0 ? 'o' : ' ')).join('');
        push(center('Miam miam'), dots, 180, { [16 + x]: x % 2 ? shut : open });
      }
      break;
    }
    case 'coeur': {
      const big = [gl('.....', '.....', '.##..', '####.', '#####', '#####', '#####', '.####'), gl('.....', '.....', '..##.', '.####', '#####', '#####', '#####', '####.'),
        gl('..###', '...##', '....#', '.....', '.....', '.....', '.....', '.....'), gl('###..', '##...', '#....', '.....', '.....', '.....', '.....', '.....')];
      const small = [gl('.....', '.....', '.....', '.....', '..#..', '.####', '.####', '..###'), gl('.....', '.....', '.....', '.....', '..#..', '####.', '####.', '###..'),
        gl('...##', '....#', '.....', '.....', '.....', '.....', '.....', '.....'), gl('##...', '#....', '.....', '.....', '.....', '.....', '.....', '.....')];
      for (let k = 0; k < 4; k++) {
        push('', '', 300, { 7: big[0], 8: big[1], 23: big[2], 24: big[3] });
        push('', '', 300, { 7: small[0], 8: small[1], 23: small[2], 24: small[3] });
      }
      break;
    }
    case 'smiley': {
      const eye = gl('.....', '.....', '.###.', '#####', '#####', '.###.', '.....', '.....');
      const wink = gl('.....', '.....', '.....', '.....', '#####', '.....', '.....', '.....');
      const mouthL = gl('#....', '#....', '.#...', '..###', '.....', '.....', '.....', '.....');
      const mouthR = gl('....#', '....#', '...#.', '###..', '.....', '.....', '.....', '.....');
      const mid = gl('.....', '.....', '.....', '#####', '.....', '.....', '.....', '.....');
      const face = (left: number[]) => ({ 6: left, 9: eye, 22: mouthL, 23: mid, 24: mid, 25: mouthR });
      for (let k = 0; k < 2; k++) { push('', '', 1200, face(eye)); push('', '', 350, face(wink)); }
      break;
    }
    case 'balle': {
      let y = 0, vy = 0;
      for (let x = 0; x < 32; x++) {
        vy += 1; y += vy;
        if (y > 13) { y = 13; vy = -5; }
        const c = x < 16 ? x : 31 - x;
        push('', '', 70, { [(y < 7 ? 0 : 16) + c]: ballAt(y < 7 ? y : Math.min(6, y - 7)) });
      }
      break;
    }
    case 'serpent': {
      const path = [...Array.from({ length: 16 }, (_, i) => i), ...Array.from({ length: 16 }, (_, i) => 31 - i)];
      for (let t = 0; t < 32; t++) {
        const px: Record<number, number[]> = {};
        for (let k = 0; k < 5; k++) px[path[(t + k) % 32]] = k === 4 ? gl('.###.', '#####', '#.#.#', '#####', '#####', '#####', '.###.', '.....') : gl('.....', '.###.', '#####', '#####', '#####', '.###.', '.....', '.....');
        push('', '', 110, px);
      }
      break;
    }
    case 'voiture': {
      const back = gl('.....', '.....', '..###', '.####', '#####', '#####', '.##..', '.##..');
      const front = gl('.....', '.....', '#....', '##...', '#####', '#####', '..##.', '..##.');
      for (let x = -2; x < 17; x++) {
        const px: Record<number, number[]> = {};
        if (x >= 0 && x < 16) px[16 + x] = back;
        if (x + 1 >= 0 && x + 1 < 16) px[16 + x + 1] = front;
        push(center('Vroum !'), '', 110, px);
      }
      break;
    }
    case 'fusee': {
      const nose = gl('..#..', '.###.', '.###.', '.#.#.', '.###.', '.###.', '#####', '#.#.#');
      const fire = (k: number) => gl(k ? '.#.#.' : '..#..', k ? '..#..' : '.#.#.', '.....', '.....', '.....', '.....', '.....', '.....');
      for (const s of ['3', '2', '1']) push(center(s), '', 600, { 23: nose });
      for (let k = 0; k < 4; k++) push(center('Decollage !'), '', 150, { 23: nose });
      for (let k = 0; k < 6; k++) push(center('Decollage !'), '', 150, { 7: nose, 23: fire(k % 2) });
      push(center('En orbite !'), '', 900);
      break;
    }
    case 'pong': {
      const padL = gl('#....', '#....', '#....', '#....', '#....', '#....', '.....', '.....');
      const padR = gl('....#', '....#', '....#', '....#', '....#', '....#', '.....', '.....');
      let x = 2, y = 3, dx = 1, dy = 1;
      for (let t = 0; t < 42; t++) {
        x += dx; y += dy;
        if (x <= 1 || x >= 14) dx = -dx;
        if (y <= 0 || y >= 13) dy = -dy;
        const ly = Math.max(0, Math.min(1, Math.round(y / 13))), ry = ly;
        const px: Record<number, number[]> = { [ly * 16]: padL, [ry * 16 + 15]: padR };
        px[(y < 7 ? 0 : 16) + x] = ballAt(y < 7 ? Math.min(6, y) : Math.min(6, y - 7));
        push('', '', 90, px);
      }
      break;
    }
  }
  return F;
}
