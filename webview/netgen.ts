/* C++ of the ESP32's radio: Wi-Fi, web page, Internet, Bluetooth. Each piece exists twice: for the real board, and for
 * the simulation, where the « Téléphone » window answers on Serial3 (one line per message, its first letter says what). */
import { espCode } from './boards';
import { DAY_POINTS, WebPage, isInput, pageHtml } from './webpage';

export const cstr = (s: string) => '"' + s.replace(/[\\"]/g, '\\$&').replace(/[\r\n]/g, ' ') + '"';
const comment = (s: string) => s.replace(/[\r\n]/g, ' ').replace(/\\$/, '');

/** Simulation: the link with the « Téléphone » window. */
export const SIM_LINK = `// Simulation : le téléphone, la box et Internet sont joués par la fenêtre « Téléphone » (liaison Serial3)
String simLigne = "";
bool simBox = true;            // la box est allumée
long simHeure = -1;            // l'heure envoyée par l'ordinateur, en secondes
unsigned long simHeureA = 0;
void (*simPage)(int, const String &) = nullptr;
void (*simNet)(char, int, const String &) = nullptr;
void (*simBt)(const String &) = nullptr;
void (*simChoix)(int, const String &) = nullptr;
void (*simCarte)(int, const String &) = nullptr;
void simLire() {
  while (Serial3.available()) {
    char c = Serial3.read();
    if (c != '\\n') { if (simLigne.length() < 160) simLigne += c; continue; }
    char genre = simLigne[0];
    int egal = simLigne.indexOf('=');
    int n = simLigne.substring(1, egal).toInt();
    String v = simLigne.substring(egal + 1);
    simLigne = "";
    if (genre == 'w') simBox = n;
    else if (genre == 't') { simHeure = v.toInt(); simHeureA = millis(); }
    else if (genre == 'p' && simPage) simPage(n, v);
    else if ((genre == 'g' || genre == 'm') && simNet) simNet(genre, n, v);
    else if (genre == 'b' && simBt) simBt(v);
    else if (genre == 'c' && simChoix) simChoix(n, v);
    else if (genre == 'r' && simCarte) simCarte(n, v);
  }
}
void simAttendre(unsigned int ms) { unsigned long debut = millis(); while (millis() - debut < ms) simLire(); }
void simDire(char genre, int n, const String &texte) { Serial3.print(genre); Serial3.print(n); Serial3.print('='); Serial3.print(texte); Serial3.print('\\n'); }`;

export const wifiCode = () => espCode() ? `// Wi-Fi de l'ESP32
#include <WiFi.h>
void wifiConnecter(const char *nom, const char *mdp) {
  WiFi.mode(WIFI_STA);
  WiFi.begin(nom, mdp);
  Serial.print("Connexion au Wi-Fi ");
  Serial.println(nom);
  unsigned long debut = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - debut < 15000) delay(250);
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Wi-Fi OK. Dans le navigateur : http://");
    Serial.println(WiFi.localIP().toString());
  } else Serial.println("Pas de Wi-Fi : vérifie le nom et le mot de passe (Wi-Fi 2,4 GHz seulement).");
}
bool wifiOk() { return WiFi.status() == WL_CONNECTED; }
String wifiAdresse() { return WiFi.getMode() == WIFI_AP ? WiFi.softAPIP().toString() : WiFi.localIP().toString(); }`
: `// Wi-Fi simulé
bool wifiDemande = false, wifiPropre = false;
void wifiConnecter(const char *nom, const char *mdp) {
  wifiDemande = true;
  Serial.print("Connexion au Wi-Fi ");
  Serial.println(nom);
  simDire('C', 0, nom);
  simAttendre(900);
  if (simBox) Serial.println("Wi-Fi OK (simulation). Dans le navigateur : http://192.168.1.42");
  else Serial.println("Pas de Wi-Fi : la box est éteinte (simulation).");
}
bool wifiOk() { simLire(); return wifiDemande && simBox; }
String wifiAdresse() { return wifiPropre ? "192.168.4.1" : wifiOk() ? "192.168.1.42" : "0.0.0.0"; }`;

export const apCode = () => espCode() ? `// Le Wi-Fi de la carte, sans box : le téléphone s'y connecte et la page s'ouvre toute seule
#include <DNSServer.h>
DNSServer dnsCarte;
void wifiCreer(const char *nom, const char *mdp) {
  WiFi.mode(WIFI_AP);
  WiFi.softAP(nom, strlen(mdp) >= 8 ? mdp : NULL);  // un mot de passe a 8 caractères au moins
  dnsCarte.start(53, "*", WiFi.softAPIP());
  Serial.print("Wi-Fi « ");
  Serial.print(nom);
  Serial.print(strlen(mdp) >= 8 ? " » prêt" : " » prêt, sans mot de passe");
  Serial.print(". Dans le navigateur : http://");
  Serial.println(WiFi.softAPIP().toString());
}`
: `// Le Wi-Fi de la carte, simulé
void wifiCreer(const char *nom, const char *mdp) {
  wifiPropre = true;
  simDire('A', strlen(mdp) >= 8, nom);
  Serial.println("Wi-Fi de la carte prêt (simulation). Dans le navigateur : http://192.168.4.1");
}`;

/** The Wi-Fi of the house is chosen on the phone, and kept in the board. */
export const portalCode = () => espCode() ? `// Le Wi-Fi se choisit sur le téléphone : la carte fait son propre réseau, une page montre les box autour, puis le choix est gardé
#include <Preferences.h>
#include <DNSServer.h>
#include <WebServer.h>
String portailTexte(const String &s) {  // un nom de réseau, sans danger dans la page
  String t = "";
  for (unsigned int i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '<' || c == '>' || c == '&' || c == '"' || c == '\\'') t += "&#" + String((int)c) + ";"; else t += c;
  }
  return t;
}
bool portailEssayer(const String &nom, const String &mdp, unsigned long ms) {  // vrai si la carte est connectée
  WiFi.begin(nom.c_str(), mdp.length() ? mdp.c_str() : NULL);
  unsigned long debut = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - debut < ms) {
    if (digitalRead(0) == LOW) return false;  // bouton BOOT : on veut changer de box
    delay(50);
  }
  return WiFi.status() == WL_CONNECTED;
}
void wifiPortail(const char *reseau) {
  pinMode(0, INPUT_PULLUP);
  Preferences memoire;
  memoire.begin("blocs-wifi", false);
  String nom = memoire.getString("nom", ""), mdp = memoire.getString("mdp", "");
  WiFi.mode(WIFI_STA);
  if (nom.length()) {
    Serial.println("Connexion au Wi-Fi « " + nom + " » (appuie sur BOOT pour en changer)");
    unsigned long debut = millis();
    while (millis() - debut < 1500 && digitalRead(0) == HIGH) delay(20);
    if (digitalRead(0) == LOW) { nom = ""; mdp = ""; memoire.clear(); Serial.println("Wi-Fi oublié."); }
    else if (portailEssayer(nom, mdp, 15000)) { memoire.end(); Serial.println("Wi-Fi OK. Dans le navigateur : http://" + WiFi.localIP().toString()); return; }
  }
  WiFi.disconnect();
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP(reseau);
  Serial.println("Sur le téléphone, choisis le Wi-Fi « " + String(reseau) + " » : une page s'ouvre (sinon http://192.168.4.1)");
  String liste = "", message = "", nouveauNom = "", nouveauMdp = "";
  auto chercher = [&]() {
    int n = WiFi.scanNetworks();
    liste = "";
    for (int i = 0; i < n && i < 20; i++) if (WiFi.SSID(i).length()) liste += "<option>" + portailTexte(WiFi.SSID(i)) + "</option>";
    WiFi.scanDelete();
  };
  chercher();
  DNSServer dns;
  WebServer serveur(80);
  dns.start(53, "*", WiFi.softAPIP());
  serveur.on("/", [&]() {
    serveur.send(200, "text/html; charset=utf-8", "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Wi-Fi</title><style>body{font:18px system-ui,sans-serif;background:#17191d;color:#eceef1;padding:20px;max-width:420px;margin:auto}select,input,button{font:inherit;width:100%;box-sizing:border-box;padding:13px;margin:6px 0 16px;border-radius:12px;border:1px solid #555;background:#24272d;color:inherit}button{background:#378ef0;border:0;font-weight:600}p{color:#e8912d}a{color:#9ab}</style><h1>Wi-Fi de la maison</h1><p>" + message + "</p><form method=post action=/choix><label>R&eacute;seau<select name=n>" + liste + "</select></label><label>Mot de passe<input name=m type=password></label><button>Se connecter</button></form><a href=/chercher>Chercher encore</a>");
  });
  serveur.on("/chercher", [&]() { chercher(); serveur.sendHeader("Location", "/"); serveur.send(302, "text/plain", ""); });
  serveur.on("/choix", HTTP_POST, [&]() {
    nouveauNom = serveur.arg("n"); nouveauMdp = serveur.arg("m");
    serveur.send(200, "text/html; charset=utf-8", "<meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta http-equiv=refresh content='18;url=/'><body style='font:20px system-ui;background:#17191d;color:#eceef1;padding:20px'>La carte essaie... Si ce Wi-Fi de r&eacute;glage dispara&icirc;t, c&rsquo;est gagn&eacute; !");
  });
  serveur.onNotFound([&]() { serveur.sendHeader("Location", "http://192.168.4.1/"); serveur.send(302, "text/plain", ""); });
  serveur.begin();
  unsigned long essai = millis();
  while (true) {
    dns.processNextRequest();
    serveur.handleClient();
    delay(2);
    if (nouveauNom.length()) {
      delay(500);  // la réponse part avant l'essai
      if (portailEssayer(nouveauNom, nouveauMdp, 15000)) { memoire.putString("nom", nouveauNom); memoire.putString("mdp", nouveauMdp); break; }
      message = "Pas de connexion : v&eacute;rifie le mot de passe.";
      nouveauNom = "";
      WiFi.disconnect();
    }
    // la box était peut-être seulement éteinte : on essaie encore, si personne ne règle la carte
    if (nom.length() && WiFi.softAPgetStationNum() == 0 && millis() - essai > 60000) {
      if (portailEssayer(nom, mdp, 12000)) break;
      WiFi.disconnect();
      essai = millis();
    }
  }
  serveur.stop();
  dns.stop();
  memoire.end();
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_STA);
  Serial.println("Wi-Fi OK. Dans le navigateur : http://" + WiFi.localIP().toString());
}`
: `// Le Wi-Fi se choisit sur le téléphone (simulation)
String portailNom = "";
void portailRecu(int n, const String &v) { portailNom = v; }
void wifiPortail(const char *reseau) {
  simChoix = portailRecu;
  Serial.print("Sur le téléphone, choisis le Wi-Fi de la maison (réseau de réglage : ");
  Serial.print(reseau);
  Serial.println(")");
  simDire('P', 0, reseau);
  while (!portailNom.length()) simLire();
  wifiConnecter(portailNom.c_str(), "");
}`;

/** The page: its values are texts, one per item; `webNouveau` is set when the phone changes one. */
export function webCode(p: WebPage): string {
  const n = Math.max(1, p.items.length);
  const names = p.items.map((i, k) => `//   ${k} : ${comment(i.name)}${isInput(i.kind) ? ' (réglé sur le téléphone)' : ''}`).join('\n');
  const start = p.items.map((i) => (i.kind === 'toggle' ? '"0"' : i.kind === 'slider' ? cstr(String(i.min ?? 0)) : i.kind === 'color' ? '"16777215"' : '""')).join(', ') || '""';
  const common = `// La page web de la carte. Ses éléments :
${names || '//   (aucun)'}
const uint8_t WEB_N = ${n};
String webValeurs[WEB_N] = {${start}};
bool webNouveau[WEB_N];  // changé sur le téléphone, pas encore traité
bool webChange(uint8_t n) { bool oui = webNouveau[n]; webNouveau[n] = false; return oui; }`;
  if (!espCode()) return `${common}
void webMontrer(uint8_t n, const String &valeur) {
  if (webValeurs[n] == valeur) return;
  webValeurs[n] = valeur;
  simDire('V', n, valeur);
}
void webRecu(int n, const String &v) { if (n >= 0 && n < WEB_N) { webValeurs[n] = v; webNouveau[n] = true; } }
void webDemarrer() {
  simPage = webRecu;
  simDire('O', 0, "");
  for (uint8_t i = 0; i < WEB_N; i++) simDire('V', i, webValeurs[i]);
}`;
  const days = p.items.map((i, k) => (i.kind === 'chart' && i.day ? k : -1)).filter((k) => k >= 0);
  const dayCode = !days.length ? '' : `// Les courbes sur 24 heures : une moyenne toutes les 10 minutes, gardée en mémoire (perdue si la carte s'éteint)
const uint8_t JOUR_POINTS = ${DAY_POINTS}, JOUR_N = ${days.length};
const uint8_t JOUR_ELEMENT[JOUR_N] = {${days.join(', ')}};
struct Jour { float v[JOUR_POINTS], mini[24], maxi[24]; float somme; uint32_t nb; };  // mini et maxi : heure par heure
Jour jours[JOUR_N];
long jourTour = -1;  // le tour de 10 minutes en cours
void jourAvancer() {
  long t = millis() / 600000UL;
  if (jourTour < 0 || t < jourTour) {
    for (Jour &j : jours) { for (float &x : j.v) x = NAN; for (float &x : j.mini) x = NAN; for (float &x : j.maxi) x = NAN; j.somme = 0; j.nb = 0; }
    jourTour = t;
  }
  while (jourTour < t) {
    for (Jour &j : jours) { j.v[jourTour % JOUR_POINTS] = j.nb ? j.somme / j.nb : NAN; j.somme = 0; j.nb = 0; }
    jourTour++;
    if (jourTour % 6 == 0) for (Jour &j : jours) j.mini[jourTour / 6 % 24] = j.maxi[jourTour / 6 % 24] = NAN;
  }
}
void jourNoter(uint8_t n, const String &valeur) {
  for (uint8_t k = 0; k < JOUR_N; k++) if (JOUR_ELEMENT[k] == n && valeur.length() && (isDigit(valeur[0]) || valeur[0] == '-')) {
    String s = valeur;
    s.replace(',', '.');
    float x = s.toFloat();
    jourAvancer();
    Jour &j = jours[k];
    uint8_t h = jourTour / 6 % 24;
    j.somme += x; j.nb++;
    if (isnan(j.mini[h]) || x < j.mini[h]) j.mini[h] = x;
    if (isnan(j.maxi[h]) || x > j.maxi[h]) j.maxi[h] = x;
  }
}
String jourNombre(float x) { return isnan(x) ? String("null") : String(x, 2); }
String jourTexte(uint8_t n) {
  jourAvancer();
  for (uint8_t k = 0; k < JOUR_N; k++) if (JOUR_ELEMENT[k] == n) {
    Jour &j = jours[k];
    String t = "{\\"p\\":600,\\"a\\":0,\\"v\\":[";
    t.reserve(1400);
    for (uint8_t i = 1; i < JOUR_POINTS; i++) t += jourNombre(j.v[(jourTour + i) % JOUR_POINTS]) + ",";
    t += jourNombre(j.nb ? j.somme / j.nb : NAN);  // les dernières minutes
    float mini = NAN, maxi = NAN;
    for (uint8_t i = 0; i < 24; i++) {
      if (!isnan(j.mini[i]) && !(mini <= j.mini[i])) mini = j.mini[i];
      if (!isnan(j.maxi[i]) && !(maxi >= j.maxi[i])) maxi = j.maxi[i];
    }
    return t + "],\\"lo\\":" + jourNombre(mini) + ",\\"hi\\":" + jourNombre(maxi) + "}";
  }
  return "{}";
}
`;
  const html = pageHtml(p);
  const lines: string[] = [];
  for (const l of html.split('\n')) for (let i = 0; i < l.length || i === 0; i += 180) lines.push(cstr(l.slice(i, i + 180) + (i + 180 >= l.length ? '\u0004' : '')).replace('\u0004', '\\n'));
  return `${common}
${dayCode}void webMontrer(uint8_t n, const String &valeur) { webValeurs[n] = valeur;${days.length ? ' jourNoter(n, valeur);' : ''} }

#include <WebServer.h>
WebServer serveurWeb(80);
const char WEB_PAGE[] PROGMEM =
${lines.map((l) => '  ' + l).join('\n')};
String webTexte(const String &s) {  // un texte pour le téléphone (JSON)
  String t = "\\"";
  for (unsigned int i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '"' || c == '\\\\') t += '\\\\';
    t += (uint8_t)c < 32 ? ' ' : c;
  }
  return t + "\\"";
}
void webLesValeurs() {
  String t = "[";
  for (uint8_t i = 0; i < WEB_N; i++) { if (i) t += ','; t += webTexte(webValeurs[i]); }
  serveurWeb.send(200, "application/json; charset=utf-8", t + "]");
}
void webRegler() {  // un bouton ou un réglage touché sur le téléphone
  int n = serveurWeb.arg("n").toInt();
  if (serveurWeb.hasArg("n") && n >= 0 && n < WEB_N) { webValeurs[n] = serveurWeb.arg("v"); webNouveau[n] = true; }
  serveurWeb.send(200, "text/plain", "ok");
}
void webAccueil() { serveurWeb.send_P(200, "text/html; charset=utf-8", WEB_PAGE); }
void webDemarrer() {
  serveurWeb.on("/", webAccueil);
  serveurWeb.on("/v", webLesValeurs);
  serveurWeb.on("/b", webRegler);
${days.length ? '  serveurWeb.on("/h", []() { serveurWeb.send(200, "application/json", jourTexte(serveurWeb.arg("n").toInt())); });\n' : ''}  serveurWeb.onNotFound([]() { serveurWeb.sendHeader("Location", "http://" + wifiAdresse() + "/"); serveurWeb.send(302, "text/plain", ""); });
  serveurWeb.begin();
}`;
}

export const timeCode = () => espCode() ? `// L'heure d'Internet (serveurs NTP), heure de Paris avec l'heure d'été
#include <time.h>
String heureInternet() {
  static bool pret = false;
  if (!pret) { configTzTime("CET-1CEST,M3.5.0,M10.5.0/3", "pool.ntp.org"); pret = true; }
  struct tm t;
  if (!getLocalTime(&t, 200)) return "--:--:--";
  char b[9];
  strftime(b, sizeof b, "%H:%M:%S", &t);
  return String(b);
}` : `// L'heure d'Internet : celle de l'ordinateur (simulation)
String heureInternet() {
  if (!wifiOk() || simHeure < 0) return "--:--:--";
  unsigned long s = (simHeure + (millis() - simHeureA) / 1000) % 86400UL;
  char b[9];
  sprintf(b, "%02d:%02d:%02d", (int)(s / 3600), (int)(s / 60 % 60), (int)(s % 60));
  return String(b);
}`;

export const getCode = () => `// Lire une adresse d'Internet
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
String internetLire(const String &adresse) {
  if (!wifiOk()) return "";
  HTTPClient http;
  WiFiClientSecure sur;
  sur.setInsecure();  // la liaison est chiffrée, mais le certificat du site n'est pas vérifié
  bool pret = adresse.startsWith("https") ? http.begin(sur, adresse) : http.begin(adresse);
  if (!pret) return "";
  http.setTimeout(8000);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  int code = http.GET();
  String page = code == 200 ? http.getString() : String("");
  if (code != 200) { Serial.print("Internet : réponse "); Serial.println(code); }
  http.end();
  return page;
}
// Cherche une valeur dans une réponse JSON : "current.temperature_2m", "results.0.name"… (chemin vide : toute la réponse)
String jsonValeur(const String &json, const String &chemin) {
  int p = 0;
  String reste = chemin;
  while (reste.length()) {
    int point = reste.indexOf('.');
    String cle = point < 0 ? reste : reste.substring(0, point);
    reste = point < 0 ? String("") : reste.substring(point + 1);
    if (cle.length() && isDigit(cle[0])) {  // le n-ième élément d'une liste
      p = json.indexOf('[', p);
      if (p < 0) return "";
      p++;
      for (int n = cle.toInt(), niveau = 0; n > 0; p++) {
        if (p >= (int)json.length()) return "";
        char c = json[p];
        if (c == '[' || c == '{') niveau++;
        else if (c == ']' || c == '}') { if (--niveau < 0) return ""; }
        else if (c == ',' && niveau == 0) n--;
      }
    } else {
      p = json.indexOf("\\"" + cle + "\\":", p);
      if (p < 0) { p = -1; return ""; }
      p += cle.length() + 3;
    }
  }
  if (!chemin.length()) return json;
  while (json[p] == ' ') p++;
  if (json[p] == '"') return json.substring(p + 1, json.indexOf('"', p + 1));
  int fin = p;
  while (fin < (int)json.length() && json[fin] != ',' && json[fin] != '}' && json[fin] != ']') fin++;
  return json.substring(p, fin);
}`;

export const fetchCode = () => espCode() ? `// Une donnée d'Internet, relue de temps en temps (entre deux lectures, la dernière valeur est rendue)
String donneeInternet(uint8_t n, const char *adresse, const char *chemin, unsigned long minutes) {
  static String valeurs[8];
  static unsigned long quand[8];
  if (n > 7) return "";
  if (!quand[n] || millis() - quand[n] > (valeurs[n].length() ? minutes * 60000UL : 30000UL)) {
    String v = jsonValeur(internetLire(adresse), chemin);
    if (v.length()) valeurs[n] = v;
    quand[n] = millis() | 1;
  }
  return valeurs[n];
}` : `// Une donnée d'Internet : la valeur tapée dans la fenêtre « Téléphone » (simulation)
String netValeurs[8];
bool netDemande[8];
String donneeInternet(uint8_t n, const char *adresse, const char *chemin, unsigned long minutes) {
  if (n > 7 || !wifiOk()) return "";
  if (!netDemande[n]) { netDemande[n] = true; simDire('G', n, String(chemin) + " " + adresse); simAttendre(200); }
  return netValeurs[n];
}`;

export const WEATHER: [string, string][] = [['température (°C)', '0'], ['humidité (%)', '1'], ['vent (km/h)', '2'], ['pluie (mm)', '3'], ['ciel (texte)', '4'], ['maximum du jour (°C)', '5'], ['minimum du jour (°C)', '6']];
const SKY = `String meteoCiel(int c) {
  return c == 0 ? "soleil" : c <= 2 ? "éclaircies" : c == 3 ? "nuages" : c <= 48 ? "brouillard" : c <= 67 ? "pluie" : c <= 77 ? "neige" : c <= 82 ? "averses" : c <= 86 ? "neige" : "orage";
}`;
export const weatherCode = () => espCode() ? `// La météo (open-meteo.com, gratuit et sans compte), relue toutes les 10 minutes
${SKY}
String meteo(const String &ville, uint8_t quoi) {
  static String villes[3], lieux[3], valeurs[3][7];
  static unsigned long quand[3];
  uint8_t k = 0;
  while (k < 2 && villes[k].length() && villes[k] != ville) k++;
  if (villes[k] != ville) { villes[k] = ville; lieux[k] = ""; quand[k] = 0; for (uint8_t i = 0; i < 7; i++) valeurs[k][i] = ""; }
  if (!quand[k] || millis() - quand[k] > (valeurs[k][0].length() ? 600000UL : 30000UL)) {
    quand[k] = millis() | 1;
    if (!lieux[k].length()) {  // où est la ville ?
      String nom = "";
      for (unsigned int i = 0; i < ville.length(); i++) {
        char h[4];
        if (isalnum((unsigned char)ville[i])) nom += ville[i]; else { sprintf(h, "%%%02X", (uint8_t)ville[i]); nom += h; }
      }
      String r = internetLire("https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name=" + nom);
      String lat = jsonValeur(r, "latitude");
      if (lat.length()) lieux[k] = "latitude=" + lat + "&longitude=" + jsonValeur(r, "longitude");
    }
    if (lieux[k].length()) {
      String r = internetLire("https://api.open-meteo.com/v1/forecast?" + lieux[k] + "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto");
      const char *cles[7] = {"current.temperature_2m", "current.relative_humidity_2m", "current.wind_speed_10m", "current.precipitation", "current.weather_code", "daily.temperature_2m_max.0", "daily.temperature_2m_min.0"};
      if (r.length()) for (uint8_t i = 0; i < 7; i++) valeurs[k][i] = jsonValeur(r, cles[i]);
    }
  }
  if (!valeurs[k][quoi].length()) return "?";
  return quoi == 4 ? meteoCiel(valeurs[k][4].toInt()) : valeurs[k][quoi];
}` : `// La météo : celle réglée dans la fenêtre « Téléphone » (simulation)
${SKY}
String meteoValeurs[7];
String meteo(const String &ville, uint8_t quoi) {
  static String demandee = "";
  if (!wifiOk()) return "?";
  if (demandee != ville) { demandee = ville; simDire('M', 0, ville); simAttendre(200); }
  if (!meteoValeurs[quoi].length()) return "?";
  return quoi == 4 ? meteoCiel(meteoValeurs[4].toInt()) : meteoValeurs[quoi];
}`;
export const simNetCode = (get: boolean, weather: boolean) => `void netRecu(char genre, int n, const String &v) {
${weather ? "  if (genre == 'm' && n >= 0 && n < 7) meteoValeurs[n] = v;\n" : ''}${get ? "  if (genre == 'g' && n >= 0 && n < 8) netValeurs[n] = v;\n" : ''}}`;

export const notifyCode = () => espCode() ? `// Une notification sur le téléphone, avec l'application gratuite ntfy (ntfy.sh). Le nom du canal est public : choisis-le difficile à deviner.
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
void notifier(const String &canal, const String &texte) {
  static unsigned long avant = 0;
  if (avant && millis() - avant < 5000) { Serial.println("Notification ignorée : 5 secondes au moins entre deux."); return; }
  if (!wifiOk()) return;
  avant = millis() | 1;
  HTTPClient http;
  WiFiClientSecure sur;
  sur.setInsecure();  // la liaison est chiffrée, mais le certificat du site n'est pas vérifié
  if (!http.begin(sur, "https://ntfy.sh/" + canal)) return;
  int code = http.POST((uint8_t *)texte.c_str(), texte.length());
  Serial.println(code == 200 ? "Notification envoyée." : "Notification refusée.");
  http.end();
}` : `// Une notification sur le téléphone simulé
void notifier(const String &canal, const String &texte) {
  static unsigned long avant = 0;
  if (avant && millis() - avant < 5000) { Serial.println("Notification ignorée : 5 secondes au moins entre deux."); return; }
  if (!wifiOk()) return;
  avant = millis() | 1;
  simDire('N', 0, canal + "|" + texte);
}`;

const BT_READ = `String btMessage = "", btLigne = "";`;
export const btCode = (name: string) => espCode() ? `// Bluetooth de l'ESP32 : le téléphone voit « ${comment(name)} » (Android, avec l'appli « Serial Bluetooth Terminal »)
#include <BluetoothSerial.h>
BluetoothSerial bluetooth;
${BT_READ}
bool btRecu() {  // vrai quand une ligne entière est arrivée
  while (bluetooth.available()) {
    char c = bluetooth.read();
    if (c == '\\n') { btMessage = btLigne; btMessage.trim(); btLigne = ""; return true; }
    if (c != '\\r' && btLigne.length() < 60) btLigne += c;
  }
  return false;
}` : `// Bluetooth simulé
struct { void println(const String &s) { simDire('B', 0, s); } } bluetooth;
String btMessage = "";
bool btArrive = false;
void btLigneRecue(const String &s) { btMessage = s; btArrive = true; }
bool btRecu() { simLire(); bool oui = btArrive; btArrive = false; return oui; }`;

/** The programme is sent through the Wi-Fi after the first time. */
export const otaCode = () => espCode() ? `// Téléverser par Wi-Fi : la carte écoute l'ordinateur pendant que le programme tourne
#include <ArduinoOTA.h>
void otaDemarrer(const char *nom, const char *mdp) {
  ArduinoOTA.setHostname(nom);
  if (strlen(mdp)) ArduinoOTA.setPassword(mdp);
  ArduinoOTA.onStart([]() { Serial.println("Nouveau programme par Wi-Fi..."); });
  ArduinoOTA.onEnd([]() { Serial.println("Reçu, la carte redémarre."); });
  ArduinoOTA.onError([](ota_error_t e) { Serial.println(e == OTA_AUTH_ERROR ? "Refusé : mauvais mot de passe." : "Le téléversement par Wi-Fi a échoué."); });
  ArduinoOTA.begin();
  Serial.println("Téléversement par Wi-Fi prêt : " + String(nom) + " à l'adresse " + wifiAdresse());
}` : `// Téléverser par Wi-Fi : rien à faire dans la simulation
void otaDemarrer(const char *nom, const char *mdp) {
  Serial.print("Téléversement par Wi-Fi prêt (simulation) : ");
  Serial.println(nom);
}`;
/** A name that the network accepts: letters, digits and « - ». */
export const hostName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 31) || 'ma-carte';

/** The names that the boards send to each other; `on`: an event block waits for it, `in`: this board reads it. */
export interface NowName { name: string; on: boolean; in: boolean }
/** Several ESP32 talk without a box (ESP-NOW). */
export const nowCode = (group: string, names: NowName[]) => {
  const q = (s: string) => JSON.stringify(s).replace(/\?\?/g, '?\\?'), n = Math.max(1, names.length);
  const common = `const uint8_t NOW_N = ${n};
const char *const NOW_NOMS[NOW_N] = {${names.length ? names.map((x) => q(x.name)).join(', ') : '""'}};
const bool NOW_QUAND[NOW_N] = {${names.length ? names.map((x) => x.on).join(', ') : 'false'}};  // un bloc « quand » attend ce nom
String nowValeurs[NOW_N];              // reçues des autres cartes
unsigned long nowA[NOW_N];             // à quel moment
bool nowVu[NOW_N], nowNeuf[NOW_N];
bool nowArrive(uint8_t n) { bool oui = nowNeuf[n]; nowNeuf[n] = false; return oui; }
float nowDepuis(uint8_t n) { return nowVu[n] ? (millis() - nowA[n]) / 1000.0 : 9999; }
float nowNombre(uint8_t n) { String s = nowValeurs[n]; s.replace(',', '.'); return s.toFloat(); }
void nowRecu(uint8_t n, const String &valeur) { nowValeurs[n] = valeur; nowA[n] = millis(); nowVu[n] = true; nowNeuf[n] = NOW_QUAND[n]; }
String nowEnvoye[NOW_N];
unsigned long nowEnvoyeA[NOW_N];
bool nowPareil(uint8_t n, const String &valeur) {  // la même valeur, en boucle : 3 fois par seconde suffisent
  if (nowEnvoyeA[n] && valeur == nowEnvoye[n] && (long)(millis() - nowEnvoyeA[n]) < 300) return true;
  nowEnvoye[n] = valeur;
  nowEnvoyeA[n] = millis() | 1;
  return false;
}`;
  if (!espCode()) return `// Une autre carte : dans la simulation, c'est l'onglet « Autre carte » du téléphone
${common}
void nowRecuSim(int n, const String &v) { if (n < NOW_N) nowRecu(n, v); }
void nowTour() { simCarte = nowRecuSim; }
void nowEnvoyer(uint8_t n, const String &valeur) { if (!nowPareil(n, valeur)) simDire('R', n, valeur); }`;
  return `// Les cartes ESP32 se parlent directement, sans box (ESP-NOW)
#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
const char NOW_GROUPE[] = ${q(group)};  // le même sur toutes les cartes
${common}
struct NowPaquet { uint8_t taille; char t[240]; };
NowPaquet nowFile[12];
volatile uint8_t nowDebut = 0, nowFin = 0;
portMUX_TYPE nowVerrou = portMUX_INITIALIZER_UNLOCKED;
void nowRange(const uint8_t *data, int taille) {  // appelé par le Wi-Fi : on range, on lira plus tard
  if (taille < 1 || taille > 239 || strncmp((const char *)data, "BLOCS|", min(taille, 6))) return;
  portENTER_CRITICAL(&nowVerrou);
  uint8_t suivant = (nowFin + 1) % 12;
  if (suivant != nowDebut) {
    memcpy(nowFile[nowFin].t, data, taille);
    nowFile[nowFin].t[taille] = 0;
    nowFile[nowFin].taille = taille;
    nowFin = suivant;
  }
  portEXIT_CRITICAL(&nowVerrou);
}
#if ESP_ARDUINO_VERSION_MAJOR >= 3
void nowQuandRecu(const esp_now_recv_info_t *, const uint8_t *data, int taille) { nowRange(data, taille); }
#else
void nowQuandRecu(const uint8_t *, const uint8_t *data, int taille) { nowRange(data, taille); }
#endif
const uint8_t NOW_TOUS[6] = {255, 255, 255, 255, 255, 255};
bool nowPret = false;
uint16_t nowMoi, nowNumero = 0;
uint8_t nowCanal = 1, nowSonde = 1;                      // sans box : on se retrouve sur le canal 1
unsigned long nowBalise = 0, nowFixeA = 0, nowSautA = 0;  // nowFixeA : une carte reliée à une box a parlé
String nowMessage[NOW_N], nowDernier[NOW_N];
uint8_t nowReste[NOW_N];
unsigned long nowRepete[NOW_N];
bool nowFixe() { return WiFi.status() == WL_CONNECTED || (WiFi.getMode() & WIFI_AP); }  // le canal est celui de la box
void nowCanalMettre(uint8_t c) { esp_wifi_set_channel(c, WIFI_SECOND_CHAN_NONE); }
bool nowDemarrer() {
  if (nowPret) return true;
  if (WiFi.getMode() == WIFI_OFF) WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);  // une carte qui dort n'entend pas les autres
  if (esp_now_init() != ESP_OK) return false;
  esp_now_register_recv_cb(nowQuandRecu);
  esp_now_peer_info_t tous = {};
  memcpy(tous.peer_addr, NOW_TOUS, 6);
  tous.ifidx = WiFi.getMode() == WIFI_AP ? WIFI_IF_AP : WIFI_IF_STA;
  esp_now_add_peer(&tous);
  nowMoi = esp_random();
  if (!nowFixe()) nowCanalMettre(nowCanal);
  return nowPret = true;
}
void nowPoster(const String &corps) {
  esp_now_peer_info_t tous = {};
  if (esp_now_get_peer(NOW_TOUS, &tous) == ESP_OK) {
    wifi_interface_t par = WiFi.getMode() == WIFI_AP ? WIFI_IF_AP : WIFI_IF_STA;
    if (tous.ifidx != par) { tous.ifidx = par; esp_now_mod_peer(&tous); }
  }
  String m = String("BLOCS|") + (nowFixe() ? "F|" : "L|") + NOW_GROUPE + "|" + corps;
  esp_now_send(NOW_TOUS, (const uint8_t *)m.c_str(), min((int)m.length(), 239));
}
void nowEnvoyer(uint8_t n, const String &valeur) {
  if (nowPareil(n, valeur) || !nowDemarrer()) return;
  nowMessage[n] = String(nowMoi) + "-" + String(++nowNumero) + "|" + NOW_NOMS[n] + "|" + valeur;
  if (!nowFixe()) { nowCanalMettre(nowCanal); nowSautA = millis(); }
  nowPoster(nowMessage[n]);
  nowReste[n] = 2;  // répété deux fois, au cas où : l'autre carte n'en garde qu'un
  nowRepete[n] = millis();
}
void nowLire(const String &m) {  // BLOCS|F ou L|groupe|numéro|nom|valeur
  int a = m.indexOf('|', 8), b = m.indexOf('|', a + 1), c = m.indexOf('|', b + 1);
  if (a < 0 || m.substring(8, a) != NOW_GROUPE) return;
  if (m[6] == 'F') nowFixeA = millis() | 1;
  if (b < 0 || c < 0) return;
  String numero = m.substring(a + 1, b), nom = m.substring(b + 1, c);
  for (uint8_t n = 0; n < NOW_N; n++) if (nom == NOW_NOMS[n] && nowDernier[n] != numero) {
    nowDernier[n] = numero;
    nowRecu(n, m.substring(c + 1));
  }
}
void nowTour() {
  if (!nowDemarrer()) return;
  while (nowDebut != nowFin) {
    bool attend = false;  // un message à la fois pour les blocs « quand »
    for (bool x : nowNeuf) attend |= x;
    if (attend) break;
    NowPaquet p;
    portENTER_CRITICAL(&nowVerrou);
    p = nowFile[nowDebut];
    nowDebut = (nowDebut + 1) % 12;
    portEXIT_CRITICAL(&nowVerrou);
    nowLire(String(p.t));
  }
  unsigned long t = millis();
  bool ici = nowFixe();
  for (uint8_t n = 0; n < NOW_N; n++) if (nowReste[n] && t - nowRepete[n] > 160) {
    nowReste[n]--;
    nowRepete[n] = t;
    if (!ici) { nowCanalMettre(nowCanal); nowSautA = t; }
    nowPoster(nowMessage[n]);
  }
  if (ici) {  // cette carte ne peut pas changer de canal : elle se signale, les autres la rejoignent
    if (t - nowBalise > 100) { nowBalise = t; nowPoster(""); }
  } else if (nowFixeA && (long)(t - nowFixeA) < 4000) {
    if (nowSonde) { nowCanal = nowSonde; nowSonde = 0; }  // trouvée : on reste avec elle
  } else {  // la plupart du temps sur le canal 1, avec un coup d'oeil aux autres
    nowFixeA = 0;
    nowCanal = 1;
    if (t - nowSautA > (nowSonde > 1 ? 130UL : 200UL)) {
      static uint8_t prochain = 1;
      nowSautA = t;
      if (nowSonde > 1) nowSonde = 1; else nowSonde = prochain = prochain % 13 + 1;
      nowCanalMettre(nowSonde);
    }
  }
}`;
};

/** The same program for an ESP8266: its libraries have other names, its ESP-NOW other functions. */
export function to8266(code: string): string {
  const swaps: [string | RegExp, string][] = [
    [/#include <WiFi\.h>/g, '#include <ESP8266WiFi.h>'], [/#include <WebServer\.h>/g, '#include <ESP8266WebServer.h>'], [/#include <HTTPClient\.h>/g, '#include <ESP8266HTTPClient.h>'],
    [/\bWebServer (\w+)\(/g, 'ESP8266WebServer $1('], [/(\/\/ Wi-Fi de l')ESP32/g, '$1ESP8266'], [/Les cartes ESP32 se parlent/g, 'Les cartes ESP se parlent'],
    ['  WiFiClientSecure sur;\n', '  WiFiClientSecure sur;\n  WiFiClient clair;\n'], ['http.begin(adresse)', 'http.begin(clair, adresse)'],
    // the choice of the box is kept by the chip itself
    [/#include <Preferences\.h>\n/g, ''], [/ {2}Preferences memoire;\n {2}memoire\.begin\("blocs-wifi", false\);\n {2}String nom = [^\n]*\n {2}WiFi\.mode\(WIFI_STA\);\n/g, '  WiFi.persistent(true);  // la puce garde elle-même le nom et le mot de passe\n  WiFi.mode(WIFI_STA);\n  String nom = WiFi.SSID(), mdp = WiFi.psk();\n'],
    [/memoire\.clear\(\);/g, 'WiFi.disconnect(true);'], [/memoire\.end\(\);\s?/g, ''], [/ ?memoire\.putString\("nom"[^;]*;[^;]*;/g, ''], [/appuie sur BOOT pour/g, 'appuie sur FLASH pour'], [/bouton BOOT/g, 'bouton FLASH'],
    // ESP-NOW
    ['#include <esp_now.h>\n#include <esp_wifi.h>', '#include <espnow.h>'], [/portMUX_TYPE nowVerrou[^\n]*\n/g, ''], [/portENTER_CRITICAL\(&nowVerrou\);/g, 'noInterrupts();'], [/portEXIT_CRITICAL\(&nowVerrou\);/g, 'interrupts();'],
    [/#if ESP_ARDUINO_VERSION_MAJOR >= 3\nvoid nowQuandRecu[\s\S]*?#endif/g, 'void nowQuandRecu(uint8_t *, uint8_t *data, uint8_t taille) { nowRange(data, taille); }'],
    ['esp_wifi_set_channel(c, WIFI_SECOND_CHAN_NONE);', 'wifi_set_channel(c);'], ['WiFi.setSleep(false);', 'WiFi.setSleepMode(WIFI_NONE_SLEEP);'], ['esp_now_init() != ESP_OK', 'esp_now_init() != 0'],
    [/ {2}esp_now_register_recv_cb\(nowQuandRecu\);\n[\s\S]*?esp_now_add_peer\(&tous\);\n/g, '  esp_now_set_self_role(ESP_NOW_ROLE_COMBO);\n  esp_now_register_recv_cb(nowQuandRecu);\n  esp_now_add_peer((uint8_t *)NOW_TOUS, ESP_NOW_ROLE_COMBO, 0, NULL, 0);\n'],
    [/ {2}esp_now_peer_info_t tous = \{\};\n {2}if \(esp_now_get_peer[\s\S]*?\n {2}\}\n/g, ''], ['nowMoi = esp_random();', 'nowMoi = ESP.random();'],
    ['esp_now_send(NOW_TOUS, (const uint8_t *)m.c_str(),', 'esp_now_send((uint8_t *)NOW_TOUS, (uint8_t *)m.c_str(),'],
  ];
  return swaps.reduce((c, [a, b]) => (typeof a === 'string' ? c.split(a).join(b) : c.replace(a, b)), code);
}
