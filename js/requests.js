/*
 * GameBank : page « Demandes ».
 * Tout le monde peut envoyer une demande. Un joueur connecté suit les siennes.
 * Les hosts (adresses de l'équipe, comptes créés avec le code host) voient et traitent toutes les demandes.
 */
(() => {
  "use strict";
  const A = window.GBAccount;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const games = (window.SITE && window.SITE.games) || [];
  const GAME_NAME = Object.fromEntries([...games.map((g) => [g.slug, g.title]), ["site", "Le site GameBank"], ["autre", "Autre"]]);
  const TYPE = { idee: "Idée", bug: "Bug", question: "Question", autre: "Autre" };
  const STATUS = { nouvelle: "Nouvelle", en_cours: "En cours", faite: "Faite", refusee: "Refusée" };
  const date = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  /* ---------- formulaire ---------- */
  const form = $("#req-form");
  const sel = $("#req-game");
  sel.innerHTML = `<option value="">Choisis…</option>${games.map((g) => `<option value="${esc(g.slug)}">${esc(g.title)}</option>`).join("")}<option value="site">Le site GameBank</option><option value="autre">Autre</option>`;
  const pre = new URLSearchParams(location.search).get("jeu");
  if (pre && GAME_NAME[pre]) sel.value = pre;
  const msg = $("#req-message"), count = $("#req-count");
  const upd = () => { count.textContent = `${msg.value.length} / 2000`; };
  msg.addEventListener("input", upd); upd();
  const status = $("#req-status");
  const say = (text, ok) => { status.textContent = text; status.className = "req-status " + (ok ? "is-ok" : "is-err"); status.hidden = !text; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    say("");
    const d = Object.fromEntries(new FormData(form));
    if (!d.game) return say("Choisis le jeu concerné.");
    if (!d.type) return say("Choisis le type de demande.");
    if ((d.title || "").trim().length < 3) return say("Donne un titre à ta demande.");
    if ((d.message || "").trim().length < 10) return say("Décris ta demande en quelques mots (10 caractères au moins).");
    const btn = $("button[type=submit]", form);
    btn.disabled = true;
    try {
      await A.api("requests", { method: "POST", body: d });
      form.reset(); upd();
      say(A.user ? "Merci ! Ta demande est envoyée. Tu peux la suivre juste en dessous." : "Merci ! Ta demande est envoyée. Connecte-toi la prochaine fois pour suivre nos réponses.", true);
      if (A.user) loadMine();
    } catch (ex) { say(ex.message); }
    finally { btn.disabled = false; }
  });

  /* ---------- affichage selon la connexion ---------- */
  function render() {
    const u = A.user;
    if (render.prev !== (u && u.email)) { say(""); render.prev = u && u.email; }
    $("#req-contact-wrap").hidden = !!u;
    $("#req-who").innerHTML = u ? `Envoyée au nom de <b>${esc(u.name)}</b> (${esc(u.email)}).` : `Tu n'es pas connecté·e : ta demande sera anonyme, sauf si tu laisses ton e-mail. <button type="button" class="linkbtn" data-login>Se connecter</button> pour suivre nos réponses.`;
    const lb = $("[data-login]", $("#req-who"));
    if (lb) lb.addEventListener("click", () => A.openLogin());
    $("#mine").hidden = !u || u.admin;
    $("#host").hidden = !(u && u.admin);
    if (u && u.admin) loadAll(); else if (u) loadMine();
  }
  A.onChange(render);

  /* ---------- mes demandes ---------- */
  async function loadMine() {
    const box = $("#mine-list");
    box.innerHTML = `<p class="muted">Chargement…</p>`;
    try {
      const d = await A.api("requests?scope=mine");
      if (!d.requests.length) { box.innerHTML = `<p class="muted">Tu n'as pas encore envoyé de demande.</p>`; return; }
      box.innerHTML = d.requests.map((r) => `<article class="req glass">
        <header><span class="tag">${esc(GAME_NAME[r.game] || r.game)}</span><span class="tag tag--type">${esc(TYPE[r.type])}</span><span class="rq-badge s-${r.status}">${esc(STATUS[r.status])}</span></header>
        <h3>${esc(r.title)}</h3><p class="req__msg">${esc(r.message)}</p>
        ${r.reply ? `<div class="req__reply"><b>Réponse de l'équipe</b><p>${esc(r.reply)}</p></div>` : ""}
        <footer>Envoyée le ${date(r.created)}</footer></article>`).join("");
    } catch (ex) { box.innerHTML = `<p class="req-status is-err">${esc(ex.message)}</p>`; }
  }

  /* ---------- espace des hosts ---------- */
  let all = [];
  const F = { status: "actives", game: "", q: "" };
  async function loadAll() {
    const box = $("#host-list");
    box.innerHTML = `<p class="muted">Chargement…</p>`;
    try { all = (await A.api("requests")).requests; drawAll(); }
    catch (ex) { box.innerHTML = `<p class="req-status is-err">${esc(ex.message)}</p>`; }
  }
  $("#f-game").innerHTML = `<option value="">Tous les jeux</option>${Object.entries(GAME_NAME).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("")}`;
  $("#f-status").addEventListener("change", (e) => { F.status = e.target.value; drawAll(); });
  $("#f-game").addEventListener("change", (e) => { F.game = e.target.value; drawAll(); });
  $("#f-q").addEventListener("input", (e) => { F.q = e.target.value.toLowerCase(); drawAll(); });
  $("#f-refresh").addEventListener("click", loadAll);

  function drawAll() {
    const counts = { nouvelle: 0, en_cours: 0, faite: 0, refusee: 0 };
    all.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
    $("#host-counts").innerHTML = Object.entries(counts).map(([k, n]) => `<span class="rq-badge s-${k}">${STATUS[k]} · ${n}</span>`).join("");
    const list = all.filter((r) =>
      (F.status === "toutes" || (F.status === "actives" ? ["nouvelle", "en_cours"].includes(r.status) : r.status === F.status)) &&
      (!F.game || r.game === F.game) &&
      (!F.q || `${r.title} ${r.message} ${r.contact || ""} ${r.author?.name || ""}`.toLowerCase().includes(F.q)));
    const box = $("#host-list");
    if (!list.length) { box.innerHTML = `<p class="muted">Aucune demande avec ces filtres.</p>`; return; }
    box.innerHTML = list.map((r) => `<article class="req glass" data-id="${esc(r.id)}">
      <header><span class="tag">${esc(GAME_NAME[r.game] || r.game)}</span><span class="tag tag--type">${esc(TYPE[r.type])}</span><span class="rq-badge s-${r.status}">${esc(STATUS[r.status])}</span></header>
      <h3>${esc(r.title)}</h3><p class="req__msg">${esc(r.message)}</p>
      <p class="req__from">${r.author ? `De <b>${esc(r.author.name)}</b> · ${esc(r.author.email)}` : r.contact ? `Anonyme · contact : <a href="mailto:${esc(r.contact)}">${esc(r.contact)}</a>` : "Anonyme, sans contact"} · ${date(r.created)}${r.handledBy ? ` · traité par ${esc(r.handledBy)}` : ""}</p>
      <div class="req__edit">
        <label>Statut<select data-f="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === r.status ? " selected" : ""}>${v}</option>`).join("")}</select></label>
        <label class="wide">Réponse au joueur <small>(visible par lui s'il est connecté)</small><textarea data-f="reply" rows="2" maxlength="1000">${esc(r.reply)}</textarea></label>
        <label class="wide">Note interne <small>(visible seulement par les hosts)</small><textarea data-f="note" rows="2" maxlength="1000">${esc(r.note)}</textarea></label>
        <div class="req__actions"><button class="btn btn--ink" type="button" data-save>Enregistrer</button><button class="btn glass" type="button" data-del>Supprimer</button></div>
      </div></article>`).join("");
    $$("[data-save]", box).forEach((b) => b.addEventListener("click", () => save(b.closest(".req"))));
    $$("[data-del]", box).forEach((b) => b.addEventListener("click", () => del(b)));
  }
  async function save(card) {
    const id = card.dataset.id;
    const body = { id };
    $$("[data-f]", card).forEach((f) => { body[f.dataset.f] = f.value; });
    const btn = $("[data-save]", card);
    btn.disabled = true;
    try { const d = await A.api("requests", { method: "PATCH", body }); all = all.map((r) => (r.id === id ? d.request : r)); A.toast("Demande mise à jour."); drawAll(); }
    catch (ex) { A.toast(ex.message); btn.disabled = false; }
  }
  async function del(btn) {
    // deux clics pour supprimer, sans boîte de dialogue
    if (!btn.dataset.armed) { btn.dataset.armed = "1"; btn.textContent = "Confirmer la suppression"; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = "Supprimer"; } }, 4000); return; }
    const id = btn.closest(".req").dataset.id;
    try { await A.api("requests", { method: "DELETE", body: { id } }); all = all.filter((r) => r.id !== id); A.toast("Demande supprimée."); drawAll(); }
    catch (ex) { A.toast(ex.message); }
  }

  render();
})();
