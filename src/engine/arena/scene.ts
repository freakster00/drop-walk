import * as THREE from "three";
import { TEAMS } from "@/data/robowars";
import { battle } from "@/lib/battle-store";
import { pairOf } from "@/lib/robowars";
import { sfx } from "../audio";
import { BR, fitIm } from "../brand";
import { canvas, F, fitText } from "../draw";
import { FP, tuneQuality } from "../first-person";
import { Build } from "../models";
import { slicer, view } from "../state";
import { effects, tick } from "./battle";
import { planFight, poses, type Plan } from "./moves";
import { makeRobot, type Robot } from "./robots";

/* Inside the Robo Wars stadium. Uses the expo's renderer with its own scene and camera. */
const SIDES = 8,
  CAGE = 66,
  STAND = 84,
  ROWS = 7,
  AISLE = 0.2;
const NAVY = "#071427";
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 1, 1, 900);
const time = { value: 0 },
  cheer = { value: 0 };

let robots: Robot[] = [],
  plan: Plan | null = null,
  match = -1,
  arrived = 0,
  shake = 0,
  turn = 0,
  tilt = 0,
  reach = 150,
  screenAt = 0,
  brandVer = -1;
const pads: THREE.MeshLambertMaterial[] = [],
  rings: THREE.Mesh[] = [],
  beams: THREE.Object3D[] = [];
let crowd: THREE.InstancedMesh,
  crowdSide: number[] = [];
let board: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture },
  floor: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture },
  ribbon: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture };
const focus = new THREE.Vector3(0, 6, 0);

/* ---------- sparks and confetti ---------- */
const N = 520;
const sp = {
  pos: new Float32Array(N * 3).fill(-999),
  col: new Float32Array(N * 3),
  vel: new Float32Array(N * 3),
  life: new Float32Array(N),
  drag: new Float32Array(N),
  next: 0,
};
const spGeo = new THREE.BufferGeometry();
const tint = new THREE.Color();
function spray(x: number, y: number, z: number, n: number, speed: number, colors: string[], paper = false) {
  for (let i = 0; i < n; i++) {
    const k = sp.next++ % N,
      a = Math.random() * Math.PI * 2,
      up = Math.random();
    sp.pos.set([x, y, z], k * 3);
    sp.vel.set([Math.cos(a) * speed * (0.3 + Math.random()), speed * (0.3 + up * 1.2), Math.sin(a) * speed * (0.3 + Math.random())], k * 3);
    tint.set(colors[i % colors.length]);
    sp.col.set([tint.r, tint.g, tint.b], k * 3);
    sp.life[k] = paper ? 2.6 + Math.random() : 0.4 + Math.random() * 0.5;
    sp.drag[k] = paper ? 1 : 0;
  }
}
function moveSparks(dt: number) {
  for (let k = 0; k < N; k++) {
    if (sp.life[k] <= 0) continue;
    const i = k * 3,
      paper = sp.drag[k];
    sp.life[k] -= dt;
    if (paper) {
      const f = Math.exp(-2.4 * dt);
      sp.vel[i] *= f;
      sp.vel[i + 1] = sp.vel[i + 1] * f - 26 * dt;
      sp.vel[i + 2] *= f;
    } else sp.vel[i + 1] -= 95 * dt;
    for (let q = 0; q < 3; q++) sp.pos[i + q] += sp.vel[i + q] * dt;
    if (sp.pos[i + 1] < 0.4) {
      sp.pos[i + 1] = 0.4;
      sp.vel[i + 1] *= -0.35;
    }
    if (sp.life[k] <= 0) sp.pos[i + 1] = -999;
  }
  spGeo.attributes.position.needsUpdate = spGeo.attributes.color.needsUpdate = true;
}

/* ---------- falling gift boxes ---------- */
const boxes: { m: THREE.Group; age: number; side: 0 | 1 }[] = [];
function buildBoxes() {
  const geo = Build()
    .box(9, 7, 9, "#D40D3E", 0, 3.5, 0)
    .box(9.8, 1.8, 9.8, "#ef2f5c", 0, 7.6, 0)
    .box(2, 8.7, 10, "#FBCA07", 0, 4.3, 0)
    .box(10, 8.7, 2, "#FBCA07", 0, 4.3, 0)
    .ball(2.2, 1.3, 1.2, "#FBCA07", -2, 9.6, 0)
    .ball(2.2, 1.3, 1.2, "#FBCA07", 2, 9.6, 0)
    .geo();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(geo, mat));
    m.visible = false;
    scene.add(m);
    boxes.push({ m, age: 9, side: 0 });
  }
}

/* ---------- pictures ---------- */
const picture = (w: number, h: number) => {
  const [c, g] = canvas(w, h),
    t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return { g, t };
};
function paintFloor() {
  const g = floor.g,
    S = 1024,
    m = S / 2;
  g.fillStyle = "#27303f";
  g.fillRect(0, 0, S, S);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const v = (x * 5 + y * 3) % 4;
      g.fillStyle = ["#2b3546", "#2f3a4c", "#293343", "#323e51"][v];
      g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
      g.fillStyle = "#1a212d";
      for (const [a, b] of [[12, 12], [116, 12], [12, 116], [116, 116]]) {
        g.beginPath();
        g.arc(x * 128 + a, y * 128 + b, 3, 0, 7);
        g.fill();
      }
    }
  g.strokeStyle = "rgba(10,14,22,.35)";
  for (let i = 0; i < 70; i++) {
    const a = i * 2.4,
      r = 60 + ((i * 97) % 380);
    g.lineWidth = 1 + (i % 4);
    g.beginPath();
    g.arc(m + Math.cos(a) * 60, m + Math.sin(a * 1.7) * 60, r, a, a + 0.25 + (i % 5) * 0.09);
    g.stroke();
  }
  // centre circle
  g.fillStyle = BR.on ? BR.paper : "#eef2f7";
  g.beginPath();
  g.arc(m, m, 158, 0, 7);
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = BR.on ? BR.C.red : "#ff5a3c";
  g.stroke();
  if (BR.on && BR.im.logo) fitIm(g, "mark", m - 120, m - 100, 240, 140);
  g.fillStyle = BR.on ? BR.ink : NAVY;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 46px " + F;
  g.fillText("ROBO WARS", m, BR.on ? m + 78 : m);
  floor.t.needsUpdate = true;
}
function paintRibbon() {
  const g = ribbon.g;
  g.fillStyle = BR.paper;
  g.fillRect(0, 0, 1024, 64);
  if (BR.on) fitIm(g, "logo", 20, 8, 320, 48);
  g.fillStyle = BR.on ? (BR.paper === BR.C.navy ? BR.bar : BR.C.navy) : "#312e9c";
  g.fillRect(360, 0, 664, 64);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 42px " + F;
  g.fillText("ROBO WARS", 692, 35);
  ribbon.t.needsUpdate = true;
}
function paintBoard() {
  const g = board.g,
    b = battle.get(),
    [A, B] = pairOf(b.n).map((i) => TEAMS[i]);
  g.fillStyle = NAVY;
  g.fillRect(0, 0, 1024, 420);
  [A, B].forEach((t, i) => {
    g.fillStyle = t.color;
    g.beginPath();
    if (i) [[1024, 0], [1024, 300], [500, 300], [560, 0]].forEach((p) => g.lineTo(p[0], p[1]));
    else [[0, 0], [540, 0], [480, 300], [0, 300]].forEach((p) => g.lineTo(p[0], p[1]));
    g.fill();
    g.fillStyle = t.trim;
    g.textAlign = "center";
    g.textBaseline = "middle";
    fitText(g, t.name, i ? 790 : 234, 76, 410, 62);
    g.font = "700 136px " + F;
    g.fillText(String(b.score[i]), i ? 790 : 234, 196);
  });
  g.fillStyle = b.rush ? "#FBCA07" : "#fff";
  g.font = "700 72px " + F;
  g.fillText(
    b.phase === "result" ? "FULL TIME" : b.phase === "intro" ? "STARTS IN " + b.left : (b.rush ? "DOUBLE POINTS  " : "") + clock(b.left),
    512,
    364,
  );
  board.t.needsUpdate = true;
}
export const clock = (s: number) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

/* ---------- building ---------- */
async function build() {
  const coarse = view.coarse,
    breathe = slicer();
  scene.background = new THREE.Color(NAVY);
  scene.fog = new THREE.Fog(NAVY, 190, 520);
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = (b, shadow = false) => {
    const m = new THREE.Mesh(b.geo(), solid);
    m.receiveShadow = shadow;
    scene.add(m);
    return m;
  };

  floor = picture(1024, 1024);
  paintFloor();
  const fg = new THREE.CircleGeometry(CAGE, SIDES, Math.PI / SIDES);
  fg.rotateX(-Math.PI / 2);
  const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: floor.t }));
  fm.receiveShadow = true;
  scene.add(fm);

  // cage, kickboard and the ground outside it
  const b = Build();
  b.cyl(230, 230, 1, "#0c1a2e", 0, -1.2, 0);
  const inner = CAGE * Math.cos(Math.PI / SIDES),
    wide = 2 * CAGE * Math.sin(Math.PI / SIDES);
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2,
      x = Math.sin(a) * inner,
      z = Math.cos(a) * inner;
    b.box(wide, 4, 1.4, i % 2 ? "#FBCA07" : "#1b2230", x, 2, z, 0, a, 0);
    // the camera side has no top rail or posts, so nothing crosses the view
    if (i > 1 && i < 7) b.box(wide, 0.8, 1.2, "#94a3b8", x, 27, z, 0, a, 0);
    const c = a + Math.PI / SIDES;
    if (i > 0 && i < 7) b.cyl(0.9, 0.9, 28, "#94a3b8", Math.sin(c) * CAGE, 14, Math.cos(c) * CAGE);
  }
  // stands
  for (let r = 0; r < ROWS; r++) {
    const R = STAND + r * 11,
      h = 7 + r * 7;
    b.add(new THREE.CylinderGeometry(R, R, h, 48, 1, true, AISLE, Math.PI * 2 - AISLE * 2), r ? "#132743" : "#0e1d33", 0, h / 2, 0);
    const top = new THREE.RingGeometry(R, R + 11, 48, 1, AISLE - Math.PI / 2, Math.PI * 2 - AISLE * 2);
    top.rotateX(-Math.PI / 2);
    b.add(top, r % 2 ? "#1b3355" : "#182e4d", 0, h, 0);
  }
  // roof ring
  b.add(new THREE.TorusGeometry(118, 1.6, 6, 40).rotateX(Math.PI / 2), "#475569", 0, 112, 0);
  b.add(new THREE.TorusGeometry(112, 1.2, 6, 40).rotateX(Math.PI / 2), "#475569", 0, 120, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.box(4, 5, 5, "#0b1220", Math.sin(a) * 116, 109, Math.cos(a) * 116, 0, a, 0);
    b.box(3.4, 0.6, 3.6, "#fffbe6", Math.sin(a) * 115, 106, Math.cos(a) * 115, 0.3, a, 0);
  }
  add(b, true);
  await breathe();

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(CAGE, CAGE, 23, SIDES, 1, true, Math.PI / SIDES),
    new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }),
  );
  glass.position.y = 15.5;
  scene.add(glass);

  ribbon = picture(1024, 64);
  ribbon.t.wrapS = THREE.RepeatWrapping;
  ribbon.t.repeat.x = 10;
  paintRibbon();
  const rb = new THREE.Mesh(
    new THREE.CylinderGeometry(STAND - 0.6, STAND - 0.6, 6, 48, 1, true, AISLE, Math.PI * 2 - AISLE * 2),
    new THREE.MeshBasicMaterial({ map: ribbon.t, side: THREE.BackSide }),
  );
  // seen from inside, so flip the picture back
  ribbon.t.repeat.x = -10;
  rb.position.y = 3.4;
  scene.add(rb);

  board = picture(1024, 420);
  const bm = new THREE.MeshBasicMaterial({ map: board.t, fog: false }),
    bg = new THREE.PlaneGeometry(92, 37.7);
  for (const a of [Math.PI, Math.PI - 1.25, Math.PI + 1.25]) {
    const s = new THREE.Mesh(bg, bm);
    s.position.set(Math.sin(a) * 150, 84, Math.cos(a) * 150);
    s.lookAt(0, 40, 0);
    scene.add(s);
  }
  await breathe();

  // team corners
  for (const s of [0, 1]) {
    const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.85 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(24, 30), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(s ? 46 : -46, 0.15, 0);
    p.receiveShadow = true;
    scene.add(p);
    pads.push(m);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(12.5, 14.5, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }),
    );
    ring.position.y = 0.3;
    scene.add(ring);
    rings.push(ring);
  }

  // spectators bounce in the vertex shader, so a full house costs one draw call
  const pg = Build(2)
    .ball(1.7, 2.6, 1.3, "#ffffff", 0, 3, 0)
    .ball(1.15, 1.3, 1.15, "#c98d63", 0, 6.6, 0)
    .geo();
  const pm = new THREE.MeshLambertMaterial({ vertexColors: true });
  pm.onBeforeCompile = (sh) => {
    sh.uniforms.uT = time;
    sh.uniforms.uC = cheer;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT;uniform float uC;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfloat q=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;transformed.y+=abs(sin(uT*(3.+fract(q)*2.)+q))*(.25+uC*2.4);",
      );
  };
  const seats: [number, number, number, number][] = [];
  for (let r = 0; r < ROWS; r++) {
    const R = STAND + 5 + r * 11,
      n = Math.floor((R * 6.28) / (coarse ? 8.5 : 5.6));
    for (let i = 0; i < n; i++) {
      const a = AISLE + 0.05 + (i / n) * (Math.PI * 2 - AISLE * 2 - 0.1);
      if ((i * 7 + r * 5) % 11 === 0) continue;
      seats.push([Math.sin(a) * R, 7 + r * 7, Math.cos(a) * R, a]);
    }
  }
  crowd = new THREE.InstancedMesh(pg, pm, seats.length);
  crowd.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(seats.length * 3).fill(1), 3);
  crowd.frustumCulled = false;
  const mx = new THREE.Matrix4();
  seats.forEach(([x, y, z, a], i) => {
    crowd.setMatrixAt(i, mx.makeRotationY(a + Math.PI).setPosition(x, y, z));
    crowdSide.push((i * 13) % 7 < 2 ? -1 : x < 0 ? 0 : 1);
  });
  scene.add(crowd);

  // light beams
  const cone = new THREE.ConeGeometry(15, 112, 20, 1, true);
  cone.translate(0, -56, 0);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(
      cone,
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    m.position.set(Math.sin(a) * 80, 110, Math.cos(a) * 80);
    scene.add(m);
    beams.push(m);
  }

  spGeo.setAttribute("position", new THREE.BufferAttribute(sp.pos, 3));
  spGeo.setAttribute("color", new THREE.BufferAttribute(sp.col, 3));
  const pts = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 1.7, vertexColors: true, fog: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  buildBoxes();

  scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x1a2740, 0.55 * Math.PI));
  const sun = new THREE.DirectionalLight(0xffffff, 0.75 * Math.PI);
  sun.position.set(40, 130, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 20, far: 260 });
  sun.shadow.bias = -0.001;
  scene.add(sun);
  await breathe();
  tick();
  setMatch(battle.get().n);
  paintBoard();
  await FP.R.compileAsync(scene, cam);
}
let building: Promise<void> | null = null;
export const prepareArena = () =>
  (building ??= build().catch((e) => {
    // start clean, so the visitor can try again
    building = null;
    scene.clear();
    for (const list of [robots, pads, rings, beams, boxes, crowdSide]) list.length = 0;
    throw e;
  }));

function setMatch(n: number) {
  match = n;
  for (const r of robots) {
    scene.remove(r.g, r.tag);
    r.dispose();
  }
  const teams = pairOf(n).map((i) => TEAMS[i]);
  robots = teams.map(makeRobot);
  robots.forEach((r) => scene.add(r.g, r.tag));
  teams.forEach((t, i) => {
    pads[i].color.set(t.color);
    (rings[i].material as THREE.MeshBasicMaterial).color.set(t.color);
    for (const k of [i, i + 2]) ((beams[k] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(t.color);
  });
  const plain = ["#e2e8f0", "#64748b", "#1e40af", "#D40D3E"];
  crowdSide.forEach((s, i) => crowd.setColorAt(i, tint.set(s < 0 ? plain[i % 4] : teams[s].color)));
  crowd.instanceColor!.needsUpdate = true;
}

/* ---------- each frame ---------- */
export const arrive = () => {
  arrived = performance.now();
  turn = tilt = 0;
};
export function orbit(dx: number, dy: number) {
  turn = Math.max(-1.2, Math.min(1.2, turn - dx * 0.005));
  tilt = Math.max(-0.35, Math.min(0.35, tilt + dy * 0.003));
}

export function frameArena(now: number, dt: number) {
  tuneQuality(dt);
  const { clock: c, landed, hits } = tick(),
    b = battle.get();
  if (match !== c.n) setMatch(c.n);
  if (plan?.hits !== hits) plan = planFight(c.n, hits);
  if (brandVer !== BR.ver) {
    brandVer = BR.ver;
    paintFloor();
    paintRibbon();
  }
  const s = now / 1000;
  time.value = s;
  cheer.value = Math.max(b.result ? 1 : c.rush ? 0.35 : 0, cheer.value - dt * 0.8);

  // robots
  const fight = c.phase === "fight",
    p = poses(plan, c.t);
  robots.forEach((r, i) => {
    const q = p[i],
      won = b.result?.winner === i,
      lost = !!b.result && b.result.winner === 1 - i;
    r.g.position.set(q.x, q.y + (fight ? Math.abs(Math.sin(s * 23 + i)) * 0.12 : 0), q.z);
    r.g.rotation.set(q.roll, q.yaw + (won ? s * 3.4 : 0), lost ? -0.12 : 0);
    r.weapon(s, q.strike, fight || won);
    r.tag.position.set(q.x, 19 + q.y, q.z);
    rings[i].position.set(q.x, 0.3, q.z);
    const k = 1 + Math.sin(s * 4) * 0.04 + (b.side === i ? 0.12 : 0);
    rings[i].scale.set(k, 1, k);
    (rings[i].material as THREE.MeshBasicMaterial).opacity = b.side === i ? 0.95 : 0.4;
  });
  const teams = pairOf(c.n).map((i) => TEAMS[i]);
  // after a pause in the background only the latest hit is worth showing
  const h = landed.at(-1);
  if (h) {
    const x = (p[0].x + p[1].x) / 2,
      z = (p[0].z + p[1].z) / 2;
    spray(x, 5, z, h.kind === "flip" ? 90 : 55, h.kind === "flip" ? 46 : 36, ["#fff3b0", "#ffb020", "#ffffff"]);
    shake = h.kind === "flip" ? 1 : 0.55;
    cheer.value = Math.max(cheer.value, h.kind === "flip" ? 1 : 0.5);
    sfx.hit();
  }

  // gifts land in the team's corner
  for (const e of effects.splice(0)) {
    const x = e.side ? 46 : -46;
    if (e.big) {
      const box = boxes.reduce((a, q) => (q.age > a.age ? q : a));
      box.age = 0;
      box.side = e.side;
    } else spray(x, 2, 0, 16, 26, [teams[e.side].color, "#ffffff", "#FBCA07"], true);
    cheer.value = Math.max(cheer.value, e.big ? 1 : 0.4);
  }
  for (const box of boxes) {
    const was = box.age;
    box.age += dt;
    const live = box.age < 1.5;
    box.m.visible = live;
    if (!live) {
      if (was < 1.5) spray(box.side ? 46 : -46, 6, 0, 110, 44, [teams[box.side].color, "#FBCA07", "#ffffff", "#D40D3E"], true);
      continue;
    }
    const u = Math.min(1, box.age / 0.8),
      hop = box.age > 0.8 ? Math.abs(Math.sin((box.age - 0.8) * 9)) * 5 * (1.5 - box.age) : 0;
    box.m.position.set(box.side ? 46 : -46, 95 * (1 - u * u) + hop, 0);
    box.m.rotation.y = box.age * 2.5;
    box.m.scale.setScalar(1.3);
  }
  if (b.result && b.result.winner !== null && c.left > 3 && Math.random() < dt * 7)
    spray((Math.random() - 0.5) * 90, 60, (Math.random() - 0.5) * 60, 22, 18, [teams[b.result.winner].color, "#ffffff", "#FBCA07"], true);
  moveSparks(dt);
  beams.forEach((m, i) => m.rotation.set(Math.cos(s * 0.5 + i * 1.6) * 0.35 + (i === 1 || i === 2 ? 0.45 : -0.45), 0, Math.sin(s * 0.6 + i) * 0.3 + (i < 2 ? -0.45 : 0.45)));
  if (now - screenAt > 250) {
    screenAt = now;
    paintBoard();
  }

  // camera: from the tunnel up to a wide view that follows the fight
  const tall = view.H > view.W,
    apart = Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z);
  const e = Math.min(1, (now - arrived) / 2600),
    k = 1 - (1 - e) ** 3;
  // far enough back to keep both robots inside the narrower side of the screen
  const fit = (apart / 2 + 14) / (Math.tan((25 * Math.PI) / 180) * (view.W / view.H));
  reach += (Math.max(tall ? 122 : 96, fit) - reach) * Math.min(1, dt * 3);
  const D = reach,
    pitch = (tall ? 0.62 : 0.5) + tilt,
    yaw = Math.sin(s * 0.13) * 0.32 + turn;
  focus.x += ((p[0].x + p[1].x) / 2 - focus.x) * Math.min(1, dt * 2.5);
  focus.z += ((p[0].z + p[1].z) / 2 - focus.z) * Math.min(1, dt * 2.5);
  shake = Math.max(0, shake - dt * 2.6);
  const jx = Math.sin(now * 0.09) * shake * 1.3,
    jy = Math.cos(now * 0.11) * shake * 1.3;
  cam.position.set(
    (focus.x + Math.sin(yaw) * Math.cos(pitch) * D) * k + jx,
    8 + (Math.sin(pitch) * D - 2) * k + jy,
    96 * (1 - k) + (focus.z + Math.cos(yaw) * Math.cos(pitch) * D) * k,
  );
  cam.lookAt(focus.x * k, 6, focus.z * k);
  cam.fov = 72 + (50 - 72) * k;
  cam.aspect = view.W / view.H;
  // the gift tray covers the bottom, so aim a little lower than the middle
  cam.setViewOffset(view.W, view.H, 0, view.H * (tall ? 0.03 : 0.05), view.W, view.H);
  FP.R.shadowMap.needsUpdate = true;
  FP.R.render(scene, cam);
}
