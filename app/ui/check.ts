/* The errors that do not need the compiler: said at once, on every board. Only what is sure; the words are those of the compiler, so that « Réparer » and the French sentences are the same. */
import { API, MEANS, MEMBERS, TYPES, WORDS } from './api';
import { far, nearest, traps, type Err } from './fixes';
import { look } from './lang';

const hide = (x: string) => x[0] + 'x'.repeat(Math.max(0, x.length - 2)) + (x.length > 1 ? x[0] : '');
/** The text without its comments, and its strings made of x: same length. */
export function plain(text: string): string { return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|R"([^()\\\s"]*)\([\s\S]*?\)\1"|"(?:\\[\s\S]|[^"\\\n])*"|(?<![\da-fA-F])'(?:\\.|[^'\\\n])*'/g, (x) => (x[0] === '/' ? x.replace(/[^\n]/g, ' ') : x[0] === 'R' || x.includes('\n') ? x.replace(/[^\n]/g, '§') : hide(x))); }
/** Names of C and of the ESP32 that need no #include and are not in the help. */
const OTHERS = /^(pd[A-Z]|[xv](Task|Queue|Sema|Timer|Port|Event)|port[A-Z]|rmt|esp_|gpio_|ledc|timer[A-Z]|touch[A-Z]|attachInterruptArg|neopixelWrite|rgbLedWrite|str[a-z]+$|mem[a-z]+$|is[a-z]+$|to(upper|lower)$|(free|abort|fabsf?|s?random|localtime|gmtime|strftime|time|size|FILE|Stream|Print|init|yield)$|\w+_t$)/;
/** `sure`: every name of the program is known (no library). Otherwise only a slip of one letter is told. */
export function check(text: string, known: Set<string>, sure: boolean): Err[] {
  const out: Err[] = [], src = plain(text), starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  const at = (p: number) => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= p) a = m; else b = m - 1; } return { line: a + 1, column: p - starts[a] + 1 }; };
  const say = (p: number, message: string) => { const w = at(p); if (!out.some((e) => e.line === w.line && /^expected ';'/.test(e.message) === /^expected ';'/.test(message))) out.push({ ...w, message }); };
  const odd = /^\s*#\s*(if|ifdef|ifndef|else|elif)\b/m.test(text), lines = src.split('\n');
  // a quote never closed
  lines.forEach((l, i) => { if (/^\s*#/.test(l)) return; const q = l.replace(/"x*"|'x*'/g, (x) => ' '.repeat(x.length)).indexOf('"'); if (q >= 0 && !/\\\s*$/.test(l)) out.push({ line: i + 1, column: q + 1, message: 'missing terminating " character' }); });
  if (out.length) return out;
  // braces and parentheses, one by one
  const stack: { c: string; p: number }[] = [];
  if (!odd) for (let p = 0; p < src.length; p++) {
    const c = src[p];
    if (c === '#' && !src.slice(starts[at(p).line - 1], p).trim()) { while (p < src.length && src[p] !== '\n') p += src[p] === '\\' ? 2 : 1; continue; }
    if (c === '"' || (c === "'" && !/[\da-fA-F]/.test(src[p - 1] ?? ''))) { p = src.indexOf(c, p + 1); if (p < 0) break; continue; }
    if ('({['.includes(c)) stack.push({ c, p });
    else if (')}]'.includes(c) || (c === ';' && stack.length && stack[stack.length - 1].c === '(' && !/\b(for|if|switch)\s*$/.test(src.slice(Math.max(0, stack[stack.length - 1].p - 12), stack[stack.length - 1].p)))) {
      const top = stack[stack.length - 1];
      if (c === ';') { if (src.slice(top.p, p).includes('\n\n') || at(top.p).line < at(p).line - 6) return out; say(p, "expected ')' before ';' token"); stack.pop(); continue; }
      if (!top) { say(p, "expected declaration before '}' token"); return c === '}' ? out : []; }
      if (top.c + c !== '()' && top.c + c !== '{}' && top.c + c !== '[]') { if (top.c === '(' && c === '}') say(top.p, 'parenthèse jamais fermée'); return out; }
      stack.pop();
    }
  }
  if (stack.length) { const b = stack.find((x) => x.c === '{'); if (b) say(Math.max(0, text.trimEnd().length - 1), "expected '}' at end of input"); return out; }
  // a line that stops without its semicolon
  if (!odd) {
    const open: number[] = [];
    let round = 0;
    for (let i = 0, p = 0; i < lines.length; p += lines[i].length + 1, i++) {
      const l = lines[i], code = l.trim(), block = open[open.length - 1], was = round;
      for (let k = 0; k < l.length; k++) { const c = l[k]; if (c === '{') open.push(p + k); else if (c === '}') open.pop(); else if (c === '(' || c === '[') round++; else if (c === ')' || c === ']') round--; }
      if (block === undefined || was || round || !/[\w)\]"'+-]$/.test(code) || !/(\)|\belse|\bdo|:)\s*$/.test(src.slice(Math.max(0, block - 200), block)) || !/[;{}]\s*$/.test(src.slice(Math.max(0, p - 400), p))) continue;
      const next = /\S/.exec(src.slice(p + l.length)), n = next ? p + l.length + next.index : -1, w = n < 0 ? '' : /^\w+/.exec(src.slice(n))?.[0] ?? src[n];
      if (!/^(\w|\})/.test(w) || /^\d/.test(w)) continue;
      const first = /^\w+/.exec(code)?.[0] ?? '';
      const call = /^[a-z_][\w.:]*(?:\[[^\]]*\]|->|\.|\w)*\s*\(.*\)$/i.test(code) && !/^(if|for|while|switch|else|do|return|case|default)$/.test(first) && !/^[A-Z][A-Z0-9_]*$/.test(first), set = /^[a-z_][\w.]*(?:\[[^\]]*\]|->\w+)*\s*(?:[-+*/%&|^]?=(?!=)\s*\S|\+\+$|--$)/i.test(code) && !/[-+]$/.test(code.replace(/(\+\+|--)$/, ''));
      const decl = /^(?:(?:static|const|unsigned|signed|volatile)\s+)*(?:int|long|float|double|bool|boolean|byte|char|String|u?int(?:8|16|32)_t)\s+[*]?\w+(?:\s*\[[^\]]*\])?(?:\s*=\s*\S.*)?$/.test(code) && !/[-+]$/.test(code), leave = /^(return\b.*\w.*|break|continue)$/.test(code) && !(code === 'return' && w !== '}') && !/[-+]$/.test(code);
      if (call || set || decl || leave) say(n, `expected ';' before '${w}'${/^\w/.test(w) ? '' : ' token'}`);
    }
  }
  // a word of Arduino, or of this program, with a slip of the finger
  {
    const names = [...known].filter((n) => n.length > 3), all = new Map<string, number>(), std = new Set([...API.map((a) => a[0]), ...WORDS, ...TYPES, ...Object.keys(MEANS), ...Object.keys(MEMBERS), 'boolean', 'setup', 'loop']);
    const seen = look(text);
    for (const u of seen.uses) all.set(u.name, (all.get(u.name) ?? 0) + 1);
    const made = new Set(seen.decls.map((d) => d.name));
    for (const u of seen.uses) {
      if (u.field || /^~/.test(u.name) || made.has(u.name) || known.has(u.name) || std.has(u.name) || u.name.length < 4 || all.get(u.name)! > 2 || /^_|__/.test(u.name)) continue;
      const l = src.slice(starts[at(u.from).line - 1], starts[at(u.from).line] ?? src.length);
      if (/^\s*#|__attribute__/.test(l) || src[u.from] !== text[u.from]) continue;
      const good = nearest(u.name, names);
      if (good && far(u.name, good) < (sure && u.name.length > 8 ? 3 : 2) && (sure || u.name.length > 5) && !OTHERS.test(u.name) && good.replace(/\d+$/, '') !== u.name.replace(/\d+$/, '')) say(u.from, `'${u.name}' was not declared in this scope`);
    }
  }
  return [...out, ...traps(text)].sort((a, b) => a.line - b.line);
}
