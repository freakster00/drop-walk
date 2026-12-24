/* Brands made in /admin, and the starting points for new ones. Shared by the server and the admin page. */
import { atLeast, atMost } from "@/lib/color";
import type { Sponsor } from "./types";

/** 3D items a brand can put on its stall. */
export const ITEMS: Record<string, string> = {
  car: "Car",
  suv: "SUV",
  scooter: "Scooter",
  motorbike: "Motorbike",
  ebike: "E-bike",
  rickshaw: "E-rickshaw",
  charger: "EV charger",
  phone: "Phone",
  laptop: "Laptop",
  vr: "VR headset",
  tower: "Network tower",
  solar: "Solar panel",
  drone: "Drone",
  robotarm: "Robot arm",
  cup: "Cup",
  bag: "Shopping bag",
  card: "Bank card",
  books: "Books",
};

export type BrandInput = {
  id: string;
  name: string;
  tagline: string;
  about: string;
  website: string;
  colors: { dark: string; main: string; accent: string };
  /** Uploaded picture id, or "" to write the name instead. */
  logo: string;
  /** What the logo sits on. White logos need the dark one. */
  logoOn: "light" | "dark";
  item: string;
  photos: { img: string; title: string }[];
  /** A signed sponsor: hides the "pitch concept" note. */
  official: boolean;
};
export const MAX_PHOTOS = 4;

const blank: BrandInput = {
  id: "",
  name: "",
  tagline: "",
  about: "",
  website: "",
  colors: { dark: "#111827", main: "#2563eb", accent: "#fbbf24" },
  logo: "",
  logoOn: "light",
  item: "card",
  photos: [],
  official: false,
};
export const newBrand = (): BrandInput => structuredClone(blank);

// Colours here are close guesses. Uploading the real logo in /admin corrects them.
export const PRESETS: BrandInput[] = [
  {
    ...blank,
    id: "ncell",
    name: "Ncell",
    tagline: "Stay connected at the expo.",
    website: "https://www.ncell.com.np",
    colors: { dark: "#2a0f4a", main: "#6b2c91", accent: "#ffc20e" },
    item: "phone",
  },
  {
    ...blank,
    id: "byd",
    name: "BYD",
    tagline: "Meet the electric drive.",
    website: "https://www.byd.com",
    colors: { dark: "#14181f", main: "#d7000f", accent: "#c9d1db" },
    item: "car",
  },
];

/** Reserved: built in, or used by the site itself. */
export const RESERVED = ["redbull", "none", "admin", "api"];
export const slug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

const HEX = /^#[0-9a-f]{6}$/i,
  IMG = /^[a-f0-9]{24}$/;
/** Checks untrusted input. Returns the clean brand, or a message to show. */
export function parseBrand(x: any): BrandInput | string {
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const id = text(x?.id, 32),
    name = text(x?.name, 40),
    c = x?.colors;
  if (!name) return "Add the brand name";
  if (!id || slug(id) !== id) return "The brand name needs at least one English letter or number";
  if (RESERVED.includes(id)) return "That name is taken. Try another";
  if (![c?.dark, c?.main, c?.accent].every((v) => typeof v === "string" && HEX.test(v))) return "Pick all three colours";
  const website = text(x.website, 200);
  if (website && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(website)) return "The website should start with https://";
  if (x.logo && !IMG.test(x.logo)) return "Upload the logo again";
  const photos = Array.isArray(x.photos) ? x.photos.slice(0, MAX_PHOTOS) : [];
  if (!photos.every((p) => IMG.test(p?.img))) return "Upload the photos again";
  return {
    id,
    name,
    tagline: text(x.tagline, 60),
    about: text(x.about, 400),
    website,
    colors: { dark: c.dark, main: c.main, accent: c.accent },
    logo: x.logo || "",
    logoOn: x.logoOn === "dark" ? "dark" : "light",
    item: Object.hasOwn(ITEMS, x.item) ? x.item : "card",
    photos: photos.map((p) => ({ img: p.img, title: text(p.title, 48) })),
    official: x.official === true,
  };
}

export const imageUrl = (id: string) => "/api/brand-image/" + id;

/** Everything the expo needs to wear this brand. */
export function toSponsor(b: BrandInput): Sponsor {
  const note = b.official ? "" : `Pitch concept. Not affiliated with or endorsed by ${b.name}.`;
  const line = b.tagline || `Meet ${b.name} at the expo.`;
  return {
    id: b.id,
    name: b.name,
    note,
    // the dark colour carries white text and the accent carries dark text, so keep both readable
    colors: { navy: atMost(b.colors.dark, 0.09), red: b.colors.main, yellow: atLeast(b.colors.accent, 0.3) },
    paper: b.logoOn,
    images: {
      ...(b.logo && { logo: imageUrl(b.logo) }),
      ...Object.fromEntries(b.photos.map((p, i) => ["photo" + i, imageUrl(p.img)])),
    },
    ads: [{ logo: true, title: line }, ...b.photos.map((p, i) => ({ img: "photo" + i, title: p.title || line, right: i % 2 === 1 }))],
    stall: {
      id: b.id,
      type: "partner",
      zone: "main",
      display: "vehicle",
      model: b.item,
      color: atMost(b.colors.main, 0.3),
      icon: "⭐",
      kind: b.official ? "Title partner" : "Title partner (proposed)",
      name: b.name,
      tagline: line,
      by: b.official ? "Title partner" : "Pitch concept, not affiliated with " + b.name,
      about: b.about || `This is how the expo looks with ${b.name} as title partner: every stall front, every screen and the avenue itself.`,
      points: ["Branding on every stall exterior", "Ads on every digital screen", "Logo on the live voting screens", "Logo in the Robo Wars arena"],
      links: b.website ? [{ label: "Visit " + b.website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/.*$/, ""), url: b.website }] : [],
      image: b.photos[0] && imageUrl(b.photos[0].img),
    },
  };
}
