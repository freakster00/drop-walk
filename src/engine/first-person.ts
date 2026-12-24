import * as THREE from "three";
import { settingsNow, stallsOn } from "@/lib/theme";
import { sfx } from "./audio";
import { BR } from "./brand";
import { openCatch } from "./catch-game";
import { walkTo, spinTotem } from "./actions";
import { crits, SPECIES } from "./critters";
import { canvas, F, line, poly } from "./draw";
import { buildExpo3D, frameExpo3D, XP } from "./expo3d";
import { adAt, stalls, titleStall } from "./layout";
import { drawMini } from "./map-view";
import { makeMascot, poseMascot } from "./mascot";
import { floaters, parts } from "./particles";
import { P, planTo } from "./player";
import { toast } from "./progress";
import { G } from "./save";
import { ctx, rt, slicer, view } from "./state";
import { buildStadium, frameStadium } from "./stadium";
import { openBoard, openDirectory, showStall } from "./stalls";
import type { Critter } from "./types";
import { visitArena } from "./zone";
import { blds, busStop, coins, D, nodes, PAL, roadPaths, ROUTES, segs, totems, trees } from "./world";

/* The walkable 3D view. */
export const FP: any = {
  ready: false,
  yaw: 0,
  pitch: -0.05,
  lastLook: -1e9,
  hold: 0,
  goldVer: -1,
  stepPh: 0,
  ratio: 1,
};
const EYE = 15,
  MASCOT_H = 30,
  tmpV = new THREE.Vector3();
let frame = 0;
export function angTo(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
/** Builds the 3D world in short slices while the welcome screen stays responsive. */
async function build(host: HTMLElement) {
  const coarse = view.coarse,
    breathe = slicer();
  const R = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: "high-performance" });
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  FP.ratio = Math.min(coarse ? 1.5 : 2, devicePixelRatio || 1);
  R.setPixelRatio(FP.ratio);
  R.setSize(view.W, view.H);
  R.domElement.id = "fpcv";
  host.prepend(R.domElement);
  R.shadowMap.enabled = !coarse;
  R.shadowMap.type = THREE.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, view.W / view.H, 1, 5000);
  camera.rotation.order = "YXZ";
  const maxTex = Math.min(4096, R.capabilities.maxTextureSize),
    aniso = R.capabilities.getMaxAnisotropy();
  const mk = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
    const [c, g] = canvas(w, h);
    f(g);
    return c;
  };

  // ground texture: the whole map painted top-down
  const T = coarse ? Math.min(2048, maxTex) : maxTex,
    k = T / 4096;
  const [gcan, gctx] = canvas(T, T);
  const paintGround = (g: CanvasRenderingContext2D) => {
    gcan.width = gcan.height = T;
    g.fillStyle = "#7cc97e";
    g.fillRect(0, 0, T, T);
    const specks = mk(256, 256, (q) => {
      for (let i = 0; i < 728; i++) {
        q.fillStyle = Math.random() < 0.5 ? "rgba(60,150,70,.22)" : "rgba(255,255,255,.16)";
        q.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
      }
    });
    g.fillStyle = g.createPattern(specks, "repeat")!;
    g.fillRect(0, 0, T, T);
    g.scale(k, k);
    for (const p of D.g) {
      poly(g, p);
      g.fillStyle = "#63c46f";
      g.fill();
      g.strokeStyle = "#4aa95a";
      g.lineWidth = 5;
      g.stroke();
    }
    for (const w of D.w) {
      poly(g, w);
      g.fillStyle = "#62c8f2";
      g.fill();
    }
    for (const p of roadPaths) {
      g.fillStyle = "#d9d3b6";
      g.fill(p, "evenodd");
      g.strokeStyle = "#a9a285";
      g.lineWidth = 4;
      g.stroke(p);
    }
    g.strokeStyle = "rgba(255,255,255,.9)";
    g.lineWidth = 2;
    g.setLineDash([22, 26]);
    for (const a of D.axes) {
      line(g, a);
      g.stroke();
    }
    g.setLineDash([]);
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = "rgba(200,80,50,.22)";
    g.lineWidth = 60;
    for (const pl of ROUTES) {
      line(g, pl);
      g.stroke();
    }
  };
  paintGround(gctx);
  await breathe();
  const gtex = new THREE.CanvasTexture(gcan);
  gtex.anisotropy = aniso;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4096, 4096), new THREE.MeshLambertMaterial({ map: gtex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(2048, 0, 2048);
  ground.receiveShadow = true;
  scene.add(ground);
  const outer = new THREE.Mesh(
    new THREE.PlaneGeometry(20000, 20000),
    new THREE.MeshLambertMaterial({ color: 0x7fcf86 }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.set(2048, -0.6, 2048);
  scene.add(outer);

  await breathe();
  // buildings with window texture, made the first time they are switched on
  const wcan = mk(64, 64, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#9fb9d6";
    g.fillRect(14, 18, 36, 28);
    g.fillStyle = "#d8e6f5";
    g.fillRect(14, 18, 36, 6);
    g.fillStyle = "#e3e3e3";
    g.fillRect(0, 60, 64, 4);
  });
  const wtex = new THREE.CanvasTexture(wcan);
  wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping;
  wtex.anisotropy = aniso;
  const mats = PAL.map(([roof, wall]) => [
    new THREE.MeshLambertMaterial({ color: roof }),
    new THREE.MeshLambertMaterial({ color: wall, map: wtex }),
  ]);
  FP.bmeshes = [];
  function wallUV(geo) {
    const p = geo.attributes.position,
      uv = geo.attributes.uv,
      g = geo.groups.find((x) => x.materialIndex === 1);
    if (!g) return;
    for (let i = g.start; i < g.start + g.count; i += 3) {
      const ax = p.getX(i),
        az = p.getZ(i),
        bx = p.getX(i + 1),
        bz = p.getZ(i + 1),
        cx = p.getX(i + 2),
        cz = p.getZ(i + 2);
      let tx = bx - ax,
        tz = bz - az;
      if (Math.hypot(tx, tz) < 1e-3) {
        tx = cx - ax;
        tz = cz - az;
      }
      const l = Math.hypot(tx, tz) || 1;
      tx /= l;
      tz /= l;
      for (let j = 0; j < 3; j++) uv.setXY(i + j, (p.getX(i + j) * tx + p.getZ(i + j) * tz) / 42, p.getY(i + j) / 30);
    }
    uv.needsUpdate = true;
  }
  FP.makeBuildings = () => {
    // one mesh per colour and side instead of one per building
    const bins = mats.map(() => [0, 1].map(() => ({ pos: [] as number[], nor: [] as number[], uv: [] as number[] })));
    for (const b of blds) {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(b.p.map(([x, y]) => new THREE.Vector2(x, -y))), {
        depth: b.h3,
        bevelEnabled: false,
      });
      geo.rotateX(-Math.PI / 2);
      wallUV(geo);
      const p = geo.attributes.position.array,
        n = geo.attributes.normal.array,
        u = geo.attributes.uv.array;
      for (const g of geo.groups) {
        const q = bins[PAL.indexOf(b.c)][g.materialIndex!];
        for (let i = g.start; i < g.start + g.count; i++) {
          q.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
          q.nor.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
          q.uv.push(u[i * 2], u[i * 2 + 1]);
        }
      }
      geo.dispose();
    }
    bins.forEach((two, i) =>
      two.forEach((q, k) => {
        if (!q.pos.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(q.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(q.nor, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(q.uv, 2));
        const m = new THREE.Mesh(g, mats[i][k]);
        m.castShadow = m.receiveShadow = true;
        scene.add(m);
        FP.bmeshes.push(m);
      }),
    );
  };
  // trees as instanced meshes, also made on first use
  FP.treeMeshes = [];
  FP.makeTrees = () => {
    const trunkG = new THREE.CylinderGeometry(0.5, 0.7, 1, 6);
    trunkG.translate(0, 0.5, 0);
    const crownG = new THREE.IcosahedronGeometry(1, 1);
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x8a5a33 }), trees.length);
    const crowns = new THREE.InstancedMesh(
      crownG,
      new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 0 }),
      trees.length,
    );
    const o3 = new THREE.Object3D(),
      col = new THREE.Color();
    const greens = [0x43b35a, 0x4fbf62, 0x3aa556, 0x5cc86a];
    trees.forEach((t, i) => {
      const r = t.r * 0.85;
      o3.position.set(t.x, 0, t.y);
      o3.scale.set(4, 26, 4);
      o3.rotation.set(0, 0, 0);
      o3.updateMatrix();
      trunks.setMatrixAt(i, o3.matrix);
      o3.position.set(t.x, 24 + r * 0.7, t.y);
      o3.scale.set(r, r * 1.1, r);
      o3.rotation.set(0, t.ph, 0);
      o3.updateMatrix();
      crowns.setMatrixAt(i, o3.matrix);
      crowns.setColorAt(i, col.setHex(greens[i % 4]));
    });
    trunks.castShadow = crowns.castShadow = true;
    scene.add(trunks, crowns);
    FP.treeMeshes = [trunks, crowns];
  };

  await breathe();
  // route ribbon
  function ribbon(pl, w, y, uScale) {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    let acc = 0;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i],
        a = pl[Math.max(0, i - 1)],
        b = pl[Math.min(pl.length - 1, i + 1)];
      let tx = b[0] - a[0],
        ty = b[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      let m = 1;
      if (i > 0 && i < pl.length - 1) {
        const d1x = p[0] - a[0],
          d1y = p[1] - a[1],
          l1 = Math.hypot(d1x, d1y) || 1;
        m = 1 / Math.max(0.5, Math.abs((d1x * tx + d1y * ty) / l1));
      }
      const nx = ((-ty * w) / 2) * m,
        ny = ((tx * w) / 2) * m;
      pos.push(p[0] + nx, y, p[1] + ny, p[0] - nx, y, p[1] - ny);
      uv.push(acc / uScale, 0, acc / uScale, 1);
      if (i < pl.length - 1) {
        acc += Math.hypot(pl[i + 1][0] - p[0], pl[i + 1][1] - p[1]);
        const q = i * 2;
        idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const routeMat = new THREE.MeshBasicMaterial({
    color: BR.on ? BR.C.red : 0xff6b4a,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff5a3c,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const pl of ROUTES) {
    scene.add(new THREE.Mesh(ribbon(pl, 40, 0.4, 60), glowMat));
    const m = new THREE.Mesh(ribbon(pl, 19, 0.8, 30), routeMat);
    m.receiveShadow = false;
    scene.add(m);
  }
  const goldMat = new THREE.MeshBasicMaterial({
    color: 0xffc21a,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  FP.gold = new THREE.Mesh(new THREE.BufferGeometry(), goldMat);
  scene.add(FP.gold);
  FP.goldGeo = () => {
    const pos: number[] = [],
      idx: number[] = [],
      uv: number[] = [];
    let q = 0;
    for (const S of segs) {
      const n = S.bins.length,
        A = nodes[S.a],
        ux = S.dx / S.len,
        uy = S.dy / S.len,
        nx = -uy * 9.5,
        ny = ux * 9.5;
      for (let b = 0; b < n; b++)
        if (S.bins[b]) {
          const x0 = A.x + (S.dx * b) / n,
            y0 = A.y + (S.dy * b) / n,
            x1 = A.x + (S.dx * (b + 1)) / n,
            y1 = A.y + (S.dy * (b + 1)) / n,
            u0 = (b * S.len) / n / 30,
            u1 = ((b + 1) * S.len) / n / 30;
          pos.push(x0 + nx, 1, y0 + ny, x0 - nx, 1, y0 - ny, x1 + nx, 1, y1 + ny, x1 - nx, 1, y1 - ny);
          uv.push(u0, 0, u0, 1, u1, 0, u1, 1);
          idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
          q += 4;
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    FP.gold.geometry.dispose();
    FP.gold.geometry = g;
  };
  // junction discs and direction arrows
  const discG = new THREE.CircleGeometry(13, 24);
  discG.rotateX(-Math.PI / 2);
  const discM = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const arrowSh = new THREE.Shape();
  arrowSh.moveTo(0, 10);
  arrowSh.lineTo(9, -2);
  arrowSh.lineTo(3.5, -2);
  arrowSh.lineTo(3.5, -10);
  arrowSh.lineTo(-3.5, -10);
  arrowSh.lineTo(-3.5, -2);
  arrowSh.lineTo(-9, -2);
  arrowSh.closePath();
  const arrowG = new THREE.ShapeGeometry(arrowSh);
  arrowG.rotateX(-Math.PI / 2);
  FP.arrows = [];
  nodes.forEach((n, ni) => {
    if (n.adj.length === 2) return;
    const d = new THREE.Mesh(discG, discM);
    d.position.set(n.x, 1.2, n.y);
    scene.add(d);
    if (n.adj.length < 3) return;
    for (const si of n.adj) {
      const S = segs[si],
        sg = S.a === ni ? 1 : -1,
        ux = (S.dx / S.len) * sg,
        uy = (S.dy / S.len) * sg;
      const m = new THREE.Mesh(
        arrowG,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }),
      );
      m.position.set(n.x + ux * 34, 2, n.y + uy * 34);
      m.rotation.y = Math.atan2(ux, uy) + Math.PI;
      m.userData = { node: ni, seg: si, ux, uy };
      m.visible = false;
      scene.add(m);
      FP.arrows.push(m);
    }
  });

  // coins
  const coinG = new THREE.CylinderGeometry(4.2, 4.2, 1.2, 20);
  coinG.rotateX(Math.PI / 2);
  const coinM = new THREE.MeshLambertMaterial({ color: 0xffc21a, emissive: 0x664400 });
  FP.coins = new THREE.InstancedMesh(coinG, coinM, coins.length);
  FP.coins.castShadow = !coarse;
  FP.coins.frustumCulled = false;
  scene.add(FP.coins);

  // glow sprite texture
  const glowTex = new THREE.CanvasTexture(
    mk(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }),
  );
  // totems
  const gemG = new THREE.OctahedronGeometry(9);
  FP.totems = totems.map((o) => {
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.y);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.8, 34, 8),
      new THREE.MeshLambertMaterial({ color: 0xe7eef6 }),
    );
    pole.position.y = 17;
    pole.castShadow = true;
    const gem = new THREE.Mesh(gemG, new THREE.MeshLambertMaterial({ color: 0x2fb8ff, emissive: 0x0d4f80 }));
    gem.position.y = 46;
    gem.userData.totem = o;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x2fb8ff,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    glow.scale.set(46, 46, 1);
    glow.position.y = 46;
    g.add(pole, gem, glow);
    scene.add(g);
    return { g, gem, glow, o };
  });

  // mascots
  FP.critMap = new Map();
  FP.scene = scene;
  const ringG = new THREE.RingGeometry(11, 14, 32);
  ringG.rotateX(-Math.PI / 2);
  FP.ringG = ringG;

  // signs
  const textSprite = (txt, bg, fg, h) => {
    const c = mk(512, 128, (g) => {
      g.font = "700 56px " + F;
      const w = Math.min(500, g.measureText(txt).width + 60);
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect((512 - w) / 2, 14, w, 100, 40);
      g.fill();
      g.fillStyle = fg;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(txt, 256, 66);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
    s.scale.set(h * 4, h, 1);
    return s;
  };
  const addSign = (txt, x, y, bg, fg) => {
    const s = textSprite(txt, bg, fg, 14);
    s.position.set(x, 44, y);
    scene.add(s);
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 38, 6),
      new THREE.MeshLambertMaterial({ color: 0x55657a }),
    );
    p.position.set(x, 19, y);
    scene.add(p);
  };
  FP.sayTex = SPECIES.map((s) => textSprite(s.say, "#fff", "#17324d", 7).material.map);
  FP.hitG = new THREE.BoxGeometry(22, 36, 18);
  FP.hitG.translate(0, 18, 0);
  FP.hitM = new THREE.MeshBasicMaterial({ visible: false });
  addSign("Bus stop", busStop.x + 30, busStop.y - 10, "#2f80ff", "#fff");
  addSign("Chakupat Marg", 2430, 1560, "#2b7a4b", "#fff");
  addSign("Pulchowk Rd", 650, 850, "#2b7a4b", "#fff");

  await breathe();
  await buildExpo3D(scene, coarse);
  await breathe();
  buildStadium(scene, coarse);
  await breathe();

  // clouds
  FP.clouds = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
      }),
    );
    s.scale.set(500 + Math.random() * 400, 160 + Math.random() * 80, 1);
    s.position.set(Math.random() * 6000 - 1000, 700 + Math.random() * 300, Math.random() * 6000 - 1000);
    scene.add(s);
    FP.clouds.push(s);
  }

  // lights
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x5f9e62, 0.85 * Math.PI);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 0.85 * Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 10, far: 2000 });
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 230, 0);
  scene.add(lamp);
  scene.background = new THREE.Color(0xaedcff);
  scene.fog = new THREE.Fog(0xaedcff, 500, 2600);
  Object.assign(FP, { R, scene, camera, hemi, sun, lamp, mats, raycaster: new THREE.Raycaster() });
  // compile shaders and upload textures now, so entering the expo does not stall
  await breathe();
  // the painted canvas is 64 MB, so drop it once the GPU has its copy and repaint only if the GPU loses it
  const upload = () => {
    R.initTexture(gtex);
    gcan.width = gcan.height = 0;
  };
  upload();
  R.domElement.addEventListener("webglcontextrestored", () => {
    paintGround(gctx);
    gtex.needsUpdate = true;
    upload();
  });
  await breathe();
  await R.compileAsync(scene, camera);
  FP.ready = true;
}
let building: Promise<boolean> | null = null;
/** Resolves to false when the device cannot show 3D. */
export const prepareFP = (host: HTMLElement) =>
  (building ??= build(host).then(
    () => true,
    (e) => {
      console.warn("3D view unavailable", e);
      return false;
    },
  ));

// Lowers the render resolution on devices that cannot keep up. It never goes back up, so it cannot flicker.
let slow = 0,
  seen = 0;
export function tuneQuality(dt: number) {
  if (!dt || (dt >= 0.05 && seen < 30)) return;
  seen++;
  if (dt > 0.024) slow++;
  if (seen < 90) return;
  const min = view.coarse ? 1 : 0.8;
  if (slow > 50 && FP.ratio > min) {
    FP.ratio = Math.max(min, FP.ratio - 0.25);
    FP.R.setPixelRatio(FP.ratio);
  }
  seen = slow = 0;
}
export function fpResize() {
  if (FP.ready) {
    FP.R.setSize(view.W, view.H);
    FP.camera.aspect = view.W / view.H;
    FP.camera.updateProjectionMatrix();
  }
}
function fpProject(x: number, h: number, y: number) {
  const v = tmpV.set(x, h, y).project(FP.camera);
  if (v.z > 1) return null;
  return [((v.x + 1) / 2) * view.W, ((1 - v.y) / 2) * view.H];
}
/** A mascot opens its stall, or the catch game, as set in /admin. */
export function tapMascot(c: Critter) {
  const s = c.stall === undefined ? null : stalls[c.stall];
  if (s && settingsNow().tap === "stall") return showStall(s);
  if (Math.hypot(c.x - P.x, c.y - P.y) < 260) openCatch(c);
  else {
    toast("Get closer to catch it!");
    walkTo(c.x, c.y);
  }
}

export function fpTap(sx: number, sy: number) {
  const rc = FP.raycaster,
    ndc = new THREE.Vector2((sx / view.W) * 2 - 1, -(sy / view.H) * 2 + 1);
  rc.setFromCamera(ndc, FP.camera);
  rc.far = 900;
  const objs = [...FP.critMap.values()]
    .map((o) => o.s)
    .concat(
      FP.arrows.filter((a) => a.visible),
      FP.totems.map((t) => t.gem),
      // hidden stalls must not catch taps meant for what is behind them
      stallsOn() ? XP.hits : XP.hits.filter((o) => !o.userData.stall),
    );
  let hit: any = rc.intersectObjects(objs, false)[0];
  if (hit && hit.object.userData.pool)
    hit = { object: { userData: { stall: hit.object.userData.pool.on[hit.instanceId].stall } } };
  hit = hit || (stallsOn() ? rc.intersectObjects(XP.boxes, false)[0] : undefined);
  if (hit) {
    const u = hit.object.userData;
    if (u.crit) return tapMascot(u.crit);
    if (u.stall && stallsOn()) {
      showStall(u.stall);
      return;
    }
    if (u.ad) {
      const a = adAt(u.ad.ch, performance.now() / 1000);
      const sp = a.stall || titleStall;
      if (sp) showStall(sp);
      else toast(a.title);
      return;
    }
    if (u.arena) {
      visitArena();
      return;
    }
    if (u.live) {
      openBoard();
      return;
    }
    if (u.welcome) {
      openDirectory();
      return;
    }
    if (u.totem) {
      const o = u.totem;
      if (Math.hypot(o.x - P.x, o.y - P.y) < 120) spinTotem(o);
      else walkTo(o.x, o.y);
      return;
    }
    if (u.seg !== undefined) {
      let n = u.node,
        s = u.seg;
      for (let g = 0; g < 200; g++) {
        const S = segs[s],
          o = S.a === n ? S.b : S.a;
        if (nodes[o].adj.length !== 2) {
          planTo(s, S.a === o ? 0 : 1);
          break;
        }
        const ns = nodes[o].adj.find((i) => i !== s);
        n = o;
        s = ns;
      }
      FP.lastLook = -1e9;
      sfx.tap();
      return;
    }
  }
  const o = rc.ray.origin,
    d = rc.ray.direction;
  if (d.y >= -0.002) {
    toast("Tap the ground or the route to walk");
    return;
  }
  const t = -o.y / d.y;
  walkTo(o.x + d.x * t, o.z + d.z * t);
  FP.lastLook = -1e9;
  sfx.tap();
}
export function renderFP(now: number, dt = 0) {
  const t = now / 1000,
    night = G.night,
    { R, scene, camera } = FP;
  tuneQuality(dt);
  if (FP.goldVer !== rt.binsVer) {
    FP.goldGeo();
    FP.goldVer = rt.binsVer;
  }
  // sky & light
  const sky = night ? 0x10204a : 0xaedcff;
  scene.background.setHex(sky);
  scene.fog.color.setHex(sky);
  FP.hemi.intensity = (night ? 0.28 : 0.62) * Math.PI;
  FP.sun.intensity = (night ? 0.12 : 0.6) * Math.PI;
  FP.lamp.intensity = night ? 0.56 * Math.PI : 0;
  for (const cl of FP.clouds) cl.material.opacity = night ? 0.12 : 0.85;
  for (const m of FP.mats) m[1].emissive.setHex(night ? 0x2a2416 : 0x000000);
  FP.sun.position.set(P.x + 500, 900, P.y + 350);
  FP.sun.target.position.set(P.x, 0, P.y);
  FP.lamp.position.set(P.x, 40, P.y);
  if (G.showB && !FP.bmeshes.length) FP.makeBuildings();
  if (G.showT && !FP.treeMeshes.length) FP.makeTrees();
  for (const m of FP.bmeshes) m.visible = G.showB;
  for (const m of FP.treeMeshes) m.visible = G.showT;
  // coins & totems
  {
    const a = FP.coins.instanceMatrix.array;
    let n = 0;
    for (const c of coins) {
      if (c.taken || Math.abs(c.x - P.x) > 1500 || Math.abs(c.y - P.y) > 1500) continue;
      const r = t * 3 + c.ph,
        cs = Math.cos(r),
        sn = Math.sin(r),
        o = n++ * 16;
      a[o] = cs;
      a[o + 1] = 0;
      a[o + 2] = -sn;
      a[o + 3] = 0;
      a[o + 4] = 0;
      a[o + 5] = 1;
      a[o + 6] = 0;
      a[o + 7] = 0;
      a[o + 8] = sn;
      a[o + 9] = 0;
      a[o + 10] = cs;
      a[o + 11] = 0;
      a[o + 12] = c.x;
      a[o + 13] = 7 + Math.sin(r) * 1.2;
      a[o + 14] = c.y;
      a[o + 15] = 1;
    }
    FP.coins.count = n;
    FP.coins.instanceMatrix.needsUpdate = true;
  }
  for (const T of FP.totems) {
    const ready = T.o.cool <= 0;
    T.gem.rotation.y = t * 1.2 + T.o.ph;
    T.gem.position.y = 46 + Math.sin(t * 2 + T.o.ph) * 3;
    T.glow.position.y = T.gem.position.y;
    T.gem.material.color.setHex(ready ? 0x2fb8ff : 0xb07cff);
    T.gem.material.emissive.setHex(ready ? 0x0d4f80 : 0x3a1d70);
    T.glow.material.color.setHex(ready ? 0x2fb8ff : 0xb07cff);
    T.glow.material.opacity = (ready ? 0.55 : 0.3) + Math.sin(t * 3) * 0.1;
  }
  // junction arrows near the player
  for (const a of FP.arrows) {
    const n = nodes[a.userData.node],
      d = Math.hypot(n.x - P.x, n.y - P.y);
    a.visible = d < 110;
    if (a.visible) {
      a.material.opacity = 0.65 + 0.3 * Math.sin(t * 5);
      a.position.y = 2 + Math.abs(Math.sin(t * 4)) * 1.5;
    }
  }
  frameExpo3D(t, now);
  frameStadium(now);
  // critters
  for (const c of crits)
    if (!FP.critMap.has(c)) {
      const g = makeMascot(MASCOT_H),
        s = new THREE.Mesh(FP.hitG, FP.hitM);
      s.userData.crit = c;
      const say = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: FP.sayTex[c.sp], transparent: true, depthWrite: false }),
      );
      say.scale.set(32, 8, 1);
      say.position.y = MASCOT_H + 7;
      g.add(s, say);
      const ring = new THREE.Mesh(
        FP.ringG,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }),
      );
      FP.scene.add(g, ring);
      FP.critMap.set(c, { g, s, say, ring });
    }
  for (const [c, o] of FP.critMap) {
    if (!crits.includes(c)) {
      FP.scene.remove(o.g, o.ring);
      o.say.material.dispose();
      o.ring.material.dispose();
      FP.critMap.delete(c);
      continue;
    }
    o.g.position.set(c.x, 0, c.y);
    // looks down the path, and turns to greet the visitor when they come close
    const dv = Math.hypot(P.x - c.x, P.y - c.y),
      want = c.rot === undefined || dv < 220 ? Math.atan2(P.x - c.x, P.y - c.y) : c.rot,
      turn = Math.atan2(Math.sin(want - o.g.rotation.y), Math.cos(want - o.g.rotation.y));
    o.g.rotation.y += turn * Math.min(1, dt * 4);
    poseMascot(o.g, c.act ?? SPECIES[c.sp].act, t + c.ph);
    o.ring.position.set(c.x, 1.4, c.y);
    const near = Math.hypot(c.x - P.x, c.y - P.y) < 260;
    o.ring.visible = o.say.visible = near;
    o.ring.material.opacity = 0.5 + 0.4 * Math.sin(t * 6);
  }
  for (const s of FP.clouds) {
    s.position.x += 9 * dt;
    if (s.position.x > 5200) s.position.x = -1200;
  }
  // camera
  const bob = P.moving ? Math.sin(P.phase) * 0.9 : 0;
  camera.position.set(P.x, EYE + bob, P.y);
  camera.rotation.set(FP.pitch, -FP.yaw - Math.PI / 2, 0);
  if (R.shadowMap.enabled && frame++ % 2 === 0) R.shadowMap.needsUpdate = true; // moving shadows look the same at half rate
  R.render(scene, camera);
  // 2D overlay on top
  const c = ctx;
  c.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  c.clearRect(0, 0, view.W, view.H);
  for (const p of parts) {
    const s = fpProject(p.x, 18, p.y);
    if (!s) continue;
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(s[0], s[1], p.r * 1.4, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  c.textAlign = "center";
  for (const f of floaters) {
    const s = fpProject(f.x, 22 + ((f.oy ?? f.y) - f.y), f.oy ?? f.y);
    if (!s) continue;
    c.globalAlpha = Math.max(0, f.life);
    c.font = "700 22px " + F;
    c.lineWidth = 6;
    c.strokeStyle = "#fff";
    c.strokeText(f.txt, s[0], s[1]);
    c.fillStyle = f.color;
    c.fillText(f.txt, s[0], s[1]);
  }
  c.globalAlpha = 1;
  if (night) {
    c.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 60; i++) {
      const x = (i * 137.5) % view.W,
        y = (i * 53.3) % (view.H * 0.35);
      if (Math.sin(t * 1.5 + i) > 0.2) {
        c.beginPath();
        c.arc(x, y, 1.1, 0, 7);
        c.fill();
      }
    }
  }
  // compass strip
  {
    const cw = Math.min(300, view.W - 40),
      x0 = view.W / 2 - cw / 2,
      y0 = view.W < 700 ? 118 : 86,
      brg = ((((FP.yaw * 180) / Math.PI + 90) % 360) + 360) % 360;
    c.fillStyle = "rgba(255,255,255,.92)";
    c.beginPath();
    c.roundRect(x0, y0, cw, 30, 15);
    c.fill();
    c.save();
    c.beginPath();
    c.rect(x0 + 8, y0, cw - 16, 30);
    c.clip();
    for (let d = -90; d <= 90; d += 15) {
      const a = Math.round((brg + d) / 15) * 15,
        off = a - brg;
      const x = view.W / 2 + (off * cw) / 180;
      const lbl = ({ 0: "N", 90: "E", 180: "S", 270: "W", 360: "N" } as Record<number, string>)[
        ((a % 360) + 360) % 360
      ];
      c.fillStyle = lbl ? (lbl === "N" ? "#ff5a3c" : "#17324d") : "rgba(23,50,77,.4)";
      if (lbl) {
        c.font = "700 14px " + F;
        c.fillText(lbl, x, y0 + 20);
      } else c.fillRect(x - 1, y0 + 11, 2, 8);
    }
    c.restore();
    c.fillStyle = "#ff5a3c";
    c.beginPath();
    c.moveTo(view.W / 2 - 6, y0 + 30);
    c.lineTo(view.W / 2 + 6, y0 + 30);
    c.lineTo(view.W / 2, y0 + 24);
    c.fill();
  }
  // nearby critter prompt
  {
    let near: Critter | null = null,
      nd = 1e9;
    for (const cr of crits) {
      const d = Math.hypot(cr.x - P.x, cr.y - P.y);
      if (d < nd) {
        nd = d;
        near = cr;
      }
    }
    if (near && nd < 260) {
      const host = near.stall !== undefined && settingsNow().tap === "stall" ? stalls[near.stall].d.name : "";
      const txt = host
        ? view.W < 700
          ? "Tap " + SPECIES[near.sp].n + " to open " + host
          : SPECIES[near.sp].n + " welcomes you to " + host + " — tap to open it"
        : view.W < 700
          ? SPECIES[near.sp].n + " nearby — tap it!"
          : SPECIES[near.sp].n + " is nearby — tap it to catch!";
      c.font = "700 15px " + F;
      const w = c.measureText(txt).width + 32,
        y = view.H - (view.W < 700 ? 100 : 120);
      c.fillStyle = "rgba(255,255,255,.95)";
      c.beginPath();
      c.roundRect(view.W / 2 - w / 2, y - 18, w, 34, 17);
      c.fill();
      c.fillStyle = "#17324d";
      c.fillText(txt, view.W / 2, y + 5);
    }
  }
  drawMini(t);
}
