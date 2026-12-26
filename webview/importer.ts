/* Arduino code → blocks. What has no block stays in C++, as small as possible: one value, one line, or one function.
 * The variables keep their C++ type (their id says it: « imp_long:compteur »), so the program goes on doing the same thing. */

import { LIST_SIZE, LIST_TYPE, TEXT_TYPE } from './blocktypes';

type Tok = { t: 'num' | 'id' | 'str' | 'op' | 'chr' | 'pp'; v: string; at: number; end: number; note?: string; trail?: string };
type Blk = { type: string; id?: string; fields?: any; inputs?: any; extraState?: any; next?: any; data?: string; icons?: any; x?: number; y?: number };
/** A part that the program names (« Servo bras; »): the blocks refer to it with « @0 », « @1 »… until it is in the circuit. */
export interface ImportPart { type: 'servo' | 'lcd'; name: string; pin?: string; rows?: number }
export interface Left { id: string; code: string; why: string; line: number }
export interface Imported { workspace: any; untranslated: number; left: Left[]; parts: ImportPart[] }
export interface ImportOptions {
  /** Does the pin exist in the list of this block? */
  pin?: (kind: 'digital' | 'pwm' | 'analog', pin: string) => boolean;
  /** Names that the blocks already use. */
  reserved?: (name: string) => boolean;
  /** Turn « Servo » and « LiquidCrystal_I2C » into parts of the circuit. */
  parts?: boolean;
}

const OPS = ['<<=', '>>=', '...', '->*', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '::', '->', '<<', '>>'];
function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, note: string[] = [], fresh = true; // fresh: nothing on this line yet
  const push = (t: Tok['t'], end: number, v = src.slice(i, end)) => {
    out.push({ t, v, at: i, end, ...(note.length ? { note: note.join('\n') } : {}) });
    note = [];
    fresh = false;
    i = end;
  };
  const comment = (text: string) => {
    text = text.split('\n').map((l) => l.replace(/^\s*\*+(?!\/)\s?/, '').trim()).join('\n').replace(/^[\s*/=-]+|[\s*/=-]+$/g, '').trim();
    if (!text) return;
    const last = out[out.length - 1];
    if (!fresh && last) last.trail = last.trail ? last.trail + ' ' + text : text;
    else note.push(text);
  };
  while (i < src.length) {
    const c = src[i], rest = src.slice(i, i + 3);
    if (c === '\n') (i++, (fresh = true));
    else if (/\s/.test(c)) i++;
    else if (rest.startsWith('//')) {
      const e = src.indexOf('\n', i), end = e < 0 ? src.length : e;
      comment(src.slice(i + 2, end));
      i = end;
    } else if (rest.startsWith('/*')) {
      const e = src.indexOf('*/', i + 2), end = e < 0 ? src.length : e + 2;
      comment(src.slice(i + 2, e < 0 ? end : end - 2));
      i = end;
    } else if (c === '#' && fresh) {
      let e = i;
      do e = src.indexOf('\n', e + 1); while (e > 0 && src[e - 1] === '\\');
      push('pp', e < 0 ? src.length : e);
    } else if (/[A-Za-z_]/.test(c)) push('id', i + /^\w+/.exec(src.slice(i, i + 200))![0].length);
    else if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] ?? ''))) {
      const m = /^(0[xX][\da-fA-F']+|0[bB][01']+|(\d[\d']*)?\.?\d*([eE][-+]?\d+)?)[fFuUlL]*/.exec(src.slice(i, i + 80))!;
      push('num', i + Math.max(1, m[0].length));
    } else if (c === '"' || c === "'") {
      let e = i + 1;
      while (e < src.length && src[e] !== c && src[e] !== '\n') e += src[e] === '\\' ? 2 : 1;
      push(c === '"' ? 'str' : 'chr', Math.min(e + 1, src.length));
    } else push('op', i + (OPS.find((o) => src.startsWith(o, i)) ?? c).length);
  }
  return out;
}

const TYPES = new Set('int long float double byte bool boolean unsigned signed const static volatile char short word size_t constexpr uint8_t uint16_t uint32_t int8_t int16_t int32_t String'.split(' '));
/** The simple type that the declaration gives, or '' when the blocks have no such variable. */
function typeOf(words: string[]): string {
  const w = words.filter((x) => !['const', 'static', 'volatile', 'constexpr'].includes(x)), s = w.join(' ');
  if (s === 'boolean') return 'bool';
  if (s === 'double') return 'float';
  if (s === 'short') return 'int';
  if (/^(unsigned )?(long|int|char)$|^(float|bool|byte|word|String|size_t|u?int(8|16|32)_t)$/.test(s)) return s;
  return s === 'unsigned' ? 'unsigned int' : s === 'unsigned long int' ? 'unsigned long' : s === 'long int' ? 'long' : '';
}
const WHOLE = (t?: string) => !!t && t !== 'float' && t !== 'String';
const num = (n: number): Blk => ({ type: 'math_number', fields: { NUM: n } });
const val = (b: Blk) => ({ block: b });
const unquote = (s: string) => {
  const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0' };
  return s.slice(1, -1).replace(/\\(.)/g, (_m, c) => map[c] ?? c);
};
/** Texts that a block can hold: a tab or an accent code has to stay as it was written. */
const plainText = (s: string) => !/\\[^"'\\]/.test(s);
const MATH2: Record<string, string> = { '+': 'ADD', '-': 'MINUS', '*': 'MULTIPLY', '/': 'DIVIDE' };
const arith = (op: string, a: Blk, b: Blk): Blk => {
  if (op === '-' && a.type === 'math_number' && b.type === 'math_number') return num(a.fields.NUM - b.fields.NUM);
  return { type: 'math_arithmetic', fields: { OP: MATH2[op] ?? op }, inputs: { A: val(a), B: val(b) } };
};
class Stop extends Error {}
const no = (why: string): never => { throw new Stop(why); };

interface Fn { name: string; type: string; params: { name: string; type: string }[]; at: number; open: number; close: number; blocks: boolean; why: string; calls: Set<string> }
interface Var { id: string; name: string; type: string; group?: string }

class Parser {
  i = 0;
  vars: Var[] = [];
  left: Left[] = [];
  parts: ImportPart[] = [];
  fns = new Map<string, Fn>();
  globals = new Map<string, Var>();
  scope = new Map<string, Var>();
  hidden = new Set<string>(); // names declared in C++ inside the function
  here: Fn | null = null;
  objects = new Map<string, number>(); // name in the program → rank of the part
  broken = new Set<string>(); // parts used in a way that no block knows
  baud = 0;
  rawSerial = false;
  constructor(private toks: Tok[], private src: string, private o: ImportOptions, private skip: Set<string>) {}

  peek(k = 0): Tok | undefined { return this.toks[this.i + k]; }
  is(v: string, k = 0) {
    const t = this.peek(k);
    return !!t && (t.t === 'op' || t.t === 'id') && t.v === v;
  }
  eat(v?: string): Tok {
    const t = this.toks[this.i];
    if (!t) return no('la fin du code arrive trop tôt');
    if (v !== undefined && t.v !== v) return no(`« ${v} » attendu, trouvé « ${t.v} »`);
    this.i++;
    return t;
  }
  /** The place just after the bracket that closes the one at i. */
  closing(i: number): number {
    let depth = 0;
    for (; i < this.toks.length; i++) {
      const t = this.toks[i];
      if (t.t !== 'op') continue;
      if ('({['.includes(t.v)) depth++;
      else if (')}]'.includes(t.v) && --depth <= 0) return i + 1;
    }
    return this.toks.length;
  }

  /* ---- names ---- */
  pinOk(kind: 'digital' | 'pwm' | 'analog', pin: string) {
    if (this.o.pin) return this.o.pin(kind, pin);
    return kind === 'pwm' ? ['3', '5', '6', '9', '10', '11'].includes(pin) : kind === 'analog' ? /^A[0-5]$/.test(pin) : /^([2-9]|1[0-3]|A[0-5])$/.test(pin);
  }
  /** One function runs while the other is not finished: they cannot share their « i ». */
  reaches(a: string, b: string, seen = new Set<string>()): boolean {
    if (seen.has(a)) return false;
    seen.add(a);
    return [...(this.fns.get(a)?.calls ?? [])].some((c) => c === b || this.reaches(c, b, seen));
  }
  owners = new Map<string, Set<string>>(); // name of a variable of the blocks → functions that have it as their own
  declare(name: string, type: string, param = false): Var {
    const me = this.here?.name ?? '';
    const free = (n: string) => {
      const same = this.vars.find((v) => v.name.toLowerCase() === n.toLowerCase());
      if (!same) return !this.o.reserved?.(n) && !this.fns.has(n);
      if (same.name !== n || same.type !== type || !me) return false;
      const own = this.owners.get(n);
      return !!own && !param && ![...own].some((f) => f !== me && (this.reaches(f, me) || this.reaches(me, f)));
    };
    let n = name;
    if (!free(n)) for (let k = 2; !free(n); k++) n = (me && !['setup', 'loop'].includes(me) && k === 2 ? `${name}_${me}` : name + k);
    let v = this.vars.find((x) => x.name === n);
    const group = type === 'list' ? LIST_TYPE : type === 'String' && !param ? TEXT_TYPE : undefined;
    if (!v) this.vars.push((v = { id: `imp_${type.replace(/ /g, '-')}:${n}`, name: n, type, ...(group ? { group } : {}) }));
    if (me) this.owners.set(n, (this.owners.get(n) ?? new Set()).add(me));
    (me ? this.scope : this.globals).set(name, v);
    this.hidden.delete(name);
    return v;
  }
  find(name: string): Var | undefined {
    return this.hidden.has(name) ? undefined : this.scope.get(name) ?? this.globals.get(name);
  }
  ref = (v: Var) => ({ id: v.id });
  get = (v: Var): Blk => (v.group === TEXT_TYPE ? { type: 'texte_get', fields: { VAR: { id: v.id, name: v.name, type: TEXT_TYPE } } } : { type: 'variables_get', fields: { VAR: this.ref(v) } });
  put = (v: Var, e: Blk): Blk => ({ type: v.group === TEXT_TYPE ? 'texte_set' : 'variables_set', fields: { VAR: v.group ? { id: v.id, name: v.name, type: v.group } : this.ref(v) }, inputs: { VALUE: val(e) } });

  /* ---- what stays in C++ ---- */
  /** Text of the source, from token a to token b, with the names that the blocks gave. */
  textOf(a: number, b: number) {
    let out = '', at = this.toks[a]?.at ?? 0;
    for (let k = a; k < b; k++) {
      const t = this.toks[k], before = this.toks[k - 1];
      let v = t.v;
      if (t.t === 'id' && !(before && (before.v === '.' || before.v === '->' || before.v === '::'))) v = this.find(t.v)?.name ?? t.v;
      out += this.src.slice(at, t.at) + v;
      at = t.end;
      if (t.t === 'id' && this.objects.has(t.v)) this.broken.add(t.v);
      if (t.t === 'id' && /^Serial\d?$/.test(t.v)) this.rawSerial = true;
    }
    return out.trim();
  }
  stay(code: string, why: string, a: number): string {
    const id = 'cpp_' + (this.left.length + 1);
    this.left.push({ id, code, why, line: this.src.slice(0, this.toks[a]?.at ?? 0).split('\n').length });
    return id;
  }
  raw(a: number, b: number, why: string): Blk {
    const code = this.textOf(a, b);
    for (let k = a; k < b; k++) if (this.declares(k)) this.hidden.add(this.toks[k].v);
    return { type: 'arduino_raw', id: this.stay(code, why, a), fields: { CODE: code } };
  }
  /** « int tab[3] », « File f = … »: a name that only the C++ knows from here on. */
  declares(k: number) {
    const t = this.toks[k], p = this.toks[k - 1], n = this.toks[k + 1];
    return t.t === 'id' && !!p && ((p.t === 'id' && !['return', 'else', 'case', 'new', 'delete'].includes(p.v)) || ['*', '&', '>'].includes(p.v) && this.toks[k - 2]?.t === 'id' && TYPES.has(this.toks[k - 2].v))
      && !!n && ['=', ';', '[', '('].includes(n.v) && !TYPES.has(t.v);
  }
  rawValue(a: number, b: number, why: string): Blk {
    const code = this.textOf(a, b).replace(/\s*\n\s*/g, ' ');
    // a name of the board or of a library (« LED_BUILTIN », « HEX »): nothing to say about it
    const id = b - a === 1 ? undefined : this.stay(code, why, a);
    return { type: 'arduino_raw_value', ...(id ? { id } : {}), fields: { CODE: code } };
  }
  rawDef(a: number, b: number, title: string, why: string): Blk {
    const code = this.textOf(a, b);
    return { type: 'arduino_raw_def', id: this.stay(code, why, a), fields: { TITLE: title.slice(0, 40) }, data: code };
  }

  /* ---- top level ---- */
  survey() {
    for (let i = 0; i < this.toks.length; i++) {
      const t = this.toks[i];
      if (t.v === '{' && t.t === 'op') { i = this.closing(i) - 1; continue; }
      if (t.t !== 'id' || this.toks[i + 1]?.v !== '(') continue;
      const end = this.closing(i + 1);
      if (this.toks[end]?.v !== '{') continue;
      let a = i;
      while (a > 0 && (this.toks[a - 1].t === 'id' || ['*', '&', '::'].includes(this.toks[a - 1].v))) a--;
      const close = this.closing(end), words = this.toks.slice(a, i).map((x) => x.v);
      const type = words.join(' ') === 'void' ? 'void' : typeOf(words);
      const params: Fn['params'] = [];
      let why = type && !words.includes('*') ? '' : 'type de résultat sans bloc';
      if (this.toks[i + 2].v !== ')' && !(this.toks[i + 2].v === 'void' && end === i + 4))
        for (let k = i + 2, from = k; k < end; k++)
          if (this.toks[k].v === ',' || k === end - 1) {
            const w = this.toks.slice(from, k), ty = typeOf(w.slice(0, -1).map((x) => x.v));
            if (!ty || w.some((x) => x.t !== 'id')) why ||= 'paramètre sans bloc (tableau, référence ou objet)';
            params.push({ name: w[w.length - 1]?.v ?? '', type: ty });
            from = k + 1;
          }
      const inside = this.toks.slice(end, close);
      if (inside.some((x) => x.t === 'pp')) why ||= 'lignes # dans la fonction';
      const calls = new Set(inside.filter((x, k) => x.t === 'id' && inside[k + 1]?.v === '(').map((x) => x.v));
      if (calls.has(t.v)) why ||= 'fonction qui se rappelle elle-même';
      if (this.fns.has(t.v)) why ||= 'deux fonctions du même nom';
      if (params.some((p) => inside.some((x, k) => x.v === p.name && inside[k - 1]?.t === 'id' && TYPES.has(inside[k - 1].v)))) why ||= 'variable et paramètre du même nom';
      this.fns.set(t.v, { name: t.v, type, params, at: a, open: end, close, blocks: !why, why, calls });
      i = close - 1;
    }
    // the interrupts have to stay short: no block inside
    this.toks.forEach((t, k) => {
      if (t.v === 'attachInterrupt') for (const x of this.toks.slice(k, this.closing(k + 1))) { const f = this.fns.get(x.v); if (f) (f.blocks = false), (f.why = 'fonction d’interruption'); }
    });
  }

  program(): { setup: Blk | null; loop: Blk | null; extra: Blk[] } {
    this.survey();
    const extra: Blk[] = [], globals: Blk[] = [], bodies: Fn[] = [], heads: number[] = [];
    // first what is outside the functions: the functions may use it before it is written
    while (this.peek()) {
      const start = this.i, t = this.peek()!;
      const fn = [...this.fns.values()].find((f) => f.at === start);
      if (fn) { bodies.push(fn); this.i = fn.close; continue; }
      if (this.is(';')) { this.i++; continue; }
      if (t.t === 'pp') {
        if (/^#\s*(include|define|pragma)/.test(t.v)) { heads.push(start); this.i++; continue; }
        // « #if … #endif »: one piece
        let depth = 0;
        do {
          const p = this.eat();
          if (p.t === 'pp') depth += /^#\s*if/.test(p.v) ? 1 : /^#\s*endif/.test(p.v) ? -1 : 0;
        } while (depth > 0 && this.peek());
        extra.push(this.rawDef(start, this.i, t.v, 'choix du préprocesseur (#if)'));
        continue;
      }
      // the header of a function that is written further down
      if (t.t === 'id') {
        let k = this.i;
        while (this.toks[k]?.t === 'id') k++;
        if (this.toks[k]?.v === '(' && this.fns.has(this.toks[k - 1].v) && this.toks[this.closing(k)]?.v === ';') { this.i = this.closing(k) + 1; continue; }
      }
      if (this.part()) continue;
      const known = new Map(this.globals), count = this.vars.length;
      try {
        if (!this.isDecl()) no('déclaration sans bloc');
        const d = this.declaration();
        if (d) globals.push(...this.noted(d, start));
      } catch (e) {
        if (!(e instanceof Stop)) throw e;
        this.globals = known;
        this.vars.length = count;
        this.i = start;
        const end = this.endOf(start);
        this.i = end;
        const text = this.textOf(start, end);
        extra.push(this.rawDef(start, end, text.split('\n')[0], e.message));
      }
    }
    const rawFns = bodies.filter((f) => !f.blocks || (['setup', 'loop'].includes(f.name) ? f.type !== 'void' : false));
    let setup: Blk | null = null, loop: Blk | null = null;
    for (const f of bodies) {
      this.here = f;
      this.scope = new Map();
      this.hidden = new Set();
      if (f.name === 'setup' || f.name === 'loop') {
        this.i = f.open;
        const body = f.blocks ? this.block() : this.raw(f.open + 1, f.close - 1, f.why);
        if (f.name === 'setup') setup = body;
        else loop = body;
      } else if (rawFns.includes(f)) {
        f.params.forEach((p) => this.hidden.add(p.name));
        for (let k = f.open; k < f.close; k++) if (this.declares(k)) this.hidden.add(this.toks[k].v);
        extra.push(this.rawDef(f.at, f.close, f.name, f.why));
      } else extra.push(this.procedure(f));
    }
    this.here = null;
    const includes = heads.filter((k) => !this.unneeded(this.toks[k].v));
    if (includes.length) {
      const code = includes.map((k) => this.toks[k].v.trim()).join('\n');
      extra.unshift({ type: 'arduino_raw_def', id: this.stay(code, 'réglages du programme (#include, #define)', includes[0]), fields: { TITLE: code.split('\n').join(' ').slice(0, 40) }, data: code });
    }
    globals.push(...this.statics);
    if (globals.length) setup = chain([...globals, ...(setup ? [setup] : [])]);
    // the blocks open the serial link at 9600: another speed, or C++ that needs it, keeps its own line
    if (this.baud && (this.rawSerial || this.baud !== 9600)) setup = chain([{ type: 'arduino_raw', fields: { CODE: `Serial.begin(${this.baud});` } }, ...(setup ? [setup] : [])]);
    return { setup, loop, extra };
  }
  unneeded(line: string) {
    const types = new Set([...this.objects].map(([, k]) => this.parts[k].type));
    return /[<"]Arduino\.h[>"]/.test(line) || (types.has('servo') && /<(ESP32)?Servo\.h>/.test(line)) || (types.has('lcd') && /<(LiquidCrystal_I2C|Wire)\.h>/.test(line));
  }
  /** « Servo bras; » and « LiquidCrystal_I2C lcd(0x27, 16, 2); ». */
  part(): boolean {
    if (!this.o.parts) return false;
    const [a, b] = [this.peek(), this.peek(1)];
    if (!a || !b || b.t !== 'id' || this.skip.has(b.v)) return false;
    if (a.v === 'Servo' && this.is(';', 2)) {
      const at = this.toks.findIndex((t, k) => t.v === b.v && this.toks[k + 1]?.v === '.' && this.toks[k + 2]?.v === 'attach');
      const pin = at < 0 ? '' : this.toks[at + 5]?.v === ')' || this.toks[at + 5]?.v === ',' ? this.toks[at + 4].v : '';
      if (!this.pinOk('digital', pin)) return false;
      this.objects.set(b.v, this.parts.push({ type: 'servo', name: b.v, pin }) - 1);
      this.i += 3;
      return true;
    }
    if (a.v === 'LiquidCrystal_I2C' && this.is('(', 2) && !this.parts.some((p) => p.type === 'lcd')) {
      const end = this.closing(this.i + 2), size = this.toks.slice(this.i + 3, end - 1).filter((t) => t.t === 'num').map((t) => Number(t.v));
      if (!this.is(';', end - this.i) || !(size[1] === 16 && size[2] === 2) && !(size[1] === 20 && size[2] === 4)) return false;
      this.objects.set(b.v, this.parts.push({ type: 'lcd', name: b.v, rows: size[2] }) - 1);
      this.i = end + 1;
      return true;
    }
    return false;
  }
  procedure(f: Fn): Blk {
    const params = f.params.map((p) => this.declare(p.name, p.type, true));
    this.given.set(f.name, params.map((v) => v.name));
    this.i = f.open;
    const note = this.toks[f.at].note;
    const list = this.statements();
    const last = list[list.length - 1] as any;
    let back: Blk | undefined;
    if (f.type !== 'void' && last?._return) { back = last._return; list.pop(); }
    const body = chain(list);
    return {
      type: f.type === 'void' ? 'procedures_defnoreturn' : 'procedures_defreturn',
      fields: { NAME: f.name },
      ...(params.length ? { extraState: { params: params.map((v) => ({ name: v.name, id: v.id })) } } : {}),
      inputs: { ...(body ? { STACK: val(body) } : {}), ...(back ? { RETURN: val(back) } : {}) },
      ...(f.type === 'void' || f.type === 'float' ? {} : { data: 'c:' + f.type }),
      ...comment(note),
    };
  }

  isDecl() {
    const t = this.peek();
    return !!t && t.t === 'id' && TYPES.has(t.v) && !this.is('(', 1);
  }

  /* ---- statements ---- */
  noted(b: Blk | Blk[] | null, start: number): Blk[] {
    const list = (Array.isArray(b) ? b : b ? [b] : []).filter((x) => !(x as any)._skip);
    const t = this.toks[start], end = this.toks[this.i - 1], text = [t.note, end !== t || !t.note ? end?.trail : ''].filter(Boolean).join('\n');
    if (list[0] && text && !list[0].icons) Object.assign(list[0], comment(text));
    return list;
  }
  statements(): Blk[] {
    this.eat('{');
    const list: Blk[] = [];
    while (!this.is('}')) {
      if (!this.peek()) no('accolade non fermée');
      const said = this.printed() ?? this.shown();
      if (said) list.push(...said);
      else { const start = this.i; list.push(...this.noted(this.statement(), start)); }
    }
    this.eat('}');
    return list;
  }
  block(): Blk | null {
    return chain(this.statements());
  }
  body(): Blk | null {
    if (this.is('{')) return this.block();
    const start = this.i;
    return chain(this.printed(1) ?? this.noted(this.statement(), start));
  }
  /** Where the statement that starts at a ends. */
  endOf(a: number): number {
    const t = this.toks[a];
    if (!t) return a;
    if (t.v === '{') return this.closing(a);
    if (t.t === 'pp') return a + 1;
    if (['if', 'for', 'while', 'switch'].includes(t.v) && this.toks[a + 1]?.v === '(') {
      let e = this.endOf(this.closing(a + 1));
      while (t.v === 'if' && this.toks[e]?.v === 'else') e = this.endOf(e + 1);
      return e;
    }
    if (t.v === 'do') { let e = this.endOf(a + 1); while (this.toks[e] && this.toks[e].v !== ';') e++; return e + 1; }
    for (let k = a; k < this.toks.length; ) {
      const v = this.toks[k].t === 'op' ? this.toks[k].v : '';
      if (v === ';') return k + 1;
      if (v === '}') return Math.max(k, a + 1);
      k = '({['.includes(v) && v ? this.closing(k) : k + 1;
      if (v === '{' && !['=', ';', ',', ')', '.'].includes(this.toks[k]?.v ?? '') && !/^(struct|class|enum|union|typedef|const|static)$/.test(t.v)) { if (this.toks[k]?.v !== ';') return k; }
    }
    return this.toks.length;
  }

  statement(): Blk | Blk[] | null {
    const start = this.i, marks = { left: this.left.length, vars: this.vars.length, scope: new Map(this.scope), hidden: new Set(this.hidden) };
    try {
      return this.statementInner();
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      this.left.length = marks.left;
      this.scope = marks.scope;
      this.hidden = marks.hidden;
      this.i = this.endOf(start);
      return this.raw(start, this.i, e.message);
    }
  }

  /** Two « Serial.print » then a « println » write one line: one block. */
  printed(max = 99): Blk[] | null {
    const start = this.i, left = this.left.length, items: Blk[] = [];
    try {
      for (let n = 0; n < max && this.is('Serial') && this.is('.', 1); n++) {
        const how = this.peek(2)!.v;
        if (how !== 'print' && how !== 'println' || !this.is('(', 3)) break;
        this.i += 3;
        this.eat('(');
        if (!this.is(')')) {
          const at = this.i, x = this.expr();
          if (this.is(',')) {
            this.eat();
            const d = this.eat();
            if (d.t !== 'num' || !this.is(')') || !/^[0-6]$/.test(d.v)) no('écriture en hexadécimal ou en binaire');
            if (this.kind(x) !== 'float') no('écriture dans une autre base');
            items.push({ type: 'texte_decimales', fields: { N: d.v }, inputs: { NUM: val(x) } });
          } else if (this.toks[at].t === 'chr' || this.kind(x) === 'char') no('écriture d’une lettre');
          else if (!(x.type === 'text' && x.fields.TEXT === '')) items.push(x);
        }
        this.eat(')');
        this.eat(';');
        if (how === 'println') {
          const one = items.length === 1 ? items[0] : { type: 'text_join', extraState: { itemCount: items.length }, inputs: Object.fromEntries(items.map((x, k) => ['ADD' + k, val(x)])) };
          return this.noted({ type: 'arduino_serial_print', inputs: { TEXT: val(items.length ? one : { type: 'text', fields: { TEXT: '' } }) } }, start);
        }
      }
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
    }
    this.i = start;
    this.left.length = left;
    return null;
  }
  /** « lcd.setCursor(0, 1); lcd.print("a"); lcd.print(b); » → one block. */
  shown(): Blk[] | null {
    const k = this.objects.get(this.peek()?.v ?? ''), start = this.i, left = this.left.length;
    if (k === undefined || this.parts[k].type !== 'lcd' || !this.is('.', 1)) return null;
    const lcd = this.peek()!.v, out: Blk[] = [], how = this.peek(2)!.v;
    let col = num(1), row = num(1);
    const plus = (b: Blk) => (b.type === 'math_number' ? num(b.fields.NUM + 1) : arith('+', b, num(1)));
    if (how === 'clear' || how === 'home') { this.i += 3; this.args(); this.eat(';'); if (how === 'clear') out.push({ type: 'comp_screen_clear', fields: { PART: '@' + k } }); }
    else if (how !== 'setCursor') return null;
    if (this.is(lcd) && this.is('.', 1) && this.peek(2)!.v === 'setCursor') { this.i += 3; const a = this.args(); this.eat(';'); if (a.length !== 2) return ((this.i = start), null); [col, row] = [plus(a[0]), plus(a[1])]; }
    const items: Blk[] = [];
    while (this.is(lcd) && this.is('.', 1) && this.peek(2)!.v === 'print') {
      this.i += 3;
      const chr = this.peek(1)?.t === 'chr', a = this.args();
      if (a.length !== 1 || chr || this.kind(a[0]) === 'char') { this.i = start; this.left.length = left; return null; }
      this.eat(';');
      items.push(a[0]);
    }
    if (!items.length) { if (how === 'clear') return this.noted(out, start); this.i = start; return null; }
    const text = items.length === 1 ? items[0] : { type: 'text_join', extraState: { itemCount: items.length }, inputs: Object.fromEntries(items.map((x, n) => ['ADD' + n, val(x)])) };
    out.push({ type: 'comp_lcd_print', fields: { PART: '@' + k }, inputs: { TEXT: val(text), ROW: val(row), COL: val(col) } });
    return this.noted(out, start);
  }

  statementInner(): Blk | Blk[] | null {
    const t = this.peek()!;
    if (t.t === 'pp') no('ligne # dans le programme');
    if (this.is(';')) return this.eat(), null;
    if (this.is('{')) return this.block();
    if (this.is('if')) {
      const before = this.left.length;
      this.eat();
      let n = 0;
      const at = this.i, own = this.here && !['setup', 'loop'].includes(this.here.name);
      if (own) {
        this.eat('(');
        const c = this.expr();
        this.eat(')');
        const braces = this.is('{');
        if (braces) this.eat();
        if (this.is('return')) {
          this.eat();
          const x = this.is(';') ? null : this.expr();
          this.eat(';');
          if (braces) { if (this.is('}')) this.eat(); else no('return au milieu de la fonction'); }
          if (!this.is('else')) return { type: 'procedures_ifreturn', extraState: `<mutation value="${this.here!.type === 'void' ? 0 : 1}"></mutation>`, inputs: { CONDITION: val(c), ...(x ? { VALUE: val(x) } : {}) } };
        }
        this.i = at;
        this.left.length = before;
      }
      const cond = () => { this.eat('('); if (this.isDecl()) no('variable créée dans la condition'); const c = this.expr(); this.eat(')'); return c; };
      const inputs: any = { IF0: val(cond()) };
      const then = this.body();
      if (then) inputs.DO0 = val(then);
      let hasElse = false;
      while (this.is('else')) {
        this.eat();
        if (this.is('if')) {
          this.eat();
          n++;
          inputs['IF' + n] = val(cond());
          const b = this.body();
          if (b) inputs['DO' + n] = val(b);
        } else {
          const b = this.body();
          if (b) inputs.ELSE = val(b);
          hasElse = true;
          break;
        }
      }
      return { type: 'controls_if', inputs, extraState: n || hasElse ? { ...(n ? { elseIfCount: n } : {}), ...(hasElse ? { hasElse: true } : {}) } : undefined };
    }
    if (this.is('switch')) return this.choice();
    if (this.is('while')) {
      this.eat();
      this.eat('(');
      if (this.isDecl()) no('variable créée dans la condition');
      const cond = this.expr();
      this.eat(')');
      const b = this.body();
      return { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: val(cond), ...(b ? { DO: val(b) } : {}) } };
    }
    if (this.is('for')) return this.loop();
    if (this.is('do')) return no('boucle do … while');
    if (this.is('break') || this.is('continue')) {
      const k = this.eat().v;
      this.eat(';');
      return { type: 'controls_flow_statements', fields: { FLOW: k === 'break' ? 'BREAK' : 'CONTINUE' } };
    }
    if (this.is('return')) {
      this.eat();
      if (this.is(';')) return no('return au milieu du programme');
      const x = this.expr();
      this.eat(';');
      if (this.here?.type === 'void' || !this.is('}')) no('return au milieu de la fonction');
      if (this.i !== (this.here?.close ?? 0) - 1) no('return au milieu de la fonction');
      return { type: '', _return: x } as any;
    }
    if (this.isDecl()) return this.declaration();
    if (this.is('++') || this.is('--')) {
      const op = this.eat().v, v = this.find(this.eat().v) ?? no('valeur sans bloc');
      this.eat(';');
      return { type: 'math_change', fields: { VAR: this.ref(v) }, inputs: { DELTA: val(num(op === '++' ? 1 : -1)) } };
    }
    if (t.t === 'id' && this.peek(1)?.t === 'op' && /^([-+*/%]?=|\+\+|--)$/.test(this.peek(1)!.v)) {
      const v = this.find(t.v) ?? no('variable inconnue des blocs');
      const s = this.change(v);
      this.eat(';');
      return s;
    }
    if (t.t === 'id' && this.is('[', 1) && this.find(t.v)?.type === 'list') {
      const p = this.place(this.eat().v)!, op = this.eat().v, get = (): Blk => ({ type: 'liste_get', fields: { LIST: p.LIST }, inputs: { INDEX: p.INDEX } });
      let e: Blk;
      if (op === '=') e = this.expr();
      else if (op === '++' || op === '--') e = arith(op[0], get(), num(1));
      else if (/^[-+*/%]=$/.test(op)) e = this.binaryOf(op[0], get(), this.expr());
      else return no('calcul sans bloc');
      this.eat(';');
      return { type: 'liste_set', fields: { LIST: p.LIST }, inputs: { INDEX: p.INDEX, VALUE: val(e) } };
    }
    if (t.t === 'id') {
      const s = this.callStatement();
      this.eat(';');
      return s;
    }
    return no('instruction sans bloc');
  }
  /** « x = 3 », « x += 2 », « x++ »: the name comes next. */
  change(v: Var): Blk {
    this.eat();
    const op = this.eat().v, VAR = this.ref(v);
    if (v.type === 'list') no('liste entière');
    if (v.type === 'String' && op !== '=') {
      const e = op === '+=' && v.group ? this.expr() : no('texte allongé'), k = this.kind(e);
      if (!k || k === 'char' || k === 'bool') no('texte allongé');
      return { type: 'texte_append', fields: { VAR: { id: v.id, name: v.name, type: TEXT_TYPE } }, inputs: { VALUE: val(e) } };
    }
    if (op === '++' || op === '--') return { type: 'math_change', fields: { VAR }, inputs: { DELTA: val(num(op === '++' ? 1 : -1)) } };
    if (!/^[-+*/%]?=$/.test(op)) no('calcul sans bloc');
    const at = this.i, e = this.expr();
    if (this.is('=')) no('plusieurs « = » à la suite');
    if (op === '=') {
      if (v.type === 'String' && this.kind(e) !== 'String') no('texte fabriqué en C++');
      if (v.type !== 'String' && e.type === 'text') no('lettre rangée dans un nombre');
      return this.put(v, e);
    }
    if (op === '+=') return { type: 'math_change', fields: { VAR }, inputs: { DELTA: val(e) } };
    if (op === '-=') return { type: 'math_change', fields: { VAR }, inputs: { DELTA: val(e.type === 'math_number' ? num(-e.fields.NUM) : { type: 'math_single', fields: { OP: 'NEG' }, inputs: { NUM: val(e) } }) } };
    if (at < 0) no('');
    return { type: 'variables_set', fields: { VAR }, inputs: { VALUE: val(this.binaryOf(op[0], this.get(v), e)) } };
  }
  /** switch → « si / sinon si / sinon »: each case has to end with break. */
  choice(): Blk {
    this.eat();
    this.eat('(');
    const subj = this.expr();
    this.eat(')');
    if (subj.type !== 'variables_get' && subj.type !== 'texte_get') no('switch sur un calcul');
    this.eat('{');
    const cases: { v: Blk[] | null; body: Blk[]; closed: boolean }[] = [];
    while (!this.is('}')) {
      const c = cases[cases.length - 1];
      if (this.is('case') || this.is('default')) {
        const v = this.eat().v === 'case' ? this.ternaryless() : null;
        this.eat(':');
        if (c && !c.closed && !c.body.length && c.v && v) c.v.push(v); // « case 1: case 2: »
        else if (c && !c.closed) no('switch dont un cas continue dans le suivant');
        else cases.push({ v: v ? [v] : null, body: [], closed: false });
        continue;
      }
      if (!c || c.closed) no('switch');
      if (this.is('break')) { this.eat(); this.eat(';'); c.closed = true; continue; }
      const start = this.i;
      if (this.is('{') && this.toks[this.closing(this.i) - 1]) {
        // « case 1: { … break; } »
        const close = this.closing(this.i) - 1;
        this.eat();
        while (this.i < close) {
          if (this.is('break') && this.i + 2 === close) { this.i += 2; c.closed = true; break; }
          const at = this.i;
          c.body.push(...(this.printed() ?? this.shown() ?? this.noted(this.statement(), at)));
        }
        this.eat('}');
        continue;
      }
      c.body.push(...(this.printed() ?? this.shown() ?? this.noted(this.statement(), start)));
    }
    this.eat('}');
    const more = cases.some((c) => c.v && !c.closed && c !== cases[cases.length - 1]) || cases.findIndex((c) => !c.v) < cases.length - 1 && cases.some((c) => !c.v);
    if (more || !cases.some((c) => c.v)) no('switch dont un cas continue dans le suivant');
    // a « break » deeper than the end of a case would leave the wrong loop
    const inside = (b: any): boolean => !!b && typeof b === 'object' && (b.type === 'controls_flow_statements' && b.fields.FLOW === 'BREAK' || b.type === 'arduino_raw' && /\bbreak\b/.test(b.fields.CODE) || !/^controls_(for|whileUntil)$/.test(b.type ?? '') && Object.values(b).some(inside));
    if (cases.some((c) => c.body.some(inside))) no('switch avec un break au milieu');
    const inputs: Record<string, any> = {};
    let n = 0, hasElse = false;
    for (const c of cases) {
      if (!c.v) { hasElse = true; if (c.body.length) inputs.ELSE = val(chain(c.body)!); continue; }
      inputs['IF' + n] = val(c.v.map((v): Blk => ({ type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: val({ ...subj }), B: val(v) } })).reduce((a, b) => ({ type: 'logic_operation', fields: { OP: 'OR' }, inputs: { A: val(a), B: val(b) } })));
      if (c.body.length) inputs['DO' + n] = val(chain(c.body)!);
      n++;
    }
    return { type: 'controls_if', inputs, extraState: n > 1 || hasElse ? { ...(n > 1 ? { elseIfCount: n - 1 } : {}), ...(hasElse ? { hasElse: true } : {}) } : undefined };
  }
  loop(): Blk | Blk[] {
    this.eat();
    this.eat('(');
    const words: string[] = [];
    while (this.peek() && TYPES.has(this.peek()!.v)) words.push(this.eat().v);
    const name = this.eat();
    if (name.t !== 'id') no('boucle « for » sans compteur');
    const v = words.length ? (typeOf(words) && typeOf(words) !== 'String' ? this.declare(name.v, typeOf(words)) : no('compteur sans bloc')) : this.find(name.v) ?? no('compteur inconnu des blocs');
    this.eat('=');
    const from = this.expr();
    this.eat(';');
    const at = this.i, simple = this.eat().v === name.v ? this.eat().v : '';
    let to: Blk | null = null, up: Blk | null = null;
    if (simple === '<' || simple === '<=') to = this.binary(4);
    const straight = !!to && this.is(';');
    if (!straight) { this.i = at; if (this.is(';')) no('boucle « for » sans fin'); to = null; }
    const cond = straight ? null : this.expr();
    this.eat(';');
    const stepAt = this.i;
    let stepBlock: Blk | null = null;
    if (this.is('++') || this.is('--')) { const op = this.eat().v; if (this.eat().v !== name.v) no('pas de la boucle'); stepBlock = { type: 'math_change', fields: { VAR: this.ref(v) }, inputs: { DELTA: val(num(op === '++' ? 1 : -1)) } }; }
    else if (this.peek()!.v === name.v) stepBlock = this.change(v);
    else no('pas de la boucle');
    if (!this.is(')')) no('boucle « for » avec deux compteurs');
    this.eat(')');
    if (stepAt < 0) no('');
    if (stepBlock!.type === 'math_change') up = stepBlock!.inputs.DELTA.block;
    const body = this.body();
    const DO = body ? { DO: val(body) } : {};
    if (straight && up?.type === 'math_number' && up.fields.NUM > 0 && (simple === '<=' || (WHOLE(this.kind(to!)) && WHOLE(v.type)))) {
      const end = simple === '<=' ? to! : arith('-', to!, num(1));
      return { type: 'controls_for', fields: { VAR: this.ref(v) }, inputs: { FROM: val(from), TO: val(end), BY: val(up), ...DO } };
    }
    // counting down or by jumps: the same thing with « tant que »
    if (/"CONTINUE"|\bcontinue\b/.test(JSON.stringify(body ?? ''))) no('boucle « for » avec continue');
    const test = cond ?? { type: 'logic_compare', fields: { OP: simple === '<' ? 'LT' : 'LTE' }, inputs: { A: val({ type: 'variables_get', fields: { VAR: this.ref(v) } }), B: val(to!) } };
    return [
      { type: 'variables_set', fields: { VAR: this.ref(v) }, inputs: { VALUE: val(from) } },
      { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: val(test), DO: val(chain([...(body ? [body] : []), stepBlock!])!) } },
    ];
  }

  declaration(): Blk[] | null {
    const words: string[] = [];
    while (this.peek() && TYPES.has(this.peek()!.v)) words.push(this.eat().v);
    const type = typeOf(words) || no('type de variable sans bloc');
    const keep = words.includes('static') && !!this.here;
    const out: Blk[] = [];
    for (;;) {
      const name = this.eat();
      if (name.t !== 'id') no('variable spéciale (pointeur ou référence)');
      if (this.is('[')) {
        const list = this.list(name.v, type);
        if (list) (keep ? this.statics : out).push(list);
        if (this.is(',')) { this.eat(); continue; }
        this.eat(';');
        break;
      }
      if (this.is('(') || this.is('{')) no('variable créée avec des parenthèses');
      if (this.is('=')) {
        this.eat();
        const e = this.expr();
        if (type === 'String' && this.kind(e) !== 'String') no('texte fabriqué en C++');
        if (type !== 'String' && e.type === 'text') no('lettre rangée dans un nombre');
        const v = this.declare(name.v, type);
        // « static »: the value is given once, at the start
        (keep ? this.statics : out).push(this.put(v, e));
      } else {
        const v = this.declare(name.v, type);
        void v;
      }
      if (this.is(',')) { this.eat(); continue; }
      this.eat(';');
      break;
    }
    return out.length ? out : null;
  }

  /** « int notes[] = {262, 294}; » → a list of the blocks: numbers, 32 at most, always used one by one. */
  list(name: string, type: string): Blk | null {
    if (type === 'String' || type === 'char') no('tableau de lettres ou de textes');
    this.eat('[');
    const size = this.is(']') ? 0 : this.peek()!.t === 'num' ? Number(this.eat().v) : no('tableau dont la taille est calculée');
    this.eat(']');
    if (!(size <= LIST_SIZE)) no('tableau de plus de ' + LIST_SIZE + ' cases');
    const uses = this.toks.map((t, k) => (t.t === 'id' && t.v === name ? k : -1)).filter((k) => k >= 0);
    if (uses.some((k) => this.toks[k + 1]?.v !== '[' || ['&', '.'].includes(this.toks[k - 1]?.v))) no('tableau utilisé en entier');
    if (this.vars.filter((v) => v.type === 'list').length >= 5) no('tableau (il y a déjà 5 listes)');
    const values: string[] = [];
    if (this.is('=')) {
      this.eat();
      this.eat('{');
      while (!this.is('}')) {
        const minus = this.is('-') ? this.eat().v : '', n = this.eat();
        if (n.t !== 'num' || !/^[\d.]+$/.test(n.v)) no(this.is('{') || n.v === '{' ? 'tableau à plusieurs dimensions' : 'tableau de valeurs calculées');
        values.push(minus + n.v);
        if (!this.is('}')) this.eat(',');
      }
      this.eat('}');
    } else if (!size) no('tableau');
    if (this.is('[')) no('tableau à plusieurs dimensions');
    if (values.length > LIST_SIZE) no('tableau de plus de ' + LIST_SIZE + ' cases');
    const v = this.declare(name, 'list');
    return values.length ? { type: 'liste_remplir', fields: { LIST: { id: v.id, name: v.name, type: LIST_TYPE }, VALUES: values.join(',') } } : null;
  }
  /** The place in a list: the blocks count from 1. */
  place(name: string): { LIST: any; INDEX: any } | null {
    const v = this.find(name);
    if (v?.type !== 'list' || !this.is('[')) return null;
    this.eat('[');
    const at = this.expr();
    this.eat(']');
    if (this.is('[')) no('tableau à plusieurs dimensions');
    return { LIST: { id: v.id, name: v.name, type: LIST_TYPE }, INDEX: val(at.type === 'math_number' ? num(at.fields.NUM + 1) : arith('+', at, num(1))) };
  }

  args(): Blk[] {
    this.eat('(');
    const out: Blk[] = [];
    while (!this.is(')')) {
      out.push(this.expr());
      if (!this.is(')')) this.eat(',');
    }
    this.eat(')');
    return out;
  }
  /** Pin argument: a number, A0…A5 or an expression. */
  pinOf(b?: Blk): string | null {
    if (b?.type === 'math_number') return String(b.fields.NUM);
    return b?.type === 'arduino_pin_number' ? b.fields.PIN : null;
  }
  callOf(f: Fn, a: Blk[]): Blk {
    const params = this.paramNames(f);
    return { type: f.type === 'void' ? 'procedures_callnoreturn' : 'procedures_callreturn', extraState: { name: f.name, ...(params.length ? { params } : {}) }, inputs: Object.fromEntries(a.map((x, k) => ['ARG' + k, val(x)])) };
  }
  /** The parameters of a function that is not written yet have their name only at the end. */
  late: { f: Fn; put: string[] }[] = [];
  given = new Map<string, string[]>();
  statics: Blk[] = [];
  paramNames(f: Fn): string[] {
    const put = f.params.map((p) => p.name);
    this.late.push({ f, put });
    return put;
  }

  callStatement(): Blk {
    const start = this.i, name = this.eat().v;
    if (name === 'Serial' && this.is('.') && this.peek(1)?.v === 'begin') {
      this.i += 2;
      const a = this.args();
      if (a.length !== 1 || a[0].type !== 'math_number') no('réglage du moniteur série');
      this.baud = a[0].fields.NUM;
      return { type: '', _skip: true } as any;
    }
    const obj = this.objects.get(name);
    if (obj !== undefined && this.is('.')) {
      this.eat();
      const how = this.eat().v, a = this.args(), p = this.parts[obj];
      if (p.type === 'servo' && how === 'attach') return { type: '', _skip: true } as any;
      if (p.type === 'servo' && how === 'write' && a.length === 1) return { type: 'comp_servo', fields: { PART: '@' + obj }, inputs: { ANGLE: val(a[0]) } };
      if (p.type === 'lcd' && ['init', 'begin', 'backlight'].includes(how)) return { type: '', _skip: true } as any;
      if (p.type === 'lcd' && how === 'noBacklight') return { type: 'comp_lcd_backlight', fields: { PART: '@' + obj, ON: 'false' } };
    }
    if (!this.is('(')) { this.i = start; no('commande d’un objet ou d’une bibliothèque'); }
    const f = this.fns.get(name);
    const a = this.args();
    if (f) {
      if (!f.blocks || a.length !== f.params.length) no('fonction gardée en C++');
      if (f.type !== 'void') no('résultat de la fonction ignoré');
      return this.callOf(f, a);
    }
    const mode = (k: number, ...ok: string[]) => { const c = (a[k] as any)?._const as string | undefined; return c && ok.includes(c) ? c : no('valeur calculée pour une broche'); };
    const pin = this.pinOf(a[0]);
    switch (name) {
      case 'pinMode': return { type: 'arduino_pin_mode', fields: { MODE: mode(1, 'INPUT', 'OUTPUT', 'INPUT_PULLUP') }, inputs: { PIN: val(a[0]) } };
      case 'digitalWrite': {
        if (a.length === 2 && !(a[1] as any)._const && !['arduino_raw_value', 'math_number'].includes(a[1].type)) {
          const put = (STATE: string): Blk => (pin && this.pinOk('digital', pin) ? { type: 'arduino_led', fields: { STATE, PIN: pin } } : { type: 'arduino_digital_write', fields: { STATE }, inputs: { PIN: val(a[0]) } });
          return { type: 'controls_if', inputs: { IF0: val(a[1]), DO0: val(put('HIGH')), ELSE: val(put('LOW')) }, extraState: { hasElse: true } };
        }
        const STATE = mode(1, 'HIGH', 'LOW');
        return pin && this.pinOk('digital', pin) ? { type: 'arduino_led', fields: { STATE, PIN: pin } } : { type: 'arduino_digital_write', fields: { STATE }, inputs: { PIN: val(a[0]) } };
      }
      case 'analogWrite': return pin && this.pinOk('pwm', pin) ? { type: 'arduino_analog_write', fields: { PIN: pin }, inputs: { VALUE: val(a[1]) } } : no('analogWrite sur une broche calculée');
      case 'delay': return { type: 'arduino_delay', inputs: { MS: val(a[0]) } };
      // with a duration, Arduino's does not wait and our block does
      case 'tone': return pin && this.pinOk('digital', pin) && a.length === 2 ? { type: 'arduino_tone', fields: { PIN: pin }, inputs: { FREQ: val(a[1]) } } : no('note avec une durée, qui n’attend pas la fin');
      case 'noTone': return pin && this.pinOk('digital', pin) ? { type: 'arduino_no_tone', fields: { PIN: pin } } : no('noTone sur une broche calculée');
      case 'randomSeed': return { type: 'arduino_random_seed' };
    }
    return no(`« ${name} » n’a pas de bloc`);
  }

  /* ---- expressions ---- */
  /** What a value is: its C++ type, or undefined. */
  kind(b: Blk | undefined): string | undefined {
    if (!b) return undefined;
    const input = (k: string) => this.kind(b.inputs?.[k]?.block);
    switch (b.type) {
      case 'math_number': return Number.isInteger(b.fields.NUM) && !(b as any)._float ? 'int' : 'float';
      case 'variables_get': return this.vars.find((v) => v.id === b.fields.VAR.id)?.type;
      case 'text': case 'text_join': case 'texte_get': return 'String';
      case 'texte_length': return 'int';
      case 'liste_get': case 'texte_number': return 'float';
      case 'arduino_analog_read': case 'arduino_pin_number': case 'math_random_int': case 'math_map': case 'math_modulo': return 'int';
      case 'arduino_millis': return 'unsigned long';
      case 'arduino_digital_read': case 'logic_compare': case 'logic_operation': case 'logic_negate': case 'logic_boolean': return 'bool';
      case 'math_round': return 'int';
      case 'math_constrain': return input('VALUE');
      case 'math_single': return b.fields.OP === 'ROOT' ? 'float' : input('NUM');
      case 'math_arithmetic': return b.fields.OP === 'POWER' || b.fields.OP === 'DIVIDE' ? 'float' : input('A') === 'float' || input('B') === 'float' ? 'float' : input('A') && input('B') ? 'long' : undefined;
      case 'procedures_callreturn': return this.fns.get(b.extraState.name)?.type;
      case 'logic_ternary': return input('THEN');
      case 'arduino_raw_value': return /^'/.test(b.fields.CODE) ? 'char' : /^\d+[uUlL]*$/.test(b.fields.CODE) ? 'long' : undefined;
    }
    return undefined;
  }
  /** One value, up to « , », « ; » or the closing bracket. What has no block becomes a C++ value. */
  expr(): Blk {
    const start = this.i, left = this.left.length;
    let why = 'calcul sans bloc';
    try {
      const x = this.ternary();
      const n = this.peek();
      if (!n || (n.t === 'op' && [',', ';', ')', ']', ':', '}'].includes(n.v))) return x;
      why = ['&', '|', '^', '<<', '>>'].includes(n.v) ? 'calcul sur les bits' : why;
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      why = e.message || why;
    }
    this.left.length = left;
    this.i = start;
    for (let ask = 0; this.peek(); ) {
      const t = this.peek()!;
      if (t.t === 'op') {
        if (t.v === '?') ask++;
        if (t.v === ':' && ask-- <= 0) break;
        if ([',', ';', ')', ']', '}'].includes(t.v)) break;
        if (t.v === '=' || /^([-+*/%&|^]|<<|>>)=$/.test(t.v) || t.v === '++' || t.v === '--') why = 'variable changée au milieu d’un calcul';
        if ('({['.includes(t.v)) { this.i = this.closing(this.i); continue; }
      }
      this.i++;
    }
    if (this.i === start) no('valeur manquante');
    return this.rawValue(start, this.i, why);
  }
  ternaryless(): Blk { return this.binary(0); }
  ternary(): Blk {
    const c = this.binary(0);
    if (!this.is('?')) return c;
    this.eat();
    const a = this.expr();
    this.eat(':');
    return { type: 'logic_ternary', inputs: { IF: val(c), THEN: val(a), ELSE: val(this.expr()) } };
  }
  static LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>='], ['+', '-'], ['*', '/', '%']];
  binaryOf(o: string, a: Blk, b: Blk): Blk {
    const cmp: Record<string, string> = { '==': 'EQ', '!=': 'NEQ', '<': 'LT', '<=': 'LTE', '>': 'GT', '>=': 'GTE' };
    if (o === '||' || o === '&&') return { type: 'logic_operation', fields: { OP: o === '||' ? 'OR' : 'AND' }, inputs: { A: val(a), B: val(b) } };
    if (cmp[o]) {
      // digitalRead(x) == LOW → « not (read pin x) »: the block already answers yes or no
      const [rd, k] = a.type === 'arduino_digital_read' ? [a, (b as any)._const] : b.type === 'arduino_digital_read' ? [b, (a as any)._const] : [null, null];
      if (rd && (k === 'HIGH' || k === 'LOW') && (o === '==' || o === '!=')) return (k === 'HIGH') === (o === '==') ? rd : { type: 'logic_negate', inputs: { BOOL: val(rd) } };
      return { type: 'logic_compare', fields: { OP: cmp[o] }, inputs: { A: val(a), B: val(b) } };
    }
    const [ka, kb] = [this.kind(a), this.kind(b)];
    if (ka === 'String' || kb === 'String') {
      if (o !== '+' || (ka !== 'String' && !ka) || (kb !== 'String' && !kb) || ka === 'char' || kb === 'char') no('texte fabriqué en C++');
      const items = [...(a.type === 'text_join' ? Object.values(a.inputs) : [val(a)]), val(b)];
      return { type: 'text_join', extraState: { itemCount: items.length }, inputs: Object.fromEntries(items.map((x, k) => ['ADD' + k, x])) };
    }
    if (o === '%') return { type: 'math_modulo', inputs: { DIVIDEND: val(a), DIVISOR: val(b) } };
    // 7 / 2 = 3 with whole numbers: our block divides with decimals
    if (o === '/' && ka !== 'float' && kb !== 'float') return ka && kb ? { type: 'math_round', fields: { OP: 'ROUNDDOWN' }, inputs: { NUM: val(arith(o, a, b)) } } : no('division dont le type est inconnu');
    return arith(o, a, b);
  }
  binary(level: number): Blk {
    if (level >= Parser.LEVELS.length) return this.unary();
    let left = this.binary(level + 1);
    while (this.peek()?.t === 'op' && Parser.LEVELS[level].includes(this.peek()!.v)) {
      const op = this.eat().v;
      left = this.binaryOf(op, left, this.binary(level + 1));
    }
    return left;
  }
  unary(): Blk {
    if (this.is('!')) return this.eat(), { type: 'logic_negate', inputs: { BOOL: val(this.unary()) } };
    if (this.is('+')) return this.eat(), this.unary();
    if (this.is('-')) {
      this.eat();
      const e = this.unary();
      if (e.type === 'math_number') return { ...num(-e.fields.NUM), ...((e as any)._float ? { _float: true } : {}) } as Blk;
      return { type: 'math_single', fields: { OP: 'NEG' }, inputs: { NUM: val(e) } };
    }
    if (this.is('(')) {
      let k = 1;
      const words: string[] = [];
      while (this.peek(k) && TYPES.has(this.peek(k)!.v)) words.push(this.peek(k++)!.v);
      if (words.length && this.is(')', k)) {
        const type = typeOf(words);
        this.i += k + 1;
        return this.cast(type, this.unary());
      }
      this.eat();
      const e = this.expr();
      this.eat(')');
      return e;
    }
    return this.primary();
  }
  cast(type: string, e: Blk): Blk {
    const k = this.kind(e);
    if (type === 'float') return WHOLE(k) && e.type === 'math_number' ? ({ ...e, _float: true } as Blk) : k ? ({ ...arith('*', e, { ...num(1), _float: true } as Blk) }) : no('changement de type');
    if (type === 'int' || type === 'long') return k === 'float' ? { type: 'math_round', fields: { OP: 'ROUNDDOWN' }, inputs: { NUM: val(e) } } : k ? e : no('changement de type');
    if (type === 'String' && k && k !== 'char') return k === 'String' ? e : { type: 'text_join', extraState: { itemCount: 1 }, inputs: { ADD0: val(e) } };
    return no('changement de type');
  }
  primary(): Blk {
    const start = this.i, t = this.eat();
    let x: Blk;
    if (t.t === 'num') {
      const s = t.v.replace(/'/g, ''), hex = /^0x/i.test(s);
      if (hex || /^0b/i.test(s) || /^0\d+$/.test(s)) x = { type: 'arduino_raw_value', fields: { CODE: s } };
      else if (Number(s.replace(/[uUlLfF]+$/, '')) >= 16777216) x = { type: 'arduino_raw_value', fields: { CODE: s } };
      else { const v = s.replace(/[fFuUlL]+$/, ''); x = { ...num(Number(v)), ...(/[.eE]/.test(v) ? { _float: true } : {}) } as Blk; }
    } else if (t.t === 'str') {
      const all = [t.v];
      while (this.peek()?.t === 'str') all.push(this.eat().v);
      x = all.every(plainText) ? { type: 'text', fields: { TEXT: all.map(unquote).join('') } } : no('texte avec des codes spéciaux');
    } else if (t.t === 'chr') x = { type: 'arduino_raw_value', fields: { CODE: t.v } };
    else if (t.t !== 'id') return no('calcul sans bloc');
    else if (this.is('[') && this.find(t.v)?.type === 'list') { const p = this.place(t.v)!; x = { type: 'liste_get', fields: { LIST: p.LIST }, inputs: { INDEX: p.INDEX } }; }
    else if (this.find(t.v)?.type === 'String' && this.is('.') && ['length', 'toInt', 'toFloat'].includes(this.peek(1)?.v ?? '') && this.is(')', 3) && !this.is('.', 4)) {
      const how = this.peek(1)!.v;
      this.i += 4;
      const TEXT = val(this.get(this.find(t.v)!));
      x = how === 'length' ? { type: 'texte_length', inputs: { TEXT } } : { type: 'texte_number', inputs: { TEXT } };
      if (how === 'toInt') x = { type: 'math_round', fields: { OP: 'ROUNDDOWN' }, inputs: { NUM: val(x) } };
    } else x = this.named(t, start);
    const n = this.peek();
    if (n?.t === 'op' && ['[', '.', '->', '(', '++', '--', '::'].includes(n.v)) {
      // « tab[i] », « s.length() », « f(x).y »: one C++ value, the rest of the line stays in blocks
      let k = this.i;
      while (this.toks[k]?.t === 'op' && ['[', '.', '->', '(', '::'].includes(this.toks[k].v)) k = this.toks[k].v === '[' || this.toks[k].v === '(' ? this.closing(k) : k + 2;
      if (['++', '--'].includes(this.toks[k]?.v)) no('variable changée au milieu d’un calcul');
      this.i = k;
      return this.rawValue(start, k, n.v === '[' ? 'case d’un tableau' : 'fonction d’un objet ou d’une bibliothèque');
    }
    return x;
  }
  named(t: Tok, start: number): Blk {
    const k = t.v;
    if (k === 'true' || k === 'false') return { type: 'logic_boolean', fields: { BOOL: k === 'true' ? 'TRUE' : 'FALSE' } };
    if (['HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP'].includes(k)) return { ...num(k === 'HIGH' || k === 'OUTPUT' ? 1 : k === 'INPUT_PULLUP' ? 2 : 0), _const: k } as Blk;
    if (/^A\d+$/.test(k) && !this.find(k)) return this.pinOk('analog', k) ? { type: 'arduino_pin_number', fields: { PIN: k } } : { type: 'arduino_raw_value', fields: { CODE: k } };
    if (this.is('(') && k === 'F' && this.peek(1)?.t === 'str') { this.eat(); const s = this.primary(); this.eat(')'); return s; }
    if (this.is('(') && TYPES.has(k)) {
      const a = this.args();
      return a.length === 1 ? this.cast(typeOf([k]), a[0]) : no('changement de type');
    }
    if (this.is('(')) {
      const left = this.left.length, f = this.fns.get(k), open = this.i, a = this.args();
      const ok = (b: Blk | null) => {
        if (b) return b;
        this.left.length = left;
        this.i = this.closing(open);
        return this.rawValue(start, this.i, f ? 'fonction gardée en C++' : `« ${k} » n’a pas de bloc`);
      };
      if (f) return ok(f.blocks && f.type !== 'void' && a.length === f.params.length ? this.callOf(f, a) : null);
      const pin = this.pinOf(a[0]);
      switch (k) {
        case 'digitalRead': return { type: 'arduino_digital_read', inputs: { PIN: val(a[0]) } };
        case 'analogRead': {
          const p = pin && /^\d+$/.test(pin) && Number(pin) < 8 && !this.pinOk('analog', pin) ? 'A' + pin : pin;
          return ok(p && this.pinOk('analog', p) ? { type: 'arduino_analog_read', fields: { PIN: p } } : null);
        }
        case 'millis': return { type: 'arduino_millis' };
        case 'random': return { type: 'math_random_int', inputs: { FROM: val(a.length > 1 ? a[0] : num(0)), TO: val(arith('-', a[a.length - 1], num(1))) } };
        case 'constrain': return { type: 'math_constrain', inputs: { VALUE: val(a[0]), LOW: val(a[1]), HIGH: val(a[2]) } };
        case 'abs': case 'fabs': return { type: 'math_single', fields: { OP: 'ABS' }, inputs: { NUM: val(a[0]) } };
        case 'sqrt': return { type: 'math_single', fields: { OP: 'ROOT' }, inputs: { NUM: val(a[0]) } };
        case 'round': case 'ceil': case 'floor': return { type: 'math_round', fields: { OP: { round: 'ROUND', ceil: 'ROUNDUP', floor: 'ROUNDDOWN' }[k] }, inputs: { NUM: val(a[0]) } };
        case 'pow': return arith('POWER', a[0], a[1]);
        case 'map': return a.length === 5 ? { type: 'math_map', inputs: { VALUE: val(a[0]), FROM_LOW: val(a[1]), FROM_HIGH: val(a[2]), TO_LOW: val(a[3]), TO_HIGH: val(a[4]) } } : ok(null);
      }
      return ok(null);
    }
    const v = this.find(k);
    if (v?.type === 'list') return no('liste entière');
    if (v) return this.get(v);
    if (this.objects.has(k)) this.broken.add(k);
    return { type: 'arduino_raw_value', fields: { CODE: k } };
  }
}

/** « si (1) », « map(digitalRead(2), …) »: C++ mixes numbers and yes/no, the blocks do not. */
const YES = /^(arduino_digital_read|logic_(compare|operation|negate|boolean))$/, NUMBER = /^(math_|arduino_(analog_read|pin_number|millis)|texte_(length|number)|liste_get)/, TEXTS = /^(text|text_join|texte_get)$/;
const WANT_YES: Record<string, RegExp> = { controls_if: /^IF/, controls_whileUntil: /^BOOL$/, logic_operation: /./, logic_negate: /./, logic_ternary: /^IF$/, procedures_ifreturn: /^COND/ };
const WANT_NUMBER = /^(math_|controls_for$|arduino_(digital_|pin_mode|analog_write|delay|tone)|liste_|comp_servo)/;
function fit(b: Blk) {
  const as = (k: string, x: Blk) => (b.inputs[k] = val(x));
  for (const [k, v] of Object.entries<any>(b.inputs ?? {})) {
    const x: Blk | undefined = v?.block;
    if (!x) continue;
    fit(x);
    if (WANT_YES[b.type]?.test(k)) {
      if (x.type === 'math_number') as(k, { type: 'logic_boolean', fields: { BOOL: x.fields.NUM ? 'TRUE' : 'FALSE' } });
      else if (NUMBER.test(x.type)) as(k, { type: 'logic_compare', fields: { OP: 'NEQ' }, inputs: { A: val(x), B: val(num(0)) } });
    } else if (!/^(DO|STACK|VALUE$|RETURN)/.test(k) || /^math_/.test(b.type) && b.type !== 'variables_set' && k === 'VALUE') {
      if (WANT_NUMBER.test(b.type) && YES.test(x.type)) as(k, { type: 'logic_ternary', inputs: { IF: val(x), THEN: val(num(1)), ELSE: val(num(0)) } });
    }
  }
  if (b.type === 'logic_compare') {
    const [x, y] = [b.inputs.A.block as Blk, b.inputs.B.block as Blk];
    for (const [k, p, q] of [['A', x, y], ['B', y, x]] as [string, Blk, Blk][])
      if (YES.test(p.type) && (NUMBER.test(q.type) || TEXTS.test(q.type))) as(k, { type: 'logic_ternary', inputs: { IF: val(p), THEN: val(num(1)), ELSE: val(num(0)) } });
  }
  if (b.next) fit(b.next.block);
}

const comment = (text?: string): { icons?: any } => (text && text.length < 400 ? { icons: { comment: { text, pinned: false, height: 70, width: 220 } } } : {});

/** Links statements one after another, dropping empty ones. */
function chain(list: Blk[]): Blk | null {
  const items = list.filter((b) => b && !(b as any)._skip).map((b) => ((b as any)._return ? no('return au milieu de la fonction') : b));
  for (let i = 0; i < items.length - 1; i++) {
    let tail = items[i];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: items[i + 1] };
  }
  return items[0] ?? null;
}

function clean(o: any): any {
  if (Array.isArray(o)) return o.map(clean);
  if (o && typeof o === 'object') {
    const out: any = {};
    for (const [k, v] of Object.entries(o)) if (!k.startsWith('_') && v !== undefined) out[k] = clean(v);
    return out;
  }
  return o;
}

/** Numbers with a name (« const int LED = 9; », « #define VITESSE 200 »): replaced by the number, so that the blocks of the pins can be used. */
function named(src: string): string {
  const consts = new Map<string, string>(), notes = new Map<string, string>();
  src = src.replace(/^[ \t]*(?:(?:static\s+)?const(?:expr)?\s+(?:unsigned\s+)?(?:int|byte|uint8_t|uint16_t|long|float|double)\s+(\w+)\s*=\s*(-?[\d.]+[fFuUlL]*|A\d+|LED_BUILTIN)\s*;|#define[ \t]+(\w+)[ \t]+(-?[\d.]+[uUlLfF]*|A\d+|LED_BUILTIN))[ \t]*(?:\/\/[ \t]*([^\n]*?))?[ \t]*\r?$/gm, (m, a1, v1, a2, v2, note) => {
    const name = a1 ?? a2;
    if (consts.has(name) || new RegExp(`^[ \\t]*#[ \\t]*(if|undef).*\\b${name}\\b`, 'm').test(src) || new RegExp(`&\\s*${name}\\b`).test(src)) return m;
    consts.set(name, v1 ?? v2);
    if (note) notes.set(name, note);
    return '';
  });
  // « int led = 9; » that never changes and names a pin: the same thing
  src = src.replace(/^[ \t]*(?:int|byte|uint8_t)\s+(\w+)\s*=\s*(\d{1,2}|A\d+|LED_BUILTIN)\s*;[ \t]*(?:\/\/[^\n]*)?$/gm, (m, name, v, at: number) => {
    const depth = [...src.slice(0, at).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')].reduce((d, c) => d + (c === '{' ? 1 : c === '}' ? -1 : 0), 0);
    const word = `\\b${name}\\b`, n = (re: string) => (src.match(new RegExp(re, 'g')) ?? []).length;
    if (depth || consts.has(name) || !n(`(pinMode|digitalWrite|digitalRead|analogRead|analogWrite|tone|noTone|attach)\\(\\s*${word}`)) return m;
    if (n(`${word}\\s*([-+*/%&|^]?=(?!=)|\\+\\+|--)`) > 1 || n(`(\\+\\+|--|&)\\s*${word}`) || n(`\\b(int|byte|long|float|char|uint8_t|bool|boolean)\\s+${word}`) > 1) return m;
    consts.set(name, v);
    return '';
  });
  if (!consts.size) return src;
  // not in the texts nor in the comments
  return src.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\.?\b[A-Za-z_]\w*\b/g, (w) => { const v = consts.get(w); return v === undefined ? w : v.startsWith('-') ? `(${v})` : v; });
}

/** Converts Arduino code into a Blockly workspace (JSON) and says what stayed in C++. */
export function codeToBlocks(source: string, o: ImportOptions = {}): Imported {
  const src = named(source.replace(/\r\n?/g, '\n'));
  const skip = new Set<string>();
  for (;;) {
    const p = new Parser(tokenize(src), src, o, skip);
    const { setup, loop, extra } = p.program();
    if (p.broken.size) { p.broken.forEach((n) => skip.add(n)); continue; }
    for (const { f, put } of p.late) (p.given.get(f.name) ?? []).forEach((n, k) => (put[k] = n));
    const main: Blk = { type: 'arduino_programme', inputs: {}, x: 20, y: 20 };
    if (setup) main.inputs.SETUP = val(setup);
    if (loop) main.inputs.LOOP = val(loop);
    [main, ...extra].forEach(fit);
    // the line in the text that was given
    const lines = source.split(/\r\n?|\n/);
    for (const l of p.left) { const first = l.code.split('\n')[0].trim(), k = lines.findIndex((x) => x.includes(first)); if (k >= 0) l.line = k + 1; }
    return {
      workspace: clean({
        blocks: { languageVersion: 0, blocks: [main, ...extra.map((b, i) => ({ ...b, x: 20, y: 400 + i * 60 }))] },
        variables: p.vars.map((v) => ({ name: v.name, id: v.id, ...(v.group ? { type: v.group } : {}) })),
      }),
      untranslated: p.left.length,
      left: p.left,
      parts: p.parts,
    };
  }
}
