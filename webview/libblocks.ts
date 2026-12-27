/* Blocks made from an installed library: its objects and their functions, with their settings. The blocks know everything about
 * themselves (kept in the project), so a project opens the same on a computer without the library. */
import * as Blockly from 'blockly/core';
import { HUES } from './blocklook';
import { lang, t } from './i18n';

export interface Par { n: string; t: string; d?: string; v?: string; c?: true }
export interface Method { name: string; ret: string; ps: Par[]; odd?: boolean }
export interface Cls { name: string; ctors: Par[][]; methods: Method[]; ready?: string; header?: string; models?: { name: string; ctor: Par[] }[] }
export interface LibApi { lib: string; header: string; classes: Cls[]; names: string[] }
/** What the user chose: kept in the project. */
export interface LibPick { lib: string; header: string; cls: string; ready?: string; ctor: Par[]; ms: Method[] }
/** What one block knows. */
export interface LibCall { header: string; cls: string; ready?: string; m?: Method; ps: Par[]; val?: boolean }

let picks: LibPick[] = [];
export const libPicks = () => picks;
export const setLibPicks = (l: unknown) => (picks = Array.isArray(l) ? l.filter((p) => p && typeof p.header === 'string' && typeof p.cls === 'string' && Array.isArray(p.ms) && Array.isArray(p.ctor)).slice(0, 30) : []);

const NUMBER = /^(const )?(unsigned )?(u?int(_fast|_least)?\d*(_t)?|long|short|float|double|byte|word|size_t|unsigned)( int| long)?( int)?&?$/;
export const kindOf = (type: string): 'number' | 'text' | 'yes' | 'other' =>
  /^(const )?(bool|boolean)&?$/.test(type) ? 'yes' : /^(const )?(char ?(const ?)?\*|String&?|__FlashStringHelper ?\*)$/.test(type.replace('unsigned ', '')) ? 'text' : NUMBER.test(type) && !(/&$/.test(type) && !/^const/.test(type)) ? 'number' : 'other';
/** What is usually given for these types. */
const USUAL: [RegExp, string][] = [[/^(Stream|HardwareSerial|Print) ?&$/, 'Serial'], [/^(Stream|HardwareSerial|Print) ?\*$/, '&Serial'], [/^TwoWire ?\*$/, '&Wire'], [/^TwoWire ?&$/, 'Wire'], [/^SPIClass ?\*$/, '&SPI'], [/^(const )?u8[gx]2_cb_t ?\*$/, 'U8G2_R0'], [/^(const )?DateTime ?&?$/, 'DateTime(F(__DATE__), F(__TIME__))']];
const usual = (p: Par) => p.d ?? p.v ?? (/^(const )?uint8_t ?\*$/.test(p.t) && p.n === 'font' ? 'u8g2_font_ncenB08_tr' : undefined) ?? USUAL.find(([r]) => r.test(p.t))?.[1];
/** Can this function become a block? Its result must be simple, and no table to give. */
export const usable = (m: Method) => (m.ret === 'void' || kindOf(m.ret) !== 'other' || m.ret === 'char') && needed(m.ps).every((p) => (kindOf(p.t) !== 'other' && !/^(?!const ).*&$/.test(p.t)) || usual(p) !== undefined) && !/^(end|flush|peek|write)$/.test(m.ret === 'size_t' ? m.name : '');
/** The settings shown: those that must be given, then the first ones that can be. */
export function needed(ps: Par[]): Par[] {
  let n = 0;
  ps.forEach((p, k) => { if (p.d === undefined) n = k + 1; });
  while (n < Math.min(3, ps.length) && kindOf(ps[n].t) !== 'other' && !(kindOf(ps[n].t) === 'number' && !/^(-?\d|0x|[A-Z])/.test(ps[n].d!))) n++;
  return ps.slice(0, n);
}
const ACT = /^(begin|init|attach|detach|set|write|print|send|start|stop|play|draw|show|update|clear|enable|disable|connect|open|close|add|remove|reset|load|save|listen|end|display|fill|step|volume|next|previous|pause|loop|invert|adjust|flush|move|run|on|off)(?![a-z])/;
/** Statement, value, or both (« begin() » says if it worked). */
export const shapes = (m: Method): boolean[] => (m.ret === 'void' ? [false] : ACT.test(m.name) ? (/^bool/.test(m.ret) ? [false, true] : [false]) : [true]);

const FR: Record<string, string> = {
  begin: 'démarrer', init: 'démarrer', attach: 'brancher', detach: 'débrancher', read: 'lire', write: 'écrire', print: 'écrire', println: 'écrire et passer à la ligne', clear: 'effacer', show: 'montrer', display: 'montrer',
  available: 'reçu ?', reset: 'remettre à zéro', stop: 'arrêter', start: 'lancer', setBrightness: 'régler la luminosité', readTemperature: 'température', readHumidity: 'humidité', setCursor: 'placer le curseur', setSpeed: 'régler la vitesse',
  step: 'avancer de', clearDisplay: 'effacer l’écran', fillScreen: 'remplir l’écran', setTextSize: 'taille du texte', setTextColor: 'couleur du texte', setPixelColor: 'colorer la LED', play: 'jouer', pause: 'mettre en pause', next: 'suivant', previous: 'précédent',
  volume: 'volume', getKey: 'touche appuyée', drawPixel: 'dessiner un point', drawLine: 'dessiner une ligne', drawRect: 'dessiner un rectangle', fillRect: 'dessiner un rectangle plein', drawCircle: 'dessiner un cercle', fillCircle: 'dessiner un cercle plein',
  setRotation: 'tourner l’écran', update: 'mettre à jour', home: 'revenir au début', enableIRIn: 'écouter la télécommande', decode: 'code reçu ?', resume: 'attendre le suivant', open: 'ouvrir', close: 'fermer', end: 'terminer',
};
/** « écrire (write) » for the functions everyone uses, the real name for the others. */
export const labelOf = (m: Method) => (lang === 'fr' && FR[m.name] ? `${FR[m.name]} (${m.name})` : m.name);
const sig = (name: string, ps: Par[]) => `${name}(${ps.map((p) => `${p.t} ${p.n}${p.d !== undefined ? ' = ' + p.d : ''}`).join(', ')})`;

/** Another object is waited for: what is written while there is none. */
const nothing = (p: Par) => (/\*$/.test(p.t) ? `(${p.t})0` : '0');
/** The setting that waits for an object of the user (« OneWire * »): its block, null when there is none, undefined when the setting is something else. */
export function wanted(b: Blockly.Block, k: number): Blockly.Block | null | undefined {
  const p = (b as any).api?.ps?.[k] as Par | undefined, m = p && usual(p) === undefined && kindOf(p.t) === 'other' && /^(?:const )?([A-Z][\w:]*) ?[*&]$/.exec(p.t), x = b.getInputTargetBlock('P' + k);
  if (!m || !x || x.type !== 'arduino_raw_value' || String(x.getFieldValue('CODE')).trim() !== nothing(p!)) return undefined;
  return mainOf(b).getBlocksByType('lib_new', false).find((o) => o !== b && plain((o as any).api?.cls) === m[1]) ?? null;
}
const plain = (cls = '') => cls.replace(/^.*::/, '');
/** What waits in each setting: its default value, or something that can be changed. */
export function shadowOf(p: Par): any {
  const d = p.d?.trim(), k = kindOf(p.t);
  if (k === 'number' && (d === undefined || /^-?\d+(\.\d+)?$/.test(d))) return { shadow: d === undefined && /pin/i.test(p.n) ? { type: 'arduino_pin_number' } : { type: 'math_number', fields: { NUM: Number(d ?? (/baud|speed/i.test(p.n) && /long|32/.test(p.t) ? 9600 : 0)) } } };
  if (k === 'text' && (d === undefined || /^"[^"\\]*"$/.test(d))) return { shadow: { type: 'text', fields: { TEXT: d ? d.slice(1, -1) : t('Bonjour') } } };
  if (k === 'yes' && (d === undefined || /^(true|false)$/.test(d))) return { shadow: { type: 'logic_boolean', fields: { BOOL: d === 'true' ? 'TRUE' : 'FALSE' } } };
  return { shadow: { type: 'arduino_raw_value', fields: { CODE: usual(p) ?? nothing(p) } } };
}
const inputsOf = (ps: Par[]) => Object.fromEntries(ps.map((p, k) => ['P' + k, shadowOf(p)]));
const mainOf = (b: Blockly.Block) => (b.isInFlyout ? (b.workspace as Blockly.WorkspaceSvg).targetWorkspace ?? b.workspace : b.workspace);
const objects = (b: Blockly.Block, cls: string) => mainOf(b).getBlocksByType('lib_new', false).filter((x) => (x as any).api?.cls === cls);
/** The object of a call: the chosen one, else the only one. */
export function objectOf(b: Blockly.Block): Blockly.Block | null {
  const all = objects(b, (b as any).api?.cls), v = b.getFieldValue('OBJ');
  return all.find((x) => x.id === v) ?? all[0] ?? null;
}

const build = (b: any, first: (d: any) => void) => {
  const a: LibCall = b.api;
  first(b);
  a.ps.forEach((p, k) => {
    const kind = kindOf(p.t);
    b.appendValueInput('P' + k).setCheck(kind === 'number' ? 'Number' : kind === 'yes' ? 'Boolean' : null).appendField(p.n);
  });
  b.setInputsInline(true);
};
const state = { saveExtraState(this: any) { return this.api; }, loadExtraState(this: any, s: LibCall) { if (this.api || !s || !Array.isArray(s.ps)) return; this.api = s; this.make(); } };
Blockly.Blocks['lib_new'] = {
  ...state,
  init(this: Blockly.Block) { this.setColour(HUES.cpp); this.setTooltip(t('Crée l’objet de la bibliothèque. Pose ce bloc n’importe où : il est lu avant tout le reste.')); },
  make(this: any) {
    const a: LibCall = this.api;
    build(this, () => this.appendDummyInput().appendField(t('créer')).appendField(new Blockly.FieldTextInput(plain(a.cls).toLowerCase().replace(/^adafruit_/, '').slice(0, 14), (v: string) => v.trim().replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^\d/, '_$&').slice(0, 24) || null), 'NAME').appendField(`= ${a.cls}`));
  },
};
Blockly.Blocks['lib_call'] = {
  ...state,
  init(this: Blockly.Block) { this.setColour(HUES.cpp); },
  make(this: any) {
    const a: LibCall = this.api, m = a.m!;
    build(this, () => {
      const row = this.appendDummyInput();
      if (a.ready) row.appendField(a.ready);
      else row.appendField(new Blockly.FieldDropdown(() => {
        const l = objects(this, a.cls).map((x) => [String(x.getFieldValue('NAME')), x.id] as [string, string]), v = this.getFieldValue?.('OBJ');
        // the object may come later (a project being opened, a block pasted)
        if (v && v !== '?' && !l.some((x) => x[1] === v)) l.push([l.length ? `${a.cls} ?` : a.cls, v]);
        return l.length ? l : [[a.cls, '?']];
      }), 'OBJ');
      row.appendField(labelOf(m));
    });
    this.setTooltip(`${a.cls} · ${a.header}\n${m.ret} ${sig(m.name, m.ps)}`);
    if (a.val) this.setOutput(true, /^bool/.test(m.ret) ? 'Boolean' : kindOf(m.ret) === 'number' ? 'Number' : null);
    else { this.setPreviousStatement(true); this.setNextStatement(true); }
  },
};
// the menu does not know an object that is not there yet: its value is kept
{
  const p = Blockly.FieldDropdown.prototype as any, check = p.doClassValidation_;
  p.doClassValidation_ = function (v: any) {
    return this.name === 'OBJ' && this.getSourceBlock()?.type === 'lib_call' && typeof v === 'string' ? v : check.call(this, v);
  };
}

export const newBlock = (p: LibPick) => ({ type: 'lib_new', extraState: { header: p.header, cls: p.cls, ps: needed(p.ctor) } as LibCall, inputs: inputsOf(needed(p.ctor)) });
/** Category « Bibliothèques »: a button, then the functions of each chosen library. */
export function libBlocksFlyout(ws: Blockly.Workspace): any[] {
  const items: any[] = [{ kind: 'button', text: '＋ ' + t('Choisir une bibliothèque…'), callbackKey: 'LIBPICK' }];
  if (!picks.length) items.push({ kind: 'label', text: t('Choisis une bibliothèque installée :') }, { kind: 'label', text: t('ses fonctions arrivent ici, en blocs.') });
  for (const p of picks) {
    items.push({ kind: 'label', text: `▸ ${p.lib}${p.cls === p.lib ? '' : ' · ' + p.cls}` });
    if (!p.ready) items.push({ kind: 'block', ...newBlock(p) });
    const obj = ws.getBlocksByType('lib_new', false).find((x) => (x as any).api?.cls === p.cls)?.id;
    for (const m of p.ms) for (const val of shapes(m)) items.push({ kind: 'block', type: 'lib_call', extraState: { header: p.header, cls: p.cls, ...(p.ready ? { ready: p.ready } : {}), m, ps: needed(m.ps), ...(val ? { val } : {}) } as LibCall, ...(obj ? { fields: { OBJ: obj } } : {}), inputs: inputsOf(needed(m.ps)) });
  }
  return items;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const isOf = (p: LibPick, c: Cls) => p.cls === c.name || !!c.models?.some((m) => m.name === p.cls);
/** The little I2C screen that most people have. */
const usualModel = (l: { name: string }[]) => (l.find((m) => m.name === 'U8G2_SSD1306_128X64_NONAME_F_HW_I2C') ?? l[0]).name;
/** The window: the installed libraries, then what to take from the chosen one. */
export function pickLibrary(o: { ask(lib?: string): void; done(p: LibPick, isNew: boolean): void; removed(): void; manage(): void }) {
  document.getElementById('lbk-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'lbk-dlg';
  box.innerHTML = `<div class="dr-panel" role="dialog" aria-label="${esc(t('Blocs d’une bibliothèque'))}" style="width:min(620px,94vw)"><div class="dr-head"><b>${esc(t('Blocs d’une bibliothèque'))}</b><button data-a="close" title="${esc(t('Fermer'))}">✕</button></div><div class="lbk-b"></div></div>`;
  document.body.append(box);
  const body = box.querySelector<HTMLElement>('.lbk-b')!, close = () => { box.remove(); window.removeEventListener('message', heard); };
  let api: LibApi | null = null, cls = 0, list: { name: string; version: string; user: boolean }[] = [];
  const wait = (text: string) => (body.innerHTML = `<p class="hint">${esc(text)}</p>`);
  const showList = () => {
    api = null;
    body.innerHTML = `<input type="search" placeholder="${esc(t('Chercher une bibliothèque'))}" aria-label="${esc(t('Chercher une bibliothèque'))}"><div class="lbk-l"></div><div class="insp-row"><button data-a="manage">${esc(t('Installer une bibliothèque…'))}</button></div>`;
    const q = body.querySelector('input')!, l = body.querySelector('.lbk-l')!, draw = () => {
      const w = q.value.trim().toLowerCase(), kept = list.filter((x) => x.name.toLowerCase().includes(w));
      l.innerHTML = kept.map((x) => `<button data-lib="${esc(x.name)}"><b>${esc(x.name)}</b><span>${esc(x.version)}</span>${picks.some((p) => p.lib === x.name) ? `<em>${esc(t('déjà en blocs'))}</em>` : ''}</button>`).join('') || `<p class="hint">${esc(t('Aucune bibliothèque de ce nom sur cet ordinateur.'))}</p>`;
    };
    q.oninput = draw;
    draw();
    q.focus();
  };
  const showApi = () => {
    const c = api!.classes[cls], had = picks.find((p) => p.lib === api!.lib && isOf(p, c)), had0 = c.models && had?.cls, ms = c.methods.filter(usable);
    body.innerHTML = `<div class="insp-row"><button data-a="back">‹ ${esc(t('Bibliothèques'))}</button><b>${esc(api!.lib)}</b>${api!.classes.length > 1 ? `<label>${esc(t('Objet'))} <select data-k="cls">${api!.classes.map((x, k) => `<option value="${k}"${k === cls ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}</div>
      ${c.models ? `<label>${esc(t('Modèle'))} <input data-k="model" list="lbk-models" value="${esc(had0 ?? usualModel(c.models))}" size="38" spellcheck="false"></label><datalist id="lbk-models">${c.models.map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>` : ''}
      ${!c.ready && !c.models && c.ctors.length > 1 ? `<label>${esc(t('Le créer avec'))} <select data-k="ctor">${c.ctors.map((x, k) => `<option value="${k}">${esc(x.map((p) => p.n).join(', ') || t('aucun réglage'))}</option>`).join('')}</select></label>` : ''}
      <div class="insp-row"><span>${esc(t('Fonctions à avoir en blocs'))}</span><button data-a="all">${esc(t('Tout'))}</button><button data-a="none">${esc(t('Rien'))}</button></div>
      <div class="lbk-m">${ms.map((m, k) => `<label title="${esc(`${m.ret} ${sig(m.name, m.ps)}`)}"><input type="checkbox" data-m="${k}"${had ? had.ms.some((x) => x.name === m.name && x.ps.length === m.ps.length) ? ' checked' : '' : m.odd ? '' : ' checked'}><span>${esc(labelOf(m))}</span><small>${esc(needed(m.ps).map((p) => p.n).join(', '))}</small></label>`).join('') || `<p class="hint">${esc(t('Rien ici ne peut devenir un bloc simple.'))}</p>`}</div>
      <div class="insp-row"><button data-a="ok" class="primary">${esc(had ? t('Mettre à jour les blocs') : t('Créer les blocs'))}</button>${had ? `<button data-a="drop">${esc(t('Enlever de la liste'))}</button>` : ''}</div>`;
  };
  const heard = (e: MessageEvent) => {
    const m = e.data;
    if (m?.type === 'libApiList') (list = m.items), m.error ? wait(m.error) : showList();
    if (m?.type === 'libApi') {
      if (!m.api) return void ((body.innerHTML = `<p>${esc(t('Je n’ai pas trouvé de fonctions à mettre en blocs dans cette bibliothèque.'))}</p><div class="insp-row"><button data-a="back">‹ ${esc(t('Bibliothèques'))}</button></div>`));
      api = m.api;
      cls = Math.max(0, api!.classes.findIndex((c) => picks.some((p) => p.lib === api!.lib && isOf(p, c))));
      showApi();
    }
  };
  window.addEventListener('message', heard);
  box.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); };
  box.onchange = (e) => { const s = e.target as HTMLSelectElement; if (s.dataset.k === 'cls') (cls = Number(s.value)), showApi(); };
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), a = b?.dataset.a;
    if (e.target === box || a === 'close') return close();
    if (b?.dataset.lib) return wait(t('Je lis la bibliothèque…')), o.ask(b.dataset.lib);
    if (a === 'manage') return close(), o.manage();
    if (a === 'back') return showList();
    const ticks = Array.from(body.querySelectorAll<HTMLInputElement>('[data-m]'));
    if (a === 'all' || a === 'none') return ticks.forEach((x) => (x.checked = a === 'all'));
    if (!api || (a !== 'ok' && a !== 'drop')) return;
    const c = api.classes[cls], isNew = !picks.some((p) => p.lib === api!.lib && isOf(p, c)), field = body.querySelector<HTMLInputElement>('[data-k=model]'), model = c.models?.find((x) => x.name === field?.value.trim());
    if (a === 'ok' && c.models && !model) return field?.focus(), field?.setCustomValidity(t('Choisis un modèle de la liste')), void field?.reportValidity();
    picks = picks.filter((p) => !(p.lib === api!.lib && isOf(p, c)));
    if (a === 'drop') return close(), o.removed();
    const ms = c.methods.filter(usable), p: LibPick = { lib: api.lib, header: c.header ?? api.header, cls: model?.name ?? c.name, ...(c.ready ? { ready: c.ready } : {}), ctor: model?.ctor ?? c.ctors[Number(body.querySelector<HTMLSelectElement>('[data-k=ctor]')?.value ?? 0)] ?? [], ms: ticks.filter((x) => x.checked).map((x) => ms[Number(x.dataset.m)]) };
    if (!p.ms.length) return;
    picks.push(p);
    close();
    o.done(p, isNew);
  };
  wait(t('Je cherche les bibliothèques installées…'));
  o.ask();
}
