"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useUI } from "@/lib/ui-store";
import { Curtain } from "./curtain";
import { Hud } from "./hud";
import { Profile } from "./profile";

const Directory = dynamic(() => import("./directory"));
const Leaderboard = dynamic(() => import("./leaderboard"));
const MascotLog = dynamic(() => import("./mascot-log"));
const CatchGame = dynamic(() => import("./catch-game"));

const loadArena = () => import("./arena");
const Arena = dynamic(loadArena);

export default function GameUI() {
  const panel = useUI((s) => s.panel);
  const catching = useUI((s) => s.catching);
  const arena = useUI((s) => s.zone === "arena");
  const entering = useUI((s) => s.curtain?.to === "arena");
  const toast = useUI((s) => s.toast);
  useEffect(() => {
    if (entering) loadArena();
  }, [entering]);
  return (
    <>
      {arena ? <Arena /> : <Hud />}
      <Curtain />
      <Profile />
      {panel === "directory" && <Directory />}
      {panel === "board" && <Leaderboard />}
      {panel === "log" && <MascotLog />}
      {catching && <CatchGame name={catching} />}
      <div className={"card" + (toast.on ? " on" : "")} id="toast" role="status">
        {toast.text}
      </div>
    </>
  );
}
