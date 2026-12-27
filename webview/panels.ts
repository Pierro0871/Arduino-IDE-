/* The panels, like Adobe's: grouped in tabs on the right, moved by their tab (to another group, between two groups, or out of the
 * column), folded into icons. A workspace is an arrangement of the panels, for each step; the user can keep their own. */
import { icon } from './icons';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export type Step = 'monter' | 'programmer' | 'simuler' | 'envoyer';
interface Group { p: string[]; on: string; size: number; fold?: boolean; at?: { x: number; y: number; w: number; h: number } }
interface Layout { dock: Group[]; free: Group[]; icons?: boolean; width?: number }
export interface Space { name: string; step?: Step; layouts: Partial<Record<Step, Layout>>; mine?: boolean }
const g = (p: string, size = 1, fold = false): Group => ({ p: p.split(' '), on: p.split(' ')[0], size, ...(fold ? { fold } : {}) });
const l = (...dock: Group[]): Layout => ({ dock, free: [] });

/** The arrangements that come with the extension. */
export const SPACES: Record<string, Space> = {
  essentiel: { name: 'Essentiel', layouts: { monter: l(g('props layers history', 4), g('parts checks', 6)), programmer: l(g('props layers', 6), g('history checks', 4)), simuler: l(g('vars props', 5), g('serial power', 5)) } },
  montage: { name: 'Montage', step: 'monter', layouts: { monter: l(g('parts', 5), g('props', 3), g('layers checks power', 3)), programmer: l(g('props layers', 6), g('history checks', 4)), simuler: l(g('vars props', 5), g('serial power', 5)) } },
  blocs: { name: 'Blocs', step: 'programmer', layouts: { monter: l(g('parts props layers checks')), programmer: l(g('props checks', 5), g('layers history', 5)), simuler: l(g('vars', 4), g('serial', 4), g('props power', 2, true)) } },
  ecran: { name: 'Écran', layouts: { monter: l(g('props layers history', 5), g('parts checks', 5)), programmer: l(g('props layers checks')), simuler: l(g('serial vars props power')) } },
  essai: { name: 'Essai', step: 'simuler', layouts: { monter: l(g('checks power', 4), g('props parts layers', 6)), programmer: l(g('checks props layers')), simuler: l(g('vars', 4), g('serial', 4), g('power props', 2)) } },
};
interface Kept { cur: string; live: Record<string, Space['layouts']>; mine: Record<string, Space> }

export function initPanels(o: { dock: HTMLElement; main: HTMLElement; t: (s: string) => string; changed: () => void; menu: (items: any[], x: number, y: number) => void; ask: (title: string, value: string, done: (v: string) => void) => void }) {
  const { dock, main, t } = o;
  const stash = document.createElement('div');
  stash.hidden = true;
  document.body.append(stash);
  const free = document.createElement('div');
  free.id = 'panels-free';
  main.append(free);
  const mark = document.createElement('div');
  mark.id = 'panel-mark';
  mark.hidden = true;
  document.body.append(mark);
  const panels = new Map<string, { el: HTMLElement; title: string; icon: string; badge?: () => string; temp?: () => void }>();
  const opened = new Set<string>(); // the panels that are there only while they are used, in every step
  let step: Step = 'monter', fly = '';
  let kept: Kept = { cur: 'essentiel', live: {}, mine: {} };
  try {
    const k = JSON.parse(localStorage.getItem('blocs-espaces') ?? 'null');
    if (k && typeof k === 'object') kept = { cur: String(k.cur ?? 'essentiel'), live: k.live ?? {}, mine: k.mine ?? {} };
  } catch { /* the first arrangement */ }
  const space = (): Space => kept.mine[kept.cur] ?? SPACES[kept.cur] ?? SPACES.essentiel;
  const save = () => {
    try {
      localStorage.setItem('blocs-espaces', JSON.stringify(kept));
    } catch { /* only for now */ }
  };
  /** The arrangement in use now: the one of the workspace, with what was moved since. */
  const cur = (): Layout => {
    const live = (kept.live[kept.cur] ??= {});
    return (live[step] ??= structuredClone(space().layouts[step] ?? SPACES.essentiel.layouts[step] ?? l()));
  };
  const all = () => [...cur().dock, ...cur().free];
  const groupOf = (id: string) => all().find((x) => x.p.includes(id));
  const tidy = () => {
    const c = cur();
    for (const k of ['dock', 'free'] as const) c[k] = c[k].filter((x) => (x.p = x.p.filter((p) => panels.has(p) && (!panels.get(p)!.temp || opened.has(p)))).length);
    if (step !== 'envoyer') for (const id of opened) if (!groupOf(id)) c.dock.length ? c.dock[0].p.push(id) : c.dock.push(g(id));
    for (const x of all()) if (!x.p.includes(x.on)) x.on = x.p[0];
  };
  const groupEl = (x: Group, where: 'dock' | 'free' | 'fly') => {
    const el = document.createElement('section');
    el.className = `pk pk-${where}${x.fold && where !== 'fly' ? ' fold' : ''}`;
    (el as any).g = x;
    const tabs = where === 'fly' ? [fly] : x.p;
    el.innerHTML = `<header class="pk-h" role="tablist">${tabs.map((p) => `<button class="pk-t" role="tab" data-p="${p}" aria-selected="${p === x.on || where === 'fly'}" title="${esc(t('Glisse l’onglet pour le déplacer'))}">${esc(t(panels.get(p)!.title))}<i class="pk-n"></i></button>`).join('')}<span class="pk-sp"></span><button class="pk-m" title="${esc(t('Options du panneau'))}" aria-label="${esc(t('Options du panneau'))}">${icon('menu', 14)}</button></header><div class="pk-b"></div>`;
    if (!x.fold || where === 'fly') el.querySelector('.pk-b')!.append(panels.get(where === 'fly' ? fly : x.on)!.el);
    return el;
  };
  const place = (el: HTMLElement, a: NonNullable<Group['at']>) => {
    const r = main.getBoundingClientRect();
    a.w = Math.max(220, Math.min(a.w, r.width - 20));
    a.h = Math.max(120, Math.min(a.h, r.height - 10));
    a.x = Math.max(0, Math.min(a.x, r.width - a.w));
    a.y = Math.max(0, Math.min(a.y, r.height - 40));
    el.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
  };
  // where each panel is scrolled, noted as it moves: reading it here would make the page lay everything out twice
  const tops = new Map<HTMLElement, number>();
  document.addEventListener('scroll', (e) => { for (const p of panels.values()) if (p.el === e.target) tops.set(p.el, p.el.scrollTop); }, { capture: true, passive: true });
  const render = () => {
    tidy();
    const c = cur();
    for (const p of panels.values()) stash.append(p.el);
    dock.replaceChildren();
    free.replaceChildren();
    document.body.classList.toggle('dock-icons', !!c.icons);
    document.body.classList.toggle('dock-none', !c.dock.length);
    const top = document.createElement('div');
    top.className = 'dk-top';
    top.innerHTML = `<button data-dk title="${esc(t(c.icons ? 'Déplier les panneaux' : 'Replier les panneaux en icônes'))}" aria-label="${esc(t(c.icons ? 'Déplier les panneaux' : 'Replier les panneaux en icônes'))}">${c.icons ? '«' : '»'}</button>`;
    dock.append(top);
    if (c.icons) {
      const col = document.createElement('div');
      col.className = 'dk-icons';
      col.innerHTML = c.dock.map((x) => `<div>${x.p.map((p) => `<button data-ico="${p}" class="${fly === p ? 'on' : ''}" title="${esc(t(panels.get(p)!.title))}" aria-label="${esc(t(panels.get(p)!.title))}">${icon(panels.get(p)!.icon, 18)}<i class="pk-n" data-n="${p}"></i></button>`).join('')}</div>`).join('');
      dock.append(col);
      const x = fly && c.dock.find((q) => q.p.includes(fly));
      if (x) free.append(groupEl(x, 'fly'));
    } else
      c.dock.forEach((x, k) => {
        if (k) dock.append(Object.assign(document.createElement('div'), { className: 'pk-s' }));
        const el = groupEl(x, 'dock');
        if (!x.fold) el.style.flex = `${x.size} 1 0`;
        dock.append(el);
      });
    for (const x of c.free) {
      const el = groupEl(x, 'free');
      place(el, (x.at ??= { x: 60, y: 60, w: 300, h: 320 }));
      if (x.fold) el.style.height = 'auto';
      el.insertAdjacentHTML('beforeend', '<span class="pk-size"></span>');
      free.append(el);
    }
    for (const [p, y] of tops) if (y && p.isConnected) p.scrollTop = y;
    badges();
    save();
    o.changed();
  };
  const badges = () => document.querySelectorAll<HTMLElement>('#dock .pk-n, #panels-free .pk-n').forEach((n) => {
    const v = panels.get(n.dataset.n ?? (n.parentElement as HTMLElement).dataset.p!)?.badge?.() ?? '';
    if (n.textContent !== v) n.textContent = v;
  });
  const take = (id: string) => {
    for (const x of all()) x.p = x.p.filter((p) => p !== id);
  };
  const close = (id: string) => {
    if (fly === id) fly = '';
    take(id);
    const gone = opened.delete(id) && panels.get(id)?.temp;
    render();
    if (gone) gone();
  };
  /** Puts a panel in sight, wherever it is. */
  const show = (id: string) => {
    if (step === 'envoyer' || !panels.has(id)) return;
    let x = groupOf(id);
    if (!x && panels.get(id)!.temp) { // always the same place: the first group
      opened.add(id);
      tidy();
      x = groupOf(id);
    }
    if (!x) {
      const c = cur();
      x = c.dock[c.dock.length - 1];
      if (x) x.p.push(id);
      else c.dock.push((x = g(id)));
    }
    if (x.on === id && !x.fold && !(cur().icons && cur().dock.includes(x) && fly !== id)) return;
    x.on = id;
    x.fold = false;
    if (cur().icons && cur().dock.includes(x)) fly = id;
    render();
  };
  const setSpace = (id: string) => {
    if (!kept.mine[id] && !SPACES[id]) return;
    kept.cur = id;
    fly = '';
    render();
  };
  const reset = () => (delete kept.live[kept.cur], (fly = ''), render());

  /* ---- moving a tab ---- */
  const drag = (id: string, e: PointerEvent, whole: Group | null) => {
    const x0 = e.clientX, y0 = e.clientY;
    let moving = false, drop: (() => void) | null = null;
    const ghost = document.createElement('div');
    ghost.id = 'panel-ghost';
    ghost.textContent = t(panels.get(id)!.title);
    const line = (r: { left: number; top: number; width: number; height: number }) => {
      mark.hidden = false;
      mark.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    };
    const move = (m: PointerEvent) => {
      if (!moving && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return;
      if (!moving) (moving = true), document.body.append(ghost), document.body.classList.add('panel-moving');
      ghost.style.transform = `translate(${m.clientX + 10}px,${m.clientY + 8}px)`;
      drop = null;
      mark.hidden = true;
      const c = cur(), ids = whole ? [...whole.p] : [id];
      const put = (f: (made: Group) => void) => () => {
        const made: Group = { p: ids, on: id, size: whole?.size ?? 4 };
        ids.forEach(take);
        f(made);
      };
      const over = document.elementFromPoint(m.clientX, m.clientY) as HTMLElement | null, el = over?.closest<HTMLElement>('.pk:not(.pk-fly)'), to: Group | undefined = (el as any)?.g;
      const d = dock.getBoundingClientRect();
      if (el && to && to !== whole) {
        const r = el.getBoundingClientRect(), h = el.querySelector('.pk-h')!.getBoundingClientRect(), inDock = c.dock.includes(to);
        if (m.clientY < h.bottom || !inDock || to.fold || Math.abs(m.clientY - (h.bottom + r.bottom) / 2) < (r.bottom - h.bottom) * 0.25) { // with the others, in tabs
          const tabs = Array.from(el.querySelectorAll<HTMLElement>('.pk-t')), before = m.clientY < h.bottom ? tabs.find((b) => m.clientX < b.getBoundingClientRect().left + b.offsetWidth / 2) : undefined;
          const at = before?.dataset.p;
          line(m.clientY < h.bottom ? { left: (before ?? tabs[tabs.length - 1]).getBoundingClientRect()[before ? 'left' : 'right'] - 1, top: h.top + 3, width: 3, height: h.height - 6 } : { left: r.left + 3, top: h.bottom, width: r.width - 6, height: r.bottom - h.bottom - 3 });
          if (at !== id) drop = put(() => {
            const k = at ? to.p.indexOf(at) : to.p.length;
            to.p.splice(k < 0 ? to.p.length : k, 0, ...ids);
            (to.on = id), (to.fold = false);
          });
        } else {
          const under = m.clientY > (h.bottom + r.bottom) / 2;
          line({ left: r.left, top: (under ? r.bottom : r.top) - 2, width: r.width, height: 4 });
          drop = put((made) => {
            const k = c.dock.indexOf(to);
            c.dock.splice(k < 0 ? c.dock.length : k + (under ? 1 : 0), 0, made);
          });
        }
      } else if (!el && (m.clientX > innerWidth - 40 || (m.clientX > d.left && m.clientY > d.top && m.clientX < d.right))) { // back in the column
        line({ left: d.width ? d.left : innerWidth - 6, top: d.top, width: d.width || 6, height: 4 });
        drop = put((made) => c.dock.push(made));
      } else if (!el && over && main.contains(over)) { // out of the column: its own window
        const r = main.getBoundingClientRect(), at = { x: m.clientX - r.left - 30, y: m.clientY - r.top - 12, w: whole?.at?.w ?? 300, h: whole?.at?.h ?? 340 };
        drop = put((made) => ((made.at = at), c.free.push(made)));
      }
    };
    const up = (m: PointerEvent) => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      ghost.remove();
      mark.hidden = true;
      document.body.classList.remove('panel-moving');
      if (moving && m.type === 'pointerup' && drop) drop(), render();
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  };
  const follow = (e: PointerEvent, f: (m: PointerEvent) => void, end: () => void = save) => {
    e.preventDefault();
    const up = () => (window.removeEventListener('pointermove', f), window.removeEventListener('pointerup', up), end());
    window.addEventListener('pointermove', f);
    window.addEventListener('pointerup', up);
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    const el = e.target as HTMLElement, tab = el.closest<HTMLElement>('.pk-t'), box = el.closest<HTMLElement>('.pk'), x: Group = (box as any)?.g;
    if (tab) {
      const id = tab.dataset.p!;
      if (box!.classList.contains('pk-fly')) return drag(id, e, null);
      if (x.on !== id || x.fold) (x.on = id), (x.fold = false), render();
      return drag(id, e, cur().free.includes(x) && x.p.length === 1 ? x : null);
    }
    if (el.className === 'pk-s') {
      const a = el.previousElementSibling as HTMLElement, b = el.nextElementSibling as HTMLElement, ga: Group = (a as any).g, gb: Group = (b as any).g;
      if (ga.fold || gb.fold) return;
      const y0 = e.clientY, ha = a.offsetHeight, hb = b.offsetHeight, sum = ga.size + gb.size;
      return follow(e, (m) => {
        const h = Math.max(70, Math.min(ha + hb - 70, ha + m.clientY - y0));
        ga.size = (sum * h) / (ha + hb);
        gb.size = sum - ga.size;
        a.style.flex = `${ga.size} 1 0`;
        b.style.flex = `${gb.size} 1 0`;
      });
    }
    if (!x?.at || !box) return;
    const at = x.at, x0 = e.clientX, y0 = e.clientY, was = { ...at };
    if (el.className === 'pk-size') return follow(e, (m) => ((at.w = was.w + m.clientX - x0), (at.h = was.h + m.clientY - y0), place(box, at)));
    if (el.closest('.pk-h') && !el.closest('button')) follow(e, (m) => ((at.x = was.x + m.clientX - x0), (at.y = was.y + m.clientY - y0), place(box, at), x.fold && (box.style.height = 'auto')));
  };
  const click = (e: MouseEvent) => {
    const el = e.target as HTMLElement, ico = el.closest<HTMLElement>('[data-ico]')?.dataset.ico, box = el.closest<HTMLElement>('.pk'), x: Group = (box as any)?.g;
    if (el.closest('[data-dk]')) return (cur().icons = !cur().icons), (fly = ''), render();
    if (ico) {
      const q = groupOf(ico)!;
      fly = fly === ico ? '' : ico;
      q.on = ico;
      return render();
    }
    const m = el.closest<HTMLElement>('.pk-m');
    if (!m || !x) return;
    const id = box!.classList.contains('pk-fly') ? fly : x.on, r = m.getBoundingClientRect(), isFree = cur().free.includes(x);
    o.menu([
      { label: x.fold ? 'Déplier le groupe' : 'Replier le groupe', run: () => ((x.fold = !x.fold), render()) },
      isFree ? { label: 'Remettre dans la colonne', run: () => (take(id), cur().dock.push({ p: [id], on: id, size: 4 }), render()) } : { label: 'Détacher le panneau', run: () => (take(id), cur().free.push({ p: [id], on: id, size: 4, at: { x: 70, y: 40, w: 300, h: 340 } }), render()) },
      { label: 'Fermer le panneau', run: () => close(id) }, '-',
      { label: 'Tout replier en icônes', check: () => !!cur().icons, run: () => ((cur().icons = !cur().icons), (fly = ''), render()) },
      { label: 'Réinitialiser l’espace de travail', run: reset },
    ], r.right - 200, r.bottom + 2);
  };
  for (const h of [dock, free]) {
    h.addEventListener('pointerdown', down);
    h.addEventListener('click', click);
    h.addEventListener('dblclick', (e) => {
      const x: Group = ((e.target as HTMLElement).closest('.pk-h')?.parentElement as any)?.g;
      if (x && !(e.target as HTMLElement).closest('.pk-m, .pk-fly')) (x.fold = !x.fold), render();
    });
    h.addEventListener('keydown', (e) => { // from tab to tab with the arrows
      const b = (e.target as HTMLElement).closest<HTMLElement>('.pk-t'), x: Group = (b?.closest('.pk') as any)?.g;
      if (!b || !x || !/^Arrow(Left|Right)$/.test(e.key)) return e.key === 'Enter' && b && x ? ((x.on = b.dataset.p!), render()) : undefined;
      x.on = x.p[(x.p.indexOf(b.dataset.p!) + (e.key === 'ArrowLeft' ? x.p.length - 1 : 1)) % x.p.length];
      render();
      document.querySelector<HTMLElement>(`.pk-t[data-p=${x.on}]`)?.focus();
    });
  }
  return {
    add: (id: string, title: string, ic: string, el: HTMLElement, badge?: () => string, temp?: () => void) => (stash.append(el), panels.set(id, { el, title, icon: ic, badge, temp })),
    list: () => [...panels].map(([id, p]) => ({ id, title: p.title, on: !!groupOf(id) })),
    show, close, badges, reset, setSpace, render,
    toggle: (id: string) => (groupOf(id) ? close(id) : show(id)),
    setStep: (s: Step) => ((step = s), (fly = ''), render()),
    width: (w?: number | null) => (w !== undefined && ((cur().width = w ?? undefined), save()), cur().width),
    icons: () => !!cur().icons,
    space: () => ({ id: kept.cur, ...space() }),
    spaces: () => [...Object.entries(SPACES), ...Object.entries(kept.mine)].map(([id, s]) => ({ id, ...s })),
    saveSpace: () => o.ask(t('Nom de l’espace de travail'), '', (v) => {
      const name = v.trim().slice(0, 30);
      if (!name) return;
      const id = 'x-' + name;
      const base = kept.cur;
      kept.mine[id] = { name, step: step === 'envoyer' ? undefined : step, mine: true, layouts: structuredClone({ ...space().layouts, ...kept.live[base] }) };
      delete kept.live[id];
      delete kept.live[base]; // what was moved now belongs to the new one
      kept.cur = id;
      render();
    }),
    removeSpace: () => {
      if (!kept.mine[kept.cur]) return;
      delete kept.mine[kept.cur];
      delete kept.live[kept.cur];
      setSpace('essentiel');
    },
  };
}
