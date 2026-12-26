/* Compiled programs kept or given: what a .bin or a .hex is for. */
/** The chip number written in the head of an ESP32 program. */
const CHIPS: Record<number, string> = { 0: 'esp32', 2: 'esp32s2', 5: 'esp32c3', 9: 'esp32s3', 12: 'esp32c2', 13: 'esp32c6', 16: 'esp32h2', 18: 'esp32p4', 23: 'esp32c5' };
export interface Bin { kind: 'hex' | 'full' | 'app' | 'esp8266' | 'unknown'; chip?: string }
export function whatIs(name: string, b: Buffer): Bin {
  if (/\.hex$/i.test(name)) return { kind: /^:[0-9A-Fa-f]{10,}/.test(b.subarray(0, 60).toString('latin1')) ? 'hex' : 'unknown' };
  const head = (at: number) => (b.length > at + 16 && b[at] === 0xe9 ? CHIPS[b.readUInt16LE(at + 12)] : undefined);
  // the table of the memory, always at the same place: the file holds everything
  if (b.length > 0x10000 && b[0x8000] === 0xaa && b[0x8001] === 0x50) return { kind: 'full', chip: head(0x10000) ?? head(0) ?? head(0x1000) };
  if (b[0] !== 0xe9) return { kind: 'unknown' };
  // the ESP32 writes its own mark 32 bytes further, the ESP8266 does not
  return b.length > 0x24 && b.readUInt32LE(0x20) === 0xabcd5432 ? { kind: 'app', chip: head(0) } : { kind: 'esp8266', chip: 'esp8266' };
}
/** Why this file cannot go on this board, or ''. */
export function notFor(bin: Bin, fqbn: string): string {
  const [maker, , board] = fqbn.split(':');
  if (bin.kind === 'unknown') return 'Ce fichier n’est pas un programme pour une carte.';
  if (bin.kind === 'hex') return maker === 'arduino' ? '' : 'Un fichier .hex est pour une carte Uno, Nano ou Mega. Choisis cette carte dans la page Code.';
  if (maker !== 'esp32' && maker !== 'esp8266') return 'Ce fichier .bin est pour un ESP. Choisis cette carte dans la page Code.';
  if (bin.kind === 'esp8266') return maker === 'esp8266' ? '' : 'Ce programme est pour un ESP8266.';
  if (maker === 'esp8266') return 'Ce programme est pour un ESP32, pas pour un ESP8266.';
  const want = /^esp32(s2|s3|c2|c3|c5|c6|h2|p4)?$/.test(board) ? board : undefined;
  return bin.chip && want && bin.chip !== want ? `Ce programme est pour ${bin.chip.toUpperCase()}, ta carte est ${want.toUpperCase()}.` : '';
}
