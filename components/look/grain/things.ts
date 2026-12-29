import { ALL, BRIGHT, BRIGHT2, DEEP, FLOOR, ONE, PALE, PALE2, TWO, between, type Picture, type Scene, type Tone } from "./bodies";
import { go, hop, mix, smooth, wave } from "./moves";

/* THE THINGS: one for each paper, alone and large, made of sand (docs/themes/THINGS.md). It moves a little where it stands and does nothing else: no
   beginning, no end, nobody beside it. Two papers have two pictures, which take turns in the same place; the stage lets the sand of the one go into the
   other. A new paper is one entry in THINGS at the end, and until it has one it shows the newspaper; its six colors go into PAPERS in colors.ts.
   A thing is drawn about the point 0, 0 on which it stands, upwards into the numbers below zero; `t` is the second since it stands there, and 1 on the small
   picture in the list. */
type Draw = (s: Scene, t: number) => void;
const PI = Math.PI, X = 500;

/** grains that the air takes along, behind the thing and before it */
const DRIFT = [[-300, -210, PALE], [-60, -560, PALE2], [180, -330, PALE], [-200, -680, PALE2], [60, -110, PALE], [300, -500, PALE2]] as [number, number, Tone][];
function drift(s: Scene, from: number, dense: number) {
  for (let i = from; i < DRIFT.length; i += 2) {
    const [x, y, tone] = DRIFT[i], k = (s.r * 0.055 + i * 0.37) % 1;
    s.dust(X + x - 170 + k * 430, FLOOR + y - k * 70 + Math.sin(k * 7 + i) * 22, 150 + k * 130, 30 + k * 34, tone, dense * Math.sin(k * PI));
  }
}
/** `wide` is its shadow on the floor, 0 for a thing that hangs in the air. A press lets it fall into sand and gather again. */
const alone = (wide: number, near: Picture["near"], draw: Draw, second?: Draw): Picture => {
  const all = (d: Draw) => (s: Scene) => {
    const hit = Math.min(s.hit, 9), gone = 0.72 * go(hit, 0, 0.14) * (1 - go(hit, 0.14, 1.3));
    if (wide) s.shade(X, wide); else s.shade(X, 380, 330);
    drift(s, 0, 0.3);
    s.at(X, FLOOR - hop(hit, 0, 0.6) * 26, () => d(s, s.t), 0, 1, gone);
    drift(s, 1, 0.13);
  };
  return { near, draw: all(draw), second: second && all(second) };
};
const HIGH: Picture["near"] = [500, 430, 920];

/* ---------- Human-AI delegation: a butler with one covered dish ---------- */
const butler = alone(560, HIGH, (s, t) => {
  const sway = wave(t, 0.95), up = wave(t, 1.5) * 5;
  s.at(-118, 0, () => {
    for (const i of [-1, 1]) s.bar(i * 66, -38, 92, 76, DEEP, { top: 0.6, low: 0.2, way: 1.57 });
    s.line(-128, -330, -186, -196, 46, TWO); s.ball(-190, -178, 34, TWO);
    s.bar(0, -236, 272, 352, TWO, { top: 0.36, low: 0.16, way: 1.9 });
    s.slab(0, -322, 116, 176, 0.02, 0, PALE, { turn: PI, way: 1.57 });
    for (const i of [-1, 1]) s.triangle(i * 34, -398, 62, 66, DEEP, { turn: i * -PI / 2, way: 1.57 });
    s.ball(0, -398, 15, BRIGHT);
    // his head, and the light on it that says he is on
    s.line(0, -640, 0, -686, 13, s.ink); s.ball(0, -700, 25 + 3 * wave(t, 2.2), BRIGHT);
    s.bar(0, -540, 316, 216, TWO, { top: 0.44, way: 1.2 }); s.bar(0, -536, 246, 134, DEEP, { top: 0.5, way: 1.57 });
    for (const i of [-1, 1]) s.ball(i * 54 + 12 * wave(t, 0.55), -536, 24, PALE, { light: [0, 0] });
    // the tray and what is under its cover
    s.line(128, -340, 262, -386, 46, TWO); s.line(262, -386, 306, -446 + up, 42, TWO); s.ball(308, -452 + up, 34, TWO);
    s.at(308, -486 + up, () => { s.bar(0, 0, 322, 18, s.ink, { top: 1 }); s.at(13 * wave(t, 0.95, -0.4), -10, () => { s.ring(0, 0, 128, 0, ONE, { open: PI / 2, way: 0.9 }); s.bar(0, -4, 280, 20, ONE, { top: 1, way: 0.4 }); s.ball(0, -138, 19, ONE); }); }, wave(t, 0.95, 0.5) * 0.04);
  }, sway * 0.02);
});

/* ---------- Point versus range: a needle on one mark, then a broad part of the scale ---------- */
const DIAL = 430;
function dial(s: Scene, t: number, tone: Tone, mark: () => void) {
  s.at(0, -168, () => {
    s.ring(0, 0, DIAL, 0, tone, { open: PI / 2, way: 0.6 }); s.bar(0, 38, DIAL * 2, 96, tone, { top: 0.1, low: 0.6, way: 0.2 });
    s.ring(0, -8, DIAL * 0.8, 0, tone[0] > 0.5 ? PALE2 : PALE, { open: PI / 2, way: 1.57, grain: 0.25 });
    for (let i = 0; i < 9; i++) { const a = ((i - 4) * 20 * PI) / 180; s.line(Math.sin(a) * 282, -8 - Math.cos(a) * 282, Math.sin(a) * 318, -8 - Math.cos(a) * 318, 13, s.night ? [0.5, 0.46] : s.ink); }
    mark();
  }, wave(t, 0.9) * 0.018);
}
const pointAndRange = alone(760, [500, 560, 1000],
  (s, t) => dial(s, t, ONE, () => { const a = 0.35 + 0.012 * wave(t, 5); s.at(0, -14, () => { s.triangle(0, -146, 58, 292, DEEP, { way: 0 }); s.ball(0, 0, 58, DEEP); }, a); }),
  (s, t) => dial(s, t, TWO, () => { s.ring(0, -14, 300, 0.36, BRIGHT, { open: 0.62 + 0.09 * wave(t, 1.7), turn: 0.35, way: 1.57 }); s.ball(0, -14, 58, DEEP); }));

/* ---------- Consumer sickness behavior: a box of tissues ---------- */
const tissues = alone(620, HIGH, (s, t) => {
  const w = wave(t, 1.15) + 0.3 * wave(t, 2.7), up = 1 + 0.05 * wave(t, 1.5);
  s.at(-40, 0, () => {
    // the side, the top and the slit
    s.slab(290, -219, 340, 112, 1, -98, [0.36, 0.52], { turn: PI / 2, way: 0 });
    s.slab(54, -389, 480, 98, 1, 108, between(ONE, PALE, 0.7), { way: 1.57 }); s.ring(54, -389, 176, 0, DEEP, { h: 27, way: 1.57 });
    // the tissue: one sheet with three corners that stands in the slit
    s.at(54, -384, () => {
      // one sheet: narrow in the slit, wide above it, with two corners that stand and one that hangs
      const paper: Tone = [0.99, 0.83], fold: Tone = [0.9, 0.74], y = (v: number) => v * up, x = (v: number, k = 1) => v + w * 16 * k;
      s.slab(x(168, 0.9), y(-196), 150, y(176), 0.03, 84, fold, { turn: 0.5, way: 1.57 });
      s.slab(x(-92, 1), y(-262), 236, y(150), 0.03, -96, fold, { way: 0.4 });
      s.slab(x(0, 0.5), y(-96), 392, y(212), 0.44, -w * 16, paper, { turn: PI, way: PI + 0.5 });
      s.slab(x(48, 1.2), y(-296), 296, y(212), 0.03, 30 + w * 10, paper, { way: 0.5 });
      s.slab(x(-52, 0.6), y(-112), 34, y(236), 0.1, -96, fold, { way: 0 }); s.slab(x(70, 0.7), y(-140), 40, y(290), 0.1, 26, fold, { way: 0 }); s.slab(x(118, 0.6), y(-92), 26, y(188), 0.1, 92, fold, { way: 0 });
    });
    s.bar(0, -170, 480, 340, ONE, { top: 0.02, low: 0.1, way: 0.5 }); s.slab(54, -345, 480, 10, 1, 0, PALE, { dense: 0 });
    for (let i = 0; i < 11; i++) { const row = i > 6 ? 2 : i > 3 ? 1 : 0; s.ball(-174 + (i % 4) * 116 + (row === 1 ? 58 : 0) + (row === 2 ? -348 + 348 : 0), -262 + row * 92, 20, PALE2, { grain: 0.2 }); }
  }, wave(t, 1) * 0.02);
});

/* ---------- Precise predictions: a crystal ball ---------- */
const crystal = alone(500, HIGH, (s, t) => {
  const up = wave(t, 0.9), R = 292, y = -448;
  s.ball(0, y, R, s.night ? [0.1, 0.36] : [0.06, 0.34], { light: [-0.35, -0.42] });
  s.dust(0, y + 30, 230, 200, PALE2, 0.6 + 0.2 * wave(t, 1.3));
  s.star(0, y - 62 * up, 122 + 8 * wave(t, 1.8), 5, 0.46, [0.97, 0.72], { turn: 0.16 * wave(t, 0.7, 1), grain: 0.3 });
  s.ring(0, y, R * 0.86, 0.9, [0.02, 0.05], { open: 0.42, turn: -0.85, grain: 0.1 }); s.ball(-R * 0.84 * Math.sin(0.2), y - R * 0.84 * Math.cos(0.2), 17, [0.02, 0.05], { grain: 0.1 });
  s.slab(0, -86, 400, 172, 0.74, 0, DEEP, { way: 0.2 }); s.bar(0, -176, 366, 52, TWO, { top: 1, way: 0.2 }); s.bar(0, -20, 440, 40, TWO, { top: 0.6, way: 0.2 });
});

/* ---------- Cognitive traps: a robot unlike the butler: slim, with long arms and legs and a television as its head ---------- */
const taker = alone(360, HIGH, (s, t) => {
  const look = 24 * Math.tanh(2.4 * wave(t, 0.8)), wink = Math.max(0.12, 1 - hop((t + 1) % 3.7, 0, 0.17)), sway = wave(t, 1.1), hip = -214 - 3 * wave(t, 2.2);
  // two long legs with a knee and a foot; the feet stay where they are
  for (const i of [-1, 1]) { const x = i * 46 + sway * 5, k = i * 62 + sway * 8; s.line(x, hip, k, -118, 34, BRIGHT); s.line(k, -118, i * 58, -30, 30, BRIGHT); s.ball(k, -118, 24, DEEP); s.bar(i * 70, -20, 108, 42, DEEP, { top: 1, low: 0.3, way: 1.57 }); }
  s.at(sway * 5, hip + 14, () => {
    // the arm behind, bent, with its hand at the hip
    s.line(-84, -198, -166, -112, 30, BRIGHT); s.line(-166, -112, -84, -34, 28, BRIGHT); s.ball(-166, -112, 22, DEEP); s.ball(-80, -32, 25, BRIGHT2);
    // a slim body with a light and two lines
    s.bar(0, -118, 168, 244, ONE, { top: 0.4, low: 0.3, way: 0.5 }); s.bar(0, -128, 106, 126, DEEP, { top: 0.24, way: 1.2 });
    s.ball(-26, -160, 15, wave(t, 2.6) > 0 ? BRIGHT2 : PALE); s.bar(20, -160, 40, 12, PALE, { top: 1 }); for (const i of [0, 1]) s.bar(0, -128 + i * 26, 76, 11, i ? PALE : BRIGHT2, { top: 1 });
    // the arm that he raises
    const wx = 172, wy = -152 + 5 * wave(t, 1.3), hx = 214 + 9 * wave(t, 1.3, 0.6), hy = -286 + 9 * wave(t, 1.3, 0.3);
    s.line(84, -198, wx, wy, 30, BRIGHT); s.line(wx, wy, hx, hy, 28, BRIGHT); s.ball(wx, wy, 22, DEEP);
    for (const a of [-0.5, 0.05, 0.6]) s.line(hx, hy, hx + Math.sin(a) * 38, hy - Math.cos(a) * 38, 15, BRIGHT2); s.ball(hx, hy, 25, BRIGHT2);
    s.line(0, -236, 0, -270, 32, DEEP);
    s.at(0, -262, () => {
      for (const i of [-1, 1]) { const a = i * (0.52 + 0.05 * wave(t, 2, i)), x = i * 34 - 20; s.line(x, -222, x + Math.sin(a) * 84, -222 - Math.cos(a) * 84, 11, s.ink); s.ball(x + Math.sin(a) * 92, -222 - Math.cos(a) * 92, 19, BRIGHT2); }
      s.bar(0, -118, 346, 230, ONE, { top: 0.26, way: 0.6 }); s.bar(-34, -118, 230, 166, DEEP, { top: 0.36, way: 1.2 });
      for (const i of [-1, 1]) s.bar(-34 + i * 42 + look, -122, 31, 70 * wink, PALE, { top: 1, grain: 0.2 });
      for (const i of [0, 1]) s.ball(126, -168 + i * 54, 19, BRIGHT2); for (let i = 0; i < 3; i++) s.bar(126, -66 + i * 14, 42, 6, DEEP, { top: 1 });
    }, sway * 0.03 + look * 0.0012);
  }, sway * 0.014);
});

/* ---------- Concealing prices: a price tag whose price goes into sand and comes back ---------- */
const nine = (s: Scene, x: number, y: number, r: number, tone: Tone, o: { loose: number }) => { s.ring(x, y - r * 0.62, r, 0.54, tone, { ...o, h: r * 1.02 }); s.line(x + r * 0.77, y - r * 0.6, x + r * 0.36, y + r * 1.36, r * 0.46, tone, o); };
const prices = alone(0, [500, 440, 880], (s, t) => {
  const c = (t + 0.2) % 8.4, k = smooth((c - 3.2) / 1.7) * (1 - smooth((c - 6.6) / 1.5)), o = { loose: k, grain: 0.25 };
  s.at(-6, -806, () => {
    for (const i of [-1, 1]) s.line(i * 7, 10, i * 26, 172, 10, s.ink); s.ball(0, 10, 22, s.ink);
    // the tag, with its upper corners cut off and an eye for the string
    s.slab(0, 211, 456, 160, 0.4, 0, [0.12, 0.225], { way: 1.57, grain: 0.3 }); s.bar(0, 498, 456, 440, [0.22, 0.5], { top: 0.01, low: 0.14, way: 1.57, grain: 0.3 });
    s.ring(0, 202, 47, 0.5, BRIGHT2); s.ball(0, 202, 25, s.night ? [0.03, 0.03] : [0.01, 0.06], { light: [0, 0], grain: 0.1 });
    s.at(k * 46, 470 - k * 34, () => {
      const p: Tone = [0.99, 0.84];
      // $99
      s.ring(-142, -34, 44, 0.48, p, { ...o, open: 2.18, turn: -0.96 }); s.ring(-142, 34, 44, 0.48, p, { ...o, open: 2.18, turn: PI - 0.96 }); s.bar(-142, 0, 15, 212, p, { ...o, top: 0.4 });
      nine(s, -2, -22, 58, p, o); nine(s, 132, -22, 58, p, o);
    });
    if (k > 0.02) s.dust(60 + k * 150, 450 - k * 60, 210, 90, PALE2, 0.5 * Math.sin(k * PI));
  }, 0.07 + wave(t, 1.25) * 0.06);
});

/* ---------- Space commons: the planet and its ring, which swings ---------- */
const planet = alone(0, [500, 430, 1010], (s, t) => {
  const tilt = -0.32 + 0.09 * wave(t, 0.8), flat = 0.27 + 0.035 * wave(t, 0.8, 1), R = 248;
  s.at(0, -390, () => {
    const half = (turn: number) => { s.ring(0, 0, 468, 0.8, TWO, { h: 468 * flat, open: PI / 2, turn, way: turn }); s.ring(0, 0, 362, 0.86, PALE2, { h: 362 * flat, open: PI / 2, turn, way: turn }); };
    half(0);
    s.ball(0, 0, R, ONE);
    for (const [y, tone, wide] of [[-140, [0.36, 0.17], 0.72], [-34, [0.38, 0.22], 0.8], [92, [0.46, 0.27], 0.74]] as const) { const r = Math.sqrt(R * R - y * y) * 0.985; s.ring(0, y, r, wide, tone, { h: r * 0.22, open: PI / 2 - 0.06, turn: PI, way: PI, grain: 0.5, dense: 0.8 }); }
    half(PI);
  }, tilt);
});

/* ---------- Simple packages: one leaf, then a busy pattern ---------- */
const LINE = [ALL, BRIGHT, DEEP, PALE, BRIGHT2, ONE];
function carton(s: Scene, t: number, front: Tone, side: Tone, more: () => void) {
  s.at(-52, 0, () => {
    s.slab(316, -302, 472, 132, 1, -88, side, { turn: PI / 2, way: 0 });
    s.slab(303, -583, 160, 113, 0.02, 44, between(side, front, 0.35), { turn: -0.588, way: 0.5 });
    s.slab(33, -556, 500, 156, 0.86, 62, front, { way: 1.57, grain: 0.3 });
    s.bar(62, -652, 442, 58, s.ink, { top: 0.4, way: 1.57 });
    s.bar(0, -236, 500, 484, front, { top: 0.01, low: 0.05, way: 0.5, grain: 0.3 });
    more();
  }, wave(t, 1) * 0.016);
}
const packages = alone(660, [500, 440, 900],
  (s, t) => carton(s, t, PALE, [0.34, 0.5], () => s.at(-10, -120, () => { s.leaf(0, -130, 172, 330, BRIGHT, { way: 0.2 }); s.line(0, -210, 0, 52, 11, PALE); for (const i of [-1, 1]) for (const y of [-70, -140]) s.line(0, y, i * 46, y - 44, 8, PALE); }, 0.34 + wave(t, 1.3) * 0.05)),
  (s, t) => carton(s, t, PALE2, [0.68, 0.54], () => {
    for (let i = 0; i < 25; i++) {
      const x = -192 + (i % 5) * 96, y = -428 + Math.floor(i / 5) * 96, kind = (i * 2 + Math.floor(i / 5)) % 6, tone = LINE[(i * 5 + Math.floor(i / 5) * 3) % 6], turn = wave(t, 1.1, i) * 0.12 + i;
      if (kind === 0) s.ring(x, y, 38, 0.46, tone); else if (kind === 1) s.triangle(x, y, 74, 68, tone); else if (kind === 2) s.star(x, y, 44, 5, 0.42, tone, { turn }); else if (kind === 3) s.bar(x, y, 62, 62, tone, { turn: 0.785 + wave(t, 1, i) * 0.1 }); else if (kind === 4) s.ball(x, y, 37, tone); else for (const j of [-1, 0, 1]) s.line(x - 30, y + j * 22, x + 30, y + j * 22, 11, tone);
    }
  }));

/* ---------- Disease cues: a virus ---------- */
const virus = alone(0, HIGH, (s, t) => {
  const R = 226, n = 13, tip = 0.1 * wave(t, 0.7);
  s.at(0, -400, () => {
    for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, far = 318 + 20 * wave(t, 2, i * 2.4), sx = Math.sin(a), cy = -Math.cos(a); s.line(sx * R * 0.9, cy * R * 0.9, sx * far, cy * far, 25, DEEP); s.ball(sx * far, cy * far, 43, TWO); }
    s.ball(0, 0, R * (1 + 0.012 * wave(t, 2.3)), ONE);
    for (const [x, y, r] of [[-84, -96, 42], [70, -124, 26], [-138, 44, 24], [20, 24, 34], [116, 72, 22], [-46, 136, 28]]) { s.ball(x, y, r, [0.3, 0.44], { light: [0.5, 0.6] }); }
    for (const [x, y, r] of [[92, -34, 31], [-20, -34, 27], [40, 122, 30], [-104, -22, 22]]) s.ball(x * (1 + 0.03 * wave(t, 2, x)), y, r, TWO);
  }, tip);
});

/* ---------- Marketing by design: a palette, whose dabs hop one after another ---------- */
const DABS: [number, number, Tone][] = [[-250, 34, [0.2, 0.3]], [-222, -132, [0.31, 0.42]], [-40, -214, [0.47, 0.51]], [158, -182, [0.68, 0.61]], [278, -40, [0.82, 0.74]]];
const palette = alone(0, [500, 430, 1000], (s, t) => {
  const c = (t * 0.95) % 6;
  s.at(0, -380, () => {
    s.ring(14, 26, 436, 0, [0.74, 0.62], { h: 334, way: 1.57 }); s.ring(0, 0, 436, 0, [0.99, 0.84], { h: 330, way: 0.8, grain: 0.3 });
    s.ring(152, 104, 88, 0, [0.6, 0.66], { h: 66, way: 1.57 }); s.ring(157, 113, 78, 0, s.night ? [0.4, 0.4] : [0.1, 0.17], { h: 54, way: 1.57 });
    DABS.forEach(([x, y, tone], i) => {
      const k = c - i, up = k > 0 && k < 1 ? Math.sin(PI * k) : 0;
      s.dust(x + 8, y + 26, 92 - up * 20, 62 - up * 14, [0.72, 0.6], 0.75);
      s.at(x, y - up * 64, () => { s.ring(0, 0, 76 - up * 4, 0, tone, { h: 60 + up * 7, way: 0.9, grain: 0.3 }); s.ring(-22, -22, 20, 0, [0.99, 0.95], { h: 9, turn: -0.5, grain: 0.1 }); }, i * 0.5);
    });
  }, -0.1 + wave(t, 0.8) * 0.05);
});

/* ---------- Serendipity: a clover with four leaves ---------- */
const clover = alone(0, HIGH, (s, t) => {
  s.at(0, -452, () => {
    // its stalk
    for (let i = 0; i < 9; i++) { const k = i / 9, q = (i + 1) / 9, x = (v: number) => 96 * v * v, y = (v: number) => 20 + 400 * v; s.line(x(k), y(k), x(q), y(q), 25 + k * 7, [0.36, 0.5], { way: 1.57 }); }
    for (let i = 0; i < 4; i++) {
      const open = 0.05 * wave(t, 1.1, i * 0.5), a = PI / 4 + (i * PI) / 2 + 0.05 * wave(t, 0.7), long = 1 + 0.03 * wave(t, 1.1, i * 0.5 + 1);
      s.at(0, 0, () => {
        // a heart: two rounds, and a corner that points to the middle
        for (const j of [-1, 1]) s.at(0, 0, () => { s.ring(j * 72, -214, 100, 0, [0.41, 0.13], { h: 104, way: -1.57 }); }, j * open);
        s.slab(0, -96, 332, 176, 0.05, 0, [0.5, 0.33], { turn: PI, way: 1.57 });
        s.line(0, -34, 0, -200, 9, PALE); for (const j of [-1, 1]) s.line(0, -110, j * 52, -178, 6, PALE);
      }, a, long);
    }
    s.ball(0, 0, 21, PALE);
  });
});

/* ---------- Constructive choice: a signpost with two arrows ---------- */
const signpost = alone(300, HIGH, (s, t) => {
  s.at(0, 0, () => {
    s.bar(0, -350, 52, 700, DEEP, { top: 0.5, low: 0.02, way: 0 }); s.ball(0, -712, 40, BRIGHT);
    s.bar(0, -16, 230, 32, DEEP, { top: 0.6, way: 0 });
    for (const [y, way, tone, shift] of [[-548, 1, [0.14, 0.38], 0], [-344, -1, [0.86, 0.64], 2.1]] as const) {
      const w = Math.cos(0.62 * wave(t, 0.95, shift)) * way;
      s.bar(-22 * w, y, 440 * Math.abs(w), 144, tone, { top: 0.06, way: way > 0 ? 0 : PI }); s.triangle(246 * w, y, 190, 110 * Math.abs(w), [way > 0 ? 0.47 : 0.55, tone[1]], { turn: ((w > 0 ? 1 : -1) * PI) / 2, way: 1.57 });
      for (const i of [-1, 1]) s.ball(i * 14 * w, y + i * 46, 8, way > 0 ? PALE2 : PALE);
      s.bar(-20 * w, y, 330 * Math.abs(w), 15, way > 0 ? PALE2 : PALE, { top: 1 });
    }
  }, wave(t, 0.9) * 0.012);
});

/* ---------- Ad skepticism: a megaphone ---------- */
const megaphone = alone(0, [500, 430, 960], (s, t) => {
  const call = Math.max(0, wave(t, 1.15)), shake = call * wave(t, 17) * 0.008;
  // sand comes out of it while it calls
  for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; s.dust(300 + k * 170, -560 - k * 60, 60 + k * 90, 110 + k * 130, i % 2 ? PALE2 : PALE, 0.7 * call * Math.sin(k * PI)); }
  s.at(-40, -400, () => {
    s.bar(-70, 150, 62, 210, DEEP, { top: 0.4, turn: 0.16, way: 0 }); s.ring(-158, 96, 64, 0.62, DEEP, { h: 74 });
    s.bar(-250, 0, 190, 176, TWO, { top: 0.36, way: 1.57 }); s.bar(-338, 0, 44, 120, DEEP, { top: 0.6, way: 1.57 });
    s.slab(60, 0, 456, 440, 0.36, 0, ONE, { turn: -PI / 2, way: PI }); s.slab(-58, 0, 270, 60, 0.86, 0, PALE2, { turn: -PI / 2, way: PI });
    s.ring(282, 0, 78, 0, PALE, { h: 246, way: 0 }); s.ring(288, 0, 60, 0, DEEP, { h: 206, way: 0 }); s.ball(276, 0, 40, TWO);
  }, -0.27 + wave(t, 0.85) * 0.05 + shake, 1 + call * 0.012);
});

/* ---------- Strategic personalities: a knight of chess ---------- */
const knight = alone(420, HIGH, (s, t) => {
  const nod = wave(t, 1.24) * 0.03;
  s.at(0, 0, () => {
    s.at(20, -170, () => {
      // the neck, the mane behind it, and the head that looks to the left
      for (let i = 0; i < 6; i++) { const a = 0.12 + i * 0.3; s.ball(-60 + Math.sin(a) * 236, -190 - Math.cos(a) * 246, 40, DEEP); }
      s.ring(-60, -190, 236, 0.2, TWO, { h: 250, open: 0.94, turn: 0.66, way: 0.4 }); s.slab(46, -82, 316, 222, 0.6, 72, [0.8, 0.51], { way: 0 });
      s.at(-20, -374, () => {
        s.triangle(30, -92, 74, 116, TWO, { turn: 0.24, way: 0.5 }); s.triangle(-26, -84, 62, 98, [0.7, 0.52], { turn: 0.02, way: 0.5 });
        s.slab(-104, 40, 176, 262, 0.62, 0, TWO, { turn: -2.02, way: 1.2 }); s.ball(-190, 84, 62, [0.86, 0.58]); s.ball(-24, 2, 88, [0.86, 0.6]);
        s.ball(-60, -14, 19, s.night ? DEEP : s.ink, { light: [0, 0] }); s.ball(-66, -20, 7, PALE); s.ball(-222, 76, 10, DEEP); s.line(-226, 118, -158, 106, 9, DEEP);
      }, nod);
    });
    s.bar(0, -148, 330, 58, TWO, { top: 1, way: 0.2 }); s.slab(0, -92, 400, 70, 0.74, 0, TWO, { way: 0.2 }); s.bar(0, -32, 446, 64, TWO, { top: 0.5, way: 0.2 });
  }, wave(t, 0.8) * 0.01);
});

/* ---------- Data quality: a magnifying glass that looks around ---------- */
const lens = alone(0, HIGH, (s, t) => {
  s.at(34 * wave(t, 0.9), -400 + 22 * wave(t, 1.8, 0.4), () => {
    s.line(178, 178, 330, 330, 84, TWO); s.line(150, 150, 192, 192, 54, DEEP);
    s.ball(-54, -54, 244, s.night ? [0.41, 0.43] : [0.03, 0.2], { grain: 0.6 });
    for (let i = 0; i < 3; i++) { const k = i - 1; s.bar(-54 + k * 112, 60 - (90 + i * 46 + 14 * wave(t, 1.4, i)) / 2, 66, 90 + i * 46 + 14 * wave(t, 1.4, i), i === 1 ? TWO : BRIGHT, { top: 0.16, way: 1.57 }); }
    s.ring(-54, -54, 274, 0.82, ONE); s.ring(-54, -54, 206, 0.92, [0.01, 0.05], { open: 0.4, turn: -0.8, grain: 0.1 });
  }, 0.1 * wave(t, 0.9, 0.8));
});

/* ---------- Tacit collusion: a cash register ---------- */
const register = alone(660, HIGH, (s, t) => {
  const paper = 128 + 18 * wave(t, 1.1);
  s.at(0, 0, () => {
    s.bar(-150, -520 - paper / 2, 150, paper, [0.99, 0.88], { top: 0.04, turn: 0.03 * wave(t, 1.7) }); for (let i = 0; i < 2; i++) s.bar(-150, -540 - paper + 60 + i * 26, 96 - i * 30, 9, DEEP, { top: 1 });
    s.line(176, -500, 176, -600, 26, DEEP); s.bar(176, -632, 236, 100, ONE, { top: 0.24, way: 0.4 }); s.bar(176, -632, 186, 56, DEEP, { top: 0.3 }); for (let i = 0; i < 3; i++) s.bar(118 + i * 58, -632, 26, 34, i === Math.floor(t * 0.8) % 3 ? BRIGHT2 : PALE2, { top: 0.3, grain: 0.2 });
    s.bar(-150, -506, 210, 36, DEEP, { top: 0.5 });
    s.slab(0, -346, 600, 300, 0.84, 0, ONE, { way: 1.2 });
    for (let i = 0; i < 12; i++) { const row = Math.floor(i / 4), k = Math.max(0, wave(t, 1.6, i * 2.3) - 0.86) * 60; s.bar(-156 + (i % 4) * (88 + row * 5) - row * 8, -436 + row * 72 + k, 64, 46, i % 4 === 3 ? TWO : PALE2, { top: 0.4, way: 1.57 }); }
    s.bar(222, -364, 58, 190, TWO, { top: 0.4, way: 1.57 });
    s.bar(0, -106, 680, 188, ONE, { top: 0.12, way: 0.3 }); s.bar(0, -106, 600, 116, [0.36, 0.5], { top: 0.16, way: 1.57 }); s.bar(0, -106, 150, 26, PALE2, { top: 1 });
  }, wave(t, 0.9) * 0.014);
});

/* ---------- Visual complexity: a picture that goes from one circle to many shapes and back ---------- */
const frame = alone(560, HIGH, (s, t) => {
  const c = t % 11, many = smooth((c - 3) / 1.8) * (1 - smooth((c - 8.6) / 1.6));
  s.at(0, -372, () => {
    s.bar(0, 0, 720, 720, DEEP, { top: 0.05, way: 0.7 }); s.bar(0, 0, 640, 640, TWO, { top: 0.03, way: 0.7 }); s.bar(0, 0, 570, 570, s.night ? [0.09, 0.2] : [0.01, 0.09], { top: 0.01, way: 0.7, grain: 0.3 });
    s.ball(mix(0, -176, many), mix(0, -176, many), mix(184 + 5 * wave(t, 1.6), 70, many), ONE);
    const k = (i: number) => smooth((many * 1.9 - i * 0.12) / 0.9), at = (i: number, x: number, y: number, draw: () => void) => s.at(x, y, draw, (1 - k(i)) * 1.6 + 0.07 * wave(t, 1.2, i), Math.max(0.01, k(i)), 1 - k(i));
    at(0, 0, -178, () => s.triangle(0, 0, 146, 134, TWO)); at(1, 176, -172, () => s.bar(0, 0, 122, 122, ONE, { top: 0.3 })); at(2, 178, 4, () => s.star(0, 0, 84, 5, 0.45, TWO));
    at(3, -176, -14, () => { for (const i of [-1, 0, 1]) s.line(-56, i * 38, 56, i * 38, 20, DEEP); }); at(4, 0, 4, () => s.ring(0, 0, 68, 0.52, BRIGHT)); at(5, -174, 168, () => s.leaf(0, 0, 92, 152, ONE, { turn: 0.6 }));
    at(6, 2, 180, () => s.ring(0, 34, 78, 0, TWO, { open: PI / 2 })); at(7, 176, 176, () => s.bar(0, 0, 104, 104, BRIGHT2, { top: 0.1, turn: PI / 4 }));
  }, wave(t, 0.8) * 0.012);
});

/* ---------- AI-assisted shopping: a full bag with two antennas ---------- */
const bag = alone(520, HIGH, (s, t) => {
  const sway = wave(t, 1);
  s.at(0, 0, () => {
    for (const i of [-1, 1]) { const a = i * 0.36 + 0.09 * wave(t, 2, i), x = i * 176; s.line(x, -470, x + Math.sin(a) * 210, -470 - Math.cos(a) * 210, 17, s.ink); s.ball(x + Math.sin(a) * 226, -470 - Math.cos(a) * 226, 36, BRIGHT); }
    // a loaf, a carton of milk, greens and an apple
    s.at(-116, -470, () => { s.bar(0, -40, 100, 330, [0.8, 0.58], { top: 1, way: 0.3 }); for (let i = 0; i < 3; i++) s.line(-24, -120 + i * 58, 24, -142 + i * 58, 12, PALE2); }, -0.2 + sway * 0.02);
    s.at(104, -470, () => { s.bar(0, -34, 132, 180, PALE, { top: 0.03, way: 0 }); s.slab(0, -152, 132, 60, 0.55, 0, BRIGHT, { way: 0 }); s.bar(0, -190, 76, 24, BRIGHT, { top: 0.2, way: 0 }); }, 0.1 + sway * 0.015);
    for (const i of [-1, 0, 1]) s.leaf(-8 + i * 34, -556 + Math.abs(i) * 16, 62, 190, ONE, { turn: i * 0.34 + sway * 0.03, way: 1.57 });
    s.ball(2, -478, 62, TWO); s.line(2, -530, 10, -556, 9, DEEP);
    s.slab(0, -220, 408, 440, 1, 0, TWO, { way: 0.4 }); s.slab(204, -220, 46, 440, 0.4, 0, DEEP, { way: 0 }); s.bar(-4, -434, 412, 30, DEEP, { top: 0.1, way: 0 });
    s.slab(-116, -206, 14, 408, 0.4, 0, [0.7, 0.64], { way: 0, dense: 0.6 }); s.slab(100, -206, 14, 408, 0.4, 0, [0.6, 0.55], { way: 0, dense: 0.6 });
  }, sway * 0.028);
});

/* ---------- a paper that has no thing of its own yet: a folded newspaper ---------- */
export const NEW: Picture = alone(0, HIGH, (s, t) => {
  const line = (x: number, y: number, w: number, h = 13) => s.bar(x, y, w, h, [0.42, 0.5], { top: 1, grain: 0.3 });
  s.at(0, -400, () => {
    s.bar(24, 20, 560, 660, [0.7, 0.58], { top: 0.05, way: 0.4 }); s.bar(8, 6, 560, 660, [0.8, 0.68], { top: 0.05, way: 0.4 });
    s.bar(-10, -10, 560, 660, [0.99, 0.88], { top: 0.05, way: 0.9, grain: 0.3 });
    s.bar(-10, -262, 450, 62, DEEP, { top: 0.14, way: 0 }); line(-10, -204, 450, 8);
    s.bar(-118, -88, 234, 184, ONE, { top: 0.05, way: 0.8 }); s.ball(-164, -124, 26, PALE2); s.triangle(-96, -46, 150, 96, TWO); for (let i = 0; i < 6; i++) line(116, -164 + i * 31, i === 5 ? 130 : 196);
    for (let i = 0; i < 7; i++) { line(-128, 44 + i * 34, i === 6 ? 140 : 212); line(114, 44 + i * 34, i === 6 ? 90 : 200); }
  }, -0.1 + wave(t, 0.9) * 0.055);
});

export const THINGS: Record<string, Picture> = {
  "human-ai-delegation": butler,
  "point-vs-range": pointAndRange,
  "consumer-sickness-behavior": tissues,
  "precise-predictions": crystal,
  "cognitive-traps": taker,
  "concealing-prices": prices,
  "space-commons": planet,
  "simple-eco-friendly": packages,
  "disease-cues": virus,
  "marketing-by-design": palette,
  "serendipity": clover,
  "constructive-choice": signpost,
  "ad-skepticism": megaphone,
  "strategic-personalities": knight,
  "data-quality": lens,
  "vertical-tacit-collusion": register,
  "complexity-visual-design": frame,
  "ai-assisted-shopping": bag,
};
