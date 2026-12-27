// Code généré par Arduino IDE ++
 
float score = 0;
float i = 0;
float c = 0;
float appui = 0;
float perdu = 0;
float sequence[32];
float leds[32];
float boutons[32];
float notes[32];
 
void montrerCouleur();
float lireBouton();
 
// Afficheur 7 segments 2 chiffres via deux 74HC595 (bit 0 = segment A ... bit 6 = G)
const byte CHIFFRES_7SEG[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};
const int AFF_DATA = A1;
const int AFF_HORLOGE = A2;
const int AFF_VERROU = A3;
 
void envoyerAfficheur(byte unites, byte dizaines) {
  digitalWrite(AFF_VERROU, LOW);
  shiftOut(AFF_DATA, AFF_HORLOGE, MSBFIRST, unites);
  shiftOut(AFF_DATA, AFF_HORLOGE, MSBFIRST, dizaines);
  digitalWrite(AFF_VERROU, HIGH);
}
 
void afficherNombre(long n) {
  n = constrain(n, 0, 99);
  envoyerAfficheur(CHIFFRES_7SEG[n % 10], n >= 10 ? CHIFFRES_7SEG[n / 10] : 0);
}
 
void afficherTirets() {
  envoyerAfficheur(0x40, 0x40);
}
 
// Transforme un nombre en texte : 3 → "3", 2.5 → "2,5"
String texte(const String &s) { return s; }
String texte(const char *s) { return String(s); }
String texte(double x) {
  if (x == (long)x) return String((long)x);
  String s = String(x, 2);
  if (s.endsWith("0")) s.remove(s.length() - 1);
  s.replace('.', ',');
  return s;
}
 
void setup() {
  pinMode(A1, OUTPUT);
  pinMode(A2, OUTPUT);
  pinMode(A3, OUTPUT);
  Serial.begin(9600);
  leds[0] = 9; leds[1] = 10; leds[2] = 11; leds[3] = 12;
  boutons[0] = 2; boutons[1] = 3; boutons[2] = 4; boutons[3] = 5;
  notes[0] = 262; notes[1] = 330; notes[2] = 392; notes[3] = 523;
  for (i = 1; i <= 4; i += 1) {
    pinMode(leds[(int)constrain(i - 1, 0, 31)], OUTPUT);
    pinMode(boutons[(int)constrain(i - 1, 0, 31)], INPUT_PULLUP);
  }
  randomSeed(analogRead(A5) + micros());
  Serial.println(texte("Simon : regarde, puis répète la séquence !"));
  score = 0;
}
 
void loop() {
  afficherNombre(score);
  delay(700);
  score += 1;
  sequence[(int)constrain(score - 1, 0, 31)] = random(1, 4 + 1);
  for (i = 1; i <= score; i += 1) {
    c = sequence[(int)constrain(i - 1, 0, 31)];
    montrerCouleur();
    delay(150);
  }
  perdu = 0;
  for (i = 1; i <= score; i += 1) {
    if (lireBouton() != sequence[(int)constrain(i - 1, 0, 31)]) {
      perdu = 1;
      break;
    }
  }
  if (perdu == 1) {
    afficherTirets();
    Serial.println(texte(texte("Perdu ! Score : ") + texte(score - 1)));
    tone(8, 196, 300);
    delay(300);
    tone(8, 147, 600);
    delay(600);
    score = 0;
    delay(1000);
  } else {
    delay(200);
    tone(8, 523, 80);
    delay(80);
    tone(8, 784, 120);
    delay(120);
  }
}
 
void montrerCouleur() {
  digitalWrite(leds[(int)constrain(c - 1, 0, 31)], HIGH);
  tone(8, notes[(int)constrain(c - 1, 0, 31)], 300);
  delay(300);
  digitalWrite(leds[(int)constrain(c - 1, 0, 31)], LOW);
}
 
float lireBouton() {
  appui = 0;
  while (appui == 0) {
    for (c = 1; c <= 4; c += 1) {
      if ((digitalRead(boutons[(int)constrain(c - 1, 0, 31)]) == LOW)) {
        appui = c;
      }
    }
  }
  digitalWrite(leds[(int)constrain(appui - 1, 0, 31)], HIGH);
  tone(8, notes[(int)constrain(appui - 1, 0, 31)]);
  while ((digitalRead(boutons[(int)constrain(appui - 1, 0, 31)]) == LOW)) {
    delay(10);
  }
  delay(100);
  noTone(8);
  digitalWrite(leds[(int)constrain(appui - 1, 0, 31)], LOW);
  return appui;
}
 