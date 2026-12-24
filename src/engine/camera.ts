import { P } from "./player";
import { view } from "./state";

/** Map camera. */
export const cam = { x: P.x, y: P.y, z: Math.min(view.W, view.H) < 700 ? 0.62 : 0.85, follow: true };
export const w2s = (x: number, y: number) => [(x - cam.x) * cam.z + view.W / 2, (y - cam.y) * cam.z + view.H / 2];
export const s2w = (x: number, y: number) => [(x - view.W / 2) / cam.z + cam.x, (y - view.H / 2) / cam.z + cam.y];
export const spriteScale = () => Math.max(0.75, Math.min(1.35, cam.z / 0.8)) / cam.z;
export const zoomTo = (z: number) => {
  cam.z = Math.max(0.18, Math.min(3, z));
};
