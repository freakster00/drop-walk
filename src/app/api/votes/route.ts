// Live votes for student projects.
//   GET  /api/votes        -> { votes: { stallId: count } }   (shared, cached for 2 seconds)
//   GET  /api/votes?me=1   -> { votes, mine: [stallId] }
//   POST /api/votes        <- { id, on }   on=true votes, on=false takes the vote back
// Needs a Redis database connected in Vercel (Storage > Upstash for Redis).
import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { EXPO } from "@/data/expo";
import { configured, failed, redis, remember, sameOrigin, send, tooMany, visitorOf } from "@/lib/server/redis";

export const dynamic = "force-dynamic";

const RULES = EXPO.event.voting;
const PROJECTS = new Set(EXPO.stalls.filter((s) => s.type === "student").map((s) => s.id));

async function counts() {
  const flat = (await redis<string[] | null>("HGETALL", "expo:votes")) ?? [];
  const out: Record<string, number> = {};
  for (let i = 0; i < flat.length; i += 2)
    if (PROJECTS.has(flat[i])) out[flat[i]] = Math.max(0, Number(flat[i + 1]) || 0);
  return out;
}

export async function GET(req: NextRequest) {
  if (!configured()) return send(503, { error: "not-configured" });
  try {
    if (req.nextUrl.searchParams.get("me") !== "1")
      return send(200, { votes: await counts() }, "public, max-age=0, s-maxage=2, stale-while-revalidate=5");
    const voter = visitorOf(req);
    const [votes, mine] = await Promise.all([counts(), voter ? redis<string[]>("SMEMBERS", "expo:voter:" + voter) : []]);
    return send(200, { votes, mine: mine.filter((id) => PROJECTS.has(id)) });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: NextRequest) {
  if (!configured()) return send(503, { error: "not-configured" });
  try {
    if (!sameOrigin(req)) return send(403, { error: "origin" });
    if (!RULES.open) return send(403, { error: "closed" });
    const body = await req.json().catch(() => null);
    if (!body || !PROJECTS.has(body.id) || typeof body.on !== "boolean") return send(400, { error: "bad-request" });
    if (await tooMany(req, "expo:ip:", 400)) return send(429, { error: "busy" });

    const known = visitorOf(req);
    const voter = known ?? randomBytes(16).toString("hex");
    const reply = (status: number, data: object) => {
      const res = send(status, data);
      if (!known) remember(res, voter);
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
