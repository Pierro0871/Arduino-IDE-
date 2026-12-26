// The parts of the app that need no window: node test/check.mjs
import assert from 'assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';

const here = path.dirname(path.dirname(fileURLToPath(import.meta.url))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blocs-check-'));
const load = async (f) => { const outfile = path.join(tmp, f.replace(/\W/g, '_') + '.cjs'); await esbuild.build({ entryPoints: [path.join(here, f)], bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'error' }); return createRequire(import.meta.url)(outfile); };
const [opt, bins, ide, pack, gdb, fast, lang, fixes, dif, cra, sen] = await Promise.all(['src/options.ts', 'src/bins.ts', 'src/ide.ts', 'src/pack.ts', 'src/gdb.ts', 'src/fast.ts', 'ui/lang.ts', 'ui/fixes.ts', 'ui/diff.ts', 'src/crash.ts', 'src/sent.ts'].map(load));

/* options of the board */
assert.equal(opt.withOpts('esp32:esp32:esp32c3:A=1', { CDCOnBoot: 'cdc' }), 'esp32:esp32:esp32c3:CDCOnBoot=cdc');
assert.equal(opt.baseOf('a:b:c:x=1,y=2'), 'a:b:c');
assert.deepEqual(opt.optsOf('a:b:c:x=1,y=2,;rm'), { x: '1', y: '2' });
const seen = opt.readBoard('Chip type:          ESP32-S3 (QFN56)\nEmbedded PSRAM 8MB (AP_3v3)\nDetected flash size: 16MB');
assert.deepEqual([seen.chip, seen.flash, seen.psram], ['esp32s3', 16, 8]);
assert.equal(opt.advice('esp32:esp32:esp32s3', seen).PSRAM[0], 'opi');

/* the IDE */
for (const block of ['additional_urls:\n    - https://a.fr/x.json\n    - "https://b.fr/y.json"', "additional_urls: ['https://a.fr/x.json', https://b.fr/y.json]"])
  assert.deepEqual(ide.readYaml(`board_manager:\n  ${block}\ndirectories:\n  user: "C:\\\\Users\\\\Léa\\\\Arduino"\n`), { user: 'C:\\Users\\Léa\\Arduino', urls: ['https://a.fr/x.json', 'https://b.fr/y.json'] });
for (const [d, f] of [['robot', 'robot.ino'], ['classe/lampe', 'lampe.ino'], ['libraries/Servo', 'Servo.ino'], ['vide', 'autre.ino']]) fs.mkdirSync(path.join(tmp, 'c', d), { recursive: true }), fs.writeFileSync(path.join(tmp, 'c', d, f), '');
assert.deepEqual(ide.sketchesIn(path.join(tmp, 'c')).map((s) => s.name).sort(), ['lampe', 'robot']);

/* complete projects */
const files = { 'a.ino': 'void setup(){}', 'envoi_wifi.cpp': '#define ENVOI_RESEAU "chez moi"\n#define ENVOI_CLE "secret"\n#define ENVOI_NOM "robot"\n#define ENVOI_MOT_DE_PASSE "x1"\n' };
const text = pack.makePack(undefined, { files, main: 'a.ino', fqbn: 'arduino:avr:uno', libs: [{ name: 'Servo', version: '1.3.0' }] }), back = pack.readPack(JSON.parse(text));
assert.ok(!/chez moi|secret|x1/.test(text) && /robot/.test(text));
assert.equal(back.files['a.ino'], files['a.ino']);
for (const n of ['../x', '/etc/x', 'C:\\x', 'a/../../b']) assert.ok(!pack.safePath(n), n);
assert.equal(pack.readPack({ studio: { files: { '../a.ino': '' }, main: '../a.ino' } })?.files?.['../a.ino'], undefined);
assert.deepEqual(pack.missing(back, undefined, new Map()).libs.map((l) => l.name), ['Servo']);

/* compiled files */
assert.equal(bins.whatIs('a.hex', Buffer.from(':100000000C9434000C9451000C9451000C94510079\n')).kind, 'hex');
assert.ok(bins.notFor({ kind: 'hex' }, 'esp32:esp32:esp32') && !bins.notFor({ kind: 'hex' }, 'arduino:avr:uno'));

/* debugger */
assert.equal(gdb.parseMi('*stopped,reason="breakpoint-hit",frame={func="loop",args=[],line="19"}').data.frame.line, '19');

/* what is compiled serves again */
const b1 = path.join(tmp, 'b', '111111111111'), b2 = path.join(tmp, 'b', '222222222222'), p1 = path.join(tmp, 'un'), p2 = path.join(tmp, 'deux');
for (const d of [path.join(b1, 'core'), p1, p2]) fs.mkdirSync(d, { recursive: true });
assert.notEqual((fs.writeFileSync(path.join(p1, 'un.ino'), 'a'), fast.hashOf(p1)), (fs.writeFileSync(path.join(p1, 'un.ino'), 'b'), fast.hashOf(p1)));
fast.adopt(path.join(tmp, 'b'), b2, p2, 'arduino:avr:uno', false); // nothing that fits: no harm

/* the names of a program */
const F = { 'p.ino': '#include "m.h"\nMoteur droite; // à droite\nint vitesse = 3;\nint doubler(int v) {\n  int vitesse = v * 2;\n  return vitesse;\n}\nvoid setup() {\n  droite.vitesse = doubler(vitesse); // vitesse\n}\nvoid loop() {}\n', 'm.h': 'extern int vitesse;\nclass Moteur {\n public:\n  int vitesse;\n  void f() { vitesse = 1; ::vitesse = 2; }\n};\n' };
const at = (s, d = 0) => F['p.ino'].indexOf(s) + d, uses = (pos) => lang.usesOf(F, lang.target(F, 'p.ino', pos)).map((u) => `${u.file}:${lang.lineOf(F[u.file], u.from)}`).join(' ');
assert.equal(uses(at('return vitesse', 8)), 'p.ino:5 p.ino:6');
assert.equal(uses(at('(vitesse)', 1)), 'p.ino:3 p.ino:9 m.h:1 m.h:5');
assert.equal(uses(at('droite.vitesse', 8)), 'p.ino:9 m.h:4 m.h:5');
const t = lang.target(F, 'p.ino', at('int vitesse = 3', 5));
assert.ok(lang.badName(F, t, 'droite', () => false) && lang.badName(F, t, '3a', () => false) && lang.badName(F, t, 'while', () => false) && !lang.badName(F, t, 'allure', () => false));

/* errors repaired: the real messages of the compilers */
const names = ['digitalWrite', 'pinMode', 'delay', 'compteur', 'Serial', 'String'];
const fixed = (code, line, column, message) => { const f = fixes.fixOf({ line, column, message }, code, names); return f && lang.put(code, [f], f.insert); };
for (const [code, line, column, message, want] of [
  ['void f() {\n  delay(1)\n  x = 4;\n}\n', 3, 3, "expected ';' before 'x'", 'void f() {\n  delay(1);\n  x = 4;\n}\n'],
  ['void f() {\n  delay(1)\n  x = 4;\n}\n', 2, 11, "expected ';' before 'x'", 'void f() {\n  delay(1);\n  x = 4;\n}\n'],
  ['int x = 3 // ici\nvoid f() {}\n', 2, 1, "expected ',' or ';' before 'void'", 'int x = 3; // ici\nvoid f() {}\n'],
  ['void f() {\n  digitalwrite(3, 1);\n}\n', 2, 3, "'digitalwrite' was not declared in this scope", 'void f() {\n  digitalWrite(3, 1);\n}\n'],
  ['void f() {\n  if (a == b {\n  }\n}\n', 2, 14, "expected ')' before '{' token", 'void f() {\n  if (a == b) {\n  }\n}\n'],
  ['void setup() {\n  if (1) {\n    delay(1);\n}\nvoid loop() {\n}\n', 6, 1, "expected '}' at end of input", 'void setup() {\n  if (1) {\n    delay(1);\n}\n}\nvoid loop() {\n}\n'],
  ['#define LED 13;\nvoid f() { g(LED, 1); }\n', 1, 15, "expected ')' before ';' token", '#define LED 13\nvoid f() { g(LED, 1); }\n'],
  ['void f() {\n  p(“a”);\n}\n', 2, 5, "stray '\\342' in program", 'void f() {\n  p("a");\n}\n'],
]) assert.equal(fixed(code, line, column, message), want, message);
assert.equal(fixes.traps('if (a = 3) b();\nif (a == 3) f(g(1));\nif (a);\n  b();\n').length, 2);

fs.rmSync(tmp, { recursive: true, force: true });
/* what changed since the last sending */
{
  const L = (x) => x.split(''), h = dif.diff(L('abcdef'), L('abXdeYf'));
  assert.deepEqual(h, [{ a0: 2, a1: 3, b0: 2, b1: 3 }, { a0: 5, a1: 5, b0: 5, b1: 6 }]);
  assert.deepEqual([1, 3, 4, 6].map((l) => dif.moved(h, l)), [1, 3, 4, 7]);
  for (let k = 0; k < 300; k++) {
    const r = () => Array.from({ length: Math.random() * 12 }, () => 'abc'[Math.floor(Math.random() * 3)]), a = r(), b = r();
    let t = b;
    for (const x of dif.diff(a, b).reverse()) t = dif.undo(a, t, x);
    assert.deepEqual(t, a); // every change put back: the old text
  }
  const one = dif.oneText({ 'p.ino': '#include "m.h"\n#include <Servo.h>\nvoid loop() {}', 'm.h': '#pragma once\nint v;', 'n.cpp': '#include "m.h"\nint w;' }, 'p.ino');
  assert.equal(one.text, '\nint v;\n#include <Servo.h>\nvoid loop() {}\n\nint w;');
  assert.deepEqual([one.at(2), one.at(4), one.at(6)], [{ file: 'm.h', line: 2 }, { file: 'p.ino', line: 3 }, { file: 'n.cpp', line: 2 }]);
}
assert.deepEqual(lang.functionsOf('int a(int x) { return x; }\nclass M { public: void go() {} };\nString *b() { return 0; }\nvoid loop() {}').map((f) => f.name + f.line), ['a1', 'M::go2', 'b3', 'loop4']);

/* a crash read on the serial link */
{
  const x = cra.readCrash("Guru Meditation Error: Core  1 panic'ed (StoreProhibited). Exception was unhandled.\nPC      : 0x400d1234  PS      : 0x00060d30\nBacktrace: 0x400d1231:0x3ffb2200 0x400d2f11:0x3ffb2220\nELF file SHA256: 0123abcd\nRebooting...");
  assert.deepEqual([x.title, x.addrs, x.sha], ['Accès à une mémoire interdite', [0x400d1234, 0x400d1231, 0x400d2f11], '0123abcd']);
  assert.match(cra.readCrash('Brownout detector was triggered').why, /alimentation/);
  const e = cra.readCrash('Exception (28):\nepc1=0x40201234 epc2=0x00000000\n>>>stack>>>\n3ffffe10:  00000001 40201300 3ffee5a0 40100200\n<<<stack<<<');
  assert.deepEqual([e.addrs, e.maybe], [[0x40201234], [0x402012fe, 0x401001fe]]);
  assert.deepEqual([...cra.readPlaces('0x400d1234\nloop()\n/a/p.ino:12 (discriminator 2)\nloopTask(void*)\n??:?\n').get(0x400d1234)], [{ func: 'loop', file: '/a/p.ino', line: 12 }, { func: 'loopTask', file: '??', line: 0 }]);
  const log = new sen.SentLog(path.join(tmp, 'envois'));
  for (let k = 0; k < 20; k++) log.keep('/p', 'arduino:avr:uno', { 'p.ino': 'a' + k });
  log.keep('/p', 'arduino:avr:uno', { 'p.ino': 'a19' });
  assert.deepEqual([log.list('/p').length, log.list('/p')[0].files['p.ino'], log.list('/p')[1].files['p.ino']], [15, 'a19', 'a18']);
}

/* files in the ESP32, battery */
{
  const [fl, bat] = await Promise.all(['src/flash.ts', '../webview/battery.ts'].map(load));
  const row = (sub, at, size, name) => { const b = Buffer.alloc(32); b.set([0xaa, 0x50, 1, sub]); b.writeUInt32LE(at, 4); b.writeUInt32LE(size, 8); b.write(name, 12); return b; };
  const z = fl.readZones(Buffer.concat([row(0x02, 0x9000, 0x5000, 'nvs'), row(0x82, 0x290000, 0x160000, 'spiffs'), Buffer.alloc(32, 255)]));
  assert.deepEqual([z.length, fl.filesZone(z).at, z[1].label], [2, 0x290000, 'spiffs']);
  assert.match(fl.filesZone([]), /pas encore de programme/);
  assert.match(fl.filesZone(fl.readZones(row(0x81, 1, 1, 'ffat'))), /FATFS/);
  const mem = Buffer.alloc(8192, 255);
  assert.equal(fl.kindOf(mem), 'empty');
  mem.write('littlefs', 4096 + 8);
  assert.equal(fl.kindOf(mem), 'littlefs');
  assert.deepEqual(['SPIFFS.begin()', 'LittleFS.begin()', ''].map(fl.wantedKind), ['spiffs', 'littlefs', 'littlefs']);
  assert.deepEqual(['son été.wav', '..x', 'é'.repeat(40) + '.txt', ''].map(fl.niceName), ['son_ete.wav', 'x', 'e'.repeat(24) + '.txt', 'fichier']);
  const mine = path.join(tmp, 'data'), board = path.join(tmp, 'lu');
  for (const [d, n, t] of [[mine, 'a.txt', 'a'], [mine, 'b.txt', 'b2'], [board, 'a.txt', 'a'], [board, 'b.txt', 'b1'], [board, 'web/c.txt', 'c'], [board, 'd.txt', 'd']]) fs.mkdirSync(path.dirname(path.join(d, n)), { recursive: true }), fs.writeFileSync(path.join(d, n), t);
  const known = fl.filesIn(board);
  assert.deepEqual(fl.compare(fl.filesIn(mine), known).map((x) => x.name + ':' + x.state), ['a.txt:same', 'b.txt:changed', 'd.txt:gone', 'web/c.txt:gone']);
  // « d » was known and taken away from the project on purpose: it does not come back
  assert.deepEqual(fl.takeIn(mine, board, { 'd.txt': known['d.txt'] }), ['web/c.txt']);
  assert.equal(fs.readFileSync(path.join(mine, 'b.txt'), 'utf8'), 'b2');
  assert.equal(bat.lifeText(2000, 49, (x) => x), '40 h 48');
  assert.equal(bat.lifeText(2000, 10, (x) => x), '8 jours');
  assert.equal(bat.withSleep(50, 45, 5, [{ id: 'a', ms: 500 }], 1000), 30);
  assert.equal(bat.withSleep(50, 45, 5, [], 1000), 50);
}

/* dated copies */
{
  const { Copies, tooMany, idOf } = await load('src/backup.ts');
  const pr = path.join(tmp, 'mes projets', 'lampe'), usb = path.join(tmp, 'cle'), D = 86400e3, now = new Date(2026, 5, 15, 12).getTime();
  for (const [f, t] of [['lampe.ino', 'v1'], ['blocs.json', '{}'], ['lampe.blocs', '{}'], ['data/a.txt', 'a']]) fs.mkdirSync(path.dirname(path.join(pr, f)), { recursive: true }), fs.writeFileSync(path.join(pr, f), t);
  const c = new Copies(usb);
  assert.throws(() => c.make(pr), /branche la clé/);
  fs.mkdirSync(usb);
  assert.throws(() => new Copies(path.join(pr, 'data')).make(pr), /en dehors/);
  const one = c.make(pr, false, now - 2 * D);
  assert.equal(one.files, 4);
  assert.equal(c.make(pr, false, now - D), undefined); // nothing changed
  fs.writeFileSync(path.join(pr, 'lampe.ino'), 'v2'), fs.writeFileSync(path.join(pr, 'moteur.h'), 'h');
  c.make(pr, false, now);
  assert.deepEqual(c.list('lampe').map((x) => x.id), [idOf(now), idOf(now - 2 * D)]);
  assert.deepEqual(c.put('lampe', one.id, pr, true), ['moteur.h']);
  assert.equal(fs.readFileSync(path.join(pr, 'lampe.ino'), 'utf8'), 'v2');
  c.put('lampe', one.id, pr);
  assert.equal(fs.readFileSync(path.join(pr, 'lampe.ino'), 'utf8'), 'v1');
  // beside, under another name
  const to = path.join(tmp, 'lampe_13_06');
  fs.mkdirSync(to), c.put('lampe', one.id, to);
  assert.deepEqual(fs.readdirSync(to).sort(), ['blocs.json', 'data', 'lampe_13_06.blocs', 'lampe_13_06.ino']);
  // another project of the same name
  const twin = path.join(tmp, 'ailleurs', 'lampe');
  fs.mkdirSync(twin, { recursive: true }), fs.writeFileSync(path.join(twin, 'lampe.ino'), 'x'), c.make(twin, false, now);
  assert.deepEqual([c.place(twin), c.place(pr), c.projects().length], ['lampe (2)', 'lampe', 2]);
  assert.throws(() => c.put('..', one.id, pr), /inconnue/);
  assert.throws(() => c.put('lampe', '../x', pr), /inconnue/);
  const at = (d, h = 0, hand) => ({ id: d + ':' + h, at: now - d * D - h * 3600e3, hand });
  assert.deepEqual(tooMany([at(0), at(0, 5), at(3), at(3, 1), at(3, 2, true), at(60), at(61), at(100)], now), ['3:1', '61:0']);
}

/* the diary and the report: nothing private */
{
  const J = await load('src/journal.ts'), secrets = J.secretsIn({ a: { password: 'motSecret1' }, workspace: { fields: { SSID: 'Livebox-77', PASS: 'cle"wifi' } }, t: '#define ENVOI_MOT_DE_PASSE "ota!42"\nWiFi.begin("ReseauMaison", "abc def");\nconst char* password = "zzTop99";' });
  assert.deepEqual(['motSecret1', 'Livebox-77', 'cle"wifi', 'ReseauMaison', 'abc def', 'zzTop99', 'ota!42'].filter((x) => !secrets.has(x) && !secrets.has(JSON.stringify(x).slice(1, -1))), []);
  const t = J.reportText({ say: 'Mon mot motSecret1', facts: [['Système', 'Windows']], settings: { projects: 'C:\\Users\\camille\\Documents', otaPassword: 'x' }, journal: 'C:\\Users\\camille\\a.ino --auth=ota!42 cam@exemple.fr AA:BB:CC:DD:EE:FF /home/Camille/x', project: { 'blocs.json': JSON.stringify({ PASS: 'cle"wifi', S: 'Livebox-77' }) }, home: 'C:\\Users\\camille', secrets });
  for (const x of ['motSecret1', 'Livebox', 'cle\\"wifi', 'camille', 'Camille', 'ota!42', 'exemple.fr', 'AA:BB']) assert(!t.includes(x), x + '\n' + t);
  assert(t.includes('~\\\\Documents') && t.includes('Windows'));
}
/* what an installation needs, and how far it is */
{
  const I = await load('src/install.ts'), sys = (n, s) => ['x86_64-mingw32', 'i686-mingw32', 'x86_64-pc-linux-gnu'].map((host) => ({ host, url: 'u', archiveFileName: n + host, size: String(s) }));
  const ix = [{ packages: [{ name: 'esp', platforms: [{ architecture: 'x', version: '2', size: '1000000', archiveFileName: 'p', toolsDependencies: [{ packager: 'esp', name: 'gcc', version: '1' }, { packager: 'autre', name: 'dfu', version: '3' }, { packager: 'esp', name: 'vieux', version: '1' }] }], tools: [{ name: 'gcc', version: '1', systems: sys('g', 9e6) }, { name: 'vieux', version: '1', systems: sys('v', 5) }] }] }, null, { packages: [{ name: 'autre', tools: [{ name: 'dfu', version: '3', systems: sys('d', 5e5) }] }] }];
  const p = I.planOf(ix, 'esp:x', '2', 'win32', (_p, n) => n === 'vieux');
  assert.deepEqual(p.files.map((f) => f.file), ['gx86_64-mingw32', 'dx86_64-mingw32', 'p']), assert.equal(p.total, 10.5e6), assert.equal(I.planOf(ix, 'esp:x', '9', 'win32', () => false), null);
  const m = new I.Meter(p, 5e3);
  let seen = -1, at = 0;
  for (; at <= 10500; at += 500) { m.got(at * 1000, at); const l = m.look(at, 'download'); assert(l.percent >= seen), (seen = l.percent); if (at === 5000) assert(Math.abs(l.left - 7600) < 300, l.left); }
  assert(seen > 70 && seen < 95, seen);
  m.opening('esp:gcc@1', at), m.opened(at + 1500), assert(m.look(at + 1500, 'unpack').percent > seen);
  assert(I.isNetwork('Error downloading tool: dial tcp: lookup x: no such host') && !I.isNetwork('Platform not found') && !I.isNetwork('permission denied'));
}

console.log('app check OK');
