import type { Sponsor } from "../types";

// Red Bull names, logos and photos belong to Red Bull GmbH. Pitch use only.
const dir = "/sponsors/redbull/";

export const redbull: Sponsor = {
  name: "Red Bull",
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
};
