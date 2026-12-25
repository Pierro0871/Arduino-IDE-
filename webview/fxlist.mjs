/* The ready-made screen effects. Each one says how a grid of w × h squares looks at step k: 0 off, 1 lit, 2 half lit (a trail), 3 the setting (a frame).
 * They are written ONCE, in the small language that C++ and JavaScript share; `npm run build` makes fxgen.ts from them: the C++ of the board and the preview
 * can then never differ. Rules: whole numbers that stay under 32767 (Arduino Uno), k is under 10080, and
 * D(a, b) divides, R(a, b) is a random number 0-255 (always the same one for a and b), S(a) a sine -16…16 (64 steps a turn), T(k, n) goes 0…n…0,
 * O(X, Y) the eighth of a turn 0-7. Every effect moves to the right: the other directions turn the grid. */
const CADRE = 'if (h > 3 && w > 3) { if (x == 0 || y == 0 || x == w - 1 || y == h - 1) return 3; if (h > 6 && w > 6 && (x == 1 || y == 1 || x == w - 2 || y == h - 2)) return 0; }';
/** The centre of the grid is at 0, in half squares; m: the smallest side. */
const C = 'int X = 2 * x - w + 1, Y = 2 * y - h + 1, m = min(w, h);';
/** A distance to the centre without square root. */
const DIST = `${C} int a = max(abs(X), abs(Y)), b = min(abs(X), abs(Y)), d = D(a + D(b * 3, 8), 2);`;
/** An arrow of length L that starts at p. */
const FLECHE = (p) => `int q = min(w, h), Y = abs(2 * y - h + 1), L = min(w, max(3, D(q * 5, 4))), t = D(q + 1, 2), u = x - (${p}); bool dans = u >= 0 && u < L && (u >= L - t ? Y <= 2 * (L - 1 - u) + (q & 1 ? 0 : 1) : Y <= max(1, D(q, 3)));`;

/** [id, group, name, usual direction (0 right, 1 left, 2 down, 3 up), ms per step, code] */
export const FX = [
  // Loading
  ['barre', 'Chargement', 'Barre qui se remplit', 0, 60, `${CADRE} return x < D(w * (k % 46), 40);`],
  ['blocs', 'Chargement', 'Barre par blocs', 0, 180, `${CADRE} int c = max(2, D(w + 5, 10)); return x % c < c - 1 && D(x, c) < k % (D(w, c) + 3);`],
  ['rayures', 'Chargement', 'Barre rayée qui avance', 0, 80, `${CADRE} int s = max(2, D(w, 10)); return (x + y + 2 * s - k % (2 * s)) % (2 * s) < s ? 1 : 2;`],
  ['vaetvient', 'Chargement', 'Va-et-vient', 0, 60, `int L = max(1, D(w, 4)), p = D((w - L) * T(k, 24), 24); return x >= p && x < p + L;`],
  ['scanner', 'Chargement', 'Scanner avec traînée', 0, 50, `int s = max(1, D(w, 14)), p = D((w - 1) * T(k, 28), 28), d = abs(x - p); return d < s ? 1 : d < 3 * s ? 2 : 0;`],
  ['centre', 'Chargement', 'Depuis le centre', 0, 60, `return abs(2 * x - w + 1) < D(w * (k % 46), 40);`],
  ['points', 'Chargement', 'Trois points', 0, 350, `int c = max(1, D(w, 3)), i = D(x, c), r = D(min(c, h), 4); if (i > 2) return 0; int a = 2 * (x - i * c) - c + 1, b = 2 * y - h + 1; if (r < 1 ? a < -1 || a > 0 || b < -1 || b > 0 : a * a + b * b > 4 * r * r) return 0; return i < k % 4 ? 1 : 2;`],
  ['roue', 'Chargement', 'Roue qui tourne', 0, 110, `${C} int d = X * X + Y * Y; if (d > m * m || d * 4 < m * m) return 0; int t = (k + 8 - O(X, Y)) & 7; return t == 0 ? 1 : t < 4 ? 2 : 0;`],
  ['batterie', 'Chargement', 'Batterie qui se charge', 0, 350, `int t = max(1, D(w, 12)), v = w - t; if (x >= v) return y >= D(h, 3) && y < h - D(h, 3) ? 3 : 0; if (h > 3 && (x == 0 || y == 0 || x == v - 1 || y == h - 1)) return 3; if (h > 6 && (x == 1 || y == 1 || x == v - 2 || y == h - 2)) return 0; return D(x * 5, v) < k % 7;`],
  ['liquide', 'Chargement', 'Liquide qui monte', 3, 90, `int v = D(w * (k % 48), 40); return x < v + D(S(D(y * 64, h) + (k & 15) * 4) * max(1, D(w, 12)), 16);`],
  ['pixels', 'Chargement', 'Pixels qui se posent', 0, 80, `int c = max(1, D(min(w, h), 8)); return R(D(x, c), D(y, c)) < (k % 40) * 8;`],
  ['sablier', 'Chargement', 'Sablier', 3, 110, `${C} int a = abs(X), p = k % (m + 6); if (abs(Y) > a || a >= m) return 0; if (X > 0) return a < m - p ? 1 : 2; return a >= m - p ? 1 : 2;`],
  // Arrows
  ['fleche', 'Flèches', 'Flèche qui avance', 0, 50, `${FLECHE('D((w + L) * (k % 40), 40) - L + 1')} return dans;`],
  ['chevrons', 'Flèches', 'Chevrons qui défilent', 0, 70, `int s = max(1, D(min(w, h), 4)), P = 3 * s, a = D(abs(2 * y - h + 1), 2); return (x + a + P - k % P) % P < s;`],
  ['chevrons3', 'Flèches', 'Trois chevrons', 0, 180, `int a = D(abs(2 * y - h + 1), 2), c = max(2, D(min(w, h + 4), 3)), u = x + a - D(w - 3 * c, 2) - D(h, 4); if (u < 0 || a >= 2 * c) return 0; int i = D(u, c); return i < 3 && u % c < max(1, D(c, 2)) ? (i == k % 4 ? 1 : 2) : 0;`],
  ['clignotant', 'Flèches', 'Flèche qui clignote', 0, 400, `${FLECHE('D(w - L, 2)')} return dans && k % 2 == 0;`],
  ['flecheplein', 'Flèches', 'Flèche qui se remplit', 0, 90, `${FLECHE('D(w - L, 2)')} return dans ? (u < k % (L + 5) ? 1 : 2) : 0;`],
  ['versmilieu', 'Flèches', 'Flèches vers le milieu', 0, 80, `int s = max(1, D(min(w, h), 5)), P = 3 * s, a = D(abs(2 * y - h + 1), 2), u = min(x, w - 1 - x); return (u + a + P - k % P) % P < s;`],
  ['versbords', 'Flèches', 'Flèches vers les bords', 0, 80, `int s = max(1, D(min(w, h), 5)), P = 3 * s, a = D(abs(2 * y - h + 1), 2), u = max(x, w - 1 - x); return (u + a + P - k % P) % P < s;`],
  // Blinking
  ['clignote', 'Clignotements', 'Tout clignote', 0, 400, `return k % 2 == 0;`],
  ['flash', 'Clignotements', 'Double flash', 0, 90, `return k % 10 == 0 || k % 10 == 2;`],
  ['gyrophare', 'Clignotements', 'Gyrophare', 0, 90, `return k % 2 == 0 && (2 * x < w) == (k % 8 < 4);`],
  ['damier', 'Clignotements', 'Damier qui s’inverse', 0, 450, `int c = max(1, D(min(w, h), 4)); return (D(x, c) + D(y, c) + k) % 2;`],
  ['cadre', 'Clignotements', 'Cadre qui clignote', 0, 400, `int e = max(1, D(min(w, h), 8)); return k % 2 == 0 && (x < e || y < e || x >= w - e || y >= h - e);`],
  ['respire', 'Clignotements', 'Rond qui respire', 0, 60, `${C} int r = D(m * (11 + D(S((k & 31) * 2), 3)), 16); return X * X + Y * Y <= r * r;`],
  ['alerte', 'Clignotements', 'Triangle attention', 3, 400, `${C} int a = abs(Y); if (X < -m || 2 * a > m - X) return 0; if (m > 7 && a <= D(m, 8) && ((X >= 0 - D(m, 3) && X < D(m, 3)) || (X > 0 - D(m * 4, 5) && X < 0 - D(m, 2)))) return 0; return k % 2 == 0 ? 1 : 2;`],
  ['croix', 'Clignotements', 'Croix qui clignote', 0, 400, `${C} return k % 2 == 0 && max(abs(X), abs(Y)) < m && abs(abs(X) - abs(Y)) <= D(m, 5);`],
  ['coeur', 'Clignotements', 'Cœur qui bat', 3, 120, `${C} if (m < 4) return (k % 8 == 0 || k % 8 == 2) && abs(X) <= m; if (k % 8 != 0 && k % 8 != 2) m = D(m * 3, 4); int a = abs(Y), q = D(m, 4); if (X <= q) return X >= 0 - 3 * q - (m & 3) && a <= X + 3 * q + (m & 3); a = a - 2 * q; return a * a + (X - q) * (X - q) <= 4 * q * q + m;`],
  // Bars
  ['egaliseur', 'Barres', 'Égaliseur de musique', 3, 60, `int c = max(1, D(h, 8)), i = D(y, c), n = D(k, 4), a = R(i, n), b = R(i, n + 1), v = a + D((b - a) * (k % 4), 4); if (c > 2 && y % c == c - 1) return 0; return x <= D(D(v, 2) * w, 128);`],
  ['barresvague', 'Barres', 'Barres en vague', 3, 60, `int c = max(1, D(h, 12)), i = D(y, c); if (c > 2 && y % c == c - 1) return 0; return x < D(w * (17 + S(i * 6 - (k & 31) * 2)), 33) + 1;`],
  ['reseau', 'Barres', 'Barres de réseau', 3, 300, `int c = max(1, D(h, 4)), i = D(y, c); if (i > 3 || (c > 2 && y % c >= c - max(1, D(c, 4)))) return 0; return x < D(w * (i + 1), 4) ? (i < k % 6 ? 1 : 2) : 0;`],
  ['defile', 'Barres', 'Barres qui défilent', 0, 70, `int s = max(1, D(w, 10)); return (x + 2 * s - k % (2 * s)) % (2 * s) < s;`],
  ['diagonales', 'Barres', 'Bandes diagonales', 0, 70, `int s = max(2, D(min(w, h), 4)); return (x + y + 2 * s - k % (2 * s)) % (2 * s) < s;`],
  ['croisees', 'Barres', 'Deux barres qui se croisent', 0, 60, `int L = max(1, D(w, 10)), p = D((w - L) * T(k, 28), 28); return (x >= p && x < p + L) || (x >= w - L - p && x < w - p);`],
  ['rideau', 'Barres', 'Rideau', 0, 70, `return min(x, w - 1 - x) < D(w * T(k, 28), 50);`],
  ['stores', 'Barres', 'Stores', 0, 120, `int c = max(3, D(w, 6)); return x % c < T(k, c + 1);`],
  // Effects
  ['pluie', 'Effets', 'Pluie', 2, 60, `int L = max(2, D(w, 10)), P = w + L + R(y, 1) % (w + 1), d = (k * (1 + (R(y, 2) & 1)) + R(y, 3)) % P - x; return d == 0 ? 1 : d > 0 && d < L ? 2 : 0;`],
  ['neige', 'Effets', 'Neige', 2, 110, `int P = max(5, D(w, 3)) + R(y, 1) % 4; return R(y, 5) < 170 && (x + 300 * P - D(k, 1 + (R(y, 2) & 1)) % P - R(y, 3)) % P == 0;`],
  ['etoiles', 'Effets', 'Étoiles qui scintillent', 0, 130, `if (R(x, y) > 22) return 0; int t = (R(y, x + 9) + k) & 15; return t < 8 ? 1 : t < 13 ? 2 : 0;`],
  ['voyage', 'Effets', 'Étoiles qui filent', 1, 50, `int v = 1 + R(y, 2) % 3, P = w + R(y, 1) % 8, d = (k * v + R(y, 3)) % P - x; return R(y, 5) < 190 && d >= 0 && d < v ? (d == 0 ? 1 : 2) : 0;`],
  ['feu', 'Effets', 'Feu', 3, 90, `int c = max(1, D(h, 16)), v = D(w * (6 + R(D(y, c), D(k, 2)) % 10), 16); return x < D(v, 2) ? 1 : x < v ? (R(x, y + k) & 1 ? 1 : 2) : 0;`],
  ['vague', 'Effets', 'Vague', 0, 60, `int c = D((h - 1) * (16 + S(D(x * 64, w) - (k & 31) * 2)), 32), e = max(1, D(h, 10)); return abs(y - c) < e;`],
  ['ondes', 'Effets', 'Ronds dans l’eau', 0, 80, `${DIST} int P = max(3, D(m, 4)); return (d + P - k % P) % P < max(1, D(P, 3));`],
  ['radar', 'Effets', 'Radar', 0, 60, `${C} int d = X * X + Y * Y; if (d > m * m) return 0; if (m > 7 && d > (m - 2) * (m - 2)) return 3; int a = S((k & 63) + 16), b = S(k & 63), c = X * b - Y * a, e = X * a + Y * b; if (e < 0) return 0; return abs(c) <= 18 ? 1 : c > 0 && c < e ? 2 : 0;`],
  ['plasma', 'Effets', 'Plasma', 0, 70, `int s = max(1, D(100, max(w, h))), v = S(x * s + (k & 63)) + S(y * s - (k & 31) * 2) + S((x + y) * s + (k & 63)); return v > 10 ? 1 : v > 0 ? 2 : 0;`],
  ['tele', 'Effets', 'Neige de télé', 0, 70, `return R(x + (k % 50) * 7, y + (k & 31) * 3) & 1;`],
  ['code', 'Effets', 'Pluie de code', 2, 70, `int L = D(w, 2) + 2, P = w + L + R(y, 1) % (w + 1), d = (k + R(y, 3)) % P - x; return d == 0 ? 1 : d > 0 && d < L && R(x, y) > 80 ? 2 : 0;`],
  ['balle', 'Effets', 'Balle qui rebondit', 0, 50, `int m = max(1, D(min(w, h), 5)), a = 2 * (x - D((w - m) * T(k, 30), 30)) - m + 1, b = 2 * (y - D((h - m) * T(k + 3, 19), 19)) - m + 1; if (abs(a) >= m || abs(b) >= m) return 0; return m < 3 || a * a + b * b <= m * m;`],
  ['tour', 'Effets', 'Serpent autour', 0, 50, `int P = max(1, 2 * (w + h) - 4), i = y == 0 ? x : x == w - 1 ? w - 1 + y : y == h - 1 ? 2 * w + h - 3 - x : x == 0 ? P - y : -1; if (i < 0) return 0; return (D(P * (k % 60), 60) + P - i) % P < max(2, D(P, 5));`],
  ['fondu', 'Effets', 'Fondu en pixels', 0, 70, `return R(x, y) < T(k, 21) * 13;`],
  ['iris', 'Effets', 'Iris', 0, 60, `${DIST} return d < D((D(w + h, 2) + 2) * T(k, 30), 30);`],
  ['spirale', 'Effets', 'Spirale', 0, 90, `${DIST} int P = max(4, D(m, 2)); return (d + D(O(X, Y) * P, 8) + P - k % P) % P < D(P, 2);`],
  ['tunnel', 'Effets', 'Tunnel de carrés', 0, 90, `${C} int a = D(max(abs(X) - w + m, abs(Y) - h + m) + max(w, h) * 2, 2), P = max(3, D(m, 4)); return (a + P - k % P) % P < max(1, D(P, 3));`],
  ['glouton', 'Effets', 'Glouton', 0, 70, `int q = min(w, h), p = D((w + q) * (k % 48), 48) - q, a = 2 * (x - p) - q + 1, b = 2 * y - h + 1; if (a * a + b * b <= q * q && x >= p && x < p + q) return k % 4 < 2 && a > 0 && abs(b) < a ? 0 : 1; return x >= p + q && y == D(h, 2) && x % 4 == 2 ? 3 : 0;`],
  ['cardio', 'Effets', 'Battement électro', 1, 60, `int P = max(16, D(w, 2)), s = D(((x + P - k % P) % P) * 16, P), z = D(h * 2, 3), a = z, b = z; if (s == 9) b = min(h - 1, z + 1); if (s == 8) { a = 0; b = h - 1; } if (s == 7) { a = D(z, 3); b = D(z * 2, 3); } if (s == 6) a = D(z * 2, 3); if (s == 3) a = z - 1; return y >= a && y <= b;`],
];

/** The helpers: [name in the effects, C++ name, C++, JavaScript]. */
export const HELPERS = [
  ['R', 'fxHasard', `uint8_t fxHasard(int a, int b) {  // toujours le même nombre pour a et b : pas besoin de retenir l'image
  uint16_t v = (uint16_t)a * 73u + (uint16_t)b * 151u + 89u;
  v ^= v >> 7;
  v *= 181u;
  return v ^ (v >> 8);
}`, `const R = (a: number, b: number): number => { let v = (a * 73 + b * 151 + 89) & 0xffff; v ^= v >> 7; v = (v * 181) & 0xffff; return (v ^ (v >> 8)) & 255; };`],
  ['S', 'fxSinus', `int fxSinus(int a) {  // un tour = 64 pas, de -16 à 16
  int s = a & 31;
  s = s * (32 - s) / 16;
  return a & 32 ? -s : s;
}`, `const S = (a: number): number => { let s = a & 31; s = (s * (32 - s)) >> 4; return a & 32 ? -s : s; };`],
  ['T', 'fxVaEtVient', `int fxVaEtVient(int k, int n) {  // 0, 1… n… 1, 0
  if (n < 1) return 0;
  k %= 2 * n;
  return k > n ? 2 * n - k : k;
}`, `const T = (k: number, n: number): number => { if (n < 1) return 0; k %= 2 * n; return k > n ? 2 * n - k : k; };`],
  ['O', 'fxHuitieme', `uint8_t fxHuitieme(int x, int y) {  // la direction, en huitièmes de tour
  int a = abs(x), b = abs(y);
  if (y >= 0) return x >= 0 ? (a >= b ? 0 : 1) : (b > a ? 2 : 3);
  return x < 0 ? (a >= b ? 4 : 5) : (b > a ? 6 : 7);
}`, `const O = (x: number, y: number): number => { const a = abs(x), b = abs(y); if (y >= 0) return x >= 0 ? (a >= b ? 0 : 1) : b > a ? 2 : 3; return x < 0 ? (a >= b ? 4 : 5) : b > a ? 6 : 7; };`],
];

/** D(a, b) → ((a) / (b)), also when they are nested. */
function divide(s) {
  for (;;) {
    const i = s.search(/\bD\(/);
    if (i < 0) return s;
    let depth = 0, comma = -1, j = i + 1;
    for (; j < s.length; j++) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')' && !--depth) break;
      else if (s[j] === ',' && depth === 1) comma = j;
    }
    const p = (v) => (/^\w+$/.test(v) ? v : `(${v})`);
    s = s.slice(0, i) + `(${p(s.slice(i + 2, comma).trim())} / ${p(s.slice(comma + 1, j).trim())})` + s.slice(j + 1);
  }
}
/** One instruction a line, to be read. */
const lines = (s) => { let d = 0, out = ''; for (const c of s) { if (c === '(' ) d++; if (c === ')') d--; out += c === ';' && !d ? ';\n  ' : c; } return out.trim().replace(/\} (?=(return|int|bool) )/g, '}\n  ').replace(/\n {3,}/g, '\n  ').replace(/\{ ([^{}]*?;)\n {2}([^{}]*;)\n {2}\}/g, '{ $1 $2 }').replace(/;\n {2}\}/g, '; }'); };

export function generated() {
  const cpp = (s) => HELPERS.reduce((t, [n, name]) => t.replace(new RegExp(`\\b${n}\\(`, 'g'), name + '('), divide(s));
  const js = (s) => s.replace(/\b(int|bool) /g, 'let ').replace(/return ([^;]*);/g, 'return +($1);').replace(/([^=!<>])==([^=])/g, '$1===$2').replace(/!=([^=])/g, '!==$1');
  const q = (s) => JSON.stringify(s);
  return `/* Made by « npm run build » from fxlist.mjs: do not change it here. */
/* eslint-disable */
const { abs, min, max } = Math;
const D = (a: number, b: number): number => Math.trunc(a / b);
${HELPERS.map((h) => h[3]).join('\n')}
export interface Fx { id: string; group: string; name: string; dir: number; ms: number; at: (x: number, y: number, w: number, h: number, k: number) => number; cpp: string }
export const FX_HELPERS: [string, string][] = [
${HELPERS.map((h) => `  [${q(h[1])}, ${q(h[2])}],`).join('\n')}
];
export const FX: Fx[] = [
${FX.map(([id, group, name, dir, ms, code]) => `  { id: ${q(id)}, group: ${q(group)}, name: ${q(name)}, dir: ${dir}, ms: ${ms},
    at: (x, y, w, h, k) => { ${js(code)} },
    cpp: ${q(`uint8_t fx_${id}(int x, int y, int w, int h, int k) {  // ${name}\n  ${lines(cpp(code))}\n}`)} },`).join('\n')}
];
`;
}
