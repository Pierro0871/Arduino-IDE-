// Code généré par Arduino IDE ++
 
float compteur = 0;
float allumee = 0;
 
void evenements();
 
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
 
// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}
 
void setup() {
  pinMode(A1, OUTPUT);
  pinMode(A2, OUTPUT);
  pinMode(A3, OUTPUT);
  pinMode(2, INPUT_PULLUP);
  pinMode(9, OUTPUT);
}
 
void loop() {
  evenements();
  afficherNombre(compteur);
  attendre(1000);
}
 
void evenements() {
  static bool enCours = false;  // un événement ne s'interrompt pas lui-même
  if (enCours) return;
  enCours = true;
  // quand Bouton est appuyé
  static bool avant = false;
  bool avantMaintenant = (digitalRead(2) == LOW);
  if (avantMaintenant && !avant) {
    compteur += 1;
  }
  avant = avantMaintenant;
  // toutes les 500 ms
  static unsigned long dernier = 0;
  if (millis() - dernier >= (unsigned long)(500)) {
    dernier = millis();
    allumee = 1 - allumee;
    if (allumee == 1) {
      digitalWrite(9, HIGH);
    } else {
      digitalWrite(9, LOW);
    }
  }
  enCours = false;
}
 