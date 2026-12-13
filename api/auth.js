// /api/auth : créer un compte, se connecter (e-mail ou Google), savoir qui est connecté.
const kv = require("./_lib/kv");
const { send, fail, body, ip, handler, str, isEmail } = require("./_lib/http");
const A = require("./_lib/auth");

const publicUser = (u, s) => ({ email: u.email, name: u.name, provider: s.provider, admin: A.isAdmin(s) });

module.exports = handler(async (req, res) => {
  if (req.method === "GET") {
    const s = A.session(req);
    if (!s) return send(res, 200, { user: null });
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
    if (A.adminEmails().has(email)) throw fail(403, "Pour cette adresse, connecte-toi avec Google.");
    if (await kv.tooMany(`rl:reg:${ip(req)}`, 10, 3600)) throw fail(429, "Trop de comptes créés depuis cette connexion. Réessaie plus tard.");
    if (await kv.getJSON(`user:${email}`)) throw fail(409, "Un compte existe déjà avec cette adresse. Connecte-toi.");
    const { salt, hash } = A.hashPassword(password);
    const u = { email, name, salt, hash, provider: "password", created: Date.now() };
    await kv.setJSON(`user:${email}`, u);
    const s = { email, name, provider: "password" };
    return send(res, 201, { token: A.sign(s), user: publicUser(u, s) });
  }

  if (action === "login") {
    const email = str(b.email, 120).toLowerCase();
    const password = String(b.password || "");
    if (await kv.tooMany(`rl:login:${ip(req)}:${email}`, 8, 900)) throw fail(429, "Trop d'essais. Attends un quart d'heure.");
    const u = await kv.getJSON(`user:${email}`);
    if (!u || !u.hash || !A.checkPassword(password, u.salt, u.hash)) throw fail(401, "E-mail ou mot de passe incorrect.");
    const s = { email, name: u.name, provider: "password" };
    return send(res, 200, { token: A.sign(s), user: publicUser(u, s) });
  }

  if (action === "google") {
    const g = await A.verifyGoogle(str(b.credential, 4096));
    const prev = (await kv.getJSON(`user:${g.email}`)) || {};
    const u = { ...prev, email: g.email, name: prev.name || g.name, google: true, picture: g.picture, created: prev.created || Date.now() };
    await kv.setJSON(`user:${g.email}`, u);
    const s = { email: g.email, name: u.name, provider: "google" };
    return send(res, 200, { token: A.sign(s), user: publicUser(u, s) });
  }

  throw fail(400, "Action inconnue.");
});
