import { kindOf, objectOf, type LibCall, type Par, wanted } from './libblocks';
import { lookIcons, lookTools, menuLookCode, partCpp } from './menulook';
import { fastTft } from './fasttft';
import { FX_TURN, type FxUse, fxCode, fxDir, fxDraw, fxGrid, fxOf } from './fx';
import { filmOf, parseKeys, parseSpans, symbolOf, symbolOrigin } from './film';
import { applyPaper, paperOf } from './tftpaper';
import { OLED_NEGATIVE, TFT_ICON, TITLE_CODE, titleCall, reactCode } from './screenlook';
import { photoBands, photoData, photoNear, photoFar, photoOled, photoTft, photoVar } from './photo';
import { madctlOf, negOf, oledTurn, shiftOf } from './screentune';
import { fillLetters, letterOf, lettersIn } from './letters';
import { cellsOf, fourCode, segCode, segIndex, segList, usesSeg, SegNeed, chipCode, setCode, segSize } from './segments';
import { i2cOf } from './measure';
import { autoCode, AutoScreen } from './autolight';
import { GAME_FN, gameCode, gameCommon, gameHooks, gameCommonFor, gameFor, gameHooksTft } from './games';
import { lighten, pack } from './lighten';
import { ASK_BUTTONS, ASK_COMMON, ASK_KEYS, CUT, journalCode, messageCode, qrCode, qrOled, qrTft, readCode, wifiText } from './screenplus';
import { FONT_CHARS } from './fonts';
import type { UserFont } from './state';
import * as Blockly from 'blockly/core';
import { LIST_SIZE, LIST_TYPE, MELODIES, TEXT_TYPE, TEXT_LIST_TYPE, TEXT_LIST_SIZE } from './blocks';
import { state, LcdAnim } from './state';
import { type CPart, oledShift, partLabel, pinName, tftDim } from './circuit';
import { nowName, nowNames, WebPage, pageOf } from './webpage';
import { hostName, nowCode, otaCode, portalCode, SIM_LINK, apCode, btCode, cstr, fetchCode, getCode, notifyCode, simNetCode, timeCode, weatherCode, webCode, wifiCode, to8266 } from './netgen';
import { A, board, chip, code8266, espCode, espName, espPin, hasBt, megaCode, onEsp, ESP_ANALOG, ESP_TWIN, megaChip, pinNumber, twinGpio } from './boards';
import { fontA00 } from '@wokwi/elements';
import { uniqueCells, MAX_CELLS } from './lcdpix';
import type { Sprite } from './state';

/** C++ operator precedence (lower = binds tighter). */
export const Order = {
  ATOMIC: 0,
  POSTFIX: 1,
  PREFIX: 2,
  MULTIPLICATIVE: 3,
  ADDITIVE: 4,
  RELATIONAL: 6,
  EQUALITY: 7,
  LOGICAL_AND: 11,
  LOGICAL_OR: 12,
  CONDITIONAL: 13,
  ASSIGNMENT: 14,
  NONE: 99,
};

type Gen = ArduinoGenerator;
type Val = [string, number];

class ArduinoGenerator extends Blockly.CodeGenerator {
  definitions: Map<string, string> = new Map();
  prototypes: Map<string, string> = new Map();
  setups: Map<string, string> = new Map();
  mainSetup = '';
  mainLoop = '';
  serialSpeed = ''; // « Serial.begin(115200); » written in C++
  events: string[] = [];
  sequences = 0; // « en même temps que le reste » blocks already written
  melodies = new Map<string, string>(); // notes → name of the table
  /** Step-by-step mode: a call before each block tells the simulator where the program is. */
  stepping = false;
  /** « Carte en direct »: each block says its number to the real board; these numbers can be changed from the computer. */
  live: string[] | null = null;
  stepIds: string[] = [];
  stepVars: { name: string; type: string; label?: string }[] = [];
  /** Ordinary variables that hold a text (« mettre mot à Bonjour »): found from what the blocks put in them. */
  textVars = new Set<string>();
  /** For each statement block: first and last line (0-based) of its code in the result. */
  lineMap = new Map<string, [number, number]>();

  constructor() {
    super('Arduino');
    this.INDENT = '  ';
    this.addReservedWords(
      'setup,loop,if,else,for,while,do,break,continue,return,switch,case,default,int,long,float,double,char,byte,bool,boolean,void,unsigned,const,static,true,false,HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,' +
        'pinMode,digitalWrite,digitalRead,analogRead,analogWrite,delay,millis,micros,tone,noTone,random,randomSeed,Serial,String,abs,min,max,constrain,map,pow,sqrt,shiftOut,new,delete,class,struct,this,auto,register,' +
        'afficherNombre,afficherTirets,envoyerAfficheur,CHIFFRES_7SEG,AFF_DATA,AFF_HORLOGE,AFF_VERROU,A0,A1,A2,A3,A4,A5,' +
        'texte,lireLettre,lettreSimple,LETTRES,lcdLettre,lcdPlacer,lcdChoisir,oledChoisir,ecrChoisir,sansAccent,servoAttach,servoWrite,distanceCm,temperatureC,lcdInit,lcdEcrire,lcdEffacer,lcdCmd,lcdSend,oledInit,oledCmd,oledZone,oledEffacer,oledImage,oledEcrire,oledCar,POLICE,Wire,float,fmod,fabs',
    );
  }

  ws: Blockly.Workspace | null = null;
  init(workspace: Blockly.Workspace) {
    this.ws = workspace;
    super.init(workspace);
    this.definitions = new Map();
    this.prototypes = new Map();
    this.setups = new Map();
    this.functions = new Map();
    this.events = [];
    this.segNeeds.clear();
    this.segFrames.clear();
    this.sequences = 0;
    this.lcdReserve = 0;
    this.autoScreens.clear();
    this.ecrKinds = new Map();
    this.pageEnds = new Map();
    this.letterRows = new Map();
    this.screens = new Set(workspace.getAllBlocks(false).filter((b) => b.isEnabled()).map((b) => String(b.getFieldValue('PART') ?? '')));
    for (const p of state.circuit.parts) if (p.type === 'lcd' && p.anim) this.screens.add(p.id);
    this.melodies = new Map();
    this.stepIds = [];
    this.stepVars = [];
    this.mainSetup = '';
    this.mainLoop = '';
    this.serialSpeed = '';
    if (!this.nameDB_) this.nameDB_ = new Blockly.Names(this.RESERVED_WORDS_);
    else this.nameDB_.reset();
    this.nameDB_.setVariableMap(workspace.getVariableMap());
    this.nameDB_.populateVariables(workspace);
    this.nameDB_.populateProcedures(workspace);

    this.textVars = findTextVars(workspace);
    const decl: string[] = [];
    for (const v of workspace.getAllVariables()) {
      const name = this.nameDB_.getName(v.getId(), Blockly.Names.NameType.VARIABLE);
      const isText = v.type === TEXT_TYPE || this.textVars.has(v.getId());
      const own = cType(v.getId());
      this.stepVars.push({ name, type: isText ? TEXT_TYPE : v.type, label: v.name });
      if (v.type === LIST_TYPE) decl.push(`float ${name}[${LIST_SIZE}];`);
      else if (isText) decl.push(`String ${name} = "";`);
      else if (v.type === TEXT_LIST_TYPE) decl.push(`String ${name}[${TEXT_LIST_SIZE}];`);
      else decl.push(`${own ?? 'float'} ${name} = 0;`);
    }
    if (decl.length) this.definitions.set('variables', decl.join('\n'));
  }

  finish(_code: string): string {
    if (this.serialSpeed) this.setups.set('serial', this.serialSpeed);
    if (this.events.length) {
      const two = screenIndex(this).length > 1;
      // Events are checked at each turn of loop() and while waiting (attendre replaces delay).
      this.prototypes.set('evenements', 'void evenements();');
      this.functions.set('evenements', `void evenements() {\n  static bool enCours = false;  // un événement ne s'interrompt pas lui-même\n  if (enCours) return;\n  enCours = true;\n${two ? '  uint8_t ecran = ecranActuel;  // retrouver ensuite le même écran\n' : ''}${this.events.join('')}${two ? '  choisirEcran(ecran);\n' : ''}  enCours = false;\n}`);
      this.definitions.set('attendre', `// Comme delay(), mais les événements continuent pendant l'attente
void evenements();
void attendre(unsigned long ms) {
  unsigned long debut = millis();
  do evenements(); while (millis() - debut < ms);
}`);
      const swap = (code: string) => code.replace(/\bdelay\(/g, 'attendre(');
      this.mainSetup = swap(this.mainSetup);
      this.mainLoop = (this.definitions.has('ecrdefile') ? this.INDENT + 'ecrDefTour();\n' : '') + (this.definitions.has('ecrreagit') ? this.INDENT + 'ecrReaTour();\n' : '') + (this.definitions.get('ecrfx')?.includes('fxTour()') ? this.INDENT + 'fxTour();\n' : '') + this.INDENT + 'evenements();\n' + swap(this.mainLoop);
      for (const k of ['ecrfx', 'ecrmontre', 'ecrlettres', 'saisie', 'saisieclavier', 'segregler']) if (this.definitions.has(k)) this.definitions.set(k, swap(this.definitions.get(k)!));
      for (const [k, v] of this.functions) this.functions.set(k, swap(v));
    }
    if (this.stepping) {
      this.definitions.set('pas', `// Mode pas à pas (seulement pour la simulation) : les registres GPIOR ne servent à rien d'autre
void blocsPas(uint16_t n) { GPIOR1 = n & 0xFF; GPIOR2 = n >> 8; GPIOR0 = 2; }
bool blocsVrai(uint16_t n, bool v) { GPIOR1 = n & 0xFF; GPIOR2 = (n >> 8) | (v ? 0x80 : 0); GPIOR0 = 3; return v; }
void blocsVaut(uint16_t n, float v) { volatile float m = v; GPIOR1 = n & 0xFF; GPIOR2 = n >> 8; GPIOR0 = 4; GPIOR1 = (uint16_t)&m & 0xFF; GPIOR2 = (uint16_t)&m >> 8; GPIOR0 = 5; }
void blocsVaut(uint16_t, const String &) {}
template <class T> T blocsNombre(uint16_t n, T v) { blocsVaut(n, v); return v; }
void blocsAdresse(uint8_t i, void *p) { uint16_t a = (uint16_t)p; GPIOR1 = a & 0xFF; GPIOR2 = a >> 8; GPIOR0 = 0x80 | i; }`);
      const regs = this.stepVars.map((v, i) => `${this.INDENT}blocsAdresse(${i}, &${v.name});`).join('\n');
      if (this.stepVars.some((v) => v.type === TEXT_TYPE || v.type === TEXT_LIST_TYPE)) {
        // where the free memory starts: needed to write a longer text in a variable
        this.definitions.set('pastas', 'extern char *__brkval;');
        this.mainSetup = `${this.INDENT}blocsAdresse(126, &__brkval);\n` + this.mainSetup;
      }
      if (regs) this.mainSetup = regs + '\n' + this.mainSetup;
    }
    // before the definitions are read: the screens' animations may need their own set-up
    const oled = this.definitions.get('oled');
    if (oled && this.definitions.has('oledtampon') && !oled.startsWith('#define OLED_TAMPON')) this.definitions.set('oled', '#define OLED_TAMPON\n' + oled);
    // the texts read line by line and the messages: written once all the screens of the program are known
    if (this.definitions.has('ecrlire')) this.definitions.set('ecrlire', readCode(this.count('comp_scr_read'), new Set(this.ecrKinds.keys())));
    if (this.definitions.has('ecrmessage')) messageCode(this.definitions, new Set(this.list('comp_scr_message').map((b) => partOf(String(b.getFieldValue('PART')))?.type as 'lcd')), screenIndex(this).length > 1);
    if (this.prototypes.has('ecrfx') && !this.definitions.get('ecrfx')?.includes('void fxStop()')) this.definitions.set('ecrfx0', 'void fxStop() {}'); // the screen of the effect is not wired
    fastScreens(this);
    fastColour(this);
    if (this.definitions.get('ecrauto') === '') autoLight(this);
    const tm = this.definitions.get('tm1637');
    if (tm && [...this.definitions.values()].some((v) => v.includes('tmAllumes['))) {
      const many = tm.includes('tmNum'), nb = segList().filter((x) => x.p.type === 'tm1637').length;
      this.definitions.set('tm1637', `bool tmAllumes[${nb}] = {${Array(nb).fill('true').join(', ')}};  // faux : l'afficheur est éteint, il garde ses chiffres\n` + tm.replace('tmOctet(0x88 | ', `tmOctet((tmAllumes[${many ? 'tmNum' : 0}] ? 0x88 : 0x80) | `));
    }
    // the screen menus use the screen helpers: they come after them
    for (const pass of [(k: string) => ['ecrcoupe', 'saisiecommun', 'saisie', 'saisieclavier', 'ecrlire', 'journal', 'qr', 'qroled', 'qrtft', 'segregler', 'ecrauto', 'ecrfx', 'ecrmessage', 'ecrmontre', 'ecrlettres', 'ecrdefile', 'oledneg', 'tfticone', 'ecrtitreLcd', 'ecrtitreOled', 'ecrtitreTft', 'ecrreagit', 'ecranim', 'jeuhooks', 'jeu_course', 'jeu_attrape', 'jeu_serpent', 'jeu_casse', 'ecrgraph', 'ecrgraphLcd', 'ecrgraphOled', 'ecrgraphTft', 'transoled', 'transtft', 'translcd', 'sprites', 'sprtexte', 'sprites_lcd', 'sprites_mx', 'sprites16', 'sprgris'].includes(k), (k: string) => k.startsWith('menu_')])
      for (const k of [...this.definitions.keys()])
        if (pass(k)) {
          const v = this.definitions.get(k)!;
          this.definitions.delete(k);
          this.definitions.set(k, v);
        }
    const screensLoop = lcdPartsCode(this).split('\n').map((l) => (l ? this.INDENT + l : l)).join('\n').replace(/\s+$/, '');
    if (state.light)
      lighten(this.definitions, (f) => {
        this.mainSetup = f(this.mainSetup);
        this.mainLoop = f(this.mainLoop);
        for (const [k, v] of this.functions) this.functions.set(k, f(v));
      });
    if (screenIndex(this).length > 1) this.definitions.set('choisir', useChoice(this));
    // which special letters are written in the program: known now that everything is there
    let all = this.mainSetup + this.mainLoop;
    for (const m of [this.definitions, this.functions, this.setups]) for (const [k, v] of m) if (k !== 'sansAccent') all += v;
    const letters = lettersIn(all.replace(/[\u0001\u0003][^\u0002]*\u0002/g, '')); // without the ids of the blocks: random letters
    for (const [mark, row] of this.letterRows) for (const [k, v] of this.definitions) if (v.includes(mark)) this.definitions.set(k, v.replace(mark, () => letters.map((l) => row(l.ch)).join('\n')));
    for (const [k, v] of this.definitions) this.definitions.set(k, fillLetters(v, letters).replace('@LCD_RESERVE@', this.lcdReserve ? ` = {${Array(lcdList(this).length || 1).fill(`{${Array(this.lcdReserve).fill(255).join(', ')}}`).join(', ')}}` : ''));
    // in the simulation, a pin number computed by the program (a list, a variable) goes through this table
    if (onEsp() && !espCode() && /\bbroche\(/.test(this.mainSetup + this.mainLoop + [...this.functions.values(), ...this.setups.values()].join('')))
      this.definitions.set('broche', `// Simulation : la broche de la puce simulée qui joue une broche de l'ESP32\nuint8_t broche(int n) {\n  switch (n) {\n${twinGpio().map(([a, b]) => `    case ${a}: return ${b};`).join('\n')}\n  }\n  return 49;\n}`);
    if (espCode())
      for (const [k, v] of this.definitions) this.definitions.set(k, v.replace(/uint8_t sreg = SREG;\s*cli\(\);/g, 'noInterrupts();').replace(/SREG = sreg;/g, 'interrupts();').replace(/^void irChangement\(\)/m, 'void IRAM_ATTR irChangement()'));
    if (code8266()) for (const [k, v] of this.definitions) this.definitions.set(k, to8266(v));
    if (onEsp() && !code8266()) {
      // the pins that the program names
      let text = this.mainSetup + this.mainLoop;
      for (const m of [this.definitions, this.functions, this.setups]) for (const v of m.values()) text += v;
      const used = (re: RegExp) => [...new Set([...text.matchAll(re)].map((m) => Number(m[1])))].sort((x, y) => x - y);
      const dn = used(/\bD(\d+)\b/g).filter((n) => espPin(String(n))), an = used(/\bA([0-5])\b/g);
      const real = (n: number) => (chip() !== '8266' && ESP_ANALOG.includes(n) ? (espCode() ? n : 54 + ESP_ANALOG.indexOf(n)) : espCode() ? n : ESP_TWIN[n]);
      const lines = [dn.length ? `const uint8_t ${dn.map((n) => `D${n} = ${real(n)}`).join(', ')};` : '', ...(espCode() ? an.filter((k) => ESP_ANALOG[k] !== undefined).map((k) => `#define A${k} ${ESP_ANALOG[k]}`) : [])].filter(Boolean);
      if (lines.length) {
        const rest = [...this.definitions];
        this.definitions.clear();
        this.definitions.set('esp32', `// Broches de l'${espName()}${espCode() ? '' : ' (simulation : le programme tourne sur une puce ATmega2560)'}\n${lines.join('\n')}`);
        for (const [k, v] of rest) this.definitions.set(k, v);
      }
      if (espCode() && /analogRead\(/.test(text)) this.setups = new Map([['adc', 'analogReadResolution(10);  // des mesures de 0 à 1023, comme sur les autres cartes'], ...this.setups]);
    }
    const colour = state.circuit.parts.find((x) => x.type === 'tft');
    applyPaper(this.definitions, this.setups, colour, !!colour && tftFast(colour.id));
    const parts: string[] = ['// Code généré par Arduino IDE ++', ''];
    // the IDE writes the list of the functions before the first one: the names of the structures must be known there
    const structs = [...new Set([...this.definitions.values(), ...this.functions.values()].flatMap((v) => [...v.matchAll(/^struct (\w+) *\{/gm)].map((m) => m[1])))];
    if (structs.length) parts.push(structs.map((x) => `struct ${x};`).join('\n'), '');
    const defs = [...this.definitions.values()];
    if (this.prototypes.size) defs.splice(1, 0, [...this.prototypes.values()].join('\n'));
    if (defs.length) parts.push(defs.join('\n\n'), '');
    const setupBody = [...this.setups.values()].map((l) => this.INDENT + l).join('\n');
    parts.push('void setup() {', [setupBody, this.mainSetup.replace(/\s+$/, '')].filter(Boolean).join('\n'), '}', '');
    parts.push('void loop() {', [this.mainLoop.replace(/\s+$/, ''), screensLoop].filter(Boolean).join('\n'), '}', '');
    const fns = [...this.functions.values()];
    if (fns.length) parts.push(fns.join('\n\n'), '');
    super.finish('');
    // texte(0): the compiler cannot choose between the number and the empty pointer
    return this.stripMarkers(parts.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\btexte\((0|0x0+)\)/g, 'texte("0")'));
  }

  /** Removes the block markers and records the lines of each block. */
  private stripMarkers(text: string): string {
    this.lineMap = new Map();
    const open = new Map<string, number>();
    let line = 0;
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\u0001' || ch === '\u0003') {
        const end = text.indexOf('\u0002', i);
        const id = text.slice(i + 1, end);
        if (ch === '\u0001') open.set(id, line);
        else {
          const from = open.get(id) ?? line;
          this.lineMap.set(id, [from, line > from && out.endsWith('\n') ? line - 1 : line]); // the end of the line is not the next line
        }
        i = end;
        continue;
      }
      if (ch === '\n') line++;
      out += ch;
    }
    return out;
  }

  functions: Map<string, string> = new Map();
  /** 7-segment displays: what the program does with them, and its drawings. */
  segNeeds = new Set<SegNeed>();
  segFrames = new Map<string, string>();
  /** « Luminosité automatique »: the rules of each screen. */
  autoScreens = new Map<string, Partial<AutoScreen>>();
  /** Custom characters of the LCD that the program loads while it runs: not for the accents. */
  lcdReserve = 0;
  /** Last block of a page redrawn without flicker → the line that ends it. */
  pageEnds = new Map<string, string>();
  filmBack = '0x0000'; // what is behind the elements of an animated scene
  /** Tables of the user's fonts, to complete with the special letters of the program. */
  letterRows = new Map<string, (ch: string) => string>();
  /** The parts named by the blocks. */
  screens = new Set<string>();
  /** Kinds of screens that use the common helpers (pages, aligned texts…), with their number of lines. */
  ecrKinds = new Map<'lcd' | 'oled' | 'tft', number>();

  /** The blocks of a kind that are in the program, and the rank of one of them. */
  list = (type: string) => (this.ws?.getBlocksByType(type, false) ?? []).filter((b) => b.isEnabled());
  count = (type: string) => Math.max(1, this.list(type).length);

  scrubNakedValue(_line: string) {
    return '';
  }

  quote_(text: string) {
    return '"' + text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  }

  scrub_(block: Blockly.Block, code: string, thisOnly?: boolean): string {
    // Mark statement code with the block id (end marker before the last newline, so indentation stays right)
    if (code && !block.outputConnection && code.endsWith('\n')) {
      // a note written on a block (its comment bubble) becomes a C++ comment above it
      const note = (block as any).getCommentText?.() as string | null;
      if (note && note.trim()) code = note.trim().split('\n').map((l) => '// ' + l.trim()).join('\n') + '\n' + code;
      if (this.stepping) {
        this.stepIds.push(block.id);
        code = `blocsPas(${this.stepIds.length - 1});\n` + code;
      } else if (this.live) {
        this.stepIds.push(block.id);
        code = `suiviBloc(${this.stepIds.length - 1});\n` + code;
      }
      code = `\u0001${block.id}\u0002${code.slice(0, -1)}\u0003${block.id}\u0002\n`;
    }
    // the simulation also says what the conditions are worth
    const kind = this.stepping && block.outputConnection && !thisOnly && code ? watched(block) : null;
    if (kind) {
      this.stepIds.push(block.id);
      return `${kind === 'test' ? 'blocsVrai' : 'blocsNombre'}(${this.stepIds.length - 1}, ${code})`;
    }
    const next = block.nextConnection?.targetBlock();
    if (next && !thisOnly) return code + this.blockToCode(next);
    return code;
  }

  varName(block: Blockly.Block, field = 'VAR') {
    return this.getVariableName(block.getFieldValue(field));
  }

  value(block: Blockly.Block, name: string, order: number, fallback = '0') {
    const code = this.valueToCode(block, name, order) || fallback;
    // inside a symbol, everything moves with the place where it is put
    if (/^(COL|ROW|FROM|TO|[XY][12]?)$/.test(name) && block.type.startsWith('comp_') && symbolOf(block)) {
      const big = block.type === 'comp_oled_print' && block.getFieldValue('SIZE') === '2' ? ' / 2' : '';
      const g_ = partOf(String(block.getFieldValue('PART') ?? ''))?.type === 'tft' ? [12, 16] : [6, 8];
      return `(${code} + ${/^(COL|X)/.test(name) ? 'symC' : 'symL'}${name[0] === 'X' ? ' * ' + g_[0] : name[0] === 'Y' ? ' * ' + g_[1] : big})`;
    }
    return code;
  }
}

/** A variable that comes from imported C++ keeps its type: its id says it (« imp_unsigned-long:debut »). */
export const cType = (id: string): string | null => /^imp_((?:unsigned-)?(?:long|int|char)|float|bool|byte|word|size_t|u?int(?:8|16|32)_t):/.exec(id)?.[1].replace('-', ' ') ?? null;
/** A value that is a whole number for sure. */
function whole(b: Blockly.Block | null): boolean {
  if (!b) return false;
  if (b.type === 'math_number') return Number.isInteger(Number(b.getFieldValue('NUM')));
  if (b.type === 'variables_get') { const c = cType(b.getFieldValue('VAR')); return !!c && c !== 'float'; }
  if (b.type === 'math_arithmetic') return ['ADD', 'MINUS', 'MULTIPLY'].includes(b.getFieldValue('OP')) && whole(b.getInputTargetBlock('A')) && whole(b.getInputTargetBlock('B'));
  if (b.type === 'math_modulo') return whole(b.getInputTargetBlock('DIVIDEND')) && whole(b.getInputTargetBlock('DIVISOR'));
  return ['arduino_analog_read', 'math_map', 'math_random_int'].includes(b.type);
}

/** A condition (or a part of one) of a « si » or a « tant que », or a number compared there. */
function watched(b: Blockly.Block): 'test' | 'number' | null {
  if (['logic_boolean', 'math_number', 'text'].includes(b.type)) return null;
  let c = b.getParent();
  const compared = c?.type === 'logic_compare';
  if (compared) c = c!.getParent() && c;
  for (let k: Blockly.Block = compared ? c! : b; ; k = c) {
    c = k?.getParent() ?? null;
    if (!c) return null;
    if (c.type === 'controls_if' || c.type === 'controls_whileUntil') return compared ? 'number' : 'test';
    if (c.type !== 'logic_operation' && c.type !== 'logic_negate') return null;
  }
}

const TEXT_BLOCKS = new Set(['text', 'text_join', 'texte_get', 'texte_upper', 'texte_decimales', 'liste_texte_get', 'serial_text', 'comp_key_text', 'comp_rtc_text', 'qr_wifi', 'qr_page']);
/** Does this value block give a text? */
function givesText(b: Blockly.Block | null, vars: Set<string>): boolean {
  if (!b) return false;
  if (TEXT_BLOCKS.has(b.type)) return true;
  if (b.type === 'variables_get') return vars.has(b.getFieldValue('VAR'));
  if (b.type === 'logic_ternary') return givesText(b.getInputTargetBlock('THEN'), vars) || givesText(b.getInputTargetBlock('ELSE'), vars);
  if (b.type === 'procedures_callreturn') return returnsText(b.workspace, b.getFieldValue('NAME'), vars);
  const check = b.outputConnection?.getCheck();
  return !!check && check.length === 1 && check[0] === 'String';
}
const returnsText = (ws: Blockly.Workspace, name: string, vars: Set<string>): boolean => {
  const def = ws.getBlocksByType('procedures_defreturn', false).find((d) => d.getFieldValue('NAME') === name);
  const ret = def?.getInputTargetBlock('RETURN');
  return !!ret && ret.type !== 'procedures_callreturn' && givesText(ret, vars);
};
/** A text goes from variable to variable and into the parameters of functions: looked at again until nothing changes. */
function findTextVars(ws: Blockly.Workspace): Set<string> {
  const vars = new Set<string>(ws.getAllVariables().map((v) => v.getId()).filter((id) => id.startsWith('imp_String:')));
  const blocks = ws.getAllBlocks(false).filter((b) => b.isEnabled());
  const sets = blocks.filter((b) => b.type === 'variables_set');
  const calls = blocks.filter((b) => b.type === 'procedures_callnoreturn' || b.type === 'procedures_callreturn');
  for (const b of blocks) if (/^comp_scr_ask/.test(b.type) && b.getFieldValue('KIND') !== 'n') vars.add(b.getFieldValue('VAR'));
  const defs = blocks.filter((b) => b.type === 'procedures_defnoreturn' || b.type === 'procedures_defreturn');
  for (let before = -1; before !== vars.size; ) {
    before = vars.size;
    for (const b of sets) if (givesText(b.getInputTargetBlock('VALUE'), vars)) vars.add(b.getFieldValue('VAR'));
    for (const c of calls) {
      const params = (defs.find((d) => d.getFieldValue('NAME') === c.getFieldValue('NAME')) as any)?.getVarModels() as Blockly.VariableModel[] | undefined;
      params?.forEach((v, i) => givesText(c.getInputTargetBlock('ARG' + i), vars) && vars.add(v.getId()));
    }
  }
  return vars;
}
/** The value of an input, turned into a text. */
const asText = (b: Blockly.Block, g: Gen, input: string) => {
  useTexte(g);
  return `texte(${g.value(b, input, Order.NONE, '""')})`;
};
const useNumberIn = (g: Gen) => g.definitions.set('versNombre', `// "2,5" → 2.5 (virgule ou point)
float versNombre(String s) { s.replace(',', '.'); s.trim(); return s.toFloat(); }`);

export const arduino = new ArduinoGenerator();
export const reservedName = (n: string): boolean => (arduino as any).RESERVED_WORDS_.split(',').some((w: string) => w.toLowerCase() === n.toLowerCase());

const f = arduino.forBlock as Record<string, (b: Blockly.Block, g: Gen) => string | Val | null>;

/** Blocks where the user picks a pin number: on the ESP32, « 13 » is D13 (and D13 is another pin in the simulator). */
const rawPin = (b: Blockly.Block, field: string): string => {
  const v = String(b.getFieldValue(field));
  if (!onEsp()) return v;
  return espPin(v) ?? v;
};
/** A pin given by a value: « D13 » when it is written there, a computed number otherwise. */
const pinValue = (b: Blockly.Block, g: Gen): string => {
  const v = g.value(b, 'PIN', Order.NONE);
  if (!onEsp()) return v;
  return espPin(v) ?? (espCode() ? v : `broche(${v})`);
};
const outputPin = (g: Gen, pin: string) => g.setups.set('pin' + pin, `pinMode(${pin}, OUTPUT);`);

/* ---- Arduino ---- */
f['arduino_programme'] = (b, g) => {
  const note = (b as any).getCommentText?.() as string | null;
  if (note && note.trim()) g.definitions.set('note:' + b.id, note.trim().split('\n').map((l) => '// ' + l.trim()).join('\n'));
  g.mainSetup = g.statementToCode(b, 'SETUP');
  g.mainLoop = g.statementToCode(b, 'LOOP');
  return '';
};
f['groupe_blocs'] = (b, g) => {
  const inside = g.statementToCode(b, 'DO'), pad = new RegExp('^' + g.INDENT, 'gm');
  return inside.trim() ? `// ── ${String(b.getFieldValue('NAME')).replace(/\\+$/, '')} ──\n${inside.replace(pad, '')}` : '';
};
f['arduino_led'] = (b, g) => {
  const pin = rawPin(b, 'PIN');
  outputPin(g, pin);
  return `digitalWrite(${pin}, ${b.getFieldValue('STATE')});\n`;
};
f['arduino_digital_write'] = (b, g) =>
  `digitalWrite(${pinValue(b, g)}, ${b.getFieldValue('STATE')});\n`;
f['arduino_pin_mode'] = (b, g) =>
  `pinMode(${pinValue(b, g)}, ${b.getFieldValue('MODE')});\n`;
f['arduino_analog_write'] = (b, g) => {
  const pin = rawPin(b, 'PIN');
  outputPin(g, pin);
  return `analogWrite(${pin}, ${g.value(b, 'VALUE', Order.NONE)});\n`;
};
f['arduino_pin_number'] = (b) => [onEsp() ? rawPin(b, 'PIN').replace(/^D/, '') : rawPin(b, 'PIN'), Order.ATOMIC];
f['arduino_button'] = (b, g) => {
  const pin = rawPin(b, 'PIN');
  g.setups.set('pin' + pin, `pinMode(${pin}, INPUT_PULLUP);`);
  return [`(digitalRead(${pin}) == LOW)`, Order.ATOMIC];
};
f['arduino_button_var'] = (b, g) => [`(digitalRead(${pinValue(b, g)}) == LOW)`, Order.ATOMIC];
f['arduino_digital_read'] = (b, g) => [`(digitalRead(${pinValue(b, g)}) == HIGH)`, Order.ATOMIC];
f['arduino_analog_read'] = (b) => [`analogRead(${rawPin(b, 'PIN')})`, Order.POSTFIX];
f['arduino_delay'] = (b, g) => `delay(${g.value(b, 'MS', Order.NONE)});\n`;
/** Steps cut at each « attendre »: at every turn of loop(), the next step runs if its time has come. */
f['arduino_sequence'] = (b, g) => {
  const id = g.sequences++;
  const [etape, depuis, duree] = ['etape', 'depuis', 'duree'].map((n) => g.nameDB_!.getDistinctName(n + (id ? id + 1 : ''), Blockly.Names.NameType.VARIABLE));
  const steps = [''];
  for (let x = b.getInputTargetBlock('DO'); x; x = x.getNextBlock()) {
    if (x.type === 'arduino_delay' && x.isEnabled()) {
      steps[steps.length - 1] += g.scrub_(x, `${duree} = ${g.value(x, 'MS', Order.ASSIGNMENT)};\n`, true);
      steps.push('');
    } else steps[steps.length - 1] += g.blockToCode(x, true) as string;
  }
  if (steps.length > 1 && !steps[steps.length - 1]) steps.pop();
  const I = g.INDENT;
  const cases = steps.map((c, i) => `${I}${I}case ${i}: {\n${g.prefixLines(c, I.repeat(3))}${I}${I}${I}break;\n${I}${I}}\n`).join('');
  return `{  // en même temps que le reste : on n'attend pas, on regarde l'heure
${I}static byte ${etape} = 0;
${I}static unsigned long ${depuis} = 0, ${duree} = 0;
${I}if (millis() - ${depuis} >= ${duree}) {
${I}${I}${depuis} = millis();
${I}${I}${duree} = 0;
${I}${I}switch (${etape}) {
${g.prefixLines(cases, I)}${I}${I}}
${I}${I}${etape} = (${etape} + 1) % ${steps.length};
${I}}
}
`;
};
f['arduino_sleep'] = (b, g) => {
  const sec = g.value(b, 'S', Order.NONE, '8');
  if (code8266()) return `delay((unsigned long)(${sec}) * 1000);  // l'ESP8266 ralentit tout seul pendant une attente\n`;
  if (espCode()) return `esp_sleep_enable_timer_wakeup((uint64_t)(${sec}) * 1000000ULL);\nesp_light_sleep_start();  // veille légère : le programme continue après\n`;
  g.definitions.set('dormir', `// Veille profonde : le chien de garde (watchdog) réveille la carte
#include <avr/sleep.h>
#include <avr/wdt.h>
volatile bool veilleFinie = false;
ISR(WDT_vect) { veilleFinie = true; }
void dormir(float secondes) {
  unsigned long ms = secondes * 1000;
  if (Serial) Serial.flush();  // finir d'envoyer avant de dormir
  GPIOR0 = 1;  // (pour le simulateur : la carte dort)
  while (ms >= 16) {
    byte wdp; unsigned int pas;
    if (ms >= 8000) { wdp = (1 << WDP3) | (1 << WDP0); pas = 8000; }
    else if (ms >= 1000) { wdp = (1 << WDP2) | (1 << WDP1); pas = 1000; }
    else if (ms >= 250) { wdp = 1 << WDP2; pas = 250; }
    else { wdp = 0; pas = 16; }
    cli();
    MCUSR &= ~(1 << WDRF);
    WDTCSR = (1 << WDCE) | (1 << WDE);
    WDTCSR = (1 << WDIE) | wdp;
    sei();
    veilleFinie = false;
    set_sleep_mode(SLEEP_MODE_PWR_DOWN);
    sleep_enable();
    while (!veilleFinie) sleep_cpu();
    sleep_disable();
    wdt_disable();
    ms -= pas;
  }
  GPIOR0 = 0;
  delay(ms);
}`);
  return `dormir(${sec});\n`;
};
f['arduino_millis'] = (b) => {
  // next to a variable that counts in « unsigned long », the exact time (a float loses the milliseconds after 4 hours)
  const p = b.getParent(), exact = (x: Blockly.Block | null) => x?.type === 'variables_get' && cType(x.getFieldValue('VAR')) === 'unsigned long';
  if (p?.type === 'variables_set' && cType(p.getFieldValue('VAR')) === 'unsigned long' || (p?.type === 'math_arithmetic' || p?.type === 'logic_compare') && [p.getInputTargetBlock('A'), p.getInputTargetBlock('B')].some(exact)) return ['millis()', Order.POSTFIX];
  return ['(float)millis()', Order.PREFIX];
};
f['arduino_random_seed'] = () => `randomSeed(analogRead(${chip() === '8266' ? 'A0' : 'A5'}) + micros());\n`;
f['arduino_tone'] = (b, g) => `tone(${rawPin(b, 'PIN')}, ${g.value(b, 'FREQ', Order.NONE, '440')});\n`;
f['arduino_tone_duration'] = (b, g) => {
  const pin = rawPin(b, 'PIN');
  const d = g.value(b, 'DURATION', Order.NONE, '200');
  return `tone(${pin}, ${g.value(b, 'FREQ', Order.NONE, '440')}, ${d});\ndelay(${d});\n`;
};
f['arduino_no_tone'] = (b) => `noTone(${rawPin(b, 'PIN')});\n`;
f['arduino_note'] = (b) => [b.getFieldValue('NOTE'), Order.ATOMIC];
f['arduino_serial_print'] = (b, g) => {
  g.setups.set('serial', 'Serial.begin(9600);');
  useTexte(g);
  return `Serial.println(texte(${g.value(b, 'TEXT', Order.NONE, '""')}));\n`;
};

f['serial_plot'] = (b, g) => {
  g.setups.set('serial', 'Serial.begin(9600);');
  // format of the Arduino serial plotter: nom:valeur,nom:valeur then a new line
  const pairs: string[] = [];
  for (const k of [1, 2, 3]) {
    const name = String(b.getFieldValue('N' + k) ?? '').trim().replace(/[^\w\u00C0-\u017F-]/g, '_');
    if (!name || !b.getInputTargetBlock('V' + k)) continue;
    pairs.push(`Serial.print(${g.quote_((pairs.length ? ',' : '') + name + ':')}); Serial.print(${g.value(b, 'V' + k, Order.NONE, '0')});`);
  }
  return pairs.length ? pairs.join(' ') + ' Serial.println();\n' : '';
};

/* ---- Afficheur 7 segments sur 2 x 74HC595 ---- */
function displayHelpers(g: Gen, data: string, clock: string, latch: string) {
  g.definitions.set(
    'afficheur',
    `// Afficheur 7 segments 2 chiffres via deux 74HC595 (bit 0 = segment A ... bit 6 = G)
const byte CHIFFRES_7SEG[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};
const int AFF_DATA = ${data};
const int AFF_HORLOGE = ${clock};
const int AFF_VERROU = ${latch};

void envoyerAfficheur(byte unites, byte dizaines) {
  digitalWrite(AFF_VERROU, LOW);
  shiftOut(AFF_DATA, AFF_HORLOGE, MSBFIRST, unites);
  shiftOut(AFF_DATA, AFF_HORLOGE, MSBFIRST, dizaines);
  digitalWrite(AFF_VERROU, HIGH);
}

void afficherNombre(long n) {
  n = constrain(n, 0, 99);
  envoyerAfficheur(CHIFFRES_7SEG[n % 10], n >= 10 ? CHIFFRES_7SEG[n / 10] : 0);
}

void afficherTirets() {
  envoyerAfficheur(0x40, 0x40);
}`,
  );
  outputPin(g, data);
  outputPin(g, clock);
  outputPin(g, latch);
}
f['arduino_display_setup'] = (b, g) => {
  displayHelpers(g, rawPin(b, 'DATA'), rawPin(b, 'CLOCK'), rawPin(b, 'LATCH'));
  return '';
};
function ensureDisplay(b: Blockly.Block, g: Gen) {
  if (g.definitions.has('afficheur')) return;
  const setup = b.workspace.getBlocksByType('arduino_display_setup', false).find((x) => x.isEnabled());
  if (setup) f['arduino_display_setup'](setup, g);
  else displayHelpers(g, 'A1', 'A2', 'A3');
}
f['arduino_display_number'] = (b, g) => {
  ensureDisplay(b, g);
  return `afficherNombre(${g.value(b, 'NUM', Order.NONE)});\n`;
};
f['arduino_display_text'] = (b, g) => {
  ensureDisplay(b, g);
  return 'afficherTirets();\n';
};

/* ---- Listes ---- */
const listIndex = (b: Blockly.Block, g: Gen) =>
  `(int)constrain(${g.value(b, 'INDEX', Order.ADDITIVE, '1')} - 1, 0, ${LIST_SIZE - 1})`;
f['liste_remplir'] = (b, g) => {
  const list = g.varName(b, 'LIST');
  const values = String(b.getFieldValue('VALUES'))
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter((s) => /^-?\d+(\.\d+)?$/.test(s))
    .slice(0, LIST_SIZE);
  return values.map((v, i) => `${list}[${i}] = ${v};`).join(' ') + '\n';
};
f['liste_set'] = (b, g) => `${g.varName(b, 'LIST')}[${listIndex(b, g)}] = ${g.value(b, 'VALUE', Order.ASSIGNMENT)};\n`;
f['liste_get'] = (b, g) => [`${g.varName(b, 'LIST')}[${listIndex(b, g)}]`, Order.POSTFIX];

/* ---- Logique ---- */
f['controls_if'] = (b, g) => {
  let n = 0;
  let code = '';
  do {
    const cond = g.value(b, 'IF' + n, Order.NONE, 'false');
    code += (n > 0 ? ' else ' : '') + `if (${cond}) {\n${g.statementToCode(b, 'DO' + n)}}`;
    n++;
  } while (b.getInput('IF' + n));
  if (b.getInput('ELSE')) code += ` else {\n${g.statementToCode(b, 'ELSE')}}`;
  return code + '\n';
};
const CMP: Record<string, [string, number]> = {
  EQ: ['==', Order.EQUALITY], NEQ: ['!=', Order.EQUALITY], LT: ['<', Order.RELATIONAL],
  LTE: ['<=', Order.RELATIONAL], GT: ['>', Order.RELATIONAL], GTE: ['>=', Order.RELATIONAL],
};
f['logic_compare'] = (b, g) => {
  const [op, order] = CMP[b.getFieldValue('OP')];
  // Texts: compare the letters, not where they are in memory ("a" == "a" is false in C++)
  const isText = ['A', 'B'].some((k) => givesText(b.getInputTargetBlock(k), g.textVars));
  if (isText) {
    useTexte(g);
    return [`texte(${g.value(b, 'A', Order.NONE, '""')}) ${op} texte(${g.value(b, 'B', Order.NONE, '""')})`, order];
  }
  return [`${g.value(b, 'A', order)} ${op} ${g.value(b, 'B', order)}`, order];
};
f['logic_operation'] = (b, g) => {
  const and = b.getFieldValue('OP') === 'AND';
  const order = and ? Order.LOGICAL_AND : Order.LOGICAL_OR;
  return [`${g.value(b, 'A', order, 'false')} ${and ? '&&' : '||'} ${g.value(b, 'B', order, 'false')}`, order];
};
f['logic_ternary'] = (b, g) => [`(${g.value(b, 'IF', Order.CONDITIONAL, 'false')} ? ${g.value(b, 'THEN', Order.CONDITIONAL, '0')} : ${g.value(b, 'ELSE', Order.CONDITIONAL, '0')})`, Order.ATOMIC];
f['logic_negate'] = (b, g) => [`!${g.value(b, 'BOOL', Order.PREFIX, 'true')}`, Order.PREFIX];
f['logic_boolean'] = (b) => [b.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false', Order.ATOMIC];

/* ---- Boucles ---- */
f['controls_repeat_ext'] = (b, g) => {
  const i = g.nameDB_!.getDistinctName('compteur', Blockly.Names.NameType.VARIABLE);
  return `for (long ${i} = 0; ${i} < ${g.value(b, 'TIMES', Order.RELATIONAL)}; ${i}++) {\n${g.statementToCode(b, 'DO')}}\n`;
};
f['controls_whileUntil'] = (b, g) => {
  const until = b.getFieldValue('MODE') === 'UNTIL';
  let cond = g.value(b, 'BOOL', until ? Order.PREFIX : Order.NONE, 'false');
  if (until) cond = '!' + cond;
  return `while (${cond}) {\n${g.statementToCode(b, 'DO')}}\n`;
};
f['controls_for'] = (b, g) => {
  const v = g.varName(b);
  const from = g.value(b, 'FROM', Order.ASSIGNMENT);
  const to = g.value(b, 'TO', Order.RELATIONAL);
  const by = g.value(b, 'BY', Order.ASSIGNMENT, '1');
  return `for (${v} = ${from}; ${v} <= ${to}; ${v} += ${by}) {\n${g.statementToCode(b, 'DO')}}\n`;
};
f['controls_flow_statements'] = (b) => (b.getFieldValue('FLOW') === 'BREAK' ? 'break;\n' : 'continue;\n');

/* ---- Maths ---- */
/** The whole number that places or sizes something on a screen: it can follow the editor on the real board. */
export const onScreen = (b: Blockly.Block): boolean => {
  const p = b.getParent(), n = p?.inputList.find((i) => i.connection?.targetBlock() === b)?.name ?? '';
  return !!p && /^(X|Y|X1|Y1|X2|Y2|W|H|R|COL|ROW)$/.test(n) && state.circuit.parts.some((q) => q.id === p.getFieldValue('PART') && ['lcd', 'oled', 'tft'].includes(q.type)) && Number.isInteger(Number(b.getFieldValue('NUM')));
};
f['math_number'] = (b, g) => {
  const k = g.live?.indexOf(b.id) ?? -1;
  if (k >= 0) return [onScreen(b) ? `int(suiviNombres[${k}])` : `suiviNombres[${k}]`, Order.ATOMIC];
  const n = Number(b.getFieldValue('NUM'));
  return [String(n), n < 0 ? Order.PREFIX : Order.ATOMIC];
};
const ARITH: Record<string, [string, number]> = {
  ADD: [' + ', Order.ADDITIVE], MINUS: [' - ', Order.ADDITIVE],
  MULTIPLY: [' * ', Order.MULTIPLICATIVE], DIVIDE: [' / ', Order.MULTIPLICATIVE],
};
f['math_arithmetic'] = (b, g) => {
  const op = b.getFieldValue('OP');
  if (op === 'POWER') return [`pow(${g.value(b, 'A', Order.NONE)}, ${g.value(b, 'B', Order.NONE)})`, Order.POSTFIX];
  const [sym, order] = ARITH[op];
  // (float): in C++, 7 / 2 would give 3 with whole numbers; here it gives 3.5
  if (op === 'DIVIDE') return [`${g.value(b, 'A', order)} / (float)${g.value(b, 'B', Order.PREFIX)}`, order];
  return [g.value(b, 'A', order) + sym + g.value(b, 'B', order + (op === 'MINUS' ? -0.5 : 0)), order];
};
f['math_random_int'] = (b, g) =>
  [`random(${g.value(b, 'FROM', Order.NONE)}, ${g.value(b, 'TO', Order.ADDITIVE)} + 1)`, Order.POSTFIX];
f['math_modulo'] = (b, g) => whole(b)
  ? [`${g.value(b, 'DIVIDEND', Order.MULTIPLICATIVE)} % ${g.value(b, 'DIVISOR', Order.PREFIX)}`, Order.MULTIPLICATIVE]
  : [`fmod(${g.value(b, 'DIVIDEND', Order.NONE)}, ${g.value(b, 'DIVISOR', Order.NONE)})`, Order.POSTFIX];
f['math_single'] = (b, g) => {
  const x = g.value(b, 'NUM', Order.NONE);
  const fn: Record<string, string> = {
    ROOT: `sqrt(${x})`, ABS: `fabs(${x})`, NEG: `-(${x})`, LN: `log(${x})`,
    LOG10: `log10(${x})`, EXP: `exp(${x})`, POW10: `pow(10, ${x})`,
  };
  return [fn[b.getFieldValue('OP')] ?? x, Order.PREFIX];
};
f['math_round'] = (b, g) => {
  const fn = { ROUND: 'round', ROUNDUP: 'ceil', ROUNDDOWN: 'floor' }[b.getFieldValue('OP') as string] ?? 'round';
  return [`${fn}(${g.value(b, 'NUM', Order.NONE)})`, Order.POSTFIX];
};
f['math_trig'] = (b, g) => {
  // Arduino works in radians for sin/cos/tan and returns radians for asin/acos/atan: the block works in degrees
  const x = g.value(b, 'NUM', Order.NONE);
  const op = b.getFieldValue('OP') as string;
  const inverse: Record<string, string> = { ASIN: 'asin', ACOS: 'acos', ATAN: 'atan' };
  if (inverse[op]) return [`degrees(${inverse[op]}(${x}))`, Order.POSTFIX];
  return [`${op.toLowerCase()}(radians(${x}))`, Order.POSTFIX];
};
f['math_map'] = (b, g) =>
  [`map(${g.value(b, 'VALUE', Order.NONE)}, ${g.value(b, 'FROM_LOW', Order.NONE)}, ${g.value(b, 'FROM_HIGH', Order.NONE)}, ${g.value(b, 'TO_LOW', Order.NONE)}, ${g.value(b, 'TO_HIGH', Order.NONE)})`, Order.POSTFIX];
f['math_constrain'] = (b, g) =>
  [`constrain(${g.value(b, 'VALUE', Order.NONE)}, ${g.value(b, 'LOW', Order.NONE)}, ${g.value(b, 'HIGH', Order.NONE)})`, Order.POSTFIX];

/* ---- Texte ---- */
f['text'] = (b, g) => [g.quote_(b.getFieldValue('TEXT')), Order.ATOMIC];
f['text_join'] = (b, g) => {
  const n = (b as any).itemCount_ ?? 0;
  if (!n) return ['""', Order.ATOMIC];
  const parts: string[] = [];
  useTexte(g);
  for (let i = 0; i < n; i++) parts.push(`texte(${g.value(b, 'ADD' + i, Order.NONE, '""')})`);
  return [parts.join(' + '), Order.ADDITIVE];
};

/* ---- Variables ---- */
f['variables_get'] = (b, g) => {
  // a text where a number is expected: the number written in it
  const check = b.outputConnection?.targetConnection?.getCheck();
  if (g.textVars.has(b.getFieldValue('VAR')) && check && !check.includes('String')) {
    useNumberIn(g);
    return [`versNombre(${g.varName(b)})`, Order.POSTFIX];
  }
  return [g.varName(b), Order.ATOMIC];
};
f['variables_set'] = (b, g) => g.textVars.has(b.getFieldValue('VAR')) ? `${g.varName(b)} = ${asText(b, g, 'VALUE')};\n` : `${g.varName(b)} = ${g.value(b, 'VALUE', Order.ASSIGNMENT)};\n`;
f['math_change'] = (b, g) => {
  if (!g.textVars.has(b.getFieldValue('VAR'))) return `${g.varName(b)} += ${g.value(b, 'DELTA', Order.ASSIGNMENT, '1')};\n`;
  useNumberIn(g);
  useTexte(g);
  return `${g.varName(b)} = texte(versNombre(${g.varName(b)}) + ${g.value(b, 'DELTA', Order.ADDITIVE, '1')});\n`;
};

/* ---- Fonctions ---- */
function procedureDef(b: Blockly.Block, g: Gen) {
  const name = g.getProcedureName(b.getFieldValue('NAME'));
  const args = (b as any).getVarModels().map((v: Blockly.VariableModel) => (g.textVars.has(v.getId()) ? 'String ' : (cType(v.getId()) ?? 'float') + ' ') + g.getVariableName(v.getId()));
  const type = b.type !== 'procedures_defreturn' ? 'void' : returnsText(b.workspace, b.getFieldValue('NAME'), g.textVars) ? 'String' : cType('imp_' + String(b.data ?? '').replace(/^c:/, '').replace(' ', '-') + ':') ?? 'float';
  const ret = type === 'void' ? '' : type === 'String' ? asText(b, g, 'RETURN') : g.value(b, 'RETURN', Order.NONE);
  let body = g.statementToCode(b, 'STACK');
  if (type !== 'void') body += `${g.INDENT}return ${ret};\n`;
  const sig = `${type} ${name}(${args.join(', ')})`;
  g.prototypes.set(name, sig + ';');
  g.functions.set(name, `${sig} {\n${body}}`);
  return null;
}
f['procedures_defnoreturn'] = procedureDef as any;
f['procedures_defreturn'] = procedureDef as any;
function call(b: Blockly.Block, g: Gen) {
  const name = g.getProcedureName(b.getFieldValue('NAME'));
  const n = (b as any).getVars().length;
  const args: string[] = [];
  const def = Blockly.Procedures.getDefinition(b.getFieldValue('NAME'), b.workspace) as any;
  const params: Blockly.VariableModel[] = def?.getVarModels() ?? [];
  for (let i = 0; i < n; i++) args.push(params[i] && g.textVars.has(params[i].getId()) ? asText(b, g, 'ARG' + i) : g.value(b, 'ARG' + i, Order.NONE));
  return `${name}(${args.join(', ')})`;
}
f['procedures_callnoreturn'] = (b, g) => call(b, g) + ';\n';
f['procedures_callreturn'] = (b, g) => [call(b, g), Order.POSTFIX];
f['procedures_ifreturn'] = (b, g) => {
  const cond = g.value(b, 'CONDITION', Order.NONE, 'false');
  const hasValue = (b as any).hasReturnValue_;
  const root = b.getRootBlock();
  const v = !hasValue ? '' : ' ' + (returnsText(b.workspace, root.getFieldValue('NAME') ?? '', g.textVars) ? asText(b, g, 'VALUE') : g.value(b, 'VALUE', Order.NONE));
  return `if (${cond}) {\n${g.INDENT}return${v};\n}\n`;
};

/* ------------------------------------------------------------------ */
/* Text helper: numbers without useless decimals, French comma        */
/* ------------------------------------------------------------------ */
function useTexte(g: Gen) {
  if (g.definitions.has('texte')) return;
  g.definitions.set(
    'texte',
    `// Transforme un nombre en texte : 3 → "3", 2.5 → "2,5"
String texte(const String &s) { return s; }
String texte(const char *s) { return String(s); }
String texte(double x) {
  if (x == (long)x) return String((long)x);
  String s = String(x, 2);
  if (s.endsWith("0")) s.remove(s.length() - 1);
  s.replace('.', ',');
  return s;
}${g.ws?.getAllVariables().some((v) => /^(?!float)/.test(cType(v.getId()) ?? 'float')) ? `
// les nombres entiers, sans rien perdre même quand ils sont très grands
${['int', 'unsigned int', 'long', 'unsigned long', 'byte', 'bool'].map((k) => `String texte(${k} n) { return String(n); }`).join('\n')}` : ''}`,
  );
}

/* ------------------------------------------------------------------ */
/* Components used by name: the pins come from the circuit's wires    */
/* ------------------------------------------------------------------ */
type SimKey = 'leds' | 'buttons' | 'buzzers' | 'pots' | 'displays' | 'servos' | 'ultrasonics' | 'lcds' | 'oleds' | 'rgbs' | 'lights' | 'temps';
function comp<K extends SimKey>(b: Blockly.Block, key: K): any | null {
  const id = b.getFieldValue('PART');
  return (state.sim?.[key] as any[] | undefined)?.find((x) => x.id === id) ?? null;
}
function partName(b: Blockly.Block) {
  const p = state.circuit.parts.find((x) => x.id === b.getFieldValue('PART'));
  return p ? state.label(p) : 'composant';
}
const notWired = (b: Blockly.Block) => `// ⚠ ${partName(b)} n’est pas (bien) branché dans le montage\n`;
const notWiredVal = (b: Blockly.Block): Val => [`0.0 /* ⚠ ${partName(b)} pas branché */`, Order.ATOMIC];

f['comp_led'] = (b, g) => {
  const c = comp(b, 'leds');
  if (c?.pin == null) return notWired(b);
  outputPin(g, pinName(c.pin));
  return `digitalWrite(${pinName(c.pin)}, ${b.getFieldValue('STATE')});\n`;
};
f['comp_led_pwm'] = (b, g) => {
  const c = comp(b, 'leds');
  if (c?.pin == null) return notWired(b);
  outputPin(g, pinName(c.pin));
  return `analogWrite(${pinName(c.pin)}, constrain(${g.value(b, 'VALUE', Order.MULTIPLICATIVE)} * 255 / 100, 0, 255));\n`;
};
f['comp_button'] = (b, g) => {
  const c = comp(b, 'buttons');
  if (!c) return notWiredVal(b);
  const pin = pinName(c.pin);
  g.setups.set('pin' + pin, `pinMode(${pin}, ${c.activeLow ? 'INPUT_PULLUP' : 'INPUT'});`);
  return [`(digitalRead(${pin}) == ${c.activeLow ? 'LOW' : 'HIGH'})`, Order.ATOMIC];
};
f['comp_pot_turn'] = (b, g) => {
  const c = comp(b, 'pots');
  if (!c) return notWiredVal(b);
  const pin = 'A' + c.channel;
  const v = 'potCran_' + pin;
  g.definitions.set('potcran', `// Un potentiomètre utilisé comme molette : 8 crans sur le tour, avec une marge pour ne pas trembler
bool potCran(uint8_t broche, int &cran, int sens) {
  int v = analogRead(broche);
  if (cran < 0) cran = v / 128;
  if (sens > 0 && v > (cran + 1) * 128 + 20) { cran++; return true; }
  if (sens < 0 && v < cran * 128 - 20) { cran--; return true; }
  return false;
}`);
  g.definitions.set('potcran_' + pin, `int ${v} = -1;`);
  return [`potCran(${pin}, ${v}, ${Number(b.getFieldValue('DIR')) < 0 ? -1 : 1})`, Order.ATOMIC];
};
f['comp_tone'] = (b, g) => {
  const c = comp(b, 'buzzers');
  if (!c) return notWired(b);
  const d = g.value(b, 'DURATION', Order.NONE, '200');
  return `tone(${pinName(c.pin)}, ${g.value(b, 'FREQ', Order.NONE, '440')}, ${d});\ndelay(${d});\n`;
};
f['comp_no_tone'] = (b) => {
  const c = comp(b, 'buzzers');
  return c ? `noTone(${pinName(c.pin)});\n` : notWired(b);
};
/** The reading of a sensor calibrated on the real board (« Étalonner les capteurs »), or null. */
function calibrated(b: Blockly.Block, g: Gen, channel: number): string | null {
  const cal = state.circuit.parts.find((x) => x.id === b.getFieldValue('PART'))?.cal;
  if (cal?.lo === undefined || cal.hi === undefined || cal.lo === cal.hi) return null;
  g.definitions.set('etalon', `// Capteur étalonné sur la vraie carte : bas = lecture à 0 %, haut = lecture à 100 %
float etalon(int lecture, int bas, int haut) {
  float p = (lecture - bas) * 100.0 / (haut - bas);
  return p < 0 ? 0 : p > 100 ? 100 : p;
}`);
  return `etalon(analogRead(${pinName(A + channel)}), ${cal.lo}, ${cal.hi})`;
}
f['comp_pot'] = (b, g) => {
  const c = comp(b, 'pots');
  const e = c && calibrated(b, g, c.channel);
  if (e) return [`(int)(${e} * 10.23 + 0.5)`, Order.ATOMIC];
  return c ? [`analogRead(${pinName(A + c.channel)})`, Order.POSTFIX] : notWiredVal(b);
};
f['comp_light'] = (b, g) => {
  const c = comp(b, 'lights');
  const e = c && calibrated(b, g, c.channel);
  if (e) return [e, Order.POSTFIX];
  // The module's output voltage goes down when there is more light.
  return c ? [`(100 - analogRead(${pinName(A + c.channel)}) * 100.0 / 1023)`, Order.ATOMIC] : notWiredVal(b);
};
/* ---- Accéléromètre MPU6050 (I2C) ---- */
function useMpu(g: Gen) {
  const adr = state.circuit.parts.some((x) => x.type === 'rtc') ? '0x69' : '0x68';
  g.definitions.set('mpu', `// Accéléromètre MPU6050 sur I2C (adresse ${adr}${adr === '0x69' ? ' : sa broche AD0 va au 5V, car l’horloge prend 0x68' : ''})
#include <Wire.h>
const uint8_t MPU_ADR = ${adr};
float mpuAx = 0, mpuAy = 0, mpuAz = 1;  // en g (1 g = la pesanteur)
void mpuLire() {
  static unsigned long lu = 0;
  static bool pret = false;
  if (pret && millis() - lu < 15) return;  // une mesure toutes les 15 ms suffit
  lu = millis();
  if (!pret) {
    Wire.begin();
    Wire.beginTransmission(MPU_ADR); Wire.write(0x6B); Wire.write(0); Wire.endTransmission();  // réveil
    pret = true;
  }
  Wire.beginTransmission(MPU_ADR);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADR, (uint8_t)6);
  int16_t v[3];
  for (uint8_t i = 0; i < 3; i++) { v[i] = Wire.read() << 8; v[i] |= Wire.read(); }
  mpuAx = v[0] / 16384.0; mpuAy = v[1] / 16384.0; mpuAz = v[2] / 16384.0;
}
float mpuInclinaison(bool avant) {
  mpuLire();
  return avant ? atan2(-mpuAx, sqrt(mpuAy * mpuAy + mpuAz * mpuAz)) * 180 / PI : atan2(mpuAy, mpuAz) * 180 / PI;
}
float mpuTotale() { mpuLire(); return sqrt(mpuAx * mpuAx + mpuAy * mpuAy + mpuAz * mpuAz); }
bool mpuSecoue() { float t = mpuTotale(); return t > 1.6 || t < 0.4; }`);
}
f['comp_mpu_tilt'] = (b, g) => (mod(b) ? (useMpu(g), [`mpuInclinaison(${b.getFieldValue('AXIS') === 'P'})`, Order.POSTFIX]) : notWiredVal(b));
f['comp_mpu_shake'] = (b, g) => (mod(b) ? (useMpu(g), ['mpuSecoue()', Order.POSTFIX]) : ['false', Order.ATOMIC]);
f['comp_mpu_acc'] = (b, g) => {
  if (!mod(b)) return notWiredVal(b);
  useMpu(g);
  const a = b.getFieldValue('AXIS');
  return [a === 'T' ? 'mpuTotale()' : `(mpuLire(), mpuA${a.toLowerCase()})`, Order.POSTFIX];
};
/* ---- Afficheur 7 segments, 1 chiffre, branché en direct (cathode commune) ---- */
function useSeg7(g: Gen, m: Record<string, string>) {
  const anode = segList().find((x) => x.p.type === 'seg7')?.p.anode;
  g.definitions.set('seg7', `// Afficheur 7 segments ${anode ? 'à anode commune : COM au 5V (un segment s’allume avec LOW)' : 'à cathode commune : COM au GND'}, chaque segment par une résistance de 220 Ω
const uint8_t SEG7_BROCHES[8] = {${['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].map((k) => m[k]).join(', ')}};  // A B C D E F G et le point
// les segments allumés pour 0-9, A-F, puis le tiret (bit 0 = A … bit 6 = G)
const uint8_t SEG7_FORMES[17] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F, 0x77, 0x7C, 0x39, 0x5E, 0x79, 0x71, 0x40};
void seg7Afficher(int n) {
  uint8_t forme = (n >= 0 && n < 16) ? SEG7_FORMES[n] : SEG7_FORMES[16];
  for (uint8_t i = 0; i < 7; i++) digitalWrite(SEG7_BROCHES[i], ${anode ? '!' : ''}((forme >> i) & 1));
}
void seg7Eteindre() { for (uint8_t i = 0; i < 8; i++) digitalWrite(SEG7_BROCHES[i], ${anode ? 'HIGH' : 'LOW'}); }`);
  g.setups.set('seg7', 'for (uint8_t i = 0; i < 8; i++) pinMode(SEG7_BROCHES[i], OUTPUT);' + (anode ? '\n  seg7Eteindre();' : ''));
}
f['comp_seg7_digit'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useSeg7(g, m);
  if (segList().filter((x) => x.p.type === 'seg7').length > 1) { useSeg(g, 'nombre'); return `segNombre(${segIndex(b.getFieldValue('PART'))}, ${g.value(b, 'NUM', Order.NONE, '0')}, 0, false, "", 0);\n`; }
  return segFree(b, g) + `seg7Afficher((int)(${g.value(b, 'NUM', Order.NONE, '0')}));\n`;
};
f['comp_seg7_dp'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useSeg7(g, m);
  return `digitalWrite(SEG7_BROCHES[7], ${(b.getFieldValue('ON') === '1') !== !!segList().find((x) => x.p.id === b.getFieldValue('PART'))?.p.anode ? 'HIGH' : 'LOW'});\n`;
};
f['comp_seg7_clear'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  if (segList().filter((x) => x.p.type === 'seg7').length > 1) { useSeg(g); return `segEteindre(${segIndex(b.getFieldValue('PART'))});\n`; }
  useSeg7(g, m);
  return segFree(b, g) + 'seg7Eteindre();\n';
};
f['comp_rain'] = (b) => {
  const c = comp(b, 'lights');
  return c ? [`(100 - analogRead(${pinName(A + c.channel)}) * 100.0 / 1023)`, Order.ATOMIC] : notWiredVal(b);
};
f['comp_slide'] = (b) => {
  const c = comp(b, 'lights');
  return c ? [`analogRead(${pinName(A + c.channel)})`, Order.POSTFIX] : notWiredVal(b);
};
function useHx711(g: Gen, m: Record<string, string>) {
  g.definitions.set('hx711', `// Balance HX711 : DT sur la broche ${m.DT}, SCK sur la broche ${m.SCK}
const uint8_t HX_DT = ${m.DT}, HX_SCK = ${m.SCK};
const float HX_ECHELLE = ${state.circuit.parts.find((x) => x.type === 'hx711')?.cal?.scale?.toFixed(2) ?? '420.0'};  // unités par gramme : à mesurer avec un poids connu (Étalonner les capteurs)
long hxZero = 0;
long hxBrut() {
  unsigned long debut = millis();
  while (digitalRead(HX_DT) == HIGH) if (millis() - debut > 500) return hxZero;  // pas prêt
  long v = 0;
  for (uint8_t i = 0; i < 24; i++) {
    digitalWrite(HX_SCK, HIGH); delayMicroseconds(1);
    v = (v << 1) | digitalRead(HX_DT);
    digitalWrite(HX_SCK, LOW); delayMicroseconds(1);
  }
  digitalWrite(HX_SCK, HIGH); delayMicroseconds(1); digitalWrite(HX_SCK, LOW);  // gain 128
  if (v & 0x800000) v |= 0xFF000000;  // nombre négatif
  return v;
}
void hxTare() { long s = 0; for (uint8_t i = 0; i < 5; i++) s += hxBrut(); hxZero = s / 5; }
float hxPoids() { return (hxBrut() - hxZero) / HX_ECHELLE; }`);
  g.setups.set('hx711', 'pinMode(HX_DT, INPUT);\n  pinMode(HX_SCK, OUTPUT);\n  hxTare();  // ce qui est posé au démarrage fait zéro');
}
f['comp_hx711'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useHx711(g, m);
  return ['hxPoids()', Order.POSTFIX];
};
f['comp_hx711_tare'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useHx711(g, m);
  return 'hxTare();\n';
};
f['comp_soil'] = (b, g) => {
  const c = comp(b, 'lights');
  const e = c && calibrated(b, g, c.channel);
  if (e) return [e, Order.POSTFIX];
  // the voltage of the sensor goes down when the soil is wetter
  return c ? [`(100 - analogRead(${pinName(A + c.channel)}) * 100.0 / 1023)`, Order.ATOMIC] : notWiredVal(b);
};
for (const k of ['comp_sound', 'comp_gas', 'comp_flame']) {
  // these modules' output voltage goes up with the level
  f[k] = (b) => {
    const c = comp(b, 'lights');
    return c ? [`(analogRead(${pinName(A + c.channel)}) * 100.0 / 1023)`, Order.ATOMIC] : notWiredVal(b);
  };
}
f['comp_temp'] = (b, g) => {
  const c = comp(b, 'temps');
  if (!c) return notWiredVal(b);
  g.definitions.set('temperature', `// Capteur de température à thermistance (NTC 10 kΩ, bêta 3950)
float temperatureC(int broche) {
  float v = analogRead(broche);
  if (v < 1) v = 1;
  if (v > 1022) v = 1022;
  return 1 / (log(1 / (1023.0 / v - 1)) / 3950 + 1.0 / 298.15) - 273.15;
}`);
  return [`temperatureC(${pinName(A + c.channel)})`, Order.POSTFIX];
};
f['comp_rgb'] = (b, g) => {
  const c = comp(b, 'rgbs');
  if (!c) return notWired(b);
  const [r, gg, bl] = String(b.getFieldValue('COLOR')).split(',');
  return rgbCode(g, c, r, gg, bl);
};
f['comp_rgb_mix'] = (b, g) => {
  const c = comp(b, 'rgbs');
  if (!c) return notWired(b);
  return rgbCode(g, c, g.value(b, 'R', Order.NONE), g.value(b, 'G', Order.NONE), g.value(b, 'B', Order.NONE));
};
function rgbCode(g: Gen, c: any, r: string, gg: string, bl: string) {
  let code = '';
  for (const [pin, v] of [[c.r, r], [c.g, gg], [c.b, bl]] as [number | null, string][]) {
    if (pin === null) continue;
    outputPin(g, pinName(pin));
    code += `analogWrite(${pinName(pin)}, constrain(${v}, 0, 255));\n`;
  }
  return code;
}
f['comp_display'] = (b, g) => {
  const c = comp(b, 'displays');
  if (!c) return notWired(b);
  displayHelpers(g, pinName(c.data), pinName(c.clock), pinName(c.latch));
  if (state.sim!.displays.length > 1) { useSeg(g, 'nombre'); return `segNombre(${segIndex(c.id)}, ${g.value(b, 'NUM', Order.NONE, '0')}, 0, false, "", 0);\n`; }
  return segFree(b, g) + `afficherNombre(${g.value(b, 'NUM', Order.NONE)});\n`;
};

/* ---- Servo (own driver on Timer 1: no library needed) ---- */
f['comp_servo'] = (b, g) => {
  const c = comp(b, 'servos');
  if (!c) return notWired(b);
  if (code8266()) g.definitions.set('servo', `// Servomoteurs : impulsion de 0,5 à 2,4 ms, 50 fois par seconde
#include <Servo.h>
Servo servos[17];
void servoAttach(uint8_t broche) { servos[broche].attach(broche, 544, 2400); }
void servoWrite(uint8_t broche, float angle) { servos[broche].write((int)constrain(angle, 0, 180)); }`);
  // the library « Servo » in the program too: it takes the same timer, so the blocks go through it
  else if (!espCode() && b.workspace.getAllBlocks(false).some((x) => /^lib_/.test(x.type) && (x.saveExtraState?.() as any)?.header === 'Servo.h')) g.definitions.set('servo', `// Servomoteurs : impulsion de 0,5 à 2,4 ms, 50 fois par seconde (par la bibliothèque Servo)
#include <Servo.h>
Servo servos[MAX_SERVOS];
uint8_t servoBroches[MAX_SERVOS], servoNombre = 0;
void servoAttach(uint8_t broche) {
  if (servoNombre >= MAX_SERVOS) return;
  servoBroches[servoNombre] = broche;
  servos[servoNombre++].attach(broche, 544, 2400);
}
void servoWrite(uint8_t broche, float angle) {
  for (uint8_t i = 0; i < servoNombre; i++) if (servoBroches[i] == broche) servos[i].write((int)constrain(angle, 0, 180));
}`);
  else if (espCode()) g.definitions.set('servo', `// Servomoteurs : impulsion de 0,5 à 2,4 ms, 50 fois par seconde (le PWM de l'ESP32 s'en charge)
#if ESP_ARDUINO_VERSION_MAJOR < 3
uint8_t servoCanal[40], servoSuivant = 15;  // en partant de la fin : tone() et analogWrite() prennent les premiers
#endif
void servoAttach(uint8_t broche) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcAttach(broche, 50, 14);
#else
  servoCanal[broche] = servoSuivant--;
  ledcSetup(servoCanal[broche], 50, 14);
  ledcAttachPin(broche, servoCanal[broche]);
#endif
}
void servoWrite(uint8_t broche, float angle) {
  angle = constrain(angle, 0, 180);
  uint32_t valeur = (544 + angle * (2400 - 544) / 180) * 16384 / 20000;  // la part des 20 ms, sur 14 bits
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(broche, valeur);
#else
  ledcWrite(servoCanal[broche], valeur);
#endif
}`);
  else g.definitions.set('servo', `// Servomoteurs : impulsion de 0,5 à 2,4 ms toutes les 20 ms (Timer 1)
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
}`);
  const pin = pinName(c.pin);
  g.setups.set('servo' + pin, `servoAttach(${pin});`);
  return `servoWrite(${pin}, ${b.getInput('ANGLE') ? g.value(b, 'ANGLE', Order.NONE, '90') : '90'});\n`;
};

f['comp_servo_speed'] = (b, g) => {
  const code = f['comp_servo'](b, g) as string;  // the servo code, with a stop position
  if (!code.startsWith('servoWrite(')) return code;
  return code.replace(/, [^;]*\);\n$/, `, 90 + constrain(${g.value(b, 'SPEED', Order.NONE, '0')}, -100, 100) * 0.9);  // 90 = arrêt\n`);
};

/* ---- PCA9685 : 16 sorties PWM sur le bus I2C ---- */
function usePca(b: Blockly.Block, g: Gen): string | null {
  if (!mod(b)) return null;
  const all = state.circuit.parts.filter((p) => p.type === 'pca9685' && state.sim?.mods.some((m) => m.id === p.id)), n = all.length;
  const servo = b.workspace.getAllBlocks(false).some((x) => x.type === 'comp_pca_servo' && x.isEnabled());
  g.definitions.set('pca', `// Carte PCA9685 : 16 sorties sur 2 fils (I2C). ${servo ? '50 impulsions par seconde, comme il faut aux servomoteurs' : '1000 impulsions par seconde : les LED ne scintillent pas'}
#include <Wire.h>
const uint8_t PCA_ADRESSES[${n}] = {${all.map((p) => hexByte(p.i2cAddr ?? 0x40)).join(', ')}};
void pcaRegistre(uint8_t c, uint8_t registre, uint8_t v) {
  Wire.beginTransmission(PCA_ADRESSES[c]);
  Wire.write(registre);
  Wire.write(v);
  Wire.endTransmission();
}
void pcaSortie(uint8_t c, int sortie, int part) {  // part : de 0 (éteint) à 4096 (allumé tout le temps)
  if (sortie < 0 || sortie > 15) return;
  part = constrain(part, 0, 4096);
  Wire.beginTransmission(PCA_ADRESSES[c]);
  Wire.write(0x06 + 4 * sortie);  // 4 registres par sortie : début et fin de l'impulsion
  Wire.write(0);
  Wire.write(part == 4096 ? 0x10 : 0);
  Wire.write(part & 0xFF);
  Wire.write(part == 0 ? 0x10 : (part >> 8) & 0x0F);
  Wire.endTransmission();
}
${servo ? `void pcaServo(uint8_t c, int sortie, float angle) {  // 0 à 180 degrés : impulsion de 0,5 à 2,4 ms toutes les 20 ms
  pcaSortie(c, sortie, (544 + constrain(angle, 0, 180) * (2400 - 544) / 180) * 4096 / 20000);
}
` : ''}void pcaCouper(uint8_t c) { for (uint8_t i = 0; i < 16; i++) pcaSortie(c, i, 0); }
void pcaDemarrer() {
  Wire.begin();
  for (uint8_t c = 0; c < ${n}; c++) {
    pcaRegistre(c, 0x00, 0x10);  // endormie : on ne règle la fréquence que comme ça
    pcaRegistre(c, 0xFE, ${servo ? 121 : 5});    // 25 MHz / 4096 / ${servo ? '122 = 50' : '6 = 1017'} fois par seconde
    pcaRegistre(c, 0x00, 0x20);  // réveillée, les registres avancent tout seuls
    delay(1);
    pcaCouper(c);
  }
}`);
  g.setups.set('pca', 'pcaDemarrer();');
  return String(all.findIndex((p) => p.id === b.getFieldValue('PART')));
}
f['comp_pca_servo'] = (b, g) => {
  const c = usePca(b, g);
  return c === null ? notWired(b) : `pcaServo(${c}, ${g.value(b, 'N', Order.NONE, '0')}, ${g.value(b, 'ANGLE', Order.NONE, '90')});\n`;
};
f['comp_pca_level'] = (b, g) => {
  const c = usePca(b, g);
  return c === null ? notWired(b) : `pcaSortie(${c}, ${g.value(b, 'N', Order.NONE, '0')}, constrain(${g.value(b, 'VALUE', Order.NONE, '0')}, 0, 100) * 4096L / 100);\n`;
};
f['comp_pca_off'] = (b, g) => {
  const c = usePca(b, g);
  return c === null ? notWired(b) : `pcaCouper(${c});\n`;
};

/* ---- Capteur ultrason HC-SR04 ---- */
f['comp_distance'] = (b, g) => {
  const c = comp(b, 'ultrasonics');
  if (!c) return notWiredVal(b);
  g.definitions.set('distance', `// Capteur ultrason HC-SR04 : distance en cm (400 si rien n’est détecté)
float distanceCm(int trig, int echo) {
  digitalWrite(trig, LOW);
  delayMicroseconds(2);
  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);
  unsigned long duree = pulseIn(echo, HIGH, 30000UL);
  return duree == 0 ? 400 : duree / 58.0;
}`);
  const t = pinName(c.trig);
  const e = pinName(c.echo);
  g.setups.set('pin' + t, `pinMode(${t}, OUTPUT);`);
  g.setups.set('pin' + e, `pinMode(${e}, INPUT);`);
  return [`distanceCm(${t}, ${e})`, Order.POSTFIX];
};

/* ---- Accents for the screens: the letters of the program that they do not know are drawn (letters.ts) ---- */
function useSansAccent(g: Gen) {
  g.definitions.set('sansAccent', `// Lettres spéciales du programme : elles ont leur dessin. Les autres accents perdent le leur (ã → a)
const uint8_t LETTRES_NB = @LETTRES_NB@;
const uint16_t LETTRES[] PROGMEM = {@LETTRES_CODES@
const char LETTRES_BASES[] PROGMEM = @LETTRES_BASES@;
const char LETTRES_LATIN[] PROGMEM = "AAAAAAACEEEEIIIIDNOOOOOxOUUUUYTsaaaaaaaceeeeiiiidnooooo/ouuuuyty";
// Lit la lettre numéro i du texte (un accent tient sur 2 octets, € et → sur 3).
// Rend son code, 0xDF pour °, ou 0x80 + son rang dans LETTRES
uint8_t lireLettre(const String &s, unsigned int &i) {
  uint8_t a = s[i];
  if (a < 0xC0) return a;
  uint8_t suite = a >= 0xF0 ? 3 : a >= 0xE0 ? 2 : 1;
  uint16_t u = a & (0x3F >> suite);
  while (suite-- && i + 1 < s.length()) u = (u << 6) | (s[++i] & 0x3F);
  if (u == 0xB0) return 0xDF;
  for (uint8_t k = 0; k < LETTRES_NB; k++) if (pgm_read_word(&LETTRES[k]) == u) return 0x80 + k;
  if (u >= 0xC0 && u <= 0xFF) return pgm_read_byte(&LETTRES_LATIN[u - 0xC0]);
  if (u == 0x2019) return '\\'';
  if (u == 0x2013 || u == 0x2014) return '-';
  if (u == 0xAB || u == 0xBB) return '"';
  return '?';
}
uint8_t lettreSimple(uint8_t c) { return c >= 0x80 && c < 0x80 + LETTRES_NB ? pgm_read_byte(&LETTRES_BASES[c - 0x80]) : c; }`);
}

/* ---- Écrans LCD (module I2C PCF8574, ou 16 broches) ---- */
const hexAddr = (n: number) => '0x' + n.toString(16).toUpperCase();
const partOf = (id: string) => state.circuit.parts.find((p) => p.id === id);
/** The LCDs the program writes on (all those of the circuit when it does not say). */
function lcdList(g: Gen) {
  const all = state.sim?.lcds ?? [];
  const used = all.filter((l) => g.screens.has(l.id));
  return (used.length ? used : all.slice(0, 1)).map((l) => {
    const p = partOf(l.id);
    return { pins: l.pins, addr: p?.i2cAddr ?? 0x27, rows: p?.rows === 4 ? 4 : 2, cols: p?.rows === 4 ? 20 : 16, name: p ? partLabel(state.circuit, p) : '', official: !!p?.officialLib };
  });
}
function useLcd(g: Gen, rows: number) {
  useSansAccent(g);
  useTexte(g);
  const list = lcdList(g);
  if (!list.length) list.push({ pins: undefined, addr: 0x27, rows, cols: rows === 4 ? 20 : 16, name: '', official: false });
  const nb = list.length, multi = nb > 1;
  // shortcut: one LCD at most with 16 wires; several of them would need a set of pins each
  const at = list.findIndex((l) => l.pins);
  const par = list[at]?.pins;
  const i2c = list.some((l) => !l.pins);
  const official = !par && list[0].official;
  const taille = (r: number) => (r === 4 ? '20×4' : '16×2');
  const title = multi
    ? `// ${nb} écrans LCD : lcdN dit sur lequel on écrit (${list.map((l, k) => `${k} : ${l.name}, ${taille(l.rows)}, ${l.pins ? '16 broches' : hexAddr(l.addr)}`).join(' ; ')})`
    : par ? `// Écran LCD ${taille(rows)} branché en parallèle (16 broches, mode 4 bits)`
      : `// Écran LCD ${taille(rows)} I2C ${official ? 'avec la bibliothèque officielle « LiquidCrystal I2C » (à installer), adresse ' + hexAddr(list[0].addr) : `(module PCF8574, adresse ${hexAddr(list[0].addr)} ; adresses courantes : 0x27 ou 0x3F)`}`;
  const size = multi
    ? `const uint8_t LCD_NB = ${nb};
uint8_t lcdN = 0;
const uint8_t LCD_TAILLES[LCD_NB][2] = {${list.map((l) => `{${l.cols}, ${l.rows}}`).join(', ')}};
#define LCD_COLONNES LCD_TAILLES[lcdN][0]
#define LCD_LIGNES LCD_TAILLES[lcdN][1]`
    : `const uint8_t LCD_NB = 1, lcdN = 0;
const uint8_t LCD_COLONNES = ${list[0].cols};
const uint8_t LCD_LIGNES = ${list[0].rows};`;
  const wirePins = par ? `const uint8_t LCD_RS = ${pinName(par.RS)}, LCD_E = ${pinName(par.E)};
const uint8_t LCD_D[4] = {${[par.D4, par.D5, par.D6, par.D7].map(pinName).join(', ')}};  // D4 à D7
` : '';
  const i2cVars = i2c && !official ? `#include <Wire.h>
${multi ? `const uint8_t LCD_ADRESSES[LCD_NB] = {${list.map((l) => hexAddr(l.pins ? 0 : l.addr)).join(', ')}};
#define LCD_ADRESSE LCD_ADRESSES[lcdN]
uint8_t lcdLumieres[LCD_NB] = {${list.map(() => '0x08').join(', ')}};
#define lcdLumiere lcdLumieres[lcdN]  // 0x08 : rétroéclairage allumé, 0 : éteint` : `const uint8_t LCD_ADRESSE = ${hexAddr(list[0].addr)};
uint8_t lcdLumiere = 0x08;  // 0x08 : rétroéclairage allumé, 0 : éteint`}
` : '';
  const parNibble = `digitalWrite(LCD_RS, v & 0x01);
  for (uint8_t i = 0; i < 4; i++) digitalWrite(LCD_D[i], (v >> (4 + i)) & 1);
  digitalWrite(LCD_E, HIGH);  // une impulsion sur E : l'écran lit la donnée
  delayMicroseconds(1);
  digitalWrite(LCD_E, LOW);
  delayMicroseconds(50);`;
  const i2cNibble = `Wire.beginTransmission(LCD_ADRESSE);
  Wire.write(v | 0x04 | lcdLumiere);  // E monte
  Wire.write(v | lcdLumiere);         // E retombe : l'écran lit la donnée
  Wire.endTransmission();`;
  const start = [
    par ? `pinMode(LCD_RS, OUTPUT);\n  pinMode(LCD_E, OUTPUT);\n  for (uint8_t i = 0; i < 4; i++) pinMode(LCD_D[i], OUTPUT);` : '',
    i2c ? 'Wire.begin();' : '',
  ].filter(Boolean).join('\n  ');
  const bus = official
    ? `${size}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
${multi ? `LiquidCrystal_I2C lcds[LCD_NB] = {${list.map((l) => `LiquidCrystal_I2C(${hexAddr(l.addr)}, ${l.cols}, ${l.rows})`).join(', ')}};
#define lcd lcds[lcdN]` : `LiquidCrystal_I2C lcd(${hexAddr(list[0].addr)}, LCD_COLONNES, LCD_LIGNES);`}
void lcdRetroeclairage(bool allume) {
  if (allume) lcd.backlight();
  else lcd.noBacklight();
}
void lcdEnvoie(uint8_t valeur, uint8_t mode) {  // mode 1 : une lettre, 0 : un ordre
  if (mode) lcd.write(valeur);
  else lcd.command(valeur);
}`
    : `${size}
${i2cVars}${wirePins}
void lcdNibble(uint8_t v) {
  ${par && i2c ? `if (lcdN == ${at}) {\n  ${parNibble.replace(/\n/g, '\n  ')}\n    return;\n  }\n  ${i2cNibble}` : par ? parNibble : i2cNibble}
}
${i2c ? `
void lcdRetroeclairage(bool allume) {
  ${par ? `if (lcdN == ${at}) return;\n  ` : ''}lcdLumiere = allume ? 0x08 : 0;
  Wire.beginTransmission(LCD_ADRESSE);
  Wire.write(lcdLumiere);
  Wire.endTransmission();
}
` : ''}
void lcdEnvoie(uint8_t valeur, uint8_t mode) {  // mode 1 : une lettre, 0 : un ordre
  lcdNibble((valeur & 0xF0) | mode);
  lcdNibble(((valeur << 4) & 0xF0) | mode);
  delayMicroseconds(40);
}`;
  const one = official ? 'lcd.init();\n  lcd.backlight();\n  lcdCmd(0x0C);\n  lcdCmd(0x01);' : `lcdNibble(0x30); delay(5);
  lcdNibble(0x30); delayMicroseconds(150);
  lcdNibble(0x30);
  lcdNibble(0x20);
  lcdCmd(0x28);  // 4 bits, 2 lignes
  lcdCmd(0x0C);  // affichage allumé, pas de curseur
  lcdCmd(0x06);  // écriture de gauche à droite
  lcdCmd(0x01);  // effacer`;
  g.definitions.set('lcd', `${title}
${bus}

// L'Arduino retient ce que l'écran montre : seules les cases qui changent sont envoyées (rapide, sans clignoter)
uint8_t lcdVus[LCD_NB][80];
uint8_t lcdPositions[LCD_NB];            // la case où l'écran va écrire (255 : dans ses dessins)
uint8_t lcdPlaces[LCD_NB][8]${'@LCD_RESERVE@'};  // les 8 dessins de l'écran : 0 libre, 255 pris par le programme, ou le rang d'une lettre + 1
bool lcdCurseur = false;
uint8_t lcdMarques[10];  // pour refaire une page : les cases de l'ancienne page pas encore remplacées
#define lcdVu lcdVus[lcdN]
#define lcdPos lcdPositions[lcdN]
#define lcdPlace lcdPlaces[lcdN]
const uint8_t LETTRES_ROM[] PROGMEM = {@LETTRES_ROM@};  // déjà dans l'écran (0 : non)
const uint8_t LETTRES_DESSINS[][8] PROGMEM = {
@LETTRES_DESSINS@
};

uint8_t lcdIndice(uint8_t position) { return (position & 0x40 ? (position & 0x3F) + 40 : position) % 80; }

void lcdCmd(uint8_t c) {
  lcdEnvoie(c, 0);
  if (c < 4) delay(2);
  if (c & 0x80) lcdPos = c & 0x7F;
  else if (c & 0x40) {
    lcdPos = 255;
    lcdPlace[(c >> 3) & 7] = 255;
  } else if (c == 1) {
    memset(lcdVu, ' ', 80);
    lcdPos = 0;
    for (uint8_t n = 0; n < 8; n++) if (lcdPlace[n] != 255) lcdPlace[n] = 0;
  } else if (c < 4) lcdPos = 0;
  else if ((c & 0xF8) == 8) lcdCurseur = c & 3;
}

void lcdSend(uint8_t valeur, uint8_t mode) {
  if (!mode) { lcdCmd(valeur); return; }
  lcdEnvoie(valeur, 1);
  if (lcdPos > 0x7F) return;
  uint8_t k = lcdIndice(lcdPos);
  lcdVu[k] = valeur;
  lcdMarques[k >> 3] &= ~(1 << (k & 7));
  lcdPos++;
}

// Écrit une case, seulement si elle change
void lcdCase(uint8_t code, uint8_t position) {
  uint8_t k = lcdIndice(position);
  if (lcdVu[k] == code) { lcdMarques[k >> 3] &= ~(1 << (k & 7)); return; }
  if (lcdPos != position) lcdCmd(0x80 | position);
  lcdSend(code, 1);
}

// Le code d'une lettre pour l'écran. Un accent est dessiné dans une des 8 places libres ; s'il n'y en a plus : é → e
uint8_t lcdLettre(uint8_t c) {
  if (c < 0x80 || c >= 0x80 + LETTRES_NB) return c;
  uint8_t rang = c - 0x80;
  if (pgm_read_byte(&LETTRES_ROM[rang])) return pgm_read_byte(&LETTRES_ROM[rang]);
  for (uint8_t n = 0; n < 8; n++) if (lcdPlace[n] == rang + 1) return n;
  for (uint8_t essai = 0; essai < 2; essai++) {
    for (uint8_t n = 0; n < 8; n++) {
      if (lcdPlace[n] == 255 || (lcdPlace[n] && (!essai || memchr(lcdVu, n, 80)))) continue;  // au 2e essai : un dessin qu'on ne voit plus
      lcdCmd(0x40 | (n << 3));
      for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&LETTRES_DESSINS[rang][r]), 1);
      lcdPlace[n] = rang + 1;
      return n;
    }
  }
  return lettreSimple(c);
}

void lcdInit() {
  ${start}
  delay(50);
  ${multi ? `for (lcdN = 0; lcdN < LCD_NB; lcdN++) {
  ${(par && i2c || !par ? one : one).replace(/\n/g, '\n  ')}
  }
  lcdN = 0;` : one}
}

void lcdEffacer() {
  lcdCmd(0x01);
}
// Refaire une page sans clignoter : ce qui n'est pas réécrit entre les deux est effacé à la fin
void lcdDebutPage() { memset(lcdMarques, 0xFF, 10); }
void lcdFinPage() {
  for (uint8_t k = 0; k < 80; k++) if (lcdMarques[k >> 3] & (1 << (k & 7))) lcdCase(' ', k < 40 ? k : k + 24);
}

int lcdDecal = 0;  // décalage hors écran, pour les changements de page qui glissent
uint8_t lcdAdresse(int colonne, int ligne) {
  const uint8_t debut[4] = {0x00, 0x40, 0x14, 0x54};
  return debut[constrain(ligne, 1, LCD_LIGNES) - 1] + constrain(colonne, 1, LCD_COLONNES) - 1 + lcdDecal;
}
void lcdPlacer(int colonne, int ligne) { lcdCmd(0x80 | lcdAdresse(colonne, ligne)); }
void lcdEcrire(String s, int colonne, int ligne) {
  uint8_t position = lcdAdresse(colonne, ligne);
  colonne = constrain(colonne, 1, LCD_COLONNES);
  for (unsigned int i = 0; i < s.length() && colonne <= LCD_COLONNES; i++, colonne++) lcdCase(lcdLettre(lireLettre(s, i)), position++);
  if (lcdCurseur && lcdPos != position) lcdCmd(0x80 | position);
}`);
  if (official) {
    g.setups.set('lcd', 'lcdInit();');
    useGlyphs(g);
    return;
  }
  const lum = state.circuit.parts.find((p) => p.type === 'lcd' && p.lcdDim)?.bright ?? 100;
  const contraste = state.circuit.parts.find((p) => p.type === 'lcd' && p.lcdContrast)?.contrast ?? 70;
  let start2 = 'lcdInit();';
  if (par?.V0 !== undefined) {
    // contraste : une tension basse sur V0 (vers 0,5 V à 1 V) ; trop basse, toutes les cases s'allument
    useLcdContrast(g, pinName(par.V0));
    start2 = `lcdContraste(${contraste});  // contraste de l'écran : ${contraste} %\n  ` + start2;
  }
  if (par?.A !== undefined) start2 += `\n  pinMode(${pinName(par.A)}, OUTPUT);\n  analogWrite(${pinName(par.A)}, ${Math.round((lum * 255) / 100)});  // lumière de l'écran : ${lum} %`;
  g.setups.set('lcd', start2);
  useGlyphs(g);
}

/** The contrast of a 16-pin LCD, with V0 on a PWM pin: 100 % = 0 V on V0 (strongest), 0 % = 2,5 V (nothing seen). */
function useLcdContrast(g: Gen, pin: string) {
  g.definitions.set('lcdcontraste', `// Contraste de l'écran LCD : la broche V0 est sur la broche ~ ${pin} (un condensateur de 10 µF entre V0 et GND lisse la tension)
void lcdContraste(int pourcent) {
  pinMode(${pin}, OUTPUT);
  analogWrite(${pin}, (100 - constrain(pourcent, 0, 100)) * 128L / 100);  // 0 à 2,5 V
}`);
}

/** A set-up made on every LCD of the program. */
const eachLcd = (g: Gen, call: string) => (lcdList(g).length > 1 ? `for (lcdN = 0; lcdN < LCD_NB; lcdN++) ${call}\n  lcdN = 0;` : call);
/** Custom characters: if any is drawn, they are sent to the screen at start-up. */
function useGlyphs(g: Gen) {
  const used = state.lcdGlyphs.some((gl) => gl.some((row) => row));
  if (!used || g.definitions.has('glyphs')) return;
  const rows = state.lcdGlyphs.map((gl) => `  {${gl.map((r) => '0x' + (r & 0x1f).toString(16).padStart(2, '0')).join(', ')}}`).join(',\n');
  g.definitions.set('glyphs', `// Caractères personnalisés (0 à 7) : envoyés à l’écran au démarrage
const uint8_t LCD_CARACTERES[8][8] PROGMEM = {
${rows}
};
void lcdCaracteres() {
  for (uint8_t n = 0; n < 8; n++) {
    if (!(${hexAddr(state.lcdGlyphs.reduce((m, gl, k) => m | (gl.some((row) => row) ? 1 << k : 0), 0))} >> n & 1)) continue;  // place vide : libre pour les accents
    lcdCmd(0x40 | (n << 3));  // adresse de la mémoire des caractères
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&LCD_CARACTERES[n][r]), 1);
  }
  lcdCmd(0x80);  // retour au début de l’écran
}`);
  g.setups.set('glyphs', eachLcd(g, 'lcdCaracteres();'));
}

/** Text for the screen, where {0}…{7} stand for the custom characters. */
function glyphExpr(s: string, g: Gen): string {
  const parts = s.split(/\{([0-7])\}/);
  const out = parts.map((x, i) => (i % 2 ? `String((char)${x === '0' ? 8 : x})` : x ? g.quote_(x) : '')).filter(Boolean);
  return out.length ? out.join(' + ') : '""';
}
const visible = (s: string) => s.replace(/\{[0-7]\}/g, 'x');
f['comp_lcd_print'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  useLcd(g, part?.rows === 4 ? 4 : 2);
  return `lcdEcrire(texte(${g.value(b, 'TEXT', Order.NONE, '""')}), ${g.value(b, 'COL', Order.NONE, '1')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};

/* ---- Écran OLED 128×64 I2C (SSD1306 à l'adresse 0x3C) ---- */
/** 5×8 font (ASCII 32-126 + ° at 127), column by column, built from the HD44780 font. */
let fontRows = '';
function fontTable(): string {
  if (fontRows) return fontRows;
  const rows: string[] = [];
  for (let c = 32; c <= 127; c++) {
    const code = c === 127 ? 0xdf : c;
    const cols: string[] = [];
    for (let x = 0; x < 5; x++) {
      let v = 0;
      for (let y = 0; y < 8; y++) if (fontA00[code * 8 + y] & (1 << x)) v |= 1 << y;
      cols.push('0x' + v.toString(16).padStart(2, '0'));
    }
    rows.push(`{${cols.join(',')}}`);
  }
  return (fontRows = rows.join(',\n  '));
}
/** The screen's height in rows: 64 (128×64) or 32 (128×32). */
function oledRowsOf(b: Blockly.Block): number {
  const p = state.circuit.parts.find((x) => x.id === b.getFieldValue('PART'));
  return p?.oledRows === 32 ? 32 : 64;
}

/** The OLEDs the program draws on. */
function oledList(g: Gen) {
  const all = state.sim?.oleds ?? [];
  const used = all.filter((x) => g.screens.has(x.id));
  return (used.length ? used : all.slice(0, 1)).map((x) => partOf(x.id)!).filter(Boolean);
}
/** What each chip needs to be told at the start. */
const oledStart = (chip: string, turn: [string, string]) => chip === 'st7567' ? `  const uint8_t init[] = {0xE2, 0xAE, 0x40, ${turn[0]}, ${turn[1]}, 0xA6, 0xA2, 0x2C, 0x2E, 0x2F, 0x23, 0x81, 0x32, 0xA4, 0xAF};  // 0x2C, 0x2E, 0x2F : la puce fabrique sa haute tension
  for (uint8_t i = 0; i < sizeof(init); i++) { oledCmd(init[i]); if ((init[i] & 0xF8) == 0x28) delay(50); }` : `  const uint8_t init[] = ${chip === 'sh1106' ? `{0xAE, 0xD5, 0x80, 0xA8, 0x3F, 0xD3, 0x00, 0x40, 0xAD, 0x8B, ${turn[0]}, ${turn[1]},
                          0xDA, 0x12, 0x81, 0xCF, 0xD9, 0x22, 0xDB, 0x40, 0xA4, 0xA6, 0xAF}` : `{0xAE, 0xD5, 0x80, 0xA8, (uint8_t)(OLED_HAUTEUR - 1), 0xD3, 0x00, 0x40, 0x8D, 0x14, 0x20, 0x00,
                          ${turn[0]}, ${turn[1]}, 0xDA, (uint8_t)(OLED_HAUTEUR == 64 ? 0x12 : 0x02), 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF}`};
  for (uint8_t i = 0; i < sizeof(init); i++) oledCmd(init[i]);`;
function useOled(g: Gen, rows = 64) {
  const list = oledList(g);
  const nb = list.length, multi = nb > 1;
  // SH1106 (1.3") and ST7567 (graphic LCD): no window, one page at a time
  const chips = new Set(list.map((p) => p.oledChip ?? 'ssd1306')), one = chips.size === 1 ? [...chips][0] : null;
  const sh = !!one && one !== 'ssd1306', some = !one;
  if (multi) rows = Math.max(...list.map((p) => (p.oledRows === 32 && !p.oledChip ? 32 : 64)));
  const mixed = multi && list.some((p) => (p.oledRows === 32 && !p.oledChip ? 32 : 64) !== rows);
  const height = mixed ? `const uint8_t OLED_HAUTEURS[OLED_NB] = {${list.map((p) => (p.oledRows === 32 ? 32 : 64)).join(', ')}};
#define OLED_HAUTEUR OLED_HAUTEURS[oledN]
#define OLED_PAGES (OLED_HAUTEUR / 8)` : `#define OLED_HAUTEUR ${rows}
#define OLED_PAGES ${rows / 8}`;
  const choice = multi ? `// ${nb} écrans OLED : oledN dit sur lequel on dessine (${list.map((p, k) => `${k} : ${partLabel(state.circuit, p)}, ${hexAddr(p.i2cAddr ?? 0x3c)}`).join(' ; ')})
const uint8_t OLED_NB = ${nb};
uint8_t oledN = 0;` : 'const uint8_t OLED_NB = 1, oledN = 0;';
  if (sh) rows = 64; // these screens are 128×64
  useSansAccent(g);
  useTexte(g);
  const adresse = hexAddr(list[0]?.i2cAddr ?? 0x3c);
  const adresses = multi ? `const uint8_t OLED_ADRESSES[OLED_NB] = {${list.map((p) => hexAddr(p.i2cAddr ?? 0x3c)).join(', ')}};
#define OLED_ADRESSE OLED_ADRESSES[oledN]` : `const uint8_t OLED_ADRESSE = ${adresse};`;
  // the way each screen is mounted: written in place when they are all the same
  const turns = list.map((p) => oledTurn({ flip: !!p.flip, mirror: !!p.mirror }, p.oledChip === 'st7567').map(hexAddr));
  let tables = false;
  const turnOf = (who: (p: CPart) => boolean): [string, string] => {
    const l = turns.filter((_, i) => who(list[i]));
    if (l.every((x) => x.join() === l[0].join())) return (l[0] ?? ['0xA1', '0xC8']) as [string, string];
    tables = true;
    return ['OLED_SENS[oledN][0]', 'OLED_SENS[oledN][1]'];
  };
  const some_ = turnOf(() => true);
  const sens = tables ? `const uint8_t OLED_SENS[OLED_NB][2] = {${turns.map((x) => `{${x.join(', ')}}`).join(', ')}};  // l'image à l'endroit, selon la pose de chaque écran\n` : '';
  const each = (body: string) => (multi ? `  for (oledN = 0; oledN < OLED_NB; oledN++) {\n${body.replace(/^/gm, '  ')}\n  }\n  oledN = 0;` : body);
  if (!sh && !some && list[0]?.officialLib) {
    // the same functions, on top of the Adafruit libraries (they keep the picture of the screen in memory)
    g.definitions.set('oled', `#define OLED_TAMPON
// Écran OLED 128×${rows} I2C avec les bibliothèques officielles « Adafruit SSD1306 » et « Adafruit GFX » (à installer), adresse ${adresse}
${choice}
${height}
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
${adresses}
${sens}${multi ? `Adafruit_SSD1306 ecrans[OLED_NB] = {${list.map((p) => `Adafruit_SSD1306(128, ${p.oledRows === 32 ? 32 : 64}, &Wire, -1)`).join(', ')}};
#define ecran ecrans[oledN]
#define oledTampon ecran.getBuffer()  // l'image de l'écran, gardée par la bibliothèque` : `Adafruit_SSD1306 ecran(128, OLED_HAUTEUR, &Wire, -1);
uint8_t *oledTampon = 0;  // l'image de l'écran, gardée par la bibliothèque`}
const uint8_t POLICE[96 + LETTRES_NB][5] PROGMEM = {
  ${fontTable()},
  @LETTRES_POLICE@
};
bool oledCache = false;   // vrai : on dessine sans montrer (pour les glissements)

void oledCmd(uint8_t c) { ecran.ssd1306_command(c); }
void oledZone(uint8_t col1, uint8_t col2, uint8_t page1, uint8_t page2) {
  oledCmd(0x21); oledCmd(col1); oledCmd(col2);
  oledCmd(0x22); oledCmd(page1); oledCmd(page2);
}
void oledMontrerDecale(int d) {  // l'image décalée de d colonnes, pour les glissements
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);
    for (int x = 0; x < 128; x += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) {
        int s = x + k - d;
        Wire.write(s >= 0 && s < 128 ? oledTampon[p * 128 + s] : 0);
      }
      Wire.endTransmission();
    }
  }
}
void oledSortie(int sens) { for (int d = 16; d <= 128; d += 16) oledMontrerDecale(-d * sens); }
void oledEntree(int sens) { for (int d = 112; d >= 0; d -= 16) oledMontrerDecale(d * sens); }
void oledMontrer() {
  if (!oledCache) ecran.display();
}
void oledPixel(int x, int y, bool allume) {
  ecran.drawPixel(x, y, allume ? SSD1306_WHITE : SSD1306_BLACK);
}
void oledEffacer() {
  ecran.clearDisplay();
  oledMontrer();
}
// Refaire une page sans clignoter : on dessine en mémoire, puis on montre tout d'un coup
void oledDebutPage() {
  oledCache = true;
  memset(oledTampon, 0, 128 * OLED_PAGES);
}
void oledFinPage() {
  oledCache = false;
  oledMontrer();
}
void oledLuminosite(int pourcent) {
  oledCmd(0x81);
  oledCmd(constrain(pourcent, 0, 100) * 255L / 100);
}
void oledInit() {
${each(`  ecran.begin(SSD1306_SWITCHCAPVCC, OLED_ADRESSE);
${multi ? '' : '  oledTampon = ecran.getBuffer();\n'}  ecran.cp437(true);${turns.some((x) => x.join() !== '0xA1,0xC8') ? `
  oledCmd(${some_[0]}); oledCmd(${some_[1]});  // l'image à l'endroit` : ''}
  ecran.clearDisplay();
  ecran.display();`)}
}
void oledImage(const uint8_t *image) {
  memcpy_P(oledTampon, image, 128 * OLED_PAGES);
  oledMontrer();
}
void oledEcrire(String s, int colonne, int ligne, int taille) {
  ecran.setTextSize(taille);
  ecran.setTextColor(SSD1306_WHITE, SSD1306_BLACK);
  ecran.setTextWrap(false);
  ecran.setCursor((colonne - 1) * 6 * taille, (ligne - 1) * 8 * taille);
  for (unsigned int i = 0; i < s.length(); i++) {
    uint8_t c = lireLettre(s, i);
    if (c < 0x80 || c == 0xDF) { ecran.write(c == 0xDF ? 0xF8 : c); continue; }  // 0xF8 : le degré
    int x = ecran.getCursorX(), y = ecran.getCursorY();  // un accent : son dessin, point par point
    ecran.fillRect(x, y, 6 * taille, 8 * taille, SSD1306_BLACK);
    for (uint8_t k = 0; k < 5; k++)
      for (uint8_t j = 0; j < 8; j++)
        if (pgm_read_byte(&POLICE[c - 32][k]) & (1 << j)) ecran.fillRect(x + k * taille, y + j * taille, taille, taille, SSD1306_WHITE);
    ecran.setCursor(x + 6 * taille, y);
  }
  oledMontrer();
}`);
    const lum = list[0]?.bright;
    g.setups.set('oled', lum == null ? 'oledInit();' : `oledInit();\n  oledLuminosite(${lum});`);
    return;
  }
  g.definitions.set('oled', `// Écran OLED 128×${rows} I2C (${(one ?? 'ssd1306').toUpperCase()}${one === 'st7567' ? ', LCD graphique' : ''}, adresse ${adresse} ; adresses courantes : 0x3C ou 0x3D)
${choice}
${height}
#include <Wire.h>
${adresses}
${sens}const uint8_t POLICE[96 + LETTRES_NB][5] PROGMEM = {
  ${fontTable()},
  @LETTRES_POLICE@
};

void oledCmd(uint8_t c) {
  Wire.beginTransmission(OLED_ADRESSE);
  Wire.write(0x00);
  Wire.write(c);
  Wire.endTransmission();
}

${some ? `const uint8_t OLED_PUCE[OLED_NB] = {${list.map((p) => (p.oledChip === 'sh1106' ? 1 : p.oledChip ? 2 : 0)).join(', ')}};  // 0 SSD1306, 1 SH1106, 2 ST7567\nconst uint8_t OLED_BORD[OLED_NB] = {${list.map((p) => oledShift(p)).join(', ')}};  // colonnes cachées à gauche\n` : ''}#ifdef OLED_TAMPON
uint16_t oledSommes[OLED_NB][8];  // un résumé de chaque bande de l'écran : une bande qui n'a pas changé n'est pas renvoyée
#endif
void oledZone(uint8_t col1, uint8_t col2, uint8_t page1, uint8_t page2) {
#ifdef OLED_TAMPON
  for (uint8_t p = page1; p <= page2 && p < 8; p++) oledSommes[oledN][p] = 0;
#endif
${sh || some ? `${some ? '  if (OLED_PUCE[oledN]) {\n' : ''}  // ${one ? one.toUpperCase() : 'SH1106, ST7567'} : pas de zone, seulement la page et la colonne de départ (sa mémoire commence ${one ? `${oledShift(list[0])} colonnes` : 'quelques colonnes'} avant l'écran)
${one ? '' : '  const uint8_t bord = OLED_BORD[oledN];\n'}  oledCmd(0xB0 | page1);
  oledCmd(0x00 | ((col1 + ${one ? oledShift(list[0]) : 'bord'}) & 0x0F));
  oledCmd(0x10 | ((col1 + ${one ? oledShift(list[0]) : 'bord'}) >> 4));${some ? '\n  return;\n  }' : ''}` : ''}${sh ? '' : `${some ? '\n' : ''}  oledCmd(0x21); oledCmd(col1); oledCmd(col2 > 127 ? 127 : col2);
  oledCmd(0x22); oledCmd(page1); oledCmd(page2 > 7 ? 7 : page2);`}
}

#ifdef OLED_TAMPON
// L'image de l'écran en mémoire : on dessine dedans, puis on l'envoie d'un coup
${multi ? `uint8_t oledTampons[OLED_NB][${rows * 16}];
#define oledTampon oledTampons[oledN]` : 'uint8_t oledTampon[128 * OLED_PAGES];'}
bool oledCache = false;  // vrai : on dessine dans la mémoire sans montrer (pour les glissements)
// Montre l'image décalée de d colonnes (d > 0 : vers la droite), du noir ailleurs
void oledMontrerDecale(int d) {
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);
    for (int x = 0; x < 128; x += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) {
        int s = x + k - d;
        Wire.write(s >= 0 && s < 128 ? oledTampon[p * 128 + s] : 0);
      }
      Wire.endTransmission();
    }
  }
}
void oledSortie(int sens) { for (int d = 16; d <= 128; d += 16) oledMontrerDecale(-d * sens); }  // l'ancienne image s'en va
void oledEntree(int sens) { for (int d = 112; d >= 0; d -= 16) oledMontrerDecale(d * sens); }  // la nouvelle arrive
void oledMontrer() {
  if (oledCache) return;
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    uint16_t somme = 7;
    for (uint8_t i = 0; i < 128; i++) somme = (somme << 5) + (somme >> 11) + oledTampon[p * 128 + i];
    if (!somme) somme = 1;
    if (somme == oledSommes[oledN][p]) continue;  // cette bande n'a pas changé
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(oledTampon[i + k]);
      Wire.endTransmission();
    }
    oledSommes[oledN][p] = somme;
  }
}
void oledPixel(int x, int y, bool allume) {
  if (x < 0 || x > 127 || y < 0 || y >= OLED_HAUTEUR) return;
  uint8_t &o = oledTampon[(y >> 3) * 128 + x];
  if (allume) o |= 1 << (y & 7); else o &= ~(1 << (y & 7));
}
#endif

void oledEffacer() {
#ifdef OLED_TAMPON
  memset(oledTampon, 0, 128 * OLED_PAGES);
  oledMontrer();
#else
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(0);
      Wire.endTransmission();
    }
  }
#endif
}

#ifdef OLED_TAMPON
// Refaire une page sans clignoter : on dessine en mémoire, puis on montre tout d'un coup
void oledDebutPage() {
  oledCache = true;
  memset(oledTampon, 0, 128 * OLED_PAGES);
}
void oledFinPage() {
  oledCache = false;
  oledMontrer();
}
#else
// Refaire une page sans clignoter : les carrés de 8×8 pas encore remplacés sont effacés juste avant d'écrire, ou à la fin
uint16_t oledMarques[8];
void oledVide(uint8_t p, uint8_t carre) {
  if (!(oledMarques[p] & (1 << carre))) return;
  oledMarques[p] &= ~(1 << carre);
  oledZone(carre * 8, carre * 8 + 7, p, p);
  Wire.beginTransmission(OLED_ADRESSE);
  Wire.write(0x40);
  for (uint8_t k = 0; k < 8; k++) Wire.write(0);
  Wire.endTransmission();
}
void oledDebutPage() { memset(oledMarques, 0xFF, sizeof(oledMarques)); }
void oledFinPage() {
  for (uint8_t p = 0; p < OLED_PAGES; p++) for (uint8_t c = 0; c < 16; c++) oledVide(p, c);
}
#endif

void oledLuminosite(int pourcent) {
  oledCmd(0x81);
  oledCmd(${one === 'st7567' ? 'map(constrain(pourcent, 0, 100), 0, 100, 25, 63));  // ici : le contraste, de 0 à 63' : some && chips.has('st7567') ? 'OLED_PUCE[oledN] == 2 ? map(constrain(pourcent, 0, 100), 0, 100, 25, 63) : constrain(pourcent, 0, 100) * 255L / 100);' : 'constrain(pourcent, 0, 100) * 255L / 100);'}
}

void oledInit() {
  Wire.begin();
  Wire.setClock(400000);
${each(`${[...chips].map((c, i) => { const body = oledStart(c, turnOf((p) => (p.oledChip ?? 'ssd1306') === c)); return some ? `  ${i ? 'else ' : ''}if (OLED_PUCE[oledN] == ${['ssd1306', 'sh1106', 'st7567'].indexOf(c)}) {\n${body.replace(/^/gm, '  ')}\n  }` : body; }).join('\n')}
  oledEffacer();`)}
}

// Une image = 128 × OLED_PAGES octets en mémoire flash (bandes de 8 pixels × 128 colonnes)
void oledImage(const uint8_t *image) {
#ifdef OLED_TAMPON
  memcpy_P(oledTampon, image, 128 * OLED_PAGES);
  oledMontrer();
#else
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    oledZone(0, 127, p, p);  // page par page : marche aussi avec le SH1106
    for (int i = p * 128; i < (p + 1) * 128; i += 16) {
      Wire.beginTransmission(OLED_ADRESSE);
      Wire.write(0x40);
      for (uint8_t k = 0; k < 16; k++) Wire.write(pgm_read_byte(image + i + k));
      Wire.endTransmission();
    }
  }
#endif
}

void oledCar(uint8_t c, uint8_t x, uint8_t page, uint8_t taille) {
  if (c == 0xDF) c = 127;
  if (c < 32 || c >= 0x80 + LETTRES_NB) c = '?';
  for (uint8_t moitie = 0; moitie < taille; moitie++) {
#ifdef OLED_TAMPON
    if (page + moitie >= OLED_PAGES) return;
    uint8_t *o = oledTampon + (page + moitie) * 128 + x;
#else
    for (uint8_t k = x / 8; k <= (x + 6 * taille - 1) / 8 && k < 16; k++) oledVide(page + moitie, k);
    oledZone(x, x + 6 * taille - 1, page + moitie, page + moitie);
    Wire.beginTransmission(OLED_ADRESSE);
    Wire.write(0x40);
#endif
    for (uint8_t i = 0; i < 6; i++) {
      uint8_t b = i < 5 ? pgm_read_byte(&POLICE[c - 32][i]) : 0;
      if (taille != 1) {
        uint8_t n = moitie ? b >> 4 : b & 0x0F, w = 0;
        for (uint8_t k = 0; k < 4; k++) if (n & (1 << k)) w |= 3 << (2 * k);
        b = w;
      }
      for (uint8_t r = 0; r < taille; r++) {
#ifdef OLED_TAMPON
        if (x + i * taille + r < 128) o[i * taille + r] = b;
#else
        Wire.write(b);
#endif
      }
    }
#ifndef OLED_TAMPON
    Wire.endTransmission();
#endif
  }
}

void oledEcrire(String s, int colonne, int ligne, int taille) {
  int x = (colonne - 1) * 6 * taille;
  int page = (ligne - 1) * taille;
  if (x < 0 || page < 0 || page > 7) return;
  for (unsigned int i = 0; i < s.length() && x <= 128 - 6 * taille; i++, x += 6 * taille) {
    uint8_t c = lireLettre(s, i);
    oledCar(c, x, page, taille);
  }
#ifdef OLED_TAMPON
  oledMontrer();
#endif
}`);
  const lum = list[0]?.bright;
  g.setups.set('oled', lum == null ? 'oledInit();' : `oledInit();\n  oledLuminosite(${lum});`);
}
/** Drawing on the OLED needs the screen image in memory (1 Ko on a 128×64): only when a drawing block is used. */
function useOledTampon(g: Gen) {
  g.definitions.set('oledtampon', `// Dessin sur l'écran OLED : lignes, rectangles, cercles, texte au pixel près, barre, jauge, courbe
void oledLigne(int x0, int y0, int x1, int y1, bool allume) {
  int dx = abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  int dy = -abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  int err = dx + dy;
  while (true) {
    oledPixel(x0, y0, allume);
    if (x0 == x1 && y0 == y1) break;
    int e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// mode : 0 = contour, 1 = plein, 2 = effacer la zone
void oledRectangle(int x, int y, int l, int h, uint8_t mode) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++) {
      bool bord = i == 0 || j == 0 || i == l - 1 || j == h - 1;
      if (mode == 2) oledPixel(x + i, y + j, false);
      else if (mode == 1 || bord) oledPixel(x + i, y + j, true);
    }
}

void oledCercle(int cx, int cy, int r, uint8_t mode) {
  if (r < 0) return;
  if (mode != 0) {
    for (int y = -r; y <= r; y++)
      for (int x = -r; x <= r; x++)
        if (x * x + y * y <= r * r + r) oledPixel(cx + x, cy + y, mode == 1);
    return;
  }
  int x = r, y = 0, e = 1 - r;
  while (x >= y) {
    oledPixel(cx + x, cy + y, true); oledPixel(cx - x, cy + y, true); oledPixel(cx + x, cy - y, true); oledPixel(cx - x, cy - y, true);
    oledPixel(cx + y, cy + x, true); oledPixel(cx - y, cy + x, true); oledPixel(cx + y, cy - x, true); oledPixel(cx - y, cy - x, true);
    y++;
    if (e < 0) e += 2 * y + 1;
    else { x--; e += 2 * (y - x) + 1; }
  }
}

void oledTexteXY(String s, int x, int y, uint8_t taille, bool gras) {
  if (taille < 1) taille = 1;
  for (unsigned int i = 0; i < s.length(); i++) {
    uint8_t c = lireLettre(s, i);
    if (c == 0xDF) c = 127;
    if (c < 32 || c >= 0x80 + LETTRES_NB) c = '?';
    for (uint8_t col = 0; col < 5; col++) {
      uint8_t b = pgm_read_byte(&POLICE[c - 32][col]);
      for (uint8_t bit = 0; bit < 8; bit++)
        if (b & (1 << bit))
          for (uint8_t dx = 0; dx < taille + (gras ? 1 : 0); dx++)
            for (uint8_t dy = 0; dy < taille; dy++) oledPixel(x + col * taille + dx, y + bit * taille + dy, true);
    }
    x += 6 * taille + (gras ? 1 : 0);
  }
}

void oledBarre(float pourcent, int x, int y, int l, int h) {
  pourcent = constrain(pourcent, 0, 100);
  oledRectangle(x, y, l, h, 2);
  oledRectangle(x, y, l, h, 0);
  int plein = (int)((l - 4) * pourcent / 100.0 + 0.5);
  if (plein > 0 && h > 4) oledRectangle(x + 2, y + 2, plein, h - 4, 1);
}

void oledJauge(float v, float mini, float maxi, int cx, int cy, int r) {
  oledRectangle(cx - r - 1, cy - r - 1, 2 * r + 3, r + 2, 2);
  for (int a = 0; a <= 180; a += 2) {
    float t = a * PI / 180.0;
    oledPixel(cx + (int)round(r * cos(t)), cy - (int)round(r * sin(t)), true);
  }
  float k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0, 1) : 0;
  float t = PI - k * PI;
  oledLigne(cx, cy, cx + (int)round((r - 3) * cos(t)), cy - (int)round((r - 3) * sin(t)), true);
}

// shortcut: une seule courbe par écran (un seul historique), à revoir si on en veut plusieurs
uint8_t oledHistoriques[OLED_NB][128];
uint8_t oledNbsPoints[OLED_NB];
#define oledHistorique oledHistoriques[oledN]
#define oledNbPoints oledNbsPoints[oledN]
void oledCourbe(float v, float mini, float maxi, int x, int y, int l, int h) {
  if (l > 128) l = 128;
  if (l < 4 || h < 4) return;
  if (oledNbPoints >= l - 2) { memmove(oledHistorique, oledHistorique + 1, l - 3); oledNbPoints = l - 3; }
  float k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0, 1) : 0;
  oledHistorique[oledNbPoints++] = (uint8_t)round(k * (h - 3));
  oledRectangle(x, y, l, h, 2);
  oledRectangle(x, y, l, h, 0);
  for (uint8_t j = 1; j < oledNbPoints; j++)
    oledLigne(x + j, y + h - 2 - oledHistorique[j - 1], x + j + 1, y + h - 2 - oledHistorique[j], true);
}`);
}
/** A drawing block: draw in the screen image, then show it. */
function oledDraw(b: Blockly.Block, g: Gen, call: string): string {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  useOledTampon(g);
  return `${call};\noledMontrer();\n`;
}
const n = (b: Blockly.Block, g: Gen, name: string, def = '0') => g.value(b, name, Order.NONE, def);
f['comp_oled_text_xy'] = (b, g) =>
  oledDraw(b, g, `oledTexteXY(texte(${n(b, g, 'TEXT', '""')}), ${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${b.getFieldValue('SIZE')}, ${b.getFieldValue('STYLE') === '1' ? 'true' : 'false'})`);
f['comp_oled_pixel'] = (b, g) => oledDraw(b, g, `oledPixel(${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${b.getFieldValue('ON') === '1' ? 'true' : 'false'})`);
f['comp_oled_line'] = (b, g) => oledDraw(b, g, `oledLigne(${n(b, g, 'X1')}, ${n(b, g, 'Y1')}, ${n(b, g, 'X2')}, ${n(b, g, 'Y2')}, true)`);
f['comp_oled_rect'] = (b, g) => oledDraw(b, g, `oledRectangle(${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${n(b, g, 'W')}, ${n(b, g, 'H')}, ${b.getFieldValue('MODE')})`);
f['comp_oled_circle'] = (b, g) => oledDraw(b, g, `oledCercle(${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${n(b, g, 'R')}, ${b.getFieldValue('MODE')})`);
f['comp_oled_bar'] = (b, g) => oledDraw(b, g, `oledBarre(${n(b, g, 'VALUE')}, ${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${n(b, g, 'W')}, ${n(b, g, 'H')})`);
f['comp_oled_gauge'] = (b, g) =>
  oledDraw(b, g, `oledJauge(${n(b, g, 'VALUE')}, ${n(b, g, 'MIN')}, ${n(b, g, 'MAX', '100')}, ${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${n(b, g, 'R', '20')})`);
f['comp_oled_graph'] = (b, g) =>
  oledDraw(b, g, `oledCourbe(${n(b, g, 'VALUE')}, ${n(b, g, 'MIN')}, ${n(b, g, 'MAX', '100')}, ${n(b, g, 'X')}, ${n(b, g, 'Y')}, ${n(b, g, 'W', '128')}, ${n(b, g, 'H', '64')})`);
f['comp_lcd_dim'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  useLcd(g, part?.rows === 4 ? 4 : 2);
  const v = g.value(b, 'VALUE', Order.NONE, '100');
  if (c.pins?.A !== undefined) {
    const pin = pinName(c.pins.A);
    g.setups.set('pin' + pin, `pinMode(${pin}, OUTPUT);`);
    return `analogWrite(${pin}, constrain(${v}, 0, 100) * 255L / 100);  // lumière de l'écran (broche A)\n`;
  }
  if (c.pins) return '// ⚠ pour régler la lumière, coche « lumière réglable » sur l’écran : la broche A ira sur une broche ~\n';
  return `lcdRetroeclairage((${v}) > 0);  // module I2C : seulement allumé ou éteint\n`;
};
f['comp_lcd_contrast'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  useLcd(g, part?.rows === 4 ? 4 : 2);
  if (c.pins?.V0 === undefined) return '// ⚠ pour régler le contraste par le programme : écran 16 broches avec « contraste réglable » coché (V0 sur une broche ~). Module I2C : tourne la vis bleue derrière l’écran.\n';
  return `lcdContraste(${g.value(b, 'VALUE', Order.NONE, '70')});\n`;
};
f['comp_lcd_backlight'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  useLcd(g, part?.rows === 4 ? 4 : 2);
  if (c.pins?.A !== undefined) {
    const pin = pinName(c.pins.A);
    g.setups.set('pin' + pin, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${b.getFieldValue('ON') === 'true' ? 'HIGH' : 'LOW'});\n`;
  }
  if (c.pins) return '// ⚠ écran branché en direct : son rétroéclairage (A) est relié au 5V, il reste allumé\n';
  return `lcdRetroeclairage(${b.getFieldValue('ON')});\n`;
};
f['comp_oled_brightness'] = (b, g) => {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  return `oledLuminosite(${g.value(b, 'VALUE', Order.NONE, '100')});\n`;
};
f['comp_oled_print'] = (b, g) => {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  return `oledEcrire(texte(${g.value(b, 'TEXT', Order.NONE, '""')}), ${g.value(b, 'COL', Order.NONE, '1')}, ${g.value(b, 'ROW', Order.NONE, '1')}, ${b.getFieldValue('SIZE')});\n`;
};
/* « effacer » followed by the writing of the new page: the old one must not disappear in between (it would flicker). */
const PAGE_WRITES = new Set(['comp_fx_run', 'comp_scr_title', 'comp_scr_react', 'comp_lcd_print', 'comp_lcd_center', 'comp_lcd_bar', 'comp_lcd_icon', 'comp_oled_print', 'comp_scr_align', 'comp_scr_text', 'comp_scr_value', 'comp_scr_blink', 'comp_scr_icon', 'comp_scr_marquee', 'comp_scr_show', 'comp_scr_symbol',
  'comp_oled_text_xy', 'comp_oled_pixel', 'comp_oled_line', 'comp_oled_rect', 'comp_oled_circle', 'comp_oled_bar', 'comp_oled_gauge', 'comp_oled_graph', 'comp_scr_font', 'comp_scr_chart', 'comp_oled_pattern']);
const PAGE_SILENT = new Set(['variables_set', 'math_change', 'texte_set', 'texte_append', 'arduino_serial_print', 'comp_led']);
const PAGE_TFT = /^comp_(tft_(text|rect|circle|line|pixel|bar)|scr_(title|react|align|text|value|blink|icon|marquee|symbol|show))$/;
/** A « si » that only draws, or not, on the page. */
const quietIf = (b: Blockly.Block, id: string) => b.type === 'controls_if' && b.getDescendants(false).every((x) => !!x.outputConnection || x.type === 'controls_if' || PAGE_SILENT.has(x.type) || (PAGE_TFT.test(x.type) && x.getFieldValue('PART') === id && x.type !== 'comp_scr_show') || x.id === b.nextConnection?.targetBlock()?.id || !inside(b, x));
const inside = (b: Blockly.Block, x: Blockly.Block) => { for (let p = x.getSurroundParent(); p; p = p.getSurroundParent()) if (p === b) return true; return false; };
function newPage(b: Blockly.Block, g: Gen, id: string, kind: 'lcd' | 'oled' | 'tft'): boolean {
  if (kind === 'lcd' && g.lcdReserve === 8) return false; // big digits and charts change the drawings: a real clear is safer
  if (kind === 'oled' && b.getSurroundParent()?.type === 'comp_scr_transition') return false; // the effect shows the page: ending it here would show it before
  let last: Blockly.Block | null = null;
  for (let x = b.getNextBlock(); x; x = x.getNextBlock()) {
    if (!x.isEnabled()) continue;
    if (kind === 'tft') { if ((PAGE_TFT.test(x.type) && x.getFieldValue('PART') === id && (x.type !== 'comp_scr_show' || (x.getFieldValue('FX') === '0' && filmOf(x)))) || quietIf(x, id)) last = x; else if (!PAGE_SILENT.has(x.type)) break; }
    else if (PAGE_WRITES.has(x.type) && x.getFieldValue('PART') === id && (x.type !== 'comp_scr_show' || x.getFieldValue('FX') === '0')) last = x;
    else if (!PAGE_SILENT.has(x.type)) break;
  }
  if (!last) return false;
  g.pageEnds.set(last.id, kind === 'lcd' ? 'lcdFinPage();\n' : kind === 'tft' ? 'tftFinPage();\n' : 'oledFinPage();\n');
  return true;
}
f['comp_screen_clear'] = (b, g) => {
  const lcd = comp(b, 'lcds');
  if (lcd) {
    const part = state.circuit.parts.find((p) => p.id === lcd.id);
    useLcd(g, part?.rows === 4 ? 4 : 2);
    return stopMarquees(g) + (newPage(b, g, lcd.id, 'lcd') ? 'lcdDebutPage();  // la page est refaite sans clignoter\n' : 'lcdEffacer();\n');
  }
  if (comp(b, 'oleds')) {
    useOled(g, oledRowsOf(b));
    return stopMarquees(g) + (newPage(b, g, String(b.getFieldValue('PART')), 'oled') ? 'oledDebutPage();  // la page est refaite sans clignoter\n' : 'oledEffacer();\n');
  }
  const at = segIndex(b.getFieldValue('PART')), chip = partOf(String(b.getFieldValue('PART')))?.type;
  if (at >= 0 && (chip === 'ht16k33' || chip === 'max7219')) {
    useSeg(g);
    return `segEteindre(${at});\n`;
  }
  const tm = chip === 'tm1637' ? mod(b) : null;
  if (tm) {
    useTm(g);
    return tmPick(b, g) + 'tmEffacer();\n';
  }
  return notWired(b);
};

/** Puts a drawing's frames in flash memory and returns the name of its table. */
function useDrawing(b: Blockly.Block, g: Gen, id?: string): { name: string; count: number; h: number } | null {
  const d = state.drawings.find((x) => x.id === (id ?? b.getFieldValue('DRAWING')));
  if (!d) return null;
  const name = 'dessin_' + (d.name.normalize('NFD').replace(/[^\w]/g, '_').replace(/^(\d)/, '_$1') || d.id);
  const n = 16 * (d.h ?? 64); // bytes of a frame: 128 columns, 8 rows per byte
  if (!g.definitions.has('dessin:' + d.id)) {
    const own = d.frames.map((f64) => d.frames.indexOf(f64)); // the same picture twice is written once
    const frames = d.frames.map((f64, i) => {
      if (own[i] !== i) return '';
      const raw = Uint8Array.from(atob(f64), (ch) => ch.charCodeAt(0));
      const full = Array.from({ length: n }, (_, k) => raw[k] ?? 0);
      const bytes = state.light ? pack(full) : full;
      const hex = bytes.map((v) => '0x' + v.toString(16).padStart(2, '0'));
      const lines: string[] = [];
      for (let k = 0; k < bytes.length; k += 16) lines.push('  ' + hex.slice(k, k + 16).join(','));
      return `const uint8_t ${name}_${i + 1}[${bytes.length}] PROGMEM = {\n${lines.join(',\n')}\n};`;
    });
    g.definitions.set(
      'dessin:' + d.id,
      `// Dessin « ${d.name} » (${d.frames.length} image${d.frames.length > 1 ? 's' : ''})\n${frames.filter(Boolean).join('\n')}\nconst uint8_t *const ${name}[] PROGMEM = {${own.map((i) => `${name}_${i + 1}`).join(', ')}};`,
    );
  }
  return { name, count: d.frames.length, h: d.h ?? 64 };
}
f['comp_oled_draw'] = (b, g) => {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  const d = useDrawing(b, g);
  if (!d) return '// ⚠ choisis un dessin\n';
  if (d.h !== oledRowsOf(b)) return `// ⚠ ce dessin est en 128×${d.h} mais l’écran est en 128×${oledRowsOf(b)} : change la taille de l’écran (inspecteur) ou du dessin\n`;
  const k = g.value(b, 'FRAME', Order.NONE, '1');
  return `oledImage((const uint8_t *)pgm_read_ptr(&${d.name}[(int)constrain(${k}, 1, ${d.count}) - 1]));\n`;
};
f['comp_oled_anim'] = (b, g) => {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  const d = useDrawing(b, g);
  if (!d) return '// ⚠ choisis un dessin\n';
  if (d.h !== oledRowsOf(b)) return `// ⚠ ce dessin est en 128×${d.h} mais l’écran est en 128×${oledRowsOf(b)} : change la taille de l’écran (inspecteur) ou du dessin\n`;
  const i = g.nameDB_!.getDistinctName('image', Blockly.Names.NameType.VARIABLE);
  return `for (int ${i} = 0; ${i} < ${d.count}; ${i}++) {\n  oledImage((const uint8_t *)pgm_read_ptr(&${d.name}[${i}]));\n  delay(${g.value(b, 'MS', Order.NONE, '150')});\n}\n`;
};

/* ---- Événements ---- */
f['event_button'] = (b, g) => {
  const c = comp(b, 'buttons');
  const body = g.statementToCode(b, 'DO');
  if (!c) {
    g.events.push(g.prefixLines(notWired(b), g.INDENT));
    return null;
  }
  const pin = pinName(c.pin);
  g.setups.set('pin' + pin, `pinMode(${pin}, ${c.activeLow ? 'INPUT_PULLUP' : 'INPUT'});`);
  const v = g.nameDB_!.getDistinctName('avant', Blockly.Names.NameType.VARIABLE);
  g.events.push(g.prefixLines(`// quand ${partName(b)} est appuyé
static bool ${v} = false;
bool ${v}Maintenant = (digitalRead(${pin}) == ${c.activeLow ? 'LOW' : 'HIGH'});
if (${v}Maintenant && !${v}) {
${body}}
${v} = ${v}Maintenant;
`, g.INDENT));
  return null;
};
f['event_every'] = (b, g) => {
  const ms = g.value(b, 'MS', Order.NONE, '1000');
  const v = g.nameDB_!.getDistinctName('dernier', Blockly.Names.NameType.VARIABLE);
  g.events.push(g.prefixLines(`// toutes les ${ms} ms
static unsigned long ${v} = 0;
if (millis() - ${v} >= (unsigned long)(${ms})) {
  ${v} = millis();
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};

/* ------------------------------------------------------------------ */
/* Lot 4: motors, LED strip, keypad, joystick, sensors, clock, relay  */
/* ------------------------------------------------------------------ */
function mod(b: Blockly.Block): Record<string, string> | null {
  const id = b.getFieldValue('PART');
  const m = state.sim?.mods.find((x) => x.id === id);
  if (!m) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(m.pins)) out[k] = pinName(v);
  return out;
}
const cname = (b: Blockly.Block) => 'c' + String(b.getFieldValue('PART')).replace(/[^A-Za-z0-9]/g, '_');

/* ---- Moteur à courant continu (pont L298N) ---- */
function useMotor(g: Gen, m: Record<string, string>) {
  g.definitions.set('moteur', `// Moteur à courant continu avec un pont L298N : vitesse de -100 à 100 %
void moteurVitesse(uint8_t ena, uint8_t in1, uint8_t in2, float vitesse) {
  vitesse = constrain(vitesse, -100, 100);
  digitalWrite(in1, vitesse > 0 ? HIGH : LOW);
  digitalWrite(in2, vitesse < 0 ? HIGH : LOW);
  analogWrite(ena, fabs(vitesse) * 255 / 100);
}`);
  for (const k of ['ENA', 'IN1', 'IN2']) outputPin(g, m[k]);
}
f['comp_motor'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useMotor(g, m);
  return `moteurVitesse(${m.ENA}, ${m.IN1}, ${m.IN2}, ${b.getFieldValue('DIR') === '-1' ? '-' : ''}(${g.value(b, 'SPEED', Order.NONE, '50')}));\n`;
};
f['comp_motor_stop'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useMotor(g, m);
  return `moteurVitesse(${m.ENA}, ${m.IN1}, ${m.IN2}, 0);\n`;
};

/* ---- Moteur pas à pas 28BYJ-48 (carte ULN2003) ---- */
f['comp_stepper'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  g.definitions.set('pasapas', `// Moteur pas à pas 28BYJ-48 : 2048 pas par tour, 2 bobines à la fois
const uint8_t PAS_SEQUENCE[4] = {0b0011, 0b0110, 0b1100, 0b1001};
void pasTourner(uint8_t in1, uint8_t in2, uint8_t in3, uint8_t in4, int &phase, float degres) {
  long pas = degres * 2048 / 360;
  int sens = pas >= 0 ? 1 : -1;
  for (long i = 0; i < labs(pas); i++) {
    phase = (phase + sens + 4) % 4;
    uint8_t s = PAS_SEQUENCE[phase];
    digitalWrite(in1, s & 1);
    digitalWrite(in2, (s >> 1) & 1);
    digitalWrite(in3, (s >> 2) & 1);
    digitalWrite(in4, (s >> 3) & 1);
    delay(3);
  }
  digitalWrite(in1, LOW); digitalWrite(in2, LOW); digitalWrite(in3, LOW); digitalWrite(in4, LOW);  // moteur au repos
}`);
  const ph = 'phase_' + cname(b);
  g.definitions.set('phase:' + ph, `int ${ph} = 0;`);
  for (const k of ['IN1', 'IN2', 'IN3', 'IN4']) outputPin(g, m[k]);
  const dir = b.getFieldValue('DIR') === '-1' ? '-' : '';
  return `pasTourner(${m.IN1}, ${m.IN2}, ${m.IN3}, ${m.IN4}, ${ph}, ${dir}(${g.value(b, 'DEG', Order.NONE, '90')}));\n`;
};

const RUBAN_ESP = `// Ruban de LEDs WS2812 (NeoPixel) : 3 octets par LED (vert, rouge, bleu), envoyés à 800 kHz
portMUX_TYPE rubanVerrou = portMUX_INITIALIZER_UNLOCKED;
void IRAM_ATTR rubanEnvoyer(uint8_t broche, const uint8_t *donnees, uint16_t octets) {
  uint32_t us = getCpuFrequencyMhz(), masque = 1UL << (broche & 31);
  volatile uint32_t *haut = (volatile uint32_t *)(broche < 32 ? GPIO_OUT_W1TS_REG : GPIO_OUT1_W1TS_REG);
  volatile uint32_t *bas = (volatile uint32_t *)(broche < 32 ? GPIO_OUT_W1TC_REG : GPIO_OUT1_W1TC_REG);
  uint32_t long1 = us * 8 / 10, long0 = us * 35 / 100, tout = us * 5 / 4;
  portENTER_CRITICAL(&rubanVerrou);  // le timing doit être exact : 0,35 µs (bit 0) ou 0,8 µs (bit 1) à l'état haut
  uint32_t t = ESP.getCycleCount();
  while (octets--) {
    uint8_t octet = *donnees++;
    for (uint8_t k = 0; k < 8; k++) {
      uint32_t duree = (octet & 0x80) ? long1 : long0;
      while (ESP.getCycleCount() - t < tout) {}
      t = ESP.getCycleCount();
      *haut = masque;
      while (ESP.getCycleCount() - t < duree) {}
      *bas = masque;
      octet <<= 1;
    }
  }
  portEXIT_CRITICAL(&rubanVerrou);
  delayMicroseconds(80);  // pause de plus de 50 µs : les LEDs gardent les couleurs reçues
}`;
const RUBAN_8266 = RUBAN_ESP.replace('portMUX_TYPE rubanVerrou = portMUX_INITIALIZER_UNLOCKED;\n', '')
  .replace('getCpuFrequencyMhz(), masque = 1UL << (broche & 31)', 'ESP.getCpuFreqMHz(), masque = 1UL << broche')
  .replace(/ {2}volatile uint32_t \*haut[^\n]*\n[^\n]*\n/, '').replace('*haut = masque;', 'GPOS = masque;').replace('*bas = masque;', 'GPOC = masque;')
  .replace('portENTER_CRITICAL(&rubanVerrou);', 'noInterrupts();').replace('portEXIT_CRITICAL(&rubanVerrou);', 'interrupts();');
/** The C3 has 22 pins: only one register. */
const RUBAN_C3 = RUBAN_ESP.replace('(broche < 32 ? GPIO_OUT_W1TS_REG : GPIO_OUT1_W1TS_REG)', 'GPIO_OUT_W1TS_REG').replace('(broche < 32 ? GPIO_OUT_W1TC_REG : GPIO_OUT1_W1TC_REG)', 'GPIO_OUT_W1TC_REG').replace('(broche & 31)', 'broche');
const RUBAN_AVR = `// Ruban de LEDs WS2812 (NeoPixel) : 3 octets par LED (vert, rouge, bleu), envoyés à 800 kHz
void rubanEnvoyer(uint8_t broche, const uint8_t *donnees, uint16_t octets) {
  volatile uint8_t *port = portOutputRegister(digitalPinToPort(broche));
  uint8_t masque = digitalPinToBitMask(broche);
  uint8_t haut = *port | masque, bas = *port & ~masque;
  uint8_t sreg = SREG;
  cli();  // le timing doit être exact : 0,375 µs (bit 0) ou 0,75 µs (bit 1) à l'état haut
  while (octets--) {
    uint8_t octet = *donnees++, bits;
    asm volatile(
        "ldi %[bits], 8\\n"
        "1: st %a[port], %[haut]\\n"
        "nop\\n nop\\n nop\\n"
        "sbrs %[octet], 7\\n"
        "st %a[port], %[bas]\\n"
        "lsl %[octet]\\n"
        "nop\\n nop\\n nop\\n nop\\n"
        "st %a[port], %[bas]\\n"
        "nop\\n nop\\n"
        "dec %[bits]\\n"
        "brne 1b\\n"
        : [octet] "+r"(octet), [bits] "=&d"(bits)
        : [port] "e"(port), [haut] "r"(haut), [bas] "r"(bas));
  }
  SREG = sreg;
  delayMicroseconds(80);  // pause de plus de 50 µs : les LEDs gardent les couleurs reçues
}`;
/* ---- Ruban de LEDs WS2812 (NeoPixel) ---- */
function useStrip(b: Blockly.Block, g: Gen, m: Record<string, string>) {
  const part = state.circuit.parts.find((p) => p.id === b.getFieldValue('PART'));
  const n = part?.count ?? 8;
  const buf = 'ruban_' + cname(b);
  g.definitions.set('ruban', `${code8266() ? RUBAN_8266 : espCode() && chip() === 'c3' ? RUBAN_C3 : espCode() ? RUBAN_ESP : RUBAN_AVR}

void rubanCouleur(uint8_t *ruban, int nombre, int n, float r, float v, float b) {
  if (n < 1 || n > nombre) return;
  ruban[(n - 1) * 3] = constrain(v, 0, 255);
  ruban[(n - 1) * 3 + 1] = constrain(r, 0, 255);
  ruban[(n - 1) * 3 + 2] = constrain(b, 0, 255);
}`);
  g.definitions.set('buf:' + buf, `uint8_t ${buf}[${n * 3}];  // ${n} LEDs`);
  outputPin(g, m.DIN);
  return { buf, n, send: `rubanEnvoyer(${m.DIN}, ${buf}, ${n * 3});\n` };
}
f['comp_strip_pixel'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useStrip(b, g, m);
  const [r, gg, bl] = String(b.getFieldValue('COLOR')).split(',');
  return `rubanCouleur(${s.buf}, ${s.n}, ${g.value(b, 'N', Order.NONE, '1')}, ${r}, ${gg}, ${bl});\n` + s.send;
};
f['comp_strip_rgb'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useStrip(b, g, m);
  return `rubanCouleur(${s.buf}, ${s.n}, ${g.value(b, 'N', Order.NONE, '1')}, ${g.value(b, 'R', Order.NONE)}, ${g.value(b, 'G', Order.NONE)}, ${g.value(b, 'B', Order.NONE)});\n` + s.send;
};
f['comp_strip_fill'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useStrip(b, g, m);
  const [r, gg, bl] = String(b.getFieldValue('COLOR')).split(',');
  const i = g.nameDB_!.getDistinctName('led', Blockly.Names.NameType.VARIABLE);
  return `for (int ${i} = 1; ${i} <= ${s.n}; ${i}++) rubanCouleur(${s.buf}, ${s.n}, ${i}, ${r}, ${gg}, ${bl});\n` + s.send;
};

/* ---- Écran couleur TFT ILI9341 (SPI) ---- */
const hexByte = (n: number) => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
const TFT_COLORS: [string, string][] = [['noir', '0x0000'], ['blanc', '0xFFFF'], ['rouge', '0xF800'], ['vert', '0x07E0'], ['bleu', '0x001F'], ['jaune', '0xFFE0'], ['orange', '0xFD20'], ['cyan', '0x07FF'], ['magenta', '0xF81F'], ['violet', '0x780F'], ['rose', '0xFE19'], ['gris', '0x8410']];
function useTft(b: Blockly.Block, g: Gen): Record<string, string> | null {
  const m = mod(b);
  if (!m) return null;
  useSansAccent(g);
  const p = partOf(String(b.getFieldValue('PART'))), chip = p?.tftChip, [W, H] = tftDim(p);
  // red and blue the other way round, colours in negative: some screens are made so
  const madctl = hexByte(madctlOf(chip, { swap: !!p?.tftSwap, flip: !!p?.flip, mirror: !!p?.mirror })), inv = negOf(chip, !!p?.tftNeg) ? '0x21' : '0x20';
  const [dx, dy] = shiftOf(p), shift = dx || dy;
  g.definitions.set('tft', `// Écran couleur TFT ${chip ? chip.toUpperCase() : 'ILI9341'} ${W}×${H} en SPI : CS ${m.CS}, D/C ${m['D/C']}, RST ${m.RST} (MOSI et SCK sont les broches SPI de la carte)
#include <SPI.h>
const uint8_t TFT_CS = ${m.CS}, TFT_DC = ${m['D/C']}, TFT_RST = ${m.RST};
const int TFT_L = ${W}, TFT_H = ${H};  // largeur et hauteur
const uint8_t TFT_T = ${chip === 'st7735' ? 1 : 2};              // taille des lettres quand on compte en lignes et en colonnes
const uint8_t POLICE_T[96 + LETTRES_NB][5] PROGMEM = {
  ${fontTable()},
  @LETTRES_POLICE@
};
const uint8_t TFT_INIT[] PROGMEM = {
${chip === 'st7735' ? `  0xB1, 3, 0x01, 0x2C, 0x2D, 0xB2, 3, 0x01, 0x2C, 0x2D, 0xB3, 6, 0x01, 0x2C, 0x2D, 0x01, 0x2C, 0x2D, 0xB4, 1, 0x07,
  0xC0, 3, 0xA2, 0x02, 0x84, 0xC1, 1, 0xC5, 0xC2, 2, 0x0A, 0x00, 0xC3, 2, 0x8A, 0x2A, 0xC4, 2, 0x8A, 0xEE, 0xC5, 1, 0x0E,
  ${inv}, 0, 0x36, 1, ${madctl}, 0x3A, 1, 0x05,
  0xE0, 16, 0x02, 0x1C, 0x07, 0x12, 0x37, 0x32, 0x29, 0x2D, 0x29, 0x25, 0x2B, 0x39, 0x00, 0x01, 0x03, 0x10,
  0xE1, 16, 0x03, 0x1D, 0x07, 0x06, 0x2E, 0x2C, 0x29, 0x2D, 0x2E, 0x2E, 0x37, 0x3F, 0x00, 0x00, 0x02, 0x10, 0x13, 0, 0` : chip === 'st7789' ? `  0x3A, 1, 0x55, 0x36, 1, ${madctl}, ${inv}, 0, 0x13, 0, 0` : `  0xEF, 3, 0x03, 0x80, 0x02, 0xCF, 3, 0x00, 0xC1, 0x30, 0xED, 4, 0x64, 0x03, 0x12, 0x81, 0xE8, 3, 0x85, 0x00, 0x78,
  0xCB, 5, 0x39, 0x2C, 0x00, 0x34, 0x02, 0xF7, 1, 0x20, 0xEA, 2, 0x00, 0x00, 0xC0, 1, 0x23, 0xC1, 1, 0x10,
  0xC5, 2, 0x3E, 0x28, 0xC7, 1, 0x86, 0x36, 1, ${madctl}, 0x37, 1, 0x00, 0x3A, 1, 0x55, 0xB1, 2, 0x00, 0x18,
  0xB6, 3, 0x08, 0x82, 0x27, 0xF2, 1, 0x00, 0x26, 1, 0x01,
  0xE0, 15, 0x0F, 0x31, 0x2B, 0x0C, 0x0E, 0x08, 0x4E, 0xF1, 0x37, 0x07, 0x10, 0x03, 0x0E, 0x09, 0x00,
  0xE1, 15, 0x00, 0x0E, 0x14, 0x03, 0x11, 0x07, 0x31, 0xC1, 0x48, 0x08, 0x0F, 0x0C, 0x31, 0x36, 0x0F,${p?.tftNeg ? ' 0x21, 0,' : ''} 0`}
};
void tftCmd(uint8_t c) { digitalWrite(TFT_DC, LOW); digitalWrite(TFT_CS, LOW); SPI.transfer(c); digitalWrite(TFT_CS, HIGH); }
void tftData(uint8_t d) { digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW); SPI.transfer(d); digitalWrite(TFT_CS, HIGH); }
void tftData16(uint16_t d) { tftData(d >> 8); tftData(d & 0xFF); }
void tftInit() {
  pinMode(TFT_CS, OUTPUT); pinMode(TFT_DC, OUTPUT); pinMode(TFT_RST, OUTPUT);
  digitalWrite(TFT_CS, HIGH);
  SPI.begin();
  SPI.setClockDivider(${p?.tftSlow ? 'SPI_CLOCK_DIV8' : 'SPI_CLOCK_DIV2'});
  digitalWrite(TFT_RST, HIGH); delay(5); digitalWrite(TFT_RST, LOW); delay(20); digitalWrite(TFT_RST, HIGH); delay(150);
  tftCmd(0x01); delay(150);
${chip ? '  tftCmd(0x11); delay(150);\n' : ''}  for (const uint8_t *p = TFT_INIT; pgm_read_byte(p); ) {
    tftCmd(pgm_read_byte(p++));
    uint8_t n = pgm_read_byte(p++);
    while (n--) tftData(pgm_read_byte(p++));
  }
${chip ? '  tftCmd(0x29); delay(20);' : '  tftCmd(0x11); delay(120);\n  tftCmd(0x29);'}
}
void tftFenetre(int x0, int y0, int x1, int y1) {
${shift ? `  x0 += ${dx}; x1 += ${dx}; y0 += ${dy}; y1 += ${dy};  // la mémoire de cet écran commence un peu avant l'image\n` : ''}  tftCmd(0x2A); tftData16(x0); tftData16(x1);
  tftCmd(0x2B); tftData16(y0); tftData16(y1);
  tftCmd(0x2C);
}
void tftFlux(uint16_t c, uint32_t n) {
  uint8_t haut = c >> 8, bas = c & 0xFF;
  digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
  while (n--) { SPI.transfer(haut); SPI.transfer(bas); }
  digitalWrite(TFT_CS, HIGH);
}
void tftRempli(int x, int y, int l, int h, uint16_t c) {
  if (x < 0) { l += x; x = 0; }
  if (y < 0) { h += y; y = 0; }
  if (x + l > TFT_L) l = TFT_L - x;
  if (y + h > TFT_H) h = TFT_H - y;
  if (l <= 0 || h <= 0) return;
  tftFenetre(x, y, x + l - 1, y + h - 1);
  tftFlux(c, (uint32_t)l * h);
}
void tftPixel(int x, int y, uint16_t c) { tftRempli(x, y, 1, 1, c); }
// Glissement : l'image monte et sort par le haut (défilement de l'écran), puis on revient à zéro
void tftSortie() {
${chip === 'st7735' || p?.flip ? '  for (int d = 0; d < TFT_H; d += 8) { tftRempli(0, d, TFT_L, 8, 0x0000); delay(8); }' : `  tftCmd(0x33); tftData16(0); tftData16(320); tftData16(0);  // toute la hauteur défile
  for (int d = 16; d <= 320; d += 16) {
    tftRempli(0, d - 16, 240, 16, 0x0000);  // la bande qui revient en bas est noire
    tftCmd(0x37); tftData16(d % 320);
  }
  tftCmd(0x37); tftData16(0);`}
}
void tftLigne(int x0, int y0, int x1, int y1, uint16_t c) {
  if (y0 == y1) { tftRempli(min(x0, x1), y0, abs(x1 - x0) + 1, 1, c); return; }
  if (x0 == x1) { tftRempli(x0, min(y0, y1), 1, abs(y1 - y0) + 1, c); return; }
  int dx = abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
  while (true) {
    tftPixel(x0, y0, c);
    if (x0 == x1 && y0 == y1) break;
    int e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
void tftRect(int x, int y, int l, int h, uint16_t c, bool plein) {
  if (plein) { tftRempli(x, y, l, h, c); return; }
  tftRempli(x, y, l, 1, c); tftRempli(x, y + h - 1, l, 1, c); tftRempli(x, y, 1, h, c); tftRempli(x + l - 1, y, 1, h, c);
}
void tftCercle(int cx, int cy, int r, uint16_t c, bool plein) {
  int x = r, y = 0, err = 1 - r;
  while (x >= y) {
    if (plein) {
      tftRempli(cx - x, cy + y, 2 * x + 1, 1, c); tftRempli(cx - x, cy - y, 2 * x + 1, 1, c);
      tftRempli(cx - y, cy + x, 2 * y + 1, 1, c); tftRempli(cx - y, cy - x, 2 * y + 1, 1, c);
    } else {
      tftPixel(cx + x, cy + y, c); tftPixel(cx - x, cy + y, c); tftPixel(cx + x, cy - y, c); tftPixel(cx - x, cy - y, c);
      tftPixel(cx + y, cy + x, c); tftPixel(cx - y, cy + x, c); tftPixel(cx + y, cy - x, c); tftPixel(cx - y, cy - x, c);
    }
    y++;
    if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x) + 1; }
  }
}
void tftCar(uint8_t ch, int x, int y, int t, uint16_t fg, uint16_t bg) {
  if (ch == 0xDF) ch = 127;  // le degré
  if (ch < 32 || ch >= 0x80 + LETTRES_NB) ch = '?';
  if (x < 0 || y < 0 || x + 6 * t > TFT_L || y + 8 * t > TFT_H) return;
  tftFenetre(x, y, x + 6 * t - 1, y + 8 * t - 1);
  digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
  for (uint8_t ligne = 0; ligne < 8; ligne++)
    for (uint8_t sy = 0; sy < t; sy++)
      for (uint8_t col = 0; col < 6; col++) {
        uint16_t c = (col < 5 && (pgm_read_byte(&POLICE_T[ch - 32][col]) & (1 << ligne))) ? fg : bg;
        for (uint8_t sx = 0; sx < t; sx++) { SPI.transfer(c >> 8); SPI.transfer(c & 0xFF); }
      }
  digitalWrite(TFT_CS, HIGH);
}
void tftTexte(String s, int x, int y, int t, uint16_t fg, uint16_t bg) {
  for (unsigned int i = 0; i < s.length(); i++, x += 6 * t) {
    uint8_t c = lireLettre(s, i);
    tftCar(c, x, y, t, fg, bg);
  }
}
void tftBarre(float pourcent, int x, int y, int l, int h, uint16_t c) {
  int plein = (l - 2) * constrain(pourcent, 0, 100) / 100;
  tftRect(x, y, l, h, 0xFFFF, false);
  tftRempli(x + 1, y + 1, plein, h - 2, c);
  tftRempli(x + 1 + plein, y + 1, l - 2 - plein, h - 2, 0x0000);
}`);
  g.setups.set('tft', 'tftInit();');
  return m;
}
/** A letter of the colour screen when the program counts in lines and columns. */
const tftCell = (b: Blockly.Block) => { const p = partOf(String(b.getFieldValue('PART'))) ?? state.circuit.parts.find((x) => x.type === 'tft'); return p?.tftChip === 'st7735' ? [6, 8] : [12, 16]; };
const tftCol = (b: Blockly.Block, g: Gen, name: string, dflt: string) => g.value(b, name, Order.NONE, dflt);
f['tft_color'] = (b) => [String(b.getFieldValue('COLOR') || '0xFFFF'), Order.ATOMIC];
f['tft_rgb'] = (b, g) => {
  g.definitions.set('tftcouleur', `uint16_t tftCouleur(int r, int v, int b) { return ((constrain(r, 0, 255) & 0xF8) << 8) | ((constrain(v, 0, 255) & 0xFC) << 3) | (constrain(b, 0, 255) >> 3); }`);
  return [`tftCouleur(${g.value(b, 'R', Order.NONE, '0')}, ${g.value(b, 'G', Order.NONE, '0')}, ${g.value(b, 'B', Order.NONE, '0')})`, Order.ATOMIC];
};
f['comp_tft_clear'] = (b, g) => (useTft(b, g) ? stopMarquees(g) + (tftFast(b.getFieldValue('PART')) && newPage(b, g, String(b.getFieldValue('PART')), 'tft') ? `tftDebutPage(${tftCol(b, g, 'COLOR', '0')});  // la page est comparée à celle qui est affichée\n` : `tftRempli(0, 0, TFT_L, TFT_H, ${tftCol(b, g, 'COLOR', '0')});\n`) : notWired(b));
f['comp_tft_text'] = (b, g) => (useTft(b, g) ? `tftTexte(${textOf(b, g, 'TEXT')}, ${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'SIZE', Order.NONE, '2')}, ${tftCol(b, g, 'COLOR', '0xFFFF')}, ${tftCol(b, g, 'BG', '0')});\n` : notWired(b));
f['comp_tft_rect'] = (b, g) => (useTft(b, g) ? `tftRect(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'W', Order.NONE, '10')}, ${g.value(b, 'H', Order.NONE, '10')}, ${tftCol(b, g, 'COLOR', '0xFFFF')}, ${b.getFieldValue('MODE') === '1'});\n` : notWired(b));
f['comp_tft_circle'] = (b, g) => (useTft(b, g) ? `tftCercle(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'R', Order.NONE, '10')}, ${tftCol(b, g, 'COLOR', '0xFFFF')}, ${b.getFieldValue('MODE') === '1'});\n` : notWired(b));
f['comp_tft_line'] = (b, g) => (useTft(b, g) ? `tftLigne(${g.value(b, 'X1', Order.NONE, '0')}, ${g.value(b, 'Y1', Order.NONE, '0')}, ${g.value(b, 'X2', Order.NONE, '10')}, ${g.value(b, 'Y2', Order.NONE, '10')}, ${tftCol(b, g, 'COLOR', '0xFFFF')});\n` : notWired(b));
f['comp_tft_pixel'] = (b, g) => (useTft(b, g) ? `tftPixel(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${tftCol(b, g, 'COLOR', '0xFFFF')});\n` : notWired(b));
f['comp_tft_bar'] = (b, g) => (useTft(b, g) ? `tftBarre(${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'W', Order.NONE, '100')}, ${g.value(b, 'H', Order.NONE, '16')}, ${tftCol(b, g, 'COLOR', '0x07E0')});\n` : notWired(b));

function useTftGraph(g: Gen) {
  g.definitions.set('tftgraph', `// Graphiques de l'écran couleur : jauge à aiguille, courbe qui défile, boutons dessinés
void tftJauge(float v, float mini, float maxi, int cx, int cy, int r, uint16_t c) {
  float p = constrain((v - mini) / (maxi - mini), 0, 1);
  tftRempli(cx - r, cy - r, 2 * r + 1, r + 1, 0x0000);  // efface le demi-disque
  for (int a = 0; a <= 180; a += 3) {  // le cadran : un arc et des graduations
    float t = a * PI / 180;
    tftPixel(cx - r * cos(t), cy - r * sin(t), 0xFFFF);
    if (a % 30 == 0) tftLigne(cx - (r - 6) * cos(t), cy - (r - 6) * sin(t), cx - r * cos(t), cy - r * sin(t), 0xFFFF);
  }
  float t = p * PI;
  tftLigne(cx, cy, cx - (r - 8) * cos(t), cy - (r - 8) * sin(t), c);
  tftLigne(cx + 1, cy, cx + 1 - (r - 8) * cos(t), cy - (r - 8) * sin(t), c);
  tftCercle(cx, cy, 4, c, true);
}
uint8_t tftHisto[TFT_L];
uint8_t tftNbPoints = 0;
void tftCourbe(float v, float mini, float maxi, int x, int y, int l, int h, uint16_t c) {
  l = constrain(l, 2, TFT_L);
  uint8_t ny = h - 1 - (uint8_t)(constrain((v - mini) / (maxi - mini), 0, 1) * (h - 1));
  if (tftNbPoints == 0) tftRect(x - 1, y - 1, l + 2, h + 2, 0x8410, false);
  if (tftNbPoints < l) {  // la courbe avance vers la droite
    tftHisto[tftNbPoints] = ny;
    tftPixel(x + tftNbPoints, y + ny, c);
    tftNbPoints++;
    return;
  }
  for (int i = 0; i < l; i++) {  // puis elle glisse à gauche : seules les colonnes qui changent sont redessinées
    uint8_t ancien = tftHisto[i], nouveau = i < l - 1 ? tftHisto[i + 1] : ny;
    if (ancien != nouveau) {
      tftPixel(x + i, y + ancien, 0x0000);
      tftPixel(x + i, y + nouveau, c);
    }
    tftHisto[i] = nouveau;
  }
}
void tftBouton(String texte, int x, int y, int l, int h, uint16_t c, bool choisi) {
  tftRempli(x + 2, y, l - 4, h, choisi ? c : 0x0000);
  tftRempli(x, y + 2, l, h - 4, choisi ? c : 0x0000);
  tftRect(x + 2, y, l - 4, 1, c, true); tftRect(x + 2, y + h - 1, l - 4, 1, c, true);
  tftRect(x, y + 2, 1, h - 4, c, true); tftRect(x + l - 1, y + 2, 1, h - 4, c, true);
  int t = h >= 30 ? 2 : 1;
  int n = 0;
  for (unsigned int i = 0; i < texte.length(); i++) if (((uint8_t)texte[i] & 0xC0) != 0x80) n++;
  tftTexte(texte, x + (l - n * 6 * t) / 2, y + (h - 8 * t) / 2, t, choisi ? 0x0000 : c, choisi ? c : 0x0000);
}`);
}
f['comp_tft_gauge'] = (b, g) => {
  if (!useTft(b, g)) return notWired(b);
  useTftGraph(g);
  return `tftJauge(${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'MIN', Order.NONE, '0')}, ${g.value(b, 'MAX', Order.NONE, '100')}, ${g.value(b, 'X', Order.NONE, '120')}, ${g.value(b, 'Y', Order.NONE, '160')}, ${g.value(b, 'R', Order.NONE, '60')}, ${tftCol(b, g, 'COLOR', '0xF800')});\n`;
};
f['comp_tft_graph'] = (b, g) => {
  if (!useTft(b, g)) return notWired(b);
  useTftGraph(g);
  return `tftCourbe(${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'MIN', Order.NONE, '0')}, ${g.value(b, 'MAX', Order.NONE, '100')}, ${g.value(b, 'X', Order.NONE, '10')}, ${g.value(b, 'Y', Order.NONE, '200')}, ${g.value(b, 'W', Order.NONE, '220')}, ${g.value(b, 'H', Order.NONE, '100')}, ${tftCol(b, g, 'COLOR', '0x07E0')});\n`;
};
f['comp_tft_button'] = (b, g) => {
  if (!useTft(b, g)) return notWired(b);
  useTftGraph(g);
  return `tftBouton(${textOf(b, g, 'TEXT')}, ${g.value(b, 'X', Order.NONE, '20')}, ${g.value(b, 'Y', Order.NONE, '20')}, ${g.value(b, 'W', Order.NONE, '200')}, ${g.value(b, 'H', Order.NONE, '40')}, ${tftCol(b, g, 'COLOR', '0x07FF')}, ${b.getFieldValue('STATE') === '1'});\n`;
};

/* ---- Matrice de LEDs (un ruban rangé en lignes) ---- */
function useMatrix(b: Blockly.Block, g: Gen, m: Record<string, string>) {
  const s = useStrip(b, g, m);
  const part = state.circuit.parts.find((p) => p.id === b.getFieldValue('PART'));
  const cols = part?.cols ?? 8;
  const rows = Math.max(1, Math.round(s.n / cols));
  const zig = part?.zigzag ? 'true' : 'false';
  useSansAccent(g);
  g.definitions.set('matrice', `// Matrice de LEDs : ${cols} colonnes, ${rows} lignes${part?.zigzag ? ', câblée en zigzag' : ''}. Les coordonnées partent de 1 en haut à gauche.
const uint8_t POLICE_MX[96 + LETTRES_NB][5] PROGMEM = {
  ${fontTable()},
  @LETTRES_POLICE@
};
const uint8_t ICONES_MX[${ECR_ICONES.length}][8] PROGMEM = {
${ECR_ICONES.map(([n, v]) => `  {${v}},  // ${n}`).join('\n')}
};
void matPixel(uint8_t *buf, int cols, int nombre, bool zigzag, int x, int y, float r, float v, float b) {
  x--; y--;
  if (x < 0 || y < 0 || x >= cols || y * cols >= nombre) return;
  rubanCouleur(buf, nombre, y * cols + ((zigzag && (y & 1)) ? cols - 1 - x : x) + 1, r, v, b);
}
void matTexte(uint8_t *buf, int cols, int nombre, bool zigzag, String s, int decalage, float r, float v, float b) {
  String t = "";
  for (unsigned int i = 0; i < s.length(); i++) {
    uint8_t c = lireLettre(s, i);
    t += (char)c;
  }
  memset(buf, 0, nombre * 3);
  int lignes = nombre / cols;
  for (int x = 0; x < cols; x++) {
    int pos = x + decalage, c = pos / 6, col = pos % 6;
    if (pos < 0 || c >= (int)t.length() || col == 5) continue;
    uint8_t ch = t[c];
    if (ch == 0xDF) ch = 127;
    if (ch < 32 || ch >= 0x80 + LETTRES_NB) ch = '?';
    uint8_t colonne = pgm_read_byte(&POLICE_MX[ch - 32][col]);
    for (int y = 0; y < 8 && y < lignes; y++) if (colonne & (1 << y)) matPixel(buf, cols, nombre, zigzag, x + 1, y + 1, r, v, b);
  }
}
void matIcone(uint8_t *buf, int cols, int nombre, bool zigzag, int i, float r, float v, float b) {
  memset(buf, 0, nombre * 3);
  for (int y = 0; y < 8; y++)
    for (int x = 0; x < 5; x++)
      if (pgm_read_byte(&ICONES_MX[i][y]) & (1 << (4 - x))) matPixel(buf, cols, nombre, zigzag, x + 1 + (cols - 5) / 2, y + 1, r, v, b);
}`);
  return { ...s, args: `${s.buf}, ${cols}, ${s.n}, ${zig}`, cols };
}
const mxColor = (b: Blockly.Block) => String(b.getFieldValue('COLOR') || '255,255,255');
f['comp_mx_pixel'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  return `matPixel(${s.args}, ${g.value(b, 'X', Order.NONE, '1')}, ${g.value(b, 'Y', Order.NONE, '1')}, ${mxColor(b)});\n` + s.send;
};
f['comp_mx_clear'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  return `memset(${s.buf}, 0, sizeof(${s.buf}));\n` + s.send;
};
f['comp_mx_char'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  return `matTexte(${s.args}, ${textOf(b, g, 'TEXT')}, -(${s.cols} - 5) / 2, ${mxColor(b)});\n` + s.send;
};
f['comp_mx_icon'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  return `matIcone(${s.args}, ${Number(b.getFieldValue('ICON')) || 0}, ${mxColor(b)});\n` + s.send;
};
f['comp_mx_scroll'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  const i = g.nameDB_!.getDistinctName('pas', Blockly.Names.NameType.VARIABLE);
  return `{\n  String t = ${textOf(b, g, 'TEXT')};\n  for (int ${i} = -${s.cols}; ${i} < (int)t.length() * 6; ${i}++) {\n    matTexte(${s.args}, t, ${i}, ${mxColor(b)});\n    ${s.send.trim()}\n    delay(${g.value(b, 'MS', Order.NONE, '100')});\n  }\n}\n`;
};

/* ---- Clavier 4×4 ---- */
function useKeypad(g: Gen, m: Record<string, string>) {
  g.definitions.set('clavier', `// Clavier 4×4 : on met une ligne à 0 V et on regarde quelle colonne passe à 0 V
char clavierTouche(uint8_t l1, uint8_t l2, uint8_t l3, uint8_t l4, uint8_t c1, uint8_t c2, uint8_t c3, uint8_t c4) {
  const char touches[4][4] = {{'1', '2', '3', 'A'}, {'4', '5', '6', 'B'}, {'7', '8', '9', 'C'}, {'*', '0', '#', 'D'}};
  const uint8_t lignes[4] = {l1, l2, l3, l4}, colonnes[4] = {c1, c2, c3, c4};
  char trouve = 0;
  for (uint8_t c = 0; c < 4; c++) pinMode(colonnes[c], INPUT_PULLUP);
  for (uint8_t l = 0; l < 4 && !trouve; l++) {
    for (uint8_t k = 0; k < 4; k++) pinMode(lignes[k], INPUT_PULLUP);
    pinMode(lignes[l], OUTPUT);
    digitalWrite(lignes[l], LOW);
    delayMicroseconds(10);
    for (uint8_t c = 0; c < 4; c++) if (digitalRead(colonnes[c]) == LOW) trouve = touches[l][c];
  }
  for (uint8_t k = 0; k < 4; k++) pinMode(lignes[k], INPUT_PULLUP);
  return trouve;
}`);
  return `clavierTouche(${m.R1}, ${m.R2}, ${m.R3}, ${m.R4}, ${m.C1}, ${m.C2}, ${m.C3}, ${m.C4})`;
}
f['comp_key_is'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  return [`(${useKeypad(g, m)} == '${b.getFieldValue('KEY')}')`, Order.ATOMIC];
};
f['comp_key_text'] = (b, g) => {
  const m = mod(b);
  if (!m) return [`String("") /* ⚠ ${partName(b)} pas branché */`, Order.ATOMIC];
  g.definitions.set('clavierTexte', 'String toucheTexte(char k) { return k ? String(k) : String(""); }');
  return [`toucheTexte(${useKeypad(g, m)})`, Order.POSTFIX];
};
f['comp_key_digit'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  g.definitions.set('clavierChiffre', "int toucheChiffre(char k) { return k >= '0' && k <= '9' ? k - '0' : -1; }");
  return [`toucheChiffre(${useKeypad(g, m)})`, Order.POSTFIX];
};

/* ---- Joystick ---- */
f['comp_joy'] = (b) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  return [`((analogRead(${m[b.getFieldValue('AXIS')]}) - 512) / 5.12)`, Order.ATOMIC];
};
f['comp_joy_press'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  g.setups.set('pin' + m.SEL, `pinMode(${m.SEL}, INPUT_PULLUP);`);
  return [`(digitalRead(${m.SEL}) == LOW)`, Order.ATOMIC];
};

/* ---- Encodeur rotatif KY-040 ---- */
function useEncoder(g: Gen, m: Record<string, string>) {
  g.definitions.set('encodeur', `// Encodeur rotatif : CLK ${m.CLK}, DT ${m.DT}, SW ${m.SW}. Appelle encLire() souvent : les blocs le font pour toi.
const uint8_t ENC_CLK = ${m.CLK}, ENC_DT = ${m.DT}, ENC_SW = ${m.SW};
int encPosition = 0;
int encDroite = 0, encGauche = 0;  // crans tournés depuis la dernière question
uint8_t encEtat = 3;
int8_t encPas = 0;
void encLire() {
  const int8_t table[16] = {0, -1, 1, 0, 1, 0, 0, -1, -1, 0, 0, 1, 0, 1, -1, 0};
  uint8_t e = (digitalRead(ENC_CLK) << 1) | digitalRead(ENC_DT);
  if (e == (encEtat & 3)) return;
  encPas += table[((encEtat & 3) << 2) | e];
  encEtat = e;
  if (e == 3) {  // retour au repos : un cran de plus
    if (encPas >= 2) { encPosition++; encDroite++; }
    else if (encPas <= -2) { encPosition--; encGauche++; }
    encPas = 0;
  }
}
bool encCran(int &n) { encLire(); if (n > 0) { n--; return true; } return false; }`);
  g.setups.set('encodeur', 'pinMode(ENC_CLK, INPUT_PULLUP);\n  pinMode(ENC_DT, INPUT_PULLUP);\n  pinMode(ENC_SW, INPUT_PULLUP);');
}
f['comp_enc_right'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useEncoder(g, m);
  return ['encCran(encDroite)', Order.ATOMIC];
};
f['comp_enc_left'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useEncoder(g, m);
  return ['encCran(encGauche)', Order.ATOMIC];
};
f['comp_enc_pos'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useEncoder(g, m);
  return ['(encLire(), encPosition)', Order.ATOMIC];
};
f['comp_enc_reset'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useEncoder(g, m);
  return `encPosition = ${g.value(b, 'VALUE', Order.NONE, '0')};\n`;
};
f['comp_enc_btn'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useEncoder(g, m);
  return ['(digitalRead(ENC_SW) == LOW)', Order.ATOMIC];
};

/* ---- Détecteur de mouvement PIR ---- */
f['comp_pir'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  g.setups.set('pin' + m.OUT, `pinMode(${m.OUT}, INPUT);`);
  return [`(digitalRead(${m.OUT}) == HIGH)`, Order.ATOMIC];
};

/* ---- Capteur DHT22 (température et humidité) ---- */
f['comp_dht'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  g.definitions.set('dht', `// Capteur DHT22 : on le lit au plus toutes les 2 secondes (il ne va pas plus vite)
float dhtTemperature = 0, dhtHumidite = 0;
unsigned long dhtDerniereLecture = 0;
void dhtLire(uint8_t broche) {
  if (dhtDerniereLecture && millis() - dhtDerniereLecture < 2000) return;
  dhtDerniereLecture = millis() | 1;
  uint8_t d[5] = {0, 0, 0, 0, 0};
  digitalWrite(broche, HIGH);
  pinMode(broche, OUTPUT);
  digitalWrite(broche, LOW);   // signal de départ : 0 V pendant 2 ms
  delay(2);
  digitalWrite(broche, HIGH);
  delayMicroseconds(30);
  pinMode(broche, INPUT_PULLUP);
  if (pulseIn(broche, HIGH, 300) == 0) return;  // le capteur ne répond pas
  for (uint8_t i = 0; i < 40; i++) {
    unsigned long t = pulseIn(broche, HIGH, 200);  // 26 µs = 0, 70 µs = 1
    if (t == 0) return;
    d[i / 8] = (d[i / 8] << 1) | (t > 45 ? 1 : 0);
  }
  if (((d[0] + d[1] + d[2] + d[3]) & 0xFF) != d[4]) return;  // erreur de transmission
  dhtHumidite = ((d[0] << 8) | d[1]) / 10.0;
  dhtTemperature = (((d[2] & 0x7F) << 8) | d[3]) / 10.0 * ((d[2] & 0x80) ? -1 : 1);
}
float dhtValeur(uint8_t broche, bool temperature) {
  dhtLire(broche);
  return temperature ? dhtTemperature : dhtHumidite;
}`);
  return [`dhtValeur(${m.SDA}, ${b.getFieldValue('WHAT') === 'T' ? 'true' : 'false'})`, Order.POSTFIX];
};

/* ---- Horloge DS1307 (I2C, adresse 0x68) ---- */
function useRtc(g: Gen) {
  g.definitions.set('horloge', `// Horloge DS1307 (I2C, adresse 0x68) : les nombres sont rangés en BCD (2 chiffres par octet)
#include <Wire.h>
uint8_t horlogeRegistres[7];
unsigned long horlogeLue = 0;
void horlogeLire() {
  if (horlogeLue && millis() - horlogeLue < 200) return;
  horlogeLue = millis() | 1;
  Wire.beginTransmission(0x68);
  Wire.write(0);
  Wire.endTransmission();
  Wire.requestFrom(0x68, 7);
  for (uint8_t i = 0; i < 7; i++) horlogeRegistres[i] = Wire.available() ? Wire.read() : 0;
}
int horlogeValeur(uint8_t i) {
  horlogeLire();
  uint8_t v = horlogeRegistres[i] & (i == 0 ? 0x7F : i == 2 ? 0x3F : 0xFF);
  int n = (v >> 4) * 10 + (v & 0x0F);
  return i == 6 ? 2000 + n : n;
}
String deuxChiffres(int n) { return n < 10 ? "0" + String(n) : String(n); }
String horlogeTexte() {
  return deuxChiffres(horlogeValeur(2)) + ":" + deuxChiffres(horlogeValeur(1)) + ":" + deuxChiffres(horlogeValeur(0));
}
uint8_t versBCD(int n) { return ((n / 10) << 4) | (n % 10); }
void horlogeRegler(int h, int m, int s) {
  Wire.beginTransmission(0x68);
  Wire.write(0);
  Wire.write(versBCD(constrain(s, 0, 59)));
  Wire.write(versBCD(constrain(m, 0, 59)));
  Wire.write(versBCD(constrain(h, 0, 23)));
  Wire.endTransmission();
  horlogeLue = 0;
}`);
  g.setups.set('wire', 'Wire.begin();');
}
f['comp_rtc'] = (b, g) => {
  if (!mod(b)) return notWiredVal(b);
  useRtc(g);
  return [`horlogeValeur(${b.getFieldValue('WHAT')})`, Order.POSTFIX];
};
f['comp_rtc_text'] = (b, g) => {
  if (!mod(b)) return [`String("--:--:--") /* ⚠ ${partName(b)} pas branché */`, Order.ATOMIC];
  useRtc(g);
  return ['horlogeTexte()', Order.POSTFIX];
};
f['comp_rtc_set'] = (b, g) => {
  if (!mod(b)) return notWired(b);
  useRtc(g);
  return `horlogeRegler(${g.value(b, 'H', Order.NONE, '12')}, ${g.value(b, 'M', Order.NONE, '0')}, ${g.value(b, 'S', Order.NONE, '0')});\n`;
};

/** « Écran rapide » for the colour screen (fasttft.ts). */
const tftFast = (id: unknown) => { const p = partOf(String(id)); return p?.type === 'tft' && !!p.fast; };
function fastColour(g: Gen) {
  const c = g.definitions.get('tft');
  if (!c || !state.circuit.parts.some((p) => p.type === 'tft' && p.fast)) return;
  g.definitions.set('tft', fastTft(c, espCode(), onEsp() || megaChip()));
  for (const [k, v] of g.definitions) if (/ECR_ICONES\[i\]/.test(v))
    g.definitions.set(k, v.replace(/for \(uint8_t y = 0; y < 8; y\+\+\)\n    for \(uint8_t x = 0; x < 5; x\+\+\) tftRempli\(\(c - 1\) \* 6[^\n]*?0x0000\);/, 'tftPetite(ECR_ICONES[i], (c - 1) * 6 * TFT_T, (l - 1) * 8 * TFT_T, TFT_T, 0xFFFF, 0x0000);')
      .replace(/for \(uint8_t j = 0; j < 8; j\+\+\)\n    for \(uint8_t k = 0; k < 5; k\+\+\) tftRempli\([^\n]*/, 'tftPetite(ECR_ICONES[i], x, y, t, c, fond);'));
  g.mainLoop = g.INDENT + 'tftTour();\n' + g.mainLoop;
}
/** « Écran rapide »: a faster I2C bus, and only the pieces of 32 columns that changed are sent. */
function fastScreens(g: Gen) {
  const i2c = state.circuit.parts.filter((p) => i2cOf(p) !== null);
  if (!i2c.some((p) => p.fast && !p.officialLib)) return;
  const c = g.definitions.get('oled');
  const whole = [...g.definitions.values(), ...g.setups.values()].join('\n');
  if (!whole.includes('Wire.begin()')) return;
  const speed = i2c.every((p) => p.type === 'oled') ? 800000 : 400000;
  g.setups.set('i2crapide', `Wire.setClock(${speed});  // écran rapide : ${speed / 1000} kHz`);
  const from = c?.indexOf('void oledMontrer() {\n  if (oledCache) return;') ?? -1;
  if (!c || from < 0) return;
  const end = c.indexOf('\n}\n', from) + 3, old = c.slice(from, end);
  const octet = /somme >> 11\) \+ (.*);/.exec(old)![1], send = /k\+\+\) Wire\.write\((.*)\);/.exec(old)![1];
  g.definitions.set('oled', c.slice(0, from) + `void oledMontrer() {
  if (oledCache) return;
  for (uint8_t p = 0; p < OLED_PAGES; p++) {
    uint16_t avant[4];
    bool suite = false;  // le morceau d'avant vient d'être envoyé : l'écran est déjà au bon endroit
    memcpy(avant, oledSommes[oledN][p], sizeof(avant));
    for (uint8_t m = 0; m < 4; m++) {  // quatre morceaux de 32 colonnes
      uint16_t somme = 7;
      for (uint8_t i = m * 32; i < m * 32 + 32; i++) somme = (somme << 5) + (somme >> 11) + ${octet};
      if (!somme) somme = 1;
      if (somme == avant[m]) { suite = false; continue; }  // ce morceau n'a pas changé
      avant[m] = somme;
      if (!suite) oledZone(m * 32, 127, p, p);
      suite = true;
      for (int i = p * 128 + m * 32; i < p * 128 + m * 32 + 32; i += 16) {
        Wire.beginTransmission(OLED_ADRESSE);
        Wire.write(0x40);
        for (uint8_t k = 0; k < 16; k++) Wire.write(${send});
        Wire.endTransmission();
      }
    }
    memcpy(oledSommes[oledN][p], avant, sizeof(avant));
  }
}
` + c.slice(end));
  for (const [k, v] of g.definitions)
    if (v.includes('oledSommes')) g.definitions.set(k, v.replace('uint16_t oledSommes[OLED_NB][8];  // un résumé de chaque bande de l\'écran : une bande qui', 'uint16_t oledSommes[OLED_NB][8][4];  // un résumé de chaque morceau de l\'écran : un morceau qui').replace(/oledSommes\[oledN\]\[p\] = 0;/g, 'memset(oledSommes[oledN][p], 0, 8);'));
}

/* ---- Relais ---- */
/** TM1637 : the display is driven with two wires, no library. */
/** Written at the end: all the blocks are known, and so are the drivers of the screens. */
function autoLight(g: Gen) {
  const list: AutoScreen[] = [...g.autoScreens].map(([id, rules]) => {
    const p = partOf(id)!;
    const pick = (kind: 'lcd' | 'oled', body: string) => {
      const all = kind === 'lcd' ? lcdList(g).length : oledList(g).length, k = screenIndex(g).find((x) => x.id === id)?.n ?? 0;
      return all > 1 ? `uint8_t autre = ${kind}N;\n${kind}N = ${k};\n${body}\n${kind}N = autre;` : body;
    };
    const pin = p.type === 'lcd' ? state.sim?.lcds.find((x) => x.id === id)?.pins?.A : undefined;
    const set = p.type === 'oled' ? pick('oled', 'if (avant == 0 || pc == 0) oledCmd(pc ? 0xAF : 0xAE);  // allumer ou éteindre : l\'image reste en mémoire\nif (pc) oledLuminosite(pc);')
      : p.type === 'lcd' ? (pin !== undefined ? `analogWrite(${pinName(pin)}, pc * 255L / 100);` : pick('lcd', 'if (avant <= 0 || pc < 3 || pc > 8) lcdRetroeclairage(pc > 2);  // module I2C : seulement allumé ou éteint'))
      : `const uint8_t niveau = pc * 7L / 100;\nif (pc && (avant < 0 || niveau != avant * 7L / 100)) segLuminosite(${segIndex(id)}, niveau);\nif (avant == 0 || pc == 0) segAllumer(${segIndex(id)}, pc > 0);`;
    return { name: partLabel(state.circuit, p).replace(/[\r\n]/g, ' '), set, ...rules };
  });
  g.definitions.set('ecrauto', autoCode(list));
}
function useTm(g: Gen) {
  const all = segList().filter((x) => x.p.type === 'tm1637'), many = all.length > 1, m = all[0].pins;
  const lum = many ? 'tmLums[tmNum]' : 'tmLum';
  // the 6-digit model: its chip numbers the digits 3 2 1 6 5 4
  const sizes = all.map((x) => segSize(x.p)), top = Math.max(...sizes), six = top === 6, mixed = new Set(sizes).size > 1, nb = six ? 'TM_NB' : '4';
  g.definitions.set('tm1637', `// Afficheur ${mixed ? '4 et 6' : top} chiffres TM1637 : ${all.map((x) => `CLK ${x.pins.CLK}, DIO ${x.pins.DIO}`).join(' ; ')}
${many ? `const uint8_t TM_BROCHES[${all.length}][2] = {${all.map((x) => `{${x.pins.CLK}, ${x.pins.DIO}}`).join(', ')}};
uint8_t TM_CLK = ${m.CLK}, TM_DIO = ${m.DIO};  // celui dont on parle : tmChoisir() le change` : `const uint8_t TM_CLK = ${m.CLK}, TM_DIO = ${m.DIO};`}
${!six ? '' : `const uint8_t TM_PLACES[6] = {2, 1, 0, 5, 4, 3};  // sur 6 chiffres, la puce les range dans cet ordre
${mixed ? `const uint8_t TM_TAILLES[${all.length}] = {${sizes.join(', ')}};
uint8_t TM_NB = ${sizes[0]};  // nombre de chiffres de celui dont on parle
` : 'const uint8_t TM_NB = 6;  // nombre de chiffres\n'}`}const uint8_t TM_CHIFFRES[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};
${many ? `uint8_t tmMem[${all.length}][${top}], *tmSeg = tmMem[0];  // ce qui est affiché (segments a à g, point)
uint8_t tmLums[${all.length}] = {${all.map(() => 7).join(', ')}}, tmNum = 0;  // luminosité de 0 à 7
void tmChoisir(uint8_t n) { tmNum = n; tmSeg = tmMem[n]; ${mixed ? 'TM_NB = TM_TAILLES[n]; ' : ''}TM_CLK = TM_BROCHES[n][0]; TM_DIO = TM_BROCHES[n][1]; }` : `uint8_t tmSeg[${top}] = {${Array(top).fill(0).join(', ')}};  // ce qui est affiché (segments a à g, point)
uint8_t tmLum = 7;                // luminosité de 0 à 7`}

void tmDebut() {
  pinMode(TM_DIO, OUTPUT);
  digitalWrite(TM_DIO, HIGH);
  digitalWrite(TM_CLK, HIGH);
  delayMicroseconds(5);
  digitalWrite(TM_DIO, LOW);
  delayMicroseconds(5);
}

void tmFin() {
  digitalWrite(TM_CLK, LOW);
  digitalWrite(TM_DIO, LOW);
  delayMicroseconds(5);
  digitalWrite(TM_CLK, HIGH);
  delayMicroseconds(5);
  digitalWrite(TM_DIO, HIGH);
  delayMicroseconds(5);
}

void tmOctet(uint8_t b) {
  for (uint8_t i = 0; i < 8; i++) {
    digitalWrite(TM_CLK, LOW);
    digitalWrite(TM_DIO, b & 1);
    b >>= 1;
    delayMicroseconds(5);
    digitalWrite(TM_CLK, HIGH);
    delayMicroseconds(5);
  }
  digitalWrite(TM_CLK, LOW);
  pinMode(TM_DIO, INPUT);  // l'afficheur répond (accusé de réception) : on lâche la ligne
  delayMicroseconds(5);
  digitalWrite(TM_CLK, HIGH);
  delayMicroseconds(5);
  digitalWrite(TM_CLK, LOW);
  digitalWrite(TM_DIO, LOW);  // on reprend la ligne à 0, horloge basse
  pinMode(TM_DIO, OUTPUT);
}

void tmEnvoyer() {
  tmDebut(); tmOctet(0x40); tmFin();  // écriture avec adresse qui avance
  tmDebut(); tmOctet(0xC0);
  for (uint8_t i = 0; i < ${nb}; i++) tmOctet(tmSeg[${six ? (mixed ? 'TM_NB == 6 ? TM_PLACES[i] : i' : 'TM_PLACES[i]') : 'i'}]);
  tmFin();
  tmDebut(); tmOctet(0x88 | ${lum}); tmFin();  // allumé, luminosité
}

void tmNombre(long n) {
  bool negatif = n < 0;
  if (negatif) n = -n;
  for (uint8_t i = 0; i < ${nb}; i++) tmSeg[i] = 0;
  if (n > ${mixed ? '(TM_NB == 6 ? (negatif ? 99999L : 999999L) : (negatif ? 999L : 9999L))' : six ? '(negatif ? 99999L : 999999L)' : '(negatif ? 999 : 9999)'}) {
    for (uint8_t i = 0; i < ${nb}; i++) tmSeg[i] = 0x40;  // trop grand : des tirets
  } else {
    int i = ${six ? 'TM_NB - 1' : 3};
    do {
      tmSeg[i--] = TM_CHIFFRES[n % 10];
      n /= 10;
    } while (n > 0 && i >= 0);
    if (negatif && i >= 0) tmSeg[i] = 0x40;
  }
  tmEnvoyer();
}

void tmHeure(int a, int b) {
  a = constrain(a, 0, 99);
  b = constrain(b, 0, 99);
${six ? '  for (uint8_t i = 0; i < TM_NB; i++) tmSeg[i] = 0;\n  uint8_t *m = tmSeg + (TM_NB - 4) / 2;  // sur 6 chiffres : au milieu\n' : ''}  ${six ? 'm' : 'tmSeg'}[0] = TM_CHIFFRES[a / 10];
  ${six ? 'm' : 'tmSeg'}[1] = TM_CHIFFRES[a % 10] | 0x80;  // le point du 2e chiffre allume les deux-points
  ${six ? 'm' : 'tmSeg'}[2] = TM_CHIFFRES[b / 10];
  ${six ? 'm' : 'tmSeg'}[3] = TM_CHIFFRES[b % 10];
  tmEnvoyer();
}

void tmLuminosite(int niveau) {
  ${lum} = constrain(niveau, 0, 7);
  tmEnvoyer();
}

void tmEffacer() {
  for (uint8_t i = 0; i < ${nb}; i++) tmSeg[i] = 0;
  tmEnvoyer();
}`);
  g.setups.set('tm1637', all.map((x, i) => (many ? `tmChoisir(${i});\n  ` : '') + 'pinMode(TM_CLK, OUTPUT);\n  pinMode(TM_DIO, OUTPUT);' + (x.p.bright == null ? '' : `\n  tmLuminosite(${x.p.bright});`)).join('\n  '));
}
/** The older blocks: choose the right TM1637, and stop what moves on this display. */
function tmPick(b: Blockly.Block, g: Gen): string {
  const all = segList(), i = all.findIndex((x) => x.p.id === b.getFieldValue('PART'));
  const rank = all.slice(0, i).filter((x) => x.p.type === 'tm1637').length;
  return segFree(b, g) + (all[i]?.p.type === 'tm1637' && all.filter((x) => x.p.type === 'tm1637').length > 1 ? `tmChoisir(${rank});\n` : '');
}
function segFree(b: Blockly.Block, g: Gen): string {
  const i = segIndex(b.getFieldValue('PART'));
  if (i < 0 || !usesSeg(b.workspace)) return '';
  useSeg(g);
  return `segLibre(${i});\n`;
}
/** The common functions of the 7-segment displays: written again with what the program needs. */
function useSeg(g: Gen, ...needs: SegNeed[]) {
  const all = segList();
  for (const n of needs) g.segNeeds.add(n);
  for (const x of all) {
    if (x.p.type === 'tm1637') useTm(g);
    else if (x.p.type === 'ht16k33' || x.p.type === 'max7219') { const c = chipCode(x.p.type); g.definitions.set(x.p.type, c.code); g.setups.set(x.p.type, c.setup); }
    else if (x.p.type === 'seg4') g.definitions.set('quatre', fourCode()), g.setups.set('quatre', 'quatreDemarrer();');
    else for (const [k, v] of Object.entries(x.pins)) if (k !== 'COM.1') outputPin(g, v);
  }
  g.definitions.delete('segments'); // after the others
  g.definitions.set('segments', segCode(g.segNeeds, [...g.segFrames.values()]));
  const tick = g.INDENT + 'segTourner();  // les afficheurs 7 segments avancent tout seuls\n';
  if (needs.some((n) => ['texte', 'anim', 'temps', 'heure'].includes(n)) && !g.events.includes(tick)) g.events.push(tick);
}
/** A drawing or an animation: 4 bytes per picture, whatever the display. */
function segPictures(g: Gen, data: string, part: string): { name: string; count: number } {
  const w = Math.max(4, segSize(partOf(part) ?? { type: '' }));
  data = w + ':' + data;
  const rows = data.slice(2).split('|').map((f) => Array.from({ length: w }, (_, i) => parseInt(f.slice(i * 2, i * 2 + 2), 16) || 0));
  if (!g.segFrames.has(data)) g.segFrames.set(data, `const uint8_t SEG_IMAGE_${g.segFrames.size + 1}[] PROGMEM = {${rows.map((r) => r.map((v) => '0x' + v.toString(16).toUpperCase().padStart(2, '0')).join(', ')).join(',  ')}};`);
  return { name: `SEG_IMAGE_${[...g.segFrames.keys()].indexOf(data) + 1}`, count: rows.length };
}
const segGen = (need: SegNeed | null, make: (a: number, b: Blockly.Block, g: Gen) => string | Val) => (b: Blockly.Block, g: Gen): any => {
  const a = segIndex(b.getFieldValue('PART'));
  if (a < 0) return b.outputConnection ? (b.type === 'comp_seg_end' ? ['false', Order.ATOMIC] : notWiredVal(b)) : notWired(b);
  const out = make(a, b, g);
  if (need) useSeg(g, need);
  else useSeg(g);
  return out;
};
f['comp_seg_text'] = segGen('texte', (a, b, g) => `segTexte(${a}, ${textOf(b, g, 'TEXT')}, ${b.getFieldValue('ALIGN') === '1'}, ${g.value(b, 'MS', Order.NONE, '300')});\n`);
f['comp_seg_number'] = segGen('nombre', (a, b, g) => `segNombre(${a}, ${g.value(b, 'NUM', Order.NONE, '0')}, ${Number(b.getFieldValue('DEC')) || 0}, ${b.getFieldValue('PAD') === '1'}, ${g.quote_(b.getFieldValue('UNIT') || '')}, ${Number(b.getFieldValue('BIG')) || 0});\n`);
f['comp_seg_clock'] = segGen('heure', (a, b, g) => `segHeure(${a}, ${g.value(b, 'H', Order.NONE, '12')}, ${g.value(b, 'M', Order.NONE, '0')}, ${b.getFieldValue('BLINK') === '1'});\n`);
f['comp_seg_score'] = segGen('score', (a, b, g) => `segScore(${a}, ${g.value(b, 'A', Order.NONE, '0')}, ${g.value(b, 'B', Order.NONE, '0')});\n`);
f['comp_seg_timer'] = segGen('temps', (a, b, g) => `segLancer(${a}, true, ${g.value(b, 'MIN', Order.MULTIPLICATIVE, '0')} * 60.0 + ${g.value(b, 'SEC', Order.ADDITIVE, '0')});\n`);
f['comp_seg_chrono'] = segGen('temps', (a) => `segLancer(${a}, false, 0);\n`);
f['comp_seg_pause'] = segGen('temps', (a, b) => `segTemps(${a}, ${Number(b.getFieldValue('DO')) || 0});\n`);
f['comp_seg_time'] = segGen('temps', (a) => [`segSecondes(${a})`, Order.POSTFIX]);
f['comp_seg_end'] = segGen('temps', (a) => [`segSonne(${a})`, Order.POSTFIX]);
f['comp_seg_date'] = segGen('date', (a, b, g) => `segDate(${a}, ${['D', 'MO', 'H', 'M'].map((k) => g.value(b, k, Order.NONE, '0')).join(', ')});\n`);
const segSet = (make: (a: number, b: Blockly.Block, g: Gen, btns: string) => string) => segGen('regle', (a, b, g) => {
  const fn = (name: string) => `[]() -> bool { return ${g.value(b, name, Order.NONE, 'false')}; }`;
  useSeg(g, 'regle');
  g.definitions.delete('segregler');
  g.definitions.set('segregler', setCode());
  return make(a, b, g, `${fn('UP')}, ${fn('NEXT')}`);
});
f['comp_seg_set_pair'] = segSet((a, b, g, btns) => `segReglerPaire(${a}, ${g.varName(b, 'VAR')}, ${g.varName(b, 'VAR2')}, ${b.getFieldValue('KIND') === '99' ? 99 : 23}, 59, ${btns});\n`);
f['comp_seg_set_num'] = segSet((a, b, g, btns) => `segReglerNombre(${a}, ${g.varName(b)}, ${g.value(b, 'N', Order.NONE, '4')}, ${btns});\n`);
f['comp_seg_off'] = segGen(null, (a) => `segEteindre(${a});\n`);
f['comp_seg_draw'] = segGen('dessin', (a, b, g) => `segDessin(${a}, ${segPictures(g, b.getFieldValue('DATA'), b.getFieldValue('PART')).name});\n`);
f['comp_seg_anim'] = segGen('anim', (a, b, g) => {
  const p = segPictures(g, b.getFieldValue('DATA'), b.getFieldValue('PART'));
  return `segAnimer(${a}, ${p.name}, ${p.count}, ${g.value(b, 'MS', Order.NONE, '150')}, ${b.getFieldValue('LOOP') === '1'});\n`;
});
f['comp_tm_number'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useTm(g);
  return tmPick(b, g) + `tmNombre(${g.value(b, 'NUM', Order.NONE, '0')});\n`;
};
f['comp_tm_clock'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useTm(g);
  return tmPick(b, g) + `tmHeure(${g.value(b, 'A', Order.NONE, '12')}, ${g.value(b, 'B', Order.NONE, '0')});\n`;
};
f['comp_tm_bright'] = (b, g) => {
  const other = segIndex(b.getFieldValue('PART')), kind = partOf(String(b.getFieldValue('PART')))?.type;
  if (other >= 0 && kind !== 'tm1637') {
    useSeg(g, 'lum');
    return `segLuminosite(${other}, ${g.value(b, 'LEVEL', Order.NONE, '7')});\n`;
  }
  const m = mod(b);
  if (!m) return notWired(b);
  useTm(g);
  return tmPick(b, g) + `tmLuminosite(${g.value(b, 'LEVEL', Order.NONE, '7')});\n`;
};
f['comp_relay'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  outputPin(g, m.IN);
  return `digitalWrite(${m.IN}, ${b.getFieldValue('STATE')});\n`;
};

/* ------------------------------------------------------------------ */
/* Lot 5: music, serial input, stopwatch and timer                     */
/* ------------------------------------------------------------------ */
const NOTE_INDEX: Record<string, number> = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** "do ré mi:2 sol5:8 - fa#" → [frequency, duration in ms][] */
export function parseMelody(text: string, tempo: number): [number, number][] {
  const beat = 60000 / Math.max(20, tempo || 120); // a quarter note
  const out: [number, number][] = [];
  for (const tok of text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[\s,;]+/)) {
    const m = /^(do|re|mi|fa|sol|la|si|[a-g]|-)(#|b)?(\d)?(?::(\d+))?$/.exec(tok);
    if (!m) continue;
    const ms = Math.round((beat * 4) / Number(m[4] || 4));
    if (m[1] === '-') {
      out.push([0, ms]);
      continue;
    }
    const semi = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = 12 * (Number(m[3] ?? 4) + 1) + semi;
    out.push([Math.round(440 * Math.pow(2, (midi - 69) / 12)), ms]);
  }
  return out;
}
function melodyCode(b: Blockly.Block, g: Gen, notes: [number, number][]) {
  const c = comp(b, 'buzzers');
  if (!c) return notWired(b);
  if (!notes.length) return '// ⚠ mélodie vide\n';
  g.definitions.set('melodie', `// Mélodies : paires (fréquence en Hz, durée en ms), 0 Hz = silence
void jouerMelodie(uint8_t broche, const uint16_t *notes, uint16_t nombre) {
  for (uint16_t i = 0; i < nombre; i++) {
    uint16_t f = pgm_read_word(notes + 2 * i), d = pgm_read_word(notes + 2 * i + 1);
    if (f) tone(broche, f, d * 9 / 10);  // un petit blanc entre deux notes
    delay(d);
  }
  noTone(broche);
}`);
  const key = notes.map((n) => n.join(',')).join(';');
  let name = g.melodies.get(key);
  if (!name) {
    name = 'melodie' + (g.melodies.size + 1);
    g.melodies.set(key, name);
    g.definitions.set('mel:' + name, `const uint16_t ${name}[] PROGMEM = {${notes.map(([f, d]) => `${f}, ${d}`).join(', ')}};`);
  }
  return `jouerMelodie(${pinName(c.pin)}, ${name}, ${notes.length});\n`;
}
f['music_play'] = (b, g) => {
  const tempo = Number(g.value(b, 'TEMPO', Order.NONE, '120'));
  return melodyCode(b, g, parseMelody(b.getFieldValue('NOTES'), isFinite(tempo) ? tempo : 120));
};
f['music_preset'] = (b, g) => {
  const [, notes, tempo] = MELODIES[b.getFieldValue('TUNE')] ?? MELODIES.lune;
  return melodyCode(b, g, parseMelody(notes, tempo));
};

function useSerialIn(g: Gen) {
  g.setups.set('serial', 'Serial.begin(9600);');
  g.definitions.set('serieLire', `// Moniteur série : on garde les lettres jusqu'à la touche Entrée
String serieTampon = "", serieMessage = "";
bool serieRecu() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\\n' || c == '\\r') {
      if (serieTampon.length()) {
        serieMessage = serieTampon;
        serieTampon = "";
        return true;
      }
    } else serieTampon += c;
  }
  return false;
}`);
}
f['serial_received'] = (_b, g) => {
  useSerialIn(g);
  return ['serieRecu()', Order.POSTFIX];
};
f['serial_text'] = (_b, g) => {
  useSerialIn(g);
  return ['serieMessage', Order.ATOMIC];
};
f['serial_number'] = (_b, g) => {
  useSerialIn(g);
  return ['serieMessage.toFloat()', Order.POSTFIX];
};
/* ---- Wi-Fi, page web, Internet (ESP32) : le C++ est dans netgen.ts ---- */
const NOT_ESP = '// ⚠ Wi-Fi : choisis une carte ESP32 ou ESP8266 (Carte › Modèle de carte)\n';
const event = (g: Gen, line: string) => { if (!g.events.includes(g.INDENT + line + '\n')) g.events.unshift(g.INDENT + line + '\n'); };
function useLink(g: Gen) {
  if (espCode()) return;
  g.definitions.set('simtel', SIM_LINK);
  if (!g.setups.has('simtel')) g.setups.set('simtel', "Serial3.begin(250000);\n  Serial3.print(F(\"S0=\\n\"));\n  simAttendre(30);");
  event(g, 'simLire();');
}
function useWifi(g: Gen) {
  g.setups.set('serial', 'Serial.begin(9600);');
  useLink(g);
  g.definitions.set('wifi', wifiCode());
}
function useWeb(g: Gen, ws: Blockly.Workspace) {
  useWifi(g);
  const page = pageOf(ws);
  g.definitions.set('web', webCode(page));
  if (espCode()) event(g, 'serveurWeb.handleClient();  // répond au téléphone');
  return page;
}
const webIndex = (page: WebPage, b: Blockly.Block) => page.items.findIndex((i) => i.name === String(b.getFieldValue('LABEL')).trim());
f['wifi_connect'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWifi(g);
  return `wifiConnecter(${g.quote_(String(b.getFieldValue('SSID')))}, ${g.quote_(String(b.getFieldValue('PASS')))});\n`;
};
f['wifi_create'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWifi(g);
  g.definitions.set('wifiap', apCode());
  if (espCode()) event(g, 'dnsCarte.processNextRequest();');
  return `wifiCreer(${g.quote_(String(b.getFieldValue('SSID')))}, ${g.quote_(String(b.getFieldValue('PASS')))});\n`;
};
f['wifi_portal'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWifi(g);
  g.definitions.set('portail', portalCode());
  return `wifiPortail(${g.quote_(String(b.getFieldValue('SSID')))});\n`;
};
f['ota_start'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWifi(g);
  g.definitions.set('ota', otaCode());
  if (espCode()) event(g, 'ArduinoOTA.handle();  // un nouveau programme par Wi-Fi ?');
  return `otaDemarrer(${g.quote_(hostName(String(b.getFieldValue('NAME'))))}, ${g.quote_(String(b.getFieldValue('PASS')))});\n`;
};
/* ---- Deux ESP32 qui se parlent ---- */
function useNow(g: Gen, b: Blockly.Block) {
  g.setups.set('serial', 'Serial.begin(9600);');
  useLink(g);
  const names = nowNames(b.workspace), start = b.workspace.getBlocksByType('now_start', false).find((x) => x.isEnabled());
  g.definitions.set('now', nowCode(String(start?.getFieldValue('GROUP') ?? 'blocs').replace(/[|\r\n]/g, ' ').trim().slice(0, 30) || 'blocs', names));
  event(g, 'nowTour();  // les messages des autres cartes');
  return names.findIndex((x) => x.name === nowName(b));
}
f['now_start'] = (b, g) => (!onEsp() ? NOT_ESP : (useNow(g, b), ''));
f['now_send'] = (b, g) => (!onEsp() ? NOT_ESP : `nowEnvoyer(${useNow(g, b)}, ${textOf(b, g, 'VALUE')});  // ${nowName(b)}\n`);
f['now_on'] = (b, g) => {
  if (!onEsp()) return null;
  g.events.push(g.prefixLines(`// quand une autre carte envoie « ${nowName(b)} »
if (nowArrive(${useNow(g, b)})) {
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};
f['now_value'] = (b, g) => (!onEsp() ? ['0', Order.ATOMIC] : [`nowNombre(${useNow(g, b)})`, Order.POSTFIX]);
f['now_text'] = (b, g) => (!onEsp() ? ['String("")', Order.ATOMIC] : [`nowValeurs[${useNow(g, b)}]`, Order.POSTFIX]);
f['now_age'] = (b, g) => (!onEsp() ? ['0', Order.ATOMIC] : [`nowDepuis(${useNow(g, b)})`, Order.POSTFIX]);
f['wifi_ok'] = (b, g) => (!onEsp() ? ['false', Order.ATOMIC] : (useWifi(g), ['wifiOk()', Order.POSTFIX]));
f['wifi_ip'] = (b, g) => (!onEsp() ? ['""', Order.ATOMIC] : (useWifi(g), ['wifiAdresse()', Order.POSTFIX]));
f['web_start'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWeb(g, b.workspace);
  return 'webDemarrer();\n';
};
f['web_value'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  const n = webIndex(useWeb(g, b.workspace), b);
  if (n < 0) return '';
  useTexte(g);
  return `webMontrer(${n}, texte(${g.value(b, 'VALUE', Order.NONE, '""')}));\n`;
};
const webEvent = (b: Blockly.Block, g: Gen) => {
  if (!onEsp()) return null;
  const n = webIndex(useWeb(g, b.workspace), b);
  const label = String(b.getFieldValue('LABEL')).replace(/[\r\n]/g, ' ');
  if (n < 0) return null;
  g.events.push(g.prefixLines(`// quand « ${label} » change sur la page web
if (webChange(${n})) {
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};
f['web_on_button'] = webEvent;
f['web_on_change'] = webEvent;
f['web_read'] = (b, g) => {
  if (!onEsp()) return ['0', Order.ATOMIC];
  const n = webIndex(useWeb(g, b.workspace), b);
  return n < 0 ? ['0', Order.ATOMIC] : [`webValeurs[${n}].toFloat()`, Order.POSTFIX];
};
f['web_on'] = (b, g) => {
  if (!onEsp()) return ['false', Order.ATOMIC];
  const n = webIndex(useWeb(g, b.workspace), b);
  return n < 0 ? ['false', Order.ATOMIC] : [`(webValeurs[${n}].toInt() != 0)`, Order.ATOMIC];
};
f['web_color'] = (b, g) => {
  if (!onEsp()) return ['0', Order.ATOMIC];
  const n = webIndex(useWeb(g, b.workspace), b);
  return n < 0 ? ['0', Order.ATOMIC] : [`((webValeurs[${n}].toInt() >> ${Number(b.getFieldValue('C'))}) & 255)`, Order.ATOMIC];
};
f['wifi_time'] = (b, g) => {
  if (!onEsp()) return ['""', Order.ATOMIC];
  useWifi(g);
  g.definitions.set('heureinternet', timeCode());
  return ['heureInternet()', Order.POSTFIX];
};
function useNet(g: Gen, what: 'get' | 'weather') {
  useWifi(g);
  if (espCode()) g.definitions.set('internet', getCode());
  g.definitions.set(what === 'get' ? 'donnee' : 'meteo', what === 'get' ? fetchCode() : weatherCode());
  if (espCode()) return;
  g.definitions.delete('netrecu');  // after the values that it fills
  g.definitions.set('netrecu', simNetCode(g.definitions.has('donnee'), g.definitions.has('meteo')));
  g.setups.set('simtel', "Serial3.begin(250000);\n  simNet = netRecu;\n  Serial3.print(F(\"S0=\\n\"));\n  simAttendre(30);");
}
f['net_weather'] = (b, g) => {
  if (!onEsp()) return ['""', Order.ATOMIC];
  useNet(g, 'weather');
  const k = String(b.getFieldValue('WHAT'));
  const call = `meteo(${g.quote_(String(b.getFieldValue('CITY')))}, ${k})`;
  return [k === '4' ? call : `${call}.toFloat()`, Order.POSTFIX];
};
f['net_get'] = (b, g) => {
  if (!onEsp()) return ['""', Order.ATOMIC];
  useNet(g, 'get');
  const n = b.workspace.getBlocksByType('net_get', true).filter((x) => x.isEnabled()).indexOf(b as any);
  const call = `donneeInternet(${n}, ${g.quote_(String(b.getFieldValue('URL')))}, ${g.quote_(String(b.getFieldValue('PATH')))}, ${Math.max(1, Number(b.getFieldValue('MIN')) || 10)})`;
  return [b.getFieldValue('AS') === 'n' ? call + '.toFloat()' : call, Order.POSTFIX];
};
f['net_notify'] = (b, g) => {
  if (!onEsp()) return NOT_ESP;
  useWifi(g);
  useTexte(g);
  g.definitions.set('notifier', notifyCode());
  return `notifier(${g.quote_(String(b.getFieldValue('TOPIC')).replace(/[^\w-]/g, '-'))}, texte(${g.value(b, 'TEXT', Order.NONE, '""')}));\n`;
};
f['bt_start'] = (b, g) => {
  if (!onEsp()) return '// ⚠ Bluetooth de la carte : choisis la carte ESP32 (Carte › Modèle de carte)\n';
  if (!hasBt() && !state.sim?.mods.some((x) => x.type === 'bt')) return `// ⚠ L'${espName()} n'a pas ce Bluetooth : choisis « ESP32 DevKit », ou ajoute un module HC-05\n`;
  if (state.sim?.mods.some((x) => x.type === 'bt')) return '// Le module HC-05 est branché : c’est lui qui sert\n';
  useBt(g);
  return '';
};

/* ---- Lecteur de badges RFID RC522 (SPI, sans bibliothèque) ---- */
function useRfid(g: Gen): boolean {
  const m = state.sim?.mods.find((x) => x.type === 'rfid');
  if (!m || m.pins.SDA === undefined) return false;
  const rst = m.pins.RST !== undefined ? pinName(m.pins.RST) : '-1';
  g.definitions.set('rfid', `// Lecteur RFID RC522 : SDA sur la broche ${pinName(m.pins.SDA)}, RST sur ${rst} (SCK, MOSI, MISO : broches SPI). Alimentation 3,3 V !
#include <SPI.h>
const int RFID_SS = ${pinName(m.pins.SDA)}, RFID_RST = ${rst};
String rfidNumero = "";
void rfidEcrire(byte reg, byte v) {
  digitalWrite(RFID_SS, LOW); SPI.transfer((reg << 1) & 0x7E); SPI.transfer(v); digitalWrite(RFID_SS, HIGH);
}
byte rfidLire(byte reg) {
  digitalWrite(RFID_SS, LOW); SPI.transfer(((reg << 1) & 0x7E) | 0x80); byte v = SPI.transfer(0); digitalWrite(RFID_SS, HIGH);
  return v;
}
void rfidDemarrer() {
  pinMode(RFID_SS, OUTPUT); digitalWrite(RFID_SS, HIGH);
  if (RFID_RST >= 0) { pinMode(RFID_RST, OUTPUT); digitalWrite(RFID_RST, HIGH); }
  SPI.begin();
  delay(50);
  rfidEcrire(0x01, 0x0F);  // remise à zéro
  delay(50);
  rfidEcrire(0x2A, 0x8D); rfidEcrire(0x2B, 0x3E); rfidEcrire(0x2D, 30); rfidEcrire(0x2C, 0);  // minuterie : 25 ms
  rfidEcrire(0x15, 0x40); rfidEcrire(0x11, 0x3D);
  byte a = rfidLire(0x14);
  if ((a & 3) != 3) rfidEcrire(0x14, a | 3);  // antenne allumée
}
// Envoie des octets au badge, range la réponse ; donne le nombre d'octets reçus (-1 = pas de réponse)
int rfidEchange(const byte *envoi, byte n, byte bits, byte *rep) {
  rfidEcrire(0x01, 0x00); rfidEcrire(0x04, 0x7F); rfidEcrire(0x0A, 0x80);
  for (byte i = 0; i < n; i++) rfidEcrire(0x09, envoi[i]);
  rfidEcrire(0x0D, bits); rfidEcrire(0x01, 0x0C); rfidEcrire(0x0D, 0x80 | bits);
  int lus = -1;
  for (int k = 0; k < 150; k++) {
    byte irq = rfidLire(0x04);
    if (irq & 0x30) {
      if (!(rfidLire(0x06) & 0x13)) {
        lus = rfidLire(0x0A);
        for (int i = 0; i < lus && i < 10; i++) rep[i] = rfidLire(0x09);
      }
      break;
    }
    if (irq & 0x01) break;
    delayMicroseconds(200);
  }
  rfidEcrire(0x0D, 0);
  return lus;
}
// Vrai si un badge est sur le lecteur ; son numéro va dans rfidNumero (« A1 B2 C3 D4 »)
bool rfidBadge() {
  byte rep[10];
  for (byte essai = 0; essai < 2; essai++) {
    byte reveil = 0x52;  // « réveillez-vous » (même les badges déjà lus)
    if (rfidEchange(&reveil, 1, 7, rep) != 2) continue;
    byte anticollision[2] = {0x93, 0x20};
    if (rfidEchange(anticollision, 2, 0, rep) != 5) continue;
    if ((rep[0] ^ rep[1] ^ rep[2] ^ rep[3]) != rep[4]) continue;
    String n = "";
    for (byte i = 0; i < 4; i++) {
      if (i) n += ' ';
      if (rep[i] < 16) n += '0';
      n += String(rep[i], HEX);
    }
    n.toUpperCase();
    if (n != rfidNumero) { Serial.print(F("Badge : ")); Serial.println(n); }
    rfidNumero = n;
    return true;
  }
  return false;
}
bool rfidAvant = false;
bool rfidNouveau() {  // vrai une seule fois quand on pose un badge
  bool la = rfidBadge();
  bool nouveau = la && !rfidAvant;
  rfidAvant = la;
  return nouveau;
}`);
  g.setups.set('serial', 'Serial.begin(9600);');
  g.setups.set('rfid', 'rfidDemarrer();');
  return true;
}
f['event_rfid'] = (b, g) => {
  if (!useRfid(g)) return null;
  g.events.push(g.prefixLines(`// quand un badge est posé sur le lecteur
if (rfidNouveau()) {
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};
f['comp_rfid_read'] = (b, g) => (useRfid(g) ? ['rfidBadge()', Order.POSTFIX] : ['false', Order.ATOMIC]);
f['comp_rfid_uid'] = (b, g) => (useRfid(g) ? ['rfidNumero', Order.ATOMIC] : ['String("")', Order.ATOMIC]);
f['comp_rfid_is'] = (b, g) => {
  if (!useRfid(g)) return ['false', Order.ATOMIC];
  useTexte(g);
  return [`rfidNumero.equalsIgnoreCase(texte(${g.value(b, 'TEXT', Order.NONE, '""')}))`, Order.POSTFIX];
};

/* ---- Bluetooth HC-05 (liaison série logicielle) ---- */
function useBt(g: Gen): boolean {
  const m = state.sim?.mods.find((x) => x.type === 'bt');
  const own = !m && hasBt() ? g.ws?.getBlocksByType('bt_start', false).find((x) => x.isEnabled()) : undefined;
  if (own) {
    const name = String(own.getFieldValue('NAME'));
    useLink(g);
    g.definitions.set('bluetooth', btCode(name));
    g.setups.set('bluetooth', espCode() ? `bluetooth.begin(${cstr(name)});` : `simBt = btLigneRecue;\n  simDire('D', 0, ${cstr(name)});`);
    return true;
  }
  if (!m) return false;
  const rx = pinName(m.pins.TXD), tx = pinName(m.pins.RXD);
  g.definitions.set('bluetooth', `// Bluetooth HC-05 : son TXD va sur la broche ${rx}, son RXD sur la broche ${tx} (par un pont diviseur 1 kΩ / 2 kΩ : il accepte 3,3 V)
${espCode() && !code8266() ? `#define bluetooth ${chip() === 'c3' ? 'Serial1' : 'Serial2'}  // la deuxième liaison série de la carte` : `#include <SoftwareSerial.h>\nSoftwareSerial bluetooth(${rx}, ${tx});  // (réception, émission) côté Arduino`}
String btMessage = "", btLigne = "";
bool btRecu() {  // vrai quand une ligne entière est arrivée
  while (bluetooth.available()) {
    char c = bluetooth.read();
    if (c == '\\n') { btMessage = btLigne; btMessage.trim(); btLigne = ""; return true; }
    if (c != '\\r' && btLigne.length() < 60) btLigne += c;
  }
  return false;
}`);
  g.setups.set('bluetooth', (espCode() && !code8266() ? `bluetooth.begin(9600, SERIAL_8N1, ${rx}, ${tx});` : 'bluetooth.begin(9600);') + '\n  delay(100);  // le module se prépare');
  return true;
}
f['event_bt'] = (b, g) => {
  if (!useBt(g)) return null;
  g.events.push(g.prefixLines(`// quand un message Bluetooth arrive
if (btRecu()) {
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};
f['comp_bt_send'] = (b, g) => (useBt(g) ? (useTexte(g), `bluetooth.println(texte(${g.value(b, 'TEXT', Order.NONE, '""')}));\n`) : notWired(b));
f['comp_bt_text'] = (b, g) => (useBt(g) ? ['btMessage', Order.ATOMIC] : ['String("")', Order.ATOMIC]);
f['comp_bt_number'] = (b, g) => (useBt(g) ? ['btMessage.toFloat()', Order.POSTFIX] : notWiredVal(b));
f['comp_bt_is'] = (b, g) => (useBt(g) ? [`(btMessage == texte(${g.value(b, 'TEXT', Order.NONE, '""')}))`, Order.ATOMIC] : ['false', Order.ATOMIC]);

f['event_serial'] = (b, g) => {
  useSerialIn(g);
  g.events.push(g.prefixLines(`// quand un message arrive du moniteur série
if (serieRecu()) {
${g.statementToCode(b, 'DO')}}
`, g.INDENT));
  return null;
};

function useChrono(g: Gen) {
  g.definitions.set('chrono', `// Chronos et minuteurs (3 de chaque), en millisecondes
unsigned long chronoDebut[3] = {0, 0, 0};
unsigned long minuteurFin[3] = {0, 0, 0};
float minuteurReste(int n) {
  long reste = (long)(minuteurFin[n] - millis());
  return reste > 0 ? reste / 1000.0 : 0;
}`);
}
f['chrono_start'] = (b, g) => (useChrono(g), `chronoDebut[${b.getFieldValue('N')}] = millis();\n`);
f['chrono_value'] = (b, g) => (useChrono(g), [`((millis() - chronoDebut[${b.getFieldValue('N')}]) / 1000.0)`, Order.ATOMIC]);
f['timer_start'] = (b, g) => (useChrono(g), `minuteurFin[${b.getFieldValue('N')}] = millis() + (unsigned long)(${g.value(b, 'S', Order.MULTIPLICATIVE, '10')} * 1000);\n`);
f['timer_done'] = (b, g) => (useChrono(g), [`(minuteurReste(${b.getFieldValue('N')}) == 0)`, Order.ATOMIC]);
f['timer_left'] = (b, g) => (useChrono(g), [`minuteurReste(${b.getFieldValue('N')})`, Order.POSTFIX]);

/* ---- C++ gardé tel quel ---- */
f['arduino_raw'] = (b, g) => {
  const code = String(b.getFieldValue('CODE') ?? '');
  // the speed of the serial link is set once, before everything else
  if (/^\s*Serial\.begin\(\s*\w+\s*\);\s*$/.test(code)) return (g.serialSpeed = code.trim()), '';
  return code + '\n';
};
f['arduino_raw_value'] = (b) => {
  const code = String(b.getFieldValue('CODE') ?? '').trim() || '0';
  return [code, /^[\w.]+$|^'.*'$|^\w[\w.]*[([][^()[\]]*[)\]]$/.test(code) ? Order.ATOMIC : Order.NONE];
};
f['arduino_raw_def'] = (b, g) => {
  const code = String(b.data ?? '');
  const sig = /^[^{;=#]*\)\s*(?=\{)/.exec(code)?.[0].trim();
  if (!sig) {
    g.definitions.set('raw:' + b.id, code); // #include, tables, structures, global objects: at the top
    return null;
  }
  g.prototypes.set('raw:' + b.id, sig + ';');
  g.functions.set('raw:' + b.id, code);
  return null;
};

/* ---- Blocs d'une bibliothèque installée (libblocks.ts) ---- */
const libArgs = (b: Blockly.Block, g: Gen, ps: Par[], top = false) => ps.map((p, k) => {
  const need = wanted(b, k);
  if (need) return f['lib_new'](need, g), (/\*$/.test(p.t) ? '&' : '') + libName(need, g);
  const k0 = kindOf(p.t), v = g.value(b, 'P' + k, Order.NONE, p.d ?? (k0 === 'text' ? '""' : '0'));
  // several functions have this name: the type says which one
  if (p.c && k0 === 'number' && !(/^(int|int16_t)$/.test(p.t) && /^-?\d+$/.test(v))) { const ty = p.t.replace(/^const |&$/g, '').trim(); return /^\w+$/.test(v) ? `(${ty})${v}` : `(${ty})(${v})`; }
  if (k0 !== 'text' || top || /^"(?:[^"\\]|\\.)*"$|^F\(/.test(v)) return v;
  useTexte(g);
  return /String/.test(p.t) ? `texte(${v})` : `texte(${v}).c_str()`;
}).join(', ');
const libHead = (a: LibCall, g: Gen) => a.header.split(',').forEach((h) => g.definitions.set('lib:' + h, `#include <${h}>`));
const libName = (b: Blockly.Block, g: Gen): string => (g as any).nameDB_.getName(String(b.getFieldValue('NAME')), 'LIB');
f['lib_new'] = (b, g) => {
  const a = (b as any).api as LibCall | undefined;
  if (!a) return null;
  libHead(a, g);
  const args = libArgs(b, g, a.ps, true);
  g.definitions.set('obj:' + b.id, `${a.cls} ${libName(b, g)}${args ? `(${args})` : ''};`);
  return null;
};
f['lib_call'] = (b, g) => {
  const a = (b as any).api as LibCall | undefined, obj = a?.ready ?? (objectOf(b) ? libName(objectOf(b)!, g) : '');
  if (!a?.m) return b.outputConnection ? ['0', Order.ATOMIC] : '';
  if (!obj) return b.outputConnection ? [`0 /* ⚠ pose d'abord le bloc « créer ${a.cls} » */`, Order.ATOMIC] : `// ⚠ pose d'abord le bloc « créer … = ${a.cls} »\n`;
  libHead(a, g);
  const code = `${obj}.${a.m.name}(${libArgs(b, g, a.ps)})`;
  return b.outputConnection ? [code, Order.POSTFIX] : code + ';\n';
};

/* ---- Textes et listes de textes ---- */
const textOf = (b: Blockly.Block, g: Gen, input: string) => {
  useTexte(g);
  return `texte(${g.value(b, input, Order.NONE, '""')})`;
};
f['texte_set'] = (b, g) => `${g.varName(b)} = ${textOf(b, g, 'VALUE')};\n`;
f['texte_append'] = (b, g) => `${g.varName(b)} += ${textOf(b, g, 'VALUE')};\n`;
f['texte_get'] = (b, g) => [g.varName(b), Order.ATOMIC];
f['texte_length'] = (b, g) => [`(float)${textOf(b, g, 'TEXT')}.length()`, Order.PREFIX];
f['texte_contains'] = (b, g) => [`(${textOf(b, g, 'TEXT')}.indexOf(${textOf(b, g, 'PART')}) >= 0)`, Order.ATOMIC];
f['texte_upper'] = (b, g) => {
  g.definitions.set('majuscules', 'String enMajuscules(String s) { s.toUpperCase(); return s; }');
  return [`enMajuscules(${textOf(b, g, 'TEXT')})`, Order.POSTFIX];
};
f['texte_decimales'] = (b, g) => {
  g.definitions.set('decimales', `// 3.14159 avec 2 décimales → "3,14"
String avecDecimales(float x, byte n) { String s = String(x, (unsigned int)n); s.replace('.', ','); return s; }`);
  return [`avecDecimales(${g.value(b, 'NUM', Order.NONE)}, ${b.getFieldValue('N')})`, Order.POSTFIX];
};
f['texte_number'] = (b, g) => {
  useNumberIn(g);
  return [`versNombre(${textOf(b, g, 'TEXT')})`, Order.POSTFIX];
};
const textIndex = (b: Blockly.Block, g: Gen) => `(int)constrain(${g.value(b, 'INDEX', Order.ADDITIVE, '1')} - 1, 0, ${TEXT_LIST_SIZE - 1})`;
f['liste_texte_remplir'] = (b, g) => {
  const list = g.varName(b, 'LIST');
  return String(b.getFieldValue('VALUES')).split(',').map((x) => x.trim()).filter(Boolean).slice(0, TEXT_LIST_SIZE)
    .map((v, i) => `${list}[${i}] = ${g.quote_(v)};`).join(' ') + '\n';
};
f['liste_texte_set'] = (b, g) => `${g.varName(b, 'LIST')}[${textIndex(b, g)}] = ${textOf(b, g, 'VALUE')};\n`;
f['liste_texte_get'] = (b, g) => [`${g.varName(b, 'LIST')}[${textIndex(b, g)}]`, Order.POSTFIX];

/* ---- Animations pour l'écran LCD (texte, 16 lettres par ligne) ---- */
/** A character of an animation line, as the byte the LCD shows ({n} = drawn character n, accents removed). */
function lcdBytes(src: string, cellAt: (c: number) => number, accent: (ch: string) => number): number[] {
  const out: number[] = [];
  const parts = src.split(/(\{[0-7]\})/);
  for (const part of parts) {
    const m = /^\{([0-7])\}$/.exec(part);
    if (m) out.push(Number(m[1]));
    else
      for (const ch of part) {
        if (ch === '°') out.push(0xdf);
        else if (letterOf(ch)) out.push(accent(ch));
        else {
          const a = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const code = a.charCodeAt(0);
          out.push(a.length && code >= 32 && code < 127 ? code : 32);
        }
      }
  }
  const line = out.slice(0, 16);
  while (line.length < 16) line.push(32);
  return line.map((v, c) => { const n = cellAt(c); return n >= 0 ? n : v; });
}
/** The code that plays an LCD animation: the images are kept as data in flash memory (small),
 * and one function shows them one after the other (drawn characters loaded first, then the 2 lines). */
function lcdAnimCode(anim: LcdAnim, g: Gen): string {
  const hex = (v: number) => '0x' + v.toString(16).padStart(2, '0');
  const txt: number[] = [], cg: number[] = [], ms: number[] = [];
  for (const fr of anim.frames) {
    const cells = uniqueCells(fr).slice(0, MAX_CELLS);
    const accent = (ch: string) => {
      const l = letterOf(ch)!;
      if (l.rom) return l.rom;
      const key = l.rows.join(',');
      let k = cells.findIndex((c) => c.key === key);
      if (k < 0 && cells.length < MAX_CELLS) k = cells.push({ key, bits: l.rows }) - 1;
      return k < 0 ? l.base.charCodeAt(0) : k;
    };
    for (const row of [0, 1]) {
      const cellAt = (c: number) => {
        const bits = fr.px?.[row * 16 + c];
        return bits ? cells.findIndex((x) => x.key === bits.join(',')) : -1;
      };
      txt.push(...lcdBytes((row ? fr.l2 : fr.l1) ?? '', cellAt, accent));
    }
    cg.push(cells.length, ...cells.flatMap((c) => c.bits));
    g.lcdReserve = Math.max(g.lcdReserve, cells.length);
    ms.push(Math.min(65000, Math.max(20, Math.round(fr.ms))));
  }
  const name = 'anim_' + anim.id.replace(/[^A-Za-z0-9]/g, '');
  const rows = (a: number[], w: number) => a.reduce((o, v, k) => o + (k % w ? ' ' : '\n  ') + hex(v) + ',', '');
  g.definitions.set('lcdjouer', `// Joue une animation LCD gardée en mémoire flash : pour chaque image,
// les dessins (8 au plus) sont envoyés à l’écran, puis les 2 lignes, puis on attend.
void lcdJouer(const uint8_t *texte, const uint8_t *dessins, const uint16_t *durees, uint8_t nb) {
  uint16_t k = 0;
  for (uint8_t f = 0; f < nb; f++) {
    uint8_t n = pgm_read_byte(dessins + k++);
    for (uint8_t i = 0; i < n; i++) {
      lcdCmd(0x40 | (i << 3));
      for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(dessins + k++), 1);
    }
    for (uint8_t ligne = 0; ligne < 2; ligne++) {
      lcdCmd(ligne ? 0xC0 : 0x80);
      for (uint8_t c = 0; c < 16; c++) lcdSend(pgm_read_byte(texte + f * 32 + ligne * 16 + c), 1);
    }
    delay(pgm_read_word(durees + f));
  }
}`);
  g.definitions.set(name, `// Animation LCD « ${anim.name.replace(/[\r\n]/g, ' ')} » : ${anim.frames.length} image${anim.frames.length > 1 ? 's' : ''}
const uint8_t ${name}_texte[] PROGMEM = {${rows(txt, 16)}
};
const uint8_t ${name}_dessins[] PROGMEM = {${rows(cg, 16)}
};
const uint16_t ${name}_durees[] PROGMEM = {${ms.join(', ')}};`);
  return `lcdJouer(${name}_texte, ${name}_dessins, ${name}_durees, ${anim.frames.length});\n`;
}
/** The animations chosen on the screens of the circuit (Inspector): they run in loop(). */
function lcdPartsCode(g: Gen): string {
  let out = '';
  for (const p of state.circuit.parts) {
    if (p.type !== 'lcd' || !p.anim) continue;
    const anim = state.lcdAnims.find((a) => a.id === p.anim);
    if (!anim || !anim.frames.length) continue;
    useLcd(g, p.rows === 4 ? 4 : 2);
    out += `// Animation « ${anim.name.replace(/[\r\n]/g, ' ')} » sur l’écran${p.name ? ' « ' + p.name.replace(/[\r\n]/g, ' ') + ' »' : ''}\n` + chooseScreen(g, p.id) + lcdAnimCode(anim, g);
  }
  return out;
}
function lcdOf(b: Blockly.Block, g: Gen) {
  const c = comp(b, 'lcds');
  if (!c) return 0;
  const part = state.circuit.parts.find((p) => p.id === c.id);
  const rows = part?.rows === 4 ? 4 : 2;
  useLcd(g, rows);
  return rows;
}
function useLcdPlus(g: Gen) {
  g.definitions.set('lcdplus', `// Aides pour l'écran LCD : centrer, effacer une ligne, barre, symbole
void lcdSymbole(uint8_t code, int colonne, int ligne) {
  lcdCase(code, lcdAdresse(colonne, ligne));
}

void lcdEffacerLigne(int ligne) {
  String vide = "";
  for (uint8_t i = 0; i < LCD_COLONNES; i++) vide += ' ';
  lcdEcrire(vide, 1, ligne);
}

void lcdCentre(String s, int ligne) {
  int n = 0;
  for (unsigned int i = 0; i < s.length(); i++) if (((uint8_t)s[i] & 0xC0) != 0x80) n++;  // un accent compte pour une lettre
  String ligneEntiere = "";
  for (int k = (LCD_COLONNES - n) / 2; k > 0; k--) ligneEntiere += ' ';
  ligneEntiere += s;
  for (int k = max(0, (LCD_COLONNES - n) / 2) + n; k < LCD_COLONNES; k++) ligneEntiere += ' ';
  lcdEcrire(ligneEntiere, 1, ligne);
}

void lcdBarre(int pourcent, int ligne) {
  int plein = map(constrain(pourcent, 0, 100), 0, 100, 0, LCD_COLONNES);
  for (int i = 0; i < LCD_COLONNES; i++) lcdSymbole(i < plein ? 255 : ' ', i + 1, ligne);
}`);
}
f['comp_lcd_center'] = (b, g) => {
  if (!lcdOf(b, g)) return notWired(b);
  useLcdPlus(g);
  return `lcdCentre(${textOf(b, g, 'TEXT')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};
f['comp_lcd_clear_line'] = (b, g) => {
  if (!lcdOf(b, g)) return notWired(b);
  useLcdPlus(g);
  return `lcdEffacerLigne(${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};
f['comp_lcd_bar'] = (b, g) => {
  if (!lcdOf(b, g)) return notWired(b);
  useLcdPlus(g);
  return `lcdBarre(${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'ROW', Order.NONE, '2')});\n`;
};
f['comp_lcd_icon'] = (b, g) => {
  if (!lcdOf(b, g)) return notWired(b);
  useLcdPlus(g);
  return `lcdSymbole(${Number(b.getFieldValue('ICON')) || 0}, ${g.value(b, 'COL', Order.NONE, '1')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};
f['comp_lcd_cursor'] = (b, g) => {
  if (!lcdOf(b, g)) return notWired(b);
  return `lcdCmd(${Number(b.getFieldValue('MODE')) || 12});\n`;
};
f['comp_lcd_menu'] = (b, g) => {
  const rows = lcdOf(b, g);
  if (!rows) return notWiredVal(b);
  useLcdPlus(g);
  g.definitions.set('lcdmenu', `// Menu : les choix sont séparés par « ; ». Rend le numéro du choix validé (1, 2, 3…).
String lcdChoix(const String &choix, int n) {
  int debut = 0;
  for (int i = 0; i < n; i++) {
    debut = choix.indexOf(';', debut);
    if (debut < 0) return "";
    debut++;
  }
  int fin = choix.indexOf(';', debut);
  return choix.substring(debut, fin < 0 ? choix.length() : fin);
}

int lcdMenu(const String &choix, bool (*suivant)(), bool (*valider)()) {
  int nb = 1;
  for (unsigned int i = 0; i < choix.length(); i++) if (choix[i] == ';') nb++;
  int n = 0;
  while (true) {
    lcdEffacer();
    for (int l = 0; l < LCD_LIGNES && n + l < nb; l++) lcdEcrire(String(l == 0 ? ">" : " ") + lcdChoix(choix, n + l), 1, l + 1);
    while (!suivant() && !valider()) delay(10);  // attend un bouton
    bool ok = valider();
    delay(30);
    while (suivant() || valider()) delay(10);   // attend qu'on lâche le bouton
    if (ok) return n + 1;
    n = (n + 1) % nb;
  }
}`);
  const fn = (name: string) => `[]() -> bool { return ${g.value(b, name, Order.NONE, 'false')}; }`;
  return [`lcdMenu(${textOf(b, g, 'ITEMS')}, ${fn('NEXT')}, ${fn('OK')})`, Order.ATOMIC];
};
f['comp_lcd_anim'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  useLcd(g, part?.rows === 4 ? 4 : 2);
  const anim = state.lcdAnims.find((a) => a.id === b.getFieldValue('DRAWING'));
  if (!anim || !anim.frames.length) return '// ⚠ choisis une animation LCD\n';
  return lcdAnimCode(anim, g);
};
f['comp_lcd_scroll'] = (b, g) => {
  const c = comp(b, 'lcds');
  if (!c) return notWired(b);
  const part = state.circuit.parts.find((p) => p.id === c.id);
  const rows = part?.rows === 4 ? 4 : 2;
  useLcd(g, rows);
  const sens: string = b.getFieldValue('SENS') || 'gauche';
  const ms = g.value(b, 'MS', Order.NONE, '300');
  if (sens === 'haut' || sens === 'bas') {
    // vertical: the text is written on each row in turn, going down (bas) or up (haut)
    const i = g.nameDB_!.getDistinctName('ligne', Blockly.Names.NameType.VARIABLE);
    const rang = sens === 'bas' ? `${i} + 1` : `${rows} - ${i}`;
    return `{\n  String t = ${textOf(b, g, 'TEXT')};\n  for (int ${i} = 0; ${i} < ${rows}; ${i}++) {\n    lcdEffacer();\n    lcdEcrire(t.substring(0, 16), 1, ${rang});\n    delay(${ms});\n  }\n}\n`;
  }
  const i = g.nameDB_!.getDistinctName('pas', Blockly.Names.NameType.VARIABLE);
  const ligne = g.value(b, 'ROW', Order.NONE, '1');
  const vide = `"${' '.repeat(16)}"`;
  if (sens === 'droite') {
    // to the right: the window starts at the end of the text and moves back to its start
    return `{\n  String vide = ${vide};\n  String t = vide + ${textOf(b, g, 'TEXT')} + vide;\n  for (int ${i} = (int)t.length() - 16; ${i} >= 0; ${i}--) {\n    lcdEffacer();\n    lcdEcrire(t.substring(${i}, ${i} + 16), 1, ${ligne});\n    delay(${ms});\n  }\n}\n`;
  }
  return `{\n  String vide = ${vide};\n  String t = vide + ${textOf(b, g, 'TEXT')} + vide;\n  for (unsigned int ${i} = 0; ${i} + 16 <= t.length(); ${i}++) {\n    lcdEffacer();\n    lcdEcrire(t.substring(${i}, ${i} + 16), 1, ${ligne});\n    delay(${ms});\n  }\n}\n`;
};

/* ---- Pages, menus et aides communes aux écrans (LCD et OLED) ---- */
export const ECR_ICONES: [string, string][] = [
  ['thermomètre', '0x04,0x0A,0x0A,0x0A,0x0E,0x1F,0x1F,0x0E'], ['pile', '0x0E,0x1F,0x11,0x11,0x11,0x1F,0x1F,0x1F'], ['wifi', '0x00,0x0E,0x11,0x04,0x0A,0x00,0x04,0x00'],
  ['cloche', '0x04,0x0E,0x0E,0x0E,0x1F,0x00,0x04,0x00'], ['cadenas', '0x0E,0x11,0x11,0x1F,0x1B,0x1B,0x1F,0x00'], ['cœur', '0x00,0x0A,0x1F,0x1F,0x0E,0x04,0x00,0x00'],
  ['note', '0x01,0x03,0x05,0x09,0x0B,0x1B,0x18,0x00'], ['sablier', '0x1F,0x11,0x0A,0x04,0x0A,0x11,0x1F,0x00'], ['coche', '0x00,0x01,0x03,0x16,0x1C,0x08,0x00,0x00'], ['sourire', '0x00,0x0A,0x0A,0x00,0x11,0x0E,0x00,0x00'],
  ['flamme', '0x04,0x06,0x0E,0x1E,0x1B,0x11,0x0E,0x00'], ['flocon', '0x04,0x15,0x0E,0x1B,0x0E,0x15,0x04,0x00'], ['goutte', '0x04,0x04,0x0E,0x0E,0x1F,0x1F,0x0E,0x00'],
  ['alerte', '0x04,0x0E,0x0E,0x0E,0x04,0x00,0x04,0x00'], ['soleil', '0x15,0x0E,0x1F,0x1B,0x1F,0x0E,0x15,0x00'],
  ['maison', '0x04,0x0E,0x1F,0x1F,0x1B,0x1B,0x1B,0x00'],
  ['réglages', '0x08,0x1F,0x08,0x02,0x1F,0x02,0x00,0x00'],
  ['ampoule', '0x0E,0x11,0x11,0x11,0x0E,0x0E,0x04,0x00'],
  ['horloge', '0x0E,0x15,0x15,0x17,0x11,0x11,0x0E,0x00'],
  ['ventilateur', '0x18,0x1B,0x07,0x04,0x1C,0x1B,0x03,0x00'],
  ['manette', '0x00,0x0E,0x1F,0x15,0x1F,0x1F,0x11,0x00'],
  ['info', '0x04,0x00,0x0C,0x04,0x04,0x04,0x0E,0x00'],
  ['haut-parleur', '0x01,0x03,0x1F,0x1F,0x1F,0x03,0x01,0x00'],
  ['graphique', '0x10,0x12,0x12,0x1A,0x1B,0x1B,0x1F,0x00'],
];
const iconsUsed = new WeakMap<Gen, number[]>();
const ECR_GENRE = { lcd: 0, oled: 1, tft: 2 };
function ecrOf(b: Blockly.Block, g: Gen): { kind: 'lcd' | 'oled' | 'tft'; rows: number } | null {
  const l = comp(b, 'lcds');
  const isTft = !l && state.sim?.mods.some((x) => x.id === b.getFieldValue('PART') && x.type === 'tft');
  const kind = l ? 'lcd' : comp(b, 'oleds') ? 'oled' : isTft ? 'tft' : null;
  if (!kind) return null;
  let rows: number;
  if (kind === 'tft') {
    useTexte(g);
    rows = 20; // text size 2 : 20 columns of 12 pixels, 20 lines of 16 pixels
    useTft(b, g);
  } else if (l) {
    rows = state.circuit.parts.find((p) => p.id === l.id)?.rows === 4 ? 4 : 2;
    useLcd(g, rows);
  } else {
    rows = oledRowsOf(b) / 8;
    useOled(g, oledRowsOf(b));
  }
  const used = iconsUsed.get(g) ?? [];
  if ((kind === 'oled' || g.ecrKinds.has('oled')) && used.length) useOledTampon(g); // icons are drawn pixel by pixel
  g.definitions.delete('ecr'); // last, after what it uses
  g.ecrKinds.set(kind, rows);
  const kinds = (['lcd', 'oled', 'tft'] as const).filter((k) => g.ecrKinds.has(k));
  const mixed = kinds.length > 1;
  /** The line of each kind of screen, chosen while the program runs when there are several kinds. */
  const per = (code: Record<'lcd' | 'oled' | 'tft', string>) => (mixed ? kinds.map((k, i) => `${i ? 'else ' : ''}if (ecrGenre == ${ECR_GENRE[k]}) { ${code[k]} }`).join(' ') : code[kind]);
  const size = (c: string, l: string) => ({ lcd: ['LCD_COLONNES', 'LCD_LIGNES'], oled: ['21', 'OLED_PAGES'], tft: ['20', '20'] })[c as 'lcd'][l === 'c' ? 0 : 1];
  const icone: Record<'lcd' | 'oled' | 'tft', string> = {
    lcd: `for (uint8_t p = 0; p < ${used.length}; p++) if (ECR_UTILISES[p] == i) lcdCase(7 - p, lcdAdresse(c, l));`,
    tft: `for (uint8_t y = 0; y < 8; y++)
    for (uint8_t x = 0; x < 5; x++) tftRempli((c - 1) * 6 * TFT_T + x * TFT_T, (l - 1) * 8 * TFT_T + y * TFT_T, TFT_T, TFT_T, (pgm_read_byte(&ECR_ICONES[i][y]) & (1 << (4 - x))) ? 0xFFFF : 0x0000);`,
    oled: `for (uint8_t y = 0; y < 8; y++)
    for (uint8_t x = 0; x < 5; x++) oledPixel((c - 1) * 6 + x, (l - 1) * 8 + y, pgm_read_byte(&ECR_ICONES[i][y]) & (1 << (4 - x)));
  oledMontrer();`,
  };
  const mg = framed(g) ? ' + ecrMarge' : '', mg2 = mg && ' - 2 * ecrMarge', W = mg ? 'large' : '(int)ECR_COL';
  if (mg) g.prototypes.set('ecrmarge', 'uint8_t ecrMarge = 0;  // 1 : la page a un cadre');
  g.definitions.set('ecr', `// Aides communes aux écrans : texte aligné, valeur, clignotement, pages
${mixed ? `uint8_t ecrGenre = ${ECR_GENRE[kinds[0]]};  // l'écran choisi : 0 LCD, 1 OLED, 2 couleur
#define ECR_COL (ecrGenre == 0 ? ${g.ecrKinds.has('lcd') ? 'LCD_COLONNES' : 16} : ecrGenre == 1 ? 21 : 20)
#define ECR_LIG (ecrGenre == 0 ? ${g.ecrKinds.has('lcd') ? 'LCD_LIGNES' : 2} : ecrGenre == 1 ? ${g.ecrKinds.has('oled') ? 'OLED_PAGES' : 8} : 20)` : `#define ECR_COL ${size(kind, 'c')}
#define ECR_LIG ${size(kind, 'l')}`}
void ecrEcrire(String s, int c, int l) { ${per({ lcd: 'lcdEcrire(s, c, l);', oled: 'oledEcrire(s, c, l, 1);', tft: 'tftTexte(s, (c - 1) * 6 * TFT_T, (l - 1) * 8 * TFT_T, TFT_T, 0xFFFF, 0x0000);' })} }
void ecrEffacer() { ${stopMarquees(g).replace(/\n/g, ' ')}${per({ lcd: 'lcdEffacer();', oled: 'oledEffacer();', tft: 'tftRempli(0, 0, TFT_L, TFT_H, 0x0000);' })} }
int ecrLong(const String &s) {  // nombre de lettres (un accent compte pour une)
  int n = 0;
  for (unsigned int i = 0; i < s.length(); i++) if (((uint8_t)s[i] & 0xC0) != 0x80) n++;
  return n;
}
void ecrLigneVide(int l) {
  String v = "";
  for (uint8_t i = 0; i < ECR_COL${mg2}; i++) v += ' ';
  ecrEcrire(v, 1${mg}, l);
}
// mode : 0 à gauche, 1 au centre, 2 à droite
void ecrAligne(String s, int l, int mode) {  // la ligne entière est écrite d'un coup : pas de scintillement
${mg ? '  const int large = ECR_COL - 2 * ecrMarge;  // dans un cadre, on laisse une lettre de chaque côté\n' : ''}  int n = min(ecrLong(s), ${W});
  int c = mode == 0 ? 0 : mode == 1 ? (${mg ? 'large' : 'ECR_COL'} - n) / 2 : ${mg ? 'large' : 'ECR_COL'} - n;
  String ligne = "";
  for (int i = 0; i < c; i++) ligne += ' ';
  ligne += s;
  for (int i = c + n; i < ${mg ? 'large' : 'ECR_COL'}; i++) ligne += ' ';
  ecrEcrire(ligne, 1${mg}, l);
}
void ecrValeur(String nom, double v, String unite, int l) {
  ecrAligne(nom + " : " + texte(v) + (unite.length() ? " " + unite : String("")), l, 0);
}
void ecrClignote(String s, int l, bool actif, int mode) {
  if (actif && (millis() / 400) % 2) ecrLigneVide(l);
  else ecrAligne(s, l, mode);
}
void ecrAccueil(String titre, String sous, int ms, int effet) {
  int l = max(1, ECR_LIG / 2);
  ecrEffacer();
  if (effet == 1) {  // lettre à lettre
    int c0 = (ECR_COL - ecrLong(titre)) / 2 + 1;
    for (unsigned int i = 1; i <= titre.length(); i++) {
      if (i < titre.length() && ((uint8_t)titre[i] & 0xC0) == 0x80) continue;
      ecrEcrire(titre.substring(0, i), c0, l);
      delay(90);
    }
  } else ecrAligne(titre, l, 1);
  if (ECR_LIG > 1) ecrAligne(sous, l + 1, 1);
  if (effet == 2) for (uint8_t k = 0; k < 3; k++) { delay(250); ecrEffacer(); delay(200); ecrAligne(titre, l, 1); if (ECR_LIG > 1) ecrAligne(sous, l + 1, 1); }
  delay(ms);
}
void ecrVeille(unsigned long secondes, bool activite) {
  static unsigned long dernier = 0;
  static bool dort = false;
  if (activite) {
    dernier = millis();
    if (dort) { dort = false; ${per({ lcd: 'lcdCmd(0x0C);', oled: 'oledCmd(0xAF);', tft: 'tftCmd(0x29);' })} }
  } else if (!dort && millis() - dernier > secondes * 1000UL) { dort = true; ${per({ lcd: 'lcdCmd(0x08);', oled: 'oledCmd(0xAE);', tft: 'tftCmd(0x28);' })} }
}
const uint8_t ECR_ICONES[${ECR_ICONES.length}][8] PROGMEM = {
${ECR_ICONES.map(([n, v]) => `  {${v}},  // ${n}`).join('\n')}
};
${g.ecrKinds.has('lcd') ? `const uint8_t ECR_UTILISES[] = {${used.join(', ') || '0'}};  // les icônes prennent les caractères 7, 6, 5…
void ecrIcones() {
  for (uint8_t p = 0; p < ${used.length}; p++) {
    lcdCmd(0x40 | ((7 - p) << 3));
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&ECR_ICONES[ECR_UTILISES[p]][r]), 1);
  }
  lcdCmd(0x80);
}
` : ''}${used.length || !g.ecrKinds.has('oled') ? `void ecrIcone(int i, int c, int l) {
  ${per(icone)}
}` : ''}`);
  if (g.ecrKinds.has('lcd') && used.length) g.setups.set('icones', eachLcd(g, 'ecrIcones();'));
  return { kind, rows };
}
/** The icon the program uses: on the LCD it takes one of the 8 custom characters. */
function ecrUseIcon(b: Blockly.Block, g: Gen, i: number) {
  const used = iconsUsed.get(g) ?? [];
  if (!used.includes(i) && used.length < 8) used.push(i);
  iconsUsed.set(g, used);
  ecrOf(b, g); // rebuilds the helpers with the list
}
const ecrAlign = (b: Blockly.Block) => Number(b.getFieldValue('ALIGN')) || 0;
f['comp_scr_splash'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  return `ecrAccueil(${textOf(b, g, 'TITLE')}, ${textOf(b, g, 'SUB')}, ${g.value(b, 'MS', Order.NONE, '2000')}, ${Number(b.getFieldValue('EFFECT')) || 0});\n`;
};
f['comp_scr_align'] = (b, g) => (ecrOf(b, g) ? `ecrAligne(${textOf(b, g, 'TEXT')}, ${g.value(b, 'ROW', Order.NONE, '1')}, ${ecrAlign(b)});\n` : notWired(b));
f['comp_scr_text'] = (b, g) => (ecrOf(b, g) ? `ecrEcrire(${textOf(b, g, 'TEXT')}, ${g.value(b, 'COL', Order.NONE, '1')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n` : notWired(b));
/* ---- Jeux tout faits sur l'écran OLED ---- */
f['game_play'] = (b, g) => {
  const lcd = comp(b, 'lcds');
  const kind = lcd ? 'lcd' : comp(b, 'oleds') ? 'oled' : partOf(String(b.getFieldValue('PART')))?.type === 'tft' && mod(b) ? 'tft' : null;
  if (!kind) return notWired(b);
  const h = kind === 'oled' ? oledRowsOf(b) : 0, rows = lcd && partOf(lcd.id)?.rows === 4 ? 4 : 2;
  if (kind === 'lcd') (g.lcdReserve = 8), useLcd(g, rows);
  else if (kind === 'tft') useTft(b, g);
  else useOled(g, h), useOledTampon(g);
  const id = String(b.getFieldValue('GAME')), small = kind === 'tft' && partOf(String(b.getFieldValue('PART')))?.tftChip === 'st7735';
  const buz = state.sim?.buzzers[0], beep = buz ? pinName(buz.pin) : null;
  g.definitions.set('jeux', kind === 'oled' ? gameCommon(h, beep) : gameCommonFor(kind, rows, beep, small));
  // the user's sprites for the player and the object (first picture of each)
  const spr = (field: string) => {
    const sp = state.sprites.find((x) => x.id === b.getFieldValue(field) && x.screen === kind);
    if (!sp || !sp.parts.length || kind === 'lcd') return null;
    useSpriteCode(g, kind);
    if (sp.fullColor && kind === 'tft') useSprites16(g);
    const names = useSpriteData(g, sp, kind);
    const p0 = sp.parts[0];
    return { w: p0.w, h: p0.h, code: `${sp.fullColor && kind === 'tft' ? 'sprPiece16' : 'sprPiece'}(${names[0]}, ${p0.w}, ${p0.h}, x, y, ${kind === 'oled'}, 999);` };
  };
  if (kind !== 'lcd') g.definitions.set('jeuhooks', kind === 'tft' ? gameHooksTft(id, spr('PLAYER'), spr('THING'), small) : gameHooks(id, spr('PLAYER'), spr('THING')));
  g.definitions.set('jeu_' + id, kind === 'oled' ? gameCode(id, h) : gameFor(id, kind, rows, small));
  const fn = (name: string) => `[]() -> bool { return ${g.value(b, name, Order.NONE, 'false')}; }`;
  const pos = b.getInputTargetBlock('POS') ? `[]() -> int { return constrain((int)(${g.value(b, 'POS', Order.NONE, '50')}), 0, 100); }` : 'nullptr';
  return `${GAME_FN[id]}(${fn('B1')}, ${fn('B2')}, constrain(${g.value(b, 'SPEED', Order.NONE, '5')}, 1, 10), ${pos});  // le jeu ne s'arrête pas\n`;
};

/* ---- Polices dessinées par l'utilisateur ---- */
function useUserFont(g: Gen, f: UserFont): string {
  useSansAccent(g);
  const name = 'police_' + f.id.replace(/[^A-Za-z0-9]/g, '');
  const bpr = f.w > 8 ? 2 : 1;
  const row = (ch: string) => {
    const r = f.g[ch] ?? f.g[letterOf(ch)?.base ?? ch] ?? [];
    const bytes: number[] = [];
    for (let y = 0; y < f.h; y++) {
      const v = (r[y] ?? 0) & ((1 << f.w) - 1);
      if (bpr === 2) bytes.push(v >> 8, v & 0xff);
      else bytes.push(v);
    }
    return '  {' + bytes.map((b) => '0x' + b.toString(16).padStart(2, '0')).join(', ') + '},  // ' + (ch === ' ' ? 'espace' : ch === '\\' ? 'barre' : ch);
  };
  const rows = FONT_CHARS.map(row);
  g.letterRows.set(`@LETTRES:${name}@`, row);
  g.definitions.set(name, `// Police « ${f.name.replace(/[\r\n]/g, ' ')} » (${f.w}×${f.h}), dessinée dans l’éditeur de polices
const uint8_t ${name}[96 + LETTRES_NB][${f.h * bpr}] PROGMEM = {
${rows.join('\n')}
@LETTRES:${name}@
};`);
  g.definitions.set('policeperso', `// Écrire avec une police dessinée : chaque lettre est une petite image en mémoire flash
uint8_t policeIndex(const String &s, unsigned int &i) {
  uint8_t c = s[i];
  if (c == 0xC2 && i + 1 < s.length() && (uint8_t)s[i + 1] == 0xB0) { i++; return 95; }  // °
  c = lireLettre(s, i);
  if (c >= 0x80 && c < 0x80 + LETTRES_NB) return c - 0x80 + 96;
  if (c < 32 || c > 126) c = '?';
  return c - 32;
}
uint16_t policeLigne(const uint8_t *lettre, uint8_t r, uint8_t larg) {
  if (larg <= 8) return pgm_read_byte(lettre + r);
  return (pgm_read_byte(lettre + 2 * r) << 8) | pgm_read_byte(lettre + 2 * r + 1);
}`);
  return name;
}
f['comp_scr_font'] = (b, g) => {
  const font = state.fonts.find((x) => x.id === b.getFieldValue('FONT'));
  if (!font) return '// ⚠ choisis une police (Écrans › Dessiner › Mes polices)\n';
  const name = useUserFont(g, font);
  const x = g.value(b, 'X', Order.NONE, '0'), y = g.value(b, 'Y', Order.NONE, '0'), t = g.value(b, 'SIZE', Order.NONE, '1');
  const bpr = font.w > 8 ? 2 : 1;
  if (comp(b, 'oleds')) {
    useOled(g, oledRowsOf(b));
    useOledTampon(g); // oledPixel first: the font code uses it
    g.definitions.set('policeoled', `void policeOled(const uint8_t *police, uint8_t larg, uint8_t haut, String s, int x, int y, uint8_t t) {
  uint8_t octets = (larg > 8 ? 2 : 1) * haut;
  for (unsigned int i = 0; i < s.length(); i++) {
    const uint8_t *lettre = police + (uint16_t)policeIndex(s, i) * octets;
    for (uint8_t r = 0; r < haut; r++) {
      uint16_t ligne = policeLigne(lettre, r, larg);
      for (uint8_t c = 0; c < larg; c++)
        for (uint8_t dx = 0; dx < t; dx++)
          for (uint8_t dy = 0; dy < t; dy++) oledPixel(x + c * t + dx, y + r * t + dy, ligne & (1 << (larg - 1 - c)));
    }
    x += (larg + 1) * t;
  }
}`);
    return oledDraw(b, g, `policeOled(&${name}[0][0], ${font.w}, ${font.h}, texte(${g.value(b, 'TEXT', Order.NONE, '""')}), ${x}, ${y}, ${t})`);
  }
  if (!useTft(b, g)) return notWired(b);
  g.definitions.delete('policetft');
  g.definitions.set('policetft', `void policeTft(const uint8_t *police, uint8_t larg, uint8_t haut, String s, int x, int y, uint8_t t, uint16_t coul) {
  uint8_t octets = (larg > 8 ? 2 : 1) * haut;
  for (unsigned int i = 0; i < s.length(); i++) {
    const uint8_t *lettre = police + (uint16_t)policeIndex(s, i) * octets;
    for (uint8_t r = 0; r < haut; r++) {
      uint16_t ligne = policeLigne(lettre, r, larg);
      for (uint8_t c = 0; c < larg; c++) tftRempli(x + c * t, y + r * t, t, t, (ligne & (1 << (larg - 1 - c))) ? coul : 0x0000);
    }
    x += (larg + 1) * t;
  }
}`);
  void bpr;
  useTexte(g);
  return `policeTft(&${name}[0][0], ${font.w}, ${font.h}, texte(${g.value(b, 'TEXT', Order.NONE, '""')}), ${x}, ${y}, ${t}, ${tftCol(b, g, 'COLOR', '0xFFFF')});\n`;
};

/* ---- Transitions entre deux pages ---- */
const TRANS_OLED = `// Transitions de l'écran OLED : la nouvelle image est dessinée en mémoire, puis dévoilée
void oledBloc(uint8_t p, uint8_t c, uint8_t n) {  // envoie n colonnes de la page p
  oledZone(c, c + n - 1, p, p);
  Wire.beginTransmission(OLED_ADRESSE);
  Wire.write(0x40);
  for (uint8_t k = 0; k < n; k++) Wire.write(oledTampon[p * 128 + c + k]);
  Wire.endTransmission();
}
void oledTransition(uint8_t effet, int ms) {
  oledCache = false;
  int pause = max(0, ms / 16);
  switch (effet) {
    case 0: oledEntree(1); break;   // arrive par la droite
    case 1: oledEntree(-1); break;  // arrive par la gauche
    case 2:                          // balayage de gauche à droite
      for (uint8_t c = 0; c < 128; c += 8) { for (uint8_t p = 0; p < OLED_PAGES; p++) oledBloc(p, c, 8); delay(pause); }
      break;
    case 3:                          // rideau qui s'ouvre au milieu
      for (uint8_t i = 0; i < 64; i += 8) { for (uint8_t p = 0; p < OLED_PAGES; p++) { oledBloc(p, 56 - i, 8); oledBloc(p, 64 + i, 8); } delay(pause * 2); }
      break;
    case 4:                          // volet de haut en bas
      for (uint8_t p = 0; p < OLED_PAGES; p++) { for (uint8_t c = 0; c < 128; c += 16) oledBloc(p, c, 16); delay(ms / OLED_PAGES); }
      break;
    case 5: {                        // dissolution : des carrés au hasard
      uint16_t n = OLED_PAGES * 16;
      for (uint16_t k = 0; k < n; k++) {
        uint16_t t = (k * 37 + 11) % n;
        oledBloc(t / 16, (t % 16) * 8, 8);
        if (k % 8 == 7) delay(pause / 2);
      }
      break;
    }
    default:                         // fondu : la lumière baisse, l'image change, la lumière revient
      for (int v = 100; v >= 0; v -= 20) { oledLuminosite(v); delay(ms / 12); }
      oledMontrer();
      for (int v = 0; v <= 100; v += 20) { oledLuminosite(v); delay(ms / 12); }
  }
}`;
const TRANS_TFT = `// Transitions de l'écran couleur : l'ancienne page s'efface avec l'effet, puis la nouvelle est dessinée
void tftTransition(uint8_t effet, int ms) {
  int pause = max(0, ms / 20);
  switch (effet) {
    case 0: case 1: tftSortie(); break;  // la page glisse et s'en va
    case 2: for (int x = 0; x < TFT_L; x += 12) { tftRempli(x, 0, 12, TFT_H, 0x0000); delay(pause); } break;
    case 3: for (int i = 0; i < TFT_L / 2; i += 6) { tftRempli(i, 0, 6, TFT_H, 0x0000); tftRempli(TFT_L - 6 - i, 0, 6, TFT_H, 0x0000); delay(pause); } break;
    case 4: for (int y = 0; y < TFT_H; y += 16) { tftRempli(0, y, TFT_L, 16, 0x0000); delay(pause); } break;
    default:                             // dissolution (et fondu) : des carreaux au hasard
      for (uint16_t k = 0; k < 192; k++) {
        uint16_t t = (k * 37 + 11) % 192;
        tftRempli((t % 12) * 20, (t / 12) * 20, 20, 20, 0x0000);
        if (k % 8 == 7) delay(pause / 2);
      }
  }
}`;
const TRANS_LCD = `// Transitions de l'écran LCD : l'ancienne page s'en va avec l'effet, puis la nouvelle est écrite
void lcdTransition(uint8_t effet, int ms) {
  int pause = max(0, ms / 16);
  if (effet <= 1) {                      // tout l'écran glisse
    for (uint8_t i = 0; i < 16; i++) { lcdCmd(effet == 0 ? 0x18 : 0x1C); delay(pause); }
  } else {                               // des cases pleines recouvrent l'écran
    for (uint8_t i = 0; i < 16; i++) {
      uint8_t c = effet == 3 ? (i % 2 ? 8 + i / 2 : 7 - i / 2) : effet == 5 ? (i * 7 + 3) % 16 : i;
      for (uint8_t l = 0; l < LCD_LIGNES; l++) {
        uint8_t pos[4] = {0x00, 0x40, 0x14, 0x54};
        lcdCmd(0x80 | (pos[l] + c));
        lcdSend(0xFF, 1);
      }
      delay(pause);
    }
  }
  lcdEffacer();  // efface aussi le décalage
}`;
f['comp_scr_transition'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  const fx = String(b.getFieldValue('FX') ?? '2');
  const ms = g.value(b, 'MS', Order.NONE, '600');
  const body = g.statementToCode(b, 'DO');
  if (e.kind === 'oled') {
    useOledTampon(g);
    g.definitions.set('transoled', TRANS_OLED);
    return `{  // nouvelle page dessinée en mémoire, puis dévoilée\n  oledCache = true;\n${body}  oledTransition(${fx}, ${ms});\n}\n`;
  }
  g.definitions.set(e.kind === 'tft' ? 'transtft' : 'translcd', e.kind === 'tft' ? TRANS_TFT : TRANS_LCD);
  return `${e.kind === 'tft' ? 'tftTransition' : 'lcdTransition'}(${fx}, ${ms});\n${body}`;
};

/* ---- Graphique plein écran : titre et valeur en haut, le dessin en dessous ---- */
const CHART_LCD = `// Graphique sur l'écran LCD : la ligne 1 montre le titre et la valeur, la ligne 2 le dessin
uint8_t ecrGraphHisto[16];
uint8_t ecrGraphNb = 0;
int8_t ecrGraphJeu = -1;  // les 8 dessins chargés dans l'écran : 0 barres, 1 points, 2 barre fine
void ecrGraphDessins(int8_t jeu) {
  if (ecrGraphJeu == jeu) return;
  ecrGraphJeu = jeu;
  for (uint8_t n = 0; n < 8; n++) {
    lcdCmd(0x40 | (n << 3));
    for (uint8_t r = 0; r < 8; r++) {
      uint8_t v;
      if (jeu == 0) v = r >= 7 - n ? 0x1F : 0;       // barre haute de n+1 pixels
      else if (jeu == 1) v = r == 7 - n ? 0x0E : 0;  // point à n+1 pixels du bas
      else v = n < 5 ? (0x1F << (4 - n)) & 0x1F : 0; // barre fine : n+1 colonnes
      lcdSend(v, 1);
    }
  }
}
void ecrGraphique(double v, double mini, double maxi, String titre, String unite, uint8_t style) {
  double k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0.0, 1.0) : 0;
  String val = texte(v) + (unite.length() ? " " + unite : String(""));
  if (style == 4) {  // gros chiffres : le titre puis la valeur, au centre
    ecrAligne(titre, 1, 1);
    ecrAligne(val, 2, 1);
    return;
  }
  int place = LCD_COLONNES - ecrLong(val) - 1;
  while (ecrLong(titre) > max(place, 0)) titre.remove(titre.length() - 1);
  while (titre.length() && ((uint8_t)titre[titre.length() - 1] & 0xC0) == 0xC0) titre.remove(titre.length() - 1);
  String l1 = titre;
  while (ecrLong(l1) < LCD_COLONNES - ecrLong(val)) l1 += ' ';
  lcdEcrire(l1 + val, 1, 1);
  if (style <= 1) {  // courbe ou barres : une mesure par case, la plus récente à droite
    ecrGraphDessins(style == 0 ? 1 : 0);
    if (ecrGraphNb == 16) { memmove(ecrGraphHisto, ecrGraphHisto + 1, 15); ecrGraphNb = 15; }
    ecrGraphHisto[ecrGraphNb++] = (uint8_t)(k * 7 + 0.5);
    lcdCmd(0xC0);
    for (uint8_t c = 0; c < 16; c++) {
      int i = (int)c - (16 - ecrGraphNb);
      lcdSend(i >= 0 ? ecrGraphHisto[i] : ' ', 1);
    }
  } else if (style == 2) {  // cadran : un repère qui avance sur une règle
    uint8_t pos = (uint8_t)(k * 15 + 0.5);
    lcdCmd(0xC0);
    for (uint8_t c = 0; c < 16; c++) lcdSend(c == pos ? 0xFF : (c == 0 || c == 15) ? '|' : '-', 1);
  } else {  // barre fine : 80 pixels de large
    ecrGraphDessins(2);
    uint8_t px = (uint8_t)(k * 80 + 0.5);
    lcdCmd(0xC0);
    for (uint8_t c = 0; c < 16; c++) {
      int reste = (int)px - c * 5;
      lcdSend(reste >= 5 ? 4 : reste > 0 ? reste - 1 : ' ', 1);
    }
  }
}`;
const chartOled = (h: number) => `// Graphique sur l'écran OLED : titre et valeur en haut, le dessin en dessous
uint8_t ecrBarresH[32];
uint8_t ecrBarresNb = 0;
void ecrGraphique(double v, double mini, double maxi, String titre, String unite, uint8_t style) {
  double k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0.0, 1.0) : 0;
  String val = texte(v) + (unite.length() ? " " + unite : String(""));
  oledRectangle(0, 0, 128, ${h}, 2);  // on efface l'image
  if (style == 4) {  // gros chiffres
    oledTexteXY(titre, (128 - ecrLong(titre) * 6) / 2, 2, 1, false);
    int t = ecrLong(val) * 18 <= 128 ? 3 : 2;
    oledTexteXY(val, (128 - ecrLong(val) * 6 * t) / 2, ${h} / 2 - 4 * t + 5, t, false);
    oledMontrer();
    return;
  }
  oledTexteXY(titre, 0, 0, 1, false);
  oledTexteXY(val, 128 - ecrLong(val) * 6, 0, 1, false);
  if (style == 0) oledCourbe(v, mini, maxi, 0, 11, 128, ${h - 11});
  else if (style == 1) {  // 32 barres de 3 pixels, la plus récente à droite
    if (ecrBarresNb == 32) { memmove(ecrBarresH, ecrBarresH + 1, 31); ecrBarresNb = 31; }
    ecrBarresH[ecrBarresNb++] = (uint8_t)(k * ${h - 13} + 0.5);
    for (uint8_t i = 0; i < ecrBarresNb; i++) {
      int x = (32 - ecrBarresNb + i) * 4;
      oledRectangle(x, ${h - 1} - ecrBarresH[i], 3, ecrBarresH[i] + 1, 1);
    }
  } else if (style == 2) oledJauge(v, mini, maxi, 64, ${h - 2}, ${Math.min(h - 14, 46)});
  else {
    oledBarre(k * 100, 4, ${11 + Math.floor((h - 11 - 16) / 2)}, 120, 16);
  }
  oledMontrer();
}`;
const CHART_TFT = `// Graphique sur l'écran couleur : titre et valeur en haut, le dessin en dessous
uint8_t ecrBarresH[22];
uint8_t ecrBarresNb = 0;
int8_t ecrGraphStyle = -1;
void ecrGraphique(double v, double mini, double maxi, String titre, String unite, uint8_t style) {
  double k = maxi > mini ? constrain((v - mini) / (maxi - mini), 0.0, 1.0) : 0;
  String val = texte(v) + (unite.length() ? " " + unite : String(""));
  if (ecrGraphStyle != style) {  // nouveau graphique : écran noir
    tftRempli(0, 0, TFT_L, TFT_H, 0x0000);
    ecrGraphStyle = style;
    tftNbPoints = 0;
    ecrBarresNb = 0;
  }
  while (ecrLong(titre) < 20) titre += ' ';  // avec des espaces : l'ancien texte est recouvert
  tftTexte(titre, 0, 2 * TFT_T, TFT_T, 0xFFFF, 0x0000);
  if (style == 4) {  // gros chiffres
    int t = ecrLong(val) <= 6 ? 3 * TFT_T : 2 * TFT_T;
    tftRempli(0, 70 * TFT_T, TFT_L, 24 * TFT_T, 0x0000);
    tftTexte(val, (TFT_L - ecrLong(val) * 6 * t) / 2, 70 * TFT_T, t, 0xFFE0, 0x0000);
    return;
  }
  while (ecrLong(val) < 13) val += ' ';
  tftTexte(val, 0, 14 * TFT_T, TFT_T == 1 ? 1 : 3, 0xFFE0, 0x0000);
  if (style == 0) tftCourbe(v, mini, maxi, 5 * TFT_T, 40 * TFT_T, TFT_L - 10 * TFT_T, 110 * TFT_T, 0x07E0);
  else if (style == 1) {  // 22 barres, la plus récente à droite
    if (ecrBarresNb == 22) { memmove(ecrBarresH, ecrBarresH + 1, 21); ecrBarresNb = 21; }
    ecrBarresH[ecrBarresNb++] = (uint8_t)(k * (110 * TFT_T - 1) + 0.5);
    for (uint8_t i = 0; i < 22; i++) {
      int x = 5 * TFT_T + i * 5 * TFT_T;
      int j = (int)i - (22 - ecrBarresNb);
      uint8_t hh = j >= 0 ? ecrBarresH[j] : 0;
      tftRempli(x, 40 * TFT_T, 4 * TFT_T, 110 * TFT_T - hh, 0x0000);
      if (hh) tftRempli(x, 150 * TFT_T - hh, 4 * TFT_T, hh, 0x07FF);
    }
  } else if (style == 2) tftJauge(v, mini, maxi, TFT_L / 2, 130 * TFT_T, 55 * TFT_T, 0xF800);
  else tftBarre(k * 100, 5 * TFT_T, 85 * TFT_T, TFT_L - 10 * TFT_T, 20 * TFT_T, 0x07E0);
}`;
f['comp_scr_chart'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  if (e.kind === 'oled') useOledTampon(g);
  else if (e.kind === 'tft') useTftGraph(g);
  else g.lcdReserve = 8;
  let code = e.kind === 'oled' ? chartOled(oledRowsOf(b)) : e.kind === 'tft' ? CHART_TFT : CHART_LCD;
  const nbLcd = lcdList(g).length;
  if (e.kind === 'lcd' && nbLcd > 1)
    code = code.replace('uint8_t ecrGraphHisto[16];', 'uint8_t ecrGraphHistos[LCD_NB][16];\n#define ecrGraphHisto ecrGraphHistos[lcdN]')
      .replace('uint8_t ecrGraphNb = 0;', 'uint8_t ecrGraphNbs[LCD_NB];\n#define ecrGraphNb ecrGraphNbs[lcdN]')
      .replace('int8_t ecrGraphJeu = -1;', `int8_t ecrGraphJeux[LCD_NB] = {${Array(nbLcd).fill(-1).join(', ')}};\n#define ecrGraphJeu ecrGraphJeux[lcdN]`);
  const kinds = new Set([...g.screens].map((id) => partOf(id)?.type).filter((x) => x === 'lcd' || x === 'oled' || x === 'tft'));
  const suffix = kinds.size > 1 ? { lcd: 'Lcd', oled: 'Oled', tft: 'Tft' }[e.kind] : '';
  if (suffix) code = code.replace(/\b(ecrGraph\w*|ecrBarres\w*)/g, '$1' + suffix);
  g.definitions.set('ecrgraph' + suffix, code);
  return `ecrGraphique${suffix}(${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'MIN', Order.NONE, '0')}, ${g.value(b, 'MAX', Order.NONE, '100')}, ${textOf(b, g, 'TITLE')}, ${textOf(b, g, 'UNIT')}, ${b.getFieldValue('STYLE')});\n`;
};
f['comp_scr_value'] = (b, g) => (ecrOf(b, g) ? `ecrValeur(${textOf(b, g, 'LABEL')}, ${g.value(b, 'VALUE', Order.NONE, '0')}, ${textOf(b, g, 'UNIT')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n` : notWired(b));
f['comp_scr_blink'] = (b, g) => (ecrOf(b, g) ? `ecrClignote(${textOf(b, g, 'TEXT')}, ${g.value(b, 'ROW', Order.NONE, '1')}, ${g.value(b, 'COND', Order.NONE, 'false')}, ${ecrAlign(b)});\n` : notWired(b));
f['comp_scr_icon'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const i = Number(b.getFieldValue('ICON')) || 0;
  ecrUseIcon(b, g, i);
  return `ecrIcone(${i}, ${g.value(b, 'COL', Order.NONE, '1')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};
f['comp_scr_sleep'] = (b, g) => (ecrOf(b, g) ? `ecrVeille(${g.value(b, 'SECS', Order.NONE, '30')}, ${g.value(b, 'ACTIVE', Order.NONE, 'true')});\n` : notWired(b));
/** « Luminosité automatique »: one function for all the screens that these blocks name. */
const AUTO = ['comp_scr_auto_light', 'comp_scr_night', 'comp_scr_sleep'];
const oldSleep = f['comp_scr_sleep'];
for (const type of AUTO)
  f[type] = (b, g) => {
    const p = partOf(String(b.getFieldValue('PART')));
    if (!p) return notWired(b);
    // the sleep alone, on a screen with letters, keeps its own code; with an automatic light, only one of them decides
    if (type === AUTO[2] && ['lcd', 'oled', 'tft'].includes(p.type) && !AUTO.slice(0, 2).some((x) => g.list(x).some((y) => y.getFieldValue('PART') === p.id))) return oldSleep(b, g);
    if (p.type === 'lcd' ? !comp(b, 'lcds') : p.type === 'oled' ? !comp(b, 'oleds') : segIndex(p.id) < 0) return notWired(b);
    if (p.type === 'lcd') {
      const c = comp(b, 'lcds')!;
      if (c.pins && c.pins.A === undefined) return '// ⚠ pour régler la lumière, coche « lumière réglable » sur l’écran : la broche A ira sur une broche ~\n';
      useLcd(g, p.rows === 4 ? 4 : 2);
      if (c.pins?.A !== undefined) g.setups.set('pin' + pinName(c.pins.A), `pinMode(${pinName(c.pins.A)}, OUTPUT);`);
    } else if (p.type === 'oled') useOled(g, oledRowsOf(b));
    else useSeg(g, 'lum');
    if (!g.definitions.has('ecrauto')) g.definitions.set('ecrauto', '');
    event(g, 'autoTour();');
    const val = (name: string, d: string) => g.value(b, name, Order.NONE, d);
    const s = g.autoScreens.get(p.id) ?? {};
    if (type === AUTO[0]) s.sensor = { read: val('VALUE', '100'), low: val('LOW', '5'), high: val('HIGH', '100') };
    else if (type === AUTO[1]) s.night = { hour: val('H', '12'), from: val('FROM', '22'), to: val('TO', '7'), level: val('LEVEL', '5') };
    else s.sleep = { seconds: val('SECS', '30'), active: val('ACTIVE', 'false') };
    g.autoScreens.set(p.id, s);
    return '';
  };
f['comp_scr_big'] = (b, g) => {
  if (!comp(b, 'lcds')) return notWired(b);
  ecrOf(b, g);
  g.definitions.set('gros', `// Gros chiffres de 3 colonnes sur 2 lignes (utilisent les caractères personnalisés 0 à 7)
const uint8_t GROS_FORMES[8][8] PROGMEM = {
  {0x07,0x0F,0x1F,0x1F,0x1F,0x1F,0x1F,0x1F}, {0x1F,0x1F,0x1F,0,0,0,0,0}, {0x1C,0x1E,0x1F,0x1F,0x1F,0x1F,0x1F,0x1F}, {0x1F,0x1F,0x1F,0x1F,0x1F,0x1F,0x0F,0x07},
  {0,0,0,0,0x1F,0x1F,0x1F,0x1F}, {0x1F,0x1F,0x1F,0x1F,0x1F,0x1F,0x1E,0x1C}, {0x1F,0x1F,0x1F,0,0,0,0x1F,0x1F}, {0x1F,0,0,0,0,0x1F,0x1F,0x1F}
};
const uint8_t GROS_HAUT[10][3] PROGMEM = {{0,1,2},{1,2,32},{6,6,2},{6,6,2},{3,4,2},{255,6,6},{0,6,6},{1,1,5},{0,6,2},{0,6,2}};
const uint8_t GROS_BAS[10][3] PROGMEM = {{3,4,5},{32,255,32},{3,7,7},{7,7,5},{32,32,255},{7,7,5},{3,7,5},{32,32,255},{3,7,5},{7,7,5}};
void grosCharge() {
  for (uint8_t n = 0; n < 8; n++) {
    lcdCmd(0x40 | (n << 3));
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&GROS_FORMES[n][r]), 1);
  }
  lcdCmd(0x80);
}
void grosChiffre(int d, int c) {
  for (uint8_t l = 1; l <= 2; l++) {
    for (uint8_t k = 0; k < 3; k++) lcdCase(pgm_read_byte(l == 1 ? &GROS_HAUT[d][k] : &GROS_BAS[d][k]), lcdAdresse(c, l) + k);
  }
}
void grosNombre(long n, int c) {
  String s = String(abs(n));
  if (n < 0) { lcdEcrire(" ", c, 1); lcdEcrire("-", c, 2); c += 1; }
  for (unsigned int i = 0; i < s.length(); i++) grosChiffre(s[i] - '0', c + 4 * i);
}`);
  g.lcdReserve = 8;
  g.setups.set('gros', eachLcd(g, 'grosCharge();'));
  return `grosNombre(${g.value(b, 'NUM', Order.NONE, '0')}, ${g.value(b, 'COL', Order.NONE, '1')});\n`;
};
/** The page blocks inside a container's PAGES input. */
function chain(b: Blockly.Block, input: string): Blockly.Block[] {
  const out: Blockly.Block[] = [];
  for (let x = b.getInputTargetBlock(input); x; x = x.getNextBlock()) out.push(x);
  return out;
}
f['comp_scr_page'] = () => '';
f['comp_scr_item'] = () => '';
f['comp_scr_pages'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  const pages = chain(b, 'PAGES').filter((x) => x.type === 'comp_scr_page');
  if (!pages.length) return '// ⚠ ajoute des « page » dans le bloc pages\n';
  const trans = Number(b.getFieldValue('TRANS')) || 0;
  const slide = e.kind === 'lcd' && e.rows === 2 && (trans === 1 || trans === 2);
  const oledSlide = e.kind === 'oled' && (trans === 1 || trans === 2 || trans === 5);
  if (oledSlide) {
    useOledTampon(g);
    ecrOf(b, g);
  }
  if (trans === 5) e.kind === 'oled' ? g.definitions.set('transoled', TRANS_OLED) : g.definitions.set(e.kind === 'tft' ? 'transtft' : 'translcd', e.kind === 'tft' ? TRANS_TFT : TRANS_LCD);
  const eff = trans === 5 ? (e.kind === 'oled' ? 15 : 16) : slide ? trans : oledSlide ? 10 + trans : e.kind === 'tft' && (trans === 1 || trans === 2) ? 9 : trans === 4 ? 4 : trans === 0 ? 0 : 3;
  const draw = pages.map((p, i) => `      case ${i}: {\n${g.prefixLines(g.statementToCode(p, 'DO'), '    ')}      } break;`).join('\n');
  const move = {
    0: 'ecrEffacer();',
    3: 'for (uint8_t c = 1; c <= ECR_COL; c++) { for (uint8_t l = 1; l <= ECR_LIG; l++) ecrEcrire(" ", c, l); delay(25); }\n      ecrEffacer();',
    4: 'ecrEffacer(); delay(150);',
    1: 'lcdDecal = ECR_COL;\n      for (uint8_t l = 1; l <= ECR_LIG; l++) ecrLigneVide(l);\n      dessiner(nouv);\n      lcdDecal = 0;\n      for (uint8_t i = 0; i < ECR_COL; i++) { lcdCmd(0x18); delay(35); }\n      ecrEffacer();',
    2: 'lcdDecal = 40 - ECR_COL;\n      for (uint8_t l = 1; l <= ECR_LIG; l++) ecrLigneVide(l);\n      dessiner(nouv);\n      lcdDecal = 0;\n      for (uint8_t i = 0; i < ECR_COL; i++) { lcdCmd(0x1C); delay(35); }\n      ecrEffacer();',
    9: 'tftSortie();',
    11: 'oledSortie(1);\n      oledCache = true;\n      memset(oledTampon, 0, 128 * OLED_PAGES);\n      dessiner(nouv);\n      oledCache = false;\n      oledEntree(1);',
    12: 'oledSortie(-1);\n      oledCache = true;\n      memset(oledTampon, 0, 128 * OLED_PAGES);\n      dessiner(nouv);\n      oledCache = false;\n      oledEntree(-1);',
    15: 'oledCache = true;\n      memset(oledTampon, 0, 128 * OLED_PAGES);\n      dessiner(nouv);\n      oledTransition(6, 600);',
    16: `${e.kind === 'tft' ? 'tft' : 'lcd'}Transition(5, 500);`,
  }[eff as 0 | 1 | 2 | 3 | 4 | 9 | 11 | 12 | 15 | 16];
  const secs = g.value(b, 'SECS', Order.NONE, '0');
  return `{
  static int page = -1;
  static bool avant = false;
  static unsigned long dernier = 0;
  auto dessiner = [&](int p) {
    switch (p) {
${draw}
    }
  };
  bool suiv = ${g.value(b, 'NEXT', Order.NONE, 'false')};
  bool avance = page < 0 || (suiv && !avant) || (${secs} > 0 && millis() - dernier > (unsigned long)(${secs}) * 1000UL);
  avant = suiv;
  if (avance) {
    int nouv = (page + 1) % ${pages.length};
    ${move}
    page = nouv;
    dernier = millis();
  }
  dessiner(page);
}
`;
};
f['comp_scr_menu'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const items = chain(b, 'ITEMS').filter((x) => x.type === 'comp_scr_item');
  if (!items.length) return '// ⚠ ajoute des « choix » dans le bloc menu\n';
  const titres = items.map((x) => g.quote_(String(x.getFieldValue('TITLE') ?? ''))).join(', ');
  const cases = items.map((x, i) => `        case ${i}: {\n${g.prefixLines(g.statementToCode(x, 'DO'), '      ')}        } break;`).join('\n');
  const back = g.value(b, 'BACK', Order.NONE, 'false');
  const again = b.getFieldValue('AFTER') === 'menu';
  return `{
  const String titres[${items.length}] = {${titres}};
  int choix = 0;
  bool fini = false;
  while (!fini) {
    ecrEffacer();
    int haut = choix >= ECR_LIG ? choix - ECR_LIG + 1 : 0;
    for (int l = 0; l < ECR_LIG && haut + l < ${items.length}; l++) ecrEcrire((haut + l == choix ? String(">") : String(" ")) + titres[haut + l], 1, l + 1);
    while (!(${g.value(b, 'NEXT', Order.NONE, 'false')}) && !(${g.value(b, 'OK', Order.NONE, 'false')}) && !(${back})) delay(10);
    bool valide = ${g.value(b, 'OK', Order.NONE, 'false')};
    bool retour = ${back};
    delay(30);
    while ((${g.value(b, 'NEXT', Order.NONE, 'false')}) || (${g.value(b, 'OK', Order.NONE, 'false')}) || (${back})) delay(10);
    if (retour) fini = true;
    else if (valide) {
      ecrEffacer();
      switch (choix) {
${cases}
      }
      fini = ${again ? 'false' : 'true'};
    } else choix = (choix + 1) % ${items.length};
  }
  ecrEffacer();
}
`;
};
const eepromSlots = new WeakMap<Gen, string[]>();
f['comp_scr_setting'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const v = g.varName(b);
  const ok = g.value(b, 'OK', Order.NONE, 'false');
  const up = g.value(b, 'UP', Order.NONE, 'false');
  let save = '';
  if (b.getFieldValue('SAVE') === 'TRUE') {
    // the value survives a power cut: a flag byte then the number, at an address of its own
    const slots = eepromSlots.get(g) ?? [];
    if (!slots.includes(v)) slots.push(v);
    eepromSlots.set(g, slots);
    const a = slots.indexOf(v) * 9;
    g.definitions.set('eeprom', '#include <EEPROM.h>');
    g.setups.set('eeprom_' + v, `${espCode() ? 'EEPROM.begin(512);\n  ' : ''}if (EEPROM.read(${a}) == 0xA5) EEPROM.get(${a + 1}, ${v});`);
    save = `\n  EEPROM.put(${a + 1}, ${v});\n  EEPROM.write(${a}, 0xA5);${espCode() ? '\n  EEPROM.commit();' : ''}`;
  }
  return `{
  double v = ${v};
  const double mini = ${g.value(b, 'MIN', Order.NONE, '0')}, maxi = ${g.value(b, 'MAX', Order.NONE, '100')}, pas = ${g.value(b, 'STEP', Order.NONE, '1')};
  ecrEffacer();
  bool fini = false;
  while (!fini) {
    ecrAligne(${textOf(b, g, 'LABEL')}, 1, 1);
    ecrAligne(texte(v), ECR_LIG > 1 ? 2 : 1, 1);
    while (!(${up}) && !(${ok})) delay(10);
    if (${ok}) fini = true;
    else { v += pas; if (v > maxi) v = mini; }
    delay(30);
    while ((${up}) || (${ok})) delay(10);
  }
  ${v} = v;${save}
  ecrEffacer();
}
`;
};

/* ---- Menus d'écran (éditeur de menus) : une machine à états qui ne bloque pas le programme ---- */
function menuFind(id: string) {
  const [appId, x] = id.split('/');
  const app = state.menus.find((a) => a.id === appId);
  return { app, idx: app ? state.menus.indexOf(app) : -1, x };
}
const menuPrefix = (idx: number) => (idx <= 0 ? 'menu' : `menu${idx + 1}`);
const cIdent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1').toUpperCase() || 'X';
/** Name of the C++ variable of a setting: the program's variable of that name, or one made for the menu. */
function menuVar(b: Blockly.Block, g: Gen, name: string): string {
  const v = b.workspace.getAllVariables().find((x) => x.name === name);
  if (v) return g.nameDB_!.getName(v.getId(), Blockly.Names.NameType.VARIABLE);
  const safe = name.replace(/[^A-Za-z0-9_]/g, '_') || 'reglage';
  g.definitions.set('menuvar_' + safe, `float ${safe} = 0;  // réglage du menu`);
  return safe;
}
f['menu_on_item'] = (b, g) => {
  const { app, idx, x } = menuFind(String(b.getFieldValue('ITEM') ?? ''));
  if (!app) return '';
  const P = menuPrefix(idx);
  const fn = `${P}Choix_${x.replace(/\W/g, '')}`;
  g.prototypes.set(fn, `void ${fn}();`);
  g.functions.set(fn, `void ${fn}() {\n${g.statementToCode(b, 'DO')}}`);
  return '';
};
f['menu_on_page'] = (b, g) => {
  const { app, idx, x } = menuFind(String(b.getFieldValue('SCREEN') ?? ''));
  if (!app) return '';
  const P = menuPrefix(idx);
  const fn = `${P}Page_${x.replace(/\W/g, '')}`;
  g.prototypes.set(fn, `void ${fn}();`);
  g.functions.set(fn, `void ${fn}() {\n${g.statementToCode(b, 'DO')}}`);
  return '';
};
f['menu_goto'] = (b) => {
  const { app, idx, x } = menuFind(String(b.getFieldValue('SCREEN') ?? ''));
  const k = app ? app.screens.findIndex((s) => s.id === x) : -1;
  return k < 0 ? '// ⚠ choisis un écran de menu\n' : `${menuPrefix(idx)}Aller(${k});\n`;
};
f['menu_app'] = (b, g) => {
  const app = state.menus.find((a) => a.id === b.getFieldValue('MENU'));
  if (!app) return '// ⚠ choisis un menu (bouton « 🧭 Menus »)\n';
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  const P = menuPrefix(state.menus.indexOf(app));
  const S = app.screens;
  // a beautiful menu (colour screens only): drawn by menulook.ts
  const tftPart = e.kind === 'tft' && app.look ? partOf(String(b.getFieldValue('PART'))) : undefined;
  const nice = tftPart ? { size: tftDim(tftPart), icons: lookIcons(app, ...tftDim(tftPart)) } : null;
  const nomCases: string[] = [], valCases: string[] = [], partCases: string[] = [];
  const startK = Math.max(0, S.findIndex((s) => s.id === app.start));
  const hasFn = (type: string, field: string, id: string) => b.workspace.getBlocksByType(type, false).some((x) => x.getFieldValue(field) === `${app.id}/${id}` && x.isEnabled());
  // icons on the LCD take custom characters: register them first
  for (const s of S) for (const it of s.items) if (it.icon !== undefined && !nice) ecrUseIcon(b, g, it.icon);
  const ids = new Map<string, string>();
  S.forEach((s, k) => {
    let n = (P === 'menu' ? 'ECRAN_' : P.toUpperCase().replace('MENU', 'ECRAN') + '_') + cIdent(s.title);
    if ([...ids.values()].includes(n)) n += '_' + k;
    ids.set(s.id, n);
  });
  const settings: { v: string; st: any; slot: number }[] = [];
  const varOf = (st: any) => {
    const name = menuVar(b, g, st.var);
    if (!settings.some((x) => x.v === name)) {
      let slot = -1;
      if (st.save) {
        const slots = eepromSlots.get(g) ?? [];
        if (!slots.includes(name)) slots.push(name);
        eepromSlots.set(g, slots);
        slot = slots.indexOf(name) * 9;
      }
      settings.push({ v: name, st, slot });
    }
    return name;
  };
  const q = (t: string) => g.quote_(t);
  const fmt = (n: number) => String(Number.isInteger(n) ? n : n.toFixed(2));
  const guardCodes: string[] = [], guardConfirm: string[] = [];
  const lineCases: string[] = [], okCases: string[] = [], chgCases: string[] = [], iconCases: string[] = [], countCases: string[] = [], titleCases: string[] = [], pageCases: string[] = [];
  S.forEach((s, k) => {
    const sid = ids.get(s.id)!;
    titleCases.push(`    case ${sid}: return ${q(s.title)};`);
    countCases.push(`    case ${sid}: return ${s.kind === 'page' ? 0 : s.items.length};`);
    if (s.kind === 'page') {
      const fn = `${P}Page_${s.id.replace(/\W/g, '')}`;
      if (hasFn('menu_on_page', 'SCREEN', s.id)) pageCases.push(`    case ${sid}: ${fn}(); break;`);
      return;
    }
    const L: string[] = [], O: string[] = [], C: string[] = [], I: string[] = [], N: string[] = [], V: string[] = [], R: string[] = [];
    s.items.forEach((it, i) => {
      const code = (it.code ?? '').replace(/\D/g, '').slice(0, 8);
      if (code) guardCodes.push(`  if (e == ${sid} && i == ${i}) return "${code}";`);
      if (it.confirm) guardConfirm.push(`  if (e == ${sid} && i == ${i}) return true;`);
      if (it.icon !== undefined && (!nice || nice.icons.has(it.icon))) I.push(`        case ${i}: return ${nice ? nice.icons.get(it.icon) : it.icon};`);
      N.push(`        case ${i}: return ${q(it.label)};`);
      const part = partCpp(it, it.setting ? menuVar(b, g, it.setting.var) : null);
      if (part) R.push(`        case ${i}: return ${part};`);
      if (it.action === 'setting' && it.setting) {
        const st = it.setting;
        const v = varOf(st);
        const valTxt = st.kind === 'bool' ? `(${v} ? "Oui" : "Non")` : st.kind === 'list' ? `${P}Liste${i}_${k}[constrain((int)${v}, 0, ${Math.max(0, st.options.length - 1)})]` : `texte(${v})${st.unit ? ` + ${q(' ' + st.unit)}` : ''}`;
        if (st.kind === 'list') g.definitions.set(`${P}liste${i}_${k}`, `const char *const ${P}Liste${i}_${k}[] = {${(st.options.length ? st.options : ['?']).map(q).join(', ')}};`);
        L.push(`        case ${i}: return String(${q(it.label + ' : ')}) + ${valTxt};`);
        if (st.kind !== 'bool') V.push(`        case ${i}: return ${valTxt};`);
        const save = settings.find((x) => x.v === v)!.slot >= 0 ? ` ${P}Sauver(${v}, ${settings.find((x) => x.v === v)!.slot});` : '';
        if (st.kind === 'bool') O.push(`        case ${i}: ${v} = !${v};${save} break;`);
        else {
          O.push(`        case ${i}: ${P}Edition = true; ${P}Avant = ${v}; break;`);
          C.push(
            st.kind === 'list'
              ? `        case ${i}: ${v} = ((int)${v} + sens + ${st.options.length || 1}) % ${st.options.length || 1};${save ? ' if (fin)' + save : ''} break;`
              : `        case ${i}: if (sens) { ${v} += sens * ${fmt(st.step)}; if (${v} > ${fmt(st.max)}) ${v} = ${fmt(st.min)}; if (${v} < ${fmt(st.min)}) ${v} = ${fmt(st.max)}; }${save ? ' if (fin)' + save : ''} break;`,
          );
        }
      } else {
        L.push(`        case ${i}: return ${q(it.label)};`);
        if (it.action === 'goto') {
          const t = S.findIndex((x) => x.id === it.target);
          O.push(t >= 0 ? `        case ${i}: ${P}Aller(${ids.get(S[t].id)}); break;` : `        case ${i}: break;  // ⚠ « ${it.label} » ne mène à aucun écran`);
        } else if (it.action === 'back') O.push(`        case ${i}: ${P}Retour(); break;`);
        else {
          const fn = `${P}Choix_${it.id.replace(/\W/g, '')}`;
          O.push(hasFn('menu_on_item', 'ITEM', it.id) ? `        case ${i}: ecrEffacer(); ${fn}(); ecrEffacer();${nice ? ` ${P}Tout = true;` : ''} break;` : `        case ${i}: break;  // pas encore de blocs « quand on choisit ${it.label.replace(/\*\//g, '')} »`);
        }
      }
    });
    lineCases.push(`    case ${sid}:\n      switch (i) {\n${L.join('\n')}\n      }\n      break;`);
    okCases.push(`    case ${sid}:\n      switch (i) {\n${O.join('\n')}\n      }\n      break;`);
    if (C.length) chgCases.push(`    case ${sid}:\n      switch (i) {\n${C.join('\n')}\n      }\n      break;`);
    const sw = (l: string[]) => `    case ${sid}:\n      switch (i) {\n${l.join('\n')}\n      }\n      break;`;
    nomCases.push(sw(N));
    if (V.length) valCases.push(sw(V));
    if (R.length) partCases.push(sw(R));
    if (I.length) iconCases.push(`    case ${sid}:\n      switch (i) {\n${I.join('\n')}\n      }\n      break;`);
  });
  if (settings.some((x) => x.slot >= 0)) {
    g.definitions.set('eeprom', '#include <EEPROM.h>');
    for (const x of settings) if (x.slot >= 0) g.setups.set('eeprom_' + x.v, `${espCode() ? 'EEPROM.begin(512);\n  ' : ''}if (EEPROM.read(${x.slot}) == 0xA5) EEPROM.get(${x.slot + 1}, ${x.v});`);
  }
  // a drawn cursor (sprite) instead of « > »
  const curS = app.cursor ? state.sprites.find((x) => x.id === app.cursor && x.screen === e.kind) : undefined;
  let curCall = '';
  if (curS) {
    useSpriteCode(g, e.kind);
    const nm = useSpriteData(g, curS, e.kind)[0];
    const cp = curS.parts[0];
    curCall =
      e.kind === 'lcd' ? `sprLcd(${nm}, ${Math.floor(cp.w / 5)}, ${Math.floor(cp.h / 8)}, 1, l0 + k, ${lcdSlot(g, curS)});`
        : e.kind === 'oled' ? `sprPiece(${nm}, ${cp.w}, ${cp.h}, 0, (l0 + k - 1) * 8, false, 999); sprMontrer();`
          : `sprPiece(${nm}, ${cp.w}, ${cp.h}, 0, (l0 + k - 1) * 16, false, 999);`;
  }
  const lcd2 = e.kind === 'lcd' && e.rows === 2 && app.slide;
  const oledSlide = e.kind === 'oled' && app.slide;
  const tftSlide = e.kind === 'tft' && app.slide;
  if (oledSlide) {
    useOledTampon(g);
    ecrOf(b, g);
  }
  const sleepOn = e.kind === 'lcd' ? 'lcdCmd(0x08);' : e.kind === 'tft' ? 'tftCmd(0x28);' : 'oledCmd(0xAE);';
  const sleepOff = e.kind === 'lcd' ? 'lcdCmd(0x0C);' : e.kind === 'tft' ? 'tftCmd(0x29);' : 'oledCmd(0xAF);';
  const plain = `void ${P}Dessiner() {
  int lm = max(1, ECR_LIG / 2);
  if (${P}Mode == 2) {  // code secret : * pour les chiffres tapés, le chiffre en cours, _ pour la suite
    const char *code = ${P}CodeDe(${P}AttE, ${P}AttI);
    if (!code) code = "";
    String s = "";
    for (unsigned int k = 0; k < strlen(code); k++) s += k < ${P}Saisie.length() ? '*' : (k == ${P}Saisie.length() ? (char)('0' + ${P}Chiffre) : '_');
    ecrAligne("Code secret ?", lm, 1);
    if (ECR_LIG > 1) ecrAligne(s, lm + 1, 1);
    return;
  }
  if (${P}Mode == 3) {
    ecrAligne(${P}Ligne(${P}AttE, ${P}AttI) + " : sur ?", lm, 1);
    if (ECR_LIG > 1) ecrAligne(${P}Oui ? " Non   >Oui" : ">Non    Oui", lm + 1, 1);
    return;
  }
  int l0 = 1;
  if (${app.title ? 'true' : 'false'}) {
    ecrAligne(${P}Titre(${P}Ecran), 1, 1);
    l0 = 2;
  }
  int n = ${P}Nombre(${P}Ecran);
  if (n == 0) {  // une page : ce sont les blocs qui l'écrivent
    ${P}Page(${P}Ecran);
    return;
  }
  int vis = ECR_LIG - l0 + 1;
  if (${P}ChoixActuel < ${P}Haut) ${P}Haut = ${P}ChoixActuel;
  if (${P}ChoixActuel >= ${P}Haut + vis) ${P}Haut = ${P}ChoixActuel - vis + 1;
  for (int k = 0; k < vis; k++) {
    int i = ${P}Haut + k;
    String ligne = "";
    int icone = -1;
    if (i < n) {
      icone = ${P}Icone(${P}Ecran, i);
      ligne = String(i == ${P}ChoixActuel ? (${P}Edition ? "*" : "${curS ? ' ' : '>'}") : " ") + (icone >= 0 ? "  " : "") + ${P}Ligne(${P}Ecran, i);
    }
    while (ecrLong(ligne) < ECR_COL - 1) ligne += ' ';
    ecrEcrire(ligne, 1, l0 + k);
    ecrEcrire(k == 0 && ${P}Haut > 0 ? "^" : (k == vis - 1 && ${P}Haut + vis < n) ? "v" : " ", ECR_COL, l0 + k);
    if (icone >= 0) ecrIcone(icone, 2, l0 + k);${curS ? `
    if (i == ${P}ChoixActuel && !${P}Edition) { ${curCall} }` : ''}
  }
}`;
  if (nice) g.definitions.set('menubeau', lookTools(state.menus.filter((x) => x.look), nice.size[0]));
  const cases = (l: string[]) => (l.length ? `  switch (e) {\n${l.join('\n')}\n  }\n` : '');
  const niceCode = nice && `const char *${P}Nom(int e, int i) {
${cases(nomCases)}  return "";
}
String ${P}Valeur(int e, int i) {
${cases(valCases)}  return "";
}
// Une valeur entre 0 et 1 : sa place sur la jauge ; 2 et 3 : non, oui ; 4 : ouvre un écran ; -1 : rien
float ${P}Part(int e, int i) {
${cases(partCases)}  return -1;
}
${menuLookCode(app, P, ...nice.size, !!tftPart!.fast)}`;
  g.definitions.set('menu_' + app.id, `// ===== Menu « ${app.name.replace(/[\r\n]/g, ' ')} » : ${S.length} écrans. Navigation : suivant, précédent, OK, retour (appui long sur OK = retour) =====
${S.map((s, k) => `const uint8_t ${ids.get(s.id)} = ${k};${s.kind === 'page' ? '  // page d’information' : ''}`).join('\n')}
int ${P}Ecran = ${ids.get(S[startK].id)}, ${P}ChoixActuel = 0, ${P}Haut = 0;
int ${P}PileEcran[8], ${P}PileChoix[8], ${P}Profondeur = 0;
bool ${P}Edition = false, ${P}Redessiner = true, ${P}Dort = false;
float ${P}Avant = 0;
unsigned long ${P}DernierAppui = 0, ${P}DernierDessin = 0;

const char *${P}Titre(int e) {
  switch (e) {
${titleCases.join('\n')}
  }
  return "";
}
int ${P}Nombre(int e) {
  switch (e) {
${countCases.join('\n')}
  }
  return 0;
}
${nice ? '' : `String ${P}Ligne(int e, int i) {
  switch (e) {
${lineCases.join('\n')}
  }
  return "";
}`}
int ${P}Icone(int e, int i) {
${iconCases.length ? `  switch (e) {\n${iconCases.join('\n')}\n  }\n` : ''}  return -1;
}
${settings.some((x) => x.slot >= 0) ? `void ${P}Sauver(float v, int adresse) {
  EEPROM.put(adresse + 1, v);
  EEPROM.write(adresse, 0xA5);${espCode() ? '\n  EEPROM.commit();' : ''}
}
` : ''}void ${P}Dessiner();
${nice ? `extern bool ${P}Tout;\n` : ''}void ${P}Transition(int sens) {
${lcd2 ? `  // l'écran LCD glisse : le nouvel écran est écrit hors de la vue, puis l'affichage se décale
  lcdDecal = sens > 0 ? ECR_COL : 40 - ECR_COL;
  for (uint8_t l = 1; l <= ECR_LIG; l++) ecrLigneVide(l);
  ${P}Dessiner();
  lcdDecal = 0;
  for (uint8_t i = 0; i < ECR_COL; i++) { lcdCmd(sens > 0 ? 0x18 : 0x1C); delay(25); }
  ecrEffacer();` : oledSlide ? `  // l'écran OLED glisse : l'ancienne image sort, la nouvelle est dessinée cachée puis entre
  oledSortie(sens);
  oledCache = true;
  memset(oledTampon, 0, 128 * OLED_PAGES);
  ${P}Dessiner();
  oledCache = false;
  oledEntree(sens);` : nice ? `  ${P}Tout = true;` : tftSlide ? '  tftSortie();' : '  ecrEffacer();'}
  ${P}Redessiner = true;
}
void ${P}Aller(int e) {
  if (${P}Profondeur < 8) {
    ${P}PileEcran[${P}Profondeur] = ${P}Ecran;
    ${P}PileChoix[${P}Profondeur] = ${P}ChoixActuel;
    ${P}Profondeur++;
  }
  ${P}Ecran = e;
  ${P}ChoixActuel = 0;
  ${P}Haut = 0;
  ${P}Edition = false;
  ${P}Transition(1);
}
void ${P}Retour() {
  if (${P}Profondeur == 0) return;
  ${P}Profondeur--;
  ${P}Ecran = ${P}PileEcran[${P}Profondeur];
  ${P}ChoixActuel = ${P}PileChoix[${P}Profondeur];
  ${P}Edition = false;
  ${P}Transition(-1);
}
void ${P}Faire(int e, int i) {
  switch (e) {
${okCases.join('\n')}
  }
  ${P}Redessiner = true;
}
// Un choix peut demander un code secret ou une confirmation avant de se faire
const char *${P}CodeDe(int e, int i) {
${guardCodes.join('\n')}
  return 0;
}
bool ${P}ConfirmeDe(int e, int i) {
${guardConfirm.join('\n')}
  return false;
}
int ${P}Mode = 0;  // 0 : normal, 2 : code secret, 3 : « Sûr ? »
int ${P}AttE = 0, ${P}AttI = 0, ${P}Chiffre = 0;
bool ${P}Oui = false;
String ${P}Saisie = "";
void ${P}Valider(int e, int i) {
  ${P}AttE = e;
  ${P}AttI = i;
  ${P}Redessiner = true;
  if (${P}CodeDe(e, i)) { ${P}Mode = 2; ${P}Saisie = ""; ${P}Chiffre = 0; return; }
  if (${P}ConfirmeDe(e, i)) { ${P}Mode = 3; ${P}Oui = false; return; }
  ${P}Faire(e, i);
}
// sens : +1 ou -1 pour changer la valeur ; fin = true quand on valide (la valeur est alors enregistrée)
void ${P}Changer(int e, int i, int sens, bool fin) {
${chgCases.length ? `  switch (e) {\n${chgCases.join('\n')}\n  }\n` : ''}  ${P}Redessiner = true;
}
void ${P}Page(int e) {
${pageCases.length ? `  switch (e) {\n${pageCases.join('\n')}\n  }\n` : ''}}
${nice ? niceCode : plain}
// À appeler à chaque tour de loop() : lit les boutons, change d'écran, redessine. Ne bloque pas.
void ${P}MettreAJour(bool suivant, bool precedent, bool ok, bool retour) {
  static bool a1 = false, a2 = false, a3 = false, a4 = false, longFait = false;
  static unsigned long okDepuis = 0;
  bool eSuiv = suivant && !a1, ePrec = precedent && !a2, eRet = retour && !a4, eOk = false;
  if (ok && !a3) { okDepuis = millis(); longFait = false; }
  if (ok && !longFait && millis() - okDepuis > 700) { longFait = true; eRet = true; }  // appui long sur OK = retour
  if (!ok && a3 && !longFait) eOk = true;  // OK compte quand on le relâche
  a1 = suivant; a2 = precedent; a3 = ok; a4 = retour;
  bool appui = eSuiv || ePrec || eOk || eRet;
  if (appui) {
    ${P}DernierAppui = millis();
    if (${P}Dort) {  // le premier appui réveille seulement
      ${P}Dort = false;
      ${sleepOff}
      ${P}Redessiner = true;
      return;
    }
  }
${app.idle > 0 ? `  if (!${P}Dort && millis() - ${P}DernierAppui > ${app.idle}000UL) {
${app.idleAction === 'sleep' ? `    ${P}Dort = true;\n    ${sleepOn}` : `    ${P}DernierAppui = millis();\n    if (${P}Ecran != ${ids.get(S[startK].id)} || ${P}Profondeur) {\n      ${P}Profondeur = 0;\n      ${P}Ecran = ${ids.get(S[startK].id)};\n      ${P}ChoixActuel = 0;\n      ${P}Edition = false;\n      ${P}Transition(-1);\n    }`}
  }
` : ''}  if (${P}Dort) return;
  int n = ${P}Nombre(${P}Ecran);
  if (${P}Mode == 2) {
    if (eSuiv) ${P}Chiffre = (${P}Chiffre + 1) % 10;
    if (ePrec) ${P}Chiffre = (${P}Chiffre + 9) % 10;
    if (eRet) { ${P}Mode = 0; ecrEffacer(); }
    if (eOk) {
      const char *code = ${P}CodeDe(${P}AttE, ${P}AttI);
    if (!code) code = "";
      ${P}Saisie += (char)('0' + ${P}Chiffre);
      ${P}Chiffre = 0;
      if (${P}Saisie.length() >= strlen(code)) {
        ${P}Mode = 0;
        ecrEffacer();
        if (${P}Saisie == code) ${P}Faire(${P}AttE, ${P}AttI);
        else { ${nice ? `mbCentre("Code faux !", 0, TFT_H - 2 * MB_HAUT, TFT_L, ${P}Accent, ${P}Fond); delay(1000);` : 'ecrAligne("Code faux !", max(1, ECR_LIG / 2), 1); delay(1000); ecrEffacer();'} }
      }
    }
    if (appui) ${P}Redessiner = true;
  } else if (${P}Mode == 3) {
    if (eSuiv || ePrec) ${P}Oui = !${P}Oui;
    if (eRet) { ${P}Mode = 0; ecrEffacer(); }
    if (eOk) { ${P}Mode = 0; ecrEffacer(); if (${P}Oui) ${P}Faire(${P}AttE, ${P}AttI); }
    if (appui) ${P}Redessiner = true;
  } else if (${P}Edition) {
    if (eSuiv) ${P}Changer(${P}Ecran, ${P}ChoixActuel, 1, false);
    if (ePrec) ${P}Changer(${P}Ecran, ${P}ChoixActuel, -1, false);
    if (eOk) { ${P}Edition = false; ${P}Changer(${P}Ecran, ${P}ChoixActuel, 0, true); }
    if (eRet) { ${P}Edition = false; ${P}Annuler(); }
  } else if (n == 0) {
    if (eOk || eRet) ${P}Retour();
    if (millis() - ${P}DernierDessin > 500) ${P}Redessiner = true;  // une page se met à jour
  } else {
    if (eSuiv) { ${P}ChoixActuel = (${P}ChoixActuel + 1) % n; ${P}Redessiner = true; }
    if (ePrec) { ${P}ChoixActuel = (${P}ChoixActuel + n - 1) % n; ${P}Redessiner = true; }
    if (eOk) ${P}Valider(${P}Ecran, ${P}ChoixActuel);
    if (eRet) ${P}Retour();
  }
  if (${P}Redessiner) {
    ${P}Redessiner = false;
    ${P}DernierDessin = millis();
    ${P}Dessiner();
  }
}`);
  // « annuler » restores the value from before the edit
  const restore = settings.filter((x) => x.st.kind !== 'bool');
  g.definitions.set('menu_' + app.id, g.definitions.get('menu_' + app.id)!.replace(`void ${P}Dessiner();`, `void ${P}Dessiner();
void ${P}Annuler() {
${restore.length ? `  switch (${P}Ecran) {\n${S.map((s) => {
    const cs = s.items.map((it, i) => (it.setting && it.setting.kind !== 'bool' ? `        case ${i}: ${varOf(it.setting)} = ${P}Avant; break;` : '')).filter(Boolean);
    return cs.length ? `    case ${ids.get(s.id)}:\n      switch (${P}ChoixActuel) {\n${cs.join('\n')}\n      }\n      break;` : '';
  }).filter(Boolean).join('\n')}\n  }\n` : ''}  ${P}Redessiner = true;
}`));
  const val = (n: string) => g.value(b, n, Order.NONE, 'false');
  return `${P}MettreAJour(${val('NEXT')}, ${val('PREV')}, ${val('OK')}, ${val('BACK')});\n`;
};

/* ---- Télécommande infrarouge (protocole NEC), décodée par interruption ---- */
function useIr(g: Gen, m: Record<string, string>) {
  const pin = m.DAT;
  const dn = Number(pin.slice(1));
  const n = onEsp() ? ESP_TWIN[dn] ?? 54 + Math.max(0, (pinNumber(pin) ?? A) - A) : Number(pin.replace(/^A/, '')) + (pin.startsWith('A') ? (megaCode() ? 54 : 14) : 0);
  const ext = espCode() || (megaCode() ? [2, 3, 18, 19, 20, 21].includes(n) : [2, 3].includes(n));
  // Uno / Nano: pins 0-7 → PCINT2, 8-13 → PCINT0, A0-A5 → PCINT1 ; Mega: 10-13 and 50-53 → PCINT0, A8-A15 → PCINT2
  const vec = ext ? '' : megaCode() ? ([10, 11, 12, 13, 50, 51, 52, 53].includes(n) ? 'PCINT0_vect' : n >= 62 && n <= 69 ? 'PCINT2_vect' : '') : n < 8 ? 'PCINT2_vect' : n < 14 ? 'PCINT0_vect' : 'PCINT1_vect';
  g.definitions.set('ir', `// Télécommande infrarouge : récepteur sur la broche ${pin}. Le signal est décodé à chaque changement (interruption).
const uint8_t IR_BROCHE = ${pin};
volatile uint8_t irCode = 0;          // la dernière touche reçue
volatile bool irNouveau = false;      // une touche pas encore lue
volatile unsigned long irQuand = 0;
void irChangement() {
  static unsigned long avant = 0;
  static uint8_t etat = 0, n = 0;
  static uint32_t d = 0;
  unsigned long t = micros(), duree = t - avant;
  avant = t;
  if (digitalRead(IR_BROCHE) == HIGH) {  // fin d'une impulsion (le récepteur met la sortie à 0 quand il voit l'infrarouge)
    if (duree > 8000 && duree < 10000) etat = 1;  // l'annonce de 9 ms
    return;
  }
  if (etat == 1) {
    if (duree > 4000 && duree < 5000) { etat = 2; d = 0; n = 0; } else etat = 0;
    return;
  }
  if (etat == 2) {
    if (duree > 1200 && duree < 2000) d |= (1UL << n);
    else if (duree > 2000) { etat = 0; return; }
    if (++n == 32) {
      uint8_t c = (d >> 16) & 0xFF;
      if ((uint8_t)(d >> 24) == (uint8_t)~c) { irCode = c; irNouveau = true; irQuand = millis(); }
      etat = 0;
    }
  }
}
${vec ? `ISR(${vec}) { irChangement(); }
` : ''}
// Vrai une fois quand cette touche vient d'être appuyée
bool irTouche(uint8_t code) {
  if (irNouveau && millis() - irQuand > 400) irNouveau = false;  // une touche que personne n'attendait
  if (irNouveau && irCode == code) { irNouveau = false; return true; }
  return false;
}
int irLire() {  // le code de la touche, ou -1
  if (!irNouveau) return -1;
  irNouveau = false;
  return irCode;
}`);
  g.setups.set('ir', ext ? 'pinMode(IR_BROCHE, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(IR_BROCHE), irChangement, CHANGE);' : vec ? 'pinMode(IR_BROCHE, INPUT_PULLUP);\n  *digitalPinToPCICR(IR_BROCHE) |= _BV(digitalPinToPCICRbit(IR_BROCHE));\n  *digitalPinToPCMSK(IR_BROCHE) |= _BV(digitalPinToPCMSKbit(IR_BROCHE));' : 'pinMode(IR_BROCHE, INPUT_PULLUP);  // ⚠ cette broche ne peut pas interrompre : branche DAT sur la broche 2');
}
f['comp_ir_key'] = (b, g) => {
  const m = mod(b);
  if (!m?.DAT) return notWiredVal(b);
  useIr(g, m);
  return [`irTouche(${b.getFieldValue('KEY')})`, Order.ATOMIC];
};
f['comp_ir_code'] = (b, g) => {
  const m = mod(b);
  if (!m?.DAT) return notWiredVal(b);
  useIr(g, m);
  return ['irLire()', Order.ATOMIC];
};

/* ---- Lecteur MP3 DFPlayer Mini (ordres série à 9600 bauds, sans bibliothèque) ---- */
function useDf(g: Gen, m: Record<string, string>) {
  g.definitions.set('dfplayer', `// Lecteur MP3 DFPlayer Mini : l'Arduino lui parle sur la broche ${m.RX} (vers RX du module, avec une résistance de 1 kΩ).
// Sur la carte micro SD : des fichiers 0001.mp3, 0002.mp3… (ou des dossiers 01, 02… pour « dossier »).
const uint8_t DF_BROCHE = ${m.RX};
void dfOctet(uint8_t o) {  // un octet en série à 9600 bauds : départ, 8 bits, arrêt
  const unsigned int bit = 104;
  uint8_t sreg = SREG;
  cli();
  digitalWrite(DF_BROCHE, LOW); delayMicroseconds(bit);
  for (uint8_t i = 0; i < 8; i++) { digitalWrite(DF_BROCHE, (o >> i) & 1); delayMicroseconds(bit); }
  digitalWrite(DF_BROCHE, HIGH);
  SREG = sreg;
  delayMicroseconds(bit);
}
void dfOrdre(uint8_t ordre, uint16_t valeur) {
  uint8_t t[10] = {0x7E, 0xFF, 0x06, ordre, 0x00, (uint8_t)(valeur >> 8), (uint8_t)valeur, 0, 0, 0xEF};
  int16_t somme = 0;
  for (uint8_t i = 1; i < 7; i++) somme -= t[i];
  t[7] = (uint16_t)somme >> 8;
  t[8] = somme & 0xFF;
  for (uint8_t i = 0; i < 10; i++) dfOctet(t[i]);
  delay(30);
}
void dfJouer(int piste) { dfOrdre(0x03, constrain(piste, 1, 2999)); }
void dfVolume(int v) { dfOrdre(0x06, constrain(v, 0, 30)); }`);
  g.setups.set('dfplayer', 'pinMode(DF_BROCHE, OUTPUT);\n  digitalWrite(DF_BROCHE, HIGH);\n  delay(500);  // le lecteur démarre');
}
f['comp_df_play'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useDf(g, m);
  return `dfJouer(${g.value(b, 'NUM', Order.NONE, '1')});\n`;
};
f['comp_df_loop'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useDf(g, m);
  return `dfOrdre(0x08, ${g.value(b, 'NUM', Order.NONE, '1')});\n`;
};
f['comp_df_folder'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useDf(g, m);
  return `dfOrdre(0x0F, (constrain(${g.value(b, 'DIR', Order.NONE, '1')}, 1, 99) << 8) | constrain(${g.value(b, 'NUM', Order.NONE, '1')}, 1, 255));\n`;
};
f['comp_df_volume'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useDf(g, m);
  return `dfVolume(${g.value(b, 'VOL', Order.NONE, '20')});\n`;
};
f['comp_df_cmd'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useDf(g, m);
  return `dfOrdre(${b.getFieldValue('CMD')}, 0);\n`;
};

/* ---- Carte micro SD (bibliothèque SD fournie avec l'Arduino IDE) ---- */
/* ---- Tactile de l'écran couleur (XPT2046, sur le même bus SPI) ---- */
function useTouch(g: Gen, m: Record<string, string>) {
  const [W, H] = tftDim(state.circuit.parts.find((p) => p.type === 'tft'));
  g.definitions.set('tactile', `// Écran tactile XPT2046 : T_CS sur la broche ${m.T_CS}, T_IRQ sur la broche ${m.T_IRQ} (T_DIN, T_DO, T_CLK sur MOSI, MISO, SCK)
#include <SPI.h>
const uint8_t TOUCHE_CS = ${m.T_CS}, TOUCHE_IRQ = ${m.T_IRQ};
uint16_t toucheLire(uint8_t cmd) {  // une mesure de 12 bits (0 à 4095)
  SPI.beginTransaction(SPISettings(2000000, MSBFIRST, SPI_MODE0));
  digitalWrite(TOUCHE_CS, LOW);
  SPI.transfer(cmd);
  uint16_t v = (uint16_t)SPI.transfer(0) << 8;
  v |= SPI.transfer(0);
  digitalWrite(TOUCHE_CS, HIGH);
  SPI.endTransaction();
  return v >> 3;
}
bool toucheAppui() { return digitalRead(TOUCHE_IRQ) == LOW; }  // T_IRQ passe à LOW quand on touche
// Les mesures vont d'environ 200 à 3900 d'un bord à l'autre : à ajuster si ton écran est décalé
int toucheX() { return constrain(map(toucheLire(0xD0), 200, 3900, 0, ${W - 1}), 0, ${W - 1}); }
int toucheY() { return constrain(map(toucheLire(0x90), 200, 3900, 0, ${H - 1}), 0, ${H - 1}); }
bool toucheZone(int x, int y, int l, int h) {
  if (!toucheAppui()) return false;
  int tx = toucheX(), ty = toucheY();
  return tx >= x && tx < x + l && ty >= y && ty < y + h;
}`);
  g.setups.set('tactile', 'SPI.begin();\n  pinMode(TOUCHE_CS, OUTPUT);\n  digitalWrite(TOUCHE_CS, HIGH);\n  pinMode(TOUCHE_IRQ, INPUT_PULLUP);');
}
f['comp_touch_pressed'] = (b, g) => {
  const m = mod(b);
  if (!m) return ['false', Order.ATOMIC];
  useTouch(g, m);
  return ['toucheAppui()', Order.ATOMIC];
};
f['comp_touch_xy'] = (b, g) => {
  const m = mod(b);
  if (!m) return ['0', Order.ATOMIC];
  useTouch(g, m);
  return [b.getFieldValue('AXIS') === 'Y' ? 'toucheY()' : 'toucheX()', Order.ATOMIC];
};
f['comp_touch_zone'] = (b, g) => {
  const m = mod(b);
  if (!m) return ['false', Order.ATOMIC];
  useTouch(g, m);
  return [`toucheZone(${['X', 'Y', 'W', 'H'].map((k) => g.value(b, k, Order.NONE, '0')).join(', ')})`, Order.ATOMIC];
};

function useSd(g: Gen, m: Record<string, string>) {
  g.definitions.set('sd', `// Carte micro SD : CS sur la broche ${m.CS} (MOSI, MISO et SCK sont les broches SPI de la carte)
#include <SPI.h>
#include <SD.h>
const uint8_t SD_CS = ${m.CS};
bool sdPrete = false;
// Ajoute une ligne à la fin du fichier (il est créé s'il n'existe pas). Noms courts : 8 lettres, point, 3 lettres.
void sdAjouter(const String &nom, const String &ligne) {
  if (!sdPrete) return;
  File f = SD.open(nom.c_str(), FILE_WRITE);
  if (f) {
    f.println(ligne);
    f.close();
  }
}`);
  g.setups.set('sd', 'sdPrete = SD.begin(SD_CS);');
}
const sdName = (b: Blockly.Block, g: Gen) => textOf(b, g, 'FILE');
f['comp_sd_append'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useSd(g, m);
  return `sdAjouter(${sdName(b, g)}, ${textOf(b, g, 'TEXT')});\n`;
};
f['comp_sd_csv'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useSd(g, m);
  const vals = ['A', 'B', 'C'].map((k) => b.getInputTargetBlock(k) ? textOf(b, g, k) : null).filter(Boolean);
  return `sdAjouter(${sdName(b, g)}, ${['texte(millis() / 1000.0)', ...vals].join(' + ";" + ')});\n`;
};
f['comp_sd_delete'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  useSd(g, m);
  return `if (sdPrete) SD.remove(String(${sdName(b, g)}).c_str());\n`;
};
f['comp_sd_exists'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useSd(g, m);
  return [`(sdPrete && SD.exists(String(${sdName(b, g)}).c_str()))`, Order.ATOMIC];
};
f['comp_sd_ready'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWiredVal(b);
  useSd(g, m);
  return ['sdPrete', Order.ATOMIC];
};

/* ---- Animations prêtes pour les écrans ---- */
f['comp_scr_anim'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  const pick = String(b.getFieldValue('ANIM') ?? '0');
  const ms = g.value(b, 'MS', Order.NONE, '3000');
  if (pick.startsWith('lcd:')) {
    // the user's own LCD animation, played again and again for the time asked
    const anim = state.lcdAnims.find((a) => a.id === pick.slice(4));
    if (!anim || !anim.frames.length) return '// ⚠ cette animation LCD n’existe plus\n';
    if (e.kind !== 'lcd') return '// ⚠ une animation LCD ne se joue que sur un écran LCD\n';
    const v = g.nameDB_!.getDistinctName('debut', Blockly.Names.NameType.VARIABLE);
    return `{  // animation « ${anim.name.replace(/[\r\n]/g, ' ')} »\n  unsigned long ${v} = millis();\n  do {\n${g.prefixLines(lcdAnimCode(anim, g), '    ')}  } while (millis() - ${v} < (unsigned long)(${ms}));\n}\n`;
  }
  if (pick.startsWith('oled:')) {
    if (e.kind !== 'oled') return '// ⚠ un dessin animé ne se joue que sur un écran OLED\n';
    const d = useDrawing(b, g, pick.slice(5));
    if (!d) return '// ⚠ ce dessin n’existe plus\n';
    const v = g.nameDB_!.getDistinctName('debut', Blockly.Names.NameType.VARIABLE);
    const i = g.nameDB_!.getDistinctName('image', Blockly.Names.NameType.VARIABLE);
    return `{\n  unsigned long ${v} = millis();\n  do {\n    for (int ${i} = 0; ${i} < ${d.count}; ${i}++) {\n      oledImage((const uint8_t *)pgm_read_ptr(&${d.name}[${i}]));\n      delay(120);\n    }\n  } while (millis() - ${v} < (unsigned long)(${ms}));\n}\n`;
  }
  if (e.kind === 'oled') {
    useOledTampon(g);
    ecrOf(b, g); // the screen helpers after the drawing helpers
  }
  const bar =
    e.kind === 'lcd' ? `{  // des pavés pleins, et le dernier à moitié selon les cinquièmes de case
    String s = "";
    int cases = (long)p * ECR_COL * 5 / 100;
    for (int i = 0; i < ECR_COL; i++) s += (char)(cases >= (i + 1) * 5 ? 255 : (cases > i * 5 + 2 ? '=' : ' '));
    lcdEcrire("", 1, l);
    for (unsigned int i = 0; i < s.length(); i++) lcdSend(s[i], 1);
  }`
      : e.kind === 'oled'
        ? 'oledBarre(p, 4, (l - 1) * 8, 120, 8);'
        : 'tftBarre(p, 5 * TFT_T, (l - 1) * 8 * TFT_T, TFT_L - 10 * TFT_T, 7 * TFT_T, 0x07E0);';
  g.definitions.set('ecranim', `// Animations prêtes : 0 barre de chargement, 1 points, 2 roue, 3 va-et-vient, 4 compte à rebours, 5 texte clignotant
void ecrBarreLigne(int p, int l) {
  ${bar}
}
void ecrAnimation(int type, String texte, unsigned long duree) {
  unsigned long debut = millis();
  int l = max(1, ECR_LIG / 2);
  ecrEffacer();
  if (type == 4) {  // 3, 2, 1, GO
    for (int n = 3; n >= 0; n--) {
      ecrAligne(n ? String(n) : texte, l, 1);
      delay(duree / 4);
    }
    return;
  }
  int k = 0;
  while (millis() - debut < duree) {
    int p = (millis() - debut) * 100 / duree;
    if (type == 0) {
      ecrAligne(texte + " " + String(p) + "%", l, 1);
      if (ECR_LIG > 1) ecrBarreLigne(p, l + 1);
      delay(60);
    } else if (type == 1) {
      String pts = "";
      for (int i = 0; i < k % 4; i++) pts += '.';
      while (pts.length() < 3) pts += ' ';
      ecrAligne(texte + pts, l, 1);
      delay(300);
    } else if (type == 2) {
      const char roue[4] = {'|', '/', '-', '*'};
      ecrAligne(texte + " " + String(roue[k % 4]), l, 1);
      delay(150);
    } else if (type == 3) {
      int largeur = ECR_COL - 3, pos = k % (2 * largeur);
      if (pos >= largeur) pos = 2 * largeur - pos;
      String s = "";
      for (int i = 0; i < ECR_COL; i++) s += (i >= pos && i < pos + 3) ? '#' : ' ';
      ecrAligne(texte, l, 1);
      if (ECR_LIG > 1) ecrEcrire(s, 1, l + 1);
      delay(70);
    } else {
      if (k % 2) ecrLigneVide(l); else ecrAligne(texte, l, 1);
      delay(400);
    }
    k++;
  }
  if (type == 0) {
    ecrAligne(texte + " 100%", l, 1);
    if (ECR_LIG > 1) ecrBarreLigne(100, l + 1);
  }
}`);
  return `ecrAnimation(${Number(pick) || 0}, ${textOf(b, g, 'TEXT')}, ${ms});\n`;
};
f['comp_tm_anim'] = (b, g) => {
  const m = mod(b);
  if (!m || !segList().some((x) => x.p.type === 'tm1637')) return notWired(b);
  useTm(g);
  const tour = (n: number) => [...Array.from({ length: n }, (_, i) => [i, 1]), [n - 1, 2], [n - 1, 4], ...Array.from({ length: n }, (_, i) => [n - 1 - i, 8]), [0, 16], [0, 32]].map(([a, v]) => `{${a}, ${hexByte(v)}}`).join(', ');
  const six = /TM_NB/.test(g.definitions.get('tm1637')!), nb = six ? 'TM_NB' : '4', turn = six ? '(TM_NB * 2 + 4)' : '12';
  g.definitions.set('tmanim', `// Animations prêtes de l'afficheur 7 segments : 0 tour, 1 chargement, 2 compte de 0 à 100, 3 clignote 8888
void tmAnimation(int type, unsigned long duree) {
${six ? `  const uint8_t tour4[12][2] = {${tour(4)}}, tour6[16][2] = {${tour(6)}};
  const uint8_t (*tour)[2] = TM_NB == 6 ? tour6 : tour4;` : `  const uint8_t tour[12][2] = {${tour(4)}};`}
  unsigned long debut = millis();
  int k = 0;
  while (millis() - debut < duree) {
    int p = (millis() - debut) * 100 / duree;
    for (uint8_t i = 0; i < ${nb}; i++) tmSeg[i] = 0;
    if (type == 0) tmSeg[tour[k % ${turn}][0]] = tour[k % ${turn}][1];
    else if (type == 1) for (int i = 0; i < ${nb}; i++) tmSeg[i] = p >= (i + 1) * 100 / ${nb} ? 0x7F : (p > i * 100 / ${nb} ? 0x40 : 0);
    else if (type == 2) { tmNombre(p); delay(40); k++; continue; }
    else if (k % 2 == 0) for (uint8_t i = 0; i < ${nb}; i++) tmSeg[i] = 0x7F;
    tmEnvoyer();
    delay(type == 3 ? 300 : 80);
    k++;
  }
  tmEffacer();
}`);
  return tmPick(b, g) + `tmAnimation(${Number(b.getFieldValue('ANIM')) || 0}, ${g.value(b, 'MS', Order.NONE, '3000')});\n`;
};
f['comp_mx_anim'] = (b, g) => {
  const m = mod(b);
  if (!m) return notWired(b);
  const s = useMatrix(b, g, m);
  const [r, gg, bl] = String(b.getFieldValue('COLOR') || '0,255,0').split(',');
  const send = s.send.trim();
  g.definitions.set('mxanim', `// Animations prêtes de la matrice : 0 pluie, 1 vague, 2 chargement, 3 cœur qui bat, 4 étincelles
void matAnimation(uint8_t *buf, int cols, int nombre, bool zz, int type, float r, float v, float b, unsigned long duree, void (*envoyer)()) {
  int lignes = nombre / cols;
  int gouttes[16];
  for (int i = 0; i < 16; i++) gouttes[i] = -random(0, lignes * 2);
  unsigned long debut = millis();
  int k = 0;
  while (millis() - debut < duree) {
    int p = (millis() - debut) * 100 / duree;
    memset(buf, 0, nombre * 3);
    if (type == 0) {
      for (int x = 0; x < cols && x < 16; x++) {
        for (int t = 0; t < 3; t++) matPixel(buf, cols, nombre, zz, x + 1, gouttes[x] - t + 1, r / (t + 1), v / (t + 1), b / (t + 1));
        if (++gouttes[x] > lignes + 3) gouttes[x] = -random(0, lignes);
      }
    } else if (type == 1) {
      for (int x = 0; x < cols; x++) {
        int h = (int)((sin((x + k) * 0.6) + 1) * (lignes - 1) / 2 + 0.5);
        matPixel(buf, cols, nombre, zz, x + 1, lignes - h, r, v, b);
      }
    } else if (type == 2) {
      int allume = (long)p * nombre / 100;
      for (int i = 0; i < allume; i++) matPixel(buf, cols, nombre, zz, i % cols + 1, i / cols + 1, r, v, b);
    } else if (type == 3) {
      float f = (k % 8 < 2) ? 1.0 : 0.3;
      matIcone(buf, cols, nombre, zz, 5, r * f, v * f, b * f);
    } else {
      for (int i = 0; i < nombre / 8; i++) matPixel(buf, cols, nombre, zz, random(1, cols + 1), random(1, lignes + 1), r, v, b);
    }
    envoyer();
    delay(type == 3 ? 90 : 70);
    k++;
  }
  memset(buf, 0, nombre * 3);
  envoyer();
}`);
  const fn = 'matEnvoyer_' + s.buf;
  g.definitions.set('mxsend_' + s.buf, `void ${fn}() { ${send} }`);
  return `matAnimation(${s.args}, ${Number(b.getFieldValue('ANIM')) || 0}, ${r}, ${gg}, ${bl}, ${g.value(b, 'MS', Order.NONE, '3000')}, ${fn});\n`;
};

/* ---- Sprites dessinés par l'utilisateur (OLED et TFT) ---- */
const SPR_TFT_PAL = ['0x0000', '0xFFFF', '0xF800', '0x07E0', '0x001F', '0xFFE0', '0xFD20', '0x07FF', '0xF81F', '0x780F', '0xFE19', '0x8410', '0x4208', '0x8A22', '0x0320', '0x0010'];
type SprKind = 'oled' | 'tft' | 'lcd' | 'matrix';
/** The screen of the block, set up; for the matrix, how to reach its LEDs. */
function sprScreen(b: Blockly.Block, g: Gen): { kind: SprKind; mx?: { args: string; send: string } } | null {
  if (comp(b, 'oleds')) {
    useOled(g, oledRowsOf(b));
    useOledTampon(g);
    return { kind: 'oled' };
  }
  if (comp(b, 'lcds')) {
    ecrOf(b, g);
    return { kind: 'lcd' };
  }
  const m = state.sim?.mods.find((x) => x.id === b.getFieldValue('PART'));
  if (m?.type === 'tft') {
    useTft(b, g);
    return { kind: 'tft' };
  }
  if (m?.type === 'strip') {
    const md = mod(b)!;
    const s = useMatrix(b, g, md);
    return { kind: 'matrix', mx: { args: s.args, send: s.send.trim() } };
  }
  return null;
}
const MX_RGB = ['0,0,0', '255,0,0', '0,255,0', '0,0,255', '255,180,0', '255,255,255', '160,0,255', '255,96,0'];
/** The C arrays of a sprite's parts: 1 bit per pixel (OLED), 4 bits (TFT, matrix), 5×8 cells (LCD). */
function useSpriteData(g: Gen, s: Sprite, kind: SprKind): string[] {
  const base = 'spr_' + (s.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W/g, '_').replace(/^(\d)/, '_$1') || s.id) + '_' + s.id.slice(-4);
  return s.parts.map((p, i) => {
    const name = `${base}_${i}`;
    if (!g.definitions.has('sprdata:' + name)) {
      const bytes: number[] = [];
      const plane = (min: number) => {
        const out: number[] = [];
        const bpr = Math.ceil(p.w / 8);
        for (let y = 0; y < p.h; y++)
          for (let k = 0; k < bpr; k++) {
            let v = 0;
            for (let bit = 0; bit < 8; bit++) if (k * 8 + bit < p.w && p.px[y * p.w + k * 8 + bit] >= min) v |= 0x80 >> bit;
            out.push(v);
          }
        return out;
      };
      const hexRows = (bs: number[]) => {
        const rows: string[] = [];
        for (let k = 0; k < bs.length; k += 16) rows.push('  ' + bs.slice(k, k + 16).map((v) => '0x' + v.toString(16).padStart(2, '0')).join(', '));
        return rows.join(',\n');
      };
      if (kind === 'oled' && s.grey) {
        // 4 grey levels: the « at least 2 » picture, plus « at least 1 » and « at least 3 » for the blinking
        bytes.push(...plane(2));
        g.definitions.set('sprdata:' + name + '_g', `const uint8_t ${name}_g1[] PROGMEM = {\n${hexRows(plane(1))}\n};\nconst uint8_t ${name}_g3[] PROGMEM = {\n${hexRows(plane(3))}\n};`);
      } else if (kind === 'oled') bytes.push(...plane(1));
      else if (kind === 'tft' && s.fullColor) for (const c of p.px) bytes.push((c >> 8) & 0xff, c & 0xff);
      else if (kind === 'lcd') {
        // cell by cell (left to right, then top to bottom), 8 rows of 5 bits each
        for (let cy = 0; cy < Math.floor(p.h / 8); cy++)
          for (let cx = 0; cx < Math.floor(p.w / 5); cx++)
            for (let r = 0; r < 8; r++) {
              let v = 0;
              for (let x = 0; x < 5; x++) if (p.px[(cy * 8 + r) * p.w + cx * 5 + x]) v |= 0x10 >> x;
              bytes.push(v);
            }
      } else for (let k = 0; k < p.w * p.h; k += 2) bytes.push(((p.px[k] & 15) << 4) | ((p.px[k + 1] ?? 0) & 15));
      const rows: string[] = [];
      for (let k = 0; k < bytes.length; k += 16) rows.push('  ' + bytes.slice(k, k + 16).map((v) => '0x' + v.toString(16).padStart(2, '0')).join(', '));
      g.definitions.set('sprdata:' + name, `// sprite « ${s.name.replace(/[\r\n]/g, ' ')} », ${p.name} : ${p.w}×${p.h}\nconst uint8_t ${name}[] PROGMEM = {\n${rows.join(',\n')}\n};`);
    }
    return name;
  });
}
/** LCD: each sprite gets its own custom characters (8 in all on the screen). */
const lcdSlots = new WeakMap<Gen, Map<string, number>>();
function lcdSlot(g: Gen, s: Sprite): number {
  const m = lcdSlots.get(g) ?? new Map<string, number>();
  lcdSlots.set(g, m);
  if (!m.has(s.id)) {
    let used = 0;
    for (const [k, v] of m) if (k.endsWith('#end')) used = Math.max(used, v);
    const need = s.kind === 'bar' ? 2 : Math.max(...s.parts.map((p) => Math.floor(p.w / 5) * Math.floor(p.h / 8)));
    m.set(s.id, used);
    m.set(s.id + '#end', used + need);
  }
  return m.get(s.id)!;
}
function useSpriteCode(g: Gen, kind: SprKind) {
  if (kind === 'lcd') {
    g.lcdReserve = 8;
    g.definitions.set('sprites_lcd', `// Sprites sur l'écran LCD : leurs cases sont chargées dans les caractères personnalisés, puis écrites
void sprLcdCharge(const uint8_t *d, uint8_t cases, uint8_t premier) {
  for (uint8_t k = 0; k < cases && premier + k < 8; k++) {
    lcdCmd(0x40 | ((premier + k) << 3));
    for (uint8_t r = 0; r < 8; r++) lcdSend(pgm_read_byte(&d[k * 8 + r]), 1);
  }
}
void sprLcd(const uint8_t *d, int cl, int ch, int col, int ligne, uint8_t premier) {
  sprLcdCharge(d, cl * ch, premier);
  for (int j = 0; j < ch; j++) {
    lcdPlacer(col, ligne + j);
    for (int i = 0; i < cl; i++) lcdSend(premier + j * cl + i, 1);
  }
}`);
    return;
  }
  if (kind === 'matrix') {
    g.definitions.set('sprites_mx', `// Sprites sur la matrice : chaque point est un numéro de couleur (0 = éteint)
const uint8_t SPR_RGB[8][3] PROGMEM = {${MX_RGB.map((c) => `{${c}}`).join(', ')}};
void sprMat(uint8_t *buf, int cols, int nombre, bool zz, const uint8_t *d, int w, int h, int x, int y, bool transp, int colonnes) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w && i < colonnes; i++) {
      int k = j * w + i;
      uint8_t c = (k & 1) ? (pgm_read_byte(&d[k / 2]) & 15) : (pgm_read_byte(&d[k / 2]) >> 4);
      if (!c && transp) continue;
      c &= 7;
      matPixel(buf, cols, nombre, zz, x + i, y + j, pgm_read_byte(&SPR_RGB[c][0]), pgm_read_byte(&SPR_RGB[c][1]), pgm_read_byte(&SPR_RGB[c][2]));
    }
}`);
    return;
  }
  const plot = kind === 'oled' ? 'oledPixel(px, py, c != 0)' : 'if (c || !transp) tftPixel(px, py, pgm_read_word(&SPR_PAL[c]))';
  const index = kind === 'oled' ? 'return (pgm_read_byte(&d[j * ((w + 7) / 8) + i / 8]) & (0x80 >> (i % 8))) ? 1 : 0' : 'int k = j * w + i;\n  return (k & 1) ? (pgm_read_byte(&d[k / 2]) & 15) : (pgm_read_byte(&d[k / 2]) >> 4)';
  g.definitions.set('sprites', `// Sprites : chaque pièce est une petite image ; 0 = éteint (transparent pour l'aiguille et les personnages)
${kind === 'tft' ? `const uint16_t SPR_PAL[16] PROGMEM = {${SPR_TFT_PAL.join(', ')}};\n` : ''}uint8_t sprPoint(const uint8_t *d, int w, int i, int j) {
  ${index};
}
void sprPiece(const uint8_t *d, int w, int h, int x, int y, bool transp, int colonnes) {
${kind === 'tft' ? `  if (!transp && colonnes >= w && x >= 0 && y >= 0 && x + w <= TFT_L && y + h <= TFT_H) {  // d'un seul coup
    tftFenetre(x, y, x + w - 1, y + h - 1);
    digitalWrite(TFT_DC, HIGH); digitalWrite(TFT_CS, LOW);
    for (int j = 0; j < h; j++)
      for (int i = 0; i < w; i++) { uint16_t c = pgm_read_word(&SPR_PAL[sprPoint(d, w, i, j)]); SPI.transfer(c >> 8); SPI.transfer(c & 0xFF); }
    digitalWrite(TFT_CS, HIGH);
    return;
  }
` : ''}  for (int j = 0; j < h; j++)
    for (int i = 0; i < w && i < colonnes; i++) {
      uint8_t c = sprPoint(d, w, i, j);
      int px = x + i, py = y + j;
      if (c || !transp) { ${plot}; }
    }
}
// L'aiguille d'une jauge : dessinée couchée vers la droite, son pixel du milieu à gauche est l'axe
void sprAiguille(const uint8_t *d, int w, int h, int cx, int cy, float part) {
  float t = PI * (1 - constrain(part, 0, 1)), co = cos(t), si = sin(t);
  int milieu = h / 2;
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      uint8_t c = sprPoint(d, w, i, j);
      if (!c) continue;
      int px = round(cx + i * co - (j - milieu) * si), py = round(cy - i * si - (j - milieu) * co);
      ${kind === 'tft' ? 'bool transp = true;\n      ' : ''}${plot};
    }
}
void sprMontrer() {${kind === 'oled' ? ' oledMontrer(); ' : ' '}}`);
}
function spriteOf(b: Blockly.Block) {
  return state.sprites.find((x) => x.id === b.getFieldValue('SPRITE'));
}
function useSprites16(g: Gen) {
    g.definitions.set('sprites16', `// Sprites en couleurs libres : 2 octets par point (rouge 5 bits, vert 6, bleu 5) ; 0 = noir, transparent pour l'aiguille et les personnages
void sprPiece16(const uint8_t *d, int w, int h, int x, int y, bool transp, int colonnes) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w && i < colonnes; i++) {
      uint16_t c = (pgm_read_byte(&d[(j * w + i) * 2]) << 8) | pgm_read_byte(&d[(j * w + i) * 2 + 1]);
      if (c || !transp) tftPixel(x + i, y + j, c);
    }
}
void sprAiguille16(const uint8_t *d, int w, int h, int cx, int cy, float part) {
  float t = PI * (1 - constrain(part, 0, 1)), co = cos(t), si = sin(t);
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      uint16_t c = (pgm_read_byte(&d[(j * w + i) * 2]) << 8) | pgm_read_byte(&d[(j * w + i) * 2 + 1]);
      if (c) tftPixel(round(cx + i * co - (j - h / 2) * si), round(cy - i * si - (j - h / 2) * co), c);
    }
}`);
}
/** Checks, data, and a function that writes the call drawing one part. */
function sprCheck(b: Blockly.Block, g: Gen) {
  const s = spriteOf(b);
  const scr = sprScreen(b, g);
  if (!scr) return { err: notWired(b) };
  if (!s) return { err: '// ⚠ choisis un sprite (bouton « 👾 Sprites »)\n' };
  if (s.screen !== scr.kind) return { err: `// ⚠ le sprite « ${s.name} » est dessiné pour un écran ${s.screen.toUpperCase()}, pas ${scr.kind.toUpperCase()}\n` };
  useSpriteCode(g, scr.kind);
  if (scr.kind === 'tft' && s.fullColor) useSprites16(g);
  const names = useSpriteData(g, s, scr.kind);
  const slot = scr.kind === 'lcd' ? lcdSlot(g, s) : 0;
  const end = scr.kind === 'lcd' ? lcdSlots.get(g)!.get(s.id + '#end')! : 0;
  const warn = scr.kind === 'lcd' && end > 8 ? `// ⚠ trop de cases dessinées sur l'écran LCD : ${end} au lieu de 8 au plus\n` : '';
  const draw = (i: number, x: string, y: string, transp = false, cols = '999') => {
    const p = s.parts[i];
    if (scr.kind === 'tft' && s.fullColor) return `sprPiece16(${names[i]}, ${p.w}, ${p.h}, ${x}, ${y}, ${transp}, ${cols});`;
    if (scr.kind === 'lcd') return `sprLcd(${names[i]}, ${Math.floor(p.w / 5)}, ${Math.floor(p.h / 8)}, ${x}, ${y}, ${slot});`;
    if (scr.kind === 'matrix') return `sprMat(${scr.mx!.args}, ${names[i]}, ${p.w}, ${p.h}, ${x}, ${y}, ${transp}, ${cols});`;
    return `sprPiece(${names[i]}, ${p.w}, ${p.h}, ${x}, ${y}, ${transp}, ${cols});`;
  };
  const show = scr.kind === 'matrix' ? scr.mx!.send + '\n' : scr.kind === 'lcd' ? '' : 'sprMontrer();\n';
  return { s, scr, names, draw, show, warn };
}
const pos = (b: Blockly.Block, g: Gen) => [g.value(b, 'X', Order.NONE, '0'), g.value(b, 'Y', Order.NONE, '0')];
f['sprite_draw'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, draw, show, warn } = r;
  const [x, y] = pos(b, g);
  const sw = s.parts.map((_, i) => `  case ${i}: ${draw(i, x, y, s.kind === 'game')} break;`).join('\n');
  return `${warn}switch ((int)constrain(${g.value(b, 'N', Order.NONE, '1')}, 1, ${s.parts.length}) - 1) {\n${sw}\n}\n${show}`;
};
f['photo_show'] = (b, g) => {
  const p = state.photos.find((x) => x.id === b.getFieldValue('PHOTO')), scr = sprScreen(b, g);
  if (!scr) return notWired(b);
  if (!p) return '// ⚠ choisis une photo (Écrans › Photo vers écran)\n';
  if (p.screen !== scr.kind) return `// ⚠ la photo « ${p.name} » est faite pour un écran ${p.screen === 'oled' ? 'noir et blanc' : 'couleur'}\n`;
  const v = photoVar(p), [x, y] = pos(b, g), far = megaCode() || (onEsp() && !espCode()), one = (e: string, d: number) => (/^-?\d+$/.test(e.trim()) ? String(Number(e) + d) : d ? `(${e}) + ${d}` : e);
  g.definitions.set('photo', `// Photos : leurs octets sont gardés avec le programme\n${far ? photoFar : photoNear}\n${scr.kind === 'oled' ? photoOled : photoTft}`);
  g.definitions.set('photodata:' + p.id, photoData(p));
  return photoBands(p).map((k, i) => `photoMorceau(PHOTO_ICI(${v}_${i}), ${scr.kind === 'tft' ? `${p.pal ? v + '_c' : '0'}, ${p.bits}, ` : ''}${p.w}, ${k.h}, ${x}, ${one(y, k.y)});`).join('\n') + (scr.kind === 'oled' ? '\noledMontrer();\n' : '\n');
};
f['sprite_grey'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, scr, names } = r;
  if (scr.kind !== 'oled' || !s.grey) return '// ⚠ ce bloc montre les sprites OLED en « 4 niveaux de gris »\n';
  const [x, y] = pos(b, g);
  g.definitions.set('sprgris', `// Faux gris : trois images montrées très vite l'une après l'autre ; un point « gris clair » est allumé 2 fois sur 3
void sprGris(const uint8_t *g1, const uint8_t *g2, const uint8_t *g3, int w, int h, int x, int y, unsigned long duree) {
  unsigned long debut = millis();
  while (millis() - debut < duree) {
    sprPiece(g1, w, h, x, y, false, 999); oledMontrer();
    sprPiece(g2, w, h, x, y, false, 999); oledMontrer();
    sprPiece(g3, w, h, x, y, false, 999); oledMontrer();
  }
  sprPiece(g2, w, h, x, y, false, 999); oledMontrer();
}`);
  const sw = names.map((nm, i) => `  case ${i}: sprGris(${nm}_g1, ${nm}, ${nm}_g3, ${s.parts[i].w}, ${s.parts[i].h}, ${x}, ${y}, ${g.value(b, 'MS', Order.NONE, '2000')}); break;`).join('\n');
  return `switch ((int)constrain(${g.value(b, 'N', Order.NONE, '1')}, 1, ${names.length}) - 1) {\n${sw}\n}\n`;
};
f['sprite_button'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, draw, show, warn } = r;
  const [x, y] = pos(b, g);
  return `${warn}if (${g.value(b, 'ON', Order.NONE, 'false')}) ${draw(s.parts.length > 1 ? 1 : 0, x, y)}\nelse ${draw(0, x, y)}\n${show}`;
};
f['sprite_value'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, scr, names, draw, show, warn } = r;
  const [x, y] = pos(b, g);
  const frac = `((${g.value(b, 'VALUE', Order.NONE, '0')}) - (${s.min})) / (float)(${s.max - s.min || 1})`;
  const P = s.parts;
  if (s.kind === 'gauge') {
    if (scr.kind === 'lcd' || scr.kind === 'matrix') return '// ⚠ une jauge se dessine sur OLED ou TFT\n';
    return `${draw(0, x, y)}\nsprAiguille${scr.kind === 'tft' && s.fullColor ? '16' : ''}(${names[1]}, ${P[1].w}, ${P[1].h}, ${x} + ${Math.floor(P[0].w / 2)}, ${y} + ${P[0].h - 1}, ${frac});\n${show}`;
  }
  if (s.kind === 'bar') {
    if (scr.kind === 'lcd') {
      // two characters: the empty cell and the full one, then a row of them
      const slot = lcdSlot(g, s);
      const n = s.cells ?? 8;
      return `${warn}sprLcdCharge(${names[0]}, 1, ${slot});\nsprLcdCharge(${names[1]}, 1, ${slot + 1});\nlcdEcrire("", ${x}, ${y});\nfor (int k = 0; k < ${n}; k++) lcdSend(k < round(constrain(${frac}, 0, 1) * ${n}) ? ${slot + 1} : ${slot}, 1);\n`;
    }
    return `${draw(0, x, y)}\n${draw(1, x, y, false, `(int)round(constrain(${frac}, 0, 1) * ${P[1].w})`)}\n${show}`;
  }
  const sw = P.map((_, i) => `  case ${i}: ${draw(i, x, y)} break;`).join('\n');
  return `${warn}switch ((int)round(constrain(${frac}, 0, 1) * ${P.length - 1})) {\n${sw}\n}\n${show}`;
};
f['sprite_number'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, scr, names } = r;
  if (scr.kind === 'lcd' || scr.kind === 'matrix') return '// ⚠ les chiffres dessinés se montrent sur OLED ou TFT\n';
  const [x, y] = pos(b, g);
  const tab = 'tab_' + names[0];
  g.definitions.set('sprtab:' + tab, `const uint8_t *const ${tab}[] PROGMEM = {${names.join(', ')}};`);
  g.definitions.set('sprtexte', `// Un texte écrit avec des chiffres dessinés (0-9, le moins et les deux-points)
void sprTexte(const uint8_t *const *tab, int w, int h, String s, int x, int y) {
  for (unsigned int i = 0; i < s.length(); i++) {
    char ch = s[i];
    int k = ch == '-' ? 10 : ch == ':' ? 11 : (ch >= '0' && ch <= '9') ? ch - '0' : -1;
    if (k < 0) continue;
    sprPiece((const uint8_t *)pgm_read_ptr(&tab[k]), w, h, x, y, false, 999);
    x += w + 1;
  }
  sprMontrer();
}`);
  return `sprTexte(${tab}, ${s.parts[0].w}, ${s.parts[0].h}, ${textOf(b, g, 'TEXT')}, ${x}, ${y});\n`;
};
f['sprite_erase'] = (b, g) => {
  const r = sprCheck(b, g);
  if ('err' in r) return r.err!;
  const { s, scr, show } = r;
  const [x, y] = pos(b, g);
  const p = s.parts[0];
  const w = s.kind === 'digits' ? 4 * (p.w + 1) : s.kind === 'bar' && scr.kind === 'lcd' ? 5 * (s.cells ?? 8) : p.w;
  if (scr.kind === 'oled') return `oledRectangle(${x}, ${y}, ${w}, ${p.h}, 2);\n${show}`;
  if (scr.kind === 'tft') return `tftRempli(${x}, ${y}, ${w}, ${p.h}, ${paperOf(state.circuit.parts.find((q) => q.type === 'tft'))});\n`;
  if (scr.kind === 'lcd') return `for (int j = 0; j < ${Math.floor(p.h / 8)}; j++) { lcdEcrire("", ${x}, ${y} + j); for (int i = 0; i < ${Math.ceil(w / 5)}; i++) lcdSend(' ', 1); }\n`;
  return `for (int j = 0; j < ${p.h}; j++) for (int i = 0; i < ${p.w}; i++) matPixel(${scr.mx!.args}, ${x} + i, ${y} + j, 0, 0, 0);\n${show}`;
};
f['sprite_touch'] = (b, g) => {
  const a = state.sprites.find((x) => x.id === b.getFieldValue('A'));
  const c = state.sprites.find((x) => x.id === b.getFieldValue('B'));
  if (!a || !c) return ['false /* ⚠ choisis deux sprites */', Order.ATOMIC];
  const v = (n: string) => g.value(b, n, Order.NONE, '0');
  g.definitions.set('sprtouche', `// Deux rectangles se chevauchent-ils ?
bool sprTouche(int x1, int y1, int w1, int h1, int x2, int y2, int w2, int h2) {
  return x1 < x2 + w2 && x2 < x1 + w1 && y1 < y2 + h2 && y2 < y1 + h1;
}`);
  return [`sprTouche(${v('X1')}, ${v('Y1')}, ${a.parts[0].w}, ${a.parts[0].h}, ${v('X2')}, ${v('Y2')}, ${c.parts[0].w}, ${c.parts[0].h})`, Order.ATOMIC];
};

/* ---- Motifs, dégradés et fonds animés dessinés par le programme ---- */
const PAT_IDS = ['bayer', 'dots', 'random', 'checker', 'hlines', 'vlines', 'hatch', 'cross', 'bricks'];
const GRAD_IDS = ['none', 'h', 'v', 'd', 'radial'];
function useMotifs(g: Gen) {
  g.definitions.set('motifs', `// Motifs (0 trame fine, 1 points, 2 hasard, 3 damier, 4 lignes, 5 colonnes, 6 hachures, 7 quadrillage, 8 briques)
// et dégradés (0 aucun, 1 →, 2 ↓, 3 ↘, 4 rond) : pour chaque point, faut-il mettre la couleur ?
const uint8_t MOTIF_BAYER[16] PROGMEM = {0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5};
float motifHasard(int x, int y) {
  uint32_t h = (uint32_t)x * 374761393UL + (uint32_t)y * 668265263UL;
  h = (h ^ (h >> 13)) * 1274126177UL;
  return (h ^ (h >> 16)) / 4294967296.0;
}
bool motifPoint(uint8_t k, int x, int y, float d) {
  if (d <= 0) return false;
  if (d >= 1) return true;
  int pas = max(2, (int)round(2 + (1 - d) * 6));
  int trait = max(1, (int)round(d * pas));
  switch (k) {
    case 0: return pgm_read_byte(&MOTIF_BAYER[(y & 3) * 4 + (x & 3)]) / 16.0 < d;
    case 1: { float cx = (x % 4) - 1.5, cy = (y % 4) - 1.5; return sqrt(cx * cx + cy * cy) < d * 3; }
    case 2: return motifHasard(x, y) < d;
    case 3: { int c = max(1, (int)round(d * 4)); return ((x / c + y / c) & 1) == 0; }
    case 4: return y % pas < trait;
    case 5: return x % pas < trait;
    case 6: return (x + y) % pas < trait;
    case 7: return x % pas == 0 || y % pas == 0 || (d > 0.6 && (x + y) % 2 == 0);
    default: return y % 4 == 0 || (x + ((y / 4) & 1) * 4) % 8 == 0 || motifHasard(x, y) < d * 0.3;
  }
}
float degradePos(uint8_t g, int x, int y, int l, int h) {
  float fx = l > 1 ? x / (float)(l - 1) : 0, fy = h > 1 ? y / (float)(h - 1) : 0;
  if (g == 1) return fx;
  if (g == 2) return fy;
  if (g == 3) return (fx + fy) / 2;
  return min(1.0, sqrt((fx - 0.5) * (fx - 0.5) + (fy - 0.5) * (fy - 0.5)) / 0.7071);
}`);
}
const patArgs = (b: Blockly.Block, g: Gen) => {
  const p = Math.max(0, PAT_IDS.indexOf(b.getFieldValue('PAT')));
  const gr = Math.max(0, GRAD_IDS.indexOf(b.getFieldValue('GRAD')));
  return { p, gr, d: `(${g.value(b, 'DENS', Order.NONE, '50')}) / 100.0` };
};
f['comp_oled_pattern'] = (b, g) => {
  if (!comp(b, 'oleds')) return notWired(b);
  useOled(g, oledRowsOf(b));
  useOledTampon(g);
  useMotifs(g);
  g.definitions.set('oledmotif', `// Une zone remplie d'un motif ou d'un dégradé (rond : seulement dans le cercle inscrit)
void oledMotif(int x, int y, int l, int h, bool rond, uint8_t motif, uint8_t degrade, float densite) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++) {
      if (rond) { float dx = (i - (l - 1) / 2.0) / (l / 2.0), dy = (j - (h - 1) / 2.0) / (h / 2.0); if (dx * dx + dy * dy > 1) continue; }
      oledPixel(x + i, y + j, motifPoint(motif, i, j, degrade ? degradePos(degrade, i, j, l, h) : densite));
    }
  oledMontrer();
}`);
  const { p, gr, d } = patArgs(b, g);
  return `oledMotif(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'W', Order.NONE, '64')}, ${g.value(b, 'H', Order.NONE, '32')}, ${b.getFieldValue('SHAPE') === 'circle'}, ${p}, ${gr}, ${d});\n`;
};
f['comp_tft_pattern'] = (b, g) => {
  if (!useTft(b, g)) return notWired(b);
  useMotifs(g);
  g.definitions.set('tftmotif', `// Une zone remplie d'un motif : couleur sur les points du motif, fond ailleurs (rond : dans le cercle inscrit)
void tftMotif(int x, int y, int l, int h, bool rond, uint8_t motif, uint8_t degrade, float densite, uint16_t c, uint16_t fond) {
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++) {
      if (rond) { float dx = (i - (l - 1) / 2.0) / (l / 2.0), dy = (j - (h - 1) / 2.0) / (h / 2.0); if (dx * dx + dy * dy > 1) continue; }
      tftPixel(x + i, y + j, motifPoint(motif, i, j, degrade ? degradePos(degrade, i, j, l, h) : densite) ? c : fond);
    }
}`);
  const { p, gr, d } = patArgs(b, g);
  return `tftMotif(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'W', Order.NONE, '100')}, ${g.value(b, 'H', Order.NONE, '60')}, ${b.getFieldValue('SHAPE') === 'circle'}, ${p}, ${gr}, ${d}, ${tftCol(b, g, 'COLOR', '0xFFFF')}, ${tftCol(b, g, 'BG', '0x0000')});\n`;
};
f['comp_tft_gradient'] = (b, g) => {
  if (!useTft(b, g)) return notWired(b);
  useMotifs(g);
  g.definitions.set('tftdegrade', `// Un vrai dégradé de couleurs (65 000 couleurs) : chaque point mélange les deux couleurs
uint16_t tftMelange(uint16_t a, uint16_t b, float t) {
  // en int signé : sur l'Arduino, un calcul en uint16_t ne sait pas aller en dessous de zéro
  int r1 = (a >> 11) & 31, v1 = (a >> 5) & 63, b1 = a & 31;
  int r2 = (b >> 11) & 31, v2 = (b >> 5) & 63, b2 = b & 31;
  uint16_t r = r1 + (r2 - r1) * t, v = v1 + (v2 - v1) * t, bl = b1 + (b2 - b1) * t;
  return (r << 11) | (v << 5) | bl;
}
void tftDegrade(int x, int y, int l, int h, bool rond, uint8_t sens, uint16_t c1, uint16_t c2) {
  if (!rond && sens == 1) { for (int i = 0; i < l; i++) tftRempli(x + i, y, 1, h, tftMelange(c1, c2, l > 1 ? i / (float)(l - 1) : 0)); return; }
  if (!rond && sens == 2) { for (int j = 0; j < h; j++) tftRempli(x, y + j, l, 1, tftMelange(c1, c2, h > 1 ? j / (float)(h - 1) : 0)); return; }
  for (int j = 0; j < h; j++)
    for (int i = 0; i < l; i++) {
      if (rond) { float dx = (i - (l - 1) / 2.0) / (l / 2.0), dy = (j - (h - 1) / 2.0) / (h / 2.0); if (dx * dx + dy * dy > 1) continue; }
      tftPixel(x + i, y + j, tftMelange(c1, c2, degradePos(sens, i, j, l, h)));
    }
}`);
  const sens = Math.max(1, GRAD_IDS.indexOf(b.getFieldValue('GRAD')));
  return `tftDegrade(${g.value(b, 'X', Order.NONE, '0')}, ${g.value(b, 'Y', Order.NONE, '0')}, ${g.value(b, 'W', Order.NONE, '240')}, ${g.value(b, 'H', Order.NONE, '320')}, ${b.getFieldValue('SHAPE') === 'circle'}, ${sens}, ${tftCol(b, g, 'COLOR', '0xF800')}, ${tftCol(b, g, 'BG', '0x001F')});\n`;
};
f['comp_scr_bgfx'] = (b, g) => {
  const oled = comp(b, 'oleds');
  const tft = !oled && state.sim?.mods.some((x) => x.id === b.getFieldValue('PART') && x.type === 'tft');
  if (!oled && !tft) return notWired(b);
  if (oled) {
    useOled(g, oledRowsOf(b));
    useOledTampon(g);
  } else useTft(b, g);
  const W = oled ? 128 : 'TFT_L', H = oled ? 'OLED_HAUTEUR' : 'TFT_H';
  const on = oled ? 'oledPixel(px, py, true)' : 'tftPixel(px, py, c)';
  const off = oled ? 'oledPixel(px, py, false)' : 'tftPixel(px, py, 0x0000)';
  g.definitions.set('fonds' + (oled ? 'o' : 't'), `// Fonds animés : 0 étoiles qui défilent, 1 pluie, 2 neige, 3 scintillement
void fondAnime${oled ? 'Oled' : 'Tft'}(int type, unsigned long duree) {
  const int N = 40;
  int x[N], y[N], v[N];
  for (int i = 0; i < N; i++) { x[i] = random(${W}); y[i] = random(${H}); v[i] = random(1, 4); }
  ${oled ? 'memset(oledTampon, 0, 128 * OLED_PAGES);' : 'tftRempli(0, 0, TFT_L, TFT_H, 0x0000);'}
  unsigned long debut = millis();
  while (millis() - debut < duree) {
    for (int i = 0; i < N; i++) {
      int px = x[i], py = y[i];
      ${off};
      if (type == 0) { x[i] -= v[i]; if (x[i] < 0) { x[i] = ${W} - 1; y[i] = random(${H}); } }
      else if (type == 1) { y[i] += v[i] * 2; if (y[i] >= ${H}) { y[i] = 0; x[i] = random(${W}); } }
      else if (type == 2) { y[i] += 1; x[i] += random(-1, 2); if (y[i] >= ${H}) { y[i] = 0; x[i] = random(${W}); } }
      else if (random(8) == 0) { x[i] = random(${W}); y[i] = random(${H}); }
      px = x[i]; py = y[i];
      ${oled ? '' : 'uint16_t c = type == 1 ? 0x5DDF : (v[i] == 3 ? 0xFFFF : 0x8410);\n      '}if (type != 3 || random(3)) { ${on}; }
    }
    ${oled ? 'oledMontrer();\n    ' : ''}delay(30);
  }
}`);
  return `fondAnime${oled ? 'Oled' : 'Tft'}(${Number(b.getFieldValue('FX')) || 0}, ${g.value(b, 'MS', Order.NONE, '3000')});\n`;
};

/* ---- Ready-made effects, on every screen (fx.ts) ---- */
const fxUsed = new WeakMap<Gen, { all: FxUse[]; runs: Map<string, FxUse> }>();
/** The effect of a block, its screen set up; the code of all the effects met so far is written again. */
function useFx(b: Blockly.Block, g: Gen, run: boolean): FxUse | null {
  const part = partOf(String(b.getFieldValue('PART')));
  if (!part) return null;
  let strip: FxUse['strip'];
  if (part.type === 'strip') {
    const m = mod(b);
    if (!m) return null;
    strip = useStrip(b, g, m);
  } else {
    const e = ecrOf(b, g);
    if (!e) return null;
    if (e.kind === 'oled') useOledTampon(g);
  }
  const fx = fxOf(b.getFieldValue('FX'));
  const u: FxUse = { part, fx, dir: fxDir(fx, b.getFieldValue('DIR')), grid: fxGrid(part, String(b.getFieldValue('ZONE')), Number(b.getFieldValue('PX')) || 8), color: String(b.getFieldValue('COLOR') || '255,255,255'), strip };
  let used = fxUsed.get(g);
  if (!used || !g.definitions.has('ecrfx')) fxUsed.set(g, (used = { all: [], runs: new Map() })); // a new program
  used.all.push(u);
  if (run) used.runs.set(b.id, u);
  if (run && screenIndex(g).length > 1) g.prototypes.set('ecran', 'extern uint8_t ecranActuel;\nvoid choisirEcran(uint8_t n);');
  g.definitions.set('ecrfx', fxCode(used.all, [...used.runs.values()], (id) => chooseScreen(g, id)));
  return u;
}
f['comp_fx_run'] = (b, g) => {
  if (g.list('comp_fx_run').length) g.prototypes.set('ecrfx', 'void fxStop();');
  const u = useFx(b, g, true);
  if (!u) return notWired(b);
  event(g, 'fxTous();');
  const top = b.getRootBlock();
  const inLoop = top.type.startsWith('procedures_') || !!top.getInputTargetBlock('LOOP')?.getDescendants(false).includes(b);
  return `fxMontrer(${[...fxUsed.get(g)!.runs.keys()].indexOf(b.id)}, ${g.value(b, 'MS', Order.NONE, String(u.fx.ms))}, ${!inLoop});  // effet « ${u.fx.name} »\n`;
};
f['comp_fx_play'] = (b, g) => {
  const u = useFx(b, g, false);
  if (!u) return notWired(b);
  const name = (n: string) => g.nameDB_!.getDistinctName(n, Blockly.Names.NameType.VARIABLE);
  const start = name('debut'), k = name('etape'), old = name('avant'), step = name('pas'), time = name('duree');
  return `{  // effet « ${u.fx.name} »
  const unsigned long ${step} = max(1, (int)(${g.value(b, 'MS', Order.NONE, String(u.fx.ms))})), ${time} = ${g.value(b, 'TIME', Order.NONE, '3000')};
  int ${old} = -1;
  for (unsigned long ${start} = millis(); millis() - ${start} < ${time}; delay(1)) {
    int ${k} = (millis() - ${start}) / ${step} % ${FX_TURN};
    if (${k} == ${old}) continue;
    ${fxDraw(u, k, old, `fx_${u.fx.id}`, 'true', 6)}
    ${old} = ${k};
  }
  ${fxDraw(u, '0', '-1', '0', 'true', 6)}  // on efface sa place
}
`;
};

/* ---- Unit tests ---- */
f['test_egal'] = (b, g) => {
  g.setups.set('serial', 'Serial.begin(9600);');
  g.definitions.set('tests', `// Tests : chaque ligne du moniteur série commence par TEST OK ou TEST ECHEC
void testerEgal(const char *nom, float obtenu, float attendu) {
  Serial.print(abs(obtenu - attendu) < 0.001 ? "TEST OK " : "TEST ECHEC ");
  Serial.print(nom);
  Serial.print(" : obtenu ");
  Serial.println(obtenu);
}`);
  g.setups.set('test:' + b.id, `testerEgal(${g.quote_(String(b.getFieldValue('NOM') || 'test'))}, ${g.value(b, 'VALUE', Order.NONE, '0')}, ${g.value(b, 'EXPECTED', Order.NONE, '0')});`);
  return '';
};

/* ---- A long text that scrolls while the program goes on; an element shown only when… ---- */
const marquees = (g: Gen) => (g.ws?.getBlocksByType('comp_scr_marquee', false) ?? []).filter((b) => b.isEnabled());
/** After a new page, the texts of the old one must not scroll any more. */
const stopMarquees = (g: Gen) => (marquees(g).length ? 'ecrDefStop();\n' : '') + (g.list('comp_scr_react').length ? 'ecrReaStop();\n' : '') + (framed(g) ? 'ecrMarge = 0;\n' : '') + (g.list('comp_fx_run').some((b) => partOf(String(b.getFieldValue('PART')))?.type !== 'strip') ? 'fxStop();\n' : '');
/** A page with a frame: the whole lines leave a margin for it. */
const framed = (g: Gen) => g.list('comp_scr_title').some((b) => b.getFieldValue('STYLE') === '3' && ['oled', 'tft'].includes(partOf(String(b.getFieldValue('PART')))?.type ?? ''));
f['comp_scr_marquee'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const all = marquees(g), k = Math.max(0, all.findIndex((x) => x.id === b.id));
  const two = screenIndex(g).length > 1;
  g.prototypes.set('ecrdefile', 'void ecrDefStop();');
  g.definitions.set('ecrdefile', `// Textes qui défilent : chacun avance tout seul, même pendant les attentes
struct EcrDefile { String s; uint8_t l; uint16_t ms; uint8_t vu; int pos; };
EcrDefile ecrDef[${Math.max(1, all.length)}];
void ecrDefDessine(EcrDefile &d) {
  int n = ecrLong(d.s), pos = 0;
  if (n > ECR_COL) pos = max(0, (int)((millis() / max((uint16_t)1, d.ms)) % (n + 7)) - 4);  // il s'arrête un peu au début
  if (pos == d.pos) return;
  d.pos = pos;
  String vue = "";
  int c = -1;
  for (uint8_t tour = 0; tour < 2 && c < pos + ECR_COL; tour++) {  // le texte, 3 espaces, puis le texte encore
    for (unsigned int i = 0; i < d.s.length(); i++) {
      if (((uint8_t)d.s[i] & 0xC0) != 0x80) c++;
      if (c >= pos && c < pos + ECR_COL) vue += d.s[i];
    }
    if (n <= ECR_COL) break;
    for (uint8_t i = 0; i < 3; i++) if (++c >= pos && c < pos + ECR_COL) vue += ' ';
  }
  ecrAligne(vue, d.l, 0);
}
void ecrDefile(uint8_t k, String s, int l, int ms) {
  EcrDefile &d = ecrDef[k];
  if (!d.vu || d.l != l || d.s != s) { d.s = s; d.l = l; d.pos = -1; }
  d.ms = ms;
  d.vu = 2;
  ecrDefDessine(d);
}
void ecrDefStop() { for (EcrDefile &d : ecrDef) d.vu = 0; }
void ecrDefTour() { for (EcrDefile &d : ecrDef) if (d.vu && d.vu < 255) d.vu--; }  // un texte que le programme n'écrit plus s'arrête
void ecrDefTout() {
${all.map((x, i) => `  if (ecrDef[${i}].vu) { ${two ? chooseScreen(g, String(x.getFieldValue('PART'))).replace(/ *\/\/.*\n|\n/, ' ') : ''}ecrDefDessine(ecrDef[${i}]); }`).join('\n')}
}`);
  event(g, 'ecrDefTout();');
  // written only once (start, event): it goes on scrolling until the screen is cleared
  const top = b.getRootBlock();
  const inLoop = top.type.startsWith('procedures_') || !!top.getInputTargetBlock('LOOP')?.getDescendants(false).includes(b);
  return `ecrDefile(${k}, ${textOf(b, g, 'TEXT')}, ${g.value(b, 'ROW', Order.NONE, '1')}, ${g.value(b, 'MS', Order.NONE, '300')});\n${inLoop ? '' : `ecrDef[${k}].vu = 255;  // écrit une seule fois : il défile jusqu'à la prochaine page\n`}`;
};
/* ---- Title of a page, value that reacts (screenlook.ts) ---- */
/** The icons the block needs, before the helpers are written. */
function lookHelpers(b: Blockly.Block, g: Gen, icons: number[]) {
  const e = ecrOf(b, g);
  if (!e) return null;
  if (e.kind === 'lcd') icons.filter((i) => i >= 0).forEach((i) => ecrUseIcon(b, g, i));
  if (e.kind === 'oled') useOledTampon(g), g.definitions.set('oledneg', OLED_NEGATIVE);
  if (e.kind === 'tft') g.definitions.set('tfticone', TFT_ICON);
  ecrOf(b, g);
  return e.kind;
}
f['comp_scr_title'] = (b, g) => {
  const ic = String(b.getFieldValue('ICON') ?? '-1'), k = lookHelpers(b, g, [Number(ic)]);
  if (!k) return notWired(b);
  g.definitions.set('ecrtitre' + { lcd: 'Lcd', oled: 'Oled', tft: 'Tft' }[k], TITLE_CODE[k]);
  return (framed(g) ? `ecrMarge = ${k !== 'lcd' && b.getFieldValue('STYLE') === '3' ? 1 : 0};\n` : '') + titleCall(k, textOf(b, g, 'TEXT'), ic, b.getFieldValue('STYLE') || '0', b.getFieldValue('LETTERS') || '0', b.getFieldValue('COLOR') || '0x001F');
};
f['comp_scr_react'] = (b, g) => {
  const ic = (n: string) => Number(b.getFieldValue(n) ?? -1);
  if (!lookHelpers(b, g, [ic('HICON'), ic('LICON')])) return notWired(b);
  const all = g.list('comp_scr_react').filter((x) => ['lcd', 'oled', 'tft'].includes(partOf(String(x.getFieldValue('PART')))?.type ?? '')), k = Math.max(0, all.findIndex((x) => x.id === b.id));
  g.prototypes.set('ecrreagit', 'void ecrReaStop();');
  const two = screenIndex(g).length > 1;
  g.definitions.set('ecrreagit', reactCode(all.map((x) => partOf(String(x.getFieldValue('PART')))!.type as 'lcd'), all.map((x) => (two ? chooseScreen(g, String(x.getFieldValue('PART'))).replace(/ *\/\/.*\n|\n/, ' ') : '')), framed(g)));
  event(g, 'ecrReaTout();');
  const top = b.getRootBlock(), n = (x: string, d: string) => g.value(b, x, Order.NONE, d);
  const inLoop = top.type.startsWith('procedures_') || !!top.getInputTargetBlock('LOOP')?.getDescendants(false).includes(b);
  return `ecrReagir(${k}, ${textOf(b, g, 'LABEL')}, ${n('VALUE', '0')}, ${textOf(b, g, 'UNIT')}, ${n('ROW', '1')}, ${n('HIGH', '30')}, ${ic('HICON')}, ${b.getFieldValue('HFX') || 0}, ${n('LOW', '0')}, ${ic('LICON')}, ${b.getFieldValue('LFX') || 0});\n${inLoop ? '' : `ecrRea[${k}].vu = 255;  // écrit une seule fois : il clignote jusqu'à la prochaine page\n`}`;
};
/** Writes spaces in place of a text. */
function useBlanks(g: Gen) {
  g.definitions.set('ecrmontre', `// Écrit des espaces à la place d'un texte
void ecrBlancs(String s, int c, int l, int taille) {
  String v = "";
  for (int i = ecrLong(s); i > 0; i--) v += ' ';
  ${g.ecrKinds.has('oled') ? `${g.ecrKinds.size > 1 ? 'if (ecrGenre == 1) ' : ''}oledEcrire(v, c, l, taille);${g.ecrKinds.size > 1 ? '\n  else ecrEcrire(v, c, l);' : ''}` : 'ecrEcrire(v, c, l);'}
}`);
}
/** What takes a block away from the screen. */
function eraser(b: Blockly.Block, g: Gen): string {
  const v = (n: string, d = '0') => g.value(b, n, Order.NONE, d), kind = partOf(String(b.getFieldValue('PART') ?? ''))?.type;
  const zone = (x: string, y: string, w: string, h: string) => (kind === 'tft' ? `tftRempli(${x}, ${y}, ${w}, ${h}, ${g.filmBack});\n` : `oledRectangle(${x}, ${y}, ${w}, ${h}, 2);\n`);
  const blank = (size: string) => `ecrBlancs(${textOf(b, g, 'TEXT')}, ${v('COL', '1')}, ${v('ROW', '1')}, ${size});\n`;
  if (b.type === 'comp_scr_symbol') {
    const def = b.workspace.getBlockById(String(b.getFieldValue('SYMBOL'))), o = def && symbolOrigin(def, kind === 'tft' ? tftCell(b)[0] : 6, kind === 'tft' ? tftCell(b)[1] : kind === 'lcd' ? 9 : 8);
    return def ? `symL = ${v('ROW', '1')} - ${o!.row};\nsymC = ${v('COL', '1')} - ${o!.col};\n${chain(def, 'DO').filter((x) => x.isEnabled()).map((x) => eraser(x, g)).join('')}symL = symC = 0;\n` : '';
  }
  if (b.type === 'comp_scr_marquee') return `ecrDef[${Math.max(0, marquees(g).findIndex((x) => x.id === b.id))}].vu = 0;\necrLigneVide(${v('ROW', '1')});\n`;
  if (/^comp_(scr_(align|value|blink|react|title)|lcd_(center|bar|scroll))$/.test(b.type)) return `ecrLigneVide(${v('ROW', '1')});\n`;
  if (/^comp_(lcd_print|scr_text)$/.test(b.type)) return blank('1');
  if (b.type === 'comp_oled_print') return blank(b.getFieldValue('SIZE') || '1');
  if (/^comp_(scr|lcd)_icon$/.test(b.type)) return `ecrEcrire(" ", ${v('COL', '1')}, ${v('ROW', '1')});\n`;
  if (/^comp_(oled_text_xy|tft_text)$/.test(b.type)) {
    const size = b.type === 'comp_tft_text' ? v('SIZE', '2') : b.getFieldValue('SIZE') || '1';
    return zone(v('X'), v('Y'), `ecrLong(${textOf(b, g, 'TEXT')}) * 6 * (${size})`, `8 * (${size})`);
  }
  if (/^comp_(oled|tft)_(rect|bar|graph|pattern|button|gradient)$/.test(b.type)) return zone(v('X'), v('Y'), v('W', '10'), v('H', '10'));
  if (/^comp_(oled|tft)_(circle|gauge)$/.test(b.type)) return zone(`(${v('X')}) - (${v('R', '10')})`, `(${v('Y')}) - (${v('R', '10')})`, `2 * (${v('R', '10')}) + 1`, `2 * (${v('R', '10')}) + 1`);
  if (b.type === 'comp_oled_pixel') return zone(v('X'), v('Y'), '1', '1');
  if (/^comp_(oled|tft)_line$/.test(b.type)) return zone(`min(${v('X1')}, ${v('X2')})`, `min(${v('Y1')}, ${v('Y2')})`, `abs((${v('X2')}) - (${v('X1')})) + 1`, `abs((${v('Y2')}) - (${v('Y1')})) + 1`);
  return '';
}
f['comp_scr_show'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const inside = chain(b, 'DO'), id = String(b.getFieldValue('PART')), fx = b.getFieldValue('FX') || '0';
  const erase = inside.filter((x) => x.isEnabled() && String(x.getFieldValue('PART') ?? '') === id).map((x) => eraser(x, g)).join('');
  const draw = g.statementToCode(b, 'DO');
  if (/oledRectangle/.test(erase)) oledDraw(b, g, '');
  ecrOf(b, g);
  useBlanks(g);
  const cond = g.value(b, 'COND', Order.NONE, 'true');
  const show = b.getFieldValue('MODE') === 'blink' ? `!(${cond}) || (millis() / 400) % 2 == 0` : cond;
  const lines = (c: string, d: number) => g.prefixLines(c, g.INDENT.repeat(d)).replace(/[ \t]+$/, '');
  let arrive = '';
  if (fx === '1') arrive = `    if (!montre) for (uint8_t i = 0; i < 3; i++) {  // il arrive en clignotant\n${lines(draw, 2)}      delay(120);\n${lines(erase, 3)}      delay(120);\n    }\n`;
  const first = inside[0];
  if (fx === '2' && first && (/^comp_(lcd_print|scr_text|scr_align|lcd_center)$/.test(first.type) || (first.type === 'comp_oled_print' && first.getFieldValue('SIZE') !== '2'))) {
    g.definitions.set('ecrlettres', `// Un texte qui arrive lettre à lettre (c = 0 : placé selon mode, 0 à gauche, 1 au centre, 2 à droite)
void ecrLettres(String s, int c, int l, int mode) {
  int n = min(ecrLong(s), (int)ECR_COL);
  if (c == 0) c = mode == 0 ? 1 : mode == 1 ? (ECR_COL - n) / 2 + 1 : ECR_COL - n + 1;
  for (unsigned int i = 1; i <= s.length(); i++) {
    if (i < s.length() && ((uint8_t)s[i] & 0xC0) == 0x80) continue;
    ecrEcrire(s.substring(0, i), c, l);
    delay(60);
  }
}`);
    const col = first.getInput('COL') ? g.value(first, 'COL', Order.NONE, '1') : '0';
    arrive = `    if (!montre) ecrLettres(${textOf(first, g, 'TEXT')}, ${col}, ${g.value(first, 'ROW', Order.NONE, '1')}, ${first.type === 'comp_lcd_center' ? 1 : first.getField('ALIGN') ? ecrAlign(first) : 0});\n`;
  }
  return `{
  static bool montre = false;
  if (${show}) {
${arrive}${lines(draw, 1)}    montre = true;
  } else if (montre) {
${lines(erase, 2)}    montre = false;
  }
}
`;
};

/* ---- Animated scenes and symbols (film.ts) ---- */
function useFilm(g: Gen) {
  g.definitions.set('film', `// Scène animée : le temps passé (en ms), et la valeur d'un réglage à ce moment-là
unsigned long filmT = 0;
int filmVal(const int16_t *cles, uint8_t nb, bool doux) {  // cles : temps (en 1/100 s), valeur, temps, valeur…
  int t = filmT / 10;
  int avantT = pgm_read_word(cles), avantV = (int16_t)pgm_read_word(cles + 1);
  if (t <= avantT) return avantV;
  for (uint8_t i = 1; i < nb; i++) {
    int t2 = pgm_read_word(cles + 2 * i), v2 = (int16_t)pgm_read_word(cles + 2 * i + 1);
    if (t < t2) {
      float f = (float)(t - avantT) / (t2 - avantT);
      if (doux) f = f * f * (3 - 2 * f);
      return round(avantV + (v2 - avantV) * f);
    }
    avantT = t2;
    avantV = v2;
  }
  return avantV;
}
bool filmVu(const int16_t *cles, uint8_t nb) {  // cles : de, à, de, à…
  int t = filmT / 10;
  for (uint8_t i = 0; i < nb; i++) if (t >= (int)pgm_read_word(cles + 2 * i) && t < (int)pgm_read_word(cles + 2 * i + 1)) return true;
  return false;
}`);
}
/** A table of key frames in flash memory; the same one twice is written once. */
function filmTable(g: Gen, nums: number[]): string {
  const id = 'filmcle:' + nums.join();
  if (!g.definitions.has(id)) {
    const n_ = [...g.definitions.keys()].filter((k) => k.startsWith('filmcle:')).length + 1;
    g.definitions.set(id, `const int16_t FILM_CLES_${n_}[] PROGMEM = {${nums.join(', ')}};`);
  }
  return /FILM_CLES_\d+/.exec(g.definitions.get(id)!)![0];
}
const short16 = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v)));
f['film_val'] = (b, g) => {
  const k = parseKeys(b.getFieldValue('KEYS'));
  if (k.length < 2) return [String(k[0]?.[1] ?? 0), Order.ATOMIC];
  useFilm(g);
  return [`filmVal(${filmTable(g, k.flatMap(([t, v]) => [short16(t / 10), short16(v)]))}, ${k.length}, ${b.getFieldValue('EASE') !== '0'})`, Order.ATOMIC];
};
f['film_on'] = (b, g) => {
  const end = Number(filmOf(b)?.getFieldValue('MS') ?? 1e9), k = parseSpans(b.getFieldValue('KEYS'));
  if (!k.length) return ['false', Order.ATOMIC];
  useFilm(g);
  const c = `filmVu(${filmTable(g, k.flatMap(([a, z]) => [short16(a / 10), z >= end ? 32767 : short16(z / 10)]))}, ${k.length})`;
  return b.getFieldValue('MODE') === 'blink' ? [`(${c} && (filmT / 250) % 2 == 0)`, Order.ATOMIC] : [c, Order.ATOMIC];
};
f['comp_scr_film'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  useFilm(g);
  const I = g.INDENT, ms = Math.max(100, Number(b.getFieldValue('MS')) || 3000), once = b.getFieldValue('MODE') === 'once', id = String(b.getFieldValue('PART'));
  let body = g.statementToCode(b, 'DO'), before = '';
  if (!body.trim()) return '';
  const own = (x: Blockly.Block | null, out: Blockly.Block[] = []): Blockly.Block[] => {
    for (; x; x = x.getNextBlock()) if (x.isEnabled()) out.push(x), x.inputList.forEach((i) => i.type === Blockly.inputs.inputTypes.STATEMENT && own(i.connection!.targetBlock(), out));
    return out;
  };
  const all = own(b.getInputTargetBlock('DO')), clear = all.find((x) => /_clear$/.test(x.type));
  const page = /(?<![A-Za-z])(lcd|oled|tft)DebutPage\(/.test(body);
  let first = '';
  if (!page) { // no picture kept in memory: only what moves is wiped, then everything is written again
    if (clear) {
      const [c] = [g.blockToCode(clear, true) as string], line = c.split('\n').find((l) => /Effacer|Rempli/.test(l)) ?? '';
      if (line) (body = body.replace(line, `if (filmDebut) ${line}`)), (first = once ? 'bool filmDebut = true;' : 'bool filmDebut = false;');
    }
    if (clear?.type === 'comp_tft_clear') g.filmBack = tftCol(clear, g, 'COLOR', '0');
    const wipes: string[] = [];
    for (const x of all) {
      if (String(x.getFieldValue('PART') ?? '') !== id) continue;
      const vals = x.getDescendants(false).filter((y) => y.type === 'film_val' && y.isEnabled()).filter((y) => { let p: Blockly.Block | null = y.getParent(); while (p?.outputConnection) p = p.getParent(); return p === x; });
      const erase = vals.length ? eraser(x, g) : '';
      if (!erase) continue;
      const sum = vals.map((y, i) => `${(g.blockToCode(y) as unknown as Val)[0]}${i ? ' * ' + (31 * i) + 'L' : ''}`).join(' + ');
      wipes.push(`{\n${I}filmT = filmAvant;\n${I}long ici = ${sum};\n${I}filmT = filmLa;\n${I}if (ici != ${sum}) {\n${I}${I}filmT = filmAvant;\n${g.prefixLines(erase, I + I)}${I}${I}filmT = filmLa;\n${I}}\n}\n`);
    }
    if (wipes.length) before = `unsigned long filmLa = filmT;\n${wipes.join('')}filmAvant = filmLa;\n`;
    if (/oledRectangle/.test(before)) oledDraw(b, g, '');
    g.filmBack = '0x0000';
    ecrOf(b, g);
    if (/ecrBlancs/.test(before)) useBlanks(g);
  }
  const past = before ? 'filmAvant = 0' : '';
  if (once) return `{  // scène animée : ${ms / 1000} s
${I}unsigned long filmDepuis = millis()${past ? ', ' + past : ''};
${first ? I + first + '\n' : ''}${I}bool filmFini = false;
${I}while (!filmFini) {
${I}${I}filmT = min(millis() - filmDepuis, ${ms}UL);
${I}${I}filmFini = filmT >= ${ms}UL;
${g.prefixLines(before, I + I)}${g.prefixLines(body, I)}${first ? `${I}${I}filmDebut = false;\n` : ''}${I}${I}delay(1);
${I}}
}
`;
  return `{  // scène animée : elle recommence toutes les ${ms / 1000} s
${I}static unsigned long filmDepuis = 0, filmVuA = 0${past ? ', ' + past : ''};
${first ? I + first + '\n' : ''}${I}if (filmVuA == 0 || (long)(millis() - filmVuA) > 2000) {  // elle (re)commence du début
${I}${I}filmDepuis = millis();
${first ? `${I}${I}filmDebut = true;\n` : ''}${I}}
${I}filmVuA = millis() | 1;
${I}filmT = (millis() - filmDepuis) % ${ms}UL;
${g.prefixLines(before, I)}${body}}
`;
};
f['ecran_symbole'] = (b, g) => {
  g.definitions.set('symboles', '// Les symboles : décalage en colonnes et en lignes pendant leur dessin\nint symC = 0, symL = 0;');
  if (!b.workspace.getBlocksByType('comp_scr_symbol', false).some((x) => x.getFieldValue('SYMBOL') === b.id && x.isEnabled())) return null;
  const inside_ = chain(b, 'DO').find((x) => partOf(String(x.getFieldValue('PART') ?? ''))), kind = partOf(String(inside_?.getFieldValue('PART') ?? ''))?.type;
  const o = symbolOrigin(b, kind === 'tft' ? tftCell(b)[0] : 6, kind === 'tft' ? tftCell(b)[1] : kind === 'lcd' ? 9 : 8), name = symbolName(b, g);
  const body = g.statementToCode(b, 'DO');
  g.prototypes.set(name, `void ${name}(int ligne, int colonne);`);
  g.functions.set(name, `// Symbole « ${String(b.getFieldValue('NAME')).replace(/[\r\n]/g, ' ')} »\nvoid ${name}(int ligne, int colonne) {\n${g.INDENT}symL = ligne - ${o.row};\n${g.INDENT}symC = colonne - ${o.col};\n${body}${g.INDENT}symL = symC = 0;\n}`);
  return null;
};
const symbolName = (def: Blockly.Block, g: Gen) => g.getProcedureName('symbole_' + (String(def.getFieldValue('NAME') ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w]/g, '_') || 'sans_nom') + (def.workspace.getBlocksByType('ecran_symbole', false).filter((x) => x.getFieldValue('NAME') === def.getFieldValue('NAME')).findIndex((x) => x.id === def.id) || ''));
f['comp_scr_symbol'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const def = b.workspace.getBlockById(String(b.getFieldValue('SYMBOL')));
  if (!def || def.type !== 'ecran_symbole') return '// ⚠ ce symbole n’existe plus : choisis-en un autre\n';
  if (symbolOf(b)) return '// ⚠ pas de symbole dans un symbole\n';
  return `${symbolName(def, g)}(${g.valueToCode(b, 'ROW', Order.NONE) || '1'}, ${g.valueToCode(b, 'COL', Order.NONE) || '1'});\n`;
};

/* ---- Messages on top, typing, long texts, journal, QR code (screenplus.ts) ---- */
f['comp_scr_message'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e) return notWired(b);
  if (e.kind === 'oled') useOledTampon(g);
  if (screenIndex(g).length > 1) g.prototypes.set('ecran', 'extern uint8_t ecranActuel;\nvoid choisirEcran(uint8_t n);');
  g.definitions.set('ecrmessage', '');
  event(g, 'msgTour();');
  return `ecrMessage(${textOf(b, g, 'TEXT')}, ${g.value(b, 'SECS', Order.NONE, '2')}, ${b.getFieldValue('BLINK') === '1'});\n`;
};
/** Without a message block, these two have nothing to say. */
const hasMessage = (g: Gen) => g.list('comp_scr_message').length > 0;
f['comp_scr_message_off'] = (_b, g) => (hasMessage(g) ? 'msgFinir();\n' : '');
f['comp_scr_message_on'] = (_b, g) => [hasMessage(g) ? 'msgActif' : 'false', Order.ATOMIC];
const askResult = (b: Blockly.Block, g: Gen, call: string) => `${g.varName(b)} = ${call}${b.getFieldValue('KIND') === 'n' ? '.toFloat()' : ''};\n`;
f['comp_scr_ask'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  g.definitions.set('saisiecommun', ASK_COMMON);
  g.definitions.set('saisie', ASK_BUTTONS);
  const fn = (name: string) => `[]() -> bool { return ${g.value(b, name, Order.NONE, 'false')}; }`;
  return askResult(b, g, `ecrSaisir(${textOf(b, g, 'LABEL')}, '${b.getFieldValue('KIND') || 't'}', ${g.value(b, 'MAX', Order.NONE, '8')}, ${fn('UP')}, ${fn('DOWN')}, ${fn('OK')})`);
};
f['comp_scr_ask_keys'] = (b, g) => {
  const pad = partOf(String(b.getFieldValue('PAD'))), m = state.sim?.mods.find((x) => x.id === pad?.id)?.pins;
  if (!ecrOf(b, g) || !m) return notWired(b);
  g.definitions.set('saisiecommun', ASK_COMMON);
  g.definitions.set('saisieclavier', ASK_KEYS);
  const keys = useKeypad(g, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, pinName(v)])));
  return askResult(b, g, `ecrSaisirClavier(${textOf(b, g, 'LABEL')}, '${b.getFieldValue('KIND') || 'h'}', ${g.value(b, 'MAX', Order.NONE, '4')}, []() -> char { return ${keys}; })`);
};
f['comp_scr_read'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  g.definitions.set('ecrcoupe', CUT);
  g.definitions.set('ecrlire', '');
  const k = Math.max(0, g.list('comp_scr_read').findIndex((x) => x.id === b.id));
  return `ecrLire(${k}, ${textOf(b, g, 'TEXT')}, ${g.value(b, 'FROM', Order.NONE, '1')}, ${g.value(b, 'TO', Order.NONE, '8')}, ${b.getFieldValue('MODE') === 'list' ? "';'" : '0'}, ${g.value(b, 'DOWN', Order.NONE, 'false')}, ${g.value(b, 'UP', Order.NONE, 'false')});\n`;
};
f['comp_scr_log'] = (b, g) => {
  if (!ecrOf(b, g)) return notWired(b);
  const ids = [...new Set(g.list('comp_scr_log').map((x) => String(x.getFieldValue('PART'))))];
  g.definitions.set('ecrcoupe', CUT);
  g.definitions.set('journal', journalCode(Math.max(1, ids.length), Math.min(10, Math.max(...g.ecrKinds.values()))));
  return `ecrJournal(${Math.max(0, ids.indexOf(String(b.getFieldValue('PART'))))}, ${textOf(b, g, 'TEXT')}, ${g.value(b, 'ROW', Order.NONE, '1')});\n`;
};
f['comp_scr_qr'] = (b, g) => {
  const e = ecrOf(b, g);
  if (!e || e.kind === 'lcd') return notWired(b);
  if (e.kind === 'oled') useOledTampon(g);
  g.definitions.set('ecrcoupe', CUT);
  g.definitions.set('qr', qrCode(!g.ecrKinds.has('tft')));
  g.definitions.set('qr' + e.kind, e.kind === 'oled' ? qrOled : qrTft);
  return `${stopMarquees(g)}${e.kind === 'oled' ? 'qrOled' : 'qrTft'}(${textOf(b, g, 'TEXT')}, ${textOf(b, g, 'TITLE')});\n`;
};
f['qr_wifi'] = (b, g) => [`String(${g.quote_(wifiText(b.getFieldValue('SSID') ?? '', b.getFieldValue('PASS') ?? ''))})`, Order.POSTFIX];
f['qr_page'] = (_b, g) => (!onEsp() ? ['String("http://192.168.4.1")', Order.POSTFIX] : (useWifi(g), ['(String("http://") + wifiAdresse())', Order.ATOMIC]));

/* ---- Several screens: each block says on which one it writes ---- */
const screenIndex = (g: Gen) => {
  const kinds = { lcd: state.sim?.lcds ?? [], oled: state.sim?.oleds ?? [], tft: (state.sim?.mods ?? []).filter((m) => m.type === 'tft') };
  const out: { id: string; kind: 'lcd' | 'oled' | 'tft'; n: number }[] = [];
  for (const kind of ['lcd', 'oled', 'tft'] as const) kinds[kind].filter((x) => g.screens.has(x.id)).forEach((x, n) => out.push({ id: x.id, kind, n }));
  return out;
};
/** The line that chooses the screen of a part, or '' when the program has only one. */
function chooseScreen(g: Gen, id: string): string {
  const all = screenIndex(g);
  const k = all.findIndex((x) => x.id === id);
  if (all.length < 2 || k < 0) return '';
  const p = partOf(id);
  return `choisirEcran(${k});${p ? '  // ' + partLabel(state.circuit, p).replace(/[\r\n]/g, ' ') : ''}\n`;
}
function useChoice(g: Gen) {
  const all = screenIndex(g);
  let first = true;
  const lines = all.map((x, k) => {
    const set = [x.kind !== 'tft' && all.filter((y) => y.kind === x.kind).length > 1 && g.definitions.has(x.kind) ? `${x.kind}N = ${x.n};` : '', g.ecrKinds.size > 1 && g.ecrKinds.has(x.kind) ? `ecrGenre = ${ECR_GENRE[x.kind]};` : ''].filter(Boolean).join(' ');
    if (!set) return '';
    const line = `  ${first ? '' : 'else '}if (n == ${k}) { ${set} }`;
    first = false;
    return line;
  });
  return `// Plusieurs écrans : les lignes qui suivent choisirEcran(n) écrivent sur l'écran n
uint8_t ecranActuel = 0;
void choisirEcran(uint8_t n) {
  ecranActuel = n;
${lines.filter(Boolean).join('\n')}
}`;
}
/** The screen of the block around (pages, menus, transitions): it goes on after the blocks inside. */
function outerScreen(b: Blockly.Block): string {
  for (let x = b.getSurroundParent(); x; x = x.getSurroundParent()) {
    const t = partOf(String(x.getFieldValue('PART') ?? ''))?.type;
    if (t === 'lcd' || t === 'oled' || t === 'tft') return String(x.getFieldValue('PART'));
    if (x.type === 'menu_on_page' || x.type === 'menu_on_item') {
      const { app } = menuFind(String(x.getFieldValue(x.type === 'menu_on_page' ? 'SCREEN' : 'ITEM') ?? ''));
      const m = app && b.workspace.getBlocksByType('menu_app', false).find((y) => y.getFieldValue('MENU') === app.id);
      return m ? String(m.getFieldValue('PART')) : '';
    }
  }
  return '';
}
for (const type of Object.keys(f)) {
  const own = f[type];
  f[type] = (b, g) => {
    let code = own(b, g);
    if (typeof code !== 'string' || !code || !b.previousConnection) return code;
    code += g.pageEnds.get(b.id) ?? '';
    const id = String(b.getFieldValue('PART') ?? '');
    const pick = id && chooseScreen(g, id);
    if (!pick) return code;
    const outer = outerScreen(b);
    return pick + code + (outer && outer !== id ? chooseScreen(g, outer) : '');
  };
}
