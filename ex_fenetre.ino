// Code généré par Arduino IDE ++
 
// Servomoteurs : impulsion de 0,5 à 2,4 ms toutes les 20 ms (Timer 1)
const uint8_t SERVO_MAX = 6;
volatile uint8_t servoBroches[SERVO_MAX];
volatile uint16_t servoDurees[SERVO_MAX];
volatile uint8_t servoNombre = 0;
volatile int8_t servoActuel = -1;
 
ISR(TIMER1_COMPA_vect) {
  if (servoActuel < 0) TCNT1 = 0;
  else digitalWrite(servoBroches[servoActuel], LOW);
  servoActuel++;
  if (servoActuel < servoNombre) {
    OCR1A = TCNT1 + servoDurees[servoActuel];
    digitalWrite(servoBroches[servoActuel], HIGH);
  } else {
    OCR1A = TCNT1 + 100 < 40000 ? 40000 : TCNT1 + 100;
    servoActuel = -1;
  }
}
 
int servoIndex(uint8_t broche) {
  for (uint8_t i = 0; i < servoNombre; i++) if (servoBroches[i] == broche) return i;
  return -1;
}
 
void servoAttach(uint8_t broche) {
  if (servoIndex(broche) >= 0 || servoNombre >= SERVO_MAX) return;
  pinMode(broche, OUTPUT);
  noInterrupts();
  servoBroches[servoNombre] = broche;
  servoDurees[servoNombre] = 3000;
  servoNombre++;
  if (servoNombre == 1) {
    TCCR1A = 0;
    TCCR1B = _BV(CS11);  // 16 MHz / 8 : 0,5 µs par tic
    TCNT1 = 0;
    OCR1A = 100;
    TIFR1 |= _BV(OCF1A);
    TIMSK1 |= _BV(OCIE1A);
  }
  interrupts();
}
 
void servoWrite(uint8_t broche, float angle) {
  int i = servoIndex(broche);
  if (i < 0) return;
  angle = constrain(angle, 0, 180);
  uint16_t ticks = (544 + angle * (2400 - 544) / 180) * 2;
  noInterrupts();
  servoDurees[i] = ticks;
  interrupts();
}
 
void setup() {
  servoAttach(9);
}
 
void loop() {
  if ((100 - analogRead(A0) * 100.0 / 1023) > 30) {
    servoWrite(9, 0);
  } else {
    servoWrite(9, 90);
  }
  delay(300);
}
 