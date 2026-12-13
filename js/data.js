/*
 * Contenu du site : c'est le seul fichier à modifier pour changer les pseudos,
 * les photos de profil, les jeux, leurs pages, les sprites du fond ou la FAQ.
 *
 * players : les devs. `games` liste les identifiants (slug) de leurs jeux.
 *   avatar  : chemin d'une image. Vide ("") = monogramme généré.
 *   github  : lien du profil GitHub, youtube : lien de la chaîne (vide = rien affiché).
 *
 * games : une entrée = une carte sur l'accueil + une page `<slug>.html`.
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

  players: [
    {
      id: "wyzan",
      pseudo: "Wyzan",
      avatar: "assets/avatars/wyzan.jpg",
      role: "Créateur de YokusoTD",
      bio: "Pixel art, shaders et tower defense : Wyzan construit la Porte des Oni, sa carte, ses héros et ses vagues.",
      github: "",
      youtube: "",
      games: ["yokusotd"],
    },
    {
      id: "firetaleshy",
      pseudo: "FireTalesHy",
      avatar: "assets/avatars/firetaleshy.jpg",
      role: "Créateur de Pechadophin, Rap Manager & CookFactory",
      bio: "Des dauphins qui prennent le pouvoir, un label de rap à faire grimper au classement, un restaurant de cuisine du monde : FireTalesHy mélange plateforme et gestion.",
      github: "https://github.com/FireTalesHy",
      youtube: "https://www.youtube.com/@firetaleshioff",
      games: ["pechadophin", "rapmanager", "cookfactory"],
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
      description:
        "Des hordes d'Oni descendent de la montagne vers les sanctuaires. Pose tes cinq héros où tu veux et tiens la porte.",
      story: [
        "Les Oni arrivent par vagues et ne s'arrêtent pas aux portes du sanctuaire. Tu poses tes cinq héros sur la carte, là où tu penses qu'ils tiendront le plus longtemps.",
        "Le jeu est en pixel art, relevé par des shaders pour les flammes, les lueurs et les coups. Vingt niveaux sur deux cartes t'attendent.",
      ],
      facts: ["Pixel art & shaders", "20 niveaux, 2 cartes", "5 héros", "PC et mobile"],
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
      description:
        "Les dauphins ont pris le pouvoir et le pêcheur a perdu son pantalon. Six mondes générés à chaque partie, des boss et des duels en ligne.",
      story: [
        "Tu joues le pêcheur. Les dauphins ont renversé l'ordre des choses et il ne te reste qu'à avancer, sauter et survivre.",
        "Les six mondes sont générés à chaque partie : aucune run ne ressemble à la précédente. Des boss te barrent la route, et tu peux défier d'autres joueurs en duel en ligne.",
      ],
      facts: ["6 mondes générés", "Boss", "Duels en ligne", "PC et mobile"],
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
      description:
        "Dirige un label de rap français : signe des artistes, sors singles et albums, et emmène ton rappeur au N°1 du classement live.",
      story: [
        "Tu diriges un label de rap français. Tu signes tes artistes, tu choisis quoi sortir et quand, et tu surveilles les chiffres.",
        "Singles, albums, classement en direct : l'objectif de la saison 2027 est de placer ton rappeur en tête.",
      ],
      facts: ["Label de rap français", "Singles et albums", "Classement live", "PC et mobile"],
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
      description:
        "Ouvre ton restaurant de cuisine du monde : invente tes recettes, monte de niveau et choisis tes cartes d'amélioration, fidélise tes habitués et donne un coup de main en cuisine.",
      story: [
        "Tu reprends un petit restaurant. Dans le labo, tu composes tes plats : base, protéine, technique de cuisson, légumes, sauce et garnitures. Chaque recette reçoit une note, un nom et un prix conseillé.",
        "Pendant le service, tout se joue en direct, pièce par pièce : la salle, la cuisine, le bar et ton bureau. Les clients parlent, certains deviennent des habitués, et tu peux toi-même couper, retourner, frire ou remuer dans des mini-jeux.",
        "À chaque niveau, tu choisis une carte parmi trois : commune, rare, épique ou légendaire. Combos, objectifs du jour, clients dorés et coffre du soir : 60 classiques et 12 recettes légendaires attendent d'être découverts.",
      ],
      facts: ["14 cuisines, 99 ingrédients", "60 classiques et 12 légendes", "31 cartes à collectionner", "Plats en pixel art animés"],
      gif: "assets/games/cookfactory.gif",
      poster: "assets/games/cookfactory-poster.jpg",
      url: "play/cookfactory/",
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
  ],

  faq: [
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
      a: "Wyzan a créé YokusoTD. FireTalesHy a créé Pechadophin, Rap Manager et CookFactory.",
    },
  ],
};
