import { brandNow } from "@/lib/theme";
import { blend } from "@/lib/color";

/* The neutral mascot: a bear in the brand's colours with the logo on its shirt. Red Bull keeps its own bull. */
const C = brandNow()?.colors ?? { navy: "#1e1b4b", red: "#ff5a3c", yellow: "#ffc21a" },
  dark = brandNow()?.paper === "dark";
export const FUR = blend(C.red, "#ffffff", 0.12),
  SHIRT = dark ? C.navy : "#f5f7fa",
  TRIM = dark ? C.red : C.navy,
  MUZZLE = "#fbe3cf";

/** Paints the front in photo pixels (900x1200), the layout the mascot's shapes are mapped to. */
export function paintBear(g: CanvasRenderingContext2D, logo?: CanvasImageSource & { width: number; height: number }) {
  const oval = (x: number, y: number, rx: number, ry: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 7);
    g.fill();
  };
  g.fillStyle = FUR;
  g.fillRect(0, 0, 900, 1200);
  // cap
  g.fillStyle = C.navy;
  g.fillRect(280, 150, 340, 140);
  g.fillStyle = C.yellow;
  g.fillRect(280, 278, 340, 14);
  for (const x of [392, 502]) {
    oval(x, 362, 27, 38, "#ffffff");
    oval(x + (x < 447 ? 5 : -5), 366, 15, 23, "#141821");
    oval(x + (x < 447 ? 10 : 0), 356, 5, 7, "#ffffff");
  }
  // muzzle
  g.fillStyle = MUZZLE;
  g.fillRect(235, 414, 430, 226);
  oval(447, 414, 150, 20, MUZZLE);
  oval(447, 468, 46, 30, "#2a2230");
  oval(434, 458, 14, 7, "rgba(255,255,255,.5)");
  g.lineCap = "round";
  g.lineWidth = 11;
  g.strokeStyle = "#2a2230";
  g.beginPath();
  g.moveTo(447, 498);
  g.lineTo(447, 524);
  g.moveTo(352, 520);
  g.quadraticCurveTo(447, 612, 542, 520);
  g.stroke();
  for (const x of [312, 582]) oval(x, 500, 27, 17, "rgba(240,110,110,.35)");
  // shirt
  g.fillStyle = SHIRT;
  g.fillRect(180, 640, 540, 222);
  g.fillStyle = TRIM;
  g.fillRect(280, 640, 330, 42);
  g.fillStyle = C.yellow;
  g.fillRect(280, 682, 330, 12);
  // paws and shoes
  g.fillStyle = FUR;
  g.beginPath();
  g.moveTo(100, 545);
  g.lineTo(100, 900);
  g.lineTo(455, 900);
  g.fill();
  g.beginPath();
  g.moveTo(800, 555);
  g.lineTo(800, 900);
  g.lineTo(455, 900);
  g.fill();
  g.fillStyle = SHIRT;
  g.fillRect(284, 694, 322, 168);
  if (logo) {
    const r = Math.min(216 / logo.width, 104 / logo.height);
    g.drawImage(logo, 444 - (logo.width * r) / 2, 772 - (logo.height * r) / 2, logo.width * r, logo.height * r);
  }
  g.fillStyle = C.navy;
  g.fillRect(230, 920, 430, 105);
  g.fillStyle = "#f5f7fa";
  g.fillRect(230, 1025, 430, 70);
  g.strokeStyle = "#f5f7fa";
  g.lineWidth = 7;
  for (const x of [328, 557])
    for (const y of [962, 982, 1002]) {
      g.beginPath();
      g.moveTo(x - 28, y);
      g.lineTo(x + 28, y);
      g.stroke();
    }
}
