import type { Circuit, CPart, SimMap } from './circuit';

/** A drawing for the OLED screen: one or more 128×64 frames (base64 of 1024 bytes, 8 pages × 128 columns). */
export interface Drawing {
  id: string;
  name: string;
  frames: string[];
  h?: 32 | 64; // height of the picture in rows (the width is always 128): 64 by default
}

/** An animation for the 16×2 (or 20×4) text screen: frames of two lines, each shown for ms. */
export interface LcdFrame {
  l1: string;
  l2: string;
  ms: number;
  px?: Record<number, number[]>; // drawn cells (index = line × 16 + column): 8 rows of 5 bits
}
export interface LcdAnim {
  id: string;
  name: string;
  frames: LcdFrame[];
}

/** Shared between the circuit editor, the blocks and the code generator. */
export const state = {
  circuit: { version: 2, parts: [], wires: [] } as Circuit,
  sim: null as SimMap | null,
  drawings: [] as Drawing[],
  lcdAnims: [] as LcdAnim[],
  /** 8 custom characters of the text screen, 8 rows each; bit 4 = leftmost column. */
  lcdGlyphs: Array.from({ length: 8 }, () => Array(8).fill(0)) as number[][],
  label: (p: CPart) => p.id,
};
