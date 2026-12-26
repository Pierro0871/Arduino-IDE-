/* The lines of C++ beside the blocks: the words that can be changed, the block of a line. */
const WORD = /"(?:\\.|[^"\\])*"|\/\/.*|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b/g;
export const STATES: Record<string, string> = { HIGH: 'LOW', LOW: 'HIGH', true: 'false', false: 'true' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The smallest block that wrote this line. */
export function blockAt(lines: Map<string, [number, number]>, l: number): string | null {
  let best: string | null = null, size = Infinity;
  for (const [id, [a, b]] of lines) if (l >= a && l <= b && b - a < size) [best, size] = [id, b - a];
  return best;
}
/** One line, with the words that can be changed. */
export function lineHtml(line: string): string {
  if (line.length > 90 && /^\s*\d+(,\d+)+,?$/.test(line)) return esc(line); // the bytes of a photo: thousands of numbers that nobody edits by hand
  let out = '', at = 0;
  for (const m of line.matchAll(WORD)) {
    const w = m[0];
    if (!/^["\d]/.test(w) && !(w in STATES)) continue;
    out += esc(line.slice(at, m.index)) + `<i class="cw" data-c="${m.index}">${esc(w)}</i>`;
    at = m.index! + w.length;
  }
  return out + esc(line.slice(at));
}
