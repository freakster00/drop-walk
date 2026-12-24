import type { StallData } from "@/data/types";
import { BR, drawBrandAd } from "./brand";
import { KIND, kindOf } from "./layout";
import { productPic } from "./models";
import { P } from "./player";
import type { Ad } from "./types";

/* 2D canvas drawing shared by the map, signs and screens. */
type G2 = CanvasRenderingContext2D;
/** The page font, whatever name next/font gave it. Canvas text cannot use CSS variables. */
export const F = getComputedStyle(document.body).fontFamily || "sans-serif";
export const canvas = (w: number, h: number): [HTMLCanvasElement, G2] => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
};
export const mix = (a: string, b: string, k: number) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a),
    y = p(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
export function fitText(g: G2, txt: unknown, x: number, y: number, maxW: number, size: number, weight = 700) {
  const s = String(txt || "");
  do {
    g.font = weight + " " + size + "px " + F;
    size -= 2;
  } while (size > 13 && g.measureText(s).width > maxW);
  g.fillText(s, x, y);
}
export const grad = (g, x, y, w, h, col) => {
  const q = g.createLinearGradient(x, y, x + w, y + h);
  q.addColorStop(0, mix(col, "#ffffff", 0.12));
  q.addColorStop(1, mix(col, "#000814", 0.55));
  g.fillStyle = q;
  g.fillRect(x, y, w, h);
};
export function drawAd(g: G2, ad: Ad, x, y, w, h, t) {
  if (!ad.text && ad.title && (ad.img || ad.cans || ad.logo)) {
    drawBrandAd(g, ad, x, y, w, h, t);
    return;
  }
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  grad(g, x, y, w, h, ad.color!);
  g.fillStyle = "rgba(255,255,255,.07)";
  for (let i = -1; i < 6; i++) {
    const q = x + (((i * w) / 4 + t * 26) % (w * 1.5)) - w * 0.2;
    g.beginPath();
    g.moveTo(q, y);
    g.lineTo(q + w * 0.09, y);
    g.lineTo(q - w * 0.06, y + h);
    g.lineTo(q - w * 0.15, y + h);
    g.fill();
  }
  const pic = ad.stall && productPic(ad.stall.d),
    bob = Math.sin(t * 2) * h * 0.012;
  if (pic) g.drawImage(pic, x + w * 0.47, y + h * 0.14 + bob, w * 0.54, w * 0.405);
  else {
    g.font = h * 0.42 + "px " + F;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ad.icon || "", x + w * 0.79, y + h * 0.5 + bob);
  }
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#fff";
  fitText(g, ad.title, x + w * 0.05, y + h * 0.42, w * 0.5, h * 0.2);
  g.fillStyle = "rgba(255,255,255,.88)";
  g.font = "500 " + h * 0.088 + "px " + F;
  const words = String(ad.text || "").split(" ");
  let ln = "",
    ly = y + h * 0.57;
  for (const q of words) {
    if (g.measureText(ln + q).width > w * 0.44) {
      g.fillText(ln, x + w * 0.05, ly);
      ln = "";
      ly += h * 0.11;
    }
    ln += q + " ";
  }
  g.fillText(ln, x + w * 0.05, ly);
  if (ad.stall) {
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(x + w * 0.05, y + h * 0.8, w * 0.25, h * 0.12, h * 0.06);
    g.fill();
    g.fillStyle = mix(ad.color!, "#000814", 0.4);
    g.font = "700 " + h * 0.066 + "px " + F;
    g.fillText("Tap to visit", x + w * 0.075, y + h * 0.882);
  }
  g.restore();
}
// One 512x512 picture per stall: name board (top), poster (middle), counter + side sign (bottom).
export function drawStallFace(d: StallData) {
  const [c, g] = canvas(512, 512),
    col = d.color;
  grad(g, 0, 0, 512, 96, col);
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = "46px " + F;
  g.fillText(d.icon || "", 18, 50);
  fitText(g, d.name, 86, 50, 410, 50);
  const q = g.createLinearGradient(0, 96, 0, 400);
  q.addColorStop(0, mix(col, "#ffffff", 0.9));
  q.addColorStop(1, mix(col, "#ffffff", 0.62));
  g.fillStyle = q;
  g.fillRect(0, 96, 512, 304);
  g.fillStyle = mix(col, "#ffffff", 0.45);
  g.beginPath();
  g.arc(376, 250, 112, 0, 7);
  g.fill();
  const pic = productPic(d);
  if (pic) g.drawImage(pic, 236, 140, 280, 210);
  else {
    g.font = "120px " + F;
    g.fillText(d.icon || "", 300, 250);
  }
  g.fillStyle = mix(col, "#000814", 0.6);
  g.font = "700 17px " + F;
  g.fillText(KIND[kindOf(d)].toUpperCase(), 24, 130);
  fitText(g, d.name, 24, 174, 260, 46);
  g.font = "500 25px " + F;
  let ln = "",
    y = 222;
  for (const w of String(d.tagline || "").split(" ")) {
    if (g.measureText(ln + w).width > 216 && ln) {
      g.fillText(ln, 24, y);
      ln = "";
      y += 31;
    }
    ln += w + " ";
  }
  g.fillText(ln, 24, y);
  g.fillStyle = mix(col, "#334155", 0.7);
  fitText(g, d.by || "", 24, 370, 440, 21, 500);
  grad(g, 0, 400, 320, 112, col);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  fitText(g, d.free ? "Your stall here" : "Tap to explore", 160, 456, 270, 34);
  g.fillStyle = "#fff";
  g.fillRect(320, 400, 192, 112);
  g.fillStyle = col;
  g.fillRect(320, 400, 192, 12);
  g.fillRect(320, 500, 192, 12);
  g.font = "40px " + F;
  g.fillText(d.icon || "", 416, 440);
  g.fillStyle = mix(col, "#000814", 0.6);
  fitText(g, d.name, 416, 480, 176, 27);
  return c;
}
export function poly(c, p) {
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
  c.closePath();
}
export function line(c, p) {
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
}
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  r = Math.round(r * f);
  g = Math.round(g * f);
  b = Math.round(b * f);
  return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
}
export function drawAvatar(c, x, y, s, t) {
  const walk = P.moving ? Math.sin(P.phase) : 0,
    bob = P.moving ? Math.abs(Math.sin(P.phase)) * 2.2 : Math.sin(t * 2) * 0.8;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "rgba(0,0,0,.25)";
  c.beginPath();
  c.ellipse(0, 0, 15, 6, 0, 0, 7);
  c.fill();
  const back = P.fy < 0;
  c.scale(P.face, 1);
  c.lineCap = "round";
  c.lineWidth = 6.5;
  c.strokeStyle = "#27405f";
  c.beginPath();
  c.moveTo(-4, -14);
  c.lineTo(-4 - walk * 5, -2);
  c.moveTo(4, -14);
  c.lineTo(4 + walk * 5, -2);
  c.stroke();
  c.fillStyle = "#fff";
  c.beginPath();
  c.ellipse(-4 - walk * 5, -1, 4.5, 3, 0, 0, 7);
  c.ellipse(4 + walk * 5, -1, 4.5, 3, 0, 0, 7);
  c.fill();
  c.translate(0, -bob);
  if (!back) {
    c.fillStyle = "#f59e0b";
    c.beginPath();
    c.roundRect(-12, -34, 8, 16, 3);
    c.fill();
  }
  c.fillStyle = "#3b82f6";
  c.beginPath();
  c.roundRect(-10, -36, 20, 24, 8);
  c.fill();
  c.fillStyle = "#2563eb";
  c.fillRect(-10, -20, 20, 4);
  if (back) {
    c.fillStyle = "#f59e0b";
    c.beginPath();
    c.roundRect(-8, -34, 16, 17, 4);
    c.fill();
    c.fillStyle = "#d97706";
    c.fillRect(-8, -27, 16, 3);
  }
  c.strokeStyle = "#3b82f6";
  c.lineWidth = 5.5;
  c.beginPath();
  c.moveTo(-9, -31);
  c.lineTo(-12 + walk * 6, -20);
  c.moveTo(9, -31);
  c.lineTo(12 - walk * 6, -20);
  c.stroke();
  c.fillStyle = "#ffd2ad";
  c.beginPath();
  c.arc(-12 + walk * 6, -19, 3, 0, 7);
  c.arc(12 - walk * 6, -19, 3, 0, 7);
  c.fill();
  c.fillStyle = "#ffd2ad";
  c.beginPath();
  c.arc(0, -46, 12, 0, 7);
  c.fill();
  c.fillStyle = "#4a2c1a";
  c.beginPath();
  c.arc(0, -48, 12.2, Math.PI * 0.95, Math.PI * 2.05);
  c.fill();
  if (!back) {
    c.fillStyle = "#1b2a3a";
    c.beginPath();
    c.ellipse(4, -45, 1.9, 2.6, 0, 0, 7);
    c.ellipse(-3, -45, 1.9, 2.6, 0, 0, 7);
    c.fill();
    c.fillStyle = "rgba(255,120,120,.5)";
    c.beginPath();
    c.arc(8, -41, 2.4, 0, 7);
    c.fill();
    c.strokeStyle = "#8a4b2a";
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(2, -41, 3, 0.2, Math.PI - 0.2);
    c.stroke();
  }
  c.fillStyle = "#ef4444";
  c.beginPath();
  c.arc(0, -50, 12.5, Math.PI, 0);
  c.fill();
  c.fillRect(-12.5, -51, 25, 3);
  if (!back) {
    c.fillStyle = "#dc2626";
    c.beginPath();
    c.ellipse(8, -50, 10, 3.2, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(0, -58, 3, 0, 7);
  c.fill();
  c.restore();
}
export function drawBall(c, x, y, r, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, "#9ff0ff");
  g.addColorStop(1, "#1aa0d8");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  c.strokeStyle = "#ffc21a";
  c.lineWidth = r * 0.22;
  c.beginPath();
  c.ellipse(0, 0, r * 0.98, r * 0.38, -0.5, 0, 7);
  c.stroke();
  c.strokeStyle = "#0b5f86";
  c.lineWidth = r * 0.09;
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.stroke();
  c.fillStyle = "#fff";
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5,
      rr = k % 2 ? r * 0.16 : r * 0.38;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.fillStyle = "rgba(255,255,255,.5)";
  c.beginPath();
  c.arc(-r * 0.4, -r * 0.45, r * 0.18, 0, 7);
  c.fill();
  c.restore();
}
export function drawTotem(c, o, s, t) {
  const ready = o.cool <= 0,
    col = ready ? "#2fb8ff" : "#b07cff",
    dark = ready ? "#1477c9" : "#7446c9";
  c.save();
  c.translate(o.x, o.y);
  c.scale(s, s);
  c.fillStyle = "rgba(0,0,0,.25)";
  c.beginPath();
  c.ellipse(0, 0, 14, 5, 0, 0, 7);
  c.fill();
  c.fillStyle = "#e7eef6";
  c.fillRect(-3, -40, 6, 40);
  c.fillStyle = "#b9c7d6";
  c.fillRect(1, -40, 2, 40);
  const fl = Math.sin(t * 2 + o.ph) * 3;
  c.translate(0, -54 + fl);
  if (ready) {
    c.fillStyle = "rgba(47,184,255,.25)";
    c.beginPath();
    c.arc(0, 0, 22 + Math.sin(t * 3) * 3, 0, 7);
    c.fill();
  }
  c.rotate(t * 1.2 + o.ph);
  c.fillStyle = col;
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, -15);
  c.lineTo(13, 0);
  c.lineTo(0, 15);
  c.lineTo(-13, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(0, -15);
  c.lineTo(13, 0);
  c.lineTo(0, 0);
  c.closePath();
  c.fill();
  c.restore();
}
export function drawTree(c, o, t, night) {
  const sw = Math.sin(t * 1.4 + o.ph) * 1.6,
    r = o.r;
  c.fillStyle = "rgba(20,60,30,.22)";
  c.beginPath();
  c.ellipse(o.x + r * 0.35, o.y + 2, r * 0.95, r * 0.42, 0, 0, 7);
  c.fill();
  c.fillStyle = "#8a5a33";
  c.fillRect(o.x - 3, o.y - r * 0.7, 6, r * 0.7);
  const g = [
    ["#43b35a", "#2e8b45", "#7ad88a"],
    ["#4fbf62", "#368f4a", "#8be39a"],
    ["#3aa556", "#2a7d40", "#6fcf84"],
  ][o.tone];
  c.fillStyle = g[1];
  c.beginPath();
  c.arc(o.x + sw, o.y - r * 1.05, r, 0, 7);
  c.fill();
  c.fillStyle = g[0];
  c.beginPath();
  c.arc(o.x + sw - r * 0.12, o.y - r * 1.15, r * 0.85, 0, 7);
  c.fill();
  c.fillStyle = g[2];
  c.beginPath();
  c.arc(o.x + sw - r * 0.35, o.y - r * 1.42, r * 0.32, 0, 7);
  c.fill();
}
export function drawBuilding(c, b) {
  const h = b.h,
    p = b.p,
    [roof, wall] = b.c;
  c.fillStyle = "rgba(20,40,30,.18)";
  poly(
    c,
    p.map(([x, y]) => [x + h * 0.35, y + h * 0.15]),
  );
  c.fill();
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      q = p[(i + 1) % p.length];
    const nx = q[1] - a[1]; // facing down when edge goes right->left... use normal y
    const ny = -(q[0] - a[0]);
    if (ny <= 0 && nx <= 0) continue;
    const f = 0.78 + (0.2 * Math.max(0, nx)) / Math.hypot(nx, ny);
    c.fillStyle = shade(wall.length === 7 ? wall : "#cccccc", f);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(q[0], q[1]);
    c.lineTo(q[0], q[1] - h);
    c.lineTo(a[0], a[1] - h);
    c.closePath();
    c.fill();
  }
  const rp = p.map(([x, y]) => [x, y - h]);
  c.fillStyle = roof;
  poly(c, rp);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.85)";
  c.lineWidth = 2.2;
  c.stroke();
}
