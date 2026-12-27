/* « Mesures gardées »: the numbers of the serial monitor, written on the disk for hours or days, seen again as curves or opened in a spreadsheet. */
import { LOC, lang } from './tr';
import { $, S, call, confirm_, esc, toast } from './base';
import { num, secs, type Curves, type Row } from './plot';

interface Item { id: string; start: number; end: number; every: number; count: number; names: string[]; size: number }
export interface KeeperHost { curves: Curves; modal(html: string, done: (v?: string) => void): HTMLDialogElement; icon(n: string, s: number): string; show(): void; listening(): boolean; listen(quiet: boolean): Promise<void> }
const EVERY: [number, string][] = [[0, 'Toutes'], [1, '1 par seconde'], [10, '1 toutes les 10 secondes'], [60, '1 par minute'], [600, '1 toutes les 10 minutes']];
const day = (t: number) => new Date(t).toLocaleString(LOC, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const dates = (a: number, b: number) => (new Date(a).toDateString() === new Date(b).toDateString() ? `${day(a)} – ${new Date(b).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' })}` : `${day(a)} – ${day(b)}`);
const long = (ms: number) => (ms >= 48 * 3600e3 ? `${num(Math.round(ms / 8640e3) / 10)} jours` : secs(ms));

export class Keeper {
  private rec: { id: string; every: number } | null = null;
  private names: string[] = [];
  private fresh: string[] = [];
  private rows: (number | null)[][] = [];
  private sum: number[] = [];
  private count: number[] = [];
  private bin = 0;
  private kept = 0;
  private flushing = Promise.resolve();
  private again = 0;
  private drawn?: () => void;
  constructor(private h: KeeperHost) {
    setInterval(() => void this.flush(), 4000);
    addEventListener('beforeunload', () => void this.flush(true));
  }
  /** The numbers of one line of the board. */
  take(row: [string, number][], now = Date.now()) {
    if (!this.rec) return;
    const w = this.rec.every * 1000, bin = w ? Math.floor(now / w) : 0;
    if (w && this.bin && bin !== this.bin) this.close();
    if (w) this.bin = bin;
    for (const [name, v] of row) {
      let i = this.names.indexOf(name);
      if (i < 0) { if (this.names.length >= 10) continue; (i = this.names.push(name) - 1), this.fresh.push(name); }
      (this.sum[i] = (this.sum[i] ?? 0) + v), (this.count[i] = (this.count[i] ?? 0) + 1);
    }
    if (!w) this.close(now);
  }
  /** One row: the mean of what came since the last one. */
  private close(at = this.bin * this.rec!.every * 1000) {
    if (this.count.some(Boolean)) this.rows.push([Math.max(at, Number(this.rec!.id)), ...this.names.map((_, i) => (this.count[i] ? this.sum[i] / this.count[i] : null))]), this.kept++;
    (this.sum = []), (this.count = []);
  }
  private flush(all = false): Promise<void> {
    const r = this.rec;
    if (!r) return this.flushing;
    if (all) this.close(r.every ? undefined : Date.now()), (this.bin = 0);
    if (!this.rows.length) return this.flushing;
    const { fresh, rows } = this;
    (this.fresh = []), (this.rows = []);
    this.drawn?.();
    return (this.flushing = this.flushing.then(() => call('recAdd', r.id, fresh, rows)).catch(() => { if (this.rec === r) this.end(); }));
  }
  private set(rec: { id: string; every: number } | null) {
    (this.rec = rec), (this.names = []), (this.fresh = []), (this.rows = []), (this.sum = []), (this.count = []), (this.bin = 0), (this.kept = 0);
    void call('remember', 'rec:' + S.folder, rec), void call('recAwake', !!rec);
    this.draw();
  }
  private draw() { $('#s-rec').classList.toggle('on', !!this.rec); $('#s-rec b').textContent = this.rec ? 'en cours' : ''; $('#rail [data-page=serie]').classList.toggle('rec', !!this.rec); }
  private end() { this.set(null), this.drawn?.(); }
  private async begin(every: number) {
    this.set({ id: await call('recBegin', every), every });
    if (!this.h.listening()) await this.h.listen(false);
  }
  async stop() { await this.flush(true), this.end(); }
  /** The board went away while measures are kept: it is listened to again as soon as it is back. True: nothing to say about it. */
  state(d: { state: string; error?: string }): boolean {
    clearTimeout(this.again);
    if (!this.rec || d.state !== 'off' || !d.error) return false;
    const first = !this.h.curves.names.length ? false : !this.quiet;
    this.quiet = true;
    this.again = window.setTimeout(() => this.rec && !this.h.listening() && void this.h.listen(true), 10000);
    if (first) toast('warn', 'La carte ne répond plus. Les mesures reprendront toutes seules quand elle reviendra.');
    return true;
  }
  private quiet = false;
  heard() { this.quiet = false; }
  /** The app was closed in the middle of a recording. */
  async load() {
    const r = await call('remember', 'rec:' + S.folder);
    if (!r?.id) return;
    toast('info', `Un enregistrement de mesures est resté ouvert (commencé le ${day(Number(r.id))}).`, ['Reprendre', 'Le terminer'], async (v) => {
      if (v !== 'Reprendre') return void (v && this.end());
      const old = ((await call('recList')) as Item[]).find((x) => x.id === r.id);
      if (!old) return void this.end();
      this.set(r), (this.names = [...old.names]);
      await this.h.listen(false);
    });
  }
  async open() {
    const { icon } = this.h, d = this.h.modal(`<h2>Mesures gardées</h2><p class="hint">Les nombres envoyés par la carte s’écrivent sur l’ordinateur au fur et à mesure. Laisse l’appli ouverte : l’ordinateur ne se met pas en veille pendant ce temps.</p><div id="rc-now"></div><div id="rc-list" class="scroll"></div><footer><button data-v="">Fermer</button></footer>`, () => (this.drawn = undefined));
    d.classList.add('wide');
    const now = $('#rc-now', d), list = $('#rc-list', d);
    let was = '';
    const top = () => {
      const r = this.rec, key = r?.id ?? '';
      if (key !== was || !now.innerHTML) (was = key), (now.innerHTML = r ? `<div class="row recnow"><i class="rec"></i><span><b>Enregistrement en cours</b><small></small></span><button data-r="see">${icon('chart', 14)}Courbes</button><button data-r="stop" class="main">Terminer</button></div>` : `<div class="row"><label>Garder <select id="rc-every">${EVERY.map(([v, t]) => `<option value="${v}"${v === 10 ? ' selected' : ''}>${t}</option>`).join('')}</select></label><button data-r="start" class="main"><i class="rec"></i>Commencer</button></div><p class="hint">Entre deux, c’est la moyenne qui est gardée. Pour plusieurs jours, « 1 par minute » suffit souvent.</p>`);
      if (r) $('small', now).textContent = `Depuis le ${day(Number(r.id))} · ${this.kept} mesures cette fois · ${EVERY.find((x) => x[0] === r.every)?.[1] ?? ''}`;
    };
    const all = async () => {
      const l = ((await call('recList')) as Item[]).filter((x) => x.id !== this.rec?.id);
      list.innerHTML = l.length ? l.map((x) => `<div class="recitem" data-id="${x.id}"><span><b>${esc(dates(x.start, x.end))}</b><small>${esc(long(x.end - x.start))} · ${x.count.toLocaleString(LOC)} mesures · ${esc(x.names.join(', ') || 'rien reçu')}</small></span><button data-r="see"${x.count > 1 ? '' : ' disabled'}>${icon('chart', 14)}Courbes</button><button data-r="sheet"${x.count ? '' : ' disabled'} title="Dans le dossier du projet, puis ouvert avec Excel ou un autre tableur">${icon('export', 14)}Excel</button><button data-r="del" title="Supprimer" aria-label="Supprimer">${icon('trash', 14)}</button></div>`).join('') : this.rec ? '' : '<p class="hint">Aucun enregistrement pour ce projet.</p>';
    };
    top(), (this.drawn = top);
    await all();
    d.addEventListener('click', async (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-r]'), id = b?.closest<HTMLElement>('.recitem')?.dataset.id ?? this.rec?.id, w = b?.dataset.r;
      if (!b) return;
      if (w === 'start') await this.begin(Number($<HTMLSelectElement>('#rc-every', d).value)), top(), await all();
      else if (w === 'stop') await this.stop(), top(), await all();
      else if (w === 'see') {
        if (this.rec?.id === id) await this.flush();
        const r: { names: string[]; rows: (number | null)[][] } = await call('recRows', id);
        this.h.curves.look({ title: '', names: r.names, rows: r.rows.map((x) => x.slice(1).map((v) => v ?? undefined) as Row), times: r.rows.map((x) => x[0]!) });
        d.close(), this.h.show();
      } else if (w === 'sheet') {
        b.disabled = true;
        try {
          if (this.rec?.id === id) await this.flush();
          const r = await call('recSheet', id, lang !== 'en', lang === 'en' ? 'Date and time' : 'Date et heure');
          toast('info', r.opened ? 'Ouvert dans le tableur. Le fichier est dans le dossier « mesures » du projet.' : 'Aucun tableur trouvé : le fichier est dans le dossier « mesures » du projet.');
        } finally { b.disabled = false; }
      } else if (w === 'del' && (await confirm_('Supprimer ces mesures ? Elles ne pourront pas revenir.', 'Supprimer'))) await call('recRemove', id), await all();
    });
  }
}
