/* Small colour helpers used by the brand themes and the admin page. Colours are "#rrggbb". */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const toHex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const blend = (a: string, b: string, k: number) => {
  const A = rgb(a),
    B = rgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * k));
};
/** 0 = black, 1 = white, as the eye sees it. */
export const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Moves a colour toward black or white until it is dark or light enough. */
export function atMost(hex: string, max: number) {
  for (let i = 0; i < 20 && luminance(hex) > max; i++) hex = blend(hex, "#000000", 0.12);
  return hex;
}
export function atLeast(hex: string, min: number) {
  for (let i = 0; i < 20 && luminance(hex) < min; i++) hex = blend(hex, "#ffffff", 0.12);
  return hex;
}
/** Black or white text, whichever reads better on this colour. */
export const textOn = (hex: string) => (luminance(hex) > 0.36 ? "#101828" : "#ffffff");
