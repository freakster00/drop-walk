import { blend, luminance, toHex } from "./color";

/* Browser-side picture work for the admin page: shrink uploads and read colours from a logo. */
async function open(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const i = new Image();
    i.src = url;
    await i.decode();
    return i;
  } catch {
    throw new Error("That file is not a picture this browser can open");
  } finally {
    URL.revokeObjectURL(url);
  }
}
const surface = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
};
const pack = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read that picture"))), "image/webp", q));

/** Trims empty edges so the logo fills its panel, and suggests colours. */
export async function readLogo(file: File) {
  const i = await open(file),
    // SVGs may have no size of their own
    w0 = i.naturalWidth || 1000,
    h0 = i.naturalHeight || 500,
    k = 1000 / Math.max(w0, h0);
  const [c, g] = surface(w0 * k, h0 * k);
  g.drawImage(i, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const at = (x: number, y: number) => (y * c.width + x) * 4;
  // the edge colour counts as empty when all four corners agree
  const corners = [at(0, 0), at(c.width - 1, 0), at(0, c.height - 1), at(c.width - 1, c.height - 1)];
  const far = (p: number, q: number) => Math.abs(d[p] - d[q]) + Math.abs(d[p + 1] - d[q + 1]) + Math.abs(d[p + 2] - d[q + 2]);
  const solid = corners.every((p) => d[p + 3] > 250 && far(p, corners[0]) < 24);
  let x0 = c.width,
    y0 = c.height,
    x1 = -1,
    y1 = -1,
    light = 0,
    n = 0;
  const bins = new Map<number, { n: number; c: number[] }>();
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const p = at(x, y);
      if (d[p + 3] < 128 || (solid && far(p, corners[0]) < 40)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      const [r, gr, b] = [d[p], d[p + 1], d[p + 2]];
      n++;
      light += (r + gr + b) / 765;
      const key = ((r >> 5) << 6) | ((gr >> 5) << 3) | (b >> 5),
        q = bins.get(key) ?? { n: 0, c: [0, 0, 0] };
      q.n++;
      q.c[0] += r;
      q.c[1] += gr;
      q.c[2] += b;
      bins.set(key, q);
    }
  if (!n) throw new Error("That picture is empty");
  const [out, o] = surface(x1 - x0 + 1, y1 - y0 + 1);
  o.drawImage(c, -x0, -y0);
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
  const vivid = [...bins.values()]
    .map((q) => ({ n: q.n, c: q.c.map((v) => v / q.n) }))
    .filter((q) => spread(q.c) > 60 && q.n > n * 0.01)
    .sort((a, b) => b.n - a.n);
  const main = vivid[0]?.c,
    second = main && vivid.find((q) => q.c.reduce((s, v, j) => s + Math.abs(v - main[j]), 0) > 170)?.c;
  const hex = main && toHex(main);
  const colors = hex && { main: hex, dark: blend(hex, "#050a14", 0.78), ...(second && { accent: toHex(second) }) };
  // a pale logo needs a dark panel, unless the file has its own background
  const back = solid ? luminance(toHex([d[corners[0]], d[corners[0] + 1], d[corners[0] + 2]])) : 1;
  const logoOn: "light" | "dark" = (solid ? back < 0.3 : light / n > 0.85) ? "dark" : "light";
  return { blob: await pack(out, 0.92), colors, logoOn };
}

/** Crops a photo to the 2:1 shape of the big screens. */
export async function readPhoto(file: File) {
  const i = await open(file),
    [c, g] = surface(1200, 600),
    k = Math.max(1200 / i.naturalWidth, 600 / i.naturalHeight),
    w = i.naturalWidth * k,
    h = i.naturalHeight * k;
  g.drawImage(i, (1200 - w) / 2, (600 - h) / 2, w, h);
  return pack(c, 0.8);
}
