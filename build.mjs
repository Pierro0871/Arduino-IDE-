import * as esbuild from 'esbuild';
import fs from 'fs';

fs.mkdirSync('dist', { recursive: true });
await esbuild.build({
  entryPoints: ['src/extension.ts'], bundle: true, platform: 'node', format: 'cjs',
  target: 'node16', external: ['vscode'], outfile: 'dist/extension.js', minify: true,
});
await esbuild.build({
  entryPoints: ['webview/main.ts'], bundle: true, platform: 'browser', format: 'iife',
  target: 'es2020', outfile: 'dist/webview.js', minify: true, legalComments: 'linked',
});
fs.copyFileSync('webview/style.css', 'dist/webview.css');
console.log('build ok');
