import * as THREE from "three";
import { brandNow } from "@/lib/theme";
import { FUR, MUZZLE, paintBear, SHIRT, TRIM } from "./bear";
import { SPECIES } from "./critters";

const BULL = !!brandNow()?.cans;
const bearCanvas = document.createElement("canvas");
/** Repaints the bear once the brand's logo has loaded. */
export function dressBear(logo?: Parameters<typeof paintBear>[1]) {
  if (BULL) return;
  bearCanvas.width = 900;
  bearCanvas.height = 1200;
  paintBear(bearCanvas.getContext("2d")!, logo);
  if (MASCOT.tex) MASCOT.tex.needsUpdate = true;
}

/* The 3D mascot, sculpted from simple shapes with its front painted from public/mascot.webp (Red Bull) or bear.ts. */
export const mascotImg = new Image();
export const MASCOT: any = { h: 953, tex: null, mat: null, geo: null, R: null, failed: false };
export function mascotAssets() {
  if (MASCOT.geo) return MASCOT;
  // Shapes are laid out in photo pixels (900x1200, feet at y=1078) so every front vertex maps straight onto the photo.
  const CX = 447,
    FY = 1078,
    own = (hex: string) => new THREE.Color(hex).toArray(),
    RED = BULL ? [0.8, 0.03, 0.07] : own(FUR),
    NAVY = BULL ? [0.13, 0.17, 0.38] : own(brandNow()?.colors.navy ?? "#1e1b4b"),
    WHITE = BULL ? [0.93, 0.94, 0.97] : own(SHIRT),
    PINK = BULL ? [0.98, 0.8, 0.73] : own(MUZZLE),
    CREAM = [0.93, 0.91, 0.78],
    GREY = BULL ? [0.62, 0.63, 0.68] : NAVY,
    BLUE = BULL ? [0.16, 0.25, 0.5] : NAVY,
    CHEST = BULL ? NAVY : own(TRIM),
    SOLE = BULL ? RED : [0.96, 0.97, 0.98];
  const shape = (px, py, pz, rx, ry, rz, o) => {
    const g = new THREE.SphereGeometry(1, o.seg || 28, o.rows || 22),
      p = g.attributes.position as THREE.BufferAttribute,
      e = o.pow || 2;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const n = Math.pow(Math.pow(Math.abs(x), e) + Math.pow(Math.abs(y), e) + Math.pow(Math.abs(z), e), 1 / e);
      x *= rx / n;
      y *= ry / n;
      z *= rz / n;
      if (o.taper) x *= 1 - (o.taper * y) / ry;
      p.setXYZ(i, x, y, z);
    }
    if (o.rot) g.rotateZ(o.rot);
    g.translate(px - CX, FY - py, pz);
    g.computeVertexNormals();
    const N = g.attributes.normal,
      uv = g.attributes.uv,
      bk: number[] = [],
      wt: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const ix = p.getX(i) + CX,
        iy = FY - p.getY(i);
      uv.setXY(i, ix / 900, 1 - iy / 1200);
      bk.push(...(typeof o.col === "function" ? o.col(ix, iy) : o.col));
      const k = Math.min(1, Math.max(0, (0.5 - N.getZ(i)) / 0.25));
      wt.push(!o.photo || !o.photo(ix, iy) ? 1 : k);
    }
    g.setAttribute("aBk", new THREE.Float32BufferAttribute(bk, 3));
    g.setAttribute("aWt", new THREE.Float32BufferAttribute(wt, 1));
    return g;
  };
  const merge = (list, ox, oy) => {
    const out = new THREE.BufferGeometry(),
      idx: number[] = [];
    let base = 0;
    for (const g of list) {
      for (const i of g.index.array) idx.push(i + base);
      base += g.attributes.position.count;
    }
    for (const [n, s] of [
      ["position", 3],
      ["normal", 3],
      ["uv", 2],
      ["aBk", 3],
      ["aWt", 1],
    ] as [string, number][]) {
      const a = new Float32Array(base * s);
      let k = 0;
      for (const g of list) {
        a.set(g.attributes[n].array, k);
        k += g.attributes[n].array.length;
      }
      out.setAttribute(n, new THREE.BufferAttribute(a, s));
    }
    out.setIndex(idx);
    out.translate(-(ox - CX), -(FY - oy), 0);
    list.forEach((g) => g.dispose());
    return out;
  };
  const horn = (s) => {
    const pts = [
      [108, 290, 46],
      [140, 262, 45],
      [158, 225, 40],
      [163, 190, 33],
      [160, 160, 26],
      [153, 140, 17],
    ];
    const c: number[][] = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 2; k++) {
        const q = k / 2,
          a = pts[i],
          b = pts[i + 1];
        c.push(a.map((v, j) => v + (b[j] - v) * q));
      }
    return c.map(([x, y, r]) => shape(449 + s * x, y, -5, r, r, r, { seg: 12, rows: 8, col: CREAM }));
  };
  const ear = (s) => [shape(447 + s * 118, 236, -8, 52, 54, 30, { seg: 18, rows: 12, col: RED }), shape(447 + s * 118, 240, 14, 31, 33, 18, { seg: 14, rows: 10, col: PINK })];
  const all = () => true;
  MASCOT.geo = {
    body: merge(
      [
        shape(444, 735, 0, 160, 150, 112, {
          pow: 3,
          taper: 0.1,
          photo: (x, y) => y > 648 && y < 856,
          col: (x, y) => (y < 680 ? CHEST : y < 702 ? RED : WHITE),
        }),
        shape(444, 862, 0, 158, 62, 106, { pow: 2.6, col: NAVY }),
        shape(362, 890, 0, 80, 62, 88, { pow: 3.2, col: NAVY }),
        shape(538, 890, 0, 76, 62, 88, { pow: 3.2, col: NAVY }),
        shape(350, 945, 0, 44, 40, 46, { seg: 16, rows: 10, col: WHITE }),
        shape(540, 945, 0, 44, 40, 46, { seg: 16, rows: 10, col: WHITE }),
        shape(328, 1006, 32, 83, 70, 112, { pow: 2.3, photo: all, col: (x, y) => (y > 1025 ? SOLE : NAVY) }),
        shape(557, 1008, 32, 88, 70, 112, { pow: 2.3, photo: all, col: (x, y) => (y > 1025 ? SOLE : NAVY) }),
      ],
      CX,
      FY,
    ),
    head: merge(
      [
        shape(451, 350, 0, 138, 150, 128, {
          pow: 2.5,
          photo: (x, y) => y < 414,
          col: (x, y) => (y > (BULL ? 326 : 290) ? RED : x < 443 ? BLUE : GREY),
        }),
        shape(447, 525, 58, 190, 112, 118, { pow: 2.2, photo: all, col: PINK }),
        ...(BULL ? [...horn(-1), ...horn(1)] : [...ear(-1), ...ear(1)]),
      ],
      CX,
      600,
    ),
    armL: merge(
      [
        shape(246, 690, 0, 66, 122, 62, {
          pow: 2.3,
          rot: -0.75,
          photo: (x, y) => x < 298,
          col: (x, y) => (y - x > 445 ? RED : WHITE),
        }),
      ],
      300,
      640,
    ),
    armR: merge(
      [
        shape(652, 692, 0, 66, 126, 62, {
          pow: 2.3,
          rot: 0.68,
          photo: (x, y) => x > 598,
          col: (x, y) => (y + x > 1355 ? RED : WHITE),
        }),
      ],
      594,
      640,
    ),
  };
  if (!BULL && !bearCanvas.width) dressBear();
  const tex = (MASCOT.tex = new THREE.Texture(BULL ? mascotImg : bearCanvas));
  if (!BULL || (mascotImg.complete && mascotImg.naturalWidth)) tex.needsUpdate = true;
  else
    mascotImg.addEventListener("load", () => {
      tex.needsUpdate = true;
    });
  const m = (MASCOT.mat = new THREE.MeshLambertMaterial({ map: tex }));
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute vec3 aBk;attribute float aWt;varying vec3 vBk;varying float vWt;\n" +
      s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBk=aBk;vWt=aWt;");
    s.fragmentShader =
      "varying vec3 vBk;varying float vWt;\n" +
      s.fragmentShader
        .replace("#include <map_fragment>", "diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,vBk,vWt);")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*.3;");
  };
  return MASCOT;
}
export function makeMascot(height) {
  const A = mascotAssets(),
    root = new THREE.Group(),
    rig = new THREE.Group();
  root.add(rig);
  rig.scale.setScalar(height / A.h);
  const part = (g, x, y) => {
    const m = new THREE.Mesh(g, A.mat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    rig.add(m);
    return m;
  };
  root.userData = {
    rig,
    k: height / A.h,
    body: part(A.geo.body, 0, 0),
    head: part(A.geo.head, 0, 478),
    armL: part(A.geo.armL, -147, 438),
    armR: part(A.geo.armR, 147, 438),
  };
  return root;
}
// Positive arm angles lift the arm sideways and up; 0 is the relaxed pose of the photo.
export function poseMascot(root, act, t) {
  const u = root.userData,
    s = Math.sin;
  let l = 0,
    r = 0,
    y = 0,
    rz = 0,
    ry = 0,
    rx = 0,
    hz = s(t * 2) * 0.05,
    hx = 0,
    fl = 0,
    fr = 0;
  if (act === "wave") {
    r = 1.4 + s(t * 9) * 0.3;
    l = 0.08 + s(t * 2) * 0.06;
    rz = s(t * 2) * 0.04;
    hz = 0.1 + s(t * 4.5) * 0.06;
  } else if (act === "cheer") {
    l = 1.5 + s(t * 10) * 0.2;
    r = 1.5 - s(t * 10) * 0.2;
    y = Math.abs(s(t * 5)) * 130;
  } else if (act === "dance") {
    l = 0.75 + s(t * 6) * 0.75;
    r = 0.75 - s(t * 6) * 0.75;
    rz = s(t * 6) * 0.13;
    ry = s(t * 3) * 0.4;
    y = Math.abs(s(t * 6)) * 28;
    hz = -s(t * 6) * 0.14;
  } else if (act === "bow") {
    const b = Math.max(0, s(t * 1.8));
    rx = b * 0.42;
    hx = b * 0.3;
    l = 0.15;
    r = 0.15 + (1 - b) * (1.2 + s(t * 9) * 0.28);
  } else if (act === "clap") {
    l = 0.55;
    r = 0.55;
    fl = fr = -1.15;
    const c = Math.abs(s(t * 7)) * 0.5;
    l -= c;
    r -= c;
    y = Math.abs(s(t * 3.5)) * 22;
    hz = s(t * 3.5) * 0.1;
  } else if (act === "spin") {
    l = r = 1.15 + s(t * 5) * 0.2;
    const q = (t % 3.2) / 3.2;
    ry = q < 0.4 ? (1 - Math.cos((q / 0.4) * Math.PI)) * Math.PI : 0;
    y = q < 0.4 ? s((q / 0.4) * Math.PI) * 90 : 0;
    if (q >= 0.4) r = 1.4 + s(t * 9) * 0.3;
  }
  u.rig.position.y = y * u.k;
  u.rig.rotation.set(rx, ry, rz);
  u.head.rotation.set(hx, 0, hz);
  u.armL.rotation.set(fl, 0, -l);
  u.armR.rotation.set(fr, 0, r);
}
// Renders the same 3D mascot into the 2D canvases (map, catch screen, log).
export function mascotShot(act, t, face) {
  const Q = MASCOT;
  if (Q.failed) return null;
  if (!Q.R) {
    try {
      Q.R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      Q.failed = true;
      return null;
    }
    Q.R.outputColorSpace = THREE.LinearSRGBColorSpace;
    Q.R.setPixelRatio(1);
    Q.R.setSize(480, 600);
    Q.R.setClearColor(0, 0);
    Q.sc = new THREE.Scene();
    Q.m = makeMascot(1);
    Q.sc.add(Q.m);
    Q.sc.add(new THREE.HemisphereLight(0xffffff, 0xb9c4d6, 0.5 * Math.PI));
    const d = new THREE.DirectionalLight(0xffffff, 0.3 * Math.PI);
    d.position.set(1, 2, 3);
    Q.sc.add(d);
    Q.cam = new THREE.OrthographicCamera(-0.52, 0.52, 1.22, -0.08, -5, 5);
    Q.cam.position.set(0, 0, 0);
  }
  poseMascot(Q.m, act, t);
  Q.m.rotation.y = face * 0.3;
  Q.R.render(Q.sc, Q.cam);
  return Q.R.domElement;
}
// x,y = feet position; the mascot stands about 4.4r tall.
export function drawMascot(c: CanvasRenderingContext2D, sp, x, y, r, t, face = 1) {
  const h = r * 4.4;
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,.22)";
  c.beginPath();
  c.ellipse(0, 0, h * 0.23, h * 0.06, 0, 0, 7);
  c.fill();
  const im = mascotShot(SPECIES[sp].act, t, face);
  if (im) c.drawImage(im, -0.52 * h, -1.22 * h, 1.04 * h, 1.3 * h);
  else if (mascotImg.naturalWidth) {
    c.globalCompositeOperation = "multiply";
    c.drawImage(mascotImg, -0.472 * h, -1.13 * h, 0.944 * h, 1.26 * h);
  }
  c.restore();
}
if (BULL) mascotImg.src = "/mascot.webp";
else dressBear();
