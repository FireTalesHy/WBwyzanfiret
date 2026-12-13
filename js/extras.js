/*
 * Extras façon jeu vidéo :
 *  - succès à débloquer, XP et niveau (badge dans la barre du haut)
 *  - mini-jeu « Attrape les sprites » sur l'accueil
 * Tout est mémorisé dans le navigateur du visiteur (localStorage).
 */
(() => {
  "use strict";
  const GB = window.GB;
  if (!GB) return;
  const { SITE, store, el, esc, $, $$, reduceMotion, page } = GB;
  const body = document.body;
  const on = (type, fn) => document.addEventListener("gb:" + type, (e) => fn(e.detail));

  /* ---------- succès ---------- */
  const XP_EACH = 100;
  const XP_LEVEL = 300;
  const ACH = [
    { id: "start", name: "Insérer une pièce", desc: "Visiter GameBank pour la première fois.", icon: "assets/sprites/pe-chest.png" },
    { id: "play", name: "Premier lancement", desc: "Lancer un jeu.", icon: "assets/sprites/pe-fisher.png" },
    { id: "playall", name: "Touche-à-tout", desc: "Lancer les trois jeux.", icon: "assets/sprites/yk-samurai.png" },
    { id: "fiches", name: "Collectionneur", desc: "Ouvrir les trois fiches de jeu.", icon: "assets/sprites/yk-mage.png" },
    { id: "devs", name: "Rencontre", desc: "Passer sur la page Devs.", icon: "assets/sprites/rm-artist-3.png" },
    { id: "random", name: "Coup de dés", desc: "Utiliser Jeu au hasard.", icon: "assets/sprites/pe-dolphin.png" },
    { id: "search", name: "Éclaireur", desc: "Ouvrir la recherche.", icon: "assets/sprites/yk-spirit.png" },
    { id: "faq", name: "Lecteur assidu", desc: "Ouvrir une question de l'aide.", icon: "assets/sprites/pe-jelly.png" },
    { id: "pixels", name: "Fan de pixels", desc: "Cliquer 10 sprites dans les galeries.", icon: "assets/sprites/pe-heart.png" },
    { id: "arcade", name: "Échauffement", desc: "Finir une partie du mini-jeu.", icon: "assets/sprites/yk-oni-white.png" },
    { id: "arcade30", name: "Réflexes d'Oni", desc: "Marquer 30 points au mini-jeu.", icon: "assets/sprites/yk-oni-king.png" },
    { id: "secret", name: "Vieux de la vieille", desc: "Trouver le code secret.", icon: "assets/sprites/yk-fire.png" },
  ];
  const KEY = "gb:ach";
  const state = store.get(KEY, { got: {}, seen: [], played: [], pops: 0 });
  state.got = state.got || {};
  state.seen = state.seen || [];
  state.played = state.played || [];
  const save = () => store.set(KEY, state);
  const xp = () => Object.keys(state.got).length * XP_EACH;
  const level = () => Math.floor(xp() / XP_LEVEL) + 1;

  /* badge niveau dans la barre du haut */
  const badge = el("button", "lvl");
  badge.type = "button";
  const actions = $(".nav__actions");
  if (actions) actions.prepend(badge);
  function paintBadge() {
    const p = (xp() % XP_LEVEL) / XP_LEVEL;
    badge.style.setProperty("--p", p);
    badge.innerHTML = `<span class="lvl__ring"><b>${level()}</b></span><span class="lvl__txt">Niv. ${level()}</span>`;
    badge.setAttribute("aria-label", `Niveau ${level()}, ${Object.keys(state.got).length} succès sur ${ACH.length}. Voir les succès`);
  }
  paintBadge();

  /* bandeau « succès débloqué » façon console */
  const queue = [];
  let showing = false;
  function popNext() {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    const lvlUp = a.lvlUp;
    const n = el("div", "ach-pop");
    n.setAttribute("role", "status");
    n.innerHTML = `<span class="ach-pop__icon"><img src="${esc(a.icon)}" alt=""></span>
      <span><small>${lvlUp ? `Niveau ${lvlUp} atteint !` : "Succès débloqué"}</small><b>${esc(a.name)}</b><i>+${XP_EACH} XP</i></span>`;
    body.append(n);
    requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add("is-on")));
    setTimeout(() => {
      n.classList.remove("is-on");
      setTimeout(() => { n.remove(); showing = false; popNext(); }, 500);
    }, 3200);
  }

  function unlock(id) {
    if (state.got[id]) return;
    const a = ACH.find((x) => x.id === id);
    if (!a) return;
    const before = level();
    state.got[id] = Date.now();
    save();
    paintBadge();
    badge.classList.remove("is-bump");
    void badge.offsetWidth;
    badge.classList.add("is-bump");
    queue.push({ ...a, lvlUp: level() > before ? level() : 0 });
    popNext();
    if (dlg.open) renderList();
  }

  /* fenêtre des succès */
  const dlg = el("dialog", "achs");
  dlg.setAttribute("aria-labelledby", "achs-title");
  dlg.innerHTML = `
    <div class="achs__box">
      <header class="achs__head">
        <div><h2 id="achs-title">Succès</h2><p class="achs__sum"></p></div>
        <button class="achs__close" type="button" aria-label="Fermer">×</button>
      </header>
      <div class="achs__bar" aria-hidden="true"><span></span></div>
      <ul class="achs__list"></ul>
      <footer class="achs__foot"><button class="achs__reset" type="button">Remettre à zéro</button></footer>
    </div>`;
  body.append(dlg);
  function renderList() {
    const got = Object.keys(state.got).length;
    $(".achs__sum", dlg).textContent = `Niveau ${level()} · ${xp()} XP · ${got} succès sur ${ACH.length}`;
    $(".achs__bar span", dlg).style.width = (got / ACH.length) * 100 + "%";
    $(".achs__list", dlg).innerHTML = ACH.map((a) => {
      const ok = !!state.got[a.id];
      return `<li class="${ok ? "is-got" : ""}">
        <span class="achs__icon"><img src="${esc(a.icon)}" alt=""></span>
        <span><b>${ok ? esc(a.name) : "???"}</b><small>${esc(a.desc)}</small></span>
        <span class="achs__state">${ok ? "Débloqué" : "Verrouillé"}</span></li>`;
    }).join("");
  }
  badge.addEventListener("click", () => { renderList(); dlg.showModal(); });
  $(".achs__close", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $(".achs__reset", dlg).addEventListener("click", () => {
    if (!confirmReset.armed) {
      confirmReset.armed = true;
      $(".achs__reset", dlg).textContent = "Confirmer la remise à zéro";
      setTimeout(() => { confirmReset.armed = false; $(".achs__reset", dlg).textContent = "Remettre à zéro"; }, 3000);
      return;
    }
    confirmReset.armed = false;
    state.got = {}; state.seen = []; state.played = []; state.pops = 0;
    save();
    store.set("gb:best", 0);
    paintBadge();
    renderList();
    $(".achs__reset", dlg).textContent = "Remettre à zéro";
    const best = $("[data-best]");
    if (best) best.textContent = "0";
  });
  const confirmReset = { armed: false };

  /* déclencheurs */
  setTimeout(() => unlock("start"), 900);
  if (page === "devs") unlock("devs");
  if (page === "game" && body.dataset.game) {
    if (!state.seen.includes(body.dataset.game)) { state.seen.push(body.dataset.game); save(); }
    if (SITE.games.every((g) => state.seen.includes(g.slug))) unlock("fiches");
  }
  on("play", (slug) => {
    unlock("play");
    if (slug && !state.played.includes(slug)) { state.played.push(slug); save(); }
    if (SITE.games.every((g) => state.played.includes(g.slug))) unlock("playall");
  });
  on("random", () => unlock("random"));
  on("search", () => unlock("search"));
  on("faq", () => unlock("faq"));
  on("secret", () => unlock("secret"));
  on("sprite", () => {
    state.pops = (state.pops || 0) + 1;
    save();
    if (state.pops >= 10) unlock("pixels");
  });

  /* ---------- mini-jeu : attrape les sprites ---------- */
  const root = $("#arcade-root");
  if (!root) return;

  const DURATION = 30;
  const pool = SITE.games.flatMap((g) => g.gallery.map((s) => s.src)).filter((s) => !s.includes("rm-studio"));
  const TRAP = "assets/sprites/rouge/pe-ghost.png";

  root.innerHTML = `
    <div class="arcade__hud">
      <span>Score <b data-score>0</b></span>
      <span>Temps <b data-time>${DURATION}</b> s</span>
      <span>Record <b data-best>${store.get("gb:best", 0)}</b></span>
    </div>
    <div class="arcade__field" data-field>
      <div class="arcade__intro" data-intro>
        <p class="arcade__title">Attrape les sprites</p>
        <p>Clique sur les sprites avant qu'ils disparaissent. Les dorés valent 3 points. Évite les fantômes rouges : ils en retirent 2.</p>
        <button class="play" type="button" data-start><span class="play__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z"/></svg></span><span class="play__label">Lancer une partie</span></button>
      </div>
    </div>
    <p class="arcade__live" aria-live="polite" data-live></p>`;

  const field = $("[data-field]", root);
  const intro = $("[data-intro]", root);
  const scoreEl = $("[data-score]", root);
  const timeEl = $("[data-time]", root);
  const bestEl = $("[data-best]", root);
  const live = $("[data-live]", root);
  let score = 0, left = DURATION, running = false, spawnT = 0, clockT = 0;

  function floatText(x, y, txt, bad) {
    const f = el("span", "arcade__float" + (bad ? " is-bad" : ""), txt);
    f.style.left = x + "px";
    f.style.top = y + "px";
    field.append(f);
    setTimeout(() => f.remove(), 800);
  }

  function spawn() {
    if (!running) return;
    const r = Math.random();
    const kind = r < 0.14 ? "trap" : r < 0.26 ? "gold" : "normal";
    const b = el("button", "arcade__spr is-" + kind);
    b.type = "button";
    b.setAttribute("aria-label", kind === "trap" ? "Fantôme, à éviter" : kind === "gold" ? "Sprite doré, 3 points" : "Sprite, 1 point");
    const img = el("img");
    img.alt = "";
    img.src = kind === "trap" ? TRAP : pool[Math.floor(Math.random() * pool.length)];
    b.append(img);
    const W = field.clientWidth, H = field.clientHeight;
    const size = Math.round(Math.min(96, Math.max(56, W / 9)));
    b.style.width = size + "px";
    b.style.height = size + "px";
    b.style.left = Math.random() * (W - size) + "px";
    b.style.top = Math.random() * (H - size) + "px";
    const life = Math.max(700, 1300 - (DURATION - left) * 18);
    b.style.setProperty("--life", life + "ms");
    const gone = setTimeout(() => b.remove(), life);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      hit(b, kind, gone);
    });
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(b, kind, gone); }
    });
    field.append(b);
    const next = Math.max(380, 760 - (DURATION - left) * 12);
    spawnT = setTimeout(spawn, next * (0.7 + Math.random() * 0.6));
  }

  function hit(b, kind, gone) {
    if (!running || b.classList.contains("is-hit")) return;
    clearTimeout(gone);
    const pts = kind === "trap" ? -2 : kind === "gold" ? 3 : 1;
    score = Math.max(0, score + pts);
    scoreEl.textContent = score;
    b.classList.add("is-hit");
    const r = b.getBoundingClientRect(), fr = field.getBoundingClientRect();
    floatText(r.left - fr.left + r.width / 2, r.top - fr.top, (pts > 0 ? "+" : "") + pts, pts < 0);
    if (kind === "trap") { field.classList.remove("is-shake"); void field.offsetWidth; field.classList.add("is-shake"); }
    setTimeout(() => b.remove(), 250);
  }

  function start() {
    score = 0;
    left = DURATION;
    scoreEl.textContent = "0";
    timeEl.textContent = left;
    intro.hidden = true;
    running = true;
    field.classList.add("is-running");
    live.textContent = "Partie lancée. 30 secondes.";
    spawn();
    clockT = setInterval(() => {
      left--;
      timeEl.textContent = left;
      if (left <= 5) timeEl.parentElement.classList.add("is-hurry");
      if (left <= 0) end();
    }, 1000);
  }

  function end() {
    running = false;
    clearTimeout(spawnT);
    clearInterval(clockT);
    timeEl.parentElement.classList.remove("is-hurry");
    field.classList.remove("is-running");
    $$(".arcade__spr", field).forEach((n) => n.remove());
    const best = store.get("gb:best", 0);
    const record = score > best;
    if (record) { store.set("gb:best", score); bestEl.textContent = score; }
    intro.hidden = false;
    $(".arcade__title", intro).textContent = record ? `Nouveau record : ${score} points !` : `Partie terminée : ${score} points`;
    $("p:not(.arcade__title)", intro).textContent = record || !best ? "Relance pour battre ton record." : `Ton record est de ${best} points. Encore une ?`;
    $(".play__label", intro).textContent = "Rejouer";
    live.textContent = `Partie terminée, ${score} points.`;
    unlock("arcade");
    if (score >= 30) unlock("arcade30");
    $("[data-start]", intro).focus();
  }

  $("[data-start]", root).addEventListener("click", start);
  /* on met en pause si l'onglet est caché : la partie s'arrête proprement */
  document.addEventListener("visibilitychange", () => { if (document.hidden && running) end(); });
  if (reduceMotion) root.classList.add("is-calm");
})();
