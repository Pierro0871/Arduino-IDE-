/* The colours and the letters of the C++ editor: one set for the dark app, one for the light app. */
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';

/** bg '' : the glass of the app stays visible. */
export interface Look { id: string; name: string; dark: boolean; bg: string; fg: string; key: string; type: string; fn: string; str: string; num: string; com: string; vari: string; pre: string; caret: string; sel: string }
const L = (id: string, name: string, dark: boolean, bg: string, fg: string, key: string, type: string, fn: string, str: string, num: string, com: string, vari: string, pre: string, caret: string, sel: string): Look => ({ id, name, dark, bg, fg, key, type, fn, str, num, com, vari, pre, caret, sel });
export const LOOKS: Look[] = [
  L('verre', 'Verre', true, '', '#dfe5ee', '#cf8ff0', '#e8c27a', '#6fb7ff', '#a2d583', '#e3a56e', '#93a1b5', '#f08a92', '#cf8ff0', '#6fb7ff', '#3f76c066'),
  L('nuit', 'Nuit bleue', true, '#0f1a2b', '#d6e2f5', '#82aaff', '#7fdbca', '#c5a5ff', '#ecc48d', '#f78c6c', '#8399ae', '#d6e2f5', '#82aaff', '#80a4ff', '#2a4a7a99'),
  L('foret', 'Forêt', true, '#10201b', '#dcebe0', '#8fd694', '#f2c879', '#6fd3c1', '#d9e27f', '#f0a36b', '#86a394', '#dcebe0', '#f0a36b', '#8fd694', '#2f5f4c99'),
  L('nuit-violette', 'Prune', true, '#241a2e', '#f3ebfa', '#ff8ac6', '#8be0f5', '#a5f08a', '#f4ee94', '#c9a4ff', '#a294b5', '#f3ebfa', '#ff8ac6', '#ff8ac6', '#5a417699'),
  L('ardoise', 'Ardoise chaude', true, '#26241f', '#f3efe4', '#ff7a8a', '#86d9ea', '#b2dd55', '#ecdb7f', '#b99cff', '#a09a88', '#f3efe4', '#ff7a8a', '#f3efe4', '#5c574899'),
  L('contraste', 'Contraste fort', true, '#000000', '#ffffff', '#ffd24a', '#5fe3ff', '#8dff8d', '#ffb0d9', '#ffc08a', '#c4c4c4', '#ffffff', '#ffd24a', '#ffff00', '#1f5fd0'),
  L('verre-clair', 'Verre', false, '', '#17202c', '#8a2094', '#8a5200', '#0b57b8', '#2f6b1a', '#a03c00', '#5b6878', '#17202c', '#8a2094', '#0b57b8', '#8fbef580'),
  L('papier', 'Papier', false, '#fbf6ea', '#3a3228', '#a3390f', '#76600a', '#1d6076', '#4c6a12', '#93326b', '#776c5a', '#3a3228', '#a3390f', '#a3390f', '#e5d3a8'),
  L('arduino', 'Arduino', false, '#ffffff', '#2f3b40', '#5c6d00', '#00747a', '#b34700', '#005c5f', '#7a4200', '#66757a', '#2f3b40', '#5c6d00', '#00747a', '#bfe3e4'),
  L('ciel', 'Ciel', false, '#f2f8ff', '#1c2b3d', '#1a4fd0', '#0d6b78', '#6b32c2', '#94520a', '#b3264c', '#5a6c82', '#1c2b3d', '#b3264c', '#1a4fd0', '#bcd9ff'),
  L('contraste-clair', 'Contraste fort', false, '#ffffff', '#000000', '#7a0080', '#00468f', '#0000c8', '#005a00', '#9a2600', '#454545', '#000000', '#7a0080', '#000000', '#a8d0ff'),
];
export const lookOf = (id: unknown, dark: boolean) => LOOKS.find((x) => x.id === id && x.dark === dark) ?? LOOKS.find((x) => x.dark === dark)!;
/** Letters given with the app (all free, SIL OFL licence), then those of the computer. */
export const FONTS: [string, string, string][] = [
  ['', 'Celle de l’ordinateur', "'Cascadia Code', Consolas, 'DejaVu Sans Mono', monospace"],
  ['jetbrains', 'JetBrains Mono', "'JetBrains Mono', monospace"], ['fira', 'Fira Code', "'Fira Code', monospace"], ['cascadia', 'Cascadia Code', "'Cascadia Code App', monospace"],
  ['source', 'Source Code Pro', "'Source Code Pro', monospace"], ['atkinson', 'Atkinson (très lisible)', "'Atkinson Hyperlegible Mono', monospace"],
];
export interface Style { look: string; font: string; size: number; line: number; joined: boolean }
export function styleOf(s: any, dark: boolean): Style { const n = (v: unknown, a: number, b: number, d: number) => (Number(v) >= a && Number(v) <= b ? Number(v) : d); return { look: lookOf(dark ? s.codeDark : s.codeLight, dark).id, font: String(s.codeFont ?? ''), size: n(s.fontSize, 10, 28, 14), line: n(s.codeLine, 1.2, 2.2, 1.55), joined: !!s.codeJoined }; }
export function dress(st: Style, dark: boolean): Extension {
  const c = lookOf(st.look, dark), font = (FONTS.find((f) => f[0] === st.font) ?? FONTS[0])[2];
  return [
    EditorView.theme({
      '&': { color: c.fg, backgroundColor: c.bg || 'transparent', fontSize: st.size + 'px', height: '100%' },
      '.cm-scroller': { fontFamily: font, lineHeight: String(st.line), fontVariantLigatures: st.joined ? 'normal' : 'none' },
      '.cm-content': { caretColor: c.caret }, '&.cm-focused > .cm-scroller > .cm-cursorLayer .cm-cursor, .cm-cursor': { borderLeftColor: c.caret, borderLeftWidth: '2px', marginLeft: '-1px' },
      '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: c.sel },
      '.cm-gutters': { backgroundColor: c.bg || 'transparent', color: c.com, border: '0' }, '.cm-activeLine': { backgroundColor: c.fg + '0d' }, '.cm-activeLineGutter': { backgroundColor: c.fg + '14', color: c.fg },
      '&.cm-focused .cm-matchingBracket': { backgroundColor: c.fn + '3a', outline: `1px solid ${c.fn}88` }, '&.cm-focused .cm-nonmatchingBracket': { backgroundColor: '#ff5a4a44' }, '.cm-selectionMatch': { backgroundColor: c.fn + '2e' }, '.cm-foldPlaceholder': { backgroundColor: c.fg + '1a', color: c.fg, border: '0', padding: '0 6px' },
    }, { dark }),
    syntaxHighlighting(HighlightStyle.define([
      { tag: [t.keyword, t.controlKeyword, t.modifier, t.operatorKeyword, t.definitionKeyword], color: c.key }, { tag: [t.typeName, t.standard(t.typeName), t.className, t.namespace], color: c.type },
      { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName)), t.labelName], color: c.fn }, { tag: [t.string, t.character, t.special(t.string)], color: c.str }, { tag: [t.number, t.bool, t.null, t.atom], color: c.num },
      { tag: t.comment, color: c.com, fontStyle: 'italic' }, { tag: [t.processingInstruction, t.meta], color: c.pre }, { tag: [t.variableName, t.propertyName], color: c.vari }, { tag: t.escape, color: c.num }, { tag: t.invalid, color: '#ff6b5a' },
    ])),
  ];
}
/** The same colours where code is shown outside the editor. */
export function tint(root: HTMLElement, s: Style, dark: boolean) { const c = lookOf(s.look, dark); for (const [k, v] of Object.entries({ key: c.key, type: c.type, str: c.str, num: c.num, com: c.com })) root.style.setProperty('--k-' + k, v); root.classList.toggle('code-bg', !!c.bg), root.style.setProperty('--k-bg', c.bg || 'transparent'); }
