/*
 * Contenu du site : c'est le seul fichier à modifier pour changer les pseudos,
 * les photos de profil, les jeux, leurs pages ou les sprites du fond.
 *
 * players : les devs. `games` liste les identifiants (slug) de leurs jeux.
 *   avatar  : chemin d'une image. Vide ("") = monogramme généré.
 *   github  : lien du profil GitHub, youtube : lien de la chaîne (vide = rien affiché).
 *   sprites : éléments rouges (assets/sprites/rouge/) qui flottent sur l'accueil (x / y en % de l'écran,
 *             size en px, depth = force de la parallaxe, rot = inclinaison).
 *
 * games : une entrée = une carte sur l'accueil + une page `<slug>.html`.
 *   url      : lien du bouton Jouer.
 *   gif      : extrait de gameplay. poster : image légère affichée avant le GIF.
 *   facts    : puces « en bref ».
 *   gallery  : sprites du jeu en couleurs d'origine, affichés sur sa page.
 *   sprites  : décor flottant de la page du jeu (versions rouges).
 */
window.SITE = {
  name: "GameBank",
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
      sprites: [
        { src: "assets/sprites/rouge/yk-hydra.png", x: 4, y: 64, size: 300, depth: 26, rot: -6 },
        { src: "assets/sprites/rouge/yk-oni-king.png", x: 50, y: 64, size: 140, depth: 38, rot: 8 },
        { src: "assets/sprites/rouge/yk-samurai.png", x: 3, y: 30, size: 200, depth: 18, rot: -10 },
        { src: "assets/sprites/rouge/yk-spirit.png", x: 41, y: 72, size: 90, depth: 50, rot: 12 },
        { src: "assets/sprites/rouge/yk-mage.png", x: 30, y: 46, size: 190, depth: 30, rot: 4 },
        { src: "assets/sprites/rouge/yk-oni-white.png", x: 14, y: 40, size: 130, depth: 44, rot: -4 },
      ],
    },
    {
      id: "firetaleshy",
      pseudo: "FireTalesHy",
      avatar: "assets/avatars/firetaleshy.jpg",
      role: "Créateur de Pechadophin & Rap Manager",
      bio: "Des dauphins qui prennent le pouvoir, un label de rap à faire grimper au classement : FireTalesHy mélange plateforme et gestion.",
      github: "https://github.com/FireTalesHy",
      youtube: "https://www.youtube.com/@firetaleshioff",
      games: ["pechadophin", "rapmanager"],
      sprites: [
        { src: "assets/sprites/rouge/pe-shark.png", x: 86, y: 40, size: 240, depth: 24, rot: 8 },
        { src: "assets/sprites/rouge/pe-dolphin.png", x: 54, y: 30, size: 190, depth: 42, rot: -12 },
        { src: "assets/sprites/rouge/pe-dolphin-2.png", x: 86, y: 52, size: 170, depth: 34, rot: 14 },
        { src: "assets/sprites/rouge/pe-fisher.png", x: 60, y: 70, size: 130, depth: 48, rot: -6 },
        { src: "assets/sprites/rouge/pe-jelly.png", x: 90, y: 22, size: 120, depth: 56, rot: 6 },
        { src: "assets/sprites/rouge/rm-artist-2.png", x: 78, y: 76, size: 150, depth: 30, rot: 8 },
        { src: "assets/sprites/rouge/rm-artist-3.png", x: 56, y: 88, size: 110, depth: 40, rot: -10 },
        { src: "assets/sprites/rouge/pe-heart.png", x: 95, y: 90, size: 70, depth: 60, rot: 10 },
      ],
    },
  ],

  games: [
    {
      slug: "yokusotd",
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
      sprites: [
        { src: "assets/sprites/rouge/yk-hydra.png", x: 6, y: 78, size: 280, depth: 26, rot: -6 },
        { src: "assets/sprites/rouge/yk-oni-king.png", x: 94, y: 30, size: 170, depth: 38, rot: 8 },
        { src: "assets/sprites/rouge/yk-samurai.png", x: 4, y: 26, size: 200, depth: 18, rot: -10 },
        { src: "assets/sprites/rouge/yk-spirit.png", x: 92, y: 82, size: 90, depth: 50, rot: 12 },
        { src: "assets/sprites/rouge/yk-fire.png", x: 88, y: 58, size: 200, depth: 30, rot: 4 },
      ],
    },
    {
      slug: "pechadophin",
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
      sprites: [
        { src: "assets/sprites/rouge/pe-shark.png", x: 92, y: 74, size: 250, depth: 24, rot: 8 },
        { src: "assets/sprites/rouge/pe-dolphin.png", x: 6, y: 34, size: 200, depth: 42, rot: -12 },
        { src: "assets/sprites/rouge/pe-fisher.png", x: 5, y: 80, size: 130, depth: 48, rot: -6 },
        { src: "assets/sprites/rouge/pe-jelly.png", x: 92, y: 24, size: 130, depth: 56, rot: 6 },
        { src: "assets/sprites/rouge/pe-heart.png", x: 50, y: 94, size: 70, depth: 60, rot: 10 },
      ],
    },
    {
      slug: "rapmanager",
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
      sprites: [
        { src: "assets/sprites/rouge/rm-artist-2.png", x: 6, y: 70, size: 170, depth: 30, rot: 8 },
        { src: "assets/sprites/rouge/rm-artist-3.png", x: 94, y: 36, size: 150, depth: 40, rot: -10 },
        { src: "assets/sprites/rouge/rm-artist-5.png", x: 5, y: 26, size: 140, depth: 24, rot: -6 },
        { src: "assets/sprites/rouge/rm-artist-1.png", x: 93, y: 80, size: 150, depth: 46, rot: 7 },
      ],
    },
  ],

  faq: [
    {
      q: "Faut-il installer quelque chose ?",
      a: "Non. Les trois jeux se lancent directement dans le navigateur : le bouton Jouer ouvre le jeu dans un nouvel onglet.",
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
      a: "Wyzan a créé YokusoTD. FireTalesHy a créé Pechadophin et Rap Manager.",
    },
  ],
};
