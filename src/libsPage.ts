/* The « Bibliothèques Arduino » page: a full tab of the IDE. It talks to the extension with
 * libList / libSearch / libRun, and gets back libs, needs, libSearch and libProgress. */

const SCRIPT = String.raw`
const vscode = acquireVsCodeApi();
const st = { items: [], found: [], storage: {}, needs: [], log: [], busy: false, error: '', filter: '', done: 0, total: 0, now: '', versions: {}, open: '', pick: '' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const size = (n) => n === undefined ? '?' : n < 1048576 ? Math.round(n / 1024) + ' Ko' : n < 1073741824 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : (n / 1073741824).toFixed(1).replace('.', ',') + ' Go';
const cmp = (a, b) => { const n = (v) => v.split(/[-+]/)[0].split('.').map(Number), x = n(a), y = n(b); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
// the versions of one library, under its line
function versionsRow(name, now, cols) {
  if (st.open !== name) return '';
  const l = st.versions[name];
  if (!l) return '<tr class="vers"><td colspan="' + cols + '">Lecture des versions…</td></tr>';
  if (!l.length) return '<tr class="vers"><td colspan="' + cols + '">Versions introuvables.</td></tr>';
  const pick = st.pick || (now && l.includes(now) ? now : l[0]), old = now && cmp(pick, now) < 0;
  return '<tr class="vers"><td colspan="' + cols + '"><label>Version <select id="ver">' + l.map((v) => '<option value="' + esc(v) + '"' + (v === pick ? ' selected' : '') + '>' + esc(v) + (v === l[0] ? ' (la plus récente)' : '') + (v === now ? ' (installée)' : '') + '</option>').join('') + '</select></label> '
    + '<button data-a="ver" data-name="' + esc(name) + '"' + (st.busy || pick === now ? ' disabled' : '') + '>' + (old ? 'Revenir à cette version' : 'Installer cette version') + '</button>'
    + '<div class="hint">' + (pick === l[0] ? 'La plus récente : elle suivra les mises à jour.' : 'Cette version est gardée : « Tout mettre à jour » n’y touche pas. Si ton programme ne compile plus après une mise à jour, reviens à la version d’avant.') + '</div></td></tr>';
}
const verBtn = (name) => '<button data-a="vers" data-name="' + esc(name) + '" aria-expanded="' + (st.open === name) + '">Version…</button>';
const btn = (op, names, label) => '<button data-op="' + op + '" data-names="' + esc(JSON.stringify(names)) + '"' + (st.busy ? ' disabled' : '') + '>' + esc(label) + '</button>';
function render() {
  const installed = new Set(st.items.map((l) => l.name));
  const updatable = st.items.filter((l) => l.latest && l.user && !l.held);
  const missing = st.needs.filter((n) => !installed.has(n));
  const s = st.storage, share = s.used !== undefined && s.free ? Math.min(100, (s.used / (s.used + s.free)) * 100) : 0;
  const shown = st.items.filter((l) => l.name.toLowerCase().includes(st.filter.toLowerCase()));
  document.getElementById('err').textContent = st.error;
  document.getElementById('storage').innerHTML = '<div class="nums"><div><b>' + size(s.used) + '</b><span>bibliothèques installées</span></div><div><b>' + size(s.free) + '</b><span>libres sur le disque</span></div><div><b>' + st.items.length + '</b><span>bibliothèques</span></div><div><b>' + updatable.length + '</b><span>à mettre à jour</span></div></div>'
    + '<div class="bar"><i style="width:' + share.toFixed(1) + '%"></i></div>' + (s.folder ? '<div class="hint">' + esc(s.folder) + '</div>' : '');
  document.getElementById('needs').innerHTML = st.needs.length ? '<b>Bibliothèques usuelles pour les composants du projet</b> : ' + st.needs.map((n) => esc(n) + (installed.has(n) ? ' ✓' : ' ✕')).join(' · ') + ' ' + (missing.length ? btn('install', missing, 'Installer ce qui manque') : '') + '<div class="hint">Le code des blocs n’en a pas besoin ; elles servent si tu écris le code toi-même à partir des tutoriels.</div>' : '';
  document.getElementById('actions').innerHTML = btn('upgrade', updatable.map((l) => l.name), 'Tout mettre à jour (' + updatable.length + ')') + '<button data-a="refresh"' + (st.busy ? ' disabled' : '') + '>Rafraîchir</button>';
  const prog = document.getElementById('progress');
  prog.hidden = !st.busy && !st.log.length;
  document.getElementById('bar').max = st.total || 1;
  document.getElementById('bar').value = st.done;
  document.getElementById('now').textContent = st.now;
  document.getElementById('log').textContent = st.log.slice(-200).join('\n');
  document.getElementById('found').innerHTML = st.found.length ? '<h2>Résultats de la recherche</h2><table><tr><th>Nom</th><th>Version</th><th>Description</th><th></th></tr>' + st.found.map((f) => '<tr><td><b>' + esc(f.name) + '</b></td><td>' + esc(f.latest) + '</td><td>' + esc(f.sentence) + '</td><td>' + (installed.has(f.name) ? '✓ installée' : btn('install', [f.name], 'Installer') + verBtn(f.name)) + '</td></tr>' + (installed.has(f.name) ? '' : versionsRow(f.name, '', 4))).join('') + '</table>' : '';
  document.getElementById('installed').innerHTML = '<tr><th>Nom</th><th>Version</th><th>Taille</th><th></th></tr>' + shown.map((l) => '<tr><td>' + esc(l.name) + '</td><td>' + esc(l.version) + (l.latest ? ' → <b>' + esc(l.latest) + '</b>' : '') + (l.held ? ' <span class="held">gardée</span> <button data-a="free" data-name="' + esc(l.name) + '">Laisser se mettre à jour</button>' : '') + '</td><td>' + (l.user ? size(l.size) : 'fournie avec l’IDE') + '</td><td>' + (l.user ? (l.latest ? btn('upgrade', [l.name], 'Mettre à jour') : '') + verBtn(l.name) + btn('uninstall', [l.name], 'Supprimer') : '') + '</td></tr>' + (l.user ? versionsRow(l.name, l.version, 4) : '')).join('');
}
document.body.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a],[data-op]');
  if (!el || el.disabled) return;
  if (el.dataset.a === 'refresh') return vscode.postMessage({ type: 'libList' });
  if (el.dataset.a === 'search') return vscode.postMessage({ type: 'libSearch', q: document.getElementById('q').value });
  if (el.dataset.a === 'free') return vscode.postMessage({ type: 'libFree', name: el.dataset.name });
  if (el.dataset.a === 'vers') {
    st.open = st.open === el.dataset.name ? '' : el.dataset.name; st.pick = '';
    if (st.open && !st.versions[st.open]) vscode.postMessage({ type: 'libVersions', name: st.open });
    return render();
  }
  if (el.dataset.a === 'ver') {
    const version = document.getElementById('ver').value;
    st.busy = true; st.log = []; st.done = 0; st.total = 1; st.now = '';
    vscode.postMessage({ type: 'libRun', op: 'install', names: [el.dataset.name], version, hold: version !== st.versions[el.dataset.name][0] });
    st.open = '';
    return render();
  }
  const names = JSON.parse(el.dataset.names || '[]');
  if (!names.length) return;
  st.busy = true; st.log = []; st.done = 0; st.total = names.length; st.now = '';
  vscode.postMessage({ type: 'libRun', op: el.dataset.op, names });
  render();
});
document.body.addEventListener('change', (e) => { if (e.target.id === 'ver') { st.pick = e.target.value; render(); } });
document.getElementById('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') vscode.postMessage({ type: 'libSearch', q: e.target.value }); });
document.getElementById('filter').addEventListener('input', (e) => { st.filter = e.target.value; render(); });
window.addEventListener('message', (e) => {
  const m = e.data;
  if (m.type === 'libs') {
    st.busy = false;
    st.error = m.noCli ? 'arduino-cli est introuvable : renseigne le réglage blocsArduino.cliPath, ou utilise le gestionnaire de bibliothèques de l’Arduino IDE.' : m.error || '';
    st.items = m.items || []; st.storage = m.storage || {};
  } else if (m.type === 'needs') st.needs = m.libs || [];
  else if (m.type === 'libSearch') { st.found = m.items || []; st.error = m.error || ''; }
  else if (m.type === 'libVersions') { st.versions[m.name] = m.versions || []; if (m.error) st.error = m.error; }
  else if (m.type === 'libProgress') {
    if (m.line) st.log.push(m.line);
    if (m.total) {
      st.busy = !m.finished; st.done = m.done; st.total = m.total;
      st.now = m.finished ? (m.failed && m.failed.length ? 'Échec : ' + m.failed.join(', ') : 'Terminé') : (m.done + 1) + ' / ' + m.total + ' : ' + m.current;
    }
  }
  render();
});
vscode.postMessage({ type: 'libList' });
render();`;

export function libsPageHtml(nonce: string, cspSource: string): string {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
body { font-family: var(--vscode-font-family, system-ui, sans-serif); font-size: 13px; color: var(--vscode-foreground, #222); background: var(--vscode-editor-background, #fff); margin: 0; padding: 20px 28px; }
h1 { font-size: 22px; margin: 0 0 14px; } h2 { font-size: 15px; margin: 22px 0 8px; }
.nums { display: flex; flex-wrap: wrap; gap: 28px; } .nums b { display: block; font-size: 20px; } .nums span { opacity: .75; }
.bar { height: 8px; background: var(--vscode-panel-border, #ddd); border-radius: 4px; margin: 10px 0 4px; max-width: 700px; } .bar i { display: block; height: 100%; background: var(--vscode-button-background, #00878f); border-radius: 4px; }
.hint { opacity: .7; font-size: 12px; } #err { color: var(--vscode-errorForeground, #b8412c); font-weight: 600; }
.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 14px 0; }
button { font: inherit; padding: 4px 10px; border-radius: 4px; border: 1px solid var(--vscode-button-border, transparent); cursor: pointer; background: var(--vscode-button-secondaryBackground, #e7eeee); color: var(--vscode-button-secondaryForeground, #222); margin-right: 4px; }
button:hover { background: var(--vscode-button-background, #00878f); color: var(--vscode-button-foreground, #fff); } button:disabled { opacity: .5; cursor: default; }
input { font: inherit; padding: 4px 8px; min-width: 240px; background: var(--vscode-input-background, #fff); color: var(--vscode-input-foreground, #222); border: 1px solid var(--vscode-input-border, #ccc); border-radius: 4px; }
table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--vscode-panel-border, #ddd); vertical-align: top; } th { opacity: .75; font-weight: 600; }
.vers td { background: var(--vscode-list-hoverBackground, #8881); } .held { font-size: 11px; padding: 1px 7px; border-radius: 9px; border: 1px solid currentColor; opacity: .8; } select { font: inherit; padding: 4px 6px; background: var(--vscode-input-background, #fff); color: var(--vscode-input-foreground, #222); border: 1px solid var(--vscode-input-border, #ccc); border-radius: 4px; }
#progress { border: 1px solid var(--vscode-panel-border, #ddd); border-radius: 6px; padding: 10px 12px; } #bar { width: 50%; vertical-align: middle; }
#log { max-height: 220px; overflow: auto; font-family: var(--vscode-editor-font-family, monospace); font-size: 12px; white-space: pre-wrap; margin: 8px 0 0; }
</style></head><body>
<h1>📚 Bibliothèques Arduino</h1>
<div id="err"></div>
<div id="storage"></div>
<p id="needs"></p>
<div class="row"><span id="actions"></span><input id="q" placeholder="Chercher une bibliothèque à installer…"><button data-a="search">Chercher</button></div>
<div id="progress" hidden><progress id="bar" max="1" value="0"></progress> <span id="now"></span><pre id="log"></pre></div>
<div id="found"></div>
<h2>Installées <input id="filter" placeholder="Filtrer…" style="min-width:160px;margin-left:10px"></h2>
<table id="installed"></table>
<script nonce="${nonce}">${SCRIPT}</script>
</body></html>`;
}
