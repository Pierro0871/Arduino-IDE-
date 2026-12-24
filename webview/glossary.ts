/* Short explanations of the words beginners meet, shown in the glossary and under the checks. */
export const GLOSSARY: [string, string][] = [
  ['PWM', 'Modulation de largeur d’impulsion : la broche passe très vite entre 0 V et 5 V. En moyenne, on obtient une tension entre les deux : c’est ce qui fait varier la luminosité d’une LED. Broches « ~ » sur la carte.'],
  ['I2C', 'Un bus à deux fils (SDA et SCL) qui relie plusieurs modules à l’Arduino. Chaque module a une adresse, par exemple 0x27 pour un LCD.'],
  ['SDA / SCL', 'Les deux fils du bus I2C. Sur l’Uno : SDA est A4, SCL est A5.'],
  ['GND', 'La masse, le « moins » du circuit. Tous les composants doivent y être reliés pour qu’un courant puisse circuler.'],
  ['HIGH / LOW', 'Les deux états d’une broche numérique : HIGH = 5 V (allumé), LOW = 0 V (éteint).'],
  ['Résistance de tirage (pull-up)', 'Une résistance interne qui tire la broche vers 5 V. Avec un bouton relié au GND, elle évite une broche « qui flotte » : on lit LOW quand on appuie.'],
  ['Entrée analogique', 'Une broche qui mesure une tension entre 0 et 5 V, avec une valeur de 0 à 1023. Utilisée par les potentiomètres et capteurs.'],
  ['Servo', 'Un moteur qu’on positionne par un angle, de 0 à 180°. Il a besoin d’un signal précis sur une broche.'],
  ['DHT22', 'Capteur qui mesure la température et l’humidité. Il ne peut être lu qu’une fois toutes les 2 secondes.'],
  ['Octet (byte)', 'Un nombre de 8 bits, de 0 à 255. Les couleurs RGB sont des octets.'],
  ['Variable', 'Une boîte qui garde une valeur. Elle peut changer pendant le programme.'],
  ['Fonction', 'Un morceau de programme qu’on nomme et qu’on peut appeler plusieurs fois. Elle peut recevoir des paramètres.'],
  ['Boucle', 'Une partie du programme répétée : « répéter indéfiniment » ou « pour i de 1 à 10 ».'],
  ['Compilation', 'La traduction du programme en langage que l’Arduino comprend. Une erreur à cette étape empêche le téléversement.'],
  ['Téléverser', 'Envoyer le programme compilé sur la carte, par le câble USB.'],
  ['Moniteur série', 'Une fenêtre qui affiche les messages de la carte (Serial.println) et qui permet d’envoyer du texte au programme.'],
  ['Baud (9600)', 'La vitesse de la liaison série, en bits par seconde. Le moniteur et le programme doivent utiliser la même.'],
  ['Court-circuit', 'Un fil qui relie directement le 5 V au GND : le courant devient énorme et peut abîmer la carte.'],
  ['Résistance (Ω)', 'Elle limite le courant. Une LED a besoin d’une résistance d’environ 220 Ω pour ne pas griller.'],
  ['Rebond', 'Un bouton mécanique ne change pas d’état proprement : il rebondit quelques millisecondes. Un programme peut lire plusieurs appuis par erreur.'],
];

export function linkTerms(escapedHtml: string): string {
  // one pass: a definition put in the text must not be searched again
  const defs = new Map(GLOSSARY.map(([term, def]) => [term.split(' / ')[0].split(' (')[0], def]));
  const keys = [...defs.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return escapedHtml.replace(new RegExp(`(?<![\\w])(?:${keys.join('|')})(?![\\w])`, 'g'), (m) => `<abbr class="term" title="${defs.get(m)!.replace(/"/g, '&quot;')}">${m}</abbr>`);
}
