// Match rules, shared by the server and the page. Everything is worked out from the clock,
// so every visitor sees the same teams, the same hits and the same time left.
import { GIFTS, TEAMS } from "@/data/robowars";

/** Seconds. */
export const PHASES = { intro: 12, fight: 75, result: 13 };
export const CYCLE = PHASES.intro + PHASES.fight + PHASES.result;
/** Gifts count double for this many seconds at the end of a fight. */
export const RUSH = 15;
/** Most base points one visitor can give in a match. Coins live on the device, so the server needs its own limit. */
export const VISITOR_CAP = 12000;

export type Phase = "intro" | "fight" | "result";
export type Hit = { t: number; side: 0 | 1; points: number; kind: "hit" | "flip" };

export function clockAt(ms: number) {
  const s = ms / 1000,
    n = Math.floor(s / CYCLE),
    into = s - n * CYCLE;
  const phase: Phase = into < PHASES.intro ? "intro" : into < PHASES.intro + PHASES.fight ? "fight" : "result";
  /** Seconds since the fight began: negative in the intro. */
  const t = into - PHASES.intro;
  const left = phase === "intro" ? -t : phase === "fight" ? PHASES.fight - t : CYCLE - into;
  return { n, phase, t, left, rush: phase === "fight" && left <= RUSH };
}

/** Round robin: in each round every team fights once, and over a season everyone meets everyone. */
export function pairOf(n: number): [number, number] {
  const k = TEAMS.length,
    slot = n % (k / 2),
    round = Math.floor(n / (k / 2)) % (k - 1);
  const at = (p: number) => (p ? 1 + ((p - 1 + round) % (k - 1)) : 0);
  const pair: [number, number] = [at(slot), at(k - 1 - slot)];
  return (n + round) % 2 ? [pair[1], pair[0]] : pair;
}
export const teamsOf = (n: number) => pairOf(n).map((i) => TEAMS[i]);

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hitsOf(n: number): Hit[] {
  const rnd = seeded(n * 7919 + 17),
    out: Hit[] = [];
  for (let t = 3; t < PHASES.fight - 1; t += 2.4 + rnd() * 2.2) {
    const flip = rnd() < 0.2;
    out.push({ t, side: rnd() < 0.5 ? 0 : 1, points: flip ? 50 : 10 + Math.round(rnd() * 5) * 5, kind: flip ? "flip" : "hit" });
  }
  return out;
}

export const giftOf = (id: unknown) => GIFTS.find((g) => g.id === id);

export type FeedItem = { id: string; who: string; side: 0 | 1; gift: string; n: number };
export type Fan = { who: string; points: number };
export type BattleReply = { now: number; n: number; gifts: [number, number]; top: [Fan[], Fan[]]; feed: FeedItem[]; me: string | null };
