/* « Écran plus fluide »: for each slow block, why it is slow, and when it is safe, a repair in one click. */
import * as Blockly from 'blockly/core';

type B = Blockly.Block;
export interface Tip { say: string; fix?: { label: string; run: () => void } }
const CLEAR = /^comp_(screen|tft|lcd|oled)_clear$/;
/** These blocks write over their own old text: no need to empty the screen before. */
const OWN = /^comp_(scr_(value|align|title|react|blink|marquee|chart|log|read)|lcd_(bar|center|print|scroll)|(oled|tft)_bar)$/;
const DRAWS = /^(comp_(scr|lcd|oled|tft)_|photo_show)/;
const SLOW: [RegExp, string, number][] = [
  [/^(net_(weather|get|json|time)|web_get)/, 'Demander à Internet prend jusqu’à une seconde : une fois par minute suffit.', 60000],
  [/^comp_dht$/, 'Ce capteur est lent : une mesure toutes les 2 secondes suffit.', 2000],
  [/^comp_distance$/, 'Le capteur attend l’écho : jusqu’à 30 ms par mesure. Mesure moins souvent.', 200],
  [/^comp_(temp|hx711|bmp\w*|mpu)$/, 'Lire ce capteur prend du temps : quelques fois par seconde suffisent.', 250],
];
/** These wait for something outside the chip: as long on every board. */
export const slowSensor = (b: B) => [b, ...within(b)].some((x) => SLOW.some(([re]) => re.test(x.type)) || /^comp_tone$|melod/.test(x.type));
/** About how long the same work takes on an ESP32, in cycles of the simulated chip (16 MHz). `bus` was spent sending. */
export function espTime(calc: number, bus: number, tft: { fast?: boolean; tftSlow?: boolean; tftChip?: string } | null, chip: string): number {
  const faster = chip === '8266' ? 9 : chip === 'c3' ? 14 : 25;
  if (!tft) return calc / faster + bus; // the I2C bus has the same speed everywhere
  const bytes = bus / (tft.tftSlow ? 64 : 16), micros = tft.tftSlow ? 5 : tft.fast ? (tft.tftChip === 'st7735' ? 0.45 : 0.25) : 2; // whole lines at 20 or 40 MHz, or one byte after the other
  return calc / faster + bytes * micros * 16;
}
const chain = (b: B | null) => { const l: B[] = []; for (; b; b = b.getNextBlock()) l.push(b); return l; };
/** The blocks inside this one (not those that follow it). */
const within = (b: B) => b.inputList.flatMap((i) => i.connection?.targetBlock()?.getDescendants(false) ?? []);
const steady = (b: B) => !within(b).some((x) => (x.previousConnection || !/^(text|math_number|tft_color|texte_symbole|text_join)$/.test(x.type)));

export function tipOf(b: B): Tip | null {
  const ws = b.workspace, prog = ws.getBlocksByType('arduino_programme', false)[0], loop = chain(prog?.getInputTargetBlock('LOOP') ?? null).filter((x) => x.isEnabled()), here = loop.includes(b), type = b.type;
  const toStart = (b: B) => {
    const first = prog!.getInput('SETUP')!.connection!, last = chain(prog!.getInputTargetBlock('SETUP')).at(-1);
    b.unplug(true);
    (last ? last.nextConnection! : first).connect(b.previousConnection!);
  };
  const clears = loop.filter((x) => CLEAR.test(x.type)), part = b.getFieldValue('PART');
  // « effacer » in the loop: the whole page is made again at each turn
  const c = CLEAR.test(type) ? b : here && DRAWS.test(type) && clears.length === 1 && clears[0].getFieldValue('PART') === part ? clears[0] : null;
  if (c) {
    const others = loop.filter((x) => x !== c && DRAWS.test(x.type) && x.getFieldValue('PART') === part), once = loop.includes(c) && clears.length === 1 && others.length > 0 && others.every((x) => OWN.test(x.type));
    if (once) return { say: 'Toute la page est effacée puis redessinée à chaque tour. Ces blocs effacent déjà leur ligne : une fois suffit.', fix: { label: 'Effacer une seule fois', run: () => toStart(c) } };
    if (c === b) return { say: 'Effacer tout l’écran est long : fais-le seulement en changeant de page.' };
  }
  if (type === 'comp_scr_qr') return { say: 'Le code QR se calcule une fois : mets-le hors de la boucle s’il ne change pas.', ...(here && !clears.length && steady(b) ? { fix: { label: 'Dessiner une seule fois', run: () => toStart(b) } } : {}) };
  // what never changes needs to be drawn only once, if nothing empties the screen and nothing is drawn under it later
  if (here && DRAWS.test(type) && !clears.length && steady(b) && !/_(marquee|scroll|film|pages|transition|chart|blink|menu|fx|anim|log|splash|message)/.test(type)) return { say: 'Ceci ne change jamais, et c’est redessiné à chaque tour.', fix: { label: 'Dessiner une seule fois', run: () => toStart(b) } };
  for (const [re, say, ms] of SLOW) if ([b, ...within(b)].some((x) => re.test(x.type) && x.outputConnection)) {
    return { say, ...(here && !/^controls_/.test(b.type) ? { fix: { label: ms >= 60000 ? 'Toutes les minutes' : ms >= 1000 ? 'Toutes les 2 secondes' : `Toutes les ${ms} ms`, run: () => {
      const at = prog!.getRelativeToSurfaceXY(), size = (prog as Blockly.BlockSvg).getHeightWidth?.() ?? { width: 300 }, box = Blockly.serialization.blocks.append({ type: 'event_every', x: at.x + size.width + 60, y: at.y, inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: ms } } } } } as any, ws, { recordUndo: true });
      b.unplug(true);
      box.getInput('DO')!.connection!.connect(b.previousConnection!);
    } } } : {}) };
  }
  if (/^fx_|_fx/.test(type)) return { say: 'Un effet plein écran coûte cher : prends des pixels plus gros, ou une bande.' };
  if (type === 'photo_show' || /_draw$/.test(type)) return { say: 'Une grande image est longue à envoyer : montre-la une fois, ou prends-la plus petite.' };
  if (/_(rect|circle)$/.test(type) && b.getFieldValue('MODE') !== '0') return { say: 'Remplir une grande forme prend du temps : dessine-la plus petite, ou seulement quand elle change.' };
  if (/^comp_tone$|melod/.test(type)) return { say: 'La note bloque le programme pendant sa durée.' };
  if (type === 'comp_tft_text' || type === 'comp_scr_font') return { say: 'Les grandes lettres ont beaucoup de points : une taille en dessous s’affiche bien plus vite.' };
  return null;
}
