import { ui } from "@/lib/ui-store";
import { sfx } from "./audio";
import { cam } from "./camera";
import { burst, floatText } from "./particles";
import { P, planTo } from "./player";
import { addXP, save, toast } from "./progress";
import { G } from "./save";
import { rt } from "./state";
import { nearestOnRoute, segPos, segs, type totems } from "./world";

export const hideHint = () => {
  if (ui.get().hint) ui.set({ hint: false });
};

export function walkTo(wx: number, wy: number) {
  const n = nearestOnRoute(wx, wy);
  planTo(n.s, n.t);
  rt.marker = { x: n.x, y: n.y, t: performance.now() };
  cam.follow = true;
  hideHint();
}

export function spinTotem(o: (typeof totems)[number]) {
  if (o.cool > 0) return toast("This totem is recharging");
  o.cool = 60;
  const n = 3 + Math.floor(Math.random() * 3);
  G.balls += n;
  sfx.spin();
  burst(o.x, o.y - 50, "#2fb8ff", 22);
  floatText(o.x, o.y - 80, "+" + n + " balls", "#2f80ff");
  addXP(50);
  toast("Totem spun! +" + n + " balls");
  save();
}

/** Walks to the nearest stretch of the route that has not been explored. */
export function autoExplore() {
  let best: { d: number; s: number; t: number } | null = null;
  for (let i = 0; i < segs.length; i++)
    for (let k = 0; k < segs[i].bins.length; k++) {
      if (segs[i].bins[k]) continue;
      const t = (k + 0.5) / segs[i].bins.length;
      const [x, y] = segPos(i, t);
      const d = Math.hypot(x - P.x, y - P.y);
      if (!best || d < best.d) best = { d, s: i, t };
    }
  if (!best) return toast("You explored the whole route!");
  planTo(best.s, best.t);
  const [x, y] = segPos(best.s, best.t);
  rt.marker = { x, y, t: performance.now() };
  cam.follow = true;
  toast("Heading to an unexplored stretch");
  hideHint();
}
