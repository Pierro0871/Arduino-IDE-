import { board, chip } from './boards';
/* The memory of the real ESP32. The estimate comes from programs built with the real compiler (core 3.3, December 2026):
 * 260 KB for an empty program, 940 KB with the Wi-Fi, 1.7 MB with the Bluetooth too. */
const PARTS: [RegExp, number, string][] = [
  [/#include <(WiFi|esp_now|HTTPClient|WebServer)\.h>/, 679000, 'Wi-Fi'],
  [/#include <BluetoothSerial\.h>/, 790000, 'Bluetooth'],
  [/#include <(WiFiClientSecure|HTTPClient)\.h>/, 134000, 'Internet (https)'],
  [/#include <ArduinoOTA\.h>/, 70000, 'Téléverser par Wi-Fi'],
  [/#include <WebServer\.h>/, 33000, 'Page web'],
  [/#include <(Preferences|DNSServer)\.h>/, 10000, 'Wi-Fi choisi au téléphone'],
];
/** An empty program on each chip, in bytes, and its memory for the variables. */
const BASE = { esp32: 259000, s3: 285000, c3: 270000, '8266': 262000 }, RAM = { esp32: 327680, s3: 327680, c3: 327680, '8266': 81920 };
export const espRam = () => RAM[chip() || 'esp32'];
export interface EspSize { flash: number; ram: number; parts: [string, number][] }
export function estimateEsp(code: string): EspSize {
  const kind = chip() || 'esp32', old = kind === '8266';
  const parts: [string, number][] = [['La carte elle-même', BASE[kind]], ['Ton programme', Math.round(code.length * (old ? 1.2 : 1.7))]];
  // the Wi-Fi of the ESP8266 is always there, and its pieces are smaller
  const wifi8266: [RegExp, number, string][] = [[/#include <(ESP8266WebServer|DNSServer)\.h>/, 45000, 'Page web'], [/#include <(WiFiClientSecure|ESP8266HTTPClient)\.h>/, 125000, 'Internet (https)'], [/#include <ArduinoOTA\.h>/, 40000, 'Téléverser par Wi-Fi'], [/#include <ESP8266WiFi\.h>/, 25000, 'Wi-Fi']];
  for (const [re, n, name] of old ? wifi8266 : PARTS) if (re.test(code)) parts.push([name, n]);
  // both radios share a part of their code
  const both = parts.find((p) => p[0] === 'Bluetooth');
  if (both && parts.some((p) => p[0] === 'Wi-Fi')) both[1] = 715000;
  const wifi = parts.some((p) => p[0] === 'Wi-Fi');
  return { flash: parts.reduce((a, p) => a + p[1], 0), ram: old ? 28000 + (wifi ? 1500 : 0) : 23000 + (wifi ? 27000 : 0) + (both ? 17000 : 0), parts };
}
/** How the flash is shared: the usual way, with a bigger program, or bigger with room for the upload through the Wi-Fi. */
export function espPartition(code: string, flash: number): { id: 'default' | 'min_spiffs' | 'huge_app'; max: number; menu: string } {
  if (chip() === '8266') return { id: 'default', max: 1044464, menu: '' };
  if (board.id === 's3n16r8') return { id: 'default', max: 3145728, menu: '16M Flash (3MB APP/9.9MB FATFS)' };
  if (flash <= 1310720 * 0.98 && !code.includes('BluetoothSerial.h')) return { id: 'default', max: 1310720, menu: 'Default 4MB with spiffs' };
  if (code.includes('ArduinoOTA.h')) return { id: 'min_spiffs', max: 1966080, menu: 'Minimal SPIFFS (1.9MB APP with OTA)' };
  return { id: 'huge_app', max: 3145728, menu: 'Huge APP (3MB No OTA)' };
}
