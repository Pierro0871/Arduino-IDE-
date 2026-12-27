// Code généré par Arduino IDE ++
 
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
  pinMode(4, INPUT_PULLUP);
  pinMode(5, INPUT_PULLUP);
}
 
void loop() {
  if ((digitalRead(2) == LOW)) {
    tone(8, 262, 50);
    delay(50);
  } else if ((digitalRead(3) == LOW)) {
    tone(8, 294, 50);
    delay(50);
  } else if ((digitalRead(4) == LOW)) {
    tone(8, 330, 50);
    delay(50);
  } else if ((digitalRead(5) == LOW)) {
    tone(8, 349, 50);
    delay(50);
  }
}
 