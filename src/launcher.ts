/* The window shown when the IDE starts: write code, use the blocks, manage the board and libraries, settings. */

/** The page of the launcher. Each button sends { type: 'go', to } ; the box sends { type: 'atStart', on }. */
export function launcherHtml(nonce: string, cspSource: string, atStart: boolean): string {
  const card = (to: string, icon: string, title: string, text: string) =>
    `<button class="card" data-to="${to}"><span class="ico">${icon}</span><b>${title}</b><span>${text}</span></button>`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
body { font-family: var(--vscode-font-family, system-ui, sans-serif); color: var(--vscode-foreground, #222); background: var(--vscode-editor-background, #fff); margin: 0; padding: 24px; }
h1 { font-size: 22px; margin: 0 0 4px; } p.sub { margin: 0 0 18px; opacity: .75; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; max-width: 900px; }
.group { border: 1px solid var(--vscode-panel-border, #ccc); border-radius: 8px; padding: 12px; }
.group h2 { font-size: 14px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: .05em; opacity: .7; }
.card { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: 100%; text-align: left; margin: 0 0 8px; padding: 10px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--vscode-button-border, transparent); background: var(--vscode-button-secondaryBackground, #eef3f3); color: var(--vscode-button-secondaryForeground, #222); font: inherit; }
.card:hover, .card:focus-visible { background: var(--vscode-button-background, #00878f); color: var(--vscode-button-foreground, #fff); outline: none; }
.card .ico { font-size: 22px; } .card span:last-child { font-size: 12px; opacity: .85; }
label { display: block; margin-top: 16px; font-size: 13px; }
</style></head><body>
<h1>Blocs Arduino</h1><p class="sub">Que veux-tu faire ?</p>
<div class="grid">
  <div class="group"><h2>Programmer</h2>
    ${card('code', '⌨', 'Code', 'Écrire le programme en C++ dans l’éditeur de l’Arduino IDE.')}
    ${card('blocks', '🧩', 'Code puzzle', 'Assembler des blocs, câbler le montage et le simuler.')}</div>
  <div class="group"><h2>Gestion</h2>
    ${card('board', '🔌', 'Ma carte', 'Trouver la carte branchée et régler les problèmes de connexion.')}
    ${card('libs', '📚', 'Bibliothèques', 'Installer, mettre à jour, voir la place prise.')}
    ${card('update', '⟳', 'Mise à jour', 'Installer la dernière version de Blocs Arduino.')}
    ${card('report', '🐞', 'Signaler un problème', 'Ouvrir un rapport déjà rempli avec les informations utiles.')}</div>
  <div class="group"><h2>Paramètres</h2>
    ${card('prefs', '⚙', 'Affichage', 'Taille du texte et contraste.')}
    ${card('settings', '🛠', 'Réglages de l’extension', 'Chemin d’arduino-cli et autres options.')}</div>
</div>
<label><input type="checkbox" id="start"${atStart ? ' checked' : ''}> Afficher cette fenêtre au démarrage de l’Arduino IDE</label>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => vscode.postMessage({ type: 'go', to: b.dataset.to })));
document.getElementById('start').addEventListener('change', (e) => vscode.postMessage({ type: 'atStart', on: e.target.checked }));
</script></body></html>`;
}
