/* What a thing is, and the few helpers with which the things are made (things.ts, made.ts). */
import type { Style } from "./press";
import { Shape, type Ink, type Pose } from "./solids";

/** One solid and, for each second, where it stands: the poses are applied one after another. A bare part has no outline of its own. */
export type Part = { shape: Shape; at?: (t: number) => Pose[]; bare?: boolean };
export type Thing = { parts: Part[]; turn: [number, number]; lift?: number; side?: number; large?: number; day: Style; night: Style };
export type Line = [number, number][];

export const wave = (t: number, s: number, shift = 0) => Math.sin((t / s + shift) * Math.PI * 2);
/** Starts fast and swings once by a hair. */
export const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return 1 - Math.exp(-6.5 * c) * Math.cos(7.5 * c) * (1 - c); };
/** Goes from 0 to 1 and back; it rests `rest` seconds on each side. */
export const turns = (t: number, rest: number) => { const k = t % (rest * 2); return k < rest ? ease(k / 0.6) : 1 - ease((k - rest) / 0.6); };
/** Looks to one side (-1), then to the other (1), and rests on each. */
export const looks = (t: number, rest: number) => turns(t, rest) * 2 - 1;
/** One hop every `every` seconds: 0, up to 1, and 0 again within `long` seconds. */
export const hop = (t: number, every: number, long = 0.5) => { const k = (((t % every) + every) % every) / long; return k < 1 ? Math.sin(k * Math.PI) : 0; };

export const circle = (r: number, n = 28, y = r): Line => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * y]);
/** A soft closed line through the points. */
export const round = (p: Line, steps = 4): Line => p.flatMap((b, i) => {
  const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], d = p[(i + 2) % p.length];
  return Array.from({ length: steps }, (_, s): [number, number] => {
    const t = s / steps, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    return [f(0), f(1)];
  });
});
/** The hard shadow on the ground. */
export const shadow = (rx: number, rz: number, y: number, x = 0.18): Part => ({ shape: new Shape().slab(circle(rx, 30, rz), 0.01, "black", { at: [x, y, -0.06], turn: [-90, 0, 0] }), bare: true });
/** A bar between two points of one plane (z stays). */
export const bar = (s: Shape, r: number, ink: Ink, [x, y]: [number, number], [X, Y]: [number, number], z = 0) =>
  s.rod(r, Math.hypot(X - x, Y - y), ink, { at: [(x + X) / 2, (y + Y) / 2, z], turn: [0, 0, (-Math.atan2(X - x, Y - y) * 180) / Math.PI] });
