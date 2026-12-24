import { brandNow } from "@/lib/theme";
import { nearStall } from "./layout";
import { P } from "./player";
import { inBuilding, segPos, segs } from "./world";
import type { Critter } from "./types";

/* Mascots hiding along the route. */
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
export function spawnCrit() {
  for (let tries = 0; tries < 30; tries++) {
    const si = Math.floor(Math.random() * segs.length),
      t = Math.random();
    const [x, y] = segPos(si, t);
    const S = segs[si];
    const nx = -S.dy / S.len,
      ny = S.dx / S.len,
      off = (Math.random() < 0.5 ? 22 + Math.random() * 3 : 40 + Math.random() * 90) * (Math.random() < 0.5 ? -1 : 1);
    const cx = x + nx * off,
      cy = y + ny * off;
    if (Math.hypot(cx - P.x, cy - P.y) > 1100 || Math.hypot(cx - P.x, cy - P.y) < 120) continue;
    if (inBuilding(cx, cy) || (nearStall(cx, cy, 14) && Math.abs(off) > 26)) continue;
    crits.push({
      sp: pickSp(),
      x: cx,
      y: cy,
      hx: cx,
      hy: cy,
      born: performance.now(),
      ph: Math.random() * 6,
      face: 1,
      key: cy,
    });
    return;
  }
}
