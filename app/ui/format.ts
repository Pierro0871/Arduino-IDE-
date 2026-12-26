/* The shape of a program: shifts from the braces, one space where it helps to read. Never a letter changed, only the blanks. */
const HIDE = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/.*|\/\*.*?(?:\*\/|$)/g;
/** The texts and the comments, set aside while the rest is worked on. */
function aside(line: string): [string, (s: string) => string] {
  const kept: string[] = [];
  return [line.replace(HIDE, (x) => (kept.push(x), `\u0001${kept.length - 1}\u0002`)), (s) => s.replace(/\u0001(\d+)\u0002/g, (_, n) => kept[Number(n)])];
}
/** One line, without its shift. */
export function spaces(line: string): string {
  if (/^\s*#/.test(line) || /\bR"/.test(line)) return line;
  const lead = /^\s*/.exec(line)![0], [bare, back] = aside(line.slice(lead.length));
  let s = bare;
  if (/\boperator\b/.test(s)) return line;
  s = s.replace(/\b(if|for|while|switch|catch)\s*\(/g, '$1 (').replace(/\)\s*\{/g, ') {').replace(/\b(else|do|try)\s*\{/g, '$1 {').replace(/\}\s*(else|while|catch)\b/g, '} $1');
  s = s.replace(/\s*,\s*(?=\S)/g, ', ').replace(/;(?=[^\s;)\u0001])/g, '; ').replace(/;(?=\u0001)/g, '; ').replace(/[ \t]+;/g, ';').replace(/\([ \t]+(?=\S)/g, '(').replace(/(\S)[ \t]+\)/g, (x, a) => (a === ';' ? x : a + ')'));
  s = s.replace(/(?<=[\w)\]\u0002])\s*(<<=|>>=|==|!=|<=(?!>)|>=|&&|\|\||\+=|-=|\*=|\/=|%=|\|=|\^=|&=)\s*(?=\S)/g, (_x, o) => (o === '&&' ? ' && ' : ` ${o} `));
  s = s.replace(/(?<=[\w)\]\u0002])\s*=(?!=)\s*(?=[^=\s\])])/g, ' = ');
  // between two values, and only where it cannot be a pointer, a sign or a template
  const math = /(=|\breturn\b|[(,<>+\-*/%]\s*)/.test(s) && /[=(]|\breturn\b/.test(s);
  if (math) {
    let at = s.search(/ = |\breturn\b|\(| (?:[-+*/%|&^]|<<|>>)= /);
    if (at >= 0) {
      const head = s.slice(0, at), tail = s.slice(at);
      // « void f(int*p) »: a list of parameters is left alone
      if (!/^\s*(?:(?:static|const|inline|virtual|unsigned|volatile)\s+)*[A-Za-z_]\w*[\s*&]+[\w:~]+$/.test(head) || / = |return/.test(tail.slice(0, 7))) {
        s = head + tail.replace(/(?<=[\w)\]])(?<!\b\d[\d.]*[eE])\s*([+/%])(?![+=/*])\s*(?=[\w(])/g, ' $1 ').replace(/(?<=[\w)\]])(?<!\b\d[\d.]*[eE])(?<!\breturn)[ \t]*-(?![-=>])[ \t]*(?=[\w(])/g, (x, i: number, all: string) => (/^\s+-$/.test(x) && /[,(=]\s*$/.test(all.slice(0, i)) ? x : ' - ')).replace(/(?<=[\d)\]]|\b[a-z_]\w*)(?<!\b(?:int|char|float|double|long|short|bool|byte|void|const|unsigned|auto|return|u?int\d+_t|struct|size_t)|_t)[ \t]*\*(?![*=/])[ \t]*(?=[\w(])/g, (x, i: number, all: string) => (/\(\s*\w+$/.test(all.slice(0, i)) && /^\s*\*\s*$/.test(x) && /^\w+\s*[,)]/.test(all.slice(i + x.length)) && /^\s*\w+\s+\*?\w+\(/.test(all) ? x : ' * '));
      }
    }
  }
  if (/\b(?:if|while|for) \(/.test(s) && !/::|\w<\w+>/.test(s)) s = s.replace(/(?<=[\w)\]])\s*(?<![<>-])([<>])(?![<>=])\s*(?=[\w(-])/g, ' $1 ');
  s = s.replace(/^(case [^:?]+|default):(?=[^:\s])/, '$1: ');
  s = s.replace(/(\S)[ \t]{2,}(?=\S)/g, (x, a) => (a === '\u0002' ? x : a + ' ')).trimEnd();
  // a comment at the end keeps its distance
  s = s.replace(/(\S)(?=\u0001\d+\u0002$)/, (x) => (/\/\/|\/\*/.test(back(bare.slice(-4))) || /\u0001\d+\u0002$/.test(s) && /^\/[/*]/.test(back(/\u0001\d+\u0002$/.exec(s)![0])) ? x + ' ' : x));
  const out = lead + back(s);
  // only blanks may change: anything else, and the line stays as it was typed
  return out.replace(/\s/g, '') === line.replace(/\s/g, '') ? out : line;
}
/** Is the order of this line the next line: « if (x) » alone. */
const alone = (bare: string) => /^(?:\}?\s*else\s+)?(?:if|for|while)\b.*\)$|^\}?\s*else$|^do$/.test(bare) && (bare.match(/\(/g)?.length ?? 0) === (bare.match(/\)/g)?.length ?? 0) && !/^\}\s*while\b/.test(bare);
/** Puts the shifts right, from the braces. Text in quotes, comments and lines with # are left alone. */
export function tidy(text: string, pretty = true): string {
  let depth = 0, comment = false, paren = 0, hang = 0;
  return text.split('\n').map((raw) => {
    const l0 = raw.trim();
    if (comment) { if (l0.includes('*/')) comment = false; return raw.trimEnd(); }
    if (l0.startsWith('/*') && !l0.includes('*/')) { comment = true; return '  '.repeat(depth + hang) + l0; }
    if (l0.startsWith('#')) return l0;
    const l = pretty ? spaces(l0) : l0, bare = l.replace(HIDE, '').trim();
    const lead = /^[})\]]+/.exec(bare)?.[0].replace(/[^}]/g, '').length ?? 0, label = /^(public|private|protected)\s*:/.test(bare);
    const at = Math.max(0, depth - lead) + (paren > 0 && !lead ? 2 : 0) + (bare.startsWith('{') ? 0 : hang) - (label && depth ? 1 : 0);
    if (/\/\*(?!.*\*\/)/.test(l.replace(/"(?:\\.|[^"\\])*"/g, ''))) comment = true;
    depth = Math.max(0, depth + (bare.match(/\{/g)?.length ?? 0) - (bare.match(/\}/g)?.length ?? 0));
    paren = Math.max(0, paren + (bare.match(/\(/g)?.length ?? 0) - (bare.match(/\)/g)?.length ?? 0));
    if (bare) hang = !paren && alone(bare) ? hang + 1 : paren ? hang : 0;
    return l ? '  '.repeat(Math.max(0, at)) + l : '';
  }).join('\n');
}
/** Pasted lines, set at the level of the place where they go. */
export function pasted(text: string, level: string): string {
  let s = text.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').replace(/\u00a0/g, ' ');
  // copied from a web page: line numbers, curly quotes
  const n = s.split('\n').filter((l) => l.trim());
  if (n.length > 2 && n.every((l, i) => { const m = /^\s*(\d+)[.:)]?(?:\s|$)/.exec(l); return m && Number(m[1]) === Number(/\d+/.exec(n[0])![0]) + i; })) s = s.replace(/^\s*\d+[.:)]? ?/gm, '');
  if (/[“”]/.test(s) && !/"/.test(s)) s = s.replace(/[“”]/g, '"').replace(/[‘’](?=.?.[‘’])|(?<=[‘'].{1,2})[‘’]/g, "'");
  const t = tidy(s).split('\n');
  const least = Math.min(...t.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
  return t.map((l, i) => (l.trim() ? (i ? level : '') + l.slice(Number.isFinite(least) ? least : 0) : '')).join('\n');
}
