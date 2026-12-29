/* The cloth on the spine of a paper: six old patterns, each drawn once into a small tile that repeats. A new paper gets one by its name. */
const LIGHT = "rgba(251, 245, 232, 0.62)";
type C = CanvasRenderingContext2D;
const line = (c: C, ...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };

const TILES: { w: number; h: number; draw: (c: C) => void }[] = [
  { w: 26, h: 26, draw: (c) => [[0, 0], [26, 0], [0, 26], [26, 26], [13, 13]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 13, 0, 7); c.stroke(); }) },                                   // rings
  { w: 20, h: 34, draw: (c) => [[0, 17], [10, 34], [-10, 34]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y - 17); c.lineTo(x + 20, y); c.fill(); }) },               // scales
  { w: 26, h: 45, draw: (c) => { line(c, 0, 7.5, 13, 0, 26, 7.5, 26, 22.5, 13, 30, 0, 22.5, 0, 7.5); line(c, 13, 30, 13, 45); [[13, 15], [0, 37.5], [26, 37.5]].forEach(([x, y]) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + 6.5 * Math.sin((i * Math.PI) / 3), y + 6.5 * Math.cos((i * Math.PI) / 3)); c.closePath(); c.stroke(); }); } }, // tortoise shell
  { w: 28, h: 34, draw: (c) => [[0, 0, 7, 14], [28, 0, 21, 14]].forEach(([a, , m]) => { for (const y of [-34, 0, 34]) { const o = a ? 17 : 0; c.beginPath(); c.moveTo(a, y + o); c.lineTo(m, y + o + 8); c.lineTo(14, y + o); c.lineTo(14, y + o + 17); c.lineTo(m, y + o + 25); c.lineTo(a, y + o + 17); c.fill(); } }) }, // arrow feathers
  { w: 36, h: 62.35, draw: (c) => { const h = 31.177; for (let r = -1; r < 3; r++) for (let k = -1; k < 3; k++) { const x = k * 36 + (r % 2 ? 18 : 0), y = r * h; line(c, x, y, x + 36, y, x + 18, y + h, x, y); [[x + 18, y + h / 3, x, y, x + 36, y, x + 18, y + h], [x + 36, y + (2 * h) / 3, x + 36, y, x + 18, y + h, x + 54, y + h]].forEach(([mx, my, ...e]) => { for (let i = 0; i < 6; i += 2) line(c, mx, my, e[i], e[i + 1]); }); } } }, // hemp leaf
  { w: 16, h: 16, draw: (c) => [[0, 0], [16, 0], [0, 16], [16, 16], [8, 8]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath(); c.stroke(); c.fillRect(x - 1, y - 1, 2, 2); }) }, // tied cloth
];

const kept = new Map<number, string>();
/** The tile as a CSS picture. */
export function cloth(id: string): string {
  let n = 0;
  for (const l of id) n = (n * 31 + l.charCodeAt(0)) >>> 0;
  n %= TILES.length;
  let url = kept.get(n);
  if (!url) {
    const { w, h, draw } = TILES[n], c = document.createElement("canvas"), g = c.getContext("2d")!;
    c.width = Math.round(w * 2); c.height = Math.round(h * 2);
    g.scale(c.width / w, c.height / h);
    g.strokeStyle = g.fillStyle = LIGHT; g.lineWidth = 1.1; g.lineJoin = "round";
    draw(g);
    kept.set(n, (url = `image-set(url(${c.toDataURL()}) 2x)`));
  }
  return url;
}
