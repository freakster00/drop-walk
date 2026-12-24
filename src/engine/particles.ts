export const parts: any[] = [];
export function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      v = 60 + Math.random() * 160;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 1, color, r: 3 + Math.random() * 4 });
  }
}
export const floaters: any[] = [];
export function floatText(x, y, txt, color) {
  floaters.push({ x, y, oy: y, txt, color, life: 1 });
}
