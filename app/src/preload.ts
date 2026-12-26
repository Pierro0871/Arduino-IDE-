import { contextBridge, ipcRenderer, webUtils } from 'electron';

contextBridge.exposeInMainWorld('studio', {
  call: (name: string, ...args: unknown[]) => ipcRenderer.invoke('call', name, args),
  on: (f: (kind: string, data: any) => void) => void ipcRenderer.on('tell', (_e, kind, data) => f(kind, data)),
  pathOf: (f: File) => webUtils.getPathForFile(f),
});
