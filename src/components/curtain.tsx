import { teamsOf, clockAt } from "@/lib/robowars";
import { serverNow } from "@/lib/server-clock";
import { useUI } from "@/lib/ui-store";

/** The stadium doors: they shut over one place and open on the other. */
export function Curtain() {
  const curtain = useUI((s) => s.curtain);
  if (!curtain) return null;
  const arena = curtain.to === "arena";
  const [a, b] = teamsOf(clockAt(serverNow()).n);
  return (
    <div id="curtain" className={curtain.stage} role="status">
      <div className="cu-door l" />
      <div className="cu-door r" />
      <div className="cu-mid">
        <svg aria-hidden viewBox="0 0 120 120" className="cu-lock">
          <circle cx="60" cy="60" r="55" fill="#071427" stroke="#e2e8f0" strokeWidth="5" />
          <circle cx="60" cy="60" r="43" fill="none" stroke="#D40D3E" strokeWidth="9" strokeDasharray="33.8 11.2" className="cu-gear" />
          <path d="M67 27 38 66h18l-5 27 31-40H63z" fill="#FBCA07" />
        </svg>
        <strong>{arena ? "Robo Wars" : "Back to the expo"}</strong>
        {arena && (
          <span>
            {a.name} vs {b.name}
          </span>
        )}
      </div>
    </div>
  );
}
