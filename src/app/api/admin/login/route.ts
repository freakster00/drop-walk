import type { NextRequest } from "next/server";
import { COOKIE, missing, newSession, rightPassword } from "@/lib/server/admin";
import { failed, sameOrigin, send, tooMany } from "@/lib/server/redis";

const options = { httpOnly: true, secure: true, sameSite: "strict", path: "/" } as const;

export async function POST(req: NextRequest) {
  if (missing().length) return send(503, { error: "The admin page is not set up yet" });
  if (!sameOrigin(req)) return send(403, { error: "Not allowed from another site" });
  try {
    if (await tooMany(req, "expo:login:", 10)) return send(429, { error: "Too many tries. Wait 10 minutes" });
    const body = await req.json().catch(() => null);
    if (!rightPassword(body?.password)) return send(401, { error: "Wrong password" });
    const res = send(200, { ok: true }),
      s = newSession();
    res.cookies.set(COOKIE, s.value, { ...options, maxAge: s.maxAge });
    return res;
  } catch (e) {
    return failed(e);
  }
}
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return send(403, { error: "Not allowed from another site" });
  const res = send(200, { ok: true });
  res.cookies.set(COOKIE, "", { ...options, maxAge: 0 });
  return res;
}
