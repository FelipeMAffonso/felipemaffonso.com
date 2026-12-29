/* The solids of which the things of the papers are built, as lists of triangles: for each corner its place, the direction its surface looks to, the direction
   in which its black outline grows, and its ink. Nothing here knows the screen; press.ts prints it. */

export type V3 = [number, number, number];
/** The inks by number: press.ts has their colors by day and by night. */
export const INK = { black: 0, paper: 1, yellow: 2, pink: 3, cyan: 4, orange: 5, green: 6, violet: 7 } as const;
export type Ink = keyof typeof INK;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Turns around x, then y, then z (degrees), then moves. */
export type Pose = { at?: V3; turn?: V3; size?: number; raw?: number[] };
export function matrix({ at = [0, 0, 0], turn = [0, 0, 0], size = 1, raw }: Pose): number[] {
  if (raw) return raw;
  const [x, y, z] = turn.map((d) => (d * Math.PI) / 180), [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  const r = [
    cz * cy, sz * cy, -sy, 0,
    cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx, 0,
    cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx, 0,
  ].map((v) => v * size);
  return [...r, ...at, 1];
}
const go = (m: number[], [x, y, z]: V3, w: number): V3 => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];

/** Cuts an outline into triangles, one corner after another. */
function ears(p: [number, number][]): [number, number, number][] {
  const left = p.map((_, i) => i), found: [number, number, number][] = [];
  const area = (a: number, b: number, c: number) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
  for (let guard = p.length * p.length; left.length > 3 && guard > 0; guard--) {
    const k = left.findIndex((b, i) => {
      const a = left[(i + left.length - 1) % left.length], c = left[(i + 1) % left.length];
      return area(a, b, c) > 1e-9 && !left.some((q) => q !== a && q !== b && q !== c && area(a, b, q) >= 0 && area(b, c, q) >= 0 && area(c, a, q) >= 0);
    });
    if (k < 0) break;
    found.push([left[(k + left.length - 1) % left.length], left[k], left[(k + 1) % left.length]]);
    left.splice(k, 1);
  }
  if (left.length === 3) found.push([left[0], left[1], left[2]]);
  return found;
}

/** A list that solids are added to. */
export class Shape {
  data: number[] = [];
  private tri(p: V3[], n: V3[], hull: V3[], ink: Ink, m: number[]) {
    for (let i = 0; i < 3; i++) this.data.push(...go(m, p[i], 1), ...unit(go(m, n[i], 0)), ...unit(go(m, hull[i], 0)), INK[ink]);
  }
  /** A flat face with three or more corners; `c` is a point inside the solid, away from which the outline grows. */
  private face(p: V3[], ink: Ink, m: number[], c: V3) {
    const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), h = p.map((q) => unit(sub(q, c)));
    for (let i = 1; i < p.length - 1; i++) this.tri([p[0], p[i], p[i + 1]], [n, n, n], [h[0], h[i], h[i + 1]], ink, m);
  }
  /** A box; `taper` makes its top narrower (below 1) or wider. */
  box(w: number, h: number, d: number, ink: Ink, pose: Pose = {}, taper = 1, inks: Partial<Record<"front" | "back" | "left" | "right" | "top" | "bottom", Ink>> = {}) {
    const m = matrix(pose), x = w / 2, y = h / 2, z = d / 2, X = x * taper, Z = z * taper, o: V3 = [0, 0, 0];
    const a: V3 = [-x, -y, z], b: V3 = [x, -y, z], c: V3 = [X, y, Z], e: V3 = [-X, y, Z], A: V3 = [-x, -y, -z], B: V3 = [x, -y, -z], C: V3 = [X, y, -Z], E: V3 = [-X, y, -Z];
    this.face([a, b, c, e], inks.front ?? ink, m, o);
    this.face([B, A, E, C], inks.back ?? ink, m, o);
    this.face([A, a, e, E], inks.left ?? ink, m, o);
    this.face([b, B, C, c], inks.right ?? ink, m, o);
    this.face([e, c, C, E], inks.top ?? ink, m, o);
    this.face([A, B, b, a], inks.bottom ?? ink, m, o);
    return this;
  }
  /** What a potter's wheel makes: a line of points (radius, height) from below to above, turned around the upright axis. Sharp where `hard`. */
  lathe(line: [number, number][], ink: Ink, pose: Pose = {}, { n = 36, hard = false }: { n?: number; hard?: boolean } = {}) {
    const m = matrix(pose), mid = (line[0][1] + line[line.length - 1][1]) / 2, big = Math.max(...line.map(([r]) => r));
    const slope = line.slice(1).map(([r, y], i) => unit([y - line[i][1], line[i][0] - r, 0]));
    const at = (i: number): V3 => { const a = slope[Math.max(0, i - 1)], b = slope[Math.min(slope.length - 1, i)]; return unit([a[0] + b[0], a[1] + b[1], 0]); };
    const spin = ([r, y]: number[], k: number): V3 => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * r, y, -Math.sin(a) * r]; };
    for (let i = 0; i < line.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const p = [spin(line[i], k), spin(line[i], k + 1), spin(line[i + 1], k + 1), spin(line[i + 1], k)];
        const n0 = hard ? slope[i] : at(i), n1 = hard ? slope[i] : at(i + 1);
        const q = [spin(n0, k), spin(n0, k + 1), spin(n1, k + 1), spin(n1, k)];
        const h = p.map((v): V3 => unit([v[0], (v[1] - mid) * Math.min(1, big / Math.max(0.01, Math.abs(line[0][1] - line[line.length - 1][1]))) + 1e-4, v[2]]));
        if (line[i][0] > 1e-5) this.tri([p[0], p[1], p[2]], [q[0], q[1], q[2]], [h[0], h[1], h[2]], ink, m);
        if (line[i + 1][0] > 1e-5) this.tri([p[0], p[2], p[3]], [q[0], q[2], q[3]], [h[0], h[2], h[3]], ink, m);
      }
    return this;
  }
  ball(r: number, ink: Ink, pose: Pose = {}, from = -90, n = 28) {
    const rows = 14;
    return this.lathe(Array.from({ length: rows + 1 }, (_, i): [number, number] => { const a = ((from + ((90 - from) * i) / rows) * Math.PI) / 180; return [i === rows ? 0 : Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), ink, pose, { n });
  }
  /** A round bar with flat ends, standing upright. */
  rod(r: number, h: number, ink: Ink, pose: Pose = {}, top = r, n = 28) {
    return this.lathe([[0, -h / 2], [r, -h / 2], [top, h / 2], [0, h / 2]], ink, pose, { n, hard: true });
  }
  /** A flat form with a thickness: a convex outline (x, y), counterclockwise. */
  slab(line: [number, number][], d: number, ink: Ink, pose: Pose = {}, side: Ink = ink) {
    const m = matrix(pose), z = d / 2, c: V3 = [line.reduce((s, p) => s + p[0], 0) / line.length, line.reduce((s, p) => s + p[1], 0) / line.length, 0];
    this.face(line.map(([x, y]): V3 => [x, y, z]), ink, m, c);
    this.face([...line].reverse().map(([x, y]): V3 => [x, y, -z]), ink, m, c);
    line.forEach(([x, y], i) => { const [X, Y] = line[(i + 1) % line.length]; this.face([[x, y, -z], [X, Y, -z], [X, Y, z], [x, y, z]], side, m, c); });
    return this;
  }
  /** Any outline (x, y), counterclockwise, sawn out of a board; `edge` is how much of its front rim is planed off, which is where it takes light and dots. */
  form(line: [number, number][], d: number, ink: Ink, pose: Pose = {}, edge = 0.03) {
    const m = matrix(pose), z = d / 2, n = line.length, next = (i: number) => (i + 1) % n;
    const out = line.map(([x, y], i): V3 => { const [X, Y] = line[next(i)]; return unit([Y - y, x - X, 0]); });
    const turn = line.map((_, i): V3 => { const a = out[(i + n - 1) % n], b = out[i], u = unit([a[0] + b[0], a[1] + b[1], 0]), k = 1 / Math.max(0.5, u[0] * b[0] + u[1] * b[1]); return [u[0] * k, u[1] * k, 0]; });
    const inner = line.map(([x, y], i): [number, number] => [x - turn[i][0] * edge, y - turn[i][1] * edge]), hull = turn.map(([x, y]): V3 => unit([x, y, 0.3])), back = turn.map(([x, y]): V3 => unit([x, y, -0.3]));
    for (const [a, b, c] of ears(inner)) this.tri([[...inner[a], z], [...inner[b], z], [...inner[c], z]], [[0, 0, 1], [0, 0, 1], [0, 0, 1]], [hull[a], hull[b], hull[c]], ink, m);
    for (const [a, b, c] of ears(line)) this.tri([[...line[c], -z], [...line[b], -z], [...line[a], -z]], [[0, 0, -1], [0, 0, -1], [0, 0, -1]], [back[c], back[b], back[a]], ink, m);
    line.forEach((p, i) => {
      const j = next(i), q = line[j], s = z - edge, flat = out[i], slope = unit([flat[0], flat[1], 1]);
      const four = (v: [V3, V3, V3, V3], k: V3, h: [V3, V3, V3, V3]) => { this.tri([v[0], v[1], v[2]], [k, k, k], [h[0], h[1], h[2]], ink, m); this.tri([v[0], v[2], v[3]], [k, k, k], [h[0], h[2], h[3]], ink, m); };
      four([[...p, -z], [...q, -z], [...q, s], [...p, s]], flat, [back[i], back[j], hull[j], hull[i]]);
      if (edge > 0) four([[...p, s], [...q, s], [...inner[j], z], [...inner[i], z]], slope, [hull[i], hull[j], hull[j], hull[i]]);
    });
    return this;
  }
}
