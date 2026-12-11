# Deux devs, trois jeux

**▶ Voir le site : https://firetaleshy.github.io/WBwyzanfiret/**

Site vitrine en verre dépoli (glassmorphism) rouge et blanc : l'écran est coupé en deux, avec les jeux de chacun de son côté. Derrière le verre flottent des sprites tirés des jeux eux-mêmes.

| Joueur | Jeux |
| --- | --- |
| Wyzan | [YokusoTD](https://firetaleshy.github.io/YokusoTD/) |
| FireTalesHy | [Pechadophin](https://pechadophin.vercel.app/) · [Rap Manager](https://firetaleshy.github.io/RapManager/) |

## Lancer en local

Aucune dépendance, c'est du HTML/CSS/JS statique :

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Modifier le contenu

Tout se règle dans `js/data.js` :

- **Pseudo** : champ `pseudo`.
- **Photo de profil** : déposer l'image dans `assets/avatars/` puis indiquer son chemin dans `avatar` (ex. `"assets/avatars/moi.png"`). Laissé vide, un monogramme est affiché.
- **Jeux** : titre, description, lien du bouton JOUER (`url`) et GIF (`gif`).
- **Fond** : liste `sprites` (position en % de l'écran, taille, profondeur de parallaxe).

## Fichiers

```
index.html            structure de la page
css/style.css         toute la direction artistique
js/data.js            contenu (pseudos, avatars, jeux, sprites)
js/main.js            rendu, parallaxe, reflets
assets/games/*.gif    extraits de gameplay (7 à 7,5 s, filmés dans les vrais jeux)
assets/sprites/*.png  sprites des jeux recolorés en rouge et blanc
```
