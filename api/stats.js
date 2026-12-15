// /api/stats : activité du site.
//  POST (tout le monde, envoyé discrètement par le site) : une page vue ou un jeu lancé. Anonyme : pas d'adresse IP
//       ni de nom enregistrés, seulement un identifiant de visiteur tiré au hasard dans son navigateur.
//  GET  (hosts seulement) : le tableau de bord de la page « Activité ».
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str } = require("./_lib/http");
const A = require("./_lib/auth");
const opWeek = () => require("./onepixel").weekKey();

const KEEP = 100 * 86400; // on garde 100 jours d'historique
const LIVE = 5 * 60 * 1000; // « en ce moment » = vu dans les 5 dernières minutes
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|monitor/i;

const parisDay = (t) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
const parisHour = (t) => Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(t));

function cleanPath(p) {
  let s = str(p, 120).toLowerCase().split(/[?#]/)[0];
  s = s.replace(/^\/wbwyzanfiret/, "").replace(/^\/+/, "");
  if (s === "" || s === "index.html") return "index.html";
  if (s.startsWith("play/")) return s.split("/").slice(0, 2).join("/") + "/";
  return /^[a-z0-9-]{1,30}\.html$/.test(s) ? s : "";
}
function cleanRef(r) {
  const h = str(r, 100).toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]{3,80}\.[a-z]{2,}$/.test(h)) return "";
  if (/firetaleshy\.github\.io$|vercel\.app$|^localhost/.test(h)) return ""; // navigation interne
  return h;
}

async function track(req, res) {
  if (BOT.test(req.headers["user-agent"] || "")) return send(res, 202, { ok: true });
  // au plus 600 événements par heure et par connexion : le reste est ignoré sans bruit
  if (await kv.tooMany(`rl:st:${ip(req)}`, 600, 3600)) return send(res, 202, { ok: true });
  const b = body(req);
  const vid = /^[a-z0-9]{8,32}$/.test(b.v || "") ? b.v : "";
  if (!vid) return send(res, 202, { ok: true });
  const now = Date.now();
  const day = parisDay(now);
  const dk = `st:d:${day}`;
  const cmds = [];

  if (b.t === "play") {
    const g = str(b.g, 30);
    if (!/^[a-z0-9-]{2,30}$/.test(g)) return send(res, 202, { ok: true });
    cmds.push(["HINCRBY", dk, "plays", "1"], ["HINCRBY", dk, `g:${g}`, "1"]);
  } else {
    const path = cleanPath(b.p);
    if (!path) return send(res, 202, { ok: true });
    cmds.push(["HINCRBY", dk, "views", "1"], ["HINCRBY", dk, `p:${path}`, "1"], ["HINCRBY", dk, `h:${parisHour(now)}`, "1"]);
    cmds.push(["HINCRBY", dk, b.m ? "dev:mobile" : "dev:desktop", "1"]);
    const ref = cleanRef(b.r);
    if (ref) cmds.push(["HINCRBY", dk, `r:${ref}`, "1"]);
    cmds.push(["PFADD", `st:u:${day}`, vid], ["EXPIRE", `st:u:${day}`, String(KEEP)]);
  }
  cmds.push(["EXPIRE", dk, String(KEEP)], ["ZADD", "st:live", String(now), vid]);
  await kv.pipe(cmds);
  send(res, 202, { ok: true });
}

async function dashboard(req, res) {
  const s = A.session(req);
  if (!s) throw fail(401, "Connecte-toi pour voir l'activité du site.");
  if (!A.isAdmin(s)) throw fail(403, "Cette page est réservée aux hosts.");
  const n = [7, 30, 90].includes(Number(req.query?.days)) ? Number(req.query.days) : 30;
  const now = Date.now();
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push(parisDay(now - i * 86400e3));
  const from = now - n * 86400e3;

  const cmds = [];
  days.forEach((d) => cmds.push(["HGETALL", `st:d:${d}`], ["PFCOUNT", `st:u:${d}`]));
  cmds.push(
    ["PFCOUNT", ...days.map((d) => `st:u:${d}`)],
    ["ZREMRANGEBYSCORE", "st:live", "0", String(now - LIVE)],
    ["ZCARD", "st:live"],
    ["ZCARD", "users"],
    ["ZCOUNT", "users", String(from), "+inf"],
    ["ZCOUNT", "reqs", String(from), "+inf"],
    ["ZREVRANGE", "seen", "0", "19", "WITHSCORES"],
    // ONE PIXEL : joueurs classés, comptes avec une sauvegarde en ligne, générations de la semaine, top 3
    ["ZCARD", "op:lb:generations"],
    ["SCARD", "op:saves"],
    ["GET", `op:community:${opWeek()}`],
    ["ZREVRANGE", "op:lb:rarest", "0", "2"],
  );
  const out = await kv.pipe(cmds);

  const toObj = (arr) => { const o = {}; for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = Number(arr[i + 1]) || 0; return o; };
  const series = [];
  const sum = { pages: {}, games: {}, refs: {}, devices: {}, hours: Array(24).fill(0) };
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  days.forEach((d, i) => {
    const h = Array.isArray(out[i * 2]) ? toObj(out[i * 2]) : (out[i * 2] || {});
    series.push({ day: d, views: h.views || 0, visitors: Number(out[i * 2 + 1]) || 0, plays: h.plays || 0 });
    for (const [k, v] of Object.entries(h)) {
      const val = Number(v) || 0;
      if (k.startsWith("p:")) add(sum.pages, k.slice(2), val);
      else if (k.startsWith("g:")) add(sum.games, k.slice(2), val);
      else if (k.startsWith("r:")) add(sum.refs, k.slice(2), val);
      else if (k.startsWith("dev:")) add(sum.devices, k.slice(4), val);
      else if (k.startsWith("h:")) sum.hours[Number(k.slice(2))] += val;
    }
  });
  let k = days.length * 2;
  const uniques = Number(out[k++]) || 0;
  k++; // nettoyage des visiteurs « en ce moment »
  const live = Number(out[k++]) || 0;
  const accounts = Number(out[k++]) || 0;
  const newAccounts = Number(out[k++]) || 0;
  const requests = Number(out[k++]) || 0;
  const seenRaw = out[k++] || [];
  const op = { players: Number(out[k++]) || 0, saves: Number(out[k++]) || 0, week: opWeek(), community: Number(out[k++]) || 0, top: [] };
  const opTop = out[k++] || [];
  if (opTop.length) {
    const profs = await kv.cmd("MGET", ...opTop.map((x) => `op:p:${x}`));
    op.top = opTop.map((x, i) => { try { const p = JSON.parse(profs[i] || "null") || {}; return { name: p.name || "?", best: Number(p.best ?? -1), bestName: p.bestName || "" }; } catch { return { name: "?", best: -1, bestName: "" }; } });
  }

  // comptes vus récemment : pseudo et date de la dernière visite
  const seen = [];
  for (let i = 0; i + 1 < seenRaw.length; i += 2) seen.push({ email: seenRaw[i], at: Number(seenRaw[i + 1]) });
  if (seen.length) {
    const users = await kv.cmd("MGET", ...seen.map((u) => `user:${u.email}`));
    seen.forEach((u, i) => { try { const x = JSON.parse(users[i] || "null"); u.name = x ? x.name : ""; u.host = !!(x && x.host); } catch { u.name = ""; } });
  }

  const top = (o, max = 10) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, max).map(([key, value]) => ({ key, value }));
  send(res, 200, {
    days: n, series, uniques, live, accounts, newAccounts, requests,
    totals: { views: series.reduce((a, b) => a + b.views, 0), plays: series.reduce((a, b) => a + b.plays, 0) },
    pages: top(sum.pages), games: top(sum.games), refs: top(sum.refs), devices: sum.devices, hours: sum.hours,
    seen, onepixel: op,
  });
}

module.exports = handler(async (req, res) => {
  if (req.method === "POST") return track(req, res);
  if (req.method === "GET") return dashboard(req, res);
  throw fail(405, "Méthode non prise en charge.");
});
