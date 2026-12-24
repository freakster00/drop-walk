"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useUI } from "@/lib/ui-store";

// The engine and the in-game UI share a chunk that loads after the welcome screen is on the page.
const loadEngine = () => import("@/engine");
const GameUI = dynamic(() => import("./game-ui"), { ssr: false });

type Props = { name: string; tagline: string; sponsor: { name: string; logo: string; note: string } | null };

export function Expo({ name, tagline, sponsor }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const splash = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "entering" | "failed">("idle");
  const started = useUI((s) => s.started);
  const fp = useUI((s) => s.fp);
  const profileOpen = useUI((s) => !!s.stall);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    loadEngine().then(
      (engine) => {
        if (gone || !host.current) return;
        stop = engine.mount(host.current);
        engine.attachSplash(splash.current);
        engine.prepare(host.current);
      },
      () => setStatus("failed"),
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  const enter = async () => {
    if (status === "failed") return location.reload();
    setStatus("entering");
    try {
      await (await loadEngine()).enter(host.current!);
    } catch (e) {
      console.error(e);
      setStatus("failed");
    }
  };

  return (
    <main className={[sponsor && "brand", fp && "fp", profileOpen && "prof-open"].filter(Boolean).join(" ")}>
      <div ref={host} />
      {started ? (
        <GameUI />
      ) : (
        <div className="modal on" id="splash">
          <div>
            <canvas ref={splash} id="splashCv" width={440} height={340} />
            {sponsor && (
              // eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing to optimise
              <img id="spLogo" src={sponsor.logo} alt={sponsor.name} width={1125} height={180} fetchPriority="high" />
            )}
            <h1 id="evName">{name}</h1>
            <p>{tagline} Tap any stall to open its profile and collect a stamp.</p>
            <button id="go" onClick={enter} disabled={status === "entering"}>
              {status === "entering"
                ? "Opening the doors…"
                : status === "failed"
                  ? "Could not load. Try again"
                  : "Enter the expo"}
            </button>
            {sponsor && <small id="spNote">{sponsor.note}</small>}
          </div>
        </div>
      )}
    </main>
  );
}
