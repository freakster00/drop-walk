import "./three-setup";
import { ui } from "@/lib/ui-store";
import { hideHint, spinTotem } from "./actions";
import { beep, sfx } from "./audio";
import { loadBrand } from "./brand";
import { cam, zoomTo } from "./camera";
import { catchFrame } from "./catch-game";
import { crits, spawnCrit, SPECIES } from "./critters";
import { drawAvatar } from "./draw";
import { XP } from "./expo3d";
import { angTo, FP, prepareFP, renderFP } from "./first-person";
import { renderMap } from "./map-view";
import { drawMascot } from "./mascot";
import { burst, floaters, floatText, parts } from "./particles";
import { advance, keyDir, keys, moveDir, P } from "./player";
import { addXP, explored, hud, save, toast } from "./progress";
import { G } from "./save";
import { cv, rt, uiOpen, view } from "./state";
import { drawHero, updateVisit } from "./stalls";
import { listen } from "./input";
import { pullVotes, V, voteUI } from "./votes";
import { coins, M_PER_U, segPos, segs, totems } from "./world";

export { autoExplore } from "./actions";
export { attachCatch, closeCatch } from "./catch-game";
export { attachMini, miniTap } from "./map-view";
export {
  attachHero,
  closePanel,
  hideStall,
  jumpToStall,
  nextStall,
  openBoard,
  openDirectory,
  openLog,
  showStall,
  visitNear,
  walkToStall,
} from "./stalls";
export { castVote, modeText, plural, projects, ranking, rankOf, votesLeft, VR } from "./votes";
export { kindOf, KIND, realStalls, VISITED } from "./layout";
export { mix } from "./draw";
export { SPECIES, toast };

/* ---------- one step of the world ---------- */
let spawnT = 0,
  saveT = 0;
function update(dt: number, now: number) {
  const wasX = P.x,
    wasY = P.y;
  let dir = keyDir(),
    back = false;
  if (rt.fp) {
    dir = null;
    const f = keys.arrowup || keys.w || FP.hold > 0 ? 1 : keys.arrowdown || keys.s || FP.hold < 0 ? -1 : 0;
    const turn = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    if (turn) {
      FP.yaw += turn * dt * 2.2;
      FP.lastLook = now;
    }
    if (turn || f) rt.visitGoal = null;
    if (f) {
      dir = [Math.cos(FP.yaw) * f, Math.sin(FP.yaw) * f];
      back = f < 0;
    }
  }
  const step = P.speed * (keys.shift ? 1.8 : 1) * dt;
  if (dir) {
    P.queue = [];
    moveDir(dir[0], dir[1], step);
    hideHint();
    cam.follow = true;
  } else if (P.queue.length) advance(step);
  [P.x, P.y] = segPos(P.s, P.t);

  const mx = P.x - wasX,
    my = P.y - wasY,
    moved = Math.hypot(mx, my);
  P.moving = moved > 0.01;
  if (P.moving) {
    P.phase += dt * 11;
    if (Math.abs(mx) > 0.05) P.face = mx > 0 ? 1 : -1;
    P.fy = my < -Math.abs(mx) * 0.6 ? -1 : 1;
    G.dist += moved;
    const S = segs[P.s],
      bin = Math.min(S.bins.length - 1, Math.floor(P.t * S.bins.length));
    if (!S.bins[bin]) {
      S.bins[bin] = 1;
      rt.binsVer++;
      addXP(2);
    }
    if (rt.fp) {
      if (now - FP.lastLook > 1100)
        FP.yaw += angTo(FP.yaw, Math.atan2(my, mx) + (back ? Math.PI : 0)) * Math.min(1, dt * (dir ? 3 : 4));
      const foot = Math.floor(P.phase / Math.PI);
      if (foot !== FP.stepPh) {
        FP.stepPh = foot;
        beep(140, 0.03, "triangle", 0.025);
      }
    }
    const tail = P.trail.at(-1);
    if (!tail || Math.hypot(tail.x - P.x, tail.y - P.y) > 14)
      P.trail.push({ x: P.x, y: P.y, t: now, s: P.trail.length % 2 });
  }
  while (P.trail.length && now - P.trail[0].t > 2500) P.trail.shift();

  for (const c of coins) {
    if (!c.taken && Math.hypot(c.x - P.x, c.y - P.y) < 26) {
      c.taken = now;
      G.coins++;
      sfx.coin();
      floatText(c.x, c.y - 20, "+1", "#e08a00");
      burst(c.x, c.y - 10, "#ffc21a", 8);
      addXP(10);
    } else if (c.taken && now - c.taken > 120000) c.taken = 0;
  }
  for (const o of totems) {
    if (o.cool > 0) o.cool -= dt;
    else if (Math.hypot(o.x - P.x, o.y - P.y) < 70) spinTotem(o);
  }
  spawnT -= dt;
  if (spawnT <= 0 && crits.length < 7) {
    spawnCrit();
    spawnT = 4 + Math.random() * 5;
  }
  for (let i = crits.length - 1; i >= 0; i--) {
    const c = crits[i];
    if (now - c.born > 150000 && Math.hypot(c.x - P.x, c.y - P.y) > 500) {
      crits.splice(i, 1);
      continue;
    }
    const a = now * 0.0004 + c.ph,
      nx = c.hx + Math.cos(a) * 6;
    c.face = nx > c.x ? 1 : -1;
    c.x = nx;
    c.y = c.key = c.hy + Math.sin(a * 1.3) * 6;
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 380 * dt;
    p.life -= dt * 1.4;
    if (p.life <= 0) parts.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 40 * dt;
    f.life -= dt * 0.9;
    if (f.life <= 0) floaters.splice(i, 1);
  }
  if (cam.follow) {
    const k = 1 - Math.pow(0.002, dt);
    cam.x += (P.x - cam.x) * k;
    cam.y += (P.y - cam.y) * k;
  }
  updateVisit(dt);
  saveT -= dt;
  if (saveT <= 0) {
    saveT = 3;
    save();
    hud();
  }
}

/* ---------- frame loop ---------- */
let raf = 0,
  last = 0;
let splash: CanvasRenderingContext2D | null = null;
function loop(now: number) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!rt.started) return drawSplash(now);
  XP.dt = dt;
  if (!rt.catching && !uiOpen()) update(dt, now);
  if (rt.openStall) drawHero(dt);
  // on phones an open sheet covers the world, and the catch screen covers it everywhere
  if (rt.catching) catchFrame(now, dt);
  else if (!(uiOpen() && view.W <= 700)) {
    if (rt.fp) renderFP(now, dt);
    else renderMap(now);
  }
}

function drawSplash(now: number) {
  if (!splash) return;
  const t = now / 1000;
  splash.setTransform(2, 0, 0, 2, 0, 0);
  splash.clearRect(0, 0, 220, 170);
  drawMascot(splash, 0, 42, 156, 27, t);
  drawMascot(splash, 4, 178, 156, 24, t + 1, -1);
  P.moving = true;
  P.phase = t * 9;
  P.face = P.fy = 1;
  drawAvatar(splash, 110, 158, 1.15, t);
  P.moving = false;
}
export const attachSplash = (c: HTMLCanvasElement | null) => {
  splash = c?.getContext("2d") ?? null;
};

/* ---------- lifecycle ---------- */
/** Puts the canvases in the page and starts the loop. Returns the matching stop function. */
export function mount(host: HTMLElement) {
  const ctl = new AbortController();
  host.append(cv);
  listen(ctl.signal);
  loadBrand(false);
  hud();
  voteUI();
  pullVotes(true);
  ui.set({ snd: G.snd, showB: G.showB, showT: G.showT });
  const poll = setInterval(() => {
    if (!document.hidden && V.mode !== "local") pullVotes(V.mode === "loading");
  }, 4000);
  last = performance.now();
  raf = requestAnimationFrame(loop);
  return () => {
    ctl.abort();
    clearInterval(poll);
    cancelAnimationFrame(raf);
  };
}

const spawnCrits = () => {
  for (let i = crits.length; i < 4; i++) spawnCrit();
};

/** Builds the 3D world ahead of time, behind the welcome screen. */
export async function prepare(host: HTMLElement) {
  await document.fonts.ready;
  const ok = await prepareFP(host);
  if (rt.started) return;
  // one hidden frame with everything in it, so the first real frame has nothing left to compile
  spawnCrits();
  if (ok) renderFP(performance.now());
}

export async function enter(host: HTMLElement) {
  if (rt.started) return;
  const ok = await prepareFP(host);
  spawnCrits();
  P.phase = 0;
  sfx.spin();
  rt.started = true;
  loadBrand(true);
  setView(ok);
  ui.set({ started: true });
  if (!ok) toast("3D view needs WebGL. Showing the map");
}

/* ---------- buttons ---------- */
function setView(fp: boolean) {
  rt.fp = fp;
  if (FP.R) FP.R.domElement.style.display = fp ? "block" : "none";
  if (fp) {
    const S = segs[P.s];
    FP.yaw = Math.atan2(S.dy, S.dx) + (!P.queue.length && P.t > 0.5 ? Math.PI : 0);
    FP.lastLook = -1e9;
    hideHint();
  }
  cam.follow = true;
  ui.set({ fp });
}
export function toggleView() {
  if (!rt.fp && !FP.ready) return toast("3D view needs WebGL. Showing the map");
  setView(!rt.fp);
}
export const zoom = (k: number) => zoomTo(cam.z * k);
export function recenter() {
  cam.follow = true;
  if (rt.fp) {
    FP.pitch = -0.05;
    FP.lastLook = -1e9;
  }
}
export const holdWalk = (dir: number) => {
  FP.hold = dir;
};
export function toggleNight() {
  G.night = !G.night;
  save();
}
export function toggleSound() {
  G.snd = !G.snd;
  ui.set({ snd: G.snd });
  save();
}
export function toggleBuildings() {
  G.showB = !G.showB;
  ui.set({ showB: G.showB });
  save();
  toast(G.showB ? "Buildings shown" : "Buildings hidden");
}
export function toggleTrees() {
  G.showT = !G.showT;
  ui.set({ showT: G.showT });
  save();
  toast(G.showT ? "Trees shown" : "Trees hidden");
}

/* ---------- mascot log ---------- */
export const logStats = () => ({
  caught: SPECIES.map((_, i) => G.dex[i] || 0),
  metres: Math.round(G.dist * M_PER_U),
  explored: Math.round(explored() * 100),
});
export function drawLogCard(c: HTMLCanvasElement, sp: number, found: boolean) {
  const g = c.getContext("2d")!;
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 96, 96);
  g.filter = found ? "none" : "brightness(0) opacity(.25)";
  drawMascot(g, sp, 48, 90, 18, 0.25);
}
