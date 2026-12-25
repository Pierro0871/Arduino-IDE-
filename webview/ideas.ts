import type { PartType } from './circuit';

/* Ideas of code for each component: what to do with it, the blocks to use, and a short example. */
export interface Idea {
  titre: string;
  quoi: string;
  blocs: string;
  code: string;
}

export const IDEES: Partial<Record<PartType, Idea[]>> = {
  led: [
    { titre: 'Clignoter', quoi: 'La LED s’allume et s’éteint toutes les demi-secondes.', blocs: 'répéter indéfiniment · allumer la LED · attendre 500 ms · éteindre la LED', code: 'digitalWrite(13, HIGH);\ndelay(500);\ndigitalWrite(13, LOW);\ndelay(500);' },
    { titre: 'Luminosité progressive', quoi: 'La LED s’éclaire peu à peu (la broche doit être une broche ~).', blocs: 'pour i de 0 à 255 · régler la luminosité de la LED (PWM)', code: 'for (int i = 0; i <= 255; i++) {\n  analogWrite(9, i);\n  delay(5);\n}' },
  ],
  button: [
    { titre: 'Compter les appuis', quoi: 'Chaque appui ajoute 1 à un compteur.', blocs: 'si bouton appuyé · changer la variable de 1', code: 'if (digitalRead(2) == LOW) {\n  compteur++;\n  delay(200);\n}' },
    { titre: 'Allumer tant qu’on appuie', quoi: 'La LED ne s’allume que pendant l’appui.', blocs: 'répéter indéfiniment · si bouton appuyé · allumer la LED', code: 'digitalWrite(13, digitalRead(2) == LOW ? HIGH : LOW);' },
  ],
  buzzer: [
    { titre: 'Une petite mélodie', quoi: 'Le buzzer joue trois notes.', blocs: 'jouer la note · attendre', code: 'tone(8, 262, 300);\ndelay(350);\ntone(8, 330, 300);\ndelay(350);' },
    { titre: 'Alarme', quoi: 'Le buzzer sonne en alternant deux fréquences.', blocs: 'répéter 5 fois · jouer la note 800 Hz · jouer la note 400 Hz', code: 'for (int i = 0; i < 5; i++) {\n  tone(8, 800, 150);\n  delay(150);\n  tone(8, 400, 150);\n  delay(150);\n}' },
  ],
  pot: [
    { titre: 'Régler une vitesse', quoi: 'Le potentiomètre règle un nombre que tu peux utiliser partout.', blocs: 'valeur du potentiomètre · régler la luminosité', code: 'int valeur = analogRead(A0);  // 0 à 1023' },
    { titre: 'Afficher la valeur', quoi: 'La valeur du potentiomètre s’écrit sur le moniteur série.', blocs: 'écrire dans le moniteur série · valeur du potentiomètre', code: 'Serial.println(analogRead(A0));' },
  ],
  servo: [
    { titre: 'Balayage', quoi: 'Le servo va d’un bout à l’autre, puis revient.', blocs: 'pour i de 0 à 180 · tourner le servo · attendre 15 ms', code: 'for (int a = 0; a <= 180; a++) {\n  servo.write(a);\n  delay(15);\n}' },
    { titre: 'Suivre un capteur', quoi: 'Le servo se place selon la valeur d’un potentiomètre.', blocs: 'tourner le servo · valeur du potentiomètre (converti en angle)', code: 'servo.write(map(analogRead(A0), 0, 1023, 0, 180));' },
  ],
  ultrasonic: [
    { titre: 'Alarme de distance', quoi: 'Une LED ou un buzzer s’active quand un objet est trop près.', blocs: 'si distance < 20 cm · allumer la LED', code: 'if (distanceCm() < 20) digitalWrite(13, HIGH);\nelse digitalWrite(13, LOW);' },
    { titre: 'Mesure affichée', quoi: 'La distance s’écrit sur l’écran.', blocs: 'écrire sur l’écran LCD · distance (cm)', code: 'lcdEcrire(String(distanceCm()) + " cm", 1, 1);' },
  ],
  lcd: [
    { titre: 'Afficher un message', quoi: 'Le texte apparaît sur deux lignes.', blocs: 'écrire sur l’écran LCD · ligne 1 · colonne 1', code: 'lcdEffacer();\nlcdEcrire("Bonjour !", 1, 1);' },
    { titre: 'Texte qui défile', quoi: 'Le texte glisse de droite à gauche, ou dans le sens choisi.', blocs: 'faire défiler le texte · ligne 1 · vers gauche', code: '// bloc « faire défiler » : choisis le sens dans le bloc' },
  ],
  oled: [
    { titre: 'Un dessin', quoi: 'Affiche une image dessinée dans l’éditeur de dessins.', blocs: 'afficher le dessin · image n° 1', code: 'oledImage(dessin_1);' },
    { titre: 'Une animation', quoi: 'Les images du dessin s’enchaînent.', blocs: 'jouer le dessin animé · 150 ms par image', code: '// bloc « jouer le dessin animé » : une image après l’autre' },
  ],
  light: [
    { titre: 'Allumer la nuit', quoi: 'La LED s’allume quand il fait sombre.', blocs: 'si lumière < 30 % · allumer la LED', code: 'if (lumiere() < 30) digitalWrite(13, HIGH);\nelse digitalWrite(13, LOW);' },
  ],
  temp: [
    { titre: 'Alerte chaleur', quoi: 'Un buzzer sonne si la température dépasse 30 °C.', blocs: 'si température > 30 · jouer la note', code: 'if (temperatureC() > 30) tone(8, 800, 500);' },
  ],
  motor: [
    { titre: 'Tourner dans un sens puis l’autre', quoi: 'Le moteur tourne 2 s, puis 2 s dans l’autre sens.', blocs: 'faire tourner le moteur (avant) · attendre · faire tourner le moteur (arrière)', code: '// moteur : une alimentation séparée est nécessaire' },
  ],
  relay: [
    { titre: 'Allumer une lampe', quoi: 'Le relais ferme le circuit de la lampe.', blocs: 'allumer le relais · attendre · éteindre le relais', code: 'digitalWrite(7, HIGH);\ndelay(2000);\ndigitalWrite(7, LOW);' },
  ],
  strip: [
    { titre: 'Arc-en-ciel', quoi: 'Chaque LED du ruban prend une couleur différente.', blocs: 'pour chaque LED · régler la couleur', code: '// bloc « régler la couleur d’une LED » dans une boucle' },
  ],
  keypad: [
    { titre: 'Code secret', quoi: 'Le programme attend une touche et compare.', blocs: 'si touche « 1 » appuyée · …', code: '// bloc « touche appuyée » : une condition par touche' },
  ],
  pir: [
    { titre: 'Détecteur de présence', quoi: 'Une alarme sonne quand quelqu’un bouge.', blocs: 'si mouvement détecté · jouer la note', code: 'if (digitalRead(2) == HIGH) tone(8, 1000, 300);' },
  ],
  dht: [
    { titre: 'Température et humidité', quoi: 'Les deux valeurs s’écrivent sur le moniteur série.', blocs: 'écrire dans le moniteur série · température · humidité', code: 'Serial.println(temperatureC());' },
  ],
  rgb: [
    { titre: 'Changer de couleur', quoi: 'La LED RGB passe du rouge au vert, puis au bleu.', blocs: 'régler la couleur RVB · attendre', code: '// bloc « couleur RVB » : une couleur à la fois' },
  ],
  sd: [
    { titre: 'Enregistreur de température', quoi: 'Une mesure par seconde est ajoutée au fichier MESURES.CSV.', blocs: 'ajouter une ligne au fichier · température · attendre 1 s', code: 'sdAjouter("MESURES.CSV", String(millis()) + ";" + temperature);' },
  ],
  dfplayer: [
    { titre: 'Boîte à sons', quoi: 'Chaque bouton joue un son différent.', blocs: 'si bouton appuyé · jouer la piste 1', code: 'dfJouer(1);' },
    { titre: 'Annonce vocale', quoi: 'Un message enregistré quand un mouvement est détecté.', blocs: 'si mouvement détecté · jouer la piste 3', code: 'if (digitalRead(2)) dfJouer(3);' },
  ],
  ir: [
    { titre: 'Allumer à distance', quoi: 'La touche 1 allume la LED, la touche 0 l’éteint.', blocs: 'si touche 1 de la télécommande · allumer', code: 'if (irTouche(0x30)) digitalWrite(13, HIGH);' },
    { titre: 'Menu à la télécommande', quoi: 'Les touches ⏮ ⏭ ▶ et retour pilotent un menu.', blocs: 'éditeur de menus · navigation télécommande', code: 'menuMettreAJour(irTouche(0x90), irTouche(0xE0), irTouche(0xA8), irTouche(0xC2));' },
  ],
  tft: [
    { titre: 'Mon premier dessin couleur', quoi: 'Un fond, un rectangle et un texte.', blocs: 'effacer l’écran · rectangle plein · écrire un texte', code: 'tftRempli(0, 0, 240, 320, 0x0000);' },
    { titre: 'Jauge de température', quoi: 'Une barre de couleur qui suit la mesure.', blocs: 'barre de progression · écrire la valeur', code: 'tftBarre(valeur, 20, 100, 200, 30, 0x07E0);' },
  ],
  sound: [
    { titre: 'Interrupteur à claquement', quoi: 'La LED change d’état quand le niveau de bruit dépasse 60 %.', blocs: 'si niveau de bruit > 60 · allumer la LED', code: 'if (analogRead(A0) > 600) digitalWrite(13, HIGH);' },
  ],
  gas: [
    { titre: 'Alarme fumée', quoi: 'Le buzzer sonne quand le taux de gaz dépasse 40 %.', blocs: 'si taux de gaz > 40 · jouer une note', code: 'if (analogRead(A0) > 400) tone(8, 1000);' },
  ],
  flame: [
    { titre: 'Détecteur de flamme', quoi: 'Une alerte s’affiche dès qu’une flamme est vue.', blocs: 'si flamme > 30 · écrire « FEU ! »', code: 'if (analogRead(A0) > 300) Serial.println("FEU !");' },
  ],
  encoder: [
    { titre: 'Choisir dans un menu', quoi: 'Tourner change de choix, appuyer valide.', blocs: 'menu sur l’écran : suivant = encodeur tourné vers la droite · valider = bouton de l’encodeur', code: 'if (encCran(encDroite)) choix++;' },
    { titre: 'Régler un nombre', quoi: 'La position monte et descend quand on tourne.', blocs: 'position de l’encodeur · afficher', code: 'Serial.println(encPosition);' },
  ],
  pca9685: [
    { titre: 'Bras ou robot à plusieurs servos', quoi: 'Chaque servo a sa sortie : 0 pour la base, 1 pour le coude, 2 pour la pince.', blocs: 'servo n° 0 à 90 ° · servo n° 1 à 45 ° · attendre 500 ms', code: 'pcaServo(0, 0, 90);' },
    { titre: 'Seize LED qui s’allument en vague', quoi: 'Chaque LED monte puis descend, l’une après l’autre.', blocs: 'compter de 0 à 15 · sortie n° i à 100 % · attendre · sortie n° i à 0 %', code: 'pcaSortie(0, i, 4096);' },
  ],
  alim: [
    { titre: 'Des servos qui ne tremblent plus', quoi: 'Le module donne leur courant, la carte ne donne que les ordres.', blocs: 'clique sur l’alimentation, puis « Nourrir avec elle »', code: '// GND du module relié au GND de la carte' },
  ],
  ht16k33: [
    { titre: 'Horloge et écran ensemble', quoi: 'L’heure en gros chiffres et les détails sur un OLED : les deux partagent SDA et SCL.', blocs: 'horloge … h … min sur l’afficheur · écrire … sur l’écran', code: 'segHeure(0, 12, 34, true);' },
  ],
  max7219: [
    { titre: 'Chronomètre à la seconde', quoi: 'Heures, minutes et secondes ensemble.', blocs: 'lancer le chronomètre sur l’afficheur', code: 'segLancer(0, false, 0);' },
    { titre: 'Deux scores', quoi: 'Un joueur à gauche, l’autre à droite.', blocs: 'score … à … sur l’afficheur', code: 'segScore(0, 12, 8);' },
  ],
  tm1637: [
    { titre: 'Horloge', quoi: 'Affiche les heures et les minutes avec les deux-points.', blocs: 'afficher l’heure … : … sur l’afficheur', code: 'tmHeure(12, 34);' },
    { titre: 'Compte à rebours', quoi: 'Le nombre descend de 10 à 0, une fois par seconde.', blocs: 'compter de 10 à 0 · afficher le nombre · attendre 1000 ms', code: 'for (int i = 10; i >= 0; i--) {\n  tmNombre(i);\n  delay(1000);\n}' },
  ],
  display: [
    { titre: 'Compteur', quoi: 'Le nombre s’affiche et augmente chaque seconde.', blocs: 'afficher le nombre · incrémenter · attendre 1 s', code: 'afficherNombre(compteur);' },
  ],
};

/** The ideas for a component, shown in a box after it is added. */
export function ideasFor(type: PartType): Idea[] {
  return IDEES[type] ?? [];
}
