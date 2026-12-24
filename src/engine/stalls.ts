import { Vector2 } from "three";
import { ui } from "@/lib/ui-store";
import { sfx } from "./audio";
import { cam } from "./camera";
import { mix } from "./draw";
import { angTo, FP } from "./first-person";
import { gantries, realStalls, stalls, VISITED } from "./layout";
import { MASCOT, mascotShot } from "./mascot";
import { shootProduct } from "./models";
import { keys, P, planTo } from "./player";
import { addXP, hud, save, toast } from "./progress";
import { G } from "./save";
import { rt } from "./state";
import type { Stall } from "./types";
import { pullVotes } from "./votes";
import { nearestOnRoute, segPos } from "./world";

/* Opening stalls and travelling to them. */
export function stopWalk() {
  P.queue = [];
  FP.hold = 0;
  for (const k in keys) delete keys[k];
}

const freshSpin = () => ({ y: -0.6, x: 0.22, drag: null as { x: number; y: number } | null });
let spin = freshSpin();

export function showStall(s: Stall) {
  const d = s.d,
    first = !d.free && !VISITED[d.id];
  stopWalk();
  rt.visitGoal = null;
  rt.openStall = s;
  spin = freshSpin();
  let stamp: string | null = null;
  if (first) {
    VISITED[d.id] = 1;
    G.coins += 5;
    addXP(40);
    save();
    stamp = `Stamp collected · ${realStalls.filter((q) => VISITED[q.d.id]).length} of ${realStalls.length}`;
  }
  sfx.tap();
  hero?.getContext("2d")!.clearRect(0, 0, hero.width, hero.height);
  ui.set({ stall: d, stamp, panel: null });
}

export function hideStall() {
  if (!rt.openStall) return;
  MASCOT.R?.setSize(480, 600);
  rt.openStall = null;
  ui.set({ stall: null });
}

export function nextStall() {
  const cur = rt.openStall;
  if (!cur) return;
  const list = cur.d.free ? stalls.filter((s) => s.d.free) : realStalls;
  showStall(list[(list.indexOf(cur) + 1) % list.length]);
}

export function openDirectory() {
  stopWalk();
  ui.set({ panel: "directory" });
}
export function openBoard() {
  stopWalk();
  ui.set({ panel: "board" });
  pullVotes(false);
}
export const openLog = () => ui.set({ panel: "log" });
export const closePanel = () => ui.set({ panel: null });

/** Stands a little before the stall, so it is in view on narrow phone screens. */
function viewSpot(s: Stall) {
  const back = s.w > 50 ? 88 : 62;
  let best: { n: ReturnType<typeof nearestOnRoute>; c: number } | null = null;
  for (const k of [-1, 1]) {
    const n = nearestOnRoute(s.px + s.tx * back * k, s.py + s.ty * back * k);
    const ax = s.px - n.x,
      ay = s.py - n.y,
      L = Math.hypot(ax, ay) || 1;
    const blocked = gantries.some((g) => {
      const q = ((g.x - n.x) * ax + (g.y - n.y) * ay) / L;
      return q > -4 && q < L - s.w / 2 + 8 && Math.hypot(g.x - n.x - (ax / L) * q, g.y - n.y - (ay / L) * q) < 20;
    });
    const c = (n.d > 14 ? 2 : 0) + (blocked ? 1 : 0);
    if (!best || c < best.c) best = { n, c };
  }
  return best!.c > 1 ? nearestOnRoute(s.px, s.py) : best!.n;
}

export function jumpToStall() {
  const s = rt.openStall;
  if (!s) return;
  const n = viewSpot(s);
  hideStall();
  stopWalk();
  P.s = n.s;
  P.t = n.t;
  [P.x, P.y] = segPos(P.s, P.t);
  P.trail = [];
  FP.yaw = Math.atan2(s.y - P.y, s.x - P.x);
  FP.pitch = 0.06;
  FP.lastLook = performance.now();
  cam.follow = true;
  cam.x = P.x;
  cam.y = P.y;
  save();
}

export function walkToStall() {
  const s = rt.openStall;
  if (!s) return;
  const n = viewSpot(s);
  hideStall();
  planTo(n.s, n.t);
  rt.marker = { x: n.x, y: n.y, t: performance.now() };
  rt.visitGoal = s;
  FP.lastLook = -1e9;
  cam.follow = true;
  toast("Walking to " + s.d.name);
}

/** Turns toward the stall on arrival and offers the closest stall as a button. */
export function updateVisit(dt: number) {
  if (rt.visitGoal && !P.queue.length) {
    const s = rt.visitGoal;
    if (!rt.fp) rt.visitGoal = null;
    else {
      const a = angTo(FP.yaw, Math.atan2(s.y - P.y, s.x - P.x));
      FP.yaw += a * Math.min(1, dt * 5);
      FP.lastLook = performance.now();
      if (Math.abs(a) < 0.03) rt.visitGoal = null;
    }
  }
  let near: Stall | null = null,
    bd = 1e9;
  for (const s of realStalls) {
    let d = Math.hypot(s.x - P.x, s.y - P.y);
    if (d > 110) continue;
    if (rt.fp) {
      const a = Math.abs(angTo(FP.yaw, Math.atan2(s.y - P.y, s.x - P.x)));
      if (a > 1.15) continue;
      d += a * 110;
    }
    if (d < bd) {
      bd = d;
      near = s;
    }
  }
  if (near !== rt.nearNow) {
    rt.nearNow = near;
    ui.set({ near: near && { icon: near.d.icon, name: near.d.name, color: mix(near.d.color, "#000814", 0.25) } });
  }
}

/* ---------- the turning exhibit at the top of a profile ---------- */
let hero: HTMLCanvasElement | null = null;
export function attachHero(c: HTMLCanvasElement | null) {
  hero = c;
  if (!c) return;
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    spin.drag = { x: e.clientX, y: e.clientY };
  };
  c.onpointermove = (e) => {
    const q = spin.drag;
    if (!q) return;
    spin.y += (e.clientX - q.x) * 0.011;
    spin.x = Math.max(-0.1, Math.min(1.1, spin.x + (e.clientY - q.y) * 0.007));
    q.x = e.clientX;
    q.y = e.clientY;
  };
  c.onpointerup = c.onpointercancel = () => {
    spin.drag = null;
  };
}

const size = new Vector2();
export function drawHero(dt: number) {
  if (!hero || !rt.openStall || !hero.clientWidth) return;
  const k = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(hero.clientWidth * k),
    h = Math.round(hero.clientHeight * k);
  if (hero.width !== w || hero.height !== h) {
    hero.width = w;
    hero.height = h;
  }
  if (!spin.drag) spin.y += dt * 0.6;
  if (!MASCOT.R) mascotShot("wave", 0, 1);
  if (!MASCOT.R) return;
  MASCOT.R.getSize(size);
  const rw = Math.max(480, w),
    rh = Math.max(600, h);
  if (size.x !== rw || size.y !== rh) MASCOT.R.setSize(rw, rh);
  const g = hero.getContext("2d")!;
  const s = shootProduct(rt.openStall.d, spin.y, spin.x, w, h);
  g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,.22)";
  g.beginPath();
  g.ellipse(w / 2, h * 0.84, w * 0.24, h * 0.05, 0, 0, 7);
  g.fill();
  if (s) g.drawImage(s.im, s.sx, s.sy, s.w, s.h, 0, 0, w, h);
}

/** Opens the stall offered by the "near you" button. */
export const visitNear = () => {
  if (rt.nearNow) showStall(rt.nearNow);
};
