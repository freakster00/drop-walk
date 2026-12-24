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
    /** Key of a pack in data/sponsors, or "" for none. */
    sponsor: string;
    voting: { open: boolean; maxVotes: number };
    bookLinks: Link[];
    ads: { title: string; text: string; icon?: string; color?: string }[];
  };
  stalls: StallData[];
};

export type SponsorAd = { title: string; img?: string; right?: boolean; cans?: string[] };

export type Sponsor = {
  name: string;
  note: string;
  colors: { navy: string; red: string; yellow: string };
  /** Picture name -> file in /public. "logo", "mark" and "can" are required. */
  images: Record<string, string>;
  ads: SponsorAd[];
};
