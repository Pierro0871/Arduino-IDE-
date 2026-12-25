/* Segment editor: drawings and animations for the 7-segment displays, picture by picture. */
import * as Blockly from 'blockly/core';
import { cellsOf, segSize } from './segments';
import { state } from './state';

export type Frame = number[]; // 4 cells, or 8
export const parseFrames = (data: string): Frame[] => String(data || '').split('|').map((f) => Array.from({ length: Math.max(4, f.length >> 1) }, (_, i) => parseInt(f.slice(i * 2, i * 2 + 2), 16) || 0));
export const writeFrames = (list: Frame[]) => list.map((f) => f.map((v) => v.toString(16).padStart(2, '0')).join('')).join('|');

/** Segments A to G as lines on a 10 × 18 grid, then the point. */
const LINES: [number, number, number, number][] = [[2, 1, 8, 1], [9, 2, 9, 8], [9, 10, 9, 16], [2, 17, 8, 17], [1, 10, 1, 16], [1, 2, 1, 8], [2, 9, 8, 9]];
const W = 14;
export function segSvg(cells: Frame, digits: number, scale: number, cls = ''): string {
  const one = (v: number, d: number) =>
    LINES.map(([x1, y1, x2, y2], i) => `<line data-d="${d}" data-s="${i}" class="${(v >> i) & 1 ? 'on' : ''}" x1="${x1 + d * W}" y1="${y1}" x2="${x2 + d * W}" y2="${y2}"/>`).join('') +
    `<circle data-d="${d}" data-s="7" class="${v & 0x80 ? 'on' : ''}" cx="${11.3 + d * W}" cy="17" r="1"/>`;
  return `<svg class="seg-svg ${cls}" viewBox="-1 -1 ${digits * W + 1} 20" width="${(digits * W + 1) * scale}" height="${20 * scale}">${Array.from({ length: digits }, (_, d) => one(cells[d] ?? 0, d)).join('')}</svg>`;
}
const sizeFor = (b: Blockly.Block | null) => {
  const p = state.circuit.parts.find((x) => x.id === b?.getFieldValue('PART'));
  return p ? segSize(p) : 4;
};

let open: (b: Blockly.Block) => void = () => {};
export const onSegField = (f: (b: Blockly.Block) => void) => (open = f);

/** The field of the blocks: a small picture of the display; a click opens the editor. */
class FieldSegments extends Blockly.Field<string> {
  SERIALIZABLE = true;
  CURSOR = 'pointer';
  private pic: SVGGElement | null = null;
  static fromJson(o: any) {
    return new FieldSegments(o.value ?? '00000000');
  }
  constructor(v: string) {
    super(Blockly.Field.SKIP_SETUP);
    this.setValue(v);
  }
  protected doClassValidation_(v?: any) {
    return typeof v === 'string' && /^([0-9a-f]{8}){1,2}(\|([0-9a-f]{8}){1,2})*$/i.test(v) ? v : null;
  }
  initView() {
    this.createBorderRect_();
    this.pic = Blockly.utils.dom.createSvgElement('g', { class: 'seg-field' }, this.fieldGroup_!) as SVGGElement;
  }
  protected render_() {
    if (!this.pic) return;
    const list = parseFrames(this.getValue() ?? ''), n = sizeFor(this.getSourceBlock());
    const first = list.find((f) => f.some(Boolean)) ?? list[0];
    this.pic.innerHTML = `<rect x="1" y="1" width="${n * W + 4}" height="24" rx="4"/><g transform="translate(4,4)">${segSvg(first, n, 1).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>` + (list.length > 1 ? `<text x="${n * W + 10}" y="17">×${list.length}</text>` : '');
    const w = n * W + 6 + (list.length > 1 ? 10 + String(list.length).length * 8 : 0);
    this.size_ = new Blockly.utils.Size(w, 26);
    this.borderRect_?.setAttribute('width', String(w));
    this.borderRect_?.setAttribute('height', '26');
  }
  protected showEditor_() {
    const b = this.getSourceBlock();
    if (b && !b.isInFlyout) open(b);
  }
  getText() {
    const n = parseFrames(this.getValue() ?? '').length;
    return n > 1 ? `${n} images` : 'dessin';
  }
}
Blockly.fieldRegistry.register('field_segments', FieldSegments as any);

/** Ready animations, for a display of n digits. Segments: a 1, b 2, c 4, d 8, e 16, f 32, g 64. */
export function segPresets(n: number): { group: string; name: string; frames: Frame[] }[] {
  const wide = Math.max(4, n), each = <X>(f: (d: number) => X) => Array.from({ length: n }, (_, d) => f(d)), range = (k: number) => Array.from({ length: k }, (_, i) => i);
  const put = (list: [number, number][]) => { const f: Frame = Array(wide).fill(0); for (const [d, v] of list) if (d >= 0 && d < n) f[d] |= v; return f; };
  const all = (v: number | ((d: number) => number)) => put(each((d): [number, number] => [d, typeof v === 'number' ? v : v(d)]));
  const blank = () => all(0);
  const ring: [number, number][] = [...each((d): [number, number] => [d, 1]), [n - 1, 2], [n - 1, 4], ...each((d): [number, number] => [n - 1 - d, 8]), [0, 16], [0, 32]];
  // half digits, from left to right
  const half = (i: number): [number, number] => [i >> 1, i & 1 ? 0x0f : 0x39], bar = (i: number): [number, number] => [i >> 1, i & 1 ? 0x06 : 0x30];
  const there = (l: Frame[]) => (l.length < 3 ? [...l, blank()] : [...l, ...l.slice(1, -1).reverse()]);
  const text = (s: string) => put(cellsOf(s).map((v, d): [number, number] => [d + Math.max(0, (n - cellsOf(s).length) >> 1), v]));
  const rnd = (a: number, b: number) => ((a * 73 + b * 151 + 89) * 181 >> 5) & 127;
  const L = 'Chargement', A = 'Flèches', C = 'Clignotements', B = 'Barres', E = 'Effets';
  const list: [string, string, () => Frame[]][] = [
    [L, 'tour', () => ring.map((r) => put([r]))],
    [L, 'chargement', () => [blank(), ...range(n * 2).map((i) => put(range(i + 1).map(half)))]],
    [L, 'remplit puis vide', () => [...range(n * 2).map((i) => put(range(i + 1).map(half))), ...range(n * 2).map((i) => put(range(n * 2).filter((k) => k > i).map(half)))]],
    [L, 'depuis le centre', () => [blank(), ...range(n).map((i) => put(range(n * 2).filter((k) => Math.abs(2 * k - 2 * n + 1) <= 2 * i + 1).map(half)))]],
    [L, 'niveau qui monte', () => [0, 0x08, 0x5c, 0x7f, 0x7f].map((v) => all(v))],
    [L, 'roues', () => range(6).map((i) => all(1 << i))],
    [L, 'points de suspension', () => range(n + 1).map((i) => put(range(i).map((d): [number, number] => [d, 0x08])))],
    [L, 'compte à rebours', () => ['3', '2', '1', n > 1 ? 'GO' : '0'].map(text)],
    [A, 'flèches →', () => range(n + 1).map((i) => put([[i, 0x0f], [i - 1, 0x40]]))],
    [A, 'flèches ←', () => range(n + 1).map((i) => put([[n - 1 - i, 0x39], [n - i, 0x40]]))],
    [A, 'flèches ↑', () => [0x1c, 0x54, 0x23, 0].map((v) => all(v))],
    [A, 'flèches ↓', () => [0x23, 0x62, 0x1c, 0].map((v) => all(v))],
    [A, 'vers le milieu', () => range(Math.ceil(n / 2) + 1).map((i) => put([[i, 0x0f], [n - 1 - i, 0x39]].filter(([d], k) => (k ? d >= n >> 1 : d < Math.ceil(n / 2))) as [number, number][]))],
    [C, 'clignote', () => [all(0x7f), blank()]],
    [C, 'double flash', () => [all(0x7f), blank(), all(0x7f), blank(), blank(), blank(), blank()]],
    [C, 'gyrophare', () => [0, 1, 0, 1, 2, 3, 2, 3].map((k) => (k & 1 ? blank() : n < 2 ? all(k ? 0x0f : 0x39) : all((d) => (d < n / 2 === !k ? 0x7f : 0))))],
    [C, 'un sur deux', () => [all((d) => (d % 2 ? 0x1c : 0x63)), all((d) => (d % 2 ? 0x63 : 0x1c))]],
    [C, 'tirets qui clignotent', () => [all(0x40), blank()]],
    [C, 'cadre qui clignote', () => [put(ring), blank()]],
    [C, 'cœur qui bat', () => [blank(), put([[0, 0x39], [Math.min(1, n - 1), 0x0f]]), put([[0, 0x39], [Math.min(1, n - 1), 0x0f]]), blank()]],
    [B, 'va-et-vient', () => there(range(n).map((d) => put([[d, 0x7f]])))],
    [B, 'scanner', () => there(range(n * 2).map((i) => put([bar(i)])))],
    [B, 'barres qui montent', () => [0x08, 0x48, 0x49, 0x41, 0x01, 0].map((v) => all(v))],
    [B, 'barres qui se croisent', () => range(n * 2).map((i) => put([bar(i), bar(n * 2 - 1 - i)]))],
    [B, 'égaliseur', () => range(12).map((i) => all((d) => [0x08, 0x48, 0x49, 0x48][rnd(d, i) & 3]))],
    [B, 'rideau', () => there(range(n + 1).map((i) => put(range(n * 2).filter((k) => Math.min(k, n * 2 - 1 - k) < i).map(half))))],
    [E, 'serpent', () => ring.map((_, i) => put([0, 1, 2].map((k) => ring[(i + k) % ring.length])))],
    [E, 'huit', () => [1, 2, 64, 16, 8, 4, 64, 32].map((v) => all(v))],
    [E, 'vague', () => [0, 1, 2, 3].map((k) => all((d) => [8, 0x40, 1, 0x40][(d + k) % 4]))],
    [E, 'pluie', () => [1, 0x40, 8, 0].map((v, k) => all((d) => (d % 2 ? v : [8, 0, 1, 0x40][k])))],
    [E, 'balle qui rebondit', () => there(range(n * 2).map((i) => put([[i >> 1, i & 1 ? 0x5c : 0x63]])))],
    [E, 'étincelles', () => range(12).map((i) => all((d) => rnd(d + 3, i) & rnd(i, d + 5)))],
    [E, 'fondu', () => there(range(7).map((i) => all((d) => range(7).filter((s) => (s * 3 + d * 2) % 7 < i).reduce((v, s) => v | (1 << s), 0))))],
  ];
  return list.map(([group, name, make]) => ({ group, name, frames: make() }));
}
const SYMBOLS: [string, number][] = [['°', 0x63], ['–', 0x40], ['≡', 0x49], ['=', 0x48], ['_', 0x08], ['‾', 0x01], ['□ haut', 0x63], ['□ bas', 0x5c], ['[', 0x39], [']', 0x0f], ['escalier', 0x64], ['tout', 0x7f]];

export interface SegHost {
  ws: Blockly.WorkspaceSvg;
  t: (s: string) => string;
  /** The block to change, or none: a new one is made for this display. */
  block?: Blockly.Block;
  part: string;
  insert: (json: any) => void;
}
export function openSegEditor(host: SegHost) {
  const { t, ws } = host;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  document.getElementById('seg-dlg')?.remove();
  let block = host.block ?? null;
  const part = state.circuit.parts.find((p) => p.id === (block?.getFieldValue('PART') || host.part));
  const n = part ? segSize(part) : 4;
  const colon = part?.type === 'tm1637' && !part.points;
  const wide = Math.max(4, n), empty = (): Frame => Array(wide).fill(0), fit = (list: Frame[]) => list.map((f) => empty().map((_, i) => f[i] ?? 0));
  let frames = block ? fit(parseFrames(block.getFieldValue('DATA'))) : [empty()];
  let cur = 0, digit = 0, ms = 150, loop = true, playing = 0;
  if (block?.type === 'comp_seg_anim') {
    ms = Number(block.getInputTargetBlock('MS')?.getFieldValue('NUM')) || 150;
    loop = block.getFieldValue('LOOP') === '1';
  }
  const past: string[] = [], next: string[] = [];
  const box = document.createElement('div');
  box.id = 'seg-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel seg-panel"><div class="dr-head"><b>${esc(t('Éditeur de segments'))}</b><span class="hint">${esc(state.label(part ?? ({ type: 'tm1637', id: '' } as any)))}</span><button data-a="undo" title="${esc(t('Annuler'))}">↶</button><button data-a="redo" title="${esc(t('Refaire'))}">↷</button><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="seg-top"><div class="seg-big"></div><div class="seg-side">
      <label>${esc(t('Écrire'))} <input data-a="text" maxlength="12" placeholder="HELP"></label>
      <div class="seg-row">${SYMBOLS.map(([name, v]) => `<button data-sym="${v}" title="${esc(t(name))}">${segSvg([v, 0, 0, 0], 1, 1)}</button>`).join('')}</div>
      <div class="seg-row"><button data-a="left">← ${esc(t('Décaler'))}</button><button data-a="right">${esc(t('Décaler'))} →</button><button data-a="inv">${esc(t('Inverser'))}</button><button data-a="clear">${esc(t('Effacer'))}</button></div>
      <div class="hint">${esc(t('Clique sur les segments, ou glisse pour en allumer plusieurs. Clavier : a à g et le point, flèches pour changer de chiffre ou d’image.'))}${colon ? ' ' + esc(t('Sur cet afficheur, seul le point du 2ᵉ chiffre existe : il allume les deux-points.')) : ''}</div>
    </div></div>
    <div class="seg-strip"></div>
    <div class="seg-row"><button data-a="add">+ ${esc(t('Image'))}</button><button data-a="copy">${esc(t('Copier l’image'))}</button><button data-a="del">${esc(t('Supprimer'))}</button><button data-a="back" title="${esc(t('Mettre l’image avant'))}">⇤</button><button data-a="fwd" title="${esc(t('Mettre l’image après'))}">⇥</button>
      <select data-a="preset"><option value="">${esc(t('Animation toute prête…'))}</option>${[...new Set(segPresets(n).map((x) => x.group))].map((g) => `<optgroup label="${esc(t(g))}">${segPresets(n).map((x, i) => (x.group === g ? `<option value="${i}">${esc(t(x.name))}</option>` : '')).join('')}</optgroup>`).join('')}</select>
      <button data-a="play">▶ ${esc(t('Voir'))}</button><label><input data-a="ms" type="number" min="20" max="5000" step="10" style="width:70px"> ${esc(t('ms par image'))}</label><label><input data-a="loop" type="checkbox"> ${esc(t('en boucle'))}</label></div>
    <div class="seg-row seg-end"><button data-a="ok" class="primary">${esc(t(block ? 'Mettre dans le bloc' : 'Ajouter au programme'))}</button></div></div>`;
  document.body.appendChild(box);
  const q = <E extends HTMLElement>(s: string) => box.querySelector<E>(s)!;
  const big = q('.seg-big'), strip = q('.seg-strip');
  const msIn = q<HTMLInputElement>('[data-a=ms]'), loopIn = q<HTMLInputElement>('[data-a=loop]'), textIn = q<HTMLInputElement>('[data-a=text]');
  msIn.value = String(ms);
  loopIn.checked = loop;
  const drawBig = (f: Frame) => {
    const w = Math.min(420, window.innerWidth - 80);
    big.innerHTML = segSvg(f, n, Math.min(w / (n * W + 1), 9), 'big');
    big.querySelectorAll<SVGElement>(`[data-d="${digit}"]`).forEach((e) => e.classList.add('here'));
  };
  const draw = () => {
    cur = Math.min(cur, frames.length - 1);
    drawBig(frames[cur]);
    strip.innerHTML = frames.map((f, i) => `<button data-f="${i}" class="${i === cur ? 'cur' : ''}">${segSvg(f, n, 1.6)}<span>${i + 1}</span></button>`).join('');
    strip.querySelector('.cur')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    q<HTMLButtonElement>('[data-a=undo]').disabled = !past.length;
    q<HTMLButtonElement>('[data-a=redo]').disabled = !next.length;
    q<HTMLButtonElement>('[data-a=del]').disabled = frames.length < 2;
  };
  const stop = () => {
    clearInterval(playing);
    playing = 0;
    q('[data-a=play]').textContent = '▶ ' + t('Voir');
  };
  const step = (f: () => void) => {
    stop();
    past.push(writeFrames(frames));
    if (past.length > 100) past.shift();
    next.length = 0;
    f();
    draw();
  };
  const jump = (from: string[], to: string[]) => {
    const v = from.pop();
    if (v === undefined) return;
    stop();
    to.push(writeFrames(frames));
    frames = parseFrames(v);
    draw();
  };
  // paint: the first segment decides whether the drag lights or puts out
  let paint: boolean | null = null;
  const at = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest?.('.seg-big [data-s]') as SVGElement | null;
  const set = (el: SVGElement, on: boolean) => {
    const d = Number(el.dataset.d), s = Number(el.dataset.s);
    digit = d;
    frames[cur][d] = on ? frames[cur][d] | (1 << s) : frames[cur][d] & ~(1 << s);
    draw();
  };
  big.addEventListener('pointerdown', (e) => {
    const el = at(e);
    if (!el) return;
    e.preventDefault();
    const on = !((frames[cur][Number(el.dataset.d)] >> Number(el.dataset.s)) & 1);
    step(() => {});
    paint = on;
    set(el, on);
  });
  const move = (e: PointerEvent) => {
    if (paint === null) return;
    const el = at(e);
    if (el && !!((frames[cur][Number(el.dataset.d)] >> Number(el.dataset.s)) & 1) !== paint) set(el, paint);
  };
  const up = () => (paint = null);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  const close = () => {
    stop();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    document.removeEventListener('keydown', key, true);
    box.remove();
  };
  const shift = (k: number) => step(() => (frames[cur] = empty().map((_, i) => (i < n ? frames[cur][(i + k + n) % n] : 0))));
  const acts: Record<string, () => void> = {
    close,
    undo: () => jump(past, next),
    redo: () => jump(next, past),
    left: () => shift(1),
    right: () => shift(-1),
    inv: () => step(() => (frames[cur] = frames[cur].map((v, i) => (i < n ? v ^ 0x7f : 0)))),
    clear: () => step(() => (frames[cur] = empty())),
    add: () => frames.length < 60 && step(() => frames.splice(++cur, 0, empty())),
    copy: () => frames.length < 60 && step(() => (frames.splice(cur + 1, 0, [...frames[cur]]), cur++)),
    del: () => frames.length > 1 && step(() => (frames.splice(cur, 1), (cur = Math.max(0, cur - 1)))),
    back: () => cur > 0 && step(() => (frames.splice(cur - 1, 0, ...frames.splice(cur, 1)), cur--)),
    fwd: () => cur < frames.length - 1 && step(() => (frames.splice(cur + 1, 0, ...frames.splice(cur, 1)), cur++)),
    play: () => {
      if (playing) return stop(), draw();
      let i = 0;
      drawBig(frames[0]);
      q('[data-a=play]').textContent = '■ ' + t('Arrêter');
      playing = window.setInterval(() => {
        if (++i >= frames.length) {
          if (!loopIn.checked) return stop(), draw();
          i = 0;
        }
        drawBig(frames[i]);
      }, Math.max(20, Number(msIn.value) || 150));
    },
    ok: () => {
      const data = writeFrames(frames), many = frames.length > 1, type = many ? 'comp_seg_anim' : 'comp_seg_draw';
      const json: any = { type, fields: { PART: part?.id ?? '', DATA: data, ...(many ? { LOOP: loopIn.checked ? '1' : '0' } : {}) } };
      if (many) json.inputs = { MS: { shadow: { type: 'math_number', fields: { NUM: Number(msIn.value) || 150 } } } };
      if (!block || block.isDisposed()) host.insert(json);
      else {
        Blockly.Events.setGroup(true);
        if (block.type !== type) {
          // one picture ↔ several: the other block takes its place
          const b = Blockly.serialization.blocks.append(json, ws, { recordUndo: true }) as Blockly.BlockSvg;
          const from = block.previousConnection?.targetConnection, after = block.getNextBlock();
          block.unplug(false);
          if (from) from.connect(b.previousConnection!);
          else b.moveTo((block as Blockly.BlockSvg).getRelativeToSurfaceXY());
          if (after && !after.previousConnection!.isConnected()) b.nextConnection!.connect(after.previousConnection!);
          else if (after && after.getPreviousBlock() === block) after.unplug(), b.nextConnection!.connect(after.previousConnection!);
          block.dispose(false);
          block = b;
        } else {
          block.setFieldValue(data, 'DATA');
          if (many) {
            block.setFieldValue(loopIn.checked ? '1' : '0', 'LOOP');
            const m = block.getInputTargetBlock('MS');
            if (m?.type === 'math_number') m.setFieldValue(Number(msIn.value) || 150, 'NUM');
          }
        }
        Blockly.Events.setGroup(false);
      }
      close();
    },
  };
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.f) return stop(), (cur = Number(b.dataset.f)), draw();
    if (b.dataset.sym) return step(() => { frames[cur][digit] = (frames[cur][digit] & 0x80) | Number(b.dataset.sym); digit = (digit + 1) % n; });
    acts[b.dataset.a ?? '']?.();
  });
  textIn.addEventListener('input', () => step(() => {
    const c = cellsOf(textIn.value).slice(0, n);
    frames[cur] = empty().map((_, i) => c[i] ?? 0);
  }));
  q<HTMLSelectElement>('[data-a=preset]').addEventListener('change', (e) => {
    const s = e.target as HTMLSelectElement;
    const list = segPresets(n)[Number(s.value)]?.frames;
    s.value = '';
    if (!list) return;
    step(() => {
      // on an empty drawing it takes the whole place, otherwise it follows
      if (frames.every((f) => f.every((v) => !v))) (frames = list), (cur = 0);
      else frames = [...frames, ...list].slice(0, 60);
    });
    acts.play();
  });
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return e.stopPropagation(), close();
    const el = e.target as HTMLElement;
    if (/INPUT|SELECT|TEXTAREA/.test(el.tagName)) return;
    const s = 'abcdefg'.indexOf(e.key.toLowerCase());
    const mod = e.ctrlKey || e.metaKey;
    if (mod && 'zy'.includes(e.key.toLowerCase())) acts[e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo']();
    else if (mod) return;
    else if (s >= 0 || '.,'.includes(e.key)) step(() => (frames[cur][digit] ^= 1 << (s < 0 ? 7 : s)));
    else if (e.key === 'ArrowRight') (digit = (digit + 1) % n), draw();
    else if (e.key === 'ArrowLeft') (digit = (digit + n - 1) % n), draw();
    else if (e.key === 'ArrowDown') stop(), (cur = (cur + 1) % frames.length), draw();
    else if (e.key === 'ArrowUp') stop(), (cur = (cur + frames.length - 1) % frames.length), draw();
    else if (e.key === ' ' && el.tagName !== 'BUTTON') acts.play();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('keydown', key, true);
  draw();
}
