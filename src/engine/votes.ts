import * as THREE from "three";
import { stallsOn } from "@/lib/theme";
import { ui } from "@/lib/ui-store";
import { sfx } from "./audio";
import { BR, fitIm } from "./brand";
import { F, fitText, grad, mix } from "./draw";
import { XP } from "./expo3d";
import { EV, realStalls } from "./layout";
import { save, toast } from "./progress";
import { SV } from "./save";
import type { Stall } from "./types";

/* Live votes: server sync, ranking and the vote screens in the 3D world. */
export const VR = EV.voting;
export const projects = realStalls.filter((s) => s.d.type === "student");
export const V: {
  n: Record<string, number>;
  mine: Set<string>;
  mode: any;
  busy: boolean;
  hold: number;
  ver: number;
  show: Record<string, number>;
} = { n: {}, mine: new Set(SV.votes || []), mode: "loading", busy: false, hold: 0, ver: 1, show: {} };
export const votesOf = (s: Stall) => V.n[s.d.id] || 0;
export const ranking = () => projects.map((s, i) => ({ s, i, n: votesOf(s) })).sort((a, b) => b.n - a.n || a.i - b.i);
export const rankOf = (s: Stall) => {
  const n = votesOf(s);
  return n ? 1 + projects.filter((q) => votesOf(q) > n).length : 0;
};
export const plural = (n) => n + (n === 1 ? " vote" : " votes");
export const votesLeft = () =>
  Math.max(0, VR.maxVotes - [...V.mine].filter((id) => projects.some((s) => s.d.id === id)).length);
export const modeText = () =>
  V.mode === "live"
    ? ""
    : V.mode === "loading"
      ? "Connecting to live votes"
      : "Demo mode: votes are saved on this device only";
export function setVotes(j) {
  V.n = j.votes || {};
  if (j.mine) V.mine = new Set(j.mine);
  V.ver++;
  voteUI();
}
export function localVotes() {
  V.mode = "local";
  V.n = {};
  for (const id of V.mine) V.n[id] = 1;
  V.ver++;
  voteUI();
}
export async function pullVotes(me: boolean) {
  try {
    const r = await fetch("/api/votes" + (me ? "?me=1" : ""), { cache: "no-store" });
    if (r.status === 503 || r.status === 404) {
      localVotes();
      return;
    }
    if (!r.ok) throw new Error("votes " + r.status);
    const j = await r.json();
    if (!me && (V.busy || Date.now() < V.hold)) return;
    V.mode = "live";
    setVotes(j);
  } catch (e) {
    if (V.mode === "loading" && me) {
      V.ver++;
      voteUI();
    }
  }
}
export async function castVote(s: Stall) {
  const id = s.d.id,
    on = !V.mine.has(id);
  if (V.busy) return;
  if (!VR.open) {
    toast("Voting is closed");
    return;
  }
  if (V.mode === "loading") {
    toast("Votes are still connecting. Try again");
    pullVotes(true);
    return;
  }
  if (on && !votesLeft()) {
    toast("All " + VR.maxVotes + " votes used. Take one back first");
    return;
  }
  const was = { votes: { ...V.n }, mine: [...V.mine] };
  if (on) V.mine.add(id);
  else V.mine.delete(id);
  V.n = { ...V.n, [id]: Math.max(0, votesOf(s) + (on ? 1 : -1)) };
  V.ver++;
  voteUI();
  if (on) sfx.win();
  else sfx.tap();
  if (V.mode === "local") {
    save();
    return;
  }
  V.busy = true;
  try {
    const r = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, on }),
      }),
      j = await r.json().catch(() => ({}));
    if (r.ok) {
      V.hold = Date.now() + 4000;
      setVotes(j);
      save();
    } else {
      setVotes(was);
      toast(
        (
          {
            limit: "All your votes are used",
            closed: "Voting is closed",
            busy: "Too many votes at once. Try again soon",
          } as Record<string, string>
        )[j.error] || "Vote not saved. Try again",
      );
      if (j.error === "limit") pullVotes(true);
    }
  } catch (e) {
    setVotes(was);
    toast("No connection. Vote not saved");
  }
  V.busy = false;
}
export function drawVoteScreen(g, w, h, t) {
  if (BR.on) {
    g.fillStyle = BR.C.navy;
    g.fillRect(0, 0, w, h);
    g.fillStyle = BR.paper;
    g.fillRect(w - 330, h - 62, 330, 62);
    fitIm(g, "logo", w - 315, h - 56, 300, 50);
  } else grad(g, 0, 0, w, h, "#312e9c");
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = V.mode === "live" ? (t % 1.2 < 0.7 ? "#ff4d4d" : "#7f2b45") : "#94a3b8";
  g.beginPath();
  g.arc(50, 56, 15, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.font = "700 54px " + F;
  g.fillText(V.mode === "live" ? "LIVE VOTES" : "PROJECT VOTES", 84, 58);
  const top = ranking(),
    tot = top.reduce((a, r) => a + r.n, 0);
  g.textAlign = "right";
  g.fillStyle = "#ffd23f";
  g.font = "700 44px " + F;
  g.fillText(plural(tot), w - 36, 58);
  const max = Math.max(1, top[0] ? top[0].n : 1);
  top.slice(0, 5).forEach((r, i) => {
    const id = r.s.d.id,
      y = 108 + i * 68;
    V.show[id] = (V.show[id] || 0) + (r.n - (V.show[id] || 0)) * 0.35;
    g.fillStyle = "rgba(255,255,255,.1)";
    g.beginPath();
    g.roundRect(28, y, w - 56, 58, 16);
    g.fill();
    g.fillStyle = BR.on ? BR.bar : mix(r.s.d.color, "#ffffff", 0.12);
    if (r.n) {
      g.beginPath();
      g.roundRect(28, y, Math.max(70, ((w - 56) * V.show[id]) / max), 58, 16);
      g.fill();
    }
    g.textAlign = "center";
    g.fillStyle = i === 0 && r.n ? "#ffd23f" : "#fff";
    g.font = "700 36px " + F;
    g.fillText(rankOf(r.s) || "–", 62, y + 30);
    g.textAlign = "left";
    g.fillStyle = "#fff";
    g.font = "34px " + F;
    g.fillText(r.s.d.icon || "", 98, y + 30);
    fitText(g, r.s.d.name, 156, y + 30, w - 340, 38);
    g.textAlign = "right";
    g.font = "700 40px " + F;
    g.fillText(r.n, w - 52, y + 30);
  });
  g.textAlign = "center";
  g.fillStyle = "rgba(255,255,255,.9)";
  g.font = "500 28px " + F;
  g.fillText(
    V.mode === "local"
      ? "Demo mode: votes on this device only"
      : VR.open
        ? "Open a project stall to vote"
        : "Voting is closed",
    BR.on ? w / 2 - 150 : w / 2,
    h - 32,
  );
}
export function buildVotes3D() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const tx = new THREE.CanvasTexture(c);
  tx.generateMipmaps = false;
  tx.minFilter = THREE.LinearFilter;
  XP.vote = { g: c.getContext("2d")!, t: tx, m: new THREE.MeshBasicMaterial({ map: tx }), last: 0, ver: 0, until: 0 };
  drawVoteScreen(XP.vote.g, 1024, 512, 0);
}
export const badgeFor = (s) => {
  const k = document.createElement("canvas");
  k.width = 512;
  k.height = BR.on ? 112 : 64;
  const q = new THREE.CanvasTexture(k);
  q.minFilter = THREE.LinearFilter;
  q.generateMipmaps = false;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: q, transparent: true, depthWrite: false }));
  sp.scale.set(BR.on ? 32 : 52, BR.on ? 7 : 6.5, 1);
  sp.position.set(0, s.w > 50 ? 53 : 39, 13);
  s.g.add(sp);
  return (s.badge = { sp, k, q, key: "" });
};
export function frameVotes3D(t, now) {
  let fresh = 0;
  for (const s of realStalls) {
    if (!BR.on && s.d.type !== "student") continue;
    let b = s.badge;
    const on = stallsOn() && s.dist < 230;
    if (b) b.sp.visible = on;
    if (!on) continue;
    if (!b) {
      if (fresh++ > 1) continue;
      b = badgeFor(s);
    }
    const n = votesOf(s),
      r = rankOf(s),
      key = n + "/" + r + "/" + V.mine.has(s.d.id);
    if (b.key === key) continue;
    b.key = key;
    const g = b.k.getContext("2d")!,
      H = b.k.height,
      pj = s.d.type === "student",
      v = (r ? "#" + r + " · " : "") + plural(n) + (V.mine.has(s.d.id) ? " ✓" : "");
    g.clearRect(0, 0, 512, H);
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (BR.on) {
      g.fillStyle = r === 1 ? BR.C.yellow : BR.C.navy;
      g.beginPath();
      g.roundRect(4, 4, 504, 104, 30);
      g.fill();
      g.fillStyle = r === 1 ? BR.C.navy : "#fff";
      fitText(g, s.d.name, 256, pj ? 40 : 58, 470, pj ? 46 : 54);
      if (pj) fitText(g, v, 256, 82, 470, 32, 500);
    } else {
      g.fillStyle = r === 1 ? "#ffd23f" : "#fff";
      g.beginPath();
      g.roundRect(132, 4, 248, 56, 28);
      g.fill();
      g.fillStyle = "#17324d";
      fitText(g, v, 256, 34, 220, 34);
    }
    b.q.needsUpdate = true;
  }
  const q = XP.vote;
  if (q.ver !== V.ver) {
    q.ver = V.ver;
    q.until = now + 1500;
  }
  if (now - q.last > (now < q.until ? 90 : 600)) {
    q.last = now;
    drawVoteScreen(q.g, 1024, 512, t);
    q.t.needsUpdate = true;
  }
}
/** Publishes the current votes to the UI. */
export function voteUI() {
  ui.set({ votes: { n: V.n, mine: [...V.mine], mode: V.mode } });
}
