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
