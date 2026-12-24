import * as THREE from "three";
import { angTo, FP } from "./first-person";
import { npcsOn, stallsOn } from "@/lib/theme";
import { BR } from "./brand";
import { mix } from "./draw";
import { realStalls, stalls } from "./layout";
import { glowMat3 } from "./materials";
import { Build } from "./models";
import { P } from "./player";
import { nodes, segs, segPos, nearestOnRoute } from "./world";

/* Visitors and stall staff. */
// Every person is posed joint by joint. Feet are placed first and the knees solved from them, so nobody slides.
export const CROWD: any = {};
export function buildCrowd(scene, coarse) {
  const W1 = "#ffffff",
    mat = glowMat3(new THREE.MeshLambertMaterial({ vertexColors: true }), ".2"),
    brand = BR.on,
    TONE = BR.cans ? "#1b3a66" : mix(BR.C.navy, "#ffffff", 0.18);
  const cap = (b, r1, r2, L, col) =>
    b
      .cyl(r1, r2, L, col, 0, -L / 2, 0)
      .ball(r1, r1, r1, col, 0, 0, 0)
      .ball(r2, r2, r2, col, 0, -L, 0);
  const trunk = () => {
    const g = new THREE.SphereGeometry(1, 18, 14),
      p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const n = Math.pow(Math.abs(x) ** 2.6 + Math.abs(y) ** 3.4 + Math.abs(z) ** 2.4, 1 / 2.8) || 1;
      x /= n;
      y /= n;
      z /= n;
      const w = 1.72 + 0.3 * y - 0.12 * Math.cos(y * 3),
        d = 1.12 + 0.12 * y;
      p.setXYZ(i, x * w, 2.6 + y * 2.75, z * d + 0.06 * y);
    }
    g.computeVertexNormals();
    return g;
  };
  const parts: Record<string, any> = {
    torso: Build(3).add(trunk(), W1).ball(0.95, 0.85, 0.9, W1, -1.75, 4.5, 0).ball(0.95, 0.85, 0.9, W1, 1.75, 4.5, 0),
    hips: Build(2).ball(1.75, 1.35, 1.25, W1, 0, 0.1, 0),
    head: Build(3)
      .cyl(0.62, 0.7, 1.5, W1, 0, 0.4, 0)
      .ball(1.22, 1.5, 1.32, W1, 0, 2.2, 0.05)
      .ball(0.18, 0.26, 0.22, W1, 0, 2.02, 1.34)
      .ball(0.2, 0.36, 0.28, W1, -1.22, 2.15, 0)
      .ball(0.2, 0.36, 0.28, W1, 1.22, 2.15, 0)
      .ball(0.15, 0.19, 0.1, "#1a1210", -0.45, 2.38, 1.24)
      .ball(0.15, 0.19, 0.1, "#1a1210", 0.45, 2.38, 1.24)
      .ball(0.4, 0.09, 0.12, "#a86058", 0, 1.45, 1.2),
    hairA: Build(2).ball(1.36, 1.2, 1.42, W1, 0, 2.85, -0.18).ball(1.3, 1.1, 0.8, W1, 0, 2.3, -0.75),
    hairB: Build(2).ball(1.38, 1.25, 1.44, W1, 0, 2.85, -0.16).ball(1.32, 1.9, 0.8, W1, 0, 1.5, -0.85),
    thigh: cap(Build(2), 0.92, 0.68, 4.1, W1),
    shin: cap(Build(2), 0.68, 0.46, 4.1, W1),
    shoe: Build(2).ball(0.68, 0.52, 1.35, W1, 0, -0.28, 0.55).box(1.1, 0.2, 2.35, "#e9edf2", 0, -0.74, 0.52),
    arm: cap(Build(2), 0.64, 0.58, 2.9, W1),
    fore: cap(Build(2), 0.42, 0.34, 2.5, W1).ball(0.46, 0.62, 0.34, W1, 0, -3, 0.05),
    pack: Build(2).box(2.5, 3.5, 1.2, W1, 0, 2.9, -1.75).box(1.9, 1.5, 0.5, "#c9ced6", 0, 2.2, -2.5),
    pass: Build(1)
      .bar([-0.7, 5, 0.95], [0, 3.2, 1.5], 0.07, BR.C.red)
      .bar([0.7, 5, 0.95], [0, 3.2, 1.5], 0.07, BR.C.red)
      .box(1, 1.25, 0.12, W1, 0, 2.6, 1.55)
      .box(0.7, 0.3, 0.14, BR.C.navy, 0, 2.8, 1.57),
    phone: Build(1).box(0.55, 1.05, 0.12, "#0b1018", 0, -3.5, 0.42),
  };
  const per: Record<string, number> = { thigh: 2, shin: 2, shoe: 2, arm: 2, fore: 2 },
    MAX = (CROWD.MAX = coarse ? 46 : 84);
  CROWD.m = {};
  for (const k in parts) {
    const m = new THREE.InstancedMesh(parts[k].geo(), mat, MAX * (per[k] || 1));
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * (per[k] || 1) * 3).fill(1), 3);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = !coarse;
    scene.add(m);
    CROWD.m[k] = m;
  }
  const pal = {
    shirt: brand
      ? [BR.C.red, "#f8fafc", TONE, BR.C.yellow, "#94a3b8", "#0f766e", "#334155", "#f1f5f9", "#b45309"]
      : ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#f8fafc", "#8b5cf6", "#334155"],
    legs: ["#1e293b", "#334155", "#27408b", "#57534e", "#1f2937", "#8a7a5c"],
    skin: ["#c98d63", "#e0a97f", "#a86d45", "#f0c39c", "#8a5636"],
    hair: ["#17120f", "#2b1b12", "#3b2a1d", "#0d0d10"],
    shoe: ["#f8fafc", "#1f2937", BR.C.red, "#475569"],
    pack: ["#1f2937", BR.C.red, TONE, "#3f6212"],
  };
  const c = new THREE.Color(),
    pick = (a, q) => {
      c.set(a[Math.floor(q * a.length) % a.length]);
      return [c.r, c.g, c.b];
    };
  CROWD.person = (i, o) => {
    const q = (k) => {
      const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    return Object.assign(
      {
        x: 0,
        y: 0,
        r: 0,
        v: 0,
        vm: 10.5 + q(1) * 4.5,
        ph: q(2) * 6.28,
        h: 0.93 + q(3) * 0.15,
        w: 0.92 + q(4) * 0.2,
        seed: q(5) * 100,
        hairB: q(6) < 0.42,
        pack: q(7) < 0.34,
        phone: q(8) < 0.28,
        talk: 0,
        look: 0,
        stop: 0,
        col: {
          shirt: pick(pal.shirt, q(9)),
          legs: pick(pal.legs, q(10)),
          skin: pick(pal.skin, q(11)),
          hair: pick(pal.hair, q(12)),
          shoe: pick(pal.shoe, q(13)),
          pack: pick(pal.pack, q(14)),
        },
      },
      o,
    );
  };
  CROWD.walk = [];
  for (let i = 0; i < (coarse ? 26 : 46); i++)
    CROWD.walk.push(CROWD.person(i, { walker: 1, lane: 7 + (i % 3) * 4.2, rest: 6 + ((i * 7.3) % 22), fresh: 1 }));
  CROWD.stand = [];
  stalls.forEach((s, i) => {
    if (s.d.free) return;
    const cs = Math.cos(s.rot),
      sn = Math.sin(s.rot),
      at = (lx, lz, r, o) =>
        CROWD.stand.push(
          CROWD.person(
            500 + CROWD.stand.length,
            Object.assign({ x: s.x + lx * cs + lz * sn, y: s.y - lx * sn + lz * cs, r: s.rot + r, r0: s.rot + r }, o),
          ),
        );
    // nobody works inside the stalls: a mascot greets people at the front instead (critters.ts)
    if (s.d.display === "vehicle") {
      if (i % 2) at(23, 27, Math.PI - 0.35, { talk: 0 });
    } else if (i % 3 === 0) {
      at(-6, 17, Math.PI + 0.5, { talk: 1 });
      at(-0.4, 17.4, Math.PI - 0.7, { talk: 1 });
    } else if (i % 3 === 1) at(-4, 16.5, Math.PI, {});
  });
}
export const near2 = (p, R) => {
  const dx = p.x - P.x,
    dy = p.y - P.y;
  return dx * dx + dy * dy < R * R;
};
export function dropWalker(p, first) {
  // put a walker somewhere along the streets near the visitor, out of the immediate view
  for (let k = 0; k < 24; k++) {
    const s = Math.floor(Math.random() * segs.length);
    if (segs[s].len < 25) continue;
    const t = Math.random(),
      [x, y] = segPos(s, t),
      d = Math.hypot(x - P.x, y - P.y);
    if (d > (first ? 520 : 560) || d < (first ? 25 : 260)) continue;
    if (!first && Math.abs(angTo(FP.yaw, Math.atan2(y - P.y, x - P.x))) < 0.7 && d < 420) continue;
    const S = segs[s];
    p.s = s;
    p.t = t;
    p.dir = Math.random() < 0.5 ? 1 : -1;
    const ux = (S.dx / S.len) * p.dir,
      uy = (S.dy / S.len) * p.dir;
    p.x = x + uy * p.lane;
    p.y = y - ux * p.lane;
    p.r = Math.atan2(ux, uy);
    p.cx = p.x;
    p.cy = p.y;
    p.v = p.vm;
    p.goal = null;
    p.stop = 0;
    p.fresh = 0;
    return;
  }
}
export function carrot(p) {
  // keep a target point a little ahead on the path, choosing a street at each junction
  for (let g = 0; g < 14 && Math.hypot(p.cx - p.x, p.cy - p.y) < 15; g++) {
    let S = segs[p.s];
    p.t += (p.dir * 4) / S.len;
    if (p.t > 1 || p.t < 0) {
      const n = p.t > 1 ? S.b : S.a,
        o = nodes[n].adj.filter((i) => i !== p.s);
      if (!o.length) {
        p.dir = -p.dir;
        p.t = Math.max(0, Math.min(1, p.t));
      } else {
        p.s = o[Math.floor(Math.random() * o.length)];
        p.dir = segs[p.s].a === n ? 1 : -1;
        p.t = p.dir > 0 ? 0.001 : 0.999;
      }
      S = segs[p.s];
    }
    const [x, y] = segPos(p.s, p.t);
    p.cx = x + (S.dy / S.len) * p.dir * p.lane;
    p.cy = y - (S.dx / S.len) * p.dir * p.lane;
  }
}
export function stepWalker(p, dt, t, all) {
  let tx: number | undefined,
    ty = 0,
    want = p.vm;
  if (p.stop > 0) {
    p.stop -= dt;
    want = 0;
    const s = p.goal;
    if (s) {
      p.want = Math.atan2(s.x - p.x, s.y - p.y);
    }
    if (p.stop <= 0) {
      p.goal = null;
      p.rest = 14 + Math.random() * 26;
      const n = nearestOnRoute(p.x, p.y);
      p.s = n.s;
      p.t = n.t;
      p.cx = p.x;
      p.cy = p.y;
    }
  } else if (p.goal) {
    const s = p.goal,
      k = s.dp / 2 + 7 + (p.seed % 5);
    tx = s.x + Math.sin(s.rot) * k + Math.cos(s.rot) * ((p.seed % 17) - 8);
    ty = s.y + Math.cos(s.rot) * k - Math.sin(s.rot) * ((p.seed % 17) - 8);
    const d = Math.hypot(tx! - p.x, ty - p.y);
    if (d < 3 || (p.late += dt) > 12) p.stop = 4 + Math.random() * 7;
    want = Math.min(want, 2.5 + d * 0.8);
  } else {
    p.rest -= dt;
    if (p.rest < 0) {
      p.rest = 8;
      let b: any = null,
        bd = 62;
      for (const s of realStalls) {
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < bd && Math.cos(Math.atan2(s.x - p.x, s.y - p.y) - p.r) > 0.1) {
          bd = d;
          b = s;
        }
      }
      if (b) {
        p.goal = b;
        p.late = 0;
      }
    }
    carrot(p);
    tx = p.cx;
    ty = p.cy;
  }
  if (tx !== undefined) {
    const gx = tx;
    let ax = gx - p.x,
      ay = ty - p.y;
    const l = Math.hypot(ax, ay) || 1;
    ax /= l;
    ay /= l;
    const fx = Math.sin(p.r),
      fy = Math.cos(p.r);
    // give way to people ahead and to the visitor
    const avoid = (ox, oy, R, push) => {
      const dx = ox - p.x,
        dy = oy - p.y,
        d = Math.hypot(dx, dy);
      if (d > R || d < 0.01) return;
      const ahead = (dx * fx + dy * fy) / d;
      if (ahead < -0.2) return;
      const side = dx * fy - dy * fx > 0 ? -1 : 1,
        k = (1 - d / R) * push;
      ax += fy * side * k;
      ay -= fx * side * k;
      if (ahead > 0.75 && d < R * 0.6) want *= 0.45;
    };
    for (const q of all) if (q !== p) avoid(q.x, q.y, 9, 1.1);
    avoid(P.x, P.y, 15, 1.8);
    p.want = Math.atan2(ax, ay);
  }
  if (p.want !== undefined) {
    const a = angTo(p.r, p.want),
      mx = dt * (p.v > 3 ? 2.6 : 3.4);
    p.r += Math.max(-mx, Math.min(mx, a * Math.min(1, dt * 6)));
    p.turn = a;
    if (want > 0 && Math.abs(a) > 1.1) want *= 0.35;
  }
  p.v += (want - p.v) * Math.min(1, dt * 3.2);
  if (p.v < 0.05) p.v = 0;
  p.x += Math.sin(p.r) * p.v * dt;
  p.y += Math.cos(p.r) * p.v * dt;
}
export const STANCE = 0.6,
  TH = 4.1;
export function poseCrowd(list, t) {
  const M = CROWD.m,
    n: Record<string, number> = {};
  for (const k in M) n[k] = 0;
  let cy = 0,
    sy = 0,
    px = 0,
    py = 0,
    hh = 0,
    ww = 0;
  // part at body position (lx,ly,lz), swung forward by f, turned by w around the body axis and leaned by z
  const put = (k, col, lx, ly, lz, f = 0, w = 0, z = 0) => {
    const m = M[k],
      i = n[k]++,
      a = m.instanceMatrix.array,
      o = i * 16,
      c = Math.cos(-f),
      s = Math.sin(-f),
      cw = Math.cos(w),
      sw = Math.sin(w),
      cz = Math.cos(z),
      sz = Math.sin(z);
    // columns of Ry(w)*Rx(-f)*Rz(z)
    const X0 = cz * cw + sz * s * sw,
      X1 = sz * c,
      X2 = -cz * sw + sz * s * cw,
      Y0 = -sz * cw + cz * s * sw,
      Y1 = cz * c,
      Y2 = sz * sw + cz * s * cw,
      Z0 = c * sw,
      Z1 = -s,
      Z2 = c * cw;
    a[o] = (X0 * cy + X2 * sy) * ww;
    a[o + 1] = X1 * ww;
    a[o + 2] = (X2 * cy - X0 * sy) * ww;
    a[o + 3] = 0;
    a[o + 4] = (Y0 * cy + Y2 * sy) * hh;
    a[o + 5] = Y1 * hh;
    a[o + 6] = (Y2 * cy - Y0 * sy) * hh;
    a[o + 7] = 0;
    a[o + 8] = (Z0 * cy + Z2 * sy) * ww;
    a[o + 9] = Z1 * ww;
    a[o + 10] = (Z2 * cy - Z0 * sy) * ww;
    a[o + 11] = 0;
    a[o + 12] = px + (lx * cy + lz * sy) * ww;
    a[o + 13] = ly * hh;
    a[o + 14] = py + (-lx * sy + lz * cy) * ww;
    a[o + 15] = 1;
    if (col) {
      const q = m.instanceColor.array;
      q[i * 3] = col[0];
      q[i * 3 + 1] = col[1];
      q[i * 3 + 2] = col[2];
    }
  };
  for (const p of list) {
    cy = Math.cos(p.r);
    sy = Math.sin(p.r);
    px = p.x;
    py = p.y;
    hh = p.h;
    ww = p.h * p.w;
    const C = p.col,
      go = Math.min(1, p.v / 9),
      idle = 1 - go,
      b = t + p.seed;
    // distance per step cycle sets the rhythm, so the planted foot stays still on the ground
    const a = Math.max(0.001, 2.95 * Math.pow(go, 0.6));
    const sway = Math.sin(b * 0.55) * idle,
      hipY = 8.95 - 0.5 * go * (0.5 + 0.5 * Math.cos(2 * p.ph)) - 0.05 * idle,
      hipX = Math.sin(p.ph) * 0.22 * go + sway * 0.35,
      yaw = Math.sin(p.ph) * 0.12 * go;
    for (const k of [-1, 1]) {
      const u = (((p.ph / 6.2832 + (k > 0 ? 0.5 : 0)) % 1) + 1) % 1;
      let z, y, pitch;
      if (u < STANCE) {
        const q = u / STANCE;
        z = a * (1 - 2 * q);
        y = 0;
        pitch = q < 0.15 ? (-(0.15 - q) / 0.15) * 0.32 : q > 0.68 ? ((q - 0.68) / 0.32) * 0.72 : 0;
        y = q > 0.68 ? ((q - 0.68) / 0.32) * 0.75 : 0;
      } else {
        const q = (u - STANCE) / (1 - STANCE),
          e = q * q * (3 - 2 * q);
        z = a * (-1 + 2 * e);
        y = 0.75 * (1 - q) * (1 - q) + Math.sin(q * Math.PI) * 1.25;
        pitch = 0.72 * (1 - q) * (1 - q) - 0.32 * q * q;
      }
      const w = go;
      y *= w;
      pitch *= w;
      z = z / ww + (k > 0 ? 0.35 : -0.25) * idle;
      const lx = k * 0.95,
        ax = 0.95 + y,
        dy = hipY - ax,
        d = Math.min(TH * 2 - 0.02, Math.hypot(z, dy)),
        al = Math.atan2(z, dy),
        be = Math.acos(d / (TH * 2)),
        f1 = al + be,
        f2 = al - be;
      put("thigh", C.legs, lx + hipX, hipY, 0, f1);
      const kx = hipY - Math.cos(f1) * TH,
        kz = Math.sin(f1) * TH;
      put("shin", C.legs, lx + hipX * 0.6, kx, kz, f2);
      put("shoe", C.shoe, lx + hipX * 0.25, kx - Math.cos(f2) * TH, kz + Math.sin(f2) * TH, -pitch, k * 0.13);
    }
    const lean = 0.05 * go,
      br = Math.sin(b * 1.7) * 0.05,
      ty = hipY + 0.55,
      tw = -yaw * 1.3 + sway * 0.08;
    put("hips", C.legs, hipX, hipY + 0.15, 0, 0, yaw);
    put("torso", C.shirt, hipX, ty + br, 0, -lean, tw, -sway * 0.03);
    if (p.pack) put("pack", C.pack, hipX, ty + br, 0.42, -lean, tw);
    else put("pass", null, hipX, ty + br, 0, -lean, tw);
    // look around: at the visitor when close, otherwise a slow glance
    let look = Math.sin(b * 0.43) * 0.35 * (idle * 0.8 + 0.2);
    const dx = P.x - p.x,
      dy = P.y - p.y,
      dv = Math.hypot(dx, dy);
    if (dv < 75 && (p.staff || idle > 0.5)) {
      const q = angTo(p.r, Math.atan2(dx, dy));
      if (Math.abs(q) < 1.5) look = q * 0.75;
    }
    p.look += (look - p.look) * 0.08;
    const hy = ty + 5.35 + br,
      hz = 0.28 * go,
      phone = p.phone && !p.staff && !p.talk && idle > 0.5,
      nod = phone ? -0.42 : p.talk ? Math.sin(b * 2.3) * 0.06 : 0;
    put("head", C.skin, hipX, hy, hz, nod, p.look);
    put(p.hairB ? "hairB" : "hairA", C.hair, hipX, hy, hz, nod, p.look);
    const wave = p.staff && dv < 110 && Math.sin(b * 0.6) > -0.2;
    for (const k of [-1, 1]) {
      let up = -Math.cos(p.ph) * k * -0.44 * go,
        el = 0.2 + 0.12 * go + Math.max(0, up) * 0.75,
        z = k * 0.13;
      if (idle > 0.5) {
        up = 0.05 + Math.sin(b * 1.1 + k) * 0.03;
        el = 0.3;
        if (phone && k > 0) {
          up = 0.55;
          el = 1.55;
        }
        if (p.talk) {
          const q = Math.max(0, Math.sin(b * 1.3 + k * 1.2 + p.seed));
          up = 0.15 + q * 0.45;
          el = 0.6 + q * 0.9 + Math.sin(b * 4 + k) * 0.12;
        }
        if (p.staff && !wave) {
          up = 0.32;
          el = 0.95;
          z = k * 0.06;
        }
        if (wave && k > 0) {
          up = 2.55;
          el = 0.35 + Math.sin(b * 8) * 0.4;
          z = 0.28;
        }
      }
      const sx = hipX + k * 2.3 * Math.cos(tw),
        sz = -k * 2.3 * Math.sin(tw),
        shy = ty + 4.55 + br;
      put("arm", C.shirt, sx, shy, sz, up, tw, z);
      const c = Math.cos(up),
        s = Math.sin(up),
        ex = Math.sin(z) * 2.9,
        ez = s * Math.cos(z) * 2.9,
        ey = c * Math.cos(z) * 2.9;
      const X = sx + ex * Math.cos(tw) + ez * Math.sin(tw),
        Zz = sz - ex * Math.sin(tw) + ez * Math.cos(tw);
      put("fore", C.skin, X, shy - ey, Zz, up + el, tw, z * 0.5);
      if (phone && k > 0) put("phone", null, X, shy - ey, Zz, up + el, tw, z * 0.5);
    }
  }
  for (const k in M) {
    M[k].count = n[k];
    M[k].instanceMatrix.needsUpdate = true;
    M[k].instanceColor.needsUpdate = true;
  }
}
export function frameCrowd(t, dt) {
  // visitors are switched off in /admin
  if (!npcsOn()) {
    if (CROWD.ready !== -1) poseCrowd([], t);
    CROWD.ready = -1;
    return;
  }
  if (CROWD.ready === -1) {
    CROWD.ready = 0;
    for (const p of CROWD.walk) p.fresh = 1;
  }
  const w = CROWD.walk,
    first = !CROWD.ready;
  CROWD.ready = 1;
  for (const p of w) if (p.fresh || !near2(p, 640)) dropWalker(p, first || (!!p.fresh && first));
  const live = w.filter((p) => !p.fresh);
  for (const p of live) {
    stepWalker(p, dt, t, live);
    const a = 2.95 * Math.pow(Math.min(1, p.v / 9), 0.6);
    if (a > 0.05) p.ph = (p.ph + ((p.v * dt) / ((2 * a) / STANCE)) * 6.2832) % 6.2832;
  }
  if (!CROWD.near || t - CROWD.at > 0.4) {
    CROWD.at = t;
    // the people chatting at stalls only make sense with the stalls there
    CROWD.near = (stallsOn() ? CROWD.stand : [])
      .filter((p) => near2(p, 330))
      .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
  }
  const shown = live.filter((p) => near2(p, 480));
  poseCrowd([...shown, ...CROWD.near.slice(0, Math.max(0, CROWD.MAX - shown.length))].slice(0, CROWD.MAX), t);
}
