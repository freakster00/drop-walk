export type Link = { label: string; url: string };

export type StallData = {
  id: string;
  type: "student" | "partner" | "free";
  zone?: "main" | "auto" | "partners" | "any";
  display?: "vehicle";
  model?: string;
  color: string;
  icon: string;
  kind?: string;
  name: string;
  tagline?: string;
  by?: string;
  about?: string;
  points?: string[];
  specs?: Record<string, string>;
  team?: string[];
  links?: Link[];
  image?: string;
  gallery?: string[];
  ad?: { title?: string; text?: string };
  sample?: boolean;
  /** Set by the layout on spaces nobody has booked yet. */
  free?: boolean;
};

export type ExpoConfig = {
  event: {
    name: string;
    tagline: string;
    /** The brand shown until one is picked in /admin. */
    sponsor: string;
    voting: { open: boolean; maxVotes: number };
    bookLinks: Link[];
    ads: { title: string; text: string; icon?: string; color?: string }[];
  };
  stalls: StallData[];
};

export type SponsorAd = { title: string; img?: string; right?: boolean; cans?: string[]; logo?: boolean };

export type Sponsor = {
  id: string;
  name: string;
  /** Shown to visitors. Empty for a signed sponsor. */
  note: string;
  /** Dark, main and accent colour. */
  colors: { navy: string; red: string; yellow: string };
  /** What the logo sits on. */
  paper: "light" | "dark";
  /** Red Bull only: cans and the bull mascot. Other brands get pylons and the bear. */
  cans?: boolean;
  /** Picture name -> address. Without a "logo" the name is written instead. */
  images: Record<string, string>;
  ads: SponsorAd[];
  /** Its stall at the entrance. */
  stall: StallData;
};
