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
  const playerOf = (g) => players.find((p) => p.id === g.dev);
  const gameBySlug = (slug) => games.find((g) => g.slug === slug);

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    dice: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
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
    scene.innerHTML = `
      <div class="glow glow--left"></div><div class="glow glow--right"></div>
      <div class="orb orb--a"></div><div class="orb orb--b"></div><div class="orb orb--c"></div>
      <div class="ring ring--a"></div><div class="ring ring--b"></div><div class="ring ring--c"></div>
      <div class="sprites" id="sprites"></div>`;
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
          <button class="btn btn--ink btn--roll" type="button" data-random>${ICON.dice}<span data-random-label>Jeu au hasard</span></button>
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

  /* ---------- sprites du fond, parallaxe, reflets ---------- */
  function buildSprites(list) {
    const layer = $("#sprites");
    const out = [];
    list.forEach((s, k) => {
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
      out.push({ node: wrap, depth: s.depth || 20 });
    });
    return out;
  }

  function wireParallax(sprites) {
    if (reduceMotion) return;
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
      if (newTab) { a.target = "_blank"; a.rel = "noopener"; }
    }
    const img = el("img");
    img.alt = `Extrait de gameplay de ${g.title}`;
    img.width = 560;
    img.height = 315;
    img.decoding = "async";
    const useGif = () => { if (img.dataset.live !== "1") { img.dataset.live = "1"; img.src = g.gif; } };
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
    if (p) bodyEl.insertAdjacentHTML("beforeend", `<span class="gcard__dev"><img src="${esc(p.avatar)}" alt="" width="26" height="26">${esc(p.pseudo)}</span>`);
    card.append(bodyEl);
    tilt(card);
    return card;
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
      li.innerHTML = `<a href="${g.slug}.html"><img src="${esc(g.poster)}" alt="" loading="lazy" width="112" height="63"><span><b>${esc(g.title)}</b><small>${esc(g.genre)} · ${esc(g.subtitle)}</small></span>${ICON.arrow}</a>`;
      list.append(li);
    });
    s.append(list);

    const links = el("div", "dev__links");
    if (compact) links.innerHTML = `<a class="btn glass" href="devs.html#${p.id}">Voir le profil</a>`;
    else if (p.github) links.innerHTML = `<a class="btn glass" href="${esc(p.github)}" target="_blank" rel="noopener">${ICON.github}GitHub</a>`;
    if (links.children.length) s.append(links);
    return s;
  }

  /* ---------- pages ---------- */
  const pages = {
    home() {
      const grid = $("#cards");
      games.forEach((g) => grid.append(gameCard(g)));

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
          <span><span class="tab__name">${esc(g.title)}</span><span class="tab__meta">${esc(g.genre)} · ${esc(p.pseudo)}</span></span>`;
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
          ${p ? `<a class="devchip glass" href="devs.html#${p.id}"><img src="${esc(p.avatar)}" alt="" width="32" height="32"><span>Créé par <b>${esc(p.pseudo)}</b></span></a>` : ""}
        </div>
        <div class="ghero__media"></div>`;
      const actions = $(".ghero__actions", hero);
      actions.append(playButton(g));
      const share = el("button", "btn glass", `${ICON.copy}Copier le lien`);
      share.type = "button";
      share.addEventListener("click", () => copyLink(location.href.split("#")[0]));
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
        $$("details", faq).forEach((d) => { if (d !== e.target) d.open = false; });
      }, true);
    },
  };

  /* ---------- démarrage ---------- */
  buildScene();
  buildNav();
  buildFooter();
  wireRandom();

  const bgSprites =
    page === "game" && gameBySlug(body.dataset.game)
      ? gameBySlug(body.dataset.game).sprites
      : players.flatMap((p) => p.sprites);
  wireParallax(buildSprites(bgSprites));
  wireLight();
  wireProgress();

  if (pages[page]) pages[page]();
  $$("[data-enter]").forEach((n, i) => n.style.setProperty("--i", i));

  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add("is-ready")));
})();
