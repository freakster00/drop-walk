// Admin only.
//   PUT /api/admin/settings  <- { npcs: boolean }   shows or hides the walking visitors
import type { NextRequest } from "next/server";
import { refuse } from "@/lib/server/admin";
import { readBrands, showNpcs } from "@/lib/server/brands";
import { failed, send } from "@/lib/server/redis";

export async function PUT(req: NextRequest) {
  const no = refuse(req);
  if (no) return no;
  const body = await req.json().catch(() => null);
  if (typeof body?.npcs !== "boolean") return send(400, { error: "Send npcs as true or false" });
  try {
    await showNpcs(body.npcs);
    return send(200, await readBrands());
  } catch (e) {
    return failed(e);
  }
}
