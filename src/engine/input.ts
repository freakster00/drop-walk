import { ui } from "@/lib/ui-store";
import { spinTotem, walkTo } from "./actions";
import { sfx } from "./audio";
import { cam, s2w, spriteScale, zoomTo } from "./camera";
import { openCatch } from "./catch-game";
import { crits } from "./critters";
import { FP, fpResize, fpTap } from "./first-person";
import { sizeMini, stallAtMap } from "./map-view";
import { keys, P } from "./player";
import { toast } from "./progress";
import { cv, resizeView, rt } from "./state";
import { hideStall, showStall } from "./stalls";
import { totems } from "./world";

type Drag = { x: number; y: number; lx: number; ly: number; cx: number; cy: number; moved: number };
const MOVES = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];

function mapTap(sx: number, sy: number) {
  const [wx, wy] = s2w(sx, sy),
    ss = spriteScale();
  for (const c of crits)
    if (Math.hypot(c.x - wx, c.y - (wy + 30 * ss)) < 38 * ss) {
      if (Math.hypot(c.x - P.x, c.y - P.y) < 260) openCatch(c);
      else {
        toast("Get closer to catch it!");
        walkTo(c.x, c.y);
      }
      return;
    }
  for (const o of totems)
    if (Math.hypot(o.x - wx, o.y - 54 * ss - wy) < 30 * ss) {
      if (Math.hypot(o.x - P.x, o.y - P.y) < 120) spinTotem(o);
      else walkTo(o.x, o.y);
      return;
    }
  const s = stallAtMap(wx, wy);
  if (s) return showStall(s);
  walkTo(wx, wy);
  sfx.tap();
}

/** Keyboard, touch, mouse and resize. All of it ends when the signal aborts. */
export function listen(signal: AbortSignal) {
  const on = { signal };
  addEventListener(
    "resize",
    () => {
      resizeView();
      fpResize();
      sizeMini();
    },
    on,
  );
  addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") {
        hideStall();
        ui.set({ panel: null });
      }
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      const k = e.key.toLowerCase();
      if (MOVES.includes(k)) {
        keys[k] = 1;
        e.preventDefault();
      }
      if (k === "shift") keys.shift = 1;
    },
    on,
  );
  addEventListener("keyup", (e) => void delete keys[e.key.toLowerCase()], on);
  addEventListener(
    "blur",
    () => {
      for (const k in keys) delete keys[k];
    },
    on,
  );

  const ptrs = new Map<number, { x: number; y: number }>();
  let drag: Drag | null = null;
  let pinch: { d: number; z: number } | null = null;
  const gap = () => {
    const [a, b] = [...ptrs.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  cv.addEventListener(
    "pointerdown",
    (e) => {
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1)
        drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, cx: cam.x, cy: cam.y, moved: 0 };
      if (ptrs.size === 2) {
        pinch = { d: gap(), z: cam.z };
        drag = null;
      }
    },
    on,
  );
  cv.addEventListener(
    "pointermove",
    (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!rt.fp && pinch && ptrs.size === 2) return zoomTo((pinch.z * gap()) / pinch.d);
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (drag.moved > 8) {
        if (rt.fp) {
          rt.visitGoal = null;
          FP.yaw -= (e.clientX - drag.lx) * 0.006;
          FP.pitch = Math.max(-0.7, Math.min(0.5, FP.pitch + (e.clientY - drag.ly) * 0.004));
          FP.lastLook = performance.now();
        } else {
          cam.follow = false;
          cam.x = drag.cx - dx / cam.z;
          cam.y = drag.cy - dy / cam.z;
        }
      }
      drag.lx = e.clientX;
      drag.ly = e.clientY;
    },
    on,
  );
  cv.addEventListener(
    "pointerup",
    (e) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinch = null;
      if (ptrs.size) return;
      if (drag && drag.moved <= 8) (rt.fp ? fpTap : mapTap)(e.clientX, e.clientY);
      drag = null;
    },
    on,
  );
  cv.addEventListener(
    "pointercancel",
    (e) => {
      ptrs.delete(e.pointerId);
      drag = pinch = null;
    },
    on,
  );
  cv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (rt.fp) {
        FP.camera.fov = Math.max(40, Math.min(90, FP.camera.fov + e.deltaY * 0.03));
        FP.camera.updateProjectionMatrix();
        return;
      }
      const [wx, wy] = s2w(e.clientX, e.clientY);
      zoomTo(cam.z * Math.exp(-e.deltaY * 0.0015));
      if (!cam.follow) {
        const [nx, ny] = s2w(e.clientX, e.clientY);
        cam.x += wx - nx;
        cam.y += wy - ny;
      }
    },
    { signal, passive: false },
  );
}
