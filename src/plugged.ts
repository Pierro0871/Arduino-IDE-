/* The boards plugged in, told as soon as one comes or goes (« arduino-cli board list --watch »). */
import { spawn, type ChildProcess } from 'child_process';
import { Port, parsePorts } from './uploadHelp';

/** Cuts a stream of JSON objects written one after the other. Gives the objects, and the text not finished yet. */
export function jsonStream(text: string): { items: any[]; rest: string } {
  const items: any[] = [];
  let depth = 0, from = -1, quote = false, last = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === '"') quote = false;
    } else if (c === '"') quote = true;
    else if (c === '{') { if (!depth++) from = i; }
    else if (c === '}' && depth && !--depth) {
      try {
        items.push(JSON.parse(text.slice(from, i + 1)));
      } catch {
        /* not one of ours */
      }
      last = i + 1;
    }
  }
  return { items, rest: text.slice(last) };
}

/** Follows the boards until the function given back is called. `added`: the one just plugged in (a real USB one, not those already there at the start). */
export function watchPorts(cli: string, config: string[], tell: (ports: Port[], added?: Port) => void): () => void {
  const now = new Map<string, Port>(), begun = Date.now();
  let p: ChildProcess | undefined, over = false, again: NodeJS.Timeout | undefined;
  const go = () => {
    let rest = '';
    now.clear();
    p = spawn(cli, ['board', 'list', '--watch', '--json', ...config], { windowsHide: true });
    p.on('error', () => {});
    p.stderr!.resume();
    p.stdout!.setEncoding('utf8').on('data', (d: string) => {
      const r = jsonStream(rest + d);
      rest = r.rest;
      for (const e of r.items) {
        const kind = e.eventType ?? e.event_type ?? e.type, port = parsePorts(JSON.stringify([e]))[0];
        if (!port?.address || (e.port?.protocol && e.port.protocol !== 'serial')) continue;
        if (kind === 'remove') now.delete(port.address);
        else now.set(port.address, port);
        tell([...now.values()], kind !== 'remove' && port.vid && Date.now() - begun > 6000 ? port : undefined);
      }
    });
    p.on('close', () => !over && (again = setTimeout(go, 15000)));
  };
  go();
  return () => ((over = true), clearTimeout(again), p?.kill());
}

/** The chip named by esptool. */
export function chipOf(text: string): string | undefined {
  const m = /(?:Chip is|Chip type:|Detecting chip type\.*)\s*(ESP(?:32|8266)(?:-?(?:S3|C3))?)(?![-\w]*(?:S2|C6|H2|P4))/i.exec(text)?.[1];
  return m?.toLowerCase().replace('-', '');
}
