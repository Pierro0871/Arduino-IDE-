import { crc32, deflateRawSync, inflateRawSync } from 'zlib';
// Small .zip files: a project to send to Arduino Cloud, or taken back from it.

const MAX = 64 << 20;
export interface ZipFile { name: string; size: number; read(): Buffer }
/** What a .zip holds. The names are those of the file: check them before writing anything on the disk. */
export function readZip(b: Buffer): ZipFile[] {
  let end = b.length - 22;
  while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('ce fichier .zip est abîmé');
  const list: ZipFile[] = [];
  for (let k = b.readUInt16LE(end + 10), p = b.readUInt32LE(end + 16); k > 0; k--) {
    if (p + 46 > b.length || b.readUInt32LE(p) !== 0x02014b50) throw new Error('ce fichier .zip est abîmé');
    const how = b.readUInt16LE(p + 10), crc = b.readUInt32LE(p + 16), packed = b.readUInt32LE(p + 20), size = b.readUInt32LE(p + 24), n = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + n).replace(/\\/g, '/');
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    if (!name.endsWith('/')) list.push({ name, size, read() {
      if (size > MAX) throw new Error(`${name} est trop gros`);
      const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(from, from + packed);
      const out = how === 0 ? Buffer.from(raw) : how === 8 ? inflateRawSync(raw, { maxOutputLength: Math.max(size, 1) }) : undefined;
      if (!out || out.length !== size || crc32(out) !== crc) throw new Error(`${name} est abîmé dans ce fichier .zip`);
      return out;
    } });
  }
  return list;
}
export function writeZip(files: [string, Buffer][]): Buffer {
  const parts: Buffer[] = [], index: Buffer[] = [];
  let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name, 'utf8'), z = deflateRawSync(data), h = Buffer.alloc(26);
    // version, names in UTF-8, deflate, no hour, 1st January 1980
    h.writeUInt16LE(20, 0), h.writeUInt16LE(0x800, 2), h.writeUInt16LE(8, 4), h.writeUInt16LE(0x21, 8), h.writeUInt32LE(crc32(data), 10), h.writeUInt32LE(z.length, 14), h.writeUInt32LE(data.length, 18), h.writeUInt16LE(n.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), h, n, z);
    index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, tail, n);
    at += 30 + n.length + z.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0), end.writeUInt16LE(files.length, 8), end.writeUInt16LE(files.length, 10), end.writeUInt32LE(dir.length, 12), end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
/** The project a .zip holds: the folder of its .ino, with the files beside it. Undefined: it is a library, or something else. */
export function sketchIn(l: ZipFile[]): { name: string; main: string; files: ZipFile[] } | undefined {
  if (l.some((f) => /(^|\/)library\.properties$/.test(f.name))) return undefined;
  const inos = l.filter((f) => /\.ino$/i.test(f.name) && !/(^|\/)(__MACOSX|examples)\//.test(f.name)).sort((a, b) => a.name.split('/').length - b.name.split('/').length);
  if (!inos.length) return undefined;
  const base = (n: string) => n.split('/').pop()!, dir = (n: string) => n.slice(0, n.length - base(n).length), at = dir(inos[0].name), folder = at.split('/').filter(Boolean).pop();
  const files = l.filter((f) => dir(f.name) === at), main = files.find((f) => base(f.name) === folder + '.ino') ?? inos[0];
  return { name: folder ?? base(main.name).slice(0, -4), main: base(main.name), files };
}
