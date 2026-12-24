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
export const ESP_BASE = 259000, ESP_RAM = 327680;
export interface EspSize { flash: number; ram: number; parts: [string, number][] }
export function estimateEsp(code: string): EspSize {
  const parts: [string, number][] = [['L’ESP32 lui-même', ESP_BASE], ['Ton programme', Math.round(code.length * 1.7)]];
  for (const [re, n, name] of PARTS) if (re.test(code)) parts.push([name, n]);
  // both radios share a part of their code
  const both = parts.find((p) => p[0] === 'Bluetooth');
  if (both && parts.some((p) => p[0] === 'Wi-Fi')) both[1] = 715000;
  const wifi = parts.some((p) => p[0] === 'Wi-Fi');
  return { flash: parts.reduce((a, p) => a + p[1], 0), ram: 23000 + (wifi ? 27000 : 0) + (both ? 17000 : 0), parts };
}
/** How the 4 MB are shared: the usual way, with a bigger program, or bigger with room for the upload through the Wi-Fi. */
export function espPartition(code: string, flash: number): { id: 'default' | 'min_spiffs' | 'huge_app'; max: number; menu: string } {
  if (flash <= 1310720 * 0.98 && !code.includes('BluetoothSerial.h')) return { id: 'default', max: 1310720, menu: 'Default 4MB with spiffs' };
  if (code.includes('ArduinoOTA.h')) return { id: 'min_spiffs', max: 1966080, menu: 'Minimal SPIFFS (1.9MB APP with OTA)' };
  return { id: 'huge_app', max: 3145728, menu: 'Huge APP (3MB No OTA)' };
}
