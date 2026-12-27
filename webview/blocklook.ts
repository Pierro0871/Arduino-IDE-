/* How the blocks look: rounded shapes (a compact « zelos »), one calm colour per family, a picture for each category.
 * White text stays readable on each colour (contrast of 4.5 or more). */
import * as Blockly from 'blockly/core';
import { icon } from './icons';

export const HUES = {
  program: '#4f5b6b', comp: '#2f74b5', out: '#b8573a', in: '#8456c4', time: '#3d8050', serial: '#23807a', sound: '#b0468c', display: '#8f6d12',
  list: '#a34b80', event: '#94690f', logic: '#3f67c4', loop: '#a8600d', math: '#5b5fc7', text: '#23807a', variable: '#b5485f', fn: '#8f4fa8', cpp: '#5a6472', test: '#5d7a1f', model: '#8f6d12',
};
const style = (c: string) => ({ colourPrimary: c, colourSecondary: '', colourTertiary: '', hat: '' });
export const BLOCK_STYLES = {
  logic_blocks: style(HUES.logic), loop_blocks: style(HUES.loop), math_blocks: style(HUES.math), text_blocks: style(HUES.text),
  list_blocks: style(HUES.list), variable_blocks: style(HUES.variable), variable_dynamic_blocks: style(HUES.variable), procedure_blocks: style(HUES.fn), colour_blocks: style(HUES.comp),
};
export const CATEGORY_STYLES = {
  logic_category: { colour: HUES.logic }, loop_category: { colour: HUES.loop }, math_category: { colour: HUES.math }, text_category: { colour: HUES.text },
  list_category: { colour: HUES.list }, variable_category: { colour: HUES.variable }, procedure_category: { colour: HUES.fn },
};

/** The sizes of zelos made smaller: long blocks (« écrire… sur… ligne… colonne… ») stay readable beside the circuit. */
const K = 0.72;
class Constants extends Blockly.zelos.ConstantProvider {
  constructor() {
    super();
    const self = this as any;
    for (const k of Object.keys(self)) if (typeof self[k] === 'number' && !/GLOW|CURSOR|FONT|OPACITY/.test(k)) self[k] *= K;
    for (const a of Object.values(self.SHAPE_IN_SHAPE_PADDING) as Record<string, number>[]) for (const b in a) a[b] *= K;
    this.CORNER_RADIUS = 7;
    this.MEDIUM_PADDING = 8;
    this.DUMMY_INPUT_MIN_HEIGHT = 28; // « répéter indéfiniment », alone on its row
    this.FIELD_BORDER_RECT_RADIUS = 4;
    this.FIELD_TEXT_FONTSIZE = 10.5;
    this.FIELD_TEXT_FONTWEIGHT = '500';
    this.FIELD_TEXT_FONTFAMILY = 'Inter, "Segoe UI", "Helvetica Neue", Helvetica, sans-serif';
    this.SELECTED_GLOW_COLOUR = '#ffd84a';
    this.REPLACEMENT_GLOW_COLOUR = '#ffd84a';
  }
  /** The height of the text is measured once, in the page: with nothing laid out it is 0, and every field of every block stays crushed. */
  override setFontConstants_(theme: Blockly.Theme) {
    super.setFontConstants_(theme);
    if (this.FIELD_TEXT_HEIGHT > 8) return;
    const px = (this.FIELD_TEXT_FONTSIZE * 4) / 3;
    this.FIELD_TEXT_HEIGHT = Math.round(px * 1.21), this.FIELD_TEXT_BASELINE = Math.round(px * 0.97);
    this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = this.FIELD_BORDER_RECT_HEIGHT = this.FIELD_TEXT_HEIGHT + 2 * this.FIELD_BORDER_RECT_Y_PADDING;
  }
}
/** Blocks wider than this go on with a second line (units of the workspace). */
const WRAP = 600;
class Info extends Blockly.zelos.RenderInfo {
  private used = 0;
  override shouldStartNewRow_(cur: Blockly.Input, last: Blockly.Input): boolean {
    let w = 16;
    for (const f of cur.fieldRow) if (f.isVisible()) w += f.getSize().width + 6;
    if (cur.connection) w += 14 + ((cur.connection.targetBlock() as Blockly.BlockSvg | null)?.width ?? 24);
    const must = super.shouldStartNewRow_(cur, last);
    // only the blocks that pile up: a value stays on one line
    const long = !!last && !this.block_.outputConnection && this.isInline && cur.type !== Blockly.inputs.inputTypes.STATEMENT && this.used + w > WRAP;
    this.used = must || long ? w : this.used + w;
    return must || long;
  }
}
class Renderer extends Blockly.zelos.Renderer {
  protected override makeRenderInfo_(block: Blockly.BlockSvg) {
    return new Info(this, block);
  }
  protected override makeConstants_() {
    return new Constants();
  }
}
Blockly.blockRendering.register('blocs', Renderer);

/** Picture of a category, by what it holds (its name changes with the language). */
const PICS: Record<string, string> = {
  MONTAGE: 'board', MODELES: 'library', BIBLIO: 'glyph', LIBS: 'book', TEXTES: 'glyph', VARIABLE: 'box', LISTES: 'list', PROCEDURE: 'fn',
  arduino_led: 'bulb', arduino_button: 'press', event_every: 'clock', arduino_tone_duration: 'note', arduino_display_setup: 'digits', arduino_serial_print: 'code', wifi_connect: 'wifi',
  controls_if: 'fork', controls_repeat_ext: 'sync', math_number: 'calc', test_egal: 'check',
};
class Category extends Blockly.ToolboxCategory {
  protected override createIconDom_(): Element {
    const def = this.toolboxItemDef_ as any;
    const first = (def.contents ?? []).map((b: any) => PICS[b.type]).find(Boolean);
    const el = document.createElement('span');
    el.className = 'cat-ic';
    el.innerHTML = icon(PICS[def.custom] ?? first ?? 'blocks', 16);
    return el;
  }
  protected override addColourBorder_(colour: string) {
    this.rowDiv_?.style.setProperty('--cat', colour);
  }
  override setSelected(on: boolean) {
    this.rowDiv_?.classList.toggle('cat-on', on);
    Blockly.utils.aria.setState(this.htmlDiv_ as Element, Blockly.utils.aria.State.SELECTED, on);
  }
}
Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, Category, true);

/** The groups of blocks written on another one (projects made when the blocks were smaller) go down, in place of hiding each other. */
export function spreadBlocks(ws: Blockly.WorkspaceSvg) {
  const tops = ws.getTopBlocks(false).map((b) => ({ b, r: b.getBoundingRectangle() })).sort((a, z) => a.r.top - z.r.top);
  const done: Blockly.utils.Rect[] = [];
  const undo = Blockly.Events.getRecordUndo();
  Blockly.Events.setRecordUndo(false);
  for (const { b, r } of tops) {
    let dy = 0;
    for (let again = true; again; ) {
      again = false;
      for (const d of done)
        if (r.left < d.right && r.right > d.left && r.top + dy < d.bottom + 12 && r.bottom + dy > d.top) (dy = d.bottom + 24 - r.top), (again = true);
    }
    if (dy) b.moveBy(0, dy);
    done.push(new Blockly.utils.Rect(r.top + dy, r.bottom + dy, r.left, r.right));
  }
  Blockly.Events.setRecordUndo(undo);
}
