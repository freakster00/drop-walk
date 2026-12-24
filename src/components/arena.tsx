import { type CSSProperties, useRef } from "react";
import { GIFTS, TEAMS, type Team } from "@/data/robowars";
import * as engine from "@/engine";
import { type Side, useBattle } from "@/lib/battle-store";
import { giftOf, pairOf, teamsOf } from "@/lib/robowars";
import { useUI } from "@/lib/ui-store";
import { GiftIcon, giftName } from "./gift-icons";

const num = (n: number) => n.toLocaleString("en-US");
const paint = (t: Team) => ({ "--team": t.color, "--on": t.trim }) as CSSProperties;
const useTeams = () => teamsOf(useBattle((s) => Math.max(0, s.n)));

function Top() {
  const { phase, left, rush } = useBattle((s) => s);
  const coins = useUI((s) => s.hud.coins);
  return (
    <div className="ar-top">
      <button className="ar-exit" onClick={engine.leaveArena}>
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 5l-7 7 7 7" />
        </svg>
        Expo
      </button>
      <div className={"ar-clock" + (rush ? " rush" : "")}>
        <b>{phase === "result" ? "Full time" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</b>
        <span>{phase === "result" ? "Robo Wars" : phase === "intro" ? "Starts in" : rush ? "Double points" : "Time left"}</span>
      </div>
      <div className="ar-coins" title="Your coins">
        <span className="ico coin" />
        {num(coins)}
      </div>
    </div>
  );
}

function Tug() {
  const teams = useTeams();
  const score = useBattle((s) => s.score);
  const side = useBattle((s) => s.side);
  const pop = useBattle((s) => s.pop);
  const top = useBattle((s) => s.top);
  // the 60s keep the first hit from throwing the bar to one end
  const share = Math.max(18, Math.min(82, ((score[0] + 60) / (score[0] + score[1] + 120)) * 100));
  return (
    <section className="ar-tug" aria-label={`${teams[0].name} ${score[0]}, ${teams[1].name} ${score[1]}`}>
      <div className="ar-names">
        {teams.map((t, i) => (
          <span key={t.id} style={paint(t)}>
            {t.name}
            {side === i && <i>Your team</i>}
          </span>
        ))}
      </div>
      <div className="ar-bar">
        <div className="ar-fill" style={{ ...paint(teams[0]), width: share + "%" }}>
          <b>{num(score[0])}</b>
        </div>
        <div className="ar-fill" style={paint(teams[1])}>
          <b>{num(score[1])}</b>
        </div>
        <div className="ar-clash" style={{ left: share + "%" }}>
          <svg aria-hidden viewBox="0 0 24 24">
            <path d="M13.5 1 5 13.5h5.5L9 23l10-13.5h-6z" fill="#FBCA07" stroke="#071427" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      <div className="ar-fans">
        {top.map((fans, i) => (
          <ol key={i} aria-label={"Top supporters of " + teams[i].name}>
            {fans.map((f, k) => (
              <li key={f.who} className={f.who === "You" ? "you" : ""}>
                <i>{k + 1}</i>
                <span>{f.who}</span>
                <b>{num(f.points)}</b>
              </li>
            ))}
          </ol>
        ))}
      </div>
      {pop && (
        <div key={pop.id} className={"ar-pop s" + pop.side} style={paint(teams[pop.side])}>
          {pop.flip ? "Flip! " : "Hit "}+{pop.points}
        </div>
      )}
    </section>
  );
}

function Feed() {
  const teams = useTeams();
  const feed = useBattle((s) => s.feed);
  const big = useBattle((s) => s.big);
  const bigGift = big && giftOf(big.gift);
  return (
    <>
      <div className="ar-feed" role="log">
        {feed.map((f) => (
          <div key={f.id} className="ar-sent" style={paint(teams[f.side])}>
            <span>
              <b>{f.who}</b>
              <small>sent {giftName(f.gift)}</small>
            </span>
            <GiftIcon id={f.gift} />
            {f.n > 1 && <em key={f.n}>x{f.n}</em>}
          </div>
        ))}
      </div>
      {big && bigGift && (
        <div key={big.id + big.n} className="ar-big" style={paint(teams[big.side])}>
          <GiftIcon id={big.gift} />
          <span>
            <b>{giftName(big.gift)}</b>
            <small>
              {big.who} for {teams[big.side].name}
            </small>
          </span>
        </div>
      )}
    </>
  );
}

function Pick() {
  const teams = useTeams();
  const n = useBattle((s) => s.n);
  return (
    <section className="ar-panel" aria-label="Choose your team">
      <h2>Which team are you backing?</h2>
      <div className="ar-pick">
        {teams.map((t, i) => (
          <button key={n + t.id} style={paint(t)} onClick={() => engine.backTeam(i as Side)}>
            <strong>{t.name}</strong>
            <span className="ar-from">{t.from}</span>
            <span className="ar-stats">
              {Object.entries({ [t.weaponName]: t.stats.power, Speed: t.stats.speed, Armour: t.stats.armour }).map(([k, v]) => (
                <span key={k}>
                  {k}
                  <i style={{ "--v": v + "%" } as CSSProperties} />
                </span>
              ))}
            </span>
            <span className="ar-go">Back this team</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Tray({ side }: { side: Side }) {
  const team = useTeams()[side];
  const coins = useUI((s) => s.hud.coins);
  const { phase, given, rush, combo, mode, left } = useBattle((s) => s);
  const open = phase === "fight";
  return (
    <section className="ar-panel" aria-label="Send a gift" style={paint(team)}>
      <div className="ar-head">
        <span className="ar-chip">{team.name}</span>
        <span className="ar-given">{open ? `You gave ${num(given)} ${given === 1 ? "point" : "points"}` : `Gifts open in ${left}`}</span>
        {!given && (
          <button className="ar-link" onClick={engine.changeTeam}>
            Change team
          </button>
        )}
      </div>
      <div className="ar-gifts">
        {GIFTS.map((g) => {
          const n = combo?.gift === g.id ? combo.n : 0;
          return (
            <button
              key={g.id}
              className={"ar-gift" + (g.big ? " big" : "") + (!open || coins < g.cost ? " off" : "")}
              aria-label={`${giftName(g.id)}, ${g.cost ? g.cost + " coins" : "free"}, ${g.points * (rush ? 2 : 1)} points`}
              onClick={() => engine.sendGift(g.id)}
            >
              <span key={n} className={n ? "hop" : ""}>
                <GiftIcon id={g.id} />
              </span>
              <strong>{giftName(g.id)}</strong>
              <small>
                {g.cost ? (
                  <>
                    <span className="ico coin" />
                    {num(g.cost)}
                  </>
                ) : (
                  "Free"
                )}
              </small>
              {n > 1 && <em key={"c" + n}>x{n}</em>}
            </button>
          );
        })}
      </div>
      <p className="ar-note">
        {mode === "local"
          ? "Demo mode: gifts count on this device only."
          : mode === "offline"
            ? "Reconnecting to the match."
            : "Coins are earned in the expo, never bought."}
      </p>
    </section>
  );
}

function Result() {
  const teams = useTeams();
  const { n, result, score, side, left } = useBattle((s) => s);
  const next = pairOf(n + 1).map((i) => TEAMS[i].name);
  const winner = result && result.winner !== null ? teams[result.winner] : null;
  return (
    <section className="ar-panel ar-result" aria-live="polite" style={winner ? paint(winner) : undefined}>
      {result ? (
        <>
          <h2>{winner ? `${winner.name} wins` : "It is a draw"}</h2>
          <p className="ar-final">
            {num(Math.max(...score))} to {num(Math.min(...score))}
          </p>
          {side !== null && (
            <p className="ar-reward">
              <span className="ico coin" />+{result.reward} coins {side === result.winner ? "for backing the winner" : "for taking part"}
            </p>
          )}
        </>
      ) : (
        <h2>Counting the last gifts</h2>
      )}
      <p className="ar-next">
        Next: {next[0]} vs {next[1]} in {left}
      </p>
    </section>
  );
}

export default function Arena() {
  const phase = useBattle((s) => s.phase);
  const side = useBattle((s) => s.side);
  const drag = useRef<[number, number] | null>(null);
  return (
    <div id="arena">
      <div
        className="ar-look"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          engine.lookArena(e.clientX - drag.current[0], e.clientY - drag.current[1]);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <header className="ar-hud">
        <Top />
        <Tug />
      </header>
      <footer className="ar-foot">
        <Feed />
        {phase === "result" ? <Result /> : side === null ? <Pick /> : <Tray side={side} />}
      </footer>
    </div>
  );
}
