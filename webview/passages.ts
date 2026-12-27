/* « Passage »: how a page replaces the one before. The choice, each effect played as the board does it, and the blocks that make it. */
import * as Blockly from 'blockly/core';
import { isClear, type Stretch } from './screenpanels';

type B = Blockly.Block;
export type Way = 'none' | 'left' | 'right' | 'up' | 'wipe' | 'curtain' | 'shutter' | 'dots' | 'fade' | 'flash' | 'push' | 'pushback' | 'erase';
export interface Choice { value: string; name: string; way: Way }
type Kind = 'lcd' | 'oled' | 'tft';
/** Around one page: the block « afficher avec l'effet ». */
export const alone = (kind: Kind): Choice[] => [
  { value: '', name: 'Sans effet', way: 'none' },
  ...(kind === 'tft' ? [{ value: '0', name: 'Glisse et s’en va', way: 'up' as Way }] : [{ value: '0', name: 'Glisse vers la gauche', way: 'left' as Way }, { value: '1', name: 'Glisse vers la droite', way: 'right' as Way }]),
  ...(kind === 'oled' ? [{ value: '6', name: 'Fondu', way: 'fade' as Way }] : []),
  { value: '2', name: 'Balayage', way: 'wipe' }, { value: '3', name: 'Rideau', way: 'curtain' }, ...(kind === 'lcd' ? [] : [{ value: '4', name: 'Volet', way: 'shutter' as Way }]), { value: '5', name: kind === 'lcd' ? 'Cases au hasard' : 'Dissolution', way: 'dots' },
];
/** All the pages of a block « pages ». */
export const together = (kind: Kind, rows: number): Choice[] => [
  { value: '0', name: 'Sans effet', way: 'none' },
  ...(kind === 'tft' ? [{ value: '1', name: 'Glisse et s’en va', way: 'up' as Way }] : kind === 'lcd' && rows === 4 ? [] : [{ value: '1', name: 'Glisse vers la gauche', way: 'push' as Way }, { value: '2', name: 'Glisse vers la droite', way: 'pushback' as Way }]),
  { value: '5', name: kind === 'oled' ? 'Fondu' : kind === 'lcd' ? 'Cases au hasard' : 'Dissolution', way: kind === 'oled' ? 'fade' : 'dots' }, { value: '3', name: 'Balayage', way: 'erase' }, { value: '4', name: 'Flash', way: 'flash' },
];
/** One moment of a passage, from 0 (the page before) to 1 (the new one). */
export function moment(c: CanvasRenderingContext2D, from: CanvasImageSource, to: CanvasImageSource, w: number, h: number, way: Way, k: number, kind: Kind, bg: string) {
  const blank = (x: number, y: number, a: number, b: number) => ((c.fillStyle = bg), c.fillRect(x, y, a, b)), all = (i: CanvasImageSource, x = 0, y = 0) => c.drawImage(i, x, y, w, h), part = (i: CanvasImageSource, x: number, y: number, a: number, b: number) => a > 0 && b > 0 && (c.save(), c.beginPath(), c.rect(x, y, a, b), c.clip(), all(i), c.restore());
  c.globalAlpha = 1;
  if (k <= 0) return all(from);
  if (k >= 1 || way === 'none') return all(to);
  const cover = kind !== 'oled', steps = (n: number) => Math.floor(k * n) / n; // the page before is covered first, except on an OLED which keeps the new page in memory
  if (way === 'push' || way === 'pushback') {
    const s = way === 'push' ? 1 : -1;
    blank(0, 0, w, h);
    if (kind === 'lcd') return all(from, -s * steps(16) * w), all(to, s * (1 - steps(16)) * w);
    return k < 0.5 ? all(from, -s * steps(16) * 2 * w) : all(to, s * (2 - steps(16) * 2) * w);
  }
  if (way === 'left' || way === 'right') {
    const s = way === 'left' ? 1 : -1;
    blank(0, 0, w, h);
    return kind === 'oled' ? all(to, s * (1 - steps(8)) * w) : all(from, -s * steps(16) * w);
  }
  if (way === 'up') return blank(0, 0, w, h), all(from, 0, -steps(20) * h);
  if (way === 'flash') return blank(0, 0, w, h);
  if (way === 'erase') return all(from), blank(0, 0, steps(20) * w, h);
  if (way === 'fade') { const d = k < 0.5 ? 1 - k * 2 : k * 2 - 1; blank(0, 0, w, h); c.globalAlpha = Math.max(0.12, Math.round(d * 5) / 5); all(k < 0.5 ? from : to); return void (c.globalAlpha = 1); }
  all(from);
  const show = (x: number, y: number, a: number, b: number) => (cover ? ((c.fillStyle = kind === 'lcd' ? '#24400c' : bg), c.fillRect(x, y, a, b)) : part(to, x, y, a, b));
  if (way === 'wipe') show(0, 0, steps(16) * w, h);
  else if (way === 'shutter') show(0, 0, w, steps(16) * h);
  else if (way === 'curtain') {
    const half = (steps(16) * w) / 2;
    if (kind === 'tft') show(0, 0, half, h), show(w - half, 0, half, h);
    else show(w / 2 - half, 0, half * 2, h);
  } else {
    const nx = kind === 'lcd' ? 16 : kind === 'tft' ? 12 : 16, ny = kind === 'lcd' ? 1 : kind === 'tft' ? 16 : 8, n = nx * ny;
    for (let i = 0; i < n * k; i++) { const t = kind === 'lcd' ? (i * 7 + 3) % 16 : (i * 37 + 11) % n; show(((t % nx) * w) / nx, (Math.floor(t / nx) * h) / ny, w / nx + 0.5, h / ny + 0.5); }
  }
}
/** The block around the page, when it has an effect. */
export const wayOf = (s: Stretch | null) => (s?.first.type === 'comp_scr_transition' ? s.first : null);
const waits = (b: B) => b.type === 'arduino_delay' || b.inputList.some((i) => i.connection?.targetBlock()?.getDescendants(false).some((x) => x.type === 'arduino_delay'));
/** Puts, changes or takes away the effect of one page. Only what draws goes in: a wait inside would delay the page itself. */
export function setWay(s: Stretch, part: string, value: string, ms: number) {
  const old = wayOf(s), ws = s.first.workspace, num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
  if (old && value) {
    old.setFieldValue(value, 'FX');
    const m = old.getInputTargetBlock('MS');
    if (m?.type === 'math_number') m.setFieldValue(ms, 'NUM');
    return;
  }
  const prev = s.first.previousConnection!.targetConnection;
  if (old) {
    const first = old.getInputTargetBlock('DO'), next = old.getNextBlock();
    let last = first;
    while (last?.getNextBlock()) last = last.getNextBlock();
    first?.previousConnection!.disconnect(), next?.previousConnection!.disconnect(), old.previousConnection!.disconnect();
    if (first) prev?.connect(first.previousConnection!), next && last!.nextConnection!.connect(next.previousConnection!);
    else if (next) prev?.connect(next.previousConnection!);
    return old.dispose(false);
  }
  if (!value || !isClear(s.first)) return;
  let last = s.first;
  for (let b = s.first.getNextBlock(); b && last !== s.last && !waits(b); b = b.getNextBlock()) last = b;
  const next = last.getNextBlock(), box = Blockly.serialization.blocks.append({ type: 'comp_scr_transition', fields: { PART: part, FX: value }, inputs: { MS: num(ms) } } as any, ws, { recordUndo: true });
  next?.previousConnection!.disconnect(), s.first.previousConnection!.disconnect();
  box.getInput('DO')!.connection!.connect(s.first.previousConnection!);
  prev?.connect(box.previousConnection!);
  if (next) box.nextConnection!.connect(next.previousConnection!);
}
