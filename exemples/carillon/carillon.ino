// Code généré par Arduino IDE ++
 
// Mélodies : paires (fréquence en Hz, durée en ms), 0 Hz = silence
void jouerMelodie(uint8_t broche, const uint16_t *notes, uint16_t nombre) {
  for (uint16_t i = 0; i < nombre; i++) {
    uint16_t f = pgm_read_word(notes + 2 * i), d = pgm_read_word(notes + 2 * i + 1);
    if (f) tone(broche, f, d * 9 / 10);  // un petit blanc entre deux notes
    delay(d);
  }
  noTone(broche);
}
 
void evenements();
 
const uint16_t melodie1[] PROGMEM = {659, 429, 523, 429, 587, 429, 392, 857, 0, 429, 392, 429, 587, 429, 659, 429, 523, 857};
 
// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}
 
void setup() {
  pinMode(4, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}
 
void loop() {
  evenements();
}
 
void evenements() {
  static bool enCours = false;  // un événement ne s'interrompt pas lui-même
  if (enCours) return;
  enCours = true;
  // quand Sonnette est appuyé
  static bool avant = false;
  bool avantMaintenant = (digitalRead(2) == LOW);
  if (avantMaintenant && !avant) {
    digitalWrite(4, HIGH);
    jouerMelodie(8, melodie1, 9);
    digitalWrite(4, LOW);
  }
  avant = avantMaintenant;
  enCours = false;
}
 