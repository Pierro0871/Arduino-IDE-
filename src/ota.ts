/* Sending by Wi-Fi with the tool of the ESP packages (espota): the same words in the extension and in the app. */
export const otaArgs = (address: string, port: number, password: string, file: string) => ['-r', '-i', address, '-p', String(port), '--auth=' + password, '-f', file];
/** One point for each 10 seconds without an answer: no need to wait for the 10 tries. */
export const OTA_SILENT = /Sending invitation[^\n]*\.{3}/;
export const otaWhy = (all: string, has = 'accepte l’envoi par Wi-Fi') =>
  /Authenticating[^\n]*FAIL|authentication failed/i.test(all) ? 'La carte a refusé le mot de passe : il doit être celui du programme qui tourne déjà dans la carte.'
    : /Sending invitation[^\n]*\.{3}|no response|timed? ?out|unreachable|not (?:found|responding)/i.test(all) ? `La carte ne répond pas : vérifie l’adresse, que l’ordinateur est sur le même Wi-Fi, et que le programme de la carte ${has}.`
      : 'L’envoi a échoué. Le détail est dans la fenêtre « Arduino IDE ++ » (Affichage › Sortie).';
