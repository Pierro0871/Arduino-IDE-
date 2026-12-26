/* « Photo vers écran » : the window. The big picture is the screen itself: the photo moves and grows under it, and every setting shows at once. */
import type { CPart } from './circuit';
import { t } from './i18n';
import { type Photo, makePhoto, photoRgba, photoSize } from './photo';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface PhotoHost {
  screens: { part: CPart; label: string; kind: 'oled' | 'tft'; w: number; h: number }[];
  /** Bytes of the program: the most it can hold, what it takes now, the most for one photo. */
  room: { max: number; used: number; one: number };
  add: (p: Photo, partId: string, x: number, y: number) => void;
}
const kb = (n: number) => (n < 1024 ? n + ' ' + t('octets') : (n / 1024).toFixed(n < 10240 ? 1 : 0).replace('.', ',') + ' ' + t('Ko'));
const COLOURS: [number, string][] = [[4, '4'], [16, '16'], [256, '256'], [65536, '65 000']];

export function photoDialog(host: PhotoHost, file?: File, part?: string) {
  document.getElementById('photo-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'photo-dlg';
  box.className = 'modal-dlg';
  let scr = host.screens.find((s) => s.part.id === part) ?? host.screens[0];
  let img: ImageBitmap | null = null, name = '', cx = 0.5, cy = 0.5, zoom = 1, photo: Photo | null = null;
  const o = { size: 100, form: 'ecran', colours: 256, dither: true, light: 0, contrast: 0, negative: false };
  const small = host.room.max < 300000;
  if (small) (o.colours = 16), (o.size = 50);
  const slider = (k: string, label: string, min: number, max: number) => `<label class="pv-sl"><span>${esc(t(label))}</span><input type="range" data-k="${k}" min="${min}" max="${max}" value="${(o as any)[k]}"><output></output></label>`;
  box.innerHTML = `<div class="dr-panel pv-panel"><div class="dr-head"><b>${esc(t('Photo vers écran'))}</b><button data-a="close">${esc(t('Fermer'))}</button></div>
    <div class="pv-body"><div class="pv-left"><div class="pv-stage"><canvas></canvas><div class="pv-drop"><b>${esc(t('Dépose une photo ici'))}</b><span>${esc(t('ou colle-la avec Ctrl+V'))}</span><button data-a="pick" class="primary">${esc(t('Choisir un fichier…'))}</button></div></div>
      <p class="hint pv-tip" hidden>${esc(t('Glisse la photo pour la cadrer, molette pour l’agrandir.'))}</p></div>
    <div class="pv-side" inert>
      ${host.screens.length > 1 ? `<label class="pv-row"><span>${esc(t('Écran'))}</span><select data-k="screen">${host.screens.map((s) => `<option value="${s.part.id}"${s === scr ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>` : ''}
      <div class="pv-row"><span>${esc(t('Forme'))}</span><div class="pv-seg" data-g="form">${[['ecran', 'Écran'], ['photo', 'Photo'], ['carre', 'Carré']].map(([v, l]) => `<button data-v="${v}">${esc(t(l))}</button>`).join('')}</div></div>
      ${slider('size', 'Taille', 10, 100)}${slider('zoom', 'Zoom', 0, 100)}
      <div class="pv-row pv-tft"><span>${esc(t('Couleurs'))}</span><div class="pv-seg" data-g="colours">${COLOURS.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div></div>
      <div class="pv-row"><span>${esc(t('Dessin'))}</span><div class="pv-seg" data-g="dither"><button data-v="1">${esc(t('Dégradés'))}</button><button data-v="0">${esc(t('Traits nets'))}</button></div></div>
      ${slider('light', 'Lumière', -100, 100)}${slider('contrast', 'Contraste', -100, 100)}
      <label class="pv-check"><input type="checkbox" data-k="negative"> ${esc(t('Négatif (échange clair et foncé)'))}</label>
      <div class="pv-mem"><div class="pv-memt"><b></b><span></span></div><div class="pv-bar"><i></i><i></i></div><p></p></div>
      <label class="pv-row"><span>${esc(t('Nom'))}</span><input data-k="name" maxlength="30"></label>
    </div></div>
    <footer class="pv-foot"><button data-a="other">${esc(t('Autre photo…'))}</button><span></span><button data-a="add" class="primary" disabled>${esc(t('Ajouter au programme'))}</button></footer>
    <input type="file" accept="image/*" hidden></div>`;
  document.body.appendChild(box);
  const q = <E extends HTMLElement>(s: string) => box.querySelector<E>(s)!;
  const cv = q<HTMLCanvasElement>('canvas'), pick = q<HTMLInputElement>('input[type=file]'), add = q<HTMLButtonElement>('[data-a=add]');

  /** Size of the picture on the screen, in dots. */
  const size = (): [number, number] => {
    const k = o.size / 100, ratio = o.form === 'photo' && img ? img.width / img.height : o.form === 'carre' ? 1 : scr.w / scr.h;
    const w = Math.min(scr.w, scr.h * ratio), z = (v: number) => Math.max(4, Math.round(v * k));
    return [z(w), z(w / ratio)];
  };
  /** The part of the photo that is kept. */
  const crop = (w: number, h: number) => {
    const fit = Math.min(img!.width / w, img!.height / h) / zoom, sw = w * fit, sh = h * fit;
    cx = Math.max(sw / 2 / img!.width, Math.min(1 - sw / 2 / img!.width, cx));
    cy = Math.max(sh / 2 / img!.height, Math.min(1 - sh / 2 / img!.height, cy));
    return { x: cx * img!.width - sw / 2, y: cy * img!.height - sh / 2, sw, sh };
  };
  const work = document.createElement('canvas');
  const take = (w: number, h: number) => {
    const c = crop(w, h), g = work.getContext('2d', { willReadFrequently: true })!;
    (work.width = w), (work.height = h);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img!, c.x, c.y, c.sw, c.sh, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, rgb = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) (rgb[i * 3] = d[i * 4]), (rgb[i * 3 + 1] = d[i * 4 + 1]), (rgb[i * 3 + 2] = d[i * 4 + 2]);
    return rgb;
  };
  const free = () => host.room.max - host.room.used;
  const tooBig = (p: Photo) => photoSize(p) > free() || photoSize(p) > host.room.one;
  const meter = () => {
    const m = q('.pv-mem'), n = photo ? photoSize(photo) : 0, pc = (v: number) => Math.min(100, (v / host.room.max) * 100), bad = !!photo && tooBig(photo);
    m.classList.toggle('bad', bad);
    q('.pv-memt b').textContent = `${t('Mémoire')} : ${kb(n)}`;
    q('.pv-memt span').textContent = `${t('libre')} : ${kb(Math.max(0, free()))}`;
    const [a, b] = Array.from(m.querySelectorAll<HTMLElement>('.pv-bar i'));
    a.style.width = pc(host.room.used) + '%';
    b.style.width = Math.min(100 - pc(host.room.used), Math.max(0.8, pc(n))) + '%';
    m.querySelector('p')!.innerHTML = bad ? `${esc(t(n > host.room.one && n <= free() ? 'Trop grande pour une seule photo sur cette carte.' : 'Trop grande pour la mémoire de la carte.'))} <button data-a="fit">${esc(t('Réduire pour que ça rentre'))}</button>` : '';
    add.disabled = !photo || bad;
  };
  let soon = 0;
  const draw = () => (soon ||= requestAnimationFrame(() => {
    soon = 0;
    q('.pv-tft').hidden = scr.kind !== 'tft';
    box.querySelectorAll<HTMLElement>('.pv-seg').forEach((s) => s.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(String(Number((o as any)[s.dataset.g!]) || (o as any)[s.dataset.g!]) === b.dataset.v || (s.dataset.g === 'dither' && (o.dither ? '1' : '0') === b.dataset.v)))));
    const [w, h] = size();
    box.querySelectorAll<HTMLInputElement>('.pv-sl input').forEach((i) => (i.nextElementSibling!.textContent = i.dataset.k === 'size' ? `${w}×${h}` : i.dataset.k === 'zoom' ? `${zoom.toFixed(1).replace('.', ',')}×` : i.value));
    (cv.width = scr.w), (cv.height = scr.h);
    const room = q('.pv-stage').getBoundingClientRect(), k = Math.min((room.width - 28) / scr.w, (room.height - 28) / scr.h), z = k >= 2 ? Math.floor(k) : k;
    (cv.style.width = scr.w * z + 'px'), (cv.style.height = scr.h * z + 'px');
    const g = cv.getContext('2d')!;
    g.fillStyle = scr.kind === 'oled' ? '#05080f' : '#000';
    g.fillRect(0, 0, scr.w, scr.h);
    if (img) {
      photo = makePhoto(take(w, h), w, h, { screen: scr.kind, colours: o.colours, dither: o.dither, light: o.light, contrast: o.contrast, negative: o.negative }, 'p' + Date.now().toString(36), name);
      g.putImageData(new ImageData(photoRgba(photo) as any, w, h), Math.round((scr.w - w) / 2), Math.round((scr.h - h) / 2));
    }
    meter();
  }));
  const open = async (f: File) => {
    try {
      img = await createImageBitmap(f);
    } catch {
      q('.pv-drop b').textContent = t('Ce fichier n’est pas une image que je sais lire (PNG, JPG, WEBP, GIF, BMP).');
      return;
    }
    if (img.width > 1600 || img.height > 1600) { // no screen needs more, and everything stays quick
      const k = 1600 / Math.max(img.width, img.height);
      img = await createImageBitmap(img, { resizeWidth: Math.round(img.width * k), resizeHeight: Math.round(img.height * k), resizeQuality: 'high' });
    }
    name = f.name.replace(/\.\w+$/, '').slice(0, 30) || t('photo');
    q<HTMLInputElement>('[data-k=name]').value = name;
    (cx = cy = 0.5), (zoom = 1), (q<HTMLInputElement>('[data-k=zoom]').value = '0');
    box.classList.add('has');
    q('.pv-side').removeAttribute('inert');
    q('.pv-tip').hidden = false;
    draw();
  };
  const close = () => (window.removeEventListener('resize', draw), document.removeEventListener('paste', paste, true), box.remove());
  const paste = (e: ClipboardEvent) => {
    const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'));
    if (f) e.preventDefault(), e.stopPropagation(), void open(f);
  };
  document.addEventListener('paste', paste, true);
  window.addEventListener('resize', draw);
  pick.onchange = () => (pick.files?.[0] && void open(pick.files[0]), (pick.value = ''));
  box.addEventListener('dragover', (e) => (e.preventDefault(), e.stopPropagation(), box.classList.add('over')));
  box.addEventListener('dragleave', (e) => !box.contains(e.relatedTarget as Node) && box.classList.remove('over'));
  box.addEventListener('drop', (e) => {
    e.preventDefault(), e.stopPropagation(), box.classList.remove('over');
    if (e.dataTransfer?.files[0]) void open(e.dataTransfer.files[0]);
  });
  const setZoom = (z: number) => ((zoom = Math.max(1, Math.min(8, z))), (q<HTMLInputElement>('[data-k=zoom]').value = String(Math.round((Math.log2(zoom) / 3) * 100))), draw());
  cv.onpointerdown = (e) => {
    if (!img) return;
    cv.setPointerCapture(e.pointerId);
    let x = e.clientX, y = e.clientY;
    cv.onpointermove = (m) => {
      const [w, h] = size(), c = crop(w, h), k = cv.getBoundingClientRect().width / scr.w;
      cx -= ((m.clientX - x) / k / w) * (c.sw / img!.width);
      cy -= ((m.clientY - y) / k / h) * (c.sh / img!.height);
      (x = m.clientX), (y = m.clientY), draw();
    };
    cv.onpointerup = cv.onpointercancel = () => (cv.onpointermove = null);
  };
  q('.pv-stage').addEventListener('wheel', (e) => img && (e.preventDefault(), setZoom(zoom * Math.exp(-e.deltaY / 400))), { passive: false });
  box.oninput = (e) => {
    const i = e.target as HTMLInputElement, k = i.dataset.k;
    if (k === 'name') return void (name = i.value);
    if (k === 'screen') (scr = host.screens.find((s) => s.part.id === i.value)!), (photo = null);
    else if (k === 'zoom') zoom = 2 ** ((Number(i.value) / 100) * 3);
    else if (k === 'negative') o.negative = i.checked;
    else if (k) (o as any)[k] = Number(i.value);
    draw();
  };
  box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && close());
  box.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (e.target === box) return; // a slip of the mouse must not lose the settings
    const g = b?.parentElement?.dataset.g, a = b?.dataset.a;
    if (g) (o as any)[g] = g === 'dither' ? b!.dataset.v === '1' : g === 'colours' ? Number(b!.dataset.v) : b!.dataset.v, draw();
    else if (a === 'close') close();
    else if (a === 'pick' || a === 'other') pick.click();
    else if (a === 'fit') {
      // fewer colours first, down to 16; then a smaller picture
      const steps = scr.kind === 'tft' ? [256, 16].filter((c) => c < o.colours) : [], full = { ...o };
      const trial = () => { const [w, h] = size(), bits = scr.kind === 'oled' ? 1 : o.colours > 256 ? 16 : Math.log2(o.colours) <= 2 ? 2 : o.colours === 16 ? 4 : 8; return Math.ceil((w * bits) / 8) * h + (bits < 16 ? o.colours * 2 : 0) <= Math.min(free() * 0.95, host.room.one); };
      for (const c of steps) { o.colours = c; if (trial()) break; }
      while (!trial() && o.size > 10) o.size -= 2;
      if (o.size === full.size && o.colours === full.colours) o.size = 10;
      q<HTMLInputElement>('[data-k=size]').value = String(o.size);
      draw();
    } else if (a === 'add' && photo) {
      photo.name = name.trim() || t('photo');
      const p = photo, s = scr;
      close();
      host.add(p, s.part.id, Math.round((s.w - p.w) / 2), Math.round((s.h - p.h) / 2));
    }
  };
  draw();
  if (file) void open(file);
  q<HTMLElement>('[data-a=pick]').focus();
}
