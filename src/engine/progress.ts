import { ui } from "@/lib/ui-store";
import { sfx } from "./audio";
import { VISITED } from "./layout";
import { burst } from "./particles";
import { P } from "./player";
import { G, write } from "./save";
import { V } from "./votes";
import { segs, totalBins } from "./world";

/* Levels, saving and short messages. */
let toastT: ReturnType<typeof setTimeout>;
export function toast(text: string) {
  ui.set({ toast: { text, on: true } });
  clearTimeout(toastT);
  toastT = setTimeout(() => ui.set({ toast: { text, on: false } }), 1900);
}

export function lvlOf(xp: number) {
  let level = 1,
    need = 300;
  while (xp >= need) {
    xp -= need;
    level++;
    need = 300 + level * 150;
  }
  return [level, xp, need];
}

let lastLvl = lvlOf(G.xp)[0];
export function addXP(n: number) {
  G.xp += n;
  const [level] = lvlOf(G.xp);
  if (level > lastLvl) {
    lastLvl = level;
    sfx.lvl();
    toast("Level up! You are now level " + level);
    burst(P.x, P.y - 30, "#ffd23f", 40);
    G.balls += 5;
  }
  hud();
}

export function explored() {
  let v = 0;
  for (const s of segs) for (const b of s.bins) v += b;
  return v / totalBins;
}

export function hud() {
  const [level, x, need] = lvlOf(G.xp);
  const next = {
    level,
    xp: (x / need) * 100,
    coins: G.coins,
    balls: G.balls,
    mascots: Object.values(G.dex).reduce((a, b) => a + b, 0),
    explored: Math.round(explored() * 100),
  };
  const now = ui.get().hud;
  if ((Object.keys(next) as (keyof typeof next)[]).some((k) => next[k] !== now[k])) ui.set({ hud: next });
}

export function save() {
  write({
    coins: G.coins,
    balls: G.balls,
    xp: G.xp,
    dex: G.dex,
    dist: G.dist,
    night: G.night,
    snd: G.snd,
    showB: G.showB,
    showT: G.showT,
    stamps: VISITED,
    votes: [...V.mine],
    expo: 1,
    robo: G.robo,
    pos: { s: P.s, t: P.t },
    bins: segs.map((s) => Array.from(s.bins).join("")),
  });
}
