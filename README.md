# Arduino IDE ++

Extension pour l’**Arduino IDE 2.x** : programmer l’Arduino Uno avec des **blocs puzzle** (Blockly), voir le code C++ généré, et **simuler le montage** (LEDs, boutons, buzzer, potentiomètre, afficheur 7 segments) directement dans l’IDE, sans carte.

**📘 [Le guide complet en PDF](docs/Arduino-IDE-plus-plus-guide.pdf)** : toutes les fonctions, 10 tutos en images, des liens cliquables partout.

## Arduino IDE ++ : le logiciel indépendant (Windows)

Arduino IDE ++ (avant : Blocs Studio) fonctionne tout seul, sans l’Arduino IDE : les blocs, le montage, la simulation, un éditeur C++, le moniteur et le traceur série, les cartes et les bibliothèques.

1. Télécharge `Arduino-IDE-plus-plus-Installation-….exe` dans la [dernière version](https://github.com/Pierro0871/Arduino-IDE-/releases/latest), puis ouvre-le.
2. Windows peut afficher « éditeur inconnu » : clique sur **Informations complémentaires**, puis **Exécuter quand même**.
3. Au premier lancement, coche tes cartes. Uno, Nano et Mega sont dans l’installateur, avec les bibliothèques des blocs : pas besoin d’Internet. Les ESP32 se téléchargent.

Pour remplacer l’Arduino IDE :

- **Cartes** : options de la carte avec les réglages conseillés, envoi par Wi-Fi (ESP32), même programme sur plusieurs cartes, fichiers `.bin` et `.hex`, aide pas à pas quand une carte ne répond plus.
- **Éditeur** : explication de chaque mot au survol, `F2` pour renommer partout, `Ctrl+Maj+F` pour chercher dans tous les fichiers, erreurs réparées en un clic.
- **Simuler le C++** : le montage joue ton programme à côté de l’éditeur. Deux fichiers côte à côte, liste des fonctions, retour à l’endroit précédent.
- **Ce qui a changé** : les lignes modifiées depuis le dernier envoi sont marquées ; un clic remet l’ancienne version.
- **Moniteur série** : filtre, erreurs en couleur, commandes en un clic. Quand un ESP32 plante, la cause est expliquée et la ligne du programme retrouvée.
- **Fichiers dans l’ESP32** (Outils) : images, sons, textes et pages web gardés dans la mémoire de la carte. Glisse-les, envoie-les, relis-les.
- **Vrai écran en direct** : dans le Studio d’écran, « Vrai écran » relie la carte branchée. Déplacer un texte le déplace aussi sur le vrai écran.
- **Autonomie** : durée estimée sur pile ou batterie, ce qui consomme le plus, veille ajoutée en un clic (Simuler, section Consommation).
- **Deux cartes** : deux montages simulés ensemble, qui se parlent par ESP-NOW, fils série ou page web.
- **Téléversement expliqué** : chaque étape est dite au moment où elle se fait (compiler, se connecter, envoyer, vérifier, redémarrer), avec une barre, le pourcentage et le temps restant.
- **Port trouvé tout seul** : les ports Bluetooth et COM1 sont ignorés, la puce des ESP32 est lue, et chaque carte reconnue est retenue. Si plusieurs cartes conviennent, une seule question est posée.
- **Arrêter, réessayer** : un envoi peut être arrêté sans abîmer la carte. Après un échec, un bouton réessaie plus lentement, avec le bouton BOOT montré en image, ou comme un ancien Nano.
- **Prévenu à la fin** : l'icône de la barre des tâches se remplit, et Windows te dit quand c'est fini (réglable).
- **Photo vers écran** (Écrans) : dépose une photo, cadre-la, choisis les couleurs. La mémoire utilisée se voit avant l'ajout, et un bouton réduit la photo si elle est trop grande.
- **Régler le vrai écran** (Écrans) : une image de test s'affiche sur l'écran branché. Tu cliques sur ce que tu vois (couleurs échangées, image à l'envers, décalée…) et l'écran se corrige aussitôt, sans renvoyer de programme.
- **Changer d'écran** : photos et dessins sont refaits à la nouvelle taille, et chaque page est montrée avant et après.
- **Accents et signes** : é è ç ° € œ ß Ω π ✓ ★ ♥ et d'autres, sur tous les écrans. Un signe inconnu est signalé, avec un remplacement en un clic.
- **Fenêtres séparées** : le code, le moniteur série ou la simulation dans leur propre fenêtre, sur un deuxième écran par exemple.
- **Copies de sûreté** (Outils) : choisis un dossier, OneDrive ou une clé USB. Tes projets y sont copiés tout seuls, et un clic remet le projet à une date.
- **Fiche du projet** (Fichier) : un PDF avec le montage, le matériel, le câblage fil par fil, le schéma, les blocs et le code.
- **Débogueur** : sur ESP32-S3, C3, C6 et H2 par leur prise USB. Clique à gauche d’une ligne, puis `F5` : la carte s’y arrête et montre ses variables. Il marche aussi sur les blocs : « Bloc suivant » allume le bloc que la carte va faire.
- **Blocs et C++** : côte à côte, change un nombre d’un côté ou de l’autre. Un programme C++ devient des blocs, et les fonctions d’une bibliothèque installée aussi.
- **Sonde et programmateur** : le débogueur marche aussi sur la Zero (prise « Programming »), et avec une sonde sur les MKR, Nano 33 IoT et Uno R4. « Téléverser avec un programmateur » écrit le programme sans le chargeur.
- **Bibliothèques** : « Version… » installe une version précise et la garde.
- **Certificats** (Outils) : ceux des sites https de ton programme, pour les cartes Arduino avec Wi-Fi.
- **Projets en ligne** (Outils) : dossier OneDrive, Google Drive ou Dropbox, et échange de projets avec le site d'Arduino Cloud.
- **Projets** : exemples Arduino et ceux de chaque bibliothèque, bibliothèques `.zip`, projets de l’Arduino IDE ouverts à leur place, projet complet dans un seul fichier.

Le logiciel se met à jour tout seul. L’extension ci-dessous continue d’exister, avec les mêmes fonctions.

## Installation de l’extension

1. Ferme l’Arduino IDE.
2. Enlève l’ancien `.vsix` s’il y en a un, puis copie le fichier `Arduino-IDE-plus-plus-extension-….vsix` de la [dernière version](https://github.com/Pierro0871/Arduino-IDE-/releases/latest) dans le dossier `plugins` (crée-le s’il n’existe pas) :
   - Windows : `C:\Users\<toi>\.arduinoIDE\plugins\`
   - macOS / Linux : `~/.arduinoIDE/plugins/`
3. Relance l’Arduino IDE. Un bouton **Blocs** apparaît dans la barre d’état en bas à gauche
   (ou `Ctrl+Maj+P` → « Arduino IDE ++ : ouvrir l’éditeur de blocs »).

## Utilisation

- **📂 Exemples** : clignotement, jeu Simon (4 LEDs, 4 boutons, buzzer, afficheur de score).
- **▶ Simuler** : compile le programme avec l’arduino-cli intégré à l’IDE puis lance la simulation. Clique sur les boutons virtuels (ou touches 1 à 9).
- **⬇ Écrire dans le sketch** : remplace le `.ino` du sketch ouvert par le code des blocs, puis téléverse normalement (→).
- **Wokwi ↗ / Tinkercad ↗** : copie le code et ouvre le site ; colle-le dans l’éditeur de code. « ⧉ diagram.json » copie le schéma du circuit au format Wokwi.
- Les blocs sont enregistrés dans `blocs.json`, dans le dossier du sketch.

## Bon à savoir

- Les variables sont des nombres entiers (`long`). Les listes contiennent 32 éléments (numérotés de 1 à 32).
- Le bouton virtuel relie la broche au GND : utilise « entrée (bouton) » (INPUT_PULLUP).
- L’afficheur utilise deux 74HC595 chaînés : le premier (relié à l’Arduino) pilote les dizaines.
- La simulation fonctionne pour l’Arduino Uno (ATmega328P).
- Si la compilation échoue avec « arduino-cli introuvable », renseigne le paramètre `blocsArduino.cliPath`.

## Hors ligne

Tout fonctionne **sans connexion Internet** : les blocs, le montage, la simulation, les défis, les exemples, le téléversement et la sauvegarde. Deux fonctions ont besoin du réseau :
- **Importer un projet depuis un lien** (menu ⇪ Partager) ;
- **Wokwi ↗ / Tinkercad ↗** : ce sont des sites web, qui s'ouvrent dans ton navigateur.

## Historique

Une version du projet est gardée au plus toutes les 10 minutes, pendant 7 jours (80 versions au maximum par projet). Le bouton 🕘 Historique permet de restaurer une version. Restaurer ne supprime rien : la version actuelle est gardée aussi.

## Accessibilité

- ⚙ Préférences : taille du texte (normale, grande, très grande) et contraste renforcé.
- Navigation au clavier : Tab pour passer d'un bouton à l'autre, Entrée pour l'activer. La liste des raccourcis est affichée avec la touche ?.

## Projets guidés et glossaire

L'onglet Aide propose 11 projets complets, du débutant à l'avancé (clignotement, compte à rebours, serrure à code, robot simple…). Chacun se lance avec des bulles qui expliquent les étapes. Le glossaire explique les mots techniques (PWM, I2C, pull-up…).

## Exemples de code

Le dossier [`exemples`](exemples) contient 37 programmes faits avec les blocs (radar, météo, horloge, jeux…). Chacun a son dossier : ouvre son fichier `.ino` dans l’IDE.

## Erreurs de compilation

Quand le programme ne compile pas, l'extension explique l'erreur en français simple, indique la ligne, et surligne le bloc fautif. Le message original du compilateur reste disponible.

## Tests unitaires

La catégorie « Tests » contient le bloc « tester … doit valoir … ». Le résultat s'affiche en vert ou en rouge dans l'onglet Aide (« Résultats des tests »).

## Simulation réaliste

- **Bruit de mesure :** un capteur (ultrason, lumière, température, potentiomètre, DHT22) peut donner des mesures légèrement fausses (0 à 20 %).
- **Rebond :** un bouton peut rebondir à l'appui, comme un vrai contact mécanique.
- **Qui consomme le plus ?** : le bilan énergétique classe les composants par consommation.

## Cartes

| Carte | Nom à choisir dans l'Arduino IDE | Bon à savoir |
|---|---|---|
| Arduino Uno, Nano, Mega | le même | |
| Mega 2560 Pro | Arduino Mega or Mega 2560 | Mêmes broches que la Mega. L'ordre des broches du dessin peut différer de ta carte : fie-toi aux numéros imprimés. |
| ESP32 DevKit (ESP32-WROOM-32D) | ESP32 Dev Module | |
| ESP32-S3 (WROOM-1) | ESP32S3 Dev Module | Pas de Bluetooth « série » (HC-05 possible). |
| ESP32-S3 N16R8 | ESP32S3 Dev Module, Flash Size 16MB, PSRAM « OPI PSRAM » | 3 Mo pour le programme. |
| ESP32-C3 SuperMini | ESP32C3 Dev Module, USB CDC On Boot « Enabled » | Sans ce réglage, le moniteur série reste vide. La LED bleue (8) s'allume à l'état BAS. |
| ESP8266 (NodeMCU, ESP8266MOD) | NodeMCU 1.0 (ESP-12E Module) | Fichier › Préférences › URL de gestionnaire de cartes : `http://arduino.esp8266.com/stable/package_esp8266com_index.json`, puis installe « esp8266 ». Une seule entrée analogique (A0), 9 broches. |

## ESP32

L'ESP32 DevKit peut être choisi comme carte : les blocs se traduisent, et le téléversement utilise le cœur ESP32 d'Arduino IDE (à installer dans le gestionnaire de cartes). **La simulation marche aussi**, avec un téléphone à l'écran qui montre la page web, les notifications et le Bluetooth, et qui joue la box et Internet. Elle tourne sur une puce de remplacement (ATmega2560) : la vraie vitesse, la vraie mémoire et la portée radio de l'ESP32 ne sont pas simulées, et le code tapé à la main ne l'est pas non plus. En passant de l'Uno à l'ESP32 (ou l'inverse), les fils et les broches écrites dans les blocs changent tout seuls. Le câblage automatique alimente les modules en 3,3 V (3V3), ou en 5 V (VIN) pour ceux qui en ont besoin, et le vérificateur signale ce qui peut abîmer la carte : 5 V sur une broche, broche qui empêche le démarrage, entrée seulement (D34, D35, VP, VN).

## Mode présentation

Le bouton **Présenter** (en haut) passe en plein écran : le texte et les blocs sont agrandis, les menus disparaissent. Pour revenir, appuie sur **Échap** ou sur le bouton « Quitter ». Pratique pour projeter le cours à un groupe.

## Analyse du code

Dans l'onglet Aide, **🔍 Analyse du code** relit le programme généré et signale les habitudes à corriger, en français simple :

- une variable créée mais jamais utilisée ;
- un `delay` d'une seconde ou plus dans `boucle` (le programme est figé pendant ce temps) ;
- une broche utilisée sans avoir été configurée (`pinMode`) ;
- une sortie `analogWrite` sur une broche sans PWM (~) ;
- un `Serial.print` sans `Serial.begin`.

Clique sur un résultat : le bloc concerné est surligné.

## Fiches des composants et alimentation

Quand tu cliques sur un composant, sa **fiche** indique son rôle, sa tension, son courant typique et un bouton pour chercher sa datasheet. Les valeurs sont des ordres de grandeur : vérifie celles de ton modèle exact.

Dans l'onglet de consommation, l'extension estime la **tension d'alimentation** et la **température du régulateur** de l'Arduino. Une pile 9 V chauffe, car le régulateur transforme l'excès de tension en chaleur. Coche **pile usée** pour voir une pile qui faiblit : une alerte apparaît si la tension devient trop basse. Ce sont des estimations pour comprendre, pas une mesure.

## Exporter le programme

Le menu **⇩ Exporter…** propose, en plus des images :

- **Projet PlatformIO (C++)** : crée `platformio.ini` et `src/main.cpp` dans le dossier que tu choisis. Le programme est le même qu'avec l'IDE ; PlatformIO te permet de travailler dans VS Code ou en ligne de commande.
- **Programme MicroPython (main.py)** : pour un ESP32 ou une Raspberry Pi Pico. La conversion couvre les broches, `delay`, les boucles, les tests et `Serial.print`. Ce qui n'a pas d'équivalent direct (son, PWM, lecture analogique, écran, `map`…) reste en commentaire, marqué « NON CONVERTI », et la liste s'affiche dans la barre d'état. Vérifie ces lignes avant de téléverser.

## Modes d'édition du montage

La barre du montage propose trois modes :

- **✋ Normal** : comme avant. Clique ou tire depuis une broche pour brancher un fil, déplace un composant en le glissant.
- **▭ Sélection** : glisse un cadre sur le montage pour prendre plusieurs composants et fils à la fois. Maj + clic ajoute ou retire un élément. Glisse un élément sélectionné pour déplacer tout le groupe, et Suppr efface tout ce qui est sélectionné.
- **✎ Crayon** : glisse depuis une broche, trace le fil à main levée, et relâche sur une autre broche. Le fil garde la forme de ton tracé.

Le menu **fond** (à côté) change la couleur du fond du montage : blanc, gris ou noir. Utile quand un composant noir se voit mal sur le fond sombre.

**🗑 Tout effacer** vide le montage (la carte reste). Ctrl+Z revient en arrière, et ↶ ↷ annulent et refont les modifications.

## Effets sur les dessins OLED

Dans l'éditeur de dessins (🎨 Dessins), le bouton **✨ Effets** crée des images d'animation à partir de l'image affichée :

- **Glisser** : l'image glisse dans l'un des 8 sens (gauche, droite, haut, bas et les diagonales). En mode « boucle sans trou », elle revient à sa place à la fin, sans à-coup.
- **Clignoter** : l'image alterne avec son négatif.
- **Rideau** : l'image se révèle derrière un rideau qui se déplace dans le sens choisi.
- **Apparition pixel par pixel** : les pixels s'allument un à un, toujours dans le même ordre.

Les images créées s'ajoutent après l'image courante, ou remplacent toutes les images. Tu peux ensuite les retoucher au crayon.

## Animations sur l'afficheur LCD et import d'images OLED

- **Animation par afficheur** : clique sur un afficheur LCD dans le montage, puis choisis une animation dans le champ « Animation ». Elle tourne dans `loop()` du programme généré. « Créer ou modifier les animations… » ouvre l'éditeur d'animations.
- **Mode code** : le bouton ⌨ Mode code (au-dessus des blocs) ouvre le programme en C++ et le rend modifiable. Ton texte remplace alors le programme : la compilation et le téléversement l'utilisent. Il ne revient pas dans les blocs. Pour revenir aux blocs, clique sur « Revenir aux blocs ».
- **Images pour l'écran OLED** : dans 🎨 Dessins, « Importer une image » charge un PNG ou un JPG et le convertit en noir et blanc pour l'écran 128×64, à l'image courante. « dégradés (tramé) » répartit les gris en points ; « net (seuil) » donne un noir et blanc franc.

## Écrans et composants

- **Écran OLED 128×32** : l'inspecteur de l'écran propose 128×64 ou 128×32. Le simulateur affiche l'écran avec sa vraie hauteur (32 lignes). Chaque dessin a sa taille (choisie à la création) ; le code signale un dessin qui ne correspond pas à l'écran.
- **Icônes** : 🎨 Dessins → « Insérer l’icône » ajoute au centre de l'image un dessin prêt à l'emploi (soleil, cœur, flèches, pluie, coche, croix, alerte).
- **Caractères LCD importés** : dans 🔣 Caractères LCD, « Importer une image » convertit une image en caractère 5×8.
- **Défilement LCD dans tous les sens** : le bloc « faire défiler… » a un champ « vers » (gauche, droite, haut, bas). Vers le haut ou le bas, le texte passe d'une ligne à l'autre.
- **Broches libres** : l'inspecteur d'un composant liste les broches de la carte qu'aucun composant n'utilise.
- **Composants sur fond noir** : un halo clair garde visibles les composants noirs.

## Valeur des résistances

Clique sur une résistance : le menu **Valeur** propose la série standard (de 10 Ω à 1 MΩ, par exemple 4,7 kΩ ou 330 Ω). Pour une valeur exacte, écris-la dans **Autre valeur** et choisis l'unité (Ω, kΩ ou MΩ), puis clique sur **Appliquer**. L'étiquette du composant et l'analyse du montage (courant des LEDs) se mettent à jour.

## Choisir l'alimentation

Le panneau de consommation (onglet Montage, « Alimentation ») indique l'alimentation conseillée selon le courant maximum du projet : le port USB de l'ordinateur jusqu'à 400 mA, un chargeur USB de 1 A ou plus jusqu'à 900 mA, sinon une alimentation 5 V 2 A. Les moteurs et les servos demandent toujours une alimentation séparée, avec le GND commun à l'Arduino. Avec une pile 9 V, un avertissement indique quand elle ne tiendra pas longtemps.

## Idées de code et infobulles

- **Idées de code** : quand tu ajoutes un composant, une boîte propose des idées pour s'en servir (clignoter, compter les appuis, balayage d'un servo…), avec les blocs à utiliser et un court exemple de code. Clique sur une idée pour la lire.
- **Infobulles** : laisse la souris sur un bloc pour lire ce qu'il fait.
- **Menu des broches** : « allumer la LED broche » affiche le nom de la LED branchée sur chaque broche (par exemple « 9 · Alarme »), pour la retrouver dans la liste.
- **Nouveaux blocs de maths** : « fonction trigonométrique » (sin, cos, tan, et leurs inverses asin, acos, atan, en degrés) et « convertir à l'échelle » (remet une valeur d'une plage dans une autre, comme un capteur de 0 à 1023 vers 0 à 255).

## Ranger et câbler

- **⊞ Ranger** (barre du montage) : place les composants en colonnes à droite de la carte. Ceux qui sont enfoncés dans la plaque d'essai restent en place. Ctrl+Z annule.
- **Broche conseillée** : l'inspecteur d'un composant propose la broche libre la mieux adaptée (PWM pour une LED, analogique pour un capteur, numérique pour les autres), avec le bouton « Brancher là ».
- **Mode code → blocs** : en revenant des blocs au mode code, le code modifié est repris dans les blocs. Ce qui ne se traduit pas reste en C++ et le message l'indique.

## Corrections en un clic

La liste « Vérification du montage » propose des corrections en un clic quand c'est possible :
- LED avec une résistance qui ne convient pas : **Mettre 220 Ω** (ou la valeur conseillée pour la couleur) règle la résistance.
- Deux broches reliées par un fil : **Retirer ce fil** enlève le fil fautif.

## Dessiner sur l'écran OLED

Blocs du montage pour l'écran OLED : texte placé au pixel près (taille 1 à 4, normal ou gras), pixel, ligne, rectangle et cercle (vide, plein ou effacé), barre de progression, jauge à aiguille, et courbe qui défile (une mesure par tour de boucle). Ces blocs gardent une image de l'écran en mémoire (1 Ko sur un 128×64) ; elle n'est ajoutée au programme que si un de ces blocs est utilisé.

## Écran LCD à 16 broches

« + Autres… » → « Écran LCD 16×2 à 16 broches » : l'écran sans module I2C, branché directement. Câblage automatique : RS 7, E 6, D4 à D7 sur 5, 4, 3, 2, RW et V0 au GND, A au 5V, K au GND. V0 au GND donne le contraste maximal ; pour le régler, mets un potentiomètre de 10 kΩ (5V et GND aux bornes, curseur sur V0). Dans l'inspecteur d'un LCD, « Branchement » passe d'un mode à l'autre.

## Connecter la carte

« 🔌 Ma carte » (à côté du choix de carte) cherche les cartes branchées en USB. Il dit quelle carte est reconnue, propose de choisir le bon modèle, et liste les causes courantes quand rien n'est trouvé (câble de charge seule, pilote CH340, prise USB). En cas d'échec du téléversement, l'erreur est expliquée en clair (carte qui ne répond pas, port occupé, programme trop gros, carte non installée). La détection utilise arduino-cli : réglage `blocsArduino.cliPath` s'il n'est pas trouvé.

## Mettre à jour l'extension

« ⟳ Mise à jour » (dans la barre du bas de l'Arduino IDE, à côté de « Blocs », ou commande « Arduino IDE ++ : chercher une mise à jour ») cherche la dernière version publiée sur GitHub (Releases du dépôt). Si elle est plus récente, elle est téléchargée dans le dossier des plugins de l'Arduino IDE ; l'IDE se ferme puis se rouvre tout seul (il demande d'abord d'enregistrer les fichiers modifiés ; si tu annules, il ne redémarre pas). Chaque redémarrage est noté dans `%USERPROFILE%\.arduinoIDE\blocs-arduino-maj.log`. L'ancienne version n'est retirée qu'une fois la nouvelle enregistrée.

## Bibliothèques Arduino

« 📚 Bibliothèques Arduino » ouvre une page entière de l'IDE (depuis la fenêtre d'accueil, le bouton de Blocs ou la commande « Arduino IDE ++ : bibliothèques »). Elle liste les bibliothèques installées (avec un filtre) avec leur version et leur taille, signale celles qui ont une nouvelle version, et permet de les mettre à jour une par une ou toutes d'un coup, de les supprimer (avec confirmation), d'en chercher et d'en installer. Une barre et un journal montrent l'avancement ; en haut, la place prise par les bibliothèques et l'espace libre du disque. Tout passe par arduino-cli (fourni avec l'Arduino IDE).

## Fenêtre d'accueil

Au démarrage de l'Arduino IDE, l'accueil s'affiche en premier : projet vide, assistant, jeux, exemples en images, mes projets, leçons, « Écrire en C++ », et « Carte et réglages » (ma carte, bibliothèques, mise à jour, préférences). Ton choix ouvre un **nouveau programme** dans une nouvelle fenêtre, puis l'ancienne se ferme ; « Reprendre mon dernier programme » garde celui d'avant. Décoche « Afficher l'accueil au démarrage » pour ne plus le voir ; il reste accessible par 🏠 ou par la commande « Arduino IDE ++ : accueil » (Ctrl+Maj+P).

## Adresse I2C, rétroéclairage, luminosité

Dans l'inspecteur d'un LCD I2C ou d'un OLED, « Adresse I2C » choisit l'adresse du module (0x27 ou 0x3F pour un LCD, 0x3C ou 0x3D pour un OLED) : si l'écran reste vide sur la vraie carte, essaie l'autre. Blocs : « rétroéclairage de l'écran : allumé / éteint » (LCD I2C) et « luminosité de l'écran : … % » (OLED). Le simulateur suit les deux.

## Signaler un problème

Fenêtre d'accueil → « Signaler un problème », ou commande « Arduino IDE ++ : signaler un problème » : la page GitHub d'un nouveau rapport s'ouvre, déjà remplie avec la version, l'IDE, le système, les cartes branchées et le journal des mises à jour (ton dossier personnel est remplacé par ~). Il reste à décrire le problème. Il faut être connecté à GitHub.

## Comment câbler chaque broche

Clique sur un composant : le tableau « Câblage broche par broche » de l'inspecteur liste chaque broche, où elle doit aller (une broche, une broche ~ PWM, une entrée analogique, 5V, GND, SDA/SCL, par une résistance…) et où elle est branchée maintenant, avec ✓ quand c'est bon et ✕ sinon. Survoler une broche du montage donne aussi son rôle.

## Afficheur TM1637 et OLED SH1106

- « + Autres… » → « Afficheur 4 chiffres TM1637 » : l'afficheur d'horloge à 4 fils (CLK, DIO, VCC, GND), câblé tout seul. Blocs : afficher un nombre (-999 à 9999), afficher l'heure avec les deux-points, luminosité (0 à 7), effacer. Pas besoin de bibliothèque ; simulé.
- OLED 1,3 pouce : dans l'inspecteur de l'écran, « Puce » → « SH1106 ». Ces écrans ressemblent aux SSD1306 mais ont une autre puce : avec le mauvais réglage, l'image est décalée ou brouillée.

## Mettre un dessin ou une animation dans le programme

Dans l'éditeur de dessins (🎨) et dans celui des animations LCD, le bouton « ➕ Ajouter au programme » pose le bon bloc : un dessin d'une image s'affiche « au démarrage », un dessin animé et une animation LCD se jouent dans « répéter indéfiniment ». S'il n'y a pas encore d'écran dans le montage, il est ajouté et câblé. Le code C++ suit tout seul ; tu peux ensuite déplacer le bloc où tu veux.

## Développement

```
npm install
npm run package
```

Publier une version : change `version` dans `package.json` et pousse sur `main`. Le workflow `.github/workflows/release.yml` construit le `.vsix` et crée la Release GitHub `vX.Y.Z` ; le bouton « Mise à jour » la trouve ensuite. Une version déjà publiée n'est pas republiée.

## Écrans : nouveautés
- **Dessins OLED** : outils trait, rectangle, cercle, remplir ; annuler/refaire (Ctrl+Z / Ctrl+Y) ; décaler avec les flèches ; image d’avant en transparence ; animations toutes prêtes (balle, chargement, cœur, texte qui défile, compte à rebours, clin d’œil) ; bouton « ? Aide ».
- **LCD 16×2** : écrire au centre, effacer une ligne, barre de progression, symboles (flèches, degré, pavé, caractères perso), curseur, **menu** à deux boutons.
- **Luminosité** : réglette ☀ dans l’inspecteur de l’OLED et du TM1637 (valeur au démarrage).

## Écrans : pages, menus, aides (LCD 16×2, 20×4, OLED)
Blocs « Mon montage » : page d’accueil (titre, effet), texte aligné, valeur avec unité, texte qui clignote si alerte, icônes prêtes, gros nombres (LCD), veille de l’écran, **pages** (changement au bouton ou toutes les N s, avec glissement sur LCD 2 lignes), **menu** (choix + actions dans les blocs) et **réglage de valeur**.
- **Assistant d’écran** (🧩, dans l’inspecteur de l’écran) : 7 mises en page prêtes avec aperçu (accueil, menu, pages, mesure, alerte, gros nombre, veille). Exemples « station météo à pages » et « menu sur écran LCD ». Le réglage de valeur peut être gardé en mémoire (EEPROM).
- **Encodeur rotatif KY-040** : blocs « tourné vers la droite/gauche », position, bouton ; fonctionne avec les menus.
- Moniteur série : heure devant chaque ligne, bouton copier. Barre d’outils : boutons rares rangés dans « ⋯ Plus ».
- **Matrice de LEDs 8×8 / 16×8** (ruban WS2812 en grille, zigzag possible) : pixel, lettre, texte qui défile, icônes. Correction : pause entre deux envois au ruban.
- Bouton en mode **interrupteur** (reste appuyé) dans l’inspecteur.
- Capteurs de **son, gaz, flamme**. Correction : le capteur de lumière/température donne la bonne valeur dès la première lecture dans setup().
- Import C++ → blocs : `switch`, constantes de broches (`const int LED = 9;`, `#define`). 3 nouvelles leçons guidées (menu LCD, dessin, matrice).
- 3 nouveaux exemples (matrice, alarme gaz, volume à la molette). Le texte aligné s’écrit d’un coup (plus de scintillement).
- **Écran couleur TFT 2,8" (ILI9341, SPI)** : fond, texte (tailles, couleurs), rectangles, cercles, lignes, points, barre ; couleurs toutes prêtes ou mélangées ; simulé (Uno/Nano/Mega) ; exemple « tableau de bord couleur ».
- Pages, menu, texte aligné, valeur, icônes, veille : aussi sur l’écran TFT.
- Quand on ajoute un écran, la boîte d’idées propose d’ajouter d’un clic les modules qui vont bien (thermomètre, bouton, encodeur…).

## Éditeur de menus (🧭)
Bouton « 🧭 Menus » (ou dans l’inspecteur de l’écran) : écrans et sous-menus en **arbre** (glisser pour réordonner) ou en **carte** (flèches de navigation), **aperçu cliquable**. Chaque choix peut aller à un écran, lancer des blocs, régler une valeur (nombre, oui/non, liste, gardée en mémoire) ou revenir. Pages d’information vivantes. Navigation : 2 ou 4 boutons, encodeur, joystick ou clavier. Barre de titre, défilement ▲▼, icônes, glissement (LCD 2 lignes), retour au départ ou veille sans appui. « Ajouter au programme » crée les blocs et ce qui manque au montage ; le code C++ est une machine à états qui ne bloque pas le programme. LCD, OLED et TFT.
Simulateur : la mémoire EEPROM est maintenant simulée (avant, un programme qui y écrivait restait bloqué).
- **Animations prêtes** : LCD/OLED/TFT (barre de chargement, points, roue, va-et-vient, 3-2-1, clignote), afficheur 4 chiffres (tour, chargement, compteur, 8888), matrice (pluie, vague, chargement, cœur, étincelles).
- **Télécommande infrarouge** (récepteur + télécommande cliquable dans la simulation) : touche appuyée, code reçu ; décodage NEC par interruption (toutes broches sur Uno/Nano) ; navigation des menus à la télécommande.
- **Lecteur MP3 DFPlayer Mini** : jouer une piste, en boucle, un dossier, volume, pause/reprendre/stop/suivante/précédente ; simulé (le module affiche ce qu’il joue).
- **Graphiques TFT** : jauge à aiguille, courbe qui défile, boutons dessinés (normal / sélectionné).
- Menus : choix protégé par un **code secret**, **confirmation** « Sûr ? », plusieurs menus dans un même programme.
- **Glissements** entre écrans et pages aussi sur **OLED** (l’ancienne image sort, la nouvelle entre) et **TFT** (l’image monte et sort, défilement matériel simulé).
- **Carte micro SD** : ajouter une ligne à un fichier, tableau CSV (temps ; valeurs), effacer, existe ?, carte prête ? ; simulée (carte FAT16 en mémoire, fichiers visibles avec « 📂 Voir les fichiers de la carte »), partage le bus SPI avec l’écran TFT.
- **C++ en direct à côté des blocs** (bouton « ⫽ C++ à côté ») : mis à jour à chaque changement ; le bloc choisi surligne ses lignes, un clic sur une ligne retrouve son bloc.
- **Mini-jeux** : exemples « dino qui saute » (LCD) et « attrape les pommes » (matrice 8×8) ; bloc « écrire … colonne … ligne » pour placer un personnage ; bloc « si … alors … sinon … » (valeur). Correction : un exemple garde la forme de sa matrice de LEDs.
- **Éditeur de page visuel** (🖼 Page) : place à la souris textes, valeurs (variable + unité), barres et icônes sur une image de l’écran (LCD, OLED, TFT), glisser pour déplacer ; les blocs vont dans la boucle, au démarrage ou dans une page de menu.
- **Bibliothèques officielles** (case dans l’inspecteur de l’écran) : le code du LCD I2C utilise LiquidCrystal_I2C, celui de l’OLED SSD1306 utilise Adafruit SSD1306 + GFX ; tout le reste (menus, pages, dessins, gros chiffres) continue de marcher ; simulés. Message clair si la bibliothèque manque au téléversement.
- **Accueil** (🏠) : exemples en cartes par thème (premiers pas, écrans et menus, mini-jeux, capteurs, son), leçons guidées, nouveau projet ; s’ouvre sur un projet vide (désactivable). Finitions : boutons arrondis avec survol, thème sombre retravaillé, fenêtres avec ombre.
- **Commandes des menus proposées** : en ajoutant un menu (ou un bloc menu sans commandes), une fenêtre demande comment naviguer — 2, 3 ou 4 boutons, potentiomètre + bouton, encodeur, joystick, télécommande, clavier — puis ajoute au montage ce qui manque, le branche et remplit le bloc. Nouveau bloc « potentiomètre tourné d’un cran ? ».
- **Animations personnalisées** : dans « 🔤 Animations LCD », « ✨ Depuis un modèle… » (barre de chargement, chargement…, roue, va-et-vient, 3-2-1) puis « ⧉ Dupliquer » et redessiner ; dans les dessins OLED, « ⧉ Dupliquer ». Le bloc « animation … sur l’écran » propose ensuite tes animations (LCD et OLED) à côté des animations prêtes, jouées pendant la durée choisie.
- **Sprites (👾)** : dessine tes propres jauges (fond + aiguille qui tourne), barres (vide + pleine), icônes à états (une image par niveau), boutons (relâché / appuyé), chiffres (police 0-9, -, :), personnages (poses), curseurs et images ; chaque pièce se redessine (crayon, remplir, trait, rectangle, miroir, palette de couleurs sur TFT) ; aperçu avec la valeur ; bibliothèque personnelle pour tous tes projets. Blocs : afficher un sprite, une valeur, un bouton, un nombre, effacer, collision entre sprites (OLED et TFT).
- Sprites aussi sur **LCD** (cases 5×8, chargées dans les caractères perso ; barre en cases) et sur la **matrice de LEDs** (couleurs) ; **curseur de menu dessiné** (éditeur de menus → Curseur) ; bibliothèque **exporter / importer** (texte à copier-coller).
- **Importer des images** dans les sprites (📥 Importer une image…) et les dessins OLED : PNG, JPG, BMP, GIF, et formats monochromes **XBM**, **PBM** (P1/P4), **tableaux C** (image2cpp / Adafruit drawBitmap, ou octets verticaux SSD1306) — en fichier ou collés ; seuil ou tramé, inverser, la pièce prend la taille de l’image ; couleurs de l’écran sur TFT et matrice.
- **Dégradés et motifs** dans les éditeurs de sprites et de dessins : remplir une zone (ou tout) avec un dégradé (→, ↓, ↘, rond) ou une trame (trame fine, points réguliers, points au hasard, damier, lignes, colonnes, hachures, quadrillage, briques), densité réglable ; **brosse motif** ; **contour** et **ombre** en un clic.
- **Blocs de remplissage** : OLED « remplir un rectangle/cercle avec un motif ou un dégradé tramé » ; TFT « remplir avec un motif » (2 couleurs) et **vrai dégradé de couleurs** (→ ↓ ↘ rond, 65 000 couleurs) ; **fonds animés** (étoiles, pluie, neige, scintillement) sur OLED et TFT.
- Sprites **TFT en couleurs libres** (65 000 couleurs, vrais dégradés, images importées en couleurs réelles) et sprites **OLED en 4 niveaux de gris** (bloc « faire briller … en gris »).
- **Raccourcis clavier partout** : sur les blocs Ctrl+C/X/V/D, Ctrl+Z/Y (et Ctrl+Maj+Z), Suppr ; dans les champs de texte Ctrl+A/C/X/V/Z ; F5 ou Ctrl+Entrée simuler, Ctrl+S écrire dans le sketch, Ctrl+U téléverser, Ctrl+E C++ à côté, Ctrl+F chercher un bloc, F1 / ? la liste. **Lumière du LCD 16×2** : écran 16 broches avec « lumière réglable » (A sur une broche ~) et bloc « lumière de l’écran : … % ».
- **1.67** : nouvelle présentation — une seule barre en haut (Projet ▾, carte, Simuler, Téléverser, Outils ▾, ⚙), bouton « ➕ Ajouter » avec une palette de composants rangée par familles et une recherche, menu « 🖥 Écrans » pour les dessins, sprites, pages et menus, onglets avec icônes.
- **Fenêtres retouchées** (fond flouté, titres, champs arrondis) et **thème sombre soigné** (blocs, menus, panneaux).
- **30 animations LCD 16×2 toutes prêtes** (chargements, texte, vague, égaliseur, pluie, feu, glouton, cœur, balle, pong…), animations LCD **5 fois plus petites** en mémoire, bouton **« ⇅ à toutes »** pour mettre la même durée sur toutes les images, **lumière du LCD réglable en un clic** (curseur dans la fiche de l’écran), boutons Menus et Page dans la fenêtre de l’écran LCD.
- Bloc **« 📈 graphique »** pour LCD, OLED et TFT (courbe, barres qui défilent, cadran, barre, gros chiffres, avec titre et unité, mise en page automatique). **Bulle « Câblage modifié »** : à chaque changement, elle dit quels fils sont ajoutés, enlevés ou déplacés.
- Onglet **« 🔗 Câblage »** : ce qu’il faut débrancher et brancher sur la vraie carte depuis la dernière fois (case à cocher par fil, bouton « C’est fait sur ma carte », pastille avec le nombre de changements), puis tout le câblage composant par composant, avec les broches changées surlignées ; imprimable.
- **Contraste du LCD** : aide « Toutes les cases s’allument ? » dans la fiche de l’écran, note sur V0 dans le câblage (résistance de 1 à 2,2 kΩ), option **« contraste réglable »** (V0 sur une broche ~, curseur, bloc « contraste de l’écran »), et le simulateur montre l’effet du contraste.
- Au démarrage, l’ancien projet est bien fermé : la commande de fermeture utilisée n’existait pas dans l’Arduino IDE, c’est maintenant celle de l’IDE (Ctrl+W).
- Après une mise à jour, l’Arduino IDE **redémarre tout seul** (commande « Quitter » de l’IDE, Ctrl+Q) : avant, la commande utilisée n’existait pas et il fallait le relancer à la main.
- **Mise à jour automatique** (au démarrage, une fois par jour, propose la nouvelle version), **erreurs de téléversement expliquées avec un bouton qui répare** (installer la bibliothèque manquante, réessayer, gestionnaire de cartes ; vérification rapide avant le téléversement), **vitesse de simulation** ×0,1 à ×10 et bouton **pause**.
- Pendant la simulation, **la valeur des variables s’affiche sur les blocs** (étiquettes jaunes) en plus du bloc en cours allumé ; **multimètre** : survoler une broche (même déjà câblée) donne sa tension, et sur une LED le courant qui la traverse.
- **Recherche de blocs** en haut de la liste des catégories (Ctrl+F) : tape « attendre », « écran », « allumer led »… et glisse le bloc trouvé (Ctrl+Maj+F cherche dans tes blocs). **Ranger les blocs** (menu Outils) : blocs oubliés hors du programme, variables jamais utilisées, alignement propre.
- Catégorie **« Modèles »** : 14 petits programmes tout faits avec les composants de ton montage (LED qui clignote, appui = lumière, interrupteur, potentiomètre → LED ou servo, veilleuse, alarmes, afficher une mesure, courbe, cadran, compteur d’appuis). Correction : bloc graphique + autre bloc d’écran dans le même programme.
- **« 🩺 Tester ma carte »** (menu Outils) : envoie un programme de test fait avec ton montage (chaque sortie montrée à tour de rôle, chaque entrée écrite sur le moniteur série), une liste « ça marche ? oui / non » avec le conseil de réparation pour chaque « non », puis remet ton programme.
- **« 🍞 Monter sur une plaque d’essai »** (menu ⋯ du montage) : les petits composants (LED, résistance, bouton, buzzer, potentiomètre, capteurs) sont plantés dans la plaque sans court-circuit ni chevauchement, et leurs fils partent des trous de la même colonne, comme sur ta table.
- **Nouveau design façon Adobe** : thème gris foncé (par défaut, au choix dans Affichage > Thème), **vraie barre de menus** (Fichier, Édition, Montage, Blocs, Simulation, Carte, Affichage, Aide avec sous-menus et raccourcis), **icônes au trait** à la place des émojis, **barre d’état** en bas (messages, carte, mémoire Flash utilisée, zoom, simulation, problèmes).
- **Barre d’outils à gauche du montage** (déplacer V, sélection S, fil au crayon P, mesurer M, ajouter A, plaque d’essai, ranger, zoom) et **barre d’options** qui change selon l’outil ou l’objet choisi (couleurs du fil, propriétés et suppression d’un composant, forme des fils, câblage automatique, fond).
- **Panneaux empilés et repliables** à droite (Propriétés, Vérification, Variables, Moniteur série, Consommation ; l’état est retenu) et **espaces de travail** (en haut à droite ou Affichage > Espace de travail) : Tout, Blocs, Montage, Simulation, Code C++.
- **Accueil façon Adobe** : colonne à gauche (Nouveau projet, Ouvrir, Accueil, Récents, Apprendre, Exemples), démarrage rapide, **projets récents en vignettes**, leçons et exemples en cartes.
- Correction : l’accueil ne passe plus au-dessus des fenêtres d’édition.
- **Moniteur série graphique** : bloc « 📈 tracer les courbes » (jusqu’à 3 valeurs nommées, compatible avec le Traceur série de l’Arduino IDE sur la vraie carte), courbes avec **min / moyenne / max**, boutons **Figer**, **Effacer** et **Copier en CSV**.
- **Assistant de projet** (Fichier › Assistant, ou l’accueil) : station météo, veilleuse, alarme de mouvement, ventilateur automatique, radar de recul, détecteur de gaz, horloge, sonomètre, compteur ; au choix sans écran, LCD ou OLED, avec ou sans buzzer : le montage est câblé et les blocs écrits. **Nouveau projet** démarre vraiment un projet vide.
- **Mes polices** (Écrans › Dessiner › Mes polices) : dessine tes propres lettres en 5×7, 8×12 ou 10×16 (partent des lettres de base ; effacer, inverser, décaler, gras, aperçu), puis bloc **« écrire avec la police »** sur OLED et écran couleur (taille, couleur, accents et °).
- **Créateur de jeux** (Fichier › Créer avec de l’aide › Créateur de jeux, ou l’accueil) : course d’obstacles, attrape les pommes, serpent, casse-briques sur écran OLED, avec écran de début, score, **record gardé dans la carte** et sons ; bloc **« 🎮 jouer au jeu »** avec vitesse réglable.
- **Écran tactile** : composant « Tactile XPT2046 » (broches T_ de l’écran TFT), blocs **écran touché ?**, **position du doigt** et **zone touchée** (pour des boutons dessinés) ; dans le simulateur, clique sur l’écran couleur avec la souris.
- **Wi-Fi ESP32** (catégorie Wi-Fi) : se connecter, adresse de la carte, **page web** avec **boutons** (« quand on clique le bouton web… ») et **valeurs mises à jour toutes seules** à ouvrir sur le téléphone, **heure d’Internet** (Paris, été/hiver).
- **Palette de commandes** (Ctrl+K) : tape « téléverser », « oled », « plaque », « vitesse 2 », « thème »… puis Entrée : toutes les commandes des menus et tous les composants.
- **Capteur d’humidité du sol** (composant, bloc, réglage dans le simulateur) et projet **« Arrosage automatique »** dans l’assistant (capteur + pompe sur relais + écran).
- **Accéléromètre MPU6050** : blocs **inclinaison** (avant/arrière, gauche/droite), **secoué ?** et **accélération** ; dans le simulateur, deux curseurs d’inclinaison et un bouton « secouer » (adresse 0x69 automatique s’il y a une horloge).
- **Erreurs de blocs claires** : les blocs à problème ont une icône « ! » et une phrase simple (bloc hors du programme, valeur manquante, composant absent ou pas branché…), listés dans Vérification avec **Montrer** et **🔧 Réparer** (accrocher, valeur par défaut, câbler automatiquement).
- **Explication du code** : en survolant une ligne du C++, une bulle explique en français ce qu’elle fait et quel bloc l’a écrite ; clic droit sur un bloc › **« ❓ Que fait ce bloc ? »** : son rôle, son code ligne par ligne expliqué et les fonctions prêtes qu’il utilise.
- **Ma bibliothèque de blocs** : clic droit sur un bloc › « ⭐ Garder dans ma bibliothèque » (avec les blocs en dessous et ses variables) ; catégorie « Ma bibliothèque » dans tous tes projets ; fenêtre pour renommer, supprimer, exporter et importer.
- **Animations entre écrans** : bloc « ✨ afficher avec l’effet » (glisser, balayage, rideau, volet, dissolution, fondu) sur OLED, LCD et écran couleur. Correction : les **boutons de zoom et la corbeille** des blocs s’affichent (leurs images sont maintenant dans l’extension).
- **Bluetooth HC-05** : composant avec un petit **téléphone simulé** (écris un message, lis les réponses), blocs **quand un message Bluetooth arrive**, **message reçu** (texte, nombre, « = on ? ») et **envoyer par Bluetooth**.
- **Nouveaux capteurs** : **capteur de pluie**, **potentiomètre à glissière**, **balance HX711** (poids en grammes, tare) et **servo 360°** (case « rotation continue » + bloc vitesse) ; tous simulés.
- **Jeux avec tes sprites** : dans le créateur de jeux, choisis tes sprites OLED pour le **joueur** et l’**objet** ; **commande au potentiomètre ou par inclinaison** (MPU6050 ; dans la course, secouer = sauter). Le bloc « jouer au jeu » a une entrée « position ».
- **Tutoriels vidéo intégrés** (Aide › Tutoriels vidéo, ou l’accueil) : un pointeur joue les étapes en vrai dans l’IDE avec une légende (LED qui clignote, bouton et LED, station météo sur écran, envoyer sur la carte) ; pause, arrêt, et ton projet revient à la fin.
- **Machine à états** (Blocs › Machine à états) : des étapes et des flèches à dessiner ; chaque étape a ses actions en arrivant (LED, bip, texte sur l’écran, relais, servo), chaque flèche sa condition (bouton, après un temps, capteur, ou à compléter) ; « Écrire les blocs » fait tout le programme.
- **Tableau de bord TFT** (Écrans › Pages et menus › Tableau de bord) : place à la souris des textes, valeurs, cadrans, barres, courbes et **boutons tactiles** sur l’écran couleur (taille, couleur, capteur ou variable), puis « Écrire les blocs ».
- **Fenêtres d’édition façon Photoshop** (dessins, sprites, animations LCD) : les outils sont dans une colonne d’icônes à gauche de la zone de dessin (nom au survol), la zone de dessin est posée sur un fond de travail en damier.
- **Vue photo du montage** (menu ⋯ du montage ou Montage › Vue photo) : le montage posé sur une table en bois, fils épais et brillants avec leur ombre, composants en relief, sans les points de broches ; pour le reproduire facilement.
- **Vérification avant téléversement** : si quelque chose cloche (erreur de montage, bloc à problème, mémoire presque pleine, alimentation trop faible, vraie carte pas câblée comme le montage), une liste s’affiche avec « Voir » avant d’envoyer ; sinon le programme part directement.
- **Éditeur de mélodie** (Blocs › Éditeur de mélodie, ou clic droit sur « jouer la mélodie ») : un piano de 2 octaves à cliquer (on entend la note), durées de la ronde à la double croche, silences, notes à choisir, remplacer, déplacer, écouter au tempo voulu.
- **Afficheur 7 segments (1 chiffre)** branché en direct (cathode commune, une résistance par segment) : blocs **afficher le chiffre** (0-9, A-F), **point** et **éteindre**, simulé.
- Consommation : graphique du courant pendant la simulation, pic, et pile restante après 1 h / 8 h / 1 jour / 1 semaine.
- Fichier › Créer avec de l’aide › Dis-moi ce que tu veux : une phrase (« allume la LED quand il fait noir ») → montage + blocs.
- 6 tutoriels vidéo en plus (servo, OLED, menus, capteurs, Bluetooth, jeux), exemple Bluetooth, éditeurs de menus et de pages façon Photoshop (outils, aperçu, panneaux).
- Lecteur de badges RFID RC522 : badges cliquables en simulation, blocs « badge posé », « numéro du badge », « le badge est … », exemple porte à badge.
- 8 exemples en plus : compteur et dé 7 segments, arrosage, balance, niveau à bulle, fenêtre contre la pluie, courbe de température OLED, sonnette à mélodie.
- Jauge mémoire : Flash et RAM (variables + pile mesurée en direct pendant la simulation), clic sur la barre d’état ou Simulation › Mémoire de la carte.
- Recherche de blocs : synonymes (lampe, son, pause…), fautes de frappe (« alumer » → allumer, « Tu voulais dire ? »), blocs du montage en premier.
- Consommation plus juste : chaque composant compté selon ce qu’il fait (RGB, 7 segments, moteurs, OLED selon les points allumés, capteur de gaz…), et nouveau bloc « dormir … secondes » (veille profonde, simulée).
- Erreurs de compilation plus claires : ~30 cas expliqués avec exemple avant / après, la ligne fautive affichée, boutons « Voir le bloc » et « Copier le message ».
- Analyseur logique décodé (Moniteur série › 🔎 Analyseur) : échanges I2C, SPI et série en clair (texte du LCD, heure lue, registres du RC522…), ligne du temps, figer, copier.
- Simulation plus rapide : les minuteries de la carte ne se réveillent plus qu'aux moments utiles (2× moins de calcul), et l'écran reste fluide même en ×10 ; la barre du bas montre la vitesse réelle si l'ordinateur ne suit pas.
- Éditeurs d'écran unifiés : dessins, sprites, polices, animations LCD et caractères LCD ont la même disposition (outils à gauche, dessin au centre, panneaux à droite), les mêmes raccourcis (B crayon, E gomme, L trait, U rectangle, O cercle, G remplir, T texte, flèches, Échap) et annuler / refaire partout (Ctrl+Z, Ctrl+Y).
- Correction : sur Arduino Mega, les servos ne bougeaient plus dans la simulation (depuis la 1.117.0). La vraie bibliothèque Servo est maintenant testée automatiquement sur Uno et Mega.
- Point d’arrêt : clic droit sur un bloc > « Arrêter la simulation ici ». Le programme se met en pause sur ce bloc, puis avance bloc par bloc. Les valeurs du panneau Variables se changent en cliquant dessus, même pendant que le programme tourne.
- Scénarios (menu Simulation) : enregistre tes appuis et tes réglages de capteurs, puis rejoue-les aux mêmes instants après avoir changé le programme ; l'appli compare ce que montrent les LED, les écrans et les moteurs, et le moniteur série ligne par ligne. « Tout rejouer » les enchaîne (4 fois plus vite si tu veux), chaque étape se déplace ou s'enlève, et un changement voulu devient le nouveau résultat attendu. Courbes : un capteur peut bouger tout seul (jour et nuit, monte, vagues, ou courbe dessinée à la souris). La barre d’options ne passe plus sous le montage.
- Variables à virgule et texte : une variable ordinaire accepte 21,5 ou « Bonjour » avec le même bloc « mettre » (la carte reçoit le bon type toute seule, aussi dans les fonctions). La virgule marche dans les cases de nombre (avant, « 21,5 » devenait 215). Nouveau bloc « 21,5 avec 2 décimales ».
- Transformer en un seul bloc (« mon bloc ») : clic droit sur un bloc, choisis jusqu’où va le groupe, donne un nom ; les groupes identiques du programme sont remplacés aussi, et les valeurs choisies deviennent des réglages. Les questions (créer une variable, nouveau projet…) s’ouvrent dans nos propres fenêtres. Ctrl+Z annule mieux les blocs ajoutés par les assistants. Corrige le bouton « Créer une variable » de la 1.121.0.
- Attendre sans bloquer : quand un « attendre » long empêche de lire un bouton, la vérification le dit et propose « Attendre sans bloquer » en un clic (Ctrl+Z pour revenir). Nouveau bloc Temps « en même temps que le reste » : les « attendre » posés dedans ne bloquent plus le programme.
- Alléger le programme : un clic sur la mémoire (barre du bas) montre ce qui prend de la place (dessins, polices, sprites, textes) et « Alléger » compresse les dessins, enlève les lettres inutilisées de tes polices et laisse les textes en mémoire flash. Si le programme est trop gros, la fenêtre s’ouvre toute seule.
- Notes sur le montage : étiquettes et cadres de couleur (menu ⋯ › Étiquette ou Cadre), autour des composants choisis ; on les déplace, on les agrandit, un clic les modifie. Elles sont aussi sur l’image exportée et sur la fiche imprimable, qui montre maintenant le montage.
- Avec la vraie carte : « Étalonner les capteurs » mesure l’humidité du sol, la lumière, le potentiomètre ou la balance et met les réglages dans les blocs ; « Comparer carte et simulation » montre les valeurs côte à côte et dit quel fil vérifier (menu Carte). Versions du projet : garde une version avec un nom, vois ce qui a changé (blocs, composants, fils) et reviens en arrière ; revenir garde maintenant toujours la version actuelle.
- Petits écrans : le montage entier reste visible dans une fenêtre basse, les longs menus défilent, les fenêtres ne dépassent plus, les bulles de valeurs restent entières, et le bloc en cours est entouré de jaune (son texte reste lisible).
- Imports et exports : le montage part vers Wokwi avec presque tous les composants (écrans, capteurs, moteurs, plaque d’essai…) et l’outil dit ce qui manque ; le projet PlatformIO contient les bibliothèques à télécharger ; les images claires sur fond transparent, pâles, et les tableaux C en binaire, décimal ou couleur 16 bits sont lus ; un sprite abîmé est refusé.
- Plus rapide : un gros projet (423 blocs) s’ouvre environ 4 fois plus vite, et la fenêtre affiche « Chargement… » au lieu de rester vide.
- **Accents et symboles sur tous les écrans** (é è ê à ç ù ô î É € → ← ↑ ↓ µ ² œ…, sur LCD les 8 caractères personnalisés sont partagés tout seuls) et **plusieurs écrans en même temps** (2 LCD, 2 OLED, LCD + OLED + couleur) : chacun a son adresse, les conflits sont signalés avec un bouton pour les régler, et une page refaite ne clignote plus (seules les cases changées sont envoyées).
- **Dépanneur d’écran I2C** (menu Carte, ou clic sur un LCD ou un OLED) : un programme de test part sur la vraie carte, dit quel fil est débranché, bloqué ou inversé (SDA et SCL), trouve l’adresse, affiche une image, puis règle le projet selon ce que tu vois (2 ou 4 lignes, SSD1306 ou SH1106, 128×32) ; conseils aussi sans carte.
- **Écrire directement sur l’écran** : double-clic sur un LCD, un OLED ou un écran couleur du montage. L’écran s’ouvre en grand : double-clic pour écrire sur place, glisser pour déplacer, textes avec valeurs ({température}), icônes, barres, rectangles, nouvelles pages ; les blocs changent en même temps, et l’image suit les blocs. Un texte trop long est signalé.
- **Afficheurs 7 segments** : textes qui défilent (HELP, Err, On), nombres avec virgule, unité, zéros devant ; horloge aux deux-points clignotants, compte à rebours, chronomètre, score — sans bloquer le programme. Nouvel afficheur 4 chiffres sans module (12 broches, anode ou cathode commune), et plusieurs afficheurs à la fois.
- **Éditeur de segments** : double-clic sur un afficheur 7 segments, puis clique sur les segments pour dessiner. Plusieurs images font une animation (8 toutes prêtes), jouée sans bloquer le programme. Le dessin se voit dans le bloc : un clic dessus rouvre l’éditeur.
- **ESP32, câblage et broches sûrs** : passer de l’Uno à l’ESP32 change les fils et les broches des blocs tout seul, alimentation 3V3 ou VIN choisie selon le module, alertes (5 V sur une broche, broches de démarrage, entrées seulement). Servomoteurs, rubans de LEDs, Bluetooth HC-05 et mesures analogiques marchent aussi sur ESP32.
- **ESP32 simulé et connecté** : simulation de l’ESP32 avec un téléphone à l’écran ; **éditeur de page web** (boutons, interrupteurs, curseurs, couleurs, jauges, courbes, liés au montage) ; **météo**, donnée d’Internet, **notification** sur le téléphone (ntfy), **Wi-Fi propre sans box**, **Bluetooth de la carte** (Android). Exemple « maison connectée ».
- **Grand écran** : pendant la simulation, l’écran s’affiche en grand avec des pixels nets (LCD, OLED, écran couleur, 7 segments), en plein écran si on veut, avec les boutons et potentiomètres du montage dessous. Bouton « 🔍 Grand écran » ou double-clic sur l’écran.
- **Changer d’écran sans refaire** : LCD 16×2, LCD 20×4, OLED (64 ou 32 lignes) et écran couleur ; les blocs, les lignes, les dessins et le câblage suivent, la liste des changements s’affiche, et on peut revenir à l’écran d’avant. Clique sur l’écran › « 🔁 Changer d’écran ».
- **Modèles d’écran complets** : station météo, minuteur, thermostat, score et réglages, prêts à simuler, adaptés au LCD, à l’OLED, à l’écran couleur ou à l’afficheur 4 chiffres ; boutons et capteurs ajoutés et câblés tout seuls. L’aperçu du grand texte OLED est à sa vraie place.
- **Studio d’écran** : une seule barre pour tout faire sur l’écran choisi (écrire, modèles, pages, menus, dessins, sprites, animations, caractères, polices, tableau de bord, segments, changer d’écran) ; seuls les outils utiles à cet écran s’affichent. Menu « Écrans › Studio d’écran ».
- Texte trop long pour l'écran : un clic le raccourcit, le fait défiler, l'écrit sur la ligne suivante ou sur une autre page. Chaque élément peut se montrer seulement si une condition est vraie, clignoter, ou arriver lettre à lettre (blocs « défile » et « montrer seulement si »).
- « Mes modèles » : garde l'écran que tu as fait (textes, variables, boutons, dessins) et reprends-le dans un autre projet ou sur un autre écran, LCD, OLED ou couleur.
- Créateur de jeux sur tous les écrans : course, pommes, serpent et casse-briques sur LCD 16×2 et 20×4, OLED et écran couleur, avec record et sons (aussi dans le studio d'écran).
- ESP32 : le Wi-Fi de la maison se choisit sur le téléphone au premier démarrage (bloc « choisir le Wi-Fi sur le téléphone »), la carte le garde ; bouton BOOT pour en changer.
- ESP32 : « Téléverser par Wi-Fi » (menu Carte). Une première fois avec le câble, puis le programme part sans fil, avec un mot de passe ; la carte se cherche toute seule sur le réseau.
- Page web de l'ESP32 : une courbe peut garder 24 heures (min, max, valeur sous le doigt) et se télécharger en tableau pour Excel ou LibreOffice.
- Deux ESP32 qui se parlent sans box : blocs « envoyer aux autres cartes » et « quand une autre carte envoie » (ESP-NOW) ; dans la simulation, tu joues la deuxième carte sur le téléphone.
- Simulation : une barre de temps sous le montage permet de revenir jusqu'à 2 minutes en arrière, image par image (LED, écrans, moteurs, variables, broches, moniteur). Les appuis, les LED et les messages y sont dessinés ; un clic sur une variable ou une broche la suit d'un changement à l'autre, et ▶ rejoue le passé, au ralenti si besoin.
- Appli, installer une carte : les étapes, le pourcentage, la vitesse et le temps restant sont affichés. Si Internet coupe, l'installation reprend toute seule, exactement où elle s'était arrêtée, même après avoir fermé l'appli.
- Appli, « Signaler un problème… » (Outils ou Réglages) : prépare un fichier avec le journal et les réglages, sans mot de passe, sans nom de Wi-Fi et sans ton nom d'utilisateur. Tu le lis avant de l'envoyer.
- Code, complétion : entre les parenthèses, l'appli propose les broches de ta carte avec ce qui est branché dessus (« 9 · LED rouge »), puis les valeurs possibles de chaque réglage. Choisir un objet de bibliothèque ajoute son `#include`.
- Code, suite en gris : l'appli devine la fin de la ligne ou du bloc. Tab l'accepte, Ctrl+→ prend un mot, Échap l'enlève. Rien ne sort de ton ordinateur.
- Code, mise en forme : à chaque Entrée, les espaces, les décalages et les accolades se rangent. Le texte collé aussi, sans les numéros de ligne des pages web. Tout se règle dans Réglages.
- Code, « Morceaux » : 26 bouts de programme avec aperçu (bouton sans rebond, minuterie, écran, Wi-Fi…). Chaque partie va au bon endroit, avec les broches de ton montage ; Tab passe d'une case à l'autre. Tu peux garder les tiens.
- Code, valeurs en direct : pendant la simulation, chaque variable montre sa valeur au bout de la ligne, chaque test dit oui ou non, et la ligne en cours est éclairée.
- Code, réglages d'un clic : un clic sur un nombre ouvre un curseur, sur une couleur un nuancier, sur une broche le dessin de ta carte. La simulation suit sans être relancée ; quand il le faut (dans `setup()`), elle repart seule.
- Code, se repérer : survoler une variable éclaire tous ses endroits (orange : là où elle change). Le panneau « Plan » liste ce que contient le programme, une miniature le montre en entier, et le nom de la fonction reste collé en haut.
- Code, « Expliquer » (Ctrl+Maj+E) : les lignes choisies racontées en français simple, avec le nom des composants de ton montage. Rien ne sort de l'ordinateur.
- Code, erreurs sur la ligne : les fautes évidentes (point-virgule, parenthèse, guillemets, accolade, nom mal écrit) s'affichent en français au bout de la ligne, sans compiler, sur toutes les cartes. « Réparer » corrige.
- Code, « Conseils » : attentes trop longues, oublis (`Serial.begin`, `pinMode`), mémoire gaspillée, variables inutiles, lignes répétées. Chaque conseil dit pourquoi et propose sa correction ; tu peux l'ignorer.
- Code, transformer : choisis des lignes (ou clic droit, ou Alt+Entrée) pour en faire une fonction, donner un nom à un nombre, remplacer `delay()` par `millis()`, changer une suite de `if` en `switch`.
- Code, « Historique du fichier » (Ctrl+Maj+H) : les versions se gardent seules. Une frise les montre, comparées à maintenant ; tu reviens sur tout le fichier ou sur une seule fonction.
- Code, allure : onze jeux de couleurs (six sombres, cinq clairs), cinq polices livrées avec l'appli, taille et espace entre les lignes, avec un aperçu immédiat (Réglages).
- Code, écriture fluide : curseur qui glisse, défilement doux, accolades en couleur par niveau, repères de décalage, plusieurs curseurs (Alt+clic, Ctrl+D, Ctrl+Maj+L).
- Code, mode concentration (F11) : le code seul, en plein écran, la fonction en cours mise en avant. Les boutons reviennent quand la souris touche le haut ; la sortie n'apparaît qu'en cas d'erreur.
- Code, « Essayer » (Ctrl+Entrée) : joue une seule fonction, quelques lignes ou un calcul dans la simulation, avec les valeurs de ton choix. Tu vois le résultat, la durée, ce qui est écrit, les variables et les broches changées.
- Animations : une lumière suit la souris sur les boutons, une onde part du clic, les icônes bougent, les cases sont des interrupteurs. Les fenêtres sortent du bouton cliqué et y retournent ; les menus se déplient ligne par ligne.
- Animations utiles : « Vérifier » passe au vert quand tout va bien, la ligne fautive clignote une fois, un petit câble se branche en bas quand la carte arrive. Un message attend tant que la souris est dessus ; glisse-le vers la droite pour le jeter.
- Réglages › Animations : Aucune, Discrètes, Normales ou Généreuses, avec un exemple. Le choix vaut pour les blocs et pour l'appli.
- Groupes de blocs : clic droit « Ranger dans un groupe… » (ou plusieurs blocs choisis, puis « Grouper… ») donne un nom et une couleur à une suite de blocs ; double-clic pour replier. Le code reste le même. Le panneau Calques montre le plan du programme, cliquable, et une carte miniature.
- Mes blocs : un bloc créé avec « Transformer en un seul bloc… » a sa couleur et ses réglages ; gardé dans « Ma bibliothèque », il se pose dans tous les projets et apporte ses composants.
- ESP32 : le code tapé à la main (mode code) se simule aussi : broches, PWM, Wi-Fi, Serial.printf, servomoteurs, interruptions, mise en veille. Ce que la simulation ne sait pas jouer est annoncé.
- ESP32 : la mémoire affichée est celle de la vraie carte (estimée à quelques % près, ou mesurée par le compilateur), avec ce qui prend de la place et un avertissement avant le téléversement.
- Simulation : « Vérifier l'écran tout seul ». On écrit ce que l'écran doit montrer (LCD, OLED, couleur, 7 segments), un clic rejoue tout et dit ce qui ne va plus ; les tests peuvent s'écrire tout seuls.
- Un seul Ctrl+Z : il annule et refait blocs, montage et dessins dans l'ordre où tu les as faits, où que soit la souris.
- Affichage : « Interface simple » ou « Interface complète ». La simple garde l'essentiel des blocs, menus et boutons ; les projets ne changent pas et la recherche trouve toujours tout.
- Anglais : blocs, menus, studio d'écran, modèles, téléphone, éditeur de page web, changement d'écran et tutoriels sont traduits (plus de 2 000 textes). Restent en français : les défis, le glossaire et les fiches des composants.
- Gros projets plus rapides : ouverture et déplacement des composants environ deux fois plus rapides (projet de 700 blocs), et la simulation garde plus de temps de calcul quand l'affichage est lourd.
- Nouvelle interface en quatre étapes, en haut : Monter, Programmer, Simuler, Envoyer. À droite, les Propriétés de ce qui est cliqué (composant, fil ou bloc) et la liste des composants en images ; une page « Envoyer » avec les vérifications ; la liste « Ton projet » dit quoi faire ensuite (2.0.0)
- Blocs redessinés : formes arrondies, valeurs dans des cases blanches, une couleur calme par famille, une icône par catégorie. Dans « Mon montage », les blocs sont rangés par composant. Les anciens projets s'ouvrent sans blocs qui se chevauchent (2.1.0)
- Nouvel accueil : nouveau projet, mes projets, les 37 exemples en images (avec recherche) et une page « Apprendre ». Un projet vide invite à ajouter un premier composant, puis à glisser un premier bloc (2.2.0)
- Toutes les fenêtres se ressemblent : titre simple, croix en haut à droite, bouton principal en bas à droite, Échap pour fermer. Les éditeurs d'écran prennent toute la place, avec de vraies icônes d'outils et « Ajouter au programme » en haut à droite (2.3.0)
- Au démarrage de l'IDE, le nouvel accueil s'affiche en premier ; ton choix ouvre un nouveau programme dans une nouvelle fenêtre. « Reprendre mon dernier programme », « Écrire en C++ » et la page « Carte et réglages » remplacent l'ancienne fenêtre de démarrage. Correction : « Projet vide » ne rouvre plus l'accueil (2.4.0)
- **Écrans : messages, saisie, textes longs, QR code (2.5.0)** : un message passe devant l’écran puis s’en va tout seul, sans arrêter le programme ; on écrit un prénom ou un code secret sur l’écran avec 2 boutons, une molette ou le clavier 4×4 ; un long texte ou une liste défile avec une barre de position ; un journal pousse les lignes vers le haut ; un QR code (lien, texte, Wi-Fi) s’affiche sur l’OLED ou l’écran couleur.
- Nouveaux afficheurs : module 4 chiffres I2C HT16K33 (sur les mêmes 2 fils que le LCD et l'OLED) et barrette 8 chiffres MAX7219 (3 fils), câblés tout seuls et simulés. Blocs « régler l'heure » et « régler le nombre » avec deux boutons, le chiffre à régler clignote ; date et heure ensemble sur 8 chiffres.
- **2.7.0** : voir en direct l’image des vrais écrans (LCD, OLED, 7 segments) par le câble USB ; « Écran plus fluide » mesure les images par seconde, montre le bloc qui ralentit et accélère l’envoi I2C ; lumière automatique selon un capteur, la nuit, et veille aussi pour les 7 segments.
- **2.8.0** : téléversement rapide. Le programme est compilé d’avance dès que tu ouvres « Envoyer » : le clic n’a plus qu’à l’envoyer, sans toucher au sketch. « Téléverser avec l’IDE » garde l’ancienne façon.
- **2.9.0** : les blocs longs passent sur plusieurs lignes ; plusieurs blocs à la fois (Maj + glisser) pour les déplacer, copier, désactiver ou supprimer ; « Chercher et remplacer » (Ctrl+H) un composant, une broche, une variable, un texte ou un nombre ; « Lire mon programme » le raconte en phrases.
- **2.10.0** : « Écrire sur l’écran » plus précis (plusieurs éléments à la fois, lignes aimantées, même écart, centrer, copier-coller d’une page à l’autre) ; « Style des pages » : le même titre, le même cadre et la même icône partout en un clic ; des valeurs qui réagissent à un seuil (icône, clignotement, couleur) ; écran couleur rapide, qui ne redessine que ce qui change ; le texte défilant se compile à nouveau avec l’IDE Arduino
- **2.11.0** : clic droit sur un bloc › « Pourquoi ce bloc ne fait rien ? » (joué ou non, combien de fois, quelle condition l’empêche) ; « Blocs jamais joués » en gris, avec le nombre de passages sur les autres (menu Simulation) ; « Avant / après » : deux versions jouées avec les mêmes appuis, côte à côte ; les flèches du clavier et une manette USB commandent boutons, joystick et molette ; la consommation affichée ne croit plus la carte endormie
- **2.12.0** : « Carte en direct » (Envoyer, ou menu Carte) : les variables de la vraie carte à côté des blocs, modifiables ; une boîte noire qui montre le bloc où elle s’est bloquée ou a redémarré ; des nombres réglés avec un curseur sans retéléverser (clic droit sur un bloc), puis écrits dans les blocs ; sur ESP32, écrans, variables et messages par Wi-Fi, dans l’IDE ou sur le téléphone (http://adresse:8080).
- **Studio d'écran en plein espace** : l'écran au centre avec zoom, règles et grille, les outils à gauche, les réglages à droite ; calques (cacher, verrouiller, renommer, changer l'ordre), poignées pour agrandir, tracé à la souris, pages en miniatures à glisser ou dupliquer, valeurs d'essai et nuancier du projet avec pipette.
- **Écrans animés** : dans le Studio d'écran, l'onglet « Ligne de temps » fait bouger, apparaître ou clignoter les éléments avec des images clés, comme After Effects (les blocs s'écrivent tout seuls). **Symboles** : un groupe d'éléments devient un symbole ; modifié une fois, il change sur toutes les pages.
- **Interface façon Adobe** : les panneaux (Propriétés, Calques, Composants, Vérification, Variables, Moniteur série, Consommation) sont en onglets ; glisse un onglet pour le changer de place ou le détacher, « » » les replie en icônes. Des espaces de travail (Essentiel, Montage, Blocs, Écran, Essai, ou le tien) les rangent d'un coup. Une seule barre d'options suit l'outil ou l'objet choisi. Plusieurs projets s'ouvrent, un onglet chacun, avec un point quand il reste à enregistrer (Ctrl+S).
- **Se repérer** : le panneau Historique écrit tes actions en mots, un clic revient à ce moment. Un fil d'Ariane en bas à gauche dit où tu es (Projet › Écran › Page › Texte) et un clic remonte. Au survol d'un outil : son nom, une phrase et une petite animation. Menus rangés autrement et plus courts, avec un menu Écrans. « Carte en direct » et « Lire mon programme » sont des panneaux ; les autres fenêtres s'ouvrent toujours à droite.
- **55 effets tout prêts** (3.2.0) : barres de chargement, flèches, clignotements, barres et effets (feu, pluie, radar…), pour l’OLED, le LCD, l’écran couleur, les rubans et les matrices de LED, avec la taille des pixels, la place, le sens et la vitesse ; et 33 animations pour les 7 segments. Studio d’écran, onglet « Effets ».
- **20 nouveaux projets tout prêts** (3.3.0), montage câblé et blocs écrits : minuteur, réveil, coffre-fort à code, barrière de parking, thermostat, alarme incendie, antivol, journal sur carte SD, sonnette ESP32, guirlande, cheminée, lampe à télécommande, tableau de score, duel, boule magique, pierre-feuille-ciseaux, bras de robot, commandes tactiles… 57 projets en tout, rangés par thème dans l’accueil.
- **Nouvelles cartes et nouveaux modules (3.4.0)** : cartes ESP32-S3 (WROOM-1 et N16R8), ESP32-C3 SuperMini, ESP8266 (NodeMCU) et Mega 2560 Pro ; écrans couleur 1,8" ST7735 et 2,0" ST7789 (GMT020-02-7P), LCD graphique GM12864-59N, afficheur 6 chiffres TM1637, carte 16 servos PCA9685, alimentation Power MB V2 ; la recherche de composants comprend les références imprimées sur les modules.
- **3.5.0** : schéma des broches au survol. Laisse la souris 2 secondes sur la carte ou sur un composant (dans le montage ou dans la liste) : son schéma s’affiche, avec le rôle de chaque broche en couleur et ce qui est branché dessus. Se coupe dans les Préférences.
- **3.6.0** : avancement du téléversement. Une barre avec le pourcentage et le temps restant, par câble USB et par Wi-Fi, avec les deux étapes (compilation, envoi). Si tu changes de page, l’avancement reste visible dans la barre du bas.
- **3.6.1** : « Mon écran reste vide » marche aussi pour les écrans couleur (SPI). Un programme de test essaie plusieurs branchements sur la vraie carte, chacun avec son numéro : clique sur celui que tu vois, et l’appli dit quels fils échanger. Nouveau réglage « envoi plus lent » pour les fils longs, et ESP32-C3 SuperMini envoyée en mode mémoire DIO (certaines ne démarrent pas en QIO).
- **4.0.0** : **Blocs Studio**, le logiciel Windows indépendant. Aussi : contrôle après l’envoi, carte reconnue seule, dépanneur pour chaque composant, câblage un fil à la fois, bouton « Réparer », menus illustrés pour les écrans couleur, recherche partout (Ctrl+K).
- **4.1.0** : nouveau design « effet verre » (liquid glass) dans l'extension et Blocs Studio, en sombre et en clair. Le réglage est dans Préférences.
- **4.2.0** : Blocs Studio remplace l’Arduino IDE. Options de la carte, envoi par Wi-Fi, dépannage d’une carte bloquée, fichiers .bin et .hex, plusieurs cartes à la fois, aide sur chaque mot, renommer partout, erreurs réparées en un clic, débogueur pour ESP32-S3 et C3, exemples, bibliothèques .zip, projets de l’IDE, projet complet en un fichier, cartes Uno sans Internet, compilation ESP32 plus rapide.
- **4.3.0** : blocs et C++ liés (cliquer, changer un nombre ou un texte dans le C++ change le bloc), import du C++ plus complet avec la liste de ce qui reste, débogueur bloc par bloc sur ESP32-S3 et C3, blocs créés à partir d’une bibliothèque installée.
- **4.4.0** : simuler depuis la page Code avec le montage à côté, deux fichiers côte à côte, liste des fonctions et retour en arrière, lignes changées depuis le dernier envoi et retour à une version envoyée, moniteur série avec filtre, erreurs en couleur, commandes en un clic et ligne retrouvée après un plantage d’ESP32.
- **4.5.0** : fichiers dans la mémoire de l’ESP32 (images, sons, pages web), vrai écran modifié en direct depuis le Studio d’écran, autonomie sur pile avec veille en un clic, deux cartes simulées ensemble (ESP-NOW, fils série, page web).
- **4.6.0** : même carte et mêmes outils dans les blocs et dans le code, code, moniteur série et simulation dans leur propre fenêtre, copies de sûreté datées dans un dossier au choix, fiche du projet en PDF.
- **4.7.0** : téléversement expliqué étape par étape, avec barre animée, pourcentage et temps restant dès la première fois, dans les blocs, dans le code et par Wi-Fi.
- **4.8.0** : la carte. Le port se trouve tout seul (ports sans carte ignorés, puce lue, cartes retenues), un envoi s'arrête sans risque, un échec se réessaie en un clic (plus lentement, avec BOOT montré en image, ancien Nano), et Windows prévient quand c'est fini.
- **4.9.0** : les écrans. Une photo se dépose, se cadre et s'affiche sur un écran OLED ou couleur, avec la mémoire visible avant l'ajout. Le vrai écran se règle en cliquant sur ce qu'on voit. Changer d'écran refait aussi les photos et les dessins, avec un aperçu avant et après. Plus d'accents et de signes partout, et une alerte quand un signe manque. La simulation joue enfin les programmes de plus de 64 Ko.
- **4.10.0** : les blocs. Un grand programme se range en groupes nommés et colorés, avec un plan cliquable. Une suite de blocs devient « mon bloc », avec ses réglages, réutilisable dans tous les projets. La simulation se revoit sur 2 minutes, avec les appuis, les LED, les broches et la courbe d'une variable. Les scénarios vérifient aussi les LED, les écrans et les moteurs, et se rejouent tous d'un clic.
- **4.11.0** : l'appli. Le programme des blocs se relit 2 fois plus vite à l'ouverture, et les gros projets répondent plus vite. Les fenêtres, les menus et les pages s'ouvrent et se ferment en douceur. L'installation d'une carte montre ses étapes, la vitesse et le temps restant, et reprend toute seule si Internet coupe. Un bouton prépare un rapport de problème sans rien de privé.
- **4.12.0** : le logiciel s'appelle maintenant **Arduino IDE ++** (avant : Blocs Studio ; tes projets et tes réglages restent). Écrire du C++ devient agréable : les broches de ton montage proposées, les bonnes valeurs, le `#include` ajouté tout seul, la suite probable en gris (Tab), la mise en forme pendant que tu tapes, et 26 morceaux de programme prêts à remplir.
- **4.13.0** : lire du C++ devient facile. Pendant la simulation, la valeur de chaque variable s'affiche au bout de sa ligne et la ligne en cours est éclairée. Un clic sur un nombre, une couleur ou une broche ouvre un curseur, un nuancier ou le dessin de la carte, et la simulation suit en direct. Survoler une variable éclaire tous ses endroits. Nouveau : le plan du programme, la miniature, le nom de la fonction collé en haut, et « Expliquer », qui raconte les lignes choisies en français simple.
- **4.14.0** : corriger du C++ devient simple. Les erreurs évidentes s'affichent en français au bout de la ligne pendant que tu écris, avec « Réparer », sur toutes les cartes. « Conseils » dit ce qui peut être mieux et le corrige. Un clic transforme des lignes en fonction, un nombre en constante, `delay()` en `millis()`, des `if` en `switch`. « Historique du fichier » garde toutes les versions et ramène tout le fichier ou une seule fonction.
- **4.15.0** : coder devient confortable. Onze jeux de couleurs, cinq polices, taille et interligne avec aperçu immédiat ; curseur qui glisse, accolades en couleur, repères de décalage, plusieurs curseurs ; mode concentration (F11) ; « Essayer » (Ctrl+Entrée) joue une seule fonction ou quelques lignes et montre le résultat. Simulation : un programme qui appelle `Serial.begin()` deux fois ne reste plus bloqué.
- **4.16.0** : l'appli prend vie. Lumière et onde sur les boutons, icônes animées, cases en interrupteurs, fenêtres qui sortent de leur bouton sur un fond flou, menus en cascade, messages à jeter, repère qui glisse, panneaux qui poussent le code, dessin au démarrage, bouton vert quand tout va bien, câble qui se branche avec la carte, blocs et composants qui se posent. Réglages › Animations : Aucune, Discrètes, Normales, Généreuses.
- **4.16.1** : corrige l'éditeur de page web qui pouvait s'ouvrir écrasé, les cases des blocs réduites à un trait, le bouton « Refaire » caché et le conseil qui recouvrait la liste des blocs.
- **4.17.0** : clique sur la carte dans le montage pour voir ce qu'elle propose. Avec un ESP32 ou un ESP8266 : créer la page web directement. L'éditeur montre le poids de la page, la mémoire et la place du programme, bloque ce qui est de trop et dit ce que la carte ne peut pas faire.
- **4.18.0** : téléverser avec un programmateur, débogueur avec sonde (Zero, MKR WiFi 1010, Nano 33 IoT, Uno R4), choisir la version d'une bibliothèque, niveau d'avertissements et messages détaillés, certificats des sites pour les cartes Arduino Wi-Fi, projets en ligne (OneDrive, Google Drive, Dropbox, échange avec Arduino Cloud). Corrigé : F11 pendant un débogage entre de nouveau dans la fonction.
- **4.19.0** : l’appli entière en français ou en anglais (Réglages › Langue) : menus, aide, outils, erreurs du compilateur, explications du code ; un fichier .zip abîmé est de nouveau signalé
- **4.20.0** : la vraie carte. Outils › « Bilan de ma carte » essaie le branchement, l’envoi, le moniteur série et le Wi-Fi, et dit quoi corriger ; alertes quand une mesure dépasse une limite ou quand la carte se tait ; courbes à agrandir, à mesurer et à comparer ; plantage d’un ESP32 : la cause lue dans ta ligne, et souvent la correction en un clic
- **4.21.0** : dans le menu Outils, « Où part la place » (fonctions, variables et bibliothèques qui remplissent la carte, clic pour aller à la ligne), « Ranger en plusieurs fichiers » (aperçu avant, annulable) et « Comparer deux projets » (reprendre des lignes, une fonction ou un fichier) ; les couleurs du code sont de retour dans l’historique et les aperçus
- **4.22.0** : page Code, bouton « Écran » : dessiner un écran à la souris, le C++ s’écrit dans le programme ; dans le Studio, onglet « Lisible » (texte coupé, trop petit, trop pâle ou caché, corrigé en un clic), passages entre les pages joués en images avant de choisir (glissement, fondu, rideau…), et « Fluidité » : images par seconde, ce qui ralentit et une réparation en un clic.
- **4.23.0** : tout au clavier : F6 passe d’une zone à l’autre ; dans les blocs, les flèches se déplacent, Entrée montre tout ce qu’on peut faire, A ajoute un bloc ; dans le montage, Tab choisit un composant et Entrée relie ses broches par leur nom. Taille de toute l’appli de 100 à 200 % (Ctrl et + ou −, ou Réglages), sans chevauchement.
- **4.24.0** : les écrans. Dans le Studio, « Couleurs et tailles » change toutes les pages d’un coup (fond clair possible sur un écran couleur), avec un aperçu avant ; « Vérifier toutes les pages » contrôle tout avec les plus petites et les plus grandes valeurs, et corrige en un clic ; « Mes pages » garde une page et la remet dans un autre projet, à la taille de son écran ; « Fluidité » donne une estimation pour ta carte ESP32 et son écran couleur.
- **4.25.0** : blocs et montage. « Pannes à essayer » (Simulation) débranche un fil, enlève un composant ou fausse une mesure pendant que le programme tourne ; « Alléger mes blocs » (Blocs) trouve ce qui est répété ou inutile, avec l’avant et l’après ; le fil sous la souris s’allume avec le nom de ses deux bouts ; les blocs d’une bibliothèque marchent avec bien plus de bibliothèques (U8g2, IRremote, FastLED, DallasTemperature…) et se branchent entre eux tout seuls.
- **4.26.0** : code et carte (Arduino IDE ++). « Réglages en direct sur la carte » (Outils) transforme les nombres de ton programme en curseurs pendant qu’il tourne, puis garde les bons dans le code ; « Mesures gardées » (Série) enregistre pendant des jours, à revoir en courbes ou dans Excel ; « Réparer plusieurs erreurs » montre chaque réparation avant et après, à cocher, puis revérifie.
- **4.26.1** : un seul nom partout, **Arduino IDE ++** : l’extension, les menus, le code écrit, le guide PDF et les pages GitHub. Tes projets, tes réglages et les mises à jour continuent comme avant.
- **4.27.0** : plus confortable. À 200 %, chaque petite fenêtre prend toute la hauteur et plus rien n’est coupé. Le menu Outils est rangé par besoin, avec en haut ce qui sert à ton projet. Changer de page est plus rapide avec un gros projet. Lecteur d’écran : chaque bouton, champ, fenêtre et composant a un nom, et les avertissements d’un bloc sont lus.
- **4.27.1** : le fichier de l’extension s’appelle maintenant `Arduino-IDE-plus-plus-extension-….vsix`. Les extensions déjà installées se mettent à jour comme avant.
- **4.27.2** : dans l’éditeur C++, taper un texte devant une suggestion grise n’efface plus le retour à la ligne suivant (l’accolade restait collée).
- **4.28.0** : ouvre un projet de l’Arduino IDE, et son montage se fait tout seul. Le logiciel lit le code, pose les composants (bibliothèques courantes, LED, boutons, capteurs, écrans, moteurs…) et tire les fils sur les bonnes broches. Une broche que le code ne dit pas est signalée, jamais inventée. Tu ajoutes un composant dans le code ? Outils › « Montage d’après le code » le pose aussi.
