/* Compiler messages in plain French. Known messages are explained, with a small « avant / après » example; the others say where to look. */

export interface Explanation {
  text: string;
  line?: number; // line of the program where the compiler stopped (1-based)
  before?: string; // a tiny example of the mistake…
  after?: string; // … and the same, repaired
  tip?: string; // what to do in the blocks
}

type Rule = [RegExp, (m: RegExpMatchArray) => string, string?, string?, string?];
/** « void digitalWrite(uint8_t, uint8_t) » → « digitalWrite » */
const fn = (sig: string) => (/([\w:~]+)\s*\(/.exec(sig)?.[1] ?? sig).replace(/^.*::/, '');
/** C++ types in plain words */
const ty = (t: string) =>
  /char\s*\[|char\s*\*|const char/.test(t) ? 'texte entre guillemets' : /String/.test(t) ? 'texte (String)' : /float|double/.test(t) ? 'nombre à virgule' : /bool/.test(t) ? 'vrai / faux' : /long|int|byte|uint|short/.test(t) ? 'nombre entier' : t;
const CODE_BLOCK = 'Si l’erreur est dans un bloc « code C++ » que tu as tapé, corrige-le ; sinon, signale-le (Aide › Signaler un problème).';
const RULES: Rule[] = [
  // libraries and memory first: they hide the other messages
  [/([\w.]+)\.h(?:pp)?: No such file or directory/, (m) => `Il manque la bibliothèque « ${m[1]} » sur l’ordinateur.`, undefined, undefined, 'Ouvre « Bibliothèques Arduino », cherche son nom et installe-la, puis relance.'],
  [/data section exceeds available space|not enough memory|section `\.data' will not fit|region `data' overflowed|not within region `data'/i, () => 'La mémoire vive (RAM) de la carte est pleine : trop de textes, de listes, ou un écran qui garde son image en mémoire.', undefined, undefined, 'Raccourcis les textes et les listes, enlève des sprites, ou prends une carte Mega. La jauge « Mémoire » (barre du bas) montre ce qui prend de la place.'],
  [/text section exceeds available space|sketch too big|region `text' overflowed/i, () => 'Le programme est trop gros pour la carte.', undefined, undefined, 'Enlève des dessins, des polices ou des animations qui ne servent pas, ou prends une carte Mega.'],
  [/'([^']+)' was not declared in this scope/, (m) => `« ${m[1]} » n’existe pas à cet endroit : il est utilisé sans avoir été créé, ou son nom est mal écrit (majuscules comprises).`, 'Serial.println(temperatur);', 'float temperature = 21.5;\nSerial.println(temperature);', 'Dans les blocs : vérifie que la variable est bien créée (Variables) et que le nom est le même partout.'],
  [/'else' without a previous 'if'/, () => 'Un « sinon » (else) n’a pas de « si » juste avant : souvent un point-virgule ou une accolade en trop.', 'if (x > 5);\n  allumer();\nelse\n  eteindre();', 'if (x > 5) {\n  allumer();\n} else {\n  eteindre();\n}'],
  [/expected ';' before/, () => 'Il manque un point-virgule ( ; ) à la fin d’une instruction : regarde la ligne juste avant celle indiquée.', 'delay(500)\ndigitalWrite(13, LOW);', 'delay(500);\ndigitalWrite(13, LOW);'],
  [/expected '\)' before|expected '\)'/, () => 'Il manque une parenthèse fermante « ) ».', 'if ((a > 2) {', 'if ((a > 2)) {'],
  [/expected '\}' at end of input/, () => 'Il manque une accolade fermante « } » : un bloc de code n’est pas refermé (souvent à la fin d’une fonction).', 'void loop() {\n  delay(100);\n', 'void loop() {\n  delay(100);\n}'],
  [/expected declaration before '\}' token/, () => 'Il y a une accolade fermante « } » en trop.', 'void loop() {\n}\n}', 'void loop() {\n}'],
  [/expected '\{'/, () => 'Il manque une accolade ouvrante « { » après la condition ou le nom de la fonction.'],
  [/missing terminating " character|missing terminating ' character/, () => 'Un texte n’est pas fermé : il manque un guillemet « " » à la fin.', 'Serial.println("Bonjour);', 'Serial.println("Bonjour");'],
  [/a function-definition is not allowed here/, () => 'Une fonction est écrite à l’intérieur d’une autre : il manque sans doute une « } » avant elle.', 'void loop() {\n  delay(1);\nvoid clignoter() { }', 'void loop() {\n  delay(1);\n}\nvoid clignoter() { }'],
  [/too few arguments to function '([^']+)'|too few arguments/, (m) => `La fonction${m[1] ? ` « ${fn(m[1])} »` : ''} reçoit trop peu de valeurs.`, 'digitalWrite(13);', 'digitalWrite(13, HIGH);'],
  [/too many arguments to function '([^']+)'|too many arguments/, (m) => `La fonction${m[1] ? ` « ${fn(m[1])} »` : ''} reçoit trop de valeurs.`, 'delay(100, 200);', 'delay(100);'],
  [/no matching function for call to '([^']+)'/, (m) => `La fonction « ${fn(m[1])} » ne reçoit pas les bonnes valeurs : mauvais nombre ou mauvais type.`],
  [/lvalue required as left operand of assignment/, () => 'On essaie de ranger une valeur dans quelque chose qui n’est pas une variable. Pour comparer, il faut « == » et non « = ».', 'if (5 = x) {', 'if (x == 5) {'],
  [/invalid operands of types '([^']+)' and '([^']+)'/, (m) => `On ne peut pas faire ce calcul entre un « ${ty(m[1])} » et un « ${ty(m[2])} » : par exemple coller deux textes avec « + » sans String().`, '"Temp : " + "C"', 'String("Temp : ") + "C"'],
  [/cannot convert '([^']+)' to '([^']+)'/, (m) => `Une valeur « ${ty(m[1])} » est utilisée là où il faut un « ${ty(m[2])} » (par exemple un texte à la place d’un nombre).`, undefined, undefined, 'Dans les blocs : utilise « convertir en nombre » ou « créer un texte avec ».'],
  [/invalid conversion from '([^']+)' to '([^']+)'/, (m) => `Une valeur « ${ty(m[1])} » n’a pas le bon type ; il faut un « ${ty(m[2])} ».`],
  [/jump to case label|crosses initialization/, () => 'Dans un « switch », une variable est créée dans un « case » sans accolades.', 'case 1:\n  int n = 2;\n  break;', 'case 1: {\n  int n = 2;\n  break;\n}'],
  [/'([^']+)' does not name a type/, (m) => `« ${m[1]} » n’est pas un type connu : il manque peut-être la bibliothèque, ou une instruction est écrite en dehors de toute fonction.`, 'digitalWrite(13, HIGH);\nvoid setup() { }', 'void setup() {\n  digitalWrite(13, HIGH);\n}'],
  [/undefined reference to `([^'`]+)'/, (m) => `La fonction « ${fn(m[1])} » est appelée, mais elle n’est écrite nulle part.`, undefined, undefined, 'Dans les blocs : un bloc « appeler » vise une fonction supprimée ou renommée.'],
  [/multiple definition of `([^'`]+)'/, (m) => `« ${m[1]} » est écrit deux fois dans le projet.`],
  [/redefinition of '([^']+)'/, (m) => `« ${m[1]} » est défini deux fois : garde un seul des deux.`, 'int vitesse = 1;\nint vitesse = 2;', 'int vitesse = 1;\nvitesse = 2;'],
  [/conflicting declaration '([^']+)'/, (m) => `« ${m[1]} » est déclaré deux fois avec des types différents.`],
  [/has no member named '([^']+)'/, (m) => `Cet objet n’a pas de fonction ou de champ « ${m[1]} » : nom mal écrit, ou mauvaise bibliothèque.`, 'Serial.printLn("ok");', 'Serial.println("ok");'],
  [/stray '\\(\d+)' in program|stray '[^']+' in program/, () => 'Un caractère invisible ou étrange s’est glissé dans le code (souvent un copier-coller depuis le web : guillemets « courbes », espace spécial).', 'Serial.println(“ok”);', 'Serial.println("ok");'],
  [/expected unqualified-id|expected primary-expression/, () => 'Il manque une valeur ou un nom à cet endroit, ou il y a un signe en trop (une virgule, une parenthèse…).', 'int x = ;', 'int x = 0;'],
  [/'([^']+)' was not declared/, (m) => `« ${m[1]} » est inconnu : vérifie l’orthographe et les majuscules.`],
  [/division by zero/, () => 'Une division par zéro : le résultat n’existe pas.', 'moyenne = total / 0;', 'if (n > 0) moyenne = total / n;'],
  [/large integer implicitly truncated|overflow in (implicit constant conversion|conversion)/, () => 'Un nombre est trop grand pour la variable qui le reçoit (un « int » de l’Uno va de −32768 à 32767).', 'int duree = 60000;', 'long duree = 60000;'],
];

export function explainError(message: string): Explanation {
  const lineM = /\.ino:(\d+):\d+:\s*(?:fatal )?error/.exec(message) ?? /:(\d+):\d+:\s*(?:fatal )?error/.exec(message);
  const line = lineM ? Number(lineM[1]) : undefined;
  // the first « error: » line is the real cause: explain it first
  const first = /(?:fatal )?error: (.*)/.exec(message)?.[1] ?? message;
  for (const text of [first, message])
    for (const [re, f, before, after, tip] of RULES) {
      const m = re.exec(text);
      if (m) return { text: f(m), line, before, after, tip };
    }
  return {
    text: 'Le compilateur ne reconnaît pas cette ligne. C’est souvent la ligne juste avant celle indiquée qui est fautive.',
    line,
    tip: CODE_BLOCK,
  };
}
