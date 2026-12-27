// Code généré par Arduino IDE ++
 
// Moteur à courant continu avec un pont L298N : vitesse de -100 à 100 %
void moteurVitesse(uint8_t ena, uint8_t in1, uint8_t in2, float vitesse) {
  vitesse = constrain(vitesse, -100, 100);
  digitalWrite(in1, vitesse > 0 ? HIGH : LOW);
  digitalWrite(in2, vitesse < 0 ? HIGH : LOW);
  analogWrite(ena, fabs(vitesse) * 255 / 100);
}
 
void setup() {
  pinMode(11, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
}
 
void loop() {
  moteurVitesse(11, 6, 5, (((analogRead(A0) - 512) / 5.12)));
  delay(50);
}
 