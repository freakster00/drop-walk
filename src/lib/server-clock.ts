/** The server's clock, so a wrong device clock does not shift the matches. */
let offset: number | null = null;
export const serverNow = () => Date.now() + (offset ?? 0);
/** A reply can only be late, never early, so the largest difference is the closest to the truth. */
export const syncClock = (now: number) => void (offset = Math.max(offset ?? -Infinity, now - Date.now()));
