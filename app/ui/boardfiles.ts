/* « Fichiers dans l'ESP32 »: the files kept in the memory of the board, their preview, the pictures made ready for a screen, and the code that reads them. */
import { icon } from '../../webview/icons';
import type { Line } from '../src/flash';
import { $, call, confirm_, esc, modal, toast } from './base';

interface State { files: Line[]; size: number; used: number; kind?: 'littlefs' | 'spiffs'; read: boolean; got?: string[] }
type Look = 'image' | 'raw' | 'text' | 'sound' | 'other';
export const lookOf = (n: string): Look => (/\.565$/i.test(n) ? 'raw' : /\.(png|jpe?g|gif|bmp|webp|svg)$/i.test(n) ? 'image' : /\.(txt|csv|json|html?|css|js|md|xml|ini|log)$/i.test(n) ? 'text' : /\.(wav|mp3|ogg)$/i.test(n) ? 'sound' : 'other');
const ko = (n: number) => (n < 1000 ? n + ' o' : n < 1e6 ? (n / 1024).toFixed(n < 10240 ? 1 : 0).replace('.', ',') + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo');
const SAY: Record<Line['state'], [string, string]> = { same: ['ok', 'dans la carte'], new: ['wait', 'à envoyer'], changed: ['wait', 'modifié, à envoyer'], gone: ['off', 'sera enlevé de la carte'], unknown: ['off', 'dans le projet'] };
const SIZES: [string, number, number, boolean][] = [['OLED 128 × 64', 128, 64, true], ['OLED 128 × 32', 128, 32, true], ['TFT 128 × 160', 128, 160, false], ['TFT 160 × 128', 160, 128, false], ['TFT 240 × 240', 240, 240, false], ['TFT 240 × 320', 240, 320, false], ['TFT 320 × 240', 320, 240, false]];

/** The pixels of a picture for a screen: width, height, then 16 bits per point. On a black and white screen: 0 or 1, in dots. */
export function rawPicture(rgba: Uint8ClampedArray, w: number, h: number, mono: boolean): Uint8Array {
  const out = new Uint8Array(4 + w * h * 2), v = new DataView(out.buffer);
  v.setUint16(0, w, true), v.setUint16(2, h, true);
  if (mono) {
    const g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, on = g[i] > 127, e = g[i] - (on ? 255 : 0);
      v.setUint16(4 + i * 2, on ? 1 : 0, true);
      if (x + 1 < w) g[i + 1] += (e * 7) / 16;
      if (y + 1 < h) { if (x) g[i + w - 1] += (e * 3) / 16; g[i + w] += (e * 5) / 16; if (x + 1 < w) g[i + w + 1] += e / 16; }
    }
  } else for (let i = 0; i < w * h; i++) v.setUint16(4 + i * 2, ((rgba[i * 4] >> 3) << 11) | ((rgba[i * 4 + 1] >> 2) << 5) | (rgba[i * 4 + 2] >> 3), true);
  return out;
}
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function convert(f: File, [, W, H, mono]: (typeof SIZES)[number]) {
  const im = await createImageBitmap(f), k = Math.min(W / im.width, H / im.height, 1), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), c = new OffscreenCanvas(w, h), g = c.getContext('2d')!;
  g.fillStyle = '#000', g.fillRect(0, 0, w, h), (g.imageSmoothingQuality = 'high'), g.drawImage(im, 0, 0, w, h);
  return rawPicture(g.getImageData(0, 0, w, h).data, w, h, mono);
}

export const HELPER = 'fichiers.h';
/** The small file that the program includes: only what the files of the project need. */
export function helperCode(names: string[], kind: 'littlefs' | 'spiffs'): string {
  const looks = new Set(names.map(lookOf)), wav = names.some((n) => /\.wav$/i.test(n)), F = kind === 'spiffs' ? 'SPIFFS' : 'LittleFS';
  return `#pragma once
// Les fichiers gardés dans la carte (Outils, « Fichiers dans l'ESP32 »)
#include <${F}.h>
${wav ? '#include <ESP_I2S.h>\n' : ''}
// Ouvre la mémoire des fichiers. Appelée toute seule par les autres fonctions.
inline bool fichiersPrets() {
  static bool pret = ${F}.begin(true);
  return pret;
}

// Tout le texte d'un fichier, ou "" s'il n'existe pas
inline String lireTexte(const char *nom) {
  File f = fichiersPrets() ? ${F}.open(nom) : File();
  return f ? f.readString() : String();
}

// Ajoute une ligne à la fin d'un fichier (un journal, des mesures)
inline bool ajouterLigne(const char *nom, const String &ligne) {
  File f = fichiersPrets() ? ${F}.open(nom, FILE_APPEND) : File();
  return f && f.println(ligne) > 0;
}
${looks.has('raw') ? `
// Montre une image .565 sur un écran Adafruit (ST7735, ST7789, ILI9341, SSD1306...)
template <class Ecran>
bool montrerImage(Ecran &ecran, const char *nom, int x = 0, int y = 0) {
  static uint16_t points[480];
  uint16_t taille[2];
  File f = fichiersPrets() ? ${F}.open(nom) : File();
  if (!f || f.read((uint8_t *)taille, 4) != 4 || taille[0] > 480) return false;
  for (int j = 0; j < taille[1]; j++) {
    if (f.read((uint8_t *)points, taille[0] * 2) != taille[0] * 2) return false;
    ecran.drawRGBBitmap(x, y + j, points, taille[0], 1);
  }
  return true;
}
` : ''}${wav ? `
// Joue un son .wav (16 bits) sur un ampli I2S comme le MAX98357 : broches BCLK, LRC et DIN
inline bool jouerSon(const char *nom, int bclk, int lrc, int din) {
  uint8_t t[512];
  File f = fichiersPrets() ? ${F}.open(nom) : File();
  if (!f || f.read(t, 44) != 44 || memcmp(t, "RIFF", 4) || t[34] != 16) return false;
  I2SClass son;
  son.setPins(bclk, lrc, din);
  uint32_t vitesse = t[24] | t[25] << 8 | (uint32_t)t[26] << 16;
  if (!son.begin(I2S_MODE_STD, vitesse, I2S_DATA_BIT_WIDTH_16BIT, t[22] == 2 ? I2S_SLOT_MODE_STEREO : I2S_SLOT_MODE_MONO)) return false;
  for (int n; (n = f.read(t, sizeof(t))) > 0;) son.write(t, n);
  son.end();
  return true;
}
` : ''}`;
}
/** What to write in the program to use one file. */
export function useOf(name: string, kind: 'littlefs' | 'spiffs'): string {
  const n = '/' + name, l = lookOf(name);
  if (l === 'raw') return `montrerImage(ecran, "${n}", 0, 0);  // « ecran » : le nom de ton écran dans le programme`;
  if (/\.wav$/i.test(name)) return `jouerSon("${n}", 26, 25, 22);  // broches BCLK, LRC, DIN`;
  if (/\.(html?|css|js)$/i.test(name) || l === 'image') return `fichiersPrets();\nserveur.serveStatic("/", ${kind === 'spiffs' ? 'SPIFFS' : 'LittleFS'}, "/");  // « serveur » : ton WebServer`;
  return `String texte = lireTexte("${n}");\nSerial.println(texte);`;
}

let live: { at(d: { text: string; percent: number } | null): void } | undefined;
export const filesAt = (d: { text: string; percent: number } | null) => live?.at(d);

export async function boardFiles(board: () => string, port: () => string, tab: (name: string, text: string) => Promise<void>) {
  let s: State = await call('fileList'), one = '', url = '', as = '', busy = false;
  const d = modal(`<h2>Fichiers dans l’ESP32</h2><p class="hint">Images, sons, textes et pages web gardés dans la mémoire de la carte, même sans courant. Ils sont aussi dans le dossier « data » de ton projet.</p>
    <div class="row"><button data-a="read">${icon('usb', 15)}Lire la carte</button><button data-a="add">${icon('plus', 15)}Ajouter…</button><label>Images <select data-f="as"><option value="">telles quelles</option>${SIZES.map(([l], i) => `<option value="${i}">pour ${l}</option>`).join('')}</select></label><input type="file" multiple hidden></div>
    <div class="bf"><div class="bf-list"></div><div class="bf-see"></div></div><div class="bf-room"><i></i><span></span></div><div class="bf-at" hidden><i></i><span></span></div>
    <footer><button data-v="">Fermer</button><button class="main" data-a="send">${icon('upload', 15)}Envoyer dans la carte</button></footer>`, () => { live = undefined; URL.revokeObjectURL(url); });
  d.classList.add('wide', 'files');
  const q = <E extends HTMLElement>(x: string) => $<E>(x, d), kind = () => s.kind ?? 'littlefs';
  live = { at: (x) => { const e = q('.bf-at'); e.hidden = !x; if (x) (e.querySelector('i')!.style.width = x.percent + '%'), (e.querySelector('span')!.textContent = `${x.text} ${x.percent} %`); } };
  const draw = () => {
    q('.bf-list').innerHTML = s.files.map((f) => `<div class="bf-one${f.name === one ? ' on' : ''}" data-n="${esc(f.name)}" tabindex="0">${icon(lookOf(f.name) === 'image' || lookOf(f.name) === 'raw' ? 'image' : lookOf(f.name) === 'sound' ? 'note' : 'file', 16)}<b>${esc(f.name)}</b><small>${ko(f.size)}</small><em class="${SAY[f.state][0]}">${SAY[f.state][1]}</em>${f.state === 'gone' ? '' : `<button data-x title="Enlever" aria-label="Enlever ${esc(f.name)}">${icon('close', 12)}</button>`}</div>`).join('') || '<p class="hint bf-drop">Dépose ici tes images, sons, textes ou pages web.</p>';
    const full = s.size && s.used > s.size;
    q('.bf-room').hidden = !s.size;
    q('.bf-room').classList.toggle('bad', !!full);
    q('.bf-room i').style.width = Math.min(100, (s.used / (s.size || 1)) * 100) + '%';
    q('.bf-room span').textContent = `${ko(s.used)} sur ${ko(s.size)}${full ? ' : c’est trop, enlève des fichiers' : ''}`;
    for (const b of d.querySelectorAll<HTMLButtonElement>('[data-a]')) b.disabled = busy;
  };
  const see = async (n: string) => {
    one = n;
    draw();
    const box = q('.bf-see'), f = s.files.find((x) => x.name === n);
    URL.revokeObjectURL(url);
    if (!f || f.state === 'gone') return void (box.innerHTML = '');
    const u = bytes(await call('fileGet', n)), l = lookOf(n);
    if (one !== n) return;
    const type = /\.svg$/i.test(n) ? 'image/svg+xml' : l === 'sound' ? 'audio/' + n.split('.').pop()!.replace('mp3', 'mpeg') : '';
    url = URL.createObjectURL(new Blob([u], { type }));
    box.innerHTML = `${l === 'image' ? `<img src="${url}" alt="">` : l === 'raw' ? '<canvas></canvas>' : l === 'sound' ? `<audio controls src="${url}"></audio>` : l === 'text' ? `<pre>${esc(new TextDecoder().decode(u.subarray(0, 4000)))}</pre>` : ''}<h3>Dans ton programme</h3><pre class="code">${esc(useOf(n, kind()))}</pre><div class="row"><button data-a="copy">${icon('copy', 14)}Copier</button><button data-a="help">${icon('plus', 14)}Ajouter « ${HELPER} »</button></div>${l === 'image' ? '<p class="hint">Telle quelle, une image sert à une page web. Pour l’afficher sur un écran, choisis d’abord « Images pour… », puis ajoute-la.</p>' : ''}${/\.(mp3|ogg)$/i.test(n) ? '<p class="hint">Pour un haut-parleur, prends plutôt un .wav de 16 bits : la carte le joue sans bibliothèque.</p>' : ''}`;
    const c = box.querySelector('canvas');
    if (c && u.length > 4) {
      const v = new DataView(u.buffer), w = v.getUint16(0, true), h = v.getUint16(2, true);
      if (w * h * 2 + 4 > u.length) return;
      (c.width = w), (c.height = h);
      const im = new ImageData(w, h), mono = u.every((x, i) => i < 4 || x < 2);
      for (let i = 0; i < w * h; i++) { const p = v.getUint16(4 + i * 2, true); im.data.set(mono ? [p * 255, p * 255, p * 255, 255] : [(p >> 11) * 8.2, ((p >> 5) & 63) * 4.05, (p & 31) * 8.2, 255], i * 4); }
      c.getContext('2d')!.putImageData(im, 0, 0);
    }
  };
  const add = async (l: File[]) => {
    const z = SIZES[Number(as)], out: { name: string; b64: string }[] = [];
    for (const f of l) {
      if (f.size > 12e6) { toast('warn', `« ${f.name} » est trop gros pour la mémoire d’une carte.`); continue; }
      const raw = as !== '' && lookOf(f.name) === 'image' ? await convert(f, z).catch(() => null) : undefined;
      if (raw === null) { toast('warn', `L’image « ${f.name} » n’a pas pu être lue.`); continue; }
      out.push(raw ? { name: f.name.replace(/\.\w+$/, '').slice(0, 24) + '.565', b64: b64(raw) } : { name: f.name, b64: b64(new Uint8Array(await f.arrayBuffer())) });
    }
    if (!out.length) return;
    const had = new Set(s.files.map((f) => f.name));
    s = await call('fileAdd', out);
    await see((s.files.find((f) => !had.has(f.name)) ?? s.files[0]).name);
  };
  const work = async (f: () => Promise<void>) => { if (busy) return; busy = true; draw(); try { await f(); } catch { /* said by call */ } finally { busy = false; draw(); } };
  const ready = () => { if (!/^esp32:/.test(board())) return toast('warn', 'Choisis d’abord ta carte ESP32 dans la page Code.'), false; if (!port()) return toast('warn', 'Branche d’abord la carte en USB.'), false; return true; };
  d.addEventListener('click', async (e) => {
    const el = e.target as HTMLElement, a = el.closest<HTMLElement>('[data-a]')?.dataset.a, n = el.closest<HTMLElement>('[data-n]')?.dataset.n;
    if (el.closest('[data-x]')) return s = await call('fileRemove', n), one === n && (one = '', q('.bf-see').innerHTML = ''), draw();
    if (n) return void see(n);
    if (a === 'add') return q<HTMLInputElement>('input[type=file]').click();
    if (a === 'copy') return void navigator.clipboard.writeText(useOf(one, kind())).then(() => toast('info', 'Copié.'));
    if (a === 'help') { await tab(HELPER, helperCode(s.files.map((f) => f.name), kind())); return toast('info', `L’onglet « ${HELPER} » est dans ton programme. Écris #include "${HELPER}" en haut, puis la ligne copiée.`); }
    if (a === 'read' && ready()) return void work(async () => {
      s = await call('fileRead', port());
      const inside = s.files.filter((f) => f.state !== 'new').length;
      toast('info', inside ? `${inside} fichier${inside > 1 ? 's' : ''} dans la carte${s.got?.length ? `, dont ${s.got.length} copié${s.got.length > 1 ? 's' : ''} dans ton projet` : ''}.` : 'La carte n’a pas encore de fichier.');
    });
    if (a === 'send' && ready()) {
      if (!s.read && !(await confirm_('Les fichiers déjà dans la carte n’ont pas été lus : ils seront remplacés par ceux de la liste. Pour les garder, annule et clique d’abord sur « Lire la carte ».', 'Remplacer'))) return;
      void work(async () => { s = await call('fileSend', port()); toast('info', 'Les fichiers sont dans la carte. Ton programme n’a pas changé.'); });
    }
  });
  d.addEventListener('keydown', (e) => { const n = (e.target as HTMLElement).dataset?.n; if (n && e.key === 'Enter') void see(n); });
  q<HTMLSelectElement>('[data-f=as]').onchange = (e) => (as = (e.target as HTMLSelectElement).value);
  q<HTMLInputElement>('input[type=file]').onchange = (e) => { const i = e.target as HTMLInputElement; void add([...(i.files ?? [])]).then(() => (i.value = '')); };
  d.addEventListener('dragover', (e) => (e.preventDefault(), d.classList.add('over')));
  d.addEventListener('dragleave', () => d.classList.remove('over'));
  d.addEventListener('drop', (e) => { e.preventDefault(), e.stopPropagation(), d.classList.remove('over'); void add([...(e.dataTransfer?.files ?? [])]); });
  draw();
}
