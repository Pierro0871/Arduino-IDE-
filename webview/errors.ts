/* Compiler messages in plain French. Known messages are explained; the others say where to look. */

export interface Explanation {
  text: string;
  line?: number; // line of the program where the compiler stopped (1-based)
}

const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/'([^']+)' was not declared in this scope/, (m) => `« ${m[1]} » n’existe pas : il est utilisé sans avoir été créé, ou son nom est mal écrit.`],
  [/expected ';' before/, () => 'Il manque un point-virgule ( ; ) à la fin de l’instruction : regarde juste avant la ligne indiquée.'],
  [/expected '\)' before|expected '\)'/, () => 'Il manque une parenthèse fermante ( ) ).'],
  [/expected '\}' at end of input/, () => 'Il manque une accolade fermante } : un bloc n’est pas refermé.'],
  [/expected '\{'/, () => 'Il manque une accolade ouvrante { après la condition ou le nom de la fonction.'],
  [/no matching function for call to '([^']+)'/, (m) => `La fonction « ${m[1]} » ne reçoit pas les bonnes valeurs : mauvais nombre ou mauvais type de paramètres.`],
  [/'([^']+)' does not name a type/, (m) => `« ${m[1]} » n’est pas un type connu : il faut peut-être inclure la bibliothèque correspondante.`],
  [/undefined reference to `([^']+)'/, (m) => `La fonction « ${m[1]} » est appelée, mais elle n’est jamais écrite.`],
  [/redefinition of '([^']+)'/, (m) => `« ${m[1]} » est défini deux fois : garde un seul des deux.`],
  [/'([^']+)' was not declared/, (m) => `« ${m[1]} » est inconnu : vérifie l’orthographe.`],
  [/stray '\\\d+' in program/, () => 'Un caractère étrange se trouve dans le programme. Vérifie la ligne indiquée.'],
  [/invalid conversion from/, () => 'Une valeur n’a pas le bon type pour l’endroit où elle est utilisée.'],
  [/expected unqualified-id|expected primary-expression/, () => 'Il manque une valeur ou un nom à cet endroit, ou il y a un signe en trop.'],
  [/has no member named '([^']+)'/, (m) => `L’objet n’a pas de fonction « ${m[1]} ».`],
];

export function explainError(message: string): Explanation {
  const lineM = /\.ino:(\d+):\d+:\s*(?:fatal )?error/.exec(message) ?? /:(\d+):\d+:\s*(?:fatal )?error/.exec(message);
  const line = lineM ? Number(lineM[1]) : undefined;
  for (const [re, f] of RULES) {
    const m = re.exec(message);
    if (m) return { text: f(m), line };
  }
  return {
    text: 'Le compilateur ne reconnaît pas cette ligne. Le message original, ci-dessous, indique l’endroit exact : c’est souvent la ligne juste avant.',
    line,
  };
}
