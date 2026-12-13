/*
 * CookFactory — logique du jeu : recettes, personnel, service en direct,
 * réputation, sauvegarde, et composition de l'image du restaurant.
 */
window.CFGame = (() => {
  "use strict";
  const D = window.CF_DATA, Wd = window.CFWorld, Dish = window.CFDish;
  const ING = Object.fromEntries(D.INGREDIENTS.map((i) => [i.id, i]));
  const TECH = Object.fromEntries(D.TECHNIQUES.map((t) => [t.id, t]));
  const DRK = Object.fromEntries(D.DRINKS.map((d) => [d.id, d]));
  const FUR = Object.fromEntries(D.FURNITURE.map((f) => [f.id, f]));
  const T = Wd.T;
  const SAVE_KEY = "cookfactory-save-v1";
  const OPEN_H = 11, LAST_H = 22, CLOSE_H = 23;
  const SEC_PER_HOUR = 20;           // 1 heure de jeu = 20 s de simulation
  const TEMPO = 1.33;                // la simulation tourne 33 % plus vite : un service dure environ 3 minutes
  const MAX_MENU = 6;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let uid = 1;
  const id = (p) => p + (uid++);

  /* ================= RECETTES ================= */
  const BASE_NAME = { riz: "Bol de riz", ramen: "Ramen", spaghetti: "Spaghetti", tortilla: "Tacos", pita: "Pita", naan: "Naan", pdt: "Pommes de terre", arborio: "Risotto", nouillesriz: "Nouilles de riz", salade: "Salade", polenta: "Polenta", crepes: "Crêpes" };
  const PROT_PHRASE = { poulet: "au poulet", boeuf: "au bœuf", porc: "au porc", saumon: "au saumon", crevettes: "aux crevettes", tofu: "au tofu", oeuf: "à l'œuf", agneau: "à l'agneau", poischiches: "aux pois chiches", canard: "au canard", thon: "au thon" };
  const VEG_PHRASE = { tomate: "aux tomates", oignon: "aux oignons rouges", poivron: "aux poivrons", champignon: "aux champignons", courgette: "aux courgettes", aubergine: "aux aubergines", avocat: "à l'avocat", carotte: "aux carottes", brocoli: "au brocoli", epinards: "aux épinards", mais: "au maïs", concombre: "au concombre", chou: "au chou rouge", haricots: "aux haricots noirs", mangue: "à la mangue", ananas: "à l'ananas" };
  const TECH_ADJ = { cru: "cru", grille: "grillé", saute: "sauté", frit: "frit", mijote: "mijoté", roti: "rôti", vapeur: "vapeur", flambe: "flambé" };
  const TECH_ADJ_PL = { cru: "crues", grille: "grillées", saute: "sautées", frit: "frites", mijote: "mijotées", roti: "rôties", vapeur: "vapeur", flambe: "flambées" };

  function autoName(r) {
    const b = BASE_NAME[r.base] || "Plat";
    if (r.proteine && r.proteine !== "aucune") {
      const plural = r.proteine === "crevettes" || r.proteine === "poischiches";
      const adj = plural ? TECH_ADJ_PL[r.tech] : TECH_ADJ[r.tech];
      let n = `${b} ${PROT_PHRASE[r.proteine]} ${adj}`;
      if (r.sauce && r.sauce !== "nosauce") n += `, ${ING[r.sauce].name.toLowerCase()}`;
      return n;
    }
    const veg = (r.legumes || [])[0];
    let n = veg ? `${b} ${VEG_PHRASE[veg] || "aux légumes"}` : b;
    if (r.sauce && r.sauce !== "nosauce") n += `, ${ING[r.sauce].name.toLowerCase()}`;
    return n;
  }

  function itemsOf(r) {
    return [r.base, r.proteine, r.sauce, ...(r.legumes || []), ...(r.garnitures || [])].filter((x) => x && ING[x]);
  }

  function matchLegend(r) {
    const has = new Set(itemsOf(r));
    return D.LEGENDS.find((l) =>
      l.need.base === r.base && l.need.proteine === r.proteine && l.need.tech === r.tech && l.need.sauce === r.sauce && l.need.items.every((i) => has.has(i)));
  }
  // Répertoire : les 60 classiques. La correspondance la plus précise (le plus d'éléments requis) l'emporte.
  function matchClassic(r) {
    const has = new Set(itemsOf(r));
    const ok = D.CLASSICS.filter((c) =>
      c.need.base === r.base && c.need.proteine === r.proteine && c.need.tech === r.tech && c.need.sauce === r.sauce && c.need.items.every((i) => has.has(i)));
    return ok.sort((a, b) => b.need.items.length - a.need.items.length)[0] || null;
  }
  function classicCloseness(r) {
    const has = new Set(itemsOf(r));
    let best = null, score = 0;
    D.CLASSICS.forEach((c) => {
      if (S && S.classics && S.classics.includes(c.id)) return;
      const need = [c.need.base, c.need.proteine, c.need.sauce, "tech:" + c.need.tech, ...c.need.items];
      const got = need.filter((n) => (n.startsWith("tech:") ? r.tech === n.slice(5) : has.has(n))).length / need.length;
      if (got > score) { score = got; best = c; }
    });
    return { classic: best, score };
  }
  function legendCloseness(r) {
    // part des éléments déjà réunis pour la légende la plus proche
    const has = new Set(itemsOf(r));
    let best = null, score = 0;
    D.LEGENDS.forEach((l) => {
      const need = [l.need.base, l.need.proteine, l.need.sauce, "tech:" + l.need.tech, ...l.need.items];
      const got = need.filter((n) => (n.startsWith("tech:") ? r.tech === n.slice(5) : has.has(n))).length / need.length;
      if (got > score) { score = got; best = l; }
    });
    return { legend: best, score };
  }

  function evaluate(r) {
    const items = itemsOf(r).map((i) => ING[i]);
    const notes = [];
    // cuisine dominante
    const cw = {};
    items.forEach((i) => i.c.forEach((c) => { cw[c] = (cw[c] || 0) + (i.cat === "proteine" || i.cat === "sauce" || i.cat === "base" ? 2 : 1); }));
    const cuisine = Object.entries(cw).sort((a, b) => b[1] - a[1])[0]?.[0] || "fr";
    const withC = items.filter((i) => i.c.length);
    const coherent = withC.filter((i) => i.c.includes(cuisine)).length / Math.max(1, withC.length);
    const harmony = Math.round(coherent * 25);

    // technique
    const fitV = (D.TECH_FIT[r.proteine] || D.TECH_FIT.aucune)[r.tech] ?? 0;
    const techPts = { 3: 20, 2: 13, 1: 6, 0: 0, [-1]: -8, [-2]: -18, [-3]: -18 }[fitV] ?? -60;
    if (fitV <= -9) notes.push({ bad: true, text: `${ING[r.proteine].name} cru : dangereux, aucun client n'en voudra.` });
    else if (fitV < 0) notes.push({ bad: true, text: `La technique « ${TECH[r.tech].name} » va mal avec ${ING[r.proteine].name.toLowerCase()}.` });
    else if (fitV === 3) notes.push({ good: true, text: `« ${TECH[r.tech].name} » sublime ${ING[r.proteine].name.toLowerCase()}.` });

    // équilibre des saveurs
    const prof = { sa: 0, su: 0, ac: 0, um: 0, ep: 0, gr: 0, fr: 0 };
    items.forEach((i) => Object.keys(prof).forEach((k) => { prof[k] += i.p[k]; }));
    if (r.tech === "frit") prof.gr += 2;
    if (r.tech === "grille" || r.tech === "roti") prof.um += 1;
    if (r.tech === "vapeur" || r.tech === "cru") prof.fr += 1;
    const dims = Object.values(prof).filter((v) => v >= 2).length;
    let balance = Math.min(15, dims * 3);
    if (Object.values(prof).some((v) => v > 10)) { balance -= 10; notes.push({ bad: true, text: "Une saveur écrase tout le reste." }); }
    if (prof.gr >= 5 && prof.ac + prof.fr >= 3) { balance += 5; notes.push({ good: true, text: "Le gras est bien relevé par l'acidité ou la fraîcheur." }); }
    if (prof.gr >= 6 && prof.ac + prof.fr < 2) notes.push({ bad: true, text: "Un peu lourd : ajoute de l'acidité ou de la fraîcheur." });

    let extra = 0;
    if (r.sauce && r.sauce !== "nosauce") extra += 3;
    if ((r.legumes || []).length) extra += 3;
    if ((r.garnitures || []).length) extra += 3;
    if (coherent < 0.5 && withC.length > 3) notes.push({ bad: true, text: "Les ingrédients viennent de cuisines qui se marient mal." });
    if (coherent === 1 && withC.length >= 4) notes.push({ good: true, text: `Une vraie recette de ${D.CUISINES[cuisine].name}.` });

    let quality = 5 + harmony + techPts + balance + extra;
    const legend = matchLegend(r);
    if (legend) quality = Math.max(quality + 20, 92);
    const classic = legend ? null : matchClassic(r);
    if (classic) { quality = Math.max(quality + 10, 78); notes.unshift({ good: true, text: `Un grand classique : ${classic.name}.` }); }
    quality = clamp(Math.round(quality), 3, 100);
    const cost = Math.round((items.reduce((s, i) => s + i.cost, 0) + 1) * 10) / 10;
    const price = Math.max(6, Math.round(cost * 1.7 + quality / 10));
    return { cuisine: legend ? legend.c : classic ? classic.c : cuisine, quality, stars: quality / 20, cost, price, legend, classic, notes, parts: { harmony, techPts, balance, extra }, dangerous: fitV <= -9 };
  }

  /* ================= ÉTAT ================= */
  let S = null;            // état sauvegardé
  let live = null;         // état du service (non sauvegardé)
  let grid = null, staticLayer = null;
  const listeners = new Set();
  const emit = (type, data) => listeners.forEach((fn) => fn(type, data));

  /* ----- la parole : bulles de dialogue ----- */
  const LN = window.CF_LINES;
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ""));
  function say(a, list, v, prob = 1, dur) {
    if (!a || !live || !list || !list.length || Math.random() > prob) return;
    if (prob < 1 && a.sayCd > 0) return;
    const text = fill(pick(list), { chef: S.chefName || "Chef", ...v });
    a.say = { text, t: dur || clamp(1.8 + text.length * 0.055, 2.2, 4.5) };
    a.sayCd = 3;
    emit("say", { a, text });
  }
  const cl = (key, type) => [...((LN.C[key] && LN.C[key][type]) || []), ...((LN.C[key] && LN.C[key]._) || [])];
  const flag = (k) => { S.flags = S.flags || {}; if (S.flags[k]) return false; S.flags[k] = true; return true; };
  const mentor = (key, once) => { if (once && !flag("m_" + key)) return; emit("mentor", { key, text: pick(LN.MENTOR[key]) }); };
  const recipeName = (rid) => (S.recipes.find((r) => r.id === rid) || {}).name || "";

  /* ----- progression : niveaux, cartes, objectifs ----- */
  const CC = window.CF_CARDS;
  let M = CC.mods({});
  function refreshMods() { M = CC.mods(S.cards || {}); }
  const lastH = () => LAST_H + M.hours, closeH = () => CLOSE_H + M.hours;
  function xpNeed(lv) { return Math.round(40 + (lv - 1) * 16 + Math.pow(Math.max(0, lv - 1), 1.45) * 4); }
  function gainXP(n, x, y) {
    if (!S || n <= 0) return;
    n = Math.max(1, Math.round(n * (1 + M.xp) * (1 + Math.min(0.3, (S.streak || 0) * 0.03))));
    S.xp += n;
    if (live) { live.day.xp = (live.day.xp || 0) + n; if (x != null) live.floats.push({ x, y, text: `+${n} XP`, t: 1.4, col: "#9fd7ff" }); }
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level++;
      S.rerolls += 1 + M.reroll;
      S.picks.push({ src: "level", level: S.level, boost: Math.min(0.5, S.level * 0.025) });
      emit("levelup", { level: S.level });
    }
    emit("xp");
  }
  function rollCards(pick0) {
    const boost = pick0 ? pick0.boost || 0 : 0;
    let cards = CC.roll(S.cards, 3, boost);
    if (pick0 && pick0.noCommon) {
      const better = CC.roll(S.cards, 12, 0.6).filter((c) => c.r !== "commune");
      cards = [...better.slice(0, 3), ...cards].filter((c, i, a) => a.indexOf(c) === i).slice(0, 3);
    }
    return cards;
  }
  function takeCard(cardId) {
    S.cards[cardId] = (S.cards[cardId] || 0) + 1;
    S.picks.shift();
    refreshMods();
    save();
    emit("card", CC.BY[cardId]);
  }
  function skipPick() { S.picks.shift(); S.money += 40; save(); emit("money"); }
  function useReroll() { if (S.rerolls <= 0) return false; S.rerolls--; save(); return true; }
  // objectifs du jour
  function makeGoals() {
    const lv = S.level;
    const recent = S.history.slice(-3);
    const avg = (k, d) => (recent.length ? recent.reduce((a, h) => a + (h[k] || 0), 0) / recent.length : d);
    const served = Math.max(6, Math.round(avg("served", 8) * 1.1) + 1);
    const menuCuisines = [...new Set(S.menu.map((rid) => (S.recipes.find((r) => r.id === rid) || {}).cuisine).filter(Boolean))];
    const T = [
      { k: "serve", text: (n) => `Servir ${n} clients`, n: Math.min(50, served) },
      { k: "earn", text: (n) => `Encaisser ${n} €`, n: Math.round(Math.max(120, avg("rev", 150) * 1.1) / 10) * 10 },
      { k: "perfect", text: (n) => `Réussir ${n} coup${n > 1 ? "s" : ""} de main parfait${n > 1 ? "s" : ""}`, n: Math.min(6, 1 + Math.floor(lv / 4)) },
      { k: "combo", text: (n) => `Atteindre un combo de ×${n}`, n: Math.min(5 + M.comboMax, 2 + Math.floor(lv / 5)) },
      { k: "happy", text: (n) => `Rendre ${n} clients ravis`, n: Math.max(2, Math.round(served * 0.35)) },
      { k: "calm", text: (n) => `Finir avec au plus ${n} clients fâchés`, n: Math.max(2, Math.round(avg("lost", 8) * 0.8)), end: true },
    ];
    if (menuCuisines.length) { const c = pick(menuCuisines); T.push({ k: "cuisine", c, text: (n) => `Servir ${n} plats de ${D.CUISINES[c].name}`, n: Math.max(2, Math.round(served / (menuCuisines.length + 1))) }); }
    const chosen = [];
    while (chosen.length < 3 && T.length) chosen.push(T.splice(Math.floor(Math.random() * T.length), 1)[0]);
    return chosen.map((t) => ({ k: t.k, c: t.c, n: t.n, text: t.text(t.n), end: !!t.end, done: false, prog: 0, xp: 25 + lv * 5, cash: 40 + lv * 10 }));
  }
  function goalValue(g) {
    const d = live.day;
    return { serve: d.served, earn: Math.round(d.revenue + d.tips), perfect: d.perfect, combo: d.bestCombo, happy: d.happy, calm: d.lost, cuisine: (d.byCuisine || {})[g.c] || 0 }[g.k] || 0;
  }
  function checkGoals(final) {
    if (!live || !live.goals) return;
    live.goals.forEach((g) => {
      if (g.done || g.failed) return;
      g.prog = goalValue(g);
      if (g.end) { if (g.prog > g.n) g.failed = true; else if (final) complete(g); return; }
      if (g.prog >= g.n) complete(g);
    });
  }
  function complete(g) {
    g.done = true;
    S.money += g.cash;
    gainXP(g.xp);
    emit("goal", g);
    emit("money");
    if (live.goals.every((x) => x.done) && !live.allGoals) {
      live.allGoals = true;
      gainXP(40 + S.level * 6);
      emit("allGoals");
    }
  }

  function starsOf(rep) { return clamp(1 + rep / 25, 1, 5); }
  function unlockedLevel() { return Math.floor(starsOf(S.rep) + 0.001) - 1; } // 0 à 4

  function makeLook(role) {
    const fem = Math.random() < 0.5;
    return {
      role,
      skin: pick(Wd.SKINS),
      hair: pick(Wd.HAIRC),
      long: fem && Math.random() < 0.7,
      shirt: role === "customer" ? pick(Wd.SHIRTS) : role === "bar" ? "#2b2b38" : "#f4f4f4",
      pants: role === "customer" ? pick(["#2b3a5a", "#3a3a3a", "#5a4632", "#1d1d24", "#6b2a3a"]) : "#1d1d24",
      cap: role === "customer" && Math.random() < 0.15 ? pick(Wd.SHIRTS) : null,
      sprite: role === "customer" ? "client" + Math.floor(Math.random() * 16) : (role === "cook" ? "cook" : role === "bar" ? "bar" : "waiter") + Math.floor(Math.random() * 4),
    };
  }

  function makeStaff(role, lvl = 1) {
    const st = { speed: clamp(Math.round(rand(1, 3) + lvl * 0.6), 1, 5), skill: clamp(Math.round(rand(1, 3) + lvl * 0.6), 1, 5), stamina: clamp(Math.round(rand(1, 4)), 1, 5) };
    const salary = 22 + (st.speed + st.skill + st.stamina) * 6 + Math.round(rand(-4, 4));
    return { id: id("s"), name: pick(D.FIRST), role, ...st, salary, xp: 0, specialty: role === "cook" ? pick(Object.keys(D.CUISINES)) : null, look: makeLook(role) };
  }

  function newGame() {
    const starter = [
      { base: "riz", proteine: "poulet", tech: "saute", legumes: ["poivron", "oignon"], sauce: "soja", garnitures: ["ciboule", "sesame"] },
      { base: "spaghetti", proteine: "aucune", tech: "mijote", legumes: ["tomate"], sauce: "tomatebasilic", garnitures: ["basilic", "parmesan"] },
      { base: "tortilla", proteine: "poulet", tech: "grille", legumes: ["mais", "oignon"], sauce: "salsa", garnitures: ["coriandre", "citronvert"] },
    ];
    S = {
      v: 1, day: 1, money: 2500, rep: 6,
      recipes: [], menu: [], drinksMenu: ["the", "limonade", "vin", "biere"],
      legends: [],
      classics: [],
      staff: [makeStaff("cook", 1), makeStaff("waiter", 1)],
      candidates: [],
      furniture: [
        { id: id("f"), type: "fourneau", x: 2, y: 2 }, { id: id("f"), type: "plan", x: 4, y: 2 }, { id: id("f"), type: "grill", x: 6, y: 2 },
        { id: id("f"), type: "table2", x: 12, y: 8 }, { id: id("f"), type: "table2", x: 16, y: 8 }, { id: id("f"), type: "table4", x: 21, y: 9 },
        { id: id("f"), type: "table2", x: 12, y: 12 }, { id: id("f"), type: "plante", x: 18, y: 12 },
        { id: id("f"), type: "table2", x: 25, y: 9 }, { id: id("f"), type: "table2", x: 21, y: 13 },
        { id: id("f"), type: "tabouret", x: 22, y: 5 }, { id: id("f"), type: "tabouret", x: 24, y: 5 },
      ],
      stats: { served: 0, revenue: 0, groups: 0 },
      history: [],
      tutorial: true,
      tuto: 0,
      regulars: [],
      secrets: [],
      flags: {},
      chefName: "Chef",
      level: 1, xp: 0, cards: {}, picks: [], rerolls: 1, packs: {}, streak: 0, bestCombo: 0,
    };
    refreshMods();
    starter.forEach((r) => addRecipe(r, null, true));
    S.menu = S.recipes.map((r) => r.id);
    S.staff[0].specialty = "cn";
    rollCandidates();
    rebuild();
    save();
  }

  function addRecipe(r, name, silent) {
    const ev = evaluate(r);
    const rec = { id: id("r"), name: name || (ev.legend ? ev.legend.name : ev.classic ? ev.classic.name : autoName(r)), base: r.base, proteine: r.proteine, tech: r.tech, legumes: [...(r.legumes || [])], sauce: r.sauce, garnitures: [...(r.garnitures || [])], quality: ev.quality, cost: ev.cost, price: ev.price, cuisine: ev.cuisine, legend: ev.legend ? ev.legend.id : null, classic: ev.classic ? ev.classic.id : null, created: S.day };
    S.recipes.push(rec);
    let newLegend = false;
    if (ev.legend && !S.legends.includes(ev.legend.id)) { S.legends.push(ev.legend.id); newLegend = true; S.rep = clamp(S.rep + 4, 0, 100); if (!silent) gainXP(60); }
    S.classics = S.classics || [];
    let newClassic = false;
    if (ev.classic && !S.classics.includes(ev.classic.id)) { S.classics.push(ev.classic.id); newClassic = true; S.rep = clamp(S.rep + 1, 0, 100); if (!silent) gainXP(25); }
    if (!silent) save();
    return { rec, newLegend, newClassic, ev };
  }

  function rollCandidates() {
    const lvl = Math.floor(starsOf(S.rep));
    S.candidates = [makeStaff("cook", lvl), makeStaff("waiter", lvl), makeStaff(Math.random() < 0.5 ? "bar" : pick(["cook", "waiter"]), lvl)];
    if (!S.staff.some((s) => s.role === "bar") && !S.candidates.some((c) => c.role === "bar")) S.candidates[2] = makeStaff("bar", lvl);
  }

  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      S = JSON.parse(raw);
      S.classics = S.classics || [];
      S.regulars = S.regulars || [];
      S.secrets = S.secrets || [];
      S.flags = S.flags || {};
      if (S.tuto == null) S.tuto = 99;   // anciennes parties : pas de tutoriel
      if (S.level == null) Object.assign(S, { level: 1, xp: 0, cards: {}, picks: [], rerolls: 1, packs: {}, streak: 0, bestCombo: 0 });
      refreshMods();
      uid = 1 + Math.max(0, ...[...S.recipes, ...S.staff, ...S.furniture, ...(S.candidates || [])].map((o) => parseInt(String(o.id).slice(1)) || 0));
      rebuild();
      return true;
    } catch { return false; }
  }
  const hasSave = () => { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } };

  function rebuild() {
    grid = Wd.buildGrid(S.furniture);
    staticLayer = Wd.renderStatic();
  }

  /* ================= MOBILIER ================= */
  function place(type, x, y) {
    const def = FUR[type];
    if (!def || S.money < def.cost || !Wd.canPlace(type, x, y, S.furniture)) return false;
    S.money -= def.cost;
    S.furniture.push({ id: id("f"), type, x, y });
    rebuild();
    save();
    emit("money");
    return true;
  }
  function furnitureAt(x, y) {
    return S.furniture.find((f) => Wd.footprint(f).some(([a, b]) => a === x && b === y));
  }
  function sell(f) {
    if (live && live.open && (f.type === "table2" || f.type === "table4" || f.type === "tabouret")) {
      if (live.tables.get(f.id)?.group) return false;
    }
    S.furniture = S.furniture.filter((o) => o !== f);
    S.money += Math.round(FUR[f.type].cost * 0.5);
    rebuild();
    if (live) live.tables.delete(f.id);
    save();
    emit("money");
    return true;
  }
  function decoScore() { return S.furniture.reduce((s, f) => s + (FUR[f.type].deco || 0), 0); }
  function stationsOf(type) { return S.furniture.filter((f) => FUR[f.type].station === type); }
  function missingStations() {
    const need = new Set(S.menu.map((rid) => S.recipes.find((r) => r.id === rid)).filter(Boolean).map((r) => TECH[r.tech].station));
    return [...need].filter((st) => !stationsOf(st).length);
  }

  /* ================= SERVICE ================= */
  function startDay() {
    live = {
      open: true, hour: OPEN_H, clock: 0, speed: 1, paused: false,
      groups: [], agents: [], tickets: [], drinks: [],
      tables: new Map(), passSlots: Wd.PASS_SLOTS.map(() => null), barSlot: null,
      spawnAcc: 0, boost: 0, boostCd: 0,
      log: [], day: { revenue: 0, costs: 0, served: 0, lost: 0, groups: 0, sat: [], reviews: [], tips: 0 },
      floats: [], effects: [],
      event: null, evDone: false, evHour: 0, chatAcc: 0, passFullT: 0,
    };
    live.day.minis = 0; live.day.regulars = 0; live.day.newRegulars = 0;
    Object.assign(live.day, { perfect: 0, happy: 0, bestCombo: 0, byCuisine: {}, xp: 0, golds: 0, arrivals: 0 });
    live.combo = 0; live.comboT = 0; live.vipDone = false; live.allGoals = false;
    live.goals = makeGoals();
    // événement du jour (à partir du jour 2)
    const stars = starsOf(S.rep);
    if (S.day >= 2 && Math.random() < 0.6) {
      const pool = ["happyhour", "pluie", "marche"];
      if (S.staff.length >= 4 && seatsTotal() >= 12) pool.push("touristes");
      if (stars >= 2 && S.day >= 3) pool.push("vip", "vip");
      if (stars >= 2.5) pool.push("critique");
      live.event = pick(pool);
      live.evHour = live.event === "vip" ? rand(19, 21) : live.event === "critique" ? 20 : 13;
    }
    S.furniture.forEach((f) => { if (["table2", "table4", "tabouret"].includes(f.type)) live.tables.set(f.id, { group: null, dirty: false }); });
    // le personnel prend son poste
    S.staff.forEach((s, i) => {
      const spot = s.role === "cook" ? [3 + i % 5, 5] : s.role === "bar" ? [24 + (i % 3), 3] : [12 + (i % 4), 11];
      live.agents.push({ id: s.id, kind: "staff", staff: s, x: spot[0], y: spot[1], path: [], dir: "down", look: s.look, phase: Math.random() * 4, fatigue: 0, task: null, timer: 0 });
    });
    emit("day");
    if (live.event) emit("event", { id: live.event, ...LN.EVENTS[live.event] });
  }

  const agentOf = (sid) => live.agents.find((a) => a.id === sid);

  function moveTo(a, tx, ty) {
    const p = Wd.path(grid, a.x, a.y, tx, ty, true);
    if (p === null) return false;
    a.path = p;
    return true;
  }
  function stepAgent(a, dt) {
    a.moving = false;
    if (!a.path || !a.path.length) return true;
    const [tx, ty] = a.path[0];
    const dx = tx - a.x, dy = ty - a.y;
    const dist = Math.hypot(dx, dy);
    let sp = a.kind === "staff" ? 2.6 + a.staff.speed * 0.35 : 2.4;
    if (a.kind === "staff") sp *= staffFactor(a) * (a.staff.role === "waiter" ? 1 + M.waiterSpeed : 1);
    const mv = sp * dt;
    a.moving = true;
    if (Math.abs(dx) > Math.abs(dy)) a.dir = dx > 0 ? "right" : "left"; else a.dir = dy > 0 ? "down" : "up";
    if (dist <= mv) { a.x = tx; a.y = ty; a.path.shift(); return !a.path.length; }
    a.x += (dx / dist) * mv;
    a.y += (dy / dist) * mv;
    return false;
  }
  function staffFactor(a) {
    let f = 1 - Math.max(0, a.fatigue - 55) / 110;
    if (live.boost > 0) f *= 1.5;
    return f;
  }

  /* ----- arrivée des clients ----- */
  function seatsTotal() { return S.furniture.reduce((s, f) => s + (FUR[f.type].seats || 0), 0); }
  const VIP = { id: "vip", name: "Célébrité", budget: 50, patience: 0.95, weight: 0, picky: 1.6 };
  const TYPE = (tid) => D.CUSTOMERS.find((c) => c.id === tid) || D.CUSTOMERS[0];
  function pickRegular() {
    const present = new Set(live.groups.map((g) => g.regular).filter(Boolean));
    const cands = (S.regulars || []).filter((r) => r.lastDay !== S.day && !present.has(r));
    if (!cands.length) return null;
    const w = cands.map((r) => (r.trait === "fidele" ? 2 : 1) * (0.5 + r.affection / 100));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cands.length; i++) { x -= w[i]; if (x <= 0) return cands[i]; }
    return cands[0];
  }
  function spawnGroup(opt = {}) {
    const stars = starsOf(S.rep);
    let type = opt.type, reg = null;
    if (!type && (S.regulars || []).length && Math.random() < (0.16 + S.regulars.length * 0.025) * (1 + M.regular)) {
      reg = pickRegular();
      if (reg) type = TYPE(reg.type);
    }
    if (!type) {
      const pool = D.CUSTOMERS.filter((c) => (!c.minStars || stars >= c.minStars) && c.id !== "critique");
      if (stars >= 3 && Math.random() < 0.035) pool.push(TYPE("critique"));
      let total = pool.reduce((s, c) => s + c.weight, 0), r = Math.random() * total;
      type = pool[0];
      for (const c of pool) { r -= c.weight; if (r <= 0) { type = c; break; } }
      if (pool.length && pool[pool.length - 1].id === "critique" && type.id === "critique") type = TYPE("critique");
    }
    const hasBar = S.staff.some((s) => s.role === "bar");
    const toBar = !opt.size && !reg && hasBar && !type.group && !type.solo && type.id !== "vip" && Math.random() < (live.event === "happyhour" && live.hour >= 18 && live.hour < 20 ? 0.4 : 0.22);
    let size = opt.size || (toBar ? 1 : type.solo ? 1 : type.group ? Math.round(rand(type.group[0], type.group[1])) : Math.random() < 0.55 ? 2 : 1);
    if (reg) size = reg.fan ? Math.round(rand(2, 4)) : Math.random() < 0.6 ? 1 : 2;
    const favs = reg ? [reg.cuisine, reg.cuisine] : [pick(Object.keys(D.CUISINES)), pick(Object.keys(D.CUISINES))];
    const g = { id: id("g"), type, size, favs, bar: toBar, members: [], state: "arriving", patience: 100, table: null, orders: [], timer: 0, offered: false, regular: reg, vip: type.id === "vip" };
    if (!reg && !g.vip && type.id !== "critique" && Math.random() < 0.05 * (1 + M.gold)) g.gold = true;
    live.day.arrivals += size;
    for (let i = 0; i < size; i++) {
      const look = i === 0 && reg ? reg.look : makeLook("customer");
      if (i === 0 && g.vip) { look.shades = true; look.shirt = "#f2c94c"; }
      const a = { id: id("c"), kind: "customer", group: g, x: Wd.DOOR[i % 2], y: Wd.ROWS - 1, path: [], dir: "up", look, phase: Math.random() * 4, star: i === 0 && (g.vip || !!reg), critic: type.id === "critique" };
      g.members.push(a);
      live.agents.push(a);
      moveTo(a, Wd.HOST.x - 1 + (i % 3), Wd.HOST.y - (i >= 3 ? 1 : 0));
    }
    live.groups.push(g);
    live.day.groups++;
    const lead = g.members[0];
    if (reg) { live.day.regulars++; say(lead, LN.REG.arrive, { nom: reg.name }, 1); emit("regularIn", reg); }
    else say(lead, cl("arrive", type.id), {}, type.id === "critique" || g.vip ? 1 : 0.45);
    if (type.id === "critique") { mentor("critic"); emit("banner", { kind: "critic", text: "Le critique gastronomique est arrivé !" }); }
    if (g.vip) { mentor("vip"); emit("banner", { kind: "vip", text: "Une célébrité entre dans la salle !" }); }
    if (g.gold) { emit("banner", { kind: "gold", text: "Un client doré ! Sers-le bien pour un gros bonus." }); emit("goldIn", { g }); }
    if (g.vip) emit("vipIn", { g });
    return g;
  }

  function freeTableFor(g) {
    let best = null;
    S.furniture.forEach((f) => {
      const tb = live.tables.get(f.id);
      if (!tb || tb.group || tb.dirty) return;
      const seats = FUR[f.type].seats;
      if (g.bar ? f.type !== "tabouret" : f.type === "tabouret" || seats < g.size) return;
      if (!best || seats < FUR[best.type].seats) best = f;
    });
    return best;
  }

  function chooseOrder(g) {
    const menu = S.menu.map((rid) => S.recipes.find((r) => r.id === rid)).filter(Boolean);
    if (!menu.length) return null;
    const scored = menu.map((r) => {
      let w = 1 + r.quality / 25;
      if (g.favs.includes(r.cuisine)) w *= 2.2;
      if (r.price > g.type.budget) w *= Math.max(0.15, 1 - (r.price - g.type.budget) / 12);
      const ev = evaluate(r);
      if (ev.dangerous) w *= 0.02;
      return [r, w];
    });
    let tot = scored.reduce((s, [, w]) => s + w, 0), x = Math.random() * tot;
    for (const [r, w] of scored) { x -= w; if (x <= 0) return r; }
    return scored[0][0];
  }
  function chooseDrink() {
    const list = S.drinksMenu.filter((d) => DRK[d]);
    return list.length ? pick(list) : null;
  }

  /* ----- les clients ----- */
  function updateGroup(g, dt) {
    const decay = { waitingTable: 1.1, waitingOrder: 1.5, waitingFood: 0.62, waitingDrink: 1.1 }[g.state] || 0;
    const trait = g.regular ? g.regular.trait : null;
    const regBonus = g.regular ? 1 - g.regular.affection / 250 : 1;
    const ease = clamp(0.55 + (S.day - 1) * 0.12, 0.55, 1);   // les premiers jours, les clients sont indulgents
    g.patience -= decay * ease * dt * (1.3 - g.type.patience * 0.3) * (g.offered ? 0.6 : 1) * (trait === "presse" ? 1.3 : 1) * (live.event === "pluie" ? 0.7 : 1) * regBonus / (1 + M.patience);
    const lead = g.members[0];
    if (decay && g.patience < 55 && !g["said_" + g.state]) {
      g["said_" + g.state] = true;
      const k = { waitingTable: "waitTable", waitingOrder: "waitOrder", waitingFood: "waitFood", waitingDrink: "waitFood" }[g.state];
      say(lead, LN.C[k], {}, 0.75);
    }
    if (g.patience <= 0 && decay) { leave(g, true); return; }

    switch (g.state) {
      case "arriving":
        if (g.members.every((m) => !m.path.length)) g.state = "waitingTable";
        break;
      case "waitingTable": {
        if (live.hour >= closeH() - 0.3) { leave(g, true); break; }
        const f = freeTableFor(g);
        if (f) {
          g.table = f;
          live.tables.get(f.id).group = g;
          const seats = Wd.seatsOf(f);
          g.members.forEach((m, i) => { m.seat = seats[i]; moveTo(m, seats[i].x, seats[i].y); });
          g.state = "walking";
        }
        break;
      }
      case "walking":
        if (g.members.every((m) => !m.path.length)) {
          g.members.forEach((m) => { m.seated = true; m.dir = m.seat.face; });
          if (g.bar) {
            // au comptoir : on commande directement au barman
            const d = chooseDrink() || "the";
            g.orders = [{ id: id("o"), member: 0, drink: d, drinkDone: false }];
            live.drinks.push({ id: id("d"), group: g, order: g.orders[0], drink: d, status: "queued", bar: true, t: live.clock });
            g.state = "waitingDrink";
          } else { g.state = "reading"; g.timer = rand(2.5, 4.5); say(g.members[g.members.length - 1], LN.C.reading, {}, 0.35); }
        }
        break;
      case "reading":
        g.timer -= dt;
        if (g.timer <= 0) { g.state = "waitingOrder"; g.since = live.clock; }
        break;
      case "eating":
        g.timer -= dt;
        if (!g.tasted && g.timer < (g.eatT || 10) * 0.6) {
          g.tasted = true;
          const qs = g.orders.filter((o) => o.recipe).map((o) => o.quality ?? 50);
          const q = qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : 50;
          const k = q >= 85 ? "tasteGreat" : q >= 66 ? "tasteGood" : q >= 46 ? "tasteMeh" : "tasteBad";
          const m = pick(g.members);
          if (g.regular && q < 46) say(g.members[0], LN.REG.sad, {}, 1);
          else say(m, LN.C[k], {}, k === "tasteGreat" || k === "tasteBad" ? 0.9 : 0.55);
          if (q >= 85) g.members.forEach((mm) => { mm.bubble = "heart"; mm.bubbleT = 1.4; });
        }
        if (g.timer <= 0) pay(g);
        break;
      case "drinking":
        g.timer -= dt;
        if (g.timer <= 0) pay(g);
        break;
      case "leaving":
        if (g.members.every((m) => !m.path.length)) {
          live.agents = live.agents.filter((a) => !g.members.includes(a));
          live.groups = live.groups.filter((o) => o !== g);
        }
        break;
    }
  }

  function takeOrder(g, waiter) {
    const hasBar = S.staff.some((s) => s.role === "bar");
    const hh = live.event === "happyhour" && live.hour >= 18 && live.hour < 20;
    g.orders = g.members.map((m, i) => {
      let r = chooseOrder(g);
      if (i === 0 && g.regular && Math.random() < 0.8) { const fav = S.menu.includes(g.regular.fav) && S.recipes.find((x) => x.id === g.regular.fav); if (fav) r = fav; }
      const o = { id: id("o"), member: i, recipe: r ? r.id : null, served: !r, drink: hasBar && Math.random() < (hh ? 0.9 : 0.55) ? chooseDrink() : null };
      o.drinkDone = !o.drink;
      if (r) live.tickets.push({ id: id("t"), group: g, order: o, recipe: r, status: "queued", t: live.clock, prio: 0, progress: 0 });
      if (o.drink) live.drinks.push({ id: id("d"), group: g, order: o, drink: o.drink, status: "queued", t: live.clock });
      return o;
    });
    g.state = "waitingFood";
    const o0 = g.orders.find((o) => o.recipe);
    if (o0) {
      const sp = g.members[o0.member] || g.members[0];
      if (g.regular && o0.member === 0) say(sp, LN.REG.order, { plat: recipeName(o0.recipe) }, 1);
      else say(sp, LN.C.order, { plat: recipeName(o0.recipe) }, 0.8);
    }
    if (waiter) setTimeout(() => say(waiter, LN.S.waiterOrder, {}, 0.5), 700);
    emit("tickets");
    if (g.orders.every((o) => o.served)) { leave(g, true); }
  }

  function checkServed(g) {
    if (g.state !== "waitingFood") return;
    if (g.orders.every((o) => o.served && o.drinkDone)) {
      g.state = "eating";
      g.timer = g.eatT = rand(9, 14) / (1 + M.eat);
      say(pick(g.members), LN.C.served, {}, 0.5);
    }
  }

  function pay(g) {
    const ord = g.orders;
    let total = 0, satSum = 0, n = 0;
    ord.forEach((o) => {
      let sat = 55;
      if (o.recipe) {
        const r = S.recipes.find((x) => x.id === o.recipe);
        if (r) {
          total += r.price;
          sat = 38 + (o.quality ?? r.quality) * 0.5;
          if (g.favs.includes(r.cuisine)) sat += 8;
          if (r.price > g.type.budget) sat -= (r.price - g.type.budget) * 2.2;
          else sat += Math.min(6, (g.type.budget - r.price) * 0.6);
          sat -= Math.max(0, (g.type.picky - 1) * 20 * (1 - r.quality / 100));
        }
      }
      if (o.drink) { total += DRK[o.drink].price; sat += 4; }
      sat += Math.min(14, decoScore() * 0.4);
      sat += (g.patience - 50) * 0.18;
      satSum += clamp(sat, 0, 100);
      n++;
    });
    let sat = n ? satSum / n : 50;
    sat = clamp(sat + M.sat, 0, 100);
    const reg = g.regular, trait = reg ? reg.trait : null;
    if (reg) sat = clamp(sat + reg.affection / 20 - (trait === "difficile" ? 6 : 0), 0, 100);
    total = Math.round(total * (1 + M.price));
    if (g.vip) total = Math.round(total * 2 * (1 + 0.5 * M.vip));
    total += Math.round(M.perClient * g.size);
    // combo : les services réussis s'enchaînent
    if (sat >= 70) {
      live.combo = Math.min(5 + M.comboMax, live.combo + 1);
      live.comboT = 32 * (1 + M.comboTime);
      live.day.bestCombo = Math.max(live.day.bestCombo, live.combo);
      S.bestCombo = Math.max(S.bestCombo || 0, live.combo);
      emit("combo", { combo: live.combo, x: g.members[0].x * T + 8, y: g.members[0].y * T });
    }
    let tip = Math.round(total * Math.max(0, (sat - 62) / 140) * (1 + M.tips) * (1 + 0.15 * live.combo));
    if (reg) tip = Math.round(tip * (1 + reg.affection / 120) * (trait === "genereux" ? 2 : 1));
    let goldBonus = 0;
    if (g.gold) { goldBonus = 30 + Math.round(total * 0.5); live.day.golds++; emit("banner", { kind: "gold", text: `Client doré servi : +${goldBonus} € !` }); emit("goldPaid", { g, bonus: goldBonus }); }
    S.money += total + tip + goldBonus;
    live.day.revenue += total + goldBonus;
    if (sat >= 80) live.day.happy += g.size;
    g.orders.forEach((o) => { const r = o.recipe && S.recipes.find((x) => x.id === o.recipe); if (r) live.day.byCuisine[r.cuisine] = (live.day.byCuisine[r.cuisine] || 0) + 1; });
    gainXP(g.size * 5 + (sat >= 80 ? g.size * 3 : 0) + live.combo * 2 + (g.gold ? 35 : 0) + (g.vip ? 40 : 0) + (g.type.id === "critique" && sat >= 70 ? 50 : 0), g.members[0].x * T + 8, g.members[0].y * T - 18);
    live.day.tips += tip;
    live.day.sat.push(sat);
    live.day.served += g.size;
    S.stats.served += g.size;
    S.stats.revenue += total;
    const weight = g.type.id === "critique" ? 4 : g.vip ? 3 : 1;
    const dRep = ((sat - 52) / 28) * weight;
    S.rep = clamp(S.rep + (dRep > 0 ? dRep * (1 + M.rep) : dRep) + (trait === "bavard" && sat > 60 ? 0.4 : 0), 0, 100);
    const lead = g.members[0];
    if (reg) {
      reg.visits++; reg.lastDay = S.day; reg.lastSat = Math.round(sat);
      reg.affection = clamp(reg.affection + ((sat - 58) / 2.5) * (sat > 58 ? 1 + M.regular * 0.5 : 1), 0, 100);
      say(lead, sat >= 55 ? LN.REG.pay : LN.REG.sad, {}, 1);
      if (reg.visits === 3) { S.rep = clamp(S.rep + 2, 0, 100); emit("regularGift", { reg, text: `${reg.name} a parlé de toi à ses amis : +2 de réputation.` }); }
      if (reg.visits === 5) {
        const c = D.CLASSICS.find((k) => !(S.classics || []).includes(k.id) && !S.secrets.includes(k.id) && S.recipes.every((r) => r.classic !== k.id));
        if (c) { S.secrets.push(c.id); emit("regularGift", { reg, secret: c, text: `${reg.name} te confie sa recette de « ${c.name} ». Elle est notée dans le carnet !` }); }
      }
      if (reg.visits === 8 && !reg.fan) { reg.fan = true; emit("regularGift", { reg, text: `${reg.name} est devenu·e fan : désormais, il ou elle vient avec des amis !` }); }
      if (reg.affection <= 0) { S.regulars = S.regulars.filter((x) => x !== reg); emit("regularLost", reg); }
    } else {
      const k = sat >= 82 ? "payGreat" : sat >= 64 ? "payGood" : sat >= 45 ? "payMeh" : "payBad";
      say(lead, LN.C[k], {}, 0.6);
      if (!g.vip && g.type.id !== "critique" && !g.bar && sat >= 70 && S.regulars.length < 12 && Math.random() < 0.3) makeRegular(g, sat);
    }
    const mood = sat >= 82 ? "heart" : sat >= 64 ? "happy" : sat >= 45 ? "meh" : "angry";
    g.members.forEach((m) => { m.bubble = mood; m.bubbleT = 2.5; });
    live.floats.push({ x: g.members[0].x * T + 8, y: g.members[0].y * T - 10, text: `+${total + tip} €`, t: 1.6, col: "#ffe066" });
    if (g.type.id === "critique") live.day.reviews.push({ critic: true, sat, text: criticText(sat) });
    else if (Math.random() < 0.5) live.day.reviews.push({ sat, text: reviewText(sat, g) });
    emit("money");
    leave(g, false);
  }

  function makeRegular(g, sat) {
    const used = new Set(S.regulars.map((r) => r.name));
    const name = pick(D.FIRST.filter((n) => !used.has(n))) || pick(D.FIRST);
    const o = g.orders.find((x) => x.recipe);
    const r = o && S.recipes.find((x) => x.id === o.recipe);
    const reg = {
      id: id("h"), name, trait: pick(LN.TRAITS).id, look: { ...g.members[0].look }, type: g.type.id,
      fav: r ? r.id : null, cuisine: r ? r.cuisine : g.favs[0], visits: 1, affection: clamp(35 + (sat - 70), 20, 60), since: S.day, lastDay: S.day, lastSat: Math.round(sat),
    };
    S.regulars.push(reg);
    live.day.newRegulars++;
    gainXP(15);
    say(g.members[0], LN.C.becomeRegular, {}, 1);
    emit("regularNew", reg);
    mentor("regular", true);
  }

  function leave(g, angry) {
    if (g.state === "leaving") return;
    if (angry && live) (live.day.lostWhy = live.day.lostWhy || {})[g.state] = ((live.day.lostWhy || {})[g.state] || 0) + g.size;
    if (angry) {
      live.day.lost += g.size;
      const seatedOnce = !["arriving", "waitingTable"].includes(g.state);
      S.rep = clamp(S.rep - (g.type.id === "critique" ? 6 : seatedOnce ? 1 : 0.25), 0, 100);
      g.members.forEach((m) => { m.bubble = "angry"; m.bubbleT = 2.5; });
      say(g.members[0], LN.C.angry, {}, 1);
      if (live.combo > 0) { live.combo = 0; live.comboT = 0; emit("combo", { combo: 0, broken: true }); }
      if (g.regular) g.regular.affection = clamp(g.regular.affection - 15, 0, 100);
      if (S.day >= 1) mentor("firstAngry", true);
      live.day.reviews.push({ sat: 10, text: pick(["Trop d'attente, on est partis.", "Personne ne s'est occupé de nous.", "Une heure pour rien…"]) });
      live.tickets = live.tickets.filter((tk) => tk.group !== g || tk.status === "ready");
      live.drinks = live.drinks.filter((d) => d.group !== g || d.status === "ready");
    }
    if (g.table) {
      const tb = live.tables.get(g.table.id);
      if (tb) { tb.group = null; tb.dirty = g.table.type !== "tabouret" && g.state !== "walking" && g.state !== "waitingTable"; }
    }
    g.state = "leaving";
    g.members.forEach((m, i) => { m.seated = false; m.y = Math.round(m.y); m.x = Math.round(m.x); moveTo(m, Wd.DOOR[i % 2], Wd.ROWS - 1); m.path.push([Wd.DOOR[i % 2], Wd.ROWS]); });
    emit("tickets");
  }

  function reviewText(sat, g) {
    if (sat >= 82) return pick(["Incroyable, on reviendra !", "Le meilleur repas de la semaine.", "Service au top, plats superbes.", "Coup de cœur !"]);
    if (sat >= 64) return pick(["Très bon, rien à redire.", "Bonne adresse.", "On a bien mangé."]);
    if (sat >= 45) return pick(["Correct, sans plus.", "Un peu cher pour ce que c'est.", "Moyen."]);
    return pick(["Déçus…", "Pas terrible.", "On ne reviendra pas."]);
  }
  function criticText(sat) {
    if (sat >= 80) return "Le critique encense votre cuisine : « une adresse à ne pas manquer ».";
    if (sat >= 55) return "Le critique reste mesuré : « prometteur, à suivre ».";
    return "Le critique est sévère : « une déception ».";
  }

  /* ----- le personnel ----- */
  function freePassSlot() { return live.passSlots.findIndex((s) => !s); }

  function updateCook(a, dt) {
    const s = a.staff;
    if (!a.task) {
      a.working = false;
      const queue = live.tickets.filter((tk) => tk.status === "queued").sort((p, q) => q.prio - p.prio || p.t - q.t);
      for (const tk of queue) {
        const st = TECH[tk.recipe.tech].station;
        const free = stationsOf(st).find((f) => !live.agents.some((o) => o.task && o.task.station === f.id));
        if (free) {
          tk.status = "cooking";
          tk.cook = s.id;
          a.task = { kind: "cook", ticket: tk, station: free.id, phase: "go" };
          say(a, LN.S.cookStart, { plat: tk.recipe.name }, 0.3);
          if (M.autoMini && Math.random() < M.autoMini) setTimeout(() => { if (canMini(tk)) { finishMini(tk, 0.55 + Math.random() * 0.35, true); say(a, ["Le sous-chef fantôme m'aide !", "Tiens, le plat s'est fait tout seul ?"], {}, 0.6); } }, 600);
          const [sx, sy] = Wd.stationSpot(free);
          moveTo(a, sx, sy);
          emit("tickets");
          return;
        }
      }
      return;
    }
    const tk = a.task.ticket;
    if (!live.tickets.includes(tk)) { a.task = null; return; }
    if (a.task.phase === "go") {
      if (stepAgent(a, dt)) { a.task.phase = "cook"; a.dir = "up"; tk.progress = 0; }
    } else if (a.task.phase === "cook") {
      a.working = true;
      const time = TECH[tk.recipe.tech].time * 0.62 * (1.3 - s.speed * 0.09) / (1 + M.cookSpeed);
      tk.progress += (dt * staffFactor(a)) / time;
      a.fatigue += dt * (1.25 - s.stamina * 0.15) * 0.55 * (1 + M.fatigue);
      if (tk.progress >= 1) {
        a.working = false;
        const slot = freePassSlot();
        if (slot < 0) {                       // la passe est pleine
          tk.progress = 1;
          live.passFullT += dt;
          if (live.passFullT > 6) { live.passFullT = 0; say(a, LN.S.passFull, {}, 0.5); mentor("passFull", true); }
          return;
        }
        live.passSlots[slot] = tk;
        tk.slot = slot;
        tk.status = "plating";
        tk.quality = clamp(tk.recipe.quality + (s.skill - 3) * 4 + (s.specialty === tk.recipe.cuisine ? 6 : 0) - Math.max(0, a.fatigue - 70) * 0.2 + (tk.bonus || 0) + M.quality, 1, 100);
        say(a, LN.S.cookDone, { plat: tk.recipe.name }, 0.25);
        a.task.phase = "pass";
        moveTo(a, 9, Wd.PASS_SLOTS[slot]);
        a.carry = { icon: Dish.icon(tk.recipe, 14) };
      }
    } else if (a.task.phase === "pass") {
      if (stepAgent(a, dt)) {
        a.carry = null;
        tk.status = "ready";
        tk.readyAt = live.clock;
        s.xp += 1;
        const cost = tk.recipe.cost * (live.event === "marche" ? 0.7 : 1) * (1 + M.ingCost);
        live.day.costs += cost;
        S.money -= cost;
        a.task = null;
        emit("tickets");
      }
    }
  }

  function updateBar(a, dt) {
    const s = a.staff;
    if (!a.task) {
      a.working = false;
      const d = live.drinks.filter((x) => x.status === "queued").sort((p, q) => p.t - q.t)[0];
      if (!d) return;
      if (!d.bar && live.barSlot) return; // la place de la boisson à emporter est prise
      d.status = "making";
      const tx = d.bar ? d.group.table.x : Wd.BAR_X1;
      a.task = { kind: "drink", d, phase: "go", tx };
      moveTo(a, tx, 3);
      return;
    }
    const d = a.task.d;
    if (!live.drinks.includes(d)) { a.task = null; return; }
    if (a.task.phase === "go") {
      if (stepAgent(a, dt)) { a.task.phase = "make"; a.dir = "down"; a.task.t = 0; say(a, LN.S.barMake, { boisson: DRK[d.drink].name }, 0.3); }
    } else if (a.task.phase === "make") {
      a.working = true;
      a.task.t += (dt * staffFactor(a) * (1 + M.barSpeed)) / (3.4 - s.speed * 0.3);
      a.fatigue += dt * 0.3 * (1 + M.fatigue);
      if (a.task.t >= 1) {
        a.working = false;
        live.day.costs += DRK[d.drink].cost * (1 + M.ingCost);
        S.money -= DRK[d.drink].cost * (1 + M.ingCost);
        s.xp += 1;
        if (d.bar) {
          d.status = "served";
          d.order.drinkDone = true;
          d.group.state = "drinking";
          d.group.timer = rand(7, 11);
          d.group.drinkIcon = drinkIcon(d.drink);
          live.drinks = live.drinks.filter((x) => x !== d);
        } else {
          d.status = "ready";
          live.barSlot = d;
        }
        a.task = null;
      }
    }
  }

  const drinkIcons = new Map();
  function drinkIcon(idd) {
    if (drinkIcons.has(idd)) return drinkIcons.get(idd);
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    Dish.drawDrink(c.getContext("2d"), idd, 40, 0);
    const s = document.createElement("canvas");
    s.width = s.height = 10;
    s.getContext("2d").drawImage(c, 0, 0, 10, 10);
    drinkIcons.set(idd, s);
    return s;
  }

  function updateWaiter(a, dt) {
    if (!a.task) {
      a.working = false;
      const taken = (pred) => live.agents.some((o) => o.task && pred(o.task));
      // 1. apporter un plat prêt
      const tk = live.tickets.filter((x) => x.status === "ready" && !taken((t) => t.ticket === x)).sort((p, q) => q.prio - p.prio || p.readyAt - q.readyAt)[0];
      if (tk) {
        a.task = { kind: "deliver", ticket: tk, phase: "pick" };
        moveTo(a, 11, Wd.PASS_SLOTS[tk.slot]);
        return;
      }
      // 2. apporter une boisson
      if (live.barSlot && !taken((t) => t.drink === live.barSlot)) {
        a.task = { kind: "drinkdeliver", drink: live.barSlot, phase: "pick" };
        moveTo(a, Wd.BAR_PICK.x, Wd.BAR_PICK.y);
        return;
      }
      // 3. prendre une commande
      const g = live.groups.filter((x) => x.state === "waitingOrder" && !taken((t) => t.group === x)).sort((p, q) => p.since - q.since)[0];
      if (g) {
        a.task = { kind: "order", group: g, phase: "go" };
        goToTable(a, g.table);
        return;
      }
      // 4. débarrasser
      const dirty = S.furniture.find((f) => live.tables.get(f.id)?.dirty && !taken((t) => t.table === f));
      if (dirty) {
        a.task = { kind: "clean", table: dirty, phase: "go" };
        goToTable(a, dirty);
        return;
      }
      // sinon : revenir près de la salle
      if (!a.path.length && Math.random() < dt * 0.2) {
        const wx = 12 + Math.floor(Math.random() * 6), wy = 10 + Math.floor(Math.random() * 4);
        if (!grid[wy * Wd.COLS + wx]) moveTo(a, wx, wy);
      }
      stepAgent(a, dt);
      return;
    }
    const tsk = a.task;
    if (tsk.kind === "order") {
      if (!live.groups.includes(tsk.group) || tsk.group.state !== "waitingOrder") { a.task = null; return; }
      if (tsk.phase === "go") { if (stepAgent(a, dt)) { tsk.phase = "write"; tsk.t = 1.8 / staffFactor(a); a.carry = "tray"; } }
      else { a.working = true; tsk.t -= dt; if (tsk.t <= 0) { a.carry = null; a.task = null; takeOrder(tsk.group, a); a.staff.xp++; } }
    } else if (tsk.kind === "deliver") {
      const tk = tsk.ticket;
      if (!live.tickets.includes(tk)) { a.task = null; a.carry = null; return; }
      if (tsk.phase === "pick") {
        if (stepAgent(a, dt)) {
          live.passSlots[tk.slot] = null;
          tk.status = "carried";
          a.carry = { icon: Dish.icon(tk.recipe, 14) };
          if (!live.groups.includes(tk.group) || tk.group.state === "leaving") { a.carry = null; a.task = null; live.tickets = live.tickets.filter((x) => x !== tk); return; }
          tsk.phase = "go";
          goToTable(a, tk.group.table);
        }
      } else if (tsk.phase === "go") {
        if (!live.groups.includes(tk.group) || tk.group.state === "leaving") { a.carry = null; a.task = null; live.tickets = live.tickets.filter((x) => x !== tk); return; }
        if (stepAgent(a, dt)) {
          a.carry = null;
          tk.order.served = true;
          tk.order.quality = tk.quality;
          tk.order.icon = Dish.icon(tk.recipe, 12);
          say(a, LN.S.waiterServe, { plat: tk.recipe.name }, 0.22);
          live.tickets = live.tickets.filter((x) => x !== tk);
          a.task = null;
          a.staff.xp++;
          live.effects.push({ kind: "sparkle", x: a.x * T + 8, y: a.y * T - 4, t: 0.8 });
          checkServed(tk.group);
          emit("tickets");
        }
      }
      a.fatigue += dt * 0.25 * (1.25 - a.staff.stamina * 0.15) * (1 + M.fatigue);
    } else if (tsk.kind === "drinkdeliver") {
      const d = tsk.drink;
      if (tsk.phase === "pick") {
        if (stepAgent(a, dt)) {
          if (live.barSlot !== d) { a.task = null; return; }
          live.barSlot = null;
          if (!live.groups.includes(d.group) || d.group.state === "leaving") { a.task = null; live.drinks = live.drinks.filter((x) => x !== d); return; }
          a.carry = { drink: drinkIcon(d.drink) };
          tsk.phase = "go";
          goToTable(a, d.group.table);
        }
      } else if (stepAgent(a, dt)) {
        a.carry = null;
        d.order.drinkDone = true;
        d.order.drinkIcon = drinkIcon(d.drink);
        live.drinks = live.drinks.filter((x) => x !== d);
        a.task = null;
        checkServed(d.group);
      }
    } else if (tsk.kind === "clean") {
      const tb = live.tables.get(tsk.table.id);
      if (!tb || !tb.dirty) { a.task = null; return; }
      if (tsk.phase === "go") { if (stepAgent(a, dt)) { tsk.phase = "wipe"; tsk.t = 2 / staffFactor(a); say(a, LN.S.waiterClean, {}, 0.12); } }
      else { a.working = true; tsk.t -= dt; if (tsk.t <= 0) { tb.dirty = false; a.task = null; a.working = false; } }
    }
  }
  function goToTable(a, f) {
    const spots = Wd.serviceSpots(f).filter(([x, y]) => x > 0 && y > 0 && !grid[y * Wd.COLS + x]);
    let best = null, bl = 1e9;
    spots.forEach(([x, y]) => { const p = Wd.path(grid, a.x, a.y, x, y, false); if (p && p.length < bl) { bl = p.length; best = p; } });
    a.path = best || [];
  }

  /* ----- boucle du service ----- */
  function update(dtReal) {
    if (!live || !live.open || live.paused) return;
    const dt = Math.min(0.1, dtReal) * live.speed * TEMPO;
    live.clock += dt * (1 - M.slowTime);
    live.hour = OPEN_H + live.clock / SEC_PER_HOUR;
    if (live.comboT > 0) { live.comboT -= dt; if (live.comboT <= 0 && live.combo) { live.combo = 0; emit("combo", { combo: 0 }); } }
    live.goalAcc = (live.goalAcc || 0) + dt;
    if (live.goalAcc > 0.5) { live.goalAcc = 0; checkGoals(false); }
    if (M.vip > 0 && !live.vipDone && live.hour >= 18.5) { live.vipDone = true; spawnGroup({ type: VIP, size: 2 }); }
    if (live.boost > 0) live.boost -= dt;
    if (live.boostCd > 0) live.boostCd -= dt;

    // arrivées
    if (live.hour < lastH()) {
      const stars = starsOf(S.rep);
      const rush = 1 + 0.6 * Math.exp(-Math.pow((live.hour - 12.8) / 1.2, 2)) + 0.8 * Math.exp(-Math.pow((live.hour - 20) / 1.3, 2));
      const cooks = S.staff.filter((s) => s.role === "cook").length, waiters = S.staff.filter((s) => s.role === "waiter").length;
      const capacity = Math.min(1.6, 0.18 + Math.min(cooks, waiters * 1.5) * 0.4);
      const evMul = live.event === "pluie" ? 0.7 : live.event === "happyhour" && live.hour >= 18 && live.hour < 20 ? 1.35 : 1;
      const perHour = (1.2 + stars * 0.9 + Math.min(8, decoScore() * 0.06)) * rush * Math.min(1.4, 0.4 + seatsTotal() / 16) * capacity * evMul * (1 + M.arrivals);
      live.spawnAcc += (perHour / SEC_PER_HOUR) * dt;
      const waiting = live.groups.filter((g) => g.state === "waitingTable" || g.state === "arriving").length;
      while (live.spawnAcc >= 1) {
        live.spawnAcc -= 1;
        if (waiting < 2 && S.menu.length) spawnGroup();
      }
    }

    live.groups.slice().forEach((g) => updateGroup(g, dt));
    live.agents.forEach((a) => {
      if (a.kind === "customer") { stepAgent(a, dt); if (a.bubbleT) a.bubbleT -= dt; return; }
      const r = a.staff.role;
      if (r === "cook") updateCook(a, dt);
      else if (r === "waiter") updateWaiter(a, dt);
      else if (r === "bar") updateBar(a, dt);
      if (a.fatigue > 85 && !a.bubbleT) { a.bubble = "zzz"; a.bubbleT = 2; say(a, LN.S.tired, {}, 0.25); }
      if (a.bubbleT) a.bubbleT -= dt;
    });
    live.agents.forEach((a) => { if (a.sayCd > 0) a.sayCd -= dt; if (a.say) { a.say.t -= dt; if (a.say.t <= 0) a.say = null; } });
    // petites conversations dans la salle
    live.chatAcc += dt;
    if (live.chatAcc > 4.5) {
      live.chatAcc = 0;
      const calm = live.groups.filter((g) => ["eating", "reading", "drinking"].includes(g.state));
      if (calm.length) {
        const g = pick(calm);
        say(pick(g.members), LN.C.chat, {}, g.regular && g.regular.trait === "bavard" ? 0.9 : 0.5);
      } else if (!live.tickets.length) {
        const st = live.agents.filter((a) => a.kind === "staff" && !a.task);
        if (st.length) say(pick(st), LN.S.idle, {}, 0.3);
      }
    }
    // événements du jour
    if (live.event && !live.evDone && live.hour >= live.evHour) {
      live.evDone = true;
      if (live.event === "touristes") { spawnGroup({ type: TYPE("touriste"), size: 4 }); setTimeout(() => live && live.open && spawnGroup({ type: TYPE("touriste"), size: 3 }), 2500); emit("banner", { kind: "event", text: "Le car de touristes est arrivé !" }); }
      if (live.event === "vip") spawnGroup({ type: VIP, size: 2 });
      if (live.event === "critique") spawnGroup({ type: TYPE("critique"), size: 1 });
    }
    live.floats.forEach((f) => { f.t -= dt; f.y -= dt * 10; });
    live.floats = live.floats.filter((f) => f.t > 0);
    live.effects.forEach((e) => { e.t -= dt; });
    live.effects = live.effects.filter((e) => e.t > 0);

    // fermeture
    if (live.hour >= closeH()) {
      live.groups.forEach((g) => { if (!["eating", "drinking", "leaving"].includes(g.state)) leave(g, true); });
    }
    if (live.hour >= lastH() && !live.groups.length) endDay();
  }

  function endDay() {
    if (!live.open) return;
    live.open = false;
    const salaries = S.staff.reduce((s, x) => s + x.salary, 0);
    S.money -= salaries;
    const sat = live.day.sat.length ? live.day.sat.reduce((a, b) => a + b, 0) / live.day.sat.length : 0;
    // progression du personnel
    const ups = [];
    S.staff.forEach((s) => {
      if (s.xp >= 12 + (s.speed + s.skill) * 3) {
        s.xp = 0;
        const k = Math.random() < 0.5 ? "speed" : "skill";
        if (s[k] < 5) { s[k]++; s.salary += 8; ups.push(`${s.name} progresse (${k === "speed" ? "vitesse" : "talent"} ${s[k]}).`); }
      }
    });
    checkGoals(true);
    const profit0 = live.day.revenue + live.day.tips - live.day.costs - salaries;
    S.streak = profit0 >= 0 ? (S.streak || 0) + 1 : 0;
    const interest = M.interest ? Math.min(200, Math.round(Math.max(0, S.money) * M.interest)) : 0;
    S.money += interest;
    // coffre du soir : jusqu'à 3 étoiles
    const goalsDone = live.goals.filter((g) => g.done).length;
    const servedRate = live.day.served / Math.max(1, live.day.served + live.day.lost);
    const chestStars = (servedRate >= 0.6 ? 1 : 0) + (profit0 >= 0 ? 1 : 0) + (goalsDone >= 2 ? 1 : 0);
    const chest = { stars: chestStars, rewards: [] };
    if (chestStars >= 1) { const c = 50 + S.level * 15; S.money += c; chest.rewards.push(`${c} €`); }
    if (chestStars >= 2) { S.rerolls++; chest.rewards.push("1 relance"); }
    if (chestStars >= 3) { const bx = 30 + S.level * 8; gainXP(bx); chest.rewards.push(`${bx} XP`); }
    const report = { day: S.day, ...live.day, salaries, sat, stars: starsOf(S.rep), ups, profit: profit0, chest, interest, streak: S.streak, goals: live.goals, level: S.level };
    S.history.push({ day: S.day, profit: report.profit, sat: Math.round(sat), served: live.day.served, lost: live.day.lost, rev: Math.round(live.day.revenue + live.day.tips) });
    if (S.history.length > 30) S.history.shift();
    S.day++;
    rollCandidates();
    save();
    emit("end", report);
  }

  function boost() {
    if (!live || !live.open || live.boostCd > 0) return false;
    live.boost = 15;
    live.boostCd = 60 * (1 + M.boostCd);
    live.agents.forEach((a) => { if (a.kind === "staff") { a.fatigue += 12; say(a, LN.S.boost, {}, 0.7, 1.6); } });
    return true;
  }
  function offerDrink(g) {
    if (g.offered || S.money < 8) return false;
    g.offered = true;
    g.patience = Math.min(100, g.patience + 35);
    S.money -= 8;
    g.members.forEach((m) => { m.bubble = "heart"; m.bubbleT = 1.5; });
    emit("money");
    return true;
  }
  /* ----- mini-jeux : le joueur donne un coup de main en cuisine ----- */
  const MINI_OF = { cru: "cut", saute: "cut", grille: "flip", roti: "flip", flambe: "flip", frit: "fry", mijote: "stir", vapeur: "stir" };
  function miniFor(tk) { return MINI_OF[tk.recipe.tech] || "stir"; }
  function canMini(tk) { return tk && tk.status === "cooking" && !tk.miniDone && live.tickets.includes(tk); }
  function finishMini(tk, score, auto) {
    if (!canMini(tk)) return null;
    score = clamp(score, 0, 1);
    tk.miniDone = true;
    const dbl = M.miniDouble ? 2 : 1;
    tk.bonus = Math.round((score * 18 - (score < 0.3 ? 5 : 0)) * (score >= 0.3 ? (1 + M.miniBonus) * dbl : 1));
    tk.progress = Math.min(0.98, tk.progress + (0.2 + score * 0.35) * (dbl > 1 ? 1.5 : 1));
    if (!auto) {
      live.day.minis++;
      if (score >= 0.85) live.day.perfect++;
      const ck = live.agents.find((a) => a.task && a.task.ticket === tk);
      gainXP(4 + Math.round(score * 8), ck ? ck.x * T + 8 : null, ck ? ck.y * T - 20 : null);
    }
    const cook = live.agents.find((a) => a.task && a.task.ticket === tk);
    if (cook) {
      say(cook, score >= 0.8 ? LN.S.miniGreat : score >= 0.45 ? LN.S.miniOk : LN.S.miniBad, {}, 1);
      cook.fatigue = Math.max(0, cook.fatigue - 6);
      live.effects.push({ kind: "sparkle", x: cook.x * T + 8, y: cook.y * T - 6, t: 0.8 });
    }
    emit("tickets");
    return tk.bonus;
  }
  function prioritize(tk) { tk.prio = (tk.prio || 0) + 1; emit("tickets"); }

  /* ================= DESSIN DU RESTAURANT ================= */
  let viewT = 0;
  const shadowCv = document.createElement("canvas");
  shadowCv.width = Wd.W; shadowCv.height = Wd.H;
  const sctx = shadowCv.getContext("2d");
  const glowCv = document.createElement("canvas");
  glowCv.width = Wd.W; glowCv.height = Wd.H;
  const gctx = glowCv.getContext("2d");
  const canFilter = "filter" in sctx;
  const motes = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), s: 0.3 + Math.random() * 0.7, ph: Math.random() * 6.28 }));
  const puffs = [];

  /* direction du soleil selon l'heure : ombres vers la droite le matin, vers la gauche le soir */
  function sun(hour) {
    const k = clamp((hour - 15) / 4, -1, 1);           // -1 matin, +1 soir
    const day = hour < 19.5;
    return {
      lean: day ? -k * 0.75 : 0.15,                       // inclinaison de l'ombre
      len: day ? 0.42 + Math.abs(k) * 0.25 : 0.22,       // longueur
      alpha: day ? 0.34 : 0.22,
      blur: day ? 1.2 : 2.2,
      shafts: day ? clamp(1 - Math.abs(k) * 0.35, 0, 1) * (hour < 18 ? 1 : (19.5 - hour) / 1.5) : 0,
    };
  }

  function render(ctx, dtReal, hover) {
    viewT += dtReal;
    const t = viewT;
    const x = ctx;
    x.imageSmoothingEnabled = false;
    x.drawImage(staticLayer, 0, 0);
    const hour = live && live.open ? live.hour : 15.5;
    const night = hour >= 19;
    const sn = sun(hour);

    // rais de lumière des fenêtres (sous les objets, sur le sol)
    if (sn.shafts > 0.02) {
      x.save();
      x.globalCompositeOperation = "lighter";
      [12, 16].forEach((wx) => {
        const x0 = wx * T + 4, x1 = x0 + 2 * T - 8, y0 = 18;
        const dx = sn.lean * 90, len = 150;
        const g = x.createLinearGradient(0, y0, 0, y0 + len);
        g.addColorStop(0, `rgba(255,236,190,${0.2 * sn.shafts})`);
        g.addColorStop(1, "rgba(255,236,190,0)");
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(x0, y0); x.lineTo(x1, y0);
        x.lineTo(x1 + dx + 18, y0 + len); x.lineTo(x0 + dx - 10, y0 + len);
        x.closePath();
        x.fill();
      });
      // poussière qui flotte dans la lumière
      motes.forEach((m, i) => {
        const wx = i % 2 ? 12 : 16;
        const py = 24 + ((m.y * 130 + t * 4 * m.s) % 130);
        const px = wx * T + 6 + m.x * 22 + (sn.lean * 90) * ((py - 18) / 150) + Math.sin(t * 0.8 + m.ph) * 3;
        const a = 0.5 * sn.shafts * (0.5 + 0.5 * Math.sin(t * 2 + m.ph));
        x.fillStyle = `rgba(255,245,215,${a})`;
        x.fillRect(Math.round(px), Math.round(py), 1, 1);
      });
      x.restore();
    }

    // décor mural
    S.furniture.filter((f) => FUR[f.type].zone === "wall").forEach((f) => Wd.drawDeco(x, f, t, night));

    // objets triés par profondeur (draw reçoit le contexte : on les dessine aussi dans la passe d'ombre)
    const items = [];
    const glows = [];
    S.furniture.forEach((f) => {
      const def = FUR[f.type];
      if (def.zone === "wall") return;
      const tb = live && live.tables.get(f.id);
      if (def.station) {
        const active = live && live.agents.some((a) => a.task && a.task.station === f.id && a.task.phase === "cook");
        items.push({ y: f.y + 0.9, base: (f.y + 1) * T, draw: (c) => Wd.drawStation(c, f, t, active) });
        if (active) {
          const col = { fourneau: "255,140,40", grill: "255,90,30", friteuse: "255,210,90", four: "255,140,40", vapeur: "230,240,255", plan: "255,255,255" }[f.type];
          if (f.type !== "plan") glows.push({ x: f.x * T + 8, y: f.y * T + 2, r: 26 + Math.sin(t * 9 + f.x) * 3, c: col, a: f.type === "vapeur" ? 0.12 : 0.38 });
          if (f.type !== "plan" && Math.random() < dtReal * 6) puffs.push({ x: f.x * T + 5 + Math.random() * 6, y: f.y * T - 6, life: 1, vx: (Math.random() - 0.5) * 4, smoke: f.type === "grill" });
        }
      } else if (f.type === "table2" || f.type === "table4") {
        items.push({ y: f.y + (f.type === "table4" ? 1.4 : 0.5), base: (f.y + (f.type === "table4" ? 2 : 1)) * T, draw: (c, sh) => { Wd.drawTable(c, f, !sh && tb && tb.dirty); if (!sh) drawPlatesOn(c, f, tb); } });
        Wd.seatsOf(f).forEach((st) => {
          if (st.face === "up") items.push({ y: st.y + 0.6, base: (st.y + 1) * T, draw: (c) => Wd.chair(c, st.x * T, st.y * T, "up") });
          else items.push({ y: st.y + 0.2, base: (st.y + 1) * T, draw: (c) => Wd.chair(c, st.x * T, st.y * T, st.face) });
        });
      } else if (f.type === "tabouret") items.push({ y: f.y + 0.2, base: (f.y + 1) * T, draw: (c) => Wd.drawStool(c, f) });
      else {
        items.push({ y: f.y + def.h - 0.1, base: (f.y + def.h) * T, draw: (c) => Wd.drawDeco(c, f, t, night) });
        if (def.light && night) glows.push({ x: f.x * T + 8, y: f.y * T - (f.type === "lampe" ? 14 : 10), r: 58, c: f.type === "lanterne" ? "255,110,60" : "255,205,130", a: 0.42 });
        if (f.type === "aquarium") glows.push({ x: f.x * T + 16, y: f.y * T, r: 30, c: "90,180,255", a: night ? 0.3 : 0.12 });
      }
    });
    if (live) {
      live.agents.forEach((a) => items.push({ y: a.y + (a.seated ? 0.45 : 0.5), base: Math.round(a.y * T) + 14, person: true, draw: (c) => { Wd.drawPerson(c, a, t); Wd.drawMarks(c, a, t); } }));
      live.passSlots.forEach((tk, i) => { if (tk && tk.status !== "carried") items.push({ y: Wd.PASS_SLOTS[i] + 0.1, noShadow: true, draw: (c) => { Wd.R(c, "#f8f6f1", 10 * T + 2, Wd.PASS_SLOTS[i] * T + 3, 12, 4); c.drawImage(Dish.icon(tk.recipe, 14), 10 * T + 1, Wd.PASS_SLOTS[i] * T - 6, 14, 14); } }); });
      if (live.barSlot) items.push({ y: 4.1, noShadow: true, draw: (c) => c.drawImage(drinkIcon(live.barSlot.drink), Wd.BAR_X1 * T + 3, 4 * T - 4, 10, 10) });
      live.groups.forEach((g) => { if (g.bar && g.state === "drinking" && g.drinkIcon) items.push({ y: 4.2, noShadow: true, draw: (c) => c.drawImage(g.drinkIcon, g.table.x * T + 3, 4 * T - 4, 10, 10) }); });
    }
    items.sort((a, b) => a.y - b.y);

    // ---- passe d'ombre : chaque objet est redessiné, aplati et incliné selon le soleil ----
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, Wd.W, Wd.H);
    sctx.imageSmoothingEnabled = false;
    items.forEach((it) => {
      if (it.noShadow || it.base == null) return;
      const B = it.base, k = sn.lean, s = sn.len * (it.person ? 1.1 : 1);
      // (x, y) -> (x + k·(B − y), B + s·(B − y)) : l'objet se couche sur le sol
      sctx.setTransform(1, 0, -k, -s, k * B, (1 + s) * B);
      it.draw(sctx, true);
    });
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = night ? "rgb(10,8,30)" : "rgb(40,18,24)";
    sctx.fillRect(0, 0, Wd.W, Wd.H);
    x.save();
    x.globalAlpha = sn.alpha;
    if (canFilter) x.filter = `blur(${sn.blur}px)`;
    x.drawImage(shadowCv, 0, 0);
    x.restore();

    // ---- objets et personnages ----
    items.forEach((it) => it.draw(x, false));

    // vapeur et fumée des postes actifs
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life -= dtReal * 0.8;
      p.y -= dtReal * 14;
      p.x += p.vx * dtReal + Math.sin(t * 3 + i) * 0.1;
      if (p.life <= 0) { puffs.splice(i, 1); continue; }
      const r = 1 + (1 - p.life) * 3;
      x.fillStyle = p.smoke ? `rgba(90,80,80,${p.life * 0.35})` : `rgba(255,255,255,${p.life * 0.4})`;
      x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.fill();
    }
    if (puffs.length > 140) puffs.splice(0, puffs.length - 140);

    if (live && live.open) {
      // bulles et barres
      live.groups.forEach((g) => {
        const m = g.members[0];
        if (!m) return;
        const X = Math.round(m.x * T), Y = Math.round(m.y * T);
        if (g.state === "waitingOrder") Wd.bubble(x, X, Y, "hand", t);
        else if (g.state === "waitingTable") Wd.bubble(x, X, Y, "wait", t);
        if (["waitingTable", "waitingOrder", "waitingFood", "waitingDrink"].includes(g.state)) {
          const p = g.patience / 100;
          Wd.bar(x, X + 1, Y - 22 + (g.state === "waitingFood" ? 14 : 0), 14, p, p > 0.5 ? "#4cd964" : p > 0.25 ? "#ffcc00" : "#ff3b30");
        }
      });
      live.agents.forEach((a) => {
        if (a.bubbleT > 0 && a.bubble) Wd.bubble(x, Math.round(a.x * T), Math.round(a.y * T), a.bubble, t);
        if (a.task && a.task.phase === "cook") Wd.bar(x, Math.round(a.x * T) + 1, Math.round(a.y * T) - 16, 14, a.task.ticket.progress, "#ffb43a");
        if (a.task && a.task.phase === "cook" && canMini(a.task.ticket) && !(a.bubbleT > 0)) Wd.bubble(x, Math.round(a.x * T), Math.round(a.y * T) - 4, "help", t);
      });
      live.effects.forEach((e) => {
        if (e.kind === "sparkle") for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2, r = (0.8 - e.t) * 18;
          Wd.R(x, "#fff6b0", e.x + Math.cos(ang) * r, e.y + Math.sin(ang) * r * 0.6, 2, 2);
        }
      });
    }

    // ---- lumière : teinte de l'heure, puis halos additifs ----
    const lights = [];
    S.furniture.forEach((f) => { if (FUR[f.type].light) lights.push({ x: f.x * T + 8, y: f.y * T - 6, r: 46 }); });
    S.furniture.forEach((f) => { if (f.type === "table4") lights.push({ x: f.x * T + 16, y: (f.y + 1) * T, r: 26 }); });
    for (let bx = Wd.BAR_X0; bx <= Wd.BAR_X1; bx += 3) lights.push({ x: bx * T + 8, y: 4 * T, r: 30 });
    Wd.lighting(x, hour, lights);

    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.clearRect(0, 0, Wd.W, Wd.H);
    gctx.globalCompositeOperation = "lighter";
    glows.forEach((g) => {
      const gr = gctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
      gr.addColorStop(0, `rgba(${g.c},${g.a})`);
      gr.addColorStop(0.4, `rgba(${g.c},${g.a * 0.45})`);
      gr.addColorStop(1, `rgba(${g.c},0)`);
      gctx.fillStyle = gr;
      gctx.beginPath(); gctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); gctx.fill();
    });
    x.save();
    x.globalCompositeOperation = "lighter";
    x.drawImage(glowCv, 0, 0);
    x.restore();

    // étalonnage chaud et vignettage
    x.save();
    const vg = x.createRadialGradient(Wd.W / 2, Wd.H / 2, Wd.H * 0.35, Wd.W / 2, Wd.H / 2, Wd.W * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, night ? "rgba(5,3,15,0.5)" : "rgba(30,12,5,0.32)");
    x.fillStyle = vg;
    x.fillRect(0, 0, Wd.W, Wd.H);
    x.globalCompositeOperation = "soft-light";
    x.fillStyle = night ? "rgba(60,80,160,0.18)" : "rgba(255,190,120,0.16)";
    x.fillRect(0, 0, Wd.W, Wd.H);
    x.restore();

    if (live && live.open) {
      x.font = "bold 8px monospace";
      live.floats.forEach((f) => { x.fillStyle = "#000"; x.fillText(f.text, f.x + 1, f.y + 1); x.fillStyle = f.col; x.fillText(f.text, f.x, f.y); });
    }
    if (hover) hover(x);
  }

  function drawPlatesOn(x, f, tb) {
    if (!tb || !tb.group) return;
    const g = tb.group;
    const cells = Wd.tableCells(f);
    const seats = Wd.seatsOf(f);
    g.orders.forEach((o, i) => {
      if (!o.icon && !o.drinkIcon) return;
      const seat = seats[o.member] || seats[i];
      const [cx, cy] = cells[Math.min(cells.length - 1, seat.x > cells[0][0] ? cells.length - 1 : 0)];
      const off = f.type === "table2" ? (seat.x < cx ? -3 : 3) : 0;
      const oy = f.type === "table4" ? (seat.y < cy ? -4 : 2) : 0;
      const eat = g.state === "eating" ? Math.max(0.35, g.timer / 12) : 1;
      if (o.icon) {
        x.save();
        x.globalAlpha = 1;
        Wd.R(x, "#f8f6f1", cx * T + 3 + off, cy * T + 3 + oy, 10, 4);
        x.drawImage(o.icon, cx * T + 2 + off, cy * T - 3 + oy, 12 * eat + 0.5, 12 * eat + 0.5);
        x.restore();
      }
      if (o.drinkIcon) x.drawImage(o.drinkIcon, cx * T + (off < 0 ? 0 : 10) + off, cy * T - 4 + oy, 8, 8);
    });
  }

  /* repérage d'un clic dans le restaurant */
  function hit(px, py) {
    if (!live) return null;
    const tx = px / T, ty = py / T;
    const g = live.groups.find((gr) => gr.members.some((m) => Math.abs(m.x + 0.5 - tx) < 0.7 && Math.abs(m.y + 0.2 - ty) < 1));
    if (g) return { kind: "group", g };
    const a = live.agents.find((ag) => ag.kind === "staff" && Math.abs(ag.x + 0.5 - tx) < 0.7 && Math.abs(ag.y + 0.2 - ty) < 1);
    if (a) return { kind: "staff", a };
    return null;
  }

  return {
    get S() { return S; }, get live() { return live; },
    ING, TECH, DRK, FUR, MAX_MENU, OPEN_H, CLOSE_H,
    on: (fn) => listeners.add(fn),
    newGame, load, save, hasSave, evaluate, autoName, matchLegend, legendCloseness, matchClassic, classicCloseness, addRecipe, unlockedLevel, starsOf,
    place, sell, furnitureAt, decoScore, stationsOf, missingStations, seatsTotal,
    startDay, update, render, boost, offerDrink, prioritize, hit, rollCandidates, makeStaff, drinkIcon,
    miniFor, canMini, finishMini, say, mentor, LN, makeLook,
    xpNeed, rollCards, takeCard, skipPick, useReroll, gainXP,
    get M() { return M; }, CC, lastH, closeH,
  };
})();
