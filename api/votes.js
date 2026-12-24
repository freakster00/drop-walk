// Live votes for student projects.
//   GET  /api/votes        -> { votes: { stallId: count } }   (shared, cached for 2 seconds)
//   GET  /api/votes?me=1   -> { votes, mine: [stallId] }
//   POST /api/votes        <- { id, on }   on=true votes, on=false takes the vote back
// Needs a Redis database connected in Vercel (Storage > Upstash for Redis). No npm packages.
const crypto = require("crypto");
global.window = global.window || {};
require("../expo-data.js"); // same file the page uses, so only real student stalls can get votes
const EXPO = global.window.EXPO || {};
const RULES = Object.assign({ open: true, maxVotes: 3 }, (EXPO.event || {}).voting);
const PROJECTS = new Set((EXPO.stalls || []).filter(s => s.type === "student").map(s => s.id));

const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(...cmd) {
  const r = await fetch(url(), { method: "POST", headers: { Authorization: "Bearer " + token() }, body: JSON.stringify(cmd.map(String)) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "redis " + r.status);
  return j.result;
}
async function counts() {
  const flat = (await redis("HGETALL", "expo:votes")) || [], out = {};
  for (let i = 0; i < flat.length; i += 2) if (PROJECTS.has(flat[i])) out[flat[i]] = Math.max(0, +flat[i + 1] || 0);
  return out;
}
const voterOf = req => (/(?:^|;\s*)expo_voter=([a-f0-9]{32})(?:;|$)/.exec(req.headers.cookie || "") || [])[1];

module.exports = async (req, res) => {
  const send = (code, body, cache) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", cache || "no-store"); res.end(JSON.stringify(body)); };
  if (!url() || !token()) return send(503, { error: "not-configured" });
  try {
    let voter = voterOf(req);
    if (req.method === "GET") {
      if (!/[?&]me=1/.test(req.url)) return send(200, { votes: await counts() }, "public, max-age=0, s-maxage=2, stale-while-revalidate=5");
      const [votes, mine] = await Promise.all([counts(), voter ? redis("SMEMBERS", "expo:voter:" + voter) : []]);
      return send(200, { votes, mine: mine.filter(id => PROJECTS.has(id)) });
    }
    if (req.method !== "POST") return send(405, { error: "method" });
    // only accept votes sent by our own page
    let from = ""; try { from = new URL(req.headers.origin).host; } catch (e) {}
    if (from !== req.headers.host) return send(403, { error: "origin" });
    if (!RULES.open) return send(403, { error: "closed" });
    let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
    if (!body || !PROJECTS.has(body.id) || typeof body.on !== "boolean") return send(400, { error: "bad-request" });
    // slows down scripts; kept high because a whole campus can share one address
    const ip = crypto.createHash("sha256").update(String(req.headers["x-real-ip"] || "")).digest("hex").slice(0, 24), key = "expo:ip:" + ip;
    const hits = await redis("INCR", key); if (hits === 1) await redis("EXPIRE", key, 600);
    if (hits > 400) return send(429, { error: "busy" });
    if (!voter) { voter = crypto.randomBytes(16).toString("hex"); res.setHeader("Set-Cookie", "expo_voter=" + voter + "; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax"); }
    const mineKey = "expo:voter:" + voter;
    if (body.on) {
      if (await redis("SADD", mineKey, body.id)) {
        if ((await redis("SCARD", mineKey)) > RULES.maxVotes) { await redis("SREM", mineKey, body.id); return send(409, { error: "limit" }); }
        await redis("HINCRBY", "expo:votes", body.id, 1);
      }
    } else if (await redis("SREM", mineKey, body.id)) await redis("HINCRBY", "expo:votes", body.id, -1);
    const [votes, mine] = await Promise.all([counts(), redis("SMEMBERS", mineKey)]);
    send(200, { votes, mine });
  } catch (e) { console.error(e); send(502, { error: "storage" }); }
};
