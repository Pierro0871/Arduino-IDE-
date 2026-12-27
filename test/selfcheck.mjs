// Self-checks of the parts that need no IDE: run with « npm test » (and by GitHub at each push).
import * as esbuild from 'esbuild';
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blocs-test-'));
const require = createRequire(import.meta.url);
async function load(entry) {
  const out = path.join(tmp, path.basename(entry) + '.cjs');
  await esbuild.build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'warning' });
  return require(out);
}

// Updates: versions, the .vsix of a release, the Windows restart script
const u = await load('src/update.ts');
assert(u.isNewer('1.20.0', '1.19.0') && u.isNewer('2.0.0', '1.99.9') && !u.isNewer('1.9.0', '1.19.0') && !u.isNewer('1.2.3', '1.2.3'));
assert.deepStrictEqual(u.pickVsix({ assets: [{ name: 'notes.txt', browser_download_url: 'https://x/n' }, { name: 'blocs-arduino-1.20.0.vsix', browser_download_url: 'https://github.com/a.vsix' }] }),
  { url: 'https://github.com/a.vsix', name: 'blocs-arduino-1.20.0.vsix', version: '1.20.0' });
assert.strictEqual(u.pickVsix({ assets: [{ name: 'blocs-arduino-4.27.1.vsix', browser_download_url: 'https://x/old' }, { name: 'Arduino-IDE-plus-plus-extension-4.27.1.vsix', browser_download_url: 'https://x/new' }] }).url, 'https://x/new'); // the name of today first
assert.strictEqual(u.pickVsix({ assets: [{ name: '../evil.vsix', browser_download_url: 'https://x' }] }), null);
assert.strictEqual(u.pickVsix({ assets: [{ name: 'blocs-arduino-1.20.0.vsix', browser_download_url: 'http://x' }] }), null);
const ps = u.windowsRelaunchScript("C:\\Users\\O'Brien\\Arduino IDE.exe", [12, 34.5]);
assert(ps.includes("'C:\\Users\\O''Brien\\Arduino IDE.exe'") && ps.includes('@(12, 34)'));

// Board help: ports seen by arduino-cli, upload errors explained
const h = await load('src/uploadHelp.ts');
assert.deepStrictEqual(h.parsePorts(JSON.stringify({ detected_ports: [{ port: { address: 'COM3', protocol_label: 'Serial Port (USB)' }, matching_boards: [{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }] }] })),
  [{ address: 'COM3', name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]);
assert.match(h.explainUpload('avrdude: stk500_recv(): programmer is not responding'), /ne répond pas/);
assert.match(h.explainUpload('can\'t open device "\\\\.\\COM3": Access is denied.'), /occupé/);
assert.match(h.explainUpload("Invalid value for '--chip' / '-c': '{build.mcu}' is not one of 'auto', 'esp32'"), /ESP32 Dev Module/);
assert.match(h.explainUpload('Warning: attempt 10 of 10: not in sync: resp=0x00\nError: unable to open port COM1 for programmer arduino'), /COM1/);
assert.doesNotMatch(h.explainUpload('avrdude: ser_open(): can\'t open device "\\\\.\\COM12": Access is denied.'), /COM1 :/);
assert.strictEqual(h.explainUpload('tout va bien'), null);
assert.match(h.explainUpload('sketch.ino:5:10: fatal error: LiquidCrystal_I2C.h: No such file or directory'), /LiquidCrystal I2C/);
assert.deepStrictEqual(h.explainFix('fatal error: Adafruit_SSD1306.h: No such file or directory').lib, 'Adafruit SSD1306');
assert.strictEqual(h.explainFix('fatal error: Adafruit_SSD1306.h: No such file or directory').action, 'installLib');
assert.strictEqual(h.explainFix('avrdude: stk500_getsync() attempt 10 of 10: not in sync').action, 'retry');
assert.strictEqual(h.explainFix("Error: platform esp32:esp32 is not installed").action, 'boards');
assert.match(h.explainFix('A fatal error occurred: Failed to connect to ESP32: Timed out waiting for packet header').text, /BOOT/);
assert.match(h.explainFix('fatal error: MaLib.h: No such file or directory').text, /MaLib/);
assert.match(h.explainFix("sketch.ino:12:3: error: 'foo' was not declared in this scope").text, /erreur dans le code/);

// Libraries: arduino-cli answers, names passed as arguments
const l = await load('src/libs.ts');
assert.deepStrictEqual(l.parseLibList(JSON.stringify({ installed_libraries: [{ library: { name: 'Servo', version: '1.2.1', install_dir: '/u/Servo', location: 'user' } }, { library: { name: 'Wire', version: '1.0', location: 'platform' } }] })),
  [{ name: 'Servo', version: '1.2.1', dir: '/u/Servo', user: true }, { name: 'Wire', version: '1.0', dir: undefined, user: false }]);
assert.strictEqual(l.parseUpdatable(JSON.stringify({ installed_libraries: [{ library: { name: 'Servo' }, release: { version: '1.2.2' } }] })).get('Servo'), '1.2.2');
assert.strictEqual(l.parseSearch(JSON.stringify({ libraries: [{ name: 'U8g2', releases: { '2.34.0': {}, '2.35.0': { sentence: 'OLED' } } }] }))[0].latest, '2.35.0');
assert(l.safeLibName('LiquidCrystal I2C') && !l.safeLibName('--config-file=x') && !l.safeLibName('a;b'));

// MicroPython export: a simple program converts fully and is valid Python
const x = await load('webview/exports.ts');
const r = x.toMicroPython('void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n}\n');
assert.strictEqual(r.unsupported.length, 0);
assert(r.py.includes('pins[13] = Pin(13, Pin.OUT)') && r.py.includes('time.sleep_ms(500)'));

// Problem report: the facts, without the user's folder
const rp = await load('src/report.ts');
const body = rp.reportBody({ version: '1.26.0', ide: 'Arduino IDE 1.80', system: 'Windows_NT 10.0 x64', cli: true, ports: ['COM3 Arduino Uno'], log: 'programme C:\\Users\\pierre\\x.exe', home: 'C:\\Users\\pierre' });
assert(body.includes('- Arduino IDE ++ : 1.26.0') && body.includes('COM3 Arduino Uno') && body.includes('programme ~\\x.exe') && !body.includes('pierre'));

// A program written by hand → its parts and their pins
const fc = await load('webview/fromcode.ts'), hand = await import('./fromcode.mjs');
for (const [name, [src, want]] of Object.entries(hand.CASES)) assert.strictEqual(hand.show(fc.readParts(src)), want, name);
const one = await load('src/onetext.ts');
assert(one.isHand(JSON.stringify({ version: 1, hand: true, workspace: {} }, null, 1)) && !one.isHand(JSON.stringify({ version: 1, workspace: { hand: true } }, null, 1)));

// C++ → blocks: switch, pin constants and a plain sketch convert without leftovers
const im = await load('webview/importer.ts');
assert.strictEqual(im.codeToBlocks('void setup(){ pinMode(13, OUTPUT);} void loop(){ digitalWrite(13,HIGH); delay(500); digitalWrite(13,LOW); delay(500);}').untranslated, 0);
assert.strictEqual(im.codeToBlocks('int x=0;\nvoid setup(){}\nvoid loop(){ switch(x){ case 1: x=2; break; case 2: x=3; break; default: x=0; } }').untranslated, 0);
const withConst = JSON.stringify(im.codeToBlocks('const int LED = 9;\nvoid setup(){ pinMode(LED, OUTPUT);}\nvoid loop(){ analogWrite(LED, 128); }').workspace);
assert(withConst.includes('arduino_analog_write') && !withConst.includes('arduino_raw'));
// the servo of the program becomes a part, the variables keep their C++ type, what has no block is listed with its line
const big = im.codeToBlocks('#include <Servo.h>\nServo bras;\nunsigned long debut = 0;\nint n;\nvoid setup(){ bras.attach(9); TCCR1B = 0; }\nvoid loop(){ bras.write(90); n++; debut = millis(); }', { parts: true });
assert.deepStrictEqual(big.parts, [{ type: 'servo', name: 'bras', pin: '9' }]);
assert(JSON.stringify(big.workspace).includes('"PART":"@0"') && JSON.stringify(big.workspace).includes('imp_unsigned-long:debut'));
assert.deepStrictEqual(big.left.map((l) => [l.code, l.line]), [['TCCR1B = 0;', 5]]);
// C++ beside the blocks: the words that can be changed, the block of a line
const cl = await load('webview/codewords.ts');
assert.strictEqual(cl.lineHtml('delay(500); // 3 fois "x"').match(/class="cw"/g).length, 1);
assert(cl.lineHtml('digitalWrite(D8, HIGH);').includes('>HIGH</i>') && !cl.lineHtml('digitalWrite(D8, HIGH);').includes('>8<'));
assert.strictEqual(cl.blockAt(new Map([['si', [2, 6]], ['led', [3, 3]]]), 3), 'led');

// An installed library → what its blocks need
const la = await load('src/libapi.ts'), libDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blocs-lib-'));
fs.writeFileSync(path.join(libDir, 'Ecran.h'), '#define ECRAN_BLANC 1\nclass Ecran : public Print {\n public:\n  Ecran(int cs, int dc, int rst = -1);\n  Ecran(int rst = -1);\n  bool begin(uint8_t adresse = 0x3C);\n  void texte(const char *t, int x);\n  float mesure() const { if (a) { return 1; } return 0; }\n private:\n  void secret();\n  int a;\n};\nextern Ecran ECRAN;\n');
const api = la.apiOf('Ecran', libDir);
assert.strictEqual(api.classes[0].ready, 'ECRAN');
assert.deepStrictEqual(api.classes[0].methods.map((m) => m.name), ['begin', 'texte', 'mesure', 'print', 'println']);
assert.deepStrictEqual(api.classes[0].ctors[0].map((p) => p.n), ['cs', 'dc', 'rst']);
assert.deepStrictEqual(api.classes[0].methods[1].ps, [{ n: 't', t: 'const char*' }, { n: 'x', t: 'int' }]);
fs.rmSync(libDir, { recursive: true });

// Simulator: the real Servo library moves two servos on Uno and Mega (pulses of 0.54 to 2.4 ms on D6 and D7)
const simEntry = path.join(process.cwd(), 'test', '.sim-entry.ts');
fs.writeFileSync(simEntry, "export { AVRRunner } from '../webview/simulator'; export { setBoard } from '../webview/boards'; export { avrInstruction } from 'avr8js';");
let sim;
try { sim = await load(simEntry); } finally { fs.rmSync(simEntry); }
for (const id of ['uno', 'mega']) {
  sim.setBoard(id);
  const run = new sim.AVRRunner(fs.readFileSync(`test/fixtures/servo-${id}.hex`, 'utf8'));
  for (const pin of [6, 7]) {
    let up = 0;
    run['w' + pin] = [];
    run.onPin(pin, (high, c) => (high ? (up = c) : up && run['w' + pin].push((c - up) / 16000)));
  }
  while (run.cpu.cycles < 16e6) sim.avrInstruction(run.cpu), run.cpu.tick();
  for (const pin of [6, 7]) assert(run['w' + pin].length > 40 && run['w' + pin].every((w) => w > 0.5 && w < 2.5) && Math.max(...run['w' + pin]) - Math.min(...run['w' + pin]) > 1, `servo ${id} D${pin}`);
}

// Curves of the sensors, comparison of two runs
const st = await load('webview/simtools.ts');
assert.strictEqual(st.curveAt({ dur: 10, loop: true, v: [0, 10, 0] }, 12.5), 5);
assert.strictEqual(st.curveAt({ dur: 10, loop: false, v: [0, 10, 4] }, 99), 4);
assert.strictEqual(st.firstDiff('a\r\nb\r\nc', 'a\r\nb\r\n'), null); // cut a little earlier: same
assert.strictEqual(st.firstDiff('a\nb\nc\n', 'a\nx\nc\n').line, 2);
const [r1, r2] = [st.seeded(7), st.seeded(7)];
assert(r1() === r2() && r1() !== r1());

fs.rmSync(tmp, { recursive: true, force: true });
// Quick upload: compiled once, superseded programs skipped, a moved port found again
const { QuickUpload } = await load('src/quick.ts');
{
  const calls = [];
  let plugged = [{ address: 'COM3', name: 'Uno', fqbn: 'arduino:avr:uno' }];
  const q = new QuickUpload({
    dir: path.join(tmp, 'rapide'), ports: async () => plugged, choose: async (l) => l[0],
    run: async (a) => (calls.push(a[0]), a[0] === 'compile' && fs.mkdirSync(a[a.indexOf('--build-path') + 1], { recursive: true }), { ok: a[0] === 'compile' || a[2] === plugged[0]?.address, out: '', err: '' }),
  });
  const [a, , c] = await Promise.all([q.prepare('A', 'arduino:avr:uno'), q.prepare('B', 'arduino:avr:uno'), q.prepare('C', 'arduino:avr:uno')]);
  assert(a === null && c.ok && calls.length === 1);
  let r = await q.send('C', 'arduino:avr:uno', () => {});
  assert(r.ok && r.again && calls.join() === 'compile,upload');
  plugged = [{ address: 'COM9', name: 'Uno', fqbn: 'arduino:avr:uno' }];
  r = await q.send('C', 'arduino:avr:uno', () => {});
  assert(r.ok && r.port === 'COM9');
}

// « Mon écran reste vide » (SPI): the exchanged wires are named, and put back on the right pins
const { tftTries, tftAdvice, tftTestCode } = await load('webview/tftfix.ts');
{
  const w = { SCK: '4', MOSI: '6', CS: '20', 'D/C': '10', RST: '7' }, tries = tftTries(w, { sda: '8', scl: '9' });
  assert(tries.length === 7 && tries[2].wires.SCK === '6' && tries[2].wires.MOSI === '4' && tries[6].wires.SCK === '9');
  assert(tftTries(w, { sda: '7', scl: '9' }).length === 6); // SDA already has a wire of the screen
  assert(tftAdvice(tries[3], (k) => k, w).includes('D/C sur 10 et RST sur 7'));
  assert(tftTestCode(tries, { w: 240, h: 320, madctl: '0x00', inv: '0x21', clock: '' }).includes('{4, 6, 20, 10, 7, 0x07E0},'));
}

// Upload progress: what each tool prints, and a percentage that only goes up
const { sentPart, Track } = await load('src/progress.ts');
{
  assert(sentPart('Connecting....', true) === null);
  assert(sentPart('Writing at 0x00001000... (100 %)', true) === 0 && sentPart('Writing at 0x00000000... (50 %)', false) === 0.5);
  assert(sentPart('Writing at 0x00010000... (3 %)\nWriting at 0x0001c3e2... (12 %)', true) === 0.12);
  assert(Math.abs(sentPart('Writing at 0x00014000 [====>     ]  45.5% 98304/216000 bytes...', true) - 0.455) < 1e-9);
  assert(sentPart('Reading | ' + '#'.repeat(50) + ' | 100% 0.00s\nWriting | ' + '##\n'.repeat(10), false) === 0.4);
  assert(sentPart('Writing | ' + '#'.repeat(50) + ' | 100% 1.36s\n# end', false) === 1);
  assert(sentPart('Uploading: [====      ] 7% \rUploading: [=====     ] 45% ', false) === 0.45);
  let now = 0, top = -1;
  const tr = new Track({ build: 8000, files: 20, send: 10000 }, true, true, 15000, () => now);
  const see = () => { const v = tr.look(); assert(v.percent >= top && v.percent <= 99 && v.left >= 0, JSON.stringify(v)); top = v.percent; return v; };
  for (; now <= 14000; now += 500) see(); // slower than the last time
  assert(see().percent < 46 && see().steps === 2);
  tr.begin('send');
  for (let k = 0; k <= 100; k += 5, now += 500) tr.heard(`Writing at 0x00010000... (${k} %)\n`), see();
  assert(see().percent > 95 && see().left < 2000);
  const none = new Track({}, true, true, 15000, () => now).look();
  assert(none.percent === 0 && none.left > 0 && none.rough); // the first time: a guess
  const say = (kind, ...texts) => { const x = new Track({}, kind === 'esp', true, 9000, () => now); (x.kind = kind), x.begin('send'); return texts.map((a) => (x.heard(a), x.look())); };
  const esp = say('esp', 'Connecting....\n', 'Chip is ESP32-C3 (QFN32)\n', 'Compressed 18000 bytes to 13000...\nWriting at 0x00000000... (100 %)\nHash of data verified.\n', 'Compressed 300000 bytes to 200000...\nWriting at 0x00010000... (50 %)\n', 'Writing at 0x0005c3e2... (100 %)\nWrote 300000 bytes\nHash of data verified.\n', '\nLeaving...\nHard resetting via RTS pin...\n');
  assert.deepStrictEqual(esp.map((v) => v.phase), ['connect', 'connect', 'write', 'write', 'check', 'restart']);
  assert(esp[1].chip === 'ESP32-C3' && esp[3].bytes.join() === '100000,200000' && esp[0].phases.join() === 'build,connect,write,check,restart');
  assert.deepStrictEqual(say('avr', 'avrdude: AVR device initialized\n', 'avrdude: writing flash (924 bytes):\nWriting | #####', '#'.repeat(45) + ' | 100% 0.2s\n', 'avrdude done.  Thank you.\n').map((v) => v.phase), ['connect', 'write', 'write', 'restart']);
  assert.deepStrictEqual(say('wifi', 'Sending invitation to 192.168.1.4\n', 'Uploading: [===  ] 40% \n', 'Uploading: [=====] 100% \nWaiting for result...\n', 'Result: OK\n').map((v) => v.phase), ['connect', 'write', 'check', 'restart']);
}

// The right port among several, what is remembered of a board, what to try again
{
  const b = await load('src/boards.ts'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cartes-')), mem = new b.BoardMemory(path.join(dir, 'c.json'));
  const bt = { address: 'COM5', name: 'Serial Port' }, c3 = { address: 'COM3', name: 'Serial Port (USB)', vid: '303a', pid: '1001', serial: 'DC:06:75:67:5D:4C' }, ch = { address: 'COM12', name: 'Serial Port (USB)', vid: '1a86', pid: '7523' }, uno = { address: 'COM9', name: 'Arduino Uno', vid: '2341', fqbn: 'arduino:avr:uno' };
  assert.deepStrictEqual(b.usable([bt, c3, uno]), [c3, uno]);
  const C3 = 'esp32:esp32:esp32c3:CDCOnBoot=cdc', E = 'esp32:esp32:esp32', no = async () => undefined;
  assert(b.choose([c3, uno], 'arduino:avr:uno').port === uno && b.choose([c3, uno], C3).port === c3 && b.choose([c3, ch], 'arduino:avr:nano').port === ch && b.choose([c3, ch], E).ask.length === 2);
  const asked = [], chip = async (p) => (asked.push(p.address), p.vid === '303a' ? 'esp32c3' : 'esp32');
  assert((await b.findPort([{ ...c3 }, { ...ch }], E, { ask: no, chip, memory: mem })).address === 'COM12' && asked.length === 2);
  let l = mem.name([c3, ch]);
  assert(l[0].name === 'ESP32-C3' && l[0].sure && l[1].fqbn === E && !l[1].sure);
  assert((await b.findPort(l, C3, { ask: no, chip, memory: mem })).address === 'COM3' && asked.length === 2); // remembered: nobody is asked again
  assert(mem.name([{ ...c3, address: 'COM7' }, { ...ch, address: 'COM8' }]).map((p) => !!p.fqbn).join() === 'true,false'); // its number follows the C3, a CH340 has none
  mem.learn(ch, 'arduino:avr:nano', { how: 'old' });
  assert(mem.of(ch).how === 'old' && !mem.of(ch).chip);
  mem.forget(ch);
  assert(!mem.of(ch));
  assert.deepStrictEqual(b.retryOf('Failed to connect to ESP32-C3: No serial data received.', C3), { again: true, boot: true, how: 'slow' });
  assert(b.retryOf('stk500_getsync() not in sync', 'arduino:avr:nano').how === 'old' && b.retryOf('not in sync', 'arduino:avr:uno').how === undefined);
  assert(b.withHow(C3, 'slow') === C3 + ',UploadSpeed=115200' && b.withHow('esp8266:esp8266:nodemcuv2', 'slow').endsWith(':baud=115200') && b.withHow('arduino:avr:nano', 'old') === 'arduino:avr:nano:cpu=atmega328old' && b.withHow('arduino:avr:uno', 'old') === 'arduino:avr:uno');
  const { parsePorts } = await load('src/uploadHelp.ts');
  assert(!parsePorts(JSON.stringify([{ port: { address: 'COM3', properties: { vid: '0x303A', pid: '0x1001', serialNumber: 'AB' } }, matching_boards: [{ name: 'ESP32 Family Device', fqbn: 'esp32:esp32:esp32_family' }] }]))[0].fqbn);
  // stopped: what was just written goes, the rest stays
  fs.writeFileSync(path.join(dir, 'a.o'), ''), fs.utimesSync(path.join(dir, 'a.o'), 1, 1), fs.writeFileSync(path.join(dir, 'b.o'), '');
  b.dropFresh(dir, Date.now() - 6000);
  assert(fs.existsSync(path.join(dir, 'a.o')) && !fs.existsSync(path.join(dir, 'b.o')));
  fs.rmSync(dir, { recursive: true });
}

// After sending: the signs of life are added without touching the program, and what the board says is judged
{
  const { withSigns, judge, withoutSigns } = await load('src/aftersend.ts');
  const U = 'arduino:avr:uno', code = 'void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  delay(5);\n}\n';
  const c = withSigns(code, U, false);
  assert(c.includes('blocsSetup') && c.includes('blocsLoop') && c.includes('pinMode(13, OUTPUT);'));
  assert.strictEqual(withSigns(code, U, true), null); // pins 0 and 1 are taken
  assert.strictEqual(withSigns('int x;', U, false), null);
  assert.strictEqual(judge('@depart\n@tourne\n@tourne\n', 3000), 'runs');
  assert.strictEqual(judge('@depart\n', 9500), 'stuck');
  assert.strictEqual(judge('@depart\n'.repeat(5), 3000), 'reboots');
  assert.strictEqual(judge('Brownout detector was triggered', 100), 'power');
  assert.strictEqual(judge('', 9500), 'silent');
  assert(!/@/.test(withoutSigns('a\n@tourne\nb\n')));
}
// The board plugged in
{
  const { chipOf } = await load('src/plugged.ts');
  for (const [text, id] of [['Chip is ESP32-C3 (QFN32) (revision v0.4)', 'esp32c3'], ['Chip type:          ESP32-S3 (QFN56)', 'esp32s3'], ['Chip is ESP32-D0WD-V3 (revision v3.1)', 'esp32']]) assert.strictEqual(chipOf(text), id, text);
}
// « Un composant ne marche pas » : the swapped wire is found
{
  const { partPlan } = await load('webview/partfix.ts');
  const plan = (type, pins, o = {}) => partPlan({ type, pins, avr: true, vcc: '5 V', ...o });
  const us = plan('ultrasonic', { TRIG: '6', ECHO: '7' });
  assert(us.heard(['@rep 1 20', '@rep 2 0', '@rep 1 21', '@rep 1 20']).ok);
  assert(/« TRIG » est sur 7 : mets-le sur 6/.test(us.heard(['@rep 1 0', '@rep 2 20', '@rep 2 21', '@rep 2 20']).text));
  assert.strictEqual(us.heard(['@rep 1 20']), null);
  const s7 = plan('seg7', Object.fromEntries([...'ABCDEFG'].map((k, i) => [k, String(i + 2)])));
  assert.strictEqual(s7.answer({ 1: 'all', 2: 'all', 3: 'all' }).fix.do, 'anode');
  assert(s7.answer({ 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G' }).ok);
  assert(/SDA et SCL sont échangés/.test(plan('rtc', { SDA: 'A4', SCL: 'A5' }).heard(['@normal', '@inverse 104', '@normal', '@inverse 104', '@normal']).text));
  assert(/ENA et IN1/.test(plan('motor', { ENA: '5', IN1: '6', IN2: '7' }).answer({ 1: '1', 3: '1' }).text));
}
// Beautiful menus: every picture and letter has its place, the lines stay on the screen
{
  const { measures, menuLetters } = await load('webview/menulook.ts'), { ART_ICONS, ART_FONTS, ART_NAMES } = await load('webview/menuart.ts'), len = (b) => Buffer.from(b, 'base64').length;
  for (const [s, l] of Object.entries(ART_ICONS)) assert(l.length === ART_NAMES.length && l.every((b) => len(b) === s * s / 4));
  for (const f of Object.values(ART_FONTS)) for (const [c, [w, b]] of Object.entries(f.g)) assert.strictEqual(len(b), Math.ceil(w * f.h / 4), c);
  for (const look of ['liste', 'icones', 'carte']) for (const [W, H] of [[240, 320], [128, 160]]) { const m = measures({ look, title: true }, W, H); assert(m.vis >= 1 && m.bar + m.pad + m.rows * m.ch <= H, look + W); }
  assert(menuLetters([{ screens: [{ title: 'Été', items: [] }] }]).includes('é'));
}

// Glass: the light bends towards the inside at each edge, and nothing moves in the middle
{
  const { lensMap } = await load('webview/glass.ts');
  for (const [w, h, r] of [[46, 412, 23], [304, 280, 16], [60, 20, 40]]) {
    const m = lensMap(w, h, r), at = (x, y) => [...m.slice((y * w + x) * 4, (y * w + x) * 4 + 2)], mx = w >> 1, my = h >> 1;
    assert(at(0, my)[0] > 200 && at(w - 1, my)[0] < 56 && at(mx, 0)[1] > 200 && at(mx, h - 1)[1] < 56, `${w}x${h}`);
    if (w > 40 && h > 40) assert.deepStrictEqual(at(mx, my), [128, 128]);
  }
}
// Effects: fxgen.ts is up to date, and every effect gives 0 to 3 on every grid (never a crash on a tiny one)
const { generated } = await import('../webview/fxlist.mjs');
assert.strictEqual(fs.readFileSync('webview/fxgen.ts', 'utf8'), generated(), 'npm run build remakes webview/fxgen.ts');
const fx = await load('webview/fx.ts');
for (const f of fx.FX)
  for (const [w, h] of [[1, 1], [16, 1], [1, 16], [16, 2], [8, 8], [40, 8], [32, 16]])
    for (const k of [0, 1, 7, 58, 10079]) {
      let lit = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = fx.fxAt(f, f.dir, x, y, w, h, k);
        assert([0, 1, 2, 3].includes(v), `${f.id} ${w}x${h} ${k}: ${v}`);
        lit += v ? 1 : 0;
      }
      assert(lit <= w * h);
    }
// the place of an effect always stays on the screen
for (const p of [{ type: 'oled' }, { type: 'oled', oledRows: 32 }, { type: 'tft' }, { type: 'lcd' }, { type: 'lcd', rows: 4 }, { type: 'strip', count: 64, cols: 8 }, { type: 'strip', count: 128, cols: 16 }, { type: 'strip', count: 1 }])
  for (const [, zone] of fx.FX_ZONES) for (const s of [1, 2, 4, 8, 16]) {
    const g = fx.fxGrid(p, zone, s), lcd = p.type === 'lcd', W = lcd ? (p.rows === 4 ? 20 : 16) : p.type === 'oled' ? 128 : p.type === 'tft' ? 240 : p.cols ?? p.count, H = lcd ? p.rows ?? 2 : p.type === 'oled' ? p.oledRows ?? 64 : p.type === 'tft' ? 320 : p.cols ? 8 : 1;
    assert(g.w > 0 && g.h > 0 && g.x >= 0 && g.y >= 0 && g.x + (lcd ? g.cw : g.w * g.t) <= W && g.y + (lcd ? g.ch : g.h * g.t) <= H && g.w * g.h <= 8192, JSON.stringify([p, zone, s, g]));
    if (p.type === 'oled') assert(g.y % Math.min(8, g.t) === 0, JSON.stringify([p, zone, s, g]));
  }

/* photos, guided tuning, signs */
{
  const P = await load('webview/photo.ts'), T = await load('webview/screentune.ts'), L = await load('webview/letters.ts');
  const w = 37, h = 21, rgb = new Float32Array(w * h * 3).map((_, i) => (i * 37) % 256);
  for (const [colours, bits] of [[4, 2], [16, 4], [256, 8], [65536, 16]]) {
    const f = P.makePhoto(rgb, w, h, { screen: 'tft', colours, dither: false, light: 0, contrast: 0 }, 'x', 'Été');
    assert.equal(f.bits, bits);
    assert.equal(P.photoBytes(f).length, Math.ceil((w * bits) / 8) * h);
    const d = P.photoDots(f);
    if (bits === 16) for (let i = 0; i < w * h; i++) assert(Math.abs((d[i] >> 11) - (rgb[i * 3] >> 3)) <= 0);
    if (f.pal) assert(f.pal.length <= colours && d.every((c) => f.pal.includes(c)));
  }
  const flat = P.makePhoto(new Float32Array(300).fill(200), 10, 10, { screen: 'tft', colours: 256, dither: true, light: 0, contrast: 0 });
  assert.equal(flat.pal.length, 1);
  const half = Float32Array.from({ length: 16 * 16 * 3 }, (_, i) => (Math.floor(i / 3) % 16 < 8 ? 20 : 230));
  const bw = P.makePhoto(half, 16, 16, { screen: 'oled', colours: 2, dither: false, light: 0, contrast: 0 }, 'b', 'b');
  assert.deepEqual([...P.photoBytes(bw).slice(0, 4)], [0, 255, 0, 255]);
  assert.deepEqual([...P.photoDots(P.turnPhoto(bw, 32, 32, 'oled', 'c'))].filter(Boolean).length, 512);
  const big = { ...bw, id: 'abcdef', screen: 'tft', w: 240, h: 320, bits: 8, pal: [0], data: Buffer.alloc(76800).toString('base64') };
  assert(P.photoBands(big).every((b) => b.h * 240 <= 32767) && P.photoBands(big).reduce((s, b) => s + b.h, 0) === 320);
  // the default settings give the same orders as before
  const s0 = T.tuneOf({ type: 'tft' });
  assert.equal(T.madctlOf(undefined, s0), 0x48), assert.equal(T.madctlOf('st7735', s0), 0xc0), assert.equal(T.madctlOf('st7789', s0), 0);
  assert.deepEqual(T.oledTurn(s0), [0xa1, 0xc8]), assert.deepEqual(T.oledTurn(s0, true), [0xa1, 0xc0]), assert.deepEqual(T.oledTurn({ flip: true }), [0xa0, 0xc0]);
  assert.deepEqual(T.shiftOf({ type: 'tft', tftChip: 'st7735', tftShift: true }), [2, 1]);
  assert.deepEqual(T.tunePatch({ type: 'tft' }, { ...s0, x: 3 }).off, [3, 0]);
  // no sign takes the place of another one, and all of them stay under the « ° » of the LCD
  assert(L.LETTERS.length <= 95 && new Set(L.LETTERS.map((l) => l.ch)).size === L.LETTERS.length);
  assert.deepEqual(L.unknownSigns('Été 20 °C → ½ 😀'), ['½', '😀']);
  assert.equal(L.unknownSigns(L.knownText('Salut 😀 ❤️ “ok” 🚀')).length, 0);
  assert(L.lettersIn('x = "é"; Serial.read()').length < 40 && L.lettersIn('x = "Ω"').some((l) => l.ch === 'Ω'));
}

/* scenarios: what the parts showed */
{
  const S = await load('webview/scencheck.ts'), s = (x) => x * 16e6, on = { value: true, brightness: 1 }, off = { value: false, brightness: 0 };
  const rec = { led: [[0, off], [s(1), on], [s(2), off]] };
  assert.equal(S.compareSeen(rec, { led: [[0, off], [s(1.2), on], [s(2.3), off]] }, s(5)).length, 0); // a little later: the same
  assert.equal(S.compareSeen(rec, { led: [[0, off], [s(1), on], [s(1.05), off], [s(1.1), on], [s(2), off]] }, s(5)).length, 0); // too short to be seen
  const d = S.compareSeen(rec, { led: [[0, off]] }, s(5));
  assert.equal(d[0].at, s(1)), assert.equal(S.sayLook('led', d[0].got, (x) => x), 'éteinte');
  assert.equal(S.compareSeen(rec, { led: [[0, off], [s(1), on], [s(2), off], [s(4), on]] }, s(5))[0].at, s(4)); // one more flash
  assert.equal(S.compareSeen(rec, {}, s(5)).length, 0);
  const sc = { dur: s(4), ev: [{ c: s(1), p: 'b', k: 'ev', n: 'button-press' }, { c: s(1.5), p: 'b', k: 'ev', n: 'button-release' }, { c: s(2), p: 'p', k: 'set', d: { value: 5 } }, { c: s(2.1), p: 'p', k: 'set', d: { value: 9 } }] };
  const st = S.stagesOf(sc, (x) => x, (x) => x);
  assert.equal(st.length, 2), assert(st[0].text.includes('0,5') && st[1].text.includes('9'));
  S.moveStage(sc, st[0], s(3));
  assert.deepEqual(sc.ev.map((e) => e.c / 16e6), [2, 2.1, 3, 3.5]), assert.equal(sc.dur, s(4.5));
  S.moveStage(sc, S.stagesOf(sc, (x) => x, (x) => x)[0], null);
  assert.equal(sc.ev.length, 2);
}

/* « Lisible »: cut, small, pale, hidden, and what is fine */
{
  const R = await load('webview/legible.ts'), page = { w: 240, h: 320, bg: '#ffffff', on: '#000000', mm: 0.13 };
  const T = (id, s, x, y, size, c, more = {}) => ({ id, kind: 'text', when: '', moment: '', x, y, w: s.length * 6 * size, h: 8 * size, over: 0, size, draw: (p) => p.text(s, x, y, size, c), ...more });
  const say = (l) => R.faults(l, page).filter((f) => !f.idea).map((f) => f.id + ' ' + f.what);
  assert.deepEqual(say([T('a', 'Bien', 10, 10, 2, '#000000')]), []);
  assert.deepEqual(say([T('a', 'Pale', 10, 10, 2, '#ffff00')]), ['a pale']);
  assert.deepEqual(say([T('a', 'Petit', 10, 10, 1, '#000000')]), ['a small']);
  const box = { id: 'b', kind: 'shape', when: '', moment: '', x: 0, y: 0, w: 200, h: 60, over: 0, draw: (p) => p.px(0, 0, 200, 60, '#00ff00') };
  assert.deepEqual(say([T('a', 'Dessous', 10, 10, 2, '#000000'), box]), ['a hidden']);
  assert.deepEqual(say([box, T('a', 'Dessus', 10, 10, 2, '#000000')]), []);
  assert(R.contrast(R.readable(0xffff00, 0xffffff), 0xffffff) >= 4.5 && Math.round(R.contrast(0, 0xffffff)) === 21);
}

/* the blocks with the keyboard: reading order, one place up or down, out of the block around */
{
  const { createRequire } = await import('node:module');
  const fs = await import('node:fs'), out = 'dist/_keys.cjs';
  await esbuild.build({ stdin: { contents: "export * from './webview/blockkeys'; export * as Blockly from 'blockly';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', packages: 'external', format: 'cjs', outfile: out, logLevel: 'error' });
  const K = createRequire(import.meta.url)(process.cwd() + '/' + out), ws = new K.Blockly.Workspace();
  fs.rmSync(out);
  const say = (id, next, inside) => ({ type: 'text_print', id, ...(next ? { next: { block: next } } : {}) });
  K.Blockly.serialization.blocks.append({ type: 'controls_repeat_ext', id: 'r', inputs: { DO: { block: say('a', say('b')) } }, next: { block: say('c') } }, ws);
  const order = () => K.lines(ws).map((b) => b.id).join('');
  assert.equal(order(), 'rabc');
  assert(K.shift(ws.getBlockById('b'), -1)), assert.equal(order(), 'rbac');
  assert(K.shift(ws.getBlockById('a'), 1)), assert.equal(order(), 'rbac'), assert.equal(ws.getBlockById('a').getSurroundParent(), null); // out of the loop, before « c »
  assert(K.shift(ws.getBlockById('a'), 1)), assert.equal(order(), 'rbca');
  assert(!K.shift(ws.getBlockById('a'), 1) && !K.shift(ws.getBlockById('r'), -1)), assert.equal(order(), 'rbca');
}

console.log('selfcheck OK');
