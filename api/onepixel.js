// /api/onepixel : classement en ligne du jeu ONE PIXEL (https://firetaleshy.github.io/OnePixel/).
//  POST { action: "submit", id, key, name, ...stats, showcase } : met à jour le profil public et les classements.
//       Pas de compte : le jeu crée un id public et une clé secrète sur l'appareil ; seule la clé d'origine peut
//       modifier un profil (on ne garde que son empreinte SHA-256).
//  POST { action: "gen", n } : ajoute des générations au compteur communautaire de la semaine.
//  GET  ?board=rarest|collection|evolved|recipes|generations[&me=id] : top 50 (+ ton rang)
//  GET  ?profile=id : profil public · GET ?community=1 : événement communautaire de la semaine
//  Sauvegarde dans le compte GameBank (en-tête Authorization: Bearer <jeton de /api/auth>) :
//  GET  ?cloud=1 : { save, at } (save = null si rien n'est encore enregistré)
//  POST { action: "cloud-save", save, base } : enregistre si `base` est la version en ligne actuelle,
//       sinon 409 avec la version en ligne (deux appareils ont joué : le joueur choisit laquelle garder).
const crypto = require("crypto");
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str } = require("./_lib/http");
const A = require("./_lib/auth");
const SAVE_MAX = 600000; // octets : une collection pleine tient très largement dedans

const BOARDS = ["rarest", "collection", "evolved", "recipes", "generations"];
const COMMUNITY_GOAL = 1000000;
const TOP = 50;
const ID = /^[a-f0-9]{16}$/;
const KEY = /^[a-f0-9]{32}$/;
const PIXEL = /^[a-z0-9_-]{3,48}$/;
const EFFECTS = new Set(["none", "glow", "particles", "pulse", "scan", "orbit", "glitch", "aura"]);
const ANOMALIES = new Set(["", "chroma", "corrupt", "multi", "unreadable", "ghost", "inverted", "fractal", "echo"]);

const int = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

/** Semaine ISO (même calcul que le jeu). */
function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, "0")}`;
}

/** Nettoie et borne tout ce qui vient du jeu. */
function clean(b) {
  const name = str(b.name, 20).replace(/[\u0000-\u001f<>]/g, "") || "Explorateur";
  const best = Math.min(19, Math.max(-1, Math.floor(Number(b.best)) || -1)); // 20 raretés (0 à 19)
  const showcase = Array.from({ length: 10 }, (_, i) => {
    const x = Array.isArray(b.showcase) ? b.showcase[i] : null;
    if (!x || !PIXEL.test(String(x.s || ""))) return null;
    return { s: x.s, e: EFFECTS.has(x.e) ? x.e : "none", a: ANOMALIES.has(x.a || "") ? x.a || "" : "", st: Math.min(4, Math.max(1, int(x.st, 4) || 1)) };
  });
  return {
    name, best, bestId: PIXEL.test(String(b.bestId || "")) ? b.bestId : "", bestName: str(b.bestName, 40),
    gens: int(b.gens, 1e9), collection: int(b.collection, 1e9), unique: int(b.unique, 1e6), evolved: int(b.evolved, 1e9), level: int(b.level, 1e4),
    recipes: int(b.recipes, 1e9), anomalies: int(b.anomalies, 8), worlds: Math.max(1, int(b.worlds, 5)), badges: int(b.badges, 60),
    playtime: int(b.playtime, 1e9), showcase, updated: Date.now(),
  };
}

const scores = (p) => ({
  rarest: p.best >= 0 ? p.best * 1e9 + Math.min(p.collection, 1e9 - 1) : 0, // à rareté égale, le plus de pixels Rare ou mieux passe devant
  collection: p.collection, evolved: p.evolved, recipes: p.recipes, generations: p.gens,
});

async function submit(req, res, b) {
  if (!ID.test(b.id || "") || !KEY.test(b.key || "")) throw fail(400, "Identifiant invalide.");
  if (await kv.tooMany(`rl:op:${ip(req)}`, 40, 600)) throw fail(429, "Trop d'envois, réessaie dans quelques minutes.");
  const hash = sha(b.key);
  const [created] = await kv.pipe([["SET", `op:key:${b.id}`, hash, "NX"]]);
  if (created === null) {
    const stored = await kv.cmd("GET", `op:key:${b.id}`);
    if (stored !== hash) throw fail(403, "Ce profil appartient à un autre appareil.");
  }
  const p = clean(b);
  const sc = scores(p);
  const cmds = [["SET", `op:p:${b.id}`, JSON.stringify(p)]];
  for (const k of BOARDS) if (sc[k] > 0) cmds.push(["ZADD", `op:lb:${k}`, String(sc[k]), b.id]);
  await kv.pipe(cmds);
  send(res, 200, { ok: true });
}

function account(req) {
  const s = A.session(req);
  if (!s) throw fail(401, "Connecte-toi pour sauvegarder ta progression.");
  return `op:save:${s.email}`;
}
async function cloudLoad(req, res) {
  const k = account(req);
  const d = await kv.getJSON(k);
  send(res, 200, d ? { save: d.save, at: d.at } : { save: null, at: 0 });
}
async function cloudSave(req, res, b) {
  const k = account(req);
  if (await kv.tooMany(`rl:ops:${k}`, 120, 3600)) throw fail(429, "Trop de sauvegardes d'un coup, réessaie dans un moment.");
  const save = b.save;
  if (!save || typeof save !== "object" || Array.isArray(save) || save.v !== 2 || !Array.isArray(save.inv)) throw fail(400, "Sauvegarde invalide.");
  const text = JSON.stringify(save);
  if (text.length > SAVE_MAX) throw fail(413, "Sauvegarde trop grosse.");
  const cur = await kv.getJSON(k);
  const base = Math.floor(Number(b.base)) || 0;
  if (cur && cur.at !== base && !b.force) return send(res, 409, { error: "Ta progression a changé sur un autre appareil.", save: cur.save, at: cur.at });
  const at = Math.max(Date.now(), (cur?.at || 0) + 1);
  await kv.pipe([["SET", k, JSON.stringify({ at, save })], ["SADD", "op:saves", k.slice(8)]]);
  send(res, 200, { ok: true, at });
}

async function gens(req, res, b) {
  const n = int(b.n, 2000);
  if (!n) return send(res, 200, { ok: true });
  if (await kv.tooMany(`rl:opg:${ip(req)}`, 120, 3600)) return send(res, 202, { ok: true });
  const k = `op:community:${weekKey()}`;
  await kv.pipe([["INCRBY", k, String(n)], ["EXPIRE", k, String(40 * 86400)]]);
  send(res, 200, { ok: true });
}

async function board(res, id, me) {
  if (!BOARDS.includes(id)) throw fail(400, "Classement inconnu.");
  const flat = (await kv.cmd("ZREVRANGE", `op:lb:${id}`, "0", String(TOP - 1), "WITHSCORES")) || [];
  const ids = [], sc = {};
  for (let i = 0; i < flat.length; i += 2) { ids.push(flat[i]); sc[flat[i]] = Number(flat[i + 1]); }
  const profs = ids.length ? await kv.cmd("MGET", ...ids.map((x) => `op:p:${x}`)) : [];
  const top = ids.map((x, i) => {
    const p = profs[i] ? JSON.parse(profs[i]) : {};
    return { id: x, name: p.name || "?", score: id === "rarest" ? p.best : sc[x], bestId: p.bestId || "", bestName: p.bestName || "" };
  });
  let mine = null;
  if (ID.test(me || "")) {
    const r = await kv.cmd("ZREVRANK", `op:lb:${id}`, me);
    if (r !== null && r !== undefined) mine = { rank: Number(r) + 1 };
  }
  send(res, 200, { board: id, top, me: mine });
}

module.exports = handler(async (req, res) => {
  if (req.method === "POST") {
    const b = body(req);
    if (b.action === "submit") return submit(req, res, b);
    if (b.action === "gen") return gens(req, res, b);
    if (b.action === "cloud-save") return cloudSave(req, res, b);
    throw fail(400, "Action inconnue.");
  }
  if (req.method !== "GET") throw fail(405, "Méthode non autorisée.");
  const q = req.query || Object.fromEntries(new URL(req.url, "http://x").searchParams);
  if (q.cloud) return cloudLoad(req, res);
  if (q.board) return board(res, String(q.board), String(q.me || ""));
  if (q.profile) {
    if (!ID.test(String(q.profile))) throw fail(400, "Identifiant invalide.");
    const p = await kv.getJSON(`op:p:${q.profile}`);
    if (!p) throw fail(404, "Profil introuvable.");
    return send(res, 200, p);
  }
  if (q.community) {
    const week = weekKey();
    const total = Number(await kv.cmd("GET", `op:community:${week}`)) || 0;
    return send(res, 200, { week, total, goal: COMMUNITY_GOAL });
  }
  throw fail(400, "Requête inconnue.");
});
module.exports.weekKey = weekKey;
module.exports.weekKey = weekKey;
