/* Arduino libraries through arduino-cli: what is installed, what can be updated, what can be found. */
import * as fs from 'fs';
import * as path from 'path';

export interface Lib {
  name: string;
  version: string;
  latest?: string; // a newer version exists
  dir?: string;
  user: boolean; // installed by the user (the IDE's own libraries cannot be removed)
  size?: number; // bytes on disk
  held?: boolean; // its version was chosen: left out of « update all »
}

const entries = (data: any) => (Array.isArray(data) ? data : data?.installed_libraries ?? []);

/** « lib list --format json » (old and new formats). */
export function parseLibList(stdout: string): Lib[] {
  return entries(JSON.parse(stdout || '[]')).map((e: any) => {
    const l = e.library ?? e;
    return { name: String(l.name), version: String(l.version ?? ''), dir: l.install_dir, user: (l.location ?? 'user') === 'user' };
  });
}

/** « lib list --updatable --format json »: name → newest version. */
export function parseUpdatable(stdout: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const e of entries(JSON.parse(stdout || '[]'))) {
    const v = e.release?.version;
    if (e.library?.name && v) out.set(String(e.library.name), String(v));
  }
  return out;
}

/** « lib search … --format json »: the first results with their newest version. */
export function parseSearch(stdout: string, max = 30): { name: string; latest: string; sentence: string }[] {
  const data = JSON.parse(stdout || '{}');
  return (data.libraries ?? []).slice(0, max).map((l: any) => {
    const latest = l.latest?.version ?? l.latest_version ?? Object.keys(l.releases ?? {}).pop() ?? '';
    const sentence = l.latest?.sentence ?? l.releases?.[latest]?.sentence ?? '';
    return { name: String(l.name), latest: String(latest), sentence: String(sentence) };
  });
}

/** « lib search <name> --format json »: every version of this library, the newest first. */
export function parseVersions(stdout: string, name: string): string[] {
  const l = (JSON.parse(stdout || '{}').libraries ?? []).find((x: any) => x.name === name);
  const all: string[] = [...new Set<string>([...(l?.available_versions ?? []), ...Object.keys(l?.releases ?? {})].map(String))].filter(safeVersion);
  return all.sort((a, b) => newer(b, a));
}
/** Compares two versions number by number; a test version (« 2.0.0-beta ») comes before its final one. */
export function newer(a: string, b: string): number {
  const cut = (v: string) => v.split('+')[0].split('-'), [x, xt] = cut(a), [y, yt] = cut(b), m = x.split('.').map(Number), n = y.split('.').map(Number);
  for (let i = 0; i < Math.max(m.length, n.length); i++) if ((m[i] || 0) !== (n[i] || 0)) return (m[i] || 0) - (n[i] || 0);
  return xt === yt ? 0 : !xt ? 1 : !yt ? -1 : xt < yt ? -1 : 1;
}
export const safeVersion = (v: unknown): v is string => typeof v === 'string' && /^\d[\w.+-]{0,39}$/.test(v);

/** A library name is passed to arduino-cli as one argument: never something that looks like an option. */
export const safeLibName = (s: unknown): s is string =>
  typeof s === 'string' && s.length > 0 && s.length < 100 && !s.startsWith('-') && /^[\w .+\-()]+$/.test(s);

/** Size of a folder in bytes (links are not followed). */
export function dirSize(dir: string): number {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += dirSize(p);
    else if (e.isFile()) total += fs.statSync(p).size;
  }
  return total;
}
