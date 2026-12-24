import * as THREE from "three";
import { stallsOn } from "@/lib/theme";
import { BR, brandCans, drawBrandAtlas, refreshBrand } from "./brand";
import { buildCrowd, frameCrowd } from "./crowd";
import { drawAd, drawStallFace, fitText, F, grad, mix } from "./draw";
import { adAt, boards, EV, gantries, stalls } from "./layout";
import { glowMat3 } from "./materials";
import { poseMascot } from "./mascot";
import { Build, DARK, MET, modelMesh, WHT } from "./models";
import { P } from "./player";
import { framePools, makePool, matAt } from "./pools";
import { slicer, view } from "./state";
import { buildVotes3D, frameVotes3D } from "./votes";

/* The exhibition in 3D: stalls, arches, big screens. */
export const XP: any = { screens: [], hits: [], boxes: [], lastAd: 0 };
export async function buildExpo3D(scene: THREE.Scene, coarse: boolean) {
  const breathe = slicer();
  const UV = {
    fascia: [0, 416 / 512, 1, 1],
    poster: [0, 112 / 512, 1, 416 / 512],
    counter: [0, 0, 320 / 512, 112 / 512],
    blade: [320 / 512, 0, 1, 112 / 512],
  };
  const face = (list, w, h, uv, x, y, z, ry = 0) => {
    const g = new THREE.PlaneGeometry(w, h),
      u = g.attributes.uv as THREE.BufferAttribute,
      [a, b, c, d] = uv;
    u.setXY(0, a, d);
    u.setXY(1, c, d);
    u.setXY(2, a, b);
    u.setXY(3, c, b);
    g.rotateY(ry);
    g.translate(x, y, z);
    list.push(g);
  };
  const join = (list) => {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    let n = 0;
    for (const g of list) {
      pos.push(...g.attributes.position.array);
      uv.push(...g.attributes.uv.array);
      for (const i of g.index.array) idx.push(i + n);
      n += g.attributes.position.count;
      g.dispose();
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    o.setIndex(idx);
    return o;
  };
  const bodyM = glowMat3(new THREE.MeshLambertMaterial({ vertexColors: true }), ".32"),
    bodyG: Record<string, THREE.BufferGeometry> = {},
    faceG: Record<string, THREE.BufferGeometry> = {};
  const body = (veh, col) => {
    if (BR.on) col = BR.C.red;
    const k = veh + col;
    if (bodyG[k]) return bodyG[k];
    const b = Build(),
      dk = BR.on ? BR.C.navy : mix(col, "#000814", 0.45),
      wl = BR.on ? "#e6ebf2" : mix(col, "#ffffff", 0.7),
      fl = BR.on ? "#cfd8e3" : mix(col, "#ffffff", 0.55);
    if (veh) {
      b.box(66, 1, 46, "#e8edf3", 0, 0.5, 0)
        .box(66, 0.4, 3, col, 0, 1, 21.5)
        .cyl(20, 21.5, 3.4, DARK, 0, 2.4, 4)
        .cyl(19, 19, 0.5, "#f8fafc", 0, 4.2, 4)
        .ring(20.4, 0.35, col, 0, 4, 4, Math.PI / 2)
        .box(64, 38, 2, DARK, 0, 20, -21.5);
      for (const x of [-32, 32])
        b.box(2, 42, 2, MET, x, 21, -20).box(2, 36, 2, MET, x, 18, 14).box(1.4, 1.4, 34, MET, x, 36.5, -3);
      b.box(66, 2, 2, MET, 0, 36.5, 14).box(66, 2, 2, MET, 0, 41, -20);
      for (const x of [-22, -7, 8, 23])
        b.cyl(1, 1.6, 2.6, DARK, x, 34.6, 14, 0.4).cyl(1.5, 1.5, 0.3, "#fff7cc", x, 33.3, 13.5, 0.4);
      for (const x of [-27, -15, 15, 27])
        b.cyl(0.4, 0.4, 8, "#d4a72c", x, 5, 20).ball(0.8, 0.8, 0.8, "#d4a72c", x, 9.3, 20);
      for (const x of [-21, 21]) b.bar([x - 6, 8.4, 20], [x + 6, 8.4, 20], 0.35, "#b91c1c");
    } else {
      b.box(42, 1, 26, "#e8edf3", 0, 0.5, 0)
        .box(40, 0.3, 24, fl, 0, 1.1, 0)
        .box(41, 30, 1, WHT, 0, 15, -12.4)
        .box(1, 30, 14, wl, -20.4, 15, -5.6)
        .box(1, 30, 14, wl, 20.4, 15, -5.6);
      for (const x of [-20.3, 20.3]) b.box(1, 30, 1, MET, x, 15, 12.3);
      b.box(43, 1.2, 27, dk, 0, 30.4, 0)
        .box(43, 8.4, 1, dk, 0, 29, 12.6)
        .box(18, 9, 5, WHT, -9, 5.4, 7)
        .box(19, 0.8, 6, dk, -9, 10.2, 7)
        .cyl(5.4, 6, 8, WHT, 10, 5, 3)
        .cyl(5.7, 5.7, 0.6, col, 10, 9.2, 3);
      for (const x of [-13, 0, 13]) b.cyl(1.1, 1.1, 0.4, "#fff7cc", x, 29.6, 4);
      b.box(0.8, 0.8, 13, MET, 20.4, 29.2, 18.6);
    }
    return (bodyG[k] = b.geo());
  };
  const faces = (veh) => {
    if (faceG[veh]) return faceG[veh];
    const l: any[] = [];
    if (BR.on) {
      veh ? face(l, 60, 30, UV.poster, 0, 21, -20.3) : face(l, 39, 23, UV.poster, 0, 13.5, -11.8);
      return (faceG[veh] = join(l));
    }
    if (veh) {
      face(l, 60, 30, UV.poster, 0, 21, -20.3);
      face(l, 64, 9, UV.fascia, 0, 43, 15.2);
      face(l, 18, 9, UV.blade, -24, 43, -22.6, Math.PI);
      face(l, 17, 9.5, UV.blade, 33.4, 25, 14, Math.PI / 2);
      face(l, 17, 9.5, UV.blade, -33.4, 25, 14, -Math.PI / 2);
    } else {
      face(l, 39, 23, UV.poster, 0, 13.5, -11.8);
      face(l, 42.6, 8, UV.fascia, 0, 29, 13.2);
      face(l, 17.6, 6.4, UV.counter, -9, 5.6, 9.6);
      face(l, 13, 7.6, UV.blade, 20.6, 25.2, 18.6, Math.PI / 2);
      face(l, 13, 7.6, UV.blade, 20.2, 25.2, 18.6, -Math.PI / 2);
    }
    return (faceG[veh] = join(l));
  };
  const K = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024],
    A = {
      fas: K(0, 0, 1024, 192),
      wall: K(0, 192, 512, 374),
      cnt: K(512, 192, 512, 192),
      blade: K(512, 384, 512, 300),
      can: K(512, 684, 160, 340),
      wel: K(0, 566, 512, 128),
    },
    outG: Record<string, THREE.BufferGeometry> = {};
  let brandM: any = null;
  if (BR.on) {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    BR.ag = c.getContext("2d")!;
    drawBrandAtlas(BR.ag);
    BR.at = new THREE.CanvasTexture(c);
    BR.at.anisotropy = 8;
    brandM = new THREE.MeshBasicMaterial({ map: BR.at });
  }
  const outer = (veh) => {
    if (outG[veh]) return outG[veh];
    const l: any[] = [],
      H = Math.PI / 2;
    if (veh) {
      face(l, 64, 10, A.fas, 0, 42.5, 15.4);
      face(l, 64, 10, A.fas, 0, 42.5, 13, Math.PI);
      face(l, 64, 38, A.wall, 0, 20, -22.7, Math.PI);
      for (const x of [-33.5, 33.5]) {
        face(l, 17, 10, A.blade, x, 25, 14, x > 0 ? H : -H);
        face(l, 17, 10, A.blade, x - Math.sign(x) * 0.3, 25, 14, x > 0 ? -H : H);
      }
      for (const x of [-30.9, 30.9]) face(l, 13, 28, A.can, x * 0.8, 20, -20.2);
    } else {
      face(l, 42.6, 8, A.fas, 0, 29, 13.25);
      face(l, 41, 30, A.wall, 0, 15, -13, Math.PI);
      face(l, 17.8, 8, A.cnt, -9, 5.6, 9.65);
      face(l, 13, 7.8, A.blade, 20.65, 25.2, 18.6, H);
      face(l, 13, 7.8, A.blade, 20.15, 25.2, 18.6, -H);
      face(l, 14, 29.6, A.can, 20.98, 15, -5.6, H);
      face(l, 14, 29.6, A.can, -20.98, 15, -5.6, -H);
    }
    return (outG[veh] = join(l));
  };
  const hitM = new THREE.MeshBasicMaterial({ visible: false }),
    hitG: Record<string, THREE.BufferGeometry> = {
      true: new THREE.BoxGeometry(66, 46, 48).translate(0, 23, 0),
      false: new THREE.BoxGeometry(42, 33, 38).translate(0, 16.5, 5),
    };
  const groups: Record<string, any> = {},
    outs: Record<string, any[]> = {};
  for (const s of stalls) {
    await breathe();
    const veh = s.d.display === "vehicle",
      g = new THREE.Group();
    g.position.set(s.x, 0, s.y);
    g.rotation.y = s.rot;
    const bk = BR.on ? veh + "" : veh + s.d.color,
      mx = matAt(s.x, 0, s.y, s.rot, 1),
      it = { x: s.x, y: s.y, mx, stall: s };
    (groups[bk] = groups[bk] || { g: body(veh, s.d.color), l: [] }).l.push(it);
    if (BR.on) (outs[`${veh}`] = outs[`${veh}`] || []).push(it);
    const fm = new THREE.Mesh(faces(veh), new THREE.MeshBasicMaterial({ color: mix(s.d.color, "#ffffff", 0.5) }));
    const m = modelMesh(s.d);
    if (veh) {
      m.position.set(0, 4.4, 4);
      if (["scooter", "motorbike", "ebike", "charger"].includes(s.d.model!)) m.scale.setScalar(1.35);
      // small things such as a phone fill the turntable too
      else if (s.d.model !== "can" && !["car", "suv", "rickshaw"].includes(s.d.model!)) m.scale.setScalar(2.6);
    } else m.position.set(10, 9.5, 3);
    s.g = g;
    const h = new THREE.Mesh(hitG[String(veh)], hitM);
    h.userData.stall = s;
    g.add(fm, m, h);
    scene.add(g);
    XP.boxes.push(h);
    for (const o of [fm, m]) {
      o.userData.stall = s;
      if ((o as THREE.Mesh).isMesh) XP.hits.push(o);
    }
    s.g = g;
    s.fm = fm;
    s.m = m;
    s.my = m.position.y;
    s.tex = null;
  }
  const far = coarse ? 620 : 900;
  for (const k in groups) {
    const q = makePool(scene, groups[k].g, bodyM, groups[k].l, far, !coarse);
    XP.hits.push(q!.m);
  }
  if (BR.on) {
    for (const k in outs) XP.hits.push(makePool(scene, outer(k === "true"), brandM, outs[k], far)!.m);
    brandCans(scene, coarse);
  }
  buildVotes3D();
  // ad screens: three shared animated pictures
  XP.ch = [0, 1, 2].map(() => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 384;
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return { c, g: c.getContext("2d")!, t, m: new THREE.MeshBasicMaterial({ map: t }) };
  });
  XP.ch.forEach((q, i) => drawAd(q.g, { ...adAt(i, performance.now() / 1000), stall: null }, 0, 0, 768, 384, 0));
  const wel = document.createElement("canvas");
  wel.width = 1024;
  wel.height = 256;
  {
    const g = wel.getContext("2d")!;
    grad(g, 0, 0, 1024, 256, "#5b2be0");
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 46px " + F;
    g.fillText("WELCOME TO", 512, 66);
    fitText(g, EV.name, 512, 148, 940, 96);
    g.fillStyle = "#ffd23f";
    fitText(g, EV.tagline, 512, 216, 920, 34, 500);
  }
  const welM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(wel) });
  const screen = (o, w, h, y, both, mat?) => {
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.y);
    g.rotation.y = o.rot;
    const b = Build();
    if (both) {
      for (const x of [-w / 2 - 2, w / 2 + 2]) {
        b.box(3, y + h / 2 + 3, 3, MET, x, (y + h / 2 + 3) / 2, 0).box(7, 2, 7, DARK, x, 1, 0);
      }
    } else for (const x of [-w / 4, w / 4]) b.box(3, y, 3, MET, x, y / 2, -2);
    b.box(w + 3, h + 3, 2, DARK, 0, y, 0).box(w + 4, 1, 2.6, "#ffc21a", 0, y + h / 2 + 2, 0);
    const bm = new THREE.Mesh(b.geo(), bodyM);
    bm.castShadow = true;
    g.add(bm);
    for (const s of both ? [1, -1] : [1]) {
      const pg = new THREE.PlaneGeometry(w, h);
      if (BR.on && o.welcome) {
        const u = pg.attributes.uv as THREE.BufferAttribute,
          [a, b, c, d] = A.wel;
        u.setXY(0, a, d);
        u.setXY(1, c, d);
        u.setXY(2, a, b);
        u.setXY(3, c, b);
      }
      const p = new THREE.Mesh(pg, BR.on && o.welcome ? brandM : mat || XP.ch[o.ch].m);
      p.position.set(0, y, s * 1.2);
      if (s < 0) p.rotation.y = Math.PI;
      p.userData[o.live ? "live" : mat ? "welcome" : "ad"] = o.live || mat ? 1 : o;
      g.add(p);
      XP.hits.push(p);
    }
    scene.add(g);
    XP.screens.push({ g, o });
  };
  for (const o of gantries) {
    await breathe();
    o.welcome
      ? screen(o, 60, 15, 45, true, welM)
      : o.live
        ? screen(o, 62, 31, 54, true, XP.vote.m)
        : screen(o, 46, 23, 50, true);
  }
  for (const o of boards) {
    await breathe();
    screen(o, 88, 44, 66, false, o.live ? XP.vote.m : null);
  }
  buildCrowd(scene, coarse);
}
export function frameExpo3D(t, now) {
  if (BR.on) refreshBrand();
  let built = false;
  framePools();
  const far = view.coarse ? 430 : 620,
    shown = stallsOn();
  for (const s of stalls) {
    const d = Math.hypot(s.x - P.x, s.y - P.y);
    s.dist = d;
    s.g.visible = shown && d < far;
    if (!s.g.visible) continue;
    s.m.visible = d < far * 0.72;
    if (s.m.userData.rig) {
      if (d < 260) poseMascot(s.m, "wave", t + s.i);
    } else {
      s.m.rotation.y = t * 0.5 + s.i;
      if (s.d.model === "drone") s.m.position.y = s.my! + 1.5 + Math.sin(t * 2 + s.i) * 0.8;
    }
  }
  frameVotes3D(t, now);
  // draw at most one stall picture per frame, nearest first, so walking stays smooth
  let next: any = null;
  for (const s of stalls) if (!s.tex && s.dist < 340 && (!next || s.dist < next.dist)) next = s;
  if (next) {
    next.tex = new THREE.CanvasTexture(drawStallFace(next.d));
    next.tex.anisotropy = 4;
    next.fm.material.map = next.tex;
    next.fm.material.color.set("#ffffff");
    next.fm.material.needsUpdate = true;
    built = true;
  }
  for (const s of stalls)
    if (s.tex && s.dist > 520) {
      s.tex.dispose();
      s.tex = null;
      s.fm.material.map = null;
      s.fm.material.color.set(mix(s.d.color, "#ffffff", 0.5));
      s.fm.material.needsUpdate = true;
    }
  for (const s of XP.screens) s.g.visible = Math.hypot(s.o.x - P.x, s.o.y - P.y) < 1300;
  if ((!built || now - XP.lastAd > 400) && now - XP.lastAd > 90) {
    XP.lastAd = now;
    XP.turn = ((XP.turn || 0) + 1) % 3;
    const i = XP.turn,
      q = XP.ch[i],
      e = t % 6,
      cur = adAt(i, t);
    if (e < 0.6) {
      const k = 1 - Math.pow(1 - e / 0.6, 3),
        prev = adAt(i, t - 6);
      drawAd(q.g, prev, -768 * k, 0, 768, 384, t);
      drawAd(q.g, cur, 768 * (1 - k), 0, 768, 384, t);
    } else drawAd(q.g, cur, 0, 0, 768, 384, t);
    q.t.needsUpdate = true;
  }
  frameCrowd(t, Math.min(0.05, XP.dt || 0));
}
