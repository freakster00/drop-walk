import { ui } from "@/lib/ui-store";
import type { Stall } from "./types";

/** Screen size and device class. */
export const view = { W: innerWidth, H: innerHeight, DPR: 1, coarse: matchMedia("(pointer:coarse)").matches };

/** Mutable state shared by the engine modules. */
export const rt = {
  fp: false,
  started: false,
  /** The Robo Wars stadium draws and updates itself while the visitor is inside. */
  zone: "expo" as "expo" | "arena",
  /** The doors between zones are closed, so nothing needs drawing. */
  shut: false,
  openStall: null as Stall | null,
  visitGoal: null as Stall | null,
  nearNow: null as Stall | null,
  marker: null as { x: number; y: number; t: number } | null,
  catching: null as any,
  /** Goes up whenever a new stretch of the route is explored. */
  binsVer: 0,
};

/** The 2D canvas: the map, and the overlay on top of the 3D view. */
export const cv = document.createElement("canvas");
cv.id = "cv";
export const ctx = cv.getContext("2d")!;

export function resizeView() {
  view.DPR = Math.min(2, devicePixelRatio || 1);
  view.W = innerWidth;
  view.H = innerHeight;
  cv.width = view.W * view.DPR;
  cv.height = view.H * view.DPR;
}
resizeView();

export const uiOpen = () => {
  const s = ui.get();
  return !!s.stall || s.panel === "directory" || s.panel === "board";
};

/** Awaiting the returned function hands the thread back to the browser once ~10ms of work has piled up. */
export function slicer(budget = 10) {
  let t = performance.now();
  return async () => {
    if (performance.now() - t < budget) return;
    await new Promise((r) => setTimeout(r));
    t = performance.now();
  };
}
