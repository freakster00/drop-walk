import { useDeferredValue, useState } from "react";
import { EXPO } from "@/data/expo";
import { getSponsor } from "@/data/sponsors";
import * as engine from "@/engine";
import { Modal } from "./modal";

const TABS = [
  ["all", "All"],
  ["student", "Students"],
  ["partner", "Partners"],
  ["vehicle", "Vehicles"],
] as const;
const note = getSponsor(EXPO.event.sponsor)?.note;
const rows = engine.realStalls.map((s) => ({
  s,
  kind: engine.kindOf(s.d),
  text: [s.d.name, s.d.tagline, s.d.by, s.d.about].join(" ").toLowerCase(),
  tint: engine.mix(s.d.color, "#ffffff", 0.8),
}));

export default function Directory() {
  const [kind, setKind] = useState<string>("all");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const got = rows.filter((r) => engine.VISITED[r.s.d.id]).length;
  const show = rows.filter((r) => (kind === "all" || r.kind === kind) && r.text.includes(q));
  return (
    <Modal id="dirx" label="All stalls">
      <div id="dirBox">
        <div id="dirTop">
          <h2>All stalls</h2>
          <p id="dirSub">
            {got} of {rows.length} stamps collected
          </p>
          <div id="dirTrack">
            <div id="dirBar" style={{ width: (rows.length ? (got / rows.length) * 100 : 0) + "%" }} />
          </div>
          <input
            id="dirQ"
            type="search"
            placeholder="Search stalls"
            aria-label="Search stalls"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div id="dirTabs">
            {TABS.map(([k, label]) => (
              <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div id="dirList">
          {show.map(({ s, tint }) => (
            <button className="dir-row" key={s.d.id} onClick={() => engine.showStall(s)}>
              <span className="dir-ic" style={{ background: tint }}>
                {s.d.icon || "•"}
              </span>
              <span className="dir-t">
                <b>{s.d.name}</b>
                <small>{s.d.tagline || s.d.by}</small>
              </span>
              {engine.VISITED[s.d.id] && <span className="dir-ok">Visited</span>}
            </button>
          ))}
          {!show.length && <p className="dir-none">No stalls match. Try another word.</p>}
          {note && <small id="dirNote">{note}</small>}
        </div>
        <button id="dirClose" onClick={engine.closePanel}>
          Close
        </button>
      </div>
    </Modal>
  );
}
