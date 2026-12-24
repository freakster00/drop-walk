/* World settings changed in /admin. Shared by the server and the page. */
export type Settings = {
  /** Walking visitors and the people chatting at stalls. */
  npcs: boolean;
  /** The stall buildings. The mascots stand in their spots either way. */
  stalls: boolean;
  /** What tapping a mascot does. */
  tap: "stall" | "game";
};
export const DEFAULTS: Settings = { npcs: false, stalls: false, tap: "stall" };

/** Fills gaps with the defaults. Anything else in `raw` is ignored. */
export function toSettings(raw: unknown): Settings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const flag = (v: unknown, d: boolean) => (v === true || v === "1" ? true : v === false || v === "0" ? false : d);
  return {
    npcs: flag(o.npcs, DEFAULTS.npcs),
    stalls: flag(o.stalls, DEFAULTS.stalls),
    tap: o.tap === "game" || o.tap === "stall" ? o.tap : DEFAULTS.tap,
  };
}
