// Live votes for student projects.
//   GET  /api/votes        -> { votes: { stallId: count } }   (shared, cached for 2 seconds)
//   GET  /api/votes?me=1   -> { votes, mine: [stallId] }
//   POST /api/votes        <- { id, on }   on=true votes, on=false takes the vote back
// Needs a Redis database connected in Vercel (Storage > Upstash for Redis). No npm packages.
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { EXPO } from "@/data/expo";

export const dynamic = "force-dynamic";

const RULES = EXPO.event.voting;
const PROJECTS = new Set(EXPO.stalls.filter((s) => s.type === "student").map((s) => s.id));
const COOKIE = "expo_voter";

const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis<T>(...cmd: (string | number)[]): Promise<T> {
  const r = await fetch(url()!, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() },
    body: JSON.stringify(cmd.map(String)),
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "redis " + r.status);
  return j.result;
}

async function counts() {
  const flat = (await redis<string[] | null>("HGETALL", "expo:votes")) ?? [];
  const out: Record<string, number> = {};
  for (let i = 0; i < flat.length; i += 2)
    if (PROJECTS.has(flat[i])) out[flat[i]] = Math.max(0, Number(flat[i + 1]) || 0);
  return out;
}

const send = (status: number, body: object, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache } });

const voterOf = (req: NextRequest) => {
  const v = req.cookies.get(COOKIE)?.value;
  return v && /^[a-f0-9]{32}$/.test(v) ? v : null;
};

const failed = (e: unknown) => {
  console.error(e);
  return send(502, { error: "storage" });
};

export async function GET(req: NextRequest) {
  if (!url() || !token()) return send(503, { error: "not-configured" });
  try {
    if (req.nextUrl.searchParams.get("me") !== "1")
      return send(200, { votes: await counts() }, "public, max-age=0, s-maxage=2, stale-while-revalidate=5");
    const voter = voterOf(req);
    const [votes, mine] = await Promise.all([
      counts(),
      voter ? redis<string[]>("SMEMBERS", "expo:voter:" + voter) : [],
    ]);
    return send(200, { votes, mine: mine.filter((id) => PROJECTS.has(id)) });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: NextRequest) {
  if (!url() || !token()) return send(503, { error: "not-configured" });
  try {
    // only accept votes sent by our own page
    let from = "";
    try {
      from = new URL(req.headers.get("origin") ?? "").host;
    } catch {}
    if (!from || from !== req.headers.get("host")) return send(403, { error: "origin" });
    if (!RULES.open) return send(403, { error: "closed" });

    const body = await req.json().catch(() => null);
    if (!body || !PROJECTS.has(body.id) || typeof body.on !== "boolean") return send(400, { error: "bad-request" });

    // slows down scripts; kept high because a whole campus can share one address
    const ip = createHash("sha256")
      .update(req.headers.get("x-real-ip") ?? "")
      .digest("hex")
      .slice(0, 24);
    const hits = await redis<number>("INCR", "expo:ip:" + ip);
    if (hits === 1) await redis("EXPIRE", "expo:ip:" + ip, 600);
    if (hits > 400) return send(429, { error: "busy" });

    const known = voterOf(req);
    const voter = known ?? randomBytes(16).toString("hex");
    const reply = (status: number, data: object) => {
      const res = send(status, data);
      if (!known)
        res.cookies.set(COOKIE, voter, { path: "/", maxAge: 31536000, httpOnly: true, secure: true, sameSite: "lax" });
      return res;
    };

    const mineKey = "expo:voter:" + voter;
    if (body.on) {
      if (await redis<number>("SADD", mineKey, body.id)) {
        if ((await redis<number>("SCARD", mineKey)) > RULES.maxVotes) {
          await redis("SREM", mineKey, body.id);
          return reply(409, { error: "limit" });
        }
        await redis("HINCRBY", "expo:votes", body.id, 1);
      }
    } else if (await redis<number>("SREM", mineKey, body.id)) {
      await redis("HINCRBY", "expo:votes", body.id, -1);
    }
    const [votes, mine] = await Promise.all([counts(), redis<string[]>("SMEMBERS", mineKey)]);
    return reply(200, { votes, mine });
  } catch (e) {
    return failed(e);
  }
}
