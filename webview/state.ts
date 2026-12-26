import type { Photo } from './photo';
import type { WebPage } from './webpage';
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
/** Screen menus: screens (lists of choices or pages drawn by blocks) linked by navigation. */
export interface MenuSetting {
  var: string; // name of the program variable that holds the value
  kind: 'number' | 'bool' | 'list';
  min: number;
  max: number;
  step: number;
  options: string[]; // list: the texts shown, the variable holds 0, 1, 2…
  unit: string;
  save: boolean; // kept in memory (EEPROM) when the board is switched off
}
export interface MenuItem {
  id: string;
  label: string;
  icon?: number; // index in the ready-made icons
  action: 'goto' | 'blocks' | 'setting' | 'back';
  target?: string; // goto: id of the screen
  setting?: MenuSetting;
  code?: string; // digits to type before the choice works (empty: none)
  confirm?: boolean; // ask « Sûr ? » before
}
export interface MenuScreen {
  id: string;
  title: string;
  kind: 'menu' | 'page'; // page: drawn by the blocks « page … : afficher », refreshed twice a second
  items: MenuItem[];
}
export interface MenuApp {
  id: string;
  name: string;
  start: string;
  screens: MenuScreen[];
  nav: 'b2' | 'b3' | 'b4' | 'pot' | 'enc' | 'joy' | 'key' | 'ir';
  title: boolean; // title bar at the top of each screen
  idle: number; // seconds without a key before idleAction (0: never)
  idleAction: 'home' | 'sleep';
  slide: boolean; // screens slide in (LCD 2 lines)
  cursor?: string; // id of a sprite drawn as the cursor
  look?: 'liste' | 'icones' | 'carte'; // colour screen: beautiful menu (menulook.ts)
  theme?: string; // its colours
}
/** A sprite: a drawing made of named parts (a gauge = a dial + a needle…). px: colour index per pixel, 0 = off. */
export interface SpritePart {
  name: string;
  w: number;
  h: number;
  px: number[];
}
/** A font drawn by the user: one picture per character (rows of w bits, the left column is the high bit). */
export interface UserFont {
  id: string;
  name: string;
  w: number;
  h: number;
  g: Record<string, number[]>;
}

export interface Sprite {
  id: string;
  name: string;
  kind: 'gauge' | 'bar' | 'states' | 'button' | 'digits' | 'game' | 'cursor' | 'image';
  screen: 'oled' | 'tft' | 'lcd' | 'matrix';
  parts: SpritePart[];
  min: number;
  max: number;
  cells?: number; // LCD bar: number of cells
  fullColor?: boolean; // TFT: px holds RGB 565 colours (0 = black, transparent for the needle and characters)
  grey?: boolean; // OLED: px holds 4 grey levels (0 to 3), shown by blinking fast
}
/** A page drawn with the visual page editor. */
export interface PageEl {
  id: string;
  kind: 'text' | 'value' | 'bar' | 'icon';
  col: number;
  row: number;
  text?: string;
  varName?: string;
  unit?: string;
  width?: number;
  icon?: number;
}
export interface ScreenPage {
  id: string;
  name: string;
  els: PageEl[];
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
  web: null as WebPage | null, // the web page of the ESP32, made with its editor
  menus: [] as MenuApp[],
  pages: [] as ScreenPage[],
  sprites: [] as Sprite[],
  photos: [] as Photo[],
  fonts: [] as UserFont[],
  swatches: [] as { n: string; c: string }[], // the colours of the project, for the colour screen
  layers: {} as Record<string, { n?: string; l?: 1 }>, // by id of a block: its name in the layers, locked
  light: false, // « Alléger le programme »
  pageVars: (): string[] => [],
  simple: false, // « Interface simple »
  hidden: (_type: string): boolean => false, // a block left out of the lists by the simple interface
  undo: (_redo?: boolean): void => {}, // one undo for the blocks, the circuit and the drawings
  /** 8 custom characters of the text screen, 8 rows each; bit 4 = leftmost column. */
  lcdGlyphs: Array.from({ length: 8 }, () => Array(8).fill(0)) as number[][],
  label: (p: CPart) => p.id,
};
