import { useState } from "react";
import * as engine from "@/engine";
import { Modal } from "./modal";

export default function MascotLog() {
  const [{ caught, metres, explored }] = useState(engine.logStats);
  return (
    <Modal id="dex" label="Mascot log">
      <div id="dexBox">
        <h2>Mascot log</h2>
        <p>
          {caught.filter(Boolean).length} of {caught.length} mascots found · {metres} m walked · {explored}% of the
          route explored
        </p>
        <div id="dexGrid">
          {engine.SPECIES.map((s, i) => (
            <div className="dx" key={s.n}>
              <canvas
                width={192}
                height={192}
                ref={(c) => {
                  if (c) engine.drawLogCard(c, i, caught[i] > 0);
                }}
              />
              <b>{caught[i] ? s.n : "???"}</b>
              <span>{caught[i] ? `Caught ×${caught[i]} · ${s.txt}` : "Not found yet"}</span>
            </div>
          ))}
        </div>
        <button id="dexClose" onClick={engine.closePanel}>
          Back to the map
        </button>
      </div>
    </Modal>
  );
}
