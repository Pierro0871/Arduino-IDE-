/* State machine editor: steps and arrows drawn on a canvas, then the blocks are written (a variable « etat »,
 * one « si etat = … » per step, the arrows as conditions, the entry actions when an arrow is taken). */
import type { Circuit, CPart } from './circuit';

export interface SmAction { kind: 'led' | 'tone' | 'text' | 'relay' | 'servo'; part: string; on?: boolean; value?: number; text?: string }
export interface SmCond { kind: 'button' | 'time' | 'sensor' | 'free'; part?: string; secs?: number; op?: 'LT' | 'GT'; value?: number }
export interface SmState { id: string; name: string; x: number; y: number; actions: SmAction[] }
export interface SmArrow { id: string; from: string; to: string; cond: SmCond }
export interface StateMachine { states: SmState[]; arrows: SmArrow[]; start: string }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const SENSOR_BLOCK: Record<string, string> = { light: 'comp_light', temp: 'comp_temp', ultrasonic: 'comp_distance', pot: 'comp_pot', soil: 'comp_soil', gas: 'comp_gas', sound: 'comp_sound', rain: 'comp_rain', slide: 'comp_slide', hx711: 'comp_hx711' };
const W = 130, H = 54;

export function newMachine(): StateMachine {
  return {
    states: [{ id: 's1', name: 'Attente', x: 40, y: 60, actions: [] }, { id: 's2', name: 'Action', x: 280, y: 60, actions: [] }],
    arrows: [{ id: 'a1', from: 's1', to: 's2', cond: { kind: 'time', secs: 3 } }, { id: 'a2', from: 's2', to: 's1', cond: { kind: 'time', secs: 3 } }],
    start: 's1',
  };
}

/* ---------------- The blocks ---------------- */
const num = (n: number) => ({ block: { type: 'math_number', fields: { NUM: n } } });
const txt = (s: string) => ({ block: { type: 'text', fields: { TEXT: s } } });
const chain = (list: any[]) => {
  const l = list.filter(Boolean);
  for (let i = l.length - 1; i > 0; i--) {
    let tail = l[i - 1];
    while (tail.next) tail = tail.next.block;
    tail.next = { block: l[i] };
  }
  return l[0];
};
function actionBlock(a: SmAction, c: Circuit): any {
  const p = c.parts.find((x) => x.id === a.part);
  if (!p) return null;
  switch (a.kind) {
    case 'led': return { type: 'comp_led', fields: { PART: p.id, STATE: a.on ? 'HIGH' : 'LOW' } };
    case 'relay': return { type: 'comp_relay', fields: { PART: p.id, STATE: a.on ? 'HIGH' : 'LOW' } };
    case 'tone': return { type: 'comp_tone', fields: { PART: p.id }, inputs: { FREQ: num(a.value ?? 880), DURATION: num(200) } };
    case 'servo': return { type: 'comp_servo', fields: { PART: p.id }, inputs: { ANGLE: num(a.value ?? 90) } };
    case 'text': return { type: 'comp_scr_align', fields: { PART: p.id, ALIGN: '1' }, inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: a.text ?? '' } } }, ROW: num(1) } };
  }
}
function condBlock(k: SmCond, c: Circuit): any {
  if (k.kind === 'button' && k.part) return { block: { type: 'comp_button', fields: { PART: k.part } } };
  if (k.kind === 'time') return { block: { type: 'logic_compare', fields: { OP: 'GTE' }, inputs: { A: { block: { type: 'chrono_value', fields: { N: '0' } } }, B: num(k.secs ?? 1) } } };
  if (k.kind === 'sensor' && k.part) {
    const p = c.parts.find((x) => x.id === k.part);
    const bt = p && SENSOR_BLOCK[p.type];
    if (bt) return { block: { type: 'logic_compare', fields: { OP: k.op ?? 'GT' }, inputs: { A: { block: { type: bt, fields: { PART: k.part, ...(bt === 'comp_dht' ? { WHAT: 'T' } : {}) } } }, B: num(k.value ?? 50) } } };
  }
  return undefined; // « à compléter » : the slot stays empty, the block check will show it
}
/** The blocks of the machine: what goes in « au démarrage » and in « répéter indéfiniment ». */
export function machineBlocks(m: StateMachine, c: Circuit): { setup: any; loop: any } {
  const setEtat = (name: string) => ({ type: 'texte_set', fields: { VAR: { name: 'etat', type: 'Texte' } }, inputs: { VALUE: txt(name) } });
  const enter = (s: SmState) => chain([setEtat(s.name), { type: 'chrono_start', fields: { N: '0' } }, ...s.actions.map((a) => actionBlock(a, c))]);
  const start = m.states.find((s) => s.id === m.start) ?? m.states[0];
  const branches = m.states.map((s) => {
    const outs = m.arrows.filter((a) => a.from === s.id);
    const ifs = outs.map((a) => {
      const to = m.states.find((x) => x.id === a.to);
      const cond = condBlock(a.cond, c);
      return to ? { type: 'controls_if', inputs: { ...(cond ? { IF0: cond } : {}), DO0: { block: enter(to) } } } : null;
    });
    return { s, body: chain(ifs) };
  });
  const loop = branches.length
    ? {
        type: 'controls_if',
        extraState: { elseIfCount: branches.length - 1 },
        inputs: Object.fromEntries(
          branches.flatMap(({ s, body }, i) => [
            [`IF${i}`, { block: { type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: { block: { type: 'texte_get', fields: { VAR: { name: 'etat', type: 'Texte' } } } }, B: txt(s.name) } } }],
            ...(body ? [[`DO${i}`, { block: body }]] : []),
          ]),
        ),
      }
    : null;
  return { setup: start ? enter(start) : null, loop };
}

/* ---------------- The editor ---------------- */
export function openMachineEditor(m: StateMachine, c: Circuit, label: (p: CPart) => string, saved: () => void, insert: (m: StateMachine) => void) {
  document.getElementById('sm-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'sm-dlg';
  let sel: { s?: string; a?: string } = { s: m.states[0]?.id };
  let linkFrom: string | null = null;
  const parts = (types: string[]) => c.parts.filter((p) => types.includes(p.type));
  const opt = (list: CPart[], v?: string) => list.map((p) => `<option value="${p.id}"${p.id === v ? ' selected' : ''}>${esc(label(p))}</option>`).join('');
  const arrowPath = (a: SmArrow) => {
    const f = m.states.find((s) => s.id === a.from), t2 = m.states.find((s) => s.id === a.to);
    if (!f || !t2) return '';
    const back = m.arrows.some((b) => b.from === a.to && b.to === a.from);
    const x1 = f.x + W / 2, y1 = f.y + H / 2, x2 = t2.x + W / 2, y2 = t2.y + H / 2;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, off = back ? 14 : 0;
    // from the edge of the boxes, not their middle
    const cut = (ox: number, oy: number, ddx: number, ddy: number) => {
      const k = Math.min(Math.abs((W / 2 + 6) / (ddx || 1e-9)), Math.abs((H / 2 + 6) / (ddy || 1e-9)));
      return [ox + ddx * k, oy + ddy * k];
    };
    const [ax, ay] = cut(x1 + nx * off, y1 + ny * off, dx / len, dy / len);
    const [bx, by] = cut(x2 + nx * off, y2 + ny * off, -dx / len, -dy / len);
    return `M${ax},${ay} L${bx},${by}`;
  };
  /** Beside its own arrow: on the same side as the offset of a two-way pair. */
  const labelPos = (a: SmArrow) => {
    const f = m.states.find((s) => s.id === a.from), t2 = m.states.find((s) => s.id === a.to);
    if (!f || !t2) return null;
    const back = m.arrows.some((b) => b.from === a.to && b.to === a.from);
    const dx = t2.x - f.x, dy = t2.y - f.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, off = back ? 30 : 12;
    return { x: (f.x + t2.x) / 2 + W / 2 + nx * off, y: (f.y + t2.y) / 2 + H / 2 + ny * off + 4 };
  };
  const condText = (k: SmCond) => {
    const p = c.parts.find((x) => x.id === k.part);
    if (k.kind === 'button') return p ? `${label(p)} appuyé` : 'bouton ?';
    if (k.kind === 'time') return `après ${k.secs ?? 1} s`;
    if (k.kind === 'sensor') return p ? `${label(p)} ${k.op === 'LT' ? '<' : '>'} ${k.value ?? 50}` : 'capteur ?';
    return 'à compléter';
  };
  const render = () => {
    const S = m.states.find((s) => s.id === sel.s), A = m.arrows.find((a) => a.id === sel.a);
    const maxX = Math.max(560, ...m.states.map((s) => s.x + W + 20)), maxY = Math.max(300, ...m.states.map((s) => s.y + H + 20));
    box.innerHTML = `<div class="dr-panel sm-panel"><div class="dr-head"><b>🔀 Machine à états</b><span class="dr-hint">Des étapes et des flèches : « quand … passer à … ». Les blocs sont écrits pour toi.</span><button data-a="close">Fermer</button></div>
      <div class="insp-row"><button data-a="addstate">+ Étape</button><button data-a="link" class="${linkFrom ? 'primary' : ''}">${linkFrom ? 'Clique l’étape d’arrivée…' : '→ Flèche'}</button><span class="hint">Glisse les étapes pour les ranger. La première (★) est celle du démarrage.</span></div>
      <div class="sm-body"><div class="sm-canvas"><svg width="${maxX}" height="${maxY}"><defs><marker id="sm-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#9ecbff"/></marker></defs>
        ${m.arrows.map((a) => `<g class="sm-arrow${sel.a === a.id ? ' on' : ''}" data-arrow="${a.id}"><path d="${arrowPath(a)}" marker-end="url(#sm-arr)"/><path class="sm-hit" d="${arrowPath(a)}"/></g>`).join('')}
        ${m.arrows.map((a) => { const l = labelPos(a); return l ? `<text class="sm-cond" data-arrow="${a.id}" x="${l.x}" y="${l.y}" text-anchor="middle">${esc(condText(a.cond))}</text>` : ''; }).join('')}
        ${m.states.map((s) => `<g class="sm-state${sel.s === s.id ? ' on' : ''}" data-state="${s.id}" transform="translate(${s.x},${s.y})"><rect width="${W}" height="${H}" rx="12"/><text x="${W / 2}" y="${H / 2 - 3}" text-anchor="middle" class="sm-name">${s.id === m.start ? '★ ' : ''}${esc(s.name)}</text><text x="${W / 2}" y="${H / 2 + 14}" text-anchor="middle" class="sm-sub">${s.actions.length ? s.actions.length + ' action(s)' : 'aucune action'}</text></g>`).join('')}
      </svg></div>
      <div class="sm-side">${S ? `<div class="section-head">Étape</div>
          <label>Nom <input data-k="name" value="${esc(S.name)}" maxlength="20"></label>
          <div class="insp-row"><button data-a="start"${S.id === m.start ? ' disabled' : ''}>★ Étape de départ</button><button data-a="delstate" class="danger">Supprimer</button></div>
          <div class="section-head">En arrivant dans cette étape</div>
          ${S.actions.map((a, i) => `<div class="sm-act">${actionEditor(a, i)}<button data-a="delact" data-i="${i}">✕</button></div>`).join('') || '<p class="hint">Rien pour l’instant.</p>'}
          <select data-k="addact"><option value="">+ Ajouter une action…</option>${parts(['led']).length ? '<option value="led">allumer / éteindre une LED</option>' : ''}${parts(['buzzer']).length ? '<option value="tone">faire un bip</option>' : ''}${parts(['lcd', 'oled', 'tft']).length ? '<option value="text">écrire sur l’écran</option>' : ''}${parts(['relay']).length ? '<option value="relay">allumer / éteindre le relais</option>' : ''}${parts(['servo']).length ? '<option value="servo">tourner le servo</option>' : ''}</select>
          <p class="hint">D’autres actions ? Ajoute tes blocs dans le programme après, sous « si etat = ${esc(S.name)} ».</p>`
        : A ? `<div class="section-head">Flèche ${esc(m.states.find((s) => s.id === A.from)?.name ?? '')} → ${esc(m.states.find((s) => s.id === A.to)?.name ?? '')}</div>
          <label>Quand <select data-k="ckind"><option value="time"${A.cond.kind === 'time' ? ' selected' : ''}>après un temps</option>${parts(['button']).length ? `<option value="button"${A.cond.kind === 'button' ? ' selected' : ''}>un bouton est appuyé</option>` : ''}${parts(Object.keys(SENSOR_BLOCK)).length ? `<option value="sensor"${A.cond.kind === 'sensor' ? ' selected' : ''}>un capteur dépasse une valeur</option>` : ''}<option value="free"${A.cond.kind === 'free' ? ' selected' : ''}>à compléter dans les blocs</option></select></label>
          ${A.cond.kind === 'time' ? `<label>Temps <input type="number" data-k="secs" min="0" step="0.5" value="${A.cond.secs ?? 1}"> s dans l’étape</label>` : ''}
          ${A.cond.kind === 'button' ? `<label>Bouton <select data-k="cpart">${opt(parts(['button']), A.cond.part)}</select></label>` : ''}
          ${A.cond.kind === 'sensor' ? `<label>Capteur <select data-k="cpart">${opt(parts(Object.keys(SENSOR_BLOCK)), A.cond.part)}</select></label><label><select data-k="op"><option value="GT"${A.cond.op !== 'LT' ? ' selected' : ''}>plus de</option><option value="LT"${A.cond.op === 'LT' ? ' selected' : ''}>moins de</option></select> <input type="number" data-k="cval" value="${A.cond.value ?? 50}"></label>` : ''}
          <div class="insp-row"><button data-a="delarrow" class="danger">Supprimer la flèche</button></div>`
        : '<p class="hint">Clique une étape ou une flèche pour la régler.</p>'}</div></div>
      <div class="insp-row"><button data-a="insert" class="primary">✨ Écrire les blocs</button><span class="hint">Remplace « au démarrage » et « répéter indéfiniment » (Ctrl+Z pour revenir).</span></div></div>`;
  };
  const actionEditor = (a: SmAction, i: number) => {
    const list = parts(a.kind === 'led' ? ['led'] : a.kind === 'tone' ? ['buzzer'] : a.kind === 'text' ? ['lcd', 'oled', 'tft'] : a.kind === 'relay' ? ['relay'] : ['servo']);
    const p = `<select data-k="apart" data-i="${i}">${opt(list, a.part)}</select>`;
    if (a.kind === 'led' || a.kind === 'relay') return `<select data-k="aon" data-i="${i}"><option value="1"${a.on ? ' selected' : ''}>allumer</option><option value="0"${!a.on ? ' selected' : ''}>éteindre</option></select> ${p}`;
    if (a.kind === 'tone') return `bip ${p} <input type="number" data-k="aval" data-i="${i}" value="${a.value ?? 880}" style="width:60px"> Hz`;
    if (a.kind === 'servo') return `${p} à <input type="number" data-k="aval" data-i="${i}" value="${a.value ?? 90}" style="width:50px"> °`;
    return `${p} <input data-k="atext" data-i="${i}" value="${esc(a.text ?? '')}" maxlength="20" placeholder="texte">`;
  };
  render();
  document.body.appendChild(box);
  const changed = () => (saved(), render());
  // drag the steps
  let drag: { s: SmState; dx: number; dy: number; moved: boolean } | null = null;
  box.addEventListener('pointerdown', (e) => {
    const g = (e.target as Element).closest<SVGGElement>('[data-state]');
    if (!g) return;
    const s = m.states.find((x) => x.id === g.dataset.state)!;
    const svg = box.querySelector('svg')!.getBoundingClientRect();
    drag = { s, dx: e.clientX - svg.left - s.x, dy: e.clientY - svg.top - s.y, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || !box.isConnected) return;
    const svg = box.querySelector('svg')!.getBoundingClientRect();
    drag.s.x = Math.max(0, Math.round(e.clientX - svg.left - drag.dx));
    drag.s.y = Math.max(0, Math.round(e.clientY - svg.top - drag.dy));
    drag.moved = true;
    render();
  });
  window.addEventListener('pointerup', () => {
    if (drag?.moved) saved();
    drag = null;
  });
  box.addEventListener('click', (e) => {
    const el = e.target as Element;
    if (e.target === box) return box.remove();
    const st = el.closest<SVGGElement>('[data-state]')?.dataset.state;
    const ar = (el.closest('[data-arrow]') as HTMLElement | null)?.dataset.arrow;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (st) {
      if (linkFrom && linkFrom !== st) {
        m.arrows.push({ id: 'a' + Date.now().toString(36), from: linkFrom, to: st, cond: { kind: 'time', secs: 2 } });
        sel = { a: m.arrows[m.arrows.length - 1].id };
        linkFrom = null;
        return changed();
      }
      if (linkFrom === null) sel = { s: st };
      return render();
    }
    if (ar) return (sel = { a: ar }), render();
    const S = m.states.find((s) => s.id === sel.s);
    switch (a) {
      case 'close': return box.remove();
      case 'addstate': {
        const id = 's' + Date.now().toString(36);
        m.states.push({ id, name: `Étape ${m.states.length + 1}`, x: 40 + (m.states.length % 3) * 200, y: 60 + Math.floor(m.states.length / 3) * 110, actions: [] });
        sel = { s: id };
        return changed();
      }
      case 'link': linkFrom = linkFrom ? null : sel.s ?? m.states[0]?.id ?? null; return render();
      case 'start': if (S) m.start = S.id; return changed();
      case 'delstate':
        if (!S || m.states.length <= 1) return;
        m.states = m.states.filter((x) => x !== S);
        m.arrows = m.arrows.filter((x) => x.from !== S.id && x.to !== S.id);
        if (m.start === S.id) m.start = m.states[0].id;
        sel = {};
        return changed();
      case 'delarrow': m.arrows = m.arrows.filter((x) => x.id !== sel.a); sel = {}; return changed();
      case 'delact': S?.actions.splice(Number((el.closest('[data-i]') as HTMLElement).dataset.i), 1); return changed();
      case 'insert': insert(m); return box.remove();
    }
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    const k = el.dataset.k, i = Number(el.dataset.i);
    const S = m.states.find((s) => s.id === sel.s), A = m.arrows.find((x) => x.id === sel.a);
    if (S) {
      if (k === 'name') S.name = el.value.trim().replace(/"/g, '') || S.name;
      if (k === 'addact' && el.value) {
        const kind = el.value as SmAction['kind'];
        const list = parts(kind === 'led' ? ['led'] : kind === 'tone' ? ['buzzer'] : kind === 'text' ? ['lcd', 'oled', 'tft'] : kind === 'relay' ? ['relay'] : ['servo']);
        S.actions.push({ kind, part: list[0]?.id ?? '', on: true, value: kind === 'tone' ? 880 : 90, text: S.name });
      }
      const act = S.actions[i];
      if (act && k === 'apart') act.part = el.value;
      if (act && k === 'aon') act.on = el.value === '1';
      if (act && k === 'aval') act.value = Number(el.value);
      if (act && k === 'atext') act.text = el.value;
    }
    if (A) {
      if (k === 'ckind') {
        A.cond = { kind: el.value as SmCond['kind'] };
        const first = el.value === 'button' ? parts(['button'])[0] : el.value === 'sensor' ? parts(Object.keys(SENSOR_BLOCK))[0] : null;
        if (first) A.cond.part = first.id;
        if (el.value === 'time') A.cond.secs = 2;
      }
      if (k === 'secs') A.cond.secs = Number(el.value);
      if (k === 'cpart') A.cond.part = el.value;
      if (k === 'op') A.cond.op = el.value as 'LT' | 'GT';
      if (k === 'cval') A.cond.value = Number(el.value);
    }
    changed();
  });
}
