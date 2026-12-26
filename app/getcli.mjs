// arduino-cli for Windows, next to the app (a separate free program, GPL 3): downloaded once, checked.
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const VERSION = '1.6.1', SHA = 'af2575009a30a0e7963985322857c8ec2439f8ed026c06f293219ee314f99d87';
const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), 'bin');
if (!fs.existsSync(path.join(bin, 'arduino-cli.exe'))) {
  fs.mkdirSync(bin, { recursive: true });
  const r = await fetch(`https://downloads.arduino.cc/arduino-cli/arduino-cli_${VERSION}_Windows_64bit.zip`);
  if (!r.ok) throw new Error('arduino-cli : ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (crypto.createHash('sha256').update(b).digest('hex') !== SHA) throw new Error('arduino-cli : le fichier reçu n’est pas le bon');
  fs.writeFileSync(path.join(bin, 'a.zip'), b);
  execFileSync(process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar', ['-xf', 'a.zip'], { cwd: bin }); // the tar of Windows reads zip files
  fs.rmSync(path.join(bin, 'a.zip'));
  fs.renameSync(path.join(bin, 'LICENSE.txt'), path.join(bin, 'arduino-cli LICENCE (GPL 3).txt'));
  fs.writeFileSync(path.join(bin, 'arduino-cli SOURCE.txt'), `arduino-cli ${VERSION}, programme libre d'Arduino (GPL 3).\r\nSon code source : https://github.com/arduino/arduino-cli/tree/v${VERSION}\r\n`);
}
console.log('arduino-cli ok');
