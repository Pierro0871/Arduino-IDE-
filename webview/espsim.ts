/* « Mode code » on the ESP32: the text is made ready for the chip of the simulation (an ATmega2560). The pieces that the
 * blocks wrote are replaced by their simulated version; the rest works through espsim.h, which gives the ESP32's functions. */
import { GPIO_8266, board, chip, twinGpio } from './boards';
import { SIM_LINK } from './netgen';

export interface Piece { real: string; sim: string }
export interface EspSim { code: string; header: string; unknown: string[] }

/** What cannot be played: the library, in words. */
const MISSING: [RegExp, string][] = [
  [/#include\s*[<"](HTTPClient|ESP8266HTTPClient|WiFiClientSecure|WiFiClient)\.h/, 'HTTPClient (Internet)'], [/#include\s*[<"](WebServer|ESP8266WebServer|ESPAsyncWebServer|WiFiServer)\.h/, 'WebServer (page web)'],
  [/#include\s*[<"]BluetoothSerial\.h/, 'BluetoothSerial'], [/#include\s*[<"](BLE\w*|NimBLE\w*)\.h/, 'Bluetooth BLE'], [/#include\s*[<"]esp_now\.h/, 'ESP-NOW'],
  [/#include\s*[<"]Preferences\.h/, 'Preferences'], [/#include\s*[<"](SPIFFS|LittleFS|FS|SD_MMC)\.h/, 'fichiers (SPIFFS, LittleFS)'], [/#include\s*[<"]PubSubClient\.h/, 'MQTT (PubSubClient)'],
  [/#include\s*[<"](esp_camera|driver\/\w+)\.h/, 'driver'], [/\bxTaskCreate\w*\s*\(/, 'xTaskCreate (tâches)'], [/\bhw_timer_t\b|\btimerBegin\s*\(/, 'hw_timer_t (minuteries)'],
  [/#include\s*<(vector|map|functional|string|algorithm|queue|array|memory)>|\bstd::/, 'std:: (C++ standard)'], [/#include\s*[<"]DNSServer\.h/, 'DNSServer'], [/#include\s*[<"]ArduinoOTA\.h/, 'ArduinoOTA'],
];

/** Calls `f` on the code only: the texts and the comments stay. */
const onCode = (s: string, f: (x: string) => string) =>
  s.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|((?:[^"'/]|\/(?![/*]))+)/g, (_m, keep, code) => keep ?? f(code));

/** The pins of attachInterrupt, when they can be read in the text: they need a pin of the chip that can interrupt. */
export function irqPins(src: string): number[] {
  const out: number[] = [];
  for (const m of src.matchAll(/attachInterrupt\s*\(\s*(?:digitalPinToInterrupt\s*\(\s*)?(\w+)/g)) {
    const v = /^\d+$/.test(m[1]) ? m[1] : new RegExp(`(?:#define\\s+${m[1]}\\s+|\\b${m[1]}\\s*=\\s*)(\\d+)`).exec(src)?.[1];
    if (v !== undefined && !out.includes(Number(v))) out.push(Number(v));
  }
  return out;
}

export function espToSim(src: string, pieces: Piece[], phoneSetup = 'Serial3.begin(250000); Serial3.print(F("S0=\\n")); simAttendre(30);'): EspSim {
  let code = src, link = false;
  const put: string[] = [];
  // the longest first: a piece may hold another one
  for (const p of [...pieces].sort((a, b) => b.real.length - a.real.length)) {
    if (!p.real.trim() || !code.includes(p.real)) continue;
    if (/\bsim(Dire|Lire|Box|Attendre)\b/.test(p.sim)) link = true;
    // as many lines as before, for the messages of the compiler
    const lines = p.real.split('\n').length - 1;
    code = code.split(p.real).join(`\u0001${put.push(p.sim) - 1}\u0002${'\n'.repeat(lines)}`);
  }
  const unknown = MISSING.filter(([re]) => re.test(code.replace(/\/\/[^\n]*/g, ''))).map(([, n]) => n);
  const wifi = /#include\s*[<"](?:ESP8266)?WiFi\.h/.test(code) || /\bWiFi\./.test(code);
  code = code.replace(/^\s*#include\s*[<"](?:ESP8266)?WiFi\.h[>"].*$/gm, '').replace(/#include\s*[<"]ESP32Servo\.h[>"]/g, '#include <Servo.h>');
  if (wifi) link = true;
  const servoLib = /#include\s*[<"]Servo\.h/.test(code), soft = /SoftwareSerial/.test(code + put.join('')) || /\bSerial2\b/.test(code), ledc = /\bledc\w+\s*\(/.test(code);
  const oldLedc = /\bledcAttachPin\s*\(/.test(code) && !/\bledcAttach\s*\(/.test(code);
  code = onCode(code, (x) => x
    .replace(/\b(serveurWeb\.handleClient|dnsCarte\.processNextRequest|ArduinoOTA\.handle)\s*\(\s*\)/g, 'espRien()')
    .replace(/\b(Serial[12]?)\s*\.\s*printf\s*\(/g, 'espPrintf($1, ')
    .replace(/\bWire\s*\.\s*begin\s*\([^)]+\)/g, 'Wire.begin()').replace(/\bSPI\s*\.\s*begin\s*\([^)]+\)/g, 'SPI.begin()')
    .replace(/\bEEPROM\s*\.\s*(begin|commit|end)\s*\([^)]*\)/g, 'espOui()')
    .replace(/\b(?!Serial2\b)(\w+)\s*\.\s*begin\s*\(\s*([^(),]+),\s*SERIAL_8N1[^)]*\)/g, '$1.begin($2)')
    // the ESP32 counts with 32 bits
    .replace(/\b(long|short)\s+int\b/g, '$1').replace(/\bint\b/g, 'long'));
  code = code.replace(/\u0001(\d+)\u0002/g, (_m, n) => put[Number(n)].replace(/\n/g, '\u0003'));
  // the pieces are written on their own lines, then the count of the lines goes on
  let line = 1;
  code = code.split('\n').map((l) => {
    line++;
    return l.includes('\u0003') ? l.replace(/\u0003/g, '\n') + `\n#line ${line}` : l;
  }).join('\n');
  if (link) code = code.replace(/(\bvoid\s+setup\s*\(\s*(?:void)?\s*\)\s*\{)/, (m) => m + ' ' + (phoneSetup.includes('netRecu') && !/\bnetRecu\b/.test(code) ? phoneSetup.replace(/simNet = netRecu;/, '') : phoneSetup).replace(/\n\s*/g, ' '));
  const header = `#pragma once
#include <Arduino.h>
${servoLib || ledc ? '#include <Servo.h>\n' : ''}${soft ? '#include <SoftwareSerial.h>\n' : ''}// Les fonctions de l'ESP32, jouées par la puce de la simulation
${chip() === '8266' ? `#define ESP8266 1
const uint8_t ${GPIO_8266.map((n, i) => `D${i} = ${n}`).join(', ')};
#undef A0
#define A0 17
#define ICACHE_RAM_ATTR` : '#define ESP32 1'}
#define ESP_ARDUINO_VERSION_MAJOR ${oldLedc ? 2 : 3}
#define IRAM_ATTR
#define RTC_DATA_ATTR
#define DRAM_ATTR
#undef LED_BUILTIN
#define LED_BUILTIN ${chip() === '8266' ? 2 : board.led ?? 48}
inline uint8_t broche(int n) {
  switch (n) {
${twinGpio().map(([a, b]) => `    case ${a}: return ${b};`).join('\n')}
  }
  return 49;
}
inline void espRien() {}
inline bool espOui() { return true; }
extern uint8_t espBits, espBitsPwm;
inline void espPinMode(int p, int m) { pinMode(broche(p), m); }
inline void espDigitalWrite(int p, int v) { digitalWrite(broche(p), v); }
inline int espDigitalRead(int p) { return digitalRead(broche(p)); }
inline long espAnalogRead(int p) { long v = analogRead(broche(p)); return espBits >= 10 ? v * ((1L << espBits) - 1) / 1023 : v >> (10 - espBits); }
inline long espMilliVolts(int p) { return analogRead(broche(p)) * 3300L / 1023; }
inline void espAnalogWrite(int p, long v) { analogWrite(broche(p), constrain(espBitsPwm > 8 ? v >> (espBitsPwm - 8) : v, 0, 255)); }
inline void espTone(int p, unsigned long f, unsigned long d = 0) { if (f) tone(broche(p), f, d); else noTone(broche(p)); }
inline void espNoTone(int p) { noTone(broche(p)); }
inline unsigned long espPulseIn(int p, int v, unsigned long t = 1000000UL) { return pulseIn(broche(p), v, t); }
inline void espAttach(int p, void (*f)(), int m) { int i = digitalPinToInterrupt(broche(p)); if (i >= 0) attachInterrupt(i, f, m); else Serial.println(F("(simulation) pas d'interruption sur cette broche")); }
inline void espDetach(int p) { int i = digitalPinToInterrupt(broche(p)); if (i >= 0) detachInterrupt(i); }
inline uint8_t espPort(int p) { return digitalPinToPort(broche(p)); }
inline uint8_t espMasque(int p) { return digitalPinToBitMask(broche(p)); }
inline void espShiftOut(int d, int c, int o, int v) { shiftOut(broche(d), broche(c), o, v); }
inline uint8_t espShiftIn(int d, int c, int o) { return shiftIn(broche(d), broche(c), o); }
#undef digitalPinToPort
#undef digitalPinToBitMask
#undef digitalPinToInterrupt
#define pinMode espPinMode
#define digitalWrite espDigitalWrite
#define digitalRead espDigitalRead
#define analogRead espAnalogRead
#define analogWrite espAnalogWrite
#define tone espTone
#define noTone espNoTone
#define pulseIn espPulseIn
#define attachInterrupt espAttach
#define detachInterrupt espDetach
#define digitalPinToInterrupt(p) (p)
#define digitalPinToPort espPort
#define digitalPinToBitMask espMasque
#define shiftOut espShiftOut
#define shiftIn espShiftIn
#define analogReadMilliVolts espMilliVolts
#define analogReadResolution(b) (espBits = (b))
#define analogWriteResolution(p, b) (espBitsPwm = (b))
#define analogSetAttenuation(a)
#define analogSetPinAttenuation(p, a)
#define dacWrite(p, v) espAnalogWrite(p, (long)(v) << (espBitsPwm - 8))
#define touchRead(p) 70
#define hallRead() 0
#define esp_random() ((uint32_t)random(0x7FFFFFFFL))
#define esp_timer_get_time() ((int64_t)micros())
#define portTICK_PERIOD_MS 1
#define pdMS_TO_TICKS(x) (x)
#define vTaskDelay(x) delay(x)
#define portMUX_TYPE uint8_t
#define portMUX_INITIALIZER_UNLOCKED 0
#define portENTER_CRITICAL(m) noInterrupts()
#define portEXIT_CRITICAL(m) interrupts()
#define portENTER_CRITICAL_ISR(m)
#define portEXIT_CRITICAL_ISR(m)
extern uint64_t espReveil;
inline void esp_sleep_enable_timer_wakeup(uint64_t us) { espReveil = us; }
inline void espAttend() { Serial.flush(); delay(espReveil / 1000); }
inline void espRedemarre() { Serial.flush(); noInterrupts(); asm volatile("jmp 0"); }
inline void esp_light_sleep_start() { espAttend(); }
inline void esp_deep_sleep_start() { espAttend(); if (!espReveil) while (true) {} espRedemarre(); }
struct EspPuce {
  void restart() { espRedemarre(); }
  uint32_t getFreeHeap() { return 280000; }
  uint32_t getCpuFreqMHz() { return 240; }
  uint32_t getCycleCount() { return micros() * 240; }
  uint32_t getFlashChipSize() { return 4194304; }
  const char *getChipModel() { return "ESP32 (simulation)"; }
  void deepSleep(uint64_t us) { espReveil = us; esp_deep_sleep_start(); }
};
extern EspPuce ESP;
// Serial.printf : %d %u %ld %x %c %s %.2f, avec la taille (%5d, %02d, %-8s)
inline void espChamp(Print &s, String t, int large, bool gauche, char vide) {
  int n = large - (int)t.length();
  if (!gauche) { if (vide == '0' && t[0] == '-') { s.print('-'); t.remove(0, 1); } while (n-- > 0) s.print(vide); }
  s.print(t);
  if (gauche) while (n-- > 0) s.print(' ');
}
inline String espTexte(double v, char g, int p) { return g == 'f' || g == 'g' || g == 'e' ? String(v, p < 0 ? 6 : p) : String((long)v); }
inline String espEntier(long v, char g) { return g == 'c' ? String((char)v) : g == 'x' ? String((unsigned long)v, HEX) : g == 'X' ? [](String t) { t.toUpperCase(); return t; }(String((unsigned long)v, HEX)) : g == 'u' ? String((unsigned long)v) : g == 'f' ? String((double)v, 6) : String(v); }
inline String espValeur(const char *v, char, int) { return String(v); }
inline String espValeur(const String &v, char, int) { return v; }
inline String espValeur(double v, char g, int p) { return espTexte(v, g, p); }
inline String espValeur(float v, char g, int p) { return espTexte(v, g, p); }
template <class T> inline String espValeur(T v, char g, int) { return espEntier((long)v, g); }
inline void espPrintf(Print &s, const char *f) { for (; *f; f++) { if (*f == '%' && f[1] == '%') f++; s.print(*f); } }
template <class T, class... R> inline void espPrintf(Print &s, const char *f, T v, R... reste) {
  for (; *f; f++) {
    if (*f != '%') { s.print(*f); continue; }
    if (f[1] == '%') { s.print('%'); f++; continue; }
    bool gauche = false; char vide = ' '; int large = 0, precis = -1;
    for (f++; *f == '-' || *f == '0' || *f == '+'; f++) if (*f == '-') gauche = true; else if (*f == '0') vide = '0';
    while (*f >= '0' && *f <= '9') large = large * 10 + *f++ - '0';
    if (*f == '.') for (f++, precis = 0; *f >= '0' && *f <= '9';) precis = precis * 10 + *f++ - '0';
    while (*f == 'l' || *f == 'h' || *f == 'z') f++;
    if (!*f) return;
    espChamp(s, espValeur(v, *f, precis), large, gauche, vide);
    return espPrintf(s, f + 1, reste...);
  }
}
${servoLib ? `struct EspServo : public Servo {
  uint8_t attach(int p) { return Servo::attach(broche(p)); }
  uint8_t attach(int p, int a, int b) { return Servo::attach(broche(p), a, b); }
  void setPeriodHertz(int) {}
};
#define Servo EspServo
struct ESP32PWM { static void allocateTimer(int) {} };
` : ''}${soft ? `struct EspSerie : public Stream {  // Serial2, sur les broches choisies
  SoftwareSerial *s = nullptr;
  void begin(unsigned long v, uint32_t = 0, int rx = 16, int tx = 17) { s = new SoftwareSerial(broche(rx), broche(tx)); s->begin(v > 38400 ? 38400 : v); }
  int available() { return s ? s->available() : 0; }
  int read() { return s ? s->read() : -1; }
  int peek() { return s ? s->peek() : -1; }
  void flush() {}
  size_t write(uint8_t c) { return s ? s->write(c) : 0; }
  using Print::write;
};
extern EspSerie espSerie2;
#define Serial2 espSerie2
#undef SERIAL_8N1
#define SERIAL_8N1 0
struct EspSoft : public SoftwareSerial { EspSoft(int rx, int tx) : SoftwareSerial(broche(rx), broche(tx)) {} };
#define SoftwareSerial EspSoft
` : ''}${ledc ? `struct EspLedc { int broche = -1; uint32_t freq = 5000; uint8_t bits = 8; };
extern EspLedc espLedc[40];
extern Servo espLedcServo[4];
inline void espLedcEcrire(EspLedc &c, uint32_t v) {
  if (c.broche < 0) return;
  uint32_t plein = 1UL << c.bits;
  if (c.freq > 100) { analogWrite(c.broche, (long)(v * 255ULL / (plein - 1)) << (espBitsPwm - 8)); return; }
  uint8_t k = c.broche & 3;  // 50 Hz : un servomoteur
  if (!espLedcServo[k].attached()) espLedcServo[k].attach(${servoLib ? 'c.broche' : 'broche(c.broche)'});
  espLedcServo[k].writeMicroseconds((uint64_t)v * (1000000UL / c.freq) / plein);
}
inline bool ledcAttach(int p, uint32_t f, uint8_t b) { espLedc[p].broche = p; espLedc[p].freq = f; espLedc[p].bits = b; return true; }
inline uint32_t ledcSetup(int c, uint32_t f, uint8_t b) { espLedc[c].freq = f; espLedc[c].bits = b; return f; }
inline void ledcAttachPin(int p, int c) { espLedc[c].broche = p; }
inline void ledcDetach(int p) { espLedc[p].broche = -1; }
inline void ledcDetachPin(int) {}
inline void ledcWrite(int c, uint32_t v) { espLedcEcrire(espLedc[c], v); }
inline void ledcWriteTone(int c, uint32_t f) { if (espLedc[c].broche >= 0) espTone(espLedc[c].broche, f); }
` : ''}${link ? SIM_LINK.replace(/^#include[^\n]*\n/gm, '') : ''}
${wifi ? `#define WL_CONNECTED 3
#define WL_DISCONNECTED 6
#define WL_IDLE_STATUS 0
#define WL_NO_SSID_AVAIL 1
#define WL_CONNECT_FAILED 4
#define WIFI_OFF 0
#define WIFI_STA 1
#define WIFI_AP 2
#define WIFI_AP_STA 3
struct IPAddress2 : public Printable {
  const char *t;
  IPAddress2(const char *x = "0.0.0.0") : t(x) {}
  String toString() const { return t; }
  size_t printTo(Print &p) const { return p.print(t); }
};
struct EspWifi {  // la box et le téléphone de la simulation
  String nom;
  unsigned long depuis = 0;
  int begin(const char *n, const char * = "") { nom = n; depuis = millis(); simDire('C', 0, nom); return 6; }
  int begin(const String &n, const String &) { return begin(n.c_str()); }
  int status() { simLire(); return nom.length() && simBox && millis() - depuis > 900 ? WL_CONNECTED : WL_DISCONNECTED; }
  bool isConnected() { return status() == WL_CONNECTED; }
  int waitForConnectResult() { while (millis() - depuis < 1000) simLire(); return status(); }
  IPAddress2 localIP() { return status() == WL_CONNECTED ? "192.168.1.42" : "0.0.0.0"; }
  IPAddress2 softAPIP() { return "192.168.4.1"; }
  bool softAP(const char *n, const char *m = "") { simDire('A', m && strlen(m) >= 8, n); return true; }
  String SSID() { return nom; }
  long RSSI() { return -52; }
  String macAddress() { return "24:6F:28:00:00:42"; }
  void mode(int) {}
  void disconnect(bool = false) { nom = ""; }
  void reconnect() {}
  void setSleep(bool) {}
  void setHostname(const char *) {}
  void setAutoReconnect(bool) {}
};
extern EspWifi WiFi;
` : ''}`;
  const own = `uint8_t espBits = 12, espBitsPwm = 8; uint64_t espReveil = 0; EspPuce ESP;${soft ? ' EspSerie espSerie2;' : ''}${ledc ? ` EspLedc espLedc[40]; Servo espLedcServo[4];` : ''}${wifi ? ' EspWifi WiFi;' : ''}`;
  return { code: `#include "espsim.h"\n${own}\n#line 1\n${code}`, header, unknown };
}
