(() => {
  "use strict";

  const { players } = window.SITE;
  const split = document.getElementById("split");
  const spritesLayer = document.getElementById("sprites");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- helpers ---------- */
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const initials = (name) =>
    name.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, " ").trim().split(/\s+|(?=[A-Z])/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  function avatar(p) {
    const wrap = el("div", "avatar");
    if (p.avatar) {
      const img = el("img");
      img.src = p.avatar;
      img.alt = `Photo de profil de ${p.pseudo}`;
      img.width = img.height = 96;
      wrap.append(img);
    } else {
      wrap.classList.add("avatar--mono");
      wrap.append(el("span", null, esc(initials(p.pseudo))));
      wrap.setAttribute("role", "img");
      wrap.setAttribute("aria-label", `Avatar de ${p.pseudo}`);
    }
    return wrap;
  }

  const playIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z"/></svg>';
  const arrowIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function gameCard(g, index, featured) {
    const card = el("article", "game" + (featured ? " game--featured" : ""));
    card.style.setProperty("--i", index);

    const shot = el("a", "game__shot");
    shot.href = g.url;
    shot.target = "_blank";
    shot.rel = "noopener";
    shot.setAttribute("aria-label", `Jouer à ${g.title}`);
    const img = el("img");
    img.src = g.gif;
    img.alt = `Extrait de gameplay de ${g.title}`;
    img.width = 560;
    img.height = 315;
    img.loading = index > 0 ? "lazy" : "eager";
    img.decoding = "async";
    shot.append(img, el("span", "game__badge", `<i></i>${esc(g.genre)}`));

    const body = el("div", "game__body");
    body.innerHTML = `
      <div class="game__head">
        <h3 class="game__title">${esc(g.title)}</h3>
        <span class="game__sub">${esc(g.subtitle)}</span>
      </div>
      <p class="game__desc">${esc(g.description)}</p>
      ${g.facts ? `<ul class="game__facts">${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      <a class="play" href="${esc(g.url)}" target="_blank" rel="noopener">
        <span class="play__icon">${playIcon}</span>
        <span class="play__label">Jouer</span>
        <span class="play__arrow">${arrowIcon}</span>
      </a>`;

    const frame = el("div", "game__frame");
    frame.append(shot);
    card.append(frame, body);
    return card;
  }

  function side(p, i) {
    const s = el("section", `side glass side--${i === 0 ? "left" : "right"}`);
    s.setAttribute("aria-labelledby", `${p.id}-name`);

    const top = el("div", "side__micro");
    top.innerHTML = `<span>${esc(p.label)}</span><span>${p.games.length} jeu${p.games.length > 1 ? "x" : ""}</span>`;

    const profile = el("div", "profile");
    const id = el("div", "profile__id");
    id.innerHTML = `<h2 class="profile__name" id="${p.id}-name">${esc(p.pseudo)}</h2>
      <span class="pill">${esc(p.role)}</span>`;
    profile.append(avatar(p), id);

    const list = el("div", "games");
    p.games.forEach((g, k) => list.append(gameCard(g, k, p.games.length === 1)));

    const bottom = el("div", "side__micro side__micro--bottom");
    bottom.innerHTML = `<span>${p.games.map((g) => esc(g.genre)).join(" · ")}</span><span>Jeux web · gratuits</span>`;

    s.append(top, profile, list, bottom);
    return s;
  }

  /* ---------- rendu ---------- */
  players.forEach((p, i) => {
    split.append(side(p, i));
    if (i === 0) {
      const d = el("div", "divider", '<span class="divider__line"></span><span class="divider__knot">×</span><span class="divider__line"></span>');
      d.setAttribute("aria-hidden", "true");
      split.append(d);
    }
  });

  /* ---------- sprites du fond ---------- */
  const sprites = [];
  players.forEach((p) =>
    p.sprites.forEach((s, k) => {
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
      spritesLayer.append(wrap);
      sprites.push({ node: wrap, depth: s.depth || 20 });
    })
  );

  /* ---------- parallaxe ---------- */
  if (!reduceMotion) {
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
    window.addEventListener("pointermove", (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    window.addEventListener("scroll", () => { if (!raf) requestAnimationFrame(render); }, { passive: true });

    /* reflet qui suit le pointeur sur les panneaux de verre */
    document.querySelectorAll(".side").forEach((panel) => {
      panel.addEventListener("pointermove", (e) => {
        const r = panel.getBoundingClientRect();
        panel.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        panel.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
    });
  }

  requestAnimationFrame(() => document.body.classList.add("is-ready"));
})();
