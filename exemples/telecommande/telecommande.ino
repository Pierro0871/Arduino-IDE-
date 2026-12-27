// Code généré par Arduino IDE ++
 
// Bluetooth HC-05 : son TXD va sur la broche 7, son RXD sur la broche 6 (par un pont diviseur 1 kΩ / 2 kΩ : il accepte 3,3 V)
#include <SoftwareSerial.h>
SoftwareSerial bluetooth(7, 6);  // (réception, émission) côté Arduino
String btMessage = "", btLigne = "";
bool btRecu() {  // vrai quand une ligne entière est arrivée
  while (bluetooth.available()) {
    char c = bluetooth.read();
    if (c == '\n') { btMessage = btLigne; btMessage.trim(); btLigne = ""; return true; }
    if (c != '\r' && btLigne.length() < 60) btLigne += c;
  }
  return false;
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
  bluetooth.begin(9600);
  delay(100);  // le module se prépare
  pinMode(9, OUTPUT);
  bluetooth.println(texte("Bonjour ! Envoie on ou off"));
}
 
void loop() {
  if ((btMessage == texte("on"))) {
    digitalWrite(9, HIGH);
  }
  if ((btMessage == texte("off"))) {
    digitalWrite(9, LOW);
  }
  delay(50);
}
 