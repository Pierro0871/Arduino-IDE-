// Code généré par Arduino IDE ++
 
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
 
void evenements();
 
// Moniteur série : on garde les lettres jusqu'à la touche Entrée
String serieTampon = "", serieMessage = "";
bool serieRecu() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      if (serieTampon.length()) {
        serieMessage = serieTampon;
        serieTampon = "";
        return true;
      }
    } else serieTampon += c;
  }
  return false;
}
 
// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}
 
void setup() {
  Serial.begin(9600);
  Serial.println(texte("Écris un message ou un nombre puis Entrée."));
}
 
void loop() {
  evenements();
  attendre(100);
}
 
void evenements() {
  static bool enCours = false;  // un événement ne s'interrompt pas lui-même
  if (enCours) return;
  enCours = true;
  // quand un message arrive du moniteur série
  if (serieRecu()) {
    Serial.println(texte(texte("Tu as écrit : ") + texte(serieMessage)));
    Serial.println(texte(texte("Le double de ce nombre : ") + texte(serieMessage.toFloat() * 2)));
  }
  enCours = false;
}
 