"""Guide PDF : python3 docs/guide/build.py <dossier des captures> → docs/guide/guide.html (puis print.js)."""
import sys, os, html, unicodedata
from PIL import Image
from contenu import CHAPTERS, TUTOS, KEYS, MENUS, VERSION
SRC = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT + '/img', exist_ok=True)
esc = html.escape
REPO = 'https://github.com/Pierro0871/Arduino-IDE-'
made = {}
def img(name, box=None, w=1350):
    """A crop of a capture (box in interface pixels), as a JPEG."""
    key = (name, box, w)
    if key not in made:
        im = Image.open(f'{SRC}/{name}.png').convert('RGB')
        if box: im = im.crop(tuple(int(v * 2) for v in box))
        if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        f = f'img/{name}_{len(made)}.jpg'; im.save(f'{OUT}/{f}', quality=83, optimize=True); made[key] = (f, im.width, im.height)
    return made[key]
def slug(s):
    s = unicodedata.normalize('NFD', s.lower()); return ''.join(c if c.isalnum() and c.isascii() else '-' for c in s if not unicodedata.combining(c)).strip('-')
pages = []  # (id, chapter, bookmark level, title, body)
index = []  # (name, anchor, page)
tuto = {t['id']: t for t in TUTOS}
def chip(t): return f'<a class="chip" href="#tuto-{t}">Tuto {[x["id"] for x in TUTOS].index(t) + 1} : {esc(tuto[t]["title"])}</a>'
def pic(p, cls=''):
    f, w, h = img(*p) if isinstance(p, tuple) else img(p); return f'<img class="{cls}" src="{f}" style="aspect-ratio:{w}/{h}" alt="">'
seen = set()
def item(it, page):
    a = 'f-' + slug(it[0])
    while a in seen: a += '-2'
    seen.add(a); index.append((it[0], a, page))
    return f'<li id="{a}"><b>{esc(it[0])}</b><span>{it[1]}</span></li>'
start = 5  # cover, how to read, contents ×2 come first
n = start; first = {}
for c in CHAPTERS:
    first[c['id']] = n
    for k, p in enumerate(c['pages']):
        pid = f"{c['id']}-{k + 1}"; body = ''.join(item(i, n) for i in p['items'])
        shots = ''.join(pic(s) for s in p.get('pics', []))
        chips = ''.join(chip(t) for t in p.get('tutos', []))
        kind = p.get('kind', 'side')
        pages.append((pid, c['id'], n, p['title'], f'''<div class="fx {kind}"><div class="txt"><h2>{esc(p['title'])}</h2><p class="lede">{p['lede']}</p>{f'<p class="where">Où : {esc(p["where"])}</p>' if p.get('where') else ''}<ul>{body}</ul>{f'<div class="chips">{chips}</div>' if chips else ''}</div><div class="shots">{shots}</div></div>''')); n += 1
first['tutos'] = n
for k, t in enumerate(TUTOS):
    t['page'] = n
    steps = ''.join(f'<li class="st"><div class="fr">{pic(s[0])}</div><p><i>{j + 1}</i><span>{s[1]}</span></p></li>' for j, s in enumerate(t['steps']))
    links = ' '.join(f'<a class="chip alt" href="#f-{slug(x)}">{esc(x)}</a>' for x in t['see'])
    pages.append((f"tuto-{t['id']}", 'tutos', n, f"Tuto {k + 1} : {t['title']}", f'''<div class="tu"><div class="tu-h"><h2>Tuto {k + 1} : {esc(t['title'])}</h2><p class="lede">{t['goal']}</p></div><ol class="steps n{len(t['steps'])}">{steps}</ol><div class="tu-f"><p>{t['end']}</p><div class="chips">{links}</div></div></div>''')); n += 1
first['annexes'] = n
keys = ''.join(f'<tr><td>{"".join(f"<kbd>{esc(x)}</kbd>" for x in k)}</td><td>{esc(v)}</td></tr>' for k, v in KEYS)
half = (len(KEYS) + 1) // 2; rows = keys.split('</tr>')
pages.append(('raccourcis', 'annexes', n, 'Raccourcis clavier', f'<h2>Raccourcis clavier</h2><p class="lede">Dans l’application, la touche ? montre la même liste.</p><div class="two"><table>{"</tr>".join(rows[:half])}</tr></table><table>{"</tr>".join(rows[half:])}</table></div>')); n += 1
anchors = {i[0]: i[1] for i in index}
pages.append(('menus', 'annexes', n, 'Tous les menus', '<h2>Tous les menus</h2><p class="lede">Un nom souligné mène à son explication. Tout est aussi dans Ctrl+K, qui cherche une commande par son nom.</p><div class="menus">' + ''.join(f'<div><h3>{esc(m)}</h3>' + ''.join(f'<p>{f"""<a href="#{anchors[a]}">{esc(x)}</a>""" if a else esc(x)}</p>' for x, a in L) + '</div>' for m, L in MENUS) + '</div>')); n += 1
idx = sorted([(a, b, c) for a, b, c in index] + [(f"Tuto : {t['title']}", 'tuto-' + t['id'], t['page']) for t in TUTOS], key=lambda x: slug(x[0]))
PER = 112
for k in range(0, len(idx), PER):
    part = idx[k:k + PER]; T = 'Index A–Z' + (f' ({k // PER + 1})' if len(idx) > PER else '')
    pages.append((f'index-{k // PER + 1}', 'annexes', n, T, f'<h2>{T}</h2><div class="idx">' + ''.join(f'<a href="#{b}"><span>{esc(a)}</span><em>{c}</em></a>' for a, b, c in part) + '</div>')); n += 1
total = n - 1
NAV = [(c['id'], c['short']) for c in CHAPTERS] + [('tutos', 'Tutos'), ('annexes', 'Index')]
firstid = {c: next(p[0] for p in pages if p[1] == c) for c, _ in NAV}; firstid['annexes'] = 'index-1'
order = ['couverture', 'mode-emploi', 'sommaire', 'sommaire-tutos'] + [p[0] for p in pages]
def wrap(pid, chap, num, body):
    k = order.index(pid); prev = order[k - 1] if k else pid; nxt = order[k + 1] if k + 1 < len(order) else 'couverture'
    nav = ''.join(f'<a href="#{firstid[c]}" class="{"on" if c == chap else ""}">{esc(s)}</a>' for c, s in NAV)
    return f'<section class="pg" id="{pid}"><nav><a class="home {"on" if chap == "som" else ""}" href="#sommaire">Sommaire</a>{nav}</nav><main>{body}</main><footer><a href="#{prev}">‹ Page précédente</a><span>Arduino IDE ++ {VERSION} · {num} / {total}</span><a href="#{nxt}">Page suivante ›</a></footer></section>'
def contents(c):
    return f'<div><h3><a href="#{c["id"]}-1">{esc(c["title"])}</a></h3>' + ''.join(f'<a class="ln" href="#{c["id"]}-{k + 1}"><span>{esc(p["title"])}</span><em>{first[c["id"]] + k}</em></a>' for k, p in enumerate(c['pages'])) + '</div>'
nf = len(index)
H = [f'''<section class="pg cover" id="couverture"><div class="cv"><h1>Arduino IDE ++</h1><p>Le guide complet : {nf} fonctions expliquées, {len(TUTOS)} tutos pas à pas.</p><div class="cvb"><a href="#sommaire">Ouvrir le sommaire</a><a href="#tuto-{TUTOS[0]['id']}">Commencer par un tuto</a><a href="#index-1">Chercher un mot</a></div><small>Version {VERSION}. Tout ce qui est bleu ou encadré se clique.</small></div>{pic(('ui', None, 2000), 'cvi')}</section>''']
H.append(wrap('mode-emploi', 'som', 2, f'''<h2>Se servir de ce guide</h2><p class="lede">C’est un PDF interactif : tu passes d’une page à l’autre en cliquant, comme sur un site.</p><div class="how"><div><h3>La barre du haut</h3><p>Elle est sur toutes les pages. Un clic t’emmène au début d’un chapitre, et « Sommaire » ramène à la liste.</p></div><div><h3>Les boutons « Tuto »</h3><p>Sous une fonction, ils ouvrent le tuto qui s’en sert. Au bas de chaque tuto, d’autres boutons ramènent aux fonctions utilisées.</p></div><div><h3>L’index</h3><p>Tous les noms de A à Z, avec leur page. Tu peux aussi chercher un mot avec Ctrl+F dans ton lecteur de PDF.</p></div><div><h3>Les signets</h3><p>Le volet « Signets » de ton lecteur montre le même plan, toujours visible à côté de la page.</p></div></div><h3 class="quick">Je veux…</h3><div class="quicks">{''.join(f'<a href="#{a}">{esc(t)}</a>' for t, a in [('installer l’extension', 'demarrer-1'), ('allumer ma première LED', 'tuto-led'), ('écrire sur un écran', 'tuto-ecran'), ('faire bouger un écran', 'tuto-anim'), ('piloter ma carte au téléphone', 'tuto-web'), ('envoyer sur ma vraie carte', 'tuto-envoyer'), ('comprendre pourquoi ça ne marche pas', 'tuto-panne'), ('faire un jeu', 'tuto-jeu')])}</div>'''))
H.append(wrap('sommaire', 'som', 3, '<h2>Sommaire</h2><div class="toc">' + ''.join(contents(c) for c in CHAPTERS) + f'<div><h3><a href="#sommaire-tutos">Tutos</a></h3><a class="ln" href="#sommaire-tutos"><span>Les {len(TUTOS)} tutos en images</span><em>4</em></a></div><div><h3><a href="#raccourcis">Annexes</a></h3>' + ''.join(f'<a class="ln" href="#{p[0]}"><span>{esc(p[3])}</span><em>{p[2]}</em></a>' for p in pages if p[1] == 'annexes') + '</div></div>'))
H.append(wrap('sommaire-tutos', 'som', 4, '<h2>Les tutos en images</h2><p class="lede">Chacun tient sur une page. Les images viennent de l’extension elle-même, à chaque étape.</p><div class="cards">' + ''.join(f'<a href="#tuto-{t["id"]}">{pic(t["cover"])}<b>{k + 1}. {esc(t["title"])}</b><span>{esc(t["level"])} · page {t["page"]}</span></a>' for k, t in enumerate(TUTOS)) + '</div>'))
H += [wrap(p[0], p[1], p[2], p[4]) for p in pages]
CSS = open(os.path.dirname(os.path.abspath(__file__)) + '/guide.css').read()
open(f'{OUT}/guide.html', 'w').write((f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>Arduino IDE ++ : le guide complet</title><style>{CSS}</style><body>{"".join(H)}</body></html>').replace('« ', '«\u00a0').replace(' »', '\u00a0»').replace(' :', '\u00a0:').replace(' ?', '\u00a0?').replace(' !', '\u00a0!').replace(' ;', '\u00a0;'))
missing = [a for _, L in MENUS for _, a in L if a and a not in anchors] + [x for t in TUTOS for x in t['see'] if 'f-' + slug(x) not in seen]
print(total, 'pages', nf, 'fonctions', 'manquants', missing)
