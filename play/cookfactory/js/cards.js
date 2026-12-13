/*
 * CookFactory — cartes d'amélioration.
 * À chaque niveau, le joueur choisit 1 carte parmi 3. Les effets se cumulent
 * (jusqu'au maximum de la carte). Les paquets s'achètent aussi au bureau.
 */
window.CF_CARDS = (() => {
  "use strict";
  const RAR = {
    commune: { name: "Commune", w: 60, color: "#b98a52" },
    rare: { name: "Rare", w: 28, color: "#3d7bd6" },
    epique: { name: "Épique", w: 10, color: "#9b4cd6" },
    legendaire: { name: "Légendaire", w: 2.5, color: "#e0a81a" },
  };
  // familles : l'icône et la teinte de la carte
  const FAM = {
    brigade: { name: "Brigade", icon: "knife", tint: "#c8642e" },
    salle: { name: "Salle", icon: "table", tint: "#2f8a6c" },
    argent: { name: "Argent", icon: "coin", tint: "#c99c44" },
    geste: { name: "Coup de main", icon: "hand", tint: "#d6336c" },
    renom: { name: "Renommée", icon: "star", tint: "#5a6fd6" },
    temps: { name: "Temps", icon: "clock", tint: "#3d8fa6" },
  };
  const CARDS = [
    // ----- communes -----
    { id: "couteaux", r: "commune", f: "brigade", name: "Couteaux affûtés", desc: "Les plats cuisent 12 % plus vite.", fx: { cookSpeed: 0.12 }, max: 5 },
    { id: "baskets", r: "commune", f: "brigade", name: "Baskets de service", desc: "Les serveurs marchent 12 % plus vite.", fx: { waiterSpeed: 0.12 }, max: 5 },
    { id: "cafe", r: "commune", f: "brigade", name: "Café serré", desc: "L'équipe se fatigue 15 % moins vite.", fx: { fatigue: -0.15 }, max: 3 },
    { id: "bonbons", r: "commune", f: "salle", name: "Bonbons à l'accueil", desc: "Les clients sont 15 % plus patients.", fx: { patience: 0.15 }, max: 5 },
    { id: "nappes", r: "commune", f: "salle", name: "Nappes brodées", desc: "Satisfaction des clients +3.", fx: { sat: 3 }, max: 5 },
    { id: "fournisseur", r: "commune", f: "argent", name: "Fournisseur du marché", desc: "Les ingrédients coûtent 10 % de moins.", fx: { ingCost: -0.1 }, max: 4 },
    { id: "ardoise", r: "commune", f: "argent", name: "Ardoise du jour", desc: "Les plats rapportent 6 % de plus.", fx: { price: 0.06 }, max: 5 },
    { id: "pancarte", r: "commune", f: "salle", name: "Pancarte lumineuse", desc: "10 % de clients en plus.", fx: { arrivals: 0.1 }, max: 5 },
    { id: "tirelire", r: "commune", f: "argent", name: "Tirelire à pourboires", desc: "Pourboires +20 %.", fx: { tips: 0.2 }, max: 5 },
    { id: "shaker", r: "commune", f: "brigade", name: "Shaker chromé", desc: "Le barman prépare 20 % plus vite.", fx: { barSpeed: 0.2 }, max: 3 },
    { id: "sablier", r: "commune", f: "temps", name: "Sablier d'or", desc: "Le coup de fouet se recharge 20 % plus vite.", fx: { boostCd: -0.2 }, max: 3 },
    { id: "tablier", r: "commune", f: "renom", name: "Tablier fétiche", desc: "Expérience gagnée +10 %.", fx: { xp: 0.1 }, max: 5 },
    // ----- rares -----
    { id: "mandoline", r: "rare", f: "geste", name: "Mandoline de pro", desc: "Mini-jeux : les zones réussies sont 25 % plus larges.", fx: { miniZone: 0.25 }, max: 3 },
    { id: "toque", r: "rare", f: "geste", name: "Toque de concours", desc: "Les coups de main donnent 30 % de qualité en plus.", fx: { miniBonus: 0.3 }, max: 3 },
    { id: "bouche", r: "rare", f: "renom", name: "Bouche-à-oreille", desc: "Réputation gagnée +15 %.", fx: { rep: 0.15 }, max: 4 },
    { id: "jazz", r: "rare", f: "salle", name: "Playlist jazz", desc: "Les clients mangent 20 % plus vite et sont un peu plus heureux (+2).", fx: { eat: 0.2, sat: 2 }, max: 3 },
    { id: "caisse", r: "rare", f: "argent", name: "Caisse dorée", desc: "+2 € pour chaque client servi.", fx: { perClient: 2 }, max: 5 },
    { id: "rythme", r: "rare", f: "temps", name: "Rythme du rush", desc: "Combo maximal +2, et il dure 25 % plus longtemps.", fx: { comboMax: 2, comboTime: 0.25 }, max: 3 },
    { id: "carnet", r: "rare", f: "renom", name: "Carnet d'adresses", desc: "Habitués 40 % plus fréquents, et ils s'attachent plus vite.", fx: { regular: 0.4 }, max: 3 },
    { id: "dore", r: "rare", f: "argent", name: "Clientèle dorée", desc: "Les clients dorés viennent deux fois plus souvent.", fx: { gold: 1 }, max: 3 },
    { id: "de", r: "rare", f: "temps", name: "Dé du destin", desc: "+1 relance à chaque passage de niveau.", fx: { reroll: 1 }, max: 2 },
    { id: "livret", r: "rare", f: "argent", name: "Livret d'épargne", desc: "Chaque soir, +4 % d'intérêts sur la caisse (200 € au plus).", fx: { interest: 0.04 }, max: 3 },
    // ----- épiques -----
    { id: "fantome", r: "epique", f: "geste", name: "Sous-chef fantôme", desc: "25 % des plats reçoivent tout seuls un bon coup de main.", fx: { autoMini: 0.25 }, max: 3 },
    { id: "heuresup", r: "epique", f: "temps", name: "Heure sup'", desc: "Le service dure une heure de plus.", fx: { hours: 1 }, max: 2 },
    { id: "vitrine", r: "epique", f: "salle", name: "Vitrine gourmande", desc: "25 % de clients en plus, et 10 % plus patients.", fx: { arrivals: 0.25, patience: 0.1 }, max: 2 },
    { id: "influence", r: "epique", f: "renom", name: "Influenceuse", desc: "Des célébrités passent chaque jour et paient 50 % de plus.", fx: { vip: 1 }, max: 2 },
    { id: "formule", r: "epique", f: "argent", name: "Formule midi", desc: "Prix +12 % et 8 % de clients en plus.", fx: { price: 0.12, arrivals: 0.08 }, max: 2 },
    // ----- légendaires -----
    { id: "guide", r: "legendaire", f: "renom", name: "Étoile au guide", desc: "Tous les plats gagnent +10 de qualité.", fx: { quality: 10 }, max: 1 },
    { id: "horloge", r: "legendaire", f: "temps", name: "Horloge suspendue", desc: "Le temps du service passe 20 % plus lentement.", fx: { slowTime: 0.2 }, max: 1 },
    { id: "midas", r: "legendaire", f: "argent", name: "Toucher de Midas", desc: "Pourboires doublés et +5 € par client.", fx: { tips: 1, perClient: 5 }, max: 1 },
    { id: "double", r: "legendaire", f: "geste", name: "Double du chef", desc: "Chaque coup de main compte double.", fx: { miniDouble: 1 }, max: 1 },
  ];
  const BY = Object.fromEntries(CARDS.map((c) => [c.id, c]));

  // somme des effets des cartes possédées
  function mods(owned) {
    const M = { cookSpeed: 0, waiterSpeed: 0, barSpeed: 0, fatigue: 0, patience: 0, sat: 0, ingCost: 0, price: 0, arrivals: 0, tips: 0, boostCd: 0, xp: 0, miniZone: 0, miniBonus: 0, rep: 0, eat: 0, perClient: 0, comboMax: 0, comboTime: 0, regular: 0, gold: 0, reroll: 0, interest: 0, autoMini: 0, hours: 0, vip: 0, quality: 0, slowTime: 0, miniDouble: 0 };
    Object.entries(owned || {}).forEach(([id, n]) => {
      const c = BY[id];
      if (!c) return;
      Object.entries(c.fx).forEach(([k, v]) => { M[k] = (M[k] || 0) + v * n; });
    });
    return M;
  }

  // tirage de n cartes différentes, sans dépasser le maximum de chacune
  function roll(owned, n = 3, boost = 0) {
    const pool = CARDS.filter((c) => (owned[c.id] || 0) < c.max);
    const out = [];
    for (let k = 0; k < n && pool.length; k++) {
      const w = pool.map((c) => RAR[c.r].w * (c.r === "commune" ? Math.max(0.25, 1 - boost) : 1 + boost * (c.r === "rare" ? 1.5 : c.r === "epique" ? 3 : 4)));
      let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
      for (; i < pool.length - 1; i++) { x -= w[i]; if (x <= 0) break; }
      out.push(pool[i]);
      pool.splice(i, 1);
    }
    return out;
  }

  // icônes en traits (SVG), une par famille
  const ICON = {
    knife: '<path d="M5 19 19 5c1 3 0 6-3 9l-4 4"/><path d="M5 19l3-1"/>',
    table: '<path d="M3 9h18M6 9v10M18 9v10M9 9l1-4h4l1 4"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.6-.9-1.6-1.3-2.7-1.2-1.5.1-2.5 1-2.3 2.1.3 1.5 4.6 1 4.9 2.8.2 1.2-1 2.2-2.6 2.2-1.2 0-2.2-.5-2.8-1.4M12 6.5v1.8M12 15.7v1.8"/>',
    hand: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6-5.5 6S6 18 5 15l-1.5-3.5a1.4 1.4 0 0 1 2.4-1.4L8 13"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  };
  return { RAR, FAM, CARDS, BY, mods, roll, ICON };
})();
