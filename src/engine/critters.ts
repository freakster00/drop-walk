import { brandNow } from "@/lib/theme";
import { realStalls } from "./layout";
import { P } from "./player";
import type { Critter } from "./types";

/* Mascots at the stalls. */
const SPECIES_ALL = [
  { n: "Hii Toro", act: "wave", say: "Hii! 👋", w: 30, base: 0.6, txt: "Waves hii to everyone on the route." },
  { n: "Clappy Toro", act: "clap", say: "Well done!", w: 28, base: 0.55, txt: "Claps for every step you walk." },
  { n: "Namaste Toro", act: "bow", say: "Namaste!", w: 18, base: 0.45, txt: "Bows politely, then waves." },
  { n: "Dancing Toro", act: "dance", say: "Let's dance!", w: 14, base: 0.4, txt: "Never stops moving." },
  { n: "Jumping Toro", act: "cheer", say: "Woohoo!", w: 7, base: 0.32, txt: "Jumps with both arms in the air." },
  { n: "Spinning Toro", act: "spin", say: "Watch this!", w: 3, base: 0.22, txt: "Very rare. Shows off with a spin." },
];
// Toro is Red Bull's bull
export const SPECIES = brandNow()?.cans ? SPECIES_ALL : SPECIES_ALL.map((s) => ({ ...s, n: s.n.replace("Toro", "Buddy") }));
export const wsum = SPECIES.reduce((a, s) => a + s.w, 0);
export function pickSp() {
  let r = Math.random() * wsum;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= SPECIES[i].w;
    if (r <= 0) return i;
  }
  return 0;
}
export const crits: Critter[] = [];

/* One mascot stands at the front of every stall, waving at people walking by. Only the ones near
   the visitor are kept in the world. One that is caught or runs off comes back after a while. */
const NEAR = 950,
  FAR = 1150,
  BACK = 60000;
const MOODS = ["clap", "bow", "dance", "cheer", "spin"];
const had = new Map<number, Critter>(),
  away = new Map<number, number>();

/** Where a stall's mascot stands: beside the entrance, just in front of the stall, facing the path. */
function spotOf(s: (typeof realStalls)[number]) {
  const veh = s.d.display === "vehicle",
    lx = veh ? -s.w * 0.3 : s.w * 0.32,
    lz = s.dp / 2 + (veh ? 6 : 5);
  const cs = Math.cos(s.rot),
    sn = Math.sin(s.rot);
  return { x: s.x + lx * cs + lz * sn, y: s.y - lx * sn + lz * cs };
}

export function placeCrits(now: number) {
  for (let i = crits.length - 1; i >= 0; i--) {
    const c = crits[i];
    if (c.stall !== undefined && Math.hypot(c.x - P.x, c.y - P.y) > FAR) {
      crits.splice(i, 1);
      had.delete(c.stall);
    }
  }
  // gone while the visitor was close: it was caught or ran away
  for (const [i, c] of had)
    if (!crits.includes(c)) {
      had.delete(i);
      away.set(i, now);
    }
  for (const s of realStalls) {
    if (had.has(s.i) || now - (away.get(s.i) ?? -BACK) < BACK) continue;
    const { x, y } = spotOf(s);
    if (Math.hypot(x - P.x, y - P.y) > NEAR) continue;
    const c: Critter = { sp: pickSp(), x, y, hx: x, hy: y, born: now, ph: Math.random() * 6, face: 1, key: y, stall: s.i, rot: s.rot, act: "wave", until: now + 2000 + Math.random() * 5000 };
    crits.push(c);
    had.set(s.i, c);
  }
}

/** Mostly waving, with a random expression now and then. */
export function moodCrit(c: Critter, now: number) {
  if (now < (c.until ?? 0)) return;
  if (c.act === "wave") {
    c.act = Math.random() < 0.25 ? SPECIES[c.sp].act : MOODS[Math.floor(Math.random() * MOODS.length)];
    c.until = now + 2600 + Math.random() * 2400;
  } else {
    c.act = "wave";
    c.until = now + 3500 + Math.random() * 6000;
  }
}
