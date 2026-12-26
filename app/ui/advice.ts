/* « Conseils »: what works but could be better, each with its reason and, when it is safe, the corrected text. */
import type { SyntaxNode } from '@lezer/common';
import { plain } from './check';
import { look, target, type Files } from './lang';
import { apply, constant, extract, fresh, noDelay, sameNumbers, writes, type Change } from './refactor';
import { theWiring } from './smart';

export type Kind = 'oubli' | 'attente' | 'memoire' | 'inutile' | 'double' | 'clair';
export interface Advice { id: string; kind: Kind; file: string; line: number; title: string; why: string; fix?: { label: string; changes: Change[] } }
export const KINDS: Record<Kind, string> = { oubli: 'Oublis', attente: 'Attentes', memoire: 'Mémoire', inutile: 'Inutile', double: 'Répété', clair: 'Plus clair' };
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };

export function advise(files: Files): Advice[] {
  const out: Advice[] = [], w = theWiring(), all = Object.values(files).map(plain).join('\n');
  for (const [file, text] of Object.entries(files)) {
    if (!/\.(ino|cpp|c|h|hpp)$/i.test(file)) continue;
    const src = plain(text), seen = look(text), line = (p: number) => text.slice(0, p).split('\n').length, wholeLine = (n: { from: number; to: number }): Change => { const a = text.lastIndexOf('\n', n.from - 1) + 1, e = text.indexOf('\n', n.to); return text.slice(a, n.from).trim() || text.slice(n.to, e < 0 ? undefined : e).trim() ? { from: n.from, to: n.to, insert: '' } : { from: a, to: e < 0 ? text.length : e + 1, insert: '' }; };
    const add = (a: Omit<Advice, 'file' | 'line' | 'id'> & { at: number }) => void out.push({ id: `${a.kind}|${file}|${a.title}`, kind: a.kind, file, line: line(a.at), title: a.title, why: a.why, fix: a.fix });
    const fn = (name: string) => seen.decls.find((d) => d.name === name && d.node.name === 'FunctionDefinition' && !d.scope)?.node, setup = fn('setup'), loop = fn('loop'), inSetup = setup?.getChild('CompoundStatement');
    // ---- forgotten
    const serial = /\bSerial\s*\.\s*(print|println|write|printf|available|read)\b/.exec(src);
    if (serial && inSetup && !/\bSerial\s*\.\s*begin\b/.test(all)) add({ kind: 'oubli', at: serial.index, title: 'La liaison série n’est jamais ouverte', why: 'Sans Serial.begin() dans setup(), rien n’arrive dans le moniteur.', fix: { label: 'Ajouter Serial.begin()', changes: [{ from: inSetup.from + 1, to: inSetup.from + 1, insert: `\n  Serial.begin(${w.esp ? 115200 : 9600});` }] } });
    const ready = new Set([...all.matchAll(/\bpinMode\s*\(\s*(\w+)/g)].map((m) => m[1])), said = new Set<string>();
    // prepared in a loop, or by a calculation: which ones is not known
    const plainly = !/\bpinMode\s*\(\s*(?!\w+\s*,)/.test(all) && ![...ready].filter((x) => x !== 'LED_BUILTIN').some((x) => !/^(\d+|A\d+)$/.test(x) && (new RegExp(`\\bfor\\s*\\([^;]*\\b${x}\\s*[=:]`).test(all) || !new RegExp(`\\b${x}\\s*=|#define\\s+${x}\\b|\\b${x}\\s*,`).test(all)));
    if (plainly && inSetup) for (const m of src.matchAll(/\bdigitalWrite\s*\(\s*(\d+|[A-Z][A-Z0-9_]*|LED_BUILTIN)\s*,/g)) {
      if (ready.has(m[1]) || said.has(m[1])) continue;
      said.add(m[1]);
      add({ kind: 'oubli', at: m.index!, title: `La broche ${m[1]} n’est pas préparée`, why: 'Sans pinMode(…, OUTPUT), elle ne donne presque pas de courant : la LED reste très faible.', fix: { label: 'Ajouter pinMode()', changes: [{ from: inSetup.from + 1, to: inSetup.from + 1, insert: `\n  pinMode(${m[1]}, OUTPUT);` }] } });
    }
    for (const m of src.matchAll(/\battachInterrupt\s*\([^;]*?,\s*(\w+)\s*,/g)) {
      const f = fn(m[1]);
      if (f) for (const u of seen.uses) if (!u.field && u.from > f.from && u.to < f.to && writes(text, u.from, u.to)) {
        const d = target({ x: text }, 'x', u.from)?.decl;
        if (d && !d.scope && d.node.name === 'Declaration' && !/\bvolatile\b/.test(text.slice(d.node.from, d.from)) && !out.some((x) => x.title.includes(`« ${d.name} »`) && x.kind === 'oubli')) add({ kind: 'oubli', at: d.from, title: `« ${d.name} » change dans une interruption`, why: 'Sans « volatile », le reste du programme peut garder l’ancienne valeur.', fix: { label: 'Ajouter volatile', changes: [{ from: d.node.from, to: d.node.from, insert: 'volatile ' }] } });
      }
    }
    // ---- waiting
    if (loop) {
      const body = src.slice(loop.from, loop.to), waits = [...body.matchAll(/\bdelay\s*\(\s*(\w+)\s*\)/g)].map((m) => ({ at: loop.from + m.index!, ms: /^\d+$/.test(m[1]) ? Number(m[1]) : Number(new RegExp(`\\b${m[1]}\\b\\s*=?\\s*(\\d+)`).exec(all)?.[1] ?? 0) })), listens = /\bdigitalRead\s*\(|\.isPressed\s*\(|\.available\s*\(|\.handleClient\s*\(|\.connected\s*\(/.exec(body);
      const total = waits.reduce((n, x) => n + x.ms, 0);
      if (total >= 200 && listens) {
        const f = noDelay(text), what = /digitalRead|Pressed/.test(listens[0]) ? 'un appui court sur le bouton peut être raté' : /available/.test(listens[0]) ? 'ce qui arrive attend son tour' : 'la page met longtemps à répondre';
        add({ kind: 'attente', at: waits.sort((a, b) => b.ms - a.ms)[0].at, title: `loop() attend ${total >= 1000 ? String(Math.round(total / 100) / 10).replace('.', ',') + ' s' : total + ' ms'} sans rien faire`, why: `Pendant un delay(), la carte ne fait rien d’autre : ${what}.${typeof f === 'string' ? ' ' + f : ''}`, ...(typeof f === 'string' ? {} : { fix: { label: 'Compter avec millis()', changes: f.changes } }) });
      }
    }
    // ---- useless: made, and never read
    for (const d of seen.decls) {
      if (d.member || d.node.name !== 'Declaration' || /\bextern\b/.test(text.slice(d.node.from, d.from)) || /^[^=;]*\(/.test(text.slice(d.to, d.node.to))) continue;
      const head = text.slice(d.node.from, d.from), known = /\b(int|long|float|double|bool|boolean|byte|char|String|short|unsigned|u?int\d+_t|word)\b/.test(head);
      if (!known || (!d.scope && !/\.ino$/i.test(file) && Object.keys(files).length < 2)) continue;
      const near = d.scope ? seen.uses.filter((u) => u.name === d.name && !u.field && u.from !== d.from && u.from >= d.scope![0] && u.to <= d.scope![1]) : [], count = d.scope ? near.length : (all.match(new RegExp(`\\b${d.name}\\b`, 'g'))?.length ?? 1) - 1;
      const alone = kids(d.node).filter((x) => /^(Identifier|.*Declarator)$/.test(x.name)).length === 1, value = /=\s*([\s\S]*);$/.exec(text.slice(d.to, d.node.to))?.[1] ?? '';
      if (!count) add({ kind: 'inutile', at: d.from, title: `« ${d.name} » ne sert jamais`, why: d.scope ? 'Elle est créée, puis plus rien ne l’utilise.' : 'Elle prend de la place pour rien.', ...(alone && !/\(/.test(value) ? { fix: { label: 'Enlever cette ligne', changes: [wholeLine(d.node)] } } : {}) });
      // ---- memory: a pin or a setting that never changes
      else if (!d.scope && alone && value && !/\b(const|constexpr|volatile)\b/.test(head) && /^\s*(?:-?[\d.]+f?|A\d+|LED_BUILTIN)\s*$/.test(value) && /\b(int|long|float|byte|u?int\d+_t|short)\b/.test(head) && Object.keys(files).length < 6) {
        const same = Object.entries(files).flatMap(([, t]) => look(t).uses.filter((u) => u.name === d.name && !u.field && !(t === text && u.from === d.from)).map((u) => ({ t, u })));
        if (same.length && !same.some(({ t, u }) => writes(t, u.from, u.to) || /&\s*$/.test(t.slice(Math.max(0, u.from - 3), u.from)) || /^\s*[,)]/.test(t.slice(u.to)) && /\b(attach|scanf|get|put)\w*\s*\([^;]*$/.test(t.slice(Math.max(0, u.from - 60), u.from)) && !/\battach\s*\(\s*$/.test(t.slice(Math.max(0, u.from - 20), u.from)))) add({ kind: 'memoire', at: d.from, title: `« ${d.name} » ne change jamais`, why: 'Avec « const », elle ne prend plus de mémoire vive, et une erreur est signalée si on la change sans le vouloir.', fix: { label: 'Ajouter const', changes: [{ from: d.node.from, to: d.node.from, insert: 'const ' }] } });
      }
    }
    // texts kept twice, in the program and in the memory: only the small boards
    if (!w.esp) {
      const long = [...src.matchAll(/\bSerial\s*\.\s*print(?:ln)?\s*\(\s*("x{8,}")\s*\)/g)], bytes = long.reduce((n, m) => n + m[1].length - 1, 0);
      if (bytes >= 60) add({ kind: 'memoire', at: long[0].index!, title: `${bytes} octets de mémoire vive pris par des phrases`, why: `Une carte Uno n’en a que 2048. Avec F("…"), les ${long.length} phrases restent dans la mémoire du programme.`, fix: { label: 'Mettre F() partout', changes: long.flatMap((m) => { const a = m.index! + m[0].indexOf('"'); return [{ from: a, to: a, insert: 'F(' }, { from: a + m[1].length, to: a + m[1].length, insert: ')' }]; }) } });
    }
    // ---- the same pin number, again and again
    const done = new Set<string>();
    seen.tree.iterate({ enter: (r) => {
      if (r.name !== 'Number') return;
      const v = text.slice(r.from, r.to), call = /\b(pinMode|digitalWrite|digitalRead|analogWrite)\s*\(\s*$/.exec(src.slice(Math.max(0, r.from - 24), r.from));
      if (!call || done.has(v)) return;
      done.add(v);
      const n = sameNumbers(text, r.node).length, c = n >= 3 ? constant(text, r.from) : '';
      if (typeof c !== 'string') add({ kind: 'clair', at: r.from, title: `La broche ${v} est écrite ${n} fois`, why: 'Avec un nom, le programme se lit mieux, et changer de broche ne demande qu’une correction.', fix: { label: 'Lui donner un nom', changes: c.changes } });
    } });
    // ---- the same lines written several times
    const lists: SyntaxNode[][] = [];
    seen.tree.iterate({ enter: (r) => { if (r.name === 'CompoundStatement') lists.push(kids(r.node).filter((n) => /Statement$|^Declaration$|Loop$/.test(n.name))); } });
    const flat = lists.flatMap((l, k) => l.map((n, i) => ({ k, i, s: text.slice(n.from, n.to).replace(/\s+/g, ' ') }))), byText = new Map<string, typeof flat>();
    for (const x of flat) byText.set(x.s, [...(byText.get(x.s) ?? []), x]);
    let best: { len: number; at: { k: number; i: number }[]; size: number } | null = null;
    for (const group of byText.values()) for (let a = 0; a < group.length && group.length < 40; a++) {
      const hits: { k: number; i: number }[] = [group[a]];
      let len = 99;
      for (const y of group.slice(a + 1)) { let n = 0; while (lists[y.k][y.i + n] && lists[group[a].k][group[a].i + n] && text.slice(lists[y.k][y.i + n].from, lists[y.k][y.i + n].to).replace(/\s+/g, ' ') === text.slice(lists[group[a].k][group[a].i + n].from, lists[group[a].k][group[a].i + n].to).replace(/\s+/g, ' ') && !(y.k === group[a].k && y.i <= group[a].i + n)) n++; if (n >= 3) hits.push(y), (len = Math.min(len, n)); }
      if (hits.length < 2) continue;
      const clean = hits.filter((h, i) => !hits.slice(0, i).some((g) => g.k === h.k && h.i < g.i + len)), size = (clean.length - 1) * lists[hits[0].k].slice(hits[0].i, hits[0].i + len).reduce((n, x) => n + x.to - x.from, 0);
      if (clean.length > 1 && (!best || size > best.size)) best = { len, at: clean, size };
    }
    if (best) {
      const spans = best.at.map((h) => ({ from: lists[h.k][h.i].from, to: lists[h.k][h.i + best!.len - 1].to })), name = fresh(text, 'maFonction'), f = extract(text, spans[0].from, spans[0].to, name, /\.ino$/i.test(file)), ok = typeof f !== 'string' && new RegExp(`void ${name}\\(\\)`).test(f.changes.map((c) => c.insert).join('\n'));
      add({ kind: 'double', at: spans[1].from, title: `${best.len} instructions écrites ${spans.length} fois`, why: `Les mêmes que ligne ${line(spans[0].from)}. Dans une fonction, elles ne sont à corriger qu’une fois.`, ...(ok ? { fix: { label: 'En faire une fonction', changes: [...(f as { changes: Change[] }).changes, ...spans.slice(1).map((s) => ({ ...s, insert: `${name}();` }))].sort((a, b) => a.from - b.from) } } : {}) });
    }
  }
  const order: Kind[] = ['oubli', 'attente', 'memoire', 'inutile', 'double', 'clair'];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.line - b.line);
}
export { apply };
