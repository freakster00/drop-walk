import { ui } from "@/lib/ui-store";
import { sfx } from "./audio";
import { crits, SPECIES } from "./critters";
import { drawBall, F } from "./draw";
import { drawMascot } from "./mascot";
import { addXP, hud, lvlOf, save, toast } from "./progress";
import { G } from "./save";
import { rt, view } from "./state";
import type { Critter } from "./types";

/* Flick-to-throw mini game. */
let cc: HTMLCanvasElement | null = null,
  cx2: CanvasRenderingContext2D | null = null;
export function attachCatch(c: HTMLCanvasElement | null) {
  cc = c;
  cx2 = c ? c.getContext("2d") : null;
  if (!c) return;
  c.width = innerWidth * view.DPR;
  c.height = innerHeight * view.DPR;
  c.onpointerdown = (e) => {
    if (rt.catching?.state !== "aim") return;
    if (Math.hypot(e.clientX - innerWidth / 2, e.clientY - innerHeight + 110) < 90) {
      rt.catching.drag = { x: e.clientX, y: e.clientY, t: performance.now(), cx: e.clientX, cy: e.clientY };
      c.setPointerCapture(e.pointerId);
    }
  };
  c.onpointermove = (e) => {
    const d = rt.catching?.drag;
    if (d) {
      d.cx = e.clientX;
      d.cy = e.clientY;
    }
  };
  c.onpointerup = () => {
    const C = rt.catching;
    if (!C || !C.drag) return;
    const d = C.drag;
    C.drag = null;
    const dy = d.cy - d.y,
      dx = d.cx - d.x,
      dtm = Math.max(0.08, (performance.now() - d.t) / 1000);
    if (dy < -40) throwBall((dx / dtm) * 0.0016, Math.min(1.25, -dy / dtm / 1100));
    else if (Math.hypot(dx, dy) < 10) throwBall(0, 1);
  };
}
export function openCatch(cr: Critter) {
  if (G.balls <= 0) {
    toast("No balls left. Spin a totem!");
    return;
  }
  rt.catching = {
    cr,
    sp: cr.sp,
    state: "aim",
    t0: performance.now(),
    ball: null,
    ringPh: Math.random() * 6,
    shakes: 0,
    msg: "",
    msgT: 0,
    critX: 0,
    critY: 0,
    drag: null,
  };
  ui.set({ catching: SPECIES[cr.sp].n + (G.dex[cr.sp] ? "" : " · new!") });
  sfx.tap();
}
export function closeCatch() {
  rt.catching = null;
  ui.set({ catching: null });
  hud();
  save();
}
const ringSize = (now) => 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((now / 1000) * 2.4 + rt.catching.ringPh));
function throwBall(curveX, power) {
  const C = rt.catching;
  G.balls--;
  hud();
  C.state = "fly";
  C.ball = {
    t: 0,
    x0: innerWidth / 2,
    y0: innerHeight - 110,
    dx: curveX * innerWidth * 0.5,
    power,
    ring: ringSize(performance.now()),
  };
  sfx.throw();
}
export function catchFrame(now: number, dt: number) {
  if (!cc || !cx2 || !rt.catching) return;
  const C = rt.catching,
    c = cx2,
    W2 = innerWidth,
    H2 = innerHeight,
    t = now / 1000;
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  c.clearRect(0, 0, W2, H2);
  const S = SPECIES[C.sp];
  const cr = Math.min(Math.min(W2, H2) * 0.13, H2 * 0.075);
  const baseX = W2 / 2,
    baseY = H2 * 0.47;
  // ground decorations
  c.fillStyle = "rgba(255,255,255,.5)";
  c.beginPath();
  c.ellipse(baseX, baseY + cr * 0.15, cr * 2.2, cr * 0.55, 0, 0, 7);
  c.fill();
  for (let i = 0; i < 8; i++) {
    const x = (i * W2) / 7 + Math.sin(i) * 30,
      y = H2 * 0.5 + ((i * 53) % 60);
    c.fillStyle = "#4fa95a";
    c.beginPath();
    c.moveTo(x - 10, y);
    c.quadraticCurveTo(x - 6, y - 24, x - 2, y);
    c.quadraticCurveTo(x + 4, y - 30, x + 8, y);
    c.fill();
  }
  for (let i = 0; i < 3; i++) {
    const x = ((t * 12 + (i * W2) / 2.5) % (W2 + 200)) - 100;
    c.fillStyle = "rgba(255,255,255,.85)";
    c.beginPath();
    c.arc(x, H2 * 0.12 + i * 30, 28, 0, 7);
    c.arc(x + 30, H2 * 0.12 + i * 30 - 10, 34, 0, 7);
    c.arc(x + 62, H2 * 0.12 + i * 30, 26, 0, 7);
    c.fill();
  }
  C.critX = baseX + Math.sin(t * 1.1) * cr * 0.9;
  C.critY = baseY;
  if (C.state === "aim" || C.state === "fly") {
    drawMascot(c, C.sp, C.critX, C.critY, cr, t, Math.cos(t * 1.1) > 0 ? 1 : -1);
    const rs = ringSize(now),
      col = S.base > 0.5 ? "#38d39f" : S.base > 0.35 ? "#ffc21a" : "#ff5a3c";
    c.strokeStyle = "rgba(255,255,255,.9)";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(C.critX, C.critY - cr * 2.1, cr * 1.7, 0, 7);
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(C.critX, C.critY - cr * 2.1, cr * 1.7 * rs, 0, 7);
    c.stroke();
  }
  if (C.state === "aim") {
    let bx = W2 / 2,
      by = H2 - 110;
    if (C.drag) {
      bx = C.drag.cx;
      by = C.drag.cy;
    }
    drawBall(c, bx, by + Math.sin(t * 3) * 3, 30, Math.sin(t * 2) * 0.2);
  }
  if (C.state === "fly") {
    const B = C.ball;
    B.t += dt * 1.6;
    const k = Math.min(1, B.t);
    const ty = C.critY - cr * 2.1 + (1 - B.power) * H2 * 0.45;
    const x = B.x0 + (baseX - B.x0) * k + B.dx * Math.sin(k * Math.PI * 0.9),
      y = B.y0 + (ty - B.y0) * k - Math.sin(k * Math.PI) * H2 * 0.25;
    drawBall(c, x, y, 30 - 14 * k, B.t * 14);
    if (k >= 1) {
      const hit = Math.abs(x - C.critX) < cr * 1.05 && Math.abs(y - (C.critY - cr * 2.1)) < cr * 1.6;
      if (hit) {
        sfx.hit();
        C.state = "shake";
        C.t0 = now;
        C.bx = C.critX;
        C.by = C.critY - cr * 0.4;
        const ringBonus = (1 - B.ring) * 0.45;
        const q = ringBonus > 0.3 ? "Excellent!" : ringBonus > 0.15 ? "Great!" : "Nice!";
        C.msg = q;
        C.msgT = now;
        C.chance = Math.min(0.95, S.base + ringBonus + lvlOf(G.xp)[0] * 0.01);
        C.success = Math.random() < C.chance;
        C.shakes = C.success ? 3 : 1 + Math.floor(Math.random() * 3);
      } else {
        C.state = "aim";
        C.msg = "Missed!";
        C.msgT = now;
        if (G.balls <= 0) {
          setTimeout(() => {
            if (rt.catching) {
              closeCatch();
              toast("Out of balls! Spin a totem.");
            }
          }, 700);
        }
      }
    }
  }
  if (C.state === "shake") {
    const e = (now - C.t0) / 1000;
    const si = Math.floor((e - 0.4) / 0.8);
    let rot = 0;
    if (e > 0.4 && si < C.shakes) {
      const pe = ((e - 0.4) % 0.8) / 0.8;
      if (pe < 0.4) {
        rot = Math.sin((pe / 0.4) * Math.PI * 2) * 0.5;
        if (!C.lastShake || C.lastShake !== si) {
          C.lastShake = si;
          sfx.shake();
        }
      }
    }
    c.fillStyle = "rgba(0,0,0,.2)";
    c.beginPath();
    c.ellipse(C.bx, C.critY, 30, 9, 0, 0, 7);
    c.fill();
    drawBall(c, C.bx, C.critY - 22 - (e < 0.3 ? Math.sin((e / 0.3) * Math.PI) * 40 : 0), 26, rot);
    if (e > 0.4 + C.shakes * 0.8 + 0.2) {
      if (C.success) {
        C.state = "won";
        C.t0 = now;
        sfx.win();
        const first = !G.dex[C.sp];
        G.dex[C.sp] = (G.dex[C.sp] || 0) + 1;
        addXP(first ? 300 : 100);
        G.coins += 5;
        const i = crits.indexOf(C.cr);
        if (i >= 0) crits.splice(i, 1);
      } else {
        const flee = Math.random() < 0.2;
        C.state = flee ? "fled" : "aim";
        C.msg = flee ? "It ran away!" : "Oh no! It broke free!";
        C.msgT = now;
        sfx.fail();
        if (flee) {
          C.t0 = now;
          const i = crits.indexOf(C.cr);
          if (i >= 0) crits.splice(i, 1);
        }
      }
    }
  }
  if (C.state === "won") {
    const e = (now - C.t0) / 1000;
    drawBall(c, C.bx, C.critY - 22, 26, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + e;
      c.fillStyle = ["#ffd23f", "#fff", "#ff8fc7"][i % 3];
      c.beginPath();
      c.arc(C.bx + Math.cos(a) * (40 + e * 60), C.critY - 22 + Math.sin(a) * (40 + e * 60), 5, 0, 7);
      c.fill();
    }
    c.font = "700 34px " + F;
    c.textAlign = "center";
    c.lineWidth = 7;
    c.strokeStyle = "#fff";
    c.strokeText("Gotcha! " + S.n + " caught", W2 / 2, H2 * 0.2);
    c.fillStyle = "#17324d";
    c.fillText("Gotcha! " + S.n + " caught", W2 / 2, H2 * 0.2);
    if (e > 2.2) {
      closeCatch();
      toast(S.n + " added to your mascot log");
    }
  }
  if (C.state === "fled") {
    if ((now - C.t0) / 1000 > 1.4) {
      closeCatch();
      toast("The mascot ran away");
    }
  }
  if (C.msg && now - C.msgT < 1100) {
    const e = (now - C.msgT) / 1100;
    c.font = "700 30px " + F;
    c.textAlign = "center";
    c.globalAlpha = 1 - e;
    c.lineWidth = 6;
    c.strokeStyle = "#fff";
    c.strokeText(C.msg, W2 / 2, H2 * 0.28 - e * 20);
    c.fillStyle = "#ff5a3c";
    c.fillText(C.msg, W2 / 2, H2 * 0.28 - e * 20);
    c.globalAlpha = 1;
  }
  c.font = "700 16px " + F;
  c.textAlign = "center";
  c.fillStyle = "#17324d";
  c.fillText("Balls left: " + G.balls, W2 / 2, H2 - 40);
}
