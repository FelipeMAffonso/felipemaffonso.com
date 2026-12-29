/* The things of the papers, in the order of the list (docs/themes/THINGS.md). Each is one thing with one small movement. Two papers compare two things: there
   the thing turns around or fills up, and rests about three seconds on each side. No thing has a face, a hand or a glove. */
import { bar, circle, ease, hop, looks, round, shadow, turns, wave, type Line, type Part, type Thing } from "./part";
import { Shape, type Ink, type Pose } from "./solids";

const FRONT: Pose["turn"] = [90, 0, 0]; // what the wheel made upright now looks to the reader

/** precise-predictions: a crystal ball, and the star in its glass rises and sinks. */
export const crystal = (): Thing => {
  const star: Line = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.13 : 0.3; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const foot = new Shape().lathe([[0, -0.92], [0.56, -0.92], [0.56, -0.8], [0.4, -0.72], [0.3, -0.6], [0.36, -0.5], [0.46, -0.44], [0, -0.4]], "yellow", {}, { n: 44, hard: true });
  const ring = new Shape().lathe([[0.3, -0.64], [0.37, -0.64], [0.37, -0.58], [0.3, -0.58]], "black", {}, { n: 44, hard: true });
  return {
    parts: [shadow(0.8, 0.36, -0.93), { shape: foot }, { shape: ring, bare: true }, { shape: new Shape().ball(0.68, "cyan", { at: [0, 0.16, 0] }, -90, 44) },
      { shape: new Shape().form(star, 0.12, "yellow", {}, 0.035), at: (t) => { const h = wave(t, 4.4); return [{ at: [0, 0.16, 0] }, { turn: [-12 - h * 17, wave(t, 6.1) * 8, 0] }, { at: [0, 0, 0.72], turn: [0, 0, wave(t, 4.4, 0.2) * 12] }]; } }],
    turn: [0, 8], lift: 0.06, large: 1.14,
    day: { base: 7, ink: 3, glow: 1, focus: [0.5, 0.46] }, night: { base: 0, ink: 7, glow: 1, focus: [0.5, 0.46] },
  };
};

/** cognitive-traps: the second robot, slim, with a television for a head; the light on its screen goes to the left and to the right. */
export const slim = (): Thing => {
  const body = new Shape()
    .lathe([[0, -0.36], [0.13, -0.36], [0.25, 0.1], [0.25, 0.16], [0, 0.2]], "paper", {}, { n: 36, hard: true }).rod(0.055, 0.16, "black", { at: [0, 0.25, 0] })
    .rod(0.05, 0.03, "pink", { at: [0, 0.05, 0.235], turn: [84, 0, 0] }).rod(0.05, 0.03, "cyan", { at: [0, -0.1, 0.2], turn: [80, 0, 0] });
  const legs = new Shape();
  for (const s of [-1, 1]) legs.rod(0.034, 0.52, "black", { at: [s * 0.085, -0.62, 0] }).box(0.17, 0.08, 0.3, "cyan", { at: [s * 0.1, -0.9, 0.05] });
  const arms = new Shape();
  bar(arms, 0.035, "black", [0.24, 0.12], [0.42, -0.16]); bar(arms, 0.035, "black", [0.42, -0.16], [0.36, -0.44], 0.02); arms.ball(0.065, "pink", { at: [0.36, -0.46, 0.02] }).ball(0.05, "cyan", { at: [0.42, -0.16, 0.01] });
  bar(arms, 0.035, "black", [-0.24, 0.12], [-0.44, -0.12]); bar(arms, 0.035, "black", [-0.44, -0.12], [-0.4, -0.4], 0.02); arms.ball(0.065, "pink", { at: [-0.4, -0.42, 0.02] }).ball(0.05, "cyan", { at: [-0.44, -0.12, 0.01] });
  const head = new Shape().box(0.92, 0.62, 0.5, "cyan", { at: [0, 0.31, 0] }).box(0.6, 0.44, 0.03, "black", { at: [-0.09, 0.31, 0.255] })
    .rod(0.052, 0.05, "yellow", { at: [0.33, 0.42, 0.26], turn: FRONT }).rod(0.052, 0.05, "pink", { at: [0.33, 0.25, 0.26], turn: FRONT });
  const horns = new Shape();
  bar(horns, 0.018, "black", [-0.06, 0.6], [-0.36, 0.98]); bar(horns, 0.018, "black", [0.06, 0.6], [0.36, 0.98]); horns.ball(0.06, "pink", { at: [-0.37, 1, 0] }).ball(0.06, "pink", { at: [0.37, 1, 0] });
  const look = (t: number): Pose[] => [{ at: [0, 0.3, 0], turn: [0, looks(t, 2.1) * 24, wave(t, 4.2) * 1.5] }];
  return {
    parts: [shadow(0.5, 0.26, -0.945), { shape: legs }, { shape: body }, { shape: arms }, { shape: head, at: look }, { shape: horns, at: look },
      { shape: new Shape().rod(0.085, 0.03, "yellow", { turn: FRONT }), at: (t) => [...look(t), { at: [-0.09 + looks(t + 0.06, 2.1) * 0.17, 0.31, 0.275] }] }],
    turn: [0, 9], lift: -0.16, large: 0.99,
    day: { base: 2, ink: 5, rays: [40, 0.6, 2.3, 1], focus: [0.5, 0.36] }, night: { base: 0, ink: 2, glow: 0.95, rays: [40, 0.8, 2.8, 1], focus: [0.5, 0.5] },
  };
};

/** concealing-prices: a price tag with its hat in front of the price; now and then the hat goes up by a hair. */
export const tag = (): Thing => {
  const card = new Shape().form([[-0.62, -0.92], [0.62, -0.92], [0.62, 0.42], [0.26, 0.86], [-0.26, 0.86], [-0.62, 0.42]], 0.12, "yellow", {}, 0.035);
  const hole = new Shape().rod(0.12, 0.01, "black", { at: [0, 0.6, 0.066], turn: FRONT }), ring = new Shape().lathe([[0.12, -0.02], [0.19, -0.02], [0.19, 0.02], [0.12, 0.02], [0.12, -0.02]], "paper", { at: [0, 0.6, 0.08], turn: FRONT }, { hard: true });
  const cord = new Shape(), way: Line = [[0, 0.6], [0.07, 0.86], [0.02, 1.08], [-0.12, 1.24], [-0.1, 1.44]];
  way.slice(1).forEach((p, i) => bar(cord, 0.024, "black", way[i], p, i ? 0 : 0.05));
  // the price is made of bars, and the reader sees no more than its lower edge
  const price = new Shape(), z = 0.066, b = (x: number, y: number, w: number, h: number) => price.box(w, h, 0.012, "black", { at: [x, y, z] });
  for (const x of [-0.3, 0.06, 0.4]) { b(x, -0.56, 0.24, 0.07); b(x + 0.085, -0.36, 0.07, 0.42); b(x, -0.33, 0.24, 0.07); b(x - 0.085, -0.22, 0.07, 0.24); b(x, -0.12, 0.24, 0.07); }
  const hat = new Shape().lathe([[0, -0.3], [0.62, -0.3], [0.68, -0.25], [0.6, -0.21], [0.42, -0.2], [0.4, 0.1], [0.46, 0.36], [0, 0.38]], "black", {}, { n: 40, hard: true }), band = new Shape().lathe([[0.41, -0.2], [0.435, -0.2], [0.42, -0.05], [0.4, -0.05]], "pink", {}, { n: 40, hard: true });
  const hang = (t: number): Pose[] => [{ at: [0, 1.3, 0] }, { turn: [0, wave(t, 5.2) * 5, wave(t, 5.2, 0.2) * 3] }, { at: [0, -1.3, 0] }];
  const lift = (t: number): Pose => ({ at: [0.02, -0.26 + hop(t, 4.6, 0.7) * 0.15, 0.5], turn: [24, 0, -9 + hop(t, 4.6, 0.7) * 7] });
  return {
    parts: [{ shape: card, at: hang }, { shape: hole, at: hang, bare: true }, { shape: ring, at: hang }, { shape: price, at: hang, bare: true }, { shape: cord, at: hang }, { shape: hat, at: (t) => [...hang(t), lift(t)] }, { shape: band, at: (t) => [...hang(t), lift(t)] }],
    turn: [-20, 4], lift: -0.12, large: 1,
    day: { base: 6, ink: 2, lin: [-90, 0, 0.6] }, night: { base: 0, ink: 6, glow: 1, focus: [0.5, 0.62] },
  };
};

/** space-commons: Saturn, whose ring swings. Its panel is the night sky by day too. */
export const saturn = (): Thing => {
  const R = 0.56, ball = new Shape(), belts: [number, number, Ink][] = [[-90, -40, "orange"], [-40, -14, "yellow"], [-14, 6, "pink"], [6, 34, "yellow"], [34, 58, "orange"], [58, 90, "yellow"]];
  for (const [a, b, ink] of belts) ball.lathe(Array.from({ length: 6 }, (_, i): [number, number] => { const w = ((a + ((b - a) * i) / 5) * Math.PI) / 180; return [Math.max(0, Math.cos(w) * R), Math.sin(w) * R]; }), ink, {}, { n: 44 });
  const flat = (r: number, o: number, ink: Ink) => new Shape().lathe([[r, -0.02], [o, -0.02], [o, 0.02], [r, 0.02], [r, -0.02]], ink, {}, { n: 60, hard: true });
  const swing = (t: number): Pose[] => [{ turn: [wave(t, 5) * 7, 0, -18 + wave(t, 5, 0.22) * 6] }];
  return {
    parts: [{ shape: ball, at: (t) => [{ turn: [0, 0, -18 + wave(t, 5, 0.1) * 1.5] }] }, { shape: flat(0.74, 0.94, "cyan"), at: swing }, { shape: flat(0.98, 1.2, "paper"), at: (t) => swing(t - 0.12) }],
    turn: [0, 17], large: 1.04,
    day: { base: 0, ink: 7, glow: 0.95 }, night: { base: 0, ink: 5, glow: 0.8 },
  };
};

/** simple-eco-friendly: one package. Its front is plain with one leaf, its back is full of pattern, and it turns from the one to the other. */
export const pack = (): Thing => {
  const box = new Shape().box(1.02, 1.5, 0.5, "paper", {}, 1, { left: "yellow", right: "yellow", back: "cyan", top: "yellow" });
  const leaf = round([[0, -0.36], [0.22, -0.18], [0.27, 0.08], [0.02, 0.44], [-0.25, 0.1], [-0.21, -0.17]], 4), z = 0.262;
  const plain = new Shape().form(leaf, 0.03, "green", { at: [0, 0.06, z], turn: [0, 0, -24] }, 0.008);
  const vein = new Shape(); bar(vein, 0.014, "black", [-0.2, -0.34], [0.12, 0.34], z + 0.018);
  const busy = new Shape(), back: Pose["turn"] = [0, 180, 0], INKS: Ink[] = ["pink", "yellow", "violet", "green", "orange", "paper"];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
    const x = -0.369 + c * 0.246, y = -0.61 + r * 0.244, k = (r * 7 + c * 5) % 6, ink = INKS[k], at: Pose["at"] = [x, y, -z - k * 0.002];
    if ((r + c) % 3 === 0) busy.slab(circle(0.112, 18), 0.03, ink, { at, turn: back });
    else if ((r + c) % 3 === 1) busy.slab([[-0.11, -0.11], [0.11, -0.11], [0, 0.11]], 0.03, ink, { at, turn: back });
    else busy.slab([[-0.11, -0.11], [0.11, -0.11], [0.11, 0.11], [-0.11, 0.11]], 0.03, ink, { at, turn: [0, 180, r % 2 ? 45 : 0] });
  }
  const spin = (t: number): Pose[] => { const k = turns(t, 3.4); return [{ turn: [0, -22 + k * 180 + k * 20, wave(t, 6.8) * 1.2] }]; };
  return {
    parts: [shadow(0.72, 0.38, -0.79), { shape: box, at: spin }, { shape: plain, at: spin }, { shape: vein, at: spin, bare: true }, { shape: busy, at: spin }],
    turn: [0, 11], large: 1.06,
    day: { base: 5, ink: 2, lin: [90, 0, 0.62] }, night: { base: 0, ink: 5, lin: [90, 0.02, 0.74] },
  };
};

/** disease-cues: a virus, a green ball whose knobs stretch. */
export const virus = (): Thing => {
  const groups = [0, 1, 2, 3].map(() => new Shape()), n = 22;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const at = (d: number): Pose => ({ at: [x * d, y * d, z * d] }), s = groups[i % 4];
    s.ball(0.115, "yellow", at(0.86), -90, 18);
    for (let k = 0; k < 3; k++) s.ball(0.062, "black", at(0.58 + k * 0.07), -90, 10);
  }
  const spots = new Shape(); for (const [a, b, r] of [[-18, 14, 0.13], [24, -22, 0.1], [30, 30, 0.07], [-34, -26, 0.08], [4, 44, 0.06]]) {
    const u = (a * Math.PI) / 180, v = (b * Math.PI) / 180;
    spots.slab(circle(r, 18), 0.01, "black", { at: [Math.sin(u) * Math.cos(v) * 0.577, Math.sin(v) * 0.577, Math.cos(u) * Math.cos(v) * 0.577], turn: [-b, a, 0] });
  }
  const roll = (t: number): Pose => ({ turn: [wave(t, 5.6) * 6, wave(t, 7) * 12, wave(t, 4.2) * 5] });
  return {
    parts: [shadow(0.62, 0.24, -1.0), { shape: new Shape().ball(0.58, "green", {}, -90, 40), at: (t) => [roll(t)] }, { shape: spots, at: (t) => [roll(t)], bare: true },
      ...groups.map((shape, i): Part => ({ shape, at: (t) => [roll(t), { size: 1 + 0.085 * Math.max(0, wave(t, 2.8, i / 4)) }] }))],
    turn: [0, 6], large: 1.1,
    day: { base: 3, ink: 2, rays: [30, 0.55, 2.2, 1] }, night: { base: 0, ink: 3, glow: 0.95, rays: [30, 0.7, 2.6, 1] },
  };
};

/** marketing-by-design: a painter's palette; its five dabs hop one after another. */
export const palette = (): Thing => {
  const wood = new Shape().form(round([[-0.98, 0.02], [-0.8, -0.5], [-0.26, -0.76], [0.36, -0.7], [0.62, -0.42], [0.5, -0.14], [0.72, 0.06], [1.02, 0.12], [1.0, 0.44], [0.62, 0.74], [0, 0.82], [-0.62, 0.6]], 5), 0.12, "orange", {}, 0.03);
  const hole = new Shape().slab(circle(0.15, 24, 0.12), 0.01, "black", { at: [0.24, -0.4, 0.065] });
  const dab = (ink: Ink) => new Shape().lathe([[0.19, 0], [0.18, 0.07], [0.13, 0.14], [0.06, 0.2], [0, 0.24]], ink, { turn: FRONT }, { n: 26 });
  const D: [number, number, Ink][] = [[-0.62, 0.02, "pink"], [-0.42, 0.42, "yellow"], [0.06, 0.52, "cyan"], [0.54, 0.38, "green"], [-0.38, -0.38, "violet"]], order = [4, 0, 1, 2, 3];
  const sway = (t: number): Pose => ({ turn: [-24 + wave(t, 6) * 2, wave(t, 5) * 5, -6 + wave(t, 6, 0.3) * 2] });
  return {
    parts: [{ shape: wood, at: (t) => [sway(t)] }, { shape: hole, at: (t) => [sway(t)], bare: true },
      ...order.map((d, i): Part => ({ shape: dab(D[d][2]), at: (t) => { const h = hop(t - i * 0.2, 3.4, 0.46); return [sway(t), { at: [D[d][0], D[d][1], 0.05 + h * 0.34], size: 1 + h * 0.1 }]; } }))],
    turn: [-8, 0], large: 1.08,
    day: { base: 1, ink: 4, rays: [36, 0.7, 2.6, 1] }, night: { base: 0, ink: 4, lin: [60, 0.02, 0.74] },
  };
};

/** serendipity: a four-leaf clover; its leaves open and close a little. */
export const clover = (): Thing => {
  const heart = round([[0, 0.06], [0.2, 0.26], [0.42, 0.5], [0.4, 0.74], [0.2, 0.84], [0, 0.72], [-0.2, 0.84], [-0.4, 0.74], [-0.42, 0.5], [-0.2, 0.26]], 4);
  const leaf = new Shape().form(heart, 0.11, "green", {}, 0.04), fold = new Shape(), way: Line = [[0.02, -0.5], [0.05, -0.78], [0.14, -1], [0.3, -1.18]], stem = new Shape();
  bar(fold, 0.014, "black", [0, 0.14], [0, 0.6], 0.06);
  way.slice(1).forEach((p, i) => bar(stem, 0.045, "green", way[i], p, -0.08)); way.slice(1, -1).forEach((p) => stem.ball(0.045, "green", { at: [p[0], p[1], -0.08] }, -90, 14));
  const sway = (t: number): Pose => ({ at: [0, 0.08, 0], turn: [0, wave(t, 6) * 6, wave(t, 5) * 4] });
  const open = (t: number, i: number): Pose[] => [sway(t), { turn: [0, 0, i * 90 + 45] }, { turn: [13 + wave(t, 3.6, i * 0.06) * 15, 0, 0] }];
  // the stem begins behind the lower leaves, so it ends under them
  return {
    parts: [{ shape: stem, at: (t) => [sway(t)] }, ...[0, 1, 2, 3].flatMap((i): Part[] => [{ shape: leaf, at: (t) => open(t, i) }, { shape: fold, at: (t) => open(t, i), bare: true }]), { shape: new Shape().ball(0.07, "yellow", { at: [0, 0, 0.06] }), at: (t) => [sway(t)] }],
    turn: [-10, 6], lift: 0.1, large: 1.04,
    day: { base: 2, ink: 5, glow: 0.95 }, night: { base: 0, ink: 7, glow: 0.95 },
  };
};

/** constructive-choice: a signpost with two arrows; it turns to the left, then to the right. */
export const signpost = (): Thing => {
  const arrow = (s: 1 | -1): Line => { const l: Line = [[-0.52, -0.19], [0.46, -0.19], [0.46, -0.3], [0.86, 0], [0.46, 0.3], [0.46, 0.19], [-0.52, 0.19]]; return s > 0 ? l : l.map(([x, y]): [number, number] => [-x, y]).reverse(); };
  const post = new Shape().rod(0.075, 1.86, "paper", { at: [0, -0.05, 0] }).ball(0.12, "black", { at: [0, 0.94, 0] });
  const a = new Shape().form(arrow(1), 0.1, "pink", { at: [0.06, 0.5, 0.1] }, 0.025), b = new Shape().form(arrow(-1), 0.1, "yellow", { at: [-0.06, -0.1, 0.1] }, 0.025);
  const nails = new Shape().rod(0.035, 0.02, "black", { at: [0, 0.5, 0.16], turn: FRONT }).rod(0.035, 0.02, "black", { at: [0, -0.1, 0.16], turn: FRONT });
  const hill = new Shape().lathe([[0, -1], [0.62, -1], [0.5, -0.9], [0.26, -0.83], [0, -0.81]], "green", {}, { n: 34 });
  const look = (t: number, late: number): Pose[] => [{ turn: [0, looks(t - late, 2.4) * 27, 0] }];
  return {
    parts: [shadow(0.86, 0.34, -1.01, 0.24), { shape: hill }, { shape: post }, { shape: a, at: (t) => look(t, 0) }, { shape: b, at: (t) => look(t, 0.09) }, { shape: nails, at: (t) => look(t, 0), bare: true }],
    turn: [0, 5], large: 1.08,
    day: { base: 4, ink: 1, lin: [-90, 0, 0.66] }, night: { base: 0, ink: 4, lin: [-90, 0.02, 0.74] },
  };
};

/** ad-skepticism: a megaphone that shouts. */
export const megaphone = (): Thing => {
  const out = new Shape().lathe([[0, -0.72], [0.2, -0.72], [0.22, -0.66], [0.22, -0.4], [0.27, -0.32], [0.66, 0.5], [0.74, 0.54], [0.74, 0.64], [0.64, 0.64]], "pink", {}, { n: 48, hard: true });
  const rim = new Shape().lathe([[0.7, 0.5], [0.765, 0.5], [0.765, 0.66], [0.64, 0.66]], "yellow", {}, { n: 48, hard: true }).lathe([[0.23, -0.56], [0.25, -0.56], [0.25, -0.46], [0.23, -0.46]], "yellow", {}, { n: 40, hard: true });
  const inner = new Shape().lathe([[0.65, 0.645], [0.2, -0.16], [0, -0.16]], "black", {}, { n: 48, hard: true }), horn = new Shape().lathe([[0, -0.1], [0.14, -0.1], [0.12, 0.22], [0.22, 0.42], [0.16, 0.42], [0, 0.2]], "yellow", {}, { n: 32, hard: true });
  const grip = new Shape().box(0.17, 0.5, 0.16, "black", { at: [0.4, -0.18, 0], turn: [0, 0, 78] }).box(0.12, 0.09, 0.1, "paper", { at: [0.34, 0.02, 0] });
  // it points to the reader's right, a little to the front
  const aim = (t: number): Pose[] => { const s = hop(t, 3.2, 0.26) + hop(t - 0.3, 3.2, 0.34) * 1.1; return [{ turn: [0, 42, 0] }, { turn: [0, 0, -76 + wave(t, 4.8) * 3 + s * 5] }, { at: [0, s * 0.14, 0], size: 1 + s * 0.05 }]; };
  return {
    parts: [out, rim, inner, horn, grip].map((shape, i): Part => ({ shape, at: aim, bare: i === 2 })),
    turn: [0, 7], side: -0.06, lift: 0.06, large: 1.16,
    day: { base: 7, ink: 3, rays: [34, 0.35, 2.1, 1], focus: [0.62, 0.5] }, night: { base: 0, ink: 7, glow: 0.95, rays: [34, 0.6, 2.5, 1], focus: [0.5, 0.56] },
  };
};

/** strategic-personalities: a chess knight that bows its head to think. */
export const knight = (): Thing => {
  const profile: Line = [[-0.32, -0.06], [0.42, -0.06], [0.5, 0.2], [0.5, 0.5], [0.42, 0.8], [0.27, 1.02], [0.12, 1.12], [0.1, 1.36], [-0.05, 1.16], [-0.2, 1.05], [-0.4, 0.8], [-0.62, 0.6], [-0.68, 0.46], [-0.6, 0.35], [-0.5, 0.36], [-0.44, 0.42], [-0.3, 0.44], [-0.14, 0.5], [-0.12, 0.38], [-0.22, 0.2]];
  const head = new Shape().form(profile, 0.46, "paper", {}, 0.1);
  const mane = new Shape().form([[0.3, 0.0], [0.6, 0.08], [0.5, 0.2], [0.64, 0.36], [0.51, 0.44], [0.58, 0.66], [0.44, 0.7], [0.46, 0.92], [0.3, 0.92], [0.24, 1.12], [0.14, 1.0], [0.3, 0.76], [0.38, 0.5], [0.38, 0.2]], 0.5, "black", {}, 0.02);
  const marks = new Shape(); for (const s of [1, -1] as const) {
    const eye: Line = [[-0.07, -0.03], [0.05, -0.02], [0.08, 0.04], [-0.05, 0.05]];
    marks.slab(s > 0 ? eye : eye.map(([x, y]): [number, number] => [-x, y]).reverse(), 0.012, "black", { at: [-0.18, 0.82, s * 0.236], turn: [0, s > 0 ? 0 : 180, 0] });
    marks.box(0.17, 0.028, 0.012, "black", { at: [-0.52, 0.47, s * 0.2], turn: [0, 0, 22] });
  }
  const foot = new Shape().lathe([[0, -0.62], [0.64, -0.62], [0.66, -0.56], [0.64, -0.46], [0.5, -0.4], [0.44, -0.3], [0.47, -0.24], [0.44, -0.16], [0, -0.14]], "paper", {}, { n: 44, hard: true }), ring = new Shape().lathe([[0.62, -0.56], [0.675, -0.56], [0.675, -0.48], [0.62, -0.48]], "pink", {}, { n: 44, hard: true });
  const nod = (t: number): Pose[] => { const k = turns(t, 2.6); return [{ at: [0, -0.14, 0] }, { turn: [0, wave(t, 6.4) * 5, 2 + k * 9] }, { at: [0, 0.02, 0] }]; };
  return {
    parts: [shadow(0.86, 0.38, -0.63, 0.24), { shape: foot }, { shape: ring }, { shape: head, at: nod }, { shape: mane, at: nod }, { shape: marks, at: nod, bare: true }],
    turn: [26, 7], lift: -0.34, large: 1.08,
    day: { base: 3, ink: 0, rays: [44, 0.62, 2.2, 2], focus: [0.5, 0.45] }, night: { base: 0, ink: 3, glow: 0.95, rays: [44, 0.75, 2.6, 1], focus: [0.5, 0.52] },
  };
};

/** data-quality: a magnifying glass with a detective's cap, on the search. */
export const glass = (): Thing => {
  const ring = new Shape().lathe([[0.5, -0.09], [0.62, -0.09], [0.67, 0], [0.62, 0.09], [0.5, 0.09], [0.5, -0.09]], "yellow", { turn: FRONT }, { n: 52, hard: true }), lens = new Shape().lathe([[0, -0.05], [0.505, -0.05], [0.505, 0.02], [0.3, 0.09], [0, 0.12]], "paper", { turn: FRONT }, { n: 44 });
  const glint = new Shape(); bar(glint, 0.03, "cyan", [-0.32, 0.02], [-0.06, 0.3], 0.14); bar(glint, 0.03, "cyan", [-0.26, -0.18], [0.1, 0.2], 0.14);
  const stick = new Shape(); bar(stick, 0.07, "black", [0.42, -0.46], [0.52, -0.58]); bar(stick, 0.11, "pink", [0.52, -0.58], [0.92, -1.04]); bar(stick, 0.12, "black", [0.92, -1.04], [0.97, -1.1]);
  const cap = new Shape().lathe([[0, 0], [0.46, 0], [0.46, 0.1], [0.42, 0.26], [0.3, 0.4], [0.14, 0.47], [0, 0.48]], "orange", {}, { n: 36 }).lathe([[0, -0.03], [0.76, -0.12], [0.77, -0.08], [0.46, 0.05], [0, 0.06]], "orange", {}, { n: 40, hard: true }).ball(0.06, "black", { at: [0, 0.5, 0] });
  const band = new Shape().lathe([[0.46, 0.03], [0.48, 0.03], [0.475, 0.13], [0.45, 0.13]], "black", {}, { n: 36, hard: true });
  for (const a of [-60, -20, 20, 60]) band.box(0.03, 0.3, 0.03, "black", { at: [Math.sin((a * Math.PI) / 180) * 0.41, 0.26, Math.cos((a * Math.PI) / 180) * 0.41], turn: [-26, a, 0] });
  // it searches: a small slow round over the ground, never the same way twice
  const seek = (t: number): Pose[] => [{ at: [-0.14 + wave(t, 4.6) * 0.1, 0.08 + wave(t, 3.1) * 0.05, 0], turn: [0, wave(t, 5.3) * 9, wave(t, 4.6, 0.2) * 6] }];
  return {
    parts: [{ shape: ring, at: seek }, { shape: lens, at: seek }, { shape: glint, at: seek, bare: true }, { shape: stick, at: seek }, ...[cap, band].map((shape): Part => ({ shape, at: (t) => [...seek(t), { at: [-0.06, 0.56, 0], turn: [10, 0, 7 + wave(t, 4.6, 0.32) * 3] }] }))],
    turn: [-8, 4], lift: 0.02, large: 1.02,
    day: { base: 4, ink: 1, glow: 0.95, focus: [0.46, 0.5] }, night: { base: 0, ink: 4, glow: 0.85, focus: [0.46, 0.5] },
  };
};

/** vertical-tacit-collusion: a cash register that looks to the left and to the right. */
export const register = (): Thing => {
  const low = new Shape().box(1.36, 0.34, 0.96, "cyan", { at: [0, -0.6, 0] }), till = new Shape().box(1.18, 0.22, 0.06, "paper", { at: [0, -0.6, 0.5] }).box(0.3, 0.06, 0.05, "black", { at: [0, -0.6, 0.55] });
  // the body from the side: high at the back, slanted where the keys are
  const body = new Shape().form([[-0.42, -0.42], [0.42, -0.42], [0.42, 0.36], [0.16, 0.36], [-0.42, -0.2]], 1.16, "cyan", { turn: [0, 90, 0] }, 0);
  const keys = new Shape(), a = (Math.atan2(0.56, 0.58) * 180) / Math.PI, INKS: Ink[] = ["yellow", "paper", "paper", "pink"];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const k = 0.2 + r * 0.29;
    keys.box(0.19, 0.08, 0.12, INKS[c], { at: [-0.375 + c * 0.25, -0.2 + 0.56 * k + 0.03, 0.42 - 0.58 * k + 0.03], turn: [a, 0, 0] });
  }
  const sign = new Shape().box(0.12, 0.2, 0.1, "black", { at: [0, 0.44, -0.24] }).box(0.98, 0.4, 0.2, "yellow", { at: [0, 0.7, -0.24] }).box(0.82, 0.26, 0.02, "black", { at: [0, 0.7, -0.135] });
  const lamps = new Shape(); for (let i = 0; i < 3; i++) lamps.box(0.17, 0.05, 0.012, "pink", { at: [-0.25 + i * 0.25, 0.7, -0.12] });
  const look = (t: number, late = 0): Pose[] => [{ turn: [0, looks(t - late, 2.2) * 23, 0] }];
  return {
    parts: [shadow(1, 0.56, -0.775, 0.26), { shape: low, at: look }, { shape: body, at: look }, { shape: keys, at: look }, { shape: till, at: (t) => [...look(t), { at: [0, 0, hop(t - 0.5, 4.4, 0.6) * 0.1] }] }, { shape: sign, at: (t) => look(t, -0.08) }, { shape: lamps, at: (t) => look(t, -0.08), bare: true }],
    turn: [0, 17], large: 1.02,
    day: { base: 2, ink: 5, lin: [90, 0, 0.7] }, night: { base: 0, ink: 5, lin: [90, 0.02, 0.76] },
  };
};

/** complexity-visual-design: a framed picture with one circle; many forms come to it and go again. */
export const picture = (): Thing => {
  const frame = new Shape().form([[-0.82, -0.98], [0.82, -0.98], [0.82, 0.98], [-0.82, 0.98]], 0.16, "yellow", {}, 0.05), sheet = new Shape().box(1.3, 1.62, 0.012, "paper", { at: [0, 0, 0.084] });
  const edge = new Shape(); for (const [x, y, w, h] of [[0, 0.82, 1.34, 0.035], [0, -0.82, 1.34, 0.035], [0.66, 0, 0.035, 1.64], [-0.66, 0, 0.035, 1.64]]) edge.box(w, h, 0.016, "black", { at: [x, y, 0.086] });
  const F: [number, number, Ink, Line][] = [
    [-0.4, 0.55, "cyan", circle(0.15, 20)], [0.02, 0.6, "yellow", [[-0.17, -0.12], [0.17, -0.12], [0, 0.17]]], [0.42, 0.5, "violet", [[-0.14, -0.2], [0.14, -0.2], [0.14, 0.2], [-0.14, 0.2]]],
    [-0.46, 0.08, "orange", [[-0.09, -0.24], [0.09, -0.24], [0.09, 0.24], [-0.09, 0.24]]], [0.47, -0.02, "green", circle(0.14, 20, 0.2)], [-0.4, -0.5, "green", [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.2]]],
    [0.0, -0.58, "black", [[-0.16, -0.05], [0.16, -0.05], [0.16, 0.05], [-0.16, 0.05]]], [0.42, -0.5, "cyan", [[0, -0.2], [0.17, 0], [0, 0.2], [-0.17, 0]]], [0.3, -0.27, "black", circle(0.06, 14)], [-0.2, 0.36, "black", circle(0.055, 14)],
  ];
  const sway = (t: number): Pose => ({ at: [0, 1, 0], turn: [0, wave(t, 6.6) * 5, wave(t, 5.4) * 1.8] }), off: Pose = { at: [0, -1, 0] };
  const come = (t: number, i: number) => { const T = 6.4, k = t % T, on = 0.05 * i; return k < T / 2 ? ease((k - on) / 0.5) : 1 - Math.min(1, Math.max(0, (k - T / 2 - on) / 0.2)); };
  return {
    parts: [{ shape: frame, at: (t) => [sway(t), off] }, { shape: sheet, at: (t) => [sway(t), off], bare: true }, { shape: edge, at: (t) => [sway(t), off], bare: true },
      { shape: new Shape().slab(circle(0.25, 34), 0.05, "pink"), at: (t) => [sway(t), off, { at: [0, 0.02, 0.11] }] },
      ...F.map(([x, y, ink, line], i): Part => ({ shape: new Shape().slab(line, 0.04, ink), at: (t) => [sway(t), off, { at: [x, y, 0.108], size: Math.max(0.001, come(t, i)), turn: [0, 0, (1 - come(t, i)) * 50] }] }))],
    turn: [-16, 3], large: 1.08,
    day: { base: 6, ink: 2, lin: [50, 0, 0.66] }, night: { base: 0, ink: 6, lin: [50, 0.02, 0.76] },
  };
};

/** ai-assisted-shopping: a shopping bag full of groceries, with the two antennas of a robot. */
export const bag = (): Thing => {
  const paper = new Shape().box(1.02, 1.06, 0.62, "paper", { at: [0, -0.42, 0] }, 1.12), teeth = new Shape();
  for (let i = 0; i < 9; i++) teeth.slab([[-0.064, 0], [0.064, 0], [0, 0.085]], 0.02, "paper", { at: [-0.508 + i * 0.127, 0.105, 0.342] });
  const print = new Shape().box(0.66, 0.42, 0.012, "pink", { at: [0, -0.46, 0.334], turn: [2, 0, 0] }).box(0.5, 0.06, 0.014, "paper", { at: [0, -0.4, 0.341], turn: [2, 0, 0] }).box(0.36, 0.06, 0.014, "paper", { at: [0, -0.54, 0.336], turn: [2, 0, 0] });
  const food = new Shape()
    .lathe([[0, -0.5], [0.1, -0.46], [0.125, -0.3], [0.125, 0.36], [0.09, 0.48], [0, 0.52]], "orange", { at: [-0.34, 0.36, -0.08], turn: [0, 0, 13] })
    .box(0.3, 0.52, 0.28, "cyan", { at: [0.3, 0.24, -0.04], turn: [0, 14, -5] }).form([[-0.15, 0], [0.15, 0], [0, 0.17]], 0.28, "paper", { at: [0.32, 0.5, -0.04], turn: [0, 14, -5] }, 0)
    .ball(0.17, "pink", { at: [0.02, 0.18, 0.12] }).rod(0.02, 0.09, "black", { at: [0.03, 0.37, 0.12], turn: [0, 0, -14] });
  for (const [x, y, r] of [[-0.12, 0.3, 0.15], [-0.02, 0.42, 0.14], [0.1, 0.36, 0.13], [-0.2, 0.44, 0.12]]) food.ball(r, "green", { at: [x, y, -0.12] }, -90, 20);
  const wire = (s: 1 | -1) => { const w = new Shape(); bar(w, 0.022, "black", [0, 0], [s * 0.06, 0.42]); bar(w, 0.022, "black", [s * 0.06, 0.42], [s * 0.2, 0.72]); return w.ball(0.03, "black", { at: [s * 0.06, 0.42, 0] }, -90, 12).ball(0.085, "yellow", { at: [s * 0.21, 0.76, 0] }); };
  const sway = (t: number): Pose[] => [{ at: [0, -0.95, 0] }, { turn: [0, wave(t, 6) * 5, wave(t, 3.6) * 2.6] }, { at: [0, 0.95, 0] }];
  return {
    parts: [shadow(0.8, 0.4, -0.955, 0.24), { shape: food, at: sway }, { shape: paper, at: sway }, { shape: teeth, at: sway }, { shape: print, at: sway, bare: true },
      ...([-1, 1] as const).map((s): Part => ({ shape: wire(s), at: (t) => [...sway(t), { at: [s * 0.48, 0.08, 0.26], turn: [0, 0, wave(t, 3.6, -0.2) * 8 + s * hop(t, 4.3, 0.4) * 7] }] }))],
    turn: [-14, 8], lift: 0.06, large: 1.06,
    day: { base: 7, ink: 2, lin: [90, 0, 0.5], rays: [50, 0.8, 2.4, 1] }, night: { base: 0, ink: 2, lin: [90, 0.02, 0.7] },
  };
};

/** An award of Teaching: a cup that turns a little. */
export const cup = (): Thing => {
  const bowl = new Shape().lathe([[0, -0.18], [0.12, -0.16], [0.3, 0], [0.42, 0.24], [0.47, 0.56], [0.52, 0.62], [0.47, 0.64], [0.42, 0.56], [0.34, 0.2], [0, 0.06]], "yellow", {}, { n: 46 });
  const stem = new Shape().lathe([[0, -0.62], [0.26, -0.62], [0.22, -0.54], [0.08, -0.44], [0.06, -0.34], [0.12, -0.28], [0.12, -0.24], [0.06, -0.16], [0, -0.16]], "yellow", {}, { n: 36, hard: true });
  const foot = new Shape().box(0.8, 0.16, 0.6, "black", { at: [0, -0.88, 0] }).box(0.62, 0.2, 0.46, "pink", { at: [0, -0.71, 0] }).box(0.34, 0.1, 0.02, "paper", { at: [0, -0.71, 0.24] }), ears = new Shape();
  for (const s of [-1, 1]) { const way: Line = [[0.44, 0.5], [0.66, 0.5], [0.74, 0.34], [0.68, 0.14], [0.5, 0.02], [0.34, -0.02]]; way.slice(1).forEach((p, i) => bar(ears, 0.04, "yellow", [way[i][0] * s, way[i][1]], [p[0] * s, p[1]])); way.slice(1, -1).forEach((p) => ears.ball(0.04, "yellow", { at: [p[0] * s, p[1], 0] }, -90, 12)); }
  const turn = (t: number): Pose[] => [{ turn: [0, wave(t, 5.4) * 16, 0] }];
  return { parts: [shadow(0.76, 0.4, -0.97), { shape: foot, at: turn }, { shape: stem, at: turn }, { shape: bowl, at: turn }, { shape: ears, at: turn }], turn: [-12, 10], lift: 0.12, large: 1.12,
    day: { base: 3, ink: 2, rays: [48, 0.5, 2.1, 1] }, night: { base: 0, ink: 3, glow: 0.95, rays: [48, 0.65, 2.6, 1] } };
};
/** The other award: a rosette with two ribbons that swing. */
export const rosette = (): Thing => {
  const petals: Line = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 0.6 : 0.52; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const star: Line = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.25; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const disc = new Shape().form(petals, 0.12, "pink", {}, 0.04), face = new Shape().lathe([[0, 0], [0.4, 0], [0.4, 0.07], [0.36, 0.1], [0, 0.1]], "yellow", { at: [0, 0, 0.05], turn: FRONT }, { n: 44, hard: true }), mark = new Shape().form(star, 0.05, "paper", { at: [0, 0, 0.17] }, 0.015);
  const band = (ink: Ink) => new Shape().form([[-0.17, -1.1], [0, -0.98], [0.17, -1.1], [0.17, 0], [-0.17, 0]], 0.05, ink, {}, 0.01);
  const hang = (t: number): Pose[] => [{ at: [0, 0.34, 0], turn: [0, wave(t, 5) * 10, wave(t, 4.4) * 3] }], swing = (s: number) => (t: number): Pose[] => [...hang(t), { at: [s * 0.12, -0.26, -0.09 - s * 0.02], turn: [0, 0, s * 15 + wave(t, 4.4, -0.16) * 4] }];
  return { parts: [{ shape: band("cyan"), at: swing(-1) }, { shape: band("orange"), at: swing(1) }, { shape: disc, at: hang }, { shape: face, at: hang }, { shape: mark, at: hang }], turn: [14, 4], large: 1.1,
    day: { base: 6, ink: 2, lin: [90, 0, 0.62] }, night: { base: 0, ink: 6, lin: [90, 0.02, 0.74] } };
};
/** Beside the guest lectures: a microphone. */
export const microphone = (): Thing => {
  const stand = new Shape().lathe([[0, -0.98], [0.44, -0.98], [0.42, -0.9], [0.1, -0.84], [0, -0.84]], "black", {}, { n: 36, hard: true }).rod(0.04, 1.1, "paper", { at: [0, -0.34, 0] });
  const head = new Shape().lathe([[0, -0.46], [0.13, -0.46], [0.2, 0], [0.24, 0.04], [0, 0.06]], "black", {}, { n: 32, hard: true }).ball(0.27, "cyan", { at: [0, 0.26, 0] }, -90, 34), net = new Shape().lathe([[0.26, 0.2], [0.29, 0.2], [0.29, 0.29], [0.26, 0.29]], "yellow", {}, { n: 34, hard: true });
  const nod = (t: number): Pose[] => [{ at: [0, 0.28, 0], turn: [12, looks(t, 2.6) * 16, -20 + wave(t, 4.6) * 3] }];
  return { parts: [shadow(0.6, 0.3, -0.99), { shape: stand }, { shape: head, at: nod }, { shape: net, at: nod }], turn: [-14, 9], large: 1.1, day: { base: 6, ink: 2 }, night: { base: 0, ink: 6 } };
};
/** Beside the courses: a pile of books; the upper one slides a little. */
export const books = (): Thing => {
  const book = (w: number, h: number, d: number, ink: Ink) => new Shape().box(w, h, d, ink, {}, 1).box(w * 0.96, h * 0.66, 0.04, "paper", { at: [w * 0.03, 0, d / 2] }).box(0.04, h * 0.66, d * 0.94, "paper", { at: [w / 2, 0, 0] });
  const B: [Shape, number, number][] = [[book(1.5, 0.28, 1, "pink"), -0.72, 6], [book(1.3, 0.22, 0.9, "cyan"), -0.47, -9], [book(1.36, 0.3, 0.86, "yellow"), -0.21, 14]];
  const apple = new Shape().ball(0.23, "green", { at: [0, 0.2, 0] }, -90, 30).rod(0.022, 0.14, "black", { at: [0.02, 0.46, 0], turn: [0, 0, -12] });
  return { parts: [shadow(1.02, 0.6, -0.87, 0.24), ...B.map(([shape, y, a], i): Part => ({ shape, at: (t) => [{ at: [wave(t, 5, i * 0.22) * 0.03 * i, y, 0], turn: [0, a + wave(t, 5, i * 0.22) * 3 * i, 0] }] })), { shape: apple, at: (t) => [{ at: [0.1 + wave(t, 5, 0.4) * 0.07, -0.06, 0.04], turn: [0, 0, wave(t, 5, 0.45) * -7] }] }],
    turn: [-20, 14], lift: 0.16, large: 1.1, day: { base: 5, ink: 2 }, night: { base: 0, ink: 5 } };
};
