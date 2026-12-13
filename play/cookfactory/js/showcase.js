/*
 * CookFactory — scène de présentation d'un plat.
 * Fond, lumières, particules propres au pays de la recette (avec flou de
 * profondeur), ruban doré au nom du plat et plat posé par-dessus.
 *
 *   const sc = CFShowcase.create(canvas);
 *   sc.play({ recipe, title, subtitle, cuisine: "jp", legendary: true, stars: 4 });
 *   sc.stop();
 */
window.CFShowcase = (() => {
  "use strict";
  const TAU = Math.PI * 2;
  const canBlur = (() => { try { const c = document.createElement("canvas").getContext("2d"); return "filter" in c; } catch { return false; } })();

  /* ---------- ambiances par pays ---------- */
  const THEMES = {
    jp: { bg: ["#2a0f1f", "#5a1d3a", "#120712"], light: "#ffc2d6", bokeh: ["#ff9ec0", "#ffd6e5", "#ffffff"], parts: [{ type: "sakura", n: 46, move: "wind" }] },
    cn: { bg: ["#2a0606", "#6b0f0f", "#140303"], light: "#ffcf6b", bokeh: ["#ff3b30", "#ffb020", "#ffd86b"], parts: [{ type: "spark", n: 40, move: "rise" }, { type: "confetti", n: 22, move: "fall", colors: ["#d81e1e", "#ffcc33"] }] },
    it: { bg: ["#14200d", "#2f4a1c", "#0a1006"], light: "#ffe7a3", bokeh: ["#fff0b8", "#b7e07a", "#ffffff"], parts: [{ type: "leaf", n: 26, move: "wind", colors: ["#4f8a2c", "#7fb046", "#3a6b1f"] }, { type: "dust", n: 50, move: "wander", colors: ["#ffe9a8"] }] },
    fr: { bg: ["#0f1430", "#25306b", "#080a1a"], light: "#dfe6ff", bokeh: ["#b9c7ff", "#ffffff", "#e7d3ff"], parts: [{ type: "lavender", n: 34, move: "wind" }, { type: "bubble", n: 30, move: "rise" }] },
    in: { bg: ["#2b1104", "#6e2a06", "#140701"], light: "#ffd08a", bokeh: ["#ff9f1a", "#ffd24d", "#ff6a00"], parts: [{ type: "marigold", n: 40, move: "fall" }, { type: "dust", n: 60, move: "spiral", colors: ["#ffb347", "#ffd86b"] }] },
    mx: { bg: ["#0a2324", "#145a57", "#041112"], light: "#fff1c4", bokeh: ["#ff4f8b", "#ffd23f", "#29c7ac"], parts: [{ type: "confetti", n: 60, move: "fall", colors: ["#ff4f8b", "#ffd23f", "#29c7ac", "#7b5cff", "#ff7a2b"] }] },
    th: { bg: ["#140b26", "#3a1f63", "#0a0514"], light: "#ffe6f2", bokeh: ["#d9a7ff", "#fff3b0", "#a7ffcf"], parts: [{ type: "lotus", n: 26, move: "wind" }, { type: "firefly", n: 34, move: "wander" }] },
    lb: { bg: ["#24170a", "#5c3d17", "#120b04"], light: "#fff0cf", bokeh: ["#ffe2a3", "#ffffff", "#e9c27a"], parts: [{ type: "jasmine", n: 30, move: "wind" }, { type: "dust", n: 70, move: "wind", colors: ["#f3d28b", "#ffe9b8"] }] },
    kr: { bg: ["#0d1530", "#3b1f4a", "#070a18"], light: "#ffd9e4", bokeh: ["#ff5577", "#5b8cff", "#ffffff"], parts: [{ type: "camellia", n: 36, move: "fall" }, { type: "orb", n: 18, move: "wander", colors: ["#ff5577", "#5b8cff"] }] },
    es: { bg: ["#2a1004", "#7a2a08", "#140602"], light: "#ffd27a", bokeh: ["#ffb020", "#ff5a1f", "#ffe08a"], parts: [{ type: "spark", n: 44, move: "rise" }, { type: "confetti", n: 26, move: "fall", colors: ["#c60b1e", "#ffc400"] }] },
    us: { bg: ["#0b1430", "#1d2f63", "#050a18"], light: "#fff1d0", bokeh: ["#ff4b4b", "#ffffff", "#4b7bff"], parts: [{ type: "spark", n: 30, move: "rise" }, { type: "confetti", n: 50, move: "fall", colors: ["#e63946", "#ffffff", "#2c5aa0"] }] },
    ma: { bg: ["#2a0b08", "#6b1f12", "#140504"], light: "#ffd9a0", bokeh: ["#ff8a3d", "#2a9d8f", "#ffd27a"], parts: [{ type: "dust", n: 80, move: "wind", colors: ["#f0b26a", "#ffd9a0"] }, { type: "orb", n: 16, move: "wander", colors: ["#ff8a3d", "#2a9d8f"] }] },
    gr: { bg: ["#06182e", "#0f3f73", "#030b16"], light: "#e8f6ff", bokeh: ["#7cc4ff", "#ffffff", "#b8e2ff"], parts: [{ type: "leaf", n: 26, move: "wind", colors: ["#7a8f4a", "#9fb36a"] }, { type: "bubble", n: 28, move: "rise" }] },
    vn: { bg: ["#06201a", "#0f4a3a", "#030f0c"], light: "#f4ffd8", bokeh: ["#ffcf3f", "#9be37a", "#ffffff"], parts: [{ type: "lotus", n: 22, move: "wind" }, { type: "firefly", n: 30, move: "wander" }] },
  };

  /* ---------- dessin des particules (sur une petite toile de 64 px) ---------- */
  function petal(x, col, tip) {
    x.beginPath();
    x.moveTo(32, 54);
    x.bezierCurveTo(10, 40, 12, 16, 26, 10);
    x.lineTo(32, 16);
    x.lineTo(38, 10);
    x.bezierCurveTo(52, 16, 54, 40, 32, 54);
    const g = x.createLinearGradient(32, 10, 32, 54);
    g.addColorStop(0, tip);
    g.addColorStop(1, col);
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.35)";
    x.lineWidth = 1;
    x.beginPath(); x.moveTo(32, 50); x.lineTo(32, 22); x.stroke();
  }
  const DRAW = {
    sakura: (x) => petal(x, "#ff9ec0", "#fff0f5"),
    lavender: (x) => { for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(32 + (i % 2 ? 4 : -4), 14 + i * 8, 6, 4.5, 0, 0, TAU); x.fillStyle = i % 2 ? "#9b7bd8" : "#b79cf0"; x.fill(); } x.strokeStyle = "#5c7a3a"; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 50); x.lineTo(32, 60); x.stroke(); },
    marigold: (x) => petal(x, "#ff8c00", "#ffd24d"),
    lotus: (x) => petal(x, "#f2a6cf", "#fff4fa"),
    camellia: (x) => petal(x, "#d81b3c", "#ff8aa0"),
    jasmine: (x) => { for (let i = 0; i < 5; i++) { x.save(); x.translate(32, 32); x.rotate((i / 5) * TAU); x.beginPath(); x.ellipse(0, -12, 6, 11, 0, 0, TAU); x.fillStyle = "#fffdf7"; x.fill(); x.restore(); } x.beginPath(); x.arc(32, 32, 4, 0, TAU); x.fillStyle = "#ffd86b"; x.fill(); },
    leaf: (x, c) => { x.beginPath(); x.moveTo(8, 32); x.quadraticCurveTo(32, 4, 56, 32); x.quadraticCurveTo(32, 60, 8, 32); x.fillStyle = c; x.fill(); x.strokeStyle = "rgba(255,255,255,0.4)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(10, 32); x.lineTo(54, 32); x.stroke(); },
    confetti: (x, c) => { x.fillStyle = c; x.fillRect(18, 24, 28, 16); x.fillStyle = "rgba(255,255,255,0.35)"; x.fillRect(18, 24, 28, 4); },
    spark: (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, "rgba(255,250,220,1)"); g.addColorStop(0.2, "rgba(255,200,80,0.9)"); g.addColorStop(1, "rgba(255,120,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
    dust: (x, c) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 20); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
    firefly: (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, "rgba(250,255,200,1)"); g.addColorStop(0.25, "rgba(200,255,120,0.7)"); g.addColorStop(1, "rgba(120,255,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
    orb: (x, c) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.3, c); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
    bubble: (x) => { x.beginPath(); x.arc(32, 32, 20, 0, TAU); x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(25, 25, 5, 0, TAU); x.fillStyle = "rgba(255,255,255,0.9)"; x.fill(); },
  };
  const ADDITIVE = new Set(["spark", "dust", "firefly", "orb"]);

  /* sprites pré-floutés : [net, léger, fort] */
  const spriteCache = new Map();
  function sprites(type, color) {
    const key = type + (color || "");
    if (spriteCache.has(key)) return spriteCache.get(key);
    const base = document.createElement("canvas");
    base.width = base.height = 64;
    DRAW[type](base.getContext("2d"), color);
    const out = [0, 2.5, 6].map((b) => {
      if (!b || !canBlur) return base;
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const x = c.getContext("2d");
      x.filter = `blur(${b}px)`;
      x.drawImage(base, 16, 16);
      return c;
    });
    spriteCache.set(key, out);
    return out;
  }

  function create(canvas) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, raf = 0, t0 = 0, opts = null, parts = [], bokeh = null;

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, r.width);
      H = Math.max(260, r.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      bokeh = null;
    }

    function makeBokeh(theme) {
      // calque de cercles flous, peint une fois
      const c = document.createElement("canvas");
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const x = c.getContext("2d");
      x.scale(dpr, dpr);
      if (canBlur) x.filter = "blur(14px)";
      x.globalCompositeOperation = "lighter";
      for (let i = 0; i < 26; i++) {
        const col = theme.bokeh[i % theme.bokeh.length];
        const r = 18 + Math.random() * 60;
        x.globalAlpha = 0.08 + Math.random() * 0.16;
        x.fillStyle = col;
        x.beginPath();
        x.arc(Math.random() * W, Math.random() * H * 0.9, r, 0, TAU);
        x.fill();
      }
      return c;
    }

    function spawn(theme) {
      parts = [];
      theme.parts.forEach((def) => {
        for (let i = 0; i < def.n; i++) {
          const depth = Math.random(); // 0 = loin, 1 = près
          const color = def.colors ? def.colors[i % def.colors.length] : null;
          parts.push({
            def, color,
            spr: sprites(def.type, color),
            depth,
            x: Math.random() * W, y: Math.random() * H,
            size: (ADDITIVE.has(def.type) ? 10 : 14) + depth * (ADDITIVE.has(def.type) ? 26 : 30),
            rot: Math.random() * TAU,
            vr: (Math.random() - 0.5) * 2.4,
            ph: Math.random() * TAU,
            sp: 0.6 + Math.random() * 0.8,
          });
        }
      });
      parts.sort((a, b) => a.depth - b.depth);
    }

    function step(p, dt, t) {
      const s = (30 + p.depth * 60) * p.sp;
      switch (p.def.move) {
        case "wind": p.x += s * dt; p.y += Math.sin(t * 1.2 + p.ph) * 14 * dt + s * 0.25 * dt; break;
        case "fall": p.y += s * 0.9 * dt; p.x += Math.sin(t * 1.5 + p.ph) * 22 * dt; break;
        case "rise": p.y -= s * 0.8 * dt; p.x += Math.sin(t * 2 + p.ph) * 12 * dt; break;
        case "wander": p.x += Math.cos(t * 0.7 + p.ph) * 18 * dt; p.y += Math.sin(t * 0.9 + p.ph * 1.3) * 14 * dt; break;
        case "spiral": { const a = t * 0.6 + p.ph; p.x += Math.cos(a) * 30 * dt + 8 * dt; p.y += Math.sin(a) * 20 * dt - 6 * dt; break; }
      }
      p.rot += p.vr * dt;
      const m = 60;
      if (p.x > W + m) p.x = -m; if (p.x < -m) p.x = W + m;
      if (p.y > H + m) p.y = -m; if (p.y < -m) p.y = H + m;
    }

    function drawPart(p, t) {
      // flou selon la distance au plan net (milieu)
      const blurIdx = p.depth < 0.25 ? 2 : p.depth > 0.85 ? 2 : p.depth < 0.45 || p.depth > 0.7 ? 1 : 0;
      const img = p.spr[blurIdx];
      const scale = p.size / 64 * (img.width / 64);
      const flip = Math.sin(t * 2 + p.ph); // pétale qui se retourne
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (!ADDITIVE.has(p.def.type)) ctx.scale(Math.max(0.15, Math.abs(flip)), 1);
      ctx.globalAlpha = ADDITIVE.has(p.def.type) ? 0.5 + 0.5 * Math.sin(t * 3 + p.ph) : 0.55 + p.depth * 0.45;
      ctx.globalCompositeOperation = ADDITIVE.has(p.def.type) ? "lighter" : "source-over";
      ctx.drawImage(img, -img.width * scale / 2, -img.height * scale / 2, img.width * scale, img.height * scale);
      ctx.restore();
    }

    function ribbon(t, cx, cy, w, title) {
      const h = Math.max(44, Math.min(62, w * 0.1));
      const lift = Math.sin(t * 1.4) * 2;
      cy += lift;
      // queues repliées
      const tail = (dir) => {
        ctx.save();
        ctx.translate(cx + dir * (w / 2 - 6), cy + h * 0.28);
        ctx.scale(dir, 1);
        ctx.fillStyle = "#6e4a0e";
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.4); ctx.lineTo(18, -h * 0.4 + 10); ctx.lineTo(18, h * 0.52); ctx.lineTo(0, h * 0.6); ctx.fill();
        const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        g.addColorStop(0, "#c9962e"); g.addColorStop(0.5, "#f7dc7a"); g.addColorStop(1, "#a7761c");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(14, -h * 0.3); ctx.lineTo(70, -h * 0.3); ctx.lineTo(52, h * 0.15); ctx.lineTo(70, h * 0.6); ctx.lineTo(14, h * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      tail(-1); tail(1);
      // bande principale, légèrement courbée
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy - h / 2 + 6);
      ctx.quadraticCurveTo(cx, cy - h / 2 - 10, cx + w / 2, cy - h / 2 + 6);
      ctx.lineTo(cx + w / 2, cy + h / 2 + 6);
      ctx.quadraticCurveTo(cx, cy + h / 2 - 10, cx - w / 2, cy + h / 2 + 6);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
      g.addColorStop(0, "#fff1b0"); g.addColorStop(0.18, "#f3cc5c"); g.addColorStop(0.5, "#c8922a"); g.addColorStop(0.82, "#f0c656"); g.addColorStop(1, "#8a5d12");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.clip();
      // reflet qui balaie le ruban
      const ph = ((t * 0.35) % 1.6) - 0.3;
      const sx = cx - w / 2 + ph * w;
      const sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,240,0.75)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = sg;
      ctx.fillRect(cx - w / 2, cy - h, w, h * 2);
      ctx.restore();
      // liserés
      ctx.save();
      ctx.strokeStyle = "rgba(255,248,210,0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 6, cy - h / 2 + 12);
      ctx.quadraticCurveTo(cx, cy - h / 2 - 4, cx + w / 2 - 6, cy - h / 2 + 12);
      ctx.moveTo(cx - w / 2 + 6, cy + h / 2);
      ctx.quadraticCurveTo(cx, cy + h / 2 - 16, cx + w / 2 - 6, cy + h / 2);
      ctx.stroke();
      // texte gravé
      const fs = Math.min(h * 0.5, (w * 0.9) / Math.max(8, title.length * 0.56));
      ctx.font = `700 ${fs}px "Fraunces", "Georgia", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,245,200,0.8)";
      ctx.fillText(title, cx, cy + 2 + 1.2);
      ctx.fillStyle = "#4a2c05";
      ctx.fillText(title, cx, cy + 2);
      ctx.restore();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!opts) return;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
      frame.last = now;
      const th = opts.theme;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // fond
      const bg = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.5, Math.max(W, H) * 0.75);
      bg.addColorStop(0, th.bg[1]); bg.addColorStop(0.6, th.bg[0]); bg.addColorStop(1, th.bg[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      if (!bokeh) bokeh = makeBokeh(th);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.drawImage(bokeh, Math.sin(t * 0.1) * 12, Math.cos(t * 0.13) * 8, W, H);
      ctx.restore();

      const cx = W / 2, cy = H * 0.47;
      const dishSize = Math.min(W * 0.52, H * 0.78);

      // rayons de lumière qui tournent
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.12);
      ctx.globalCompositeOperation = "lighter";
      const rays = opts.legendary ? 18 : 12;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU;
        const len = Math.max(W, H);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 0.7);
        g.addColorStop(0, CFDish.rgba(th.light, opts.legendary ? 0.2 : 0.12));
        g.addColorStop(1, CFDish.rgba(th.light, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, len, a - 0.07, a + 0.07);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // particules lointaines (floues)
      parts.forEach((p) => { if (p.depth < 0.6) { step(p, dt, t); drawPart(p, t); } });

      // halo derrière le plat
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const pulse = 0.85 + Math.sin(t * 2) * 0.08;
      const halo = ctx.createRadialGradient(cx, cy, dishSize * 0.1, cx, cy, dishSize * 0.75 * pulse);
      halo.addColorStop(0, CFDish.rgba(th.light, 0.45));
      halo.addColorStop(1, CFDish.rgba(th.light, 0));
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, dishSize * 0.8, 0, TAU); ctx.fill();
      ctx.restore();

      // ruban doré sous le plat
      const rw = Math.min(W * 0.82, dishSize * 1.55);
      const enter = Math.min(1, t / 0.9);
      const ease = 1 - Math.pow(1 - enter, 3);
      ctx.save();
      ctx.globalAlpha = ease;
      ribbon(t, cx, cy + dishSize * 0.33, rw * (0.6 + 0.4 * ease), opts.title);
      ctx.restore();

      // plat qui arrive en rebondissant
      const k = Math.min(1, t / 0.75);
      const bounce = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) * (1 - k) : 1;
      const ds = dishSize * (0.55 + 0.45 * Math.min(1.06, bounce));
      const dy = (1 - Math.min(1, k * 1.3)) * -80 + Math.sin(t * 1.6) * 3;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 3);
      ctx.translate(cx - ds / 2, cy - ds * 0.62 + dy);
      CFDish.draw(ctx, opts.recipe, ds, t, { dpr });
      ctx.restore();

      // étincelles autour du plat (légendaire)
      if (opts.legendary) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 14; i++) {
          const a = t * 0.8 + (i / 14) * TAU;
          const rr = dishSize * (0.5 + 0.06 * Math.sin(t * 3 + i));
          const px = cx + Math.cos(a) * rr, py = cy - ds * 0.12 + Math.sin(a) * rr * 0.42;
          const tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 2);
          ctx.fillStyle = `rgba(255,236,170,${tw})`;
          ctx.beginPath(); ctx.arc(px, py, 1.5 + tw * 2, 0, TAU); ctx.fill();
          ctx.strokeStyle = `rgba(255,250,220,${tw * 0.8})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px - 7 * tw, py); ctx.lineTo(px + 7 * tw, py); ctx.moveTo(px, py - 7 * tw); ctx.lineTo(px, py + 7 * tw); ctx.stroke();
        }
        ctx.restore();
      }

      // particules proches (devant, floues)
      parts.forEach((p) => { if (p.depth >= 0.6) { step(p, dt, t); drawPart(p, t); } });

      // reflet de lentille
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const fx = W * 0.18 + Math.sin(t * 0.3) * 30, fy = H * 0.16;
      [[0, 60, 0.18], [0.35, 18, 0.12], [0.6, 30, 0.08], [0.85, 12, 0.14]].forEach(([k2, r, a]) => {
        const px = fx + (cx - fx) * k2 * 2, py = fy + (cy - fy) * k2 * 2;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, CFDish.rgba(th.light, a)); g.addColorStop(1, CFDish.rgba(th.light, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      });
      ctx.restore();

      // vignette
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      // textes
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = `600 ${Math.max(13, W * 0.018)}px "Nunito", system-ui, sans-serif`;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      if (opts.kicker) ctx.fillText(opts.kicker, cx, H * 0.08 + 6);
      if (opts.subtitle) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = `500 ${Math.max(12, W * 0.015)}px "Nunito", system-ui, sans-serif`;
        ctx.fillText(opts.subtitle, cx, H * 0.95);
      }
      if (opts.stars != null) {
        const n = 5, sz = Math.max(10, W * 0.014);
        for (let i = 0; i < n; i++) {
          const sx = cx + (i - 2) * sz * 2.4, sy = cy + dishSize * 0.33 + Math.max(44, Math.min(62, rw * 0.1)) * 0.5 + 26;
          const on = i < Math.round(opts.stars);
          const pop = Math.min(1, Math.max(0, (t - 0.8 - i * 0.12) * 4));
          star(ctx, sx, sy, sz * (0.6 + 0.4 * pop), on ? "#ffd54a" : "rgba(255,255,255,0.25)");
        }
      }
      ctx.restore();
    }

    function star(x, px, py, r, col) {
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * TAU;
        const rr = i % 2 ? r * 0.45 : r;
        i ? x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr) : x.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      x.closePath();
      x.fillStyle = col;
      x.fill();
    }

    return {
      play(o) {
        resize();
        opts = { ...o, theme: THEMES[o.cuisine] || THEMES.fr };
        spawn(opts.theme);
        t0 = performance.now();
        frame.last = t0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      },
      stop() { cancelAnimationFrame(raf); opts = null; },
      resize,
    };
  }

  return { create, THEMES };
})();
