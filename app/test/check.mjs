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
/** Several files that share what they keep in memory. */
const together = async (...l) => { const outfile = path.join(tmp, l[0].replace(/\W/g, '_') + '_t.cjs'); await esbuild.build({ stdin: { contents: l.map((f) => `export * from './${f}';`).join('\n'), resolveDir: path.join(here), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'error' }); return createRequire(import.meta.url)(outfile); };
const [opt, bins, ide, pack, gdb, fast, lang, fixes, dif, cra, sen] = await Promise.all(['src/options.ts', 'src/bins.ts', 'src/ide.ts', 'src/pack.ts', 'src/gdb.ts', 'src/fast.ts', 'ui/lang.ts', 'ui/fixes.ts', 'ui/diff.ts', 'src/crash.ts', 'src/sent.ts'].map(load));

/* live settings, kept measures */
{
  const lt = await load('ui/livetune.ts'), { Records } = await load('src/records.ts');
  const f = { 'a.ino': '#include <Servo.h>\n#define PAUSE 500\n#define T 8\nconst int SEUIL = 600;\nint n = 0;\nint t[T] = {1, 2};\nvoid setup() { delay(50); }\nvoid loop() {\n  n++;\n  if (n > SEUIL) delay(PAUSE);\n  switch (n) { case 12: t[3] = 40; }\n  for (int i = 0; i < 5; i++) digitalWrite(13, HIGH);\n}\n' }, l = lt.movable(f, 'a.ino');
  assert.deepEqual(l.map((p) => p.text), ['500', '600', '40']);
  const r = lt.direct(f, 'a.ino', l, false), a = r.files['a.ino'].split('\n');
  assert.equal(r.shift, 0), assert.equal(a[0], '#include "reglage_direct.h"'), assert.equal(a[3], '      int SEUIL = 600;'), assert.ok(/void loop\(\) \{ reglageTour\(\);/.test(a[7])), assert.equal(r.baud, 115200);
  assert.equal(lt.written({ text: '1.50f' }, 2), '2.00f'), assert.equal(lt.written({ text: '500' }, 12.4), '12'), assert.equal(lt.written({ text: '0.5' }, 0.25), '0.25');
  const got = [], ears = new lt.Ears((...x) => got.push(x));
  assert.equal(ears.hear('ab\x02R0') + ears.hear('112.5\x03cd'), 'abcd'), assert.deepEqual(got, [['R', 1, 12.5]]);
  const rec = new Records(path.join(tmp, 'mes')), id = rec.begin('/p', 1), t = Number(id);
  rec.add('/p', id, ['a'], [[t, 1], [t + 1000, 2]]), rec.add('/p', id, ['b;c'], [[t + 60000, 3.5, 4]]);
  const x = await rec.rows('/p', id, 100);
  assert.deepEqual(x.names, ['a', 'b;c']), assert.deepEqual(x.rows.map((r) => r.length), [3, 3, 1, 3]), assert.equal((await rec.list('/p'))[0].count, 3);
  await rec.sheet('/p', id, path.join(tmp, 'x.csv'), true, 'Date'), assert.ok(/^\ufeffDate;a;"b;c"\r\n[^\n]*;1;\r\n[^\n]*;2;\r\n[^\n]*;3,5;4\r\n$/.test(fs.readFileSync(path.join(tmp, 'x.csv'), 'utf8')));
  assert.throws(() => rec.remove('/p', '../../x'));
}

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

/* the cause of a crash, read in the line; curves, alerts */
{
  const [cw, pl, al] = await Promise.all(['ui/crashwhy.ts', 'ui/plot.ts', 'ui/alerts.ts'].map(load));
  const why = (t, line, title, want, fixed) => {
    const w = cw.whyLine({ 'p.ino': t }, 'p.ino', line, title);
    if (!want) return assert.equal(w, null, t);
    assert.match(w?.say ?? '', want, t);
    if (fixed !== undefined) assert.equal(w.fix && lang.put(t, w.fix.edits.map((e) => ({ from: e.from, to: e.to })), w.fix.edits[0].insert).split('\n')[line - 1], fixed);
  };
  const MEM = 'Accès à une mémoire interdite', WDT = 'Le programme est resté bloqué';
  why('int n = 0;\nint r = 100 / n;', 2, 'Division par zéro', /« n » vaut 0/, 'int r = (n != 0 ? 100 / n : 0);');
  why('int r = 100 / 4;', 1, 'Division par zéro');
  why('int t[5];\nvoid loop() {\n  t[i] = 3;\n}', 3, MEM, /5 cases, numérotées de 0 à 4/, '  if (i >= 0 && i < 5) t[i] = 3;');
  why('#define N 8\nint t[N];\nvoid loop() {\n  for (int i = 0; i <= N; i++) t[i] = 3;\n}', 4, MEM, /une case trop loin/, '  for (int i = 0; i < N; i++) t[i] = 3;');
  why('int t[5];\nvoid loop() {\n  t[2] = 3;\n}', 3, MEM);
  why('Capteur *c;\nvoid loop() {\n  c = trouve();\n  c->lire();\n}', 4, MEM, /« c » est vide/, '  if (c) c->lire();');
  why('int *a = nullptr;\nint lire(int n) {\n  return *(a + n);\n}', 3, MEM, /pointeur vide/);
  why('TFT_eSPI tft;\nvoid loop() {\n  tft.fillScreen(0);\n}', 3, MEM, /tft\.begin\(\) ou tft\.init\(\)/);
  why('TFT_eSPI tft;\nvoid setup() { tft.init(); }\nvoid loop() {\n  tft.fillScreen(0);\n}', 4, MEM);
  why('void loop() {\n  while (digitalRead(4)) {\n    x++;\n  }\n}', 3, WDT, /sans jamais laisser la carte respirer/);
  why('void loop() {\n  while (digitalRead(4));\n}', 2, WDT, /attend/, '  while (digitalRead(4)) delay(1);');
  why('void loop() {\n  while (a) { delay(2); }\n}', 2, WDT);
  why('int f(int n) {\n  return f(n + 1);\n}', 2, 'La pile est pleine', /s’appelle elle-même/);
  why('void loop() {\n  int t[4000];\n  t[0] = 1;\n}', 3, 'La pile est pleine', /4000 cases/);
  why('void tic() {\n  n++;\n}\nvoid setup() { attachInterrupt(2, tic, RISING); }', 1, 'Une interruption est trop lente', /mémoire rapide/, 'void IRAM_ATTR tic() {');

  const c = new pl.Curves({ clientWidth: 566, clientHeight: 200 });
  for (let k = 0; k < 100; k++) c.feed(`temp:${k} lum:${100 - k}`, 1000 + k * 50);
  assert.deepEqual([c.names, c.rows.length, c.span()], [['temp', 'lum'], 100, [-200, 99]]);
  c.show(20, 40), c.mark(20, 30);
  assert.deepEqual([c.stats().ms, c.stats().of[0].min, c.stats().of[0].max, c.stats().of[0].mean, c.stats().of[1].last], [500, 20, 30, 25, 70]);
  c.zoom(0.5, 30);
  assert.deepEqual(c.span(), [25, 35]);
  c.pan(-9);
  assert.deepEqual(c.span(), [0, 10]);
  const k = pl.fromCsv(pl.toCsv(c), 'avant');
  assert.deepEqual([k.names, k.rows.length, k.rows[5], k.times[5]], [['temp', 'lum'], 100, [5, 95], 250]);
  assert.deepEqual(pl.fromCsv('a,b\n1.5,2\n3,4', 'x').rows, [[1.5, 2], [3, 4]]);
  assert.equal(pl.fromCsv('bonjour\nmonde', 'x'), null);
  assert.deepEqual([pl.secs(250), pl.secs(1500), pl.secs(61000), pl.secs(3660000)], ['250 ms', '1,5 s', '1 min 1 s', '1 h 1 min']);

  const said = [], a = new al.Alerts((t) => said.push(t));
  a.set({ list: [{ name: 'temp', op: '>', value: 30 }], quiet: 5 });
  a.tick(99999), a.begin(1000);
  a.text(2000), a.value('temp', 31, 2000), a.value('temp', 32, 2100), a.value('temp', 29.9, 2200), a.value('temp', 31, 2300), a.value('lum', 99, 2300);
  assert.deepEqual(said, ['« temp » dépasse 30']);
  a.value('temp', 20, 9000), a.value('temp', 31, 9100);
  a.tick(6000), a.tick(7000), a.tick(8000), a.text(12000);
  assert.deepEqual(said.slice(1), ['« temp » dépasse 30', 'La carte ne répond plus', 'La carte répond de nouveau']);
}

/* where the memory goes, a program in several files, two projects */
{
  const [sp, sf, cp, pa] = await Promise.all(['src/space.ts', 'ui/split.ts', 'ui/diff.ts', 'ui/past.ts'].map(load));
  const r = sp.readNm(['42000080 00000166 T loop()\t/p/bilan.ino:16', '42000080 00000166 T _stext\t/p/bilan.ino:16', '3fc9505c 00000004 B avant\t/p/bilan.ino:14', '3c000020 000d0000 B _flash_rodata_dummy_start', '420b1b16 0000234c T _vfprintf_r\t/builds/idf/x.c:5', '42001000 00000100 T Servo::attach(int)\tC:\\\\u\\\\libraries\\\\Servo\\\\src\\\\Servo.cpp:4', '42000020 00000028 T setup()\t/p/bilan.ino:15'].join('\n'), false, ['bilan.ino'], 'bilan.ino');
  assert.deepEqual([r.flash.map((i) => i.name + ':' + i.from + ':' + (i.lib ?? i.line ?? '')), r.ram.map((i) => i.name)], [['_vfprintf_r:system:', 'loop:mine:16', 'Servo::attach:lib:Servo', 'setup:mine:15'], ['avant']]);
  const u = sp.readNm('0000057c 0000030c T main\t/x/packages/arduino/cores/arduino/main.cpp:33\n0080013f 0000009d b Serial\t/x/cores/arduino/S.cpp:7\n00800100 00000010 d t', true, ['p.ino'], 'p.ino');
  assert.deepEqual([u.flash[0].name, u.flash[0].from, u.flash.length, u.ram.length], ['setup + loop', 'mine', 2, 2]);

  const src = '#include <Servo.h>\nServo bras;\nint v = 0;\n\n// lève le bras\nvoid lever(int a) {\n  bras.write(a);\n  delay(20);\n  v = a;\n}\n\nvoid baisser() {\n  bras.write(0);\n}\n\n#ifdef ESP32\nvoid wifiOn() {\n  WiFi.begin();\n}\n#endif\nvoid afficherMenu(int n = 1) {\n  v = n;\n}\n\nvoid setup() {\n  bras.attach(9);\n}\n\nvoid loop() {\n  lever(90);\n}\n';
  const l = sf.pieces(src);
  assert.deepEqual(l.map((p) => p.name + ':' + p.to_ + (p.why ? '!' : '')), ['lever:moteurs', 'baisser:moteurs', 'wifiOn:!', 'afficherMenu:!', 'setup:!', 'loop:!']);
  const out = sf.split({ 'p.ino': src }, 'p.ino', l);
  assert.deepEqual(Object.keys(out).sort(), ['moteurs.ino', 'p.ino']);
  assert.match(out['moteurs.ino'], /^\/\/ lève le bras\nvoid lever[\s\S]*\n}\n\nvoid baisser\(\) \{\n  bras\.write\(0\);\n}\n$/);
  assert.ok(!/lever\(int|baisser/.test(out['p.ino']) && /int v = 0;\n\n#ifdef/.test(out['p.ino']));
  const words = (o) => Object.values(o).join(' ').split(/\s+/).filter(Boolean).sort().join(' ');
  assert.equal(words(out), words({ a: src }));
  assert.equal(sf.fileName(' Écran n°2.ino '), 'Ecran_n_2');

  const p = cp.pairs({ name: 'b', files: { 'b.ino': 'x', 'c.h': '1' } }, { 'a.ino': 'y', 'd.h': '2' }, 'a.ino');
  assert.deepEqual(p.map((x) => x.file + ':' + x.state), ['a.ino:changed', 'c.h:other', 'd.h:mine']);
  assert.match(pa.table('a\nb', 'a\nc', ['un', 'deux'], true), /<th>un<\/th>[\s\S]*data-grab="0">Reprendre ces lignes/);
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

/* writing C++: the shape, the pins offered, the grey text, the pieces */
{
  const F = await load('ui/format.ts');
  for (const [a, b] of [['if(x==1){', 'if (x == 1) {'], ['for(int i=0;i<10;i++){', 'for (int i = 0; i < 10; i++) {'], ['x=-1;', 'x = -1;'], ['float f=1e-3;', 'float f = 1e-3;'], ['void f(int*p,char&c){', 'void f(int*p, char&c) {'], ['x=*p;', 'x = *p;'], ['String s="a=b,c";//ok=1', 'String s = "a=b,c"; //ok=1'], ['a=b+c*2;', 'a = b + c * 2;'], ['std::vector<int>v;', 'std::vector<int>v;'], ['return -1;', 'return -1;'], ['*p=3;', '*p = 3;']]) assert.equal(F.spaces(a), b);
  assert.equal(F.tidy('void loop(){\nif(a)\nb();\nelse{\nc();\n}\n}'), 'void loop() {\n  if (a)\n    b();\n  else {\n    c();\n  }\n}');
  assert.equal(F.pasted('1 if(a){\n2 b();\n3 }', '  '), 'if (a) {\n    b();\n  }');
  const E = await together('ui/ghost', 'ui/smart', 'ui/pieces'), pin = (n, o = {}) => ({ n, can: '', use: '', parts: [], pwm: /^(3|5|6|9|10|11)$/.test(n), ana: /^A/.test(n), out: true, inn: true, ...o });
  E.setWiring({ board: 'Uno', esp: false, sda: 'A4', scl: 'A5', screens: [], pins: [...Array(14).keys()].map((i) => pin(String(i), i === 9 ? { use: 'LED rouge', parts: ['led'] } : i === 2 ? { use: 'Bouton', parts: ['button'] } : {})).concat(pin('A0')) });
  const G = (s) => { const g = E.ghostOf(s.replace('|', ''), s.indexOf('|')); return g && g.text.replace(/\$\{([^}]*)\}/g, '$1'); }, H = 'const int LED = 9;\nconst int BOUTON = 2;\nvoid setup() {\n  ';
  assert.equal(G(H + 'pinMode(BOUTON|)\n}'), ', INPUT_PULLUP);'), assert.equal(G(H + 'digitalWrite(LED, HIGH);\n  delay(300);\n  |\n}'), 'digitalWrite(LED, LOW);'), assert.equal(G(H + 'for|\n}'), ' (int i = 0; i < 10; i++) {\n  \n}'), assert.equal(G(H + '// for|\n}'), null), assert.equal(G(H + 'Serial.print("for|");\n}'), null);
  assert.deepEqual(E.pinChoices(H, E.callAt('digitalWrite(', 13)).slice(0, 2).map((x) => x.label), ['LED', '9']), assert.equal(E.values(H + 'pinMode(2, ', E.callAt(H + 'pinMode(2, ', (H + 'pinMode(2, ').length))[0][0], 'INPUT_PULLUP');
  const p = E.PIECES.find((x) => x.id === 'bascule'), one = E.insertPiece('', p, 0).text, two = E.insertPiece(one, p, 0).text;
  assert(/const int LED = 9;/.test(one) && /const int LED2 = 9;/.test(two) && (two.match(/void setup/g) ?? []).length === 1 && two.includes('digitalWrite(LED2, ledAllumee2)'), two);
}

/* reading C++: the marks of the simulation, the settings in the text, the plan, the explanation */
{
  const T = await load('ui/trace.ts'), src = 'const int P = 60;\nint n = 0;\nvoid setup() {\n  delay(5);\n}\nvoid loop() {\n  n += 2;\n  if (n > 9) n = -3;\n  int t[4] = {1, 2};\n  delay(P);\n}\n', r = T.trace(src);
  assert.equal(r.code.split('\n').length, src.split('\n').length + T.HEAD_LINES, 'the lines keep their number');
  assert.deepEqual(r.watches, [{ line: 7, name: 'n', test: false }, { line: 8, name: '', test: true }]);
  assert.deepEqual(r.knobs.map((k) => [k.line, k.nth, k.neg, k.once]), [[4, 0, false, true], [7, 0, false, false], [8, 0, false, false], [8, 1, true, false], [1, 0, false, false]]);
  assert(r.code.includes('int t[4] = {1, 2};') && r.code.includes('const int P = 60;'));
  const E = await together('ui/explain', 'ui/smart', 'ui/tune', 'ui/outline');
  E.setWiring({ board: 'Uno', esp: false, sda: 'A4', scl: 'A5', screens: [], pins: [{ n: '9', use: 'LED rouge', parts: ['led'], can: '', pwm: true, ana: false, out: true, inn: true }] });
  const say = (t) => E.explain(t, 0, t.length).map((x) => '>'.repeat(x.depth) + x.text);
  assert.deepEqual(say('void loop() {\n  if (digitalRead(2) == LOW && n > 100) digitalWrite(9, HIGH);\n  for (int i = 0; i < 10; i += 2) delay(1500);\n  if (millis() - avant >= 1000) avant = millis();\n}'), ['Ensuite, encore et encore, sans arrêt :', '>Si la broche 2 est à LOW (pas de courant) et « n » est plus grand que 100 :', '>>Allume la broche 9 (LED rouge).', '>Répète 5 fois ; « i » va de 0 à 8, de 2 en 2 :', '>>Attend 1,5 seconde. Rien d’autre ne se fait pendant ce temps.', '>Si 1 seconde s’est écoulée depuis « avant » :', '>>Note l’heure dans « avant », pour compter le temps à partir de maintenant.']);
  const at = (s) => { const x = E.thingAt(s.replace('|', ''), s.indexOf('|')); return x && [x.kind, x.text, x.min, x.max]; };
  assert.deepEqual(at('delay(5|00);'), ['number', '500', 0, 2000]), assert.deepEqual(at('const int LED = |9;'), ['pin', '9', undefined, undefined]), assert.deepEqual(at('int x = -|3;'), ['number', '-3', -10, 10]), assert.equal(at('"a 1|2"'), null), assert.equal(at('// 1|2'), null), assert.equal(at('strip.Color(255, 1|28, 0)')[0], 'colour');
  for (const f of ['css', 'rgb888', 'rgb565', 'triple']) assert.equal(E.coloursIn({ css: 'x = "', rgb888: 'color = ', rgb565: 'tft.fill(', triple: 'Color(' }[f] + E.colourText(f, '#ff0000') + (f === 'css' ? '"' : ')'), 0, 40)[0].rgb, '#ff0000', f);
  assert.deepEqual(E.outline('#include <Servo.h>\n#define N 4\n// ----- Sons -----\nServo bras;\nint k = 2;\nvoid a() {\n}\n').map((x) => [x.kind, x.name, x.more]), [['const', 'N', '4'], ['title', 'Sons', ''], ['object', 'bras', 'Servo'], ['var', 'k', '2'], ['fn', 'a', '2 lignes']]);
}

/* correcting C++: errors without compiling, advice, transformations, versions */
{
  const E = await together('ui/check', 'ui/refactor', 'ui/advice', 'ui/past', 'ui/smart'), names = new Set(['digitalWrite', 'delay', 'HIGH', 'LOW', 'pinMode', 'OUTPUT', 'Serial', 'n']);
  const bad = (t) => E.check('int n = 0;\nvoid loop() {\n  ' + t + '\n}\n', names, true).map((e) => [e.line, e.message]);
  assert.deepEqual(bad('n = 3\n  delay(3);'), [[4, "expected ';' before 'delay'"]]), assert.deepEqual(bad('delay(3;'), [[3, "expected ')' before ';' token"]]), assert.deepEqual(bad('digitalWirte(3, HIGH);'), [[3, "'digitalWirte' was not declared in this scope"]]);
  for (const good of ['n = n +\n    2;', 'if (n)\n    delay(3);', '// n = 3\n  delay(3);', 'Serial.print("a;(");', 'for (int i = 0; i < 3; i++)\n    n++;', 'int t[] = {\n    1,\n    2\n  };', 'delay(\n    3\n  );', 'n = 3 // trois\n    + 4;', 'const char p[] = R"==(\n<a href="x>\\n)==";', 'n = 1\'000;\\n  Serial.print(\'"\');']) assert.deepEqual(bad(good), [], good);
  const src = 'void setup() {\n}\nvoid loop() {\n  int k = 3;\n  tone(8, k);\n  k++;\n  noTone(8);\n  delay(k);\n}\n', f = E.extract(src, src.indexOf('tone(8, k)'), src.indexOf('noTone') + 10, 'bip', true), out = E.apply(src, f.changes);
  assert(/bip\(k\);/.test(out) && /void bip\(int ?& ?k\)/.test(out), out);
  assert.equal(typeof E.noDelay('void loop() {\n  delay(500);\n  tone(8, 9);\n}\n'), 'object');
  E.setWiring({ board: 'Uno', esp: false, sda: 'A4', scl: 'A5', screens: [], pins: [] });
  const tips = E.advise({ 'a.ino': 'int LED = 9;\nint vide = 2;\nvoid setup() {\n}\nvoid loop() {\n  digitalWrite(LED, HIGH);\n  Serial.println(1);\n}\n' });
  assert.deepEqual(tips.map((a) => a.kind), ['oubli', 'oubli', 'memoire', 'inutile']);
  assert.deepEqual(E.advise({ 'a.ino': 'const int LED = 9;\nvoid setup() {\n  pinMode(LED, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(LED, HIGH);\n  delay(900);\n}\n' }), []);
  assert.equal(E.backOne('void a() {\n  x();\n}\nvoid b() {\n}\n', '// la une\nvoid a() {\n  y();\n}\n', 'a'), '// la une\nvoid a() {\n  y();\n}\nvoid b() {\n}\n');
  const { Versions, tooMany } = await load('src/versions.ts'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vers-')), v = new Versions(dir), M = 60e3, T = 1.8e12;
  v.keep('/p', 'a.ino', 'un', 'deux', T), v.keep('/p', 'a.ino', 'deux', 'trois', T + 9 * M), v.keep('/p', 'a.ino', 'trois', 'trois', T + 10 * M), v.keep('/p', 'a.ino', 'dehors', 'quatre', T + 20 * M);
  assert.deepEqual(v.list('/p', 'a.ino').map((x) => v.read('/p', 'a.ino', x.at)), ['quatre', 'dehors', 'trois', 'deux', 'un']), assert.equal(v.list('/p', 'b.ino').length, 0);
  let t = 'x'; for (let i = 0; i < 60; i++) v.keep('/p', 'c.ino', t, (t += '\ny' + i), T + i * M);
  const n = v.list('/p', 'c.ino').length; assert(n > 8 && n < 40, 'steps while writing: ' + n), assert.equal(v.read('/p', 'c.ino', v.list('/p', 'c.ino')[0].at), t);
  assert.deepEqual(tooMany([T, T - 1, T - 3 * 864e5 + 9, T - 3 * 864e5, T - 30 * 864e5], T), [T - 3 * 864e5]);
  fs.rmSync(dir, { recursive: true, force: true });
}

/* comfort: the colours are readable, the depth of the braces, one function tried alone */
{
  const E = await together('ui/looks', 'ui/smooth', 'ui/try');
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0), ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const l of E.LOOKS) for (const k of ['fg', 'key', 'type', 'fn', 'str', 'num', 'com', 'vari', 'pre']) assert(ratio(l[k], l.bg || (l.dark ? '#17303c' : '#eef4fa')) >= 4.5, `${l.name} ${k} ${ratio(l[k], l.bg || (l.dark ? '#17303c' : '#eef4fa')).toFixed(2)}`);
  assert.equal(E.styleOf({ codeDark: 'papier', fontSize: 99, codeLine: 'x' }, true).look, 'verre'), assert.deepEqual([E.styleOf({ fontSize: 99 }, true).size, E.styleOf({}, false).line], [14, 1.55]);
  assert.deepEqual(E.brackets('f(a[1], "(") { // {\n}').map((x) => x[1]), [0, 1, 1, 0, 0, 0]);
  const src = 'int n = 0;\n// moitié\nfloat moitie(int a) { n++; return a / 2.0; }\nvoid tableau(int t[3]) {}\nvoid setup() {}\nvoid loop() {\n  int k = 7;\n  moitie(5);\n  n = k * 2;\n}\n', at = src.indexOf('moitie(int');
  const w = E.around(src, at); assert(src.slice(w.from, w.to).startsWith('// moitié') && src.slice(w.from, w.to).endsWith('2.0; }'));
  const t = E.trial(src, at, at); assert.deepEqual(t.inputs, [{ name: 'a', type: 'int', value: '5', ref: false }]);
  const code = t.code(['8'], 1, true); assert(/int essai_a = 8;/.test(code) && /moitie\(essai_a\), essai::Fin\(\)/.test(code) && /void essaiSetup\(\) \{\}/.test(code) && code.split('\n')[2] === src.split('\n')[2]);
  assert.equal(typeof E.trial(src, src.indexOf('tableau'), src.indexOf('tableau')), 'string');
  const x = src.indexOf('k * 2'), u = E.trial(src, x, x + 5); assert.deepEqual(u.inputs.map((i) => [i.name, i.value]), [['k', '7']]);
  assert.deepEqual(E.outcomes('bla\x02[\x03\x02an:0\x03\x02<:-L-\x03ok\n\x02=4.00\x03\x02~:12\x03\x02bn:1\x03\x02>:-HL\x03\x02]\x03\x02[\x03\x02a'), [{ said: 'ok\n', changed: [{ name: 'n', was: '0', now: '1' }], pins: [{ pin: '1', out: true, high: true }, { pin: '2', out: true, high: false }], done: true, value: '4.00', time: 12 }, { said: '', changed: [], pins: [], done: false }]);
}

{
  const on = await load('src/online.ts'), z = await load('src/zip.ts');
  assert.equal(on.siteOf('https://api.meteo.fr/v1?x=1'), 'api.meteo.fr:443');
  assert.equal(on.siteOf('Api.Meteo.fr:8443'), 'api.meteo.fr:8443');
  assert.equal(on.siteOf('-u'), undefined), assert.equal(on.siteOf('a.fr:99999'), undefined);
  assert.deepEqual(on.sitesIn('// "non.fr"\nx = "api.a.fr"; y = "photo.bmp"; z = "https://b.org/k"; h = "http://c.org"; n = "pool.ntp.org";'), ['api.a.fr:443', 'b.org:443']);
  assert.match(on.whyNoFw('Error during certificates flashing: dial tcp: lookup x.zz: no such host'), /site ne répond pas/);
  assert.match(on.whyNoFw('Error: opening port at 1200bps'), /port ne s’ouvre pas/);
  assert.equal(on.forCloud('arduino_secrets.h', '#define SECRET_PASS "abc"\n'), '#define SECRET_PASS ""\n');
  const b = z.writeZip([['été/été.ino', Buffer.from('void setup() {}')], ['été/a.h', Buffer.alloc(0)]]), l = z.readZip(b);
  assert.deepEqual(l.map((f) => [f.name, f.read().toString()]), [['été/été.ino', 'void setup() {}'], ['été/a.h', '']]);
  assert.equal(z.sketchIn(l).main, 'été.ino');
  assert.equal(z.sketchIn([{ name: 'L/library.properties' }, { name: 'L/examples/a/a.ino' }]), undefined);
  assert.throws(() => z.readZip(Buffer.from('rien')), /abîmé/);
  b[45] ^= 255;
  assert.throws(() => z.readZip(b)[0].read());
  const g = await load('src/gdb.ts');
  assert.match(g.whyNoProbe('Error: unable to find a matching CMSIS-DAP device', true), /Programming/);
}
{
  // English: nothing left in French, and the shapes in the right order
  const { toEnglish } = await load('ui/words.ts'), { EN_APP } = await load('ui/en.ts'), { texts } = await import('./texts.mjs');
  const dir = (d) => fs.readdirSync(path.join(here, d)).filter((f) => f.endsWith('.ts') && f !== 'en.ts').map((f) => path.join(here, d, f)), blocks = fs.readFileSync(path.join(here, '../webview/i18n.ts'), 'utf8') + fs.readFileSync(path.join(here, '../webview/i18n_en.ts'), 'utf8');
  const missing = texts([...dir('ui'), ...dir('src'), path.join(here, '../webview/errors.ts')]).filter((x) => !(x in EN_APP) && toEnglish(x) === x && !blocks.includes(`'${x.replace(/'/g, "\\\\'")}':`));
  assert.deepEqual(missing, [], 'textes sans anglais (app/ui/en.ts)');
  // a longer shape may translate only a piece of a text
  const LEFT = /(?<![\p{L}\w’'])(le|les|une|des|du|sont|pas|pour|dans|avec|elle|qui|que|cette|ces|ton|ta|tes|et|aux|mais|sans|plus|tout)(?![\p{L}\w])/iu;
  const half = texts([...dir('ui'), ...dir('src')]).filter((x) => { const e = toEnglish(x); return e !== x && LEFT.test(e.replace(/“[^”]*”/g, '')); });
  assert.deepEqual(half, [], 'textes traduits à moitié (app/ui/en.ts)');
  // the page of the blocks; examples and exported code are the person's
  globalThis.localStorage = { getItem: () => 'en', setItem() {} };
  const { known } = await load('../webview/i18n.ts'), FR = /(?<![\p{L}'’])(la|le|les|des|est|une|un|du|dans|pour|avec|sur|et|ou|pas|sans)(?![\p{L}'’])/iu, order = (s) => { const m = {}; let k = 0; return s.replace(/%\d+/g, (x) => (m[x] ??= '%' + ++k)); };
  const keys = new Set([...blocks.matchAll(/^\s*(?:'((?:[^'\\]|\\.)*)'|"([^"]*)"):/gm)].map((m) => order((m[1] ?? m[2]).replace(/\\'/g, "'"))));
  const page = fs.readdirSync(path.join(here, '../webview')).filter((f) => f.endsWith('.ts') && !/^(i18n|shapes|examples|exports|generator|blocks|letters|phrase)/.test(f)).map((f) => path.join(here, '../webview', f));
  const left = texts(page).filter((x) => !keys.has(x) && x !== 'la#' && !/[a-z]\([^)]*\);|=>|\/\/ /.test(x) && FR.test(known(x).replace(/[“`][^”`]*[”`]/g, '')));
  assert.deepEqual(left, [], 'textes des blocs sans anglais (webview/i18n_late.ts)');
  for (const [fr, en] of [['Vérifier', 'Verify'], ['12 lignes', '12 lines'], ['Aucune erreur · programme 9 %, mémoire vive 13 %', 'No errors · program 9%, RAM 13%'], ['1,5 Mo sur 4 Mo', '1.5 MB of 4 MB'], ['Met le nombre écrit dans « mot » dans « n ».', 'Puts the number written in “mot” into “n”.'], ['Si « x » est plus grand que 3 :', 'If “x” is greater than 3:'], ['Hello world', 'Hello world'], ['Compiler et envoyer (Ctrl+U)', 'Compile and upload (Ctrl+U)']]) assert.equal(toEnglish(fr), en);
}
{
  // « Dessiner un écran »: a file and two calls, without touching what the program already has
  const D = await load('ui/drawn.ts'), main = 'int temp = 20;\nString nom = "x";\nconst int L = 4;\nvoid setup() {\n  Serial.begin(9600);\n}\nvoid loop() {\n  temp++;\n}\n', files = { 'p.ino': main };
  assert.deepEqual(D.varsOf(files).map((v) => v.name).filter((n) => n !== 'L'), ['temp', 'nom']);
  const { text, loop } = D.screenFile('// Code généré par Arduino IDE ++\nfloat temp = 0;\nconst int L = 9;\nvoid setup() {\n  Serial.begin(9600);\n  montre(L);\n}\nvoid loop() {\n  montre(temp);\n}\n', files, 'p.ino', { temp: 'temp' });
  assert(loop && /void ecranDemarre\(\)/.test(text) && /void ecranAffiche\(\)/.test(text) && !/float temp/.test(text) && !/Serial\.begin/.test(text) && /montre\(LEcr\)/.test(text) && /montre\(temp\)/.test(text));
  const once = D.withCalls(main, true);
  assert(/begin\(9600\);\n  ecranDemarre\(\);/.test(once) && /temp\+\+;\n  ecranAffiche\(\);/.test(once)), assert.equal(D.withCalls(once, true), once);
  assert(!/ecranAffiche/.test(D.withCalls(once, false))), assert.equal(D.withCalls('int a;', true), undefined);
}
console.log('app check OK');
