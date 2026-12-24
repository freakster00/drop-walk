// Pictures uploaded in /admin. An id never changes its content, so browsers and the CDN keep it.
import { imageKey } from "@/lib/server/brands";
import { configured, failed, redis, send } from "@/lib/server/redis";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!configured() || !/^[a-f0-9]{24}$/.test(id)) return send(404, { error: "not-found" });
  try {
    const v = await redis<string | null>("GET", imageKey(id));
    if (!v) return send(404, { error: "not-found" });
    const cut = v.indexOf(":");
    return new Response(Buffer.from(v.slice(cut + 1), "base64"), {
      headers: {
        "Content-Type": "image/" + v.slice(0, cut),
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return failed(e);
  }
}
