// /api/requests : envoyer une demande (tout le monde), lire ses demandes (connecté),
// lire, traiter et supprimer toutes les demandes (hosts uniquement).
const crypto = require("crypto");
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str, isEmail } = require("./_lib/http");
const A = require("./_lib/auth");

const TYPES = ["idee", "bug", "question", "autre"];
const STATUS = ["nouvelle", "en_cours", "faite", "refusee"];
const GAME = /^[a-z0-9-]{2,30}$/;

async function load(ids) {
  if (!ids || !ids.length) return [];
  const vals = await kv.cmd("MGET", ...ids.map((i) => `req:${i}`));
  return vals.filter(Boolean).map((v) => JSON.parse(v));
}
// ce qu'un joueur voit de sa propre demande (sans les notes internes)
const mine = (r) => ({ id: r.id, game: r.game, type: r.type, title: r.title, message: r.message, status: r.status, reply: r.reply, created: r.created, updated: r.updated });

module.exports = handler(async (req, res) => {
  const s = A.session(req);
  const admin = A.isAdmin(s);

  if (req.method === "POST") {
    const b = body(req);
    if (str(b.website, 200)) return send(res, 201, { ok: true });          // piège à robots : on fait semblant
    const game = str(b.game, 30).toLowerCase();
    const type = str(b.type, 12);
    const title = str(b.title, 100);
    const message = str(b.message, 2000);
    const contact = str(b.contact, 120).toLowerCase();
    if (!GAME.test(game)) throw fail(400, "Choisis le jeu concerné.");
    if (!TYPES.includes(type)) throw fail(400, "Choisis le type de demande.");
    if (title.length < 3) throw fail(400, "Donne un titre à ta demande (3 caractères au moins).");
    if (message.length < 10) throw fail(400, "Décris ta demande en quelques mots (10 caractères au moins).");
    if (contact && !isEmail(contact)) throw fail(400, "L'adresse de contact n'est pas valide.");
    const limit = s ? 15 : 5;
    if (await kv.tooMany(`rl:req:${s ? s.email : ip(req)}`, limit, 3600)) throw fail(429, "Tu as envoyé beaucoup de demandes. Réessaie dans une heure.");
    const now = Date.now();
    const id = now.toString(36) + crypto.randomBytes(4).toString("hex");
    const r = {
      id, game, type, title, message,
      contact: s ? s.email : contact,
      author: s ? { email: s.email, name: s.name } : null,
      status: "nouvelle", reply: "", note: "", created: now, updated: now,
    };
    const cmds = [["SET", `req:${id}`, JSON.stringify(r)], ["ZADD", "reqs", String(now), id]];
    if (s) cmds.push(["ZADD", `reqs:u:${s.email}`, String(now), id]);
    await kv.pipe(cmds);
    return send(res, 201, { ok: true, id });
  }

  if (req.method === "GET") {
    if (!s) throw fail(401, "Connecte-toi pour voir tes demandes.");
    if (admin && req.query?.scope !== "mine") {
      const ids = await kv.cmd("ZREVRANGE", "reqs", "0", "499");
      const list = await load(ids);
      return send(res, 200, { admin: true, requests: list });
    }
    const ids = await kv.cmd("ZREVRANGE", `reqs:u:${s.email}`, "0", "99");
    return send(res, 200, { admin, requests: (await load(ids)).map(mine) });
  }

  if (req.method === "PATCH") {
    if (!admin) throw fail(403, "Réservé aux hosts de GameBank.");
    const b = body(req);
    const id = str(b.id, 40);
    const r = await kv.getJSON(`req:${id}`);
    if (!r) throw fail(404, "Demande introuvable.");
    if (b.status != null) { if (!STATUS.includes(b.status)) throw fail(400, "Statut inconnu."); r.status = b.status; }
    if (b.reply != null) r.reply = str(b.reply, 1000);
    if (b.note != null) r.note = str(b.note, 1000);
    r.updated = Date.now();
    r.handledBy = s.email;
    await kv.setJSON(`req:${id}`, r);
    return send(res, 200, { ok: true, request: r });
  }

  if (req.method === "DELETE") {
    if (!admin) throw fail(403, "Réservé aux hosts de GameBank.");
    const id = str(body(req).id || req.query?.id, 40);
    const r = await kv.getJSON(`req:${id}`);
    if (!r) throw fail(404, "Demande introuvable.");
    const cmds = [["DEL", `req:${id}`], ["ZREM", "reqs", id]];
    if (r.author) cmds.push(["ZREM", `reqs:u:${r.author.email}`, id]);
    await kv.pipe(cmds);
    return send(res, 200, { ok: true });
  }

  throw fail(405, "Méthode non prise en charge.");
});
