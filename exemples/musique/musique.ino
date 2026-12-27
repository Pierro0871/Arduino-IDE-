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
 
const uint16_t melodie1[] PROGMEM = {262, 500, 262, 500, 262, 500, 294, 500, 330, 1000, 294, 1000, 262, 500, 330, 500, 294, 500, 294, 500, 262, 2000};
 
const uint16_t melodie2[] PROGMEM = {262, 214, 330, 214, 392, 214, 523, 429, 0, 429, 392, 214, 523, 857};
 
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
}
 
void loop() {
  if ((digitalRead(2) == LOW)) {
    jouerMelodie(8, melodie1, 11);
  } else if ((digitalRead(3) == LOW)) {
    jouerMelodie(8, melodie2, 7);
  }
  delay(20);
}
 