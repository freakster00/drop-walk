import { DEFAULTS, type Settings } from "@/data/settings";
import type { Sponsor } from "@/data/types";

/* The brand this page shows. Set once, before the engine loads, because the engine builds the world from it. */
let brand: Sponsor | null = null;
export const setBrand = (b: Sponsor | null) => void (brand = b);
export const brandNow = () => brand;

/** What /admin switched on. Set once, like the brand. */
let world: Settings = DEFAULTS;
export const setSettings = (s: Settings) => void (world = s);
export const settingsNow = () => world;
export const npcsOn = () => world.npcs;
export const stallsOn = () => world.stalls;
