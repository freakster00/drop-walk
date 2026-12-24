// Admin only.
//   PUT /api/admin/settings  <- { npcs?: boolean, stalls?: boolean, tap?: "stall" | "game" }
import type { NextRequest } from "next/server";
import type { Settings } from "@/data/settings";
import { refuse } from "@/lib/server/admin";
import { readBrands, saveSettings } from "@/lib/server/brands";
import { failed, send } from "@/lib/server/redis";

export async function PUT(req: NextRequest) {
  const no = refuse(req);
  if (no) return no;
  const body = await req.json().catch(() => null);
  const patch: Partial<Settings> = {};
  if (typeof body?.npcs === "boolean") patch.npcs = body.npcs;
  if (typeof body?.stalls === "boolean") patch.stalls = body.stalls;
  if (body?.tap === "stall" || body?.tap === "game") patch.tap = body.tap;
  if (!Object.keys(patch).length) return send(400, { error: "Nothing to change" });
  try {
    await saveSettings(patch);
    return send(200, await readBrands());
  } catch (e) {
    return failed(e);
  }
}
