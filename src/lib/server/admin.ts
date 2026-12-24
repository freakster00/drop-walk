import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { configured, sameOrigin, send } from "./redis";

/* One shared password, from the ADMIN_PASSWORD environment variable. */
export const COOKIE = "expo_admin";
const WEEK = 7 * 86400;
const password = () => process.env.ADMIN_PASSWORD ?? "";
export const MIN_PASSWORD = 8;
/** What is still missing before /admin can be used. */
export const missing = () => [
  ...(configured() ? [] : ["database"]),
  ...(password().length >= MIN_PASSWORD ? [] : ["password"]),
];

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
export const rightPassword = (p: unknown) => typeof p === "string" && password().length >= MIN_PASSWORD && same(p, password());

// changing the password signs everybody out, because it is the signing key
const sign = (until: string) => createHmac("sha256", "expo-admin:" + password()).update(until).digest("hex");
export function newSession() {
  const until = String(Math.floor(Date.now() / 1000) + WEEK);
  return { value: until + "." + sign(until), maxAge: WEEK };
}
export function validSession(v: string | undefined) {
  if (!v || password().length < MIN_PASSWORD) return false;
  const [until, mac = ""] = v.split(".");
  return same(mac, sign(until)) && Number(until) > Date.now() / 1000;
}

/** Every admin API route starts here. Returns the refusal to send, or null to carry on. */
export function refuse(req: NextRequest) {
  if (missing().length) return send(503, { error: "The admin page is not set up yet" });
  if (!sameOrigin(req)) return send(403, { error: "Not allowed from another site" });
  if (!validSession(req.cookies.get(COOKIE)?.value)) return send(401, { error: "Please sign in again" });
  return null;
}
