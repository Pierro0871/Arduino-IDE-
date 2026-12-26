/* « Deux cartes » : a second project is simulated beside this one, and the two boards talk to each other: ESP-NOW, serial wires, web page of the
 * other board. The second one lives in its own page (a frame with the same program), so nothing here is shared by mistake. */
import type { Project } from './examples';
import { icon } from './icons';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** This page is the second board. */
export const IS_MATE = !!(window as any).__isMate;
/** What each page offers to the other one. */
export interface Side {
  /** A message of the other board (ESP-NOW): true when this one waits for that name. */
  hear(name: string, value: string): void;
  serial(bytes: number[]): void;
  /** The n-th value of the web page. */
  web(n: number): string | undefined;
}
export interface MatePage extends Side {
  load(project: Project): void;
  build(): string | null; // the error when the program cannot even start to compile
  run(hex: string): void;
  stop(): void;
  speed(v: number): void;
  fit(): void;
}
export interface Host {
  side: Side;
  /** A message meant for the extension. */
  post(m: any): void;
  said(text: string): void;
  loaded(page: MatePage): void;
  /** The buttons of the window of the simulation. */
  press(what: 'run' | 'stop'): void;
}

export interface MateDeps {
  t(s: string): string;
  post(m: any): void;
  side: Side;
  closed(): void;
  /** Its own window: the simulation of this project, taken out. */
  alone?: { said(text: string): void; run(): void };
  speed(): number;
}
export class Mate {
  readonly el = document.createElement('div');
  private frame = document.createElement('iframe');
  private page: MatePage | null = null;
  private wait: ((ok: boolean) => void) | null = null;
  private asked = '';
  private built = { key: '', hex: '' };
  private json = '';
  private text = '';
  /** The boards are close enough to hear each other; their TX and RX are joined. */
  near = true;
  wires = false;
  id = '';
  /** The page in its own window, if it is there. */
  private w: Window | null = null;
  constructor(private d: MateDeps, into: HTMLElement) {
    const { t } = d;
    this.el.id = 'mate';
    this.el.innerHTML = `<div class="mate-head"><b></b><label title="${esc(t('Décoche pour voir ce que fait ton programme quand l’autre carte est trop loin ou éteinte'))}"><input type="checkbox" data-m="near" checked> ${esc(t('à portée'))}</label><label title="${esc(t('TX de l’une sur RX de l’autre, dans les deux sens, avec le GND commun'))}"><input type="checkbox" data-m="wires"> ${esc(t('fils série'))}</label><span class="mate-say"></span><button data-m="close" title="${esc(t('Enlever la deuxième carte'))}" aria-label="${esc(t('Enlever la deuxième carte'))}">${icon('close', 13)}</button></div><pre class="mate-text" hidden></pre>`;
    this.el.insertBefore(this.frame, this.el.lastElementChild);
    this.el.onchange = (e) => { const i = e.target as HTMLInputElement; if (i.dataset.m === 'near') this.near = i.checked; else if (i.dataset.m === 'wires') this.wires = i.checked; };
    this.el.querySelector<HTMLElement>('[data-m=close]')!.onclick = () => this.close();
    if (!d.alone) into.append(this.el);
    (window as any).__mateHost = {
      side: { hear: (n, v) => this.near && d.side.hear(n, v), serial: (b) => this.wires && d.side.serial(b), web: (n) => (this.near ? d.side.web(n) : undefined) },
      post: (m) => {
        if (m.type === 'saveFile') return d.post(m);
        if (m.type !== 'compile') return;
        const key = m.fqbn + (m.header ?? '') + m.code;
        if (key === this.built.key) return this.done(true);
        this.asked = key;
        d.post({ ...m, who: 'mate' });
      },
      said: (s) => (d.alone ? d.alone.said(s) : this.serial(s)),
      press: (what) => (what === 'run' ? d.alone?.run() : this.stop()),
      loaded: (p) => { this.page = p; if (this.json) p.load(JSON.parse(this.json)); this.ready(); },
    } as Host;
    if (!d.alone) this.frame.srcdoc = pageHtml();
    else this.openWindow();
  }
  private openWindow() {
    const { t } = this.d;
    this.w = window.open('about:blank', 'blocs-sim');
    if (!this.w) return;
    this.w.document.write(pageHtml(true));
    this.w.document.close();
    this.w.document.title = t('Simulation');
    for (const e of ['beforeunload', 'pagehide']) this.w.addEventListener(e, () => this.close());
  }
  get opened_() { return !!this.w; }
  front() { this.w?.focus(); }
  private ready: () => void = () => {};
  private opened = new Promise<void>((ok) => (this.ready = ok));
  get side(): Side {
    return { hear: (n, v) => { if (this.near) this.page?.hear(n, v); }, serial: (b) => { if (this.wires) this.page?.serial(b); }, web: (n) => (this.near ? this.page?.web(n) : undefined) };
  }
  /** Text typed for the program. */
  type(s: string) { this.page?.serial([...new TextEncoder().encode(s + '\n')]); }
  say(s: string, bad = false) {
    const e = this.el.querySelector<HTMLElement>('.mate-say')!;
    e.textContent = s;
    e.classList.toggle('bad', bad);
  }
  private serial(s: string) {
    const e = this.el.querySelector<HTMLElement>('.mate-text')!;
    this.text = (this.text + s).slice(-6000);
    e.hidden = false;
    e.textContent = this.text;
    e.scrollTop = e.scrollHeight;
  }
  show(id: string, name: string, project: Project) {
    this.id = id;
    this.el.querySelector('b')!.textContent = `${this.d.t('Carte 2')} · ${name}`;
    const json = JSON.stringify(project);
    if (json === this.json) return;
    this.json = json;
    this.page?.load(JSON.parse(json));
  }
  /** Compiles the second program if it has changed. */
  async build(): Promise<boolean> {
    await this.opened;
    this.page!.stop();
    this.say(this.d.t('Compilation…'));
    return new Promise((ok) => {
      this.wait = ok;
      const no = this.page!.build();
      if (no) this.done(false, no);
    });
  }
  /** The answer of the compiler for the second program. */
  heard(hex: string | null, error = '') {
    if (hex) this.built = { key: this.asked, hex };
    this.done(!!hex, error);
  }
  private done(ok: boolean, error = '') {
    if (!ok) (this.built = { key: '', hex: '' }), this.say(this.d.t('Son programme ne se compile pas'), true), this.serial(error + '\n');
    else this.say('');
    const w = this.wait;
    this.wait = null;
    w?.(ok);
  }
  play() {
    if (!this.built.hex || !this.page) return;
    this.text = '';
    this.el.querySelector<HTMLElement>('.mate-text')!.hidden = true;
    this.page.run(this.built.hex);
    this.page.speed(this.d.speed());
    this.say('▶');
  }
  stop() { this.page?.stop(); this.say(''); }
  speed(v: number) { this.page?.speed(v); }
  fit() { this.page?.fit(); }
  close() {
    if (!this.page && !this.w && this.d.alone) return;
    this.page?.stop();
    this.el.remove();
    const win = this.w;
    (this.w = null), (this.page = null);
    if (win && !win.closed) win.close();
    delete (window as any).__mateHost;
    this.d.closed();
    const w = this.wait; // the first board was waiting for this program
    this.wait = null;
    w?.(false);
  }
}

/** The page of the second board: the same program and styles, a memory of its own, and this page in place of the editor. */
function pageHtml(alone = false): string {
  const doc = document.documentElement, script = Array.from(document.scripts).find((s) => /webview\.js/.test(s.src))!, nonce = script.nonce || '';
  const attrs = Array.from(doc.attributes).filter((a) => /^(class|style|lang|data-)/.test(a.name)).map((a) => `${a.name}="${esc(a.value)}"`).join(' ');
  const head = Array.from(document.querySelectorAll('meta[http-equiv], link[rel=stylesheet], style#_defaultStyles')).map((x) => x.outerHTML).join('');
  const kept = JSON.stringify(Object.fromEntries(Object.entries(localStorage))).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html ${attrs}><head><meta charset="UTF-8">${head}</head><body class="${esc(document.body.className.split(' ').filter((c) => /^vscode-/.test(c)).join(' '))} mate${alone ? ' alone' : ''}"><div id="app"></div>
<script nonce="${nonce}">window.__isMate = 1; { const m = new Map(Object.entries(${kept})); Object.defineProperty(window, 'localStorage', { value: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } } }); }
window.acquireVsCodeApi = () => ({ postMessage: (m) => (parent === window ? opener : parent).__mateHost?.post(m) });</script>
<script nonce="${nonce}" src="${esc(script.src)}" defer></script></body></html>`;
}

/** A program that shows what this one sends: a good start for the second board. */
export function listener(group: string, names: string[], board: string): Project {
  const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
  const print = (input: any, next?: any) => ({ type: 'arduino_serial_print', inputs: { TEXT: { block: input } }, ...(next ? { next: { block: next } } : {}) });
  const hats = names.slice(0, 8).map((n, i) => ({
    type: 'now_on', x: 420, y: 20 + i * 130, fields: { NAME: n },
    inputs: { DO: { block: print({ type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: { block: { type: 'text', fields: { TEXT: n + ' = ' } } }, ADD1: { block: { type: 'now_text', fields: { NAME: n } } } } }) } },
  }));
  return {
    version: 1,
    workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'arduino_programme', x: 20, y: 20, inputs: { SETUP: { block: { type: 'now_start', fields: { GROUP: group } } }, LOOP: { block: { type: 'arduino_delay', inputs: { MS: num(20) } } } } }, ...hats] } },
    circuit: { version: 2, board, parts: [], wires: [] },
  } as unknown as Project;
}
