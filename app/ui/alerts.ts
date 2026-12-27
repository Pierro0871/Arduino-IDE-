/* The alerts of the serial monitor: a value that goes past a limit, or a board that says nothing any more. No window here: check.mjs plays it. */
export interface Rule { name: string; op: '>' | '<'; value: number }
export interface Rules { list: Rule[]; quiet: number }
export const NONE: Rules = { list: [], quiet: 0 };
export class Alerts {
  rules: Rules = { list: [], quiet: 0 };
  private over = new Map<Rule, number>();
  private last = 0;
  private told = false;
  constructor(private say: (title: string, text: string) => void) {}
  set(r: Rules) { this.rules = r; this.over.clear(); }
  /** The monitor begins to listen, or stops. */
  begin(now: number | 0) { (this.last = now), (this.told = false); }
  text(now: number) { if (this.told) this.say('La carte répond de nouveau', `Elle est restée muette ${Math.round((now - this.last) / 1000)} secondes.`); (this.last = now), (this.told = false); }
  /** One warning when the limit is passed; the next one only after the value came back. */
  value(name: string, v: number, now: number) {
    for (const r of this.rules.list) {
      if (r.name !== name) continue;
      const past = r.op === '>' ? v > r.value : v < r.value, was = this.over.get(r);
      if (!past) { // a value that trembles around the limit does not warn each time
        if (was !== undefined && now - was > 5000) this.over.delete(r);
      } else if (was === undefined) this.over.set(r, now), this.say(`« ${name} » ${r.op === '>' ? 'dépasse' : 'est sous'} ${n(r.value)}`, `La carte vient d’envoyer ${n(v)}.`);
      else this.over.set(r, now);
    }
  }
  tick(now: number) {
    if (!this.rules.quiet || !this.last || this.told || now - this.last < this.rules.quiet * 1000) return;
    this.told = true;
    this.say('La carte ne répond plus', `Rien reçu depuis ${this.rules.quiet} secondes. Vérifie le câble et l’alimentation.`);
  }
}
const n = (v: number) => String(v).replace('.', ',');
