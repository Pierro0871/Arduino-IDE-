import type { PartType } from './circuit';

/* Component cards: role, working voltage and typical current, and a search for the datasheet.
 * Values are typical figures from common datasheets: check the exact model you bought. */

export interface Fiche {
  nom: string;
  role: string;
  tension: string;
  courant: string;
  datasheet: string; // search words for the manufacturer's datasheet
}

export const FICHES: Partial<Record<PartType, Fiche>> = {
  led: { nom: 'LED 5 mm', role: 'Une lumière. Elle ne se branche jamais sans résistance.', tension: 'environ 2 V (rouge) à 3,2 V (bleue)', courant: '10 à 20 mA maximum', datasheet: 'LED 5mm datasheet' },
  rgb: { nom: 'LED RGB 5 mm', role: 'Trois LEDs (rouge, vert, bleu) dans un même boîtier.', tension: '2 à 3,2 V par couleur', courant: '20 mA maximum par couleur', datasheet: 'RGB LED common cathode datasheet' },
  resistor: { nom: 'Résistance', role: 'Limite le courant. 220 Ω pour une LED sur 5 V.', tension: '—', courant: 'dépend de la valeur (U = R × I)', datasheet: 'resistor color code' },
  button: { nom: 'Bouton poussoir 6×6 mm', role: 'Ferme le circuit quand on appuie.', tension: 'logique 5 V ou 3,3 V', courant: 'négligeable', datasheet: 'tactile push button 6x6 datasheet' },
  buzzer: { nom: 'Buzzer passif', role: 'Produit un son quand on lui envoie une fréquence.', tension: '3 à 5 V', courant: 'environ 30 mA', datasheet: 'passive buzzer 5V datasheet' },
  pot: { nom: 'Potentiomètre 10 kΩ', role: 'Une résistance réglable : donne une tension de 0 à 5 V.', tension: '5 V maximum', courant: 'quelques µA', datasheet: 'potentiometer 10k linear datasheet' },
  display: { nom: 'Afficheur 7 segments 2 chiffres', role: 'Deux chiffres, pilotés par deux registres 74HC595.', tension: '5 V', courant: 'environ 60 mA allumé', datasheet: '74HC595 datasheet' },
  tm1637: { nom: 'Afficheur TM1637', role: 'Des chiffres commandés par deux fils : CLK et DIO.', tension: '3,3 à 5 V', courant: 'environ 80 mA tout allumé', datasheet: 'TM1637 datasheet' },
  servo: { nom: 'Servomoteur SG90', role: 'Tourne à un angle précis, de 0 à 180°.', tension: '4,8 à 6 V', courant: '100 à 250 mA en mouvement, 650 mA bloqué', datasheet: 'SG90 servo datasheet' },
  ultrasonic: { nom: 'Capteur ultrason HC-SR04', role: 'Mesure une distance de 2 à 400 cm avec un écho.', tension: '5 V', courant: 'environ 15 mA', datasheet: 'HC-SR04 datasheet' },
  lcd: { nom: 'Écran LCD 16×2 avec module I2C', role: 'Deux lignes de 16 lettres, branché sur 4 fils (SDA, SCL, VCC, GND).', tension: '5 V', courant: 'environ 20 mA avec rétroéclairage', datasheet: 'LCD1602 I2C PCF8574 datasheet' },
  oled: { nom: 'Écran OLED 128×64', role: 'Écran à pixels lumineux, dessins et texte.', tension: '3,3 à 5 V', courant: 'environ 20 mA', datasheet: 'SSD1306 128x64 OLED datasheet' },
  light: { nom: 'Capteur de lumière (photorésistance)', role: 'Sa résistance baisse quand il fait clair.', tension: '3,3 à 5 V', courant: 'environ 1 à 2 mA', datasheet: 'photoresistor LDR module datasheet' },
  temp: { nom: 'Thermistance NTC 10 kΩ', role: 'Sa résistance dépend de la température.', tension: '3,3 à 5 V', courant: 'moins de 1 mA', datasheet: 'NTC 10k 3950 thermistor datasheet' },
  motor: { nom: 'Moteur à courant continu + pont L298N', role: 'Le moteur tourne ; le pont L298N le pilote dans les deux sens.', tension: 'moteur 4,5 à 12 V (logique 5 V)', courant: '200 à 500 mA en charge', datasheet: 'L298N datasheet' },
  stepper: { nom: 'Moteur pas à pas 28BYJ-48 + ULN2003', role: 'Tourne pas à pas : 2048 pas par tour.', tension: '5 V (5 à 12 V)', courant: 'environ 240 mA', datasheet: '28BYJ-48 stepper ULN2003 datasheet' },
  strip: { nom: 'Ruban LED NeoPixel (WS2812)', role: 'Chaque LED a sa couleur, commandée par un seul fil.', tension: '5 V', courant: 'jusqu’à 60 mA par LED en plein blanc', datasheet: 'WS2812B datasheet' },
  keypad: { nom: 'Clavier 4×4', role: 'Seize touches reliées en lignes et colonnes.', tension: 'aucune : ce sont des interrupteurs', courant: 'négligeable', datasheet: '4x4 membrane keypad datasheet' },
  joystick: { nom: 'Joystick 2 axes', role: 'Deux potentiomètres et un bouton.', tension: '5 V', courant: 'quelques mA', datasheet: 'KY-023 joystick module datasheet' },
  sd: { nom: 'Module carte micro SD', role: 'Garde des fichiers : des mesures notées au fil du temps, à ouvrir ensuite sur un ordinateur.', tension: '5 V (le module adapte en 3,3 V)', courant: 'jusqu’à 100 mA en écrivant', datasheet: 'micro SD card module SPI' },
  dfplayer: { nom: 'Lecteur MP3 DFPlayer Mini', role: 'Lit les fichiers 0001.mp3, 0002.mp3… d’une carte micro SD et les joue sur un petit haut-parleur.', tension: '3,2 à 5 V', courant: 'jusqu’à 200 mA en jouant fort', datasheet: 'DFPlayer Mini manual' },
  ir: { nom: 'Récepteur infrarouge (VS1838B) et télécommande', role: 'Reçoit les codes envoyés par la télécommande (protocole NEC).', tension: '3,3 à 5 V', courant: 'environ 1 mA', datasheet: 'VS1838B datasheet NEC protocol' },
  seg4: { nom: 'Afficheur 7 segments (4 chiffres, sans module)', role: 'Quatre chiffres qui partagent les mêmes segments : le programme les allume l’un après l’autre, si vite que l’œil les voit tous. 12 broches, une résistance de 1 kΩ par segment.', tension: '2 V par segment', courant: 'environ 25 mA', datasheet: '5641AS datasheet' },
  pca9685: { nom: 'Carte 16 sorties PWM (PCA9685)', role: 'Seize sorties réglables sur les deux fils I2C : servos, LED, pilotes de moteur. Chaque sortie a 4096 niveaux. Les servos prennent leur courant sur le bornier V+, pas sur VCC. Adresse 0x40, à changer avec les ponts A0 à A5.', tension: 'VCC 3,3 à 5 V ; V+ 5 à 6 V pour les servos', courant: 'environ 10 mA, sans compter les servos', datasheet: 'PCA9685 datasheet NXP' },
  alim: { nom: 'Alimentation de plaque d’essai (Power MB V2)', role: 'Se pose au bout de la plaque d’essai et donne 5 V et 3,3 V. Un petit cavalier de chaque côté choisit la tension. Relie toujours son GND à celui de la carte.', tension: 'prise 6,5 à 12 V', courant: '700 mA au plus en tout, moins si l’adaptateur donne 12 V (il chauffe)', datasheet: 'MB102 breadboard power supply AMS1117' },
  ht16k33: { nom: 'Afficheur 4 chiffres I2C (HT16K33)', role: 'Quatre chiffres et deux-points commandés par le bus I2C : seulement SDA et SCL, partagés avec le LCD, l’OLED ou l’horloge. Adresse 0x70 à 0x77.', tension: '3,3 à 5 V', courant: 'jusqu’à 120 mA à pleine lumière', datasheet: 'HT16K33 datasheet' },
  max7219: { nom: 'Afficheur 8 chiffres (MAX7219)', role: 'Huit chiffres sur trois fils : on envoie 16 bits, puis CS remonte et la puce les garde. Elle rafraîchit les chiffres toute seule.', tension: '5 V', courant: 'jusqu’à 330 mA tout allumé', datasheet: 'MAX7219 datasheet' },
  seg7: { nom: 'Afficheur 7 segments (1 chiffre)', role: 'Sept petits bâtons de lumière (A à G) et un point : on allume ceux qui dessinent le chiffre. Cathode commune : COM au GND, une résistance de 220 Ω par segment.', tension: '2 V par segment', courant: 'environ 10 mA par segment', datasheet: '5161AS 7 segment datasheet' },
  rain: { nom: 'Capteur de pluie', role: 'Une plaque à pistes : l’eau qui tombe dessus fait baisser la tension de sortie.', tension: '3,3 à 5 V', courant: 'environ 15 mA', datasheet: 'rain sensor module FC-37' },
  slide: { nom: 'Potentiomètre à glissière', role: 'Comme un potentiomètre, mais en ligne droite (table de mixage).', tension: '5 V', courant: 'moins de 1 mA', datasheet: 'slide potentiometer 10k' },
  hx711: { nom: 'Balance HX711 + cellule de charge', role: 'Le HX711 mesure la toute petite tension d’un capteur de force : on obtient un poids. Il faut l’étalonner avec un poids connu.', tension: '5 V', courant: 'environ 1,5 mA', datasheet: 'HX711 datasheet' },
  rfid: { nom: 'Lecteur de badges RFID RC522', role: 'Lit le numéro (UID) des badges et cartes MIFARE posés dessus, à 2-3 cm. Il parle en SPI : SDA = la broche « choix », SCK 13, MOSI 11, MISO 12 sur l’Uno.', tension: '3,3 V seulement (pas 5 V !) ; ses broches acceptent le 5 V de l’Uno', courant: 'environ 26 mA', datasheet: 'MFRC522 datasheet NXP' },
  bt: { nom: 'Module Bluetooth HC-05', role: 'Parle avec un téléphone (appli « Serial Bluetooth Terminal », code d’appairage 1234). Son RXD accepte 3,3 V : mets un pont diviseur (1 kΩ puis 2 kΩ vers GND).', tension: '5 V (logique 3,3 V)', courant: 'environ 40 mA', datasheet: 'HC-05 datasheet' },
  mpu: { nom: 'Accéléromètre et gyroscope MPU6050', role: 'Sent l’inclinaison, les chocs et les rotations (I2C, adresse 0x68 ; 0x69 si sa broche AD0 va au 5V).', tension: '3,3 à 5 V (module avec régulateur)', courant: 'environ 4 mA', datasheet: 'MPU-6050 datasheet' },
  soil: { nom: 'Capteur d’humidité du sol', role: 'Planté dans la terre d’un pot : sa tension baisse quand la terre est mouillée. Préfère un modèle capacitif (il ne rouille pas).', tension: '3,3 à 5 V', courant: 'environ 5 mA', datasheet: 'capacitive soil moisture sensor v1.2' },
  touch: { nom: 'Contrôleur tactile XPT2046', role: 'Sur les écrans TFT tactiles : il mesure où le doigt touche. Ce sont les broches T_CLK, T_CS, T_DIN, T_DO et T_IRQ de l’écran ; T_CLK, T_DIN et T_DO vont sur les mêmes broches SPI que l’écran.', tension: '3,3 à 5 V', courant: 'moins de 1 mA', datasheet: 'XPT2046 datasheet' },
  tft: { nom: 'Écran couleur TFT ILI9341', role: 'Un écran 240×320 en 65 000 couleurs, commandé par le bus SPI.', tension: '3,3 à 5 V (selon le module)', courant: 'environ 80 mA avec le rétroéclairage', datasheet: 'ILI9341 datasheet' },
  sound: { nom: 'Capteur de son', role: 'Un microphone : la tension monte quand il y a du bruit.', tension: '3,3 à 5 V', courant: 'quelques mA', datasheet: 'KY-037 sound sensor datasheet' },
  gas: { nom: 'Capteur de gaz (MQ)', role: 'Sent la fumée ou le gaz : la tension monte avec la quantité.', tension: '5 V', courant: 'environ 150 mA (il chauffe)', datasheet: 'MQ-2 gas sensor datasheet' },
  flame: { nom: 'Capteur de flamme', role: 'Voit la lumière infrarouge d’une flamme.', tension: '3,3 à 5 V', courant: 'quelques mA', datasheet: 'flame sensor module datasheet' },
  encoder: { nom: 'Encodeur rotatif KY-040', role: 'Un bouton qui tourne cran par cran dans les deux sens, avec un poussoir.', tension: '5 V', courant: 'quelques mA', datasheet: 'KY-040 rotary encoder datasheet' },
  pir: { nom: 'Détecteur de mouvement PIR HC-SR501', role: 'Détecte la chaleur d’un corps qui bouge.', tension: '4,5 à 20 V (5 V courant)', courant: 'environ 50 µA', datasheet: 'HC-SR501 PIR datasheet' },
  dht: { nom: 'Capteur DHT22', role: 'Température et humidité, sur un seul fil de données.', tension: '3,3 à 6 V', courant: 'environ 1 à 1,5 mA', datasheet: 'DHT22 AM2302 datasheet' },
  rtc: { nom: 'Horloge DS1307', role: 'Garde l’heure, même quand l’Arduino est éteint (grâce à sa pile).', tension: '5 V ; pile 3 V pour l’heure', courant: 'environ 1,5 mA', datasheet: 'DS1307 datasheet' },
  relay: { nom: 'Module relais 5 V', role: 'Un interrupteur commandé : allume une lampe sur une autre tension.', tension: 'bobine 5 V', courant: 'environ 70 mA pour la bobine', datasheet: '5V relay module datasheet' },
  breadboard: { nom: 'Plaque d’essai', role: 'Des colonnes de trous reliés entre eux, pour brancher sans soudure.', tension: '—', courant: '—', datasheet: 'breadboard 830 points' },
};

export function ficheOf(type: PartType): Fiche | undefined {
  return FICHES[type];
}

export function datasheetUrl(f: Fiche): string {
  return 'https://duckduckgo.com/?q=' + encodeURIComponent(f.datasheet);
}
