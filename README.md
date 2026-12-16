# GameBank

**▶ Voir le site : https://firetaleshy.github.io/WBwyzanfiret/**

Site multi-pages en verre dépoli (glassmorphism) rouge et blanc, sur un fond de dégradés rouges, de trame de points et de quelques sprites des jeux recolorés en rouge ; les galeries montrent les sprites des jeux dans leurs couleurs d'origine. Statique : HTML, CSS et JS, aucune dépendance.

| Page | Fichier | Contenu |
| --- | --- | --- |
| Accueil | `index.html` | Présentation, cartes des jeux (l'extrait se lance au survol), les devs |
| Jeux | `jeux.html` | Sélecteur : choisir un jeu, voir son extrait, jouer (lien direct : `jeux.html#rapmanager`) |
| Fiche de jeu | `yokusotd.html`, `pechadophin.html`, `rapmanager.html`, `cookfactory.html`, `rifthunter.html`, `onepixel.html` | Extrait, description, en bref, galerie de sprites, jeu précédent / suivant |
| Devs | `devs.html` | Profils de Wyzan et FireTalesHy |
| Aide | `aide.html` | Questions fréquentes |
| Erreur | `404.html` | Page affichée par GitHub Pages pour une adresse inconnue |

Dans la barre du haut :
- **Rechercher** (ou `Ctrl K` / `⌘ K` / `/`) : trouver un jeu, une page ou un dev au clavier.
- **Jeu au hasard** : ouvre la fiche d'un jeu tiré au sort.

Extras façon jeu vidéo :
- **Succès et niveau** : 12 succès à débloquer en explorant le site (100 XP chacun, un niveau tous les 300 XP). Le badge de niveau dans la barre du haut ouvre la liste.
- **Mini-jeu** sur l'accueil : 30 secondes pour attraper les sprites (doré = 3 points, fantôme rouge = −2). Le record est gardé.

L'accueil propose aussi **Reprendre** le dernier jeu lancé (mémorisé dans le navigateur), et un bouton ramène en haut des pages longues. Un code secret (Konami, ou 5 appuis sur le logo) fait pleuvoir des sprites.

| Dev | Jeux |
| --- | --- |
| Wyzan | [YokusoTD](https://firetaleshy.github.io/YokusoTD/) |
| FireTalesHy | [Pechadophin](https://pechadophin.vercel.app/) · [Rap Manager](https://firetaleshy.github.io/RapManager/) · [CookFactory](https://firetaleshy.github.io/CookFactory13/) · [RIFT HUNTER](https://firetaleshy.github.io/RiftHunter/) · [ONE PIXEL](https://firetaleshy.github.io/OnePixel/) |

## Statistiques de visite (Vercel Web Analytics)

Chaque page contient le script de Vercel Web Analytics. Il ne se charge que quand le site est servi par Vercel : sur GitHub Pages et en local, il ne fait rien.

Pour l'activer :

1. Sur [vercel.com/new](https://vercel.com/new), importer le dépôt `FireTalesHy/WBwyzanfiret` (aucun réglage : pas de framework, pas de commande de build).
2. Dans le projet Vercel, ouvrir **Analytics** et cliquer sur **Enable**.
3. Redéployer une fois (onglet Deployments, « Redeploy »). Les visites apparaissent ensuite dans Analytics.

Seules les visites sur l'adresse Vercel (ou un domaine branché sur Vercel) sont comptées, pas celles de GitHub Pages.

## Lancer en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Modifier le contenu

Tout se règle dans `js/data.js` :

- **Devs** (`players`) : pseudo, rôle, bio, photo (`avatar`, vide = monogramme), liens `github` et `youtube`.
- **Jeux** (`games`) : titre, sous-titre, genre, description, texte de la fiche (`story`), puces (`facts`), GIF, affiche, lien du bouton Jouer, galerie de sprites.
- **Aide** (`faq`) : questions et réponses.
- **Fond** (`background`) : sprites rouges de l'accueil et des pages sans jeu ; chaque jeu a aussi ses `sprites` de fond.

### Ajouter un jeu

1. Ajouter ses fichiers dans `assets/games/` (GIF et affiche `-poster.jpg`) et `assets/sprites/`.
2. Ajouter une entrée dans `games` de `js/data.js` et son `slug` dans la liste `games` du dev.
3. Copier `yokusotd.html` en `<slug>.html` et changer `data-game`, le titre et la description.

Le menu, les cartes, le pied de page et le jeu au hasard se mettent à jour tout seuls.

## Fichiers

```
*.html                  une page par fichier (structure, titre, description)
css/style.css           toute la direction artistique
js/data.js              contenu : devs, jeux, FAQ
js/extras.js            succès, niveau et mini-jeu
js/main.js              navigation, rendu des pages, effets (reflets, inclinaison, trame de points, sprites du fond)
assets/games/*.gif      extraits de gameplay
assets/games/*-poster.jpg  affiches légères affichées avant le GIF
assets/sprites/*.png    sprites des jeux en couleurs d'origine (galeries, sélecteur, bandeau)
assets/sprites/rouge/   versions recolorées en rouge (sprites du fond, 404)
assets/favicon.svg      icône du site
manifest.webmanifest    installation sur l'écran d'accueil
sitemap.xml, robots.txt référencement
vercel.json             réglages d'hébergement Vercel
api/onepixel.js         classement en ligne de ONE PIXEL (profils, 5 classements, objectif communautaire ; clés « gb:op:* » dans Redis)
api/duel.js             duels en direct de ONE PIXEL (tirages faits par le serveur, salons privés, fantômes, épreuve du jour, points) ; règles dans api/_lib/duel.js
```
