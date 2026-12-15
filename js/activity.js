/*
 * GameBank : page « Activité », réservée aux hosts.
 * Lit /api/stats et dessine les chiffres : visites, visiteurs, jeux lancés, pages, provenance, heures, comptes.
 */
(() => {
  "use strict";
  const A = window.GBAccount;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = new Intl.NumberFormat("fr-FR");
  const fmt = (n) => nf.format(n || 0);
  const games = (window.SITE && window.SITE.games) || [];
  const GAME = Object.fromEntries(games.map((g) => [g.slug, g.title]));
  const PAGE = { "index.html": "Accueil", "jeux.html": "Jeux", "devs.html": "Devs", "aide.html": "Aide", "demandes.html": "Demandes", "activite.html": "Activité", "404.html": "Page introuvable" };
  const pageName = (p) => PAGE[p] || (p.startsWith("play/") ? `${GAME[p.split("/")[1]] || p.split("/")[1]} (partie)` : GAME[p.replace(".html", "")] || p);
  const dayLabel = (d, long) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 2) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `il y a ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? "hier" : `il y a ${d} jours`;
  };

  let days = 30, data = null, loading = false;

  /* ---------- accès ---------- */
  $("#act-login").addEventListener("click", () => A.openLogin("login"));
  function gate(u) {
    const ok = u && u.admin;
    $("#act").hidden = !ok;
    $("#act-locked").hidden = !!ok;
    $("#act-login").hidden = !!u;
    $("#act-locked-msg").textContent = u ? "Cette page est réservée aux hosts de GameBank." : "Connecte-toi avec un compte de l'équipe pour voir l'activité du site.";
    if (ok && !data) load();
  }
  A.onChange(gate);
  gate(A.user);

  $$(".act-range button").forEach((b) => b.addEventListener("click", () => {
    days = Number(b.dataset.days);
    $$(".act-range button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    load();
  }));
  $("#act-refresh").addEventListener("click", load);

  async function load() {
    if (loading) return;
    loading = true;
    $("#act").setAttribute("aria-busy", "true");
    try {
      data = await A.api("stats?days=" + days);
      render();
      $("#act-updated").textContent = "Mis à jour à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      $("#act-updated").textContent = e.message;
    } finally {
      loading = false;
      $("#act").removeAttribute("aria-busy");
    }
  }

  /* ---------- rendu ---------- */
  function render() {
    const d = data;
    const tiles = [
      ["En ce moment", d.live, d.live === 1 ? "visiteur sur le site" : "visiteurs sur le site", true],
      ["Pages vues", d.totals.views, `sur ${d.days} jours`],
      ["Visiteurs uniques", d.uniques, `sur ${d.days} jours`],
      ["Parties lancées", d.totals.plays, "clics sur « Jouer »"],
      ["Nouveaux comptes", d.newAccounts, `${fmt(d.accounts)} au total`],
      ["Demandes reçues", d.requests, `sur ${d.days} jours`],
    ];
    $("#act-tiles").innerHTML = tiles.map(([label, v, sub, live]) => `<div class="act-tile glass lit${live ? " is-live" : ""}">
      <span class="act-tile__label">${live ? '<i class="act-pulse" aria-hidden="true"></i>' : ""}${esc(label)}</span>
      <b class="act-tile__value">${fmt(v)}</b><span class="act-tile__sub">${esc(sub)}</span></div>`).join("");

    chart(d.series);
    $("#act-table").innerHTML = `<table><thead><tr><th scope="col">Jour</th><th scope="col">Pages vues</th><th scope="col">Visiteurs</th><th scope="col">Parties</th></tr></thead><tbody>${
      d.series.slice().reverse().map((s) => `<tr><th scope="row">${esc(dayLabel(s.day, true))}</th><td>${fmt(s.views)}</td><td>${fmt(s.visitors)}</td><td>${fmt(s.plays)}</td></tr>`).join("")}</tbody></table>`;

    bars("#act-pages", d.pages.map((x) => [pageName(x.key), x.value]), "Aucune visite sur la période.");
    bars("#act-games", d.games.map((x) => [GAME[x.key] || x.key, x.value]), "Aucun jeu lancé sur la période.");
    bars("#act-refs", d.refs.map((x) => [x.key, x.value]), "Pour l'instant, les visiteurs arrivent directement ou depuis le site lui-même.");
    const dev = d.devices || {};
    bars("#act-dev", [["Ordinateur", dev.desktop || 0], ["Mobile et tablette", dev.mobile || 0]].filter((x) => x[1] > 0), "Aucune visite sur la période.", true);
    hours(d.hours);
    seen(d.seen);
    catalog(d);
    onepixel(d.onepixel);
  }

  // liste classée : barres horizontales, une seule couleur (une seule série)
  function bars(sel, rows, empty, pct) {
    const box = $(sel);
    if (!rows.length) { box.innerHTML = `<p class="muted act-empty">${esc(empty)}</p>`; return; }
    const max = Math.max(...rows.map((r) => r[1]));
    const total = rows.reduce((a, r) => a + r[1], 0);
    box.innerHTML = `<ol class="act-bars">${rows.map(([name, v]) => `<li>
      <span class="act-bars__name">${esc(name)}</span>
      <span class="act-bars__val">${fmt(v)}${pct ? ` <small>${Math.round((v / total) * 100)} %</small>` : ""}</span>
      <span class="act-bars__track" aria-hidden="true"><span style="width:${Math.max(2, (v / max) * 100)}%"></span></span></li>`).join("")}</ol>`;
  }

  // jour par jour : barres (pages vues) + ligne (visiteurs), un seul axe
  function chart(series) {
    const box = $("#act-chart");
    const W = 960, H = 280, L = 44, R = 12, T = 14, B = 30;
    const n = series.length;
    const max = Math.max(4, ...series.map((s) => Math.max(s.views, s.visitors)));
    const step = niceStep(max / 4);
    const top = Math.ceil(max / step) * step;
    const x0 = (i) => L + (i * (W - L - R)) / n;
    const bw = (W - L - R) / n;
    const y = (v) => T + (H - T - B) * (1 - v / top);
    const gap = Math.min(6, bw * 0.3);
    let g = "";
    for (let v = 0; v <= top; v += step) {
      g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    }
    const every = n <= 7 ? 1 : n <= 30 ? 5 : 15;
    series.forEach((s, i) => {
      if ((n - 1 - i) % every === 0) g += `<text class="tick" x="${x0(i) + bw / 2}" y="${H - 8}" text-anchor="middle">${esc(dayLabel(s.day))}</text>`;
    });
    let barsSvg = "";
    series.forEach((s, i) => {
      if (!s.views) return;
      const x = x0(i) + gap / 2, w = Math.max(1, bw - gap), yy = y(s.views), h = y(0) - yy, r = Math.min(4, w / 2, h);
      barsSvg += `<path class="bar" d="M${x},${y(0)}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + w - r}Q${x + w},${yy} ${x + w},${yy + r}V${y(0)}Z"/>`;
    });
    const pts = series.map((s, i) => [x0(i) + bw / 2, y(s.visitors)]);
    const line = `<polyline class="line" points="${pts.map((p) => p.join(",")).join(" ")}"/>` +
      (n <= 31 ? pts.map((p) => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join("") : "");
    const hits = series.map((s, i) => `<rect class="hit" x="${x0(i)}" y="${T}" width="${bw}" height="${H - T - B}" data-i="${i}"/>`).join("");
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pages vues et visiteurs par jour sur ${n} jours">
      ${g}<line class="axis" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${barsSvg}${line}
      <line class="cross" id="act-cross" y1="${T}" y2="${y(0)}" x1="0" x2="0" hidden/>${hits}</svg>
      <div class="act-tip glass" id="act-tip" role="status" hidden></div>`;
    const tip = $("#act-tip"), cross = $("#act-cross");
    const show = (i) => {
      const s = series[i];
      const cx = x0(i) + bw / 2;
      cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.removeAttribute("hidden");
      tip.innerHTML = `<b>${esc(dayLabel(s.day, true))}</b>
        <span><i class="sw sw--views"></i>Pages vues <strong>${fmt(s.views)}</strong></span>
        <span><i class="sw sw--visitors"></i>Visiteurs <strong>${fmt(s.visitors)}</strong></span>
        <span class="muted">Parties lancées ${fmt(s.plays)}</span>`;
      tip.hidden = false;
      const pct = cx / W;
      tip.style.left = `${pct * 100}%`;
      tip.style.transform = `translateX(${pct > 0.7 ? "-100%" : pct < 0.2 ? "0" : "-50%"})`;
    };
    const hide = () => { tip.hidden = true; cross.setAttribute("hidden", ""); };
    $$(".hit", box).forEach((r) => {
      r.addEventListener("pointerenter", () => show(Number(r.dataset.i)));
      r.addEventListener("pointerdown", () => show(Number(r.dataset.i)));
    });
    $("svg", box).addEventListener("pointerleave", hide);
  }
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }

  // 24 colonnes, une par heure
  function hours(h) {
    const max = Math.max(1, ...h);
    const peak = h.indexOf(Math.max(...h));
    $("#act-hours").innerHTML = `<div class="act-hours__cols">${h.map((v, i) => `<div class="act-hours__col" tabindex="0" aria-label="${i} h : ${fmt(v)} pages vues">
        <span class="act-hours__tip">${i} h · ${fmt(v)}</span>
        <span class="act-hours__bar${i === peak && v ? " is-peak" : ""}" style="height:${v ? Math.max(3, (v / max) * 100) : 0}%"></span></div>`).join("")}</div>
      <div class="act-hours__axis" aria-hidden="true"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span></div>
      ${Math.max(...h) ? `<p class="muted">Le plus de monde vers <b>${peak} h</b>.</p>` : ""}`;
  }

  // une carte par jeu du catalogue, même sans partie (un nouveau jeu apparaît tout de suite)
  function catalog(d) {
    const plays = Object.fromEntries(d.games.map((x) => [x.key, x.value]));
    const views = Object.fromEntries(d.pages.map((x) => [x.key, x.value]));
    const spot = new Set(((window.SITE && window.SITE.spotlight) || []).map((x) => x.slug));
    const total = Math.max(1, d.totals.plays);
    const rows = games.map((g, i) => ({ g, i, p: plays[g.slug] || 0, v: views[`${g.slug}.html`] || 0 }))
      .sort((a, b) => b.p - a.p || b.v - a.v || b.i - a.i);
    const max = Math.max(1, ...rows.map((r) => r.p));
    $("#act-cat").innerHTML = rows.map(({ g, p, v }) => `<article class="act-game">
      <img src="${esc(g.poster || g.cover || "")}" alt="" loading="lazy" width="96" height="54">
      <div class="act-game__body">
        <b>${esc(g.title)}${spot.has(g.slug) ? ' <em class="act-tag">À l\'affiche</em>' : ""}</b>
        <small>${esc(g.genre || "")}</small>
        <span class="act-bars__track" aria-hidden="true"><span style="width:${p ? Math.max(2, (p / max) * 100) : 0}%"></span></span>
      </div>
      <div class="act-game__nums"><span><strong>${fmt(p)}</strong> parties${p ? ` · ${Math.round((p / total) * 100)} %` : ""}</span><span>${fmt(v)} visites de la fiche</span>
        <a href="${esc(g.url)}" target="_blank" rel="noopener">Ouvrir le jeu ↗</a></div>
    </article>`).join("") || `<p class="muted act-empty">Aucun jeu dans le catalogue.</p>`;
  }

  const OP_RAR = ["Commun", "Peu commun", "Rare", "Épique", "Légendaire", "Mythique", "Divin", "Transcendant", "Céleste", "Astral", "Cosmique", "Éternel", "Primordial", "Infini", "ONE", "Paradoxe", "Multivers", "Néant Absolu", "OMÉGA", "AU-DELÀ"];
  function onepixel(op) {
    const box = $("#act-op");
    if (!op) { box.innerHTML = `<p class="muted act-empty">Pas encore de données.</p>`; return; }
    box.innerHTML = `<div class="act-op__nums">
        <div><b>${fmt(op.players)}</b><span>joueurs au classement</span></div>
        <div><b>${fmt(op.saves)}</b><span>comptes avec une sauvegarde en ligne</span></div>
        <div><b>${fmt(op.community)}</b><span>pixels générés cette semaine (${esc(op.week)})</span></div>
      </div>
      ${op.top.length ? `<h3>Pixels les plus rares</h3><ol class="act-op__top">${op.top.map((t) => `<li><b>${esc(t.name)}</b> <span>${esc(OP_RAR[t.best] || "—")}${t.bestName ? ` · ${esc(t.bestName)}` : ""}</span></li>`).join("")}</ol>` : '<p class="muted">Personne au classement pour l\'instant.</p>'}`;
  }

  function seen(list) {
    const box = $("#act-seen");
    if (!list.length) { box.innerHTML = `<p class="muted act-empty">Aucun compte connecté pour l'instant.</p>`; return; }
    box.innerHTML = `<ul class="act-seen">${list.map((u) => `<li>
      <span class="act-seen__av" aria-hidden="true">${esc((u.name || u.email)[0].toUpperCase())}</span>
      <span class="act-seen__who"><b>${esc(u.name || u.email.split("@")[0])}</b>${u.host ? ' <em class="acct-host">Host</em>' : ""}<small>${esc(u.email)}</small></span>
      <time datetime="${new Date(u.at).toISOString()}">${esc(ago(u.at))}</time></li>`).join("")}</ul>`;
  }
})();
