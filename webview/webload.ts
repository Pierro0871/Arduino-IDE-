/* What the web page asks of the board: its weight, the memory while it runs, the room of the program. All of it is an
 * estimate made before sending; the limits keep a margin so that the board does not restart when a phone opens the page. */
import { board, chip } from './boards';
import { WebPage, pageHtml } from './webpage';
import { estimateEsp, espPartition, espRam } from './espsize';

type Kind = 'esp32' | 's3' | 'c3' | '8266';
/** wifi: what the Wi-Fi takes once started ; keep: the memory to leave free ; items, days: prudent maximums. */
const BOARD: Record<Kind, { cores: number; mhz: number; wifi: number; keep: number; items: number; days: number }> = {
  esp32: { cores: 2, mhz: 240, wifi: 55000, keep: 50000, items: 100, days: 20 },
  s3: { cores: 2, mhz: 240, wifi: 55000, keep: 50000, items: 100, days: 20 },
  c3: { cores: 1, mhz: 160, wifi: 55000, keep: 50000, items: 80, days: 12 },
  '8266': { cores: 1, mhz: 80, wifi: 6000, keep: 18000, items: 40, days: 6 },
};
const me = () => BOARD[(chip() || 'esp32') as Kind];
const ITEM = 48, DAY = 776, DAY_SEND = 1400; // bytes: a value and its name ; the numbers of 24 hours ; the text sent to the phone
const bytes = (s: string) => new TextEncoder().encode(s).length;
export const isDay = (i: { kind: string; day?: boolean }) => i.kind === 'chart' && !!i.day;

export interface WebLoad {
  page: number; seconds: number;           // the weight of the page and the time to open it, on an ordinary Wi-Fi
  flash: number; flashMax: number;         // the whole program with this page
  ram: number; ramMax: number;             // at work, page open ; the most to be safe
  items: number; itemsMax: number; days: number; daysMax: number;
  fits: boolean;                           // false: the board could not hold it
}
/** `code`: the program as it is now, `before`: the page it holds. */
export function webLoad(p: WebPage, code: string, before: WebPage): WebLoad {
  const b = me(), old = chip() === '8266', page = bytes(pageHtml(p)), has = /#include <(ESP8266)?WebServer\.h>/.test(code);
  const with_ = has ? code : code + (old ? '\n#include <ESP8266WebServer.h>\n' : `${/#include <WiFi\.h>/.test(code) ? '' : '\n#include <WiFi.h>'}\n#include <WebServer.h>\n`);
  const e = estimateEsp(with_), days = p.items.filter(isDay).length;
  const flash = e.flash + page - (has ? bytes(pageHtml(before)) : 0);
  const ram = e.ram + b.wifi + p.items.length * ITEM + (days ? days * DAY + DAY_SEND : 0), ramMax = espRam() - b.keep;
  const flashMax = espPartition(with_, flash).max;
  return { page, seconds: 0.1 + page / (old ? 150000 : 400000), flash, flashMax, ram, ramMax, items: p.items.length, itemsMax: b.items, days, daysMax: b.days, fits: flash <= flashMax * 0.98 && ram <= ramMax };
}
/** Why one more item (or one more curve of 24 hours) is too much; empty when there is room. */
export function noRoom(l: WebLoad, day = false): string {
  if (l.flash > l.flashMax * 0.97) return 'Le programme remplit déjà la carte.';
  if (l.ram + (day ? DAY + (l.days ? 0 : DAY_SEND) : ITEM) > l.ramMax) return 'La mémoire de la carte est pleine : elle redémarrerait.';
  if (day ? l.days >= l.daysMax : l.items >= l.itemsMax) return day ? 'Maximum atteint : pas plus de courbes sur 24 heures sur cette carte.' : 'Maximum conseillé atteint : avec plus d’éléments, la page deviendrait lente.';
  return '';
}
export const boardFacts = () => ({ ...me(), ram: Math.round(espRam() / 1024), psram: board.id === 's3n16r8' });
/** What this board cannot do with a web page: [what, why]. */
export function webLimits(): [string, string][] {
  const b = me();
  return [
    ['Photos, vidéos et sons dans la page', 'La page est rangée dans la carte avec le programme, où la place est comptée.'],
    ['Beaucoup de téléphones à la fois', 'La carte répond à un seul téléphone à la fois. Quand elle crée son propre Wi-Fi, elle en accepte 4 au plus.'],
    ['Wi-Fi 5 GHz', 'La puce ne connaît que le Wi-Fi 2,4 GHz : vérifie que ta box l’émet.'],
    ['Page chiffrée (https)', 'Elle n’est pas prévue ici : garde la page chez toi, sans information secrète.'],
    ...(b.cores === 1 ? [['Page rapide pendant un gros travail', 'Un seul cœur fait tout : un écran couleur animé ou de longs calculs ralentissent la page.'] as [string, string]] : []),
    ...(chip() === '8266' ? [['Une très grande page', 'Cette puce a 4 fois moins de mémoire qu’un ESP32. Pour une grande page, prends un ESP32.'] as [string, string]] : []),
  ];
}
