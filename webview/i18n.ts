/* French → English. The interface is written in French; in English mode every known text is swapped. */

import { EN_MORE } from './i18n_en';
import { EN_LATE } from './i18n_late';
import { dictionary } from './shapes';

export const lang: 'fr' | 'en' = (() => {
  try {
    return localStorage.getItem('blocs-lang') === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
})();

export function setLang(l: 'fr' | 'en') {
  try {
    localStorage.setItem('blocs-lang', l);
  } catch {
    /* storage unavailable: stays in French */
  }
}

const EN: Record<string, string> = {
  // blocks: program, outputs, inputs
  'au démarrage %1 %2': 'on start %1 %2',
  'répéter indéfiniment %1 %2': 'repeat forever %1 %2',
  'Le programme principal : « au démarrage » s’exécute une fois, puis « répéter indéfiniment » tourne en boucle.': 'The main program: “on start” runs once, then “repeat forever” runs in a loop.',
  '%1 la LED broche %2': '%1 the LED on pin %2',
  'Allume ou éteint une LED (la broche est configurée en sortie automatiquement).': 'Turns an LED on or off (the pin is set as output automatically).',
  'mettre la broche %1 à %2': 'set pin %1 to %2',
  'digitalWrite : la broche doit d’abord être configurée en sortie.': 'digitalWrite: the pin must first be set as output.',
  'configurer la broche %1 en %2': 'set pin %1 as %2',
  'pinMode. « entrée (bouton) » active la résistance de tirage : un bouton relié au GND se lit BAS quand il est appuyé.': 'pinMode. “input (button)” turns on the pull-up resistor: a button wired to GND reads LOW when pressed.',
  'intensité broche %1 à %2 (0-255)': 'brightness of pin %1 to %2 (0-255)',
  'analogWrite (PWM) : fait varier la luminosité d’une LED ou la vitesse d’un moteur.': 'analogWrite (PWM): changes the brightness of an LED or the speed of a motor.',
  'broche %1': 'pin %1',
  'bouton broche %1 appuyé ?': 'button on pin %1 pressed?',
  'Vrai quand le bouton (relié entre la broche et GND) est appuyé.': 'True when the button (between the pin and GND) is pressed.',
  'bouton sur la broche %1 appuyé ?': 'button on pin %1 pressed?',
  'Comme « bouton appuyé », mais la broche peut venir d’une variable (configure-la en entrée (bouton)).': 'Like “button pressed”, but the pin can come from a variable (set it as input (button)).',
  'lire la broche %1': 'read pin %1',
  'digitalRead : vrai si la broche est à l’état HAUT.': 'digitalRead: true if the pin is HIGH.',
  'valeur analogique %1 (0-1023)': 'analog value %1 (0-1023)',
  'analogRead : lit une tension (potentiomètre, capteur de lumière…).': 'analogRead: reads a voltage (potentiometer, light sensor…).',
  'attendre %1 ms': 'wait %1 ms',
  '1000 ms = 1 seconde.': '1000 ms = 1 second.',
  'temps écoulé (ms)': 'time since start (ms)',
  'millis() : millisecondes depuis le démarrage.': 'millis(): milliseconds since the start.',
  'mélanger le hasard': 'shuffle randomness',
  'À mettre au démarrage pour que les nombres aléatoires changent à chaque partie.': 'Put it in “on start” so random numbers change every game.',
  'jouer note %1 Hz sur broche %2': 'play note %1 Hz on pin %2',
  'tone : joue un son continu sur un buzzer jusqu’à « arrêter le son ».': 'tone: plays a sound on a buzzer until “stop the sound”.',
  'jouer note %1 Hz pendant %2 ms sur broche %3': 'play note %1 Hz for %2 ms on pin %3',
  'Joue un son puis attend la fin de la note.': 'Plays a sound and waits for the end of the note.',
  'arrêter le son broche %1': 'stop the sound on pin %1',
  'note %1': 'note %1',
  'afficher dans le moniteur série %1': 'print to the serial monitor %1',
  'afficheur 2 chiffres (74HC595) : données %1 horloge %2 verrou %3': '2-digit display (74HC595): data %1 clock %2 latch %3',
  'Déclare un afficheur 7 segments à 2 chiffres piloté par deux registres 74HC595 chaînés. À mettre au démarrage.': 'Declares a 2-digit 7-segment display driven by two chained 74HC595. Put it in “on start”.',
  'afficher le nombre %1 sur l’afficheur': 'show the number %1 on the display',
  'Affiche un nombre de 0 à 99.': 'Shows a number from 0 to 99.',
  'afficher « -- » sur l’afficheur': 'show “--” on the display',
  'remplir la liste %1 avec %2': 'fill the list %1 with %2',
  'Met des nombres séparés par des virgules dans la liste (à partir de l’élément n°1).': 'Puts numbers separated by commas in the list (from item #1).',
  'mettre l’élément n° %1 de %2 à %3': 'set item #%1 of %2 to %3',
  'élément n° %1 de %2': 'item #%1 of %2',
  // categories
  'Mon montage': 'My circuit', 'Sorties': 'Outputs', 'Entrées': 'Inputs', 'Temps': 'Time', 'Son': 'Sound', 'Afficheur': 'Display',
  'Moniteur série': 'Serial monitor', 'Logique': 'Logic', 'Boucles': 'Loops', 'Maths': 'Math', 'Texte': 'Text', 'Variables': 'Variables',
  'Listes': 'Lists', 'Fonctions': 'Functions', 'Créer une liste…': 'Create a list…',
  // blocks using a part of the circuit
  'intensité de %1 à %2 %': 'brightness of %1 to %2 %',
  'De 0 (éteinte) à 100 % (à fond). Marche sur les broches ~ (3, 5, 6, 9, 10, 11).': 'From 0 (off) to 100 % (full). Works on ~ pins (3, 5, 6, 9, 10, 11).',
  '%1 appuyé ?': '%1 pressed?',
  'jouer note %2 Hz pendant %3 ms sur %1': 'play note %2 Hz for %3 ms on %1',
  'arrêter le son de %1': 'stop the sound of %1',
  'valeur de %1 (0-1023)': 'value of %1 (0-1023)',
  'tourner %1 à %2 °': 'turn %1 to %2 °',
  'De 0 à 180 degrés.': 'From 0 to 180 degrees.',
  'distance mesurée par %1 (cm)': 'distance measured by %1 (cm)',
  'lumière mesurée par %1 (%)': 'light measured by %1 (%)',
  '0 = noir complet, 100 = plein soleil.': '0 = complete darkness, 100 = full sun.',
  'température mesurée par %1 (°C)': 'temperature measured by %1 (°C)',
  'mettre %1 en %2': 'set %1 to %2',
  '%1 rouge %2 vert %3 bleu %4 (0-255)': '%1 red %2 green %3 blue %4 (0-255)',
  'afficher le nombre %2 sur %1': 'show the number %2 on %1',
  'effacer %1': 'clear %1',
  'écrire %2 sur %1 ligne %3 colonne %4': 'write %2 on %1 line %3 column %4',
  'écrire %2 sur %1 ligne %3 colonne %4 %5': 'write %2 on %1 line %3 column %4 %5',
  'Petit : 8 lignes de 21 lettres. Grand : 4 lignes de 10 lettres.': 'Small: 8 lines of 21 letters. Big: 4 lines of 10 letters.',
  'afficher le dessin %2 image n° %3 sur %1': 'show drawing %2 frame #%3 on %1',
  'faire tourner %1 à %2 % vers %3': 'run %1 at %2 % %3',
  'Vitesse de 0 à 100 %.': 'Speed from 0 to 100 %.',
  'arrêter %1': 'stop %1',
  'tourner %1 de %2 degrés %3': 'turn %1 by %2 degrees %3',
  'Le programme attend que le moteur ait fini de tourner (environ 6 s par tour).': 'The program waits until the motor has finished turning (about 6 s per turn).',
  'colorier la LED n° %2 de %1 en %3': 'set LED #%2 of %1 to %3',
  'LED n° %2 de %1 : rouge %3 vert %4 bleu %5': 'LED #%2 of %1: red %3 green %4 blue %5',
  'colorier tout %1 en %2': 'set all of %1 to %2',
  'touche %2 appuyée sur %1 ?': 'key %2 pressed on %1?',
  'touche appuyée sur %1': 'key pressed on %1',
  'Le texte de la touche (« 5 », « A », « # »…), ou rien si aucune touche.': 'The key as text (“5”, “A”, “#”…), or nothing if no key.',
  'chiffre appuyé sur %1': 'digit pressed on %1',
  'Le chiffre 0 à 9, ou -1 si aucune touche chiffre.': 'The digit 0 to 9, or -1 if no digit key.',
  'position %2 de %1 (-100 à 100)': 'position %2 of %1 (-100 to 100)',
  'mouvement détecté par %1 ?': 'motion detected by %1?',
  '%2 mesurée par %1': '%2 measured by %1',
  '%2 de %1': '%2 of %1',
  'heure de %1 en texte': 'time of %1 as text',
  'Par exemple « 14:05:09 ».': 'For example “14:05:09”.',
  'régler %1 à %2 h %3 min %4 s': 'set %1 to %2 h %3 min %4 s',
  'jouer le dessin animé %2 sur %1, %3 ms par image': 'play the animation %2 on %1, %3 ms per frame',
  '🎨 Dessiner pour l’écran OLED…': '🎨 Draw for the OLED screen…',
  'Ajoute des composants dans le montage : leurs blocs apparaîtront ici.': 'Add parts to the circuit: their blocks will appear here.',
  'quand %1 est appuyé %2 %3': 'when %1 is pressed %2 %3',
  'S’exécute une fois à chaque appui, même pendant un « attendre ».': 'Runs once at each press, even during a “wait”.',
  'toutes les %1 ms %2 %3': 'every %1 ms %2 %3',
  'S’exécute régulièrement, en même temps que le reste du programme.': 'Runs regularly, alongside the rest of the program.',
  'jouer la mélodie %1 tempo %2 sur %3': 'play the melody %1 tempo %2 on %3',
  'Notes : do ré mi fa sol la si (+ chiffre d’octave : do5 = do aigu, # pour dièse : fa#). Durée après « : » : 1 ronde, 2 blanche, 4 noire (par défaut), 8 croche, 16 double croche. « - » = silence.':
    'Notes: c d e f g a b (or do ré mi…), + octave digit (c5 = high C), # for sharp (f#). Length after “:”: 1 whole, 2 half, 4 quarter (default), 8 eighth, 16 sixteenth. “-” = rest.',
  'jouer %1 sur %2': 'play %1 on %2',
  'un message est arrivé du moniteur série ?': 'a message arrived from the serial monitor?',
  'Vrai quand une ligne complète a été tapée dans le moniteur série (touche Entrée).': 'True when a full line was typed in the serial monitor (Enter key).',
  'message reçu (texte)': 'message received (text)',
  'message reçu (nombre)': 'message received (number)',
  'quand un message arrive du moniteur série %1 %2': 'when a message arrives from the serial monitor %1 %2',
  'démarrer le chrono %1': 'start stopwatch %1',
  'Remet le chrono à zéro et le lance.': 'Resets the stopwatch and starts it.',
  'temps du chrono %1 (secondes)': 'time of stopwatch %1 (seconds)',
  'lancer le minuteur %1 pour %2 secondes': 'start timer %1 for %2 seconds',
  'minuteur %1 terminé ?': 'timer %1 finished?',
  'temps restant du minuteur %1 (secondes)': 'time left on timer %1 (seconds)',
  'code C++ %1': 'C++ code %1',
  'Une ligne de C++ écrite telle quelle dans le programme.': 'A line of C++ written as is in the program.',
  'C++ gardé tel quel : %1': 'C++ kept as is: %1',
  'Une fonction recopiée telle quelle depuis le code importé.': 'A function copied as is from the imported code.',
  // dropdowns
  'allumer': 'turn on', 'éteindre': 'turn off', '13 (intégrée)': '13 (built-in)', 'sortie': 'output', 'entrée (bouton)': 'input (button)',
  'entrée simple': 'plain input', 'HAUT': 'HIGH', 'BAS': 'LOW', 'Do': 'C', 'Ré': 'D', 'Mi': 'E', 'Fa': 'F', 'Sol': 'G', 'La': 'A', 'Si': 'B', 'Do aigu': 'high C',
  '(ajoute-le au montage)': '(add it to the circuit)', '(crée un dessin)': '(create a drawing)',
  'rouge': 'red', 'vert': 'green', 'bleu': 'blue', 'jaune': 'yellow', 'violet': 'purple', 'cyan': 'cyan', 'orange': 'orange', 'rose': 'pink',
  'blanc': 'white', 'éteint': 'off', 'petit': 'small', 'grand': 'big', 'l’avant': 'forward', 'l’arrière': 'backward',
  'dans le sens des aiguilles': 'clockwise', 'dans l’autre sens': 'counter-clockwise', 'gauche/droite': 'left/right', 'haut/bas': 'up/down',
  'température (°C)': 'temperature (°C)', 'humidité (%)': 'humidity (%)', 'heures': 'hours', 'minutes': 'minutes', 'secondes': 'seconds',
  'jour': 'day', 'mois': 'month', 'année': 'year', 'n° 1': '#1', 'n° 2': '#2', 'n° 3': '#3',
  'Au clair de la lune': 'Au clair de la lune', 'Frère Jacques': 'Frère Jacques', 'Joyeux anniversaire': 'Happy birthday', 'Ode à la joie': 'Ode to joy', 'Victoire': 'Victory',
  // interface
  '📁 Mes projets': '📁 My projects', '📂 Exemples…': '📂 Examples…', '▶ Simuler': '▶ Simulate', '■ Arrêter': '■ Stop',
  '⬆ Téléverser': '⬆ Upload', '⬇ Écrire dans le sketch': '⬇ Write to sketch', '⇩ Exporter…': '⇩ Export…',
  'Montage en image (PNG)': 'Circuit as image (PNG)', 'Blocs en image (PNG)': 'Blocks as image (PNG)', '⇔ Agrandir le montage': '⇔ Bigger circuit',
  '⇔ Réduire le montage': '⇔ Smaller circuit', 'Montage et simulation': 'Circuit and simulation', 'Code C++': 'C++ code', 'Schéma': 'Schematic', 'Défis': 'Challenges',
  'Ajouter :': 'Add:', 'Bouton': 'Button', 'Buzzer': 'Buzzer', 'Potentiomètre': 'Potentiometer', 'Résistance': 'Resistor', '+ Autres…': '+ More…',
  'Plaque d’essai': 'Breadboard', 'Servomoteur': 'Servo motor', 'Capteur ultrason': 'Ultrasonic sensor', 'LED RGB': 'RGB LED',
  'Capteur de lumière': 'Light sensor', 'Capteur de température': 'Temperature sensor', 'Moteur + pont L298N': 'Motor + L298N bridge',
  'Moteur pas à pas': 'Stepper motor', 'Relais (lampe)': 'Relay (lamp)', 'Ruban LED (NeoPixel)': 'LED strip (NeoPixel)', 'Clavier 4×4': '4×4 keypad',
  'Joystick': 'Joystick', 'Détecteur de mouvement': 'Motion sensor', 'Capteur DHT22 (température, humidité)': 'DHT22 sensor (temperature, humidity)',
  'Horloge DS1307': 'DS1307 clock', 'Écran LCD 16×2 (I2C)': '16×2 LCD screen (I2C)', 'Écran LCD 20×4 (I2C)': '20×4 LCD screen (I2C)',
  'Écran OLED 128×64 (I2C)': '128×64 OLED screen (I2C)', '🎨 Dessins': '🎨 Drawings', 'câbler tout seul': 'wire automatically',
  'fils courbes': 'curved wires', 'fils à angles droits': 'right-angle wires',
  'Simulation en cours : clique sur les boutons du montage. Arrête-la pour modifier les fils.': 'Simulation running: click the buttons of the circuit. Stop it to change the wires.',
  'Tire un fil d’une broche à une autre (ou clique sur les deux). Double-clique sur une broche de l’Arduino pour choisir quoi y brancher. Clique sur un fil ou un composant pour le modifier ; touche Suppr pour l’enlever.':
    'Drag a wire from one pin to another (or click both). Double-click an Arduino pin to choose what to connect. Click a wire or a part to change it; Delete key to remove it.',
  'Vérification du montage': 'Circuit check', 'muet': 'mute', 'Envoyer': 'Send', '⧉ Copier le montage pour Wokwi (diagram.json)': '⧉ Copy the circuit for Wokwi (diagram.json)',
  'Schéma électrique': 'Schematic', '⇩ Image': '⇩ Image', 'Les étiquettes de même nom sont reliées entre elles (par exemple toutes les « GND »).': 'Labels with the same name are connected together (for example all “GND”).',
  'Liste du matériel': 'Bill of materials', 'Copier': 'Copy', 'Calcul de la résistance d’une LED': 'LED resistor calculator', 'verte': 'green', 'bleue': 'blue',
  'blanche': 'white', 'Alimentation': 'Supply', 'Courant voulu': 'Wanted current',
  'Réussis chaque défi : fais le montage et le programme, lance la simulation, puis clique sur « Vérifier ».': 'Complete each challenge: build the circuit and the program, run the simulation, then click “Check”.',
  '⇧ Code → blocs': '⇧ Code → blocks', 'Colle ici un programme Arduino simple. Ce qui ne peut pas devenir un bloc reste en « code C++ ».': 'Paste a simple Arduino program here. What cannot become a block stays as “C++ code”.',
  'Transformer en blocs': 'Turn into blocks', 'Annuler': 'Cancel', 'Vérifier': 'Check',
  'Enregistrer et retrouver tes projets': 'Save and find your projects', 'Ouvrir un exemple': 'Open an example', 'Carte Arduino': 'Arduino board',
  'Compiler et lancer la simulation': 'Compile and run the simulation', 'Arrêter la simulation': 'Stop the simulation',
  'Annuler la dernière modification des blocs (Ctrl+Z)': 'Undo the last change of the blocks (Ctrl+Z)', 'Refaire (Ctrl+Y)': 'Redo (Ctrl+Y)',
  'Écrire le sketch et l’envoyer sur la carte branchée en USB': 'Write the sketch and send it to the board plugged in USB',
  'Remplacer le code du sketch Arduino par le code des blocs': 'Replace the Arduino sketch with the code of the blocks',
  'Copier le code et ouvrir un nouveau projet Wokwi': 'Copy the code and open a new Wokwi project', 'Copier le code et ouvrir Tinkercad Circuits': 'Copy the code and open Tinkercad Circuits',
  'Exporter en image': 'Export as image', 'Agrandir ou réduire le panneau de montage': 'Make the circuit panel bigger or smaller', 'Glisser pour redimensionner': 'Drag to resize',
  'Autres composants': 'Other parts', 'Dessiner des images et des animations pour l’écran OLED': 'Draw pictures and animations for the OLED screen',
  'Si décoché, tu tires les fils toi-même et la vérification te dit ce qu’il manque': 'If unchecked, you draw the wires yourself and the check tells you what is missing',
  'Forme des nouveaux fils': 'Shape of new wires', 'Annuler (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Zoomer': 'Zoom in', 'Dézoomer': 'Zoom out', 'Tout voir': 'Fit all', 'Effacer': 'Clear',
  'Écrire au programme… (Entrée pour envoyer)': 'Write to the program… (Enter to send)', 'Copier le schéma au format Wokwi (diagram.json)': 'Copy the circuit in Wokwi format (diagram.json)',
  'Coller du code Arduino et le transformer en blocs': 'Paste Arduino code and turn it into blocks',
  'Nouveau projet vide': 'New empty project', 'Mes projets': 'My projects', 'Fermer': 'Close', 'Enregistrer le projet actuel': 'Save the current project',
  'Ouvrir': 'Open', 'Dupliquer': 'Duplicate', 'Renommer': 'Rename', 'Supprimer': 'Delete', 'Nom du projet': 'Project name',
  'Aucun projet enregistré pour l’instant.': 'No saved project yet.', 'Langue': 'Language',
  'mettre le texte %1 à %2': 'set text %1 to %2', 'ajouter %2 à la fin de %1': 'append %2 to %1', 'longueur de %1': 'length of %1',
  'Le nombre de lettres.': 'The number of letters.', '%1 contient %2 ?': '%1 contains %2?', '%1 en majuscules': '%1 in upper case',
  'nombre dans le texte %1': 'number in the text %1', '« 42 » → 42, « 2,5 » → 2,5. 0 si ce n’est pas un nombre.': '“42” → 42, “2.5” → 2.5. 0 if it is not a number.',
  'Créer une variable texte…': 'Create a text variable…', 'Créer une liste de textes…': 'Create a list of texts…',
  '👣 Pas à pas': '👣 Step by step', 'Lancer la simulation bloc par bloc : le bloc en cours s’allume et on voit les variables': 'Run the simulation block by block: the current block lights up and you see the variables',
  'Pas à pas': 'Step by step', '▶| Bloc suivant': '▶| Next block', '⏵ Lent': '⏵ Slow', '⏩ Continuer': '⏩ Continue', '⏸ Pause': '⏸ Pause',
  '📈 Courbes': '📈 Plotter', '〰 Oscilloscope': '〰 Oscilloscope', 'Courbes des nombres envoyés au moniteur série': 'Graph of the numbers sent to the serial monitor',
  'Voir le signal des broches dans le temps': 'See the pin signals over time', 'Durée': 'Time span', 'haut': 'high', 'Largeur de l’écran': 'Screen width',
  'Envoie des nombres avec « afficher dans le moniteur série » pour voir des courbes.': 'Send numbers with “print to the serial monitor” to see graphs.',
  'Pas de variable': 'No variable', 'En pause : clique sur « Bloc suivant »': 'Paused: click “Next block”',
  '🔋 Consommation': '🔋 Power', 'USB de l’ordinateur': 'computer USB', 'pile 9 V (500 mAh)': '9 V battery (500 mAh)', '4 piles AA (2000 mAh)': '4 AA batteries (2000 mAh)',
  'batterie USB 10 000 mAh': '10,000 mAh power bank', 'Maintenant': 'Now', 'moyenne': 'average', 'Au maximum (tout allumé)': 'At most (everything on)',
  'Lance la simulation pour mesurer la consommation.': 'Run the simulation to measure the current.', 'Autonomie sur': 'Battery life on', 'au maximum': 'at most',
  'Sur l’USB, l’ordinateur donne au plus 500 mA.': 'On USB, the computer gives at most 500 mA.',
  '🔧 Pannes à trouver': '🔧 Find the fault', 'Nouvelle panne': 'New fault', 'Indice': 'Hint', 'J’ai réparé !': 'Fixed it!', 'Voir la panne': 'Show the fault',
  'Un montage qui marchait a une panne cachée. Lance la simulation, observe ce qui ne va pas, trouve la panne et répare-la.': 'A circuit that worked has a hidden fault. Run the simulation, see what is wrong, find the fault and fix it.',
  'Bravo, réparé !': 'Well done, fixed!', 'Pas encore : le montage a toujours un problème. Continue à chercher !': 'Not yet: the circuit still has a problem. Keep looking!',
  'Indice : regarde le composant entouré.': 'Hint: look at the selected part.', 'Thème': 'Theme', 'Composant personnalisé…': 'Custom part…',
  'Nouveau composant': 'New part', 'Modifier le composant': 'Edit the part', 'Nom': 'Name', 'Couleur': 'Colour', 'Broches (séparées par des virgules)': 'Pins (separated by commas)',
  'Ajouter': 'Add', 'Enregistrer': 'Save', 'Modifier nom, couleur, broches…': 'Edit name, colour, pins…',
  'à corriger': 'to fix', 'à compléter': 'to complete', 'tout est bon': 'all good',
  'Simulation en cours': 'Simulation running', 'Simulation arrêtée': 'Simulation stopped', 'Compilation…': 'Compiling…', 'Code copié': 'Code copied',
};

export const t = (fr: string) => (lang === 'en' ? EN[fr] ?? EN_MORE[fr] ?? EN_LATE[fr] ?? fr : fr);

/** Translates the texts of a Blockly JSON block definition (messages, tooltips, menus). */
export function translateBlockJson<T>(o: T): T {
  if (lang === 'fr') return o;
  const walk = (x: any, key = ''): any => {
    if (typeof x === 'string') return /^(message\d|tooltip|text|name)$/.test(key) || key === '' ? t(x) : x;
    if (Array.isArray(x)) {
      // dropdown option: [label, value]
      if (x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string') return [t(x[0]), x[1]];
      return x.map((v) => walk(v, key === 'options' ? '' : key));
    }
    if (x && typeof x === 'object') {
      const out: any = {};
      for (const [k, v] of Object.entries(x)) out[k] = k === 'type' || k === 'name' && typeof v === 'string' && /^[A-Z0-9_]+$/.test(v) ? v : walk(v, k);
      return out;
    }
    return x;
  };
  return walk(o);
}

/** A text of the page: as it is, or after its emoji or arrow (« 🔎 Chercher »), or before its colon. */
const PATTERNS: [RegExp, string][] = [
  [/^(.+) : court-circuit, son (.+) est relié au GND ! Retire ce fil\.$/, '$1: short circuit, its $2 is connected to GND! Remove this wire.'],
  [/^(.+) : le 5V et le 3,3V sont reliés ensemble ! Retire ce fil\.$/, '$1: 5V and 3.3V are connected together! Remove this wire.'],
  [/^(.+) : relie son GND au GND de la carte, .*$/, '$1: connect its GND to the GND of the board, or the parts it feeds will not understand the signals.'],
  [/^(.+) : elle nourrit aussi la carte\. .*$/, '$1: it also feeds the board. Do not plug the USB at the same time; better, leave the board on the USB: only the GNDs must touch.'],
  [/^(.+) branchée : elle donne 5 V et 3,3 V, 700 mA au plus en tout\.$/, '$1 connected: it gives 5 V and 3.3 V, 700 mA at most in all.'],
  [/^(.+) est sur (D\d+) : la carte lit cette broche quand elle démarre\. .*$/, '$1 is on $2: the board reads this pin when it starts. If the part holds it at the wrong level, it does not start. Choose another pin.'],
  [/^(.+) est sur D0 : cette broche .*$/, '$1 is on D0: this pin cannot do that job. Choose another pin.'],
  [/^Arduino : broche (.*?)( \(analogique\))?$/, 'Arduino: pin $1'],
  [/^(.+) branchée? sur la broche (.+?) et le$/, '$1 connected to pin $2 and'],
  [/^(.+) branchée? sur la broche (.+?)(?: \(résistance (.+?), ≈ (.+?)\))?\.$/, '$1 connected to pin $2.'],
  [/^(.*)branchée? \($/, '$1connected ('],
  [/^(.+) branchée? \((.+)\)\.$/, '$1 connected ($2).'],
  [/^(.*)\((\d+) mA au maximum\)( ?:)?$/, '$1($2 mA at most):'],
  [/^(.+) \(par une résistance\)$/, '$1 (through a resistor)'],
];
export function known(s: string): string {
  const m = /^([^\p{L}\p{N}(«%°]*)(.*?)(\s*[:›▾]?)$/su.exec(s);
  const whole = t(s);
  if (whole !== s || !m) return whole;
  for (const [re, to] of PATTERNS) if (re.test(s)) return s.replace(re, to);
  const plain = m[1] + t(m[2]) + (m[3].includes(':') ? ':' : m[3]);
  if (plain !== s) return plain;
  byShape ??= dictionary({ ...EN_LATE, ...shaped(EN), ...shaped(EN_MORE) });
  return byShape(s, t);
}
let byShape: ReturnType<typeof dictionary> | undefined;
/** Only the texts with something that changes: the others are found as they are. */
const shaped = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => /%\d/.test(k) && k.replace(/%\d/g, '').replace(/[^\p{L}]/gu, '').length > 7));
/** What the user writes, the code and the blocks are left alone. */
const OWN = '#blockly, .blocklyWidgetDiv, .blocklyDropDownDiv, #code, #code-pane > :not(.code-pane-head), #serial, pre, code, textarea, script, style';
/** Translates the texts of the page (text, title, placeholder). */
export function translateDom(root: HTMLElement) {
  if (lang === 'fr' || root.closest(OWN)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const n of nodes) {
    const s = n.nodeValue?.trim();
    if (!s || !/\p{L}{2}/u.test(s) || n.parentElement?.closest(OWN)) continue;
    const e = known(s);
    if (e !== s) n.nodeValue = n.nodeValue!.replace(s, () => e);
  }
  for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('[title],[placeholder]'))])
    for (const a of ['title', 'placeholder']) {
      const v = el.getAttribute(a), e = v && known(v);
      if (v && e && e !== v) el.setAttribute(a, e);
    }
}
/** The windows that open later: translated as they arrive. */
export function translateLater() {
  if (lang === 'fr') return;
  new MutationObserver((l) => {
    for (const m of l)
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLElement) translateDom(n);
        else if (n.nodeType === 3 && m.target instanceof HTMLElement && n.nodeValue?.trim() && !m.target.closest(OWN)) {
          const s = n.nodeValue.trim(), e = known(s);
          if (e !== s) n.nodeValue = n.nodeValue.replace(s, () => e);
        }
      });
  }).observe(document.body, { childList: true, subtree: true });
}
