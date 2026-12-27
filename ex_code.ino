// Code généré par Arduino IDE ++
 
// Clavier 4×4 : on met une ligne à 0 V et on regarde quelle colonne passe à 0 V
char clavierTouche(uint8_t l1, uint8_t l2, uint8_t l3, uint8_t l4, uint8_t c1, uint8_t c2, uint8_t c3, uint8_t c4) {
  const char touches[4][4] = {{'1', '2', '3', 'A'}, {'4', '5', '6', 'B'}, {'7', '8', '9', 'C'}, {'*', '0', '#', 'D'}};
  const uint8_t lignes[4] = {l1, l2, l3, l4}, colonnes[4] = {c1, c2, c3, c4};
  char trouve = 0;
  for (uint8_t c = 0; c < 4; c++) pinMode(colonnes[c], INPUT_PULLUP);
  for (uint8_t l = 0; l < 4 && !trouve; l++) {
    for (uint8_t k = 0; k < 4; k++) pinMode(lignes[k], INPUT_PULLUP);
    pinMode(lignes[l], OUTPUT);
    digitalWrite(lignes[l], LOW);
    delayMicroseconds(10);
    for (uint8_t c = 0; c < 4; c++) if (digitalRead(colonnes[c]) == LOW) trouve = touches[l][c];
  }
  for (uint8_t k = 0; k < 4; k++) pinMode(lignes[k], INPUT_PULLUP);
  return trouve;
}
 
// Moteur pas à pas 28BYJ-48 : 2048 pas par tour, 2 bobines à la fois
const uint8_t PAS_SEQUENCE[4] = {0b0011, 0b0110, 0b1100, 0b1001};
void pasTourner(uint8_t in1, uint8_t in2, uint8_t in3, uint8_t in4, int &phase, float degres) {
  long pas = degres * 2048 / 360;
  int sens = pas >= 0 ? 1 : -1;
  for (long i = 0; i < labs(pas); i++) {
    phase = (phase + sens + 4) % 4;
    uint8_t s = PAS_SEQUENCE[phase];
    digitalWrite(in1, s & 1);
    digitalWrite(in2, (s >> 1) & 1);
    digitalWrite(in3, (s >> 2) & 1);
    digitalWrite(in4, (s >> 3) & 1);
    delay(3);
  }
  digitalWrite(in1, LOW); digitalWrite(in2, LOW); digitalWrite(in3, LOW); digitalWrite(in4, LOW);  // moteur au repos
}
 
int phase_cverrou = 0;
 
void setup() {
  pinMode(13, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
  pinMode(A0, OUTPUT);
}
 
void loop() {
  if ((clavierTouche(7, 6, 5, 4, 3, 2, 8, 12) == 'A')) {
    pasTourner(13, 9, 10, A0, phase_cverrou, (90));
  } else if ((clavierTouche(7, 6, 5, 4, 3, 2, 8, 12) == 'B')) {
    pasTourner(13, 9, 10, A0, phase_cverrou, -(90));
  }
  delay(20);
}
 