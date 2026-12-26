/* « Options de la carte »: the Tools menu of the Arduino IDE, in French, with the values that suit the board plugged in. */
export interface Opt { id: string; label: string; help: string; values: { v: string; label: string }[]; now: string; dflt: string; advised?: string; why?: string; rare: boolean }
/** What the board said of itself (esptool) or what its USB shows. */
export interface Seen { chip?: string; flash?: number; psram?: number; usb?: boolean }

export const baseOf = (fqbn: string) => fqbn.split(':').slice(0, 3).join(':');
export const optsOf = (fqbn: string): Record<string, string> => Object.fromEntries((fqbn.split(':')[3] ?? '').split(',').filter((x) => /^[\w.-]+=[\w.-]+$/.test(x)).map((x) => x.split('=') as [string, string]));
export const withOpts = (base: string, o: Record<string, string>) => {
  const l = Object.entries(o).filter(([k, v]) => /^[\w.-]+$/.test(k) && /^[\w.-]+$/.test(v));
  return baseOf(base) + (l.length ? ':' + l.map(([k, v]) => `${k}=${v}`).join(',') : '');
};

const NAMES: Record<string, [string, string]> = {
  cpu: ['Processeur', 'Sur une Nano, si l’envoi échoue toujours, essaie « ancien chargeur » : beaucoup de copies l’ont.'],
  CDCOnBoot: ['Moniteur série par le câble USB', 'À activer si la carte est branchée par sa propre prise USB (C3 SuperMini, prise « USB » des S3). Sinon le moniteur reste vide.'],
  USBMode: ['Rôle de la prise USB', 'Garde « moniteur et débogueur », sauf pour faire un clavier ou une souris.'],
  FlashSize: ['Mémoire de la carte', 'La taille écrite sur la puce. Trop grande, la carte redémarre sans arrêt.'],
  PartitionScheme: ['Partage de la mémoire', 'La place du programme et celle des fichiers. À changer si le programme est « trop gros ».'],
  PSRAM: ['Mémoire en plus (PSRAM)', 'Une puce de mémoire présente sur certaines cartes, utile pour les grands écrans.'],
  UploadSpeed: ['Vitesse d’envoi', 'Si l’envoi s’arrête en route, essaie 115200.'],
  baud: ['Vitesse d’envoi', 'Si l’envoi s’arrête en route, essaie 115200.'],
  FlashMode: ['Lecture de la mémoire', 'Si la carte redémarre sans arrêt après l’envoi, essaie DIO.'],
  CPUFreq: ['Vitesse du processeur', 'Moins vite, la carte consomme et chauffe moins.'], xtal: ['Vitesse du processeur', ''],
  EraseFlash: ['Tout effacer avant l’envoi', 'Efface aussi les réglages gardés par la carte (mot de passe Wi-Fi, scores).'], wipe: ['Effacer avant l’envoi', ''],
  DebugLevel: ['Messages de la carte', 'Les messages internes de l’ESP32 dans le moniteur série.'], dbg: ['Port des messages internes', ''], lvl: ['Messages internes', ''],
  FlashFreq: ['Vitesse de la mémoire', ''], LoopCore: ['Cœur du programme', ''], EventsCore: ['Cœur du Wi-Fi et des événements', ''], JTAGAdapter: ['Sonde de débogage', 'Le débogueur de Arduino IDE ++ n’en a pas besoin.'],
  UploadMode: ['Chemin de l’envoi', ''], MSCOnBoot: ['Clé USB au démarrage', ''], DFUOnBoot: ['Mode DFU au démarrage', ''], ZigbeeMode: ['Zigbee', ''], eesz: ['Partage de la mémoire', 'La place des fichiers et celle de l’envoi par Wi-Fi.'],
};
const FIRST = ['cpu', 'CDCOnBoot', 'FlashSize', 'PartitionScheme', 'PSRAM', 'UploadSpeed', 'baud', 'eesz', 'FlashMode', 'USBMode', 'CPUFreq', 'xtal', 'EraseFlash', 'wipe'];
const mo = (s: string) => s.replace('.', ',').replace(/MB$/, ' Mo').replace(/KB$/, ' Ko');
export function valueName(id: string, v: string, label: string): string {
  if (id === 'PartitionScheme') {
    const m = /\(([\d.]+[MK]B) APP(?: with OTA)?(?: x2)?(?:\/([\d.]+[MK]B))?/i.exec(label);
    if (m) return `Programme ${mo(m[1])}${m[2] ? `, fichiers ${mo(m[2])}` : ''}${/no.?ota/i.test(label + v) || v === 'huge_app' ? ', sans envoi par Wi-Fi' : ''}${/^(\d+)M\b/.test(label) ? ` (carte de ${/^(\d+)M/.exec(label)![1]} Mo)` : ''}${/ffat|fatfs/i.test(v + label) ? ' (FAT)' : ''}`;
    return label;
  }
  if (id === 'cpu') return label.replace(/\(Old Bootloader\)/i, ': ancien chargeur');
  if (id === 'USBMode') return v === 'hwcdc' ? 'Moniteur et débogueur' : 'Clavier, souris, clé (USB-OTG)';
  if (id === 'FlashSize') return mo(label.split(' ')[0]);
  if (id === 'PSRAM') return v === 'opi' ? 'Oui, OPI (8 Mo et plus)' : v === 'enabled' ? (/QSPI/.test(label) ? 'Oui, QSPI (2 Mo)' : 'Oui') : 'Non';
  return /^(disabled|none|no)$/i.test(label) ? 'Non' : /^(enabled|yes)$/i.test(label) ? 'Oui' : label.replace(/^Core (\d)$/, 'Cœur $1').replace(/MHz/, ' MHz');
}

/** The values that suit this board, with the reason. */
export function advice(base: string, seen: Seen = {}): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {}, chip = base.split(':')[2];
  if (!base.startsWith('esp32:')) return out;
  if (seen.usb) out.CDCOnBoot = ['cdc', 'ta carte est branchée par sa propre prise USB'];
  else if (seen.usb === undefined && chip === 'esp32c3') out.CDCOnBoot = ['cdc', 'la C3 SuperMini n’a pas d’autre prise'];
  if (chip === 'esp32c3') out.FlashMode = ['dio', 'marche avec toutes les C3 SuperMini'];
  if (seen.flash) {
    out.FlashSize = [seen.flash + 'M', `lu sur ta carte : ${seen.flash} Mo`];
    const p: Record<number, string> = { 8: 'default_8MB', 16: 'app3M_fat9M_16MB', 32: 'app5M_fat24M_32MB' };
    if (p[seen.flash]) out.PartitionScheme = [p[seen.flash], 'utilise toute la mémoire de ta carte'];
  }
  if (seen.psram) out.PSRAM = [seen.psram >= 8 && chip === 'esp32s3' ? 'opi' : 'enabled', `lu sur ta carte : ${seen.psram} Mo`];
  return out;
}

/** « arduino-cli board details --json » → the options, the useful ones first. An option of the program that no longer exists is dropped. */
export function parseOptions(json: string, fqbn: string, seen?: Seen): Opt[] {
  const now = optsOf(fqbn), tips = advice(baseOf(fqbn), seen);
  return (JSON.parse(json).config_options ?? []).map((o: any): Opt => {
    const id = o.option, values = o.values.map((x: any) => ({ v: x.value, label: valueName(id, x.value, x.value_label ?? x.value) })), has = (v?: string) => !!v && values.some((x: any) => x.v === v);
    const dflt = o.values.find((x: any) => x.selected)?.value ?? o.values[0]?.value ?? '', tip = has(tips[id]?.[0]) ? tips[id] : undefined;
    return { id, label: NAMES[id]?.[0] ?? o.option_label ?? id, help: NAMES[id]?.[1] ?? '', values, dflt, now: has(now[id]) ? now[id] : dflt, ...(tip ? { advised: tip[0], why: tip[1] } : {}), rare: !FIRST.includes(id) };
  }).sort((a: Opt, b: Opt) => (FIRST.indexOf(a.id) + 1 || 99) - (FIRST.indexOf(b.id) + 1 || 99));
}

/** What esptool says of a board (« flash-id »). */
export function readBoard(text: string): Seen {
  const mb = (r: RegExp) => { const m = r.exec(text); return m ? Number(m[1]) : undefined; };
  const chip = /(?:Chip is|Chip type:|Detecting chip type\.*)\s*(ESP(?:32|8266)(?:-?[SCHP]\d+)?)/i.exec(text)?.[1]?.toLowerCase().replace('-', '');
  return { chip, flash: mb(/Detected flash size: (\d+)MB/i), psram: mb(/Embedded PSRAM (\d+)MB/i) };
}
