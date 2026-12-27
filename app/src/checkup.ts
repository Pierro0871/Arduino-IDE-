/* The check-up of a real board: a small program made for that is sent, answers, and says what works. It touches no pin. */
import type { ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { explainFix, type Port } from '../../src/uploadHelp';

export type Part = 'port' | 'model' | 'send' | 'serial' | 'wifi';
export interface Said { part: Part; state: 'doing' | 'ok' | 'bad' | 'skip'; text: string; act?: 'options' | 'rescue' | 'cards' }
export interface CheckCtx {
  dir: string;
  port(address: string): Port | undefined;
  chip(address: string, usb: boolean): Promise<{ chip?: string; flash?: number; psram?: number }>;
  compile(sketch: string, build: string): Promise<{ ok: boolean; text: string }>;
  upload(sketch: string, build: string): Promise<{ ok: boolean; text: string }>;
  listen(baud: number): ChildProcess;
  halted(): boolean;
  say(s: Said): void;
}
const SKETCH = (baud: number, id: string) => `// Programme d'essai d'Arduino IDE ++ : il ne touche a aucune broche.
#if defined(ESP32)
#include <WiFi.h>
#include <esp_system.h>
#include "soc/soc_caps.h"
#if SOC_WIFI_SUPPORTED
#define AVEC_WIFI
#endif
#elif defined(ESP8266)
#include <ESP8266WiFi.h>
#define AVEC_WIFI
#endif
String mot;
unsigned long avant = 0;
void setup() { Serial.begin(${baud}); }
void loop() {
  if (millis() - avant > 400) {
    avant = millis();
    Serial.print("@bilan ${id} ");
#if defined(ESP32)
    Serial.println((int)esp_reset_reason());
#else
    Serial.println(0);
#endif
  }
  while (Serial.available()) {
    char c = Serial.read();
    if (c != '\\n') { mot += c; continue; }
    mot.trim();
#ifdef AVEC_WIFI
    if (mot == "wifi") {
      WiFi.mode(WIFI_STA);
      int n = WiFi.scanNetworks(), fort = -1000;
      for (int i = 0; i < n; i++) if (WiFi.RSSI(i) > fort) fort = WiFi.RSSI(i);
      Serial.print("@wifi "); Serial.print(n); Serial.print(" "); Serial.println(fort);
    } else
#endif
    { Serial.print("@recu "); Serial.println(mot); }
    mot = "";
  }
}
`;
const BROWNOUT = 9; // esp_reset_reason(): the supply went too low
export async function checkup(c: CheckCtx, fqbn: string, address: string): Promise<{ sent: boolean; stopped?: boolean }> {
  const say = (part: Part, state: Said['state'], text = '', act?: Said['act']) => c.say({ part, state, text, act });
  const p = c.port(address), esp = fqbn.startsWith('esp32:'), wifi = esp || fqbn.startsWith('esp8266:'), usb = p?.vid === '303a', out = { sent: false }, stop = () => ({ ...out, stopped: true });
  say('port', 'doing');
  if (!p) return say('port', 'bad', 'L’ordinateur ne voit pas la carte. Essaie un autre câble (beaucoup ne font que charger), une autre prise USB, puis débranche tout le reste.', 'rescue'), out;
  say('port', 'ok', `La carte est vue sur ${address}.`);

  let unread = false;
  say('model', 'doing');
  if (!wifi) say('model', 'skip', 'Ce modèle ne dit pas son nom : l’envoi le vérifie.');
  else try {
    const s = await c.chip(address, usb), chip = String(s.chip), id = fqbn.split(':')[2], family = /esp(32(?:[schp]\d+)?|8266)/.exec(id)?.[1], other = family && family !== '32' && chip !== 'esp' + family, more = [s.flash && `${s.flash} Mo de mémoire`, s.psram && `${s.psram} Mo de PSRAM`].filter(Boolean).join(', ');
    if (other) return say('model', 'bad', `La carte branchée est une ${chip.toUpperCase()}, pas le modèle choisi. Choisis le bon modèle dans la page Code.`), out;
    say('model', 'ok', `${chip.toUpperCase()}${more ? ` : ${more}` : ''}.`);
  } catch (e) { (unread = true), say('model', 'bad', (e as Error).message, 'rescue'); }
  if (c.halted()) return stop();

  const baud = fqbn.startsWith('arduino:avr') ? 9600 : 115200, id = Math.random().toString(36).slice(2, 8), sketch = path.join(c.dir, 'bilan'), build = path.join(c.dir, 'compile', fqbn.replace(/\W+/g, '-').slice(0, 80));
  fs.mkdirSync(sketch, { recursive: true }), fs.mkdirSync(build, { recursive: true });
  fs.writeFileSync(path.join(sketch, 'bilan.ino'), SKETCH(baud, id));
  say('send', 'doing', 'Compilation du programme d’essai…');
  const made = await c.compile(sketch, build);
  if (c.halted()) return stop();
  if (!made.ok) return say('send', 'bad', explainFix(made.text)?.text ?? 'Le programme d’essai ne se compile pas pour ce modèle : vérifie que la carte est bien installée.', 'cards'), out;
  say('send', 'doing', 'Envoi du programme d’essai…');
  const up = await c.upload(sketch, build);
  if (c.halted()) return (out.sent = true), stop(); // perhaps half written
  if (!up.ok) return say('send', 'bad', explainFix(up.text)?.text ?? 'La carte a refusé le programme.', 'rescue'), out;
  out.sent = true;
  say('send', 'ok', 'La carte accepte les programmes.');
  if (unread) say('model', 'skip', 'La puce n’a pas répondu tout de suite, mais l’envoi marche.');

  say('serial', 'doing');
  let text = '', child: ChildProcess | undefined, live = false;
  const open = () => {
    live = true;
    const x = (child = c.listen(baud)), off = () => child === x && (live = false);
    x.stdin?.on('error', () => {});
    x.stdout?.setEncoding('utf8').on('data', (t: string) => (text = (text + t).slice(-20000)));
    x.on('error', off), x.on('close', off);
  };
  const write = (t: string) => { try { child?.stdin?.write(t + '\n'); } catch { /* it closed: it is opened again */ } };
  /** Waits for these words; the port of some boards goes away for a moment when they start. */
  const wait = async (re: RegExp, ms: number, again?: () => void) => {
    const end = Date.now() + ms;
    let next = 0;
    while (Date.now() < end && !c.halted()) {
      const m = re.exec(text);
      if (m) return m;
      if (!live) open();
      if (again && Date.now() > next) (next = Date.now() + 2500), again();
      await new Promise((r) => setTimeout(r, 150));
    }
    return null;
  };
  try {
    const hello = await wait(new RegExp(`@bilan ${id} (\\d+)`), 12000);
    if (c.halted()) return stop();
    if (!hello) {
      const mute = usb && !/CDCOnBoot=cdc/.test(fqbn);
      say('serial', 'bad', mute ? 'La carte n’écrit rien. Sur ce modèle, l’option « USB CDC On Boot » doit être activée pour que le moniteur série marche par USB.' : /[^\s\x20-\x7e]{6}/.test(text) ? 'La carte écrit des signes illisibles : la vitesse n’est pas la bonne, ou le câble perd des données.' : 'La carte n’écrit rien. Appuie sur RESET, et enlève les fils des broches 0 et 1 (ou TX et RX).', mute ? 'options' : 'rescue');
      return wifi && say('wifi', 'skip', 'Le résultat passe par le moniteur série : répare-le d’abord.'), out;
    }
    const back = await wait(/@recu bonjour/, 6000, () => write('bonjour'));
    if (c.halted()) return stop();
    if (back) say('serial', 'ok', 'La carte écrit, et elle entend ce qu’on lui envoie.');
    else say('serial', 'bad', 'La carte écrit, mais elle n’entend pas l’ordinateur. Enlève le fil de la broche 0 (RX) s’il y en a un.');
    if (!wifi) return say('wifi', 'skip', 'Cette carte n’a pas de Wi-Fi pris en charge par ce bilan.'), out;
    if (!back) return say('wifi', 'skip', 'Le résultat passe par le moniteur série : répare-le d’abord.'), out;
    say('wifi', 'doing', 'Recherche des réseaux…');
    text = '';
    write('wifi');
    const w = await wait(new RegExp(`@wifi (-?\\d+) (-?\\d+)|@recu wifi|@bilan ${id} ${BROWNOUT}\\b|[Bb]rownout`), 25000);
    if (c.halted()) return stop();
    if (!w) say('wifi', 'bad', 'La recherche des réseaux n’a rien répondu.', 'rescue');
    else if (/@recu/.test(w[0])) say('wifi', 'skip', 'Cette puce n’a pas de Wi-Fi.');
    else if (w[1] === undefined) say('wifi', 'bad', 'La carte redémarre quand le Wi-Fi s’allume : son alimentation est trop faible. Change de câble ou de prise USB, et débranche les moteurs et les écrans.');
    else if (Number(w[1]) <= 0) say('wifi', 'bad', 'Aucun réseau trouvé. Rapproche la carte de la box : elle ne voit que le Wi-Fi 2,4 GHz.');
    else say('wifi', Number(w[2]) < -80 ? 'bad' : 'ok', `${w[1]} réseau${Number(w[1]) > 1 ? 'x' : ''} trouvé${Number(w[1]) > 1 ? 's' : ''}. ${Number(w[2]) < -80 ? 'Mais ils sont tous très faibles : vérifie l’antenne, ou rapproche la carte.' : `Le plus fort : ${w[2]} dBm (${Number(w[2]) > -60 ? 'très bon' : Number(w[2]) > -70 ? 'bon' : 'moyen'}).`}`);
    return out;
  } finally { const x = child; (child = undefined), x?.stdin?.end(), x?.kill(); }
}
