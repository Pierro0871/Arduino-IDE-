/* « Réglages en direct »: the panel. Tick the numbers to move, send, move the sliders while the program runs on the board, keep the good ones in the code. */
import { diff, moved } from './diff';
import { $, S, call, esc, toast } from './base';
import type { Files } from './lang';
import { direct, Ears, MOST, movable, written, type Pick } from './livetune';

export interface TuningHost {
  icon(n: string, s: number): string; files(): Files; fqbn(): string; port(): Promise<string>; ready(): Promise<unknown>;
  /** Listens to this port at this speed. */
  listen(port: string, baud: number): Promise<void>; write(port: string, text: string): void;
  change(f: string, places: { from: number; to: number; insert: string }[]): Promise<void>; save(): Promise<unknown>; go(f: string, line: number): void; send(): void;
}
interface Live { files: Files; picks: Pick[]; now: number[]; mark: number; port: string; linked: boolean }
const show = (p: Pick, v: number) => written(p, v).replace(/f$/i, '');
export class Tuning {
  private box: HTMLElement | null = null;
  private live: Live | null = null;
  private ask = 0;
  private busy = '';
  private ears = new Ears((k, n, v) => this.said(k, n, v));
  private due = new Map<number, number>();
  private wait = 0;
  constructor(private h: TuningHost) {}
  hear(t: string) { return this.live ? this.ears.hear(t) : t; }
  state(s: string) {
    if (!this.live) return;
    clearInterval(this.ask);
    if (s === 'on') { let n = 0; this.ask = window.setInterval(() => (n++ < 20 && !this.live?.linked ? this.order('?') : clearInterval(this.ask)), 700); }
    else (this.live.linked = false), this.say();
  }
  private order(t: string) { if (this.live) this.h.write(this.live.port, '\x10' + t + '\n'); }
  private said(k: string, n: number, v: number) {
    const l = this.live;
    if (!l) return;
    if (k === 'G') {
      if (v !== l.mark) return clearInterval(this.ask), (l.linked = false), this.say('La carte a un autre programme : renvoie-le d’ici.', true);
      const first = !l.linked;
      (l.linked = true), clearInterval(this.ask), this.say();
      // the board restarted (a plug, its button): it gets the values of the sliders again
      if (first) l.now.forEach((x, i) => { if (x !== l.picks[i].value) this.due.set(i, x); }), this.push();
    } else if (l.picks[n]) { const o = this.box?.querySelector<HTMLElement>(`[data-n="${n}"] .got`); if (o) o.classList.toggle('ok', Math.abs(v - l.now[n]) < Math.max(1e-3, Math.abs(v) * 1e-4)); }
  }
  /** Not more than one message each 60 ms: a slider moves faster than a board listens. */
  private push() {
    if (this.wait) return;
    this.wait = window.setTimeout(() => {
      this.wait = 0;
      const [next] = this.due;
      if (!next || !this.live?.linked) return;
      this.due.delete(next[0]), this.order(`r${next[0]}=${Number(next[1].toFixed(4))}`);
      if (this.due.size) this.push();
    }, 60);
  }
  private say(text?: string, bad = false) {
    const e = this.box?.querySelector<HTMLElement>('.tn-say');
    if (!e) return;
    e.textContent = text ?? (this.busy || (this.live?.linked ? 'Relié : bouge un curseur, la carte suit.' : this.live ? 'La carte démarre…' : ''));
    e.className = 'tn-say' + (bad ? ' bad' : this.live?.linked ? ' ok' : '');
  }
  close() { this.box?.remove(), (this.box = null), (this.live = null), clearInterval(this.ask); }
  async open() {
    if (this.box) return void this.box.querySelector<HTMLElement>('button')?.focus();
    await this.h.ready();
    const box = (this.box = document.createElement('section'));
    (box.id = 'tn'), box.setAttribute('role', 'dialog'), box.setAttribute('aria-label', 'Réglages en direct');
    box.onkeydown = (e) => { if (e.key === 'Escape') e.stopPropagation(), this.close(); };
    document.body.append(box);
    this.choose();
  }
  private frame(body: string, foot: string) {
    const { icon } = this.h;
    this.box!.innerHTML = `<header>${icon('gear', 16)}<b>Réglages en direct</b><button data-t="x" title="Fermer" aria-label="Fermer">${icon('close', 14)}</button></header><p class="tn-say" role="status"></p><div class="tn-list">${body}</div><footer>${foot}</footer>`;
    this.box!.querySelector<HTMLElement>('[data-t=x]')!.onclick = () => this.close();
    this.say();
  }
  private choose() {
    const files = this.h.files(), main = S.name + '.ino', list = movable(files, main), line = (p: Pick) => files[p.file].split('\n')[p.line - 1].trim().slice(0, 70);
    if (!list.length) return this.frame('<p class="hint">Aucun nombre à régler dans ce programme. Il en faut dans loop() : une attente, un seuil, une vitesse… ou une constante en haut du programme.</p>', '');
    const on = new Set(list.filter((p, i) => i < 8 && (p.kind !== 'here' || i < 4)));
    this.frame(`<p class="hint">Coche les nombres à régler. Une copie d’essai part sur la carte : ton programme ne change pas.</p>${list.map((p, i) => `<label class="tn-pick"><input type="checkbox" data-i="${i}"${on.has(p) ? ' checked' : ''}><span><b>${esc(p.say)}</b> <em>${esc(p.text)}</em><small>${esc(p.file === main ? '' : p.file + ', ')}ligne ${p.line} · <code>${esc(line(p))}</code></small></span></label>`).join('')}`, `<button class="main" data-t="go">${this.h.icon('upload', 15)}Envoyer et régler</button>`);
    const go = this.box!.querySelector<HTMLButtonElement>('[data-t=go]')!, ticks = () => [...this.box!.querySelectorAll<HTMLInputElement>('.tn-pick input')].filter((x) => x.checked).map((x) => list[Number(x.dataset.i)]);
    const look = () => { const n = ticks().length; go.disabled = !n || n > MOST; this.say(n > MOST ? `${MOST} réglages au plus.` : undefined, n > MOST); };
    this.box!.querySelector<HTMLElement>('.tn-list')!.onchange = look;
    look();
    go.onclick = () => void this.send(files, ticks());
  }
  private async send(files: Files, picks: Pick[]) {
    const fq = this.h.fqbn();
    if (!fq) return toast('warn', 'Choisis d’abord une carte dans la page Code.');
    const port = await this.h.port();
    if (!port || !this.box) return;
    const made = direct(files, S.name + '.ino', picks, fq.startsWith('esp'));
    if ('why' in made) return this.say(made.why, true);
    const go = this.box.querySelector<HTMLButtonElement>('[data-t=go]');
    if (go) go.disabled = true;
    this.live = null, (this.busy = 'Compilation et envoi de la copie d’essai…'), this.say();
    try {
      const r = await call('tuneSend', fq, port, made.files).catch((e: Error) => ({ ok: false, text: e.message }));
      this.busy = '';
      if (!this.box) return;
      if (!r.ok) {
        if (go) go.disabled = false;
        // a number that cannot move: the person unticks it
        const l = r.line && r.file !== 'reglage_direct.h' ? r.line - (r.file === S.name + '.ino' ? made.shift : 0) : 0, p = l && picks.find((x) => x.line === l && x.file === r.file);
        return this.say(r.stopped ? 'Envoi arrêté.' : p ? `Ligne ${l} : ce nombre ne peut pas bouger pendant le programme. Décoche-le.` : `${r.text}${l ? ` (${r.file}, ligne ${l})` : ''}`, true);
      }
      this.live = { files, picks, now: picks.map((p) => p.value), mark: made.mark, port, linked: false };
      this.sliders();
      await this.h.listen(port, made.baud);
    } finally { this.busy = ''; }
  }
  private sliders() {
    const l = this.live!, { icon } = this.h;
    this.frame(l.picks.map((p, i) => `<div class="tn-one" data-n="${i}"><div><button class="tn-name" title="Voir la ligne ${p.line}">${esc(p.say)}</button><i class="got" title="Reçu par la carte">${icon('check', 12)}</i><input class="tn-v" inputmode="decimal" value="${esc(show(p, p.value))}" aria-label="${esc(p.say)}"><button class="tn-back" title="Revenir à ${esc(show(p, p.value))}" aria-label="Revenir à ${esc(show(p, p.value))}" hidden>${icon('undo', 13)}</button></div><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" aria-label="${esc(p.say)}"></div>`).join(''), `<button data-t="again">Autres nombres…</button><button class="main" data-t="keep" disabled>Garder dans le code</button>`);
    const box = this.box!, keep = box.querySelector<HTMLButtonElement>('[data-t=keep]')!, changed = () => l.picks.map((p, i) => ({ p, v: l.now[i] })).filter((x) => written(x.p, x.v) !== written(x.p, x.p.value));
    for (const row of box.querySelectorAll<HTMLElement>('.tn-one')) {
      const i = Number(row.dataset.n), p = l.picks[i], r = row.querySelector<HTMLInputElement>('[type=range]')!, v = row.querySelector<HTMLInputElement>('.tn-v')!, back = row.querySelector<HTMLElement>('.tn-back')!;
      const put = (x: number, typed = false) => {
        if (!Number.isFinite(x) || (p.min > 0 && x <= 0)) return void (v.value = show(p, l.now[i]));
        l.now[i] = Number(show(p, x));
        if (!typed || document.activeElement !== v) v.value = show(p, x);
        // a value typed past the end of the slider: the slider grows
        if (x > Number(r.max)) r.max = String(x * 2);
        if (x < Number(r.min)) r.min = String(x * 2);
        r.value = String(x), (back.hidden = written(p, x) === written(p, p.value)), (keep.disabled = !changed().length);
        row.querySelector('.got')!.classList.remove('ok');
        this.due.set(i, l.now[i]), this.push();
      };
      r.oninput = () => put(Number(r.value));
      v.onchange = () => put(Number(v.value.replace(',', '.')), false);
      back.onclick = () => put(p.value);
      row.querySelector<HTMLElement>('.tn-name')!.onclick = () => this.h.go(p.file, p.line);
    }
    box.querySelector<HTMLElement>('[data-t=again]')!.onclick = () => ((this.live = null), clearInterval(this.ask), this.choose());
    keep.onclick = async () => {
      const list = changed(), now = this.h.files(), lost: string[] = [], edits = new Map<string, { from: number; to: number; insert: string }[]>();
      for (const { p, v } of list) {
        // the program may have been changed since it was sent: the same number, on the same line, wherever it is now
        const was = l.files[p.file].split('\n'), cur = (now[p.file] ?? '').split('\n'), n = moved(diff(was, cur), p.line), at = p.from - was.slice(0, p.line - 1).reduce((s, x) => s + x.length + 1, 0);
        if (cur[n - 1] !== was[p.line - 1]) { lost.push(p.say); continue; }
        const from = cur.slice(0, n - 1).reduce((s, x) => s + x.length + 1, 0) + at;
        edits.set(p.file, [...(edits.get(p.file) ?? []), { from, to: from + p.text.length, insert: written(p, v) }]);
      }
      for (const [f, e] of edits) await this.h.change(f, e.sort((a, b) => a.from - b.from));
      await this.h.save();
      if (lost.length) toast('warn', `Pas gardé, la ligne a changé : ${lost.join(', ')}.`);
      const n = list.length - lost.length;
      if (!n) return;
      l.files = this.h.files();
      keep.disabled = true;
      toast('info', `${n} réglage${n > 1 ? 's' : ''} écrit${n > 1 ? 's' : ''} dans le programme. La carte a encore la copie d’essai.`, ['Téléverser le programme'], (x) => x && (this.close(), this.h.send()));
    };
  }
}
