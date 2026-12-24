import raw from "@/data/map.json";
import { SV } from "./save";
import type { Pt, Seg, MapNode } from "./types";

/* The campus: walkable route graph, buildings, trees, coins and totems. */
type MapData = {
  b: { p: Pt[]; h: number; r: number }[];
  t: Pt[];
  g: Pt[][];
  w: Pt[][];
  roads: string[];
  axes: Pt[][];
  contours: Pt[][];
  ctext: [number, number, string][];
  route: Pt[][];
};
export const D = raw as unknown as MapData;
export const M_PER_U = 460.21 / 4096;
export const nodes: MapNode[] = [],
  nmap = new Map<string, number>(),
  segs: Seg[] = [];
export function nid(p) {
  const k = Math.round(p[0]) + "," + Math.round(p[1]);
  if (!nmap.has(k)) {
    nmap.set(k, nodes.length);
    nodes.push({ x: p[0], y: p[1], adj: [] });
  }
  return nmap.get(k)!;
}
/** The Robo Wars stadium and the path to its gate, off the first stretch of the avenue. */
const JUNCTION: Pt = [1213, 859],
  HEADING = (-40 * Math.PI) / 180,
  WALK = 170;
export const ARENA = {
  R: 125,
  ux: Math.cos(HEADING),
  uy: Math.sin(HEADING),
  x: JUNCTION[0] + Math.cos(HEADING) * (WALK + 125),
  y: JUNCTION[1] + Math.sin(HEADING) * (WALK + 125),
  /** Index of the path that ends at the gate. */
  seg: -1,
};
// kept last, so progress saved before the stadium existed still lines up
export const ROUTES: Pt[][] = [...D.route, [JUNCTION, [JUNCTION[0] + ARENA.ux * WALK, JUNCTION[1] + ARENA.uy * WALK]]];
for (const pl of ROUTES)
  for (let i = 0; i < pl.length - 1; i++) {
    const a = nid(pl[i]),
      b = nid(pl[i + 1]);
    if (a === b) continue;
    const dx = nodes[b].x - nodes[a].x,
      dy = nodes[b].y - nodes[a].y,
      len = Math.hypot(dx, dy);
    const s = { a, b, dx, dy, len, bins: new Uint8Array(Math.max(1, Math.ceil(len / 30))) };
    nodes[a].adj.push(segs.length);
    nodes[b].adj.push(segs.length);
    segs.push(s);
  }
ARENA.seg = segs.length - 1;
export const totalBins = segs.reduce((n, s) => n + s.bins.length, 0);
if (SV.bins && SV.bins.length <= segs.length)
  SV.bins.forEach((str, i) => {
    for (let k = 0; k < str.length && k < segs[i].bins.length; k++) segs[i].bins[k] = str[k] === "1" ? 1 : 0;
  });
export const segPos = (s: number, t: number): Pt => {
  const S = segs[s],
    A = nodes[S.a];
  return [A.x + S.dx * t, A.y + S.dy * t];
};
export function nearestOnRoute(x: number, y: number) {
  let bs = 0,
    bt = 0,
    bd = Infinity,
    bx = 0,
    by = 0;
  for (let i = 0; i < segs.length; i++) {
    const S = segs[i];
    const A = nodes[S.a];
    let t = ((x - A.x) * S.dx + (y - A.y) * S.dy) / (S.len * S.len);
    t = Math.max(0, Math.min(1, t));
    const px = A.x + S.dx * t,
      py = A.y + S.dy * t,
      ex = px - x,
      ey = py - y,
      d = ex * ex + ey * ey;
    if (d < bd) {
      bd = d;
      bs = i;
      bt = t;
      bx = px;
      by = py;
    }
  }
  return { s: bs, t: bt, d: Math.sqrt(bd), x: bx, y: by };
}
export function segBetween(n, m) {
  return nodes[n].adj.find((i) => (segs[i].a === n && segs[i].b === m) || (segs[i].b === n && segs[i].a === m));
}

export const PAL = [
  ["#ffe3a3", "#e9b665"],
  ["#ffd0c2", "#e39a85"],
  ["#cfe6ff", "#8fb3dc"],
  ["#f2e2ff", "#bfa0dd"],
  ["#fff1c9", "#dcc07a"],
  ["#d9f5e6", "#93cdb0"],
];
const atArena = ([x, y]: Pt, m: number) => Math.hypot(x - ARENA.x, y - ARENA.y) < ARENA.R + m;
export const blds = D.b.filter((b) => !b.p.some((p) => atArena(p, 15))).map((b, i) => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [x, y] of b.p) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const h3 = (b.h + b.r) * 8.9,
    h = h3 * 0.36;
  const c = PAL[(i * 7 + Math.floor(x0 / 300)) % PAL.length];
  return { p: b.p, h, h3, x0, y0, x1, y1, c, key: y1 };
});
export function inBuilding(x: number, y: number) {
  if (Math.hypot(x - ARENA.x, y - ARENA.y) < ARENA.R + 10) return true;
  for (const b of blds) {
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
    let c = false;
    const p = b.p;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
        c = !c;
    }
    if (c) return true;
  }
  return false;
}
export const trees = D.t.filter((p) => !atArena(p, 25)).map(([x, y], i) => ({ x, y, r: 20 + ((i * 37) % 13), ph: i * 1.7, tone: i % 3, key: y }));
export const roadPaths = D.roads.map((d) => new Path2D(d));
export const routeLen = segs.reduce((a, s) => a + s.len, 0);

// coins every ~70 units
export const coins: { x: number; y: number; taken: number; ph: number }[] = [];
segs.forEach((S, i) => {
  const n = Math.floor(S.len / 70);
  for (let k = 1; k <= n; k++) {
    const t = k / (n + 1);
    const [x, y] = segPos(i, t);
    coins.push({ x, y, taken: 0, ph: x * 0.01 });
  }
});
// totems at key junctions and route ends
export const totemSpots = [
  [1552, 1262],
  [1425, 1599],
  [1898, 1786],
  [1305, 1989],
  [1766, 2154],
  [456, 1846],
  [948, 743],
  [2077, 1036],
  [1661, 2440],
  [2148, 1843],
  [1042, 946],
  [1028, 1892],
];
export const totems = totemSpots.map(([x, y], i) => ({
  x: x + (i % 2 ? 26 : -26),
  y: y - 18,
  cool: 0,
  ph: i,
  key: y - 18,
}));
export const busStop = { x: 2077, y: 1036 };
