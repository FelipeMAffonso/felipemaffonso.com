/* What stands along the road, put together from a few parts: palms, poles with wires, rings, pyramids, houses, gates. Meters; x goes to the right, y along
   the road, z up. Everything is made here when the theme starts, in a few hundredths of a second; nothing is fetched.

   THE SAVED PARTS for a new stretch: `solid` (box, beam, palm, pole, house) and `tubes` (line, bow, frame). A stretch is one function in STRETCHES. */
import { TINTS, type Sign, type Tint } from "./signs";

/** on the road a tint is a share of the three colors of the world (moods.ts), so that all lines change together */
const SHARES: Record<string, V3> = { pink: [1, 0, 0], cyan: [0, 1, 0], violet: [0, 0, 1], amber: [0, 0, 1], white: [0.5, 0.5, 0.3] };

export type V3 = [number, number, number];
/** kinds of solid things, as in SOLID_FS */
const METAL = 0, TRUNK = 1, LEAF = 2, BOARD = 3, STONE = 4, HOUSE = 5, GLASS = 6;
export const SOLID = 10, TUBE = 12; // numbers for a corner, and for a piece of tube

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** the same chance for everybody: a number from 0 to 1 for each `n` */
export const luck = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** corners and pieces, kept in slices of the road, so that only what is near is drawn */
export class Heap {
  private slices = new Map<number, number[]>();
  constructor(private slice = 0) {}
  at(y: number) { const k = this.slice ? Math.floor(y / this.slice) : 0; let s = this.slices.get(k); if (!s) this.slices.set(k, (s = [])); return s; }
  /** all numbers in the order of the road, and where each slice begins (in corners or pieces of `each` numbers) */
  close(each: number) {
    const keys = [...this.slices.keys()].sort((a, b) => a - b), out = new Float32Array(keys.reduce((n, k) => n + this.slices.get(k)!.length, 0)), first: [number, number, number][] = [];
    let n = 0;
    for (const k of keys) { const s = this.slices.get(k)!; out.set(s, n); first.push([k * this.slice, n / each, s.length / each]); n += s.length; }
    return { data: out, slices: first };
  }
}

export class Builder {
  solids: Heap; tubes: Heap;
  constructor(private slice = 0) { this.solids = new Heap(slice); this.tubes = new Heap(slice); }

  /* ---------- solid ---------- */
  quad(a: V3, b: V3, c: V3, d: V3, kind: number, uv: [number, number, number, number] = [0, 0, 1, 1], own = 0, y = a[1]) {
    const n = unit(cross(sub(b, a), sub(d, a))), out = this.solids.at(y), [u0, v0, u1, v1] = uv;
    const put = (p: V3, u: number, v: number) => out.push(...p, ...n, u, v, kind, own);
    put(a, u0, v0); put(b, u1, v0); put(c, u1, v1); put(a, u0, v0); put(c, u1, v1); put(d, u0, v1);
  }
  box(x: number, y: number, z: number, w: number, d: number, h: number, kind = METAL, own = 0) {
    const [X, Y, Z] = [x + w, y + d, z + h], q = (a: V3, b: V3, c: V3, e: V3, u: number, v: number) => this.quad(a, b, c, e, kind, [0, 0, u, v], own, y);
    q([x, y, z], [X, y, z], [X, y, Z], [x, y, Z], w, h); q([X, Y, z], [x, Y, z], [x, Y, Z], [X, Y, Z], w, h);
    q([x, Y, z], [x, y, z], [x, y, Z], [x, Y, Z], d, h); q([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z], d, h);
    q([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], w, d);
  }
  /** a round bar from a to b */
  beam(a: V3, b: V3, r: number, R = r, kind = METAL, sides = 6, v0 = 0) {
    const e = unit(sub(b, a)), u = unit(cross(e, Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(e, u), long = Math.hypot(...sub(b, a));
    const p = (c: V3, k: number, s: number): V3 => { const g = (s / sides) * Math.PI * 2, x = Math.cos(g) * k, y = Math.sin(g) * k; return [c[0] + u[0] * x + w[0] * y, c[1] + u[1] * x + w[1] * y, c[2] + u[2] * x + w[2] * y]; };
    for (let s = 0; s < sides; s++) this.quad(p(a, r, s), p(a, r, s + 1), p(b, R, s + 1), p(b, R, s), kind, [s / sides, v0, (s + 1) / sides, v0 + long], 0, a[1]);
  }
  palm(x: number, y: number, h: number, seed: number) {
    const lean = (luck(seed) - 0.5) * 2.6, back = (luck(seed + 1) - 0.5) * 2, n = 7;
    const at = (t: number): V3 => [x + lean * t * t, y + back * t * t, h * t];
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); this.beam(a, b, 0.2 - 0.1 * (i / n) + (i ? 0 : 0.12), 0.2 - 0.1 * ((i + 1) / n), TRUNK, 6, (h * i) / n); }
    const top = at(1), leaves = 15;
    for (let k = 0; k < leaves; k++) {
      const g = ((k + luck(seed + k) * 0.7) / leaves) * Math.PI * 2, long = 2.6 + luck(seed + k * 3) * 1.1, up = k % 3 === 0 ? 1.15 : k % 3 === 1 ? 0.62 : 0.12, dir: V3 = [Math.cos(g), Math.sin(g), 0], side: V3 = [-dir[1], dir[0], 0];
      const p = (t: number, s: number): V3 => {
        const out = long * (t - 0.12 * t * t), z = up * long * 0.55 * t - (0.5 + 0.22 * (2 - up)) * long * 0.62 * t * t, wide = 0.62 * s, hang = -Math.abs(s) * 0.34;
        return [top[0] + dir[0] * out + side[0] * wide, top[1] + dir[1] * out + side[1] * wide, top[2] + z + hang];
      };
      const m = 6;
      for (let i = 0; i < m; i++) for (const s of [-1, 1]) this.quad(p(i / m, 0), p((i + 1) / m, 0), p((i + 1) / m, s), p(i / m, s), LEAF, [i / m, 0, (i + 1) / m, s], luck(seed + k * 7), y);
    }
  }
  house(x: number, y: number, w: number, d: number, h: number, seed: number) {
    this.box(x, y, 0, w, d, h, HOUSE, luck(seed));
    if (luck(seed + 3) > 0.5) this.box(x + w * 0.3, y + d * 0.3, h, w * 0.3, d * 0.3, 2.2, METAL);
  }

  /* ---------- tubes ---------- */
  /** a line of pieces; `part` is what can move or be switched, `k` how bright it is */
  line(pts: V3[], tint: Tint | V3, r: number, { part = 0, kind = 0, k = 1, y = pts[0][1] }: { part?: number; kind?: number; k?: number; y?: number } = {}) {
    const c = typeof tint === "string" ? ((this.slice && SHARES[tint]) || TINTS[tint]) : tint, out = this.tubes.at(y);
    for (let i = 1; i < pts.length; i++) out.push(...pts[i - 1], ...pts[i], c[0] * k, c[1] * k, c[2] * k, r, part, kind);
  }
  bow(x: number, y: number, z: number, R: number, tint: Tint, r: number, from = 0, to = 360, n = 30, k = 1) {
    this.line(Array.from({ length: n + 1 }, (_, i) => { const g = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + R * Math.cos(g), y, z + R * Math.sin(g)] as V3; }), tint, r, { k });
  }
  frame(y: number, pts: [number, number][], tint: Tint, r = 0.06, k = 1, dark = 0) {
    const ring = [...pts, pts[0]].map(([x, z]): V3 => [x, y, z]);
    this.line(ring, tint, r, { k });
    if (dark) for (let i = 1; i < ring.length; i++) if (Math.max(ring[i - 1][2], ring[i][2]) > 0.1) this.beam([ring[i - 1][0], y + 0.16, ring[i - 1][2]], [ring[i][0], y + 0.16, ring[i][2]], dark, dark, METAL, 5); // no beam across the road
  }
}

/* ---------- a sign: its tubes in front of a dark board ---------- */
/** a path (M L H V Q C A Z) as many short pieces. The browser's own reader of paths stops the page for more than half a second here. */
function trace(d: string): [number, number][] {
  const out: [number, number][] = []; let x = 0, y = 0;
  const go = (a: number, b: number) => { out.push([a, b]); x = a; y = b; };
  for (const [, c, rest] of d.matchAll(/([MLHVQCAZ])([^MLHVQCAZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (c === "Z") go(out[0][0], out[0][1]);
    else if (c === "H") n.forEach((a) => go(a, y));
    else if (c === "V") n.forEach((b) => go(x, b));
    else if (c === "Q" || c === "C") for (let i = 0, k = c === "Q" ? 4 : 6; i < n.length; i += k) {
      const p = [x, y, ...n.slice(i, i + k)];
      const at = (t: number, o: number) => { const u = 1 - t; return k === 4 ? u * u * p[o] + 2 * u * t * p[o + 2] + t * t * p[o + 4] : u ** 3 * p[o] + 3 * u * u * t * p[o + 2] + 3 * u * t * t * p[o + 4] + t ** 3 * p[o + 6]; };
      for (let j = 1; j <= 24; j++) go(at(j / 24, 0), at(j / 24, 1));
    }
    else if (c === "A") for (let i = 0; i < n.length; i += 7) {
      const [r0, ry, tilt, large, sweep, ex, ey] = n.slice(i, i + 7), cos = Math.cos((tilt * Math.PI) / 180), sin = Math.sin((tilt * Math.PI) / 180), f = r0 / ry;
      // an ellipse is turned back and stretched to a circle, and each point goes the same way back
      const to = (a: number, b: number) => [a * cos + b * sin, (b * cos - a * sin) * f], put = (a: number, b: number) => go(a * cos - (b / f) * sin, a * sin + (b / f) * cos);
      const [sx, sy] = to(x, y), [tx, ty] = to(ex, ey), dx = tx - sx, dy = ty - sy, l = Math.hypot(dx, dy);
      if (!l) continue;
      const r = Math.max(r0, l / 2), h = Math.sqrt(r * r - (l * l) / 4) * (large === sweep ? -1 : 1), cx = sx + dx / 2 - (dy / l) * h, cy = sy + dy / 2 + (dx / l) * h, a = Math.atan2(sy - cy, sx - cx);
      let turn = Math.atan2(ty - cy, tx - cx) - a;
      if (sweep && turn <= 0) turn += 2 * Math.PI;
      if (!sweep && turn >= 0) turn -= 2 * Math.PI;
      const m = Math.ceil(Math.abs(turn) / 0.08);
      for (let j = 1; j < m; j++) put(cx + r * Math.cos(a + (turn * j) / m), cy + r * Math.sin(a + (turn * j) / m));
      go(ex, ey);
    }
    else for (let i = 0; i < n.length; i += 2) go(n[i], n[i + 1]);
  }
  return out;
}
/** a stroke as points, close together where it bends */
export function points(d: string): [number, number][][] {
  return d.split(/(?=M)/).filter(Boolean).map((one) => {
    const way = trace(one), far = [0];
    if (way.length < 2) way.push(way[0]);
    for (let i = 1; i < way.length; i++) far.push(far[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
    const long = far[far.length - 1], n = Math.max(2, Math.ceil(long / 1.1)); let k = 1;
    const all = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const at = (long * i) / n; while (k < way.length - 1 && far[k] < at) k++;
      const a = way[k - 1], b = way[k], t = Math.min(1, (at - far[k - 1]) / (far[k] - far[k - 1] || 1));
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    });
    const out = [all[0]];
    for (let i = 1; i < all.length - 1; i++) { // a point stays when leaving it out would move the line
      const a = out[out.length - 1], b = all[i + 1], c = all[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let off = 0; for (let j = i; j > 0 && all[j] !== a; j--) off = Math.max(off, Math.abs((b[0] - a[0]) * (a[1] - all[j][1]) - (a[0] - all[j][0]) * (b[1] - a[1])) / l);
      if (off > 0.12 || Math.hypot(c[0] - a[0], c[1] - a[1]) > 14) out.push(c);
    }
    out.push(all[all.length - 1]);
    return out;
  });
}
/** Parts of a sign: 0 the frame, 1 the tubes that stay, 2 and 3 its moving parts, 4 and 5 the two pictures that take turns. */
export const FRAME = 0, STAYS = 1, MOVES = 2, SETS = 4;
export type Built = { solids: Float32Array; tubes: Float32Array; w: number; h: number; color: V3; scale: number };

/** `wide` and `high` are the most that the picture may measure in meters. `legs`: two posts under it, or a gantry over the road. The middle of its lower edge is 0,0,0. */
export function buildSign(sign: Sign, wide: number, high: number, legs: "posts" | "gantry", lift: number, thick = 0.062): Built {
  const b = new Builder(), s = Math.min(wide / sign.w, high / sign.h), pad = 0.55, w = sign.w * s + pad * 2, h = sign.h * s + pad * 2, r = thick * Math.max(1, s / 0.055) ** 0.5;
  const X = (x: number) => (x - sign.w / 2) * s, Z = (y: number) => h - pad - y * s, count: V3 = [0, 0, 0];
  for (const t of sign.tubes) {
    const part = t.set !== undefined ? SETS + t.set : t.part !== undefined ? MOVES + t.part : STAYS, c = TINTS[t.c];
    for (const line of points(t.d)) {
      b.line(line.map(([x, y]): V3 => [X(x), t.thin ? -0.14 : -0.22, Z(y)]), t.c, t.thin ? r * 0.55 : r, { part, k: t.thin ? 0.62 : 1, y: 0 });
      const long = line.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0) * s;
      for (let i = 0; i < 3; i++) count[i] += c[i] * long * (t.thin ? 0.4 : 1) * (t.set !== undefined ? 0.5 : 1);
    }
  }
  const most = Math.max(...count) || 1;
  const color = count.map((v) => v / most) as V3;
  // the board, its edge, and the thin tube that runs around it
  b.box(-w / 2, 0, 0, w, 0.22, h, BOARD);
  const m = 0.16, first = sign.tubes[0]?.c ?? "pink";
  b.line([[-w / 2 + m, -0.06, m], [w / 2 - m, -0.06, m], [w / 2 - m, -0.06, h - m], [-w / 2 + m, -0.06, h - m], [-w / 2 + m, -0.06, m]], first, 0.022, { part: FRAME, k: 0.55, y: 0 });
  // behind it a frame of bars
  for (const z of [0.3, h / 2, h - 0.3]) b.beam([-w / 2, 0.42, z], [w / 2, 0.42, z], 0.06);
  if (legs === "posts") {
    for (const x of [-w * 0.32, w * 0.32]) { b.beam([x, 0.42, -lift], [x, 0.42, h - 0.2], 0.15, 0.13); b.box(x - 0.4, 0.02, -lift, 0.8, 0.8, 0.3, STONE); }
    b.beam([-w * 0.32, 0.42, -lift * 0.86], [w * 0.32, 0.42, -0.1], 0.05); b.beam([w * 0.32, 0.42, -lift * 0.86], [-w * 0.32, 0.42, -0.1], 0.05);
  } else {
    const side = Math.max(7.1, w / 2 + 0.5);
    for (const x of [-side, side]) { b.beam([x, 0.42, -lift], [x, 0.42, h * 0.72], 0.2, 0.16); b.box(x - 0.5, -0.1, -lift, 1, 1, 0.5, STONE); }
    for (const z of [h * 0.3, h * 0.68]) b.beam([-side, 0.42, z], [side, 0.42, z], 0.08);
    const bays = 8; for (let i = 0; i < bays; i++) { const x0 = -side + (side * 2 * i) / bays, x1 = x0 + (side * 2) / bays; b.beam([x0, 0.42, h * (i % 2 ? 0.3 : 0.68)], [x1, 0.42, h * (i % 2 ? 0.68 : 0.3)], 0.045, 0.045, METAL, 4); }
  }
  // its cable, hanging down to the ground
  const cx = w * 0.32 + 0.24;
  b.line(Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [cx + Math.sin(t * 3.1) * 0.35, 0.3, h * 0.2 * (1 - t) - lift * t]; }), [0.05, 0.035, 0.08], 0.03, { part: FRAME, kind: 3, y: 0 });
  return { solids: b.solids.close(SOLID).data, tubes: b.tubes.close(TUBE).data, w, h, color, scale: s };
}

/** what his portrait hangs on: a board with a thin tube around it and two posts of `legs` meters. The middle of the picture's lower edge is 0,0,0. */
export function buildStand(w: number, h: number, legs: number) {
  const b = new Builder(), m = w * 0.06, d = w * 0.06, r = w * 0.022;
  b.box(-w / 2 - m, 0.01, -m, w + 2 * m, d, h + 2 * m, BOARD);
  for (const x of [-w * 0.3, w * 0.3]) { b.beam([x, d + r, -legs], [x, d + r, h * 0.5], r, r, METAL, 8); b.box(x - r * 2.4, d - r * 1.4, -legs, r * 4.8, r * 4.8, r * 1.8, STONE); }
  b.beam([-w * 0.3, d + r, -legs * 0.45], [w * 0.3, d + r, -legs * 0.45], r * 0.6);
  const e = m * 0.5;
  b.line([[-w / 2 - e, -0.01, -e], [w / 2 + e, -0.01, -e], [w / 2 + e, -0.01, h + e], [-w / 2 - e, -0.01, h + e], [-w / 2 - e, -0.01, -e]], "cyan", w * 0.0042, { y: 0 });
  return { solids: b.solids.close(SOLID).data, tubes: b.tubes.close(TUBE).data };
}

/* ---------- the three places after the papers ---------- */
/** the screen of the drive-in: how wide, how high, how far above the road */
export const SCREEN = { w: 23, h: 10, z: 3.2 };
/** the business building: how wide and how high */
export const SPEARS = { w: 69, h: 19.5 };
/** the rows of the drive-in lie higher than the road, so that everybody sees the screen */
const RAMP = 0.95;

/** THE DRIVE-IN (Teaching): a screen over the road, rows of cars that look at it, strings of lamps */
function driveIn(b: Builder, y: number) {
  const { w, h, z } = SCREEN, l = w / 2;
  b.box(-l - 0.5, y, z - 0.5, w + 1, 0.5, h + 1, BOARD);
  for (const [m, tint, r] of [[0.28, "pink", 0.075], [0.62, "cyan", 0.035]] as const) b.frame(y - 0.06, [[-l - m, z - m], [l + m, z - m], [l + m, z + h + m], [-l - m, z + h + m]], tint, r);
  for (const x of [-l + 0.6, -7.6, 7.6, l - 0.6]) { b.beam([x, y + 1.4, 0], [x, y + 1.4, z + h], 0.24, 0.18); b.beam([x, y + 5.5, 0], [x, y + 1.4, z + h * 0.7], 0.16, 0.12); b.box(x - 0.6, y + 0.9, 0, 1.2, 1.2, 0.5, STONE); }
  for (let i = 0; i < 6; i++) { const x0 = -l + 0.6 + ((w - 1.2) * i) / 6, x1 = x0 + (w - 1.2) / 6; b.beam([x0, y + 1.4, i % 2 ? z - 0.4 : z - 2], [x1, y + 1.4, i % 2 ? z - 2 : z - 0.4], 0.07); }
  b.beam([-l + 0.6, y + 1.4, z - 2], [l - 0.6, y + 1.4, z - 2], 0.09);
  // the cars, seen from behind
  const car = (x: number, Y: number, n: number) => {
    const up = (p: V3): V3 => [p[0], p[1], p[2] + RAMP], q = (a: V3, d: V3, e: V3, f: V3) => b.quad(up(a), up(d), up(e), up(f), METAL, [0, 0, 1, 1], 0, Y), box = (X: number, y: number, z: number, w: number, d: number, h: number, kind = METAL) => b.box(X, y, z + RAMP, w, d, h, kind), tube = (pts: V3[], tint: Tint, r: number, k = 1) => b.line(pts.map(up), tint, r, { k }), flat = luck(n + 5) > 0.5;
    box(x - 0.96, Y, 0.34, 1.92, 4.5, 0.6);
    for (const s of [-1, 1]) for (const d of [0.55, 3.3]) box(x + s * 0.86 - 0.13, Y + d, 0, 0.26, 0.66, 0.62, BOARD);
    const [y0, y1, y2, y3] = flat ? [0.5, 1.7, 2.6, 3.5] : [0.9, 1.35, 2.9, 3.6], [B, T] = [0.84, 0.66], Z = 0.94, H = flat ? 1.32 : 1.46;
    q([x - B, Y + y0, Z], [x + B, Y + y0, Z], [x + T, Y + y1, H], [x - T, Y + y1, H]); q([x - T, Y + y1, H], [x + T, Y + y1, H], [x + T, Y + y2, H], [x - T, Y + y2, H]); q([x - T, Y + y2, H], [x + T, Y + y2, H], [x + B, Y + y3, Z], [x - B, Y + y3, Z]);
    for (const s of [-1, 1]) q([x + s * B, Y + y0, Z], [x + s * B, Y + y3, Z], [x + s * T, Y + y2, H], [x + s * T, Y + y1, H]);
    if (flat) tube([[x - 0.86, Y - 0.04, 0.74], [x + 0.86, Y - 0.04, 0.74]], "pink", 0.04); else for (const s of [-1, 1]) tube([[x + s * 0.86, Y - 0.04, 0.74], [x + s * 0.42, Y - 0.04, 0.74]], "pink", 0.06);
    tube([[x - 0.96, Y - 0.02, 0.36], [x - 0.96, Y - 0.02, Z], [x - B, Y + y0, Z], [x - T, Y + y1 - 0.03, H], [x + T, Y + y1 - 0.03, H], [x + B, Y + y0, Z], [x + 0.96, Y - 0.02, Z], [x + 0.96, Y - 0.02, 0.36]], "violet", 0.02, 0.8);
  };
  let n = 0;
  for (const d of [9, 17, 25]) for (const s of [-1, 1]) b.quad([s * 7.6, y - d - 1.5, 0], [s * 25, y - d - 1.5, 0], [s * 25, y - d - 0.4, RAMP], [s * 7.6, y - d - 0.4, RAMP], STONE), b.quad([s * 7.6, y - d - 0.4, RAMP], [s * 25, y - d - 0.4, RAMP], [s * 25, y - d + 5.4, RAMP], [s * 7.6, y - d + 5.4, RAMP], STONE);
  for (const [row, d] of [[0, 9], [1, 17], [2, 25]]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) if (luck(++n * 3) > 0.16) car(s * (9.2 + i * 3.1 + (row % 2) * 1.1), y - d, n);
  // strings of lamps from the corners of the screen to poles at the sides
  for (const s of [-1, 1]) for (const d of [7, 27]) {
    const a: V3 = [s * (l + 0.4), y, z + h + 0.3], e: V3 = [s * 25.5, y - d, 7.4], at = (t: number): V3 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, a[2] + (e[2] - a[2]) * t - 9 * t * (1 - t)];
    b.beam([e[0], e[1], 0], e, 0.13, 0.09); b.line(Array.from({ length: 15 }, (_, i) => at(i / 14)), [0.1, 0.06, 0.1], 0.014, { kind: 3, y });
    for (let i = 1; i < 16; i++) { const p = at(i / 16); b.line([p, [p[0], p[1], p[2] - 0.2]], i % 2 ? "cyan" : "white", 0.06, { y }); }
  }
}

/** THE TUNNEL OF PAGES (CV): between the gates, which have the shape of a sheet there (moods.ts), thinner sheets, and lines that run along their corners */
function pages(b: Builder, from: number, to: number) {
  for (let y = from, i = 0; y < to; y += 11, i++) b.frame(y, [[-8.3, 0.05], [8.3, 0.05], [8.3, 15.6], [3.4, 20.5], [-8.3, 20.5]], i % 2 ? "violet" : "cyan", 0.03, 0.7, 0.13);
  for (let y = from; y < to; y += 5.5) for (const [x, z, t] of [[-8.3, 20.5, "pink"], [-8.3, 10, "pink"], [8.3, 15.6, "cyan"], [8.3, 8, "cyan"], [3.4, 20.5, "cyan"]] as const) b.line([[x, y, z], [x, y + 5.5, z]], t, 0.034, { kind: 1 });
}

/** THE BUSINESS BUILDING at the end of the road (Contact): two towers with a tall arched window each, and between them the low wing, which bends back behind its columns */
function spears(b: Builder, y: number) {
  const o = { y };
  for (const s of [-1, 1]) {
    const tint: Tint = s < 0 ? "pink" : "cyan", X = (x: number) => s * x, mid = 26, f = y - 0.08;
    const wall = (x0: number, x1: number, d0: number, d1: number, h: number) => b.box(Math.min(X(x0), X(x1)), y + d0, 0, Math.abs(x1 - x0), d1 - d0, h);
    wall(19.5, 32.5, 0, 13, 18.7); wall(19.1, 32.9, -0.4, 13.4, 0.5); b.box(Math.min(X(19.1), X(32.9)), y - 0.35, 18.7, 13.8, 13.6, 0.7, STONE);
    // the gables that lean on the tower
    wall(16, 19.5, 1.2, 13, 11.5); b.quad([X(16), y + 1.2, 11.5], [X(19.5), y + 1.2, 11.5], [X(19.5), y + 1.2, 14.8], [X(19.5), y + 1.2, 14.8], METAL, [0, 0, 1, 1], 0, y);
    b.quad([X(16), y + 1.2, 11.5], [X(16), y + 13, 11.5], [X(19.5), y + 13, 14.8], [X(19.5), y + 1.2, 14.8], METAL, [0, 0, 1, 1], 0, y);
    wall(32.5, 34.5, 1.2, 13, 11.6); b.quad([X(34.5), y + 1.2, 11.6], [X(32.5), y + 1.2, 11.6], [X(32.5), y + 1.2, 13.6], [X(32.5), y + 1.2, 13.6], METAL, [0, 0, 1, 1], 0, y);
    b.line([[X(16), y + 1.1, 11.5], [X(19.5), y + 1.1, 14.8]], tint, 0.07, o); b.line([[X(34.5), y + 1.1, 0.2], [X(34.5), y + 1.1, 11.6], [X(32.5), y + 1.1, 13.6]], tint, 0.07, o);
    // the edges of the tower and its two cornices
    b.line([[X(19.5), f, 0.2], [X(19.5), f, 18.5]], tint, 0.085, o); b.line([[X(32.5), f, 0.2], [X(32.5), f, 18.5]], tint, 0.085, o);
    b.line([[X(19), y - 0.45, 19.4], [X(33), y - 0.45, 19.4]], tint, 0.1, o); b.line([[X(19.2), y - 0.45, 18.6], [X(32.8), y - 0.45, 18.6]], "violet", 0.05, o);
    // the window: glass with light behind it, five columns, the bow with its rays
    const g = y - 0.04, bow = (r: number, n = 20): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = (Math.PI * i) / n; return [X(mid) + r * Math.cos(a), f, 12.3 + r * Math.sin(a)]; });
    b.quad([X(mid) - 4, g, 1], [X(mid) + 4, g, 1], [X(mid) + 4, g, 12.3], [X(mid) - 4, g, 12.3], GLASS, [0, 0, 8, 11.3], 0, y);
    const half = bow(4);
    for (let i = 1; i < half.length; i++) { const p: V3 = [half[i][0], g, half[i][2]]; b.quad([X(mid), g, 12.3], [half[i - 1][0], g, half[i - 1][2]], p, p, GLASS, [4, 11.3, 4, 13], 0, y); }
    b.line(bow(4), "white", 0.075, o); b.line(bow(5), tint, 0.06, o); b.line(bow(2, 12), "violet", 0.035, o);
    for (let i = 1; i < 6; i++) { const a = (Math.PI * i) / 6; b.line([[X(mid) + 2 * Math.cos(a), f, 12.3 + 2 * Math.sin(a)], [X(mid) + 4 * Math.cos(a), f, 12.3 + 4 * Math.sin(a)]], "violet", 0.03, o); }
    for (const z of [12.3, 11.7]) b.line([[X(mid) - 5, f, z], [X(mid) + 5, f, z]], z > 12 ? "white" : tint, 0.055, o);
    for (let i = 0; i < 5; i++) { const x = X(mid) - 4.6 + i * 2.3; b.beam([x, y - 0.3, 0.6], [x, y - 0.3, 11.7], 0.24, 0.2, STONE); b.line([[x, y - 0.56, 0.9], [x, y - 0.56, 11.6]], "white", 0.055, o); }
    // the pillar at the gate
    b.box(X(9.4) - 1, y - 15, 0, 2, 2, 3.2, METAL); b.box(X(9.4) - 1.2, y - 15.2, 3.2, 2.4, 2.4, 0.4, STONE);
    b.frame(y - 15.24, [[X(9.4) - 0.8, 0.3], [X(9.4) + 0.8, 0.3], [X(9.4) + 0.8, 2.9], [X(9.4) - 0.8, 2.9]], tint, 0.05); b.line([[X(9.4) - 1.2, y - 15.3, 3.6], [X(9.4) + 1.2, y - 15.3, 3.6]], tint, 0.05);
  }
  // the low wing: a half ellipse of 36 fields, three floors of rooms behind two floors of columns
  const N = 36, at = (i: number, k = 1): [number, number] => { const a = (Math.PI * i) / N; return [-(16 * k) * Math.cos(a), y + 2 + 21 * k * Math.sin(a)]; };
  const run = (z: number, k: number, tint: Tint, r: number) => b.line(Array.from({ length: N + 1 }, (_, i): V3 => [...at(i, k), z]), tint, r, o);
  let long = 0;
  for (let i = 0; i < N; i++) {
    const [p, q, P, Q, R, S] = [at(i), at(i + 1), at(i, 1.16), at(i + 1, 1.16), at(i, 1.5), at(i + 1, 1.5)], l = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    b.quad([...P, 0], [...Q, 0], [...Q, 11.5], [...P, 11.5], HOUSE, [long, 0.4, long + l, 11.9], 0.31, y); long += l;
    for (const z of [4, 11]) { b.quad([...p, z], [...q, z], [...q, z + 0.5], [...p, z + 0.5], STONE, [0, 0, 1, 1], 0, y); b.quad([...p, z], [...q, z], [...Q, z], [...P, z], METAL, [0, 0, 1, 1], 0, y); }
    b.quad([...p, 11.5], [...q, 11.5], [...S, 15], [...R, 15], METAL, [0, 0, 1, 1], 0, y);
    b.beam([...p, 0], [...p, 11.2], 0.2, 0.17, STONE, 5); b.line([[...p, 0.3], [...p, 10.9]], "white", 0.04, { y, k: 0.85 });
    if (i % 3 === 1 && i > 4 && i < N - 5) { const c = at(i + 0.5, 1.14); b.box(c[0] - 0.6, c[1], 12, 1.2, 1.4, 1.5, METAL); b.line([[c[0] - 0.6, c[1] - 0.05, 12], [c[0] - 0.6, c[1] - 0.05, 13.4], [c[0], c[1] - 0.05, 14], [c[0] + 0.6, c[1] - 0.05, 13.4], [c[0] + 0.6, c[1] - 0.05, 12]], "violet", 0.035, o); }
  }
  run(11.5, 1, "pink", 0.08); run(10.9, 1, "cyan", 0.045); run(4.5, 1, "cyan", 0.05); run(4, 1, "violet", 0.035); run(15, 1.5, "violet", 0.06);
}

/* ---------- the road from its beginning to its end ---------- */
export const SLICE = 40, CV = 150; // the length of a slice; how far one drives while the CV is read
export type Plan = { from: number; long: number; end: number; teaching: number; cv: number; contact: number; free: (y: number, side: number) => boolean };
export function buildRoad({ from, long, teaching, cv, contact, free }: Plan) {
  const b = new Builder(SLICE), start = -30, stretch = (n: number) => from + long * n;

  // the rails of light, a guard rail with its posts, on the whole way
  for (let y = start; y < contact - 18; y += 5) for (const s of [-1, 1]) {
    const tint: Tint = s < 0 ? "pink" : "cyan";
    b.line([[s * 6.75, y, 0.92], [s * 6.75, y + 5, 0.92]], tint, 0.052, { kind: 1 });
    b.line([[s * 6.22, y, 0.07], [s * 6.22, y + 5, 0.07]], tint, 0.03, { kind: 1, k: 0.6 });
    for (const [x0, z0, x1, z1] of [[6.7, 0.42, 6.6, 0.5], [6.6, 0.5, 6.7, 0.58], [6.7, 0.58, 6.6, 0.66], [6.6, 0.66, 6.7, 0.74]]) b.quad([s * x0, y, z0], [s * x0, y + 5, z0], [s * x1, y + 5, z1], [s * x1, y, z1], METAL);
    b.box(s * 6.8 - 0.06, y, 0, 0.12, 0.1, 0.92, METAL);
  }
  // grains of dust that go by; the graphics card keeps them around the camera
  for (let i = 0; i < 130; i++) { const s = luck(i * 3.1) - 0.5, p: V3 = [Math.sign(s) * (0.7 + Math.abs(s) * 26), luck(i * 1.7) * 54, 0.2 + luck(i * 2.3) ** 1.6 * 8]; b.line([p, p], i % 3 ? (s < 0 ? "pink" : "cyan") : "white", 0.011, { kind: 2, k: 0.9, y: -1e6 }); }

  // THE PALM COAST: two rows of palms
  for (let y = start + 8, i = 0; y < stretch(1) + 34; y += 12.5, i++) for (const s of [-1, 1]) {
    const Y = y + (luck(i * 2 + s) - 0.5) * 5, thin = y > stretch(1) - 10 && i % 2;
    if (free(Y, s) && !thin) b.palm(s * (8.6 + luck(i * 5 + s) * 0.9), Y, 7.6 + luck(i * 7 + s) * 3.4, i * 13 + s);
    if (i % 2 === 0) b.palm(s * (15 + luck(i * 11 + s) * 9), Y + 6, 8 + luck(i * 9 + s) * 5, i * 17 + s + 500);
  }

  // THE POWER POLES, with wires that hang from one to the next
  const poles = (s: number, x: number, y0: number, y1: number, high: number) => {
    let last: V3[] | null = null;
    for (let y = y0; y < y1; y += 21) {
      b.beam([x, y, 0], [x, y, high], 0.17, 0.12, TRUNK);
      const now: V3[] = [];
      for (const z of [high - 0.6, high - 2]) { b.box(x - 1.5, y - 0.07, z - 0.07, 3, 0.14, 0.14, TRUNK); for (const dx of [-1.35, 1.35]) { now.push([x + dx, y, z + 0.32]); b.beam([x + dx, y, z], [x + dx, y, z + 0.32], 0.07, 0.05, STONE, 5); } }
      b.line([[x - 1.5, y - 0.1, high - 0.6], [x + 1.5, y - 0.1, high - 0.6]], s < 0 ? "pink" : "cyan", 0.03, { k: 0.8 });
      if (last) for (let i = 0; i < now.length; i++) b.line(Array.from({ length: 9 }, (_, j): V3 => { const t = j / 8; return [now[i][0], last![i][1] + 21 * t, last![i][2] - 1.5 * 4 * t * (1 - t)]; }), [0.12, 0.06, 0.12], 0.016, { kind: 3 });
      last = now;
    }
  };
  poles(-1, -14.8, stretch(1) - 22, stretch(2) + 22, 10.4);
  poles(1, 15.5, stretch(1) - 6, stretch(2) + 16, 9.2);

  // THE TUNNEL OF RINGS
  for (let y = stretch(2) + 4, i = 0; y < stretch(3) - 4; y += 8.2, i++) {
    const R = 9.6; b.bow(0, y, 2.9, R, i % 4 === 0 ? "cyan" : i % 4 === 2 ? "pink" : "violet", 0.055, -17, 197, 34, i % 2 ? 0.75 : 1);
    if (i % 2 === 0) for (let k = 0; k < 24; k++) { const g = ((-17 + (214 * k) / 24) * Math.PI) / 180, h = ((-17 + (214 * (k + 1)) / 24) * Math.PI) / 180, q = R + 0.24; b.beam([q * Math.cos(g), y + 0.1, 2.9 + q * Math.sin(g)], [q * Math.cos(h), y + 0.1, 2.9 + q * Math.sin(h)], 0.14, 0.14, METAL, 4); }
  }

  // THE WIRE PYRAMIDS
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1, y = stretch(3) + 4 + i * (long / 10.5), half = 8 + luck(i * 3) * 11, x = s * (half + 15 + luck(i) * 14), high = half * (1.15 + luck(i + 4) * 0.5), tint: Tint = i % 3 === 0 ? "cyan" : i % 3 === 1 ? "pink" : "violet", base: V3[] = [[x - half, y - half, 0], [x + half, y - half, 0], [x + half, y + half, 0], [x - half, y + half, 0]], tip: V3 = [x, y, high];
    base.forEach((p, k) => { const q = base[(k + 1) % 4]; b.quad(p, q, tip, tip, BOARD, [0, 0, 1, 1], 0, y); b.line([p, tip], tint, 0.07, { y }); b.line([p, q], tint, 0.05, { y }); });
    for (let l = 1; l < 7; l++) { const t = l / 7, ring = base.map((p): V3 => [p[0] + (tip[0] - p[0]) * t, p[1] + (tip[1] - p[1]) * t, high * t - 0.02]); b.line([...ring, ring[0]], tint, 0.028, { k: 0.6, y }); }
  }

  // THE CITY
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1, y = stretch(4) - 14 + (i >> 1) * ((long + 40) / 13), w = 10 + luck(i * 3) * 8, h = 12 + luck(i * 7) ** 1.4 * 36, x = s * (13.5 + luck(i * 5) * 5), x0 = s < 0 ? x - w : x;
    b.house(x0, y, w, 11, h, i * 9); b.house(s < 0 ? x0 - 16 - luck(i) * 10 : x0 + w + 4, y + 5, 15, 13, h * 0.9 + 14 * luck(i * 2), i * 9 + 4);
    const tint: Tint = (["pink", "cyan", "amber", "violet"] as const)[i % 4];
    if (i % 3 !== 2) { const e = s < 0 ? x0 + w + 0.12 : x0 - 0.12, z = 4 + luck(i) * 3; b.line([[e, y + 1, z], [e, y + 1, h * 0.8]], tint, 0.06, { y }); b.line([[e, y + 1.7, z], [e, y + 1.7, h * 0.8]], tint, 0.03, { k: 0.6, y }); }
    b.line([[x0, y - 0.1, h + 0.1], [x0 + w, y - 0.1, h + 0.1]], tint, 0.045, { k: 0.7, y });
  }

  // THE BRIDGE over the grid floor, wide enough that no cable hangs in front of a sign
  for (let y = stretch(5) + 32; y < stretch(6) + 6; y += 44) {
    for (const s of [-1, 1]) {
      b.box(s * 15.2 - 0.7, y, 0, 1.4, 1.6, 25, STONE); b.line([[s * 14.4, y - 0.06, 0.5], [s * 14.4, y - 0.06, 25]], s < 0 ? "pink" : "cyan", 0.05, {});
      for (let k = 1; k < 7; k++) for (const w of [-1, 1]) b.line([[s * 15.2, y + 0.7, 25 - k * 1.4], [s * 14.6, y + 0.7 + w * k * 3.5, 0.3]], s < 0 ? "pink" : "cyan", 0.018, { k: 0.55, y: y + (w * k * 3.5) / 2 });
    }
    for (const z of [17, 23.6]) { b.box(-15, y + 0.2, z, 30, 1.1, 1, STONE); b.line([[-14.4, y - 0.02, z], [14.4, y - 0.02, z]], "violet", 0.04, {}); }
  }

  driveIn(b, teaching); pages(b, cv - 2, cv + CV + 60); spears(b, contact);
  return { solids: b.solids.close(SOLID), tubes: b.tubes.close(TUBE) };
}
