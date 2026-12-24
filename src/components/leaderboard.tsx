import * as engine from "@/engine";
import { useUI } from "@/lib/ui-store";
import { Modal } from "./modal";

export default function Leaderboard() {
  const votes = useUI((s) => s.votes);
  const top = engine.ranking();
  const max = Math.max(1, top[0]?.n ?? 1);
  const total = top.reduce((a, r) => a + r.n, 0);
  return (
    <Modal id="lb" label="Leaderboard">
      <div id="lbBox">
        <h2>Leaderboard</h2>
        <p id="lbSub">
          {engine.plural(total)} so far · you have {engine.votesLeft()} of {engine.VR.maxVotes} left
        </p>
        <p id="lbMode">{engine.modeText()}</p>
        <div id="lbList">
          {top.map(({ s, n }) => (
            <button
              key={s.d.id}
              className={"lb-row" + (votes.mine.includes(s.d.id) ? " mine" : "")}
              onClick={() => engine.showStall(s)}
            >
              <span className="lb-r">{engine.rankOf(s) || "–"}</span>
              <span className="lb-t">
                <b>
                  {s.d.icon} {s.d.name}
                </b>
                <span className="lb-bar">
                  <i style={{ width: (n / max) * 100 + "%", background: s.d.color }} />
                </span>
              </span>
              <span className="lb-n">{n}</span>
            </button>
          ))}
        </div>
        <button id="lbClose" onClick={engine.closePanel}>
          Close
        </button>
      </div>
    </Modal>
  );
}
