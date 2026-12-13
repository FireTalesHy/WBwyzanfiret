/*
 * CookFactory — ce que disent les clients, l'équipe et la mentore.
 * {plat}, {boisson}, {nom}, {chef} sont remplacés au moment de parler.
 */
window.CF_LINES = (() => {
  "use strict";
  const C = {
    arrive: {
      _: ["Ça sent bon ici !", "Une table, s'il vous plaît.", "On m'a parlé de cet endroit.", "Bonjour !", "Il reste de la place ?", "J'ai une faim de loup."],
      etudiant: ["Y a des menus pas chers ?", "Entre deux cours, vite fait !", "Mes potes m'ont dit que c'était bon."],
      famille: ["Les enfants, on reste groupés !", "Une table pour toute la famille ?", "Pas de bêtises à table, hein !"],
      couple: ["Une table pour deux, en amoureux.", "C'est notre anniversaire !", "Un coin calme, si possible."],
      touriste: ["Bonjour ! Euh… table ?", "J'ai vu ce restaurant sur une carte !", "Quelle jolie salle !"],
      gourmet: ["Voyons si la réputation est méritée.", "J'espère que le chef a du talent.", "Je n'ai pas fait ce détour pour rien."],
      critique: ["Hm. Une table. Seul.", "Je prendrai des notes, comme toujours.", "Montrez-moi ce que vous savez faire."],
      vip: ["Pas de photos, merci.", "On m'a dit que c'était l'endroit à la mode.", "Une table discrète, s'il vous plaît."],
    },
    waitTable: ["C'est encore long ?", "On attend depuis un moment…", "Il n'y a vraiment plus de place ?", "Je commence à avoir faim…"],
    reading: ["Hmm, tout a l'air bon…", "J'hésite entre deux plats.", "Qu'est-ce que tu prends, toi ?", "Oh, ça a l'air intéressant !", "Ils ont de belles photos sur la carte."],
    waitOrder: ["Euh… on peut commander ?", "Monsieur ! Madame !", "Quelqu'un va venir ?", "On est prêts à commander !"],
    order: ["Pour moi, {plat} !", "Je vais prendre {plat}.", "{plat}, s'il vous plaît.", "On m'a conseillé {plat}.", "Allez, {plat} !"],
    orderDrink: ["Et un {boisson} avec ça.", "Un {boisson} pour accompagner."],
    waitFood: ["Ça arrive bientôt ?", "Mon ventre gargouille…", "Ils sont débordés en cuisine ?", "J'espère que ça vaut l'attente."],
    served: ["Ça a l'air délicieux !", "Waouh, quelle présentation !", "Enfin ! Merci !", "Ça sent incroyablement bon.", "Bon appétit à tous !"],
    tasteGreat: ["Un délice !", "C'est divin…", "Mes compliments au chef !", "Je n'ai jamais rien mangé d'aussi bon !", "Il faut que je revienne !"],
    tasteGood: ["C'est très bon.", "Pas mal du tout !", "Bien assaisonné.", "Je me régale."],
    tasteMeh: ["Mouais…", "C'est correct.", "Un peu fade, non ?", "J'ai connu mieux."],
    tasteBad: ["Beurk…", "C'est pas cuit, ça ?", "Bof bof bof.", "Je ne finirai pas."],
    chat: ["Tu as vu la déco ?", "J'adore cet endroit.", "On revient la semaine prochaine ?", "Ils ont vraiment une grande carte.", "Tu as goûté le mien ?", "Il fait bon ici.", "C'est le meilleur resto du quartier.", "Je vais le noter sur mon blog."],
    payGreat: ["Merci, c'était parfait !", "Gardez la monnaie !", "On reviendra, promis !", "Bravo au chef !"],
    payGood: ["Merci, au revoir !", "C'était bien, merci.", "Bonne soirée !"],
    payMeh: ["Bon… au revoir.", "C'était un peu cher.", "Merci quand même."],
    payBad: ["Plus jamais.", "Quelle déception.", "Je vais laisser un avis…"],
    angry: ["On s'en va !", "Ça suffit, on part !", "C'est inadmissible !", "Je vais manger ailleurs !", "Une heure pour rien !"],
    becomeRegular: ["Je reviendrai, c'est sûr !", "Je crois que j'ai trouvé ma cantine.", "À très vite !"],
  };
  const REG = {
    arrive: ["Bonjour, {chef} ! C'est encore moi !", "Ma table habituelle est libre ?", "Je ne pouvais pas rester loin !", "Coucou l'équipe !"],
    order: ["Comme d'habitude : {plat} !", "Mon {plat} préféré, s'il vous plaît.", "Vous savez ce que je veux : {plat} !"],
    pay: ["À demain, {chef} !", "Toujours aussi bon !", "Je parle de vous à tout le monde !"],
    sad: ["Ça ne ressemble pas à d'habitude…", "Vous avez changé le chef ?"],
  };
  const S = {
    cookStart: ["Un {plat}, c'est parti !", "Je m'en occupe !", "Ça chauffe !", "Attention, chaud devant !", "{plat} en cuisson !"],
    cookDone: ["Ça part ! Service !", "{plat} prêt !", "Envoyé !", "À la passe !"],
    passFull: ["La passe est pleine !", "Les serveurs, on se bouge !"],
    waiterOrder: ["C'est noté !", "Très bon choix.", "Je transmets en cuisine.", "Excellent choix !"],
    waiterServe: ["Et voilà, bon appétit !", "Attention, l'assiette est chaude.", "Régalez-vous !", "Votre {plat} !"],
    waiterClean: ["Je débarrasse !", "Une table de libre !"],
    barMake: ["Un {boisson}, un !", "Et ça secoue !", "Glaçons, citron…", "Je vous prépare ça."],
    tired: ["Je n'en peux plus…", "Une petite pause ?", "J'ai mal aux pieds…", "Encore combien de couverts ?"],
    boost: ["Oui chef !", "On accélère !", "À fond !", "C'est parti !"],
    idle: ["Calme plat…", "Qui veut un café ?", "J'aiguise mes couteaux.", "Tout est propre !", "Prêt pour le rush."],
    miniGreat: ["Quelle maîtrise, chef !", "Magnifique geste !", "On apprend avec vous !"],
    miniOk: ["Merci du coup de main !", "Pas mal du tout, chef."],
    miniBad: ["Euh… je vais rattraper ça.", "On va dire que c'est rustique."],
  };
  // la mentore : Chef Mireille
  const MENTOR = {
    name: "Chef Mireille",
    open: ["Allez, on ouvre ! Garde un œil sur la salle et sur la cuisine.", "Le service commence. Je compte sur toi !"],
    firstAngry: ["Aïe, des clients partis fâchés. Offre un verre aux impatients : clique sur eux dans la Salle.", "Quand un client attend trop, sa jauge devient rouge. Un verre offert lui redonne de la patience."],
    critic: ["Le critique gastronomique est dans la salle ! Soigne son assiette : un coup de main en cuisine fera la différence.", "Attention, le critique est là. Son avis compte quatre fois plus."],
    vip: ["Une célébrité vient d'entrer ! Si elle repart ravie, toute la ville en parlera.", "Une star dans ta salle ! Elle paie bien, mais elle est exigeante."],
    regular: ["Tu as un nouvel habitué ! Retrouve-le dans le carnet, au Bureau.", "Un client fidèle ! Plus il revient, plus il t'aime… et plus il en parle autour de lui."],
    passFull: ["La passe déborde : il te faut un serveur de plus.", "Les plats refroidissent sur la passe. Pense à embaucher un serveur."],
    broke: ["Les caisses sont vides ! Vérifie tes prix et tes salaires au Bureau.", "Attention à l'argent : un salaire de trop peut couler la maison."],
    goodDay: ["Belle journée ! Tes clients sont ravis.", "Bravo, ça c'est du service !"],
    badDay: ["Journée difficile… Regarde le bilan : il y a toujours une leçon.", "Courage. Demain sera meilleur, avec un peu d'organisation."],
  };
  const EVENTS = {
    vip: { title: "Une célébrité en ville", text: "On raconte qu'une star passera ce soir. Si elle se régale, ta réputation va s'envoler." },
    touristes: { title: "Bus de touristes", text: "Un car de touristes s'arrête vers 13 h. Prépare-toi à un rush de grandes tablées !" },
    critique: { title: "Le critique est attendu", text: "Le critique gastronomique a réservé pour 20 h. Il faudra être parfait." },
    happyhour: { title: "Happy hour au bar", text: "De 18 h à 20 h, les clients commandent plus de boissons et arrivent plus nombreux." },
    pluie: { title: "Jour de pluie", text: "Il pleut des cordes : moins de clients, mais ils sont plus patients." },
    marche: { title: "Jour de marché", text: "Le marché bat son plein : les ingrédients coûtent 30 % moins cher aujourd'hui." },
  };
  const TRAITS = [
    { id: "gourmand", name: "gourmand·e", desc: "Commande souvent un dessert… enfin, un deuxième plat.", effect: "2 plats parfois" },
    { id: "presse", name: "pressé·e", desc: "N'aime pas attendre.", effect: "patience -30 %" },
    { id: "bavard", name: "bavard·e", desc: "Parle à tout le monde, et de toi en bien.", effect: "réputation +" },
    { id: "genereux", name: "généreux·se", desc: "Laisse de gros pourboires.", effect: "pourboires x2" },
    { id: "difficile", name: "difficile", desc: "Très exigeant·e sur la qualité.", effect: "exigence +" },
    { id: "fidele", name: "fidèle", desc: "Vient presque tous les jours.", effect: "visites +" },
  ];
  return { C, REG, S, MENTOR, EVENTS, TRAITS };
})();
