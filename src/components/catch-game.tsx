import * as engine from "@/engine";
import { attachCatch } from "@/engine";

const run = () => {
  engine.closeCatch();
  engine.toast("You got away safely");
};

export default function CatchGame({ name }: { name: string }) {
  return (
    <div className="modal on" id="catch">
      <canvas id="catchCv" ref={attachCatch} />
      <div id="catchTop">
        <div className="card" id="cName">
          {name}
        </div>
        <button className="card" id="cRun" onClick={run}>
          Run away
        </button>
      </div>
      <div className="card" id="cTip">
        Flick the ball up at the mascot · throw when the ring is small
      </div>
    </div>
  );
}
