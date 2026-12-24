import { EXPO } from "@/data/expo";
import type { StallData } from "@/data/types";
import { brandNow } from "@/lib/theme";
import { BR } from "./brand";
import { mix } from "./draw";
import { SV } from "./save";
import { ARENA, D, nodes, totems, busStop, trees, nearestOnRoute, inBuilding } from "./world";
import type { Ad, Gantry, Board, Stall } from "./types";

/* Puts every stall, arch and big screen beside the route. */
export const EV = EXPO.event;
export const VISITED: Record<string, number> = SV.stamps || {};
export const stalls: Stall[] = [],
  gantries: Gantry[] = [],
  boards: Board[] = [];
const title = brandNow()?.stall;
/** Every booked stall, with the title sponsor first, at the entrance. */
export const stallData = [...(title ? [title] : []), ...EXPO.stalls].filter((s) => s && s.id && s.name);
export const kindOf = (s: StallData) => (s.free ? "free" : s.display === "vehicle" ? "vehicle" : s.type);
export const KIND: Record<string, string> = {
  student: "Student project",
  partner: "Partner",
  vehicle: "Vehicle display",
  free: "Available stall",
};
(function layoutExpo() {
  const path = (pl) => {
    const acc = [0];
    for (let i = 1; i < pl.length; i++)
      acc.push(acc[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
    return {
      len: acc[acc.length - 1],
      at(s) {
        let i = 1;
        while (i < pl.length - 1 && acc[i] < s) i++;
        const l = acc[i] - acc[i - 1] || 1,
          k = (s - acc[i - 1]) / l,
          a = pl[i - 1],
          b = pl[i];
        return {
          x: a[0] + (b[0] - a[0]) * k,
          y: a[1] + (b[1] - a[1]) * k,
          tx: (b[0] - a[0]) / l,
          ty: (b[1] - a[1]) / l,
        };
      },
    };
  };
  const paths = D.route.map(path),
    gates = paths.map((p, i) => {
      const g: number[] = [];
      if (p.len > 170) for (let s = i ? 90 : 100; s < p.len - 50; s += 270) g.push(s);
      return g;
    });
  // a spot beside the path is usable when it is clear of every walkway, building, totem and other stall
  const place = (pi, s, side, w, d, off) => {
    const q = paths[pi].at(s),
      nx = -q.ty * side,
      ny = q.tx * side,
      x = q.x + nx * off,
      y = q.y + ny * off;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, -1],
    ]) {
      const cx = x + (q.tx * a * w) / 2 + (nx * b * d) / 2,
        cy = y + (q.ty * a * w) / 2 + (ny * b * d) / 2;
      if (nearestOnRoute(cx, cy).d < off - d / 2 - 5 || inBuilding(cx, cy)) return null;
    }
    for (const o of stalls) if (Math.hypot(o.x - x, o.y - y) < (o.w + w) / 2 + 2) return null;
    for (const o of totems) if (Math.hypot(o.x - x, o.y - y) < w / 2 + 12) return null;
    if (Math.hypot(busStop.x + 30 - x, busStop.y - 10 - y) < w / 2 + 12) return null;
    return { x, y, px: q.x, py: q.y, tx: q.tx, ty: q.ty, rot: Math.atan2(-nx, -ny) };
  };
  const fill = (pi, list, make, gap) => {
    const cur: Record<number, number> = { 1: 36, [-1]: 36 };
    for (let side = 1, dead = 0; dead < 2; side = -side) {
      const it = list ? list[0] : make();
      if (!it) return;
      const veh = it.display === "vehicle",
        w = veh ? 66 : 42,
        d = veh ? 46 : 26,
        off = veh ? 53 : 41;
      let done = false;
      for (let s = cur[side] + w / 2; s < paths[pi].len - w / 2 - 24; s += 9) {
        if (gates[pi].some((g) => Math.abs(g - s) < w / 2 + 7)) continue;
        const q = place(pi, s, side, w, d, off);
        if (q) {
          stalls.push(Object.assign({ d: it, w, dp: d, i: stalls.length, dist: 0 }, q));
          cur[side] = s + w / 2 + gap;
          if (list) list.shift();
          done = true;
          break;
        }
      }
      if (done) dead = 0;
      else {
        cur[side] = 1e9;
        dead++;
      }
    }
  };
  const zones: Record<string, StallData[]> = { main: [], auto: [], partners: [] },
    any: StallData[] = [];
  for (const s of stallData) (s.zone === "any" ? any : zones[s.zone || "main"] || zones.main).push(s);
  const ZP: Record<string, number[]> = { main: [0, 2], auto: [1, 4], partners: [5, 6, 8, 3] };
  for (const z in ZP) for (const pi of ZP[z]) if (zones[z].length && paths[pi]) fill(pi, zones[z], null, 9);
  const rest = [...zones.main, ...zones.auto, ...zones.partners];
  for (let pi = 0; pi < paths.length && rest.length; pi++) fill(pi, rest, null, 9);
  if (rest.length)
    console.warn(
      "Expo: no room for",
      rest.map((s) => s.id),
    );
  // big vehicle displays: one at the start of each remaining street
  const cars = any.filter((s) => s.display === "vehicle"),
    small = any.filter((s) => s.display !== "vehicle");
  for (let pi = paths.length - 1; pi >= 2 && cars.length; pi--) {
    const one = [cars[0]];
    fill(pi, one, null, 9);
    if (!one.length) cars.shift();
  }
  for (let pi = 2; pi < paths.length && cars.length; pi++) fill(pi, cars, null, 9);
  // every gap left on every street becomes a stall
  for (let pi = 0; pi < paths.length; pi++)
    fill(
      pi,
      null,
      () => {
        const d = { free: true } as StallData;
        return d;
      },
      7,
    );
  const spots = stalls.filter((s) => s.d.free),
    K = Math.min(small.length, spots.length);
  for (let i = 0; i < K; i++) {
    const a = Math.floor((i * spots.length) / K),
      b = Math.max(a + 1, Math.floor(((i + 1) * spots.length) / K));
    spots[a + ((i * 7919 + (i >> 1) * 31) % (b - a))].d = small[i];
  }
  // free spaces sit between running stalls on both sides, not all along one side
  for (let i = 2; i < spots.length; i++)
    if (spots[i].d.free && spots[i - 2].d.free) {
      const j = [i + 1, i - 1, i + 3].find(
        (j) =>
          spots[j] &&
          !spots[j].d.free &&
          !(spots[j - 2] && spots[j - 2].d.free) &&
          !(spots[j + 2] && spots[j + 2].d.free),
      );
      if (j !== undefined) {
        const d = spots[j].d;
        spots[j].d = spots[i].d;
        spots[i].d = d;
      }
    }
  let n = 0;
  for (const s of stalls)
    if (s.d.free)
      s.d = {
        id: "free-" + ++n,
        free: true,
        type: "free",
        name: "Stall " + n,
        tagline: "This space is open",
        icon: "✨",
        color: "#64748b",
        model: brandNow()?.cans ? "can" : "card",
        about: "This stall is free. Show your student project or bring your brand to the expo.",
        links: EV.bookLinks,
        by: EV.name,
      };
  paths.forEach((p, pi) =>
    gates[pi].forEach((s, k) => {
      const q = p.at(s);
      if (nodes.some((o) => o.adj.length > 2 && Math.hypot(o.x - q.x, o.y - q.y) < 50)) return;
      gantries.push({
        x: q.x,
        y: q.y,
        rot: Math.atan2(q.tx, q.ty),
        ch: (pi + k) % 3,
        welcome: pi === 0 && k === 0,
        live: pi === 0 && k === 1,
      });
    }),
  );
  paths.forEach((p, pi) => {
    for (let s = 170, k = pi; s < p.len - 40; s += 290, k++) {
      const q = p.at(s),
        side = k % 2 ? 1 : -1,
        x = q.x - q.ty * side * 100,
        y = q.y + q.tx * side * 100;
      if (
        nearestOnRoute(x, y).d < 80 ||
        inBuilding(x, y) ||
        Math.hypot(x - ARENA.x, y - ARENA.y) < ARENA.R + 70 ||
        stalls.some((o) => Math.hypot(o.x - x, o.y - y) < o.w / 2 + 26)
      )
        continue;
      boards.push({
        x,
        y,
        rot: Math.atan2(q.ty * side - q.tx * 0.9, -q.tx * side - q.ty * 0.9),
        ch: (k + 1) % 3,
        live: k === pi && pi < 9,
      });
    }
  });
  for (let i = trees.length - 1; i >= 0; i--)
    if (stalls.some((s) => Math.hypot(s.x - trees[i].x, s.y - trees[i].y) < s.w / 2 + 22)) trees.splice(i, 1);
})();
export const realStalls = stalls.filter((s) => !s.d.free);
export const nearStall = (x: number, y: number, m: number) =>
  stalls.some((s) => Math.hypot(s.x - x, s.y - y) < s.w / 2 + m);
export const ADS: Ad[] = [
  ...EV.ads.map((a) => ({ title: a.title, text: a.text, icon: a.icon || "📣", color: a.color || "#5b2be0" })),
  ...realStalls
    .filter((s) => s.d.ad)
    .map((s) => ({
      title: s.d.ad!.title || s.d.name,
      text: s.d.ad!.text || s.d.tagline,
      icon: s.d.icon,
      color: s.d.color,
      stall: s,
    })),
];
for (const s of stalls) if (!/^#[0-9a-f]{6}$/i.test(s.d.color || "")) s.d.color = "#2563eb";
for (const a of ADS) if (!/^#[0-9a-f]{6}$/i.test(a.color || "")) a.color = "#5b2be0";
if (!ADS.length) ADS.push({ title: EV.name, text: EV.tagline, icon: "🎉", color: "#5b2be0" });
{
  const a = ADS.splice(0),
    ev = a.filter((x) => !x.stall),
    st = a.filter((x) => x.stall);
  while (ev.length || st.length) {
    if (ev.length) ADS.push(ev.shift()!);
    ADS.push(...st.splice(0, 3));
  }
}
export const titleStall = realStalls.find((s) => s.d === title);
export const adAt = (ch: number, t: number): Ad => {
  const l: Ad[] = BR.on && BR.ads.length ? BR.ads : ADS;
  return l[(Math.floor(t / 6) + ch * 2) % l.length];
};
