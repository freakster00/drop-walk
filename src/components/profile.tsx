import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { StallData } from "@/data/types";
import * as engine from "@/engine";
import { attachHero } from "@/engine";
import { useUI } from "@/lib/ui-store";
import { Cross } from "./icons";

const safeUrl = (u?: string) => {
  if (!u) return null;
  try {
    const q = new URL(u, location.href);
    return ["https:", "http:", "mailto:", "tel:"].includes(q.protocol) ? q.href : null;
  } catch {
    return null;
  }
};

function VoteBar({ stall }: { stall: StallData }) {
  const votes = useUI((s) => s.votes);
  const project = engine.projects.find((s) => s.d.id === stall.id);
  if (!project) return null;
  const mine = votes.mine.includes(stall.id),
    rank = engine.rankOf(project),
    { open, maxVotes } = engine.VR,
    note = engine.modeText();
  return (
    <div id="pfVote" className="on">
      <div id="pfVoteT">
        <span id="pfVoteN">{engine.plural(votes.n[stall.id] || 0)}</span>
        <span id="pfVoteR">
          {rank ? `Rank ${rank} of ${engine.projects.length} · ` : ""}
          {engine.votesLeft()} of {maxVotes} votes left
        </span>
      </div>
      <button id="pfVoteB" aria-pressed={mine} disabled={!open} onClick={() => engine.castVote(project)}>
        {!open ? "Voting closed" : mine ? "Voted. Undo" : "Vote"}
      </button>
      {note && <span id="pfVoteM">{note}</span>}
    </div>
  );
}

function Details({ d }: { d: StallData }) {
  const links = (d.links ?? []).flatMap((l) => {
    const href = safeUrl(l.url);
    return href ? [{ label: l.label || href, href }] : [];
  });
  const pictures = [d.image, ...(d.gallery ?? [])].flatMap((u) => safeUrl(u) ?? []);
  const specs = Object.entries(d.specs ?? {});
  return (
    <div id="pfBody">
      <p className="pf-by">
        {d.by}
        {d.sample && <span className="pf-sample">Sample listing</span>}
      </p>
      {links.length > 0 && (
        <div className="pf-links">
          {links.map((l, i) => (
            <a
              key={l.label + l.href}
              className={i ? "" : "main"}
              href={l.href}
              {...(l.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
            >
              {l.label}
            </a>
          ))}
        </div>
      )}
      {d.about && <p className="pf-about">{d.about}</p>}
      {pictures.length > 0 && (
        <div className="pf-gal">
          {pictures.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- stall owners can link pictures from any site
            <img key={src} src={src} alt={d.name} loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />
          ))}
        </div>
      )}
      {specs.length > 0 && (
        <dl className="pf-specs">
          {specs.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {!!d.points?.length && (
        <>
          <h3>Highlights</h3>
          <ul className="pf-points">
            {d.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </>
      )}
      {!!d.team?.length && (
        <>
          <h3>Team</h3>
          <div className="pf-team">
            {d.team.map((p) => (
              <span key={p}>{p}</span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Stays mounted so it can slide in at once, and keeps the last stall on show while it slides out. */
export function Profile() {
  const open = useUI((s) => s.stall);
  const stamp = useUI((s) => s.stamp);
  const [shown, setShown] = useState<StallData | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  if (open && open !== shown) setShown(open);
  const d = open ?? shown;
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [d]);

  const colors = d ? ({ "--c": d.color, "--cd": engine.mix(d.color, "#000814", 0.5) } as CSSProperties) : undefined;
  return (
    <section id="prof" className={open ? "on" : ""} style={colors} aria-label="Stall profile" inert={!open}>
      <button id="pfClose" aria-label="Close" onClick={engine.hideStall}>
        <Cross />
      </button>
      <div id="pfScroll" ref={scroll}>
        <div id="pfHero">
          <canvas id="pfCv" ref={attachHero} />
          <div id="pfKind">{d && (d.kind || engine.KIND[engine.kindOf(d)])}</div>
          <h2 id="pfName">{d?.name}</h2>
          <p id="pfTag">{d?.tagline}</p>
          {stamp && (
            <span id="pfStamp" className="on">
              {stamp}
            </span>
          )}
        </div>
        {d && <VoteBar stall={d} />}
        {d && <Details d={d} />}
      </div>
      <div id="pfBar">
        <button onClick={engine.walkToStall}>Walk there</button>
        <button onClick={engine.jumpToStall}>Jump there</button>
        <button onClick={engine.nextStall}>Next stall</button>
      </div>
    </section>
  );
}
