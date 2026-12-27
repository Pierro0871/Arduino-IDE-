// The French texts of the window, as they are in the source: check.mjs looks for those without English.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const ts = createRequire(path.join(import.meta.dirname, '../../package.json'))('typescript');
const FR = /[éèêàâçùûîôœÉÀ’«»]|\b(le|la|les|un|une|des|du|ce|cette|ton|ta|tes|et|pas|sur|dans|pour|avec|est|sont|aux|par|sans|oui|tout|aucun|aucune|ligne|fichier|carte|annuler|fermer|ouvrir|copier|ajouter|supprimer|erreur|projet|envoi|envoyer|moniteur|taille|couleur|effacer|chercher|remplacer|suivant|choisir|mettre|garder|changer|voir)\b/i;
/** Code, names of files, styles: not for the person. */
const CODE = /[{}]|;\s*(\/\/|$)|^\s*(\/\/|#(?!%)|\[)|::|sans-serif|monospace|hors-ligne|\.(txt|json|zip|ino)$|^-|^disabled |^(la|ré|port|le|du|de)$|^sans les autres|^%1 \/\*|vscode|^%1\/\/|^Français$|^%1 bibliothèque%2$/;
export function texts(files) {
  const out = new Set(), add = (s) => { s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim(); if (/[a-zà-ÿ]{2}/i.test(s.replace(/%\d/g, '')) && FR.test(s) && !CODE.test(s)) { const m = {}; let k = 0; out.add(s.replace(/%\d+/g, (x) => (m[x] ??= '%' + ++k))); } };
  const split = (h) => {
    if (!/<[a-z!/]/i.test(h)) return add(h);
    for (const m of h.matchAll(/(?:title|placeholder|aria-label|data-tip|alt)="([^"]*)"/g)) add(m[1]);
    h.replace(/<(?:[^<>"']|"[^"]*"|'[^']*')*>/g, '\u0000').split('\u0000').forEach(add);
  };
  for (const f of files) {
    const walk = (n) => {
      if (ts.isImportDeclaration(n) || ts.isLiteralTypeNode(n)) return;
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) split(n.text);
      else if (ts.isTemplateExpression(n)) { let k = 0; split(n.head.text + n.templateSpans.map((x) => '%' + ++k + x.literal.text).join('')); }
      ts.forEachChild(n, walk);
    };
    walk(ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true));
  }
  return [...out];
}
