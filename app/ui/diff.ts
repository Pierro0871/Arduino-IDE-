/* What changed between two texts, line by line. */
/** Lines a0..a1 of the old text became lines b0..b1 of the new one (ends not included). */
export interface Hunk { a0: number; a1: number; b0: number; b1: number }
export function diff(a: string[], b: string[]): Hunk[] {
  let s = 0, ea = a.length, eb = b.length;
  while (s < ea && s < eb && a[s] === b[s]) s++;
  while (ea > s && eb > s && a[ea - 1] === b[eb - 1]) ea--, eb--;
  const n = ea - s, m = eb - s, out: Hunk[] = [];
  if (!n && !m) return out;
  // one side empty, or too long to compare: one single change
  if (!n || !m || n * m > 4e6) return [{ a0: s, a1: ea, b0: s, b1: eb }];
  // the longest common part
  const w = m + 1, L = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = a[s + i] === b[s + j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  let i = 0, j = 0, open: Hunk | undefined;
  while (i < n || j < m) {
    if (i < n && j < m && a[s + i] === b[s + j]) { if (open) out.push(open), (open = undefined); i++, j++; continue; }
    open ??= { a0: s + i, a1: s + i, b0: s + j, b1: s + j };
    if (j >= m || (i < n && L[(i + 1) * w + j] >= L[i * w + j + 1])) i++, open.a1++;
    else j++, open.b1++;
  }
  if (open) out.push(open);
  return out;
}
/** Where a line of the old text is now (from 1). */
export function moved(h: Hunk[], line: number): number {
  let shift = 0;
  for (const x of h) {
    if (line - 1 < x.a0) break;
    if (line - 1 < x.a1) return Math.min(x.b0 + (line - 1 - x.a0), Math.max(x.b0, x.b1 - 1)) + 1;
    shift = x.b1 - x.a1;
  }
  return line + shift;
}
/** Puts the old lines of this change back. */
export const undo = (a: string[], b: string[], h: Hunk) => [...b.slice(0, h.b0), ...a.slice(h.a0, h.a1), ...b.slice(h.b1)];

/** The program in one text, for the simulation: the project's own .h take the place of their #include, the other files follow. */
export function oneText(files: Record<string, string>, main: string): { text: string; at(line: number): { file: string; line: number } } {
  const out: string[] = [], from: [string, number][] = [], done = new Set<string>();
  const add = (f: string) => {
    done.add(f);
    files[f].split('\n').forEach((l, i) => {
      const inc = /^\s*#\s*include\s*"([^"]+)"/.exec(l)?.[1].replace(/^\.\//, '');
      if (inc !== undefined && files[inc] !== undefined) return done.has(inc) ? void (out.push(''), from.push([f, i + 1])) : add(inc);
      if (/^\s*#\s*pragma\s+once/.test(l)) l = '';
      out.push(l), from.push([f, i + 1]);
    });
  };
  if (files[main] !== undefined) add(main);
  const rest = Object.keys(files).filter((f) => f !== main && /\.(ino|cpp|c)$/i.test(f)).sort((a, b) => Number(/\.ino$/i.test(b)) - Number(/\.ino$/i.test(a)) || a.localeCompare(b));
  for (const f of rest) add(f);
  return { text: out.join('\n'), at: (line) => { const x = from[Math.max(0, Math.min(from.length - 1, line - 1))] ?? [main, 1]; return { file: x[0], line: x[1] }; } };
}

/* two projects */
export interface Other { name: string; files: Record<string, string> }
/** The main program of the other one is compared with this one's, whatever their names. */
export function pairs(other: Other, mine: Record<string, string>, main: string): { file: string; was: string; now: string; state: 'same' | 'changed' | 'other' | 'mine' }[] {
  const o = Object.fromEntries(Object.entries(other.files).map(([f, t]) => [f === other.name + '.ino' ? main : f, t]));
  return [...new Set([main, ...Object.keys(o), ...Object.keys(mine)])].filter((f) => o[f] !== undefined || mine[f] !== undefined).map((file) => ({ file, was: o[file] ?? '', now: mine[file] ?? '', state: o[file] === undefined ? 'mine' : mine[file] === undefined ? 'other' : o[file] === mine[file] ? 'same' : 'changed' }));
}
