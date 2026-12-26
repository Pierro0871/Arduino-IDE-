/* What the extension asks of the Arduino IDE (the « vscode » module), answered by the app: the same extension runs in both. */
import * as fs from 'fs';
import * as path from 'path';
import { clipboard, dialog, shell, type BrowserWindow } from 'electron';

export class Uri {
  private constructor(public scheme: string, public fsPath: string, private text: string) {}
  static file = (p: string) => new Uri('file', p, 'file://' + p);
  static parse = (s: string) => new Uri(s.split(':')[0], s, s);
  static joinPath = (u: Uri, ...p: string[]) => Uri.file(path.join(u.fsPath, ...p));
  toString() { return this.text; }
}
class Range { constructor(public a: number, public b: number, public c: number, public d: number) {} }
class WorkspaceEdit {
  edits: [Uri, string][] = [];
  replace(u: Uri, _r: Range, text: string) { this.edits.push([u, text]); }
}

/** What the window does for the extension. */
export interface Host {
  win(): BrowserWindow;
  /** Shows something in the window and waits for the answer. */
  ask(kind: 'message' | 'pick', data: object): Promise<any>;
  tell(kind: string, data?: object): void;
  setting(name: string): unknown;
  cliPath(): string | undefined;
  folder(): string | undefined;
  commands: Map<string, (...a: any[]) => unknown>;
  version: string;
}
export interface Session { api: any; context: any; heard(view: string, msg: unknown): void; closed(view: string): void; dispose(): void }

/** One project open = one session: its own state for the extension, thrown away when another project opens. */
export function makeSession(host: Host, store: Memento, extensionPath: string, storageDir: string): Session {
  let alive = true;
  const own = new Map<string, (...a: any[]) => unknown>();
  const views = new Map<string, { hear?: (m: any) => void; gone?: () => void; html: string; title: string }>();
  const subs: { dispose(): void }[] = [];

  const message = (level: string) => async (text: string, ...rest: any[]) => {
    if (!alive) return undefined;
    const opts = rest[0] && typeof rest[0] === 'object' ? rest.shift() : {};
    const buttons: string[] = rest.filter((x) => typeof x === 'string');
    const waiting = host.ask('message', { level, text, buttons, modal: !!opts.modal });
    return buttons.length ? waiting : (void waiting, undefined);
  };
  let turn = 0;
  const api = {
    version: host.version, Uri, Range, WorkspaceEdit,
    ViewColumn: { Active: 1 }, StatusBarAlignment: { Left: 1, Right: 2 }, ProgressLocation: { Window: 10, Notification: 15 },
    env: {
      appName: 'Arduino IDE ++', appRoot: extensionPath,
      clipboard: { writeText: async (s: string) => clipboard.writeText(s) },
      openExternal: async (u: Uri) => (/^(https?|mailto):/.test(String(u)) ? (await shell.openExternal(String(u)), true) : false),
    },
    commands: {
      registerCommand: (id: string, run: (...a: any[]) => unknown) => (own.set(id, run), { dispose: () => own.delete(id) }),
      executeCommand: async (id: string, ...a: any[]) => (own.get(id) ?? host.commands.get(id))?.(...a),
      getCommands: async () => (alive ? [...own.keys(), ...host.commands.keys()] : []),
    },
    window: {
      showInformationMessage: message('info'), showWarningMessage: message('warn'), showErrorMessage: message('error'),
      showQuickPick: (items: any[], o: any = {}) => host.ask('pick', { items: items.map((i) => ({ label: i.label, description: i.description })), title: o.placeHolder }).then((k) => (typeof k === 'number' ? items[k] : undefined)),
      withProgress: async (o: any, run: (p: { report(x: { message?: string }): void }) => Promise<unknown>) => {
        const id = 'p' + ++turn;
        host.tell('progress', { id, title: o.title });
        try {
          return await run({ report: (x) => host.tell('progress', { id, title: x.message ? `${o.title} ${x.message}` : o.title }) });
        } finally {
          host.tell('progress', { id, done: true });
        }
      },
      createOutputChannel: () => ({
        append: (t: string) => host.tell('output', { text: t }), appendLine: (t: string) => host.tell('output', { text: t + '\n' }),
        clear: () => host.tell('output', { clear: true }), show: () => host.tell('output', { show: true }), dispose() {},
      }),
      createStatusBarItem: () => ({ text: '', tooltip: '', command: '', show() {}, hide() {}, dispose() {} }),
      showSaveDialog: async (o: any) => {
        const r = await dialog.showSaveDialog(host.win(), { defaultPath: o.defaultUri?.fsPath, filters: filters(o.filters) });
        return r.canceled || !r.filePath ? undefined : Uri.file(r.filePath);
      },
      showOpenDialog: async (o: any) => {
        const r = await dialog.showOpenDialog(host.win(), { defaultPath: o.defaultUri?.fsPath, buttonLabel: o.openLabel, filters: filters(o.filters), properties: [o.canSelectFolders ? 'openDirectory' : 'openFile', ...(o.canSelectMany ? ['multiSelections' as const] : [])] });
        return r.canceled ? undefined : r.filePaths.map(Uri.file);
      },
      showTextDocument: async (d: any) => void host.tell('showCode', { file: path.basename((d.uri ?? d).fsPath ?? '') }),
      createWebviewPanel: (type: string, title: string) => {
        const view: { hear?: (m: any) => void; gone?: () => void; html: string; title: string } = { html: '', title };
        views.set(type, view);
        return {
          reveal: () => host.tell('reveal', { view: type }),
          dispose: () => (views.delete(type), host.tell('viewClosed', { view: type }), view.gone?.()),
          onDidDispose: (f: () => void) => (view.gone = f),
          webview: {
            cspSource: 'blocs:',
            asWebviewUri: (u: Uri) => 'blocs://app/ext/' + path.relative(extensionPath, u.fsPath).split(path.sep).join('/'),
            get html() { return view.html; },
            set html(h: string) { view.html = h; host.tell('view', { view: type, html: h }); },
            postMessage: async (m: unknown) => (alive && host.tell('toView', { view: type, msg: m }), true),
            onDidReceiveMessage: (f: (m: any) => void) => (view.hear = f),
          },
        };
      },
    },
    workspace: {
      get workspaceFolders() { const f = alive ? host.folder() : undefined; return f ? [{ uri: Uri.file(f), name: path.basename(f) }] : undefined; },
      getConfiguration: () => ({ get: (name: string, dflt?: unknown) => (name === 'cliPath' ? host.cliPath() : host.setting(name)) ?? dflt }),
      openTextDocument: async (u: any) => (u instanceof Uri ? { uri: u, lineCount: fs.readFileSync(u.fsPath, 'utf8').split('\n').length, save: async () => true } : { uri: Uri.file(''), lineCount: 0, save: async () => true }),
      applyEdit: async (e: WorkspaceEdit) => {
        for (const [u, text] of e.edits) fs.writeFileSync(u.fsPath, text), host.tell('fileChanged', { file: path.basename(u.fsPath) });
        return true;
      },
    },
  };
  return {
    api,
    context: { subscriptions: subs, globalState: store, extensionPath, extensionUri: Uri.file(extensionPath), globalStorageUri: Uri.file(storageDir) },
    heard: (v, m) => views.get(v)?.hear?.(m),
    closed: (v) => { const x = views.get(v); views.delete(v); x?.gone?.(); },
    dispose() {
      for (const v of [...views.values()]) v.gone?.();
      views.clear();
      subs.forEach((s) => s.dispose());
      alive = false;
    },
  };
}
const filters = (f?: Record<string, string[]>) => Object.entries(f ?? {}).map(([name, extensions]) => ({ name, extensions }));

/** What the extension remembers, in one file. Written aside then renamed: a power cut never leaves half a file. */
export class Memento {
  private data: Record<string, unknown> = {};
  private timer: NodeJS.Timeout | undefined;
  constructor(private file: string) {
    try {
      this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      if (fs.existsSync(file)) fs.copyFileSync(file, file + '.abime'); // unreadable: kept aside, not lost
    }
  }
  all() { return this.data; }
  get<T>(key: string, dflt?: T): T | undefined { return (this.data[key] as T) ?? dflt; }
  async update(key: string, value: unknown) {
    if (value === undefined) delete this.data[key];
    else this.data[key] = value;
    this.timer ??= setTimeout(() => this.flush(), 300);
  }
  flush() {
    clearTimeout(this.timer);
    this.timer = undefined;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.data));
    fs.renameSync(this.file + '.tmp', this.file);
  }
}
