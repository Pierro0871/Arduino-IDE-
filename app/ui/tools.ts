/* The windows of the « Outils » menu: options of the board, Wi-Fi, several boards, compiled files, rescue, examples, projects of the IDE, complete projects. */
import { LOC } from './tr';
import { icon } from '../../webview/icons';
import type { Opt } from '../src/options';
import { CERT_BOARDS } from '../src/certs';
import { checkup } from './checkup';
import { boardFiles } from './boardfiles';
import { $, S, call, confirm_, esc, modal, toast, type Port } from './base';

/** What the rest of the window lends to the tools. */
export interface Shell {
  board(): string;
  full(): string;
  /** The board with its new options. */
  setFull(f: string): void;
  port(): string;
  /** Runs a compilation or a sending, and shows its result in the C++ page. */
  job(f: () => Promise<any>): Promise<any>;
  card(id: string, version?: string): Promise<boolean>;
  files(l: string[]): void;
  /** Puts a file in the program (a new tab, or its new text). */
  tab(name: string, text: string): Promise<void>;
  urls(l: string[]): void;
  set(name: string, value: unknown): void;
  debug(): void;
  /** The program of the project to the board. */
  send(): void;
  /** The numbers of the program as sliders, on the real board. */
  tune(): void;
  search(): void;
  page(name: string): void;
  space(): Promise<unknown> | void;
  split(): Promise<unknown> | void;
  compare(): Promise<unknown> | void;
  draw(): Promise<unknown> | void;
  /** The assembly made from the program, beside it. */
  mount(): void;
}
let sh: Shell;
export const setShell = (s: Shell) => (sh = s);
const portText = (p: Port) => `${p.address}${p.name && p.name !== 'Serial Port' ? ' · ' + p.name.replace('Serial Port (USB)', 'USB') : ''}`;
const esp32 = () => sh.board().startsWith('esp32:');
/** A button of a window that takes time: greyed, with its text. */
async function busy<T>(b: HTMLButtonElement, text: string, f: () => Promise<T>): Promise<T | undefined> {
  const was = b.innerHTML;
  (b.disabled = true), (b.innerHTML = `<span class="spin"></span>${esc(text)}`);
  try { return await f(); } catch { return undefined; } finally { (b.disabled = false), (b.innerHTML = was); }
}
const on = (d: HTMLElement, q: string, f: (b: HTMLButtonElement) => void) => { const b = d.querySelector<HTMLButtonElement>(q); if (b) b.onclick = () => f(b); };

type Tool = [id: string, icon: string, text: string, key?: string];
/** The tools by need. */
export const TOOLS: [string, Tool[]][] = [
  ['Envoyer', [['ota', 'wifi', 'Envoi par Wi-Fi…'], ['many', 'board', 'Envoyer à plusieurs cartes…'], ['prog', 'chip', 'Téléverser avec un programmateur…'], ['save', 'chip', 'Créer un fichier .bin ou .hex…'], ['send', 'upload', 'Envoyer un fichier .bin ou .hex…']]],
  ['Essayer et régler', [['tune', 'gear', 'Réglages en direct sur la carte…'], ['debug', 'pulse', 'Déboguer pas à pas'], ['draw', 'screen', 'Dessiner un écran…'], ['mount', 'wire', 'Montage d’après le code']]],
  ['Mon code', [['search', 'search', 'Chercher dans tous les fichiers…', 'Ctrl+Maj+F'], ['split', 'split', 'Ranger en plusieurs fichiers…'], ['space', 'chart', 'Où part la place…'], ['examples', 'book', 'Exemples…', 'Ctrl+E'], ['zip', 'library', 'Ajouter une bibliothèque .zip…']]],
  ['Mes projets', [['copies', 'clock', 'Copies de sûreté…'], ['pack', 'export', 'Enregistrer le projet complet…'], ['compare', 'copy', 'Comparer deux projets…'], ['ide', 'folder', 'Mes projets de l’Arduino IDE…'], ['cloud', 'export', 'Projets en ligne (Arduino Cloud)…']]],
  ['Ma carte', [['options', 'gear', 'Options de la carte…'], ['files', 'image', 'Fichiers dans l’ESP32…'], ['certs', 'check', 'Certificats et Wi-Fi de la carte…']]],
  ['Un problème ?', [['checkup', 'pulse', 'Bilan de ma carte…'], ['rescue', 'tools', 'Ma carte ne répond plus…'], ['report', 'warn', 'Signaler un problème…']]],
];
/** What serves this project now, with the reason: three at most. */
export function forNow(code: string, files: number, board: string, plugged: number, numbers: () => number): [string, string][] {
  const esp = board.startsWith('esp32:'), out: [string, string][] = [];
  if (plugged > 1) out.push(['many', `${plugged} cartes branchées`]);
  if (esp && /\b(?:LittleFS|SPIFFS|FFat)\b/.test(code)) out.push(['files', 'ton code lit des fichiers']);
  if (esp && /\bWiFi\.|\bwifi(?:Connecter|Creer|Portail)\(/.test(code)) out.push(['ota', 'ton projet a le Wi-Fi']);
  if (/\b(?:LiquidCrystal\w*|Adafruit_(?:SSD1306|SH110X|GFX|ST77\w+|ILI\w+)|U8G2\w*|U8X8\w*|TFT_eSPI)\b/.test(code)) out.push(['draw', 'ton projet a un écran']);
  if (files === 1 && code.split('\n').length > 250) out.push(['split', 'ton fichier est long']);
  if (board && out.length < 3) { const n = numbers(); if (n) out.push(['tune', n > 1 ? `${n} nombres à régler` : 'un nombre à régler']); }
  return out.slice(0, 3);
}
export function tool(id: string) {
  if (/^(options|ota|many|debug|pack|save|send|files|prog|certs|checkup|tune)$/.test(id) && !sh.board()) return toast('warn', 'Choisis d’abord une carte dans la page Code.');
  ({ report, prog: () => void programmer(), certs: () => void certs(), cloud: () => void cloud(), copies: () => void copies(), options, ota, many, debug: () => sh.debug(), tune: () => sh.tune(), examples, search: () => sh.search(), space: () => void sh.space(), split: () => void sh.split(), compare: () => void sh.compare(), draw: () => void sh.draw(), mount: () => sh.mount(), zip: () => void zip(), ide: () => void ide(), files: () => (esp32() ? void boardFiles(sh.board, sh.port, sh.tab) : toast('warn', 'Seuls les ESP32 gardent des fichiers. Choisis ta carte ESP32 dans la page Code.')), pack: () => void pack(), save: () => void saveBin(), send: () => void sendBin(), rescue, checkup: () => checkup(sh.full, sh.port, (a) => (a === 'cards' ? void sh.page('cartes') : tool(a)), sh.send) } as Record<string, () => void>)[id]?.();
}

/* ---------- a problem to tell ---------- */
/** The file is read before it is sent: what it holds is shown, and it stays here until the person sends it. */
function report() {
  const d = modal(`<h2>Signaler un problème</h2><p>L’appli prépare un fichier avec son journal et ses réglages. Il reste sur ton ordinateur : c’est toi qui l’envoies.</p>
    <label class="col">Que se passe-t-il ?<textarea id="rp-say" rows="3" placeholder="Quand je clique sur…, il se passe…"></textarea></label>
    <label class="big"><input type="checkbox" id="rp-proj"><span><b>Ajouter mon projet</b> Utile si le problème vient du programme ou du montage.</span></label>
    <p class="hint">${icon('check', 13)} Les mots de passe, les noms de Wi-Fi et ton nom d’utilisateur sont enlevés.</p>
    <details><summary>Voir ce qu’il contient</summary><pre class="scroll" id="rp-text"></pre></details>
    <footer><button data-v="">Annuler</button><button id="rp-web">Ouvrir la page GitHub</button><button class="main" id="rp-save">Enregistrer le fichier</button></footer>`, () => {});
  d.classList.add('wide');
  const make = (): Promise<string> => call('report', $<HTMLTextAreaElement>('#rp-say', d).value, $<HTMLInputElement>('#rp-proj', d).checked), pre = $('#rp-text', d), more = $<HTMLDetailsElement>('details', d);
  const draw = async () => { if (more.open) pre.textContent = await make(); };
  more.addEventListener('toggle', () => void draw());
  $('#rp-proj', d).onchange = () => void draw();
  let soon = 0;
  $('#rp-say', d).oninput = () => (clearTimeout(soon), (soon = window.setTimeout(() => void draw(), 500)));
  $('#rp-save', d).onclick = async () => { if (await call('reportSave', await make())) d.close(), toast('info', 'Rapport enregistré. Joins ce fichier à ton message pour l’envoyer.'); };
  $('#rp-web', d).onclick = () => void call('link', 'https://github.com/Pierro0871/Arduino-IDE-/issues/new?title=' + encodeURIComponent('Problème : ') + '&body=' + encodeURIComponent(($<HTMLTextAreaElement>('#rp-say', d).value || '(décris le problème)') + '\n\nGlisse ici le fichier du rapport.'));
}

/* ---------- options of the board ---------- */
async function options() {
  let list: Opt[] = await call('options', sh.board(), sh.port());
  if (!list.length) return toast('info', 'Cette carte n’a pas d’option.');
  const touched = new Set<string>(), KEEP = /^(CDCOnBoot|FlashMode|PSRAM|FlashSize)$/;
  const row = (o: Opt) => `<label class="opt"><span><b>${esc(o.label)}</b>${o.help ? `<small>${esc(o.help)}</small>` : ''}</span><select data-o="${esc(o.id)}">${o.values.map((v) => `<option value="${esc(v.v)}"${v.v === o.now ? ' selected' : ''}>${esc(v.label)}${v.v === o.dflt ? ' (de base)' : ''}</option>`).join('')}</select>${o.advised ? `<em data-tip="${esc(o.id)}"></em>` : ''}</label>`;
  const d = modal(`<h2>Options de la carte</h2><p class="hint">Gardées pour ce projet, et proposées aux suivants.</p><div class="row">${esp32() ? `<button data-a="read">${icon('usb', 15)}Lire ma carte</button>` : ''}<button data-a="tips" hidden>${icon('check', 15)}Mettre les réglages conseillés</button></div><div class="scroll" id="o-list"></div><footer><button data-a="base">Tout remettre de base</button><span class="fill"></span><button data-v="">Annuler</button><button class="main" data-a="ok">Garder</button></footer>`, () => {});
  d.classList.add('wide');
  const box = $('#o-list', d), val = (o: Opt) => $<HTMLSelectElement>(`[data-o="${o.id}"]`, box), tips = () => {
    let left = 0;
    for (const o of list) if (o.advised) {
      const same = val(o).value === o.advised, e = $(`[data-tip="${o.id}"]`, box);
      left += Number(!same);
      e.className = same ? 'yes' : '';
      e.innerHTML = same ? `${icon('check', 13)}Conseillé : ${esc(o.why)}` : `Conseillé : ${esc(o.values.find((v) => v.v === o.advised)!.label)}, ${esc(o.why)}`;
    }
    $('[data-a=tips]', d).hidden = !left;
  };
  const draw = () => { const rare = list.filter((o) => o.rare); box.innerHTML = list.filter((o) => !o.rare).map(row).join('') + (rare.length ? `<details><summary>Options rares (${rare.length})</summary>${rare.map(row).join('')}</details>` : ''); tips(); };
  draw();
  box.onchange = (e) => (touched.add((e.target as HTMLSelectElement).dataset.o!), tips());
  on(d, '[data-a=read]', (b) => void busy(b, 'Lecture de la carte…', async () => {
    const p = S.ports.find((x) => x.address === sh.port());
    if (!p) return toast('warn', 'Branche d’abord la carte en USB.');
    const s = await call('readBoard', p.address, p.vid === '303a'), now = new Map(list.map((o) => [o.id, val(o).value]));
    list = (await call('options', sh.board(), p.address)).map((o: Opt) => ({ ...o, now: now.get(o.id) ?? o.now }));
    draw();
    toast('info', `Carte lue : ${s.chip.toUpperCase()}${s.flash ? `, ${s.flash} Mo de mémoire` : ''}${s.psram ? `, ${s.psram} Mo de PSRAM` : ''}.`);
    if (s.chip !== sh.board().split(':')[2] && !(s.chip === 'esp32' && !/esp32[schp]\d/.test(sh.board()))) toast('warn', `La carte branchée est une ${s.chip.toUpperCase()} : choisis ce modèle dans la page Code.`);
  }));
  on(d, '[data-a=tips]', () => { for (const o of list) if (o.advised) (val(o).value = o.advised), touched.add(o.id); tips(); });
  on(d, '[data-a=base]', () => { for (const o of list) val(o).value = o.dflt; touched.clear(), tips(); });
  on(d, '[data-a=ok]', (b) => void busy(b, 'Un instant…', async () => {
    const o = Object.fromEntries(list.filter((x) => val(x).value !== x.dflt || (KEEP.test(x.id) && touched.has(x.id))).map((x) => [x.id, val(x).value]));
    sh.setFull(await call('setOptions', sh.board(), o));
    d.close();
    toast('info', 'Options gardées pour ce projet.');
  }));
}

/* ---------- Wi-Fi ---------- */
async function ota() {
  if (!esp32()) return toast('warn', 'L’envoi par Wi-Fi marche avec les ESP32. Choisis ta carte ESP32 dans la page Code.');
  const o = await call('otaOf');
  const d = modal(`<h2>Envoi par Wi-Fi</h2><ol class="steps"><li><b>Prépare la carte.</b> Arduino IDE ++ ajoute un petit fichier à ton projet. Ton programme ne change pas.
    <div class="form"${o.own ? ' hidden' : ''}><label>Nom du Wi-Fi<input data-f="ssid" value="${esc(o.ssid)}" maxlength="32" spellcheck="false"></label><label>Mot de passe du Wi-Fi<input data-f="key" type="password" value="${esc(o.key)}" maxlength="63"></label><label>Nom de la carte<input data-f="name" value="${esc(o.name || S.name)}" maxlength="30" spellcheck="false"></label><label>Mot de passe d’envoi (conseillé)<input data-f="password" type="password" value="${esc(o.password)}" maxlength="60" placeholder="Pour que toi seul puisses envoyer"></label></div>${o.own ? '<p class="note">Ton programme s’occupe déjà de l’envoi par Wi-Fi (ArduinoOTA).</p>' : ''}
    <div class="row">${o.own ? '' : `<button class="main" data-a="on">${o.on ? 'Mettre à jour' : 'Préparer'}</button>`}${o.on ? '<button data-a="off">Enlever</button>' : ''}</div></li>
    <li><b>Envoie une fois par le câble USB</b> avec « Téléverser ». Ensuite, la carte écrit son adresse dans la page Série : « Envoi par Wi-Fi pret : 192.168… ». Si tu l’écoutes à ce moment, Arduino IDE ++ la reprend tout seul.</li>
    <li><b>Donne cette adresse.</b> La carte apparaît alors dans la liste des ports : tu peux envoyer sans câble.<div class="row"><input data-f="address" value="${esc(o.address)}" placeholder="192.168.1.42" spellcheck="false"><button data-a="use">Utiliser cette adresse</button></div></li></ol>
    <p class="hint">Le nom et le mot de passe du Wi-Fi sont écrits dans le fichier envoi_wifi.cpp de ton projet. Ils sont effacés quand tu enregistres un projet complet. Il faut l’option « Partage de la mémoire » avec envoi par Wi-Fi, comme celle de base.</p><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  const f = (n: string) => $<HTMLInputElement>(`[data-f=${n}]`, d).value.trim();
  on(d, '[data-a=on]', (b) => void busy(b, 'Un instant…', async () => {
    if (!f('ssid')) return toast('warn', 'Écris le nom de ton Wi-Fi.');
    sh.files(await call('otaSet', { ssid: f('ssid'), key: f('key'), name: f('name'), password: f('password') }));
    toast('info', 'C’est prêt : envoie maintenant le programme une fois par le câble USB.');
    d.close();
  }));
  on(d, '[data-a=off]', async () => { sh.files(await call('otaSet', null)), S.ota = undefined, void call('remember', 'ota:' + S.folder, null), d.close(), sh.setFull(sh.full()), toast('info', 'Envoi par Wi-Fi enlevé du projet. La carte l’oublie au prochain envoi.'); });
  on(d, '[data-a=use]', () => {
    const address = f('address'), password = o.own ? o.pass : f('password');
    if (!/^[A-Za-z0-9][\w.-]+$/.test(address)) return toast('warn', 'Écris l’adresse donnée par la carte, par exemple 192.168.1.42.');
    S.ota = { address, password };
    localStorage.setItem('blocs-wifi-adresse', address); // the same one in the blocks
    void call('remember', 'ota:' + S.folder, S.ota);
    d.close();
    sh.setFull(sh.full());
    toast('info', 'Choisis « Wi-Fi » dans la liste des ports, puis « Téléverser ».');
  });
}

/* ---------- several boards ---------- */
function many() {
  if (S.ports.length < 2) return toast('warn', 'Branche au moins deux cartes en USB.');
  const base = sh.board(), other = (p: Port) => !!p.fqbn && p.fqbn !== base;
  const d = modal(`<h2>Envoyer à plusieurs cartes</h2><p class="hint">Le même programme va sur chaque carte cochée, l’une après l’autre. Il est compilé une seule fois, donc il faut le même modèle.</p>${S.ports.map((p) => `<label class="big"><input type="checkbox" value="${esc(p.address)}"${other(p) ? '' : ' checked'}><span><b>${esc(portText(p))}</b>${other(p) ? 'Pas le même modèle que celui choisi' : ''}</span></label>`).join('')}<footer><button data-v="">Annuler</button><button class="main" data-a="go">Envoyer</button></footer>`, () => {});
  on(d, '[data-a=go]', () => {
    const l = [...d.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value);
    if (!l.length) return toast('warn', 'Coche au moins une carte.');
    d.close();
    void sh.job(() => call('send', sh.full(), l));
  });
}

/* ---------- compiled files ---------- */
async function saveBin() { const r = await sh.job(() => call('saveBin', sh.full())); if (r?.saved) toast('info', `« ${r.saved} » est enregistré. Il s’envoie sans le programme : Outils, « Envoyer un fichier ».`); }
async function sendBin() {
  if (!sh.port()) return toast('warn', 'Aucune carte trouvée : branche-la en USB.');
  const r = await sh.job(() => call('sendBin', sh.full(), sh.port()));
  if (r?.ok) toast('info', `« ${r.name} » est sur la carte.`);
}

/* ---------- programmer ---------- */
const PROG: Record<string, string> = { arduinoasisp: 'Une carte Arduino (ArduinoISP)', arduinoasispatmega32u4: 'Une carte Leonardo ou Micro (ArduinoISP)', usbasp: 'USBasp', atmel_ice: 'Atmel-ICE', edbg: 'La sonde de la carte (prise « Programming »)', jlink: 'J-Link' };
/** These ones speak through a serial port, the others are found on the USB. */
const byPort = (id: string) => /asisp|stk500|buspirate/.test(id);
/** The program goes straight into the chip, as « Upload Using Programmer » does. */
async function programmer() {
  const board = sh.board(), list: { id: string; name: string }[] = /^esp/.test(board) ? [] : await call('programmers', board);
  if (!list.length) return toast('info', 'Cette carte ne s’envoie pas avec un programmateur : utilise « Téléverser ».');
  const last = (await call('remember', 'prog:' + board)) ?? (list.some((p) => p.id === 'arduinoasisp') ? 'arduinoasisp' : list[0].id), avr = /^arduino:avr/.test(board);
  const d = modal(`<h2>Téléverser avec un programmateur</h2><p>Le programme va directement dans la puce, sans passer par son chargeur (bootloader). Il démarre plus vite et a un peu plus de place.</p>
    <div class="form"><label>Programmateur<select data-f="prog">${list.map((p) => `<option value="${esc(p.id)}"${p.id === last ? ' selected' : ''}>${esc(PROG[p.id] ?? p.name)}</option>`).join('')}</select></label>
      <label data-of="port">Port du programmateur<select data-f="port">${S.ports.map((p) => `<option value="${esc(p.address)}"${p.address === sh.port() ? ' selected' : ''}>${esc(portText(p))}</option>`).join('') || '<option value="">Aucune carte branchée</option>'}</select></label></div>
    <div class="note"><p>${icon('warn', 15)} <b>Le chargeur est effacé.</b> Ensuite, « Téléverser » par le câble USB ne marche plus sur cette carte. Pour le retrouver : Outils, « Ma carte ne répond plus », « Regrave le chargeur ».</p></div>
    ${avr ? `<p class="hint" data-of="isp">Avec une carte Arduino comme programmateur : elle doit d’abord recevoir « ArduinoISP ». Les fils à poser sont dans Outils, « Ma carte ne répond plus ».</p>` : ''}
    <footer><button data-v="">Annuler</button><button class="main" data-a="go">Téléverser</button></footer>`, () => {});
  const prog = $<HTMLSelectElement>('[data-f=prog]', d), port = $<HTMLSelectElement>('[data-f=port]', d);
  const draw = () => { $('[data-of=port]', d).hidden = !byPort(prog.value); const i = d.querySelector<HTMLElement>('[data-of=isp]'); if (i) i.hidden = !/asisp/.test(prog.value); };
  prog.onchange = draw, draw();
  on(d, '[data-a=go]', () => {
    const p = byPort(prog.value) ? port.value : '';
    if (byPort(prog.value) && !p) return toast('warn', 'Branche d’abord le programmateur en USB.');
    void call('remember', 'prog:' + board, prog.value);
    d.close();
    void sh.job(() => call('sendProg', sh.full(), prog.value, p)).then((r) => { if (r?.ok) toast('info', 'Programme envoyé dans la puce. Il démarre tout de suite.'); });
  });
}

/* ---------- certificates of the sites, for the boards that keep them in their Wi-Fi chip ---------- */
/** What the tool of Arduino is doing, in the window that asked. */
export const fwSays = (text: string) => { const e = document.querySelector<HTMLElement>('dialog.certs .doing'); if (e) e.innerHTML = `<span class="spin"></span>${esc(text)}…`; };
async function certs() {
  const board = sh.board(), base = board.split(':').slice(0, 3).join(':');
  if (/^esp/.test(board)) return toast('info', 'Ta carte n’en a pas besoin : avec un ESP32 ou un ESP8266, le certificat se met dans le programme, ou client.setInsecure() pour un essai.');
  if (!CERT_BOARDS[base]) return toast('info', `Seulement pour les cartes Arduino avec Wi-Fi : ${Object.values(CERT_BOARDS).join(', ')}.`);
  const seen: string[] = await call('certSites'), kept: string[] = (await call('remember', 'certs')) ?? [], short = (s: string) => s.replace(/:443$/, '');
  const list = [...new Set([...seen, ...kept, 'arduino.cc:443'])], chosen = new Set(seen.length ? seen : kept);
  const d = modal(`<h2>Certificats : ${esc(CERT_BOARDS[base])}</h2><p>Pour parler à un site en sécurisé (https), cette carte vérifie son certificat. Coche les sites de ton programme : leurs certificats vont dans sa puce Wi-Fi.</p>
    <div class="row"><input class="fill" id="ct-new" placeholder="Un autre site, par exemple api.meteo.fr" aria-label="Ajouter un site" spellcheck="false"><button data-a="add">Ajouter</button></div>
    <div class="scroll" id="ct-list"></div>
    <p class="hint">Port : <b>${esc(sh.port() || 'aucune carte branchée')}</b>. Les anciens certificats de la carte sont remplacés, et son programme aussi : renvoie le tien ensuite.</p>
    <p class="doing" role="status"></p>
    <footer><button data-a="fw" title="Une version plus récente du programme de la puce Wi-Fi">Mettre à jour le Wi-Fi</button><span class="fill"></span><button data-v="">Fermer</button><button class="main" data-a="go">Envoyer dans la carte</button></footer>`, () => {});
  d.classList.add('certs');
  const input = $<HTMLInputElement>('#ct-new', d), say = $('.doing', d), go = $<HTMLButtonElement>('[data-a=go]', d);
  const draw = () => { $('#ct-list', d).innerHTML = list.map((s) => `<label class="big"><input type="checkbox" value="${esc(s)}"${chosen.has(s) ? ' checked' : ''}><span><b>${esc(short(s))}</b>${seen.includes(s) ? ' Dans ton programme' : ''}</span></label>`).join(''); go.disabled = !chosen.size; };
  const add = () => {
    const m = /^(?:https?:\/\/)?([a-z0-9.-]+\.[a-z]{2,})(:\d+)?(?:\/.*)?$/i.exec(input.value.trim());
    if (!m) return toast('warn', 'Écris une adresse de site, par exemple api.meteo.fr');
    const s = m[1].toLowerCase() + (m[2] ?? ':443');
    if (!list.includes(s)) list.unshift(s);
    chosen.add(s), (input.value = ''), draw();
  };
  draw();
  $('#ct-list', d).onchange = (e) => { const i = e.target as HTMLInputElement; i.checked ? chosen.add(i.value) : chosen.delete(i.value); go.disabled = !chosen.size; };
  input.onkeydown = (e) => { if (e.key === 'Enter') e.preventDefault(), add(); };
  on(d, '[data-a=add]', add);
  const work = async (name: string, args: unknown[], done: string) => {
    if (!sh.port()) return toast('warn', 'Branche d’abord la carte en USB.');
    d.querySelectorAll('button').forEach((b) => (b.disabled = true));
    d.oncancel = (e) => e.preventDefault(); // the chip must not be left half written
    const r = await sh.job(() => call(name, sh.full(), sh.port(), ...args)).catch(() => undefined);
    d.oncancel = null, d.querySelectorAll('button').forEach((b) => (b.disabled = false)), (go.disabled = !chosen.size);
    say.innerHTML = r?.ok ? `${icon('check', 15)} ${esc(done)} <button data-a="mine">Renvoyer mon programme</button>` : `${icon('warn', 15)} ${esc(r?.why || 'Cela n’a pas marché.')}`;
    if (r?.ok) on(d, '[data-a=mine]', () => { d.close(); sh.send(); });
  };
  on(d, '[data-a=go]', () => { void call('remember', 'certs', [...chosen]); void work('certSend', [[...chosen]], chosen.size > 1 ? 'Certificats envoyés.' : 'Certificat envoyé.'); });
  on(d, '[data-a=fw]', () => void work('wifiProgram', [], 'Le Wi-Fi de la carte est à jour.'));
}

/* ---------- projects on the Internet ---------- */
async function cloud() {
  const r: { list: { file: string; name: string; at: number; files: number }[]; synced: { name: string; dir: string }[] } = await call('cloudList'), now = S.settings.projects;
  const d = modal(`<h2>Projets en ligne</h2>
    <h3>Le même projet sur tous mes ordinateurs</h3>
    ${r.synced.length ? `<p>Mets le dossier de tes projets dans un dossier en ligne : tout suit tout seul.</p>${r.synced.map((s, i) => `<div class="row"><span class="fill"><b>${esc(s.name)}</b> <span class="hint">${esc(s.dir)}</span></span>${now === s.dir ? `${icon('check', 15)} Choisi` : `<button data-sync="${i}">Utiliser</button>`}</div>`).join('')}<p class="hint">Les projets déjà faits restent où ils sont et s’ouvrent toujours. N’ouvre pas le même projet sur deux ordinateurs à la fois.</p>` : '<p class="hint">Avec OneDrive, Google Drive ou Dropbox installé sur cet ordinateur, tes projets peuvent suivre tout seuls. Aucun n’a été trouvé ici.</p>'}
    <h3>Arduino Cloud</h3>
    <p>Arduino réserve la liaison directe à ses propres logiciels. L’échange passe donc par son site, avec un fichier.</p>
    <div class="row"><span class="fill">Envoyer ce projet vers Arduino Cloud</span><button data-a="out">Préparer le fichier</button></div><div id="cl-out" role="status"></div>
    <div class="row"><span class="fill">Reprendre un projet d’Arduino Cloud</span><button data-a="site">Ouvrir le site</button><button data-a="pick">Choisir un fichier…</button></div>
    <p class="hint">Sur le site, le menu « … » du projet le télécharge. Il apparaît ensuite ici.</p>
    <div class="scroll" id="cl-list">${r.list.map((p, i) => `<button data-i="${i}">${icon('book', 15)} <b>${esc(p.name)}</b> <span class="hint">${p.files > 1 ? `${p.files} fichiers · ` : ''}téléchargé le ${new Date(p.at).toLocaleDateString(LOC, { day: 'numeric', month: 'long' })}</span></button>`).join('')}</div>
    <footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide', 'cloud');
  const site = () => void call('link', 'https://app.arduino.cc/sketches');
  on(d, '[data-a=site]', site);
  on(d, '[data-a=pick]', async () => { if (await call('cloudOpen').catch(() => false)) d.close(); });
  on(d, '[data-a=out]', (b) => void busy(b, 'Un instant…', async () => {
    const f: { file: string; long: boolean; secret: boolean } = await call('cloudSave');
    $('#cl-out', d).innerHTML = `<div class="note"><p>${icon('check', 15)} <b>${esc(f.file)}</b> est dans tes Téléchargements.</p><p>1. Ouvre le site et connecte-toi. 2. Clique sur « Create », puis « Import local file ». 3. Choisis ce fichier.</p>
      <p class="hint">Les mots de passe d’arduino_secrets.h ne partent pas : le site te les redemande.</p>${f.secret ? `<p class="warn">${icon('warn', 15)} Ton programme semble contenir un mot de passe écrit en clair. Enlève-le avant d’envoyer si tu partages ce projet.</p>` : ''}${f.long ? `<p class="warn">${icon('warn', 15)} Le nom de ce projet dépasse 32 lettres : le site peut le refuser.</p>` : ''}
      <button class="main" data-a="site">Ouvrir le site</button></div>`;
    $<HTMLButtonElement>('#cl-out [data-a=site]', d).onclick = site;
  }));
  $('#cl-list', d).onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) void call('cloudOpen', r.list[Number(b.dataset.i)].file).then(() => d.close()); };
  d.querySelectorAll<HTMLElement>('[data-sync]').forEach((b) => (b.onclick = () => { const s = r.synced[Number(b.dataset.sync)]; sh.set('projects', s.dir); d.close(); toast('info', `Tes nouveaux projets iront dans ${s.name}.`); }));
}

/* ---------- debugger: which probe ---------- */
export interface Ways { ok: boolean; own: boolean; probes: { id: string; name: string }[] }
/** The probe of the boards that are not ESP32: its own (Zero), or one plugged to it. Undefined: given up. */
export async function probeFor(board: string, w: Ways): Promise<string | undefined> {
  const last = await call('remember', 'probe:' + board);
  return new Promise((done) => {
    const l = [...(w.own ? [{ id: '', name: 'Celle de la carte : prise USB « Programming »' }] : []), ...w.probes];
    const d = modal(`<h2>Déboguer avec une sonde</h2><p>${w.own ? 'La Zero a déjà sa sonde : branche la prise marquée « Programming ».' : 'Cette carte a besoin d’une sonde entre elle et l’ordinateur : Atmel-ICE, J-Link ou une autre du même genre.'}</p>
      ${l.map((p, i) => `<label class="big"><input type="radio" name="probe" value="${esc(p.id)}"${(last === null || last === undefined ? i === 0 : last === p.id) ? ' checked' : ''}><span><b>${esc(p.name)}</b></span></label>`).join('')}
      ${w.own ? '' : '<p class="hint">Fils de la sonde : SWDIO, SWCLK, RESET, GND et la référence 3,3 V. Garde aussi la carte branchée en USB : le programme part par là.</p>'}
      <footer><button data-v="">Annuler</button><button class="main" data-a="go">Déboguer</button></footer>`, () => done(undefined));
    on(d, '[data-a=go]', () => { const v = d.querySelector<HTMLInputElement>('input:checked')?.value ?? ''; void call('remember', 'probe:' + board, v); done(v); d.close(); });
  });
}

/* ---------- rescue ---------- */
function rescue() {
  const avr = /^arduino:avr/.test(sh.board()), esp = /^esp/.test(sh.board()), nano = /nano/.test(sh.board());
  const d = modal(`<h2>Ma carte ne répond plus</h2><div class="seg"><button data-k="esp"${avr ? '' : ' class="on"'}>ESP32, ESP8266</button><button data-k="avr"${avr ? ' class="on"' : ''}>Uno, Nano, Mega</button></div><p class="hint">Essaie dans l’ordre, et arrête-toi dès que ça marche.</p>
    <ol class="steps" data-of="esp"${avr ? ' hidden' : ''}><li><b>Débranche tout, sauf l’USB.</b> Un fil sur une broche de démarrage (0, 2, 12, 15 sur ESP32 ; 2, 8, 9 sur C3) bloque la carte. Essaie aussi un autre câble : beaucoup ne font que charger.</li>
      <li><b>Mets la carte en attente de programme.</b> Garde BOOT enfoncé, appuie une fois sur RST (ou EN), puis lâche BOOT. Envoie ton programme, puis appuie sur RST.</li>
      <li><b>Efface toute la mémoire.</b> Utile si la carte redémarre sans arrêt. Le programme et les réglages gardés sur la carte disparaissent.<div class="row"><select data-f="port">${S.ports.map((p) => `<option value="${esc(p.address)}"${p.address === sh.port() ? ' selected' : ''}>${esc(portText(p))}</option>`).join('') || '<option value="">Aucune carte branchée</option>'}</select><button data-a="erase">Tout effacer…</button></div></li>
      <li><b>Essaie un programme simple.</b> S’il marche, le problème vient de ton programme.<div class="row"><button data-a="blink">Ouvrir « Blink »</button></div></li>
      <li><b>Vérifie les options.</b> « Lecture de la mémoire : DIO » et « Vitesse d’envoi : 115200 » règlent beaucoup de cas.<div class="row"><button data-a="options"${esp ? '' : ' disabled'}>Options de la carte…</button></div></li></ol>
    <ol class="steps" data-of="avr"${avr ? '' : ' hidden'}><li><b>Débranche tout, sauf l’USB.</b> Surtout les broches 0 et 1 : elles servent à l’envoi. Essaie aussi un autre câble.</li>
      <li><b>Nano : essaie l’ancien chargeur.</b> C’est le cas le plus fréquent avec les Nano peu chères.<div class="row"><button data-a="old"${nano ? '' : ' disabled title="Choisis d’abord « Arduino Nano » dans la page Code"'}>Choisir l’ancien chargeur</button></div></li>
      <li><b>Appuie sur RESET au bon moment :</b> juste quand « Envoi sur la carte » s’affiche.</li>
      <li><b>Regrave le chargeur (bootloader)</b> avec une deuxième carte Arduino Uno ou Nano.
        <ol><li>Branche la bonne carte en USB et envoie-lui le programme « ArduinoISP ». <button data-a="isp">Ouvrir ArduinoISP</button></li><li>Relie les deux cartes :<table><tr><th>Bonne carte</th><td>5V</td><td>GND</td><td>10</td><td>11</td><td>12</td><td>13</td></tr><tr><th>À réparer (Uno, Nano)</th><td>5V</td><td>GND</td><td>RESET</td><td>11</td><td>12</td><td>13</td></tr><tr><th>À réparer (Mega)</th><td>5V</td><td>GND</td><td>RESET</td><td>51</td><td>50</td><td>52</td></tr></table></li>
        <li>Choisis dans la page Code le modèle <b>à réparer</b> et le port de la <b>bonne</b> carte, puis :<div class="row"><select data-f="prog"><option value="">Lecture…</option></select><button data-a="burn">Graver…</button></div></li></ol></li></ol><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  $('.seg', d).onclick = (e) => { const k = (e.target as HTMLElement).dataset.k; if (!k) return; d.querySelectorAll<HTMLElement>('[data-of]').forEach((x) => (x.hidden = x.dataset.of !== k)); d.querySelectorAll<HTMLElement>('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); };
  const prog = $<HTMLSelectElement>('[data-f=prog]', d);
  if (avr) void call('programmers', sh.board()).then((l: { id: string; name: string }[]) => { prog.innerHTML = l.map((p) => `<option value="${esc(p.id)}"${p.id === 'arduinoasisp' ? ' selected' : ''}>${esc(p.id === 'arduinoasisp' ? 'Une carte Arduino (ArduinoISP)' : p.name)}</option>`).join(''); }).catch(() => {});
  else prog.innerHTML = '<option value="">Choisis d’abord une Uno, Nano ou Mega</option>';
  on(d, '[data-a=erase]', async (b) => {
    const port = $<HTMLSelectElement>('[data-f=port]', d).value;
    if (!port) return toast('warn', 'Branche d’abord la carte en USB.');
    if (!(await confirm_(`Effacer toute la mémoire de la carte sur ${port} ? Son programme et ses réglages seront perdus.`, 'Tout effacer'))) return;
    const r = await busy(b, 'Effacement…', () => call('erase', port));
    if (r) toast(r.ok ? 'info' : 'error', r.ok ? 'Mémoire effacée. Envoie maintenant un programme.' : r.text);
  });
  const example = async (n: string) => { const l = await call('examples'), e = l.find((x: any) => x.mine && x.name === n); if (e) d.close(), await call('openExample', e.id); };
  on(d, '[data-a=blink]', () => void example('Blink')), on(d, '[data-a=isp]', () => void example('ArduinoISP'));
  on(d, '[data-a=options]', () => (d.close(), void options()));
  on(d, '[data-a=old]', async () => { sh.setFull(await call('setOptions', sh.board(), { cpu: 'atmega328old' })), toast('info', 'Ancien chargeur choisi : essaie d’envoyer.'); });
  on(d, '[data-a=burn]', async (b) => {
    if (!prog.value) return toast('warn', 'Choisis dans la page Code le modèle de la carte à réparer.');
    if (!(await confirm_('Graver le chargeur ? Le programme de la carte à réparer sera effacé.', 'Graver'))) return;
    const r = await busy(b, 'Gravure…', () => call('bootloader', sh.full(), prog.value, sh.port()));
    if (r) toast(r.ok ? 'info' : 'error', r.ok ? 'Chargeur gravé. Débranche les fils et essaie d’envoyer un programme par USB.' : r.text);
  });
}

/* ---------- examples ---------- */
const GROUPS: Record<string, string> = { '01.Basics': 'Pour commencer', '02.Digital': 'Tout ou rien : boutons, sons', '03.Analog': 'Valeurs : potentiomètres, lumière', '04.Communication': 'Parler avec l’ordinateur', '05.Control': 'Conditions et répétitions', '06.Sensors': 'Capteurs', '07.Display': 'Affichage', '08.Strings': 'Textes', '09.USB': 'Clavier et souris USB (Leonardo, Micro)', '10.StarterKit_BasicKit': 'Projets du kit Arduino', '11.ArduinoISP': 'Réparer une autre carte' };
const TEXT: Record<string, string> = {
  AnalogReadSerial: 'Lire un potentiomètre et l’écrire à l’écran', BareMinimum: 'Le programme vide', Blink: 'Faire clignoter une LED', DigitalReadSerial: 'Lire un bouton et l’écrire à l’écran', Fade: 'Allumer une LED en douceur', ReadAnalogVoltage: 'Mesurer une tension en volts',
  BlinkWithoutDelay: 'Clignoter sans bloquer le programme (millis)', Button: 'Allumer une LED avec un bouton', Debounce: 'Bouton sans rebonds', DigitalInputPullup: 'Bouton sans résistance', StateChangeDetection: 'Compter les appuis d’un bouton', toneKeyboard: 'Petit piano avec trois capteurs', toneMelody: 'Jouer une mélodie', toneMultiple: 'Notes sur plusieurs haut-parleurs', tonePitchFollower: 'Un son qui suit un capteur',
  AnalogInOutSerial: 'Un potentiomètre règle une LED', AnalogInput: 'Un potentiomètre règle la vitesse du clignotement', AnalogWriteMega: 'Douze LED l’une après l’autre (Mega)', Calibration: 'Régler un capteur au démarrage', Fading: 'LED qui respire', Smoothing: 'Moyenne pour une mesure stable',
  ASCIITable: 'Les codes de toutes les lettres', Dimmer: 'Régler une LED depuis l’ordinateur', Graph: 'Tracer une courbe', Midi: 'Jouer des notes MIDI', MultiSerial: 'Relier deux ports série (Mega)', PhysicalPixel: 'Allumer une LED depuis l’ordinateur', ReadASCIIString: 'Recevoir trois nombres séparés par des virgules', SerialCallResponse: 'Répondre à une demande', SerialCallResponseASCII: 'Répondre à une demande, en texte', SerialEvent: 'Recevoir une ligne entière', SerialPassthrough: 'Faire passer un port série vers l’autre', VirtualColorMixer: 'Envoyer trois valeurs à la fois',
  Arrays: 'Allumer des LED dans l’ordre d’un tableau', ForLoopIteration: 'Chenillard avec « for »', IfStatementConditional: 'Agir quand une valeur dépasse un seuil', WhileStatementConditional: 'Répéter tant qu’un bouton est appuyé', switchCase: 'Quatre niveaux de lumière', switchCase2: 'Une lettre reçue allume une LED',
  ADXL3xx: 'Accéléromètre ADXL', Knock: 'Détecter un coup avec un piézo', Memsic2125: 'Accéléromètre Memsic', Ping: 'Mesurer une distance (ultrasons)', RowColumnScanning: 'Matrice de LED 8×8', barGraph: 'Barre de dix LED',
  CharacterAnalysis: 'Reconnaître une lettre, un chiffre, un signe', StringAdditionOperator: 'Coller des textes', StringAppendOperator: 'Ajouter à un texte', StringCaseChanges: 'Majuscules et minuscules', StringCharacters: 'Lire et changer une lettre', StringComparisonOperators: 'Comparer des textes', StringConstructors: 'Fabriquer un texte', StringIndexOf: 'Trouver un mot', StringLength: 'Longueur d’un texte', StringLengthTrim: 'Enlever les espaces autour', StringReplace: 'Remplacer un mot', StringStartsWithEndsWith: 'Début et fin d’un texte', StringSubstring: 'Prendre un morceau', StringToInt: 'Changer un texte en nombre',
  KeyboardLogout: 'Fermer la session de l’ordinateur', KeyboardMessage: 'Écrire un message', KeyboardReprogram: 'La carte se reprogramme elle-même', KeyboardSerial: 'Taper ce que reçoit la carte', KeyboardAndMouseControl: 'Clavier et souris avec cinq boutons', ButtonMouseControl: 'Souris avec cinq boutons', JoystickMouseControl: 'Souris avec un joystick',
  p02_SpaceshipInterface: 'Tableau de bord de vaisseau', p03_LoveOMeter: 'Thermomètre de l’amour', p04_ColorMixingLamp: 'Lampe qui mélange les couleurs', p05_ServoMoodIndicator: 'Aiguille à servomoteur', p06_LightTheremin: 'Instrument de musique à lumière', p07_Keyboard: 'Clavier de musique', p08_DigitalHourglass: 'Sablier à LED', p09_MotorizedPinwheel: 'Moulin à moteur', p10_Zoetrope: 'Dessin animé qui tourne', p11_CrystalBall: 'Boule de cristal (écran LCD)', p12_KnockLock: 'Serrure qui s’ouvre en toquant', p13_TouchSensorLamp: 'Lampe tactile', p14_TweakTheArduinoLogo: 'Changer un dessin sur l’ordinateur', p15_HackingButtons: 'Commander une télécommande', ArduinoISP: 'Change cette carte en programmateur',
};
const plainText = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let exampleNow = '';
export async function examples() {
  const d = modal(`<h2>Exemples</h2><input id="x-find" placeholder="Chercher : bouton, servo, écran…" spellcheck="false"><div id="x"><div class="scroll" id="x-list"><p class="wait"><span class="spin"></span>Lecture des bibliothèques…</p></div><pre id="x-text">Choisis un exemple pour le lire.</pre></div><footer><span class="hint fill">L’exemple s’ouvre dans un nouveau projet.</span><button data-v="">Fermer</button><button class="main" data-a="open" disabled>Ouvrir</button></footer>`, () => {});
  d.classList.add('huge');
  const list: { id: string; name: string; group: string; mine: boolean }[] = await call('examples'), q = $<HTMLInputElement>('#x-find', d), box = $('#x-list', d), open = $<HTMLButtonElement>('[data-a=open]', d);
  const draw = () => {
    const w = plainText(q.value).split(/\s+/).filter(Boolean), hit = list.filter((e) => { const t = plainText(`${e.name} ${e.group} ${e.mine ? `${TEXT[e.name] ?? ''} ${GROUPS[e.group] ?? ''}` : ''}`); return w.every((x) => t.includes(x)); }), groups = new Map<string, typeof list>();
    for (const e of hit) groups.set((e.mine ? 'A' : 'B') + e.group, [...(groups.get((e.mine ? 'A' : 'B') + e.group) ?? []), e]);
    box.innerHTML = [...groups].map(([g, l]) => `<details${w.length || g === 'A01.Basics' ? ' open' : ''}><summary>${esc(l[0].mine ? GROUPS[l[0].group] ?? l[0].group : l[0].group)} <small>${l.length}</small></summary>${l.map((e) => `<button data-id="${e.id}"${e.id === exampleNow ? ' aria-current="true"' : ''}><b>${esc(e.mine ? TEXT[e.name] ?? e.name : e.name)}</b>${e.mine && TEXT[e.name] ? `<small>${esc(e.name)}</small>` : ''}</button>`).join('')}</details>`).join('') || '<p class="hint">Aucun exemple trouvé. Installe une bibliothèque pour avoir les siens.</p>';
  };
  exampleNow = '';
  draw();
  q.oninput = draw, q.focus();
  const pick = () => void call('openExample', exampleNow).then(() => d.close());
  box.onclick = async (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); if (!b) return; exampleNow = b.dataset.id!, box.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current')), b.setAttribute('aria-current', 'true'), (open.disabled = false); const id = exampleNow, t = await call('exampleText', id); if (id === exampleNow) ($('#x-text', d).textContent = t), ($('#x-text', d).scrollTop = 0); };
  box.ondblclick = (e) => { if ((e.target as HTMLElement).closest('[data-id]')) pick(); };
  open.onclick = pick;
}

/* ---------- libraries in .zip ---------- */
export async function zip(file?: string) {
  if (file && !(await confirm_(`Ajouter la bibliothèque « ${file.split(/[\\/]/).pop()} » ? Ajoute seulement des fichiers dont tu connais l’origine.`, 'Ajouter'))) return;
  const r = await call('zipLib', file);
  if (r) toast(r.ok ? 'info' : 'error', r.ok ? `Bibliothèque « ${r.name} » ajoutée. Ses exemples sont dans Outils, Exemples.` : `Impossible : ${r.text}.`);
}

/* ---------- the projects of the Arduino IDE ---------- */
export async function ide() {
  const r: { sketches: { dir: string; name: string; at: number }[]; urls: string[]; root?: string } = await call('ide'), urls = r.urls.filter((u) => !S.settings.urls.includes(u));
  if (!r.sketches.length && !urls.length) return toast('info', `Aucun projet trouvé${r.root ? ' dans ' + r.root : ' : l’Arduino IDE ne semble pas installé ici'}.`);
  const d = modal(`<h2>Mes projets de l’Arduino IDE</h2><p class="hint">Ils restent à leur place${r.root ? ` (${esc(r.root)})` : ''} : tu peux continuer à les ouvrir dans les deux.</p>${urls.length ? `<div class="note"><p>Tu avais aussi ajouté ${urls.length > 1 ? 'ces adresses de cartes' : 'cette adresse de cartes'} dans l’IDE :<br>${urls.map(esc).join('<br>')}</p><button data-a="urls">Reprendre</button></div>` : ''}<input id="i-find" placeholder="Chercher un projet" spellcheck="false"><div class="scroll pick" id="i-list"></div><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide');
  const q = $<HTMLInputElement>('#i-find', d), draw = () => { const w = plainText(q.value); $('#i-list', d).innerHTML = r.sketches.map((s, i) => [s, i] as const).filter(([s]) => plainText(s.name).includes(w)).slice(0, 200).map(([s, i]) => `<button data-i="${i}" title="${esc(s.dir)}"><b>${esc(s.name)}</b><small>${new Date(s.at).toLocaleDateString(LOC)}</small></button>`).join('') || '<p class="hint">Aucun projet.</p>'; };
  draw();
  q.oninput = draw;
  $('#i-list', d).onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) d.close(), void call('openPath', r.sketches[Number(b.dataset.i)].dir); };
  on(d, '[data-a=urls]', (b) => (sh.urls([...S.settings.urls, ...urls]), b.closest('.note')!.remove(), toast('info', 'Adresses reprises : leurs cartes sont dans la page Cartes.')));
}
/** Once, when the IDE has projects here. */
export async function meetIde() {
  if (await call('remember', 'ideSeen')) return;
  const n = (await call('ide')).sketches.length;
  if (!n) return;
  void call('remember', 'ideSeen', true);
  toast('info', `${n} projet${n > 1 ? 's' : ''} de l’Arduino IDE trouvé${n > 1 ? 's' : ''} sur ce PC.`, ['Voir'], (v) => v && void ide());
}

/* ---------- complete project ---------- */
async function pack() {
  const r = await sh.job(() => call('savePack', sh.full()));
  if (!r?.saved) return;
  toast('info', `« ${r.saved} » contient le programme, la carte, ses options et ${r.count ? `${r.count} bibliothèque${r.count > 1 ? 's' : ''}` : 'aucune bibliothèque'}. Double-clique dessus sur un autre PC pour l’ouvrir.${r.wifi ? ' Le nom et les mots de passe Wi-Fi n’y sont pas.' : ''}`);
  if (!r.compiled) toast('warn', 'Le programme a des erreurs : la liste des bibliothèques peut être incomplète.');
}
/** A complete project was opened: what is missing on this computer. */
export function unpack(m: { core?: string; libs: { name: string; version: string; files?: object }[]; other: { name: string; here: string; there: string }[]; urls: string[] }) {
  const need = m.core || m.libs.length, d = modal(`<h2>${need ? 'Il manque des choses pour ce projet' : 'Versions différentes'}</h2>${need ? `<ul>${m.core ? `<li>Carte <b>${esc(m.core)}</b>${m.urls.length ? `<br><small>Adresse ajoutée aux réglages : ${m.urls.map(esc).join(', ')}</small>` : ''}</li>` : ''}${m.libs.map((l) => `<li>Bibliothèque <b>${esc(l.name)}</b> ${esc(l.version)}${l.files ? '<br><small>Fournie dans le projet, pas par Arduino : installe-la seulement si tu fais confiance à la personne qui l’envoie.</small>' : ''}</li>`).join('')}</ul>` : ''}${m.other.length ? `<p class="hint">Autres versions que sur l’autre PC, en général sans problème : ${m.other.map((o) => `${esc(o.name)} ${esc(o.here)} au lieu de ${esc(o.there)}`).join(', ')}.</p>` : ''}<footer><button data-v="">${need ? 'Plus tard' : 'D’accord'}</button>${need ? '<button class="main" data-v="1">Installer</button>' : ''}</footer>`, async (v) => {
    if (v !== '1') return;
    if (m.urls.length) sh.urls([...S.settings.urls, ...m.urls]);
    if (m.core && !(await sh.card(m.core))) return;
    const r = m.libs.length ? await call('installPack', { libs: m.libs }) : { bad: [] };
    r.bad.length ? toast('error', `Pas installé : ${r.bad.join(', ')}.`) : toast('info', 'Tout est installé : le projet est prêt.');
  });
  return d;
}

/* ---------- dated copies in another folder ---------- */
async function copies(name?: string): Promise<void> {
  const c = await call('copies', name), mine = c.name === c.mine;
  $('dialog.copies')?.remove();
  const day = (at: number) => { const d = new Date(at), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400e3); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : d.toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}) }); };
  const hour = (at: number) => new Date(at).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }), ko = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1048576).toFixed(1).replace('.', ',')} Mo`);
  let last = '';
  const rows = c.list.map((x: any) => `${day(x.at) !== last ? `<small>${esc((last = day(x.at)))}</small>` : ''}<div class="copy"><b>${hour(x.at)}</b><span>${x.files} fichier${x.files > 1 ? 's' : ''}, ${ko(x.size)}${x.hand ? ' · faite à la main' : ''}</span>${mine ? `<button data-back="${esc(x.id)}">Revenir à cette date</button>` : ''}<button data-open="${esc(x.id)}">Ouvrir à part</button></div>`).join('');
  const d = modal(`<h2>Copies de sûreté</h2><p class="hint">Une copie datée de tes projets dans un autre dossier : OneDrive, une clé USB… Elle se fait toute seule quand quelque chose a changé, toutes les dix minutes, et quand tu quittes le projet.</p>
    <div class="row"><input readonly value="${esc(c.dir)}" placeholder="Aucun dossier choisi" aria-label="Dossier des copies"><button data-a="dir"${c.dir ? '' : ' class="main"'}>${icon('folder', 15)}Choisir…</button></div>
    ${c.dir && !c.there ? `<p class="warn">${icon('warn', 15)} Ce dossier n’est pas là. Si c’est une clé, branche-la.</p>` : ''}
    ${c.dir ? `<div class="row"><label><input type="checkbox" data-a="on"${c.on ? ' checked' : ''}> Copier tout seul</label><span class="fill"></span><button data-a="now"${c.there ? '' : ' disabled'}>${icon('copy', 15)}Copier maintenant</button></div>` : ''}
    ${c.projects.length ? `<div class="row"><label>Projet <select data-a="which">${[...new Set([...(c.mine ? [c.mine] : []), ...c.projects])].map((n: any) => `<option${n === c.name ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>` : ''}
    <div class="copy-list">${rows || (c.dir ? '<p class="hint">Pas encore de copie de ce projet.</p>' : '')}</div><footer><button data-v="">Fermer</button></footer>`, () => {});
  d.classList.add('wide', 'copies');
  const again = (n?: string) => (d.close(), copies(n));
  on(d, '[data-a=dir]', async () => { const dir = await call('pickFolder'); if (dir) await call('copySet', { dir, on: true }), await call('copyNow').catch(() => null), await again(); });
  on(d, '[data-a=now]', (b) => void busy(b, 'Copie…', async () => { const r = await call('copyNow'); toast('info', r ? 'Projet copié.' : 'Rien n’a changé depuis la dernière copie.'); await again(); }));
  d.querySelector<HTMLInputElement>('[data-a=on]')?.addEventListener('change', (e) => void call('copySet', { dir: c.dir, on: (e.target as HTMLInputElement).checked }));
  d.querySelector<HTMLSelectElement>('[data-a=which]')?.addEventListener('change', (e) => void again((e.target as HTMLSelectElement).value));
  $('.copy-list', d).onclick = async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'), x = c.list.find((y: any) => y.id === (b?.dataset.back ?? b?.dataset.open));
    if (!b || !x) return;
    if (b.dataset.back && !(await confirm_(`Remettre le projet comme le ${new Date(x.at).toLocaleDateString(LOC)} à ${hour(x.at)} ? Le projet actuel est copié avant.`, 'Revenir'))) return;
    d.close();
    await call(b.dataset.back ? 'copyBack' : 'copyOpen', c.name, x.id);
    toast('info', b.dataset.back ? 'Projet remis à cette date. Ce que tu avais avant est la dernière copie de la liste.' : 'Copie ouverte comme un nouveau projet.');
  };
}
