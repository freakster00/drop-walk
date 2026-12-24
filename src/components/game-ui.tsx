"use client";

import dynamic from "next/dynamic";
import { useUI } from "@/lib/ui-store";
import { Hud } from "./hud";
import { Profile } from "./profile";

const Directory = dynamic(() => import("./directory"));
const Leaderboard = dynamic(() => import("./leaderboard"));
const MascotLog = dynamic(() => import("./mascot-log"));
const CatchGame = dynamic(() => import("./catch-game"));

export default function GameUI() {
  const panel = useUI((s) => s.panel);
  const catching = useUI((s) => s.catching);
  const toast = useUI((s) => s.toast);
  return (
    <>
      <Hud />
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
