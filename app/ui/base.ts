/* What every part of the window uses: calls to the app, messages, small windows. */
import { icon } from '../../webview/icons';
import { outs, where } from './outs';

export const studio = (window as any).studio as { call(name: string, ...a: any[]): Promise<any>; on(f: (kind: string, d: any) => void): void; pathOf(f: File): string };
export const call = (name: string, ...a: unknown[]) => studio.call(name, ...a).catch((e: Error) => { toast('error', String(e.message).replace(/^Error invoking remote method '[^']*': (Error: )?/, '')); throw e; });
export const $ = <T extends HTMLElement = HTMLElement>(q: string, from: ParentNode = document) => (from.querySelector<T>(q) ?? (from === document ? [...outs.values()].map((o) => o.w.document.querySelector<T>(q)).find(Boolean) : null))!;
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export interface Port { address: string; name: string; fqbn?: string; vid?: string }
export const S: { name: string; folder: string; blocks: boolean; recents: { dir: string; name: string; at: number }[]; files: string[]; version: string; settings: any; ports: Port[]; noCli: boolean; ota?: { address: string; password: string }; board?: string; hiddenTips?: string[] } = {} as any;

/* ---------- messages, choices, progress ---------- */
export function toast(level: string, text: string, buttons: string[] = [], done?: (v?: string) => void) {
  const el = document.createElement('div');
  el.className = 'toast ' + level;
  el.innerHTML = `${icon(level === 'info' ? 'check' : 'warn', 18)}<p>${esc(text)}</p><button class="x" title="Fermer">${icon('close', 14)}</button>${buttons.length ? `<div>${buttons.map((b) => `<button class="main" data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div>` : ''}`;
  (where().querySelector('.toasts') ?? $('#toasts')).append(el);
  let over = false;
  const end = (v?: string) => { if (!over) (over = true), el.remove(), done?.(v); };
  el.onclick = (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) end(b.dataset.b); };
  if (!buttons.length) setTimeout(end, level === 'info' ? 6000 : 12000);
}
export function modal(html: string, done: (v?: string) => void) {
  const at = where(), back = at.activeElement as HTMLElement | null, d = document.createElement('dialog');
  d.innerHTML = html;
  at.body.append(d);
  d.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]'); if (b) d.close(b.dataset.v); };
  d.onclose = () => (d.remove(), back?.focus(), done(d.returnValue || undefined));
  d.showModal();
  return d;
}
/** undefined: cancelled. */
export function askName(title: string, value: string, hint: string): Promise<string | undefined> {
  return new Promise((ok) => {
    let said: string | undefined;
    const d = modal(`<form><h2>${esc(title)}</h2><input value="${esc(value)}" maxlength="60" spellcheck="false"><p class="hint">${esc(hint)}</p><footer><button type="button" data-v="">Annuler</button><button class="main" type="submit">D’accord</button></footer></form>`, () => ok(said));
    const i = $<HTMLInputElement>('input', d);
    i.select();
    $('form', d).onsubmit = (e) => (e.preventDefault(), (said = i.value.trim()), d.close());
  });
}
export const confirm_ = (text: string, yes: string) => new Promise<boolean>((ok) => modal(`<h2>${esc(text)}</h2><footer><button data-v="">Annuler</button><button class="main" data-v="1">${esc(yes)}</button></footer>`, (v) => ok(v === '1')));
