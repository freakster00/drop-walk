import { type CSSProperties, useEffect, useRef, useState } from "react";
import { GIFTS, TEAMS, type Team } from "@/data/robowars";
import * as engine from "@/engine";
import { bubbles, popBubble, type Side, useBattle } from "@/lib/battle-store";
import { giftOf, pairOf, teamsOf } from "@/lib/robowars";
import { useUI } from "@/lib/ui-store";
import { GiftIcon, giftName } from "./gift-icons";

const num = (n: number) => n.toLocaleString("en-US");
const short = (n: number) => (n >= 10000 ? Math.round(n / 1000) + "k" : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n));
const paint = (t: Team) => ({ "--team": t.color, "--on": t.trim }) as CSSProperties;
const useTeams = () => teamsOf(useBattle((s) => Math.max(0, s.n)));
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Crest({ team, size = 40 }: { team: Team; size?: number }) {
  return (
    <span className="ar-crest" style={{ ...paint(team), "--s": size + "px" } as CSSProperties} aria-hidden>
      {initials(team.name)}
    </span>
  );
}

function Coin() {
  return <span className="ico coin" aria-hidden />;
}

/** Counts up to `value` instead of jumping. */
function useTween(value: number, ms = 600) {
  const [shown, setShown] = useState(value);
  const at = useRef(value);
  useEffect(() => {
    const from = at.current,
      t0 = performance.now();
    if (from === value) return;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms),
        v = from + (value - from) * (1 - (1 - p) ** 3);
      at.current = v;
      setShown(Math.round(v));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/** The score, with a "+points" readout that adds up while gifts keep arriving. */
function Score({ value, side }: { value: number; side: Side }) {
  const shown = useTween(value);
  const last = useRef(value);
  const [gain, setGain] = useState<{ d: number; k: number } | null>(null);
  useEffect(() => {
    const d = value - last.current;
    last.current = value;
    if (d <= 0) {
      if (d < 0) setGain(null);
      return;
    }
    setGain((g) => ({ d: (g?.d ?? 0) + d, k: (g?.k ?? 0) + 1 }));
    const t = setTimeout(() => setGain(null), 1100);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className={"ar-score s" + side}>
      <b>{num(shown)}</b>
      {gain && (
        <em key={gain.k} className="ar-gain">
          +{num(gain.d)}
        </em>
      )}
    </div>
  );
}

function Clock() {
  const { phase, left, rush } = useBattle((s) => s);
  const tag = phase === "result" ? "Full time" : phase === "intro" ? "Starts in" : rush ? "2× points" : "Live";
  return (
    <div className={"ar-clock " + (phase === "result" ? "done" : phase === "intro" ? "wait" : rush ? "rush" : "live")}>
      <b>{phase === "result" ? "FT" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</b>
      <span>
        {phase === "fight" && <i aria-hidden />}
        {tag}
      </span>
    </div>
  );
}

function Board() {
  const teams = useTeams();
  const { score, side, pop, top } = useBattle((s) => s);
  // the 60s keep the first gift from throwing the bar to one end
  const share = Math.max(8, Math.min(92, ((score[0] + 60) / (score[0] + score[1] + 120)) * 100));
  const lead = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
  return (
    <section className="ar-board" aria-label={`${teams[0].name} ${score[0]}, ${teams[1].name} ${score[1]}`}>
      <div className="ar-row">
        {teams.map((t, i) => (
          <div key={t.id} className={"ar-team s" + i + (lead === i ? " lead" : "")} style={paint(t)}>
            <Crest team={t} />
            <span>
              <strong>{t.name}</strong>
              <small>{side === i ? "Your team" : t.from}</small>
            </span>
          </div>
        ))}
        <Score value={score[0]} side={0} />
        <Clock />
        <Score value={score[1]} side={1} />
      </div>
      <div className="ar-bar">
        <div className="ar-fill s0" style={{ ...paint(teams[0]), width: share + "%" }} />
        <div className="ar-fill s1" style={paint(teams[1])} />
        <div className="ar-knob" style={{ left: share + "%" }}>
          <svg aria-hidden viewBox="0 0 24 24">
            <path d="M13.5 1 5 13.5h5.5L9 23l10-13.5h-6z" fill="#FBCA07" stroke="#0a1324" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      <div className="ar-fans">
        {top.map((fans, i) => (
          <ol key={i} className={"s" + i} aria-label={"Top supporters of " + teams[i].name} style={paint(teams[i])}>
            {fans.map((f, k) => (
              <li key={f.who} className={f.who === "You" ? "you" : ""}>
                <i>{k + 1}</i>
                <span>{f.who}</span>
                <b>{short(f.points)}</b>
              </li>
            ))}
          </ol>
        ))}
      </div>
      {pop && (
        <div key={pop.id} className={"ar-pop s" + pop.side} style={paint(teams[pop.side])}>
          <small>{pop.flip ? "Flip" : "Hit"}</small>+{pop.points}
        </div>
      )}
    </section>
  );
}

function Bubbles() {
  const teams = useTeams();
  const list = bubbles.use((s) => s.list);
  return (
    <div className="ar-bubbles" aria-hidden>
      {list.map((b) => (
        <span
          key={b.id}
          className={"ar-bub" + (b.big ? " big" : "") + (b.me ? " me" : "")}
          style={
            {
              ...paint(teams[b.side]),
              left: b.x + "%",
              "--size": b.size + "px",
              "--dur": b.dur + "s",
              "--sway": b.sway + "px",
              "--delay": b.delay + "s",
            } as CSSProperties
          }
          onAnimationEnd={(e) => e.target === e.currentTarget && popBubble(b.id)}
        >
          <i>
            <GiftIcon id={b.gift} />
          </i>
        </span>
      ))}
    </div>
  );
}

function Feed() {
  const teams = useTeams();
  const feed = useBattle((s) => s.feed);
  const big = useBattle((s) => s.big);
  const bigGift = big && giftOf(big.gift);
  return (
    <>
      <div className="ar-feed" role="log" aria-label="Gifts">
        {feed.map((f) => (
          <div key={f.id} className={"ar-sent" + (f.who === "You" ? " you" : "")} style={paint(teams[f.side])}>
            <span className="ar-av">{initials(f.who)}</span>
            <span className="ar-who">
              <b>{f.who}</b>
              <small>
                sent {giftName(f.gift)} · {teams[f.side].name}
              </small>
            </span>
            <GiftIcon id={f.gift} />
            {f.n > 1 && (
              <em key={f.n}>
                <small>×</small>
                {f.n}
              </em>
            )}
          </div>
        ))}
      </div>
      {big && bigGift && (
        <div key={big.id + big.n} className="ar-big" style={paint(teams[big.side])} aria-live="polite">
          <div className="ar-big-ico">
            <GiftIcon id={big.gift} />
          </div>
          <b>{giftName(big.gift)}</b>
          <span>
            {big.who} backed {teams[big.side].name}
          </span>
          <em>+{num(bigGift.points)}</em>
        </div>
      )}
    </>
  );
}

function Pick() {
  const teams = useTeams();
  const n = useBattle((s) => s.n);
  return (
    <section className="ar-panel ar-pickp" aria-label="Choose your team">
      <header className="ar-ph">
        <h2>Pick your side</h2>
        <p>Back a team to send gifts. Back the winner to earn bonus coins.</p>
      </header>
      <div className="ar-pick">
        {teams.map((t, i) => (
          <button key={n + t.id} className={"s" + i} style={paint(t)} onClick={() => engine.backTeam(i as Side)}>
            <span className="ar-ct">
              <Crest team={t} size={44} />
              <span>
                <strong>{t.name}</strong>
                <small>{t.from}</small>
              </span>
            </span>
            <span className="ar-stats">
              {Object.entries({ [t.weaponName]: t.stats.power, Speed: t.stats.speed, Armour: t.stats.armour }).map(([k, v]) => (
                <span key={k}>
                  <span>{k}</span>
                  <i style={{ "--v": v + "%" } as CSSProperties} />
                  <b>{v}</b>
                </span>
              ))}
            </span>
            <span className="ar-go">Back {t.name}</span>
          </button>
        ))}
        <span className="ar-vs" aria-hidden>
          VS
        </span>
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
    <section className="ar-panel ar-tray" aria-label="Send a gift" style={paint(team)}>
      <div className="ar-head">
        <span className="ar-backing">
          <Crest team={team} size={28} />
          <span>
            <small>Backing</small>
            <strong>{team.name}</strong>
          </span>
        </span>
        <span className="ar-given">
          {open ? (
            <>
              <small>Your points</small>
              <strong>{num(given)}</strong>
            </>
          ) : (
            <>
              <small>Gifts open in</small>
              <strong>{left}s</strong>
            </>
          )}
        </span>
        {rush && open && <span className="ar-rush">2× points</span>}
        {!given && (
          <button className="ar-link" onClick={engine.changeTeam}>
            Switch team
          </button>
        )}
      </div>
      <div className="ar-gifts">
        {GIFTS.map((g) => {
          const n = combo?.gift === g.id ? combo.n : 0;
          const off = !open || coins < g.cost;
          return (
            <button
              key={g.id}
              className={"ar-gift" + (g.big ? " big" : "") + (off ? " off" : "")}
              aria-label={`${giftName(g.id)}, ${g.cost ? g.cost + " coins" : "free"}, ${g.points * (rush ? 2 : 1)} points`}
              onClick={() => engine.sendGift(g.id)}
            >
              <span key={n} className={"ar-gi" + (n ? " hop" : "")}>
                <GiftIcon id={g.id} />
              </span>
              <strong>{giftName(g.id)}</strong>
              <small>
                {g.cost ? (
                  <>
                    <Coin />
                    {num(g.cost)}
                  </>
                ) : (
                  "Free"
                )}
              </small>
              <span className="ar-pts">+{short(g.points * (rush ? 2 : 1))}</span>
              {n > 1 && <em key={"c" + n}>×{n}</em>}
            </button>
          );
        })}
      </div>
      <p className="ar-note">
        {mode === "local"
          ? "Demo mode: your gifts count on this device only."
          : mode === "offline"
            ? "Reconnecting to the match…"
            : "Coins are earned in the expo, never bought."}
      </p>
    </section>
  );
}

function Result() {
  const teams = useTeams();
  const { n, result, score, side, left } = useBattle((s) => s);
  const next = pairOf(n + 1).map((i) => TEAMS[i].name);
  const win = result && result.winner !== null ? result.winner : null;
  const winner = win !== null ? teams[win] : null;
  return (
    <section className="ar-panel ar-result" aria-live="polite" style={winner ? paint(winner) : undefined}>
      {result ? (
        <>
          <span className="ar-kicker">{winner ? "Winner" : "Full time"}</span>
          <div className="ar-final">
            {teams.map((t, i) => (
              <span key={t.id} className={win === i ? "won" : win !== null ? "lost" : ""} style={paint(t)}>
                <Crest team={t} size={46} />
                <strong>{t.name}</strong>
                <b>{num(score[i])}</b>
              </span>
            ))}
          </div>
          <h2>{winner ? `${winner.name} wins` : "It is a draw"}</h2>
          {side !== null && (
            <p className="ar-reward">
              <Coin />+{result.reward} coins {side === result.winner ? "for backing the winner" : "for taking part"}
            </p>
          )}
        </>
      ) : (
        <h2>Counting the last gifts…</h2>
      )}
      <p className="ar-next">
        Up next <b>{next[0]}</b> vs <b>{next[1]}</b> in {left}s
      </p>
    </section>
  );
}

export default function Arena() {
  const phase = useBattle((s) => s.phase);
  const side = useBattle((s) => s.side);
  const coins = useUI((s) => s.hud.coins);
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
      <Bubbles />
      <header className="ar-hud">
        <button className="ar-exit" onClick={engine.leaveArena}>
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 5l-7 7 7 7" />
          </svg>
          Expo
        </button>
        <Board />
        <div className="ar-coins" title="Your coins">
          <Coin />
          {num(coins)}
        </div>
      </header>
      <footer className="ar-foot">
        <Feed />
        {phase === "result" ? <Result /> : side === null ? <Pick /> : <Tray side={side} />}
      </footer>
    </div>
  );
}
