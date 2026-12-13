/*
 * CookFactory — rendu HD des plats, ingrédients et boissons.
 * Tout est dessiné en code dans un repère de 200 × 200, puis mis à l'échelle.
 * Une recette donne toujours le même visuel (hasard déterministe).
 *
 *   CFDish.draw(ctx, recipe, size, t)        plat complet + animations
 *   CFDish.drawIngredient(ctx, id, size, t)  un ingrédient seul
 *   CFDish.drawDrink(ctx, id, size, t)       une boisson
 *   CFDish.icon(recipe, px)                  petite image (cache) pour le monde pixel
 */
window.CFDish = (() => {
  "use strict";
  const D = window.CF_DATA;
  const ING = Object.fromEntries(D.INGREDIENTS.map((i) => [i.id, i]));
  const DRK = Object.fromEntries(D.DRINKS.map((d) => [d.id, d]));
  const TAU = Math.PI * 2;

  /* ---------- outils ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hex(c) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(c, k) {
    // k > 0 éclaircit, k < 0 assombrit
    const [r, g, b] = hex(c);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function mix(a, b, k) {
    const A = hex(a), B = hex(b);
    const m = (i) => Math.round(A[i] + (B[i] - A[i]) * k);
    return "#" + [m(0), m(1), m(2)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
  const ell = (x, cx, cy, rx, ry, rot = 0) => { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
  function blob(x, cx, cy, r, n, irr, R) {
    x.beginPath();
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const rr = r * (1 - irr / 2 + R() * irr);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.72]);
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (i === 0) x.moveTo(mx, my);
      else x.quadraticCurveTo(p[0], p[1], mx, my);
    }
    const p = pts[0], q = pts[1];
    x.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    x.closePath();
  }
  function gloss(x, cx, cy, rx, ry, a = 0.5) {
    const g = x.createRadialGradient(cx - rx * 0.3, cy - ry * 0.45, 0, cx - rx * 0.3, cy - ry * 0.45, rx);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    ell(x, cx, cy, rx, ry);
    x.fill();
  }
  function grillMarks(x, cx, cy, w, color = "rgba(40,18,8,0.75)") {
    x.save();
    x.strokeStyle = color;
    x.lineWidth = w * 0.09;
    x.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      x.beginPath();
      x.moveTo(cx - w + i * w * 0.42, cy - w * 0.5);
      x.lineTo(cx + w * 0.2 + i * w * 0.42, cy + w * 0.5);
      x.stroke();
    }
    x.restore();
  }
  function crumb(x, cx, cy, r, base, R) {
    for (let i = 0; i < r * 3; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * r;
      x.fillStyle = R() < 0.5 ? shade(base, 0.3) : shade(base, -0.25);
      x.beginPath();
      x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.72, 0.6 + R() * 1.1, 0, TAU);
      x.fill();
    }
  }

  /* ---------- recette → description visuelle ---------- */
  function techColor(look, tech) {
    if (!look.cooked) return look.raw || "#ccc";
    switch (tech) {
      case "cru": return look.raw;
      case "grille": return shade(look.cooked, -0.12);
      case "frit": return mix(look.cooked, "#d99a3a", 0.6);
      case "vapeur": return shade(look.cooked, 0.25);
      case "roti": return shade(look.cooked, -0.2);
      case "flambe": return mix(shade(look.cooked, -0.25), "#8a3b12", 0.35);
      default: return look.cooked;
    }
  }

  function plateKind(r) {
    const base = ING[r.base] || ING.riz;
    const sauce = ING[r.sauce];
    const k = base.look.kind;
    const cheesy = (r.garnitures || []).some((g) => ING[g] && ["melted", "grated", "shavings", "discs"].includes(ING[g].look.kind));
    if (k === "pizza") return "pizzaboard";
    if (k === "burger" || k === "sandwich" || k === "baguette") return "board";
    if (k === "galette") return "plate";
    if (k === "lasagne" || (r.tech === "roti" && (cheesy || (sauce && sauce.look.creamy)) && ["pdt", "penne", "spaghetti"].includes(r.base))) return "gratin";
    if (k === "couscous") return "deep";
    if (base.look.broth || (sauce && sauce.look.broth)) return "bowl";
    if (["tortilla", "pita", "naan", "crepes"].includes(r.base) && r.tech !== "mijote") return "board";
    if (r.base === "riz" && (r.legumes || []).length >= 2) return "bowl";
    if (["spaghetti", "arborio", "polenta"].includes(r.base) || (r.tech === "mijote" && sauce && sauce.id !== "nosauce")) return "deep";
    return "plate";
  }

  const PLATES = [
    { rim: "#fbfaf7", well: "#f1eee8", edge: "#d9d4cb" },
    { rim: "#2e3136", well: "#26292d", edge: "#15171a", dark: true },
    { rim: "#f6f3ec", well: "#ece7dd", edge: "#c9c2b5", band: "#2c5aa0" },
    { rim: "#c9774a", well: "#b9693f", edge: "#8a4a2a", dark: true },
    { rim: "#eef1ec", well: "#e2e8e1", edge: "#b7c4b5", band: "#4a8a6a" },
  ];

  /* ombre douce (floutée quand le navigateur le permet) */
  const blurOK = (() => { try { return "filter" in document.createElement("canvas").getContext("2d"); } catch { return false; } })();
  function softShadow(x, cx, cy, rx, ry, a) {
    x.save();
    if (blurOK) x.filter = `blur(${Math.max(2, rx * 0.12)}px)`;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, `rgba(50,25,10,${a})`);
    g.addColorStop(0.7, `rgba(50,25,10,${a * 0.5})`);
    g.addColorStop(1, "rgba(50,25,10,0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    x.fill();
    x.restore();
  }

  /* ---------- assiettes ---------- */
  function drawPlate(x, kind, pal) {
    // ombre portée
    const sh = x.createRadialGradient(104, 132, 10, 104, 132, 96);
    sh.addColorStop(0, "rgba(40,20,20,0.32)");
    sh.addColorStop(1, "rgba(40,20,20,0)");
    x.fillStyle = sh;
    ell(x, 104, 134, 98, 52);
    x.fill();

    if (kind === "board") {
      x.save();
      x.translate(100, 108);
      x.rotate(-0.08);
      const g = x.createLinearGradient(0, -50, 0, 60);
      g.addColorStop(0, "#c48a52");
      g.addColorStop(1, "#8f5a2e");
      x.fillStyle = "#6e4320";
      roundRect(x, -88, -44, 176, 104, 18);
      x.fill();
      x.fillStyle = g;
      roundRect(x, -88, -50, 176, 100, 18);
      x.fill();
      x.strokeStyle = "rgba(90,50,20,0.35)";
      x.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        x.beginPath();
        const y = -42 + i * 10.5;
        x.moveTo(-82, y);
        x.bezierCurveTo(-30, y + 4, 20, y - 4, 82, y + 2);
        x.stroke();
      }
      x.fillStyle = "rgba(255,255,255,0.12)";
      roundRect(x, -84, -48, 168, 10, 8);
      x.fill();
      x.restore();
      return { cx: 100, cy: 104, rx: 66, ry: 34 };
    }

    if (kind === "gratin") {
      // plat à gratin ovale en céramique, avec ses anses
      ell(x, 100, 116, 92, 50); x.fillStyle = "#7a2a1a"; x.fill();
      [[12, 108], [188, 108]].forEach(([hx, hy]) => { ell(x, hx, hy, 12, 8); x.fillStyle = "#8f3420"; x.fill(); ell(x, hx, hy - 1, 8, 4.5); x.fillStyle = "#5a1d10"; x.fill(); });
      ell(x, 100, 110, 88, 48);
      const body = x.createLinearGradient(0, 64, 0, 158);
      body.addColorStop(0, "#d9583a"); body.addColorStop(1, "#9a3420");
      x.fillStyle = body; x.fill();
      ell(x, 100, 106, 80, 41); x.fillStyle = "#f6efe2"; x.fill();
      ell(x, 100, 108, 74, 37);
      const inner = x.createLinearGradient(0, 72, 0, 144);
      inner.addColorStop(0, "#d8cbb4"); inner.addColorStop(1, "#efe6d6");
      x.fillStyle = inner; x.fill();
      x.strokeStyle = "rgba(255,255,255,0.5)"; x.lineWidth = 2;
      x.beginPath(); x.ellipse(100, 110, 88, 48, 0, Math.PI * 1.08, Math.PI * 1.45); x.stroke();
      return { cx: 100, cy: 108, rx: 66, ry: 32, gratin: true };
    }
    if (kind === "pizzaboard") {
      ell(x, 100, 116, 94, 54); x.fillStyle = "#6e4320"; x.fill();
      ell(x, 100, 110, 94, 54);
      const g = x.createLinearGradient(0, 56, 0, 164);
      g.addColorStop(0, "#c48a52"); g.addColorStop(1, "#8f5a2e");
      x.fillStyle = g; x.fill();
      x.strokeStyle = "rgba(90,50,20,0.25)"; x.lineWidth = 1;
      for (let i = 1; i < 6; i++) { ell(x, 100, 110, 94 - i * 14, 54 - i * 8); x.stroke(); }
      roundRect(x, 176, 100, 26, 12, 6); x.fillStyle = "#8f5a2e"; x.fill();
      return { cx: 100, cy: 106, rx: 76, ry: 42, pizza: true };
    }
    if (kind === "bowl") {
      // corps du bol
      const body = x.createLinearGradient(0, 96, 0, 168);
      body.addColorStop(0, pal.rim);
      body.addColorStop(1, shade(pal.edge, -0.15));
      x.fillStyle = body;
      x.beginPath();
      x.moveTo(22, 92);
      x.bezierCurveTo(26, 150, 70, 166, 100, 166);
      x.bezierCurveTo(130, 166, 174, 150, 178, 92);
      x.closePath();
      x.fill();
      if (pal.band) {
        x.strokeStyle = pal.band;
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(30, 118);
        x.bezierCurveTo(60, 140, 140, 140, 170, 118);
        x.stroke();
      }
      // reflet latéral
      x.fillStyle = "rgba(255,255,255,0.25)";
      x.beginPath();
      x.moveTo(34, 104);
      x.bezierCurveTo(38, 132, 52, 146, 62, 150);
      x.bezierCurveTo(48, 136, 42, 120, 40, 104);
      x.fill();
      // bord
      ell(x, 100, 92, 78, 34);
      x.fillStyle = pal.rim;
      x.fill();
      ell(x, 100, 93, 72, 30);
      const inner = x.createLinearGradient(0, 64, 0, 122);
      inner.addColorStop(0, shade(pal.edge, -0.2));
      inner.addColorStop(1, pal.well);
      x.fillStyle = inner;
      x.fill();
      return { cx: 100, cy: 95, rx: 66, ry: 27, bowl: true };
    }

    const deep = kind === "deep";
    ell(x, 100, 112, 90, 56);
    x.fillStyle = pal.edge;
    x.fill();
    ell(x, 100, 108, 90, 55);
    const rim = x.createRadialGradient(80, 80, 10, 100, 108, 95);
    rim.addColorStop(0, shade(pal.rim, 0.15));
    rim.addColorStop(1, pal.rim);
    x.fillStyle = rim;
    x.fill();
    if (pal.band) {
      ell(x, 100, 108, 82, 50);
      x.strokeStyle = pal.band;
      x.lineWidth = 2;
      x.stroke();
    }
    ell(x, 100, 110, deep ? 64 : 68, deep ? 38 : 41);
    const well = x.createRadialGradient(100, deep ? 96 : 104, 4, 100, 110, 70);
    well.addColorStop(0, pal.well);
    well.addColorStop(1, deep ? shade(pal.well, -0.18) : shade(pal.well, -0.06));
    x.fillStyle = well;
    x.fill();
    // reflet du bord
    x.strokeStyle = "rgba(255,255,255,0.55)";
    x.lineWidth = 2;
    x.beginPath();
    x.ellipse(100, 108, 86, 52, 0, Math.PI * 1.05, Math.PI * 1.5);
    x.stroke();
    return { cx: 100, cy: 106, rx: 54, ry: 32 };
  }

  function roundRect(x, X, Y, W, H, r) {
    x.beginPath();
    x.moveTo(X + r, Y);
    x.arcTo(X + W, Y, X + W, Y + H, r);
    x.arcTo(X + W, Y + H, X, Y + H, r);
    x.arcTo(X, Y + H, X, Y, r);
    x.arcTo(X, Y, X + W, Y, r);
    x.closePath();
  }

  /* ---------- sauces ---------- */
  function sauceColor(s, tech) {
    return s.look.color;
  }
  function drawBroth(x, area, s, R) {
    const col = s && s.look.color ? mix(s.look.color, "#e9c58a", s.id === "miso" ? 0.2 : 0.35) : "#e2c38f";
    ell(x, area.cx, area.cy + 2, area.rx, area.ry);
    const g = x.createRadialGradient(area.cx - 10, area.cy - 6, 2, area.cx, area.cy, area.rx);
    g.addColorStop(0, shade(col, 0.2));
    g.addColorStop(1, shade(col, -0.2));
    x.fillStyle = g;
    x.fill();
    // gouttes de gras
    for (let i = 0; i < 22; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * 0.85;
      const px = area.cx + Math.cos(a) * area.rx * d, py = area.cy + Math.sin(a) * area.ry * d;
      const rr = 1 + R() * 3.2;
      ell(x, px, py, rr, rr * 0.6);
      x.fillStyle = "rgba(255,214,120,0.45)";
      x.fill();
      ell(x, px - rr * 0.3, py - rr * 0.2, rr * 0.35, rr * 0.2);
      x.fillStyle = "rgba(255,255,255,0.6)";
      x.fill();
    }
  }
  function drawDipDish(x, area, s) {
    const px = area.cx + area.rx * 0.78, py = area.cy + area.ry * 0.62;
    ell(x, px, py + 3, 16, 8); x.fillStyle = "rgba(0,0,0,0.18)"; x.fill();
    ell(x, px, py, 16, 8); x.fillStyle = "#f8f6f1"; x.fill();
    ell(x, px, py + 0.5, 12.5, 5.8);
    const g = x.createRadialGradient(px - 4, py - 2, 1, px, py, 13);
    g.addColorStop(0, shade(s.look.color, 0.35)); g.addColorStop(1, s.look.color);
    x.fillStyle = g; x.fill();
    ell(x, px - 4, py - 1, 4, 1.4); x.fillStyle = "rgba(255,255,255,0.55)"; x.fill();
  }
  function drawSaucePool(x, area, s, R, under) {
    const col = s.look.color;
    if (under && s.look.thin) { drawDipDish(x, area, s); return; }
    if (under) {
      // grande virgule de sauce sous le plat
      x.save();
      x.lineCap = "round";
      x.strokeStyle = shade(col, -0.15);
      x.lineWidth = 22;
      x.beginPath();
      x.moveTo(area.cx - area.rx * 0.9, area.cy + area.ry * 0.35);
      x.bezierCurveTo(area.cx - 20, area.cy + area.ry * 0.9, area.cx + 30, area.cy + area.ry * 0.7, area.cx + area.rx * 0.85, area.cy + area.ry * 0.05);
      x.stroke();
      x.strokeStyle = col;
      x.lineWidth = 17;
      x.stroke();
      x.strokeStyle = `rgba(255,255,255,${0.25 * s.look.gloss + 0.1})`;
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(area.cx - area.rx * 0.75, area.cy + area.ry * 0.3);
      x.bezierCurveTo(area.cx - 20, area.cy + area.ry * 0.7, area.cx + 20, area.cy + area.ry * 0.55, area.cx + area.rx * 0.6, area.cy + area.ry * 0.05);
      x.stroke();
      x.restore();
      return;
    }
    // nappe (mijoté, curry)
    blob(x, area.cx, area.cy + 2, area.rx * 0.95, 14, 0.18, R);
    const g = x.createRadialGradient(area.cx - 12, area.cy - 8, 3, area.cx, area.cy, area.rx);
    g.addColorStop(0, shade(col, 0.18));
    g.addColorStop(1, shade(col, -0.18));
    x.fillStyle = g;
    x.fill();
    if (s.look.oily) for (let i = 0; i < 16; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * 0.85;
      ell(x, area.cx + Math.cos(a) * area.rx * d, area.cy + Math.sin(a) * area.ry * d, 1.5 + R() * 2.5, 1 + R() * 1.4);
      x.fillStyle = "rgba(255,140,40,0.55)";
      x.fill();
    }
    if (s.look.creamy) {
      x.strokeStyle = "rgba(255,250,235,0.55)";
      x.lineWidth = 2.5;
      x.beginPath();
      x.ellipse(area.cx + 8, area.cy + 4, area.rx * 0.55, area.ry * 0.4, 0.2, 0.2, 4.2);
      x.stroke();
    }
    gloss(x, area.cx - 10, area.cy - 4, area.rx * 0.7, area.ry * 0.6, 0.25 * s.look.gloss);
  }
  function drawDrizzle(x, cx, cy, w, s, R) {
    const col = s.look.color;
    x.save();
    x.lineCap = "round";
    x.lineJoin = "round";
    x.strokeStyle = shade(col, -0.2);
    x.lineWidth = s.look.thin ? 2.2 : 3.6;
    x.beginPath();
    const amp = w * 0.22, ph = R() * TAU;
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      const px = cx - w + k * w * 2;
      const py = cy + Math.sin(k * TAU * 1.5 + ph) * amp * (0.6 + 0.4 * Math.sin(k * Math.PI));
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.stroke();
    x.strokeStyle = col;
    x.lineWidth = s.look.thin ? 1.4 : 2.4;
    x.stroke();
    x.strokeStyle = "rgba(255,255,255,0.45)";
    x.lineWidth = 0.8;
    x.stroke();
    x.restore();
    if (s.look.flecks) for (let i = 0; i < 18; i++) {
      x.fillStyle = s.look.flecks;
      x.beginPath();
      x.arc(cx - w + R() * w * 2, cy + (R() - 0.5) * w * 0.6, 0.8 + R(), 0, TAU);
      x.fill();
    }
  }

  /* ---------- bases ---------- */
  function drawBase(x, b, area, R, kind, sauce) {
    const L = b.look;
    const cx = area.cx, cy = area.cy;
    switch (L.kind) {
      case "rice": {
        const rx = area.bowl ? area.rx * 0.92 : area.rx * 0.62, ry = area.bowl ? area.ry * 0.9 : area.ry * 0.62;
        const yy = area.bowl ? cy : cy - 2;
        ell(x, cx, yy, rx, ry);
        const g = x.createRadialGradient(cx - 8, yy - 10, 2, cx, yy, rx);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#e4ddcd");
        x.fillStyle = g;
        x.fill();
        for (let i = 0; i < 260; i++) {
          const a = R() * TAU, d = Math.sqrt(R());
          const px = cx + Math.cos(a) * rx * d * 0.96, py = yy + Math.sin(a) * ry * d * 0.96;
          const rot = R() * Math.PI;
          ell(x, px, py + 0.6, 2.6, 1.15, rot);
          x.fillStyle = "rgba(160,150,130,0.35)";
          x.fill();
          ell(x, px, py, 2.5, 1.1, rot);
          x.fillStyle = d < 0.5 ? "#fffdf6" : "#f3eee2";
          x.fill();
        }
        return [{ cx, cy: yy - 4, rx: rx * 0.7, ry: ry * 0.6 }];
      }
      case "noodles": {
        drawBroth(x, area, sauce, R);
        x.save();
        ell(x, area.cx, area.cy + 2, area.rx, area.ry);
        x.clip();
        for (let i = 0; i < 26; i++) {
          const y0 = cy - area.ry * 0.6 + R() * area.ry * 1.3;
          x.beginPath();
          x.moveTo(cx - area.rx, y0);
          for (let k = 0; k <= 8; k++) {
            const px = cx - area.rx + (k / 8) * area.rx * 2;
            x.lineTo(px, y0 + Math.sin(k * 1.6 + i) * 3.2);
          }
          x.strokeStyle = shade(L.color, -0.25);
          x.lineWidth = 3.4;
          x.stroke();
          x.strokeStyle = L.color;
          x.lineWidth = 2.4;
          x.stroke();
          x.strokeStyle = "rgba(255,255,255,0.4)";
          x.lineWidth = 0.7;
          x.stroke();
        }
        x.restore();
        return [{ cx: cx + 16, cy: cy - 4, rx: area.rx * 0.45, ry: area.ry * 0.5 }, { cx: cx - 22, cy: cy + 2, rx: 18, ry: 10 }];
      }
      case "flatnoodles":
      case "spaghetti": {
        const flat = L.kind === "flatnoodles";
        const rx = area.rx * 0.78, ry = area.ry * 0.78;
        ell(x, cx, cy + 4, rx, ry);
        x.fillStyle = "rgba(0,0,0,0.12)";
        x.fill();
        const tint = sauce && sauce.id !== "nosauce" && flat ? mix(L.color, sauce.look.color, 0.35) : L.color;
        for (let i = 0; i < (flat ? 22 : 48); i++) {
          const r1 = (0.25 + R() * 0.75);
          const a0 = R() * TAU;
          x.beginPath();
          x.ellipse(cx + (R() - 0.5) * 10, cy + (R() - 0.5) * 6, rx * r1, ry * r1, R() * 0.6 - 0.3, a0, a0 + 1.4 + R() * 2.4);
          x.strokeStyle = shade(tint, -0.28);
          x.lineWidth = flat ? 5.5 : 2.6;
          x.stroke();
          x.strokeStyle = tint;
          x.lineWidth = flat ? 4.2 : 1.8;
          x.stroke();
          x.strokeStyle = flat ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.3)";
          x.lineWidth = 0.6;
          x.stroke();
        }
        return [{ cx, cy: cy - 6, rx: rx * 0.55, ry: ry * 0.5 }];
      }
      case "tortilla": {
        const spots = [];
        for (let i = 0; i < 3; i++) {
          const tx = cx - 44 + i * 44, ty = cy + 6 - i * 2;
          x.save();
          x.translate(tx, ty);
          x.rotate(-0.25);
          // dos de la tortilla
          x.beginPath();
          x.ellipse(0, 4, 26, 20, 0, Math.PI * 0.05, Math.PI * 0.95);
          x.lineTo(-24, -2);
          x.closePath();
          const g = x.createLinearGradient(0, -10, 0, 26);
          g.addColorStop(0, shade(L.color, 0.1));
          g.addColorStop(1, shade(L.color, -0.2));
          x.fillStyle = g;
          x.fill();
          for (let k = 0; k < 9; k++) {
            ell(x, (R() - 0.5) * 40, 8 + R() * 12, 1.6 + R() * 2.2, 1 + R() * 1.4);
            x.fillStyle = "rgba(120,70,20,0.45)";
            x.fill();
          }
          x.restore();
          spots.push({ cx: tx, cy: ty - 2, rx: 20, ry: 7, taco: true });
        }
        return spots;
      }
      case "flatbread": {
        x.save();
        x.translate(cx - 30, cy - 4);
        x.rotate(-0.3);
        blob(x, 0, 0, 40, 12, 0.14, R);
        const g = x.createRadialGradient(-8, -8, 4, 0, 0, 44);
        g.addColorStop(0, shade(L.color, 0.15));
        g.addColorStop(1, shade(L.color, -0.18));
        x.fillStyle = g;
        x.fill();
        for (let k = 0; k < 14; k++) {
          const bx = (R() - 0.5) * 56, by = (R() - 0.5) * 36;
          ell(x, bx, by, 3 + R() * 5, 2 + R() * 3);
          x.fillStyle = L.char || R() < 0.5 ? "rgba(90,45,15,0.5)" : "rgba(255,240,210,0.5)";
          x.fill();
        }
        x.restore();
        return [{ cx: cx + 26, cy: cy + 4, rx: 36, ry: 20 }];
      }
      case "potatoes": {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + R() * 0.3;
          const px = cx + Math.cos(a) * area.rx * 0.6, py = cy + Math.sin(a) * area.ry * 0.62 + 4;
          blob(x, px, py, 9 + R() * 3, 7, 0.4, R);
          const g = x.createRadialGradient(px - 3, py - 3, 1, px, py, 12);
          g.addColorStop(0, "#ffe39a");
          g.addColorStop(0.7, L.color);
          g.addColorStop(1, "#b9802f");
          x.fillStyle = g;
          x.fill();
          crumb(x, px, py, 6, L.color, R);
        }
        return [{ cx, cy: cy - 2, rx: area.rx * 0.45, ry: area.ry * 0.42 }];
      }
      case "risotto":
      case "polenta": {
        const rx = area.rx * 0.82, ry = area.ry * 0.8;
        blob(x, cx, cy + 2, rx, 16, 0.1, R);
        const g = x.createRadialGradient(cx - 10, cy - 8, 2, cx, cy, rx);
        g.addColorStop(0, shade(L.color, 0.25));
        g.addColorStop(1, shade(L.color, -0.12));
        x.fillStyle = g;
        x.fill();
        if (L.kind === "risotto") for (let i = 0; i < 150; i++) {
          const a = R() * TAU, d = Math.sqrt(R());
          ell(x, cx + Math.cos(a) * rx * d * 0.9, cy + Math.sin(a) * ry * d * 0.9, 2.6, 1.3, R() * 3);
          x.fillStyle = R() < 0.5 ? "#fff8e6" : "#e8d9b0";
          x.fill();
        } else {
          x.strokeStyle = "rgba(255,255,255,0.5)";
          x.lineWidth = 3;
          x.beginPath();
          x.ellipse(cx, cy, rx * 0.5, ry * 0.45, 0, 0.3, 5.2);
          x.stroke();
        }
        gloss(x, cx - 6, cy - 4, rx * 0.6, ry * 0.5, 0.35);
        return [{ cx, cy: cy - 4, rx: rx * 0.55, ry: ry * 0.5 }];
      }
      case "leaves": {
        for (let i = 0; i < 34; i++) {
          const a = R() * TAU, d = Math.sqrt(R()) * 0.85;
          const px = cx + Math.cos(a) * area.rx * d * 0.85, py = cy + Math.sin(a) * area.ry * d * 0.85;
          leaf(x, px, py, 9 + R() * 7, R() * TAU, mix(L.color, R() < 0.3 ? "#9bd25b" : "#2f6b23", R() * 0.6));
        }
        return [{ cx, cy: cy - 4, rx: area.rx * 0.5, ry: area.ry * 0.45 }];
      }
      case "couscous": {
        const rx = area.rx * 0.85, ry = area.ry * 0.8;
        ell(x, cx, cy, rx, ry);
        const g = x.createRadialGradient(cx - 10, cy - 10, 2, cx, cy, rx);
        g.addColorStop(0, shade(L.color, 0.3)); g.addColorStop(1, shade(L.color, -0.15));
        x.fillStyle = g; x.fill();
        for (let i = 0; i < 420; i++) {
          const a = R() * TAU, d = Math.sqrt(R());
          x.fillStyle = R() < 0.5 ? shade(L.color, 0.35) : shade(L.color, -0.2);
          x.fillRect(cx + Math.cos(a) * rx * d * 0.95, cy + Math.sin(a) * ry * d * 0.95, 1.2, 1.2);
        }
        return [{ cx, cy: cy - 4, rx: rx * 0.6, ry: ry * 0.55 }];
      }
      case "soup": {
        drawBroth(x, area, sauce && sauce.id !== "nosauce" ? sauce : { id: "x", look: { color: L.color } }, R);
        if (area.gratinee) {
          // soupe à l'oignon : croûton recouvert de fromage gratiné qui déborde sur le bol
          blob(x, cx, cy, area.rx * 0.95, 24, 0.12, R);
          const g = x.createRadialGradient(cx - 12, cy - 10, 3, cx, cy, area.rx);
          g.addColorStop(0, "#f7d27a"); g.addColorStop(0.55, "#dc9a3e"); g.addColorStop(1, "#8f4a16");
          x.fillStyle = g; x.fill();
          for (let i = 0; i < 60; i++) { const a = R() * TAU, d = Math.sqrt(R()); ell(x, cx + Math.cos(a) * area.rx * d * 0.85, cy + Math.sin(a) * area.ry * d * 0.85, 1.5 + R() * 4, 1 + R() * 2.5); x.fillStyle = R() < 0.5 ? "rgba(90,35,8,0.55)" : "rgba(255,238,180,0.6)"; x.fill(); }
          gloss(x, cx - 14, cy - 10, area.rx * 0.4, area.ry * 0.3, 0.35);
          return [];
        }
        return [{ cx, cy: cy - 2, rx: area.rx * 0.5, ry: area.ry * 0.5 }];
      }
      case "penne": {
        const rx = area.rx * 0.8, ry = area.ry * 0.75;
        const tint = sauce && sauce.id !== "nosauce" && !sauce.look.creamy ? mix(L.color, sauce.look.color, 0.45) : sauce && sauce.look.creamy ? mix(L.color, sauce.look.color, 0.4) : L.color;
        for (let i = 0; i < 34; i++) {
          const a = R() * TAU, d = Math.sqrt(R());
          const px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d;
          x.save(); x.translate(px, py); x.rotate(R() * Math.PI);
          roundRect(x, -9, -3.6, 18, 7.2, 2.5);
          const g = x.createLinearGradient(0, -4, 0, 4);
          g.addColorStop(0, shade(tint, 0.25)); g.addColorStop(1, shade(tint, -0.25));
          x.fillStyle = g; x.fill();
          x.strokeStyle = "rgba(120,80,20,0.35)"; x.lineWidth = 0.6;
          for (let k = -6; k <= 6; k += 3) { x.beginPath(); x.moveTo(k, -3.4); x.lineTo(k + 2, 3.4); x.stroke(); }
          ell(x, 9, 0, 1.6, 3.4); x.fillStyle = shade(tint, -0.45); x.fill();
          x.restore();
        }
        return [{ cx, cy: cy - 4, rx: rx * 0.55, ry: ry * 0.5 }];
      }
      case "gnocchi": {
        const rx = area.rx * 0.78, ry = area.ry * 0.72;
        for (let i = 0; i < 24; i++) {
          const a = R() * TAU, d = Math.sqrt(R());
          const px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d;
          x.save(); x.translate(px, py); x.rotate(R() * 0.8 - 0.4);
          ell(x, 0, 0, 7, 5);
          const g = x.createRadialGradient(-2, -2, 0.5, 0, 0, 8);
          g.addColorStop(0, shade(L.color, 0.3)); g.addColorStop(1, shade(L.color, -0.2));
          x.fillStyle = g; x.fill();
          x.strokeStyle = "rgba(150,110,50,0.5)"; x.lineWidth = 0.7;
          for (let k = -4; k <= 4; k += 2) { x.beginPath(); x.moveTo(k, -4); x.quadraticCurveTo(k + 1, 0, k, 4); x.stroke(); }
          x.restore();
        }
        return [{ cx, cy: cy - 4, rx: rx * 0.55, ry: ry * 0.5 }];
      }
      case "lasagne": {
        // une part de lasagnes : dessus gratiné et tranche en couches
        const X0 = cx - 40, Y0 = cy - 22, Wd = 80, Hd = 34, depth = 22;
        const layers = ["#f1d48a", "#8a3a1e", "#f7f0de", "#f1d48a", "#8a3a1e", "#f7f0de", "#f1d48a"];
        layers.forEach((c, i) => { x.fillStyle = c; x.fillRect(X0, Y0 + Hd + i * (depth / layers.length), Wd, depth / layers.length + 0.5); });
        x.fillStyle = "rgba(0,0,0,0.15)"; x.fillRect(X0, Y0 + Hd + depth - 3, Wd, 3);
        x.beginPath(); x.moveTo(X0, Y0 + Hd); x.lineTo(X0 + 10, Y0); x.lineTo(X0 + Wd + 10, Y0); x.lineTo(X0 + Wd, Y0 + Hd); x.closePath();
        const g = x.createLinearGradient(0, Y0, 0, Y0 + Hd);
        g.addColorStop(0, "#e9a84a"); g.addColorStop(1, "#c8782a");
        x.fillStyle = g; x.fill();
        for (let i = 0; i < 26; i++) { ell(x, X0 + 8 + R() * (Wd - 4), Y0 + 4 + R() * (Hd - 8), 2 + R() * 3, 1.4 + R() * 2); x.fillStyle = R() < 0.5 ? "rgba(120,50,10,0.45)" : "rgba(255,220,150,0.5)"; x.fill(); }
        return [{ cx: cx + 5, cy: Y0 + Hd / 2, rx: 30, ry: 10, top: true }];
      }
      case "pizza": {
        const rx = area.rx * 0.98, ry = area.ry * 0.98;
        blob(x, cx, cy + 3, rx, 22, 0.05, R); x.fillStyle = shade(L.color, -0.35); x.fill();
        blob(x, cx, cy, rx, 22, 0.05, R);
        const g = x.createRadialGradient(cx, cy, rx * 0.7, cx, cy - 4, rx);
        g.addColorStop(0, shade(L.color, 0.15)); g.addColorStop(0.75, shade(L.color, 0.05)); g.addColorStop(1, shade(L.color, -0.2));
        x.fillStyle = g; x.fill();
        // cornicione : bulles et taches « léopard »
        for (let i = 0; i < 40; i++) { const a = R() * TAU; const k = 0.86 + R() * 0.1; ell(x, cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, 1.5 + R() * 3.5, 1.2 + R() * 2.2); x.fillStyle = R() < 0.7 ? "rgba(50,22,8,0.7)" : "rgba(255,240,200,0.6)"; x.fill(); }
        const sc = sauce && sauce.id !== "nosauce" ? sauce.look.color : "#c62828";
        blob(x, cx, cy, rx * 0.8, 26, 0.12, R);
        const sg = x.createRadialGradient(cx - 10, cy - 8, 2, cx, cy, rx * 0.8);
        sg.addColorStop(0, shade(sc, 0.15)); sg.addColorStop(1, shade(sc, -0.15));
        x.fillStyle = sg; x.fill();
        return [{ cx, cy, rx: rx * 0.55, ry: ry * 0.55, pizza: true }];
      }
      case "galette": {
        x.save(); x.translate(cx, cy);
        x.beginPath(); x.moveTo(-50, -2); x.lineTo(0, -30); x.lineTo(50, -2); x.lineTo(0, 26); x.closePath();
        const g = x.createLinearGradient(0, -30, 0, 26);
        g.addColorStop(0, shade(L.color, 0.15)); g.addColorStop(1, shade(L.color, -0.15));
        x.fillStyle = g; x.fill();
        for (let i = 0; i < 40; i++) { ell(x, (R() - 0.5) * 80, (R() - 0.5) * 40, 1.5 + R() * 3, 1 + R() * 2); x.fillStyle = R() < 0.6 ? "rgba(70,35,10,0.45)" : "rgba(220,170,110,0.4)"; x.fill(); }
        // fenêtre centrale (bords repliés)
        x.beginPath(); x.moveTo(-26, -2); x.lineTo(0, -16); x.lineTo(26, -2); x.lineTo(0, 12); x.closePath();
        x.fillStyle = "#f6e3a8"; x.fill();
        x.strokeStyle = shade(L.color, -0.35); x.lineWidth = 1.5; x.stroke();
        x.restore();
        return [{ cx, cy: cy - 2, rx: 18, ry: 9 }];
      }
      case "pancakes": {
        for (let i = 0; i < 4; i++) {
          ell(x, cx - 42, cy + 10 - i * 3, 22, 13);
          x.fillStyle = i % 2 ? shade(L.color, -0.06) : L.color;
          x.fill();
          x.strokeStyle = "rgba(160,120,60,0.4)";
          x.lineWidth = 1;
          x.stroke();
        }
        for (let k = 0; k < 6; k++) {
          ell(x, cx - 42 + (R() - 0.5) * 26, cy - 2 + (R() - 0.5) * 12, 2, 1.3);
          x.fillStyle = "rgba(170,110,40,0.4)";
          x.fill();
        }
        return [{ cx: cx + 18, cy: cy + 2, rx: 34, ry: 20 }];
      }
    }
    return [{ cx, cy, rx: area.rx * 0.6, ry: area.ry * 0.6 }];
  }

  function leaf(x, px, py, s, rot, col) {
    x.save();
    x.translate(px, py);
    x.rotate(rot);
    x.beginPath();
    x.moveTo(-s, 0);
    x.quadraticCurveTo(0, -s * 0.7, s, 0);
    x.quadraticCurveTo(0, s * 0.7, -s, 0);
    const g = x.createLinearGradient(0, -s * 0.6, 0, s * 0.6);
    g.addColorStop(0, shade(col, 0.25));
    g.addColorStop(1, shade(col, -0.2));
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = shade(col, 0.4);
    x.lineWidth = 0.7;
    x.beginPath();
    x.moveTo(-s * 0.9, 0);
    x.lineTo(s * 0.9, 0);
    x.stroke();
    x.restore();
  }

  /* ---------- plats « montés » : sandwich, burger, baguette ---------- */
  function fillingColors(r) {
    const out = [];
    const p = ING[r.proteine];
    if (p && p.look.kind !== "none") out.push(p.look.kind === "egg" ? "#fff3c4" : techColor(p.look, r.tech));
    (r.legumes || []).forEach((v) => ING[v] && out.push(ING[v].look.color || "#5fae3c"));
    (r.garnitures || []).forEach((g) => ING[g] && ING[g].look.color && out.push(ING[g].look.color));
    const s = ING[r.sauce];
    if (s && s.id !== "nosauce") out.splice(1, 0, s.look.color);
    if (!out.length) out.push("#5fae3c");
    return out;
  }
  function drawSandwich(x, r, area, R) {
    const L = ING[r.base].look;
    const cols = fillingColors(r);
    const garn = (r.garnitures || []).map((g) => ING[g]).filter(Boolean);
    const toasted = r.tech === "roti" || r.tech === "grille";
    const gratine = toasted && (r.sauce === "bechamel" || garn.some((g) => ["grated", "melted"].includes(g.look.kind)));
    const egg = (r.garnitures || []).includes("oeufmollet");
    // un demi-sandwich triangulaire en vue 3/4 : face du dessus + tranche avant en couches
    const half = (ox, oy, rot, flip) => {
      x.save(); x.translate(ox, oy); x.rotate(rot); if (flip) x.scale(-1, 1);
      const w = 92, h = 70;
      const T = 14 + cols.length * 5;              // épaisseur
      // tranche (face coupée), en couches
      x.save();
      x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.lineTo(w / 2, T); x.lineTo(-w / 2, T); x.closePath(); x.clip();
      let y = T;
      const band = (c, hh, wave) => {
        x.beginPath(); x.moveTo(-w / 2, y);
        for (let k = 0; k <= 10; k++) x.lineTo(-w / 2 + (k / 10) * w, y - hh + (wave ? Math.sin(k * 1.7 + R() * 2) * 1.4 : 0));
        x.lineTo(w / 2, y); x.closePath(); x.fillStyle = c; x.fill(); y -= hh;
      };
      band(L.color, 7);
      cols.forEach((c) => band(c, 5, true));
      band(L.color, 7 + 2);
      x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(-w / 2, T - 2, w, 2);
      for (let k = 0; k < 40; k++) { x.fillStyle = "rgba(190,150,90,0.35)"; x.fillRect(-w / 2 + R() * w, R() * T, 1.2, 1.2); }
      x.restore();
      x.strokeStyle = L.crust; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w / 2, T); x.stroke();
      // face du dessus (triangle), avec croûte
      x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.lineTo(-w / 2 + 8, -h); x.closePath();
      x.fillStyle = L.crust; x.fill();
      x.beginPath(); x.moveTo(-w / 2 + 5, -2); x.lineTo(w / 2 - 9, -2); x.lineTo(-w / 2 + 11, -h + 11); x.closePath();
      const top = x.createLinearGradient(-w / 2, -h, w / 2, 0);
      if (gratine) { top.addColorStop(0, "#f2c56a"); top.addColorStop(1, "#c9832e"); }
      else if (toasted) { top.addColorStop(0, "#f0c98a"); top.addColorStop(1, "#d39a55"); }
      else { top.addColorStop(0, shade(L.color, 0.18)); top.addColorStop(1, shade(L.color, -0.05)); }
      x.fillStyle = top; x.fill();
      if (gratine) for (let k = 0; k < 26; k++) { ell(x, -w / 2 + 14 + R() * 40, -6 - R() * (h - 26), 1.5 + R() * 3, 1 + R() * 2); x.fillStyle = R() < 0.5 ? "rgba(120,50,10,0.45)" : "rgba(255,236,170,0.6)"; x.fill(); }
      else if (toasted) { x.save(); x.clip(); x.strokeStyle = "rgba(110,55,15,0.35)"; x.lineWidth = 4; for (let k = -2; k < 5; k++) { x.beginPath(); x.moveTo(-w / 2 + k * 18, 0); x.lineTo(-w / 2 + k * 18 + 40, -h); x.stroke(); } x.restore(); }
      else for (let k = 0; k < 50; k++) { x.fillStyle = "rgba(200,165,110,0.35)"; x.fillRect(-w / 2 + 10 + R() * 50, -6 - R() * (h - 20), 1.3, 1.3); }
      x.restore();
    };
    half(area.cx - 24, area.cy + 8, -0.06, false);
    half(area.cx + 30, area.cy + 30, 0.05, true);
    if (egg) drawSoftEgg(x, area.cx - 30, area.cy - 24, 1.25);
  }
  function drawBurger(x, r, area, R) {
    x.save(); x.translate(area.cx, area.cy + 10); x.scale(1.35, 1.35); x.translate(-area.cx, -area.cy - 10);
    drawBurgerInner(x, r, area, R);
    x.restore();
  }
  function drawBurgerInner(x, r, area, R) {
    const cx = area.cx, base = area.cy + 26;
    const p = ING[r.proteine];
    const bun = ING[r.base].look.color;
    // pain du bas
    ell(x, cx, base, 44, 12); x.fillStyle = shade(bun, -0.2); x.fill();
    ell(x, cx, base - 4, 44, 11); x.fillStyle = "#f3d9a8"; x.fill();
    // steak (ou poulet pané)
    const pc = p && p.look.kind !== "none" ? techColor(p.look, r.tech) : "#6b3f22";
    ell(x, cx, base - 10, 46, 11); x.fillStyle = shade(pc, -0.3); x.fill();
    ell(x, cx, base - 13, 45, 10);
    const pg = x.createLinearGradient(0, base - 24, 0, base - 3);
    pg.addColorStop(0, shade(pc, 0.1)); pg.addColorStop(1, shade(pc, -0.25));
    x.fillStyle = pg; x.fill();
    if (r.tech === "frit") crumb(x, cx, base - 13, 30, pc, R);
    else for (let i = 0; i < 30; i++) { ell(x, cx + (R() - 0.5) * 80, base - 13 + (R() - 0.5) * 12, 1.5, 1); x.fillStyle = "rgba(40,15,5,0.5)"; x.fill(); }
    // fromage fondu
    const cheese = (r.garnitures || []).map((g) => ING[g]).find((g) => g && g.look.kind === "melted");
    let top = base - 20;
    if (cheese) {
      x.fillStyle = cheese.look.color;
      x.beginPath(); x.moveTo(cx - 44, top); x.lineTo(cx + 44, top - 2);
      for (let k = 0; k < 5; k++) { const px = cx + 40 - k * 20; x.lineTo(px, top + 6 + (k % 2) * 7); x.lineTo(px - 10, top + 2); }
      x.lineTo(cx - 44, top + 3); x.closePath(); x.fill();
      top -= 3;
    }
    // tomate et sauce
    if ((r.legumes || []).includes("tomate")) { ell(x, cx, top - 2, 38, 6); x.fillStyle = "#e3342f"; x.fill(); ell(x, cx, top - 3, 32, 4); x.fillStyle = "#ff6b5b"; x.fill(); top -= 6; }
    (r.legumes || []).filter((v) => v !== "tomate").forEach((v) => { x.fillStyle = ING[v].look.color; for (let k = 0; k < 8; k++) { ell(x, cx - 36 + k * 10, top - 1, 6, 3); x.fill(); } top -= 4; });
    const s = ING[r.sauce];
    if (s && s.id !== "nosauce") { x.fillStyle = s.look.color; for (let k = 0; k < 6; k++) { ell(x, cx - 30 + k * 12, top, 7, 3); x.fill(); } }
    // pain du haut, brillant et sésame
    x.beginPath(); x.ellipse(cx, top - 4, 46, 30, 0, Math.PI, 0); x.closePath();
    const bg = x.createRadialGradient(cx - 14, top - 26, 4, cx, top - 6, 50);
    bg.addColorStop(0, shade(bun, 0.35)); bg.addColorStop(0.6, bun); bg.addColorStop(1, shade(bun, -0.3));
    x.fillStyle = bg; x.fill();
    for (let i = 0; i < 22; i++) { const a = Math.PI + 0.25 + R() * (Math.PI - 0.5), d = 0.3 + R() * 0.6; ell(x, cx + Math.cos(a) * 42 * d, top - 4 + Math.sin(a) * 26 * d, 1.6, 0.9, R() * 3); x.fillStyle = "#fbf1d6"; x.fill(); }
    gloss(x, cx - 12, top - 22, 22, 9, 0.45);
  }
  function drawBaguette(x, r, area, R) {
    const L = ING[r.base].look;
    const cols = fillingColors(r);
    x.save(); x.translate(area.cx, area.cy + 4); x.rotate(-0.22);
    // dessous
    roundRect(x, -78, -10, 156, 20, 10); x.fillStyle = shade(L.color, -0.12); x.fill(); roundRect(x, -74, -10, 148, 6, 3); x.fillStyle = L.crumb; x.fill();
    // garnitures qui dépassent
    cols.forEach((c, i) => { x.fillStyle = c; roundRect(x, -76 + (i % 2) * 3, -12 - i * 5, 152 - (i % 2) * 6, 9, 4.5); x.fill(); x.fillStyle = "rgba(255,255,255,0.18)"; x.fillRect(-70, -12 - i * 5, 140, 1.2); });
    // légumes en bâtonnets et herbes qui dépassent (bánh mì, hot-dog garni)
    (r.legumes || []).forEach((v, i) => {
      const c = ING[v] && ING[v].look.color; if (!c) return;
      for (let k = 0; k < 4; k++) { x.save(); x.translate(-60 + k * 38 + i * 9, -14 - cols.length * 2.5); x.rotate(-0.25 + R() * 0.5); roundRect(x, -2, -12, 4, 18, 2); x.fillStyle = c; x.fill(); x.restore(); }
    });
    (r.garnitures || []).filter((g) => ING[g] && ING[g].look.kind === "herb").forEach((g) => {
      for (let k = 0; k < 5; k++) leaf(x, -58 + k * 28 + R() * 8, -20 - cols.length * 4, 5, -1.2 + R() * 0.8, ING[g].look.color);
    });
    // dessus avec grignes
    x.beginPath(); x.ellipse(0, -14 - cols.length * 5, 78, 18, 0, Math.PI, 0); x.closePath();
    const g = x.createLinearGradient(0, -40, 0, -10);
    g.addColorStop(0, shade(L.color, 0.2)); g.addColorStop(1, shade(L.color, -0.15));
    x.fillStyle = g; x.fill();
    for (let k = -3; k <= 3; k++) { x.save(); x.translate(k * 20, -24 - cols.length * 5); x.rotate(-0.5); ell(x, 0, 0, 9, 2.5); x.fillStyle = L.crumb; x.fill(); x.restore(); }
    gloss(x, -20, -28 - cols.length * 5, 40, 6, 0.35);
    x.restore();
  }

  /* ---------- protéines ---------- */
  function drawProtein(x, p, tech, spot0, R, sauce) {
    let spot = spot0;
    if (!p || p.look.kind === "none") return;
    const L = p.look;
    const col = tech === "mijote" && sauce && sauce.id !== "nosauce" ? mix(techColor(L, tech), sauce.look.color, 0.35) : techColor(L, tech);
    const { cx, cy } = spot;
    const marks = tech === "grille";
    const fried = tech === "frit";
    const shiny = tech === "vapeur" || tech === "flambe" || tech === "mijote";

    const piece = (fn) => { x.save(); fn(); x.restore(); };
    let kindDraw = L.kind;
    if ((tech === "mijote" && kindDraw !== "chashu" || spot.small) && ["slices", "chops", "duck", "chashu"].includes(kindDraw)) kindDraw = "chunks";
    if (tech === "cru" && kindDraw === "tuna") kindDraw = "cubes";
    if (kindDraw === "lardons") { kindDraw = "cubes"; spot = { ...spot, small: true }; }
    switch (kindDraw) {
      case "chunks":
      case "cubes": {
        const cubes = kindDraw === "cubes";
        const small = spot.small || (tech === "mijote" && L.kind !== "chunks" && L.kind !== "cubes");
        const n = small ? 9 : cubes ? 6 : 7;
        for (let i = 0; i < n; i++) {
          const px = cx + (R() - 0.5) * spot.rx * 1.3, py = cy + (R() - 0.5) * spot.ry * 1.2;
          const s = (small ? 5.5 : cubes ? 8 : 9) + R() * (small ? 2 : 3);
          piece(() => {
            if (cubes) {
              // petit cube en 3/4
              x.fillStyle = shade(col, -0.25);
              x.beginPath();
              x.moveTo(px - s, py - s * 0.3); x.lineTo(px, py + s * 0.2); x.lineTo(px, py + s * 1.0); x.lineTo(px - s, py + s * 0.5);
              x.fill();
              x.fillStyle = shade(col, -0.12);
              x.beginPath();
              x.moveTo(px + s, py - s * 0.3); x.lineTo(px, py + s * 0.2); x.lineTo(px, py + s * 1.0); x.lineTo(px + s, py + s * 0.5);
              x.fill();
              x.fillStyle = shade(col, 0.12);
              x.beginPath();
              x.moveTo(px - s, py - s * 0.3); x.lineTo(px, py - s * 0.8); x.lineTo(px + s, py - s * 0.3); x.lineTo(px, py + s * 0.2);
              x.fill();
            } else {
              blob(x, px, py, s, 7, 0.45, R);
              const g = x.createRadialGradient(px - 3, py - 4, 1, px, py, s * 1.3);
              g.addColorStop(0, shade(col, 0.25));
              g.addColorStop(1, shade(col, -0.25));
              x.fillStyle = g;
              x.fill();
            }
            if (fried) crumb(x, px, py, s * 0.8, col, R);
            if (marks) { x.save(); blob(x, px, py, s, 7, 0.45, R); x.clip(); grillMarks(x, px, py, s); x.restore(); }
            if (shiny) gloss(x, px, py, s * 0.8, s * 0.55, 0.4);
          });
        }
        break;
      }
      case "slices":
      case "duck":
      case "chashu": {
        const n = L.kind === "chashu" ? 3 : 5;
        for (let i = 0; i < n; i++) {
          const a = -0.6 + (i / (n - 1)) * 1.2;
          const px = cx - spot.rx * 0.55 + (i / (n - 1)) * spot.rx * 1.1, py = cy + Math.sin(a * 2) * 3;
          piece(() => {
            x.translate(px, py);
            x.rotate(a * 0.5);
            if (L.kind === "chashu") {
              ell(x, 0, 0, 15, 11);
              x.fillStyle = shade(col, -0.35);
              x.fill();
              ell(x, 0, -1, 13, 9.5);
              x.fillStyle = "#f7e4c8";
              x.fill();
              ell(x, 0, -1, 10, 7);
              x.fillStyle = col;
              x.fill();
              x.strokeStyle = "rgba(255,240,220,0.6)";
              x.lineWidth = 1;
              x.beginPath();
              x.ellipse(0, -1, 6, 4, 0.4, 0.5, 4);
              x.stroke();
              gloss(x, 0, -2, 10, 6, 0.45);
            } else {
              roundRect(x, -7, -16, 14, 32, 5);
              x.fillStyle = L.kind === "duck" ? L.skin : shade(col, -0.2);
              x.fill();
              roundRect(x, -5, -14, 11, 28, 4);
              const inside = tech === "cru" ? L.raw : (L.inside && tech !== "mijote" ? L.inside : col);
              const g = x.createLinearGradient(-5, 0, 6, 0);
              g.addColorStop(0, col);
              g.addColorStop(0.4, inside);
              g.addColorStop(1, inside);
              x.fillStyle = g;
              x.fill();
              if (marks) { x.save(); roundRect(x, -7, -16, 14, 32, 5); x.clip(); grillMarks(x, 0, 0, 14); x.restore(); }
              gloss(x, 0, -4, 6, 12, shiny || L.kind === "duck" ? 0.5 : 0.25);
            }
          });
        }
        break;
      }
      case "fish":
      case "tuna": {
        if (tech === "cru") {
          for (let i = 0; i < 5; i++) {
            const px = cx - 24 + i * 12, py = cy + (i % 2) * 3;
            piece(() => {
              x.translate(px, py);
              x.rotate(-0.4);
              roundRect(x, -6, -12, 12, 24, 3);
              const g = x.createLinearGradient(-6, 0, 6, 0);
              g.addColorStop(0, shade(L.raw, -0.1));
              g.addColorStop(1, shade(L.raw, 0.15));
              x.fillStyle = g;
              x.fill();
              if (L.stripe) {
                x.strokeStyle = L.stripe;
                x.lineWidth = 1.3;
                for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(-6, k * 5); x.lineTo(6, k * 5 - 4); x.stroke(); }
              }
              gloss(x, -1, -4, 5, 9, 0.5);
            });
          }
        } else {
          piece(() => {
            x.translate(cx, cy);
            x.rotate(-0.15);
            roundRect(x, -26, -12, 52, 26, 8);
            x.fillStyle = shade(col, -0.3);
            x.fill();
            roundRect(x, -25, -14, 50, 24, 8);
            const g = x.createLinearGradient(0, -14, 0, 12);
            g.addColorStop(0, shade(col, 0.15));
            g.addColorStop(1, col);
            x.fillStyle = g;
            x.fill();
            if (L.stripe) {
              x.strokeStyle = rgba(L.stripe.replace("#", "#"), 0.8);
              x.lineWidth = 1.5;
              for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(-20 + k * 7, -12); x.quadraticCurveTo(-14 + k * 7, 0, -20 + k * 7, 10); x.stroke(); }
            }
            if (L.kind === "tuna") { x.fillStyle = "rgba(255,190,190,0.4)"; roundRect(x, -25, -3, 50, 6, 3); x.fill(); }
            if (marks) { x.save(); roundRect(x, -25, -14, 50, 24, 8); x.clip(); grillMarks(x, 0, 0, 26); x.restore(); }
            if (fried) crumb(x, 0, 0, 22, col, R);
            gloss(x, -6, -6, 20, 7, 0.45);
          });
        }
        break;
      }
      case "ham": {
        for (let i = 0; i < 3; i++) {
          piece(() => {
            x.translate(cx - 16 + i * 16, cy + (i % 2) * 3);
            x.rotate(-0.3 + i * 0.3);
            x.beginPath();
            for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU; const rr = 13 + Math.sin(k * 2.3) * 2; k ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.6) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.6); }
            x.closePath();
            x.fillStyle = "#fbe8e0"; x.fill();
            x.beginPath(); x.ellipse(0, 0, 11, 6.5, 0, 0, TAU);
            const g = x.createRadialGradient(-3, -2, 1, 0, 0, 12);
            g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.15));
            x.fillStyle = g; x.fill();
            gloss(x, -2, -2, 7, 3, 0.4);
          });
        }
        break;
      }
      case "sausage": {
        const n = L.thin ? 4 : 3;
        for (let i = 0; i < n; i++) {
          piece(() => {
            x.translate(cx - (n - 1) * 8 + i * 16, cy + (i % 2) * 4);
            x.rotate(0.5 + i * 0.12);
            const w = L.thin ? 4.5 : 6.5;
            roundRect(x, -20, -w, 40, w * 2, w);
            const g = x.createLinearGradient(0, -w, 0, w);
            g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.3));
            x.fillStyle = g; x.fill();
            if (marks) { x.save(); roundRect(x, -20, -w, 40, w * 2, w); x.clip(); grillMarks(x, 0, 0, 16); x.restore(); }
            gloss(x, -4, -w * 0.4, 14, w * 0.35, 0.5);
          });
        }
        break;
      }
      case "shrimp": {
        for (let i = 0; i < 5; i++) {
          const px = cx - 26 + i * 13, py = cy + (i % 2 ? -4 : 3);
          piece(() => {
            x.translate(px, py);
            x.rotate(R() * 0.6 - 0.3);
            x.lineCap = "round";
            x.strokeStyle = shade(col, -0.2);
            x.lineWidth = 8;
            x.beginPath();
            x.arc(0, 0, 7, 0.4, Math.PI * 1.6);
            x.stroke();
            x.strokeStyle = col;
            x.lineWidth = 6;
            x.stroke();
            x.strokeStyle = "rgba(255,255,255,0.7)";
            x.lineWidth = 1;
            for (let k = 0; k < 4; k++) { const a = 0.6 + k * 0.6; x.beginPath(); x.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); x.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); x.stroke(); }
            x.fillStyle = shade(col, -0.3);
            x.beginPath();
            x.moveTo(Math.cos(0.4) * 7, Math.sin(0.4) * 7);
            x.lineTo(Math.cos(0.4) * 7 + 6, Math.sin(0.4) * 7 + 2);
            x.lineTo(Math.cos(0.4) * 7 + 2, Math.sin(0.4) * 7 + 6);
            x.fill();
            if (fried) crumb(x, 0, 0, 7, col, R);
          });
        }
        break;
      }
      case "egg": {
        if (tech === "saute" || tech === "frit" || tech === "grille") {
          piece(() => {
            blob(x, cx, cy, 22, 10, 0.3, R);
            x.fillStyle = "#fffdf7";
            x.fill();
            if (tech === "frit") { x.strokeStyle = "#c98a3c"; x.lineWidth = 2; x.stroke(); }
            ell(x, cx + 2, cy - 2, 8, 6.5);
            const g = x.createRadialGradient(cx, cy - 4, 1, cx + 2, cy - 2, 9);
            g.addColorStop(0, "#ffd24d");
            g.addColorStop(1, "#f29d0a");
            x.fillStyle = g;
            x.fill();
            gloss(x, cx + 1, cy - 4, 5, 3, 0.8);
          });
        } else drawSoftEgg(x, cx, cy, 1.2);
        break;
      }
      case "chops": {
        for (let i = 0; i < 3; i++) {
          piece(() => {
            x.translate(cx - 18 + i * 18, cy + (i % 2) * 4);
            x.rotate(-0.5 + i * 0.3);
            x.fillStyle = "#f4ecd8";
            roundRect(x, -2, -22, 4, 16, 2);
            x.fill();
            blob(x, 0, 4, 12, 9, 0.25, R);
            x.fillStyle = shade(col, -0.2);
            x.fill();
            blob(x, 0, 3, 9, 9, 0.2, R);
            x.fillStyle = tech === "cru" ? L.raw : "#c4555a";
            x.fill();
            if (marks) { x.save(); blob(x, 0, 4, 12, 9, 0.25, R); x.clip(); grillMarks(x, 0, 4, 12); x.restore(); }
            gloss(x, -2, 0, 8, 5, 0.35);
          });
        }
        break;
      }
      case "chickpeas": {
        const balls = tech === "frit";
        const n = balls ? 6 : 26;
        for (let i = 0; i < n; i++) {
          const a = R() * TAU, d = Math.sqrt(R()) * (balls ? 0.75 : 1);
          const px = cx + Math.cos(a) * spot.rx * d, py = cy + Math.sin(a) * spot.ry * d;
          const s = balls ? 9 : 3.2;
          ell(x, px, py, s, s * 0.88);
          const g = x.createRadialGradient(px - s * 0.3, py - s * 0.4, 0.5, px, py, s);
          g.addColorStop(0, shade(col, 0.3));
          g.addColorStop(1, shade(col, -0.3));
          x.fillStyle = g;
          x.fill();
          if (balls) {
            crumb(x, px, py, s * 0.8, col, R);
            ell(x, px + 2, py + 2, s * 0.35, s * 0.25);
            x.fillStyle = "rgba(90,140,50,0.7)";
            x.fill();
          }
        }
        break;
      }
    }
  }

  function drawSoftEgg(x, cx, cy, k = 1) {
    for (let i = 0; i < 2; i++) {
      const px = cx + (i ? 9 : -9) * k, py = cy + (i ? 2 : 0) * k;
      ell(x, px, py, 10 * k, 8 * k, i ? 0.3 : -0.3);
      x.fillStyle = "#e7d3a6";
      x.fill();
      ell(x, px, py - 1 * k, 9.5 * k, 7.3 * k, i ? 0.3 : -0.3);
      x.fillStyle = "#fffaf0";
      x.fill();
      ell(x, px, py - 1 * k, 5.5 * k, 4.6 * k);
      const g = x.createRadialGradient(px - 1, py - 2, 0.5, px, py - 1, 6 * k);
      g.addColorStop(0, "#ffb733");
      g.addColorStop(0.7, "#f08c00");
      g.addColorStop(1, "#d97000");
      x.fillStyle = g;
      x.fill();
      gloss(x, px - 1, py - 3, 3 * k, 2 * k, 0.8);
    }
  }

  /* ---------- légumes ---------- */
  function drawVeg(x, v, cx, cy, spread, R) {
    const L = v.look;
    const n = { olives: 7, peas: 16, tomato: 5, rings: 4, strips: 7, mushroom: 5, rounds: 5, avocado: 1, julienne: 12, broccoli: 4, wilted: 6, kernels: 22, shreds: 16, beans: 18, cubes2: 7 }[L.kind] || 5;
    const pos = () => [cx + (R() - 0.5) * spread * 2, cy + (R() - 0.5) * spread * 1.2];
    if (L.kind === "avocado") {
      x.save();
      x.translate(cx, cy);
      for (let i = 0; i < 5; i++) {
        x.save();
        x.rotate(-0.5 + i * 0.22);
        ell(x, 14, 0, 14, 4.5);
        const g = x.createLinearGradient(0, -4, 0, 4);
        g.addColorStop(0, "#d8e98a");
        g.addColorStop(1, L.color);
        x.fillStyle = g;
        x.fill();
        x.strokeStyle = "#3b5a1c";
        x.lineWidth = 1.4;
        x.beginPath();
        x.ellipse(14, 0, 14, 4.5, 0, 0.2, Math.PI - 0.2);
        x.stroke();
        x.restore();
      }
      x.restore();
      return;
    }
    for (let i = 0; i < n; i++) {
      const [px, py] = pos();
      x.save();
      x.translate(px, py);
      x.rotate(R() * TAU);
      switch (L.kind) {
        case "tomato": {
          x.beginPath(); x.arc(0, 0, 6, 0, Math.PI); x.closePath();
          x.fillStyle = L.color; x.fill();
          x.beginPath(); x.arc(0, 0, 4.2, 0, Math.PI); x.closePath();
          x.fillStyle = "#ff7a6b"; x.fill();
          for (let k = 0; k < 3; k++) { ell(x, -2.5 + k * 2.5, 1.8, 0.8, 0.6); x.fillStyle = "#ffe18a"; x.fill(); }
          gloss(x, -2, -1, 3, 1.5, 0.7);
          break;
        }
        case "rings": {
          x.strokeStyle = L.color; x.lineWidth = 1.8;
          ell(x, 0, 0, 6, 4); x.stroke();
          x.strokeStyle = "#f3d7e8"; x.lineWidth = 1;
          ell(x, 0, 0, 4.4, 2.8); x.stroke();
          break;
        }
        case "strips": {
          x.lineCap = "round"; x.strokeStyle = i % 2 ? L.color : L.alt; x.lineWidth = 3.4;
          x.beginPath(); x.moveTo(-7, 0); x.quadraticCurveTo(0, -3, 7, 0); x.stroke();
          x.strokeStyle = "rgba(255,255,255,0.5)"; x.lineWidth = 0.8; x.stroke();
          break;
        }
        case "mushroom": {
          x.fillStyle = "#e9dcc6";
          x.beginPath(); x.arc(0, 0, 6, Math.PI, 0); x.lineTo(2, 0); x.lineTo(2, 5); x.lineTo(-2, 5); x.lineTo(-2, 0); x.closePath(); x.fill();
          x.strokeStyle = L.color; x.lineWidth = 1.6;
          x.beginPath(); x.arc(0, 0, 6, Math.PI, 0); x.stroke();
          break;
        }
        case "rounds": {
          ell(x, 0, 0, 6, 4.8); x.fillStyle = L.color; x.fill();
          ell(x, 0, 0, 4.8, 3.8); x.fillStyle = L.inner; x.fill();
          for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ell(x, Math.cos(a) * 2, Math.sin(a) * 1.5, 0.7, 0.5); x.fillStyle = "rgba(120,110,60,0.5)"; x.fill(); }
          gloss(x, -1, -1, 3, 2, 0.4);
          break;
        }
        case "julienne": {
          x.lineCap = "round"; x.strokeStyle = shade(L.color, -0.15); x.lineWidth = 2.2;
          x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.stroke();
          x.strokeStyle = L.color; x.lineWidth = 1.4; x.stroke();
          break;
        }
        case "broccoli": {
          x.fillStyle = "#7aa64a"; roundRect(x, -2, 0, 4, 8, 2); x.fill();
          for (let k = 0; k < 6; k++) { x.beginPath(); x.arc((k % 3 - 1) * 4, -2 - Math.floor(k / 3) * 3.5, 3.6, 0, TAU); x.fillStyle = shade(L.color, (k % 2 ? -0.15 : 0.1)); x.fill(); }
          break;
        }
        case "wilted": leaf(x, 0, 0, 8, 0, L.color); break;
        case "kernels": {
          ell(x, 0, 0, 2.2, 1.8); x.fillStyle = L.color; x.fill();
          ell(x, -0.6, -0.6, 0.8, 0.5); x.fillStyle = "rgba(255,255,255,0.7)"; x.fill();
          break;
        }
        case "shreds": {
          x.strokeStyle = L.color; x.lineWidth = 1.3;
          x.beginPath(); x.moveTo(-6, 0); x.quadraticCurveTo(0, 2, 6, -1); x.stroke();
          break;
        }
        case "beans": {
          ell(x, 0, 0, 2.6, 1.7); x.fillStyle = L.color; x.fill();
          ell(x, -0.8, -0.6, 0.9, 0.5); x.fillStyle = "rgba(255,255,255,0.35)"; x.fill();
          break;
        }
        case "olives": {
          ell(x, 0, 0, 3.6, 2.8); x.fillStyle = L.color; x.fill();
          ell(x, -0.8, -0.2, 1.2, 0.9); x.fillStyle = "#8a6a7a"; x.fill();
          ell(x, -1.4, -1.2, 1, 0.5); x.fillStyle = "rgba(255,255,255,0.5)"; x.fill();
          break;
        }
        case "peas": {
          x.beginPath(); x.arc(0, 0, 2.6, 0, TAU);
          const g = x.createRadialGradient(-0.8, -0.8, 0.3, 0, 0, 2.8);
          g.addColorStop(0, "#b8e37a"); g.addColorStop(1, L.color);
          x.fillStyle = g; x.fill();
          break;
        }
        case "cubes2": {
          x.fillStyle = shade(L.color, -0.15); x.fillRect(-4, -3, 8, 7);
          x.fillStyle = L.color; x.fillRect(-4, -4, 8, 6);
          x.fillStyle = "rgba(255,255,255,0.45)"; x.fillRect(-3, -3.5, 4, 1.4);
          break;
        }
      }
      x.restore();
    }
  }

  /* ---------- garnitures ---------- */
  function drawGarnish(x, gId, cx, cy, spread, R, area) {
    const g = ING[gId];
    if (!g) return;
    const L = g.look;
    const pos = () => [cx + (R() - 0.5) * spread * 2, cy + (R() - 0.5) * spread * 1.1];
    switch (L.kind) {
      case "herb":
        for (let i = 0; i < 10; i++) {
          const [px, py] = pos();
          for (let k = 0; k < 3; k++) leaf(x, px + (k - 1) * 2.4, py, 3.4, k * 1.2 + R(), L.color);
        }
        break;
      case "bigleaf":
        for (let i = 0; i < 4; i++) { const [px, py] = pos(); leaf(x, px, py, 8, R() * TAU, L.color); }
        break;
      case "seeds":
        for (let i = 0; i < 40; i++) { const [px, py] = pos(); ell(x, px, py, 1.2, 0.7, R() * 3); x.fillStyle = R() < 0.25 ? "#2b2620" : L.color; x.fill(); }
        break;
      case "chili":
        for (let i = 0; i < 8; i++) {
          const [px, py] = pos();
          ell(x, px, py, 3, 2.4); x.strokeStyle = L.color; x.lineWidth = 1.6; x.stroke();
          ell(x, px, py, 1, 0.7); x.fillStyle = "#ffe49a"; x.fill();
        }
        break;
      case "lime": {
        const px = area.cx + area.rx * 0.85, py = area.cy + area.ry * 0.1;
        x.save(); x.translate(px, py); x.rotate(-0.6);
        x.beginPath(); x.arc(0, 0, 11, Math.PI, 0); x.closePath();
        x.fillStyle = "#3f7d1e"; x.fill();
        x.beginPath(); x.arc(0, 0, 9.5, Math.PI, 0); x.closePath();
        x.fillStyle = "#c9e86a"; x.fill();
        x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = 0.8;
        for (let k = 1; k < 6; k++) { const a = Math.PI + (k / 6) * Math.PI; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); x.stroke(); }
        x.restore();
        break;
      }
      case "scallion":
        for (let i = 0; i < 14; i++) {
          const [px, py] = pos();
          ell(x, px, py, 2.4, 1.8); x.fillStyle = L.color; x.fill();
          ell(x, px, py, 1.2, 0.8); x.fillStyle = "#e6f6c8"; x.fill();
        }
        break;
      case "shavings":
        for (let i = 0; i < 7; i++) {
          const [px, py] = pos();
          x.save(); x.translate(px, py); x.rotate(R() * TAU);
          x.fillStyle = L.color; x.beginPath(); x.moveTo(-6, 0); x.quadraticCurveTo(0, -4, 6, 0); x.quadraticCurveTo(0, 2, -6, 0); x.fill();
          x.fillStyle = "rgba(255,255,255,0.5)"; x.fillRect(-3, -2, 4, 0.8);
          x.restore();
        }
        break;
      case "nuts":
        for (let i = 0; i < 16; i++) {
          const [px, py] = pos();
          blob(x, px, py, 2 + R() * 1.4, 5, 0.6, R); x.fillStyle = R() < 0.5 ? L.color : "#e8b77a"; x.fill();
        }
        break;
      case "grated":
        x.lineCap = "round";
        for (let i = 0; i < 30; i++) {
          const [px, py] = pos();
          x.strokeStyle = R() < 0.5 ? L.color : shade(L.color, 0.3); x.lineWidth = 1.2;
          x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 2, py - 2, px + 5 * (R() - 0.3), py + 1); x.stroke();
        }
        break;
      case "nori": {
        const px = area.cx - area.rx * 0.55, py = area.cy - area.ry * 0.6;
        x.save(); x.translate(px, py); x.rotate(-0.25);
        x.fillStyle = L.color; x.fillRect(-12, -22, 24, 30);
        x.fillStyle = "rgba(80,110,70,0.35)";
        for (let k = 0; k < 20; k++) x.fillRect(-12 + R() * 22, -22 + R() * 28, 2, 1);
        x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(-12, -22, 4, 30);
        x.restore();
        break;
      }
      case "softegg": drawSoftEgg(x, cx + spread * 0.45, cy - 2, 1); break;
      case "melted":
        for (let i = 0; i < 5; i++) {
          const [px, py] = pos();
          blob(x, px, py, 9 + R() * 4, 9, 0.5, R);
          const g = x.createRadialGradient(px - 2, py - 2, 1, px, py, 12);
          g.addColorStop(0, shade(L.color, 0.3)); g.addColorStop(0.7, L.color); g.addColorStop(1, shade(L.color, -0.25));
          x.fillStyle = g; x.fill();
          ell(x, px + 1, py + 6, 2, 4); x.fillStyle = L.color; x.fill();
          gloss(x, px - 2, py - 2, 5, 2.5, 0.6);
        }
        break;
      case "discs":
        if (area && area.pizza) {
          for (let i = 0; i < 7; i++) {
            const [px, py] = pos();
            blob(x, px, py, 8 + R() * 5, 10, 0.35, R);
            const g = x.createRadialGradient(px - 2, py - 2, 1, px, py, 12);
            g.addColorStop(0, "#ffffff"); g.addColorStop(0.7, "#f8f1dc"); g.addColorStop(1, "#e6c98e");
            x.fillStyle = g; x.fill();
            ell(x, px + 3, py + 2, 2, 1.2); x.fillStyle = "rgba(200,140,60,0.5)"; x.fill();
          }
          break;
        }
        for (let i = 0; i < 6; i++) {
          const [px, py] = pos();
          ell(x, px, py, 8, 6); x.fillStyle = "#e9e2cf"; x.fill();
          ell(x, px, py - 0.8, 7.5, 5.4);
          const g = x.createRadialGradient(px - 2, py - 2, 1, px, py, 8);
          g.addColorStop(0, "#ffffff"); g.addColorStop(1, L.color);
          x.fillStyle = g; x.fill();
        }
        break;
      case "feta":
        for (let i = 0; i < 6; i++) {
          const [px, py] = pos();
          x.save(); x.translate(px, py); x.rotate(R() * 0.6);
          x.fillStyle = "#dcd6c4"; x.fillRect(-5, -3, 10, 8);
          x.fillStyle = L.color; x.fillRect(-5, -5, 10, 7);
          for (let k = 0; k < 4; k++) { x.fillStyle = "rgba(180,170,150,0.6)"; x.fillRect(-4 + R() * 8, -4 + R() * 5, 1, 1); }
          x.restore();
        }
        break;
      case "pomegranate":
        for (let i = 0; i < 16; i++) {
          const [px, py] = pos();
          ell(x, px, py, 1.9, 1.5); x.fillStyle = L.color; x.fill();
          ell(x, px - 0.5, py - 0.5, 0.7, 0.5); x.fillStyle = "rgba(255,255,255,0.7)"; x.fill();
        }
        break;
    }
  }

  /* ---------- plat complet (partie fixe) ---------- */
  function drawStatic(x, r) {
    const seed = hash(JSON.stringify([r.base, r.proteine, r.tech, r.legumes, r.sauce, r.garnitures]));
    const R = rng(seed);
    const kind = plateKind(r);
    const pal = PLATES[seed % PLATES.length];
    const area = drawPlate(x, kind, pal);
    const base = ING[r.base] || ING.riz;
    const sauce = ING[r.sauce] && r.sauce !== "nosauce" ? ING[r.sauce] : null;
    const prot = ING[r.proteine];

    const assembled = ["sandwich", "burger", "baguette", "pizza", "lasagne", "galette", "soup"].includes(base.look.kind);
    if (sauce && !assembled && !area.bowl && !area.gratin && kind !== "board" && !(base.look.kind === "risotto" && sauce.look.creamy)) {
      if (r.tech === "mijote" || kind === "deep") drawSaucePool(x, area, sauce, R, false);
      else drawSaucePool(x, area, sauce, R, true);
    }
    if (area.bowl && !base.look.broth && sauce && sauce.look.broth) drawBroth(x, area, sauce, R);
    // ombre de contact de la garniture sur l'assiette
    softShadow(x, area.cx + 5, area.cy + 7, area.rx * (area.bowl ? 0.9 : 0.72), area.ry * (area.bowl ? 0.85 : 0.62), area.bowl ? 0.18 : 0.26);
    const bk = base.look.kind;
    if (bk === "soup" && r.tech === "roti" && (r.garnitures || []).some((g) => ING[g] && ["grated", "melted"].includes(ING[g].look.kind))) area.gratinee = true;
    if (bk === "sandwich" || bk === "burger" || bk === "baguette") {
      if (bk === "sandwich") drawSandwich(x, r, area, R);
      else if (bk === "burger") drawBurger(x, r, area, R);
      else drawBaguette(x, r, area, R);
      return { seed, area, hot: (D.TECHNIQUES.find((t) => t.id === r.tech) || {}).hot && bk !== "sandwich", kind };
    }
    let spots;
    if (kind === "deep" && base.look.kind === "flatbread") {
      // curry : nappe de sauce au centre, pain posé sur le bord
      spots = [{ cx: area.cx + 8, cy: area.cy - 2, rx: area.rx * 0.6, ry: area.ry * 0.55 }];
      x.save();
      x.translate(area.cx - area.rx * 0.8, area.cy - area.ry * 0.5);
      x.rotate(-0.5);
      blob(x, 0, 0, 26, 11, 0.16, R);
      const gb = x.createRadialGradient(-6, -6, 2, 0, 0, 30);
      gb.addColorStop(0, shade(base.look.color, 0.15)); gb.addColorStop(1, shade(base.look.color, -0.2));
      x.fillStyle = gb; x.fill();
      for (let k = 0; k < 9; k++) { ell(x, (R() - 0.5) * 36, (R() - 0.5) * 22, 2 + R() * 3, 1.5 + R() * 2); x.fillStyle = "rgba(90,45,15,0.5)"; x.fill(); }
      x.restore();
    } else spots = drawBase(x, base, area, R, kind, sauce || ING.miso);

    const legs = (r.legumes || []).map((id) => ING[id]).filter(Boolean);
    if (area.gratin && bk !== "lasagne") {
      // croûte dorée qui recouvre le plat, quelques morceaux qui dépassent
      blob(x, area.cx, area.cy, area.rx * 0.98, 20, 0.06, R);
      const cg = x.createRadialGradient(area.cx - 14, area.cy - 10, 4, area.cx, area.cy, area.rx);
      cg.addColorStop(0, "#f2c56a"); cg.addColorStop(0.6, "#d9953a"); cg.addColorStop(1, "#9a5a1e");
      x.fillStyle = cg; x.fill();
      for (let i = 0; i < 46; i++) { const a = R() * TAU, d = Math.sqrt(R()); ell(x, area.cx + Math.cos(a) * area.rx * d * 0.9, area.cy + Math.sin(a) * area.ry * d * 0.9, 1.5 + R() * 4, 1 + R() * 2.5); x.fillStyle = R() < 0.55 ? "rgba(110,45,10,0.5)" : "rgba(255,235,170,0.55)"; x.fill(); }
      if (base.look.kind === "potatoes") {
        for (let i = 0; i < 9; i++) {
          const a = R() * TAU, d = 0.3 + R() * 0.6;
          const px = area.cx + Math.cos(a) * area.rx * d * 0.85, py = area.cy + Math.sin(a) * area.ry * d * 0.85;
          x.save(); x.translate(px, py); x.rotate(R() * 3);
          ell(x, 0, 0, 9, 5.5); x.fillStyle = "#e9b553"; x.fill();
          ell(x, -1, -1, 7, 3.8); x.fillStyle = "#f6d58a"; x.fill();
          x.fillStyle = "rgba(140,70,20,0.45)"; x.fillRect(-6, 3, 12, 1.5);
          x.restore();
        }
      }
      if ((r.garnitures || []).includes("reblochon")) {
        // deux demi-reblochons posés croûte vers le haut, qui coulent sur le gratin
        [[-18, -4, -0.25], [20, 4, 0.3]].forEach(([dx, dy, rot]) => {
          x.save(); x.translate(area.cx + dx, area.cy + dy); x.rotate(rot);
          blob(x, 0, 6, 26, 14, 0.25, R);
          x.fillStyle = "rgba(250,236,190,0.95)"; x.fill();   // coulure
          x.beginPath(); x.ellipse(0, 0, 20, 11, 0, Math.PI, 0); x.closePath();
          const rind = x.createLinearGradient(0, -11, 0, 2);
          rind.addColorStop(0, "#e8b878"); rind.addColorStop(1, "#c98a4a");
          x.fillStyle = rind; x.fill();
          for (let k = 0; k < 14; k++) { ell(x, (R() - 0.5) * 34, -2 - R() * 8, 1.2, 0.8); x.fillStyle = "rgba(255,245,225,0.7)"; x.fill(); }
          x.fillStyle = "#fff6d6"; x.fillRect(-20, -1, 40, 3);   // tranche crémeuse
          gloss(x, -6, -6, 8, 2.5, 0.5);
          x.restore();
        });
      }
      gloss(x, area.cx - 18, area.cy - 10, area.rx * 0.5, area.ry * 0.4, 0.3);
      spots = [{ cx: area.cx, cy: area.cy, rx: area.rx * 0.6, ry: area.ry * 0.5, small: true }];
    }
    spots.forEach((spot, si) => {
      // légumes autour, protéine au centre
      legs.forEach((v, i) => {
        const a = (i / Math.max(1, legs.length)) * TAU + si;
        const ox = spot.taco ? 0 : Math.cos(a) * spot.rx * 0.75;
        const oy = spot.taco ? -2 : Math.sin(a) * spot.ry * 0.7;
        drawVeg(x, v, spot.cx + ox, spot.cy + oy, spot.taco ? 12 : 12, R);
        if (!spot.taco && (!prot || prot.look.kind === "none")) drawVeg(x, v, spot.cx - ox * 0.4, spot.cy - oy * 0.4, 16, R);
      });
      if (prot && prot.look.kind !== "none" && !spot.taco) softShadow(x, spot.cx + 4, spot.cy + 6, spot.rx * 0.8, spot.ry * 0.7, 0.3);
      if (prot) drawProtein(x, prot, r.tech, spot.taco ? { cx: spot.cx, cy: spot.cy - 3, rx: 14, ry: 5, small: true } : spot, R, sauce);
      if (sauce && (kind === "board" || (!area.bowl && r.tech !== "mijote" && kind !== "deep"))) drawDrizzle(x, spot.cx, spot.cy - 2, spot.taco ? 14 : spot.rx * 0.6, sauce, R);
      if (area.bowl && sauce && !sauce.look.broth && base.look.kind === "rice") drawDrizzle(x, spot.cx, spot.cy - 2, spot.rx * 0.5, sauce, R);
      (r.garnitures || []).forEach((gid) => {
        if (spot.taco && (gid === "nori" || gid === "lime")) return;
        drawGarnish(x, gid, spot.cx, spot.cy - 3, spot.taco ? 12 : spot.rx * 0.7, R, area);
      });
    });
    // garnitures « une seule fois » pour les tacos
    if (spots[0] && spots[0].taco) (r.garnitures || []).filter((g) => g === "lime").forEach((g) => drawGarnish(x, g, 0, 0, 0, R, area));
    return { seed, area, hot: (D.TECHNIQUES.find((t) => t.id === r.tech) || {}).hot, kind };
  }

  /* ---------- animations ---------- */
  function drawSteam(x, area, t, strength = 1) {
    x.save();
    x.globalCompositeOperation = "screen";
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.35 + i * 0.21) % 1;
      const baseX = area.cx - 30 + i * 15;
      const y0 = area.cy - 6, y1 = y0 - 70 * ph - 10;
      const a = Math.sin(ph * Math.PI) * 0.16 * strength;
      for (let w = 3; w >= 1; w--) {
        x.strokeStyle = `rgba(255,255,255,${a / (w * 1.3)})`;
        x.lineWidth = 3 + w * 4;
        x.lineCap = "round";
        x.beginPath();
        x.moveTo(baseX, y0 - 4);
        x.bezierCurveTo(baseX + Math.sin(t * 1.3 + i) * 10, y0 - 25, baseX - Math.sin(t + i) * 12, y1 + 20, baseX + Math.sin(t * 0.8 + i * 2) * 8, y1);
        x.stroke();
      }
    }
    x.restore();
  }
  function drawSizzle(x, area, t, R0) {
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 10; i++) {
      const ph = (t * 1.7 + i * 0.37) % 1;
      const px = area.cx + Math.sin(i * 12.3) * area.rx * 0.5, py = area.cy + Math.cos(i * 7.1) * area.ry * 0.4 - ph * 18;
      const a = Math.sin(ph * Math.PI);
      x.fillStyle = `rgba(255,230,160,${a * 0.85})`;
      x.beginPath(); x.arc(px, py, 1 + a * 1.2, 0, TAU); x.fill();
      x.strokeStyle = `rgba(255,255,220,${a * 0.6})`;
      x.lineWidth = 0.6;
      x.beginPath(); x.moveTo(px - 3 * a, py); x.lineTo(px + 3 * a, py); x.moveTo(px, py - 3 * a); x.lineTo(px, py + 3 * a); x.stroke();
    }
    x.restore();
  }
  function drawFlame(x, area, t) {
    x.save();
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) {
      const fx = area.cx - 24 + i * 8, h = 18 + Math.sin(t * 9 + i * 1.7) * 7 + (i % 3) * 5;
      const g = x.createLinearGradient(fx, area.cy - 6, fx, area.cy - 6 - h);
      g.addColorStop(0, "rgba(255,120,20,0.55)");
      g.addColorStop(0.5, "rgba(255,190,60,0.4)");
      g.addColorStop(1, "rgba(80,120,255,0)");
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(fx - 5, area.cy - 6);
      x.quadraticCurveTo(fx - 4 + Math.sin(t * 7 + i) * 3, area.cy - 6 - h * 0.6, fx + Math.sin(t * 5 + i) * 3, area.cy - 6 - h);
      x.quadraticCurveTo(fx + 4, area.cy - 6 - h * 0.5, fx + 5, area.cy - 6);
      x.fill();
    }
    x.restore();
  }

  /* cache des parties fixes */
  const cache = new Map();
  function staticCanvas(r, px) {
    const key = JSON.stringify([r.base, r.proteine, r.tech, r.legumes, r.sauce, r.garnitures, px]);
    let c = cache.get(key);
    if (c) return c;
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    const x = cv.getContext("2d");
    x.scale(px / 200, px / 200);
    const info = drawStatic(x, r);
    c = { cv, info };
    if (cache.size > 220) cache.delete(cache.keys().next().value);
    cache.set(key, c);
    return c;
  }

  function drawHD(ctx, r, size, t = 0, opts = {}) {
    const dpr = opts.dpr || 1;
    const px = Math.round(size * dpr);
    const { cv, info } = staticCanvas(r, px);
    ctx.drawImage(cv, 0, 0, size, size);
    if (opts.still) return;
    ctx.save();
    ctx.scale(size / 200, size / 200);
    if (info.hot) drawSteam(ctx, info.area, t, opts.steam || 1);
    if (r.tech === "grille" || r.tech === "frit") drawSizzle(ctx, info.area, t);
    if (r.tech === "flambe") drawFlame(ctx, info.area, t);
    // reflet qui passe sur l'assiette
    const ph = (t * 0.18) % 1;
    const sx = -60 + ph * 320;
    const g = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.10)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(100, 108, 90, 56, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* petite icône pour le monde pixel (dessinée puis réduite) */
  const icons = new Map();
  function icon(r, px = 14) {
    const key = JSON.stringify([r.base, r.proteine, r.tech, r.legumes, r.sauce, r.garnitures, px]);
    if (icons.has(key)) return icons.get(key);
    const big = staticCanvas(r, 96).cv;
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    const x = cv.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.drawImage(big, 0, 0, px, px);
    icons.set(key, cv);
    return cv;
  }

  /* =========================================================
     Style pixel art : le plat HD est réduit à 64 × 64, sa palette
     resserrée, puis entouré d'un contour d'un pixel.
     ========================================================= */
  const PIX = { on: true, n: 64 };
  const BUF = 192;
  function mkCanvas(w, h = w) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  const LV = (v) => Math.min(255, Math.round(v / 36) * 36 + (v > 200 ? 12 : 0));
  function pixelate(src, n, soft) {
    const c = mkCanvas(n);
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.drawImage(src, 0, 0, n, n);
    const im = x.getImageData(0, 0, n, n), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (soft) d[i + 3] = a < 40 ? 0 : a < 120 ? 110 : a < 190 ? 170 : 230;
      else if (a < 110) { d[i + 3] = 0; continue; } else d[i + 3] = 255;
      if (!d[i + 3]) continue;
      d[i] = LV(d[i]); d[i + 1] = LV(d[i + 1]); d[i + 2] = LV(d[i + 2]);
    }
    if (!soft) {
      // contour sombre d'un pixel autour de la silhouette
      const o = new Uint8ClampedArray(d);
      for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
        const i = (y * n + xx) * 4;
        if (d[i + 3]) continue;
        let k = -1;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + a, Y = y + b; if (X >= 0 && Y >= 0 && X < n && Y < n && d[(Y * n + X) * 4 + 3]) { k = (Y * n + X) * 4; break; } }
        if (k >= 0) { o[i] = d[k] * 0.22; o[i + 1] = d[k + 1] * 0.18; o[i + 2] = d[k + 2] * 0.2; o[i + 3] = 255; }
      }
      im.data.set(o);
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  const pixStatic = new Map(), pixAnim = new Map();
  function draw(ctx, r, size, t = 0, opts = {}) {
    if (!PIX.on) return drawHD(ctx, r, size, t, opts);
    const key = JSON.stringify([r.base, r.proteine, r.tech, r.legumes, r.sauce, r.garnitures]);
    let pc = pixStatic.get(key);
    if (!pc) {
      const big = mkCanvas(BUF);
      drawHD(big.getContext("2d"), r, BUF, 0, { dpr: 1, still: true });
      pc = pixelate(big, PIX.n);
      pixStatic.set(key, pc);
      if (pixStatic.size > 400) pixStatic.delete(pixStatic.keys().next().value);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pc, 0, 0, size, size);
    if (!opts.still) {
      // vapeur, grésillement et flammes, eux aussi en pixels (10 images par seconde)
      const { info } = staticCanvas(r, 96);
      if (info.hot || r.tech === "grille" || r.tech === "frit" || r.tech === "flambe") {
        const fr = Math.floor(t * 10);
        const ok = `${key}|${fr % 40}`;
        let ov = pixAnim.get(ok);
        if (!ov) {
          const b = mkCanvas(BUF);
          const bx = b.getContext("2d");
          bx.scale(BUF / 200, BUF / 200);
          const tt = fr / 10;
          if (info.hot) drawSteam(bx, info.area, tt, opts.steam || 1);
          if (r.tech === "grille" || r.tech === "frit") drawSizzle(bx, info.area, tt);
          if (r.tech === "flambe") drawFlame(bx, info.area, tt);
          ov = pixelate(b, PIX.n, true);
          pixAnim.set(ok, ov);
          if (pixAnim.size > 600) pixAnim.delete(pixAnim.keys().next().value);
        }
        ctx.drawImage(ov, 0, 0, size, size);
      }
    }
    ctx.restore();
  }

  /* ---------- ingrédients et boissons, en pixels ---------- */
  const pixIng = new Map(), pixDrink = new Map();
  function drawIngredient(ctx, id, size, t = 0) {
    if (!PIX.on) return drawIngredientHD(ctx, id, size, t);
    let c = pixIng.get(id);
    if (!c) { const b = mkCanvas(BUF); drawIngredientHD(b.getContext("2d"), id, BUF, 0); c = pixelate(b, 40); pixIng.set(id, c); }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, size, size); ctx.restore();
  }
  function drawDrink(ctx, id, size, t = 0) {
    if (!PIX.on) return drawDrinkHD(ctx, id, size, t);
    const fr = Math.floor(t * 6) % 24;
    const k = id + "|" + fr;
    let c = pixDrink.get(k);
    if (!c) { const b = mkCanvas(BUF); drawDrinkHD(b.getContext("2d"), id, BUF, fr / 6); c = pixelate(b, 40); pixDrink.set(k, c); if (pixDrink.size > 400) pixDrink.delete(pixDrink.keys().next().value); }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, size, size); ctx.restore();
  }
  function setStyle(style) { PIX.on = style !== "hd"; }

  /* ---------- ingrédients seuls (rendu HD) ---------- */
  function drawIngredientHD(ctx, id, size, t = 0) {
    const ing = ING[id];
    if (!ing) return;
    ctx.save();
    ctx.scale(size / 200, size / 200);
    const R = rng(hash(id));
    const x = ctx;
    // petit plat ou ramequin
    const sh = x.createRadialGradient(100, 130, 6, 100, 130, 80);
    sh.addColorStop(0, "rgba(40,20,20,0.28)");
    sh.addColorStop(1, "rgba(40,20,20,0)");
    x.fillStyle = sh;
    ell(x, 100, 132, 82, 40);
    x.fill();
    if (ing.cat === "sauce") {
      if (ing.look.kind === "none") { x.restore(); return; }
      ell(x, 100, 120, 56, 30); x.fillStyle = "#cfc8bb"; x.fill();
      x.beginPath(); x.moveTo(44, 100); x.bezierCurveTo(46, 136, 154, 136, 156, 100); x.fillStyle = "#f4f1ea"; x.fill();
      ell(x, 100, 100, 56, 24); x.fillStyle = "#fbfaf7"; x.fill();
      ell(x, 100, 102, 48, 19);
      const g = x.createRadialGradient(90, 96, 2, 100, 102, 48);
      g.addColorStop(0, shade(ing.look.color, 0.2));
      g.addColorStop(1, shade(ing.look.color, -0.2));
      x.fillStyle = g; x.fill();
      if (ing.look.flecks) for (let i = 0; i < 30; i++) { x.fillStyle = ing.look.flecks; x.beginPath(); x.arc(70 + R() * 60, 92 + R() * 20, 1.2, 0, TAU); x.fill(); }
      if (ing.look.oily) for (let i = 0; i < 10; i++) { ell(x, 70 + R() * 60, 94 + R() * 16, 2 + R() * 2, 1.2); x.fillStyle = "rgba(255,150,50,0.6)"; x.fill(); }
      const ph = (t * 0.25) % 1;
      gloss(x, 84 + Math.sin(ph * TAU) * 6, 96, 22, 7, 0.35 * ing.look.gloss + 0.15);
      x.restore();
      return;
    }
    // planche ronde en bois
    ell(x, 100, 116, 78, 42); x.fillStyle = "#7a4c26"; x.fill();
    ell(x, 100, 110, 78, 42);
    const wood = x.createLinearGradient(0, 70, 0, 150);
    wood.addColorStop(0, "#d19a62"); wood.addColorStop(1, "#a86f3c");
    x.fillStyle = wood; x.fill();
    x.strokeStyle = "rgba(110,60,25,0.25)"; x.lineWidth = 1;
    for (let i = 1; i < 5; i++) { ell(x, 100, 110, 78 - i * 14, 42 - i * 7.5); x.stroke(); }
    const area = { cx: 100, cy: 106, rx: 50, ry: 28 };
    if (ing.cat === "base") {
      drawBase(x, ing, area, R, "plate", ING.miso);
    } else if (ing.cat === "proteine") {
      if (ing.look.kind === "none") {
        x.fillStyle = "rgba(90,50,20,0.5)"; x.font = "600 22px system-ui"; x.textAlign = "center"; x.fillText("—", 100, 114);
      } else drawProtein(x, ing, "cru", { cx: 100, cy: 104, rx: 34, ry: 18 }, R, null);
    } else if (ing.cat === "legume") {
      drawVeg(x, ing, 100, 104, 30, R);
      drawVeg(x, ing, 100, 104, 22, R);
    } else if (ing.cat === "garniture") {
      drawGarnish(x, id, 100, 104, 30, R, area);
    }
    x.restore();
  }

  /* ---------- boissons ---------- */
  function drawDrinkHD(ctx, id, size, t = 0) {
    const d = DRK[id];
    if (!d) return;
    const L = d.look;
    const x = ctx;
    x.save();
    x.scale(size / 200, size / 200);
    const sh = x.createRadialGradient(100, 172, 4, 100, 172, 60);
    sh.addColorStop(0, "rgba(40,20,20,0.3)"); sh.addColorStop(1, "rgba(40,20,20,0)");
    x.fillStyle = sh; ell(x, 100, 172, 60, 14); x.fill();

    // forme du verre : [haut, bas, y haut, y bas, pied]
    const shapes = {
      tall: { top: 30, bot: 26, y0: 40, y1: 168 },
      tumbler: { top: 38, bot: 32, y0: 84, y1: 168 },
      pint: { top: 36, bot: 27, y0: 42, y1: 168 },
      wine: { bowl: true, top: 36, y0: 46, y1: 120, stem: 168 },
      cup: { top: 40, bot: 28, y0: 92, y1: 160, cup: true },
      ochoko: { top: 30, bot: 20, y0: 110, y1: 160, cup: true },
    };
    const s = shapes[L.glass];
    const liquidTop = s.bowl ? s.y0 + 26 : s.y0 + (L.glass === "tall" || L.glass === "pint" ? 18 : 12);

    const glassPath = () => {
      x.beginPath();
      if (s.bowl) {
        x.moveTo(100 - s.top, s.y0);
        x.bezierCurveTo(100 - s.top, s.y1 - 10, 100 - 10, s.y1, 100, s.y1);
        x.bezierCurveTo(100 + 10, s.y1, 100 + s.top, s.y1 - 10, 100 + s.top, s.y0);
      } else {
        x.moveTo(100 - s.top, s.y0);
        x.lineTo(100 - s.bot, s.y1);
        x.quadraticCurveTo(100, s.y1 + 4, 100 + s.bot, s.y1);
        x.lineTo(100 + s.top, s.y0);
      }
      x.closePath();
    };

    if (s.cup) {
      // tasse en céramique
      const g = x.createLinearGradient(100 - s.top, 0, 100 + s.top, 0);
      g.addColorStop(0, "#d9d2c3"); g.addColorStop(0.4, "#fbf8f1"); g.addColorStop(1, "#cfc6b4");
      glassPath(); x.fillStyle = g; x.fill();
      if (L.glass === "cup") { x.strokeStyle = "#e9e3d6"; x.lineWidth = 7; x.beginPath(); x.ellipse(100 + s.top + 6, (s.y0 + s.y1) / 2, 10, 16, 0, -1.4, 1.4); x.stroke(); }
      ell(x, 100, s.y0, s.top, 9); x.fillStyle = "#f6f2ea"; x.fill();
      ell(x, 100, s.y0 + 2, s.top - 4, 6.5);
      const lg = x.createRadialGradient(94, s.y0, 1, 100, s.y0 + 2, s.top);
      lg.addColorStop(0, shade(L.color, 0.2)); lg.addColorStop(1, shade(L.color, -0.15));
      x.fillStyle = lg; x.fill();
      if (L.foam) {
        x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 2;
        x.beginPath(); x.moveTo(90, s.y0 + 2); x.bezierCurveTo(96, s.y0 - 3, 106, s.y0 + 6, 100, s.y0 + 4); x.bezierCurveTo(94, s.y0 + 2, 104, s.y0, 110, s.y0 + 2); x.stroke();
      }
    } else {
      // liquide
      x.save();
      glassPath(); x.clip();
      const lg = x.createLinearGradient(0, liquidTop, 0, s.y1);
      lg.addColorStop(0, shade(L.color, 0.18)); lg.addColorStop(1, shade(L.color, -0.22));
      x.fillStyle = lg;
      x.fillRect(0, liquidTop, 200, 200);
      if (L.creamy) { x.fillStyle = "rgba(255,255,255,0.18)"; x.fillRect(0, liquidTop, 200, 200); }
      // glaçons
      if (L.ice) {
        for (let i = 0; i < 4; i++) {
          const ix = 80 + (i % 2) * 22 + Math.sin(t + i) * 1.5, iy = liquidTop + 6 + Math.floor(i / 2) * 22 + Math.cos(t * 0.8 + i) * 1.5;
          x.save(); x.translate(ix, iy); x.rotate(0.3 + i);
          roundRect(x, -9, -9, 18, 18, 4);
          x.fillStyle = "rgba(255,255,255,0.32)"; x.fill();
          x.strokeStyle = "rgba(255,255,255,0.7)"; x.lineWidth = 1.2; x.stroke();
          x.fillStyle = "rgba(255,255,255,0.6)"; x.fillRect(-6, -6, 5, 2);
          x.restore();
        }
      }
      // bulles qui montent
      if (L.bubbles) {
        for (let i = 0; i < 18; i++) {
          const ph = (t * (0.35 + (i % 5) * 0.07) + i * 0.13) % 1;
          const bx = 100 + Math.sin(i * 9.7) * (s.bot - 6), by = s.y1 - 6 - ph * (s.y1 - liquidTop - 6);
          x.strokeStyle = `rgba(255,255,255,${0.6 * (1 - ph * 0.5)})`; x.lineWidth = 0.9;
          x.beginPath(); x.arc(bx, by, 1 + (i % 3) * 0.6, 0, TAU); x.stroke();
        }
      }
      // surface
      ell(x, 100, liquidTop, s.bowl ? s.top - 4 : s.top - 2, 5);
      x.fillStyle = L.foam ? "#fff6e0" : shade(L.color, 0.3);
      x.fill();
      if (L.foam) { x.fillStyle = "#fff6e0"; x.fillRect(0, liquidTop - 16, 200, 16); for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(70 + i * 7.5, liquidTop - 16, 5, 0, TAU); x.fill(); } }
      x.restore();
      // verre
      glassPath();
      x.fillStyle = "rgba(255,255,255,0.12)"; x.fill();
      x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 2; x.stroke();
      x.strokeStyle = "rgba(120,140,160,0.35)"; x.lineWidth = 1; x.stroke();
      // reflets verticaux
      x.fillStyle = "rgba(255,255,255,0.45)";
      x.beginPath(); x.moveTo(100 - s.top + 7, s.y0 + 8); x.lineTo(100 - (s.bot || 10) + 6, (s.bowl ? s.y1 - 16 : s.y1 - 8)); x.lineTo(100 - (s.bot || 10) + 10, (s.bowl ? s.y1 - 16 : s.y1 - 8)); x.lineTo(100 - s.top + 12, s.y0 + 8); x.fill();
      ell(x, 100, s.y0, s.top, 4.5); x.strokeStyle = "rgba(255,255,255,0.9)"; x.lineWidth = 1.5; x.stroke();
      if (s.bowl) {
        x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 3;
        x.beginPath(); x.moveTo(100, s.y1); x.lineTo(100, s.stem); x.stroke();
        ell(x, 100, s.stem, 28, 6); x.fillStyle = "rgba(255,255,255,0.3)"; x.fill(); x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 1.5; x.stroke();
      }
    }
    // garnitures
    const gx = 100 + s.top - 6, gy = s.y0 + 2;
    switch (L.garnish) {
      case "lemon": case "orange": case "peach": {
        const c = L.garnish === "lemon" ? "#f5e04a" : L.garnish === "orange" ? "#ff9a2b" : "#ffb38a";
        x.save(); x.translate(gx, gy); x.rotate(0.4);
        x.beginPath(); x.arc(0, 0, 16, 0, TAU); x.fillStyle = shade(c, -0.2); x.fill();
        x.beginPath(); x.arc(0, 0, 13.5, 0, TAU); x.fillStyle = shade(c, 0.35); x.fill();
        x.strokeStyle = shade(c, 0.6); x.lineWidth = 1;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); x.stroke(); }
        x.fillStyle = "#fff"; x.fillRect(-1, -16, 2, 10);
        x.restore();
        break;
      }
      case "mint": for (let k = 0; k < 3; k++) leaf(x, 96 + k * 9, s.y0 - 4 - (k % 2) * 4, 9, -0.6 + k * 0.6, "#3fa34d"); break;
      case "cinnamon": x.save(); x.translate(gx - 8, gy - 10); x.rotate(0.35); x.fillStyle = "#8a4b22"; roundRect(x, -4, -30, 8, 46, 3); x.fill(); x.fillStyle = "#b56a34"; x.fillRect(-2, -30, 3, 46); x.restore(); break;
    }
    if (L.hot || (s.cup && !L.foam)) drawSteam(x, { cx: 100, cy: s.y0 + 6 }, t, 0.9);
    else if (s.cup) drawSteam(x, { cx: 100, cy: s.y0 + 6 }, t, 0.6);
    x.restore();
  }

  return { draw, drawHD, icon, drawIngredient, drawDrink, plateKind, hash, rng, shade, mix, rgba, setStyle, get style() { return PIX.on ? "pixel" : "hd"; } };
})();
