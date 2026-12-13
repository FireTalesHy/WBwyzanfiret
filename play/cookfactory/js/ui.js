/*
 * CookFactory — interface : barre du haut, tickets, panneaux, labo de recettes,
 * encyclopédie animée, aménagement, bilan de journée, écran d'accueil.
 */
(() => {
  "use strict";
  const D = window.CF_DATA, G = window.CFGame, Dish = window.CFDish, Wd = window.CFWorld;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const money = (v) => `${Math.round(v).toLocaleString("fr-FR")} €`;
  const starsHTML = (v) => { const n = Math.round(v * 2) / 2; let s = ""; for (let i = 1; i <= 5; i++) s += n >= i ? "★" : n >= i - 0.5 ? "⯪" : "<i>★</i>"; return `<span class="stars">${s}</span>`; };
  const flag = (c) => c && D.CUISINES[c] ? `<span class="flag" style="--c:${D.CUISINES[c].color}">${D.CUISINES[c].name}</span>` : "";
  const dots = (n) => `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
  const ROLE = { cook: "Cuisinier", waiter: "Serveur", bar: "Barman" };
  const CAT = { base: "Base", proteine: "Protéine", tech: "Technique", legume: "Légumes", sauce: "Sauce", garniture: "Garnitures" };

  /* ---------- toile animée réutilisable ---------- */
  const animated = new Set();
  function dishCanvas(recipe, size, still, silhouette) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    c._draw = (t) => {
      const x = c.getContext("2d");
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, size, size);
      Dish.draw(x, recipe, size, t, { dpr, still });
      if (silhouette) {
        // silhouette dorée, comme une gravure
        x.globalCompositeOperation = "source-in";
        const g = x.createLinearGradient(0, 0, 0, size);
        g.addColorStop(0, "rgba(246,223,160,0.55)"); g.addColorStop(1, "rgba(140,106,34,0.45)");
        x.fillStyle = g; x.fillRect(0, 0, size, size);
        x.globalCompositeOperation = "source-over";
        x.fillStyle = "rgba(255,240,200,0.9)"; x.font = `italic 800 ${size * 0.26}px Fraunces, Georgia, serif`; x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText("?", size / 2, size * 0.5);
      }
    };
    c._draw(0);
    if (!still) animated.add(c);
    return c;
  }
  function ingCanvas(id, size) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    const x = c.getContext("2d");
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    Dish.drawIngredient(x, id, size, 0);
    return c;
  }
  function drinkCanvas(id, size, anim) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    c._draw = (t) => { const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, size, size); Dish.drawDrink(x, id, size, t); };
    c._draw(0);
    if (anim) animated.add(c);
    return c;
  }
  function personCanvas(look, size = 48) {
    const c = el("canvas", "portrait");
    c.width = 16; c.height = 22;
    const x = c.getContext("2d");
    Wd.drawPerson(x, { x: 0, y: 0.56, look, dir: "down", phase: 0, mood: "happy" }, 0);
    c.style.width = size + "px"; c.style.height = size * 1.25 + "px";
    return c;
  }
  function furnitureCanvas(type) {
    const def = G.FUR[type];
    const c = el("canvas");
    c.width = c.height = 48;
    const x = c.getContext("2d");
    const f = { type, x: 0, y: 0 };
    x.save();
    const scale = 48 / (Math.max(def.w, def.h) * 16 + 16);
    x.scale(scale, scale);
    x.translate(8, 14);
    if (def.station) Wd.drawStation(x, f, 1, true);
    else if (type === "table2" || type === "table4") { Wd.drawTable(x, f, false); Wd.seatsOf(f).forEach((s) => Wd.chair(x, s.x * 16, s.y * 16, s.face)); }
    else if (type === "tabouret") Wd.drawStool(x, f);
    else Wd.drawDeco(x, f, 1, false);
    x.restore();
    return c;
  }

  /* ---------- notifications ---------- */
  function toast(msg) {
    const t = el("div", "toast", esc(msg));
    $("#toasts").append(t);
    setTimeout(() => t.remove(), 3300);
  }

  /* ================= ÉCRAN D'ACCUEIL ================= */
  let startShow = null, startTimer = 0;
  function legendRecipe(l) {
    const ING = G.ING;
    return { base: l.need.base, proteine: l.need.proteine, tech: l.need.tech, sauce: l.need.sauce, legumes: l.need.items.filter((i) => ING[i].cat === "legume"), garnitures: l.need.items.filter((i) => ING[i].cat === "garniture") };
  }
  function classicHint(c) {
    const ING = G.ING;
    const p = c.need.proteine !== "aucune" ? `, ${ING[c.need.proteine].name.toLowerCase()}` : "";
    return `${ING[c.need.base].name}${p}, ${G.TECH[c.need.tech].name.toLowerCase()}… et ${c.need.items.length + (c.need.sauce !== "nosauce" ? 1 : 0)} ingrédient(s) à deviner.`;
  }
  function showStart() {
    $("#start").hidden = false;
    $("#btn-continue").hidden = !G.hasSave();
    startShow = CFShowcase.create($("#start-bg"));
    let i = Math.floor(Math.random() * D.LEGENDS.length);
    const next = () => {
      const l = D.LEGENDS[i++ % D.LEGENDS.length];
      startShow.play({ recipe: legendRecipe(l), title: l.name, cuisine: l.c, legendary: true, kicker: D.CUISINES[l.c].name });
    };
    next();
    startTimer = setInterval(next, 7000);
  }
  function leaveStart() {
    clearInterval(startTimer);
    startShow && startShow.stop();
    $("#start").hidden = true;
    $("#app").hidden = false;
    boot();
  }
  $("#btn-new").addEventListener("click", () => { G.newGame(); leaveStart(); setTimeout(() => tutoShow(), 500); });
  $("#btn-continue").addEventListener("click", () => { if (G.load()) leaveStart(); else { G.newGame(); leaveStart(); } });

  /* ================= BOUCLE ================= */
  const world = $("#world");
  const wctx = world.getContext("2d");
  // le restaurant est dessiné hors écran, puis cadré sur la pièce choisie
  const scene = document.createElement("canvas");
  scene.width = Wd.W; scene.height = Wd.H;
  const sctx = scene.getContext("2d");
  const officeCv = document.createElement("canvas");
  officeCv.width = Wd.OFFICE_W; officeCv.height = Wd.OFFICE_H;
  const octx = officeCv.getContext("2d");
  let last = performance.now(), room = "salle", build = null, hover = null, hudAcc = 0, bureauTab = "comptes", officeHover = null;
  const ROOMS = {
    salle: { name: "La salle", sub: "Accueil, tables et service", rect: [10, 3, 20, 15] },
    cuisine: { name: "La cuisine", sub: "Postes de cuisson et coups de main", rect: [0, 0.5, 12.5, 10] },
    bar: { name: "Le bar", sub: "Cocktails, comptoir et tabourets", rect: [18.5, 0.5, 11.5, 8.5] },
    bureau: { name: "Le bureau du chef", sub: "Recrutement, comptes et habitués" },
  };
  const cam = { x: 10, y: 3, w: 20, h: 15 };
  const V = { k: 1, ox: 0, oy: 0, cw: 0, ch: 0 };

  function boot() {
    renderPanel();
    renderHud();
    renderRail();
    switchRoom(room, true);
    requestAnimationFrame(loop);
    if (G.S.tuto < 99 && G.S.tuto > 0) setTimeout(tutoShow, 400);
  }
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    G.update(dt);
    if (room === "bureau") drawOfficeView(now / 1000);
    else { G.render(sctx, dt, drawBuildGhost); blit(dt); }
    updateTalk();
    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; renderHud(); updateRail(); updateRoomBadges(); updateRoomPanel(); tutoTick(); renderGoals(); updateComboBar(); }
    const t = now / 1000;
    animated.forEach((c) => { if (!c.isConnected) animated.delete(c); else c._draw(t); });
    requestAnimationFrame(loop);
  }
  function fitCanvas() {
    const cwid = world.clientWidth, chei = world.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cwid * dpr)), h = Math.max(1, Math.round(chei * dpr));
    if (world.width !== w || world.height !== h) { world.width = w; world.height = h; }
    V.cw = cwid; V.ch = chei;
    return dpr;
  }
  function blit(dt) {
    const dpr = fitCanvas();
    const rc = ROOMS[room].rect;
    const a = 1 - Math.exp(-dt * 7);
    cam.x += (rc[0] - cam.x) * a; cam.y += (rc[1] - cam.y) * a; cam.w += (rc[2] - cam.w) * a; cam.h += (rc[3] - cam.h) * a;
    const T = Wd.T;
    const k = Math.min(V.cw / (cam.w * T), V.ch / (cam.h * T)) * 0.97;
    V.k = k;
    V.ox = V.cw / 2 - (cam.x + cam.w / 2) * T * k;
    V.oy = V.ch / 2 - (cam.y + cam.h / 2) * T * k;
    // la caméra ne sort pas du restaurant quand celui-ci est plus grand que la vue
    const sw = Wd.W * k, sh = Wd.H * k;
    if (sw >= V.cw) V.ox = Math.min(0, Math.max(V.cw - sw, V.ox)); else V.ox = (V.cw - sw) / 2;
    if (sh >= V.ch) V.oy = Math.min(0, Math.max(V.ch - sh, V.oy));
    const x = wctx;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = "#120b08"; x.fillRect(0, 0, V.cw, V.ch);
    x.imageSmoothingEnabled = false;
    x.drawImage(scene, V.ox, V.oy, Wd.W * k, Wd.H * k);
    // les autres pièces restent visibles, mais dans la pénombre
    const rx = V.ox + cam.x * T * k, ry = V.oy + cam.y * T * k, rw = cam.w * T * k, rh = cam.h * T * k;
    x.save();
    x.beginPath(); x.rect(0, 0, V.cw, V.ch); x.rect(rx, ry, rw, rh);
    x.fillStyle = "rgba(14,8,5,0.68)"; x.fill("evenodd");
    x.strokeStyle = "rgba(201,162,74,0.55)"; x.lineWidth = 2; x.strokeRect(rx - 1, ry - 1, rw + 2, rh + 2);
    x.restore();
  }
  function toScreen(wx, wy) { return { x: V.ox + wx * V.k, y: V.oy + wy * V.k }; }

  /* ----- le bureau ----- */
  function drawOfficeView(t) {
    const dpr = fitCanvas();
    const k = Math.min(V.cw / Wd.OFFICE_W, V.ch / Wd.OFFICE_H);
    V.ok = k; V.oox = (V.cw - Wd.OFFICE_W * k) / 2; V.ooy = (V.ch - Wd.OFFICE_H * k) / 2;
    const S = G.S;
    octx.clearRect(0, 0, Wd.OFFICE_W, Wd.OFFICE_H);
    Wd.drawOffice(octx, t, {
      hour: G.live && G.live.open ? G.live.hour : 10,
      candidates: S.candidates.length, legends: S.legends.length, stars: G.starsOf(S.rep), regulars: S.regulars.length,
      chefLook: chefLook(), hover: officeHover, badges: officeBadges(),
    });
    const x = wctx;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = "#120b08"; x.fillRect(0, 0, V.cw, V.ch);
    x.imageSmoothingEnabled = false;
    x.drawImage(officeCv, V.oox, V.ooy, Wd.OFFICE_W * k, Wd.OFFICE_H * k);
    placeOfficeSpots();
  }
  let _chefLook = null;
  function chefLook() {
    if (!_chefLook) _chefLook = { role: "cook", skin: "#e8b48a", hair: "#3b2416", long: false, shirt: "#f4f4f4", pants: "#1d1d24", sprite: "cook0" };
    return _chefLook;
  }
  function officeBadges() {
    const S = G.S;
    return { habitues: S.regulars.some((r) => r._new), recrutement: S.candidates.length && !S.flags.sawCands };
  }
  function placeOfficeSpots() {
    const box = $("#office");
    if (box.hidden) return;
    if (!box.children.length) {
      Object.entries(Wd.OFFICE_SPOTS).forEach(([k, z]) => {
        const b = el("button", "office__spot", `<span>${esc(z.label)}</span>`);
        b.dataset.spot = k;
        b.addEventListener("pointerenter", () => { officeHover = k; });
        b.addEventListener("pointerleave", () => { officeHover = null; });
        b.addEventListener("click", () => { if (k === "biblio") { openEncyclo(); return; } bureauTab = k; renderPanel(); });
        box.append(b);
      });
    }
    $$(".office__spot", box).forEach((b) => {
      const z = Wd.OFFICE_SPOTS[b.dataset.spot];
      Object.assign(b.style, { left: V.oox + z.x * V.ok + "px", top: V.ooy + z.y * V.ok + "px", width: z.w * V.ok + "px", height: z.h * V.ok + "px" });
      b.classList.toggle("is-on", bureauTab === b.dataset.spot);
    });
  }

  /* ----- changer de pièce ----- */
  $$("#rooms [data-room]").forEach((b) => b.addEventListener("click", () => switchRoom(b.dataset.room)));
  function switchRoom(r, instant) {
    if (!ROOMS[r]) return;
    room = r;
    $$("#rooms [data-room]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.room === r)));
    if (instant && ROOMS[r].rect) { const rc = ROOMS[r].rect; cam.x = rc[0]; cam.y = rc[1]; cam.w = rc[2]; cam.h = rc[3]; }
    $("#office").hidden = r !== "bureau";
    $("#railbox").hidden = r === "bureau";
    $("#view").dataset.room = r;
    if (!instant) { world.classList.remove("is-switch"); void world.offsetWidth; world.classList.add("is-switch"); }
    const plate = $("#roomplate");
    plate.innerHTML = `<b>${esc(ROOMS[r].name)}</b><small>${esc(ROOMS[r].sub)}</small>`;
    plate.classList.remove("is-in"); void plate.offsetWidth; plate.classList.add("is-in");
    setBuild(null);
    hidePop();
    if (r === "bureau") G.S.flags.sawCands = true;
    renderPanel();
  }
  // compatibilité avec les anciens appels
  function switchTab(t) {
    if (t === "labo") { openLab(); return; }
    if (t === "encyclo") { openEncyclo(); return; }
    if (t === "carte") switchRoom("cuisine");
    else if (t === "equipe") { bureauTab = "recrutement"; switchRoom("bureau"); }
    else switchRoom("salle");
  }
  function updateRoomBadges() {
    const L = G.live, open = L && L.open;
    const set = (r, n, hot) => {
      const b = $(`#rooms [data-room="${r}"] .badge`);
      b.hidden = !n; b.textContent = n || ""; b.classList.toggle("is-hot", !!hot);
    };
    if (open) {
      const angry = L.groups.filter((g) => g.patience < 35 && ["waitingTable", "waitingOrder", "waitingFood", "waitingDrink"].includes(g.state)).length;
      const waiting = L.groups.filter((g) => ["waitingTable", "waitingOrder"].includes(g.state)).length;
      set("salle", angry || waiting, angry > 0);
      const helps = L.tickets.filter((tk) => G.canMini(tk)).length;
      set("cuisine", L.tickets.filter((tk) => tk.status !== "carried").length, helps > 0);
      set("bar", L.drinks.length, false);
    } else { set("salle", 0); set("cuisine", 0); set("bar", 0); }
    const ob = officeBadges();
    set("bureau", ob.habitues || ob.recrutement ? "!" : 0, false);
  }

  /* ----- bulles de dialogue ----- */
  const talkEls = new Map();
  function updateTalk() {
    const box = $("#talk");
    const L = G.live;
    const shown = new Set();
    if (L && L.open && room !== "bureau") {
      const rc = ROOMS[room].rect;
      const list = L.agents.filter((a) => a.say && a.x >= rc[0] - 0.5 && a.x <= rc[0] + rc[2] - 0.3 && a.y >= rc[1] - 0.5 && a.y <= rc[1] + rc[3])
        .sort((a, b) => b.say.t - a.say.t).slice(0, 7);
      list.forEach((a) => {
        let d = talkEls.get(a.id);
        if (!d) { d = el("div", "say"); talkEls.set(a.id, d); box.append(d); }
        if (d._text !== a.say.text) {
          d._text = a.say.text; d.textContent = a.say.text;
          const g = a.group;
          d.className = "say" + (a.kind === "staff" ? " is-staff" : g && g.vip ? " is-vip" : g && g.regular ? " is-reg" : a.critic ? " is-critic" : "");
          d.classList.remove("is-pop"); void d.offsetWidth; d.classList.add("is-pop");
        }
        const p = toScreen(a.x * Wd.T + 8, a.y * Wd.T - (a.seated ? 12 : 14));
        d.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
        d.style.opacity = a.say.t < 0.35 ? a.say.t / 0.35 : 1;
        shown.add(a.id);
      });
    }
    talkEls.forEach((d, idd) => { if (!shown.has(idd)) { d.remove(); talkEls.delete(idd); } });
  }

  /* ---------- barre du haut ---------- */
  function renderHud() {
    const S = G.S, L = G.live;
    $("#hud-day").textContent = `Jour ${S.day}`;
    const h = L && L.open ? L.hour : null;
    $("#hud-clock").textContent = h == null ? "Fermé" : `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
    $("#hud-money").textContent = money(S.money);
    $("#hud-money").style.color = S.money < 0 ? "var(--red)" : "";
    $("#hud-stars").innerHTML = starsHTML(G.starsOf(S.rep)).replace('class="stars"', "");
    const need = G.xpNeed(S.level);
    $("#hud-lvl b").textContent = `Niv. ${S.level}`;
    $("#hud-lvl i").style.width = Math.min(100, (S.xp / need) * 100) + "%";
    $("#hud-lvl small").textContent = S.picks.length ? `${S.picks.length} carte${S.picks.length > 1 ? "s" : ""} !` : `${S.xp} / ${need}`;
    $("#hud-lvl").classList.toggle("has-pick", S.picks.length > 0);
    const open = L && L.open;
    $("#btn-open").hidden = !!open;
    $("#btn-boost").hidden = !open;
    $(".speed").style.visibility = open ? "visible" : "hidden";
    if (open) {
      $("#btn-boost").classList.toggle("is-cd", L.boostCd > 0);
      $("#btn-boost").textContent = L.boost > 0 ? `Coup de fouet ${Math.ceil(L.boost)} s` : L.boostCd > 0 ? `Prêt dans ${Math.ceil(L.boostCd)} s` : "Coup de fouet";
      $$(".speed button").forEach((b) => b.classList.toggle("is-on", L.paused ? b.dataset.speed === "0" : +b.dataset.speed === L.speed));
    }
  }
  $$(".speed button").forEach((b) => b.addEventListener("click", () => setSpeed(+b.dataset.speed)));
  $("#hud-lvl").addEventListener("click", () => { if (G.S.picks.length) openPick(); else { bureauTab = "cartes"; switchRoom("bureau"); } });
  function setSpeed(v) {
    const L = G.live;
    if (!L) return;
    if (v === 0) L.paused = !L.paused; else { L.paused = false; L.speed = v; }
    renderHud();
  }
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if ($(".mini")) return;
    if (e.code === "Space" && G.live && G.live.open) { e.preventDefault(); setSpeed(0); }
    if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code) && $("#modal").hidden && $("#show").hidden) switchRoom(["salle", "cuisine", "bar", "bureau"][+e.code.slice(5) - 1]);
    if (e.key === "Escape") { if (!$("#modal").hidden) closeModal(); else if (build) setBuild(null); hidePop(); }
  });
  $("#btn-boost").addEventListener("click", () => { if (G.boost()) toast("Toute l'équipe accélère pendant 15 secondes !"); });
  $("#btn-open").addEventListener("click", () => {
    const S = G.S;
    if (!S.menu.length) { toast("Ta carte est vide : ajoute au moins un plat."); switchTab("carte"); return; }
    if (!S.staff.some((s) => s.role === "cook")) { toast("Il te faut au moins un cuisinier."); switchTab("equipe"); return; }
    if (!S.staff.some((s) => s.role === "waiter")) { toast("Il te faut au moins un serveur."); switchTab("equipe"); return; }
    const miss = G.missingStations();
    if (miss.length) toast(`Attention : il manque ${miss.map(stationName).join(", ")} pour certains plats.`);
    setBuild(null);
    G.startDay();
    switchRoom("salle");
    showBanner("event", `Jour ${S.day} · le restaurant est ouvert !`);
    FX.wind({ n: 18, color: "#fff2d8", leaves: ["#e8b84a", "#c8642e", "#8fbf5a"] });
    if (S.tuto >= 99) setTimeout(() => { const L = G.live; if (L && L.event) mentorSay(`${G.LN.EVENTS[L.event].title} : ${G.LN.EVENTS[L.event].text}`, 9000); else if (Math.random() < 0.4) mentorSay(G.LN.MENTOR.open[Math.floor(Math.random() * 2)], 5000); }, 900);
  });
  const stationName = (st) => (D.FURNITURE.find((f) => f.station === st) || {}).name || st;

  G.on((type, data) => {
    if (type === "money") renderHud();
    if (type === "tickets") renderRail();
    if (type === "end") setTimeout(() => endModal(data), 400);
    if (type === "day") { renderRail(); renderPanel(); }
    if (type === "event") { const c = $("#event-chip"); c.hidden = false; c.innerHTML = `<b>${esc(data.title)}</b><span>${esc(data.text)}</span>`; }
    if (type === "banner") showBanner(data.kind, data.text);
    if (type === "mentor" && G.S.tuto >= 99) mentorSay(data.text, 8000);
    if (type === "regularNew") { data._new = true; toast(`Nouvel habitué : ${data.name} ! Retrouve-le dans le carnet du bureau.`); }
    if (type === "regularIn") toast(`${data.name}, ton habitué·e, est de retour !`);
    if (type === "regularGift") { data.reg._new = true; showBanner("gift", data.text); }
    if (type === "regularLost") toast(`${data.name} ne reviendra plus… Ses dernières visites l'ont déçu·e.`);
    if (type === "xp") renderHud();
    if (type === "levelup") { renderHud(); showBanner("level", `Niveau ${data.level} ! Choisis une carte`); const r = $("#hud-lvl").getBoundingClientRect(); FX.levelUp(r.left + r.width / 2, r.top + r.height / 2); setTimeout(() => openPick(), 1100); }
    if (type === "card") toast(`Carte obtenue : ${data.name}`);
    if (type === "combo") updateCombo(data);
    if (type === "goal") { showBanner("goal", `Objectif réussi : ${data.text} (+${data.cash} €)`); renderGoals(true); const r = $("#goals").getBoundingClientRect(); if (r.width) { FX.confetti(r.left + r.width / 2, r.top + 20, 40); FX.ring(r.left + r.width / 2, r.top + r.height / 2, { color: "#8fe3a8", radius: 160 }); } }
    if (type === "allGoals") setTimeout(() => { showBanner("level", "Tous les objectifs du jour ! Bonus d'expérience"); const r = $("#goals").getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top, 90); FX.rays(r.left + r.width / 2, r.top + r.height / 2, { color: "#ffd84a", radius: 300 }); }, 3700);
    if (type === "goldIn") fxAtGroup(data.g, (p) => FX.goldArrive(p.x, p.y));
    if (type === "vipIn") fxAtGroup(data.g, (p) => { FX.pillar(p.x, p.y, { color: "#ffffff", w: 46 }); FX.stars(p.x, p.y - 20, 10, "#ffffff"); });
    if (type === "goldPaid") fxAtGroup(data.g, (p) => FX.goldPaid(p.x, p.y), true);
    if (type === "regularNew") { const r = $("#view").getBoundingClientRect(); FX.hearts(r.left + r.width / 2, r.top + r.height / 2, 22); }
  });
  function showBanner(kind, text) {
    const b = $("#banner");
    b.className = "banner is-" + kind;
    b.textContent = text;
    b.hidden = false;
    b.classList.remove("is-in"); void b.offsetWidth; b.classList.add("is-in");
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.hidden = true; }, 3600);
  }

  /* ---------- tickets ---------- */
  let railKey = "";
  function renderRail() {
    const L = G.live;
    const box = $("#rail");
    const key = L && L.open ? [...L.tickets].sort((a, b) => (b.prio || 0) - (a.prio || 0) || a.t - b.t).map((t) => t.id).join() + "|" + L.drinks.map((d) => d.id).join() : "closed";
    if (key === railKey && box.children.length) { updateRail(); return; }
    railKey = key;
    box.innerHTML = "";
    if (!L || !L.open) { box.append(el("div", "rail__empty", "Le restaurant est fermé. Prépare ta carte et ton équipe, puis clique sur « Ouvrir le restaurant ».")); $("#rail-count").textContent = ""; return; }
    const list = [...L.tickets].sort((a, b) => (b.prio || 0) - (a.prio || 0) || a.t - b.t);
    list.forEach((tk) => {
      const b = el("button", "ticket");
      b._tk = tk;
      const c = dishCanvas(tk.recipe, 44, true);
      b.append(c);
      b.insertAdjacentHTML("beforeend", `<b>${esc(tk.recipe.name)}</b><small data-st></small><div class="bar"><i></i></div><span class="ticket__help" role="button" tabindex="0" hidden>Aider</span>`);
      b.addEventListener("click", (e) => {
        if (e.target.closest(".ticket__help")) { helpCook(tk); return; }
        G.prioritize(tk); toast(`« ${tk.recipe.name} » passe en priorité.`);
      });
      box.append(b);
    });
    L.drinks.forEach((d) => {
      const b = el("div", "ticket is-drink");
      b._dk = d;
      b.append(drinkCanvas(d.drink, 40, false));
      b.insertAdjacentHTML("beforeend", `<b>${esc(G.DRK[d.drink].name)}</b><small data-st></small>`);
      box.append(b);
    });
    if (!box.children.length) box.append(el("div", "rail__empty", "Aucune commande pour l'instant."));
    updateRail();
  }
  function updateRail() {
    const L = G.live;
    if (!L) return;
    $("#rail-count").textContent = L.open ? `${L.tickets.length} plat${L.tickets.length > 1 ? "s" : ""} · ${L.drinks.length} boisson${L.drinks.length > 1 ? "s" : ""}` : "";
    $$("#rail .ticket").forEach((b) => {
      if (b._tk) {
        const tk = b._tk;
        const st = G.TECH[tk.recipe.tech].station;
        const blocked = tk.status === "queued" && !G.stationsOf(st).length;
        b.classList.toggle("is-ready", tk.status === "ready");
        b.classList.toggle("is-prio", (tk.prio || 0) > 0);
        b.classList.toggle("is-blocked", blocked);
        const txt = blocked ? `Il manque : ${stationName(st)}` : { queued: "En attente", cooking: "En cuisine", plating: "Dressage", ready: "Prêt, à servir", carried: "En route" }[tk.status];
        b.querySelector("[data-st]").textContent = txt;
        b.querySelector(".bar i").style.width = (tk.status === "cooking" ? tk.progress * 100 : tk.status === "queued" ? 0 : 100) + "%";
        const can = G.canMini(tk);
        b.querySelector(".ticket__help").hidden = !can;
        b.classList.toggle("can-help", can);
        b.classList.toggle("is-helped", !!tk.miniDone);
      } else if (b._dk) {
        b.querySelector("[data-st]").textContent = { queued: "En attente", making: "Au bar", ready: "Prête" }[b._dk.status] || "";
      }
    });
  }

  /* ================= PANNEAUX (un par pièce) ================= */
  function renderPanel() {
    const p = $("#panel");
    p.innerHTML = "";
    p.dataset.room = room;
    ({ salle: panelSalle, cuisine: panelCuisine, bar: panelBar, bureau: panelBureau }[room] || panelSalle)(p);
    tutoSpot();
  }
  function updateRoomPanel() {
    if (room === "salle") updateSalle();
    if (room === "cuisine" || room === "bar") updateStaffCards();
  }
  const openNow = () => G.live && G.live.open;

  function staffCards(role) {
    const S = G.S, box = el("div", "staffcards");
    S.staff.filter((s) => s.role === role).forEach((s) => {
      const c = el("div", "card row");
      c.dataset.sid = s.id;
      c.append(personCanvas(s.look, 30));
      c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(s.name)}</b> <span class="tiny">${ROLE[s.role]}</span><div class="tiny" data-doing>Au repos</div><div class="meter" title="Fatigue"><i data-fat style="width:0%;background:#8e7cff"></i></div></div>`);
      box.append(c);
    });
    if (!box.children.length) box.innerHTML = `<div class="warn">Personne à ce poste. Recrute au bureau.</div>`;
    return box;
  }
  function updateStaffCards() {
    const L = G.live;
    $$("#panel [data-sid]").forEach((c) => {
      const a = L && L.open ? L.agents.find((x) => x.id === c.dataset.sid) : null;
      const doing = !a ? "Au repos" : !a.task ? "Disponible" : { cook: `Cuisine : ${a.task.ticket?.recipe.name || ""}`, deliver: "Apporte un plat", drinkdeliver: "Apporte une boisson", order: "Prend une commande", clean: "Débarrasse une table", drink: "Prépare une boisson" }[a.task.kind] || "Occupé";
      c.querySelector("[data-doing]").textContent = doing;
      c.querySelector("[data-fat]").style.width = (a ? Math.min(100, a.fatigue) : 0) + "%";
    });
  }
  function warnings() {
    const S = G.S, w = [];
    G.missingStations().forEach((st) => w.push(`Un plat de ta carte demande un poste « ${stationName(st)} ». Installe-le dans la cuisine.`));
    if (!S.menu.length) w.push("Ta carte est vide : ajoute des plats dans la cuisine.");
    if (S.money < 0) w.push("Tu es dans le rouge : vérifie tes prix et tes salaires au bureau.");
    return w.map((t) => `<div class="warn">${esc(t)}</div>`).join("");
  }
  function buildSection(p, ids, title) {
    const S = G.S;
    const wrap = el("details", "buildsec");
    wrap.open = !!build;
    wrap.innerHTML = `<summary>${esc(title)}</summary><div class="row" style="margin:8px 0 10px"><button class="btn btn--sm ${build === "sell" ? "btn--primary" : ""}" data-sell>Vendre un élément (50 % remboursés)</button></div><div class="cat"></div>`;
    D.FURNITURE.filter((f) => ids(f)).forEach((f) => {
      const b = el("button", "catitem" + (build === f.id ? " is-on" : ""));
      b.append(furnitureCanvas(f.id));
      b.insertAdjacentHTML("beforeend", `<b>${esc(f.name)}</b><small>${esc(f.desc)}</small><small style="color:var(--gold)">${f.cost} €</small>`);
      b.disabled = S.money < f.cost;
      b.addEventListener("click", () => { setBuild(build === f.id ? null : f.id); renderPanel(); });
      $(".cat", wrap).append(b);
    });
    $("[data-sell]", wrap).addEventListener("click", () => { setBuild(build === "sell" ? null : "sell"); renderPanel(); });
    p.append(wrap);
  }

  /* ----- la salle ----- */
  function panelSalle(p) {
    const S = G.S;
    p.innerHTML = `<h2>La salle</h2><p class="lead">${openNow() ? "Écoute tes clients ! Clique sur un client pour voir qui il est, ou lui offrir un verre s'il s'impatiente." : "Le restaurant est fermé. Arrange ta salle, puis ouvre quand tu es prêt."}</p>
      <div id="svc-warn">${warnings()}</div>
      <div class="card"><div class="row"><div class="grow"><b>Réputation</b><div class="tiny">Elle attire plus de clients et débloque des ingrédients.</div></div>${starsHTML(G.starsOf(S.rep))}</div>
        <div class="meter" style="margin-top:8px"><i style="width:${(G.starsOf(S.rep) % 1) * 100}%"></i></div></div>
      <div class="card" id="svc-room"></div>
      <h3>Habitués dans la salle</h3><div id="svc-regs"></div>
      <h3>Ce qu'ils en disent</h3><div class="reviews" id="svc-reviews"></div>`;
    p.append(staffCards("waiter"));
    $(".staffcards", p).insertAdjacentHTML("beforebegin", `<h3>Les serveurs</h3>`);
    buildSection(p, (f) => f.id === "table2" || f.id === "table4" || (f.deco && f.id !== "lanterne"), "Aménager la salle");
    updateSalle(true);
  }
  function updateSalle(full) {
    const S = G.S, L = G.live;
    const room2 = $("#svc-room");
    if (!room2) return;
    if (L && L.open) {
      const waiting = L.groups.filter((g) => g.state === "waitingTable").length;
      const seated = L.groups.filter((g) => g.table && g.state !== "leaving").reduce((s2, g) => s2 + g.size, 0);
      room2.innerHTML = `<div class="row"><div class="grow">Clients installés</div><b>${seated} / ${G.seatsTotal()}</b></div><div class="row"><div class="grow">En attente d'une table</div><b>${waiting}</b></div><div class="row"><div class="grow">Servis aujourd'hui</div><b>${L.day.served}</b></div><div class="row"><div class="grow">Partis mécontents</div><b style="color:${L.day.lost ? "var(--red)" : ""}">${L.day.lost}</b></div><div class="row"><div class="grow">Recette du jour</div><b style="color:var(--gold)">${money(L.day.revenue + L.day.tips)}</b></div>`;
      const regs = L.groups.filter((g) => g.regular && g.state !== "leaving");
      const rb = $("#svc-regs");
      const key = regs.map((g) => g.regular.id).join();
      if (rb._k !== key) {
        rb._k = key;
        rb.innerHTML = "";
        if (!regs.length) rb.innerHTML = `<div class="tiny">Aucun habitué pour le moment.</div>`;
        regs.forEach((g) => { const c = el("div", "card row"); c.append(personCanvas(g.regular.look, 26)); c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(g.regular.name)}</b> <span class="tiny">${esc(traitName(g.regular.trait))}</span><div class="tiny">${g.regular.visits} visite${g.regular.visits > 1 ? "s" : ""}</div></div>${hearts(g.regular.affection)}`); rb.append(c); });
      }
      const rv = $("#svc-reviews");
      if (rv._n !== L.day.reviews.length) { rv._n = L.day.reviews.length; rv.innerHTML = L.day.reviews.slice().reverse().map((r) => `<div class="review ${r.critic ? "is-critic" : ""}">${esc(r.text)}</div>`).join("") || `<div class="tiny">Les avis arrivent au fil du service.</div>`; }
    } else {
      room2.innerHTML = `<div class="row"><div class="grow">Places assises</div><b>${G.seatsTotal()}</b></div><div class="row"><div class="grow">Plats à la carte</div><b>${S.menu.length} / ${G.MAX_MENU}</b></div><div class="row"><div class="grow">Ambiance (déco)</div><b>${G.decoScore()}</b></div><div class="row"><div class="grow">Habitués</div><b>${S.regulars.length}</b></div>`;
      if (full) { $("#svc-regs").innerHTML = `<div class="tiny">Ils apparaîtront pendant le service.</div>`; $("#svc-reviews").innerHTML = `<div class="tiny">Les avis des clients apparaîtront ici pendant le service.</div>`; }
    }
  }
  const traitName = (id) => (G.LN.TRAITS.find((t) => t.id === id) || {}).name || "";
  const hearts = (v) => `<span class="hearts" title="Affection ${Math.round(v)} / 100">${[1, 2, 3, 4, 5].map((i) => `<i class="${v >= i * 20 - 10 ? "on" : ""}"></i>`).join("")}</span>`;

  /* ----- la cuisine ----- */
  function panelCuisine(p) {
    p.innerHTML = `<h2>La cuisine</h2><p class="lead">Quand un plat cuit, clique sur « Aider » (sur le ticket ou sur le cuisinier) pour un mini-jeu : un plat meilleur et plus rapide.</p>
      <div id="svc-warn">${warnings()}</div>
      <div class="bigbtns"><button class="btn btn--big btn--primary" id="btn-lab">Labo de recettes</button><button class="btn btn--big" id="btn-enc">Encyclopédie</button></div>
      <h3>La brigade</h3>`;
    p.append(staffCards("cook"));
    const carte = el("div");
    p.append(carte);
    panelCarte(carte, true);
    buildSection(p, (f) => !!f.station, "Installer des postes de cuisson");
    $("#btn-lab", p).addEventListener("click", openLab);
    $("#btn-enc", p).addEventListener("click", openEncyclo);
    updateStaffCards();
  }

  /* ----- le bar ----- */
  function panelBar(p) {
    const S = G.S;
    p.innerHTML = `<h2>Le bar</h2><p class="lead">Le barman prépare les boissons de la salle et sert les clients assis au comptoir. Les boissons rapportent gros pour peu de travail.</p><h3>Le barman</h3>`;
    p.append(staffCards("bar"));
    const dl = el("div");
    dl.innerHTML = `<h3>La carte des boissons</h3>`;
    const lvl = G.unlockedLevel();
    D.DRINKS.forEach((d) => {
      const locked = d.lvl > lvl;
      const on = S.drinksMenu.includes(d.id);
      const c = el("div", "card row");
      c.append(drinkCanvas(d.id, 40, false));
      c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(d.name)}</b><div class="tiny">${locked ? `Débloqué à ${d.lvl + 1} étoiles` : `${d.price} € · coût ${d.cost} €`}</div></div>`);
      if (!locked) {
        const sw = el("button", "switch");
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", d.name);
        sw.addEventListener("click", () => { S.drinksMenu = on ? S.drinksMenu.filter((x) => x !== d.id) : [...S.drinksMenu, d.id]; G.save(); renderPanel(); });
        c.append(sw);
      } else c.style.opacity = 0.5;
      dl.append(c);
    });
    p.append(dl);
    buildSection(p, (f) => f.id === "tabouret" || f.id === "lanterne" || f.id === "aquarium" || f.id === "plante", "Aménager le bar");
    updateStaffCards();
  }

  /* ----- le bureau ----- */
  function panelBureau(p) {
    const tabs = [["cartes", "Cartes"], ["comptes", "Comptes"], ["recrutement", "Recrutement"], ["habitues", "Habitués"], ["journal", "Journal"], ["aide", "Aide"]];
    p.innerHTML = `<h2>Le bureau</h2><p class="lead">Clique sur les objets du bureau, ou choisis une rubrique.</p><div class="subtabs" role="tablist"></div><div id="bureau-body"></div>`;
    tabs.forEach(([k, label]) => {
      const b = el("button", bureauTab === k ? "is-on" : "", esc(label));
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(bureauTab === k));
      b.addEventListener("click", () => { bureauTab = k; renderPanel(); });
      $(".subtabs", p).append(b);
    });
    const body = $("#bureau-body", p);
    ({ cartes: secCartes, comptes: secComptes, recrutement: panelEquipe, habitues: secHabitues, journal: secJournal, aide: secAide }[bureauTab] || secComptes)(body);
  }
  function secCartes(b) {
    const S = G.S;
    const need = G.xpNeed(S.level);
    const owned = Object.values(S.cards).reduce((a, n) => a + n, 0);
    b.innerHTML = `<div class="card"><div class="row"><div class="grow"><b>Niveau ${S.level}</b><div class="tiny">${S.xp} / ${need} XP · ${S.rerolls} relance${S.rerolls > 1 ? "s" : ""} · série de ${S.streak || 0} jour${(S.streak || 0) > 1 ? "s" : ""} rentable${(S.streak || 0) > 1 ? "s" : ""} (+${Math.min(30, (S.streak || 0) * 3)} % d'XP)</div></div></div><div class="meter" style="margin-top:8px"><i style="width:${(S.xp / need) * 100}%;background:#6fb8ff"></i></div></div>
      ${S.picks.length ? `<button class="btn btn--primary" id="open-picks" style="width:100%;margin-bottom:10px">Ouvrir ${S.picks.length} carte${S.picks.length > 1 ? "s" : ""} en attente</button>` : ""}
      <p class="tiny" style="margin:4px 0 10px">Chaque niveau te fait choisir 1 carte parmi 3. Plus ton niveau monte, plus les cartes rares, épiques et légendaires apparaissent.</p>
      <h3>Ta collection · ${owned} carte${owned > 1 ? "s" : ""}</h3><div class="collection"></div>`;
    const col = $(".collection", b);
    const list = CC.CARDS.filter((c) => S.cards[c.id]);
    if (!list.length) col.innerHTML = `<div class="tiny">Pas encore de carte. Monte de niveau en servant tes clients, ou achète un paquet.</div>`;
    list.forEach((c) => col.append(cardEl(c, S.cards[c.id], { small: true })));
    const total = CC.CARDS.length;
    col.insertAdjacentHTML("afterend", `<p class="tiny" style="margin-top:8px">${list.length} cartes différentes sur ${total}. Les légendaires sont très rares : elles apparaissent surtout aux niveaux élevés.</p>`);
    const op = $("#open-picks", b);
    if (op) op.addEventListener("click", openPick);
  }
  function secComptes(b) {
    const S = G.S;
    const sal = S.staff.reduce((a, x) => a + x.salary, 0);
    const hist = S.history.slice(-12);
    const max = Math.max(50, ...hist.map((h) => Math.abs(h.profit)));
    b.innerHTML = `<div class="card"><div class="row"><div class="grow">Caisse</div><b style="color:${S.money < 0 ? "var(--red)" : "var(--gold)"}">${money(S.money)}</b></div>
      <div class="row"><div class="grow">Salaires par jour</div><b>${money(sal)}</b></div>
      <div class="row"><div class="grow">Clients servis (total)</div><b>${S.stats.served}</b></div>
      <div class="row"><div class="grow">Chiffre d'affaires (total)</div><b>${money(S.stats.revenue)}</b></div></div>
      <h3>Bénéfice des derniers jours</h3>
      <div class="chart">${hist.length ? hist.map((h) => `<div class="chart__col" title="Jour ${h.day} : ${money(h.profit)}"><i class="${h.profit >= 0 ? "pos" : "neg"}" style="height:${Math.max(3, (Math.abs(h.profit) / max) * 100)}%"></i><small>J${h.day}</small></div>`).join("") : `<div class="tiny">Le graphique se remplira après ton premier service.</div>`}</div>
      <h3>Conseils du jour</h3><div>${adviceList().map((t) => `<div class="card tiny">${esc(t)}</div>`).join("")}</div>`;
  }
  function adviceList() {
    const S = G.S, out = [];
    const last = S.history[S.history.length - 1];
    const cooks = S.staff.filter((s) => s.role === "cook").length, waiters = S.staff.filter((s) => s.role === "waiter").length;
    if (last && last.sat < 55) out.push("La satisfaction était basse hier : améliore tes recettes au Labo ou baisse un peu les prix.");
    if (waiters < cooks) out.push("Tu as plus de cuisiniers que de serveurs : les plats risquent d'attendre sur la passe.");
    if (G.seatsTotal() < 10) out.push("Ta salle est petite : ajoute des tables pour accueillir plus de clients.");
    if (!S.staff.some((s) => s.role === "bar")) out.push("Un barman rapporte beaucoup : les boissons sont très rentables.");
    if (S.menu.length < 4) out.push("Une carte plus variée attire plus de monde. Vise 5 ou 6 plats.");
    if (G.decoScore() < 10) out.push("Un peu de décoration rend les clients plus heureux (et plus généreux).");
    if (!out.length) out.push("Tout roule ! Cherche les 60 classiques et les 12 légendes pour faire grimper ta réputation.");
    return out.slice(0, 3);
  }
  function secHabitues(b) {
    const S = G.S;
    S.regulars.forEach((r) => { delete r._new; });
    b.innerHTML = `<p class="tiny" style="margin-bottom:10px">Un client ravi peut devenir un habitué. Plus il revient, plus il t'apprécie : à 3 visites il fait ta pub, à 5 il te confie une recette, à 8 il vient avec des amis.</p><div id="regs"></div><h3>Recettes confiées</h3><div id="secrets"></div>`;
    const box = $("#regs", b);
    if (!S.regulars.length) box.innerHTML = `<div class="tiny">Pas encore d'habitués. Soigne tes clients pendant le service !</div>`;
    S.regulars.slice().sort((a, c) => c.affection - a.affection).forEach((r) => {
      const c = el("div", "card");
      const head = el("div", "row");
      head.append(personCanvas(r.look, 34));
      const fav = S.recipes.find((x) => x.id === r.fav);
      const tr = G.LN.TRAITS.find((t) => t.id === r.trait) || {};
      head.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(r.name)}</b> <span class="tiny">${esc(tr.name || "")}${r.fan ? " · fan" : ""}</span><div class="tiny">${esc(tr.desc || "")}</div></div>${hearts(r.affection)}`);
      c.append(head);
      c.insertAdjacentHTML("beforeend", `<div class="tiny" style="margin-top:6px">Plat préféré : <b>${fav ? esc(fav.name) : "—"}</b> · ${r.visits} visite${r.visits > 1 ? "s" : ""} · dernière note ${r.lastSat}/100</div>`);
      box.append(c);
    });
    const sb = $("#secrets", b);
    if (!S.secrets.length) sb.innerHTML = `<div class="tiny">À 5 visites, un habitué te confie la recette d'un grand classique.</div>`;
    S.secrets.forEach((cid) => {
      const k = D.CLASSICS.find((x) => x.id === cid);
      if (!k) return;
      const ING = G.ING;
      const parts = [ING[k.need.base].name, k.need.proteine !== "aucune" ? ING[k.need.proteine].name : null, G.TECH[k.need.tech].name, k.need.sauce !== "nosauce" ? ING[k.need.sauce].name : null, ...k.need.items.map((i) => ING[i].name)].filter(Boolean);
      const found = (S.classics || []).includes(cid);
      sb.insertAdjacentHTML("beforeend", `<div class="card"><b>${esc(k.name)}</b> ${found ? '<span class="tiny" style="color:var(--green)">déjà cuisiné</span>' : ""}<div class="tiny">${esc(parts.join(" · "))}</div></div>`);
    });
  }
  function secJournal(b) {
    const L = G.live, S = G.S;
    const rv = L ? L.day.reviews : [];
    b.innerHTML = `<h3>Avis du jour</h3><div class="reviews">${rv.slice().reverse().map((r) => `<div class="review ${r.critic ? "is-critic" : ""}">${esc(r.text)}</div>`).join("") || '<div class="tiny">Aucun avis pour l\'instant.</div>'}</div>
      <h3>Tes trophées</h3><div class="card"><div class="row"><div class="grow">Plats légendaires</div><b>${S.legends.length} / ${D.LEGENDS.length}</b></div><div class="row"><div class="grow">Grands classiques</div><b>${(S.classics || []).length} / ${D.CLASSICS.length}</b></div><div class="row"><div class="grow">Recettes créées</div><b>${S.recipes.length}</b></div><div class="row"><div class="grow">Habitués</div><b>${S.regulars.length}</b></div></div>`;
  }
  function secAide(b) {
    b.innerHTML = `<div class="card"><b>Les pièces</b><div class="tiny">Touches 1 à 4 pour passer de la salle à la cuisine, au bar et au bureau. Les pastilles sur les onglets signalent ce qui demande ton attention.</div></div>
      <div class="card"><b>Pendant le service</b><div class="tiny">Espace met en pause. Clique sur un ticket pour le passer en priorité, sur « Aider » pour un mini-jeu, sur un client pour lui offrir un verre. Le « Coup de fouet » accélère toute l'équipe.</div></div>
      <div class="card"><b>Progresser</b><div class="tiny">Des clients heureux font monter la réputation. Chaque étoile débloque des ingrédients et des boissons. Les habitués, les classiques et les légendes rendent ta maison célèbre.</div></div>
      <div class="row" style="margin-top:12px"><button class="btn btn--sm" id="tuto-again">Revoir le tutoriel</button></div>`;
    $("#tuto-again", b).addEventListener("click", () => { G.S.tuto = 0; G.save(); tutoShow(); });
  }

  /* ----- carte ----- */
  function panelCarte(p, embedded) {
    const S = G.S;
    p.innerHTML = `<h3>La carte · ${S.menu.length} / ${G.MAX_MENU}</h3><p class="tiny" style="margin-bottom:8px">Active jusqu'à ${G.MAX_MENU} plats. Les clients choisissent selon leurs goûts, leur budget et la qualité.</p><div id="carte-list"></div><div id="carte-drinks" hidden></div>`;
    const list = $("#carte-list", p);
    if (!S.recipes.length) list.innerHTML = `<div class="tiny">Aucune recette. Ouvre le Labo pour en créer une.</div>`;
    S.recipes.slice().reverse().forEach((r) => {
      const on = S.menu.includes(r.id);
      const st = G.TECH[r.tech].station;
      const miss = !G.stationsOf(st).length;
      const card = el("div", "card menuitem");
      card.append(dishCanvas(r, 56, true));
      card.insertAdjacentHTML("beforeend", `<div><b>${esc(r.name)}</b><div class="row" style="gap:6px;margin-top:3px">${starsHTML(r.quality / 20)} ${flag(r.cuisine)}</div>
        <div class="tiny">Coût ${r.cost.toFixed(1)} € · ${G.TECH[r.tech].name}${miss ? ` · <span style="color:var(--red)">manque : ${esc(stationName(st))}</span>` : ""}</div></div>
        <div style="display:grid;gap:6px;justify-items:end"><button class="switch" role="switch" aria-checked="${on}" aria-label="À la carte"></button>
        <div class="price"><button data-d="-1" aria-label="Baisser le prix">−</button><span>${r.price} €</span><button data-d="1" aria-label="Monter le prix">+</button></div></div>`);
      card.addEventListener("click", (e) => {
        if (e.target.closest(".switch")) {
          if (on) S.menu = S.menu.filter((x) => x !== r.id);
          else if (S.menu.length >= G.MAX_MENU) { toast(`La carte est pleine (${G.MAX_MENU} plats). Retire un plat d'abord.`); return; }
          else S.menu.push(r.id);
          G.save(); renderPanel();
        }
        const d = e.target.closest("[data-d]");
        if (d) { r.price = Math.max(1, r.price + +d.dataset.d); G.save(); card.querySelector(".price span").textContent = r.price + " €"; }
      });
      list.append(card);
    });
    if (embedded) return;
    const dl = $("#carte-drinks", p);
    const lvl = G.unlockedLevel();
    D.DRINKS.forEach((d) => {
      const locked = d.lvl > lvl;
      const on = S.drinksMenu.includes(d.id);
      const c = el("div", "card row");
      c.append(drinkCanvas(d.id, 40, false));
      c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(d.name)}</b><div class="tiny">${locked ? `Débloqué à ${d.lvl + 1} étoiles` : `${d.price} € · coût ${d.cost} €`}</div></div>`);
      if (!locked) {
        const sw = el("button", "switch");
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", d.name);
        sw.addEventListener("click", () => { S.drinksMenu = on ? S.drinksMenu.filter((x) => x !== d.id) : [...S.drinksMenu, d.id]; G.save(); renderPanel(); });
        c.append(sw);
      } else c.style.opacity = 0.5;
      dl.append(c);
    });
  }

  /* ----- équipe ----- */
  function panelEquipe(p) {
    const S = G.S, open = G.live && G.live.open;
    const total = S.staff.reduce((s, x) => s + x.salary, 0);
    p.innerHTML = `<p class="tiny" style="margin-bottom:10px">Salaires : <b>${money(total)}</b> par jour, payés le soir. La vitesse, le talent et l'endurance de chacun comptent pendant le service.</p><h3>Ton équipe</h3><div id="eq-list"></div>
      <h3>Candidats</h3><p class="tiny" style="margin-bottom:8px">De nouveaux candidats se présentent chaque jour. L'embauche coûte une journée de salaire.</p><div id="eq-cand"></div>
      <button class="btn btn--sm" id="eq-refresh" style="margin-top:8px">Voir d'autres candidats (50 €)</button>`;
    const card = (s, cand) => {
      const c = el("div", "card");
      const head = el("div", "row");
      head.append(personCanvas(s.look, 40));
      head.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(s.name)}</b> <span class="tiny">${ROLE[s.role]}</span>${s.specialty ? `<div style="margin-top:3px">${flag(s.specialty)}</div>` : ""}</div><b style="color:var(--gold)">${s.salary} €/j</b>`);
      c.append(head);
      c.insertAdjacentHTML("beforeend", `<div class="stats"><span>Vitesse</span>${dots(s.speed)}<span>Talent</span>${dots(s.skill)}<span>Endurance</span>${dots(s.stamina)}</div>`);
      const act = el("div", "row");
      act.style.marginTop = "8px";
      if (cand) {
        const b = el("button", "btn btn--sm btn--primary", `Embaucher (${s.salary} €)`);
        b.disabled = S.money < s.salary;
        b.addEventListener("click", () => {
          if (S.staff.length >= 12) { toast("Ton équipe est au complet (12 personnes)."); return; }
          S.money -= s.salary;
          S.staff.push(s);
          S.candidates = S.candidates.filter((x) => x !== s);
          if (open) G.live.agents.push({ id: s.id, kind: "staff", staff: s, x: s.role === "cook" ? 5 : s.role === "bar" ? 25 : 14, y: s.role === "cook" ? 6 : s.role === "bar" ? 3 : 14, path: [], dir: "down", look: s.look, phase: 0, fatigue: 0, task: null });
          if (open) G.say(G.live.agents[G.live.agents.length - 1], ["Bonjour tout le monde !", "Ravi·e de vous rejoindre !", "Je commence quand ?"], {}, 1);
          G.save(); renderPanel(); renderHud();
          toast(`${s.name} rejoint l'équipe !`);
        });
        act.append(b);
      } else {
        const b = el("button", "btn btn--sm btn--danger", "Renvoyer");
        b.disabled = open || S.staff.filter((x) => x.role === s.role).length <= (s.role === "bar" ? 0 : 1);
        b.title = open ? "Impossible pendant le service" : "";
        b.addEventListener("click", () => { S.staff = S.staff.filter((x) => x !== s); G.save(); renderPanel(); });
        act.append(b);
        act.insertAdjacentHTML("beforeend", `<span class="tiny grow" style="text-align:right">Expérience ${s.xp}</span>`);
      }
      c.append(act);
      return c;
    };
    S.staff.forEach((s) => $("#eq-list", p).append(card(s, false)));
    S.candidates.forEach((s) => $("#eq-cand", p).append(card(s, true)));
    $("#eq-refresh", p).addEventListener("click", () => { if (S.money < 50) return; S.money -= 50; G.rollCandidates(); G.save(); renderPanel(); renderHud(); });
  }

  /* ----- aménagement ----- */
  function panelAmenager(p) {
    const S = G.S;
    p.innerHTML = `<h2>Aménager</h2><p class="lead">Choisis un élément puis clique dans le restaurant pour le poser. Les postes vont en cuisine, les tables en salle, les tabourets devant le bar, les tableaux sur le mur du fond.</p>
      <div class="row" style="margin-bottom:10px"><button class="btn btn--sm ${build === "sell" ? "btn--primary" : ""}" id="am-sell">Vendre un élément (50 % remboursés)</button></div>
      <h3>Cuisine</h3><div class="cat" id="am-k"></div><h3>Salle et bar</h3><div class="cat" id="am-d"></div><h3>Décoration</h3><div class="cat" id="am-x"></div>`;
    D.FURNITURE.forEach((f) => {
      const b = el("button", "catitem" + (build === f.id ? " is-on" : ""));
      b.append(furnitureCanvas(f.id));
      b.insertAdjacentHTML("beforeend", `<b>${esc(f.name)}</b><small>${esc(f.desc)}</small><small style="color:var(--gold)">${f.cost} €</small>`);
      b.disabled = S.money < f.cost;
      b.addEventListener("click", () => { setBuild(build === f.id ? null : f.id); renderPanel(); });
      $(f.station ? "#am-k" : f.deco ? "#am-x" : "#am-d", p).append(b);
    });
    $("#am-sell", p).addEventListener("click", () => { setBuild(build === "sell" ? null : "sell"); renderPanel(); });
  }
  function setBuild(v) {
    build = v;
    if (v && room === "bureau") return;
    $("#view").classList.toggle("is-build", !!v);
    const bar = $("#buildbar");
    if (!v) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = v === "sell" ? `Clique sur un élément pour le vendre <button class="btn btn--sm" id="bb-x">Terminer</button>` : `Pose : <b>${esc(G.FUR[v].name)}</b> · ${G.FUR[v].cost} € <button class="btn btn--sm" id="bb-x">Terminer</button>`;
    $("#bb-x").addEventListener("click", () => { setBuild(null); renderPanel(); });
  }
  function worldPos(e) {
    const r = world.getBoundingClientRect();
    return { x: (e.clientX - r.left - world.clientLeft - V.ox) / V.k, y: (e.clientY - r.top - world.clientTop - V.oy) / V.k };
  }
  world.addEventListener("pointermove", (e) => { hover = worldPos(e); });
  world.addEventListener("pointerleave", () => { hover = null; });
  world.addEventListener("click", (e) => {
    if (room === "bureau") return;
    const p = worldPos(e);
    const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16);
    if (build === "sell") {
      const f = G.furnitureAt(tx, ty);
      if (f && G.sell(f)) { toast(`${G.FUR[f.type].name} vendu.`); renderPanel(); }
      return;
    }
    if (build) {
      const def = G.FUR[build];
      const ok = G.place(build, tx, ty);
      if (ok) { toast(`${def.name} installé.`); renderPanel(); }
      else toast(G.S.money < def.cost ? "Pas assez d'argent." : "Impossible de le poser ici.");
      return;
    }
    const h = G.hit(p.x, p.y);
    if (h && h.kind === "staff" && h.a.task && h.a.task.phase === "cook" && G.canMini(h.a.task.ticket)) { helpCook(h.a.task.ticket); return; }
    if (h) showPop(h, e); else hidePop();
  });
  function drawBuildGhost(x) {
    if (!build || !hover || build === "sell") {
      if (build === "sell" && hover) {
        const f = G.furnitureAt(Math.floor(hover.x / 16), Math.floor(hover.y / 16));
        if (f) { x.fillStyle = "rgba(255,90,95,0.35)"; Wd.footprint(f).forEach(([a, b]) => x.fillRect(a * 16, b * 16, 16, 16)); }
      }
      return;
    }
    const def = G.FUR[build];
    const tx = Math.floor(hover.x / 16), ty = Math.floor(hover.y / 16);
    const ok = Wd.canPlace(build, tx, ty, G.S.furniture);
    x.save();
    x.globalAlpha = 0.65;
    const f = { type: build, x: tx, y: ty };
    if (def.station) Wd.drawStation(x, f, 0, false);
    else if (build === "table2" || build === "table4") { Wd.drawTable(x, f, false); Wd.seatsOf(f).forEach((s) => Wd.chair(x, s.x * 16, s.y * 16, s.face)); }
    else if (build === "tabouret") Wd.drawStool(x, f);
    else Wd.drawDeco(x, f, 0, false);
    x.globalAlpha = 1;
    x.fillStyle = ok ? "rgba(76,210,122,0.28)" : "rgba(255,90,95,0.35)";
    Wd.footprint(f).forEach(([a, b]) => x.fillRect(a * 16, b * 16, 16, 16));
    if (def.station) { x.strokeStyle = ok ? "rgba(76,210,122,0.8)" : "rgba(255,90,95,0.8)"; x.strokeRect(tx * 16 + 0.5, (ty + 1) * 16 + 0.5, 15, 15); }
    x.restore();
  }

  /* ----- bulle d'info sur un client ou un employé ----- */
  function showPop(h, e) {
    const pop = $("#pop");
    const r = $("#view").getBoundingClientRect();
    pop.style.left = Math.min(r.width - 250, Math.max(8, e.clientX - r.left + 12)) + "px";
    pop.style.top = Math.min(r.height - 180, Math.max(8, e.clientY - r.top - 20)) + "px";
    if (h.kind === "group") {
      const g = h.g;
      const st = { arriving: "Arrive", waitingTable: "Attend une table", walking: "S'installe", reading: "Lit la carte", waitingOrder: "Attend qu'on prenne la commande", waitingFood: "Attend ses plats", waitingDrink: "Attend sa boisson", eating: "Mange", drinking: "Boit un verre", leaving: "S'en va" }[g.state];
      const favs = [...new Set(g.favs)].map(flag).join(" ");
      const who = g.regular ? `${esc(g.regular.name)} · habitué·e ${esc(traitName(g.regular.trait))}` : g.vip ? "Célébrité" : esc(g.type.name);
      pop.innerHTML = `<h4>${who}${g.size > 1 ? ` · ${g.size} pers.` : ""}</h4>${g.regular ? `<div class="tiny">${g.regular.visits} visite${g.regular.visits > 1 ? "s" : ""} ${hearts(g.regular.affection)}</div>` : ""}<div class="tiny">${st}</div><div class="tiny" style="margin-top:4px">Aime : ${favs}</div><div class="tiny">Budget : ${g.type.budget} € par plat</div>
        <div class="meter"><i style="width:${Math.max(0, g.patience)}%;background:${g.patience > 50 ? "var(--green)" : g.patience > 25 ? "var(--gold)" : "var(--red)"}"></i></div>`;
      if (!g.offered && ["waitingTable", "waitingOrder", "waitingFood", "waitingDrink"].includes(g.state)) {
        const b = el("button", "btn btn--sm btn--primary", "Offrir un verre (8 €)");
        b.addEventListener("click", () => { if (G.offerDrink(g)) { toast("Un verre offert : ils patienteront plus longtemps."); hidePop(); } });
        pop.append(b);
      }
    } else {
      const s = h.a.staff;
      pop.innerHTML = `<h4>${esc(s.name)} · ${ROLE[s.role]}</h4>${h.a.say ? `<div class="tiny"><i>« ${esc(h.a.say.text)} »</i></div>` : ""}<div class="stats"><span>Vitesse</span>${dots(s.speed)}<span>Talent</span>${dots(s.skill)}<span>Endurance</span>${dots(s.stamina)}</div><div class="tiny" style="margin-top:8px">Fatigue</div><div class="meter"><i style="width:${Math.min(100, h.a.fatigue)}%;background:#8e7cff"></i></div>`;
    }
    pop.hidden = false;
  }
  function hidePop() { $("#pop").hidden = true; }

  /* ================= FENÊTRES ================= */
  function openModal(html, narrow) {
    $("#modal-body").innerHTML = "";
    if (typeof html === "string") $("#modal-body").innerHTML = html; else $("#modal-body").append(html);
    $(".modal__box").classList.toggle("is-narrow", !!narrow);
    $("#modal").hidden = false;
    if (G.live && G.live.open && !G.live.paused) { G.live.paused = true; G.live._autoPaused = true; renderHud(); }
  }
  function closeModal() {
    $("#modal").hidden = true;
    $("#modal-body").innerHTML = "";
    if (G.live && G.live._autoPaused) { G.live.paused = false; G.live._autoPaused = false; renderHud(); }
  }
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

  /* ----- présentation plein écran ----- */
  let show = null;
  function playShow(o, actions = []) {
    const box = $("#show");
    box.hidden = false;
    // ambiance de la présentation : froid qui monte, chaleur, lumière divine
    const rc = o.recipe || {};
    const tech = G.TECH[rc.tech] || {};
    const cold = rc.tech === "cru" || (rc.base === "salade" && !tech.hot);
    const hot = ["flambe", "grille", "frit", "roti"].includes(rc.tech);
    setTimeout(() => {
      if (cold) FX.frost({ dur: 3.4, y: innerHeight * 0.6 });
      else if (hot) FX.heat({ dur: 3, y: innerHeight * 0.6 });
      if (o.legendary) { FX.divine({ dur: 3, n: 6 }); FX.wind({ n: 12, color: "#fff2c0" }); }
    }, 300);
    if (!show) show = CFShowcase.create($("#show-canvas"));
    show.play(o);
    const act = $("#show-actions");
    act.innerHTML = "";
    [...actions, { label: "Continuer", primary: !actions.length, fn: () => {} }].forEach((a) => {
      const b = el("button", "btn btn--big" + (a.primary ? " btn--primary" : ""), esc(a.label));
      b.addEventListener("click", () => { box.hidden = true; show.stop(); a.fn(); });
      act.append(b);
    });
    if (G.live && G.live.open && !G.live.paused) { G.live.paused = true; G.live._showPaused = true; }
    const resume = () => { if (G.live && G.live._showPaused) { G.live.paused = false; G.live._showPaused = false; } };
    $$("button", act).forEach((b) => b.addEventListener("click", resume));
  }
  addEventListener("resize", () => { if (show && !$("#show").hidden) show.resize(); });

  /* ----- labo de recettes ----- */
  const draft = { base: "riz", proteine: "poulet", tech: "saute", legumes: [], sauce: "soja", garnitures: [] };
  let labStep = "base", labName = "", labNameEdited = false;
  function openLab() {
    const box = el("div");
    box.innerHTML = `<h2>Labo de recettes</h2><p class="muted">Compose ton plat étape par étape. L'aperçu, la note et le nom changent en direct. Certaines combinaisons cachent des recettes légendaires.</p><span class="divider"></span>
      <div class="lab"><div><div class="lab__steps" id="lab-steps"></div><div class="ings" id="lab-ings"></div></div>
      <div class="lab__preview"><div class="lab__stage" id="lab-stage"></div><input class="lab__name" id="lab-name" maxlength="48" aria-label="Nom du plat">
      <div class="row">${"<span id='lab-stars'></span>"}<span id="lab-flag"></span><span class="grow"></span><span class="tiny" id="lab-cost"></span></div>
      <div class="notes" id="lab-notes"></div><div id="lab-hint"></div>
      <button class="btn btn--big btn--primary" id="lab-create">Créer la recette</button></div></div>`;
    openModal(box);
    const stage = $("#lab-stage");
    const c = el("canvas");
    stage.append(c);
    const sizeC = () => { const w = stage.clientWidth - 12; const dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = Math.round(w * dpr); c.style.width = c.style.height = w + "px"; c._size = w; c._dpr = dpr; };
    sizeC();
    c._draw = (t) => { const x = c.getContext("2d"); x.setTransform(c._dpr, 0, 0, c._dpr, 0, 0); x.clearRect(0, 0, c._size, c._size); Dish.draw(x, draft, c._size, t, { dpr: c._dpr }); };
    animated.add(c);
    $("#lab-name").addEventListener("input", (e) => { labName = e.target.value; labNameEdited = true; });
    $("#lab-create").addEventListener("click", createRecipe);
    renderLab();
  }
  function renderLab() {
    const lvl = G.unlockedLevel();
    const steps = ["base", "proteine", "tech", "legume", "sauce", "garniture"];
    const stepsBox = $("#lab-steps");
    if (!stepsBox) return;
    stepsBox.innerHTML = "";
    steps.forEach((s) => {
      const b = el("button", (labStep === s ? "is-on " : "") + "is-done", CAT[s] + (s === "legume" ? ` ${draft.legumes.length}/3` : s === "garniture" ? ` ${draft.garnitures.length}/3` : ""));
      b.addEventListener("click", () => { labStep = s; renderLab(); });
      stepsBox.append(b);
    });
    const box = $("#lab-ings");
    box.innerHTML = "";
    if (labStep === "tech") {
      D.TECHNIQUES.forEach((t) => {
        const on = draft.tech === t.id;
        const has = G.stationsOf(t.station).length > 0;
        const b = el("button", "ing" + (on ? " is-on" : ""));
        b.append(furnitureCanvas(D.FURNITURE.find((f) => f.station === t.station).id));
        b.firstChild.style.width = b.firstChild.style.height = "64px";
        b.insertAdjacentHTML("beforeend", `<b>${esc(t.name)}</b><small>${esc(t.desc)}</small><small style="color:${has ? "var(--green)" : "var(--red)"}">${has ? "Poste installé" : "Poste à acheter"}</small>`);
        b.addEventListener("click", () => { draft.tech = t.id; refreshLab(); renderLab(); });
        box.append(b);
      });
    } else {
      D.INGREDIENTS.filter((i) => i.cat === labStep).forEach((i) => {
        const multi = labStep === "legume" || labStep === "garniture";
        const arr = labStep === "legume" ? draft.legumes : draft.garnitures;
        const key = { base: "base", proteine: "proteine", sauce: "sauce" }[labStep];
        const on = multi ? arr.includes(i.id) : draft[key] === i.id;
        const locked = i.lvl > lvl;
        const b = el("button", "ing" + (on ? " is-on" : "") + (locked ? " is-locked" : ""));
        b.append(ingCanvas(i.id, 72));
        b.insertAdjacentHTML("beforeend", `<b>${esc(i.name)}</b><small>${i.c.slice(0, 2).map((c) => D.CUISINES[c].name).join(", ") || "—"}</small>${locked ? `<span class="lock">★${i.lvl + 1}</span>` : ""}`);
        b.title = locked ? `Débloqué à ${i.lvl + 1} étoiles de réputation` : "";
        b.addEventListener("click", () => {
          if (locked) { toast(`${i.name} se débloque à ${i.lvl + 1} étoiles de réputation.`); return; }
          if (multi) {
            if (on) arr.splice(arr.indexOf(i.id), 1);
            else if (arr.length >= 3) { toast("Trois au maximum."); return; }
            else arr.push(i.id);
          } else draft[key] = i.id;
          refreshLab();
          renderLab();
        });
        box.append(b);
      });
    }
    refreshLab();
  }
  function refreshLab() {
    const ev = G.evaluate(draft);
    if (!labNameEdited) labName = ev.legend && G.S.legends.includes(ev.legend.id) ? ev.legend.name : ev.classic ? ev.classic.name : G.autoName(draft);
    const nameInput = $("#lab-name");
    if (!nameInput) return;
    if (document.activeElement !== nameInput) nameInput.value = labName;
    $("#lab-stars").innerHTML = starsHTML(ev.stars) + ` <b>${ev.quality}</b><span class="tiny">/100</span>`;
    $("#lab-flag").innerHTML = flag(ev.cuisine);
    $("#lab-cost").textContent = `coût ${ev.cost.toFixed(1)} € · prix conseillé ${ev.price} €`;
    $("#lab-notes").innerHTML = ev.notes.map((n) => `<div class="${n.good ? "good" : "bad"}">${n.good ? "＋" : "−"} ${esc(n.text)}</div>`).join("") || `<div class="tiny">Harmonie ${ev.parts.harmony} · technique ${ev.parts.techPts} · équilibre ${ev.parts.balance}</div>`;
    const close = G.legendCloseness(draft);
    const known = close.legend && G.S.legends.includes(close.legend.id);
    $("#lab-hint").innerHTML = ev.legend ? `<div class="hint">✦ Ce plat est une recette légendaire${G.S.legends.includes(ev.legend.id) ? " déjà découverte" : " !"}</div>`
      : close.score >= 0.6 && !known ? `<div class="hint">✦ Ça sent la recette légendaire… ${esc(close.legend.hint)}</div>`
      : ev.classic ? `<div class="hint">📖 ${esc(ev.classic.name)} : un classique du répertoire${(G.S.classics || []).includes(ev.classic.id) ? " déjà découvert" : " !"}</div>`
      : (() => { const cc = G.classicCloseness(draft); return cc.score >= 0.7 ? `<div class="hint">📖 On s'approche d'un classique : « ${esc(cc.classic.name)} »</div>` : ""; })();
    const has = G.stationsOf(G.TECH[draft.tech].station).length > 0;
    $("#lab-create").textContent = has ? "Créer la recette" : `Créer (il faudra un poste « ${stationName(G.TECH[draft.tech].station)} »)`;
  }
  function createRecipe() {
    const S = G.S;
    const dup = S.recipes.find((r) => JSON.stringify([r.base, r.proteine, r.tech, [...r.legumes].sort(), r.sauce, [...r.garnitures].sort()]) === JSON.stringify([draft.base, draft.proteine, draft.tech, [...draft.legumes].sort(), draft.sauce, [...draft.garnitures].sort()]));
    if (dup) { toast(`Tu as déjà cette recette : « ${dup.name} ».`); return; }
    const { rec, newLegend, newClassic, ev } = G.addRecipe(draft, labName.trim() || null);
    labNameEdited = false;
    closeModal();
    const addToMenu = () => { if (S.menu.length < G.MAX_MENU && !S.menu.includes(rec.id)) { S.menu.push(rec.id); G.save(); toast(`« ${rec.name} » est à la carte.`); } else toast("La carte est pleine : retire un plat dans l'onglet Carte."); if (room === "cuisine") renderPanel(); };
    playShow({
      recipe: rec, title: rec.name, cuisine: rec.cuisine, legendary: newLegend || !!ev.legend, stars: rec.quality / 20,
      kicker: newLegend ? "Recette légendaire découverte !" : newClassic ? `Classique découvert · ${(S.classics || []).length}/${D.CLASSICS.length}` : "Nouvelle recette",
      subtitle: `${D.CUISINES[rec.cuisine].name} · qualité ${rec.quality}/100 · prix conseillé ${rec.price} €`,
    }, [{ label: "Ajouter à la carte", primary: true, fn: addToMenu }]);
    if (newLegend) renderHud();
    const hot = !!(G.TECH[rec.tech] && G.TECH[rec.tech].hot) && ["flambe", "grille", "frit", "roti"].includes(rec.tech);
    const cold = rec.tech === "cru" || (rec.base === "salade" && !G.TECH[rec.tech].hot);
    if (newLegend) setTimeout(() => FX.legend(false, false), 250);
    else if (newClassic) setTimeout(() => FX.classic(false, false), 250);
  }

  /* ----- encyclopédie ----- */
  let encTab = "legend";
  function openEncyclo() {
    const box = el("div");
    box.innerHTML = `<h2>Encyclopédie des plats</h2><p class="muted">Tous les plats, ingrédients et boissons, animés. Clique sur un plat pour le voir en grand.</p><span class="divider"></span><div class="encyclo__tabs" id="enc-tabs"></div><div class="grid" id="enc-grid"></div>`;
    openModal(box);
    renderEncyclo();
  }
  function renderEncyclo() {
    const S = G.S;
    const tabs = $("#enc-tabs");
    if (!tabs) return;
    tabs.innerHTML = "";
    [["legend", `Légendaires ${S.legends.length}/${D.LEGENDS.length}`], ["classic", `Répertoire ${(S.classics || []).length}/${D.CLASSICS.length}`], ["mine", `Mes plats ${S.recipes.length}`], ["ing", "Ingrédients"], ["drinks", "Boissons"]].forEach(([k, label]) => {
      const b = el("button", encTab === k ? "is-on" : "", esc(label));
      b.addEventListener("click", () => { encTab = k; renderEncyclo(); });
      tabs.append(b);
    });
    const grid = $("#enc-grid");
    grid.innerHTML = "";
    if (encTab === "legend") {
      D.LEGENDS.forEach((l) => {
        const found = S.legends.includes(l.id);
        const b = el("button", "entry" + (found ? " is-legend" : " is-locked"));
        b.append(dishCanvas(legendRecipe(l), 160, !found, !found));
        b.insertAdjacentHTML("beforeend", `<b>${found ? esc(l.name) : "Recette secrète"}</b>${flag(l.c)}<small>${found ? esc(l.story) : "Indice : " + esc(l.hint)}</small>`);
        if (found) b.addEventListener("click", () => playShow({ recipe: legendRecipe(l), title: l.name, cuisine: l.c, legendary: true, stars: 5, kicker: "Recette légendaire", subtitle: l.story }));
        grid.append(b);
      });
    } else if (encTab === "classic") {
      const found = new Set(S.classics || []);
      Object.keys(D.CUISINES).forEach((ck) => {
        const list = D.CLASSICS.filter((c) => c.c === ck);
        if (!list.length) return;
        grid.insertAdjacentHTML("beforeend", `<h3 style="grid-column:1/-1;margin:8px 0 0;font:800 18px var(--title)">${flag(ck)} ${esc(D.CUISINES[ck].name)} <small class="tiny">${list.filter((c) => found.has(c.id)).length}/${list.length}</small></h3>`);
        list.forEach((c) => {
          const ok = found.has(c.id);
          const b = el("button", "entry" + (ok ? "" : " is-locked"));
          b.append(dishCanvas(legendRecipe(c), 160, !ok, !ok));
          b.insertAdjacentHTML("beforeend", `<b>${esc(c.name)}</b><small>${ok ? "Découvert : il est dans « Mes plats »." : "Indice : " + esc(classicHint(c))}</small>`);
          if (ok) b.addEventListener("click", () => playShow({ recipe: legendRecipe(c), title: c.name, cuisine: c.c, legendary: false, stars: 4, kicker: "Classique du répertoire", subtitle: D.CUISINES[c.c].name }));
          grid.append(b);
        });
      });
    } else if (encTab === "mine") {
      if (!S.recipes.length) grid.innerHTML = `<p class="tiny">Aucune recette pour l'instant.</p>`;
      S.recipes.slice().reverse().forEach((r) => {
        const b = el("button", "entry" + (r.legend ? " is-legend" : ""));
        b.append(dishCanvas(r, 160));
        b.insertAdjacentHTML("beforeend", `<b>${esc(r.name)}</b><div class="row" style="gap:6px">${starsHTML(r.quality / 20)}${flag(r.cuisine)}</div><small>${esc(G.TECH[r.tech].name)} · ${r.price} € · créé le jour ${r.created}</small>`);
        b.addEventListener("click", () => playShow({ recipe: r, title: r.name, cuisine: r.cuisine, legendary: !!r.legend, stars: r.quality / 20, kicker: r.legend ? "Recette légendaire" : "Ta recette", subtitle: `${D.CUISINES[r.cuisine].name} · qualité ${r.quality}/100` }));
        grid.append(b);
      });
    } else if (encTab === "ing") {
      const lvl = G.unlockedLevel();
      ["base", "proteine", "legume", "sauce", "garniture"].forEach((cat) => {
        grid.insertAdjacentHTML("beforeend", `<h3 style="grid-column:1/-1;margin:8px 0 0;font:800 18px var(--title)">${CAT[cat]}</h3>`);
        D.INGREDIENTS.filter((i) => i.cat === cat && i.look.kind !== "none").forEach((i) => {
          const b = el("div", "entry" + (i.lvl > lvl ? " is-locked" : ""));
          const c = ingCanvas(i.id, 160);
          b.append(c);
          const p = i.p;
          b.insertAdjacentHTML("beforeend", `<b>${esc(i.name)}</b><small>${i.c.map((c) => D.CUISINES[c].name).join(" · ") || "—"}</small><small>${i.lvl > lvl ? `Débloqué à ${i.lvl + 1} étoiles` : `Coût ${i.cost} €`}</small>
            <div class="stats" style="grid-template-columns:52px 1fr"><span>Umami</span><div class="meter"><i style="width:${p.um * 33}%"></i></div><span>Épicé</span><div class="meter"><i style="width:${p.ep * 33}%;background:var(--red)"></i></div><span>Fraîcheur</span><div class="meter"><i style="width:${p.fr * 33}%;background:var(--green)"></i></div></div>`);
          grid.append(b);
        });
      });
    } else {
      const lvl = G.unlockedLevel();
      D.DRINKS.forEach((d) => {
        const b = el("div", "entry" + (d.lvl > lvl ? " is-locked" : ""));
        b.append(drinkCanvas(d.id, 160, true));
        b.insertAdjacentHTML("beforeend", `<b>${esc(d.name)}</b><small>${d.lvl > lvl ? `Débloquée à ${d.lvl + 1} étoiles` : `${d.price} € · coût ${d.cost} €`}</small>`);
        grid.append(b);
      });
    }
  }

  /* ----- bilan de fin de journée ----- */
  function endModal(r) {
    const box = el("div");
    const sign = (v) => (v >= 0 ? "+" : "−") + money(Math.abs(v));
    const line = (label, v) => `<div class="line"><span>${label}</span><i></i><span>${v}</span></div>`;
    box.innerHTML = `<h2>Bilan du jour ${r.day}</h2><p>Le restaurant a fermé ses portes. Voici l'addition de la journée.</p><span class="divider"></span>
      <div class="end-grid">
        <div class="receipt">
          <h4>CookFactory</h4><div class="sub">Jour ${r.day} · ${r.served} couvert${r.served > 1 ? "s" : ""}</div>
          ${line("Recettes", money(r.revenue))}
          ${line("Pourboires", money(r.tips))}
          ${line("Ingrédients", "−" + money(r.costs))}
          ${line("Salaires", "−" + money(r.salaries))}
          <div class="line total"><span>Bénéfice</span><i></i><span>${sign(r.profit)}</span></div>
          <div class="stamp ${r.profit >= 0 ? "is-pos" : "is-neg"}">${r.profit >= 0 ? "Payé" : "Dans le rouge"}</div>
          <div class="line" style="margin-top:14px"><span>Clients servis</span><i></i><span>${r.served} / ${r.served + r.lost}</span></div>
          ${r.sat ? line("Satisfaction", Math.round(r.sat) + " / 100") : ""}
          <div class="line"><span>Réputation</span><i></i>${starsHTML(r.stars)}</div>
        </div>
        <div>
          <div class="card mentorline"><b>Chef Mireille</b><div class="tiny">${esc(G.LN.MENTOR[r.profit >= 0 && r.sat >= 60 ? "goodDay" : "badDay"][r.day % 2])}</div></div>
          <div class="end-stats"><div><b>${r.regulars || 0}</b><small>habitués venus</small></div><div><b>${r.newRegulars || 0}</b><small>nouveaux habitués</small></div><div><b>${r.minis || 0}</b><small>coups de main</small></div></div>
          <div class="chest chest--${r.chest.stars}"><div class="chest__box" aria-hidden="true"><i></i></div><div><b>Coffre du soir</b><div class="chest__stars">${[1, 2, 3].map((i) => `<span class="${i <= r.chest.stars ? "on" : ""}">★</span>`).join("")}</div><div class="tiny">${r.chest.rewards.length ? "Contient : " + esc(r.chest.rewards.join(" · ")) : "Vide… Sers 60 % de tes clients, finis dans le vert et réussis 2 objectifs."}</div></div></div>
          <div class="end-stats"><div><b>+${r.xp || 0}</b><small>XP gagnée</small></div><div><b>×${r.bestCombo || 0}</b><small>meilleur combo</small></div><div><b>${r.streak}</b><small>jours rentables</small></div></div>
          ${r.interest ? `<div class="ok">Intérêts du livret : +${money(r.interest)}</div>` : ""}
          <h3>Objectifs</h3>${(r.goals || []).map((g) => `<div class="${g.done ? "ok" : "warn"}">${esc(g.text)} : ${g.done ? `réussi (+${g.cash} €, +${g.xp} XP)` : "manqué"}</div>`).join("")}
          ${lostAdvice(r)}
          ${r.ups.length ? `<h3>L'équipe progresse</h3>${r.ups.map((u) => `<div class="ok">${esc(u)}</div>`).join("")}` : ""}
          <h3>Avis des clients</h3>
          <div class="reviews">${r.reviews.map((v) => `<div class="review ${v.critic ? "is-critic" : ""}">${esc(v.text)}</div>`).join("") || '<div class="tiny">Aucun avis aujourd\'hui.</div>'}</div>
          <div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn btn--big btn--primary" id="end-ok">Préparer le jour ${r.day + 1}</button></div>
        </div>
      </div>`;
    openModal(box, false);
    setTimeout(() => {
      const ch = $(".chest__box", box);
      if (!ch) return;
      const r = ch.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const st = (r && box.querySelectorAll(".chest__stars .on").length) || 0;
      if (st >= 1) FX.burst(cx, cy, { n: 20 + st * 20, color: ["#ffd84a", "#fff6b0"], speed: 260 + st * 80 });
      if (st >= 2) FX.coins(cx, cy, 10 + st * 6);
      if (st >= 3) { FX.rays(cx, cy, { color: "#ffd84a", radius: 320, dur: 2 }); FX.confetti(cx, cy, 60); FX.flash("#fff2c0", 0.3, 0.5); }
    }, 900);
    $("#end-ok").addEventListener("click", () => { closeModal(); $("#event-chip").hidden = true; renderPanel(); renderRail(); renderHud(); if (G.S.picks.length) setTimeout(openPick, 300); });
  }

  function lostAdvice(r) {
    const w = r.lostWhy || {};
    const out = [];
    if (w.waitingTable) out.push(`${w.waitingTable} client${w.waitingTable > 1 ? "s" : ""} faute de table : ajoute des tables dans la salle.`);
    if (w.waitingOrder) out.push(`${w.waitingOrder} n'ont pas pu commander : embauche un serveur.`);
    if (w.waitingFood) out.push(`${w.waitingFood} ont trop attendu leur plat : un cuisinier de plus, ou des coups de main en cuisine.`);
    if (w.waitingDrink) out.push(`${w.waitingDrink} ont attendu leur verre : pense à un barman plus rapide.`);
    return out.length ? `<h3>Pourquoi des clients sont partis</h3>${out.map((t) => `<div class="warn">${esc(t)}</div>`).join("")}` : "";
  }

  /* ----- aide ----- */
  function helpModal() {
    openModal(`<h2>Bienvenue dans CookFactory</h2>
      <p>Tu reprends un petit restaurant de cuisine du monde. Une journée de service dure de 11 h à 23 h, soit environ 4 minutes.</p><span class="divider"></span>
      <div class="card"><b>1. Prépare</b><div class="tiny">La carte contient déjà 3 plats. Crée-en d'autres dans le <b>Labo</b>, règle les prix dans <b>Carte</b>, embauche dans <b>Équipe</b>, ajoute tables et postes dans <b>Aménager</b>.</div></div>
      <div class="card"><b>2. Ouvre le restaurant</b><div class="tiny">Les clients arrivent, s'installent et lèvent la main. Les serveurs prennent les commandes, les cuisiniers cuisinent sur le bon poste, puis les plats sont servis.</div></div>
      <div class="card"><b>3. Interviens</b><div class="tiny">Change la vitesse, clique sur un ticket pour le passer en priorité, lance un <b>Coup de fouet</b>, ou clique sur un client impatient pour lui offrir un verre.</div></div>
      <div class="card"><b>4. Progresse</b><div class="tiny">Des clients heureux font monter ta réputation. Chaque étoile débloque des ingrédients et des boissons. Douze recettes légendaires sont cachées : l'Encyclopédie donne des indices.</div></div>
      <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn btn--big btn--primary" id="help-ok">C'est parti</button></div>`, true);
    $("#help-ok").addEventListener("click", closeModal);
  }

  /* ================= EFFETS ================= */
  const FX = window.CFFX;
  // position écran d'un groupe de clients (ou du centre de la vue s'il n'est pas visible)
  function fxAtGroup(g, fn, fallback) {
    const m = g && g.members && g.members[0];
    const vr = $("#view").getBoundingClientRect();
    if (m && room !== "bureau" && ROOMS[room].rect) {
      const rc = ROOMS[room].rect;
      const inRoom = m.x >= rc[0] - 0.5 && m.x <= rc[0] + rc[2] && m.y >= rc[1] - 0.5 && m.y <= rc[1] + rc[3] + 1;
      if (inRoom) {
        const wr = world.getBoundingClientRect();
        const p = toScreen(m.x * Wd.T + 8, m.y * Wd.T + 4);
        fn({ x: wr.left + world.clientLeft + p.x, y: wr.top + world.clientTop + p.y });
        return;
      }
    }
    if (fallback) fn({ x: vr.left + vr.width / 2, y: vr.top + vr.height / 2 });
  }

  /* ================= OBJECTIFS, COMBO ================= */
  function renderGoals(force) {
    const box = $("#goals"), L = G.live;
    const show = L && L.open && L.goals && room !== "bureau";
    box.hidden = !show;
    if (!show) return;
    const key = L.goals.map((g) => `${g.prog}|${g.done}|${g.failed}`).join();
    if (!force && box._k === key) return;
    box._k = key;
    $("ol", box).innerHTML = L.goals.map((g) => {
      const v = g.end ? g.prog : Math.min(g.prog, g.n);
      const pct = g.end ? (g.failed ? 100 : 0) : (v / g.n) * 100;
      const st = g.done ? "is-done" : g.failed ? "is-failed" : "";
      return `<li class="${st}"><span>${esc(g.text)}</span><b>${g.done ? "Fait" : g.failed ? "Raté" : g.end ? `${v} / ${g.n}` : `${v} / ${g.n}`}</b><i><em style="width:${g.done ? 100 : pct}%"></em></i></li>`;
    }).join("");
  }
  function updateCombo(d) {
    const c = $("#combo");
    if (!d.combo) { if (!c.hidden) { c.classList.add("is-broken"); setTimeout(() => { c.hidden = true; c.classList.remove("is-broken"); }, 600); } return; }
    c.hidden = false;
    $("span", c).textContent = d.combo;
    c.classList.remove("is-pop"); void c.offsetWidth; c.classList.add("is-pop");
    c.style.setProperty("--heat", Math.min(1, d.combo / 7));
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    FX.burst(cx, cy, { n: 10 + d.combo * 6, color: d.combo >= 5 ? ["#ff5a1f", "#ffcf4a", "#fff2b0"] : ["#ffcf4a", "#ffffff"], speed: 200 + d.combo * 40, life: 0.9 });
    FX.ring(cx, cy, { color: d.combo >= 5 ? "#ff8a2a" : "#ffd84a", radius: 60 + d.combo * 18, dur: 0.6 });
    if (d.combo >= 5) FX.heat({ dur: 1.2, x: cx, y: cy + 40 });
  }
  function updateComboBar() {
    const L = G.live, c = $("#combo");
    if (!L || !L.open) { c.hidden = true; return; }
    if (c.hidden) return;
    $("em", c).style.width = Math.max(0, Math.min(100, (L.comboT / (32 * (1 + G.M.comboTime))) * 100)) + "%";
  }

  /* ================= CARTES ================= */
  const CC = window.CF_CARDS;
  function cardEl(c, count, opts = {}) {
    const R = CC.RAR[c.r], F = CC.FAM[c.f];
    const b = el(opts.button ? "button" : "div", `card3 r-${c.r}${opts.small ? " is-small" : ""}`);
    b.style.setProperty("--rar", R.color);
    b.style.setProperty("--tint", F.tint);
    const owned = count || 0;
    b.innerHTML = `<span class="card3__rar">${esc(R.name)}</span>
      <span class="card3__icon"><svg viewBox="0 0 24 24" aria-hidden="true">${CC.ICON[F.icon]}</svg></span>
      <b class="card3__name">${esc(c.name)}</b>
      <span class="card3__desc">${esc(c.desc)}</span>
      <span class="card3__foot"><span>${esc(F.name)}</span><span>${opts.next ? `${owned} → ${owned + 1}` : owned} / ${c.max}</span></span>`;
    return b;
  }
  let pickOpen = false, pickCards = null, pickPaused = false, auras = [], revealTimers = [];
  const RANK = { commune: 0, rare: 1, epique: 2, legendaire: 3 };
  function stopAuras() { auras.forEach((f) => f()); auras = []; revealTimers.forEach(clearTimeout); revealTimers = []; }
  function openPick() {
    const S = G.S;
    if (!S.picks.length) return;
    if (!$("#modal").hidden || !$("#show").hidden || $(".mini")) { setTimeout(openPick, 1200); return; }
    const p0 = S.picks[0];
    if (!pickOpen) {
      pickOpen = true;
      pickCards = G.rollCards(p0);
      const L = G.live;
      if (L && L.open && !L.paused) { L.paused = true; pickPaused = true; renderHud(); }
    }
    if (!pickCards.length) { G.skipPick(); pickOpen = false; return; }
    const kick = { level: "Niveau supérieur", goals: "Objectifs du jour remplis", chest: "Coffre du soir" }[p0.src] || "Nouvelle carte";
    $("#pick-kicker").textContent = kick;
    $("#pick-title").textContent = p0.src === "level" ? `Niveau ${p0.level} !` : "Une carte en cadeau !";
    const box = $("#pick-cards");
    stopAuras();
    box.innerHTML = "";
    const els = pickCards.map((c, i) => {
      const b = cardEl(c, S.cards[c.id], { button: true, next: true });
      b.classList.add("is-back");
      b.disabled = true;
      b.style.animationDelay = i * 0.12 + "s";
      b.insertAdjacentHTML("beforeend", `<span class="card3__back" aria-hidden="true"><i></i></span>`);
      b.addEventListener("click", () => { if (!b.classList.contains("is-back")) choose(c, b); });
      const slot = el("div", `cardslot r-${c.r}`, `<span class="aura" aria-hidden="true"></span>`);
      slot.append(b);
      box.append(slot);
      return { c, b, slot };
    });
    // on retourne les cartes une à une, la plus rare en dernier pour le suspense
    const order = els.slice().sort((p, q) => RANK[p.c.r] - RANK[q.c.r]);
    order.forEach(({ c, b, slot }, k) => {
      revealTimers.push(setTimeout(() => {
        b.classList.remove("is-back"); b.classList.add("is-flip"); b.disabled = false;
        slot.classList.add("is-revealed");
        const r = b.getBoundingClientRect();
        FX.reveal(r.left + r.width / 2, r.top + r.height / 2, c.r);
        auras.push(FX.aura(b, c.r));
      }, 650 + k * (RANK[c.r] >= 2 ? 650 : 420)));
    });
    $("#pick-reroll").textContent = `Relancer (${S.rerolls})`;
    $("#pick-reroll").disabled = S.rerolls <= 0;
    $("#pick").hidden = false;
  }
  function choose(c, b) {
    const r = b.getBoundingClientRect();
    FX.ring(r.left + r.width / 2, r.top + r.height / 2, { color: CC.RAR[c.r].color, radius: 300, width: 8 });
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 50, color: [CC.RAR[c.r].color, "#ffffff"], speed: 500 });
    stopAuras();
    b.classList.add("is-chosen");
    $$("#pick-cards .cardslot").forEach((o) => { if (o !== b.parentNode) o.classList.add("is-gone"); else o.classList.add("is-picked"); });
    setTimeout(() => { G.takeCard(c.id); afterPick(); }, 650);
  }
  function afterPick() {
    stopAuras();
    pickOpen = false; pickCards = null;
    if (G.S.picks.length) { openPick(); return; }
    $("#pick").hidden = true;
    const L = G.live;
    if (pickPaused && L) { L.paused = false; pickPaused = false; }
    renderHud(); renderPanel();
  }
  $("#pick-reroll").addEventListener("click", () => { if (G.useReroll()) { FX.wind({ n: 14, color: "#e6dcff" }); pickCards = G.rollCards(G.S.picks[0]); openPick(); } });
  $("#pick-skip").addEventListener("click", () => { G.skipPick(); toast("+40 € à la place d'une carte."); afterPick(); });

  /* ================= COUP DE MAIN (mini-jeux) ================= */
  function helpCook(tk) {
    if (!G.canMini(tk) || $(".mini")) return;
    if (room !== "cuisine") switchRoom("cuisine");
    const L = G.live;
    const wasPaused = L.paused;
    L.paused = true;
    renderHud();
    CFMini.open($("#view"), {
      kind: G.miniFor(tk), recipe: tk.recipe, ease: G.M.miniZone,
      onDone: (score) => {
        if (!wasPaused) L.paused = false;
        renderHud();
        if (score == null) return;
        const b = G.finishMini(tk, score);
        const vr = $("#view").getBoundingClientRect();
        if (score >= 0.85) { FX.stars(vr.left + vr.width / 2, vr.top + vr.height / 2, 26); FX.ring(vr.left + vr.width / 2, vr.top + vr.height / 2, { color: "#ffd84a", radius: 260 }); FX.burst(vr.left + vr.width / 2, vr.top + vr.height / 2, { n: 40, color: ["#ffd84a", "#ffffff"], speed: 420 }); }
        if (b != null) toast(`${tk.recipe.name} : qualité ${b >= 0 ? "+" : ""}${b}, cuisson accélérée.`);
        updateRail();
      },
    });
  }

  /* ================= LA MENTORE ================= */
  (() => { const c = $(".mentor__face"); const x = c.getContext("2d"); Wd.drawPerson(x, { x: 0, y: 0.56, look: { role: "cook", skin: "#f0c9a6", hair: "#9a9aa2", long: true, shirt: "#f4f4f4", pants: "#1d1d24", sprite: "cook2" }, dir: "down", phase: 0, mood: "happy" }, 0); })();
  let mentorTimer = 0, typeTimer = 0;
  function mentorShow(text, actions, timeout) {
    const m = $("#mentor");
    m.hidden = false;
    m.classList.remove("is-in"); void m.offsetWidth; m.classList.add("is-in");
    const tEl = $(".mentor__text", m);
    clearInterval(typeTimer);
    let i = 0;
    tEl.textContent = "";
    typeTimer = setInterval(() => { i += 2; tEl.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeTimer); }, 16);
    const act = $(".mentor__actions", m);
    act.innerHTML = "";
    (actions || []).forEach((a) => { const b = el("button", "btn btn--sm" + (a.primary ? " btn--primary" : ""), esc(a.label)); b.addEventListener("click", a.fn); act.append(b); });
    clearTimeout(mentorTimer);
    if (timeout) mentorTimer = setTimeout(() => { m.hidden = true; }, timeout);
  }
  function mentorSay(text, timeout) { mentorShow(text, [{ label: "Merci, chef", fn: () => { $("#mentor").hidden = true; } }], timeout); }

  /* ================= TUTORIEL ================= */
  const TUTO = [
    { text: "Bonjour, chef ! Je suis Mireille. J'ai tenu cette maison pendant trente ans, et maintenant c'est ton tour. Je vais te montrer comment ça marche.", next: true },
    { text: "Ton restaurant a quatre pièces. Tu passes de l'une à l'autre avec ces onglets, ou avec les touches 1 à 4. Va voir la cuisine.", target: '#rooms [data-room="cuisine"]', wait: () => room === "cuisine" },
    { text: "Voici la cuisine ! À droite, ta carte : trois plats sont déjà prêts. Le Labo te permet d'en inventer d'autres, et 60 grands classiques sont à découvrir.", target: "#btn-lab", next: true },
    { text: "Passe maintenant au bureau. C'est là que tu recrutes, que tu suis tes comptes et que tu tiens le carnet de tes habitués.", target: '#rooms [data-room="bureau"]', wait: () => room === "bureau" },
    { text: "Tout est prêt. Clique sur « Ouvrir le restaurant » pour lancer le service !", target: "#btn-open", wait: () => G.live && G.live.open },
    { text: "Les clients arrivent dans la salle. Écoute ce qu'ils disent ! S'ils s'impatientent, leur jauge rougit : clique sur eux pour leur offrir un verre.", enter: () => switchRoom("salle"), next: true },
    { text: "Dès qu'un plat cuit, « Aider » apparaît sur son ticket et une main dorée sur le cuisinier. Clique dessus pour donner un coup de main : le plat sera meilleur et plus rapide.", target: "#railbox", wait: () => G.live && G.live.day.minis > 0 },
    { text: "Bravo ! Les clients ravis deviennent parfois des habitués : ils reviennent, t'apprécient de plus en plus et finissent par te confier leurs recettes. Je te laisse le service. Bonne chance, chef !", next: true, last: true },
  ];
  function tutoSpot() {
    $$(".is-spot").forEach((n) => n.classList.remove("is-spot"));
    const S = G.S;
    if (!S || S.tuto >= 99) return;
    const st = TUTO[S.tuto];
    if (st && st.target) { const n = $(st.target); if (n) n.classList.add("is-spot"); }
  }
  function tutoShow() {
    const S = G.S;
    if (!S || S.tuto >= 99) { $("#mentor").hidden = true; tutoSpot(); return; }
    const st = TUTO[S.tuto];
    if (!st) { S.tuto = 99; G.save(); return; }
    if (st.enter) st.enter();
    const acts = [];
    if (st.next) acts.push({ label: st.last ? "Merci, chef !" : "Suivant", primary: true, fn: () => { S.tuto = st.last ? 99 : S.tuto + 1; G.save(); tutoShow(); } });
    if (!st.last) acts.push({ label: "Passer le tutoriel", fn: () => { S.tuto = 99; G.save(); tutoShow(); } });
    mentorShow(st.text, acts);
    tutoSpot();
  }
  function tutoTick() {
    const S = G.S;
    if (!S || S.tuto >= 99) return;
    const st = TUTO[S.tuto];
    if (st && st.wait && st.wait()) { S.tuto++; G.save(); tutoShow(); }
  }

  /* ---------- démarrage ---------- */
  window.CFUI = { toast, playShow, openLab, openEncyclo, openPick };
  Wd.loadSprites().finally(showStart);
})();
