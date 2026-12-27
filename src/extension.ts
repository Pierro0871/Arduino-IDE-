import * as vscode from 'vscode';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as http from 'http';
import * as os from 'os';
import * as path from 'path';
import { baudOf, judge, type Verdict, withoutSigns, withSigns } from './aftersend';
import { watchPorts } from './plugged';
import { isHand, oneText } from './onetext';
import { BoardMemory, findPort, fqbnOf, MAYBE_ESP, readChip as askChip, stopTree, usable } from './boards';
import { execFile, spawn, type ChildProcess } from 'child_process';
import { Port, parsePorts, explainFix, Fix } from './uploadHelp';
import { OTA_SILENT, otaArgs, otaWhy } from './ota';
import { QuickUpload } from './quick';
import { Times, Track, watching } from './progress';
import { REPO, isNewer, pickVsix, VSIX, fetchBuffer, relaunchAfterExit, relaunchWindows } from './update';
import { reportBody } from './report';
import { libsPageHtml } from './libsPage';
import { LIBRARIES } from '../webview/libraries';
import { apiOf } from './libapi';
import { Lib, parseLibList, parseUpdatable, parseSearch, parseVersions, safeLibName, safeVersion, dirSize } from './libs';

/** Arduino IDE ++: the same extension, in our own app (app/) instead of the Arduino IDE. */
const STUDIO = vscode.env.appName === 'Arduino IDE ++';
/** Small files between the windows: apart, the IDE and the app can be open together. */
const SHARED = () => (STUDIO ? path.join(os.tmpdir(), 'blocs-studio') : path.join(os.homedir(), '.arduinoIDE'));
const PROJECT_FILE = 'blocs.json';
const STATE_KEY = 'blocsArduino.project';
const SIM_SKETCH = 'blocs_sim';

let panel: vscode.WebviewPanel | undefined;

/** The home page is the first thing shown when the IDE starts. */
const HOME_KEY = 'blocsArduino.homeAtStart';
/** What was chosen on the home page: an example, a saved project, an empty project… */
interface Choice { kind: string; arg?: string }
/** The panel shows the home page over the last sketch: what is chosen opens in a new sketch, and the last one is not touched. */
let starting = false;
/** What the panel does once ready, in the window of the new sketch. */
let pendingChoice: Choice | undefined;
/** A tool of the blocks window to open once it is ready (libraries, board, update, preferences). */
let pendingTool: string | undefined;

export function activate(context: vscode.ExtensionContext) {
  memory = context.globalState;
  context.subscriptions.push(
    vscode.commands.registerCommand('blocsArduino.open', () => openPanel(context)),
    vscode.commands.registerCommand('blocsArduino.launcher', () => openPanel(context, 'home')),
    vscode.commands.registerCommand('blocsArduino.libraries', () => openLibsPage(context)),
    vscode.commands.registerCommand('blocsArduino.report', () => reportProblem(context)),
  );
  setTimeout(announceWindow, STUDIO ? 0 : 3000);
  void atStart(context);
  const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  item.text = '$(extensions) Blocs';
  item.tooltip = 'Ouvrir l’éditeur de blocs';
  item.command = 'blocsArduino.open';
  item.show();
  context.subscriptions.push(item);
  // the update button lives in the IDE's own status bar, next to « Blocs »
  context.subscriptions.push(vscode.commands.registerCommand('blocsArduino.checkUpdate', () => checkUpdate(context)));
  // a quiet look for a new version, once the IDE is ready: a message only when there is one
  if (vscode.workspace.getConfiguration('blocsArduino').get('autoUpdate', true)) setTimeout(() => void checkUpdate(context, true), 15000);
  const upd = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
  upd.text = '$(sync) Mise à jour';
  upd.tooltip = 'Chercher une nouvelle version de Arduino IDE ++ et l’installer';
  upd.command = 'blocsArduino.checkUpdate';
  upd.show();
  context.subscriptions.push(upd);
}

export function deactivate() {}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const setting = (name: string) => vscode.workspace.getConfiguration('blocsArduino').get(name, true);
/** The windows of one IDE run share the same parent process. */
const RUN_KEY = 'blocsArduino.newSketch';

/** First thing in each window. When the IDE starts: the home page, then a new sketch with what was chosen there. */
async function atStart(context: vscode.ExtensionContext) {
  for (let i = 0; i < 20 && !sketchFolder(); i++) await wait(100); // the sketch of the window may come a little later
  const choice = takeChoice();
  if (choice) {
    if (choice.kind === 'code') return showCode();
    pendingChoice = choice;
    return openPanel(context);
  }
  if (!context.globalState.get(HOME_KEY, true)) return newSketchAtStart(context);
  const last = context.globalState.get<{ run: number; at: number }>(RUN_KEY);
  if (last?.run !== process.ppid) {
    await context.globalState.update(RUN_KEY, { run: process.ppid, at: Date.now() });
    starting = true;
    openPanel(context);
    // the IDE opens the files of the sketch at the same time: the home page stays in front
    setTimeout(() => starting && panel?.reveal(), 1500);
    return;
  }
  // another window of the same run: its blocks, or the home page on a new sketch; code written by hand is left alone
  if (hasBlocks() || sketchIsEmpty()) openPanel(context);
}

const hasBlocks = () => {
  const file = sketchFolder() && path.join(sketchFolder()!, PROJECT_FILE);
  return !!file && fs.existsSync(file) && !isHand(fs.readFileSync(file, 'utf8'));
};
/** The program written by hand in one text, and the board known for it: the assembly is made from them. */
function handCode(): { code?: string; fqbn?: string } {
  const folder = sketchFolder();
  if (!folder || !mainInoUri() || sketchIsEmpty()) return {};
  const read = (f: string) => fs.readFileSync(path.join(folder, f), 'utf8');
  try {
    const files = Object.fromEntries(fs.readdirSync(folder).filter((f) => /\.(ino|h|hpp|cpp|c)$/i.test(f)).map((f) => [f, read(f)]));
    const yaml = fs.existsSync(path.join(folder, 'sketch.yaml')) ? /^default_fqbn:\s*(\S+)/m.exec(read('sketch.yaml'))?.[1] : undefined;
    return { code: oneText(files, path.basename(folder) + '.ino').text, fqbn: vscode.workspace.getConfiguration('blocsArduino').get<string>('sketchBoard') ?? yaml };
  } catch {
    return {};
  }
}
/** Nothing written yet: only the empty setup and loop. */
function sketchIsEmpty(): boolean {
  const ino = mainInoUri();
  if (!ino) return true;
  try {
    const code = fs.readFileSync(ino.fsPath, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/\s+/g, '');
    return code.replace('voidsetup(){}', '').replace('voidloop(){}', '') === '';
  } catch {
    return true;
  }
}
/** The code editor of the IDE in front, without the blocks. */
async function showCode() {
  const ino = mainInoUri();
  if (ino) await vscode.window.showTextDocument(ino, { preview: false }).then(undefined, () => undefined);
}

/* The choice goes from one window to the next through a small file: each window has its own extension. */
const choiceFile = () => path.join(SHARED(), 'blocs-arduino-choix.json');
function takeChoice(): Choice | undefined {
  try {
    const m = JSON.parse(fs.readFileSync(choiceFile(), 'utf8'));
    if (Date.now() - m.at > 90000 || m.from === (sketchFolder() ?? null)) return undefined;
    fs.unlinkSync(choiceFile());
    return typeof m.choice?.kind === 'string' ? m.choice : undefined;
  } catch {
    return undefined;
  }
}
const newSketchCommand = async () => {
  const commands = await vscode.commands.getCommands(true);
  return ['arduino-new-sketch', 'arduino.newSketch'].find((c) => commands.includes(c));
};

/** Something was chosen on the home page of the start. */
async function startWith(context: vscode.ExtensionContext, choice: Choice) {
  if (choice.kind === 'resume' || !starting) {
    starting = false;
    // the last sketch was written by hand: back to its code
    if (choice.kind === 'code' || (!hasBlocks() && !sketchIsEmpty())) {
      panel?.dispose();
      await showCode();
    }
    return;
  }
  const create = await newSketchCommand();
  let ok = false;
  try {
    fs.mkdirSync(path.dirname(choiceFile()), { recursive: true });
    fs.writeFileSync(choiceFile(), JSON.stringify({ at: Date.now(), from: sketchFolder() ?? null, choice }));
    ok = !!create && (await openNewSketch(create));
  } catch {
    /* told below */
  }
  if (!ok) {
    fs.rmSync(choiceFile(), { force: true });
    panel?.webview.postMessage({ type: 'startFailed' });
  }
}

/** The home page is not wanted at start: open a new empty sketch instead of the last one, then close the old window.
 *  Only once per IDE run: every window starts the extension again. */
async function newSketchAtStart(context: vscode.ExtensionContext) {
  if (!setting('newSketchAtStart')) return;
  // a time guard too, in case the windows do not share their parent process
  const run = process.ppid;
  const last = context.globalState.get<{ run: number; at: number }>(RUN_KEY);
  if (last && (last.run === run || Date.now() - last.at < 120000)) return;
  await context.globalState.update(RUN_KEY, { run, at: Date.now() });
  const create = await newSketchCommand();
  if (create) await openNewSketch(create);
}

/** Opens a new sketch in its own window, then closes this one. False: the new window never came. */
async function openNewSketch(create: string): Promise<boolean> {
  const commands = await vscode.commands.getCommands(true);
  // The Arduino IDE removes Theia's « close.window »: its own « arduino-close » (Ctrl+W) closes the open tabs one by one,
  // then the window. The other names are for other IDEs built on the same base.
  const close = ['arduino-close', 'close.window', 'workbench.action.closeWindow'].find((c) => commands.includes(c));
  const started = Date.now();
  const mine = sketchFolder();
  await vscode.commands.executeCommand(create);
  // This window (the old sketch) is closed only once the new one has announced itself in a file:
  // never close the last window of the IDE on a guess.
  for (let i = 0; i < 80; i++) {
    await wait(500);
    try {
      const m = JSON.parse(fs.readFileSync(windowMarker(), 'utf8'));
      if (m.at > started && m.folder && m.folder !== mine) {
        if (!close || !mine) return true;
        // each call closes one tab (blocks, other files…), the last one closes the window: this extension stops with it
        for (let k = 0; k < 20; k++) {
          await Promise.resolve(vscode.commands.executeCommand(close)).catch(() => undefined);
          await wait(300);
        }
        return true;
      }
    } catch {
      /* not there yet */
    }
  }
  return false;
}
const windowMarker = () => path.join(SHARED(), 'blocs-arduino-window.json');
/** Every window says « I am here, on this sketch »: the old window waits for that before it closes. */
function announceWindow() {
  try {
    fs.writeFileSync(windowMarker(), JSON.stringify({ at: Date.now(), folder: sketchFolder() ?? null }));
  } catch {
    /* not a reason to stop */
  }
}

/* ------------------------------------------------------------------ */
/* Sketch helpers                                                      */
/* ------------------------------------------------------------------ */

function sketchFolder(): string | undefined {
  // The Arduino IDE opens the current sketch folder as the workspace.
  const f = vscode.workspace.workspaceFolders?.[0];
  return f?.uri.scheme === 'file' ? f.uri.fsPath : undefined;
}

function mainInoUri(): vscode.Uri | undefined {
  const folder = sketchFolder();
  if (!folder) return undefined;
  const ino = path.join(folder, path.basename(folder) + '.ino');
  return fs.existsSync(ino) ? vscode.Uri.file(ino) : undefined;
}

function loadProject(context: vscode.ExtensionContext): unknown {
  const folder = sketchFolder();
  if (folder) {
    const file = path.join(folder, PROJECT_FILE);
    if (fs.existsSync(file)) {
      try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch {
        /* ignore and fall through */
      }
    }
    return undefined;
  }
  return context.globalState.get(STATE_KEY);
}

function saveProject(context: vscode.ExtensionContext, data: unknown) {
  const folder = sketchFolder();
  if (folder) {
    fs.writeFileSync(path.join(folder, PROJECT_FILE), JSON.stringify(data, null, 1));
    if (STUDIO) void vscode.commands.executeCommand('blocsStudio.saved', data); // the file to double-click
  } else {
    void context.globalState.update(STATE_KEY, data);
  }
  recordHistory(context, folder ?? 'sans-sketch', data);
}

/* The other projects open in tabs, for this sketch: kept until their tab is closed. */
const DOCS_KEY = 'blocsArduino.docs';
function docsOf(context: vscode.ExtensionContext): unknown[] {
  return (context.globalState.get<Record<string, unknown[]>>(DOCS_KEY) ?? {})[sketchFolder() ?? 'sans-sketch'] ?? [];
}
async function setDocs(context: vscode.ExtensionContext, items: unknown[]) {
  const all = { ...(context.globalState.get<Record<string, unknown[]>>(DOCS_KEY) ?? {}) }, key = sketchFolder() ?? 'sans-sketch';
  if (items.length) all[key] = items;
  else delete all[key];
  await context.globalState.update(DOCS_KEY, all);
}

/* Automatic history: a snapshot at most every 10 minutes, kept 7 days, 80 per project. */
const HISTORY_KEY = 'blocsArduino.history';
const HISTORY_EVERY_MS = 10 * 60 * 1000;
const HISTORY_KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const HISTORY_MAX = 80;
const NAMED_MAX = 50; // versions kept by the user: they do not expire
type HistoryEntry = { id: string; t: number; project: unknown; name?: string };
function historyOf(context: vscode.ExtensionContext, key: string): HistoryEntry[] {
  const all = context.globalState.get<Record<string, HistoryEntry[]>>(HISTORY_KEY) ?? {};
  return all[key] ?? [];
}
/** force: keep the project now, even if a version was kept a moment ago. */
async function recordHistory(context: vscode.ExtensionContext, key: string, project: unknown, force = false, name?: string) {
  const list = historyOf(context, key).filter((h) => h.name || Date.now() - h.t < HISTORY_KEEP_MS);
  const last = list.find((h) => !h.name);
  if (!name) {
    if (!force && last && Date.now() - last.t < HISTORY_EVERY_MS) return;
    const text = JSON.stringify(project);
    if ((last && JSON.stringify(last.project) === text) || (force && list.some((h) => JSON.stringify(h.project) === text))) return; // nothing changed
  }
  list.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), project, ...(name ? { name } : {}) });
  await setHistory(context, key, list);
}
async function setHistory(context: vscode.ExtensionContext, key: string, list: HistoryEntry[]) {
  const all = { ...(context.globalState.get<Record<string, HistoryEntry[]>>(HISTORY_KEY) ?? {}) };
  let autos = 0, named = 0;
  all[key] = list.filter((h) => (h.name ? ++named <= NAMED_MAX : ++autos <= HISTORY_MAX));
  await context.globalState.update(HISTORY_KEY, all);
}

/** The last program the blocks wrote in each sketch: while it is still there, it can be replaced without asking. */
const WROTE_KEY = 'blocsArduino.wrote';
let memory: vscode.Memento | undefined;
const mark = (code: string) => crypto.createHash('sha1').update(code.replace(/\r/g, '').trim()).digest('hex');
/** quiet: only when nothing written by hand would be lost; never a question. */
async function writeSketch(code: string, forUpload = false, quiet = false): Promise<boolean> {
  const uri = mainInoUri();
  if (!uri && quiet) return false;
  if (!uri) {
    const doc = await vscode.workspace.openTextDocument({ language: 'cpp', content: code });
    await vscode.window.showTextDocument(doc);
    vscode.window.showInformationMessage(
      forUpload
        ? 'Aucun sketch ouvert : enregistre d’abord un sketch (Fichier → Enregistrer), puis rouvre les blocs.'
        : 'Aucun sketch ouvert : le code a été placé dans un nouvel onglet.',
    );
    return false;
  }
  const wrote = memory?.get<Record<string, string>>(WROTE_KEY) ?? {}, now = fs.readFileSync(uri.fsPath, 'utf8');
  const ours = mark(now) === mark(code) || wrote[uri.fsPath] === mark(now) || sketchIsEmpty();
  if (quiet && (!ours || mark(now) === mark(code))) return ours;
  const answer = ours ? 'Remplacer' : await vscode.window.showWarningMessage(
    `Remplacer le contenu de ${path.basename(uri.fsPath)} par le code généré à partir des blocs ?`,
    { modal: true },
    'Remplacer',
  );
  if (answer !== 'Remplacer') return false;
  const doc = await vscode.workspace.openTextDocument(uri);
  const edit = new vscode.WorkspaceEdit();
  edit.replace(uri, new vscode.Range(0, 0, doc.lineCount, 0), code);
  await vscode.workspace.applyEdit(edit);
  await doc.save();
  await memory?.update(WROTE_KEY, { ...wrote, [uri.fsPath]: mark(code) });
  if (!forUpload && !quiet) {
    vscode.window.showInformationMessage(`${path.basename(uri.fsPath)} mis à jour. Tu peux maintenant téléverser sur ta carte.`);
  }
  return true;
}

/** The boards of the extension: the same list as webview/boards.ts. */
const OUR_BOARDS = /^(arduino:avr:(uno|nano|mega)|esp32:esp32:(esp32|esp32s3(:PSRAM=opi,FlashSize=16M,PartitionScheme=app3M_fat9M_16MB)?|esp32c3:CDCOnBoot=cdc,FlashMode=dio)|esp8266:esp8266:nodemcuv2)$/;
/** « Options de la carte » of the app: they go over those of the blocks. */
const ownOptions = (fqbn: string): string => {
  const [a, b, c, own = ''] = fqbn.split(':'), base = [a, b, c].join(':'), mine = STUDIO ? vscode.workspace.getConfiguration('blocsArduino').get<Record<string, string>>('boardOptions')?.[base] : undefined;
  const all = new Map([...own.split(','), ...(mine ?? '').split(',')].filter((x) => /^[\w.-]+=[\w.-]+$/.test(x)).map((x) => x.split('=') as [string, string]));
  return base + (all.size ? ':' + [...all].map(([k, v]) => `${k}=${v}`).join(',') : '');
};
/** Wi-Fi and Bluetooth together do not fit in the usual part of the ESP32's memory. The ESP8266 and the 16 MB board have no such choice to make. */
const withRoom = (model: string, code: string, big: boolean, ota = code.includes('ArduinoOTA.h'), fqbn = ownOptions(model)) =>
  fqbn.startsWith('esp32:') && !fqbn.includes('PartitionScheme') && (big || code.includes('BluetoothSerial.h')) ? fqbn + (fqbn.split(':').length > 3 ? ',' : ':') + 'PartitionScheme=' + (ota ? 'min_spiffs' : 'huge_app') : fqbn;

/** What each board turned out to be: one memory for the whole app. */
let boardsKnown: BoardMemory | undefined;
const boardMemory = (context: vscode.ExtensionContext) => (boardsKnown ??= new BoardMemory(process.env.BLOCS_CARTES || path.join(context.globalStorageUri.fsPath, 'cartes.json')));
/** The app shows the sending on its icon, and says when it is over. */
const busyInBar = (v: object) => void (STUDIO && vscode.commands.executeCommand('blocsStudio.sending', v));
const overInBar = (ok: boolean, stopped = false) => busyInBar({ done: true, ok, stopped, sent: true });

/* « Téléversement rapide »: compiled ahead in a folder that is kept, sent without touching the sketch. */
let quick: QuickUpload | undefined;
let quickCli = '';
async function quickUpload(context: vscode.ExtensionContext, webview: vscode.Webview, msg: any) {
  const tell = (m: object) => void webview.postMessage({ type: 'quick', ...m });
  if (msg.op === 'stop') return quick?.stop();
  const cli = findCli();
  if (!cli) return tell({ state: 'nocli' });
  if (typeof msg.code !== 'string' || !OUR_BOARDS.test(msg.fqbn)) return;
  if (!quick || quickCli !== cli) {
    quickCli = cli;
    quick = new QuickUpload({
      dir: path.join(context.globalStorageUri.fsPath, 'rapide'),
      run: (args, heard, begun) => cliRun(cli, args, heard && ((l) => heard(l + '\n')), begun),
      progress: (v) => (void webview.postMessage({ type: 'quickProgress', ...v }), quickBusy && busyInBar(v)),
      memory: boardMemory(context),
      chip: (p) => readChip(p.address, true),
      ports: () => listPorts(cli),
      choose: askPort,
    });
  }
  const fqbn = withRoom(msg.fqbn, msg.code, msg.big === true);
  // « Contrôle après l'envoi »: the same copy for the compilation ahead and for the sending
  const signed = msg.check === true ? withSigns(msg.code, fqbn, msg.serialPins === true) : null, code = signed ?? msg.code;
  const why = (text: string) => explainFix(text)?.text ?? (text.trim().split('\n').filter((l) => /error/i.test(l))[0] || text.trim().split('\n').pop() || '');
  if (msg.op === 'prepare') {
    const r = await quick.prepare(code, fqbn);
    return r ? tell({ state: r.ok ? 'ready' : 'notready', id: msg.id, text: r.ok ? '' : why(r.out + r.err) }) : undefined;
  }
  stopProbe(); // it would keep the port busy
  const again = await freePort();
  quickBusy = true;
  const r = await quick.send(code, fqbn, (state, text) => tell({ state, text }), msg.how === 'slow' || msg.how === 'old' ? msg.how : undefined).finally(() => (quickBusy = false));
  if (!r.ok || !signed) again();
  if (r.ok && STUDIO) void vscode.commands.executeCommand('blocsStudio.sent', msg.code, fqbn, quick.buildOf(fqbn)); // what the board has now
  if (!r.ok && r.text) {
    output ??= vscode.window.createOutputChannel('Arduino IDE ++');
    output.appendLine(r.text);
  }
  const fix = r.ok ? null : explainFix(r.text);
  overInBar(r.ok, r.stopped);
  tell({ state: r.ok ? 'done' : r.stopped ? 'stopped' : 'failed', at: r.at, retry: r.retry, text: r.ok ? '' : r.at === 'port' ? r.text : why(r.text), port: r.port, buildMs: r.buildMs, sendMs: r.sendMs, again: r.again });
  if (r.ok && signed && r.port) await afterSend(cli, r.port, baudOf(msg.code), (m) => void webview.postMessage({ type: 'quickCheck', ...m })).finally(again);
  if (fix && (fix.action === 'installLib' || fix.action === 'boards')) void showFix(fix, () => void quickUpload(context, webview, msg));
}

/** Listens to the signs of life of the program just sent. */
async function afterSend(cli: string, port: string, baud: number, tell: (m: { verdict: Verdict; said?: string }) => void) {
  const turn = probeTurn; // another use of the port stops this one
  tell({ verdict: 'wait' });
  let text = '', last: Verdict = 'wait';
  const from = Date.now();
  const p = (probe = spawn(cli, ['monitor', '-p', port, '--config', `baudrate=${baud}`, '--quiet', ...cliConfig()]));
  p.stdin!.on('error', () => {});
  p.on('error', () => {});
  p.stderr!.resume();
  p.stdout!.setEncoding('utf8').on('data', (d: string) => (text = (text + d).slice(-20000)));
  // a board that says nothing has time for a press on RST
  while (turn === probeTurn && Date.now() - from < 26000) {
    await new Promise((r) => setTimeout(r, 400));
    const v = judge(text, Date.now() - from);
    if (v !== last && turn === probeTurn) tell({ verdict: (last = v), said: withoutSigns(text).trim().split(/\r?\n/).slice(-3).join('\n').slice(-240) });
    if (!['wait', 'silent', 'stuck'].includes(v) || (v === 'stuck' && Date.now() - from > 18000)) break;
  }
  if (probe === p) probe = undefined;
  p.kill();
  await new Promise((r) => setTimeout(r, 300));
}

/** Writes the sketch, then uploads it: with the IDE's own command when it exists, else with arduino-cli. */
let output: vscode.OutputChannel | undefined;
async function upload(code: string, fqbn: string, big = false) {
  fqbn = withRoom(fqbn, code, big);
  if (!(await writeSketch(code, true))) return;
  const commands = await vscode.commands.getCommands(true);
  const retry = () => void upload(code, fqbn);
  // a quick check first (libraries and board support, without compiling): the IDE's own upload does not tell us why it fails
  const cliCheck = findCli(), folderCheck = sketchFolder();
  if (cliCheck && folderCheck) {
    const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: 'Arduino IDE ++ : vérification du programme…' }, () =>
      cliRun(cliCheck, ['compile', '--fqbn', fqbn, '--only-compilation-database', folderCheck]),
    );
    const fix = r.ok ? null : explainFix(r.out + r.err);
    if (fix && (fix.action === 'installLib' || fix.action === 'boards' || /bibliothèque|fichier/.test(fix.text))) {
      void showFix(fix, retry);
      return;
    }
  }
  if (commands.includes('arduino-upload-sketch')) {
    // the IDE uses the board and port chosen in its toolbar
    await vscode.commands.executeCommand('arduino-upload-sketch');
    return;
  }
  const cli = findCli();
  const folder = sketchFolder();
  if (!cli || !folder) {
    vscode.window.showWarningMessage('Le sketch est à jour : clique sur la flèche → de l’Arduino IDE pour téléverser.');
    return;
  }
  const ports = await listPorts(cli);
  if (!ports.length) {
    vscode.window.showWarningMessage('Aucune carte trouvée : branche l’Arduino en USB, puis réessaie.');
    return;
  }
  const pick = await portFor(ports, fqbn);
  if (!pick) return;
  output ??= vscode.window.createOutputChannel('Arduino IDE ++');
  output.clear();
  output.show(true);
  const again = await freePort();
  output.appendLine(`Téléversement sur ${pick.label} (${fqbn})…`);
  execFile(cli, ['compile', '--upload', '-p', pick.label, '--fqbn', fqbn, ...cliConfig(), folder], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
    output!.append(stdout + stderr);
    again();
    if (err) {
      const fix = explainFix(stdout + stderr);
      if (fix) output!.appendLine('\n→ ' + fix.text);
      if (fix) void showFix(fix, () => void upload(code, fqbn));
      else vscode.window.showErrorMessage('Le téléversement a échoué. Regarde la fenêtre « Arduino IDE ++ » en bas.');
    }
    else vscode.window.showInformationMessage('Programme envoyé sur la carte !');
  });
}

/* « Téléverser par Wi-Fi » (ESP32): the board answers on the network, its programme has the block that accepts it. */
let wifiStop: (() => void) | undefined;
async function wifiUpload(context: vscode.ExtensionContext, webview: vscode.Webview, msg: any) {
  const tell = (state: 'busy' | 'ok' | 'error', text: string) => void webview.postMessage({ type: 'wifiUpload', state, text });
  const cli = findCli();
  if (!cli) return tell('error', 'arduino-cli introuvable : indique son chemin dans les paramètres (blocsArduino.cliPath).');
  if (msg.op === 'stop') return wifiStop?.();
  if (msg.op === 'find') {
    const r = await cliRun(cli, ['board', 'list', '--json', '--discovery-timeout', '6s']);
    let found: { address: string; name: string }[] = [];
    try {
      const list = JSON.parse(r.out).detected_ports ?? [];
      found = list.filter((x: any) => x.port?.protocol === 'network').map((x: any) => ({ address: String(x.port.address), name: String(x.port.label || x.port.address) }));
    } catch {
      /* no answer: nothing found */
    }
    return void webview.postMessage({ type: 'wifiUpload', state: 'found', found });
  }
  const { code, address, password } = msg;
  if (typeof code !== 'string' || typeof address !== 'string' || typeof password !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(address)) return tell('error', 'Adresse incorrecte : par exemple 192.168.1.42.');
  if (!(await writeSketch(code, true))) return tell('error', 'Le sketch n’a pas pu être écrit.');
  const folder = sketchFolder();
  if (!folder) return tell('error', 'Aucun sketch ouvert.');
  // Wi-Fi and Bluetooth together: bigger halves, with room for two programmes (the Wi-Fi needs that)
  const model = OUR_BOARDS.test(msg.fqbn) && msg.fqbn.startsWith('esp') ? String(msg.fqbn) : 'esp32:esp32:esp32', old = model.startsWith('esp8266');
  const fqbn = withRoom(model, code, msg.big === true, true);
  tell('busy', 'Compilation…');
  const times = new Times(path.join(context.globalStorageUri.fsPath, 'rapide', 'durees.json')), key = 'wifi ' + fqbn;
  const track = new Track(times.of(key), false, true, 20000);
  track.kind = 'wifi';
  const show = (v: object) => (void webview.postMessage({ type: 'wifiProgress', ...v }), busyInBar(v));
  let child: ChildProcess | undefined, stopped = false;
  const begun = (p: ChildProcess) => void (child = p);
  wifiStop = () => ((stopped = true), child && stopTree(child));
  const halt = () => (overInBar(false, true), void webview.postMessage({ type: 'wifiUpload', state: 'stopped' }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blocs-ota-'));
  try {
    const made = await watching(track, show, () => cliRun(cli, ['compile', '--fqbn', fqbn, '--output-dir', dir, folder], undefined, begun));
    if (stopped) return halt();
    if (made.ok) times.keep(key, { build: track.elapsed });
    if (!made.ok) return tell('error', explainFix(made.out + made.err)?.text ?? 'Le programme ne se compile pas : ' + made.err.trim().split('\n')[0]);
    // arduino-cli only sends to a board that it found by itself, never to a typed address: we call the tool of the ESP32 package
    const bin = fs.readdirSync(dir).find((f) => /\.ino\.bin$/.test(f));
    const props = await cliRun(cli, ['compile', '--fqbn', fqbn, '--show-properties=expanded', folder]);
    const home = /^runtime\.platform\.path=(.+)$/m.exec(props.out)?.[1].trim();
    const tool = home && path.join(home, 'tools', process.platform === 'win32' && !old ? 'espota.exe' : 'espota.py');
    // the package of the ESP8266 brings its own Python
    const own = old && /^runtime\.tools\.python3\.path=(.+)$/m.exec(props.out)?.[1].trim();
    const python = own ? path.join(own, 'python3') : 'python3';
    if (!bin || !tool || !fs.existsSync(tool)) return tell('error', 'L’outil d’envoi par Wi-Fi est introuvable : mets à jour le paquet de la carte (Outils › Carte › Gestionnaire de cartes).');
    tell('busy', 'Envoi par Wi-Fi…');
    const args = otaArgs(address, old ? 8266 : 3232, password, path.join(dir, bin));
    const heard = (l: string) => track.heard(l + '\n');
    track.begin('send');
    const sent = await watching(track, show, () => (tool.endsWith('.exe') ? run(tool, args, heard, OTA_SILENT, begun) : run(python, [tool, ...args], heard, OTA_SILENT, begun)));
    if (stopped && !sent.ok) return halt();
    overInBar(sent.ok);
    if (sent.ok) times.keep(key, { send: track.elapsed });
    if (sent.ok) return tell('ok', 'Programme envoyé : la carte redémarre.');
    const all = sent.out + sent.err;
    output ??= vscode.window.createOutputChannel('Arduino IDE ++');
    output.appendLine(all.split(password || '\0').join('•••'));
    tell('error', otaWhy(all, 'a le bloc « accepter le téléversement par Wi-Fi »'));
  } finally {
    wifiStop = undefined;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/* The measuring program (« Étalonner », « Comparer »): sent from a temporary folder, the user's sketch does not change. */
let probe: ReturnType<typeof spawn> | undefined;
let probeTurn = 0;
/** In the app, the serial monitor gives the port back, then listens again. */
const freePort = async (): Promise<() => void> => (STUDIO && (await vscode.commands.executeCommand<() => void>('blocsStudio.freePort'))) || (() => {});
function stopProbe() {
  probeTurn++;
  probe?.kill();
  probe = undefined;
}
/** « Carte en direct » over the Wi-Fi: asks the board what changed, several times a second. */
async function followWifi(tell: (m: object) => unknown, alive: () => boolean, address: string) {
  let n = '0', m = '0', lost = 0;
  while (alive()) {
    try {
      const text = await new Promise<string>((ok, no) => {
        const q = http.get({ host: address, port: 8080, path: `/d?n=${n}&m=${m}`, timeout: 4000 }, (r) => {
          const parts: Buffer[] = [];
          r.on('data', (d: Buffer) => parts.push(d));
          r.on('end', () => ok(Buffer.concat(parts).toString()));
          r.on('error', no);
        });
        q.on('timeout', () => q.destroy(new Error('timeout')));
        q.on('error', no);
      });
      const next = /\x02N00(\d+),(\d+)\x03/.exec(text);
      if (!next) throw new Error('?');
      [, n, m] = next;
      if (alive()) tell({ data: text });
      lost = 0;
    } catch {
      if (alive() && ++lost === 3) tell({ state: 'error', text: 'La carte ne répond pas par Wi-Fi : vérifie l’adresse, et que l’ordinateur est sur le même réseau qu’elle.' });
    }
    await new Promise((r) => setTimeout(r, lost ? 1500 : 200));
  }
}
let probeAddress = '';
async function runProbe(webview: vscode.Webview, msg: any) {
  if (msg.op === 'write') {
    // an order for the board (« Carte en direct »): one short line
    const text = String(msg.text ?? '').replace(/[\x00-\x1f]/g, '').slice(0, 38);
    if (probeAddress) http.get({ host: probeAddress, port: 8080, path: '/c?q=' + encodeURIComponent(text), timeout: 4000 }, (r) => r.resume()).on('error', () => {});
    else probe?.stdin?.write('\x10' + text + '\n');
    return;
  }
  stopProbe();
  if (msg.op !== 'stop') await freePort();
  probeAddress = '';
  if (msg.op === 'stop') return;
  const turn = probeTurn;
  const tell = (m: object) => turn === probeTurn && void webview.postMessage({ type: 'probe', ...m });
  if (msg.op === 'wifi') {
    if (typeof msg.address !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(msg.address)) return tell({ state: 'error', text: 'Adresse incorrecte : par exemple 192.168.1.42.' });
    probeAddress = msg.address;
    tell({ state: 'listen' });
    return void followWifi(tell, () => turn === probeTurn, msg.address);
  }
  const cli = findCli();
  if (!cli) return tell({ state: 'error', text: 'arduino-cli introuvable : indique son chemin dans les paramètres (blocsArduino.cliPath).' });
  const join = msg.op === 'join'; // the program is already on the board
  if (!join && typeof msg.code !== 'string' || !OUR_BOARDS.test(msg.fqbn)) return;
  if (!join) tell({ state: 'compile' });
  const ports = await listPorts(cli);
  if (!ports.length) return tell({ state: 'error', text: 'Aucune carte trouvée : branche l’Arduino en USB, puis recommence.' });
  const pick = await portFor(ports, String(msg.fqbn ?? ''));
  if (turn !== probeTurn) return;
  if (!pick) return tell({ state: 'error', text: 'Aucun port choisi.' });
  if (join) return listen(cli, pick.label, msg.baud, tell);
  const dir = path.join(os.tmpdir(), 'blocs-arduino', 'mesure');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'mesure.ino'), msg.code);
  const model = ownOptions(msg.fqbn);
  const made = await cliRun(cli, ['compile', '--fqbn', model, dir]);
  if (turn !== probeTurn) return;
  if (!made.ok) return tell({ state: 'error', text: explainFix(made.out + made.err)?.text ?? 'Le programme ne se compile pas : ' + made.err.trim().split('\n')[0] });
  tell({ state: 'send', text: pick.label });
  const sent = await cliRun(cli, ['upload', '-p', pick.label, '--fqbn', model, dir]);
  if (turn !== probeTurn) return;
  if (!sent.ok) return tell({ state: 'error', text: explainFix(sent.out + sent.err)?.text ?? 'Envoi impossible : ferme le moniteur série de l’IDE, vérifie le câble USB et la carte choisie.' });
  if (msg.op === 'restore') return tell({ state: 'restored' });
  listen(cli, pick.label, msg.baud, tell);
}
function listen(cli: string, port: string, baud: unknown, tell: (m: object) => unknown) {
  tell({ state: 'listen' });
  // stdin stays open: the monitor stops when it closes
  const p = (probe = spawn(cli, ['monitor', '-p', port, '--config', `baudrate=${Number(baud) >= 300 && Number(baud) <= 2000000 ? Number(baud) : 9600}`, '--quiet', ...cliConfig()]));
  let err = '';
  p.stdin!.on('error', () => {}); // the board was unplugged
  p.stdout!.setEncoding('utf8').on('data', (d: string) => tell({ data: d }));
  p.stderr!.on('data', (d: Buffer) => (err += d));
  p.on('error', (e) => tell({ state: 'error', text: e.message }));
  p.on('close', () => tell({ state: 'error', text: err.trim().split('\n')[0] || 'La lecture s’est arrêtée : la carte a-t-elle été débranchée ?' }));
}

/** An upload problem explained, with a button that fixes it when it can. */
async function showFix(fix: Fix, retry: () => void) {
  const label = fix.action === 'installLib' ? 'Installer' : fix.action === 'boards' ? 'Ouvrir le gestionnaire de cartes' : fix.action === 'retry' ? 'Réessayer' : undefined;
  const pick = await (label ? vscode.window.showErrorMessage('Téléversement impossible. ' + fix.text, label) : vscode.window.showErrorMessage('Téléversement impossible. ' + fix.text));
  if (!pick) return;
  if (fix.action === 'retry') return retry();
  if (fix.action === 'boards') {
    const commands = await vscode.commands.getCommands(true);
    const open = ['arduino-boards-manager-widget:toggle', 'arduino-boards-manager:toggle'].find((c) => commands.includes(c));
    if (open) await vscode.commands.executeCommand(open);
    else vscode.window.showInformationMessage('Ouvre Outils > Carte > Gestionnaire de cartes, puis installe le support de ta carte.');
    return;
  }
  if (fix.action === 'installLib' && fix.lib) {
    const cli = findCli();
    if (!cli) return void vscode.window.showWarningMessage('arduino-cli introuvable : installe la bibliothèque avec le gestionnaire de bibliothèques de l’IDE.');
    const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Installation de « ${fix.lib} »…` }, async () => {
      await cliRun(cli, ['lib', 'update-index']);
      return (STUDIO && (await vscode.commands.executeCommand<Awaited<ReturnType<typeof cliRun>>>('blocsStudio.installLib', fix.lib!))) || cliRun(cli, ['lib', 'install', fix.lib!]);
    });
    if (!r.ok) return void vscode.window.showErrorMessage(`L’installation de « ${fix.lib} » a échoué (connexion Internet ?). ${r.err.split('\n')[0]}`);
    const again = await vscode.window.showInformationMessage(`Bibliothèque « ${fix.lib} » installée.`, 'Téléverser');
    if (again) retry();
  }
}

/** « Signaler un problème » : opens a new GitHub issue already filled with the useful facts (also copied). */
async function reportProblem(context: vscode.ExtensionContext) {
  if (STUDIO) return void (await vscode.commands.executeCommand('blocsStudio.report'));
  const cli = findCli();
  const ports = cli ? (await listPorts(cli)).map((p) => `${p.address} ${p.name}`.trim()) : [];
  let log = '';
  try {
    log = fs.readFileSync(path.join(os.homedir(), '.arduinoIDE', 'blocs-arduino-maj.log'), 'utf8').split('\n').slice(-10).join('\n');
  } catch {
    /* no update log yet */
  }
  const body = reportBody({
    version: String(JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'package.json'), 'utf8')).version),
    ide: `${vscode.env.appName} ${vscode.version}`,
    system: `${os.type()} ${os.release()} ${process.arch}`,
    cli: !!cli, ports, log, home: os.homedir(),
  });
  await vscode.env.clipboard.writeText(body);
  const url = `https://github.com/${REPO}/issues/new?title=${encodeURIComponent('Problème : ')}&body=${encodeURIComponent(body)}`;
  await vscode.env.openExternal(vscode.Uri.parse(url, true));
  vscode.window.showInformationMessage('La page GitHub s’ouvre avec les informations : décris le problème, puis envoie. (Le texte est aussi copié, au cas où.)');
}

/** The « Bibliothèques Arduino » page, as a full tab of the IDE. */
let libsPanel: vscode.WebviewPanel | undefined;
function openLibsPage(context: vscode.ExtensionContext) {
  if (libsPanel) return libsPanel.reveal();
  const view = (libsPanel = vscode.window.createWebviewPanel('blocsArduinoLibs', 'Bibliothèques Arduino', vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true }));
  view.onDidDispose(() => (libsPanel = undefined));
  const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
  view.webview.html = libsPageHtml(nonce, view.webview.cspSource);
  view.webview.onDidReceiveMessage(async (msg) => {
    if (msg?.type === 'libList') {
      view.webview.postMessage({ type: 'needs', libs: projectLibs(context) });
      await sendLibs(view.webview, true);
    } else if (msg?.type === 'libSearch') await searchLibs(view.webview, msg.q);
    else if (msg?.type === 'libVersions') await libVersions(view.webview, msg.name);
    else if (msg?.type === 'libFree') await holdLib(msg.name), await sendLibs(view.webview);
    else if (msg?.type === 'libRun') await libRun(view.webview, msg);
  });
}

/** The usual libraries for the parts of the open Blocs project (name as in the library index, without its author). */
function projectLibs(context: vscode.ExtensionContext): string[] {
  const c: any = (loadProject(context) as any)?.circuit;
  const parts: any[] = Array.isArray(c) ? c : c?.parts ?? [];
  const names = parts.map((p) => (LIBRARIES as any)[p?.type]).filter((i) => i && !i.builtin).map((i) => String(i.lib).replace(/\s*\([^)]*\)\s*$/, ''));
  return [...new Set(names)];
}

async function searchLibs(webview: vscode.Webview, query: unknown) {
  const cli = findCli();
  const q = String(query ?? '').slice(0, 60).trim();
  if (!cli || !q || q.startsWith('-')) return;
  const r = await cliRun(cli, ['lib', 'search', q, '--format', 'json']);
  let items: ReturnType<typeof parseSearch> = [];
  try {
    items = parseSearch(r.out);
  } catch {
    /* not JSON: shown as an error below */
  }
  webview.postMessage({ type: 'libSearch', items, error: r.ok ? undefined : 'Recherche impossible : vérifie la connexion Internet.' });
}

/** The versions that were chosen: « update all » leaves these libraries alone. */
const held = () => memory?.get<Record<string, string>>('blocsArduino.libsHeld', {}) ?? {};
async function holdLib(name: unknown, version?: string) {
  const { [String(name)]: _, ...rest } = held();
  await memory?.update('blocsArduino.libsHeld', version ? { ...rest, [String(name)]: version } : rest);
}
async function libVersions(webview: vscode.Webview, name: unknown) {
  const cli = findCli();
  if (!cli || !safeLibName(name)) return;
  const r = await cliRun(cli, ['lib', 'search', name, '--format', 'json']);
  let versions: string[] = [];
  try { versions = parseVersions(r.out, name); } catch { /* unreadable: said below */ }
  webview.postMessage({ type: 'libVersions', name, versions, error: versions.length ? undefined : 'Versions introuvables : vérifie la connexion Internet.' });
}

/** Runs arduino-cli; each line it prints (out or err) can be followed as it comes. */
const cliRun = (cli: string, args: string[], onLine?: (line: string) => void, begun?: (p: ChildProcess) => void) => run(cli, [...args, ...cliConfig()], onLine, undefined, begun);
function run(cmd: string, args: string[], onLine?: (line: string) => void, giveUp?: RegExp, begun?: (p: ChildProcess) => void): Promise<{ ok: boolean; out: string; err: string }> {
  return new Promise((resolve) => {
    const p = spawn(cmd, args);
    begun?.(p);
    let out = '', err = '';
    const lines = (t: string) => onLine && t.split(/\r?\n|\r/).forEach((l) => l.trim() && onLine(l.trim()));
    p.stdout.on('data', (d: Buffer) => ((out += d), lines(d.toString())));
    p.stderr.on('data', (d: Buffer) => ((err += d), lines(d.toString()), giveUp?.test(err) && p.kill()));
    p.on('error', (e) => resolve({ ok: false, out, err: err + e.message }));
    p.on('close', (code) => resolve({ ok: code === 0, out, err }));
  });
}

/** The libraries installed, the newer versions, and the space they take. */
let libDirs: Lib[] = []; // the installed libraries, for their blocks
async function sendLibs(webview: vscode.Webview, refreshIndex = false) {
  const cli = findCli();
  if (!cli) return void webview.postMessage({ type: 'libs', noCli: true });
  if (refreshIndex) {
    webview.postMessage({ type: 'libProgress', line: 'Mise à jour de la liste des bibliothèques disponibles…' });
    await cliRun(cli, ['lib', 'update-index']);
  }
  const [list, upd] = await Promise.all([cliRun(cli, ['lib', 'list', '--format', 'json']), cliRun(cli, ['lib', 'list', '--updatable', '--format', 'json'])]);
  let items: Lib[] = [];
  try {
    items = parseLibList(list.out);
    const newer = parseUpdatable(upd.out);
    for (const l of items) {
      const v = newer.get(l.name);
      if (v && v !== l.version) l.latest = v;
      if (l.user && held()[l.name] === l.version) l.held = true;
      if (l.user && l.dir && fs.existsSync(l.dir)) l.size = dirSize(l.dir);
    }
  } catch {
    /* unreadable output: an empty list and the error below */
  }
  const dir = items.find((l) => l.user && l.dir)?.dir;
  const folder = dir ? path.dirname(dir) : undefined;
  let free: number | undefined;
  try {
    const st = (fs as any).statfsSync?.(folder ?? os.homedir());
    if (st) free = st.bavail * st.bsize;
  } catch {
    /* older Node: free space unknown */
  }
  webview.postMessage({
    type: 'libs', items, error: list.ok ? undefined : 'arduino-cli n’a pas pu lister les bibliothèques.',
    storage: { used: items.reduce((a, l) => a + (l.size ?? 0), 0), free, folder },
  });
}

/** Installs, updates or removes libraries one after the other, telling the webview how far it is. */
async function libRun(webview: vscode.Webview, msg: any) {
  const cli = findCli();
  const op = ({ install: 'install', upgrade: 'upgrade', uninstall: 'uninstall' } as Record<string, string>)[msg.op];
  const names: string[] = (Array.isArray(msg.names) ? msg.names : []).filter(safeLibName).slice(0, 50);
  if (!cli || !op || !names.length) return;
  if (op === 'uninstall') {
    const ok = await vscode.window.showWarningMessage(`Supprimer ${names.join(', ')} de l’ordinateur ?`, { modal: true }, 'Supprimer');
    if (ok !== 'Supprimer') return;
  } else await cliRun(cli, ['lib', 'update-index']);
  const failed: string[] = [];
  for (let i = 0; i < names.length; i++) {
    webview.postMessage({ type: 'libProgress', done: i, total: names.length, current: names[i], op });
    const version = op === 'install' && names.length === 1 && safeVersion(msg.version) ? msg.version : undefined;
    const r = await cliRun(cli, ['lib', op, names[i] + (version ? '@' + version : '')], (line) => webview.postMessage({ type: 'libProgress', line }));
    if (!r.ok) failed.push(names[i]);
    else await holdLib(names[i], msg.hold ? version : undefined);
  }
  webview.postMessage({ type: 'libProgress', done: names.length, total: names.length, finished: true, failed, op });
  await sendLibs(webview);
}

/** Closes the IDE and starts it again, so the new version is loaded. Falls back to a message when that is not possible. */
async function restartIde(version: string) {
  const exe = process.execPath; // the IDE's program: this extension runs inside it
  const commands = await vscode.commands.getCommands(true);
  // « arduino-quit-app » is the Arduino IDE's own « Quit » (Ctrl+Q, Windows and Linux): the IDE removes Theia's « close.window ».
  // The other names are for other IDEs built on the same base.
  const quit = ['arduino-quit-app', 'workbench.action.quit', 'core.quit', 'close.window', 'workbench.action.closeWindow'].find((c) => commands.includes(c));
  // what happened, written next to the plugins: to find out why if the IDE does not come back
  const log = (line: string) => {
    try {
      fs.appendFileSync(path.join(os.homedir(), '.arduinoIDE', 'blocs-arduino-maj.log'), `${new Date().toISOString()} ${line}\n`);
    } catch {
      /* no log: not a reason to stop */
    }
  };
  log(`version ${version} ; programme ${exe} ; processus ${process.pid}/${process.ppid} ; ${process.platform} ; commande ${quit ?? 'aucune'}`);
  log(`commandes de fermeture : ${commands.filter((c) => /quit|exit|close/i.test(c)).slice(0, 20).join(', ') || 'aucune'}`);
  const manual = (why: string) => {
    log('pas de redémarrage : ' + why);
    vscode.window.showInformationMessage(`Version ${version} installée. Redémarrage automatique impossible (${why}) : ferme puis rouvre l’Arduino IDE.`);
  };
  if (!quit) return manual('l’IDE ne propose pas de commande pour se fermer');
  if (/^node(\.exe)?$/i.test(path.basename(exe))) return manual('programme de l’IDE introuvable');
  // shortcut: waits for this process and its parent (the IDE's back end); 1,5 s more for the window itself to close
  if (process.platform === 'win32' && (await relaunchWindows(exe, [process.pid, process.ppid]))) log('programme de relance créé par Windows (WMI)');
  else {
    relaunchAfterExit(exe, exe, [process.pid, process.ppid]);
    log('programme de relance lancé par l’IDE' + (process.platform === 'win32' ? ' (WMI refusé)' : ''));
  }
  log(`fermeture de l’IDE avec ${quit}`);
  vscode.window.showInformationMessage(`Version ${version} installée : l’Arduino IDE redémarre dans 3 secondes…`);
  await new Promise((r) => setTimeout(r, 3000)); // the time to read the message
  await vscode.commands.executeCommand(quit);
}

/** « Mise à jour » : downloads the newest .vsix of the GitHub releases into the IDE's plugins folder. */
/** quiet : at start-up, say nothing unless a new version is there (and ask at most once a day). */
async function checkUpdate(context: vscode.ExtensionContext, quiet = false) {
  if (STUDIO) return quiet ? undefined : void vscode.commands.executeCommand('blocsStudio.update'); // the app updates itself
  const current = String(JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'package.json'), 'utf8')).version);
  if (quiet) {
    const last = context.globalState.get<number>('blocsArduino.lastAutoCheck', 0);
    if (Date.now() - last < 20 * 3600 * 1000) return;
    await context.globalState.update('blocsArduino.lastAutoCheck', Date.now());
  }
  let asset: ReturnType<typeof pickVsix>;
  try {
    asset = pickVsix(JSON.parse((await fetchBuffer(`https://api.github.com/repos/${REPO}/releases/latest`, 1024 * 1024)).toString('utf8')));
  } catch (e) {
    // 404 : GitHub answered, the project simply has no published release yet
    if (quiet) return;
    if ((e as { status?: number }).status === 404) vscode.window.showInformationMessage(`Aucune version publiée sur GitHub pour l’instant. Tu as la version ${current}.`);
    else vscode.window.showWarningMessage(`Impossible de chercher une mise à jour (${(e as Error).message}). Vérifie la connexion Internet.`);
    return;
  }
  if (!asset) {
    if (quiet) return;
    vscode.window.showInformationMessage(`Aucune version téléchargeable pour l’instant. Tu as la version ${current}.`);
    return;
  }
  if (!isNewer(asset.version, current)) {
    if (quiet) return;
    vscode.window.showInformationMessage(`Tu as déjà la dernière version (${current}).`);
    return;
  }
  const go = await vscode.window.showInformationMessage(`${quiet ? 'Nouveauté pour Arduino IDE ++ : l' : 'L'}a version ${asset.version} est disponible (tu as ${current}). L’IDE redémarrera après l’installation.`, 'Installer');
  if (go !== 'Installer') return;
  try {
    const data = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Téléchargement de la version ${asset.version}…` },
      () => fetchBuffer(asset!.url, 20 * 1024 * 1024),
    );
    if (data[0] !== 0x50 || data[1] !== 0x4b) throw new Error('le fichier reçu n’est pas une extension');
    const dir = path.join(os.homedir(), '.arduinoIDE', 'plugins');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, asset.name), data); // the new one first: an old version stays if this fails
    for (const f of fs.readdirSync(dir)) if (f !== asset.name && VSIX.test(f)) fs.rmSync(path.join(dir, f));
    await restartIde(asset.version);
  } catch (e) {
    vscode.window.showErrorMessage(`La mise à jour a échoué : ${(e as Error).message}. Ta version actuelle est toujours là.`);
  }
}

/** The boards plugged in, as arduino-cli sees them (empty when none, or when arduino-cli fails). */
/** « Carte reconnue seule »: tells the page which boards are plugged in, and which model an ESP is. */
function followBoards(webview: vscode.Webview): () => void {
  let stop: (() => void) | undefined, over = false;
  const tell = (ports: Port[], added?: Port) => {
    const seen = boardsKnown?.name(usable(ports)) ?? usable(ports);
    void webview.postMessage({ type: 'plugged', ports: seen, added: added && seen.find((p) => p.address === added.address) });
  };
  const heard = async (ports: Port[], added?: Port) => {
    tell(ports, added);
    // an ESP does not say its model to arduino-cli: its own tool asks it, right after it is plugged in
    const cli = findCli();
    const now = added && boardsKnown?.name([added])[0];
    // recognised by its number: it is left alone. The same kind of USB chip on the same port may be another board.
    if (!added || added.fqbn || now?.sure || !cli || !MAYBE_ESP.test(added.vid ?? '')) return;
    const chip = await readChip(added.address);
    if (chip && !over) boardsKnown?.learn(added, fqbnOf(chip), { chip }), tell(ports, added), STUDIO && void vscode.commands.executeCommand('blocsStudio.portsAgain');
  };
  void (async () => {
    if (STUDIO) stop = await vscode.commands.executeCommand<() => void>('blocsStudio.ports', heard);
    else {
      const cli = findCli();
      if (cli) stop = watchPorts(cli, cliConfig(), heard);
    }
    if (over) stop?.();
  })();
  return () => ((over = true), stop?.());
}
/** The person chooses, when nothing else decides. */
async function askPort(list: Port[]) {
  const p = await vscode.window.showQuickPick(list.map((x) => ({ label: x.address, description: x.name.replace('Serial Port (USB)', 'carte USB') })), { placeHolder: 'Sur quel port est branchée la carte ?' });
  return p && list.find((x) => x.address === p.label);
}
async function portFor(list: Port[], fqbn: string) {
  const p = await findPort(list, fqbn, { ask: askPort, chip: (x) => readChip(x.address, true), memory: boardsKnown });
  return p && { ...p, label: p.address };
}
/** esp32, esp32s3, esp32c3 or esp8266, read with the esptool of the installed boards. The board only restarts. */
async function readChip(port: string, asked = false): Promise<string | undefined> {
  if (probe || (quickBusy && !asked)) return;
  const home = os.homedir(), bases = [process.env.ARDUINO_DIRECTORIES_DATA, process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA ?? '', 'Arduino15') : process.platform === 'darwin' ? path.join(home, 'Library', 'Arduino15') : path.join(home, '.arduino15')];
  for (const b of bases) {
    const dir = b && path.join(b, 'packages', 'esp32', 'tools', 'esptool_py');
    if (!dir || !fs.existsSync(dir)) continue;
    const v = fs.readdirSync(dir).sort((x, y) => y.localeCompare(x, undefined, { numeric: true }))[0], exe = v && ['esptool.exe', 'esptool'].map((n) => path.join(dir, v, n)).find((f) => fs.existsSync(f));
    if (!exe) continue;
    return askChip(exe, port);
  }
}
let quickBusy = false;
function listPorts(cli: string): Promise<Port[]> {
  return new Promise((resolve) =>
    execFile(cli, ['board', 'list', '--format', 'json', ...cliConfig()], (err, stdout) => {
      try {
        const l = err ? [] : usable(parsePorts(stdout));
        resolve(boardsKnown?.name(l) ?? l);
      } catch {
        resolve([]);
      }
    }),
  );
}

/** A project file must be a Blocs project: a version, a workspace and a circuit. */
function parseProject(text: string): unknown {
  if (text.length > 2 * 1024 * 1024) throw new Error('fichier trop gros (2 Mo maximum)');
  const obj = JSON.parse(text);
  if (!obj || obj.version !== 1 || typeof obj.workspace !== 'object' || typeof obj.circuit !== 'object') {
    throw new Error('format inconnu');
  }
  return obj;
}

/** Downloads a project from an https link (2 Mo maximum, no redirection). */
function fetchText(url: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const https = require('https') as typeof import('https');
  return new Promise((resolve, reject) => {
    if (!/^https:\/\//.test(url)) return reject(new Error('le lien doit commencer par https://'));
    const req = https.get(url, { timeout: 10000, headers: { 'User-Agent': 'BlocsArduino' } }, (res) => {
      if (res.statusCode !== 200) return reject(new Error(`le serveur répond ${res.statusCode}`));
      let size = 0;
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => {
        size += c.length;
        if (size > 2 * 1024 * 1024) {
          req.destroy();
          reject(new Error('fichier trop gros'));
          return;
        }
        chunks.push(c);
      });
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('timeout', () => req.destroy(new Error('délai dépassé')));
    req.on('error', reject);
  });
}

function cliConfig(): string[] {
  const ideConfig = path.join(os.homedir(), '.arduinoIDE', 'arduino-cli.yaml');
  const urls = STUDIO ? vscode.workspace.getConfiguration('blocsArduino').get<string[]>('urls', []) : [];
  return [...(fs.existsSync(ideConfig) ? ['--config-file', ideConfig] : []), ...(urls.length ? ['--additional-urls', urls.join(',')] : [])];
}

/* ------------------------------------------------------------------ */
/* arduino-cli                                                         */
/* ------------------------------------------------------------------ */

function findCli(): string | undefined {
  const exe = process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli';
  const configured = vscode.workspace.getConfiguration('blocsArduino').get<string>('cliPath');
  if (configured && fs.existsSync(configured)) return configured;

  // The Arduino IDE 2 ships arduino-cli in <app>/lib/backend/resources/.
  const starts = new Set<string>();
  for (const p of [vscode.env.appRoot, process.execPath, require.main?.filename, process.argv[1], __dirname]) {
    if (p) starts.add(p);
  }
  const rel = [
    ['lib', 'backend', 'resources', exe],
    ['resources', 'app', 'lib', 'backend', 'resources', exe],
    ['Resources', 'app', 'lib', 'backend', 'resources', exe],
    ['backend', 'resources', exe],
    ['resources', exe],
  ];
  for (const start of starts) {
    let dir = start;
    for (let i = 0; i < 8; i++) {
      for (const r of rel) {
        const candidate = path.join(dir, ...r);
        if (fs.existsSync(candidate)) return candidate;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  // Fallback: arduino-cli installed on the PATH.
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    const candidate = path.join(dir, exe);
    if (dir && fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

/** « Sketch uses 924 bytes (2%)… Maximum is 32256 bytes. Global variables use 9 bytes (0%)… Maximum is 2048 bytes. » → numbers. */
export function parseSizes(out: string) {
  const f = /uses (\d+) bytes[^]*?Maximum is (\d+) bytes/i.exec(out);
  const r = /Global variables use (\d+) bytes[^]*?Maximum is (\d+) bytes/i.exec(out);
  return { flash: f ? [Number(f[1]), Number(f[2])] : null, ram: r ? [Number(r[1]), Number(r[2])] : null };
}
let lastSizes: ReturnType<typeof parseSizes> = { flash: null, ram: null };
function compile(code: string, fqbn = 'arduino:avr:uno', header?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const cli = findCli();
    if (!cli) {
      reject(
        new Error(
          'arduino-cli introuvable. Indique son chemin dans les paramètres (blocsArduino.cliPath).',
        ),
      );
      return;
    }
    const base = path.join(os.tmpdir(), 'blocs-arduino');
    const sketchDir = path.join(base, SIM_SKETCH);
    const buildDir = path.join(base, 'build');
    fs.mkdirSync(sketchDir, { recursive: true });
    fs.writeFileSync(path.join(sketchDir, SIM_SKETCH + '.ino'), code);
    // the functions of the ESP32, for a program typed by hand
    if (header) fs.writeFileSync(path.join(sketchDir, 'espsim.h'), header);
    else fs.rmSync(path.join(sketchDir, 'espsim.h'), { force: true });

    if (!OUR_BOARDS.test(fqbn)) fqbn = 'arduino:avr:uno';
    const args = ['compile', '--fqbn', fqbn, '--build-path', buildDir + '-' + fqbn.split(':')[2]];
    args.push(...cliConfig(), sketchDir);

    execFile(cli, args, { maxBuffer: 10 * 1024 * 1024, timeout: 180000 }, (err, stdout, stderr) => {
      if (err) {
        const msg = (stderr || stdout || err.message)
          .split(sketchDir + path.sep)
          .join('')
          .trim();
        reject(new Error(msg));
        return;
      }
      const hex = path.join(buildDir + '-' + fqbn.split(':')[2], SIM_SKETCH + '.ino.hex');
      if (!fs.existsSync(hex)) {
        reject(new Error('Compilation terminée mais fichier .hex introuvable.'));
        return;
      }
      lastSizes = parseSizes(stdout);
      resolve(fs.readFileSync(hex, 'utf8'));
    });
  });
}

/* ------------------------------------------------------------------ */
/* Webview                                                             */
/* ------------------------------------------------------------------ */

function openPanel(context: vscode.ExtensionContext, tool?: string) {
  if (panel) {
    panel.reveal();
    if (tool) panel.webview.postMessage({ type: 'openTool', tool });
    return;
  }
  pendingTool = tool;
  const media = vscode.Uri.joinPath(context.extensionUri, 'dist');
  panel = vscode.window.createWebviewPanel('blocsArduino', 'Arduino IDE ++', vscode.ViewColumn.Active, {
    enableScripts: true,
    retainContextWhenHidden: true,
    localResourceRoots: [media],
  });
  const webview = panel.webview;
  const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const js = webview.asWebviewUri(vscode.Uri.joinPath(media, 'webview.js'));
  const css = webview.asWebviewUri(vscode.Uri.joinPath(media, 'webview.css'));
  webview.html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data: blob:; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource} data:; media-src ${webview.cspSource} data: blob:; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${css}">
<title>Arduino IDE ++</title></head>
<body><div id="app"><p style="margin:auto;opacity:.75">Chargement des blocs…</p></div><script nonce="${nonce}" src="${js}" defer></script></body></html>`;

  webview.onDidReceiveMessage(async (msg) => {
    switch (msg.type) {
      case 'ready': {
        const mode = starting ? { fresh: setting('newSketchAtStart') && !!(await newSketchCommand()), resume: hasBlocks() || !sketchIsEmpty() } : undefined;
        const project = loadProject(context) as { hand?: true } | undefined;
        if (mode && !mode.fresh) starting = false; // no new sketch: the choice goes in this one, as with the « home » button
        webview.postMessage({
          type: 'load',
          project,
          ...(!project || project.hand ? handCode() : {}),
          sketch: sketchFolder() ? path.basename(sketchFolder()!) : null,
          docs: docsOf(context),
          start: mode,
          choice: pendingChoice,
        });
        pendingChoice = undefined;
        if (pendingTool) webview.postMessage({ type: 'openTool', tool: pendingTool });
        pendingTool = undefined;
        break;
      }
      case 'handCode':
        webview.postMessage({ type: 'handCode', then: msg.then, ...handCode() });
        break;
      case 'atStart':
        await context.globalState.update(HOME_KEY, !!msg.on);
        break;
      case 'startChoice':
        await startWith(context, msg.choice);
        break;
      case 'openSettings':
        await vscode.commands.executeCommand('workbench.action.openSettings', 'blocsArduino');
        break;
      case 'report':
        await reportProblem(context);
        break;
      case 'docs':
        if (!starting && Array.isArray(msg.items)) await setDocs(context, msg.items);
        break;
      case 'save':
        if (!starting) saveProject(context, msg.project);
        break;
      case 'history': {
        const key = sketchFolder() ?? 'sans-sketch';
        if (msg.op === 'keep' && typeof msg.name === 'string' && msg.name.trim()) await recordHistory(context, key, msg.current, true, msg.name.trim().slice(0, 60));
        if (msg.op === 'delete') await setHistory(context, key, historyOf(context, key).filter((h) => h.id !== msg.id));
        const list = historyOf(context, key);
        if (msg.op === 'get') {
          const entry = list.find((h) => h.id === msg.id);
          if (entry) webview.postMessage({ type: 'historyItem', id: entry.id, project: entry.project });
        } else if (['list', 'keep', 'delete'].includes(msg.op)) {
          webview.postMessage({ type: 'history', items: list.map((h) => ({ id: h.id, t: h.t, name: h.name, size: JSON.stringify(h.project).length })) });
        } else if (msg.op === 'restore') {
          const entry = list.find((h) => h.id === msg.id);
          if (!entry) break;
          // restoring keeps the current state too, so the restore can itself be undone
          await recordHistory(context, key, msg.current, true);
          webview.postMessage({ type: 'load', version: true, project: entry.project, from: entry.name ? `version « ${entry.name} »` : 'version du ' + new Date(entry.t).toLocaleString('fr-FR') });
        }
        break;
      }
      case 'compile':
        try {
          const hex = await compile(msg.code, msg.fqbn, typeof msg.header === 'string' ? msg.header : undefined);
          webview.postMessage({ type: 'compiled', hex, sizes: lastSizes, who: msg.who });
        } catch (e) {
          webview.postMessage({ type: 'compileError', message: (e as Error).message, who: msg.who });
        }
        break;
      case 'libApiList':
      case 'libApi': {
        // blocks made from an installed library
        const cli = findCli(), one = msg.type === 'libApi';
        const none = (error: string) => webview.postMessage(one ? { type: 'libApi', api: null } : { type: 'libApiList', items: [], error });
        if (!cli) { none('arduino-cli est introuvable : la liste des bibliothèques ne peut pas être lue.'); break; }
        if (!one || !libDirs.length) {
          const [mine, core] = await Promise.all([cliRun(cli, ['lib', 'list', '--format', 'json']), OUR_BOARDS.test(msg.fqbn) ? cliRun(cli, ['lib', 'list', '--fqbn', msg.fqbn, '--format', 'json']) : null]);
          const read = (o: { out: string } | null) => { try { return o ? parseLibList(o.out) : []; } catch { return []; } };
          libDirs = [...read(mine), ...read(core).filter((l) => !read(mine).some((x) => x.name === l.name))].filter((l) => l.dir).sort((a, b) => Number(b.user) - Number(a.user) || a.name.localeCompare(b.name));
        }
        if (!one) { webview.postMessage({ type: 'libApiList', items: libDirs.map(({ name, version, user }) => ({ name, version, user })), ...(libDirs.length ? {} : { error: 'Aucune bibliothèque installée sur cet ordinateur.' }) }); break; }
        const lib = libDirs.find((l) => l.name === msg.name);
        try {
          webview.postMessage({ type: 'libApi', api: lib ? apiOf(lib.name, lib.dir!, libDirs.map((l) => l.dir!)) : null });
        } catch {
          none('');
        }
        break;
      }
      case 'writeSketch':
        if (await writeSketch(msg.code, false, msg.quiet === true)) webview.postMessage({ type: 'written' });
        break;
      case 'gallery': {
        // Projects saved in the extension's storage: { id, name, date, thumb, project }
        const KEY = 'blocsArduino.gallery';
        let items: any[] = context.globalState.get(KEY) ?? [];
        const find = (id: string) => items.find((x) => x.id === id);
        if (msg.op === 'save' && msg.id && find(msg.id)) Object.assign(find(msg.id), { name: String(msg.name || 'Projet').slice(0, 60), date: Date.now(), thumb: msg.thumb, project: msg.project });
        else if (msg.op === 'save') {
          items.unshift({ id: typeof msg.id === 'string' ? msg.id : Date.now().toString(36), name: String(msg.name || 'Projet').slice(0, 60), date: Date.now(), thumb: msg.thumb, project: msg.project });
        } else if (msg.op === 'delete') items = items.filter((x) => x.id !== msg.id);
        else if (msg.op === 'rename' && find(msg.id)) find(msg.id).name = String(msg.name).slice(0, 60);
        else if (msg.op === 'duplicate' && find(msg.id)) {
          const src = find(msg.id);
          items.unshift({ ...src, id: Date.now().toString(36), name: src.name + ' (copie)', date: Date.now() });
        } else if (msg.op === 'open' && find(msg.id)) {
          webview.postMessage({ type: 'load', project: find(msg.id).project, sketch: sketchFolder() ? path.basename(sketchFolder()!) : null, from: find(msg.id).name, gallery: msg.id });
          break;
        }
        if (msg.op !== 'list') await context.globalState.update(KEY, items);
        if (!msg.quiet) webview.postMessage({ type: 'gallery', items: items.map(({ project, ...rest }) => rest) });
        break;
      }
      case 'saveFolder': {
        // several files at once (a PlatformIO project, a MicroPython program): the user picks the folder
        const picked = await vscode.window.showOpenDialog({
          canSelectFolders: true,
          canSelectFiles: false,
          canSelectMany: false,
          defaultUri: vscode.Uri.file(sketchFolder() ?? os.homedir()),
          openLabel: 'Enregistrer ici',
        });
        if (!picked?.[0]) break;
        const written: string[] = [];
        for (const [name, content] of Object.entries((msg.files ?? {}) as Record<string, string>)) {
          // sub-folders allowed (src/main.cpp), but never « .. » or an absolute path
          const parts = String(name).split('/').map((seg) => (seg === '.' || seg === '..' || !seg ? '_' : seg.replace(/[^\w.\-]/g, '_')));
          const dest = path.join(picked[0].fsPath, ...parts);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, String(content), 'utf8');
          written.push(dest);
        }
        vscode.window.showInformationMessage(`Enregistré : ${written.join(', ')}`);
        break;
      }
      case 'saveFile': {
        // a project file, or the printable sheet (HTML): the user picks where to save it
        const name = String(msg.name || 'projet.blocs.json').replace(/[^\w.\-]/g, '_');
        if (STUDIO && name.endsWith('-fiche.html')) { void vscode.commands.executeCommand('blocsStudio.pdf', name.replace(/html$/, 'pdf'), String(msg.content)); break; }
        const target = await vscode.window.showSaveDialog({
          defaultUri: vscode.Uri.file(path.join(sketchFolder() ?? os.homedir(), STUDIO ? name.replace(/\.blocs\.json$/, '.blocs') : name)),
          filters: name.endsWith('.html') ? { 'Page web': ['html'] } : name.endsWith('.csv') ? { Tableau: ['csv'] } : { 'Projet Blocs': STUDIO ? ['blocs'] : ['json'] },
        });
        if (!target) break;
        fs.writeFileSync(target.fsPath, String(msg.content), 'utf8');
        vscode.window.showInformationMessage(`Enregistré : ${target.fsPath}`);
        break;
      }
      case 'openProject': {
        const picked = await vscode.window.showOpenDialog({ canSelectMany: false, filters: { 'Projet Blocs': ['json', 'blocs'] } });
        if (!picked?.[0]) break;
        try {
          webview.postMessage({ type: 'load', project: parseProject(fs.readFileSync(picked[0].fsPath, 'utf8')), from: path.basename(picked[0].fsPath) });
        } catch (e) {
          vscode.window.showErrorMessage('Ce fichier n’est pas un projet Blocs : ' + (e as Error).message);
        }
        break;
      }
      case 'importUrl': {
        try {
          const text = await fetchText(String(msg.url));
          webview.postMessage({ type: 'load', project: parseProject(text), from: 'lien' });
        } catch (e) {
          vscode.window.showErrorMessage('Import impossible : ' + (e as Error).message);
        }
        break;
      }
      case 'openLibs':
        openLibsPage(context);
        break;
      case 'checkUpdate':
        await checkUpdate(context);
        break;
      case 'detectBoard': {
        const cli = findCli();
        webview.postMessage({ type: 'boards', noCli: !cli, ports: cli ? await listPorts(cli) : [] });
        break;
      }
      case 'probe':
        await runProbe(webview, msg);
        break;
      case 'wifiUpload':
        await wifiUpload(context, webview, msg);
        break;
      case 'quick':
        await quickUpload(context, webview, msg);
        break;
      case 'upload':
        await upload(msg.code, OUR_BOARDS.test(msg.fqbn) ? msg.fqbn : 'arduino:avr:uno', msg.big === true);
        break;
      case 'realSize': {
        // the size on the real ESP32: compiled apart, the sketch does not change
        const cli = findCli(), dir = path.join(os.tmpdir(), 'blocs-arduino', 'taille');
        if (!cli || typeof msg.code !== 'string') {
          webview.postMessage({ type: 'realSize', error: 'arduino-cli introuvable : indique son chemin dans les paramètres (blocsArduino.cliPath).' });
          break;
        }
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'taille.ino'), msg.code);
        const real = withRoom(OUR_BOARDS.test(msg.fqbn) && msg.fqbn.startsWith('esp') ? msg.fqbn : 'esp32:esp32:esp32', msg.code, true, false);
        const r = await cliRun(cli, ['compile', '--fqbn', real, '--build-path', path.join(os.tmpdir(), 'blocs-arduino', 'build-' + real.split(':')[2]), dir]);
        const sizes = parseSizes(r.out);
        webview.postMessage(r.ok && sizes.flash ? { type: 'realSize', code: msg.code, sizes } : { type: 'realSize', error: explainFix(r.out + r.err)?.text ?? 'Le programme ne se compile pas : ' + r.err.trim().split('\n')[0] });
        break;
      }
      case 'saveImage': {
        const folder = sketchFolder() ?? os.homedir();
        const target = await vscode.window.showSaveDialog({
          defaultUri: vscode.Uri.file(path.join(folder, String(msg.name || 'image.png').replace(/[^\w.-]/g, '_'))),
          filters: { 'Image PNG': ['png'] },
        });
        if (!target) break;
        const b64 = String(msg.dataUrl).split(',')[1] ?? '';
        fs.writeFileSync(target.fsPath, Buffer.from(b64, 'base64'));
        vscode.window.showInformationMessage(`Image enregistrée : ${target.fsPath}`);
        break;
      }
      case 'openExternal':
        if (typeof msg.code === 'string') await vscode.env.clipboard.writeText(msg.code);
        await vscode.env.openExternal(vscode.Uri.parse(msg.url));
        vscode.window.showInformationMessage(
          'Code copié dans le presse-papiers : colle-le (Ctrl+V) dans l’éditeur de code du site.',
        );
        break;
    }
  });
  boardMemory(context);
  const unfollow = followBoards(webview);
  panel.onDidDispose(() => (unfollow(), (panel = undefined), (starting = false), stopProbe()));
}
