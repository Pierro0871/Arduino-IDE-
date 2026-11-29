import type { CPart, PartType } from './circuit';

/* Libraries to install in the Arduino IDE for each part, with a short example of their own API.
 * The code made by the blocks does not use them (it has its own drivers): these help when the
 * student writes the program with the library. */

export interface LibInfo {
  lib: string; // name in the Library Manager
  builtin?: boolean; // shipped with the Arduino IDE: nothing to install
  include: string; // #include line(s)
  example: string; // usage with the library's own functions
  note?: string; // wiring or setup warning
}

export const LIBRARIES: Partial<Record<PartType, LibInfo>> = {
  sd: {
    lib: 'SD', builtin: true, include: '#include <SPI.h>\n#include <SD.h>',
    example: 'void setup() {\n  SD.begin(4);  // broche CS\n  File f = SD.open("NOTES.TXT", FILE_WRITE);\n  f.println("Bonjour");\n  f.close();\n}',
    note: 'La carte doit être formatée en FAT16 ou FAT32. Noms de fichiers courts : 8 lettres, un point, 3 lettres.',
  },
  tft: {
    lib: 'Adafruit ILI9341', include: '#include <Adafruit_GFX.h>\n#include <Adafruit_ILI9341.h>',
    example: 'Adafruit_ILI9341 ecran(10, 9, 8);  // CS, D/C, RST\n\nvoid setup() {\n  ecran.begin();\n  ecran.fillScreen(ILI9341_BLACK);\n  ecran.setTextSize(3);\n  ecran.print("Bonjour");\n}',
  },
  ir: {
    lib: 'IRremote', include: '#include <IRremote.hpp>',
    example: 'void setup() {\n  IrReceiver.begin(2);  // broche DAT\n}\n\nvoid loop() {\n  if (IrReceiver.decode()) {\n    Serial.println(IrReceiver.decodedIRData.command);\n    IrReceiver.resume();\n  }\n}',
  },
  dfplayer: {
    lib: 'DFRobotDFPlayerMini', include: '#include <SoftwareSerial.h>\n#include <DFRobotDFPlayerMini.h>',
    example: 'SoftwareSerial liaison(10, 11);  // RX, TX\nDFRobotDFPlayerMini lecteur;\n\nvoid setup() {\n  liaison.begin(9600);\n  lecteur.begin(liaison);\n  lecteur.volume(20);\n  lecteur.play(1);\n}',
  },
  servo: {
    lib: 'Servo', builtin: true, include: '#include <Servo.h>',
    example: 'Servo bras;\n\nvoid setup() {\n  bras.attach(9);  // broche du signal\n}\n\nvoid loop() {\n  bras.write(90);  // angle de 0 à 180\n}',
  },
  stepper: {
    lib: 'Stepper', builtin: true, include: '#include <Stepper.h>',
    example: '// 2048 pas par tour ; ordre des broches : IN1, IN3, IN2, IN4\nStepper moteur(2048, 2, 4, 3, 5);\n\nvoid setup() {\n  moteur.setSpeed(10);  // tours par minute\n}\n\nvoid loop() {\n  moteur.step(512);     // un quart de tour\n  delay(1000);\n}',
    note: 'L’ordre des broches dépend du câblage de la carte ULN2003 : si le moteur vibre au lieu de tourner, échange les broches.',
  },
  lcd: {
    lib: 'LiquidCrystal I2C (Frank de Brabander)', include: '#include <LiquidCrystal_I2C.h>',
    example: 'LiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  lcd.init();\n  lcd.backlight();\n  lcd.print("Bonjour");\n}',
    note: 'L’adresse 0x27 est la plus courante. Si rien ne s’affiche, essaie 0x3F.',
  },
  oled: {
    lib: 'Adafruit SSD1306 et Adafruit GFX', include: '#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>',
    example: 'Adafruit_SSD1306 ecran(128, 64, &Wire, -1);\n\nvoid setup() {\n  ecran.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  ecran.clearDisplay();\n  ecran.setTextColor(SSD1306_WHITE);\n  ecran.setCursor(0, 0);\n  ecran.println("Bonjour");\n  ecran.display();  // envoie l’image à l’écran\n}',
    note: 'Il faut installer les deux bibliothèques (GFX et SSD1306).',
  },
  strip: {
    lib: 'Adafruit NeoPixel', include: '#include <Adafruit_NeoPixel.h>',
    example: 'Adafruit_NeoPixel ruban(8, 12, NEO_GRB + NEO_KHZ800);  // 8 LEDs sur la broche 12\n\nvoid setup() {\n  ruban.begin();\n  ruban.setPixelColor(0, ruban.Color(255, 0, 0));  // LED 0 en rouge\n  ruban.show();\n}',
  },
  dht: {
    lib: 'DHT sensor library (Adafruit)', include: '#include <DHT.h>',
    example: 'DHT dht(9, DHT22);\n\nvoid setup() {\n  dht.begin();\n}\n\nvoid loop() {\n  float t = dht.readTemperature();\n  float h = dht.readHumidity();\n}',
    note: 'L’IDE peut aussi demander « Adafruit Unified Sensor » : accepte.',
  },
  rtc: {
    lib: 'RTClib (Adafruit)', include: '#include <RTClib.h>',
    example: 'RTC_DS1307 rtc;\n\nvoid setup() {\n  rtc.begin();\n}\n\nvoid loop() {\n  DateTime t = rtc.now();\n  // t.hour(), t.minute(), t.second()\n}',
    note: 'Le DS1307 a besoin d’une pile pour garder l’heure, et il faut le régler une fois.',
  },
  keypad: {
    lib: 'Keypad (Mark Stanley, Alexander Brevig)', include: '#include <Keypad.h>',
    example: 'const byte LIGNES = 4, COLONNES = 4;\nchar touches[LIGNES][COLONNES] = {\n  {\'1\', \'2\', \'3\', \'A\'},\n  {\'4\', \'5\', \'6\', \'B\'},\n  {\'7\', \'8\', \'9\', \'C\'},\n  {\'*\', \'0\', \'#\', \'D\'}\n};\nbyte brochesLignes[LIGNES] = {9, 8, 7, 6};\nbyte brochesColonnes[COLONNES] = {5, 4, 3, 2};\nKeypad clavier = Keypad(makeKeymap(touches), brochesLignes, brochesColonnes, LIGNES, COLONNES);\n\nvoid loop() {\n  char k = clavier.getKey();\n  if (k) Serial.println(k);\n}',
    note: 'Adapte les numéros de broches à ton montage.',
  },
};

export interface LibNeed {
  lib: string;
  info: LibInfo;
  parts: string[];
}

/** The libraries a circuit needs, one entry per library, listing the parts that use it. */
export function libraryNeeds(parts: CPart[], label: (p: CPart) => string): LibNeed[] {
  const map = new Map<string, LibNeed>();
  for (const p of parts) {
    const info = LIBRARIES[p.type];
    if (!info) continue;
    if (!map.has(info.lib)) map.set(info.lib, { lib: info.lib, info, parts: [] });
    map.get(info.lib)!.parts.push(label(p));
  }
  return [...map.values()];
}
