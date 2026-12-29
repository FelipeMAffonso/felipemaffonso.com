/* FELIPE AS A ROBOT (his words of Dec 28, 2026: "it need to be shader based so it's less like me more like a robot? but it's still me!!"). No photo is in it.
   scripts/themes/neon/robot.py measures his photo: 468 places of his face, and how thick his beard, his mustache and his brows grow at each place.
   Those numbers are public/looks/neon/robot.json, and everything here is made from them in code: plates of metal, strands of hair, his glasses, a beard of thin
   wires that has the same bare patches as his, a neck of rubber rings, his black shirt.
   Units: the top of his forehead is at y 1, his chin at y -1, x to the right of the picture, z to us. robot-paint.ts draws him, him.ts moves him. */

type P3 = number[];
export type Shape = { p: P3[]; t: number[][]; hair: { w: number; h: number; box: number[]; d: string } };
export type Bust = {
  /** place, part, normal, two numbers more: CORNER numbers for each corner */
  corners: Float32Array;
  /** the triangles between them; what is clear (his lenses) is drawn last */
  solid: Uint32Array; clear: Uint32Array;
  /** one row of ROW numbers for each strand of hair and for each wire of the beard; the graphics card bends them */
  strands: Float32Array; wires: Float32Array;
};
export const CORNER = 9, ROW = 12;
export const PART = { face: 1, shell: 2, hair: 3, frame: 4, glass: 5, eye: 6, neck: 7, shirt: 8, ear: 9, light: 10, chrome: 11, wire: 12 };
/** the head as an egg: its middle and its three sizes; the strands follow it */
export const EGG = { mid: [0, 0.42, -0.1], size: [0.88, 1.02, 1.19] };

const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** always the same chance for the same number, so that he looks the same on every visit */
const chance = (n: number) => { const s = Math.sin(n * 91.3458) * 47453.5453; return s - Math.floor(s); };
const rad = Math.PI / 180;
const around_ = <T,>(n: number, f: (w: number) => T, turn = 1) => Array.from({ length: n }, (_, i) => f(((turn * i) / n) * Math.PI * 2));

type NetHow = { round?: boolean; flip?: boolean; k?: number };
type TubeHow = { closed?: boolean; sides?: number; up?: P3; k?: number };

/** Made in pieces: after each `yield` the browser may do something else, so that no piece holds the page up. `many`: how many wires, 1 is all of them. */
export function* buildRobot(shape: Shape, detail = 2, many = 1): Generator<void, Bust> {
  const out: number[] = [], solid: number[] = [], clear: number[] = [], strands: number[] = [], wires: number[] = [];
  const push = (p: P3, n: P3, part: number, k = 0, m = 0) => { out.push(p[0], p[1], p[2], part, n[0], n[1], n[2], k, m); };
  /** a net of places, row after row; round: the last column is the first one again */
  const net = (rows: P3[][], part: number, { round = false, flip = false, k = 0 }: NetHow = {}) => {
    const R = rows.length, C = rows[0].length, at = (r: number, c: number) => rows[Math.min(R - 1, Math.max(0, r))][round ? (c + C) % C : Math.min(C - 1, Math.max(0, c))];
    const nor = (r: number, c: number): P3 => { const n = unit(cross(sub(at(r, c + 1), at(r, c - 1)), sub(at(r + 1, c), at(r - 1, c)))); return flip ? [-n[0], -n[1], -n[2]] : n; };
    const N = rows.map((row, r) => row.map((_, c) => nor(r, c))), none = (n: P3) => dot(n, n) < 0.5;
    N.forEach((row, r) => row.forEach((n, c) => { // a point where all lines meet has the light of its neighbors
      if (!none(n)) return;
      const s = [0, 0, 0];
      for (const near of [N[r - 1], N[r + 1]]) near?.forEach((m, i) => { if (!none(m) && (round || Math.abs(i - c) < 3)) m.forEach((v, j) => (s[j] += v)); });
      row[c] = none(unit(s)) ? [0, 0, 1] : unit(s);
    }));
    const first = out.length / CORNER, to = part === PART.glass ? clear : solid;
    rows.forEach((row, r) => row.forEach((p, c) => push(p, N[r][c], part, k)));
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < (round ? C : C - 1); c++) { const d = (c + 1) % C, a = first + r * C, b = a + C; to.push(a + c, a + d, b + d, a + c, b + d, b + c); }
  };
  /** a tube along a line; `r` may be [across, deep] */
  const tube = (line: P3[], r: number | [number, number], part: number, { closed = false, sides = 10, up = [0, 0, 1], k = 0 }: TubeHow = {}) => {
    const [ra, rb] = Array.isArray(r) ? r : [r, r], n = line.length, rows: P3[][] = [];
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const p = line[i % n], a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(sub(b, a)), s = unit(cross(t, up)), u = cross(s, t);
      rows.push(around_(sides, (w) => add(add(p, s, Math.cos(w) * ra), u, Math.sin(w) * rb)));
    }
    net(rows, part, { round: true, k });
  };
  const lathe = (profile: number[][], turn: (x: number, h: number, z: number) => P3, part: number, sides = 40, how: NetHow = {}) => net(profile.map(([r, h]) => around_(sides, (w) => turn(Math.cos(w) * r, h, Math.sin(w) * r), -1)), part, { round: true, ...how });
  let dice = 7;
  const roll = () => chance((dice += 1.37));

  /* ---------- the face: his own measures, made finer twice (Loop) ---------- */
  let P = shape.p.map((p) => p.slice()), T = shape.t.map((t) => t.slice());
  const eyes = [[33, 133, 159, 145], [263, 362, 386, 374]].map((e) => { const c = [0, 0, 0]; e.forEach((i) => P[i].forEach((v, k) => (c[k] += v / 4))); return c; });
  for (const p of P) for (const e of eyes) { // his lids are heavy: the upper one hangs a little, the lower one makes room for the light behind it
    const dx = (p[0] - e[0]) / 0.24, dy = (p[1] - e[1]) / 0.12, q = Math.exp(-(dx * dx + dy * dy));
    p[1] += (p[1] - e[1]) * (p[1] > e[1] ? -0.04 : 0.34) * q;
  }
  T = T.map(([a, b, c]) => { // every triangle turns to us
    const n = cross(sub(P[b], P[a]), sub(P[c], P[a])), m = [0, 1, 2].map((k) => (P[a][k] + P[b][k] + P[c][k]) / 3);
    return dot(n, sub(m, [0, 0, -0.6])) < 0 ? [a, c, b] : [a, b, c];
  });
  { // making the net finer also makes it softer, so nose, lips and brows are a little stronger before
    const near = P.map(() => new Set<number>());
    for (const t of T) for (const i of t) for (const j of t) if (i !== j) near[i].add(j);
    const more = P.map((p, i) => { const s = [0, 0, 0]; for (const j of near[i]) P[j].forEach((v, k) => (s[k] += v / near[i].size)); return near[i].size > 4 ? sub(p, s) : [0, 0, 0]; });
    P = P.map((p, i) => add(p, more[i], 0.55));
  }
  for (let round = 0; round < detail; round++) {
    const key = (a: number, b: number) => (a < b ? a * 65536 + b : b * 65536 + a), mid = new Map<number, number>(), faces = new Map<number, number[]>(), near = P.map(() => new Set<number>()), rim = P.map(() => [] as number[]);
    for (const t of T) for (const [a, b, c] of [[t[0], t[1], t[2]], [t[1], t[2], t[0]], [t[2], t[0], t[1]]]) { near[a].add(b); near[b].add(a); const k = key(a, b), f = faces.get(k); if (f) f.push(c); else faces.set(k, [c]); }
    for (const [k, f] of faces) if (f.length === 1) { const a = Math.floor(k / 65536), b = k % 65536; rim[a].push(b); rim[b].push(a); }
    const Q = P.map((p, i) => {
      if (rim[i].length) return rim[i].length === 2 ? add(p.map((v) => v * 0.75), add(P[rim[i][0]], P[rim[i][1]]), 0.125) : p.slice();
      const n = near[i].size, w = n === 3 ? 3 / 16 : 3 / (8 * n), s = [0, 0, 0];
      for (const j of near[i]) P[j].forEach((v, k) => (s[k] += v));
      return add(p.map((v) => v * (1 - n * w)), s, w);
    });
    const half = (a: number, b: number) => {
      const k = key(a, b), had = mid.get(k);
      if (had !== undefined) return had;
      const f = faces.get(k)!, m = f.length === 2 ? add(add(P[a], P[b]).map((v) => v * 0.375), add(P[f[0]], P[f[1]]), 0.125) : add(P[a], P[b]).map((v) => v / 2), i = Q.push(m) - 1;
      mid.set(k, i);
      return i;
    };
    const next: number[][] = [];
    for (const [a, b, c] of T) { const x = half(a, b), y = half(b, c), z = half(c, a); next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); }
    P = Q; T = next;
    yield;
  }
  const normals = () => { const N = P.map(() => [0, 0, 0]); for (const [a, b, c] of T) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) { N[i][0] += n[0]; N[i][1] += n[1]; N[i][2] += n[2]; } } return N.map(unit); };
  /** how much hair grows at a place of his face, seen from the front: 0 bare, 1 full */
  const { w: hw, h: hh, box, d: hd } = shape.hair;
  const grows = (x: number, y: number) => {
    const u = Math.min(hw - 1.001, Math.max(0, ((x - box[0]) / (box[1] - box[0])) * hw - 0.5)), v = Math.min(hh - 1.001, Math.max(0, ((box[3] - y) / (box[3] - box[2])) * hh - 0.5)), i = Math.floor(u), j = Math.floor(v), g = (a: number, b: number) => (hd.charCodeAt(b * hw + a) - 48) / 40;
    return mix(mix(g(i, j), g(i + 1, j), u - i), mix(g(i, j + 1), g(i + 1, j + 1), u - i), v - j);
  };
  let N = normals();
  P = P.map((p, i) => { const s = step(-0.35, -0.8, p[1]) * step(0.2, 0.6, Math.abs(p[0])); return add(add(p, N[i], 0.06 * s), [Math.sign(p[0]) * 0.05, -0.02, 0], s); }); // his jaw is broad
  N = normals();
  yield;
  { // how hollow a place is: the shade beside the nose and around the eyes
    const near = P.map(() => new Set<number>());
    for (const t of T) for (const i of t) for (const j of t) if (i !== j) near[i].add(j);
    const hollow = P.map((p, i) => { const s = [0, 0, 0]; for (const j of near[i]) { s[0] += P[j][0]; s[1] += P[j][1]; s[2] += P[j][2]; } return (dot(s, N[i]) / near[i].size - dot(p, N[i])) * 60; });
    const even = hollow.map((v, i) => { let s = v; for (const j of near[i]) s += hollow[j]; return s / (near[i].size + 1); });
    P.forEach((p, i) => push(p, N[i], PART.face, Math.max(-1, Math.min(1, even[i])), grows(p[0], p[1])));
    for (const t of T) solid.push(t[0], t[1], t[2]);
  }
  yield;

  /* ---------- wires: beard, mustache, brows, single hairs. `way`: where it goes at first, `to`: where it bends; `m`: its own chance number, and above LIT a light at its end ---------- */
  const wire = (p: P3, way: P3, to: P3, long: number, thick: number, m: number) => { wires.push(...p, long, ...unit(way), thick, ...to, m); };
  /** plants wires on a triangle, as many as grow there */
  const plant = (A: P3, B: P3, C: P3, n: P3, thickly: number, full: number, y: number) => {
    const area = Math.hypot(...cross(sub(B, A), sub(C, A))) / 2;
    for (let k = Math.floor(area * thickly * many + roll()); k > 0; k--) {
      let u = roll(), v = roll();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const p = add(add(A, sub(B, A), u), sub(C, A), v), side = Math.sign(p[0]) || 1, x = Math.abs(p[0]), a = roll() - 0.5, b = roll() - 0.5, one = roll();
      if (y > 0.4) wire(p, add([side, 0.42 - 1.35 * step(0.36, 0.56, x) + a * 0.3, 0], n, 0.25), [side * 0.4, -0.35, 0], 0.05 + 0.025 * one, 0.0062, one * 0.9); // the brows
      else if (y > -0.44 && y < -0.17 && x < 0.52) wire(p, add([side * (0.3 + 1.6 * x) + a * 0.6, -0.8 + b * 0.4, 0], n, 0.4), [side * (0.15 + x) + a, -0.6, -0.1], (0.06 + 0.055 * one) * (0.7 + 0.4 * full), 0.0056, roll() * 0.97); // the mustache falls to both sides
      else wire(p, add([side * (0.1 + 0.5 * x) + a * 1.5, -1 + b * 0.9, 0], n, 0.55), [side * 0.1 - a * 1.6, -0.6 + b, 0.1 + b], (0.035 + 0.055 * full + 0.055 * step(-0.6, -1, p[1])) * (0.5 + 0.9 * one), 0.0052, roll());
    }
  };
  /** a beard has thin places: 0.15 to 1, in spots as large as a fingertip */
  const spots = (x: number, y: number, z: number) => { const u = x * 7.3 + z * 4.1 + 40, v = y * 6.4 + 40, i = Math.floor(u), j = Math.floor(v), g = (a: number, b: number) => chance(a * 3.17 + b * 11.9), s = (t: number) => t * t * (3 - 2 * t); return 0.06 + 0.94 * step(0.26, 0.74, mix(mix(g(i, j), g(i + 1, j), s(u - i)), mix(g(i, j + 1), g(i + 1, j + 1), s(u - i)), s(v - j))); };
  for (const [a, b, c] of T) { const x = (P[a][0] + P[b][0] + P[c][0]) / 3, y = (P[a][1] + P[b][1] + P[c][1]) / 3, g = grows(x, y); if (g > 0.07) plant(P[a], P[b], P[c], N[a], y > 0.4 ? 17000 * g : 5600 * g ** 1.5 * (y < -0.17 && y > -0.44 && Math.abs(x) < 0.5 ? 1 : mix(1, spots(x, y, P[a][2]), 0.95 - 0.35 * step(-0.6, -0.9, y))), g, y); }
  yield;

  /* ---------- the shell of the head: from the edge of the face around to the back ---------- */
  const C = EGG.mid, S = EGG.size, skull = (d: P3) => 1 / Math.hypot(d[0] / S[0], d[1] / S[1], d[2] / S[2]);
  {
    const count = new Map<number, number>(), link = new Map<number, number[]>(); // the outer edge of the net, in its order
    for (const t of T) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a * 65536 + b : b * 65536 + a; count.set(k, (count.get(k) ?? 0) + 1); }
    const tie = (a: number, b: number) => { const l = link.get(a); if (l) l.push(b); else link.set(a, [b]); };
    for (const [k, n] of count) if (n === 1) { const a = Math.floor(k / 65536), b = k % 65536; tie(a, b); tie(b, a); }
    let loop: number[] = [];
    for (const begin of link.keys()) {
      const seen = [begin];
      for (let was = -1, at = begin; seen.length < 2000; ) { const go: number | undefined = link.get(at)!.find((j) => j !== was); if (go === undefined || go === begin) break; seen.push(go); was = at; at = go; }
      if (seen.length > loop.length) loop = seen;
    }
    const ring = loop.map((i) => P[i]), back = unit([0, 0.02, -1]), rows: P3[][] = [];
    for (let r = 0; r <= 16; r++) {
      const t = r / 16;
      rows.push(ring.map((p) => { const v = sub(p, C), l = Math.hypot(...v), d = unit(mix3(unit(v), back, t < 1 ? t * t * 0.55 + t * 0.45 : 1)); return add(C, d, mix(l, skull(d), step(0, 0.5, t))); }));
    }
    const m = rows[1][0], q = cross(sub(rows[0][1], rows[0][0]), sub(m, rows[0][0]));
    net(rows, PART.shell, { round: true, flip: dot(q, sub(m, C)) < 0 });
    // the beard goes on under the jaw, and before the ears it goes up to the hair
    for (let r = 0; r < 7; r++) for (let c = 0; c < ring.length; c++) {
      const e = (c + 1) % ring.length, A = rows[r][c], y = A[1], g = y < -0.55 ? 1 - r / 8 : y < 0.2 ? step(0.42, 0.24, r / 16) * 0.75 : 0, n = unit(sub(A, C)), low = Math.min(y, -0.5), many_ = 3400 * g * mix(1, spots(A[0], A[1], A[2]), 0.8);
      if (g) { plant(A, rows[r][e], rows[r + 1][e], n, many_, g * 0.8, low); plant(A, rows[r + 1][e], rows[r + 1][c], n, many_, g * 0.8, low); }
    }
  }
  yield;

  /* ---------- hair: strands that follow the head, short at the sides, longer and in wild locks on the top ---------- */
  const dir = (a: number, e: number): P3 => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  /** the hairline: how high it is in each direction from the middle of the head, in degrees; robot-paint.ts has the same line */
  const line = (a: number) => { const x = Math.abs(a) / rad; return x < 40 ? 35 - x * 0.03 : mix(33.8, -8, step(40, 84, x) ** 0.85); };
  const strand = (a: number, e: number, way: P3, long: number, wide: number, lift: number, flick: number, own: number) => { strands.push(a, e, own, 0, ...way, long, wide, lift, flick, 0); };
  let seed = 1;
  /** strands that lie near each other go the same way: a lock */
  const lock = (a: number, e: number, n: number) => { const u = a * 3.4 + 7, v = e / 19, i = Math.floor(u), k = Math.floor(v), s = (t: number) => t * t * (3 - 2 * t), g = (x: number, y: number) => chance(x * 12.7 + y * 5.31 + n * 3.3); return mix(mix(g(i, k), g(i + 1, k), s(u - i)), mix(g(i, k + 1), g(i + 1, k + 1), s(u - i)), s(v - k)); };
  for (let row = 16; row >= 0; row--) for (let c = 0; c < 64; c++) {
    const j = chance(++seed), i = chance(seed * 3.7), a = (mix(-92, 92, (c + (row % 2) * 0.5) / 63.5) + (i - 0.5) * 3) * rad, x = Math.abs(a) / rad, side = step(46, 70, x), e = line(a) + row * 5.9 + (j - 0.5) * 5;
    if (e > 128 || (side > 0.5 && row > 14)) continue;
    const q = lock(a, e, 1), r = lock(a, e, 2), front = Math.exp(-((row - 2) ** 2) / 22) * (1 - side);
    // on the top to the right of the picture and up, each lock in its own way; at the sides down and back
    const way = mix3([1.0 + (q - 0.5) * 2.2, 0.7, -0.3 + (r - 0.5) * 1.7], [Math.sign(a) * 0.1, -0.85, -0.6 + 0.5 * j], side);
    strand(a, e * rad, way, mix(mix(0.32, 0.44, front) * (0.65 + 0.45 * i + 0.45 * r), 0.17 + 0.07 * j, side), mix(0.040, 0.031, side) * (0.75 + 0.5 * j), mix(mix(0.45, 0.8, front) * (0.5 + 0.9 * q) * (row ? 1 : 0.7), 0.17, side), mix(-0.3 - 0.9 * r + 0.4 * j, 0.05, side), j);
  }
  for (const m of [-1, 1]) for (let c = 0; c < 22; c++) strand(m * (62 + (c % 8) * 4) * rad, (6 - Math.floor(c / 8) * 7) * rad, [m * 0.05, -1, 0.05], 0.18, 0.03, 0.1, 0, chance(++seed)); // down to the beard
  for (let c = 0; c < 64 * many; c++) { // single hairs that stand out, and a few that fall over his forehead
    const over = c % 5 === 0, a = over ? mix(-0.75, 0.35, roll()) : mix(-0.9, 0.9, roll()), e = (over ? 36.5 : mix(50, 100, roll())) * rad, d = dir(a, e);
    wire(add(C, d, skull(d) * (over ? 1.03 : 1.16)), over ? [0.2 + roll() * 0.8, 0.5, 0.8] : add([0.9 + (roll() - 0.5) * 1.6, 0.5, 0.1], d, 0.7), over ? [0.8 * (roll() - 0.3), -1.3, 0.05] : [0.6 + roll() - 0.5, -0.5, roll() - 0.5], over ? 0.16 + 0.12 * roll() : 0.16 + 0.14 * roll(), 0.0046, 0.5);
  }

  /* ---------- the eyes, and his glasses: flat above, rounder below, with dark arms ---------- */
  for (const [i, e] of eyes.entries()) lathe(Array.from({ length: 13 }, (_, k) => { const w = (k / 12) * Math.PI * 0.5; return [Math.sin(w) * 0.165, Math.cos(w) * 0.165]; }), (x, h, z) => [e[0] + x, e[1] - 0.012 + z, e[2] - 0.125 + h], PART.eye, 32, { k: i });
  for (const m of [-1, 1]) {
    const cx = 0.415 * m, cy = 0.285, L = around_(56, (w): P3 => {
      const co = Math.cos(w), si = Math.sin(w), E = si > 0 ? 6 : 3.6, k = Math.pow(Math.pow(Math.abs(co), E) + Math.pow(Math.abs(si), E), -1 / E), y = si * k * 0.25, x = cx + co * k * 0.325 * (1 + 0.07 * si * k);
      return [x, cy + y, 1.03 - 0.26 * x * x - 0.2 * Math.min(0, y) * y];
    }), mid = [cx, cy, 1.05 - 0.26 * cx * cx];
    tube(L, [0.034, 0.038], PART.frame, { closed: true, sides: 12 });
    tube(L.map((p) => add(p, [0, 0, 0.036])), 0.009, PART.light, { closed: true, sides: 8, k: 1 });
    net(Array.from({ length: 5 }, (_, r) => L.map((p) => mix3(mid, p, r / 4))), PART.glass, { round: true });
    tube([[0.74 * m, 0.45, 0.885], [0.83 * m, 0.45, 0.8], [0.885 * m, 0.435, 0.55], [0.93 * m, 0.4, 0.1], [0.94 * m, 0.34, -0.12]], [0.022, 0.045], PART.neck, { up: [0, 1, 0], sides: 8, k: 9 });
  }
  tube(Array.from({ length: 9 }, (_, i) => { const x = mix(-0.115, 0.115, i / 8); return [x, 0.415 + 0.02 * (1 - (x / 0.115) ** 2), 1.045]; }), [0.028, 0.034], PART.frame, { up: [0, 1, 0], sides: 10 });

  /* ---------- the ears: round housings with a ring of light ---------- */
  for (const m of [-1, 1]) {
    const place = (x: number, h: number, z: number): P3 => [m * (0.8 + h), 0.12 + x * 1.12, -0.02 + z];
    lathe([[0.27, 0], [0.27, 0.075], [0.25, 0.105], [0.205, 0.112], [0.195, 0.085], [0.165, 0.085], [0.155, 0.135], [0.12, 0.155], [0, 0.16]], place, PART.ear, 36, { flip: m < 0 });
    tube(around_(36, (w) => place(Math.cos(w) * 0.181, 0.1, Math.sin(w) * 0.181)), 0.013, PART.light, { closed: true, sides: 6, up: [1, 0, 0], k: 2 });
  }
  yield;

  /* ---------- the neck: short and thick, rings of rubber and two pistons; his black shirt with a line of light at the collar ---------- */
  lathe(Array.from({ length: 61 }, (_, i) => { const t = i / 60; return [0.655 + 0.05 * t + 0.03 * Math.sqrt(Math.abs(Math.sin(t * Math.PI * 9))), mix(-0.5, -1.62, t)]; }), (x, h, z) => [x, h, z * 0.94 - 0.02], PART.neck, 44, { flip: true });
  for (const m of [-1, 1]) {
    tube([[0.5 * m, -0.7, 0.42], [0.54 * m, -1.12, 0.47]], 0.05, PART.chrome, { sides: 14, up: [1, 0, 0] });
    tube([[0.53 * m, -1.02, 0.46], [0.6 * m, -1.6, 0.5]], 0.078, PART.neck, { sides: 14, up: [1, 0, 0] });
  }
  // half breadth, half depth, height, how much lower it is at the front
  const cut = [[0.76, 0.68, -1.22, 0.14], [0.85, 0.75, -1.24, 0.16], [1.15, 0.82, -1.32, 0.12], [1.6, 0.88, -1.48, 0.05], [1.98, 0.92, -1.7, 0], [2.22, 0.94, -2.05, 0], [2.32, 0.96, -2.5, 0], [2.36, 1.0, -3.3, 0]];
  net(Array.from({ length: 40 }, (_, i) => {
    const t = (i / 39) * (cut.length - 1), a = Math.min(cut.length - 2, Math.floor(t)), f = t - a;
    const [x, z, y, drop] = [0, 1, 2, 3].map((k) => { const [p0, p1, p2, p3] = [cut[Math.max(0, a - 1)][k], cut[a][k], cut[a + 1][k], cut[Math.min(cut.length - 1, a + 2)][k]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); });
    return around_(72, (w): P3 => { const s = Math.sin(w); return [Math.cos(w) * x, y - drop * s - 0.12 * Math.abs(s) * step(0, 0.5, i / 39), s * z + 0.02]; }, -1);
  }), PART.shirt, { round: true });
  tube(around_(64, (w): P3 => [Math.cos(w) * 0.765, -1.22 - 0.14 * Math.sin(w), Math.sin(w) * 0.685 + 0.02]), [0.05, 0.065], PART.shirt, { closed: true, sides: 12, up: [0, 1, 0], k: 2 });
  tube(around_(64, (w): P3 => [Math.cos(w) * 0.875, -1.25 - 0.165 * Math.sin(w), Math.sin(w) * 0.765 + 0.02]), 0.012, PART.light, { closed: true, sides: 8, up: [0, 1, 0], k: 3 });
  return { corners: new Float32Array(out), solid: new Uint32Array(solid), clear: new Uint32Array(clear), strands: new Float32Array(strands), wires: new Float32Array(wires) };
}
