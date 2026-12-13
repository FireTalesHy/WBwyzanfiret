// /api/auth : créer un compte, se connecter (e-mail + mot de passe), savoir qui est connecté.
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str, isEmail } = require("./_lib/http");
const A = require("./_lib/auth");

const publicUser = (u, s) => ({ email: u.email, name: u.name, provider: s.provider, admin: A.isAdmin(s) });

module.exports = handler(async (req, res) => {
  if (req.method === "GET") {
    const s = A.session(req);
    if (!s) return send(res, 200, { user: null });
    // dernière visite du compte (pour la page Activité des hosts) ; sans effet si la base est absente
    const now = String(Date.now());
    await kv.pipe([["ZADD", "seen", now, s.email], ["ZADD", "users", "NX", now, s.email]]).catch(() => {});
    return send(res, 200, { user: { email: s.email, name: s.name, provider: s.provider, admin: A.isAdmin(s) } });
  }
  if (req.method !== "POST") throw fail(405, "Méthode non prise en charge.");
  const b = body(req);
  const action = str(b.action || req.query?.action, 20);

  if (action === "register") {
    const email = str(b.email, 120).toLowerCase();
    const password = String(b.password || "");
    const name = str(b.name, 40) || email.split("@")[0];
    if (!isEmail(email)) throw fail(400, "Adresse e-mail invalide.");
    if (password.length < 8 || password.length > 128) throw fail(400, "Le mot de passe doit faire au moins 8 caractères.");
    if (await kv.tooMany(`rl:reg:${ip(req)}`, 10, 3600)) throw fail(429, "Trop de comptes créés depuis cette connexion. Réessaie plus tard.");
    // une adresse de l'équipe ne peut créer son compte qu'avec le code host
    let host = false;
    if (A.adminEmails().has(email)) {
      // au plus 20 codes faux par jour, toutes connexions confondues : impossible de deviner le code en essayant
      const fails = Number((await kv.cmd("GET", "rl:hostfail")) || 0);
      if (fails >= 20) throw fail(429, "Trop d'essais de code host aujourd'hui. Réessaie demain.");
      const ok = A.checkHostCode(b.hostCode);
      if (ok === null) throw fail(403, "Les comptes de l'équipe ne sont pas encore ouverts (HOST_CODE manquant sur Vercel).");
      if (!ok) { await kv.tooMany("rl:hostfail", 20, 86400); throw fail(403, "Cette adresse est réservée à l'équipe : indique le code host."); }
      host = true;
    }
    if (await kv.getJSON(`user:${email}`)) throw fail(409, "Un compte existe déjà avec cette adresse. Connecte-toi.");
    const { salt, hash } = A.hashPassword(password);
    const u = { email, name, salt, hash, provider: "password", host, created: Date.now() };
    await kv.setJSON(`user:${email}`, u);
    await kv.pipe([["ZADD", "users", String(u.created), email], ["ZADD", "seen", String(u.created), email]]);
    const s = { email, name, provider: "password", host };
    return send(res, 201, { token: A.sign(s), user: publicUser(u, s) });
  }

  if (action === "login") {
    const email = str(b.email, 120).toLowerCase();
    const password = String(b.password || "");
    if (await kv.tooMany(`rl:login:${ip(req)}:${email}`, 8, 900)) throw fail(429, "Trop d'essais. Attends un quart d'heure.");
    const u = await kv.getJSON(`user:${email}`);
    if (!u || !u.hash || !A.checkPassword(password, u.salt, u.hash)) throw fail(401, "E-mail ou mot de passe incorrect.");
    await kv.pipe([["ZADD", "seen", String(Date.now()), email], ["ZADD", "users", "NX", String(u.created || Date.now()), email]]);
    const s = { email, name: u.name, provider: "password", host: !!u.host };
    return send(res, 200, { token: A.sign(s), user: publicUser(u, s) });
  }

  throw fail(400, "Action inconnue.");
});
