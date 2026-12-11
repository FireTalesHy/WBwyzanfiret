/*
 * Contenu du site : c'est le seul fichier à modifier pour changer les pseudos,
 * les photos de profil, les jeux ou les sprites du fond.
 *
 * avatar : chemin d'une image (ex. "assets/avatars/moi.png").
 *          Laisser vide ("") pour afficher un monogramme généré.
 * sprites : éléments de gameplay qui flottent derrière le verre.
 *          x / y en % de l'écran, size en px, depth = force de la parallaxe.
 */
window.SITE = {
  players: [
    {
      id: "p1",
      label: "Joueur 01",
      pseudo: "Wyzan",
      avatar: "assets/avatars/wyzan.jpg",
      role: "Créateur de YokusoTD",
      games: [
        {
          title: "YokusoTD",
          subtitle: "La Porte des Oni",
          genre: "Tower defense",
          description:
            "Des hordes d'Oni descendent de la montagne vers les sanctuaires. Pose tes cinq héros où tu veux et tiens la porte.",
          facts: ["Pixel art & shaders", "20 niveaux, 2 cartes", "PC et mobile"],
          gif: "assets/games/yokusotd.gif",
          url: "https://firetaleshy.github.io/YokusoTD/",
        },
      ],
      sprites: [
        { src: "assets/sprites/yk-hydra.png", x: 4, y: 64, size: 300, depth: 26, rot: -6 },
        { src: "assets/sprites/yk-oni-king.png", x: 50, y: 64, size: 140, depth: 38, rot: 8 },
        { src: "assets/sprites/yk-samurai.png", x: 3, y: 30, size: 200, depth: 18, rot: -10 },
        { src: "assets/sprites/yk-spirit.png", x: 41, y: 72, size: 90, depth: 50, rot: 12 },
        { src: "assets/sprites/yk-mage.png", x: 30, y: 46, size: 190, depth: 30, rot: 4 },
        { src: "assets/sprites/yk-oni-white.png", x: 14, y: 40, size: 130, depth: 44, rot: -4 },
      ],
    },
    {
      id: "p2",
      label: "Joueur 02",
      pseudo: "FireTalesHy",
      avatar: "assets/avatars/firetaleshy.jpg",
      role: "Créateur de Pechadophin & Rap Manager",
      games: [
        {
          title: "Pechadophin",
          subtitle: "Feel update",
          genre: "Plateformer",
          description:
            "Les dauphins ont pris le pouvoir et le pêcheur a perdu son pantalon. Six mondes générés à chaque partie, des boss et des duels en ligne.",
          gif: "assets/games/pechadophin.gif",
          url: "https://pechadophin.vercel.app/",
        },
        {
          title: "Rap Manager",
          subtitle: "Saison 2027",
          genre: "Gestion",
          description:
            "Dirige un label de rap français : signe des artistes, sors singles et albums, et emmène ton rappeur au N°1 du classement live.",
          gif: "assets/games/rapmanager.gif",
          url: "https://firetaleshy.github.io/RapManager/",
        },
      ],
      sprites: [
        { src: "assets/sprites/pe-shark.png", x: 86, y: 40, size: 240, depth: 24, rot: 8 },
        { src: "assets/sprites/pe-dolphin.png", x: 54, y: 30, size: 190, depth: 42, rot: -12 },
        { src: "assets/sprites/pe-dolphin-2.png", x: 86, y: 52, size: 170, depth: 34, rot: 14 },
        { src: "assets/sprites/pe-fisher.png", x: 60, y: 70, size: 130, depth: 48, rot: -6 },
        { src: "assets/sprites/pe-jelly.png", x: 90, y: 22, size: 120, depth: 56, rot: 6 },
        { src: "assets/sprites/rm-artist-2.png", x: 78, y: 76, size: 150, depth: 30, rot: 8 },
        { src: "assets/sprites/rm-artist-3.png", x: 56, y: 88, size: 110, depth: 40, rot: -10 },
        { src: "assets/sprites/pe-heart.png", x: 95, y: 90, size: 70, depth: 60, rot: 10 },
      ],
    },
  ],
};
