/* « Carte en direct »: the program sent to the real board also says its variables and the block it plays, keeps a black box
 * that survives a restart, takes new values from the computer and, on an ESP32, shows all of it over the Wi-Fi. */
import { chip } from './boards';
import { type CPart, oledShift, tftDim } from './circuit';
import { i2cOf } from './measure';
import { canMirror, Mirror } from './mirror';
import { t } from './i18n';
import { segList } from './segments';

export const LIVE_BAUD = 115200;
export interface LiveVar { name: string; type: string; label?: string }
export interface LiveSetup { vars: LiveVar[]; tunes: number[]; esp: boolean; wifi: { ssid: string; pass: string } | null; parts: CPart[]; title: string }
const cs = (s: string) => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ') + '"';
const isText = (v: LiveVar) => v.type === 'Texte', isList = (v: LiveVar) => v.type === 'Liste';
/** The variables that are followed (not the lists of texts). */
export const followed = (vars: LiveVar[]) => vars.filter((v) => v.type !== 'ListeTexte').slice(0, 60);

/** The number of the program: the black box of another program says nothing about this one. */
const markOf = (code: string) => { let h = 0x811c9dc5; for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 0x01000193); return (h >>> 0) || 1; };
export function liveCode(code: string, o: LiveSetup): { code: string; mark: number } {
  const vars = followed(o.vars), wifi = o.esp && o.wifi, N = Math.max(1, vars.length);
  const own = /\bwifi(?:Connecter|Creer|Portail)\(/.test(code); // the program goes on the network by itself
  // the libraries come first: « Serial », « Wire » and « SPI » have another meaning after them
  // and the names of the structures: the IDE lists the functions before the first one
  const early = /^(?:#include <.*|struct \w+;)$/gm;
  const libs = [...new Set(code.match(early) ?? [])].join('\n');
  code = code
    .replace(early, '')
    .replace(/\bdelay\(/g, 'suiviAttendre(')
    .replace('do evenements(); while', 'do { evenements(); suiviTour(); } while')
    .replace('void setup() {\n', 'void setup() {\n  suiviDepart();\n')
    .replace('void loop() {\n', 'void loop() {\n  suiviTour();\n');
  if (wifi) {
    const segs = segList().map((x, i) => (['seg4', 'seg7', 'display', 'max7219'].includes(x.p.type) ? i : -1)).filter((i) => i >= 0);
    code = code
      .replace(/(void tmEnvoyer\(\) \{\n)/, `$1  suiviCases('T', ${/\btmNum\b/.test(code) ? 'tmNum' : '0'}, tmSeg, ${/\bTM_NB\b/.test(code) ? 'TM_NB' : '4'});\n`)
      .replace(/(digitalWrite\(LCD_RS, v & 0x01\);)/, 'suiviLcd(0, v | 0x0C);\n  suiviLcd(0, (v | 0x08) & ~0x04);\n  $1')
      .replace(/(digitalWrite\(AFF_VERROU, LOW\);)/, "const uint8_t copie[2] = {dizaines, unites};\n  suiviCases('D', 0, copie, 2);\n  $1");
    if (segs.length) code = code.replace(/(void segEnvoyer\(uint8_t a, const uint8_t \*c\) \{[\s\S]*?segSur\[a\] = true;\n)/, `$1  if (${segs.map((i) => `a == ${i}`).join(' || ')}) suiviCases('S', a, c, SEG_TAILLE[a]);\n`);
  }
  const old = o.esp && chip() === '8266';
  const head = `${libs ? libs + '\n' : ''}struct BoiteNoire;
${wifi ? 'struct SuiviImage;\n' : ''}// Suivi en direct (seulement pour « Carte en direct ») : la carte dit ses variables et le bloc joué,
// et garde une boîte noire qui survit à un redémarrage
const uint32_t SUIVI_MARQUE = @MARQUE@;
struct BoiteNoire {
  uint32_t marque, vie, quand, libre;
  uint16_t bloc, redemarrages, chemin[16];
  uint8_t tete, cause;
};
${old ? `#include <Ticker.h>
#include <user_interface.h>
Ticker suiviMontre;
BoiteNoire suiviBoites[2] __attribute__((section(".noinit")));  // [0] : maintenant, [1] : avant le redémarrage` : o.esp ? `#include <esp_timer.h>
RTC_NOINIT_ATTR BoiteNoire suiviBoites[2];  // [0] : maintenant, [1] : avant le redémarrage` : `BoiteNoire suiviBoites[2] __attribute__((section(".noinit")));  // [0] : maintenant, [1] : avant le redémarrage`}
float suiviNombres[] = {${o.tunes.join(', ') || '0'}};  // les nombres réglables depuis l'ordinateur
// Gardés le temps d'un redémarrage, pour redessiner l'écran avec les nouvelles places
${o.esp && !old ? 'RTC_NOINIT_ATTR ' : ''}uint32_t suiviGarde${o.esp && !old ? '' : ' __attribute__((section(".noinit")))'};
${o.esp && !old ? 'RTC_NOINIT_ATTR ' : ''}float suiviGardes[${Math.max(1, o.tunes.length)}]${o.esp && !old ? '' : ' __attribute__((section(".noinit")))'};
void suiviOrdre(const char *q);
void suiviTour();
void suiviVariable(Print &p, uint8_t i);
void suiviChanger(uint8_t i, const char *v);
decltype(Serial) &suiviVraie = Serial;
// Le câble USB : les ordres de l'ordinateur commencent par le code 16, le reste est pour le programme
class SuiviSerie : public Stream {
  uint8_t tampon[32], tete = 0, queue = 0, lu = 0;
  char ordre[40];
  bool dansOrdre = false;
 public:
${wifi ? '  char journal[2048];\n  uint32_t ecrits = 0;\n' : ''}  void begin(unsigned long, int = 0) {}
  operator bool() { return true; }
  void lire() {
    while (suiviVraie.available()) {
      char c = suiviVraie.read();
      if (c == 16) { dansOrdre = true; lu = 0; }
      else if (dansOrdre) {
        if (c == '\\n') { ordre[lu] = 0; dansOrdre = false; suiviOrdre(ordre); }
        else if (lu < sizeof(ordre) - 1) ordre[lu++] = c;
      } else if ((tete + 1) % 32 != queue) { tampon[tete] = c; tete = (tete + 1) % 32; }
    }
  }
  int available() override { lire(); return (tete + 32 - queue) % 32; }
  int peek() override { return available() ? tampon[queue] : -1; }
  int read() override { int c = peek(); if (c >= 0) queue = (queue + 1) % 32; return c; }
  void flush() override { suiviVraie.flush(); }
  size_t write(uint8_t c) override {
${wifi ? '    journal[ecrits++ % sizeof(journal)] = c;\n' : ''}    return suiviVraie.write(c);
  }
  using Print::write;
} suiviSerie;
#undef Serial
#define Serial suiviSerie
// Un résumé de ce qui est écrit : une variable qui n'a pas changé n'est pas renvoyée
class SuiviSomme : public Print {
 public:
  uint16_t h = 1;
  size_t write(uint8_t c) override { h = h * 31 + c; return 1; }
  using Print::write;
};
void suiviDebut(Print &p, char genre, uint8_t n) {
  p.write((uint8_t)2);
  p.write((uint8_t)genre);
  p.write((uint8_t)"0123456789ABCDEF"[n >> 4]);
  p.write((uint8_t)"0123456789ABCDEF"[n & 15]);
}
void suiviNombre(Print &p, float v) {
  if (v == (long)v && fabs(v) < 1e9) p.print((long)v);
  else p.print(v, 3);
}
void suiviTexte(Print &p, const String &s) { for (unsigned int i = 0; i < s.length() && i < 60; i++) if ((uint8_t)s[i] > 4) p.write((uint8_t)s[i]); }
void suiviListe(Print &p, const float *l) { for (uint8_t i = 0; i < 6; i++) { if (i) p.print(F("; ")); suiviNombre(p, l[i]); } }
void suiviEnvoi(Print &p, uint8_t i) { suiviDebut(p, 'V', i); suiviVariable(p, i); p.write((uint8_t)3); }
void suiviNumero(Print &p) { suiviDebut(p, 'G', 0); p.print(SUIVI_MARQUE); p.write((uint8_t)3); }
void suiviRapport(Print &p) {
  const BoiteNoire &b = suiviBoites[1];
  if (b.marque != SUIVI_MARQUE) return;
  suiviDebut(p, 'X', b.cause);
  p.print(b.vie); p.print(','); p.print(b.quand); p.print(','); p.print(b.libre); p.print(','); p.print(suiviBoites[0].redemarrages);
  for (uint8_t i = 0; i < 16; i++) { p.print(','); p.print(b.chemin[(b.tete + i) & 15]); }
  p.write((uint8_t)3);
}
void suiviReglages(Print &p) { for (uint8_t i = 0; i < ${o.tunes.length}; i++) { suiviDebut(p, 'R', i); suiviNombre(p, suiviNombres[i]); p.write((uint8_t)3); } }
uint16_t suiviAvant[${N}];
void suiviOrdre(const char *q) {
  uint8_t i = atoi(q + 1);
  const char *v = strchr(q, '=');
  if (*q == '?') { memset(suiviAvant, 0, sizeof(suiviAvant)); suiviNumero(suiviVraie); suiviRapport(suiviVraie); suiviReglages(suiviVraie); }
  if (*q == 'v' && v && i < ${vars.length}) { suiviChanger(i, v + 1); suiviAvant[i] = 0; }
  if (*q == 'z') {
    memcpy(suiviGardes, suiviNombres, sizeof(suiviNombres));
    suiviGarde = ~SUIVI_MARQUE;
    suiviVraie.flush();
    ${o.esp ? 'ESP.restart();' : 'cli();\n    asm volatile("jmp 0");'}
  }
  if (*q == 'r' && v && i < ${o.tunes.length}) { suiviNombres[i] = atof(v + 1); suiviDebut(suiviVraie, 'R', i); suiviNombre(suiviVraie, suiviNombres[i]); suiviVraie.write((uint8_t)3); }
}
${wifi ? WIFI(o, own) : ''}${old ? 'void suiviVivant() { suiviBoites[0].vie = millis(); }' : o.esp ? 'void suiviVivant(void *) { suiviBoites[0].vie = millis(); }' : 'ISR(TIMER0_COMPA_vect) { suiviBoites[0].vie = millis(); }  // continue même si le programme est bloqué'}
void suiviDepart() {
  suiviVraie.begin(${LIVE_BAUD});
  BoiteNoire &b = suiviBoites[0];
  bool connue = b.marque == SUIVI_MARQUE;
  // redémarrée pour redessiner l'écran : les nombres restent, et ce n'est pas une panne
  const bool redessine = connue && suiviGarde == ~SUIVI_MARQUE;
  if (redessine) memcpy(suiviNombres, suiviGardes, sizeof(suiviNombres));
  suiviGarde = 0;
  // une vie très courte (la carte redémarre quand on la relie) n'efface pas la précédente
  if (connue && !redessine && (b.vie > 3000 || suiviBoites[1].marque != SUIVI_MARQUE)) suiviBoites[1] = b;
  if (!connue) suiviBoites[1].marque = 0;
  uint16_t fois = connue ? b.redemarrages + !redessine : 0;
  memset(&b, 0, sizeof(b));
  memset(b.chemin, 0xFF, sizeof(b.chemin));
  b.libre = 0xFFFFFFFF;
  b.redemarrages = fois;
  b.marque = SUIVI_MARQUE;
${old ? `  const uint8_t causes[] = {1, 5, 4, 5, 3, 0, 0};  // les raisons de l'ESP8266, dans les numéros de l'ESP32
  if (connue && !redessine) suiviBoites[1].cause = causes[min((int)ESP.getResetInfoPtr()->reason, 6)];
  suiviMontre.attach_ms(20, suiviVivant);` : o.esp ? `  if (connue && !redessine) suiviBoites[1].cause = esp_reset_reason();
  static esp_timer_handle_t montre;
  esp_timer_create_args_t reveil = {};
  reveil.callback = suiviVivant;
  if (esp_timer_create(&reveil, &montre) == ESP_OK) esp_timer_start_periodic(montre, 20000);` : '  TIMSK0 |= _BV(OCIE0A);'}
  suiviVraie.println();
  suiviNumero(suiviVraie);
  suiviRapport(suiviVraie);
${wifi && !own ? (o.wifi!.ssid ? `  WiFi.mode(WIFI_STA);\n  WiFi.begin(${cs(o.wifi!.ssid)}${o.wifi!.pass ? `, ${cs(o.wifi!.pass)}` : ''});\n` : '  WiFi.softAP("Blocs-Arduino");\n') : ''}}
void suiviTour() {
  static bool dedans = false;
  static unsigned long dernier = 0;
  static uint8_t suivante = 0, tour = 0;
  static uint16_t blocDit = 0xFFFF;
  suiviBoites[0].quand = millis();
  if (dedans || millis() - dernier < 30) return;
  dedans = true;
  dernier = millis();
  Serial.lire();
  uint8_t dites = 0;
  for (uint8_t k = 0; k < ${vars.length} && dites < 3; k++) {
    uint8_t i = suivante;
    suivante = (suivante + 1) % ${N};
    SuiviSomme s;
    suiviVariable(s, i);
    if (s.h == suiviAvant[i]) continue;
    suiviAvant[i] = s.h;
    suiviEnvoi(suiviVraie, i);
    dites++;
  }
  if (++tour % 4 == 0 && suiviBoites[0].bloc != blocDit) {
    blocDit = suiviBoites[0].bloc;
    suiviDebut(suiviVraie, 'B', 0);
    suiviVraie.print(blocDit);
    suiviVraie.write((uint8_t)3);
  }
${wifi ? '  suiviReseau();\n' : ''}  dedans = false;
}
void suiviBloc(uint16_t n) {
  BoiteNoire &b = suiviBoites[0];
  b.bloc = n;
  if (b.chemin[(b.tete - 1) & 15] != n) { b.chemin[b.tete & 15] = n; b.tete++; }
${o.esp ? '  uint32_t libre = ESP.getFreeHeap();' : '  extern char *__brkval;\n  extern char __heap_start;\n  uint32_t libre = SP - (uint16_t)(__brkval ? __brkval : &__heap_start);'}
  if (libre < b.libre) b.libre = libre;
  suiviTour();
}
void suiviAttendre(unsigned long ms) {
  if (ms < 5) return delay(ms);
  unsigned long debut = millis();
  do { suiviTour();${o.esp ? ' delay(1);' : ''} } while (millis() - debut < ms);
}
`;
  const tail = `
void suiviVariable(Print &p, uint8_t i) {
  switch (i) {
${vars.map((v, i) => `    case ${i}: ${isText(v) ? 'suiviTexte' : isList(v) ? 'suiviListe' : 'suiviNombre'}(p, ${v.name}); break;`).join('\n')}
  }
}
void suiviChanger(uint8_t i, const char *v) {
  switch (i) {
${vars.map((v, i) => (isList(v) ? '' : `    case ${i}: ${v.name} = ${isText(v) ? 'v' : 'atof(v)'}; break;\n`)).join('')}  }
}
`;
  const all = head + '\n' + code + tail, mark = markOf(all);
  return { code: all.replace('@MARQUE@', mark + 'UL'), mark };
}

/* ---- The Wi-Fi part (ESP32) ---- */
const WIFI = (o: LiveSetup, own: boolean) => {
  const [tw, th] = tftDim(o.parts.find((p) => p.type === 'tft')), strip = tw * 20;
  const oleds = o.parts.filter((p) => p.type === 'oled' && i2cOf(p) !== null), lcds = o.parts.filter((p) => p.type === 'lcd' && i2cOf(p) !== null), hts = o.parts.filter((p) => p.type === 'ht16k33' && i2cOf(p) !== null);
  const at = (l: CPart[]) => l.map((p) => `a == ${i2cOf(p)}`).join(' || ') || 'false', tft = o.parts.some((p) => p.type === 'tft');
  const lcd4 = o.parts.filter((p) => p.type === 'lcd' && p.rows === 4), i2c = oleds.length + lcds.length + hts.length > 0;
  return `#include <WiFi.h>
#include <WebServer.h>
#include <StreamString.h>
WebServer suiviServeur(8080);
// Les écrans, tels qu'ils sont en ce moment : ce qui a changé depuis la dernière demande est envoyé
struct SuiviImage { char genre; uint8_t n; uint16_t taille; uint8_t *d; uint32_t version; } suiviImages[12];
uint32_t suiviVersion = 1;
SuiviImage *suiviImage(char genre, uint8_t n, uint16_t taille) {
  for (SuiviImage &s : suiviImages) {
    if (s.d && s.genre == genre && s.n == n) return &s;
    if (s.d) continue;
    s.genre = genre; s.n = n; s.taille = taille;
    s.d = (uint8_t *)calloc(taille, 1);
    s.version = ++suiviVersion;
    return s.d ? &s : nullptr;
  }
  return nullptr;
}
void suiviCases(char genre, uint8_t n, const uint8_t *c, uint8_t combien) {
  SuiviImage *s = suiviImage(genre, n, combien);
  if (!s || !memcmp(s->d, c, combien)) return;
  memcpy(s->d, c, combien);
  s->version = ++suiviVersion;
}
void suiviSix(Print &p, const uint8_t *d, uint32_t taille) {
  uint32_t reste = 0;
  uint8_t nb = 0;
  while (taille--) {
    reste = (reste << 8) | *d++;
    for (nb += 8; nb >= 6; ) { nb -= 6; p.write((uint8_t)(48 + ((reste >> nb) & 63))); }
  }
  if (nb) p.write((uint8_t)(48 + ((reste << (6 - nb)) & 63)));
  p.write((uint8_t)'!');
  p.write((uint8_t)3);
}
// Écran LCD : lumière, 80 lettres, 8 dessins de 8 lignes, puis l'état de la puce
void suiviLcdOctet(SuiviImage &s, uint8_t v, bool lettre) {
  uint8_t *d = s.d, *lettres = d + 1, *dessins = d + 81, &place = d[145], &dansDessins = d[147];
  if (lettre) {
    if (dansDessins) { dessins[place & 63] = v & 31; place = (place + 1) & 63; }
    else { uint8_t r = place & 0x40 ? 40 : 0; if (r + (place & 63) < 80) lettres[r + (place & 63)] = v; place = (place + 1) & 127; }
  } else if (v & 0x80) { dansDessins = 0; place = v & 127; }
  else if (v & 0x40) { dansDessins = 1; place = v & 63; }
  else if (v == 1) { dansDessins = 0; place = 0; memset(lettres, 32, 80); }
  else if ((v & 0xFE) == 2) { dansDessins = 0; place = 0; }
  s.version = ++suiviVersion;
}
void suiviLcd(uint8_t n, uint8_t v) {
  SuiviImage *s = suiviImage('L', n, 152);
  if (!s) return;
  uint8_t &avant = s->d[146], &haut = s->d[148], &moitie = s->d[149], &quatre = s->d[150];
  if (!s->d[151]) { s->d[151] = 1; memset(s->d + 1, 32, 80); }
  if (((v & 8) != 0) != s->d[0]) { s->d[0] = (v & 8) != 0; s->version = ++suiviVersion; }
  if ((avant & 4) && !(v & 4)) {
    uint8_t q = avant >> 4;
    if (!quatre) { if (q == 2) quatre = 1; }
    else if (!moitie) { haut = q; moitie = 1; }
    else { moitie = 0; suiviLcdOctet(*s, (haut << 4) | q, avant & 1); }
  }
  avant = v;
}
${i2c ? `#include <Wire.h>
// Les mêmes fonctions que Wire : elles passent tout au vrai Wire et gardent une copie de l'image
struct SuiviFil {
  SuiviImage *s = nullptr;
  char genre = 0;
  uint8_t adresse, mode, rang;
  struct { uint8_t col, page, c0, c1, p0, p1, manque, ordre[3], nb, sens; } o[2] = {{0, 0, 0, 127, 0, 7, 0, {0}, 0, 2}, {0, 0, 0, 127, 0, 7, 0, {0}, 0, 2}};
  void oled(uint8_t v) {
    auto &e = o[adresse & 1];
    uint8_t *d = s->d;
    if (!mode) { mode = v & 0x40 ? 2 : 1; return; }
    if (mode == 2) {
      int x = e.col - ${oleds.filter(oledShift).map((p) => `(adresse == ${i2cOf(p)} ? ${oledShift(p)} : 0)`).join(' - ') || '0'};
      if (x >= 0 && x < 128 && d[3 + e.page * 128 + x] != v) { d[3 + e.page * 128 + x] = v; s->version = ++suiviVersion; }
      if (!e.sens) { if (++e.col > e.c1) { e.col = e.c0; if (++e.page > e.p1) e.page = e.p0; } }
      else if (e.col < 131) e.col++;
      return;
    }
    if (e.manque) {
      e.ordre[e.nb++] = v;
      if (--e.manque) return;
      uint8_t a = e.ordre[1], b = e.ordre[2];
      if (e.ordre[0] == 0x20) e.sens = a & 3;
      if (e.ordre[0] == 0x21) { e.c0 = e.col = a & 127; e.c1 = b & 127; }
      if (e.ordre[0] == 0x22) { e.p0 = e.page = a & 7; e.p1 = b & 7; }
      if (e.ordre[0] == 0x81) { d[1] = a; s->version = ++suiviVersion; }
      if (e.ordre[0] == 0xA8) { d[2] = (a & 63) + 1; s->version = ++suiviVersion; }
      return;
    }
    if (v == 0x21 || v == 0x22 || v == 0x20 || v == 0x81 || v == 0x8D || v == 0xA8 || v == 0xD3 || v == 0xD5 || v == 0xD9 || v == 0xDA || v == 0xDB) { e.manque = v == 0x21 || v == 0x22 ? 2 : 1; e.ordre[0] = v; e.nb = 1; }
    else if (v == 0xAE || v == 0xAF) { d[0] = v & 1; s->version = ++suiviVersion; }
    else if (v >= 0xB0 && v <= 0xB7) e.page = v & 7;
    else if (v < 0x10) e.col = (e.col & 0xF0) | v;
    else if (v < 0x20) e.col = ((v & 15) << 4) | (e.col & 15);
  }
  void ht(uint8_t v) {
    uint8_t *d = s->d;
    if (!rang++) {
      if (v < 16) d[19] = v;
      else if ((v & 0xF0) == 0x20) d[16] = v & 1;
      else if ((v & 0xF0) == 0x80) d[17] = v & 1;
      else if ((v & 0xF0) == 0xE0) d[18] = (v & 15) >> 1;
    } else d[d[19]++ & 15] = v;
    s->version = ++suiviVersion;
  }
  void octet(uint8_t v) {
    if (genre == 'L') suiviLcd(adresse, v);
    else if (s && genre == 'O') oled(v);
    else if (s && genre == 'H') ht(v);
  }
  void begin() { Wire.begin(); }
  void begin(int sda, int scl) { Wire.begin(sda, scl); }
  void end() { Wire.end(); }
  void setClock(uint32_t v) { Wire.setClock(v); }
  void setTimeOut(uint16_t v) { Wire.setTimeOut(v); }
  void beginTransmission(uint8_t a) {
    adresse = a; mode = 0; rang = 0;
    genre = ${at(oleds)} ? 'O' : ${at(lcds)} ? 'L' : ${at(hts)} ? 'H' : 0;
    s = genre == 'O' ? suiviImage('O', a, 1027) : genre == 'H' ? suiviImage('H', a, 20) : nullptr;
    Wire.beginTransmission(a);
  }
  size_t write(int v) { octet(v); return Wire.write((uint8_t)v); }
  size_t write(const uint8_t *c, size_t n) { for (size_t i = 0; i < n; i++) write(c[i]); return n; }
  uint8_t endTransmission(bool stop = true) { genre = 0; return Wire.endTransmission(stop); }
  uint8_t requestFrom(int a, int n) { return Wire.requestFrom((uint8_t)a, (uint8_t)n); }
  int available() { return Wire.available(); }
  int read() { return Wire.read(); }
} suiviFil;
#define Wire suiviFil
` : ''}${tft ? `#include <SPI.h>
extern const uint8_t TFT_CS, TFT_DC;
// L'écran couleur : une copie de l'image (1 octet par point), en 16 bandes de 20 lignes
struct SuiviSpi {
  uint8_t *image = nullptr, ordre = 0, nb = 0, p[4], haut = 0;
  bool moitie = false, essaye = false;
  uint16_t x0 = 0, x1 = ${tw - 1}, y0 = 0, y1 = ${th - 1}, x = 0, y = 0;
  uint32_t bandes[16] = {0};
  void commande(uint8_t c) { ordre = c; nb = 0; moitie = false; if (c == 0x2C) { x = x0; y = y0; } }
  void point(uint8_t h, uint8_t b) {
    if (!image && !essaye) { essaye = true; image = (uint8_t *)calloc(${tw}, ${th}); }
    if (image && x < ${tw} && y < ${th}) {
      uint8_t c = (h & 0xE0) | ((h & 7) << 2) | ((b >> 3) & 3);
      uint8_t &o = image[y * ${tw} + x];
      if (o != c || !bandes[y / 20]) { o = c; bandes[y / 20] = ++suiviVersion; }
    }
    if (++x > x1) { x = x0; if (++y > y1) y = y0; }
  }
  void donnee(uint8_t v) {
    if (ordre == 0x2C) { if (moitie) point(haut, v); else haut = v; moitie = !moitie; return; }
    if ((ordre != 0x2A && ordre != 0x2B) || nb > 3) return;
    p[nb++] = v;
    if (nb < 4) return;
    uint16_t a = (p[0] << 8) | p[1], b = (p[2] << 8) | p[3];
    if (ordre == 0x2A) { x0 = a; x1 = b; } else { y0 = a; y1 = b; }
  }
  void begin() { SPI.begin(); }
  template <class... A> void begin(A... a) { SPI.begin(a...); }
  void end() { SPI.end(); }
  void setClockDivider(uint32_t v) { SPI.setClockDivider(v); }
  void setFrequency(uint32_t v) { SPI.setFrequency(v); }
  void beginTransaction(SPISettings v) { SPI.beginTransaction(v); }
  void endTransaction() { SPI.endTransaction(); }
  uint8_t transfer(uint8_t v) {
    if (digitalRead(TFT_CS) == LOW) { if (digitalRead(TFT_DC) == LOW) commande(v); else donnee(v); }
    return SPI.transfer(v);
  }
  void writePixels(const void *d, uint32_t n) {
    const uint8_t *c = (const uint8_t *)d;  // des nombres de 16 bits : l'octet bas d'abord
    if (ordre == 0x2C) for (uint32_t i = 0; i + 1 < n; i += 2) point(c[i + 1], c[i]);
    SPI.writePixels(d, n);
  }
} suiviSpi;
#define SPI suiviSpi
` : ''}void suiviReponse(Print &p, uint32_t connu, uint32_t lu) {
  // les messages du programme depuis la dernière fois
  if (lu > Serial.ecrits || Serial.ecrits - lu > sizeof(Serial.journal)) lu = Serial.ecrits > sizeof(Serial.journal) ? Serial.ecrits - sizeof(Serial.journal) : 0;
  while (lu < Serial.ecrits) p.write((uint8_t)Serial.journal[lu++ % sizeof(Serial.journal)]);
  if (connu > suiviVersion) connu = 0;  // la carte a redémarré
  if (!connu) { suiviNumero(p); suiviRapport(p); suiviReglages(p); }
  for (uint8_t i = 0; i < ${followed(o.vars).length}; i++) suiviEnvoi(p, i);
  suiviDebut(p, 'B', 0); p.print(suiviBoites[0].bloc); p.write((uint8_t)3);
  uint32_t fait = suiviVersion;
  for (SuiviImage &s : suiviImages) if (s.d && s.version > connu) { suiviDebut(p, s.genre, s.n); suiviSix(p, s.d, s.taille); }
${tft ? `  // les bandes de l'écran couleur, la plus ancienne d'abord, quatre à la fois
  static uint8_t paquet[2 * ${strip}];
  for (uint8_t k = 0; k <= 4; k++) {
    int8_t b = -1;
    for (uint8_t i = 0; i < 16; i++) if (suiviSpi.bandes[i] > connu && (b < 0 || suiviSpi.bandes[i] < suiviSpi.bandes[b])) b = i;
    if (b < 0) break;
    if (k == 4) { fait = connu; break; }  // la suite à la prochaine demande
    connu = suiviSpi.bandes[b];
    uint32_t n = 0;
    const uint8_t *d = suiviSpi.image + b * ${strip};
    for (uint16_t i = 0; i < ${strip}; ) { uint8_t c = d[i], r = 0; while (i < ${strip} && d[i] == c && r < 255) { i++; r++; } paquet[n++] = r; paquet[n++] = c; }
    suiviDebut(p, 'F', b);
    suiviSix(p, paquet, n);
  }
` : ''}  suiviDebut(p, 'N', 0); p.print(fait); p.print(','); p.print(Serial.ecrits); p.write((uint8_t)3);
}
const char SUIVI_PAGE[] PROGMEM = R"PAGE(${phonePage(o)})PAGE";
void suiviAdresse(Print &p) { suiviDebut(p, 'A', 0); p.print(WiFi.status() == WL_CONNECTED ? WiFi.localIP() : WiFi.softAPIP()); p.write((uint8_t)3); }
void suiviReseau() {
  static bool pret = false;
  static uint8_t redire = 0;
  if (!pret && (WiFi.status() == WL_CONNECTED || (WiFi.getMode() & WIFI_AP))) {
    pret = true;
    suiviServeur.on("/", []() { suiviServeur.send_P(200, "text/html; charset=utf-8", SUIVI_PAGE); });
    suiviServeur.on("/d", []() {
      StreamString r;
      r.reserve(6000);
      suiviReponse(r, strtoul(suiviServeur.arg("n").c_str(), 0, 10), strtoul(suiviServeur.arg("m").c_str(), 0, 10));
      suiviServeur.send(200, "text/plain; charset=utf-8", static_cast<const String &>(r));
    });
    suiviServeur.on("/c", []() { suiviOrdre(suiviServeur.arg("q").substring(0, 60).c_str()); suiviServeur.send(200, "text/plain", "ok"); });
    suiviServeur.begin();
  }
  if (!pret) return;
  suiviServeur.handleClient();
  if (redire++ == 0) suiviAdresse(suiviVraie);
}
`;
};

/** The page that the board shows to a phone: the screens, the variables, the settings, the messages. */
function phonePage(o: LiveSetup): string {
  const [tw, th] = tftDim(o.parts.find((p) => p.type === 'tft'));
  const names = JSON.stringify(followed(o.vars).map((v) => v.label ?? v.name)).replace(/</g, '\\u003c');
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${o.title.replace(/[<>&]/g, '')}</title>
<style>body{font:16px system-ui,sans-serif;background:#17191d;color:#eceef1;margin:auto;padding:14px;max-width:520px}h1{font-size:19px;margin:0 0 10px}canvas{display:block;width:100%;max-width:480px;image-rendering:pixelated;border-radius:8px;background:#000;margin:0 0 12px}canvas.t{max-width:300px}table{width:100%;border-collapse:collapse}td{padding:7px 4px;border-bottom:1px solid #333}td:last-child{text-align:right;font-weight:600}input{width:100%}pre{background:#0d0f12;border-radius:8px;padding:10px;max-height:180px;overflow:auto;white-space:pre-wrap}#e{color:#e8912d}</style>
<h1>${o.title.replace(/[<>&]/g, '')} <small id=e></small></h1><div id=s></div><table id=v></table><div id=r></div><pre id=m hidden></pre>
<script>
var N=${names},n=0,m=0,C={},T='',R={},$=function(i){return document.getElementById(i)};
function six(t){var o=[],a=0,b=0;for(var i=0;i<t.length;i++){a=(a<<6|t.charCodeAt(i)-48)&65535;b+=6;if(b>=8)b-=8,o.push(a>>b&255)}return o}
function cv(k,w,h){var c=C[k];if(!c){c=C[k]=document.createElement('canvas');c.width=w;c.height=h;if(k=='F')c.className='t';$('s').appendChild(c)}return c.getContext('2d')}
function seg(k,l){var g=cv(k,l.length*44+8,76);g.fillStyle='#111';g.fillRect(0,0,999,76);l.forEach(function(v,i){var x=8+i*44;[[4,0,24,5],[28,5,5,26],[28,37,5,26],[4,63,24,5],[-1,37,5,26],[-1,5,5,26],[4,31,24,5],[34,63,6,6]].forEach(function(q,b){g.fillStyle=v>>b&1?'#ff4030':'#2a1512';g.fillRect(x+q[0],4+q[1],q[2],q[3])})})}
function draw(g,i,d){var c,k,x,y,b;
if(g=='O'){c=cv(g+i,128,d[2]>=16?d[2]:64);var p=c.createImageData(128,64);for(k=0;k<1024;k++)for(b=0;b<8;b++){x=((k>>3+4)*8+b)*128+(k&127);y=d[3+k]>>b&1&&d[0]?255:0;p.data.set([y*.6,y*.85,y,255],x*4)}c.putImageData(p,0,0)}
else if(g=='F'){c=cv('F',${tw},${th});var q=c.createImageData(${tw},20);x=0;for(k=0;k+1<d.length;k+=2)for(b=d[k];b--;x++)q.data.set([(d[k+1]>>5)*36,(d[k+1]>>2&7)*36,(d[k+1]&3)*85,255],x*4);c.putImageData(q,0,i*20)}
else if(g=='L'){var four=${lcdRows(o)},w=four?20:16,h=four?4:2;c=cv(g+i,w*12+8,h*20+8);c.fillStyle=d[0]?'#9c1':'#451';c.fillRect(0,0,999,999);c.fillStyle='#120';c.font='bold 15px monospace';for(y=0;y<h;y++)for(x=0;x<w;x++){k=d[1+[0,40,20,60][y]+x];if(k<16)for(b=0;b<40;b++){if(d[81+(k&7)*8+(b/5|0)]>>4-b%5&1)c.fillRect(5+x*12+b%5*2,5+y*20+(b/5|0)*2,2,2)}else c.fillText(k==223?'\\u00b0':k==126?'\\u2192':k==127?'\\u2190':k==255?'\\u2588':String.fromCharCode(k),5+x*12,19+y*20)}}
else if(g=='H')seg(g+i,d[17]?[d[0],d[2]|(d[4]&2?128:0),d[6],d[8]]:[0,0,0,0]);
else seg(g+i,d)}
function show(t){var a;while((a=t.indexOf('\\x02'))>=0){var z=t.indexOf('\\x03',a);if(z<0)break;T+=t.slice(0,a);var f=t.slice(a+1,z),g=f[0],i=parseInt(f.slice(1,3),16),p=f.slice(3);t=t.slice(z+1);
if(g=='V'){var o=$('v'+i);if(!o){$('v').insertAdjacentHTML('beforeend','<tr><td></td><td id=v'+i+'></td></tr>');o=$('v'+i);o.previousSibling.textContent=N[i]}o.textContent=p}
else if(g=='R'){if(!R[i]){var w=R[i]=document.createElement('input');w.type='range';p=+p;w.min=p<0?p*4:0;w.max=Math.max(10,Math.abs(p)*4);w.step=p%1?.1:1;var l=document.createElement('label'),b=document.createElement('b');l.append('${t('Réglage')} '+(i+1)+' : ',b,w);w.oninput=(function(i,w,b){return function(){b.textContent=w.value;clearTimeout(w.q);w.q=setTimeout(function(){fetch('/c?q=r'+i+'%3D'+w.value)},120)}})(i,w,b);$('r').append(l);w.value=p;b.textContent=p}}
else if(g=='N'){p=p.split(',');n=+p[0];m=+p[1]}
else if('OFLHTSD'.indexOf(g)>=0&&p.slice(-1)=='!')draw(g,i,six(p.slice(0,-1)))}
T=(T+t).slice(-3000);if(T.trim()){$('m').hidden=false;if($('m').textContent!=T){$('m').textContent=T;$('m').scrollTop=1e6}}}
(function go(){fetch('/d?n='+n+'&m='+m).then(function(r){return r.text()}).then(function(t){$('e').textContent='';show(t);setTimeout(go,200)}).catch(function(){$('e').textContent='\\u26a0 ${t('carte muette')}';setTimeout(go,1500)})})();
</script>`;
}
const lcdRows = (o: LiveSetup) => (o.parts.some((p) => p.type === 'lcd' && p.rows === 4) ? 'true' : 'false');

/* ---- What the board says ---- */
export interface BlackBox { alive: number; last: number; free: number; restarts: number; path: number[]; cause: number }
export class LiveFeed extends Mirror {
  values = new Map<number, string>();
  tunes = new Map<number, string>();
  block = -1;
  box: BlackBox | null = null;
  address = '';
  mark = 0; // the program that answers
  seen = 0; // messages understood
  constructor(parts: CPart[]) { super(parts.filter((p) => canMirror(p) || p.type === 'tft')); }
  protected other(kind: string, n: number, text: string): boolean {
    if (!'VRBXAGN'.includes(kind)) return false;
    this.seen++;
    if (kind === 'V') this.values.set(n, text);
    if (kind === 'R') this.tunes.set(n, text);
    if (kind === 'B') this.block = Number(text);
    if (kind === 'G') (this.mark = Number(text)), (this.block = -1);
    if (kind === 'A') this.address = text;
    if (kind === 'X') {
      const x = text.split(',').map(Number);
      if (x.length === 20 && x.every(Number.isFinite)) this.box = { alive: x[0], last: x[1], free: x[2], restarts: x[3], path: x.slice(4).filter((v) => v !== 65535), cause: n };
    }
    return true;
  }
}
