// The one bridge between the game engine and React. The engine writes here only when
// something visible changes, so React never re-renders on a per-frame basis.
import { useSyncExternalStore } from "react";
import type { StallData } from "@/data/types";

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
  votes: { n: Record<string, number>; mine: string[]; mode: VoteMode };
};

let state: UIState = {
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
  votes: { n: {}, mine: [], mode: "loading" },
};
const initial = state;
const listeners = new Set<() => void>();

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

/** Pick a slice that is stable between updates (a stored value, not a new object). */
export function useUI<T>(pick: (s: UIState) => T): T {
  return useSyncExternalStore(
    ui.subscribe,
    () => pick(state),
    () => pick(initial),
  );
}
