// Admin only.
//   PUT    /api/admin/brands  <- a brand     saves it
//   POST   /api/admin/brands  <- { live }    puts a brand on the main link ("none" = no sponsor)
//   DELETE /api/admin/brands  <- { id }
import type { NextRequest } from "next/server";
import { parseBrand } from "@/data/brands";
import { refuse } from "@/lib/server/admin";
import { goLive, readBrands, removeBrand, saveBrand } from "@/lib/server/brands";
import { failed, send } from "@/lib/server/redis";

const handle = (run: (body: any) => Promise<string | null>) => async (req: NextRequest) => {
  const no = refuse(req);
  if (no) return no;
  try {
    const error = await run(await req.json().catch(() => null));
    return error ? send(400, { error }) : send(200, await readBrands());
  } catch (e) {
    return failed(e);
  }
};

export const PUT = handle(async (body) => {
  const b = parseBrand(body);
  if (typeof b === "string") return b;
  return (await saveBrand(b)) ? null : "A picture has expired. Upload it again";
});
export const POST = handle(async (body) => (typeof body?.live === "string" && (await goLive(body.live)) ? null : "That brand does not exist"));
export const DELETE = handle(async (body) =>
  typeof body?.id === "string" && (await removeBrand(body.id)) ? null : "This brand is live. Switch to another one first",
);
