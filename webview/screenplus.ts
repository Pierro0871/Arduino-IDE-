/* Screens, second part: messages on top, typing a text, long texts and lists, journal, QR code.
 * Only the C++ is here; the blocks that call it are at the end of generator.ts. */
type Kind = 'lcd' | 'oled' | 'tft';

const swap = (code: string, from: string, to: string) => {
  if (!code.includes(from)) throw new Error('écran : « ' + from.slice(0, 40) + ' » introuvable');
  return code.replace(from, () => to);
};

/** A message in front of the LCD or the OLED: what the program writes behind goes on being remembered, and comes back. */
export function messageCode(defs: Map<string, string>, kinds: Set<Kind>, several: boolean) {
  const lcd = defs.get('lcd'), oled = defs.get('oled');
  const L = !!lcd && kinds.has('lcd'), O = !!oled && kinds.has('oled'), both = L && O;
  if (L) {
    let c = swap(lcd!, 'void lcdCmd(uint8_t c) {', `// Le message par-dessus : derrière lui, les cases sont retenues mais pas envoyées
bool msgCouvre(uint8_t position);
void msgLcd();
bool msgDecale = false;  // le message a déplacé l'endroit où l'écran écrit

void lcdCmd(uint8_t c) {`);
    c = swap(c, '  if (c < 4) delay(2);\n', '  if (c < 4) delay(2);\n  if (c & 0xC0) msgDecale = false;\n');
    c = swap(c, '  else if ((c & 0xF8) == 8) lcdCurseur = c & 3;\n', '  else if ((c & 0xF8) == 8) lcdCurseur = c & 3;\n  if (c == 1) msgLcd();  // l\'écran est effacé, le message reste devant\n');
    c = swap(c, '  lcdEnvoie(valeur, 1);\n  if (lcdPos > 0x7F) return;\n', `  bool cache = lcdPos <= 0x7F && msgCouvre(lcdPos);
  if (!cache) {
    if (msgDecale && lcdPos <= 0x7F) lcdEnvoie(0x80 | lcdPos, 0);
    msgDecale = false;
    lcdEnvoie(valeur, 1);
  } else msgDecale = true;
  if (lcdPos > 0x7F) return;
`);
    defs.set('lcd', c);
  }
  if (O) {
    let c = oled!;
    c = swap(c, c.includes('void oledMontrerDecale(int d) {  //') ? 'void oledMontrerDecale(int d) {  //' : 'void oledMontrerDecale(int d) {', `uint8_t msgOctet(uint8_t p, int x, uint8_t o);  // le message par-dessus
void oledMontrerDecale(int d) {${c.includes('void oledMontrerDecale(int d) {  //') ? '  //' : ''}`);
    c = swap(c, 'Wire.write(s >= 0 && s < 128 ? oledTampon[p * 128 + s] : 0);', 'Wire.write(msgOctet(p, x + k, s >= 0 && s < 128 ? oledTampon[p * 128 + s] : 0));');
    if (c.includes('if (!oledCache) ecran.display();')) c = swap(c, 'if (!oledCache) ecran.display();', 'if (!oledCache) oledMontrerDecale(0);');
    else {
      c = swap(c, '+ oledTampon[p * 128 + i];', '+ msgOctet(p, i, oledTampon[p * 128 + i]);');
      c = swap(c, 'Wire.write(oledTampon[i + k]);', 'Wire.write(msgOctet(p, (i & 127) + k, oledTampon[i + k]));');
    }
    defs.set('oled', c);
    const tr = defs.get('transoled');
    if (tr) defs.set('transoled', swap(tr, 'Wire.write(oledTampon[p * 128 + c + k]);', 'Wire.write(msgOctet(p, c + k, oledTampon[p * 128 + c + k]));'));
  }
  const official = O && oled!.includes('Adafruit_SSD1306');
  const cols = both ? '(ecrGenre == 0 ? LCD_COLONNES : 20)' : L ? 'LCD_COLONNES' : '20';
  const pick = (a: string, b: string) => (both ? `if (msgGenre == 0) { ${a} } else { ${b} }` : L ? a : b);
  defs.set('ecrmessage', `// Un message passe devant l'écran, puis ce qu'il cachait revient. Le programme continue pendant ce temps
bool msgActif = false, msgClignote = false, msgVoir = true;
unsigned long msgDebut, msgDuree;  // durée 0 : jusqu'à « enlever le message »
uint8_t msgCodes[2][21], msgLong[2];
uint16_t msgSomme;  // un résumé du texte, pour reconnaître le même message
${several ? 'uint8_t msgEcran = 0;\n' : ''}${both ? 'uint8_t msgGenre = 0;\n' : ''}${L ? `uint8_t msgLcdN = 0;
bool msgCouvre(uint8_t position) {  // 2 lignes : tout l'écran ; 4 lignes : les 2 du milieu
  if (!msgActif || ${both ? 'msgGenre || ' : ''}lcdN != msgLcdN) return false;
  uint8_t c = position & 0x3F;
  return LCD_LIGNES == 2 ? c < LCD_COLONNES : position & 0x40 ? c < 20 : c >= 20;
}
void msgLcd() {
  if (!msgActif || ${both ? 'msgGenre || ' : ''}lcdN != msgLcdN) return;
  const uint8_t debut[4] = {0x00, 0x40, 0x14, 0x54};
  for (uint8_t l = 0; l < 2; l++) {
    uint8_t c[20], marge = (LCD_COLONNES - msgLong[l]) / 2;
    for (uint8_t i = 0; i < LCD_COLONNES; i++) c[i] = msgVoir && i >= marge && i < marge + msgLong[l] ? lcdLettre(msgCodes[l][i - marge]) : ' ';
    lcdEnvoie(0x80 | debut[l + (LCD_LIGNES == 4)], 0);
    for (uint8_t i = 0; i < LCD_COLONNES; i++) lcdEnvoie(c[i], 1);
  }
  msgDecale = true;
}
void msgLcdFin() {  // ce que le message cachait
  const uint8_t debut[4] = {0x00, 0x40, 0x14, 0x54};
  for (uint8_t l = 0; l < 2; l++) {
    uint8_t a = debut[l + (LCD_LIGNES == 4)];
    lcdEnvoie(0x80 | a, 0);
    for (uint8_t i = 0; i < LCD_COLONNES; i++) lcdEnvoie(lcdVu[lcdIndice(a + i)], 1);
  }
  msgDecale = true;
  if (lcdCurseur && lcdPos < 0x80) { lcdEnvoie(0x80 | lcdPos, 0); msgDecale = false; }
}
` : ''}${O ? `uint8_t msgOledN = 0, msgTaille = 1, msgX, msgLarge, msgPage, msgBas;
uint8_t msgOctet(uint8_t p, int x, uint8_t o) {  // un cadre au milieu de l'écran : ce qu'il montre à la place de o
  if (!msgActif || ${both ? '!msgGenre || ' : ''}oledN != msgOledN || p < msgPage || p > msgPage + msgBas || x < msgX || x >= msgX + msgLarge) return o;
  uint8_t r = p - msgPage, bord = r == 0 ? 0xFC : r == msgBas ? 0x3F : 0xFF;
  int c = x - msgX;
  if (c == 0 || c == msgLarge - 1) return 0;
  if (c == 1 || c == msgLarge - 2) return bord;
  uint8_t v = r == 0 ? 0x04 : r == msgBas ? 0x20 : 0;
  if (r && r < msgBas && c >= 4 && c < msgLarge - 4) {
    uint8_t l = msgTaille == 2 ? 0 : r - 1, pas = 6 * msgTaille;
    int d = c - (msgLarge - msgLong[l] * pas) / 2;
    if (d >= 0 && d < msgLong[l] * pas) {
      uint8_t lettre = msgCodes[l][d / pas], k = d % pas / msgTaille;
      if (lettre == 0xDF) lettre = 127;
      if (lettre < 32 || lettre >= 0x80 + LETTRES_NB) lettre = '?';
      uint8_t b = k < 5 ? pgm_read_byte(&POLICE[lettre - 32][k]) : 0;
      if (msgTaille == 2) {  // chaque point en vaut 2
        uint8_t n = r == 2 ? b >> 4 : b & 0x0F;
        b = 0;
        for (uint8_t q = 0; q < 4; q++) if (n & (1 << q)) b |= 3 << (2 * q);
      }
      v = b;
    }
  }
  return msgVoir ? v : bord ^ v;  // il clignote : noir sur blanc
}
void msgOled() {
  ${official ? '' : 'for (uint8_t p = 0; p < 8; p++) oledSommes[oledN][p] = 0;\n  '}oledMontrer();
}
` : ''}void msgMontrer() { ${pick('msgLcd();', 'msgOled();')} }
void msgFinir() {
  if (!msgActif) return;
${several ? `  uint8_t avant = ecranActuel;
  choisirEcran(msgEcran);
` : ''}  msgActif = false;
  ${pick('msgLcdFin();', 'msgOled();')}
${several ? '  choisirEcran(avant);\n' : ''}}
void ecrMessage(const String &s, float secondes, bool clignote) {
  uint16_t somme = 7;
  for (unsigned int i = 0; i < s.length(); i++) somme = (somme << 5) + (somme >> 11) + s[i];
  if (msgActif && somme == msgSomme${several ? ' && msgEcran == ecranActuel' : ''}) { msgDuree = secondes * 1000; msgDebut = millis(); return; }  // il est déjà là : il reste
  ${several ? 'if (msgActif && msgEcran != ecranActuel) msgFinir();\n  msgEcran = ecranActuel;\n  ' : ''}msgSomme = somme;
  uint8_t l = 0, large = ${cols};
  msgLong[0] = msgLong[1] = 0;
  int coupe = -1;  // trop long : la suite sur la 2e ligne, sans couper un mot
  int lettres = 0;
  for (unsigned int i = 0; i < s.length(); i++) {
    if (((uint8_t)s[i] & 0xC0) == 0x80) continue;
    if (s[i] == ' ' && lettres <= large) coupe = i;
    lettres++;
  }
  if (lettres <= large) coupe = -1;
  for (unsigned int i = 0; i < s.length(); i++) {
    if ((int)i == coupe) { l = 1; continue; }
    if (msgLong[l] >= large) { if (l) break; l = 1; }
    msgCodes[l][msgLong[l]++] = lireLettre(s, i);
  }
  msgActif = msgVoir = true;
  msgClignote = clignote;
  msgDuree = secondes * 1000;
  msgDebut = millis();
${both ? '  msgGenre = ecrGenre;\n' : ''}${L ? '  msgLcdN = lcdN;\n' : ''}${O ? `  msgOledN = oledN;
  msgTaille = !msgLong[1] && msgLong[0] <= 9 ? 2 : 1;
  msgLarge = max(msgLong[0], msgLong[1]) * 6 * msgTaille + 8;
  msgX = (128 - msgLarge) / 2;
  msgBas = msgLong[1] || msgTaille == 2 ? 3 : 2;  // hauteur en bandes de 8 points, moins 1
  msgPage = (OLED_PAGES - msgBas) / 2;
` : ''}  msgMontrer();
}
void msgTour() {  // clignoter, puis s'en aller à l'heure
  if (!msgActif) return;
  unsigned long t = millis() - msgDebut;
  if (msgDuree && t >= msgDuree) { msgFinir(); return; }
  bool voir = !msgClignote || (t / 400) % 2 == 0;
  if (voir == msgVoir) return;
  msgVoir = voir;
${several ? '  uint8_t avant = ecranActuel;\n  choisirEcran(msgEcran);\n' : ''}  msgMontrer();${several ? '\n  choisirEcran(avant);' : ''}
}`);
}

/** Writing a text on the screen: with buttons or a wheel, or with the 4×4 keypad. */
export const ASK_KINDS: [string, string][] = [['un texte en MAJUSCULES', 't'], ['un texte (Aa)', 'm'], ['un code de chiffres', 'c'], ['un code caché (****)', 'h'], ['un nombre', 'n']];
export const ASK_COMMON = `// Écrire un texte sur l'écran. genre : t majuscules, m majuscules et minuscules, c chiffres, h chiffres cachés, n nombre
void saisieMontrer(const String &titre, const String &mot, char genre, const String &signe) {
  ecrAligne(titre, 1, 0);
  String vue = mot;
  if (genre == 'h') { vue = ""; for (unsigned int i = 0; i < mot.length(); i++) vue += '*'; }
  vue += signe;
  while (ecrLong(vue) > ECR_COL) vue.remove(0, 1);  // on voit toujours la fin
  ecrAligne(vue, ECR_LIG > 1 ? 2 : 1, 0);
}`;
export const ASK_BUTTONS = `const char SIGNES_TEXTE[] PROGMEM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789.-!?@abcdefghijklmnopqrstuvwxyz";
// plus et moins changent le signe, ok le garde. Appui long sur ok, ou « fin » : c'est fini
String ecrSaisir(const String &titre, char genre, uint8_t longueur, bool (*plus)(), bool (*moins)(), bool (*ok)()) {
  bool chiffres = genre != 't' && genre != 'm';
  uint8_t debut = chiffres ? 27 : 0, nb = chiffres ? 10 : genre == 'm' ? 68 : 42;  // puis « ← » (effacer) et « fin »
  String mot = "";
  uint8_t choix = 0;
  ecrEffacer();
  if (ECR_LIG > 3) { ecrAligne("+ : change le signe", 3, 0); ecrAligne("OK long : fini", 4, 0); }
  while (ok()) delay(10);  // le bouton qui a lancé la saisie est peut-être encore appuyé
  while (mot.length() < longueur) {
    char c = choix < nb ? pgm_read_byte(&SIGNES_TEXTE[debut + choix]) : 0;
    String signe = c ? (c == ' ' ? String("_") : String(c)) : choix == nb ? String("←") : String(" fin?");
    saisieMontrer(titre, mot, genre, (millis() / 300) % 4 == 3 ? String(" ") : signe);
    int sens = plus() ? 1 : moins() ? -1 : 0;
    if (sens) {
      choix = (choix + nb + 2 + sens) % (nb + 2);
      c = choix < nb ? pgm_read_byte(&SIGNES_TEXTE[debut + choix]) : 0;
      signe = c ? (c == ' ' ? String("_") : String(c)) : choix == nb ? String("←") : String(" fin?");
      saisieMontrer(titre, mot, genre, signe);
      unsigned long t = millis();  // on garde appuyé : ça avance tout seul
      while ((sens > 0 ? plus() : moins()) && millis() - t < 400) delay(10);
      if (millis() - t >= 400) {
        while (sens > 0 ? plus() : moins()) {
          choix = (choix + nb + 2 + sens) % (nb + 2);
          c = choix < nb ? pgm_read_byte(&SIGNES_TEXTE[debut + choix]) : 0;
          saisieMontrer(titre, mot, genre, c ? (c == ' ' ? String("_") : String(c)) : choix == nb ? String("←") : String(" fin?"));
          delay(130);
        }
      }
    }
    if (ok()) {
      unsigned long t = millis();
      while (ok() && millis() - t < 800) delay(10);
      bool fini = millis() - t >= 800 || choix == nb + 1;
      if (!fini && choix == nb) { if (mot.length()) mot.remove(mot.length() - 1); }
      else if (!fini) { mot += c; if (chiffres) choix = 0; }
      if (fini) {
        saisieMontrer(titre, mot, genre, "");
        while (ok()) delay(10);
        break;
      }
      delay(30);
    }
    delay(10);
  }
  ecrEffacer();
  return mot;
}`;
export const ASK_KEYS = `const char SIGNES_TOUCHES[10][7] PROGMEM = {" 0", "1.-!?@", "ABC2", "DEF3", "GHI4", "JKL5", "MNO6", "PQRS7", "TUV8", "WXYZ9"};
// Chiffres : une touche, un chiffre. Lettres : plusieurs appuis (2 : A, B, C), comme un vieux téléphone. * efface, # finit, A : minuscules
String ecrSaisirClavier(const String &titre, char genre, uint8_t longueur, char (*touche)()) {
  bool lettres = genre == 't' || genre == 'm', petit = false;
  String mot = "";
  char avant = 0, derniere = 0;  // derniere : la touche des lettres pas encore fixée
  uint8_t rang = 0;
  unsigned long quand = 0;
  ecrEffacer();
  if (ECR_LIG > 3) { ecrAligne("* efface  # fini", 3, 0); if (lettres) ecrAligne("2 = A B C   0 = espace", 4, 0); }
  while (touche()) delay(10);
  while (true) {
    if (derniere && millis() - quand > 900) derniere = 0;
    if (!derniere && mot.length() >= longueur) break;
    saisieMontrer(titre, mot, genre, derniere || (millis() / 300) % 2 ? "" : "_");
    char k = touche();
    if (k == avant) { delay(10); continue; }
    avant = k;
    delay(20);
    if (k == '#') break;
    if (k == '*') { if (mot.length()) mot.remove(mot.length() - 1); derniere = 0; }
    else if (k == 'A' && genre == 'm') { petit = !petit; derniere = 0; }
    else if (k >= '0' && k <= '9') {
      if (!lettres) { mot += k; if (genre == 'h' && mot.length() >= longueur) { saisieMontrer(titre, mot, genre, ""); delay(200); } }
      else {
        const char *liste = SIGNES_TOUCHES[k - '0'];
        if (k == derniere) { rang++; if (!pgm_read_byte(liste + rang)) rang = 0; mot.remove(mot.length() - 1); }
        else if (mot.length() < longueur) rang = 0;
        else continue;
        char c = pgm_read_byte(liste + rang);
        mot += petit && c >= 'A' ? (char)(c + 32) : c;
        derniere = k;
        quand = millis();
      }
    }
  }
  while (touche()) delay(10);
  ecrEffacer();
  return mot;
}`;

/** Cutting a text into lines, and the texts longer than the screen. */
export const CUT = `// Coupe un texte en lignes sans couper les mots. Rend l'endroit où commence la ligne suivante
unsigned int ecrCoupe(const String &s, unsigned int i, int large, char entre, unsigned int &fin) {
  unsigned int j = i, mot = 0;
  int n = 0;
  while (j < s.length()) {
    char c = s[j];
    if (c == '\\n' || (entre && c == entre)) { fin = j++; while (entre && j < s.length() && s[j] == ' ') j++; return j; }
    if (((uint8_t)c & 0xC0) != 0x80 && ++n > large) {
      fin = c == ' ' ? j : mot > i ? mot : j;
      return s[fin] == ' ' ? fin + 1 : fin;
    }
    if (c == ' ') mot = j;
    j++;
  }
  fin = j;
  return j;
}`;
export function readCode(count: number, kinds: Set<Kind>): string {
  const code: Record<Kind, string> = {
    lcd: "lcdCase(plein ? 255 : '|', lcdAdresse(ECR_COL, l));",
    oled: `
#ifdef OLED_TAMPON
    for (uint8_t i = 0; i < 4; i++) oledTampon[(l - 1) * 128 + 122 + i] = plein ? 0xFF : i == 1 ? 0x55 : 0;
    oledMontrer();
#else
    oledZone(122, 125, l - 1, l - 1);
    Wire.beginTransmission(OLED_ADRESSE);
    Wire.write(0x40);
    for (uint8_t i = 0; i < 4; i++) Wire.write(plein ? 0xFF : i == 1 ? 0x55 : 0);
    Wire.endTransmission();
#endif
  `,
    tft: 'tftRempli(115 * TFT_T, (l - 1) * 8 * TFT_T, 3 * TFT_T, 8 * TFT_T, plein ? 0xFFFF : 0x39E7);',
  };
  const list = (['lcd', 'oled', 'tft'] as Kind[]).filter((k) => kinds.has(k)), num = { lcd: 0, oled: 1, tft: 2 };
  const bar = list.length > 1 ? list.map((k, i) => `${i ? 'else ' : ''}if (ecrGenre == ${num[k]}) { ${code[k]} }`).join('\n  ') : code[list[0]];
  return `// Un texte ou une liste plus long que l'écran : les boutons le font monter et descendre, la barre à droite dit où on est
void ecrPosition(int l, bool plein) {
  ${bar}
}
struct EcrLu { int haut; bool appui; unsigned long quand, vu; unsigned int taille; };
EcrLu ecrLus[${count}];
void ecrLire(uint8_t k, const String &s, int l1, int l2, char entre, bool bas, bool haut) {
  EcrLu &e = ecrLus[k];
  l1 = constrain(l1, 1, ECR_LIG);
  l2 = constrain(l2, l1, ECR_LIG);
  int h = l2 - l1 + 1, large = ECR_COL, nb = 0;
  unsigned int i, fin;
  for (uint8_t essai = 0; essai < 2; essai++) {  // trop de lignes : on garde la dernière colonne pour la barre
    for (nb = 0, i = 0; i < s.length(); nb++) i = ecrCoupe(s, i, large, entre, fin);
    if (nb <= h) break;
    large = ECR_COL - 1;
  }
  int avant = e.haut;
  if (bas || haut) {  // un appui : une ligne ; on garde appuyé : ça défile
    if (!e.appui || (long)(millis() - e.quand) > 0) {
      e.haut += bas ? 1 : -1;
      e.quand = millis() + (e.appui ? 120 : 400);
    }
  }
  e.appui = bas || haut;
  if (e.haut > nb - h) e.haut = nb - h;
  if (e.haut < 0) e.haut = 0;
  bool pareil = e.haut == avant && e.taille == s.length() && millis() - e.vu < 1000;
  if (pareil && ${list.includes('tft') ? (list.length > 1 ? 'ecrGenre == 2' : 'true') : 'false'}) { e.vu = millis(); return; }  // l'écran couleur est lent : seulement si ça change
  e.vu = millis();
  e.taille = s.length();
  int gros = max(1, h * h / max(nb, 1)), place = nb > h ? (long)e.haut * (h - gros) / (nb - h) : 0;
  i = 0;
  for (int n = 0; n < e.haut + h; n++) {
    unsigned int d = i;
    fin = i;
    if (i < s.length()) i = ecrCoupe(s, i, large, entre, fin);
    int l = n - e.haut;
    if (l < 0) continue;
    String ligne = s.substring(d, fin);
    if (nb <= h) { ecrAligne(ligne, l1 + l, 0); continue; }
    for (int x = ecrLong(ligne); x < large; x++) ligne += ' ';
    ecrEcrire(ligne, 1, l1 + l);
    ecrPosition(l1 + l, l >= place && l < place + gros);
  }
}`;
}
export const journalCode = (screens: number, lines: number) => `// Journal : une nouvelle ligne arrive en bas, les autres montent
const uint8_t JOURNAL_MAX = ${lines};
String journal[${screens}][JOURNAL_MAX];
uint8_t journalNb[${screens}];
void ecrJournal(uint8_t k, const String &s, int ligne) {
  int h = constrain(ECR_LIG - ligne + 1, 1, (int)JOURNAL_MAX);
  unsigned int i = 0, fin;
  do {
    unsigned int d = i;
    i = ecrCoupe(s, i, ECR_COL, 0, fin);
    if (journalNb[k] >= h) {
      for (int n = 0; n < h - 1; n++) journal[k][n] = journal[k][n + 1];
      journalNb[k] = h - 1;
    }
    journal[k][journalNb[k]++] = s.substring(d, fin);
  } while (i < s.length());
  for (int n = 0; n < h; n++) ecrAligne(n < journalNb[k] ? journal[k][n] : String(""), ligne + n, 0);
}`;

/** QR code, versions 1 to 5, level L: one block of correction, small enough for an Uno. */
export const qrCode = (oledOnly: boolean) => `// QR code fabriqué par la carte : jusqu'à 106 lettres. 1 bit par point
uint8_t qrTaille;
${oledOnly ? `#define qrOctet(n) oledTampon[((n) >> 6) * 128 + 64 + ((n) & 63)]  // rangés dans la partie droite de l'image : pas de mémoire en plus` : `uint8_t qrPoints[172];
#define qrOctet(n) qrPoints[n]`}
void qrPoser(uint8_t x, uint8_t y, bool v) {
  uint16_t n = y * qrTaille + x;
  if (v) qrOctet(n >> 3) |= 1 << (n & 7); else qrOctet(n >> 3) &= ~(1 << (n & 7));
}
bool qrPoint(int x, int y) {
  if (x < 0 || y < 0 || x >= qrTaille || y >= qrTaille) return false;
  uint16_t n = y * qrTaille + x;
  return qrOctet(n >> 3) & (1 << (n & 7));
}
bool qrReserve(uint8_t x, uint8_t y) {  // les 3 carrés, leurs traits et le petit carré : pas de données ici
  uint8_t t = qrTaille;
  if ((x < 9 && y < 9) || (x >= t - 8 && y < 9) || (x < 9 && y >= t - 8) || x == 6 || y == 6) return true;
  return t > 21 && x >= t - 9 && x <= t - 5 && y >= t - 9 && y <= t - 5;
}
uint8_t qrFois(uint8_t a, uint8_t b) {
  uint8_t r = 0;
  while (b) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 0x80 ? 0x1D : 0); b >>= 1; }
  return r;
}
bool qrFaire(const String &s) {
  const uint8_t donnees[5] = {19, 34, 55, 80, 108}, corrige[5] = {7, 10, 15, 20, 26};
  uint8_t v = 0, n = min((int)s.length(), 106);
  while (v < 4 && n + 2 > donnees[v]) v++;
  qrTaille = 21 + 4 * v;
  uint8_t nd = donnees[v], nc = corrige[v], m[134];
  memset(m, 0, sizeof(m));
  m[0] = 0x40 | (n >> 4);
  m[1] = n << 4;
  for (uint8_t i = 0; i < n; i++) { m[1 + i] |= (uint8_t)s[i] >> 4; m[2 + i] = (uint8_t)s[i] << 4; }
  for (uint8_t i = n + 2, k = 0; i < nd; i++, k++) m[i] = k & 1 ? 0x11 : 0xEC;
  uint8_t gen[26], racine = 1;  // les octets de correction
  memset(gen, 0, sizeof(gen));
  gen[nc - 1] = 1;
  for (uint8_t i = 0; i < nc; i++) {
    for (uint8_t j = 0; j < nc; j++) { gen[j] = qrFois(gen[j], racine); if (j + 1 < nc) gen[j] ^= gen[j + 1]; }
    racine = qrFois(racine, 2);
  }
  uint8_t *reste = m + nd;
  for (uint8_t i = 0; i < nd; i++) {
    uint8_t f = m[i] ^ reste[0];
    memmove(reste, reste + 1, nc - 1);
    reste[nc - 1] = 0;
    for (uint8_t j = 0; j < nc; j++) reste[j] ^= qrFois(gen[j], f);
  }
  for (uint8_t i = 0; i < 172; i++) qrOctet(i) = 0;
  uint8_t t = qrTaille;
  for (uint8_t i = 0; i < t; i++) { qrPoser(6, i, !(i & 1)); qrPoser(i, 6, !(i & 1)); }
  for (uint8_t q = 0; q < 3; q++) {
    int cx = q == 1 ? t - 4 : 3, cy = q == 2 ? t - 4 : 3;
    for (int dy = -4; dy <= 4; dy++) for (int dx = -4; dx <= 4; dx++) {
      int x = cx + dx, y = cy + dy, d = max(abs(dx), abs(dy));
      if (x >= 0 && y >= 0 && x < t && y < t) qrPoser(x, y, d != 2 && d != 4);
    }
  }
  if (v) for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) qrPoser(t - 7 + dx, t - 7 + dy, max(abs(dx), abs(dy)) != 1);
  const uint16_t format = 0x77C4;  // niveau L, masque 0
  for (uint8_t i = 0; i < 15; i++) {
    bool b = (format >> i) & 1;
    if (i < 6) qrPoser(8, i, b); else if (i < 8) qrPoser(8, i + 1, b); else if (i == 8) qrPoser(7, 8, b); else qrPoser(14 - i, 8, b);
    if (i < 8) qrPoser(t - 1 - i, 8, b); else qrPoser(8, t - 15 + i, b);
  }
  qrPoser(8, t - 8, true);
  uint16_t bit = 0, total = (nd + nc) * 8;
  for (int droite = t - 1; droite >= 1; droite -= 2) {
    if (droite == 6) droite = 5;
    for (uint8_t k = 0; k < t; k++) for (uint8_t j = 0; j < 2; j++) {
      uint8_t x = droite - j, y = ((droite + 1) & 2) == 0 ? t - 1 - k : k;
      if (qrReserve(x, y)) continue;
      bool b = bit < total && (m[bit >> 3] >> (7 - (bit & 7))) & 1;
      bit++;
      qrPoser(x, y, b ^ ((x + y) % 2 == 0));
    }
  }
  return s.length() <= 106;
}`;
export const qrOled = `void qrOled(const String &s, const String &titre) {
  qrFaire(s);
  bool cache = oledCache;
  oledCache = true;
  int h = OLED_HAUTEUR, z = max(1, (h - 2) / qrTaille), bord = (h - qrTaille * z) / 2;
  for (int y = 0; y < h; y++) for (int x = 0; x < h; x++) {  // la partie gauche : le fond est allumé, le code est noir
    int dx = x - bord, dy = y - bord;
    oledPixel(x, y, dx < 0 || dy < 0 || !qrPoint(dx / z, dy / z));
  }
  for (int y = 0; y < OLED_PAGES; y++) memset(oledTampon + y * 128 + h, 0, 128 - h);
  int large = (124 - h) / 6;
  unsigned int i = 0, fin;
  for (int l = 0; l < OLED_PAGES && i < titre.length(); l++) {
    unsigned int d = i;
    i = ecrCoupe(titre, i, large, 0, fin);
    oledTexteXY(titre.substring(d, fin), h + 4, l * 8 + (OLED_PAGES > 4 ? 8 : 0), 1, false);
  }
  oledCache = cache;
  oledMontrer();
}`;
export const qrTft = `void qrTft(const String &s, const String &titre) {
  static String avant;
  static unsigned long vu = 0;
  bool pareil = vu && avant == s && millis() - vu < 1000;  // déjà dessiné
  vu = millis();
  if (pareil) return;
  avant = s;
  qrFaire(s);
  int z = (TFT_L - 8 * TFT_T) / qrTaille, g = (TFT_L - qrTaille * z) / 2;
  tftRempli(0, 0, TFT_L, TFT_L, 0xFFFF);
  for (int y = 0; y < qrTaille; y++) for (int x = 0; x < qrTaille; x++) {
    int n = 0;
    while (qrPoint(x + n, y)) n++;
    if (n) { tftRempli(g + x * z, g + y * z, n * z, z, 0x0000); x += n; }
  }
  tftRempli(0, TFT_L, TFT_L, TFT_H - TFT_L, 0x0000);
  unsigned int i = 0, fin;
  for (int l = 0; l < (TFT_T == 1 ? 3 : 4) && i < titre.length(); l++) {
    unsigned int d = i;
    i = ecrCoupe(titre, i, 19, 0, fin);
    String ligne = titre.substring(d, fin);
    tftTexte(ligne, max(0, (TFT_L - ecrLong(ligne) * 6 * TFT_T) / 2), TFT_L + 4 * TFT_T + l * 9 * TFT_T, TFT_T, 0xFFFF, 0x0000);
  }
}`;
/** « WIFI:… » : what the phones understand to join a network. */
export const wifiText = (ssid: string, pass: string) => {
  const e = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:T:${pass ? 'WPA' : 'nopass'};S:${e(ssid)};${pass ? `P:${e(pass)};` : ''};`;
};
