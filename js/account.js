/*
 * GameBank : comptes joueurs (e-mail + mot de passe).
 * Ajoute un bouton « Connexion » dans la barre du haut et une fenêtre de connexion.
 * Le serveur est sur Vercel (/api). Depuis GitHub Pages, on l'appelle à son adresse Vercel.
 */
(() => {
  "use strict";
  // Adresse du site sur Vercel (là où tournent les fonctions /api). À ajuster si le projet a un autre nom.
  const VERCEL_URL = "https://gamebank-gamma.vercel.app";
  const API = /\.github\.io$/.test(location.hostname) || location.protocol === "file:" ? VERCEL_URL : "";
  const KEY = "gb-session";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let token = null, user = null, config = null;
  const listeners = new Set();
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.token) { token = s.token; user = s.user; } } catch { /* stockage indisponible */ }
  function store() { try { if (token) localStorage.setItem(KEY, JSON.stringify({ token, user })); else localStorage.removeItem(KEY); } catch { /* rien */ } }
  function changed() { store(); renderButton(); listeners.forEach((fn) => fn(user)); }

  async function api(path, opts = {}) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    let r;
    try { r = await fetch(API + "/api/" + path, { method: opts.method || "GET", headers, body: opts.body ? JSON.stringify(opts.body) : undefined }); }
    catch { throw new Error("Impossible de joindre le serveur de GameBank. Vérifie ta connexion."); }
    let data = {};
    try { data = await r.json(); } catch { /* réponse vide */ }
    if (r.status === 401 && token && path.startsWith("requests")) { token = null; user = null; changed(); }
    if (!r.ok) throw new Error(data.error || "Le serveur n'a pas pu traiter la demande.");
    return data;
  }
  async function getConfig() { if (!config) config = await api("config").catch(() => ({})); return config; }

  async function refresh() {
    if (!token) return;
    try { const d = await api("auth"); if (d.user) { user = d.user; } else { token = null; user = null; } changed(); }
    catch { /* hors ligne : on garde la session locale */ }
  }
  function setSession(d) { token = d.token; user = d.user; changed(); }
  function logout() { token = null; user = null; changed(); }

  /* ---------- bouton dans la barre du haut ---------- */
  function renderButton() {
    const host = $(".nav__actions");
    if (!host) return;
    let b = $("[data-account]", host);
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "btn glass btn--account";
      b.setAttribute("data-account", "");
      b.addEventListener("click", () => (user ? openMenu(b) : openLogin()));
      host.insertBefore(b, host.firstChild);
    }
    if (user) {
      const ini = (user.name || user.email).trim().charAt(0).toUpperCase();
      b.innerHTML = `<span class="acct-avatar${user.admin ? " is-host" : ""}" aria-hidden="true">${esc(ini)}</span><span class="acct-name">${esc(user.name || user.email)}</span>`;
      b.setAttribute("aria-label", `Mon compte : ${user.name || user.email}${user.admin ? " (host)" : ""}`);
    } else {
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span class="acct-name">Connexion</span>`;
      b.setAttribute("aria-label", "Se connecter");
    }
  }
  function openMenu(anchor) {
    closeMenu();
    const m = document.createElement("div");
    m.className = "acct-menu glass";
    m.setAttribute("role", "menu");
    m.innerHTML = `<p class="acct-menu__who"><b>${esc(user.name)}</b><span>${esc(user.email)}</span>${user.admin ? '<em class="acct-host">Host</em>' : ""}</p>
      <a role="menuitem" href="demandes.html">${user.admin ? "Demandes des joueurs" : "Mes demandes"}</a>
      ${user.admin ? '<a role="menuitem" href="activite.html">Activité du site</a>' : ""}
      <button role="menuitem" type="button" data-logout>Se déconnecter</button>`;
    document.body.append(m);
    const r = anchor.getBoundingClientRect();
    m.style.top = r.bottom + 8 + "px";
    m.style.right = Math.max(8, innerWidth - r.right) + "px";
    $("[data-logout]", m).addEventListener("click", () => { logout(); closeMenu(); });
    setTimeout(() => document.addEventListener("pointerdown", outside), 0);
    $("a, button", m).focus();
  }
  function outside(e) { const m = $(".acct-menu"); if (m && !m.contains(e.target) && !e.target.closest("[data-account]")) closeMenu(); }
  function closeMenu() { const m = $(".acct-menu"); if (m) m.remove(); document.removeEventListener("pointerdown", outside); }

  /* ---------- fenêtre de connexion ---------- */
  let lastFocus = null;
  function openLogin(mode = "login") {
    closeLogin();
    lastFocus = document.activeElement;
    const w = document.createElement("div");
    w.className = "acct-modal";
    w.innerHTML = `<div class="acct-box glass" role="dialog" aria-modal="true" aria-labelledby="acct-title">
      <button class="acct-close" type="button" aria-label="Fermer">×</button>
      <h2 id="acct-title">${mode === "login" ? "Connexion" : "Créer un compte"}</h2>
      <p class="acct-lead">Ton compte te permet de suivre tes demandes et de voir nos réponses.</p>
      <form class="acct-form" novalidate>
        ${mode === "register" ? `<label>Pseudo<input name="name" autocomplete="nickname" maxlength="40" required></label>` : ""}
        <label>E-mail<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
        <label>Mot de passe<input name="password" type="password" autocomplete="${mode === "login" ? "current-password" : "new-password"}" minlength="8" maxlength="128" required>${mode === "register" ? "<small>8 caractères au moins.</small>" : ""}</label>
        ${mode === "register" ? `<button class="acct-team" type="button" aria-expanded="false">Tu fais partie de l'équipe ?</button>
        <label class="acct-hostcode" hidden>Code host<input name="hostCode" type="password" autocomplete="off" maxlength="120"><small>Donné par l'équipe GameBank. Laisse vide si tu es joueur.</small></label>` : ""}
        <p class="acct-error" role="alert" hidden></p>
        <button class="btn btn--ink" type="submit">${mode === "login" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      <p class="acct-switch">${mode === "login" ? 'Pas encore de compte ? <button type="button" data-mode="register">Créer un compte</button>' : 'Déjà un compte ? <button type="button" data-mode="login">Se connecter</button>'}</p>
    </div>`;
    document.body.append(w);
    document.body.classList.add("has-modal");
    const err = $(".acct-error", w);
    const showErr = (m) => { err.textContent = m; err.hidden = !m; };
    $(".acct-close", w).addEventListener("click", closeLogin);
    w.addEventListener("pointerdown", (e) => { if (e.target === w) closeLogin(); });
    w.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLogin(); trapFocus(e, w); });
    $("[data-mode]", w).addEventListener("click", (e) => openLogin(e.target.dataset.mode));
    const team = $(".acct-team", w);
    if (team) team.addEventListener("click", () => { const l = $(".acct-hostcode", w); l.hidden = !l.hidden; team.setAttribute("aria-expanded", String(!l.hidden)); if (!l.hidden) $("input", l).focus(); });
    $(".acct-form", w).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const btn = $("button[type=submit]", f);
      showErr("");
      const data = Object.fromEntries(new FormData(f));
      if (!data.email || !data.password) { showErr("Remplis ton e-mail et ton mot de passe."); return; }
      btn.disabled = true;
      try { setSession(await api("auth", { method: "POST", body: { action: mode, ...data } })); closeLogin(); toast(`Bienvenue, ${user.name} !`); }
      catch (ex) { showErr(ex.message); }
      finally { btn.disabled = false; }
    });
    setTimeout(() => $("input", w)?.focus(), 30);
  }
  function closeLogin() { const w = $(".acct-modal"); if (w) { w.remove(); document.body.classList.remove("has-modal"); if (lastFocus) lastFocus.focus(); } }
  function trapFocus(e, root) {
    if (e.key !== "Tab") return;
    const f = [...root.querySelectorAll("button, input, a, iframe")].filter((n) => !n.disabled && n.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  function toast(msg) {
    const t = document.createElement("div");
    t.className = "acct-toast glass";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.append(t);
    setTimeout(() => t.remove(), 3200);
  }

  window.GBAccount = {
    api, get user() { return user; }, get token() { return token; },
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    openLogin, logout, toast, getConfig,
  };
  /* ---------- activité du site (anonyme) ----------
     Un identifiant tiré au hasard, gardé dans ce navigateur : ni nom, ni e-mail, ni adresse IP.
     Rien n'est envoyé si le navigateur demande de ne pas être suivi. */
  function visitorId() {
    try {
      let v = localStorage.getItem("gb-vid");
      if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(""); localStorage.setItem("gb-vid", v); }
      return v;
    } catch { return ""; }
  }
  function beacon(data) {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || location.protocol === "file:") return;
    const v = visitorId();
    if (!v) return;
    const payload = JSON.stringify({ ...data, v });
    const url = API + "/api/stats";
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([payload], { type: "text/plain" }))) return;
    } catch { /* on tente fetch */ }
    fetch(url, { method: "POST", body: payload, headers: { "Content-Type": "text/plain" }, keepalive: true, mode: "no-cors" }).catch(() => {});
  }
  function trackView() {
    let ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch { /* rien */ }
    beacon({ t: "view", p: location.pathname, r: ref, m: matchMedia("(pointer: coarse)").matches ? 1 : 0 });
  }
  // un clic sur « Jouer » vers un jeu compte comme une partie lancée
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || !window.SITE || !Array.isArray(window.SITE.games)) return;
    const href = a.href;
    const g = window.SITE.games.find((x) => x.url && href.startsWith(new URL(x.url, location.href).href));
    if (g) beacon({ t: "play", g: g.slug || g.id });
  }, true);

  // la barre de navigation est construite par main.js : on attend qu'elle existe
  const ready = () => { renderButton(); refresh(); trackView(); };
  if ($(".nav__actions")) ready(); else document.addEventListener("DOMContentLoaded", ready);
})();
