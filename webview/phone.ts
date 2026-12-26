/* The simulated phone: it shows the web page of the ESP32, its notifications and its Bluetooth, and it plays the Wi-Fi
 * box and the Internet. It talks with the program through Serial3 (see netgen.ts). */
import type { AVRRunner } from './simulator';
import { DAY_POINTS, WebPage, WEB_CSS, pageClient, pageSpec } from './webpage';
import { WEATHER } from './netgen';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
type Tab = 'wifi' | 'page' | 'net' | 'bt' | 'notif' | 'now';
const SIM_DAY = 2;
/** What the user set stays for the next simulation. */
const world = { box: true, weather: ['18.5', '62', '12', '0', '1', '22', '11'], net: {} as Record<string, string>, home: '', sent: {} as Record<string, string> };
const AROUND = ['MaBox', 'Freebox-7A2C', 'Livebox-Voisin'];
const SKY: [string, string][] = [['☀ soleil', '0'], ['🌤 éclaircies', '1'], ['☁ nuages', '3'], ['🌫 brouillard', '45'], ['🌧 pluie', '61'], ['🌦 averses', '80'], ['❄ neige', '71'], ['⛈ orage', '95']];

/** Makes a window follow the mouse by its head. */
export function dragWindow(el: HTMLElement, head: HTMLElement) {
  head.onpointerdown = (e) => {
    if ((e.target as HTMLElement).closest('button,select,input,label')) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = (m) => {
      el.style.left = Math.max(0, Math.min(window.innerWidth - 60, m.clientX - dx)) + 'px';
      el.style.top = Math.max(0, Math.min(window.innerHeight - 40, m.clientY - dy)) + 'px';
      el.style.right = el.style.bottom = 'auto';
    };
    head.onpointerup = () => (head.onpointermove = null);
  };
}

/** The other simulated board, when there is one. */
export interface Air { send(name: string, value: string): void; web(n: number): string | undefined }
export interface Phone { close: () => void; hear: (name: string, value: string) => void; web: (n: number) => string | undefined }
export function startPhone(r: AVRRunner, page: WebPage, names: { name: string; in: boolean }[], t: (s: string) => string, save: (name: string, text: string) => void, air?: Air): Phone {
  const uart = r.phone;
  if (!uart) return { close: () => {}, hear: () => {}, web: () => undefined };
  let el: HTMLElement | null = null, tab: Tab = 'page', line: number[] = [], ap = '', wifi = '', opened = false, bt = '';
  let show: ((v: string[] | null) => void) | null = null, refresh = 0;
  const values: string[] = page.items.map(() => ''), notes: { a: string; b: string; h: string }[] = [], chat: { me: boolean; s: string }[] = [];
  // the 24-hour charts: in the simulation, one point every 2 seconds instead of 10 minutes
  const days = new Map<number, { v: (number | null)[]; lo: number | null; hi: number | null }>();
  page.items.forEach((i, n) => { if (i.kind === 'chart' && i.day) days.set(n, { v: [], lo: null, hi: null }); });
  const daily = window.setInterval(() => days.forEach((d, n) => {
    const x = parseFloat((values[n] ?? '').replace(',', '.'));
    d.v.push(isNaN(x) ? null : x);
    if (d.v.length > DAY_POINTS) d.v.shift();
    const k = d.v.filter((y): y is number => y !== null);
    d.lo = k.length ? Math.min(...k) : null;
    d.hi = k.length ? Math.max(...k) : null;
  }), SIM_DAY * 1000);
  const heard = new Map<number, { v: string; h: string }>(); // what our board sent, read by the « other board »
  const asked: { n: number; what: string }[] = [];
  let city = '', portal = '', wrong = '';
  const reads: number[] = [];
  const queue: number[] = [];
  const pump = () => { if (queue.length && uart.writeByte(queue[0])) queue.shift(); };
  uart.onRxComplete = pump;
  const say = (s: string) => { queue.push(...new TextEncoder().encode(s + '\n')); pump(); };
  const reach = () => !!ap || world.box;
  const hour = () => new Date().toTimeString().slice(0, 5);
  const tabs = (): [Tab, string][] => [
    ...(portal ? [['wifi', '📶 Wi-Fi'] as [Tab, string]] : []),
    ...(page.items.length || opened ? [['page', '🌐 ' + t('Page')] as [Tab, string]] : []),
    ...(city || asked.length ? [['net', '🌤 ' + t('Internet')] as [Tab, string]] : []),
    ...(notes.length ? [['notif', '🔔 ' + notes.length] as [Tab, string]] : []),
    ...(names.length && !air ? [['now', '📡 ' + t('Autre carte')] as [Tab, string]] : []),
    ...(bt ? [['bt', '🔵 Bluetooth'] as [Tab, string]] : []),
  ];
  const q = <E extends HTMLElement>(s: string) => el!.querySelector<E>(s)!;
  const make = () => {
    if (el) return;
    el = document.createElement('div');
    el.id = 'phone';
    el.innerHTML = `<div class="ph-head"><b>📱 ${esc(t('Téléphone'))}</b><button data-p="min" title="${esc(t('Réduire'))}">▁</button></div>
      <div class="ph-all"><div class="ph-case"><div class="ph-bar"><span class="ph-h"></span><span class="ph-w"></span></div><div class="ph-toast" hidden></div><div class="ph-scr"></div><div class="ph-tabs"></div></div>
      <label class="ph-box"><input type="checkbox" data-p="box"${world.box ? ' checked' : ''}> ${esc(t('Box Wi-Fi allumée'))}</label></div>`;
    document.body.appendChild(el);
    // beside the circuit, over the blocks, when there is room
    const stage = document.getElementById('stage-wrap')?.getBoundingClientRect();
    if (stage && stage.left > 330) el.style.right = window.innerWidth - stage.left + 14 + 'px';
    dragWindow(el, q('.ph-head'));
    q('[data-p=min]').onclick = () => el!.classList.toggle('min');
    q<HTMLInputElement>('[data-p=box]').onchange = (e) => {
      world.box = (e.target as HTMLInputElement).checked;
      say('w' + (world.box ? 1 : 0) + '=');
      draw();
    };
  };
  const bar = () => {
    if (!el) return;
    q('.ph-h').textContent = hour();
    q('.ph-w').textContent = ap ? '📶 ' + ap : world.box ? '📶 ' + (wifi || t('Box')) : '✕ ' + t('pas de Wi-Fi');
    q('.ph-box').hidden = !!ap;
    const list = tabs();
    if (!list.some(([k]) => k === tab) && list.length) tab = list[0][0];
    q('.ph-tabs').innerHTML = list.length > 1 ? list.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${esc(l)}</button>`).join('') : '';
    el.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => (b.onclick = () => ((tab = b.dataset.t as Tab), draw())));
  };
  const drawHeard = () => {
    const h = el?.querySelector('.ph-heard');
    if (h) h.innerHTML = heard.size ? [...heard].map(([n, x]) => `<div class="ph-note"><small>${esc(names[n]?.name ?? '?')} · ${x.h}</small>${esc(x.v)}</div>`).join('') : `<p class="ph-hint">${esc(t('Rien pour l’instant.'))}</p>`;
  };
  const draw = () => {
    make();
    bar();
    const scr = q('.ph-scr');
    show = null;
    if (tab === 'wifi') {
      const known = world.home;
      scr.innerHTML = `<div class="ph-pad">${known ? `<p class="ph-hint">${esc(t('La carte a gardé ce Wi-Fi'))} : <b>${esc(known)}</b></p><button data-w="forget">${esc(t('L’oublier (comme le bouton BOOT de la carte)'))}</button><p class="ph-hint">${esc(t('Au prochain lancement, la carte demandera encore.'))}</p>`
        : `<p class="ph-hint">${esc(t('Connecté au réseau de la carte'))} « ${esc(portal)} »</p><b>${esc(t('Wi-Fi de la maison'))}</b>${wrong ? `<p class="ph-no">${esc(wrong)}</p>` : ''}<label>${esc(t('Réseau'))} <select data-w="ssid">${AROUND.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label><label>${esc(t('Mot de passe'))} <input data-w="pass" type="password" placeholder="${esc(t('8 lettres au moins'))}"></label><button data-w="go">${esc(t('Se connecter'))}</button>`}</div>`;
      scr.querySelector<HTMLElement>('[data-w=forget]')?.addEventListener('click', () => ((world.home = ''), (portal = ''), draw()));
      scr.querySelector<HTMLElement>('[data-w=go]')?.addEventListener('click', () => {
        const name = q<HTMLSelectElement>('[data-w=ssid]').value;
        if (q<HTMLInputElement>('[data-w=pass]').value.length < 8 || !world.box) return void ((wrong = t('Pas de connexion : vérifie le mot de passe et la box.')), draw());
        world.home = name;
        say('c0=' + name);
        draw();
      });
    } else if (tab === 'page') {
      scr.innerHTML = `<div class="ph-url">http://${ap ? '192.168.4.1' : '192.168.1.42'}</div><div class="ph-web"></div>`;
      const host = q('.ph-web');
      if (!opened) return void (host.innerHTML = `<p class="ph-no">${esc(t('La page n’est pas encore ouverte par le programme.'))}</p>`);
      const sh = host.attachShadow({ mode: 'open' });
      sh.innerHTML = `<style>:host{display:block;height:100%}${WEB_CSS}</style><div></div>`;
      show = pageClient(sh.lastElementChild, pageSpec(page), (n, v) => { if (reach()) { values[n] = v; say(`p${n}=${v}`); } }, (n, got) => { const d = days.get(n); if (d && reach()) got({ p: SIM_DAY, a: 0, v: [...Array(DAY_POINTS - d.v.length).fill(null), ...d.v], lo: d.lo, hi: d.hi }); }, save);
      show(reach() ? values : null);
    } else if (tab === 'net') {
      scr.innerHTML = `<div class="ph-pad"><p class="ph-hint">${esc(t('Ici, tu décides de ce qu’Internet répond.'))}</p>
        ${city ? `<b>${esc(t('Météo à'))} ${esc(city)}</b>${WEATHER.map(([label, k]) => `<label>${esc(t(label.replace(' (texte)', '')))} ${k === '4' ? `<select data-m="4">${SKY.map(([l, v]) => `<option value="${v}"${v === world.weather[4] ? ' selected' : ''}>${esc(t(l))}</option>`).join('')}</select>` : `<input data-m="${k}" type="number" step="0.5" value="${esc(world.weather[Number(k)])}">`}</label>`).join('')}` : ''}
        ${asked.map((a) => `<label class="ph-src"><span>${esc(a.what)}</span><input data-g="${a.n}" value="${esc(world.net[a.what] ?? '')}"></label>`).join('')}</div>`;
      scr.querySelectorAll<HTMLInputElement>('[data-m]').forEach((i) => (i.oninput = () => { world.weather[Number(i.dataset.m)] = i.value; say(`m${i.dataset.m}=${i.value}`); }));
      scr.querySelectorAll<HTMLInputElement>('[data-g]').forEach((i) => (i.oninput = () => { const a = asked.find((x) => x.n === Number(i.dataset.g))!; world.net[a.what] = i.value; say(`g${a.n}=${i.value}`); }));
    } else if (tab === 'notif') {
      scr.innerHTML = `<div class="ph-pad">${notes.map((n) => `<div class="ph-note"><small>${esc(n.a)} · ${n.h}</small>${esc(n.b)}</div>`).join('')}</div>`;
    } else if (tab === 'now') {
      const ins = names.map((x, n) => ({ ...x, n })).filter((x) => x.in);
      scr.innerHTML = `<div class="ph-pad"><p class="ph-hint">${esc(t('Ici, tu joues la deuxième carte.'))}</p><b>${esc(t('Elle reçoit'))}</b><div class="ph-heard"></div>
        ${ins.length ? `<b>${esc(t('Elle envoie'))}</b>${ins.map((x) => `<form class="ph-now" data-n="${x.n}"><span>${esc(x.name)}</span><input value="${esc(world.sent[x.name] ?? '1')}"><button>${esc(t('Envoyer'))}</button></form>`).join('')}` : ''}</div>`;
      scr.querySelectorAll<HTMLFormElement>('.ph-now').forEach((fm) => (fm.onsubmit = (e) => {
        e.preventDefault();
        const n = Number(fm.dataset.n), v = fm.querySelector('input')!.value;
        world.sent[names[n].name] = v;
        say(`r${n}=${v}`);
      }));
      drawHeard();
    } else {
      scr.innerHTML = `<div class="ph-chat"><div class="ph-hint">${esc(t('Connecté à'))} ${esc(bt)}</div>${chat.map((c) => `<div class="${c.me ? 'me' : 'it'}">${esc(c.s)}</div>`).join('')}</div><form class="ph-send"><input placeholder="${esc(t('Message…'))}" maxlength="60"><button>➤</button></form>`;
      const box = q('.ph-chat');
      box.scrollTop = box.scrollHeight;
      q<HTMLFormElement>('.ph-send').onsubmit = (e) => {
        e.preventDefault();
        const s = q<HTMLInputElement>('.ph-send input').value.trim();
        if (!s) return;
        chat.push({ me: true, s });
        say('b0=' + s);
        draw();
        q('.ph-send input').focus();
      };
    }
  };
  const later = () => { if (!refresh) refresh = window.setTimeout(() => { refresh = 0; if (el && tab === 'page') show?.(reach() ? values : null); }, 120); };
  // once more a little later: a setting that the finger was holding takes its value then
  const again = window.setInterval(later, 1000);
  const got = (s: string) => {
    const k = s[0], eq = s.indexOf('='), n = Number(s.slice(1, eq)), v = s.slice(eq + 1);
    if (k === 'S') {
      const d = new Date();
      if (names.length && !el && !air) (tab = 'now'), draw();
      say(`w${world.box ? 1 : 0}=`);
      say(`t0=${d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()}`);
    } else if (k === 'V') { values[n] = v; later(); }
    else if (k === 'C') { wifi = v; draw(); }
    else if (k === 'P') { portal = v; tab = 'wifi'; if (world.home) say('c0=' + world.home); draw(); }
    else if (k === 'R' && air) air.send(names[n]?.name ?? '', v);
    else if (k === 'R') { heard.set(n, { v, h: new Date().toTimeString().slice(0, 8) }); el ? drawHeard() : draw(); }
    else if (k === 'A') { ap = v; draw(); }
    else if (k === 'O') { opened = true; tab = 'page'; draw(); }
    else if (k === 'M') { city = v; world.weather.forEach((x, i) => say(`m${i}=${x}`)); if (tab !== 'page' || !opened) tab = 'net'; draw(); }
    else if (k === 'G') {
      // the page of the other board, at its address in the house: its values come from there
      const other = air && /^(\S*) http:\/\/192\.168\.\d+\.\d+\/v\b/.exec(v), at = other && /(\d+)$/.exec(other[1]);
      if (at) {
        const read = () => { const x = air!.web(Number(at[1])); if (x !== undefined) say(`g${n}=${x}`); };
        read();
        return void reads.push(window.setInterval(read, 1000));
      }
      const what = v.replace(' ', ' · ');
      if (!asked.some((a) => a.n === n)) asked.push({ n, what });
      world.net[what] ??= '42';
      say(`g${n}=${world.net[what]}`);
      if (!opened) tab = 'net';
      draw();
    } else if (k === 'N') {
      const i = v.indexOf('|');
      notes.unshift({ a: v.slice(0, i), b: v.slice(i + 1), h: hour() });
      if (notes.length > 30) notes.pop();
      make();
      tab === 'notif' ? draw() : bar();
      const toast = q('.ph-toast');
      toast.textContent = '🔔 ' + notes[0].b;
      toast.hidden = false;
      clearTimeout((toast as any).t);
      (toast as any).t = setTimeout(() => (toast.hidden = true), 4000);
    } else if (k === 'D') { bt = v; if (!opened) tab = 'bt'; draw(); }
    else if (k === 'B') { chat.push({ me: false, s: v.trimEnd() }); if (chat.length > 60) chat.shift(); if (el && tab === 'bt') { const typed = el.querySelector<HTMLInputElement>('.ph-send input')?.value ?? ''; draw(); q<HTMLInputElement>('.ph-send input').value = typed; } }
  };
  uart.onByteTransmit = (b) => {
    if (b !== 10) return void (line.length < 400 && line.push(b));
    const s = new TextDecoder().decode(new Uint8Array(line));
    line = [];
    if (/^[A-Z]\d*=/.test(s)) got(s);
  };
  return { hear: (name, v) => { const n = names.findIndex((x) => x.name === name); if (n >= 0 && names[n].in) say(`r${n}=${v}`); }, web: (n) => (opened ? values[n] : undefined), close: () => { reads.forEach(clearInterval); clearInterval(again); clearInterval(daily); clearTimeout(refresh); el?.remove(); el = null; uart.onByteTransmit = null; uart.onRxComplete = null; } };
}
