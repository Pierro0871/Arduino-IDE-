/* The paper and the ink of a colour screen: what the lines without a colour of their own are written with. Black and white by default. */
import type { CPart } from './circuit';

export const paperOf = (p?: CPart | null) => p?.tftPaper ?? '0x0000';
export const inkOf565 = (p?: CPart | null) => p?.tftInk ?? '0xFFFF';
export const css565 = (c: string) => { const v = Number(c); return `rgb(${((v >> 11) & 31) * 8},${((v >> 5) & 63) * 4},${(v & 31) * 8})`; };
const light = (c: string) => { const v = Number(c); return ((v >> 11) & 31) * 2 + ((v >> 5) & 63) * 2 + (v & 31) > 120; };
/** The functions of the program that draw with the default colours. The pictures, the QR codes and the drivers keep theirs. */
const OURS = /^(tft|tftgraph|tfticone|transtft|ecr.*|police.*|mono.*)$/, NOT = /^(ecranim|ecrfx.*|qr.*)$/;
const LIGHT: [RegExp, string][] = [[/\b0xFFE0\b/g, 'TFT_ENCRE'], [/\b0x5DDF\b/g, '0x02B5'], [/\b0xFD20\b/g, '0xC300']]; // yellow, light blue, orange: not readable on white
export function applyPaper(defs: Map<string, string>, setups: Map<string, string>, p: CPart | undefined, fast: boolean) {
  if (!p || (!p.tftPaper && !p.tftInk) || !defs.has('tft')) return;
  for (const [k, v] of defs) {
    if (!OURS.test(k) || NOT.test(k) || !/tft/i.test(v)) continue;
    let s = v.replace(/\b0x0000\b/g, 'TFT_FOND').replace(/\b0xFFFF\b/g, 'TFT_ENCRE').replace('tftFond = 0;', 'tftFond = TFT_FOND;');
    if (k !== 'tft' && light(paperOf(p))) for (const [re, to] of LIGHT) s = s.replace(re, to);
    defs.set(k, k === 'tft' ? `#define TFT_FOND ${paperOf(p)}   // couleur du fond\n#define TFT_ENCRE ${inkOf565(p)}  // couleur des textes\n${s}` : s);
  }
  setups.set('tft', `tftInit();\n  ${fast ? 'tftBoite' : 'tftRempli'}(0, 0, TFT_L, TFT_H, TFT_FOND);`);
}
