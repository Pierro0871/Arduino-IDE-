/* What a line of C++ does, in plain French (for the bubble over the code and « Que fait ce bloc ? »). */

const R: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^#include\s*<([\w.]+)>/, (m) => `Utilise la bibliothèque « ${m[1]} » : du code tout prêt pour un composant ou une fonction.`],
  [/^#define\s+(\w+)\s+(.+)/, (m) => `Donne le nom ${m[1]} à la valeur ${m[2]} : le programme est plus facile à lire.`],
  [/^\/\//, () => 'Un commentaire : une phrase pour les humains, la carte l’ignore.'],
  [/^void setup\(\)/, () => '« au démarrage » : ce qui suit se fait une seule fois, quand la carte s’allume.'],
  [/^void loop\(\)/, () => '« répéter indéfiniment » : ce qui suit recommence sans arrêt.'],
  [/^(?:void|int|float|bool|String|uint8_t|uint16_t|long|unsigned long|double|char)\s+(\w+)\((.*)\)\s*\{?$/, (m) => `Une fonction nommée ${m[1]} : un groupe d’instructions qu’on peut lancer par son nom${m[2] ? ` (elle reçoit : ${m[2]})` : ''}.`],
  [/^const\s+\w+\s+(\w+)(\[.*\])?.*PROGMEM/, (m) => `Un tableau de données (${m[1]}) rangé dans la mémoire flash, qui est grande, pour garder la petite mémoire vive libre.`],
  [/^const\s+(?:uint8_t|int|float|char\s*\*)\s+(\w+)\s*=\s*([^;]+);/, (m) => `Une constante : ${m[1]} vaut toujours ${m[2]}.`],
  [/^(?:float|int|long|bool|String|uint8_t|uint16_t|unsigned long)\s+(\w+)\s*=\s*([^;]+);/, (m) => `Crée la variable ${m[1]} (une case de mémoire) et y met ${m[2]}.`],
  [/^(?:float|int|long|bool|String|uint8_t|uint16_t|unsigned long)\s+(\w+)(\[\d+\])?;/, (m) => `Crée ${m[2] ? 'la liste' : 'la variable'} ${m[1]}${m[2] ? ` de ${m[2].slice(1, -1)} cases` : ''}.`],
  [/pinMode\((\w+),\s*OUTPUT\)/, (m) => `Règle la broche ${m[1]} en sortie : la carte va pouvoir y envoyer du courant.`],
  [/pinMode\((\w+),\s*INPUT_PULLUP\)/, (m) => `Règle la broche ${m[1]} en entrée avec une résistance interne vers le 5V : elle lit HIGH au repos, LOW quand on appuie.`],
  [/pinMode\((\w+),\s*INPUT\)/, (m) => `Règle la broche ${m[1]} en entrée : la carte va y lire une tension.`],
  [/digitalWrite\((\w+),\s*HIGH\)/, (m) => `Met la broche ${m[1]} à 5 V (allumé).`],
  [/digitalWrite\((\w+),\s*LOW\)/, (m) => `Met la broche ${m[1]} à 0 V (éteint).`],
  [/analogWrite\((\w+),\s*([^)]+)\)/, (m) => `Envoie un signal « PWM » sur la broche ${m[1]} : allumé une partie du temps (${m[2]} sur 255), pour régler une lumière ou une vitesse.`],
  [/digitalRead\((\w+)\)/, (m) => `Lit la broche ${m[1]} : HIGH (5 V) ou LOW (0 V).`],
  [/analogRead\((\w+)\)/, (m) => `Mesure la tension sur ${m[1]} : un nombre de 0 (0 V) à 1023 (5 V).`],
  [/^(?:delay|attendre)\((\d+)\)/, (m) => `Attend ${m[1]} millisecondes (${Number(m[1]) >= 1000 ? Number(m[1]) / 1000 + ' s' : m[1] + ' ms'}) avant de continuer.`],
  [/^(?:delay|attendre)\(/, () => 'Attend un moment avant de continuer.'],
  [/tone\((\w+),\s*([^,]+),\s*([^)]+)\)/, (m) => `Joue un son de ${m[2]} Hz pendant ${m[3]} ms sur la broche ${m[1]}.`],
  [/noTone\((\w+)\)/, (m) => `Arrête le son sur la broche ${m[1]}.`],
  [/Serial\.begin\((\d+)\)/, (m) => `Ouvre la liaison avec l’ordinateur à ${m[1]} bauds (la vitesse à choisir dans le moniteur série).`],
  [/Serial\.println?\(/, () => 'Écrit dans le moniteur série (visible sur l’ordinateur).'],
  [/millis\(\)/, () => 'millis() : le temps écoulé depuis l’allumage, en millisecondes.'],
  [/^if\s*\((.*)\)\s*\{?$/, (m) => `« si » : les lignes suivantes ne se font que si ${m[1]} est vrai.`],
  [/^\}\s*else if\s*\((.*)\)/, (m) => `« sinon si » : sinon, on regarde si ${m[1]}.`],
  [/^\}\s*else/, () => '« sinon » : ce qui suit se fait quand la condition était fausse.'],
  [/^for\s*\(\s*(?:int|float)\s+(\w+)\s*=\s*([^;]+);\s*\w+\s*(<=?|>=?)\s*([^;]+);/, (m) => `« compter » : ${m[1]} va de ${m[2]} à ${m[4]}, et les lignes suivantes se font à chaque valeur.`],
  [/^for\s*\(/, () => 'Une boucle : les lignes suivantes se répètent un certain nombre de fois.'],
  [/^while\s*\((.*)\)/, (m) => `« tant que » : recommence tant que ${m[1]} est vrai.`],
  [/^(?:do)\b/, () => '« faire… tant que » : se fait au moins une fois, puis recommence tant que la condition est vraie.'],
  [/^return\b(.*);/, (m) => (m[1].trim() ? `Renvoie ${m[1].trim()} et termine la fonction.` : 'Termine la fonction.')],
  [/^(\w+)\s*\+=\s*([^;]+);/, (m) => `Ajoute ${m[2]} à ${m[1]}.`],
  [/^(\w+)\s*-=\s*([^;]+);/, (m) => `Enlève ${m[2]} à ${m[1]}.`],
  [/^(\w+)\+\+;/, (m) => `Ajoute 1 à ${m[1]}.`],
  [/^(\w+)\s*=\s*([^;=]+);/, (m) => `Met ${m[2].trim()} dans la variable ${m[1]}.`],
  [/\bmap\(/, () => 'map() : change d’échelle (par exemple 0-1023 devient 0-180).'],
  [/\bconstrain\(/, () => 'constrain() : garde la valeur entre un minimum et un maximum.'],
  [/\brandom\(/, () => 'random() : un nombre au hasard.'],
  [/\blcd\w*\(|\blcd\./, () => 'Commande l’écran LCD (texte, effacer, lumière…).'],
  [/\boled\w*\(/, () => 'Dessine sur l’écran OLED (texte, pixels, formes), puis l’image est envoyée à l’écran.'],
  [/\btft\w*\(/, () => 'Dessine sur l’écran couleur (rectangles, texte, couleurs en RGB 565).'],
  [/\bWire\./, () => 'Le bus I2C : deux fils (SDA, SCL) pour parler à des modules (écrans, horloge, capteurs).'],
  [/\bSPI\./, () => 'Le bus SPI : fils rapides (MOSI, MISO, SCK) pour l’écran couleur, la carte SD…'],
  [/\bEEPROM\./, () => 'La mémoire EEPROM : elle garde des valeurs même quand la carte est éteinte.'],
  [/\bservo\w*\(|\.write\(/, () => 'Commande un servomoteur (angle de 0 à 180°).'],
  [/^\}$/, () => 'Fin du bloc commencé plus haut (la paire d’accolades { }).'],
  [/^\{$/, () => 'Début d’un groupe de lignes.'],
];

/** Plain explanation of one line of C++, or '' when nothing useful can be said. */
export function explainLine(line: string): string {
  const s = line.trim();
  if (!s) return '';
  for (const [re, fn] of R) {
    const m = re.exec(s);
    if (m) return fn(m);
  }
  if (/^\w+\(.*\);$/.test(s)) return `Lance la fonction ${s.slice(0, s.indexOf('('))} (définie plus haut dans le programme).`;
  return '';
}
