// Admin only. POST the bytes of a PNG, JPEG or WebP -> { id }. Saving a brand that uses it keeps it for good.
import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { refuse } from "@/lib/server/admin";
import { imageKey } from "@/lib/server/brands";
import { failed, redis, send } from "@/lib/server/redis";

const MAX = 700_000;
// SVG is left out on purpose: it can carry scripts. The admin page turns SVG logos into pictures first.
function kind(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function POST(req: NextRequest) {
  const no = refuse(req);
  if (no) return no;
  try {
    if (Number(req.headers.get("content-length")) > MAX) return send(413, { error: "That picture is too big" });
    const b = Buffer.from(await req.arrayBuffer());
    if (b.length > MAX) return send(413, { error: "That picture is too big" });
    const type = kind(b);
    if (!type) return send(400, { error: "Use a PNG, JPG or WebP picture" });
    const id = randomBytes(12).toString("hex");
    await redis("SET", imageKey(id), type + ":" + b.toString("base64"), "EX", 86400);
    return send(200, { id });
  } catch (e) {
    return failed(e);
  }
}
