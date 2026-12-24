/* « Alléger le programme »: what takes space on the board, and a lighter way to write the same program. */

/** Run-length packing: n < 128, then n+1 bytes as they are; n >= 128, then one byte repeated n-126 times. */
export function pack(b: ArrayLike<number>): number[] {
  const out: number[] = [];
  let lit: number[] = [];
  const flush = () => {
    if (lit.length) out.push(lit.length - 1, ...lit);
    lit = [];
  };
  for (let i = 0; i < b.length; ) {
    let n = 1;
    while (n < 129 && i + n < b.length && b[i + n] === b[i]) n++;
    if (n > 2) {
      flush();
      out.push(n + 126, b[i]);
      i += n;
    } else {
      lit.push(b[i++]);
      if (lit.length === 128) flush();
    }
  }
  flush();
  return out;
}

/** The program reads texts from outside: any letter can appear on the screen. */
const FROM_OUTSIDE = /Serial\.(read|available)|bluetooth|SD\.|WiFi|\bchar\s*\(|\(char\)/;

/** Changes the parts of a program (before they are put together). The number of lines per block does not change. */
export function lighten(defs: Map<string, string>, body: (f: (code: string) => string) => void) {
  // 1. fixed texts stay in flash instead of being copied in RAM
  const texte = defs.get('texte');
  const inFlash = (code: string) => code.replace(/\b(texte|Serial\.println|Serial\.print)\(("(?:[^"\\\n]|\\.)*")\)/g, (_m, f, s) => `${f}(F(${s}))`);
  if (texte) defs.set('texte', texte.replace('String texte(const char *s)', 'String texte(const __FlashStringHelper *s) { return String(s); }  // F("…") : ce texte reste en mémoire flash\nString texte(const char *s)'));
  let all = '';
  body((code) => ((all += code), inFlash(code)));
  for (const [k, v] of defs) k !== 'sansAccent' && (all += v), k !== 'texte' && defs.set(k, inFlash(v));
  // 2. the OLED pictures are packed (see useDrawing): the screen unpacks them on the way
  const oled = defs.get('oled');
  if (oled && [...defs.keys()].some((k) => k.startsWith('dessin:')))
    defs.set('oled', oled.replace('void oledImage(const uint8_t *image) {', `// Les dessins sont compressés : les points qui se répètent ne sont écrits qu'une fois
const uint8_t *paquet;
uint8_t paquetReste, paquetValeur;
bool paquetRepete;
uint8_t octetSuivant() {
  if (!paquetReste) {
    uint8_t n = pgm_read_byte(paquet++);
    paquetRepete = n > 127;
    paquetReste = paquetRepete ? n - 126 : n + 1;
    if (paquetRepete) paquetValeur = pgm_read_byte(paquet++);
  }
  paquetReste--;
  return paquetRepete ? paquetValeur : pgm_read_byte(paquet++);
}
void oledImage(const uint8_t *image) {
  paquet = image;
  paquetReste = 0;`)
      .replace('memcpy_P(oledTampon, image, 128 * OLED_PAGES);', 'for (int i = 0; i < 128 * OLED_PAGES; i++) oledTampon[i] = octetSuivant();')
      .replace('pgm_read_byte(image + i + k)', 'octetSuivant()'));
  // 3. fonts drawn by the user: only the letters of the program
  const perso = defs.get('policeperso');
  if (perso && !FROM_OUTSIDE.test(all)) {
    const used = new Set('?0123456789-.,: '.split(''));
    for (const m of all.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) for (const c of m[1].normalize('NFD')) used.add(c);
    const letters = Array.from({ length: 96 }, (_, i) => String.fromCharCode(32 + i));
    const keep = letters.map((c, i) => i === 95 ? used.has('°') : used.has(c));
    const total = keep.filter(Boolean).length;
    if (total * 1.25 < 96) {
      let k = 0;
      const index = keep.map((on) => (on ? k++ : -1)).map((v) => (v < 0 ? keep.slice(0, 31).filter(Boolean).length : v)); // missing: « ? »
      for (const [key, v] of defs)
        if (/^police_/.test(key)) {
          const lines = v.split('\n');
          const at = lines.findIndex((l) => l.includes('PROGMEM'));
          defs.set(key, [...lines.slice(0, at), lines[at].replace('[96 +', `[${total} +`), ...lines.slice(at + 1, at + 97).filter((_, i) => keep[i]), ...lines.slice(at + 97)].join('\n'));
        }
      defs.set('policeperso', perso
        .replace('uint8_t policeIndex(', `const uint8_t POLICE_RANG[96] PROGMEM = {${index.join(', ')}};  // seules les lettres utilisées sont gardées\nuint8_t policeIndex(`)
        .replace('return 95; }', `return ${index[95]}; }`)
        .replace('c - 0x80 + 96', `c - 0x80 + ${total}`)
        .replace('return c - 32;', 'return pgm_read_byte(&POLICE_RANG[c - 32]);'));
    }
  }
}

export interface Weight { kind: 'dessins' | 'sprites' | 'polices' | 'musiques' | 'textes' | 'tableaux'; name: string; bytes: number }
/** Bytes of the data written in a program (exact for the tables; texts: each different text once). */
export function weigh(code: string): Weight[] {
  const out = new Map<string, Weight>();
  const add = (kind: Weight['kind'], name: string, bytes: number) => {
    const w = out.get(kind + name);
    if (w) w.bytes += bytes;
    else out.set(kind + name, { kind, name, bytes });
  };
  let title = '';
  let rest = code;
  for (const m of code.matchAll(/\/\/ (?:Dessin|sprite|Police) « (.*?) »|const (\w+)( \*const)? (\w+)(?:\[[\w +]*\])+ PROGMEM = \{([^]*?)\};/g)) {
    if (m[1] !== undefined) {
      title = m[1];
      continue;
    }
    const [, , type, ptr, name, body] = m;
    const clean = body.replace(/\/\/.*/g, '');
    const n = (ptr ? clean.split(',').length * 2 : (clean.match(/0x[0-9a-f]+|\b\d+\b/gi) ?? []).length * (type === 'uint16_t' ? 2 : 1));
    rest = rest.replace(m[0], '');
    if (name.startsWith('dessin_')) add('dessins', title, n);
    else if (name.startsWith('spr_')) add('sprites', title, n);
    else if (name.startsWith('police_')) add('polices', title, n);
    else if (/^POLICE|^GROS_|^LETTRES/.test(name)) add('polices', 'lettres de l’écran', n);
    else if (type === 'uint16_t' && !/PAL|_durees|^LETTRES/.test(name)) add('musiques', name, n);
    else add('tableaux', name, n);
  }
  const texts = new Set([...rest.replace(/\/\/.*/g, '').matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]));
  const n = [...texts].reduce((a, s) => a + new TextEncoder().encode(s).length + 1, 0);
  if (n) add('textes', '', n);
  return [...out.values()].sort((a, b) => b.bytes - a.bytes);
}
