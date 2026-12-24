import * as THREE from "three";
import type { StallData } from "@/data/types";
import { canGeo, canMat } from "./brand";
import { glowMat3 } from "./materials";
import { MASCOT, makeMascot, mascotShot, poseMascot } from "./mascot";

/* Exhibits, built from simple shapes and merged into one mesh each. */
export function Build(lo?: number) {
  const S1 = lo === 3 ? 14 : lo === 2 ? 9 : 9,
    S2 = lo === 3 ? 10 : lo === 2 ? 6 : 6;
  const L: THREE.BufferGeometry[] = [],
    c3 = new THREE.Color();
  const B: any = {
    add(g: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      if (g.index) {
        const o = g;
        g = g.toNonIndexed();
        o.dispose();
      }
      g.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
          new THREE.Vector3(1, 1, 1),
        ),
      );
      c3.set(col);
      const n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        a[i * 3] = c3.r;
        a[i * 3 + 1] = c3.g;
        a[i * 3 + 2] = c3.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(a, 3));
      L.push(g);
      return B;
    },
    box: (w, h, d, col, ...p) => B.add(new THREE.BoxGeometry(w, h, d), col, ...p),
    cyl: (r1, r2, h, col, ...p) => B.add(new THREE.CylinderGeometry(r1, r2, h, lo ? 7 : 20), col, ...p),
    ball: (rx, ry, rz, col, ...p) => {
      const g = new THREE.SphereGeometry(1, lo ? (rx < 0.45 ? 6 : S1) : 18, lo ? (rx < 0.45 ? 4 : S2) : 12);
      g.scale(rx, ry, rz);
      g.computeVertexNormals();
      return B.add(g, col, ...p);
    },
    ring: (R, r, col, ...p) => B.add(new THREE.TorusGeometry(R, r, 8, 24), col, ...p),
    bar: (a, b, r, col) => {
      const A = new THREE.Vector3(...(a as [number, number, number])),
        V = new THREE.Vector3(...(b as [number, number, number])).sub(A),
        g = new THREE.CylinderGeometry(r, r, V.length(), lo ? 5 : 8);
      g.applyMatrix4(
        new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V.clone().normalize()),
        ),
      );
      return B.add(g, col, A.x + V.x / 2, A.y + V.y / 2, A.z + V.z / 2);
    },
    side: (pts, w, col, bev = 0.3) => {
      const s = new THREE.Shape();
      pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(s, {
        depth: w - bev * 2,
        bevelEnabled: bev > 0,
        bevelSize: bev,
        bevelThickness: bev,
        bevelSegments: 2,
      });
      return B.add(g, col, 0, 0, -w / 2 + bev);
    },
    wheel: (x, z, r, w) =>
      B.cyl(r, r, w, "#15181d", x, r, z, Math.PI / 2)
        .cyl(r * 0.62, r * 0.62, w + 0.15, "#cfd6de", x, r, z, Math.PI / 2)
        .cyl(r * 0.2, r * 0.2, w + 0.4, "#39424e", x, r, z, Math.PI / 2),
    spoke: (x, r, t) =>
      B.ring(r - t, t, "#15181d", x, r, 0)
        .ring(r - t * 2.2, 0.12, "#cfd6de", x, r, 0)
        .bar([x - r + t * 2, r, 0], [x + r - t * 2, r, 0], 0.09, "#aab4c0")
        .bar([x, t * 2, 0], [x, r * 2 - t * 2, 0], 0.09, "#aab4c0")
        .cyl(0.4, 0.4, 0.9, "#39424e", x, r, 0, Math.PI / 2),
    geo() {
      let n = 0;
      for (const g of L) n += g.attributes.position.count;
      const out = new THREE.BufferGeometry();
      for (const k of ["position", "normal", "color"]) {
        const a = new Float32Array(n * 3);
        let o = 0;
        for (const g of L) {
          a.set(g.attributes[k].array as Float32Array, o);
          o += g.attributes[k].array.length;
        }
        out.setAttribute(k, new THREE.BufferAttribute(a, 3));
      }
      L.forEach((g) => g.dispose());
      out.computeBoundingSphere();
      out.computeBoundingBox();
      return out;
    },
  };
  return B;
}
export const DARK = "#1f2733",
  MET = "#aeb9c6",
  GLASS = "#1b2a3a",
  WHT = "#f4f6f9";
type Maker = (b: any, c: string) => void;
export const MODELS: Record<string, Maker> = {
  car(b, c) {
    b.side(
      [
        [-17, 3],
        [-17.6, 6.5],
        [-16, 8.8],
        [-8, 9.4],
        [8, 9],
        [15.5, 7.4],
        [17.4, 5.4],
        [17, 3],
      ],
      14.6,
      c,
      0.6,
    )
      .side(
        [
          [-14, 9],
          [-9.5, 14],
          [1.5, 14.4],
          [8.6, 9],
        ],
        12.4,
        GLASS,
        0.7,
      )
      .side(
        [
          [-9.6, 13.7],
          [-8.6, 14.7],
          [1, 15],
          [2.2, 14.1],
        ],
        11.4,
        c,
        0.3,
      );
    b.box(0.7, 5.2, 12.9, c, -4, 11.4, 0);
    for (const z of [-6, 6])
      b.wheel(-10.8, z * 1.08, 3.3, 2.2)
        .wheel(10.8, z * 1.08, 3.3, 2.2)
        .box(1, 1, 3.4, "#fffbe6", 16.7, 6.3, z * 0.82)
        .box(0.6, 0.9, 3.6, "#ff2b2b", -17.7, 7.2, z * 0.8)
        .box(2.2, 1.2, 1.4, c, 6.4, 10, z * 1.32);
    b.box(0.5, 0.35, 8, "#dff3ff", 17.6, 6.1, 0).box(27, 0.8, 13, DARK, 0, 3, 0);
  },
  suv(b, c) {
    b.side(
      [
        [-18, 4],
        [-18.4, 10],
        [-17, 11.4],
        [8, 11.2],
        [17, 9.8],
        [18.2, 7.6],
        [18, 4],
      ],
      16,
      c,
      0.6,
    )
      .side(
        [
          [-16.8, 11],
          [-15.4, 17],
          [2.5, 17.3],
          [8.8, 11],
        ],
        13.8,
        GLASS,
        0.7,
      )
      .side(
        [
          [-16, 16.7],
          [-15, 18],
          [1.8, 18.2],
          [3.2, 17],
        ],
        13,
        c,
        0.3,
      );
    b.box(0.9, 6, 14.3, c, -9, 14, 0).box(0.9, 6, 14.3, c, -2.4, 14, 0);
    for (const z of [-6.8, 6.8])
      b.wheel(-11.2, z * 1.06, 4, 2.6)
        .wheel(11.2, z * 1.06, 4, 2.6)
        .box(1, 1.3, 3.6, "#fffbe6", 17.7, 8.4, z * 0.8)
        .box(0.6, 2.4, 1.6, "#ff2b2b", -18.6, 9.4, z)
        .bar([-14, 18.9, z * 0.8], [1, 19, z * 0.8], 0.3, MET)
        .box(2.2, 1.6, 1.5, DARK, 7, 12.4, z * 1.25);
    b.box(1.2, 2, 13, DARK, 18, 5, 0).box(28, 1, 14.5, DARK, 0, 3.6, 0);
  },
  scooter(b, c) {
    b.wheel(-6.6, 0, 2.5, 1.7)
      .wheel(6.8, 0, 2.5, 1.7)
      .box(8, 1, 3.8, DARK, 1, 3.4, 0)
      .side(
        [
          [-10.5, 6],
          [-9, 9.2],
          [-1.6, 9.4],
          [-1.4, 4],
          [-5, 3.6],
        ],
        4,
        c,
        0.7,
      )
      .box(8.4, 1.1, 3.6, "#2b2f38", -5.4, 10.3, 0)
      .side(
        [
          [4, 3.4],
          [5.6, 3.4],
          [7.3, 12.4],
          [5.9, 12.8],
        ],
        4.4,
        c,
        0.4,
      )
      .side(
        [
          [4.4, 5],
          [9.6, 5],
          [8.4, 6.6],
          [5.4, 6.6],
        ],
        2.2,
        c,
        0.3,
      )
      .bar([6.8, 2.5, 1.2], [6.2, 14, 0], 0.4, MET)
      .bar([5.8, 14.4, -4.2], [5.8, 14.4, 4.2], 0.35, DARK)
      .ball(1.6, 1.5, 1.7, c, 6.6, 14, 0)
      .cyl(0.9, 0.9, 0.4, "#fffbe6", 8, 14, 0, 0, 0, Math.PI / 2)
      .box(0.4, 0.8, 2, "#ff2b2b", -10.8, 7.6, 0);
    for (const z of [-3.4, 3.4])
      b.bar([5.8, 14.4, z], [5.2, 17, z * 1.2], 0.12, DARK).ball(0.2, 1, 0.8, GLASS, 5.2, 17.5, z * 1.2);
  },
  motorbike(b, c) {
    b.spoke(-8.4, 3.9, 1.1)
      .spoke(8.6, 3.9, 1.1)
      .ball(4, 2.1, 2.1, c, 1.6, 10.2, 0)
      .side(
        [
          [-10.8, 11.8],
          [-3, 9.6],
          [-2.6, 8.4],
          [-7, 8.6],
        ],
        2.6,
        c,
        0.3,
      )
      .box(6.4, 0.9, 2.8, "#2b2f38", -4.6, 10.8, 0, 0, 0, -0.1)
      .box(6, 4.6, 3.2, DARK, 0, 5.8, 0)
      .box(4.4, 2.4, 3.6, MET, 0.2, 5.6, 0)
      .bar([8.6, 3.9, 1.1], [5.6, 12.8, 1.1], 0.4, MET)
      .bar([8.6, 3.9, -1.1], [5.6, 12.8, -1.1], 0.4, MET)
      .bar([5, 13.3, -4], [5, 13.3, 4], 0.3, DARK)
      .ball(1.5, 1.4, 1.6, c, 7.4, 11.4, 0)
      .cyl(0.9, 0.9, 0.4, "#fffbe6", 8.7, 11.4, 0, 0, 0, Math.PI / 2)
      .bar([-8.4, 3.9, 1.2], [-1.6, 6, 1.2], 0.4, MET)
      .bar([-8.4, 3.9, -1.2], [-1.6, 6, -1.2], 0.4, MET)
      .bar([-7, 9, 0], [-3, 5.6, 0], 0.5, c)
      .box(0.4, 0.7, 1.8, "#ff2b2b", -11, 11.6, 0);
  },
  ebike(b, c) {
    b.spoke(-7, 4.2, 0.45)
      .spoke(7.6, 4.2, 0.45)
      .bar([-7, 4.2, 0], [-1.6, 4, 0], 0.3, c)
      .bar([-7, 4.2, 0], [-2.8, 9.4, 0], 0.25, c)
      .bar([-1.6, 4, 0], [-3.4, 11.4, 0], 0.4, c)
      .bar([-1.6, 4, 0], [5.6, 10.4, 0], 0.75, c)
      .bar([-2.8, 9.2, 0], [5.4, 11.4, 0], 0.35, c)
      .bar([7.6, 4.2, 0], [5.2, 12.8, 0], 0.35, MET)
      .bar([5.2, 12.9, -3.2], [5.2, 12.9, 3.2], 0.25, DARK)
      .ball(1.7, 0.5, 1, DARK, -3.6, 11.8, 0)
      .cyl(1.2, 1.2, 0.5, MET, -1.6, 4, 0, Math.PI / 2)
      .box(1.8, 0.4, 1, DARK, -1.6, 2.2, 1)
      .box(5, 1.2, 1, DARK, 2.2, 8.6, 0, 0, 0, 0.72);
  },
  rickshaw(b, c) {
    b.wheel(9.4, 0, 2.5, 1.6)
      .wheel(-7.6, -5.2, 2.5, 1.6)
      .wheel(-7.6, 5.2, 2.5, 1.6)
      .side(
        [
          [-11, 3.4],
          [-11.4, 9],
          [-5, 9],
          [-4.4, 4.6],
          [4, 4.6],
          [5.6, 9.4],
          [8.4, 9.2],
          [11.4, 5],
          [9.6, 4.4],
          [7, 3.4],
        ],
        11,
        c,
        0.4,
      )
      .side(
        [
          [-12, 17.6],
          [-11, 19.2],
          [6, 19.4],
          [8.2, 17.6],
        ],
        12,
        DARK,
        0.4,
      )
      .side(
        [
          [6.2, 9.4],
          [8.6, 9.4],
          [7.6, 17.4],
          [6.6, 17.4],
        ],
        9.4,
        "#8fc3dd",
        0.1,
      )
      .box(3, 1.4, 9, "#2b2f38", -7, 9.8, 0)
      .box(1.2, 6, 9, "#2b2f38", -10.4, 13, 0)
      .box(3, 1.2, 4, "#2b2f38", 1, 8.4, 0)
      .box(2.4, 3.4, 3.4, DARK, 1, 6.4, 0);
    for (const z of [-5, 5])
      b.bar([-11, 9, z], [-11, 17.8, z], 0.3, DARK)
        .bar([7.6, 9.2, z * 0.9], [7.2, 17.8, z * 0.9], 0.3, DARK)
        .ball(0.5, 0.9, 0.9, "#fffbe6", 10, 7.6, z * 0.6);
  },
  charger(b, c) {
    b.box(12, 1, 10, DARK, 0, 0.5, 0)
      .box(8, 19, 6, WHT, 0, 10, 0)
      .box(8.2, 3, 6.2, c, 0, 18.6, 0)
      .box(5.6, 5, 0.4, "#0b1420", 0, 13.6, 3.1)
      .box(4.4, 0.8, 0.5, "#4ade80", 0, 14.6, 3.2)
      .box(3, 0.6, 0.5, "#7dd3fc", 0, 12.8, 3.2)
      .box(2, 4, 1.6, DARK, 0, 7.4, 3.6)
      .bar([1, 6, 3.6], [5.4, 2.4, 4.6], 0.35, DARK)
      .bar([5.4, 2.4, 4.6], [5, 9, 2.8], 0.35, DARK)
      .box(1.4, 3, 1.6, c, 5, 9.6, 2.4);
  },
  drone(b, c) {
    b.box(4.4, 1.5, 3, c, 0, 4, 0).ball(1.6, 0.9, 1.3, WHT, 0, 4.9, 0).ball(0.8, 0.8, 0.8, GLASS, 1.8, 2.9, 0);
    for (const [x, z] of [
      [4, 4],
      [4, -4],
      [-4, 4],
      [-4, -4],
    ])
      b.bar([0, 4, 0], [x, 4.4, z], 0.28, DARK)
        .cyl(0.55, 0.55, 1.1, MET, x, 4.8, z)
        .box(4.4, 0.1, 0.45, "#c9d3de", x, 5.5, z, 0, x * z > 0 ? 0.6 : -0.6)
        .ring(2.4, 0.12, c, x, 5.4, z, Math.PI / 2);
    for (const z of [-1.5, 1.5])
      b.bar([-2, 1.4, z], [2, 1.4, z], 0.15, DARK)
        .bar([-1, 3.4, z * 0.8], [-1.2, 1.4, z], 0.13, DARK)
        .bar([1, 3.4, z * 0.8], [1.2, 1.4, z], 0.13, DARK);
  },
  robotarm(b, c) {
    b.cyl(2.6, 3, 1.4, DARK, 0, 0.7, 0)
      .cyl(1.8, 2, 1.6, c, 0, 2.1, 0)
      .ball(1.4, 1.4, 1.4, MET, 0, 3.6, 0)
      .bar([0, 3.6, 0], [-1.8, 8.6, 0], 0.8, c)
      .ball(1.1, 1.1, 1.1, MET, -1.8, 8.6, 0)
      .bar([-1.8, 8.6, 0], [3.6, 10, 0], 0.6, c)
      .ball(0.8, 0.8, 0.8, MET, 3.6, 10, 0)
      .bar([3.6, 10, 0], [4.6, 7.8, 0], 0.4, DARK)
      .box(1.8, 0.4, 1.4, DARK, 4.7, 7.5, 0)
      .box(0.3, 1.6, 0.8, MET, 4, 6.7, 0)
      .box(0.3, 1.6, 0.8, MET, 5.4, 6.7, 0)
      .box(1.2, 1.2, 1.2, "#38bdf8", 4.7, 5.7, 0);
  },
  rover(b, c) {
    for (const x of [-3.8, 0, 3.8]) for (const z of [-3, 3]) b.wheel(x, z, 1.35, 1.2);
    for (const z of [-2.3, 2.3])
      b.bar([-3.8, 1.4, z], [-1.6, 3, z], 0.22, MET).bar([-1.6, 3, z], [3.8, 1.4, z], 0.22, MET);
    b.box(7, 1.7, 4, c, 0, 3.8, 0)
      .box(5.6, 0.2, 3.6, "#1e3a8a", -0.6, 4.8, 0)
      .bar([2.6, 4.6, 0], [2.6, 8, 0], 0.25, MET)
      .box(1.2, 1.2, 2.2, WHT, 2.8, 8.4, 0)
      .cyl(0.35, 0.35, 0.3, GLASS, 3.5, 8.4, 0.5, 0, 0, Math.PI / 2)
      .cyl(0.35, 0.35, 0.3, GLASS, 3.5, 8.4, -0.5, 0, 0, Math.PI / 2)
      .bar([-3, 4.6, 1.4], [-3.4, 8.4, 1.4], 0.08, DARK);
  },
  solar(b, c) {
    b.box(4.6, 0.6, 4.6, DARK, 0, 0.3, 0)
      .bar([0, 0.6, 0], [0, 5.6, 0], 0.45, MET)
      .ball(0.8, 0.8, 0.8, c, 0, 5.7, 0)
      .box(10, 0.35, 7, WHT, 0, 7, 0.4, 0.6);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        b.box(
          2.2,
          0.2,
          2,
          "#1e40af",
          -3.6 + i * 2.4,
          7.18 - (j - 1) * 2.15 * Math.sin(0.6),
          0.52 + (j - 1) * 2.15 * Math.cos(0.6),
          0.6,
        );
  },
  laptop(b, c) {
    b.box(9, 0.45, 6, MET, 0, 0.3, 0)
      .box(8, 0.1, 3, DARK, 0, 0.58, -0.8)
      .box(2.6, 0.1, 1.5, "#8f9bab", 0, 0.58, 1.9)
      .box(9, 6, 0.35, DARK, 0, 3.5, -3.9, -0.24)
      .box(8.3, 5.2, 0.1, c, 0, 3.55, -3.68, -0.24)
      .box(4.6, 0.6, 0.1, WHT, -1.2, 4.8, -3.93, -0.24)
      .box(6.4, 0.4, 0.1, "#dbeafe", -0.3, 3.8, -3.68, -0.24)
      .box(5.4, 0.4, 0.1, "#dbeafe", -0.8, 2.9, -3.46, -0.24);
  },
  turbine(b, c) {
    b.box(9, 0.6, 5, DARK, 0, 0.3, 0)
      .cyl(3.4, 3.4, 2.4, c, -1, 4.2, 0, Math.PI / 2)
      .ring(3.4, 0.4, MET, -1, 4.2, 1.2)
      .cyl(1, 1, 3, WHT, -1, 4.2, 0, Math.PI / 2)
      .bar([-1, 7, 0], [4, 8.6, 0], 1, "#38bdf8")
      .box(3, 2.4, 2.8, WHT, 3.2, 1.8, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      b.box(2.2, 0.35, 1.4, MET, -1 + Math.cos(a) * 2, 4.2 + Math.sin(a) * 2, 1.1, 0.4, 0, a);
    }
  },
  printer(b, c) {
    b.box(9, 1, 8, DARK, 0, 0.5, 0);
    for (const x of [-4, 4]) b.box(0.8, 9, 0.8, c, x, 5.4, -1);
    b.box(9, 0.8, 0.9, c, 0, 9.8, -1)
      .box(8, 0.4, 0.5, MET, 0, 6.6, -1)
      .box(1.6, 1.8, 1.6, DARK, 0.8, 6.2, -0.2)
      .cyl(0.3, 0.1, 0.8, "#fbbf24", 0.8, 5, -0.2)
      .box(6.6, 0.3, 6.2, MET, 0, 1.7, 0)
      .cyl(1.7, 1.7, 1.4, c, 0.6, 2.6, 0)
      .cyl(1.1, 1.7, 1.4, "#f9a8d4", 0.6, 3.9, 0)
      .cyl(1.5, 1.5, 1, "#fbbf24", 0, 11.4, -1, Math.PI / 2);
  },
  bridge(b, c) {
    b.box(15, 0.5, 4, DARK, 0, 3, 0).box(2.4, 3, 4.6, MET, -7.4, 1.5, 0).box(2.4, 3, 4.6, MET, 7.4, 1.5, 0);
    for (const z of [-1.9, 1.9]) {
      b.bar([-5, 6.6, z], [5, 6.6, z], 0.25, c)
        .bar([-7.4, 3.2, z], [-5, 6.6, z], 0.25, c)
        .bar([7.4, 3.2, z], [5, 6.6, z], 0.25, c);
      for (let x = -5; x < 5; x += 2.5)
        b.bar([x, 3.2, z], [x + 1.25, 6.6, z], 0.16, c).bar([x + 1.25, 6.6, z], [x + 2.5, 3.2, z], 0.16, c);
    }
    for (const x of [-5, 0, 5]) b.bar([x, 6.6, -1.9], [x, 6.6, 1.9], 0.18, c);
  },
  board(b, c) {
    b.box(7.4, 0.8, 0.8, DARK, 0, 0.4, 0)
      .box(9, 6, 0.4, c, 0, 3.8, 0)
      .box(2.4, 2.4, 0.5, DARK, -0.6, 3.9, 0.35)
      .box(1.4, 1.4, 0.5, "#0b1420", 2.8, 5.2, 0.3)
      .cyl(1, 1, 0.8, WHT, -3.2, 5.2, 0.5, Math.PI / 2)
      .cyl(0.6, 0.6, 1, MET, 2.8, 2.4, 0.5, Math.PI / 2)
      .box(1.6, 0.9, 0.7, MET, -3.4, 1.6, 0.4)
      .bar([4, 6.4, 0], [4, 10, 0], 0.14, DARK)
      .ball(0.35, 0.35, 0.2, "#4ade80", 1.2, 6.2, 0.3)
      .ball(0.35, 0.35, 0.2, "#f87171", 0.2, 6.2, 0.3);
    for (let i = 0; i < 6; i++) b.box(0.2, 0.7, 0.3, "#fbbf24", -3.4 + i * 1.2, 1.1, 0.3);
  },
  vr(b, c) {
    b.cyl(2.2, 2.6, 0.6, DARK, 0, 0.3, 0)
      .bar([0, 0.5, -1], [0, 4.6, -1], 0.5, MET)
      .ball(2.2, 2.8, 2.4, "#d9e0e8", 0, 6.4, -1)
      .box(5.6, 2.8, 2.6, WHT, 0, 6.6, 1.4)
      .box(5, 2.2, 0.4, c, 0, 6.6, 2.8)
      .ring(2.6, 0.35, DARK, 0, 6.8, -0.8, Math.PI / 2);
  },
  plant(b, c) {
    b.cyl(2.8, 3.2, 2, DARK, 0, 1, 0).cyl(1.3, 1.3, 9, WHT, 0, 6, 0).cyl(1.6, 1.6, 0.5, c, 0, 10.6, 0);
    for (let l = 0; l < 4; l++)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + l * 0.78,
          x = Math.cos(a) * 1.9,
          z = Math.sin(a) * 1.9,
          y = 3.2 + l * 2;
        b.ball(1.1, 0.7, 1.1, l % 2 ? "#4ade80" : "#22c55e", x, y, z).ball(
          0.6,
          0.5,
          0.6,
          "#86efac",
          x * 1.2,
          y + 0.5,
          z * 1.2,
        );
      }
  },
  tank(b, c) {
    b.box(8, 0.6, 6, DARK, 0, 0.3, 0)
      .cyl(2, 2, 6.6, "#bae6fd", -1.6, 3.9, 0)
      .cyl(2.1, 2.1, 0.6, c, -1.6, 7.4, 0)
      .cyl(2.05, 2.05, 1.4, "#d6b36a", -1.6, 2.4, 0)
      .cyl(2.05, 2.05, 1, "#64748b", -1.6, 3.8, 0)
      .bar([0.4, 2, 0], [2.2, 2, 0], 0.25, MET)
      .cyl(1.1, 0.8, 2, "#7dd3fc", 2.6, 1.6, 0)
      .box(1.6, 1.6, 0.5, WHT, 2.8, 5.4, 0)
      .bar([2.8, 0.6, 0], [2.8, 4.8, 0], 0.15, MET);
  },
  phone(b, c) {
    b.box(4, 0.6, 3.2, MET, 0, 0.3, 0)
      .box(5, 9.6, 0.6, DARK, 0, 5.4, 0, -0.16)
      .box(4.5, 8.8, 0.1, c, 0, 5.4, 0.32, -0.16)
      .box(3.4, 2.2, 0.1, WHT, 0, 7.2, 0.08, -0.16)
      .box(3.4, 0.7, 0.1, "#dbeafe", 0, 5, 0.44, -0.16)
      .box(3.4, 0.7, 0.1, "#dbeafe", 0, 3.8, 0.64, -0.16);
  },
  cup(b, c) {
    b.cyl(3.6, 3.2, 0.5, WHT, 0, 0.3, 0)
      .cyl(2.6, 1.9, 4.6, WHT, 0, 2.9, 0)
      .cyl(2.62, 2.35, 1.6, c, 0, 3.2, 0)
      .cyl(2.3, 2.3, 0.2, "#c08552", 0, 5.2, 0)
      .ring(1.3, 0.32, WHT, 3, 3.2, 0);
    for (let i = 0; i < 3; i++) b.ball(0.3, 1, 0.3, "#ffffff", -0.8 + i * 0.8, 7 + (i % 2) * 0.7, 0);
  },
  books(b, c) {
    [
      [c, 0],
      ["#fbbf24", 0.25],
      ["#0ea5e9", -0.2],
      ["#f4f6f9", 0.12],
    ].forEach(([k, r], i) =>
      b.box(7, 1.2, 5, k, 0, 0.7 + i * 1.4, 0, 0, r).box(6.8, 0.9, 5.05, "#fffdf5", 0.15, 0.7 + i * 1.4, 0.1, 0, r),
    );
    b.box(1.2, 5.6, 4, "#ef4444", 2.2, 8.6, 0, 0, 0, 0.2);
  },
  tower(b, c) {
    b.box(6, 0.6, 6, DARK, 0, 0.3, 0);
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      b.bar([x * 2.2, 0.6, z * 2.2], [x * 0.4, 10, z * 0.4], 0.2, c);
    for (let i = 1; i < 4; i++) {
      const s = (2.2 - (1.8 * i) / 4) * 2;
      b.box(s, 0.2, s, MET, 0, 0.6 + i * 2.35, 0);
    }
    b.bar([0, 10, 0], [0, 12.6, 0], 0.16, DARK);
    for (const r of [1.4, 2.4]) b.ring(r, 0.14, "#38bdf8", 0, 12, 0);
  },
  card(b, c) {
    b.box(6, 0.5, 3, DARK, 0, 0.25, 0)
      .box(9, 5.6, 0.35, c, 0, 3.6, 0, -0.2)
      .box(9, 1, 0.1, DARK, 0, 5.2, -0.12, -0.2)
      .box(1.6, 1.2, 0.1, "#fbbf24", -2.8, 3.7, 0.2, -0.2)
      .box(4, 0.5, 0.1, WHT, -1.6, 2.2, 0.52, -0.2)
      .cyl(0.8, 0.8, 0.1, "#ffffff", 3, 2.3, 0.5, Math.PI / 2 - 0.2)
      .cyl(0.8, 0.8, 0.12, "#fde68a", 2, 2.3, 0.5, Math.PI / 2 - 0.2);
  },
  bag(b, c) {
    b.box(6.6, 8, 3.6, c, 0, 4.2, 0)
      .ball(3.3, 1.8, 1.8, c, 0, 8.2, 0)
      .box(5, 3.6, 1, DARK, 0, 3, 2)
      .box(5, 0.25, 0.2, "#fbbf24", 0, 4.6, 2.6)
      .ring(1, 0.2, DARK, 0, 10, 0)
      .box(5.4, 0.25, 0.2, "#fbbf24", 0, 7.4, 1.9);
    for (const x of [-1.8, 1.8]) b.bar([x, 8.4, -1.7], [x, 1.4, -2.2], 0.4, DARK);
  },
};
export const modelGeos: Record<string, THREE.BufferGeometry> = {};
let modelMat: THREE.Material | null = null;
export function modelMesh(d: StallData): THREE.Object3D {
  if (d.model === "can") {
    const m = new THREE.Mesh(canGeo(), canMat());
    m.scale.setScalar(d.display === "vehicle" ? 30 : 11);
    m.castShadow = true;
    return m;
  }
  if (!d.model || d.model === "mascot" || !MODELS[d.model]) return makeMascot(11);
  const k = d.model + d.color;
  if (!modelGeos[k]) {
    const b = Build();
    MODELS[d.model](b, d.color);
    modelGeos[k] = b.geo();
  }
  if (!modelMat)
    modelMat = glowMat3(
      new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555, side: THREE.DoubleSide }),
      ".25",
    );
  const m = new THREE.Mesh(modelGeos[k], modelMat);
  m.castShadow = true;
  return m;
}
// Renders one product to a transparent picture (posters, ads, directory, profile viewer).
export function shootProduct(d: StallData, ry: number, rx: number, w: number, h: number) {
  const Q = MASCOT;
  if (!Q.R) mascotShot("wave", 0, 1);
  if (!Q.R) return null;
  if (!Q.ps) {
    Q.ps = new THREE.Scene();
    Q.ps.add(new THREE.HemisphereLight(0xffffff, 0x9aa6b8, 0.75 * Math.PI));
    const a = new THREE.DirectionalLight(0xffffff, 0.7 * Math.PI);
    a.position.set(2, 3, 4);
    Q.ps.add(a);
    Q.pc = new THREE.PerspectiveCamera(28, 1, 0.1, 900);
    Q.pm = new Map();
  }
  let o = Q.pm.get(d.id);
  if (!o) {
    const m = modelMesh(d),
      g = new THREE.Group();
    if (m.userData.rig) poseMascot(m, "wave", 0.2);
    const bx = new THREE.Box3().setFromObject(m),
      c = bx.getCenter(new THREE.Vector3());
    m.position.sub(c);
    g.add(m);
    o = { g, r: bx.getSize(new THREE.Vector3()).length() / 2 };
    Q.pm.set(d.id, o);
  }
  const sz = Q.R.getSize(new THREE.Vector2());
  w = Math.min(w, sz.x);
  h = Math.min(h, sz.y);
  o.g.rotation.y = ry;
  Q.ps.add(o.g);
  const dist = (o.r * 0.9) / Math.sin((14 * Math.PI) / 180);
  Q.pc.aspect = w / h;
  Q.pc.position.set(0, Math.sin(rx) * dist, Math.cos(rx) * dist);
  Q.pc.lookAt(0, 0, 0);
  Q.pc.updateProjectionMatrix();
  Q.R.setViewport(0, 0, w, h);
  Q.R.render(Q.ps, Q.pc);
  Q.R.setViewport(0, 0, sz.x, sz.y);
  Q.ps.remove(o.g);
  return { im: Q.R.domElement, sx: 0, sy: sz.y - h, w, h };
}
export const pics = new Map<string, HTMLCanvasElement>();
export function productPic(d: StallData): HTMLCanvasElement | null {
  // cached 480x360 still
  if (pics.has(d.id)) return pics.get(d.id)!;
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 360;
  const s = shootProduct(d, -0.6, 0.24, 480, 360);
  if (!s) {
    return null;
  }
  c.getContext("2d")!.drawImage(s.im, s.sx, s.sy, s.w, s.h, 0, 0, 480, 360);
  pics.set(d.id, c);
  return c;
}
