/* « Signaler un problème » : the facts that help, without the user's own folder names. */
export interface ReportInfo {
  version: string;
  ide: string;
  system: string;
  cli: boolean;
  ports: string[];
  log: string; // last lines of the update log
  home: string; // the user's folder, replaced by ~
}

export function reportBody(i: ReportInfo): string {
  const text = [
    '## Ce qui se passe', '', '(décris le problème)', '',
    '## Ce que j’ai fait avant', '', '1. ', '',
    '## Informations', '',
    `- Arduino IDE ++ : ${i.version}`,
    `- Arduino IDE : ${i.ide}`,
    `- Système : ${i.system}`,
    `- arduino-cli : ${i.cli ? 'trouvé' : 'introuvable'}`,
    `- Cartes branchées : ${i.ports.length ? i.ports.join(', ') : 'aucune'}`,
    ...(i.log.trim() ? ['', 'Journal des mises à jour :', '```', i.log.trim(), '```'] : []),
  ].join('\n');
  return i.home ? text.split(i.home).join('~') : text;
}
