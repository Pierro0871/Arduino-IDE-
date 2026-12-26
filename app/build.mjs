// Builds the app: the window, the main process, and a copy of the extension (built first, at the root).
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(here, ...p), root = path.dirname(here);
const common = { bundle: true, minify: true, logLevel: 'warning' };
await Promise.all([
  esbuild.build({ ...common, entryPoints: [at('src/main.ts')], platform: 'node', format: 'cjs', target: 'node22', external: ['electron'], outfile: at('out/main.js') }),
  esbuild.build({ ...common, entryPoints: [at('src/preload.ts')], platform: 'node', format: 'cjs', external: ['electron'], outfile: at('out/preload.js') }),
  esbuild.build({ ...common, entryPoints: [at('ui/shell.ts')], platform: 'browser', format: 'iife', target: 'es2022', outfile: at('out/ui/shell.js') }),
]);
for (const f of ['index.html', 'icon.png']) if (fs.existsSync(at('ui', f))) fs.copyFileSync(at('ui', f), at('out/ui', f));
fs.writeFileSync(at('out/ui/shell.css'), fs.readFileSync(at('ui/shell.css'), 'utf8') + fs.readFileSync(at('../webview/send.css'), 'utf8') + fs.readFileSync(at('../webview/motion.css'), 'utf8'));
// the letters of the code: the licence goes with them
fs.mkdirSync(at('out/ui/fonts'), { recursive: true });
let faces = '';
for (const [pack, name] of [['jetbrains-mono', 'JetBrains Mono'], ['fira-code', 'Fira Code'], ['cascadia-code', 'Cascadia Code App'], ['source-code-pro', 'Source Code Pro'], ['atkinson-hyperlegible-mono', 'Atkinson Hyperlegible Mono']]) {
  const from = at('node_modules/@fontsource', pack);
  for (const w of [400, 700]) fs.copyFileSync(path.join(from, `files/${pack}-latin-${w}-normal.woff2`), at(`out/ui/fonts/${pack}-${w}.woff2`)), (faces += `@font-face { font-family: '${name}'; font-weight: ${w}; font-display: swap; src: url(fonts/${pack}-${w}.woff2) format('woff2'); }\n`);
  fs.copyFileSync(path.join(from, 'LICENSE'), at(`out/ui/fonts/${pack}-LICENSE.txt`));
}
fs.appendFileSync(at('out/ui/shell.css'), faces);
fs.rmSync(at('ext'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'dist'), at('ext/dist'), { recursive: true });
fs.copyFileSync(path.join(root, 'package.json'), at('ext/package.json'));
// one version for both
const v = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version, own = JSON.parse(fs.readFileSync(at('package.json'), 'utf8'));
if (own.version !== v) fs.writeFileSync(at('package.json'), JSON.stringify({ ...own, version: v }, null, 2) + '\n');
console.log('app ok', v);
