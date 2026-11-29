/* Help to connect a board: the boards seen by arduino-cli, and upload errors explained in plain words. */

export interface Port {
  address: string; // COM3, /dev/ttyUSB0…
  name: string; // « Arduino Uno », or the kind of port when the board is not recognised
  fqbn?: string; // arduino:avr:uno… when arduino-cli recognises the board
}

/** The output of « arduino-cli board list --format json » (old and new formats). */
export function parsePorts(stdout: string): Port[] {
  const data = JSON.parse(stdout);
  return (Array.isArray(data) ? data : data.detected_ports ?? []).map((d: any) => {
    const port = d.port ?? d;
    const board = (d.matching_boards ?? d.boards ?? [])[0];
    return { address: port.address, name: board?.name ?? port.protocol_label ?? '', ...(board?.fqbn ? { fqbn: board.fqbn } : {}) };
  });
}

const RULES: [RegExp, string][] = [
  // first: on a PC, COM1 is the computer's own serial port, not the Arduino (then « not in sync » follows)
  [/port\s+"?COM1"?\b|\bCOM1\s+for programmer/i,
    'Le port choisi est COM1 : c’est en général le port série de l’ordinateur, pas l’Arduino. Débranche la carte, regarde Outils > Port, rebranche-la et choisis le port qui vient d’apparaître.'],
  [/\{build\.mcu\}|\{build\.[\w.]+\}|esp32_family/i,
    'Le modèle de carte choisi est générique (par exemple « ESP32 Family Device ») : il ne dit pas quelle puce utiliser. Dans Outils > Carte, choisis le vrai modèle, par exemple « ESP32 Dev Module » pour une carte ESP32 classique (DevKit, WROOM).'],
  [/not in sync|stk500_recv|stk500_getsync|programmer is not responding/i,
    'La carte ne répond pas au téléversement. Vérifie le modèle choisi (Uno, Nano, Mega). Pour un Nano, essaie « ATmega328P (Old Bootloader) » dans Outils > Processeur. Débranche aussi ce qui est relié aux broches 0 et 1.'],
  [/access is denied|resource busy|permission denied|can't open device|could not open port|ser_open/i,
    'Le port USB est occupé ou interdit. Ferme le moniteur série ou l’autre logiciel qui utilise la carte, puis réessaie. Sous Linux, ajoute ton compte au groupe « dialout ».'],
  [/(LiquidCrystal_I2C|Adafruit_SSD1306|Adafruit_GFX|Adafruit_ILI9341|IRremote|DFRobotDFPlayerMini)\w*\.h(pp)?: No such file/i,
    'Il manque une bibliothèque officielle utilisée par le code. Ouvre « Bibliothèques Arduino », cherche son nom (LiquidCrystal I2C, Adafruit SSD1306 et Adafruit GFX…) et installe-la, ou décoche « code avec la bibliothèque officielle » sur l’écran.'],
  [/no such file or directory.*(tty|com)|port .* not found|no device found/i,
    'La carte n’est plus sur ce port : elle a été débranchée ou a changé de port. Rebranche-la et réessaie.'],
  [/sketch too big|text section exceeds|program size .* exceeds/i,
    'Le programme est trop gros pour la mémoire de la carte. Enlève des textes ou des dessins, ou prends une carte plus grande (Mega).'],
  [/platform .* (not found|is not installed)|unknown fqbn|invalid fqbn/i,
    'Le support de cette carte n’est pas installé. Dans l’Arduino IDE : Outils > Carte > Gestionnaire de cartes, puis installe-le.'],
];

/** A plain explanation of an upload error, or null when it is not a known one. */
export function explainUpload(text: string): string | null {
  return RULES.find(([re]) => re.test(text))?.[1] ?? null;
}
