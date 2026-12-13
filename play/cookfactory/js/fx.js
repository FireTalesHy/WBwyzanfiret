/*
 * CookFactory — effets spéciaux plein écran (motion design).
 * Une toile transparente posée au-dessus de tout le jeu : particules, rayons
 * divins, faisceaux, vent, flash, tremblement, givre et chaleur.
 * Coordonnées en pixels CSS de la fenêtre.
 */
window.CFFX = (() => {
  "use strict";
  const TAU = Math.PI * 2;
  const reduce = matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "fx-layer";
  cv.setAttribute("aria-hidden", "true");
  const x = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, running = false, last = 0;
  const P = [];          // particules
  const E = [];          // effets longs (rayons, faisceaux, givre…)
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
  }
  addEventListener("resize", size);
  function mount() { if (!cv.isConnected) { document.body.append(cv); size(); } }
  const R = (a, b) => a + Math.random() * (b - a);
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

  function start() { mount(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function add(p) { if (reduce && P.length > 40) return; P.push(p); start(); }

  /* ---------- particules ---------- */
  function burst(px, py, o = {}) {
    const n = Math.round((o.n || 30) * (reduce ? 0.3 : 1));
    for (let i = 0; i < n; i++) {
      const a = o.dir != null ? o.dir + R(-(o.spread || 0.6), o.spread || 0.6) : R(0, TAU);
      const sp = R(o.speed ? o.speed * 0.4 : 80, o.speed || 360);
      add({
        x: px + R(-(o.jitter || 0), o.jitter || 0), y: py + R(-(o.jitter || 0), o.jitter || 0),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
        life: 0, max: R(0.6, o.life || 1.4), size: R(o.min || 2, o.max || 5),
        color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color || "#ffd84a",
        kind: o.kind || "spark", rot: R(0, TAU), vr: R(-8, 8), g: o.gravity ?? 0, drag: o.drag ?? 2.2,
      });
    }
  }
  const coins = (px, py, n = 24) => burst(px, py, { n, kind: "coin", speed: 420, dir: -Math.PI / 2, spread: 1.0, gravity: 900, drag: 0.6, life: 1.6, min: 6, max: 9, color: "#ffd84a" });
  const confetti = (px, py, n = 50) => burst(px, py, { n, kind: "confetti", speed: 520, dir: -Math.PI / 2, spread: 1.2, gravity: 520, drag: 1.4, life: 2.2, min: 5, max: 9, color: ["#ffd84a", "#ff6b8a", "#6fb8ff", "#8fe3a8", "#ffffff", "#c98aff"] });
  const hearts = (px, py, n = 14) => burst(px, py, { n, kind: "heart", speed: 160, dir: -Math.PI / 2, spread: 0.9, gravity: -40, drag: 1.2, life: 1.8, min: 7, max: 11, color: ["#ff6b8a", "#ff9ab0", "#e0395b"] });
  const stars = (px, py, n = 16, color = "#fff6b0") => burst(px, py, { n, kind: "star", speed: 300, life: 1.1, min: 4, max: 9, color });

  /* ---------- effets longs ---------- */
  // rayons qui tournent depuis un point (aura de rareté, découverte)
  const count = (k) => E.filter((e) => e.k === k).length;
  function rays(px, py, o = {}) { if (count("rays") >= 3) return; E.push({ k: "rays", x: px, y: py, t: 0, dur: o.dur || 1.6, color: o.color || "#ffd84a", r: o.radius || 380, n: o.n || 14, spin: o.spin ?? 0.5, soft: !!o.soft }); start(); }
  // rayons divins : des faisceaux tombent du haut de l'écran
  function divine(o = {}) { const cur = E.find((e) => e.k === "divine"); if (cur) { cur.dur = Math.max(cur.dur, cur.t + (o.dur || 2.8) * 0.6); return; } E.push({ k: "divine", t: 0, dur: o.dur || 2.8, color: o.color || "#ffe9a8", cx: o.x ?? W / 2, n: o.n || 7 }); start(); for (let i = 0; i < 40; i++) setTimeout(() => add({ x: R(0, W), y: R(-20, H * 0.5), vx: R(-10, 10), vy: R(20, 60), life: 0, max: R(1.5, 3), size: R(1.5, 3.5), color: o.color || "#ffe9a8", kind: "dust", rot: 0, vr: 0, g: 0, drag: 0.2 }), i * 30); }
  // faisceau vertical (pilier de lumière sur un client)
  function pillar(px, py, o = {}) { if (count("pillar") >= 2) return; E.push({ k: "pillar", x: px, y: py, t: 0, dur: o.dur || 1.8, color: o.color || "#ffd84a", w: o.w || 60 }); start(); }
  // onde de choc
  function ring(px, py, o = {}) { E.push({ k: "ring", x: px, y: py, t: 0, dur: o.dur || 0.8, color: o.color || "#ffffff", r: o.radius || 220, w: o.width || 6 }); start(); }
  // rafale de vent : traits qui traversent l'écran, avec quelques feuilles
  let windUntil = 0;
  function wind(o = {}) {
    const now = performance.now();
    if (now < windUntil) return;
    windUntil = now + 900;
    const n = Math.round((o.n || 26) * (reduce ? 0.3 : 1));
    const dir = o.dir || 1;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const y = R(0, H);
      add({ x: dir > 0 ? R(-400, -100) : W + R(100, 400), y, vx: dir * R(1400, 2400), vy: R(-60, 60), life: 0, max: 1.2, size: R(80, 240), color: o.color || "#ffffff", kind: "streak", rot: 0, vr: 0, g: 0, drag: 0 });
      if (o.leaves && Math.random() < 0.5) add({ x: dir > 0 ? -30 : W + 30, y: y + R(-40, 40), vx: dir * R(600, 1000), vy: R(-80, 80), life: 0, max: 2, size: R(6, 10), color: Array.isArray(o.leaves) ? o.leaves[i % o.leaves.length] : o.leaves, kind: "leaf", rot: R(0, TAU), vr: R(-10, 10), g: 40, drag: 0.3 });
    }, i * (o.spacing || 26));
  }
  function flash(color = "#ffffff", a = 0.6, dur = 0.5) { if (count("flash")) return; E.push({ k: "flash", t: 0, dur, color, a }); start(); }
  function shake(px = 8, dur = 0.5) {
    if (reduce) return;
    const el = document.getElementById("app") && !document.getElementById("app").hidden ? document.getElementById("app") : document.body;
    const t0 = performance.now();
    const step = (now) => {
      const k = (now - t0) / 1000 / dur;
      if (k >= 1) { el.style.transform = ""; return; }
      const a = px * (1 - k);
      el.style.transform = `translate(${R(-a, a)}px, ${R(-a, a)}px)`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // froid : brume qui monte du bas, flocons, givre sur les bords
  function frost(o = {}) { if (count("frost")) return; E.push({ k: "frost", t: 0, dur: o.dur || 3, cx: o.x ?? W / 2, cy: o.y ?? H * 0.6 }); start(); }
  // chaud : braises et ondulation qui montent
  function heat(o = {}) { if (count("heat")) return; E.push({ k: "heat", t: 0, dur: o.dur || 3, cx: o.x ?? W / 2, cy: o.y ?? H * 0.6 }); start(); }
  // aura continue autour d'un élément (cartes rares) : renvoie une fonction d'arrêt
  function aura(elm, rarity) {
    const conf = { rare: { c: ["#9fd0ff", "#ffffff"], rate: 0.05 }, epique: { c: ["#c98aff", "#ffffff", "#7a3fd6"], rate: 0.03 }, legendaire: { c: ["#ffd84a", "#fff6b0", "#ffffff"], rate: 0.015 } }[rarity];
    if (!conf) return () => {};
    let alive = true, acc = 0, lastT = performance.now();
    const tick = (now) => {
      if (!alive || !elm.isConnected) return;
      acc += (now - lastT) / 1000; lastT = now;
      const r = elm.getBoundingClientRect();
      while (acc > conf.rate) {
        acc -= conf.rate;
        const side = Math.random();
        const px = side < 0.5 ? R(r.left, r.right) : Math.random() < 0.5 ? r.left : r.right;
        const py = side < 0.5 ? (Math.random() < 0.5 ? r.top : r.bottom) : R(r.top, r.bottom);
        add({ x: px, y: py, vx: R(-20, 20), vy: R(-70, -20), life: 0, max: R(0.8, 1.6), size: R(1.5, rarity === "legendaire" ? 4.5 : 3.5), color: conf.c[Math.floor(Math.random() * conf.c.length)], kind: rarity === "legendaire" && Math.random() < 0.3 ? "star" : "spark", rot: 0, vr: 0, g: 0, drag: 0.5 });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return () => { alive = false; };
  }

  /* ---------- dessin ---------- */
  function drawP(p, k) {
    const a = 1 - k;
    switch (p.kind) {
      case "spark": case "dust": {
        x.globalCompositeOperation = "lighter";
        const r = p.size * (p.kind === "dust" ? 1 : 1 + k * 0.5);
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
        g.addColorStop(0, rgba(p.color, a)); g.addColorStop(0.35, rgba(p.color, a * 0.5)); g.addColorStop(1, rgba(p.color, 0));
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r * 3, 0, TAU); x.fill();
        break;
      }
      case "star": {
        x.globalCompositeOperation = "lighter";
        const r = p.size * (1 + Math.sin(k * 12) * 0.3);
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        x.fillStyle = rgba(p.color, a);
        x.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.25 : r * 1.6; const ang = (i / 8) * TAU; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.closePath(); x.fill();
        x.restore();
        break;
      }
      case "coin": {
        x.globalCompositeOperation = "source-over";
        x.save(); x.translate(p.x, p.y);
        const w = Math.abs(Math.cos(p.rot)) * p.size + 1;
        x.fillStyle = "#8c5a00"; x.beginPath(); x.ellipse(0, 1, w, p.size, 0, 0, TAU); x.fill();
        x.fillStyle = rgba("#ffd84a", Math.min(1, a * 2)); x.beginPath(); x.ellipse(0, 0, w, p.size, 0, 0, TAU); x.fill();
        x.fillStyle = rgba("#fff6c0", Math.min(1, a * 2)); x.fillRect(-w * 0.3, -p.size * 0.5, w * 0.25, p.size * 0.6);
        x.restore();
        break;
      }
      case "confetti": case "leaf": {
        x.globalCompositeOperation = "source-over";
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        x.fillStyle = rgba(p.color, Math.min(1, a * 1.6));
        if (p.kind === "leaf") { x.beginPath(); x.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); x.fill(); }
        else x.fillRect(-p.size / 2, -p.size / 4, p.size, (p.size / 2) * Math.abs(Math.cos(p.rot * 1.3)) + 1);
        x.restore();
        break;
      }
      case "heart": {
        x.globalCompositeOperation = "source-over";
        x.save(); x.translate(p.x, p.y); x.scale(p.size / 10, p.size / 10);
        x.fillStyle = rgba(p.color, a);
        x.beginPath(); x.moveTo(0, 4); x.bezierCurveTo(-10, -4, -5, -11, 0, -5); x.bezierCurveTo(5, -11, 10, -4, 0, 4); x.fill();
        x.restore();
        break;
      }
      case "snow": {
        x.globalCompositeOperation = "lighter";
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        x.strokeStyle = rgba(p.color, a); x.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(-p.size, 0); x.lineTo(p.size, 0); x.stroke(); }
        x.restore();
        break;
      }
      case "ember": {
        x.globalCompositeOperation = "lighter";
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.5);
        g.addColorStop(0, rgba("#fff2b0", a)); g.addColorStop(0.4, rgba(p.color, a * 0.8)); g.addColorStop(1, rgba(p.color, 0));
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.size * 2.5, 0, TAU); x.fill();
        break;
      }
      case "streak": {
        x.globalCompositeOperation = "lighter";
        const len = p.size, dir = Math.sign(p.vx) || 1;
        const g = x.createLinearGradient(p.x - dir * len, p.y, p.x, p.y);
        g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.5 * a));
        x.strokeStyle = g; x.lineWidth = 2; x.lineCap = "round";
        x.beginPath(); x.moveTo(p.x - dir * len, p.y - p.vy * 0.05); x.lineTo(p.x, p.y); x.stroke();
        break;
      }
    }
  }
  function drawE(e, k) {
    const a = Math.sin(Math.min(1, k) * Math.PI);    // fondu entrée-sortie
    switch (e.k) {
      case "rays": {
        x.globalCompositeOperation = "lighter";
        x.save(); x.translate(e.x, e.y); x.rotate(e.t * e.spin);
        for (let i = 0; i < e.n; i++) {
          x.rotate(TAU / e.n);
          const g = x.createLinearGradient(0, 0, e.r, 0);
          g.addColorStop(0, rgba(e.color, (e.soft ? 0.05 : 0.5) * a)); g.addColorStop(0.35, rgba(e.color, (e.soft ? 0.28 : 0.4) * a)); g.addColorStop(1, rgba(e.color, 0));
          x.fillStyle = g;
          x.beginPath(); x.moveTo(0, 0); x.lineTo(e.r, -e.r * 0.09); x.lineTo(e.r, e.r * 0.09); x.closePath(); x.fill();
        }
        const c = x.createRadialGradient(0, 0, 0, 0, 0, e.r * 0.4);
        c.addColorStop(0, rgba("#ffffff", (e.soft ? 0.12 : 0.5) * a)); c.addColorStop(1, rgba(e.color, 0));
        x.fillStyle = c; x.beginPath(); x.arc(0, 0, e.r * 0.4, 0, TAU); x.fill();
        x.restore();
        break;
      }
      case "divine": {
        x.globalCompositeOperation = "lighter";
        for (let i = 0; i < e.n; i++) {
          const ph = i * 1.7;
          const topX = e.cx + (i - (e.n - 1) / 2) * (W / e.n) * 0.55 + Math.sin(e.t * 0.8 + ph) * 30;
          const spread = W * 0.08 + i * 6;
          const bx = topX + (i - (e.n - 1) / 2) * 90;
          const g = x.createLinearGradient(0, 0, 0, H);
          const al = a * (0.22 + 0.12 * Math.sin(e.t * 3 + ph));
          g.addColorStop(0, rgba(e.color, al)); g.addColorStop(0.7, rgba(e.color, al * 0.35)); g.addColorStop(1, rgba(e.color, 0));
          x.fillStyle = g;
          x.beginPath(); x.moveTo(topX - 14, -10); x.lineTo(topX + 14, -10); x.lineTo(bx + spread, H); x.lineTo(bx - spread, H); x.closePath(); x.fill();
        }
        const top = x.createLinearGradient(0, 0, 0, H * 0.4);
        top.addColorStop(0, rgba("#ffffff", 0.35 * a)); top.addColorStop(1, rgba(e.color, 0));
        x.fillStyle = top; x.fillRect(0, 0, W, H * 0.4);
        break;
      }
      case "pillar": {
        x.globalCompositeOperation = "lighter";
        const w = e.w * (0.6 + 0.4 * a);
        const g = x.createLinearGradient(e.x - w, 0, e.x + w, 0);
        g.addColorStop(0, rgba(e.color, 0)); g.addColorStop(0.5, rgba(e.color, 0.55 * a)); g.addColorStop(1, rgba(e.color, 0));
        x.fillStyle = g; x.fillRect(e.x - w, 0, w * 2, e.y + 20);
        const c = x.createRadialGradient(e.x, e.y, 0, e.x, e.y, w * 1.6);
        c.addColorStop(0, rgba("#ffffff", 0.7 * a)); c.addColorStop(0.3, rgba(e.color, 0.45 * a)); c.addColorStop(1, rgba(e.color, 0));
        x.fillStyle = c; x.beginPath(); x.ellipse(e.x, e.y, w * 1.6, w * 0.6, 0, 0, TAU); x.fill();
        if (Math.random() < 0.6) add({ x: e.x + R(-w * 0.6, w * 0.6), y: e.y, vx: 0, vy: R(-260, -120), life: 0, max: R(0.6, 1.2), size: R(1.5, 3), color: e.color, kind: "spark", rot: 0, vr: 0, g: 0, drag: 0.4 });
        break;
      }
      case "ring": {
        x.globalCompositeOperation = "lighter";
        const r = e.r * Math.pow(k, 0.6);
        x.strokeStyle = rgba(e.color, (1 - k) * 0.9); x.lineWidth = e.w * (1 - k) + 1;
        x.beginPath(); x.arc(e.x, e.y, r, 0, TAU); x.stroke();
        break;
      }
      case "flash": {
        x.globalCompositeOperation = "lighter";
        x.fillStyle = rgba(e.color, e.a * (1 - k)); x.fillRect(0, 0, W, H);
        break;
      }
      case "frost": {
        x.globalCompositeOperation = "source-over";
        // givre sur les bords de l'écran
        const v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
        v.addColorStop(0, "rgba(200,235,255,0)"); v.addColorStop(0.7, `rgba(200,235,255,${0.18 * a})`); v.addColorStop(1, `rgba(220,245,255,${0.6 * a})`);
        x.fillStyle = v; x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = "lighter";
        // brume froide qui monte
        for (let i = 0; i < 3; i++) add({ x: e.cx + R(-260, 260), y: e.cy + R(-10, 80), vx: R(-20, 20), vy: R(-110, -40), life: 0, max: R(1.6, 2.8), size: R(22, 44), color: "#dff4ff", kind: "mist", rot: 0, vr: 0, g: 0, drag: 0.2 });
        if (Math.random() < 0.5) add({ x: e.cx + R(-200, 200), y: e.cy + R(-40, 40), vx: R(-30, 30), vy: R(-60, -20), life: 0, max: R(0.8, 1.4), size: R(2, 4), color: "#e6f7ff", kind: "star", rot: R(0, 6), vr: 0, g: 0, drag: 0.4 });
        if (Math.random() < 0.7) add({ x: R(0, W), y: H + 10, vx: R(-20, 20), vy: R(-120, -60), life: 0, max: R(2, 4), size: R(3, 6), color: "#ffffff", kind: "snow", rot: R(0, TAU), vr: R(-1, 1), g: 0, drag: 0 });
        break;
      }
      case "heat": {
        x.globalCompositeOperation = "source-over";
        const v = x.createLinearGradient(0, H, 0, H * 0.4);
        v.addColorStop(0, `rgba(255,120,40,${0.28 * a})`); v.addColorStop(1, "rgba(255,120,40,0)");
        x.fillStyle = v; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 2; i++) add({ x: e.cx + R(-260, 260), y: e.cy + R(0, 120), vx: R(-30, 30), vy: R(-220, -90), life: 0, max: R(0.8, 1.8), size: R(1.5, 3.5), color: Math.random() < 0.5 ? "#ff8a2a" : "#ffcf4a", kind: "ember", rot: 0, vr: 0, g: -30, drag: 0.4 });
        break;
      }
    }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; e.t += dt;
      const k = e.t / e.dur;
      if (k >= 1) { E.splice(i, 1); continue; }
      drawE(e, k);
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life += dt;
      const k = p.life / p.max;
      if (k >= 1 || p.y > H + 60 || p.x < -500 || p.x > W + 500) { P.splice(i, 1); continue; }
      const dr = Math.exp(-p.drag * dt);
      p.vx *= dr; p.vy = p.vy * dr + p.g * dt;
      if (p.kind === "mist" || p.kind === "snow") p.vx += Math.sin(p.life * 2 + p.rot) * 6 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.kind === "mist") {
        x.globalCompositeOperation = "lighter";
        const r = p.size * (1 + k);
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(223,244,255,${0.3 * (1 - k)})`); g.addColorStop(1, "rgba(223,244,255,0)");
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, TAU); x.fill();
      } else drawP(p, k);
    }
    x.globalCompositeOperation = "source-over";
    if (P.length > 900) P.splice(0, P.length - 900);
    if (P.length || E.length) requestAnimationFrame(frame);
    else { running = false; x.clearRect(0, 0, W, H); }
  }

  /* ---------- recettes combinées ---------- */
  const fx = {
    burst, coins, confetti, hearts, stars, rays, divine, pillar, ring, wind, flash, shake, frost, heat, aura,
    // révélation d'une carte selon sa rareté
    reveal(px, py, rarity) {
      if (rarity === "commune") { burst(px, py, { n: 18, color: ["#f6dfa0", "#ffffff"], speed: 240, life: 0.9 }); ring(px, py, { color: "#f6dfa0", radius: 140, dur: 0.5, width: 3 }); }
      if (rarity === "rare") { burst(px, py, { n: 36, color: ["#6fb8ff", "#c8e6ff", "#ffffff"], speed: 380 }); ring(px, py, { color: "#6fb8ff", radius: 220 }); rays(px, py, { color: "#6fb8ff", radius: 260, dur: 1, n: 10, soft: true }); }
      if (rarity === "epique") { burst(px, py, { n: 60, color: ["#c98aff", "#ffffff", "#7a3fd6"], speed: 480 }); stars(px, py, 14, "#e6c8ff"); ring(px, py, { color: "#c98aff", radius: 300, width: 8 }); rays(px, py, { color: "#b36aff", radius: 360, dur: 1.6, n: 16, spin: 1, soft: true }); flash("#9b4cd6", 0.2, 0.4); shake(4, 0.3); }
      if (rarity === "legendaire") { divine({ color: "#ffe9a8", dur: 2.2, x: px }); rays(px, py, { color: "#ffd84a", radius: 560, dur: 2, n: 20, spin: 0.7, soft: true }); burst(px, py, { n: 90, color: ["#ffd84a", "#fff6b0", "#ffffff"], speed: 620, life: 1.4, jitter: 60 }); stars(px, py, 24); ring(px, py, { color: "#ffd84a", radius: 420, width: 10, dur: 1 }); flash("#fff2c0", 0.55, 0.6); shake(10, 0.6); wind({ n: 30, color: "#fff2c0", leaves: ["#ffd84a", "#fff6b0"] }); }
    },
    levelUp(px, py) { flash("#c8e6ff", 0.35, 0.5); ring(px, py, { color: "#9fd0ff", radius: 520, width: 10, dur: 1 }); divine({ color: "#cfe6ff", dur: 2, n: 5 }); wind({ n: 22, color: "#e6f3ff" }); stars(px, py, 22, "#e6f3ff"); },
    goldArrive(px, py) { pillar(px, py, { color: "#ffd84a", dur: 2.2, w: 50 }); stars(px, py - 20, 14); ring(px, py, { color: "#ffd84a", radius: 120, dur: 0.8 }); },
    goldPaid(px, py) { coins(px, py, 30); rays(px, py, { color: "#ffd84a", radius: 220, dur: 1.2, n: 12 }); burst(px, py, { n: 30, color: ["#ffd84a", "#fff6b0"], speed: 300 }); flash("#ffe9a8", 0.2, 0.35); },
    legend(cold, hot) { divine({ color: "#ffe9a8", dur: 3.4, n: 9 }); flash("#fff2c0", 0.7, 0.8); shake(12, 0.7); wind({ n: 40, color: "#fff2c0", leaves: ["#ffd84a", "#fff6b0", "#ffffff"] }); setTimeout(() => wind({ n: 26, color: "#ffffff", dir: -1 }), 900); confetti(W / 2, H * 0.55, 70); if (cold) frost({ dur: 3.6, y: H * 0.62 }); if (hot) heat({ dur: 3.6, y: H * 0.62 }); },
    classic(cold, hot) { rays(W / 2, H * 0.45, { color: "#ffe9a8", radius: 460, dur: 2, n: 14, spin: 0.4 }); stars(W / 2, H * 0.45, 20); wind({ n: 16, color: "#ffffff" }); if (cold) frost({ dur: 3, y: H * 0.62 }); if (hot) heat({ dur: 2.6, y: H * 0.62 }); },
  };
  return fx;
})();
