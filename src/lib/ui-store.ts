// The one bridge between the game engine and React. The engine writes here only when
// something visible changes, so React never re-renders on a per-frame basis.
import type { StallData } from "@/data/types";
import { createStore } from "./create-store";

export type VoteMode = "loading" | "live" | "local";

export type UIState = {
  started: boolean;
  fp: boolean;
  showB: boolean;
  showT: boolean;
  snd: boolean;
  hint: boolean;
  hud: { level: number; xp: number; coins: number; balls: number; mascots: number; explored: number };
  toast: { text: string; on: boolean };
  near: { icon: string; name: string; color: string } | null;
  stall: StallData | null;
  stamp: string | null;
  panel: "directory" | "board" | "log" | null;
  catching: string | null;
  /** Where the visitor is, and the curtain between places. */
  zone: "expo" | "arena";
  curtain: { to: "expo" | "arena"; stage: "close" | "open" } | null;
  votes: { n: Record<string, number>; mine: string[]; mode: VoteMode };
};

export const ui = createStore<UIState>({
  started: false,
  fp: false,
  showB: false,
  showT: false,
  snd: true,
  hint: true,
  hud: { level: 1, xp: 0, coins: 0, balls: 20, mascots: 0, explored: 0 },
  toast: { text: "", on: false },
  near: null,
  stall: null,
  stamp: null,
  panel: null,
  catching: null,
  zone: "expo",
  curtain: null,
  votes: { n: {}, mine: [], mode: "loading" },
});
export const useUI = ui.use;
