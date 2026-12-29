/* The letters of Overprint. Every letter is one ink and is laid from fat tubes; a tube is a line of 13 points that a broad pen follows, so any stroke can
   bend into any other one. A letter stands in a box of any size: the pen gets broader and narrower with the box, so a squeezed word stays a word. */

export type Ink = "R" | "O" | "G" | "B" | "P" | "V" | "D" | "Y";
export const POINTS = 13;
/** What a tube is made of: 13 points, the pen's width for a stroke that stands and for one that lies, what the pen has at the two ends (1 is all),
    the two ends (below 0 bitten, above 0 round), and how much of it is there. */
export const SX = POINTS * 2, SY = SX + 1, A = SX + 2, B = SX + 3, CA = SX + 4, CB = SX + 5, SEEN = SX + 6, NUMBERS = SX + 7;

export type Tube = { key: string; ink: Ink; /** the strokes of one letter are one form */ set: string; v: number[]; /** goes with the page when it is scrolled */ page?: boolean; /** cut to the strip of the phone */ strip?: boolean; /** where it comes from when it is new */ from?: number[] };
export type Lens = { at: number; much: number } | null;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const chance = (a: number, b = 0) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

/* ---------- strokes, in a box from 0 to 1: u from the left stem to the right one, v from the top to the foot ---------- */
type Stroke = { p: number[]; a: number; b: number; ca: number; cb: number; /** stands on the edge of the letter, not on the middle of its bar */ stem: boolean; other: boolean; thin: number; /** its last point is the right edge of the letter */ edge?: boolean };
const BITE = -0.42, ROUND = 0.3, HID = 0;

/** 13 points at equal distances on a line of bends: a start, then for each bend its two handles and its end. */
function along(start: number[], bends: number[][]): number[] {
  const fine: [number, number, number][] = [];
  let [x0, y0] = start, long = 0, px = x0, py = y0;
  for (const [x1, y1, x2, y2, x3, y3] of bends) {
    for (let i = fine.length ? 1 : 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t, x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
      long += Math.hypot(x - px, y - py);
      fine.push([x, y, long]);
      px = x; py = y;
    }
    x0 = x3; y0 = y3;
  }
  const out: number[] = [];
  for (let i = 0, j = 0; i < POINTS; i++) {
    const at = (long * i) / (POINTS - 1);
    while (j < fine.length - 2 && fine[j + 1][2] < at) j++;
    const [ax, ay, al] = fine[j], [bx, by, bl] = fine[j + 1], k = bl > al ? clamp((at - al) / (bl - al)) : 0;
    out.push(lerp(ax, bx, k), lerp(ay, by, k));
  }
  return out;
}
const line = (u: number, v: number, U: number, V: number) => { const out: number[] = []; for (let i = 0; i < POINTS; i++) out.push(lerp(u, U, i / (POINTS - 1)), lerp(v, V, i / (POINTS - 1))); return out; };
const S = (u: number, v: number, U: number, V: number, a = 1, b = a): Stroke => ({ p: line(u, v, U, V), a, b, ca: BITE, cb: BITE, stem: true, other: false, thin: 1 });
/** the ends of a standing stroke that lie under another stroke are cut flush */
const under = (s: Stroke, top: boolean, foot: boolean): Stroke => ({ ...s, ca: top ? HID : s.ca, cb: foot ? HID : s.cb });
const H = (v: number, u = 0, U = 1.12, a = 1): Stroke => ({ p: line(u, v, U, v), a, b: a, ca: u <= 0.05 && u >= -0.05 ? HID : BITE, cb: BITE, stem: false, other: false, thin: 1 });
const C = (ca: number, cb: number, start: number[], ...bends: number[][]): Stroke => ({ p: along(start, bends), a: 1, b: 1, ca, cb, stem: false, other: false, thin: 1 });
/** A second ink, only for a stroke without which the letter is still the same letter: the bar of the A, the slope of the N. Without the bar an H is two lines, without its leg an R is a P. */
const second = (s: Stroke): Stroke => ({ ...s, other: true });
const pen = (thin: number, ...s: Stroke[]) => s.map((o) => ({ ...o, thin }));

/* it ends exactly where it begins: press.ts draws such a tube as one closed line, without a seam */
const ROUND_O = [[-0.03, 0.83, 0.17, 1, 0.5, 1], [0.83, 1, 1.03, 0.83, 1.03, 0.5], [1.03, 0.17, 0.83, 0, 0.5, 0], [0.17, 0, -0.03, 0.17, -0.03, 0.5]];
const ABC: Record<string, Stroke[]> = {
  A: [S(0.44, 0, -0.08, 1, 0.86, 1.06), S(0.56, 0, 1.08, 1, 0.86, 1.06), second({ ...H(0.7, 0.1, 0.9, 0.95), ca: HID, cb: HID })],
  B: [under(S(0, 0, 0, 1), true, true), C(HID, HID, [0, 0], [0.2, 0, 0.42, 0, 0.5, 0], [0.8, 0, 0.94, 0.1, 0.94, 0.25], [0.94, 0.4, 0.8, 0.49, 0.5, 0.49], [0.4, 0.49, 0.2, 0.49, 0, 0.49]), C(HID, HID, [0, 0.49], [0.2, 0.49, 0.44, 0.49, 0.55, 0.49], [0.88, 0.49, 1.04, 0.6, 1.04, 0.75], [1.04, 0.92, 0.88, 1, 0.55, 1], [0.4, 1, 0.2, 1, 0, 1])],
  C: [C(BITE, BITE, [1.02, 0.31], [1.02, 0.12, 0.84, 0, 0.52, 0], [0.18, 0, -0.03, 0.17, -0.03, 0.5], [-0.03, 0.83, 0.18, 1, 0.52, 1], [0.84, 1, 1.02, 0.88, 1.02, 0.69])],
  D: [under(S(0, 0, 0, 1), true, true), C(HID, HID, [0, 0], [0.15, 0, 0.28, 0, 0.36, 0], [0.82, 0, 1.03, 0.17, 1.03, 0.5], [1.03, 0.83, 0.82, 1, 0.36, 1], [0.28, 1, 0.15, 1, 0, 1])],
  E: [under(S(0, 0, 0, 1), true, true), H(0), H(0.5, 0, 0.94), H(1)],
  F: [under(S(0, 0, 0, 1), true, false), H(0), H(0.48, 0, 0.94)],
  G: [C(BITE, HID, [1.02, 0.3], [1.02, 0.12, 0.84, 0, 0.52, 0], [0.18, 0, -0.03, 0.17, -0.03, 0.5], [-0.03, 0.83, 0.18, 1, 0.5, 1], [0.82, 1, 1, 0.9, 1, 0.74], [1, 0.68, 1, 0.62, 1, 0.56]), { ...H(0.56, 0.5, 1), ca: BITE, cb: HID, edge: true }],
  H: [S(0, 0, 0, 1), S(1, 0, 1, 1), { ...H(0.5, 0.02, 0.98), ca: HID, cb: HID }],
  I: [S(0.5, 0, 0.5, 1)],
  J: [C(BITE, BITE, [0.94, 0], [0.94, 0.2, 0.94, 0.45, 0.94, 0.62], [0.94, 0.88, 0.76, 1, 0.48, 1], [0.18, 1, 0, 0.9, 0, 0.68])],
  K: [S(0, 0, 0, 1), S(1.04, 0, 0.14, 0.58, 1, 0.84), S(0.3, 0.42, 1.08, 1, 0.84, 1)],
  L: [under(S(0, 0, 0, 1), false, true), H(1)],
  M: pen(0.74, S(0, 0, -0.03, 1), S(1, 0, 1.03, 1), S(0.06, 0, 0.5, 0.78, 0.9, 0.76), S(0.94, 0, 0.5, 0.78, 0.9, 0.76)),
  N: [S(0, 0, 0, 1), S(1, 0, 1, 1), second(S(0.02, 0, 0.98, 1, 0.92))],
  O: [C(HID, HID, [-0.03, 0.5], ...ROUND_O)],
  P: [under(S(0, 0, 0, 1), true, false), C(HID, HID, [0, 0], [0.2, 0, 0.4, 0, 0.48, 0], [0.86, 0, 1.03, 0.11, 1.03, 0.29], [1.03, 0.47, 0.86, 0.58, 0.48, 0.58], [0.4, 0.58, 0.2, 0.58, 0, 0.58])],
  Q: [C(HID, HID, [-0.03, 0.5], ...ROUND_O), second(S(0.5, 0.64, 1.14, 1.05, 0.84))],
  R: [under(S(0, 0, 0, 1), true, false), C(HID, HID, [0, 0], [0.2, 0, 0.4, 0, 0.48, 0], [0.86, 0, 1.01, 0.1, 1.01, 0.27], [1.01, 0.44, 0.86, 0.54, 0.48, 0.54], [0.4, 0.54, 0.2, 0.54, 0, 0.54]), under(S(0.4, 0.46, 1.08, 1, 0.9, 1.04), true, false)],
  S: [C(BITE, BITE, [1, 0.29], [1, 0.1, 0.8, 0, 0.5, 0], [0.17, 0, 0, 0.11, 0, 0.26], [0, 0.43, 0.2, 0.46, 0.5, 0.5], [0.8, 0.54, 1.02, 0.58, 1.02, 0.75], [1.02, 0.9, 0.82, 1, 0.5, 1], [0.18, 1, -0.02, 0.9, -0.02, 0.71])],
  T: [under(S(0.5, 0.02, 0.5, 1), true, false), { ...H(0, -0.2, 1.2), ca: BITE }],
  U: [C(BITE, BITE, [0, -0.12], [0, 0.2, 0, 0.45, 0, 0.6], [0, 0.88, 0.18, 1, 0.5, 1], [0.82, 1, 1, 0.88, 1, 0.6], [1, 0.45, 1, 0.2, 1, -0.12])],
  V: [S(-0.08, 0, 0.45, 1, 1.06, 0.86), S(1.08, 0, 0.55, 1, 1.06, 0.86)],
  W: pen(0.74, S(-0.05, 0, 0.24, 1, 1, 0.8), S(0.5, 0.12, 0.26, 1, 0.76, 0.8), S(0.5, 0.12, 0.74, 1, 0.76, 0.8), S(1.05, 0, 0.76, 1, 1, 0.8)),
  X: [S(0, 0, 1, 1), second(S(1, 0, 0, 1))],
  Y: [S(-0.05, 0, 0.5, 0.6, 1, 0.92), S(1.05, 0, 0.5, 0.6, 1, 0.92), under(S(0.5, 0.5, 0.5, 1), true, false)],
  Z: [{ ...H(0, -0.06, 1.06), ca: BITE }, H(1, -0.02, 1.06), S(0.98, 0.04, 0.02, 0.96, 0.9)],
};
const WIDE: Record<string, number> = { I: 0.52, M: 1.42, W: 1.46, ".": 0.46, " ": 0.66, N: 1.08, O: 1.1, Q: 1.12, C: 1.02, G: 1.1, E: 0.92, F: 0.88, L: 0.86, S: 1.02, J: 0.86, T: 0.98 };
const INKS: Ink[] = ["R", "O", "B", "G", "P", "Y"];
const BAR: Partial<Record<Ink, Ink>> = { R: "B", O: "V", B: "P", G: "O", P: "D", Y: "R" }, LEG: Partial<Record<Ink, Ink>> = { R: "P", O: "R", B: "P", G: "Y", P: "O", Y: "O" };
/** for a filled bar behind black words */
export const LIGHT: Ink[] = ["O", "P", "Y", "G"];

/** One word in a box, laid by hand: each letter leans its own way and lies on its neighbor. `sway` is what the hand that scrolls does to them. */
export function word(out: Tube[], name: string, text: string, x: number, y: number, W: number, high: number, seed: number, time: number, o: { lens?: Lens; page?: boolean; strip?: boolean; sway?: number } = {}) {
  const all = [...text.toUpperCase()].filter((c) => ABC[c] || c === "." || c === " "), n = all.length;
  let sum = 0;
  const share = all.map((c, i) => { const s = (WIDE[c] ?? 1) * (o.lens ? 1 + o.lens.much * Math.exp(-(((i + 0.5) / n - o.lens.at) ** 2) * n * n * 0.42) : 1); sum += s; return s; });
  let at = x;
  all.forEach((c, i) => {
    const room = (W / sum) * share[i], lw = room * (c === "I" || c === "." ? 1.14 : n < 3 ? 1.08 : 1.25), slim = c === "I" || c === ".";
    // a word that is squeezed flat fills with ink and ends as a row of stripes
    const flat = clamp((0.4 - high / room) / 0.22), s = lerp(Math.min(lw * (slim ? 0.86 : 0.41), high * 0.62), lw * (slim ? 0.86 : 0.45), flat), b = lerp(Math.min(s * 0.92, high * 0.245), high * 0.5, flat);
    // a high narrow letter leans less than a low broad one, so that it stays in its place; one breath of the lean takes 9 s
    const most = clamp((0.42 * room) / high, 0.014, 0.16), lean = (chance(i, seed + 3) - 0.5) * 2 * most + Math.sin(time * 0.7 + i * 1.7 + seed) * most * 0.22 + clamp(o.sway ?? 0, -1, 1) * most;
    // the first and the last letter stay in the window, however they lean
    const co = Math.cos(lean), si = Math.sin(lean), tall = high * (0.98 + 0.1 * chance(i, seed + 5)), half = lw * 0.54 * co + (tall / 2) * Math.abs(si), free = W * 0.026;
    const cx = Math.max(x - free + half, Math.min(x + W + free - half, at + room / 2)), cy = y + high / 2 + (chance(i, seed + 8) - 0.5) * high * 0.07 + Math.sin(time * 0.53 + i * 2.1 + seed) * high * 0.008, ink = INKS[(i * 5 + seed * 2) % 6];
    at += room;
    if (c === " ") return;
    if (c === ".") {
      const r = Math.min(s * 0.54, high * 0.2), v: number[] = [];
      for (let k = 0; k < POINTS; k++) v.push(cx + (k / (POINTS - 1) - 0.5) * 2, y + high - r);
      v.push(r * 2, r * 2, 1, 1, 1, 1, 1);
      out.push({ key: `${name}/${i}/0`, ink, set: `${name}/${i}`, v, page: o.page, strip: o.strip });
      return;
    }
    ABC[c].forEach((q, j) => {
      const key = `${name}/${i}/${j}`, v: number[] = [], sw = s * q.thin;
      for (let k = 0; k < SX; k += 2) {
        const X = sw / 2 + q.p[k] * (lw - sw) - lw / 2 + (q.edge ? (sw / 2) * (k / (SX - 2)) : 0), Y = (q.stem ? q.p[k + 1] * tall : b / 2 + q.p[k + 1] * (tall - b)) - tall / 2;
        v.push(cx + X * co - Y * si, cy + X * si + Y * co);
      }
      // one of the two ends of a standing stroke may be round, as a roll seen from the other side
      const flip = q.stem ? chance(i + j * 3, seed) : 0;
      v.push(sw, b, q.a, q.b, q.ca < 0 && q.stem && flip > 0.72 ? ROUND : q.ca, q.cb < 0 && q.stem && flip < 0.28 ? ROUND : q.cb, 1);
      out.push({ key, ink: q.other ? (q.stem ? LEG : BAR)[ink] ?? ink : ink, set: q.other ? key : `${name}/${i}`, v, page: o.page, strip: o.strip });
    });
  });
}

/** One straight tube between two points. */
export function tube(key: string, ink: Ink, x0: number, y0: number, x1: number, y1: number, broad: number, o: { ca?: number; cb?: number; a?: number; b?: number } & Partial<Tube> = {}): Tube {
  const { ca = BITE, cb = BITE, a = 1, b = 1, ...rest } = o;
  return { key, ink, set: key, v: [...line(x0, y0, x1, y1), broad, broad, a, b, ca, cb, 1], ...rest };
}
/** A bent tube: a start and its bends, as in the letters, but in points of the window. */
export function bend(key: string, ink: Ink, start: number[], bends: number[][], stands: number, lies: number, o: { ca?: number; cb?: number } & Partial<Tube> = {}): Tube {
  const { ca = BITE, cb = BITE, ...rest } = o;
  return { key, ink, set: key, v: [...along(start, bends), stands, lies, 1, 1, ca, cb, 1], ...rest };
}
