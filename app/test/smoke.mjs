// The installed app, used as a person would: a board installed, an example compiled, a program written in C++.
// node test/smoke.mjs <Blocs Studio.exe> <folder for the pictures>
import fs from 'fs';
import path from 'path';
import { _electron } from 'playwright-core';

const [exe, out] = process.argv.slice(2).map((p) => path.resolve(p));
const D = path.join(out, 'donnees'), projects = path.join(out, 'projets');
for (const d of [D, projects]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(D, 'memoire.json'), JSON.stringify({ 'studio.settings': { projects, autoUpdate: false } }));
let bad = 0;
const ok = (name, v, x = '') => (console.log(v ? 'ok   ' : 'RATE ', name, x), v || bad++);
const env = { ...process.env, BLOCS_DATA: D }, open = async (args = []) => {
  const app = await _electron.launch({ executablePath: exe, args, env });
  const w = await app.firstWindow();
  w.on('pageerror', (e) => ok('erreur dans la page', false, e.stack));
  await w.setViewportSize?.({ width: 1400, height: 860 }).catch(() => {});
  return { app, w };
};
const shot = (w, n) => w.screenshot({ path: path.join(out, n + '.png') });
{
  const { app, w } = await open();
  await w.waitForSelector('dialog', { timeout: 60000 });
  await shot(w, '1-bienvenue');
  await w.click('dialog [data-v=oui]');
  await w.waitForFunction(() => /[1-9]\d* %/.test(document.querySelector('.inst')?.innerText ?? ''), null, { timeout: 120000 });
  await shot(w, '2-installation');
  console.log(await w.innerText('.inst'));
  await w.waitForSelector('article.in[data-id="arduino:avr"]', { timeout: 600000 });
  ok('carte Uno installée', true);
  await w.click('[data-page=blocs]');
  await w.waitForTimeout(4000);
  await shot(w, '3-blocs');
  await w.click('[data-page=code]');
  await w.waitForFunction(() => document.querySelector('#c-board').options.length > 5, null, { timeout: 60000 });
  await w.click('.cm-content');
  await w.keyboard.press('Control+A');
  await w.keyboard.insertText('#include <Servo.h>\nServo bras;\nvoid setup() {\n  bras.attach(9);\n}\nvoid loop() {\n}\n');
  await w.click('#c-verify');
  await w.waitForSelector('[data-lib="Servo"]', { timeout: 180000 });
  await w.click('[data-lib="Servo"]');
  await w.waitForFunction(() => document.querySelector('#c-out').className === 'good', null, { timeout: 180000 });
  ok('bibliothèque Servo installée, programme compilé', true, await w.innerText('#c-sum'));
  await shot(w, '4-code');
  // mistakes repaired in one click, the examples, the options of the board
  await w.click('.cm-content');
  await w.keyboard.press('Control+A');
  await w.keyboard.insertText('void setup() {\n  pinmode(13, OUTPUT)\n  delay(5);\n}\nvoid loop() {\n}\n');
  await w.evaluate(() => (document.querySelector('#c-out').className = ''));
  await w.click('#c-verify');
  await w.waitForSelector('[data-fix]', { timeout: 120000 });
  await shot(w, '4b-erreurs');
  for (let i = 0; i < 3 && (await w.locator('[data-fix]').count()); i++) {
    await w.evaluate(() => (document.querySelector('#c-out').className = ''));
    await w.locator('[data-fix]').first().click();
    await w.waitForFunction(() => document.querySelector('#c-out').className && !document.body.classList.contains('busy'), null, { timeout: 120000 });
  }
  ok('erreurs réparées', (await w.getAttribute('#c-out', 'class')) === 'good', await w.innerText('.cm-content'));
  await w.click('#r-tools');
  await w.click('[data-t=examples]');
  await w.waitForSelector('#x-list [data-id]', { timeout: 60000 });
  const groups = await w.locator('#x-list summary').allInnerTexts();
  ok('exemples', groups.length > 8 && groups.some((g) => /^Servo/.test(g)), groups.length);
  await shot(w, '4c-exemples');
  await w.keyboard.press('Escape');
  ok('fichiers hors ligne livrés', await w.evaluate(() => window.studio.call('offline')));
  await app.close();
}
{
  // a project file double-clicked
  const f = path.join(out, 'Ma lampe.blocs');
  fs.writeFileSync(f, JSON.stringify({ version: 1, workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'arduino_setup_loop', x: 40, y: 40 }] } }, circuit: { board: 'uno', parts: [], wires: [] } }));
  const { app, w } = await open([f]);
  await w.waitForTimeout(6000);
  ok('double-clic sur un projet', /^Ma_lampe/.test(await w.title()), await w.title());
  await shot(w, '5-double-clic');
  await app.close();
}
console.log(bad ? bad + ' problème(s)' : 'tout va bien');
process.exit(bad ? 1 : 0);
