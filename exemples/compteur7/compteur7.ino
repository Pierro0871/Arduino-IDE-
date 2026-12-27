// Code généré par Arduino IDE ++
 
float compteur = 0;
 
void evenements();
 
// Afficheur 7 segments à cathode commune : COM au GND, chaque segment par une résistance de 220 Ω
const uint8_t SEG7_BROCHES[8] = {7, 6, 5, 4, 8, 12, 13, 9};  // A B C D E F G et le point
// les segments allumés pour 0-9, A-F, puis le tiret (bit 0 = A … bit 6 = G)
const uint8_t SEG7_FORMES[17] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F, 0x77, 0x7C, 0x39, 0x5E, 0x79, 0x71, 0x40};
void seg7Afficher(int n) {
  uint8_t forme = (n >= 0 && n < 16) ? SEG7_FORMES[n] : SEG7_FORMES[16];
  for (uint8_t i = 0; i < 7; i++) digitalWrite(SEG7_BROCHES[i], (forme >> i) & 1);
}
void seg7Eteindre() { for (uint8_t i = 0; i < 8; i++) digitalWrite(SEG7_BROCHES[i], LOW); }
 
// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}
 
void setup() {
  for (uint8_t i = 0; i < 8; i++) pinMode(SEG7_BROCHES[i], OUTPUT);
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
  seg7Afficher((int)(0));
}
 
void loop() {
  evenements();
}
 
void evenements() {
  static bool enCours = false;  // un événement ne s'interrompt pas lui-même
  if (enCours) return;
  enCours = true;
  // quand +1 est appuyé
  static bool avant = false;
  bool avantMaintenant = (digitalRead(2) == LOW);
  if (avantMaintenant && !avant) {
    compteur = compteur + 1;
    if (compteur > 9) {
      compteur = 0;
    }
    seg7Afficher((int)(compteur));
  }
  avant = avantMaintenant;
  // quand Zéro est appuyé
  static bool avant2 = false;
  bool avant2Maintenant = (digitalRead(3) == LOW);
  if (avant2Maintenant && !avant2) {
    compteur = 0;
    seg7Afficher((int)(0));
  }
  avant2 = avant2Maintenant;
  enCours = false;
}
 