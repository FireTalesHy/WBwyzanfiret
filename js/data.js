/*
 * Contenu du site : c'est le seul fichier à modifier pour changer les pseudos,
 * les photos de profil, les jeux, leurs pages ou la FAQ.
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
