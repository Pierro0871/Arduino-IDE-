/* Updates from the GitHub releases of the project: the newest blocs-arduino-X.Y.Z.vsix. */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const https = require('https') as typeof import('https');

export const REPO = 'Pierro0871/Arduino-IDE-';

/** true when version a (« 1.20.0 ») is after version b. */
export function isNewer(a: string, b: string): boolean {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  return false;
}

/** The .vsix of a release, found by its name (blocs-arduino-1.20.0.vsix), or null. */
export function pickVsix(release: any): { url: string; name: string; version: string } | null {
  for (const a of release?.assets ?? []) {
    const m = /^blocs-arduino-(\d+\.\d+\.\d+)\.vsix$/.exec(String(a?.name));
    if (m && /^https:\/\//.test(String(a.browser_download_url))) return { url: a.browser_download_url, name: a.name, version: m[1] };
  }
  return null;
}

/** Downloads a file over https only, following a few redirections (GitHub sends the files from another host). */
export function fetchBuffer(url: string, limit: number, redirects = 5): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (!/^https:\/\//.test(url)) return reject(new Error('adresse non sécurisée'));
    const req = https.get(url, { timeout: 20000, headers: { 'User-Agent': 'BlocsArduino', Accept: 'application/vnd.github+json, application/octet-stream' } }, (res) => {
      const to = res.headers.location;
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && to) {
        res.resume();
        if (redirects <= 0) return reject(new Error('trop de redirections'));
        return resolve(fetchBuffer(new URL(to, url).toString(), limit, redirects - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(res.statusCode === 404 ? 'aucune version publiée' : `le serveur répond ${res.statusCode}`));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (c: Buffer) => {
        size += c.length;
        if (size > limit) req.destroy(new Error('fichier trop gros'));
        else chunks.push(c);
      });
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('timeout', () => req.destroy(new Error('délai dépassé')));
    req.on('error', reject);
  });
}
