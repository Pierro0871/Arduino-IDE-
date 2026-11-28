import { Circuit, Issue, SimMap, partLabel, pinName, programPinsFromCode } from './circuit';
import type { Sample } from './challenges';

/* "Why doesn't it work?": reads the checks of the circuit and what the simulation showed,
 * and explains in plain words what to look at. */

export interface DiagCtx {
  circuit: Circuit;
  sim: SimMap;
  issues: Issue[];
  code: string;
  running: boolean;
  rec: Sample[];
  serial: string;
  compileError: string;
}

export function diagnose(c: DiagCtx): string[] {
  const out: string[] = [];
  if (c.compileError) {
    out.push('Le programme ne compile pas : ' + c.compileError.trim().split('\n')[0].slice(0, 200));
    return out;
  }
  if (!c.running && !c.rec.length) out.push('La simulation n’a pas encore tourné : lance-la (▶ Simuler) pour que je regarde ce qui se passe.');
  for (const i of c.issues) if (i.level === 'error' || i.level === 'warn') out.push(i.text);

  const ran = c.rec.length > 20;
  if (ran) {
    const label = (id: string) => {
      const p = c.circuit.parts.find((x) => x.id === id);
      return p ? partLabel(c.circuit, p) : id;
    };
    for (const l of c.sim.leds) {
      if (l.pin !== null && c.rec.every((s) => !s.leds[l.id])) {
        out.push(`${label(l.id)} ne s’allume jamais : le programme met-il la broche ${pinName(l.pin)} à HAUT (HIGH) ?`);
      }
    }
    const pins = programPinsFromCode(c.code);
    if (pins.tone.size && c.sim.buzzers.length && c.rec.every((s) => !s.buzz)) {
      out.push('Le programme joue un son mais le buzzer reste silencieux : vérifie qu’il est branché sur la broche du programme et sur le GND.');
    }
    if (/Serial\.print/.test(c.code) && !c.serial.trim()) {
      out.push('Le moniteur série reste vide : vérifie que Serial.begin(9600) est dans « au démarrage », et que le programme n’est pas bloqué avant d’écrire.');
    }
    if (c.sim.lcds.length && c.rec.every((s) => !s.screenText.trim())) {
      out.push('L’écran LCD reste vide : vérifie SDA sur A4, SCL sur A5 et l’alimentation 5 V. Vérifie aussi l’adresse 0x27 (0x3F sur certains modules).');
    }
  }
  if (!out.length && ran) out.push('Je ne vois pas de problème évident. Dis-moi ce que tu attends et ce qui se passe, et on regarde ensemble.');
  return out;
}
