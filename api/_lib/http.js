// Petits outils HTTP communs : CORS, réponses JSON, erreurs, adresse IP.
const DEFAULT_ORIGINS = ["https://firetaleshy.github.io"];

function allowed(origin) {
  if (!origin) return false;
  const extra = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if ([...DEFAULT_ORIGINS, ...extra].includes(origin)) return true;
  // le site lui-même sur Vercel (production et prévisualisations)
  return /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin) && /(gamebank|wbwyzanfiret)/i.test(origin);
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (allowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "600");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return true; }
  return false;
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

function fail(status, message) { const e = new Error(message); e.status = status; return e; }

function body(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === "string") { try { return JSON.parse(b); } catch { return {}; } }
  return b;
}

function ip(req) {
  return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
}

// enveloppe commune : CORS, erreurs propres
function handler(fn) {
  return async (req, res) => {
    if (cors(req, res)) return;
    try { await fn(req, res); }
    catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(e);
      send(res, status, { error: status >= 500 && !e.status ? "Erreur du serveur, réessaie dans un moment." : e.message });
    }
  };
}

const str = (v, max) => String(v == null ? "" : v).replace(/\u0000/g, "").trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 120;

module.exports = { cors, send, fail, body, ip, handler, str, isEmail };
