import * as esbuild from 'esbuild';
import fs from 'fs';
import { generated } from './webview/fxlist.mjs';

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('webview/fxgen.ts', generated()); // the screen effects: C++ and preview from the same text
await esbuild.build({
  entryPoints: ['src/extension.ts'], bundle: true, platform: 'node', format: 'cjs',
  target: 'node16', external: ['vscode'], outfile: 'dist/extension.js', minify: true,
});
await esbuild.build({
  entryPoints: ['webview/main.ts'], bundle: true, platform: 'browser', format: 'iife',
  target: 'es2020', outfile: 'dist/webview.js', minify: true, legalComments: 'linked',
});
fs.writeFileSync('dist/webview.css', fs.readFileSync('webview/style.css', 'utf8') + fs.readFileSync('webview/ui.css', 'utf8') + fs.readFileSync('webview/send.css', 'utf8') + fs.readFileSync('webview/glass.css', 'utf8') + fs.readFileSync('webview/motion.css', 'utf8'));
// Blockly's pictures (zoom buttons, bin, cursors): inside the extension, the IDE has no Internet for them
fs.mkdirSync('dist/media', { recursive: true });
for (const f of fs.readdirSync('node_modules/blockly/media')) if (/\.(png|svg|gif|cur)$/.test(f)) fs.copyFileSync('node_modules/blockly/media/' + f, 'dist/media/' + f);
// pictures of the examples, on the home page
fs.cpSync('webview/pics', 'dist/media/ex', { recursive: true });
console.log('build ok');
