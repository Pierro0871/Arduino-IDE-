/* The shape of the program: the list of what it holds, a small picture of all of it on the right, and the name of the function kept at the top. */
import { syntaxTree } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { EditorView, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import { forEachDiagnostic } from '@codemirror/lint';
import { functionsOf, look } from './lang';
import { uses } from './live';

export interface Item { kind: 'title' | 'const' | 'var' | 'object' | 'fn' | 'type'; name: string; more: string; pos: number; end: number }
/** What the file holds, in the order of the text. */
export function outline(text: string): Item[] {
  const out: Item[] = [], lineEnd = (p: number) => (text.indexOf('\n', p) < 0 ? text.length : text.indexOf('\n', p)), fns = functionsOf(text);
  for (const m of text.matchAll(/^[ \t]*\/\/[ \t]*(?:[-=*_#]{2,}[ \t]*([^\n]*?[A-Za-zÀ-ÿ][^\n]*?)[ \t]*[-=*_#]*|([^\n]*?[A-Za-zÀ-ÿ][^\n]*?)[ \t]*[-=*_#]{3,})[ \t]*$/gm)) out.push({ kind: 'title', name: (m[1] ?? m[2]).trim(), more: '', pos: m.index!, end: lineEnd(m.index!) });
  for (const d of look(text).decls) {
    if (d.scope || d.member) continue;
    const n = d.node, src = text.slice(n.from, n.to), f = fns.find((x) => x.pos === d.from);
    if (f || n.name === 'FunctionDefinition') { const lines = src.split('\n').length; out.push({ kind: 'fn', name: d.name, more: `${lines} ligne${lines > 1 ? 's' : ''}`, pos: d.from, end: n.to }); }
    else if (n.name === 'PreprocDirective') { const v = /define\s+\w+\s+(.+)/.exec(src)?.[1].replace(/\/\/.*/, '').trim(); if (v) out.push({ kind: 'const', name: d.name, more: v.slice(0, 18), pos: d.from, end: n.to }); }
    else if (/Specifier$/.test(n.name)) out.push({ kind: 'type', name: d.name, more: '', pos: d.from, end: n.to });
    else if (n.name === 'Declaration') {
      const type = src.split(/[=;(]/)[0], fixed = /\bconst(expr)?\b/.test(type), known = /\b(int|long|float|double|bool|boolean|byte|char|String|short|unsigned|u?int\d+_t|word)\b/.test(type), v = /=\s*([^;]+);/.exec(src)?.[1].replace(/\s+/g, ' ') ?? '';
      if (/^\w[\w\s*&]*\(\s*(?:void|(?:const\s+)?(?:int|float|byte|bool|char|String|long|unsigned)\b[^)]*)?\)\s*;$/.test(src.trim())) continue; // only announced
      out.push({ kind: known ? (fixed ? 'const' : 'var') : 'object', name: d.name, more: known ? v.slice(0, 18) : type.trim().split(/\s+/)[0], pos: d.from, end: n.to });
    }
  }
  return out.sort((a, b) => a.pos - b.pos);
}

/* ---------- the picture of the whole file ---------- */
const INK: [RegExp, string][] = [[/omment/, 'c'], [/String|Character/, 's'], [/Number|True|False/, 'n'], [/^(if|for|while|return|switch|case|break|else|do|const|static|PrimitiveType|TypeIdentifier|#\w+|PreprocDirective)$/, 'k']];
const TINTS = { dark: { t: '#aab4c4', c: '#6f7a8a', s: '#8fbf77', n: '#d19a66', k: '#b98be0' }, light: { t: '#5a6472', c: '#a4acb8', s: '#4c8a35', n: '#b26a1c', k: '#8a4bb8' } };
const map = ViewPlugin.fromClass(class {
  box = document.createElement('div'); art = document.createElement('canvas'); win = document.createElement('div');
  frame = 0; marks = document.createElement('canvas');
  constructor(private v: EditorView) {
    this.box.className = 'cm-map', (this.win.className = 'cm-map-win'), this.box.setAttribute('aria-hidden', 'true');
    this.box.append(this.art, this.marks, this.win), v.dom.append(this.box);
    const go = (e: PointerEvent) => { const r = this.box.getBoundingClientRect(), k = this.scale(), y = (e.clientY - r.top + this.shift()) / k; const line = Math.max(1, Math.min(v.state.doc.lines, Math.round(y))); const at = v.lineBlockAt(v.state.doc.line(line).from); v.scrollDOM.scrollTop = at.top - v.scrollDOM.clientHeight / 2; };
    this.box.onpointerdown = (e) => { e.preventDefault(), this.box.setPointerCapture(e.pointerId), go(e), (this.box.onpointermove = go); };
    this.box.onpointerup = this.box.onpointercancel = () => (this.box.onpointermove = null);
    this.soon(true);
  }
  /** Height of a line, in the picture. */
  scale() { return Math.max(1.6, Math.min(3, this.box.clientHeight / Math.max(1, this.v.state.doc.lines))); }
  /** A long file: its picture slides too. */
  shift() { const h = this.v.state.doc.lines * this.scale(), room = this.box.clientHeight, s = this.v.scrollDOM, k = s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight); return Math.max(0, h - room) * Math.min(1, k); }
  dirty = true;
  soon(all = false) { this.dirty ||= all; if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); }); }
  update(u: ViewUpdate) { this.soon(u.docChanged || u.geometryChanged || u.transactions.length > 0); }
  draw() {
    const { v } = this, w = document.body.classList.contains('nomap') || v.dom.ownerDocument.body.classList.contains('nomap') ? 0 : 74, h = this.box.clientHeight, show = !!w && v.state.doc.lines > 25 && v.dom.clientHeight > 80 && v.dom.clientWidth > 460;
    v.dom.classList.toggle('has-map', show);
    if (!show || !h) return;
    const k = this.scale(), off = this.shift(), dpr = window.devicePixelRatio || 1, first = Math.max(1, Math.floor(off / k)), last = Math.min(v.state.doc.lines, Math.ceil((off + h) / k) + 1);
    const tint = TINTS[(v.dom.ownerDocument.documentElement.dataset.theme === 'light' ? 'light' : 'dark')];
    for (const c of [this.art, this.marks]) if (c.width !== w * dpr || c.height !== h * dpr) (c.width = w * dpr), (c.height = h * dpr);
    const g = this.art.getContext('2d')!, m = this.marks.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0), g.clearRect(0, 0, w, h);
    const from = v.state.doc.line(first).from, to = v.state.doc.line(last).to;
    // colours by small pieces; the words between them in the colour of the text
    const spans: [number, number, string][] = [];
    syntaxTree(v.state).iterate({ from, to, enter: (n) => { const i = INK.find(([r]) => r.test(n.name)); if (i && (!n.node.firstChild || /omment|String|Preproc/.test(n.name))) return spans.push([n.from, n.to, i[1]]), false; } });
    const lineOf = (p: number) => v.state.doc.lineAt(p), x0 = 5, cw = Math.max(0.6, (w - 12) / 90);
    const paint = (a: number, b: number, c: string) => { for (let p = a; p < b; ) { const l = lineOf(p), e = Math.min(b, l.to), t = l.text.slice(p - l.from, e - l.from); for (const r of t.matchAll(/\S+/g)) (g.fillStyle = c), g.fillRect(x0 + (p - l.from + r.index!) * cw, (l.number - 1) * k - off, r[0].length * cw, Math.max(1, k * 0.62)); p = l.to + 1; } };
    g.globalAlpha = 0.75;
    let p = from;
    for (const [a, b, c] of spans) { if (a > p) paint(p, a, tint.t); paint(Math.max(a, from), Math.min(b, to), tint[c as 'c']); p = Math.max(p, b); }
    if (p < to) paint(p, to, tint.t);
    m.setTransform(dpr, 0, 0, dpr, 0, 0), m.clearRect(0, 0, w, h);
    const dot = (pos: number, c: string, x: number, ww: number) => { if (pos > v.state.doc.length) return; m.fillStyle = c; m.fillRect(x, (lineOf(pos).number - 1) * k - off, ww, Math.max(2, k)); };
    for (const x of v.state.field(uses, false)?.places ?? []) dot(x, '#4da3ff', 0, w);
    forEachDiagnostic(v.state, (d, a) => dot(a, d.severity === 'error' ? '#ff6b5a' : '#f5b942', w - 5, 5));
    const s = v.scrollDOM, top = v.lineBlockAtHeight(s.scrollTop), bot = v.lineBlockAtHeight(s.scrollTop + s.clientHeight), y0 = (lineOf(top.from).number - 1) * k - off, y1 = lineOf(bot.to).number * k - off;
    this.win.style.transform = `translateY(${y0}px)`, (this.win.style.height = Math.max(12, y1 - y0) + 'px');
  }
  destroy() { cancelAnimationFrame(this.frame), this.box.remove(); }
}, { eventObservers: { scroll() { this.soon(); } } });

/* ---------- the name of the function, kept at the top ---------- */
const sticky = ViewPlugin.fromClass(class {
  box = document.createElement('div'); frame = 0; of = -1;
  constructor(private v: EditorView) { this.box.className = 'cm-top', v.dom.append(this.box); this.box.onclick = () => { if (this.of >= 0) v.dispatch({ selection: { anchor: this.of }, effects: EditorView.scrollIntoView(this.of, { y: 'start', yMargin: 8 }) }), v.focus(); }; this.soon(); }
  soon() { if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); }); }
  update(u: ViewUpdate) { if (u.docChanged || u.geometryChanged || u.viewportChanged) this.soon(); }
  draw() {
    const { v } = this, y = v.scrollDOM.scrollTop, line = v.lineBlockAtHeight(y + 4), pos = line.from, lines: { from: number; text: string }[] = [];
    // the function, then the « if » and the « for » around the first line that shows
    for (let n: any = syntaxTree(v.state).resolveInner(Math.min(line.to, v.state.doc.length), -1); n; n = n.parent) if (/^(FunctionDefinition|ClassSpecifier|StructSpecifier)$/.test(n.name)) { const l = v.state.doc.lineAt(n.from); if (l.from < pos && v.lineBlockAt(n.to).bottom > y + line.height * 2) lines.unshift({ from: l.from, text: l.text }); }
    const l = lines[0];
    this.box.classList.toggle('on', !!l);
    if (l && l.from !== this.of || l && this.box.textContent !== l.text) this.box.textContent = l.text.trim().replace(/\{\s*$/, '');
    this.of = l?.from ?? -1;
    this.box.style.top = v.scrollDOM.offsetTop + 'px';
    if (l) { const g = v.contentDOM.getBoundingClientRect(), o = v.dom.getBoundingClientRect(); this.box.style.paddingLeft = Math.max(8, g.left - o.left + 6) + 'px'; }
  }
  destroy() { cancelAnimationFrame(this.frame), this.box.remove(); }
}, { eventObservers: { scroll() { this.soon(); } } });
export const shape: Extension = [map, sticky, EditorView.scrollMargins.of(() => ({ top: 24 }))];
