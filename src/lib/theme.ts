import type { Sponsor } from "@/data/types";

/* The brand this page shows. Set once, before the engine loads, because the engine builds the world from it. */
let brand: Sponsor | null = null;
export const setBrand = (b: Sponsor | null) => void (brand = b);
export const brandNow = () => brand;
