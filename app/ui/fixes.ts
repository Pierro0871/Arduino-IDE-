/* « Erreurs réparées en un clic »: from the words of the compiler, the small change that repairs. Written from the real messages of the Uno and ESP32 compilers. */
export interface Fix { label: string; from: number; to: number; insert: string }
export interface Err { message: string; line: number; column: number }

/** How far two words are (letters changed, added, removed, or two swapped). */
export function far(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
export function nearest(word: string, names: Iterable<string>): string | undefined {
  const w = word.toLowerCase(), max = word.length < 4 ? 1 : word.length < 8 ? 2 : 3;
  let best: string | undefined, score = max + 0.35;
  for (const n of names) {
    if (n === word || Math.abs(n.length - word.length) > max) continue;
    const s = far(w, n.toLowerCase()) + (n.toLowerCase() === w ? 0 : 0.2) + (n[0] === word[0] ? 0 : 0.1);
    if (s < score) (score = s), (best = n);
  }
  return best;
}
/** The code of a line without its comment, and where it ends. */
const codeEnd = (l: string) => l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (x) => 'x'.repeat(x.length)).replace(/\/\/.*|\/\*.*?\*\/\s*$/, '').trimEnd().length;

export function fixOf(e: Err, text: string, names: Iterable<string>): Fix | null {
  const lines = text.split('\n'), at = (n: number) => lines.slice(0, n - 1).reduce((s, l) => s + l.length + 1, 0), row = lines[e.line - 1] ?? '', m = e.message;
  const pos = at(e.line) + Math.min(row.length, Math.max(0, e.column - 1)), word = /^\w+/.exec(text.slice(pos))?.[0] ?? '';
  const here = (label: string, from: number, to: number, insert: string): Fix => ({ label, from, to, insert });
  /** The end of the code just before the place of the error. */
  const before = () => { for (let n = e.line, first = true; n > 0; n--, first = false) { const k = codeEnd(first ? row.slice(0, Math.max(0, e.column - 1)) : lines[n - 1]); if (k) return { n, pos: at(n) + k, last: lines[n - 1].slice(0, k) }; } return null; };
  // « ,; » at the end of a #define or of an #include
  const define = /^\s*#\s*(define|include)\b.*?(;+)\s*$/.exec(row.slice(0, codeEnd(row)));
  if (define && /extra tokens|before ';'|expected primary/.test(m)) { const k = at(e.line) + row.slice(0, codeEnd(row)).lastIndexOf(';'); return here(`Enlever le point-virgule après #${define[1]}`, k, k + 1, ''); }
  if (/expected (?:'[,(=]'(?:, | or )?)*(?:'[^']+'(?:, | or ))*';' (?:before|at end)/.test(m) || /^expected '[,;]' or '[,;]' before/.test(m)) {
    if (/\bfor\s*\([^)]*$/.test(row.slice(0, e.column))) { const k = row.slice(0, e.column).lastIndexOf(','); return k < 0 ? null : here('Mettre un point-virgule dans le « for »', at(e.line) + k, at(e.line) + k + 1, ';'); }
    const b = /^\s*\S/.test(row.slice(0, e.column - 1)) && /[\w)\]"']/.test(row[e.column - 1] ?? '') && codeEnd(row) === e.column ? { pos: at(e.line) + codeEnd(row), n: e.line } : before();
    return b && here(`Ajouter le point-virgule ligne ${b.n}`, b.pos, b.pos, ';');
  }
  if (/expected '\)' before/.test(m)) {
    const b = before(), next = text.slice(b?.pos ?? pos).trimStart()[0];
    if (!b) return null;
    // two values that follow each other: a comma is missing, not a parenthesis
    if (/numeric constant|string constant|before '\w/.test(m) && /[\w"')]$/.test(b.last)) return here(`Ajouter une virgule ligne ${b.n}`, b.pos, b.pos, ',');
    return next === ';' || next === '{' ? here(`Fermer la parenthèse ligne ${b.n}`, b.pos, b.pos, ')') : null;
  }
  if (/expected '}' at end of input/.test(m)) {
    const lost = opened(text);
    if (lost) return here(`Fermer l’accolade ouverte ligne ${lost.line}`, lost.pos, lost.pos, lost.insert);
    return here('Ajouter l’accolade } à la fin', text.length, text.length, (text.endsWith('\n') ? '' : '\n') + '}\n');
  }
  if (/a function-definition is not allowed here/.test(m)) { const lost = opened(text); return lost && here(`Fermer l’accolade ouverte ligne ${lost.line}`, lost.pos, lost.pos, lost.insert); }
  if (/expected (?:unqualified-id|declaration) before '}'/.test(m) && text[pos] === '}') return here('Enlever cette accolade en trop', pos, pos + 1 + (text[pos + 1] === '\n' && row.trim() === '}' ? 1 : 0), '');
  if (/missing terminating " character/.test(m)) {
    const q = row.lastIndexOf('"'), tail = /\s*(\)*;?)\s*$/.exec(row)!, k = at(e.line) + tail.index;
    return q < 0 ? null : here('Fermer les guillemets', k, k, '"');
  }
  if (/stray '\\\d+'|extended character|stray '.' in program/.test(m)) {
    const bad: Record<string, string> = { '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '‘': "'", '’': "'", '；': ';', '，': ',', '（': '(', '）': ')', '\u00a0': ' ', '–': '-', '−': '-', '×': '*' };
    const now = row.replace(/[“”„«»‘’；，（）\u00a0–−×]/g, (c) => bad[c]);
    return now === row ? null : here('Remplacer les signes copiés d’un texte', at(e.line), at(e.line) + row.length, now);
  }
  if (/suggest parentheses around assignment/.test(m)) { const k = /(?<![=!<>+\-*/%&|^])=(?!=)/.exec(row); return k && here('Comparer avec == au lieu de =', at(e.line) + k.index, at(e.line) + k.index + 1, '=='); }
  if (/empty body/.test(m) && row[e.column - 1] === ';') return here('Enlever ce point-virgule', pos, pos + 1, '');
  if (/invalid conversion from 'const char\*' to 'char'/.test(m)) { const k = /"(.)"/.exec(row.slice(Math.max(0, e.column - 1))); return k && here(`Écrire '${k[1]}' avec des apostrophes`, at(e.line) + Math.max(0, e.column - 1) + k.index, at(e.line) + Math.max(0, e.column - 1) + k.index + 3, `'${k[1]}'`); }
  const unknown = /'(?:class |struct )?([\w:]+)' was not declared|has no member named '(\w+)'|'(\w+)' does not name a type|unknown type name '(\w+)'/.exec(m);
  if (unknown) {
    const w = unknown[1] ?? unknown[2] ?? unknown[3] ?? unknown[4], k = word === w ? pos : (() => { const i = new RegExp(`\\b${w}\\b`).exec(row); return i ? at(e.line) + i.index : -1; })();
    // the word found in the program or in Arduino is often better than the one of the compiler, which knows the hidden names too
    const said = /did you mean '(\w+)'/.exec(m)?.[1], own = nearest(w, names), good = unknown[2] ? nearest(w, ['println', 'print', 'begin', 'available', 'read', 'write', 'setCursor', 'clear', 'attach', 'display', ...(said ? [said] : [])]) ?? said : own ?? (said && !/^_|^SOC_|^CONFIG_/.test(said) ? said : undefined);
    if (k < 0) return null;
    if (good) return here(`Écrire « ${good} »`, k, k + w.length, good);
    // used like a variable that nobody made
    if (!unknown[2] && /^\s*\w+\s*=[^=]/.test(row) && row.trimStart().startsWith(w) && /^[a-z]/.test(w)) return here(`Créer la variable « ${w} »`, k, k, /=\s*-?\d+\s*;/.test(row) ? 'int ' : /=\s*"/.test(row) ? 'String ' : /=\s*-?\d*\.\d+/.test(row) ? 'float ' : 'auto ');
  }
  return null;
}
/** Two mistakes that compile without a word. */
export function traps(text: string): Err[] {
  const out: Err[] = [];
  text.split('\n').forEach((l, i) => {
    const code = l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (x) => 'x'.repeat(x.length)).replace(/\/\/.*/, '');
    const eq = /\b(?:if|while)\s*\(\s*[\w.[\]]+\s*(=)(?!=)\s*[\w.]+\s*\)/.exec(code), start = /^\s*(?:\}\s*else\s+)?if\s*\(/.exec(code);
    if (eq) out.push({ message: 'suggest parentheses around assignment', line: i + 1, column: eq.index + eq[0].indexOf('=') + 1 });
    if (!start) return;
    // the end of the condition
    let k = start[0].length;
    for (let open = 1; k < code.length && open; k++) open += code[k] === '(' ? 1 : code[k] === ')' ? -1 : 0;
    const end = /^\s*;\s*$/.exec(code.slice(k));
    if (end) out.push({ message: 'suggest braces around empty body', line: i + 1, column: k + end[0].indexOf(';') + 1 });
  });
  return out;
}
export const TRAP: Record<string, string> = {
  'suggest parentheses around assignment': 'Un seul = change la valeur au lieu de la comparer. Pour comparer, écris ==.',
  'suggest braces around empty body': 'Ce point-virgule finit le « if » tout de suite : la suite se fait toujours.',
};
/** The brace never closed, found by the indentation: the closing one goes at the level of its line. */
function opened(text: string): { line: number; pos: number; insert: string } | null {
  const lines = text.split('\n'), stack: { line: number; indent: number }[] = [];
  let pos = 0;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], code = l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*|\/\*.*?\*\//g, ''), indent = /^\s*/.exec(l)![0].length;
    // a new function at the edge while a brace is still open: it was closed one time too few
    if (stack.length && !indent && /^[A-Za-z_][\w<>:*& ]*\([^;]*\)\s*\{?\s*$/.test(code)) return { line: stack[0].line, pos, insert: '}\n' };
    for (const c of code) { if (c === '{') stack.push({ line: i + 1, indent }); else if (c === '}') stack.pop(); }
    pos += l.length + 1;
  }
  const s = stack[stack.length - 1];
  return s ? { line: s.line, pos: text.length, insert: (text.endsWith('\n') || !text ? '' : '\n') + ' '.repeat(s.indent) + '}\n' } : null;
}
