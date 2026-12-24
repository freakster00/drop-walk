import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/* Upstash for Redis over REST, plus what the API routes share. No npm packages. */
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const configured = () => !!url() && !!token();

type Cmd = (string | number)[];

async function call(path: string, body: unknown) {
  const r = await fetch(url()!.replace(/\/$/, "") + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token() },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "redis " + r.status);
  return j;
}

export async function redis<T>(...cmd: Cmd): Promise<T> {
  return (await call("", cmd.map(String))).result;
}

/** Several commands in one round trip. */
export async function pipeline(cmds: Cmd[]): Promise<any[]> {
  const rows: { result?: unknown; error?: string }[] = await call(
    "/pipeline",
    cmds.map((c) => c.map(String)),
  );
  return rows.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

export const send = (status: number, body: object, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache } });

export const failed = (e: unknown) => {
  console.error(e);
  return send(502, { error: "storage" });
};

/** True only for requests sent by our own page. */
export function sameOrigin(req: NextRequest) {
  try {
    return new URL(req.headers.get("origin") ?? "").host === req.headers.get("host");
  } catch {
    return false;
  }
}

/** Slows down scripts. Keep limits high: a whole campus can share one address. */
export async function tooMany(req: NextRequest, prefix: string, limit: number) {
  const key = prefix + createHash("sha256").update(req.headers.get("x-real-ip") ?? "").digest("hex").slice(0, 24);
  const hits = await redis<number>("INCR", key);
  if (hits === 1) await redis("EXPIRE", key, 600);
  return hits > limit;
}

const COOKIE = "expo_voter";
export const visitorOf = (req: NextRequest) => {
  const v = req.cookies.get(COOKIE)?.value;
  return v && /^[a-f0-9]{32}$/.test(v) ? v : null;
};
export const remember = (res: NextResponse, visitor: string) =>
  res.cookies.set(COOKIE, visitor, { path: "/", maxAge: 31536000, httpOnly: true, secure: true, sameSite: "lax" });
