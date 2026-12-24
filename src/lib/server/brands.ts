import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { type BrandInput, PRESETS, toSponsor } from "@/data/brands";
import { EXPO } from "@/data/expo";
import { PACKS } from "@/data/sponsors";
import type { Sponsor } from "@/data/types";
import { configured, pipeline, redis } from "./redis";

/* Where brands are kept: one hash of brands, the id of the live one, and one key per picture. */
const BRANDS = "expo:brands",
  LIVE = "expo:brand:live",
  NPCS = "expo:npcs",
  TAG = "brands";
export const imageKey = (id: string) => "expo:img:" + id;
export const NONE = "none";

/** `npcs`: whether walking visitors are shown. Off until switched on. */
type Saved = { live: string; brands: Record<string, BrandInput>; npcs: boolean };
export async function readBrands(): Promise<Saved> {
  const [flat, live, npcs] = await pipeline([["HGETALL", BRANDS], ["GET", LIVE], ["GET", NPCS]]);
  const brands: Saved["brands"] = Object.fromEntries(PRESETS.map((p) => [p.id, p]));
  for (let i = 0; i < (flat?.length ?? 0); i += 2) brands[flat[i]] = JSON.parse(flat[i + 1]);
  return { live: live ?? EXPO.event.sponsor, brands, npcs: npcs === "1" };
}
const cached = unstable_cache(readBrands, ["expo-brands"], { tags: [TAG], revalidate: 300 });

async function saved(): Promise<Saved> {
  const fallback = { live: EXPO.event.sponsor, brands: Object.fromEntries(PRESETS.map((p) => [p.id, p])), npcs: false };
  if (!configured()) return fallback;
  try {
    return await cached();
  } catch (e) {
    // a failed refresh keeps the last good page, but a build has none to keep
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.error(e);
    return fallback;
  }
}
const pick = (s: Saved, id: string): Sponsor | null =>
  Object.hasOwn(PACKS, id) ? PACKS[id] : Object.hasOwn(s.brands, id) ? toSponsor(s.brands[id]) : null;

export async function liveBrand() {
  const s = await saved();
  return pick(s, s.live);
}
export const brandById = async (id: string) => pick(await saved(), id);
export const npcsShown = async () => (await saved()).npcs;

const picturesOf = (b?: BrandInput) => (b ? [b.logo, ...b.photos.map((p) => p.img)].filter(Boolean) : []);
const changed = () => {
  revalidateTag(TAG, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/for/[brand]", "page");
};
const DAY = 86400;

/** False when an uploaded picture is gone (uploads that are never saved expire after a day). */
export async function saveBrand(b: BrandInput) {
  const old = (await readBrands()).brands[b.id],
    keep = picturesOf(b);
  if (keep.length && (await redis<number>("EXISTS", ...keep.map(imageKey))) < keep.length) return false;
  await pipeline([
    ["HSET", BRANDS, b.id, JSON.stringify(b)],
    ...keep.map((i) => ["PERSIST", imageKey(i)]),
    // pages already open may still want the old pictures
    ...picturesOf(old).filter((i) => !keep.includes(i)).map((i) => ["EXPIRE", imageKey(i), DAY]),
  ]);
  changed();
  return true;
}
export async function removeBrand(id: string) {
  const { brands, live } = await readBrands();
  if (id === live) return false;
  await pipeline([["HDEL", BRANDS, id], ...picturesOf(brands[id]).map((i) => ["EXPIRE", imageKey(i), DAY])]);
  changed();
  return true;
}
export async function goLive(id: string) {
  const { brands } = await readBrands();
  if (id !== NONE && !Object.hasOwn(PACKS, id) && !Object.hasOwn(brands, id)) return false;
  await redis("SET", LIVE, id);
  changed();
  return true;
}
export async function showNpcs(on: boolean) {
  await redis("SET", NPCS, on ? "1" : "0");
  changed();
}
