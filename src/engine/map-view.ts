import { stallsOn } from "@/lib/theme";
import { BR } from "./brand";
import { cam, spriteScale, w2s } from "./camera";
import { crits } from "./critters";
import { drawAvatar, drawBuilding, drawTotem, drawTree, F, line, mix, poly } from "./draw";
import { FP } from "./first-person";
import { boards, gantries, realStalls, stalls, VISITED } from "./layout";
import { drawMascot } from "./mascot";
import { floaters, parts } from "./particles";
import { P } from "./player";
import { G } from "./save";
import { ctx, rt, view } from "./state";
import type { Stall } from "./types";
import { ARENA, blds, busStop, coins, D, M_PER_U, nodes, roadPaths, ROUTES, segs, totems, trees } from "./world";

/* The top-down map and the minimap. */
type G2 = CanvasRenderingContext2D;
// grass pattern
const grassPat = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8fdb8f";
  g.fillRect(0, 0, 160, 160);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 160,
      y = Math.random() * 160;
    g.strokeStyle = i % 2 ? "rgba(60,150,70,.35)" : "rgba(255,255,255,.25)";
    g.lineWidth = 2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 3, y - 6);
    g.moveTo(x + 3, y);
    g.lineTo(x + 5, y - 7);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    g.fillStyle = ["#fff", "#ffe066", "#ff9ecb"][i % 3];
    g.beginPath();
    g.arc(Math.random() * 160, Math.random() * 160, 2, 0, 7);
    g.fill();
  }
  return ctx.createPattern(c, "repeat")!;
})();
export function drawStallMap(c: G2, s: Stall, ss: number) {
  c.save();
  c.translate(s.x, s.y);
  c.save();
  c.rotate(-s.rot);
  c.fillStyle = "rgba(0,0,0,.18)";
  c.fillRect(-s.w / 2 + 3, -s.dp / 2 + 4, s.w, s.dp);
  c.fillStyle = BR.on ? BR.C.navy : s.d.free ? "#dfe6ee" : s.d.color;
  c.fillRect(-s.w / 2, -s.dp / 2, s.w, s.dp);
  if (BR.on) {
    c.fillStyle = BR.C.red;
    c.fillRect(-s.w / 2, s.dp / 2 - 9, s.w, 9);
  }
  c.fillStyle = "rgba(255,255,255,.85)";
  c.fillRect(-s.w / 2 + 3, s.dp / 2 - 6, s.w - 6, 3.5);
  c.restore();
  if (!s.d.free) {
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(0, -2, 13 * ss, 0, 7);
    c.fill();
    c.font = 16 * ss + "px " + F;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(s.d.icon || "•", 0, -1 * ss);
    if (cam.z > 0.95) {
      c.font = "700 " + 11 * ss + "px " + F;
      c.lineWidth = 3.5 * ss;
      c.strokeStyle = "#fff";
      c.strokeText(s.d.name, 0, 21 * ss);
      c.fillStyle = "#17324d";
      c.fillText(s.d.name, 0, 21 * ss);
    }
    if (VISITED[s.d.id]) {
      c.fillStyle = "#16a34a";
      c.beginPath();
      c.arc(10 * ss, -12 * ss, 5 * ss, 0, 7);
      c.fill();
    }
  }
  c.textBaseline = "alphabetic";
  c.restore();
}
export const stallAtMap = (x: number, y: number) => {
  let b: Stall | null = null,
    bd = 1e9;
  if (!stallsOn()) return b;
  for (const s of stalls) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < Math.max(s.w / 2 + 2, 16 / cam.z) && d < bd) {
      bd = d;
      b = s;
    }
  }
  return b;
};

// Roads, route and stalls only change when the visitor zooms or explores, so they are painted once onto a
// sheet larger than the screen and then copied each frame. Panning past the edge repaints the sheet.
const sheet = document.createElement("canvas"),
  sg = sheet.getContext("2d")!;
const PAD = 220;
let sheetKey = "",
  ox = 0,
  oy = 0,
  oz = 0,
  lastZ = 0,
  zoomAt = 0;
function drawGround(c: G2, now: number) {
  const z = cam.z,
    dpr = view.DPR,
    w = view.W + PAD * 2,
    h = view.H + PAD * 2;
  const key = [w, h, dpr, rt.binsVer, Object.keys(VISITED).length].join();
  if (z !== lastZ) {
    lastZ = z;
    zoomAt = now;
  }
  // while the zoom is moving, stretch the sheet we have as long as it covers the screen
  const r = z / (oz || z),
    dx = (ox - cam.x) * z,
    dy = (oy - cam.y) * z,
    covers = (w * r) / 2 - Math.abs(dx) >= view.W / 2 && (h * r) / 2 - Math.abs(dy) >= view.H / 2;
  if (key !== sheetKey || !covers || r > 1.6 || (z !== oz && now - zoomAt > 120)) {
    sheetKey = key;
    ox = cam.x;
    oy = cam.y;
    oz = z;
    if (sheet.width !== Math.round(w * dpr) || sheet.height !== Math.round(h * dpr)) {
      sheet.width = Math.round(w * dpr);
      sheet.height = Math.round(h * dpr);
    }
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, sheet.width, sheet.height);
    sg.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - ox * z), dpr * (h / 2 - oy * z));
    paintGround(sg, z);
  }
  const q = z / oz,
    sw = sheet.width * q,
    sh = sheet.height * q;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(
    sheet,
    Math.round((ox - cam.x) * z * dpr + (view.W * dpr - sw) / 2),
    Math.round((oy - cam.y) * z * dpr + (view.H * dpr - sh) / 2),
    sw,
    sh,
  );
  c.restore();
}
function paintGround(c: G2, z: number) {
  // ground
  c.fillStyle = grassPat;
  c.fillRect(0, 0, 4096, 4096);
  c.fillStyle = "rgba(255,255,255,.08)";
  c.fillRect(0, 0, 4096, 4096);
  // parks & water
  for (const g of D.g) {
    poly(c, g);
    c.fillStyle = "#5fc46c";
    c.fill();
    c.strokeStyle = "#4aa95a";
    c.lineWidth = 4;
    c.stroke();
  }
  for (const w of D.w) {
    poly(c, w);
    c.fillStyle = "#62c8f2";
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    c.stroke();
  }
  // contours
  c.strokeStyle = "rgba(30,90,50,.35)";
  c.lineWidth = 3;
  c.setLineDash([18, 14]);
  for (const p of D.contours) {
    line(c, p);
    c.stroke();
  }
  c.setLineDash([]);
  // roads
  for (const p of roadPaths) {
    c.fillStyle = "#fdf8dc";
    c.fill(p, "evenodd");
    c.strokeStyle = "#6fb98a";
    c.lineWidth = 5;
    c.stroke(p);
  }
  c.strokeStyle = "rgba(180,200,170,.6)";
  c.lineWidth = 2;
  c.setLineDash([16, 20]);
  for (const a of D.axes) {
    line(c, a);
    c.stroke();
  }
  c.setLineDash([]);
  // route
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = "rgba(255,90,60,.25)";
  c.lineWidth = 54;
  for (const pl of ROUTES) {
    line(c, pl);
    c.stroke();
  }
  c.strokeStyle = BR.on ? mix(BR.C.red, "#000000", 0.33) : "#c7351d";
  c.lineWidth = 30;
  for (const pl of ROUTES) {
    line(c, pl);
    c.stroke();
  }
  c.strokeStyle = BR.on ? BR.C.red : "#ff6b4a";
  c.lineWidth = 24;
  for (const pl of ROUTES) {
    line(c, pl);
    c.stroke();
  }
  c.strokeStyle = "#ffc21a";
  c.lineWidth = 24;
  for (const S of segs) {
    const n = S.bins.length,
      A = nodes[S.a];
    for (let k = 0; k < n; k++)
      if (S.bins[k]) {
        c.beginPath();
        c.moveTo(A.x + (S.dx * k) / n, A.y + (S.dy * k) / n);
        c.lineTo(A.x + (S.dx * (k + 1)) / n, A.y + (S.dy * (k + 1)) / n);
        c.stroke();
      }
  }
  for (const n of nodes) {
    if (n.adj.length !== 2) {
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(n.x, n.y, 9, 0, 7);
      c.fill();
      c.fillStyle = "#c7351d";
      c.beginPath();
      c.arc(n.x, n.y, 5, 0, 7);
      c.fill();
    }
  }
  const ss = spriteScale(),
    hw = (view.W / 2 + PAD) / z + 80,
    hh = (view.H / 2 + PAD) / z + 140;
  if (stallsOn()) for (const s of stalls) if (Math.abs(s.x - ox) < hw && Math.abs(s.y - oy) < hh) drawStallMap(c, s, ss);
  for (const o of [...gantries, ...boards]) {
    c.save();
    c.translate(o.x, o.y);
    c.rotate(-o.rot);
    c.fillStyle = "#17324d";
    c.fillRect(-24, -3, 48, 6);
    c.fillStyle = "#ffc21a";
    c.fillRect(-24, 2, 48, 2);
    c.restore();
  }
}
let mini: HTMLCanvasElement | null = null,
  mctx: G2 | null = null;
const base = document.createElement("canvas"),
  bg = base.getContext("2d")!;
let baseKey = "";
export function attachMini(c: HTMLCanvasElement | null) {
  mini = c;
  mctx = c ? c.getContext("2d") : null;
}
const mb = [1e9, 1e9, -1e9, -1e9];
for (const n of nodes) {
  mb[0] = Math.min(mb[0], n.x);
  mb[1] = Math.min(mb[1], n.y);
  mb[2] = Math.max(mb[2], n.x);
  mb[3] = Math.max(mb[3], n.y);
}
export function renderMap(now: number) {
  const t = now / 1000,
    c = ctx,
    z = cam.z,
    night = G.night;
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  c.fillStyle = night ? "#163238" : "#6cbf74";
  c.fillRect(0, 0, view.W, view.H);
  c.setTransform(
    view.DPR * z,
    0,
    0,
    view.DPR * z,
    view.DPR * (view.W / 2 - cam.x * z),
    view.DPR * (view.H / 2 - cam.y * z),
  );
  const vx0 = cam.x - view.W / 2 / z - 80,
    vy0 = cam.y - view.H / 2 / z - 80,
    vx1 = cam.x + view.W / 2 / z + 80,
    vy1 = cam.y + view.H / 2 / z + 140;
  drawGround(c, now);
  // footprints
  for (const f of P.trail) {
    const a = 1 - (now - f.t) / 2500;
    c.fillStyle = `rgba(90,60,40,${a * 0.35})`;
    c.beginPath();
    c.ellipse(f.x + (f.s ? 4 : -4), f.y, 3, 4.5, 0, 0, 7);
    c.fill();
  }
  // tap rt.marker
  if (rt.marker) {
    const e = (now - rt.marker.t) / 1000;
    if (e < 1.6) {
      const r = 10 + e * 30;
      c.strokeStyle = `rgba(255,255,255,${1 - e / 1.6})`;
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(rt.marker.x, rt.marker.y, r, r * 0.55, 0, 0, 7);
      c.stroke();
    }
  }
  // coins
  const ss = spriteScale();
  for (const o of coins) {
    if (o.taken || o.x < vx0 || o.x > vx1 || o.y < vy0 || o.y > vy1) continue;
    const sx = Math.abs(Math.cos(t * 3 + o.ph)),
      y = o.y - 10 * ss - Math.sin(t * 3 + o.ph) * 2 * ss;
    c.fillStyle = "rgba(0,0,0,.18)";
    c.beginPath();
    c.ellipse(o.x, o.y, 6 * ss, 2.4 * ss, 0, 0, 7);
    c.fill();
    c.fillStyle = "#e08a00";
    c.beginPath();
    c.ellipse(o.x, y, 7.5 * ss * Math.max(0.15, sx), 7.5 * ss, 0, 0, 7);
    c.fill();
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.ellipse(o.x, y, 6 * ss * Math.max(0.1, sx), 6 * ss, 0, 0, 7);
    c.fill();
  }
  // player ring
  const pr = (t * 0.8) % 1;
  c.strokeStyle = `rgba(47,128,255,${0.6 * (1 - pr)})`;
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(P.x, P.y, (20 + pr * 90) * ss, (20 + pr * 90) * ss * 0.55, 0, 0, 7);
  c.stroke();
  c.fillStyle = "rgba(47,128,255,.10)";
  c.beginPath();
  c.ellipse(P.x, P.y, 260, 143, 0, 0, 7);
  c.fill();
  // sorted sprites
  const list: { k: number; f: () => void }[] = [];
  if (G.showB)
    for (const b of blds)
      if (!(b.x1 < vx0 || b.x0 > vx1 || b.y1 < vy0 || b.y0 - b.h > vy1))
        list.push({ k: b.y1 - (b.y1 - b.y0) * 0.3, f: () => drawBuilding(c, b) });
  if (G.showT)
    for (const o of trees)
      if (o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1) list.push({ k: o.y, f: () => drawTree(c, o, t, night) });
  for (const o of totems)
    if (o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1) list.push({ k: o.y, f: () => drawTotem(c, o, ss, t) });
  for (const o of crits)
    if (o.x > vx0 && o.x < vx1 && o.y > vy0 && o.y < vy1)
      list.push({
        k: o.y,
        f: () => {
          const near = Math.hypot(o.x - P.x, o.y - P.y) < 260;
          if (near) {
            c.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(t * 6)})`;
            c.lineWidth = 3;
            c.beginPath();
            c.ellipse(o.x, o.y, 26 * ss, 12 * ss, 0, 0, 7);
            c.stroke();
          }
          c.fillStyle = "rgba(120,230,120,.0)";
          const rustle = Math.sin(t * 8 + o.ph) * 2;
          drawMascot(c, o.sp, o.x, o.y, 15 * ss, t + o.ph, o.face);
          if (!G.dex[o.sp]) {
            c.fillStyle = "#fff";
            c.font = `700 ${12 * ss}px ${F}`;
            c.textAlign = "center";
          }
        },
      });
  list.push({ k: ARENA.y + ARENA.R * 0.7, f: () => drawStadium(c, t) });
  list.push({ k: P.y, f: () => drawAvatar(c, P.x, P.y, ss, t) });
  {
    const b = busStop;
    list.push({
      k: b.y,
      f: () => {
        c.save();
        c.translate(b.x + 30, b.y - 10);
        c.scale(ss, ss);
        c.fillStyle = "rgba(0,0,0,.2)";
        c.beginPath();
        c.ellipse(0, 0, 10, 4, 0, 0, 7);
        c.fill();
        c.fillStyle = "#55657a";
        c.fillRect(-2, -46, 4, 46);
        c.fillStyle = "#2f80ff";
        c.beginPath();
        c.roundRect(-13, -62, 26, 22, 6);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.roundRect(-8, -58, 16, 11, 2);
        c.fill();
        c.fillStyle = "#2f80ff";
        c.fillRect(-6, -56, 12, 5);
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(-4, -44.5, 1.8, 0, 7);
        c.arc(4, -44.5, 1.8, 0, 7);
        c.fill();
        c.restore();
      },
    });
  }
  list.sort((a, b) => a.k - b.k);
  for (const it of list) it.f();
  // route x-ray over buildings
  c.globalAlpha = 0.28;
  c.strokeStyle = "#ff5a3c";
  c.lineWidth = 10;
  c.setLineDash([14, 14]);
  for (const pl of ROUTES) {
    line(c, pl);
    c.stroke();
  }
  c.setLineDash([]);
  c.globalAlpha = 1;
  // avatar silhouette through roofs
  c.globalAlpha = 0.35;
  drawAvatar(c, P.x, P.y, ss, t);
  c.globalAlpha = 1;
  // particles & floaters
  for (const p of parts) {
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(p.x, p.y, p.r * ss, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  c.textAlign = "center";
  for (const f of floaters) {
    c.globalAlpha = Math.max(0, f.life);
    c.font = `700 ${18 * ss}px ${F}`;
    c.lineWidth = 5 * ss;
    c.strokeStyle = "#fff";
    c.strokeText(f.txt, f.x, f.y);
    c.fillStyle = f.color;
    c.fillText(f.txt, f.x, f.y);
  }
  c.globalAlpha = 1;
  // cloud shadows
  if (!night) {
    c.fillStyle = "rgba(30,60,90,.07)";
    for (let i = 0; i < 6; i++) {
      const x = ((t * 25 + i * 900) % 5200) - 600,
        y = (i * 733) % 4096;
      c.beginPath();
      c.ellipse(x, y, 260, 130, 0, 0, 7);
      c.ellipse(x + 180, y + 40, 200, 110, 0, 0, 7);
      c.fill();
    }
  }
  // screen space: night, labels
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  if (night) {
    c.fillStyle = "rgba(12,22,60,.5)";
    c.fillRect(0, 0, view.W, view.H);
    c.globalCompositeOperation = "lighter";
    const glow = (x, y, r, col) => {
      const [sx, sy] = w2s(x, y);
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * z);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(sx - r * z, sy - r * z, 2 * r * z, 2 * r * z);
    };
    glow(P.x, P.y - 20, 320, "rgba(255,220,150,.35)");
    for (const o of totems) glow(o.x, o.y - 50, 160, o.cool > 0 ? "rgba(170,120,255,.3)" : "rgba(60,180,255,.35)");
    for (const n of nodes) if (n.adj.length !== 2) glow(n.x, n.y, 120, "rgba(255,170,90,.22)");
    for (const o of crits) if (o.sp === 5) glow(o.x, o.y - 15, 90, "rgba(200,170,255,.5)");
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 40; i++) {
      const x = (i * 137.5) % view.W,
        y = (i * 89.3) % view.H;
      if (Math.sin(t * 2 + i) > 0.6) {
        c.beginPath();
        c.arc(x, y, 1.2, 0, 7);
        c.fill();
      }
    }
  }
  const lab = (txt, x1, y1, x2, y2, col = "#2b5a42") => {
    const [ax, ay] = w2s(x1, y1),
      [bx, by] = w2s(x2, y2);
    let a = Math.atan2(by - ay, bx - ax);
    if (a > Math.PI / 2) a -= Math.PI;
    if (a < -Math.PI / 2) a += Math.PI;
    const mx = (ax + bx) / 2,
      my = (ay + by) / 2;
    if (mx < -100 || mx > view.W + 100 || my < -50 || my > view.H + 50) return;
    c.save();
    c.translate(mx, my);
    c.rotate(a);
    c.font = `700 ${Math.max(12, Math.min(20, (15 * z) / 0.8))}px ${F}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 5;
    c.strokeStyle = "rgba(255,255,255,.95)";
    c.strokeText(txt, 0, 0);
    c.fillStyle = col;
    c.fillText(txt, 0, 0);
    c.restore();
  };
  lab("Chakupat Marg", 2342, 1440, 2511, 1661);
  lab("Pulchowk Rd", 707, 717, 587, 979);
  {
    const [sx, sy] = w2s(busStop.x + 30, busStop.y - 10);
    if (z > 0.4) {
      c.font = "700 13px " + F;
      c.textAlign = "center";
      c.lineWidth = 4;
      c.strokeStyle = "#fff";
      c.strokeText("Bus stop", sx, sy + 16);
      c.fillStyle = "#1d4f9c";
      c.fillText("Bus stop", sx, sy + 16);
    }
  }
  if (z > 0.45) {
    c.font = "600 11px " + F;
    for (const [x, y, txt] of D.ctext) {
      const [sx, sy] = w2s(x, y);
      c.lineWidth = 3;
      c.strokeStyle = "rgba(255,255,255,.8)";
      c.strokeText(txt + " m", sx, sy);
      c.fillStyle = "#2e6b45";
      c.fillText(txt + " m", sx, sy);
    }
  }
  // compass
  {
    const x = view.W - 34,
      y = Math.max(12, 0) + (view.W < 700 ? 118 : 84);
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(255,255,255,.92)";
    c.beginPath();
    c.arc(0, 0, 20, 0, 7);
    c.fill();
    c.fillStyle = "#ff5a3c";
    c.beginPath();
    c.moveTo(0, -15);
    c.lineTo(6, 0);
    c.lineTo(-6, 0);
    c.fill();
    c.fillStyle = "#17324d";
    c.beginPath();
    c.moveTo(0, 15);
    c.lineTo(6, 0);
    c.lineTo(-6, 0);
    c.fill();
    c.font = "700 10px " + F;
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.fillText("N", 0, -4);
    c.restore();
  }
  // scale bar
  {
    const m = [5, 10, 20, 25, 50, 100, 200].find((v) => (v / M_PER_U) * z >= 90) || 200,
      px = (m / M_PER_U) * z,
      y0 = view.W < 700 ? 104 : 92;
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath();
    c.roundRect(12, y0, px + 20, 26, 12);
    c.fill();
    c.fillStyle = "#17324d";
    c.fillRect(22, y0 + 18, px, 3);
    c.fillRect(22, y0 + 13, 2, 8);
    c.fillRect(20 + px, y0 + 13, 2, 8);
    c.font = "600 11px " + F;
    c.textAlign = "left";
    c.fillText(m + " m", 24, y0 + 12);
  }
  drawMini(t);
}
export let miniK = 0;
export function sizeMini() {
  miniK = mini?.clientWidth ?? 0;
}
export function drawMini(t: number) {
  if (!mini || !mctx) return;
  if (!miniK) sizeMini();
  const k = miniK;
  if (!k) return;
  if (mini.width !== k * view.DPR) {
    mini.width = mini.height = k * view.DPR;
  }
  const c = mctx,
    sc = (k * 0.78) / Math.max(mb[2] - mb[0], mb[3] - mb[1]),
    cx = (mb[0] + mb[2]) / 2,
    cy = (mb[1] + mb[3]) / 2;
  const key = [k, view.DPR, G.night, G.showB, rt.binsVer].join();
  if (key !== baseKey) {
    baseKey = key;
    paintMini(k, sc, cx, cy);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(base, 0, 0);
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  c.save();
  c.translate(k / 2, k / 2);
  c.scale(sc, sc);
  c.translate(-cx, -cy);
  if (!rt.fp) {
    c.strokeStyle = "rgba(23,50,77,.7)";
    c.lineWidth = 2 / sc;
    c.strokeRect(cam.x - view.W / 2 / cam.z, cam.y - view.H / 2 / cam.z, view.W / cam.z, view.H / cam.z);
  }
  if (rt.fp) {
    c.fillStyle = "rgba(47,128,255,.35)";
    c.beginPath();
    c.moveTo(P.x, P.y);
    c.arc(P.x, P.y, 420, FP.yaw - 0.6, FP.yaw + 0.6);
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#2f80ff";
  c.strokeStyle = "#fff";
  c.lineWidth = 3 / sc;
  c.beginPath();
  c.arc(P.x, P.y, (5 + Math.sin(t * 4)) / sc, 0, 7);
  c.fill();
  c.stroke();
  c.restore();
}
function paintMini(k: number, sc: number, cx: number, cy: number) {
  const c = bg;
  base.width = base.height = k * view.DPR;
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  c.fillStyle = G.night ? "#244a4f" : "#bfe8c2";
  c.fillRect(0, 0, k, k);
  c.translate(k / 2, k / 2);
  c.scale(sc, sc);
  c.translate(-cx, -cy);
  c.fillStyle = G.night ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.55)";
  for (const p of roadPaths) c.fill(p, "evenodd");
  c.fillStyle = G.night ? "#3a5e7a" : "#f3d7b0";
  if (G.showB)
    for (const b of blds) {
      if (b.x1 < mb[0] - 400 || b.x0 > mb[2] + 400 || b.y1 < mb[1] - 400 || b.y0 > mb[3] + 400) continue;
      poly(c, b.p);
      c.fill();
    }
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = "#ff5a3c";
  c.lineWidth = 36;
  for (const pl of ROUTES) {
    line(c, pl);
    c.stroke();
  }
  c.fillStyle = "#071427";
  c.beginPath();
  c.arc(ARENA.x, ARENA.y, ARENA.R, 0, 7);
  c.fill();
  for (const s of stallsOn() ? realStalls : []) {
    c.fillStyle = s.d.color;
    c.beginPath();
    c.arc(s.x, s.y, 24, 0, 7);
    c.fill();
  }
  c.strokeStyle = "#ffc21a";
  c.lineWidth = 36;
  for (const S of segs) {
    const n = S.bins.length;
    for (let k2 = 0; k2 < n; k2++)
      if (S.bins[k2]) {
        const A = nodes[S.a];
        c.beginPath();
        c.moveTo(A.x + (S.dx * k2) / n, A.y + (S.dy * k2) / n);
        c.lineTo(A.x + (S.dx * (k2 + 1)) / n, A.y + (S.dy * (k2 + 1)) / n);
        c.stroke();
      }
  }
}
/** Moves the map to the point tapped on the minimap. */
export function miniTap(clientX: number, clientY: number) {
  if (!mini) return;
  const r = mini.getBoundingClientRect(),
    k = r.width,
    sc = (k * 0.78) / Math.max(mb[2] - mb[0], mb[3] - mb[1]);
  cam.follow = false;
  cam.x = (mb[0] + mb[2]) / 2 + (clientX - r.left - k / 2) / sc;
  cam.y = (mb[1] + mb[3]) / 2 + (clientY - r.top - k / 2) / sc;
}

function drawStadium(c: CanvasRenderingContext2D, t: number) {
  const { x, y, R } = ARENA,
    red = BR.on ? BR.C.red : "#ff5a3c";
  const oval = (dy: number, r: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y - dy, r, r * 0.72, 0, 0, 7);
    c.fill();
  };
  oval(-8, R + 12, "rgba(0,0,0,.18)");
  for (let i = 0; i < 6; i++) oval(i * 7, R, i % 2 ? "#e5eaf1" : "#cbd5e1");
  oval(42, R, red);
  oval(44, R - 7, "#132743");
  oval(40, R - 34, "#0a1830");
  oval(36, R - 52, "#475569");
  for (let i = 0; i < 26; i++) {
    const a = i * 0.2417;
    c.fillStyle = ["#fbca07", "#ffffff", "#06b6d4", "#d40d3e"][i % 4];
    c.beginPath();
    c.arc(x + Math.cos(a) * (R - 20), y - 42 + Math.sin(a) * (R - 20) * 0.72 - Math.abs(Math.sin(t * 4 + i)) * 3, 4, 0, 7);
    c.fill();
  }
  c.fillStyle = "#071427";
  c.beginPath();
  c.roundRect(x - 84, y - 60, 168, 40, 12);
  c.fill();
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.font = "700 25px " + F;
  c.fillText("ROBO WARS", x, y - 31);
}
