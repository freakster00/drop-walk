import { CROWD, WALLET } from "@/data/robowars";
import { battle, type Bubble, bubbles, type Side } from "@/lib/battle-store";
import { clockAt, type CrowdGift, crowdOf, type Fan, giftOf, hitsOf, PHASES, type BattleReply, type FeedItem, type Hit } from "@/lib/robowars";
import { serverNow, syncClock } from "@/lib/server-clock";
import { beep, sfx } from "../audio";
import { hud, save, toast } from "../progress";
import { G } from "../save";

/* The match: clock, score, gifts and talking to the server. Drawing is in scene.ts. */

/** Things the scene should show, emptied by it every frame. */
export const effects: { side: Side; big: boolean }[] = [];

const POLL = 1500,
  BATCH = 350,
  COMBO = 2500;
let hits: Hit[] = [],
  shown = 0; // hits already announced
let gifts: [number, number] = [0, 0], // confirmed by the server, or everything in local mode
  pending: [number, number] = [0, 0];
const queue = new Map<string, number>();
let queuedValue = 0,
  queuedCost = 0,
  flushT: ReturnType<typeof setTimeout> | undefined,
  posting = 0;
let seen = new Set<string>(),
  first = true,
  me: string | null = null,
  uid = 0;
// the sample crowd, see crowdOf
let crowd: CrowdGift[] = [],
  crowdShown = 0,
  crowdPts: [number, number] = [0, 0],
  crowdFans: [Map<string, number>, Map<string, number>] = [new Map(), new Map()],
  realTop: [Fan[], Fan[]] = [[], []];
let comboId = "",
  comboT: ReturnType<typeof setTimeout> | undefined,
  bigT: ReturnType<typeof setTimeout> | undefined;

function startMatch(n: number) {
  hits = hitsOf(n);
  const { t } = clockAt(serverNow());
  shown = hits.filter((h) => h.t < t).length;
  gifts = [0, 0];
  pending = [0, 0];
  seen = new Set();
  first = true;
  crowd = CROWD ? crowdOf(n) : [];
  crowdShown = 0;
  crowdPts = [0, 0];
  crowdFans = [new Map(), new Map()];
  realTop = [[], []];
  bubbles.set({ list: [] });
  if (G.coins < WALLET.topUpTo) {
    G.coins = WALLET.topUpTo;
    save();
    hud();
  }
  battle.set({ n, side: null, given: 0, top: [[], []], feed: [], big: null, combo: null, pop: null, result: null });
}

/** Moves the match on. Returns the clock and the hits that landed since the last call. */
export function tick() {
  const c = clockAt(serverNow()),
    was = battle.get();
  if (c.n !== was.n) startMatch(c.n);
  const landed: Hit[] = [];
  while (shown < hits.length && hits[shown].t <= c.t) landed.push(hits[shown++]);
  const now = battle.get(),
    left = Math.ceil(c.left);
  if (c.phase !== now.phase || left !== now.left || c.rush !== now.rush) {
    if (c.phase === "fight" && now.phase === "intro") sfx.win();
    if (c.phase === "result" && now.phase === "fight") beep(196, 0.7, "sawtooth", 0.05);
    if (c.rush && !now.rush) sfx.lvl();
    if (c.phase !== "result" && left <= 3 && left !== now.left) beep(660, 0.08, "square", 0.04);
    battle.set({ phase: c.phase, left, rush: c.rush });
  }
  for (const h of landed) battle.set({ pop: { id: ++uid, side: h.side, points: h.points, flip: h.kind === "flip" } });
  landCrowd(c.t);
  score(c.t);
  // wait a moment for gifts sent right at the bell
  if (c.phase === "result" && !now.result && now.mode !== "loading" && c.t > PHASES.fight + 2.5) settle();
  return { clock: c, landed, hits };
}

function score(t: number) {
  const next: [number, number] = [gifts[0] + pending[0] + crowdPts[0], gifts[1] + pending[1] + crowdPts[1]];
  for (const h of hits) if (h.t <= t) next[h.side] += h.points;
  const s = battle.get().score;
  if (s[0] !== next[0] || s[1] !== next[1]) battle.set({ score: next });
}

function settle() {
  const { score: s, side } = battle.get();
  const winner = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1;
  const reward = side === null ? 0 : side === winner ? WALLET.won : WALLET.played;
  if (reward) {
    G.coins += reward;
    save();
    hud();
  }
  battle.set({ result: { winner, reward } });
  if (side !== null && side === winner) sfx.lvl();
}

/* ---------- crowd ---------- */
function landCrowd(t: number) {
  let fans = false;
  while (crowdShown < crowd.length && crowd[crowdShown].t <= t) {
    const g = crowd[crowdShown++];
    crowdPts[g.side] += g.points;
    crowdFans[g.side].set(g.who, (crowdFans[g.side].get(g.who) ?? 0) + g.points);
    fans = true;
    // catching up after a pause or a late arrival: count it, but do not replay it
    if (t - g.t < 1) announce({ id: g.id, who: g.who, side: g.side, gift: g.gift, n: g.tap }, g.tap > 1);
  }
  if (fans) publishTop();
}

/** The leaderboards mix real supporters with the crowd. */
function publishTop() {
  const top = [0, 1].map((i) =>
    [...realTop[i], ...[...crowdFans[i]].map(([who, points]) => ({ who, points }))].sort((a, b) => b.points - a.points).slice(0, 3),
  ) as [Fan[], Fan[]];
  battle.set({ top });
}

let bubbleId = 0;
function blow(side: Side, gift: string, big: boolean, me: boolean) {
  const list = bubbles.get().list;
  if (list.length > 34 && !big) return;
  const g = giftOf(gift),
    count = big ? 7 : me ? 2 : g && g.points >= 60 ? 2 : 1;
  const add: Bubble[] = [];
  for (let i = 0; i < count; i++)
    add.push({
      id: ++bubbleId,
      side,
      gift,
      // each team's gifts rise up its own half of the screen
      x: side ? 56 + Math.random() * 38 : 6 + Math.random() * 38,
      size: big ? 78 + Math.random() * 22 : (me ? 56 : 44) + Math.random() * 14,
      dur: 3.4 + Math.random() * 1.6,
      sway: 10 + Math.random() * 26,
      delay: i * 0.13,
      big,
      me,
    });
  bubbles.set({ list: [...list, ...add] });
}

/* ---------- gifts ---------- */
export function backTeam(side: Side) {
  const b = battle.get();
  if (b.phase === "result") return toast("Pick a side when the next match starts");
  if (b.given && b.side !== side) return toast("You already sent gifts. You can switch next match");
  battle.set({ side });
  sfx.tap();
}
export function changeTeam() {
  if (battle.get().given) return toast("You already sent gifts. You can switch next match");
  battle.set({ side: null });
}

/** `timed` banners leave by themselves; yours leaves when your combo ends. */
function announce(item: FeedItem, merge = false, timed = true) {
  const g = giftOf(item.gift);
  if (!g) return;
  const feed = battle.get().feed,
    old = merge && feed.some((f) => f.id === item.id);
  battle.set({ feed: old ? feed.map((f) => (f.id === item.id ? item : f)) : [...feed, item].slice(-4) });
  if (!old && timed) setTimeout(() => dropBanner(item.id), 3500);
  blow(item.side, item.gift, !!g.big, item.who === "You");
  effects.push({ side: item.side, big: !!g.big });
  if (!g.big) return;
  battle.set({ big: item });
  clearTimeout(bigT);
  bigT = setTimeout(() => battle.set({ big: null }), 2400);
}
const dropBanner = (id: string) => battle.set({ feed: battle.get().feed.filter((f) => f.id !== id) });

export function sendGift(id: string) {
  const g = giftOf(id),
    b = battle.get();
  if (!g || b.side === null) return;
  if (b.phase === "intro") return toast("Gifts open when the fight starts");
  if (b.phase === "result") return toast("This match is over. Next one starts soon");
  if (b.mode === "loading") return toast("Connecting to the match. Try again");
  if (G.coins < g.cost) return toast("Not enough coins. Finish the match to earn more");
  const value = g.points * (b.rush ? 2 : 1);
  G.coins -= g.cost;
  hud();
  const again = b.combo?.gift === id;
  const n = again ? b.combo!.n + 1 : 1;
  if (!again) {
    if (comboId) dropBanner(comboId);
    comboId = "me" + ++uid;
  }
  battle.set({ combo: { gift: id, n }, given: b.given + value });
  announce({ id: comboId, who: "You", side: b.side, gift: id, n }, true, false);
  clearTimeout(comboT);
  comboT = setTimeout(() => {
    dropBanner(comboId);
    comboId = "";
    battle.set({ combo: null });
  }, COMBO);
  if (g.big) sfx.lvl();
  else beep(520 + Math.min(n, 12) * 45, 0.07, "triangle", 0.06);

  if (b.mode === "local") {
    gifts[b.side] += value;
    realTop = [[], []];
    realTop[b.side] = [{ who: "You", points: b.given + value }];
    publishTop();
    save();
    return;
  }
  pending[b.side] += value;
  queue.set(id, (queue.get(id) ?? 0) + 1);
  queuedValue += value;
  queuedCost += g.cost;
  // the server takes at most 100 of one gift at a time
  if (queue.get(id)! >= 100) flush();
  else flushT ??= setTimeout(flush, BATCH);
}

const REASONS: Record<string, string> = {
  over: "The bell went first. Your coins are back",
  limit: "That is the most you can give in one match. Your coins are back",
  busy: "Too many gifts at once. Your coins are back",
};
async function flush() {
  clearTimeout(flushT);
  flushT = undefined;
  const { n, side } = battle.get();
  if (!queue.size || side === null) return;
  const items = [...queue],
    value = queuedValue,
    cost = queuedCost;
  queue.clear();
  queuedValue = queuedCost = 0;
  posting++;
  let error = "";
  try {
    const r = await fetch("/api/robowars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ n, side, id: Math.random().toString(36).slice(2, 12).padEnd(8, "0"), items }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      me = j.me;
      if (battle.get().n === n) pending[side] -= value;
      take(j);
    } else error = j.error || "failed";
  } catch {
    error = "failed";
  }
  posting--;
  if (error) {
    G.coins += cost;
    if (battle.get().n === n) {
      pending[side] -= value;
      battle.set({ given: Math.max(0, battle.get().given - value) });
    }
    hud();
    toast(REASONS[error] ?? "Gift not sent. Your coins are back");
  }
  save();
}

/* ---------- server ---------- */
function take(j: BattleReply) {
  syncClock(j.now);
  if (j.n !== battle.get().n) return;
  // points only go up within a match: a cached reply must not pull the bar back
  gifts = [Math.max(gifts[0], j.gifts[0]), Math.max(gifts[1], j.gifts[1])];
  const name = (who: string) => (who === me ? "You" : who);
  realTop = j.top.map((l) => l.map((f) => ({ ...f, who: name(f.who) }))) as BattleReply["top"];
  battle.set({ mode: "live" });
  publishTop();
  for (const f of [...j.feed].reverse()) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    if (!first && f.who !== me) announce(f);
  }
  first = false;
}
async function poll() {
  if (document.hidden || posting || battle.get().mode === "local") return;
  try {
    const r = await fetch("/api/robowars");
    if (r.status === 503 || r.status === 404) return battle.set({ mode: "local" });
    if (!r.ok) throw new Error("robowars " + r.status);
    const j = await r.json();
    if (!posting) take(j);
  } catch {
    if (battle.get().mode !== "local") battle.set({ mode: "offline" });
  }
}

let pollT: ReturnType<typeof setInterval> | undefined;
export function openMatch() {
  if (!G.robo) {
    G.robo = 1;
    G.coins += WALLET.welcome;
    save();
    hud();
    setTimeout(() => toast("Welcome gift: " + WALLET.welcome + " coins to spend"), 2600);
  }
  clearInterval(pollT);
  pollT = setInterval(poll, POLL);
  return poll();
}
export function closeMatch() {
  clearInterval(pollT);
  flush();
  effects.length = 0;
  bubbles.set({ list: [] });
}
