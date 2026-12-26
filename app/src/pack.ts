/* « Projet complet en un fichier »: a .blocs file that also holds the C++ files, the board with its options and the versions of the libraries. */
export interface Lib { name: string; version: string; files?: Record<string, string> } // files (base64): a library that nobody can download
export interface Studio { files: Record<string, string>; main: string; fqbn?: string; core?: { id: string; version: string; urls: string[] }; libs: Lib[] }

const FILE = /^[\w][\w .()+-]*\.(ino|h|hpp|c|cpp|S|txt|md|csv|yaml|json)$/i;
export const OTA_FILE = 'envoi_wifi.cpp';
/** The Wi-Fi name and the passwords stay on this computer. */
export const noSecrets = (name: string, text: string) => (name === OTA_FILE ? text.replace(/^(#define ENVOI_(?:RESEAU|CLE|MOT_DE_PASSE) ).*$/gm, '$1""') : text);
export function makePack(project: any, studio: Studio): string {
  const files = Object.fromEntries(Object.entries(studio.files).map(([n, t]) => [n, noSecrets(n, t)]));
  return JSON.stringify({ ...(project ?? { version: 1, workspace: {}, circuit: {} }), studio: { ...studio, files } });
}
/** Checked: this file may come from anyone. */
export function readPack(project: any): Studio | undefined {
  const s = project?.studio;
  if (!s || typeof s.files !== 'object' || !s.files) return undefined;
  const files: Record<string, string> = {};
  for (const [n, t] of Object.entries(s.files)) if (typeof t === 'string' && n.length < 80 && FILE.test(n) && n !== 'blocs.json') files[n] = t;
  if (typeof s.main !== 'string' || !(s.main in files)) return undefined;
  const ver = (v: unknown): v is string => typeof v === 'string' && /^[\w.+-]{1,40}$/.test(v);
  const libs = (Array.isArray(s.libs) ? s.libs : []).slice(0, 60).filter((l: any) => typeof l?.name === 'string' && /^[A-Za-z0-9][\w .+()&-]{0,80}$/.test(l.name)).map((l: any): Lib => ({
    name: l.name, version: ver(l.version) ? l.version : '',
    ...(l.files && typeof l.files === 'object' ? { files: Object.fromEntries(Object.entries(l.files).filter(([n, t]) => typeof t === 'string' && safePath(n))) as Record<string, string> } : {}),
  }));
  const core = s.core && /^[\w.-]+:[\w.-]+$/.test(s.core.id) && ver(s.core.version) ? { id: s.core.id, version: s.core.version, urls: (Array.isArray(s.core.urls) ? s.core.urls : []).filter((u: any) => typeof u === 'string' && /^https:\/\/\S+$/.test(u)).slice(0, 5) } : undefined;
  return { files, main: s.main, libs, core, fqbn: typeof s.fqbn === 'string' && /^[\w.-]+:[\w.-]+:[\w.-]+(:[\w.=,-]+)?$/.test(s.fqbn) ? s.fqbn : undefined };
}
/** A path inside the folder of a library, never outside. */
export const safePath = (n: string) => n.length < 200 && !/^[\\/]|\\|:|(^|\/)\.\.(\/|$)|[\x00-\x1f]/.test(n);
/** What is missing here to compile the project as on the other computer. */
export function missing(s: Studio, core: string | undefined, libs: Map<string, string>): { core?: string; libs: Lib[]; other: { name: string; here: string; there: string }[] } {
  return {
    core: s.core && !core ? s.core.id : undefined,
    libs: s.libs.filter((l) => !libs.has(l.name)),
    other: s.libs.filter((l) => l.version && libs.has(l.name) && libs.get(l.name) !== l.version).map((l) => ({ name: l.name, here: libs.get(l.name)!, there: l.version })),
  };
}
