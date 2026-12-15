(() => {
  "use strict";

  const SITE = window.SITE;
  const { players, games } = SITE;
  const body = document.body;
  const page = body.dataset.page || "home";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  /* ---------- helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  };
  const isTyping = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  /* événements pour les extras (succès, mini-jeu) : document reçoit "gb:<type>" */
  const emit = (type, detail) => document.dispatchEvent(new CustomEvent("gb:" + type, { detail }));
  const playerOf = (g) => players.find((p) => p.id === g.dev);
  // équipe d'un jeu : ceux qui l'ont fait (dev) puis ceux qui ont aidé (aide)
  const teamOf = (g) => (g.team || [{ id: g.dev, role: "dev" }]).map((t) => ({ ...t, p: players.find((p) => p.id === t.id) })).filter((t) => t.p);
  const joinNames = (list) => list.length < 2 ? (list[0] || "") : `${list.slice(0, -1).join(", ")} et ${list[list.length - 1]}`;
  // « Wyzan et FireTalesHy », « FireTalesHy, avec l'aide de sacha9214 »
  function creditText(g, html) {
    const t = teamOf(g);
    const name = (x) => html ? `<b>${esc(x.p.pseudo)}</b>` : x.p.pseudo;
    const devs = joinNames(t.filter((x) => x.role !== "aide").map(name));
    const help = joinNames(t.filter((x) => x.role === "aide").map(name));
    return help ? `${devs}, avec l'aide de ${help}` : devs;
  }
  const avatarStack = (g, size) => `<span class="avstack">${teamOf(g).map((x) => `<img src="${esc(x.p.avatar)}" alt="" width="${size}" height="${size}" title="${esc(x.p.pseudo)}">`).join("")}</span>`;
  const gameBySlug = (slug) => games.find((g) => g.slug === slug);

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    dice: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.27 5 12 5 12 5s-6.27 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.73 19 12 19 12 19s6.27 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8z"/><path fill="#fff" d="m10 15 5.2-3L10 9z"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.35 1.08 2.92.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>',
  };

  const initials = (name) =>
    name.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, " ").trim().split(/\s+|(?=[A-Z])/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  function avatar(p) {
    const wrap = el("div", "avatar");
    if (p.avatar) {
      const img = el("img");
      img.src = p.avatar;
      img.alt = `Photo de profil de ${p.pseudo}`;
      img.width = img.height = 104;
      wrap.append(img);
    } else {
      wrap.classList.add("avatar--mono");
      wrap.append(el("span", null, esc(initials(p.pseudo))));
      wrap.setAttribute("role", "img");
      wrap.setAttribute("aria-label", `Avatar de ${p.pseudo}`);
    }
    return wrap;
  }

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(msg) {
    let t = $(".toast");
    if (!t) {
      t = el("div", "toast");
      t.setAttribute("role", "status");
      body.append(t);
    }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add("is-on"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 2200);
  }

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = el("textarea");
      ta.value = url;
      ta.style.cssText = "position:fixed;opacity:0";
      body.append(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* rien */ }
      ta.remove();
    }
    toast("Lien copié");
  }

  /* ---------- structure commune : décor, navigation, pied de page ---------- */
  function buildScene() {
    const scene = el("div", "scene");
    scene.setAttribute("aria-hidden", "true");
    scene.innerHTML = `<div class="dots dots--a"></div><div class="dots dots--b"></div><div class="sprites" id="sprites"></div>`;
    const grain = el("div", "grain");
    grain.setAttribute("aria-hidden", "true");
    const bar = el("div", "progress");
    bar.setAttribute("aria-hidden", "true");
    body.prepend(bar);
    body.prepend(grain);
    body.prepend(scene);
  }

  const NAV = [
    { id: "home", href: "index.html", label: "Accueil" },
    { id: "games", href: "jeux.html", label: "Jeux" },
    { id: "devs", href: "devs.html", label: "Devs" },
    { id: "help", href: "aide.html", label: "Aide" },
    { id: "requests", href: "demandes.html", label: "Demandes" },
  ];

  function buildNav() {
    const current = page === "game" ? "games" : page;
    const host = $("#site-nav");
    host.className = "nav-wrap";
    host.innerHTML = `
      <nav class="nav glass" aria-label="Navigation principale">
        <a class="brand" href="index.html" aria-label="${esc(SITE.name)}, accueil">
          <span class="brand__mark">GB</span><span class="brand__text">${esc(SITE.name)}</span>
        </a>
        <ul class="nav__links" id="nav-links">
          ${NAV.map((n) => `<li><a href="${n.href}"${n.id === current ? ' aria-current="page"' : ""}>${n.label}</a></li>`).join("")}
        </ul>
        <div class="nav__actions">
          <button class="btn glass btn--search" type="button" data-search aria-label="Rechercher (${isMac ? "Cmd" : "Ctrl"} K)">${ICON.search}<span>Rechercher</span><kbd>${isMac ? "⌘" : "Ctrl"} K</kbd></button>
          <button class="btn btn--ink btn--roll" type="button" data-random aria-label="Jeu au hasard">${ICON.dice}<span data-random-label>Jeu au hasard</span></button>
          <button class="burger" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Ouvrir le menu"><span></span></button>
        </div>
      </nav>`;

    const nav = $(".nav", host);
    const burger = $(".burger", host);
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    };
    burger.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); burger.focus(); }
    });
    document.addEventListener("pointerdown", (e) => {
      if (nav.classList.contains("is-open") && !nav.contains(e.target)) setOpen(false);
    });
  }

  function buildFooter() {
    const host = $("#site-footer");
    host.className = "footer";
    host.innerHTML = `
      <div class="footer__in glass">
        <span>© ${new Date().getFullYear()} ${esc(SITE.name)} · fait à deux</span>
        <nav aria-label="Pied de page">
          ${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join("")}
          ${games.map((g) => `<a href="${g.slug}.html">${esc(g.title)}</a>`).join("")}
        </nav>
      </div>`;
  }

  /* jeu au hasard : le libellé défile sur les titres, puis on ouvre la fiche */
  function wireRandom() {
    const btn = $("[data-random]");
    const label = $("[data-random-label]");
    if (!btn) return;
    let busy = false;
    btn.addEventListener("click", () => {
      if (busy) return;
      emit("random");
      const pool = games.filter((g) => !(page === "game" && g.slug === body.dataset.game));
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (reduceMotion) { location.href = `${pick.slug}.html`; return; }
      busy = true;
      btn.classList.add("is-rolling");
      let i = 0;
      const spin = setInterval(() => { label.textContent = games[i++ % games.length].title; }, 85);
      setTimeout(() => {
        clearInterval(spin);
        label.textContent = pick.title;
        setTimeout(() => { location.href = `${pick.slug}.html`; }, 350);
      }, 1050);
    });
    /* retour arrière du navigateur : on remet le bouton à zéro */
    addEventListener("pageshow", () => {
      busy = false;
      btn.classList.remove("is-rolling");
      label.textContent = "Jeu au hasard";
    });
  }

  /* ---------- sprites rouges du fond + parallaxe ---------- */
  function buildSprites(list) {
    const layer = $("#sprites");
    return (list || []).map((s, k) => {
      const wrap = el("div", "sprite");
      wrap.style.left = s.x + "%";
      wrap.style.top = s.y + "%";
      wrap.style.setProperty("--size", s.size + "px");
      wrap.style.setProperty("--rot", (s.rot || 0) + "deg");
      wrap.style.setProperty("--delay", -(k * 1.7) + "s");
      wrap.style.setProperty("--dur", 7 + (k % 4) * 1.5 + "s");
      const img = el("img");
      img.src = s.src;
      img.alt = "";
      img.decoding = "async";
      wrap.append(img);
      layer.append(wrap);
      return { node: wrap, depth: s.depth || 20 };
    });
  }

  function wireParallax(sprites) {
    if (reduceMotion || !sprites.length) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const render = () => {
      const sy = scrollY;
      for (const s of sprites) {
        s.node.style.translate = `${(-cx * s.depth).toFixed(2)}px ${(-cy * s.depth - sy * s.depth * 0.012).toFixed(2)}px`;
      }
    };
    const tick = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      render();
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005 ? requestAnimationFrame(tick) : 0;
    };
    addEventListener("pointermove", (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    addEventListener("scroll", () => { if (!raf) requestAnimationFrame(render); }, { passive: true });
  }

  /* ---------- trame de points : léger décalage au défilement ---------- */
  function wireDots() {
    if (reduceMotion) return;
    const a = $(".dots--a"), b = $(".dots--b");
    let queued = false;
    const render = () => {
      queued = false;
      const y = scrollY;
      a.style.translate = `0 ${(-y * 0.06).toFixed(1)}px`;
      b.style.translate = `0 ${(-y * 0.03).toFixed(1)}px`;
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(render); } }, { passive: true });
  }

  function wireLight() {
    if (reduceMotion) return;
    document.addEventListener("pointermove", (e) => {
      const n = e.target.closest && e.target.closest(".lit");
      if (!n) return;
      const r = n.getBoundingClientRect();
      n.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
      n.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
    }, { passive: true });
  }

  function wireProgress() {
    const bar = $(".progress");
    let queued = false;
    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  /* ---------- briques réutilisables ---------- */

  /* Capture d'écran : l'affiche légère d'abord, le GIF ensuite.
     mode "now"  : GIF tout de suite (page de jeu, panneau actif)
     mode "lazy" : GIF au survol / focus (ordinateur) ou quand la carte est bien visible (tactile) */
  function shot(g, { href, label, mode = "lazy", badge = true, newTab = false } = {}) {
    const a = el(href ? "a" : "div", "shot");
    if (href) {
      a.href = href;
      a.setAttribute("aria-label", label);
      if (newTab) { a.target = "_blank"; a.rel = "noopener"; a.dataset.play = g.slug; }
    }
    // vidéo de présentation (muette, en boucle) : lancée quand elle est visible, sinon l'affiche
    if (g.video && !saveData && !reduceMotion && (mode === "now" || !canHover)) {
      const v = el("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
      v.poster = g.poster; v.src = g.video; v.width = 560; v.height = 315;
      v.setAttribute("aria-label", `Vidéo de présentation de ${g.title}`);
      const go = () => { v.preload = "auto"; v.play().catch(() => {}); };
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => { entries.forEach((e) => (e.isIntersecting ? go() : v.pause())); }, { threshold: 0.35 }).observe(a);
      } else go();
      a.append(v);
      if (badge) a.append(el("span", "badge", `<i></i>${esc(g.genre)}`));
      return a;
    }
    if (g.video && canHover && !saveData && !reduceMotion && mode !== "now") {
      // sur ordinateur, les cartes passent la vidéo au survol
      a.addEventListener("pointerenter", () => {
        if (a.querySelector("video")) return;
        const v = el("video"); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("muted", ""); v.src = g.video; v.className = "shot__hover";
        a.prepend(v); v.play().catch(() => {});
      }, { once: true });
    }
    const img = el("img");
    img.alt = `Extrait de gameplay de ${g.title}`;
    img.width = 560;
    img.height = 315;
    img.decoding = "async";
    const useGif = () => { if (g.video) return; if (img.dataset.live !== "1") { img.dataset.live = "1"; img.src = g.gif; } };
    if (mode === "now" && !saveData) {
      a.style.background = `center / cover url("${g.poster}")`;
      img.src = g.gif;
    } else {
      img.src = g.poster;
      img.loading = "lazy";
      if (!saveData && !reduceMotion) {
        if (canHover) {
          a.addEventListener("pointerenter", useGif, { once: true });
          a.addEventListener("focus", useGif, { once: true });
        } else if ("IntersectionObserver" in window) {
          const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) { useGif(); io.disconnect(); }
          }, { threshold: 0.7 });
          io.observe(a);
        }
      }
    }
    a.append(img);
    if (badge) a.append(el("span", "badge", `<i></i>${esc(g.genre)}`));
    return a;
  }

  function playButton(g, small) {
    const a = el("a", "play" + (small ? " play--sm" : ""));
    a.href = g.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.dataset.play = g.slug;
    a.setAttribute("aria-label", `Jouer à ${g.title} (s'ouvre dans un nouvel onglet)`);
    a.innerHTML = `<span class="play__icon">${ICON.play}</span><span class="play__label">Jouer</span><span class="play__arrow">${ICON.arrow}</span>`;
    return a;
  }

  function tilt(card) {
    if (reduceMotion || !canHover) return;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add("is-tilting");
      card.style.setProperty("--ry", (x * 7).toFixed(2) + "deg");
      card.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-tilting");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  }

  function gameCard(g) {
    const p = playerOf(g);
    const card = el("article", "gcard glass lit");
    card.append(shot(g, { href: `${g.slug}.html`, label: `Voir la fiche de ${g.title}` }));
    const bodyEl = el("div", "gcard__body");
    bodyEl.innerHTML = `
      <div class="gcard__head">
        <h3 class="gcard__title">${esc(g.title)}</h3>
        <span class="gcard__sub">${esc(g.subtitle)}</span>
      </div>
      <p class="gcard__desc">${esc(g.description)}</p>
      <div class="gcard__foot"></div>`;
    const foot = $(".gcard__foot", bodyEl);
    foot.append(playButton(g, true));
    foot.insertAdjacentHTML("beforeend", `<a class="gcard__more" href="${g.slug}.html">Voir la fiche</a>`);
    if (p) bodyEl.insertAdjacentHTML("beforeend", `<span class="gcard__dev">${avatarStack(g, 26)}<span>${esc(creditText(g, false))}</span></span>`);
    card.append(bodyEl);
    tilt(card);
    return card;
  }

  // grande scène d'un jeu à l'affiche : texte, bouton Jouer, extrait et sprites d'origine autour de l'écran
  function stage(g, cfg, i) {
    const s = el("article", `stage stage--${cfg.theme || "oni"}${i % 2 ? " stage--flip" : ""}`);
    s.setAttribute("aria-labelledby", `stage-${g.slug}`);
    s.dataset.enter = "";
    const spots = [[-7, 8, 96, -8], [86, -9, 84, 10], [-5, 74, 74, 6], [90, 70, 64, -12]];
    s.innerHTML = `
      <div class="stage__text">
        <p class="stage__kicker">${esc(cfg.kicker || g.genre)}</p>
        <h3 class="stage__title" id="stage-${g.slug}" style="--len:${g.title.length}">${esc(g.title)}</h3>
        <p class="stage__sub">${esc(g.subtitle)}</p>
        <p class="stage__pitch">${esc(cfg.pitch || g.description)}</p>
        <ul class="stage__facts">${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <div class="stage__actions"></div>
        <p class="stage__credit">${avatarStack(g, 30)}<span>Fait par ${creditText(g, true)}</span></p>
      </div>
      <div class="stage__media">
        <div class="stage__screen"></div>
        ${(cfg.sprites || []).map((src, k) => { const [x, y, size, rot] = spots[k % spots.length]; return `<img class="stage__sprite" src="${esc(src)}" alt="" loading="lazy" style="left:${x}%;top:${y}%;width:${size}px;--rot:${rot}deg;--delay:${-k * 1.3}s">`; }).join("")}
      </div>`;
    const actions = $(".stage__actions", s);
    actions.append(playButton(g));
    actions.insertAdjacentHTML("beforeend", `<a class="btn stage__more" href="${g.slug}.html">Voir la fiche</a>`);
    $(".stage__screen", s).append(shot(g, { href: g.url, label: `Jouer à ${g.title} (nouvel onglet)`, mode: reduceMotion ? "lazy" : "now", newTab: true, badge: false }));
    return s;
  }

  function devPanel(p, { compact = false } = {}) {
    const s = el("section", "dev glass lit");
    s.id = p.id;
    s.setAttribute("aria-labelledby", `${p.id}-name`);
    const profile = el("div", "profile");
    const id = el("div", "profile__id");
    id.innerHTML = `<h3 class="profile__name" id="${p.id}-name">${esc(p.pseudo)}</h3><span class="pill">${esc(p.role)}</span>`;
    profile.append(avatar(p), id);
    s.append(profile);
    if (p.bio) s.append(el("p", "dev__bio", esc(p.bio)));

    const list = el("ul", "dev__list");
    p.games.map(gameBySlug).filter(Boolean).forEach((g) => {
      const li = el("li");
      const mine = teamOf(g).find((x) => x.id === p.id);
      const others = teamOf(g).filter((x) => x.id !== p.id && x.role !== "aide").map((x) => x.p.pseudo);
      const part = mine && mine.role === "aide" ? "Coup de main" : others.length ? `Avec ${joinNames(others)}` : "";
      li.innerHTML = `<a href="${g.slug}.html"><img src="${esc(g.poster)}" alt="" loading="lazy" width="112" height="63"><span><b>${esc(g.title)}</b><small>${esc(g.genre)} · ${esc(g.subtitle)}</small>${part ? `<em class="dev__part">${esc(part)}</em>` : ""}</span>${ICON.arrow}</a>`;
      list.append(li);
    });
    s.append(list);

    const links = el("div", "dev__links");
    if (compact) links.innerHTML = `<a class="btn glass" href="devs.html#${p.id}">Voir le profil</a>`;
    else if (p.github) links.innerHTML = `<a class="btn glass" href="${esc(p.github)}" target="_blank" rel="noopener">${ICON.github}GitHub</a>`;
    if (p.youtube) links.insertAdjacentHTML("beforeend", `<a class="btn glass btn--yt" href="${esc(p.youtube)}" target="_blank" rel="noopener" aria-label="Chaîne YouTube de ${esc(p.pseudo)} (nouvel onglet)">${ICON.youtube}YouTube</a>`);
    if (links.children.length) s.append(links);
    return s;
  }

  /* ---------- pages ---------- */
  const pages = {
    home() {
      const last = store.get("gb:last", null);
      const lastGame = last && gameBySlug(last.slug);
      if (lastGame) {
        const a = el("a", "btn glass btn--resume", `<span class="resume__dot">${ICON.play}</span>Reprendre ${esc(lastGame.title)}`);
        a.href = lastGame.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.dataset.play = lastGame.slug;
        a.setAttribute("aria-label", `Reprendre ${lastGame.title} (nouvel onglet)`);
        $(".hero__cta").prepend(a);
      }
      const spot = $("#spot-list");
      if (spot) (SITE.spotlight || []).forEach((cfg, i) => { const g = gameBySlug(cfg.slug); if (g) spot.append(stage(g, cfg, i)); });

      const grid = $("#cards");
      const featured = new Set((SITE.spotlight || []).map((x) => x.slug));
      games.forEach((g) => { const c = gameCard(g); if (featured.has(g.slug)) { c.classList.add("gcard--star"); $(".shot", c).insertAdjacentHTML("beforeend", '<span class="star-tag">À l\'affiche</span>'); } grid.append(c); });

      const devs = $("#devs-home");
      players.forEach((p) => devs.append(devPanel(p, { compact: true })));

      const track = $("#strip");
      const sprites = games.flatMap((g) => g.gallery);
      [...sprites, ...sprites].forEach((s, i) => {
        const img = el("img");
        img.src = s.src;
        img.alt = "";
        img.loading = "lazy";
        if (i >= sprites.length) img.setAttribute("aria-hidden", "true");
        track.append(img);
      });
    },

    games() {
      const tabs = $("#tabs");
      const panels = $("#panels");
      const buttons = [];
      const items = [];

      games.forEach((g, i) => {
        const p = playerOf(g);
        const tab = el("button", "tab");
        tab.type = "button";
        tab.id = `tab-${g.slug}`;
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", `panel-${g.slug}`);
        tab.innerHTML = `<span class="tab__thumb"><img src="${esc(g.gallery[0].src)}" alt=""></span>
          <span><span class="tab__name">${esc(g.title)}</span><span class="tab__meta">${esc(g.genre)} · ${esc(joinNames(teamOf(g).filter((x) => x.role !== "aide").map((x) => x.p.pseudo)))}</span></span>`;
        tabs.append(tab);
        buttons.push(tab);

        const panel = el("article", "picker__panel glass lit");
        panel.id = `panel-${g.slug}`;
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", tab.id);
        panel.hidden = true;
        panel.dataset.built = "";
        items.push({ g, tab, panel });
        panels.append(panel);
      });

      const build = ({ g, panel }) => {
        if (panel.dataset.built) return;
        panel.dataset.built = "1";
        panel.append(shot(g, { href: g.url, label: `Jouer à ${g.title} (nouvel onglet)`, mode: "now", newTab: true }));
        const b = el("div", "panel__body");
        b.innerHTML = `<h2 class="panel__title">${esc(g.title)}<small>${esc(g.subtitle)}</small></h2>
          <p class="panel__desc">${esc(g.description)}</p>
          <ul class="chips">${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          <div class="panel__actions"></div>`;
        const actions = $(".panel__actions", b);
        actions.append(playButton(g));
        actions.insertAdjacentHTML("beforeend", `<a class="btn glass" href="${g.slug}.html">Voir la fiche</a>`);
        panel.append(b);
      };

      const select = (idx, { focus = false, push = true } = {}) => {
        items.forEach((it, k) => {
          const on = k === idx;
          it.tab.setAttribute("aria-selected", String(on));
          it.tab.tabIndex = on ? 0 : -1;
          it.panel.hidden = !on;
          if (on) build(it);
        });
        if (focus) items[idx].tab.focus();
        if (push) history.replaceState(null, "", `#${items[idx].g.slug}`);
      };

      buttons.forEach((b, i) => {
        b.addEventListener("click", () => select(i));
        b.addEventListener("keydown", (e) => {
          const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
          if (e.key in map) { e.preventDefault(); select((i + map[e.key] + items.length) % items.length, { focus: true }); }
          if (e.key === "Home") { e.preventDefault(); select(0, { focus: true }); }
          if (e.key === "End") { e.preventDefault(); select(items.length - 1, { focus: true }); }
        });
      });

      const fromHash = () => {
        const i = items.findIndex((it) => it.g.slug === location.hash.slice(1));
        return i >= 0 ? i : 0;
      };
      select(fromHash(), { push: false });
      addEventListener("hashchange", () => select(fromHash(), { push: false }));
    },

    game() {
      const g = gameBySlug(body.dataset.game);
      const root = $("#game-root");
      if (!g) { root.innerHTML = '<p class="lost glass">Jeu introuvable.</p>'; return; }
      const p = playerOf(g);
      const i = games.indexOf(g);
      const prev = games[(i - 1 + games.length) % games.length];
      const next = games[(i + 1) % games.length];

      const hero = el("section", "ghero glass lit");
      hero.dataset.enter = "";
      hero.setAttribute("aria-labelledby", "g-title");
      hero.innerHTML = `
        <div class="ghero__text">
          <p class="crumbs"><a href="jeux.html">Jeux</a><span aria-hidden="true">/</span><span>${esc(g.genre)}</span></p>
          <h1 class="ghero__title" id="g-title">${esc(g.title)}</h1>
          <p class="ghero__sub">${esc(g.subtitle)}</p>
          <p class="ghero__desc">${esc(g.description)}</p>
          <div class="ghero__actions"></div>
          ${p ? `<a class="devchip glass" href="devs.html#${p.id}">${avatarStack(g, 32)}<span>Créé par ${creditText(g, true)}</span></a>` : ""}
        </div>
        <div class="ghero__media"></div>`;
      // titres longs : on réduit la taille pour ne jamais couper le mot
      if (g.title.length > 9) $(".ghero__title", hero).style.fontSize = `clamp(40px, ${Math.round(56 / g.title.length * 10) / 10}vw, 112px)`;
      const actions = $(".ghero__actions", hero);
      actions.append(playButton(g));
      const url = location.href.split("#")[0];
      const native = !!navigator.share && !canHover;
      const share = el("button", "btn glass", native ? `${ICON.share}Partager` : `${ICON.copy}Copier le lien`);
      share.type = "button";
      share.addEventListener("click", async () => {
        if (!native) return copyLink(url);
        try { await navigator.share({ title: `${g.title} · ${SITE.name}`, text: g.description, url }); }
        catch (err) { if (err && err.name !== "AbortError") copyLink(url); }
      });
      actions.append(share);
      $(".ghero__media", hero).append(shot(g, { href: g.url, label: `Jouer à ${g.title} (nouvel onglet)`, mode: "now", newTab: true }));
      root.append(hero);

      const story = el("section", "story");
      story.setAttribute("aria-label", `À propos de ${g.title}`);
      story.innerHTML = `
        <div class="story__card glass lit"><h2>Le jeu</h2>${g.story.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
        <div class="story__card glass lit"><h2>En bref</h2><ul class="chips">${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          <p>Gratuit, directement dans le navigateur. Rien à installer.</p></div>`;
      root.append(story);

      // sections de présentation propres à un jeu (héros, biomes, points forts)
      (g.showcase || []).forEach((sec, k) => {
        const box = el("section", `showcase showcase--${sec.kind || "cards"}`);
        box.setAttribute("aria-labelledby", `sc-${k}`);
        box.innerHTML = `<div class="section-head"><h2 id="sc-${k}">${esc(sec.title)}</h2>${sec.intro ? `<p>${esc(sec.intro)}</p>` : ""}</div>
          <ul class="showcase__grid">${sec.items.map((it) => `
            <li class="showcase__item glass lit"${it.tag && /5★/.test(it.tag) ? ' data-tier="5"' : it.tag && /4★/.test(it.tag) ? ' data-tier="4"' : ""}>
              ${it.img ? `<span class="showcase__art"><img src="${esc(it.img)}" alt="" loading="lazy"></span>` : ""}
              <span class="showcase__body">
                ${it.tag ? `<span class="showcase__tag">${esc(it.tag)}</span>` : ""}
                <b>${esc(it.name)}</b>
                ${it.sub ? `<small>${esc(it.sub)}</small>` : ""}
                ${it.text ? `<span class="showcase__text">${esc(it.text)}</span>` : ""}
              </span>
            </li>`).join("")}</ul>`;
        root.append(box);
      });

      if (g.tips && g.tips.length) {
        const help = el("section", "guide");
        help.setAttribute("aria-labelledby", "guide-title");
        const count = g.tips.reduce((n, t) => n + t.items.length, 0);
        help.innerHTML = `<div class="section-head"><h2 id="guide-title">Aide aux joueurs</h2><p>${count} conseils pour réussir tes parties de ${esc(g.title)}, du premier essai jusqu'aux records.</p></div>
          <div class="guide__grid">${g.tips.map((t) => `<article class="guide__card glass lit"><h3>${esc(t.title)}</h3><ul>${t.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></article>`).join("")}</div>`;
        root.append(help);
      }

      const gal = el("section");
      gal.setAttribute("aria-labelledby", "gal-title");
      gal.innerHTML = `<div class="section-head"><h2 id="gal-title">Les sprites</h2><p>Les vrais personnages et objets du jeu. Clique sur l'un d'eux.</p></div>`;
      const ul = el("ul", "gallery");
      g.gallery.forEach((s) => {
        const li = el("li");
        const b = el("button", "tile");
        b.type = "button";
        b.innerHTML = `<span class="tile__art"><img src="${esc(s.src)}" alt=""></span><span class="tile__name">${esc(s.name)}</span>`;
        b.setAttribute("aria-label", s.name);
        b.addEventListener("click", () => {
          b.classList.remove("is-pop");
          void b.offsetWidth;
          b.classList.add("is-pop");
          emit("sprite", s.name);
        });
        li.append(b);
        ul.append(li);
      });
      gal.append(ul);
      root.append(gal);

      const pager = el("nav", "pager");
      pager.setAttribute("aria-label", "Autres jeux");
      pager.innerHTML = `
        <a class="glass" href="${prev.slug}.html" rel="prev"><small>Jeu précédent</small><b>${esc(prev.title)}</b></a>
        <a class="glass" href="${next.slug}.html" rel="next"><small>Jeu suivant</small><b>${esc(next.title)}</b></a>`;
      root.append(pager);
    },

    devs() {
      const root = $("#devs");
      players.forEach((p) => root.append(devPanel(p)));
    },

    help() {
      const faq = $("#faq");
      SITE.faq.forEach((f) => {
        const d = el("details", "glass");
        d.innerHTML = `<summary>${esc(f.q)}</summary><div><p>${esc(f.a)}</p></div>`;
        faq.append(d);
      });
      /* un seul volet ouvert à la fois */
      faq.addEventListener("toggle", (e) => {
        if (!e.target.open) return;
        emit("faq");
        $$("details", faq).forEach((d) => { if (d !== e.target) d.open = false; });
      }, true);
    },
  };

  /* ---------- dernier jeu lancé ---------- */
  function wirePlayed() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[data-play]");
      if (a) { store.set("gb:last", { slug: a.dataset.play, t: Date.now() }); emit("play", a.dataset.play); }
    });
  }

  /* ---------- recherche rapide (Ctrl/Cmd + K ou /) ---------- */
  function buildPalette() {
    const items = [
      ...games.map((g) => ({ label: g.title, hint: `Fiche du jeu · ${g.genre}`, href: `${g.slug}.html`, keys: `${g.subtitle} ${g.genre} ${teamOf(g).map((x) => x.p.pseudo).join(" ")}` })),
      ...games.map((g) => ({ label: `Jouer à ${g.title}`, hint: "Nouvel onglet", href: g.url, ext: true, play: g.slug, keys: `${g.genre} lancer` })),
      ...NAV.map((n) => ({ label: n.label, hint: "Page", href: n.href, keys: "" })),
      ...players.map((p) => ({ label: p.pseudo, hint: p.helper ? "Coup de main" : "Dev", href: `devs.html#${p.id}`, keys: p.role })),
      ...players.filter((p) => p.youtube).map((p) => ({ label: `YouTube de ${p.pseudo}`, hint: "Chaîne YouTube", href: p.youtube, ext: true, keys: "video chaine" })),
    ];
    const dlg = el("dialog", "palette");
    dlg.setAttribute("aria-label", "Recherche");
    dlg.innerHTML = `
      <div class="palette__box">
        <label class="palette__field">${ICON.search}
          <input type="text" placeholder="Un jeu, une page, un dev…" aria-label="Rechercher" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" autocomplete="off" spellcheck="false">
          <kbd>Échap</kbd>
        </label>
        <ul class="palette__list" id="palette-list" role="listbox" aria-label="Résultats"></ul>
        <p class="palette__foot"><span><kbd>↑</kbd><kbd>↓</kbd> choisir</span><span><kbd>Entrée</kbd> ouvrir</span></p>
      </div>`;
    body.append(dlg);
    const input = $("input", dlg);
    const list = $(".palette__list", dlg);
    let active = 0;
    let shown = [];

    const setActive = (i) => {
      active = i;
      $$("[role=option]", list).forEach((li, k) => li.setAttribute("aria-selected", String(k === i)));
      input.setAttribute("aria-activedescendant", shown.length ? `pal-${i}` : "");
      const cur = $(`#pal-${i}`, list);
      if (cur) cur.scrollIntoView({ block: "nearest" });
    };
    const render = () => {
      const q = norm(input.value.trim());
      shown = items.filter((it) => !q || norm(`${it.label} ${it.hint} ${it.keys}`).includes(q));
      list.innerHTML = shown.length
        ? shown.map((it, i) => `<li role="option" id="pal-${i}"><a href="${esc(it.href)}" tabindex="-1"${it.ext ? ' target="_blank" rel="noopener"' : ""}${it.play ? ` data-play="${it.play}"` : ""}><b>${esc(it.label)}</b><small>${esc(it.hint)}</small></a></li>`).join("")
        : `<li class="palette__empty">Aucun résultat. Essaie « tower », « rap » ou « aide ».</li>`;
      setActive(0);
    };
    const open = () => {
      if (dlg.open) return;
      input.value = "";
      render();
      dlg.showModal();
      input.focus();
      emit("search");
    };

    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && shown.length) {
        e.preventDefault();
        setActive((active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
      }
      if (e.key === "Enter" && shown[active]) {
        e.preventDefault();
        $(`#pal-${active} a`, list).click();
        dlg.close();
      }
    });
    list.addEventListener("pointermove", (e) => {
      const li = e.target.closest("[role=option]");
      if (li) { const i = +li.id.slice(4); if (i !== active) setActive(i); }
    });
    list.addEventListener("click", (e) => { if (e.target.closest("a")) dlg.close(); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

    document.addEventListener("keydown", (e) => {
      const combo = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);
      if (combo || (e.key === "/" && !isTyping(e.target))) {
        e.preventDefault();
        dlg.open ? dlg.close() : open();
      }
    });
    $("[data-search]").addEventListener("click", open);
  }

  /* ---------- retour en haut ---------- */
  function wireTop() {
    const b = el("button", "totop glass", ICON.up);
    b.type = "button";
    b.setAttribute("aria-label", "Revenir en haut de la page");
    body.append(b);
    b.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
    const update = () => b.classList.toggle("is-on", scrollY > innerHeight * 1.1);
    addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---------- code secret : ↑ ↑ ↓ ↓ ← → ← → B A ---------- */
  function wireSecret() {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    addEventListener("keydown", (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === seq[i] ? i + 1 : k === seq[0] ? 1 : 0;
      if (i === seq.length) { i = 0; spriteRain(); }
    });
    /* sur tactile : 5 appuis rapides sur le logo */
    let taps = 0, timer = 0;
    const mark = $(".brand__mark");
    mark && mark.addEventListener("click", (e) => {
      taps++;
      clearTimeout(timer);
      timer = setTimeout(() => { taps = 0; }, 600);
      if (taps >= 5) { e.preventDefault(); taps = 0; spriteRain(); }
      else if (taps > 1) e.preventDefault();
    });
  }

  function spriteRain() {
    toast("Code secret trouvé");
    emit("secret");
    if (reduceMotion || $(".rain")) return;
    const pool = games.flatMap((g) => g.gallery.map((s) => s.src));
    const layer = el("div", "rain");
    layer.setAttribute("aria-hidden", "true");
    for (let k = 0; k < 40; k++) {
      const img = el("img");
      img.src = pool[k % pool.length];
      img.alt = "";
      img.style.left = Math.random() * 100 + "%";
      img.style.width = 44 + Math.random() * 80 + "px";
      img.style.animationDelay = Math.random() * 1.8 + "s";
      img.style.animationDuration = 2.4 + Math.random() * 1.8 + "s";
      img.style.setProperty("--spin", Math.round(Math.random() * 720 - 360) + "deg");
      layer.append(img);
    }
    body.append(layer);
    setTimeout(() => layer.remove(), 6500);
  }

  /* ---------- démarrage ---------- */
  buildScene();
  buildNav();
  buildFooter();
  wireRandom();
  wirePlayed();
  buildPalette();
  wireTop();
  wireSecret();

  const current = page === "game" && gameBySlug(body.dataset.game);
  wireParallax(buildSprites(current && current.sprites ? current.sprites : SITE.background));
  wireDots();
  wireLight();
  wireProgress();

  if (pages[page]) pages[page]();
  $$("[data-enter]").forEach((n, i) => n.style.setProperty("--i", i));

  window.GB = { SITE, store, toast, el, esc, $, $$, emit, reduceMotion, page, gameBySlug };
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add("is-ready")));
})();
