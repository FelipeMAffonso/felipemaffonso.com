/* What the players do on Teaching, CV and Contact. A scene is its first picture and its beats (play.ts). It goes round without an end, so
   its last beat brings everybody back to the first picture. */
import type { Page } from "../types";
import { cast, place as at, type Name, type Spot } from "./players";
import { compile, type Beat, type Compiled, type Acts } from "./play";

/** `back` says who stands behind all others at that moment; `waits` are the beats from the arrival until the scene begins; `folds` are lines on one player, in
    shares of it from its middle. */
export type Scene = Acts & { back?: (who: Name, s: Spot) => boolean; waits?: number; folds?: { on: Name; line: [number, number][] } };
const GO = { how: "one" } as const, JUMP = { how: "one", in: 0.001, for: 0.02 } as const;

/* ---------- Teaching: stairs that never end, and three who climb them. The lowest board goes under and comes back as the highest one. */
const FLOOR = 0.98, X = (i: number) => 0.125 + 0.25 * i, H = (i: number) => 0.17 * (i + 1);
const stairs: Name[] = ["kb", "kb2", "kb3", "kb4"], step = (i: number) => ({ x: X(i), y: FLOOR - H(i) / 2, w: 0.252, h: H(i) });
const climbers: [Name, number, number][] = [["yt", 3, 0.15], ["rd", 2, 0.18], ["bh", 1, 0.105]], stands = (i: number, tall: number) => ({ x: X(i), y: FLOOR - H(i) - tall / 2 });
const SUN: [number, number] = [0.19, 0.2];
const teaching: Scene = {
  first: [
    at("yd", SUN[0], SUN[1], 0.26), at("kq", SUN[0] + 0.05, SUN[1] - 0.05, 0.1),
    ...stairs.map((who, i) => at(who, step(i).x, step(i).y, step(i).w, H(i))),
    at("yt", stands(3, 0.15).x, stands(3, 0.15).y, 0.17, 0.15), at("rd", stands(2, 0.18).x, stands(2, 0.18).y, 0.18), at("bh", stands(1, 0.105).x, stands(1, 0.105).y, 0.21),
  ],
  beats: Array.from({ length: 4 }, (_, n): Beat[] => {
    const low = stairs[n], others = [1, 2, 3].map((i) => stairs[(n + i) % 4]);
    return [
      { ...GO, for: 0.32, in: 0.28, to: { [low]: { y: FLOOR, h: 0 } } },
      { ...JUMP, to: { [low]: step(4) } },
      { ...GO, for: 0.62, in: 0.58, lean: { who: ["kq"], at: SUN, by: 90 }, to: { [low]: step(3), ...Object.fromEntries(others.map((who, i) => [who, step(i)])), ...Object.fromEntries(climbers.map(([who, i, tall]) => [who, stands(i - 1, tall)])) } },
      ...climbers.flatMap(([who, i, tall]): Beat[] => [
        { ...GO, for: 0.2, in: 0.2, to: { [who]: { x: X(i) - 0.15, y: stands(i, tall).y - 0.06 } } },
        { ...GO, for: 0.24, in: 0.2, to: { [who]: stands(i, tall) } },
      ]),
    ];
  }).flat(),
};

/* ---------- CV: a sheet is written line by line; when it is full it turns over, and the next one begins. */
const LEFT = 0.24, line = (y: number, from: number, to: number) => ({ from: { x: from, y, w: 0, h: 0.052, r: 0 }, to: { x: (from + to) / 2, w: to - from } });
const L = { db: line(0.245, 0.44, 0.76), rb: line(0.45, LEFT, 0.76), bb: line(0.56, LEFT, 0.6) }, TIP = 0.075, pen = (x: number, y: number) => ({ x, y: y - 0.026 - TIP });
const seals: [Name, number, number][] = [["bh", 0.32, 0.17], ["rh", 0.5, 0.17], ["yd", 0.69, 0.13]], tall = (who: Name, w: number) => (cast(who)[0] === "half" ? w / 2 : w), HOME = { x: 0.93, y: 0.16 };
const written: Name[] = ["rd", "db", "rb", "bb", "bh", "rh", "yd"];
const cv: Scene = {
  waits: 5, // one sees the full sheet first, then it turns over
  first: [
    at("kd", 0.07, 0.07, 0.09), at("kq", 0.075, 0.925, 0.1), at("kb", 0.5, 0.5, 0.7, 0.9), at("lb", 0.5, 0.5, 0.66, 0.86), at("rd", 0.325, 0.245, 0.17),
    ...(["db", "rb", "bb"] as const).map((who) => at(who, L[who].to.x, L[who].from.y, L[who].to.w, 0.052)),
    ...seals.map(([who, x, w]) => at(who, x, 0.8 - tall(who, w) / 2, w)), at("yt", HOME.x, HOME.y, 0.11, TIP * 2, 180),
  ],
  beats: [
    { ...GO, for: 1.05, in: 0.95, lean: { who: ["kb", "lb", ...written], at: [0.5, 0.5], by: 180 } },
    { ...GO, for: 0.4, in: 0.32, to: Object.fromEntries(written.map((who) => [who, cast(who)[0] === "board" ? { w: 0, h: 0.052 } : { w: 0, h: 0 }])) },
    { ...JUMP, to: { kb: { r: 0 }, lb: { r: 0 }, rd: { x: 0.325, y: 0.245, r: 0 }, db: L.db.from, rb: L.rb.from, bb: L.bb.from, ...Object.fromEntries(seals.map(([who, x, w]) => [who, { x, y: 0.8 - tall(who, w) / 2, r: 0 }])) } },
    { how: "back", for: 0.55, in: 0.45, to: { rd: { w: 0.17, h: 0.17 }, yt: pen(0.44, 0.245) } },
    { ...GO, for: 0.62, in: 0.55, to: { db: L.db.to, yt: pen(0.76, 0.245) } },
    { ...GO, for: 0.32, in: 0.28, to: { yt: pen(LEFT, 0.45) } },
    { ...GO, for: 0.82, in: 0.75, to: { rb: L.rb.to, yt: pen(0.76, 0.45) } },
    { ...GO, for: 0.32, in: 0.28, to: { yt: pen(LEFT, 0.56) } },
    { ...GO, for: 0.64, in: 0.55, to: { bb: L.bb.to, yt: pen(0.6, 0.56) } },
    ...seals.map(([who, x, w]): Beat => ({ how: "back", for: 0.42, in: 0.34, to: { [who]: { w, h: tall(who, w) }, yt: { x, y: 0.62 - (who === "yd" ? 0.03 : 0) } } })),
    { ...GO, for: 2.4, in: 0.6, to: { yt: HOME } },
  ],
};

/* ---------- Contact: a letter is opened, read, closed and sealed; then the next one comes. */
const EDGE = 0.4, FLAP = 0.3, all: Name[] = ["rb", "kb", "yb", "bb", "yt", "rd"], SEAL = { x: 0.5, y: EDGE + FLAP, w: 0.17, h: 0.17 };
const CLOSED = { y: EDGE + FLAP / 2, h: FLAP }, OPEN = { y: EDGE - FLAP / 2, h: FLAP }, FLAT = { y: EDGE, h: 0 };
const contact: Scene = {
  first: [
    at("kd", 0.1, 0.1, 0.1), at("bh", 0.88, 0.955, 0.18), at("rb", 0.5, 0.65, 0.68, 0.42), at("kb", 0.37, 0.56, 0.3, 0.045), at("yb", 0.42, 0.65, 0.4, 0.045),
    at("bb", 0.5, 0.655, 0.84, 0.51), at("yt", 0.5, CLOSED.y, 0.84, FLAP, 180), at("rd", SEAL.x, SEAL.y, SEAL.w),
  ],
  back: (who, s) => who === "yt" && s.r < 90,
  waits: 2.8,
  folds: { on: "bb", line: [[-0.5, 0.5], [0, -0.03], [0.5, 0.5]] },
  beats: [
    { ...GO, for: 0.7, in: 0.55, to: { rd: { x: 0.925, y: 0.09, w: 0.12, h: 0.12 } } },
    { ...GO, for: 0.24, in: 0.22, to: { yt: FLAT } },
    { ...JUMP, to: { yt: { r: 0 }, kb: { x: 0.22, w: 0 }, yb: { x: 0.22, w: 0 } } },
    { how: "back", for: 0.42, in: 0.34, to: { yt: OPEN } },
    { ...GO, for: 0.75, in: 0.65, to: { rb: { y: 0.27 }, kb: { y: 0.16 }, yb: { y: 0.27 } } },
    { ...GO, for: 0.5, in: 0.42, to: { kb: { x: 0.37, w: 0.3 } } },
    { ...GO, for: 1.5, in: 0.5, to: { yb: { x: 0.42, w: 0.4 } } },
    { ...GO, for: 0.65, in: 0.55, to: { rb: { y: 0.65 }, kb: { y: 0.56 }, yb: { y: 0.65 } } },
    { ...GO, for: 0.24, in: 0.22, to: { yt: FLAT } },
    { ...JUMP, to: { yt: { r: 180 } } },
    { ...GO, for: 0.32, in: 0.26, to: { yt: CLOSED } },
    { how: "back", for: 1, in: 0.5, to: { rd: SEAL } },
    { ...GO, for: 0.6, in: 0.58, to: Object.fromEntries(all.map((who) => [who, { x: 1.5 }])) },
    { ...JUMP, to: Object.fromEntries(all.map((who) => [who, { x: -0.5 }])) },
    { ...GO, for: 3.6, in: 0.7, to: { rb: { x: 0.5 }, kb: { x: 0.37 }, yb: { x: 0.42 }, bb: { x: 0.5 }, yt: { x: 0.5 }, rd: { x: 0.5 } } },
  ],
};

export const SCENES: Partial<Record<Page, Scene>> = { teaching, cv, contact };
const made = new Map<Page, Compiled>();
export function sceneOf(page: Page): Compiled | null {
  const s = SCENES[page];
  if (!s) return null;
  let c = made.get(page);
  if (!c) made.set(page, (c = compile(s)));
  return c;
}
