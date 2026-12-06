/* Melody editor: a piano to click, the notes as tiles, listen; the result is the text of « jouer la mélodie ». */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const NAMES = ['do', 'do#', 'ré', 'ré#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si'];
const DURS: [number, string, string][] = [[1, 'ronde', '𝅝'], [2, 'blanche', '𝅗𝅥'], [4, 'noire', '♩'], [8, 'croche', '♪'], [16, 'double croche', '𝅘𝅥𝅯']];
interface Note { n: number | null; oct: number; d: number } // n: 0-11, null = silence

/** « do ré mi:8 sol5 - » → notes (the format of the block). */
export function parseNotes(text: string): Note[] {
  const out: Note[] = [];
  for (const tok of text.trim().split(/\s+/).filter(Boolean)) {
    const [name, dur] = tok.split(':');
    const d = [1, 2, 4, 8, 16].includes(Number(dur)) ? Number(dur) : 4;
    if (name === '-' || name === 'silence') {
      out.push({ n: null, oct: 4, d });
      continue;
    }
    const m = /^([a-zé]+)(#?)(\d?)$/i.exec(name.normalize('NFC'));
    if (!m) continue;
    const base = NAMES.indexOf(m[1].toLowerCase().replace('re', 'ré'));
    if (base < 0) continue;
    out.push({ n: base + (m[2] ? 1 : 0), oct: m[3] ? Number(m[3]) : 4, d });
  }
  return out;
}
export function notesText(notes: Note[]): string {
  return notes.map((x) => (x.n === null ? '-' : NAMES[x.n] + (x.oct !== 4 ? x.oct : '')) + (x.d !== 4 ? ':' + x.d : '')).join(' ');
}
const freq = (x: Note) => (x.n === null ? 0 : 440 * Math.pow(2, (x.n + 12 * x.oct - 57) / 12));

let audio: AudioContext | null = null;
function beep(f: number, ms: number, at = 0) {
  if (!f) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.value = 0.06;
    o.connect(g).connect(audio.destination);
    const t0 = audio.currentTime + at;
    o.start(t0);
    g.gain.setTargetAtTime(0, t0 + ms / 1000 * 0.85, 0.01);
    o.stop(t0 + ms / 1000);
  } catch {
    /* no sound here */
  }
}

/** Opens the editor; done(text) gives the melody back to the block. */
export function openMelodyEditor(start: string, tempo: number, done: (text: string) => void) {
  document.getElementById('mel-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'mel-dlg';
  const notes = parseNotes(start);
  let dur = 4, sel = -1, bpm = tempo || 120;
  const ms = (d: number) => (60000 / bpm) * (4 / d);
  const keys = () => {
    let white = '', black = '';
    let wi = 0;
    for (const oct of [4, 5]) for (let n = 0; n < 12; n++) {
      const isBlack = NAMES[n].includes('#');
      if (isBlack) black += `<button class="pk black" data-n="${n}" data-o="${oct}" style="left:${wi * 34 - 11}px" title="${NAMES[n]}${oct === 5 ? ' aigu' : ''}"></button>`;
      else {
        white += `<button class="pk white" data-n="${n}" data-o="${oct}" title="${NAMES[n]}${oct === 5 ? ' aigu' : ''}"><span>${NAMES[n]}</span></button>`;
        wi++;
      }
    }
    return `<div class="piano">${white}${black}</div>`;
  };
  const render = () => {
    box.innerHTML = `<div class="dr-panel" style="width:min(780px,96vw)"><div class="dr-head"><b>🎹 Éditeur de mélodie</b><span class="dr-hint">Clique les touches : la note s’ajoute (ou remplace la note choisie).</span><button data-a="close">Fermer</button></div>
      <div class="insp-row"><b>Durée</b>${DURS.map(([d, n, s]) => `<button data-d="${d}" class="${d === dur ? 'on' : ''}" title="${n}">${s} ${n}</button>`).join('')}<button data-a="rest" title="Un silence de cette durée">𝄽 silence</button></div>
      ${keys()}
      <div class="mel-notes">${notes.map((x, i) => `<button class="mel-n${i === sel ? ' on' : ''}${x.n === null ? ' rest' : ''}" data-i="${i}">${x.n === null ? '𝄽' : esc(NAMES[x.n]) + (x.oct === 5 ? '⁺' : '')}<small>${DURS.find((d) => d[0] === x.d)?.[2] ?? ''}</small></button>`).join('') || '<span class="hint">Pas encore de note.</span>'}</div>
      <div class="insp-row">${sel >= 0 ? '<button data-a="left">←</button><button data-a="right">→</button><button data-a="del">Supprimer la note</button><button data-a="unsel">Ne plus choisir</button>' : ''}<button data-a="clear" class="danger">Tout effacer</button></div>
      <div class="insp-row"><button data-a="play">▶ Écouter</button><label>Tempo <input type="number" data-k="bpm" value="${bpm}" min="40" max="240" style="width:60px"> noires par minute</label></div>
      <div class="mel-text"><code>${esc(notesText(notes)) || '—'}</code></div>
      <div class="insp-row"><button data-a="ok" class="primary">✔ Mettre dans le bloc</button></div></div>`;
  };
  render();
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (e.target === box) return box.remove();
    const key = el.closest<HTMLElement>('[data-n]');
    const d = el.closest<HTMLElement>('[data-d]')?.dataset.d;
    const i = el.closest<HTMLElement>('[data-i]')?.dataset.i;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (key) {
      const nt: Note = { n: Number(key.dataset.n), oct: Number(key.dataset.o), d: dur };
      beep(freq(nt), Math.min(600, ms(dur)));
      if (sel >= 0) notes[sel] = nt, (sel = Math.min(sel + 1, notes.length) === notes.length ? -1 : sel + 1);
      else notes.push(nt);
    } else if (d) {
      dur = Number(d);
      if (sel >= 0) notes[sel].d = dur;
    } else if (i !== undefined) {
      sel = Number(i) === sel ? -1 : Number(i);
      if (sel >= 0) beep(freq(notes[sel]), Math.min(600, ms(notes[sel].d)));
    } else if (a === 'rest') {
      const r: Note = { n: null, oct: 4, d: dur };
      if (sel >= 0) notes[sel] = r;
      else notes.push(r);
    } else if (a === 'del' && sel >= 0) (notes.splice(sel, 1), (sel = -1));
    else if (a === 'left' && sel > 0) ([notes[sel - 1], notes[sel]] = [notes[sel], notes[sel - 1]]), sel--;
    else if (a === 'right' && sel >= 0 && sel < notes.length - 1) ([notes[sel + 1], notes[sel]] = [notes[sel], notes[sel + 1]]), sel++;
    else if (a === 'unsel') sel = -1;
    else if (a === 'clear') (notes.length = 0), (sel = -1);
    else if (a === 'play') {
      let at = 0;
      for (const x of notes) {
        beep(freq(x), ms(x.d) * 0.9, at / 1000);
        at += ms(x.d);
      }
      return;
    } else if (a === 'ok') {
      done(notesText(notes));
      return box.remove();
    } else if (a === 'close') return box.remove();
    else return;
    render();
  });
  box.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.k === 'bpm') bpm = Math.max(40, Math.min(240, Number(el.value) || 120));
  });
}
