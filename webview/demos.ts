/* Built-in « videos »: a pointer that plays the steps for real in the IDE, with a caption for each step. */

export interface DemoStep {
  say: string;                                   // the caption
  at?: () => Element | { x: number; y: number } | null; // where the pointer goes
  click?: boolean;                               // a click ripple at the end of the move
  run?: () => void | Promise<void>;              // what really happens
  wait?: number;                                 // ms to read the caption (default 1800)
}
export interface Demo { id: string; title: string; what: string; steps: () => DemoStep[] }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const center = (t: Element | { x: number; y: number }) => {
  if ('x' in t && !(t instanceof Element)) return t;
  const r = (t as Element).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

let playing = false;
/** Plays a demo; the end callback gives the hand back (restores the project). */
export async function playDemo(demo: Demo, end: () => void) {
  if (playing) return;
  playing = true;
  const layer = document.createElement('div');
  layer.id = 'demo-layer';
  layer.innerHTML = `<div class="demo-ptr"><svg width="26" height="26" viewBox="0 0 26 26"><path d="M3 2 L3 21 L8 16 L12 24 L15 22.5 L11 15 L18 15 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg></div>
    <div class="demo-cap"><div class="demo-title">▶ ${demo.title}</div><div class="demo-say"></div><div class="demo-bar"><span></span></div><div class="demo-btns"><button data-a="pause">⏸ Pause</button><button data-a="stop">✕ Arrêter</button></div></div>`;
  document.body.appendChild(layer);
  const ptr = layer.querySelector<HTMLElement>('.demo-ptr')!;
  const say = layer.querySelector<HTMLElement>('.demo-say')!;
  const bar = layer.querySelector<HTMLElement>('.demo-bar span')!;
  let stopped = false, paused = false;
  layer.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'stop') stopped = true;
    if (a === 'pause') {
      paused = !paused;
      (e.target as HTMLElement).closest('button')!.textContent = paused ? '▶ Reprendre' : '⏸ Pause';
    }
  });
  const hold = async (ms: number) => {
    for (let t = 0; t < ms || paused; t += 100) {
      if (stopped) return;
      await sleep(100);
    }
  };
  ptr.style.left = innerWidth / 2 + 'px';
  ptr.style.top = innerHeight / 2 + 'px';
  const steps = demo.steps();
  try {
    for (let i = 0; i < steps.length && !stopped; i++) {
      const s = steps[i];
      say.textContent = s.say;
      bar.style.width = `${((i + 1) / steps.length) * 100}%`;
      let target = s.at?.();
      if (target instanceof Element) {
        // the step of the interface where it is, then its place there
        window.dispatchEvent(new CustomEvent('show-target', { detail: target }));
        target.scrollIntoView({ block: 'nearest' });
        await sleep(120);
        target = s.at?.();
      }
      if (target) {
        const c = center(target);
        ptr.style.left = c.x + 'px';
        ptr.style.top = c.y + 'px';
        if (target instanceof Element) {
          target.classList.add('demo-hl');
          setTimeout(() => target.classList.remove('demo-hl'), 1600);
        }
        await hold(750);
        if (s.click) {
          const ring = document.createElement('div');
          ring.className = 'demo-click';
          ring.style.left = c.x + 'px';
          ring.style.top = c.y + 'px';
          layer.appendChild(ring);
          setTimeout(() => ring.remove(), 600);
        }
      }
      if (stopped) break;
      await s.run?.();
      await hold(s.wait ?? 1800);
    }
    if (!stopped) {
      say.textContent = 'Fini ! Tu peux refaire pareil toi-même.';
      layer.querySelector('.demo-btns')!.innerHTML = '<button data-a="stop" class="primary">↩ Revenir à mon projet</button>';
      while (!stopped) await sleep(150);
    }
  } finally {
    layer.remove();
    playing = false;
    end();
  }
}
