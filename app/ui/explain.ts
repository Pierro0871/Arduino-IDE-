/* « Expliquer ce code »: the chosen lines told in plain French, one sentence for each order. Rules written by hand, nothing leaves the computer. */
import type { SyntaxNode } from '@lezer/common';
import { API, MEMBERS } from './api';
import { look, typeOf } from './lang';
import { HEADERS, pinNames, theWiring } from './smart';

export interface Said { line: number; depth: number; text: string }
const kids = (n: SyntaxNode) => { const o: SyntaxNode[] = []; for (let c = n.firstChild; c; c = c.nextSibling) if (!/^(Line|Block)?Comment$/.test(c.name)) o.push(c); return o; };
const TYPE: [RegExp, string][] = [[/unsigned long|uint32_t/, 'un grand nombre entier'], [/\b(long|int32_t)\b/, 'un grand nombre entier'], [/\bbool(ean)?\b/, 'oui ou non'], [/\b(byte|uint8_t)\b/, 'un nombre de 0 à 255'], [/\b(int|short|int16_t|uint16_t|unsigned|size_t|word|int8_t)\b/, 'un nombre entier'], [/\b(float|double)\b/, 'un nombre à virgule'], [/\bString\b/, 'un texte'], [/\bchar\b/, 'une lettre']];
/** Milliseconds, said as a person does. */
export function duration(ms: number): string {
  if (ms < 100) return `${ms} ms`;
  if (ms % 3600000 === 0 && ms) return `${ms / 3600000} heure${ms >= 7200000 ? 's' : ''}`;
  if (ms % 60000 === 0 && ms) return `${ms / 60000} minute${ms >= 120000 ? 's' : ''}`;
  return `${String(+(ms / 1000).toFixed(3)).replace('.', ',')} seconde${ms >= 2000 ? 's' : ''}`;
}
export function explain(text: string, from: number, to: number, files: Record<string, string> = {}): Said[] {
  const out: Said[] = [], names = pinNames(text), w = theWiring(), tree = look(text).tree, all = Object.keys(files).length ? files : { x: text }, maths = w.esp ? 4095 : 1023;
  const s = (n: SyntaxNode | null | undefined) => (n ? text.slice(n.from, n.to).replace(/\s+/g, ' ') : ''), line = (n: SyntaxNode) => text.slice(0, n.from).split('\n').length;
  const own = new Map(look(text).decls.filter((d) => d.node.name === 'FunctionDefinition' && !d.scope).map((d) => [d.name, d]));
  const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), pull = (p: string) => new RegExp(`pinMode\\s*\\(\\s*${p.replace(/\W/g, '\\$&')}\\s*,\\s*INPUT_PULLUP`).test(text);
  const pin = (n: SyntaxNode | undefined) => { const t = s(n), num = names.get(t) ?? (t === 'LED_BUILTIN' ? '13' : t), p = w.pins.find((x) => x.n === num); return t === 'LED_BUILTIN' ? 'la LED de la carte' : `${/^A?\d+$/.test(t) ? `la broche ${t}` : `« ${t} »${names.has(t) ? ` (broche ${num}${p?.use ? ', ' + p.use : ''})` : ''}`}${/^A?\d+$/.test(t) && p?.use ? ` (${p.use})` : ''}`; };
  const ms = (n: SyntaxNode | undefined) => { const t = s(n); return /^\d+(UL|L|U)?$/i.test(t) ? duration(parseInt(t, 10)) : `« ${t} » millisecondes`; };
  const args = (c: SyntaxNode) => { const l = c.getChild('ArgumentList'); return l ? kids(l).filter((x) => !/^[(),]$/.test(x.name)) : []; };
  const state = (n: SyntaxNode | undefined) => ({ HIGH: 'allume', '1': 'allume', true: 'allume', LOW: 'éteint', '0': 'éteint', false: 'éteint' })[s(n)];
  /** What a call gives. */
  const GIVES: Record<string, (a: SyntaxNode[], o: string) => string> = {
    digitalRead: (a) => `l’état de ${pin(a[0])}`, analogRead: (a) => `la mesure de ${pin(a[0])} (0 à ${maths})`, millis: () => 'le temps écoulé depuis le démarrage', micros: () => 'le temps écoulé depuis le démarrage, en microsecondes',
    random: (a) => (a.length > 1 ? `un nombre au hasard, de ${ex(a[0])} à ${less(a[1])}` : `un nombre au hasard, de 0 à ${less(a[0])}`), map: (a) => (a.length === 5 ? `${ex(a[0])}, mis à l’échelle (de ${s(a[1])}–${s(a[2])} vers ${s(a[3])}–${s(a[4])})` : ''), constrain: (a) => `${ex(a[0])}, gardé entre ${ex(a[1])} et ${ex(a[2])}`,
    abs: (a) => `${ex(a[0])}, sans son signe`, min: (a) => `le plus petit de ${ex(a[0])} et ${ex(a[1])}`, max: (a) => `le plus grand de ${ex(a[0])} et ${ex(a[1])}`, sqrt: (a) => `la racine carrée de ${ex(a[0])}`, sq: (a) => `le carré de ${ex(a[0])}`, pulseIn: (a) => `la durée de l’impulsion reçue sur ${pin(a[0])}`, F: (a) => ex(a[0]), String: (a) => `${ex(a[0])}, en texte`, isnan: (a) => `${ex(a[0])} n’a pas pu être lu`,
    '.available': (_a, o) => `quelque chose est arrivé sur ${o}`, '.read': (_a, o) => `ce que donne « ${o} »`, '.readString': (_a, o) => `le texte reçu sur ${o}`, '.readStringUntil': (_a, o) => `une ligne reçue sur ${o}`, '.parseInt': (_a, o) => `un nombre reçu sur ${o}`, '.readTemperature': () => 'la température, en °C', '.readHumidity': () => 'l’humidité, en %', '.getTempCByIndex': () => 'la température, en °C', '.length': (_a, o) => `le nombre de lettres de « ${o} »`, '.toInt': (_a, o) => `le nombre écrit dans « ${o} »`, '.toFloat': (_a, o) => `le nombre écrit dans « ${o} »`, '.status': () => 'l’état du Wi-Fi', '.localIP': () => 'l’adresse de la carte sur le Wi-Fi', '.getInt': (a) => `le nombre gardé sous le nom ${s(a[0])}`,
  };
  const less = (n: SyntaxNode) => (/^\d+$/.test(s(n)) ? String(Number(s(n)) - 1) : `${ex(n)} moins 1`);
  const parts = (c: SyntaxNode) => { const f = c.firstChild!, k = kids(f), field = f.name === 'FieldExpression'; return { obj: field ? s(k[0]) : '', name: field ? s(k[k.length - 1]) : s(f) }; };
  function ex(n: SyntaxNode | null | undefined): string {
    if (!n) return '';
    const k = kids(n), t = s(n);
    switch (n.name) {
      case 'Number': return t.replace(/^(\d+)\.(\d+)f?$/i, '$1,$2');
      case 'String': case 'ConcatenatedString': return t.replace(/^"([\s\S]*)"$/, '« $1 »');
      case 'True': return 'oui'; case 'False': return 'non';
      case 'Identifier': return t === 'HIGH' ? 'HIGH (allumé)' : t === 'LOW' ? 'LOW (éteint)' : /^A\d$/.test(t) ? `la broche ${t}` : `« ${t} »`;
      case 'ParenthesizedExpression': return `(${ex(k[1])})`;
      case 'CastExpression': return ex(k[k.length - 1]);
      case 'SubscriptExpression': return `la case ${ex(k[2])} de « ${s(k[0])} »`;
      case 'UnaryExpression': return t[0] === '!' ? `le contraire de ${ex(k[k.length - 1])}` : t;
      case 'ConditionalExpression': return `${ex(k[2] ?? k[1])} si ${cond(k[0])}, sinon ${ex(k[k.length - 1])}`;
      case 'CallExpression': { const { obj, name } = parts(n), a = args(n), g = GIVES[obj ? '.' + name : name]?.(a, obj === 'Serial' ? 'la liaison série' : obj); return g || (!obj && own.has(name) ? `ce que rend ta fonction « ${name} »` : `\`${t}\``); }
      case 'BinaryExpression': {
        const op = s(k[1]);
        if (/^(==|!=|<|>|<=|>=|&&|\|\|)$/.test(op)) return cond(n);
        if (op === '%') return `le reste de ${ex(k[0])} divisé par ${ex(k[2])}`;
        const word = ({ '+': '+', '-': '−', '*': '×', '/': '÷' } as Record<string, string>)[op];
        return word ? `${ex(k[0])} ${word} ${ex(k[2])}` : `\`${t}\``;
      }
    }
    return t.length > 60 ? 'ce calcul' : `\`${t}\``;
  }
  const button = (n: SyntaxNode) => `le bouton ${/^\w*[A-Z]/.test(s(kidPin(n))) ? '' : 'de '}${pin(kidPin(n))}`;
  /** « a == b && c > d »: put in order here, the parser ties && too tightly. */
  function split(n: SyntaxNode): [SyntaxNode[], string[]] {
    if (n.name !== 'BinaryExpression') return [[n], []];
    const k = kids(n), [a, x] = split(k[0]), [b, y] = split(k[2]);
    return [[...a, ...b], [...x, s(k[1]), ...y]];
  }
  function cond(n: SyntaxNode | null | undefined): string {
    if (!n) return '';
    const k = kids(n), t = s(n);
    if (n.name === 'ConditionClause' || n.name === 'ParenthesizedExpression') return cond(k.find((x) => !/^[()]$/.test(x.name)));
    if (n.name === 'UnaryExpression' && t[0] === '!') { const c = kids(n)[k.length - 1]; const inner = c.name === 'ParenthesizedExpression' ? c : c; const p = read(inner); if (p) return pull(p) ? `${button(inner)} est appuyé` : `${pin(kidPin(inner))} est à LOW`; return /^\w+$/.test(s(inner)) ? `${ex(inner)} est « non »` : `il est faux que ${cond(inner)}`; }
    const [terms, ops] = split(n), at = ops.includes('||') ? '||' : ops.includes('&&') ? '&&' : '';
    if (at) { const groups: [SyntaxNode[], string[]][] = [[[terms[0]], []]]; ops.forEach((o, i) => { if (o === at) groups.push([[terms[i + 1]], []]); else { const g = groups[groups.length - 1]; g[0].push(terms[i + 1]), g[1].push(o); } }); return groups.map(([t, o]) => joined(t, o)).join(at === '||' ? ' ou ' : ' et '); }
    return joined(terms, ops, n);
  }
  /** One test without « et » nor « ou », or a group of « et » inside the « ou ». */
  function joined(terms: SyntaxNode[], ops: string[], whole?: SyntaxNode): string {
    if (ops.includes('&&')) { const groups: [SyntaxNode[], string[]][] = [[[terms[0]], []]]; ops.forEach((o, i) => { if (o === '&&') groups.push([[terms[i + 1]], []]); else { const g = groups[groups.length - 1]; g[0].push(terms[i + 1]), g[1].push(o); } }); return groups.map(([t, o]) => joined(t, o)).join(' et '); }
    const n = whole ?? terms[0], i = ops.findIndex((o) => /^(==|!=|<|>|<=|>=)$/.test(o)), t = s(n);
    if (i >= 0) {
      const op = ops[i], a = terms[i], b = terms[i + 1], left = terms.slice(0, i + 1), right = terms.slice(i + 1), sum = (l: SyntaxNode[], o: string[]) => l.map((x, j) => (j ? ` ${({ '-': '−', '*': '×', '/': '÷' } as Record<string, string>)[o[j - 1]] ?? o[j - 1]} ` : '') + ex(x)).join('');
      const p = read(a);
      if (p && /^(==|!=)$/.test(op) && /^(HIGH|LOW|0|1|true|false)$/.test(s(b))) { const on = /^(HIGH|1|true)$/.test(s(b)) === (op === '=='); return `${pull(p) ? button(a) : pin(kidPin(a))} ${pull(p) ? (on ? 'n’est pas appuyé' : 'est appuyé') : on ? 'est à HIGH (il y a du courant)' : 'est à LOW (pas de courant)'}`; }
      if (/^>=?$/.test(op) && left.length === 2 && right.length === 1 && /^millis ?\( ?\)$/.test(s(left[0])) && ops[0] === '-') return `${ms(b)} se sont écoulées depuis « ${s(left[1])} »`.replace(/^(1 (?:seconde|minute|heure)|0,\d+ seconde) se sont écoulées/, '$1 s’est écoulée');
      const word = ({ '==': 'vaut', '!=': 'est différent de', '<': 'est plus petit que', '>': 'est plus grand que', '<=': 'est au plus', '>=': 'est au moins' } as Record<string, string>)[op];
      if (word) return `${sum(left, ops)} ${word} ${sum(right, ops.slice(i + 1))}`;
    }
    if (n.name === 'CallExpression') { const p = read(n); if (p) return pull(p) ? `${button(n)} n’est pas appuyé` : `${pin(kidPin(n))} est à HIGH (il y a du courant)`; const e = ex(n); return /arrivé|n’a pas pu/.test(e) ? e : `${e} donne oui`; }
    if (t === 'true' || t === '1') return 'toujours';
    return n.name === 'Identifier' ? `${ex(n)} est vrai` : ex(n);
  }
  const read = (n: SyntaxNode) => (n.name === 'CallExpression' && parts(n).name === 'digitalRead' ? s(args(n)[0]) : ''), kidPin = (n: SyntaxNode) => args(n)[0];
  const DOES: Record<string, (a: SyntaxNode[], o: string) => string> = {
    pinMode: (a) => `Prépare ${pin(a[0])} : ${({ OUTPUT: 'elle commande (sortie)', INPUT: 'elle écoute (entrée)', INPUT_PULLUP: 'elle écoute un bouton ; appuyé donne LOW' } as Record<string, string>)[s(a[1])] ?? s(a[1])}.`,
    digitalWrite: (a) => (state(a[1]) ? `${upper(state(a[1])!)} ${pin(a[0])}.` : /^!/.test(s(a[1])) ? `Change ${pin(a[0])} : allumé devient éteint, éteint devient allumé.` : `Met ${pin(a[0])} dans l’état de ${ex(a[1])}.`),
    analogWrite: (a) => { const v = s(a[1]); return `Règle la force de ${pin(a[0])} : ${/^\d+$/.test(v) ? `${v} sur 255 (${Math.round((Number(v) / 255) * 100)} %)` : ex(a[1])}.`; },
    delay: (a) => `Attend ${ms(a[0])}. Rien d’autre ne se fait pendant ce temps.`, delayMicroseconds: (a) => `Attend ${ex(a[0])} microsecondes.`, tone: (a) => `Joue une note de ${ex(a[1])} hertz sur ${pin(a[0])}${a[2] ? `, pendant ${ms(a[2])}` : ''}.`, noTone: (a) => `Arrête le son de ${pin(a[0])}.`,
    randomSeed: () => 'Change la suite des nombres au hasard, pour qu’elle ne soit pas toujours la même.', attachInterrupt: (a) => `Dès que la broche change (${s(a[2])}), appelle tout de suite « ${s(a[1])} ».`, noInterrupts: () => 'Interdit d’interrompre le programme.', interrupts: () => 'Autorise à nouveau les interruptions.',
    'Serial.begin': (a) => `Ouvre la liaison avec l’ordinateur, à ${ex(a[0])} bauds.`, 'Serial.print': (a) => `Écrit ${ex(a[0])} dans le moniteur série.`, 'Serial.println': (a) => (a.length ? `Écrit ${ex(a[0])} dans le moniteur série, puis passe à la ligne.` : 'Passe à la ligne dans le moniteur série.'), 'Serial.printf': (a) => `Écrit une phrase avec des valeurs dans le moniteur série : ${ex(a[0])}.`,
    'Wire.begin': () => 'Démarre la liaison I2C (écrans, capteurs).', 'SPI.begin': () => 'Démarre la liaison SPI.', 'WiFi.begin': (a) => `Se connecte au Wi-Fi ${ex(a[0])}.`, 'WiFi.mode': (a) => (s(a[0]) === 'WIFI_STA' ? 'La carte rejoint le Wi-Fi de la maison.' : 'La carte fait son propre Wi-Fi.'), 'EEPROM.put': (a) => `Garde ${ex(a[1])} dans la mémoire qui reste sans courant.`, 'EEPROM.get': (a) => `Reprend ${ex(a[1])} dans la mémoire qui reste sans courant.`,
    '.attach': (a, o) => `Le servomoteur « ${o} » est sur ${pin(a[0])}.`, '.write': (a, o) => (typeOf(all, o) === 'Servo' ? `Tourne « ${o} » à ${ex(a[0])}°.` : `Envoie ${ex(a[0])} à « ${o} ».`), '.setCursor': (a, o) => (/Liquid/.test(typeOf(all, o) ?? '') ? `Sur « ${o} », va à la colonne ${ex(a[0])}, ligne ${ex(a[1])} (on compte à partir de 0).` : `Sur « ${o} », va au point ${ex(a[0])}, ${ex(a[1])}.`), '.print': (a, o) => `Écrit ${ex(a[0])} sur « ${o} ».`, '.println': (a, o) => `Écrit ${ex(a[0])} sur « ${o} », puis passe à la ligne.`,
    '.init': (_a, o) => `Démarre « ${o} ».`, '.begin': (_a, o) => `Démarre « ${o} ».`, '.backlight': (_a, o) => `Allume la lumière de « ${o} ».`, '.noBacklight': (_a, o) => `Éteint la lumière de « ${o} ».`, '.clear': (_a, o) => `Efface « ${o} ».`, '.clearDisplay': (_a, o) => `Efface l’image de « ${o} » (visible après display).`, '.display': (_a, o) => `Montre sur l’écran « ${o} » tout ce qui vient d’être préparé.`, '.show': (_a, o) => `Envoie les couleurs préparées à « ${o} ».`, '.setTextSize': (a, o) => `Prochain texte de « ${o} » : taille ${ex(a[0])}.`, '.setTextColor': (a, o) => `Prochain texte de « ${o} » : couleur ${ex(a[0])}.`, '.setBrightness': (a, o) => `Règle la lumière de « ${o} » : ${ex(a[0])}.`, '.setPixelColor': (a, o) => `Prépare la couleur de la LED ${ex(a[0])} de « ${o} ».`, '.fillScreen': (a, o) => `Remplit « ${o} » d’une couleur : ${ex(a[0])}.`, '.showNumberDec': (a, o) => `Affiche ${ex(a[0])} sur « ${o} ».`, '.handleClient': () => 'Répond aux téléphones et ordinateurs qui demandent la page.', '.trim': (_a, o) => `Enlève les espaces autour de « ${o} ».`,
  };
  const say = (n: SyntaxNode, depth: number, t: string) => { if (n.to > from && n.from < to) out.push({ line: line(n), depth, text: t.replace(/`/g, '') === t ? t : t }); };
  const expression = (e: SyntaxNode): string => {
    const k = kids(e);
    if (e.name === 'CallExpression') {
      const { obj, name } = parts(e), a = args(e), f = DOES[obj ? `${obj}.${name}` : name] ?? (obj ? DOES['.' + name] : undefined);
      if (f && (a.length || !/\(a/.test(''))) { const t = f(a, obj); if (!/undefined| sur\.$/.test(t)) return t; }
      if (!obj && own.has(name)) return `Fait ta fonction « ${name} »${a.length ? `, avec ${a.map(ex).join(', ')}` : ''}.`;
      const known = obj ? MEMBERS[typeOf(all, obj) ?? obj]?.find((m) => m[0] === name)?.[2] : API.find((x) => x[0] === name)?.[2];
      if (known && /^Serial\d?$/.test(obj)) return `${known}.`;
      return obj ? `Demande à « ${obj} » : ${known ? known.toLowerCase() : name}${a.length ? ` (${a.map(ex).join(', ')})` : ''}.` : known ? `${known}.` : `Fait « ${name} »${a.length ? ` avec ${a.map(ex).join(', ')}` : ''}.`;
    }
    if (e.name === 'AssignmentExpression') {
      const a = k[0], b = k[k.length - 1], op = text.slice(a.to, b.from).trim(), v = a.name === 'Identifier' ? `« ${s(a)} »` : ex(a);
      if (op === '=' && s(b) === `!${s(a)}`) return `Inverse ${v} : oui devient non, non devient oui.`;
      if (op === '=') return /^millis ?\( ?\)$/.test(s(b)) ? `Note l’heure dans ${v}, pour compter le temps à partir de maintenant.` : `Met ${ex(b)} dans ${v}.`;
      return ({ '+=': `Ajoute ${ex(b)} à ${v}.`, '-=': `Enlève ${ex(b)} à ${v}.`, '*=': `Multiplie ${v} par ${ex(b)}.`, '/=': `Divise ${v} par ${ex(b)}.` } as Record<string, string>)[op] ?? `Change ${v} : ${s(e)}`;
    }
    if (e.name === 'UpdateExpression') return `${/\+\+/.test(s(e)) ? 'Ajoute 1 à' : 'Enlève 1 à'} « ${s(e).replace(/\+\+|--/g, '')} ».`;
    return `Calcule ${ex(e)}.`;
  };
  const inside = (b: SyntaxNode | null | undefined, d: number) => { if (b) b.name === 'CompoundStatement' ? kids(b).forEach((x) => tell(x, d)) : tell(b, d); };
  function tell(n: SyntaxNode, d: number): void {
    if (n.to <= from || n.from >= to) return;
    const k = kids(n);
    // a block only partly chosen: only what is chosen is told
    const whole = n.from >= from - 1 || line(n) === text.slice(0, from).split('\n').length, head = (t: string) => { if (whole) say(n, d, t); return whole ? d + 1 : d; };
    switch (n.name) {
      case 'FunctionDefinition': { const f = /([\w:~]+)\s*\(([^)]*)\)/.exec(s(n)), name = f?.[1] ?? '', gives = !/^\s*(static\s+)?void\b/.test(s(n)); return inside(n.getChild('CompoundStatement'), head(name === 'setup' ? 'Au démarrage, une seule fois :' : name === 'loop' ? 'Ensuite, encore et encore, sans arrêt :' : `Ta fonction « ${name} »${f?.[2].trim() && f[2].trim() !== 'void' ? `, à qui on donne ${f[2].split(',').map((x) => `« ${x.trim().split(/[\s*&]+/).pop()} »`).join(', ')}` : ''}${gives ? ', qui rend un résultat' : ''} :`)); }
      case 'PreprocDirective': { const t = s(n), i = /include\s*[<"]([^>"]+)/.exec(t)?.[1], m = /define\s+(\w+)\s+(.+)/.exec(t); if (i) { const h = Object.values(HEADERS).find((x) => x[0] === i || x[1] === i); return say(n, d, `Prend la bibliothèque ${i.replace(/\.h(pp)?$/, '')}${h ? ` (${h[2].charAt(0).toLowerCase() + h[2].slice(1)})` : ''}.`); } return m ? say(n, d, `Partout, « ${m[1]} » veut dire ${m[2].trim()}.`) : undefined; }
      case 'Declaration': {
        const made = k.filter((x) => /^(Identifier|.*Declarator)$/.test(x.name)), type = text.slice(n.from, made[0]?.from ?? n.to), fixed = /\bconst(expr)?\b/.test(type), kind = TYPE.find(([r]) => r.test(type))?.[1];
        for (const m of made) {
          const q = kids(m), arr = /\[/.test(s(m).split('=')[0]), name = /\w+/.exec(s(m))?.[0] ?? '', eq = m.name === 'InitDeclarator' ? q[q.length - 1] : undefined;
          if (m.name === 'FunctionDeclarator' && !kind) { say(n, d, `Crée « ${name} » : ${HEADERS[type.trim()]?.[2].toLowerCase() ?? type.trim()}.`); continue; }
          if (m.name === 'FunctionDeclarator') { say(n, d, `Annonce la fonction « ${name} », écrite plus loin.`); continue; }
          if (!kind) { say(n, d, `Crée « ${name} » : ${HEADERS[type.trim()]?.[2].toLowerCase() ?? `un objet ${type.trim()}`}.`); continue; }
          if (arr) { say(n, d, `Crée « ${name} », une liste${eq && eq.name === 'InitializerList' ? ` de ${kids(eq).filter((x) => !/^[{},]$/.test(x.name)).length} valeurs` : ''}.`); continue; }
          const isPin = names.has(name) && w.pins.find((p) => p.n === names.get(name) && p.use);
          say(n, d, fixed && eq ? `« ${name} » veut dire ${s(eq)}${isPin ? ` : la broche de « ${isPin.use} »` : ''}. Ce nombre ne change jamais.` : `Crée « ${name} », ${kind}${eq ? `, et y met ${ex(eq)}` : ''}${/\bstatic\b/.test(type) && n.parent?.name !== 'Program' ? '. Il garde sa valeur d’un tour à l’autre' : ''}.`);
        }
        return;
      }
      case 'ExpressionStatement': return k[0] && s(n) !== ';' ? say(n, d, expression(k[0])) : undefined;
      case 'IfStatement': {
        const c = n.getChild('ConditionClause'), i = k.findIndex((x) => x.name === 'else'), yes = k[k.findIndex((x) => x.name === 'ConditionClause') + 1];
        inside(yes, head(`Si ${cond(c)} :`));
        if (i > 0 && k[i + 1]) { if (k[i + 1].name === 'IfStatement') { const at = out.length; tell(k[i + 1], d); if (out[at] && /^Si /.test(out[at].text)) out[at].text = 'Sinon, s' + out[at].text.slice(1); } else { if (k[i + 1].to > from && k[i].from < to && k[i].from >= from) out.push({ line: line(k[i]), depth: d, text: 'Sinon :' }); inside(k[i + 1], d + 1); } }
        return;
      }
      case 'WhileStatement': { const c = n.getChild('ConditionClause'), b = k[k.length - 1], t = cond(c); return inside(b, head(!/^(CompoundStatement)$/.test(b.name) && s(b) === ';' ? `Attend tant que ${t}.` : t === 'toujours' ? 'Répète sans fin :' : `Tant que ${t} :`)); }
      case 'DoStatement': return inside(k[1], head(`Fait ceci, et recommence tant que ${cond(k.find((x) => x.name === 'ParenthesizedExpression'))} :`));
      case 'ForStatement': case 'ForRangeLoop': {
        const m = /^for ?\( ?(?:\w+ )*(\w+) ?= ?(-?\w+) ?; ?\1 ?(<=?|>=?) ?([\w-]+) ?; ?\1 ?(\+\+|--|\+= ?\d+|-= ?\d+) ?\)/.exec(s(n)), b = k[k.length - 1];
        const a = m && Number(m[2]), z = m && Number(m[4]), st = m ? (/\d+/.exec(m[5]) ? Number(/\d+/.exec(m[5])![0]) : 1) * (m[5][0] === '-' ? -1 : 1) : 1;
        if (m && Number.isInteger(a) && Number.isInteger(z)) { const end = m[3].length === 1 ? z! - Math.sign(st) : z!, times = Math.max(0, Math.floor((end - a!) / st) + 1); return inside(b, head(`Répète ${times} fois ; « ${m[1]} » va de ${a} à ${a! + (times - 1) * st}${Math.abs(st) > 1 ? `, de ${Math.abs(st)} en ${Math.abs(st)}` : ''} :`)); }
        return inside(b, head(/^for ?\( ?; ?; ?\)/.test(s(n)) ? 'Répète sans fin :' : m ? `Répète, « ${m[1]} » part de ${m[2]} et s’arrête ${m[3].length === 1 ? 'avant' : 'après'} ${m[4]} :` : n.name === 'ForRangeLoop' ? 'Pour chaque élément de la liste :' : 'Répète en comptant :'));
      }
      case 'SwitchStatement': return inside(n.getChild('CompoundStatement'), head(`Selon la valeur de ${ex(kids(n.getChild('ConditionClause')!)[1])} :`));
      case 'CaseStatement': { const def = s(k[0]) === 'default', i = k.findIndex((x, j) => j > (def ? 0 : 1)); const dd = head(def ? 'Dans tous les autres cas :' : `Si c’est ${ex(k[1]).replace(/^«|»$/g, '').trim()} :`); return void (i > 0 && k.slice(i).forEach((x) => x.name !== 'BreakStatement' && tell(x, dd))); }
      case 'ReturnStatement': return say(n, d, k.length > 1 && k[1].name !== ';' ? `Rend ${ex(k[1])}, et la fonction s’arrête là.` : 'La fonction s’arrête là.');
      case 'BreakStatement': return say(n, d, 'Sort de la répétition.');
      case 'ContinueStatement': return say(n, d, 'Passe tout de suite au tour suivant.');
      case 'CompoundStatement': return inside(n, d);
      case 'StructSpecifier': case 'ClassSpecifier': case 'EnumSpecifier': return say(n, d, `Définit « ${s(n.getChild('TypeIdentifier'))} », ${n.name === 'EnumSpecifier' ? 'une liste de noms' : 'un type à toi, avec plusieurs valeurs dedans'}.`);
      case 'Program': return k.forEach((x) => tell(x, d));
    }
  }
  tell(tree.topNode, 0);
  return out;
}
