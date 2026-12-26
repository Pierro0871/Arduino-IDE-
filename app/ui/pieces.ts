/* Pieces of program ready to fill in: each part goes where it belongs (top, setup, loop), then Tab goes from one blank to the next. Text in, changes out. */
import { look } from './lang';
import { addInclude, headerOf, theWiring } from './smart';

/** « ‹name› » in the text is a blank. */
export interface Blank { say: string; def: string; esp?: string; part?: RegExp; id?: boolean }
export interface Piece { id: string; cat: string; title: string; say: string; inc?: string[]; files?: string[]; glob?: string; setup?: string; loop?: string; fn?: string; only?: 'esp' | 'avr'; blanks: Record<string, Blank>; mine?: boolean; text?: string }
const num = (say: string, def: string): Blank => ({ say, def }), pin = (say: string, def: string, esp: string, part: RegExp): Blank => ({ say, def, esp, part });
export const PIECES: Piece[] = [
  { id: 'rebond', cat: 'Boutons', title: 'Bouton sans rebond', say: 'Une action à chaque appui, une seule fois', blanks: { broche: pin('Broche du bouton', '2', '4', /button/) },
    glob: 'const int BOUTON = ‹broche›;\nbool boutonAvant = HIGH;\nunsigned long boutonTemps = 0;', setup: 'pinMode(BOUTON, INPUT_PULLUP);', loop: 'bool bouton = digitalRead(BOUTON);\nif (bouton != boutonAvant && millis() - boutonTemps > 30) {\n  boutonTemps = millis();\n  boutonAvant = bouton;\n  if (bouton == LOW) {\n    // le bouton vient d’être appuyé\n  }\n}' },
  { id: 'bascule', cat: 'Boutons', title: 'Un appui allume, un appui éteint', say: 'La LED change à chaque appui', blanks: { bouton: pin('Broche du bouton', '2', '4', /button/), led: pin('Broche de la LED', '9', '2', /led/) },
    glob: 'const int BOUTON_LED = ‹bouton›;\nconst int LED = ‹led›;\nbool ledAllumee = false;\nbool appuiAvant = HIGH;', setup: 'pinMode(BOUTON_LED, INPUT_PULLUP);\npinMode(LED, OUTPUT);', loop: 'bool appui = digitalRead(BOUTON_LED);\nif (appui == LOW && appuiAvant == HIGH) {\n  ledAllumee = !ledAllumee;\n  digitalWrite(LED, ledAllumee);\n  delay(30);\n}\nappuiAvant = appui;' },
  { id: 'long', cat: 'Boutons', title: 'Appui court ou long', say: 'Deux actions avec un seul bouton', blanks: { broche: pin('Broche du bouton', '2', '4', /button/), temps: num('Durée d’un appui long, en ms', '800') },
    glob: 'const int BOUTON_LONG = ‹broche›;\nunsigned long debutAppui = 0;', setup: 'pinMode(BOUTON_LONG, INPUT_PULLUP);', loop: 'if (digitalRead(BOUTON_LONG) == LOW) {\n  if (debutAppui == 0) debutAppui = millis();\n} else if (debutAppui > 0) {\n  unsigned long duree = millis() - debutAppui;\n  debutAppui = 0;\n  if (duree > ‹temps›) {\n    // appui long\n  } else if (duree > 30) {\n    // appui court\n  }\n}' },
  { id: 'minuterie', cat: 'Temps', title: 'Toutes les x secondes', say: 'Sans bloquer le reste du programme', blanks: { temps: num('Temps entre deux, en ms', '1000') },
    glob: 'unsigned long dernierTour = 0;', loop: 'if (millis() - dernierTour >= ‹temps›) {\n  dernierTour = millis();\n  // à faire régulièrement\n}' },
  { id: 'apres', cat: 'Temps', title: 'Plus tard, une seule fois', say: 'Une action après un délai, sans attendre', blanks: { temps: num('Délai, en ms', '5000') },
    glob: 'unsigned long depart = 0;\nbool enAttente = false;', loop: 'if (enAttente && millis() - depart >= ‹temps›) {\n  enAttente = false;\n  // le moment est venu\n}', fn: '// lance l’attente\nvoid lancerAttente() {\n  depart = millis();\n  enAttente = true;\n}' },
  { id: 'chrono', cat: 'Temps', title: 'Chronomètre', say: 'Minutes et secondes depuis le départ', blanks: {}, glob: 'unsigned long chronoDepart = 0;', setup: 'Serial.begin(9600);\nchronoDepart = millis();', loop: 'unsigned long secondes = (millis() - chronoDepart) / 1000;\nchar temps[9];\nsnprintf(temps, sizeof(temps), "%02u:%02u", (unsigned)(secondes / 60 % 100), (unsigned)(secondes % 60));\nSerial.println(temps);\ndelay(1000);' },
  { id: 'clignote', cat: 'Lumière', title: 'Clignoter sans delay()', say: 'La LED clignote, le reste continue', blanks: { broche: pin('Broche de la LED', '9', '2', /led/), temps: num('Rythme, en ms', '500') },
    glob: 'const int LED_CLIGNOTE = ‹broche›;\nunsigned long clignoteAvant = 0;', setup: 'pinMode(LED_CLIGNOTE, OUTPUT);', loop: 'if (millis() - clignoteAvant >= ‹temps›) {\n  clignoteAvant = millis();\n  digitalWrite(LED_CLIGNOTE, !digitalRead(LED_CLIGNOTE));\n}' },
  { id: 'fondu', cat: 'Lumière', title: 'Lumière qui respire', say: 'S’allume et s’éteint en douceur (broche ~)', blanks: { broche: pin('Broche de la LED', '9', '2', /led/), temps: num('Durée d’une respiration, en ms', '3000') },
    glob: 'const int LED_DOUCE = ‹broche›;', setup: 'pinMode(LED_DOUCE, OUTPUT);', loop: 'float phase = (millis() % ‹temps›) / (float)‹temps›;\nanalogWrite(LED_DOUCE, (1 - cos(phase * 2 * PI)) * 127);' },
  { id: 'ruban', cat: 'Lumière', title: 'Ruban arc-en-ciel', say: 'Les couleurs tournent sur un ruban de LED', inc: ['Adafruit_NeoPixel'], blanks: { broche: pin('Broche du ruban', '6', '5', /strip/), nombre: num('Nombre de LED', '8') },
    glob: 'const int NB_LED = ‹nombre›;\nAdafruit_NeoPixel ruban(NB_LED, ‹broche›, NEO_GRB + NEO_KHZ800);', setup: 'ruban.begin();\nruban.setBrightness(50);', loop: 'for (int i = 0; i < NB_LED; i++) {\n  ruban.setPixelColor(i, ruban.ColorHSV(millis() * 10 + i * 65536L / NB_LED));\n}\nruban.show();\ndelay(20);' },
  { id: 'pot', cat: 'Mesurer', title: 'Potentiomètre stable', say: 'Une valeur de 0 à 100 qui ne tremble pas', blanks: { broche: pin('Broche du potentiomètre', 'A0', '34', /pot/) },
    glob: 'const int POT = ‹broche›;\nfloat potLisse = 0;', loop: 'potLisse = potLisse * 0.9 + analogRead(POT) * 0.1;\nint reglage = map(potLisse, 0, ‹@max›, 0, 100);' },
  { id: 'distance', cat: 'Mesurer', title: 'Distance (HC-SR04)', say: 'Une fonction qui donne des centimètres', blanks: { trig: pin('Broche TRIG', '7', '5', /ultrasonic/), echo: pin('Broche ECHO', '8', '18', /ultrasonic/) },
    glob: 'const int TRIG = ‹trig›;\nconst int ECHO = ‹echo›;', setup: 'pinMode(TRIG, OUTPUT);\npinMode(ECHO, INPUT);', loop: 'float distance = lireDistance();', fn: '// en centimètres, -1 si rien n’est vu\nfloat lireDistance() {\n  digitalWrite(TRIG, LOW);\n  delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(TRIG, LOW);\n  unsigned long duree = pulseIn(ECHO, HIGH, 30000);\n  return duree ? duree * 0.0343 / 2 : -1;\n}' },
  { id: 'dht', cat: 'Mesurer', title: 'Température et humidité (DHT)', say: 'Lit le capteur toutes les 2 secondes', inc: ['DHT'], blanks: { broche: pin('Broche du capteur', '4', '4', /dht/), modele: num('Modèle : DHT11 ou DHT22', 'DHT11') },
    glob: 'DHT dht(‹broche›, ‹modele›);\nunsigned long dhtAvant = 0;', setup: 'Serial.begin(9600);\ndht.begin();', loop: 'if (millis() - dhtAvant >= 2000) {\n  dhtAvant = millis();\n  float temperature = dht.readTemperature();\n  float humidite = dht.readHumidity();\n  if (!isnan(temperature)) {\n    Serial.print(temperature);\n    Serial.print(" °C, ");\n    Serial.println(humidite);\n  }\n}' },
  { id: 'moyenne', cat: 'Mesurer', title: 'Moyenne des dernières mesures', say: 'Calme une mesure qui saute', blanks: { broche: pin('Broche du capteur', 'A0', '34', /light|soil|gas|rain|pot/), nombre: num('Nombre de mesures', '10') },
    glob: 'const int NB_MESURES = ‹nombre›;\nint mesures[NB_MESURES];\nint mesureNo = 0;', loop: 'mesures[mesureNo] = analogRead(‹broche›);\nmesureNo = (mesureNo + 1) % NB_MESURES;\nlong total = 0;\nfor (int i = 0; i < NB_MESURES; i++) total += mesures[i];\nint moyenne = total / NB_MESURES;' },
  { id: 'lcd', cat: 'Écrans', title: 'Écran 16x2 (I2C)', say: 'Un titre et une valeur qui change', inc: ['Wire', 'LiquidCrystal_I2C'], blanks: { adresse: num('Adresse : 0x27 ou 0x3F', '0x27'), titre: num('Titre', 'Bonjour') },
    glob: 'LiquidCrystal_I2C lcd(‹adresse›, 16, 2);', setup: 'lcd.init();\nlcd.backlight();\nlcd.print("‹titre›");', loop: 'lcd.setCursor(0, 1);\nlcd.print(millis() / 1000);\nlcd.print(" s   ");\ndelay(200);' },
  { id: 'oled', cat: 'Écrans', title: 'Écran OLED 128x64', say: 'Un titre et une grande valeur', inc: ['Wire', 'Adafruit_SSD1306'], blanks: { adresse: num('Adresse : 0x3C ou 0x3D', '0x3C'), titre: num('Titre', 'Mesure') },
    glob: 'Adafruit_SSD1306 ecran(128, 64, &Wire, -1);', setup: 'ecran.begin(SSD1306_SWITCHCAPVCC, ‹adresse›);\necran.setTextColor(SSD1306_WHITE);', loop: 'ecran.clearDisplay();\necran.setTextSize(1);\necran.setCursor(0, 0);\necran.print(F("‹titre›"));\necran.setTextSize(3);\necran.setCursor(0, 24);\necran.print(millis() / 1000);\necran.display();\ndelay(100);' },
  { id: 'tm1637', cat: 'Écrans', title: 'Afficheur 4 chiffres (TM1637)', say: 'Affiche un nombre', inc: ['TM1637Display'], blanks: { clk: pin('Broche CLK', '3', '18', /tm1637/), dio: pin('Broche DIO', '4', '19', /tm1637/) },
    glob: 'TM1637Display afficheur(‹clk›, ‹dio›);', setup: 'afficheur.setBrightness(5);', loop: 'afficheur.showNumberDec(millis() / 1000 % 10000);\ndelay(100);' },
  { id: 'servo', cat: 'Bouger', title: 'Servomoteur en douceur', say: 'Va vers un angle sans à-coup', inc: ['Servo'], blanks: { broche: pin('Broche du servo', '9', '13', /servo/), angle: num('Angle à atteindre', '90') },
    glob: 'Servo bras;\nint brasAngle = 0;\nint brasBut = ‹angle›;\nunsigned long brasAvant = 0;', setup: 'bras.attach(‹broche›);\nbras.write(brasAngle);', loop: 'if (brasAngle != brasBut && millis() - brasAvant >= 15) {\n  brasAvant = millis();\n  brasAngle += brasBut > brasAngle ? 1 : -1;\n  bras.write(brasAngle);\n}' },
  { id: 'melodie', cat: 'Son', title: 'Petite mélodie', say: 'Des notes les unes après les autres', blanks: { broche: pin('Broche du buzzer', '8', '25', /buzzer/) },
    glob: 'const int BUZZER = ‹broche›;\nconst int notes[] = {262, 330, 392, 523};\nconst int durees[] = {200, 200, 200, 400};', setup: 'jouerMelodie();', fn: 'void jouerMelodie() {\n  for (int i = 0; i < 4; i++) {\n    tone(BUZZER, notes[i], durees[i]);\n    delay(durees[i] + 30);\n  }\n  noTone(BUZZER);\n}' },
  { id: 'commande', cat: 'Série', title: 'Obéir au moniteur série', say: 'Lit un mot tapé et agit', blanks: { mot: num('Mot attendu', 'on') },
    setup: 'Serial.begin(9600);', loop: 'if (Serial.available()) {\n  String mot = Serial.readStringUntil(\'\\n\');\n  mot.trim();\n  if (mot == "‹mot›") {\n    Serial.println(F("Compris"));\n  }\n}' },
  { id: 'courbe', cat: 'Série', title: 'Courbes dans le traceur', say: 'Deux valeurs nommées, dessinées en direct', blanks: { un: num('Nom de la 1re courbe', 'mesure'), broche: pin('Broche à lire', 'A0', '34', /pot|light|soil|gas/) },
    setup: 'Serial.begin(9600);', loop: 'Serial.print("‹un›:");\nSerial.print(analogRead(‹broche›));\nSerial.print(",limite:");\nSerial.println(500);\ndelay(50);' },
  { id: 'etats', cat: 'Organiser', title: 'Étapes d’un programme', say: 'Attente, marche, fin : une étape à la fois', blanks: {},
    glob: 'enum Etape { ATTENTE, MARCHE, FIN };\nEtape etape = ATTENTE;\nunsigned long etapeDepuis = 0;', loop: 'switch (etape) {\n  case ATTENTE:\n    if (millis() > 2000) allerA(MARCHE);\n    break;\n  case MARCHE:\n    if (millis() - etapeDepuis > 5000) allerA(FIN);\n    break;\n  case FIN:\n    break;\n}', fn: 'void allerA(int suivante) {\n  etape = (Etape)suivante;\n  etapeDepuis = millis();\n}' },
  { id: 'eeprom', cat: 'Mémoire', title: 'Garder un réglage (EEPROM)', say: 'Reste même sans courant', inc: ['EEPROM'], only: 'avr', blanks: { place: num('Place dans la mémoire', '0') },
    glob: 'int reglageGarde = 0;', setup: 'EEPROM.get(‹place›, reglageGarde);', fn: 'void garderReglage(int valeur) {\n  reglageGarde = valeur;\n  EEPROM.put(‹place›, valeur); // n’écrit que si la valeur a changé\n}' },
  { id: 'prefs', cat: 'Mémoire', title: 'Garder un réglage', say: 'Reste même sans courant', inc: ['Preferences'], only: 'esp', blanks: { nom: num('Nom du réglage', 'reglage') },
    glob: 'Preferences memoire;\nint reglageGarde = 0;', setup: 'memoire.begin("projet");\nreglageGarde = memoire.getInt("‹nom›", 0);', fn: 'void garderReglage(int valeur) {\n  reglageGarde = valeur;\n  memoire.putInt("‹nom›", valeur);\n}' },
  { id: 'wifi', cat: 'Wi-Fi', title: 'Se connecter au Wi-Fi', say: 'Et se reconnecter tout seul', inc: ['WiFi'], only: 'esp', blanks: { reseau: num('Nom du Wi-Fi', 'MonWifi'), cle: num('Mot de passe', 'motdepasse') },
    setup: 'Serial.begin(115200);\nWiFi.mode(WIFI_STA);\nWiFi.setAutoReconnect(true);\nWiFi.begin("‹reseau›", "‹cle›");\nwhile (WiFi.status() != WL_CONNECTED && millis() < 15000) delay(200);\nSerial.println(WiFi.localIP());' },
  { id: 'page', cat: 'Wi-Fi', title: 'Page web avec un bouton', say: 'Commande une LED depuis le téléphone (il faut déjà le Wi-Fi)', inc: ['WiFi', 'WebServer'], only: 'esp', blanks: { led: pin('Broche de la LED', '2', '2', /led/) },
    glob: 'const int LED_WEB = ‹led›;\nWebServer serveur(80);', setup: 'pinMode(LED_WEB, OUTPUT);\nserveur.on("/", pageAccueil);\nserveur.on("/led", changerLed);\nserveur.begin();', loop: 'serveur.handleClient();', fn: 'void pageAccueil() {\n  serveur.send(200, "text/html", "<meta name=viewport content=width=device-width><h1>Ma carte</h1><a href=/led>Changer la LED</a>");\n}\n\nvoid changerLed() {\n  digitalWrite(LED_WEB, !digitalRead(LED_WEB));\n  serveur.sendHeader("Location", "/");\n  serveur.send(303);\n}' },
  { id: 'heure', cat: 'Wi-Fi', title: 'L’heure par Internet', say: 'Heure de Paris, été et hiver (il faut déjà le Wi-Fi)', inc: ['WiFi'], only: 'esp', blanks: {},
    setup: 'configTzTime("CET-1CEST,M3.5.0,M10.5.0/3", "pool.ntp.org");', loop: 'struct tm maintenant;\nif (getLocalTime(&maintenant)) {\n  Serial.printf("%02d:%02d:%02d\\n", maintenant.tm_hour, maintenant.tm_min, maintenant.tm_sec);\n}\ndelay(1000);' },
];
export const usable = (p: Piece) => p.mine || !p.only || (p.only === 'esp') === theWiring().esp;
/** What goes in a blank by default: the pin already wired to this kind of part. */
export function defaults(p: Piece): Record<string, string> {
  const w = theWiring(), used = new Set<string>(), out: Record<string, string> = {};
  for (const [k, b] of Object.entries(p.blanks)) {
    const wired = b.part && w.pins.find((x) => !used.has(x.n) && x.parts.some((y) => b.part!.test(y)));
    out[k] = wired ? wired.n : (w.esp && b.esp) || b.def;
    used.add(out[k]);
  }
  return out;
}
const BLANK = /‹(@?\w+)›/g;
export interface Stop { name: string; ranges: [number, number][] }
/** The whole program that shows the piece alone. */
export function preview(p: Piece): string {
  const v = defaults(p);
  if (p.mine) return (p.text ?? '').replace(BLANK, '$1');
  return insertPiece('', p, 0, v).text.trim();
}
const bodyOf = (text: string, name: string): { from: number; to: number; start: number } | undefined => {
  let out: { from: number; to: number; start: number } | undefined;
  look(text).tree.iterate({ enter: (r) => {
    if (r.name !== 'FunctionDefinition' || out) return;
    const m = new RegExp(`^[\\w\\s*]*\\b${name}\\s*\\(`).exec(text.slice(r.from, r.to)), b = r.node.getChild('CompoundStatement');
    if (m && b) out = { from: b.from + 1, to: b.to - 1, start: r.from };
  } });
  return out;
};
/** Puts the piece in the program. The names already taken get a number. */
export function insertPiece(text: string, p: Piece, pos: number, vals = defaults(p)): { text: string; changes: { from: number; insert: string }[]; stops: Stop[] } {
  const parts: { from: number; insert: string; order: number }[] = [], shift = (s: string, pad: string) => s.split('\n').map((l) => (l ? pad + l : l)).join('\n');
  const names = new Map<string, string>(), have = new Set(look(text).decls.map((d) => d.name)), fns = [...(p.fn ?? '').matchAll(/^(?:void|int|float|bool)\s+(\w+)\s*\(/gm)].map((m) => m[1]);
  if (!p.mine) for (const m of `${p.glob ?? ""}\n${p.loop ?? ""}\n${p.fn ?? ""}`.matchAll(/^(?:(?:const|unsigned)\s+)*(?:(?:enum|struct)\s+)?[A-Za-z_]\w*\s+(\w+)\s*(?:[=(;[{])/gm)) if (have.has(m[1])) { let k = 2; while (have.has(m[1] + k)) k++; names.set(m[1], m[1] + k); }
  if (!p.mine) for (const m of (p.glob ?? '').matchAll(/enum \w+ \{([^}]*)\}/g)) for (const n of m[1].match(/\w+/g) ?? []) if (have.has(n)) { let k = 2; while (have.has(n + k)) k++; names.set(n, n + k); }
  const fill = (s = '') => [...names].reduce((t, [a, b]) => t.replace(new RegExp(`\\b${a}\\b`, 'g'), b), s).replace(/‹@max›/g, theWiring().esp ? '4095' : '1023');
  if (p.mine) {
    const l0 = text.lastIndexOf('\n', pos - 1) + 1, end = text.indexOf('\n', pos) < 0 ? text.length : text.indexOf('\n', pos), pad = /^\s*/.exec(text.slice(l0, end))![0], empty = !text.slice(l0, end).trim();
    parts.push({ from: empty ? l0 : end, insert: (empty ? '' : '\n') + shift(p.text ?? '', pad), order: 0 });
  } else {
    for (const i of p.inc ?? []) { const h = headerOf(i), c = addInclude(text, h); if (c && !parts.some((x) => x.insert.includes(`<${h}>`))) parts.push({ from: c.from, insert: c.insert, order: 0 }); }
    if (parts.length > 1) { const all = parts.map((x) => x.insert.trim()).join('\n'); parts.splice(0, parts.length, { from: parts[0].from, insert: all + '\n' + (/\n\n$/.test(parts[0].insert) ? '\n' : ''), order: 0 }); }
    const setup = bodyOf(text, 'setup'), loop = bodyOf(text, 'loop'), once = (s: string) => s.split('\n').filter((l) => !(/^Serial\.begin/.test(l) ? /\bSerial\.begin\s*\(/.test(text) : /^(Wire|lcd)\.\w+\(\);$/.test(l) && text.includes(l))).join('\n');
    const top = setup?.start ?? text.length;
    // over the comment that belongs to setup()
    const above = /(?:^[ \t]*\/\/.*\n)+$/m.exec(text.slice(0, top))?.index ?? top;
    if (p.glob) parts.push({ from: above, insert: `${above && !/\n\n$/.test(text.slice(0, above)) && !/\n$/.test(text.slice(0, above)) ? '\n' : ''}${fill(p.glob)}\n\n`, order: 1 });
    const into = (b: { from: number; to: number } | undefined, s: string, name: string, order: number) => {
      if (!b) return void parts.push({ from: text.length, insert: `${order === 2 && !text ? '' : '\n'}void ${name}() {\n${s ? shift(s, '  ') + '\n' : ''}}\n`, order });
      if (!s) return;
      const at = b.from + text.slice(b.from, b.to).trimEnd().length, tail = text.slice(at, b.to);
      parts.push({ from: at, insert: '\n' + shift(s, '  ') + (tail.includes('\n') ? '' : '\n'), order });
    };
    into(setup, once(fill(p.setup)), 'setup', 2);
    const l = fill(p.loop);
    if (l && loop && pos >= loop.from && pos <= loop.to) {
      const l0 = text.lastIndexOf('\n', pos - 1) + 1, end = Math.min(text.indexOf('\n', pos) < 0 ? text.length : text.indexOf('\n', pos), loop.to), pad = /^\s*/.exec(text.slice(l0, end))![0] || '  ', here = text.slice(l0, end);
      // on a line of the loop, after it; an empty line is used
      if (l0 >= loop.from && !here.trim()) parts.push({ from: end, insert: shift(l, pad).slice(Math.min(pad.length, here.length)), order: 3 });
      else if (l0 >= loop.from && pad.length <= 2 && !/^\s*\}/.test(text.slice(end)) || here.trim() === '}' && pad.length === 2) parts.push({ from: end, insert: '\n' + shift(l, '  '), order: 3 });
      else into(loop, l, 'loop', 3);
    } else into(loop, l, 'loop', 3);
    if (p.fn && !fns.every((f) => have.has(f) && !names.size)) parts.push({ from: text.length, insert: `${text && !text.endsWith('\n') ? '\n' : ''}\n${fill(p.fn)}\n`, order: 4 });
  }
  // the blanks, at their places once everything is in
  const stops = new Map<string, Stop>(), changes: { from: number; insert: string }[] = [];
  let out = '', at = 0;
  for (const x of parts.sort((a, b) => a.from - b.from || a.order - b.order)) {
    out += text.slice(at, x.from), (at = x.from);
    let ins = '', i = 0;
    for (const m of x.insert.matchAll(BLANK)) {
      const v = vals[m[1]] ?? p.blanks[m[1]]?.def ?? m[1];
      ins += x.insert.slice(i, m.index), (i = m.index! + m[0].length);
      const s = stops.get(m[1]) ?? stops.set(m[1], { name: p.blanks[m[1]]?.say ?? m[1], ranges: [] }).get(m[1])!, from = out.length + ins.length;
      s.ranges.push([from, from + v.length]), (ins += v);
    }
    ins += x.insert.slice(i), (out += ins), changes.push({ from: x.from, insert: ins });
  }
  return { text: out + text.slice(at), changes, stops: [...stops.values()] };
}
