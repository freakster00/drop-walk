import { ui } from "@/lib/ui-store";
import { beep } from "./audio";
import { cam } from "./camera";
import { FP } from "./first-person";
import { P, planTo } from "./player";
import { save, toast } from "./progress";
import { cv, rt, view } from "./state";
import { hideStall } from "./stalls";
import { ARENA, segPos } from "./world";

/* Going in and out of the Robo Wars stadium, behind a pair of closing doors. */
const CLOSE = 700,
  HOLD = 650,
  OPEN = 850;
let arena: typeof import("./arena") | null = null;
export const load = async () => (arena ??= await import("./arena"));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Narrows the view while the doors close, so it feels like moving through the gate. */
function push(ms: number) {
  const f = FP.camera.fov,
    t0 = performance.now();
  const step = () => {
    const u = Math.min(1, (performance.now() - t0) / ms);
    FP.camera.fov = f * (1 - 0.35 * u * u);
    FP.camera.updateProjectionMatrix();
    if (u < 1) requestAnimationFrame(step);
  };
  step();
  return () => {
    FP.camera.fov = f;
    FP.camera.updateProjectionMatrix();
  };
}
const thud = () => {
  beep(70, 0.35, "sawtooth", 0.07, 0.5);
  beep(150, 0.12, "square", 0.04);
};

async function travel(to: "expo" | "arena", swap: () => Promise<void>) {
  ui.set({ curtain: { to, stage: "close" }, panel: null });
  beep(110, 0.7, "sawtooth", 0.035, 2);
  await wait(CLOSE);
  thud();
  rt.shut = true;
  try {
    await Promise.all([swap(), wait(HOLD)]);
  } finally {
    rt.shut = false;
    // one painted frame before the doors move
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    beep(220, 0.6, "sawtooth", 0.035, 0.5);
    ui.set({ curtain: { to, stage: "open" } });
    setTimeout(() => ui.set({ curtain: null }), OPEN);
  }
}

export async function enterArena() {
  if (ui.get().curtain || rt.zone === "arena") return;
  if (!FP.ready) return toast("Robo Wars needs 3D, which this device cannot show");
  hideStall();
  P.queue = [];
  FP.hold = 0;
  const loading = load();
  loading.catch(() => {}); // handled below
  const reset = push(CLOSE);
  try {
    await travel("arena", async () => {
      try {
        const a = await loading;
        // a slow network must not keep the doors shut
        await Promise.all([a.prepareArena(), Promise.race([a.openMatch(), wait(1500)])]);
        rt.zone = "arena";
        ui.set({ zone: "arena" });
        FP.R.domElement.style.display = "block";
        a.arrive();
        a.frameArena(performance.now(), 0);
      } finally {
        reset();
        // wait for the visitor outside, facing the avenue
        P.s = ARENA.seg;
        P.t = 0.72;
        [P.x, P.y] = segPos(P.s, P.t);
        P.trail = [];
        FP.yaw = Math.atan2(-ARENA.uy, -ARENA.ux);
        FP.pitch = -0.05;
        cam.x = P.x;
        cam.y = P.y;
        save();
      }
    });
  } catch (e) {
    console.error(e);
    toast("Could not open the arena. Try again");
  }
}

export async function leaveArena() {
  if (ui.get().curtain || rt.zone !== "arena") return;
  await travel("expo", async () => {
    arena!.closeMatch();
    rt.zone = "expo";
    ui.set({ zone: "expo" });
    FP.R.domElement.style.display = rt.fp ? "block" : "none";
    cv.width = view.W * view.DPR;
  });
}

/** Tapping the stadium: straight in when close, otherwise walk to the gate. */
export function visitArena() {
  if (P.s === ARENA.seg && P.t > 0.35) return void enterArena();
  planTo(ARENA.seg, 1);
  FP.lastLook = -1e9;
  toast("Walking to Robo Wars");
}
/** Walking through the gate goes in. */
export function checkGate() {
  if (P.s !== ARENA.seg) return;
  if (P.t > 0.4) load().catch(() => {});
  if (P.t > 0.97) enterArena();
}

export const arenaFrame = (now: number, dt: number) => arena!.frameArena(now, dt);
export const lookArena = (dx: number, dy: number) => arena?.orbit(dx, dy);
export const backTeam = (side: 0 | 1) => arena?.backTeam(side);
export const changeTeam = () => arena?.changeTeam();
export const sendGift = (id: string) => arena?.sendGift(id);
