/* What an Arduino library offers: its classes and their functions, read in its headers, to make blocks. */
import * as fs from 'fs';
import * as path from 'path';

/** d: default value; v: a value that suits (an « enum »). */
export interface Par { n: string; t: string; d?: string; v?: string }
/** odd: only there with some settings of the library. */
export interface Method { name: string; ret: string; ps: Par[]; odd?: boolean }
export interface Cls { name: string; ctors: Par[][]; methods: Method[]; ready?: string; header?: string }
export interface LibApi { lib: string; header: string; classes: Cls[]; names: string[] }

/** « int pin, uint8_t n = 3 » → the parameters. */
export function pars(text: string): Par[] {
  const out: Par[] = [];
  let depth = 0, from = 0;
  const all: string[] = [];
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (c === undefined || (c === ',' && !depth)) (all.push(text.slice(from, i)), (from = i + 1));
    else if ('(<{['.includes(c)) depth++;
    else if (')>}]'.includes(c)) depth--;
  }
  for (const [k, raw] of all.entries()) {
    const s = raw.trim();
    if (!s || s === 'void') continue;
    const [left, d] = s.split(/=(.*)/s).map((x) => x.trim()), m = /^(.*?[\s*&])(\w+)\s*(\[\w*\])?$/.exec(left), bare = !m || /^(int|long|char|float|double|bool|byte|unsigned|short)$/.test(m[2]) || /^\s*(const|unsigned)\s*$/.test(m[1]);
    out.push({ n: bare ? 'valeur ' + (k + 1) : m![2], t: ((bare ? left : m![1]) + (m?.[3] ? '*' : '')).replace(/\s+/g, ' ').replace(/ ?([*&])/g, '$1').trim(), ...(d ? { d } : {}) });
  }
  return out;
}
const PRINTS: Method[] = [{ name: 'print', ret: 'void', ps: [{ n: 'texte', t: 'String' }] }, { name: 'println', ret: 'void', ps: [{ n: 'texte', t: 'String' }] }];

/** The way of creating the object that suits most programs comes first: two settings or a little more. */
const rank = (c: Par[]) => {
  if (c.some((p) => p.d === undefined && /[*]/.test(p.t) && !/char|Stream|TwoWire|SPIClass/.test(p.t))) return 50;
  const n = c.filter((p) => p.d === undefined).length; return n >= 2 ? n : n ? 20 - n : 30; };

type Read = Cls & { base: string[]; hidden: string[]; empty: boolean; from: number };
/** defined: is the body of this function written somewhere? */
export function readApi(sources: string[], defined: (cls: string, name: string) => boolean = () => true): { classes: Read[]; names: string[] } {
  const classes: Read[] = [], names = new Set<string>(), enums = new Map<string, string>();
  const ready = new Map(sources.flatMap((s) => [...s.matchAll(/^\s*(?:extern|static)\s+(\w+)\s+(\w+)\s*;/gm)].map((m) => [m[1], m[2]] as const)));
  for (const [file, source] of sources.entries()) {
    // the comments, then the lines that only some boards read: the first choice is kept
    const text = source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, '').replace(/\\\r?\n/g, ' ');
    for (const m of text.matchAll(/^[ \t]*#define[ \t]+([A-Z][A-Z0-9_]{2,})[ \t]+[\w("'-]/gm)) names.add(m[1]);
    for (const m of text.matchAll(/\benum\s*(?:class\s+)?\w*\s*(?::\s*\w+\s*)?\{([^}]*)\}/g)) for (const x of m[1].split(',')) { const n = /^\s*(\w+)/.exec(x)?.[1]; if (n) names.add(n); }
    // what is inside #if … #endif gets a mark (the guard around the whole file does not count)
    const guard = /^\s*#\s*(?:ifndef\s+(\w+)|if\s+!\s*defined\s*\(?\s*(\w+)\)?)\s*\n\s*#\s*define\s+(\w+)/.exec(text) ? 1 : 0;
    let deep = 0;
    const code = text.split('\n').map((l) => {
      const m = /^\s*#\s*(\w+)/.exec(l);
      if (m) return (/^if/.test(m[1]) ? deep++ : m[1] === 'endif' && deep--), '';
      return deep > guard ? l.replace(/;|\{/g, String.fromCharCode(0xe000 + Math.min(deep - guard, 9)) + '$&') : l;
    }).join('\n');
    const spans: [string, number, number][] = [];
    for (const m of code.matchAll(/\b(?:class|struct)\s+(?:[A-Z_]+\s+)?(\w+)\s*(?:final\s*)?(?::\s*([^{;]*?))?[\ue000-\ue009]?\{/g)) {
      const name = m[1], base = [...(m[2] ?? '').matchAll(/public\s+(?:virtual\s+)?([\w:]+)/g)].map((x) => x[1]);
      let depth = 1, i = m.index! + m[0].length, from = i, body = '';
      for (; i < code.length && depth; i++) {
        if (code[i] === '{') { if (depth++ === 1) body += code.slice(from, i) + '\u0002;'; } else if (code[i] === '}') { if (--depth === 1) from = i + 1; else if (!depth) body += code.slice(from, i); }
      }
      if (spans.some(([, a, b]) => m.index! > a && m.index! < b)) continue; // a class inside another one
      spans.push([name, m.index!, i]);
      const level = /[\ue000-\ue009](?=\{$)/.exec(m[0])?.[0] ?? '\ue000', empty = /\)[^;{}]*=\s*0\s*[\ue000-\ue009]?;/.test(body), hidden: string[] = [];
      let open = m[0].startsWith('struct');
      const ctors: Par[][] = [];
      const methods: Method[] = [];
      for (const line of body.replace(/\b(public|private|protected)\s*:/g, ';@$1;').split(';')) {
        const odd = (/[\ue000-\ue009]/.exec(line)?.[0] ?? '') > level, inline = line.includes('\u0002'), s = line.replace(/[\ue000-\ue009\u0002]/g, '').replace(/\s+/g, ' ').trim();
        if (s[0] === '@') { open = s === '@public'; continue; }
        if (!open) { const h = /(\w+)\s*\(/.exec(s)?.[1]; if (h) hidden.push(h); }
        if (!open || !s) continue;
        const at = s.indexOf('(');
        if (at < 0 || /\b(operator|friend|typedef|return|using|template)\b/.test(s)) continue;
        let d = 0, end = at;
        for (; end < s.length; end++) if (s[end] === '(') d++; else if (s[end] === ')' && !--d) break;
        const head = s.slice(0, at).trim().replace(/^(?:(?:virtual|inline|static|explicit|constexpr|__attribute__) )+/, ''), ps = pars(s.slice(at + 1, end));
        const f = /^(.*?[\s*&])?(~?\w+)$/.exec(head);
        if (!f || f[2][0] === '~') continue;
        if (f[2] === name && !f[1]) { if (ctors.length < 8 && !ps.some((x) => x.t.includes(name))) ctors.push(ps); continue; }
        if (!f[1] || /^_|^(if|for|while|switch|defined)$/.test(f[2])) continue;
        const ret = f[1].trim(), same = methods.filter((x) => x.name === f[2]);
        if (same.some((x) => x.ps.length === ps.length) || same.length >= 3) continue;
        if (!inline && !defined(name, f[2])) continue;
        methods.push({ name: f[2], ret: ret.replace(/\s*([*&])/g, '$1'), ps, ...(odd ? { odd } : {}) });
      }
      if (!classes.some((c) => c.name === name)) classes.push({ name, ctors: ctors.length ? ctors.sort((a, b) => rank(a) - rank(b)) : [[]], methods, base, hidden, empty, from: file, ...(ready.get(name) ? { ready: ready.get(name) } : {}) });
    }
    for (const m of code.matchAll(/\b(typedef\s+)?enum\s*(class\s+)?(\w*)\s*(?::\s*\w+\s*)?\{\s*(\w+)[^}]*\}\s*(\w*)/g)) {
      const inside = spans.filter(([, a, b]) => m.index! > a && m.index! < b).pop()?.[0], type = m[1] ? m[5] || m[3] : m[3];
      if (type) enums.set(type, (inside ? inside + '::' : '') + (m[2] ? m[3] + '::' : '') + m[4]);
    }
  }
  for (const c of classes) for (const p of [...c.ctors.flat(), ...c.methods.flatMap((m) => m.ps)]) { const v = p.d === undefined && enums.get(p.t.replace(/^const |&$/g, '')); if (v) p.v = v; }
  return { classes, names: [...names].slice(0, 400) };
}

/** The headers of a library, the main one first. */
export function headersIn(dir: string, name: string): { main: string; files: string[] } | null {
  let props = '';
  try { props = fs.readFileSync(path.join(dir, 'library.properties'), 'utf8'); } catch { /* an old library */ }
  const root = fs.existsSync(path.join(dir, 'src')) ? path.join(dir, 'src') : dir, all = fs.readdirSync(root).filter((f) => /\.h(pp)?$/i.test(f));
  const said = /^includes=(.+)$/m.exec(props)?.[1].split(',').map((s) => s.trim()).filter((f) => fs.existsSync(path.join(root, f))) ?? [];
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), main = said[0] ?? all.find((f) => plain(f.replace(/\.h(pp)?$/i, '')) === plain(name)) ?? all.find((f) => plain(name).includes(plain(f.replace(/\.h(pp)?$/i, '')))) ?? all[0];
  if (!main) return null;
  return { main, files: [...new Set([main, ...said, ...all])].slice(0, 25).map((f) => path.join(root, f)) };
}
export function apiOf(lib: string, dir: string, dirs: string[] = []): LibApi | null {
  const h = headersIn(dir, lib);
  if (!h) return null;
  const read = (f: string) => { try { const s = fs.statSync(f); return s.size < 600_000 ? fs.readFileSync(f, 'utf8') : ''; } catch { return ''; } };
  // the bodies of the functions: some libraries announce functions that they never wrote
  let bodies = '';
  const walk = (d: string, deep: number) => { try { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (deep < 3 && !/^(examples|test|extras|docs?)$/i.test(e.name)) walk(f, deep + 1); } else if (/\.(cpp|hpp|h|cc|ino)$/i.test(e.name) && bodies.length < 3e6) bodies += read(f); } } catch { /* unreadable */ } };
  walk(dir, 0);
  bodies = bodies.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  const written = new Set([...bodies.matchAll(/\b(\w+)\s*(?:<[^<>;{}]*>)?\s*::\s*(\w+)\s*\(/g)].map((m) => m[1] + ':' + m[2])), any = new Set([...written].map((x) => x.split(':')[0]));
  const own = readApi(h.files.map(read), (c, n) => !any.has(c) || written.has(c + ':' + n)), all = [...own.classes];
  // what a class takes from another library (the screens of Adafruit_GFX)
  const outside = own.classes.flatMap((c) => c.base).filter((b) => !all.some((c) => c.name === b) && !/^(Print|Stream|TwoWire|Printable)$/.test(b));
  for (const b of new Set(outside)) for (const d of dirs) {
    const f = [path.join(d, 'src', b + '.h'), path.join(d, b + '.h')].find((x) => fs.existsSync(x));
    if (f) { all.push(...readApi([read(f)]).classes); break; }
  }
  const full = (c: (typeof all)[0], deep = 0): Method[] => {
    const out = [...c.methods];
    for (const b of deep < 5 ? c.base : []) {
      const p = all.find((x) => x.name === b), more = p ? full(p, deep + 1) : /^(Print|Stream)$/.test(b) ? PRINTS : [];
      for (const m of more) if (!out.some((x) => x.name === m.name) && !c.hidden.includes(m.name)) out.push(m);
    }
    return out;
  };
  // the files that the main one brings along
  const byMain = new Set<string>([path.basename(h.files[0])]);
  for (const f of byMain) { const x = h.files.find((y) => path.basename(y) === f); for (const m of x ? read(x).matchAll(/^\s*#\s*include\s*["<]([\w./-]+)[">]/gm) : []) byMain.add(path.basename(m[1])); }
  // « X.h » announces, « X.hpp » holds the code: the second one is needed
  const withCode = (f: string) => h.files.map((x) => path.basename(x)).find((x) => x === f.replace(/\.h$/, '.hpp')) ?? f;
  const used = new Set(own.classes.flatMap((c) => c.base));
  const classes = own.classes.filter((c) => !c.empty || c.ready).map((c) => ({ name: c.name, ctors: c.ctors, ...(c.from && !byMain.has(path.basename(h.files[c.from])) ? { header: withCode(path.basename(h.files[c.from])) } : {}), ...(c.ready ? { ready: c.ready } : {}), methods: full(c).filter((m) => !(m.name === 'write' && full(c).some((x) => x.name === 'print'))).slice(0, 80) }))
    .filter((c) => c.methods.length && !(used.has(c.name) && !c.ready && c.ctors.every((x) => !x.length))).sort((a, b) => Number(plainly(b.name) === plainly(lib)) - Number(plainly(a.name) === plainly(lib)));
  return classes.length ? { lib, header: h.main, classes: classes.slice(0, 12), names: own.names } : null;
}
const plainly = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
