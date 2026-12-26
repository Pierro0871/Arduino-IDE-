/* The files kept in the memory of an ESP32 (LittleFS or SPIFFS), and the « data » folder of the project that holds the same ones. */
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface Zone { label: string; type: number; sub: number; at: number; size: number }
/** The table of the memory of the board, written at 0x8000. */
export function readZones(b: Buffer): Zone[] {
  const l: Zone[] = [];
  for (let i = 0; i + 32 <= b.length && b[i] === 0xaa && b[i + 1] === 0x50; i += 32)
    l.push({ type: b[i + 2], sub: b[i + 3], at: b.readUInt32LE(i + 4), size: b.readUInt32LE(i + 8), label: b.subarray(i + 12, i + 28).toString('latin1').replace(/\0.*$/s, '') });
  return l;
}
export const TABLE_AT = 0x8000, TABLE_SIZE = 0xc00;
/** Where the files are, or why there is no place for them. */
export function filesZone(l: Zone[]): Zone | string {
  if (!l.length) return 'Cette carte n’a pas encore de programme : envoies-en un d’abord, il range la mémoire.';
  const z = l.find((x) => x.type === 1 && (x.sub === 0x82 || x.sub === 0x83));
  if (z) return z;
  return l.some((x) => x.type === 1 && x.sub === 0x81)
    ? 'Sur cette carte, la place des fichiers est au format FATFS. Dans Outils, « Options de la carte », choisis un « Partage de la mémoire » avec SPIFFS, puis renvoie ton programme.'
    : 'Cette carte ne garde pas de place pour des fichiers. Dans Outils, « Options de la carte », choisis un « Partage de la mémoire » avec SPIFFS, puis renvoie ton programme.';
}
export type Kind = 'littlefs' | 'spiffs';
/** What the start of the place says: a format, nothing yet, or something unknown (perhaps SPIFFS, which has no mark). */
export function kindOf(b: Buffer): Kind | 'empty' | '' {
  if (b.subarray(0, 8192).every((x) => x === 255)) return 'empty';
  return [0, 4096].some((k) => b.subarray(k + 8, k + 16).toString('latin1') === 'littlefs') ? 'littlefs' : '';
}
/** The format that the program opens: without a word about it, LittleFS (the one of today). */
export const wantedKind = (code: string): Kind => (/\bSPIFFS\s*\.\s*(begin|open|exists)|#include\s*[<"]SPIFFS\.h/.test(code) && !/\bLittleFS\s*\./.test(code) ? 'spiffs' : 'littlefs');

const hash = (b: Buffer) => createHash('sha1').update(b).digest('hex').slice(0, 16);
export interface Found { [name: string]: { size: number; hash: string } }
export function filesIn(dir: string, under = ''): Found {
  const o: Found = {};
  if (!fs.existsSync(path.join(dir, under))) return o;
  for (const e of fs.readdirSync(path.join(dir, under), { withFileTypes: true })) {
    const n = under ? under + '/' + e.name : e.name;
    if (e.isDirectory()) Object.assign(o, filesIn(dir, n));
    else if (e.isFile() && !e.name.startsWith('.')) { const b = fs.readFileSync(path.join(dir, n)); o[n] = { size: b.length, hash: hash(b) }; }
  }
  return o;
}
export interface Line { name: string; size: number; state: 'same' | 'new' | 'changed' | 'gone' | 'unknown' }
/** The files of the project beside the ones known to be in the board. */
export function compare(mine: Found, board: Found | undefined): Line[] {
  const l: Line[] = Object.entries(mine).map(([name, f]) => ({ name, size: f.size, state: !board ? 'unknown' : !board[name] ? 'new' : board[name].hash === f.hash ? 'same' : 'changed' }));
  for (const [name, f] of Object.entries(board ?? {})) if (!mine[name]) l.push({ name, size: f.size, state: 'gone' });
  return l.sort((a, b) => a.name.localeCompare(b.name));
}
/** After a reading: the files of the board that the project never had come into it. Those taken away on purpose stay away. */
export function takeIn(data: string, read: string, before: Found | undefined): string[] {
  const mine = filesIn(data), now = filesIn(read), got: string[] = [];
  for (const n of Object.keys(now)) if (!mine[n] && !before?.[n]) {
    fs.mkdirSync(path.dirname(path.join(data, n)), { recursive: true });
    fs.copyFileSync(path.join(read, n), path.join(data, n));
    got.push(n);
  }
  return got;
}
/** A name that both formats and the page of a browser accept. */
export const niceName = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').replace(/^\.+/, '').slice(-28) || 'fichier';
/** Room taken: LittleFS counts in blocks of 4 KB (small files share the block of their folder), with 2 blocks for itself. */
export const taken = (f: Found) => 8192 + Object.values(f).reduce((a, x) => a + (x.size <= 512 ? 600 : Math.ceil((x.size + 64) / 4096) * 4096), 0);
