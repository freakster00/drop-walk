// Gifts for the robot fight that is on right now.
//   GET  /api/robowars  -> BattleReply (shared, cached for 1 second)
//   POST /api/robowars  <- { n, side, id, items: [[giftId, count]] }   n = match number
// Match timing comes from lib/robowars, so there is nothing to start or stop. Keys expire by themselves.
import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { clockAt, giftOf, VISITOR_CAP, type BattleReply, type Fan, type FeedItem } from "@/lib/robowars";
import { configured, failed, pipeline, redis, remember, sameOrigin, send, tooMany, visitorOf } from "@/lib/server/redis";

export const dynamic = "force-dynamic";

const KEEP = 300;
const key = (n: number, part: string) => `robo:${n}:${part}`;
/** A public name that cannot be traced back to the cookie. */
const tagOf = (visitor: string) => "Fan " + createHash("sha256").update("fan" + visitor).digest("hex").slice(0, 4).toUpperCase();

const readCmds = (n: number) => [
  ["HMGET", key(n, "pts"), "0", "1"],
  ["ZREVRANGE", key(n, "top0"), 0, 2, "WITHSCORES"],
  ["ZREVRANGE", key(n, "top1"), 0, 2, "WITHSCORES"],
  ["LRANGE", key(n, "feed"), 0, 11],
];
function toReply(n: number, [pts, top0, top1, feed]: any[], me: string | null): BattleReply {
  const fans = (flat: string[] | null) => {
    const out: Fan[] = [];
    for (let i = 0; i < (flat?.length ?? 0); i += 2) out.push({ who: flat![i], points: Number(flat![i + 1]) });
    return out;
  };
  return {
    now: Date.now(),
    n,
    gifts: [Number(pts?.[0]) || 0, Number(pts?.[1]) || 0],
    top: [fans(top0), fans(top1)],
    feed: (feed ?? []).map((s: string) => JSON.parse(s) as FeedItem),
    me,
  };
}

export async function GET() {
  if (!configured()) return send(503, { error: "not-configured" });
  try {
    const { n } = clockAt(Date.now());
    return send(200, toReply(n, await pipeline(readCmds(n)), null), "public, max-age=0, s-maxage=1");
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: NextRequest) {
  if (!configured()) return send(503, { error: "not-configured" });
  try {
    if (!sameOrigin(req)) return send(403, { error: "origin" });
    const body = await req.json().catch(() => null);
    const side = body?.side,
      items: unknown = body?.items;
    if ((side !== 0 && side !== 1) || !/^[a-z0-9]{6,16}$/.test(body.id) || !Array.isArray(items) || !items.length || items.length > 8)
      return send(400, { error: "bad-request" });

    let base = 0;
    const given: [string, number][] = [];
    for (const it of items) {
      const gift = Array.isArray(it) ? giftOf(it[0]) : undefined,
        count = Array.isArray(it) ? it[1] : 0;
      if (!gift || !Number.isInteger(count) || count < 1 || count > 100) return send(400, { error: "bad-request" });
      base += gift.points * count;
      given.push([gift.id, count]);
    }

    // a gift sent in the last moment may land just after the bell
    const clock = clockAt(Date.now()),
      late = clockAt(Date.now() - 1500);
    const at = clock.phase === "fight" ? clock : late;
    if (at.phase !== "fight" || body.n !== at.n) return send(409, { error: "over" });
    if (await tooMany(req, "robo:ip:", 3000)) return send(429, { error: "busy" });

    const known = visitorOf(req);
    const visitor = known ?? randomBytes(16).toString("hex");
    const cap = key(at.n, "cap:" + visitor);
    const [spent] = await pipeline([["INCRBY", cap, base], ["EXPIRE", cap, KEEP]]);
    if (spent > VISITOR_CAP) {
      await redis("DECRBY", cap, base);
      return send(429, { error: "limit" });
    }

    const who = tagOf(visitor),
      points = base * (at.rush ? 2 : 1);
    const lines = given.map(([gift, n]) => JSON.stringify({ id: body.id + gift, who, side, gift, n } satisfies FeedItem));
    const writes = [
      ["HINCRBY", key(at.n, "pts"), side, points],
      ["ZINCRBY", key(at.n, "top" + side), points, who],
      ["LPUSH", key(at.n, "feed"), ...lines],
      ["LTRIM", key(at.n, "feed"), 0, 29],
      ...["pts", "top" + side, "feed"].map((k) => ["EXPIRE", key(at.n, k), KEEP]),
    ];
    const rows = await pipeline([...writes, ...readCmds(at.n)]);
    const res = send(200, toReply(at.n, rows.slice(writes.length), who));
    if (!known) remember(res, visitor);
    return res;
  } catch (e) {
    return failed(e);
  }
}
