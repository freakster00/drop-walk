import { SV } from "./save";
import { nodes, segs, segPos, segBetween } from "./world";
import type { Goal } from "./types";

/* The visitor: position on the route graph, path finding and movement. */
export const startOn = SV.expo && SV.pos && segs[SV.pos.s] ? SV.pos : { s: 1, t: 0.08 };
export const P = {
  s: startOn.s,
  t: startOn.t,
  x: 0,
  y: 0,
  face: 1,
  fy: 1,
  phase: 0,
  moving: false,
  queue: [] as Goal[],
  speed: 150,
  trail: [] as { x: number; y: number; t: number; s: number }[],
};
[P.x, P.y] = segPos(P.s, P.t);
export function planTo(tS, tT) {
  const S = segs[P.s];
  if (tS === P.s) {
    P.queue = [{ s: tS, t: tT }];
    return;
  }
  const dist = new Array(nodes.length).fill(Infinity),
    prev = new Array(nodes.length).fill(-1),
    done = new Uint8Array(nodes.length);
  dist[S.a] = P.t * S.len;
  dist[S.b] = (1 - P.t) * S.len;
  for (;;) {
    let u = -1,
      bd = Infinity;
    for (let i = 0; i < nodes.length; i++)
      if (!done[i] && dist[i] < bd) {
        bd = dist[i];
        u = i;
      }
    if (u < 0) break;
    done[u] = 1;
    for (const si of nodes[u].adj) {
      const Q = segs[si],
        v = Q.a === u ? Q.b : Q.a,
        nd = dist[u] + Q.len;
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
      }
    }
  }
  const T = segs[tS],
    ca = dist[T.a] + tT * T.len,
    cb = dist[T.b] + (1 - tT) * T.len;
  const end = ca <= cb ? T.a : T.b;
  const path: number[] = [];
  for (let n = end; n >= 0; n = prev[n]) path.unshift(n);
  P.queue = [...path.map((n) => ({ node: n })), { s: tS, t: tT }];
}
export function advance(d) {
  let guard = 0;
  while (d > 1e-6 && P.queue.length && guard++ < 60) {
    const q = P.queue[0],
      S = segs[P.s];
    if ("node" in q) {
      const goal = S.a === q.node ? 0 : S.b === q.node ? 1 : null;
      if (goal === null) {
        P.queue.shift();
        continue;
      }
      const rem = Math.abs(goal - P.t) * S.len;
      if (rem <= d) {
        P.t = goal;
        d -= rem;
        P.queue.shift();
        const nx = P.queue[0];
        if (nx) {
          const ns = "node" in nx ? segBetween(q.node, nx.node) : nx.s;
          if (ns !== undefined && ns !== P.s && (segs[ns].a === q.node || segs[ns].b === q.node)) {
            P.s = ns;
            P.t = segs[ns].a === q.node ? 0 : 1;
          }
        }
      } else {
        P.t += (Math.sign(goal - P.t) * d) / S.len;
        d = 0;
      }
    } else {
      if (q.s !== P.s) {
        P.queue.shift();
        continue;
      }
      const rem = Math.abs(q.t - P.t) * S.len;
      if (rem <= d) {
        P.t = q.t;
        d = 0;
        P.queue.shift();
      } else {
        P.t += (Math.sign(q.t - P.t) * d) / S.len;
        d = 0;
      }
    }
  }
}
export const keys: Record<string, number> = {};
export function keyDir() {
  let x = 0,
    y = 0;
  if (keys.arrowleft || keys.a) x--;
  if (keys.arrowright || keys.d) x++;
  if (keys.arrowup || keys.w) y--;
  if (keys.arrowdown || keys.s) y++;
  const l = Math.hypot(x, y);
  return l ? [x / l, y / l] : null;
}
export function moveDir(dx, dy, dist) {
  let S = segs[P.s];
  const at = P.t <= 1e-6 ? S.a : P.t >= 1 - 1e-6 ? S.b : -1;
  if (at >= 0) {
    let best = -1,
      bd = 0.35;
    for (const si of nodes[at].adj) {
      const Q = segs[si],
        sg = Q.a === at ? 1 : -1,
        dt = ((Q.dx * dx + Q.dy * dy) / Q.len) * sg;
      if (dt > bd) {
        bd = dt;
        best = si;
      }
    }
    if (best < 0) return false;
    P.s = best;
    P.t = segs[best].a === at ? 0 : 1;
    S = segs[best];
  }
  const dot = (S.dx * dx + S.dy * dy) / S.len;
  if (Math.abs(dot) < 0.2) return false;
  P.t = Math.max(0, Math.min(1, P.t + (Math.sign(dot) * dist) / S.len));
  return true;
}
