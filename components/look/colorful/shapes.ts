/* The flat shapes as numbers. A shape is its distance from the center at N angles, a panel is N points on its edge that lie at the same
   angles, so anything here can turn into anything else, point by point, with no cut. */
export const N = 360;
export const TAU = Math.PI * 2;
export type ShapeName = "circle" | "square" | "clover" | "hexagon" | "flower" | "cookie" | "arch";
export type Hue = "coral" | "blue" | "yellow" | "green" | "pink" | "violet";
export type RGB = [number, number, number];

export const HUES: Record<Hue, RGB> = {
  coral: [255, 127, 99], blue: [91, 155, 255], yellow: [255, 201, 60], green: [76, 227, 160], pink: [255, 179, 236], violet: [169, 150, 255],
};

/** the same six by night: deep, so that what is bright stands before them */
export const DEEP: Record<Hue, RGB> = {
  coral: [146, 50, 40], blue: [32, 70, 164], yellow: [140, 90, 14], green: [14, 104, 82], pink: [140, 46, 110], violet: [80, 56, 174],
};

const union = (a: number, circles: [number, number, number][]) => circles.reduce((far, [cx, cy, r]) => {
  const along = Math.cos(a) * cx + Math.sin(a) * cy;
  const off = cx * cx + cy * cy - along * along;
  return off > r * r ? far : Math.max(far, along + Math.sqrt(r * r - off));
}, 0);

const RAW: Record<ShapeName, (a: number) => number> = {
  circle: () => 0.94,
  square: (a) => 0.84 * Math.pow(Math.pow(Math.abs(Math.cos(a)), 5.2) + Math.pow(Math.abs(Math.sin(a)), 5.2), -1 / 5.2),
  clover: (a) => union(a, [[0.48, 0, 0.48], [-0.48, 0, 0.48], [0, 0.48, 0.48], [0, -0.48, 0.48], [0, 0, 0.5]]) * 1.02,
  hexagon: (a) => {
    const side = TAU / 6;
    const at = (((a + TAU) % side) + side) % side;
    return (0.98 * Math.cos(side / 2)) / Math.cos(at - side / 2);
  },
  flower: (a) => union(a, Array.from({ length: 8 }, (_, i): [number, number, number] => [0.66 * Math.cos((i * TAU) / 8), 0.66 * Math.sin((i * TAU) / 8), 0.3])),
  cookie: (a) => 0.88 + 0.07 * Math.cos(9 * a),
  arch: (a) => (Math.sin(a) < 0 ? 0.86 : 0.86 * Math.pow(Math.pow(Math.abs(Math.cos(a)), 7) + Math.pow(Math.abs(Math.sin(a)), 7), -1 / 7)),
};
/** how far each corner is rounded, in degrees on either side */
const SOFT: Record<ShapeName, number> = { circle: 0, square: 0, clover: 5, hexagon: 10, flower: 5, cookie: 0, arch: 5 };

export const OUTLINE = Object.fromEntries((Object.keys(RAW) as ShapeName[]).map((name) => {
  const raw = Array.from({ length: N }, (_, i) => RAW[name]((i / N) * TAU));
  const w = SOFT[name];
  return [name, Float32Array.from(w ? raw.map((_, i) => { let s = 0; for (let k = -w; k <= w; k++) s += raw[(i + k + N) % N]; return s / (2 * w + 1); }) : raw)];
})) as Record<ShapeName, Float32Array>;

export const COS = Float32Array.from({ length: N }, (_, i) => Math.cos((i / N) * TAU));
export const SIN = Float32Array.from({ length: N }, (_, i) => Math.sin((i / N) * TAU));

/** the edge of a box w by h with round corners, around 0,0, written into `out`; `edge` moves each point outward or in */
export function panel(out: Float32Array, w: number, h: number, round: number, turn = 0, edge?: (x: number, y: number) => number) {
  const hw = w / 2, hh = h / 2, r = Math.min(round, hw, hh);
  const c = Math.cos(turn), s = Math.sin(turn);
  const Q = N / 4, bend = r < 4 ? 0 : 17; // each corner has 2 * bend points, and the straight edges have the others
  for (let i = 0; i < N; i++) {
    const k = i - Q / 2, corner = Math.floor(k / Q), j = k - corner * Q; // corner 0 is right and down, then left and down, and so on
    const first = j <= bend, last = j >= Q - bend;
    const a = (corner + (first ? 0.5 + (bend ? j / bend / 2 : 0.5) : last ? 1 + (bend ? (j - Q + bend) / bend / 2 : 0) : 1)) * (TAU / 4);
    const nx = Math.cos(a), ny = Math.sin(a);
    const at = (q: number): [number, number] => { const b = (q + 0.5) * (TAU / 4); return [Math.sign(Math.cos(b)) * (hw - r), Math.sign(Math.sin(b)) * (hh - r)]; };
    const [ax, ay] = at(corner), [bx, by] = at(corner + 1), f = first ? 0 : last ? 1 : (j - bend) / (Q - 2 * bend);
    let x = ax + (bx - ax) * f + nx * r, y = ay + (by - ay) * f + ny * r;
    if (edge) { const more = edge(x, y); x += nx * more; y += ny * more; }
    out[2 * i] = x * c - y * s; out[2 * i + 1] = x * s + y * c;
  }
}

/** from one bright color to another around the color wheel, so that no grey or brown lies between them */
export function between(a: RGB, b: RGB, k: number): RGB {
  const [h1, s1, l1] = wheel(a), [h2, s2, l2] = wheel(b);
  const way = ((h2 - h1 + 540) % 360) - 180;
  const h = (h1 + way * k + 360) % 360, s = s1 + (s2 - s1) * k, l = l1 + (l2 - l1) * k, m = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => { const q = (n + h / 30) % 12; return 255 * (l - m * Math.max(-1, Math.min(q - 3, 9 - q, 1))); }) as RGB;
}
function wheel([r, g, b]: RGB): RGB {
  const v = [r / 255, g / 255, b / 255], hi = Math.max(...v), lo = Math.min(...v), d = hi - lo, l = (hi + lo) / 2;
  if (d < 1e-6) return [0, 0, l];
  const h = hi === v[0] ? (v[1] - v[2]) / d : hi === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
}

/** a spring that starts at 0, passes 1 once by about 6 per cent and rests there; k from 0 to 1 */
export const swing = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-5.4 * k) * Math.cos(5.2 * k) - 0.0021 * k);
export const smooth = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
