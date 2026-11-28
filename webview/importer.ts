/* Arduino code → blocks, for simple sketches: setup/loop, pins, delay, tone, Serial,
 * if/else, for, while, variables and expressions. Anything else becomes a "code C++" block. */

type Tok = { t: 'num' | 'id' | 'str' | 'op' | 'chr'; v: string; at: number; end: number };
type Blk = { type: string; fields?: any; inputs?: any; extraState?: any; next?: any; x?: number; y?: number };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|(\d+\.?\d*(?:[eE][-+]?\d+)?[fFuUlL]*)|([A-Za-z_]\w*)|("(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])')|(\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||::|[-+*/%<>=!(){}\[\];,.?:&|^~])/y;
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while (re.lastIndex < src.length && (m = re.exec(src))) {
    const pos = { at: m.index, end: re.lastIndex };
    if (m[1]) out.push({ t: 'num', v: m[1].replace(/[fFuUlL]+$/, ''), ...pos });
    else if (m[2]) out.push({ t: 'id', v: m[2], ...pos });
    else if (m[3]) out.push({ t: 'str', v: JSON.parse(m[3]), ...pos });
    else if (m[4]) out.push({ t: 'chr', v: m[4], ...pos });
    else if (m[5]) out.push({ t: 'op', v: m[5], ...pos });
  }
  if (re.lastIndex < src.length) throw new Error('Caractère inconnu près de : ' + src.slice(re.lastIndex, re.lastIndex + 20));
  return out;
}

const TYPES = new Set(['int', 'long', 'float', 'double', 'byte', 'bool', 'boolean', 'unsigned', 'const', 'static', 'volatile', 'char', 'short', 'uint8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t', 'word']);
const num = (n: number): Blk => ({ type: 'math_number', fields: { NUM: n } });
const val = (b: Blk) => ({ block: b });

class Parser {
  i = 0;
  vars = new Map<string, string>(); // name → id
  untranslated = 0;
  constructor(private toks: Tok[], private src: string) {}

  peek(k = 0) {
    return this.toks[this.i + k];
  }
  is(v: string, k = 0) {
    const t = this.peek(k);
    return !!t && (t.t === 'op' || t.t === 'id') && t.v === v;
  }
  eat(v?: string): Tok {
    const t = this.toks[this.i];
    if (!t) throw new Error('Fin du code inattendue');
    if (v !== undefined && t.v !== v) throw new Error(`« ${v} » attendu, trouvé « ${t.v} »`);
    this.i++;
    return t;
  }
  varRef(name: string) {
    if (!this.vars.has(name)) this.vars.set(name, 'imp_' + name);
    return { id: this.vars.get(name)! };
  }

  /* ---- top level ---- */
  program(): { setup: Blk | null; loop: Blk | null; extra: Blk[] } {
    let setup: Blk | null = null;
    let loop: Blk | null = null;
    const extra: Blk[] = [];
    const globals: Blk[] = [];
    while (this.peek()) {
      const start = this.i;
      try {
        if (this.isDecl()) {
          // function definition or global variable
          let k = 0;
          while (this.peek(k) && TYPES.has(this.peek(k).v)) k++;
          if (this.is('void') || this.is('(', k + 1)) {
            if (this.is('void')) k = 1;
            const name = this.peek(k).v;
            if (name === 'setup' || name === 'loop') {
              this.i += k + 1;
              this.eat('(');
              while (!this.is(')')) this.eat();
              this.eat(')');
              const body = this.block();
              if (name === 'setup') setup = body;
              else loop = body;
            } else {
              // other functions stay in C++, in a block of their own
              while (!this.is('{')) this.eat();
              let depth = 0;
              do {
                const t = this.eat();
                if (t.v === '{') depth++;
                if (t.v === '}') depth--;
              } while (depth > 0);
              this.untranslated++;
              extra.push({ type: 'arduino_raw_def', fields: { TITLE: name }, extraState: undefined, data: this.textOf(start, this.i) } as any);
            }
            continue;
          }
          const decl = this.declaration();
          if (decl) globals.push(...decl);
          continue;
        }
        // something else at the top (e.g. « Servo s; »): kept in C++
        const raw = this.skipStatement(start);
        extra.push({ type: 'arduino_raw_def', fields: { TITLE: raw.fields.CODE.slice(0, 30) }, data: raw.fields.CODE } as any);
      } catch {
        this.i = start + 1;
      }
    }
    if (globals.length) setup = chain([...globals, ...(setup ? [setup] : [])]);
    return { setup, loop, extra };
  }

  isDecl() {
    const t = this.peek();
    return !!t && t.t === 'id' && (TYPES.has(t.v) || t.v === 'void' || t.v === 'String');
  }

  /* ---- statements ---- */
  block(): Blk | null {
    this.eat('{');
    const list: Blk[] = [];
    while (!this.is('}')) {
      const s = this.statement();
      if (s) list.push(...(Array.isArray(s) ? s : [s]));
    }
    this.eat('}');
    return chain(list);
  }

  body(): Blk | null {
    if (this.is('{')) return this.block();
    const s = this.statement();
    return s ? chain(Array.isArray(s) ? s : [s]) : null;
  }

  /** Text of the source from token a to token b (for "code C++" blocks). */
  textOf(a: number, b: number) {
    if (b <= a) return '';
    return this.src.slice(this.toks[a].at, this.toks[b - 1].end).replace(/\s*\n\s*/g, (m) => (a === b ? m : m.includes('\n') ? '\n' : m)).trim();
  }
  raw(code: string): Blk {
    this.untranslated++;
    return { type: 'arduino_raw', fields: { CODE: code } };
  }

  skipStatement(start: number): Blk {
    let depth = 0;
    while (this.peek()) {
      const t = this.eat();
      if (t.v === '{') depth++;
      if (t.v === '}') {
        depth--;
        if (depth <= 0) break;
      }
      if (t.v === ';' && depth === 0) break;
    }
    return this.raw(this.textOf(start, this.i));
  }

  statement(): Blk | Blk[] | null {
    const start = this.i;
    try {
      const s = this.statementInner();
      return s;
    } catch {
      this.i = start;
      return this.skipStatement(start);
    }
  }

  statementInner(): Blk | Blk[] | null {
    const t = this.peek();
    if (this.is(';')) {
      this.eat();
      return null;
    }
    if (this.is('{')) return this.block();
    if (this.is('if')) {
      this.eat();
      this.eat('(');
      const cond = this.expr();
      this.eat(')');
      const then = this.body();
      let n = 0;
      const inputs: any = { IF0: val(cond) };
      if (then) inputs.DO0 = val(then);
      let hasElse = false;
      while (this.is('else')) {
        this.eat();
        if (this.is('if')) {
          this.eat();
          this.eat('(');
          n++;
          inputs['IF' + n] = val(this.expr());
          this.eat(')');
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
    if (this.is('switch')) {
      // switch → a chain of « si / sinon si / sinon » (each case must end with break)
      this.eat();
      this.eat('(');
      const subj = this.expr();
      this.eat(')');
      if (subj.type !== 'variables_get') throw new Error('switch');
      this.eat('{');
      const cases: { v: Blk | null; body: Blk[]; closed: boolean }[] = [];
      while (!this.is('}')) {
        if (this.is('case')) {
          this.eat();
          const v = this.expr();
          this.eat(':');
          cases.push({ v, body: [], closed: false });
        } else if (this.is('default')) {
          this.eat();
          this.eat(':');
          cases.push({ v: null, body: [], closed: false });
        } else {
          const c = cases[cases.length - 1];
          if (!c) throw new Error('switch');
          if (this.is('break')) {
            this.eat();
            this.eat(';');
            c.closed = true;
            continue;
          }
          if (c.closed) throw new Error('switch');
          const st = this.statement();
          if (st) c.body.push(...(Array.isArray(st) ? st : [st]));
        }
      }
      this.eat('}');
      cases.forEach((c, i) => {
        if ((!c.closed && i < cases.length - 1) || (c.v === null && i < cases.length - 1)) throw new Error('switch'); // fall-through: stays in C++
      });
      const inputs: Record<string, any> = {};
      let n = 0;
      let hasElse = false;
      for (const c of cases) {
        if (c.v === null) {
          hasElse = true;
          if (c.body.length) inputs.ELSE = val(chain(c.body)!);
        } else {
          inputs['IF' + n] = val({ type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: val(subj), B: val(c.v) } });
          if (c.body.length) inputs["DO" + n] = val(chain(c.body)!);
          n++;
        }
      }
      if (!n) throw new Error('switch');
      return { type: 'controls_if', inputs, extraState: n > 1 || hasElse ? { ...(n > 1 ? { elseIfCount: n - 1 } : {}), ...(hasElse ? { hasElse: true } : {}) } : undefined };
    }
    if (this.is('while')) {
      this.eat();
      this.eat('(');
      const cond = this.expr();
      this.eat(')');
      const b = this.body();
      return { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: val(cond), ...(b ? { DO: val(b) } : {}) } };
    }
    if (this.is('for')) {
      // for (int i = a; i <= b; i++) / i < b / i += step
      this.eat();
      this.eat('(');
      while (this.peek() && TYPES.has(this.peek().v)) this.eat();
      const v = this.eat().v;
      this.eat('=');
      const from = this.expr();
      this.eat(';');
      if (this.eat().v !== v) throw new Error('for');
      const op = this.eat().v;
      let to = this.expr();
      if (op === '<') to = { type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: val(to), B: val(num(1)) } };
      else if (op !== '<=') throw new Error('for');
      this.eat(';');
      if (this.eat().v !== v) throw new Error('for');
      let by: Blk = num(1);
      if (this.is('++')) this.eat();
      else if (this.is('+=')) {
        this.eat();
        by = this.expr();
      } else throw new Error('for');
      this.eat(')');
      const b = this.body();
      return { type: 'controls_for', fields: { VAR: this.varRef(v) }, inputs: { FROM: val(from), TO: val(to), BY: val(by), ...(b ? { DO: val(b) } : {}) } };
    }
    if (this.is('break') || this.is('continue')) {
      const k = this.eat().v;
      this.eat(';');
      return { type: 'controls_flow_statements', fields: { FLOW: k === 'break' ? 'BREAK' : 'CONTINUE' } };
    }
    if (this.isDecl()) {
      const d = this.declaration();
      return d ? d : null;
    }
    if (t.t === 'id' && (this.is('=', 1) || this.is('+=', 1) || this.is('-=', 1) || this.is('++', 1) || this.is('--', 1))) {
      const name = this.eat().v;
      const op = this.eat().v;
      let s: Blk;
      if (op === '=') s = { type: 'variables_set', fields: { VAR: this.varRef(name) }, inputs: { VALUE: val(this.expr()) } };
      else if (op === '++' || op === '--') s = { type: 'math_change', fields: { VAR: this.varRef(name) }, inputs: { DELTA: val(num(op === '++' ? 1 : -1)) } };
      else {
        const e = this.expr();
        s = { type: 'math_change', fields: { VAR: this.varRef(name) }, inputs: { DELTA: val(op === '+=' ? e : { type: 'math_single', fields: { OP: 'NEG' }, inputs: { NUM: val(e) } }) } };
      }
      this.eat(';');
      return s;
    }
    if (t.t === 'id') {
      const s = this.callStatement();
      this.eat(';');
      return s;
    }
    throw new Error('instruction');
  }

  declaration(): Blk[] | null {
    while (this.peek() && (TYPES.has(this.peek().v) || this.peek().v === 'String')) this.eat();
    const out: Blk[] = [];
    for (;;) {
      const name = this.eat().v;
      if (this.is('[')) throw new Error('tableau'); // arrays: left as C++
      if (this.is('=')) {
        this.eat();
        out.push({ type: 'variables_set', fields: { VAR: this.varRef(name) }, inputs: { VALUE: val(this.expr()) } });
      } else this.varRef(name);
      if (this.is(',')) {
        this.eat();
        continue;
      }
      this.eat(';');
      break;
    }
    return out.length ? out : null;
  }

  args(): Blk[] {
    this.eat('(');
    const out: Blk[] = [];
    while (!this.is(')')) {
      out.push(this.expr());
      if (this.is(',')) this.eat();
    }
    this.eat(')');
    return out;
  }

  /** Pin argument: a number, A0…A5 or an expression. */
  pinOf(b: Blk): string | null {
    if (b.type === 'math_number') return String(b.fields.NUM);
    if (b.type === 'arduino_pin_number') return b.fields.PIN;
    return null;
  }

  callStatement(): Blk {
    const name = this.eat().v;
    if (name === 'Serial' && this.is('.')) {
      this.eat('.');
      const m = this.eat().v;
      const a = this.args();
      if (m === 'begin') return { type: 'arduino_raw', fields: { CODE: '' }, _skip: true } as any;
      if (m === 'println' || m === 'print') return { type: 'arduino_serial_print', inputs: { TEXT: val(a[0] ?? { type: 'text', fields: { TEXT: '' } }) } };
      throw new Error('Serial');
    }
    const a = this.args();
    switch (name) {
      case 'pinMode': {
        const mode = (a[1] as any)?._const;
        return { type: 'arduino_pin_mode', fields: { MODE: mode === 'INPUT_PULLUP' ? 'INPUT_PULLUP' : mode === 'INPUT' ? 'INPUT' : 'OUTPUT' }, inputs: { PIN: val(a[0]) } };
      }
      case 'digitalWrite': {
        const st = (a[1] as any)?._const;
        const pin = this.pinOf(a[0]);
        if (st && pin && /^(\d+|A\d)$/.test(pin) && Number(pin) !== 0) return { type: 'arduino_led', fields: { STATE: st === 'LOW' ? 'LOW' : 'HIGH', PIN: pin } };
        return { type: 'arduino_digital_write', fields: { STATE: st === 'LOW' ? 'LOW' : 'HIGH' }, inputs: { PIN: val(a[0]) } };
      }
      case 'analogWrite': {
        const pin = this.pinOf(a[0]);
        if (!pin || !['3', '5', '6', '9', '10', '11'].includes(pin)) throw new Error('analogWrite');
        return { type: 'arduino_analog_write', fields: { PIN: pin }, inputs: { VALUE: val(a[1]) } };
      }
      case 'delay':
        return { type: 'arduino_delay', inputs: { MS: val(a[0]) } };
      case 'tone': {
        const pin = this.pinOf(a[0]);
        if (!pin) throw new Error('tone');
        if (a[2]) throw new Error('tone avec durée'); // Arduino's does not wait, our block does: keep it in C++
        return { type: 'arduino_tone', fields: { PIN: pin }, inputs: { FREQ: val(a[1]) } };
      }
      case 'noTone': {
        const pin = this.pinOf(a[0]);
        if (!pin) throw new Error('noTone');
        return { type: 'arduino_no_tone', fields: { PIN: pin } };
      }
      case 'randomSeed':
        return { type: 'arduino_random_seed' };
    }
    throw new Error('fonction inconnue ' + name);
  }

  /* ---- expressions (precedence climbing) ---- */
  expr(): Blk {
    return this.binary(0);
  }
  static LEVELS: [string[], (op: string, a: Blk, b: Blk) => Blk][] = [
    [['||'], (_o, a, b) => ({ type: 'logic_operation', fields: { OP: 'OR' }, inputs: { A: val(a), B: val(b) } })],
    [['&&'], (_o, a, b) => ({ type: 'logic_operation', fields: { OP: 'AND' }, inputs: { A: val(a), B: val(b) } })],
    [['==', '!='], (o, a, b) => {
      // digitalRead(x) == LOW → « not (read pin x) »: the block already answers yes/no
      const [rd, k] = a.type === 'arduino_digital_read' ? [a, (b as any)._const] : b.type === 'arduino_digital_read' ? [b, (a as any)._const] : [null, null];
      if (rd && (k === 'HIGH' || k === 'LOW')) return (k === 'HIGH') === (o === '==') ? rd : { type: 'logic_negate', inputs: { BOOL: val(rd) } };
      return { type: 'logic_compare', fields: { OP: o === '==' ? 'EQ' : 'NEQ' }, inputs: { A: val(a), B: val(b) } };
    }],
    [['<', '<=', '>', '>='], (o, a, b) => ({ type: 'logic_compare', fields: { OP: { '<': 'LT', '<=': 'LTE', '>': 'GT', '>=': 'GTE' }[o] }, inputs: { A: val(a), B: val(b) } })],
    [['+', '-'], (o, a, b) => ({ type: 'math_arithmetic', fields: { OP: o === '+' ? 'ADD' : 'MINUS' }, inputs: { A: val(a), B: val(b) } })],
    [['*', '/', '%'], (o, a, b) => (o === '%' ? { type: 'math_modulo', inputs: { DIVIDEND: val(a), DIVISOR: val(b) } } : { type: 'math_arithmetic', fields: { OP: o === '*' ? 'MULTIPLY' : 'DIVIDE' }, inputs: { A: val(a), B: val(b) } })],
  ];
  binary(level: number): Blk {
    if (level >= Parser.LEVELS.length) return this.unary();
    let left = this.binary(level + 1);
    const [ops, make] = Parser.LEVELS[level];
    while (this.peek() && this.peek().t === 'op' && ops.includes(this.peek().v)) {
      const op = this.eat().v;
      left = make(op, left, this.binary(level + 1));
    }
    return left;
  }
  unary(): Blk {
    if (this.is('!')) {
      this.eat();
      return { type: 'logic_negate', inputs: { BOOL: val(this.unary()) } };
    }
    if (this.is('-')) {
      this.eat();
      const e = this.unary();
      if (e.type === 'math_number') return num(-e.fields.NUM);
      return { type: 'math_single', fields: { OP: 'NEG' }, inputs: { NUM: val(e) } };
    }
    if (this.is('(')) {
      this.eat();
      // cast like (int) x: skip it
      if (this.peek() && TYPES.has(this.peek().v) && this.is(')', 1)) {
        this.eat();
        this.eat(')');
        return this.unary();
      }
      const e = this.expr();
      this.eat(')');
      return e;
    }
    return this.primary();
  }
  primary(): Blk {
    const t = this.eat();
    if (t.t === 'num') return num(Number(t.v));
    if (t.t === 'str') return { type: 'text', fields: { TEXT: t.v } };
    if (t.t === 'chr') return { type: 'text', fields: { TEXT: t.v.slice(1, -1) } };
    if (t.t !== 'id') throw new Error('expression');
    const k = t.v;
    if (k === 'true' || k === 'false') return { type: 'logic_boolean', fields: { BOOL: k === 'true' ? 'TRUE' : 'FALSE' } };
    if (k === 'HIGH' || k === 'LOW' || k === 'INPUT' || k === 'OUTPUT' || k === 'INPUT_PULLUP') {
      const b: any = num(k === 'HIGH' ? 1 : 0);
      b._const = k;
      return b;
    }
    if (/^A[0-5]$/.test(k)) return { type: 'arduino_pin_number', fields: { PIN: k } };
    if (this.is('(')) {
      const a = this.args();
      switch (k) {
        case 'digitalRead': return { type: 'arduino_digital_read', inputs: { PIN: val(a[0]) } };
        case 'analogRead': {
          const p = this.pinOf(a[0]);
          if (!p || !/^A\d$/.test(p)) throw new Error('analogRead');
          return { type: 'arduino_analog_read', fields: { PIN: p } };
        }
        case 'millis': return { type: 'arduino_millis' };
        case 'random': return { type: 'math_random_int', inputs: { FROM: val(a.length > 1 ? a[0] : num(0)), TO: val({ type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: val(a[a.length - 1]), B: val(num(1)) } }) } };
        case 'constrain': return { type: 'math_constrain', inputs: { VALUE: val(a[0]), LOW: val(a[1]), HIGH: val(a[2]) } };
        case 'abs': return { type: 'math_single', fields: { OP: 'ABS' }, inputs: { NUM: val(a[0]) } };
        case 'sqrt': return { type: 'math_single', fields: { OP: 'ROOT' }, inputs: { NUM: val(a[0]) } };
        case 'round': return { type: 'math_round', fields: { OP: 'ROUND' }, inputs: { NUM: val(a[0]) } };
        case 'pow': return { type: 'math_arithmetic', fields: { OP: 'POWER' }, inputs: { A: val(a[0]), B: val(a[1]) } };
        case 'map': // map(x, a, b, c, d) = c + (x - a) * (d - c) / (b - a)
          return {
            type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: {
              A: val(a[3]),
              B: val({ type: 'math_arithmetic', fields: { OP: 'DIVIDE' }, inputs: {
                A: val({ type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: val({ type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: val(a[0]), B: val(a[1]) } }), B: val({ type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: val(a[4]), B: val(a[3]) } }) } }),
                B: val({ type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: val(a[2]), B: val(a[1]) } }),
              } }),
            },
          };
      }
      throw new Error('fonction ' + k);
    }
    if (this.is('[')) throw new Error('tableau');
    return { type: 'variables_get', fields: { VAR: this.varRef(k) } };
  }
}

/** Links statements one after another, dropping empty ones. */
function chain(list: Blk[]): Blk | null {
  const items = list.filter((b) => !(b as any)._skip);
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

/** Converts Arduino code into a Blockly workspace (JSON) and says how many parts stayed in C++. */
export function codeToBlocks(src: string): { workspace: any; untranslated: number } {
  // pins named by a constant (const int LED = 9; #define LED 9): replaced by the number, so the pin blocks can be used
  const consts = new Map<string, string>();
  src = src.replace(/^[ \t]*(?:const\s+(?:int|byte|uint8_t)\s+(\w+)\s*=\s*(\d{1,2}|A[0-5])\s*;|#define\s+(\w+)\s+(\d{1,2}|A[0-5])\s*)[ \t]*$/gm, (_m, a1, v1, a2, v2) => {
    consts.set(a1 ?? a2, v1 ?? v2);
    return '';
  });
  for (const [name, v] of consts) src = src.replace(new RegExp('\\b' + name + '\\b', 'g'), v);
  const p = new Parser(tokenize(src), src);
  const { setup, loop, extra } = p.program();
  const includes = src.match(/^\s*#.*$/gm);
  if (includes) {
    p.untranslated++;
    extra.unshift({ type: 'arduino_raw_def', fields: { TITLE: includes.map((l) => l.trim()).join(' ').slice(0, 40) }, data: includes.map((l) => l.trim()).join('\n') } as any);
  }
  const main: Blk = { type: 'arduino_programme', inputs: {}, x: 20, y: 20 };
  if (setup) main.inputs.SETUP = val(setup);
  if (loop) main.inputs.LOOP = val(loop);
  const blocks = [main, ...extra.map((b, i) => ({ ...b, x: 20, y: 400 + i * 60 }))];
  return {
    workspace: clean({
      blocks: { languageVersion: 0, blocks },
      variables: [...p.vars].map(([name, id]) => ({ name, id })),
    }),
    untranslated: p.untranslated,
  };
}
