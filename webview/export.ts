import { Note, drawNotes, noteBox } from './notes';
import * as Blockly from 'blockly/core';

/* PNG pictures of the blocks and of the circuit (for a report or a presentation). */

const loadSvg = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });

/** All CSS rules of a set of style sheets, as text. */
function cssText(sheets: Iterable<CSSStyleSheet>) {
  let out = '';
  for (const sh of sheets) {
    try {
      for (const r of Array.from(sh.cssRules)) out += r.cssText + '\n';
    } catch {
      /* cross-origin sheet: skip */
    }
  }
  return out;
}

export interface BlocksPart { src: string; w: number }
/** The blocks for A4 pages: each group alone, cut between two blocks when it is taller than a page. `w` in mm. */
export async function blocksPages(ws: Blockly.WorkspaceSvg): Promise<BlocksPart[]> {
  const out: BlocksPart[] = [], WIDE = 180, TALL = 235, MM = 0.2; // a block of 48 px is 9.6 mm high
  for (const top of ws.getTopBlocks(true) as Blockly.BlockSvg[]) {
    const { left, right, top: y0, bottom } = top.getBoundingRectangle(), k = Math.min(MM, WIDE / (right - left + 12)), most = TALL / k;
    const cuts = top.getDescendants(false).filter((b) => !b.outputConnection).map((b) => (b as Blockly.BlockSvg).getRelativeToSurfaceXY().y).sort((a, b) => a - b);
    for (let y = y0; y < bottom - 1; ) {
      const end = bottom - y <= most ? bottom : cuts.filter((c) => c > y + 20 && c <= y + most).pop() ?? y + most;
      out.push({ src: await blocksPng(ws, { left, right, top: y, bottom: end }, y === y0 || end === bottom ? 6 : 0), w: (right - left + 12) * k });
      y = end;
    }
  }
  return out;
}

export async function blocksPng(ws: Blockly.WorkspaceSvg, box: { left: number; right: number; top: number; bottom: number } = ws.getBlocksBoundingBox(), m = 16): Promise<string> {
  const w = box.right - box.left + 2 * m;
  const h = box.bottom - box.top + 2 * m;
  const canvasG = ws.getCanvas().cloneNode(true) as SVGGElement;
  canvasG.removeAttribute('transform');
  const css = cssText(Array.from(document.styleSheets));
  const classes = `${ws.getParentSvg().getAttribute('class') ?? ''} ${(ws.getInjectionDiv() as HTMLElement).className}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="${classes}" width="${w}" height="${h}" viewBox="${box.left - m} ${box.top - m} ${w} ${h}">
<style>${css}</style>${new XMLSerializer().serializeToString(canvasG)}</svg>`;
  const img = await loadSvg(svg);
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.scale(2, 2);
  g.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/png');
}

/** The picture of one part: its shadow-DOM SVG with its styles, or its canvas. */
async function partImage(el: HTMLElement): Promise<CanvasImageSource | null> {
  const canvas = el.querySelector('canvas');
  const root = el.shadowRoot;
  // the biggest visible SVG (some parts also hold small hidden ones, e.g. the buzzer's note)
  const svgs = Array.from((root ?? el).querySelectorAll('svg')).filter((x) => getComputedStyle(x).visibility !== 'hidden');
  const area = (x: SVGSVGElement) => x.getBoundingClientRect().width * x.getBoundingClientRect().height;
  const svgEl = svgs.sort((x, y) => area(y) - area(x))[0];
  if (!svgEl) return canvas;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const rect = el.getBoundingClientRect();
  clone.setAttribute('width', String(el.offsetWidth || rect.width));
  clone.setAttribute('height', String(el.offsetHeight || rect.height));
  let css = '';
  if (root) {
    css += cssText((root as any).adoptedStyleSheets ?? []);
    root.querySelectorAll('style').forEach((s) => (css += s.textContent));
  }
  const text = new XMLSerializer().serializeToString(clone).replace(/^<svg([^>]*)>/, `<svg$1><style>${css.replace(/:host/g, 'svg')}</style>`);
  try {
    return await loadSvg(text);
  } catch {
    return null;
  }
}

/** Draws the circuit: board, parts (with their current state) and wires. */
export async function circuitPng(stage: HTMLElement, notes: Note[] = []): Promise<string> {
  const world = stage.querySelector('.world') as HTMLElement;
  const parts = Array.from(world.querySelectorAll<HTMLElement>('.cpart'));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of parts) {
    const x = parseFloat(p.style.left), y = parseFloat(p.style.top);
    const el = p.firstElementChild as HTMLElement;
    const rot = el.style.transform.includes('rotate');
    const w = rot ? el.offsetHeight : el.offsetWidth, h = rot ? el.offsetWidth : el.offsetHeight;
    minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
  }
  const wires = world.querySelectorAll<SVGPathElement>('svg.wires .core');
  for (const path of Array.from(wires)) {
    const b = path.getBBox();
    minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x + b.width); maxY = Math.max(maxY, b.y + b.height);
  }
  for (const n of notes) {
    const b = noteBox(n);
    minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
  }
  const m = 20, s = 2;
  const W = maxX - minX + 2 * m, H = maxY - minY + 2 * m;
  const c = document.createElement('canvas');
  c.width = W * s;
  c.height = H * s;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.scale(s, s);
  g.translate(m - minX, m - minY);
  drawNotes(g, notes, 'under');
  for (const p of parts) {
    const el = p.firstElementChild as HTMLElement;
    const x = parseFloat(p.style.left), y = parseFloat(p.style.top);
    g.save();
    g.translate(x, y);
    if (el.style.transform.includes('rotate')) {
      g.translate(el.offsetHeight, 0);
      g.rotate(Math.PI / 2);
    }
    if (el.tagName === 'BA-OLED' || el.tagName === 'BA-AFFICHEUR') {
      // HTML modules: draw the board, then the screen inside
      g.fillStyle = el.tagName === 'BA-OLED' ? '#1b3f7a' : '#1f5f3a';
      g.fillRect(0, 0, el.offsetWidth, el.offsetHeight);
      const inner = el.tagName === 'BA-OLED' ? el.querySelector('canvas') : el.querySelector('wokwi-7segment');
      const img = inner instanceof HTMLCanvasElement ? inner : inner ? await partImage(inner as HTMLElement) : null;
      if (img && inner) {
        const r = (inner as HTMLElement).getBoundingClientRect(), pr = el.getBoundingClientRect();
        const k = el.offsetWidth / pr.width;
        g.drawImage(img, (r.left - pr.left) * k, (r.top - pr.top) * k, r.width * k, r.height * k);
      }
    } else {
      const img = await partImage(el);
      if (img) g.drawImage(img, 0, 0, el.offsetWidth, el.offsetHeight);
    }
    g.restore();
  }
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const path of Array.from(wires)) {
    const p2 = new Path2D(path.getAttribute('d') ?? '');
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 5;
    g.stroke(p2);
    g.strokeStyle = path.getAttribute('stroke') ?? '#2e9e4f';
    g.lineWidth = 3;
    g.stroke(p2);
  }
  drawNotes(g, notes, 'over');
  return c.toDataURL('image/png');
}
