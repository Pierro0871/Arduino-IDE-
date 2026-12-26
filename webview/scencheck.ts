/* « Scénarios d'essai »: what the parts showed during the recording, compared with what they show now. */
import { litProps } from './rewind';
import type { Scenario, ScEvent } from './simtools';

export type Look = Record<string, unknown>;
/** For each part: [clock, what it shows], each time that it changes. */
export type Seen = Record<string, [number, Look][]>;
export interface PartDiff { id: string; at: number; want: Look; got: Look }
const HZ = 16e6, SLACK = 0.45 * HZ, SHORT = 0.18 * HZ, MAX = 500;

const hash = (h: number, v: number) => Math.imul(h ^ v, 16777619) >>> 0;
const hashText = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = hash(h, s.charCodeAt(i)); return h; };
function hashCanvas(c: HTMLCanvasElement) {
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g || !c.width || !c.height) return 0;
  const px = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
  let h = 2166136261;
  for (let i = 0; i < px.length; i++) h = hash(h, px[i]);
  return h;
}
/** What a part shows, in a few values. */
export function glimpse(el: Element): Look {
  const out: Look = {}, props = litProps(el);
  const cvs = [...(el instanceof HTMLCanvasElement ? [el] : []), ...Array.from(el.querySelectorAll('canvas')), ...Array.from(el.shadowRoot?.querySelectorAll('canvas') ?? [])];
  cvs.forEach((c, i) => (out['image' + i] = '#' + hashCanvas(c)));
  if (props) for (const p of props) {
    const v = (el as any)[p];
    if (typeof v === 'number') out[p] = Math.round(v * 1000) / 1000;
    else if (typeof v === 'boolean' || typeof v === 'string') out[p] = v;
    else if (v && (Array.isArray(v) || ArrayBuffer.isView(v)) && (v as any).length <= 64) out[p] = Array.from(v as any);
    else if (v && ArrayBuffer.isView(v)) out[p] = '#' + hashText(String(v));
  } else if (!cvs.length) out.dessin = '#' + hashText(el.innerHTML.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n)))));
  return out;
}
const near = (a: unknown, b: unknown): boolean => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= Math.max(0.15, 0.06 * Math.max(Math.abs(a), Math.abs(b)))
  : Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => near(x, b[i])) : a === b;
export const sameLook = (a: Look, b: Look) => Object.keys({ ...a, ...b }).every((k) => near(a[k], b[k]));
export function note(seen: Seen, id: string, at: number, look: Look) {
  const l = (seen[id] ??= []), last = l[l.length - 1];
  if (l.length < MAX && (!last || !sameLook(last[1], look))) l.push([at, look]);
}
/** The first moment when the part does not show the same. A state that comes a little sooner or later, or that passes too quickly to be seen, is not a difference. */
function firstGap(a: [number, Look][], b: [number, Look][], end: number): number | null {
  for (let i = 0; i < a.length; i++) {
    const from = a[i][0], to = a[i + 1]?.[0] ?? end;
    if (to - from < SHORT || from > end - SLACK) continue;
    let ok = false;
    for (let k = 0; k < b.length && !ok && b[k][0] <= to + SLACK; k++) ok = (b[k + 1]?.[0] ?? end) >= from - SLACK && sameLook(a[i][1], b[k][1]);
    if (!ok) return i;
  }
  return null;
}
const lookAt = (l: [number, Look][], at: number) => l.reduce((v, x) => (x[0] <= at ? x[1] : v), l[0]?.[1] ?? {});
export function compareSeen(before: Seen, now: Seen, end: number): PartDiff[] {
  const out: PartDiff[] = [];
  for (const id of Object.keys(before)) {
    const a = before[id], b = now[id];
    if (!b?.length || a.length >= MAX || b.length >= MAX) continue; // taken away, or changing all the time: nothing to say
    const lost = firstGap(a, b, end), extra = firstGap(b, a, end);
    if (lost === null && extra === null) continue;
    const at = Math.min(lost === null ? Infinity : a[lost][0], extra === null ? Infinity : b[extra][0]), mid = at + SHORT / 2;
    out.push({ id, at, want: lookAt(a, mid), got: lookAt(b, mid) });
  }
  return out.sort((x, y) => x.at - y.at);
}
/** What changed, in words, when it can be said simply. */
export function sayLook(type: string, l: Look, t: (s: string) => string): string {
  if (type === 'led') return t(l.value && (typeof l.brightness !== 'number' || l.brightness > 0.05) ? 'allumée' : 'éteinte');
  if (typeof l.angle === 'number') return `${Math.round(l.angle)}°`;
  if (typeof l.hasSignal === 'boolean') return t(l.hasSignal ? 'sonne' : 'silence');
  return '';
}

/* ---------- the steps of a scenario, one line each ---------- */
export interface Stage { at: number; text: string; ids: number[] }
export const EVENT_WORDS: Record<string, string> = { 'button-press': 'appuie sur', 'button-release': 'relâche', 'rotate-cw': 'tourne à droite', 'rotate-ccw': 'tourne à gauche', 'mpu-shake': 'secoue', 'bt-send': 'envoie par Bluetooth à', 'rfid-badge': 'passe le badge devant' };
const valueText = (d: any) => Object.entries(d ?? {}).map(([, v]) => (typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', ',') : typeof v === 'boolean' ? (v ? '✓' : '✗') : String(v))).slice(0, 3).join(' · ');
/** A press and its release make one line; so does a slider that is dragged. */
export function stagesOf(s: Scenario, label: (id: string) => string, t: (s: string) => string): Stage[] {
  const out: (Stage & { p: string; k: ScEvent['k']; n?: string; until: number })[] = [];
  s.ev.forEach((e, i) => {
    const last = [...out].reverse().find((x) => x.p === e.p);
    if (last && e.n === 'button-release' && last.n === 'button-press' && last.ids.length === 1) return void (last.ids.push(i), (last.text += ` (${((e.c - last.at) / HZ).toFixed(1).replace('.', ',')} s)`));
    if (last && last === out[out.length - 1] && last.k === e.k && e.k !== 'ev' && e.p !== 'serial' && e.c - last.until < 0.6 * HZ) return void (last.ids.push(i), (last.until = e.c), e.k === 'set' && (last.text = `${label(e.p)} → ${valueText(e.d)}`));
    const text = e.p === 'serial' ? `${t('écris dans le moniteur')} « ${String(e.d).trim()} »` : e.k === 'ev' ? `${t(EVENT_WORDS[e.n!] ?? e.n!)} ${label(e.p)}` : e.k === 'raw' ? `${t('touche')} ${label(e.p)}` : `${label(e.p)} → ${valueText(e.d)}`;
    out.push({ at: e.c, until: e.c, text, ids: [i], p: e.p, k: e.k, n: e.n });
  });
  return out.map(({ at, text, ids }) => ({ at, text, ids }));
}
/** The step at another moment (null: taken away). */
export function moveStage(s: Scenario, st: Stage, at: number | null) {
  const mine = new Set(st.ids);
  if (at === null) s.ev = s.ev.filter((_, i) => !mine.has(i));
  else {
    const d = Math.max(0, Math.round(at)) - st.at;
    s.ev.forEach((e, i) => mine.has(i) && (e.c += d));
    s.ev.sort((a, b) => a.c - b.c);
    s.dur = Math.max(s.dur, (s.ev[s.ev.length - 1]?.c ?? 0) + HZ);
  }
}
