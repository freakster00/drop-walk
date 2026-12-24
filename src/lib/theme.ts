import type { Sponsor } from "@/data/types";

/* The brand this page shows. Set once, before the engine loads, because the engine builds the world from it. */
let brand: Sponsor | null = null;
export const setBrand = (b: Sponsor | null) => void (brand = b);
export const brandNow = () => brand;

/** Walking visitors (NPCs). Off unless switched on in /admin. */
let npcs = false;
export const setNpcs = (on: boolean) => void (npcs = on);
export const npcsOn = () => npcs;
