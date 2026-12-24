import { type Gift, GIFTS } from "@/data/robowars";
import { brandNow } from "@/lib/theme";

/* Gift pictures. Decorative: the buttons carry the names. */
const box = (body: string, lid: string, bow: string) => (
  <>
    <rect x="7" y="21" width="34" height="21" rx="3" fill={body} />
    <rect x="4" y="14" width="40" height="9" rx="2.5" fill={lid} />
    <path d="M21 14h6v28h-6z" fill={bow} />
    <path d="M24 14c-3-9-14-9-13-3 .6 3 7 3 13 3zm0 0c3-9 14-9 13-3-.6 3-7 3-13 3z" fill="none" stroke={bow} strokeWidth="3.4" strokeLinejoin="round" />
  </>
);
// the can and the bull belong to Red Bull; other brands get these
const OTHER: Record<string, { name: string; art: React.ReactNode }> = {
  can: {
    name: "Power cell",
    art: (
      <>
        <rect x="19" y="4" width="10" height="6" rx="2" fill="#cbd5e1" />
        <rect x="11" y="9" width="26" height="35" rx="5" fill="#16a34a" />
        <path d="M11 32h26v7a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z" fill="#14532d" />
        <path d="m26 14-9 13h6l-2 10 10-13h-6z" fill="#fde047" />
      </>
    ),
  },
  bull: {
    name: "Mega charge",
    art: (
      <>
        <circle cx="24" cy="24" r="20" fill="#7c3aed" />
        <circle cx="24" cy="24" r="14" fill="#a78bfa" />
        <path d="M27 5 11 27h10l-3 17 19-24H26z" fill="#fde047" stroke="#4c1d95" strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
};
const swap = (id: string) => (brandNow()?.cans ? undefined : OTHER[id]);
export const giftName = (id: string) => swap(id)?.name ?? GIFTS.find((g) => g.id === id)?.name;

const ART: Record<Gift["id"], React.ReactNode> = {
  cheer: (
    <>
      <path d="M8 20h8l17-10v28L16 28H8z" fill="#fff" />
      <path d="M8 20h8v8H8z" fill="#D40D3E" />
      <path d="M13 28h6l2 11h-6z" fill="#94a3b8" />
      <path d="M38 17c4 4 4 10 0 14M37 8l3-3M41 24h4M37 40l3 3" stroke="#FBCA07" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  ),
  can: (
    <>
      <path d="M15 8h18l3 5v25l-3 5H15l-3-5V13z" fill="#1e40af" />
      <path d="M12 26 36 16v14L12 40z" fill="#e2e8f0" />
      <path d="M15 8h18l1.5 3h-21zM14 41h20l-1 2H15z" fill="#cbd5e1" />
      <path d="m26 17-8 11h6l-2 9 9-12h-6z" fill="#D40D3E" />
    </>
  ),
  tools: (
    <>
      <path d="M17 14v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4" fill="none" stroke="#cbd5e1" strokeWidth="3.5" />
      <rect x="5" y="14" width="38" height="27" rx="4" fill="#ea580c" />
      <path d="M5 24h38v5H5z" fill="#7c2d12" />
      <rect x="19" y="21" width="10" height="11" rx="2" fill="#FBCA07" />
    </>
  ),
  turbo: (
    <>
      <path d="M24 4c9 6 11 17 8 28H16C13 21 15 10 24 4z" fill="#f1f5f9" />
      <circle cx="24" cy="18" r="4.5" fill="#0ea5e9" />
      <path d="m16 22-7 10 8-1zm16 0 7 10-8-1z" fill="#D40D3E" />
      <path d="M18 33h12c0 6-4 7-6 12-2-5-6-6-6-12z" fill="#FBCA07" />
      <path d="M21 33h6c0 3-2 4-3 7-1-3-3-4-3-7z" fill="#ea580c" />
    </>
  ),
  shield: (
    <>
      <path d="M24 4 41 10v13c0 11-7 18-17 21C14 41 7 34 7 23V10z" fill="#0ea5e9" />
      <path d="M24 4v40C14 41 7 34 7 23V10z" fill="#38bdf8" />
      <path d="m16 24 6 6 11-13" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  hamper: box("#D40D3E", "#f43f5e", "#fff"),
  gold: box("#eab308", "#fde047", "#D40D3E"),
  bull: (
    <>
      <path d="M12 16C5 15 3 9 5 4c2 5 6 6 11 7zm24 0c7-1 9-7 7-12-2 5-6 6-11 7z" fill="#f8fafc" />
      <path d="M12 14c6-5 18-5 24 0l5 4-5 3-2 12c-1 7-5 10-10 10s-9-3-10-10l-2-12-5-3z" fill="#D40D3E" />
      <path d="M17 32h14c0 6-3 9-7 9s-7-3-7-9z" fill="#fecdd3" />
      <path d="m15 20 6 3m12-3-6 3" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="21" cy="35.5" r="1.4" fill="#881337" />
      <circle cx="27" cy="35.5" r="1.4" fill="#881337" />
    </>
  ),
};
export const GiftIcon = ({ id }: { id: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" className="gift-ico">
    {swap(id)?.art ?? ART[id as Gift["id"]]}
  </svg>
);
