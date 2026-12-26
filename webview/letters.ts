/* The letters the screens do not know by themselves: accents, €, arrows… One 5×8 drawing for each,
 * shared by the LCD (custom characters), the OLED, the colour screen, the LED matrix and the editors. */

export interface Letter {
  ch: string;
  base: string; // what is written when there is no room left for the drawing
  rows: number[]; // 8 rows of 5 bits, bit 4 = leftmost
  rom?: number; // the LCD already has it (HD44780 ROM A00, the usual blue and green modules)
  cp437?: number; // same for the Adafruit library
}
const L = (ch: string, base: string, rows: string, cp437?: number, rom?: number): Letter => ({ ch, base, rows: rows.split(' ').map((r) => parseInt(r, 32)), cp437, rom });
// each row is one base-32 digit: 5 pixels
export const LETTERS: Letter[] = [
  L('é', 'e', '2 4 e h v g e 0', 0x82), L('è', 'e', '8 4 e h v g e 0', 0x8a), L('ê', 'e', '4 a e h v g e 0', 0x88), L('ë', 'e', 'a 0 e h v g e 0', 0x89),
  L('à', 'a', '8 4 e 1 f h f 0', 0x85), L('â', 'a', '4 a e 1 f h f 0', 0x83), L('ç', 'c', '0 e g g h e 4 8', 0x87),
  L('ù', 'u', '8 4 h h h j d 0', 0x97), L('û', 'u', '4 a h h h j d 0', 0x96), L('ô', 'o', '4 a e h h h e 0', 0x93), L('î', 'i', '4 a 0 c 4 4 e 0', 0x8c), L('ï', 'i', 'a 0 c 4 4 4 e 0', 0x8b),
  L('É', 'E', '2 4 v g u g v 0', 0x90), L('È', 'E', '8 4 v g u g v 0'), L('Ê', 'E', '4 a v g u g v 0'), L('À', 'A', '8 4 e h v h h 0'), L('Ç', 'C', 'e h g g h e 4 8', 0x80),
  L('€', 'E', '6 9 s 8 s 9 6 0'), L('←', '<', '0 4 8 v 8 4 0 0', 0x1b, 0x7f), L('↑', '^', '4 e l 4 4 4 4 0', 0x18), L('→', '>', '0 4 2 v 2 4 0 0', 0x1a, 0x7e), L('↓', 'v', '4 4 4 4 l e 4 0', 0x19),
  L('µ', 'u', '0 0 h h h j t g', 0xe6, 0xe4), L('²', '2', 'c i 4 8 u 0 0 0', 0xfd), L('œ', 'o', '0 0 a l n k b 0'),
  L('á', 'a', '2 4 e 1 f h f 0', 0xa0), L('í', 'i', '2 4 0 c 4 4 e 0', 0xa1), L('ó', 'o', '2 4 e h h h e 0', 0xa2), L('ú', 'u', '2 4 h h h j d 0', 0xa3), L('ì', 'i', '8 4 0 c 4 4 e 0', 0x8d), L('ò', 'o', '8 4 e h h h e 0', 0x95), L('ã', 'a', 'd m e 1 f h f 0'), L('õ', 'o', 'd m e h h h e 0'),
  L('å', 'a', 'e a e 1 f h f 0', 0x86), L('Â', 'A', '4 a e h v h h 0'), L('Ä', 'A', 'a 0 e h v h h 0', 0x8e), L('Á', 'A', '2 4 e h v h h 0'), L('Ë', 'E', 'a 0 v g u g v 0'), L('Î', 'I', '4 a 0 e 4 4 e 0'), L('Ï', 'I', 'a 0 e 4 4 4 e 0'), L('Ô', 'O', '4 a e h h h e 0'), L('Ö', 'O', 'a e h h h h e 0', 0x99),
  L('Ù', 'U', '8 4 h h h h e 0'), L('Û', 'U', '4 a h h h h e 0'), L('Ü', 'U', 'a 0 h h h h e 0', 0x9a), L('Ñ', 'N', 'd m h p l j h 0', 0xa5), L('Œ', 'O', 'f k k n k k f 0'), L('ß', 's', 'c i k i h h m 0', 0xe1, 0xe2), L('£', 'L', '6 9 8 s 8 8 v 0', 0x9c),
  L('³', '3', 's 4 8 4 s 0 0 0'), L('×', 'x', '0 h a 4 a h 0 0'), L('÷', '/', '0 4 0 v 0 4 0 0', 0xf6, 0xfd), L('±', '+', '4 4 v 4 4 0 v 0', 0xf1), L('≈', '~', '0 8 l 2 8 l 2 0', 0xf7), L('≤', '<', '2 4 8 4 2 0 e 0', 0xf3), L('≥', '>', '8 4 2 4 8 0 e 0', 0xf2), L('Ω', 'O', '0 e h h a a r 0', 0xea, 0xf4), L('π', 'n', '0 0 v a a a j 0', 0xe3, 0xf7),
  L('«', '"', '0 5 a k a 5 0 0', 0xae), L('»', '"', '0 k a 5 a k 0 0', 0xaf), L('…', '.', '0 0 0 0 0 0 l 0'), L('•', '*', '0 0 e e e 0 0 0', 0x07), L('✓', 'v', '0 1 3 m s 8 0 0', 0xfb), L('✗', 'x', '0 h r e r h 0 0'), L('♥', '*', '0 a v v e 4 0 0', 0x03), L('★', '*', '4 4 v e a h 0 0'), L('♪', '*', '2 3 2 2 e u c 0', 0x0d), L('☀', '*', '4 l e r e l 4 0', 0x0f),
  L('▲', '^', '0 4 4 e e v 0 0', 0x1e), L('▼', 'v', '0 v e e 4 4 0 0', 0x1f), L('►', '>', '8 c e f e c 8 0', 0x10), L('◄', '<', '2 6 e u e 6 2 0', 0x11), L('●', 'o', '0 e v v v e 0 0'), L('○', 'o', '0 e h h h e 0 0', 0x09),
  L('ä', 'a', 'a 0 e 1 f h f 0', 0x84, 0xe1), L('ö', 'o', 'a 0 e h h h e 0', 0x94, 0xef), L('ü', 'u', 'a 0 h h h j d 0', 0x81, 0xf5), L('ñ', 'n', 'd m 0 m p h h 0', 0xa4, 0xee),
];
const BY_CHAR = new Map(LETTERS.map((l) => [l.ch, l]));
export const letterOf = (ch: string) => BY_CHAR.get(ch);

/** What a screen shows for signs that it does not have. */
const SAME: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-', '‐': '-', '\u2011': '-', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '▶': '►', '◀': '◄', '❤': '♥', '✔': '✓', '✅': '✓', '❌': '✗', '✖': '✗', '⭐': '★', '☆': '★', '⬆': '↑', '⬇': '↓', '➡': '→', '⬅': '←', '·': '.', '−': '-', '⁄': '/', 'Ω': 'Ω', 'μ': 'µ', 'ø': 'o', 'Ø': 'O', '🎵': '♪', '🎶': '♪', '🌞': '☀', '🔥': '*', '⚠': '!', '😀': ':)', '🙂': ':)', '😊': ':)', '☺': ':)', '☹': ':(', '🙁': ':(' };
/** The signs of a text that no screen can draw. */
export function unknownSigns(s: string): string[] {
  return [...new Set([...s.replace(/[\ufe0e\ufe0f\u200d]/g, '')].filter((c) => c > '\u007e' && c !== '°' && !BY_CHAR.has(c) && !"’–—".includes(c) && !/^[\u00c0-\u00ff]$/.test(c)))];
}
/** The same text with signs that the screens have. */
export const knownText = (s: string) => [...s.replace(/[\ufe0e\ufe0f\u200d]/g, '')].map((c) => {
  if (!unknownSigns(c).length) return c;
  const plain = SAME[c] ?? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return unknownSigns(plain).length ? '' : plain;
}).join('').replace(/ {2,}/g, (m) => (s.includes(m) ? m : ' ')).trimEnd();
/** The signs that an LCD has to be taught: 8 at most at the same time. */
export const taughtSigns = (s: string) => [...new Set([...s])].filter((c) => BY_CHAR.has(c) && !BY_CHAR.get(c)!.rom);
const USUAL = new Set([...'éèêëàâçùûôîïÉÈÊÀÇ€←↑→↓µ²œäöüñ']);

/** The special letters written in a program. When a text can come from outside (keyboard, card, Internet), the usual ones too. */
export function lettersIn(code: string): Letter[] {
  const used = new Set<string>();
  if (/Serial\.(read|available)|bluetooth|SD\.|HTTPClient|WebServer/i.test(code)) for (const c of USUAL) used.add(c);
  for (const m of code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) for (const c of m[1]) if (c > '\u007f') used.add(c);
  const out = LETTERS.filter((l) => used.has(l.ch));
  return out.length ? out : [LETTERS[0]];
}
const hex = (n: number) => '0x' + n.toString(16).padStart(2, '0').toUpperCase().replace('X', 'x');
const quoted = (s: string) => '"' + s + '"';
/** Column bytes (bit 0 at the top) of a letter for the pixel fonts. */
export const letterColumns = (l: Letter) => [4, 3, 2, 1, 0].map((x) => l.rows.reduce((v, r, y) => v | (((r >> x) & 1) << y), 0));

/** Fills the marks left in the program by the screens (the letters are known only once everything is written). */
export function fillLetters(text: string, letters: Letter[]): string {
  if (!text.includes('@LETTRES')) return text;
  return text
    .replace(/@LETTRES_NB@/g, String(letters.length))
    .replace(/@LETTRES_CODES@/g, letters.map((l) => '0x' + l.ch.charCodeAt(0).toString(16).padStart(4, '0')).join(', ') + '};  // ' + letters.map((l) => l.ch).join(' '))
    .replace(/@LETTRES_BASES@/g, quoted(letters.map((l) => l.base).join('')))
    .replace(/@LETTRES_POLICE@/g, letters.map((l) => `{${letterColumns(l).map(hex).join(',')}}`).join(',\n  '))
    .replace(/@LETTRES_CP437@/g, letters.map((l) => (l.cp437 ? hex(l.cp437) : `'${l.base}'`)).join(', '))
    .replace(/@LETTRES_ROM@/g, letters.map((l) => (l.rom ? hex(l.rom) : '0')).join(', '))
    .replace(/@LETTRES_DESSINS@/g, letters.map((l) => `  {${l.rows.map(hex).join(', ')}}`).join(',\n'));
}
/** The letter without accent of a custom character of the simulated LCD (its font has bit 0 on the left). */
export function letterDrawn(font: Uint8Array, code: number): string {
  const l = LETTERS.find((x) => x.rows.every((r, y) => [0, 1, 2, 3, 4].every((k) => ((r >> (4 - k)) & 1) === ((font[code * 8 + y] >> k) & 1))));
  return l ? l.base : ' ';
}
