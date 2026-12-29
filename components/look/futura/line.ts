/* The CV as one line of type: its years, titles and places (cv-line.json, checked against the PDF by scripts/themes/futura/cv_line.py) run up from the foot of
   the window, twice round the c, down and up the v and out again; large at both ends and small in the letters. On a phone it stays in the letters. */
import parts from "./cv-line.json";
import { HALF, ease, type CvForm } from "./letters";
import { FACE } from "./signs";

const PARTS = parts as [string, number][];
type Point = { x: number; y: number; a: number; size: number; e: number };
/** `round` and `out` are the places at which the line goes into the c and leaves it. */
export type Track = { points: Point[]; long: number; round: number; out: number };
const STEP = 3; // px between two points of the track
const TAU = Math.PI * 2;

type End = { x: number; y: number; a: number };

const tracks = new Map<string, Track>();
export function trackOf(f: CvForm, w: number, h: number, small: boolean): Track {
  const key = [w, h, f.cx, f.cy, f.R, f.foot].map((v) => Math.round(v)).join(" ");
  const had = tracks.get(key);
  if (had) return had;
  const all: Point[] = [], lane = f.W * 0.36, arm = f.W * 0.56, inner = f.R - f.W * 0.24, outer = f.R + f.W * 0.24;
  const add = (x: number, y: number, size: number) => all.push({ x, y, size, a: 0, e: 0 });
  /** a smooth way between two directions, the size going from one to the other */
  const link = (p: End, q: End, from: number, to: number) => {
    const far = Math.hypot(q.x - p.x, q.y - p.y) * 0.4, n = Math.max(12, Math.round((far * 2.6) / STEP));
    const xs = [p.x, p.x + Math.cos(p.a) * far, q.x - Math.cos(q.a) * far, q.x], ys = [p.y, p.y + Math.sin(p.a) * far, q.y - Math.sin(q.a) * far, q.y];
    for (let i = 0; i <= n; i++) {
      const k = i / n, m = 1 - k, c = [m * m * m, 3 * m * m * k, 3 * m * k * k, k * k * k], at = (v: number[]) => c.reduce((sum, b, j) => sum + b * v[j], 0);
      add(at(xs), at(ys), from + (to - from) * k);
    }
  };
  // up from below, large, into the left side of the c. On a phone the line begins and ends in the letters, for there it would run off the edge
  const low = h - f.cy + f.W * 2;
  if (!small) link({ x: f.cx - inner + low * 0.2, y: f.cy + low, a: -Math.PI / 2 - 0.3 }, { x: f.cx - inner, y: f.cy, a: -Math.PI / 2 }, Math.min(f.W * 3, low * 0.4), lane);
  const first = all.length;
  // round the c, and once more outside the first round, until its open end
  const turn = TAU + Math.PI - f.open * 0.8, n = Math.round((turn * f.R) / STEP);
  for (let i = 1; i <= n; i++) {
    const k = (i / n) * turn, r = inner + (outer - inner) * ease((k - Math.PI) / Math.PI);
    add(f.cx + Math.cos(Math.PI + k) * r, f.cy + Math.sin(Math.PI + k) * r, lane);
  }
  const gone = all.length, end = all[all.length - 1], down = Math.PI / 2 - f.lean, up = f.lean - Math.PI / 2;
  const on = (d: number, side: number): End => ({ x: f.vx + side * (Math.sin(f.lean) * d + HALF * f.W * Math.cos(f.lean)), y: f.foot + HALF * f.W * Math.sin(f.lean) - Math.cos(f.lean) * d, a: side < 0 ? down : up });
  // down the v and up again
  const leave = { x: end.x, y: end.y, a: Math.PI * 2 - f.open * 0.8 + Math.PI / 2 };
  if (small) link(leave, on(f.arm * 0.86, -1), lane, arm);
  else { // wide around the open mouth of the c
    const wide = { x: f.cx + f.R + f.W * 0.95, y: f.cy + f.R * 0.3, a: 1.66 };
    link(leave, wide, lane, arm * 0.9);
    link(wide, on(f.arm * 0.84, -1), arm * 0.9, arm);
  }
  link(on(f.arm * (small ? 0.86 : 0.84), -1), on(f.W * 0.9, -1), arm, arm);
  link(on(f.W * 0.9, -1), on(f.W * 0.9, 1), arm, arm);
  link(on(f.W * 0.9, 1), on(f.arm, 1), arm, arm);
  const top = on(f.arm, 1);
  if (!small) link(top, { x: top.x + 4, y: -60, a: -Math.PI / 2 }, arm, f.W * 0.9);
  // one list, with the direction and the place in ems of every point
  const points: Point[] = [];
  let e = 0, round = 0, out = 0, n0 = 0;
  for (const p of all) {
    if (n0 === first) round = e;
    if (n0++ === gone) out = e;
    const q = points[points.length - 1], d = q ? Math.hypot(p.x - q.x, p.y - q.y) : 1;
    if (d < 0.5) continue;
    if (q) e += d / p.size;
    points.push({ ...p, e });
  }
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 2)], b = points[Math.min(points.length - 1, i + 2)];
    p.a = Math.atan2(b.y - a.y, b.x - a.x);
  });
  const track = { points, long: e, round, out };
  if (tracks.size > 20) tracks.clear();
  tracks.set(key, track);
  return track;
}

type Glyph = { t: string; w: number; at: number; wide: number };
let glyphs: Glyph[] = [], whole = 0, measured = false;
function measure(g: CanvasRenderingContext2D) {
  measured = document.fonts.check("500 20px Jost");
  glyphs = [];
  let at = 0;
  for (const [text, w] of PARTS) {
    g.font = `${w} 100px ${FACE}`;
    for (const t of text) {
      const wide = g.measureText(t).width / 100 + 0.012;
      glyphs.push({ t, w, at, wide });
      at += wide;
    }
    at += w === 200 ? 1.1 : 0.4;
  }
  whole = at;
}

/** Sets the line along its track. It moves toward its beginning, so that one reads the first words first. */
export function drawLine(g: CanvasRenderingContext2D, track: Track, t: number, on: number, first = 0, end = 1e9) {
  if (!measured) measure(g);
  const { points, long } = track, shift = (t * 0.62) % whole;
  g.textBaseline = "alphabetic";
  g.textAlign = "center";
  let i = 0, weight = 0;
  const reach = Math.min(long * on, end);
  for (let n = 0; ; n++) {
    const s = glyphs[n % glyphs.length], e = s.at + Math.floor(n / glyphs.length) * whole - shift + s.wide / 2;
    if (e > reach) break;
    if (e < first) continue;
    while (i < points.length - 2 && points[i + 1].e < e) i++;
    const p = points[i], q = points[i + 1], k = (e - p.e) / (q.e - p.e || 1), size = p.size + (q.size - p.size) * k;
    if (s.w !== weight) { weight = s.w; g.font = `${weight} 100px ${FACE}`; }
    let turn = q.a - p.a;
    if (turn > Math.PI) turn -= TAU; else if (turn < -Math.PI) turn += TAU;
    const a = p.a + turn * k, z = size / 100, c = Math.cos(a) * z, d = Math.sin(a) * z;
    g.save();
    g.transform(c, d, -d, c, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k);
    g.fillText(s.t, 0, 34);
    g.restore();
  }
}
