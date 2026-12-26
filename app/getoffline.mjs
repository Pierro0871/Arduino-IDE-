// What the app needs to work without Internet: the Uno, Nano and Mega boards for Windows, and the libraries used by the blocks. Downloaded once, checked.
// node getoffline.mjs ['x86_64.*linux']   (another system: for the tests)
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'hors-ligne'), host = process.argv[2], done = path.join(out, 'liste.json');
/** The library of each header used by the blocks (src/uploadHelp.ts), and what they need themselves. */
const LIBS = ['LiquidCrystal I2C', 'Adafruit SSD1306', 'Adafruit GFX Library', 'Adafruit ILI9341', 'IRremote', 'DFRobotDFPlayerMini', 'Servo', 'Adafruit NeoPixel', 'DHT sensor library', 'Adafruit Unified Sensor', 'RTClib', 'TM1637', 'Keypad', 'SD', 'Stepper', 'LiquidCrystal', 'Adafruit BusIO'];
const get = async (url) => {
  for (let k = 0; ; k++) {
    const r = await fetch(url).catch((e) => ({ ok: false, status: e.message }));
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (k === 3) throw new Error(`${url} : ${r.status}`);
    await new Promise((ok) => setTimeout(ok, 2000 * 2 ** k));
  }
};
const checked = async (x, dir) => {
  const [kind, sum] = x.checksum.split(':'), b = await get(x.url);
  if (kind !== 'SHA-256' || crypto.createHash('sha256').update(b).digest('hex') !== sum.toLowerCase()) throw new Error(x.url + ' : le fichier reçu n’est pas le bon');
  fs.mkdirSync(path.join(out, dir), { recursive: true });
  fs.writeFileSync(path.join(out, dir, x.archiveFileName), b);
  return x.archiveFileName;
};
const newer = (a, b) => b.localeCompare(a, undefined, { numeric: true });
if (!fs.existsSync(done) || JSON.parse(fs.readFileSync(done)).host !== (host ?? 'windows')) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const base = 'https://downloads.arduino.cc/packages/package_index.json', index = await get(base);
  fs.writeFileSync(path.join(out, 'package_index.json'), index);
  fs.writeFileSync(path.join(out, 'package_index.json.sig'), await get(base + '.sig'));
  const { packages } = JSON.parse(index), tools = (name) => packages.find((p) => p.name === name).tools;
  const avr = packages.find((p) => p.name === 'arduino').platforms.filter((p) => p.architecture === 'avr' && !p.version.includes('-')).sort((a, b) => newer(a.version, b.version))[0];
  const mine = (t) => (host ? t.systems.find((s) => new RegExp(host).test(s.host)) : t.systems.find((s) => /^(x86_64|amd64)-.*mingw32/.test(s.host)) ?? t.systems.find((s) => /^i686-.*mingw32/.test(s.host)));
  const want = avr.toolsDependencies.map((d) => tools(d.packager).find((t) => t.name === d.name && t.version === d.version));
  // the small programs of arduino-cli itself
  for (const n of ['ctags', 'serial-discovery', 'mdns-discovery', 'dfu-discovery', 'serial-monitor']) want.push(tools('builtin').filter((t) => t.name === n).sort((a, b) => newer(a.version, b.version))[0]);
  // the tools of the boards may have several files for Windows: arduino-cli takes the 64-bit one when there is one
  const cards = await Promise.all([avr, ...want.map((t) => mine(t))].map((x) => checked(x, 'cartes')));
  const all = JSON.parse(zlib.gunzipSync(await get('https://downloads.arduino.cc/libraries/library_index.json.gz'))).libraries;
  const libs = await Promise.all(LIBS.map(async (name) => {
    const l = all.filter((x) => x.name === name && !x.version.includes('-')).sort((a, b) => newer(a.version, b.version))[0];
    if (!l) throw new Error('bibliothèque inconnue : ' + name);
    return { name, version: l.version, file: await checked(l, 'bibliotheques'), headers: l.providesIncludes ?? [], needs: (l.dependencies ?? []).map((d) => d.name).filter((n) => LIBS.includes(n)) };
  }));
  // with what the needed ones need, the deepest first
  const needs = (l) => [...new Set(l.needs.flatMap((n) => [...needs(libs.find((x) => x.name === n)), n]))];
  for (const l of libs) l.all = needs(l);
  for (const l of libs) (l.needs = l.all), delete l.all;
  fs.writeFileSync(path.join(out, 'SOURCES.txt'), ['Fichiers libres livrés avec Arduino IDE ++, tels quels, avec leur licence dans chaque archive.', 'Compilateur avr-gcc et avrdude (GPL) : https://github.com/arduino/toolchain-avr et https://github.com/arduino/avrdude-packing', 'Cartes : ' + avr.url, ...libs.map((l) => `${l.name} ${l.version}`)].join('\r\n') + '\r\n');
  fs.writeFileSync(done, JSON.stringify({ host: host ?? 'windows', cards, libs }));
}
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log('hors ligne ok', Math.round(size(out) / 1e6), 'Mo');
