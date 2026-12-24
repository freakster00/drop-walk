import * as THREE from "three";
import type { Team } from "@/data/robowars";
import { canvas, F, mix } from "../draw";
import { Build } from "../models";

/* The fighting robots. They face +x and are about 16 units long. */
const STEEL = "#cbd5e1",
  DARK = "#1b2230",
  HOT = "#e2e8f0";
const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555c66 });

export type Robot = {
  g: THREE.Group;
  /** Turns the weapon. `strike` is 0 at rest and 1 at the moment of impact. */
  weapon: (t: number, strike: number, on: boolean) => void;
  tag: THREE.Sprite;
  dispose: () => void;
};

const teeth = (b, r: number, n: number, w: number) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.box(1.5, 1.1, w, "#f8fafc", Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a + 0.5);
  }
  return b;
};

export function makeRobot(team: Team): Robot {
  const { color, trim, weapon } = team,
    light = mix(color, "#ffffff", 0.35),
    low = weapon === "flipper" || weapon === "crusher";
  const b = Build();
  // hull: a wedge with bolted armour
  b.side(
    low
      ? [[-7, 1.2], [-7.4, 4.6], [-4.5, 6.2], [2, 5.6], [6, 1.6], [5.4, 1]]
      : [[-7, 1.2], [-7.4, 5], [-5, 6.4], [2.6, 5.8], [4.6, 3.6], [4.4, 1.2]],
    8.6,
    color,
    0.35,
  );
  b.box(8.6, 0.5, 5.6, trim, -2, 6.2, 0, 0, 0, -0.07);
  b.box(3, 0.7, 3.4, light, -3.2, 6.6, 0, 0, 0, -0.07);
  for (const z of [-1, 1]) {
    b.box(12.4, 2.6, 1, trim, -1.2, 3, z * 4.8);
    b.box(11, 0.5, 1.1, light, -1.4, 3.7, z * 4.85);
    for (const x of [-6, -2.6, 0.8, 3.8]) b.cyl(0.28, 0.28, 0.3, STEEL, x, 2.6, z * 5.4, Math.PI / 2);
    for (const x of [-4.6, 2.4]) b.wheel(x, z * 6.4, 2.4, 1.9);
    b.box(1, 0.8, 0.9, "#fff7cc", low ? 3 : 4.3, low ? 4.6 : 4.4, z * 2.6);
    b.cyl(0.45, 0.6, 2, DARK, -7.4, 4.4, z * 2.2, 0, 0, Math.PI / 2);
  }
  b.bar([-6, 6, -3], [-6.6, 11, -3], 0.12, DARK).ball(0.4, 0.4, 0.4, "#ef4444", -6.6, 11.1, -3);

  const w = Build(),
    pivot = new THREE.Group();
  let move: Robot["weapon"];
  if (weapon === "spinner") {
    b.box(4, 0.8, 2.4, DARK, 5.4, 2, 0).cyl(1.3, 1.3, 2.2, STEEL, 7, 2.6, 0);
    w.box(2.1, 1, 14, HOT, 0, 0, 0).box(2.9, 1.5, 1.8, color, 0, 0, 6.4).box(2.9, 1.5, 1.8, color, 0, 0, -6.4).cyl(1.5, 1.5, 1.3, DARK, 0, 0.3, 0);
    pivot.position.set(7, 3.4, 0);
    move = (t, _, on) => void (pivot.rotation.y = t * (on ? 34 : 4));
  } else if (weapon === "drum") {
    for (const z of [-1, 1]) b.box(5.4, 1.6, 0.9, DARK, 5.6, 2.8, z * 4.1);
    w.cyl(2.1, 2.1, 7, STEEL, 0, 0, 0, Math.PI / 2);
    for (const z of [-2.2, 0, 2.2]) for (const s of [-1, 1]) w.box(1.4, 1, 1.4, color, 0, s * 2.2, z);
    pivot.position.set(7, 2.8, 0);
    move = (t, _, on) => void (pivot.rotation.z = -t * (on ? 30 : 4));
  } else if (weapon === "saw") {
    for (const z of [-1, 1]) b.box(6, 1.3, 0.7, DARK, 5.6, 4, z * 1.4, 0, 0, 0.12);
    w.cyl(3.7, 3.7, 0.7, HOT, 0, 0, 0, Math.PI / 2).cyl(1.5, 1.5, 1.1, color, 0, 0, 0, Math.PI / 2);
    teeth(w, 3.9, 12, 0.7);
    pivot.position.set(7.4, 4.3, 0);
    move = (t, _, on) => void (pivot.rotation.z = -t * (on ? 28 : 4));
  } else if (weapon === "hammer") {
    for (const z of [-1, 1]) b.box(3, 3, 0.8, DARK, -2.4, 7.4, z * 1.5);
    w.box(11.5, 0.9, 0.9, STEEL, 5.6, 0, 0).box(2.4, 4.2, 2.8, DARK, 11, 0, 0).box(2.6, 1, 3, color, 11, -2, 0).box(2.6, 1, 3, color, 11, 2, 0);
    pivot.position.set(-2.4, 8.2, 0);
    move = (_, k) => void (pivot.rotation.z = 1.9 - 2.35 * k);
  } else if (weapon === "flipper") {
    w.side([[0, 0], [0.4, 0.9], [8, -2.2], [8.4, -2.8]], 7.6, STEEL, 0.15).box(6.4, 0.3, 1.2, color, 4, -0.5, 2, 0, 0, -0.36).box(6.4, 0.3, 1.2, color, 4, -0.5, -2, 0, 0, -0.36);
    pivot.position.set(0.6, 3.6, 0);
    move = (_, k) => void (pivot.rotation.z = 1.05 * k);
  } else {
    for (const z of [-1, 1]) b.box(5, 1, 1.2, STEEL, 6.4, 1.4, z * 2.6);
    w.box(7, 1.6, 1.8, color, 3.4, 0.4, 0, 0, 0, 0.1).box(1.7, 4.6, 1.5, STEEL, 7, -1.4, 0, 0, 0, 0.22).box(2.6, 1, 2.6, DARK, 1.4, 1.2, 0);
    pivot.position.set(0.8, 6, 0);
    move = (t, k, on) => void (pivot.rotation.z = 0.75 + (on ? Math.sin(t * 3) * 0.07 : 0) - 0.95 * k);
  }

  const g = new THREE.Group(),
    hull = new THREE.Mesh(b.geo(), shiny),
    arm = new THREE.Mesh(w.geo(), shiny);
  pivot.add(arm);
  hull.castShadow = arm.castShadow = true;
  const body = new THREE.Group();
  body.scale.setScalar(1.25);
  body.add(hull, pivot);
  g.add(body);

  const [c, q] = canvas(512, 96);
  q.font = "700 50px " + F;
  const tw = Math.min(490, q.measureText(team.name).width + 60);
  q.fillStyle = color;
  q.beginPath();
  q.roundRect((512 - tw) / 2, 8, tw, 80, 14);
  q.fill();
  q.fillStyle = trim;
  q.textAlign = "center";
  q.textBaseline = "middle";
  q.fillText(team.name, 256, 51);
  const map = new THREE.CanvasTexture(c),
    tm = new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false }),
    tag = new THREE.Sprite(tm);
  tag.scale.set(26, 4.9, 1);
  tag.renderOrder = 5;
  return {
    g,
    weapon: move!,
    tag,
    dispose: () => {
      hull.geometry.dispose();
      arm.geometry.dispose();
      map.dispose();
      tm.dispose();
    },
  };
}
