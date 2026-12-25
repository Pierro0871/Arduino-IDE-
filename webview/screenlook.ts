/* « Style d'écran » (the same title on all the pages, in one click) and « valeur qui réagit » (thresholds: icon, blinking,
 * colour): the C++ of these two blocks, and the window that puts a style everywhere. */
import * as Blockly from 'blockly/core';
import type { CPart } from './circuit';
import { screenKind, screenGrid, screenViews, paintView, markup, titleShape } from './livescreen';

/* ---------- C++ ---------- */
type Kind = 'lcd' | 'oled' | 'tft';
const cap = (k: Kind) => ({ lcd: 'Lcd', oled: 'Oled', tft: 'Tft' })[k];
/** Negative of a piece of a line, in the memory of the OLED. */
export const OLED_NEGATIVE = `// Négatif d'un morceau de ligne (l de 1 à 8), dans l'image en mémoire
void oledNegatif(int x0, int x1, int l) {
  for (int x = max(0, x0); x <= min(127, x1); x++) if (l >= 1 && l <= OLED_PAGES) oledTampon[(l - 1) * 128 + x] ^= 0xFF;
}`;
export const TFT_ICON = `// Une petite image de 5 × 8 points, chaque point fait t × t pixels
void tftIcone(int i, int x, int y, int t, uint16_t c, uint16_t fond) {
  for (uint8_t j = 0; j < 8; j++)
    for (uint8_t k = 0; k < 5; k++) tftRempli(x + k * t, y + j * t, t, t, (pgm_read_byte(&ECR_ICONES[i][j]) & (1 << (4 - k))) ? c : fond);
}`;
export const TITLE_CODE: Record<Kind, string> = {
  lcd: `// Titre d'une page (style : 0 barre, 1 étiquette, 2 lignes, 3 cadre ; ic : icône, -1 sans)
void ecrTitreLcd(String s, int ic, uint8_t style) {
  int n = min(ecrLong(s) + (ic >= 0 ? 2 : 0), LCD_COLONNES - 2), c0 = style == 1 ? 2 : (LCD_COLONNES - n) / 2 + 1;
  for (int c = 1; c <= LCD_COLONNES; c++) {
    if (c >= c0 && c < c0 + n) continue;
    bool avant = c == c0 - 1, apres = c == c0 + n;
    uint8_t car = style == 0 ? (avant || apres ? ' ' : 255) : style == 1 ? (avant ? '[' : apres ? ']' : ' ') : style == 2 ? (avant || apres ? ' ' : '-') : avant ? 126 : apres ? 127 : ' ';
    lcdCase(car, lcdAdresse(c, 1));
  }
  if (ic >= 0) { ecrIcone(ic, c0, 1); lcdCase(' ', lcdAdresse(c0 + 1, 1)); c0 += 2; n -= 2; }
  lcdEcrire(s.substring(0, n + (int)s.length() - ecrLong(s)), c0, 1);
}`,
  oled: `// Titre d'une page (style : 0 barre, 1 étiquette, 2 lignes, 3 cadre ; ic : icône, -1 sans ; force : 0 normal, 1 gras, 2 grand)
void ecrTitreOled(String s, int ic, uint8_t style, uint8_t force) {
  uint8_t t = force == 2 ? 2 : 1;
  int w = ecrLong(s) * (6 * t + (force == 1 ? 1 : 0)) - 1 + (ic >= 0 ? 7 : 0);
  int x = style == 1 ? 4 : max(0, (128 - w) / 2), x1 = x + w;
  bool cache = oledCache;
  oledCache = true;  // tout se dessine en mémoire, puis se montre d'un coup
  memset(oledTampon, 0, 128 * t);
  if (ic >= 0) {
    for (uint8_t j = 0; j < 8; j++) for (uint8_t k = 0; k < 5; k++) if (pgm_read_byte(&ECR_ICONES[ic][j]) & (1 << (4 - k))) oledPixel(x + k, j + (t - 1) * 4, true);
    x += 7;
  }
  oledTexteXY(s, x, 0, t, force == 1);
  if (ic >= 0) x -= 7;
  for (uint8_t l = 1; l <= t; l++) {
    if (style == 0) oledNegatif(0, 127, l);
    if (style == 1) oledNegatif(x - 3, x1 + 2, l);
  }
  int bas = 8 * t - 1, milieu = 4 * t - 1;
  if (style == 1) { oledLigne(0, bas, 127, bas, true); }
  if (style >= 2) {
    if (x > 4) oledLigne(0, milieu, x - 4, milieu, true);
    if (x1 < 124) oledLigne(x1 + 3, milieu, 127, milieu, true);
  }
  if (style == 3) {
    oledLigne(0, milieu, 0, OLED_HAUTEUR - 1, true);
    oledLigne(127, milieu, 127, OLED_HAUTEUR - 1, true);
    oledLigne(0, OLED_HAUTEUR - 1, 127, OLED_HAUTEUR - 1, true);
  }
  oledCache = cache;
  oledMontrer();
}`,
  tft: `// Titre d'une page (style : 0 barre, 1 étiquette, 2 lignes, 3 cadre ; ic : icône, -1 sans ; force : 2 grand)
void ecrTitreTft(String s, int ic, uint8_t style, uint8_t force, uint16_t c, uint16_t lettres) {
  int t = force == 2 ? (TFT_T == 1 ? 2 : 3) : TFT_T, h = (force == 2 ? 16 : 8) * TFT_T, yt = (h - 8 * t) / 2;
  int w = ecrLong(s) * 6 * t + (ic >= 0 ? 7 * t : 0), x = style == 1 ? 4 * TFT_T : max(0, (TFT_L - w) / 2), x1 = x + w;
  uint16_t fond = style < 2 ? c : 0x0000, encre = style < 2 ? lettres : 0xFFFF;
  int g0 = style == 1 ? x - 3 * TFT_T : 0, g1 = style == 1 ? min(TFT_L, x1 + 3 * TFT_T) : TFT_L;  // la partie en couleur
  if (style < 2) { tftRempli(g0, 0, x - g0, h, fond); tftRempli(x1, 0, g1 - x1, h, fond); }
  if (yt > 0) { tftRempli(x, 0, w, yt, fond); tftRempli(x, h - yt, w, yt, fond); }
  if (ic >= 0) { tftIcone(ic, x, yt, t, encre, fond); tftRempli(x + 5 * t, yt, 2 * t, 8 * t, fond); }
  tftTexte(s, x + (ic >= 0 ? 7 * t : 0), yt, t, encre, fond);
  const int e = TFT_T, b = 3 * TFT_T;  // épaisseur des traits, espace autour du texte
  if (style == 1) tftRempli(0, h - e, TFT_L, e, c);
  if (style >= 2) { tftRempli(0, h / 2 - 1, x - b, e, c); tftRempli(x1 + b, h / 2 - 1, TFT_L - b - x1, e, c); }
  if (style == 3) { tftRempli(0, h / 2, e, TFT_H - h / 2, c); tftRempli(TFT_L - e, h / 2, e, TFT_H - h / 2, c); tftRempli(0, TFT_H - e, TFT_L, e, c); }
}`,
};
export const titleCall = (k: Kind, text: string, ic: string, style: string, force: string, color: string) =>
  k === 'lcd' ? `ecrTitreLcd(${text}, ${ic}, ${style});\n` : k === 'oled' ? `ecrTitreOled(${text}, ${ic}, ${style}, ${force});\n`
    : `ecrTitreTft(${text}, ${ic}, ${style}, ${force}, ${color}, ${DARK.includes(color) ? '0xFFFF' : '0x0000'});\n`;
const DARK = ['0x001F', '0xF800', '0x780F', '0x03E0', '0x4208'];
/** kinds[i] = the screen of the i-th block, choose[i] = the line that chooses it when there are several. */
export function reactCode(kinds: Kind[], choose: string[], margin = false): string {
  const used = (['lcd', 'oled', 'tft'] as const).filter((k) => kinds.includes(k));
  const DRAW: Record<Kind, string> = {
    lcd: `void ecrReaLcd(EcrReagit &d, bool cache) {
  String s = cache ? String("") : d.fx & 2 ? d.s + " !" : d.s;
  int c = d.ic >= 0 ? 3 : 1;
  if (d.ic >= 0) { ecrIcone(d.ic, 1, d.l); lcdCase(' ', lcdAdresse(2, d.l)); }
  for (int i = ecrLong(s); i <= LCD_COLONNES - c; i++) s += ' ';
  lcdEcrire(s, c, d.l);
}`,
    oled: `void ecrReaOled(EcrReagit &d, bool cache) {
  int m = 0;
  bool avant = oledCache;
  oledCache = true;  // en mémoire d'abord : pas de clignotement
  String s = cache ? String("") : d.s;
  int n = min(ecrLong(s), 21), x = m + (d.ic >= 0 ? 8 : 0);
  oledRectangle(m, (d.l - 1) * 8, 128 - 2 * m, 8, 2);
  if (d.ic >= 0) for (uint8_t j = 0; j < 8; j++) for (uint8_t k = 0; k < 5; k++) if (pgm_read_byte(&ECR_ICONES[d.ic][j]) & (1 << (4 - k))) oledPixel(m + k, (d.l - 1) * 8 + j, true);
  bool negatif = (d.fx & 2) && n;
  oledTexteXY(s, x + (negatif ? 2 : 0), (d.l - 1) * 8, 1, false);
  if (negatif) oledNegatif(x, x + n * 6 + 2, d.l);
  oledCache = avant;
  oledMontrer();
}`,
    tft: `void ecrReaTft(EcrReagit &d, bool cache) {
  String s = cache ? String("") : d.s;
  int m = 0, x = m + (d.ic >= 0 ? 8 * TFT_T : 0), y = (d.l - 1) * 8 * TFT_T;
  uint16_t c = d.fx & 2 ? (d.haut ? 0xF800 : 0x5DDF) : 0xFFFF;
  if (d.ic >= 0) { tftIcone(d.ic, m, y, TFT_T, d.haut ? 0xFD20 : 0x5DDF, 0x0000); tftRempli(m + 5 * TFT_T, y, 3 * TFT_T, 8 * TFT_T, 0x0000); }
  for (int i = ecrLong(s); x + (i + 1) * 6 * TFT_T <= TFT_L - m; i++) s += ' ';
  tftTexte(s, x, y, TFT_T, c, 0x0000);
}`,
  };
  return `// Valeurs qui réagissent : au-delà d'un seuil, une icône, un clignotement, une couleur
struct EcrReagit { String s; uint8_t l, fx, vu; int8_t ic; bool haut; };  // fx : 1 clignote, 2 en couleur (négatif sur un OLED), 3 les deux
EcrReagit ecrRea[${kinds.length}];
${used.map((k) => (margin ? DRAW[k].replace(/int m = 0/, `int m = ecrMarge * ${k === 'tft' ? 12 : 6}`) : DRAW[k])).join('\n')}
void ecrReaDessine(uint8_t k) {
  EcrReagit &d = ecrRea[k];
  bool cache = (d.fx & 1) && (millis() / 400) % 2;
${used.length === 1 ? `  ecrRea${cap(used[0])}(d, cache);` : kinds.map((k, i) => `  ${i ? 'else ' : ''}if (k == ${i}) ecrRea${cap(k)}(d, cache);`).join('\n')}
}
void ecrReagir(uint8_t k, String nom, double v, String unite, int l, double haut, int icH, uint8_t fxH, double bas, int icB, uint8_t fxB) {
  EcrReagit &d = ecrRea[k];
  d.s = (nom.length() ? nom + " : " : String("")) + texte(v) + (unite.length() ? " " + unite : String(""));
  d.l = l;
  d.haut = v > haut;
  d.ic = v > haut ? icH : v < bas ? icB : -1;
  d.fx = v > haut ? fxH : v < bas ? fxB : 0;
  d.vu = 2;
  ecrReaDessine(k);
}
void ecrReaStop() { for (EcrReagit &d : ecrRea) d.vu = 0; }
void ecrReaTour() { for (EcrReagit &d : ecrRea) if (d.vu && d.vu < 255) d.vu--; }  // une valeur que le programme n'écrit plus s'arrête
void ecrReaTout() {  // le clignotement continue pendant les attentes
  static uint8_t phase = 0;
  uint8_t p = (millis() / 400) % 2;
  if (p == phase) return;
  phase = p;
${kinds.map((_, i) => `  if (ecrRea[${i}].vu && (ecrRea[${i}].fx & 1)) { ${choose[i]}ecrReaDessine(${i}); }`).join('\n')}
}`;
}

/* ---------- The same style on every page ---------- */
type B = Blockly.Block;
export const LOOKS: [string, string][] = [['Barre pleine', '0'], ['Étiquette', '1'], ['Entre deux lignes', '2'], ['Cadre', '3']];
const con = (b: B, n: string) => { const x = b.getInputTargetBlock(n); return x?.type === 'math_number' ? Number(x.getFieldValue('NUM')) : null; };
const PLAIN = ['comp_scr_align', 'comp_scr_text', 'comp_lcd_print', 'comp_lcd_center', 'comp_oled_print', 'comp_oled_text_xy', 'comp_tft_text'];

/** A page = the views that are on the screen at the same time. */
function pagesOf(ws: Blockly.Workspace, part: CPart, t: (s: string) => string) {
  const views = screenViews(ws, part, t);
  const out: (typeof views)[] = [];
  for (const v of views) {
    if (v.back) { // what the loop writes over what the start wrote
      const i = out.findIndex((p) => p.includes(v.back!));
      if (i >= 0) out[i].push(v);
      else if (v.items.length) out.push([v.back, v]);
    } else if (v.items.length || v.blocks.length) out.push([v]);
  }
  return out;
}
const topOf = (b: B) => {
  while (b.getSurroundParent()?.previousConnection && b.getSurroundParent()!.type !== 'comp_scr_page') b = b.getSurroundParent()!;
  return b;
};
export interface Look { style: string; icon: string; letters: string; color: string }
/** Puts the style on all the pages. Returns how many have it, and the names of those where there is no room. */
export function applyLook(ws: Blockly.WorkspaceSvg, part: CPart, look: Look | null, t: (s: string) => string): { done: number; full: string[] } {
  const g = screenGrid(part), kind = screenKind(part)!, full: string[] = [];
  let done = 0;
  const old = Blockly.Events.getGroup();
  if (!old) Blockly.Events.setGroup(true);
  try {
    pagesOf(ws, part, t).forEach((views, n) => {
      const items = views.flatMap((v) => v.items);
      let title = items.find((i) => i.b.type === 'comp_scr_title')?.b ?? null;
      if (!look) {
        if (!title) return;
        const j: any = Blockly.serialization.blocks.save(title, { addCoordinates: false, saveIds: false });
        const plain = Blockly.serialization.blocks.append({ type: 'comp_scr_align', fields: { PART: part.id, ALIGN: '1' }, inputs: { TEXT: j.inputs.TEXT, ROW: { shadow: { type: 'math_number', fields: { NUM: 1 } } } } }, ws, { recordUndo: true });
        swap(title, plain);
        return void done++;
      }
      const letters = kind === 'lcd' ? '0' : look.letters;
      if (!title) {
        // the text alone on the first line becomes the title
        const text = alone(items, g);
        const name = text ? markup(text.b.getInputTargetBlock('TEXT')).trim() : items.length ? (/^Page|\d/.test(views[0].name) ? views[0].name.replace(/^.* · /, 'Page ') : t('Mon projet')) : '';
        if (!name) return;
        const made = Blockly.serialization.blocks.append({ type: 'comp_scr_title', fields: { PART: part.id }, inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: name } } } } }, ws, { recordUndo: true });
        if (text) swap(text.b, made), items.splice(items.indexOf(text), 1);
        else {
          if (!room(items, g, 1)) return void (made.dispose(false), full.push(views[0].name || `${t('Page')} ${n + 1}`));
          const v = views[0], head = v.blocks[0];
          if (head?.type.endsWith('_clear')) after(head, made);
          else if (head) before(topOf(head), made);
          else if (v.into) { const next = v.into.targetBlock(); if (next) before(next, made); else v.into.connect(made.previousConnection!); }
        }
        title = made;
      }
      const rest = items.filter((i) => i.b !== title);
      title.setFieldValue(look.style, 'STYLE');
      title.setFieldValue(look.icon, 'ICON');
      title.setFieldValue(look.color, 'COLOR');
      title.setFieldValue(letters === '2' && !room(rest, g, 2) ? '0' : letters, 'LETTERS'); // no room for two lines: letters of the usual size
      if (look.style === '3' && kind !== 'lcd') for (const i of rest) if (i.x === 0 && con(i.b, 'COL') === 1 && i.w + 2 * g.cw <= g.w) i.b.getInputTargetBlock('COL')!.setFieldValue(2, 'NUM');
      done++;
    });
  } finally {
    if (!old) Blockly.Events.setGroup(false);
  }
  return { done, full };
}
/** The fixed text that is alone on the first line. */
function alone<I extends { b: B; y: number }>(items: I[], g: ReturnType<typeof screenGrid>): I | null {
  const first = items.filter((i) => i.y < g.ch);
  return first.length === 1 && PLAIN.includes(first[0].b.type) && first[0].b.getInputTargetBlock('TEXT')?.type === 'text' ? first[0] : null;
}
function swap(a: B, b: B) {
  const prev = a.previousConnection!.targetConnection;
  a.unplug(true);
  prev?.connect(b.previousConnection!);
  a.dispose(false);
}
function after(a: B, b: B) {
  const next = a.getNextBlock();
  next?.previousConnection!.disconnect();
  a.nextConnection!.connect(b.previousConnection!);
  if (next && b.nextConnection!.targetBlock() !== next) b.nextConnection!.connect(next.previousConnection!);
}
function before(a: B, b: B) {
  const prev = a.previousConnection!.targetConnection;
  prev?.disconnect();
  prev?.connect(b.previousConnection!);
  if (b.nextConnection!.targetBlock() !== a) b.nextConnection!.connect(a.previousConnection!);
}
/** The first `lines` lines must be free: what is there goes down, if it can. */
function room(items: { b: B; y: number; h: number }[], g: ReturnType<typeof screenGrid>, lines: number, dry = false): boolean {
  if (!items.length) return true;
  const need = Math.max(0, lines * g.ch - Math.min(...items.map((i) => i.y)));
  if (!need) return true;
  const by = Math.ceil(need / g.ch), free = items.every((i) => con(i.b, 'ROW') === null && con(i.b, 'FROM') === null), px = free ? need : by * g.ch;
  if (Math.max(...items.map((i) => i.y + i.h)) + px > g.h + 1) return false;
  const big = (b: B) => b.type === 'comp_oled_print' && b.getFieldValue('SIZE') === '2'; // these lines go two by two
  if (items.some((i) => (big(i.b) && by % 2) || !['ROW', 'Y', 'Y1', 'FROM'].some((n) => con(i.b, n) !== null))) return false;
  if (dry) return true;
  for (const i of items) for (const n of ['ROW', 'Y', 'Y1', 'Y2', 'FROM', 'TO']) {
    const v = con(i.b, n);
    if (v !== null) i.b.getInputTargetBlock(n)!.setFieldValue(v + (n[0] === 'Y' ? px : big(i.b) ? by / 2 : by), 'NUM');
  }
  return true;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function lookDialog(ws: Blockly.WorkspaceSvg, part: CPart, t: (s: string) => string, opts: { icons: [string, string][]; colors: [string, string][] }, done: (text: string, ok: boolean) => void) {
  document.getElementById('look-dlg')?.remove();
  const kind = screenKind(part)!, g = screenGrid(part), pages = pagesOf(ws, part, t);
  const has = pages.flat().flatMap((v) => v.items).find((i) => i.b.type === 'comp_scr_title')?.b;
  const look: Look = { style: has?.getFieldValue('STYLE') ?? '0', icon: has?.getFieldValue('ICON') ?? '-1', letters: has?.getFieldValue('LETTERS') ?? '0', color: has?.getFieldValue('COLOR') ?? opts.colors[0][1] };
  const box = document.createElement('div');
  box.id = 'look-dlg';
  box.className = 'modal-dlg';
  const sel = (k: keyof Look, list: [string, string][]) => `<select data-k="${k}">${list.map(([l, v]) => `<option value="${v}"${v === look[k] ? ' selected' : ''}>${esc(t(l))}</option>`).join('')}</select>`;
  const used = pages.filter((p) => p.some((v) => v.items.length));
  const fits = (p: (typeof pages)[0]) => { const l = p.flatMap((v) => v.items); return l.some((i) => i.b.type === 'comp_scr_title') || !!alone(l, g) || room(l, g, 1, true); };
  const ok = used.filter(fits), count = ok.length, full = used.filter((p) => !fits(p)).map((p) => p[0].name);
  box.innerHTML = `<div class="dr-panel"><div class="dr-head"><b>🎨 ${esc(t('Style de toutes les pages'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <p class="hint">${esc(t('Le texte de la première ligne devient le titre. S’il n’y en a pas, le reste descend d’une ligne pour faire de la place.'))}</p>
    ${full.length ? `<p class="look-full">⚠ ${esc(t('Déjà pleines, sans texte fixe sur la première ligne'))} : ${esc(full.join(', '))}. ${esc(t('Libère une ligne pour leur mettre un titre.'))}</p>` : ''}
    <div class="look-row">${LOOKS.map(([l, v]) => `<button data-s="${v}"><canvas></canvas><span>${esc(t(l))}</span></button>`).join('')}</div>
    <div class="lv-row"><label>${esc(t('Icône'))} ${sel('icon', opts.icons)}</label>${kind === 'lcd' ? '' : `<label>${esc(t('Lettres'))} ${sel('letters', ([['normales', '0'], ['grasses', '1'], ['grandes (2 lignes)', '2']] as [string, string][]).filter(([, v]) => kind === 'oled' || v !== '1'))}</label>`}${kind === 'tft' ? `<label>${esc(t('Couleur'))} ${sel('color', opts.colors)}</label>` : ''}</div>
    <div class="insp-row look-go">${has ? `<button data-a="none">${esc(t('Enlever le style'))}</button>` : ''}<button data-a="go" class="primary"${count ? '' : ' disabled'}>${esc(t(count > 1 ? 'Mettre sur les' : 'Mettre sur la page'))}${count > 1 ? ` ${count} pages` : ''}</button></div></div>`;
  document.body.appendChild(box);
  const paint = () => box.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => {
    b.classList.toggle('on', b.dataset.s === look.style);
    const page = ok[0] ?? [], all = page.flatMap((v) => v.items);
    const top = all.filter((i) => i.y < g.ch), text = top.length === 1 && top[0].b.getInputTargetBlock('TEXT')?.type === 'text' ? markup(top[0].b.getInputTargetBlock('TEXT')).trim() : t('Mon projet');
    const item = { b: null as any, ...titleShape(g, kind, text, { ...look, style: b.dataset.s!, letters: kind === 'lcd' ? '0' : look.letters }) };
    paintView(b.querySelector('canvas')!, part, { name: '', items: [...all.filter((i) => !top.includes(i)), item], all: [], other: [], blocks: [], after: null, into: null }, kind === 'tft' ? 1 : 2);
  });
  paint();
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && box.remove());
  box.onchange = (e) => {
    const s = e.target as HTMLSelectElement;
    look[s.dataset.k as keyof Look] = s.value;
    paint();
  };
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box || b?.dataset.a === 'close') return box.remove();
    if (b?.dataset.s) return void ((look.style = b.dataset.s), paint());
    if (b?.dataset.a !== 'go' && b?.dataset.a !== 'none') return;
    const r = applyLook(ws, part, b.dataset.a === 'go' ? look : null, t);
    box.remove();
    done(b.dataset.a === 'none' ? t('Style enlevé. Ctrl+Z pour revenir.') : `${t('Style mis sur')} ${r.done} page${r.done > 1 ? 's' : ''}${r.full.length ? ` ; ${t('pas de place sur')} ${r.full.join(', ')}` : ''}. ${t('Ctrl+Z pour annuler')}`, !r.full.length);
  };
}
