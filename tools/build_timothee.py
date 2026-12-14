#!/usr/bin/env python3
"""Génère le site TIMOTHÉE STORE (dossier timothee/).

Usage : python3 tools/build_timothee.py
Les textes, prix et modèles se modifient ici, puis on relance le script.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "timothee"

SITE = "https://timotheestore.com"     # domaine définitif
EMAIL = "contact@timotheestore.com"
PREVIEW = False                         # True : Google n'indexe pas encore le site
BRAND = "TIMOTHÉE STORE"
HERO_VIDEO = "assets/video/ouverture.mp4"  # vidéo d'ouverture de la page d'accueil (image fixe : même nom + -poster.webp)
# Accueil, « Comment elle se porte » : 4 photos principales (2 au-dessus, 2 en dessous sur mobile), chacune mène à sa fiche.
# Les autres photos portées vont dans « looks » de chaque produit (section sur sa fiche).
LOOKS = [("assets/img/look-zara-costume.webp", "sacoche-zara"), ("assets/img/lacoste-porte-epaule.webp", "sacoche-lacoste"),
         ("assets/img/tommy-cuir-porte.webp", "sacoche-tommy-hilfiger-cuir"), ("assets/img/ranger-porte.webp", "sacoche-ranger")]
# Originaux (photos, vidéo) rangés dans brand/timothee/<modèle>/ pour plus tard

# Chaque modèle. « model » doit être EXACTEMENT le nom du produit dans l'application (Stock).
PRODUCTS = [
    {"slug": "sacoche-tommy-hilfiger", "model": "Sacoche Tommy Hilfiger", "name": "Tommy Hilfiger", "line": "Toile marine, bandes noires",
     "price": 15000, "img": "assets/img/tommy-hilfiger.webp", "colors": [("Marine", "#1F2A44")],
     "photos": ["assets/video/tommy.mp4", "assets/img/tommy-face.webp", "assets/img/tommy-coffret.webp", "assets/img/tommy-sac-shopping.webp", "assets/img/tommy-etiquette.webp"],
     "pitch": "Le classique qui ne se démode pas. Une toile marine sobre, deux bandes noires et le logo brodé, pour aller du bureau au week-end sans changer de sac.",
     "details": ["Toile marine et bandes noires", "Bandoulière réglable", "Format compact : téléphone, portefeuille, clés, chargeur", "Produit Tommy Hilfiger authentique, livré avec son étiquette"]},
    {"slug": "sacoche-tommy-hilfiger-cuir", "model": "Sacoche Tommy Hilfiger Cuir", "name": "Tommy Hilfiger Cuir", "line": "Cuir noir grainé, format vertical",
     "price": 15000, "img": "assets/img/tommy-cuir.webp", "colors": [("Noir", "#141414")],
     "looks": ["assets/img/tommy-cuir-porte.webp"],
     "pitch": "Un format vertical et compact en cuir noir grainé, le monogramme embossé en haut et les bandes Tommy en bas. Elle tient près du corps et va aussi bien avec une chemise qu'avec une veste.",
     "details": ["Cuir noir grainé", "Monogramme Tommy Hilfiger embossé sur le haut", "Bandes marine, blanc et rouge en bas", "Bandoulière réglable", "Format vertical : téléphone, portefeuille, clés, papiers", "Produit Tommy Hilfiger authentique, livré avec son étiquette"]},
    {"slug": "sacoche-zara", "model": "Sacoche Zara", "name": "Zara", "line": "Rabat noir lisse",
     "price": 15000, "img": "assets/img/zara.webp", "colors": [("Noir", "#141414")],
     "photos": ["assets/video/zara.mp4", "assets/img/zara-face.webp", "assets/img/zara-sac-shopping.webp", "assets/img/zara-interieur.webp"],
     "looks": ["assets/img/look-zara-costume.webp", "assets/img/look-zara-chemise.webp"],
     "pitch": "Une ligne nette, un rabat lisse et rien de plus. Elle se porte avec un costume comme avec un t-shirt.",
     "details": ["Rabat noir à l'aspect cuir lisse", "Large bandoulière réglable", "Se porte à l'épaule ou en travers", "Produit Zara authentique"]},
    {"slug": "sacoche-lacoste", "model": "Sacoche Lacoste", "name": "Lacoste", "line": "Monogramme gris, pochette assortie",
     "price": 15000, "img": "assets/img/lacoste-trois-quarts.webp", "colors": [("Gris", "#6E6E6E")],
     "photos": ["assets/img/lacoste-dos.webp", "assets/img/lacoste.webp", "assets/img/lacoste-interieur.webp"],
     "looks": ["assets/img/lacoste-porte-epaule.webp", "assets/img/lacoste-porte-main.webp"],
     "pitch": "Le monogramme gris se remarque sans crier. Deux boucles sur le devant et une petite pochette ronde assortie pour les écouteurs ou la monnaie.",
     "details": ["Motif monogramme gris", "Deux boucles sur le devant", "Petite pochette ronde assortie", "Produit Lacoste authentique"]},
    {"slug": "sacoche-ranger", "model": "Sacoche Ranger (antivol)", "name": "Ranger", "line": "Antivol, cadenas à code",
     "price": 12500, "img": "assets/img/ranger.webp", "colors": [("Noir", "#141414")],
     "looks": ["assets/img/ranger-porte.webp"],
     "pitch": "Faite pour circuler en ville l'esprit tranquille. Elle se porte en travers du dos et se ferme avec un cadenas à code.",
     "details": ["Fermeture par cadenas à code", "Se porte en travers du dos ou sur la poitrine", "Sangle réglable"]},
    {"slug": "sacoche-milan", "model": "Sacoche Milan", "name": "Milan", "line": "Banane noire épurée",
     "price": 12500, "img": "assets/img/milan.webp", "colors": [("Noir", "#141414")],
     "pitch": "Une banane aux lignes pures, à porter à la taille ou en travers du torse. Légère, discrète, toujours à portée de main.",
     "details": ["Forme banane épurée", "Se porte à la taille ou en travers", "Fermeture éclair", "Légère au quotidien"]},
    # Accessoire : vendu seul (price) ou avec une sacoche (bundle). Le prix avec sacoche est aussi réglé dans l'application.
    {"slug": "portefeuille-lacoste", "model": "Portefeuille Lacoste", "name": "Portefeuille Lacoste", "full": "Portefeuille Lacoste",
     "kind": "accessoire", "bundle": 5000, "line": "Cuir noir embossé, zip doré",
     "price": 8000, "img": "assets/img/portefeuille-lacoste.webp", "colors": [("Noir", "#141414")],
     "photos": ["assets/img/portefeuille-coffret.webp", "assets/img/portefeuille-ouvert.webp", "assets/img/portefeuille-detail.webp"],
     "pitch": "Le monogramme Lacoste embossé dans un cuir noir, une fermeture dorée tout autour. Il range cartes, billets et monnaie, et se glisse dans n'importe quelle sacoche.",
     "details": ["Cuir noir embossé au monogramme Lacoste", "Fermeture éclair dorée sur trois côtés", "Fentes pour cartes, compartiment billets, poche zippée pour la monnaie", "Livré dans sa boîte Lacoste", "Produit Lacoste authentique"]},
]
BAGS = [p for p in PRODUCTS if p.get("kind", "sacoche") == "sacoche"]
ADDON = next(p for p in PRODUCTS if p["slug"] == "portefeuille-lacoste")

ABIDJAN = ["Abobo", "Adjamé", "Anyama", "Attécoubé", "Bingerville", "Cocody", "Koumassi", "Marcory",
           "Plateau", "Port-Bouët", "Songon", "Treichville", "Yopougon"]
TOWNS = sorted(["Aboisso", "Abengourou", "Adzopé", "Agboville", "Bondoukou", "Bouaflé", "Bouaké", "Dabou", "Daloa",
                "Divo", "Ferkessédougou", "Gagnoa", "Grand-Bassam", "Issia", "Jacqueville", "Korhogo", "Man",
                "Odienné", "San-Pédro", "Sassandra", "Séguéla", "Sinfra", "Soubré", "Tiassalé", "Toumodi",
                "Yamoussoukro"])

# Avis clients. N'ajouter que des avis de vrais clients (nom tel que le client l'accepte, ville, mois).
# "model" = slug de la sacoche. Exemple :
# {"model": "sacoche-zara", "name": "Didier K.", "city": "Cocody", "date": "janvier 2026", "stars": 5,
#  "text": "Bon rapport qualité-prix.", "photo": "assets/img/avis/didier.webp"},
REVIEWS = [
    # Avis recueillis auprès d'anciens clients (export Judge.me de février 2026).
    # SKU 240897 = Tommy Hilfiger, SKU 280325 = Zara.
    {"model": "sacoche-tommy-hilfiger", "name": "Eric", "date": "février 2026", "stars": 5, "text": "Le sac est de bonne qualité, c'est propre."},
    {"model": "sacoche-zara", "name": "Jean-Marc", "date": "décembre 2025", "stars": 5, "text": "Très solide. Je l'utilise pour aller faire mes achats à Adjamé et pour mes balades. Je peux y garder mon téléphone et mes papiers sans souci."},
    {"model": "sacoche-tommy-hilfiger", "name": "Moussa", "date": "janvier 2026", "stars": 5, "text": "La sacoche est pratique et légère. Franchement ça va, pour sortir au quartier ou aller au boulot c'est bon."},
    {"model": "sacoche-tommy-hilfiger", "name": "Didier", "date": "janvier 2026", "stars": 5, "text": "Bon rapport qualité-prix. Le design est simple et passe bien. Sacoche propre hein."},
    {"model": "sacoche-tommy-hilfiger", "name": "Serge", "date": "janvier 2026", "stars": 5, "text": "Je l'utilise tous les jours pour le travail. La qualité est là, ça bouge pas."},
    {"model": "sacoche-tommy-hilfiger", "name": "Alain", "date": "janvier 2026", "stars": 4, "text": "Sacoche chic. Même pour aller à un rendez-vous, ça passe bien. La bandoulière est confortable."},
    {"model": "sacoche-tommy-hilfiger", "name": "Ibrahim", "date": "janvier 2026", "stars": 4, "text": "Le produit est correct, rien à dire là-dessus. Par contre la livraison a pris un peu de temps. On peut gérer."},
    {"model": "sacoche-zara", "name": "Adama", "date": "janvier 2026", "stars": 5, "text": "J'aime bien. C'est pas trop grand, pas trop petit. Pour le prix, c'est doux."},
    {"model": "sacoche-zara", "name": "Sarah", "date": "janvier 2026", "stars": 5, "text": "Il est trop bien. Je l'ai acheté récemment pour mon chéri. Il l'a adoré."},
]

# Photos envoyées par les clients, par sacoche (originaux dans brand/timothee/avis/).
# Retirées du site à la demande (présentation pas jolie). Pour les remettre :
# {"sacoche-tommy-hilfiger": [f"assets/img/avis/tommy-{i}.webp" for i in range(1, 6)], ...}
REVIEW_PHOTOS = {}

FAQ = [
    ("Les sacoches sont-elles authentiques ?", "Oui. Les modèles de marque sont des produits originaux, livrés avec leur étiquette. Vous les vérifiez à la livraison, avant de payer."),
    ("Comment je paie ?", "À la livraison, en espèces ou par mobile money (Wave, Orange Money, MTN, Moov). Aucun acompte n'est demandé."),
    ("En combien de temps suis-je livré ?", "En 24 h à Abidjan, livraison offerte. Pour l'intérieur du pays, l'expédition coûte 1 000 FCFA et notre conseiller vous donne le délai au moment de confirmer."),
    ("Et si la sacoche ne me convient pas ?", "Vous la regardez avant de payer. Si elle a un défaut ou si ce n'est pas le bon modèle, nous l'échangeons sans frais dans les 7 jours."),
]


def fcfa(n):
    return f"{n:,}".replace(",", " ") + " FCFA"


ICONS = """<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-bag" viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
<symbol id="i-truck" viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></symbol>
<symbol id="i-cash" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="12" cy="12" r="2.5"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
<symbol id="i-box" viewBox="0 0 24 24"><path d="M5 9h14v11H5zM4 6h16v3H4zM12 6v14"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M5 5h14v10H10l-4 4v-4H5z"/></symbol>
<symbol id="i-swap" viewBox="0 0 24 24"><path d="M4 9h14l-3-3M20 15H6l3 3"/></symbol>
</svg>"""


def ic(name, cls="i"):
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"/></svg>'


def page(fname, title, desc, body, active="", sheet=False):
    url = SITE + "/" + ("" if fname == "index.html" else fname.replace(".html", ""))
    robots = '<meta name="robots" content="noindex">\n' if PREVIEW or fname == "404.html" else ""
    links = [("./#selection", "La sélection"), ("./#avis", "Avis"), ("./#questions", "Questions")]
    html = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE}/{PRODUCTS[0]['img']}">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body{' class="is-sheet"' if sheet else ''}>
{ICONS}
<a class="sr" href="#main">Aller au contenu</a>
{f'<header class="sheet-bar"><b>Votre commande</b><a class="icon-btn" href="./" data-back aria-label="Fermer">{ic("x")}</a></header>' if sheet else ''}<header class="nav"><div class="wrap nav__in">
  <a class="logo" href="./">{BRAND}</a>
  <nav class="nav__links" aria-label="Menu principal">{"".join(f'<a href="{h}">{t}</a>' for h, t in links)}</nav>
  <div class="nav__act">
    <button class="icon-btn" type="button" data-cart aria-label="Ouvrir le panier">{ic("bag")}<span class="count">0</span></button>
    <button class="icon-btn menu-btn" type="button" data-menu aria-expanded="false" aria-label="Ouvrir le menu">{ic("menu")}</button>
  </div>
</div></header>
<div class="menu" aria-label="Menu">
  <div class="menu__top"><a class="logo" href="./">{BRAND}</a><button class="icon-btn" type="button" data-menu aria-label="Fermer le menu">{ic("x")}</button></div>
  <nav>{"".join(f'<a href="{h}">{t}</a>' for h, t in links)}<a href="commander">Mon panier</a></nav>
  <div class="menu__foot">Une question : <a href="#" data-wa="Bonjour TIMOTHÉE STORE, j'ai une question">WhatsApp</a></div>
</div>
<main id="main">
{body}
</main>
<footer class="foot"><div class="wrap">
  <a class="logo" href="./">{BRAND}</a>
  <div class="foot__grid">
    <p style="margin:0;max-width:26em">Sacoches pour homme, choisies une à une à Abidjan.</p>
    <div><h4>Boutique</h4>{"".join(f'<a href="{p["slug"]}">{p["name"]}</a>' for p in PRODUCTS)}</div>
    <div><h4>Aide</h4><a href="./#questions">Questions fréquentes</a><a href="mentions-legales">Mentions et conditions</a></div>
    <div><h4>Contact</h4><a href="#" data-wa="Bonjour TIMOTHÉE STORE">WhatsApp</a><a href="mailto:{EMAIL}">{EMAIL}</a><span style="display:block;padding:4px 0">Abidjan, Côte d'Ivoire</span></div>
  </div>
  <div class="foot__base">{BRAND}, une marque BOLOU and CO</div>
</div></footer>
<div class="veil"></div>
<aside class="cart" aria-hidden="true" aria-label="Panier">
  <div class="cart__head"><b>Panier</b><button class="icon-btn" type="button" data-close aria-label="Fermer le panier">{ic("x")}</button></div>
  <div class="cart__body"></div>
  <div class="cart__foot" hidden>
    <div class="total"><span>Total</span><span class="cart__total"></span></div>
    <p class="cart__note">Livraison offerte à Abidjan. Vous payez à la réception.</p>
    <a class="btn btn--block" href="commander">Commander</a>
    <button class="btn btn--ghost btn--block" type="button" data-close>Continuer mes achats</button>
  </div>
</aside>
<script src="assets/js/config.js"></script>
<script src="assets/js/catalogue.js"></script>
<script src="assets/js/main.js"></script>
</body>
</html>
"""
    (OUT / fname).write_text(html, encoding="utf-8")




# Atouts affichés en bandeau (accueil) : icône, titre, texte
ATOUTS = [("truck", "Livraison offerte", "En 24 h à Abidjan. 1 000 FCFA pour le reste du pays."),
          ("box", "Emballage d'origine", "Les sacoches de marque arrivent avec leur étiquette, dans le sac de la marque."),
          ("chat", "Service client", 'Sur <a href="#" data-wa="Bonjour TIMOTHÉE STORE, j\'ai une question">WhatsApp</a> ou <a href="mailto:{EMAIL}">par e-mail</a>, on vous répond vite.'),
          ("cash", "Payé à la réception", "En espèces ou mobile money, une fois la sacoche en main.")]


def atouts_html():
    return '<div class="atouts">' + "".join(f'<div class="atout rv">{ic(i)}<h3>{t}</h3><p>{d.replace("{EMAIL}", EMAIL)}</p></div>' for i, t, d in ATOUTS) + "</div>"


def faq_html():
    return "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in FAQ)


# ============================ Accueil ============================
index_list = "".join(f"""<a href="{p['slug']}"><img src="{p['img']}" alt="" loading="lazy" width="110" height="110"><span><b>{p['name']}</b><small>{p['line']}</small></span><span class="index__p">{fcfa(p['price'])}</span></a>""" for i, p in enumerate(BAGS))
addon_home = f"""<a class="addon-card rv" href="{ADDON['slug']}"><img src="{ADDON['img']}" alt="" loading="lazy" width="96" height="96">
<span><small>Avec votre sacoche</small><b>{ADDON['name']}</b><span>{fcfa(ADDON['price'])}, ou {fcfa(ADDON['bundle'])} avec une sacoche</span></span></a>"""
NAMES = {p["slug"]: p["name"] for p in PRODUCTS}


def stars(n):
    return f'<span class="stars" aria-label="{n} sur 5">' + "".join(f'<i class="{"on" if k < n else ""}"></i>' for k in range(5)) + "</span>"


def reviews_html(items, title, wa_msg, photos=()):
    """Bloc avis : la liste des avis, ou une invitation à donner le sien s'il n'y en a pas encore."""
    if items:
        avg = sum(r["stars"] for r in items) / len(items)
        cards = "".join(f"""<figure class="review rv">{stars(r['stars'])}<blockquote>{r['text']}</blockquote>
<figcaption><b>{r['name']}</b>{', ' + r['city'] if r.get('city') else ''}<span>Sacoche {NAMES[r['model']]}, {r.get('date', '')}</span></figcaption>{f'<img src="{r["photo"]}" alt="Photo envoyée par {r["name"]}" loading="lazy">' if r.get('photo') else ''}</figure>""" for r in items)
        head = f'<p class="reviews__avg">{stars(round(avg))}<b>{avg:.1f}</b> sur 5, {len(items)} avis</p>'
    else:
        cards, head = "", '<p class="reviews__empty">Pas encore d\'avis publié ici. Vous avez acheté chez nous ? Dites-nous ce que vous en pensez.</p>'
    return f"""<section class="section" id="avis"><div class="wrap">
<div class="section__head"><h2 class="h2 rv">{title}</h2></div>
{head}<div class="reviews">{cards}</div>
{f'<p class="reviews__ph-t">Photos envoyées par nos clients</p><div class="reviews__ph">' + "".join(f'<img src="{u}" alt="Photo client" loading="lazy" width="120" height="120">' for u in photos) + '</div>' if photos else ''}
<p style="margin-top:24px"><a class="link" href="#" data-wa="{wa_msg}">Donner mon avis sur WhatsApp</a></p></div></section>"""
looks = f"""<section class="section"><div class="wrap"><div class="section__head"><h2 class="h2 rv">Comment elle se porte</h2></div>
<div class="looks">{"".join(f'<a class="rv" href="{slug}"><img src="{src}" alt="Sacoche {NAMES[slug]} portée" loading="lazy"><span>{NAMES[slug]}</span></a>' for src, slug in LOOKS)}</div></div></section>""" if LOOKS else ""

home = f"""
<section class="opening">
  <video autoplay muted loop playsinline poster="{HERO_VIDEO[:-4]}-poster.webp" src="{HERO_VIDEO}"></video>
  <div class="opening__cap"><div class="wrap">
    <h1 class="opening__title">Sacoches homme<br>de marque</h1>
    <p>Livrées à Abidjan en 24 h, payées à la réception</p>
    <a class="btn btn--light" href="#selection">Voir la sélection</a>
  </div></div>
</section>
<section class="section" id="selection"><div class="wrap">
  <div class="section__head"><h2 class="h2 rv">Choisissez la vôtre</h2></div>
  <div class="index rv">{index_list}</div>
  {addon_home}
</div></section>
<section class="section section--stone section--tight"><div class="wrap">{atouts_html()}</div></section>
{looks}
<section class="section"><div class="wrap"><div class="section__head"><h2 class="h2 rv">Comme en boutique</h2></div>
<p class="lead rv" style="margin:-18px 0 26px">Votre sacoche arrive dans le sac de la marque, avec son étiquette. Vous l'ouvrez devant le livreur et vous payez seulement si elle vous plaît.</p>
<div class="pack"><figure class="rv"><img src="assets/img/emballage-livraison.webp" alt="Un livreur remet une commande dans un sac Zara" loading="lazy" width="1200" height="687"></figure>
<figure class="rv"><img src="assets/img/look-tommy-boutique.webp" alt="Sacoche Tommy Hilfiger avec son sac et son papier de soie d'origine" loading="lazy"></figure></div></div></section>
{reviews_html(REVIEWS, "Ce qu'en disent nos clients", wa_msg="Bonjour TIMOTHÉE STORE, je veux donner mon avis sur ma sacoche")}
<section class="section" id="questions"><div class="wrap" style="max-width:860px">
  <h2 class="h2 rv" style="margin-bottom:22px">Avant de commander</h2>
  <div class="faq rv">{faq_html()}</div>
  <p style="margin-top:30px"><a class="link" href="#" data-wa="Bonjour TIMOTHÉE STORE, j'ai une question">Poser une autre question sur WhatsApp</a></p>
</div></section>
"""
OUT.mkdir(exist_ok=True)
page("index.html", f"{BRAND} | Sacoches homme authentiques à Abidjan",
     "Sacoches homme de marque, authentiques. Livraison en 24 h à Abidjan, paiement à la réception.", home)

# ============================ Fiches produit ============================
for p in PRODUCTS:
    others = [o for o in BAGS if o["slug"] != p["slug"]]
    full = p.get("full", "Sacoche " + p["name"])
    is_bag = p.get("kind", "sacoche") == "sacoche"
    shots = [p["img"]] + p.get("photos", [])
    def shot(k, s):
        if s.endswith(".mp4"):  # vidéo : lancée quand elle est visible, sans le son
            return f'<figure><video class="cover" muted loop playsinline preload="none" poster="{s[:-4]}-poster.webp" data-src="{s}"></video></figure>'
        cls = "" if k == 0 else ' class="cover" loading="lazy"'
        return f'<figure><img src="{s}" alt="{full}" width="600" height="600"{cls}></figure>'
    gal = "".join(shot(k, s) for k, s in enumerate(shots))
    def thumb(k, s):
        src = s[:-4] + "-poster.webp" if s.endswith(".mp4") else s
        play = '<span class="thumb__play" aria-hidden="true"></span>' if s.endswith(".mp4") else ""
        lab = "la vidéo" if s.endswith(".mp4") else f"la photo {k + 1}"
        return f'<button type="button" class="thumb{" is-on" if k == 0 else ""}" data-go="{k}" aria-label="Voir {lab}"><img src="{src}" alt="" loading="lazy">{play}</button>'
    thumbs = f'<div class="gal__thumbs">{"".join(thumb(k, s) for k, s in enumerate(shots))}</div>' if len(shots) > 1 else ""
    mine = [r for r in REVIEWS if r["model"] == p["slug"]]
    rating = ""
    if mine:
        avg = sum(r["stars"] for r in mine) / len(mine)
        rating = f'<a class="pdp__rating" href="#avis">{stars(round(avg))}<span>{avg:.1f} sur 5, {len(mine)} avis</span></a>'

    sw = "".join(f'<button type="button" class="swatch{" is-on" if k == 0 else ""}" data-color="{lab}" aria-pressed="{"true" if k == 0 else "false"}"><i style="background:{hx}"></i>{lab}</button>'
                 for k, (lab, hx) in enumerate(p["colors"]))
    more = "".join(f"""<a href="{o['slug']}"><img src="{o['img']}" alt="" loading="lazy" width="110" height="110"><span><b>{o['name']}</b><small>{o['line']}</small></span><span class="index__p">{fcfa(o['price'])}</span></a>""" for o in others)
    body = f"""
<div class="wrap"><div class="pdp" data-product="{p['slug']}">
  <div class="gal"><div class="gal__track">{gal}</div>{thumbs}</div>
  <div>
    <p class="crumbs"><a href="./#selection">Toutes les sacoches</a></p>
    <h1 class="pdp__name">{p['name']}</h1>
    <div class="pdp__price">{fcfa(p['price'])}</div>{f'<p class="pdp__bundle">{fcfa(p["bundle"])} si vous le prenez avec une sacoche</p>' if p.get("bundle") else ''}{rating}
    <p class="pdp__tag">{p['pitch']}</p>
    <div class="opt"><div class="opt__lab"><span>Couleur</span><span data-color-label>{p['colors'][0][0]}</span></div><div class="swatches">{sw}</div></div>
    <div class="opt"><div class="opt__lab"><span>Quantité</span></div><div class="qty"><button type="button" data-step="-1" aria-label="Moins">−</button><output>1</output><button type="button" data-step="1" aria-label="Plus">+</button></div></div>
    {f"""<label class="addon"><input type="checkbox" data-addon="{ADDON['slug']}"><img src="{ADDON['img']}" alt="" width="56" height="56"><span><b>Ajouter le {ADDON['name'].lower().replace('lacoste', 'Lacoste')}</b><small>+{fcfa(ADDON['bundle'])} au lieu de {fcfa(ADDON['price'])}, dans le même colis</small></span></label>""" if is_bag else ''}
    <div class="pdp__buy"><button class="btn btn--block" type="button" data-buy>Commander</button><button class="btn btn--ghost btn--block" type="button" data-add>Ajouter au panier</button></div>
    <div class="reassure"><div>{ic("truck")}Livraison offerte à Abidjan, en 24 h</div><div>{ic("box")}Dans son emballage d'origine</div><div>{ic("cash")}Vous payez à la réception</div><div>{ic("swap")}Échange sous 7 jours en cas de défaut</div></div>
    <div class="specs"><h2>Détails</h2><ul>{"".join(f"<li>{d}</li>" for d in p['details'])}</ul></div>
  </div>
</div></div>
{f"""<section class="section section--tight"><div class="wrap"><h2 class="h2" style="margin-bottom:22px">Comment elle se porte</h2>
<div class="looks looks--pdp">{"".join(f'<figure><img src="{u}" alt="{full} portée" loading="lazy"></figure>' for u in p["looks"])}</div></div></section>""" if p.get("looks") else ""}
{reviews_html(mine, f"Avis sur la {p['name']}", photos=REVIEW_PHOTOS.get(p["slug"], ()), wa_msg=f"Bonjour TIMOTHÉE STORE, je veux donner mon avis sur la sacoche {p['name']}")}
<section class="section section--tight"><div class="wrap"><h2 class="h2" style="margin-bottom:18px">{'Vous aimerez aussi' if is_bag else 'Il va avec ces sacoches'}</h2>
<div class="index">{more}</div></div></section>
<div class="buybar"><div><b>{p['name']}</b>{fcfa(p['price'])}</div><button class="btn" type="button" data-buy>Commander</button></div>
"""
    page(p["slug"] + ".html", f"{full}, {p['line']} | {BRAND}",
         f"{full} authentique, {fcfa(p['price'])}. Livraison 24 h à Abidjan, paiement à la réception.", body)

# ============================ Commande ============================
city_options = ('<option value="">Choisir</option><optgroup label="Abidjan">'
                + "".join(f'<option value="Abidjan - {c}">{c}</option>' for c in ABIDJAN)
                + '</optgroup><optgroup label="Intérieur du pays">'
                + "".join(f'<option value="{c}">{c}</option>' for c in TOWNS)
                + '</optgroup><option value="autre">Autre ville</option>')
checkout = f"""
<div class="wrap">
<div id="checkout" class="checkout">
  <aside class="summary"><div id="sum-lines"></div>
    <button type="button" class="addon-row" id="addon-co" data-slug="{ADDON['slug']}" hidden><img src="{ADDON['img']}" alt="" width="36" height="36"><span>Ajouter le portefeuille Lacoste</span><b>+{fcfa(ADDON['bundle'])}</b></button>
    <div class="rows"><div class="rows__sub"><span>Sacoches</span><span id="sum-sub"></span></div><div><span>Livraison</span><span id="sum-ship"></span></div><div class="total"><span>Total à payer à la réception</span><span id="sum-total"></span></div></div>
  </aside>
  <div>
    <h1 class="h2 checkout__t">Vos coordonnées</h1>
    <form id="order-form" class="form" novalidate>
      <div class="field"><label for="f-name">Nom et prénom</label><input id="f-name" name="name" autocomplete="name" placeholder="Ex : Kouassi Jean-Marc"><div class="err">Indiquez votre nom</div></div>
      <div class="field"><label for="f-phone">Téléphone</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="07 00 00 00 00"><div class="err">Numéro à 10 chiffres</div></div>
      <div class="field"><label for="f-city">Commune ou ville</label><select id="f-city" name="city" required>{city_options}</select><div class="err">Choisissez votre ville</div></div>
      <div class="field" id="field-other" hidden><label for="f-other">Votre ville</label><input id="f-other" name="city_other"></div>
      <div class="field"><label for="f-address">Quartier et repère</label><input id="f-address" name="address" placeholder="Ex : Angré 8e tranche, près de la pharmacie"><div class="err">Indiquez où vous livrer</div></div>
      <details class="more"><summary>Ajouter une précision (facultatif)</summary><div class="field"><label for="f-note" class="sr">Précision</label><input id="f-note" name="note" placeholder="Ex : appeler après 17 h"></div></details>
      <div class="alert" id="order-error" hidden>La commande n'a pas pu partir. Vérifiez votre connexion, puis réessayez, ou <a id="wa-fallback" href="#" target="_blank" rel="noopener">envoyez-la sur WhatsApp</a>.</div>
      <div class="checkout__go"><button class="btn btn--block" id="submit" type="submit">Commander pour <span id="submit-total"></span></button>
      <p class="fine">En commandant, vous acceptez nos <a href="mentions-legales">conditions de vente</a>.</p></div>
    </form>
  </div>
</div>
<div id="empty" class="done" hidden><h1 class="h2">Votre panier est vide</h1><p class="muted">Choisissez une sacoche pour commencer.</p><a class="btn" href="./#selection">Voir la sélection</a></div>
<div id="done" class="done" hidden>
  {ic("check", "i")}
  <h1 class="h2">Merci, c'est commandé</h1>
  <div class="done__ref" id="done-ref"></div>
  <p>Un conseiller vous appelle très vite au <b id="done-phone"></b> pour confirmer l'adresse et l'heure de livraison. Vous payez à la réception.</p>
  <p style="margin-top:26px"><a class="btn btn--wa" id="done-wa" href="#" target="_blank" rel="noopener">Nous écrire sur WhatsApp</a></p>
  <p><a class="link" href="./">Retour à l'accueil</a></p>
</div>
</div>
"""
page("commander.html", f"Commander | {BRAND}", "Finalisez votre commande, paiement à la réception.", checkout, sheet=True)

# ============================ Mentions ============================
legal = f"""
<div class="wrap prose">
  <h1 class="h2">Mentions et conditions</h1>
  <h2>Éditeur</h2><p>{BRAND} est une marque de BOLOU and CO, Abidjan, Côte d'Ivoire. Contact : WhatsApp {{phone}}, ou {EMAIL}. Site hébergé par Cloudflare, Inc., 101 Townsend Street, San Francisco, États-Unis.</p>
  <h2>Commande et prix</h2><p>Les prix sont indiqués en FCFA, toutes taxes comprises. La commande est confirmée par téléphone par un conseiller. La livraison est offerte à Abidjan. L'expédition vers l'intérieur du pays coûte 1 000 FCFA.</p>
  <h2>Paiement</h2><p>Le paiement se fait à la réception, en espèces ou par mobile money. Aucun acompte n'est demandé.</p>
  <h2>Échange</h2><p>Le client vérifie la sacoche à la livraison, avant de payer. En cas de défaut ou d'erreur de modèle, nous l'échangeons sans frais si vous nous le signalez dans les 7 jours, avec une photo.</p>
  <h2>Données personnelles</h2><p>Vos nom, téléphone et adresse servent uniquement à traiter et livrer votre commande. Ils ne sont ni vendus ni loués. Vous pouvez demander leur suppression sur WhatsApp ou à {EMAIL}. Votre navigateur garde vos coordonnées pour ne pas les retaper à la prochaine commande.</p>
</div>
"""
page("mentions-legales.html", f"Mentions et conditions | {BRAND}", "Mentions légales et conditions de vente de TIMOTHÉE STORE.",
     legal.replace("{phone}", '<a href="#" data-wa="Bonjour TIMOTHÉE STORE">nous écrire</a>'))

page("404.html", f"Page introuvable | {BRAND}", "Cette page n'existe pas.", """
<div class="wrap done"><h1 class="h2">Page introuvable</h1><p class="muted">Le lien est peut-être incomplet.</p><a class="btn" href="./">Voir les sacoches</a></div>""")

# ============================ Catalogue pour le panier ============================
cat = [{"slug": p["slug"], "model": p["model"], "name": p["name"], "price": p["price"], "img": p["img"],
        "kind": p.get("kind", "sacoche"), "bundle": p.get("bundle"),
        "colors": [{"label": c[0], "hex": c[1]} for c in p["colors"]]} for p in PRODUCTS]
(OUT / "assets/js/catalogue.js").write_text("/* Généré par tools/build_timothee.py, ne pas modifier à la main */\nwindow.TS_CATALOGUE = "
                                             + json.dumps(cat, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
if not PREVIEW:
    (OUT / "robots.txt").write_text(f"User-agent: *\nDisallow: /commander\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                     + "".join(f"  <url><loc>{SITE}/{u}</loc></url>\n" for u in [""] + [p["slug"] for p in PRODUCTS])
                                     + "</urlset>\n", encoding="utf-8")
print("ok")
