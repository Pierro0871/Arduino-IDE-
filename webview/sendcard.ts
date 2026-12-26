/* The card of an upload, the same in the blocks, in the code and by Wi-Fi: what is being done now, how far, how long is left.
 * The news come twice a second; between two of them the bar and the seconds go on by themselves. */
export type Phase = 'build' | 'connect' | 'write' | 'check' | 'restart' | (string & {});
export interface Prog {
  step: 'build' | 'send'; steps: number; percent: number | null; left: number | null; files: number;
  phase?: Phase; phases?: Phase[]; where?: string; chip?: string; bytes?: [number, number]; rough?: boolean; late?: boolean; again?: boolean;
  /** Another work than an upload: its sentence, what is on the right, the names of its steps. */
  say?: string; right?: string; names?: Record<string, string>;
}
type T = (text: string) => string;
/** What can be done after a failure (src/boards.ts). */
export interface Retry { again: boolean; label?: string; how?: 'slow' | 'old'; boot?: boolean }
export type Act = 'stop' | 'again' | 'slow' | 'old' | 'boot';
const NAMES: Record<Phase, string> = { build: 'Compiler', connect: 'Se connecter', write: 'Envoyer', check: 'Vérifier', restart: 'Redémarrer' };

export function leftText(ms: number, t: T, rough = false) {
  const s = Math.ceil(ms / 1000);
  if (s <= 2) return t('presque fini');
  const r = s > 20 ? Math.ceil(s / 5) * 5 : s;
  return `${rough ? t('environ') : '≈'} ${r >= 60 ? `${Math.floor(r / 60)} min${r % 60 ? ` ${String(r % 60).padStart(2, '0')}` : ''}` : `${r} s`} ${t('restantes')}`;
}
/** What is being done, in one sentence. */
export function saying(p: Prog, t: T, port = '', ahead = false): string {
  if (p.say) return p.say;
  const phase = p.phase ?? (p.step === 'build' ? 'build' : 'write');
  if (phase === 'build') {
    if (p.where === 'core') return t('Je prépare le cœur de la carte');
    if (p.where === 'sketch') return t('Je traduis ton programme pour la carte');
    if (p.where === 'link') return t('J’assemble le tout');
    if (p.where) return `${t('Je prépare la bibliothèque')} ${p.where.replace(/_/g, ' ')}`;
    return t(ahead ? 'Je prépare le programme en avance' : 'Je lis ton programme');
  }
  if (phase === 'connect') return p.chip ? `${t('Carte trouvée :')} ${p.chip}` : port ? `${t('Je contacte la carte sur')} ${port}` : t('Je contacte la carte');
  if (phase === 'write') return t(p.bytes && p.bytes[0] > 0 ? 'J’envoie le programme sur la carte' : 'Je fais de la place dans la carte');
  return t(phase === 'check' ? 'Je vérifie que tout est bien arrivé' : 'La carte redémarre');
}
/** The board, its BOOT button held down by a finger, and what to do. */
const bootHtml = (t: T) => `<div class="snd-boot"><svg viewBox="0 0 132 84" aria-hidden="true"><rect x="22" y="8" width="106" height="68" rx="7" class="pcb"/><rect x="4" y="32" width="26" height="20" rx="3" class="usb"/><rect x="66" y="16" width="40" height="28" rx="3" class="chip"/><path d="M72 16v-4h6v4M84 16v-4h6v4M96 16v-4h6v4" class="ant"/>
    <g><rect x="36" y="56" width="15" height="13" rx="2" class="key"/><circle cx="43.500" cy="62.500" r="4" class="cap"/><text x="61" y="66">BOOT</text></g><g><rect x="94" y="56" width="15" height="13" rx="2" class="key"/><circle cx="101.500" cy="62.500" r="4" class="cap2"/><text x="112" y="53">RST</text></g><circle cx="43.500" cy="62.500" r="7" class="ring"/></svg>
    <ol><li>${t('Garde le bouton BOOT de la carte enfoncé.')}</li><li>${t('Clique sur « Réessayer avec BOOT ».')}</li><li>${t('Lâche-le quand je te le dis.')}</li></ol></div>`;
const ko = (n: number) => (n < 10240 ? (n / 1024).toFixed(1).replace('.', ',') : String(Math.round(n / 1024)));
const secs = (ms: number) => (ms < 9950 ? (ms / 1000).toFixed(1).replace('.', ',') : String(Math.round(ms / 1000))) + ' s';

export class SendCard {
  el: HTMLElement;
  private shown = 0;
  private goal = 0;
  private rate = 0; // % per ms, between two news
  private heard = 0;
  private last = 0;
  private end_ = 0; // when it should be finished
  private run = 0;
  private p?: Prog;
  private at?: Phase;
  private since = 0;
  private took: Partial<Record<Phase, number>> = {};
  private begun = 0;
  state: 'idle' | 'going' | 'ok' | 'bad' | 'off' = 'idle';
  /** The person holds BOOT: told when to let go. */
  boot = false;
  act?: (a: Act) => void;

  constructor(doc: Document, private t: T) {
    this.el = doc.createElement('div');
    this.el.className = 'snd';
    this.el.innerHTML = `<div class="snd-top"><div class="snd-say" aria-live="polite"></div><b class="snd-pc"></b><button class="snd-stop" data-snd="stop" hidden>${t('Arrêter')}</button></div>
      <div class="snd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="snd-foot"><span></span><span></span></div><div class="snd-ask" hidden><p>${t('La carte n’aura plus de programme complet. Elle n’est pas abîmée : il suffira de renvoyer.')}</p><button data-snd="yes">${t('Arrêter quand même')}</button><button data-snd="no">${t('Continuer')}</button></div><ol class="snd-steps"></ol><div class="snd-more"></div>`;
    this.el.onclick = (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-snd]')?.dataset.snd;
      if (!a) return;
      const ask = this.q('.snd-ask');
      if (a === 'no') ask.hidden = true;
      else if (a === 'stop' && this.p?.step === 'send' && this.at !== 'connect') ask.hidden = !ask.hidden;
      else if (a === 'stop' || a === 'yes') (ask.hidden = true), ((this.q('.snd-stop') as HTMLButtonElement).disabled = true), this.act?.('stop');
      else this.act?.(a as Act);
    };
  }
  private q = <E extends HTMLElement>(s: string) => this.el.querySelector<E>(s)!;
  private put(e: HTMLElement, text: string) { if (e.textContent !== text) e.textContent = text; }
  /** The sentence: the new one takes the place of the old one gently. */
  private say(text: string) {
    const box = this.q('.snd-say'), old = box.lastElementChild;
    if (old?.textContent === text) return;
    const s = this.el.ownerDocument.createElement('span');
    s.textContent = text;
    box.replaceChildren(s);
    this.q('.snd-bar').setAttribute('aria-label', text);
  }
  start() {
    (this.shown = this.goal = this.rate = this.end_ = 0), (this.at = this.p = undefined), (this.took = {}), (this.begun = performance.now());
    this.set('going');
    this.q('.snd-steps').replaceChildren();
    delete this.q('.snd-steps').dataset.list;
  }
  private set(s: SendCard['state']) {
    this.el.dataset.state = this.state = s;
    const b = this.q('.snd-stop') as HTMLButtonElement;
    (b.hidden = s !== 'going' || !this.act), (b.disabled = false), (this.q('.snd-ask').hidden = true);
    if (s === 'going') this.q('.snd-more').replaceChildren();
  }
  show(p: Prog, o: { port?: string; ahead?: boolean; before?: string } = {}) {
    if (this.state !== 'going') this.start();
    const now = performance.now(), phase = p.phase ?? (p.step === 'build' ? 'build' : 'write');
    if (this.at !== phase) {
      if (this.at) this.took[this.at] = now - this.since;
      (this.at = phase), (this.since = now);
    }
    this.p = p;
    if (o.ahead) this.q('.snd-stop').hidden = true;
    else if (this.act) this.q('.snd-stop').hidden = phase === 'check' || phase === 'restart'; // too late to stop anything
    const boot = this.boot && phase === 'connect' ? this.t('Garde BOOT enfoncé…') : this.boot && phase === 'write' ? this.t('Tu peux lâcher BOOT, j’envoie le programme') : '';
    this.say((o.before ? o.before + ' · ' : '') + (boot || saying(p, this.t, o.port, o.ahead)));
    this.steps(p.phases ?? ['build'], phase);
    const free = p.percent === null;
    this.q('.snd-bar').classList.toggle('unknown', free);
    if (p.percent !== null) {
      this.goal = p.percent;
      if (this.goal < this.shown - 5) this.shown = this.goal; // another work begins
      this.rate = p.left && !p.late ? (100 - p.percent) / p.left : 0;
    }
    if (p.left !== null) {
      const end = now + p.left, gap = end - this.end_;
      this.end_ = !this.end_ || Math.abs(gap) > 0.4 * p.left + 1500 ? end : this.end_ + gap * 0.3;
    }
    this.heard = now;
    this.put(this.q('.snd-foot').lastElementChild as HTMLElement, p.right !== undefined ? p.right : p.bytes && p.bytes[0] > 0 && phase === 'write' ? `${ko(p.bytes[0])} ${this.t('sur')} ${ko(p.bytes[1])} ${this.t('Ko')}` : phase === 'build' && p.files > 1 ? `${p.files} ${this.t('fichiers compilés')}` : '');
    this.go();
  }
  /** Finished: the bar goes to its end, or the step that failed is shown. */
  finish(how: boolean | 'off', title: string, text = '', retry?: Retry) {
    const ok = how === true;
    if (this.state === 'idle') this.start();
    if (this.at) this.took[this.at] ??= performance.now() - this.since;
    this.set(how === 'off' ? 'off' : ok ? 'ok' : 'bad');
    this.boot = false;
    const t = this.t, key = (a: Act, text: string, main = false) => `<button data-snd="${a}"${main ? ' class="primary main"' : ''}>${text}</button>`;
    this.q('.snd-more').innerHTML = !retry?.again ? '' : (retry.boot ? bootHtml(t) : '') + `<div class="snd-acts">${retry.boot ? key('boot', t('Réessayer avec BOOT'), true) : key('again', retry.label ?? t(how === 'off' ? 'Recommencer' : 'Réessayer'), !retry.how || how === 'off')}${retry.how === 'slow' ? key('slow', t('Réessayer plus lentement'), !retry.boot) : retry.how === 'old' ? key('old', t('Essayer comme un ancien Nano'), true) : ''}</div>`;
    this.q('.snd-bar').classList.remove('unknown');
    this.say(title);
    const [a, b] = Array.from(this.q('.snd-foot').children);
    this.put(a as HTMLElement, text), this.put(b as HTMLElement, '');
    if (ok) this.goal = 100;
    this.steps(this.p?.phases ?? [], this.at);
    this.go();
  }
  get total() { return performance.now() - this.begun; }
  private steps(list: Phase[], now?: Phase) {
    const ol = this.q('.snd-steps'), many = list.length > 1;
    ol.hidden = !many;
    if (ol.dataset.list !== list.join()) {
      ol.dataset.list = list.join();
      ol.innerHTML = list.map((x) => `<li><i><svg viewBox="0 0 20 20" aria-hidden="true"><path class="yes" pathLength="1" d="M5 10.5 8.6 14 15 6.5"/><path class="no" pathLength="1" d="M6 6l8 8M14 6l-8 8"/></svg></i><b>${this.p?.names?.[x] ?? this.t(NAMES[x])}</b><small></small></li>`).join('');
    }
    const k = list.indexOf(now as Phase);
    list.forEach((x, i) => {
      const li = ol.children[i] as HTMLElement, s = this.state === 'ok' || i < k ? 'done' : i > k ? 'todo' : this.state === 'bad' || this.state === 'off' ? this.state : 'now';
      if (li.dataset.s !== s) (li.dataset.s = s), s === 'now' ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current');
      this.put(li.lastElementChild as HTMLElement, s !== 'done' ? '' : x === 'build' && this.p?.again ? this.t('déjà prêt') : this.took[x] ? secs(this.took[x]!) : '');
    });
  }
  private go() {
    const w = this.el.ownerDocument.defaultView;
    if (this.run || !w) return;
    this.last = performance.now();
    const calm = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = () => {
      this.run = 0;
      if (!this.el.isConnected) return; // the next news starts it again
      const now = performance.now(), dt = Math.min(100, now - this.last);
      this.last = now;
      const going = this.state === 'going';
      const aim = going ? Math.min(99.4, this.goal + Math.min(1.5, this.rate * (now - this.heard))) : this.goal;
      if (aim > this.shown) this.shown += calm ? aim - this.shown : (aim - this.shown) * (1 - Math.exp(-dt / (going ? 320 : 170)));
      if (!going && aim - this.shown < 0.8) this.shown = Math.max(this.shown, aim);
      this.draw(now);
      if (going || this.shown < aim) this.run = (this.el.ownerDocument.defaultView ?? w).requestAnimationFrame(frame);
    };
    this.run = w.requestAnimationFrame(frame);
  }
  private draw(now: number) {
    const p = this.p, free = !p || p.percent === null, bar = this.q('.snd-bar'), pc = Math.floor(this.shown);
    this.q('.snd-bar i').style.transform = free && this.state === 'going' ? '' : `translateX(${(this.shown - 100).toFixed(2)}%)`;
    this.put(this.q('.snd-pc'), free && this.state === 'going' ? '' : `${pc} %`);
    free ? bar.removeAttribute('aria-valuenow') : bar.setAttribute('aria-valuenow', String(pc));
    if (this.state === 'going') this.put(this.q('.snd-foot span'), !p || p.left === null ? '' : p.late ? this.t('Un peu plus long que prévu…') : leftText(this.end_ - now, this.t, p.rough));
  }
}
