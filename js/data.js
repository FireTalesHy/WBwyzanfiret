/*
 * Contenu du site : c'est le seul fichier à modifier pour changer les pseudos,
 * les photos de profil, les jeux, leurs pages, les sprites du fond ou la FAQ.
 *
 * players : les devs et ceux qui ont donné un coup de main. `games` liste les jeux (slug) auxquels ils ont participé.
 *   avatar  : chemin d'une image. Vide ("") = monogramme généré.
 *   github  : lien du profil GitHub, youtube : lien de la chaîne (vide = rien affiché).
 *
 * games : une entrée = une carte sur l'accueil + une page `<slug>.html`.
 *   dev      : le dev principal. team : toute l'équipe, role "dev" (a fait le jeu) ou "aide" (coup de main).
 *   url      : lien du bouton Jouer.
 *   gif      : extrait de gameplay. poster : image légère affichée avant le GIF.
 *   facts    : puces « en bref ».
 *   gallery  : sprites du jeu en couleurs d'origine, affichés sur sa page.
 *   sprites  : sprites rouges du fond de la page du jeu.
 */
window.SITE = {
  name: "GameBank",
  /* sprites rouges qui flottent derrière le verre (accueil et pages sans jeu)
     x / y en % de l'écran, size en px, depth = force de la parallaxe, rot = inclinaison */
  background: [
        { src: "assets/sprites/rouge/yk-samurai.png", x: 5, y: 24, size: 150, depth: 16, rot: -8 },
        { src: "assets/sprites/rouge/yk-hydra.png", x: 6, y: 80, size: 210, depth: 22, rot: -6 },
        { src: "assets/sprites/rouge/yk-spirit.png", x: 12, y: 52, size: 70, depth: 40, rot: 10 },
        { src: "assets/sprites/rouge/pe-shark.png", x: 92, y: 30, size: 200, depth: 24, rot: 8 },
        { src: "assets/sprites/rouge/pe-dolphin.png", x: 88, y: 70, size: 150, depth: 34, rot: 14 },
        { src: "assets/sprites/rouge/rm-artist-2.png", x: 95, y: 90, size: 110, depth: 30, rot: 8 },
        { src: "assets/sprites/rouge/pe-heart.png", x: 84, y: 12, size: 60, depth: 50, rot: 10 },
  ],

  /* jeux mis en avant en haut de l'accueil (section « À l'affiche ») */
  spotlight: [
    {
      slug: "onepixel",
      theme: "pixel",
      kicker: "Nouveau · Pixels infinis",
      pitch: "Un seul pixel peut tout changer, et il en existe une infinité. Frappe avec ta pioche, espère le coup critique ou l'éclipse, regarde les pixels défiler, et vise les 608 légendes de la pyramide, jusqu'au pixel AU-DELÀ (1 sur 1 milliard de milliards).",
      sprites: ["assets/sprites/op-one.png", "assets/sprites/op-ouroboros.png", "assets/sprites/op-pick-neon.png", "assets/sprites/op-chronos.png"],
    },
    {
      slug: "yokusotd",
      theme: "oni",
      kicker: "Tower defense · Japon médiéval",
      pitch: "Les Oni descendent de la montagne. Pose tes cinq héros sur la carte, fais-les évoluer et tiens la porte du sanctuaire, vague après vague.",
      sprites: ["assets/sprites/yk-oni-king.png", "assets/sprites/yk-samurai.png", "assets/sprites/yk-mage.png", "assets/sprites/yk-spirit.png"],
    },
    {
      slug: "pechadophin",
      theme: "sea",
      kicker: "Plateformer · Duels en ligne",
      pitch: "Les dauphins ont pris le pouvoir et le pêcheur a perdu son pantalon. Six mondes générés à chaque partie, des boss, et des duels contre d'autres joueurs.",
      sprites: ["assets/sprites/pe-dolphin.png", "assets/sprites/pe-fisher.png", "assets/sprites/pe-shark.png", "assets/sprites/pe-jelly.png"],
    },
  ],

  players: [
    {
      id: "wyzan",
      pseudo: "Wyzan",
      avatar: "assets/avatars/wyzan.jpg",
      role: "Co-créateur de YokusoTD",
      bio: "Pixel art, shaders et tower defense : Wyzan a fait la Porte des Oni avec FireTalesHy, et donne un coup de main sur Rap Manager.",
      github: "",
      youtube: "",
      games: ["yokusotd", "rapmanager"],
    },
    {
      id: "firetaleshy",
      pseudo: "FireTalesHy",
      avatar: "assets/avatars/firetaleshy.jpg",
      role: "Pechadophin, Rap Manager, CookFactory, RIFT HUNTER, ONE PIXEL & YokusoTD",
      bio: "Des dauphins qui prennent le pouvoir, un label de rap à faire grimper au classement, un restaurant de cuisine du monde : FireTalesHy mélange plateforme et gestion.",
      github: "https://github.com/FireTalesHy",
      youtube: "https://www.youtube.com/@firetaleshioff",
      games: ["yokusotd", "pechadophin", "rapmanager", "cookfactory", "rifthunter", "onepixel"],
    },
    {
      id: "sacha9214",
      pseudo: "sacha9214",
      avatar: "assets/avatars/sacha9214.jpg",
      role: "Coup de main sur Pechadophin",
      bio: "sacha9214 a aidé FireTalesHy à faire Pechadophin.",
      github: "",
      youtube: "",
      helper: true,
      games: ["pechadophin"],
    },
    {
      id: "cocobat",
      pseudo: "cocobat",
      avatar: "assets/avatars/cocobat.jpg",
      role: "Coup de main sur Pechadophin & Rap Manager",
      bio: "cocobat a aidé FireTalesHy à faire Pechadophin et Rap Manager.",
      github: "https://github.com/cocobatard",
      youtube: "",
      helper: true,
      games: ["pechadophin", "rapmanager"],
    },
  ],

  games: [
    {
      slug: "yokusotd",
      sprites: [
        { src: "assets/sprites/rouge/yk-hydra.png", x: 6, y: 80, size: 220, depth: 26, rot: -6 },
        { src: "assets/sprites/rouge/yk-oni-king.png", x: 94, y: 30, size: 150, depth: 38, rot: 8 },
        { src: "assets/sprites/rouge/yk-samurai.png", x: 5, y: 24, size: 170, depth: 18, rot: -10 },
        { src: "assets/sprites/rouge/yk-spirit.png", x: 92, y: 84, size: 80, depth: 50, rot: 12 },
      ],
      title: "YokusoTD",
      subtitle: "La Porte des Oni",
      genre: "Tower defense",
      dev: "wyzan",
      team: [{ id: "wyzan", role: "dev" }, { id: "firetaleshy", role: "dev" }],
      description:
        "Des hordes d'Oni descendent de la montagne vers les sanctuaires. Pose tes cinq héros où tu veux et tiens la porte.",
      story: [
        "Les Oni arrivent par vagues et ne s'arrêtent pas aux portes du sanctuaire. Tu poses tes cinq héros sur la carte, là où tu penses qu'ils tiendront le plus longtemps.",
        "Le jeu est en pixel art, relevé par des shaders pour les flammes, les lueurs et les coups. Vingt niveaux sur deux cartes t'attendent.",
      ],
      facts: ["Pixel art & shaders", "20 niveaux, 2 cartes", "5 héros", "PC et mobile"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Avant un niveau difficile, ouvre le Livre des Oni depuis le menu : chaque fiche donne les PV, la vitesse, les capacités de l'Oni et la meilleure façon de le battre.",
          "Compose une équipe équilibrée dans le menu Équipe : un corps à corps pour tenir le chemin (Guerrier, Kensei, Lancier sōhei), une longue portée (Archer, Tireur d'élite), des dégâts de zone (Mage, Élémentaliste) et un soutien (Troubadour, Courtisane).",
          "Pose tes premiers héros dans les virages : les Oni y restent plus longtemps à portée. Le cercle te montre la portée, et il devient rouge si l'endroit est interdit.",
          "Sur les niveaux à plusieurs entrées, couvre chaque chemin avant de lancer la vague, ou défends l'endroit où les chemins se rejoignent avant la porte des Oni.",
        ] },
        { title: "Pendant le combat", items: [
          "Choisis la voie d'évolution selon les Oni du niveau : l'Ashigaru transperce les files serrées, le Gardien étourdit les rapides, l'Élémentaliste de Givre gèle tout le monde.",
          "Contre les spectres qui traversent les attaques, la Prêtresse shintō et ses ofuda les touchent. Contre les cuirassés, l'Hawacha de siège tire des obus qui percent l'armure.",
          "Contre les boss, le Paladin frappe trois fois plus fort et le Tireur d'élite vise les Oni les plus forts. Le Troubadour, placé au milieu de ton équipe, renforce tout le monde.",
          "Garde le pinceau (B) pour les coups durs : il ralentit le temps et tranche les Oni sur ton trait d'encre.",
          "Un héros mal placé ? « Déplacer » coûte 50 pièces et garde son niveau et sa voie : c'est souvent mieux que de le revendre.",
          "Accélère avec F sur les premières vagues faciles, puis repasse en ×1 avant un boss pour bien réagir.",
          "L'Oiran rapporte des pièces et le Capitaine mercenaire augmente le butin : posés tôt, ils financent toute ta défense.",
        ] },
        { title: "Pour progresser", items: [
          "Rejoue tes niveaux pour décrocher les 3 étoiles : le premier succès et les 3 étoiles rapportent des coffres.",
          "Le mode infini donne un coffre toutes les 10 vagues, de plus en plus rare, et des coffres légendaires dès la vague 50.",
          "Concentre tes cartes en double et tes koban sur tes 5 héros préférés : chaque rang ajoute 10 % de dégâts, jusqu'au rang 10.",
          "Fais une offrande au sanctuaire avec tes koban : tu commenceras chaque niveau avec plus de pièces.",
          "Après une défaite, lis l'écran de fin : il montre les Oni qui ont percé ta défense et donne un conseil pour les battre.",
          "Les boss ont leurs ruses : Tsuchigumo pond des araignées (prévois des dégâts de zone), Orochi perd ses têtes puis enrage, Sōjōbō vole et appelle des corbeaux.",
        ] },
      ],
      gif: "assets/games/yokusotd.gif",
      poster: "assets/games/yokusotd-poster.jpg",
      url: "https://firetaleshy.github.io/YokusoTD/",
      gallery: [
        { src: "assets/sprites/yk-samurai.png", name: "Samouraï" },
        { src: "assets/sprites/yk-mage.png", name: "Mage" },
        { src: "assets/sprites/yk-oni-king.png", name: "Roi Oni" },
        { src: "assets/sprites/yk-oni-white.png", name: "Oni blanc" },
        { src: "assets/sprites/yk-hydra.png", name: "Hydre" },
        { src: "assets/sprites/yk-spider.png", name: "Araignée" },
        { src: "assets/sprites/yk-fire.png", name: "Brasier" },
        { src: "assets/sprites/yk-spirit.png", name: "Esprit" },
      ],
    },
    {
      slug: "pechadophin",
      sprites: [
        { src: "assets/sprites/rouge/pe-shark.png", x: 93, y: 74, size: 210, depth: 24, rot: 8 },
        { src: "assets/sprites/rouge/pe-dolphin.png", x: 6, y: 32, size: 170, depth: 42, rot: -12 },
        { src: "assets/sprites/rouge/pe-fisher.png", x: 5, y: 82, size: 110, depth: 48, rot: -6 },
        { src: "assets/sprites/rouge/pe-jelly.png", x: 92, y: 22, size: 110, depth: 56, rot: 6 },
      ],
      title: "Pechadophin",
      subtitle: "Feel update",
      genre: "Plateformer",
      dev: "firetaleshy",
      team: [{ id: "firetaleshy", role: "dev" }, { id: "sacha9214", role: "aide" }, { id: "cocobat", role: "aide" }],
      description:
        "Les dauphins ont pris le pouvoir et le pêcheur a perdu son pantalon. Six mondes générés à chaque partie, des boss et des duels en ligne.",
      story: [
        "Tu joues le pêcheur. Les dauphins ont renversé l'ordre des choses et il ne te reste qu'à avancer, sauter et survivre.",
        "Les six mondes sont générés à chaque partie : aucune run ne ressemble à la précédente. Des boss te barrent la route, et tu peux défier d'autres joueurs en duel en ligne.",
      ],
      facts: ["6 mondes générés", "Boss", "Duels en ligne", "PC et mobile"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Au début, la quête du pantalon sert de tutoriel : profite-en pour bien sentir les sauts et le tir avant le premier boss.",
          "Tu vises à la souris (ou au joystick droit sur tablette) : ta canne tire là où tu regardes. Le tir automatique s'active dans les réglages.",
          "Le monde est généré à chaque partie : n'apprends pas le niveau par cœur, apprends plutôt les ennemis. Les dauphins roses volent, les rouges lancent des boules de feu.",
          "Ouvre tous les coffres sur ta route : l'or sert chez les marchands en milieu de partie.",
        ] },
        { title: "Pendant la partie", items: [
          "Dépense ton or chez les marchands pour améliorer l'arme que tu as équipée : une arme montée en niveau change tout contre les boss.",
          "Face à un boss, observe un cycle complet de ses attaques avant de foncer : le laser du requin démon, les roulades de la vache géante, les vagues de sable du château.",
          "Contre le château de sable, vise le seau d'eau. Sur la plage, les palmiers servent de plateformes et la zone de sable a un checkpoint.",
          "Chaque arme a son style : les dagues attaquent en dash, la faux enchaîne un combo de 4 coups avec du poison, le boomerang revient vers toi. Change d'arme selon le boss.",
          "Dans les marais, les tours en ruine servent de plateformes pour échapper aux mini-zombies et aux mini-vaches.",
        ] },
        { title: "Pour aller plus loin", items: [
          "Débloque toutes les armes : le trident infernal sur la plage, les dagues dans le coffre rouge des marais, l'arme Numéro 6 sur le boss secret des marais, le sceptre de glace sur l'Eskimo, le Trident royal sur le Roi des dauphins.",
          "Chaque arme a son arbre de compétences dans le menu ARMES : spécialise celle qui te convient le mieux.",
          "Un trésor est caché dans chacun des 6 mondes : réunis-les pour gagner la tenue de clown.",
          "Les caisses Héros et Méchant donnent des fragments pour débloquer 36 skins. Connecte ton compte Google pour sauvegarder ta partie et obtenir le skin RNG∞.",
          "En duel fantôme, vous avez le même monde et la même arme : la régularité compte plus que les risques.",
          "En 1v1 en direct, utilise les caisses pour bloquer les tirs et les cachettes pour devenir invisible : 5 cœurs, au meilleur des 3 manches.",
          "Le mode Anarchie enchaîne les boss sans fin : vise le TOP 10 du classement.",
        ] },
      ],
      gif: "assets/games/pechadophin.gif",
      poster: "assets/games/pechadophin-poster.jpg",
      url: "https://pechadophin.vercel.app/",
      gallery: [
        { src: "assets/sprites/pe-fisher.png", name: "Pêcheur" },
        { src: "assets/sprites/pe-dolphin.png", name: "Dauphin" },
        { src: "assets/sprites/pe-shark.png", name: "Requin" },
        { src: "assets/sprites/pe-jelly.png", name: "Méduse" },
        { src: "assets/sprites/pe-ghost.png", name: "Fantôme" },
        { src: "assets/sprites/pe-chest.png", name: "Coffre" },
        { src: "assets/sprites/pe-heart.png", name: "Cœur" },
      ],
    },
    {
      slug: "rapmanager",
      sprites: [
        { src: "assets/sprites/rouge/rm-artist-2.png", x: 6, y: 72, size: 140, depth: 30, rot: 8 },
        { src: "assets/sprites/rouge/rm-artist-3.png", x: 94, y: 34, size: 130, depth: 40, rot: -10 },
        { src: "assets/sprites/rouge/rm-artist-5.png", x: 5, y: 24, size: 120, depth: 24, rot: -6 },
        { src: "assets/sprites/rouge/rm-artist-1.png", x: 93, y: 82, size: 130, depth: 46, rot: 7 },
      ],
      title: "Rap Manager",
      subtitle: "Saison 2027",
      genre: "Gestion",
      dev: "firetaleshy",
      team: [{ id: "firetaleshy", role: "dev" }, { id: "wyzan", role: "aide" }, { id: "cocobat", role: "aide" }],
      description:
        "Dirige un label de rap français : signe des artistes, sors singles et albums, et emmène ton rappeur au N°1 du classement live.",
      story: [
        "Tu diriges un label de rap français. Tu signes tes artistes, tu choisis quoi sortir et quand, et tu surveilles les chiffres.",
        "Singles, albums, classement en direct : l'objectif de la saison 2027 est de placer ton rappeur en tête.",
      ],
      facts: ["Label de rap français", "Singles et albums", "Classement live", "PC et mobile"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Pour découvrir le jeu, choisis la difficulté Indé friendly (500 k€ au départ). En Normal, tu commences avec 250 k€.",
          "Commence par signer des artistes abordables marqués 🌟 prometteurs plutôt qu'une star hors de prix. Pour les jeunes talents, paie le scouting : il révèle leur vrai potentiel.",
          "Chaque semaine, commence par la liste « À faire cette semaine » de l'accueil : elle signale les artistes épuisés, les sons prêts pour un projet et les contrats qui se terminent.",
          "Alterne studio et repos : un artiste épuisé ou démoralisé travaille mal. Sur PC, Espace passe à la semaine suivante.",
        ] },
        { title: "Réussir tes sorties", items: [
          "Sors des singles entre deux projets pour garder la hype, et appuie-les avec un clip ou un push TikTok.",
          "Annonce ton EP ou ton album jusqu'à 8 semaines à l'avance : la hype monte chaque semaine jusqu'à la sortie.",
          "Regarde le calendrier des labels rivaux : sortir la même semaine qu'un gros album, c'est le face-à-face, et tu perds 20 % de tes ventes.",
          "Soigne la direction artistique : une tracklist cohérente, un bon single phare, une intro et un thème font grimper les ventes et la note de la presse.",
          "Lis le bilan de chaque sortie : il compare tes ventes à la prévision et explique ce qui a marché ou non.",
        ] },
        { title: "Bâtir ton empire", items: [
          "Laisse au moins 4 semaines entre deux concerts du même artiste : le public se lasse s'il joue trop souvent. Choisis une salle que tu peux remplir.",
          "L'organisateur de concerts réserve tout seul les salles qu'il peut remplir à au moins 80 % : un vrai gain de temps.",
          "Améliore ton studio : chaque niveau permet plus d'améliorations d'artiste par semaine (1, 2 puis 3).",
          "Un même média n'est réutilisable que toutes les 8 semaines : garde Planète Rap ou la télé pour les grosses sorties.",
          "Commande le merch avec prudence : le stock invendu coûte cher.",
          "Dans les contrats, la clause de départ protège face aux labels rivaux, et le contrat 360 te fait toucher aussi sur les concerts et le merch.",
          "Offre des cadeaux et accepte les demandes de tes artistes (clip spécial, featuring rêvé) avant qu'elles expirent : leur fidélité compte pour les renouvellements.",
          "Sois patient : en Normal, on atteint souvent le top 10 vers la 3ᵉ année et le N°1 vers la 4ᵉ. Les Victoires du rap tombent chaque fin d'année.",
        ] },
      ],
      gif: "assets/games/rapmanager.gif",
      poster: "assets/games/rapmanager-poster.jpg",
      url: "https://firetaleshy.github.io/RapManager/",
      gallery: [
        { src: "assets/sprites/rm-artist-1.png", name: "Artiste 1" },
        { src: "assets/sprites/rm-artist-2.png", name: "Artiste 2" },
        { src: "assets/sprites/rm-artist-3.png", name: "Artiste 3" },
        { src: "assets/sprites/rm-artist-4.png", name: "Artiste 4" },
        { src: "assets/sprites/rm-artist-5.png", name: "Artiste 5" },
        { src: "assets/sprites/rm-studio.png", name: "Le studio" },
      ],
    },
    {
      slug: "cookfactory",
      title: "CookFactory",
      subtitle: "Cuisine du monde",
      genre: "Gestion de restaurant",
      dev: "firetaleshy",
      team: [{ id: "firetaleshy", role: "dev" }],
      description:
        "Ouvre ton restaurant de cuisine du monde : invente tes recettes, monte de niveau et choisis tes cartes d'amélioration, fidélise tes habitués et donne un coup de main en cuisine.",
      story: [
        "Tu reprends un petit restaurant. Dans le labo, tu composes tes plats : base, protéine, technique de cuisson, légumes, sauce et garnitures. Chaque recette reçoit une note, un nom et un prix conseillé.",
        "Pendant le service, tout se joue en direct, pièce par pièce : la salle, la cuisine, le bar et ton bureau. Les clients parlent, certains deviennent des habitués, et tu peux toi-même couper, retourner, frire ou remuer dans des mini-jeux.",
        "À chaque niveau, tu choisis une carte parmi trois : commune, rare, épique ou légendaire. Combos, objectifs du jour, clients dorés et coffre du soir : 60 classiques et 12 recettes légendaires attendent d'être découverts.",
      ],
      facts: ["14 cuisines, 99 ingrédients", "60 classiques et 12 légendes", "31 cartes à collectionner", "Plats en pixel art animés"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Suis le tutoriel de Chef Mireille : en quelques minutes, elle te montre les quatre pièces et le premier service.",
          "Passe d'une pièce à l'autre avec les touches 1 à 4 : salle, cuisine, bar, bureau. Les pastilles sur les onglets signalent ce qui demande ton attention.",
          "Avant d'ouvrir, vérifie qu'il y a un poste pour chaque technique de ta carte : un plat grillé demande un grill, un plat frit une friteuse.",
          "Recrute vite un deuxième serveur : avec un seul, les commandes et les plats attendent, et les clients s'impatientent.",
        ] },
        { title: "Pendant le service", items: [
          "Clique sur « Aider » dès qu'un plat cuit : un coup de main bien réussi peut ajouter jusqu'à 18 points de qualité et accélère la cuisson.",
          "Garde le combo en vie : chaque client ravi le fait monter et multiplie les pourboires, mais un client qui part fâché le casse.",
          "Si un client s'impatiente (jauge rouge), clique dessus et offre-lui un verre : il patientera bien plus longtemps.",
          "Sers les clients dorés en priorité : ils rapportent un gros bonus d'argent et beaucoup d'expérience.",
          "Garde le coup de fouet pour les rushs de midi et du soir : toute l'équipe va 50 % plus vite pendant 15 secondes.",
          "Passe les tickets en priorité d'un clic quand un client attend depuis longtemps.",
        ] },
        { title: "Pour progresser", items: [
          "Choisis tes cartes selon ton point faible : des clients qui partent ? Bonbons à l'accueil. Une cuisine lente ? Couteaux affûtés. Les cartes du même type se cumulent.",
          "Remplis les 3 objectifs du jour : chacun donne de l'argent et de l'expérience, et le coffre du soir en tient compte.",
          "Lis le bilan du soir : il explique pourquoi des clients sont partis (pas de table, pas de serveur, plats trop lents).",
          "Fidélise tes habitués : à 3 visites ils font ta pub, à 5 ils te confient une recette, à 8 ils viennent avec des amis.",
          "Dans le Labo, l'encyclopédie donne des indices sur les 60 classiques et les 12 légendes : un plat découvert vaut une bonne note et beaucoup d'expérience.",
          "Associe des ingrédients d'une même cuisine et une technique adaptée : l'harmonie et la bonne cuisson font la note.",
          "Enchaîne les jours rentables : la série augmente l'expérience gagnée, jusqu'à +30 %.",
        ] },
      ],
      gif: "assets/games/cookfactory.gif",
      poster: "assets/games/cookfactory-poster.jpg",
      url: "https://firetaleshy.github.io/CookFactory13/",
      gallery: [
        { src: "assets/sprites/cf-cook.png", name: "Cuisinier" },
        { src: "assets/sprites/cf-waiter.png", name: "Serveuse" },
        { src: "assets/sprites/cf-bar.png", name: "Barmaid" },
        { src: "assets/sprites/cf-client.png", name: "Cliente" },
        { src: "assets/sprites/cf-client-2.png", name: "Client" },
        { src: "assets/sprites/cf-fourneau.png", name: "Fourneau" },
        { src: "assets/sprites/cf-grill.png", name: "Grill" },
        { src: "assets/sprites/cf-lanterne.png", name: "Lanterne" },
      ],
      sprites: [
        { src: "assets/sprites/rouge/cf-cook.png", x: 6, y: 70, size: 110, depth: 30, rot: -6 },
        { src: "assets/sprites/rouge/cf-fourneau.png", x: 94, y: 34, size: 120, depth: 40, rot: 6 },
        { src: "assets/sprites/rouge/cf-waiter.png", x: 5, y: 26, size: 100, depth: 24, rot: 5 },
        { src: "assets/sprites/rouge/cf-lanterne.png", x: 93, y: 80, size: 110, depth: 46, rot: -4 },
      ],
    },
    {
      slug: "rifthunter",
      title: "RIFT HUNTER",
      subtitle: "Survis au Rift",
      genre: "Roguelite d'action",
      dev: "firetaleshy",
      team: [{ id: "firetaleshy", role: "dev" }],
      description:
        "Un roguelite d'action dark fantasy façon gacha : invoque des héros (archer, lame, mage, marteau, lance, faux), équipe des reliques et affronte des manches de vagues et de boss dans quatre biomes.",
      story: [
        "Tu incarnes un chasseur du Rift dans une arène sans fin. Tu te déplaces au joystick (ou à ZQSD) pour esquiver ; dès que tu t'arrêtes, ton héros attaque tout seul : flèches du Veilleur, lame de Kaëlis, sortilèges de Nyra, marteau de Brann, lance de Séraphine ou faux de Vex.",
        "Chaque manche enchaîne 5 vagues au nombre d'ennemis annoncé, dans une arène dont les blocs de pierre changent de place, puis un boss. À chaque niveau, choisis une carte parmi trois : flèches élémentaires, armes qui tournent autour de toi, cartes Mythiques ou Maudites.",
        "Entre deux parties, dépense tes cristaux à l'Invocation pour recruter des héros 4★ et 5★ et trouver des reliques, accomplis les missions du jour et les succès, et débloque le Glacier d'Ombre, la Forge infernale et le Jardin putride. Aucun achat réel : tout se gagne en jouant.",
      ],
      facts: ["Invocation façon gacha", "6 héros, 13 reliques", "4 biomes, 6 boss", "Missions et succès"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Le Veilleur ne tire que lorsqu'il est immobile : bouge pour esquiver, arrête-toi pour tirer, et ne reste jamais planté dans une zone orange.",
          "Les attaques des ennemis sont annoncées au sol (ligne, cône ou cercle orange) : quitte la zone avant qu'elle se remplisse.",
          "Utilise l'Onde tranchante (bouton ou Espace) pour nettoyer une ligne d'ennemis ; elle se recharge toute seule. Tu tires de loin : garde tes distances.",
        ] },
        { title: "Pour avancer chaque jour", items: [
          "Joue au moins une partie par jour : la première rapporte deux fois plus de cristaux, et la récompense de connexion grimpe jusqu'à 1 000 cristaux le 7e jour.",
          "Les missions du jour s'affichent sur l'accueil : récupère-les dans « Missions » dès qu'elles brillent.",
          "Garde tes cristaux pour la bannière vedette : si un 5★ n'est pas le héros vedette, le suivant l'est forcément.",
          "Un héros de mêlée (Kaëlis, Brann, Séraphine, Vex) doit s'approcher pour frapper : équipe-lui des reliques de PV ou de réduction de dégâts.",
        ] },
        { title: "Pour progresser", items: [
          "Dans « Deck favori », choisis jusqu'à 5 cartes : elles apparaissent plus souvent à chaque montée de niveau.",
          "Mise sur un build cohérent : Tir rapide pour la cadence, Multiflèche et Flèches perforantes pour toucher plusieurs ennemis, Orbe gardien pour te protéger.",
          "Ramasse les pièces et dépense-les dans « Améliorations » : de petits bonus permanents qui comptent sur la durée.",
          "Le compteur en haut à droite indique combien d'ennemis restent dans la vague ; sers-toi des blocs pour couper les tirs, et méfie-toi des spectres qui les traversent.",
        ] },
      ],
      showcase: [
        {
          title: "Les héros à invoquer",
          intro: "Six héros, six armes. Le Veilleur t'accompagne dès le début ; les autres se recrutent à l'Invocation avec les cristaux gagnés en jouant.",
          kind: "roster",
          items: [
            { img: "assets/sprites/rh-veilleur.png", name: "Le Veilleur", tag: "3★", sub: "Arc · Archer du Rift" },
            { img: "assets/sprites/rh-kaelis.png", name: "Kaëlis", tag: "4★", sub: "Lame · se soigne en éliminant" },
            { img: "assets/sprites/rh-nyra.png", name: "Nyra", tag: "4★", sub: "Bâton · projectiles chercheurs" },
            { img: "assets/sprites/rh-brann.png", name: "Brann", tag: "4★", sub: "Marteau · frappe de zone" },
            { img: "assets/sprites/rh-seraphine.png", name: "Séraphine", tag: "5★", sub: "Lance · coups critiques" },
            { img: "assets/sprites/rh-vex.png", name: "Vex", tag: "5★", sub: "Faux · vol de vie" },
          ],
        },
        {
          title: "Quatre biomes",
          intro: "Bats le premier boss d'un biome pour ouvrir le suivant. Plus c'est dur, plus les cristaux pleuvent.",
          kind: "cards",
          items: [
            { img: "assets/games/rh-biome-cryptes.jpg", name: "Cryptes du Rift", tag: "Difficulté ×1", text: "Charognards, sorciers et le Gardien du Rift." },
            { img: "assets/games/rh-biome-glacier.jpg", name: "Glacier d'Ombre", tag: "×1,3", text: "Loups de givre qui ralentissent et la Reine de givre." },
            { img: "assets/games/rh-biome-forge.jpg", name: "Forge infernale", tag: "×1,65", text: "Flaques de lave, golems qui explosent et le Seigneur de la forge." },
            { img: "assets/games/rh-biome-jardin.jpg", name: "Jardin putride", tag: "×2", text: "Spores toxiques, lianes-tourelles et la Mère-racine." },
          ],
        },
        {
          title: "Pourquoi tu vas revenir",
          kind: "perks",
          items: [
            { name: "Invocation", tag: "✦", text: "Bannière vedette chaque semaine, 5★ garanti au 70e tirage. Aucun achat réel : tout se gagne en jouant." },
            { name: "Rang de chasseur", tag: "⬢", text: "Chaque partie donne de l'XP ; chaque rang rapporte des cristaux." },
            { name: "Missions et succès", tag: "📜", text: "Trois missions par jour, vingt succès, un calendrier de connexion jusqu'à 1 000 cristaux." },
            { name: "Bonus du jour", tag: "🎁", text: "Ta première partie de la journée rapporte deux fois plus de cristaux." },
          ],
        },
      ],
      gif: "assets/games/rifthunter.gif",
      poster: "assets/games/rifthunter-poster.jpg",
      url: "https://firetaleshy.github.io/RiftHunter/",
      gallery: [
        { src: "assets/sprites/rh-veilleur.png", name: "Le Veilleur" },
        { src: "assets/sprites/rh-kaelis.png", name: "Kaëlis" },
        { src: "assets/sprites/rh-nyra.png", name: "Nyra" },
        { src: "assets/sprites/rh-brann.png", name: "Brann" },
        { src: "assets/sprites/rh-seraphine.png", name: "Séraphine" },
        { src: "assets/sprites/rh-vex.png", name: "Vex" },
        { src: "assets/sprites/rh-reine_givre.png", name: "Reine de givre" },
        { src: "assets/sprites/rh-seigneur_forge.png", name: "Seigneur de la forge" },
      ],
      sprites: [
        { src: "assets/sprites/rouge/rh-vex.png", x: 6, y: 72, size: 100, depth: 30, rot: -5 },
        { src: "assets/sprites/rouge/rh-seigneur_forge.png", x: 94, y: 32, size: 130, depth: 42, rot: 5 },
        { src: "assets/sprites/rouge/rh-seraphine.png", x: 5, y: 26, size: 100, depth: 24, rot: 6 },
        { src: "assets/sprites/rouge/rh-reine_givre.png", x: 93, y: 80, size: 110, depth: 46, rot: -4 },
      ],
    },
    {
      slug: "onepixel",
      title: "ONE PIXEL",
      subtitle: "Beyond the Color",
      genre: "Collection",
      dev: "firetaleshy",
      team: [{ id: "firetaleshy", role: "dev" }],
      description:
        "Un jeu de collection où chaque pixel est généré pour toi seul : une infinité de pixels, 20 raretés, 38 pioches, des frappes critiques et des événements aléatoires pour la chance, et 608 légendes à trouver, en pyramide, jusqu'au pixel AU-DELÀ.",
      story: [
        "Appuie sur Générer : ta pioche frappe, les pixels défilent, ralentissent… et la rareté du tien claque en grand à l'écran. Sa silhouette, sa texture, ses couleurs et son nom sont tirés d'une graine : il en existe une infinité, tous différents.",
        "Vingt raretés, du Commun (1 sur 2) au Transcendant (1 sur 150 000), puis Céleste, Astral, Cosmique, Éternel, Primordial, Infini, ONE (1 sur 300 milliards)… et cinq raretés absolues, Paradoxe, Multivers, Néant Absolu, OMÉGA et AU-DELÀ (1 sur 1 milliard de milliards), où la réalité se fissure à l'écran. Au-delà de Transcendant, il n'existe que 608 pixels, nommés et toujours identiques, rangés en pyramide : 233 Célestes, 144 Astraux… 2 OMÉGA et un seul AU-DELÀ.",
        "Ta chance, c'est ta pioche (38 pioches, du bois à la Pioche AU-DELÀ) multipliée par la frappe de chaque tirage, jusqu'au méga critique ×25, et par les événements surprises : pluie de chance, filon doré, éclipse, pluie de météorites, alignement cosmique. Fusionne 4 pixels pour en obtenir un nouveau (4 de la même rareté montent d'un cran), garde tes favoris, remplis ta vitrine et grimpe au classement mondial. Le site du jeu (firetaleshy.github.io/OnePixel) propose une démo.",
      ],
      facts: ["Pixels infinis", "20 raretés, 608 légendes", "Frappes et événements", "Classement mondial"],
      tips: [
        { title: "Pour bien débuter", items: [
          "Génère sans t'arrêter : chaque pixel rapporte des crédits, plus il est rare plus il vaut cher.",
          "Achète ta pioche suivante dès que la barre sous le bouton est pleine : c'est la base de ta chance, que la frappe de chaque tirage multiplie encore.",
          "Touche ton pixel pour ouvrir sa fiche : mets en favori ceux que tu veux garder, ils ne seront jamais recyclés ni fusionnés.",
        ] },
        { title: "Chaque jour", items: [
          "Le pixel du jour n'existe que 24 heures : une chance sur 300 à chaque tirage.",
          "Réussis la chasse aux couleurs (5 pixels d'une couleur) et une fusion pour gagner 1 200 crédits.",
          "Enchaîne les tirages sans traîner : ton combo grimpe jusqu'à 50 et double tes crédits.",
          "Quand un événement arrive (barre colorée au-dessus du pixel), joue à fond : ta chance est multipliée jusqu'à ×25 pendant quelques secondes.",
        ] },
        { title: "Pour progresser", items: [
          "Collection pleine ? ⚡ Fusion express fusionne d'un coup tous tes Communs, Peu communs et Rares, en cascade.",
          "Regarde les fusions proposées : 4 pixels de la même rareté donnent la rareté au-dessus.",
          "Recycle tes Communs en un clic quand ta collection se remplit, et agrandis ton Coffre à l'Atelier.",
          "Les légendes apparaissent en silhouettes dans le Panthéon de ta collection : avec une bonne pioche, elles finissent par tomber.",
          "Remplis ta vitrine de 10 pixels : c'est elle que les autres joueurs voient dans le classement.",
        ] },
      ],
      showcase: [
        {
          title: "Vingt raretés",
          intro: "Les chances avec la pioche de départ. Ta pioche les multiplie toutes, à chaque tirage.",
          kind: "perks",
          items: [
            { name: "AU-DELÀ · OMÉGA · Néant Absolu · Multivers · Paradoxe", tag: "1/1 Qi → 1/5 T", text: "Les raretés absolues : 8, 5, 3, 2 puis un seul pixel. La réalité se fissure." },
            { name: "ONE · Infini · Primordial", tag: "1/300 Md → 1/5 Md", text: "ONE, Ouroboros, Genèse… les légendes des origines." },
            { name: "Éternel · Cosmique · Astral · Céleste", tag: "1/600 M → 1/1,2 M", text: "521 légendes : 55 Éternels, 89 Cosmiques, 144 Astraux, 233 Célestes." },
            { name: "Transcendant · Divin · Mythique", tag: "1/150 000 → 1/4 000", text: "Saut hyperspatial, plumes divines, rayons arc-en-ciel." },
            { name: "Légendaire → Commun", tag: "1/2 000 → 1/2", text: "La base infinie de ta collection." },
          ],
        },
        {
          title: "Quelques légendes et pixels",
          kind: "roster",
          items: [
            { img: "assets/sprites/op-one.png", name: "ONE", tag: "ONE", sub: "Légende 20 / 608" },
            { img: "assets/sprites/op-ouroboros.png", name: "Ouroboros", tag: "Infini", sub: "Légende 33 / 608" },
            { img: "assets/sprites/op-chronos.png", name: "Chronos", tag: "Éternel", sub: "Légende" },
            { img: "assets/sprites/op-orion.png", name: "Orion", tag: "Astral", sub: "Légende" },
            { img: "assets/sprites/op-transcendant.png", name: "Ω Rivtayx", tag: "Transcendant", sub: "Généré" },
            { img: "assets/sprites/op-divin.png", name: "Saint Bondramxaor", tag: "Divin", sub: "Généré" },
          ],
        },
        {
          title: "Trente-huit pioches",
          kind: "roster",
          items: [
            { img: "assets/sprites/op-pick-or.png", name: "Pioche en or", tag: "×5", sub: "2 000 crédits" },
            { img: "assets/sprites/op-pick-neon.png", name: "Pioche néon", tag: "×100", sub: "40 000 crédits" },
            { img: "assets/sprites/op-pick-one.png", name: "Pioche ONE", tag: "×15 Md", sub: "Puis 8 pioches absolues" },
          ],
        },
      ],
      gif: "assets/games/onepixel.gif",
      video: "assets/games/onepixel.mp4",
      poster: "assets/games/onepixel-poster.jpg",
      url: "https://firetaleshy.github.io/OnePixel/play/",
      gallery: [
        { src: "assets/sprites/op-one.png", name: "ONE" },
        { src: "assets/sprites/op-ouroboros.png", name: "Ouroboros" },
        { src: "assets/sprites/op-chronos.png", name: "Chronos" },
        { src: "assets/sprites/op-orion.png", name: "Orion" },
        { src: "assets/sprites/op-transcendant.png", name: "Ω Rivtayx" },
        { src: "assets/sprites/op-divin.png", name: "Saint Bondramxaor" },
        { src: "assets/sprites/op-mythique.png", name: "Ancestral Aevquaum Indigo" },
        { src: "assets/sprites/op-pick-one.png", name: "Pioche ONE" },
      ],
      sprites: [
        { src: "assets/sprites/rouge/op-one.png", x: 6, y: 72, size: 100, depth: 30, rot: -5 },
        { src: "assets/sprites/rouge/op-pick-neon.png", x: 94, y: 32, size: 120, depth: 42, rot: 5 },
        { src: "assets/sprites/rouge/op-ouroboros.png", x: 5, y: 26, size: 90, depth: 24, rot: 6 },
        { src: "assets/sprites/rouge/op-chronos.png", x: 93, y: 80, size: 100, depth: 46, rot: -4 },
      ],
    },
  ],

  faq: [
    {
      q: "Où trouver des conseils pour progresser dans un jeu ?",
      a: "Sur la page de chaque jeu, la section « Aide aux joueurs » réunit des conseils pour bien débuter, pour la partie en cours et pour aller plus loin.",
    },
    {
      q: "Est-ce que GameBank suit ce que je fais sur le site ?",
      a: "Le site compte les pages vues et les jeux lancés pour savoir ce qui plaît, sans ton nom, ton e-mail ni ton adresse IP : ton navigateur garde seulement un numéro tiré au hasard. Si ton navigateur demande de ne pas être suivi, rien n'est compté. Si tu as un compte, l'équipe voit la date de ta dernière visite.",
    },
    {
      q: "Faut-il installer quelque chose ?",
      a: "Non. Tous les jeux se lancent directement dans le navigateur : le bouton Jouer ouvre le jeu dans un nouvel onglet.",
    },
    {
      q: "Les jeux sont-ils gratuits ?",
      a: "Oui, tous les jeux de GameBank sont gratuits, sans compte à créer pour le site.",
    },
    {
      q: "Peut-on jouer sur mobile ?",
      a: "Oui, les jeux sont pensés pour PC et mobile. Sur téléphone, mets l'écran en paysage si le jeu te le propose : tu verras plus de carte.",
    },
    {
      q: "Le jeu est lent ou ne se lance pas, que faire ?",
      a: "Recharge l'onglet, mets ton navigateur à jour et ferme les onglets lourds. Si ça bloque encore, essaie un autre navigateur (Chrome, Firefox, Safari ou Edge).",
    },
    {
      q: "Qui a fait quoi ?",
      a: "YokusoTD a été fait par Wyzan et FireTalesHy. Pechadophin est de FireTalesHy, avec l'aide de sacha9214 et cocobat. Rap Manager est de FireTalesHy, avec l'aide de Wyzan et cocobat. CookFactory, RIFT HUNTER et ONE PIXEL sont de FireTalesHy.",
    },
  ],
};

/* Ordre des jeux partout sur le site : ces quatre d'abord, puis les autres dans l'ordre du fichier. */
(() => {
  const FIRST = ["onepixel", "yokusotd", "pechadophin", "rapmanager"];
  const rank = (g) => { const i = FIRST.indexOf(g.slug); return i < 0 ? FIRST.length : i; };
  const pos = new Map(window.SITE.games.map((g, i) => [g, i]));
  window.SITE.games.sort((a, b) => rank(a) - rank(b) || pos.get(a) - pos.get(b));
})();
