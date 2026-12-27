// Code généré par Arduino IDE ++
 
// Ruban de LEDs WS2812 (NeoPixel) : 3 octets par LED (vert, rouge, bleu), envoyés à 800 kHz
void rubanEnvoyer(uint8_t broche, const uint8_t *donnees, uint16_t octets) {
  volatile uint8_t *port = portOutputRegister(digitalPinToPort(broche));
  uint8_t masque = digitalPinToBitMask(broche);
  uint8_t haut = *port | masque, bas = *port & ~masque;
  uint8_t sreg = SREG;
  cli();  // le timing doit être exact : 0,375 µs (bit 0) ou 0,75 µs (bit 1) à l'état haut
  while (octets--) {
    uint8_t octet = *donnees++, bits;
    asm volatile(
        "ldi %[bits], 8\n"
        "1: st %a[port], %[haut]\n"
        "nop\n nop\n nop\n"
        "sbrs %[octet], 7\n"
        "st %a[port], %[bas]\n"
        "lsl %[octet]\n"
        "nop\n nop\n nop\n nop\n"
        "st %a[port], %[bas]\n"
        "nop\n nop\n"
        "dec %[bits]\n"
        "brne 1b\n"
        : [octet] "+r"(octet), [bits] "=&d"(bits)
        : [port] "e"(port), [haut] "r"(haut), [bas] "r"(bas));
  }
  SREG = sreg;
  delayMicroseconds(80);  // pause de plus de 50 µs : les LEDs gardent les couleurs reçues
}
 
void rubanCouleur(uint8_t *ruban, int nombre, int n, float r, float v, float b) {
  if (n < 1 || n > nombre) return;
  ruban[(n - 1) * 3] = constrain(v, 0, 255);
  ruban[(n - 1) * 3 + 1] = constrain(r, 0, 255);
  ruban[(n - 1) * 3 + 2] = constrain(b, 0, 255);
}
 
uint8_t ruban_cruban[24];  // 8 LEDs
 
void setup() {
  pinMode(7, INPUT);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
}
 
void loop() {
  if ((digitalRead(7) == HIGH)) {
    digitalWrite(6, HIGH);
    for (int led = 1; led <= 8; led++) rubanCouleur(ruban_cruban, 8, led, 0, 255, 0);
    rubanEnvoyer(5, ruban_cruban, 24);
    delay(2000);
  } else {
    digitalWrite(6, LOW);
    for (int led2 = 1; led2 <= 8; led2++) rubanCouleur(ruban_cruban, 8, led2, 0, 0, 0);
    rubanEnvoyer(5, ruban_cruban, 24);
    delay(100);
  }
}
 