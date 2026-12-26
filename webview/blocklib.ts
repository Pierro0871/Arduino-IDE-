/* My library of blocks: groups of blocks kept in this computer, to reuse in every project. */
import * as Blockly from 'blockly/core';

const KEY = 'blocs-bibliotheque';
export interface LibEntry { id: string; name: string; date: number; block: any; fn?: import('./myblocks').FnPack }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function libEntries(): LibEntry[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export function saveEntries(list: LibEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked */
  }
}
/** The block (and the blocks under it), with the names of its variables, so it fits in any project. */
export function keepBlock(b: Blockly.Block, name: string) {
  const block = Blockly.serialization.blocks.save(b, { addCoordinates: false, addNextBlocks: true, doFullSerialization: true, saveIds: false });
  const list = libEntries();
  list.unshift({ id: 'k' + Date.now().toString(36), name: name.trim() || b.toString().slice(0, 30), date: Date.now(), block });
  saveEntries(list);
}

/** Category « Ma bibliothèque »: each kept group, with its name. */
export function libFlyout(): any[] {
  const list = libEntries();
  const items: any[] = [{ kind: 'button', text: '⭐ Gérer ma bibliothèque…', callbackKey: 'BIBLIO' }];
  if (!list.length) items.push({ kind: 'label', text: 'Vide : clic droit sur un bloc › « Garder dans ma bibliothèque ».' });
  const own = list.filter((e) => e.fn), kept = list.filter((e) => !e.fn);
  if (own.length) items.push({ kind: 'label', text: 'Mes blocs' });
  for (const e of own) items.push({ kind: 'block', ...e.block });
  if (own.length && kept.length) items.push({ kind: 'label', text: 'Groupes gardés' });
  for (const e of kept) items.push({ kind: 'label', text: '▸ ' + e.name }, { kind: 'block', ...e.block });
  return items;
}

/** A small window to name what is kept (window.prompt does not exist in the IDE). */
/** Our own windows instead of prompt() / confirm() / alert(): the IDE blocks those in a panel. */
export const tell = (text: string) => void ask(text, ['OK']);
export const confirmBox = (text: string): Promise<boolean> => ask(text, ['OK', 'Annuler']).then((i) => i === 0);
export function ask(text: string, buttons: string[]): Promise<number> {
  return new Promise((done) => {
    document.getElementById('ask-dlg')?.remove();
    const box = document.createElement('div');
    box.id = 'ask-dlg';
    box.innerHTML = `<div class="dr-panel" role="alertdialog" style="width:min(420px,92vw)"><p style="margin:0 0 12px;white-space:pre-wrap">${esc(text)}</p><div class="insp-row">${buttons.map((b, i) => `<button data-i="${i}" class="${i ? '' : 'primary'}">${esc(b)}</button>`).join('')}</div></div>`;
    document.body.appendChild(box);
    const end = (i: number) => (box.remove(), done(i));
    box.querySelector('button')!.focus();
    box.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' && end(-1));
    box.onclick = (e) => {
      const i = (e.target as HTMLElement).dataset.i;
      if (i !== undefined) end(Number(i));
      else if (e.target === box) end(-1);
    };
  });
}
export function askName(title: string, value: string, done: (v: string) => void, cancel?: () => void) {
  document.getElementById('ask-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'ask-dlg';
  box.innerHTML = `<div class="dr-panel" style="width:min(420px,92vw)"><div class="dr-head"><b>${esc(title)}</b></div>
    <input value="${esc(value)}" maxlength="90" style="width:100%;box-sizing:border-box">
    <div class="insp-row"><button data-a="ok" class="primary">OK</button><button data-a="cancel">Annuler</button></div></div>`;
  document.body.appendChild(box);
  const input = box.querySelector('input')!;
  input.focus();
  input.select();
  const end = (ok: boolean) => {
    box.remove();
    if (ok) done(input.value);
    else cancel?.();
  };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') end(true);
    if (e.key === 'Escape') end(false);
  });
  box.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a) end(a === 'ok');
    else if (e.target === box) end(false);
  });
}

/** Rename, delete, export to a file, import from a file. */
export function manageLibrary(changed: () => void, download: (name: string, text: string) => void) {
  document.getElementById('blib-dlg')?.remove();
  const box = document.createElement('div');
  box.id = 'blib-dlg';
  const render = () => {
    const list = libEntries();
    box.innerHTML = `<div class="dr-panel" style="width:min(560px,94vw)"><div class="dr-head"><b>⭐ Ma bibliothèque de blocs</b><span class="dr-hint">Gardés sur cet ordinateur, pour tous tes projets.</span><button data-a="close">Fermer</button></div>
      ${list.length ? `<table class="blib">${list.map((e) => `<tr data-id="${e.id}"><td>${e.fn ? `<b class="bl-own" style="--c:${esc(e.fn.color ?? '#995ba5')}">${esc(e.name)}</b>` : `<input data-k="name" value="${esc(e.name)}" maxlength="40">`}</td><td class="hint">${new Date(e.date).toLocaleDateString('fr-FR')}</td><td><button data-a="del" title="Supprimer">🗑</button></td></tr>`).join('')}</table>` : '<p>Vide : clic droit sur un bloc › « ⭐ Garder dans ma bibliothèque ».</p>'}
      <div class="insp-row"><button data-a="export"${list.length ? '' : ' disabled'}>⇩ Exporter (fichier)</button><label class="btn-like">⇧ Importer… <input type="file" accept=".json" hidden data-k="import"></label></div></div>`;
  };
  render();
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (e.target === box || a === 'close') return box.remove();
    const id = el.closest<HTMLElement>('[data-id]')?.dataset.id;
    if (a === 'del' && id) {
      saveEntries(libEntries().filter((x) => x.id !== id));
      changed();
      render();
    }
    if (a === 'export') download('ma-bibliotheque-blocs.json', JSON.stringify(libEntries(), null, 1));
  });
  box.addEventListener('change', async (e) => {
    const el = e.target as HTMLInputElement;
    const id = el.closest<HTMLElement>('[data-id]')?.dataset.id;
    if (el.dataset.k === 'name' && id) {
      saveEntries(libEntries().map((x) => (x.id === id ? { ...x, name: el.value.trim() || x.name } : x)));
      changed();
    }
    if (el.dataset.k === 'import' && el.files?.[0]) {
      try {
        const add = JSON.parse(await el.files[0].text());
        if (!Array.isArray(add)) throw new Error();
        const have = new Set(libEntries().map((x) => x.id));
        saveEntries([...add.filter((x: any) => x?.block?.type && !have.has(x.id)), ...libEntries()]);
        changed();
        render();
      } catch {
        tell('Ce fichier n’est pas une bibliothèque de blocs.');
      }
    }
  });
}
