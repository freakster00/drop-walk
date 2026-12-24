import type { Sponsor } from "../types";

// Red Bull names, logos and photos belong to Red Bull GmbH. Pitch use only.
const dir = "/sponsors/redbull/";

export const redbull: Sponsor = {
  id: "redbull",
  name: "Red Bull",
  paper: "light",
  cans: true,
  note: "Pitch concept. Not affiliated with or endorsed by Red Bull.",
  colors: { navy: "#00162B", red: "#D40D3E", yellow: "#FBCA07" },
  images: {
    logo: dir + "logo.svg",
    mark: dir + "mark.svg",
    can: dir + "can.webp",
    zero: dir + "zero.webp",
    red: dir + "red.webp",
    f1: dir + "f1.webp",
    dune: dir + "dune.webp",
    arena: dir + "arena.webp",
    rally: dir + "rally.webp",
    ski: dir + "ski.webp",
  },
  ads: [
    { img: "f1", title: "Gives you wings." },
    { cans: ["can"], title: "Vitalizes Body and Mind®." },
    { img: "dune", title: "One rider. Endless dunes." },
    { img: "arena", title: "Giving wiiings to people and ideas since 1987." },
    { img: "rally", right: true, title: "Rock, dust, full throttle." },
    { cans: ["zero", "can", "red"], title: "Pick your can." },
    { img: "ski", title: "Leave the ground." },
  ],
  stall: {
    id: "red-bull",
    type: "partner",
    zone: "main",
    display: "vehicle",
    model: "can",
    color: "#00162b",
    icon: "🥤",
    kind: "Title partner (proposed)",
    name: "Red Bull",
    tagline: "Vitalizes Body and Mind®.",
    by: "Pitch concept, not affiliated with Red Bull",
    about:
      "This is how the expo could look with Red Bull as title partner: every stall front, every screen and the avenue itself.",
    points: [
      "Branding on every stall exterior",
      "Ads on every digital screen",
      "Logo on the live voting screens",
      "Giant cans and the bull mascot along the route",
    ],
    links: [{ label: "Visit redbull.com", url: "https://www.redbull.com" }],
  },
};
