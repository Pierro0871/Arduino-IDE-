/* A crash, seen in the program: what in this line can do it, and the change that avoids it. Rules written by hand; nothing is said when the line shows nothing. */
import type { SyntaxNode } from '@lezer/common';
import { functionsOf, look, type Files } from './lang';

export interface Cause { say: string; fix?: { label: string; file: string; edits: { from: number; to: number; insert: string }[] } }
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) o.push(c); return o; };
const up = (n: SyntaxNode | null, re: RegExp) => { for (; n; n = n.parent) if (re.test(n.name)) return n; return null; };
/** « 20 » or a constant written once: its number. */
function numberOf(files: Files, s: string): number | undefined {
  if (/^\d+$/.test(s)) return Number(s);
  if (!/^\w+$/.test(s)) return undefined;
  for (const t of Object.values(files)) { const m = new RegExp(`(?:#[ \\t]*define[ \\t]+${s}[ \\t]+|\\bconst(?:expr)?\\b[\\w \\t]*\\b${s}\\s*=\\s*)(\\d+)\\b`).exec(t); if (m) return Number(m[1]); }
  return undefined;
}
/** The arrays of the program: name → how many boxes. */
function arrays(files: Files): Map<string, { n: number; said: string }> {
  const out = new Map<string, { n: number; said: string }>();
  for (const t of Object.values(files)) for (const m of t.matchAll(/\b(?:int|long|float|double|bool|byte|char|short|word|String|unsigned|u?int(?:8|16|32)_t|CRGB)\s+(\w+)\s*\[\s*(\w*)\s*\]\s*(?:=\s*\{([^{}]*)\})?/g)) {
    const n = m[2] ? numberOf(files, m[2]) : m[3] ? m[3].split(',').filter((x) => x.trim()).length : undefined;
    if (n) out.set(m[1], { n, said: /^\d*$/.test(m[2]) ? String(n) : m[2] });
  }
  return out;
}
export function whyLine(files: Files, file: string, line: number, title: string): Cause | null {
  const text = files[file];
  if (text === undefined) return null;
  const rows = text.split('\n'), from = rows.slice(0, line - 1).reduce((a, r) => a + r.length + 1, 0), row = rows[line - 1];
  if (row === undefined) return null;
  const to = from + row.length, tree = look(text).tree, say = (n: SyntaxNode) => text.slice(n.from, n.to), here: SyntaxNode[] = [];
  tree.iterate({ from, to, enter: (r) => { if (r.from >= from && r.from < to) here.push(r.node); } });
  const pad = /^\s*/.exec(row)![0], first = from + pad.length, inFn = up(tree.resolveInner(first, 1), /^FunctionDefinition$/), fn = inFn ? functionsOf(text).filter((f) => f.pos >= inFn.from && f.pos <= inFn.to)[0]?.name : undefined;

  if (/Division/.test(title)) {
    for (const n of here) if (n.name === 'BinaryExpression') {
      const k = kids(n), op = say(k[1]), by = k[k.length - 1];
      if (!/^[/%]$/.test(op) || by.name === 'Number') continue;
      const what = say(by).replace(/^\((.*)\)$/s, '$1'), plain = /^[\w.]+$/.test(what);
      return { say: `Dans cette ligne, « ${what} » vaut 0 et sert de diviseur.`, fix: { label: 'Donner 0 au lieu de diviser par 0', file, edits: [{ from: n.from, to: n.to, insert: `(${plain ? what : `(${what})`} != 0 ? ${say(n)} : 0)` }] } };
    }
    return null;
  }
  if (/mémoire interdite|a été abîmée|mauvais endroit|s’est arrêté/.test(title)) {
    const list = arrays(files);
    for (const n of here) if (n.name === 'SubscriptExpression') {
      const m = /^(\w+)\s*\[([\s\S]*)\]$/.exec(say(n)), a = m && list.get(m[1]);
      if (!m || !a) continue;
      const i = m[2].trim();
      if (/^\d+$/.test(i)) { if (Number(i) < a.n) continue; return { say: `« ${m[1]} » a ${a.n} cases, numérotées de 0 à ${a.n - 1} : la case ${i} n’existe pas.` }; }
      // « for (int i = 0; i <= N; i++) »: one turn too many
      for (let f = up(n, /^ForStatement$/); f; f = up(f.parent, /^ForStatement$/)) {
        const c = new RegExp(`\\b${i.replace(/\W/g, '\\$&')}\\s*(<=)\\s*(\\w+)`).exec(text.slice(f.from, f.to)), end = c ? numberOf(files, c[2]) : undefined;
        if (c && end !== undefined && end >= a.n) { const p = f.from + c.index + c[0].indexOf('<='); return end === a.n ? { say: `La répétition va une case trop loin : « ${m[1]} » a ${a.n} cases, numérotées de 0 à ${a.n - 1}, mais « ${i} » monte jusqu’à ${end}.`, fix: { label: 'Remplacer <= par <', file, edits: [{ from: p, to: p + 2, insert: '<' }] } } : { say: `« ${m[1]} » a ${a.n} cases, mais « ${i} » monte jusqu’à ${end}.` }; }
      }
      if (!/^[\w.]+$/.test(i)) return { say: `« ${m[1]} » a ${a.n} cases, numérotées de 0 à ${a.n - 1}. Ici, « ${i} » est sorti de ces limites.` };
      const st = up(n, /^(ExpressionStatement)$/), safe = st && st.from === first && st.to <= to;
      return { say: `« ${m[1]} » a ${a.n} cases, numérotées de 0 à ${a.n - 1}. Ici, « ${i} » est sorti de ces limites.`, fix: safe ? { label: 'Vérifier le numéro avant', file, edits: [{ from: st.from, to: st.from, insert: `if (${i} >= 0 && ${i} < ${a.said}) ` }] } : undefined };
    }
    // « int *p = nullptr; », and nothing ever put in it
    const all = Object.values(files).join('\n');
    for (const n of here) if (n.name === 'Identifier') {
      const w = say(n), made = new RegExp(`\\b\\w+[ \\t]*\\*[ \\t]*${w}[ \\t]*(?:=[ \\t]*(?:nullptr|NULL|0)[ \\t]*)?;`).test(all), given = [...all.matchAll(new RegExp(`(?<![\\w.])(\\*?)[ \\t]*${w}[ \\t]*=(?!=)(?![ \\t]*(?:nullptr|NULL|0[ \\t]*;))`, 'g'))].length;
      if (made && !given) return { say: `« ${w} » est un pointeur vide : aucune ligne du programme ne lui donne une adresse. Donne-lui-en une (${w} = &variable;) avant de t’en servir.` };
    }
    for (const n of here) if (n.name === 'FieldExpression') {
      const m = /^(\w+)\s*(->|\.)\s*(\w+)$/.exec(say(n));
      if (!m) continue;
      if (m[2] === '->') { const st = up(n, /^(ExpressionStatement)$/), safe = st && st.from === first && st.to <= to; return { say: `« ${m[1]} » est vide (nullptr) : il ne désigne aucun objet.`, fix: safe ? { label: 'Ne le faire que s’il existe', file, edits: [{ from: st.from, to: st.from, insert: `if (${m[1]}) ` }] } : undefined }; }
      const made = new RegExp(`^[ \\t]*[A-Z]\\w*(?:<[^>\\n]*>)?[ \\t]+${m[1]}\\b`, 'm').test(all), ready = new RegExp(`\\b${m[1]}\\s*\\.\\s*(begin|init|attach|setup|start)\\b`).test(all);
      if (made && !ready && !/^(begin|init|attach|setup|start)$/.test(m[3])) return { say: `« ${m[1]} » est utilisé, mais son démarrage (${m[1]}.begin() ou ${m[1]}.init()) n’est écrit nulle part. Ajoute-le dans setup().` };
    }
    return null;
  }
  if (/pile est pleine/.test(title) && inFn) {
    const body = kids(inFn).find((c) => c.name === 'CompoundStatement');
    if (fn && body && new RegExp(`(?<![\\w.])${fn}\\s*\\(`).test(text.slice(body.from, body.to))) return { say: `La fonction « ${fn} » s’appelle elle-même. Il lui faut un « if » qui l’arrête avant.` };
    for (const m of text.slice(inFn.from, inFn.to).matchAll(/(^|[;{}]\s*)((?:const\s+)?(?:int|long|float|double|bool|byte|char|short|word|u?int(?:8|16|32)_t|uint8_t)\s+(\w+)\s*\[\s*(\w+)\s*\])/gm)) {
      const n = numberOf(files, m[4]), p = inFn.from + m.index! + m[1].length;
      if (n && n >= 512) return { say: `Le tableau « ${m[3]} » (${n} cases) est créé dans la fonction : il prend presque toute la pile.`, fix: { label: 'Le sortir de la pile (static)', file, edits: [{ from: p, to: p, insert: 'static ' }] } };
    }
    return null;
  }
  if (/resté bloqué/.test(title)) {
    for (let l: SyntaxNode | null = up(tree.resolveInner(first, 1), /^(WhileStatement|ForStatement|DoStatement)$/); l; l = up(l!.parent, /^(WhileStatement|ForStatement|DoStatement)$/)) {
      const t = say(l), body = kids(l).find((c) => c.name === 'CompoundStatement');
      if (/\b(delay|yield|vTaskDelay|esp_task_wdt_reset)\s*\(/.test(t)) continue;
      const at: number = l.from, last: SyntaxNode | null = l.lastChild, what = l.name === 'ForStatement' ? 'for' : 'while';
      if (!body) { const e = last!; return { say: `Cette boucle « ${what} » attend sans jamais laisser la carte respirer.`, fix: say(e) === ';' ? { label: 'Ajouter delay(1) dans la boucle', file, edits: [{ from: e.from, to: e.to, insert: ' delay(1);' }] } : undefined }; }
      const in1 = /^\s*/.exec(rows[text.slice(0, at).split('\n').length - 1])![0], many = say(body).includes('\n');
      return { say: `Cette boucle « ${what} » tourne sans jamais laisser la carte respirer.`, fix: { label: 'Ajouter delay(1) dans la boucle', file, edits: [{ from: body.to - 1, to: body.to - 1, insert: many ? `  delay(1);\n${in1}` : ' delay(1); ' }] } };
    }
    return null;
  }
  if (/interruption/.test(title) && inFn && fn) {
    const attached = Object.values(files).some((t) => new RegExp(`attachInterrupt\\s*\\([^;]*\\b${fn}\\b`).test(t)), body = text.slice(inFn.from, inFn.to);
    if (!attached) return null;
    if (/trop lente/.test(title) && !/IRAM_ATTR/.test(body)) { const p = inFn.from + body.search(new RegExp(`\\b${fn}\\b`)); return { say: `« ${fn} » est appelée par une interruption, mais elle n’est pas dans la mémoire rapide.`, fix: { label: 'Ajouter IRAM_ATTR', file, edits: [{ from: p, to: p, insert: 'IRAM_ATTR ' }] } }; }
    const slow = /\b(delay|Serial\d?\s*\.\s*\w+|\w+\s*\.\s*(?:print|println|display|show))\s*\(/.exec(body)?.[1];
    return slow ? { say: `« ${fn} » est appelée par une interruption et utilise « ${slow.replace(/\s/g, '')} », trop lent ici. Change seulement une variable, et fais le reste dans loop().` } : null;
  }
  return null;
}
