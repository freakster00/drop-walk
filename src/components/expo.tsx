"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useUI } from "@/lib/ui-store";

// The engine and the in-game UI load as their own chunks, straight after the page paints.
const loadUI = () => import("./game-ui");
const GameUI = dynamic(loadUI, { ssr: false });

type Props = { name: string; branded: boolean; note?: string };

/** Drops the visitor straight into the 3D view. The backdrop only shows while the world is being built. */
export function Expo({ name, branded, note }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const started = useUI((s) => s.started);
  const fp = useUI((s) => s.fp);
  const arena = useUI((s) => s.zone === "arena");
  const profileOpen = useUI((s) => !!s.stall);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    (async () => {
      const [engine] = await Promise.all([import("@/engine"), loadUI()]);
      if (gone || !host.current) return;
      stop = engine.mount(host.current);
      await engine.enter(host.current);
    })().catch((e) => {
      console.error(e);
      if (!gone) setFailed(true);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <main className={[branded && "brand", fp && "fp", arena && "in-arena", profileOpen && "prof-open"].filter(Boolean).join(" ")}>
      <div ref={host} />
      {started ? (
        <GameUI />
      ) : (
        <div id="loading" role="status">
          <h1>{name}</h1>
          {failed ? (
            <button className="card" onClick={() => location.reload()}>
              Could not load. Try again
            </button>
          ) : (
            <div id="loadBar" aria-label="Loading" />
          )}
          {note && <small>{note}</small>}
        </div>
      )}
    </main>
  );
}
