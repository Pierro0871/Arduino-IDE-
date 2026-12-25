/* « Vérifier l'écran tout seul »: small tests written in words (press, set, wait, the screen must show…), played by the
 * simulation one after the other, each one from the start of the program. */
import type { CPart } from './circuit';
import type { Range } from './simtools';
import { baseGlyph } from './fonts';
import { letterDrawn, letterOf } from './letters';
import { cellsOf } from './segments';

export interface TestStep { do: 'press' | 'set' | 'wait' | 'see' | 'notsee' | 'on' | 'off'; part?: string; key?: string; value?: number; text?: string }
export interface ScreenTest { id: string; name: string; steps: TestStep[] }
export interface TestResult { ok: boolean; at: number; saw?: string }

const TEXT = ['lcd'], SEGS = ['seg7', 'seg4', 'tm1637', 'ht16k33', 'max7219', 'display'];
export const isScreen = (p: CPart) => [...TEXT, ...SEGS, 'oled', 'tft'].includes(p.type);
const plain = (s: string) => [...s].map((c) => letterOf(c)?.base ?? c).join('').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** The lines of a character screen; null for a screen made of pixels. */
export function linesOf(p: CPart, el: any): string[] | null {
  if (p.type === 'lcd') {
    const cols = p.rows === 4 ? 20 : 16, ch = Array.from(el.characters as ArrayLike<number>);
    const one = (c: number) => (c < 8 ? letterDrawn(el.font, c) : c === 0xe1 ? 'a' : c === 0xef ? 'o' : c === 0xf5 ? 'u' : c === 0xee ? 'n' : c === 0xdf ? '°' : c > 126 ? ' ' : String.fromCharCode(c));
    return Array.from({ length: ch.length / cols }, (_, r) => ch.slice(r * cols, (r + 1) * cols).map(one).join('').trimEnd());
  }
  if (SEGS.includes(p.type)) return [cells(el).map((c) => SEG_NAMES.find((x) => cellsOf(x)[0] === (c & 0x7f)) ?? (c & 0x7f ? '?' : ' ')).join('')];
  return null;
}
const SEG_NAMES = [...'0123456789ACEFHLPUbcdhnortuy-_'];
const cells = (el: any): number[] => {
  const v = Array.from((el.values ?? el.querySelector?.('wokwi-7segment')?.values ?? []) as ArrayLike<number>);
  return Array.from({ length: Math.ceil(v.length / 8) }, (_, d) => v.slice(d * 8, d * 8 + 8).reduce((a, x, b) => a | (Number(x) > 0.05 ? 1 << b : 0), 0));
};
const digit = (c?: string) => !!c && /[0-9]/.test(c);
/** « 1 » is not in « 21 », nor in « 1,5 ». */
function holds(line: string, want: string) {
  for (let i = line.indexOf(want); i >= 0; i = line.indexOf(want, i + 1)) {
    const a = line[i - 1], b = line[i + want.length];
    if (digit(want[0]) && (digit(a) || a === '-' || (/[.,]/.test(a ?? '') && digit(line[i - 2])))) continue;
    if (digit(want.slice(-1)) && (digit(b) || (/[.,]/.test(b ?? '') && digit(line[i + want.length + 1])))) continue;
    return true;
  }
  return false;
}
export function shows(p: CPart, el: any, text: string): boolean {
  const want = text.trim();
  if (!want) return false;
  if (SEGS.includes(p.type)) {
    const have = cells(el).map((c) => c & 0x7f), w = cellsOf(want).map((c) => c & 0x7f), num = /^[-\d.,:]+$/.test(want);
    return have.some((_, i) => i + w.length <= have.length && w.every((c, k) => have[i + k] === c) && (!num || (!have[i - 1] && !have[i + w.length])));
  }
  const lines = linesOf(p, el);
  if (lines) return lines.some((l) => holds(l.replace(/\s+/g, ' '), plain(want).replace(/\s+/g, ' ')));
  const c = el.querySelector?.('canvas') ?? el.shadowRoot?.querySelector('canvas');
  return !!c && drawn(c, want);
}
/** Looks for a text drawn with the 5×7 letters, 1 to 6 times bigger, whatever its colours. */
function drawn(c: HTMLCanvasElement, want: string): boolean {
  const W = c.width, H = c.height, px = new Uint32Array(c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, W, H).data.buffer);
  const glyphs = [...want].map((ch) => baseGlyph(ch, 5, 7));
  for (let s = 1; s <= 6; s++) {
    const w = glyphs.length * 6 * s - s, h = 7 * s, half = s >> 1;
    if (w > W || h > H) break;
    const on: number[] = [], off: number[] = [];
    glyphs.forEach((g, n) => g.forEach((row, y) => {
      for (let x = 0; x < 5; x++) (row & (1 << (4 - x)) ? on : off).push((y * s + half) * W + (n * 6 + x) * s + half);
    }));
    if (!on.length) return false;
    // letter by letter would be the same everywhere: the points are taken from the whole text, far apart
    const mix = (a: number[]) => a.map((v, i) => [(i * 7919) % a.length, v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const on1 = mix(on), off1 = mix(off);
    for (let y = 0; y + h <= H; y++)
      next: for (let x = 0; x + w <= W; x++) {
        const o = y * W + x, ink = px[o + on1[0]], paper = px[o + off1[0]];
        if (ink === paper) continue;
        for (let i = 1; i < off1.length; i++) if (px[o + off1[i]] !== paper || (i < on1.length && px[o + on1[i]] !== ink)) continue next;
        for (let i = off1.length; i < on1.length; i++) if (px[o + on1[i]] !== ink) continue next;
        // a digit just before or after: another number
        const side = (dx: number) => '0123456789'.split('').some((d) => baseGlyph(d, 5, 7).every((row, yy) => [0, 1, 2, 3, 4].every((xx) => {
          const X = x + dx + xx * s + half;
          return X >= 0 && X < W && (px[(y + yy * s + half) * W + X] === ink) === !!(row & (1 << (4 - xx)));
        })));
        if ((digit(want[0]) && side(-6 * s)) || (digit(want.slice(-1)) && side(w + s))) continue;
        return true;
      }
  }
  return false;
}

export interface TestHost {
  parts: () => CPart[];
  label: (p: CPart) => string;
  ranges: (p: CPart) => Range[];
  tests: ScreenTest[];
  results: Map<string, TestResult>;
  changed: () => void;
  run: (ids: string[]) => void;
  suggest: () => void;
  busy: () => string | null; // the test being played
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The window with the tests. Returns what redraws it. */
export function testDialog(h: TestHost, t: (s: string) => string): () => void {
  document.getElementById('st-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'st-dlg';
  box.className = 'modal-dlg';
  const opts = (list: CPart[], cur?: string) => list.map((p) => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(h.label(p))}</option>`).join('');
  const kinds = () => {
    const parts = h.parts(), buttons = parts.filter((p) => p.type === 'button'), sensors = parts.filter((p) => h.ranges(p).length), screens = parts.filter(isScreen), leds = parts.filter((p) => p.type === 'led');
    return { buttons, sensors, screens, leds };
  };
  const stepHtml = (s: TestStep, i: number, n: number, res?: TestResult) => {
    const k = kinds(), sel = (list: CPart[]) => `<select data-f="part" data-t="${i}" data-s="${n}">${opts(list, s.part)}</select>`;
    const mark = !res ? '' : n < res.at || res.ok ? '<i class="ok">✓</i>' : n === res.at ? '<i class="ko">✕</i>' : '<i></i>';
    const p = h.parts().find((x) => x.id === s.part), r = p && h.ranges(p);
    const body = s.do === 'press' ? `${esc(t('appuyer sur'))} ${sel(k.buttons)}`
      : s.do === 'set' ? `${esc(t('mettre'))} ${sel(k.sensors)} ${esc(t('à'))} ${r && r.length > 1 ? `<select data-f="key" data-t="${i}" data-s="${n}">${r.map((x) => `<option value="${x.key}"${x.key === s.key ? ' selected' : ''}>${esc(t(x.label))}</option>`).join('')}</select>` : ''}<input data-f="value" type="number" data-t="${i}" data-s="${n}" value="${s.value ?? 0}"> ${r && r.length === 1 ? esc(t(r[0].label)) : ''}`
        : s.do === 'wait' ? `${esc(t('attendre'))} <input data-f="value" type="number" min="0.1" max="30" step="0.1" data-t="${i}" data-s="${n}" value="${s.value ?? 1}"> s`
          : s.do === 'on' || s.do === 'off' ? `${sel(k.leds)} ${esc(t(s.do === 'on' ? 'doit être allumée' : 'doit être éteinte'))}`
            : `${sel(k.screens)} ${esc(t(s.do === 'see' ? 'doit montrer' : 'ne doit pas montrer'))} <input data-f="text" data-t="${i}" data-s="${n}" value="${esc(s.text ?? '')}" maxlength="40" placeholder="${esc(t('le texte'))}">`;
    const saw = res && !res.ok && n === res.at && res.saw !== undefined ? `<div class="st-saw">${esc(t('l’écran montrait'))} : <code>${esc(res.saw || t('(rien)'))}</code></div>` : '';
    return `<li>${mark}<span>${body}</span><button data-a="delstep" data-t="${i}" data-s="${n}" title="${esc(t('Enlever'))}">✕</button>${saw}</li>`;
  };
  const draw = () => {
    if (!box.isConnected && box.innerHTML) return;
    const k = kinds(), busy = h.busy(), ok = h.tests.filter((x) => h.results.get(x.id)?.ok).length, done = h.tests.filter((x) => h.results.has(x.id)).length;
    const adds: [string, string, boolean][] = [['press', '👆 ' + t('appuyer'), !!k.buttons.length], ['set', '🎚 ' + t('régler un capteur'), !!k.sensors.length], ['wait', '⏱ ' + t('attendre'), true], ['see', '👀 ' + t('l’écran montre'), !!k.screens.length], ['notsee', '🚫 ' + t('l’écran ne montre pas'), !!k.screens.length], ['on', '💡 ' + t('LED allumée'), !!k.leds.length], ['off', '⚫ ' + t('LED éteinte'), !!k.leds.length]];
    box.innerHTML = `<div class="dr-panel" style="width:min(720px,95vw)"><div class="dr-head"><b>✅ ${esc(t('Vérifier l’écran tout seul'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      <p class="hint">${esc(t('Écris ce qui doit se passer. La simulation le joue et te dit si ton programme marche encore.'))}</p>
      <div class="insp-row"><button class="primary" data-a="run"${busy || !h.tests.length ? ' disabled' : ''}>▶ ${esc(busy ? t('Vérification en cours…') : t('Tout vérifier'))}</button><button data-a="new"${busy ? ' disabled' : ''}>＋ ${esc(t('Nouveau test'))}</button><button data-a="suggest"${busy ? ' disabled' : ''} title="${esc(t('Lance le programme, appuie sur les boutons et note ce que l’écran montre aujourd’hui'))}">✨ ${esc(t('Écrire les tests pour moi'))}</button>${done ? `<b class="${ok === done ? 'st-ok' : 'st-ko'}">${ok} / ${done} ${esc(t('réussi(s)'))}</b>` : ''}</div>
      <div class="st-list">${h.tests.map((x, i) => {
        const res = h.results.get(x.id);
        return `<div class="st-test ${busy === x.id ? 'busy' : res ? (res.ok ? 'ok' : 'ko') : ''}"><div class="insp-row"><b>${busy === x.id ? '⏳' : res ? (res.ok ? '✅' : '❌') : '▫'}</b><input data-f="name" data-t="${i}" value="${esc(x.name)}" maxlength="50"><button data-a="one" data-t="${i}"${busy ? ' disabled' : ''} title="${esc(t('Vérifier seulement ce test'))}">▶</button><button data-a="del" data-t="${i}" title="${esc(t('Supprimer'))}">🗑</button></div>
          <ol>${x.steps.map((s, n) => stepHtml(s, i, n, res)).join('')}</ol><div class="insp-row st-add">${adds.filter((a) => a[2]).map(([d, l]) => `<button data-a="step" data-do="${d}" data-t="${i}">${esc(l)}</button>`).join('')}</div></div>`;
      }).join('') || `<p class="hint">${esc(t('Aucun test pour l’instant.'))}</p>`}</div></div>`;
  };
  const touch = (i: number) => { h.results.delete(h.tests[i].id); h.changed(); };
  box.addEventListener('change', (e) => {
    const f = e.target as HTMLInputElement, i = Number(f.dataset.t);
    if (!f.dataset.f) return;
    if (f.dataset.f === 'name') return (h.tests[i].name = f.value), h.changed();
    const s = h.tests[i].steps[Number(f.dataset.s)];
    (s as any)[f.dataset.f] = f.dataset.f === 'value' ? Number(f.value) || 0 : f.value;
    if (f.dataset.f === 'part' && s.do === 'set') s.key = h.ranges(h.parts().find((p) => p.id === s.part)!)[0]?.key;
    touch(i);
    draw();
  });
  box.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'), a = b?.dataset.a, i = Number(b?.dataset.t);
    if (e.target === box || a === 'close') return box.remove();
    if (!a) return;
    if (a === 'run') return h.run(h.tests.map((x) => x.id));
    if (a === 'one') return h.run([h.tests[i].id]);
    if (a === 'suggest') return h.suggest();
    if (a === 'new') h.tests.push({ id: 't' + Date.now().toString(36), name: `${t('Test')} ${h.tests.length + 1}`, steps: [] }), h.changed();
    else if (a === 'del') h.results.delete(h.tests[i].id), h.tests.splice(i, 1), h.changed();
    else if (a === 'delstep') h.tests[i].steps.splice(Number(b!.dataset.s), 1), touch(i);
    else if (a === 'step') {
      const k = kinds(), d = b!.dataset.do as TestStep['do'];
      const list = d === 'press' ? k.buttons : d === 'set' ? k.sensors : d === 'wait' ? [] : d === 'on' || d === 'off' ? k.leds : k.screens, p = list[0];
      h.tests[i].steps.push({ do: d, ...(p ? { part: p.id } : {}), ...(d === 'wait' ? { value: 1 } : {}), ...(d === 'set' ? { key: h.ranges(p)[0].key, value: h.ranges(p)[0].max } : {}), ...(d === 'see' || d === 'notsee' ? { text: '' } : {}) });
      touch(i);
    }
    draw();
  });
  draw();
  document.body.appendChild(box);
  return draw;
}
