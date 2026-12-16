// /api/duel : duels de ONE PIXEL (https://firetaleshy.github.io/OnePixel/play/). Tous les tirages sont faits ici.
//  Joueur : le même id public et la même clé secrète que pour le classement (/api/onepixel).
//  POST { id, key, name, action } :
//    quick               trouver un adversaire (rejoint un joueur qui attend, sinon attend)
//    ghost  { code }     personne depuis quelques secondes : jouer contre une vraie partie enregistrée (ou un robot)
//    create              salon privé · join { code } · start { code } (hôte) · leave { code } · rematch { code }
//    daily               épreuve du jour (un seul essai par jour)
//    roll { code, x2 } · reroll { code } · finish { code }
//  GET ?code=ABCDE : état du duel · ?me=id : points · ?top=1[&me=id] : meilleurs duellistes · ?daily=1[&me=id] : classement du jour
const crypto = require("crypto");
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str } = require("./_lib/http");
const D = require("./_lib/duel");

const ID = /^[a-f0-9]{16}$/, KEY = /^[a-f0-9]{32}$/, CODE = /^[A-Z2-9]{5}(-[1-9][0-9]?)?$|^J[0-9]{8}-[a-f0-9]{16}$/;
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans I, L, O, 0 ni 1
const LIFE = 7200, QUEUE = "op:dq", GHOSTS = "op:dg", BOARD = "op:lb:duel";
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const day = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");
const k = (code) => `op:d:${code}`;
const parse = (l) => (l || []).map((x) => JSON.parse(x));
const newCode = () => Array.from({ length: 5 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join("");

async function who(b) {
  if (!ID.test(b.id || "") || !KEY.test(b.key || "")) throw fail(400, "Identifiant invalide.");
  const hash = sha(b.key), [created, stored] = await kv.pipe([["SET", `op:key:${b.id}`, hash, "NX"], ["GET", `op:key:${b.id}`]]);
  if (created === null && stored !== hash) throw fail(403, "Ce profil appartient à un autre appareil.");
  return { i: b.id, n: str(b.name, 20).replace(/[\u0000-\u001f<>]/g, "") || "Explorateur" };
}
/** Ajoute des événements, puis relit tout le duel. */
async function push(code, events, life) {
  const at = Date.now(), cmds = events.map((e) => ["RPUSH", k(code), JSON.stringify({ ...e, at })]);
  if (life) cmds.push(["EXPIRE", k(code), String(life)]);
  const r = await kv.pipe([...cmds, ["LRANGE", k(code), "0", "-1"]]);
  return D.replay(parse(r[r.length - 1]));
}
async function load(code) {
  if (!CODE.test(code || "")) throw fail(400, "Code de duel invalide.");
  const st = D.replay(parse(await kv.cmd("LRANGE", k(code), "0", "-1")));
  if (!st.mode || st.dead) throw fail(404, "Ce duel n'existe pas ou n'existe plus.");
  return st;
}
/** Renvoie l'état ; si le duel est fini, distribue les points (une seule fois, même si tout le monde demande en même temps). */
async function reply(res, code, st) {
  const now = Date.now(), gone = D.idle(st, now);
  if (gone.length) st = await push(code, gone.map((p) => ({ e: "a", i: p.i, l: Array.from({ length: D.DRAWS }, () => D.roll()) })));
  const out = D.view(code, st, now);
  if (st.over) {
    const key = `op:dend:${code}`, got = D.awards(st);
    const [first] = await kv.pipe([["SET", key, JSON.stringify(got), "NX", "EX", String(3 * 86400)]]);
    if (first === null) out.awards = JSON.parse((await kv.cmd("GET", key)) || "{}");
    else {
      const cmds = [], d = day();
      if (st.mode === "private") for (const p of st.players) { const n = (await kv.pipe([["INCR", `op:dcap:${d}:${p.i}`], ["EXPIRE", `op:dcap:${d}:${p.i}`, "90000"]]))[0]; if (n > 15 && got[p.i]) got[p.i].pts = 0; } // entre amis : 15 duels par jour rapportent des points
      for (const p of st.players) {
        const a = got[p.i]; if (!a) continue;
        if (a.pts) cmds.push(["ZINCRBY", BOARD, String(a.pts), p.i]);
        cmds.push(["SET", `op:p:${p.i}`, JSON.stringify({ name: p.n, best: -1, showcase: [] }), "NX"]);
        if (st.mode !== "daily") cmds.push(["HINCRBY", `op:ds:${p.i}`, "played", "1"], ["HINCRBY", `op:ds:${p.i}`, "won", a.win ? "1" : "0"]);
        if (st.mode === "quick" && !p.auto) cmds.push(["LPUSH", GHOSTS, JSON.stringify({ i: p.i, n: p.n, l: p.draws })]);
        if (st.mode === "daily") { const z = `op:dday:${code.slice(1, 9)}`; cmds.push(["ZADD", z, String(D.score(p.draws)), p.i], ["EXPIRE", z, String(8 * 86400)]); }
      }
      if (st.mode === "quick") cmds.push(["LTRIM", GHOSTS, "0", "99"]);
      if (st.mode === "private") cmds.push(["SET", key, JSON.stringify(got), "EX", String(3 * 86400)]);
      await kv.pipe(cmds); out.awards = got;
    }
  }
  send(res, 200, out);
}
async function create(me, mode, code = null) {
  for (let i = 0; !code; i++) { const c = newCode(); if (!(await kv.cmd("EXISTS", k(c)))) code = c; else if (i > 5) throw fail(503, "Réessaie dans un instant."); }
  return [code, await push(code, [{ e: "c", m: mode, ...me }], LIFE)];
}
async function quick(res, me) {
  for (let i = 0; i < 6; i++) {
    const raw = await kv.cmd("LPOP", QUEUE); if (!raw) break;
    const w = JSON.parse(raw); if (w.i === me.i || Date.now() - w.at > 14000) continue; // trop vieux : ce joueur affronte déjà un fantôme
    const st = await push(w.c, [{ e: "j", ...me }]);
    if (st.players.some((p) => p.i === me.i)) return reply(res, w.c, st);
  }
  const [code, st] = await create(me, "quick");
  await kv.pipe([["RPUSH", QUEUE, JSON.stringify({ c: code, i: me.i, at: Date.now() })], ["EXPIRE", QUEUE, "60"]]);
  return reply(res, code, st);
}
async function ghost(res, me, code) {
  let st = await load(code);
  if (st.start || st.host !== me.i || Date.now() - st.created < 6000) return reply(res, code, st);
  const pool = parse(await kv.cmd("LRANGE", GHOSTS, "0", "99")).filter((g) => g.i !== me.i);
  const g = pool.length ? pool[crypto.randomInt(pool.length)] : null;
  st = await push(code, [g ? { e: "g", n: g.n, l: g.l } : { e: "g", n: "Robot", b: 1, l: Array.from({ length: D.DRAWS }, () => D.roll()) }]);
  return reply(res, code, st);
}
async function top(res, key, me, size) {
  const flat = (await kv.cmd("ZREVRANGE", key, "0", String(size - 1), "WITHSCORES")) || [], ids = [], sc = [];
  for (let i = 0; i < flat.length; i += 2) { ids.push(flat[i]); sc.push(Number(flat[i + 1])); }
  const profs = ids.length ? await kv.cmd("MGET", ...ids.map((x) => `op:p:${x}`)) : [];
  const out = { top: ids.map((id, i) => ({ id, name: (profs[i] && JSON.parse(profs[i]).name) || "?", score: sc[i] })), me: null };
  if (ID.test(me || "")) { const [r, s] = await kv.pipe([["ZREVRANK", key, me], ["ZSCORE", key, me]]); if (r !== null && r !== undefined) out.me = { rank: Number(r) + 1, score: Number(s) }; }
  send(res, 200, out);
}

module.exports = handler(async (req, res) => {
  if (req.method === "GET") {
    const q = req.query || Object.fromEntries(new URL(req.url, "http://x").searchParams), me = String(q.me || "");
    if (q.code) return reply(res, String(q.code), await load(String(q.code)));
    if (q.top) return top(res, BOARD, me, 50);
    if (q.daily) return top(res, `op:dday:${day()}`, me, 50);
    if (ID.test(me)) {
      const [pts, rank, st, mine] = await kv.pipe([["ZSCORE", BOARD, me], ["ZREVRANK", BOARD, me], ["HMGET", `op:ds:${me}`, "played", "won"], ["ZSCORE", `op:dday:${day()}`, me]]);
      return send(res, 200, { points: Number(pts) || 0, rank: rank === null || rank === undefined ? 0 : Number(rank) + 1, played: Number(st?.[0]) || 0, won: Number(st?.[1]) || 0, daily: mine === null || mine === undefined ? null : Number(mine) });
    }
    throw fail(400, "Requête inconnue.");
  }
  if (req.method !== "POST") throw fail(405, "Méthode non autorisée.");
  const b = body(req);
  if (await kv.tooMany(`rl:du:${ip(req)}`, 900, 600)) throw fail(429, "Doucement ! Réessaie dans quelques minutes.");
  const me = await who(b), code = String(b.code || "").toUpperCase().replace(/^J(\d{8})-(.*)$/, (_, d, i) => `J${d}-${i.toLowerCase()}`);
  if (b.action === "quick") return quick(res, me);
  if (b.action === "create") return reply(res, ...(await create(me, "private")));
  if (b.action === "daily") {
    const c = `J${day()}-${me.i}`, old = D.replay(parse(await kv.cmd("LRANGE", k(c), "0", "-1")));
    return reply(res, c, old.mode ? old : await push(c, [{ e: "c", m: "daily", ...me }], 3 * 86400));
  }
  if (b.action === "ghost") return ghost(res, me, code);
  const st = await load(code);
  if (b.action === "join") {
    if (st.mode !== "private") throw fail(404, "Ce duel n'existe pas ou n'existe plus.");
    if (st.players.some((p) => p.i === me.i)) return reply(res, code, st);
    if (st.start) throw fail(409, "Ce duel a déjà commencé.");
    const n = await push(code, [{ e: "j", ...me }]);
    if (!n.players.some((p) => p.i === me.i)) throw fail(409, n.start ? "Ce duel a déjà commencé." : "Ce salon est complet (4 joueurs).");
    return reply(res, code, n);
  }
  if (!st.players.some((p) => p.i === me.i)) throw fail(403, "Tu ne participes pas à ce duel.");
  const i = me.i;
  if (b.action === "start") return reply(res, code, await push(code, [{ e: "s", i }]));
  if (b.action === "leave") { await push(code, [{ e: "q", i }]); return send(res, 200, { ok: true }); }
  if (b.action === "rematch") {
    if (st.mode !== "private" || !st.over) throw fail(409, "La revanche est possible une fois le duel fini.");
    const [base, n] = code.split("-"), next = `${base}-${(Number(n) || 1) + 1}`; if (!CODE.test(next)) throw fail(409, "Ça fait beaucoup de revanches : crée un nouveau salon.");
    return reply(res, next, await push(next, [{ e: "c", m: "private", ...me }], LIFE)); // le premier crée le salon, les suivants le rejoignent
  }
  if (!st.start || st.over) return reply(res, code, st);
  if (b.action === "roll") return reply(res, code, await push(code, [{ e: "d", i, ...D.roll(), ...(b.x2 ? { x: 1 } : {}) }]));
  if (b.action === "reroll") return reply(res, code, await push(code, [{ e: "r", i, ...D.roll() }]));
  if (b.action === "finish") return reply(res, code, await push(code, [{ e: "f", i }]));
  throw fail(400, "Action inconnue.");
});
