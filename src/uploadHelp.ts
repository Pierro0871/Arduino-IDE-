/* Help to connect a board: the boards seen by arduino-cli, and upload errors explained in plain words. */

export interface Port {
  address: string; // COM3, /dev/ttyUSB0…
  name: string; // « Arduino Uno », or the kind of port when the board is not recognised
  fqbn?: string; // arduino:avr:uno… when arduino-cli recognises the board
  vid?: string; // the maker of its USB chip: 303a, 10c4, 1a86…
  pid?: string;
  serial?: string; // of its USB chip
  chip?: string; // esp32c3… read on the board, now or before
  sure?: boolean; // this very board was recognised, by its serial number
}

/** The output of « arduino-cli board list --format json » (old and new formats). */
export function parsePorts(stdout: string): Port[] {
  const data = JSON.parse(stdout);
  return (Array.isArray(data) ? data : data.detected_ports ?? []).map((d: any) => {
    const port = d.port ?? d;
    const all = d.matching_boards ?? d.boards ?? [], hex = (x?: string) => String(x ?? '').replace(/^0x/i, '').toLowerCase(), vid = hex(port.properties?.vid), pid = hex(port.properties?.pid);
    // every ESP32 with its own USB has the same numbers: the first name of the list means nothing
    const vague = vid === '303a' && (all.length > 1 || /esp32_family/.test(all[0]?.fqbn ?? '')), board = vague ? undefined : all[0], serial = String(port.properties?.serialNumber ?? '');
    return { address: port.address, name: board?.name ?? port.protocol_label ?? '', ...(board?.fqbn ? { fqbn: board.fqbn } : {}), ...(vid ? { vid } : {}), ...(pid ? { pid } : {}), ...(serial ? { serial } : {}) };
  });
}

/** What the help can do for the user: try again, install a library, open the boards manager. */
export type FixAction = 'retry' | 'installLib' | 'boards';
export interface Fix { text: string; action?: FixAction; lib?: string }
/** Official libraries: the header the code includes → the name to install. */
export const LIB_OF_HEADER: Record<string, string> = {
  LiquidCrystal_I2C: 'LiquidCrystal I2C', Adafruit_SSD1306: 'Adafruit SSD1306', Adafruit_GFX: 'Adafruit GFX Library', Adafruit_ILI9341: 'Adafruit ILI9341',
  IRremote: 'IRremote', DFRobotDFPlayerMini: 'DFRobotDFPlayerMini', Servo: 'Servo', Adafruit_NeoPixel: 'Adafruit NeoPixel', DHT: 'DHT sensor library',
  RTClib: 'RTClib', TM1637Display: 'TM1637', Keypad: 'Keypad', SD: 'SD', Stepper: 'Stepper', LiquidCrystal: 'LiquidCrystal', Adafruit_BusIO_Register: 'Adafruit BusIO',
};
const ACTION: Record<number, FixAction> = {};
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
    'Le support de cette carte n’est pas installé. Dans l’Arduino IDE : Outils > Carte > Gestionnaire de cartes, puis installe-le. Pour un ESP8266, ajoute d’abord cette adresse dans Fichier > Préférences > URL de gestionnaire de cartes : http://arduino.esp8266.com/stable/package_esp8266com_index.json'],
  [/failed to connect to esp(32|8266)[\w-]*|timed out waiting for packet header|wrong boot mode/i,
    'La carte ESP ne s’est pas mise en mode téléversement. Réessaie en maintenant le bouton BOOT (ou FLASH) de la carte enfoncé quand « Connecting… » s’affiche.'],
  [/couldn't find a board on the selected port|no upload port provided/i,
    'Aucune carte sur le port choisi. Vérifie le port (Outils > Port). Pour un Leonardo ou un Micro, appuie deux fois vite sur RESET juste avant de téléverser.'],
  [/was not declared in this scope|expected .* before|stray '\\\d+' in program/i,
    'Il y a une erreur dans le code C++, souvent dans un bloc « code » tapé à la main. Regarde la ligne indiquée en rouge dans la fenêtre du bas.'],
];
// what the button of each rule does (same order as RULES)
[undefined, undefined, 'retry', 'retry', undefined, 'retry', undefined, 'boards', 'retry', 'retry', undefined].forEach((a, i) => a && (ACTION[i] = a as FixAction));

/** A plain explanation of an upload error, or null when it is not a known one. */
export function explainUpload(text: string): string | null {
  return explainFix(text)?.text ?? null;
}
/** The explanation, and what a button can do to fix it. */
export function explainFix(text: string): Fix | null {
  // any missing header: the library to install, when known
  const missing = /([\w.]+)\.h(?:pp)?: No such file or directory/i.exec(text);
  if (missing) {
    const lib = LIB_OF_HEADER[missing[1]];
    if (lib) return { text: `Il manque la bibliothèque « ${lib} » utilisée par le code. Clique sur « Installer » : c’est fait en quelques secondes.`, action: 'installLib', lib };
    if (!/LiquidCrystal_I2C|Adafruit|IRremote|DFRobot/.test(missing[1]))
      return { text: `Il manque le fichier « ${missing[1]}.h » : c’est une bibliothèque à installer. Ouvre « Bibliothèques Arduino » et cherche « ${missing[1]} ».` };
  }
  const i = RULES.findIndex(([re]) => re.test(text));
  return i < 0 ? null : { text: RULES[i][1], action: ACTION[i] };
}
