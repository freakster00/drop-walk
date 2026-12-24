import { PHASES, seeded, type Hit } from "@/lib/robowars";

/* Where each robot is at any moment. Worked out from the match number, so every screen shows the same fight. */
type Key = { t: number; x: number; z: number; ease: "in" | "out" | "both" };
export type Pose = { x: number; y: number; z: number; yaw: number; roll: number; strike: number };
export type Plan = { keys: [Key[], Key[]]; hits: Hit[] };

const TOUCH = 10.5;

export function planFight(n: number, hits: Hit[]): Plan {
  const rnd = seeded(n * 104729 + 3);
  const keys: Plan["keys"] = [[], []];
  for (const s of [0, 1] as const) {
    const d = s ? 1 : -1;
    keys[s].push(
      { t: -PHASES.intro, x: d * 47, z: 0, ease: "both" },
      { t: -6, x: d * 47, z: 0, ease: "both" },
      { t: -2.5, x: d * 27, z: 0, ease: "both" },
      { t: 0.4, x: d * 27, z: 0, ease: "both" },
    );
  }
  let prev = 0.4;
  for (const h of hits) {
    // stays within a quarter turn, so the first team is always on the left of the screen, like its score
    const a = (rnd() - 0.5) * 1.8,
      ux = Math.cos(a),
      uz = Math.sin(a),
      cx = (rnd() - 0.5) * 18,
      cz = (rnd() - 0.5) * 18;
    const ready = Math.max(prev + 0.2, h.t - 0.75);
    for (const s of [0, 1] as const) {
      const d = s ? 1 : -1,
        back = 25 + rnd() * 5,
        thrown = s === h.side ? 4 : h.kind === "flip" ? 17 : 11;
      const at = (k: number) => ({ x: cx + ux * d * k, z: cz + uz * d * k });
      keys[s].push(
        { t: ready, ...at(back), ease: "both" },
        { t: h.t, ...at(TOUCH), ease: "in" },
        { t: h.t + 0.65, ...at(TOUCH + thrown), ease: "out" },
      );
    }
    prev = h.t + 0.65;
  }
  return { keys, hits };
}

function along(keys: Key[], t: number) {
  let i = 1;
  while (i < keys.length - 1 && keys[i].t < t) i++;
  const a = keys[i - 1],
    b = keys[i];
  const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
  const k = b.ease === "in" ? u * u * u : b.ease === "out" ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
}

export function poses(plan: Plan, t: number): [Pose, Pose] {
  const p = [along(plan.keys[0], t), along(plan.keys[1], t)];
  return [0, 1].map((s) => {
    const me = p[s],
      foe = p[1 - s];
    const o: Pose = { x: me.x, y: 0, z: me.z, yaw: -Math.atan2(foe.z - me.z, foe.x - me.x), roll: 0, strike: 0 };
    for (const h of plan.hits) {
      const d = t - h.t;
      if (d < -0.3 || d > 1.2) continue;
      if (h.side === s) o.strike = Math.max(o.strike, d < 0 ? 0 : d < 0.08 ? d / 0.08 : Math.max(0, 1 - (d - 0.25) / 0.6));
      else if (d > 0) {
        if (h.kind === "flip" && d < 0.95) {
          const u = d / 0.95;
          o.y = 4 * 17 * u * (1 - u);
          o.roll = u * Math.PI * 2;
        } else if (h.kind === "hit" && d < 0.8) o.yaw += Math.sin((d / 0.8) * Math.PI) * 0.9 * (Math.floor(h.t * 7) % 2 ? 1 : -1);
      }
    }
    return o;
  }) as [Pose, Pose];
}
