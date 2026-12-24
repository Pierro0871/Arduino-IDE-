/* The web page of the ESP32: its description, and the small program that draws it. The same function draws it on the
 * real phone (sent by the board), in the simulated phone and in the editor. */
import * as Blockly from 'blockly/core';
import { state } from './state';

export type WebKind = 'text' | 'value' | 'gauge' | 'chart' | 'button' | 'toggle' | 'slider' | 'color';
export interface WebItem { kind: WebKind; name: string; min?: number; max?: number; unit?: string; color?: string; half?: boolean; day?: boolean } // day: a chart that keeps 24 hours
export interface WebPage { title: string; theme: number; items: WebItem[] }
export const WEB_THEMES = ['Sombre', 'Clair', 'Bleu nuit', 'Forêt', 'Bonbon'];
export const WEB_COLORS = ['#378ef0', '#2ea55a', '#e0483e', '#e8912d', '#9a5bd8', '#14a3a8', '#d84f94', '#6b7280'];
export const isInput = (k: WebKind) => k === 'button' || k === 'toggle' || k === 'slider' || k === 'color';

/** The page of a program: what the editor made, then what the blocks name and the page does not have yet. */
export function pageOf(ws: Blockly.Workspace): WebPage {
  const w = state.web;
  const start = ws.getBlocksByType('web_start', false).find((b) => b.isEnabled());
  const items = [...(w?.items ?? [])];
  const add = (type: string, kind: WebKind) => {
    for (const b of ws.getBlocksByType(type, false)) {
      const name = String(b.getFieldValue('LABEL') ?? '').trim();
      if (b.isEnabled() && name && !items.some((i) => i.name === name)) items.push({ kind, name });
    }
  };
  add('web_value', 'value');
  add('web_on_button', 'button');
  return { title: String(start?.getFieldValue('TITLE') ?? w?.title ?? 'Ma carte'), theme: w?.theme ?? 0, items };
}

export const WEB_CSS = `.pg{--b:#17191d;--c:#24272d;--f:#eceef1;--s:#9aa1ab;font-family:system-ui,sans-serif;background:var(--b);color:var(--f);min-height:100%;box-sizing:border-box;padding:18px 14px}
.pg.t1{--b:#f2f4f7;--c:#fff;--f:#1c2026;--s:#667080}.pg.t2{--b:#0b1730;--c:#15264a;--f:#e6eeff;--s:#8fa6d4}.pg.t3{--b:#10231a;--c:#1b3a2b;--f:#e6f5ec;--s:#8fbda3}.pg.t4{--b:#fff0f6;--c:#fff;--f:#4a1530;--s:#a8708b}
.pg h1{font-size:24px;margin:0 0 14px;overflow-wrap:anywhere}.pg .g{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:560px;margin:auto}.pg h1{max-width:560px;margin:0 auto 14px}
.pg .i{grid-column:span 2;background:var(--c);border-radius:14px;padding:12px 14px;min-width:0;box-sizing:border-box}.pg .i.h{grid-column:span 1}.pg .n{font-size:14px;color:var(--s);overflow-wrap:anywhere}
.pg .v{font-size:28px;font-weight:600;overflow-wrap:anywhere}.pg .tx{background:none;padding:2px 4px;font-size:16px}
.pg button{width:100%;font:600 19px system-ui,sans-serif;color:#fff;border:0;border-radius:14px;padding:17px 10px;cursor:pointer;touch-action:manipulation}.pg button:active{filter:brightness(.8)}.pg .bt{padding:0;background:none}
.pg .tg{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:18px;cursor:pointer}.pg .tg input{appearance:none;width:54px;height:30px;border-radius:15px;background:#8885;position:relative;margin:0;cursor:pointer;flex:none}
.pg .tg input:before{content:"";position:absolute;width:24px;height:24px;border-radius:50%;background:#fff;top:3px;left:3px;transition:left .15s}.pg .tg input:checked{background:var(--k)}.pg .tg input:checked:before{left:27px}
.pg input[type=range]{width:100%;height:34px;margin:4px 0 0;accent-color:var(--k)}.pg input[type=color]{width:100%;height:46px;border:0;border-radius:10px;background:none;padding:0}.pg svg{display:block;width:100%}.pg .hr{display:flex;justify-content:space-between;font-size:12px;color:var(--s);margin:2px 0 4px}.pg button.dl{background:#8883;color:var(--f);font-size:14px;padding:9px;margin-top:8px}.pg .off{text-align:center;color:#e8912d;font-size:14px;min-height:20px;margin-top:10px}`;

export type PageSpec = [title: string, theme: number, items: [kind: string, name: string, min: number, max: number, unit: string, color: string, half: number, day: number][]];
/** The last 24 hours of a chart, as the board tells them: one value every `p` seconds, the last one `a` seconds ago. */
export interface DayData { p: number; a: number; v: (number | null)[]; lo: number | null; hi: number | null }
export const DAY_POINTS = 144;
export const pageSpec = (p: WebPage): PageSpec => [p.title, p.theme, p.items.map((i) => [i.kind, i.name, i.min ?? 0, i.max ?? 100, i.unit ?? '', i.color ?? WEB_COLORS[0], i.half ? 1 : 0, i.kind === 'chart' && i.day ? 1 : 0])];

/** Draws the page in `root`; `send` tells the board that an item changed. Returns the function that shows new values.
 * Runs on the phone too: nothing from outside may be used here. */
export function pageClient(root: any, spec: PageSpec, send: (n: number, v: string) => void, ask?: (n: number, got: (d: DayData) => void) => void, save?: (name: string, text: string) => void): (values: string[] | null) => void {
  const doc = root.ownerDocument, NS = 'http://www.w3.org/2000/svg';
  const el = (tag: string, cls: string, parent: any, text?: string) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const svg = (parent: any, tag: string, at: any) => {
    const e = doc.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    parent.appendChild(e);
    return e;
  };
  root.className = 'pg t' + spec[1];
  root.textContent = '';
  el('h1', '', root, spec[0]);
  const grid = el('div', 'g', root), off = el('div', 'off', root);
  const show: ((v: string) => void)[] = [];
  spec[2].forEach((it, n) => {
    const kind = it[0], name = it[1], min = it[2], max = it[3], unit = it[4] ? ' ' + it[4] : '', color = it[5];
    const box = el('div', 'i' + (it[6] ? ' h' : ''), grid);
    box.dataset.n = String(n);
    box.style.setProperty('--k', color);
    let held = 0; // the finger is on it: do not move it
    const hold = () => { held = Date.now(); };
    const free = () => Date.now() - held > 1500;
    if (kind === 'text') { box.className += ' tx'; box.textContent = name; show.push((v) => { if (v) box.textContent = v; }); return; }
    if (kind === 'button') {
      box.className += ' bt';
      const b = el('button', '', box, name);
      b.style.background = color;
      b.onclick = () => send(n, '1');
      show.push(() => {});
      return;
    }
    if (kind === 'toggle') {
      const l = el('label', 'tg', box);
      el('span', '', l, name);
      const c = el('input', '', l);
      c.type = 'checkbox';
      c.onchange = () => { hold(); send(n, c.checked ? '1' : '0'); };
      show.push((v) => { if (free()) c.checked = Number(v) > 0; });
      return;
    }
    const head = el('div', 'n', box, name);
    if (kind === 'slider') {
      const r = el('input', '', box);
      r.type = 'range';
      r.min = min; r.max = max; r.step = max - min > 20 ? 1 : (max - min) / 100;
      r.value = min;
      const label = () => { head.textContent = name + ' : ' + String(Math.round(r.value * 100) / 100).replace('.', ',') + unit; };
      let last = 0, wait: any = 0;
      const tell = () => { last = Date.now(); send(n, r.value); };
      r.oninput = () => { hold(); label(); clearTimeout(wait); if (Date.now() - last > 150) tell(); else wait = setTimeout(tell, 160); };
      label();
      show.push((v) => { if (free() && v !== '') { r.value = v.replace(',', '.'); label(); } });
      return;
    }
    if (kind === 'color') {
      const c = el('input', '', box);
      c.type = 'color';
      c.value = '#ffffff';
      c.oninput = () => { hold(); send(n, String(parseInt(c.value.slice(1), 16))); };
      show.push((v) => { if (free() && v !== '') c.value = '#' + ('000000' + Number(v).toString(16)).slice(-6); });
      return;
    }
    if (kind === 'gauge') {
      const s = svg(box, 'svg', { viewBox: '0 0 120 70' });
      const d = 'M14 62A46 46 0 0 1 106 62';
      svg(s, 'path', { d, fill: 'none', stroke: '#8884', 'stroke-width': 11, 'stroke-linecap': 'round' });
      const arc = svg(s, 'path', { d, fill: 'none', stroke: color, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-dasharray': '0 999' });
      const txt = svg(s, 'text', { x: 60, y: 60, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 600, fill: 'currentColor' });
      show.push((v) => {
        const x = parseFloat(String(v).replace(',', '.')), p = Math.max(0, Math.min(1, (x - min) / (max - min || 1)));
        arc.setAttribute('stroke-dasharray', (p * 144.5 || 0) + ' 999');
        arc.setAttribute('stroke-opacity', p > 0 ? '1' : '0');
        txt.textContent = v === '' ? '–' : v + unit;
      });
      return;
    }
    const val = el('div', 'v', box, '–');
    if (kind === 'chart' && it[7]) {
      // 24 hours: the curve comes from the board, the hours from the clock of the phone
      const s = svg(box, 'svg', { viewBox: '0 0 300 100', preserveAspectRatio: 'none', height: 110 });
      const ticks = svg(s, 'path', { stroke: '#8886', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', fill: 'none' });
      const line = svg(s, 'path', { fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' });
      const hours = el('div', 'hr', box), info = el('div', 'n', box), b = el('button', 'dl', box, '⬇ Télécharger en tableau');
      let day: any = null, at = 0, next = 0;
      const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
      const when = (i: number) => new Date(at - (day.a + (day.v.length - 1 - i) * day.p) * 1000);
      const hm = (d: Date) => ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      const sum = () => { info.textContent = day.lo === null ? 'La courbe se remplit petit à petit' : 'min ' + num(day.lo) + unit + ' · max ' + num(day.hi) + unit + (day.p < 60 ? ' (simulation : 10 min passent en ' + day.p + ' s)' : ' sur 24 h'); };
      const draw = (d: any) => {
        day = d; at = Date.now();
        const k = d.v.filter((x: any) => x !== null), lo = Math.min.apply(null, k), hi = Math.max.apply(null, k), h = hi - lo || 1;
        const X = (i: number) => Math.round((i * 3000) / Math.max(1, d.v.length - 1)) / 10;
        let path = '', on = false, grid = '', text = '';
        d.v.forEach((y: any, i: number) => {
          if (y === null) { on = false; return; }
          const p = X(i) + ' ' + Math.round((94 - ((y - lo) / h) * 86) * 10) / 10;
          path += on ? 'L' + p : 'M' + p + 'L' + p;
          on = true;
        });
        line.setAttribute('d', path);
        hours.textContent = '';
        [0, 0.25, 0.5, 0.75, 1].forEach((f) => { grid += 'M' + f * 300 + ' 0V100'; text = hm(when(Math.round(f * (d.v.length - 1)))); el('span', '', hours, text); });
        ticks.setAttribute('d', grid);
        sum();
      };
      // the finger on the curve: the value at that time
      s.addEventListener('pointermove', (e: any) => {
        if (!day) return;
        const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(day.v.length - 1, Math.round(((e.clientX - r.left) / r.width) * (day.v.length - 1))));
        info.textContent = hm(when(i)) + ' : ' + (day.v[i] === null ? 'pas de mesure' : num(day.v[i]) + unit);
      });
      s.addEventListener('pointerleave', () => { if (day) sum(); });
      b.onclick = () => {
        if (!day) return;
        const two = (x: number) => ('0' + x).slice(-2);
        const rows = day.v.map((y: any, i: number) => { const d = when(i); return y === null ? '' : two(d.getDate()) + '/' + two(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + hm(d) + ';' + num(y); }).filter(Boolean);
        const csv = '\ufeffDate;' + name + (it[4] ? ' (' + it[4] + ')' : '') + '\r\n' + rows.join('\r\n') + '\r\n', file = (name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-') || 'mesures') + '.csv';
        if (save) return save(file, csv);
        const a = doc.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = file;
        a.click();
      };
      show.push((v) => {
        val.textContent = v === '' ? '–' : v + unit;
        if (ask && Date.now() > next) { next = Date.now() + 30000; ask(n, (d) => { next = Date.now() + (d.p < 60 ? 1500 : 60000); draw(d); }); }
      });
      return;
    }
    if (kind === 'chart') {
      const s = svg(box, 'svg', { viewBox: '0 0 300 90', preserveAspectRatio: 'none', height: 90 });
      const line = svg(s, 'polyline', { fill: 'none', stroke: color, 'stroke-width': 2.5, 'vector-effect': 'non-scaling-stroke' });
      const pts: number[] = [], range = el('div', 'n', box);
      show.push((v) => {
        const x = parseFloat(String(v).replace(',', '.'));
        if (isNaN(x)) return;
        val.textContent = v + unit;
        pts.push(x);
        if (pts.length > 60) pts.shift();
        const lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), h = hi - lo || 1;
        line.setAttribute('points', pts.map((y, i) => (i * 300) / Math.max(1, pts.length - 1) + ',' + (84 - ((y - lo) / h) * 78)).join(' '));
        range.textContent = 'min ' + lo + unit + ' · max ' + hi + unit;
      });
      return;
    }
    show.push((v) => { val.textContent = v === '' ? '–' : v + unit; val.style.fontSize = val.textContent.length > 7 ? (it[6] ? '18px' : '22px') : ''; });
  });
  return (values) => {
    off.textContent = values ? '' : 'La carte ne répond pas…';
    if (values) values.forEach((v, i) => show[i] && show[i](v));
  };
}

const jsonSafe = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, ' ');
/** The whole page, as the board sends it. */
export const pageHtml = (p: WebPage) =>
  `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${p.title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>
<style>html,body{height:100%;margin:0}
${WEB_CSS}</style><div id="p"></div><script>
var client=${pageClient.toString()};
var show=client(document.getElementById("p"),${jsonSafe(pageSpec(p))},function(n,v){fetch("/b?n="+n+"&v="+encodeURIComponent(v))},function(n,f){fetch("/h?n="+n).then(function(r){return r.json()}).then(f,function(){})});
function lire(){fetch("/v").then(function(r){return r.json()}).then(show,function(){show(null)}).then(function(){setTimeout(lire,700)})}
lire()
</script></html>`;

/** The names of the messages between boards, from the blocks. */
export function nowNames(ws: Blockly.Workspace): { name: string; on: boolean; in: boolean }[] {
  const all: { name: string; on: boolean; in: boolean }[] = [];
  for (const b of ws.getAllBlocks(false)) {
    if (!/^now_(send|on|value|text|age)$/.test(b.type) || !b.isEnabled() || b.isInFlyout) continue;
    const name = nowName(b);
    let x = all.find((y) => y.name === name);
    if (!x) all.push((x = { name, on: false, in: false }));
    if (b.type === 'now_on') x.on = true;
    if (b.type !== 'now_send') x.in = true;
  }
  return all.sort((a, b) => (a.name < b.name ? -1 : 1));
}
export const nowName = (b: Blockly.Block) => String(b.getFieldValue('NAME') ?? '').replace(/[|\r\n]/g, ' ').trim() || 'message';
