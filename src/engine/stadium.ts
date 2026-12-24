import * as THREE from "three";
import { TEAMS } from "@/data/robowars";
import { clockAt, pairOf } from "@/lib/robowars";
import { serverNow } from "@/lib/server-clock";
import { BR, fitIm } from "./brand";
import { canvas, F, fitText, mix } from "./draw";
import { XP } from "./expo3d";
import { glowMat3 } from "./materials";
import { Build } from "./models";
import { P } from "./player";
import { ARENA } from "./world";

/* The Robo Wars stadium as seen from the avenue. */
let g: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  group: THREE.Group,
  last = 0;

export function buildStadium(scene: THREE.Scene, coarse: boolean) {
  const { R, ux, uy, x, y } = ARENA,
    red = BR.on ? BR.C.red : "#ff5a3c",
    navy = BR.on ? BR.C.navy : "#1e1b4b";
  group = new THREE.Group();
  group.position.set(x, 0, y);
  group.rotation.y = Math.atan2(-ux, -uy); // the gate looks down the path
  const gap = 0.2,
    open = Math.PI * 2 - gap * 2,
    b = Build();
  const wall = (r1: number, r2: number, h: number, col: string, py: number) =>
    b.add(new THREE.CylinderGeometry(r1, r2, h, 56, 1, true, gap, open), col, 0, py, 0);
  b.cyl(R + 26, R + 26, 0.5, "#cfd4dc", 0, 0.25, 0);
  wall(R, R, 20, navy, 10);
  wall(R + 0.8, R + 0.8, 3, red, 21);
  wall(R + 7, R, 34, "#e5eaf1", 39);
  wall(R + 8, R + 8, 5, navy, 58);
  // fins
  for (let i = 0; i < 22; i++) {
    const a = gap + 0.1 + (i / 21) * (open - 0.2);
    b.box(3, 64, 11, i % 2 ? "#f8fafc" : red, Math.sin(a) * (R + 5), 32, Math.cos(a) * (R + 5), 0, a, 0);
  }
  b.add(new THREE.TorusGeometry(R + 3, 3, 8, 56).rotateX(Math.PI / 2), "#94a3b8", 0, 66, 0);
  for (let i = 0; i < 6; i++) {
    const a = 0.52 + (i * Math.PI) / 3,
      px = Math.sin(a) * (R + 2),
      pz = Math.cos(a) * (R + 2);
    b.bar([px, 60, pz], [px * 1.06, 108, pz * 1.06], 1.6, "#64748b").box(26, 13, 3, "#1b2230", px * 1.04, 110, pz * 1.04, 0.35, a, 0);
    for (const k of [-8, 0, 8])
      b.ball(3, 3, 1.2, "#fffbe6", px * 1.02 + Math.cos(a) * k, 109, pz * 1.02 - Math.sin(a) * k);
  }
  // gate house and tunnel
  const zf = R + 4;
  for (const s of [-1, 1])
    b.box(9, 60, 26, navy, s * 25, 30, zf - 10).box(1.4, 52, 1, "#FBCA07", s * 20, 27, zf + 3.4).box(3, 46, 1, red, s * 26, 30, zf + 3.4);
  b.box(59, 20, 26, navy, 0, 58, zf - 10).box(80, 38, 4, "#1b2230", 0, 84, zf + 1);
  const m = new THREE.Mesh(b.geo(), glowMat3(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), ".2"));
  m.castShadow = !coarse;
  m.userData.arena = 1;
  group.add(m);
  XP.hits.push(m);

  const [tc, t] = canvas(256, 256);
  const glow = t.createRadialGradient(128, 150, 6, 128, 150, 190);
  glow.addColorStop(0, "#fff3c4");
  glow.addColorStop(0.12, "#ffb020");
  glow.addColorStop(0.4, mix(BR.C.red, "#000000", 0.33));
  glow.addColorStop(1, "#050b16");
  t.fillStyle = glow;
  t.fillRect(0, 0, 256, 256);
  t.strokeStyle = "rgba(255,240,200,.75)";
  for (let i = 1; i < 6; i++) {
    const k = i * i * 5 + 8;
    t.lineWidth = i;
    t.strokeRect(128 - k, 150 - k * 1.1, k * 2, k * 1.9);
  }
  const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(41, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc) }));
  tunnel.position.set(0, 24, zf - 14);
  tunnel.userData.arena = 1;
  group.add(tunnel);
  XP.hits.push(tunnel);

  let c: HTMLCanvasElement;
  [c, g] = canvas(1024, 480);
  tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(76, 35.6), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 84, zf + 3.4);
  screen.userData.arena = 1;
  group.add(screen);
  XP.hits.push(screen);
  scene.add(group);
  paint();
}

function paint() {
  const c = clockAt(serverNow()),
    [a, b] = pairOf(c.n).map((i) => TEAMS[i]);
  g.fillStyle = BR.C.navy;
  g.fillRect(0, 0, 1024, 480);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = BR.paper;
  g.fillRect(0, 0, 1024, 196);
  if (BR.on) fitIm(g, "mark", 24, 14, 250, 168);
  g.fillStyle = BR.ink;
  fitText(g, "ROBO WARS", BR.on ? 640 : 512, 104, BR.on ? 700 : 940, 128);
  [a, b].forEach((q, i) => {
    g.fillStyle = q.color;
    g.fillRect(i ? 512 : 0, 196, 512, 164);
    g.fillStyle = q.trim;
    fitText(g, q.name, i ? 790 : 234, 282, 380, 60);
  });
  g.fillStyle = BR.C.navy;
  g.beginPath();
  g.arc(512, 278, 58, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.font = "700 52px " + F;
  g.fillText("VS", 512, 282);
  g.fillStyle = "#FBCA07";
  g.fillText(
    c.phase === "fight" ? "FIGHTING NOW  " + Math.ceil(c.left) + "s" : c.phase === "intro" ? "STARTS IN " + Math.ceil(c.left) + "s" : "NEXT FIGHT SOON",
    512,
    424,
  );
  tex.needsUpdate = true;
}
export function frameStadium(now: number) {
  const d = Math.hypot(ARENA.x - P.x, ARENA.y - P.y);
  group.visible = d < 1700;
  if (d > 700 || now - last < 1000) return;
  last = now;
  paint();
}
