// Sessions signées (HMAC), mots de passe (scrypt), vérification Google, rôles.
const crypto = require("crypto");
const { fail } = require("./http");

// adresses qui ont accès aux demandes des joueurs (en plus de ADMIN_EMAILS sur Vercel)
const BUILTIN_ADMINS = ["fouyutab@gmail.com", "cedric.babec@gmail.com", "dedouchec@gmail.com"];
function adminEmails() {
  const env = (process.env.ADMIN_EMAILS || "").split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  return new Set([...BUILTIN_ADMINS, ...env]);
}
function secret() {
  // AUTH_SECRET est facultatif : sinon la clé est dérivée du jeton de la base (déjà secret, posé par Vercel).
  let s = process.env.AUTH_SECRET;
  if (!s || s.length < 24) {
    const t = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!t) throw fail(503, "La connexion n'est pas encore configurée sur Vercel.");
    s = crypto.createHash("sha256").update("gamebank-session:" + t).digest("hex");
  }
  return s;
}
const b64 = (buf) => Buffer.from(buf).toString("base64url");
const DAYS = 30;

function sign(user) {
  const payload = b64(JSON.stringify({ e: user.email, n: user.name, p: user.provider, x: Date.now() + DAYS * 864e5 }));
  const mac = b64(crypto.createHmac("sha256", secret()).update(payload).digest());
  return `${payload}.${mac}`;
}
function verify(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, mac] = token.split(".");
  const good = b64(crypto.createHmac("sha256", secret()).update(payload).digest());
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!p.e || p.x < Date.now()) return null;
    return { email: p.e, name: p.n, provider: p.p };
  } catch { return null; }
}
function session(req) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? verify(h.slice(7)) : null;
}
// seuls les comptes Google (adresse vérifiée par Google) peuvent être « host »
function isAdmin(s) { return !!s && s.provider === "google" && adminEmails().has(s.email); }

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return { salt, hash };
}
function checkPassword(password, salt, hash) {
  const h = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  const ref = Buffer.from(hash, "hex");
  return ref.length === h.length && crypto.timingSafeEqual(h, ref);
}

async function verifyGoogle(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw fail(503, "La connexion Google n'est pas encore configurée sur Vercel (GOOGLE_CLIENT_ID).");
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential));
  if (!r.ok) throw fail(401, "Connexion Google refusée.");
  const t = await r.json();
  const okIss = t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com";
  if (t.aud !== clientId || !okIss || String(t.email_verified) !== "true" || Number(t.exp) * 1000 < Date.now()) throw fail(401, "Connexion Google refusée.");
  return { email: String(t.email).toLowerCase(), name: String(t.name || t.given_name || t.email.split("@")[0]).slice(0, 40), picture: t.picture || "" };
}

module.exports = { sign, verify, session, isAdmin, adminEmails, hashPassword, checkPassword, verifyGoogle };
