import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import * as engine from "@/engine";
import { attachMini } from "@/engine";
import { clockAt, teamsOf } from "@/lib/robowars";
import { serverNow } from "@/lib/server-clock";
import { useUI } from "@/lib/ui-store";
import * as Icon from "./icons";

const vars = (v: Record<string, string>) => v as CSSProperties;

function Round({
  id,
  label,
  onClick,
  pressed,
  dim,
  children,
}: {
  id: string;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  dim?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      className={(id === "bag" ? "btn" : "card btn") + (pressed === undefined ? "" : " tog")}
      aria-label={label}
      aria-pressed={pressed}
      style={dim ? { opacity: 0.45 } : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Stats() {
  const hud = useUI((s) => s.hud);
  return (
    <div className="hud" id="top">
      <div className="card" id="player">
        <div id="face" />
        <div>
          <div id="lvl">Level {hud.level} Explorer</div>
          <div id="xpbar">
            <div id="xpfill" style={{ width: hud.xp + "%" }} />
          </div>
        </div>
      </div>
      <div id="stats">
        <div className="card pill" title="Coins">
          <span className="ico coin" />
          {hud.coins}
        </div>
        <div className="card pill" title="Balls">
          <span className="ico ball" />
          {hud.balls}
        </div>
        <div className="card pill" title="Mascots caught">
          <span className="ico crit" />
          {hud.mascots}
        </div>
        <div className="card pill" title="Route explored">
          <span className="ico walk" style={vars({ "--p": hud.explored + "%" })} />
          {hud.explored}%
        </div>
      </div>
    </div>
  );
}

function VoteCard() {
  const votes = useUI((s) => s.votes);
  const top = engine
    .ranking()
    .slice(0, 3)
    .filter((r) => r.n);
  const live = votes.mode === "live";
  return (
    <button
      className={"card" + (live ? " live" : "")}
      id="lbCard"
      aria-label="Open leaderboard"
      onClick={engine.openBoard}
    >
      <span id="lbTop">{live ? "Live votes" : "Votes"}</span>
      {top.map((r) => (
        <span className="lb-m" key={r.s.d.id}>
          <i>{engine.rankOf(r.s)}</i>
          <span>{r.s.d.name}</span>
          <b>{r.n}</b>
        </span>
      ))}
      {!top.length && <span className="lb-m0">No votes yet. Be the first</span>}
    </button>
  );
}

function RoboPill() {
  const [c, setClock] = useState(() => clockAt(serverNow()));
  useEffect(() => {
    const t = setInterval(() => setClock(clockAt(serverNow())), 1000);
    return () => clearInterval(t);
  }, []);
  const [a, b] = teamsOf(c.n);
  return (
    <button id="robo" onClick={engine.enterArena}>
      <strong>Robo Wars{c.phase === "fight" && <i>Live</i>}</strong>
      <span>
        {a.name} vs {b.name}
      </span>
    </button>
  );
}

function NearStall() {
  const near = useUI((s) => s.near);
  return (
    <button
      id="visit"
      className={near ? "on" : ""}
      style={near ? vars({ "--c": near.color }) : undefined}
      onClick={engine.visitNear}
      tabIndex={near ? 0 : -1}
    >
      <span>{near?.icon}</span>
      <span id="visitN">{near?.name}</span>
    </button>
  );
}

function WalkButton({ id, label, dir, children }: { id: string; label: string; dir: number; children: ReactNode }) {
  const stop = () => engine.holdWalk(0);
  return (
    <button
      className="card btn"
      id={id}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        engine.holdWalk(dir);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
    >
      {children}
    </button>
  );
}

export function Hud() {
  const fp = useUI((s) => s.fp);
  const showB = useUI((s) => s.showB);
  const showT = useUI((s) => s.showT);
  const snd = useUI((s) => s.snd);
  const hint = useUI((s) => s.hint);
  return (
    <>
      <Stats />
      <canvas
        id="mini"
        ref={attachMini}
        aria-label="Minimap"
        onPointerDown={(e) => engine.miniTap(e.clientX, e.clientY)}
      />
      <div id="cards">
        <VoteCard />
        <RoboPill />
      </div>
      <div id="side">
        <Round id="bIn" label="Zoom in" onClick={() => engine.zoom(1.3)}>
          <Icon.Plus />
        </Round>
        <Round id="bOut" label="Zoom out" onClick={() => engine.zoom(1 / 1.3)}>
          <Icon.Minus />
        </Round>
        <Round id="bBld" label="Buildings" pressed={showB} onClick={engine.toggleBuildings}>
          <Icon.Building />
        </Round>
        <Round id="bTree" label="Trees" pressed={showT} onClick={engine.toggleTrees}>
          <Icon.Tree />
        </Round>
        <Round id="bNight" label="Day or night" onClick={engine.toggleNight}>
          <Icon.Moon />
        </Round>
        <Round id="bSnd" label={snd ? "Sound off" : "Sound on"} dim={!snd} onClick={engine.toggleSound}>
          <Icon.Sound />
        </Round>
      </div>
      <div className="hud" id="bottom">
        <Round id="bView" label={fp ? "Switch to map view" : "Switch to first-person view"} onClick={engine.toggleView}>
          <span id="bViewTxt">{fp ? "Map" : "3D"}</span>
        </Round>
        <Round id="bCenter" label="Follow explorer" onClick={engine.recenter}>
          <Icon.Target />
        </Round>
        <Round id="bDir" label="All stalls" onClick={engine.openDirectory}>
          <Icon.Shop />
        </Round>
        <Round id="bag" label="Mascot log" onClick={engine.openLog}>
          <Icon.Bag />
        </Round>
        <Round id="bAuto" label="Auto explore" onClick={engine.autoExplore}>
          <Icon.Walk />
        </Round>
      </div>
      <div id="pad">
        <WalkButton id="bFwd" label="Walk forward" dir={1}>
          <Icon.Up />
        </WalkButton>
        <WalkButton id="bBack" label="Walk back" dir={-1}>
          <Icon.Down />
        </WalkButton>
      </div>
      <div className="card" id="hint" style={{ opacity: hint ? 1 : 0, pointerEvents: "none" }}>
        Tap a stall to open it · tap the ground to walk · W/S or ↑/↓ walk · A/D turn · drag to look around
      </div>
      <NearStall />
    </>
  );
}
