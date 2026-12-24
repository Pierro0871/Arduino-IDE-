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
  L('ä', 'a', 'a 0 e 1 f h f 0', 0x84, 0xe1), L('ö', 'o', 'a 0 e h h h e 0', 0x94, 0xef), L('ü', 'u', 'a 0 h h h j d 0', 0x81, 0xf5), L('ñ', 'n', 'd m 0 m p h h 0', 0xa4, 0xee),
];
const BY_CHAR = new Map(LETTERS.map((l) => [l.ch, l]));
export const letterOf = (ch: string) => BY_CHAR.get(ch);

/** The special letters written in a program. When a text can come from outside (keyboard, card, Internet), all of them. */
export function lettersIn(code: string): Letter[] {
  if (/Serial\.(read|available)|bluetooth|SD\.|HTTPClient|WebServer/i.test(code)) return LETTERS;
  const used = new Set<string>();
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
