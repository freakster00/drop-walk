import type { Sponsor } from "../types";
import { redbull } from "./redbull";

/** Brands with their own artwork in the code. Everything else is made in /admin. */
export const PACKS: Record<string, Sponsor> = { redbull };
