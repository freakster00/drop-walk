import type * as THREE from "three";
import type { SponsorAd, StallData } from "@/data/types";

export type Pt = [number, number];
export type MapNode = { x: number; y: number; adj: number[] };
/** A walkable stretch between two nodes. `bins` marks which parts were explored. */
export type Seg = { a: number; b: number; dx: number; dy: number; len: number; bins: Uint8Array };
export type Goal = { node: number } | { s: number; t: number };

export type Stall = {
  d: StallData;
  /** Width and depth on the ground, centre, nearest path point, path direction and facing. */
  w: number;
  dp: number;
  i: number;
  x: number;
  y: number;
  px: number;
  py: number;
  tx: number;
  ty: number;
  rot: number;
  dist: number;
  g?: any;
  fm?: any;
  m?: any;
  my?: number;
  badge?: any;
  tex?: THREE.CanvasTexture | null;
};
export type Gantry = { x: number; y: number; rot: number; ch: number; welcome?: boolean; live?: boolean };
export type Board = { x: number; y: number; rot: number; ch: number; live?: boolean; welcome?: boolean };
export type Ad = SponsorAd & { text?: string; icon?: string; color?: string; stall?: Stall | null };
export type Critter = {
  sp: number;
  x: number;
  y: number;
  hx: number;
  hy: number;
  born: number;
  ph: number;
  face: number;
  key: number;
  /** The stall it stands at, the way that stall faces, and what it is doing until when. */
  stall?: number;
  rot?: number;
  act?: string;
  until?: number;
};
