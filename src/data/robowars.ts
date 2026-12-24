/* Robo Wars content: teams and gifts. Teams are SAMPLES with made-up names; keep an even number of them. */

export type Weapon = "spinner" | "drum" | "saw" | "hammer" | "flipper" | "crusher";
export type Team = {
  id: string;
  name: string;
  from: string;
  weapon: Weapon;
  /** Shown to visitors. */
  weaponName: string;
  color: string;
  trim: string;
  /** Out of 100, for the team card only. */
  stats: { power: number; speed: number; armour: number };
};

export const TEAMS: Team[] = [
  { id: "viper", name: "Volt Viper", from: "Electrical Engineering", weapon: "spinner", weaponName: "Bar spinner", color: "#84cc16", trim: "#1a2e05", stats: { power: 88, speed: 72, armour: 58 } },
  { id: "yak", name: "Iron Yak", from: "Mechanical Engineering", weapon: "flipper", weaponName: "Pneumatic flipper", color: "#94a3b8", trim: "#1e293b", stats: { power: 74, speed: 55, armour: 94 } },
  { id: "khukuri", name: "Khukuri", from: "Industrial Engineering", weapon: "saw", weaponName: "Vertical saw", color: "#f59e0b", trim: "#451a03", stats: { power: 82, speed: 80, armour: 61 } },
  { id: "thunder", name: "Thunder Drum", from: "Electronics Engineering", weapon: "drum", weaponName: "Drum spinner", color: "#a855f7", trim: "#2e1065", stats: { power: 91, speed: 63, armour: 66 } },
  { id: "hammer", name: "Ghost Hammer", from: "Civil Engineering", weapon: "hammer", weaponName: "Overhead hammer", color: "#f1f5f9", trim: "#334155", stats: { power: 86, speed: 60, armour: 75 } },
  { id: "panda", name: "Red Panda", from: "Computer Engineering", weapon: "flipper", weaponName: "Twin flipper", color: "#ea580c", trim: "#431407", stats: { power: 70, speed: 93, armour: 57 } },
  { id: "crusher", name: "Himal Crusher", from: "Aerospace Engineering", weapon: "crusher", weaponName: "Hydraulic claw", color: "#06b6d4", trim: "#083344", stats: { power: 84, speed: 58, armour: 82 } },
  { id: "sherpa", name: "Saw Sherpa", from: "Automobile Engineering", weapon: "saw", weaponName: "Twin-edge saw", color: "#ec4899", trim: "#500724", stats: { power: 79, speed: 77, armour: 68 } },
];

export type Gift = {
  id: "cheer" | "can" | "tools" | "turbo" | "shield" | "hamper" | "gold" | "bull";
  name: string;
  /** Price in expo coins. Coins are earned in the expo and never bought. */
  cost: number;
  points: number;
  /** Big gifts get the full-width announcement. */
  big?: boolean;
};

export const GIFTS: Gift[] = [
  { id: "cheer", name: "Cheer", cost: 0, points: 1 },
  { id: "can", name: "Energy can", cost: 10, points: 10 },
  { id: "tools", name: "Tool kit", cost: 25, points: 28 },
  { id: "turbo", name: "Turbo", cost: 50, points: 60 },
  { id: "shield", name: "Shield", cost: 100, points: 125 },
  { id: "hamper", name: "Gift hamper", cost: 250, points: 325, big: true },
  { id: "gold", name: "Gold hamper", cost: 500, points: 700, big: true },
  { id: "bull", name: "Bull charge", cost: 1000, points: 1500, big: true },
];

/** Sample supporters keep gifting on both sides so a quiet match still feels live. Turn off once real crowds arrive. */
export const CROWD = true;

export const WALLET ={ welcome: 1000, topUpTo: 300, played: 50, won: 150 };
