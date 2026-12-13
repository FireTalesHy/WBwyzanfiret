// /api/config : réglages publics pour le site (identifiant client Google, état du service).
const kv = require("./_lib/kv");
const { send, handler } = require("./_lib/http");

module.exports = handler(async (req, res) => {
  send(res, 200, {
    googleClientId: process.env.GOOGLE_CLIENT_ID || "",
    database: kv.ready(),
    auth: !!((process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 24) || process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN),
  });
});
