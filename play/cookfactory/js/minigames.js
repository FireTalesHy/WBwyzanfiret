/*
 * CookFactory — mini-jeux de cuisine (coup de main du chef).
 * Quatre gestes, un par famille de techniques :
 *   cut  : couper au bon moment (cru, sauté)
 *   flip : retourner dans la zone verte (grillé, rôti, flambé)
 *   fry  : tenir la température de l'huile (frit)
 *   stir : remuer et assaisonner en rythme (mijoté, vapeur)
 * Clic, toucher ou barre d'espace. Chaque partie dure quelques secondes.
 */
window.CFMini = (() => {
  "use strict";
  const Dish = window.CFDish;
  const TAU = Math.PI * 2;
  const W = 560, H = 300;
  const INFO = {
    cut: { title: "Couper", hint: "Clique (ou Espace) quand un trait passe sous le couteau." },
    flip: { title: "Retourner", hint: "Clique quand le curseur est dans la zone verte. Au centre, c'est parfait !" },
    fry: { title: "Frire", hint: "Maintiens le clic (ou Espace) pour chauffer l'huile. Garde l'aiguille dans la zone verte." },
    stir: { title: "Remuer", hint: "Clique quand l'anneau qui rétrécit touche le cercle doré." },
  };

  function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  const grade = (s) => (s >= 0.85 ? "Parfait !" : s >= 0.6 ? "Bien joué !" : s >= 0.35 ? "Pas mal" : "Raté…");

  function open(host, { kind, recipe, onDone, ease = 0 }) {
    const E = 1 + ease;   // carte « Mandoline de pro » : zones plus larges
    kind = INFO[kind] ? kind : "stir";
    const box = document.createElement("div");
    box.className = "mini";
    box.innerHTML = `<div class="mini__card" role="dialog" aria-label="Coup de main en cuisine">
      <div class="mini__head"><div><small>Coup de main · ${recipe.name ? recipe.name.replace(/[<>&]/g, "") : ""}</small><h3>${INFO[kind].title}</h3></div><div class="mini__score" aria-live="polite"></div></div>
      <canvas class="mini__cv" width="${W}" height="${H}"></canvas>
      <p class="mini__hint">${INFO[kind].hint}</p>
      <button class="btn btn--sm mini__skip">Laisser le cuisinier faire</button></div>`;
    host.append(box);
    const cv = box.querySelector("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext("2d");
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scoreEl = box.querySelector(".mini__score");

    // vignette du plat, dessinée une fois
    const icon = document.createElement("canvas");
    icon.width = icon.height = 120;
    Dish.draw(icon.getContext("2d"), recipe, 120, 0, { dpr: 1, still: true });
    const ingId = (recipe.legumes && recipe.legumes[0]) || (recipe.proteine !== "aucune" ? recipe.proteine : recipe.base);
    const ingCv = document.createElement("canvas");
    ingCv.width = ingCv.height = 96;
    Dish.drawIngredient(ingCv.getContext("2d"), ingId, 96, 0);

    const st = { t: 0, done: false, results: [], hold: false, flash: 0, msg: "", msgT: 0 };
    const G = {};
    // ---------- état propre à chaque geste ----------
    if (kind === "cut") { G.marks = Array.from({ length: 5 }, (_, i) => ({ x: 640 + i * 92 + Math.random() * 20, res: null })); G.speed = 150; G.chop = 0; }
    if (kind === "flip") { G.round = 0; G.zone = 0.3 + Math.random() * 0.4; G.ph = Math.random() * 3; G.freq = 1.6; G.air = 0; }
    if (kind === "fry") { G.v = 0.2; G.inZone = 0; G.dur = 6; G.lo = 0.655 - 0.105 * E; G.hi = 0.655 + 0.105 * E; }
    if (kind === "stir") { G.round = 0; G.r = 150; G.target = 58; G.speed = 95; G.spoon = 0; }

    const pop = (txt) => { st.msg = txt; st.msgT = 0.7; };
    function result(v) { st.results.push(v); st.flash = 0.25; pop(v >= 0.95 ? "Parfait !" : v >= 0.65 ? "Bien !" : v >= 0.3 ? "Juste" : "Raté"); const avg = st.results.reduce((a, b) => a + b, 0) / st.results.length; scoreEl.textContent = Math.round(avg * 100) + " %"; }

    function press() {
      if (st.done) return;
      if (kind === "cut") {
        G.chop = 0.18;
        let best = null, bd = 1e9;
        G.marks.forEach((m) => { if (m.res == null) { const d = Math.abs(m.x - 300); if (d < bd) { bd = d; best = m; } } });
        if (best && bd < 46 * E) { best.res = bd < 7 * E ? 1 : bd < 17 * E ? 0.7 : bd < 30 * E ? 0.35 : 0.08; result(best.res); }
        else pop("Trop tôt !");
      } else if (kind === "flip") {
        const c = (Math.sin(st.t * G.freq * TAU / 2 + G.ph) + 1) / 2;
        const d = Math.abs(c - G.zone);
        result(d < 0.035 * E ? 1 : d < 0.11 * E ? 0.7 : d < 0.18 * E ? 0.35 : 0.05);
        G.air = 0.6; G.round++; G.zone = 0.22 + Math.random() * 0.56; G.freq += 0.45;
      } else if (kind === "stir") {
        const d = Math.abs(G.r - G.target);
        result(d < 5 * E ? 1 : d < 12 * E ? 0.7 : d < 22 * E ? 0.35 : 0.05);
        G.round++; G.r = 150; G.speed += 22; G.target = 46 + Math.random() * 30;
      }
    }
    const down = (e) => { if (e) e.preventDefault(); if (kind === "fry") st.hold = true; else press(); };
    const up = () => { st.hold = false; };
    cv.addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    const key = (e) => {
      if (e.code !== "Space" && e.code !== "Enter") return;
      e.preventDefault(); e.stopPropagation();
      if (e.type === "keydown") { if (e.repeat) return; down(); } else up();
    };
    addEventListener("keydown", key, true);
    addEventListener("keyup", key, true);

    let raf = 0, last = performance.now();
    function finish(skipped) {
      if (st.done) return;
      st.done = true;
      const n = kind === "cut" ? 5 : kind === "flip" ? 3 : kind === "stir" ? 4 : 1;
      while (st.results.length < n && kind !== "fry") st.results.push(0);
      const score = skipped ? null : kind === "fry" ? Math.min(1, G.inZone / (G.dur * 0.78)) : st.results.reduce((a, b) => a + b, 0) / st.results.length;
      if (score != null) { scoreEl.textContent = Math.round(score * 100) + " %"; st.end = { score, t: 0 }; }
      setTimeout(() => { close(); onDone && onDone(score); }, skipped ? 0 : 1300);
    }
    function close() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", key, true);
      removeEventListener("keyup", key, true);
      removeEventListener("pointerup", up);
      box.remove();
    }
    box.querySelector(".mini__skip").addEventListener("click", () => finish(true));

    // ---------- décors ----------
    function bg() {
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#3a2418"); g.addColorStop(1, "#1a0f0a");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // carrelage
      x.globalAlpha = 0.08; x.strokeStyle = "#fff";
      for (let i = 0; i < W; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H * 0.42); x.stroke(); }
      for (let j = 0; j < H * 0.42; j += 28) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
      x.globalAlpha = 1;
      // plan de travail inox
      const s = x.createLinearGradient(0, H * 0.42, 0, H);
      s.addColorStop(0, "#c9d0d4"); s.addColorStop(0.05, "#8e979c"); s.addColorStop(1, "#4b5257");
      x.fillStyle = s; x.fillRect(0, H * 0.42, W, H);
      x.drawImage(icon, W - 96, 8, 84, 84);
    }
    function flame(cx, cy, w, t, k = 1) {
      for (let i = 0; i < 9; i++) {
        const fx = cx - w / 2 + (i + 0.5) * (w / 9);
        const h = (10 + Math.sin(t * 18 + i * 1.7) * 4) * k;
        const g = x.createLinearGradient(0, cy, 0, cy - h);
        g.addColorStop(0, "rgba(90,140,255,0.95)"); g.addColorStop(0.5, "rgba(255,160,40,0.9)"); g.addColorStop(1, "rgba(255,230,120,0)");
        x.fillStyle = g;
        x.beginPath(); x.moveTo(fx - 4, cy); x.quadraticCurveTo(fx, cy - h * 1.4, fx + 4, cy); x.fill();
      }
    }

    function drawCut(dt) {
      // planche
      x.save(); x.translate(0, 0);
      rr(x, 40, 150, 480, 110, 14); x.fillStyle = "#b07a44"; x.fill();
      rr(x, 40, 146, 480, 106, 14); const wg = x.createLinearGradient(0, 146, 0, 252); wg.addColorStop(0, "#d9a86a"); wg.addColorStop(1, "#b5824c"); x.fillStyle = wg; x.fill();
      x.strokeStyle = "rgba(120,70,30,0.25)"; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(50, 160 + i * 13); x.bezierCurveTo(200, 156 + i * 13, 360, 168 + i * 13, 510, 160 + i * 13); x.stroke(); }
      x.restore();
      G.marks.forEach((m) => { m.x -= G.speed * dt; if (m.res == null && m.x < 300 - 46) { m.res = 0; result(0); } });
      G.speed += dt * 14;
      // aliment : une rangée de morceaux
      x.save(); rr(x, 40, 146, 480, 106, 14); x.clip();
      const first = G.marks[0].x - 80, lastX = G.marks[G.marks.length - 1].x + 80;
      for (let px = first; px < lastX; px += 46) x.drawImage(ingCv, px - 30, 160, 76, 76);
      G.marks.forEach((m) => {
        x.strokeStyle = m.res == null ? "rgba(255,255,255,0.9)" : m.res >= 0.65 ? "rgba(90,220,120,0.95)" : m.res > 0.2 ? "rgba(255,200,60,0.95)" : "rgba(255,80,80,0.9)";
        x.lineWidth = 3; x.setLineDash([6, 5]);
        x.beginPath(); x.moveTo(m.x, 152); x.lineTo(m.x, 246); x.stroke();
        x.setLineDash([]);
      });
      x.restore();
      // couteau
      G.chop = Math.max(0, G.chop - dt);
      const ky = 40 + (G.chop > 0 ? 70 * Math.sin((G.chop / 0.18) * Math.PI) : 0);
      x.save(); x.translate(300, ky);
      x.fillStyle = "rgba(0,0,0,0.3)"; x.fillRect(-2, 140 - ky + 40, 6, 4);
      const bl = x.createLinearGradient(-26, 0, 26, 0); bl.addColorStop(0, "#9aa4aa"); bl.addColorStop(0.5, "#f4f7f8"); bl.addColorStop(1, "#8b949a");
      x.fillStyle = bl; x.beginPath(); x.moveTo(-4, 0); x.lineTo(6, 0); x.lineTo(6, 104); x.lineTo(-4, 92); x.closePath(); x.fill();
      x.fillStyle = "#3a2216"; rr(x, -7, -52, 16, 54, 5); x.fill();
      x.fillStyle = "#c9a24a"; x.fillRect(-7, -6, 16, 4);
      x.restore();
      if (G.marks.every((m) => m.res != null)) finish();
    }

    function drawFlip(dt) {
      // fourneau et poêle
      x.fillStyle = "#2b2f33"; rr(x, 150, 200, 260, 40, 8); x.fill();
      flame(280, 205, 150, st.t, 1.1);
      G.air = Math.max(0, G.air - dt);
      const lift = G.air > 0 ? Math.sin((G.air / 0.6) * Math.PI) * 70 : 0;
      x.save(); x.translate(280, 176);
      x.fillStyle = "#1c1e21"; x.beginPath(); x.ellipse(0, 6, 112, 26, 0, 0, TAU); x.fill();
      x.fillStyle = "#33373b"; x.beginPath(); x.ellipse(0, 0, 104, 22, 0, 0, TAU); x.fill();
      x.fillStyle = "#1c1e21"; rr(x, 100, -6, 110, 14, 7); x.fill();
      x.save(); x.translate(0, -lift - 8); x.rotate(G.air > 0 ? (1 - G.air / 0.6) * TAU : 0); x.drawImage(ingCv, -40, -40, 80, 80); x.restore();
      x.restore();
      // jauge
      const gx = 60, gy = 262, gw = 440;
      rr(x, gx, gy, gw, 18, 9); x.fillStyle = "#1a1210"; x.fill();
      const zx = gx + G.zone * gw;
      x.fillStyle = "rgba(90,200,110,0.85)"; x.fillRect(zx - 0.11 * E * gw, gy + 2, 0.22 * E * gw, 14);
      x.fillStyle = "#ffd75a"; x.fillRect(zx - 0.035 * E * gw, gy + 2, 0.07 * E * gw, 14);
      const c = (Math.sin(st.t * G.freq * TAU / 2 + G.ph) + 1) / 2;
      x.fillStyle = "#fff"; x.beginPath(); x.moveTo(gx + c * gw, gy - 4); x.lineTo(gx + c * gw - 7, gy - 14); x.lineTo(gx + c * gw + 7, gy - 14); x.fill();
      x.fillRect(gx + c * gw - 1.5, gy, 3, 18);
      x.fillStyle = "#f6ecd6"; x.font = "700 14px Nunito, sans-serif"; x.fillText(`Retournement ${Math.min(3, G.round + 1)} / 3`, 20, 26);
      if (G.round >= 3 && G.air <= 0) finish();
    }

    function drawFry(dt) {
      if (st.t < G.dur) G.v += (st.hold ? 0.62 : -0.42) * dt;
      G.v = Math.max(0, Math.min(1, G.v));
      if (G.v >= G.lo && G.v <= G.hi && st.t < G.dur) G.inZone += dt;
      // friteuse
      x.fillStyle = "#5b6166"; rr(x, 120, 120, 280, 140, 12); x.fill();
      const oil = x.createLinearGradient(0, 130, 0, 250);
      oil.addColorStop(0, `rgb(${200 + G.v * 40},${150 + G.v * 20},40)`); oil.addColorStop(1, "#8a5a10");
      x.fillStyle = oil; rr(x, 132, 132, 256, 116, 8); x.fill();
      for (let i = 0; i < 26 * G.v + 3; i++) {
        const bx = 140 + ((i * 53 + st.t * 60 * (0.5 + G.v)) % 240), by = 240 - ((st.t * 90 * (0.3 + G.v) + i * 37) % 104);
        x.fillStyle = "rgba(255,245,200,0.55)"; x.beginPath(); x.arc(bx, by, 2 + (i % 3), 0, TAU); x.fill();
      }
      x.drawImage(ingCv, 220, 140, 80, 80);
      // panier
      x.strokeStyle = "#c9d0d4"; x.lineWidth = 2;
      for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(160 + i * 26, 150); x.lineTo(160 + i * 26, 236); x.stroke(); }
      x.beginPath(); x.moveTo(250, 150); x.lineTo(250, 92); x.lineTo(330, 92); x.stroke();
      // thermomètre
      const tx = 450, ty = 40, th = 210;
      rr(x, tx, ty, 30, th, 15); x.fillStyle = "#1a1210"; x.fill();
      x.fillStyle = "rgba(90,200,110,0.85)"; x.fillRect(tx + 4, ty + th - G.hi * th, 22, (G.hi - G.lo) * th);
      const tg = x.createLinearGradient(0, ty + th, 0, ty); tg.addColorStop(0, "#ffcf4a"); tg.addColorStop(1, "#ff3b30");
      x.fillStyle = tg; rr(x, tx + 9, ty + th - G.v * th, 12, G.v * th, 6); x.fill();
      x.fillStyle = "#fff"; x.fillRect(tx - 6, ty + th - G.v * th - 1.5, 42, 3);
      // minuteur
      const left = Math.max(0, G.dur - st.t);
      x.fillStyle = "#f6ecd6"; x.font = "700 14px Nunito, sans-serif"; x.fillText(`Temps : ${left.toFixed(1)} s`, 20, 26);
      x.fillText(`Dans la zone : ${G.inZone.toFixed(1)} s`, 20, 46);
      scoreEl.textContent = Math.round(Math.min(1, G.inZone / (G.dur * 0.78)) * 100) + " %";
      if (st.t >= G.dur) finish();
    }

    function drawStir(dt) {
      // casserole vue de dessus
      x.save(); x.translate(280, 168);
      x.fillStyle = "#1c1e21"; x.beginPath(); x.arc(0, 0, 112, 0, TAU); x.fill();
      x.fillStyle = "#41464b"; x.beginPath(); x.arc(0, 0, 104, 0, TAU); x.fill();
      const sauce = x.createRadialGradient(-20, -20, 10, 0, 0, 96);
      sauce.addColorStop(0, "#e07a3a"); sauce.addColorStop(1, "#9a3a16");
      x.fillStyle = sauce; x.beginPath(); x.arc(0, 0, 96, 0, TAU); x.fill();
      x.globalAlpha = 0.35; x.strokeStyle = "#ffd2a0"; x.lineWidth = 2;
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, 0, 30 + i * 22, st.t * 2 + i, st.t * 2 + i + 2.2); x.stroke(); }
      x.globalAlpha = 1;
      // cible et anneau
      x.strokeStyle = "#ffd75a"; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, G.target, 0, TAU); x.stroke();
      if (G.round < 4) {
        G.r -= G.speed * dt;
        if (G.r < 10) { result(0); G.round++; G.r = 150; G.speed += 22; G.target = 46 + Math.random() * 30; }
        x.strokeStyle = "rgba(255,255,255,0.9)"; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, Math.max(4, G.r), 0, TAU); x.stroke();
      }
      // cuillère
      G.spoon += dt * 3;
      x.rotate(G.spoon); x.fillStyle = "#c58a4a"; rr(x, 20, -5, 120, 10, 5); x.fill(); x.beginPath(); x.ellipse(24, 0, 16, 11, 0, 0, TAU); x.fill();
      x.restore();
      x.fillStyle = "#f6ecd6"; x.font = "700 14px Nunito, sans-serif"; x.fillText(`Tour ${Math.min(4, G.round + 1)} / 4`, 20, 26);
      if (G.round >= 4) finish();
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      st.t += dt;
      bg();
      if (kind === "cut") drawCut(dt);
      else if (kind === "flip") drawFlip(dt);
      else if (kind === "fry") drawFry(dt);
      else drawStir(dt);
      // vapeur générale
      for (let i = 0; i < 6; i++) { const sx = 160 + i * 50 + Math.sin(st.t + i) * 8, sy = 120 - ((st.t * 30 + i * 23) % 80); x.fillStyle = `rgba(255,255,255,${0.06 + 0.04 * Math.sin(i + st.t)})`; x.beginPath(); x.arc(sx, sy, 14, 0, TAU); x.fill(); }
      if (st.flash > 0) { st.flash -= dt; x.fillStyle = `rgba(255,240,190,${st.flash * 0.6})`; x.fillRect(0, 0, W, H); }
      if (st.msgT > 0) {
        st.msgT -= dt;
        x.save(); x.globalAlpha = Math.min(1, st.msgT * 3); x.font = "italic 800 34px Fraunces, Georgia, serif"; x.textAlign = "center";
        x.fillStyle = "#000"; x.fillText(st.msg, W / 2 + 2, 92 + 2 - (0.7 - st.msgT) * 30); x.fillStyle = "#ffe08a"; x.fillText(st.msg, W / 2, 92 - (0.7 - st.msgT) * 30); x.restore();
      }
      if (st.end) {
        st.end.t += dt;
        x.fillStyle = `rgba(20,10,6,${Math.min(0.78, st.end.t * 2)})`; x.fillRect(0, 0, W, H);
        x.textAlign = "center"; x.fillStyle = "#ffe08a"; x.font = "italic 800 52px Fraunces, Georgia, serif";
        x.fillText(grade(st.end.score), W / 2, H / 2 - 4);
        x.fillStyle = "#f6ecd6"; x.font = "700 18px Nunito, sans-serif";
        const b = Math.round(st.end.score * 18 - (st.end.score < 0.3 ? 5 : 0));
        x.fillText(`Qualité du plat ${b >= 0 ? "+" : ""}${b} · cuisson accélérée`, W / 2, H / 2 + 34);
        x.textAlign = "left";
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    cv.focus && cv.focus();
    return { close };
  }
  return { open, INFO };
})();
