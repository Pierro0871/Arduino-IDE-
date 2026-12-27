/* The rest of the line, in grey, before it is typed. Everything comes from the program itself, from the wiring and from a few habits of Arduino: nothing leaves the computer. */
import { completionStatus, hasNextSnippetField, snippet } from '@codemirror/autocomplete';
import { type EditorState, StateEffect, StateField, type Extension, Facet, Prec } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, WidgetType } from '@codemirror/view';
import { functionsOf } from './lang';
import { callAt, headerOf, HEADERS, hasInclude, pinChoices, pinNames, pinWanted, theWiring, values } from './smart';

/** « ${…} » marks what will be selected once accepted; « ${} » where the cursor ends. */
export interface Ghost { pos: number; eat: number; text: string }
const NAMES: Record<string, string> = { led: 'LED', button: 'BOUTON', buzzer: 'BUZZER', pot: 'POTENTIOMETRE', servo: 'SERVO', relay: 'RELAIS', pir: 'MOUVEMENT', light: 'LUMIERE', dht: 'DHT_BROCHE', strip: 'RUBAN', slide: 'INTERRUPTEUR', touch: 'TOUCHE', soil: 'TERRE', rain: 'PLUIE', gas: 'GAZ', flame: 'FLAMME', sound: 'SON', motor: 'MOTEUR' };
const plain = (s: string) => s.replace(/\$\{([^}]*)\}/g, '$1');
const bareOf = (l: string) => l.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/\/\/.*/, '');
const even = (s: string) => (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);
const block = (head: string, body = '${}') => `${head} {\n  ${body}\n}`;

/** The whole lines that may be meant, the most likely first. */
function lines(text: string, line: string, level: number, inside: string): string[] {
  const names = pinNames(text), w = theWiring(), i = 'ijkmn'[Math.max(0, [...'ijkmn'].findIndex((x) => !new RegExp(`for \\(\\w+ ${x} `).test(text.split('\n').filter((l) => /^\s*/.exec(l)![0].length < level).slice(-40).join('\n'))))];
  const partsOf = (n: string) => w.pins.find((p) => p.n === n)?.parts.join() ?? '', out: string[] = [];
  const button = [...names].find(([k, n]) => /button|slide|touch|pir/.test(partsOf(n)) || new RegExp(`pinMode\\s*\\(\\s*${k}\\s*,\\s*INPUT`).test(text));
  const clock = /\bunsigned long\s+(\w+)\s*=\s*0\s*;/.exec(text)?.[1];
  if (inside) {
    if (inside === 'setup') for (const [k, n] of names) if (!new RegExp(`pinMode\\s*\\(\\s*${k}\\b`).test(text) && !/pot|light|soil|servo|strip|dht/.test(partsOf(n))) out.push(`pinMode(${k}, ${/button|slide/.test(partsOf(n)) || /bouton|button/i.test(k) ? 'INPUT_PULLUP' : /pir|touch|flame|echo|capteur/i.test(partsOf(n) + k) ? 'INPUT' : 'OUTPUT'});`);
    if (inside === 'setup' && !/Serial\.begin/.test(text)) out.push(`Serial.begin(\${${w.esp ? 115200 : 9600}});`);
    out.push(`for (int ${i} = 0; ${i} < \${10}; ${i}++) {\n  \${}\n}`);
    if (clock) out.push(block(`if (millis() - ${clock} >= \${1000})`, `${clock} = millis();\n  \${}`));
    if (button) out.push(block(`if (digitalRead(${button[0]}) == ${new RegExp(`pinMode\\s*\\(\\s*${button[0]}\\s*,\\s*INPUT\\s*\\)`).test(text) ? 'HIGH' : 'LOW'})`));
    out.push(block('if (${condition})'), block('while (${Serial.available()})'), 'switch (${valeur}) {\n  case ${1}:\n    ${}\n    break;\n  default:\n    break;\n}', 'Serial.println("${}");', 'static unsigned long avant = 0;', 'return;');
    out.push('do {\n  ${}\n} while (${condition});');
  } else {
    const has = new Set(functionsOf(text).map((f) => f.name));
    if (!has.has('setup')) out.push(block('void setup()'));
    if (!has.has('loop')) out.push(block('void loop()'));
    for (const [k] of Object.entries(HEADERS)) { const h = headerOf(k); if (h && !hasInclude(text, h) && new RegExp(`\\b${k}\\b`).test(text.replace(/^\s*#.*$/gm, ''))) out.push(`#include <${h}>`); }
    const taken = new Set([...names.values()]);
    for (const p of w.pins) for (const t of p.parts) if (NAMES[t] && !taken.has(p.n)) { let n = NAMES[t], k = 2; while (names.has(n) || out.some((l) => l.includes(` ${n} `))) n = NAMES[t] + k++; out.push(`const int ${n} = ${p.n};`); }
    out.push('unsigned long avant = 0;');
  }
  return out;
}
/** What usually comes after a line. */
const NEXT: [RegExp, string][] = [
  [/^digitalWrite\((\w+), HIGH\);$/, 'delay(${500});'], [/^(\w+)\.init\(\);$/, '$1.backlight();'], [/^(\w+)\.backlight\(\);$/, '$1.setCursor(${0}, ${0});'], [/^(\w+)\.setCursor\(.*\);$/, '$1.print("${}");'],
  [/^(\w+)\.clearDisplay\(\);$/, '$1.setCursor(${0}, ${0});'], [/^(\w+)\.requestTemperatures\(\);$/, 'float temperature = $1.getTempCByIndex(0);'], [/^WiFi\.begin\(.*\);$/, 'while (WiFi.status() != WL_CONNECTED) delay(300);'], [/^tone\((\w+), \w+\);$/, 'delay(${200});'],
];

export function ghostOf(text: string, pos: number, more = ''): Ghost | null {
  const from = text.lastIndexOf('\n', pos - 1) + 1, end = text.indexOf('\n', pos) < 0 ? text.length : text.indexOf('\n', pos), before = text.slice(from, pos), rest = text.slice(pos, end);
  if (!/^[)\]}">;]*\s*$/.test(rest)) return null;
  const bare = bareOf(before), lead = before.trimStart(), level = before.length - lead.length;
  if (/\/\//.test(bareOf(before + '//').replace(/\/\/$/, '')) && /\/\//.test(before.replace(/"(?:\\.|[^"\\])*"/g, ''))) return null;
  if ((bare.replace(/""/g, '').match(/"/g)?.length ?? 0) % 2 || text.lastIndexOf('/*', pos) > text.lastIndexOf('*/', pos)) return null;
  const inside = functionAt(text, from), after = text.slice(end + 1).split('\n').find((l) => l.trim())?.trim() ?? '';
  const eat = /^[)\]">]+;?/.exec(rest)?.[0].length ?? 0;
  const give = (s: string, e = 0): Ghost | null => { const first = (lead + plain(s)).split('\n')[0]; return !s || (first === after && lead.length < first.length && !/[{}]$/.test(first)) ? null : { pos, eat: e, text: s }; };
  if (lead) {
    const el = /^\}?\s*(els?|else ?)$/.exec(lead);
    if (el && inside && (lead[0] === '}' || /\}\s*$/.test(text.slice(0, from)))) return give(cut('else {\n  ${}\n}', el[1].length), eat);
    const all = lines(text, lead, level, inside);
    // a line of the kind « pinMode(LED » is found in what is already written
    const typed = lead.replace(/\s+$/, ' ');
    for (const l of all) { const p = plain(l); if ((typed.length > 1 || typed === '#') && p.startsWith(typed) && p !== typed) return give(cut(l, typed.length), eat); }
    const call = callAt(text, pos), arg = call ? text.slice(call.start, pos).trim() : '';
    const same = [...text.slice(0, from).split('\n').reverse(), ...text.slice(end).split('\n'), ...more.split('\n')].map((l) => l.trim());
    if (call) {
      const v = values(text, call), more_ = /^(pinMode|digitalWrite|analogWrite|tone|shiftOut|attachInterrupt)$/.test(call.name), pins = pinWanted(text, call) ? pinChoices(text, call) : [];
      const known = pins.some((p) => p.label === arg);
      const next = (a: number) => values(text, { ...call, arg: a, start: pos + 1 });
      if (call.name === 'digitalWrite') {
        const pin = text.slice(call.open + 1, pos).split(',')[0].trim(), last = new RegExp(`digitalWrite\\s*\\(\\s*${pin || '\\w+'}\\s*,\\s*(HIGH|LOW)`).exec(same.slice(0, text.slice(0, from).split('\n').length).slice(0, 12).join('\n'))?.[1], to = last === 'HIGH' ? 'LOW' : 'HIGH';
        if (call.arg === 0 && known) return give(`, \${${to}});`, eat);
        if (call.arg === 1 && to.startsWith(arg)) return give(`${/,$/.test(before) ? ' ' : ''}${to.slice(arg.length)});`, eat);
      }
      if (call.name === 'delay' && !arg) { const d = same.map((l) => /delay\((\w+)\);/.exec(l)?.[1]).find(Boolean) ?? '1000'; return give(`\${${d}});`, eat); }
      if (!arg && pins.length && pins[0].rank >= 20) return give(`\${${pins[0].label}}${more_ ? '' : ')'}` + (more_ ? '' : statement(lead) ? ';' : ''), more_ ? 0 : eat);
      if (known && more_ && call.arg === 0) { const n = call.name === 'pinMode' ? values(text, { ...call, arg: 1, start: pos + 1 }) : next(1); if (n.length) return give(`, \${${n[0][0]}});`, eat); }
      if (known && !more_) return give(statement(lead) ? ');' : ')', eat);
      const hit = v.find(([x]) => x.startsWith(arg) && x !== arg && (arg || call.arg > 0 || call.name === 'begin'));
      if (hit && !(call.name === 'begin' && /^(SSD|0x)/.test(hit[0]) && !arg && call.arg === 0)) return give(`${/,$/.test(before) ? ' ' : ''}${arg ? hit[0].slice(arg.length) : `\${${hit[0]}}`}${last(call.name, call.arg) ? (statement(lead) ? ');' : ')') : ''}`, last(call.name, call.arg) ? eat : 0);
    }
    if (lead.length >= 4) {
      const old = same.find((l) => l.startsWith(lead) && l.length > lead.length + 1 && !l.includes('${') && even(bareOf(l)) && !/^\/\//.test(l.slice(lead.length).trim()));
      if (old) return give(old.endsWith('{') ? cut(old, lead.length) + '\n  ${}\n}' : old.slice(lead.length), eat);
    }
    if (/^(?:(?:static|unsigned|const)\s+)*(?:void|int|float|bool|byte|char|long|String|u?int\d+_t|double)\s+\w+\s*\([^;=]*\)$/.test(lead) && !inside && even(lead)) return give(' {\n  ${}\n}', 0);
    if (/^(?:\}?\s*else\s+)?(?:if|for|while|switch)\s*\(.*\)$/.test(bare.trim()) && even(bare) && !after.startsWith('{')) return give(' {\n  ${}\n}', 0);
    if (inside && !rest && /[\w"]\)$/.test(bare) || inside && !rest && /\(\)$|""\)$/.test(bare)) if (even(bare) && !/^(if|for|while|switch|else|\})/.test(lead)) return give(';', 0);
    return null;
  }
  // an empty line: what came after the same line elsewhere
  const above = text.slice(0, from).split('\n').map((l) => l.trim()), k = above.findLastIndex((l) => l), prev = above[k] ?? '', prev2 = above.slice(0, Math.max(0, k)).findLast((l) => l) ?? '';
  if (!prev || k < above.length - 2 && inside) return null;
  if (inside) {
    let m = /^delay\((.+)\);$/.exec(prev), d = /^digitalWrite\((\w+), (HIGH|LOW)\);$/.exec(prev2);
    if (m && d && !new RegExp(`^digitalWrite\\(${d[1]}, `).test(after)) { const lows = above.slice(-8).filter((l) => l === `digitalWrite(${d![1]}, ${d![2] === 'HIGH' ? 'LOW' : 'HIGH'});`).length; if (!lows) return give(`digitalWrite(${d[1]}, ${d[2] === 'HIGH' ? 'LOW' : 'HIGH'});`); }
    d = /^digitalWrite\((\w+), LOW\);$/.exec(prev), m = /^delay\((.+)\);$/.exec(prev2);
    if (d && m) return give(`delay(\${${m[1]}});`);
    const all = text.split('\n').map((l) => l.trim());
    for (let i = k - 1; i >= 0; i--) if (all[i] === prev && prev.length > 6 && all[i + 1] && !/^[}/]|\$\{/.test(all[i + 1]) && all[i + 1] !== prev && all[i + 1] !== after) return give(all[i + 1].endsWith('{') ? all[i + 1] + '\n  ${}\n}' : all[i + 1]);
    for (const [r, s] of NEXT) if (r.test(prev) && !(/delay/.test(s) && /^delay/.test(after))) return give(prev.replace(r, (...a) => s.replace(/\$1/g, a[1])));
    if (inside === 'setup' && /^(void setup|pinMode|Serial\.begin|Wire\.begin)/.test(prev)) { const l = lines(text, '', level, inside).find((x) => /^pinMode/.test(x)); if (l) return give(l); }
    return null;
  }
  const l = lines(text, '', 0, '');
  const want = l.find((x) => /^#include/.test(x) && /^#include/.test(prev)) ?? (/^(const int|#define|int) \w+/.test(prev) ? l.find((x) => /^const int/.test(x)) : undefined) ?? (/^\}/.test(prev) ? l.find((x) => /^void/.test(x)) : undefined);
  return want ? give(want) : null;
}
/** The function that holds this place, or ''. */
function functionAt(text: string, pos: number): string {
  let depth = 0;
  const t = text.slice(0, pos).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/.*|\/\*[\s\S]*?\*\//g, (x) => ' '.repeat(x.length));
  for (let i = t.length - 1; i >= 0; i--) {
    if (t[i] === '}') depth++;
    else if (t[i] === '{' && --depth < 0) { const m = /([\w:~]+)\s*\([^(){};]*\)\s*(?:const\s*)?$/.exec(t.slice(0, i)); if (m && !/^(if|for|while|switch|catch)$/.test(m[1])) return m[1]; depth = 0; if (!t.slice(0, i).includes('{') && !m) return ''; }
  }
  return '';
}
const statement = (lead: string) => /^[\w.]+\s*\(/.test(lead) && !/^(if|while|for|switch|return)\b/.test(lead);
const last = (name: string, arg: number) => arg >= ({ pinMode: 1, digitalWrite: 1, analogWrite: 1, tone: 1, attachInterrupt: 2, shiftOut: 3, shiftIn: 2, pulseIn: 1, LiquidCrystal_I2C: 2, begin: 0, delay: 0 }[name] ?? 0);
/** A template without its first letters; the marks do not count. */
function cut(t: string, n: number): string {
  let i = 0;
  for (let k = 0; i < t.length && k < n; ) {
    if (t.startsWith('${', i)) { const e = t.indexOf('}', i), inner = t.slice(i + 2, e); if (inner.length <= n - k) (k += inner.length), (i = e + 1); else return inner.slice(n - k) + t.slice(e + 1); } else i++, k++;
  }
  return t.slice(i);
}

/* ---------- in the editor ---------- */
export const ghostOn = Facet.define<() => { on: boolean; more: string }, () => { on: boolean; more: string }>({ combine: (l) => l[0] ?? (() => ({ on: false, more: '' })) });
const hide = StateEffect.define<null>();
class Rest extends WidgetType {
  constructor(private text: string, private down: boolean) { super(); }
  eq(o: Rest) { return o.text === this.text && o.down === this.down; }
  toDOM() { const e = document.createElement(this.down ? 'div' : 'span'); e.className = 'cm-ghost' + (this.down ? ' cm-ghost-more' : ''); e.textContent = this.text; if (!this.down) { const k = document.createElement('kbd'); k.textContent = 'Tab'; e.append(k); } return e; }
  ignoreEvent() { return false; }
}
export const ghost = StateField.define<Ghost | null>({
  create: () => null,
  update(g, tr) {
    if (tr.effects.some((e) => e.is(hide))) return null;
    if (tr.docChanged) {
      const o = tr.state.facet(ghostOn)(), s = tr.state.selection;
      if (!o.on || s.ranges.length > 1 || !s.main.empty || !(tr.isUserEvent('input') || tr.isUserEvent('delete.backward')) || tr.isUserEvent('input.paste') || hasNextSnippetField(tr.state) || tr.state.doc.length > 200e3) return null;
      return ghostOf(tr.state.doc.toString(), s.main.head, o.more);
    }
    return g && tr.selection && (tr.state.selection.main.head !== g.pos || !tr.state.selection.main.empty) ? null : g;
  },
  provide: (f) => EditorView.decorations.from(f, (g) => (v: EditorView) => draw(v.state, g)),
});
function draw(s: EditorState, g: Ghost | null): DecorationSet {
  if (!g || g.pos > s.doc.length) return Decoration.none;
  const l = s.doc.lineAt(g.pos), pad = /^\s*/.exec(l.text)![0], [one] = plain(g.text).split('\n'), many = g.text.includes('\n'), w = Decoration.widget({ widget: new Rest(one + (many && completionStatus(s) ? ' …' : ''), false), side: 1 });
  const d = g.eat ? [Decoration.replace({ widget: new Rest(one, false), inclusive: false }).range(g.pos, g.pos + g.eat)] : [w.range(g.pos)];
  void pad;
  return Decoration.set(d);
}
/** The other lines go under the line: they come from the state, as the editor asks for blocks. */
const under = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(_d, tr) {
    const g = tr.state.field(ghost, false), open = completionStatus(tr.state) === 'active';
    if (!g || open || !g.text.includes('\n')) return Decoration.none;
    const l = tr.state.doc.lineAt(g.pos), pad = /^\s*/.exec(l.text)![0];
    return Decoration.set([Decoration.widget({ widget: new Rest(plain(g.text).split('\n').slice(1).map((x) => pad + x).join('\n'), true), side: 1, block: true }).range(l.to)]);
  },
  provide: (f) => EditorView.decorations.from(f),
});
export function acceptGhost(v: EditorView): boolean {
  const g = v.state.field(ghost, false);
  if (!g) return false;
  if (g.text.includes('${')) snippet(/\$\{\}/.test(g.text) ? g.text : g.text + '${}')(v, null, g.pos, g.pos + g.eat);
  else v.dispatch({ changes: { from: g.pos, to: g.pos + g.eat, insert: g.text.replace(/\n/g, '\n' + /^\s*/.exec(v.state.doc.lineAt(g.pos).text)![0]) }, selection: { anchor: g.pos + g.text.length }, userEvent: 'input.complete', scrollIntoView: true });
  return true;
}
/** One word of it (Ctrl+→). */
export function acceptWord(v: EditorView): boolean {
  const g = v.state.field(ghost, false), w = g && /^\s*(?:\w+|[^\w\s]+)/.exec(plain(g.text).split('\n')[0])?.[0];
  if (!g || !w) return false;
  v.dispatch({ changes: { from: g.pos, insert: w }, selection: { anchor: g.pos + w.length }, userEvent: 'input.type' });
  return true;
}
export const hideGhost = (v: EditorView) => !!v.state.field(ghost, false) && (v.dispatch({ effects: hide.of(null) }), false);
// the grey text leaves before each letter: with it, the browser would write over the line break that follows
const away = Prec.highest(EditorView.domEventHandlers({ keydown: (e, v) => e.key.length === 1 && (!e.ctrlKey || e.altKey) && !e.metaKey && hideGhost(v) }));
export const ghostly = (o: () => { on: boolean; more: string }): Extension => [ghostOn.of(o), ghost, under, away];
