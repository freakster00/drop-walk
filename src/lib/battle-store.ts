import type { Fan, FeedItem, Phase } from "./robowars";
import { createStore } from "./create-store";

export type Side = 0 | 1;
export type BattleState = {
  n: number;
  phase: Phase;
  /** Whole seconds left in this phase. */
  left: number;
  rush: boolean;
  score: [number, number];
  /** The team this visitor backs, and the points they gave it in this match. */
  side: Side | null;
  given: number;
  top: [Fan[], Fan[]];
  feed: FeedItem[];
  big: FeedItem | null;
  combo: { gift: string; n: number } | null;
  pop: { id: number; side: Side; points: number; flip: boolean } | null;
  result: { winner: Side | null; reward: number } | null;
  /** "local" = no database connected, gifts only count on this device. */
  mode: "loading" | "live" | "local" | "offline";
};

export const battle = createStore<BattleState>({
  n: -1,
  phase: "intro",
  left: 0,
  rush: false,
  score: [0, 0],
  side: null,
  given: 0,
  top: [[], []],
  feed: [],
  big: null,
  combo: null,
  pop: null,
  result: null,
  mode: "loading",
});
export const useBattle = battle.use;

/** Gift bubbles floating up the screen. */
export type Bubble = { id: number; side: Side; gift: string; x: number; size: number; dur: number; sway: number; delay: number; big: boolean; me: boolean };
export const bubbles = createStore<{ list: Bubble[] }>({ list: [] });
export const popBubble = (id: number) => bubbles.set({ list: bubbles.get().list.filter((b) => b.id !== id) });
