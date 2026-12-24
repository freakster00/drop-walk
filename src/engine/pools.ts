import * as THREE from "three";
import { stallsOn } from "@/lib/theme";
import { P } from "./player";

/* Repeated pieces (stall frames, brand panels, cans) are drawn in one go, and only those near the visitor. */
type Item = { x: number; y: number; mx: THREE.Matrix4; stall?: any };
export type Pool = { m: THREE.InstancedMesh; items: Item[]; R: number; on: Item[]; px: number; py: number };
export const POOLS: Pool[] = [];
export function makePool(
  scene: THREE.Scene,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  items: Item[],
  R: number,
  shadow?: boolean,
): Pool | null {
  if (!items.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, items.length),
    q: Pool = { m, items, R, on: [], px: 1e9, py: 1e9 };
  m.count = 0;
  m.frustumCulled = false;
  m.castShadow = !!shadow;
  m.receiveShadow = !!shadow;
  m.userData.pool = q;
  scene.add(m);
  POOLS.push(q);
  return q;
}
export function framePools() {
  for (const q of POOLS) {
    if (Math.hypot(q.px - P.x, q.py - P.y) < 40) continue;
    q.px = P.x;
    q.py = P.y;
    // stall frames go with their stalls when /admin hides them
    const stalls = stallsOn();
    q.on = q.items.filter((i) => (stalls || !i.stall) && Math.hypot(i.x - P.x, i.y - P.y) < q.R);
    q.on.forEach((i, k) => q.m.setMatrixAt(k, i.mx));
    q.m.count = q.on.length;
    q.m.instanceMatrix.needsUpdate = true;
    q.m.boundingSphere = null; /* three caches this for raycasts */
  }
}
export const matAt = (x, y, z, r, s) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)),
    new THREE.Vector3(s, s, s),
  );
