import { faultTick, faultsEnd, faultsOn, faultsPanel, faultsStart, initFaults, toggleWire } from './faults';
import { SendCard, Prog, Retry, leftText } from './sendcard';
import { boardPicture, initPinout, palName, pinFacts } from './pinout';
import { setGlass, startGlass } from './glass';
import { initWindows } from './windows';
import { chosen, LEVELS, setLevel, snap } from './lively';
import { setupMotion } from './motion';
import { openMelodyEditor } from './melody';
import { Dashboard, dashboardBlocks, newDashboard, openDashboard } from './dashboard';
import { StateMachine, machineBlocks, newMachine, openMachineEditor } from './statemachine';
import { Demo, playDemo } from './demos';
import { ask, askName, confirmBox, tell, keepBlock, manageLibrary } from './blocklib';
import { explainLine } from './codehelp';
import { readParts } from './fromcode';
import { BlockIssue, lintBlocks } from './blocklint';
import { GAMES } from './games';
import { openFonts } from './fonts';
import { understand, PHRASE_EXAMPLES } from './phrase';
import { BusLog, Bus, decode, renderBus } from './buslog';
import { WIZ_PROJECTS, WizOpts } from './wizard';
import { icon, setIcon } from './icons';
import { diagnosticProgramme } from './diagnostic';
import { LCD_ANIM_GROUPS, LCD_ANIM_TEMPLATES, lcdTemplateFrames } from './lcdanims';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as Fr from 'blockly/msg/fr';
import * as En from 'blockly/msg/en';
import { lang, setLang, t, translateDom, translateLater } from './i18n';
import '@wokwi/elements';
import { LIST_TYPE, TEXT_TYPE, toolbox, registerListCategory, registerCircuitCategory } from './blocks';
import { EVENT_WORDS, compareSeen, glimpse, note as noteLook, sayLook, stagesOf, moveStage, type Seen } from './scencheck';
import { curveAt, curveDialog, firstDiff, scenarioDialog, type ScResult, seeded, SC_EVENTS, type Scenario, type ScEvent } from './simtools';
import { Weight, weigh } from './lighten';
import { setupNotes } from './notes';
import { CAL_TYPES, Measures, UNIT, canMeasure, i2cOf, measureCode, verdict } from './measure';
import { Change, changes } from './versions';
import { resultDialog } from './beforeafter';
import { setupPad } from './pad';
import { newRun, paintRun, played, Run, tested, whyBlock, whyDialog, worth } from './whyblock';
import { extractDialog } from './extractfn';
import { slimDialog } from './slimmer';
import { GROUP, foldAll, groupDialog, planHtml, runOf, setupMap, unwrapGroup } from './groups';
import { defOf, installFn, isCall, isDef, keepFn, keptFn, packFn, syncTints } from './myblocks';
import { setupMultiSelect } from './multiselect';
import { lookDialog } from './screenlook';
import { filmOf, onFilmField } from './film';
import { ICONS_OR_NOT, TFT_COLORS, TITLE_COLORS } from './blocks';
import { replaceDialog } from './replace';
import { readPanel, sentence } from './readprog';
import { History, bindKeys, head as edHead, panel, syncUndo, toolColumn } from './edshell';
import { state, LcdAnim, Drawing } from './state';
import { fontA00 } from '@wokwi/elements';
import { lcdFontWithGlyphs } from './simulator';
import { openDrawings } from './drawings';
import { type ScreenChoice, type ScreenTemplate, openScreenWizard } from './screenwizard';
import type { ScreenModel } from './screenmodels';
import { asScreenModel, forgetModel, forgetPage, keepModel, keepPage, myModels, myPages } from './mymodels';
import { openMenuEditor } from './menus';
import { openPageEditor, pageBlocks } from './pageeditor';
import { openHome, type Page as HomePage } from './home';
import { openSpriteEditor } from './sprites';
import type { MenuApp } from './state';
import { paintFrame, cellBits, uniqueCells, MAX_CELLS } from './lcdpix';
import { lifeText, SUPPLIES, withSleep, type Wait } from './battery';
import { IS_MATE, listener, Mate, type Host, type MatePage, type Side } from './twoboards';
import { arduino, onScreen, reservedName } from './generator';
import { EXAMPLES, Project, emptyProject } from './examples';
import { SdCard, Ili9341, Xpt2046, Mfrc522, Mpu6050, Tm1637, Ht16k33, Pca9685, Max7219, AVRRunner, Beeper, DutyMeter, LcdI2C, Oled, ServoMeter, ShiftRegister16, ToneMeter, ultrasonic, Ds1307, ws2812, stepper, dht22 } from './simulator';
import {
  Circuit, CircuitEditor, CPart, PartType, Wire, analyze, describePin, migrateCircuit, netSignals, partLabel, sensorRanges, pinName, wiringGuide, pinNeeds,
  programPinsFromCode, UNO,
} from './circuit';
import { toWokwiDiagram, wokwiMissing } from './wokwi';
import { blocksPages, blocksPng, circuitPng, type BlocksPart } from './export';
import { codeToBlocks, type Imported } from './importer';
import { initCodeLink } from './codelink';
import { blockAt, lineHtml } from './codewords';
import { libBlocksFlyout, libPicks, newBlock, pickLibrary, setLibPicks } from './libblocks';
import { blockDebugging, breaksChanged, heardDebug, initBlockDebug, startBlockDebug, stopBlockDebug } from './blockdebug';
import { libraryNeeds, LibNeed } from './libraries';
import { TUTORIALS, startTutorial } from './tutorials';
import { diagnose } from './troubleshoot';
import { GUIDED } from './guided';
import { GLOSSARY, linkTerms } from './glossary';
import { explainError } from './errors';
import { analyzeCode } from './analyzer';
import { installTooltips } from './tips';
import { ideasFor } from './ideas';
import { ficheOf, datasheetUrl, FICHES } from './fiches';
import { decodeFile, toIndices } from './imageimport';
import { platformioIni, platformioMain, toMicroPython } from './exports';
import { schematicSvg, billOfMaterials } from './schematic';
import { setBus, fedApart, oledShift, tftDim, screenAddresses, ledCurrent, suggestResistor, formatOhms as fmtOhms, partPins , sizeOf } from './circuit';
import { tftPinNames } from './newparts';
import { TRY_COLORS, type TftWires, tftAdvice, tftTestCode, tftTries } from './tftfix';
import { LCD_SIGHTS, OLED_SIGHTS, Sight, isLcdAddress, isOledAddress, oledPicture, otherModule, screenTestCode, wiresAdvice } from './screenfix';
import { isSeg } from './segments';
import { onSegField, openSegEditor } from './segedit';
import { dragWindow, type Phone, startPhone } from './phone';
import { Rewind } from './rewind';
import { BLOCK_STYLES, CATEGORY_STYLES, spreadBlocks } from './blocklook';
import { currentToolbox, simpleMenu } from './simpleui';
import { initPanels, Step } from './panels';
import { isScreen, linesOf, ScreenTest, shows, testDialog, TestResult } from './screentest';
import { espRam, estimateEsp, espPartition } from './espsize';
import { espToSim, irqPins, Piece } from './espsim';
import { BIG_CONTROLS, closeBigScreen, openBigScreen } from './bigscreen';
import { nowNames, pageOf } from './webpage';
import { openWebEditor } from './webedit';
import { boardFacts } from './webload';
import { BlackBox, followed, liveCode, LiveFeed, LiveVar, LIVE_BAUD } from './live';
import { canMirror, copyLook, lookOf, Mirror, mirrorCode, MIRROR_BAUD } from './mirror';
import { type ValueChoice, closeLiveScreen, openLiveScreen, paintView, screenGrid, screenKind, screenViews } from './livescreen';
import { FX_PARTS } from './fx';
import { openFxGallery } from './fxgallery';
import { blockKeys } from './blockkeys';
import { goArea, initKeyNav, slides } from './keynav';
import { initNames } from './names';
import { espTime, slowSensor, tipOf } from './fluid';
import { closeStudio, initStudio, openStudio, studioOn, studioWhere } from './studio';
import { blockName, drawPast, sayArt, sayBlocks, sayCircuit, steps as pastSteps, type Act } from './past';
import { initTips } from './hovertips';
import { photoDialog } from './photodlg';
import type { Photo } from './photo';
import { photoSize } from './photo';
import { type Tune, drawMire, shiftOf, tuneCode, tuneOf, tuneOrder, tunePatch } from './screentune';
import { knownText, letterOf, taughtSigns, unknownSigns } from './letters';
import { type SwapNote, type Target, TARGETS, swapScreen, targetOf } from './screenswap';
import { letterDrawn } from './letters';
import { partPlan, stripAnswer, type FixPlan, type Pins, type Say } from './partfix';
import { endOf, inOrder, openWires, type Todo } from './onewire';
import { VERDICTS, type Verdict } from '../src/aftersend';
import { megaChip, blockPin, chip, espName, family, onEsp, pinNumber, pinCode, planTwin, setTwin, simFqbn, GPIO_8266, A, BOARDS, BoardId, board, boardPins } from './boards';
import { CHALLENGES, recording, runChecks as checkChallenge, Sample } from './challenges';

Blockly.setLocale((lang === 'en' ? En : Fr) as any);

/* ---------------- VS Code bridge (with a mock for the browser) ---------------- */
/** In our own app (Arduino IDE ++), not in the Arduino IDE. */
const STUDIO = document.documentElement.dataset.studio === '1';
/** Only to draw a screen for a program written by hand (page « Code » of the app): nothing is saved from here. */
const DRAW = STUDIO && /draw/.test(location.search);
if (DRAW) document.body.classList.add('drawing');
declare function acquireVsCodeApi(): { postMessage(m: any): void };
const vscode =
  typeof acquireVsCodeApi === 'function'
    ? acquireVsCodeApi()
    : { postMessage: (m: any) => (window as any).__mockHost?.(m) };

/* ---------------- Layout ---------------- */
const app = document.getElementById('app')!;
app.innerHTML = `
<div id="toolbar">
  <button id="home-open" title="Accueil : exemples, leçons, nouveau projet">🏠</button>
  <button id="gallery-open" title="Enregistrer et retrouver tes projets">📁 Mes projets</button>
  <select id="examples" title="Ouvrir un exemple"><option value="">📂 Exemples…</option></select>
  <select id="board" title="Carte Arduino">${Object.values(BOARDS).map((b) => `<option value="${b.id}">${b.label}</option>`).join('')}</select><button id="libs-open" title="Installer et mettre à jour les bibliothèques Arduino, voir la place qu’elles prennent">📚 Bibliothèques Arduino</button><button id="update-check" title="Chercher une nouvelle version de Arduino IDE ++ et l’installer">⟳ Mise à jour</button><button id="board-check" title="Trouver la carte branchée en USB et repérer les problèmes de connexion">🔌 Ma carte</button>
  <button id="run" class="primary" title="Compiler et lancer la simulation">▶ Simuler</button>
  <select id="sim-speed" title="Vitesse de la simulation : plus lent pour bien voir, plus rapide pour ne pas attendre"><option value="0.1">×0,1</option><option value="0.25">×0,25</option><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option><option value="5">×5</option><option value="10">×10</option></select>
  <button id="two-boards" title="Simuler deux montages ensemble : ESP-NOW, fils série, Wi-Fi">⧉ Deux cartes</button><button id="sim-faults" title="Débrancher un fil, enlever un capteur ou fausser une mesure pendant la simulation, pour voir comment ton programme réagit">Pannes à essayer</button>
  <button id="sim-pause" title="Mettre la simulation en pause, puis la reprendre (Espace quand le montage est sélectionné)" disabled>⏸</button>
 <button id="board-compare" title="Voir côte à côte les valeurs de la vraie carte et de la simulation, pour trouver un fil mal branché">⚖ Comparer carte et simulation</button>
 <button id="board-live" title="Variables, réglages et boîte noire de la vraie carte, à côté des blocs">📡 Carte en direct</button>
 <button id="board-mirror" title="Voir en direct ce que montrent les écrans de la vraie carte, à côté de la simulation">📺 Voir le vrai écran</button>
 <button id="screen-speed" title="Mesurer les images par seconde, trouver le bloc qui ralentit et accélérer l’envoi à l’écran">⚡ Écran plus fluide</button>
 <button id="calibrate" title="Mesurer les capteurs de la vraie carte et mettre les réglages dans les blocs">🎯 Étalonner les capteurs</button>
 <button id="part-fix" title="Un capteur, un moteur ou un afficheur ne marche pas ? La carte cherche le fil échangé ou le mauvais réglage">🩺 Un composant ne marche pas</button>
 <button id="screen-fix" title="L’écran reste vide sur la vraie carte ? Trouve son adresse, vérifie les fils et règle le projet">🩺 Mon écran reste vide</button>
 <button id="board-test" title="Envoyer un programme de test sur ta vraie carte et vérifier chaque composant">🩺 Tester ma carte</button>
  <button id="tidy-blocks" title="Ranger les blocs, trouver ceux qui ne servent à rien">🧹 Ranger les blocs</button>
  <button id="step" title="Lancer la simulation bloc par bloc : le bloc en cours s’allume et on voit les variables">👣 Pas à pas</button>
  <button id="stop" title="Arrêter la simulation" disabled>■ Arrêter</button>
  <button id="mode-code" title="Écrire le programme en C++ au lieu d’utiliser les blocs">⌨ Mode code</button>
  <button id="split-code" title="Voir le code C++ à côté des blocs, mis à jour à chaque changement">⫽ C++ à côté</button>
  <button id="b-undo" title="Annuler la dernière action : blocs, montage ou dessins (Ctrl+Z)">↶</button>
  <button id="b-redo" title="Refaire (Ctrl+Y)">↷</button>
  <button id="upload" title="Envoyer le programme sur la carte branchée en USB. Il est compilé d’avance : l’envoi est rapide.">⬆ Téléverser</button>
  <button id="write" title="Remplacer le code du sketch Arduino par le code des blocs">⬇ Écrire dans le sketch</button>
  <span class="sep"></span>
  <button id="wokwi" title="Copier le code et ouvrir un nouveau projet Wokwi">Wokwi ↗</button>
  <button id="tinkercad" title="Copier le code et ouvrir Tinkercad Circuits">Tinkercad ↗</button>
  <select id="export" title="Exporter"><option value="">⇩ Exporter…</option><option value="circuit">Montage en image (PNG)</option><option value="blocks">Blocs en image (PNG)</option><option value="pio">Projet PlatformIO (C++)</option><option value="mpy">Programme MicroPython (main.py)</option></select>
  <button id="present" title="Mode présentation : plein écran, texte agrandi, sans les menus (touche Échap pour quitter)">🎬 Présenter</button>
  <button id="history" title="Garder des versions du projet, voir ce qui a changé, revenir en arrière">🕘 Versions</button>
  <button id="prefs" title="Préférences : taille du texte, contraste">⚙</button>
  <button id="share" title="Partager : fichier de projet, lien, fiche imprimable">⇪ Partager</button>
  <button id="new-fn" title="Créer une fonction : un nom et ses paramètres, par exemple clignoter(pin, temps)">ƒ Nouvelle fonction</button>
  <button id="kbd-help" title="Raccourcis clavier (touche ?)">⌨</button>
  <button id="widen" title="Agrandir ou réduire le panneau de montage">⇔ Agrandir le montage</button>
  <select id="theme" title="Thème"><option value="adobe">Gris Adobe</option><option value="auto">🎨 auto</option><option value="light">☀ clair</option><option value="dark">🌙 sombre</option></select>
  <select id="lang" title="Langue"><option value="fr">FR</option><option value="en">EN</option></select>
  <span id="status" role="status"></span>
</div>
<div id="main">
  <div id="center">
  <div id="blockly"></div>
  <div id="code-pane" hidden><div class="code-pane-head"><b>C++ en direct</b><span class="hint">clique un nombre ou un texte pour le changer</span><button id="code-pane-close" title="Fermer">✕</button></div></div>
  <textarea id="code-edit" hidden spellcheck="false" aria-label="Code C++ du programme"></textarea>
  </div>
  <div id="splitter" title="Glisser pour redimensionner"></div>
  <div id="side">
    <div id="tabs">
      <button data-tab="sim" class="active">Montage et simulation</button>
      <button data-tab="cablage">Câblage</button>
      <button data-tab="code">Code C++</button>
      <button data-tab="schema">Schéma</button>
      <button data-tab="defis">Défis</button>
      <button data-tab="aide">Aide</button>
    </div>
    <div id="tab-sim" class="tab active">
      <div id="circuit-bar">
        <span>Ajouter :</span>
        <button data-add="led">LED</button>
        <button data-add="button">Bouton</button>
        <button data-add="buzzer">Buzzer</button>
        <button data-add="pot">Potentiomètre</button>
        <button data-add="display">Afficheur</button>
        <button data-add="resistor">Résistance</button>
        <select id="add-more" title="Autres composants"><option value="">+ Autres…</option>
          <option value="custom">Composant personnalisé…</option>
          <option value="breadboard">Plaque d’essai</option><option value="alim">Alimentation de plaque d’essai (Power MB V2)</option><option value="pca9685">Carte 16 servos ou LED (PCA9685)</option>
          <option value="servo">Servomoteur</option><option value="ultrasonic">Capteur ultrason</option>
          <option value="rgb">LED RGB</option><option value="light">Capteur de lumière</option><option value="temp">Capteur de température</option>
          <option value="motor">Moteur + pont L298N</option><option value="stepper">Moteur pas à pas</option><option value="relay">Relais (lampe)</option>
          <option value="strip">Ruban LED (NeoPixel)</option><option value="keypad">Clavier 4×4</option><option value="joystick">Joystick</option>
          <option value="encoder">Encodeur rotatif (KY-040)</option><option value="tft">Écran couleur TFT (ILI9341)</option><option value="tft18">Écran couleur 1,8" 128×160 (ST7735)</option><option value="tft20">Écran couleur 2,0" 240×320 (ST7789, GMT020-02)</option><option value="touch">Tactile de l’écran TFT (XPT2046)</option><option value="soil">Capteur d’humidité du sol</option><option value="mpu">Accéléromètre MPU6050 (inclinaison)</option><option value="bt">Bluetooth HC-05 (téléphone)</option><option value="rfid">Lecteur de badges RFID RC522</option><option value="rain">Capteur de pluie</option><option value="slide">Potentiomètre à glissière</option><option value="hx711">Balance HX711 (poids)</option><option value="seg7">Afficheur 7 segments (1 chiffre)</option><option value="ir">Télécommande infrarouge</option><option value="dfplayer">Lecteur MP3 (DFPlayer Mini)</option><option value="sd">Carte micro SD (enregistreur)</option><option value="sound">Capteur de son</option><option value="gas">Capteur de gaz</option><option value="flame">Capteur de flamme</option><option value="pir">Détecteur de mouvement</option><option value="dht">Capteur DHT22 (température, humidité)</option><option value="rtc">Horloge DS1307</option>
          <option value="lcd">Écran LCD 16×2 (I2C)</option><option value="lcd4">Écran LCD 20×4 (I2C)</option><option value="seg4">Afficheur 4 chiffres sans module (12 broches)</option><option value="tm1637">Afficheur 4 chiffres TM1637 (horloge)</option><option value="tm6">Afficheur 6 chiffres TM1637</option><option value="ht16k33">Afficheur 4 chiffres I2C HT16K33 (2 fils)</option><option value="max7219">Afficheur 8 chiffres MAX7219 (3 fils)</option><option value="lcdp">Écran LCD 16×2 à 16 broches (sans module I2C)</option><option value="oled">Écran OLED 128×64 (I2C)</option><option value="gm12864">Écran LCD graphique 128×64 GM12864-59N (I2C)</option>
        </select>
        <button id="open-drawings" title="Dessiner des images et des animations pour l’écran OLED">🎨 Dessins</button>
        <button id="open-sprites" title="Dessiner tes propres jauges, barres, icônes, boutons, chiffres, personnages…">👾 Sprites</button>
        <button id="open-pages" title="Placer à la souris des textes, valeurs, barres et icônes sur l’écran">🖼 Page</button>
        <button id="open-studio" title="Tout pour ton écran dans une seule fenêtre : écrire, dessiner, animer, menus, modèles">🎬 Studio d’écran</button>
        <button id="open-models" title="Écrans tout prêts : météo, minuteur, thermostat, score, réglages… adaptés à ton écran">🧩 Modèles d’écran</button>
        <button id="open-menus" title="Créer des menus pour l’écran : écrans, sous-menus, réglages, navigation">🧭 Menus</button>
        <button id="open-lcd-anims" title="Créer des animations de texte pour l’écran LCD 16×2">🔤 Animations LCD</button>
        <button id="open-dash" title="Placer à la souris des valeurs, cadrans, courbes et boutons tactiles sur l’écran couleur">📊 Tableau de bord TFT</button>
        <button id="open-fonts" title="Dessiner tes propres lettres pour l’écran OLED ou couleur">🔤 Mes polices</button>
        <button id="open-glyphs" title="Dessiner des caractères personnalisés (pictogrammes) pour l’écran LCD">🔣 Caractères LCD</button>
        <button id="open-library" title="Liste des composants prêts à l’emploi, avec leur brochage">📦 Bibliothèque</button>
        <button id="note-label" title="Écrire une étiquette sur le montage (sous le composant choisi)">🏷 Étiquette</button>
        <button id="note-frame" title="Entourer les composants choisis d’un cadre de couleur">▭ Cadre</button>
        <button id="measure" title="Cliquer deux points sur le montage pour mesurer la distance en cm (touche M)">📏 Mesurer</button>
        <label title="Si décoché, tu tires les fils toi-même et la vérification te dit ce qu’il manque"><input type="checkbox" id="autowire" checked> câbler tout seul</label>
        <select id="wire-style" title="Forme des nouveaux fils"><option value="courbe">fils courbes</option><option value="droit">fils à angles droits</option></select>
        <span class="mode-btns" role="group" aria-label="Mode d’édition"><button id="m-normal" class="on" aria-pressed="true" title="Cliquer et tirer les fils, comme avant">✋ Normal</button><button id="m-select" aria-pressed="false" title="Glisse un cadre pour prendre plusieurs éléments ; Maj + clic pour en ajouter ; glisse le groupe pour le déplacer ; Suppr efface tout ce qui est sélectionné">▭ Sélection</button><button id="m-pencil" aria-pressed="false" title="Glisse depuis une broche : le fil suit ton crayon jusqu’à une autre broche">✎ Crayon</button></span>
        <button id="photo-view" title="Voir le montage comme une photo de ta table : fils épais et brillants, ombres, sans les points de broches">📷 Vue photo</button>
        <button id="bb-mount" title="Placer les petits composants sur une plaque d’essai, comme sur ta table, avec les fils qui partent des trous">🍞 Monter sur une plaque d’essai</button>
        <button id="c-tidy" title="Range les composants en lignes à droite de la carte (annulable avec Ctrl+Z)">⊞ Ranger</button>
        <button id="c-clear" title="Tout supprimer (Ctrl+Z pour revenir)">🗑 Tout effacer</button>
        <select id="c-fond" title="Couleur du fond du montage (utile si un composant se voit mal sur le noir)"><option value="auto">fond : automatique</option><option value="clair">fond : blanc</option><option value="gris">fond : gris</option><option value="sombre">fond : noir</option></select>
        <button id="c-undo" title="Annuler (Ctrl+Z)">↶</button><button id="c-redo" title="Refaire (Ctrl+Y)">↷</button>
      </div>
      <div id="err-box" hidden></div>
      <div id="stage-wrap">
        <div id="stage"></div>
        <div id="view-ctrl"><button id="zoom-in" title="Zoomer">+</button><button id="zoom-out" title="Dézoomer">−</button><button id="fit" title="Tout voir">⤢</button></div>
        <div id="hover"></div>
        <div id="pin-menu" hidden></div>
        <div id="lock-note" hidden>Simulation en cours : clique sur les boutons du montage. Arrête-la pour modifier les fils.</div>
        <button id="lock-big" hidden title="Voir l’écran en grand (ou double-clic sur l’écran)">🔍 Grand écran</button>
      </div>
      <p class="hint" id="help">Tire un fil d’une broche à une autre (ou clique sur les deux). Double-clique sur une broche de l’Arduino pour choisir quoi y brancher. Clique sur un fil ou un composant pour le modifier ; touche Suppr pour l’enlever.</p>
      <div id="inspector" hidden></div>
      <div class="section-head">Vérification du montage <span id="checks-count"></span></div>
      <ul id="checks"></ul>
      <ul id="block-issues"></ul>
      <details id="livevars"><summary>📊 Variables en direct</summary><table id="lv-table"></table></details>
      <div id="stepbar" hidden>
        <div class="insp-row"><b>Pas à pas</b><button id="st-next" class="primary">▶| Bloc suivant</button><button id="st-auto">⏵ Lent</button><button id="st-run">⏩ Continuer</button><button id="st-pause">⏸ Pause</button></div>
        <table id="st-vars"></table>
      </div>
      <div class="section-head">🔋 Consommation
        <select id="supply" title="Alimentation"><option value="usb">USB de l’ordinateur</option><option value="9v">pile 9 V (500 mAh)</option><option value="aa">4 piles AA (2000 mAh)</option><option value="li">batterie 18650 (2600 mAh)</option><option value="lipo">petite batterie LiPo (1000 mAh)</option><option value="bank">batterie USB 10 000 mAh</option></select> <label class="weak-label"><input type="checkbox" id="weak"> pile usée</label></div>
      <div id="power"></div><div class="insp-row"><button id="battery">🔋 Autonomie et veille…</button></div>
      <div class="section-head" id="serial-head">Moniteur série <button id="serial-clear" title="Effacer">✕</button><button id="serial-copy" title="Copier tout le texte">⧉</button><label><input type="checkbox" id="ts"> heure</label><label><input type="checkbox" id="mute"> muet</label></div>
      <pre id="serial"></pre>
      <div class="insp-row"><button id="plot-toggle" title="Courbes des nombres envoyés au moniteur série">📈 Courbes</button><button id="scope-toggle" title="Voir le signal des broches dans le temps">〰 Oscilloscope</button><button id="bus-toggle" title="Les échanges I2C, SPI et série, décodés en clair">🔎 Analyseur</button></div>
      <div id="plot" hidden><div class="insp-row plot-bar"><button id="plot-pause" title="Figer les courbes pour les regarder">⏸ Figer</button><button id="plot-clear" title="Effacer les courbes">✕ Effacer</button><button id="plot-csv" title="Copier les valeurs en tableau (CSV), à coller dans un tableur">⧉ Copier en CSV</button></div><canvas id="plot-canvas" height="170"></canvas><div id="plot-legend"></div></div>
      <div id="scope" hidden>
        <div class="insp-row" id="scope-ctl"></div>
        <canvas id="scope-canvas" height="200"></canvas>
        <div id="scope-info"></div>
      </div>
      <div id="bus" hidden>
        <div class="insp-row"><label><input type="checkbox" data-bus="i2c" checked> I2C</label><label><input type="checkbox" data-bus="spi" checked> SPI</label><label><input type="checkbox" data-bus="uart" checked> Série</label><button id="bus-pause">⏸ Figer</button><button id="bus-clear">✕ Effacer</button><button id="bus-copy" title="Copier le journal">⧉</button></div>
        <canvas id="bus-canvas" height="120"></canvas>
        <div class="bus-list"></div>
      </div>
      <form id="serial-send"><input id="serial-in" placeholder="Écrire au programme… (Entrée pour envoyer)" autocomplete="off"><button>Envoyer</button></form>
      <button id="diagram" title="Copier le schéma au format Wokwi (diagram.json)">⧉ Copier le montage pour Wokwi (diagram.json)</button>
    </div>
    <div id="tab-cablage" class="tab"><div id="wiring-page"></div></div>
    <div id="tab-schema" class="tab">
      <div class="section-head">Schéma électrique <button id="schema-png">⇩ Image</button></div>
      <p class="hint">Les étiquettes de même nom sont reliées entre elles (par exemple toutes les « GND »).</p>
      <div id="schema"></div>
      <div class="section-head">Liste du matériel <button id="bom-copy">Copier</button></div>
      <table id="bom"></table>
      <div class="section-head">Calcul de la résistance d’une LED</div>
      <div id="calc" class="insp-row">
        <label>LED <select id="calc-color"><option value="red">rouge</option><option value="orange">orange</option><option value="yellow">jaune</option><option value="green">verte</option><option value="blue">bleue</option><option value="white">blanche</option></select></label>
        <label>Alimentation <select id="calc-v"><option value="5">5 V</option><option value="3.3">3,3 V</option></select></label>
        <label>Courant voulu <select id="calc-ma"><option>5</option><option>10</option><option selected>15</option><option>20</option></select> mA</label>
      </div>
      <p id="calc-out"></p>
    </div>
    <div id="tab-aide" class="tab">
      <div class="section-head">📚 Bibliothèques à installer</div>
      <p class="hint">Selon les composants de ton montage. Le code généré par les blocs n’en a pas besoin : il a ses propres pilotes. Ces exemples servent si tu écris ton programme avec la bibliothèque.</p>
      <div id="libs"></div>
      <div class="section-head">🎓 Tutoriels</div>
      <div id="tutos" class="insp-row"></div>
      <div class="section-head">📚 Projets guidés</div>
      <p class="hint">Un projet complet, pas à pas. Les bulles t’expliquent chaque étape.</p>
      <div id="guided"></div>
      <div class="section-head">📖 Glossaire</div>
      <input id="gloss-search" placeholder="Chercher un mot : PWM, I2C…" style="width:100%">
      <dl id="gloss"></dl>
      <div class="section-head">🧪 Résultats des tests <button id="tests-refresh">Actualiser</button></div>
      <ul id="tests-out"></ul>
      <div class="section-head">🔍 Analyse du code <button id="analyse">Analyser</button></div>
      <ul id="analyse-out"></ul>
      <div class="section-head">🩺 Pourquoi ça ne marche pas ?</div>
      <div class="insp-row"><button id="diag" class="primary">Analyser le montage</button></div>
      <ul id="diag-out"></ul>
    </div>
    <div id="tab-defis" class="tab">
      <div class="defi" id="panne"><div class="defi-title">🔧 Pannes à trouver</div>
        <div>Un montage qui marchait a une panne cachée. Lance la simulation, observe ce qui ne va pas, trouve la panne et répare-la.</div>
        <div class="insp-row"><button id="pn-new" class="primary">Nouvelle panne</button><button id="pn-hint" disabled>Indice</button><button id="pn-check" disabled>J’ai réparé !</button><button id="pn-give" disabled>Voir la panne</button></div>
        <div id="pn-msg"></div></div>
      <p class="hint">Réussis chaque défi : fais le montage et le programme, lance la simulation, puis clique sur « Vérifier ».</p><div id="defis"></div></div>
    <div id="tab-code" class="tab">
      <div class="insp-row"><button id="copy">Copier</button><button id="import-open" title="Coller du code Arduino et le transformer en blocs">⇧ Code → blocs</button></div>
      <div id="import" hidden>
        <p class="hint">Colle ici un programme Arduino simple. Ce qui ne peut pas devenir un bloc reste en « code C++ ».</p>
        <textarea id="import-src" spellcheck="false" placeholder="void setup() {&#10;  pinMode(13, OUTPUT);&#10;}&#10;void loop() {&#10;  digitalWrite(13, HIGH);&#10;  delay(500);&#10;  digitalWrite(13, LOW);&#10;  delay(500);&#10;}"></textarea>
        <div class="insp-row"><button id="import-go" class="primary">Transformer en blocs</button><button id="import-cancel">Annuler</button><span id="import-msg"></span></div>
      </div>
      <pre id="code"></pre>
    </div>
  </div>
  <div id="dock"><div id="block-insp" hidden></div><div id="proj-insp"></div></div>
  <div id="send-page"></div>
  <aside id="help-pane" hidden></aside>
</div>`;

translateDom(app);
translateLater();
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
$<HTMLSelectElement>('#lang').value = lang;
$<HTMLSelectElement>('#lang').onchange = (e) => {
  setLang((e.target as HTMLSelectElement).value as 'fr' | 'en');
  location.reload();
};
const statusEl = $('#status');
const setStatus = (text: string, kind: '' | 'ok' | 'err' | 'busy' = '') => {
  statusEl.textContent = t(text);
  statusEl.className = kind;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/* ---------------- Blockly ---------------- */
const themeChoice = (() => {
  try {
    return localStorage.getItem('blocs-theme') ?? 'adobe';
  } catch {
    return 'adobe';
  }
})();
const ideDark = document.body.classList.contains('vscode-dark') || document.body.classList.contains('theia-dark') || document.body.classList.contains('vscode-high-contrast');
const dark = themeChoice === 'auto' ? ideDark : themeChoice === 'dark' || themeChoice === 'adobe';
if (themeChoice === 'adobe') document.body.classList.add('adobe');
if (themeChoice !== 'auto') document.body.classList.add(dark ? 'force-dark' : 'force-light');
$<HTMLSelectElement>('#theme').value = themeChoice;
$<HTMLSelectElement>('#theme').onchange = (e) => {
  try {
    localStorage.setItem('blocs-theme', (e.target as HTMLSelectElement).value);
  } catch {
    /* ignore */
  }
  location.reload();
};
if (dark) document.body.classList.add('dark');
const theme = Blockly.Theme.defineTheme('blocsArduino', {
  name: 'blocsArduino',
  base: Blockly.Themes.Classic,
  blockStyles: BLOCK_STYLES,
  categoryStyles: CATEGORY_STYLES,
  componentStyles: dark
    ? {
        workspaceBackgroundColour: themeChoice === 'adobe' ? '#1e1e1e' : '#16181c', toolboxBackgroundColour: themeChoice === 'adobe' ? '#2c2c2c' : '#1f2227', toolboxForegroundColour: '#dfe3e8',
        flyoutBackgroundColour: themeChoice === 'adobe' ? '#333333' : '#23262c', flyoutForegroundColour: '#d0d4da', scrollbarColour: themeChoice === 'adobe' ? '#555' : '#4a4f57', flyoutOpacity: 1,
      }
    : { workspaceBackgroundColour: '#f7f9fb', toolboxBackgroundColour: '#eef2f5', flyoutBackgroundColour: '#ffffff', flyoutOpacity: 1 },
});

/** A box with ideas of code for the component just added: what to do, which blocks, an example. */
const label0 = (ty: PartType) => partLabel({ version: 2, parts: [{ id: '_', type: ty, x: 0, y: 0 } as CPart], wires: [] }, { id: '_', type: ty, x: 0, y: 0 } as CPart);
function showIdeas(part: CPart) {
  if (loading || demoRunning) return;
  const ideas = ideasFor(part.type);
  if (!ideas.length) return; // e.g. the resistor added with a LED: the box for the LED stays
  document.getElementById('ideas')?.remove();
  const box = document.createElement('div');
  box.id = 'ideas';
  box.innerHTML = `<div class="dr-panel ideas-panel"><div class="dr-head"><b>${esc(t('Idées de code pour'))} ${esc(state.label(part))}</b><button id="ideas-close">${esc(t('Fermer'))}</button></div>
    ${ideas.map((x) => `<details class="idea"><summary><b>${esc(x.titre)}</b> — ${esc(x.quoi)}</summary><p><b>${esc(t('Blocs'))} :</b> ${esc(x.blocs)}</p><pre>${esc(x.code)}</pre></details>`).join('')}</div>`;
  document.body.appendChild(box);
  box.querySelector('#ideas-close')!.addEventListener('click', () => box.remove());
  // modules that go well with this one: one click adds (and wires) them
  const WITH: Partial<Record<PartType, [PartType, string][]>> = {
    lcd: [['temp', '🌡 thermomètre'], ['light', '☀ capteur de lumière'], ['button', 'bouton'], ['encoder', 'encodeur rotatif'], ['dht', 'DHT22']],
    oled: [['temp', '🌡 thermomètre'], ['light', '☀ capteur de lumière'], ['button', 'bouton'], ['encoder', 'encodeur rotatif'], ['dht', 'DHT22']],
    tft: [['temp', '🌡 thermomètre'], ['light', '☀ capteur de lumière'], ['button', 'bouton'], ['encoder', 'encodeur rotatif']],
    tm1637: [['button', 'bouton'], ['rtc', 'horloge DS1307'], ['temp', '🌡 thermomètre']],
    ht16k33: [['button', 'bouton'], ['rtc', 'horloge DS1307'], ['temp', '🌡 thermomètre']],
    max7219: [['button', 'bouton'], ['rtc', 'horloge DS1307']],
    strip: [['button', 'bouton'], ['sound', 'capteur de son'], ['pot', 'potentiomètre']],
  };
  const extra = WITH[part.type];
  if (extra) {
    const row = document.createElement('div');
    row.className = 'insp-row ideas-with';
    row.innerHTML = `<b>${esc(t('Ajouter aussi'))} :</b>` + extra.map(([ty, label]) => `<button data-add-with="${ty}">+ ${esc(t(label))}</button>`).join('');
    row.onclick = (e) => {
      const ty = (e.target as HTMLElement).closest<HTMLElement>('[data-add-with]')?.dataset.addWith as PartType | undefined;
      if (!ty) return;
      ed.addFunction(ty);
      state.circuit = ed.circuit;
      setStatus(`${label0(ty)} ajouté au montage`, 'ok');
    };
    box.querySelector('.ideas-panel')!.appendChild(row);
  }
}
installTooltips(); // before the blocks are shown: each one gets its tooltip
const MEDIA = (() => {
  const src = document.querySelector<HTMLScriptElement>('script[src*="webview.js"]')?.src;
  return src ? new URL('media/', src).href : 'media/';
})();
// first of all: the windows stay right even if something later goes wrong
initWindows();
initNames(t);
setupMotion();
const ws = Blockly.inject('blockly', {
  toolbox: toolbox as any,
  theme,
  renderer: 'blocs',
  sounds: false,
  // the pictures of Blockly are in the extension (next to this script), not on the Internet
  media: MEDIA,
  trashcan: true,
  zoom: { controls: true, wheel: true, startScale: 0.85 },
  grid: { spacing: 24, length: 2, colour: dark ? '#333' : '#dde', snap: true },
  move: { scrollbars: true, drag: true, wheel: false },
});
(window as any).__ws = ws, ((window as any).__Blockly = Blockly); // handles for the automatic tests
registerListCategory(ws);
registerCircuitCategory(ws, () => openDrawings(drawingsChanged, insertDrawing), () => menuEditor());
ws.addChangeListener(Blockly.Events.disableOrphans);
// a block fitted with the mouse: a small spring (not when a program is opened or undone)
let carried = 0;
ws.addChangeListener((e: any) => {
  if (e.type === Blockly.Events.BLOCK_DRAG) carried = e.isStart ? Infinity : performance.now() + 150;
  else if (e.type === Blockly.Events.BLOCK_MOVE && e.newParentId && e.newParentId !== e.oldParentId && performance.now() < carried) snap((ws.getBlockById(e.blockId) as any)?.pathObject?.svgPath);
});
{ // a block deleted while its gear is open: Blockly looks for it, fails, and loses the changes that follow (Ctrl+Z would miss them)
  const fire = ws.fireChangeListener.bind(ws);
  ws.fireChangeListener = (e: any) => { if (e.type !== 'bubble_open' || !e.blockId || ws.getBlockById(e.blockId)) fire(e); };
}

/** The screen of that kind in the circuit; one is added (and wired) when there is none. */
function screenPart(type: 'oled' | 'lcd' | 'tft'): CPart {
  const found = ed.circuit.parts.find((p) => p.type === type);
  if (found) return found;
  const added = ed.addFunction(type);
  state.circuit = ed.circuit; // the PART menus of the blocks read the circuit
  return added;
}

/** Puts a block at the end of « au démarrage » (SETUP) or « répéter indéfiniment » (LOOP), and shows it. */
function addToProgram(json: any, where: 'SETUP' | 'LOOP') {
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  const block = Blockly.serialization.blocks.append(json, ws, { recordUndo: true }) as Blockly.BlockSvg;
  if (prog) {
    const conn = prog.getInput(where)!.connection!;
    let last = conn.targetBlock();
    if (!last) conn.connect(block.previousConnection!);
    else {
      while (last.getNextBlock()) last = last.getNextBlock()!;
      last.nextConnection!.connect(block.previousConnection!);
    }
  }
  block.select();
  ws.centerOnBlock(block.id);
}

/** A part that the blocks of a model need: one of the same kind, or a new one. */
const adoptPart = (p: CPart, taken: Set<string>) => {
  const have = ed.circuit.parts.find((x) => x.type === p.type && !taken.has(x.id));
  if (have) return have.id;
  const { id, type, x, y, ...rest } = p as any;
  for (const k of Object.keys(rest)) if (/^(want|rot|i2cAddr)$/.test(k)) delete rest[k];
  return ed.addFunction(p.type, undefined, undefined, ed.autoWire, rest).id;
};
/** « Modèles d'écran »: makes sure the screen and the parts exist, then puts the blocks in the program. */
function screenWizard(first?: string) {
  const mine: ScreenChoice[] = ed.circuit.parts.filter((p) => screenKind(p) || ['tm1637', 'seg4', 'ht16k33', 'max7219'].includes(p.type)).map((p) => ({ id: p.id, label: partLabel(ed.circuit, p), part: p }));
  const fresh: ScreenChoice[] = [...TARGETS.map((x) => ({ id: '+' + x.id, label: `➕ ${t(x.label)}`, part: { type: x.type as PartType, ...x.set } })), { id: '+tm1637', label: `➕ ${t('Afficheur 4 chiffres (TM1637)')}`, part: { type: 'tm1637' as PartType } }, { id: '+ht16k33', label: `➕ ${t('Afficheur 4 chiffres I2C (HT16K33)')}`, part: { type: 'ht16k33' as PartType } }, { id: '+max7219', label: `➕ ${t('Afficheur 8 chiffres (MAX7219)')}`, part: { type: 'max7219' as PartType } }];
  openScreenWizard({
    screens: [...mine, ...fresh], first: first ?? mine[0]?.id ?? '+lcd16', t,
    mine: myModels,
    keep: (on, done) => {
      const p = ed.circuit.parts.find((x) => x.id === on.id)!;
      askName(t('Nom du modèle'), partLabel(ed.circuit, p), (name) => {
        const r = keepModel(currentProject(), p, name.trim() || partLabel(ed.circuit, p), ws, t);
        setStatus(t(r === 'ok' ? 'Modèle gardé : tu le retrouves dans tous tes projets' : r === 'empty' ? 'Aucun bloc n’écrit encore sur cet écran' : 'Plus de place pour garder ce modèle : supprime-en un'), r === 'ok' ? 'ok' : 'err');
        done();
      });
    },
    forget: (id, done) => void confirmBox(`${t('Supprimer ce modèle')} : « ${myModels().find((m) => m.id === id)?.name} » ?`).then((yes) => yes && (forgetModel(id), done())),
    onPick: (choice, on, replace) => {
      let asleep = 0;
      const own = 'name' in choice ? myModels().find((m) => m.id === choice.id) : undefined;
      const what = own ? asScreenModel(own, adoptPart, (n) => (asleep = n)) : (choice as ScreenModel | ScreenTemplate);
      const { type, ...extra } = on.part;
      const scr: CPart = on.id.startsWith('+') ? ed.addFunction(type, undefined, undefined, ed.autoWire, extra) : ed.circuit.parts.find((p) => p.id === on.id)!;
      state.circuit = ed.circuit;
      const need = (ty: PartType, n: number, names: string[]) => {
        const have = ed.circuit.parts.filter((p) => p.type === ty);
        while (have.length < n) {
          const p = ed.addFunction(ty, undefined, undefined, ed.autoWire, { name: names[have.length] });
          have.push(p);
        }
        state.circuit = ed.circuit;
        return have.slice(0, n).map((p) => p.id);
      };
      const old = Blockly.Events.getGroup();
      Blockly.Events.setGroup(true); // one Ctrl+Z takes everything back
      try {
        if (replace) {
          const prog = ws.getBlocksByType('arduino_programme', false)[0];
          for (const b of ws.getTopBlocks(false)) if (b !== prog) b.dispose(false);
          for (const n of ['SETUP', 'LOOP']) for (let b = prog?.getInputTargetBlock(n); b; b = prog!.getInputTargetBlock(n)) b.dispose(true);
        }
        const variable = (name: string) => (ws.getAllVariables().find((v) => v.name === name) ?? ws.createVariable(name)).getId();
        const made: { setup?: any[]; loop?: any[]; hats?: any[] } = 'uses' in what ? what.make({ part: scr, ws, esp: onEsp(), need, variable }) : what.make(scr.id, need('button', what.buttons, []));
        const hasWifi = ['wifi_connect', 'wifi_portal', 'wifi_create'].some((x) => ws.getBlocksByType(x, false).length > 0);
        for (const j of made.setup ?? []) if (!(hasWifi && j.type === 'wifi_connect')) addToProgram(j, 'SETUP');
        for (const j of made.loop ?? []) addToProgram(j, 'LOOP');
        // the « quand… » blocks go to the right of the program
        const box = ws.getBlocksBoundingBox();
        let y = Math.max(20, box.top);
        for (const j of made.hats ?? []) {
          const b = Blockly.serialization.blocks.append({ ...j, x: Math.round(box.right + 40), y }, ws, { recordUndo: true }) as Blockly.BlockSvg;
          y += b.getHeightWidth().height + 30;
        }
        const prog = ws.getBlocksByType('arduino_programme', false)[0];
        Blockly.common.getSelected()?.unselect();
        if (prog) { // the start of the program at the top left
          const at = prog.getRelativeToSurfaceXY();
          ws.scroll(20 - at.x * ws.scale, 20 - at.y * ws.scale);
        }
        document.getElementById('ideas')?.remove();
      } finally {
        Blockly.Events.setGroup(old);
      }
      scheduleSave();
      if (own) refreshCode(), ws.refreshToolboxSelection();
      if ((what.id === 'vide' || DRAW) && screenKind(scr)) return refreshCode(), writeOnScreen(scr);
      setStatus(`« ${own ? what.title : t(what.title)} » ${t('ajouté au programme : clique sur Lancer')}${asleep ? ` (${asleep} ${t('blocs ne vont pas sur cet écran : ils sont en gris')})` : ''}`, 'ok');
    },
  });
}

/** The menu editor; « Ajouter au programme » puts the menu block, the blocks of the choices and pages, and what is missing in the circuit. */
function menuEditor() {
  openMenuEditor({
    changed: () => {
      scheduleSave();
      refreshCode();
      ws.refreshToolboxSelection();
    },
    insert: (app: MenuApp) => insertMenu(app),
  });
}
/** The blocks that read the controls of a navigation (they become the inputs of the menu block), adding the parts that are missing. */
function navInputs(nav: MenuApp['nav']): Record<string, any> {
  const need = (type: PartType, n: number) => {
    const have = ed.circuit.parts.filter((p) => p.type === type);
    while (have.length < n) have.push(ed.addFunction(type));
    state.circuit = ed.circuit;
    return have;
  };
  const press = (id: string) => ({ block: { type: 'comp_button', fields: { PART: id } } });
  const cmp = (op: string, a: any, n: number) => ({ block: { type: 'logic_compare', fields: { OP: op }, inputs: { A: a, B: { shadow: { type: 'math_number', fields: { NUM: n } } } } } });
  if (nav === 'b2') {
    const b = need('button', 2);
    return { NEXT: press(b[0].id), OK: press(b[1].id) };
  }
  if (nav === 'b3') {
    const b = need('button', 3);
    return { PREV: press(b[0].id), NEXT: press(b[1].id), OK: press(b[2].id) };
  }
  if (nav === 'b4') {
    const b = need('button', 4);
    return { PREV: press(b[0].id), NEXT: press(b[1].id), OK: press(b[2].id), BACK: press(b[3].id) };
  }
  if (nav === 'pot') {
    const [pt] = need('pot', 1);
    const b = need('button', 1);
    const turn = (dir: string) => ({ block: { type: 'comp_pot_turn', fields: { PART: pt.id, DIR: dir } } });
    return { NEXT: turn('1'), PREV: turn('-1'), OK: press(b[0].id) };
  }
  if (nav === 'enc') {
    const [e] = need('encoder', 1);
    return { NEXT: { block: { type: 'comp_enc_right', fields: { PART: e.id } } }, PREV: { block: { type: 'comp_enc_left', fields: { PART: e.id } } }, OK: { block: { type: 'comp_enc_btn', fields: { PART: e.id } } } };
  }
  if (nav === 'joy') {
    const [j] = need('joystick', 1);
    const axis = (a: string) => ({ block: { type: 'comp_joy', fields: { PART: j.id, AXIS: a } } });
    return { PREV: cmp('GT', axis('VERT'), 50), NEXT: cmp('LT', axis('VERT'), -50), BACK: cmp('GT', axis('HORZ'), 50), OK: { block: { type: 'comp_joy_press', fields: { PART: j.id } } } };
  }
  if (nav === 'ir') {
    const [r] = need('ir', 1);
    const key = (c: string) => ({ block: { type: 'comp_ir_key', fields: { PART: r.id, KEY: c } } });
    return { PREV: key('0xE0'), NEXT: key('0x90'), OK: key('0xA8'), BACK: key('0xC2') };
  }
  const [k] = need('keypad', 1);
  const key = (c: string) => ({ block: { type: 'comp_key_is', fields: { PART: k.id, KEY: c } } });
  return { PREV: key('2'), NEXT: key('8'), OK: key('5'), BACK: key('*') };
}
/** Puts the controls into a menu block that is already in the program. */
function fillMenuInputs(block: Blockly.Block, inputs: Record<string, any>) {
  for (const name of ['NEXT', 'PREV', 'OK', 'BACK']) {
    const inp = block.getInput(name);
    if (!inp?.connection) continue;
    inp.connection.targetBlock()?.dispose(false);
    if (!inputs[name]) continue;
    const child = Blockly.serialization.blocks.append(inputs[name].block, ws, { recordUndo: true }) as Blockly.BlockSvg;
    inp.connection.connect(child.outputConnection!);
  }
}
function insertMenu(app: MenuApp) {
  chooseNav(app.nav, (nav) => {
    app.nav = nav;
    scheduleSave();
    insertMenuWith(app);
  });
}
function insertMenuWith(app: MenuApp) {
  const kind = ed.circuit.parts.find((p) => p.type === 'lcd' || p.type === 'oled' || p.type === 'tft')?.type as 'lcd' | 'oled' | 'tft' | undefined;
  const scr = screenPart(kind ?? 'lcd');
  const inputs = navInputs(app.nav);
  state.circuit = ed.circuit;
  // the settings' variables, so that the blocks can use them
  for (const s of app.screens) for (const it of s.items) if (it.setting && /^[A-Za-z_]\w*$/.test(it.setting.var) && !ws.getAllVariables().some((v) => v.name === it.setting!.var)) ws.createVariable(it.setting.var);
  // the menu block: updated in place if it is already there
  const old = ws.getBlocksByType('menu_app', false).find((b) => b.getFieldValue('MENU') === app.id);
  old?.dispose(true);
  addToProgram({ type: 'menu_app', fields: { PART: scr.id, MENU: app.id }, inputs }, 'LOOP');
  // one block per « run blocks » choice and per page, if not there yet
  let y = 40;
  const right = Math.max(400, ...ws.getTopBlocks(false).map((b) => b.getRelativeToSurfaceXY().x + b.getHeightWidth().width)) + 60;
  const say = (text: string, row: number) => ({ block: { type: 'comp_scr_align', fields: { PART: scr.id, ALIGN: '0' }, inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: text } } }, ROW: { shadow: { type: 'math_number', fields: { NUM: row } } } } } });
  const add = (json: any) => {
    const b = Blockly.serialization.blocks.append({ ...json, x: right, y }, ws, { recordUndo: true }) as Blockly.BlockSvg;
    y += b.getHeightWidth().height + 30;
  };
  for (const s of app.screens) {
    if (s.kind === 'page' && !ws.getBlocksByType('menu_on_page', false).some((b) => b.getFieldValue('SCREEN') === `${app.id}/${s.id}`))
      add({ type: 'menu_on_page', fields: { SCREEN: `${app.id}/${s.id}` }, inputs: { DO: say(s.title + ' : ...', app.title ? 2 : 1) } });
    for (const it of s.items)
      if (it.action === 'blocks' && !ws.getBlocksByType('menu_on_item', false).some((b) => b.getFieldValue('ITEM') === `${app.id}/${it.id}`))
        add({ type: 'menu_on_item', fields: { ITEM: `${app.id}/${it.id}` }, inputs: { DO: { block: { ...say(it.label + ' !', 1).block, next: { block: { type: 'arduino_delay', inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 1000 } } } } } } } } } });
  }
  refreshCode();
  scheduleSave();
  ws.refreshToolboxSelection();
  setStatus(`Menu « ${app.name} » ajouté au programme`, 'ok');
}

/** The card of the last simulation: its files can be looked at after the program wrote them. */
let lastSd: SdCard | null = null;
function sdFilesDialog() {
  document.getElementById('sd-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'sd-dlg';
  const files = lastSd?.files() ?? [];
  const dec = new TextDecoder();
  box.innerHTML = `<div class="dr-panel" style="width:min(640px,95vw)"><div class="dr-head"><b>📂 ${esc(t('Fichiers de la carte SD'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${!lastSd ? `<p class="hint">${esc(t('Lance la simulation : les fichiers écrits par le programme apparaîtront ici.'))}</p>` : !files.length ? `<p class="hint">${esc(t('La carte est vide pour l’instant.'))}</p>` : files.map((f) => `<details open><summary><b>${esc(f.name)}</b> · ${f.data.length} ${esc(t('octets'))}</summary><pre class="sd-pre">${esc(dec.decode(f.data.slice(0, 20000)))}</pre></details>`).join('')}
    <div class="insp-row"><button data-a="refresh">↻ ${esc(t('Actualiser'))}</button></div></div>`;
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close') box.remove();
    if (a === 'refresh') sdFilesDialog();
  };
  document.body.appendChild(box);
}

/** « How do you want to move in the menu? »: the choices, with what each adds to the circuit. */
function chooseNav(current: MenuApp['nav'], done: (nav: MenuApp['nav']) => void) {
  document.getElementById('nav-dlg')?.remove();
  const count = (t: PartType) => ed.circuit.parts.filter((p) => p.type === t).length;
  const have = (t: PartType, n: number) => (count(t) >= n ? `✓ ${t === 'button' ? `tu as déjà ${count(t)} bouton${count(t) > 1 ? 's' : ''}` : 'déjà dans le montage'}` : `ajoute ${n - count(t)} ${({ button: 'bouton', pot: 'potentiomètre', encoder: 'encodeur', joystick: 'joystick', ir: 'télécommande', keypad: 'clavier' } as any)[t]}${n - count(t) > 1 ? 's' : ''}`);
  const NAV: [MenuApp['nav'], string, string, string][] = [
    ['b2', '🔘🔘', '2 boutons', `suivant, OK · appui long sur OK = retour · ${have('button', 2)}`],
    ['b3', '🔘🔘🔘', '3 boutons', `haut, bas, OK · appui long = retour · ${have('button', 3)}`],
    ['b4', '🔘🔘🔘🔘', '4 boutons', `haut, bas, OK, retour · ${have('button', 4)}`],
    ['pot', '🎛🔘', 'potentiomètre + bouton', `tourner pour choisir, bouton = OK · ${have('pot', 1)} · ${have('button', 1)}`],
    ['enc', '🎚', 'encodeur rotatif', `tourner, appuyer · ${have('encoder', 1)}`],
    ['joy', '🕹', 'joystick', `haut/bas, appui = OK, droite = retour · ${have('joystick', 1)}`],
    ['ir', '📺', 'télécommande', `⏮ ⏭ ▶ ↩ · ${have('ir', 1)}`],
    ['key', '⌨', 'clavier 4×4', `2, 8, 5, * · ${have('keypad', 1)}`],
  ];
  const box = document.createElement('div');
  box.id = 'nav-dlg';
  box.innerHTML = `<div class="dr-panel nav-panel"><div class="dr-head"><b>🧭 ${esc(t('Comment veux-tu naviguer dans le menu ?'))}</b><button data-a="close">${esc(t('Annuler'))}</button></div>
    <p class="hint">${esc(t('Ce qui manque est ajouté au montage et branché, puis le code se fait tout seul.'))}</p>
    <div class="home-cards">${NAV.map(([id, icon, title, info]) => `<button class="home-card${id === current ? ' on' : ''}" data-nav="${id}"><span class="home-emoji">${icon}</span><span><b>${esc(t(title))}</b><br><span class="hint">${esc(info)}</span></span></button>`).join('')}</div></div>`;
  box.onclick = (e) => {
    const el = e.target as HTMLElement;
    const nav = el.closest<HTMLElement>('[data-nav]')?.dataset.nav as MenuApp['nav'] | undefined;
    if (nav) {
      box.remove();
      done(nav);
    } else if (el.closest('[data-a=close]') || el === box) box.remove();
  };
  document.body.appendChild(box);
}
/** A menu block put in the program without controls: offer to add them. */
let navOffered = new Set<string>();
ws.addChangeListener((e: any) => {
  if (loading || e.type !== Blockly.Events.BLOCK_CREATE) return;
  setTimeout(() => {
    for (const b of ws.getBlocksByType('menu_app', false)) {
      if (navOffered.has(b.id) || b.getInputTargetBlock('NEXT') || b.getInputTargetBlock('OK')) continue;
      navOffered.add(b.id);
      const app = state.menus.find((m) => m.id === b.getFieldValue('MENU'));
      chooseNav(app?.nav ?? 'b2', (nav) => {
        if (app) app.nav = nav;
        fillMenuInputs(b, navInputs(nav));
        refreshCode();
        scheduleSave();
        setStatus('Commandes du menu ajoutées au montage et au programme', 'ok');
      });
    }
  }, 50);
});

/** The visual page editor: its blocks go in the loop, the start, or a page of a menu. */
function pageEditor() {
  state.pageVars = () => ws.getAllVariables().map((v) => v.name);
  openPageEditor({
    changed: () => scheduleSave(),
    insert: (page, where) => {
      const kind = (ed.circuit.parts.find((p) => p.type === 'lcd' || p.type === 'oled' || p.type === 'tft')?.type ?? 'lcd') as 'lcd' | 'oled' | 'tft';
      const scr = screenPart(kind);
      const ensureVar = (name: string) => (ws.getAllVariables().find((v) => v.name === name) ?? ws.createVariable(name)).getId();
      const stack = pageBlocks(page, scr.id, kind, ensureVar);
      if (!stack) return setStatus('La page est vide', 'err');
      if (where === 'LOOP' || where === 'SETUP') addToProgram(stack, where);
      else {
        let host = ws.getBlocksByType('menu_on_page', false).find((b) => b.getFieldValue('SCREEN') === where);
        if (!host) host = Blockly.serialization.blocks.append({ type: 'menu_on_page', fields: { SCREEN: where }, x: 40, y: 40 }, ws, { recordUndo: true }) as Blockly.BlockSvg;
        const blk = Blockly.serialization.blocks.append(stack, ws, { recordUndo: true }) as Blockly.BlockSvg;
        const conn = host.getInput('DO')!.connection!;
        let last = conn.targetBlock();
        if (!last) conn.connect(blk.previousConnection!);
        else {
          while (last.getNextBlock()) last = last.getNextBlock()!;
          last.nextConnection!.connect(blk.previousConnection!);
        }
      }
      refreshCode();
      scheduleSave();
      setStatus(`« ${page.name} » ajoutée au programme`, 'ok');
    },
  });
}

/** From the drawing editor: one image is shown at the start, an animation plays in the loop. */
function insertDrawing(d: Drawing, ms: number) {
  const oled = screenPart('oled');
  const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
  if (d.frames.length > 1) addToProgram({ type: 'comp_oled_anim', fields: { PART: oled.id, DRAWING: d.id }, inputs: { MS: num(ms) } }, 'LOOP');
  else addToProgram({ type: 'comp_oled_draw', fields: { PART: oled.id, DRAWING: d.id }, inputs: { FRAME: num(1) } }, 'SETUP');
  setStatus(`« ${d.name} » ajouté au programme (${d.frames.length > 1 ? 'dans « répéter indéfiniment »' : 'dans « au démarrage »'})`, 'ok');
}

function drawingsChanged() {
  refreshCode();
  scheduleSave();
  ws.refreshToolboxSelection();
}

/* ---------------- Circuit editor ---------------- */
const ed = new CircuitEditor($('#stage'));
(window as any).__ed = ed;
let phone: Phone | null = null; // the simulated phone of the ESP32
let loading = false;

state.label = (p) => partLabel(ed.circuit, p);
/** The C++ code of the blocks. With instrument=true (simulation only), each block also tells the simulator
 * which block is running, and where the variables are: the shown and uploaded code stay clean. */
/** In « mode code » the program is the text the user wrote; otherwise it is made from the blocks. */
let codeOverride: string | null = null;
/** « Alléger mes blocs »: what is repeated or useless, before and after. */
function slim() {
  if (runner) stopSim();
  slimDialog({
    ws, theme, renderer: 'blocs', media: MEDIA, esc,
    show: (id) => { ws.centerOnBlock(id); (ws.getBlockById(id) as Blockly.BlockSvg | null)?.select(); },
    done: (n) => setStatus(`${n} ${t('blocs en moins')} · ${t('Ctrl+Z pour annuler')}`, 'ok'),
    flash: (w) => { const c = generateBlocks(false, w); return `${c.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l)).length} ${t('lignes')}`; },
  });
}
function generate(instrument = false): string {
  if (codeOverride !== null) return codeOverride;
  return generateBlocks(instrument);
}
function generateBlocks(instrument = false, from: Blockly.Workspace = ws): string {
  state.circuit = ed.circuit;
  state.sim = analyze(ed.circuit, null).sim; // pins of the named blocks come from the wires
  arduino.stepping = instrument;
  if (onEsp() && instrument) {
    const mods = state.sim.mods, gpio = (n?: number) => (n === undefined ? -1 : Number(pinName(n).slice(1)));
    planTwin(ed.circuit.parts.some((p) => ['tft', 'touch', 'sd', 'rfid'].includes(p.type)), mods.filter((m) => m.type === 'ir').map((m) => gpio(m.pins.DAT)), mods.filter((m) => m.type === 'bt').map((m) => gpio(m.pins.TXD)));
    setTwin(true);
  }
  let code = '';
  try {
    code = arduino.workspaceToCode(from);
  } finally {
    setTwin(false);
    arduino.stepping = false;
  }
  if (instrument) {
    step.ids = [...arduino.stepIds];
    step.vars = [...arduino.stepVars];
  }
  return code;
}

let lastCode = '';
let lastCompileError = '';
let selectedBlock: string | null = null;
function refreshCode() {
  lastCode = generate();
  const pre = $('#code');
  // the functions that the app adds by itself are folded: the program of the user is what matters here
  const lines = lastCode.split('\n'), html = (from: number, to: number) => lines.slice(from, to).map((l, i) => `<span data-l="${from + i}">${(codeOverride === null ? lineHtml(l) : esc(l)) || ' '}</span>`).join('\n');
  const own = new Set<number>();
  for (const [a, b] of arduino.lineMap.values()) for (let i = a; i <= b; i++) own.add(i);
  const names = new Set(arduino.stepVars.map((v) => v.name)), runs: { from: number; to: number; app: boolean }[] = [];
  for (let i = 0; i < lines.length; ) {
    let e = i, depth = 0, mine = codeOverride !== null || i < 2;
    // a paragraph: up to an empty line outside the braces
    for (; e < lines.length; e++) {
      const l = lines[e];
      if (!l.trim() && !depth && e > i) break;
      depth += (l.match(/\{/g)?.length ?? 0) - (l.match(/\}/g)?.length ?? 0);
      if (depth < 0) depth = 0;
      if (own.has(e) || /^void (setup|loop)\(\)/.test(l) || names.has(/^(?=\w)[\w ]*?(\w+)(\[\d+\])? *(=|;)/.exec(l)?.[1] ?? '') || /^struct \w+;$/.test(l)) mine = true;
    }
    const last = runs[runs.length - 1];
    if (last && last.app === !mine) last.to = e;
    else runs.push({ from: i, to: e, app: !mine });
    i = e;
  }
  pre.innerHTML = runs.map((r) => (r.app && r.to - r.from > 4 ? `<span class="code-app"><button data-fold>${esc(t('Fonctions ajoutées par l’appli'))} · ${r.to - r.from} ${esc(t('lignes'))}</button><span class="code-in">\n${html(r.from, r.to)}</span></span>` : html(r.from, r.to))).join('\n');
  highlightBlock(selectedBlock);
}

/* Block ↔ code: the selected block's lines are highlighted; a click on a line selects its block */
function highlightBlock(id: string | null) {
  selectedBlock = id;
  const range = id ? arduino.lineMap.get(id) : undefined;
  let first: HTMLElement | null = null;
  $('#code').querySelectorAll<HTMLElement>('span[data-l]').forEach((el) => {
    const l = Number(el.dataset.l);
    const on = !!range && l >= range[0] && l <= range[1];
    el.classList.toggle('hl', on);
    if (on && !first) first = el;
  });
  if (first && ($('#tab-code').classList.contains('active') || !$('#code-pane').hidden)) (first as HTMLElement).scrollIntoView({ block: 'nearest' });
}
ws.addChangeListener((e: any) => {
  if (e.type === Blockly.Events.SELECTED) highlightBlock(e.newElementId ?? null);
});
initCodeLink($('#code'), { ws, generate: () => generate(), lines: () => arduino.lineMap, say: setStatus, t, locked: () => codeOverride !== null });
$('#code').addEventListener('click', (e) => {
  if ((e.target as HTMLElement).tagName === 'INPUT') return;
  if ((e.target as HTMLElement).closest('[data-fold]')) return void $('#code').classList.toggle('all');
  const span = (e.target as HTMLElement).closest('span[data-l]') as HTMLElement | null;
  if (!span) return;
  const l = Number(span.dataset.l);
  let best: string | null = null;
  let size = Infinity;
  for (const [id, [a, b]] of arduino.lineMap) if (l >= a && l <= b && b - a < size) [best, size] = [id, b - a];
  const block = best ? ws.getBlockById(best) : null;
  if (block) {
    Blockly.common.setSelected(block as Blockly.BlockSvg);
    ws.centerOnBlock(block.id);
  }
});

/* ---- What a line of C++ does: a bubble when the mouse is over it ---- */
{
  const tip = document.createElement('div');
  tip.id = 'code-tip';
  tip.hidden = true;
  document.body.appendChild(tip);
  let lastL = -1;
  $('#code').addEventListener('mousemove', (e) => {
    const span = (e.target as HTMLElement).closest<HTMLElement>('span[data-l]');
    if (!span) return void (tip.hidden = true);
    const l = Number(span.dataset.l);
    if (l !== lastL) {
      lastL = l;
      const text = explainLine(span.textContent ?? '');
      let best: string | null = null, size = Infinity;
      for (const [id, [a, b]] of arduino.lineMap) if (l >= a && l <= b && b - a < size) [best, size] = [id, b - a];
      const blk = best ? ws.getBlockById(best) : null;
      const from = blk ? `<div class="ct-from">${esc(t('Écrit par le bloc'))} « ${esc(blk.toString().slice(0, 50))} »</div>` : '';
      tip.innerHTML = (text ? `<div>${esc(t(text))}</div>` : '') + from;
      tip.hidden = !tip.innerHTML;
    }
    tip.style.left = Math.min(e.clientX + 14, innerWidth - 330) + 'px';
    tip.style.top = Math.min(e.clientY + 16, innerHeight - 90) + 'px';
  });
  $('#code').addEventListener('mouseleave', () => ((tip.hidden = true), (lastL = -1)));
}

/* ---- « ❓ Que fait ce bloc ? » in the right-click menu of every block ---- */
function explainBlock(b: Blockly.Block) {
  document.getElementById('explain-dlg')?.remove();
  let code = '';
  try {
    state.circuit = ed.circuit;
    state.sim = analyze(ed.circuit, null).sim;
    arduino.init(ws);
    const c = arduino.blockToCode(b, true);
    code = (Array.isArray(c) ? c[0] : c).replace(/[\u0001-\u0003][^\u0002]*\u0002/g, '').replace(/[\u0001-\u0003]/g, '');
  } catch {
    code = '';
  }
  const defs = [...arduino.definitions.values()].join('\n\n');
  const lines = code.split('\n').filter((l) => l.trim());
  const box = document.createElement('div');
  box.id = 'explain-dlg';
  const tip = typeof b.tooltip === 'function' ? (b.tooltip as () => string)() : String(b.tooltip ?? '');
  box.innerHTML = `<div class="dr-panel" style="width:min(640px,95vw)"><div class="dr-head"><b>❓ ${esc(t('Que fait ce bloc ?'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="ex-block">« ${esc(b.toString())} »</div>
    ${tip ? `<p>${esc(tip)}</p>` : ''}
    ${lines.length ? `<div class="section-head">${esc(t('Le code C++ qu’il écrit, ligne par ligne'))}</div><table class="ex-lines">${lines.map((l) => `<tr><td><code>${esc(l.trim())}</code></td><td>${esc(t(explainLine(l)))}</td></tr>`).join('')}</table>` : `<p class="hint">${esc(t('Ce bloc donne une valeur à un autre bloc : regarde le bloc où il est placé.'))}</p>`}
    ${defs ? `<details><summary>${esc(t('Les fonctions prêtes qu’il utilise'))} (${arduino.definitions.size})</summary><pre class="ex-defs">${esc(defs.slice(0, 6000))}${defs.length > 6000 ? '\n…' : ''}</pre></details>` : ''}</div>`;
  document.body.appendChild(box);
  box.onclick = (e) => (e.target === box || (e.target as HTMLElement).closest('[data-a=close]')) && box.remove();
}
/* ---- Melody editor: right-click on « jouer la mélodie », or Blocs › Éditeur de mélodie ---- */
function editMelody(b: Blockly.Block | null) {
  const tempoBlock = b?.getInputTargetBlock('TEMPO');
  const tempo = Number(tempoBlock?.getFieldValue('NUM') ?? 120);
  openMelodyEditor(b ? String(b.getFieldValue('NOTES') ?? '') : 'do ré mi do', tempo, (text) => {
    if (b && !b.isDeadOrDying()) b.setFieldValue(text || 'do', 'NOTES');
    else {
      const bz = ed.circuit.parts.find((p) => p.type === 'buzzer');
      if (!bz) return setStatus(t('Ajoute un buzzer au montage pour jouer la mélodie'), 'err');
      const prog = ws.getBlocksByType('arduino_programme', false)[0];
      const nb = Blockly.serialization.blocks.append({ type: 'music_play', fields: { NOTES: text || 'do', PART: bz.id }, inputs: { TEMPO: { block: { type: 'math_number', fields: { NUM: 120 } } } } }, ws, { recordUndo: true });
      const loop = prog?.getInput('LOOP')?.connection;
      if (loop) {
        let last = loop.targetBlock();
        while (last?.getNextBlock()) last = last.getNextBlock();
        (last ? last.nextConnection! : loop).connect(nb.previousConnection!);
      }
    }
    setStatus(t('Mélodie mise dans le bloc'), 'ok');
  });
}
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_melody',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => '🎹 ' + t('Éditer la mélodie'),
  preconditionFn: (scope) => (scope.block?.type === 'music_play' && !scope.block.isInFlyout ? 'enabled' : 'hidden'),
  callback: (scope) => editMelody(scope.block ?? null),
  weight: -11,
});
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_fx',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => '✨ ' + t('Choisir l’effet en images'),
  preconditionFn: (scope) => (scope.block?.type.startsWith('comp_fx_') && !scope.block.isInFlyout ? 'enabled' : 'hidden'),
  callback: (scope) => scope.block && effects(ed.circuit.parts.find((x) => x.id === scope.block!.getFieldValue('PART')), scope.block),
  weight: -11,
});
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_keep',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => '⭐ ' + t('Garder dans ma bibliothèque'),
  preconditionFn: (scope) => (scope.block && !scope.block.isInFlyout && scope.block.type !== 'arduino_programme' ? 'enabled' : 'hidden'),
  callback: (scope) => {
    const b = scope.block;
    if (!b) return;
    askName(t('Nom dans ma bibliothèque'), b.toString().slice(0, 30), (name) => {
      keepBlock(b, name);
      ws.refreshToolboxSelection();
      setStatus(t('Gardé dans « Ma bibliothèque » : tu le retrouves dans tous tes projets'), 'ok');
    });
  },
  weight: -9,
});
function groupMade(g: Blockly.BlockSvg) {
  multi.clear?.();
  Blockly.common.setSelected(g);
  setStatus(`${t('Groupe créé')} : « ${g.getFieldValue('NAME')} ». ${t('Double-clic pour le replier.')}`, 'ok');
}
for (const [id, text, when, run] of [
  ['blocs_group', () => t('Ranger dans un groupe…'), (b: Blockly.BlockSvg) => isStep(b) && !!b.previousConnection, (b: Blockly.BlockSvg) => groupDialog(ws, b, null, groupMade)],
  ['blocs_ungroup', () => t('Défaire le groupe'), (b: Blockly.BlockSvg) => b.type === GROUP, (b: Blockly.BlockSvg) => unwrapGroup(b)],
  ['blocs_mine', () => t('Garder dans mes blocs'), (b: Blockly.BlockSvg) => isDef(b) || (isCall(b) && !!defOf(ws, (b as any).getProcedureCall())), (b: Blockly.BlockSvg) => keepMine(isDef(b) ? b : defOf(ws, (b as any).getProcedureCall())!)],
] as [string, () => string, (b: Blockly.BlockSvg) => boolean, (b: Blockly.BlockSvg) => void][]) Blockly.ContextMenuRegistry.registry.register({
  id, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: text, weight: -13,
  preconditionFn: (scope) => (scope.block && !scope.block.isInFlyout && when(scope.block) ? 'enabled' : 'hidden'),
  callback: (scope) => scope.block && run(scope.block),
});
$('#blockly').addEventListener('dblclick', (e) => {
  const el = (e.target as Element).closest?.('.blocklyDraggable'), b = el && ws.getBlockById(el.getAttribute('data-id') ?? '');
  if (b?.type === GROUP && !(e.target as Element).closest('.blocklyEditableText, .blocklyEditableField')) b.setCollapsed(!b.isCollapsed());
});
function keepMine(def: Blockly.Block) {
  const how = keepFn(packFn(ws, def, ed.circuit.parts as any));
  ws.refreshToolboxSelection();
  setStatus(`« ${def.getFieldValue('NAME')} » ${t(how === 'same' ? 'est mis à jour dans « Ma bibliothèque ».' : 'est dans « Ma bibliothèque », pour tous tes projets.')}`, 'ok');
}
/** One of my blocks arrives in a project that does not know it: what it does comes too, before Blockly writes an empty function. */
ws.addChangeListener((e: any) => {
  if (e.type !== Blockly.Events.BLOCK_CREATE || !e.recordUndo || !/procedures_call/.test(JSON.stringify(e.json ?? ''))) return;
  for (const id of e.ids ?? []) {
    const b = ws.getBlockById(id), name = b && isCall(b) ? String((b as any).getProcedureCall()) : '';
    const pack = name && !defOf(ws, name) ? keptFn(name) : undefined;
    if (!pack) continue;
    const old = Blockly.Events.getGroup(), had = ed.circuit.parts.length;
    Blockly.Events.setGroup(e.group || true);
    try {
      installFn(ws, pack, (p, taken) => (ed.circuit.parts.find((x) => x.type === p.type && !taken.has(x.id)) ?? ed.addFunction(p.type as PartType, undefined, undefined, ed.autoWire, Object.fromEntries(Object.entries(p.set).filter(([k]) => !/^(want|rot|i2cAddr)$/.test(k))))).id);
    } finally {
      Blockly.Events.setGroup(old);
    }
    const more = ed.circuit.parts.length - had;
    setStatus(`« ${name} » ${t('est prêt : ses blocs sont à droite du programme.')}${more ? ` ${t('Composants ajoutés au montage')} : ${more}.` : ''}`, 'ok');
  }
});
const chooseLibrary = () => pickLibrary({
  ask: (lib) => vscode.postMessage(lib ? { type: 'libApi', name: lib } : { type: 'libApiList', fqbn: board.fqbn }),
  done: (p, isNew) => {
    // the object is needed once: it is put in the program at once
    if (isNew && !p.ready && !ws.getBlocksByType('lib_new', false).some((b) => (b as any).api?.cls === p.cls)) {
      const b = Blockly.serialization.blocks.append(newBlock(p) as any, ws) as Blockly.BlockSvg, r = ws.getMetricsManager().getContentMetrics(true);
      b.moveBy(r.left + 20 - b.getRelativeToSurfaceXY().x, r.top + r.height + 30 - b.getRelativeToSurfaceXY().y);
      setStatus(`${p.cls} : ${t('le bloc « créer » est posé. Ses fonctions sont dans « Bibliothèques ».')}`, 'ok');
    } else setStatus(t('Les blocs sont dans « Bibliothèques »'), 'ok');
    scheduleSave();
    ws.refreshToolboxSelection();
    const cat = (ws.getToolbox() as any)?.getToolboxItems().find((i: any) => i.toolboxItemDef_?.custom === 'LIBS');
    if (cat) (ws.getToolbox() as any).setSelectedItem(cat);
  },
  removed: () => (scheduleSave(), ws.refreshToolboxSelection()),
  manage: () => $('#libs-open').click(),
});
ws.registerButtonCallback('LIBPICK', chooseLibrary);
ws.registerToolboxCategoryCallback('LIBS', (w) => libBlocksFlyout(w));
ws.registerButtonCallback('BIBLIO', () =>
  manageLibrary(() => ws.refreshToolboxSelection(), (name, content) => vscode.postMessage({ type: 'saveFile', name, content })),
);
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_explain',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => '❓ ' + t('Que fait ce bloc ?'),
  preconditionFn: () => 'enabled',
  callback: (scope) => scope.block && explainBlock(scope.block),
  weight: -10,
});

/* Several blocks at once, « Chercher et remplacer », « Lire mon programme » */
const openReplace = (ids: string[] = []) => replaceDialog(ws, {
  partName: (id) => { const p = ed.circuit.parts.find((x) => x.id === id); return p ? partLabel(ed.circuit, p) : id; },
  done: (text) => setStatus(text, 'ok'),
}, ids);
const multi = setupMultiSelect(ws, $('#blockly'), { say: (text) => setStatus(text, 'ok'), replace: openReplace, pack: (bs) => {
  const run = runOf(bs);
  if (!run && bs.length > 1) return setStatus(t('Pour un groupe, choisis des blocs qui se suivent.'), 'err');
  groupDialog(ws, bs[0], run ?? [bs[0]], groupMade);
} });
function openReader() {
  goStep('programmer');
  panels.show('read');
  drawReader();
}
let readSoon = 0;
/** The program in sentences, kept up to date while its panel is in sight. */
function drawReader() {
  const box = document.getElementById('reader');
  if (!box?.offsetParent) return;
  const on = box.querySelector<HTMLElement>('.on')?.dataset.id, top = box.closest('.pnl')?.scrollTop ?? 0;
  box.replaceChildren(readPanel(ws, (id) => {
    ws.centerOnBlock(id);
    (ws.getBlockById(id) as Blockly.BlockSvg | null)?.select();
  }, (text) => setStatus(text, 'ok')));
  if (on) box.querySelector(`[data-id="${CSS.escape(on)}"]`)?.classList.add('on');
  box.closest('.pnl')!.scrollTop = top;
}

let saveTimer: number | undefined;
function scheduleSave() {
  if (loading) return;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    keepNow();
  }, 400);
}

/* ---------------- Several projects open, one tab each ----------------
 * The first tab is the project of the sketch (blocs.json, kept by itself). The others are kept by the extension until they are
 * closed; a dot says that there is something to save: in the sketch for the first one, in « Mes projets » for the others. */
interface Doc { id: string; name: string; sketch: boolean; gallery?: string; project?: Project; saved: string; dirty: boolean; view?: number[]; undo?: any }
let docs: Doc[] = [{ id: 'd0', name: '', sketch: true, saved: '', dirty: false }];
let doc = docs[0];
const docName = (d: Doc) => d.name || t(d.sketch ? 'Mon sketch' : 'Sans nom');
/** What is saved now: the tab of the sketch in its file, the others beside it. */
function keepNow() {
  clearTimeout(saveTimer);
  noteArt();
  const project = currentProject(), json = JSON.stringify(project);
  if (!doc.saved) doc.saved = json;
  doc.project = project;
  doc.dirty = json !== doc.saved;
  if (!doc.sketch) keepDocs();
  else if (!untouched || doc.dirty) (untouched = false), vscode.postMessage({ type: 'save', project });
  drawDocs();
}
const keepDocs = () => vscode.postMessage({ type: 'docs', items: docs.filter((d) => !d.sketch).map(({ id, name, gallery, project, dirty }) => ({ id, name, gallery, project, dirty })) });
/** The project just loaded is as it was saved. */
function markSaved() {
  doc.project = currentProject();
  doc.saved = JSON.stringify(doc.project);
  doc.dirty = false;
  drawDocs();
}
/** Leaves the tab: everything needed to come back to it as it was. */
function parkDoc() {
  if (runner) stopSim();
  closeLiveScreen();
  keepNow();
  const u = ws as any;
  doc.view = [ws.scale, ws.scrollX, ws.scrollY];
  doc.undo = { acts: [...acts], undone: [...undone], u: u.undoStack_, r: u.redoStack_, past: history.past, future: history.future, now: history.now, art: artNow };
}
function switchDoc(id: string) {
  const to = docs.find((d) => d.id === id);
  if (!to || to === doc) return;
  const was = doc.id;
  parkDoc();
  doc = to;
  const wasDirty = to.dirty;
  choiceComing = true; // no welcome page on the way
  loadProject(to.project);
  if (mate?.id === to.id) (mate.id = was), refreshMate(); // the two boards change places
  setTimeout(() => (choiceComing = false), 0);
  to.saved = wasDirty ? to.saved || '-' : JSON.stringify(currentProject());
  const u = ws as any, k = to.undo;
  if (k) {
    Object.assign(u, { undoStack_: k.u, redoStack_: k.r });
    acts.push(...k.acts);
    undone.push(...k.undone);
    Object.assign(history, { past: k.past, future: k.future, now: k.now });
    artNow = k.art;
    undoButtons();
  }
  if (to.view) requestAnimationFrame(() => (ws.setScale(to.view![0]), ws.scroll(to.view![1], to.view![2])));
  went.simulated = went.sent = false;
  drawDocs();
  ed.fit();
  setStatus(`${t('Projet')} : ${docName(to)}`, 'ok');
}
/** Opens a project in its own tab; an empty tab is used again. */
function openDoc(project: Project | undefined | null, name: string, gallery?: string) {
  const same = gallery && docs.find((d) => d.gallery === gallery);
  if (same) return switchDoc(same.id);
  if (!projectIsEmpty() || doc.dirty) {
    parkDoc();
    doc = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: '', sketch: false, saved: '', dirty: false };
    docs.push(doc);
  }
  if (!doc.sketch) (doc.name = name.slice(0, 40)), (doc.gallery = gallery);
  loadProject(project);
  went.simulated = went.sent = false;
  markSaved();
  if (doc.sketch) scheduleSave();
  else keepDocs();
}
/** « Enregistrer »: the sketch, or « Mes projets ». */
async function saveDoc() {
  if (doc.sketch) return $('#write').click();
  const save = async (name: string) => {
    doc.name = name.trim().slice(0, 40) || docName(doc);
    doc.gallery ??= Date.now().toString(36);
    vscode.postMessage({ type: 'gallery', op: 'save', quiet: true, id: doc.gallery, name: doc.name, project: currentProject(), thumb: await thumbnail() });
    markSaved();
    keepDocs();
    setStatus(`${t('Enregistré dans Mes projets')} : ${doc.name}`, 'ok');
  };
  if (doc.gallery) return save(doc.name);
  askName(t('Enregistrer dans Mes projets'), doc.name, (v) => void save(v));
}
async function closeDoc(id: string) {
  const d = docs.find((x) => x.id === id);
  if (!d || d.sketch) return;
  if (d === doc) keepNow();
  if (d.dirty) {
    switchDoc(id);
    const a = await ask(`${t('Fermer')} « ${docName(d)} » ? ${t('Ses derniers changements ne sont pas dans Mes projets.')}`, ['Enregistrer', 'Fermer sans enregistrer', 'Annuler']);
    if (a === 0) {
      d.gallery ??= Date.now().toString(36);
      vscode.postMessage({ type: 'gallery', op: 'save', quiet: true, id: d.gallery, name: docName(d), project: currentProject(), thumb: await thumbnail() });
    } else if (a !== 1) return;
    d.dirty = false;
  }
  const k = docs.indexOf(d);
  if (d === doc) switchDoc((docs[k + 1] ?? docs[k - 1]).id);
  docs = docs.filter((x) => x !== d);
  keepDocs();
  drawDocs();
}
/** Before writing in the sketch from another tab: this project becomes the one of the sketch, the old one keeps a tab. */
async function ownSketch(): Promise<boolean> {
  if (doc.sketch) return true;
  const old = docs.find((d) => d.sketch)!;
  if (!await confirmBox(`${t('Mettre ce projet dans le sketch')} « ${docName(old)} » ? ${t('Le projet qui y est maintenant garde son onglet.')}`)) return false;
  keepNow();
  const name = old.name;
  Object.assign(old, { sketch: false, name: `${docName(old)} ${t('(avant)')}`, dirty: !!(old.project?.circuit as any)?.parts?.length || (old.project?.workspace?.blocks?.blocks?.length ?? 0) > 1, saved: '-' });
  Object.assign(doc, { sketch: true, name, gallery: undefined });
  docs = [doc, ...docs.filter((d) => d !== doc && (d !== old || old.dirty))];
  keepNow();
  keepDocs();
  drawDocs();
  return true;
}
function drawDocs() {
  const bar = document.getElementById('docs');
  if (!bar || bar.querySelector('input')) return;
  const html = docs.map((d) => `<div class="doc${d === doc ? ' on' : ''}" role="tab" aria-selected="${d === doc}" tabindex="0" data-id="${d.id}" title="${esc(d.sketch ? t('Le projet de ce sketch. Un point : des blocs ne sont pas encore écrits dans le sketch (Ctrl+S).') : t('Un point : des changements ne sont pas encore dans Mes projets (Ctrl+S). Double-clic pour renommer.'))}">${icon(d.sketch ? 'code' : 'folder', 13)}<span>${esc(docName(d))}</span>${d.dirty ? '<i aria-label="' + esc(t('pas enregistré')) + '">●</i>' : ''}${d.sketch ? '' : `<button data-x title="${esc(t('Fermer'))}" aria-label="${esc(t('Fermer'))}">${icon('close', 11)}</button>`}</div>`).join('') + `<button class="doc-new" title="${esc(t('Nouveau projet'))}" aria-label="${esc(t('Nouveau projet'))}">${icon('plus', 14)}</button>`;
  if (bar.innerHTML !== html) bar.innerHTML = html;
  bar.querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function initDocs() {
  const bar = document.createElement('div');
  bar.id = 'docs';
  bar.setAttribute('role', 'tablist');
  app.insertBefore(bar, $('#main'));
  const idOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('.doc')?.dataset.id;
  bar.onclick = (e) => {
    const el = e.target as HTMLElement, id = idOf(e);
    if (el.closest('.doc-new')) return void newProject();
    if (id && el.closest('[data-x]')) void closeDoc(id);
    else if (id && !el.matches('input')) switchDoc(id);
  };
  bar.onauxclick = (e) => e.button === 1 && idOf(e) && void closeDoc(idOf(e)!);
  bar.onkeydown = (e) => e.key === 'Enter' && !(e.target as HTMLElement).matches('input, button') && idOf(e) && switchDoc(idOf(e)!);
  bar.ondblclick = (e) => {
    const d = docs.find((x) => x.id === idOf(e));
    if (!d || d.sketch || (e.target as HTMLElement).closest('button')) return;
    askName(t('Nom du projet'), docName(d), (v) => {
      d.name = v.trim().slice(0, 40) || d.name;
      if (d.gallery) vscode.postMessage({ type: 'gallery', op: 'rename', quiet: true, id: d.gallery, name: d.name });
      keepDocs();
      drawDocs();
    });
  };
  drawDocs();
}

// Blockly's own questions (« Créer une variable… », « Renommer »…) go through our windows
Blockly.dialog.setPrompt((message, value, done) => askName(message, value, done, () => done(null)));
Blockly.dialog.setConfirm((message, done) => void confirmBox(message).then(done));
Blockly.dialog.setAlert((message, done) => (tell(message), done?.()));
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_extract',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => t('Transformer en un seul bloc…'),
  preconditionFn: (scope) => (isStep(scope.block) && !!scope.block!.previousConnection ? 'enabled' : 'hidden'),
  callback: (scope) => scope.block && extractDialog(ws, scope.block, (def, runs, keep) => {
    if (keep) keepFn(packFn(ws, def, ed.circuit.parts as any));
    ws.refreshToolboxSelection();
    Blockly.common.setSelected(def);
    setStatus(`${t('Bloc créé')} : « ${def.getFieldValue('NAME')} »${runs > 1 ? ` (${runs} ${t('endroits remplacés')})` : ''}. ${t('Ctrl+Z pour annuler')}`, 'ok');
  }),
  weight: -13,
});

/* ---------------- Breakpoints: the simulation stops when it reaches the block ---------------- */
const breakpoints = new Set<string>();
/** A red dot on the left edge of each block of the list. */
function paintBreakpoints() {
  $('#blockly').querySelectorAll('.bp-dot').forEach((d) => !breakpoints.has((d as SVGElement).dataset.id!) && d.remove());
  for (const id of breakpoints) {
    const b = ws.getBlockById(id) as Blockly.BlockSvg | null;
    if (!b) {
      if (!loading) breakpoints.delete(id); // the block was deleted
      continue;
    }
    if (b.getSvgRoot().querySelector(`:scope > .bp-dot`)) continue;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'bp-dot');
    g.dataset.id = id;
    g.innerHTML = `<circle cx="-3" cy="14" r="9"/><title>${esc(t('Point d’arrêt : la simulation se met en pause ici. Clique pour l’enlever.'))}</title>`;
    g.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      toggleBreakpoint(id);
    });
    b.getSvgRoot().appendChild(g);
  }
}
function toggleBreakpoint(id: string) {
  const on = !breakpoints.delete(id);
  if (on) breakpoints.add(id);
  paintBreakpoints();
  scheduleSave();
  if (blockDebugging()) return void (breaksChanged(), setStatus(on ? t('La carte s’arrêtera sur ce bloc') : t('Point d’arrêt enlevé'), 'ok'));
  setStatus(on ? t('Point d’arrêt posé : lance la simulation, elle se mettra en pause sur ce bloc') : t('Point d’arrêt enlevé'), 'ok');
}
const isStep = (b?: Blockly.Block | null) => !!b && !b.isInFlyout && !b.outputConnection && (!!b.previousConnection || !!b.nextConnection);
/* ---- The real board stops on the blocks (Arduino IDE ++, ESP32-S3 and C3) ---- */
const canDebug = () => STUDIO && /^esp32:esp32:esp32(s3|c3)/.test(board.fqbn);
const callsFunction = (b: Blockly.Block | null): boolean => !!b && (/^procedures_call/.test(b.type) || b.inputList.some((i) => i.connection?.type === Blockly.ConnectionType.INPUT_VALUE && callsFunction(i.connection.targetBlock())));
let debugWaits = false; // the program must be in the project first
initBlockDebug({
  blockOf: (l) => blockAt(arduino.lineMap, l),
  breaks: () => [...breakpoints].flatMap((id) => (arduino.lineMap.has(id) ? [arduino.lineMap.get(id)![0] + 1] : [])),
  names: () => arduino.stepVars.filter((v) => v.type !== LIST_TYPE).map((v) => ({ name: v.name, label: v.label ?? v.name })),
  first: () => {
    const p = ws.getBlocksByType('arduino_programme', false)[0], b = p?.getInputTargetBlock('SETUP') ?? p?.getInputTargetBlock('LOOP') ?? p?.inputList.map((i) => i.connection?.targetBlock()).find(Boolean);
    return b && arduino.lineMap.has(b.id) ? arduino.lineMap.get(b.id)![0] + 1 : null;
  },
  fqbn: () => board.fqbn,
  mine: (func) => /^(setup|loop)$/.test(func) || ws.getAllBlocks(false).some((b) => /^procedures_def/.test(b.type) && arduino.getProcedureName(String(b.getFieldValue('NAME'))) === func),
  enters: (id) => callsFunction(ws.getBlockById(id)),
  light: (id) => { ws.highlightBlock(id); if (id) ws.centerOnBlock(id); },
  tell: (m) => window.parent.postMessage({ shell: 'debug', ...m }, '*'),
  say: setStatus,
});
function debugBlocks() {
  if (blockDebugging()) return stopBlockDebug();
  if (codeOverride !== null) return setStatus(t('Le débogueur suit les blocs : reviens aux blocs pour l’utiliser.'), 'busy');
  if (runner) stopSim();
  goStep('programmer');
  debugWaits = true;
  vscode.postMessage({ type: 'writeSketch', code: generate() });
}
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_why',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => '🤔 ' + t('Pourquoi ce bloc ne fait rien ?'),
  preconditionFn: (scope) => (isStep(scope.block) ? 'enabled' : 'hidden'),
  callback: (scope) => scope.block && askWhy(scope.block),
  weight: -10,
});
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_breakpoint',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: (scope) => '🔴 ' + (breakpoints.has(scope.block!.id) ? t('Enlever le point d’arrêt') : t('Arrêter ici (simulation et débogueur)')),
  preconditionFn: (scope) => (isStep(scope.block) ? 'enabled' : 'hidden'),
  callback: (scope) => scope.block && toggleBreakpoint(scope.block.id),
  weight: -12,
});

// Blockly announces every block separately (hundreds when a project opens): one update after the whole batch
let updatePending = false;
ws.addChangeListener((e) => {
  if (e.isUiEvent || updatePending) return;
  updatePending = true;
  queueMicrotask(() => {
    updatePending = false;
    syncTints(ws);
    if (breakpoints.size) paintBreakpoints();
    if (showRun) drawRun();
    refreshCode();
    runChecks();
    scheduleSave();
  });
});

/* Undo / redo of the circuit: a snapshot after each change */
const history = { past: [] as string[], future: [] as string[], now: '' };
function resetHistory() {
  history.past = [];
  history.future = [];
  history.now = JSON.stringify(ed.circuit);
}
function restore(json: string) {
  history.now = json;
  ed.load(JSON.parse(json));
  boardSel.value = board.id;
  afterCircuitChange();
}
/* One Ctrl+Z for everything: the changes of the blocks (kept by Blockly), of the circuit (above) and of the drawings, menus, pages…
 * written down in the order they were made. */
const acts: Act[] = [], undone: Act[] = [];
let artNow = '';
const ART = ['drawings', 'lcdAnims', 'web', 'menus', 'pages', 'sprites', 'photos', 'fonts', 'lcdGlyphs', 'swatches', 'layers'] as const;
const artJson = () => JSON.stringify(ART.map((k) => state[k]));
// asked at every event of a block: by name, the page is not searched
const ART_WINDOWS = ['drawings', 'sprite-dlg', 'menu-dlg', 'page-dlg', 'lcd-dlg', 'glyph-dlg', 'font-dlg', 'web-dlg', 'seg-dlg'], artOpen = () => ART_WINDOWS.some((id) => document.getElementById(id));
function note(a: Act) {
  acts.push(a);
  undone.length = 0;
  undoButtons();
}
/** The editors have their own undo while they are open; what they changed counts as one step once closed. */
function noteArt() {
  if (loading || artOpen()) return;
  const now = artJson();
  if (now === artNow) return;
  note({ k: 'dessins', at: performance.now(), was: artNow, now, say: sayArt(ART, artNow, now, t) });
  artNow = now;
}
function undoButtons() {
  for (const [id, l] of [['#b-undo', acts], ['#b-redo', undone], ['#c-undo', acts], ['#c-redo', undone]] as const) document.querySelector(id)?.toggleAttribute('disabled', !l.length);
  showPast();
}
/** What `f` changes in the circuit and in the blocks is one step: the blocks say it a little later. */
function asOne(f: () => void) {
  const n = acts.length;
  f();
  setTimeout(() => { const at = performance.now(); for (const a of acts.slice(n)) a.at = at; }, 60);
}
let pastSoon = 0;
function showPast() {
  pastSoon ||= requestAnimationFrame(() => {
    pastSoon = 0;
    const box = document.getElementById('past');
    if (box?.isConnected) drawPast(box, acts, undone, docName(doc), t);
  });
}
/** Goes to a line of the « Historique » panel. */
function goPast(n: number) {
  noteArt();
  for (let k = pastSteps(acts).length; k > n && acts.length; k = pastSteps(acts).length) undoAll();
  for (let k = pastSteps(acts).length; k < n && undone.length; k = pastSteps(acts).length) undoAll(true);
}
function resetUndo() {
  ws.clearUndo();
  acts.length = undone.length = 0;
  artNow = artJson();
  undoButtons();
}
ws.addChangeListener((e) => {
  if (loading || !e.recordUndo || e.isUiEvent) return;
  noteArt();
  const last = acts.filter((a) => a.k === 'blocs').pop(); // Blockly takes back a whole group at once
  if (!undone.length && last && e.group && last.group === e.group) return sayBlocks(last, e, ws, t), (last.at = performance.now()), void showPast();
  const a: Act = { k: 'blocs', at: performance.now(), group: e.group };
  sayBlocks(a, e, ws, t);
  note(a);
});
function undoAll(redo = false): void {
  if (!redo) noteArt();
  const [from, to] = redo ? [undone, acts] : [acts, undone];
  const said = new Set<string>();
  for (let a = from.pop(); a; a = from.pop()) {
    to.push(a);
    said.add(t(a.k === 'blocs' ? 'blocs' : a.k === 'montage' ? 'montage' : 'dessins et écrans'));
    if (a.k === 'blocs') ws.undo(redo);
    else {
      Blockly.Events.setRecordUndo(false);
      try {
        if (a.k === 'montage') {
          const [p, q] = redo ? [history.future, history.past] : [history.past, history.future];
          if (p.length) q.push(history.now), restore(p.pop()!);
        } else {
          artNow = (redo ? a.now : a.was)!;
          (JSON.parse(artNow) as any[]).forEach((v, i) => ((state as any)[ART[i]] = v));
          refreshCode();
          runChecks();
          scheduleSave();
          ws.refreshToolboxSelection();
        }
      } finally {
        Blockly.Events.setRecordUndo(true);
      }
    }
    const next = from[from.length - 1];
    if (!next || Math.abs(next.at - a.at) > 60) break; // one action can change the circuit and the blocks: both come back
  }
  undoButtons();
  setStatus(said.size ? `${redo ? t('Refait') : t('Annulé')} : ${[...said].join(' + ')}` : redo ? t('Rien à refaire') : t('Rien à annuler'), 'ok');
}
state.undo = undoAll;
for (const id of ['#b-undo', '#c-undo']) $(id).onclick = () => undoAll();
for (const id of ['#b-redo', '#c-redo']) $(id).onclick = () => undoAll(true);
const modeBtns = { normal: $('#m-normal'), select: $('#m-select'), pencil: $('#m-pencil') };
for (const m of ['normal', 'select', 'pencil'] as const) modeBtns[m].onclick = () => ed.setMode(m);
ed.onMode = (m) => {
  for (const k of ['normal', 'select', 'pencil'] as const) {
    modeBtns[k].classList.toggle('on', k === m);
    modeBtns[k].setAttribute('aria-pressed', String(k === m));
  }
};
const fondSel = $<HTMLSelectElement>('#c-fond');
function applyFond(v: string) {
  const wrap = document.querySelector<HTMLElement>('#stage-wrap')!;
  wrap.classList.remove('fond-clair', 'fond-gris', 'fond-sombre');
  if (v !== 'auto') wrap.classList.add('fond-' + v);
}
let savedFond = 'auto';
try { savedFond = localStorage.getItem('blocs-fond') ?? 'auto'; } catch { /* no storage: automatic */ }
fondSel.value = savedFond;
applyFond(savedFond);
fondSel.onchange = () => {
  applyFond(fondSel.value);
  try { localStorage.setItem('blocs-fond', fondSel.value); } catch { /* no storage */ }
};
$('#c-tidy').onclick = () => ed.tidy();
/* « Ma carte » : the boards plugged in, and what to check when none is found */
const FQBN_BOARD: [RegExp, BoardId][] = [[/^arduino:avr:uno/, 'uno'], [/^arduino:avr:nano/, 'nano'], [/^arduino:avr:mega/, 'mega'], [/^esp32:esp32:\w*(s3|S3)/, 'esp32s3'], [/^esp32:esp32:\w*(c3|C3)/, 'esp32c3'], [/^esp32:/, 'esp32'], [/^esp8266:/, 'esp8266']];
function boardBox(body: string) {
  document.getElementById('board-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'board-dlg';
  box.innerHTML = `<div class="dr-panel ideas-panel"><div class="dr-head"><b>🔌 ${esc(t('Ma carte'))}</b><button data-a="again">${esc(t('Chercher à nouveau'))}</button><button data-a="close">${esc(t('Fermer'))}</button></div>${body}</div>`;
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (el?.dataset.a === 'close') box.remove();
    if (el?.dataset.a === 'again') $('#board-check').click();
    if (el?.dataset.a === 'use') {
      const sel = $<HTMLSelectElement>('#board');
      sel.value = el.dataset.board!;
      sel.dispatchEvent(new Event('change'));
      box.remove();
    }
  };
  document.body.appendChild(box);
}
$('#libs-open').onclick = () => vscode.postMessage({ type: 'openLibs' });
$('#update-check').onclick = () => vscode.postMessage({ type: 'checkUpdate' });
$('#board-check').onclick = () => {
  boardBox(`<p>${esc(t('Recherche des cartes branchées…'))}</p>`);
  vscode.postMessage({ type: 'detectBoard' });
};
function showBoards(msg: { noCli?: boolean; ports?: { address: string; name: string; fqbn?: string }[] }) {
  if (msg.noCli) {
    boardBox(`<p>${esc(t('Je ne trouve pas arduino-cli. Choisis la carte et le port dans la barre de l’Arduino IDE (en haut), puis téléverse. Pour la détection ici, renseigne le réglage blocsArduino.cliPath.'))}</p>`);
    return;
  }
  const ports = msg.ports ?? [];
  if (!ports.length) {
    const tips = [
      'Le câble USB transporte-t-il les données ? Beaucoup de câbles ne servent qu’à charger : essaie-en un autre.',
      'La LED « ON » de la carte est-elle allumée ? Sinon, la carte n’est pas alimentée.',
      'Carte « clone » (puce CH340) : installe le pilote CH340, puis rebranche la carte.',
      'Essaie une autre prise USB de l’ordinateur, sans hub.',
      'Débranche et rebranche la carte, puis clique sur « Chercher à nouveau ».',
    ];
    boardBox(`<p><b>${esc(t('Aucune carte trouvée.'))}</b> ${esc(t('À vérifier :'))}</p><ol>${tips.map((x) => `<li>${esc(t(x))}</li>`).join('')}</ol>`);
    return;
  }
  const rows = ports.map((p) => {
    const id = FQBN_BOARD.find(([re]) => p.fqbn && re.test(p.fqbn))?.[1];
    const same = id && (id === board.id || BOARDS[id].fqbn.split(':', 3).join() === board.fqbn.split(':', 3).join()); // Mega and Mega Pro, both ESP32-S3
    const what = !p.fqbn
      ? esc(t('carte non reconnue : souvent un clone (puce CH340). Choisis le modèle toi-même ; s’il ne téléverse pas, essaie un autre modèle.'))
      : same
        ? `✓ ${esc(t('c’est la carte choisie dans le projet'))}`
        : id
          ? `${esc(t('le projet est réglé sur'))} ${esc(board.label)} <button data-a="use" data-board="${id}">${esc(t('Utiliser'))} ${esc(BOARDS[id].label)}</button>`
          : esc(t('carte reconnue mais pas gérée par Arduino IDE ++'));
    return `<li><b>${esc(p.address)}</b> — ${esc(p.name || t('port série'))} : ${what}</li>`;
  });
  boardBox(`<ul>${rows.join('')}</ul>${STUDIO ? '' : `<p class="hint">${esc(t('Pour téléverser, choisis aussi ce port dans la barre de l’Arduino IDE.'))}</p>`}`);
}
$('#c-clear').onclick = () => {
  if (ed.circuit.parts.length || ed.circuit.wires.length) ed.clearAll();
};
const codeEdit = $<HTMLTextAreaElement>('#code-edit');
const modeCodeBtn = $('#mode-code');
let codeAtStart = '';
function setCodeMode(on: boolean) {
  if (on) {
    codeOverride = generateBlocks();
    codeAtStart = codeOverride;
    codeEdit.value = codeOverride;
    setStatus('Mode code : tes modifications sont reprises dans les blocs au retour.', 'busy');
  } else {
    const edited = codeOverride !== null && codeEdit.value !== codeAtStart;
    codeOverride = null;
    Blockly.svgResize(ws);
    if (edited) takeCodeIntoBlocks(codeEdit.value);
  }
  codeEdit.hidden = !on;
  $('#blockly').style.display = on ? 'none' : '';
  modeCodeBtn.textContent = on ? '🧩 Revenir aux blocs' : '⌨ Mode code';
  modeCodeBtn.classList.toggle('on', on);
  refreshCode();
}
/** A program in C++ becomes the blocks of the project; its servos and its LCD join the circuit. What has no block stays in C++. */
function importCode(src: string): Imported & { added: string[] } {
  const opts = new Map<string, Set<string>>(), TYPE = { digital: 'arduino_led', pwm: 'arduino_analog_write', analog: 'arduino_analog_read' };
  const bench = new Blockly.Workspace();
  const has = (kind: keyof typeof TYPE, pin: string) => {
    if (!opts.has(kind)) opts.set(kind, new Set((bench.newBlock(TYPE[kind]).getField('PIN') as Blockly.FieldDropdown).getOptions(false).map((o) => String(o[1]))));
    return opts.get(kind)!.has(pin);
  };
  let made: Imported;
  try {
    made = codeToBlocks(src, { pin: has, reserved: reservedName, parts: true });
  } finally {
    bench.dispose();
  }
  const taken = new Set<string>(), added: string[] = [];
  const ids = made.parts.map((p) => {
    const pin = p.pin === undefined ? undefined : /^A\d+$/.test(p.pin) ? 14 + Number(p.pin.slice(1)) : Number(p.pin);
    const have = ed.circuit.parts.find((x) => x.type === p.type && !taken.has(x.id) && (p.type === 'lcd' || state.sim?.servos.some((v) => v.id === x.id && v.pin === pin)));
    const part = have ?? ed.addFunction(p.type, Number.isFinite(pin) ? pin : undefined, undefined, ed.autoWire, p.rows === 4 ? { rows: 4 } : {});
    if (!have) added.push(partLabel(ed.circuit, part));
    taken.add(part.id);
    return part.id;
  });
  state.circuit = ed.circuit;
  loading = true;
  try {
    const text = JSON.stringify(made.workspace, (k, v) => (k === 'PART' && typeof v === 'string' && /^@\d+$/.test(v) ? ids[Number(v.slice(1))] ?? v : v));
    Blockly.Events.setGroup(true);
    ws.clear();
    Blockly.serialization.workspaces.load(JSON.parse(text), ws, { recordUndo: true });
    spreadBlocks(ws);
  } finally {
    Blockly.Events.setGroup(false);
    loading = false;
  }
  refreshCode();
  runChecks();
  scheduleSave();
  return { ...made, added };
}
/** What was done, and the list of what stayed in C++: a click goes to the block. */
function importReport(r: Imported & { added: string[] }) {
  document.getElementById('imp-dlg')?.remove();
  const parts = r.added.length ? ` ${t('Ajouté au montage :')} ${r.added.join(', ')}.` : '';
  if (!r.left.length) return setStatus(t('Tout le programme est en blocs.') + parts, 'ok');
  const n = r.left.length;
  setStatus(`${t('Programme en blocs')} · ${n} ${t(n > 1 ? 'morceaux gardés en C++' : 'morceau gardé en C++')}.${parts}`, 'busy');
  const box = document.createElement('div');
  box.id = 'imp-dlg';
  box.innerHTML = `<div class="dr-panel" role="dialog" aria-label="${esc(t('Ce qui est resté en C++'))}" style="width:min(520px,94vw)"><div class="dr-head"><b>${esc(t('Ce qui est resté en C++'))}</b><button data-a="close" title="${esc(t('Fermer'))}">✕</button></div>
    <p class="hint">${esc(t('Le programme fait la même chose qu’avant. Ces morceaux n’ont pas de bloc : ils sont gardés tels quels, dans des blocs gris. Clique pour en voir un.'))}${esc(parts)}</p>
    <div class="imp-l">${r.left.map((l) => `<button data-id="${esc(l.id)}"><code>${esc(l.code.split('\n')[0].slice(0, 90))}${l.code.includes('\n') ? ' …' : ''}</code><span>${esc(t('ligne'))} ${l.line} · ${esc(t(l.why))}</span></button>`).join('')}</div></div>`;
  document.body.append(box);
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (b?.dataset.a === 'close' || e.target === box) return box.remove();
    const blk = b?.dataset.id ? (ws.getBlockById(b.dataset.id) as Blockly.BlockSvg | null) : null;
    if (blk) Blockly.common.setSelected(blk), ws.centerOnBlock(blk.id);
  };
}
/* ---------------- A project written by hand: its assembly is made from its program ---------------- */
/** The C++ of the project when its program is not made of blocks. */
let handSource: string | null = null;
let untouched = false; // its assembly was just made: no file is added to the project before a change
const noBlocks = () => { const p = ws.getBlocksByType('arduino_programme', false)[0]; return !p?.getInputTargetBlock('SETUP') && !p?.getInputTargetBlock('LOOP') && ws.getTopBlocks(false).length <= 1; };
const handProgram = () => (handSource !== null && doc.sketch && noBlocks() ? handSource : null);
let made: { n: number; text: string } | null = null, building = false;
/** The pin of this board for the one of the program: on the ESP8266, 5 is the pin marked D1. */
function place(v: string): string | null {
  const FIXED: Record<string, string> = { GND: 'GND.1', SDA: board.sdaPin, SCL: board.sclPin, MOSI: pinName(board.mosi), MISO: pinName(board.miso), SCK: pinName(board.sck), SS: onEsp() ? 'D5' : board.id.startsWith('mega') ? '53' : '10' };
  if (/^(5V|3\.3V)$/.test(v)) return v;
  if (FIXED[v]) return FIXED[v];
  const k = /^\d+$/.test(v) && chip() === '8266' ? 'D' + GPIO_8266.indexOf(Number(v)) : onEsp() && /^\d+$/.test(v) ? 'D' + v : onEsp() && chip() !== '8266' && /^A\d$/.test(v) ? 'D' + (board.id === 'esp32' ? [36, , , 39, 32, 33, 34, 35][Number(v[1])] : board.esp!.analog[Number(v[1])]) : !onEsp() && /^1[4-9]$/.test(v) && !board.id.startsWith('mega') ? 'A' + (Number(v) - 14) : v;
  const n = pinNumber(k);
  return n !== null && boardPins().includes(n) ? pinName(n) : null;
}
function readBus(b?: [string, string]) {
  const [sda, scl] = (b ?? []).map((v) => pinNumber(place(v) ?? ''));
  setBus(typeof sda === 'number' && typeof scl === 'number' ? { sda, scl } : undefined);
}
/** Adds the parts that the program drives, wired on the pins that it uses; those already there stay as they are. */
function assembleFromCode(code: string, fqbn?: string) {
  const mine = FQBN_BOARD.find(([re]) => re.test(String(fqbn)))?.[1], esp = (id?: BoardId) => !!id && !!BOARDS[id].esp;
  let r = readParts(code, mine ? { esp: esp(mine) } : {});
  // the board chosen by the person, unless the program cannot be for it
  const told = r.board ?? (!esp(mine) && r.parts.some((p) => Object.values(p.pins).some((v) => /^[2-5]\d$/.test(v))) ? 'mega' : undefined);
  const want = !told ? mine : told === 'mega' ? (esp(mine) ? mine : 'mega') : esp(mine) && (told === 'esp8266') === (mine === 'esp8266') ? mine : told;
  if (esp(want) !== esp(mine)) r = readParts(code, { esp: esp(want) });
  const bare = !ed.circuit.parts.length;
  if (want && bare && !sameBoard(want)) (boardSel.value = want), boardSel.dispatchEvent(new Event('change'));
  readBus(r.bus);
  const added: string[] = [], check = new Set<string>(), was = loading;
  loading = true;
  try {
    const kept = [...ed.circuit.parts], used = new Set<string>();
    for (const f of r.parts) {
      const pins: Record<string, string> = {};
      let lost = false;
      for (const [k, v] of Object.entries(f.pins)) { const p = place(v); if (p) pins[k] = p; else lost = true; }
      const signals = Object.entries(pins).filter(([, v]) => pinNumber(v) !== null);
      const there = kept.find((p) => !used.has(p.id) && p.type === f.type && p.custom?.label === f.extra?.custom?.label && (f.extra?.i2cAddr === undefined || (p.i2cAddr ?? f.extra.i2cAddr) === f.extra.i2cAddr) && signals.every(([k, v]) => netSignals(ed.circuit, `${p.id}:${k}`).sigs.includes(pinNumber(v)!)));
      if (there) { used.add(there.id); continue; }
      const part = ed.addPart(f.type, { ...f.extra });
      ed.wireAs(part, pins, f.pull);
      const label = partLabel(ed.circuit, part);
      added.push(label);
      if (lost || r.vague.includes(f.extra?.custom?.label ?? f.type)) check.add(label);
    }
  } finally {
    loading = was;
  }
  building = true;
  try { ed.changed(); } finally { building = false; }
  ed.fit();
  const n = added.length;
  const text = [
    n ? `${t('Montage fait d’après ton programme :')} ${added.join(', ')}.` : bare ? t(r.builtin ? 'Ton programme n’utilise que la LED de la carte : rien à brancher.' : 'Je n’ai trouvé aucun composant dans ce programme.') : t('Ton montage a déjà tous les composants du programme.'),
    check.size ? `${t('Broche à choisir toi-même :')} ${[...check].join(', ')}.` : '',
    r.unknown.length ? `${t('Pas reconnu :')} ${r.unknown.join(', ')}.` : '',
  ].filter(Boolean).join(' ');
  setStatus(text, check.size || r.unknown.length ? 'busy' : 'ok');
  made = { n, text };
  tellBoard(!!told);
}
/** The program as it is now in its file, then what to do with it. */
const askHand = (then: 'build' | 'play') => vscode.postMessage({ type: 'handCode', then });

/** The code written in « mode code » becomes blocks again. */
function takeCodeIntoBlocks(src: string) {
  try {
    importReport(importCode(src));
  } catch (e) {
    loading = false;
    setStatus('Code non repris dans les blocs : ' + (e as Error).message, 'err');
  }
}
modeCodeBtn.onclick = () => setCodeMode(codeOverride === null);
codeEdit.addEventListener('input', () => {
  codeOverride = codeEdit.value;
  refreshCode();
});
$<HTMLSelectElement>('#wire-style').onchange = (e) => (ed.wireStyle = (e.target as HTMLSelectElement).value as any);

function afterCircuitChange() {
  tellPins();
  if (runner) stopSim();
  setTimeout(() => runBlockLint(), 0);
  blockIndex = null;
  updateWiringBadge();
  if (document.getElementById('tab-cablage')?.classList.contains('active')) renderWiringPage();
  refreshCode();
  runChecks();
  scheduleSave();
  toolboxForBoard();
  ws.refreshToolboxSelection();
}
/** The simple interface shows the Wi-Fi blocks only with an ESP32. */
let toolboxBoard = '';
function toolboxForBoard() {
  if (state.simple && toolboxBoard !== board.id) ws.updateToolbox(currentToolbox());
  toolboxBoard = board.id;
}
ed.onAdded = () => refreshProject(); // the ideas for this part wait in its properties: no window in the way
/** « Écran LCD RS », « Arduino broche 7 »… for a pin reference "part:pin". */
function refName(c: Circuit, ref: string): string {
  const [id, pin] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
  const part = c.parts.find((x) => x.id === id);
  const pinTxt = pin.replace(/\.\d+$/, '').replace(/\.l$/, '');
  if (!part) return `Arduino ${/^(A?\d+)$/.test(pinTxt) ? t('broche') + ' ' : ''}${pinTxt}`;
  return `${partLabel(c, part)} ${pinTxt}`;
}

/* ---------------- Page « Câblage » : what to change on the real board ----------------
 * wiredRef = the wiring of the real board, as the user last said « done ». The page lists the
 * differences with the circuit (wires to unplug, wires to plug), then the whole wiring part by part. */
let wiredRef: { k: string; a: string; b: string }[] | undefined;
const wireKey = (w: { a: string; b: string }) => [w.a, w.b].sort().join('|');
function wiringChanges() {
  const c = ed.circuit;
  const ref = new Map((wiredRef ?? []).map((r) => [r.k, r]));
  const cur = new Map(c.wires.map((w) => [wireKey(w), w]));
  const plug = [...cur.entries()].filter(([k]) => !ref.has(k)).map(([k, w]) => ({ k, a: refName(c, w.a), b: refName(c, w.b), refs: [w.a, w.b] }));
  const unplug = [...ref.values()].filter((r) => !cur.has(r.k)).map((r) => ({ k: r.k, a: r.a, b: r.b, refs: r.k.split('|') }));
  return { plug, unplug };
}
function snapshotWiring() {
  wiredRef = ed.circuit.wires.map((w) => ({ k: wireKey(w), a: refName(ed.circuit, w.a), b: refName(ed.circuit, w.b) }));
}
function updateWiringBadge() {
  const tab = document.querySelector<HTMLElement>('#tabs [data-tab=cablage]');
  if (!tab) return;
  const { plug, unplug } = wiringChanges();
  const n = wiredRef ? plug.length + unplug.length : 0; // nothing to compare with until the board is confirmed once
  tab.querySelector('.badge')?.remove();
  if (n) tab.insertAdjacentHTML('beforeend', `<span class="badge tab-badge" title="${esc(t('Changements à faire sur ta vraie carte'))}">${n}</span>`);
}
function renderWiringPage() {
  const box = document.getElementById('wiring-page');
  if (!box) return;
  updateWiringBadge();
  const c = ed.circuit;
  const { plug, unplug } = wiringChanges();
  const first = !wiredRef;
  const changedRefs = new Set([...plug, ...unplug].flatMap((x) => x.refs));
  const line = (kind: 'plug' | 'unplug', x: { k: string; a: string; b: string }) =>
    `<label class="wc-line wc-${kind}"><input type="checkbox" data-done="${kind}" data-k="${esc(x.k)}"><span class="wc-ico">${kind === 'plug' ? '＋' : '－'}</span><span>${kind === 'plug' ? esc(t('Branche')) : esc(t('Débranche'))} <b>${esc(x.a)}</b> ↔ <b>${esc(x.b)}</b></span></label>`;
  let html = '';
  if (!plug.length && !unplug.length && !first) html += `<div class="wc-status ok">✔ ${esc(t('Ta vraie carte est à jour : rien à changer.'))}</div>`;
  else {
    html += `<div class="wc-status todo">${first ? esc(t('Branche ta vraie carte comme ci-dessous, puis clique sur « C’est fait ».')) : `🔧 ${plug.length + unplug.length} ${esc(t('changement(s) à faire sur ta vraie carte'))}`}</div>`;
    html += `<div class="insp-row"><button id="wc-one" class="primary">${icon('wire', 15)} ${esc(t('Un fil à la fois, en grand'))}</button></div>`;
    html += `<div class="wc-hint">${esc(t('Coche chaque fil quand tu l’as fait. Débranche d’abord, puis branche.'))}</div>`;
    if (unplug.length) html += `<div class="section-head">${esc(t('À débrancher'))}</div>` + unplug.map((x) => line('unplug', x)).join('');
    if (plug.length) html += `<div class="section-head">${esc(t('À brancher'))}</div>` + plug.map((x) => line('plug', x)).join('');
    html += `<div class="insp-row"><button id="wc-done" class="primary">✔ ${esc(t('C’est fait sur ma carte'))}</button></div>`;
  }
  // the whole wiring, part by part
  html += `<div class="section-head">${esc(t('Tout le câblage'))}</div>`;
  const parts = c.parts.filter((p) => p.type !== 'breadboard');
  if (!parts.length) html += `<p class="hint">${esc(t('Ajoute un composant au montage.'))}</p>`;
  for (const p of parts) {
    const rows = wiringGuide(c, p);
    if (!rows.length) continue;
    html += `<details class="wc-part" open><summary><b>${esc(partLabel(c, p))}</b>${rows.every((r) => r.ok) ? ' <span class="wc-ok">✓</span>' : ' <span class="wc-bad">⚠</span>'}</summary><table class="wc-table">${rows
      .map((r) => {
        const chg = changedRefs.has(`${p.id}:${r.raw}`);
        return `<tr class="${chg ? 'wc-chg' : ''}${r.ok ? '' : ' wc-bad-row'}"><td>${esc(r.pin)}</td><td>→ ${esc(r.now)}</td><td>${r.ok ? '✓' : `⚠ ${esc(t('il faut'))} ${esc(r.need)}`}${chg ? ` <span class="wc-tag">${esc(t('changé'))}</span>` : ''}</td></tr>`;
      })
      .join('')}</table></details>`;
  }
  html += `<div class="insp-row wc-foot"><button id="wc-empty" title="${esc(t('Si tu as tout débranché : la page te dira de tout rebrancher'))}">${esc(t('Ma carte est vide'))}</button><button id="wc-print">🖨 ${esc(t('Imprimer'))}</button></div>`;
  box.innerHTML = html;
  box.onchange = (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.done) return;
    const k = el.dataset.k!;
    wiredRef = wiredRef ?? [];
    if (el.dataset.done === 'unplug') wiredRef = wiredRef.filter((r) => r.k !== k);
    else {
      const w = c.wires.find((x) => wireKey(x) === k);
      if (w) wiredRef.push({ k, a: refName(c, w.a), b: refName(c, w.b) });
    }
    scheduleSave();
    setTimeout(renderWiringPage, 250); // the line stays ticked a moment
  };
  document.getElementById('wc-done')?.addEventListener('click', () => {
    snapshotWiring();
    scheduleSave();
    renderWiringPage();
    setStatus(t('Câblage de la carte noté comme fait'), 'ok');
  });
  document.getElementById('wc-one')?.addEventListener('click', () => wireByWire());
  document.getElementById('wc-empty')?.addEventListener('click', () => {
    wiredRef = [];
    scheduleSave();
    renderWiringPage();
  });
  document.getElementById('wc-print')?.addEventListener('click', () => window.print());
}

/** A small note that says which wires were added, removed or moved: the user always knows when the wiring changes. */
function wiringNote(before: string | undefined, after: Circuit) {
  if (loading || demoRunning) return; // opening a project is not a change of wiring
  let old: Circuit;
  try {
    old = JSON.parse(before ?? '');
  } catch {
    return;
  }
  if (!old?.wires) return;
  const name = refName;
  const key = (w: { a: string; b: string }) => [w.a, w.b].sort().join('|');
  const was = new Map(old.wires.map((w) => [key(w), w]));
  const now = new Map(after.wires.map((w) => [key(w), w]));
  const added = [...now.values()].filter((w) => !was.has(key(w)));
  const removed = [...was.values()].filter((w) => !now.has(key(w)));
  if (!added.length && !removed.length) return;
  // a part removed or added: its wires go with it, one short line is enough
  const partsGone = old.parts.filter((x) => !after.parts.some((y) => y.id === x.id));
  const partsNew = after.parts.filter((x) => !old.parts.some((y) => y.id === x.id));
  const lines: string[] = [];
  const onPart = (w: { a: string; b: string }, ps: CPart[]) => ps.some((x) => w.a.startsWith(x.id + ':') || w.b.startsWith(x.id + ':'));
  for (const x of partsNew) lines.push(`➕ ${partLabel(after, x)} : ${added.filter((w) => onPart(w, [x])).length} ${t('fil(s) branché(s)')}`);
  for (const x of partsGone) lines.push(`➖ ${partLabel(old, x)} : ${t('ses fils sont enlevés')}`);
  const add = added.filter((w) => !onPart(w, partsNew));
  const rem = removed.filter((w) => !onPart(w, partsGone));
  // the same pin of a part going somewhere else: « moved »
  for (const r of [...rem]) {
    for (const end of [r.a, r.b]) {
      const other = end === r.a ? r.b : r.a;
      const i = add.findIndex((w) => w.a === end || w.b === end);
      if (i < 0 || !after.parts.some((x) => end.startsWith(x.id + ':')) || end.split(':')[0] === other.split(':')[0]) continue;
      const w = add[i];
      const to = w.a === end ? w.b : w.a;
      if (name(old, other) !== name(after, to) || !to.startsWith(UNO + ':')) lines.push(`↻ ${name(after, end)} : ${name(old, other)} → ${name(after, to)}`);
      add.splice(i, 1);
      rem.splice(rem.indexOf(r), 1);
      break;
    }
  }
  // a part whose wiring was redone (e.g. another way of connecting it): one line first
  for (const x of after.parts) {
    const na = add.filter((w) => onPart(w, [x])).length, nr = rem.filter((w) => onPart(w, [x])).length;
    if (na && nr) lines.push(`↻ ${partLabel(after, x)} : ${t('câblage refait')} (${nr} ${t('enlevé(s)')}, ${na} ${t('branché(s)')})`);
  }
  for (const w of add) lines.push(`＋ ${name(after, w.a)} ↔ ${name(after, w.b)}`);
  for (const w of rem) lines.push(`－ ${name(old, w.a)} ↔ ${name(old, w.b)}`);
  let box = document.getElementById('wire-note');
  if (!box) {
    box = document.createElement('div');
    box.id = 'wire-note';
    document.body.appendChild(box);
  }
  const more = lines.length > 6 ? `<details class="wn-more"><summary>… ${t('et')} ${lines.length - 6} ${t('autre(s)')}</summary>${lines.slice(6).map((l) => `<div>${esc(l)}</div>`).join('')}</details>` : '';
  box.innerHTML = `<div class="wn-head">🔌 ${esc(t('Câblage modifié'))}<button title="${esc(t('Fermer'))}">✕</button></div>${lines.slice(0, 6).map((l) => `<div>${esc(l)}</div>`).join('')}${more}<button class="wn-page">🔗 ${esc(t('Voir ce qu’il faut changer sur ma carte'))}</button>`;
  box.querySelector('button')!.onclick = () => box!.remove();
  box.querySelector<HTMLElement>('.wn-page')!.onclick = () => {
    box!.remove();
    document.querySelector<HTMLElement>('#tabs [data-tab=cablage]')?.click();
  };
  box.classList.remove('wn-out');
  clearTimeout((box as any)._t);
  (box as any)._t = setTimeout(() => box?.classList.add('wn-out'), 7000);
}
ed.onChange = () => {
  const json = JSON.stringify(ed.circuit);
  if (json !== history.now) {
    if (!building) wiringNote(history.now, ed.circuit);
    noteArt();
    note({ k: 'montage', at: performance.now(), say: sayCircuit(history.now, ed.circuit, t) });
    history.past.push(history.now);
    if (history.past.length > 100) history.past.shift(), acts.splice(acts.findIndex((a) => a.k === 'montage'), 1);
    history.future = [];
    history.now = json;
  }
  afterCircuitChange();
};
let probeRef: string | undefined;
let probeText = '';
ed.onHover = (t, ref) => {
  probeRef = ref;
  probeText = t;
  const h = $('#hover');
  h.textContent = t;
  h.hidden = !t;
};


/* ---------------- Checks ---------------- */
let analysis = analyze(ed.circuit, ed);
function runChecks() {
  queueMicrotask(renderPower);
  analysis = analyze(ed.circuit, ed, programPinsFromCode(handProgram() ?? (lastCode || generate())));
  ed.partState = analysis.partState;
  ed.refresh();
  const list = $('#checks');
  list.innerHTML = '';
  const order = { error: 0, warn: 1, info: 2, ok: 3 };
  const issues = [...analysis.issues].sort((a, b) => order[a.level] - order[b.level]);
  if (!issues.length) {
    list.innerHTML = '<li class="info"><span class="ico">i</span><span>Ajoute un composant ou double-clique sur une broche de l’Arduino.</span></li>';
  }
  for (const is of issues) {
    const li = document.createElement('li');
    li.className = is.level;
    const ico = { ok: '✓', info: 'i', warn: '!', error: '✕' }[is.level];
    li.innerHTML = `<span class="ico">${ico}</span><span class="txt">${linkTerms(esc(is.text))}</span>`;
    if (is.fixes?.length) {
      const box = document.createElement('span');
      box.className = 'fixes';
      for (const f of is.fixes) {
        const b = document.createElement('button');
        b.textContent = f.label;
        b.onclick = (ev) => {
          ev.stopPropagation();
          if (runner) stopSim();
          f.run();
        };
        box.appendChild(b);
      }
      li.querySelector('.txt')!.appendChild(box);
    }
    if (is.partId) li.onclick = () => ed.select({ part: is.partId });
    list.appendChild(li);
  }
  const bad = analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn').length;
  const todo = analysis.issues.filter((i) => i.level === 'info').length;
  $('#checks-count').textContent = bad ? `· ${bad} ${t('à corriger')}` : todo ? '· ' + t('à compléter') : analysis.issues.length ? '· ' + t('tout est bon') : '';
  $('#checks-count').className = bad ? 'bad' : todo ? '' : 'good';
}

/* ---------------- Inspector ---------------- */
const COLORS: [string, string][] = [['red', 'rouge'], ['green', 'vert'], ['blue', 'bleu'], ['yellow', 'jaune'], ['white', 'blanc'], ['orange', 'orange']];
const digitalPins = () => boardPins().filter((n) => n >= 2 && !board.analogOnly.includes(n));
const analogPins = () => boardPins().filter((n) => n >= A);

function select(options: [string, string][], value: string, id: string) {
  return `<select id="${id}">${options.map(([v, l]) => `<option value="${v}"${v === value ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
}
const pinOptions = (list: number[]) => list.map((n) => [String(n), pinName(n)] as [string, string]);

/** The pin that suits a component best among the free ones: PWM for a LED, analogue for a sensor, digital for the rest. */
function suggestPin(p: CPart, used: Set<number>): number | undefined {
  const free = boardPins().filter((n) => !used.has(n));
  const digital = free.filter((n) => n >= 2 && n < A);
  const analog = free.filter((n) => n >= A);
  switch (p.type) {
    case 'led': return digital.find((n) => board.pwm.has(n)) ?? digital[0];
    case 'servo': case 'strip': case 'button': case 'buzzer': case 'relay': case 'pir': case 'dht': return digital[0];
    case 'pot': case 'light': case 'temp': case 'sound': case 'gas': case 'flame': case 'soil': return analog[0];
    default: return undefined;
  }
}

function currentPin(part: CPart): number | undefined {
  const s = analysis.sim;
  const hit =
    s.leds.find((l) => l.id === part.id)?.pin ??
    s.buttons.find((b) => b.id === part.id)?.pin ??
    s.buzzers.find((b) => b.id === part.id)?.pin ??
    s.servos.find((x) => x.id === part.id)?.pin ??
    (s.pots.find((p) => p.id === part.id) ? A + s.pots.find((p) => p.id === part.id)!.channel : undefined);
  return hit ?? undefined;
}

const isDisplay = (p: CPart) => !!screenKind(p) || isSeg(p) || p.type === 'display';
/** « Grand écran »: a screen in big during the simulation. */
function bigScreen(id?: string) {
  const all = ed.circuit.parts.map((part) => ({ part, label: partLabel(ed.circuit, part) }));
  const screens = all.filter((x) => isDisplay(x.part));
  if (!screens.length) return setStatus(t('Ajoute d’abord un écran au montage'), 'err');
  if (!runner) return setStatus(t('Lance d’abord la simulation'), 'err');
  openBigScreen({ screens, controls: all.filter((x) => BIG_CONTROLS.includes(x.part.type)), first: id ?? screens[0].part.id, el: (x) => ed.elementFor(x), t, tactile: ed.circuit.parts.some((p) => p.type === 'touch') });
}
// double-clic sur un écran : ses outils de dessin / d’animation
ed.onPartDouble = (p) => {
  if (ed.locked) return void (isDisplay(p) && bigScreen(p.id));
  if (screenKind(p)) writeOnScreen(p);
  else if (isSeg(p)) drawSegments(p);
};
/** « Effets »: the ready-made animations, for a new block or the one given. */
function effects(p?: CPart, block?: Blockly.Block | null) {
  p ??= [...ed.circuit.parts].sort((a, b) => Number(a.type === 'strip') - Number(b.type === 'strip')).find((x) => FX_PARTS.includes(x.type) || isSeg(x));
  if (!p) return setStatus(t('Ajoute d’abord un écran au montage'), 'err');
  studioOn(p.id);
  const field = (n: string) => String(block?.getFieldValue(n) ?? '');
  openFxGallery({
    part: p, label: partLabel(ed.circuit, p), t, slow: !onEsp(),
    now: block ? { type: block.type, fields: Object.fromEntries(['FX', 'PX', 'ZONE', 'DIR', 'COLOR'].map((n) => [n, field(n)])), ms: Number(block.getInputTargetBlock('MS')?.getFieldValue('NUM')) || undefined } : undefined,
    insert: (json) => {
      Blockly.Events.setGroup(true);
      if (block && !block.isDisposed()) {
        for (const n of ['FX', 'PX', 'ZONE', 'DIR', 'COLOR']) block.setFieldValue(json.fields[n], n);
        const ms = block.getInputTargetBlock('MS');
        if (ms?.type === 'math_number') ms.setFieldValue(json.inputs.MS.shadow.fields.NUM, 'NUM');
      } else addToProgram(json, 'LOOP');
      Blockly.Events.setGroup(false);
      if (curStep !== 'programmer') goStep('programmer');
      setStatus(t(block ? 'Effet mis dans le bloc' : 'Effet ajouté dans la boucle : lance la simulation pour le voir'), 'ok');
    },
  });
}
/** Draws on a 7-segment display: a new block, at the end of the loop. */
function drawSegments(p: CPart, block?: Blockly.Block) {
  studioOn(p.id);
  openSegEditor({
    ws, t, part: p.id, block,
    insert: (json) => {
      const start = ws.getBlocksByType('arduino_programme', false)[0];
      Blockly.Events.setGroup(true);
      const b = Blockly.serialization.blocks.append(json, ws, { recordUndo: true }) as Blockly.BlockSvg;
      const last = start?.getInput('LOOP')?.connection;
      let end = last?.targetBlock() ?? null;
      while (end?.getNextBlock()) end = end.getNextBlock();
      const to = end ? end.nextConnection : last;
      if (to) to.connect(b.previousConnection!);
      Blockly.Events.setGroup(false);
      b.select();
      setStatus(t('Dessin ajouté dans la boucle'), 'ok');
    },
  });
}
/** The web page of the ESP32. */
function webEditor() {
  if (!onEsp()) return confirmEsp(() => webEditor());
  openWebEditor({
    ws, t, values: valueChoices, code: () => (lastCode ||= generate()),
    parts: () => ed.circuit.parts.map((part) => ({ part, label: partLabel(ed.circuit, part) })),
    done: (made) => { scheduleSave(); refreshCode(); setStatus(made ? `${t('Page prête')} · ${made} ${t('bloc(s) ajouté(s)')}` : t('Page prête'), 'ok'); },
  });
}
/** What can be done with the board that was clicked in the montage. */
function boardMenu(at: HTMLElement) {
  const was = document.getElementById('board-menu');
  if (was) return was.remove(); // a second click closes it
  if (runner) return;
  document.querySelectorAll('#pinout, #hover-tip').forEach((e) => e.remove());
  const esp = onEsp(), n = esp ? pageOf(ws).items.length : 0, f = esp ? boardFacts() : null;
  type Row = [id: string, icon: string, name: string, what: string, run: () => void];
  const rows: Row[] = esp ? [
    ['web', 'page', n ? 'Modifier la page web' : 'Créer une page web', n ? `${n} ${t(n > 1 ? 'éléments sur la page' : 'élément sur la page')}` : t('Boutons, jauges et courbes sur ton téléphone'), webEditor],
    ['blocks', 'wifi', 'Blocs Wi-Fi', t('Se connecter, envoyer, demander l’heure'), () => {
      goStep('programmer');
      const cat = (ws.getToolbox() as any)?.getToolboxItems().find((i: any) => /^Wi-Fi/.test(i.getName?.() ?? ''));
      if (cat) (ws.getToolbox() as any).setSelectedItem(cat);
    }],
    ['ota', 'upload', 'Téléverser par Wi-Fi (ESP32)…', t('Sans câble, une fois la carte préparée'), wifiUploadDialog],
    ...(STUDIO ? [['files', 'folder', 'Fichiers dans l’ESP32…', t('Ranger des images, des sons, des réglages'), shellTool('files')] as Row] : []),
  ] : [['web', 'page', 'Créer une page web', t('Cette carte n’a pas de Wi-Fi : il faut un ESP32 ou un ESP8266'), webEditor]];
  rows.push(['mem', 'chip', 'Mémoire de la carte…', t('La place prise par ton programme'), () => memoryDialog()], ['test', 'test', 'Tester ma carte…', t('Vérifier que la vraie carte marche'), () => $('#board-test').click()]);
  const box = document.createElement('div');
  box.id = 'board-menu';
  box.setAttribute('role', 'menu');
  box.innerHTML = `<div class="bm-h"><b>${esc(board.label)}</b>${f ? `<span>Wi-Fi 2,4 GHz · ${esc(t(f.cores === 2 ? '2 cœurs' : '1 cœur'))} · ${f.mhz} MHz · ${f.ram} ${esc(t('ko de mémoire'))}${f.psram ? ' + 8 Mo' : ''}</span>` : ''}</div>
    ${rows.map(([id, ic, name, what]) => `<button role="menuitem" data-r="${id}"${id === 'web' && esp ? ' class="main"' : ''}>${icon(ic, 18)}<span><b>${esc(t(name))}</b><small>${esc(what)}</small></span></button>`).join('')}`;
  document.body.append(box);
  const r = at.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, m = 8;
  const left = r.right + m + w < innerWidth ? r.right + m : r.left - m - w > 0 ? r.left - m - w : r.left + r.width / 2 - w / 2;
  box.style.left = Math.max(m, Math.min(left, innerWidth - w - m)) + 'px';
  box.style.top = Math.max(m, Math.min(r.top, innerHeight - h - m)) + 'px';
  const list = Array.from(box.querySelectorAll('button'));
  const close = () => { box.remove(); document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', key, true); };
  const out = (e: Event) => { if (!box.isConnected || !box.contains(e.target as Node) && !at.contains(e.target as Node)) close(); };
  const key = (e: KeyboardEvent) => {
    if (!box.isConnected) return close();
    const k = list.indexOf(document.activeElement as HTMLButtonElement), step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (e.key === 'Escape') close();
    else if (step) list[(k + step + list.length) % list.length].focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('pointerdown', out, true);
  document.addEventListener('keydown', key, true);
  list.forEach((b, i) => (b.onclick = () => { close(); rows[i][4](); }));
  list[0].focus({ preventScroll: true });
}
ed.onBoard = boardMenu;
/** Wi-Fi, web page: offers to pass the project to the ESP32. */
function confirmEsp(then: () => void) {
  void confirmBox(t('La page web demande une carte ESP32. Passer ce projet à l’ESP32 ? Les fils et les broches s’adaptent tout seuls.')).then((ok) => {
    if (!ok) return;
    boardSel.value = 'esp32';
    boardSel.dispatchEvent(new Event('change'));
    then();
  });
}
$('#lock-big').onclick = () => bigScreen();
const press = (id: string) => () => $(id).click();
initStudio({
  t, swap: swapDialog, changed: () => { drawCrumbs(); if (DRAW) tellApp({ shell: 'drawFace', page: studioWhere() ? 'draw' : 'wire' }); },
  // the LED strips and matrices last: only for their effects
  screens: () => [...ed.circuit.parts.filter((p) => screenKind(p) || isSeg(p)), ...ed.circuit.parts.filter((p) => p.type === 'strip')].map((part) => ({ part, label: partLabel(ed.circuit, part) })),
  tabs: [
    { id: 'ecrire', dlg: 'live-scr', label: '✏ Écrire', for: ['lcd', 'oled', 'tft'], open: (p) => p && writeOnScreen(p) },
    { id: 'segments', dlg: 'seg-dlg', label: '✏ Segments', for: ['seg'], open: (p) => p && drawSegments(p) },
    { id: 'modeles', dlg: 'scr-wiz', label: '🧩 Modèles', for: ['lcd', 'oled', 'tft', 'seg', 'rien'], open: (p) => screenWizard(p?.id) },
    { id: 'effets', dlg: 'fx-dlg', label: '✨ Effets', for: ['lcd', 'oled', 'tft', 'seg', 'leds'], open: (p) => effects(p) },
    { id: 'pages', dlg: 'page-dlg', label: '🖼 Pages', for: ['lcd', 'oled', 'tft'], open: press('#open-pages') },
    { id: 'menus', dlg: 'menu-dlg', label: '🧭 Menus', for: ['lcd', 'oled', 'tft'], open: press('#open-menus') },
    { id: 'dessins', dlg: 'drawings', label: '🖌 Dessins', for: ['oled'], open: press('#open-drawings') },
    { id: 'sprites', dlg: 'sprite-dlg', label: '👾 Sprites', for: ['oled', 'tft'], open: press('#open-sprites') },
    { id: 'anims', dlg: 'lcd-dlg', label: '🎞 Animations', for: ['lcd'], open: press('#open-lcd-anims') },
    { id: 'caracteres', dlg: 'glyph-dlg', label: '🔤 Caractères', for: ['lcd'], open: press('#open-glyphs') },
    { id: 'polices', dlg: 'font-dlg', label: '🔤 Polices', for: ['oled', 'tft'], open: press('#open-fonts') },
    { id: 'tableau', dlg: 'dash-dlg', label: '📊 Tableau de bord', for: ['tft'], open: press('#open-dash') },
    { id: 'jeux', dlg: 'game-dlg', label: '🎮 Jeux', for: ['lcd', 'oled', 'tft'], open: (p) => gameCreator(p ? targetOf(p) : undefined) },
  ],
});
ws.registerButtonCallback('webEditor', () => webEditor());
ws.registerButtonCallback('screenTests', () => testsOpen());
onSegField((b) => {
  const p = ed.circuit.parts.find((x) => x.id === b.getFieldValue('PART')) ?? ed.circuit.parts.find(isSeg);
  if (p) drawSegments(p, b);
  else setStatus(t('Ajoute d’abord un afficheur 7 segments au montage'), 'err');
});
/** What can be shown on a screen or on the web page: the variables, the sensors, the settings of the phone. */
function valueChoices(): ValueChoice[] {
  const units: Record<string, string> = { comp_temp: '°C', comp_light: '%', comp_soil: '%', comp_sound: '%', comp_gas: '%', comp_distance: 'cm', comp_hx711: 'g' };
  const shorts: Record<string, string> = { comp_temp: 'Temp', comp_light: 'Lumière', comp_soil: 'Terre', comp_sound: 'Son', comp_gas: 'Gaz', comp_distance: 'Distance', comp_hx711: 'Poids', comp_pot: 'Bouton' };
  const numbers: Partial<Record<CPart['type'], [string, any?, string?][]>> = {
    pot: [['comp_pot']], light: [['comp_light']], soil: [['comp_soil']], temp: [['comp_temp']], ultrasonic: [['comp_distance']], sound: [['comp_sound']], gas: [['comp_gas']], hx711: [['comp_hx711']],
    dht: [['comp_dht', { WHAT: 'T' }, 'température'], ['comp_dht', { WHAT: 'H' }, 'humidité']],
  };
  return [
    ...ws.getAllVariables().filter((v) => v.type === '' || v.type === TEXT_TYPE).map((v) => ({ label: v.name, json: { type: v.type === TEXT_TYPE ? 'texte_get' : 'variables_get', fields: { VAR: { id: v.getId() } } } })),
    ...ed.circuit.parts.flatMap((x) => (numbers[x.type] ?? []).map(([type, fields, what]) => ({ label: partLabel(ed.circuit, x) + (what ? ' ' + what : ''), json: { type, fields: { PART: x.id, ...fields } }, short: shorts[type] ?? (fields ? (fields.WHAT === 'T' ? 'Temp' : 'Humidité') : undefined), unit: units[type] ?? (fields?.WHAT === 'T' ? '°C' : fields?.WHAT === 'H' ? '%' : '') }))),
    ...(onEsp() ? [
      ...(state.web?.items ?? []).filter((i) => i.kind === 'slider').map((i) => ({ label: `${t('réglage web')} ${i.name}`, json: { type: 'web_read', fields: { LABEL: i.name } }, short: i.name, unit: i.unit ?? '' })),
      ...[['0', 'Météo', '°C'], ['4', 'Ciel', ''], ['1', 'Humidité dehors', '%'], ['2', 'Vent', 'km/h']].map(([WHAT, l, unit]) => ({ label: `${t(l)} (${t('Internet')})`, json: { type: 'net_weather', fields: { WHAT, CITY: 'Paris' } }, short: t(l), unit })),
      { label: `${t('Heure')} (${t('Internet')})`, json: { type: 'wifi_time', fields: {} }, short: t('Heure'), unit: '' },
    ] : []),
  ];
}
/** « Écrire sur l’écran » : the page is edited on a big picture of the screen, in both directions with the blocks. */
/** « Changer d'écran »: the program and the circuit go to another screen; what cannot follow is listed. */
function swapDialog(p: CPart) {
  document.getElementById('swap-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'swap-dlg';
  box.className = 'modal-dlg';
  const now = targetOf(p);
  box.innerHTML = `<div class="dr-panel" style="width:min(560px,94vw)"><div class="dr-head"><b>🔁 ${esc(t('Changer d’écran'))} : ${esc(partLabel(ed.circuit, p))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <p>${esc(t('Les blocs et le câblage passent sur le nouvel écran. Tu verras la liste de ce qui a changé, et tu pourras revenir en arrière.'))}</p>
    <div class="swap-to">${TARGETS.map((x) => `<button data-to="${x.id}"${x.id === now ? ' disabled' : ''}><span>${x.icon}</span>${esc(t(x.label))}${x.id === now ? ` <small>(${esc(t('actuel'))})</small>` : ''}</button>`).join('')}</div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = e.target as HTMLElement, to = el.closest<HTMLElement>('[data-to]')?.dataset.to;
    if (e.target === box || el.closest('[data-a]')) return box.remove();
    const target = TARGETS.find((x) => x.id === to);
    if (target) box.remove(), swapTo(p.id, target);
  };
}
/** The pages of a screen, as pictures. */
function pagePictures(part: CPart): { name: string; cv: HTMLCanvasElement }[] {
  return screenViews(ws, part, t).filter((v) => v.items.length).slice(0, 4).map((v) => {
    const cv = document.createElement('canvas');
    paintView(cv, part, v, screenKind(part) === 'tft' ? 1 : 2);
    return { name: v.name, cv };
  });
}
function swapTo(id: string, target: Target) {
  const was = pagePictures(ed.circuit.parts.find((p) => p.id === id)!);
  const before = structuredClone(currentProject()), name = partLabel(ed.circuit, ed.circuit.parts.find((p) => p.id === id)!);
  const names = new Map(ws.getAllBlocks(false).map((b) => [b.id, b.toString().replace(/\?/g, '').replace(t('(ajoute-le au montage)'), name).slice(0, 60)]));
  const kind = ed.circuit.parts.find((p) => p.id === id)!.type;
  const { project, notes } = swapScreen(before, id, target);
  loadProject(project);
  const part = ed.circuit.parts.find((p) => p.id === id)!;
  if (part.type !== kind) ed.rewire(part);
  state.circuit = ed.circuit;
  for (const v of screenViews(ws, part, t)) for (const i of v.items) if (i.over > 0 && !notes.some((n) => n.id === i.b.id && n.kind !== 'back')) notes.push({ kind: 'check', id: i.b.id, text: `${t('trop long')} : ${i.over} ${t(i.over > 1 ? 'lettres sortent de l’écran' : 'lettre sort de l’écran')}` });
  scheduleSave();
  refreshCode();
  const will = pagePictures(part);
  document.getElementById('swap-res')?.remove();
  const el = document.createElement('div');
  el.id = 'swap-res';
  const part_ = (k: SwapNote['kind'], title: string) => {
    const l = notes.filter((n) => n.kind === k);
    return l.length ? `<b class="sw-${k}">${esc(t(title))} (${l.length})</b><ul>${l.map((n) => `<li><button data-go="${esc(n.id)}">${esc(names.get(n.id) ?? t('Voir'))}</button> ${esc(t(n.text))}</li>`).join('')}</ul>` : '';
  };
  const list = part_('off', '💤 Blocs mis en sommeil') + part_('check', '👀 À vérifier') + part_('back', '✓ Blocs réveillés') + part_('same', '✓ Remplacés');
  el.innerHTML = `<div class="lv-head ph-head"><b>🔁 ${esc(name)} → ${esc(t(target.label))}</b></div><div class="swap-body">${list || `<p>✓ ${esc(t('Tout a suivi : rien à corriger.'))}</p>`}</div>
    <div class="insp-row"><button data-a="see">✏ ${esc(t('Voir l’écran'))}</button><button data-a="undo">↩ ${esc(t('Revenir à l’écran d’avant'))}</button><button data-a="keep" class="primary">${esc(t('Garder'))}</button></div>`;
  if (was.length && will.length) {
    const row = document.createElement('div');
    row.className = 'swap-pics';
    for (let k = 0; k < Math.max(was.length, will.length); k++) {
      const pair = document.createElement('figure'), mid = document.createElement('span');
      mid.textContent = '→';
      pair.append(...(was[k] ? [was[k].cv] : []), mid, ...(will[k] ? [will[k].cv] : []));
      const cap = document.createElement('figcaption');
      cap.textContent = (will[k] ?? was[k]).name;
      pair.append(cap);
      row.append(pair);
    }
    el.querySelector('.swap-body')!.before(row);
  }
  document.body.appendChild(el);
  dragWindow(el, el.querySelector<HTMLElement>('.lv-head')!);
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.go) {
      const k = ws.getBlockById(b.dataset.go) as Blockly.BlockSvg | null;
      if (k) k.select(), ws.centerOnBlock(k.id);
      return;
    }
    if (b.dataset.a === 'see') return writeOnScreen(ed.circuit.parts.find((p) => p.id === id)!);
    el.remove();
    if (b.dataset.a === 'undo') closeLiveScreen(), loadProject(before), scheduleSave(), setStatus(t('Écran d’avant remis'), 'ok');
  };
  setStatus(`${name} → ${t(target.label)}`, 'ok');
}
onFilmField((b) => {
  const film = filmOf(b);
  let own: Blockly.Block | null = b;
  while (own?.outputConnection) own = own.getParent();
  if (own?.type === 'comp_scr_show') own = own.getInputTargetBlock('DO');
  const p = ed.circuit.parts.find((x) => x.id === (film ?? own)?.getFieldValue('PART'));
  if (p) writeOnScreen(p, own?.id, true);
});
/** Grows at each change of the blocks: to look again only when something moved. */
let blockChanges = 0;
const lastXmlMark = () => String(blockChanges);
ws.addChangeListener((e: any) => {
  if (e.isUiEvent) return;
  blockChanges++;
  if (livePanel && e.type === Blockly.Events.BLOCK_CHANGE && e.name === 'NUM' && Number.isFinite(Number(e.newValue))) livePanel.number(e.blockId, Number(e.newValue));
});
function writeOnScreen(p: CPart, select?: string, time = false) {
  studioOn(p.id);
  openLiveScreen({
    ws, part: p, label: partLabel(ed.circuit, p), t,
    values: valueChoices, select, time,
    conds: () => ed.circuit.parts.filter((x) => x.type === 'button').map((x) => ({ label: `${partLabel(ed.circuit, x)} ${t('appuyé')}`, json: { type: 'comp_button', fields: { PART: x.id } } })),
    colours: TFT_COLORS,
    blocks: () => curStep !== 'programmer' && goStep('programmer'),
    changed: () => (noteArt(), scheduleSave()),
    where: (w) => ((liveWhere = w), drawCrumbs()),
    tools: [], // the other editors are in the bar of the studio
    real: DRAW ? undefined : {
      state: () => livePanel?.link() ?? 'off',
      open: () => {
        livePanelOpen();
        if (livePanel?.link() !== 'on') document.querySelector<HTMLElement>('#live-dlg [data-l=start]')?.click();
      },
    },
    speed: DRAW ? undefined : () => { closeStudio(); speedDialog(); document.querySelector<HTMLElement>('#spd-dlg [data-a=go]')?.click(); },
    patch: (c) => (ed.patchPart(ed.circuit.parts.find((x) => x.id === p.id) ?? p, c), Object.assign(p, c)),
    together: asOne,
    say: (x, ok = true) => setStatus(x, ok ? 'ok' : 'err'),
    others: () => ed.circuit.parts.filter((x) => x !== p && screenKind(x)).map((x) => ({ label: partLabel(ed.circuit, x), run: () => { writeOnScreen(x); document.querySelector<HTMLElement>('#live-scr [data-tab=read]')?.click(); document.querySelector<HTMLElement>('#live-scr [data-l=check]')?.click(); } })),
    kept: (page, pic, put) => pagesDialog(p, page, pic, put),
    look: (done) => lookDialog(ws, p, t, { icons: ICONS_OR_NOT, colors: TITLE_COLORS }, (text, ok) => (setStatus(text, ok ? 'ok' : 'err'), done())),
  });
}
/** « Mes pages »: a page kept here can be put in any project, at the size of its screen. */
function pagesDialog(p: CPart, page: any[] | null, pic: string, put: (blocks: any[], colour?: string) => void) {
  document.getElementById('pgs-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'pgs-dlg', box.className = 'modal-dlg', box.setAttribute('role', 'dialog'), box.setAttribute('aria-label', t('Mes pages'));
  document.body.append(box);
  const draw = () => {
    const l = myPages();
    box.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>${esc(t('Mes pages'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      <div class="insp-row"><button data-a="keep" class="primary"${page ? '' : ' disabled'}>${icon('library', 15)} ${esc(t('Garder la page affichée'))}</button></div>
      ${l.length ? `<div class="way-list pgs-list">${l.map((m) => `<div data-id="${esc(m.id)}"><button data-a="put" title="${esc(t('Mettre cette page dans le projet'))}"><img src="${esc(m.pic)}" alt=""><span>${esc(m.name)}</span></button><button data-a="del" title="${esc(t('Supprimer'))}" aria-label="${esc(t('Supprimer'))} ${esc(m.name)}">${icon('trash', 14)}</button></div>`).join('')}</div>` : ''}
      <p class="hint">${esc(t(l.length ? 'Clique sur une page pour l’ajouter à cet écran. Elle s’adapte à sa taille, avec ses variables et ses composants.' : 'Aucune page gardée. Garde celle que tu regardes : tu la retrouveras dans tous tes projets.'))}</p></div>`;
  };
  draw();
  box.querySelector<HTMLElement>('button:not([disabled])')?.focus();
  const close = () => box.remove();
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), id = b?.closest<HTMLElement>('[data-id]')?.dataset.id, m = myPages().find((x) => x.id === id);
    if (e.target === box || b?.dataset.a === 'close') return close();
    if (b?.dataset.a === 'keep' && page) return void askName(t('Nom de la page'), `${t('Page')} ${myPages().length + 1}`, (name) => {
      const ok = keepPage(currentProject(), p, name.trim() || t('Page'), page, pic);
      setStatus(t(ok ? 'Page gardée : tu la retrouves dans tous tes projets' : 'Plus de place pour garder cette page : supprime-en une'), ok ? 'ok' : 'err');
      draw();
    });
    if (b?.dataset.a === 'del' && m) return void confirmBox(`${t('Supprimer cette page gardée')} : « ${m.name} » ?`).then((yes) => yes && (forgetPage(m.id), draw()));
    if (b?.dataset.a !== 'put' || !m) return;
    let asleep = 0;
    const old = Blockly.Events.getGroup();
    Blockly.Events.setGroup(true);
    try {
      const made = asScreenModel(m, adoptPart, (n) => (asleep = n)).make({ part: p, ws, esp: onEsp(), need: () => [], variable: () => '' });
      state.circuit = ed.circuit;
      const at = ws.getBlocksBoundingBox();
      let y = Math.max(20, at.top);
      for (const j of made.hats ?? []) y += (Blockly.serialization.blocks.append({ ...j, x: Math.round(at.right + 40), y }, ws, { recordUndo: true }) as Blockly.BlockSvg).getHeightWidth().height + 30;
      const l: any[] = [];
      for (let j = made.loop?.[0]; j; j = j.next?.block) l.push({ ...j, next: undefined });
      if (l.length) put(l, m.project.paper);
    } finally {
      Blockly.Events.setGroup(old);
    }
    close();
    refreshCode(), scheduleSave(), ws.refreshToolboxSelection();
    setStatus(`« ${m.name} » ${t('ajoutée')}${asleep ? ` (${asleep} ${t('blocs ne vont pas sur cet écran : ils sont en gris')})` : ''}. ${t('Ctrl+Z pour annuler')}`, 'ok');
  };
}
ed.onSelect = (sel) => {
  const box = $('#inspector');
  if (!sel) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  if (sel.wire) {
    const w = sel.wire as Wire;
    const colors: [string, string][] = [['#2b2b2b', 'noir'], ['#d9342b', 'rouge'], ['#2e9e4f', 'vert'], ['#1e6fd9', 'bleu'], ['#e07b00', 'orange'], ['#c9a400', 'jaune'], ['#8e44ad', 'violet'], ['#16a2b8', 'cyan'], ['#d63384', 'rose'], ['#f2f2f2', 'blanc']];
    box.innerHTML = `<div class="insp-title">Fil</div><div>${esc(describePin(ed.circuit, w.a))}<br>↔ ${esc(describePin(ed.circuit, w.b))}</div>
      <div class="insp-row"><label>Couleur ${select(colors, w.color, 'insp-wcolor')}</label>
      <label>Forme ${select([['courbe', 'courbe'], ['droit', 'angles droits']], w.style ?? 'courbe', 'insp-wstyle')}</label>
      ${w.pts?.length ? '<button id="insp-unbend">Enlever les coudes</button>' : ''}
      <button id="insp-del" class="danger">Supprimer le fil</button></div>
      <div class="hint">Double-clic sur le fil : ajoute un coude à déplacer.</div>`;
    const wc = $<HTMLSelectElement>('#insp-wcolor');
    wc.onchange = () => ((w.color = wc.value), ed.onChange(), ed.select({ wire: w.id }));
    const wst = $<HTMLSelectElement>('#insp-wstyle');
    wst.onchange = () => ((w.style = wst.value as any), ed.onChange(), ed.select({ wire: w.id }));
    const ub = document.getElementById('insp-unbend');
    if (ub) ub.onclick = () => (delete w.pts, ed.onChange(), ed.select({ wire: w.id }));
    $('#insp-del').onclick = () => ed.removeWire(w);
    return;
  }
  const p = sel.part!;
  let html = `<div class="insp-title">${esc(partLabel(ed.circuit, p))}</div><div class="insp-row"><label>Nom <input id="insp-name" maxlength="24" value="${esc(p.name ?? '')}" placeholder="${esc(partLabel({ ...ed.circuit, parts: ed.circuit.parts.map((x) => (x === p ? { ...p, name: undefined } : x)) }, { ...p, name: undefined }))}"></label>`;
  const fiche = ficheOf(p.type);
  if (fiche) {
    html += `<details class="fiche"><summary>${esc(t('Fiche du composant'))}</summary><div><b>${esc(fiche.nom)}</b></div><p>${esc(fiche.role)}</p><p>${esc(t('Tension'))} : ${esc(fiche.tension)}<br>${esc(t('Courant'))} : ${esc(fiche.courant)}</p><button id="insp-datasheet">${esc(t('Chercher la datasheet'))}</button></details>`;
  }
  if (canFix(p)) html += `<button id="insp-pfix">${icon('tools', 15)} ${esc(t('Ça ne marche pas sur la vraie carte ?'))}</button>`;
  if (p.type === 'led' || p.type === 'button') html += `<label>Couleur ${select(COLORS, p.color ?? 'red', 'insp-color')}</label>`;
  if (CAL_TYPES.includes(p.type)) html += `<button id="insp-cal" title="${esc(t('Mesurer ce capteur sur la vraie carte'))}">🎯 ${esc(t(p.cal ? 'Étalonné : modifier' : 'Étalonner'))}</button>`;
  if (['ultrasonic', 'light', 'temp', 'pot', 'dht', 'sound', 'gas', 'flame', 'soil'].includes(p.type)) {
    html += `<label>${esc(t('Bruit de mesure'))} ${select([['0', '0 %'], ['5', '5 %'], ['10', '10 %'], ['20', '20 %']], String(p.noise ?? 0), 'insp-noise')}</label>`;
  }
  if (sensorRanges(p).length) html += `<button id="insp-curve">📈 ${esc(p.curves ? t('Modifier la courbe…') : t('Faire bouger tout seul…'))}</button>`;
  if (p.type === 'button') html += `<label title="${esc(t('Comme un interrupteur : un clic appuie, le clic suivant relâche.'))}"><input type="checkbox" id="insp-toggle"${p.toggle ? ' checked' : ''}> ${esc(t('interrupteur (reste appuyé)'))}</label>`;
  if (p.type === 'seg7' || p.type === 'seg4') html += `<label>${esc(t('Modèle'))} ${select([['cathode', t('cathode commune')], ['anode', t('anode commune')]], p.anode ? 'anode' : 'cathode', 'insp-anode')}</label><div class="hint">${esc(p.type === 'seg7' ? (p.anode ? t('Anode commune : COM va au 5V.') : t('Cathode commune : COM va au GND.')) : t('Mets une résistance de 1 kΩ sur chaque segment (A à G et DP) : la broche d’un chiffre reçoit le courant de 8 segments, et elle supporte 40 mA au plus.'))} ${esc(t('Les chiffres sont à l’envers (éteints au lieu d’allumés) ? Choisis l’autre modèle.'))}</div>`;
  if (p.type === 'tm1637') html += `<label>${esc(t('Modèle'))} ${select([['', t('4 chiffres avec deux-points (12:45)')], ['p', t('4 chiffres avec des points (1.2.4.5.)')], ['6', t('6 chiffres')]], p.digits === 6 ? '6' : p.points ? 'p' : '', 'insp-points')}</label>`;
  if (p.type === 'alim') {
    const hungry = ed.circuit.parts.filter((x) => ['servo', 'strip', 'stepper', 'pca9685'].includes(x.type) && !fedApart(ed.circuit).has(x.id));
    html += `<div class="hint">${esc(t('Elle nourrit les composants gourmands (servos, rubans, moteurs) à la place de la carte. Seuls les GND se touchent.'))}</div>${hungry.length ? `<button id="insp-feed" class="primary">⚡ ${esc(t('Nourrir avec elle :'))} ${esc(hungry.map((x) => partLabel(ed.circuit, x)).join(', '))}</button>` : ''}`;
  }
  if (p.type === 'servo') html += `<label title="${esc(t('Un servo 360° tourne en continu : le bloc « vitesse » règle sa vitesse et son sens au lieu d’un angle.'))}"><input type="checkbox" id="insp-servo360"${p.servo360 ? ' checked' : ''}> ${esc(t('rotation continue (servo 360°)'))}</label>`;
  if (p.type === 'button') html += `<label><input type="checkbox" id="insp-bounce"${p.bounce ? ' checked' : ''}> ${esc(t('rebond du contact'))}</label>`;
  if (p.type === 'lcd') {
    html += `<label>${esc(t('Branchement'))} ${select([['i2c', t('module I2C (4 fils)')], ['parallele', t('direct, 16 broches')]], p.lcdBus ?? 'i2c', 'insp-lcdbus')}</label>`;
    if (p.lcdBus === 'parallele') html += `<label title="${esc(t('La broche A (anode du rétroéclairage) va sur une broche ~ au lieu du 5V : le programme peut alors baisser la lumière.'))}"><input type="checkbox" id="insp-lcddim"${p.lcdDim ? ' checked' : ''}> ${esc(t('lumière réglable (A sur une broche ~)'))}</label>`;
    if (p.lcdBus === 'parallele' && p.lcdDim) html += `<div class="hint">⚠ ${esc(t('Sur la vraie carte, mets une résistance de 220 Ω entre la broche ~ et A (la lumière tire trop de courant pour une broche seule).'))}</div>`;
    else if (p.lcdBus !== 'parallele') html += `<div class="hint">${esc(t('Module I2C : la lumière s’allume ou s’éteint seulement. Le contraste se règle avec la petite vis bleue derrière l’écran.'))}</div><button id="insp-lcd-mkdim" title="${esc(t('L’écran passe en branchement direct (16 broches), avec la broche A sur une broche ~ : le programme règle alors la lumière de 0 à 100 %.'))}">☀ ${esc(t('Rendre la lumière réglable'))}</button>`;
    if (p.lcdBus === 'parallele' && p.lcdDim) {
      const v = p.bright ?? 100;
      html += `<label title="${esc(t('Lumière au démarrage du programme. Le bloc « lumière de l’écran » peut la changer ensuite.'))}">☀ ${esc(t('Lumière'))} <input type="range" id="insp-lcdlum" min="0" max="100" step="5" value="${v}"> <span id="insp-lcdlum-v">${v} %</span></label>`;
    }
    if (p.lcdBus === 'parallele') {
      html += `<label title="${esc(t('La broche V0 va sur une broche ~ : le programme règle le contraste. Mets un condensateur de 10 µF entre V0 et GND.'))}"><input type="checkbox" id="insp-lcdcontrast"${p.lcdContrast ? ' checked' : ''}> ${esc(t('contraste réglable (V0 sur une broche ~)'))}</label>`;
      if (p.lcdContrast) {
        const v = p.contrast ?? 70;
        html += `<label title="${esc(t('Toutes les cases allumées : baisse. Texte trop pâle : monte.'))}">◐ ${esc(t('Contraste'))} <input type="range" id="insp-lcdcontrast-v" min="0" max="100" step="5" value="${v}"> <span id="insp-lcdcontrast-t">${v} %</span></label>`;
      }
    }
    html += `<details class="fiche"><summary>❓ ${esc(t('Toutes les cases s’allument, ou le texte se voit mal ?'))}</summary><p>${esc(
      p.lcdBus === 'parallele'
        ? p.lcdContrast
          ? t('C’est le contraste : baisse-le avec le curseur ci-dessus (ou le bloc « contraste »). Une valeur entre 50 et 80 % va pour la plupart des écrans.')
          : t('C’est le contraste : V0 est relié au GND, c’est trop fort pour ton écran. Mets une résistance de 1 à 2,2 kΩ entre V0 et GND, ou un potentiomètre de 10 kΩ (bornes sur 5V et GND, curseur sur V0), ou coche « contraste réglable » pour le régler dans le programme.')
        : t('C’est le contraste : tourne doucement la petite vis bleue derrière l’écran (sur le module I2C) jusqu’à ce que les cases vides disparaissent et que le texte soit bien net. Si seule la ligne du haut a des cases pleines et aucun texte, l’écran n’est pas démarré : vérifie l’adresse I2C (0x27 ou 0x3F) et les fils SDA/SCL.')
    )}</p>${p.lcdDim ? `<p>${esc(t('La lumière est réglable : si tu l’as baissée, le texte est aussi moins visible. Monte-la avec le curseur « Lumière ».'))}</p>` : ''}</details>`;
    html += `<div class="insp-row"><button id="insp-menus2" class="primary">🧭 ${esc(t('Faire un menu sur cet écran'))}</button></div>`;
    const anims: [string, string][] = [['', t('(aucune)')], ...state.lcdAnims.map((a): [string, string] => [a.id, a.name])];
    html += `<label>${esc(t('Animation'))} ${select(anims, p.anim ?? '', 'insp-anim')}</label><button id="insp-wizard">🧩 ${esc(t('Modèles d’écran…'))}</button><button id="insp-anim-edit">${esc(t('Créer ou modifier les animations…'))}</button>`;
  }
  if (['lcd', 'oled', 'tft'].includes(p.type)) html += `<button id="insp-pages">🖼 ${esc(t('Éditeur de page…'))}</button>`;
  if (['lcd', 'oled', 'tft'].includes(p.type)) html += `<button id="insp-menus">🧭 ${esc(t('Éditeur de menus…'))}</button>`;
  if (p.type === 'sd') html += `<button id="insp-sdfiles">📂 ${esc(t('Voir les fichiers de la carte…'))}</button>`;
  if (p.type === 'oled' || p.type === 'tft') html += `<button id="insp-wizard">🧩 ${esc(t('Modèles d’écran…'))}</button>`;
  if (screenKind(p)) html += `<button id="insp-write" class="primary">✏ ${esc(t('Écrire sur l’écran'))}</button> <button id="insp-swap">🔁 ${esc(t('Changer d’écran'))}</button><div class="hint">${esc(t('Ou double-clic sur l’écran du montage.'))}</div>`;
  if (isSeg(p)) html += `<button id="insp-segs" class="primary">✏ ${esc(t('Dessiner avec les segments'))}</button><div class="hint">${esc(t('Ou double-clic sur l’afficheur du montage.'))}</div>`;
  if (p.type === 'oled') {
    html += `<label title="${esc(t('Les écrans de 1,3 pouce utilisent souvent le SH1106 : avec le mauvais choix, l’image est décalée ou brouillée.'))}">${esc(t('Puce'))} ${select([['ssd1306', 'SSD1306 (0,96")'], ['sh1106', 'SH1106 (1,3")'], ['st7567', t('ST7567 (LCD graphique GM12864-59N)')]], p.oledChip ?? 'ssd1306', 'insp-oled-chip')}</label>`;
    if (!p.oledChip) html += `<label>${esc(t('Écran'))} ${select([['64', '128×64'], ['32', '128×32']], String(p.oledRows ?? 64), 'insp-oled-rows')}</label>`;
  }
  if ((p.type === 'lcd' && p.lcdBus !== 'parallele') || (p.type === 'oled' && !p.oledChip))
    html += `<label title="${esc(t('Le code utilise la bibliothèque que tout le monde utilise (LiquidCrystal I2C ou Adafruit SSD1306) au lieu du pilote intégré. Il faut l’installer dans le gestionnaire de bibliothèques.'))}"><input type="checkbox" id="insp-official"${p.officialLib ? ' checked' : ''}> ${esc(t('code avec la bibliothèque officielle'))}</label>`;
  if (p.type === 'tft') {
    html += `<label>${esc(t('Modèle'))} ${select([['', 'ILI9341 240×320'], ['st7735', '1,8" 128×160 (ST7735)'], ['st7789', '2,0" 240×320 (ST7789, GMT020-02)']], p.tftChip ?? '', 'insp-tft-chip')}</label>`;
    const fix: [string, keyof CPart, string][] = [['swap', 'tftSwap', 'le rouge et le bleu sont échangés'], ['neg', 'tftNeg', 'les couleurs sont en négatif'], ['slow', 'tftSlow', 'des points ou des morceaux d’image faux (fils longs) : envoi plus lent'], ...(p.tftChip === 'st7735' ? [['shift', 'tftShift', 'l’image est décalée, avec un bord brouillé'] as [string, keyof CPart, string]] : [])];
    html += `<details class="fiche"${fix.some(([, k]) => p[k]) ? ' open' : ''}><summary>${esc(t('Sur le vrai écran, l’image est bizarre ?'))}</summary><div class="hint">${esc(t('Ces écrans existent en plusieurs versions. Coche ce que tu vois, puis téléverse de nouveau.'))}</div>${fix.map(([, k, l]) => `<label><input type="checkbox" data-tftfix="${k}"${p[k] ? ' checked' : ''}> ${esc(t(l))}</label>`).join('')}</details>`;
  }
  if (canTune(p)) html += `<button id="insp-tune">${esc(t('Régler le vrai écran…'))}</button><button id="insp-photo">${esc(t('Mettre une photo…'))}</button>`;
  if (p.type === 'tft') html += `<button id="insp-fix">🩺 ${esc(t('Rien ne s’affiche sur la vraie carte ?'))}</button>`;
  if (p.type === 'tft') html += `<label title="${esc(t('La carte retient ce qui est affiché et ne redessine que ce qui change : plus de clignotement. Prend un peu de mémoire (environ 550 octets sur une Uno).'))}"><input type="checkbox" id="insp-fast"${p.fast ? ' checked' : ''}> ⚡ ${esc(t('écran rapide'))}</label>`;
  if (['lcd', 'oled'].includes(p.type) && i2cOf(p) !== null && !p.officialLib)
    html += `<label title="${esc(t('Bus I2C rapide, et seuls les morceaux d’image qui changent sont envoyés. À décocher si le vrai écran affiche n’importe quoi.'))}"><input type="checkbox" id="insp-fast"${p.fast ? ' checked' : ''}> ⚡ ${esc(t('écran rapide'))}</label>`;
  if (p.type === 'oled' || ['tm1637', 'ht16k33', 'max7219'].includes(p.type)) {
    const max = p.type === 'oled' ? 100 : 7;
    const v = p.bright ?? max;
    html += `<label title="${esc(t('Luminosité au démarrage du programme. Le bloc « luminosité » peut encore la changer pendant le programme.'))}">☀ ${esc(t('Luminosité'))} <input type="range" id="insp-bright" min="${p.type === 'oled' ? 5 : 0}" max="${max}" step="${p.type === 'oled' ? 5 : 1}" value="${v}"> <span id="insp-bright-v">${v}${p.type === 'oled' ? ' %' : ' / 7'}</span></label>`;
  }
  if ((p.type === 'lcd' && p.lcdBus !== 'parallele') || p.type === 'oled') {
    // the address printed on the module, or found with an I2C scanner: the screen stays blank with the wrong one
    const addrs = screenAddresses(p).map((a): [string, string] => [String(a), '0x' + a.toString(16).toUpperCase()]);
    html += `<button id="insp-fix">🩺 ${esc(t('Rien ne s’affiche sur la vraie carte ?'))}</button><label title="${esc(t('Si l’écran reste vide sur la vraie carte, essaie l’autre adresse.'))}">${esc(t('Adresse I2C'))} ${select(addrs, String(p.i2cAddr ?? Number(addrs[0][0])), 'insp-i2c')}</label>`;
  }
  if (p.type === 'ht16k33' || p.type === 'pca9685') {
    const addrs = screenAddresses(p).map((a): [string, string] => [String(a), '0x' + a.toString(16).toUpperCase()]);
    html += `<label title="${esc(t(p.type === 'pca9685' ? '0x40 sur une carte neuve. Les ponts à souder A0 à A5 changent l’adresse : utile pour en mettre plusieurs.' : '0x70 sur un module neuf. Les ponts à souder A0, A1, A2 au dos changent l’adresse : utile pour en mettre plusieurs.'))}">${esc(t('Adresse I2C'))} ${select(addrs, String(i2cOf(p)), 'insp-i2c')}</label>`;
  }
  if (p.type === 'custom') html += `<button id="insp-custom">${t('Modifier nom, couleur, broches…')}</button>`;
  if (p.type === 'strip') {
    html += `<label>${esc(t('Forme'))} ${select([['8', t('ruban 8 LEDs')], ['16', t('ruban 16 LEDs')], ['30', t('ruban 30 LEDs')], ['m8', t('matrice 8×8 (écran)')], ['m16', t('matrice 16×8 (écran)')]], p.cols ? 'm' + p.cols : String(p.count ?? 8), 'insp-count')}</label>`;
    html += `<button id="insp-fx" class="primary">✨ ${esc(t('Effets tout prêts'))}</button>`;
    if (p.cols) html += `<label title="${esc(t('Beaucoup de matrices sont câblées en serpent : une ligne dans un sens, la suivante dans l’autre.'))}"><input type="checkbox" id="insp-zig"${p.zigzag ? ' checked' : ''}> ${esc(t('câblage en zigzag'))}</label>`;
  }
  if (p.type === 'resistor') {
    html += `<button id="insp-rot" title="Mettre la résistance debout ou à plat">⟳ Tourner</button>`;
    // standard values (series E12) and any other value typed in ohms, kilohms or megohms
    const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
    const serie: number[] = [];
    for (let d = 1; d <= 100000; d *= 10) for (const v of E12) if (v * d <= 1000000) serie.push(Math.round(v * d));
    if (p.value && !serie.includes(p.value)) serie.push(p.value);
    serie.sort((a, b) => a - b);
    html += `<label>${esc(t('Valeur'))} ${select(serie.map((v) => [String(v), fmtOhms(v)] as [string, string]), String(p.value ?? 220), 'insp-value')}</label>`;
    html += `<div class="insp-row"><label>${esc(t('Autre valeur'))} <input id="insp-value-custom" type="number" min="0.1" step="any" style="width:80px"> <select id="insp-value-unit"><option value="1">Ω</option><option value="1000">kΩ</option><option value="1000000">MΩ</option></select></label><button id="insp-value-apply">${esc(t('Appliquer'))}</button></div>`;
  }
  if (p.type === 'led' || p.type === 'button' || p.type === 'buzzer' || p.type === 'pot' || p.type === 'servo') {
    const list = p.type === 'pot' ? analogPins() : digitalPins();
    const cur = currentPin(p) ?? (p.type === 'pot' ? A : undefined);
    html += `<label>Broche ${select(pinOptions(list), String(cur ?? ''), 'insp-pin')}</label><button id="insp-wire">Câbler sur cette broche</button>`;
  }
  if (p.type === 'display') {
    const d = analysis.sim.displays.find((x) => x.id === p.id) ?? { data: A + 1, clock: A + 2, latch: A + 3 };
    html += `<label>Données ${select(pinOptions(digitalPins()), String(d.data), 'insp-d')}</label><label>Horloge ${select(pinOptions(digitalPins()), String(d.clock), 'insp-c')}</label><label>Verrou ${select(pinOptions(digitalPins()), String(d.latch), 'insp-l')}</label><button id="insp-wire">Câbler</button>`;
  }
  if (!['lcd', 'breadboard', 'resistor'].includes(p.type)) {
    // « Où brancher ? » : the pins of the board that no part uses yet
    const used = ed.usedPins(p);
    const free = boardPins().filter((n) => !used.has(n)).map((n) => pinName(n));
    html += `<div class="insp-free">${esc(t('Broches libres sur la carte'))} : ${free.length ? esc(free.slice(0, 16).join(', ')) + (free.length > 16 ? '…' : '') : esc(t('aucune'))}</div>`;
    const suggested = suggestPin(p, used);
    if (suggested !== undefined) html += `<div class="insp-free">${esc(t('Broche conseillée'))} : <b>${esc(pinName(suggested))}</b> <button id="insp-suggest" data-pin="${suggested}">${esc(t('Brancher là'))}</button></div>`;
  }
  // « Comment câbler ? » : each pin, where it is now, where it must go
  const guide = wiringGuide(ed.circuit, p);
  if (guide.length) {
    html += `<details class="wiring" open><summary>${esc(t('Câblage broche par broche'))}</summary><table>${guide
      .map((g) => `<tr class="${g.ok ? 'ok' : 'ko'}"><td><b>${esc(g.pin)}</b></td><td>→ ${esc(t(g.need))}</td><td>${g.ok ? '✓' : '✕'} ${esc(g.now)}</td></tr>`)
      .join('')}</table></details>`;
  }
  if (ideasFor(p.type).length) html += `<button id="insp-ideas">💡 ${esc(t('Idées de code'))}</button>`;
  html += `<button id="insp-del" class="danger">Supprimer</button></div>`;
  box.innerHTML = html;
  document.getElementById('insp-cal')?.addEventListener('click', () => calibrateDialog(p.id));
  document.getElementById('insp-datasheet')?.addEventListener('click', () => {
    if (fiche) vscode.postMessage({ type: 'openExternal', url: datasheetUrl(fiche) });
  });
  document.getElementById('insp-suggest')?.addEventListener('click', (e) => {
    ed.rewire(p, Number((e.currentTarget as HTMLElement).dataset.pin));
    ed.select({ part: p.id });
  });
  document.getElementById('insp-anim')?.addEventListener('change', (e) => {
    p.anim = (e.target as HTMLSelectElement).value || undefined;
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-anim-edit')?.addEventListener('click', () => lcdAnimDialog());
  document.getElementById('insp-wizard')?.addEventListener('click', () => screenWizard(p.id));
  document.getElementById('insp-menus')?.addEventListener('click', () => menuEditor());
  document.getElementById('insp-sdfiles')?.addEventListener('click', () => sdFilesDialog());
  document.getElementById('insp-pages')?.addEventListener('click', () => pageEditor());
  document.getElementById('insp-lcdbus')?.addEventListener('change', (e) => {
    p.lcdBus = (e.target as HTMLSelectElement).value === 'parallele' ? 'parallele' : undefined;
    ed.applyAttrs(p);
    ed.rewire(p);
    ed.select({ part: p.id });
  });
  document.getElementById('insp-oled-chip')?.addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value, lcd = p.oledChip === 'st7567';
    const chip = v === 'ssd1306' ? undefined : (v as 'sh1106' | 'st7567');
    // these two are always 128×64; the graphic LCD has its own address and its own picture
    ed.patchPart(p, { oledChip: chip, ...(chip ? { oledRows: undefined, officialLib: undefined } : {}), ...((v === 'st7567') !== lcd ? { i2cAddr: lcd ? undefined : 0x3f } : {}) });
    refreshCode();
    ed.select({ part: p.id });
  });
  document.getElementById('insp-tft-chip')?.addEventListener('change', (e) => {
    const chip = ((e.target as HTMLSelectElement).value || undefined) as CPart['tftChip'];
    ed.patchPart(p, { tftChip: chip, tftSwap: undefined, tftNeg: undefined, tftShift: undefined, tftSlow: undefined, off: undefined });
    ed.rewire(p); // not the same pins on every model
    ed.select({ part: p.id });
  });
  $('#inspector').querySelectorAll<HTMLInputElement>('[data-tftfix]').forEach((c) => (c.onchange = () => {
    (p as any)[c.dataset.tftfix!] = c.checked || undefined;
    ed.onChange();
    refreshCode();
  }));
  document.getElementById('insp-fx')?.addEventListener('click', () => effects(p));
  document.getElementById('insp-segs')?.addEventListener('click', () => drawSegments(p));
  document.getElementById('insp-anode')?.addEventListener('change', (e) => {
    p.anode = (e.target as HTMLSelectElement).value === 'anode' ? true : undefined;
    if (p.type === 'seg7') ed.rewire(p);
    ed.onChange();
    refreshCode();
    ed.select({ part: p.id });
  });
  document.getElementById('insp-points')?.addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value, six = v === '6';
    p.points = v === 'p' ? true : undefined;
    if (six === (p.digits === 6)) ed.applyAttrs(p), ed.onChange();
    else ed.patchPart(p, { digits: six ? 6 : undefined }), ed.select({ part: p.id });
    refreshCode();
  });
  document.getElementById('insp-feed')?.addEventListener('click', () => {
    for (const x of ed.circuit.parts.slice()) if (['servo', 'strip', 'stepper', 'pca9685'].includes(x.type) && !fedApart(ed.circuit).has(x.id)) ed.feedFrom(x, p);
    ed.select({ part: p.id });
  });
  document.getElementById('insp-servo360')?.addEventListener('change', (e) => {
    p.servo360 = (e.target as HTMLInputElement).checked || undefined;
    ed.onChange();
    ws.refreshToolboxSelection();
  });
  document.getElementById('insp-lcd-mkdim')?.addEventListener('click', () => {
    p.lcdBus = 'parallele';
    p.lcdDim = true;
    ed.applyAttrs(p);
    ed.rewire(p);
    ed.onChange();
    refreshCode();
    ed.select({ part: p.id });
    setStatus(t('Écran en 16 broches, lumière réglable : utilise le curseur ou le bloc « lumière de l’écran »'), 'ok');
  });
  document.getElementById('insp-lcdcontrast')?.addEventListener('change', (e) => {
    p.lcdContrast = (e.target as HTMLInputElement).checked || undefined;
    ed.rewire(p);
    ed.onChange();
    refreshCode();
    ed.select({ part: p.id });
  });
  document.getElementById('insp-lcdcontrast-v')?.addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    p.contrast = v === 70 ? undefined : v;
    $('#insp-lcdcontrast-t').textContent = v + ' %';
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-lcdlum')?.addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    p.bright = v === 100 ? undefined : v;
    $('#insp-lcdlum-v').textContent = v + ' %';
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-menus2')?.addEventListener('click', () => document.getElementById('insp-menus')?.click());
  document.getElementById('insp-lcddim')?.addEventListener('change', (e) => {
    p.lcdDim = (e.target as HTMLInputElement).checked || undefined;
    ed.rewire(p);
    ed.onChange();
    refreshCode();
    ed.select({ part: p.id });
  });
  document.getElementById('insp-fast')?.addEventListener('change', (e) => {
    p.fast = (e.target as HTMLInputElement).checked || undefined;
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-official')?.addEventListener('change', (e) => {
    p.officialLib = (e.target as HTMLInputElement).checked || undefined;
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-bright')?.addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    const max = p.type === 'oled' ? 100 : 7;
    p.bright = v === max ? undefined : v; // au maximum : rien à ajouter au programme
    document.getElementById('insp-bright-v')!.textContent = `${v}${p.type === 'oled' ? ' %' : ' / 7'}`;
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-write')?.addEventListener('click', () => writeOnScreen(p));
  document.getElementById('insp-swap')?.addEventListener('click', () => swapDialog(p));
  document.getElementById('insp-pfix')?.addEventListener('click', () => partFixDialog(p));
  document.getElementById('insp-tune')?.addEventListener('click', () => tuneScreen(p));
  document.getElementById('insp-photo')?.addEventListener('click', () => photoToScreen(undefined, p.id));
  document.getElementById('insp-fix')?.addEventListener('click', () => (p.type === 'tft' ? tftFixDialog(p) : screenFixDialog()));
  document.getElementById('insp-i2c')?.addEventListener('change', (e) => {
    p.i2cAddr = Number((e.target as HTMLSelectElement).value);
    ed.onChange();
    refreshCode();
  });
  document.getElementById('insp-oled-rows')?.addEventListener('change', (e) => {
    p.oledRows = Number((e.target as HTMLSelectElement).value) === 32 ? 32 : 64;
    ed.onChange();
    refreshCode();
  });
  const nameInput = document.getElementById('insp-name') as HTMLInputElement;
  nameInput.onchange = () => {
    p.name = nameInput.value.trim() || undefined;
    ed.onChange();
    ed.select({ part: p.id });
  };
  const color = document.getElementById('insp-color') as HTMLSelectElement | null;
  if (color) color.onchange = () => { p.color = color.value; ed.applyAttrs(p); ed.onChange(); ed.select({ part: p.id }); };
  const curveBtn = document.getElementById('insp-curve');
  if (curveBtn) curveBtn.onclick = () => curveDialog(partLabel(ed.circuit, p), sensorRanges(p), p, () => {
    ed.onChange();
    ed.syncSensor(p.id);
    ed.select({ part: p.id });
    setStatus(p.curves ? t('Le capteur suivra cette courbe pendant la simulation') : t('Courbe enlevée'), 'ok');
  });
  const noise = document.getElementById('insp-noise') as HTMLSelectElement | null;
  if (noise) noise.onchange = () => {
    p.noise = Number(noise.value);
    ed.onChange();
    ed.select({ part: p.id });
  };
  document.getElementById('insp-toggle')?.addEventListener('change', (e) => {
    p.toggle = (e.target as HTMLInputElement).checked || undefined;
    ed.onChange();
  });
  const bounce = document.getElementById('insp-bounce') as HTMLInputElement | null;
  if (bounce) bounce.onchange = () => {
    p.bounce = bounce.checked;
    ed.onChange();
    ed.select({ part: p.id });
  };
  const cust = document.getElementById('insp-custom');
  if (cust) cust.onclick = () => customDialog(p);
  document.getElementById('insp-zig')?.addEventListener('change', (e) => {
    p.zigzag = (e.target as HTMLInputElement).checked || undefined;
    ed.elementFor(p.id).setAttribute('zigzag', p.zigzag ? '1' : '0');
    ed.onChange();
    refreshCode();
  });
  const cnt = document.getElementById('insp-count') as HTMLSelectElement | null;
  if (cnt) cnt.onchange = () => {
    const m = /^m(\d+)$/.exec(cnt.value);
    p.cols = m ? Number(m[1]) : undefined;
    p.count = m ? Number(m[1]) * 8 : Number(cnt.value);
    const el = ed.elementFor(p.id);
    el.setAttribute('count', String(p.count));
    p.cols ? el.setAttribute('cols', String(p.cols)) : el.removeAttribute('cols');
    ed.onChange();
    ed.refresh();
    ed.select({ part: p.id });
  };
  const rot = document.getElementById('insp-rot');
  if (rot) rot.onclick = () => {
    p.rot = p.rot === 90 ? 0 : 90;
    const el = ed.elementFor(p.id);
    if (!p.rot) el.style.transform = '';
    ed.onChange();
    ed.refresh();
    ed.select({ part: p.id });
  };
  const value = document.getElementById('insp-value') as HTMLSelectElement | null;
  const setOhms = (ohms: number) => {
    if (!(ohms > 0)) return;
    p.value = Math.max(1, Math.round(ohms));
    ed.applyAttrs(p);
    ed.onChange();
    ed.select({ part: p.id });
  };
  if (value) value.onchange = () => setOhms(Number(value.value));
  document.getElementById('insp-value-apply')?.addEventListener('click', () => {
    const n = Number((document.getElementById('insp-value-custom') as HTMLInputElement).value);
    const unit = Number((document.getElementById('insp-value-unit') as HTMLSelectElement).value);
    setOhms(n * unit);
  });
  const wire = document.getElementById('insp-wire');
  if (wire) {
    wire.onclick = () => {
      if (p.type === 'display') {
        const g = (id: string) => Number((document.getElementById(id) as HTMLSelectElement).value);
        ed.rewire(p, g('insp-d'), { clock: g('insp-c'), latch: g('insp-l') });
      } else {
        const v = (document.getElementById('insp-pin') as HTMLSelectElement).value;
        ed.rewire(p, v ? Number(v) : undefined);
      }
      ed.select({ part: p.id });
    };
  }
  $('#insp-del').onclick = () => ed.removePart(p);
  const ideasBtn = document.getElementById('insp-ideas');
  if (ideasBtn) ideasBtn.onclick = () => showIdeas(p);
};

/* ---------------- Adding parts ---------------- */
const autowire = $<HTMLInputElement>('#autowire');
autowire.onchange = () => (ed.autoWire = autowire.checked);
document.querySelectorAll<HTMLButtonElement>('#circuit-bar [data-add]').forEach((btn) => {
  btn.onclick = () => {
    if (runner) stopSim();
    ed.addFunction(btn.dataset.add as PartType);
  };
});

/** Make (or change) a module of your own: name, colour, pins. */
function customDialog(part?: CPart) {
  const box = document.createElement('div');
  box.id = 'custom-dlg';
  const c = part?.custom ?? { label: 'Mon module', color: '#3a6ea5', pins: ['VCC', 'GND', 'OUT'] };
  box.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>${t(part ? 'Modifier le composant' : 'Nouveau composant')}</b><button id="cd-close">${t('Annuler')}</button></div>
    <label>${t('Nom')} <input id="cd-name" maxlength="30" value="${esc(c.label)}"></label>
    <label>${t('Couleur')} <input id="cd-color" type="color" value="${esc(c.color)}"></label>
    <label>${t('Broches (séparées par des virgules)')} <input id="cd-pins" size="40" value="${esc(c.pins.join(', '))}"></label>
    <p class="hint">${t('Il apparaîtra dans le montage, le schéma et la liste du matériel. La simulation ne sait pas ce qu’il fait : programme-le avec des blocs « code C++ ».')}</p>
    <div class="insp-row"><button id="cd-ok" class="primary">${t(part ? 'Enregistrer' : 'Ajouter')}</button></div></div>`;
  document.body.appendChild(box);
  const val = (id: string) => (box.querySelector('#' + id) as HTMLInputElement).value;
  box.querySelector<HTMLButtonElement>('#cd-close')!.onclick = () => box.remove();
  box.querySelector<HTMLButtonElement>('#cd-ok')!.onclick = () => {
    const pins = [...new Set(val('cd-pins').split(',').map((x) => x.trim().replace(/[^\w+\-.]/g, '')).filter(Boolean))].slice(0, 16);
    const custom = { label: val('cd-name').trim() || 'Module', color: val('cd-color'), pins: pins.length ? pins : ['OUT'] };
    box.remove();
    if (part) {
      part.custom = custom;
      ed.applyAttrs(part);
      ed.circuit.wires = ed.circuit.wires.filter((w) => ![w.a, w.b].some((r) => r.startsWith(part.id + ':') && !custom.pins.includes(r.split(':')[1])));
      ed.onChange();
      ed.refresh();
      ed.select({ part: part.id });
    } else ed.addFunction('custom', undefined, undefined, false, { custom });
  };
}

/** Models of the same part that have their own line in the list. */
const PALETTE: Record<string, Partial<CPart> & { type: PartType }> = {
  lcd4: { type: 'lcd', rows: 4 }, lcdp: { type: 'lcd', lcdBus: 'parallele' }, gm12864: { type: 'oled', oledChip: 'st7567', i2cAddr: 0x3f },
  tft18: { type: 'tft', tftChip: 'st7735' }, tft20: { type: 'tft', tftChip: 'st7789' }, tm6: { type: 'tm1637', digits: 6 },
};
const addMore = $<HTMLSelectElement>('#add-more');
addMore.onchange = () => {
  const v = addMore.value;
  addMore.value = '';
  if (!v) return;
  if (runner) stopSim();
  if (v === 'custom') customDialog();
  else {
    const { type, ...extra } = PALETTE[v] ?? { type: v as PartType };
    ed.addFunction(type, undefined, undefined, ed.autoWire, extra);
  }
};
$('#open-drawings').onclick = () => openDrawings(drawingsChanged, insertDrawing);

/* ---------------- Animations for the LCD text screen ---------------- */
/** A ready-made animation, as frames the user can then change (text and drawn cells). */
function lcdAnimTemplate(id: string): LcdAnim | null {
  const name = LCD_ANIM_TEMPLATES.find(([x]) => x === id)?.[1];
  if (!name) return null;
  return { id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: t(name), frames: lcdTemplateFrames(id) };
}
function lcdAnimDialog() {
  document.getElementById('lcd-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'lcd-dlg';
  document.body.appendChild(box);
  let cur: LcdAnim | null = state.lcdAnims[0] ?? null;
  let timer: number | undefined;
  let frame = 0;
  let sel = 0; // image being drawn on
  let tool: 'pen' | 'eraser' = 'pen';
  const changed = () => {
    scheduleSave();
    refreshCode();
    ws.refreshToolboxSelection();
  };
  const screen = (f: { l1: string; l2: string } | undefined) => {
    const pad = (x: string) => (x ?? '').padEnd(16).slice(0, 16).replace(/ /g, '&nbsp;');
    return f ? `<div>${pad(f.l1)}</div><div>${pad(f.l2)}</div>` : '<div>&nbsp;</div><div>&nbsp;</div>';
  };
  const paint = () => {
    const cv = box.querySelector<HTMLCanvasElement>('#lcd-cv');
    if (cv && cur) paintFrame(cv.getContext('2d')!, cur.frames[frame % Math.max(1, cur.frames.length)], 8);
  };
  const hist = new History<string>(
    () => JSON.stringify({ anims: state.lcdAnims, cur: cur?.id, sel }),
    (v) => {
      const o = JSON.parse(v);
      state.lcdAnims = o.anims;
      cur = state.lcdAnims.find((x) => x.id === o.cur) ?? state.lcdAnims[0] ?? null;
      sel = o.sel ?? 0;
      stop();
      changed();
      render();
    },
  );
  const render = () => {
    const a = cur;
    box.innerHTML = `<div class="dr-panel ed3 lcd-panel">${edHead(esc(t('Animations pour l’écran LCD')), esc(t('Chaque image affiche 2 lignes de 16 lettres pendant le temps choisi.')), `<button data-a="gomenus" title="${esc(t('Créer un menu de navigation sur cet écran'))}">🧭 ${esc(t('Menus'))}</button><button data-a="gopages" title="${esc(t('Placer textes, valeurs et barres sur l’écran'))}">🖼 ${esc(t('Page'))}</button>`)}
      <div class="ps3">
        ${toolColumn([{ id: 'pen', icon: '✏', label: t('Crayon : allumer') }, { id: 'eraser', icon: '⌫', label: t('Gomme : éteindre') }], tool)}
        <div class="ps3-stage">
        ${a ? `<div class="ed3-opts"><b>${esc(t('Image'))} ${sel + 1} / ${a.frames.length}</b>
            <button data-a="clearpx" title="${esc(t('Enlève les pixels dessinés de cette image'))}">${esc(t('Effacer le dessin'))}</button>
            <select data-a="tpl"><option value="">${esc(t('Modèle…'))}</option><option value="menu">${esc(t('Menu à 2 choix'))}</option><option value="title">${esc(t('Titre centré'))}</option><option value="bar">${esc(t('Barre de chargement'))}</option><option value="heart">${esc(t('Cœur'))}</option><option value="arrow">${esc(t('Flèches'))}</option></select>
            <span id="lcd-count" class="hint"></span></div>
          <canvas id="lcd-cv" width="640" height="128" class="lcd-cv"></canvas>
          <span class="hint">${esc(t('Clic gauche : dessiner avec l’outil choisi · clic droit : éteindre. Les lettres tapées sont dessinées aussi : tu peux les modifier pixel par pixel. 8 cases dessinées différentes au plus par image.'))}</span>
          <table class="lcd-frames"><tr><th>#</th><th>${esc(t('Ligne 1'))}</th><th>${esc(t('Ligne 2'))}</th><th>${esc(t('Durée'))}</th><th></th></tr>
          ${a.frames.map((f, i) => `<tr class="${i === sel ? 'lcd-sel' : ''}"><td><button data-a="sel" data-f="${i}" title="Dessiner sur cette image">${i + 1}</button></td>
            <td><input data-f="${i}" data-k="l1" maxlength="16" value="${esc(f.l1)}"></td>
            <td><input data-f="${i}" data-k="l2" maxlength="16" value="${esc(f.l2)}"></td>
            <td><input data-f="${i}" data-k="ms" type="number" min="20" step="50" value="${f.ms}"> ms <button data-a="msall" data-f="${i}" title="${esc(t('Mettre cette durée sur toutes les images'))}">⇅</button></td>
            <td><button data-a="rm" data-f="${i}" title="Supprimer cette image">✕</button></td></tr>`).join('')}
          </table>
          <div class="ed3-foot"><button data-a="add">+ ${esc(t('Ajouter une image'))}</button><button data-a="play">▶ ${esc(t('Aperçu'))}</button><button data-a="insert" class="primary" title="${esc(t('Ajouter au programme un bloc qui joue cette animation'))}">➕ ${esc(t('Ajouter au programme'))}</button></div>`
          : `<p class="hint">${esc(t('Crée une animation à droite pour commencer.'))}</p>`}
        </div>
        <div class="ps3-side">
          ${panel(t('Animations'), `<div class="ed3-list">${state.lcdAnims.map((x) => `<button data-a="pickb" data-id="${esc(x.id)}" class="${x === a ? 'on' : ''}">${esc(x.name)} <small>${x.frames.length} ${esc(t('images'))}</small></button>`).join('') || `<span class="hint">${esc(t('Aucune animation.'))}</span>`}</div>
            <div class="insp-row"><button data-a="new">+ ${esc(t('Nouvelle animation'))}</button>
            <select data-a="tplanim" title="${esc(t('Une animation toute prête, à modifier ensuite'))}"><option value="">✨ ${esc(t('Depuis un modèle…'))}</option>${LCD_ANIM_GROUPS.map(([g, l]) => `<optgroup label="${esc(t(g))}">${l.map(([id, name]) => `<option value="${id}">${esc(t(name))}</option>`).join('')}</optgroup>`).join('')}</select></div>`)}
          ${a ? panel(t('Propriétés'), `<div class="insp-row"><label>${esc(t('Nom'))} <input data-a="name" maxlength="30" value="${esc(a.name)}"></label></div>
            <div class="insp-row"><button data-a="dup" title="${esc(t('Une copie de cette animation, pour la modifier sans toucher à l’originale'))}">⧉ ${esc(t('Dupliquer'))}</button><button data-a="del" class="danger">${esc(t('Supprimer'))}</button></div>`) : ''}
          ${panel(t('Dans les blocs'), `<span class="hint">${esc(t('« animation … sur l’écran » affiche ces images dans l’ordre. « faire défiler … » fait glisser un texte.'))}</span>`)}
        </div>
      </div>
    </div>`;
    syncUndo(box, hist);
    setupCanvas();
  };
  function setupCanvas() {
    const cv = box.querySelector<HTMLCanvasElement>('#lcd-cv');
    const f = cur?.frames[Math.min(sel, (cur?.frames.length ?? 1) - 1)];
    if (!cv || !cur || !f) return;
    sel = cur.frames.indexOf(f);
    const ctx = cv.getContext('2d')!;
    const redraw = () => {
      paintFrame(ctx, f, 8);
      ctx.strokeStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath();
      for (let c = 0; c <= 16; c++) (ctx.moveTo(c * 40 + 0.5, 0), ctx.lineTo(c * 40 + 0.5, 128));
      ctx.moveTo(0, 64.5);
      ctx.lineTo(640, 64.5);
      ctx.stroke();
      const n = uniqueCells(f).length;
      const info = box.querySelector<HTMLElement>('#lcd-count');
      if (info) {
        info.textContent = `${t('Cases dessinées')} : ${n} / ${MAX_CELLS}` + (n > MAX_CELLS ? ' ⚠ ' + t('trop : les dernières ne seront pas affichées') : '');
        info.style.color = n > MAX_CELLS ? '#e55' : '';
      }
    };
    redraw();
    let paint: boolean | null = null;
    const put = (e: PointerEvent, on: boolean) => {
      const r = cv.getBoundingClientRect();
      const px = Math.floor(((e.clientX - r.left) / r.width) * 80);
      const py = Math.floor(((e.clientY - r.top) / r.height) * 16);
      if (px < 0 || py < 0 || px > 79 || py > 15) return;
      const cell = Math.floor(py / 8) * 16 + Math.floor(px / 5);
      f.px ??= {};
      if (!f.px[cell]) {
        f.px[cell] = [...cellBits(f, cell)]; // starts from the letter that was there
        const key = cell >> 4 ? 'l2' : 'l1';
        const s = (f[key] ?? '').padEnd(16);
        f[key] = (s.slice(0, cell & 15) + ' ' + s.slice(( cell & 15) + 1)).trimEnd();
        const inp = box.querySelector<HTMLInputElement>(`[data-f="${sel}"][data-k="${key}"]`);
        if (inp) inp.value = f[key];
      }
      const bit = 1 << (4 - (px % 5));
      const row = py % 8;
      f.px[cell][row] = on ? f.px[cell][row] | bit : f.px[cell][row] & ~bit;
      redraw();
    };
    cv.oncontextmenu = (e) => e.preventDefault();
    cv.onpointerdown = (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      hist.push();
      paint = e.button !== 2 && tool === 'pen';
      put(e, paint);
    };
    cv.onpointermove = (e) => paint !== null && put(e, paint);
    cv.onpointerup = () => {
      if (paint === null) return;
      paint = null;
      changed();
    };
  }
  const stop = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
  };
  const closeDlg = () => {
    stop();
    box.remove();
  };
  box.onclick = (e) => {
    if (e.target === box) return closeDlg();
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a],[data-ed],[data-tool]');
    if (!el) return;
    if (el.dataset.ed === 'close') return closeDlg();
    if (el.dataset.ed === 'undo') return hist.undo();
    if (el.dataset.ed === 'redo') return hist.redo();
    if (el.dataset.tool) {
      tool = el.dataset.tool === 'eraser' ? 'eraser' : 'pen';
      return render();
    }
    const act = el.dataset.a;
    if (act === 'pickb') {
      cur = state.lcdAnims.find((x) => x.id === el.dataset.id) ?? cur;
      sel = 0;
      stop();
      return render();
    }
    if (['clearpx', 'new', 'dup', 'del', 'add', 'rm', 'msall'].includes(act ?? '')) hist.push();
    if (act === 'sel') {
      sel = Number(el.dataset.f) || 0;
      stop();
      render();
      return;
    }
    if (act === 'clearpx' && cur?.frames[sel]) delete cur.frames[sel].px;
    else if (act === 'new') {
      const x: LcdAnim = { id: 'l' + Date.now().toString(36), name: t('Animation') + ' ' + (state.lcdAnims.length + 1), frames: [{ l1: 'Bonjour !', l2: '', ms: 500 }, { l1: '', l2: 'Bonjour !', ms: 500 }] };
      state.lcdAnims.push(x);
      cur = x;
    } else if (act === 'dup' && cur) {
      const x: LcdAnim = JSON.parse(JSON.stringify(cur));
      x.id = 'l' + Date.now().toString(36);
      x.name = (cur.name + ' ' + t('(copie)')).slice(0, 30);
      state.lcdAnims.push(x);
      cur = x;
      sel = 0;
    } else if (act === 'del' && cur) {
      state.lcdAnims = state.lcdAnims.filter((x) => x !== cur);
      cur = state.lcdAnims[0] ?? null;
    } else if (act === 'add' && cur) cur.frames.push({ l1: '', l2: '', ms: 500 });
    else if (act === 'rm' && cur) cur.frames.splice(Number(el.dataset.f), 1);
    else if (act === 'gomenus' || act === 'gopages') {
      stop();
      box.remove();
      if (act === 'gomenus') menuEditor();
      else pageEditor();
      return;
    } else if (act === 'msall' && cur) {
      const ms = cur.frames[Number(el.dataset.f)]?.ms ?? 500;
      for (const f of cur.frames) f.ms = ms;
      setStatus(t('Durée appliquée à toutes les images') + ` : ${ms} ms`, 'ok');
    }
    else if (act === 'insert' && cur) {
      const lcd = screenPart('lcd');
      addToProgram({ type: 'comp_lcd_anim', fields: { PART: lcd.id, DRAWING: cur.id } }, 'LOOP');
      setStatus(`« ${cur.name} » ajoutée au programme (dans « répéter indéfiniment »)`, 'ok');
    } else if (act === 'play' && cur) {
      stop();
      frame = 0;
      paint();
      timer = window.setInterval(() => {
        frame++;
        paint();
      }, Math.max(20, cur!.frames[frame % cur!.frames.length]?.ms ?? 500));
      changed();
      return;
    } else return;
    stop();
    changed();
    render();
  };
  box.onchange = (e) => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    if (el.dataset.a === 'tplanim' || el.dataset.a === 'tpl' || el.dataset.a === 'name' || el.dataset.f !== undefined) hist.push();
    if (el.dataset.a === 'tplanim') {
      const made = lcdAnimTemplate(el.value);
      if (made) {
        state.lcdAnims.push(made);
        cur = made;
        sel = 0;
      }
    } else if (el.dataset.a === 'tpl') {
      const f = cur?.frames[sel];
      if (f && el.value) {
        const T: Record<string, [string, string]> = { menu: ['> Jouer', '  Réglages'], title: ['    Bonjour !', '  ' + t('Appuie sur OK')], bar: [t('Chargement'), '████████'], heart: ['', ''], arrow: ['← →  ↑ ↓', ''] };
        const [a1, a2] = T[el.value];
        f.l1 = a1.slice(0, 16);
        f.l2 = a2.slice(0, 16);
        delete f.px;
        if (el.value === 'bar') {
          f.l2 = '';
          f.px = {};
          for (let c = 0; c < 8; c++) f.px[16 + c] = Array(8).fill(0x1f);
        } else if (el.value === 'heart') {
          const heart = [0, 0x0a, 0x1f, 0x1f, 0x0e, 0x04, 0, 0];
          f.px = { 7: heart, 8: heart.map((v) => v) };
          f.l1 = '';
        } else if (el.value === 'arrow') {
          f.px = { 2: [0x04, 0x08, 0x1f, 0x08, 0x04, 0, 0, 0], 5: [0x04, 0x02, 0x1f, 0x02, 0x04, 0, 0, 0], 8: [0x04, 0x0e, 0x15, 0x04, 0x04, 0x04, 0, 0], 11: [0x04, 0x04, 0x04, 0x15, 0x0e, 0x04, 0, 0] };
          f.l1 = '';
        }
      }
    } else if (el.dataset.a === 'pick') cur = state.lcdAnims.find((x) => x.id === el.value) ?? null;
    else if (el.dataset.a === 'name' && cur) cur.name = el.value.trim() || t('Animation');
    else if (el.dataset.f !== undefined && cur) {
      const f = cur.frames[Number(el.dataset.f)];
      if (!f) return;
      if (el.dataset.k === 'ms') f.ms = Math.max(20, Number(el.value) || 500);
      else (f as any)[el.dataset.k!] = el.value;
    } else return;
    stop();
    changed();
    render();
  };
  render();
  bindKeys(box, {
    undo: () => hist.undo(),
    redo: () => hist.redo(),
    close: closeDlg,
    tool: (id) => ((tool = id === 'eraser' ? 'eraser' : 'pen'), render()),
  });
}
$('#open-lcd-anims').onclick = lcdAnimDialog;
$('#open-models').onclick = () => screenWizard();
$('#open-studio').onclick = () => openStudio();
$('#open-menus').onclick = () => menuEditor();
$('#open-pages').onclick = () => pageEditor();
$('#open-sprites').onclick = () => openSpriteEditor(() => {
  scheduleSave();
  refreshCode();
  ws.refreshToolboxSelection();
});

/* ---------------- New function: a name and its parameters ---------------- */
$('#new-fn').onclick = () => askName(t('Nom de la fonction et paramètres, séparés par des virgules (ex. clignoter, pin, temps) :'), 'clignoter, pin, temps', (raw) => {
  const [name, ...params] = raw.split(',').map((x) => x.trim().replace(/[^\p{L}\p{N}_]/gu, '')).filter(Boolean);
  if (!name) return;
  const vars = params.map((pname) => ({ name: pname, id: (ws.getVariable(pname, '') ?? ws.createVariable(pname, '')).getId() }));
  const block = Blockly.serialization.blocks.append({
    type: 'procedures_defnoreturn', x: 40, y: 40,
    fields: { NAME: name },
    extraState: { params: vars.map((v) => ({ name: v.name, id: v.id })) },
  } as any, ws, { recordUndo: true });
  ws.refreshToolboxSelection();
  Blockly.common.setSelected(block as any);
  setStatus(`Fonction « ${name} » créée : remplis son corps, puis appelle-la dans « répéter indéfiniment ».`, 'ok');
});

/* ---------------- Automatic history ---------------- */
let historyDrawn: (() => void) | null = null;
let historyItems: { id: string; t: number; size: number; name?: string }[] = [];
const CHANGE_TITLE: Record<Change['what'], string> = { blocs: 'Blocs', composants: 'Composants', fils: 'Fils', dessins: 'Dessins et écrans' };
function historyDialog() {
  document.getElementById('hist-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'hist-dlg';
  const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>🕘 ${esc(t('Versions du projet'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="insp-row"><input id="hist-name" maxlength="60" style="flex:1" placeholder="${esc(`${t('Nom de la version, par exemple')} : ${t('ça marche')}, ${today}`)}" aria-label="${esc(t('Nom de la version'))}"><button data-a="keep" class="primary">${esc(t('Garder cette version'))}</button></div>
    <p class="hint">${esc(t('Les versions nommées restent jusqu’à ce que tu les supprimes. Les autres sont gardées toutes seules, au plus toutes les 10 minutes, pendant 7 jours. Revenir à une version ne perd rien : la version actuelle est gardée aussi.'))}</p>
    <div id="hist-list">${esc(t('Chargement…'))}</div></div>`;
  document.body.appendChild(box);
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') box.remove();
    if (e.key === 'Enter' && (e.target as HTMLElement).id === 'hist-name') box.querySelector<HTMLElement>('[data-a=keep]')!.click();
  };
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (e.target === box) return box.remove();
    if (!el) return;
    const id = el.dataset.id;
    if (el.dataset.a === 'close') return box.remove();
    if (el.dataset.a === 'restore') {
      vscode.postMessage({ type: 'history', op: 'restore', id, current: currentProject() });
      box.remove();
    } else if (el.dataset.a === 'keep') {
      const input = box.querySelector<HTMLInputElement>('#hist-name')!;
      vscode.postMessage({ type: 'history', op: 'keep', name: input.value.trim() || `${t('Version du')} ${new Date().toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}`, current: currentProject() });
      input.value = '';
    } else if (el.dataset.a === 'diff') {
      const open = box.querySelector(`.hist-diff[data-id="${id}"]`)!;
      if (open.innerHTML) open.innerHTML = '';
      else vscode.postMessage({ type: 'history', op: 'get', id });
    } else if (el.dataset.a === 'delete') {
      const h = historyItems.find((x) => x.id === id);
      void confirmBox(`${t('Supprimer la version')} « ${h?.name ?? ''} » ?`).then((ok) => ok && vscode.postMessage({ type: 'history', op: 'delete', id }));
    }
  };
  vscode.postMessage({ type: 'history', op: 'list' });
}
function renderHistory() {
  const host = document.getElementById('hist-list');
  if (!host) return;
  const row = (h: (typeof historyItems)[number]) => `<div class="hist-row"><span>${h.name ? `<b>🔖 ${esc(h.name)}</b><small>${esc(new Date(h.t).toLocaleString('fr-FR'))}</small>` : esc(new Date(h.t).toLocaleString('fr-FR'))}</span><button data-a="diff" data-id="${esc(h.id)}">${esc(t('Changements'))}</button><button data-a="restore" data-id="${esc(h.id)}">${esc(t('Revenir'))}</button>${h.name ? `<button data-a="delete" data-id="${esc(h.id)}" title="${esc(t('Supprimer'))}" aria-label="${esc(t('Supprimer'))}">🗑</button>` : ''}</div><div class="hist-diff" data-id="${esc(h.id)}"></div>`;
  const named = historyItems.filter((h) => h.name), auto = historyItems.filter((h) => !h.name);
  host.innerHTML = (named.length ? `<div class="section-head">${esc(t('Mes versions'))}</div>${named.map(row).join('')}` : '')
    + (auto.length ? `<div class="section-head">${esc(t('Gardées automatiquement'))}</div>${auto.map(row).join('')}` : '')
    || `<p>${esc(t('Pas encore de version : elle sera gardée au fil de tes modifications.'))}</p>`;
}
function showChanges(id: string, old: Project) {
  const host = document.querySelector(`.hist-diff[data-id="${id}"]`);
  if (!host) return;
  const list = changes(old, currentProject(), { part: (c, p) => partLabel(c, p), pin: (c, ref) => describePin(c, ref) }, (c, f) => {
    const was = state.circuit;
    state.circuit = c?.version === 2 ? c : was;
    try {
      return f();
    } finally {
      state.circuit = was;
    }
  });
  const groups = (Object.keys(CHANGE_TITLE) as Change['what'][]).map((w) => [w, list.filter((x) => x.what === w)] as const).filter(([, l]) => l.length);
  host.innerHTML = groups.length
    ? `<p class="hint">${esc(t('De cette version au projet actuel'))} :</p>` + groups.map(([w, l]) => `<b>${esc(t(CHANGE_TITLE[w]))}</b><ul>${l.slice(0, 40).map((c) => `<li class="k${'+-~↕'.indexOf(c.kind)}"><i>${c.kind}</i> ${c.before !== undefined ? `<s>${esc(c.before)}</s> → ` : ''}${esc(c.text)}${c.kind === '↕' ? ` <small>(${esc(t('déplacé'))})</small>` : ''}</li>`).join('')}${l.length > 40 ? `<li>… ${l.length - 40} ${esc(t('autres'))}</li>` : ''}</ul>`).join('')
    : `<p class="hint">${esc(t('Rien n’a changé depuis cette version (sauf peut-être la place des composants).'))}</p>`;
}
$('#history').onclick = historyDialog;

/* ---------------- Preferences: text size, contrast ---------------- */
const prefs = (() => {
  try {
    return JSON.parse(localStorage.getItem('blocs-prefs') ?? '{}') as { size?: number; zoom?: number; contrast?: boolean; simple?: boolean; tips?: boolean; pinout?: boolean; check?: boolean; glass?: boolean; motion?: number };
  } catch {
    return {};
  }
})();
function applyPrefs() {
  const size = STUDIO ? 1 : prefs.size ?? 1; // in the app, the whole window grows
  document.body.style.setProperty('--ui-zoom', String(size));
  document.body.classList.toggle('contrast', !!prefs.contrast);
  setGlass(prefs.glass !== false && !prefs.contrast);
  for (const id of ['#toolbar', '#side', '#dock', '#send-page']) (document.querySelector<HTMLElement>(id) ?? document.createElement('i')).style.zoom = String(size);
}
function savePrefs() {
  try {
    localStorage.setItem('blocs-prefs', JSON.stringify(prefs));
  } catch {
    /* storage unavailable */
  }
  applyPrefs();
}
// the setting of the animations can also come from the page « Réglages » of the app
addEventListener('storage', (e) => { if (e.key !== 'blocs-prefs') return; prefs.motion = chosen(); try { (prefs.zoom = JSON.parse(e.newValue ?? '{}').zoom), delete prefs.size; } catch { /* unreadable */ } });
function prefsDialog() {
  document.getElementById('prefs-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'prefs-dlg';
  box.innerHTML = `<div class="dr-panel share-panel"><div class="dr-head"><b>${esc(t('Préférences'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="share-row"><div><b>${esc(t('Taille du texte'))}</b></div><div class="insp-row">
      ${(STUDIO ? [[1, '100 %'], [1.25, '125 %'], [1.5, '150 %'], [1.75, '175 %'], [2, '200 %']] : [[1, t('Normale')], [1.2, t('Grande')], [1.4, t('Très grande')]]).map(([v, l]) => `<button data-a="size" data-v="${v}" class="${((STUDIO ? prefs.zoom : prefs.size) ?? 1) === v ? 'primary' : ''}">${esc(String(l))}</button>`).join('')}</div></div>
    <div class="share-row"><div><b>${esc(t('Interface'))}</b><div class="hint">${esc(t('Simple : l’essentiel pour débuter. Tes projets ne changent pas, et la recherche trouve toujours tout.'))}</div></div><div class="insp-row">
      ${[[1, t('Simple')], [0, t('Complète')]].map(([v, l]) => `<button data-a="ui" data-v="${v}" class="${!!prefs.simple === !!v ? 'primary' : ''}">${esc(String(l))}</button>`).join('')}</div></div>
    <div class="share-row"><div><b>${esc(t('Effet verre'))}</b><div class="hint">${esc(t('Panneaux transparents et arrondis. Éteins-le si l’appli est lente. Le contraste renforcé l’éteint aussi.'))}</div></div>
      <label><input type="checkbox" data-a="glass"${prefs.glass === false ? '' : ' checked'}> ${esc(t('Activer'))}</label></div>
    <div class="share-row"><div><b>${esc(t('Animations'))}</b><div class="hint">${esc(t('Boutons, menus, fenêtres et pages. Celles de la simulation ne changent pas.'))}</div></div><div class="insp-row">
      ${LEVELS.map((n, i) => `<button data-a="motion" data-v="${i}" class="${chosen() === i ? 'primary' : ''}">${esc(t(n))}</button>`).join('')}</div></div>
    <div class="share-row"><div><b>${esc(t('Contraste renforcé'))}</b><div class="hint">${esc(t('Bordures et textes plus marqués, pour mieux lire.'))}</div></div>
      <label><input type="checkbox" data-a="contrast"${prefs.contrast ? ' checked' : ''}> ${esc(t('Activer'))}</label></div>
    <div class="share-row"><div><b>${esc(t('Aide au survol'))}</b><div class="hint">${esc(t('Le nom de l’outil, une phrase et une petite animation quand la souris s’arrête dessus.'))}</div></div>
      <label><input type="checkbox" data-a="tips"${prefs.tips === false ? '' : ' checked'}> ${esc(t('Activer'))}</label></div>
    <div class="share-row"><div><b>${esc(t('Schéma des broches'))}</b><div class="hint">${esc(t('Laisse la souris 2 secondes sur la carte ou sur un composant : son schéma s’affiche, avec le rôle de chaque broche.'))}</div></div>
      <label><input type="checkbox" data-a="pinout"${prefs.pinout === false ? '' : ' checked'}> ${esc(t('Activer'))}</label></div>
    <div class="share-row"><div><b>${esc(t('Contrôle après l’envoi'))}</b><div class="hint">${esc(t('Écoute la carte quelques secondes et dit si ton programme tourne. La copie envoyée écrit « @tourne » dans le moniteur série les 15 premières secondes.'))}</div></div>
      <label><input type="checkbox" data-a="check"${prefs.check === false ? '' : ' checked'}> ${esc(t('Activer'))}</label></div>
    <p class="hint">${esc(t('Navigation au clavier : F6 passe d’une zone à l’autre, Tab d’un bouton à l’autre, Entrée l’active. Dans les blocs : flèches, Entrée et A. Les raccourcis sont dans la liste ⌨ (touche ?).'))}</p></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!el) return;
    if (el.dataset.a === 'close') return box.remove();
    if (el.dataset.a === 'ui') return setInterface(el.dataset.v === '1'), prefsDialog();
    if (el.dataset.a === 'motion') return (prefs.motion = Number(el.dataset.v)), savePrefs(), setLevel(), prefsDialog();
    if (el.dataset.a === 'size' && STUDIO) return (prefs.zoom = Number(el.dataset.v)), tellApp({ shell: 'size', k: prefs.zoom }), prefsDialog();
    if (el.dataset.a === 'size') prefs.size = Number(el.dataset.v);
    if (el.dataset.a === 'size' || el.dataset.a === 'contrast') {
      if (el.dataset.a === 'size') prefsDialog();
      savePrefs();
      if (el.dataset.a === 'size') return;
    }
  };
  box.onchange = (e) => {
    const el = e.target as HTMLInputElement;
    const k = el.dataset.a;
    if (k === 'contrast' || k === 'tips' || k === 'pinout' || k === 'check' || k === 'glass') {
      prefs[k] = el.checked;
      savePrefs();
    }
  };
}
$('#prefs').onclick = prefsDialog;
applyPrefs();
startGlass();

/* ---------------- Sharing: project files, links, printable sheet ---------------- */
function sheetHtml(name: string, picture = '', blocks: BlocksPart[] = []): string {
  const { svg } = schematicSvg(ed.circuit);
  const bom = billOfMaterials(ed.circuit).map(([d, n]) => `<tr><td>${n} ×</td><td>${esc(d)}</td></tr>`).join('');
  const checks = analysis.issues.map((i) => `<li>${esc(i.text)}</li>`).join('') || '<li>Rien à signaler.</li>';
  const date = new Date().toLocaleDateString('fr-FR');
  // wire by wire, part by part: the order in which it is done on the table
  const order = ed.circuit.parts.map((p) => p.id), side = (r: string) => order.indexOf(r.split(':')[0]);
  const end = (r: string) => refName(ed.circuit, r) + (ed.circuit.parts.find((p) => p.id === r.split(':')[0])?.type === 'led' ? (/:A/.test(r) ? ` (${t('patte longue')}, +)` : /:C/.test(r) ? ` (${t('patte courte')}, –)` : '') : '');
  const wires = ed.circuit.wires.map((w) => { const [a, b] = side(w.a) > side(w.b) ? [w.a, w.b] : [w.b, w.a]; return { a, b, c: w.color, n: Math.max(side(a), side(b)) }; }).sort((x, y) => x.n - y.n)
    .map((w, i) => `<tr><td class="box"></td><td>${i + 1}</td><td><i style="background:${esc(w.c)}"></i></td><td>${esc(end(w.a))}</td><td>→</td><td>${esc(end(w.b))}</td></tr>`).join('');
  const drawn = blocks.map((x) => `<img class="blk" src="${x.src}" alt="${esc(t('Blocs'))}" style="width:${x.w.toFixed(1)}mm">`).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche : ${esc(name)}</title>
<style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#222;max-width:900px}h1{font-size:22px;margin:0}h2{font-size:16px;border-bottom:2px solid #00979d;padding-bottom:3px;margin-top:22px}
table{border-collapse:collapse}td{padding:3px 10px 3px 0;border-bottom:1px solid #ddd}tr{break-inside:avoid}td:first-child{text-align:right;white-space:nowrap}
.wires .box::before{content:'';display:inline-block;width:11px;height:11px;border:1.5px solid #555;border-radius:2px;vertical-align:-1px}.wires i{display:block;width:26px;height:5px;border-radius:3px;border:1px solid #0003}
.blk{display:block;margin:0 0 1px}svg{max-width:100%;height:auto}h2+*{break-before:avoid}
pre{background:#f5f5f5;padding:10px;font-size:12px;white-space:pre-wrap;border-radius:4px}.meta{color:#666}
@media print{body{margin:10mm}h2{break-after:avoid}}</style></head><body>
<h1>${esc(name)}</h1><p class="meta">${esc(board.label)} · ${esc(date)}</p>
${picture ? `<h2>Montage</h2><img src="${picture}" alt="Montage" style="max-width:100%;max-height:120mm">` : ''}
<h2>${esc(t('Liste du matériel'))}</h2><table>${bom}</table>
${wires ? `<h2>${esc(t('Câblage, fil par fil'))}</h2><table class="wires">${wires}</table>` : ''}
<h2>${esc(t('Schéma'))}</h2>${svg}
${drawn ? `<h2>${esc(t('Blocs'))}</h2>${drawn}` : ''}
<h2>Code</h2><pre>${esc(lastCode)}</pre>
<h2>Vérification du montage</h2><ul>${checks}</ul>
</body></html>`;
}
let sketchName: string | null = null;
/** « Fiche du projet »: everything needed to build it again, on paper. In the app, a PDF. */
async function saveSheet() {
  const [pic, blocks] = await Promise.all([circuitPng($('#stage'), ed.circuit.notes).catch(() => ''), blocksPages(ws).catch(() => [])]);
  const name = doc.sketch ? sketchName ?? 'projet' : docName(doc);
  vscode.postMessage({ type: 'saveFile', name: name + '-fiche.html', content: sheetHtml(name, pic, blocks) });
}
function shareDialog() {
  document.getElementById('share-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'share-dlg';
  box.innerHTML = `<div class="dr-panel share-panel"><div class="dr-head"><b>${esc(t('Partager le projet'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="share-row"><div><b>${esc(t('Fichier de projet'))}</b><div class="hint">${esc(t('Un fichier .blocs.json à envoyer par mail ou sur une clé. Le destinataire l’ouvre avec « Ouvrir un fichier ».'))}</div></div>
      <div class="insp-row"><button data-a="export" class="primary">${esc(t('Enregistrer le fichier'))}</button><button data-a="open">${esc(t('Ouvrir un fichier'))}</button></div></div>
    <div class="share-row"><div><b>${esc(t('Depuis un lien'))}</b><div class="hint">${esc(t('Colle un lien https vers un fichier de projet (2 Mo maximum).'))}</div></div>
      <div class="insp-row"><input id="share-url" placeholder="https://…" style="flex:1"><button data-a="url" class="primary">${esc(t('Ouvrir le lien'))}</button></div></div>
    <div class="share-row"><div><b>${esc(t('Fiche imprimable'))}</b><div class="hint">${esc(t(STUDIO ? 'Un PDF avec le montage, le matériel, le câblage fil par fil, le schéma, les blocs et le code.' : 'Montage avec tes notes, matériel, câblage fil par fil, schéma, blocs et code, en une page HTML à imprimer (Ctrl+P, puis « Enregistrer en PDF »).'))}</div></div>
      <div class="insp-row"><button data-a="sheet">${esc(t('Enregistrer la fiche'))}</button></div></div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!el) return;
    const name = sketchName ?? 'projet';
    const act = el.dataset.a;
    if (act === 'close') return box.remove();
    if (act === 'export') vscode.postMessage({ type: 'saveFile', name: name + '.blocs.json', content: JSON.stringify(currentProject(), null, 1) });
    else if (act === 'open') vscode.postMessage({ type: 'openProject' });
    else if (act === 'url') vscode.postMessage({ type: 'importUrl', url: ($('#share-url') as HTMLInputElement).value.trim() });
    else if (act === 'sheet') void saveSheet();
    else return;
    box.remove();
  };
}
$('#share').onclick = shareDialog;

/* ---------------- Custom characters for the text screen ---------------- */
/** A picture as one LCD character: 5 columns by 8 rows, black and white (dots on, the rest off). */
function importGlyph(index: number, done: () => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const bm = await decodeFile(file);
      const k = Math.min(5 / bm.w, 8 / bm.h);
      const w = Math.max(1, Math.round(bm.w * k)), h = Math.max(1, Math.round(bm.h * k));
      const on = toIndices(bm, w, h, [[0, 0, 0], [255, 255, 255]], false, false); // dark drawing on a light picture or the opposite
      const x0 = (5 - w) >> 1, y0 = (8 - h) >> 1;
      const g = state.lcdGlyphs[index];
      for (let r = 0; r < 8; r++) {
        let bits = 0;
        for (let x = 0; x < 5; x++) if (x >= x0 && x < x0 + w && r >= y0 && r < y0 + h && on[(r - y0) * w + x - x0]) bits |= 1 << (4 - x);
        g[r] = bits;
      }
    } catch {
      return void tell('Cette image ne peut pas être lue. Essaie un PNG, un JPG ou un BMP.');
    }
    done();
  };
  input.click();
}

function glyphDialog() {
  document.getElementById('glyph-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'glyph-dlg';
  document.body.appendChild(box);
  let cur = 0;
  let tool: 'pen' | 'eraser' = 'pen';
  const saved = () => (scheduleSave(), refreshCode());
  const hist = new History<string>(
    () => JSON.stringify(state.lcdGlyphs),
    (v) => {
      state.lcdGlyphs = JSON.parse(v);
      saved();
      render();
    },
  );
  const close = () => (box.remove(), saved());
  const render = () => {
    const g = state.lcdGlyphs[cur];
    const cell = (r: number, x: number) => `<button class="gcell${(g[r] >> (4 - x)) & 1 ? ' on' : ''}" data-r="${r}" data-x="${x}" aria-label="ligne ${r + 1} colonne ${x + 1}"></button>`;
    const mini = (i: number) => `<span class="gmini">${state.lcdGlyphs[i].map((v) => `<i>${[4, 3, 2, 1, 0].map((k) => `<b class="${(v >> k) & 1 ? 'on' : ''}"></b>`).join('')}</i>`).join('')}</span>`;
    box.innerHTML = `<div class="dr-panel ed3 glyph-panel">${edHead(esc(t('Caractères de l’écran LCD')), esc(t('Dans un texte ou une animation, écris {0} à {7} pour afficher le caractère.')))}
      <div class="ps3">
        ${toolColumn([{ id: 'pen', icon: '✏', label: t('Crayon : allumer') }, { id: 'eraser', icon: '⌫', label: t('Gomme : éteindre') }], tool)}
        <div class="ps3-stage">
          <div class="ed3-opts"><b>${esc(t('Caractère'))} {${cur}}</b><button data-a="clear">${esc(t('Effacer'))}</button><button data-a="invert">${esc(t('Inverser'))}</button>
            <span title="${esc(t('Décaler (ou flèches du clavier)'))}"><button data-a="mv" data-d="l">←</button><button data-a="mv" data-d="r">→</button><button data-a="mv" data-d="u">↑</button><button data-a="mv" data-d="d">↓</button></span></div>
          <div class="glyph-grid">${g.map((_, r) => `<div class="grow">${[0, 1, 2, 3, 4].map((x) => cell(r, x)).join('')}</div>`).join('')}</div>
          <span class="hint">${esc(t('Clic ou glisser : dessiner avec l’outil choisi · clic droit : éteindre.'))}</span>
          <div class="gbig">${mini(cur)}${mini(cur)}${mini(cur)}</div>
          <span class="hint">${esc(t('Aperçu : le caractère tel qu’il sera envoyé à l’écran.'))}</span>
        </div>
        <div class="ps3-side">
          ${panel(t('Caractères'), `<div class="glyph-list">${state.lcdGlyphs.map((_, i) => `<button data-a="pick" data-i="${i}" class="${i === cur ? 'on' : ''}" title="{${i}}">${mini(i)}<small>{${i}}</small></button>`).join('')}</div>`)}
          ${panel(t('Importer'), `<div class="insp-row"><button data-a="import" title="${esc(t('Charger une image et la convertir en caractère 5×8'))}">🖼 ${esc(t('Importer une image'))}</button></div>`)}
        </div>
      </div></div>`;
    syncUndo(box, hist);
  };
  const move = (d: string) => {
    hist.push();
    const g = state.lcdGlyphs[cur];
    if (d === 'l') g.forEach((v, i) => (g[i] = (v << 1) & 0x1f));
    if (d === 'r') g.forEach((v, i) => (g[i] = v >> 1));
    if (d === 'u') g.push(g.shift()!);
    if (d === 'd') g.unshift(g.pop()!);
    saved();
    render();
  };
  // painting: down on a cell, then over the others
  let painting: boolean | null = null;
  const put = (el: HTMLElement | null) => {
    if (!el?.dataset.r || painting === null) return;
    const r = Number(el.dataset.r), x = Number(el.dataset.x);
    const g = state.lcdGlyphs[cur];
    g[r] = painting ? g[r] | (1 << (4 - x)) : g[r] & ~(1 << (4 - x));
    el.classList.toggle('on', painting);
  };
  box.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.gcell');
    if (!el) return;
    e.preventDefault();
    hist.push();
    painting = e.button !== 2 && tool === 'pen';
    put(el);
  });
  box.addEventListener('pointerover', (e) => put((e.target as HTMLElement).closest<HTMLElement>('.gcell')));
  window.addEventListener('pointerup', () => {
    if (painting === null) return;
    painting = null;
    saved();
    render();
  });
  box.addEventListener('contextmenu', (e) => (e.target as HTMLElement).closest('.gcell') && e.preventDefault());
  box.onclick = (e) => {
    if (e.target === box) return close();
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a],[data-ed],[data-tool]');
    if (!el) return;
    if (el.dataset.ed === 'close') return close();
    if (el.dataset.ed === 'undo') return hist.undo();
    if (el.dataset.ed === 'redo') return hist.redo();
    if (el.dataset.tool) return (tool = el.dataset.tool as typeof tool), render();
    const g = state.lcdGlyphs[cur];
    const a = el.dataset.a;
    if (a === 'import') {
      hist.push();
      return importGlyph(cur, () => (saved(), render()));
    }
    if (a === 'mv') return move(el.dataset.d!);
    if (a === 'pick') cur = Number(el.dataset.i);
    else if (a === 'clear') (hist.push(), g.fill(0));
    else if (a === 'invert') (hist.push(), g.forEach((v, r) => (g[r] = v ^ 0x1f)));
    else return;
    saved();
    render();
  };
  render();
  bindKeys(box, {
    undo: () => hist.undo(),
    redo: () => hist.redo(),
    close,
    tool: (id) => ((tool = id as typeof tool), render()),
    arrow: (dx, dy) => move(dx < 0 ? 'l' : dx > 0 ? 'r' : dy < 0 ? 'u' : 'd'),
  });
}
$('#open-glyphs').onclick = glyphDialog;

/* ---------------- Ready-made parts ---------------- */
const CATALOG: [PartType, string, string][] = [
  ['led', 'LED', 'Une lumière : patte longue (+) et patte courte (–).'],
  ['button', 'Bouton', 'Bouton poussoir : relié à une broche et au GND.'],
  ['buzzer', 'Buzzer', 'Son : patte + sur une broche, patte – sur le GND.'],
  ['pot', 'Potentiomètre', 'Bouton tournant : sortie analogique A0 à A5.'],
  ['servo', 'Servomoteur', 'Bras qui tourne de 0 à 180°.'],
  ['ultrasonic', 'Capteur ultrason', 'Mesure une distance en cm (TRIG et ECHO).'],
  ['lcd', 'Écran LCD 16×2', 'Texte sur 2 lignes, branché en I2C (SDA A4, SCL A5).'],
  ['oled', 'Écran OLED 128×64', 'Dessins et texte, branché en I2C.'],
  ['rgb', 'LED RGB', 'Une LED multicolore : 3 broches PWM.'],
  ['light', 'Capteur de lumière', 'Mesure la lumière (sortie analogique).'],
  ['temp', 'Capteur de température', 'Thermistance NTC : sortie analogique.'],
  ['motor', 'Moteur + L298N', 'Moteur à courant continu : vitesse et sens.'],
  ['stepper', 'Moteur pas à pas', 'Moteur 28BYJ-48 avec sa carte ULN2003.'],
  ['relay', 'Relais', 'Interrupteur commandé : allume une lampe.'],
  ['strip', 'Ruban LED', 'LEDs adressables NeoPixel sur une seule broche.'],
  ['keypad', 'Clavier 4×4', 'Clavier à membrane : 8 broches.'],
  ['joystick', 'Joystick', 'Manette 2 axes et bouton.'],
  ['sd', 'Carte micro SD', 'Enregistre des mesures dans des fichiers (CSV, texte).'],
  ['dfplayer', 'Lecteur MP3 DFPlayer', 'Joue les MP3 d’une carte micro SD sur un haut-parleur.'],
  ['ir', 'Télécommande infrarouge', 'Un récepteur IR et sa télécommande : chaque touche envoie un code.'],
  ['tft', 'Écran couleur TFT', 'Écran 240×320 en couleur, branché en SPI (MOSI, SCK, CS, D/C, RST).'],
  ['sound', 'Capteur de son', 'Niveau de bruit (sortie analogique).'],
  ['gas', 'Capteur de gaz', 'Niveau de gaz ou de fumée (sortie analogique).'],
  ['flame', 'Capteur de flamme', 'Détecte une flamme (sortie analogique).'],
  ['encoder', 'Encodeur rotatif', 'Bouton qu’on tourne (KY-040) : parfait pour choisir dans un menu.'],
  ['pir', 'Détecteur de mouvement', 'Sortie HAUT quand quelqu’un bouge.'],
  ['dht', 'DHT22', 'Température et humidité (une seule broche de données).'],
  ['rtc', 'Horloge DS1307', 'Donne l’heure, branchée en I2C.'],
  ['display', 'Afficheur 2 chiffres', '2 chiffres 7 segments avec 2 registres 74HC595.'],
  ['seg4', 'Afficheur 4 chiffres direct', '4 chiffres 7 segments sans module : 12 broches, le programme allume les chiffres l’un après l’autre.'],
  ['ht16k33', 'Afficheur 4 chiffres I2C', 'Module HT16K33 : 4 chiffres et deux-points, sur les mêmes 2 fils que le LCD et l’OLED.'],
  ['max7219', 'Afficheur 8 chiffres', 'Barrette MAX7219 : 8 chiffres sur 3 fils. Grands nombres, heure avec secondes, deux scores.'],
  ['pca9685', 'Carte 16 servos ou LED', 'PCA9685 : 16 sorties réglables sur les 2 fils I2C (SDA, SCL). Parfait pour un robot.'],
  ['alim', 'Alimentation Power MB V2', 'Donne 5 V et 3,3 V à la plaque d’essai : pour les servos, rubans et moteurs.'],
  ['breadboard', 'Plaque d’essai', 'Pour brancher sans soudure : les colonnes sont reliées.'],
];
$('#open-library').onclick = () => {
  document.getElementById('lib-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'lib-dlg';
  box.innerHTML = `<div class="dr-panel lib-panel"><div class="dr-head"><b>${esc(t('Bibliothèque de composants'))}</b><span class="dr-hint">${esc(t('Clique sur un composant pour l’ajouter au montage.'))}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="lib-grid">${CATALOG.map(([type, name, desc]) => {
      const pins = type === 'breadboard' ? [] : partPins({ id: 'x', type, x: 0, y: 0 } as CPart);
      return `<div class="lib-item"><div class="defi-title">${esc(t(name))}</div><div class="hint">${esc(t(desc))}</div>
        <div class="lib-pins">${pins.length ? pins.map((p) => `<span>${esc(p)}</span>`).join('') : '&nbsp;'}</div>
        <button data-type="${type}" class="primary">${esc(t('Ajouter'))}</button></div>`;
    }).join('')}</div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = e.target as HTMLElement;
    if (el.dataset.a === 'close' || el === box) return box.remove();
    const type = el.dataset.type as PartType | undefined;
    if (!type) return;
    if (runner) stopSim();
    if (type === 'lcd') ed.addFunction('lcd');
    else ed.addFunction(type);
    box.remove();
  };
};

/* ---------------- Measuring distances ---------------- */
const notes = setupNotes(ed, $('#stage'));
$('#note-label').onclick = () => (runner ? setStatus(t('Arrête la simulation pour ajouter une note'), 'err') : notes.label());
$('#note-frame').onclick = () => (runner ? setStatus(t('Arrête la simulation pour ajouter une note'), 'err') : notes.frame());
$('#measure').onclick = () => {
  ed.toggleMeasure();
  $('#measure').classList.toggle('primary', ed.measuring);
  setStatus(ed.measuring ? t('Mesure : clique deux points sur le montage') : '', ed.measuring ? 'busy' : '');
};

ed.onPinMenu = (pin, x, y) => {
  const menu = $('#pin-menu');
  const opts: [PartType, string][] = [['led', 'une LED'], ['button', 'un bouton'], ['buzzer', 'un buzzer'], ['servo', 'un servomoteur'], ['ultrasonic', 'un capteur ultrason (TRIG)'], ['rgb', 'une LED RGB']];
  if (pin >= A) opts.push(['pot', 'un potentiomètre'], ['light', 'un capteur de lumière'], ['temp', 'un capteur de température']);
  menu.innerHTML = `<div class="pm-title">Brancher sur la broche ${pinName(pin)} :</div>` +
    opts.map(([t, l]) => `<button data-t="${t}">${l}</button>`).join('') +
    `<label><input type="checkbox" id="pm-auto"${ed.autoWire ? ' checked' : ''}> avec les fils</label>`;
  menu.style.left = Math.max(4, x - 20) + 'px';
  menu.style.top = y + 8 + 'px';
  menu.hidden = false;
  menu.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    b.onclick = () => {
      menu.hidden = true;
      const auto = ($('#pm-auto') as HTMLInputElement).checked;
      ed.addFunction(b.dataset.t as PartType, pin, undefined, auto);
    };
  });
};
document.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('#pin-menu')) $('#pin-menu').hidden = true;
});

$('#kbd-help').onclick = () => toggleShortcuts();
const SHORTCUTS: [string, string][] = [
  ['<kbd>F6</kbd> / <kbd>Maj</kbd>+<kbd>F6</kbd>', 'Passer à la zone suivante ou précédente : menus, blocs, montage, panneaux…'],
  ['Blocs : flèches', 'Aller d’un bloc à l’autre. → entre dans ses valeurs, ← en sort.'],
  ['Blocs : <kbd>Entrée</kbd>', 'Tout ce qu’on peut faire avec le bloc : changer un nombre, ajouter dedans, déplacer…'],
  ['Blocs : <kbd>A</kbd>', 'Ajouter un bloc après celui qui est choisi.'],
  ['Blocs : <kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd>', 'Monter ou descendre le bloc d’une place.'],
  ['Montage : <kbd>Tab</kbd>, puis <kbd>Entrée</kbd>', 'Choisir un composant, puis relier une broche ou enlever un fil.'],
  ['Glisser le rond vert d’une extrémité de fil', 'Le brancher sur une autre broche. Le lâcher dans le vide le décâble (Ctrl+Z pour revenir).'],
  ['Clic sur un fil, puis <kbd>Suppr</kbd>', 'Supprimer le fil.'],
  ['Clic sur un composant, puis <kbd>Suppr</kbd>', 'Supprimer le composant.'],
  ['<kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>Ctrl</kbd>+<kbd>V</kbd>', 'Copier, puis coller un composant (sans ses fils).'],
  ['<kbd>Ctrl</kbd>+<kbd>D</kbd>', 'Dupliquer le composant sélectionné.'],
  ['Flèches', 'Déplacer le composant sélectionné. Avec <kbd>Maj</kbd>, plus loin.'],
  ['<kbd>R</kbd>', 'Coucher ou redresser la résistance sélectionnée.'],
  ['Double-clic sur un fil', 'Ajouter un coude à déplacer. Double-clic sur le coude pour l’enlever.'],
  ['Double-clic sur une broche de l’Arduino', 'Choisir ce qu’on y branche.'],
  ['<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd>', 'Annuler / refaire (montage et blocs).'],
  ['<kbd>+</kbd> / <kbd>−</kbd> / molette', 'Zoomer et dézoomer. <kbd>F</kbd> : tout voir.'],
  ['<kbd>Échap</kbd>', 'Annuler un déplacement de fil, tout désélectionner.'],
  ['<kbd>M</kbd>', 'Mesurer une distance : clique deux points sur le montage (1 cm = 40 unités).'],
  ['Blocs : <kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd>', 'Copier, couper, coller le bloc choisi (avec ce qu’il contient).'],
  ['Blocs : <kbd>Ctrl</kbd>+<kbd>D</kbd>', 'Dupliquer le bloc choisi.'],
  ['Blocs : <kbd>Suppr</kbd>', 'Supprimer le bloc choisi.'],
  ['Blocs : <kbd>Maj</kbd> + clic, ou <kbd>Maj</kbd> + glisser dans le vide', 'Choisir plusieurs blocs : on les déplace, copie, désactive ou supprime ensemble.'],
  ['<kbd>Ctrl</kbd>+<kbd>H</kbd>', 'Chercher et remplacer un composant, une broche, une variable, un texte ou un nombre.'],
  ['<kbd>Ctrl</kbd>+<kbd>Maj</kbd>+<kbd>Z</kbd>', 'Refaire (comme Ctrl+Y).'],
  ['<kbd>F5</kbd> ou <kbd>Ctrl</kbd>+<kbd>Entrée</kbd>', 'Lancer ou arrêter la simulation.'],
  ['<kbd>Ctrl</kbd>+<kbd>S</kbd>', 'Écrire le code dans le sketch.'],
  ['<kbd>Ctrl</kbd>+<kbd>U</kbd>', 'Téléverser sur la carte.'],
  ['<kbd>Ctrl</kbd>+<kbd>E</kbd>', 'Montrer ou cacher le C++ à côté des blocs.'],
  ['<kbd>Ctrl</kbd>+<kbd>F</kbd>', 'Chercher un bloc dans le programme.'],
  ['Dans un texte : <kbd>Ctrl</kbd>+<kbd>A</kbd> / <kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd> / <kbd>Z</kbd>', 'Tout choisir, copier, couper, coller, annuler.'],
  ...(STUDIO ? [['<kbd>Ctrl</kbd> et <kbd>+</kbd> / <kbd>−</kbd> / <kbd>0</kbd>', 'Agrandir ou réduire toute l’appli, revenir à 100 %.'] as [string, string]] : []),
  ['<kbd>?</kbd> ou <kbd>F1</kbd>', 'Afficher ou masquer cette liste.'],
];
const shortcutsBox = document.createElement('div');
shortcutsBox.id = 'shortcuts';
shortcutsBox.hidden = true;
shortcutsBox.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>Raccourcis clavier</b><button id="kbd-close">Fermer</button></div>
  <table>${SHORTCUTS.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table></div>`;
document.body.appendChild(shortcutsBox);
shortcutsBox.onclick = (e) => {
  if (e.target === shortcutsBox || (e.target as HTMLElement).id === 'kbd-close') toggleShortcuts(false);
};

$('#zoom-in').onclick = () => ed.zoom(1.2);
$('#zoom-out').onclick = () => ed.zoom(1 / 1.2);
$('#fit').onclick = () => ed.fit();

const boardSel = $<HTMLSelectElement>('#board');
/** « Carte reconnue seule »: what is plugged in, next to the board of the project. */
interface Plugged { address: string; name: string; fqbn?: string; chip?: string }
let pluggedNow: Plugged[] = [];
const boardOfPort = (p: Plugged): BoardId | undefined => (p.chip ? (p.chip as BoardId) : FQBN_BOARD.find(([re]) => p.fqbn && re.test(p.fqbn))?.[1]);
/** Same upload settings: Mega and Mega Pro, both ESP32-S3. */
const sameBoard = (id: BoardId) => id === board.id || BOARDS[id].fqbn.split(':', 3).join() === board.fqbn.split(':', 3).join();
function drawPlugged() {
  let el = document.getElementById('plugged');
  if (!el) {
    el = document.createElement('button');
    el.id = 'plugged';
    el.onclick = () => $('#board-check').click();
    boardSel.insertAdjacentElement('afterend', el);
  }
  const known = pluggedNow.map((p) => ({ p, id: boardOfPort(p) })), mine = known.find((x) => x.id && sameBoard(x.id)), other = known.find((x) => x.id), any = mine ?? other ?? known[0];
  el.className = mine ? 'ok' : other ? 'bad' : '';
  el.hidden = !any;
  if (!any) return;
  el.innerHTML = `${icon('usb', 14)}<span>${esc(any.p.address)}</span>`;
  el.title = mine ? `${t('Ta carte est branchée')} : ${board.label}, ${any.p.address}` : other ? `${t('La carte branchée est')} ${BOARDS[other.id!].label}, ${t('le projet est réglé sur')} ${board.label}` : `${t('Une carte est branchée')} : ${any.p.address}`;
}
let plugAsked = '';
function showPlugged(ports: Plugged[], added?: Plugged) {
  pluggedNow = ports;
  drawPlugged();
  if (!added) return;
  const id = boardOfPort(added);
  document.getElementById('plug-ask')?.remove();
  if (!id) return void setStatus(`${t('Carte branchée')} : ${added.address}`, 'ok');
  if (sameBoard(id)) return void setStatus(`✔ ${t('Carte reconnue')} : ${BOARDS[id].label} (${added.address})`, 'ok');
  if (plugAsked === added.address + id + board.id || runner) return; // already answered for this board
  const box = document.createElement('div');
  box.id = 'plug-ask';
  box.innerHTML = `${icon('usb', 20)}<div><b>${esc(t('Tu as branché une carte'))} ${esc(BOARDS[id].label)}</b><p>${esc(t('Le projet est réglé sur'))} ${esc(board.label)}. ${esc(t('Les fils déjà posés suivront la nouvelle carte.'))}</p><div class="insp-row"><button data-p="1" class="primary">${esc(t('Passer à'))} ${esc(BOARDS[id].label)}</button><button data-p="0">${esc(t('Garder'))} ${esc(board.label)}</button></div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const p = (e.target as HTMLElement).closest<HTMLElement>('[data-p]')?.dataset.p;
    if (!p) return;
    box.remove();
    plugAsked = added.address + id + board.id;
    if (p === '1') (boardSel.value = id), boardSel.dispatchEvent(new Event('change')), drawPlugged();
  };
}
/** Said to the window of Arduino IDE ++, around the blocks. */
const tellApp = (m: object) => { if (STUDIO && !IS_MATE && window.parent !== window) window.parent.postMessage(m, '*'); };
const shellTool = (id: string) => () => tellApp({ shell: 'tool', id });
/** The page « Code » works with the same board. */
const tellBoard = (chosen: boolean) => { if (doc.sketch) tellApp({ shell: 'board', fqbn: board.fqbn, chosen }); };
/** The C++ editor offers the right pins: it is told what is wired. */
let toldPins = '', pinTimer = 0;
function tellPins(now = false) {
  if (!STUDIO || IS_MATE) return;
  clearTimeout(pinTimer);
  pinTimer = window.setTimeout(() => {
    const m = { shell: 'pins', board: board.label, esp: onEsp(), sda: pinCode(board.sda), scl: pinCode(board.scl), screens: ed.circuit.parts.map((p) => p.type), pins: pinFacts(ed.circuit) }, s = JSON.stringify(m);
    if (s !== toldPins || now) (toldPins = s), tellApp(m);
  }, now ? 0 : 400);
}
function boardFromApp(m: { fqbn: string; force?: boolean }) {
  const id = FQBN_BOARD.find(([re]) => re.test(String(m.fqbn)))?.[1];
  if (!id || sameBoard(id) || !doc.sketch) return;
  if (!m.force && ed.circuit.parts.some((p) => p.id !== UNO)) return tellApp({ shell: 'board', ask: board.label, fqbn: m.fqbn });
  boardSel.value = id;
  boardSel.dispatchEvent(new Event('change'));
}
/** What to choose in the Arduino IDE for the boards that have another name there. */
const BOARD_NOTE: Partial<Record<BoardId, string>> = {
  megapro: 'dans l’Arduino IDE, choisis « Arduino Mega or Mega 2560 »',
  esp32: 'dans l’Arduino IDE, choisis « ESP32 Dev Module »',
  esp32s3: 'dans l’Arduino IDE, choisis « ESP32S3 Dev Module »',
  s3n16r8: 'dans l’Arduino IDE, choisis « ESP32S3 Dev Module », Flash Size 16MB, PSRAM « OPI »',
  esp32c3: 'dans l’Arduino IDE, choisis « ESP32C3 Dev Module » et USB CDC On Boot « Enabled » (sinon le moniteur série reste vide)',
  esp8266: 'dans l’Arduino IDE, installe d’abord le paquet « esp8266 » (gestionnaire de cartes), puis choisis « NodeMCU 1.0 »',
};
boardSel.onchange = () => {
  if (runner) stopSim();
  // the pins written in the blocks follow those of the wires
  const was = board, num = blockPin;
  const raw = ws.getAllBlocks(false).flatMap((b) => ['PIN', 'DATA', 'CLOCK', 'LATCH'].filter((k) => b.getField(k) && (k !== 'DATA' || b.getField('CLOCK')) && /^(\d+|A\d+)$/.test(String(b.getFieldValue(k)))).map((k) => ({ b, k, n: num(String(b.getFieldValue(k))) })));
  // lists of pin numbers (« 9, 10, 11 »): lists read in the PIN input of a block
  const pinLists = new Set(ws.getAllBlocks(false).flatMap((b) => b.getInputTargetBlock('PIN')?.getDescendants(false).map((x) => x.getFieldValue('LIST')) ?? []).filter(Boolean));
  const lists = ws.getAllBlocks(false).filter((b) => b.type === 'liste_remplir' && pinLists.has(b.getFieldValue('LIST')) && /^\s*\d+(\s*,\s*\d+)*\s*$/.test(b.getFieldValue('VALUES')));
  const inLists = lists.map((b) => String(b.getFieldValue('VALUES')).split(',').map((v) => num(v.trim())));
  const removed = ed.changeBoard(boardSel.value as BoardId, [...raw.map((r) => r.n), ...inLists.flat()].filter((n): n is number => n !== null));
  tellBoard(true);
  tellPins();
  if (family(was) !== family()) lists.forEach((b, i) => b.setFieldValue(inLists[i].map((n) => (n === null ? 0 : pinName(ed.moved.get(n) ?? n).replace(/^D/, ''))).join(', '), 'VALUES'));
  if (family(was) !== family())
    for (const { b, k, n } of raw) {
      if (n === null) continue;
      // the LED on the board itself: 13, D2 on the ESP32, D8 on the C3, D4 on the ESP8266
      const alone = !ed.circuit.wires.length || !ed.usedPins().has(ed.moved.get(n) ?? -1);
      const to = alone && n === (was.led ?? 13) && board.id !== 'esp32s3' && board.id !== 's3n16r8' ? board.led ?? 13 : ed.moved.get(n);
      (b.getField(k) as Blockly.FieldDropdown).getOptions(false);  // the list of this board
      if (to !== undefined) b.setFieldValue(pinName(to).replace(/^D/, ''), k);
    }
  setStatus(`${BOARDS[boardSel.value as BoardId].label}${removed ? ` · ${removed} fil(s) retiré(s) : broches absentes sur cette carte` : ''}${!STUDIO && BOARD_NOTE[board.id] ? ' · ' + t(BOARD_NOTE[board.id]!) : STUDIO ? '' : ' · choisis aussi cette carte dans l’Arduino IDE pour téléverser'}`, removed ? 'busy' : 'ok');
};

/* ---------------- Project loading ---------------- */
function loadProject(p: Project | undefined | null) {
  loading = true;
  stopSim();
  const project = p && p.workspace ? p : emptyProject();
  state.drawings = Array.isArray(project.drawings) ? project.drawings : [];
  state.lcdAnims = Array.isArray(project.lcdAnims) ? project.lcdAnims : [];
  screenTests = Array.isArray(project.screenTests) ? project.screenTests : [];
  testResults.clear();
  document.getElementById('st-dlg')?.remove();
  state.web = project.web && Array.isArray(project.web.items) ? project.web : null;
  state.menus = Array.isArray(project.menus) ? project.menus : [];
  state.pages = Array.isArray(project.pages) ? project.pages : [];
  state.sprites = Array.isArray(project.sprites) ? project.sprites : [];
  state.photos = Array.isArray(project.photos) ? project.photos.filter((p) => p && typeof p.data === 'string' && p.w > 0 && p.h > 0) : [];
  wiredRef = Array.isArray(project.wiredRef) ? project.wiredRef : undefined;
  state.fonts = Array.isArray(project.fonts) ? project.fonts : [];
  state.swatches = Array.isArray(project.swatches) ? project.swatches.filter((s) => /^0x[0-9A-F]{4}$/.test(s?.c)) : [];
  state.layers = project.layers && typeof project.layers === 'object' ? project.layers : {};
  state.light = !!project.light;
  setLibPicks(project.libs);
  machine = project.machine && Array.isArray(project.machine.states) ? project.machine : null;
  dashboard = project.dashboard && Array.isArray(project.dashboard.widgets) ? project.dashboard : null;
  state.lcdGlyphs = Array.isArray(project.lcdGlyphs) && project.lcdGlyphs.length === 8 ? project.lcdGlyphs : Array.from({ length: 8 }, () => Array(8).fill(0));
  ed.load(migrateCircuit(project.circuit, ed)); // before the blocks: their menus list the circuit's parts
  resetHistory();
  boardSel.value = board.id;
  state.circuit = ed.circuit;
  Blockly.Events.setRecordUndo(false); // opening a project is not a step to undo
  ws.clear();
  try {
    Blockly.serialization.workspaces.load(project.workspace, ws);
  } catch (e) {
    console.error(e);
    Blockly.serialization.workspaces.load(emptyProject().workspace, ws);
  }
  if (!ws.getBlocksByType('arduino_programme', false).length) {
    const b = ws.newBlock('arduino_programme');
    b.initSvg();
    b.render();
    b.moveBy(20, 20);
  }
  spreadBlocks(ws);
  Blockly.Events.setRecordUndo(true);
  resetUndo();
  scenarios = Array.isArray(project.scenarios) ? project.scenarios : [];
  scResults.clear();
  breakpoints.clear();
  if (Array.isArray(project.breakpoints)) for (const id of project.breakpoints) ws.getBlockById(id) && breakpoints.add(id);
  livePanel?.close();
  tuned.clear();
  if (Array.isArray(project.tuned)) for (const id of project.tuned) ws.getBlockById(id) && tuned.add(id);
  paintBreakpoints();
  refreshCode();
  runChecks();
  requestAnimationFrame(() => {
    const m = ws.getMetricsManager();
    const ct = m.getContentMetrics();
    const v = m.getViewMetrics();
    ws.scroll(-ct.left + 16 - (v.left - ws.scrollX), -ct.top + 16 - (v.top - ws.scrollY));
  });
  loading = false;
  toolboxForBoard();
  setTimeout(maybeHome, 0);
}

const examples = $<HTMLSelectElement>('#examples');
for (const [key, ex] of Object.entries(EXAMPLES)) {
  const o = document.createElement('option');
  o.value = key;
  o.textContent = t(ex.label);
  examples.appendChild(o);
}
examples.onchange = () => {
  const ex = EXAMPLES[examples.value];
  examples.value = '';
  if (!ex) return;
  openDoc(ex.make(), t(ex.label).replace(/^[^:]*: /, ''));
};

/* ---------------- Welcome page ---------------- */
const homeOn = () => {
  try {
    return localStorage.getItem('blocs-accueil') !== 'off';
  } catch {
    return true;
  }
};
let homeRecent: ((items: any[]) => void) | null = null;
let choiceComing = false; // chosen on the home page of the previous window: no second home page here
let demoRunning = false; // a video tutorial is playing: no home page, no bubbles over it
let homeFailed: () => void = () => {};
/** What the home page can start. */
function startChoice(kind: string, arg = '') {
  if (kind === 'example') {
    examples.value = arg;
    examples.dispatchEvent(new Event('change'));
  } else if (kind === 'recent') vscode.postMessage({ type: 'gallery', op: 'open', id: arg });
  else if (kind === 'lesson') TUTORIALS[Number(arg)] && startTutorial(TUTORIALS[Number(arg)]);
  else if (kind === 'demo') DEMOS[Number(arg)] && startDemo(DEMOS[Number(arg)]);
  else if (kind === 'blank') {
    choiceComing = true; // an empty project was asked for: the home page does not come back on it
    void newProject().then((ok) => {
      if (ok) goStep('monter');
      setTimeout(() => (choiceComing = false), 50);
    });
  }
  else if (kind === 'projects') $('#gallery-open').click();
  else if (kind === 'phrase') phraseAssistant();
  else if (kind === 'wizard') projectWizard();
  else if (kind === 'games') gameCreator();
  else if (kind === 'code') vscode.postMessage({ type: 'startChoice', choice: { kind } }); // the IDE's own editor
}
/** start: the IDE has just started, a choice opens a new sketch (the extension does it, then the choice is played there). */
function showHome(page?: HomePage, start?: { resume?: string }) {
  if (DRAW) return;
  const send = (kind: string, arg?: string) => vscode.postMessage({ type: 'startChoice', choice: { kind, arg } });
  const h = openHome(
    {
      choose: start ? send : startChoice,
      start: start && { resume: start.resume, back: () => send('resume') },
      tool: (name) => {
        const id = ({ board: '#board-check', update: '#update-check', prefs: '#prefs' } as Record<string, string>)[name];
        if (id) $(id).click();
        else vscode.postMessage({ type: ({ libs: 'openLibs', settings: 'openSettings', report: 'report' } as Record<string, string>)[name] });
      },
      pic: (name) => MEDIA + name,
      askRecent: () => vscode.postMessage({ type: 'gallery', op: 'list' }),
      lessons: TUTORIALS.map((x) => x.title),
      demos: DEMOS.map((x) => x.title),
      showAtStart: !!start || homeOn(),
      setShowAtStart: (on) => {
        vscode.postMessage({ type: 'atStart', on });
        try {
          localStorage.setItem('blocs-accueil', on ? 'on' : 'off');
        } catch {
          /* only for now */
        }
      },
    },
    Object.fromEntries(Object.entries(EXAMPLES).map(([id, e]) => [id, e.label])),
    page,
  );
  homeRecent = h.setRecent;
  homeFailed = h.failed;
}
/** An empty project (no parts, nothing in the program): the welcome page is shown, if wanted. */
function maybeHome() {
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  const empty = ed.circuit.parts.length === 0 && ws.getAllBlocks(false).length <= 1 && !prog?.getInputTargetBlock('SETUP') && !prog?.getInputTargetBlock('LOOP');
  if (empty && handSource === null && homeOn() && !demoRunning && !choiceComing && !document.getElementById('home')) showHome();
}

/** A random error on a sensor reading, in fraction (e.g. ±0.1 for 10 %). */
function noiseOf(part: CPart): number {
  return part.noise ? ((Math.random() - 0.5) * 2 * part.noise) / 100 : 0;
}

/* ---------------- Plotter: numbers printed on the serial monitor ---------------- */
const plot = { series: new Map<string, number[]>(), line: '', frozen: false };
const PLOT_COLORS = ['#1e6fd9', '#d9342b', '#2e9e4f', '#e07b00', '#8e44ad', '#16a2b8'];
function plotLine(line: string) {
  if (plot.frozen) return;
  // "12", "temp:22,5 hum:40", "1 2 3"… (a comma between two digits is a decimal comma)
  const parts = line.trim().split(/[\s;\t]+|,(?=\s)|,(?=[^\d])/).filter(Boolean);
  let k = 0;
  for (const part of parts) {
    const m = /^(?:([^:=]+)[:=])?\s*(-?\d+(?:[.,]\d+)?)$/.exec(part);
    if (!m) continue;
    const name = m[1]?.trim() || 'valeur ' + (k + 1);
    k++;
    if (!plot.series.has(name)) {
      if (plot.series.size >= PLOT_COLORS.length) continue;
      plot.series.set(name, []);
    }
    const arr = plot.series.get(name)!;
    arr.push(Number(m[2].replace(',', '.')));
    if (arr.length > 400) arr.shift();
  }
}
function drawPlot() {
  const c = $<HTMLCanvasElement>('#plot-canvas');
  if ($('#plot').hidden) return;
  c.width = c.clientWidth;
  const g = c.getContext('2d')!;
  const all = [...plot.series.values()].flat();
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = dark ? '#1e1e1e' : '#fff';
  g.fillRect(0, 0, c.width, c.height);
  if (!all.length) {
    g.fillStyle = '#888';
    g.font = '12px sans-serif';
    g.fillText(t('Envoie des nombres avec « afficher dans le moniteur série » pour voir des courbes.'), 10, 20);
    return;
  }
  let lo = Math.min(...all), hi = Math.max(...all);
  if (hi - lo < 1e-9) (lo -= 1), (hi += 1);
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  const L = 44, W = c.width - L - 6, H = c.height - 10;
  const y = (v: number) => 5 + H - ((v - lo) / (hi - lo)) * H;
  g.strokeStyle = dark ? '#333' : '#e5e9ee';
  g.fillStyle = '#888';
  g.font = '10px sans-serif';
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    g.beginPath();
    g.moveTo(L, y(v));
    g.lineTo(L + W, y(v));
    g.stroke();
    g.fillText(String(+v.toPrecision(3)).replace('.', ','), 2, y(v) + 3);
  }
  let i = 0;
  const legend: string[] = [];
  for (const [name, arr] of plot.series) {
    const col = PLOT_COLORS[i++];
    g.strokeStyle = col;
    g.lineWidth = 2;
    g.beginPath();
    arr.forEach((v, k) => (k ? g.lineTo : g.moveTo).call(g, L + (k / 399) * W, y(v)));
    g.stroke();
    const fmt = (v: number) => String(+v.toPrecision(4)).replace('.', ',');
    const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
    legend.push(`<span style="color:${col}">■</span> <b>${esc(name)}</b> : ${fmt(arr[arr.length - 1])} <span class="plot-stat">(${t('min')} ${fmt(Math.min(...arr))} · ${t('moy.')} ${fmt(avg)} · ${t('max')} ${fmt(Math.max(...arr))})</span>`);
  }
  $('#plot-legend').innerHTML = legend.join(' &nbsp; ');
}
$('#plot-pause').onclick = () => {
  plot.frozen = !plot.frozen;
  $('#plot-pause').textContent = plot.frozen ? '▶ ' + t('Reprendre') : '⏸ ' + t('Figer');
};
$('#plot-clear').onclick = () => {
  plot.series.clear();
  drawPlot();
};
$('#plot-csv').onclick = () => {
  const names = [...plot.series.keys()];
  const n = Math.max(0, ...[...plot.series.values()].map((a) => a.length));
  const rows = [names.join(';')];
  for (let i = 0; i < n; i++) rows.push(names.map((k) => String(plot.series.get(k)![i] ?? '').replace('.', ',')).join(';'));
  void navigator.clipboard?.writeText(rows.join('\n'));
  setStatus(`${n} ${t('lignes copiées : colle-les dans un tableur')}`, 'ok');
};
$('#plot-toggle').onclick = () => {
  $('#plot').hidden = !$('#plot').hidden;
  drawPlot();
};

/* ---------------- Oscilloscope: pins over time ---------------- */
const scope = { pins: [9, -1, -1, -1], span: 0.02, traces: new Map<number, [number, number][]>() };
const SCOPE_COLORS = ['#e0b000', '#16a2b8', '#d63384', '#2e9e4f'];
function scopeControls() {
  const opts = ['<option value="-1">—</option>', ...boardPins().map((n) => `<option value="${n}">${n >= A ? 'A' + (n - A) : 'D' + n}</option>`)].join('');
  $('#scope-ctl').innerHTML = scope.pins.map((p, i) => `<label><span style="color:${SCOPE_COLORS[i]}">■</span> <select data-ch="${i}">${opts}</select></label>`).join('') +
    `<label>${t('Durée')} <select id="scope-span">${[[0.005, '5 ms'], [0.02, '20 ms'], [0.1, '100 ms'], [0.5, '0,5 s'], [2, '2 s'], [5, '5 s']].map(([v, l]) => `<option value="${v}"${v === scope.span ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  $('#scope-ctl').querySelectorAll<HTMLSelectElement>('select[data-ch]').forEach((sel) => {
    sel.value = String(scope.pins[Number(sel.dataset.ch)]);
    sel.onchange = () => {
      scope.pins[Number(sel.dataset.ch)] = Number(sel.value);
      if (runner) watchScope(runner);
    };
  });
  $<HTMLSelectElement>('#scope-span').onchange = (e) => (scope.span = Number((e.target as HTMLSelectElement).value));
}
const scopeWatched = new WeakMap<AVRRunner, Set<number>>();
function watchScope(r: AVRRunner) {
  if (!scopeWatched.has(r)) scopeWatched.set(r, new Set());
  const done = scopeWatched.get(r)!;
  for (const pin of scope.pins) {
    if (pin < 0 || done.has(pin)) continue;
    done.add(pin);
    scope.traces.set(pin, [[r.cpu.cycles, r.isHigh(pin) ? 5 : 0]]);
    r.onPin(pin, (high, c) => scope.traces.get(pin)?.push([c, high ? 5 : 0]));
  }
}
/** Each frame: inputs (buttons, analog values) are sampled, then the picture is drawn. */
function scopeFrame(r: AVRRunner, sim: typeof analysis.sim) {
  if ($('#scope').hidden) return;
  const now = r.cpu.cycles;
  const analog = new Set([...sim.pots.map((p) => p.channel), ...sim.lights.map((p) => p.channel), ...sim.temps.map((p) => p.channel), ...sim.mods.filter((m) => m.type === 'joystick').flatMap((m) => [m.pins.HORZ - A, m.pins.VERT - A])]);
  for (const pin of scope.pins) {
    const tr = scope.traces.get(pin);
    if (pin < 0 || !tr) continue;
    const v = pin >= A && analog.has(pin - A) ? r.adc.channelValues[pin - A] ?? 0 : r.probe(pin).output ? (r.isHigh(pin) ? 5 : 0) : r.probe(pin).high ? 5 : 0;
    if (tr[tr.length - 1][1] !== v) tr.push([now, v]);
    const keep = now - 16e6 * 6;
    while (tr.length > 2 && tr[1][0] < keep) tr.shift();
  }
  const c = $<HTMLCanvasElement>('#scope-canvas');
  c.width = c.clientWidth;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b1a14';
  g.fillRect(0, 0, c.width, c.height);
  const spanC = scope.span * 16e6;
  const t0 = now - spanC;
  g.strokeStyle = '#1f3d31';
  g.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    g.beginPath();
    g.moveTo((c.width * i) / 10, 0);
    g.lineTo((c.width * i) / 10, c.height);
    g.stroke();
  }
  const active = scope.pins.filter((p) => p >= 0);
  const laneH = c.height / Math.max(1, active.length);
  const info: string[] = [];
  active.forEach((pin, lane) => {
    const tr = scope.traces.get(pin) ?? [];
    const col = SCOPE_COLORS[scope.pins.indexOf(pin)];
    const y = (v: number) => lane * laneH + laneH - 6 - (v / 5) * (laneH - 14);
    g.strokeStyle = col;
    g.lineWidth = 1.6;
    g.beginPath();
    let level = 0;
    for (const [cy, v] of tr) if (cy <= t0) level = v;
    g.moveTo(0, y(level));
    let rises = 0, high = 0, lastT = t0;
    for (const [cy, v] of tr) {
      if (cy <= t0) continue;
      const x = ((cy - t0) / spanC) * c.width;
      g.lineTo(x, y(level));
      g.lineTo(x, y(v));
      if (level >= 2.5) high += cy - lastT;
      if (v > level && v >= 2.5) rises++;
      level = v;
      lastT = cy;
    }
    if (level >= 2.5) high += now - lastT;
    g.lineTo(c.width, y(level));
    g.stroke();
    g.fillStyle = col;
    g.font = '10px monospace';
    g.fillText(pin >= A ? 'A' + (pin - A) : 'D' + pin, 4, lane * laneH + 12);
    const f = rises / scope.span;
    info.push(`<span style="color:${col}">■</span> ${pin >= A ? 'A' + (pin - A) : 'D' + pin} : ${f >= 1 ? (f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(1) + ' Hz') : '—'} · ${t('haut')} ${Math.round((high / spanC) * 100)} %`);
  });
  $('#scope-info').innerHTML = `${t('Largeur de l’écran')} : ${scope.span >= 1 ? scope.span + ' s' : scope.span * 1000 + ' ms'} &nbsp; ${info.join(' &nbsp; ')}`;
}
/* ---------------- Logic analyzer, decoded ---------------- */
let busLog: BusLog | null = null;
const busFilter = new Set<Bus>(['i2c', 'spi', 'uart']);
function busNames(sim: typeof analysis.sim): (bus: Bus, id: number) => string {
  return (bus, id) => {
    const hex = '0x' + id.toString(16).toUpperCase().padStart(2, '0');
    if (bus === 'i2c') {
      const p = ed.circuit.parts.find((x) => (x.type === 'lcd' && (x.i2cAddr ?? 0x27) === id && x.lcdBus !== 'parallele') || (x.type === 'oled' && (x.i2cAddr ?? 0x3c) === id));
      if (p) return `${p.type === 'lcd' ? 'LCD' : 'OLED'} ${hex} (${partLabel(ed.circuit, p)})`;
      const known: Record<number, string> = { 0x68: ed.circuit.parts.some((x) => x.type === 'rtc') ? 'Horloge RTC' : 'MPU6050', 0x69: 'MPU6050', 0x57: 'EEPROM', ...Object.fromEntries(ed.circuit.parts.filter((x) => x.type === 'ht16k33').map((x) => [x.i2cAddr ?? 0x70, partLabel(ed.circuit, x)])) };
      return `${known[id] ?? 'Adresse'} ${hex}`;
    }
    const m = sim.mods.find((x) => [x.pins.CS, x.pins.SDA, x.pins.T_CS].includes(id));
    const p = m && ed.circuit.parts.find((x) => x.id === m.id);
    return p ? `${p.type === 'rfid' ? 'RFID RC522' : p.type === 'sd' ? 'Carte SD' : p.type === 'tft' ? 'TFT' : p.type === 'touch' ? 'Tactile' : partLabel(ed.circuit, p)} (CS ${pinName(id)})` : `SPI CS ${pinName(id)}`;
  };
}
function busFrame() {
  if (!busLog || !runner || $('#bus').hidden) return;
  busLog.flush(runner.cpu.cycles);
  renderBus($('#bus'), busLog, runner.cpu.cycles, busFilter);
}
$('#bus-toggle').onclick = () => {
  $('#bus').hidden = !$('#bus').hidden;
  busFrame();
};
$('#bus').addEventListener('change', (e) => {
  const b = (e.target as HTMLElement).dataset.bus as Bus | undefined;
  if (!b) return;
  (e.target as HTMLInputElement).checked ? busFilter.add(b) : busFilter.delete(b);
  busFrame();
});
$('#bus-pause').onclick = () => {
  if (!busLog) return;
  busLog.paused = !busLog.paused;
  $('#bus-pause').textContent = busLog.paused ? '▶ ' + t('Reprendre') : '⏸ ' + t('Figer');
};
$('#bus-clear').onclick = () => (busLog?.clear(), busFrame());
$('#bus-copy').onclick = () => {
  const txt = (busLog?.events ?? []).map((e) => `${(e.t0 / 16e6).toFixed(4)} s\t${e.bus}\t${e.who}\t${decode(e)}`).join('\n');
  void navigator.clipboard?.writeText(txt).then(() => setStatus(t('Journal copié'), 'ok')).catch(() => undefined);
};

$('#scope-toggle').onclick = () => {
  $('#scope').hidden = !$('#scope').hidden;
  scopeControls();
  if (runner) watchScope(runner);
};

/* ---------------- Step by step ---------------- */
let lastLit: string | null = null;
const step = { on: false, ids: [] as string[], vars: [] as { name: string; type: string }[], addr: new Map<number, number>(), auto: 0, mode: 'pause' as 'pause' | 'run' };
/** The value of each variable of the running program, as text (by name). */
function varValues(r: AVRRunner): Map<string, string> {
  const out = new Map<string, string>();
  step.vars.forEach((v, i) => {
    const a = step.addr.get(i);
    if (a === undefined) return;
    let val = '';
    if (v.type === 'Texte') val = '« ' + r.readString(a) + ' »';
    else if (v.type === 'ListeTexte') val = Array.from({ length: 4 }, (_, k) => '« ' + r.readString(a + k * 6) + ' »').join(', ') + '…';
    else if (v.type === 'Liste') val = '[' + Array.from({ length: 6 }, (_, k) => +r.readFloat(a + k * 4).toPrecision(6)).join(', ') + ', …]';
    else val = String(+r.readFloat(a).toPrecision(6));
    out.set((v as { label?: string }).label ?? v.name, val.replace(/(\d)\.(\d)/g, '$1,$2'));
  });
  return out;
}
function showVars(r: AVRRunner, target = '#st-vars') {
  if ($(target).querySelector('input')) return; // a value is being typed
  const rows = [...varValues(r)].map(([name, val]) => `<tr><td>${esc(name)}</td><td class="lv-val" data-var="${esc(name)}" tabindex="0" title="${esc(t('Clique pour changer la valeur'))}">${esc(val)}</td></tr>`);
  $(target).innerHTML = rows.join('') || `<tr><td>${t('Pas de variable')}</td></tr>`;
}
/* ---- Changing a variable while the program runs ---- */
let varWrites: (() => void)[] = []; // done when the program is between two blocks
const flushWrites = () => {
  const w = varWrites;
  varWrites = [];
  for (const f of w) f();
};
/** Several values are separated by « ; » (lists). */
function setVar(r: AVRRunner, name: string, text: string): string | null {
  const i = step.vars.findIndex((v) => ((v as { label?: string }).label ?? v.name) === name);
  const a = step.addr.get(i);
  if (i < 0 || a === undefined) return t('La variable n’est pas encore prête : attends que le programme démarre.');
  const type = step.vars[i].type;
  if (type === 'Texte' || type === 'ListeTexte') {
    const parts = type === 'Texte' ? [text] : text.split(';').slice(0, 4).map((x) => x.trim());
    varWrites.push(() => {
      if (runner !== r) return;
      if (!parts.every((p, k) => r.writeString(a + k * 6, p, step.addr.get(126)))) setStatus(t('Pas assez de mémoire libre pour ce texte'), 'err');
    });
  } else {
    const nums = (type === 'Liste' ? text.split(';').slice(0, 6) : [text]).map((x) => Number(x.trim().replace(',', '.') || NaN));
    if (nums.some((n) => !Number.isFinite(n))) return t('Écris un nombre, par exemple 12 ou 21,5');
    nums.forEach((n, k) => r.writeFloat(a + k * 4, n)); // at once: no need to wait for the end of an « attendre »
  }
  if (r.paused) flushWrites();
  return null;
}
for (const id of ['#lv-table', '#st-vars']) {
  const edit = (cell: HTMLElement) => {
    const r = runner;
    const name = cell.dataset.var!;
    const type = step.vars.find((v) => ((v as { label?: string }).label ?? v.name) === name)?.type;
    if (!r || type === undefined) return;
    const now = varValues(r).get(name) ?? '';
    const input = document.createElement('input');
    input.className = 'lv-edit';
    input.value = type === 'Liste' ? now.replace(/^\[|, …\]$/g, '').replace(/, /g, ' ; ') : type === 'ListeTexte' ? now.replace(/…$/, '').replace(/« | »/g, '').replace(/, /g, ' ; ') : now.replace(/^« | »$/g, '');
    cell.replaceChildren(input);
    input.focus();
    input.select();
    let done = false;
    const end = (ok: boolean) => {
      if (done) return;
      done = true;
      const text = input.value;
      input.remove();
      if (ok && runner === r) {
        const err = setVar(r, name, text);
        setStatus(err ?? `${name} = ${text}`, err ? 'err' : 'ok');
      }
      if (runner) showVars(runner, id);
    };
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') end(true);
      else if (e.key === 'Escape') end(false);
    };
    input.onblur = () => end(true);
  };
  const cellOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('.lv-val');
  // pointerdown, not click: the table is redrawn several times a second
  $(id).addEventListener('pointerdown', (e) => {
    const c = cellOf(e);
    if (!c || (e.target as HTMLElement).tagName === 'INPUT') return;
    e.preventDefault();
    edit(c);
  });
  $(id).addEventListener('keydown', (e) => e.key === 'Enter' && cellOf(e) && edit(cellOf(e)!));
}
/** During the simulation, a small label on each block that sets or changes a variable shows its value now. */
let varBadges = true;
function showVarBadges(r: AVRRunner | null, past?: string) {
  let layer = document.getElementById('var-badges');
  if ((!r && past === undefined) || !varBadges) {
    layer?.remove();
    return;
  }
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'var-badges';
    document.body.appendChild(layer);
  }
  const vals = past === undefined ? varValues(r!) : new Map(past.split('\n').map((x) => [x.slice(0, x.indexOf(' = ')), x.slice(x.indexOf(' = ') + 3)] as [string, string]));
  const area = $('#blockly').getBoundingClientRect();
  let html = '';
  for (const b of ws.getAllBlocks(false)) {
    if (!['variables_set', 'math_change'].includes(b.type)) continue;
    const name = b.getField('VAR')?.getText();
    const val = name ? vals.get(name) : undefined;
    if (val === undefined) continue;
    const box = (b as Blockly.BlockSvg).getSvgRoot().getBoundingClientRect();
    if (box.right < area.left || box.top > area.bottom || box.bottom < area.top || box.left > area.right) continue;
    html += `<div class="var-badge" style="left:${Math.round(Math.min(box.right + 4, area.right - 60))}px;top:${Math.round(box.top + 2)}px;transform:translateX(min(0px, calc(${Math.round(area.right - Math.min(box.right + 4, area.right - 60) - 6)}px - 100%)))">${esc(name!)} = ${esc(val.length > 24 ? val.slice(0, 24) + '…' : val)}</div>`;
  }
  layer.innerHTML = html;
}
/** The step-by-step buttons and the variables are in a panel that may be closed or out of sight. */
function showStepbar() {
  $('#stepbar').hidden = false;
  setPanel('vars', true);
  requestAnimationFrame(() => $('#stepbar').scrollIntoView({ block: 'nearest' })); // once the variables are in
}
/* Where the time goes: each block says when it starts, the time until the next one is its own. */
let speed: { t0: number; bus0: number; last: number; id: string; self: Map<string, number>; bus: Map<string, number>; turns: number; busLast: number; pictures: number; busAt: number; first: string; on: boolean } | null = null;
function speedStart(r: AVRRunner) {
  const first = ws.getBlocksByType('arduino_programme', false)[0]?.getInputTargetBlock('LOOP')?.id ?? '';
  speed = { t0: r.cpu.cycles, bus0: r.busCycles, last: r.cpu.cycles, id: '', self: new Map(), bus: new Map(), busLast: r.busCycles, turns: 0, pictures: 0, busAt: r.busCycles, first, on: false };
}
function speedMark(r: AVRRunner, id: string) {
  if (!speed) return;
  const now = r.cpu.cycles;
  // the measure begins with the first turn of the loop: the start of the program does not count
  if (id === speed.first) {
    if (!speed.on) Object.assign(speed, { on: true, t0: now, bus0: r.busCycles, busAt: r.busCycles, last: now });
    else {
      speed.turns++;
      if (r.busCycles - speed.busAt > 0) speed.pictures++;
      speed.busAt = r.busCycles;
    }
  }
  if (speed.on && speed.id) {
    speed.self.set(speed.id, (speed.self.get(speed.id) ?? 0) + now - speed.last);
    speed.bus.set(speed.id, (speed.bus.get(speed.id) ?? 0) + r.busCycles - speed.busLast);
  }
  speed.busLast = r.busCycles;
  speed.last = now;
  speed.id = id;
}
/* What the blocks did during the last run (whyblock.ts) */
let lastRun: Run | null = null, watchedNumber = 0, showRun = false;
const partSet = new Map<string, string | null>();
const OUTPUTS = ['led', 'rgb', 'servo', 'relay', 'motor', 'buzzer', 'display', 'seg7', 'seg4'];
/** The lamp, motor… that a block sets. */
function outputOf(id: string): string | null {
  const b = ws.getBlockById(id), part = b?.getField('PART') ? String(b.getFieldValue('PART')) : null;
  return part && !b!.getInput('DO') && OUTPUTS.includes(ed.circuit.parts.find((p) => p.id === part)?.type ?? '') ? part : null;
}
function drawRun() {
  document.getElementById('run-bar')?.remove();
  const { never, done } = paintRun(ws, showRun ? lastRun : null);
  if (!showRun) return;
  const bar = document.createElement('div');
  bar.id = 'run-bar';
  bar.innerHTML = `<span>${lastRun ? `<b>${done}</b> ${esc(t(done > 1 ? 'blocs joués' : 'bloc joué'))} · <b>${never}</b> ${esc(t(never > 1 ? 'jamais joués (en gris)' : 'jamais joué (en gris)'))}` : esc(t('Lance la simulation : les blocs jamais joués seront en gris.'))}</span>${never ? `<button data-a="next">${esc(t('Voir le suivant'))}</button>` : ''}<button data-a="off" title="${esc(t('Fermer'))}" aria-label="${esc(t('Fermer'))}">✕</button>`;
  bar.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'off') (showRun = false), drawRun();
    if (a !== 'next') return;
    const list = ws.getAllBlocks(true).filter((b) => (b as Blockly.BlockSvg).getSvgRoot().classList.contains('never')) as Blockly.BlockSvg[];
    const cur = list.indexOf(Blockly.common.getSelected() as Blockly.BlockSvg), b = list[(cur + 1) % list.length];
    b?.select();
    if (b) ws.centerOnBlock(b.id);
  };
  $('#blockly').appendChild(bar);
}
function toggleRun() {
  showRun = !showRun;
  if (showRun && !runner) goStep('programmer');
  drawRun();
}
/** « Pourquoi ce bloc ne fait rien ? » */
function askWhy(b: Blockly.Block) {
  if (lastRun && runner) lastRun.end = runner.cpu.cycles;
  const w = whyBlock(ws, b, lastRun, (x) => blockIssues.filter((i) => i.block.id === x.id).map((i) => i.text));
  whyDialog(b, w, {
    show: (id) => {
      ws.centerOnBlock(id);
      (ws.getBlockById(id) as Blockly.BlockSvg | null)?.select();
    },
    run: runner || codeOverride !== null ? undefined : () => $('#run').click(),
  });
}
Object.assign(window, { __why: askWhy, __toggleRun: toggleRun, __versus: () => versusDialog() }); // for the automatic tests
function stepTo(r: AVRRunner, n: number) {
  const id = step.ids[n];
  if (id && id !== lastLit) {
    lastLit = id;
    ws.highlightBlock(id);
  }
  if (id) speedMark(r, id);
  if (id && lastRun) {
    let part = partSet.get(id);
    if (part === undefined) partSet.set(id, (part = outputOf(id)));
    played(lastRun, id, r.cpu.cycles, part);
  }
  if (varWrites.length) flushWrites();
  const hit = !!id && !ba && breakpoints.has(id);
  if (hit) {
    step.on = true;
    step.mode = 'pause';
    clearInterval(step.auto);
    showStepbar();
    ws.centerOnBlock(id);
  }
  if (step.on && step.mode === 'pause') {
    r.paused = true;
    showVars(r);
    setStatus(hit ? t('Point d’arrêt atteint : regarde les variables, puis « Bloc suivant » ou « Continuer »') : 'En pause : clique sur « Bloc suivant »', 'busy');
  }
}
/* ---- Speed and pause of the simulation ---- */
let simSpeed = 1;
$<HTMLSelectElement>('#sim-speed').onchange = (e) => {
  simSpeed = Number((e.target as HTMLSelectElement).value) || 1;
  (simOut ?? mate)?.speed(simSpeed);
  if (runner) runner.speed = simSpeed;
  setStatus(simSpeed === 1 ? t('Simulation en temps réel') : `${t('Simulation')} ×${String(simSpeed).replace('.', ',')}`, 'ok');
};
$('#sim-pause').onclick = () => {
  if (!runner) return;
  rewound?.();
  runner.paused = !runner.paused;
  setIcon($('#sim-pause'), runner.paused ? 'play' : 'pause', '');
  $('#sim-pause').title = runner.paused ? t('Reprendre la simulation') : t('Mettre la simulation en pause');
  setStatus(runner.paused ? t('Simulation en pause') : t('Simulation reprise'), 'ok');
};
$('#step').onclick = () => {
  if (codeOverride !== null) return setStatus(t('Le pas à pas suit les blocs : reviens aux blocs pour l’utiliser.'), 'busy');
  const code = generate(true);
  refreshCode();
  step.on = true;
  step.mode = 'pause';
  setStatus('Compilation…', 'busy');
  lastCompiledCode = code;
  vscode.postMessage({ type: 'compile', code, fqbn: simFqbn() });
};
const resume = () => {
  rewound?.();
  if (runner) runner.paused = false;
  setStatus('Simulation en cours', 'ok');
};
$('#st-next').onclick = () => {
  clearInterval(step.auto);
  step.mode = 'pause';
  resume();
};
$('#st-auto').onclick = () => {
  clearInterval(step.auto);
  step.mode = 'pause';
  step.auto = window.setInterval(() => runner?.paused && resume(), 450);
  resume();
};
$('#st-run').onclick = () => {
  clearInterval(step.auto);
  step.mode = 'run';
  resume();
};
$('#st-pause').onclick = () => {
  clearInterval(step.auto);
  step.mode = 'pause';
};

/* ---------------- Power: current drawn and battery life ---------------- */
/** What the user wrote: the size of each battery, and the current read on a real multimeter (0: the one of the simulation). */
const batteries: Record<string, number> = (() => { try { return JSON.parse(localStorage.getItem('blocs-piles') ?? '{}'); } catch { return {}; } })();
const sizeOfSupply = (k: string) => (k === 'usb' ? 0 : batteries[k] || SUPPLIES[k].mAh);
/** The radio of an ESP32 is the greediest part of the board. */
const radioMA = () => (!onEsp() ? 0 : /\b(nowEnvoyer|wifiCreer|softAP|esp_now_\w+)\(/.test(codeNow()) ? 75 : /\b(wifiConnecter|wifiPortail|WiFi\.begin)\(/.test(codeNow()) ? 45 : 0);
const codeNow = () => codeOverride ?? lastCode;
const BOARD_MA: Record<string, number> = { uno: 45, nano: 20, mega: 75, esp32: 50, esp32s3: 60, s3n16r8: 65, esp32c3: 30, esp8266: 75, megapro: 60 };
/** The board when the microcontroller sleeps: what stays on (USB chip, regulator, ON LED). */
const BOARD_SLEEP_MA: Record<string, number> = { uno: 30, nano: 7, mega: 35, esp32: 8, esp32s3: 8, s3n16r8: 8, esp32c3: 3, esp8266: 20, megapro: 25 };
/** Most current each part can take (mA), for the estimate before simulating. */
function maxCurrent(p: CPart): number {
  const s = analysis.sim;
  switch (p.type) {
    case 'led': {
      return Math.min(40, s.leds.find((x) => x.id === p.id)?.mA ?? 0);
    }
    case 'rgb': return 39;
    case 'buzzer': return 30;
    case 'servo': return 250;
    case 'ultrasonic': return 15;
    case 'lcd': return 25;
    case 'oled': return 20;
    case 'display': return 60;
    case 'motor': return 400;
    case 'stepper': return 240;
    case 'strip': return (p.count ?? 8) * 60;
    case 'relay': return 70;
    case 'gas': return 150; // its little heater
    case 'light': case 'temp': case 'joystick': case 'pir': case 'dht': case 'rtc': case 'encoder': case 'sound': case 'flame': case 'soil': return 2;
    case 'tft': return 80;
    case 'ir': return 2;
    case 'dfplayer': return 100;
    case 'touch': return 2;
    case 'mpu': return 4;
    case 'bt': return 40;
    case 'rfid': return 26;
    case 'rain': case 'slide': return 2;
    case 'hx711': return 2;
    case 'seg7': return 8 * 14;
    case 'seg4': return 8 * 3;
    case 'ht16k33': return 60;
    case 'tm1637': return p.digits === 6 ? 80 : 60;
    case 'max7219': return 120;
    case 'pca9685': return 10; // the board alone; the servos depend on what is plugged in
    case 'sd': return 50;
    default: return 0;
  }
}
/** The mean of each part since the start of the simulation. */
const powerParts = new Map<string, number>();
const power = { now: 0, sum: 0, n: 0, peak: 0, hist: [] as number[], asleep: false };
/** Graph of the current during the simulation (last ~20 s) + the battery draining at that pace. */
function drawPowerGraph(mAh: number) {
  const c = document.querySelector<HTMLCanvasElement>('#power-graph');
  const g = c?.getContext('2d');
  if (!c || !g) return;
  const W = (c.width = c.clientWidth * 2 || 560), H = (c.height = 160);
  const cs = getComputedStyle(document.body);
  const fg = cs.getPropertyValue('--fg').trim() || '#ddd', acc = cs.getPropertyValue('--primary').trim() || '#2d8cff';
  g.clearRect(0, 0, W, H);
  const h = power.hist, top = Math.max(50, ...h) * 1.15;
  g.strokeStyle = fg; g.globalAlpha = 0.15; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, (H * i) / 4); g.lineTo(W, (H * i) / 4); g.stroke(); }
  g.globalAlpha = 1;
  if (h.length > 1) {
    g.beginPath();
    h.forEach((v, i) => { const x = (i / 299) * W, y = H - (v / top) * H; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = acc; g.lineWidth = 3; g.stroke();
    g.lineTo(((h.length - 1) / 299) * W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = acc; g.globalAlpha = 0.15; g.fill(); g.globalAlpha = 1;
  }
  g.fillStyle = fg; g.font = '20px sans-serif';
  g.fillText(`${Math.round(top)} mA`, 6, 22);
  // battery bar: how much is left after 1 h, 1 day, 1 week at the average pace
  const b = document.querySelector<HTMLElement>('#power-batt');
  if (!b) return;
  const avg = power.n ? power.sum / power.n : 0;
  if (!mAh || !avg) return void (b.innerHTML = '');
  const left = (hours: number) => Math.max(0, Math.round(100 - ((avg * hours) / mAh) * 100));
  b.innerHTML = [[1, '1 h'], [8, '8 h'], [24, '1 jour'], [168, '1 semaine']].map(([hr, l]) => { const v = left(hr as number); return `<div class="bar-row"><span>${t('Après')} ${l}</span><span class="bar"><i style="width:${v}%;${v < 20 ? 'background:#e5484d' : ''}"></i></span><span>${v} %</span></div>`; }).join('');
}
function renderPower() {
  const supply = $<HTMLSelectElement>('#supply').value;
  const apart = fedApart(ed.circuit), own = ed.circuit.parts.filter((p) => !apart.has(p.id)), fed = ed.circuit.parts.filter((p) => apart.has(p.id));
  const max = BOARD_MA[board.id] + own.reduce((a, p) => a + maxCurrent(p), 0), other = fed.reduce((a, p) => a + maxCurrent(p), 0);
  const avg = power.n ? power.sum / power.n : 0;
  const { name, volts, worn } = SUPPLIES[supply], mAh = sizeOfSupply(supply);
  const life = (mA: number) => lifeText(mAh, mA, t);
  const lines = [runner ? `${t('Maintenant')} : <b>${Math.round(power.now)} mA</b> · ${t('moyenne')} : ${Math.round(avg)} mA · ${t('pic')} : ${Math.round(power.peak)} mA` : t('Lance la simulation pour mesurer la consommation.'), `${t('Au maximum (tout allumé)')} : ${Math.round(max)} mA`];
  if (runner && power.asleep) lines.push(`💤 <b>${t('La carte dort')}</b> (${t('bloc « dormir »')})`);
  if (mAh) lines.push(`${t('Autonomie sur')} ${name} : ≈ <b>${life(runner && avg ? avg : max)}</b>${runner && avg ? '' : ' (' + t('au maximum') + ')'}`);
  else lines.push(t('Sur l’USB, l’ordinateur donne au plus 500 mA.'));
  // Which power supply the project needs, from what it draws at most (max)
  const motorised = own.some((p) => ['motor', 'servo', 'stepper'].includes(p.type));
  const big = max > 900 || motorised;
  const advice = big
    ? 'une alimentation 5 V 2 A (chargeur USB 2 A), et pour les moteurs et servos une alimentation séparée avec le GND commun à l’Arduino'
    : max > 400
      ? 'un chargeur USB de téléphone (5 V, 1 A ou plus) : le port de l’ordinateur (500 mA) ne suffit plus'
      : 'le port USB de l’ordinateur suffit';
  lines.push(`${t('Alimentation conseillée')} (${Math.round(max)} mA au maximum) : <b>${esc(t(advice))}</b>`);
  if (mAh && !ws.getBlocksByType('arduino_sleep', false).length) lines.push(`💡 ${esc(t('Sur pile : le bloc « dormir … secondes » (Temps) met la carte en veille entre deux mesures.'))}${board.id === 'uno' ? ' ' + esc(t('Sur une Uno la carte garde ~30 mA même endormie : une Nano (≈ 7 mA) ou une Pro Mini tiennent bien plus longtemps.')) : ''}`);
  if (supply === '9v' && max > 100) lines.push(t('Une pile 9 V ne tient pas longtemps à ce régime : prends 4 piles AA ou une batterie USB.'));
  const warn: string[] = [];
  // Battery voltage: a fresh pile gives its nominal voltage; a worn one sags (9 V → 7 V, 4 AA → 4,2 V)
  const weak = $<HTMLInputElement>('#weak').checked;
  const vin = weak && worn ? worn : volts, least = onEsp() ? 3.4 : 4.8;
  if (supply !== 'usb') {
    const I = runner && avg ? avg : max;
    // The Uno's regulator turns the extra voltage into heat: P = (Vin − 5 V) × I
    const watts = Math.max(0, vin - 5) * (I / 1000);
    const temp = 25 + watts * 30; // rough estimate for a small board, in °C
    lines.push(`${t('Tension d’alimentation')} : <b>${vin.toFixed(1).replace('.', ',')} V</b> · ${t('régulateur')} : ≈ <b>${Math.round(temp)} °C</b>`);
    if (vin < least) warn.push(t('Tension trop basse : l’Arduino peut redémarrer tout seul. Change les piles ou prends une alimentation 5 V.'));
    if (temp > 60) warn.push(t('Le régulateur chauffe beaucoup : une pile 9 V transforme l’excès de tension en chaleur. Préfère 4 piles AA ou une alimentation 5 V.'));
  }
  if (fed.length) lines.push(`${t('Alimentation à part')} (${esc(fed.map((p) => partLabel(ed.circuit, p)).join(', '))}) : ${Math.round(other)} mA ${t('au maximum')}`);
  if (other > 700) warn.push(t('Le module Power MB V2 donne 700 mA au plus : prends une vraie alimentation 5 V 2 A pour tout ça.'));
  if (max > 500) warn.push(t('Plus de 500 mA : l’USB ne suffit pas, prends une alimentation externe.'));
  if (own.some((p) => ['motor', 'servo', 'stepper'].includes(p.type))) warn.push(t('Les moteurs et les servos tirent beaucoup de courant : en vrai, donne-leur leur propre alimentation (GND commun avec l’Arduino).'));
  if (own.some((p) => p.type === 'strip' && (p.count ?? 8) > 8)) warn.push(t('Un long ruban LED à pleine luminosité tire beaucoup : baisse la luminosité ou alimente-le à part.'));
  // what draws the most (estimate per part): the first place to save battery
  const parts = ed.circuit.parts.map((p) => ({ name: partLabel(ed.circuit, p), mA: maxCurrent(p) })).filter((x) => x.mA > 0).sort((a, b) => b.mA - a.mA);
  const top = parts[0]?.mA ?? 1;
  const bilan = parts.length ? `<details class="bilan"><summary>${esc(t('Qui consomme le plus ?'))}</summary>${parts.map((x) => `<div class="bar-row"><span>${esc(x.name)}</span><span class="bar"><i style="width:${Math.round((x.mA / top) * 100)}%"></i></span><span>${Math.round(x.mA)} mA</span></div>`).join('')}</details>` : '';
  $('#power').innerHTML = lines.map((l) => `<div>${l}</div>`).join('') + warn.map((w) => `<div class="warn">⚠ ${esc(w)}</div>`).join('') + (power.hist.length ? `<canvas id="power-graph" title="${esc(t('Courant pendant la simulation'))}"></canvas>${mAh ? `<div class="hint">${esc(t('Pile restante à ce rythme'))} :</div><div id="power-batt"></div>` : ''}` : '') + bilan;
  if (power.hist.length) drawPowerGraph(mAh);
}
/** « Autonomie »: the battery, what draws the most, and the waits turned into sleeps. */
function batteryDialog() {
  document.getElementById('batt-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'batt-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>🔋 ${esc(t('Autonomie'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="insp-row"><label>${esc(t('Alimentation'))} <select data-f="kind">${Object.entries(SUPPLIES).filter(([k]) => k !== 'usb').map(([k, s]) => `<option value="${k}">${esc(t(s.name))} · ${String(s.volts).replace('.', lang === 'en' ? '.' : ',')} V</option>`).join('')}</select></label>
      <label><input type="number" data-f="size" min="10" max="100000" step="50"> mAh</label><button data-a="run"></button></div>
    <div class="batt-big"></div><h4>${esc(t('Ce qui consomme le plus'))}</h4><div class="batt-parts"></div><h4>${esc(t('Pour durer plus longtemps'))}</h4><div class="batt-tips"></div>
    <details><summary>${esc(t('J’ai mesuré le courant au multimètre'))}</summary><div class="insp-row"><label>${esc(t('Courant moyen'))} <input type="number" data-f="real" min="0" step="0.1"> mA</label></div><p class="hint">${esc(t('Coupe le fil + de la pile et mets le multimètre à la place, sur le calibre mA. Cette valeur remplace celle de la simulation, qui reste une estimation.'))}</p></details></div>`;
  document.body.appendChild(box);
  const q = <E extends HTMLElement>(x: string) => box.querySelector<E>(x)!, kind = q<HTMLSelectElement>('[data-f=kind]'), size = q<HTMLInputElement>('[data-f=size]'), real = q<HTMLInputElement>('[data-f=real]');
  const supply = $<HTMLSelectElement>('#supply');
  kind.value = supply.value === 'usb' ? 'aa' : supply.value;
  real.value = batteries.real ? String(batteries.real) : '';
  const keep = () => { try { localStorage.setItem('blocs-piles', JSON.stringify(batteries)); } catch { /* full */ } };
  /** The waits of the main loop, one second or more: nothing listens meanwhile. */
  const waits = () => {
    const all: Wait[] = ws.getBlocksByType('arduino_delay', false).filter((b) => b.isEnabled()).flatMap((b) => {
      const n = b.getInputTargetBlock('MS');
      let p: Blockly.Block | null = b, turns = false;
      while (p) {
        const up: Blockly.Block | null = p.getSurroundParent();
        if (up?.type === 'arduino_sequence') return []; // it does not hold the rest: the board stays awake
        // the first block of the list tells which part of the programme it is in
        if (up?.type === 'arduino_programme') { let top: Blockly.Block = p; while (top.getPreviousBlock() && top.getPreviousBlock() !== up) top = top.getPreviousBlock()!; turns = up.getInputTargetBlock('LOOP') === top; }
        p = up;
      }
      return n?.type === 'math_number' && turns ? [{ id: b.id, ms: Number(n.getFieldValue('NUM')) }] : [];
    });
    return { long: all.filter((w) => w.ms >= 1000), pass: all.reduce((a, w) => a + w.ms, 0) * 1.03 + 20 };
  };
  const draw = () => {
    const k = kind.value, mAh = sizeOfSupply(k), measured = runner && power.n > 20, own = ed.circuit.parts.filter((p) => !fedApart(ed.circuit).has(p.id));
    if (document.activeElement !== size) size.value = String(mAh);
    const avg = batteries.real || (measured ? power.sum / power.n : BOARD_MA[board.id] + radioMA() + own.reduce((a, p) => a + maxCurrent(p), 0));
    q('[data-a=run]').textContent = runner ? '⏹ ' + t('Arrêter la simulation') : '▶ ' + t('Mesurer dans la simulation');
    q('.batt-big').innerHTML = `<b>≈ ${lifeText(mAh, avg, t)}</b><span>${avg.toFixed(avg < 10 ? 1 : 0).replace('.', lang === 'en' ? '.' : ',')} mA · ${esc(t(batteries.real ? 'mesuré au multimètre' : measured ? 'en moyenne dans la simulation' : 'au maximum : lance la mesure pour la vraie moyenne'))}</span>`;
    const l = (measured ? [...powerParts].map(([id, v]) => [id, v / power.n] as [string, number]) : [['', BOARD_MA[board.id] + radioMA()] as [string, number], ...own.map((p) => [p.id, maxCurrent(p)] as [string, number])])
      .filter(([, v]) => v >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const nameOf = (id: string) => { const p = ed.circuit.parts.find((x) => x.id === id); return p ? partLabel(ed.circuit, p) : `${t('La carte')}${radioMA() ? ' + Wi-Fi' : ''}`; };
    q('.batt-parts').innerHTML = l.map(([id, v]) => `<div class="bar-row"><span>${esc(nameOf(id))}</span><span class="bar"><i style="width:${Math.round((v / l[0][1]) * 100)}%"></i></span><span>${v < 10 ? v.toFixed(1).replace('.', lang === 'en' ? '.' : ',') : Math.round(v)} mA</span></div>`).join('');
    // the sleeps
    const { long, pass } = waits(), full = BOARD_MA[board.id], rest = BOARD_SLEEP_MA[board.id] ?? 30, radio = radioMA() > 0, tips: string[] = [];
    const servo = own.some((p) => ['servo', 'motor', 'stepper'].includes(p.type));
    if (codeOverride !== null) tips.push(`<p class="hint">${esc(t('Ton programme est écrit en C++ : les réglages en un clic marchent avec les blocs.'))}</p>`);
    else if (long.length && radio) tips.push(`<p class="hint">${esc(t('Ton programme utilise le Wi-Fi : en veille, la carte ne répondrait plus. Garde-la réveillée, ou allume le Wi-Fi seulement pour envoyer.'))}</p>`);
    else if (long.length) {
      const all = withSleep(avg, full, rest, long, pass);
      tips.push(`<div class="batt-tip main"><span><b>${esc(t('Dormir pendant les attentes'))}</b> ${esc(t('La carte se met en veille au lieu d’attendre réveillée.'))}${servo ? ' ' + esc(t('Un servo ne tient plus sa position pendant ce temps.')) : ''}</span><em>${lifeText(mAh, avg, t)} → ${lifeText(mAh, all, t)}</em><button class="primary" data-sleep="${long.map((w) => esc(w.id)).join(' ')}">${esc(t('Appliquer'))}</button></div>`);
      if (long.length > 1) for (const w of long) tips.push(`<div class="batt-tip"><span>${esc(t('attendre'))} ${w.ms / 1000} s</span><em>→ ${lifeText(mAh, withSleep(avg, full, rest, [w], pass), t)}</em><button data-see="${esc(w.id)}">${esc(t('Voir'))}</button><button data-sleep="${esc(w.id)}">${esc(t('Dormir'))}</button></div>`);
      tips.push(`<p class="hint">${esc(t('Pendant la veille, les boutons ne répondent pas et « temps écoulé » n’avance pas. Ctrl+Z pour revenir.'))}${/c3|s3/i.test(board.id) ? ' ' + esc(t('Sur cette carte, l’USB se coupe pendant la veille : pour renvoyer un programme, garde BOOT enfoncé en la branchant.')) : ''}</p>`);
    } else tips.push(`<p class="hint">${esc(t(ws.getBlocksByType('arduino_sleep', false).length ? 'La carte dort déjà pendant les longues attentes.' : 'Pas d’attente d’une seconde ou plus dans « répéter » : la carte ne peut pas dormir. Si elle mesure sans arrêt, ajoute « dormir … secondes » entre deux mesures.'))}</p>`);
    if (['uno', 'mega'].includes(board.id)) tips.push(`<p class="hint">${esc(t('Une Uno ou une Mega garde environ 30 mA même en veille (puce USB, LED ON). Pour des semaines sur pile, prends une Nano ou un ESP32.'))}</p>`);
    const html = tips.join('');
    if (q('.batt-tips').dataset.h !== html) (q('.batt-tips').innerHTML = html), (q('.batt-tips').dataset.h = html);
  };
  draw();
  const timer = window.setInterval(() => (box.isConnected ? draw() : clearInterval(timer)), 400);
  kind.onchange = () => ((supply.value = kind.value), renderPower(), draw());
  size.oninput = () => { const v = Number(size.value); if (v >= 10) (batteries[kind.value] = v), keep(), renderPower(), draw(); };
  real.oninput = () => ((batteries.real = Math.max(0, Number(real.value.replace(',', '.')) || 0)), keep(), draw());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return clearInterval(timer), box.remove();
    if (!el) return;
    if (el.dataset.a === 'run') return void (runner ? stopSim() : $('#run').click());
    if (el.dataset.see) return box.remove(), ws.centerOnBlock(el.dataset.see), (ws.getBlockById(el.dataset.see) as Blockly.BlockSvg | null)?.select();
    if (el.dataset.sleep) {
      if (runner) stopSim();
      Blockly.Events.setGroup(true);
      for (const id of el.dataset.sleep.split(' ')) {
        const b = ws.getBlockById(id) as Blockly.BlockSvg | null, n = b?.getInputTargetBlock('MS');
        if (!b || !n) continue;
        const s = Blockly.serialization.blocks.append({ type: 'arduino_sleep', inputs: { S: { shadow: { type: 'math_number', fields: { NUM: 1 } }, block: { type: 'math_number', fields: { NUM: Number(n.getFieldValue('NUM')) / 1000 } } } } }, ws) as Blockly.BlockSvg;
        const up = b.previousConnection?.targetConnection, down = b.getNextBlock();
        b.previousConnection.disconnect(), b.nextConnection?.disconnect();
        up?.connect(s.previousConnection);
        if (down) s.nextConnection!.connect(down.previousConnection!);
        b.dispose(false);
      }
      Blockly.Events.setGroup(false);
      setStatus(t('La carte dormira pendant ces attentes. Ctrl+Z pour annuler'), 'ok');
      draw();
    }
  };
}
$('#battery').onclick = batteryDialog;
$('#supply').onchange = () => renderPower();
$('#weak').onchange = () => renderPower();

/* ---------------- Simulation ---------------- */
let runner: AVRRunner | null = null;
const beeper = new Beeper();
const serialEl = $('#serial');
let keyButtons: ((down: boolean) => void)[] = [];
let cleanups: (() => void)[] = [];

function stopSim() {
  if (runner) tellSim({ state: 'off' });
  endScenario();
  if (runner && lastRun) lastRun.end = runner.cpu.cycles;
  runner?.stop();
  if (runner) mate?.stop();
  const wasOn = !!runner;
  runner = null;
  if (wasOn) faultsEnd();
  showVarBadges(null);
  if (showRun) drawRun();
  clearInterval(step.auto);
  ws.highlightBlock(null);
  beeper.set(0);
  keyButtons = [];
  for (const c of cleanups) c();
  cleanups = [];
  ed.locked = false;
  $('#lock-note').hidden = true;
  $('#lock-big').hidden = true;
  $('#stage-wrap').classList.remove('running');
  document.body.classList.remove('sim-on');
  $<HTMLButtonElement>('#stop').disabled = true;
  $<HTMLButtonElement>('#sim-pause').disabled = true;
  setIcon($('#sim-pause'), 'pause', '');
  const uno = ed.elementFor(UNO);
  closeBigScreen();
  uno.led13 = uno.led1 = false;
  phone?.close();
  phone = null;
  uno.ledTX = false;
  for (const part of ed.circuit.parts) {
    const el = ed.elementFor(part.id);
    if (!el) continue;
    if (part.type === 'led') el.value = false;
    if (part.type === 'buzzer') el.hasSignal = false;
    if (part.type === 'display') el.values = new Array(16).fill(0);
    if (part.type === 'seg4') el.values = new Array(32).fill(0);
    if (part.type === 'lcd') el.characters = new Uint8Array(part.rows === 4 ? 80 : 32).fill(32);
    if (part.type === 'oled') el.show(new Uint8Array(1024));
    if (part.type === 'rgb') el.ledRed = el.ledGreen = el.ledBlue = 0;
    if (part.type === 'strip') el.clear();
    if (part.type === 'relay') el.on = false;
  }
}

/* ---------------- Sensors that follow a curve ---------------- */
type Reading = Record<string, any>;
/** What the user can set on a part: sensor values, potentiometer, joystick, badge. */
function reading(p: CPart): Reading | null {
  const el = ed.elementFor(p.id) as any;
  const o: Reading = {};
  if (p.sensor !== undefined) o.sensor = p.sensor;
  if (p.sensor2 !== undefined) o.sensor2 = p.sensor2;
  if (p.type === 'pot') o.value = Number(el.value);
  if (p.type === 'joystick') (o.xValue = Number(el.xValue ?? 0)), (o.yValue = Number(el.yValue ?? 0));
  if (p.type === 'rfid') o.badge = el.badge ?? null;
  return Object.keys(o).length ? o : null;
}
/** The simulated sensor gives the readings measured on the real one (0 to 1). */
const calRaw = (cal: CPart['cal'], v: number): number | null => (cal?.lo === undefined || cal.hi === undefined ? null : (cal.lo + (cal.hi - cal.lo) * v) / 1023);
const allReadings = () => Object.fromEntries(ed.circuit.parts.map((p) => [p.id, reading(p)]).filter(([, r]) => r)) as Record<string, Reading>;
function setReading(id: string, o: Reading) {
  const p = ed.circuit.parts.find((x) => x.id === id);
  const el = p && (ed.elementFor(id) as any);
  if (!p || !el) return; // the part is no longer there
  for (const [k, v] of Object.entries(o)) {
    if (k === 'sensor' || k === 'sensor2') p[k] = v;
    else el[k] = v;
  }
  ed.syncSensor(id);
  if ('value' in o || 'xValue' in o) el.dispatchEvent(new CustomEvent('input', { detail: o.value }));
}
initFaults({
  ed, runner: () => runner, reading, setReading, esc, start: () => $('#run').click(),
  addr: (p) => (p.type === 'lcd' ? p.i2cAddr ?? 0x27 : p.type === 'oled' ? p.i2cAddr ?? 0x3c : p.type === 'ht16k33' ? p.i2cAddr ?? 0x70 : p.type === 'pca9685' ? p.i2cAddr ?? 0x40 : i2cOf(p) ?? null),
});
ed.onLockedWire = (id) => faultsOn() && toggleWire(id);
function followCurves(r: AVRRunner, appliers: (() => void)[]) {
  const parts = ed.circuit.parts.filter((p) => p.curves && Object.keys(p.curves).length);
  if (!parts.length) return;
  const back = parts.map((p) => [p.id, reading(p)!] as const);
  cleanups.push(() => back.forEach(([id, o]) => setReading(id, o)));
  // every 20 ms of the program's time
  const tick = () => {
    if (runner !== r) return;
    const s = r.cpu.cycles / 16e6;
    for (const p of parts) {
      const o: Reading = {};
      for (const { key, min, max } of sensorRanges(p)) {
        const c = p.curves![key];
        if (!c) continue;
        const v = Math.max(min, Math.min(max, curveAt(c, s)));
        o[key === 'pot' ? 'value' : key] = ['temp', 'dht'].includes(p.type) ? Math.round(v * 10) / 10 : Math.round(v);
      }
      setReading(p.id, o);
    }
    for (const a of appliers) a();
    r.cpu.addClockEvent(tick, 320000);
  };
  tick();
}

/* ---------------- Scenarios: what the user does, recorded then replayed ---------------- */
let scenarios: Scenario[] = [];
const scResults = new Map<string, ScResult>(); // shown in the window, not kept
let scQueue: Scenario[] = [], scFast = false;
let scNext: { play?: Scenario } | null = null; // for the next start of the simulation
let scRun: { mode: 'rec' | 'play'; serial: string; rec: Scenario; r: AVRRunner; seen: Seen; done?: boolean } | null = null;
const scRaw = new Map<string, (d: any) => void>(); // inputs that are neither an event nor a value (touch screen)
const scNote = (e: Omit<ScEvent, 'c'>) => scRun?.mode === 'rec' && scRun.rec.ev.push({ c: scRun.r.cpu.cycles, ...JSON.parse(JSON.stringify(e)) });
function scenarios_() {
  const notes: string[] = [];
  if (ed.circuit.parts.some((p) => p.noise)) notes.push(t('Un capteur a du bruit de mesure : ses valeurs changent à chaque fois, le résultat peut différer un peu.'));
  if (ed.circuit.parts.some((p) => p.type === 'rtc')) notes.push(t('L’horloge donne l’heure du moment : elle ne sera pas la même en rejouant.'));
  const go = (play?: Scenario) => {
      scNext = { play };
    $('#run').click();
  };
  const label = (id: string) => { const p = ed.circuit.parts.find((x) => x.id === id); return p ? partLabel(ed.circuit, p) : t('composant enlevé'); };
  for (const x of scResults.values()) x.old = x.code !== lastCode;
  scenarioDialog({
    list: scenarios, results: scResults, notes, record: () => go(), changed: scheduleSave, fast: scFast,
    play: (l, fast) => ((scFast = fast), (scQueue = l.slice(1)), go(l[0])),
    stages: (s) => stagesOf(s, label, t), move: moveStage,
    diffText: (d) => { const type = ed.circuit.parts.find((x) => x.id === d.id)?.type ?? '', a = sayLook(type, d.want, t), b = sayLook(type, d.got, t); return `${label(d.id)}, ${t('à')} ${(d.at / 16e6).toFixed(1).replace('.', ',')} s : ${a !== b && a && b ? `${b} (${t('avant')} : ${a})` : t('n’affiche pas la même chose')}`; },
    accept: (s, x) => ((s.serial = x.serial), (s.see = x.seen), scResults.delete(s.id), scheduleSave()),
  });
}
function startScenario(r: AVRRunner, sc: { play?: Scenario }, seed: number, appliers: (() => void)[], updaters: (() => void)[]) {
  const rec: Scenario = sc.play ?? { id: 's' + Date.now().toString(36), name: `${t('Scénario')} ${scenarios.length + 1}`, dur: 0, seed, init: allReadings(), ev: [], serial: '' };
  const run = (scRun = { mode: sc.play ? 'play' : 'rec', serial: '', rec, r, seen: {} } as NonNullable<typeof scRun>);
  // what the parts show, ten times per second of the program
  const shows = ed.circuit.parts.filter((p) => !reading(p) && !['button', 'keypad', 'resistor', 'breadboard', 'rtc'].includes(p.type));
  let look = 0;
  updaters.push(() => {
    if (r.cpu.cycles < look) return;
    look = r.cpu.cycles + 1.6e6;
    for (const p of shows) { const el = ed.elementFor(p.id); if (el) noteLook(run.seen, p.id, r.cpu.cycles, glimpse(el)); }
  });
  if (sc.play && scFast && !ba) setTimeout(() => runner === r && (r.speed = 4), 0);
  const bar = document.createElement('div');
  bar.id = 'sc-bar';
  bar.className = run.mode;
  bar.innerHTML = `<b></b><button>${esc(sc.play ? t('Arrêter') : t('Terminer'))}</button>`;
  bar.querySelector('button')!.onclick = () => {
    scQueue = [];
    if (runner === r) $('#stop').click();
  };
  $('#stage-wrap').after(bar);
  const fmt = (c: number) => (c / 16e6).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  updaters.push(() => (bar.querySelector('b')!.textContent = sc.play ? `▶ ${rec.name} : ${fmt(r.cpu.cycles)} / ${fmt(rec.dur)} s` : `⏺ ${t('Enregistrement')} : ${fmt(r.cpu.cycles)} s · ${rec.ev.length} ${t('actions')}`));
  cleanups.push(() => bar.remove());
  if (sc.play) {
    $('#stage-wrap').classList.add('replaying');
    cleanups.push(() => $('#stage-wrap').classList.remove('replaying'));
    r.schedule = rec.ev.map((e) => ({
      c: e.c,
      run: () => {
        if (e.p === 'serial') return sendSerial(e.d);
        if (e.k === 'raw') return scRaw.get(e.p)?.(e.d);
        if (e.k === 'set') return setReading(e.p, e.d), appliers.forEach((a) => a());
        const el = ed.elementFor(e.p) as any;
        (e.r ? el?.remote : el)?.dispatchEvent(new CustomEvent(e.n!, { detail: e.d }));
      },
    }));
    r.schedule.push({ c: rec.dur, run: () => ((r.paused = true), (run.done = true), setTimeout(() => runner === r && endReplay(run), 0)) });
    return;
  }
  // recording: the events of the parts, and their values looked at before each slice of the program
  for (const p of ed.circuit.parts) {
    const el = ed.elementFor(p.id) as any;
    for (const [target, r1] of [[el, undefined], [el?.remote, 1]] as [HTMLElement | null, 1 | undefined][])
      for (const n of SC_EVENTS) {
        const on = (e: Event) => scNote({ p: p.id, k: 'ev', n, ...(r1 ? { r: r1 } : {}), ...((e as CustomEvent).detail != null ? { d: (e as CustomEvent).detail } : {}) });
        target?.addEventListener(n, on);
        cleanups.push(() => target?.removeEventListener(n, on));
      }
  }
  const seen = new Map(Object.entries(rec.init).map(([id, o]) => [id, JSON.stringify(o)]));
  r.onBefore = () => {
    let changed = false;
    for (const p of ed.circuit.parts) {
      if (p.curves || p.type === 'rfid' || !seen.has(p.id)) continue; // curves replay by themselves, badges are events
      const o = reading(p)!, s = JSON.stringify(o);
      if (seen.get(p.id) === s) continue;
      seen.set(p.id, s);
      scNote({ p: p.id, k: 'set', d: o });
      changed = true;
    }
    if (changed) for (const a of appliers) a();
  };
}
/* ---- « Avant / après »: two versions of the program, the same presses ---- */
let lastPast: Rewind | null = null; // the pictures of the last run
interface Made { code: string; ids: string[]; vars: typeof step.vars }
let ba: { made: [Made, Made]; names: [string, string]; k: number; play: Scenario; rw: Rewind[]; serial: string[]; note: string } | null = null;
let baWant: { id: string; got: (p: Project) => void } | null = null;
/** The program of an old version, on the circuit of today. */
function oldProgram(old: Project): Made {
  const keep = ART.map((k) => state[k]), was = state.circuit, w = new Blockly.Workspace();
  try {
    for (const k of ART) if ((old as any)[k] !== undefined) (state as any)[k] = (old as any)[k];
    if ((old.circuit as Circuit)?.version === 2) state.circuit = old.circuit as Circuit; // the names of the parts, for the lists of the blocks
    Blockly.serialization.workspaces.load(old.workspace as any, w);
    const code = generateBlocks(true, w);
    return { code, ids: step.ids, vars: step.vars };
  } finally {
    ART.forEach((k, i) => ((state as any)[k] = keep[i]));
    state.circuit = was;
    w.dispose();
  }
}
function baStep() {
  const m = ba!.made[ba!.k];
  step.ids = m.ids;
  step.vars = m.vars;
  step.on = false;
  scNext = { play: { ...ba!.play, name: `${t(ba!.k ? 'Après' : 'Avant')} (${ba!.k + 1}/2)` } };
  lastCompiledCode = m.code;
  setStatus('Compilation…', 'busy');
  $<HTMLButtonElement>('#run').disabled = true;
  vscode.postMessage({ type: 'compile', code: m.code, fqbn: simFqbn() });
}
function baEnd(serial: string) {
  ba!.rw.push(lastPast!);
  ba!.serial.push(serial);
  stopSim();
  if (++ba!.k < 2) return baStep();
  const o = ba!;
  ba = null;
  if (beforeRun && curStep === 'simuler') goStep(beforeRun);
  beforeRun = null;
  refreshCode();
  setStatus(t('Les deux versions ont été jouées'), 'ok');
  void resultDialog({ names: o.names, rw: o.rw as [Rewind, Rewind], serial: o.serial as [string, string], circuit: ed.circuit, label: (p) => partLabel(ed.circuit, p), wires: $('#stage svg.wires').innerHTML, note: o.note }, versusDialog);
}
function versusDialog() {
  if (codeOverride !== null) return setStatus(t('« Avant / après » compare les blocs : reviens aux blocs pour l’utiliser.'), 'busy');
  document.getElementById('ba-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'ba-dlg';
  box.className = 'modal-dlg';
  const when = (h: (typeof historyItems)[number]) => (h.name ? `🔖 ${h.name}` : new Date(h.t).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }));
  let chosen = '';
  const draw = () => {
    const items = [...historyItems.filter((h) => h.name), ...historyItems.filter((h) => !h.name)];
    if (!items.some((h) => h.id === chosen)) chosen = items[0]?.id ?? '';
    box.innerHTML = `<div class="dr-panel" style="width:min(560px,94vw)"><div class="dr-head"><b>${esc(t('Avant / après'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      <p class="hint">${esc(t('Une ancienne version du programme et celle de maintenant sont jouées l’une après l’autre avec les mêmes appuis, puis montrées côte à côte.'))}</p>
      ${items.length ? `<div class="insp-row"><label>${esc(t('Avant'))} <select data-k="old">${items.map((h) => `<option value="${esc(h.id)}"${h.id === chosen ? ' selected' : ''}>${esc(when(h))}</option>`).join('')}</select></label></div>
      <div class="insp-row"><label>${esc(t('Appuis'))} <select data-k="sc"><option value="">${esc(t('aucun, regarder 8 secondes'))}</option>${scenarios.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${(s.dur / 16e6).toFixed(0)} s)</option>`).join('')}</select></label><button data-a="rec">⏺ ${esc(t('Enregistrer mes appuis'))}</button></div>` : `<p>${esc(t('Garde d’abord la version de maintenant. Change ensuite ton programme, puis reviens ici.'))}</p>`}
      <div class="insp-row"><button data-a="keep"${items.length ? '' : ' class="primary"'}>🔖 ${esc(t('Garder la version de maintenant'))}</button>${items.length ? `<button data-a="go" class="primary">${esc(t('Comparer'))}</button>` : ''}</div></div>`;
    const sel = box.querySelector<HTMLSelectElement>('[data-k=old]');
    if (sel) sel.onchange = () => (chosen = sel.value);
    const sc = box.querySelector<HTMLSelectElement>('[data-k=sc]');
    if (sc && scenarios.length) sc.value = scenarios[scenarios.length - 1].id;
  };
  historyDrawn = () => box.isConnected && draw();
  draw();
  document.body.appendChild(box);
  vscode.postMessage({ type: 'history', op: 'list' });
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && box.remove());
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close') box.remove();
    if (a === 'keep') {
      vscode.postMessage({ type: 'history', op: 'keep', name: `${t('Avant')} ${new Date().toLocaleTimeString('fr-FR', { timeStyle: 'short' })}`, current: currentProject() });
      setStatus(t('Version gardée : change ton programme, puis reviens dans « Avant / après »'), 'ok');
    }
    if (a === 'rec') {
      box.remove();
      scNext = {};
      $('#run').click();
    }
    if (a !== 'go') return;
    const item = historyItems.find((h) => h.id === chosen)!, sc = scenarios.find((s) => s.id === box.querySelector<HTMLSelectElement>('[data-k=sc]')!.value);
    box.remove();
    setStatus(t('Je prépare les deux versions…'), 'busy');
    baWant = { id: chosen, got: (old) => {
      if (runner) $('#stop').click();
      try {
        const A = oldProgram(old);
        generate(true);
        const B: Made = { code: generate(true), ids: step.ids, vars: step.vars };
        if (A.code === B.code) return refreshCode(), setStatus(t('Ces deux versions ont le même programme : rien à comparer'), 'ok');
        const init = allReadings(), long = sc && sc.dur > 28 * 16e6;
        const moved = JSON.stringify((old.circuit as Circuit)?.wires) !== JSON.stringify(ed.circuit.wires);
        ba = { made: [A, B], names: [when(item), t('maintenant')], k: 0, rw: [], serial: [], play: sc ? { ...sc, dur: Math.min(sc.dur, 28 * 16e6) } : { id: 'ba', name: '', dur: 8 * 16e6, seed: 7, init, ev: [], serial: '' },
          note: [moved ? t('Le montage a changé entre les deux : les deux programmes sont joués sur le montage de maintenant.') : '', long ? t('Seules les 28 premières secondes sont comparées.') : ''].filter(Boolean).join(' ') };
        baStep();
      } catch (err) {
        ba = null;
        refreshCode();
        setStatus(`${t('Cette version ne peut pas être jouée')} : ${(err as Error).message}`, 'err');
      }
    } };
    vscode.postMessage({ type: 'history', op: 'get', id: chosen });
  };
}
function endReplay(run: NonNullable<typeof scRun>) {
  if (ba) return baEnd(run.serial);
  const d = firstDiff(run.rec.serial, run.serial), parts = run.rec.see ? compareSeen(run.rec.see, run.seen, run.rec.dur) : [], bad = !!d || parts.length > 0;
  scResults.set(run.rec.id, { line: d, parts, serial: run.serial, seen: run.seen, code: lastCode, checked: !!run.rec.see || !!run.rec.serial.trim() });
  // a scenario of an older version, or whose steps were changed: this result is now the one to compare with
  if (!run.rec.see && !d) (run.rec.see = run.seen), (run.rec.serial ||= run.serial), scheduleSave();
  stopSim();
  const next = scQueue.shift();
  if (next) {
    scNext = { play: next };
    $('#run').click();
    return;
  }
  setStatus(t(bad ? 'Scénario rejoué : quelque chose a changé' : 'Scénario rejoué : même résultat que l’enregistrement'), bad ? 'busy' : 'ok');
  scenarios_();
}
/** The simulation stops: a recording is kept. */
function endScenario() {
  const run = scRun;
  scRun = null;
  scRaw.clear();
  if (run?.mode !== 'rec' || run.r.cpu.cycles < 1000) return;
  run.rec.dur = run.r.cpu.cycles;
  run.rec.serial = run.serial;
  run.rec.see = run.seen;
  scenarios.push(run.rec);
  scheduleSave();
  setTimeout(scenarios_, 0);
}

/* ---- The tests of the screen ---- */
let screenTests: ScreenTest[] = [];
const testResults = new Map<string, TestResult>();
let testRun: { ids: string[]; suggest?: boolean; hex?: string; back: ReturnType<typeof allReadings> } | null = null, testDraw: (() => void) | null = null;
const testsOpen = () => {
  testDraw = testDialog({
    parts: () => ed.circuit.parts, label: (p) => partLabel(ed.circuit, p), ranges: sensorRanges, tests: screenTests, results: testResults, changed: scheduleSave,
    run: (ids) => testStart({ ids, back: allReadings() }), suggest: () => testStart({ ids: [], suggest: true, back: allReadings() }), busy: () => (testRun ? testRun.ids[0] ?? '…' : null),
  }, t);
};
function testStart(run: NonNullable<typeof testRun>) {
  if (!run.ids.length && !run.suggest) return;
  for (const id of run.ids) testResults.delete(id);
  testRun = run;
  testDraw?.();
  $('#run').click();
}
function testStop() {
  if (!testRun) return;
  const back = testRun.back;
  testRun = null;
  Object.entries(back).forEach(([id, o]) => setReading(id, o));
  testDraw?.();
}
/** Plays the first test of the list with the program that starts; then the next one, from the start again. */
function testPlay(r: AVRRunner, updaters: (() => void)[]) {
  const run = testRun!, at = () => r.cpu.cycles / 16e6;
  r.speed = 8; // as fast as the computer can
  cleanups.push(() => (r.speed = simSpeed));
  const press = (id: string, down: boolean) => (ed.elementFor(id) as HTMLElement | null)?.dispatchEvent(new CustomEvent(down ? 'button-press' : 'button-release'));
  const next = () => setTimeout(() => {
    if (testRun !== run || runner !== r) return;
    Object.entries(run.back).forEach(([id, o]) => setReading(id, o));
    if (run.ids.length) startSim(run.hex!);
    else {
      stopSim();
      testStop();
      const ko = screenTests.filter((x) => testResults.get(x.id)?.ok === false).length, n = screenTests.filter((x) => testResults.has(x.id)).length;
      setStatus(run.suggest ? t('Tests écrits : relis-les, puis « Tout vérifier »') : ko ? `${ko} ${t('test(s) à revoir sur')} ${n}` : `✅ ${n} ${t('test(s) réussi(s)')}`, ko ? 'err' : 'ok');
    }
  }, 0);
  if (run.suggest) return testSuggest(r, updaters, press, next);
  const test = screenTests.find((x) => x.id === run.ids[0]);
  let i = 0, from = 0.4, held: string | null = null, over = false, looked = 0;
  const end = (ok: boolean, saw?: string) => {
    over = true;
    if (test) testResults.set(test.id, { ok, at: i, saw });
    run.ids.shift();
    testDraw?.();
    next();
  };
  updaters.push(() => {
    if (over || testRun !== run) return;
    const now = at();
    if (now < from) return;
    if (held) (press(held, false), (held = null), (from = now + 0.1), i++);
    const s = test?.steps[i];
    if (!s) return end(true);
    if (now < from) return;
    const p = ed.circuit.parts.find((x) => x.id === s.part), el = p && (ed.elementFor(p.id) as any);
    if (s.do === 'wait') (from = now + (s.value ?? 1)), i++;
    else if (!p || !el) return end(false, t('ce composant n’est plus là'));
    else if (s.do === 'press') press((held = p.id), true), (from = now + 0.2);
    else if (s.do === 'set') setReading(p.id, { [s.key === 'pot' ? 'value' : s.key ?? 'sensor']: s.value ?? 0 }), (from = now + 0.1), i++;
    else if (performance.now() - looked < 60) return; // reading the pixels of a screen takes time
    else {
      looked = performance.now();
      const good = s.do === 'see' ? shows(p, el, s.text ?? '') : s.do === 'notsee' ? !shows(p, el, s.text ?? '') : !!el.value === (s.do === 'on');
      if (good && s.do !== 'notsee' && s.do !== 'off') i++; // seen
      else if (good && now - from > 0.5) (from = now), i++; // still not there after half a second
      else if (!good && now - from > 3) return end(false, isScreen(p) ? linesOf(p, el)?.filter((x) => x.trim()).join(' ⏎ ') ?? undefined : undefined);
      if (i > (test!.steps.indexOf(s))) from = now;
    }
  });
}
/** « Écrire les tests pour moi »: what the screen shows today, at the start and after each button. */
function testSuggest(r: AVRRunner, updaters: (() => void)[], press: (id: string, down: boolean) => void, next: () => void) {
  const screens = ed.circuit.parts.filter(isScreen), buttons = ed.circuit.parts.filter((p) => p.type === 'button').slice(0, 4);
  const look = () => screens.map((p) => linesOf(p, ed.elementFor(p.id)) ?? []);
  const plan: { at: number; run: () => void }[] = [];
  let a: string[][] = [], before: string[][] = [], clock = 2.5;
  const steady = () => look().map((l, k) => l.map((x, n) => (a[k][n] === x ? x : ''))); // what moves by itself is left out
  const steps = (now: string[][], old?: string[][]) => now.flatMap((l, k) => l.map((x, n) => ({ x: x.trim(), was: old?.[k][n]?.trim(), id: screens[k].id })).filter((y) => y.x && !/\?/.test(y.x) && y.x !== y.was).slice(0, 2).map((y) => ({ do: 'see' as const, part: y.id, text: y.x })));
  const add = (name: string, list: ScreenTest['steps']) => list.length && screenTests.push({ id: 't' + Date.now().toString(36) + screenTests.length, name, steps: list });
  plan.push({ at: clock, run: () => (a = look()) }, { at: (clock += 1.2), run: () => { before = steady(); const s = steps(before); if (s.length) add(t('Au démarrage'), [{ do: 'wait', value: 2 }, ...s]); } });
  const past: ScreenTest['steps'] = [];
  for (const b of buttons) {
    plan.push({ at: (clock += 0.1), run: () => press(b.id, true) }, { at: (clock += 0.2), run: () => press(b.id, false) }, { at: (clock += 1), run: () => (a = look()) },
      { at: (clock += 1.2), run: () => {
        const now = steady(), s = steps(now, before);
        past.push({ do: 'press', part: b.id });
        if (s.length) add(`${partLabel(ed.circuit, b)}`, [{ do: 'wait', value: 2 }, ...past, ...s]);
        past.push({ do: 'wait', value: 1 });
        before = now;
      } });
  }
  // a screen made of pixels cannot be read: the user writes what must be there
  plan.push({ at: clock + 0.1, run: () => {
    const px = screens.find((p) => ['oled', 'tft'].includes(p.type));
    if (px) add(t('À compléter'), [{ do: 'wait', value: 2 }, ...(buttons[0] ? [{ do: 'press' as const, part: buttons[0].id }] : []), { do: 'see', part: px.id, text: '' }]);
    scheduleSave();
    next();
  } });
  updaters.push(() => { while (plan.length && plan[0].at <= r.cpu.cycles / 16e6) plan.shift()!.run(); });
}

/** The bar under the circuit that goes back in time: what happened is drawn on it, and one value can be followed from change to change. */
let rewound: (() => void) | null = null; // back to the present
let serialSeen: ((c: string) => void) | null = null;
function startRewind(r: AVRRunner) {
  // the pins that have a wire
  const wired = new Set(ed.circuit.wires.flatMap((w) => [w.a, w.b]).filter((x) => x.startsWith(UNO + ':')).map((x) => x.slice(UNO.length + 1)));
  const pins = boardPins().filter((n) => wired.has(pinName(n)));
  let line = '', lastLine = '';
  const rw = new Rewind(
    () => [UNO, ...ed.circuit.parts.map((p) => p.id)].map((id) => [id, ed.elementFor(id)] as [string, HTMLElement]).filter(([, el]) => el),
    () => [
      ['vars', [...varValues(r)].map(([n, v]) => `${n} = ${v}`).join('\n')],
      ['pins', pins.map((n) => `${pinName(n)} = ${r.probe(n).high ? 1 : 0}`).join('\n')],
      ['serial', lastLine],
    ],
  );
  type Mark = { at: number; k: 'do' | 'out' | 'say'; text: string };
  const marks: Mark[] = [], COLOR = { do: '#4a9eff', out: '#f0a12f', say: '#35b27d' };
  const at = () => r.cpu.cycles / 16e6;
  const mark = (k: Mark['k'], text: string) => (marks.push({ at: at(), k, text }), marks.length > 3000 && marks.splice(0, 500));
  const name = new Map(ed.circuit.parts.map((p) => [p.id, partLabel(ed.circuit, p)]));
  for (const p of ed.circuit.parts) {
    const el = ed.elementFor(p.id) as any;
    for (const target of [el, el?.remote] as (HTMLElement | null)[]) for (const n of SC_EVENTS) {
      if (n === 'button-release') continue;
      const on = () => mark('do', `${t(EVENT_WORDS[n])} ${name.get(p.id)}`);
      target?.addEventListener(n, on);
      cleanups.push(() => target?.removeEventListener(n, on));
    }
  }
  serialSeen = (c) => {
    if (c !== '\n') return void (c !== '\r' && line.length < 200 && (line += c));
    if (line) mark('say', (lastLine = line));
    line = '';
  };
  const lamps = ed.circuit.parts.filter((p) => p.type === 'led' || p.type === 'buzzer'), was_ = new Map<string, string>();
  const bar = document.createElement('div');
  bar.id = 'rewind';
  bar.innerHTML = `<div class="rw-line"><button data-a="prev" title="${esc(t('Image d’avant'))}">◀</button><button data-a="play" title="${esc(t('Revoir à partir d’ici'))}" hidden>${icon('play', 14)}</button><button data-a="next" title="${esc(t('Image d’après'))}">▶</button><div class="rw-track"><canvas></canvas><input type="range" min="0" max="0" value="0" aria-label="${esc(t('Revenir en arrière'))}"><span class="rw-tip" hidden></span></div><b></b><select data-k="rate" title="${esc(t('Vitesse pour revoir'))}" hidden><option value="1">×1</option><option value="0.25">×¼</option><option value="0.1">×⅒</option></select><button data-a="now" class="primary" title="${esc(t('Revenir au présent : la simulation continue'))}" hidden>${esc(t('Présent'))}</button></div><div class="rw-vars" hidden></div>`;
  $('#stage-wrap').after(bar);
  const range = bar.querySelector('input')!, label = bar.querySelector('b')!, now = bar.querySelector<HTMLElement>('[data-a=now]')!, vars = bar.querySelector<HTMLElement>('.rw-vars')!;
  const cv = bar.querySelector('canvas')!, tip = bar.querySelector<HTMLElement>('.rw-tip')!, play = bar.querySelector<HTMLElement>('[data-a=play]')!, rate = bar.querySelector('select')!;
  let seen = -1, next = 0, gap = 50, was = false, follow = '', curve: { i: number; v: string }[] = [], playing = 0, drawn = 0;
  /** Each change of the value that is followed. */
  const readCurve = () => {
    curve = [];
    if (!follow) return;
    const [group, key] = follow.split('\u0001');
    let i = -1;
    rw.each((_, d) => {
      i++;
      const text = d.get('=' + group);
      if (text === undefined) return;
      const l = String(text).split('\n').find((x) => x.startsWith(key + ' = ')), v = l === undefined ? '' : l.slice(key.length + 3);
      if (!curve.length || curve[curve.length - 1].v !== v) curve.push({ i, v });
    });
  };
  const draw = () => {
    drawn = performance.now();
    const W = cv.offsetWidth, H = cv.offsetHeight, dpr = devicePixelRatio || 1, g = cv.getContext('2d')!, n = rw.length;
    if (!W) return;
    if (cv.width !== Math.round(W * dpr)) (cv.width = Math.round(W * dpr)), (cv.height = Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (n < 2) return;
    const x = (i: number) => 8 + (i / (n - 1)) * (W - 16);
    if (curve.length) {
      const nums = curve.map((c) => Number(c.v.replace(',', '.'))), num = nums.every(Number.isFinite), lo = Math.min(...nums), hi = Math.max(...nums);
      g.strokeStyle = '#8f7bf0';
      g.lineWidth = 2;
      g.beginPath();
      curve.forEach((c, k) => {
        const y = num && hi > lo ? H - 3 - ((nums[k] - lo) / (hi - lo)) * (H - 6) : k % 2 ? 4 : H - 4;
        g.lineTo(x(c.i), y), g.lineTo(x(curve[k + 1]?.i ?? n - 1), y);
      });
      g.stroke();
      return;
    }
    for (const m of marks) if (m.at >= rw.time(0)) {
      const row = m.k === 'do' ? 0 : m.k === 'out' ? 1 : 2, h = H / 3;
      g.fillStyle = COLOR[m.k];
      g.fillRect(x(rw.indexAt(m.at)) - 1, row * h + 1, m.k === 'do' ? 3 : 2, h - 2);
    }
  };
  const text = () => {
    const i = Number(range.value), d = rw.time(rw.length - 1) - rw.time(i);
    label.textContent = rw.on ? `− ${d.toFixed(2).replace('.', ',')} s` : t('maintenant');
    now.hidden = play.hidden = rate.hidden = !rw.on;
    play.innerHTML = icon(playing ? 'pause' : 'play', 14);
    const v = rw.on ? rw.value('vars') : '';
    if (rw.on) showVarBadges(r, v);
    vars.hidden = !rw.on;
    if (!rw.on) return;
    const before = rw.valueAt('vars', i - 1).split('\n'), pinsBefore = rw.valueAt('pins', i - 1).split('\n');
    const chip = (group: string, x: string, k: number, old: string[]) => {
      const key = x.slice(0, x.indexOf(' = ')), id = group + '\u0001' + key, val = x.slice(key.length + 3);
      return `<button data-f="${esc(id)}" class="${id === follow ? 'on' : ''}${i && old[k] !== x ? ' new' : ''}${group === 'pins' ? ' rw-pin' + (val === '1' ? ' hi' : '') : ''}" aria-pressed="${id === follow}" title="${esc(t('Suivre : ◀ et ▶ vont alors d’un changement à l’autre'))}">${group === 'pins' ? `<i></i>${esc(/^\d/.test(key) ? 'D' + key : key)}` : `${esc(key)} <b>${esc(val)}</b>`}</button>`;
    };
    const pinText = rw.value('pins'), said = rw.value('serial');
    vars.innerHTML = [...(v ? v.split('\n').map((x, k) => chip('vars', x, k, before)) : []), ...(pinText ? pinText.split('\n').map((x, k) => chip('pins', x, k, pinsBefore)) : []), said ? `<span class="rw-say">${esc(t('Moniteur'))} : ${esc(said)}</span>` : ''].join('');
  };
  const go = (i: number) => {
    if (!rw.length) return;
    if (!rw.on) (was = r.paused), (r.paused = true), beeper.set(0), $('#stage-wrap').classList.add('rewinding');
    range.value = String(Math.max(0, Math.min(rw.length - 1, i)));
    rw.show(Number(range.value));
    text();
  };
  const halt = () => (clearTimeout(playing), (playing = 0));
  const present = () => {
    halt();
    if (!rw.on) return;
    rw.back();
    r.paused = was;
    $('#stage-wrap').classList.remove('rewinding');
    range.value = range.max;
    (follow = ''), (curve = []);
    text();
    draw();
  };
  /** The past is played again, at its own pace. */
  const roll = () => {
    const i = Number(range.value);
    if (i >= rw.length - 1) return halt(), text();
    playing = window.setTimeout(() => (go(i + 1), roll()), Math.min(1500, ((rw.time(i + 1) - rw.time(i)) * 1000) / Number(rate.value)));
  };
  const jump = (dir: 1 | -1) => {
    const i = Number(range.value);
    halt();
    if (!follow) return dir < 0 || rw.on ? go(i + dir) : undefined;
    const stops = curve.slice(1).map((c) => c.i), to = dir < 0 ? stops.filter((x) => x < i).pop() : stops.find((x) => x > i);
    if (to === undefined) return setStatus(t(dir < 0 ? 'Pas de changement avant' : 'Pas de changement après'));
    go(to);
  };
  range.oninput = () => (halt(), go(Number(range.value)));
  range.onkeydown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(), e.stopPropagation();
    jump(e.key === 'ArrowLeft' ? -1 : 1);
  };
  const track = bar.querySelector<HTMLElement>('.rw-track')!;
  track.onpointermove = (e) => {
    const b = cv.getBoundingClientRect(), n = rw.length, near = (m: Mark) => Math.abs(b.left + 8 + (rw.indexAt(m.at) / Math.max(1, n - 1)) * (b.width - 16) - e.clientX);
    const l = marks.filter((m) => m.at >= rw.time(0) && near(m) < 5).slice(-3);
    tip.hidden = !l.length;
    if (!l.length) return;
    tip.innerHTML = l.map((m) => `<span><i style="background:${COLOR[m.k]}"></i>${esc(m.text.slice(0, 60))}</span>`).join('');
    tip.style.left = Math.max(80, Math.min(b.width - 80, e.clientX - b.left)) + 'px';
  };
  track.onpointerleave = () => (tip.hidden = true);
  bar.onclick = (e) => {
    const el = e.target as HTMLElement, a = el.closest<HTMLElement>('[data-a]')?.dataset.a, f = el.closest<HTMLElement>('[data-f]')?.dataset.f;
    if (f) (follow = follow === f ? '' : f), readCurve(), text(), draw();
    else if (a === 'prev') jump(-1);
    else if (a === 'next') jump(1);
    else if (a === 'now') present();
    else if (a === 'play') {
      if (playing) halt();
      else {
        if (Number(range.value) >= rw.length - 1) go(0);
        roll();
      }
      text();
    }
  };
  rewound = present;
  lastPast = rw;
  cleanups.push(() => (halt(), (serialSeen = null), rw.back(), $('#stage-wrap').classList.remove('rewinding'), bar.remove(), (rewound = null)));
  text();
  (window as any).__rewind = rw;
  return {
    rw,
    tick() {
      const t0 = performance.now();
      if (t0 < next || at() === seen) return;
      seen = at();
      for (const p of lamps) {
        const w = sayLook(p.type, glimpse(ed.elementFor(p.id)!), t);
        if (was_.has(p.id) && was_.get(p.id) !== w) mark('out', `${name.get(p.id)} : ${w}`);
        was_.set(p.id, w);
      }
      rw.record(seen);
      range.max = range.value = String(rw.length - 1);
      if (t0 - drawn > 300) draw();
      // a big circuit is looked at less often: never more than a tenth of the time
      gap = Math.max(50, gap * 0.8 + (performance.now() - t0) * 10 * 0.2);
      next = t0 + gap;
    },
  };
}

function startSim(hex: string) {
  stopSim();
  runChecks();
  const sc = scNext;
  scNext = null;
  const init = sc?.play?.init;
  if (init) {
    const back = allReadings();
    for (const [id, props] of Object.entries(init)) setReading(id, props);
    cleanups.push(() => Object.entries(back).forEach(([id, props]) => setReading(id, props)));
  }
  const seed = sc?.play?.seed ?? Math.floor(Math.random() * 2 ** 31);
  const r = new AVRRunner(hex, sc ? seeded(seed) : undefined);
  setTimeout(() => ba && runner === r && (r.speed = 2), 0);
  const appliers: (() => void)[] = []; // put the readings of the sensors on the pins
  (window as any).__runner = r; // for the tests and the console
  r.speed = simSpeed;
  {
    // the deepest point of the stack: sampled every 1000 cycles (63 µs)
    const end = RAM_END[megaChip() ? 'mega' : board.id];
    if (end) {
      const sample = () => {
        if (runner !== r) return;
        const peak = end - r.cpu.SP;
        if (peak > mem.stackPeak && peak < 9000) (mem.stackPeak = peak), memText();
        r.cpu.addClockEvent(sample, 1000);
      };
      r.cpu.addClockEvent(sample, 20000); // after the start-up code sets the stack
    }
  }
  simStart = performance.now();
  serialAtStart = true;
  runner = r;
  ed.locked = true;
  closeLiveScreen();
  $('#lock-note').hidden = false;
  $('#lock-big').hidden = !ed.circuit.parts.some(isDisplay);
  $('#stage-wrap').classList.add('running');
  document.body.classList.add('sim-on');
  serialEl.textContent = '';
  const uno = ed.elementFor(UNO);
  const updaters: (() => void)[] = [];
  const sim = analysis.sim;

  phone?.close();
  phone = r.phone ? startPhone(r, pageOf(ws), nowNames(ws), t, (name, content) => vscode.postMessage({ type: 'saveFile', name, content }), otherSide() ? { send: (n, v) => otherSide()?.hear(n, v), web: (n) => otherSide()?.web(n) } : undefined) : null;
  // on the C3 and the ESP8266, this LED lights when its pin is LOW
  const ledPin = onEsp() ? board.led : 13, led13 = ledPin === undefined ? null : new DutyMeter(r, ledPin, true), upside = ['c3', '8266'].includes(chip());
  updaters.push(() => (uno[onEsp() ? 'led1' : 'led13'] = led13 !== null && (upside ? r.probe(ledPin!).output && led13.sample() < 0.95 : led13.sample() > 0.05)));

  let txFlash = 0;
  const utf8 = new TextDecoder();
  rxQueue = [];
  r.usart.onRxComplete = () => pumpSerial();
  updaters.push(pumpSerial);
  busLog = new BusLog(busNames(sim));
  r.tap = { i2cAddr: (t0, a, w, ack) => busLog?.i2cAddr(t0, a, w, ack), i2cByte: (t0, v, d) => busLog?.i2cByte(t0, v, d), i2cEnd: (t0) => busLog?.i2cEnd(t0) };
  let busTick = 0;
  updaters.push(() => busTick++ % 8 === 0 && busFrame());
  r.usart.onByteTransmit = (b) => {
    if (otherSide()) sendWire(b);
    serialSeen?.(String.fromCharCode(b));
    if (scRun && scRun.serial.length < 100000) scRun.serial += String.fromCharCode(b);
    busLog?.uartByte(r.cpu.cycles, b);
    const ch = utf8.decode(new Uint8Array([b]), { stream: true });
    if (serialAtStart && ch && ch !== '\n' && ch !== '\r' && ($('#ts') as HTMLInputElement).checked) {
      const ms = Math.round(performance.now() - simStart);
      serialEl.textContent += `[${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}] `;
    }
    if (ch) serialAtStart = ch === '\n';
    serialEl.textContent += ch;
    if (foreign !== null) sayBeside(ch);
    if (IS_MATE) sayMate(ch);
    plot.line += ch;
    if (ch === '\n') {
      plotLine(plot.line);
      plot.line = '';
    }
    if (serialEl.textContent!.length > 20000) serialEl.textContent = serialEl.textContent!.slice(-15000);
    serialEl.scrollTop = serialEl.scrollHeight;
    txFlash = 3;
  };
  updaters.push(() => {
    uno.ledTX = txFlash > 0;
    if (txFlash > 0) txFlash--;
  });

  for (const l of sim.leds) {
    const el = ed.elementFor(l.id);
    if (l.always) {
      el.value = true;
      el.brightness = 0.15 + 0.85 * l.factor;
      continue;
    }
    if (l.pin === null) continue;
    const m = new DutyMeter(r, l.pin);
    updaters.push(() => {
      const d = m.sample() * l.factor;
      el.value = d > 0.02;
      el.brightness = Math.min(1, 0.15 + d);
    });
  }

  // Buttons, in the order they appear in the circuit, are also on keys 1-9.
  const ordered = ed.circuit.parts.filter((p) => p.type === 'button');
  for (const part of ordered) {
    const b = sim.buttons.find((x) => x.id === part.id);
    const el = ed.elementFor(part.id);
    const part0 = part;
    if (!b) {
      keyButtons.push((down) => (el.pressed = down));
      continue;
    }
    r.setInput(b.pin, b.activeLow);
    const press = (down: boolean) => {
      const target = b.activeLow ? !down : down;
      const part = ed.circuit.parts.find((x) => x.id === part0.id);
      if (runner === r && part?.bounce) {
        // the contact chatters: 5 quick changes before it settles (about 1 ms)
        for (let k = 0; k < 5; k++) r.cpu.addClockEvent(() => r.setInput(b.pin, k % 2 === 0 ? !target : target), k * 3200);
        r.cpu.addClockEvent(() => r.setInput(b.pin, target), 5 * 3200);
      } else if (runner === r) r.setInput(b.pin, target);
      el.pressed = down;
    };
    // a switch (toggle) stays pressed until the next click
    let latched = false;
    const isToggle = () => !!ed.circuit.parts.find((x) => x.id === part0.id)?.toggle;
    const onDown = () => (isToggle() ? press((latched = !latched)) : press(true));
    const onUp = () => {
      if (!isToggle()) press(false);
    };
    el.addEventListener('button-press', onDown);
    el.addEventListener('button-release', onUp);
    cleanups.push(() => {
      el.removeEventListener('button-press', onDown);
      el.removeEventListener('button-release', onUp);
    });
    keyButtons.push((down) => el.dispatchEvent(new CustomEvent(down ? 'button-press' : 'button-release')));
  }

  // arrows, space bar and gamepad
  pad = setupPad({ parts: ed.circuit.parts, el: (id) => ed.elementFor(id), label: (p) => partLabel(ed.circuit, p), free: () => scRun?.mode !== 'play' && !r.paused, said: (text) => setStatus(text, 'ok') });
  $('#lock-note').innerHTML = `${esc(t('Simulation en cours : clique sur les boutons du montage. Arrête-la pour modifier les fils.'))}${pad ? `<br>⌨ ${esc(pad.legend())}` : ''}`;
  if (pad) updaters.push(pad.tick);
  cleanups.push(() => (pad = null));

  const tones: ToneMeter[] = [];
  for (const bz of sim.buzzers) {
    const el = ed.elementFor(bz.id);
    const t = new ToneMeter(r, bz.pin);
    tones.push(t);
    updaters.push(() => (el.hasSignal = t.frequency() > 0));
  }
  updaters.push(() => {
    let f = 0;
    for (const t of tones) f = f || t.frequency();
    beeper.set(f);
  });

  for (const pt of sim.pots) {
    const el = ed.elementFor(pt.id);
    const apply = () => {
      const cal = ed.circuit.parts.find((x) => x.id === pt.id)?.cal;
      const v = calRaw(cal, Number(el.value) / 1023) ?? Number(el.value) / 1023;
      r.adc.channelValues[pt.channel] = pt.powered ? (pt.inverted && !cal ? 1 - v : v) * 5 : Math.random() * 2;
    };
    // the reading of a worn potentiometer wobbles a little each time
    updaters.push(() => {
      const part = ed.circuit.parts.find((x) => x.id === pt.id);
      if (part?.noise && pt.powered) apply();
      if (part?.noise && pt.powered) r.adc.channelValues[pt.channel] *= 1 + noiseOf(part);
    });
    apply();
    el.addEventListener('input', apply);
    cleanups.push(() => el.removeEventListener('input', apply));
  }

  for (const d of sim.displays) {
    const el = ed.elementFor(d.id);
    const bits = (v: number) => Array.from({ length: 8 }, (_, i) => (v >> i) & 1);
    new ShiftRegister16(r, d.data, d.clock, d.latch, (v) => {
      el.values = [...bits(v & 0xff), ...bits(v >> 8)];
    });
  }

  for (const sv of sim.servos) {
    const el = ed.elementFor(sv.id);
    const m = new ServoMeter(r, sv.pin);
    const sp = ed.circuit.parts.find((x) => x.id === sv.id);
    if (sp?.servo360) {
      // continuous servo: 90 = stop, 0 and 180 = full speed (about 1 turn per second)
      let a = 0, t0 = performance.now();
      updaters.push(() => {
        const now = performance.now();
        const v = Math.abs(m.angle - 90) < 3 ? 0 : (m.angle - 90) / 90;
        a = (a + v * 360 * ((now - t0) / 1000) * simSpeed) % 360;
        t0 = now;
        el.angle = (a + 360) % 360 > 180 ? 360 - ((a + 360) % 360) : (a + 360) % 360;
        (el as HTMLElement).style.transform = '';
      });
    } else updaters.push(() => (el.angle = m.angle));
  }
  for (const us of sim.ultrasonics) {
    const part = ed.circuit.parts.find((p) => p.id === us.id)!;
    ultrasonic(r, us.trig, us.echo, () => (part.sensor ?? 100) * (1 + noiseOf(part)));
  }
  for (const rgb of sim.rgbs) {
    const el = ed.elementFor(rgb.id);
    const meters = [rgb.r, rgb.g, rgb.b].map((pin) => (pin === null ? null : new DutyMeter(r, pin)));
    updaters.push(() => {
      [el.ledRed, el.ledGreen, el.ledBlue] = meters.map((m) => (m ? m.sample() : 0));
    });
  }
  for (const l of sim.lights) {
    const part = ed.circuit.parts.find((p) => p.id === l.id)!;
    // light and soil: the voltage goes down when there is more ; sound, gas, flame: it goes up with the level
    const apply = () => (r.adc.channelValues[l.channel] = (calRaw(part.cal, (part.sensor ?? 50) / 100) !== null ? 5 * calRaw(part.cal, (part.sensor ?? 50) / 100)! : part.type === 'light' || part.type === 'soil' || part.type === 'rain' ? 5 * (1 - (part.sensor ?? 50) / 100) : (5 * (part.sensor ?? 0)) / 100) * (1 + noiseOf(part)));
    apply(); // already right for the first reading in setup()
    updaters.push(apply);
    appliers.push(apply);
    if (part.type === 'slide') {
      const knob = ed.elementFor(part.id) as any;
      updaters.push(() => (knob.level = part.sensor ?? 50));
    }
  }
  for (const t of sim.temps) {
    const part = ed.circuit.parts.find((p) => p.id === t.id)!;
    const apply = () => {
      const x = Math.exp(3950 * (1 / ((part.sensor ?? 22) * (1 + noiseOf(part) / 5) + 273.15) - 1 / 298.15));
      r.adc.channelValues[t.channel] = 5 / (1 + 1 / x);
    };
    apply();
    updaters.push(apply);
    appliers.push(apply);
  }
  // I2C screens: each one answers at its own address (at the same address, only the first one is seen)
  const busy = new Set<number>();
  for (const one of sim.lcds) {
    const part = ed.circuit.parts.find((p) => p.id === one.id)!;
    const at = part.i2cAddr ?? 0x27;
    if (!one.pins && busy.has(at)) continue;
    const el = ed.elementFor(part.id);
    const lcd = new LcdI2C(part.rows === 4 ? 20 : 16, part.rows === 4 ? 4 : 2);
    const lp = one.pins;
    if (lp) {
      // same controller as the I2C module: the pins make the byte the PCF8574 would send (RS bit 0, E bit 2, D4-D7 bits 4-7)
      const bits: [number, number][] = [[lp.RS, 0], [lp.E, 2], [lp.D4, 4], [lp.D5, 5], [lp.D6, 6], [lp.D7, 7]];
      let v = 0x08;
      for (const [pin, bit] of bits) r.onPin(pin, (high) => lcd.write((v = high ? v | (1 << bit) : v & ~(1 << bit))));
      if (lp.A !== undefined) {
        // backlight on a ~ pin: its brightness follows the PWM
        const duty = new DutyMeter(r, lp.A);
        updaters.push(() => {
          const d = duty.sample();
          el.backlight = d > 0.02;
          (el as HTMLElement).style.filter = `brightness(${(0.45 + 0.55 * d).toFixed(2)})`;
        });
      }
    } else busy.add(at), r.i2c.set(at, lcd);
    // contrast on a ~ pin (V0): too strong, every cell shows a dark block; too weak, the text fades
    let contrast = 1, shownContrast = -1;
    if (lp?.V0 !== undefined) {
      const v0 = new DutyMeter(r, lp.V0);
      updaters.push(() => {
        contrast = Math.max(0, Math.min(1, 1 - v0.sample() * 2));
        if (Math.abs(contrast - shownContrast) > 0.03) lcd.dirty = true;
      });
    }
    updaters.push(() => {
      if (lcd.dirty) {
        const chars = lcd.characters();
        if (lp?.V0 !== undefined) {
          shownContrast = contrast;
          const k = Math.max(0, Math.min(1, (contrast - 0.15) / 0.5)); // 0 : nothing seen, 1 : clear text
          el.color = `rgba(0, 0, 0, ${(0.08 + 0.92 * k).toFixed(2)})`;
          el.characters = contrast > 0.92 ? chars.map((c: number) => (c === 32 ? 255 : c)) : chars;
        } else el.characters = chars;
        el.backlight = lcd.light;
        el.font = lcdFontWithGlyphs(fontA00, lcd.cgram);
        lcd.dirty = false;
      }
    });
  }
  for (const one of sim.oleds) {
    const op = ed.circuit.parts.find((p) => p.id === one.id);
    const at = op?.i2cAddr ?? 0x3c;
    if (busy.has(at)) continue;
    busy.add(at);
    const el = ed.elementFor(one.id);
    const oled = new Oled();
    oled.offset = oledShift(op);
    r.i2c.set(at, oled);
    updaters.push(() => {
      if (!oled.dirty) return;
      el.show(oled.vram, oled.rows);
      if (el.canvas) el.canvas.style.opacity = String(oled.on ? 0.35 + (0.65 * oled.contrast) / (op?.oledChip === 'st7567' ? 63 : 255) : 0); // luminosité réglée par le programme
      oled.dirty = false;
    });
  }

  // Lot 4 modules
  // the SPI bus: the module whose CS is LOW answers
  const spiDevs: { cs: number; xfer: (v: number) => number }[] = [];
  // the analyzer: one line per exchange (CS goes back up at its end)
  const csWatched = new Set<number>();
  queueMicrotask(() => spiDevs.forEach((d) => !csWatched.has(d.cs) && (csWatched.add(d.cs), r.onPin(d.cs, (high) => high && busLog?.spiEnd()))));
  r.spi.onByte = (v) => {
    const d = spiDevs.find((x) => !r.isHigh(x.cs) && !r.cut.pins.has(x.cs));
    const back = d ? d.xfer(v) : 0xff;
    busLog?.spiByte(r.cpu.cycles, d ? d.cs : null, v, back);
    // a real bus takes its time: 8 bits, at the speed that the program chose
    const took = r.spi.transferCycles;
    r.busCycles += took;
    r.cpu.addClockEvent(() => r.spi.completeTransfer(back), took);
  };
  for (const m of sim.mods) {
    const el = ed.elementFor(m.id);
    const part = ed.circuit.parts.find((p) => p.id === m.id)!;
    const P = m.pins;
    switch (m.type) {
      case 'motor': {
        const ena = new DutyMeter(r, P.ENA);
        let angle = 0;
        updaters.push(() => {
          const dir = r.isHigh(P.IN1) === r.isHigh(P.IN2) ? 0 : r.isHigh(P.IN1) ? 1 : -1;
          angle += dir * ena.sample() * 12; // ~120 tours par minute à fond
          el.angle = angle;
        });
        break;
      }
      case 'stepper': {
        let angle = 0;
        stepper(r, [P.IN1, P.IN2, P.IN3, P.IN4], (d) => (angle += (d * 360) / 2048));
        updaters.push(() => (el.angle = angle));
        break;
      }
      case 'strip':
        ws2812(r, P.DIN, (i, rr, gg, bb) => el.setPixel(i, rr, gg, bb));
        break;
      case 'relay':
        updaters.push(() => (el.on = r.isHigh(P.IN)));
        break;
      case 'tm1637': {
        const tm = new Tm1637();
        r.onPin(P.CLK, (high) => tm.setClk(high));
        r.onPin(P.DIO, (high) => tm.setDio(high));
        updaters.push(() => {
          if (tm.dirty) el.show(part.digits === 6 ? [2, 1, 0, 5, 4, 3].map((i) => tm.seg[i]) : tm.seg, tm.on, tm.level), (tm.dirty = false);
        });
        break;
      }
      case 'ht16k33': {
        const ht = new Ht16k33(), at = part.i2cAddr ?? 0x70;
        if (busy.has(at)) break;
        busy.add(at);
        r.i2c.set(at, ht);
        updaters.push(() => ht.dirty && (el.show(ht.cells, ht.on, ht.level, ht.colon), (ht.dirty = false)));
        break;
      }
      case 'pca9685': {
        const pca = new Pca9685(), at = part.i2cAddr ?? 0x40;
        if (busy.has(at)) break;
        busy.add(at);
        r.i2c.set(at, pca);
        updaters.push(() => pca.dirty && (el.show(pca.duty, pca.hz), (pca.dirty = false)));
        break;
      }
      case 'max7219': {
        const mx = new Max7219();
        r.onPin(P.DIN, (high) => (mx.din = high));
        r.onPin(P.CLK, (high) => mx.setClk(high));
        r.onPin(P.CS, (high) => high && mx.latch());
        updaters.push(() => mx.dirty && (el.show(mx.cells, mx.on, mx.level), (mx.dirty = false)));
        break;
      }
      case 'pir':
        {
          const apply = () => r.setInput(P.OUT, !!part.sensor);
          apply();
          updaters.push(apply);
          appliers.push(apply);
        }
        break;
      case 'seg7': {
        // each segment lights when its pin is HIGH (common cathode on GND)
        const segs = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].map((k) => P[k]);
        updaters.push(() => ((el as any).values = segs.map((n) => (n === undefined ? 0 : r.isHigh(n) !== !!part.anode ? 1 : 0))));
        break;
      }
      case 'seg4': {
        // the four digits share the segments: the eye adds what is lit during a picture
        const pins = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP', 'DIG1', 'DIG2', 'DIG3', 'DIG4'].map((k) => P[k]);
        const lit = new Float64Array(32), up = pins.map((n) => r.isHigh(n));
        let since = r.cpu.cycles, from = since, shown = '';
        const add = () => {
          const now = r.cpu.cycles, dt = now - since;
          since = now;
          if (dt > 0) for (let d = 0; d < 4; d++) if (up[8 + d] === !!part.anode) for (let k = 0; k < 8; k++) if (up[k] !== !!part.anode) lit[d * 8 + k] += dt;
        };
        pins.forEach((n, k) => r.onPin(n, (high) => (add(), (up[k] = high))));
        updaters.push(() => {
          add();
          const time = since - from;
          if (time < 16e4) return; // 10 ms: every digit has had its turn
          const v = Array.from(lit, (x) => (x > time * 0.12 ? 1 : 0));
          if (v.join('') !== shown) (shown = v.join('')), ((el as any).values = v);
          lit.fill(0);
          from = since;
        });
        break;
      }
      case 'hx711': {
        // HX711: DT goes LOW when a measure is ready; then 24 pulses on SCK give the bits (MSB first), a 25th chooses the gain
        let bitsLeft = 0, word = 0;
        r.setInput(P.DT, false);
        const scale = part.cal?.scale ?? 420; // raw units per gram (like a 5 kg cell)
        r.onPin(P.SCK, (high) => {
          if (!high) return;
          if (bitsLeft === 0) {
            word = (Math.round((part.sensor ?? 0) * scale + 8000) & 0xffffff) >>> 0;
            bitsLeft = 25;
          }
          bitsLeft--;
          if (bitsLeft >= 1) r.setInput(P.DT, !!((word >> (bitsLeft - 1)) & 1));
          else r.setInput(P.DT, false); // ready again for the next measure
        });
        updaters.push(() => ((el as any).weight = part.sensor ?? 0));
        break;
      }
      case 'bt': {
        // Arduino → phone: bytes rebuilt from the changes on RXD ; phone → Arduino: bits written on TXD at 9600 bauds
        const bit = 16e6 / 9600;
        let level = true, since = r.cpu.cycles, bits: number[] = [], line: number[] = [], ready = false;
        const byteDone = (v: number) => {
          if (v === 10) {
            (el as any).log?.('🔌 ' + new TextDecoder().decode(new Uint8Array(line)));
            line = [];
          } else if (v !== 13 && line.length < 200) line.push(v);
        };
        const flush = (now: number) => {
          const n = Math.round((now - since) / bit);
          for (let i = 0; i < n && bits.length < 10; i++) if (bits.length || !level) bits.push(level ? 1 : 0);
          if (bits.length >= 10 || (bits.length && level && n > 10)) {
            while (bits.length < 10) bits.push(1);
            let v = 0;
            for (let i = 0; i < 8; i++) v |= bits[1 + i] << i;
            byteDone(v);
            bits = [];
          }
        };
        let lastEvt = r.cpu.cycles;
        r.onPin(P.RXD, (high) => {
          // the line at rest (HIGH) is not always seen when the pin becomes an output: the first LOW after
          // a long silence is the start bit of the first byte
          const quiet = r.cpu.cycles - lastEvt > bit * 12;
          lastEvt = r.cpu.cycles;
          if (!ready) {
            if (high || !quiet) return;
            ready = true;
            level = true;
            since = r.cpu.cycles;
          }
          if (high === level) return;
          flush(r.cpu.cycles);
          level = high;
          since = r.cpu.cycles;
        });
        updaters.push(() => {
          if (level && bits.length && r.cpu.cycles - since > bit * 11) {
            flush(r.cpu.cycles);
            since = r.cpu.cycles;
          }
        });
        r.setInput(P.TXD, true);
        let busyUntil = 0;
        const send = (ev: Event) => {
          const bytes = [...new TextEncoder().encode((ev as CustomEvent).detail + '\n')];
          let tc = Math.max(r.cpu.cycles, busyUntil) - r.cpu.cycles + 200;
          for (const v of bytes) {
            const frame = [0, ...Array.from({ length: 8 }, (_, i) => (v >> i) & 1), 1];
            for (const b of frame) {
              r.cpu.addClockEvent(() => r.setInput(P.TXD, !!b), Math.round(tc));
              tc += bit;
            }
            tc += bit; // a little gap between bytes
          }
          busyUntil = r.cpu.cycles + tc;
        };
        el.addEventListener('bt-send', send);
        cleanups.push(() => el.removeEventListener('bt-send', send));
        break;
      }
      case 'dfplayer': {
        // the Arduino talks to it at 9600 bauds: bytes are rebuilt from the times of the changes on RX
        const bit = 16e6 / 9600;
        let level = true, since = r.cpu.cycles, bits: number[] = [], frame: number[] = [];
        let track = 0, vol = 20, state = 'arrêté';
        const show = () => (el as any).show?.(`${state}${track ? ' · piste ' + track : ''} · vol ${vol}`, state === 'lecture' || state === 'boucle');
        const byteDone = (b: number) => {
          if (b === 0x7e) frame = [];
          frame.push(b);
          if (frame.length === 10 && frame[9] === 0xef) {
            const [, , , cmd, , p1, p2] = frame;
            const p = (p1 << 8) | p2;
            if (cmd === 0x03) (track = p), (state = 'lecture');
            else if (cmd === 0x08) (track = p), (state = 'boucle');
            else if (cmd === 0x0f) (track = p2), (state = `lecture dossier ${p1}`);
            else if (cmd === 0x06) vol = p;
            else if (cmd === 0x0e) state = 'pause';
            else if (cmd === 0x0d) state = 'lecture';
            else if (cmd === 0x16) state = 'arrêté';
            else if (cmd === 0x01) (track++, (state = 'lecture'));
            else if (cmd === 0x02) ((track = Math.max(1, track - 1)), (state = 'lecture'));
            show();
          }
        };
        const flush = (now: number) => {
          // the time spent at the old level gives that many bits
          const n = Math.round((now - since) / bit);
          for (let i = 0; i < n && bits.length < 10; i++) {
            if (bits.length || !level) bits.push(level ? 1 : 0);
          }
          if (bits.length >= 10 || (bits.length && level && n > 10)) {
            while (bits.length < 10) bits.push(1);
            let v = 0;
            for (let i = 0; i < 8; i++) v |= bits[1 + i] << i;
            byteDone(v);
            bits = [];
          }
        };
        r.setInput(P.RX, true);
        r.onPin(P.RX, (high) => {
          if (high === level) return;
          flush(r.cpu.cycles);
          level = high;
          since = r.cpu.cycles;
        });
        updaters.push(() => {
          if (level && bits.length && r.cpu.cycles - since > bit * 11) {
            flush(r.cpu.cycles);
            since = r.cpu.cycles;
          }
        });
        show();
        break;
      }
      case 'ir': {
        // NEC frame on the receiver's output (LOW when it sees infrared): 9 ms, 4.5 ms, then 32 bits, LSB first
        r.setInput(P.DAT, true);
        const remote = (el as any).remote as HTMLElement | null;
        const send = (e: Event) => {
          const code = (e as CustomEvent).detail?.irCode;
          if (code === undefined || runner !== r) return;
          const bits: number[] = [];
          for (const byte of [0x00, 0xff, code, ~code & 0xff]) for (let i = 0; i < 8; i++) bits.push((byte >> i) & 1);
          const edges: [number, boolean][] = [[9000, false], [4500, true]];
          for (const bit of bits) edges.push([562, false], [bit ? 1687 : 562, true]);
          edges.push([562, false]);
          let t = 0;
          for (const [us, high] of edges) {
            const at = t;
            r.cpu.addClockEvent(() => r.setInput(P.DAT, high), at * 16 + 1);
            t += us;
          }
          r.cpu.addClockEvent(() => r.setInput(P.DAT, true), t * 16 + 1);
        };
        remote?.addEventListener('button-press', send);
        cleanups.push(() => remote?.removeEventListener('button-press', send));
        break;
      }
      case 'touch': {
        // the mouse on the colour screen is the finger
        const tftPart = ed.circuit.parts.find((x) => x.type === 'tft'), [tw, th] = tftDim(tftPart);
        const touch = new Xpt2046(tw, th);
        spiDevs.push({ cs: P.T_CS, xfer: (v) => touch.transfer(v) });
        r.setInput(P.T_IRQ, true);
        const scr = tftPart ? (ed.elementFor(tftPart.id) as any) : null;
        const target: HTMLElement | null = scr?.canvas ?? scr;
        if (!target) break;
        const at = (e: PointerEvent) => {
          const rc = target.getBoundingClientRect();
          touch.x = Math.max(0, Math.min(tw - 1, Math.round(((e.clientX - rc.left) / rc.width) * tw)));
          touch.y = Math.max(0, Math.min(th - 1, Math.round(((e.clientY - rc.top) / rc.height) * th)));
        };
        const down = (e: PointerEvent) => {
          e.stopPropagation();
          at(e);
          touch.pressed = true;
          r.setInput(P.T_IRQ, false);
          note();
        };
        const move = (e: PointerEvent) => touch.pressed && (at(e), note());
        const up = () => {
          if (!touch.pressed) return;
          touch.pressed = false;
          r.setInput(P.T_IRQ, true);
          note();
        };
        scRaw.set(part.id, ([x, y, on]: [number, number, boolean]) => {
          [touch.x, touch.y, touch.pressed] = [x, y, on];
          r.setInput(P.T_IRQ, !on);
        });
        const note = () => scNote({ p: part.id, k: 'raw', d: [touch.x, touch.y, touch.pressed] });
        target.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        target.style.cursor = 'pointer';
        cleanups.push(() => {
          target.removeEventListener('pointerdown', down);
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          target.style.cursor = '';
        });
        break;
      }
      case 'rfid': {
        if (P.SDA === undefined) break;
        const chip = new Mfrc522();
        spiDevs.push({ cs: P.SDA, xfer: (v) => chip.transfer(v) });
        r.onPin(P.SDA, (high) => high && chip.end());
        const put = (uid: string | null) => (chip.uid = uid ? uid.split(' ').map((h) => parseInt(h, 16)) : null);
        put((el as any).badge ?? null);
        const onBadge = (e: Event) => put((e as CustomEvent).detail);
        el.addEventListener('rfid-badge', onBadge);
        cleanups.push(() => el.removeEventListener('rfid-badge', onBadge));
        break;
      }
      case 'sd': {
        const card = new SdCard();
        lastSd = card;
        spiDevs.push({ cs: P.CS, xfer: (v) => card.transfer(v) });
        break;
      }
      case 'tft': {
        const me = ed.circuit.parts.find((x) => x.type === 'tft' && x.id === m.id), tft = new Ili9341(...tftDim(me), ...shiftOf(me));
        r.onPin(P['D/C'], (high) => (tft.dc = high));
        spiDevs.push({ cs: P.CS, xfer: (v) => (tft.feed(v), 0xff) });
        const ctx = (el.canvas as HTMLCanvasElement | null | undefined)?.getContext('2d');
        updaters.push(() => {
          if (!tft.dirty) return;
          tft.dirty = false;
          const c2 = (el.canvas as HTMLCanvasElement | null | undefined)?.getContext('2d') ?? ctx;
          c2?.putImageData(new ImageData(tft.view() as any, tft.w, tft.h), 0, 0);
        });
        break;
      }
      case 'encoder': {
        // a turn is the 4 states of two contacts, held a little so that the program sees each one
        const seqs: Record<string, [boolean, boolean][]> = { 'rotate-cw': [[false, true], [false, false], [true, false], [true, true]], 'rotate-ccw': [[true, false], [false, false], [false, true], [true, true]] };
        r.setInput(P.CLK, true);
        r.setInput(P.DT, true);
        r.setInput(P.SW, true);
        let busy = false;
        const listen: [string, () => void][] = Object.keys(seqs).map((ev) => [ev, () => {
          if (busy) return;
          busy = true;
          seqs[ev].forEach(([a, b], i) =>
            r.cpu.addClockEvent(() => {
              r.setInput(P.CLK, a);
              r.setInput(P.DT, b);
              if (i === 3) busy = false;
            }, 16000 * 25 * (i + 1)),
          );
        }]);
        listen.push(['button-press', () => r.setInput(P.SW, false)], ['button-release', () => r.setInput(P.SW, true)]);
        for (const [ev, fn] of listen) el.addEventListener(ev, fn);
        cleanups.push(() => listen.forEach(([ev, fn]) => el.removeEventListener(ev, fn)));
        break;
      }
      case 'dht':
        dht22(r, P.SDA, () => ({ t: part.sensor ?? 22, h: part.sensor2 ?? 50 }));
        break;
      case 'mpu': {
        // with a clock (0x68), the MPU6050 takes 0x69 (its AD0 pin on 5V)
        const mpu = new Mpu6050();
        r.i2c.set(ed.circuit.parts.some((x) => x.type === 'rtc') ? 0x69 : 0x68, mpu);
        const tilt = () => {
          mpu.pitch = part.sensor ?? 0;
          mpu.roll = part.sensor2 ?? 0;
        };
        tilt();
        updaters.push(tilt);
        appliers.push(tilt);
        const sh = () => (mpu.shakeUntil = performance.now() + 500);
        el.addEventListener('mpu-shake', sh);
        cleanups.push(() => el.removeEventListener('mpu-shake', sh));
        break;
      }
      case 'rtc':
        r.i2c.set(0x68, new Ds1307());
        break;
      case 'joystick': {
        const apply = () => {
          r.adc.channelValues[P.HORZ - A] = 2.5 - 2.5 * Number(el.xValue ?? 0); // xValue = 1 vers la gauche
          r.adc.channelValues[P.VERT - A] = 2.5 + 2.5 * Number(el.yValue ?? 0);
        };
        apply();
        r.setInput(P.SEL, true);
        const down = () => r.setInput(P.SEL, false);
        const up = () => r.setInput(P.SEL, true);
        el.addEventListener('input', apply);
        el.addEventListener('button-press', down);
        el.addEventListener('button-release', up);
        cleanups.push(() => (el.removeEventListener('input', apply), el.removeEventListener('button-press', down), el.removeEventListener('button-release', up)));
        break;
      }
      case 'keypad': {
        const rows = [P.R1, P.R2, P.R3, P.R4];
        const cols = [P.C1, P.C2, P.C3, P.C4];
        const pressedKeys = new Set<string>();
        const update = () => {
          for (let c = 0; c < 4; c++) {
            let low = false;
            for (let rr = 0; rr < 4; rr++) {
              const pr = r.probe(rows[rr]);
              if (pressedKeys.has(rr + ',' + c) && pr.output && !r.isHigh(rows[rr])) low = true;
            }
            r.setInput(cols[c], !low);
          }
        };
        for (const rp of rows) r.onPin(rp, update);
        const down = (e: any) => (pressedKeys.add(e.detail.row + ',' + e.detail.column), update());
        const up = (e: any) => (pressedKeys.delete(e.detail.row + ',' + e.detail.column), update());
        el.addEventListener('button-press', down);
        el.addEventListener('button-release', up);
        cleanups.push(() => (el.removeEventListener('button-press', down), el.removeEventListener('button-release', up)));
        update();
        break;
      }
    }
  }

  // Recording for the challenges
  recording.length = 0;
  const pressed: Record<string, boolean> = {};
  for (const b of sim.buttons) {
    const el = ed.elementFor(b.id);
    const down = () => (pressed[b.id] = true);
    const up = () => (pressed[b.id] = false);
    el.addEventListener('button-press', down);
    el.addEventListener('button-release', up);
    cleanups.push(() => (el.removeEventListener('button-press', down), el.removeEventListener('button-release', up)));
  }
  let recTick = 0;
  updaters.push(() => {
    if (recTick++ % 3) return;
    const s: Sample = { leds: {}, buttons: { ...pressed }, buzz: false, servos: {}, pots: {}, distances: {}, screenText: '', oledPixels: 0 };
    for (const l of sim.leds) s.leds[l.id] = !!ed.elementFor(l.id).value;
    s.buzz = sim.buzzers.some((b) => !!ed.elementFor(b.id).hasSignal);
    for (const sv of sim.servos) s.servos[sv.id] = Number(ed.elementFor(sv.id).angle);
    for (const pt of sim.pots) s.pots[pt.id] = Number(ed.elementFor(pt.id).value);
    for (const u of sim.ultrasonics) s.distances[u.id] = ed.circuit.parts.find((p) => p.id === u.id)?.sensor ?? 100;
    for (const l of sim.lcds) {
      const e = ed.elementFor(l.id);
      s.screenText += [...((e.characters ?? []) as number[])].map((c) => (c < 8 ? letterDrawn(e.font, c) : String.fromCharCode(c))).join('');
    }
    for (const o of sim.oleds) {
      const c = ed.elementFor(o.id).canvas as HTMLCanvasElement | null;
      const d = c?.getContext('2d')?.getImageData(0, 0, 128, 64).data;
      if (d) for (let i = 0; i < d.length; i += 16) if (d[i] > 100) s.oledPixels++;
    }
    recording.push(s);
    if (recording.length > 3000) recording.shift();
  });

  // Power measurement: sum of what each part draws right now
  power.now = power.sum = power.n = power.peak = 0;
  power.hist = [];
  powerParts.clear();
  const radio = radioMA();
  const ledMeters = sim.leds.filter((l) => l.pin !== null).map((l) => {
    const part = ed.circuit.parts.find((p) => p.id === l.id)!;
    const mA = Math.min(40, maxCurrent(part));
    return { m: new DutyMeter(r, l.pin!), mA, id: l.id };
  });
  const relayParts = sim.mods.filter((m) => m.type === 'relay');
  let powerTick = 0;
  let lastAngles = new Map<string, number>();
  const apart = fedApart(ed.circuit);
  let oledLit = new Map<string, number>(); // part → fraction of lit pixels (refreshed now and then)
  // what each part draws, from what it is doing right now (mA)
  const STEADY: Partial<Record<PartType, number>> = {
    ultrasonic: 15, tft: 80, bt: 40, rfid: 26, sd: 25, dfplayer: 20, mpu: 4, hx711: 2, touch: 1, ir: 2, rtc: 2, gas: 150, soil: 5, rain: 5, flame: 3,
    sound: 4, light: 1, temp: 1, pir: 1, dht: 2, joystick: 1, encoder: 1, slide: 1, pot: 1, keypad: 0, tm1637: 30, ht16k33: 40, max7219: 80, pca9685: 10,
  };
  const moved = (id: string, a: number, lim: number) => {
    const m = Math.abs(a - (lastAngles.get(id) ?? a)) > lim;
    lastAngles.set(id, a);
    return m;
  };
  updaters.push(() => {
    const asleep = r.cpu.data[0x3e] === 1; // GPIOR0 = 1 : « dormir »
    let mA = asleep ? BOARD_SLEEP_MA[board.id] ?? 30 : BOARD_MA[board.id] + radio;
    let was = 0;
    /** What was added since the last call goes to this part. */
    const count = (id: string) => (powerParts.set(id, (powerParts.get(id) ?? 0) + mA - was), (was = mA));
    count('');
    for (const { m, mA: i, id } of ledMeters) (mA += m.sample() * i), count(id);
    for (const b of sim.buzzers) if (ed.elementFor(b.id).hasSignal) (mA += 30), count(b.id);
    for (const sv of sim.servos) if (!apart.has(sv.id)) (mA += moved(sv.id, Number(ed.elementFor(sv.id).angle), 0.5) ? 200 : 8), count(sv.id);
    const tick = powerTick % 15 === 0;
    for (const p of ed.circuit.parts) {
      if (apart.has(p.id)) continue; // it has its own supply
      const el = ed.elementFor(p.id) as any;
      mA += STEADY[p.type] ?? 0;
      if (p.type === 'rgb') mA += ((el.ledRed ?? 0) + (el.ledGreen ?? 0) + (el.ledBlue ?? 0)) * 13;
      else if (p.type === 'seg4') mA += (Array.from(el.values ?? []) as number[]).filter(Boolean).length * 0.75;
      else if (p.type === 'seg7' || p.type === 'display') mA += (Array.from(el.values ?? el.querySelector?.('wokwi-7segment')?.values ?? []) as number[]).filter(Boolean).length * 12;
      else if (p.type === 'motor') mA += moved(p.id, Number(el.angle ?? 0), 0.2) ? 250 : 0;
      else if (p.type === 'stepper') mA += moved(p.id, Number(el.angle ?? 0), 0.05) ? 240 : 0;
      else if (p.type === 'lcd') mA += 3 + (el.backlight === false ? 0 : 18 * (p.lcdDim ? Number(el.brightness ?? 1) : 1));
      else if (p.type === 'oled') {
        if (tick) {
          const d = (el.canvas as HTMLCanvasElement | null)?.getContext('2d')?.getImageData(0, 0, 128, 64).data;
          if (d) {
            let n = 0;
            for (let i = 0; i < d.length; i += 16) if (d[i] > 100 || d[i + 2] > 100) n++;
            oledLit.set(p.id, n / (d.length / 16));
          }
        }
        mA += 3 + 17 * (oledLit.get(p.id) ?? 0);
      } else if (p.type === 'strip') el.querySelectorAll('i').forEach((px: HTMLElement) => {
        const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(px.style.background);
        if (m) mA += ((Number(m[1]) + Number(m[2]) + Number(m[3]) - 90) / 3 / 255) * 60;
      });
      count(p.id);
    }
    for (const rl of relayParts) if (ed.elementFor(rl.id).querySelector('.bulb.on')) (mA += 70), count(rl.id);
    power.asleep = asleep;
    power.now = mA;
    power.sum += mA;
    power.n++;
    power.peak = Math.max(power.peak, mA);
    if (powerTick % 4 === 0) (power.hist.push(mA), power.hist.length > 300 && power.hist.shift());
    if (powerTick++ % 20 === 0) renderPower();
  });

  // Plotter, oscilloscope, step by step
  plot.series.clear();
  scope.traces.clear();
  if (!$('#scope').hidden) watchScope(r);
  let plotTick = 0;
  updaters.push(() => {
    if (plotTick++ % 6 === 0) drawPlot();
    scopeFrame(r, sim);
  });
  if (step.on) showStepbar();
  else $('#stepbar').hidden = true;
  if (speedWanted) speedStart(r);
  else speed = null;
  // Live: the running block is highlighted and the variables are shown, in every run
  lastRun = codeOverride === null ? newRun(step.ids) : null;
  partSet.clear();
  step.addr.clear();
  varWrites = [];
  heardLive.vals.clear(), heardLive.fresh.clear();
  const live = foreign !== null && !!heardLive.plain;
  if (live) updaters.push(sayLive);
  r.onDebug = (cmd, value) => {
    if (live && hearLive(r, cmd, value)) return;
    if (cmd & 0x80) step.addr.set(cmd & 0x7f, value);
    else if (cmd === 2) stepTo(r, value);
    else if (lastRun && cmd === 3) tested(lastRun, step.ids[value & 0x7fff], value > 0x7fff);
    else if (cmd === 4) watchedNumber = value;
    else if (lastRun && cmd === 5) worth(lastRun, step.ids[watchedNumber], r.readFloat(value));
  };
  let varTick = 0;
  updaters.push(() => {
    if (varTick++ % 10 === 0) {
      showVars(r, '#lv-table');
      showVarBadges(r);
      if (lastRun) lastRun.end = r.cpu.cycles;
      if (showRun && varTick % 30 === 1) drawRun();
      if (step.on && step.mode === 'run') showVars(r, '#st-vars');
    }
  });

  // Multimeter: hovering a pin shows its voltage
  const meters = new Map<number, DutyMeter>();
  let tick = 0;
  updaters.push(() => {
    if (!probeRef || tick++ % 6) return;
    const { sigs, viaResistor } = netSignals(ed.circuit, probeRef);
    const n = sigs.find((x) => typeof x === 'number') as number | undefined;
    let v: string;
    let dutyN: number | undefined; // read once per measure: a second read in the same instant gives 0
    if (sigs.includes('GND')) v = '0 V (GND)';
    else if (sigs.includes('5V')) v = onEsp() && sigs.includes('3.3V') ? '3,3 V' : '5 V';
    else if (sigs.includes('3.3V')) v = '3,3 V';
    else if (n === undefined) v = 'pas relié à l’Arduino';
    else {
      const pr = r.probe(n), hi = onEsp() ? '3,3 V' : '5 V';
      if (!meters.has(n)) meters.set(n, new DutyMeter(r, n));
      const duty = meters.get(n)!.sample();
      dutyN = duty;
      if (pr.output) {
        v = duty > 0.98 ? hi + ' (sortie HAUT)' : duty < 0.02 ? '0 V (sortie BAS)' : `${(duty * (onEsp() ? 3.3 : 5)).toFixed(1).replace('.', ',')} V en moyenne (PWM ${Math.round(duty * 100)} %)`;
      } else if (n >= A && sim.pots.concat(sim.lights as any, sim.temps as any).some((x: any) => x.channel === n - A)) {
        const volts = r.adc.channelValues[n - A] ?? 0;
        v = `${((volts * (onEsp() ? 3.3 : 5)) / 5).toFixed(2).replace('.', ',')} V (analogRead ≈ ${Math.round((volts / 5) * 1023)})`;
      } else v = pr.high ? hi + ' (entrée lue HAUT)' : '0 V (entrée lue BAS)';
    }
    if (viaResistor && n !== undefined) v = `broche ${pinName(n)} à travers la résistance : ${v}`;
    // current through a LED: its current when lit × the share of time it is lit (PWM)
    const led = sim.leds.find((l) => probeRef!.startsWith(l.id + ':'));
    if (led?.mA) {
      let on = led.always ? 1 : 0;
      if (!led.always && led.pin !== null) {
        if (led.pin === n && dutyN !== undefined) on = dutyN;
        else {
          if (!meters.has(led.pin)) meters.set(led.pin, new DutyMeter(r, led.pin));
          on = meters.get(led.pin)!.sample();
        }
      }
      const mA = led.mA * on;
      v += ` · ${t('courant dans la LED')} ≈ ${mA.toFixed(mA < 10 ? 1 : 0).replace('.', ',')} mA${led.mA > 20 ? ' ⚠ ' + t('trop fort, mets une résistance plus grande') : ''}`;
    }
    $('#hover').textContent = `${probeText} → 🔌 ${v}`;
  });

  followCurves(r, appliers);
  if (sc) startScenario(r, sc, seed, appliers, updaters);
  if (testRun) testRun.hex = hex, testPlay(r, updaters);
  const past = startRewind(r);
  r.start(() => {
    if (past.rw.on) return; // the user looks at the past: nothing moves
    if (faultsOn()) faultTick();
    for (const u of updaters) u();
    if (r.cut.pins.size || r.cut.ch.size) r.float();
    past.tick();
  });
  faultsStart();
  $<HTMLButtonElement>('#stop').disabled = false;
  $<HTMLButtonElement>('#sim-pause').disabled = false;
  const bad = analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn').length;
  setStatus(bad ? `Simulation en cours · ${bad} problème(s) dans le montage` : `Simulation en cours · ${t('survole une broche pour mesurer sa tension')}`, bad ? 'busy' : 'ok');
  mate?.play();
}

// Number keys 1-9 press the virtual buttons; Delete removes the selected wire or part.
const keyDown = new Set<string>();
let pad: ReturnType<typeof setupPad> = null;
let clip: CPart | null = null;
/** No argument: toggle. true: show. false: hide. */
function toggleShortcuts(show?: boolean) {
  const box = $('#shortcuts');
  box.hidden = show === undefined ? !box.hidden : !show;
}
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  if (e.key === 'Escape') {
    if (document.body.classList.contains('presenting')) togglePresent(false);
    ed.cancelGrab();
    ed.select(null);
    toggleShortcuts(false);
    if (ed.measuring) $('#measure').click();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !runner && !/INPUT|SELECT|TEXTAREA/.test(target.tagName)) {
    $('#measure').click();
    return;
  }
  if (/INPUT|SELECT|TEXTAREA/.test(target.tagName) || target.closest?.('#blockly')) return;
  // tools of the montage, like Photoshop: V move, S selection, P pencil, A add
  if (!e.ctrlKey && !e.metaKey && !e.altKey && !runner) {
    const k = e.key.toLowerCase();
    if (k === 'v' || k === 's' || k === 'p') return void ed.setMode(k === 'v' ? 'normal' : k === 's' ? 'select' : 'pencil');
    if (k === 'a') return void document.getElementById('tc-add')?.click();
  }
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  if (mod && (key === 'z' || key === 'y') && !runner) {
    e.preventDefault();
    $(key === 'z' && !e.shiftKey ? '#c-undo' : '#c-redo').click();
    return;
  }
  if (key === '?' || e.key === 'F1') {
    e.preventDefault();
    toggleShortcuts();
    return;
  }
  if (!runner) {
    const part = ed.selectedPart();
    if (mod && key === 'c' && part) {
      clip = JSON.parse(JSON.stringify(part));
      return;
    }
    if (mod && key === 'v' && clip) {
      e.preventDefault();
      ed.paste(clip);
      return;
    }
    if (mod && key === 'd' && part) {
      e.preventDefault();
      ed.paste(part);
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      ed.deleteSelected();
      return;
    }
    if (e.key.startsWith('Arrow') && part) {
      e.preventDefault();
      const step = e.shiftKey ? 20 : 5;
      const [dx, dy] = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : [0, step];
      ed.nudge(part, dx, dy);
      return;
    }
    if (key === 'r' && part?.type === 'resistor') {
      ed.rotate(part);
      return;
    }
    if (key === 'f' && !mod) {
      ed.fit();
      return;
    }
    if ((e.key === '+' || e.key === '=') && !mod) ed.zoom(1.2);
    if (e.key === '-' && !mod) ed.zoom(1 / 1.2);
  }
  if (!runner) return;
  // a button of the page reached with Tab keeps its space bar; a part of the circuit has its own keys
  if (pad && !target.tagName.startsWith('WOKWI-') && !((e.key === ' ' || e.key === 'Enter') && target.matches?.('button:focus-visible, a:focus-visible')) && pad.key(e, true)) return e.preventDefault();
  const i = Number(e.key) - 1;
  if (i >= 0 && i < keyButtons.length && !keyDown.has(e.key) && scRun?.mode !== 'play') {
    keyDown.add(e.key);
    keyButtons[i](true);
  }
});
window.addEventListener('blur', () => pad?.release());
window.addEventListener('keyup', (e) => {
  if (runner && pad?.key(e, false)) e.preventDefault();
  const i = Number(e.key) - 1;
  if (keyDown.delete(e.key) && keyButtons[i]) keyButtons[i](false);
});

/* ---------------- Compile errors in plain words ---------------- */
let compiledMap = new Map<string, [number, number]>();
let lastCompiledCode = '';
function showCompileError(message: string) {
  const ex = explainError(message);
  const box = $('#err-box');
  box.hidden = false;
  // the faulty line, with the one before (the mistake is often just above)
  const lines = lastCompiledCode.split('\n');
  const near = ex.line && lines[ex.line - 1] !== undefined
    ? [ex.line - 1, ex.line].filter((n) => n >= 1 && lines[n - 1] !== undefined).map((n) => `<div class="${n === ex.line ? 'err-at' : ''}"><span>${n}</span>${esc(lines[n - 1].replace(/[\u0001-\u0003]/g, '')) || ' '}</div>`).join('')
    : '';
  // the smallest block that contains the line is the one to look at
  let best: string | null = null;
  if (ex.line) {
    let size = Infinity;
    for (const [id, [a, b2]] of compiledMap) if (ex.line - 1 >= a && ex.line - 1 <= b2 && b2 - a < size) [best, size] = [id, b2 - a];
  }
  box.innerHTML = `<b>⛔ ${esc(t('Le programme ne compile pas'))}</b><p>${linkTerms(esc(t(ex.text)))}</p>
    ${near ? `<div class="err-code">${near}</div>` : ''}
    ${ex.before ? `<div class="err-ex"><div><small>✗ ${esc(t('avant'))}</small><pre>${esc(ex.before)}</pre></div><div><small>✓ ${esc(t('après'))}</small><pre>${esc(ex.after ?? '')}</pre></div></div>` : ''}
    ${ex.tip ? `<p class="hint">💡 ${esc(t(ex.tip))}</p>` : ''}
    <details><summary>${esc(t('Message du compilateur'))}</summary><pre>${esc(message)}</pre></details>
    <div class="insp-row">${best ? `<button id="err-block" class="primary">${esc(t('Voir le bloc'))}</button>` : ''}<button id="err-copy">${esc(t('Copier le message'))}</button><button id="err-close">${esc(t('Fermer'))}</button></div>`;
  $('#err-close').onclick = () => (box.hidden = true);
  $('#err-copy').onclick = () => void navigator.clipboard?.writeText(message).then(() => setStatus(t('Message copié'), 'ok')).catch(() => undefined);
  if (best) {
    lastLit = best;
    ws.highlightBlock(best);
    $('#err-block').onclick = () => {
      const blk = ws.getBlockById(best!) as Blockly.BlockSvg | null;
      if (!blk) return;
      ws.centerOnBlock(best!);
      blk.select();
      blk.addSelect?.();
    };
  }
  $('#tabs button[data-tab=sim]').click();
}

/* ---------------- Presentation mode: full screen, large text, no menus ---------------- */
let scaleBeforePresent = 0.85;
function togglePresent(on?: boolean) {
  const active = on ?? !document.body.classList.contains('presenting');
  document.body.classList.toggle('presenting', active);
  document.getElementById('present-exit')?.remove();
  if (active) {
    scaleBeforePresent = ws.getScale();
    ws.setScale(1.5);
    const exit = document.createElement('button');
    exit.id = 'present-exit';
    exit.textContent = '✕ Quitter la présentation (Échap)';
    exit.onclick = () => togglePresent(false);
    document.body.appendChild(exit);
    try {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    } catch {
      /* fullscreen refused in this view */
    }
  } else {
    ws.setScale(scaleBeforePresent);
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
    } catch {
      /* nothing to leave */
    }
  }
  requestAnimationFrame(() => Blockly.svgResize(ws));
}
$('#present').onclick = () => togglePresent();

/** Code typed by hand for the ESP32: made ready for the simulated chip. null: something cannot be played. */
function handCode(): { code: string; header: string } | null {
  // both versions of what the blocks write: the real one is looked for in the text, the other one takes its place
  const take = () => [arduino.definitions, arduino.functions, arduino.setups].map((m) => new Map(m as Map<string, string>));
  generateBlocks();
  const real = take();
  const mods = state.sim!.mods, gpio = (n?: number) => (n === undefined ? -1 : Number(pinName(n).slice(1)));
  planTwin(ed.circuit.parts.some((p) => ['tft', 'touch', 'sd', 'rfid'].includes(p.type)), [...mods.filter((m) => m.type === 'ir').map((m) => gpio(m.pins.DAT)), ...irqPins(codeOverride!).map((n) => (chip() === '8266' ? GPIO_8266.indexOf(n) : n))], mods.filter((m) => m.type === 'bt').map((m) => gpio(m.pins.TXD)));
  setTwin(true);
  let sim: Map<string, string>[];
  try {
    arduino.workspaceToCode(ws);
    sim = take();
  } finally {
    setTwin(false);
  }
  const pieces: Piece[] = [];
  real.forEach((m, k) => m.forEach((text, key) => {
    const other = sim[k].get(key);
    if (key !== 'esp32' && k !== 1 && other !== undefined && other !== text) pieces.push({ real: text, sim: other });
  }));
  // only on the real board: taken away; only in the simulation: written after the piece that comes before it
  for (const [key, text] of real[0]) if (!sim[0].has(key)) pieces.push({ real: text, sim: '' });
  let before: Piece | undefined;
  for (const [key, text] of sim[0]) {
    if (real[0].has(key)) before = pieces.find((p) => p.real === real[0].get(key)) ?? before;
    else if (before && !['simtel', 'broche'].includes(key)) before.sim += '\n' + text;
  }
  refreshCode();
  const out = espToSim(codeOverride!, pieces, sim[2].get('simtel'));
  if (!out.unknown.length) return out;
  setStatus(`${t('La simulation ne sait pas jouer')} : ${out.unknown.join(', ')}. ${t('Ce programme se téléverse quand même sur la carte.')}`, 'err');
  return null;
}
/* the app: the program of the page « Code », played on the assembly beside the editor */
let foreign: string | null = null, stepBefore: Step | null = null;
const tellSim = (m: object) => document.body.classList.contains('beside') && window.parent.postMessage({ shell: 'sim', ...m }, '*');
function playText(m: any) {
  if (m.say !== undefined) return runner ? sendSerial(String(m.say)) : undefined;
  if (m.knob !== undefined) return void heardLive.knobs.set(Number(m.knob), Number(m.value));
  if (m.off || m.close) {
    stopSim();
    if (m.close) (foreign = null), document.body.classList.remove('beside'), stepBefore && goStep(stepBefore), (stepBefore = null);
    return;
  }
  document.getElementById('home')?.remove();
  if (runner) stopSim();
  stepBefore ??= curStep;
  document.body.classList.add('beside');
  if (curStep !== 'simuler') goStep('simuler');
  // only the assembly, made when the project was opened
  if (m.show) return for2(() => ed.fit()), void tellSim({ state: 'made', n: made?.n ?? 0, parts: ed.circuit.parts.length, text: made?.text ?? '' });
  // the board of the page « Code », if the assembly is still empty
  const id = FQBN_BOARD.find(([re]) => re.test(String(m.fqbn)))?.[1];
  if (id && !sameBoard(id)) {
    if (!ed.circuit.parts.some((p) => p.id !== UNO)) (boardSel.value = id), boardSel.dispatchEvent(new Event('change'));
    else setStatus(`${t('Ton montage utilise une')} ${board.label}`, 'busy');
  }
  for2(() => ed.fit()); // once the page has its new width
  foreign = codeOverride = String(m.live ?? m.code), heardLive.plain = m.live ? String(m.code) : '', heardLive.knobs.clear();
  playForeign();
}
function playForeign() {
  codeOverride = foreign;
  try {
    $<HTMLButtonElement>('#run').disabled = false;
    tellSim({ state: 'build' });
    lastPlay = false;
    $('#run').click();
    if (!lastPlay) tellSim({ state: 'error', text: $('#status').textContent ?? '' });
  } finally { codeOverride = null; }
}
/** What the C++ program says of itself while it plays (app/ui/trace.ts adds the marks): its line, its variables. */
const heardLive = { plain: '', knobs: new Map<number, number>(), line: 0, vals: new Map<number, string | number>(), fresh: new Set<number>(), k: 0, at: 0, last: 0 };
function hearLive(r: AVRRunner, cmd: number, value: number): boolean {
  const h = heardLive, d = r.cpu.data;
  const long = () => d[value] | (d[value + 1] << 8) | (d[value + 2] << 16) | (d[value + 3] << 24);
  const got = (k: number, x: string | number) => { if (h.vals.get(k) !== x) h.vals.set(k, x), h.fresh.add(k); };
  if (cmd < 16 || cmd > 27) return false;
  if (cmd === 16) h.line = value;
  else if (cmd === 17) h.k = value;
  else if (cmd === 18) got(h.k, long());
  else if (cmd === 21) got(h.k, long() >>> 0);
  else if (cmd === 19) got(h.k, r.readFloat(value));
  else if (cmd === 20) { let s = ''; for (let i = value; i < d.length && d[i] && s.length < 120; i++) s += '%' + d[i].toString(16).padStart(2, '0'); try { s = decodeURIComponent(s); } catch { s = '…'; } got(h.k, JSON.stringify(s)); }
  else if (cmd === 22 || cmd === 23) got(value, cmd === 23 ? 'oui' : 'non');
  else if (cmd === 24) h.at = value;
  else if (cmd === 26 || cmd === 27) { const x = h.knobs.get(value); if (x !== undefined) { const b = new DataView(new ArrayBuffer(4)); cmd === 27 ? b.setFloat32(0, x, true) : b.setInt32(0, x | 0, true); for (let i = 0; i < 4; i++) d[h.at + i] = b.getUint8(i); } }
  else if (cmd === 25) { const x = h.knobs.get(value); if (x !== undefined) (d[h.at] = x & 0xff), (d[h.at + 1] = (x >> 8) & 0xff); }
  return true;
}
function sayLive() {
  const h = heardLive, now = performance.now();
  if (now - h.last < 90 || !h.line) return;
  h.last = now;
  tellSim({ state: 'live', line: h.line, vals: [...h.fresh].map((k) => [k, h.vals.get(k)]) });
  h.fresh.clear();
}
const for2 = (f: () => void) => { for (const ms of [60, 450]) setTimeout(f, ms); };
let lastPlay = false, besideText = '', besideWait = 0;
function sayBeside(ch: string) {
  besideText += ch;
  if (!besideWait) besideWait = window.setTimeout(() => { tellSim({ state: 'serial', text: besideText.slice(-20000) }); besideText = ''; besideWait = 0; }, 60);
}
$('#run').onclick = () => {
  step.on = false;
  if (codeOverride === null && handProgram() !== null) return askHand('play');
  if (simOut && codeOverride === null) return runOut();
  const hand = codeOverride !== null && onEsp() ? handCode() : undefined;
  if (hand === null) return;
  const code = hand ? codeOverride! : generate(true);
  compiledMap = new Map(arduino.lineMap);
  setStatus('Compilation…', 'busy');
  $<HTMLButtonElement>('#run').disabled = true;
  lastCompiledCode = code;
  lastPlay = true;
  const go = () => vscode.postMessage({ type: 'compile', code: hand?.code ?? code, header: hand?.header, fqbn: simFqbn() });
  // one compiler for the two programs: one after the other
  if (mate) refreshMate(), void mate.build().then(go);
  else go();
};
$('#stop').onclick = () => {
  ba = null;
  testStop();
  stopSim();
  if (beforeRun && curStep === 'simuler') goStep(beforeRun);
  beforeRun = null;
  const never = lastRun ? ws.getAllBlocks(false).filter((b) => !b.outputConnection && b.isEnabled() && lastRun!.known.has(b.id) && !lastRun!.n.get(b.id)).length : 0;
  setStatus(t('Simulation arrêtée') + (never ? ` · ${never} ${t(never > 1 ? 'blocs jamais joués' : 'bloc jamais joué')} (${t('menu Simulation')})` : ''));
};
$('#write').onclick = async () => (await ownSketch()) && vscode.postMessage({ type: 'writeSketch', code: generate() });
/* Before sending to the board: wiring checked, blocks without error, memory, power, real board up to date */
/** « Téléverser par Wi-Fi »: the address of the board, then the programme goes without a cable. */
let wifiUp: { state: string; text?: string; found?: { address: string; name: string }[] } | null = null, wifiUpDraw: (() => void) | null = null;
let wifiProg: Prog = { step: 'build', steps: 2, percent: null, left: null, files: 0 };
/** The card in the Wi-Fi window, while it sends and at the end. */
function wifiSaid() {
  const box = document.querySelector<HTMLElement>('#wup-dlg .wup-say');
  if (!box || !wifiUp || !['busy', 'ok', 'error', 'stopped'].includes(wifiUp.state) || wifiSending.state === 'idle') return;
  box.className = 'wup-say sending';
  inside(box, wifiSending);
  if (wifiUp.state === 'busy') wifiSending.show(wifiProg);
  else if (wifiSending.state === 'going' && wifiUp.state === 'stopped') wifiSending.finish('off', t('Envoi arrêté'), t('La carte garde son ancien programme.'));
  else if (wifiSending.state === 'going') wifiSending.finish(wifiUp.state === 'ok', t(wifiUp.state === 'ok' ? 'Programme envoyé' : 'L’envoi a échoué'), t(wifiUp.state === 'ok' ? 'La carte redémarre.' : wifiUp.text ?? ''));
}
function wifiUploadDialog() {
  document.getElementById('wup-dlg')?.remove();
  if (!onEsp()) return confirmEsp(() => wifiUploadDialog());
  const box = document.createElement('div');
  box.id = 'wup-dlg';
  box.className = 'modal-dlg';
  wifiUp = null;
  wifiSending.state = 'idle';
  let address = localStorage.getItem('blocs-wifi-adresse') ?? '';
  const draw = () => {
    const has = !!ws.getBlocksByType('ota_start', false).find((b) => b.isEnabled()), busy = wifiUp?.state === 'busy' || wifiUp?.state === 'search', found = wifiUp?.found;
    box.innerHTML = `<div class="dr-panel" style="width:min(540px,94vw)"><div class="dr-head"><b>🛜 ${esc(t('Téléverser par Wi-Fi'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
      ${has ? `<ol class="wup"><li>${esc(t('La première fois : téléverse ce programme avec le câble USB.'))}</li><li>${esc(t('Ensuite, la carte et l’ordinateur sur le même Wi-Fi, le câble ne sert plus.'))}</li></ol>
      <div class="insp-row"><label>${esc(t('Adresse de la carte'))} <input data-k="addr" value="${esc(address)}" placeholder="192.168.1.42" spellcheck="false"${busy ? ' disabled' : ''}></label><button data-a="find"${busy ? ' disabled' : ''}>🔍 ${esc(t('Chercher'))}</button></div>
      ${found ? (found.length ? `<div class="insp-row">${found.map((x) => `<button data-ip="${esc(x.address)}">📟 ${esc(x.name)}</button>`).join('')}</div>` : `<p class="hint">${esc(t('Aucune carte trouvée. Son adresse est écrite dans le moniteur série au démarrage.'))}</p>`) : ''}
      <div class="wup-say ${wifiUp?.state ?? ''}">${esc(wifiUp?.state === 'search' ? t('Je cherche les cartes du réseau…') : t(wifiUp?.text ?? ''))}</div>
      <div class="insp-row"><button class="primary" data-a="go"${busy || !address ? ' disabled' : ''}>⬆ ${esc(t('Téléverser par Wi-Fi'))}</button><button data-a="usb">🔌 ${esc(t('Par câble USB'))}</button></div>`
        : `<p>${esc(t('Le programme doit avoir le bloc « accepter le téléversement par Wi-Fi », après la connexion au Wi-Fi.'))}</p><div class="insp-row"><button class="primary" data-a="add">➕ ${esc(t('L’ajouter au programme'))}</button></div>`}</div>`;
  };
  wifiUpDraw = () => { if (box.isConnected) draw(); };
  box.oninput = (e) => {
    address = (e.target as HTMLInputElement).value.trim();
    (box.querySelector('[data-a=go]') as HTMLButtonElement).disabled = !address;
  };
  box.onclick = (e) => {
    const el = e.target as HTMLElement, a = el.closest<HTMLElement>('[data-a]')?.dataset.a, ip = el.closest<HTMLElement>('[data-ip]')?.dataset.ip;
    if (e.target === box || a === 'close') return box.remove();
    if (ip) (address = ip), draw();
    else if (a === 'add') {
      Blockly.Events.setGroup(true);
      if (!['wifi_connect', 'wifi_portal'].some((x) => ws.getBlocksByType(x, false).length)) addToProgram({ type: 'wifi_portal' }, 'SETUP');
      // just after the connection, before what comes next
      const made = Blockly.serialization.blocks.append({ type: 'ota_start', fields: { NAME: 'ma-carte', PASS: 'maison-' + (1000 + Math.floor(Math.random() * 9000)) } }, ws, { recordUndo: true });
      (ws.getBlocksByType('wifi_portal', false)[0] ?? ws.getBlocksByType('wifi_connect', false)[0]).nextConnection!.connect(made.previousConnection!);
      Blockly.Events.setGroup(false);
      refreshCode();
      draw();
    } else if (a === 'find') (wifiUp = { state: 'search' }), draw(), vscode.postMessage({ type: 'wifiUpload', op: 'find' });
    else if (a === 'usb') box.remove(), $('#upload').click();
    else if (a === 'go') {
      const b = ws.getBlocksByType('ota_start', false).find((x) => x.isEnabled())!;
      localStorage.setItem('blocs-wifi-adresse', address);
      tellApp({ shell: 'ota', address, password: String(b.getFieldValue('PASS')) });
      wifiUp = { state: 'busy', text: 'Compilation…' };
      wifiProg = NOTHING;
      wifiSending.start();
      draw();
      wifiSaid();
      vscode.postMessage({ type: 'wifiUpload', op: 'send', fqbn: board.fqbn, big: espMemory().part.id !== 'default', code: generate(), address, password: String(b.getFieldValue('PASS')) });
    }
  };
  draw();
  document.body.appendChild(box);
}
/** A problem that a click can solve. */
interface Repair { text: string; label: string; run: () => void }
/** The first fix of each problem of the circuit and of the blocks. Those that ask something (« Choisir… ») stay in the list, without the automatic repair. */
function repairs(): { all: { text: string; bad: boolean; go: () => void; fixes: Repair[] }[]; auto: Repair[] } {
  const order = { error: 0, warn: 1, info: 2, ok: 3 };
  const all = [
    ...analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn').sort((a, b) => order[a.level] - order[b.level]).map((i) => ({
      text: i.text, bad: i.level === 'error', go: () => (goStep('monter'), showTab('sim'), setPanel('checks', true), i.partId && ed.select({ part: i.partId })), fixes: (i.fixes ?? []).map((f) => ({ text: i.text, label: f.label, run: f.run })),
    })),
    ...blockIssues.filter((i, k) => blockIssues.findIndex((x) => x.text === i.text) === k).map((i) => ({ // the same problem in several blocks: one line
      text: i.text, bad: false, go: () => (goStep('programmer'), setTimeout(() => (ws.centerOnBlock(i.block.id), i.block.select()), 100)),
      fixes: i.fix ? [{ text: i.text, label: i.fixLabel ?? 'Réparer', run: () => (Blockly.Events.setGroup(true), i.fix!(), Blockly.Events.setGroup(false)) }] : [],
    })),
  ];
  return { all, auto: all.flatMap((x) => (x.fixes[0] && !/^Choisir/.test(x.fixes[0].label) ? [x.fixes[0]] : [])) };
}
/** « Tout réparer »: one after the other, because a fix can solve or show others. */
function repairAll(): string[] {
  const done: string[] = [];
  if (runner) stopSim();
  for (let k = 0; k < 40; k++) {
    runChecks();
    runBlockLint();
    const next = repairs().auto.find((r) => !done.includes(r.text));
    if (!next) break;
    done.push(next.text);
    next.run();
  }
  runChecks();
  runBlockLint();
  return done;
}
/** Too much for the USB: a power supply for what takes the most. */
function addSupply() {
  const alim = ed.circuit.parts.find((p) => p.type === 'alim') ?? ed.addFunction('alim', undefined, undefined, true);
  for (const x of ed.circuit.parts.slice()) if (['servo', 'strip', 'stepper', 'pca9685'].includes(x.type) && !fedApart(ed.circuit).has(x.id)) ed.feedFrom(x, alim);
}
const hungryParts = () => ed.circuit.parts.filter((x) => ['servo', 'strip', 'stepper', 'pca9685'].includes(x.type) && !fedApart(ed.circuit).has(x.id));
function preUploadChecks(): { ok: boolean; text: string; fix?: string }[] {
  runChecks();
  runBlockLint();
  const bad = analysis.issues.filter((i) => i.level === 'error');
  const warn = analysis.issues.filter((i) => i.level === 'warn');
  const apart = fedApart(ed.circuit), maxmA = BOARD_MA[board.id] + ed.circuit.parts.reduce((a, p) => a + (apart.has(p.id) ? 0 : maxCurrent(p)), 0);
  const { plug, unplug } = wiringChanges();
  const changes = wiredRef ? plug.length + unplug.length : 0;
  const flash = /Flash (\d+)/.exec(lastFlash)?.[1];
  return [
    { ok: !bad.length, text: bad.length ? `${t('Montage')} : ${bad.length} ${t('erreur(s)')} — ${bad[0].text}` : warn.length ? `${t('Montage')} : ${warn.length} ${t('remarque(s), mais pas d’erreur')}` : t('Montage : tout est bien branché'), fix: 'checks' },
    { ok: !blockIssues.length, text: blockIssues.length ? `${t('Blocs')} : ${blockIssues.length} ${t('problème(s)')} — ${blockIssues[0].text}` : t('Blocs : aucun problème'), fix: 'checks' },
    { ok: !flash || Number(flash) < 98, text: flash ? `${t('Mémoire')} : ${flash} % ${onEsp() ? t('de la carte') : t('de la carte (dernière simulation)')}` : t('Mémoire : lance une simulation pour la connaître') },
    ...(onEsp() && espMemory().part.id !== 'default' ? [{ ok: false, text: espMemory().pc > 98 ? t('Le programme est trop gros pour l’ESP32 : enlève le Bluetooth ou le téléversement par Wi-Fi.') : `${t('Le programme est plus gros que la place normale. Dans l’Arduino IDE : Outils › Partition Scheme ›')} ${espMemory().part.menu}` }] : []),
    { ok: maxmA < 450, text: maxmA < 450 ? `${t('Alimentation')} : ${Math.round(maxmA)} mA ${t('au plus, l’USB suffit')}` : `${t('Alimentation')} : ${Math.round(maxmA)} mA ${t('au plus : plus que les 500 mA de l’USB, prévois une alimentation à part')}`, fix: hungryParts().length ? 'supply' : undefined },
    { ok: !changes, text: !wiredRef ? t('Vraie carte : pas encore notée comme câblée (onglet Câblage)') : changes ? `${t('Vraie carte')} : ${changes} ${t('changement(s) de câblage à faire d’abord')}` : t('Vraie carte : câblage à jour'), fix: changes || !wiredRef && ed.circuit.wires.length ? 'wires' : undefined },
  ];
}
/* « Téléversement rapide »: the extension compiles as soon as this page opens, the click only sends. */
let quickState: { state: string; text?: string; port?: string; at?: string; buildMs?: number; sendMs?: number; again?: boolean; retry?: Retry } = { state: 'idle' };
let quickProg: Prog | null = null;
let quickId = 0, quickKey = '';
const quickMsg = (op: 'prepare' | 'send') => ({ type: 'quick', op, id: quickId, code: generate(), fqbn: board.fqbn, big: onEsp() && espMemory().part.id !== 'default', check: prefs.check !== false, serialPins: usesSerialPins() });
/** The pins of the serial link are taken by a component: nothing more can be sent on them. */
const usesSerialPins = () => !onEsp() && ed.circuit.wires.some((w) => [w.a, w.b].some((r) => /^uno:(0|1|RX|TX|D0|D1)(\.\d)?$/.test(r)));
/** Compiles ahead when the program has changed; nothing to do while it is being sent. */
function quickPrepare() {
  if (curStep !== 'envoyer' || quickState.state === 'nocli' || ['build', 'send'].includes(quickState.state)) return;
  const m = quickMsg('prepare'), key = m.fqbn + m.big + m.code;
  if (key === quickKey) return;
  quickKey = key;
  m.id = ++quickId;
  quickState = { state: 'preparing' };
  quickProg = null;
  sending.state = 'idle';
  drawQuick();
  vscode.postMessage(m);
}
/** The card of the upload (sendcard.ts): the same one until its end, so that it moves without starting anew. */
const sending = new SendCard(document, t), wifiSending = new SendCard(document, t);
const inside = (box: HTMLElement, c: SendCard) => { if (c.el.parentElement !== box || box.childNodes.length > 1) box.replaceChildren(c.el); };
sending.act = (a) => {
  if (a === 'stop') return vscode.postMessage({ type: 'quick', op: 'stop' });
  doUpload(a === 'slow' || a === 'old' ? a : undefined, a === 'boot');
};
wifiSending.act = (a) => a === 'stop' ? vscode.postMessage({ type: 'wifiUpload', op: 'stop' }) : document.querySelector<HTMLElement>('#wup-dlg [data-a=go]')?.click();
const NOTHING: Prog = { step: 'build', steps: 1, percent: null, left: null, files: 0 };
function drawQuick() {
  const box = document.querySelector<HTMLElement>('.sp-quick');
  if (!box) return;
  const q = quickState, s = (ms = 0) => (ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const why = q.text ? esc(q.text) : '';
  if (['build', 'send'].includes(q.state) || (q.state === 'preparing' && quickProg)) {
    box.className = 'sp-quick going';
    inside(box, sending);
    sending.show(quickProg ?? NOTHING, { port: q.state === 'send' ? q.text : '', ahead: q.state === 'preparing' });
    ($('#upload') as HTMLButtonElement).disabled = q.state !== 'preparing';
    return;
  }
  if (q.state === 'done' || (q.state === 'failed' && sending.state !== 'idle')) {
    const ok = q.state === 'done';
    box.className = 'sp-quick going';
    inside(box, sending);
    if (sending.state === 'going') sending.finish(ok, t(ok ? 'Programme envoyé' : q.at === 'port' ? 'Aucune carte trouvée' : q.at === 'build' ? 'Le programme a une erreur' : 'L’envoi a échoué'),
      ok ? `${q.port ?? ''} · ${q.again ? t('déjà compilé') : `${t('compilation')} ${s(q.buildMs)} s`}, ${t('envoi')} ${s(q.sendMs)} s` : [q.text || t('L’envoi a échoué.'), STUDIO ? '' : t('Tu peux réessayer, ou utiliser « Téléverser avec l’IDE ».')].filter(Boolean).join(' '), q.at === 'send' ? q.retry : q.at === 'port' ? { again: true } : undefined);
  } else if (q.state === 'stopped') {
    box.className = 'sp-quick going';
    inside(box, sending);
    if (sending.state === 'going') sending.finish('off', t('Envoi arrêté'), t(q.at === 'build' ? 'Rien n’a été envoyé : la carte garde son programme.' : 'Renvoie le programme quand tu veux : la carte n’est pas abîmée.'), { again: true });
  } else {
  box.className = 'sp-quick ' + (q.state === 'done' ? 'ok' : q.state === 'failed' || q.state === 'notready' ? 'bad' : ['build', 'send', 'preparing'].includes(q.state) ? 'busy' : '');
  box.innerHTML = {
    preparing: esc(t('Le programme se prépare pendant que tu branches la carte…')),
    ready: `✔ ${esc(t('Programme prêt : il partira tout de suite.'))}`,
    notready: `⚠ ${why}`,
    nocli: esc(t('Le téléversement rapide a besoin d’arduino-cli, livré avec l’Arduino IDE 2. L’envoi normal reste possible.')),
    failed: `⚠ ${why || esc(t('L’envoi a échoué.'))} ${STUDIO ? '' : esc(t('Tu peux réessayer, ou utiliser « Téléverser avec l’IDE ».'))}`,
  }[q.state] ?? '';
  }
  if (q.state === 'done' && quickCheck) {
    const v = VERDICTS[quickCheck.verdict];
    box.insertAdjacentHTML('beforeend', `<div class="up-check ${v.ok ? 'ok' : quickCheck.verdict === 'wait' ? 'busy' : 'bad'}">${icon(v.ok ? 'pulse' : quickCheck.verdict === 'wait' ? 'usb' : 'warn', 18)}<div><b>${esc(t(v.title))}</b>${v.text ? `<p>${esc(t(v.text))}</p>` : ''}${quickCheck.said ? `<pre>${esc(quickCheck.said)}</pre>` : ''}${v.ok || quickCheck.verdict === 'wait' ? '' : `<button data-do="board-test">${esc(t('Tester ma carte'))}</button> <button data-do="board-live">${esc(t('Carte en direct'))}</button>`}</div></div>`);
  }
  ($('#upload') as HTMLButtonElement).disabled = q.state === 'build' || q.state === 'send';
}
let quickCheck: { verdict: Verdict; said?: string } | null = null;
function doUpload(how?: 'slow' | 'old', boot = false) {
  went.sent = true;
  if (quickState.state === 'nocli') return ideUpload();
  if (curStep !== 'envoyer') goStep('envoyer');
  if (quickState.state !== 'preparing') (quickProg = null), sending.start();
  sending.boot = boot;
  quickState = { state: 'build' };
  quickCheck = null;
  drawQuick();
  const m = { ...quickMsg('send'), how };
  quickKey = m.fqbn + m.big + m.code;
  vscode.postMessage(m);
}
/** The sketch of the IDE is written, then the IDE sends it itself. */
async function ideUpload() {
  if (!await ownSketch()) return;
  went.sent = true;
  vscode.postMessage({ type: 'upload', code: generate(), fqbn: board.fqbn, big: onEsp() && espMemory().part.id !== 'default' });
}
$('#upload').onclick = () => {
  const checks = preUploadChecks();
  if (checks.every((c) => c.ok)) return doUpload();
  document.getElementById('preup-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'preup-dlg';
  box.innerHTML = `<div class="dr-panel" style="width:min(560px,94vw)"><div class="dr-head"><b>⬆ ${esc(t('Avant de téléverser'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="preup-list">${checksHtml(checks)}</div>
    <div class="insp-row"><button data-a="go" class="primary">⬆ ${esc(t('Téléverser quand même'))}</button><button data-a="close">${esc(t('Corriger d’abord'))}</button></div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (e.target === box || a === 'close') return box.remove();
    if (a === 'go') return box.remove(), doUpload();
    const see = el.closest('[data-see],[data-fix=wires]');
    if (checksClick(el, () => {
      if (curStep === 'envoyer') renderSendPage();
      if (box.isConnected) box.querySelector('.preup-list')!.innerHTML = checksHtml(preUploadChecks());
    }) && see) box.remove();
  };
};
$('#wokwi').onclick = () =>
  vscode.postMessage({ type: 'openExternal', url: 'https://wokwi.com/projects/new/arduino-uno', code: generate() });
$('#tinkercad').onclick = () =>
  vscode.postMessage({ type: 'openExternal', url: 'https://www.tinkercad.com/circuits', code: generate() });
$('#diagram').onclick = async () => {
  const text = JSON.stringify(toWokwiDiagram(ed.circuit), null, 2);
  try {
    await navigator.clipboard.writeText(text);
    const { absent, replaced } = wokwiMissing(ed.circuit);
    setStatus('diagram.json copié : colle-le dans l’onglet diagram.json de Wokwi', 'ok');
    if (absent.length || replaced.length) tell(['Le diagram.json est copié : colle-le dans Wokwi.', absent.length ? `Wokwi n’a pas ces composants, ils manquent : ${absent.join(', ')}.` : '', replaced.length ? `Remplacés pour l’essai : ${replaced.join(', ')}.` : ''].filter(Boolean).join('\n\n'));
  } catch {
    $('#code').textContent = text;
    setStatus('Copie impossible : le diagram.json est affiché dans l’onglet Code', 'err');
  }
};
const exportSel = $<HTMLSelectElement>('#export');
/** Export the program as a PlatformIO project or as a MicroPython file. */
function exportCode(what: 'pio' | 'mpy') {
  const cpp = generate();
  if (what === 'pio') {
    vscode.postMessage({ type: 'saveFolder', files: { 'platformio.ini': platformioIni(board.id, cpp), 'src/main.cpp': platformioMain(cpp) } });
    setStatus('Choisis le dossier du projet PlatformIO : platformio.ini et src/main.cpp y seront créés', 'ok');
    return;
  }
  const r = toMicroPython(cpp);
  vscode.postMessage({ type: 'saveFolder', files: { 'main.py': r.py } });
  if (r.unsupported.length) setStatus(`${r.unsupported.length} ligne(s) à reprendre à la main dans main.py (marquées « NON CONVERTI »)`, 'err');
  else setStatus('main.py prêt : choisis le dossier où l’enregistrer', 'ok');
}
exportSel.onchange = async () => {
  const what = exportSel.value;
  exportSel.value = '';
  if (!what) return;
  if (what === 'pio' || what === 'mpy') {
    exportCode(what);
    return;
  }
  setStatus('Création de l’image…', 'busy');
  try {
    if (what === 'circuit') $('#tabs button[data-tab=sim]').click();
    const dataUrl = what === 'blocks' ? await blocksPng(ws) : await circuitPng($('#stage'), ed.circuit.notes);
    vscode.postMessage({ type: 'saveImage', dataUrl, name: what === 'blocks' ? 'blocs.png' : 'montage.png' });
    setStatus('Image prête : choisis où l’enregistrer', 'ok');
  } catch (e) {
    setStatus('Impossible de créer l’image : ' + (e as Error).message, 'err');
  }
};
$('#import-open').onclick = () => ($('#import').hidden = !$('#import').hidden);
$('#import-cancel').onclick = () => ($('#import').hidden = true);
$('#import-go').onclick = () => {
  try {
    const r = importCode($<HTMLTextAreaElement>('#import-src').value);
    $('#import').hidden = true;
    $('#import-msg').textContent = '';
    goStep('programmer');
    importReport(r);
  } catch (e) {
    loading = false;
    $('#import-msg').textContent = 'Impossible de lire ce code : ' + (e as Error).message;
  }
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(generate());
    setStatus('Code copié', 'ok');
  } catch {
    setStatus('Copie impossible', 'err');
  }
};
let serialAtStart = true; // the next letter starts a line
let simStart = performance.now();
$('#serial-clear').onclick = () => {
  serialEl.textContent = '';
  serialAtStart = true;
};
$('#serial-copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(serialEl.textContent ?? '');
    setStatus('Moniteur série copié', 'ok');
  } catch {
    setStatus('Copie impossible : sélectionne le texte et fais Ctrl+C', 'err');
  }
};
// Typing in the serial monitor: bytes go to the Arduino one by one (like the real USB link)
let rxQueue: number[] = [];
function pumpSerial() {
  if (!runner || !rxQueue.length) return;
  if (runner.usart.writeByte(rxQueue[0])) rxQueue.shift();
}
function sendSerial(text: string) {
  rxQueue.push(...new TextEncoder().encode(text + '\n'));
  serialEl.textContent += '› ' + text + '\n';
  pumpSerial();
}
$('#serial-send').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $<HTMLInputElement>('#serial-in');
  if (simOut) return simOut.type(input.value), (serialEl.textContent += '› ' + input.value + '\n'), void (input.value = '');
  if (!runner) {
    setStatus('Lance la simulation pour envoyer un message', 'busy');
    return;
  }
  scNote({ p: 'serial', k: 'raw', d: input.value });
  sendSerial(input.value);
  input.value = '';
});
$<HTMLInputElement>('#mute').onchange = (e) => {
  beeper.muted = (e.target as HTMLInputElement).checked;
};

/** Shows one of the pages of the work area (montage, wiring, code, diagram). */
function showTab(name: string) {
  document.querySelectorAll('#tabs button, #side .tab').forEach((x) => x.classList.remove('active'));
  document.querySelector(`#tabs [data-tab=${name}]`)?.classList.add('active');
  $('#tab-' + name).classList.add('active');
  document.body.dataset.tab = name;
  if (name === 'code') refreshCode();
  else if (name === 'schema') renderSchema();
  else if (name === 'cablage') renderWiringPage();
  else requestAnimationFrame(() => ed.refresh());
}
document.querySelectorAll<HTMLButtonElement>('#tabs button').forEach((b) => {
  b.onclick = () => {
    const name = b.dataset.tab!;
    if (name === 'aide' || name === 'defis') return openHelp(name);
    const at = curStep; // each page belongs to a step
    if (name === 'code' ? at !== 'programmer' : name === 'sim' ? at === 'envoyer' : at !== 'monter') goStep(name === 'code' ? 'programmer' : 'monter');
    showTab(name);
  };
});

/* ---------------- Help tab: libraries, lessons, troubleshooting ---------------- */
/** Reads the « TEST OK » / « TEST ECHEC » lines of the serial monitor. */
function renderTests() {
  const lines = (serialEl.textContent ?? '').split('\n');
  const res = lines.map((l) => /^TEST (OK|ECHEC) (.*?) : obtenu (.*)$/.exec(l.trim())).filter(Boolean) as RegExpExecArray[];
  $('#tests-out').innerHTML = res.length
    ? res.map((m) => `<li class="${m[1] === 'OK' ? 'ok' : 'ko'}">${m[1] === 'OK' ? '✓' : '✕'} ${esc(m[2])} : ${esc(t('obtenu'))} ${esc(m[3])}</li>`).join('') +
      `<li><b>${res.filter((m) => m[1] === 'OK').length} / ${res.length} ${esc(t('réussi(s)'))}</b></li>`
    : `<li class="hint">${esc(t('Aucun test. Ajoute un bloc « tester … doit valoir … » dans la catégorie Tests, puis lance la simulation.'))}</li>`;
}
function renderGlossary() {
  const q = ($('#gloss-search') as HTMLInputElement).value.trim().toLowerCase();
  $('#gloss').innerHTML = GLOSSARY.filter(([k, v]) => !q || k.toLowerCase().includes(q) || v.toLowerCase().includes(q))
    .map(([k, v]) => `<dt><b>${esc(k)}</b></dt><dd>${esc(v)}</dd>`).join('') || `<p class="hint">${esc(t('Rien trouvé.'))}</p>`;
}
function libHtml(n: LibNeed) {
  const steps = n.info.builtin
    ? '<li>Déjà inclus avec l’Arduino IDE : rien à installer.</li>'
    : `<li>Menu <b>Croquis → Inclure une bibliothèque → Gérer les bibliothèques…</b></li><li>Tape <b>${esc(n.lib)}</b> et clique sur <b>Installer</b>.</li>`;
  return `<div class="defi lib-card"><div class="defi-title">${esc(n.lib)}</div>
    <div class="hint">Pour : ${esc(n.parts.join(', '))}</div>
    <ol>${steps}<li>En haut du programme : <code>${esc(n.info.include)}</code></li></ol>
    ${n.info.note ? `<p class="hint">⚠ ${esc(n.info.note)}</p>` : ''}
    <pre class="lib-example">${esc(n.info.example)}</pre></div>`;
}
let aideReady = false;
function renderAide() {
  if (!aideReady) {
    aideReady = true;
    $('#tutos').innerHTML = TUTORIALS.map((t, i) => `<button data-tuto="${i}">${esc(t.title)}</button>`).join('');
    $('#tutos').querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => startTutorial(TUTORIALS[Number(b.dataset.tuto)])));
    $('#guided').innerHTML = GUIDED.map((g, i) => `<div class="defi"><div class="defi-title">${esc(g.title)} <span class="level">${esc(t(g.level))}</span></div>
      <div>${esc(g.goal)}</div><button data-g="${i}" class="primary">${esc(t('Ouvrir le projet'))}</button></div>`).join('');
    $('#guided').querySelectorAll<HTMLButtonElement>('button[data-g]').forEach((b) => (b.onclick = () => {
      const g = GUIDED[Number(b.dataset.g)];
      if (runner) stopSim();
      openDoc(g.make(), g.title);
      startTutorial({ title: g.title, steps: g.steps.map((text) => ({ text })) });
    }));
    $('#gloss-search').oninput = renderGlossary;
    $('#tests-refresh').onclick = renderTests;
    $('#analyse').onclick = () => {
      const pwm = board.pwm;
      const found = analyzeCode(lastCode, pwm);
      $('#analyse-out').innerHTML = found.length
        ? found.map((f, i) => `<li class="${f.level}" data-i="${i}">${f.level === 'warn' ? '⚠' : 'ℹ'} ${linkTerms(esc(f.text))}${f.line ? ` <span class="hint">(${esc(t('ligne'))} ${f.line})</span>` : ''}</li>`).join('')
        : `<li class="ok">✓ ${esc(t('Rien à signaler : le programme est propre.'))}</li>`;
      $('#analyse-out').querySelectorAll<HTMLElement>('li[data-i]').forEach((li) => (li.onclick = () => {
        const f = found[Number(li.dataset.i)];
        if (!f.line) return;
        // the block that holds this line, the smallest one
        let best: string | null = null;
        let size = Infinity;
        for (const [id, [a, b2]] of arduino.lineMap) if (f.line! - 1 >= a && f.line! - 1 <= b2 && b2 - a < size) [best, size] = [id, b2 - a];
        if (best) {
          lastLit = best;
          ws.highlightBlock(best);
        }
      }));
    };
    $('#diag').onclick = () => {
      const out = diagnose({
        circuit: ed.circuit, sim: analysis.sim, issues: analysis.issues, code: lastCode, running: !!runner,
        rec: recording, serial: serialEl.textContent ?? '', compileError: lastCompileError,
      });
      $('#diag-out').innerHTML = out.map((x) => `<li>${esc(x)}</li>`).join('');
    };
  }
  renderGlossary();
  renderTests();
  const needs = libraryNeeds(ed.circuit.parts, (p) => partLabel(ed.circuit, p));
  $('#libs').innerHTML = needs.length ? needs.map(libHtml).join('') : '<p class="hint">Ton montage n’utilise aucune bibliothèque à installer.</p>';
}

/* ---------------- Schematic, bill of materials, resistor calculator ---------------- */
function renderSchema() {
  const { svg } = schematicSvg(ed.circuit);
  $('#schema').innerHTML = svg;
  $('#bom').innerHTML = billOfMaterials(ed.circuit).map(([d, n]) => `<tr><td>${n} ×</td><td>${esc(d)}</td></tr>`).join('');
}
function renderCalc() {
  const color = $<HTMLSelectElement>('#calc-color').value;
  const v = Number($<HTMLSelectElement>('#calc-v').value);
  const ma = Number($<HTMLSelectElement>('#calc-ma').value);
  const vf = ({ red: 2.0, orange: 2.1, yellow: 2.1, green: 2.2, blue: 3.0, white: 3.0 } as Record<string, number>)[color];
  if (v <= vf) {
    $('#calc-out').textContent = `Impossible : une LED ${$<HTMLSelectElement>('#calc-color').selectedOptions[0].text} a besoin d’environ ${vf} V.`;
    return;
  }
  const r = suggestResistor(color, ma, v);
  $('#calc-out').innerHTML = `R = (${String(v).replace('.', ',')} V − ${String(vf).replace('.', ',')} V) ÷ ${ma} mA = <b>${Math.round(((v - vf) / ma) * 1000)} Ω</b> → prends la valeur standard <b>${fmtOhms(r)}</b> (courant réel ≈ ${ledCurrent(color, r, v).toFixed(1).replace('.', ',')} mA).`;
}
document.querySelectorAll('#calc select').forEach((x) => x.addEventListener('change', renderCalc));
renderCalc();
$('#bom-copy').onclick = async () => {
  const text = billOfMaterials(ed.circuit).map(([d, n]) => `${n} × ${d}`).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    setStatus('Liste du matériel copiée', 'ok');
  } catch {
    setStatus('Copie impossible', 'err');
  }
};
$('#schema-png').onclick = async () => {
  const { svg, width, height } = schematicSvg(ed.circuit);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = width * 2;
    c.height = height * 2;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    vscode.postMessage({ type: 'saveImage', dataUrl: c.toDataURL('image/png'), name: 'schema.png' });
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

/* ---------------- Faults to find ---------------- */
type Fault = { part: string; kind: string; text: string; apply: () => void };
let panne: { part: string; text: string; tries: number } | null = null;
let pannesReussies = 0;
function faultsOf(): Fault[] {
  const c = ed.circuit;
  const out: Fault[] = [];
  const wiresOf = (ref: string) => c.wires.filter((w) => w.a === ref || w.b === ref);
  const swapRef = (w: Wire, from: string, to: string) => (w.a === from ? (w.a = to) : w.b === from ? (w.b = to) : null);
  for (const p of c.parts) {
    const L = partLabel(c, p);
    if (p.type === 'led') {
      const k = wiresOf(`${p.id}:C`);
      if (k.length) out.push({ part: p.id, kind: 'gnd', text: `le fil entre la patte – de ${L} et le GND a été enlevé`, apply: () => (c.wires = c.wires.filter((w) => !k.includes(w))) });
      out.push({ part: p.id, kind: 'reverse', text: `${L} est branchée à l’envers`, apply: () => {
        const a = wiresOf(`${p.id}:A`), ca = wiresOf(`${p.id}:C`);
        a.forEach((w) => swapRef(w, `${p.id}:A`, `${p.id}:C`));
        ca.forEach((w) => swapRef(w, `${p.id}:C`, `${p.id}:A`));
      } });
    }
    if (p.type === 'resistor') {
      out.push({ part: p.id, kind: 'value', text: `${L} a été remplacée par une 100 kΩ (beaucoup trop forte)`, apply: () => (p.value = 100000) });
      const ends = [1, 2].map((n) => wiresOf(`${p.id}:${n}`)[0]).map((w, i) => w && (w.a === `${p.id}:${i + 1}` ? w.b : w.a));
      if (ends[0] && ends[1]) out.push({ part: ends[0].split(':')[0], kind: 'short', text: `une résistance a disparu : la LED est branchée directement sur la broche`, apply: () => {
        c.wires = c.wires.filter((w) => !w.a.startsWith(p.id + ':') && !w.b.startsWith(p.id + ':'));
        c.parts = c.parts.filter((x) => x !== p);
        c.wires.push({ id: 'pn' + Date.now(), a: ends[0]!, b: ends[1]!, color: '#2e9e4f' });
      } });
    }
    if (p.type === 'button') {
      const w = wiresOf(`${p.id}:2.r`)[0] ?? wiresOf(`${p.id}:2.l`)[0];
      if (w) out.push({ part: p.id, kind: 'side', text: `les deux fils de ${L} sont du même côté (patte 1)`, apply: () => (swapRef(w, `${p.id}:2.r`, `${p.id}:1.r`) ?? swapRef(w, `${p.id}:2.l`, `${p.id}:1.r`)) });
    }
    if (p.type === 'buzzer') {
      const m = wiresOf(`${p.id}:1`);
      if (m.length) out.push({ part: p.id, kind: 'gnd', text: `le fil – de ${L} n’est plus branché au GND`, apply: () => (c.wires = c.wires.filter((w) => !m.includes(w))) });
    }
    if (p.type === 'lcd' || p.type === 'oled') {
      const sda = wiresOf(`${p.id}:SDA`)[0], scl = wiresOf(`${p.id}:SCL`)[0];
      if (sda && scl) out.push({ part: p.id, kind: 'swap', text: `les fils SDA et SCL de ${L} sont inversés`, apply: () => {
        swapRef(sda, `${p.id}:SDA`, `${p.id}:SCL`);
        swapRef(scl, `${p.id}:SCL`, `${p.id}:SDA`);
      } });
    }
    if (p.type === 'servo') {
      const v = wiresOf(`${p.id}:V+`);
      if (v.length) out.push({ part: p.id, kind: 'power', text: `le fil rouge (+5V) de ${L} a été enlevé`, apply: () => (c.wires = c.wires.filter((w) => !v.includes(w))) });
    }
  }
  return out;
}
function setPanneMode(on: boolean) {
  document.body.classList.toggle('panne-mode', on);
  ['#pn-hint', '#pn-check', '#pn-give'].forEach((id) => ($<HTMLButtonElement>(id).disabled = !on));
}
$('#pn-new').onclick = () => {
  if (runner) stopSim();
  const pool = ['feu', 'simon', 'piano', 'radar', 'chrono', 'musique', 'servopot', 'meteo'];
  const ex = pool[Math.floor(Math.random() * pool.length)];
  openDoc(EXAMPLES[ex].make(), t('Panne à trouver'));
  const faults = faultsOf();
  const f = faults[Math.floor(Math.random() * faults.length)];
  f.apply();
  ed.load(ed.circuit);
  resetHistory();
  panne = { part: f.part, text: f.text, tries: 0 };
  setPanneMode(true);
  refreshCode();
  runChecks();
  scheduleSave();
  $('#pn-msg').innerHTML = `${t('Exemple')} « ${esc(t(EXAMPLES[ex].label).replace(/^Exemple : /, ''))} » : ${t('une panne est cachée. Simule, cherche, répare, puis clique sur « J’ai réparé ! ».')}`;
};
$('#pn-hint').onclick = () => {
  if (!panne) return;
  ed.select({ part: panne.part });
  $('#tabs button[data-tab=sim]').click();
  $('#pn-msg').textContent = t('Indice : regarde le composant entouré.');
};
$('#pn-check').onclick = () => {
  if (!panne) return;
  runChecks();
  panne.tries++;
  const target = analysis.partState.get(panne.part);
  const bad = analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn');
  const gone = !ed.circuit.parts.some((p) => p.id === panne!.part);
  if ((target === 'ok' || (gone && !bad.length)) && !bad.length) {
    pannesReussies++;
    $('#pn-msg').innerHTML = `<b>🏅 ${t('Bravo, réparé !')}</b> ${t('La panne')} : ${esc(panne.text)}. (${panne.tries} ${t('essai(s)')}, ${pannesReussies} ${t('panne(s) réparée(s)')})`;
    panne = null;
    setPanneMode(false);
  } else $('#pn-msg').textContent = t('Pas encore : le montage a toujours un problème. Continue à chercher !');
};
$('#pn-give').onclick = () => {
  if (!panne) return;
  $('#pn-msg').innerHTML = `${t('La panne')} : <b>${esc(panne.text)}</b>. ${t('La vérification du montage est de nouveau visible pour t’aider à réparer.')}`;
  ed.select({ part: panne.part });
  panne = null;
  setPanneMode(false);
};

/* ---------------- Challenges ---------------- */
const done = new Set<string>();
try {
  for (const id of JSON.parse(localStorage.getItem('blocs-defis') ?? '[]')) done.add(id);
} catch {
  /* storage unavailable */
}
function renderChallenges() {
  const host = $('#defis');
  host.innerHTML = '';
  for (const ch of CHALLENGES) {
    const card = document.createElement('div');
    card.className = 'defi' + (done.has(ch.id) ? ' done' : '');
    card.innerHTML = `<div class="defi-title">${done.has(ch.id) ? '🏅 ' : ''}${esc(ch.title)}</div><div>${esc(ch.goal)}</div>
      <ol>${ch.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><button>Vérifier</button><ul class="defi-res"></ul>`;
    card.querySelector('button')!.onclick = () => {
      refreshCode();
      const res = checkChallenge(ch, { circuit: ed.circuit, sim: analysis.sim, code: lastCode });
      card.querySelector('.defi-res')!.innerHTML = res.map((r) => `<li class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✓' : '✕'} ${esc(r.label)}</li>`).join('') +
        (res.every((r) => r.ok) ? '<li class="ok"><b>Bravo, défi réussi !</b></li>' : '');
      if (res.every((r) => r.ok) && !done.has(ch.id)) {
        done.add(ch.id);
        try {
          localStorage.setItem('blocs-defis', JSON.stringify([...done]));
        } catch {
          /* ignore */
        }
        card.classList.add('done');
        card.querySelector('.defi-title')!.textContent = '🏅 ' + ch.title;
      }
    };
    host.appendChild(card);
  }
}
renderChallenges();

/* ---------------- Width of the column on the right ---------------- */
function setDock(w?: number | null) {
  const own = curStep !== 'envoyer' ? panels.width(w) : undefined;
  const def = curStep === 'programmer' ? Math.max(innerWidth > 1000 ? 320 : 260, innerWidth * 0.27) : innerWidth > 1000 ? 304 : 264;
  const max = Math.max(260, innerWidth * 0.55);
  document.body.style.setProperty('--dock', Math.round(Math.max(248, Math.min(max, own ?? def))) + 'px');
}
let splitDrag = false;
$('#splitter').addEventListener('pointerdown', (e) => {
  splitDrag = true;
  $('#splitter').setPointerCapture(e.pointerId);
});
$('#splitter').addEventListener('pointermove', (e) => {
  if (splitDrag) setDock(innerWidth - e.clientX - (panels.icons() ? 44 : 0)), Blockly.svgResize(ws);
});
$('#splitter').addEventListener('pointerup', () => {
  splitDrag = false;
  ed.fit();
});
$('#splitter').addEventListener('dblclick', () => (setDock(null), Blockly.svgResize(ws)));
$('#widen').onclick = () => goStep('monter');

/* ---------------- Gallery of projects ---------------- */
function currentProject(): Project {
  return { version: 1, ...(handProgram() !== null ? { hand: true as const } : {}), workspace: Blockly.serialization.workspaces.save(ws), circuit: ed.circuit, drawings: state.drawings, lcdAnims: state.lcdAnims, photos: state.photos.length ? state.photos : undefined, web: state.web ?? undefined, lcdGlyphs: state.lcdGlyphs, menus: state.menus, pages: state.pages, sprites: state.sprites, fonts: state.fonts, machine, dashboard, wiredRef, ...(state.light ? { light: true } : {}), ...(libPicks().length ? { libs: libPicks() } : {}), ...(scenarios.length ? { scenarios } : {}), ...(screenTests.length ? { screenTests } : {}), ...(breakpoints.size ? { breakpoints: [...breakpoints] } : {}), ...(state.swatches.length ? { swatches: state.swatches } : {}), ...(Object.keys(state.layers).length ? { layers: state.layers } : {}), ...(tuned.size ? { tuned: [...tuned] } : {}) };
}
async function thumbnail(): Promise<string> {
  try {
    const big = new Image();
    big.src = await circuitPng($('#stage'), ed.circuit.notes);
    await big.decode();
    const c = document.createElement('canvas');
    const k = Math.min(240 / big.width, 180 / big.height); // the whole circuit fits in 240 × 180
    c.width = 240;
    c.height = 180;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(big, (240 - big.width * k) / 2, (180 - big.height * k) / 2, big.width * k, big.height * k);
    return c.toDataURL('image/jpeg', 0.7);
  } catch {
    return '';
  }
}
function showGallery(items: any[]) {
  let box = document.getElementById('gallery');
  if (!box) {
    box = document.createElement('div');
    box.id = 'gallery';
    document.body.appendChild(box);
  }
  box.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>Mes projets</b><button id="g-close">Fermer</button></div>
    <div class="insp-row"><input id="g-name" placeholder="Nom du projet" maxlength="60"><button id="g-save" class="primary">Enregistrer le projet actuel</button></div>
    <div class="g-grid">${items.length ? '' : '<p class="hint">Aucun projet enregistré pour l’instant.</p>'}${items
      .map((it) => `<div class="g-card" data-id="${esc(it.id)}">${it.thumb ? `<img src="${it.thumb}" alt="">` : '<div class="g-noimg"></div>'}
        <div class="g-title">${esc(it.name)}</div><div class="g-date">${new Date(it.date).toLocaleString('fr-FR')}</div>
        <div class="g-actions"><button data-op="open" class="primary">Ouvrir</button><button data-op="duplicate">Dupliquer</button><button data-op="rename">Renommer</button><button data-op="delete" class="danger">Supprimer</button></div></div>`)
      .join('')}</div></div>`;
  box.querySelector<HTMLButtonElement>('#g-close')!.onclick = () => box!.remove();
  box.querySelector<HTMLButtonElement>('#g-save')!.onclick = async () => {
    const name = (box!.querySelector('#g-name') as HTMLInputElement).value.trim() || 'Projet du ' + new Date().toLocaleDateString('fr-FR');
    $('#tabs button[data-tab=sim]').click();
    vscode.postMessage({ type: 'gallery', op: 'save', name, project: currentProject(), thumb: await thumbnail() });
  };
  box.querySelectorAll<HTMLElement>('.g-card').forEach((card) => {
    card.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.onclick = () => {
        const id = card.dataset.id;
        const op = b.dataset.op!;
        if (op === 'delete' && b.textContent !== 'Confirmer ?') {
          b.textContent = 'Confirmer ?';
          return;
        }
        if (op === 'rename') {
          const title = card.querySelector('.g-title') as HTMLElement;
          title.innerHTML = `<input value="${esc(title.textContent ?? '')}" maxlength="60">`;
          const input = title.querySelector('input')!;
          input.focus();
          input.onkeydown = (e) => e.key === 'Enter' && vscode.postMessage({ type: 'gallery', op: 'rename', id, name: input.value.trim() || 'Projet' });
          b.textContent = 'OK';
          b.onclick = () => vscode.postMessage({ type: 'gallery', op: 'rename', id, name: input.value.trim() || 'Projet' });
          return;
        }
        vscode.postMessage({ type: 'gallery', op, id });
        if (op === 'open') box!.remove();
      };
    });
  });
}
$('#gallery-open').onclick = () => vscode.postMessage({ type: 'gallery', op: 'list' });
$('#home-open').onclick = () => showHome();

/* ---------------- Messages from the extension ---------------- */
window.addEventListener('message', (event) => {
  const msg = event.data;
  switch (msg?.type) {
    case 'startFailed':
      homeFailed();
      break;
    case 'openTool': {
      if (msg.tool === 'home') {
        showHome();
        break;
      }
      // asked from the start window: the same as clicking the button
      const id = ({ libs: '#libs-open', board: '#board-check', update: '#update-check', prefs: '#prefs' } as Record<string, string>)[msg.tool];
      if (id) $(id).click();
      break;
    }
    case 'boards':
      showBoards(msg);
      break;
    case 'load':
      choiceComing = !!(msg.choice || msg.start);
      if (msg.sketch && !msg.from) (docs[0].name = msg.sketch), (sketchName = msg.sketch);
      if (msg.docs) for (const d of msg.docs) if (d?.id && d.project && !docs.some((x) => x.id === d.id)) docs.push({ id: String(d.id), name: String(d.name ?? ''), gallery: d.gallery, project: d.project, dirty: !!d.dirty, saved: d.dirty ? '-' : '', sketch: false });
      if (msg.from && !msg.version) openDoc(msg.project, String(msg.from).replace(/\.json$|\.blocs/g, ''), msg.gallery);
      else {
        if (!msg.from) handSource = typeof msg.code === 'string' ? msg.code : null, made = null, untouched = false;
        loadProject(msg.project);
        // a project of the Arduino IDE opened for the first time: nothing is saved until something is changed
        if (handSource !== null && !msg.project && !msg.from) assembleFromCode(handSource, msg.fqbn), (untouched = true), resetHistory();
        else if (!msg.from) readBus(handSource === null ? undefined : readParts(handSource).bus), runChecks();
        if (!msg.from) markSaved();
      }
      if (msg.choice || msg.start) setTimeout(() => {
        choiceComing = false;
        if (msg.choice) startChoice(msg.choice.kind, msg.choice.arg);
        else showHome('home', msg.start.fresh ? { resume: (msg.start.resume && sketchName) || undefined } : undefined);
      }, 0);
      if (msg.version) scheduleSave(); // an older version of this project
      if (msg.sketch) sketchName = msg.sketch;
      tellBoard(false);
      tellPins();
      setStatus(msg.from ? `Projet ouvert : ${msg.from}` : msg.sketch ? made?.text ?? `Sketch : ${msg.sketch}` : '');
      break;
    case 'askBoard':
      void boardPicture().then((pic) => tellApp({ shell: 'boardPic', of: board.id, pic }));
      break;
    case 'askCircuit':
      tellApp({ shell: 'circuit', circuit: ed.circuit });
      break;
    case 'takeCircuit': // the screen drawn for a program written by hand: here only if there are no blocks
      if (doc.sketch && msg.circuit && ws.getAllBlocks(false).every((b) => b.type === 'arduino_programme')) ed.load(migrateCircuit(msg.circuit, ed)), resetHistory(), (boardSel.value = board.id), (state.circuit = ed.circuit), ed.onChange(), refreshCode(), scheduleSave();
      break;
    case 'drawStart':
      document.getElementById('home')?.remove();
      for (const v of msg.vars ?? []) if (/^[A-Za-z_]\w*$/.test(v.name) && !ws.getAllVariables().some((x) => x.name === v.name)) ws.createVariable(v.name, v.text ? TEXT_TYPE : '');
      goStep(DRAW ? 'monter' : 'programmer');
      openStudio();
      break;
    case 'drawPage':
      if (msg.page === 'draw') openStudio();
      else closeStudio(), goStep('monter');
      break;
    case 'drawAsk': {
      const code = generateBlocks(), names = Object.fromEntries(arduino.stepVars.filter((v) => v.label).map((v) => [v.name, v.label]));
      const list = ed.circuit.parts.filter((p) => screenKind(p) || isSeg(p));
      tellApp({ shell: 'drawn', code, names, project: currentProject(), screens: list.length, pins: list.map((p) => `${partLabel(ed.circuit, p)} : ${partPins(p).flatMap((x) => { const n = netSignals(ed.circuit, `${p.id}:${x}`).sigs.find((k) => typeof k === 'number'); return n === undefined ? [] : [`${x} → ${pinName(n as number)}`]; }).join(', ')}`).join(' ; ') });
      break;
    }
    case 'askPins':
      tellPins(true);
      break;
    case 'askCode': // the app shows the C++: the sketch gets the program of the blocks, if nothing written by hand is there
      if (doc.sketch && ws.getAllBlocks(false).length) vscode.postMessage({ type: 'writeSketch', code: generate(), quiet: true });
      break;
    case 'written': // the sketch has the program of the blocks
      if (doc.sketch) markSaved();
      if (debugWaits) (debugWaits = false), startBlockDebug();
      break;
    case 'shellBoard':
      boardFromApp(msg);
      break;
    case 'simText':
      playText(msg);
      break;
    case 'debugState':
      heardDebug(msg.d);
      break;
    case 'handCode':
      if (typeof msg.code !== 'string') { setStatus(t('Ce projet n’a pas encore de programme .ino.'), 'err'); break; }
      if (msg.then === 'play') (handSource = foreign = msg.code), playForeign();
      else handSource !== null && (handSource = msg.code), assembleFromCode(msg.code, msg.fqbn);
      break;
    case 'importCode': // the app: the program of the page « Code » becomes blocks
      document.getElementById('home')?.remove();
      goStep('programmer');
      takeCodeIntoBlocks(String(msg.code));
      break;
    case 'gallery':
      // the home page asked for the recent projects: they go there, not in the projects window
      if (homeRecent && document.getElementById('home')) {
        homeRecent(msg.items ?? []);
        homeRecent = null;
      } else showGallery(msg.items);
      break;
    case 'history':
      historyItems = msg.items ?? [];
      renderHistory();
      historyDrawn?.();
      break;
    case 'compiled':
      if (msg.who === 'mate') { (simOut ?? mate)?.heard(msg.hex); break; }
      $<HTMLButtonElement>('#run').disabled = false;
      flashUse(msg.hex, msg.sizes);
      lastCompileError = '';
      if (foreign !== null && (document.body.classList.contains('beside') || foreign === handProgram())) {
        codeOverride = foreign;
        try { startSim(msg.hex); } finally { codeOverride = null; }
        tellSim({ state: 'on' });
      } else startSim(msg.hex);
      break;
    case 'historyItem':
      if (baWant?.id === msg.id) {
        const w = baWant!;
        baWant = null;
        w.got(msg.project);
        break;
      }
      showChanges(msg.id, msg.project);
      break;
    case 'realSize':
      if (msg.error) espAsk = { code: '', error: msg.error };
      else (espAsk = null), (espReal = { code: msg.code, flash: msg.sizes.flash[0], ram: msg.sizes.ram?.[0] ?? 0 });
      if (document.getElementById('mem-dlg')) espMemoryDialog();
      else if (!msg.error) setStatus(`${t('Taille mesurée')} : ${espMemory().pc} % ${t('de la mémoire de l’ESP32')}`, 'ok');
      break;
    case 'quick':
      if ((msg.state === 'ready' || msg.state === 'notready') && (msg.id !== quickId || quickState.state !== 'preparing')) break; // an older program
      if (msg.state === 'nocli' && quickState.state === 'build') ideUpload(); // asked for: by the other way
      quickState = msg;
      if (!['build', 'send'].includes(msg.state)) quickProg = null;
      if (msg.state === 'done') setStatus(t('Programme envoyé'), 'ok');
      if (msg.state === 'stopped') setStatus(t('Envoi arrêté'), 'ok');
      if (msg.state === 'failed') setStatus(t('L’envoi a échoué.'), 'err');
      drawQuick();
      break;
    case 'quickCheck':
      quickCheck = msg;
      if (msg.verdict !== 'wait') setStatus(t(VERDICTS[msg.verdict as Verdict].title), VERDICTS[msg.verdict as Verdict].ok ? 'ok' : 'err');
      drawQuick();
      break;
    case 'plugged':
      showPlugged(msg.ports, msg.added);
      break;
    case 'quickProgress':
      quickProg = msg;
      drawQuick();
      if (curStep !== 'envoyer' && ['build', 'send'].includes(quickState.state)) setStatus(`${t(msg.step === 'build' ? 'Compilation' : 'Envoi sur la carte')}${msg.percent === null ? '…' : ` : ${msg.percent} % · ${leftText(msg.left, t)}`}`, 'busy');
      break;
    case 'wifiProgress': {
      const box = document.querySelector<HTMLElement>('#wup-dlg .wup-say');
      if (box && wifiUp?.state === 'busy') wifiProg = msg, inside(box, wifiSending), wifiSending.show(msg);
      break;
    }
    case 'wifiUpload':
      wifiUp = msg;
      wifiUpDraw?.();
      wifiSaid();
      break;
    case 'probe':
      probeMsg?.(msg);
      break;
    case 'compileError':
      if (msg.who === 'mate') { if (simOut) (serialEl.textContent = msg.message), showCompileError(msg.message); (simOut ?? mate)?.heard(null, msg.message); break; }
      ba = null;
      $<HTMLButtonElement>('#run').disabled = false;
      lastCompileError = msg.message;
      scNext = null;
      testStop();
      setStatus('Erreur de compilation (voir le moniteur)', 'err');
      // the marks did not fit in this program: played without them
      if (document.body.classList.contains('beside') && heardLive.plain) { foreign = heardLive.plain, heardLive.plain = '', tellSim({ state: 'plain' }), playForeign(); break; }
      if (document.body.classList.contains('beside')) { tellSim({ state: 'error', text: msg.message }); serialEl.textContent = msg.message; break; }
      serialEl.textContent = msg.message;
      showCompileError(msg.message);
      if (/too big|text section exceeds|overflowed by|not within region|data section exceeds/i.test(msg.message)) memoryDialog(true);
      break;
  }
});

/* ---------------- Two boards simulated together (twoboards.ts) ---------------- */
let mate: Mate | null = null;
const mateHost = (): Host | undefined => (IS_MATE ? (window.parent === window ? window.opener : (window.parent as any))?.__mateHost : undefined);
/** The simulation taken out in its own window. */
let simOut: Mate | null = null;
function takeSimOut() {
  if (simOut) return simOut.front();
  mate?.close();
  if (runner) stopSim();
  simOut = new Mate({ t, post: (m) => vscode.postMessage(m), side: { hear() {}, serial() {}, web: () => undefined }, speed: () => simSpeed, closed: () => { simOut = null; setStatus(t('La simulation revient dans cette fenêtre'), 'ok'); },
    alone: { said: (s) => { serialEl.textContent = (serialEl.textContent + s).slice(-20000); serialEl.scrollTop = serialEl.scrollHeight; }, run: () => $('#run').click() } }, document.body);
  if (!simOut.opened_) return void ((simOut = null), setStatus(t('La fenêtre n’a pas pu s’ouvrir.'), 'err'));
  if (curStep === 'simuler') goStep('programmer');
  $('#run').click();
}
function runOut() {
  const o = simOut!;
  serialEl.textContent = '';
  o.show(doc.id, docName(doc), currentProject());
  setStatus('Compilation…', 'busy');
  void o.build().then((ok) => { if (simOut !== o) return; if (ok) o.play(), o.front(), setStatus(t('Simulation dans sa fenêtre'), 'ok'); else setStatus('Erreur de compilation (voir le moniteur)', 'err'); });
}
/** The other board, seen from this page. */
function otherSide(): Side | undefined { return IS_MATE ? mateHost()?.side : mate?.side; }
const mySide: Side = {
  hear: (n, v) => phone?.hear(n, v),
  serial: (b) => { if (runner) rxQueue.push(...b), pumpSerial(); },
  web: (n) => phone?.web(n),
};
let wireBytes: number[] = [], wireWait = 0, mateText = '';
function sendWire(b: number) {
  wireBytes.push(b);
  if (!wireWait) wireWait = window.setTimeout(() => { otherSide()?.serial(wireBytes); wireBytes = []; wireWait = 0; }, 8);
}
function sayMate(ch: string) {
  if (!mateText) setTimeout(() => { mateHost()?.said(mateText); mateText = ''; }, 60);
  mateText += ch;
}
/** The project of the other tab, as it is now. */
function refreshMate() {
  const d = docs.find((x) => x.id === mate?.id);
  if (d?.project) mate!.show(d.id, docName(d), d.project);
}
async function twoBoards() {
  if (mate) return mate.close();
  simOut?.close();
  keepNow();
  const others = docs.filter((d) => d !== doc && d.project), names = nowNames(ws), sent = [...new Set(ws.getBlocksByType('now_send', false).filter((b) => b.isEnabled()).map((b) => String(b.getFieldValue('NAME')).trim()))];
  const box = document.createElement('div');
  box.id = 'mate-dlg';
  box.className = 'modal-dlg';
  const row = (k: string, title: string, sub: string) => `<button class="mate-pick" data-k="${esc(k)}"><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>${esc(t('Simuler avec une deuxième carte'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <p class="hint">${esc(t('Les deux montages tournent ensemble et se parlent : blocs « autres cartes » (ESP-NOW), fils série, page web de l’autre carte.'))}</p>
    ${others.map((d) => row(d.id, docName(d), t('Onglet ouvert'))).join('')}
    ${onEsp() && sent.length ? row('+listen', t('Une carte qui montre ce qu’elle reçoit'), `${t('Nouvel onglet, prêt à compléter')} : ${sent.join(', ')}`) : ''}
    ${row('+copy', t('Une copie de ce projet'), t('Nouvel onglet : change ensuite ce que fait la deuxième carte'))}
    ${onEsp() ? `<p class="hint">${esc(t('Pour lire une valeur de la page web de l’autre carte : bloc « lire », adresse http://192.168.1.42/v, donnée 0 pour la première, 1 pour la suivante…'))}</p>` : ''}
    <p class="hint">${esc(t('Un autre projet ? Ouvre-le d’abord dans un onglet, avec « + » ou « Mes projets ».'))}</p></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button'), k = el?.dataset.k;
    if (e.target === box || el?.dataset.a === 'close') return box.remove();
    if (!k) return;
    box.remove();
    let d = docs.find((x) => x.id === k);
    if (!d) {
      const start = ws.getBlocksByType('now_start', false)[0];
      const project = k === '+listen' ? listener(String(start?.getFieldValue('GROUP') ?? 'maison'), sent, board.id) : (JSON.parse(JSON.stringify(currentProject())) as Project);
      d = { id: 'd' + Date.now().toString(36), name: k === '+listen' ? t('Carte qui reçoit') : `${docName(doc)} 2`, sketch: false, project, saved: '-', dirty: true };
      docs.push(d);
      keepDocs();
      drawDocs();
    }
    openMate(d);
  };
}
function openMate(d: Doc) {
  if (runner) stopSim();
  mate = new Mate({ t, post: (m) => vscode.postMessage(m), side: mySide, speed: () => simSpeed, closed: () => { mate = null; mateButton(); $('#stage-wrap').classList.remove('two'); ed.fit(); } }, $('#stage-wrap').parentElement!);
  $('#stage-wrap').after(mate.el);
  mate.show(d.id, docName(d), d.project!);
  mateButton();
  if (curStep !== 'simuler') goStep('simuler');
  setTimeout(() => (ed.fit(), mate?.fit()), 300);
  setStatus(t('Deux cartes : lance la simulation, elles se parleront'), 'ok');
}
function mateButton() {
  const b = document.getElementById('two-boards');
  if (b) b.classList.toggle('on', !!mate), (b.title = t(mate ? 'Enlever la deuxième carte' : 'Simuler deux montages ensemble : ESP-NOW, fils série, Wi-Fi'));
}
if (IS_MATE) {
  document.body.classList.add('beside');
  const page: MatePage = {
    ...mySide,
    load: (p) => { stopSim(); loadProject(p); goStep('simuler'); for (const ms of [50, 500]) setTimeout(() => ed.fit(), ms); },
    build: () => { $<HTMLButtonElement>('#run').disabled = false; lastPlay = false; $('#run').click(); return lastPlay ? null : $('#status').textContent || 'Erreur'; },
    run: (hex) => { $<HTMLButtonElement>('#run').disabled = false; startSim(hex); },
    stop: () => { if (runner) stopSim(); },
    speed: (v) => { simSpeed = v; if (runner) runner.speed = v; },
    fit: () => ed.fit(),
  };
  setTimeout(() => mateHost()?.loaded(page), 0);
  if (window.parent === window) {
    const bar = document.createElement('div');
    bar.id = 'out-bar';
    bar.innerHTML = `<button data-o="run" class="primary">${icon('play', 15)} ${esc(t('Relancer'))}</button><button data-o="stop">${icon('stop', 15)} ${esc(t('Arrêter'))}</button>`;
    bar.onclick = (e) => { const o = (e.target as HTMLElement).closest<HTMLElement>('[data-o]')?.dataset.o; if (o) mateHost()?.press(o as 'run' | 'stop'); };
    document.body.append(bar);
  }
  new ResizeObserver(() => ed.fit()).observe($('#stage-wrap')); // its height changes with the text below
}
new ResizeObserver(() => Blockly.svgResize(ws)).observe($('#blockly'));
vscode.postMessage({ type: 'ready' });

/* ---------------- Command palette (Ctrl+K): every menu command, by typing ---------------- */
let allMenus: [string, any[]][] = [];
/** A menu at a point of the window. */
let spaceItems: () => any[] = () => [], spaceName: () => void = () => {};
let popMenu: (items: any[], x: number, y: number) => void = () => {};
/** Draws the options bar again (what is selected has changed). */
let drawOptions: () => void = () => {};
/** The path at the bottom left: where we are, and one click to go up. */
let liveWhere: { label: string; run: () => void }[] = [], crumbs: { label: string; run?: () => void }[] = [];
function drawCrumbs() {
  const nav = document.getElementById('crumbs');
  if (!nav) return;
  const step = STEPS.find(([v]) => v === curStep), st = studioWhere(), sel = ed.selection;
  const free = () => (closeStudio(), ed.select(null), Blockly.getSelected()?.unselect?.(), (shownBlock = null), drawOptions());
  const l: typeof crumbs = [{ label: docName(doc), run: free }];
  if (st) {
    l.push({ label: st.screen || t('Écran'), run: () => (closeStudio(), goStep('monter'), st.id && ed.select({ part: st.id })) });
    if (st.live) l.push(...liveWhere);
    else l.push({ label: st.tab });
  } else {
    l.push({ label: t(step?.[2].trim() ?? ''), run: free });
    const b = curStep === 'programmer' || (curStep === 'simuler' && simBlocks) ? shownBlock && ws.getBlockById(shownBlock) : null;
    if (b) {
      const up: Blockly.Block[] = [];
      for (let x: Blockly.Block | null = b; x; x = x.getSurroundParent()) up.unshift(x);
      for (const x of up) {
        if (x.type === 'arduino_programme') {
          const inside = up[1], loop = inside && x.getInputTargetBlock('LOOP'), at = (q: Blockly.Block | null): boolean => !!q && (q === inside || at(q.getNextBlock()));
          l.push({ label: inside ? t(at(loop ?? null) ? 'En boucle' : 'Au démarrage') : t('Au démarrage et en boucle'), run: () => (x as Blockly.BlockSvg).select() });
        } else l.push({ label: blockName(x, 26), run: () => (ws.centerOnBlock(x.id), (x as Blockly.BlockSvg).select()) });
      }
    } else if (sel?.part && curStep !== 'envoyer') {
      const p = ed.circuit.parts.find((x) => x.id === sel.part);
      if (p) l.push({ label: partLabel(ed.circuit, p) });
    } else if (sel?.wire && curStep !== 'envoyer') l.push({ label: t('Fil') });
  }
  crumbs = l;
  const html = l.map((c, k) => (k ? '<i>›</i>' : '') + (k < l.length - 1 ? `<button data-c="${k}" title="${esc(c.label)}">${esc(c.label)}</button>` : `<b aria-current="true" title="${esc(c.label)}">${esc(c.label)}</b>`)).join('');
  if (nav.innerHTML !== html) nav.innerHTML = html;
}
document.addEventListener('click', (e) => {
  const c = (e.target as HTMLElement).closest?.<HTMLElement>('#crumbs [data-c]');
  if (c) crumbs[Number(c.dataset.c)]?.run?.();
});
/* « Recherche universelle » (Ctrl+K) : one bar for the blocks, the components, the settings, the examples, the help and what is in the project. */
type FindKind = 'projet' | 'bloc' | 'composant' | 'commande' | 'reglage' | 'exemple' | 'aide';
interface Found { kind: FindKind; label: string; path: string; key?: string; text: string; words: string[]; mine: boolean; run: () => void; more?: string }
const FIND_KINDS: Record<FindKind, [string, string]> = { projet: ['Mon projet', 'layers'], bloc: ['Blocs', 'blocks'], composant: ['Composants', 'chip'], commande: ['Commandes', 'menu'], reglage: ['Réglages', 'gear'], exemple: ['Exemples', 'folder'], aide: ['Aide', 'help'] };
let findKind: FindKind | '' = '';
/** Everything that can be found, with its action. */
function findables(): Found[] {
  const out: Found[] = [];
  const add = (kind: FindKind, label: string, path: string, run: () => void, o: { key?: string; also?: string; mine?: boolean; more?: string } = {}) => {
    const text = ' ' + fold(`${label} ${path} ${o.also ?? ''}`).replace(/[^a-z0-9]+/g, ' ');
    out.push({ kind, label, path, key: o.key, text, words: [...new Set(text.split(' ').filter((w) => w.length >= 3))], mine: !!o.mine, run, more: o.more });
  };
  const known = new Set([...Array.from(boardSel.options), ...Array.from(examples.options)].map((o) => o.text)); // listed by themselves
  const menu = (items: any[], path: string) => {
    for (const it of items) {
      if (it === '-') continue;
      if (it.sub) menu(it.sub(), path + ' › ' + t(it.label));
      else if (it.run && !it.off?.() && !known.has(t(it.label))) add('commande', t(it.label).replace(/…$/, ''), path, it.run, { key: it.key });
    }
  };
  // what is already in the project comes first
  for (const p of ed.circuit.parts) if (p.type !== 'resistor') add('projet', partLabel(ed.circuit, p), t('Montage'), () => (goStep('monter'), setTimeout(() => ed.select({ part: p.id }), 60)), { mine: true, also: label0(p.type) });
  const prog = ws.getAllBlocks(false).filter((b) => !b.isShadow() && !b.outputConnection && b.type !== 'arduino_programme').slice(0, 200);
  for (const b of prog) add('projet', b.toString(70), t('Programme'), () => (goStep('programmer'), setTimeout(() => (ws.centerOnBlock(b.id), Blockly.common.setSelected(b as Blockly.BlockSvg)), 80)));
  document.querySelectorAll<HTMLElement>('.palette [data-pal]').forEach((b) => {
    const fiche = FICHES[b.dataset.pal as keyof typeof FICHES];
    add('composant', (b.lastElementChild?.textContent || b.textContent)!.trim(), t('Ajouter au montage'), () => (goStep('monter'), setTimeout(() => b.click(), 60)), { also: `${b.title} ${fiche?.nom ?? ''} ${fiche?.role ?? ''}` });
  });
  blockIndex ??= buildBlockIndex();
  for (const x of blockIndex) {
    out.push({ kind: 'bloc', label: x.label, path: x.cat, text: x.text, words: x.words, mine: x.mine, run: () => addFoundBlock(x.item) });
  }
  for (const [name, items] of allMenus) menu(items, t(name));
  for (const [label, also] of [['Taille du texte', 'police zoom grand'], ['Contraste élevé', 'couleurs lisible'], ['Effet verre', 'liquid glass transparent flou design apparence'], ['Interface simple ou complète', 'adobe avancee'], ['Bulles d’aide', 'astuces conseils'], ['Contrôle après l’envoi', 'televersement verifier'], ['Schéma des broches au survol', 'pinout brochage']] as const)
    add('reglage', t(label), t('Préférences'), prefsDialog, { also });
  for (const o of Array.from(boardSel.options)) add('reglage', `${t('Carte')} : ${o.text}`, t('Changer de carte'), () => ((boardSel.value = o.value), boardSel.dispatchEvent(new Event('change'))), { also: 'arduino board' });
  for (const [k, ex] of Object.entries(EXAMPLES)) if (k !== 'vide') add('exemple', t(ex.label), t('Ouvrir dans un onglet'), () => startChoice('example', k), { also: 'modele projet idee' });
  TUTORIALS.forEach((x, i) => add('aide', t(x.title), t('Leçon'), () => startChoice('lesson', String(i)), { also: 'tutoriel apprendre comment' }));
  GLOSSARY.forEach(([w, def]) => add('aide', w, t('Définition'), () => openHelp('aide'), { also: def, more: t(def) }));
  for (const p of FICHES ? Object.entries(FICHES) : []) add('aide', p[1]!.nom, t('Fiche du composant'), () => openHelp('aide'), { also: p[1]!.role, more: `${p[1]!.role} ${t('Tension')} : ${p[1]!.tension}. ${t('Courant')} : ${p[1]!.courant}.` });
  return out;
}
/** Puts a block in the middle of the program, picked, ready to be moved. */
function addFoundBlock(item: any) {
  goStep('programmer');
  setTimeout(() => {
    Blockly.Events.setGroup(true);
    try {
      const b = Blockly.serialization.blocks.append({ ...item, kind: undefined }, ws, { recordUndo: true }) as Blockly.BlockSvg, m = ws.getMetricsManager().getViewMetrics(true), at = b.getRelativeToSurfaceXY();
      b.moveBy(m.left + m.width * 0.4 - at.x, m.top + m.height * 0.35 - at.y);
      b.bumpNeighbours();
      Blockly.common.setSelected(b);
      setStatus(t('Bloc posé : accroche-le où tu veux'), 'ok');
    } finally {
      Blockly.Events.setGroup(false);
    }
  }, 80);
}
function commandPalette() {
  document.getElementById('cmd-pal')?.remove();
  const all = findables();
  const box = document.createElement('div');
  box.id = 'cmd-pal';
  findKind = '';
  box.innerHTML = `<div class="cp-panel" role="dialog" aria-label="${esc(t('Rechercher'))}"><input placeholder="${esc(t('Rechercher un bloc, un composant, un réglage, un exemple…'))}" role="combobox" aria-expanded="true" aria-controls="cp-list"><div class="cp-kinds"></div><div class="cp-list" id="cp-list" role="listbox"></div></div>`;
  document.body.appendChild(box);
  const input = box.querySelector('input')!, list = box.querySelector<HTMLElement>('.cp-list')!, kinds = box.querySelector<HTMLElement>('.cp-kinds')!;
  let shown: Found[] = [], sel = 0;
  const CP_ORDER = Object.keys(FIND_KINDS) as FindKind[];
  const render = () => {
    const words = fold(input.value).split(/[^a-z0-9]+/).filter((w, _, a) => w && (a.length === 1 || !/^(un|une|le|la|les|l|d|de|du|des|en|a|au|sur|je|veux|faire|comment|pour|avec|mon|ma|mes|the|an|to|of|how|my|with|for)$/.test(w)));
    searchFix = '';
    // the words of the label count more than those of the description; what is in the project, a little more
    const score = (c: Found) => {
      let s = scoreBlock(c, words);
      // one word too many is forgiven, after everything that has them all
      if (!s && words.length > 1) s = Math.max(...words.map((_, i) => scoreBlock(c, words.filter((__, k) => k !== i)))) / 4 - 6;
      if (words.length && (!s || s < -5.4)) return 0;
      const head = fold(c.label).split(/[^a-z0-9]+/);
      let k = s;
      for (const w of words) k += head.includes(w) ? 8 : head.some((x) => x.startsWith(w)) ? 5 : 0;
      if (words.length && head.join(' ').startsWith(words.join(' '))) k += 4;
      return k - (c.kind === 'aide' ? 1 : 0) - Math.min(3, head.length / 8);
    };
    const hits = all.map((c, i) => ({ c, i, k: words.length ? score(c) : 0 })).filter((x) => !words.length || x.k !== 0).sort((x, y) => y.k - x.k || x.i - y.i);
    const count = new Map<FindKind, number>();
    for (const h of hits) count.set(h.c.kind, (count.get(h.c.kind) ?? 0) + 1);
    if (findKind && !count.has(findKind)) findKind = '';
    kinds.innerHTML = `<button data-kind=""${findKind ? '' : ' class="on"'}>${esc(t('Tout'))}</button>` + CP_ORDER.filter((k) => count.has(k)).map((k) => `<button data-kind="${k}"${findKind === k ? ' class="on"' : ''}>${esc(t(FIND_KINDS[k][0]))} <small>${count.get(k)}</small></button>`).join('');
    if (findKind) shown = hits.filter((h) => h.c.kind === findKind).slice(0, 60).map((h) => h.c);
    else {
      // a few of each kind, the kind with the best answer first
      const best = new Map<FindKind, number>();
      for (const h of hits) if (!best.has(h.c.kind)) best.set(h.c.kind, h.k);
      const order = CP_ORDER.filter((k) => best.has(k)).sort((x, y) => (words.length ? best.get(y)! - best.get(x)! : 0) || CP_ORDER.indexOf(x) - CP_ORDER.indexOf(y));
      shown = order.flatMap((k, i) => hits.filter((h) => h.c.kind === k).slice(0, words.length ? (i ? 3 : 5) : 2).map((h) => h.c));
    }
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    let last = '';
    list.innerHTML = (searchFix && shown.length && !all.some((x) => words.every((w) => x.text.includes(' ' + w))) ? `<div class="cp-none">${esc(t('Tu voulais dire'))} « ${esc(searchFix)} » ?</div>` : '') + shown.map((c, i) => {
      const head = !findKind && c.kind !== last ? `<div class="cp-head">${esc(t(FIND_KINDS[c.kind][0]))}</div>` : '';
      last = c.kind;
      return `${head}<div class="cp-it${i === sel ? ' on' : ''}" data-i="${i}" role="option" aria-selected="${i === sel}">${icon(FIND_KINDS[c.kind][1], 15)}<span>${esc(c.label)}${c.more && i === sel ? `<em>${esc(c.more)}</em>` : ''}</span><small>${esc(c.path)}</small>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ''}</div>`;
    }).join('') || `<div class="cp-none">${esc(t('Aucun résultat'))}</div>`;
    list.querySelector('.cp-it.on')?.scrollIntoView({ block: 'nearest' });
  };
  const go = (i: number) => {
    const c = shown[i];
    box.remove();
    if (c) setTimeout(c.run, 0);
  };
  input.addEventListener('input', () => ((sel = 0), render()));
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') box.remove();
    else if (e.key === 'ArrowDown') (sel = Math.min(shown.length - 1, sel + 1)), render(), e.preventDefault();
    else if (e.key === 'ArrowUp') (sel = Math.max(0, sel - 1)), render(), e.preventDefault();
    else if (e.key === 'Tab') {
      const has = ['', ...Array.from(kinds.querySelectorAll<HTMLElement>('[data-kind]')).map((x) => x.dataset.kind!).filter(Boolean)] as (FindKind | '')[];
      findKind = has[(has.indexOf(findKind) + (e.shiftKey ? has.length - 1 : 1)) % has.length];
      (sel = 0), render(), e.preventDefault();
    } else if (e.key === 'Enter') go(sel);
  });
  kinds.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-kind]')?.dataset.kind;
    if (k !== undefined) (findKind = k as FindKind), (sel = 0), render(), input.focus();
  });
  list.addEventListener('click', (e) => {
    const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
    if (i !== undefined) go(Number(i));
  });
  box.addEventListener('mousedown', (e) => e.target === box && box.remove());
  render();
  input.focus();
}
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    e.stopPropagation();
    commandPalette();
  }
}, true);

/* ---------------- Layout: everything in tidy groups and menus ----------------
 * The buttons keep their ids and their actions: they are only moved into menus. */
{
  const byId = (id: string) => document.getElementById(id);
  const menus: HTMLElement[] = [];
  /** A button that opens a list of the given elements (moved there). */
  const makeMenu = (host: HTMLElement, label: string, title: string, items: (string | HTMLElement)[], cls = '') => {
    const wrap = document.createElement('div');
    wrap.className = 'tb-menu-wrap ' + cls;
    wrap.innerHTML = `<button class="tb-menu-btn" title="${esc(t(title))}">${label} <span class="caret">▾</span></button><div class="tb-menu" hidden></div>`;
    const menu = wrap.querySelector<HTMLElement>('.tb-menu')!;
    for (const it of items) {
      const el = typeof it === 'string' ? byId(it) : it;
      if (el) menu.appendChild(el);
    }
    wrap.querySelector<HTMLElement>('.tb-menu-btn')!.onclick = (e) => {
      e.stopPropagation();
      const open = menu.hidden;
      for (const m of menus) m.hidden = true;
      menu.hidden = !open;
    };
    menu.addEventListener('click', (e) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag !== 'SELECT' && tag !== 'INPUT' && tag !== 'LABEL' && tag !== 'OPTION') menu.hidden = true;
    });
    menu.addEventListener('change', (e) => {
      if ((e.target as HTMLElement).tagName === 'SELECT') menu.hidden = true;
    });
    menus.push(menu);
    host.appendChild(wrap);
    return wrap;
  };
  const head = (text: string) => Object.assign(document.createElement('div'), { className: 'tb-menu-head', textContent: t(text) });
  document.addEventListener('click', (e) => {
    for (const m of menus) if (!m.parentElement!.contains(e.target as Node)) m.hidden = true;
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && menus.forEach((m) => (m.hidden = true)));
  // clearer names inside the menus
  const relabel: Record<string, string> = { 'kbd-help': '⌨ Raccourcis clavier', prefs: '🔠 Taille du texte, contraste…', widen: '⇔ Agrandir le montage', 'gallery-open': '📁 Mes projets…' };
  for (const [id, text] of Object.entries(relabel)) {
    const el = byId(id);
    if (el) el.textContent = t(text);
  }

  // ---- menu bar (Fichier, Édition…), like the Adobe apps; the buttons it replaces stay hidden, with their actions
  const stash = document.createElement('div');
  stash.id = 'cmd-stash';
  stash.hidden = true;
  for (const id of ['gallery-open', 'examples', 'history', 'share', 'export', 'wokwi', 'tinkercad', 'present', 'libs-open', 'board-compare', 'board-live', 'board-mirror', 'screen-speed', 'calibrate', 'screen-fix', 'part-fix', 'board-test', 'board-check', 'update-check', 'tidy-blocks', 'split-code', 'mode-code', 'new-fn', 'widen', 'kbd-help', 'theme', 'lang', 'prefs']) {
    const el = byId(id);
    if (el) stash.appendChild(el);
  }
  document.body.appendChild(stash);
  type MItem = { label: string; key?: string; run?: () => void; sub?: () => MItem[]; check?: () => boolean; off?: () => boolean } | '-';
  const click = (id: string) => () => (byId(id) as HTMLElement | null)?.click();
  const fromSelect = (id: string): (() => MItem[]) => () => {
    const sel = byId(id) as HTMLSelectElement | null;
    if (!sel) return [];
    return Array.from(sel.options).filter((o) => o.value).map((o) => ({
      label: o.textContent!.replace(/^[^\p{L}\p{N}×]+/u, '').trim(),
      check: () => sel.value === o.value && !['examples', 'export'].includes(id),
      run: () => {
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      },
    }));
  };
  const tab = (name: string) => () => document.querySelector<HTMLElement>(`#tabs [data-tab=${name}]`)?.click();
  const later = (id: string) => () => setTimeout(() => (byId(id) as HTMLElement | null)?.click(), 0);
  const soon = (f: () => void) => () => setTimeout(f, 0);
  const PANELS = { props: 'Propriétés', layers: 'Calques', parts: 'Composants', checks: 'Vérification', history: 'Historique', read: 'En phrases', vars: 'Variables', serial: 'Moniteur série', power: 'Consommation' };
  const MENUS: [string, MItem[]][] = [
    ['Fichier', [
      { label: 'Nouveau projet', run: () => newProject() },
      { label: 'Créer avec de l’aide', sub: () => [{ label: 'Assistant de projet…', run: soon(projectWizard) }, { label: 'Dis-moi ce que tu veux…', run: soon(phraseAssistant) }, { label: 'Créateur de jeux…', run: soon(gameCreator) }] },
      { label: 'Mes projets…', run: click('gallery-open') }, { label: 'Exemples', sub: fromSelect('examples') }, { label: 'Accueil', run: click('home-open') }, '-',
      { label: 'Enregistrer', key: 'Ctrl+S', run: () => void saveDoc() }, { label: 'Versions précédentes…', run: click('history') }, { label: 'Fermer l’onglet', run: () => void closeDoc(doc.id), off: () => doc.sketch }, '-',
      { label: STUDIO ? 'Fiche du projet (PDF)…' : 'Fiche du projet…', run: soon(saveSheet) }, { label: 'Partager…', run: click('share') },
      ...(STUDIO ? [{ label: 'Copies de sûreté…', run: shellTool('copies') }] : []),
      { label: 'Exporter', sub: () => [...fromSelect('export')(), '-', { label: 'Ouvrir dans Wokwi', run: click('wokwi') }, { label: 'Ouvrir dans Tinkercad', run: click('tinkercad') }, { label: 'Copier le montage pour Wokwi (diagram.json)', run: click('diagram') }] },
    ]],
    ['Édition', [
      { label: 'Annuler', key: 'Ctrl+Z', run: click('b-undo') }, { label: 'Rétablir', key: 'Ctrl+Y', run: click('b-redo') }, { label: 'Historique', run: () => panels.show('history'), off: () => curStep === 'envoyer' }, '-',
      { label: 'Ranger dans un groupe…', run: soon(() => { const b = Blockly.common.getSelected() as Blockly.BlockSvg | null; if (b && isStep(b) && b.previousConnection) groupDialog(ws, b, null, groupMade); else setStatus(t('Clique d’abord sur le premier bloc à ranger.'), 'err'); }) }, { label: 'Replier tous les groupes', run: () => foldAll(ws, true), off: () => !ws.getBlocksByType(GROUP, false).length }, { label: 'Déplier tous les groupes', run: () => foldAll(ws, false), off: () => !ws.getBlocksByType(GROUP, false).length }, '-', { label: 'Chercher dans mes blocs', key: 'Ctrl+Maj+F', run: soon(searchBlocks) }, { label: 'Chercher et remplacer…', key: 'Ctrl+H', run: soon(() => openReplace(multi.ids())) },
      { label: 'Rechercher partout…', key: 'Ctrl+K', run: soon(commandPalette) }, '-',
      { label: 'Préférences', sub: () => [
        { label: 'Interface simple', check: () => state.simple, run: () => setInterface(true) }, { label: 'Interface complète', check: () => !state.simple, run: () => setInterface(false) }, '-',
        { label: 'Thème', sub: fromSelect('theme') }, { label: 'Langue', sub: fromSelect('lang') }, '-',
        { label: 'Texte, contraste, aide au survol…', run: click('prefs') }] },
    ]],
    ['Montage', [
      { label: 'Ajouter un composant…', key: 'A', run: soon(showParts) }, { label: 'Bibliothèque de composants…', run: click('open-library') }, '-',
      { label: 'Montage d’après le code', run: () => askHand('build') }, { label: 'Ranger les composants', run: click('c-tidy') }, { label: 'Monter sur une plaque d’essai', run: click('bb-mount') }, { label: 'Vue photo du montage', run: click('photo-view'), check: () => $('#stage-wrap').classList.contains('photo') }, '-',
      { label: 'Mesurer', key: 'M', run: click('measure') },
      { label: 'Annoter', sub: () => [{ label: 'Ajouter une étiquette…', run: click('note-label') }, { label: 'Ajouter un cadre…', run: click('note-frame') }] }, '-',
      { label: 'Tout effacer…', run: click('c-clear') },
    ]],
    ['Blocs', [
      { label: 'Chercher un bloc', key: 'Ctrl+F', run: soon(focusBlockSearch) }, { label: 'Nouvelle fonction…', run: click('new-fn') }, { label: 'Blocs d’une bibliothèque…', run: soon(chooseLibrary) }, { label: 'Machine à états…', run: soon(machineEditor) }, { label: 'Éditeur de mélodie…', run: soon(() => editMelody(null)) }, '-',
      { label: 'Ranger les blocs…', run: click('tidy-blocks') }, { label: 'Alléger mes blocs…', run: soon(slim) }, { label: 'Lire mon programme', run: soon(openReader) }, '-',
      { label: 'C++ à côté des blocs', key: 'Ctrl+E', run: click('split-code'), check: () => !byId('code-pane')!.hidden }, { label: 'Écrire en C++ (mode code)', run: click('mode-code') }, { label: 'Transformer du C++ en blocs…', run: () => { tab('code')(); $('#import').hidden = false; $('#import-src').focus(); } },
    ]],
    ['Écrans', [
      { label: 'Studio d’écran', run: later('open-studio') }, { label: 'Modèles d’écran', run: later('open-models') }, { label: 'Effets tout prêts', run: () => setTimeout(() => effects()) }, { label: 'Photo vers écran…', run: soon(() => photoToScreen()) }, '-',
      { label: 'Pages et menus', sub: () => [{ label: 'Éditeur de page', run: later('open-pages') }, { label: 'Éditeur de menus', run: later('open-menus') }, { label: 'Tableau de bord (écran couleur)…', run: soon(dashboardEditor) }] },
      { label: 'Dessiner', sub: () => [['Dessins', 'open-drawings'], ['Sprites', 'open-sprites'], ['Animations LCD', 'open-lcd-anims'], ['Caractères LCD', 'open-glyphs'], ['Mes polices', 'open-fonts']].map(([l, id]) => ({ label: l, run: later(id) })) },
      { label: 'Éditeur de page web (ESP32)…', run: soon(webEditor) }, '-',
      { label: 'Écran plus fluide (images par seconde)…', run: click('screen-speed') }, { label: 'Vérifier l’écran tout seul…', run: soon(testsOpen) }, { label: 'Régler le vrai écran (couleurs, sens, décalage)…', run: soon(() => tuneScreen()), off: () => !ed.circuit.parts.some(canTune) }, { label: 'Mon écran reste vide…', run: click('screen-fix') }, { label: 'Un composant ne marche pas…', run: click('part-fix') },
    ]],
    ['Simulation', [
      { label: 'Lancer', key: 'F5', run: click('run'), off: () => (byId('run') as HTMLButtonElement).disabled },
      { label: 'Pause / reprendre', run: click('sim-pause'), off: () => (byId('sim-pause') as HTMLButtonElement).disabled },
      { label: 'Pas à pas', run: click('step') }, { label: 'Deux cartes…', run: click('two-boards') }, { label: 'Pannes à essayer…', run: click('sim-faults'), check: faultsOn }, { label: 'Arrêter', run: click('stop'), off: () => (byId('stop') as HTMLButtonElement).disabled }, { label: 'Vitesse', sub: fromSelect('sim-speed') }, '-',
      { label: 'Grand écran (double-clic sur un écran)', run: soon(() => bigScreen()), off: () => !runner },
      { label: 'Comparer et vérifier', sub: () => [
        { label: 'Avant / après (comparer deux versions)…', run: soon(versusDialog) }, { label: 'Scénarios (enregistrer, rejouer)…', run: soon(scenarios_) }, { label: 'Blocs jamais joués', run: soon(toggleRun), check: () => showRun },
        { label: 'Enlever tous les points d’arrêt', run: () => (breakpoints.clear(), paintBreakpoints(), scheduleSave()), off: () => !breakpoints.size }] },
      { label: 'Mémoire de la carte…', run: soon(memoryDialog) },
    ]],
    ['Carte', [
      { label: 'Modèle de carte', sub: fromSelect('board') }, { label: 'Carte branchée ?', run: click('board-check') }, { label: 'Que faire avec cette carte ?', run: soon(() => { const el = document.querySelector<HTMLElement>('.cpart[data-id=uno]'); if (el) boardMenu(el); }), off: () => !!runner }, '-',
      { label: 'Téléverser', key: 'Ctrl+U', run: click('upload') }, { label: 'Téléverser par Wi-Fi (ESP32)…', run: soon(wifiUploadDialog) }, { label: 'Écrire dans le sketch', run: click('write') }, '-',
      { label: 'Carte en direct', run: click('board-live') }, { label: 'Voir le vrai écran…', run: click('board-mirror') }, { label: 'Tester ma carte…', run: click('board-test') },
      ...(STUDIO ? [{ label: 'Déboguer bloc par bloc (ESP32-S3, C3)', run: soon(debugBlocks), off: () => !canDebug() }] : []), { label: 'Comparer carte et simulation…', run: click('board-compare') }, { label: 'Étalonner les capteurs…', run: click('calibrate') }, '-',
      ...(STUDIO ? [{ label: 'Options de la carte…', run: shellTool('options') }, { label: 'Envoyer à plusieurs cartes…', run: shellTool('many') }, { label: 'Fichiers dans l’ESP32…', run: shellTool('files'), off: () => !onEsp() }, { label: 'Ma carte ne répond plus…', run: shellTool('rescue') }, '-'] as MItem[] : []),
      { label: 'Bibliothèques Arduino…', run: click('libs-open') },
    ]],
    ['Fenêtre', [
      { label: 'Espace de travail', sub: () => spaceItems() }, '-',
      ...(Object.keys(PANELS) as (keyof typeof PANELS)[]).map((id) => ({ label: PANELS[id], check: () => panels.list().some((p) => p.id === id && p.on), run: () => (id === 'read' && !panels.list().some((p) => p.id === id && p.on) ? openReader() : panels.toggle(id)), off: () => curStep === 'envoyer' })), '-',
      { label: 'Vue', sub: () => [{ label: 'Montage', run: tab('sim') }, { label: 'Câblage', run: tab('cablage') }, { label: 'Schéma', run: tab('schema') }, { label: 'Code C++', run: tab('code') }] },
      ...(STUDIO ? [{ label: 'Dans leur propre fenêtre', sub: () => [{ label: 'Simulation', run: soon(takeSimOut), check: () => !!simOut }, { label: 'Code C++', run: () => tellApp({ shell: 'out', page: 'code' }) }, { label: 'Moniteur série', run: () => tellApp({ shell: 'out', page: 'serie' }) }] }, '-'] as MItem[] : []),
      { label: 'Agrandir le montage', run: click('widen') }, { label: 'Présenter', run: click('present') },
    ]],
    ['Aide', [
      { label: 'Tutoriels vidéo…', run: soon(demoPicker) }, { label: 'Aide', run: tab('aide') }, { label: 'Défis', run: tab('defis') }, { label: 'Raccourcis clavier', key: '?', run: click('kbd-help') }, '-',
      { label: 'Chercher une mise à jour', run: click('update-check') },
    ]],
  ];
  allMenus = MENUS;
  (window as any).__menus = MENUS; // handle for the automatic tests
  const mbar = document.createElement('div');
  mbar.id = 'menubar';
  mbar.setAttribute('role', 'menubar');
  mbar.innerHTML = `<span class="mb-logo" title="Arduino IDE ++">${icon('chip', 16)}</span>` + MENUS.map(([name], k) => `<button class="mb-top" data-m="${k}">${esc(t(name))}</button>`).join('') + `<span class="mb-fill"></span><button id="find-all">${icon('search', 14)}<span>${esc(t('Rechercher'))}</span><kbd>Ctrl+K</kbd></button>`;
  mbar.querySelector<HTMLElement>('#find-all')!.onclick = () => commandPalette();
  app.insertBefore(mbar, app.firstChild);
  let openTop: HTMLElement | null = null;
  const closeAll = () => {
    document.querySelectorAll('.mb-drop').forEach((d) => d.remove());
    mbar.querySelectorAll('.mb-top.open').forEach((b) => b.classList.remove('open'));
    openTop = null;
  };
  const drop = (all: MItem[], x: number, y: number, level: number) => {
    const items = simpleMenu(all);
    document.querySelectorAll<HTMLElement>('.mb-drop').forEach((d) => Number(d.dataset.level) >= level && d.remove());
    const d = document.createElement('div');
    d.className = 'mb-drop';
    d.dataset.level = String(level);
    d.setAttribute('role', 'menu');
    d.innerHTML = items.map((it, k) => (it === '-' ? '<div class="mb-sep"></div>' : `<button class="mb-item${it.off?.() ? ' off' : ''}" data-k="${k}"${it.off?.() ? ' disabled' : ''}><span class="mb-chk">${it.check?.() ? '✓' : ''}</span><span class="mb-lbl">${esc(t(it.label))}</span><span class="mb-key">${it.sub ? '›' : esc(it.key ?? '')}</span></button>`)).join('');
    document.body.appendChild(d);
    const r = d.getBoundingClientRect();
    d.style.left = Math.max(0, Math.min(x, innerWidth - r.width - 4)) + 'px';
    d.style.top = Math.max(0, Math.min(y, innerHeight - r.height - 4)) + 'px';
    d.addEventListener('mouseover', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.mb-item');
      if (!b) return;
      const it = items[Number(b.dataset.k)];
      if (it !== '-' && it.sub) {
        const br = b.getBoundingClientRect();
        if (!document.querySelector(`.mb-drop[data-level="${level + 1}"][data-for="${b.dataset.k}"]`)) drop(it.sub(), br.right - 2, br.top - 4, level + 1).dataset.for = b.dataset.k!;
      } else document.querySelectorAll<HTMLElement>('.mb-drop').forEach((x) => Number(x.dataset.level) > level && x.remove());
    });
    d.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.mb-item');
      if (!b) return;
      const it = items[Number(b.dataset.k)];
      if (it === '-' || it.sub || !it.run) return;
      closeAll();
      it.run();
    });
    return d;
  };
  popMenu = (items, x, y) => setTimeout(() => (closeAll(), drop(items, x, y, 0)), 0);
  const openMenu = (b: HTMLElement) => {
    closeAll();
    openTop = b;
    b.classList.add('open');
    const r = b.getBoundingClientRect();
    drop(MENUS[Number(b.dataset.m)][1], r.left, r.bottom, 0);
  };
  mbar.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.mb-top');
    if (!b) return;
    e.stopPropagation();
    if (openTop === b) closeAll();
    else openMenu(b);
  });
  mbar.addEventListener('mouseover', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.mb-top');
    if (b && openTop && openTop !== b) openMenu(b);
  });
  document.addEventListener('mousedown', (e) => {
    if (!(e.target as HTMLElement).closest('.mb-drop, #menubar')) closeAll();
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeAll());

  // ---- main bar: board | run · upload | undo
  const statusEl0 = byId('status')!; // taken before the bar is emptied
  const bar = $('#toolbar');
  const left = document.createElement('div');
  left.className = 'tb-group';
  const mid = document.createElement('div');
  mid.className = 'tb-group tb-mid';
  const right = document.createElement('div');
  right.className = 'tb-group tb-right';
  left.append(byId('home-open')!, byId('board')!, byId('b-undo')!, byId('b-redo')!);
  const run = document.createElement('div');
  run.className = 'tb-seg';
  run.append(byId('sim-pause')!, byId('run')!, byId('stop')!);
  stash.append(byId('step')!, byId('sim-speed')!, byId('two-boards')!, byId('sim-faults')!);
  setIcon(byId('sim-faults')!, 'unplug', t('Pannes à essayer'));
  byId('sim-faults')!.onclick = () => faultsPanel();
  byId('two-boards')!.onclick = () => void twoBoards();
  mid.id = 'steps';
  right.append(run);
  stash.append(byId('upload')!, byId('write')!, byId('help')!);
  bar.replaceChildren(left, mid, right);

  // ---- status bar at the bottom: messages, board, memory, zoom, simulation, problems
  const sb = document.createElement('div');
  sb.id = 'statusbar';
  sb.innerHTML = `<nav id="crumbs" aria-label="${esc(t('Où je suis'))}"></nav><span class="sb-msg"></span><span class="sb-fill"></span><span id="sb-board" class="sb-it"></span><button id="sb-mem" class="sb-it" title="${esc(t('Mémoire de la carte (programme et RAM) : clic pour le détail'))}"></button><span id="sb-zoom" class="sb-it" title="${esc(t('Zoom du montage'))}"></span><span id="sb-sim" class="sb-it"></span><button id="sb-issues" class="sb-it" title="${esc(t('Problèmes du montage : clic pour les voir'))}"></button>`;
  app.appendChild(sb);
  sb.querySelector('.sb-msg')!.appendChild(statusEl0);
  sb.querySelector<HTMLElement>('#sb-mem')!.onclick = () => memoryDialog();
  sb.querySelector<HTMLElement>('#sb-issues')!.onclick = () => {
    document.querySelector<HTMLElement>('#tabs [data-tab=sim]')?.click();
    document.getElementById('checks')?.scrollIntoView({ behavior: 'smooth' });
  };

  // ---- side tabs: short names with icons
  const tabNames: Record<string, [string, string]> = { sim: ['board', 'Montage'], cablage: ['wire', 'Câblage'], code: ['code', 'Code'], schema: ['page', 'Schéma'], defis: ['check', 'Défis'], aide: ['book', 'Aide'] };
  document.querySelectorAll<HTMLElement>('#tabs [data-tab]').forEach((b) => {
    const [ic, name] = tabNames[b.dataset.tab!] ?? ['', b.textContent ?? ''];
    b.innerHTML = icon(ic, 14) + `<span>${esc(t(name))}</span>`;
    b.title = t(name);
  });

  // ---- circuit bar: add · screens · modes · undo · more
  const cbar = $('#circuit-bar');
  const keep = document.createElement('div');
  keep.hidden = true; // the old quick buttons and list stay (hidden) : the palette uses them
  const quick = Array.from(cbar.querySelectorAll<HTMLElement>('[data-add]'));
  const addSel = byId('add-more') as HTMLSelectElement;
  keep.append(...quick, addSel);
  cbar.querySelector(':scope > span')?.remove();
  // the palette of parts, by family
  const FAMILY: [string, string[]][] = [
    ['💡 Lumière et son', ['led', 'rgb', 'strip', 'buzzer', 'dfplayer']],
    ['🎛 Entrées', ['button', 'pot', 'slide', 'joystick', 'encoder', 'keypad', 'ir']],
    ['🌡 Capteurs', ['light', 'temp', 'dht', 'ultrasonic', 'pir', 'sound', 'gas', 'flame', 'soil', 'rain', 'hx711', 'mpu', 'rtc']],
    ['🖥 Écrans', ['display', 'seg7', 'seg4', 'tm1637', 'tm6', 'ht16k33', 'max7219', 'lcd', 'lcd4', 'lcdp', 'oled', 'gm12864', 'tft', 'tft18', 'tft20', 'touch']],
    ['⚙ Moteurs', ['servo', 'pca9685', 'motor', 'stepper', 'relay']],
    ['🧰 Divers', ['resistor', 'breadboard', 'alim', 'sd', 'bt', 'rfid', 'custom']],
  ];
  /** What is printed on the modules, for the search. */
  const PRINTED: Record<string, string> = {
    gm12864: 'GM12864-59N ST7567 LCD 12864 IIC', tft: 'ILI9341 2.8 SPI', tft18: '1.8 TFT SPI 128*160 ST7735', tft20: '2.0 TFT SPI GMT020-02-7P ST7789', tm1637: '4 digit LED display', tm6: '6 digit LED display', pca9685: '16-channel 12-bit PWM driver servo',
    alim: 'Elegoo Power MB V2 MB102 breadboard power', stepper: 'ULN2003 28BYJ-48 stepper motor driver', oled: 'SSD1306 SH1106 IIC', lcd: '1602 PCF8574 IIC', lcd4: '2004 IIC', display: '74HC595', ultrasonic: 'HC-SR04', dht: 'DHT22', rtc: 'DS1307 DS3231', pir: 'HC-SR501', bt: 'HC-05', rfid: 'RC522', mpu: 'MPU-6050', touch: 'XPT2046', dfplayer: 'DFPlayer',
  };
  const names = new Map<string, string>();
  for (const b of quick) names.set(b.dataset.add!, b.textContent!.trim());
  for (const o of Array.from(addSel.options)) if (o.value) names.set(o.value, o.textContent!.trim());
  const add = (v: string) => {
    const q = quick.find((b) => b.dataset.add === v);
    if (q) q.click();
    else {
      addSel.value = v;
      addSel.dispatchEvent(new Event('change'));
    }
  };
  const palWrap = document.createElement('div');
  palWrap.className = 'tb-menu-wrap';
  const used = new Set(FAMILY.flatMap(([, l]) => l));
  const others = [...names.keys()].filter((k) => !used.has(k));
  const fams = FAMILY.map(([n, l]) => [n, [...l, ...(n.includes('Divers') ? others : [])].filter((k) => names.has(k))] as [string, string[]]);
  palWrap.innerHTML = `<button class="tb-menu-btn primary" title="${esc(t('Ajouter un composant au montage'))}">➕ ${esc(t('Ajouter'))} <span class="caret">▾</span></button>
    <div class="palette"><input class="pal-search" placeholder="${esc(t('Chercher : LED, écran, capteur…'))}">
    ${fams.map(([n, l]) => `<div class="pal-fam"><div class="tb-menu-head">${esc(t(n).replace(/^[^\p{L}]+/u, ''))}</div><div class="pal-grid">${l.map((k) => `<button data-pal="${k}" draggable="true" title="${esc(names.get(k)!)}"><span class="pal-pic" inert></span><span class="pal-n">${esc(names.get(k)!.replace(/ \(.*\)$/, ''))}</span></button>`).join('')}</div></div>`).join('')}</div>`;
  const pal = palWrap.querySelector<HTMLElement>('.palette')!;
  pal.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-pal]')?.dataset.pal;
    if (k) add(k);
  });
  // pictures of the parts, drawn when they come into sight
  const pics = new IntersectionObserver((seen) => {
    for (const s of seen) {
      if (!s.isIntersecting) continue;
      pics.unobserve(s.target);
      const k = (s.target as HTMLElement).dataset.pal!, host = s.target.querySelector<HTMLElement>('.pal-pic')!;
      const { type, ...extra } = PALETTE[k] ?? { type: k as PartType };
      try {
        const { el, w, h } = CircuitEditor.picture(type, extra);
        const f = Math.min(1, 76 / w, 48 / h);
        el.style.cssText = `position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:scale(${f.toFixed(3)});pointer-events:none`;
        host.appendChild(el);
      } catch {
        host.innerHTML = icon('chip', 24); // no drawing for this one
      }
    }
  });
  pal.querySelectorAll('[data-pal]').forEach((b) => pics.observe(b));
  // drag a part from the list to a place of the montage
  let dragged = '';
  pal.addEventListener('dragstart', (e) => {
    dragged = (e.target as HTMLElement).closest<HTMLElement>('[data-pal]')?.dataset.pal ?? '';
    e.dataTransfer?.setData('text/plain', dragged);
  });
  pal.addEventListener('dragend', () => (dragged = ''));
  const stage = byId('stage')!;
  stage.addEventListener('dragover', (e) => dragged && e.preventDefault());
  stage.addEventListener('drop', (e) => {
    if (!dragged) return;
    e.preventDefault();
    const before = new Set(ed.circuit.parts.map((x) => x.id));
    add(dragged);
    const fresh = ed.circuit.parts.filter((x) => !before.has(x.id));
    const main = fresh.find((x) => x.type !== 'resistor') ?? fresh[0];
    if (!main) return;
    const at = ed.toWorld(e), [w, h] = sizeOf(main);
    const dx = at.x - w / 2 - main.x, dy = at.y - h / 2 - main.y;
    for (const x of fresh) (x.x = Math.round(x.x + dx)), (x.y = Math.round(x.y + dy));
    ed.refresh();
    ed.onChange();
  });
  pal.querySelector<HTMLInputElement>('.pal-search')!.addEventListener('input', (e) => {
    // each word, in any order, in the name or in what is printed on the module: « GMT020 », « tft 1.8 »
    const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/,/g, '.').replace(/[-×*]/g, (c) => (c === '-' ? '' : 'x'));
    const words = plain((e.target as HTMLInputElement).value).split(/\s+/).filter(Boolean);
    pal.querySelectorAll<HTMLElement>('[data-pal]').forEach((b) => {
      const all = plain(`${b.textContent} ${b.title} ${PRINTED[b.dataset.pal!] ?? ''}`);
      b.hidden = !words.every((w) => all.includes(w));
    });
    pal.querySelectorAll<HTMLElement>('.pal-fam').forEach((f) => (f.hidden = !Array.from(f.querySelectorAll<HTMLElement>('[data-pal]')).some((b) => !b.hidden)));
  });
  const screens = document.createElement('div');
  makeMenu(screens, '🖥 ' + t('Écrans'), 'Dessins, sprites, pages, menus et animations pour les écrans', ['open-studio', head('Tout prêt'), 'open-models', head('Dessiner'), 'open-drawings', 'open-sprites', head('Mettre en page'), 'open-pages', 'open-menus', 'open-dash', head('Écran LCD'), 'open-lcd-anims', 'open-glyphs', head('Lettres'), 'open-fonts']);
  const modes = cbar.querySelector<HTMLElement>('.mode-btns')!;
  modes.querySelectorAll('button').forEach((b) => { b.title = b.textContent!.trim() + ' — ' + b.title; b.textContent = b.textContent!.trim().split(' ')[0]; });
  const cundo = document.createElement('div');
  cundo.className = 'tb-seg';
  cundo.append(byId('c-undo')!, byId('c-redo')!);
  const more = document.createElement('div');
  more.className = 'tb-end';
  const auto = byId('autowire')!.closest('label')!;
  makeMenu(more, '⋯', 'Câblage, forme des fils, fond, ranger, mesurer, tout effacer', [head('Câblage'), auto, 'wire-style', head('Outils'), 'photo-view', 'bb-mount', 'c-tidy', 'note-label', 'note-frame', 'measure', 'open-library', head('Fond'), 'c-fond', 'c-clear'], 'tb-end');
  palWrap.id = 'parts-body';
  palWrap.querySelector('.tb-menu-btn')!.remove();
  keep.append(cundo);
  document.body.appendChild(palWrap);
  cbar.replaceChildren(screens.firstElementChild!, modes, more.firstElementChild!, keep);

  // ---- line icons instead of emoji (label kept, or icon only with the label as tooltip)
  const IC: [string, string, string?][] = [
    ['home-open', 'home', ''], ['run', 'play', t('Lancer')], ['sim-pause', 'pause', ''], ['step', 'step', t('Pas à pas')], ['stop', 'stop', t('Arrêter')],
    ['upload', 'upload', t('Téléverser par USB')], ['write', 'write', t('Écrire dans le sketch')], ['b-undo', 'undo', ''], ['b-redo', 'redo', ''], ['c-undo', 'undo', ''], ['c-redo', 'redo', ''],
    ['m-normal', 'hand', ''], ['m-select', 'marquee', ''], ['m-pencil', 'pencil', ''],
    ['open-drawings', 'draw'], ['open-sprites', 'sprite'], ['open-pages', 'page'], ['open-models', 'page'], ['open-studio', 'screen'], ['open-menus', 'menu'], ['open-lcd-anims', 'anim'], ['open-glyphs', 'glyph'], ['open-fonts', 'glyph'], ['open-dash', 'chart'],
    ['bb-mount', 'bread'], ['c-tidy', 'tidy'], ['measure', 'ruler'], ['open-library', 'library'], ['c-clear', 'trash'],
  ];
  for (const [id, name, label] of IC) setIcon(byId(id), name, label);
  const menuBtn = (sel: string, name: string, label: string) => {
    const b = document.querySelector<HTMLElement>(sel);
    if (b) b.innerHTML = icon(name) + (label ? `<span>${esc(label)}</span>` : '') + ' <span class="caret">▾</span>';
  };
  menuBtn('#circuit-bar > .tb-menu-wrap:nth-child(1) .tb-menu-btn', 'screen', t('Écrans'));
  menuBtn('#circuit-bar > .tb-end .tb-menu-btn', 'more', '');

  // ---- tool bar at the left of the montage, like Photoshop's: one tool at a time, shortcut keys
  const tools = document.createElement('div');
  tools.id = 'tool-col';
  tools.setAttribute('role', 'toolbar');
  const tsep = () => Object.assign(document.createElement('span'), { className: 'tc-sep' });
  const addBtn = document.createElement('button');
  addBtn.id = 'tc-add';
  setIcon(addBtn, 'plus', '');
  addBtn.title = t('Ajouter un composant') + ' (A)';
  addBtn.onclick = (e) => {
    e.stopPropagation();
    showParts();
  };
  const keyTip: Record<string, string> = { 'm-normal': 'V', 'm-select': 'S', 'm-pencil': 'P', measure: 'M' };
  for (const [id, k] of Object.entries(keyTip)) {
    const el = byId(id);
    if (el) el.title = el.title.split(' — ')[0].replace(/ \([A-Z]\)$/, '') + ` (${k})`;
  }
  setIcon(byId('zoom-in'), 'zoom', '');
  setIcon(byId('fit'), 'fit', '');
  setIcon(byId('zoom-out'), 'zoomout', '');
  setIcon(byId('bb-mount'), 'bread', '');
  setIcon(byId('c-tidy'), 'tidy', '');
  setIcon(byId('measure'), 'ruler', '');
  tools.append(byId('m-normal')!, byId('m-select')!, byId('m-pencil')!, byId('measure')!, tsep(), addBtn, byId('bb-mount')!, byId('c-tidy')!, tsep(), byId('zoom-in')!, byId('zoom-out')!, byId('fit')!);
  byId('view-ctrl')?.remove();
  byId('stage-wrap')!.appendChild(tools);
  modes.remove();

  // ---- options bar: what the current tool or the selected thing can do
  const ctx = document.createElement('div');
  ctx.id = 'ctx-opts';
  const ctxStash = document.createElement('div');
  ctxStash.hidden = true;
  const own = () => [auto, byId('wire-style')!, byId('see-blocks'), byId('step')!, byId('sim-speed')!, byId('two-boards')!, byId('sim-faults')!].filter((x): x is HTMLElement => !!x);
  ctxStash.append(...own());
  document.body.appendChild(ctxStash);
  cbar.insertBefore(ctx, cbar.firstChild);
  initDocs();
  app.insertBefore(cbar, byId('docs')); // one bar for the whole window, always at the same place
  const go = (id: string, ic: string, text: string, tip = '') => `<button data-click="${id}"${tip ? ` title="${esc(t(tip))}"` : ''}>${icon(ic, 14)}<span>${esc(t(text))}</span></button>`;
  /** The first settings of a panel, repeated in the bar: changing one changes the other. */
  const mirror = (box: HTMLElement, sel: string, max: number) => {
    let n = 0;
    for (const f of Array.from(box.querySelectorAll<HTMLInputElement | HTMLSelectElement>(sel))) {
      if (n >= max || f.disabled || f.closest('[hidden], details:not([open])')) continue;
      const lab = f.closest('label'), text = Array.from(lab?.childNodes ?? []).filter((x) => x !== f && !(x as Element).matches?.('input, select')).map((x) => x.textContent).join('').replace(/\s+/g, ' ').trim();
      if (!text || text.length > 22) continue;
      const c = f.cloneNode(true) as typeof f, l = document.createElement('label');
      c.removeAttribute('id');
      c.value = f.value;
      l.append(text + ' ', c);
      c.onchange = () => {
        f.value = c.value;
        f.dispatchEvent(new Event('input', { bubbles: true }));
        f.dispatchEvent(new Event('change', { bubbles: true }));
        drawOptions();
      };
      ctx.append(l);
      n++;
    }
  };
  const lbl = (txt: string) => `<span class="ctx-lbl">${esc(txt)}</span>`;
  const renderCtx = () => {
    drawCrumbs();
    if (!ctx.isConnected || (ctx.contains(document.activeElement) && document.activeElement!.matches('input[type=number], input[type=text], input:not([type])'))) return;
    ctxStash.append(...own());
    const head_ = (ic: string, name: string) => (ctx.innerHTML = `<span class="ctx-tool">${icon(ic, 14)}${esc(name)}</span><span class="ctx-sep"></span>`);
    if (curStep === 'programmer' || (curStep === 'simuler' && simBlocks && shownBlock)) {
      const b = shownBlock ? (ws.getBlockById(shownBlock) as Blockly.BlockSvg | null) : null;
      if (b) {
        head_('blocks', b.toString(34).replace(/\s+/g, ' ').trim());
        ctx.querySelector<HTMLElement>('.ctx-tool .ic')!.style.color = b.getColour();
        mirror($('#block-insp'), '[data-f]', 3);
        ctx.insertAdjacentHTML('beforeend', `<span class="ctx-sep"></span><button data-b="copy" title="${esc(t('Dupliquer'))}">${icon('copy')}</button><button data-b="why" title="${esc(t('Expliquer'))}">${icon('help')}</button><button data-b="del" title="${esc(t('Supprimer'))}">${icon('trash')}</button>`);
      } else {
        head_('blocks', t('Blocs'));
        ctx.insertAdjacentHTML('beforeend', go('=search', 'search', 'Chercher un bloc') + go('new-fn', 'fn', 'Nouvelle fonction') + go('tidy-blocks', 'tidy', 'Ranger') + go('split-code', 'split', 'C++ à côté'));
      }
      return;
    }
    if (curStep === 'simuler') {
      head_('play', runner ? t('Simulation en cours') : t('Simulation'));
      ctx.append(...own().filter((x) => /^(see-blocks|step|sim-speed|two-boards|sim-faults)$/.test(x.id)));
      if (!runner) ctx.insertAdjacentHTML('beforeend', `<span class="ctx-hint">${esc(t('Clique sur « Lancer », puis sers-toi des boutons et des capteurs du montage'))}</span>`);
      return;
    }
    if (curStep === 'envoyer') {
      head_('upload', ($('#board') as HTMLSelectElement).selectedOptions[0]?.textContent ?? '');
      ctx.insertAdjacentHTML('beforeend', go('board-check', 'usb', 'Chercher ma carte') + go('board-test', 'test', 'Tester ma carte') + go('board-live', 'pulse', 'Carte en direct') + (canDebug() ? go('=debug', 'step', 'Déboguer bloc par bloc') : ''));
      return;
    }
    const sel = ed.selection;
    const mode = ed.mode;
    const toolName = { normal: t('Déplacer'), select: t('Sélection'), pencil: t('Fil au crayon') }[mode];
    ctx.innerHTML = `<span class="ctx-tool">${icon({ normal: 'hand', select: 'marquee', pencil: 'pencil' }[mode], 14)}${esc(toolName)}</span><span class="ctx-sep"></span>`;
    if (sel?.wire) {
      const w = ed.circuit.wires.find((x) => x.id === sel.wire);
      if (!w) return;
      const colors = ['#2b2b2b', '#d9342b', '#2e9e4f', '#1e6fd9', '#e07b00', '#c9a400', '#8e44ad', '#16a2b8', '#d63384', '#f2f2f2'];
      ctx.insertAdjacentHTML('beforeend', lbl(t('Fil')) + `<span class="ctx-sw">${colors.map((c) => `<button class="sw${c === w.color ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}</span><button data-a="del" title="${esc(t('Supprimer le fil'))}">${icon('trash')}</button>`);
    } else if (sel?.part) {
      const p = ed.circuit.parts.find((x) => x.id === sel.part);
      if (!p) return;
      ctx.insertAdjacentHTML('beforeend', `<b class="ctx-name">${esc(partLabel(ed.circuit, p))}</b>`);
      if (byId('insp-write')) ctx.insertAdjacentHTML('beforeend', go('insp-write', 'pencil', 'Écrire sur l’écran'));
      mirror($('#inspector'), 'select, input[type=number], input[type=color]', 3);
      ctx.insertAdjacentHTML('beforeend', `<button data-a="del" title="${esc(t('Supprimer'))}">${icon('trash')}</button>`);
    } else if (mode === 'pencil') {
      ctx.insertAdjacentHTML('beforeend', lbl(t('Forme des fils')));
      ctx.append(byId('wire-style')!);
      ctx.insertAdjacentHTML('beforeend', `<span class="ctx-hint">${esc(t('Glisse depuis une broche jusqu’à une autre'))}</span>`);
    } else if (mode === 'select') {
      ctx.insertAdjacentHTML('beforeend', `<span class="ctx-hint">${esc(t('Glisse un cadre ; Maj + clic pour ajouter ; Suppr efface'))}</span>`);
    } else {
      ctx.append(auto);
      ctx.insertAdjacentHTML('beforeend', lbl(t('Fils')));
      ctx.append(byId('wire-style')!);
    }
  };
  ctx.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const sel = ed.selection, id = b.dataset.click;
    if (id === '=search') return void setTimeout(focusBlockSearch, 0);
    if (id === '=debug') return void setTimeout(debugBlocks, 0);
    if (id) return document.getElementById(id)?.click();
    if (b.dataset.b) return $('#block-insp').querySelector<HTMLElement>(`[data-a=${b.dataset.b}]`)?.click();
    if (b.dataset.c && sel?.wire) {
      const w = ed.circuit.wires.find((x) => x.id === sel.wire);
      if (w) (w.color = b.dataset.c), ed.onChange(), ed.select({ wire: w.id });
    } else if (b.dataset.a === 'del') document.getElementById('insp-del')?.click();
  });
  const prevSelect = ed.onSelect;
  ed.onSelect = (sel) => {
    prevSelect(sel);
    renderCtx();
  };
  const prevMode = ed.onMode;
  ed.onMode = (m) => {
    prevMode(m);
    renderCtx();
  };
  let ctxSoon = 0;
  drawOptions = () => {
    ctxSoon ||= requestAnimationFrame(() => ((ctxSoon = 0), renderCtx()));
  };
  $('#inspector').addEventListener('change', () => drawOptions());
  drawOptions();
  // the ⋯ menu no longer holds what moved to the bars
  document.querySelectorAll('#circuit-bar .tb-end .tb-menu-head').forEach((h) => {
    const next = h.nextElementSibling;
    if (!next || next.classList.contains('tb-menu-head')) h.remove();
  });
}

let blockIssues: BlockIssue[] = [];

/* ---------------- Panels on the right, in tabs (panels.ts) ---------------- */
new ResizeObserver(() => document.documentElement.style.setProperty('--main-top', $('#main').getBoundingClientRect().top + 'px')).observe($('#app'));
const panels = initPanels({ dock: $('#dock'), main: $('#main'), t, menu: (items, x, y) => popMenu(items, x, y), ask: askName, changed: () => (Blockly.svgResize(ws), refreshProject(), spaceName(), showPast(), drawReader()) });
function setPanel(id: string, open: boolean) {
  if (open) panels.show(id);
  else panels.close(id);
}
{
  const make = (id: string, title: string, ic: string, body: (Element | null)[], head: (Element | null)[] = [], badge?: () => string, temp?: () => void) => {
    const sec = document.createElement('div');
    sec.className = 'pnl';
    sec.dataset.p = id;
    sec.innerHTML = '<div class="pnl-acts"></div><div class="pnl-b"></div>';
    sec.querySelector('.pnl-acts')!.append(...head.filter((x): x is Element => !!x));
    sec.querySelector('.pnl-b')!.append(...body.filter((x): x is Element => !!x));
    panels.add(id, title, ic, sec, badge, temp);
  };
  const q = (sel: string) => document.querySelector(sel);
  const checksHead = q('#checks')?.previousElementSibling; // « Vérification du montage » title
  const powerHead = q('#power')?.previousElementSibling as HTMLElement | null; // « Consommation » + supply
  const serialHead = q('#serial-head') as HTMLElement | null;
  const lv = q('#livevars') as HTMLDetailsElement | null;
  const lvTable = q('#lv-table');
  if (lvTable) (lvTable as HTMLElement).dataset.empty = t('Lance le programme : la valeur de chaque variable s’affiche ici.');
  make('props', 'Propriétés', 'gear', [q('#block-insp'), q('#inspector'), q('#proj-insp')]);
  make('parts', 'Composants', 'library', [q('#parts-body')]);
  make('checks', 'Vérification', 'check', [q('#checks'), q('#block-issues')], [q('#checks-count')], () => String(analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn').length + blockIssues.length || ''));
  make('vars', 'Variables', 'chip', [q('#stepbar'), lvTable], []);
  lv?.remove();
  const serialBtns = serialHead ? Array.from(serialHead.querySelectorAll('button, label, select')) : [];
  make('serial', 'Moniteur série', 'keyboard', [q('#serial'), q('#serial-send'), q('#plot-toggle')?.parentElement ?? null, q('#plot'), q('#scope'), q('#bus')], serialBtns);
  make('power', 'Consommation', 'pulse', [q('#power'), q('#battery')!.parentElement as HTMLElement], [q('#supply'), q('.weak-label')]);
  const lay = document.createElement('div');
  lay.id = 'layers';
  make('layers', 'Calques', 'layers', [lay]);
  const box = (id: string) => Object.assign(document.createElement('div'), { id });
  const past = box('past');
  make('history', 'Historique', 'clock', [past]);
  const pickPast = (e: Event) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-n]');
    if (li) goPast(Number(li.dataset.n));
  };
  past.onclick = pickPast;
  past.onkeydown = (e) => e.key === 'Enter' && pickPast(e);
  make('read', 'En phrases', 'book', [box('reader')], [], undefined, () => {});
  make('live', 'Carte en direct', 'pulse', [box('live-host')], [], undefined, () => livePanel?.close());
  checksHead?.remove();
  serialHead?.remove();
  powerHead?.remove();
  const diag = q('#diagram');
  if (diag) $('#cmd-stash').appendChild(diag);
}

/* ---------------- Simple or complete interface ---------------- */
function applyInterface() {
  state.simple = !!prefs.simple;
  document.body.dataset.ui = state.simple ? 'simple' : 'full';
  ws.updateToolbox(currentToolbox());
}
function setInterface(simple: boolean) {
  prefs.simple = simple;
  savePrefs();
  applyInterface();
  if (simple) {
    if (document.querySelector('#tabs [data-tab=cablage].active, #tabs [data-tab=schema].active')) document.querySelector<HTMLElement>('#tabs [data-tab=sim]')?.click();
  }
  setStatus(simple ? t('Interface simple : l’essentiel. Le reste revient par Édition › Préférences') : t('Interface complète'), 'ok');
}
initTips(t, () => prefs.tips !== false, (el) => {
  const f = FICHES[el.dataset.pal as keyof typeof FICHES];
  return f ? { name: palName(el), text: f.role } : null;
});
initPinout({
  on: () => prefs.pinout !== false, free: () => !runner && !ed.drawing, circuit: () => ed.circuit,
  sample: (key) => (key === 'custom' ? null : ({ id: 'pic', x: 0, y: 0, ...(PALETTE[key] ?? { type: key }) } as CPart)),
});
ws.registerButtonCallback('FULLUI', () => setInterface(false));
setTimeout(applyInterface, 0);

/* ---------------- The four steps (like the modules of Lightroom): each one shows in large what it needs ---------------- */
const STEPS: [Step, string, string, string][] = [
  ['monter', 'wire', 'Monter ', 'Choisir les composants et tirer les fils'], // the space: « Monter » alone is « Move up » in English
  ['programmer', 'blocks', 'Programmer', 'Assembler les blocs'],
  ['simuler', 'play', 'Simuler', 'Essayer sans la carte'],
  ['envoyer', 'upload', 'Envoyer', 'Mettre le programme sur la vraie carte'],
];
let curStep: Step = 'monter';
/** The step to come back to when the simulation stops. */
let beforeRun: Step | null = null;
/** What has been done with this project since it was opened. */
const went = { simulated: false, sent: false };
/** In « Simuler », the blocks beside the montage (to follow the block being run). */
let simBlocks = (() => {
  try {
    return localStorage.getItem('blocs-simblocks') === '1';
  } catch {
    return false;
  }
})();
function setSimBlocks(on: boolean, keep = true) {
  simBlocks = on;
  drawOptions();
  document.body.classList.toggle('sim-blocks', on);
  byIdOpt('see-blocks')?.setAttribute('aria-pressed', String(on));
  if (keep) {
    try {
      localStorage.setItem('blocs-simblocks', on ? '1' : '');
    } catch {
      /* not kept */
    }
  }
  settle();
}
const byIdOpt = (id: string) => document.getElementById(id);
/** After a change of layout: the blocks and the montage take their new size. */
function settle() {
  ws.getToolbox()?.setVisible(curStep !== 'simuler'); // beside the simulation, the blocks are only looked at
  requestAnimationFrame(() => {
    Blockly.svgResize(ws);
    ed.refresh();
    ed.fit();
  });
}
function goStep(s: Step) {
  curStep = s;
  document.body.dataset.step = s;
  document.querySelectorAll<HTMLElement>('#steps [data-step]').forEach((b) => (b.dataset.step === s ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  const tab = document.body.dataset.tab ?? 'sim';
  if (s === 'simuler' || (s === 'monter' && tab === 'code') || (s === 'programmer' && (tab === 'cablage' || tab === 'schema'))) showTab('sim');
  Blockly.hideChaff();
  if (s !== 'envoyer') panels.setStep(s);
  setDock();
  drawOptions();
  if (s === 'envoyer') renderSendPage();
  refreshProject();
  try {
    localStorage.setItem('blocs-step', s);
  } catch {
    /* not kept */
  }
  settle();
}
/** The list of the parts, ready to search. */
function showParts() {
  if (runner) $('#stop').click();
  goStep('monter');
  showTab('sim');
  setPanel('parts', true);
  const s = document.querySelector<HTMLInputElement>('.palette .pal-search');
  s?.focus({ preventScroll: true });
  s?.select();
}
/** Goes to the step where an element can be seen (lessons, videos). */
function reveal(el: Element | null) {
  if (!el) return;
  const on = (sel: string) => !!el.closest(sel);
  const pan = el.closest<HTMLElement>('.pnl')?.dataset.p;
  if (on('.palette')) goStep('monter'), setPanel('parts', true);
  else if (pan) setPanel(pan, true);
  else if (on('#center')) (curStep === 'programmer' || (curStep === 'simuler' && simBlocks)) || goStep('programmer');
  else if (on('#send-page')) goStep('envoyer');
  else if (el.id === 'upload' || el.id === 'write') goStep('envoyer');
  else if (el.matches('#tabs [data-tab]')) (el as HTMLElement).click();
  else if (on('#side') && curStep === 'envoyer') goStep('monter');
}
window.addEventListener('show-target', (e) => reveal((e as CustomEvent).detail));
{
  const nav = $('#steps');
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', t('Étapes'));
  nav.innerHTML = STEPS.map(([v, ic, l, d], k) => `<button data-step="${v}" title="${esc(t(d))} (Alt+${k + 1})">${icon(ic, 16)}<span>${esc(t(l))}</span></button>`).join('');
  nav.onclick = (e) => {
    const s = (e.target as HTMLElement).closest<HTMLElement>('[data-step]')?.dataset.step as Step | undefined;
    if (s) (beforeRun = null), goStep(s);
  };
  window.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Digit[1-4]$/.test(e.code)) return;
    e.preventDefault();
    goStep(STEPS[Number(e.code.slice(5)) - 1][0]);
  });

  // starting the simulation goes to « Simuler »; stopping it comes back
  $('#run').addEventListener('click', () => {
    if (curStep !== 'simuler') (beforeRun = curStep), goStep('simuler');
    went.simulated = true;
  });
  $('#step').addEventListener('click', () => {
    if (curStep !== 'simuler') (beforeRun = curStep), goStep('simuler');
    if (!simBlocks) setSimBlocks(true, false); // the block being run must be seen
  });
  // a block to show: it must be in sight
  const centre = ws.centerOnBlock.bind(ws);
  ws.centerOnBlock = (id: string | null, only?: boolean) => {
    const b = id && !runner ? (ws.getBlockById(id) as Blockly.BlockSvg | null) : null;
    if (b) Blockly.common.setSelected(b); // its properties come with it
    if (curStep === 'simuler') simBlocks || setSimBlocks(true, false);
    else if (curStep !== 'programmer') goStep('programmer');
    requestAnimationFrame(() => requestAnimationFrame(() => centre(id, only)));
    centre(id, only);
  };

  // the blocks beside the simulation
  const see = document.createElement('button');
  see.id = 'see-blocks';
  see.innerHTML = icon('blocks', 15) + `<span>${esc(t('Voir les blocs'))}</span>`;
  see.title = t('Montrer le programme à côté du montage : le bloc en cours s’allume');
  see.onclick = () => setSimBlocks(!simBlocks);
  document.body.append(see);
  setSimBlocks(simBlocks, false);

  // in « Programmer », the small montage has one button: see it in large
  const big = document.createElement('button');
  big.id = 'mini-big';
  big.innerHTML = icon('expand', 14);
  big.title = t('Voir le montage en grand');
  big.setAttribute('aria-label', big.title);
  big.onclick = () => goStep('monter');
  $('#stage-wrap').appendChild(big);

  // help and challenges: a drawer over the right side, whatever the step
  const pane = $('#help-pane');
  const head = document.createElement('div');
  head.className = 'help-tabs';
  for (const n of ['aide', 'defis']) head.appendChild(document.querySelector(`#tabs [data-tab=${n}]`)!);
  const x = document.createElement('button');
  x.className = 'help-x';
  x.innerHTML = icon('close', 14);
  x.title = t('Fermer');
  x.setAttribute('aria-label', x.title);
  x.onclick = () => (pane.hidden = true);
  head.appendChild(x);
  pane.append(head, $('#tab-aide'), $('#tab-defis'));
  // lessons first, the libraries (seldom needed) last
  const help = $('#tab-aide'), libs = $('#libs');
  help.append(libs.previousElementSibling!.previousElementSibling!, libs.previousElementSibling!, libs);
  const q = document.createElement('button');
  q.id = 'help-open';
  q.innerHTML = icon('help', 18);
  q.title = t('Aide et défis');
  q.setAttribute('aria-label', q.title);
  q.onclick = () => (pane.hidden ? openHelp('aide') : (pane.hidden = true));
  document.querySelector('.tb-right')!.appendChild(q);
}
function openHelp(name: string) {
  const pane = $('#help-pane');
  pane.hidden = false;
  pane.querySelectorAll('.help-tabs [data-tab], .tab').forEach((x) => x.classList.remove('active'));
  pane.querySelector(`.help-tabs [data-tab=${name}]`)?.classList.add('active');
  $('#tab-' + name).classList.add('active');
  if (name === 'aide') renderAide();
}

/* ---------------- Properties of the selected block ---------------- */
let shownBlock: string | null = null;
function renderBlockInsp(id: string | null) {
  const box = $('#block-insp');
  const b = id ? (ws.getBlockById(id) as Blockly.BlockSvg | null) : null;
  shownBlock = b ? id : null;
  drawOptions();
  box.hidden = !b;
  if (b && !$('#inspector').hidden) ed.select(null);
  refreshProject();
  if (!b) return;
  type Row = { label: string; f: Blockly.Field };
  const rows: Row[] = [];
  const editable = (f: Blockly.Field) => f instanceof Blockly.FieldDropdown || f instanceof Blockly.FieldNumber || f instanceof Blockly.FieldTextInput || f instanceof Blockly.FieldCheckbox;
  const scan = (blk: Blockly.Block, first: string, deep: number) => {
    let label = first;
    for (const input of blk.inputList) {
      if (!input.isVisible()) continue;
      for (const f of input.fieldRow) {
        if (f instanceof Blockly.FieldLabel) label = f.getText().trim() || label;
        else if (editable(f)) rows.push({ label, f }), (label = '');
      }
      const child = input.connection?.targetBlock();
      // a simple value (number, text…) is set here; a bigger block has its own properties
      if (child && input.type === Blockly.inputs.inputTypes.VALUE && deep < 1 && child.inputList.length <= 1 && !child.inputList[0]?.connection) scan(child, label, deep + 1), (label = '');
    }
  };
  scan(b, '', 0);
  const tip = b.getTooltip();
  const control = ({ f }: Row, k: number) => {
    if (f instanceof Blockly.FieldCheckbox) return `<input type="checkbox" data-f="${k}"${f.getValue() === 'TRUE' ? ' checked' : ''}>`;
    if (f instanceof Blockly.FieldDropdown) {
      const opts = f.getOptions(false).filter((o): o is [any, string] => Array.isArray(o) && !/^(RENAME|DELETE)_VARIABLE_ID$/.test(o[1]));
      return `<select data-f="${k}">${opts.map(([l, v]) => `<option value="${esc(v)}"${v === f.getValue() ? ' selected' : ''}>${esc(typeof l === 'string' ? l : l.alt ?? v)}</option>`).join('')}</select>`;
    }
    const num = f instanceof Blockly.FieldNumber;
    return `<input type="${num ? 'number' : 'text'}" step="any" data-f="${k}" value="${esc(String(f.getValue() ?? ''))}">`;
  };
  const name = b.toString(60).replace(/\s+/g, ' ').trim();
  box.innerHTML = `<div class="bi-title"><i style="background:${esc(b.getColour())}"></i><b>${esc(name)}</b></div>
    ${typeof tip === 'string' && tip ? `<p class="bi-tip">${esc(tip)}</p>` : ''}
    ${rows.length ? `<div class="bi-rows">${rows.map((r, k) => `<label><span>${esc(r.label || t('Valeur'))}</span>${control(r, k)}</label>`).join('')}</div>` : ''}
    <div class="bi-btns"><button data-a="copy">${icon('copy', 14)}<span>${esc(t('Dupliquer'))}</span></button><button data-a="why">${icon('help', 14)}<span>${esc(t('Expliquer'))}</span></button><button data-a="del" class="danger">${icon('trash', 14)}<span>${esc(t('Supprimer'))}</span></button></div>`;
  box.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-f]').forEach((el) => {
    el.onchange = () => {
      const f = rows[Number(el.dataset.f)].f;
      const v = el instanceof HTMLInputElement && el.type === 'checkbox' ? (el.checked ? 'TRUE' : 'FALSE') : el.value;
      f.setValue(v);
      if (!(el instanceof HTMLInputElement && el.type === 'checkbox')) el.value = String(f.getValue()); // what the block accepted
    };
  });
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (!a || b.isDisposed()) return;
    if (a === 'why') return explainBlock(b);
    if (a === 'del') return b.isDeletable() ? b.checkAndDelete() : setStatus(t('Ce bloc est le programme : il ne se supprime pas.'), 'busy');
    if (!b.isDeletable()) return setStatus(t('Il n’y a qu’un seul programme.'), 'busy');
    const data = b.toCopyData();
    if (data) Blockly.clipboard.paste(data, ws);
  };
}
ws.addChangeListener((e: any) => {
  if (e.type === Blockly.Events.SELECTED) renderBlockInsp(e.newElementId ?? null);
  else if (shownBlock && (e.type === Blockly.Events.BLOCK_DELETE || e.type === Blockly.Events.BLOCK_CHANGE || e.type === Blockly.Events.BLOCK_MOVE)) {
    if ($('#block-insp').contains(document.activeElement) && ws.getBlockById(shownBlock)) return; // being typed here
    clearTimeout(blockInspTimer);
    blockInspTimer = window.setTimeout(() => renderBlockInsp(shownBlock), 60);
  }
});
let blockInspTimer = 0;

/* ---------------- Nothing selected: where the project is, and what comes next ---------------- */
function refreshProject() {
  clearTimeout(projTimer);
  projTimer = window.setTimeout(drawProject, 30);
}
let projTimer = 0;
/** Nothing yet: an invitation in the middle of the circuit, or beside the empty program. */
const invite = (host: string, id: string, html: string) => {
  const box = document.createElement('div');
  box.id = id;
  box.className = 'invite';
  box.hidden = true;
  box.innerHTML = html;
  $(host).append(box);
  return box;
};
const emptyStage = invite('#stage-wrap', 'stage-empty', `<b>${esc(t('Ajoute ton premier composant'))}</b><div class="iv-parts"></div>
  <p>${esc(t('Tous les autres sont à droite. Les fils se font tout seuls.'))}</p><button data-a="examples">${esc(t('Partir d’un exemple'))}</button>`);
for (const k of ['led', 'button', 'lcd', 'servo'] as PartType[]) {
  const b = document.createElement('button');
  b.dataset.add = k;
  const pic = CircuitEditor.picture(k);
  const box = document.createElement('span');
  if (pic) {
    const s = Math.min(76 / pic.w, 54 / pic.h, 1.3);
    pic.el.style.cssText += `;position:absolute;left:50%;top:50%;width:${pic.w}px;height:${pic.h}px;transform:translate(-50%,-50%) scale(${s});pointer-events:none`;
    box.append(pic.el);
  }
  const name = document.createElement('small');
  name.textContent = t(label0(k)).replace(/ \(.*\)$/, '');
  b.append(box, name);
  emptyStage.querySelector('.iv-parts')!.append(b);
}
emptyStage.onclick = (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (el?.dataset.a) return showHome('examples');
  if (el?.dataset.add) ed.addFunction(el.dataset.add as PartType);
};
const emptyProg = invite('#center', 'prog-empty', '');
emptyProg.onclick = (e) => {
  if ((e.target as HTMLElement).closest('[data-a=hand]')) return handSource !== null && takeCodeIntoBlocks(handSource);
  const a = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.a;
  if (a === 'phrase') phraseAssistant();
  else if (a === 'parts') showParts();
  else if (a) ws.getToolbox()?.selectItemByPosition(0);
};
// the list of blocks is open: the advice would be in the way
ws.addChangeListener((e: any) => { if (e.type === Blockly.Events.TOOLBOX_ITEM_SELECT) emptyProg.classList.toggle('aside', !!e.newItem); });
function drawProject() {
  const top = ws.getBlocksByType('arduino_programme', false)[0];
  emptyStage.hidden = ed.circuit.parts.length > 0 || !!runner;
  emptyProg.hidden = !!(top?.getInputTargetBlock('LOOP') || top?.getInputTargetBlock('SETUP')) || ws.getTopBlocks(false).length > 1 || codeOverride !== null || !!runner;
  const some = ed.circuit.parts.length > 0;
  if (!emptyProg.hidden && handProgram() !== null) {
    emptyProg.dataset.some = 'hand';
    emptyProg.innerHTML = `<b>${esc(t('Ton programme est écrit en C++'))}</b><p>${esc(t('Le montage est fait d’après lui, et « Simuler » le joue dessus.'))}</p><div class="iv-row"><button class="primary" data-a="hand">${esc(t('Transformer en blocs'))}</button></div>`;
  } else if (!emptyProg.hidden && emptyProg.dataset.some !== String(some)) {
    emptyProg.dataset.some = String(some);
    emptyProg.innerHTML = `<b>${esc(some ? t('Glisse un bloc dans « répéter indéfiniment »') : t('Choisis d’abord tes composants'))}</b><p>${esc(some ? t('Les blocs de tes composants sont dans « Mon montage ».') : t('Chaque composant apporte ses propres blocs.'))}</p>
      <div class="iv-row"><button class="primary" data-a="${some ? 'mine' : 'parts'}">${esc(some ? t('Voir les blocs de mon montage') : t('Ajouter un composant'))}</button><button data-a="phrase">${esc(t('Dis-moi ce que tu veux'))}</button></div>`;
  }
  drawLayers();
  const box = byIdOpt('proj-insp');
  if (!box) return;
  box.hidden = !$('#inspector').hidden || !$('#block-insp').hidden;
  if (box.hidden) return;
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  const parts = ed.circuit.parts.filter((p) => p.type !== 'resistor' && p.type !== 'breadboard').length;
  const bad = analysis.issues.filter((i) => i.level === 'error').length;
  const blocks = !!(prog?.getInputTargetBlock('LOOP') || prog?.getInputTargetBlock('SETUP')) || codeOverride !== null || handProgram() !== null;
  const todo: [boolean, string, string][] = [
    [parts > 0, t('Ajouter un composant'), 'parts'],
    [parts > 0 && !bad, bad ? `${t('Corriger le câblage')} (${bad})` : t('Relier les fils'), 'wires'],
    [blocks, t('Assembler le programme'), 'blocks'],
    [went.simulated, t('Essayer en simulation'), 'sim'],
    [went.sent, t('Envoyer sur la carte'), 'send'],
  ];
  const next = todo.findIndex(([ok]) => !ok);
  const list = curStep !== 'simuler';
  const html = (!list ? '' : `<div class="pj-h">${esc(t('Ton projet'))}</div><ol class="pj">${todo.map(([ok, l, a], k) => `<li class="${ok ? 'ok' : k === next ? 'next' : ''}"><button data-go="${a}"><i>${ok ? icon('check', 12) : k + 1}</i><span>${esc(l)}</span></button></li>`).join('')}</ol>`) + `<p class="hint">${esc(t({ monter: 'Tire un fil d’une broche à une autre. Clique sur un composant ou un fil pour voir ses réglages ici.', programmer: 'Clique sur un bloc pour voir ses réglages ici. Pour en choisir plusieurs : Maj + glisser autour.', simuler: 'Clique sur les boutons du montage pour les essayer.', envoyer: '' }[curStep]))}</p>`;
  if (box.innerHTML !== html) box.innerHTML = html;
}
$('#proj-insp').addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-go]')?.dataset.go;
  if (a === 'parts') showParts();
  else if (a === 'wires') goStep('monter'), setPanel('checks', true);
  else if (a === 'blocks') goStep('programmer');
  else if (a === 'sim') $('#run').click();
  else if (a === 'send') goStep('envoyer');
});
new MutationObserver(() => {
  if (!$('#inspector').hidden && shownBlock) Blockly.common.setSelected(null as any), renderBlockInsp(null);
  refreshProject();
}).observe($('#inspector'), { attributes: true, attributeFilter: ['hidden'] });
ws.addChangeListener((e: any) => {
  if (e.isUiEvent) return;
  refreshProject();
  readSoon ||= window.setTimeout(() => ((readSoon = 0), drawReader(), drawCrumbs()), 250);
});

/* ---------------- « Calques »: all that the project is made of, one line each ---------------- */
let layersDrawn = '';
let planMap: ReturnType<typeof setupMap> | null = null;
function drawLayers() {
  const box = byIdOpt('layers');
  if (!box || box.querySelector('input')) return;
  const parts = [...ed.circuit.parts].reverse();
  const uses = new Map<string, number>();
  for (const b of ws.getAllBlocks(false)) for (const i of b.inputList) for (const f of i.fieldRow) if (/^PART/.test(f.name ?? '')) uses.set(String(f.getValue()), (uses.get(String(f.getValue())) ?? 0) + 1);
  const line = (k: string, id: string, ic: string, name: string, more: string, on: boolean) => `<li data-${k}="${esc(id)}" class="${on ? 'on' : ''}" tabindex="0">${icon(ic, 15)}<span>${esc(name)}</span><small>${esc(more)}</small></li>`;
  const kind = (p: CPart) => (screenKind(p) ? 'screen' : p.type === 'resistor' ? 'wire' : p.type === 'breadboard' ? 'bread' : /^(led|rgb|strip)$/.test(p.type) ? 'bulb' : /^(button|keypad)$/.test(p.type) ? 'press' : 'chip');
  const html = `<div class="ly-h">${esc(t('Montage'))}</div><ul class="ly-l">${parts.map((p) => line('part', p.id, kind(p), partLabel(ed.circuit, p), uses.get(p.id) ? `${uses.get(p.id)} ${t(uses.get(p.id)! > 1 ? 'blocs' : 'bloc')}` : '', ed.selection?.part === p.id)).join('')}<li class="base">${icon('board', 15)}<span>${esc(board.label)}</span><small>${ed.circuit.wires.length} ${esc(t(ed.circuit.wires.length > 1 ? 'fils' : 'fil'))}</small></li></ul>
`, plan = `<div class="ly-h">${esc(t('Programme'))}</div>${planHtml(ws, shownBlock)}`;
  const whole = curStep === 'programmer' ? plan + '<div class="ly-gap"></div>' + html : html + '<div class="ly-gap"></div>' + plan;
  if (layersDrawn !== whole) (box.innerHTML = whole), (layersDrawn = whole);
  planMap ??= setupMap(ws, box);
  planMap.refresh();
}
{
  const box = $('#layers');
  const pick = (li: HTMLElement | null) => {
    if (li?.dataset.part) {
      if (curStep === 'programmer') { // the first block that uses it
        const b = ws.getAllBlocks(true).find((x) => x.inputList.some((i) => i.fieldRow.some((f) => /^PART/.test(f.name ?? '') && f.getValue() === li.dataset.part)));
        if (b) return void ws.centerOnBlock(b.id);
        goStep('monter');
      }
      ed.select({ part: li.dataset.part });
      refreshProject();
    } else if (li?.dataset.block) {
      if (curStep !== 'programmer' && !runner) goStep('programmer');
      const b = ws.getBlockById(li.dataset.block), first = li.dataset.slot ? b?.getInputTargetBlock(li.dataset.slot) : b;
      for (let p = first?.getSurroundParent(); p; p = p.getSurroundParent()) if (p.isCollapsed()) p.setCollapsed(false); // a group inside a folded one
      if (first ?? b) showInPlan((first ?? b) as Blockly.BlockSvg);
    }
  };
  /** Its top left corner comes near the top left of the view: a long block is read from its start. */
  const showInPlan = (b: Blockly.BlockSvg) => {
    Blockly.common.setSelected(b);
    const at = b.getRelativeToSurfaceXY();
    ws.scroll(-at.x * ws.scale + 40, -at.y * ws.scale + 60);
  };
  box.addEventListener('click', (e) => {
    const f = (e.target as HTMLElement).closest<HTMLElement>('[data-fold], [data-foldall]');
    if (!f) return;
    e.stopImmediatePropagation();
    if (f.dataset.foldall) return foldAll(ws, f.dataset.foldall === '1');
    const b = ws.getBlockById(f.closest<HTMLElement>('li')!.dataset.block!);
    b?.setCollapsed(!b.isCollapsed());
  }, true);
  box.onclick = (e) => pick((e.target as HTMLElement).closest('li'));
  box.onkeydown = (e) => e.key === 'Enter' && !(e.target as HTMLElement).matches('input') && pick((e.target as HTMLElement).closest('li'));
  box.ondblclick = (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-part]'), p = li && ed.circuit.parts.find((x) => x.id === li.dataset.part);
    const g = (e.target as HTMLElement).closest<HTMLElement>('[data-group]'), gb = g && ws.getBlockById(g.dataset.block!);
    if (gb && !(e.target as HTMLElement).closest('button')) return askName(t('Nom du groupe'), gb.getFieldValue('NAME'), (v) => v.trim() && gb.setFieldValue(v.trim(), 'NAME'));
    if (!p || runner) return;
    const span = li.querySelector('span')!, input = document.createElement('input');
    input.value = p.name ?? '';
    input.maxLength = 24;
    input.placeholder = span.textContent!;
    span.replaceWith(input);
    input.focus();
    let end = false;
    const done = (keep: boolean) => {
      if (end) return;
      end = true;
      input.remove();
      if (keep && (p.name ?? '') !== input.value.trim()) {
        p.name = input.value.trim() || undefined;
        ed.refresh();
        ed.onChange();
        ed.select({ part: p.id });
      }
      layersDrawn = '';
      drawLayers();
    };
    input.onblur = () => done(true);
    input.onkeydown = (k) => (k.stopPropagation(), k.key === 'Enter' ? done(true) : k.key === 'Escape' && done(false));
  };
}

/* ---------------- Workspaces: the choice at the top right ---------------- */
{
  const b = document.createElement('button');
  b.id = 'space-open';
  document.querySelector('.tb-right')!.prepend(b);
  const name = () => (b.innerHTML = icon('split', 15) + `<span>${esc(t(panels.space().name))}</span> <span class="caret">▾</span>`);
  b.title = t('Espace de travail : range les panneaux pour ce que tu fais');
  const use = (id: string) => {
    panels.setSpace(id);
    name();
    const s = panels.space();
    if (s.step && s.step !== curStep && !runner) goStep(s.step);
    setDock();
    settle();
    if (id === 'ecran') {
      const p = ed.circuit.parts.find((x) => x.id === ed.selection?.part && screenKind(x)) ?? ed.circuit.parts.find((x) => screenKind(x));
      if (p && !runner) writeOnScreen(p);
      else if (!p) goStep('monter'), showParts(), setStatus(t('Ajoute un écran : l’espace « Écran » ouvre son studio'), 'ok');
    }
  };
  spaceItems = () => [
    ...panels.spaces().map((s) => ({ label: s.name, check: () => panels.space().id === s.id, run: () => use(s.id) })), '-',
    { label: 'Enregistrer cet espace…', run: () => setTimeout(panels.saveSpace, 0) }, { label: 'Réinitialiser l’espace de travail', run: () => (panels.reset(), setDock(null)) },
    ...(panels.space().mine ? [{ label: 'Supprimer cet espace', run: () => (panels.removeSpace(), name()) }] : []),
  ];
  b.onclick = () => popMenu(spaceItems(), b.getBoundingClientRect().left, b.getBoundingClientRect().bottom + 2);
  spaceName = name;
  name();
}

/* ---------------- « Envoyer »: everything about the real board on one page ---------------- */
let fixList: ReturnType<typeof repairs>['all'] = [];
/** The checks before sending: each problem on its line, with the button that solves it. */
function checksHtml(checks: ReturnType<typeof preUploadChecks>) {
  const r = repairs();
  fixList = r.all;
  const FIX: Record<string, string> = { supply: 'Ajouter une alimentation', wires: 'Un fil à la fois' };
  return `${r.auto.length > 1 ? `<button class="sp-all primary" data-fixall>${icon('tools', 15)}<span>${esc(t('Tout réparer'))} (${r.auto.length})</span></button>` : ''}
    <ul class="sp-checks">${checks.map((c, i) => {
      const own = i < 2 ? fixList.map((x, k) => ({ x, k })).filter(({ x }) => (i === 0) === analysis.issues.some((y) => y.text === x.text)) : [];
      return `<li class="${c.ok ? 'ok' : 'bad'}">${icon(c.ok ? 'check' : 'warn', 15)}<span>${esc(own.length ? `${t(i ? 'Blocs' : 'Montage')} : ${own.length} ${t('à regarder')}` : c.text)}</span>${c.fix && FIX[c.fix] ? `<button data-fix="${c.fix}">${esc(t(FIX[c.fix]))}</button>` : ''}</li>`
        + own.slice(0, 8).map(({ x, k }) => `<li class="sub${x.bad ? ' bad' : ''}"><span>${esc(x.text)}</span>${x.fixes.map((f, n) => `<button data-repair="${k}.${n}" class="${n ? '' : 'primary'}">${esc(t(f.label))}</button>`).join('')}<button data-see="${k}">${esc(t('Voir'))}</button></li>`).join('');
    }).join('')}</ul>`;
}
/** A click in this list. */
function checksClick(el: HTMLElement, again: () => void): boolean {
  const b = el.closest<HTMLElement>('[data-repair],[data-see],[data-fixall],[data-fix]');
  if (!b) return false;
  const d = b.dataset;
  const drawn = () => (runChecks(), runBlockLint(), refreshCode(), again());
  if (d.see) fixList[Number(d.see)]?.go();
  else if (d.fixall !== undefined) {
    const n = repairAll().length, left = repairs().all.length;
    drawn();
    setStatus(left ? `${n} ${t('réparation(s) faite(s)')}. ${left} ${t('problème(s) à voir toi-même')}.` : `${t('Tout est réparé')} (${t('Ctrl+Z pour annuler')})`, left ? 'busy' : 'ok');
  } else if (d.repair) {
    const [k, n] = d.repair.split('.').map(Number);
    if (runner) stopSim();
    fixList[k]?.fixes[n]?.run();
    drawn();
    setStatus(t('Réparé (Ctrl+Z pour annuler)'), 'ok');
  } else if (d.fix === 'supply') addSupply(), drawn();
  else if (d.fix === 'wires') wireByWire(again);
  return true;
}
/** « Un fil à la fois » */
const PRINTED: Partial<Record<BoardId, (n: string) => string>> = { esp8266: (n) => n };
function wireByWire(after: () => void = () => {}) {
  const todo = (): Todo[] => {
    const { plug, unplug } = wiringChanges(), c = ed.circuit;
    const make = (kind: 'plug' | 'unplug') => (x: { k: string; a: string; b: string; refs: string[] }): Todo => ({ kind, k: x.k, refs: x.refs, names: [x.a, x.b], wire: c.wires.find((w) => wireKey(w) === x.k) });
    return inOrder(c, unplug.map(make('unplug')), plug.map(make('plug')));
  };
  openWires({
    ed, todo,
    end: (ref) => endOf(ed.circuit, ref, { label: (p) => partLabel(ed.circuit, p), board: board.label, printed: (pin) => { // the board's own name for this pin
      const bare = pin.replace(/\.\d+$/, (m) => (/^(GND|5V|3V3)/.test(pin) ? '' : m)), n = pinNumber(bare);
      return { pin: PRINTED[board.id]?.(bare) ?? (/^D\d+$/.test(bare) && onEsp() ? bare.slice(1) : bare), also: n !== null && [board.sda, board.scl].includes(n) ? (n === board.sda ? 'SDA' : 'SCL') : undefined };
    } }),
    done: (x) => {
      wiredRef = wiredRef ?? [];
      if (x.kind === 'unplug') wiredRef = wiredRef.filter((r) => r.k !== x.k);
      else wiredRef.push({ k: x.k, a: x.names[0], b: x.names[1] });
      scheduleSave();
    },
    finished: () => (wiredRef && renderWiringPage(), after()),
  });
}
function renderSendPage() {
  const page = $('#send-page');
  const up = $('#upload'), write = $('#write');
  $('#cmd-stash').append(up, write); // kept while the page is drawn again
  const checks = preUploadChecks();
  const bad = checks.filter((c) => !c.ok).length;
  const board_ = ($('#board') as HTMLSelectElement).selectedOptions[0]?.textContent ?? '';
  const tool = (id: string, ic: string, title: string, text: string) => `<button class="sp-tool" data-do="${id}">${icon(ic, 18)}<span><b>${esc(t(title))}</b><small>${esc(t(text))}</small></span></button>`;
  page.innerHTML = `<div class="sp-in">
    <section class="sp-main">
      <h1>${esc(t('Envoyer sur la carte'))}</h1>
      <ol class="sp-how"><li>${esc(t('Branche la carte à l’ordinateur avec le câble USB.'))}</li><li>${esc(t('Vérifie que c’est bien une carte'))} <b>${esc(board_)}</b>. ${esc(t('Sinon, change-la en haut à gauche.'))}</li><li>${esc(t('Clique sur le bouton : le programme part sur la carte.'))}</li></ol>
      <div class="sp-go"></div>
      <div class="sp-quick"></div>
    </section>
    <section class="sp-card"><h2>${esc(t('Avant d’envoyer'))} <span class="${bad ? 'bad' : 'good'}">${bad ? `${bad} ${t('à regarder')}` : t('tout est prêt')}</span></h2>
      ${checksHtml(checks)}</section>
    <section class="sp-card"><h2>${esc(t('Si ça ne marche pas'))}</h2><div class="sp-tools">
      ${tool('board-check', 'usb', 'Chercher ma carte', 'Trouve la carte branchée et les problèmes de connexion')}
      ${tool('board-test', 'test', 'Tester ma carte', 'Essaie chaque composant un par un')}
      ${tool('screen-fix', 'screen', 'Mon écran reste vide', 'Cherche son adresse et vérifie ses fils')}
      ${tool('part-fix', 'tools', 'Un composant ne marche pas', 'Trouve le fil échangé ou le mauvais réglage')}
      ${tool('board-live', 'usb', 'Carte en direct', 'Ses variables, tes réglages, et où elle s’est bloquée')}
      ${tool('board-mirror', 'screen', 'Voir le vrai écran', 'En direct, à côté de la simulation')}
      ${tool('screen-speed', 'play', 'Écran plus fluide', 'Images par seconde, et envoi plus rapide')}
      ${tool('calibrate', 'gear', 'Régler les capteurs', 'Mesure les vrais capteurs et corrige les blocs')}
      ${tool('board-compare', 'split', 'Comparer avec la simulation', 'Trouve un fil mal branché')}
      ${tool('update-check', 'sync', 'Chercher une mise à jour', 'De l’extension Arduino IDE ++')}
    </div></section></div>`;
  const go = page.querySelector('.sp-go')!;
  go.append(up);
  if (onEsp()) {
    const w = document.createElement('button');
    w.innerHTML = icon('wifi', 16) + `<span>${esc(t('Téléverser par Wi-Fi'))}</span>`;
    w.onclick = () => wifiUploadDialog();
    go.append(w);
  }
  const ide = document.createElement('button');
  ide.id = 'upload-ide';
  ide.title = t('Écrit le programme dans le sketch, puis l’Arduino IDE compile et envoie');
  ide.textContent = t('Téléverser avec l’IDE');
  ide.onclick = () => ((went.sent = true), ideUpload());
  if (STUDIO) go.append(write);
  else go.append(ide, write);
  drawQuick();
  setTimeout(quickPrepare, 0);
  page.onclick = (e) => {
    const el = e.target as HTMLElement;
    const id = el.closest<HTMLElement>('[data-do]')?.dataset.do;
    if (id) return byIdOpt(id)?.click();
    checksClick(el, () => curStep === 'envoyer' && renderSendPage());
  };
}
$('#board').addEventListener('change', () => setTimeout(() => (drawPlugged(), curStep === 'envoyer' && renderSendPage()), 50));
{
  let saved: Step = 'monter';
  try {
    saved = (localStorage.getItem('blocs-step') as Step) ?? 'monter';
  } catch {
    /* default */
  }
  document.body.dataset.tab = 'sim';
  goStep(STEPS.some(([v]) => v === saved) && saved !== 'simuler' ? saved : 'monter');
}
window.addEventListener('resize', () => setDock());
{
  // the montage always fits its place: window resized, bar of the simulation shown…
  let w = 0, h = 0;
  new ResizeObserver(([e]) => {
    const r = e.contentRect;
    if (r.width < 40 || r.height < 40 || (Math.abs(r.width - w) < 8 && Math.abs(r.height - h) < 8)) return;
    (w = r.width), (h = r.height);
    ed.fit();
  }).observe($('#stage'));
}

/* ---------------- Edit windows, Photoshop-like: tools in a column beside the canvas ---------------- */
function photoshopify(dlg: HTMLElement) {
  const loose = Array.from(dlg.querySelectorAll<HTMLElement>('[data-tool]')).filter((b) => !b.closest('.ps-tools'));
  if (!loose.length) return;
  // the main canvas: the biggest one of the window
  const canvases = Array.from(dlg.querySelectorAll<HTMLCanvasElement>('canvas')).filter((c) => !c.closest('.ps-tools'));
  const cv = canvases.sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (!cv?.parentElement) return;
  let row = cv.closest<HTMLElement>('.ps-row');
  if (!row) {
    row = document.createElement('div');
    row.className = 'ps-row';
    const stage = document.createElement('div');
    stage.className = 'ps-stage';
    cv.parentElement.insertBefore(row, cv);
    stage.appendChild(cv);
    row.appendChild(stage);
  }
  let col = row.querySelector<HTMLElement>(':scope > .ps-tools');
  if (!col) {
    col = document.createElement('div');
    col.className = 'ps-tools';
    row.insertBefore(col, row.firstChild);
  }
  for (const b of loose) {
    const text = b.textContent?.trim() ?? '';
    const ic = Array.from(text)[0] ?? '•';
    if (!b.title) b.title = text.replace(/^\S+\s*/, '');
    else if (!b.title.startsWith(text.replace(/^\S+\s*/, ''))) b.title = text.replace(/^\S+\s*/, '') + ' — ' + b.title;
    b.dataset.label = text.replace(/^\S+\s*/, '');
    b.textContent = ic;
    col.appendChild(b);
  }
}
{
  const watched = new WeakSet<HTMLElement>();
  const watch = (el: HTMLElement) => {
    if (watched.has(el)) return;
    watched.add(el);
    let queued = false;
    const run = () => {
      queued = false;
      photoshopify(el);
    };
    new MutationObserver(() => {
      if (!queued) (queued = true), queueMicrotask(run);
    }).observe(el, { childList: true, subtree: true });
    run();
  };
  new MutationObserver(() => {
    for (const id of ['drawings', 'sprite-dlg', 'lcd-dlg']) {
      const el = document.getElementById(id);
      if (el) watch(el);
    }
  }).observe(document.body, { childList: true });
}

/* ---------------- Status bar ---------------- */
let lastFlash = '';
/** Memory of the board: flash (program), RAM (variables + stack). From the compiler, and the stack measured during the simulation. */
const mem = { flash: 0, flashMax: 32256, ram: -1, ramMax: 2048, stackPeak: 0 };
const RAM_END: Record<string, number> = { uno: 0x8ff, nano: 0x8ff, mega: 0x21ff };
function flashUse(hex: string, sizes?: { flash: number[] | null; ram: number[] | null }) {
  // bytes of program in the Intel HEX file, against the flash memory of the board
  let n = 0;
  for (const line of hex.split(/\r?\n/)) if (line.startsWith(':') && line.slice(7, 9) === '00') n += parseInt(line.slice(1, 3), 16);
  const max: Record<string, number> = { uno: 32256, nano: 30720, mega: 253952, megapro: 253952, esp32: 1310720 };
  mem.flash = sizes?.flash?.[0] ?? n;
  mem.flashMax = sizes?.flash?.[1] ?? max[board.id] ?? 32256;
  mem.ram = sizes?.ram?.[0] ?? -1;
  mem.ramMax = sizes?.ram?.[1] ?? (megaChip() ? 8192 : 2048);
  mem.stackPeak = 0;
  memText();
}
/** The size on the real ESP32: measured by the compiler when it was asked for this same program, estimated otherwise. */
let espReal: { code: string; flash: number; ram: number } | null = null, espAsk: { code: string; error?: string } | null = null;
function espMemory() {
  const code = lastCode, e = estimateEsp(code), real = espReal?.code === code ? espReal : null;
  const flash = real?.flash ?? e.flash, part = espPartition(code, flash);
  return { code, flash, ram: real?.ram ?? e.ram, parts: e.parts, real: !!real, part, pc: Math.round((flash * 100) / part.max), rampc: Math.round(((real?.ram ?? e.ram) * 100) / espRam()) };
}
function espMemText() {
  const m = espMemory();
  lastFlash = `${m.real ? '' : '≈ '}Flash ${m.pc} % · RAM ${m.rampc} %`;
}
function espMemoryDialog() {
  document.getElementById('mem-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'mem-dlg';
  const m = espMemory(), ko = (n: number) => (n >= 1e6 ? (n / 1048576).toFixed(2).replace('.', ',') + ' Mo' : Math.round(n / 1024) + ' ko');
  const bar = (n: number, max: number, c: string) => `<div class="mem-bar"><i style="width:${Math.min(100, (n * 100) / max)}%;background:${c}"></i></div>`;
  const busy = espAsk && !espAsk.error, wait = m.pc > 98;
  box.innerHTML = `<div class="dr-panel" style="width:min(520px,94vw)"><div class="dr-head"><b>🧠 ${esc(t('Mémoire de la carte'))}</b><span class="dr-hint">${esc(board.label)}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div><b>Flash</b> (${esc(t('le programme'))}) : ${m.real ? '' : '≈ '}${ko(m.flash)} / ${ko(m.part.max)} — <b>${m.pc} %</b></div>${bar(m.flash, m.part.max, m.pc > 90 ? '#e5484d' : '#378ef0')}
    <div><b>RAM</b> (${esc(t('au démarrage'))}) : ${m.real ? '' : '≈ '}${ko(m.ram)} / ${Math.round(espRam() / 1024)} ko — <b>${m.rampc} %</b></div>${bar(m.ram, espRam(), '#2fb67c')}
    <div class="${wait ? 'warn' : 'hint'}">${esc(wait ? t('Trop gros pour la carte : enlève le Bluetooth ou le téléversement par Wi-Fi.') : m.real ? t('Mesuré par le vrai compilateur de l’ESP32.') : t('Estimation. Le vrai compilateur donne la taille exacte.'))}</div>
    ${m.part.id === 'default' ? '' : `<div class="hint">${esc(t('Le programme dépasse la place normale : Arduino IDE ++ en réserve plus au téléversement. Dans l’Arduino IDE, choisis'))} : ${esc(t('Outils'))} › Partition Scheme › <b>${esc(m.part.menu)}</b></div>`}
    <div class="section-head">${esc(t('Ce qui prend de la place'))}</div>${[...m.parts].sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="mem-row"><span>${esc(t(n))}</span><b>≈ ${ko(v)}</b></div>`).join('')}
    <div class="insp-row"><button data-a="real" class="primary"${busy || m.real ? ' disabled' : ''}>📏 ${esc(busy ? t('Mesure en cours… (1 à 3 minutes la première fois)') : t('Mesurer exactement'))}</button></div>${espAsk?.error ? `<div class="warn">${esc(espAsk.error)}</div>` : ''}</div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (e.target === box || a === 'close') box.remove();
    if (a === 'real') {
      espAsk = { code: m.code };
      vscode.postMessage({ type: 'realSize', code: m.code, fqbn: board.fqbn });
      espMemoryDialog();
    }
  };
}
function memText() {
  if (onEsp()) return espMemText(); // the simulated chip has another memory than the ESP32
  const pc = (a: number, b: number) => Math.round((a * 100) / b);
  const used = mem.ram >= 0 ? mem.ram + mem.stackPeak : mem.stackPeak;
  lastFlash = `Flash ${pc(mem.flash, mem.flashMax)} %` + (mem.ram >= 0 || mem.stackPeak ? ` · RAM ${pc(used, mem.ramMax)} %` : '');
}
/** The memory window: two gauges and what to do when it is full. */
const WEIGHT_KIND: Record<Weight['kind'], [string, string]> = {
  dessins: ['🖼 Dessin', 'dessins'], sprites: ['👾 Sprite', 'sprites'], polices: ['🔤 Police', 'polices'], musiques: ['🎵 Mélodie', 'mélodies'], textes: ['💬 Textes du programme (aussi copiés en RAM)', 'textes'], tableaux: ['▦ Tableau', 'tableaux'],
};
/** The program as it would be with and without the lighter way. */
function bothCodes(): [string, string] {
  const was = state.light;
  try {
    return [false, true].map((on) => ((state.light = on), generateBlocks())) as [string, string];
  } finally {
    state.light = was;
  }
}
function memoryDialog(tooBig = false) {
  if (onEsp() && !tooBig) return espMemoryDialog();
  document.getElementById('mem-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'mem-dlg';
  const pc = (a: number, b: number) => Math.min(100, Math.round((a * 100) / b));
  const bar = (parts: [number, string, string][], max: number) => `<div class="mem-bar">${parts.map(([v, c, ti]) => `<i style="width:${pc(v, max)}%;background:${c}" title="${esc(ti)}"></i>`).join('')}</div>`;
  const kb = (n: number) => (n >= 2048 ? (n / 1024).toFixed(1).replace('.', ',') + ' ko' : n + ' octets');
  const fp = pc(mem.flash, mem.flashMax);
  const ram = Math.max(0, mem.ram), rp = pc(ram + mem.stackPeak, mem.ramMax);
  const tips: string[] = [];
  if (fp > 85) tips.push(t('Le programme est presque trop gros : enlève des dessins, des sprites ou des polices que tu n’utilises pas, ou prends une carte Mega.'));
  if (rp > 75) tips.push(t('La RAM est presque pleine : la carte peut redémarrer toute seule ou faire n’importe quoi. Raccourcis les textes, les listes et les tableaux, et évite les gros sprites sur l’écran OLED (il prend déjà 1 ko de RAM).'));
  if (rp > 50 && ed.circuit.parts.some((p) => p.type === 'oled')) tips.push(t('L’écran OLED peut garder son image en RAM : jusqu’à 1 ko sur les 2 ko de l’Uno.'));
  if (tooBig) tips.splice(0, 9, t('Le programme est trop gros pour la carte : allège-le ci-dessous, enlève des dessins, ou prends une carte Mega.'));
  if (!tips.length) tips.push(t('Tout va bien : il reste de la place.'));
  const [plain, light] = codeOverride === null ? bothCodes() : [codeOverride, codeOverride];
  const now = weigh(state.light ? light : plain);
  const sum = (w: Weight[], f = (_: Weight) => true) => w.filter(f).reduce((a, x) => a + x.bytes, 0);
  const inRam = (code: string) => sum(weigh(code.replace(/F\("(?:[^"\\\n]|\\.)*"\)/g, '')), (x) => x.kind === 'textes');
  const gainF = sum(weigh(plain)) - sum(weigh(light)), gainR = inRam(plain) - inRam(light);
  const top = Math.max(1, now[0]?.bytes ?? 1);
  box.innerHTML = `<div class="dr-panel" style="width:min(520px,94vw)"><div class="dr-head"><b>🧠 ${esc(t('Mémoire de la carte'))}</b><span class="dr-hint">${esc(board.label ?? board.id)}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${mem.flash ? `<div><b>Flash</b> (${esc(t('le programme'))}) : ${kb(mem.flash)} / ${kb(mem.flashMax)} — <b>${fp} %</b></div>${bar([[mem.flash, fp > 85 ? '#e5484d' : '#378ef0', 'programme']], mem.flashMax)}
    <div><b>RAM</b> (${esc(t('les variables pendant que ça tourne'))}) : ${mem.ram >= 0 ? `${kb(ram)} ${esc(t('de variables'))} + ` : ''}${kb(mem.stackPeak)} ${esc(t('de pile au plus haut'))}${runner ? ' (' + esc(t('mesuré en direct')) + ')' : ''} / ${kb(mem.ramMax)} — <b>${rp} %</b></div>
    ${bar([[ram, '#8e6cef', 'variables'], [mem.stackPeak, rp > 75 ? '#e5484d' : '#2fb67c', 'pile']], mem.ramMax)}
    <div class="mem-leg"><span><i style="background:#8e6cef"></i>${esc(t('variables (textes, listes, écran…)'))}</span><span><i style="background:#2fb67c"></i>${esc(t('pile : les fonctions en cours'))}</span></div>
    ${tips.map((x) => `<div class="${rp > 75 || fp > 85 ? 'warn' : 'hint'}">${esc(x)}</div>`).join('')}` : `<div class="${tooBig ? 'warn' : 'hint'}">${esc(tooBig ? tips[0] : t('Lance une simulation pour mesurer la mémoire.'))}</div>`}
    ${now.length ? `<div class="section-head">${esc(t('Ce qui prend de la place'))}</div>${now.slice(0, 8).map((w) => `<div class="mem-row"><span>${esc(t(WEIGHT_KIND[w.kind][0]))}${w.name ? ` « ${esc(w.name)} »` : ''}</span><i style="width:${Math.max(1, (w.bytes * 120) / top)}px"></i><b>${kb(w.bytes)}</b></div>`).join('')}<p class="hint">${esc(t('Le reste, ce sont les blocs et les bibliothèques des composants.'))}</p>` : ''}
    ${codeOverride !== null ? '' : state.light
      ? `<div class="insp-row"><b>✓ ${esc(t('Programme allégé'))}</b><span class="dr-hint">${esc(memGain(gainF, gainR))}</span><button data-a="light">${esc(t('Revenir au programme normal'))}</button></div>`
      : gainF > 50 || gainR > 20 ? `<div class="insp-row"><button data-a="light" class="primary">🪶 ${esc(t('Alléger le programme'))}</button><span class="dr-hint">${esc(memGain(gainF, gainR))}</span></div><p class="hint">${esc(t('Dessins compressés, lettres inutilisées des polices enlevées, textes laissés en mémoire flash. Rien ne change à l’écran.'))}</p>`
      : `<p class="hint">${esc(t('Le programme est déjà léger : il n’y a rien à réduire automatiquement.'))}</p>`}</div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (e.target === box || a === 'close') box.remove();
    if (a === 'light') {
      state.light = !state.light;
      refreshCode();
      scheduleSave();
      memoryDialog();
      setStatus(t(state.light ? 'Programme allégé : relance la simulation pour mesurer la mémoire' : 'Programme normal : relance la simulation pour mesurer la mémoire'), 'ok');
    }
  };
}
const memGain = (flash: number, ram: number) => [flash > 0 ? `${t('environ')} ${Math.round(flash / 100) * 100 || flash} ${t('octets de programme en moins')}` : '', ram > 0 ? `${ram} ${t('octets de RAM en moins')}` : ''].filter(Boolean).join(', ');
function updateStatusBar() {
  if (onEsp()) espMemText();
  const sel = document.getElementById('board') as HTMLSelectElement | null;
  const set = (id: string, html: string) => {
    const el = document.getElementById(id);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  set('sb-board', icon('board', 13) + esc(sel?.selectedOptions[0]?.textContent ?? ''));
  set('sb-mem', lastFlash ? icon('chip', 13) + esc(lastFlash) : '');
  set('sb-zoom', icon('zoom', 13) + Math.round(ed.zoomLevel * 100) + ' %');
  const st = runner ? (runner.paused ? `⏸ ${t('Pause')}` : `<span class="sb-dot"></span>${t('Simulation')} ×${String(simSpeed).replace('.', ',')}${runner.realSpeed < simSpeed * 0.9 ? ` <span class="sb-slow" title="${esc(t('L’ordinateur n’arrive pas à suivre : la simulation va moins vite que demandé'))}">(${t('réel')} ×${runner.realSpeed.toFixed(1).replace('.', ',')})</span>` : ''}`) : t('Arrêtée');
  set('sb-sim', st);
  const n = analysis.issues.filter((i) => i.level === 'error' || i.level === 'warn').length + blockIssues.length;
  set('sb-issues', n ? icon('warn', 13) + n : icon('check', 13) + '0');
  document.getElementById('sb-issues')?.classList.toggle('bad', n > 0);
  panels.badges();
}
setInterval(updateStatusBar, 400);

/* ---------------- The C++ code next to the blocks ---------------- */
{
  const code = $('#code');
  const home = code.parentElement!;
  const after = code.nextSibling;
  const pane = $('#code-pane');
  const setSplit = (on: boolean) => {
    pane.hidden = !on;
    if (on) pane.appendChild(code);
    else home.insertBefore(code, after);
    $('#split-code').classList.toggle('on', on);
    try {
      localStorage.setItem('blocs-split', on ? '1' : '');
    } catch {
      /* no storage: the choice is only for now */
    }
    requestAnimationFrame(() => Blockly.svgResize(ws));
    highlightBlock(selectedBlock);
  };
  $('#split-code').onclick = () => setSplit(pane.hidden);
  $('#code-pane-close').onclick = () => setSplit(false);
  let saved = '';
  try {
    saved = localStorage.getItem('blocs-split') ?? '';
  } catch {
    /* ignore */
  }
  if (saved) setSplit(true);
}

/* ---------------- Keyboard shortcuts everywhere ----------------
 * Inside the Arduino IDE, the IDE can take Ctrl+C, Ctrl+Z… before the page sees them:
 * they are caught here first (capture) and sent where the user is working. */
let blockClip: any = null;
const textField = (el: Element | null) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);
window.addEventListener(
  'keydown',
  (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const target = e.target as HTMLElement;
    const stop = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    // a text being typed: the usual editing keys, done here so that they work even when the IDE keeps them
    if (textField(target) && mod && !e.altKey) {
      const el = target as HTMLInputElement;
      if (target.tagName === 'SELECT' || !('selectionStart' in el) || el.selectionStart === null) return;
      if (key === 'a') return stop(), el.select();
      if (key === 'z' || key === 'y') return stop(), document.execCommand(key === 'y' || e.shiftKey ? 'redo' : 'undo');
      const sel = el.value.slice(el.selectionStart!, el.selectionEnd!);
      if ((key === 'c' || key === 'x') && sel) {
        stop();
        navigator.clipboard?.writeText(sel).catch(() => document.execCommand('copy'));
        if (key === 'x') el.setRangeText('', el.selectionStart!, el.selectionEnd!, 'end'), el.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (key === 'v' && navigator.clipboard?.readText) {
        stop();
        navigator.clipboard
          .readText()
          .then((t) => {
            el.setRangeText(t, el.selectionStart!, el.selectionEnd!, 'end');
            el.dispatchEvent(new Event('input', { bubbles: true }));
          })
          .catch(() => document.execCommand('paste'));
      }
      return;
    }
    if (textField(target)) return;
    // shortcuts of the whole window
    if (e.key === 'F5' || (mod && e.key === 'Enter')) return stop(), (runner ? $('#stop') : $('#run')).click();
    if (mod && key === 's') return stop(), void saveDoc();
    if (mod && key === 'u') return stop(), $('#upload').click();
    if (mod && key === 'e') return stop(), $('#split-code').click();
    if (mod && key === 'f' && !document.getElementById('drawings')) return stop(), e.shiftKey ? searchBlocks() : focusBlockSearch();
    if (mod && key === 'h') return stop(), openReplace(multi.ids());
    if (e.key === 'F1') return stop(), toggleShortcuts();
    // the blocks: where the mouse or the selection is
    const inBlocks = target.closest('#blockly') || (target === document.body && Blockly.common.getSelected());
    if (!inBlocks || document.querySelector('#drawings, #sprite-dlg, #menu-dlg, #page-dlg, #lcd-dlg')) return;
    const sel = Blockly.common.getSelected() as any;
    if (mod && (key === 'z' || key === 'y')) return stop(), undoAll(key === 'y' || e.shiftKey);
    if (mod && (key === 'c' || key === 'x') && sel?.toCopyData) {
      stop();
      blockClip = sel.toCopyData();
      if (key === 'x' && sel.isDeletable?.()) sel.checkAndDelete?.();
      return;
    }
    if (mod && key === 'v' && blockClip) return stop(), void Blockly.clipboard.paste(blockClip, ws);
    if (mod && key === 'd' && sel?.toCopyData) {
      stop();
      const data = sel.toCopyData();
      if (data) Blockly.clipboard.paste(data, ws);
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel?.isDeletable?.()) return stop(), sel.checkAndDelete?.();
  },
  true,
);
/** Ctrl+F: find a block by its words (a small bar, as the IDE has no prompt box), Enter for the next one. */
/* ---------------- Search in the list of blocks ----------------
 * A box at the top of the block categories: the blocks whose text matches appear in the side panel, to drag. */
const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let blockIndex: { item: any; label: string; cat: string; text: string; words: string[]; mine: boolean }[] | null = null;
function buildBlockIndex() {
  const out: NonNullable<typeof blockIndex> = [];
  const hw = new Blockly.Workspace();
  const seen = new Set<string>();
  const add = (item: any, cat: string) => {
    if (item?.kind !== 'block' && !item?.type) return;
    const key = JSON.stringify(item);
    if (seen.has(key)) return;
    seen.add(key);
    try {
      const b = Blockly.serialization.blocks.append(item.kind ? { ...item, kind: undefined } : item, hw, { recordUndo: true });
      const text = ' ' + fold(`${b.toString()} ${cat} ${b.tooltip ?? ''}`).replace(/[^a-z0-9]+/g, ' ');
      out.push({ item: { kind: 'block', ...item }, label: b.toString(90).replace(/\?/g, '…'), cat, text, words: [...new Set(text.split(' ').filter((w) => w.length >= 3))], mine: cat === t('Mon montage') || cat === 'Mon montage' });
    } catch {
      /* a block that needs the circuit: skipped */
    }
  };
  const walk = (items: any[], cat: string) => {
    for (const it of items ?? []) {
      if (it.kind === 'category') {
        const name = it.name ?? '';
        if (it.custom) {
          const cb = ws.getToolboxCategoryCallback(it.custom);
          const list = cb ? (cb(ws) as any[]) : [];
          for (const x of list ?? []) if (x.kind === 'block' || x.type) add(x.kind ? x : { kind: 'block', ...x }, name);
        } else walk(it.contents, name);
      } else add(it, cat);
    }
  };
  walk((toolbox as any).contents, '');
  hw.dispose();
  return out;
}
/** Words people type → words found in the blocks. */
const SEARCH_SYN: Record<string, string[]> = {
  lampe: ['led', 'lumiere', 'allumer'], lumiere: ['led', 'luminosite', 'allumer'], ampoule: ['led', 'relais'],
  son: ['buzzer', 'note', 'melodie', 'jouer'], sonner: ['buzzer', 'note', 'jouer'], bruit: ['son', 'buzzer'], musique: ['melodie', 'note', 'buzzer'], bip: ['buzzer', 'note'],
  seconde: ['attendre', 'millisecondes', 'temps'], secondes: ['attendre', 'millisecondes', 'temps'], minute: ['temps', 'horloge'], demarrer: ['demarrage', 'debut'],
  pause: ['attendre'], attente: ['attendre'], delai: ['attendre'], temps: ['attendre', 'millisecondes', 'chrono'], chrono: ['millisecondes', 'chronometre'],
  ecran: ['lcd', 'oled', 'tft', 'ecrire', 'afficher'], afficheur: ['lcd', 'oled', 'ecran', 'chiffre'], affiche: ['ecrire', 'afficher'], texte: ['ecrire', 'texte'],
  moteur: ['servo', 'tourner', 'moteur'], tourner: ['servo', 'moteur'], porte: ['servo'],
  boucle: ['repeter', 'tant', 'compter'], repete: ['repeter'], toujours: ['repeter', 'indefiniment'],
  condition: ['si', 'sinon', 'comparer'], test: ['si'], egal: ['comparer', 'egal'],
  nombre: ['valeur', 'nombre', 'calcul'], hasard: ['aleatoire'], aleatoire: ['hasard'],
  appui: ['bouton', 'appuye'], appuyer: ['bouton', 'appuye'], interrupteur: ['bouton'],
  capteur: ['mesuree', 'mesure', 'detecte'], mesure: ['mesuree'], chaud: ['temperature'], froid: ['temperature'], noir: ['lumiere'],
  couleur: ['rgb', 'rouge', 'vert', 'bleu'], variable: ['definir', 'variable'], liste: ['liste'], ordinateur: ['serie', 'moniteur'], pc: ['serie', 'moniteur'],
};
/** Words that are almost the same (one letter missing, wrong or swapped; two for long words). */
function nearWord(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 2 || a.length < 4) return false;
  const max = a.length >= 7 ? 2 : 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...cur) > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}
let searchFix = '';
function scoreBlock(entry: { text: string; words: string[]; mine: boolean }, words: string[]): number {
  let score = entry.mine ? 2 : 0;
  for (const w of words) {
    let best = 0;
    if (entry.text.includes(' ' + w)) best = 4;
    else if ((SEARCH_SYN[w] ?? []).some((x) => entry.text.includes(' ' + x))) best = 3;
    else {
      const near = entry.words.find((x) => nearWord(w, x) || (x.length > w.length && nearWord(w, x.slice(0, w.length))));
      if (near) (best = 2), (searchFix ||= near);
    }
    if (!best) return 0;
    score += best;
  }
  return score;
}
/** The blocks of the shelves for these words, best first; all of them without words. */
function shelf(q: string) {
  const words = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
  blockIndex ??= buildBlockIndex();
  return words.length ? blockIndex.map((x) => ({ x, s: scoreBlock(x, words) })).filter((h) => h.s > 0).sort((a, b) => b.s - a.s).map((h) => h.x) : blockIndex;
}
function showBlockSearch(q: string) {
  const tb = ws.getToolbox() as Blockly.Toolbox | null;
  const flyout = tb?.getFlyout();
  if (!tb || !flyout) return;
  const words = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) {
    flyout.hide();
    return;
  }
  blockIndex ??= buildBlockIndex();
  searchFix = '';
  const hits = blockIndex.map((x) => ({ x, s: scoreBlock(x, words) })).filter((h) => h.s > 0).sort((a, b) => b.s - a.s).slice(0, 40);
  tb.clearSelection();
  if (!hits.length) {
    flyout.show([{ kind: 'label', text: t('Aucun bloc ne correspond') }]);
    return;
  }
  flyout.show([...(searchFix && !blockIndex.some((x) => words.every((w) => x.text.includes(' ' + w))) ? [{ kind: 'label', text: `${t('Tu voulais dire')} « ${searchFix} » ?` }] : []), ...hits.map((h) => h.x.item)]);
}
function focusBlockSearch() {
  const box = document.getElementById('block-search') as HTMLInputElement | null;
  box?.focus();
  box?.select();
}
{
  const host = document.querySelector('.blocklyToolboxDiv') ?? document.querySelector('.blocklyToolbox');
  if (host) {
    const box = document.createElement('input');
    box.id = 'block-search';
    box.type = 'search';
    box.placeholder = '🔍 ' + t('Chercher un bloc');
    box.title = t('Tape un mot (allumer, attendre, écran, si…) : les blocs qui correspondent apparaissent, glisse-les. Ctrl+F');
    host.insertBefore(box, host.firstChild);
    let timer = 0;
    box.addEventListener('input', () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => showBlockSearch(box.value), 150);
    });
    box.addEventListener('focus', () => box.value.trim() && showBlockSearch(box.value));
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        box.value = '';
        (ws.getToolbox() as Blockly.Toolbox)?.getFlyout()?.hide();
        box.blur();
      }
    });
    // the list of blocks changes with the circuit (« Mon montage »): rebuilt at the next search
    ws.addChangeListener((e) => {
      if (!(e as Blockly.Events.Abstract).isUiEvent) blockIndex = null;
    });
  }
}
/* ---------------- New project, and the project wizard ---------------- */
function projectIsEmpty() {
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  return ed.circuit.parts.length === 0 && ws.getAllBlocks(false).length <= 1 && !prog?.getInputTargetBlock('SETUP') && !prog?.getInputTargetBlock('LOOP');
}
/** Starts from an empty project (the current one keeps its tab). */
async function newProject(_ask = true): Promise<boolean> {
  openDoc(emptyProject(), t('Sans nom'));
  return true;
}
function projectWizard() {
  document.getElementById('wiz-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'wiz-dlg';
  let pick = WIZ_PROJECTS[0].id;
  const opts: WizOpts = { screen: 'lcd', sound: true };
  const render = () => {
    const P = WIZ_PROJECTS.find((x) => x.id === pick)!;
    const parts = P.parts(opts).map(([, ty]) => label0(ty));
    box.innerHTML = `<div class="dr-panel" style="width:min(760px,96vw)"><div class="dr-head"><b>🧙 ${esc(t('Assistant de projet'))}</b><span class="dr-hint">${esc(t('Choisis ce que tu veux construire : le montage et les blocs sont faits pour toi.'))}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
      <div class="wiz-grid">${WIZ_PROJECTS.map((x) => `<button class="wiz-card${x.id === pick ? ' on' : ''}" data-p="${x.id}"><span class="wiz-emo">${x.emoji}</span><b>${esc(t(x.title))}</b><small>${esc(t(x.what))}</small></button>`).join('')}</div>
      <div class="insp-row wiz-opts"><b>${esc(t('Écran'))}</b>${(['none', 'lcd', 'oled'] as const).map((v) => `<label><input type="radio" name="wiz-scr" value="${v}"${opts.screen === v ? ' checked' : ''}> ${esc(t({ none: 'aucun (courbes sur l’ordinateur)', lcd: 'LCD 16×2', oled: 'OLED' }[v]))}</label>`).join('')}
        <label><input type="checkbox" data-k="sound"${opts.sound ? ' checked' : ''}> ${esc(t('avec un buzzer'))}</label></div>
      <div class="wiz-sum">${esc(t('Composants'))} : ${parts.map(esc).join(', ')}</div>
      <div class="insp-row"><button data-a="make" class="primary">✨ ${esc(t('Créer ce projet'))}</button><span class="hint">${esc(t('Il s’ouvre dans un nouvel onglet.'))}</span></div></div>`;
  };
  render();
  document.body.appendChild(box);
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === 'wiz-scr') opts.screen = el.value as WizOpts['screen'];
    if (el.dataset.k === 'sound') opts.sound = el.checked;
    render();
  });
  box.addEventListener('click', async (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const p = el.closest<HTMLElement>('[data-p]')?.dataset.p;
    if (e.target === box || a === 'close') return box.remove();
    if (p) {
      pick = p;
      return render();
    }
    if (a !== 'make') return;
    const P = WIZ_PROJECTS.find((x) => x.id === pick)!;
    if (!await newProject(true)) return;
    box.remove();
    buildProject(P.parts(opts), (ids) => P.program(ids, opts), P.title);
  });
}

/** Adds the parts (wired by the editor), then loads the blocks that use them. */
function buildProject(parts: [string, PartType][], program: (ids: Record<string, string>) => { setup?: any; loop: any }, title: string) {
  const ids: Record<string, string> = {};
  loading = true; // no « idées » or « câblage modifié » bubbles for each part
  try {
    for (const [role, ty] of parts) ids[role] = ed.addFunction(ty, undefined, undefined, true).id;
  } finally {
    loading = false;
  }
  state.circuit = ed.circuit;
  const prog = program(ids);
  ws.clear();
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', x: 20, y: 20, inputs: { ...(prog.setup ? { SETUP: { block: prog.setup } } : {}), ...(prog.loop ? { LOOP: { block: prog.loop } } : {}) } }] } }, ws);
  ed.fit();
  afterCircuitChange();
  refreshCode();
  scheduleSave();
  setStatus(`${t('Projet créé')} : ${t(title)} — ${t('clique sur Lancer pour l’essayer')}`, 'ok');
}

/* ---------------- « Dis-moi ce que tu veux » ---------------- */
function phraseAssistant() {
  document.getElementById('phrase-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'phrase-dlg';
  box.innerHTML = `<div class="dr-panel" style="width:min(680px,96vw)"><div class="dr-head"><b>💬 ${esc(t('Dis-moi ce que tu veux'))}</b><span class="dr-hint">${esc(t('Écris une phrase : le montage et les blocs sont faits pour toi.'))}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
    <input class="phrase-in" type="text" placeholder="${esc(t('ex. : allume la LED quand il fait noir'))}">
    <div class="phrase-ex">${PHRASE_EXAMPLES.map((x) => `<button data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="phrase-out"></div>
    <div class="insp-row"><button data-a="make" class="primary" disabled>✨ ${esc(t('Créer ce projet'))}</button><span class="hint">${esc(t('Il s’ouvre dans un nouvel onglet.'))}</span></div></div>`;
  document.body.appendChild(box);
  const inp = box.querySelector<HTMLInputElement>('.phrase-in')!;
  const out = box.querySelector<HTMLElement>('.phrase-out')!;
  const make = box.querySelector<HTMLButtonElement>('[data-a=make]')!;
  const update = () => {
    const u = understand(inp.value);
    make.disabled = !inp.value.trim() || !u.ok;
    out.innerHTML = !inp.value.trim() ? '' : u.ok
      ? `<b>${esc(t('J’ai compris'))} :</b>${u.summary.map((l) => `<div>${esc(l)}</div>`).join('')}<div class="hint">${esc(t('Composants'))} : ${u.parts.map(([, ty]) => esc(label0(ty))).join(', ')}</div>`
      : `<div class="warn">${esc(t('Je n’ai pas compris. Parle d’un capteur (lumière, bouton, mouvement, température, distance…) et de ce qu’il faut faire (LED, buzzer, servo, relais, écran…).'))}</div>`;
  };
  inp.oninput = update;
  inp.onkeydown = (e) => e.key === 'Enter' && !make.disabled && make.click();
  box.addEventListener('click', async (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const x = el.closest<HTMLElement>('[data-x]')?.dataset.x;
    if (e.target === box || a === 'close') return box.remove();
    if (x) return (inp.value = x), update(), inp.focus();
    if (a !== 'make') return;
    const u = understand(inp.value);
    if (!u.ok || !await newProject(true)) return;
    box.remove();
    buildProject(u.parts, (ids) => ({ loop: u.program(ids) }), inp.value.trim());
  });
  inp.focus();
}

/* ---------------- Game creator ---------------- */
function gameCreator(first?: string) {
  document.getElementById('game-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'game-dlg';
  let pick = GAMES[0][0], speed = 5, sound = true, ctrl: 'buttons' | 'pot' | 'tilt' = 'buttons', player = '', thing = '', on = ['oled64', 'lcd16', 'lcd20', 'oled32', 'tft'].includes(first ?? '') ? first! : 'oled64';
  const kindNow = () => TARGETS.find((x) => x.id === on)!;
  const oledSprites = () => state.sprites.filter((x) => x.screen === kindNow().type && x.screen !== 'lcd');
  const render = () => {
    box.innerHTML = `<div class="dr-panel" style="width:min(720px,96vw)"><div class="dr-head"><b>🎮 ${esc(t('Créateur de jeux'))}</b><span class="dr-hint">${esc(t('Un vrai jeu sur ton écran, avec score et record. Le montage et les blocs sont faits pour toi.'))}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
      <div class="wiz-grid">${GAMES.map(([id, emo, name, how]) => `<button class="wiz-card${id === pick ? ' on' : ''}" data-g="${id}"><span class="wiz-emo">${emo}</span><b>${esc(t(name))}</b><small>${esc(t(how))}</small></button>`).join('')}</div>
      <div class="insp-row wiz-opts"><label>${esc(t('Vitesse'))} <input type="range" min="1" max="10" value="${speed}" data-k="speed"> <b>${speed}</b></label><label><input type="checkbox" data-k="sound"${sound ? ' checked' : ''}> ${esc(t('avec des sons (buzzer)'))}</label></div>
      <div class="insp-row wiz-opts"><label><b>${esc(t('Écran'))}</b> <select data-k="on">${TARGETS.map((x) => `<option value="${x.id}"${x.id === on ? ' selected' : ''}>${x.icon} ${esc(t(x.label))}</option>`).join('')}</select></label></div>
      <div class="insp-row wiz-opts"><b>${esc(t('Commande'))}</b>${([['buttons', '2 boutons'], ['pot', 'potentiomètre'], ['tilt', 'inclinaison (MPU6050)']] as const).map(([v, l]) => `<label><input type="radio" name="g-ctrl" value="${v}"${ctrl === v ? ' checked' : ''}> ${esc(t(l))}</label>`).join('')}</div>
      <div class="insp-row wiz-opts"${kindNow().type === 'lcd' ? ' hidden' : ''}><b>${esc(t('Mes sprites'))}</b>${oledSprites().length ? (['player', 'thing'] as const).map((k) => `<label>${esc(t(k === 'player' ? 'joueur' : 'objet'))} <select data-k="${k}"><option value="">${esc(t('forme simple'))}</option>${oledSprites().map((x) => `<option value="${esc(x.id)}"${(k === 'player' ? player : thing) === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('') : `<span class="hint">${esc(t('Dessine des sprites pour cet écran (Écrans › Dessiner › Sprites) pour remplacer le joueur et l’objet.'))}</span>`}</div>
      <div class="insp-row"><button data-a="make" class="primary">🎮 ${esc(t('Créer le jeu'))}</button><span class="hint">${esc(t(kindNow().label))}, ${esc(t('2 boutons'))}${sound ? ', ' + esc(t('un buzzer')) : ''}. ${esc(t('Il s’ouvre dans un nouvel onglet.'))}</span></div></div>`;
  };
  render();
  document.body.appendChild(box);
  box.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.k === 'speed') {
      speed = Number(el.value);
      el.nextElementSibling!.textContent = String(speed);
    }
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.k === 'on') (on = el.value), (player = thing = ''), render();
    if (el.dataset.k === 'sound') (sound = el.checked), render();
    if (el.name === 'g-ctrl') (ctrl = el.value as typeof ctrl), render();
    if (el.dataset.k === 'player') player = el.value;
    if (el.dataset.k === 'thing') thing = el.value;
  });
  box.addEventListener('click', async (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const gm = el.closest<HTMLElement>('[data-g]')?.dataset.g;
    if (e.target === box || a === 'close') return box.remove();
    if (gm) return (pick = gm), render();
    if (a !== 'make') return;
    const keepSprites = state.sprites; // the sprites drawn for the game go into the new project
    if (!await newProject(true)) return;
    if (player || thing) state.sprites = keepSprites.filter((x) => x.id === player || x.id === thing);
    box.remove();
    loading = true;
    let oled: CPart, b1: CPart, b2: CPart, extra: CPart | null = null;
    try {
      oled = ed.addFunction(kindNow().type as PartType, undefined, undefined, true, kindNow().set as any);
      b1 = ed.addFunction('button', undefined, 'green', true);
      b2 = ed.addFunction('button', undefined, 'blue', true);
      if (sound) ed.addFunction('buzzer', undefined, undefined, true);
      if (ctrl === 'pot') extra = ed.addFunction('pot', undefined, undefined, true);
      if (ctrl === 'tilt') extra = ed.addFunction('mpu', undefined, undefined, true);
    } finally {
      loading = false;
    }
    // position: the potentiometer, or the tilt left/right (-45° to 45°), as 0 to 100
    const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
    const posBlock = !extra ? null : extra.type === 'pot'
      ? { block: { type: 'math_map', inputs: { VALUE: { block: { type: 'comp_pot', fields: { PART: extra.id } } }, FROM_LOW: num(0), FROM_HIGH: num(1023), TO_LOW: num(0), TO_HIGH: num(100) } } }
      : { block: { type: 'math_map', inputs: { VALUE: { block: { type: 'comp_mpu_tilt', fields: { PART: extra.id, AXIS: 'R' } } }, FROM_LOW: num(-45), FROM_HIGH: num(45), TO_LOW: num(0), TO_HIGH: num(100) } } };
    state.circuit = ed.circuit;
    ws.clear();
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', x: 20, y: 20, inputs: { LOOP: { block: { type: 'game_play', fields: { PART: oled.id, GAME: pick, PLAYER: player, THING: thing }, inputs: { B1: { block: ctrl === 'tilt' && pick === 'course' ? { type: 'comp_mpu_shake', fields: { PART: extra!.id } } : { type: 'comp_button', fields: { PART: b1.id } } }, B2: { block: { type: 'comp_button', fields: { PART: b2.id } } }, SPEED: { block: { type: 'math_number', fields: { NUM: speed } } }, ...(posBlock && pick !== 'course' && pick !== 'serpent' ? { POS: posBlock } : {}) } } } } }] } }, ws);
    ed.fit();
    afterCircuitChange();
    refreshCode();
    scheduleSave();
    setStatus(t('Jeu créé : clique sur Lancer, puis sur les boutons du montage (touches 1 et 2)'), 'ok');
  });
}

/* ---------------- Clear block errors ---------------- */
const warned = new Set<string>();
/** Signs that a screen cannot draw: they are named, with a button that puts what the screen has. */
function signIssues() {
  const add = (b: Blockly.Block, text: string, fixLabel?: string, fix?: () => void) => !blockIssues.some((x) => x.block === b) && blockIssues.push({ block: b as Blockly.BlockSvg, text, fixLabel, fix });
  const screens = new Set(ed.circuit.parts.filter((p) => screenKind(p) || (p.type === 'strip' && p.cols)).map((p) => p.id));
  for (const b of ws.getAllBlocks(false)) {
    if (!b.isEnabled() || b.isInFlyout || !screens.has(b.getFieldValue('PART'))) continue;
    const fields = b.inputList.flatMap((i) => (i.type === Blockly.inputs.inputTypes.VALUE ? i.connection?.targetBlock()?.getDescendants(false) ?? [] : [])).filter((x) => x.type === 'text');
    const bad = [...new Set(fields.flatMap((x) => unknownSigns(String(x.getFieldValue('TEXT') ?? ''))))];
    if (bad.length) add(b, `${t(bad.length > 1 ? 'L’écran ne sait pas dessiner ces signes' : 'L’écran ne sait pas dessiner ce signe')} : ${bad.slice(0, 5).join(' ')}. ${t('Un « ? » s’affichera à la place.')}`, 'Remplacer par un signe connu', () => fields.forEach((x) => x.setFieldValue(knownText(String(x.getFieldValue('TEXT') ?? '')), 'TEXT')));
  }
  // an LCD learns 8 drawings at most: those of the page that is shown
  for (const p of ed.circuit.parts) if (p.type === 'lcd') {
    const own = state.lcdGlyphs.filter((g) => g.some((r) => r)).length;
    for (const v of screenViews(ws, p, t)) {
      const seen = new Set<string>();
      for (const i of v.items) {
        const s = i.b.getDescendants(false).filter((x) => x.type === 'text').map((x) => String(x.getFieldValue('TEXT') ?? '')).join('');
        taughtSigns(s).forEach((c) => seen.add(c));
        if (seen.size + own > 8) {
          add(i.b, `${t('L’écran LCD n’apprend que 8 dessins à la fois, et cette page en demande')} ${seen.size + own} : ${[...seen].join(' ')}${own ? ` + ${own} ${t('caractères dessinés')}` : ''}. ${t('Les derniers perdront leur accent.')}`);
          break;
        }
      }
    }
  }
}
function runBlockLint() {
  try {
    state.circuit = ed.circuit;
    state.sim = analyze(ed.circuit, null).sim;
    arduino.init(ws);
    blockIssues = lintBlocks(ws, (b) => {
      const c = arduino.blockToCode(b, true);
      return Array.isArray(c) ? c[0] : c;
    }, (id) => {
      const part = ed.circuit.parts.find((x) => x.id === id);
      if (part) ed.rewire(part);
      ed.onChange();
    }, (type) => ed.addFunction(type, undefined, undefined, true).id);
    // a text that goes out of its screen
    for (const p of ed.circuit.parts) if (screenKind(p))
      for (const v of screenViews(ws, p, t)) for (const i of v.items) if (i.over > 0 && !blockIssues.some((x) => x.block === i.b))
        blockIssues.push({ block: i.b as Blockly.BlockSvg, text: `${t('Texte trop long pour l’écran')} : ${i.over} ${t(i.over > 1 ? 'lettres sortent de l’écran' : 'lettre sort de l’écran')}.`, fixLabel: 'Choisir comment l’arranger', fix: () => writeOnScreen(p, i.b.id) });
    signIssues();
  } catch {
    blockIssues = [];
  }
  const now = new Set(blockIssues.map((i) => i.block.id));
  for (const id of warned) if (!now.has(id)) (ws.getBlockById(id) as Blockly.BlockSvg | null)?.setWarningText(null);
  warned.clear();
  for (const i of blockIssues) {
    i.block.setWarningText(i.text);
    warned.add(i.block.id);
  }
  const list = document.getElementById('block-issues');
  if (!list) return;
  list.innerHTML = blockIssues.length
    ? blockIssues.map((i, k) => `<li class="warn"><span class="ico">!</span><span>${esc(i.text)}<span class="bi-acts"><button data-show="${k}">${esc(t('Montrer'))}</button>${i.fix ? `<button data-fix="${k}" class="primary">🔧 ${esc(t(i.fixLabel ?? 'Réparer'))}</button>` : ''}</span></span></li>`).join('')
    : '';
}
document.getElementById('block-issues')?.addEventListener('click', (e) => {
  const el = e.target as HTMLElement;
  const show = el.closest<HTMLElement>('[data-show]')?.dataset.show, fix = el.closest<HTMLElement>('[data-fix]')?.dataset.fix;
  const it = blockIssues[Number(show ?? fix)];
  if (!it) return;
  if (show !== undefined) {
    ws.centerOnBlock(it.block.id);
    it.block.select();
  } else if (it.fix) {
    Blockly.Events.setGroup(true);
    it.fix();
    Blockly.Events.setGroup(false);
    if (!/^Choisir/.test(it.fixLabel ?? '')) setStatus(t('Réparé (Ctrl+Z pour annuler)'), 'ok');
  }
});
let lintTimer = 0;
ws.addChangeListener((e) => {
  if ((e as Blockly.Events.Abstract).isUiEvent) return;
  clearTimeout(lintTimer);
  lintTimer = window.setTimeout(runBlockLint, 400);
});

/* ---------------- Built-in video tutorials (the IDE plays the steps itself) ---------------- */
function demoCategory(name: string) {
  const tb = ws.getToolbox() as any;
  const item = tb?.getToolboxItems?.().find((i: any) => i.getName?.() === t(name) || i.getName?.() === name);
  return item;
}
const catRow = (name: string) => Array.from(document.querySelectorAll('.blocklyToolboxCategory, .blocklyTreeRow')).find((e) => (e.textContent ?? '').includes(t(name))) ?? null;
function flyoutFirst(): Element | null {
  return document.querySelector('.blocklyFlyout .blocklyDraggable');
}
function loopSlot(): { x: number; y: number } | null {
  const prog = ws.getBlocksByType('arduino_programme', false)[0] as Blockly.BlockSvg | undefined;
  if (!prog) return null;
  const r = prog.getSvgRoot().getBoundingClientRect();
  return { x: r.left + 60, y: r.top + 60 };
}
/** Puts a « Modèles » template into « répéter indéfiniment ». */
function demoTemplate(i: number) {
  const items = (ws.getToolboxCategoryCallback('MODELES')!(ws) as any[]).filter((x) => x.kind === 'block');
  const it = items[i];
  if (!it) return;
  const { kind, ...json } = it;
  void kind;
  const blk = Blockly.serialization.blocks.append(json, ws, { recordUndo: true });
  const prog = ws.getBlocksByType('arduino_programme', false)[0];
  prog?.getInput('LOOP')?.connection?.connect(blk.previousConnection!);
  (ws.getToolbox() as any)?.clearSelection();
}
const pressKey = (k: string, ms = 600) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  setTimeout(() => document.body.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })), ms);
};
/** Types a text letter by letter into a field (for the videos). */
async function typeText(sel: string, text: string) {
  const el = document.querySelector<HTMLInputElement>(sel);
  if (!el) return;
  el.focus();
  el.value = '';
  for (const ch of text) {
    el.value += ch;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 45));
  }
}
const loadEx = (id: string) => {
  examples.value = id;
  examples.dispatchEvent(new Event('change'));
};
const slide = (v: number) => {
  const r = document.querySelector<HTMLInputElement>('.sensor-ctl input[type=range]');
  if (!r) return;
  r.value = String(v);
  r.dispatchEvent(new Event('input', { bubbles: true }));
  r.dispatchEvent(new Event('change', { bubbles: true }));
};
const btSay = (msg: string) => {
  const inp = document.querySelector<HTMLInputElement>('.bt-in');
  if (!inp) return;
  inp.value = msg;
  inp.closest('form')?.requestSubmit();
};
const DEMOS: Demo[] = [
  {
    id: 'led', title: 'Faire clignoter une LED', what: 'Ajouter une LED, prendre un modèle, simuler.',
    steps: () => [
      { say: 'On commence par le montage : la liste « Composants ».', at: () => $('.palette .pal-search'), click: true, run: () => showParts() },
      { say: 'On choisit une LED : elle se câble toute seule, avec sa résistance.', at: () => document.querySelector('.palette [data-pal=led]'), click: true, run: () => document.querySelector<HTMLElement>('.palette [data-pal=led]')?.click(), wait: 2200 },
      { say: 'Les blocs prêts sont dans « Modèles ».', at: () => catRow('Modèles'), click: true, run: () => (ws.getToolbox() as any)?.setSelectedItem(demoCategory('Modèles')) },
      { say: '« La LED clignote » : on le glisse dans « répéter indéfiniment ».', at: () => flyoutFirst(), click: true, wait: 900 },
      { say: 'Lâché dans la boucle : il se répète sans arrêt.', at: () => loopSlot(), run: () => demoTemplate(0) },
      { say: 'Et on lance la simulation !', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 4000 },
      { say: 'La LED clignote. Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'bouton', title: 'Un bouton qui allume une LED', what: 'Bouton + LED + le modèle « Quand j’appuie ».',
    steps: () => [
      { say: 'On ajoute un bouton…', at: () => $('.palette .pal-search'), click: true, run: () => showParts() },
      { say: '… le bouton se branche entre une broche et GND.', at: () => document.querySelector('.palette [data-pal=button]'), click: true, run: () => document.querySelector<HTMLElement>('.palette [data-pal=button]')?.click() },
      { say: 'Puis une LED.', at: () => $('.palette .pal-search'), click: true, run: () => showParts(), wait: 700 },
      { say: 'La LED.', at: () => document.querySelector('.palette [data-pal=led]'), click: true, run: () => document.querySelector<HTMLElement>('.palette [data-pal=led]')?.click() },
      { say: 'Dans « Modèles » : « Quand j’appuie, la LED s’allume ».', at: () => catRow('Modèles'), click: true, run: () => (ws.getToolbox() as any)?.setSelectedItem(demoCategory('Modèles')) },
      { say: 'On le glisse dans la boucle.', at: () => loopSlot(), run: () => demoTemplate(1) },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 3000 },
      { say: 'On appuie sur le bouton du montage (ou la touche 1) : la LED s’allume !', at: () => document.querySelector('wokwi-pushbutton'), click: true, run: () => pressKey('1', 1500), wait: 2500 },
      { say: 'C’est tout : « si appuyé alors allumer, sinon éteindre ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'ecran', title: 'Une station météo sur écran', what: 'L’assistant de projet fait tout : montage et blocs.',
    steps: () => [
      { say: 'Fichier › Créer avec de l’aide › Assistant de projet : il fait le montage et les blocs.', at: () => $('#menubar .mb-top'), click: true, run: () => projectWizard() },
      { say: 'On choisit « Station météo »…', at: () => document.querySelector('#wiz-dlg [data-p=meteo]'), click: true, run: () => document.querySelector<HTMLElement>('#wiz-dlg [data-p=meteo]')?.click() },
      { say: '… avec un écran LCD, et on crée le projet.', at: () => document.querySelector('#wiz-dlg [data-a=make]'), click: true, run: () => document.querySelector<HTMLElement>('#wiz-dlg [data-a=make]')?.click(), wait: 2500 },
      { say: 'Le capteur DHT22 et l’écran sont câblés, les blocs écrits.', at: () => document.querySelector('wokwi-dht22'), wait: 2200 },
      { say: 'On simule, et on bouge les curseurs du capteur : l’écran suit.', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 4000 },
      { say: 'Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'servo', title: 'Ouvrir une porte avec un servo', what: 'Une phrase, un bouton, un servo qui tourne.',
    steps: () => [
      { say: 'Fichier › Créer avec de l’aide › « Dis-moi ce que tu veux » : on écrit ce qu’on veut, en français.', at: () => $('#menubar .mb-top'), click: true, run: () => phraseAssistant() },
      { say: '« ouvre la porte quand on appuie sur le bouton »', at: () => document.querySelector('#phrase-dlg .phrase-in'), run: () => typeText('#phrase-dlg .phrase-in', 'ouvre la porte quand on appuie sur le bouton'), wait: 2600 },
      { say: 'Il a compris : un bouton, un servo. On crée le projet.', at: () => document.querySelector('#phrase-dlg [data-a=make]'), click: true, run: () => document.querySelector<HTMLElement>('#phrase-dlg [data-a=make]')?.click(), wait: 2400 },
      { say: 'Le servo est câblé sur une broche, avec le + et le GND.', at: () => document.querySelector('wokwi-servo'), wait: 2200 },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 2500 },
      { say: 'On appuie sur le bouton : le bras tourne à 90° (la porte s’ouvre).', at: () => document.querySelector('wokwi-pushbutton'), click: true, run: () => pressKey('1', 2000), wait: 3000 },
      { say: 'On lâche : il revient à 0°. Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'oled', title: 'Afficher sur un écran OLED', what: 'Station météo sur un petit écran OLED.',
    steps: () => [
      { say: 'Fichier › Créer avec de l’aide › Assistant de projet.', at: () => $('#menubar .mb-top'), click: true, run: () => projectWizard() },
      { say: '« Station météo »…', at: () => document.querySelector('#wiz-dlg [data-p=meteo]'), click: true, run: () => document.querySelector<HTMLElement>('#wiz-dlg [data-p=meteo]')?.click() },
      { say: '… avec un écran OLED (128×64 points, en I2C : 4 fils seulement).', at: () => document.querySelector('#wiz-dlg input[value=oled]'), click: true, run: () => document.querySelector<HTMLElement>('#wiz-dlg input[value=oled]')?.click() },
      { say: 'On crée le projet.', at: () => document.querySelector('#wiz-dlg [data-a=make]'), click: true, run: () => document.querySelector<HTMLElement>('#wiz-dlg [data-a=make]')?.click(), wait: 2400 },
      { say: 'L’OLED est branché sur SDA et SCL (A4 et A5 sur l’Uno).', at: () => document.querySelector('wokwi-ssd1306'), wait: 2400 },
      { say: 'On simule : la température et l’humidité s’affichent.', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 4000 },
      { say: 'Le menu « Écrans » a encore plein de choses : dessins, sprites, graphiques…', at: () => Array.from(document.querySelectorAll('#menubar .mb-top')).find((e) => /Écran/.test(e.textContent ?? '')) ?? null, wait: 2600 },
      { say: 'Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'menus', title: 'Un menu sur l’écran LCD', what: 'Deux boutons pour choisir dans un menu.',
    steps: () => [
      { say: 'On ouvre l’exemple « menu sur écran LCD ».', at: () => document.querySelector('#menubar .mb-top'), click: true, run: () => loadEx('menu'), wait: 2400 },
      { say: 'Le bloc « menu » : une ligne par choix, et ce qu’on fait quand on le choisit.', at: () => document.querySelector('.blocklyMainBackground'), wait: 2600 },
      { say: 'Bouton vert : choix suivant. Bouton rouge : OK.', at: () => document.querySelector('wokwi-pushbutton'), wait: 2400 },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 3000 },
      { say: 'Suivant…', at: () => document.querySelector('wokwi-pushbutton'), click: true, run: () => pressKey('1', 300), wait: 1500 },
      { say: '… et OK : la LED s’éteint.', at: () => document.querySelectorAll('wokwi-pushbutton')[1] ?? null, click: true, run: () => pressKey('2', 300), wait: 2500 },
      { say: 'Pour faire ton menu : Écrans › Pages et menus (ou clic droit sur l’écran).', at: () => Array.from(document.querySelectorAll('#menubar .mb-top')).find((e) => /Écran/.test(e.textContent ?? '')) ?? null, wait: 2600 },
      { say: 'Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'capteurs', title: 'Réagir à un capteur', what: 'Une LED qui s’allume quand il fait noir.',
    steps: () => [
      { say: 'Fichier › Créer avec de l’aide › « Dis-moi ce que tu veux ».', at: () => $('#menubar .mb-top'), click: true, run: () => phraseAssistant() },
      { say: '« allume la LED quand il fait noir »', at: () => document.querySelector('#phrase-dlg .phrase-in'), run: () => typeText('#phrase-dlg .phrase-in', 'allume la LED quand il fait noir'), wait: 2400 },
      { say: 'Capteur de lumière + LED. On crée.', at: () => document.querySelector('#phrase-dlg [data-a=make]'), click: true, run: () => document.querySelector<HTMLElement>('#phrase-dlg [data-a=make]')?.click(), wait: 2200 },
      { say: 'Le bloc « si … sinon » compare la lumière à 30 %.', at: () => document.querySelector('.blocklyMainBackground'), wait: 2400 },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 2500 },
      { say: 'On baisse la lumière avec le curseur du capteur : la LED s’allume.', at: () => document.querySelector('.sensor-ctl input[type=range]'), click: true, run: () => slide(5), wait: 3000 },
      { say: 'On remonte : elle s’éteint.', at: () => document.querySelector('.sensor-ctl input[type=range]'), click: true, run: () => slide(80), wait: 2500 },
      { say: 'Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'bluetooth', title: 'Piloter par Bluetooth', what: 'Le téléphone envoie « on » ou « off » au module HC-05.',
    steps: () => [
      { say: 'On ouvre l’exemple « LED pilotée par Bluetooth ».', at: () => document.querySelector('#menubar .mb-top'), click: true, run: () => loadEx('telecommande'), wait: 2400 },
      { say: 'Le module HC-05 : TX et RX croisés avec l’Arduino, + et GND.', at: () => document.querySelector('ba-bluetooth'), wait: 2600 },
      { say: 'Les blocs : « si le message Bluetooth = on, allumer la LED ».', at: () => document.querySelector('.blocklyMainBackground'), wait: 2400 },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 3000 },
      { say: 'On écrit « on » comme depuis le téléphone…', at: () => document.querySelector('.bt-in'), click: true, run: () => btSay('on'), wait: 2600 },
      { say: '… puis « off ».', at: () => document.querySelector('.bt-in'), click: true, run: () => btSay('off'), wait: 2600 },
      { say: 'Sur le vrai téléphone : une appli « terminal Bluetooth ». Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click(), wait: 2600 },
    ],
  },
  {
    id: 'jeux', title: 'Créer un jeu', what: 'Un vrai jeu sur ton écran, en 3 clics.',
    steps: () => [
      { say: 'Fichier › Créer avec de l’aide › Créateur de jeux.', at: () => $('#menubar .mb-top'), click: true, run: () => gameCreator() },
      { say: 'On choisit un jeu…', at: () => document.querySelector('#game-dlg [data-g]'), click: true, run: () => document.querySelector<HTMLElement>('#game-dlg [data-g]')?.click() },
      { say: '… on peut régler la vitesse, les sons et la commande.', at: () => document.querySelector('#game-dlg [data-k=speed]'), wait: 2200 },
      { say: 'On crée le jeu.', at: () => document.querySelector('#game-dlg [data-a=make]'), click: true, run: () => document.querySelector<HTMLElement>('#game-dlg [data-a=make]')?.click(), wait: 2400 },
      { say: 'On simule…', at: () => $('#run'), click: true, run: () => $('#run').click(), wait: 3000 },
      { say: 'Les boutons (ou les touches 1 et 2) font bouger le joueur.', at: () => document.querySelector('wokwi-pushbutton'), click: true, run: () => { pressKey('1', 800); setTimeout(() => pressKey('2', 800), 1200); }, wait: 3500 },
      { say: 'Le score et le record s’affichent. Pour arrêter : « Arrêter ».', at: () => $('#stop'), click: true, run: () => $('#stop').click() },
    ],
  },
  {
    id: 'carte', title: 'Envoyer sur la vraie carte', what: 'Choisir la carte, brancher, téléverser, tester.',
    steps: () => [
      { say: 'Branche ta carte Arduino en USB, puis choisis son modèle ici.', at: () => $('#board'), click: true, wait: 2500 },
      { say: 'Dans l’Arduino IDE, choisis aussi le port (Outils › Port).', at: () => ({ x: innerWidth / 2, y: 20 }), wait: 2500 },
      { say: '« Téléverser » écrit le programme et l’envoie sur la carte.', at: () => $('#upload'), wait: 2600 },
      { say: 'Si ça ne marche pas, une bulle explique pourquoi, avec un bouton pour réparer.', at: () => $('#upload'), wait: 2600 },
      { say: '« Carte › Tester ma carte » vérifie chaque composant, un par un.', at: () => Array.from(document.querySelectorAll('#menubar .mb-top')).find((e) => /Carte/.test(e.textContent ?? '')) ?? null, wait: 2600 },
      { say: 'Et l’onglet « Câblage » dit quoi changer sur ta vraie carte.', at: () => document.querySelector('#tabs [data-tab=cablage]'), wait: 2600 },
    ],
  },
];
function startDemo(d: Demo) {
  document.getElementById('demo-pick')?.remove();
  document.getElementById('home')?.remove();
  const saved = currentProject();
  demoRunning = true;
  if (d.id !== 'carte') {
    loadProject(emptyProject());
    document.getElementById('home')?.remove();
  }
  void playDemo(d, () => {
    demoRunning = false;
    stopSim();
    document.getElementById('wiz-dlg')?.remove();
    if (d.id !== 'carte') loadProject(saved);
    document.getElementById('home')?.remove();
    setStatus(t('Ton projet est revenu'), 'ok');
  });
}
function demoPicker() {
  document.getElementById('demo-pick')?.remove();
  const box = document.createElement('div');
  box.id = 'demo-pick';
  box.innerHTML = `<div class="dr-panel" style="width:min(620px,94vw)"><div class="dr-head"><b>🎬 ${esc(t('Tutoriels vidéo'))}</b><span class="dr-hint">${esc(t('L’IDE joue les étapes devant toi ; ton projet est mis de côté puis rendu à la fin.'))}</span><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="wiz-grid">${DEMOS.map((d) => `<button class="wiz-card" data-d="${d.id}"><span class="wiz-emo">▶</span><b>${esc(t(d.title))}</b><small>${esc(t(d.what))}</small></button>`).join('')}</div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const el = e.target as HTMLElement;
    if (e.target === box || el.closest('[data-a=close]')) return box.remove();
    const d = DEMOS.find((x) => x.id === el.closest<HTMLElement>('[data-d]')?.dataset.d);
    if (d) startDemo(d);
  };
}

/* ---------------- Dashboard of the colour screen ---------------- */
let dashboard: Dashboard | null = null;
function dashboardEditor() {
  dashboard ??= newDashboard();
  const vars = ws.getAllVariables().filter((v) => !v.type).map((v) => v.name);
  openDashboard(dashboard, ed.circuit, vars, (p) => partLabel(ed.circuit, p), () => scheduleSave(), (d) => {
    state.circuit = ed.circuit;
    const { setup, loop } = dashboardBlocks(d, ed.circuit);
    const prog = ws.getBlocksByType('arduino_programme', false)[0];
    if (!prog || !setup) return setStatus(t('Ajoute d’abord un écran couleur TFT au montage'), 'err');
    Blockly.Events.setGroup(true);
    for (const name of ['SETUP', 'LOOP']) prog.getInputTargetBlock(name)?.dispose(false);
    prog.getInput('SETUP')!.connection!.connect(Blockly.serialization.blocks.append(setup, ws, { recordUndo: true }).previousConnection!);
    if (loop) prog.getInput('LOOP')!.connection!.connect(Blockly.serialization.blocks.append(loop, ws, { recordUndo: true }).previousConnection!);
    Blockly.Events.setGroup(false);
    ws.cleanUp();
    setStatus(t('Blocs du tableau de bord écrits : clique sur Lancer'), 'ok');
  });
}

/* ---------------- State machine ---------------- */
let machine: StateMachine | null = null;
function machineEditor() {
  machine ??= newMachine();
  openMachineEditor(machine, ed.circuit, (p) => partLabel(ed.circuit, p), () => scheduleSave(), (m) => {
    state.circuit = ed.circuit;
    const { setup, loop } = machineBlocks(m, ed.circuit);
    const prog = ws.getBlocksByType('arduino_programme', false)[0];
    if (!prog) return;
    Blockly.Events.setGroup(true); // one Ctrl+Z puts the old program back
    for (const name of ['SETUP', 'LOOP']) prog.getInputTargetBlock(name)?.dispose(false);
    if (setup) prog.getInput('SETUP')!.connection!.connect(Blockly.serialization.blocks.append(setup, ws, { recordUndo: true }).previousConnection!);
    if (loop) prog.getInput('LOOP')!.connection!.connect(Blockly.serialization.blocks.append(loop, ws, { recordUndo: true }).previousConnection!);
    Blockly.Events.setGroup(false);
    ws.cleanUp();
    setStatus(t('Blocs de la machine à états écrits : complète les actions si besoin, puis Simuler'), 'ok');
  });
}

/* ---------------- « Tester ma carte » ---------------- */
function boardTest() {
  state.circuit = ed.circuit;
  state.sim = analyze(ed.circuit, null).sim;
  const { workspace, checks } = diagnosticProgramme(ed.circuit, (p) => partLabel(ed.circuit, p));
  const hw = new Blockly.Workspace();
  let code = '';
  try {
    Blockly.serialization.workspaces.load(workspace, hw);
    code = arduino.workspaceToCode(hw);
  } finally {
    hw.dispose();
  }
  document.getElementById('test-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'test-dlg';
  const outs = checks.filter((c) => !c.input), ins = checks.filter((c) => c.input);
  const row = (c: (typeof checks)[number]) => `<div class="tst-row" data-id="${esc(c.id)}"><span><b>${esc(c.name)}</b> ${esc(t(c.see))}</span><span class="tst-btns"><button data-ok="1">✔ ${esc(t('oui'))}</button><button data-ok="0">✘ ${esc(t('non'))}</button></span><div class="tst-fix" hidden>💡 ${esc(t(c.fix))}</div></div>`;
  box.innerHTML = `<div class="dr-panel" style="width:min(620px,95vw)"><div class="dr-head"><b>🩺 ${esc(t('Tester ma carte'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${!checks.length ? `<p>${esc(t('Ajoute des composants au montage : le test vérifie chacun d’eux.'))}</p>` : `
    <ol class="tst-steps"><li>${esc(t('Branche la carte en USB, puis envoie le programme de test (il remplace ton programme le temps du test).'))}<div class="insp-row"><button data-a="send" class="primary">⬆ ${esc(t('Envoyer le programme de test'))}</button></div></li>
    ${outs.length ? `<li>${esc(t('Regarde ta carte : pour chaque composant, est-ce que ça marche ?'))}${outs.map(row).join('')}<div class="insp-row"><button data-a="again" title="${esc(t('Appuie sur le bouton RESET de la carte pour revoir le test'))}">↻ ${esc(t('Revoir : appuie sur RESET sur la carte'))}</button></div></li>` : ''}
    ${ins.length ? `<li>${esc(t('Ouvre le moniteur série (9600 bauds) : les valeurs sont écrites toutes les 0,5 s. Appuie, tourne, cache…'))}${ins.map(row).join('')}</li>` : ''}
    <li>${esc(t('Fini ? Remets ton programme sur la carte.'))}<div class="insp-row"><button data-a="restore">⬆ ${esc(t('Remettre mon programme'))}</button></div></li></ol>
    <div class="tst-sum"></div>`}</div>`;
  document.body.appendChild(box);
  const results = new Map<string, boolean>();
  const summary = () => {
    const bad = checks.filter((c) => results.get(c.id) === false);
    const done = results.size;
    box.querySelector('.tst-sum')!.innerHTML = done
      ? bad.length
        ? `⚠ ${bad.length} ${esc(t('composant(s) à vérifier'))} : ${bad.map((c) => esc(c.name)).join(', ')}. ${esc(t('Regarde les conseils 💡 et l’onglet Câblage.'))}`
        : done === checks.length ? `✔ ${esc(t('Tout fonctionne !'))}` : ''
      : '';
  };
  box.onclick = (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'close' || e.target === box) return box.remove();
    if (a === 'send') {
      vscode.postMessage({ type: 'upload', code, fqbn: board.fqbn });
      setStatus(t('Envoi du programme de test…'), 'busy');
    }
    if (a === 'restore') {
      vscode.postMessage({ type: 'upload', code: generate(), fqbn: board.fqbn });
      setStatus(t('Envoi de ton programme…'), 'busy');
    }
    const ok = el.closest<HTMLElement>('[data-ok]')?.dataset.ok;
    const r = el.closest<HTMLElement>('.tst-row');
    if (ok !== undefined && r) {
      results.set(r.dataset.id!, ok === '1');
      r.classList.toggle('tst-good', ok === '1');
      r.classList.toggle('tst-bad', ok === '0');
      r.querySelector<HTMLElement>('.tst-fix')!.hidden = ok === '1';
      summary();
    }
  };
}
$('#board-test').onclick = () => boardTest();

/* ---------------- Reading the real board: calibrate the sensors, compare with the simulation ---------------- */
let probeMsg: ((m: any) => void) | null = null;
/** The top of both windows: send the measuring program, follow the board, give the program back. */
function boardLink(box: HTMLElement, onData: (m: Measures) => void, onRestart: () => void, own?: { code: () => string; start: string; hint: string; live: string; baud?: number; raw?: (data: string) => boolean }) {
  state.circuit = ed.circuit;
  state.sim = analyze(ed.circuit, null).sim;
  const light = state.light;
  const made = () => {
    if (own) return own.code();
    state.light = false;
    try {
      return measureCode(ed.circuit, state.sim!, (w) => arduino.workspaceToCode(w)).code;
    } finally {
      state.light = light;
    }
  };
  let m = new Measures(ed.circuit);
  let sent = false, silent = 0;
  const host = box.querySelector<HTMLElement>('.bl-host')!;
  const say = (text: string, cls = '') => {
    const el = host.querySelector('.bl-state')!;
    el.textContent = text;
    el.className = 'bl-state ' + cls;
  };
  host.innerHTML = `<div class="insp-row"><button data-l="start" class="primary">🔌 ${esc(own?.start ?? t('Mesurer sur la vraie carte'))}</button><button data-l="restore" hidden>⬆ ${esc(t('Remettre mon programme'))}</button></div>
    <div class="bl-state">${esc(own?.hint ?? t('Branche la carte en USB. Un petit programme de mesure remplace le tien le temps des mesures ; ton sketch n’est pas modifié.'))}</div>`;
  const stop = () => {
    clearTimeout(silent);
    vscode.postMessage({ type: 'probe', op: 'stop' });
  };
  host.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')?.dataset.l;
    if (a === 'start') {
      m = new Measures(ed.circuit);
      onRestart();
      sent = true;
      say(t('Préparation…'), 'busy');
      vscode.postMessage({ type: 'probe', op: 'start', code: made(), fqbn: board.fqbn, baud: own?.baud });
    } else if (a === 'restore') {
      say(t('Envoi de ton programme…'), 'busy');
      vscode.postMessage({ type: 'probe', op: 'restore', code: generate(), fqbn: board.fqbn });
    }
  };
  probeMsg = (msg) => {
    if (!document.body.contains(host)) return;
    const btn = host.querySelector<HTMLButtonElement>('[data-l=start]')!, back = host.querySelector<HTMLButtonElement>('[data-l=restore]')!;
    if (msg.data) {
      clearTimeout(silent);
      if (own?.raw) {
        if (own.raw(String(msg.data))) say('🟢 ' + own.live, 'ok');
        return;
      }
      m.feed(String(msg.data));
      if (m.turns) say('🟢 ' + (own?.live ?? t('La carte répond : valeurs en direct')), 'ok');
      onData(m);
      return;
    }
    clearTimeout(silent);
    btn.disabled = back.disabled = ['compile', 'send'].includes(msg.state);
    if (msg.state === 'compile') say(t('Préparation du programme de mesure…'), 'busy');
    else if (msg.state === 'send') say(`${t('Envoi sur la carte')} (${msg.text ?? ''})…`, 'busy');
    else if (msg.state === 'listen') {
      back.hidden = false;
      say(t('Programme envoyé, j’attends les mesures…'), 'busy');
      silent = window.setTimeout(() => say(t('La carte n’envoie rien : appuie sur son bouton RESET (RST). Si rien ne change, ferme le moniteur série de l’IDE, puis recommence.'), 'bad'), 8000);
    } else if (msg.state === 'restored') (sent = false), (back.hidden = true), say('✔ ' + t('Ton programme est de nouveau sur la carte'), 'ok');
    else if (msg.state === 'error') (back.hidden = !sent), say('⚠ ' + String(msg.text ?? ''), 'bad');
  };
  return { stop, measures: () => m };
}

/** « Étalonner les capteurs » */
function calibrateDialog(only?: string) {
  const parts = ed.circuit.parts.filter((p) => CAL_TYPES.includes(p.type));
  document.getElementById('cal-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'cal-dlg';
  box.className = 'modal-dlg';
  const ENDS: Record<string, [string, string]> = {
    soil: [t('Terre sèche (ou capteur à l’air)'), t('Très mouillé (dans un verre d’eau, sans dépasser le trait)')],
    light: [t('Dans le noir (cache le capteur avec le doigt)'), t('En pleine lumière (lampe tout près)')],
    pot: [t('Tourné à fond du côté « 0 »'), t('Tourné à fond de l’autre côté')],
  };
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>🎯 ${esc(t('Étalonner les capteurs'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${parts.length ? '<div class="bl-host"></div>' : `<p>${esc(t('Ce montage n’a pas de capteur à étalonner : humidité du sol, lumière, potentiomètre ou balance.'))}</p>`}
    ${parts.map((p) => `<div class="cal-part" data-id="${esc(p.id)}"><div class="cal-head"><b>${esc(partLabel(ed.circuit, p))}</b><span class="cal-now">—</span></div>
      ${p.type === 'hx711'
        ? `<div class="cal-row"><span>1. ${esc(t('Plateau vide'))}</span><button data-c="lo">${esc(t('Mesurer'))}</button><input data-i="lo" type="number" aria-label="${esc(t('Lecture à vide'))}"></div>
           <div class="cal-row"><span>2. ${esc(t('Pose un objet dont tu connais le poids'))} : <input data-i="g" type="number" min="1" value="100" style="width:64px"> g</span><button data-c="hi">${esc(t('Mesurer'))}</button><input data-i="hi" type="number" aria-label="${esc(t('Lecture avec le poids'))}"></div>`
        : (['lo', 'hi'] as const).map((k, i) => `<div class="cal-row"><span>${i + 1}. ${esc(ENDS[p.type][i])}</span><button data-c="${k}">${esc(t('Mesurer'))}</button><input data-i="${k}" type="number" min="0" max="1023" value="${p.cal?.[k] ?? ''}" aria-label="${esc(t('Lecture'))} ${i + 1}"></div>`).join('')}
      <div class="insp-row"><button data-c="save" class="primary">${esc(t('Utiliser ces réglages'))}</button><button data-c="reset"${p.cal ? '' : ' hidden'}>${esc(t('Revenir aux réglages d’origine'))}</button><span class="cal-msg">${p.cal ? '✔ ' + esc(t('Déjà étalonné')) : ''}</span></div></div>`).join('')}
    ${parts.length ? `<p class="hint">${esc(t('Pas de carte sous la main ? Tape les lectures toi-même (valeurs brutes de 0 à 1023). Les blocs de ces capteurs et la simulation utilisent ensuite tes réglages.'))}</p>` : ''}</div>`;
  document.body.appendChild(box);
  if (only) box.querySelector(`.cal-part[data-id="${CSS.escape(only)}"]`)?.scrollIntoView();
  const link = parts.length ? boardLink(box, (m) => {
    for (const p of parts) {
      const v = m.steady(p.id + '#');
      if (v !== undefined) box.querySelector(`.cal-part[data-id="${CSS.escape(p.id)}"] .cal-now`)!.textContent = `${t('lecture')} : ${v}`;
    }
  }, () => {}) : null;
  const close = () => (link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return close();
    const row = el?.closest<HTMLElement>('.cal-part'), k = el?.dataset.c;
    const p = row && parts.find((x) => x.id === row.dataset.id);
    if (!p || !k) return;
    const field = (n: string) => row.querySelector<HTMLInputElement>(`[data-i=${n}]`)!;
    const msg = (s: string) => (row.querySelector('.cal-msg')!.textContent = s);
    const done = () => {
      row.querySelector<HTMLElement>('[data-c=reset]')!.hidden = !p.cal;
      ed.onChange();
      refreshCode();
      scheduleSave();
    };
    if (k === 'lo' || k === 'hi') {
      const v = link!.measures().steady(p.id + '#');
      if (v === undefined) return void msg('⚠ ' + t('Clique d’abord sur « Mesurer sur la vraie carte », ou tape la lecture.'));
      field(k).value = String(v);
      msg('');
    } else if (k === 'reset') {
      delete p.cal;
      if (p.type !== 'hx711') field('lo').value = field('hi').value = '';
      msg(t('Réglages d’origine'));
      done();
    } else {
      const lo = field('lo').value === '' ? NaN : Number(field('lo').value), hi = field('hi').value === '' ? NaN : Number(field('hi').value);
      if (Number.isNaN(lo) || Number.isNaN(hi)) return void msg('⚠ ' + t('Il manque une des deux mesures.'));
      if (p.type === 'hx711') {
        const g = Number(field('g').value);
        if (!(g > 0)) return void msg('⚠ ' + t('Donne le poids de l’objet, en grammes.'));
        const scale = (hi - lo) / g;
        if (Math.abs(scale) < 1) return void msg('⚠ ' + t('Les deux mesures sont presque pareilles : le poids est-il bien posé ?'));
        p.cal = { scale: Math.round(scale * 100) / 100 };
        msg(`✔ ${p.cal.scale!.toLocaleString('fr-FR')} ${t('unités par gramme')}`);
      } else {
        if (lo < 0 || hi < 0 || lo > 1023 || hi > 1023) return void msg('⚠ ' + t('Les lectures vont de 0 à 1023.'));
        if (Math.abs(hi - lo) < 30) return void msg('⚠ ' + t('Les deux mesures sont presque pareilles : change plus la lumière, l’eau ou la position, et vérifie le câblage.'));
        p.cal = { lo: Math.round(lo), hi: Math.round(hi) };
        msg('✔ ' + t('Réglages mis dans les blocs'));
      }
      done();
    }
  };
}
$('#calibrate').onclick = () => calibrateDialog();

/** « Comparer carte et simulation » */
function compareDialog() {
  const parts = ed.circuit.parts.filter((p) => canMeasure(p) || i2cOf(p) !== null);
  document.getElementById('cmp-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'cmp-dlg';
  box.className = 'modal-dlg';
  /** The value of the simulated sensor, in the unit of its block. */
  const simOf = (p: CPart, k = ''): number | null => {
    if (p.type === 'button') return 0;
    if (p.type === 'pot') return Number((ed.elementFor(p.id) as any)?.value ?? 0);
    if (k) return p.sensor2 ?? null;
    return p.type === 'slide' ? Math.round((p.sensor ?? 50) * 10.23) : p.sensor ?? null;
  };
  const fmt = (v: number | null | undefined, p: CPart) => v === null || v === undefined ? '—' : Number.isNaN(v) ? '?' : p.type === 'button' || p.type === 'pir' ? t(v ? 'oui' : 'non') : `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${UNIT[p.type] ?? '°C'}`;
  box.innerHTML = `<div class="dr-panel cal-panel cmp-panel"><div class="dr-head"><b>⚖ ${esc(t('Comparer carte et simulation'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${parts.length ? `<div class="bl-host"></div><table class="cmp-table"><thead><tr><th>${esc(t('Composant'))}</th><th>${esc(t('Vraie carte'))}</th><th>${esc(t('Simulation'))}</th><th></th></tr></thead><tbody></tbody></table>
    <div class="insp-row"><button data-a="copy" disabled>⇦ ${esc(t('Mettre les valeurs de la carte dans la simulation'))}</button></div>` : `<p>${esc(t('Ajoute des capteurs, des boutons ou un écran I2C au montage : ce sont eux que l’on compare.'))}</p>`}</div>`;
  document.body.appendChild(box);
  const render = (m: Measures) => {
    box.querySelector('tbody')!.innerHTML = parts.map((p) => {
      const v = verdict(p, m, simOf(p));
      const both = p.type === 'dht' ? `${fmt(m.steady(p.id), p)} · ${m.steady(p.id + '+') ?? '—'} %` : canMeasure(p) ? fmt(p.type === 'button' || p.type === 'pir' ? m.last(p.id) : m.steady(p.id), p) : m.bus ? (m.bus.includes(i2cOf(p)!) ? t('trouvé') : t('absent')) : '—';
      const sim = p.type === 'dht' ? `${fmt(simOf(p), p)} · ${simOf(p, '+') ?? '—'} %` : canMeasure(p) ? fmt(simOf(p), p) : '0x' + i2cOf(p)!.toString(16).toUpperCase();
      return `<tr class="${v.level}"><td>${esc(partLabel(ed.circuit, p))}</td><td><b>${esc(both)}</b></td><td>${esc(sim)}</td><td>${v.level === 'warn' ? '⚠' : v.level === 'ok' ? '✔' : ''} ${esc(t(v.text))}${v.addr !== undefined ? ` <button data-addr="${v.addr}" data-id="${esc(p.id)}">${esc(t('Corriger l’adresse'))}</button>` : ''}</td></tr>`;
    }).join('');
    box.querySelector<HTMLButtonElement>('[data-a=copy]')!.disabled = !m.values.size;
  };
  // drawn at most 4 times per second: a button under the mouse must stay there
  let late = 0;
  const link = parts.length ? boardLink(box, (m) => {
    if (!late) late = window.setTimeout(() => ((late = 0), box.isConnected && render(m)), 250);
  }, () => render(link!.measures())) : null;
  if (link) render(link.measures());
  const close = () => (link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return close();
    if (el?.dataset.addr) {
      const p = ed.circuit.parts.find((x) => x.id === el.dataset.id);
      if (!p) return;
      p.i2cAddr = Number(el.dataset.addr);
      ed.onChange();
      refreshCode();
      render(link!.measures());
      setStatus(t('Adresse corrigée : remets ton programme sur la carte'), 'ok');
    } else if (el?.dataset.a === 'copy') {
      const m = link!.measures();
      let n = 0;
      for (const p of parts) {
        const v = m.steady(p.id), h = m.steady(p.id + '+');
        if (v === undefined || p.type === 'button' || verdict(p, m, null).level === 'warn') continue;
        n++;
        if (p.type === 'pot') setReading(p.id, { value: v });
        else setReading(p.id, { sensor: p.type === 'slide' ? Math.round(v / 10.23) : Math.round(v * 10) / 10, ...(h !== undefined ? { sensor2: Math.round(h) } : {}) });
      }
      ed.onChange();
      render(m);
      setStatus(`${n} ${t('capteurs réglés comme sur la vraie carte')}`, 'ok');
    }
  };
}
$('#board-compare').onclick = compareDialog;

/** « Écran plus fluide »: pictures per second, the slow blocks, and a faster way to send */
let speedWanted = false;
function speedDialog() {
  document.getElementById('spd-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'spd-dlg';
  box.className = 'modal-dlg';
  const screens = () => ed.circuit.parts.filter((p) => p.type === 'tft' || (['lcd', 'oled'].includes(p.type) && i2cOf(p) !== null && !p.officialLib));
  const tft = () => screens().some((p) => p.type === 'tft');
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>⚡ ${esc(t('Écran plus fluide'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <p class="hint">${esc(t('La simulation joue ton programme 4 secondes et mesure le temps de chaque bloc. Le bus I2C y va à sa vraie vitesse.'))}</p>
    <div class="insp-row"><button data-a="go" class="primary">${esc(t('Mesurer'))}</button></div><div class="spd-out"></div></div>`;
  document.body.appendChild(box);
  const out = box.querySelector<HTMLElement>('.spd-out')!;
  let timer = 0, before: number | null = null;
  const fr = (v: number, d = 1) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? d : 0 });
  const WAIT = ['arduino_delay'];
  const fixes = new Map<string, () => void>();
  const show = () => {
    const r = runner!, sp = speed!;
    speedMark(r, sp.id || sp.first);
    const total = r.cpu.cycles - sp.t0, turns = Math.max(1, sp.turns);
    const type = (id: string) => ws.getBlockById(id)?.type ?? '';
    const hasBus = screens().length > 0;
    const still = hasBus && sp.pictures <= 1 && sp.turns > 20; // the first turn draws, then nothing changes
    // on an ESP32, the same program: the waits last as long, the calculations and the colour screen go faster
    const real = onEsp() ? [...sp.self].map(([id, c]) => {
      const b = Math.min(c, sp.bus.get(id) ?? 0), keep = WAIT.includes(type(id)) || !!(ws.getBlockById(id) && slowSensor(ws.getBlockById(id)!));
      return [id, keep ? c : espTime(c - b, b, tft() ? screens().find((p) => p.type === 'tft')! : null, chip())] as [string, number];
    }) : null;
    const realAll = real?.reduce((a, [, c]) => a + c, 0) ?? 0, was = new Map(sp.self);
    if (real) sp.self = new Map(real);
    const all = real ? Math.max(1, realAll) : total;
    const pc = (v: number) => Math.round((100 * v) / all);
    const wait = [...sp.self].filter(([id]) => WAIT.includes(type(id))).reduce((a, [, c]) => a + c, 0);
    const sent = real ? real.reduce((a, [id]) => { const b = Math.min(was.get(id)!, sp.bus.get(id) ?? 0); return a + (WAIT.includes(type(id)) ? 0 : espTime(0, b, tft() ? screens().find((p) => p.type === 'tft')! : null, chip())); }, 0) : r.busCycles - sp.bus0;
    const bus = Math.min(all - wait, sent), calc = Math.max(0, all - wait - bus), sec = all / 16e6;
    const rate = hasBus && sp.pictures ? sp.pictures / sec : sp.turns / sec;
    const rows = [...sp.self].sort((a, b) => b[1] - a[1]).filter(([, c]) => c / all > 0.02).slice(0, 5);
    const slow = screens().filter((p) => !p.fast);
    const verdict = still ? t('L’image ne change pas : rien n’est renvoyé, c’est parfait.') : rate >= 20 ? t('C’est fluide.') : rate >= 8 ? t('C’est correct, un peu saccadé pour une animation.') : t('C’est lent : regarde le premier bloc de la liste.');
    fixes.clear();
    const said = new Set<string>(); // each advice once
    out.innerHTML = `<div class="spd-big"><b>${still ? '—' : real && rate > 100 ? '100+' : fr(rate)}</b> ${esc(still ? '' : t(hasBus ? 'images par seconde' : 'tours de boucle par seconde'))}${before !== null && !still ? ` <span class="spd-was">(${esc(t('avant'))} : ${fr(before)})</span>` : ''}<div>${esc(verdict)}</div></div>
      <div class="spd-bar"><i class="w" style="flex:${pc(wait)}"></i><i class="b" style="flex:${pc(bus)}"></i><i class="c" style="flex:${pc(calc)}"></i></div>
      <div class="spd-key"><span class="w">${esc(t('attente'))} ${pc(wait)} %</span><span class="b">${esc(t(tft() ? 'envoi à l’écran' : 'envoi à l’écran (I2C)'))} ${pc(bus)} %</span><span class="c">${esc(t('calculs et dessin'))} ${pc(calc)} %</span></div>
      <table class="cmp-table"><tbody>${rows.map(([id, c]) => {
        const b = ws.getBlockById(id), ms = c / 16000 / turns, w = WAIT.includes(type(id)), n = w ? Number(b?.getInputTargetBlock('MS')?.getFieldValue('NUM')) : 0;
        const found = !w && b ? tipOf(b) : null, more = found && !said.has(found.say) ? (said.add(found.say), found) : null, tip = w ? (n > 20 ? 'Pendant cette attente, l’écran ne bouge pas.' : '') : more?.say ?? '';
        if (more?.fix) fixes.set(id, more.fix.run);
        const text = b?.toString() ?? '';
        return `<tr><td><a data-b="${esc(id)}">${esc(text.length > 60 ? text.slice(0, 60) + '…' : text)}</a>${tip ? `<div class="hint">${esc(t(tip))}</div>` : ''}</td><td><b>${fr(ms)} ms</b></td><td>${pc(c)} %</td><td>${w && n > 20 ? `<button data-w="${esc(id)}">${esc(t('Mettre 20 ms'))}</button>` : more?.fix ? `<button data-f="${esc(id)}">${esc(t(more.fix.label))}</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table>
      ${real ? `<p class="hint">${esc(t('Estimation pour ta carte %1 : la simulation compte ce que fait chaque bloc, puis le temps est calculé à la vitesse de cette puce et de cet écran.').replace('%1', espName()))}</p>` : ''}
      ${slow.length ? `<div class="insp-row"><button data-a="fast" class="primary">⚡ ${esc(t('Accélérer l’envoi'))}</button></div><p class="hint">${esc(t(tft() ? 'La carte retient ce qui est affiché et ne redessine que ce qui change. Si le vrai écran affiche n’importe quoi, décoche « écran rapide » dans ses propriétés.' : 'I2C rapide, et sur un OLED seuls les morceaux d’image qui changent sont envoyés. Si le vrai écran affiche n’importe quoi, décoche « écran rapide » dans ses propriétés.'))}</p>` : hasBus ? `<p class="hint">✔ ${esc(t('L’envoi rapide est déjà activé.'))}</p>` : ''}`;
    if (!still) before = rate;
  };
  const go = () => {
    clearInterval(timer);
    out.innerHTML = `<p class="hint">${esc(t('Compilation…'))}</p>`;
    speedWanted = true;
    if (runner) stopSim();
    $('#run').click();
    const t0 = Date.now();
    timer = window.setInterval(() => {
      if (!runner || !speed) {
        if (Date.now() - t0 > 3000 && !$<HTMLButtonElement>('#run').disabled) clearInterval(timer), (speedWanted = false), (out.innerHTML = `<p>⚠ ${esc(t('Le programme ne démarre pas : regarde le message d’erreur.'))}</p>`);
        return;
      }
      const s = (runner.cpu.cycles - speed.t0) / 16e6;
      out.innerHTML = `<p class="hint">${esc(t('Mesure en cours'))}… ${Math.max(0, Math.ceil(4 - s))} s</p>`;
      if (s < 4) return;
      clearInterval(timer);
      speedWanted = false;
      if (speed.on) show();
      else out.innerHTML = `<p>⚠ ${esc(t('La boucle « répéter indéfiniment » est vide, ou le programme n’y arrive jamais : rien à mesurer.'))}</p>`;
      speed = null;
      stopSim();
    }, 200);
  };
  const close = () => (clearInterval(timer), (speedWanted = false), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button, a');
    if (e.target === box || el?.dataset.a === 'close') return close();
    if (el?.dataset.a === 'go') before = null, go();
    else if (el?.dataset.a === 'fast') {
      if (runner) stopSim();
      for (const p of screens()) p.fast = true;
      ed.onChange();
      refreshCode();
      go();
    } else if (el?.dataset.f) {
      if (runner) stopSim();
      const run = fixes.get(el.dataset.f), old = Blockly.Events.getGroup();
      Blockly.Events.setGroup(true); // one Ctrl+Z takes it back
      try { run?.(); } finally { Blockly.Events.setGroup(old); }
      refreshCode(), scheduleSave(), go();
    } else if (el?.dataset.w) {
      if (runner) stopSim();
      ws.getBlockById(el.dataset.w)?.getInputTargetBlock('MS')?.setFieldValue(20, 'NUM');
      go();
    } else if (el?.dataset.b) {
      close();
      if (runner) stopSim();
      goStep('programmer');
      ws.centerOnBlock(el.dataset.b);
      (ws.getBlockById(el.dataset.b) as Blockly.BlockSvg | null)?.select();
    }
  };
}
$('#screen-speed').onclick = speedDialog;

/** « Voir le vrai écran »: what the real board shows, live, beside the simulation */
function mirrorDialog() {
  const parts = ed.circuit.parts.filter(canMirror);
  document.getElementById('mir-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'mir-dlg';
  box.className = 'modal-dlg';
  const tft = ed.circuit.parts.some((p) => p.type === 'tft');
  box.innerHTML = `<div class="dr-panel cal-panel cmp-panel"><div class="dr-head"><b>📺 ${esc(t('Voir le vrai écran'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${parts.length ? `<div class="bl-host"></div><div class="mir-head"><span>${esc(t('Vraie carte'))}</span><span>${esc(t('Simulation'))} <button data-a="sim"></button></span></div>
    ${parts.map((p) => `<div class="mir-row" data-id="${esc(p.id)}"><div class="mir-name"><b>${esc(partLabel(ed.circuit, p))}</b><span class="mir-say"></span></div><div class="mir-real"></div><div class="mir-sim"></div></div>`).join('')}
    <details class="mir-text" hidden><summary>${esc(t('Ce que le programme écrit'))}</summary><pre></pre></details>` : `<p>${esc(t(tft ? 'L’écran TFT ne peut pas être montré ici : ses images sont trop grosses pour le câble USB. LCD, OLED et 7 segments fonctionnent.' : 'Ajoute un écran LCD, OLED ou un afficheur 7 segments au montage.'))}</p>`}</div>`;
  document.body.appendChild(box);
  let mir = new Mirror(parts), said = '', timer = 0;
  const fit = (el: HTMLElement, host: HTMLElement, p: CPart) => {
    const [w, h] = sizeOf(p), k = Math.min(1.6, 340 / w);
    host.replaceChildren(el);
    Object.assign(el.style, { transform: `scale(${k})`, transformOrigin: '0 0', display: 'block', width: w + 'px' });
    host.style.height = h * k + 'px';
  };
  const row = (p: CPart) => box.querySelector<HTMLElement>(`.mir-row[data-id="${CSS.escape(p.id)}"]`)!;
  const sims = new Map(parts.map((p) => [p.id, CircuitEditor.pictureOf(p)]));
  const place = () => parts.forEach((p) => fit(mir.els.get(p.id), row(p).querySelector('.mir-real')!, p));
  place();
  parts.forEach((p) => fit(sims.get(p.id)!, row(p).querySelector('.mir-sim')!, p));
  const link = parts.length ? boardLink(box, () => {}, () => {
    mir = new Mirror(parts);
    said = '';
    place();
  }, {
    baud: MIRROR_BAUD,
    code: () => {
      // the ready-made libraries talk to the screen by themselves: our own driver takes their place
      const c = state.circuit;
      state.circuit = { ...c, parts: c.parts.map((p) => (p.officialLib ? { ...p, officialLib: false } : p)) };
      try {
        return mirrorCode(generate(), parts);
      } finally {
        state.circuit = c;
      }
    },
    raw: (d) => {
      said = (said + mir.feed(d)).slice(-3000);
      if (mir.frames && !mir.started) box.querySelector('.bl-state')!.textContent = t('Appuie sur le bouton RESET de la carte : je n’ai pas vu le début du programme.');
      return mir.started;
    },
    start: t('Voir ma vraie carte en direct'), live: t('En direct : ce que la carte envoie à ses écrans'),
    hint: t('Branche la carte en USB. Ton programme est envoyé avec une petite copie de l’écran vers l’ordinateur : il va un peu moins vite. « Remettre mon programme » enlève cette copie.'),
  }) : null;
  const tick = () => {
    mir.draw();
    const simB = box.querySelector('[data-a=sim]');
    if (simB) simB.textContent = runner ? '■ ' + t('Arrêter') : '▶ ' + t('Lancer');
    for (const p of parts) {
      const real = mir.els.get(p.id), sim = sims.get(p.id)!, from = ed.elementFor(p.id);
      if (from) copyLook(p, from, sim);
      const ok = mir.ok.get(p.id), same = lookOf(p, real) === lookOf(p, sim);
      const say = row(p).querySelector<HTMLElement>('.mir-say')!;
      say.className = 'mir-say ' + (ok === false ? 'bad' : ok && runner && same ? 'ok' : '');
      say.textContent = ok === false ? `⚠ ${t('L’écran ne répond pas : vérifie ses fils et son adresse.')}` : ok === undefined ? (mir.started ? t('Rien d’envoyé à cet écran') : '') : !runner ? t('Lance la simulation pour comparer') : same ? '✔ ' + t('pareil que la simulation') : t('différent en ce moment');
    }
    const pre = box.querySelector<HTMLElement>('.mir-text');
    if (pre && said.trim()) {
      pre.hidden = false;
      const x = pre.querySelector('pre')!;
      if (x.textContent !== said) (x.textContent = said), (x.scrollTop = x.scrollHeight);
    }
  };
  if (parts.length) (timer = window.setInterval(tick, 150)), tick();
  const close = () => (clearInterval(timer), link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.a;
    if (e.target === box || a === 'close') close();
    else if (a === 'sim') runner ? stopSim() : $('#run').click();
  };
}
$('#board-mirror').onclick = mirrorDialog;

/* ---------------- « Carte en direct »: the real board's variables, its black box, numbers changed live, screens over the Wi-Fi (live.ts) ---------------- */
/** The number blocks (math_number) that can be changed on the real board. */
const tuned = new Set<string>();
interface Installed { mark: number; ids: string[]; vars: LiveVar[]; tunes: string[]; same?: string }
let livePanel: { refresh: () => void; close: () => void; number: (id: string, v: number) => void; link: () => 'off' | 'on' | 'old' } | null = null;
/** The places and sizes on the screens, as many as the memory of the board allows: they follow the editor on the real board. */
const screenNumbers = () => ws.getAllBlocks(true).filter((b) => b.type === 'math_number' && b.isEnabled() && !tuned.has(b.id) && onScreen(b)).map((b) => b.id).slice(0, onEsp() ? 150 : board.id.startsWith('mega') ? 60 : 24);
let liveWifiPass = '';
const numbersOf = (b?: Blockly.Block | null) => (b?.inputList ?? []).map((i) => i.connection?.targetBlock()).filter((x): x is Blockly.Block => x?.type === 'math_number');
const tunable = (b?: Blockly.Block | null) => (b?.type === 'math_number' ? [b] : numbersOf(b));
Blockly.ContextMenuRegistry.registry.register({
  id: 'blocs_tune',
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: (scope) => '🎚 ' + (tunable(scope.block).every((x) => tuned.has(x.id)) ? t('Ne plus régler en direct') : t('Régler en direct sur la vraie carte')),
  preconditionFn: (scope) => (scope.block && !scope.block.isInFlyout && tunable(scope.block).length ? 'enabled' : 'hidden'),
  callback: (scope) => {
    const l = tunable(scope.block), off = l.every((x) => tuned.has(x.id));
    for (const x of l) off ? tuned.delete(x.id) : tuned.size < 20 && tuned.add(x.id);
    scheduleSave();
    if (!livePanel) livePanelOpen();
    livePanel?.refresh();
  },
  weight: -11,
});
/** The number of a text: the same one for the same program, whatever its live numbers are. */
const textMark = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return s.length + '-' + h.toString(36); };
function liveProgram(wifi: { ssid: string; pass: string } | null, again?: string[]): { code: string; made: Installed } {
  const c = ed.circuit, parts = c.parts;
  for (const id of tuned) if (!ws.getBlockById(id)) tuned.delete(id);
  const kept = again?.filter((id) => ws.getBlockById(id)), tunes = kept && kept.length === again!.length ? kept : [...tuned, ...screenNumbers()];
  // the ready-made libraries talk to the screen by themselves: our own driver takes their place
  ed.circuit = { ...c, parts: parts.map((p) => (p.officialLib ? { ...p, officialLib: false } : p)) };
  try {
    arduino.live = tunes;
    const code = generateBlocks(), ids = [...arduino.stepIds], vars = followed([...arduino.stepVars]);
    const r = liveCode(code, { vars, tunes: tunes.map((id) => Number(ws.getBlockById(id)!.getFieldValue('NUM'))), esp: onEsp(), wifi, parts: ed.circuit.parts, title: t('Ma carte en direct') });
    return { code: r.code, made: { mark: r.mark, ids, vars, tunes, same: textMark(code) } };
  } finally {
    arduino.live = null;
    ed.circuit = c;
    generateBlocks(); // the lines of the shown code again
  }
}
const RESETS: Record<number, string> = { 1: 'Elle a été rallumée.', 3: 'Le programme l’a redémarrée lui-même.', 4: 'Le programme a planté (accès interdit ou mémoire abîmée).', 5: 'Le programme est resté coincé : la puce l’a redémarrée.', 6: 'Le programme est resté coincé : la puce l’a redémarrée.', 7: 'Le programme est resté coincé : la puce l’a redémarrée.', 9: 'Le courant a faibli : l’alimentation est trop juste.' };
const seconds = (ms: number) => (ms >= 90000 ? `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s` : `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0).replace('.', lang === 'en' ? '.' : ',')} s`);
function livePanelOpen() {
  if (livePanel) return panels.show('live'), livePanel.refresh();
  if (codeOverride !== null) return void setStatus(t('« Carte en direct » suit les blocs : reviens d’abord aux blocs (mode code)'), 'err');
  goStep('programmer');
  const wifiBlock = () => ws.getAllBlocks(false).some((b) => ['wifi_connect', 'wifi_create', 'wifi_portal'].includes(b.type) && b.isEnabled());
  const box = document.createElement('div');
  box.id = 'live-dlg';
  const cell = (a: string, title: string, body: string, open = true) => `<details data-s="${a}"${open ? ' open' : ''}><summary>${esc(t(title))}</summary>${body}</details>`;
  box.innerHTML = `<div class="live-body"><div class="bl-host"></div>
    <div class="insp-row"><button data-a="join">↺ ${esc(t('Me relier sans renvoyer'))}</button></div>
    ${onEsp() && chip() !== '8266' ? cell('wifi', 'Sans câble (Wi-Fi)', `<label class="lv-net"><input type="checkbox" data-w="on"${localStorage.getItem('blocs-live-wifi') === '1' ? ' checked' : ''}> ${esc(t('La carte montre aussi ses écrans, variables et messages par Wi-Fi'))}</label>
      <div class="lv-own">${wifiBlock() ? `<p class="hint">${esc(t('Ton programme se connecte déjà au Wi-Fi : la carte utilise ce réseau.'))}</p>` : `<div class="lv-id"><input data-w="ssid" placeholder="${esc(t('Nom du Wi-Fi'))}" aria-label="${esc(t('Nom du Wi-Fi'))}" value="${esc(localStorage.getItem('blocs-live-ssid') ?? '')}"><input data-w="pass" type="password" placeholder="${esc(t('Mot de passe'))}" aria-label="${esc(t('Mot de passe'))}" value="${esc(liveWifiPass)}"></div><p class="hint">${esc(t('Sans nom de Wi-Fi, la carte crée son propre réseau « Arduino-IDE++ », ouvert à tous.'))}</p>`}
      <div class="lv-id"><input data-w="address" placeholder="192.168.1.42" aria-label="${esc(t('Adresse de la carte'))}" value="${esc(localStorage.getItem('blocs-wifi-adresse') ?? '')}"><button data-a="wifi">📶 ${esc(t('Me relier par Wi-Fi'))}</button></div>
      <p class="lv-phone hint"></p></div>`) : ''}
    ${cell('box', 'Boîte noire', '<div class="lv-box"></div>')}
    ${cell('vars', 'Variables', '<div class="lv-vars"></div>')}
    ${cell('tunes', 'Réglages en direct', '<div class="lv-tunes"></div>')}
    ${onEsp() && chip() !== '8266' ? cell('screens', 'Écrans', '<div class="lv-screens"></div>') : ''}
    ${cell('text', 'Messages', '<pre class="lv-text"></pre>', false)}</div>`;
  panels.show('live');
  $('#live-host').replaceChildren(box);
  const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!;
  let on: Installed | null = null, feed = new LiveFeed(ed.circuit.parts), said = '', wifiNow = false, ask = 0, shownBlock = -1, boxShown: BlackBox | null = null;
  try {
    on = JSON.parse(localStorage.getItem('blocs-live') ?? 'null');
  } catch {
    /* no program sent yet */
  }
  const store = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* full: not remembered */ } };
  const order = (text: string) => vscode.postMessage({ type: 'probe', op: 'write', text });
  const fresh = () => ((feed = new LiveFeed(ed.circuit.parts)), (said = ''), (shownBlock = -1), (boxShown = null), screens(), draw(true));
  const link = boardLink(box, () => {}, () => ((wifiNow = false), fresh()), {
    baud: LIVE_BAUD,
    code: () => {
      const wanted = onEsp() && chip() !== '8266' && !!box.querySelector<HTMLInputElement>('[data-w=on]')?.checked;
      if (onEsp()) store('blocs-live-wifi', wanted ? '1' : '0');
      const ssid = box.querySelector<HTMLInputElement>('[data-w=ssid]')?.value.trim() ?? '';
      liveWifiPass = box.querySelector<HTMLInputElement>('[data-w=pass]')?.value ?? '';
      if (wanted) store('blocs-live-ssid', ssid);
      const r = liveProgram(wanted ? { ssid, pass: liveWifiPass } : null);
      on = r.made;
      store('blocs-live', JSON.stringify(on));
      draw(true);
      return r.code;
    },
    raw: (d) => {
      const before = feed.mark;
      said = (said + feed.feed(d)).slice(-4000);
      if (feed.mark && feed.mark !== before) clearInterval(ask);
      if (feed.mark && on && feed.mark !== on.mark) {
        q('.bl-state').textContent = '⚠ ' + t('La carte a un autre programme que le dernier envoyé d’ici : renvoie-le.');
        q('.bl-state').className = 'bl-state bad';
        return false;
      }
      return feed.seen > 0;
    },
    start: t('Envoyer et suivre ma carte'), live: t('En direct'),
    hint: t('Branche la carte en USB. Ton programme part avec un suivi : la carte dit ses variables et le bloc joué. Il peut rester dans la carte ; « Remettre mon programme » l’enlève.'),
  });
  /** Reads a board that already has the program: by the cable or by Wi-Fi. */
  const join = (address?: string) => {
    if (!on) return void (q('.bl-state').textContent = t('Envoie d’abord le programme une fois.'));
    wifiNow = !!address;
    fresh();
    vscode.postMessage(address ? { type: 'probe', op: 'wifi', address } : { type: 'probe', op: 'join', fqbn: board.fqbn, baud: LIVE_BAUD });
    clearInterval(ask);
    if (!address) ask = window.setInterval(() => (feed.mark ? clearInterval(ask) : order('?')), 2500);
  };
  const same = () => !!on && feed.mark === on.mark;
  const nameOf = (n: number) => { const b = on?.ids[n] ? ws.getBlockById(on.ids[n]) : null; return b ? sentence(b) : t('(bloc supprimé)'); };
  const go = (n: number, words = nameOf(n)) => `<button class="lv-go" data-b="${n}">${esc(words)}</button>`;
  const screens = () => {
    const host = box.querySelector('.lv-screens');
    if (!host) return;
    const list = ed.circuit.parts.filter((p) => canMirror(p) || p.type === 'tft');
    host.innerHTML = list.length ? (wifiNow ? '' : `<p class="hint">${esc(t('Les images arrivent par Wi-Fi : coche « Sans câble », envoie, puis « Me relier par Wi-Fi ».'))}</p>`) : `<p class="hint">${esc(t('Ce montage n’a pas d’écran.'))}</p>`;
    for (const p of list) {
      const el = feed.els.get(p.id), [w, h] = sizeOf(p), k = Math.min(1.4, 290 / w), d = document.createElement('div');
      Object.assign(el.style, { transform: `scale(${k})`, transformOrigin: '0 0', display: 'block', width: w + 'px' });
      d.style.height = h * k + 'px';
      d.append(el);
      host.append(d);
    }
  };
  const report = (b: BlackBox) => {
    const stuck = b.alive - b.last > 1500, last = b.path[b.path.length - 1], low = b.free < (onEsp() ? 8000 : 120);
    return `<p>${esc(t('Avant de redémarrer, la carte a tourné'))} <b>${seconds(b.alive)}</b>. ${RESETS[b.cause] ? esc(t(RESETS[b.cause])) : ''}</p>
      ${last === undefined ? '' : `<p class="${stuck ? 'bad' : ''}">${stuck ? `⚠ ${esc(t('Elle est restée bloquée'))} <b>${seconds(b.alive - b.last)}</b> ${esc(t('sur ce bloc :'))}` : esc(t('Dernier bloc joué :'))}</p>${go(last)}`}
      ${low ? `<p class="bad">⚠ ${esc(t('Il ne restait que'))} ${b.free} ${esc(t('octets de mémoire libre : c’est sans doute la cause.'))}</p>` : ''}
      ${b.path.length > 1 ? `<details><summary>${esc(t('Les blocs juste avant'))}</summary><ol class="lv-path">${b.path.slice(0, -1).map((n) => `<li>${go(n)}</li>`).join('')}</ol></details>` : ''}
      <p class="hint">${esc(t('Redémarrages depuis qu’elle est allumée :'))} ${b.restarts}</p>`;
  };
  const draw = (all = false) => {
    const live = same();
    if (all || feed.box !== boxShown) {
      boxShown = feed.box;
      q('.lv-box').innerHTML = boxShown && live ? report(boxShown) : `<p class="hint">${esc(t('Laisse ce programme dans la carte. Si elle se bloque ou redémarre, branche-la sans couper son courant et clique « Me relier sans renvoyer » : tu verras où elle s’est arrêtée.'))}</p>`;
    }
    if (all) {
      const vars = on?.vars ?? [];
      q('.lv-vars').innerHTML = vars.length ? `<table>${vars.map((v, i) => `<tr><td>${esc(v.label ?? v.name)}</td><td>${v.type === LIST_TYPE ? `<span data-v="${i}">—</span>` : `<input data-v="${i}" ${v.type === TEXT_TYPE ? 'maxlength="30"' : 'inputmode="decimal"'} aria-label="${esc(v.label ?? v.name)}" value="—">`}</td></tr>`).join('')}</table>` : `<p class="hint">${esc(t('Le programme n’a pas de variable.'))}</p>`;
      const list = [...tuned].map((id) => ws.getBlockById(id)).filter((b) => !!b) as Blockly.Block[];
      q('.lv-tunes').innerHTML = (list.length ? list.map((b) => {
        const v = Number(b.getFieldValue('NUM')), k = on?.tunes.indexOf(b.id) ?? -1, max = Math.max(10, Math.abs(v) * 4), par = b.getParent();
        return `<div class="lv-tune" data-id="${esc(b.id)}"><button class="lv-go" data-id="${esc(b.id)}">${esc(par ? sentence(par) : String(v))}</button><div><input type="range" min="${v < 0 ? -max : 0}" max="${max}" step="${v % 1 ? 0.1 : 1}" value="${v}" aria-label="${esc(t('Valeur'))}"${k < 0 ? ' disabled' : ''}><input type="number" step="any" value="${v}" aria-label="${esc(t('Valeur'))}"${k < 0 ? ' disabled' : ''}><button data-a="untune" title="${esc(t('Ne plus régler en direct'))}">✕</button></div>${k < 0 ? `<p class="hint">${esc(t('Renvoie le programme pour régler ce nombre.'))}</p>` : ''}</div>`;
      }).join('') + `<button data-a="keep" class="primary">✔ ${esc(t('Écrire ces valeurs dans les blocs'))}</button>` : '') + `<p class="hint">${esc(t('Clic droit sur un bloc qui contient un nombre › « Régler en direct sur la vraie carte ».'))}</p>`;
    }
    if (live) {
      for (const [i, v] of feed.values) {
        const el = box.querySelector<HTMLInputElement>(`[data-v="${i}"]`);
        if (el && el !== document.activeElement) 'value' in el ? el.value !== v && (el.value = v) : ((el as HTMLElement).textContent = v);
      }
      showVarBadges(null, on!.vars.map((v, i) => `${v.label ?? v.name} = ${feed.values.get(i) ?? '…'}`).join('\n'));
      for (const [k, v] of feed.tunes) {
        const row = box.querySelector<HTMLElement>(`.lv-tune[data-id="${CSS.escape(on!.tunes[k] ?? '')}"]`);
        if (row && !row.contains(document.activeElement)) row.querySelectorAll<HTMLInputElement>('input').forEach((el) => (el.value = v));
      }
      if (feed.block !== shownBlock) ws.highlightBlock(on!.ids[(shownBlock = feed.block)] ?? null);
      if (feed.address) {
        const field = box.querySelector<HTMLInputElement>('[data-w=address]'), phone_ = box.querySelector('.lv-phone');
        if (field && phone_ && !phone_.textContent) {
          field.value = feed.address;
          store('blocs-wifi-adresse', feed.address);
          phone_.innerHTML = `📱 ${esc(t('Sur le téléphone (même réseau) :'))} <b>http://${esc(feed.address)}:8080</b>`;
        }
      }
      if (wifiNow) feed.draw();
    }
    const pre = q('.lv-text');
    if (pre.textContent !== said) (pre.textContent = said), (pre.scrollTop = pre.scrollHeight);
  };
  const setTune = (row: HTMLElement, v: number) => {
    const k = on?.tunes.indexOf(row.dataset.id!) ?? -1;
    if (k < 0 || !Number.isFinite(v)) return;
    clearTimeout(tuneTimer);
    tuneTimer = window.setTimeout(() => order(`r${k}=${v}`), 60);
  };
  let tuneTimer = 0;
  // what moves in the screen editor goes to the board until it answers that it has it; then the board draws its screen again
  const wanted = new Map<number, number>();
  let moved = 0, drawn = true, changed = false, looked = '';
  const follow = window.setInterval(() => {
    if (!same()) return;
    for (const [k, v] of wanted) if (feed.tunes.has(k) && Math.abs(Number(feed.tunes.get(k)) - v) < 0.01) wanted.delete(k);
    for (const [k, v] of [...wanted].slice(0, 4)) order(`r${k}=${v}`);
    if (!drawn && !wanted.size && performance.now() - moved > 450) (drawn = true), order('z');
  }, 90);
  const esp = onEsp();
  const timer = window.setInterval(() => (onEsp() === esp ? draw() : livePanel?.close()), 120); // another board: another panel
  livePanel = {
    refresh: () => draw(true),
    number: (id, v) => {
      const k = on?.tunes.indexOf(id) ?? -1;
      if (k < 0 || !same() || !onScreen(ws.getBlockById(id)!)) return;
      wanted.set(k, v), feed.tunes.delete(k);
      (moved = performance.now()), (drawn = false);
    },
    link: () => {
      if (!same()) return 'off';
      // the program itself is another one: a text, a colour or a new element is not in the board
      const now = lastXmlMark();
      if (now !== looked) (looked = now), (changed = !!on!.same && liveProgram(null, on!.tunes).made.same !== on!.same);
      return changed ? 'old' : 'on';
    },
    close: () => {
      clearInterval(timer), clearInterval(ask), clearInterval(follow);
      link.stop();
      box.remove();
      showVarBadges(null);
      if (!runner) ws.highlightBlock(null);
      livePanel = null;
      panels.close('live');
    },
  };
  box.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement, row = el.closest<HTMLElement>('.lv-tune');
    if (!row) return;
    row.querySelectorAll('input').forEach((x) => x !== el && (x.value = el.value));
    if (el.value.trim()) setTune(row, Number(el.value));
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement, i = el.dataset.v;
    if (i === undefined || !same()) return;
    const text = on!.vars[Number(i)].type === TEXT_TYPE;
    const v = text ? el.value : el.value.trim().replace(',', '.');
    if (text || (v && Number.isFinite(Number(v)))) order(`v${i}=${v}`);
    el.blur();
  });
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') livePanel?.close();
    else if (e.key === 'Enter' && (e.target as HTMLElement).dataset.v) (e.target as HTMLElement).blur();
  };
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!el) return;
    const id = el.dataset.b !== undefined ? on?.ids[Number(el.dataset.b)] : el.dataset.id;
    if (id && ws.getBlockById(id)) return ws.centerOnBlock(id), (ws.getBlockById(id) as Blockly.BlockSvg).select();
    const a = el.dataset.a;
    if (a === 'close') livePanel?.close();
    else if (a === 'join') join();
    else if (a === 'wifi') {
      const address = q<HTMLInputElement>('[data-w=address]').value.trim();
      if (address) store('blocs-wifi-adresse', address);
      join(address || '?');
    } else if (a === 'untune') tuned.delete(el.closest<HTMLElement>('.lv-tune')!.dataset.id!), scheduleSave(), draw(true);
    else if (a === 'keep') {
      Blockly.Events.setGroup(true);
      box.querySelectorAll<HTMLElement>('.lv-tune').forEach((row) => {
        const v = row.querySelector<HTMLInputElement>('input[type=number]')!.value;
        if (v !== '' && Number.isFinite(Number(v))) ws.getBlockById(row.dataset.id!)?.setFieldValue(v, 'NUM');
      });
      Blockly.Events.setGroup(false);
      setStatus(t('Valeurs écrites dans les blocs'), 'ok');
    }
  };
  screens();
  draw(true);
}
$('#board-live').onclick = livePanelOpen;

/** « Dépanneur d’écran I2C » */
function screenFixDialog() {
  document.getElementById('scrfix-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'scrfix-dlg';
  box.className = 'modal-dlg';
  const hex = (n: number) => '0x' + n.toString(16).toUpperCase();
  const code = () => screenTestCode(pinCode(board.sda), pinCode(board.scl));
  const wants = ed.circuit.parts.filter((p) => (p.type === 'lcd' && p.lcdBus !== 'parallele') || p.type === 'oled');
  box.innerHTML = `<div class="dr-panel cal-panel sf-panel"><div class="dr-head"><b>🩺 ${esc(t('Dépanneur d’écran I2C'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="bl-host"></div><div class="sf-out"></div>
    <details class="sf-hand"><summary>${esc(t('Pas de carte branchée ici ? Dis ce que montre l’écran'))}</summary>
      <div class="cal-part" data-kind="lcd"><b>${esc(t('Écran LCD (lettres)'))}</b><div class="sf-sights">${LCD_SIGHTS.filter((s) => s.advice).map((s) => `<button data-see="${s.id}">${esc(t(s.label))}</button>`).join('')}</div><div class="sf-say"></div></div>
      <div class="cal-part" data-kind="oled"><b>${esc(t('Écran OLED (dessins)'))}</b><div class="sf-sights"><button data-see="noir">${esc(t('Il reste noir'))}</button><button data-say="${esc(t('Ton écran a la puce SH1106 (souvent les 1,3 pouce) : clique l’écran du montage, puis « Puce » → SH1106.'))}">${esc(t('Image décalée ou bande de neige'))}</button><button data-say="${esc(t('Ton écran est un 128×32 : clique l’écran du montage, puis choisis 128×32.'))}">${esc(t('Une ligne sur deux'))}</button></div><div class="sf-say"></div></div>
    </details></div>`;
  document.body.appendChild(box);
  const out = box.querySelector<HTMLElement>('.sf-out')!;
  let shown = '';
  let found: number[] = [];
  const card = (a: number) => {
    const kind = isOledAddress(a) ? 'oled' : isLcdAddress(a) ? 'lcd' : '';
    if (!kind) return `<div class="cal-part"><b>${hex(a)}</b> — ${esc(t(otherModule(a)))}</div>`;
    return `<div class="cal-part" data-addr="${a}" data-kind="${kind}"><div class="cal-head"><b>✔ ${kind === 'lcd' ? t('Écran LCD') : t('Écran OLED')} ${esc(t('trouvé à l’adresse'))} ${hex(a)}</b></div>
      ${kind === 'oled' ? `<div class="sf-pics">${[0, 1, 2].map((i) => `<canvas data-pic="${i}"></canvas>`).join('')}</div><p class="hint">${esc(t('L’écran montre ces trois images l’une après l’autre (3 secondes chacune).'))}</p>` : ''}
      <div>${esc(t('Que vois-tu sur l’écran ?'))}</div><div class="sf-sights">${(kind === 'lcd' ? LCD_SIGHTS : OLED_SIGHTS).map((s) => `<button data-see="${s.id}">${esc(t(s.label))}</button>`).join('')}</div><div class="sf-say"></div></div>`;
  };
  const render = (m: Measures) => {
    if (!m.bus) return;
    const key = JSON.stringify([m.bus, m.lines, m.swapped]);
    if (key === shown) return; // the buttons must stay under the mouse
    shown = key;
    found = m.bus;
    const adv = m.bus.length ? null : wiresAdvice(m.lines, m.swapped, pinName(board.sda), pinName(board.scl));
    out.innerHTML = adv ? `<div class="cal-part sf-bad">⚠ ${esc(t(adv.text))}<p class="hint">${esc(t('Corrige le fil : le résultat change tout seul.'))}</p></div>` : m.bus.map(card).join('');
    out.querySelectorAll<HTMLCanvasElement>('[data-pic]').forEach((cv) => oledPicture(cv, Number(cv.dataset.pic)));
  };
  const link = boardLink(box, render, () => ((shown = ''), (out.innerHTML = '')), {
    code, start: t('Tester l’écran sur la vraie carte'), live: t('La carte cherche les écrans en direct'),
    hint: t('Branche la carte en USB. Un petit programme de test remplace le tien : il vérifie les deux fils, trouve l’adresse et affiche une image. Ton sketch n’est pas modifié.'),
  });
  const close = () => (link.stop(), box.remove());
  /** Puts what was learnt in the project: the matching screen, or a new one. */
  const apply = (type: 'lcd' | 'oled', addr: number, set: NonNullable<Sight['set']>) => {
    const same = wants.filter((p) => p.type === type && ed.circuit.parts.includes(p));
    const p = same.find((x) => i2cOf(x) === addr) ?? same.find((x) => !found.includes(i2cOf(x)!));
    const patch: Partial<CPart> = { i2cAddr: addr, ...(type === 'lcd' ? { rows: set.rows } : { oledChip: set.oledChip, oledRows: set.oledRows }) };
    if (p) {
      const old = { a: i2cOf(p), r: p.rows, c: p.oledChip, h: p.oledRows === 32 ? 32 : undefined };
      const same = old.a === addr && old.r === patch.rows && old.c === patch.oledChip && old.h === patch.oledRows;
      if (!same) ed.patchPart(p, patch);
      refreshCode();
      return same ? t('Ton projet a déjà les bons réglages. Remets ton programme sur la carte.') : `${partLabel(ed.circuit, p)} : ${t('réglé dans ton projet')} (${hex(addr)}). ${t('Remets ton programme sur la carte.')}`;
    }
    const made = ed.addFunction(type, undefined, undefined, true, patch);
    wants.push(made);
    refreshCode();
    return `${partLabel(ed.circuit, made)} : ${t('ajouté au montage')} (${hex(addr)}).`;
  };
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return close();
    const row = el?.closest<HTMLElement>('.cal-part');
    if (!row || !(el!.dataset.see || el!.dataset.say)) return;
    row.querySelectorAll('.sf-sights button').forEach((b) => b.classList.toggle('on', b === el));
    const s = [...LCD_SIGHTS, ...OLED_SIGHTS].find((x) => x.id === el!.dataset.see);
    const say = row.querySelector<HTMLElement>('.sf-say')!;
    const good = !!s?.set && !!row.dataset.addr;
    say.textContent = el!.dataset.say ?? (good ? '✔ ' + apply(row.dataset.kind as 'lcd' | 'oled', Number(row.dataset.addr), s!.set!) : t(s?.advice ?? ''));
    say.className = 'sf-say' + (good ? ' ok' : '');
  };
}
/** The same for a colour screen (SPI): the wirings are tried one after the other. */
function tftFixDialog(p: CPart) {
  document.getElementById('scrfix-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'scrfix-dlg';
  box.className = 'modal-dlg';
  const chipNow = onEsp() ? chip() : '', pins = analyze(ed.circuit, null).sim.mods.find((m) => m.id === p.id)?.pins, KEYS = ['SCK', 'MOSI', 'CS', 'D/C', 'RST'] as const;
  const printed: Record<string, string> = p.tftChip ? tftPinNames(p.tftChip) : { RST: 'RESET', 'D/C': 'DC/RS' };
  const label = (k: string) => printed[k] ?? k;
  const at = { ...pins, SCK: pins?.SCK ?? board.sck, MOSI: pins?.MOSI ?? board.mosi } as Record<string, number>;
  const ready = !!pins && KEYS.every((k) => at[k] !== undefined);
  const by = (f: (n: number) => string) => Object.fromEntries(KEYS.map((k) => [k, f(at[k])])) as unknown as TftWires;
  // the board's I2C pins are tried too, unless the project uses them
  const used = ed.circuit.wires.some((w) => [w.a, w.b].some((x) => [pinName(board.sda), pinName(board.scl), board.sdaPin, board.sclPin].some((n) => x === 'uno:' + n)));
  const tries = ready ? tftTries(by(pinCode), used ? undefined : { sda: pinCode(board.sda), scl: pinCode(board.scl) }) : [];
  const names = ready ? by(/^(c3|s3)$/.test(chipNow) ? pinCode : pinName) : null;
  const [w, h] = tftDim(p), model = p.tftChip;
  const code = () => tftTestCode(tries, { w, h, madctl: model === 'st7735' ? '0xC0' : model ? '0x00' : '0x48', inv: (model === 'st7789') !== !!p.tftNeg ? '0x21' : '0x20', clock: p.tftSlow ? 'SPI.setClockDivider(SPI_CLOCK_DIV8);' : p.fast && onEsp() ? `SPI.setFrequency(${model === 'st7735' ? 20000000 : 40000000});` : 'SPI.setClockDivider(SPI_CLOCK_DIV2);' });
  const power = !model || model === 'st7735' ? t('Vérifie VCC, GND et LED (la lumière de l’écran).') : t('Vérifie VCC et GND.');
  box.innerHTML = `<div class="dr-panel cal-panel sf-panel"><div class="dr-head"><b>🩺 ${esc(t('Mon écran couleur reste vide'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${names ? `<div class="bl-host"></div>
    <div class="cal-part"><b>${esc(t('1. Compare avec tes vrais fils'))}</b><p class="hint">${esc(t('À gauche, ce qui est écrit sur l’écran. À droite, ce qui est écrit sur la carte. Les broches de l’écran et de la carte doivent être soudées : juste posées, elles ne font pas contact.'))}</p>
      <div class="sf-wires">${[['GND', 'GND'], ['VCC', model || onEsp() ? '3.3V' : '5V'], ...KEYS.map((k) => [k, names[k]])].map(([k, v]) => `<span><b>${esc(label(k))}</b> → ${esc(v)}</span>`).join('')}</div></div>
    <div class="cal-part"><b>${esc(t('2. Lance le test et regarde le vrai écran'))}</b><p class="hint sf-now">${esc(t('Des numéros passent l’un après l’autre, environ 4 secondes chacun. Clique sur le premier qui apparaît sur l’écran.'))}</p>
      <div class="sf-sights">${tries.map((_, i) => `<button class="sf-num" data-try="${i}" style="background:${TRY_COLORS[i][1]}">${i + 1}</button>`).join('')}</div>
      <div class="sf-sights"><button data-no="light">${esc(t('De la lumière, mais jamais de numéro'))}</button><button data-no="dark">${esc(t('Tout noir, aucune lumière'))}</button></div><div class="sf-say"></div></div>`
    : `<div class="cal-part sf-bad">⚠ ${esc(t('Cet écran n’est pas branché dans ton montage : branche-le d’abord (bouton « Câbler »).'))}</div>`}</div>`;
  document.body.appendChild(box);
  let tail = '';
  const link = names ? boardLink(box, () => {}, () => {}, {
    code, start: t('Tester l’écran sur la vraie carte'), live: t('La carte répond : regarde ton écran'),
    hint: t('Branche la carte en USB. Un petit programme de test remplace le tien. Ton sketch n’est pas modifié.'),
    raw: (data) => {
      tail = (tail + data).slice(-200);
      const n = [...tail.matchAll(/@essai (\d)[\r\n]/g)].pop()?.[1];
      if (n) box.querySelectorAll<HTMLElement>('[data-try]').forEach((b) => b.classList.toggle('sf-live', b.dataset.try === String(Number(n) - 1)));
      return !!n;
    },
  }) : null;
  const close = () => (link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || el?.dataset.a === 'close') return close();
    if (!el || !(el.dataset.try || el.dataset.no)) return;
    box.querySelectorAll('.sf-sights button').forEach((b) => b.classList.toggle('on', b === el));
    const say = box.querySelector<HTMLElement>('.sf-say')!, one = el.dataset.try ? tries[Number(el.dataset.try)] : null;
    if (one?.id === 'slow' && ed.circuit.parts.includes(p)) ed.patchPart(p, { tftSlow: true }), refreshCode();
    say.textContent = one ? '✔ ' + tftAdvice(one, label as (k: keyof TftWires) => string, names!)
      : el.dataset.no === 'dark' ? `${t('L’écran n’a pas de courant.')} ${power} ${t('Si tout est bon, essaie un autre fil, puis regarde les soudures.')}`
        : t('L’écran a du courant, mais ne reçoit rien. Vérifie un par un les 5 fils ci-dessus (un fil peut être coupé), puis les soudures des broches, sur l’écran et sur la carte.');
    say.className = 'sf-say' + (one ? ' ok' : '');
  };
}
/* ---- « Photo vers écran » ---- */
function photoToScreen(file?: File, part?: string) {
  const list = ed.circuit.parts.filter((p) => screenKind(p) === 'oled' || screenKind(p) === 'tft');
  if (!list.length) {
    setStatus(t('Ajoute d’abord un écran OLED ou couleur au montage : un LCD ne montre que des lettres.'), 'err');
    return;
  }
  const avr = !onEsp(), max = mem.flash && mem.flashMax ? mem.flashMax : ({ uno: 32256, nano: 30720, mega: 253952, megapro: 253952 } as Record<string, number>)[board.id] ?? 1310720;
  const kept = state.photos.reduce((s, p) => s + photoSize(p), 0);
  photoDialog({
    screens: list.map((p) => { const g = screenGrid(p); return { part: p, label: partLabel(ed.circuit, p), kind: g.kind as 'oled' | 'tft', w: g.w, h: g.h }; }),
    // before the first compiling: about what a program with a screen takes
    room: { max, used: mem.flash || (avr ? 13000 : 330000) + kept, one: board.id === 'uno' || board.id === 'nano' ? 30000 : 400000 },
    add: (p: Photo, id, x, y) => {
      if (state.photos.some((q) => q.name === p.name)) p.name = `${p.name} ${state.photos.length + 1}`;
      state.photos.push(p);
      addToProgram({ type: 'photo_show', fields: { PART: id, PHOTO: p.id }, inputs: { X: { shadow: { type: 'math_number', fields: { NUM: x } } }, Y: { shadow: { type: 'math_number', fields: { NUM: y } } } } }, 'SETUP');
      scheduleSave();
      refreshCode();
      setStatus(`« ${p.name} » ${t('est dans ton programme, au démarrage.')}`, 'ok');
    },
  }, file, part);
}
for (const [type, f] of [['dragover', (e: DragEvent) => e.dataTransfer?.types.includes('Files') && e.preventDefault()], ['drop', (e: DragEvent) => {
  const pic = Array.from(e.dataTransfer?.files ?? []).find((x) => x.type.startsWith('image/'));
  if (pic && !document.querySelector('.modal-dlg')) e.preventDefault(), e.stopPropagation(), photoToScreen(pic);
}]] as const) document.addEventListener(type, f as (e: Event) => void);

/* ---- « Réglage guidé d'un écran »: a test picture on the real screen, corrected at once by what the person says ---- */
const canTune = (p: CPart) => p.type === 'oled' || p.type === 'tft';
function tuneScreen(only?: CPart) {
  const p = only ?? ed.circuit.parts.find(canTune);
  if (!p) return;
  document.getElementById('scrfix-dlg')?.remove();
  const box = document.createElement('div'), tft = p.type === 'tft', graphic = p.oledChip === 'st7567';
  box.id = 'scrfix-dlg';
  box.className = 'modal-dlg';
  let s: Tune = tuneOf(p), live = false, waiting = 0, tail = '';
  const past: Tune[] = [];
  const pins = analyze(ed.circuit, null).sim.mods.find((m) => m.id === p.id)?.pins, wired = !tft || (!!pins && ['CS', 'D/C', 'RST'].every((k) => pins[k] !== undefined));
  const named: Record<string, string> = tft ? (wired ? { CS: pinCode(pins!.CS!), 'D/C': pinCode(pins!['D/C']!), RST: pinCode(pins!.RST!) } : {}) : onEsp() ? { SDA: pinCode(board.sda), SCL: pinCode(board.scl) } : {};
  const [W, H] = tft ? tftDim(p) : [128, s.low ? 32 : 64];
  type Sight = [id: string, label: string, warp: Parameters<typeof drawMire>[4], fix: (() => void) | null];
  const sights: Sight[] = [
    ...(tft ? [['swap', 'Le rouge et le bleu sont échangés', { swap: true }, () => (s.swap = !s.swap)], ['neg', 'Tout est en négatif', { neg: true }, () => (s.neg = !s.neg)]] as Sight[] : []),
    ['flip', 'L’image est à l’envers', { flip: true }, () => (s.flip = !s.flip)], ['mirror', 'L’image est en miroir', { mirror: true }, () => (s.mirror = !s.mirror)],
    ...(graphic ? [] : [['shift', 'Elle est décalée, avec un bord brouillé', { shift: true }, tft ? null : () => (s.sh = !s.sh)]] as Sight[]),
    ...(tft ? [['noise', 'Il y a des points faux', { noise: true }, () => (s.slow = true)]] as Sight[] : graphic ? [] : [['half', 'Elle est écrasée, une ligne sur deux', { half: true }, () => ((s.low = !s.low), (s.sh = false))]] as Sight[]),
  ];
  box.innerHTML = `<div class="dr-panel cal-panel sf-panel tn-panel"><div class="dr-head"><b>${esc(t('Régler le vrai écran'))} : ${esc(partLabel(ed.circuit, p))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${wired ? `<div class="bl-host"></div>
    <div class="tn-body" inert><figure><canvas data-w="good"></canvas><figcaption>${esc(t('Ce que tu dois voir'))}</figcaption></figure>
      <div class="tn-ask"><b>${esc(t('Et sur ton vrai écran ?'))}</b>
        <button class="primary tn-same" data-see="same">✓ ${esc(t('Exactement pareil'))}</button>
        <div class="tn-move" hidden><span>${esc(t('Pousse l’image jusqu’à voir le cadre blanc en entier'))}</span><div>${[['0,-1', '↑'], ['-1,0', '←'], ['1,0', '→'], ['0,1', '↓']].map(([d, l]) => `<button data-move="${d}">${l}</button>`).join('')}</div></div>
        <div class="tn-say" role="status"></div><button data-a="back" hidden>↶ ${esc(t('Annuler le dernier réglage'))}</button>
        <div class="tn-sights">${sights.map(([id, l, w]) => `<button data-see="${id}"><canvas data-w='${JSON.stringify(w)}'></canvas><span>${esc(t(l))}</span></button>`).join('')}
          <button data-see="none"><i class="tn-void"></i><span>${esc(t('Rien du tout'))}</span></button></div></div></div>`
    : `<div class="cal-part sf-bad">⚠ ${esc(t('Cet écran n’est pas branché dans ton montage : branche-le d’abord (bouton « Câbler »).'))}</div>`}</div>`;
  document.body.appendChild(box);
  box.querySelectorAll<HTMLCanvasElement>('canvas').forEach((cv) => drawMire(cv, tft, W, H, cv.dataset.w === 'good' ? {} : JSON.parse(cv.dataset.w!)));
  const say = (text: string, cls = '') => { const el = box.querySelector<HTMLElement>('.tn-say'); if (el) (el.textContent = text), (el.className = 'tn-say ' + cls); };
  const send = () => {
    clearTimeout(waiting);
    say(t('J’essaie sur ton écran…'), 'busy');
    vscode.postMessage({ type: 'probe', op: 'write', text: tuneOrder(p, s) });
    waiting = window.setTimeout(() => say(t('La carte n’a pas répondu. Appuie sur son bouton RESET (RST), puis essaie encore.'), 'bad'), 6000);
    box.querySelector<HTMLElement>('[data-a=back]')!.hidden = !past.length;
  };
  const link = wired ? boardLink(box, () => {}, () => { live = false; box.querySelector('.tn-body')!.setAttribute('inert', ''); }, {
    code: () => tuneCode(p, s, named, W, H), start: t('Montrer l’image de test'), live: t('La carte est prête : regarde ton écran'),
    hint: t('Branche la carte en USB. Un petit programme de test remplace le tien. Ensuite, chaque réglage se voit tout de suite sur le vrai écran.'),
    raw: (data) => {
      tail = (tail + data).slice(-300);
      const at = [...tail.matchAll(/@adresse (\d+)[\r\n]/g)].pop()?.[1], ready = /@pret/.test(tail) || !!at;
      if (at) s.addr = Number(at);
      if (/@ok/.test(tail)) clearTimeout(waiting), say(t('C’est fait. Et maintenant, que vois-tu ?'), 'ok'), (tail = '');
      if (/@rien[\r\n]/.test(tail) && !at) say(t('La carte ne trouve pas l’écran sur ses fils SDA et SCL. Clique sur « Rien du tout ».'), 'bad');
      if ((ready || /@rien/.test(tail)) && !live) (live = true), box.querySelector('.tn-body')!.removeAttribute('inert');
      return ready;
    },
  }) : null;
  const close = () => (clearTimeout(waiting), link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), move = b?.dataset.move?.split(',').map(Number), id = b?.dataset.see;
    if (e.target === box || b?.dataset.a === 'close') return close();
    if (b?.dataset.a === 'back') return (s = past.pop()!), send();
    if (move) return past.push({ ...s }), (s.x = Math.max(0, Math.min(80, s.x + move[0]))), (s.y = Math.max(0, Math.min(80, s.y + move[1]))), send();
    if (!id) return;
    const mover = box.querySelector<HTMLElement>('.tn-move')!;
    if (id === 'none') return close(), void (tft ? tftFixDialog(p) : screenFixDialog());
    if (id === 'same') {
      const patch = tunePatch(p, s), changed = Object.entries(patch).some(([k, v]) => JSON.stringify((p as any)[k] ?? (k === 'i2cAddr' ? 0x3c : undefined)) !== JSON.stringify(v));
      if (changed && ed.circuit.parts.includes(p)) ed.patchPart(p, patch), refreshCode(), scheduleSave();
      return say(changed ? t('Réglé dans ton projet. Clique sur « Remettre mon programme ».') : t('Ton projet avait déjà les bons réglages. Clique sur « Remettre mon programme ».'), 'ok');
    }
    const fix = sights.find((x) => x[0] === id)![3];
    mover.hidden = !!fix;
    if (!fix) return say('');
    past.push({ ...s }), fix(), send();
  };
}
/* ---- « Un composant ne marche pas » : the same help as for the screens, for everything else (partfix.ts) ---- */
/** The pins of a component, as they are written in the code. */
function fixPins(p: CPart): Pins {
  const sim = analyze(ed.circuit, null).sim, has = <T extends { id: string }>(l: T[]) => l.find((x) => x.id === p.id);
  const one = (o: Record<string, number | null | undefined>): Pins => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [k, pinCode(v as number)]));
  const d = has(sim.displays), u = has(sim.ultrasonics), c = has(sim.rgbs), li = has(sim.lights) ?? has(sim.temps), po = has(sim.pots);
  if (d) return one({ DATA: d.data, CLOCK: d.clock, LATCH: d.latch });
  if (u) return one({ TRIG: u.trig, ECHO: u.echo });
  if (c) return one({ R: c.r, G: c.g, B: c.b });
  if (li) return one({ [p.type === 'light' ? 'AO' : p.type === 'temp' ? 'OUT' : 'AOUT']: A + li.channel });
  if (po) return one({ SIG: A + po.channel });
  const s = has(sim.leds) ?? has(sim.buttons) ?? has(sim.buzzers) ?? has(sim.servos);
  if (s) return one({ PIN: s.pin });
  const m = has(sim.mods)?.pins ?? {}, ideal = Object.values(pinNeeds(p));
  return one({ ...(ideal.includes('sda') ? { SDA: board.sda, SCL: board.scl } : {}), ...(ideal.includes('mosi') ? { MOSI: board.mosi, MISO: board.miso, SCK: board.sck } : {}), ...m });
}
/** The strip lights up with the very blocks of the program. */
function stripPlan(p: CPart, pin: string): FixPlan {
  const colours: [string, string][] = [['rouge', '255,0,0'], ['vert', '0,255,0'], ['bleu', '0,0,255']];
  const blocks: any[] = colours.flatMap(([, COLOR], i) => [
    { type: 'arduino_serial_print', inputs: { TEXT: { block: { type: 'text', fields: { TEXT: `@essai ${i + 1}` } } } } },
    { type: 'comp_strip_fill', fields: { PART: p.id, COLOR } }, { type: 'arduino_delay', inputs: { MS: { block: { type: 'math_number', fields: { NUM: 2500 } } } } }]);
  for (let k = blocks.length - 1; k > 0; k--) blocks[k - 1].next = { block: blocks[k] };
  const hw = new Blockly.Workspace(), light = state.light;
  let code = '';
  state.light = false;
  state.circuit = ed.circuit;
  state.sim = analyze(ed.circuit, null).sim;
  try {
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', inputs: { LOOP: { block: blocks[0] } } }] } }, hw);
    code = arduino.workspaceToCode(hw);
  } finally {
    hw.dispose();
    state.light = light;
  }
  return { code, todo: t('Une seule couleur à la fois. Pour chaque étape, clique sur la couleur que tu vois.'), look: { kind: 'each', steps: colours.map((c) => c[0]), options: [['R', 'Rouge', '#e5484d'], ['G', 'Vert', '#30a46c'], ['B', 'Bleu', '#3b82f6'], ['all', 'Des couleurs au hasard'], ['none', 'Rien']] }, answer: (a) => stripAnswer(a, pin), none: '' };
}
/** Components with a test of their own (the screens have their button already). */
const canFix = (p: CPart) => p.type === 'strip' || !!partPlan({ type: p.type, pins: fixPins(p), avr: true, vcc: '' });
function partFixPicker() {
  const parts = ed.circuit.parts.filter((p) => !['resistor', 'breadboard', 'alim', 'custom'].includes(p.type));
  if (!parts.length) return void setStatus(t('Il n’y a pas encore de composant dans le montage.'), 'err');
  if (parts.length === 1) return partFixDialog(parts[0]);
  const box = document.createElement('div');
  box.id = 'scrfix-dlg';
  box.className = 'modal-dlg';
  box.innerHTML = `<div class="dr-panel cal-panel"><div class="dr-head"><b>${esc(t('Quel composant ne marche pas ?'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div><div class="pf-list">${parts.map((p) => `<button data-p="${esc(p.id)}">${esc(partLabel(ed.circuit, p))}</button>`).join('')}</div></div>`;
  document.getElementById('scrfix-dlg')?.remove();
  document.body.appendChild(box);
  box.querySelector<HTMLElement>('[data-p]')!.focus();
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && box.remove());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button'), p = parts.find((x) => x.id === el?.dataset.p);
    if (e.target === box || el?.dataset.a || p) box.remove();
    if (p) partFixDialog(p);
  };
}
function partFixDialog(p: CPart) {
  if (p.type === 'tft') return tftFixDialog(p);
  if (p.type === 'oled' || (p.type === 'lcd' && p.lcdBus !== 'parallele')) return screenFixDialog();
  document.getElementById('scrfix-dlg')?.remove();
  const pins = fixPins(p), name = partLabel(ed.circuit, p), printed = new Map(Array.from({ length: 70 }, (_, n) => [pinCode(n), pinName(n)]));
  let plan: FixPlan | null = null;
  if (p.type === 'strip') plan = pins.DIN ? stripPlan(p, printed.get(pins.DIN) ?? pins.DIN) : null;
  else plan = partPlan({ type: p.type, pins, anode: p.anode, address: i2cOf(p) ?? undefined, digits: p.digits, avr: !onEsp(), toPrint: (x) => printed.get(x) ?? x, vcc: onEsp() ? t('3,3 V ou 5 V') : '5 V' });
  const box = document.createElement('div'), guide = wiringGuide(ed.circuit, p).filter((g) => g.now && !/^NC/.test(g.pin));
  box.id = 'scrfix-dlg';
  box.className = 'modal-dlg';
  const look = plan?.look, answers: Record<number, string> = {};
  const seg = (k: string, x: number, y: number, w: number, h: number) => `<rect data-v="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"><title>${k}</title></rect>`;
  const drawn = `<svg class="pf-seg" viewBox="0 0 74 112" role="group">${seg('A', 14, 4, 38, 9)}${seg('B', 53, 12, 9, 38)}${seg('C', 53, 60, 9, 38)}${seg('D', 14, 99, 38, 9)}${seg('E', 4, 60, 9, 38)}${seg('F', 4, 12, 9, 38)}${seg('G', 14, 51, 38, 9)}${seg('DP', 65, 99, 9, 9)}</svg>`;
  const pad = !look ? '' : look.kind === 'number' ? `<div class="sf-sights">${Array.from({ length: look.count }, (_, i) => `<button class="sf-num pf-num" data-n="${i + 1}">${i + 1}</button>`).join('')}</div><div class="sf-sights"><button data-none="1">${esc(t('Je ne vois aucun numéro'))}</button></div>`
    : look.kind === 'now' ? `<div class="sf-sights">${Array.from({ length: look.count }, (_, i) => `<span class="pf-step" data-step="${i + 1}">${esc(t(look.steps?.[i] ?? `essai ${i + 1}`))}</span>`).join('')}</div><div class="sf-sights"><button class="primary" data-now="1">${esc(t(look.label))}</button><button data-end="1">${esc(t('J’ai fini'))}</button><button data-none="1">${esc(t('Rien du tout'))}</button></div>`
      : `<div class="sf-sights">${look.steps.map((x, i) => `<span class="pf-step" data-step="${i + 1}">${esc(t(x))}</span>`).join('')}</div><div class="pf-ask">${look.segments ? drawn : ''}<div class="sf-sights">${look.segments ? '' : look.options.map(([v, l, c]) => `<button data-v="${v}">${c ? `<i style="background:${c}"></i>` : ''}${esc(t(l))}</button>`).join('')}${look.segments ? `<button data-v="none">${esc(t('Aucun'))}</button><button data-v="all">${esc(t('Tous sauf un'))}</button>` : ''}</div></div>`;
  box.innerHTML = `<div class="dr-panel cal-panel sf-panel"><div class="dr-head"><b>${esc(name)} : ${esc(t('ça ne marche pas'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${plan ? '<div class="bl-host"></div>' : `<div class="cal-part sf-bad">${esc(Object.keys(pins).length ? t('Ce composant n’a pas de test automatique : compare ses fils un par un.') : t('Ce composant n’est pas branché dans ton montage : branche-le d’abord (bouton « Câbler »).'))}</div>`}
    ${plan ? `<div class="cal-part"><b>${esc(t('1. Lance le test'))}</b><p class="hint">${esc(t(plan.todo))}</p>${pad}<div class="sf-say" role="status"></div></div>` : ''}
    <div class="cal-part"><b>${esc(plan ? t('2. Compare avec tes vrais fils') : t('Compare avec tes vrais fils'))}</b><div class="sf-wires">${guide.map((g) => `<span><b>${esc(g.pin)}</b> → ${esc(g.now)}</span>`).join('')}</div></div></div>`;
  document.body.appendChild(box);
  let rest = '', step = 0, over = false, last = 0;
  const lines: string[] = [];
  const say = (r: Say) => {
    over = true;
    const el = box.querySelector<HTMLElement>('.sf-say')!;
    el.className = 'sf-say' + (r.ok ? ' ok' : '');
    el.textContent = (r.ok ? '✔ ' : '') + t(r.text);
    if (!r.fix) return;
    const b = document.createElement('button');
    b.className = 'primary';
    b.textContent = t(r.fix.label);
    b.onclick = () => {
      if (!ed.circuit.parts.includes(p)) return;
      ed.patchPart(p, r.fix!.do === 'anode' ? { anode: p.anode ? undefined : true } : { i2cAddr: r.fix!.value });
      refreshCode();
      close();
      partFixDialog(p);
    };
    el.append(document.createElement('br'), b);
  };
  const link = plan ? boardLink(box, () => {}, () => {
    rest = '', step = 0, over = false, lines.length = 0;
    for (const k of Object.keys(answers)) delete answers[Number(k)];
    box.querySelectorAll('.on, .sf-live').forEach((x) => x.classList.remove('on', 'sf-live'));
    box.querySelector('.sf-say')!.textContent = '';
  }, {
    code: () => plan!.code, start: t('Tester sur la vraie carte'), live: t('La carte répond : le test tourne'),
    hint: t('Branche la carte en USB. Un petit programme de test remplace le tien. Ton sketch n’est pas modifié.'),
    raw: (data) => {
      const all = (rest + data).split(/\r?\n/);
      rest = all.pop()!;
      for (const l of all) {
        const n = /^@essai (\d+)/.exec(l)?.[1];
        if (n) {
          step = Number(n);
          if (step) last = step;
          box.querySelectorAll<HTMLElement>('[data-step], [data-n]').forEach((b) => b.classList.toggle('sf-live', (b.dataset.step ?? b.dataset.n) === n));
        } else if (l.startsWith('@')) lines.push(l);
      }
      if (lines.length > 400) lines.splice(0, lines.length - 400);
      const r = !over && plan!.heard?.(lines);
      if (r) say(r);
      return all.some((l) => l.startsWith('@'));
    },
  }) : null;
  const close = () => (link?.stop(), box.remove());
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button, rect'), d = el?.dataset;
    if (e.target === box || d?.a === 'close') return close();
    if (!d || !plan || !look) return;
    const mark = (n: number, text = '') => { const x = box.querySelector<HTMLElement>(`[data-step="${n}"]`); if (x) x.classList.add('on'), (x.title = text); };
    if (d.none) return say({ ok: false, text: plan.none });
    if (d.n) return say(plan.answer!({ [Number(d.n)]: '1' }));
    if (d.now) {
      if (!step) return setStatus(t('Clique pendant que ça marche, pas entre deux essais.'), 'err');
      answers[step] = '1';
      mark(step);
      if (look.kind === 'now' && look.count === 1) say(plan.answer!(answers));
    }
    if (d.end) return Object.keys(answers).length ? say(plan.answer!(answers)) : say({ ok: false, text: plan.none });
    if (d.v && look.kind === 'each') {
      const n = step || last;
      if (!n) return void (box.querySelector('.sf-say')!.textContent = t('Lance d’abord le test.'));
      answers[n] = d.v;
      mark(n, d.v);
      if (look.steps.every((_, i) => answers[i + 1])) say(plan.answer!(answers));
    }
  };
}
$('#part-fix').onclick = partFixPicker;
$('#screen-fix').onclick = () => {
  const p = ed.circuit.parts.find((x) => x.type === 'tft');
  if (p && !ed.circuit.parts.some((x) => (x.type === 'lcd' && x.lcdBus !== 'parallele') || x.type === 'oled')) tftFixDialog(p);
  else screenFixDialog();
};
$('#open-dash').onclick = () => dashboardEditor();
/* « Vue photo » : the montage drawn like a photo of the table (only the look changes) */
function setPhotoView(on: boolean) {
  $('#stage-wrap').classList.toggle('photo', on);
  $('#photo-view').classList.toggle('primary', on);
  try {
    localStorage.setItem('blocs-photo', on ? '1' : '0');
  } catch {
    /* only for now */
  }
}
$('#photo-view').onclick = () => setPhotoView(!$('#stage-wrap').classList.contains('photo'));
try {
  if (localStorage.getItem('blocs-photo') === '1') setPhotoView(true);
} catch {
  /* default view */
}
$('#open-fonts').onclick = () => openFonts(() => (scheduleSave(), refreshCode(), ws.refreshToolboxSelection()));
$('#bb-mount').onclick = () => {
  if (runner) stopSim();
  const { placed, skipped } = ed.mountOnBreadboard();
  state.circuit = ed.circuit;
  setTimeout(() => $('#fit').click(), 50); // show the board and the breadboard
  const names = (ids: string[]) => ids.map((id) => partLabel(ed.circuit, ed.circuit.parts.find((p) => p.id === id)!)).join(', ');
  setStatus(placed.length ? `${t('Sur la plaque')} : ${names(placed)}${skipped.length ? ` · ${t('pas de place pour')} ${names(skipped)}` : ''} (Ctrl+Z ${t('pour annuler')})` : t('Aucun petit composant à placer sur la plaque'), placed.length ? 'ok' : 'busy');
};

/* ---------------- Tidy the blocks ---------------- */
/** Blocks that never run: a piece left beside the programme (not under a « hat » block), and variables never used. */
function tidyBlocks() {
  const stray = ws.getTopBlocks(false).filter((b) => (b.previousConnection || b.outputConnection) && !b.isShadow());
  const unusedVars = ws.getAllVariables().filter((v) => !ws.getVariableUsesById(v.getId()).length);
  const disabled = ws.getAllBlocks(false).filter((b) => !b.isEnabled() && !stray.includes(b.getRootBlock())); // stray ones are already listed
  document.getElementById('tidy-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'tidy-dlg';
  const n = stray.reduce((k, b) => k + b.getDescendants(false).filter((x) => !x.isShadow()).length, 0);
  const item = (txt: string) => `<li>${esc(txt.length > 70 ? txt.slice(0, 70) + '…' : txt)}</li>`;
  box.innerHTML = `<div class="dr-panel" style="width:min(520px,94vw)"><div class="dr-head"><b>🧹 ${esc(t('Ranger les blocs'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    ${!stray.length && !unusedVars.length && !disabled.length ? `<p>✔ ${esc(t('Tout est propre : chaque bloc sert au programme.'))}</p>` : ''}
    ${stray.length ? `<div class="section-head">⚠ ${n} ${esc(t('bloc(s) oublié(s) hors du programme : ils ne font rien'))}</div><ul class="tidy-list">${stray.map((b) => item(b.toString())).join('')}</ul>
      <div class="insp-row"><button data-a="show">👁 ${esc(t('Les montrer'))}</button><button data-a="del" class="danger">🗑 ${esc(t('Les supprimer'))}</button></div>
      <p class="hint">${esc(t('Pour qu’un bloc serve, accroche-le dans « au démarrage », « répéter indéfiniment » ou une fonction.'))}</p>` : ''}
    ${disabled.length ? `<div class="section-head">${disabled.length} ${esc(t('bloc(s) désactivé(s)'))}</div><ul class="tidy-list">${disabled.slice(0, 8).map((b) => item(b.toString())).join('')}</ul>` : ''}
    ${unusedVars.length ? `<div class="section-head">${unusedVars.length} ${esc(t('variable(s) jamais utilisée(s)'))} : ${unusedVars.map((v) => esc(v.name)).join(', ')}</div><div class="insp-row"><button data-a="vars">🗑 ${esc(t('Les supprimer'))}</button></div>` : ''}
    <div class="insp-row" style="margin-top:8px"><button data-a="clean" class="primary">↕ ${esc(t('Aligner les blocs proprement'))}</button></div></div>`;
  document.body.appendChild(box);
  box.onclick = (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'close' || e.target === box) return box.remove();
    if (a === 'show') {
      box.remove();
      (stray[0] as Blockly.BlockSvg).select();
      ws.centerOnBlock(stray[0].id);
      return;
    }
    Blockly.Events.setGroup(true); // one Ctrl+Z undoes it all
    if (a === 'del') stray.forEach((b) => b.dispose(true));
    if (a === 'vars') unusedVars.forEach((v) => ws.deleteVariableById(v.getId()));
    if (a === 'clean') ws.cleanUp();
    Blockly.Events.setGroup(false);
    setStatus(a === 'clean' ? t('Blocs alignés') : t('Supprimé (Ctrl+Z pour annuler)'), 'ok');
    tidyBlocks();
  };
}
$('#tidy-blocks').onclick = () => tidyBlocks();
function searchBlocks() {
  let bar = document.getElementById('find-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'find-bar';
    bar.innerHTML = `<input placeholder="${esc(t('Chercher un bloc…'))}"><span class="hint"></span><button>✕</button>`;
    document.body.appendChild(bar);
    const input = bar.querySelector('input')!;
    let from = 0;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') bar!.remove();
      if (e.key !== 'Enter') return;
      const q = input.value.trim().toLowerCase();
      const hits = ws.getAllBlocks(true).filter((b) => b.toString().toLowerCase().includes(q));
      bar!.querySelector('span')!.textContent = hits.length ? `${(from % hits.length) + 1} / ${hits.length}` : t('rien');
      if (!hits.length) return;
      const b = hits[from++ % hits.length] as Blockly.BlockSvg;
      b.select();
      ws.centerOnBlock(b.id);
    });
    bar.querySelector('button')!.onclick = () => bar!.remove();
  }
  bar.querySelector('input')!.focus();
}

/* Dialogs redraw their inside on each click: the « pop » animation only plays when they open. */
new MutationObserver((muts) => {
  for (const m of muts) for (const n of Array.from(m.addedNodes)) if (n instanceof HTMLElement && n.querySelector?.(':scope > .dr-panel')) setTimeout(() => n.classList.add('shown'), 250);
}).observe(document.body, { childList: true });

/* ---------------- Everything with the keyboard ---------------- */
blockKeys(ws, ed, { t, shelf, menu: (items, x, y) => popMenu(items, x, y), busy: () => !!runner });
initKeyNav({
  areas: () => ['#studio-bar', ...(document.getElementById('home') ? ['#home'] : document.querySelector('#live-scr.full') ? ['.lv-head', '.lv-tools', '.lv-stage', '.lv-side', '.lv-pages'] : ['#menubar', '#toolbar', '#ctx-opts', '#docs', '#tabs', '#tool-col', '#stage', '.blocklyToolboxDiv', '.blocklySvg', '#dock', '#send-page', '#statusbar'])],
  out: (d) => { if (!STUDIO || IS_MATE || window.parent === window) return false; tellApp({ shell: 'zone', d }); return true; },
  top: () => { const l = Array.from(document.querySelectorAll<HTMLElement>('body > :has(> .dr-panel), #cmd-pal, #key-pick')).filter((b) => b.offsetWidth && b.id !== 'shortcuts' && !b.classList.contains('win-side') && !b.classList.contains('win-full')); return l.at(-1); },
  lines: '.pg, .pv-card, .cp-row, #issues li[data-part]',
});
addEventListener('message', (e) => { if (e.data?.type === 'zone') goArea(e.data.d, e.data.d > 0 ? 'start' : 'end'); });
slides($('#splitter'), t('Largeur des panneaux'), true, (d) => (setDock($('#dock').offsetWidth - d), Blockly.svgResize(ws)));
