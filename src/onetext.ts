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

/** A blocs.json with only an assembly: the program of the project is written in C++. */
export const isHand = (json: string) => /^\s*\{\s*"version":\s*1,\s*"hand":\s*true/.test(json);
