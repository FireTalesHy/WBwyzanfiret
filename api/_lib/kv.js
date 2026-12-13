// Accès à la base Redis (Upstash, via l'intégration Vercel) par son API REST.
// Variables d'environnement : KV_REST_API_URL et KV_REST_API_TOKEN
// (ou UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN).
const BASE = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

function ready() { return !!(BASE() && TOKEN()); }

async function call(path, body) {
  if (!ready()) { const e = new Error("La base de données n'est pas encore configurée sur Vercel."); e.status = 503; throw e; }
  const r = await fetch(BASE().replace(/\/$/, "") + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `Erreur base de données (${r.status})`);
  return j;
}
async function cmd(...args) { return (await call("", args)).result; }
async function pipe(cmds) { return (await call("/pipeline", cmds)).map((x) => { if (x.error) throw new Error(x.error); return x.result; }); }

async function getJSON(key) { const v = await cmd("GET", key); return v ? JSON.parse(v) : null; }
async function setJSON(key, val) { return cmd("SET", key, JSON.stringify(val)); }

// compteur limité dans le temps (anti-spam) : renvoie true si la limite est dépassée
async function tooMany(key, max, seconds) {
  const [n] = await pipe([["INCR", key], ["EXPIRE", key, String(seconds), "NX"]]);
  return n > max;
}

module.exports = { ready, cmd, pipe, getJSON, setJSON, tooMany };
