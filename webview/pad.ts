/* The arrows of the keyboard, the space bar and a USB gamepad move the buttons, the joystick and the knob of the
 * simulated circuit. Who does what is found from the names of the parts, without any setting. */
import type { CPart } from './circuit';
import { t } from './i18n';

type Dir = 'left' | 'right' | 'up' | 'down';
type Act = Dir | 'fire' | 'extra1' | 'extra2' | 'extra3';
const WORDS: [Act, RegExp][] = [
  ['left', /gauche|left|←|◀|\bmoins\b|pr[ée]c/i], ['right', /droit|right|→|▶|\bplus\b|suiv|next/i],
  ['up', /haut\b|\bup\b|mont|↑|▲/i], ['down', /\bbas\b|down|descen|↓|▼/i],
  ['fire', /\bok\b|valid|tir|saut|sauter|feu|entr[ée]|jou|start|select/i],
];
const KEYS: Record<string, Act> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'fire', Enter: 'fire' };
const SIGN: Record<Act, string> = { left: '←', right: '→', up: '↑', down: '↓', fire: 'Espace', extra1: 'B', extra2: 'X', extra3: 'Y' };

export interface PadHost { parts: CPart[]; el: (id: string) => any; label: (p: CPart) => string; free: () => boolean; said: (text: string) => void }
export function setupPad(h: PadHost) {
  const joy = h.parts.find((p) => p.type === 'joystick'), knob = h.parts.find((p) => p.type === 'encoder');
  const buttons = h.parts.filter((p) => p.type === 'button');
  const map = new Map<Act, CPart>(), left = [...buttons];
  const give = (a: Act, p?: CPart) => { if (p && !map.has(a)) (map.set(a, p), left.splice(left.indexOf(p), 1)); };
  // the names first
  for (const [a, re] of WORDS) if (!joy || a === 'fire') give(a, left.find((p) => re.test(p.name ?? '')));
  const named = map.size > (map.has('fire') ? 1 : 0);
  // then the order of the buttons
  if (!joy && !knob && !named && left.length > 1) for (const a of (left.length === 3 ? ['left', 'right'] : ['left', 'right', 'up', 'down']) as Act[]) give(a, left[0]);
  const press = joy ?? knob;
  if (!press) give('fire', left[0]);
  for (const a of ['fire', 'extra1', 'extra2', 'extra3'] as Act[]) if (a !== 'fire' || !press) give(a, left[0]);
  if (!map.size && !joy && !knob) return null;

  const down = new Set<Act>();
  let stick: [number, number] = [0, 0];
  const send = (p: CPart, on: boolean) => {
    const el = h.el(p.id);
    if (!el) return;
    if (p.type !== 'button') el.pressed = on;
    el.dispatchEvent(new CustomEvent(on ? 'button-press' : 'button-release'));
  };
  const lean = () => {
    if (!joy) return;
    const el = h.el(joy.id), x = stick[0] || (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0), y = stick[1] || (down.has('down') ? 1 : 0) - (down.has('up') ? 1 : 0);
    el.xValue = -x; // 1 is the left, and the top
    el.yValue = -y;
    el.dispatchEvent(new InputEvent('input'));
  };
  /** Returns true when the key was of some use. */
  const set = (a: Act, on: boolean, again = false): boolean => {
    const arrow = a === 'left' || a === 'right' || a === 'up' || a === 'down', b = map.get(a);
    const turns = arrow && !joy && !b && !!knob;
    if (!b && !turns && !(arrow && joy) && !(a === 'fire' && press)) return false;
    if (on && turns) {
      const el = h.el(knob!.id), cw = a === 'right' || a === 'up';
      el.angle = (Number(el.angle ?? 0) + (cw ? 18 : 342)) % 360;
      el.dispatchEvent(new InputEvent(cw ? 'rotate-cw' : 'rotate-ccw'));
      return true;
    }
    if (again || down.has(a) === on) return true;
    on ? down.add(a) : down.delete(a);
    if (b) send(b, on);
    else if (arrow) lean();
    else send(press!, on);
    return true;
  };

  /* the gamepad is looked at, it does not say anything by itself */
  const PAD: [number, Act][] = [[14, 'left'], [15, 'right'], [12, 'up'], [13, 'down'], [0, 'fire'], [1, 'extra1'], [2, 'extra2'], [3, 'extra3']];
  const held = new Set<Act>();
  let known = '', turn = 0;
  const tick = () => {
    let pad: Gamepad | null | undefined;
    try { pad = navigator.getGamepads?.().find((g) => g?.connected); } catch { return; } // not allowed in this window
    if ((pad?.id ?? '') !== known) {
      known = pad?.id ?? '';
      h.said(pad ? `🎮 ${t('Manette branchée')} : ${legend()}` : t('Manette débranchée'));
      if (!pad) {
        for (const a of held) set(a, false);
        held.clear();
        if (stick[0] || stick[1]) (stick = [0, 0]), lean();
      }
    }
    if (!pad || !h.free()) return;
    const ax = (i: number) => (Math.abs(pad!.axes[i] ?? 0) > 0.15 ? pad!.axes[i] : 0);
    const want = new Set(PAD.filter(([i]) => pad!.buttons[i]?.pressed).map(([, a]) => a));
    if (joy) {
      const now: [number, number] = [ax(0), ax(1)];
      if (now[0] !== stick[0] || now[1] !== stick[1]) (stick = now), lean();
    } else {
      if (ax(0) < -0.5) want.add('left');
      if (ax(0) > 0.5) want.add('right');
      if (ax(1) < -0.5) want.add('up');
      if (ax(1) > 0.5) want.add('down');
    }
    // the knob: one notch at once, then one every 8 pictures while it is held
    turn = want.size ? turn + 1 : 0;
    for (const a of want) if (!held.has(a) || (!joy && knob && !map.has(a) && a !== 'fire' && turn % 8 === 0)) set(a, true);
    for (const a of held) if (!want.has(a)) set(a, false);
    held.clear();
    want.forEach((a) => held.add(a));
  };
  const legend = () => {
    const out: string[] = [];
    if (joy) out.push(`← ↑ → ↓ ${h.label(joy)}`);
    else if (knob && !map.has('left')) out.push(`← → ${h.label(knob)}`);
    for (const [a, p] of map) if (!a.startsWith('extra')) out.push(`${t(SIGN[a])} ${h.label(p)}`);
    if (press && !map.has('fire')) out.push(`${t('Espace')} ${t('appuyer sur')} ${h.label(press)}`);
    return out.join(' · ');
  };
  return {
    legend, tick,
    key(e: KeyboardEvent, on: boolean): boolean {
      const a = KEYS[e.key];
      if (!a || e.ctrlKey || e.metaKey || e.altKey) return false;
      return (on && !h.free()) ? false : set(a, on, e.repeat);
    },
    release() { for (const a of [...down]) set(a, false); },
  };
}
