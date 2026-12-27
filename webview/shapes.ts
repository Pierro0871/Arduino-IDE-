/* French → English by a list of texts: as they are, or by their shape (« %1 ligne%2 »). No page here: the main process of the app uses it too. */
const norm = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
/** Keys, sizes and decimals, wherever they are. */
const SMALL = (s: string) => s.replace(/\bMaj\+/g, 'Shift+').replace(/\bEntrée\b/g, 'Enter').replace(/\bÉchap\b/g, 'Esc').replace(/(\d)(?:,(\d+))?([\s\u00a0\u202f])(o|Ko|Mo|Go)(?![\p{L}])/gu, (_, a, d, sp, u) => a + (d ? '.' + d : '') + sp + ({ o: 'B', Ko: 'KB', Mo: 'MB', Go: 'GB' } as Record<string, string>)[u]);
export function dictionary(words: Record<string, string>) {
  const fixed = new Map<string, string>(), shapes: { re: RegExp; to: string; piece: string; weight: number }[] = [];
  const add = (fr: string, en: string) => {
    if (!/%\d/.test(fr)) return void (fixed.has(fr) || fixed.set(fr, en));
    const order: string[] = [], bits = fr.split(/(%\d)/), still = bits.filter((b) => !/^%\d$/.test(b));
    // a name between quotes holds no other quote
    const re = new RegExp('^' + bits.map((b, i) => (/^%\d$/.test(b) ? (order.push(b), bits[i - 1].endsWith('« ') && bits[i + 1].startsWith(' »') ? '([^«»]*?)' : /^ (sur|de) $/.test(still.join('')) ? '(\\d.*?)' : '(.*?)') : b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$', 's');
    shapes.push({ re, to: en.replace(/%\d/g, (x) => `%${order.indexOf(x) + 1}`), piece: still.reduce((a, b) => (b.length > a.length ? b : a), ''), weight: still.join('').length + (/^[A-ZÀ-Ý]/.test(fr) ? 100 : 0) }); // a whole sentence before its pieces
  };
  for (const [fr, en] of Object.entries(words)) {
    add(norm(fr), en);
    // « %1Vérifier »: the first piece is an icon, which is not text
    if (/^%1 ?[A-ZÀ-Ý]/.test(fr) && en.startsWith('%1')) { const less = (s: string) => s.replace(/^%1 ?/, '').replace(/%(\d)/g, (_, n) => `%${n - 1}`); add(norm(less(fr)), less(en)); }
  }
  shapes.sort((a, b) => b.weight - a.weight);
  const seen = new Map<string, string>();
  const small = SMALL;
  /** The English of a French text; the same text when it is unknown. `other`: another dictionary, asked for whole texts. */
  return function toEnglish(text: string, other: (s: string) => string = (s) => s, deep = 0): string {
    const s = norm(text);
    if (!/\p{L}/u.test(s)) return deep && /^-?\d+,\d+$/.test(s) ? s.replace(',', '.') : text;
    const was = seen.get(s);
    if (was !== undefined) return was;
    const find = (): string => {
      const whole = fixed.get(s) ?? other(s);
      if (whole !== s || fixed.has(s)) return whole;
      // « écran 16x2 » in the middle of a sentence
      const big = s[0].toUpperCase() + s.slice(1);
      if (deep && big !== s && fixed.has(big)) { const e = fixed.get(big)!; return /^[A-Z][a-z]/.test(e) ? e[0].toLowerCase() + e.slice(1) : e; }
      if (deep < 9) for (const p of shapes) {
        if (p.piece && !s.includes(p.piece)) continue;
        const m = p.re.exec(s);
        if (m) return p.to.replace(/%(\d)/g, (_, n) => { const x = m[Number(n)] ?? '', e = x && toEnglish(x, other, deep + 1); return e ? /^\s*/.exec(x)![0] + e.trim() + /\s*$/.exec(x)![0] : x; });
      }
      // « 🔎 Chercher », « Port : », « Fait. »
      const m = /^([^\p{L}\p{N}(«%°]*)(.*?)(\s*[:›▾.]?)$/su.exec(s);
      if (m && m[2] !== s && m[2]) { const e = fixed.get(m[2]) ?? other(m[2]); if (e !== m[2] || fixed.has(m[2])) return m[1] + e + m[3].replace(/^\s+:/, ':'); }
      return s.replace(/« ([^»]*?) »/g, '“$1”');
    };
    const e = small(find());
    const out = e === s ? text : e;
    if (seen.size > 5000) seen.clear();
    seen.set(s, out);
    return out;
  }
}
