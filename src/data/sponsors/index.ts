import type { Sponsor } from "../types";
import { redbull } from "./redbull";

const packs: Record<string, Sponsor> = { redbull };

export const getSponsor = (id: string): Sponsor | null => packs[id] ?? null;
