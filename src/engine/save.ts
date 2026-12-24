/* Progress kept on this device. The key is unchanged from the first version, so nobody loses stamps or votes. */
const KEY = "pathquest1";

type Saved = {
  coins: number;
  balls: number;
  xp: number;
  dex: Record<number, number>;
  dist: number;
  night: boolean;
  snd: boolean;
  showB: boolean;
  showT: boolean;
  stamps: Record<string, number>;
  votes: string[];
  expo: number;
  robo: number;
  pos: { s: number; t: number };
  bins: string[];
};

function read(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null") || {};
  } catch {
    return {};
  }
}
export function write(v: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
}

export const SV = read();
const hour = new Date().getHours();
export const G = {
  coins: SV.coins || 0,
  balls: SV.balls ?? 20,
  xp: SV.xp || 0,
  dex: SV.dex || {},
  dist: SV.dist || 0,
  night: SV.night ?? (hour >= 18 || hour < 6),
  snd: SV.snd ?? true,
  showB: SV.showB ?? false,
  showT: SV.showT ?? false,
  /** 1 once the Robo Wars welcome coins were given. */
  robo: SV.robo || 0,
};
