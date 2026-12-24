// Match rules, shared by the server and the page. Everything is worked out from the clock,
// so every visitor sees the same teams, the same hits and the same time left.
import { type Gift, GIFTS, TEAMS } from "@/data/robowars";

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

/* The crowd: SAMPLE supporters who gift during every match so the arena never feels empty.
   Seeded like the hits, so every visitor sees the same gifts at the same moment. */
const FANS = [
  "Aarav K", "Priya S", "Bibek R", "Nisha T", "Rohan M", "Sanjana B", "Kiran G", "Prabin L", "Anisha P", "Suman D",
  "Pooja H", "Dipesh N", "Riya C", "Bikash J", "Sneha A", "Ashish Y", "Manisha K", "Rajan B", "Srijana R", "Nabin S",
];
// weights per gift, cheapest first; big gifts stay rare
const ODDS: [Gift["id"], number][] = [
  ["cheer", 0.32], ["can", 0.26], ["tools", 0.16], ["turbo", 0.11], ["shield", 0.08], ["hamper", 0.04], ["gold", 0.02], ["bull", 0.01],
];
export type CrowdGift = { t: number; side: 0 | 1; who: string; gift: Gift["id"]; tap: number; id: string; points: number };

export function crowdOf(n: number): CrowdGift[] {
  const rnd = seeded(n * 104729 + 31),
    out: CrowdGift[] = [];
  // Fisher-Yates: Array.sort with a random comparator differs between browsers
  const fans = [...FANS];
  for (let i = fans.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [fans[i], fans[j]] = [fans[j], fans[i]];
  }
  const half = fans.length / 2,
    pool = [fans.slice(0, half), fans.slice(half)];
  // momentum swings from one team to the other a couple of times a match
  const phase = rnd() * Math.PI * 2,
    speed = 0.14 + rnd() * 0.12,
    bias = (rnd() - 0.5) * 0.16;
  let k = 0;
  for (let t = 1.2; t < PHASES.fight - 0.4; ) {
    const rush = PHASES.fight - t <= RUSH;
    const lean = 0.5 + 0.3 * Math.sin(t * speed + phase) + bias;
    const side = rnd() < lean ? 0 : 1;
    const who = pool[side][Math.floor(rnd() * half)];
    let r = rnd(),
      gift: Gift["id"] = "cheer";
    for (const [id, w] of ODDS) if ((r -= w) < 0) {
      gift = id;
      break;
    }
    const g = giftOf(gift)!;
    // cheap gifts come in tap streaks, like a real phone
    const taps = g.big ? 1 : g.points <= 10 ? 1 + Math.floor(rnd() * rnd() * 14) : 1 + Math.floor(rnd() * 3);
    const id = `c${n}-${k++}`;
    for (let i = 0; i < taps; i++) out.push({ t: t + i * 0.17, side, who, gift, tap: i + 1, id, points: g.points * (rush ? 2 : 1) });
    t += taps * 0.17 + (rush ? 0.3 : 0.55) + rnd() * (rush ? 0.7 : 1.5);
  }
  return out;
}

export type FeedItem = { id: string; who: string; side: 0 | 1; gift: string; n: number };
export type Fan = { who: string; points: number };
export type BattleReply = { now: number; n: number; gifts: [number, number]; top: [Fan[], Fan[]]; feed: FeedItem[]; me: string | null };
