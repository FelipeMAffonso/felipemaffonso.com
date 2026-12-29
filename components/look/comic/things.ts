/* What stands in the panel of each paper: one thing, built of solids, with one small movement (docs/themes/THINGS.md). A thing is a list of parts and, for
   each second, where each part stands. A paper without a thing of its own gets the newspaper, so a new paper is never an empty panel. */
import * as made from "./made";
import { circle, shadow, turns, wave, type Part, type Thing } from "./part";
import { mul, type Mesh, type Press, type Style } from "./press";
import { matrix, Shape, type Pose } from "./solids";

const butler = (): Thing => {
  const sway = (t: number): Pose => ({ at: [0, -0.95, 0], turn: [0, 0, wave(t, 3.4) * 2.6] });
  const up = (p: Pose): Pose => ({ ...p, at: [p.at?.[0] ?? 0, (p.at?.[1] ?? 0) + 0.95, p.at?.[2] ?? 0] });
  const body = new Shape()
    .lathe([[0, -0.62], [0.24, -0.62], [0.42, -0.2], [0.44, 0.02], [0.36, 0.16], [0, 0.18]], "cyan", up({}), { n: 40 })
    .rod(0.1, 0.12, "black", up({ at: [0, 0.22, 0] }));
  const shirt = new Shape()
    .slab([[-0.13, 0.13], [0, -0.36], [0.13, 0.13]], 0.05, "paper", up({ at: [0, 0, 0.42], turn: [3, 0, 0] }))
    .slab([[-0.17, -0.075], [0, -0.015], [0, 0.015], [-0.17, 0.075]], 0.07, "pink", up({ at: [0, 0.1, 0.47] }))
    .slab([[0.17, 0.075], [0, 0.015], [0, -0.015], [0.17, -0.075]], 0.07, "pink", up({ at: [0, 0.1, 0.47] }))
    .ball(0.032, "black", up({ at: [0, -0.1, 0.47] })).ball(0.03, "black", up({ at: [0, -0.23, 0.455] }));
  const head = new Shape().box(0.66, 0.46, 0.52, "cyan", up({ at: [0, 0.52, 0] }), 0.9).rod(0.1, 0.72, "yellow", up({ at: [0, 0.5, 0], turn: [0, 0, 90] }));
  const lamps = new Shape()
    .box(0.5, 0.25, 0.05, "black", up({ at: [0, 0.52, 0.262] }))
    .rod(0.082, 0.05, "yellow", up({ at: [-0.125, 0.52, 0.3], turn: [90, 0, 0] })).rod(0.082, 0.05, "yellow", up({ at: [0.125, 0.52, 0.3], turn: [90, 0, 0] }));
  const antenna = new Shape().rod(0.018, 0.2, "black", up({ at: [0, 0.84, 0] })).ball(0.065, "pink", up({ at: [0, 0.96, 0] }));
  const foot = new Shape().rod(0.3, 0.14, "black", { at: [0, -0.8, 0] }, 0.22).rod(0.07, 0.14, "paper", { at: [0, -0.67, 0] });
  // the arm to the right of the picture holds the tray high, the other one is bent behind his back
  const arm = new Shape()
    .ball(0.125, "yellow", up({ at: [0.46, 0.02, 0.05] })).rod(0.062, 0.42, "cyan", up({ at: [0.64, -0.06, 0.12], turn: [0, 0, 64] }))
    .ball(0.09, "yellow", up({ at: [0.83, -0.14, 0.18] })).rod(0.058, 0.42, "cyan", up({ at: [0.86, 0.06, 0.22], turn: [6, 0, -8] })).ball(0.085, "paper", up({ at: [0.89, 0.27, 0.24] }))
    .ball(0.125, "yellow", up({ at: [-0.46, 0.02, 0] })).rod(0.062, 0.44, "cyan", up({ at: [-0.6, -0.16, -0.02], turn: [0, 0, -38] })).ball(0.085, "yellow", up({ at: [-0.72, -0.34, 0] }))
    .rod(0.058, 0.4, "cyan", up({ at: [-0.56, -0.42, 0.14], turn: [30, 0, 62] })).ball(0.085, "paper", up({ at: [-0.38, -0.44, 0.34] }));
  const tray = new Shape().lathe([[0, 0], [0.4, 0], [0.5, 0.05], [0.47, 0.05], [0.4, 0.03], [0, 0.03]], "paper", up({ at: [0.89, 0.35, 0.24] }), { n: 40, hard: true });
  const dish = new Shape()
    .lathe([[0.37, 0], [0.37, 0.05], [0.345, 0.05], [0.33, 0.16], [0.26, 0.28], [0.14, 0.35], [0, 0.37]], "yellow", up({ at: [0.89, 0.385, 0.24] }), { n: 40 })
    .ball(0.055, "pink", up({ at: [0.89, 0.8, 0.24] }));
  const s = (t: number) => [sway(t)];
  return {
    parts: [shadow(0.62, 0.3, -0.87), { shape: foot }, { shape: body, at: s }, { shape: shirt, at: s }, { shape: head, at: s }, { shape: lamps, at: s }, { shape: antenna, at: s }, { shape: arm, at: s }, { shape: tray, at: s },
      { shape: dish, at: (t) => [sway(t), { at: [wave(t, 3.4, -0.16) * -0.055, 0, 0] }] }],
    turn: [-16, 8], lift: -0.1, side: -0.22, large: 1.06,
    day: { base: 3, ink: 2, lin: [90, 0, 0.5], rays: [54, 0.5, 2.1, 1], focus: [0.5, 0.56] },
    night: { base: 0, ink: 7, glow: 0.8, rays: [54, 0.7, 2.6, 1] },
  };
};

const battery = (): Thing => {
  const lie: Pose = { turn: [0, 0, -13] };
  const can = new Shape()
    .lathe([[0, -0.86], [0.4, -0.86], [0.46, -0.8], [0.46, 0.7], [0.4, 0.78], [0, 0.78]], "paper", {}, { n: 48, hard: true })
    .rod(0.17, 0.12, "yellow", { at: [0, 0.84, 0] });
  const caps = new Shape().lathe([[0, -0.885], [0.42, -0.885], [0.485, -0.82], [0.485, -0.62], [0.46, -0.62]], "black", {}, { n: 48, hard: true })
    .lathe([[0.46, 0.56], [0.485, 0.56], [0.485, 0.72], [0.42, 0.8], [0.17, 0.8]], "black", {}, { n: 48, hard: true });
  // the marks of the gauge, bent around the can
  const marks = new Shape();
  for (let i = 0; i <= 8; i++) for (let k = 0; k < (i % 4 ? 3 : 6); k++) {
    const a = 0.42 + k * 0.075;
    marks.box(0.05, 0.026, 0.02, "black", { at: [Math.sin(a) * 0.468, -0.44 + i * 0.105, Math.cos(a) * 0.468], turn: [0, (a * 180) / Math.PI, 0] });
  }
  const band = new Shape().lathe([[0.46, -0.5], [0.5, -0.5], [0.5, 0.5], [0.46, 0.5]], "pink", {}, { n: 48, hard: true });
  const m = (t: number): number[] => {
    const k = turns(t + 0.7, 2.6), high = 0.045 + 0.6 * k;
    const s = matrix({ at: [0, 0.03 - 0.1 * (1 - k), 0] });
    s[5] = high;
    return s;
  };
  return {
    parts: [shadow(0.78, 0.36, -0.93, 0.34), { shape: can, at: () => [lie] }, { shape: caps, at: () => [lie] }, { shape: marks, at: () => [lie], bare: true }, { shape: band, at: (t) => [lie, { raw: m(t) }] }],
    turn: [18, 16], large: 1.12,
    day: { base: 4, ink: 1, lin: [-90, 0.05, 0.62], shade: [90, 0.34] },
    night: { base: 0, ink: 4, lin: [90, 0.02, 0.72] },
  };
};

const tissues = (): Thing => {
  const box = new Shape().box(1.36, 0.74, 0.92, "cyan", { at: [0, -0.36, 0] });
  const top = new Shape().slab(circle(0.44, 30, 0.2), 0.012, "black", { at: [0, 0.018, 0], turn: [-90, 0, 0] });
  const band = new Shape().box(1.372, 0.12, 0.932, "paper", { at: [0, -0.6, 0] });
  // a sheet with crooked folds: each fold is one flat piece
  const F: [number, number][][] = [
    [[-0.3, 0], [-0.02, 0], [-0.16, 0.5], [-0.5, 0.72], [-0.44, 0.34]],
    [[-0.12, 0], [0.12, 0], [0.16, 0.62], [-0.06, 0.96], [-0.2, 0.52]],
    [[0.02, 0], [0.32, 0], [0.5, 0.38], [0.44, 0.66], [0.12, 0.5]],
  ];
  const sheet = (i: number, turn: number, z: number) => new Shape().slab(F[i], 0.03, "paper", { at: [0, 0.01, z], turn: [i === 1 ? -8 : 7, turn, 0] });
  const nose = new Shape().ball(0.2, "pink", {});
  const sniff = (t: number) => { const k = t % 3.6; return k < 0.9 ? Math.max(0, Math.sin(k * Math.PI * 4.44)) * (k < 0.45 ? 0.6 : 1) : 0; };
  const pull = (t: number): Pose => { const s = matrix({}); s[5] = 1 + sniff(t) * 0.045; s[0] = 1 - sniff(t) * 0.02; s[13] = 0.73 * (s[5] - 1); return { raw: s }; };
  return {
    parts: [shadow(0.98, 0.52, -0.735, 0.28), { shape: box, at: (t) => [pull(t)] }, { shape: band, at: (t) => [pull(t)] }, { shape: top, at: (t) => [pull(t)], bare: true },
      ...[0, 1, 2].map((i): Part => ({ shape: sheet(i, [24, -6, -28][i], [0.04, -0.05, 0.05][i]), at: (t) => [pull(t), { turn: [0, 0, sniff(t - 0.06 * i) * [7, -4, -8][i] + wave(t, 4.2, i * 0.2) * 1.4] }] })),
      { shape: nose, at: (t) => [pull(t), { at: [0, -0.3, 0.52], size: 1 + sniff(t) * 0.16 }] }],
    turn: [-17, 20], lift: -0.06, large: 1.16,
    day: { base: 5, ink: 2, glow: 1.05, shade: [90, 0.3], focus: [0.5, 0.4] },
    night: { base: 0, ink: 6, glow: 0.95, focus: [0.5, 0.42] },
  };
};

/** The newspaper for a paper that has no thing yet: folded once, with a headline of black bars. Its inks and its turn come from the number. */
const newspaper = (n: number): Thing => {
  const page = new Shape().box(1.24, 1.5, 0.05, "paper", {}), back = new Shape().box(1.24, 1.44, 0.05, "paper", { at: [0.05, -0.03, -0.075] });
  const print = new Shape(), z = 0.034, bar = (x: number, y: number, w: number, h: number, ink: "black" | "pink" | "cyan" = "black") => print.box(w, h, 0.014, ink, { at: [x, y, z] });
  bar(0, 0.6, 1.06, 0.13); bar(-0.12, 0.44, 0.82, 0.07);
  bar(-0.27, 0.12, 0.52, 0.4, n % 2 ? "pink" : "cyan");
  for (let i = 0; i < 5; i++) bar(0.28, 0.3 - i * 0.09, i === 4 ? 0.3 : 0.48, 0.036);
  for (let c = 0; c < 3; c++) for (let i = 0; i < 5; i++) bar(-0.36 + c * 0.36, -0.22 - i * 0.09, i === 4 && c === 2 ? 0.16 : 0.3, 0.036);
  const flap = new Shape().slab([[-0.6, 0], [0.6, 0], [0.6, 0.3], [-0.6, 0.3]], 0.03, "paper", { at: [0, 0, 0] });
  const lean = (t: number): Pose => ({ turn: [-14 + wave(t, 5) * 1.6, 0, (n % 2 ? 9 : -9) + wave(t, 5, 0.25) * 1.6] });
  const G: [Style, Style][] = [
    [{ base: 3, ink: 2, lin: [90, 0.0, 0.6] }, { base: 0, ink: 3, lin: [90, 0.03, 0.75] }],
    [{ base: 6, ink: 2, lin: [-60, 0.02, 0.6] }, { base: 0, ink: 6, lin: [-60, 0.03, 0.72] }],
    [{ base: 2, ink: 3, lin: [120, 0.0, 0.55] }, { base: 0, ink: 5, lin: [120, 0.03, 0.72] }],
    [{ base: 7, ink: 3, lin: [90, 0.04, 0.62] }, { base: 0, ink: 7, lin: [70, 0.05, 0.85] }],
    [{ base: 1, ink: 4, lin: [70, 0.0, 0.66] }, { base: 0, ink: 4, lin: [110, 0.03, 0.7] }],
  ];
  const [day, night] = G[n % G.length];
  return {
    parts: [{ shape: back, at: (t) => [lean(t)] }, { shape: page, at: (t) => [lean(t)] }, { shape: print, at: (t) => [lean(t)], bare: true }, { shape: flap, at: (t) => [lean(t), { at: [0, -0.745, 0.02], turn: [128 + wave(t, 5, 0.1) * 5, 0, 0] }] }],
    turn: [n % 2 ? -20 : 22, 6], day, night,
  };
};

/** The thing of each paper, by the name that the paper has in lib/publications.tsx. */
const MADE: Record<string, () => Thing> = {
  "human-ai-delegation": butler,
  "point-vs-range": battery,
  "consumer-sickness-behavior": tissues,
  "precise-predictions": made.crystal,
  "cognitive-traps": made.slim,
  "concealing-prices": made.tag,
  "space-commons": made.saturn,
  "simple-eco-friendly": made.pack,
  "disease-cues": made.virus,
  "marketing-by-design": made.palette,
  serendipity: made.clover,
  "constructive-choice": made.signpost,
  "ad-skepticism": made.megaphone,
  "strategic-personalities": made.knight,
  "data-quality": made.glass,
  "vertical-tacit-collusion": made.register,
  "complexity-visual-design": made.picture,
  "ai-assisted-shopping": made.bag,
  // the awards and the courses of Teaching
  "award-0": made.cup, "award-1": made.rosette, "course-0": made.books, "course-1": made.microphone, "course-2": made.books,
};

type Built = Thing & { mesh: Mesh[] };
const built = new WeakMap<Press, Map<string, Built>>();
/** The thing of a paper; `n` is its place in the list, for the papers that have none. */
export function thingOf(press: Press, id: string, n: number): Built {
  let all = built.get(press);
  if (!all) built.set(press, (all = new Map()));
  const key = MADE[id] ? id : `news-${n % 10}`;
  let it = all.get(key);
  if (!it) { const t = MADE[id]?.() ?? newspaper(n); all.set(key, (it = { ...t, mesh: t.parts.map((p) => press.mesh(p.shape)) })); }
  return it;
}
/** Builds one thing that is not built yet, so that no page has to wait for it; false when all of them stand. */
export function buildOne(press: Press): boolean {
  const all = built.get(press), ids = [...Object.keys(MADE), ...Array.from({ length: 10 }, (_, n) => `news-${n}`)], next = ids.find((k) => !all?.has(k));
  if (!next) return false;
  if (MADE[next]) thingOf(press, next, 0); else thingOf(press, "", Number(next.slice(5)));
  return true;
}
export function partsAt(it: Built, t: number) {
  const base = mul(matrix({ at: [it.side ?? 0, it.lift ?? 0, 0], turn: [it.turn[1], 0, 0] }), matrix({ turn: [0, it.turn[0], 0] }));
  return it.parts.map((p, i) => ({ mesh: it.mesh[i], bare: p.bare, m: (p.at?.(t) ?? []).reduce((m, q) => mul(m, matrix(q)), base) }));
}
