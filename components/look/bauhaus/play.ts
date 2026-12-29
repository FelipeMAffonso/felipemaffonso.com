/* How a scene of a page plays (scenes.ts). A scene is its first picture and a list of beats; a beat says only which players change, so nobody is ever replaced.
   Everything is pure: where a player stands is a function of the second. */
import { cast, ease, PACE, way, type Composition, type Name, type Spot } from "./players";

export type Beat = {
  /** seconds until the next beat, the rest after the move included */
  for: number;
  to?: Partial<Record<Name, Partial<Spot>>>;
  /** these players turn together around one point, as one body */
  lean?: { who: Name[]; at: [number, number]; by: number };
  /** "one": all sides change together, in `in` seconds; "back": the same, and it swings back once; else each turns, then slides, at its color's pace */
  how?: "one" | "back";
  in?: number;
};
export type Acts = { first: Composition; beats: Beat[] };

type Frame = Beat & { at: number; end: Map<Name, Spot> };
export type Compiled = { start: Map<Name, Spot>; frames: Frame[]; long: number; order: Name[] };

const spot = ({ x, y, w, h, r }: Spot): Spot => ({ x, y, w, h, r });
export const turned = (s: Spot, [px, py]: [number, number], by: number): Spot => {
  const a = (by * Math.PI) / 180, dx = s.x - px, dy = s.y - py;
  return { ...s, x: px + dx * Math.cos(a) - dy * Math.sin(a), y: py + dx * Math.sin(a) + dy * Math.cos(a), r: s.r + by };
};

export function compile({ first, beats }: Acts): Compiled {
  const start = new Map(first.map((p) => [p.who, spot(p)]));
  let now = start, at = 0;
  const frames = beats.map((b) => {
    const end = new Map(now);
    if (b.lean) for (const who of b.lean.who) { const s = end.get(who); if (s) end.set(who, turned(s, b.lean.at, b.lean.by)); }
    for (const [who, move] of Object.entries(b.to ?? {}) as [Name, Partial<Spot>][]) {
      const s = end.get(who);
      if (!s) continue;
      const next = { ...s, ...move };
      // discs, halves and quarters keep their form when only the width is given
      if (move.w !== undefined && move.h === undefined && cast(who)[0] !== "board") next.h = s.w ? (s.h * move.w) / s.w : move.w;
      end.set(who, next);
    }
    const f = { ...b, at, end };
    now = end; at += b.for;
    return f;
  });
  return { start, frames, long: at, order: first.map((p) => p.who) };
}

const swing = (k: number) => { const c = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.4 * c * c * c + 1.4 * c * c; };
/** Where a player stands at a second of its scene. */
export function spotAt(c: Compiled, who: Name, sec: number): Spot {
  let i = c.frames.length - 1;
  while (i >= 0 && c.frames[i].at > sec) i--;
  if (i < 0) return c.start.get(who)!;
  const f = c.frames[i], a = (i ? c.frames[i - 1].end : c.start).get(who)!, b = f.end.get(who)!;
  if (a === b) return b;
  const past = sec - f.at;
  if (f.how) {
    const k = f.how === "back" ? swing(past / (f.in ?? 0.7)) : ease(past / (f.in ?? 0.7));
    const m = (p: number, q: number) => p + (q - p) * k;
    if (past >= (f.in ?? 0.7)) return b;
    return { x: m(a.x, b.x), y: m(a.y, b.y), w: Math.max(0, m(a.w, b.w)), h: Math.max(0, m(a.h, b.h)), r: m(a.r, b.r) };
  }
  const [kind, ink] = cast(who), late = Math.min(0.24, (c.order.indexOf(who) % 6) * 0.04);
  return way(a, b, Math.max(0, past - late) / Math.min(f.in ?? PACE[ink], Math.max(0.2, f.for - late)), kind);
}
