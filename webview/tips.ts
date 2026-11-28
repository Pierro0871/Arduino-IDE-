import * as Blockly from 'blockly/core';
import { t } from './i18n';

/* Tooltips: the text shown when the mouse rests on a block. A block that has none gets one from its own text. */
const TIPS: Record<string, string> = {
  arduino_programme: 'Le programme : « au démarrage » s’exécute une fois, puis « répéter indéfiniment » tourne en boucle.',
  arduino_led: 'Allume ou éteint une LED sur une broche. La broche passe en sortie toute seule.',
  arduino_digital_write: 'Met une broche à HIGH (5 V, « 1 ») ou LOW (0 V, « 0 »). La broche doit être en sortie.',
  arduino_digital_read: 'Lit une broche : vrai si elle est à HIGH, faux si elle est à LOW.',
  arduino_analog_read: 'Lit une broche analogique (A0 à A5) : un nombre de 0 à 1023 selon la tension lue.',
  arduino_analog_write: 'Envoie une tension moyenne sur une broche PWM (~) : de 0 (éteint) à 255 (pleine puissance).',
  arduino_pin_mode: 'Choisit si une broche est une entrée (elle lit) ou une sortie (elle commande).',
  arduino_delay: 'Attend le nombre de millisecondes indiqué (1000 ms = 1 s). Pendant l’attente, rien d’autre ne se passe.',
  arduino_millis: 'Donne le nombre de millisecondes écoulées depuis le démarrage. Permet de chronométrer sans bloquer.',
  arduino_serial_print: 'Écrit un texte ou un nombre dans le moniteur série de l’IDE.',
  arduino_tone: 'Fait sonner un buzzer à une fréquence (en Hz) pendant une durée.',
  controls_if: 'Si la condition est vraie, exécute les blocs à l’intérieur. Le « sinon » s’exécute sinon.',
  controls_for: 'Répète les blocs à l’intérieur en comptant : la variable prend chaque valeur de début à fin.',
  controls_repeat_ext: 'Répète les blocs à l’intérieur le nombre de fois indiqué.',
  controls_flow_statements: 'Arrête la boucle en cours (« sortir ») ou passe au tour suivant (« continuer »).',
  logic_compare: 'Compare deux valeurs : égal, différent, plus petit, plus grand… Le résultat est vrai ou faux.',
  logic_operation: 'Combine deux conditions : « et » est vrai seulement si les deux le sont ; « ou » si l’une l’est.',
  logic_negate: 'Inverse une condition : vrai devient faux, et faux devient vrai.',
  math_number: 'Un nombre que tu écris toi-même.',
  math_arithmetic: 'Calcule avec deux nombres : addition, soustraction, multiplication, division ou puissance.',
  math_round: 'Arrondit un nombre à l’entier le plus proche, ou vers le haut ou le bas.',
  math_random_int: 'Tire au hasard un nombre entier entre les deux valeurs données (bornes comprises).',
  math_constrain: 'Force une valeur à rester entre un minimum et un maximum.',
  math_trig: 'Calcule un sinus, un cosinus ou une tangente d’un angle en degrés, ou l’angle correspondant à une valeur (asin, acos, atan).',
  math_map: 'Remet une valeur à l’échelle : 512 entre 0 et 1023 devient 128 entre 0 et 255.',
  text: 'Un texte que tu écris toi-même (entre guillemets).',
  text_join: 'Assemble plusieurs morceaux de texte ou de nombres en un seul texte.',
  variables_set: 'Donne une nouvelle valeur à la variable.',
  variables_get: 'Lit la valeur d’une variable.',
  comp_led: 'Allume ou éteint la LED du montage.',
  comp_led_pwm: 'Règle la luminosité de la LED du montage, de 0 (éteinte) à 100 (pleine).',
  comp_servo: 'Tourne le servomoteur à l’angle indiqué, de 0 à 180 degrés.',
  comp_button: 'Vrai quand le bouton du montage est appuyé.',
  comp_pot: 'Donne la position du potentiomètre, de 0 (tout à gauche) à 1023 (tout à droite).',
  comp_distance: 'Donne la distance mesurée par le capteur à ultrasons, en centimètres.',
  comp_temp: 'Donne la température mesurée par le capteur, en degrés Celsius.',
  comp_light: 'Donne la lumière mesurée, de 0 (sombre) à 100 (très clair).',
  comp_lcd_menu: 'Un menu sur le LCD : écris les choix séparés par « ; ». Un bouton passe au suivant, l’autre valide. Le bloc donne le numéro choisi.',
  comp_lcd_bar: 'Une barre qui remplit la ligne selon le pourcentage (0 à 100).',
  comp_lcd_center: 'Écrit le texte au milieu de la ligne.',
  comp_lcd_print: 'Écrit un texte sur l’écran LCD, à la ligne et à la colonne indiquées (1 en haut à gauche).',
  comp_oled_print: 'Écrit un texte sur l’écran OLED, à la ligne et à la colonne indiquées.',
  event_button: 'Exécute les blocs à chaque appui sur le bouton, même pendant une attente.',
  event_every: 'Exécute les blocs à intervalles réguliers, sans bloquer le reste du programme.',
  event_serial: 'Exécute les blocs chaque fois qu’un message arrive sur le port série.',
  liste_get: 'Lit un élément de la liste à la position indiquée (la première position est 1).',
  music_play: 'Joue une mélodie sur le buzzer.',
};

/** Gives every block its tooltip: the description above, or else the block’s own text. */
export function installTooltips() {
  for (const type of Object.keys(Blockly.Blocks)) {
    const def: any = (Blockly.Blocks as any)[type];
    if (!def || typeof def.init !== 'function' || def.__tips) continue;
    const init = def.init;
    def.__tips = true;
    def.init = function (this: any) {
      init.call(this);
      if (TIPS[type]) this.setTooltip(t(TIPS[type]));
      else if (!this.tooltip) this.setTooltip(() => this.toString());
    };
  }
}
