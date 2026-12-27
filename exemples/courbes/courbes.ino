// Code généré par Arduino IDE ++
 
float tour = 0;
float valeur = 0;
String couleur = "";
String couleurs[16];
 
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
  pinMode(9, OUTPUT);
  Serial.begin(9600);
  couleurs[0] = "rouge"; couleurs[1] = "vert"; couleurs[2] = "bleu";
}
 
void loop() {
  tour += 1;
  valeur = analogRead(A0);
  analogWrite(9, constrain(((valeur * 100) / (float)1023) * 255 / 100, 0, 255));
  Serial.println(texte(texte("pot:") + texte(valeur)));
  couleur = texte(couleurs[(int)constrain((fmod(tour, 3) + 1) - 1, 0, 15)]);
  if (texte(couleur) == texte("vert")) {
    Serial.println(texte("vert !"));
  }
  delay(200);
}
 