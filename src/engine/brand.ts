import * as THREE from "three";
import type { SponsorAd } from "@/data/types";
import { atMost } from "@/lib/color";
import { brandNow } from "@/lib/theme";
import { F, fitText } from "./draw";
import { glowMat3 } from "./materials";
import { dressBear } from "./mascot";
import { pics } from "./models";
import { matAt, makePool } from "./pools";
import { stalls, gantries, EV } from "./layout";
import { inBuilding, nearestOnRoute, totems } from "./world";

/* Sponsor branding: shared texture atlas, ads, and the giant cans or logo pylons. */
const pack = brandNow(),
  C = pack?.colors ?? { navy: "#1e1b4b", red: "#ff5a3c", yellow: "#ffc21a" },
  darkPaper = pack?.paper === "dark";
type Pic = HTMLImageElement | HTMLCanvasElement;
export const BR = {
  on: !!pack,
  ver: 0,
  seen: -1,
  /** Red Bull only: cans on show. */
  cans: !!pack?.cans,
  im: {} as Record<string, Pic>,
  C,
  /** What the logo sits on, the text colour for it, and a stripe colour that shows up on it. */
  paper: darkPaper ? C.navy : "#ffffff",
  ink: darkPaper ? "#ffffff" : C.navy,
  edge: darkPaper ? C.red : C.navy,
  /** The main colour, dark enough for white text. */
  bar: atMost(C.red, 0.3),
  ads: (pack?.ads ?? []) as SponsorAd[],
  cg: null as THREE.BufferGeometry | null,
  cm: null as THREE.Material | null,
  cc: null as unknown as CanvasRenderingContext2D,
  ct: null as unknown as THREE.CanvasTexture,
  ag: null as unknown as CanvasRenderingContext2D,
  at: null as THREE.CanvasTexture | null,
};
const asked = new Set<string>();
/** The pictures the stalls themselves need. */
const FIRST = pack?.cans ? ["logo", "mark", "can"] : ["logo"];
const got = (k: string, i: Pic) => {
  BR.im[k] = i;
  BR.ver++;
  if (k === "logo") dressBear(i);
};
/** The brand name in place of a logo that is missing or does not load. */
function writeLogo() {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 260;
  const g = c.getContext("2d")!;
  g.fillStyle = darkPaper ? "#ffffff" : BR.bar;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, pack!.name, 450, 142, 860, 220);
  got("logo", c);
}
/** Downloads sponsor pictures: the stall branding first, everything the ad screens need once inside. */
export function loadBrand(all: boolean) {
  if (pack && !pack.images.logo && !BR.im.logo) writeLogo();
  for (const [k, src] of Object.entries(pack?.images ?? {})) {
    if (asked.has(k) || (!all && !FIRST.includes(k))) continue;
    asked.add(k);
    const i = new Image();
    i.decoding = "async";
    i.onload = () => got(k, i);
    if (k === "logo") i.onerror = writeLogo;
    i.src = src;
  }
}
// read when drawing: draw.ts and this file import each other
const brandFont = () => (pack?.cans ? `"Bull VAR Text","Helvetica Neue",Arial,sans-serif` : F);
// draws a picture inside a box without stretching it
export function fitIm(g, k, x, y, w, h) {
  const i = BR.im[k] ?? (k === "mark" ? BR.im.logo : undefined);
  if (!i) return;
  const r = Math.min(w / i.width, h / i.height),
    a = i.width * r,
    b = i.height * r;
  g.drawImage(i, x + (w - a) / 2, y + (h - b) / 2, a, b);
}
export function slant(g, x, y, w, h, a, b) {
  g.fillStyle = a;
  g.fillRect(x, y, w, h);
  g.fillStyle = b;
  g.beginPath();
  g.moveTo(x + w * 0.62, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + h);
  g.lineTo(x + w * 0.38, y + h);
  g.fill();
}
export function drawBrandAtlas(g) {
  const N = BR.edge,
    W = BR.C.navy,
    R = BR.C.red,
    SV = "#dfe5ec";
  g.clearRect(0, 0, 1024, 1024);
  g.fillStyle = BR.paper;
  g.fillRect(0, 0, 1024, 192);
  g.fillStyle = N;
  g.fillRect(0, 0, 1024, 14);
  g.fillRect(0, 178, 1024, 14);
  fitIm(g, "logo", 60, 30, 904, 132);
  slant(g, 0, 192, 512, 374, W, SV);
  g.fillStyle = BR.paper;
  g.fillRect(0, 310, 512, 138);
  g.fillStyle = R;
  g.fillRect(0, 302, 512, 8);
  g.fillRect(0, 448, 512, 8);
  fitIm(g, "logo", 30, 325, 452, 108);
  g.fillStyle = BR.paper;
  g.fillRect(512, 192, 512, 192);
  g.fillStyle = N;
  g.fillRect(512, 192, 512, 26);
  g.fillRect(512, 358, 512, 26);
  fitIm(g, "logo", 540, 228, 456, 120);
  g.fillStyle = BR.paper;
  g.fillRect(512, 384, 512, 300);
  g.fillStyle = N;
  g.fillRect(512, 384, 512, 24);
  g.fillRect(512, 660, 512, 24);
  fitIm(g, "mark", 540, 418, 456, 232);
  slant(g, 512, 684, 160, 340, W, SV);
  if (BR.cans) fitIm(g, "can", 524, 706, 136, 296);
  else {
    g.fillStyle = BR.paper;
    g.fillRect(512, 780, 160, 130);
    fitIm(g, "logo", 522, 790, 140, 110);
  }
  // welcome arch
  g.fillStyle = BR.paper;
  g.fillRect(0, 566, 512, 128);
  fitIm(g, "logo", 20, 576, 472, 64);
  g.fillStyle = BR.ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, "Welcome to " + EV.name, 256, 668, 470, 32);
}
export function drawBrandAd(g, ad, x, y, w, h, t) {
  const N = BR.C.navy,
    k = (t % 6) / 6;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = N;
  g.fillRect(x, y, w, h);
  if (ad.img && BR.im[ad.img]) {
    const z = 1.02 + k * 0.07;
    g.drawImage(BR.im[ad.img], x - (w * (z - 1)) / 2, y - (h * (z - 1)) / 2, w * z, h * z);
    const q = ad.right
      ? g.createLinearGradient(x + w, 0, x + w * 0.35, 0)
      : g.createLinearGradient(x, 0, x + w * 0.75, 0);
    q.addColorStop(0, "rgba(0,22,43,.88)");
    q.addColorStop(1, "rgba(0,22,43,0)");
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
  } else if (ad.cans) {
    slant(g, x + w * 0.3, y, w * 0.7, h, N, "#dfe5ec");
    g.fillStyle = N;
    g.fillRect(x, y, w * 0.31, h);
    const n = ad.cans.length;
    ad.cans.forEach((c, i) =>
      fitIm(
        g,
        c,
        x + w * (n > 1 ? 0.5 + i * 0.155 : 0.6),
        y + h * 0.07 + Math.sin(t * 2 + i) * h * 0.012,
        w * (n > 1 ? 0.17 : 0.3),
        h * 0.86,
      ),
    );
  }
  if (ad.logo) {
    slant(g, x + w * 0.3, y, w * 0.7, h, N, BR.C.red);
    g.fillStyle = N;
    g.fillRect(x, y, w * 0.31, h);
    g.fillStyle = BR.paper;
    g.beginPath();
    g.roundRect(x + w * 0.52, y + h * 0.2, w * 0.43, h * 0.6, h * 0.05);
    g.fill();
    fitIm(g, "logo", x + w * 0.55, y + h * 0.25 + Math.sin(t * 2) * h * 0.012, w * 0.37, h * 0.5);
  }
  g.fillStyle = "#fff";
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  const f = h * (ad.title.length > 30 ? 0.105 : 0.135),
    tx = x + w * (ad.right ? 0.55 : 0.05);
  g.font = "700 " + f + "px " + brandFont();
  let ln = "",
    ly = y + h * 0.27;
  for (const q of ad.title.split(" ")) {
    if (ln && g.measureText(ln + q).width > w * 0.44) {
      g.fillText(ln, tx, ly);
      ln = "";
      ly += f * 1.08;
    }
    ln += q + " ";
  }
  g.fillText(ln, tx, ly);
  if (ad.logo) {
    g.fillStyle = BR.C.yellow;
    g.fillRect(tx, y + h * 0.84, w * 0.16, h * 0.03);
    g.restore();
    return;
  }
  g.fillStyle = BR.paper;
  g.beginPath();
  g.roundRect(tx, y + h * 0.79, w * 0.36, h * 0.145, h * 0.02);
  g.fill();
  fitIm(g, "logo", tx + w * 0.015, y + h * 0.8, w * 0.33, h * 0.125);
  g.restore();
}
// a can with the real pack photo wrapped on both sides
export function canGeo() {
  if (BR.cg) return BR.cg;
  const pts = [
      [0, 0],
      [0.8, 0],
      [0.86, 0.02],
      [1, 0.07],
      [1, 0.93],
      [0.88, 0.975],
      [0.86, 1],
      [0, 1],
    ].map((p) => new THREE.Vector2(p[0] * 0.198, p[1])),
    g = new THREE.LatheGeometry(pts, 28),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    uv.setXY(i, 0.5 + (((z >= 0 ? 1 : -1) * x) / 0.198) * 0.47, 0.012 + p.getY(i) * 0.976);
  }
  return (BR.cg = g);
}
export function canMat() {
  if (BR.cm) return BR.cm;
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 1011;
  BR.cc = c.getContext("2d")!;
  BR.cc.fillStyle = "#1d2f7a";
  BR.cc.fillRect(0, 0, 400, 1011);
  BR.ct = new THREE.CanvasTexture(c);
  return (BR.cm = glowMat3(
    new THREE.MeshPhongMaterial({ map: BR.ct, shininess: 80, specular: 0x444444, side: THREE.DoubleSide }),
    ".35",
  ));
}
let canDone = false,
  atlasDone = false;
export function refreshBrand() {
  if (BR.seen === BR.ver) return;
  BR.seen = BR.ver;
  if (BR.cans) canMat();
  if (BR.im.can && !canDone) {
    canDone = true;
    BR.cc.fillStyle = "#c9d1db";
    BR.cc.fillRect(0, 0, 400, 1011);
    BR.cc.drawImage(BR.im.can, 0, 0, 400, 1011);
    BR.ct.needsUpdate = true;
    pics.delete("red-bull");
    for (const s of stalls)
      if (s.d.model === "can" && s.tex) {
        s.tex.dispose();
        s.tex = null;
      }
  }
  if (BR.at && FIRST.every((k) => BR.im[k]) && !atlasDone) {
    atlasDone = true;
    drawBrandAtlas(BR.ag);
    BR.at.needsUpdate = true;
    if (pylon) drawPylon();
  }
}
// a standing sign with the logo, where Red Bull has giant cans
let pylon: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture } | null = null;
function drawPylon() {
  const { g, t } = pylon!;
  slant(g, 0, 0, 320, 768, BR.C.navy, BR.C.red);
  g.fillStyle = BR.C.yellow;
  g.fillRect(0, 0, 320, 14);
  g.fillStyle = BR.paper;
  g.fillRect(0, 120, 320, 220);
  fitIm(g, "logo", 22, 140, 276, 180);
  g.fillStyle = BR.C.navy;
  g.fillRect(0, 740, 320, 28);
  t.needsUpdate = true;
}
function pylonGeo() {
  const g = new THREE.BoxGeometry(0.42, 1, 0.12).translate(0, 0.5, 0),
    uv = g.attributes.uv;
  // the four thin sides take one flat colour
  for (let i = 0; i < 16; i++) uv.setXY(i, 0.5, 0.01);
  return g;
}
function pylonMat() {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 768;
  pylon = { g: c.getContext("2d")!, t: new THREE.CanvasTexture(c) };
  pylon.t.anisotropy = 4;
  drawPylon();
  return new THREE.MeshBasicMaterial({ map: pylon.t });
}
export function brandCans(scene, coarse) {
  // counters, podium corners and giant cans in the gaps beside the arches
  const l: any[] = [],
    tiny: any[] = [],
    put = (s, x, y, z, h) => {
      const c = Math.cos(s.rot),
        n = Math.sin(s.rot),
        X = s.x + x * c + z * n,
        Y = s.y - x * n + z * c;
      (h < 6 ? tiny : l).push({ x: X, y: Y, mx: matAt(X, y, Y, s.rot, h) });
    };
  for (const s of stalls) {
    if (s.d.display === "vehicle") {
      for (const x of [-29, 29]) put(s, x, 1, -12, 15);
    } else {
      put(s, -15.5, 10.6, 7.5, 4.2);
      put(s, -13.2, 10.6, 6.6, 4.2);
    }
  }
  const inside = (x, y) =>
    stalls.some((s) => {
      const dx = x - s.x,
        dy = y - s.y,
        c = Math.cos(s.rot),
        n = Math.sin(s.rot);
      return Math.abs(dx * c - dy * n) < s.w / 2 + 7.5 && Math.abs(dx * n + dy * c) < s.dp / 2 + 7.5;
    });
  for (const o of gantries)
    for (const k of [-1, 1]) {
      const x = o.x + Math.cos(o.rot) * k * 47,
        y = o.y - Math.sin(o.rot) * k * 47;
      if (
        !inside(x, y) &&
        !inBuilding(x, y) &&
        nearestOnRoute(x, y).d > 30 &&
        !totems.some((q) => Math.hypot(q.x - x, q.y - y) < 20)
      ) {
        l.push({ x, y, mx: matAt(x, 0, y, o.rot + Math.PI, 38) });
      }
    }
  const geo = BR.cans ? canGeo() : pylonGeo(),
    mat = BR.cans ? canMat() : pylonMat();
  makePool(scene, geo, mat, l, coarse ? 620 : 900, !coarse);
  makePool(scene, geo, mat, tiny, 190);
}
