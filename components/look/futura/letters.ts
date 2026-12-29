/* The giant letters. Each is built from the same few strokes: a ring, a stem that touches the ring at some angle, a bar, and a second arc.
   A page is one pose of these strokes, so every letter turns into every other one without a cut. The proportions are Jost's own: at weight 400
   the x-height is 460 units, the bowl 480 high, the stem 80 wide, the ascender 780, the descender 220. Everything here is pure: a pose is a
   function of the place, the window and the second. */
import type { Page } from "../types";
import { numberForm, type Digit } from "./number";

export type Rgb = [number, number, number];
export type Inks = { paper: Rgb; ink: Rgb; strong: Rgb; ghost: Rgb };

/** An arc or, when it is closed, an o. Angles in radians, 0 at three o'clock, clockwise. */
export type Ring = { x: number; y: number; r: number; w: number; from: number; to: number; c: Rgb };
/** A straight stroke that touches the circle of radius d around x, y at the angle phi. It is whole from `a` to `b` and runs on as five thin
    parallel lines to `a2` and `b2`; the lengths are measured from the point of touch, positive a quarter turn clockwise from phi. `cut` is the slope of its two ends. */
export type Stem = { x: number; y: number; d: number; phi: number; a: number; b: number; a2: number; b2: number; w: number; cut: number; c: Rgb };
export type Pose = {
  ring: Ring;
  stem: Stem;
  bar: Stem;
  arc: Ring;
  /** the full stop of the exclamation mark */
  dot: Ring;
  /** the small type that walks along the ring: its strength, and the ink it is set in */
  walk: { on: number; c: Rgb };
  /** the rows of titles: how far from the ring they begin, their strength, and their side: 1 beyond the stem, -1 on the side of the ring */
  rows: { gap: number; on: number; side: number };
  photo: { on: number };
  /** the round window in the counter, in which the letter of the paper is seen */
  port: { on: number };
  /** what belongs to one page alone: the students' words, the line of the CV, the number */
  more: { on: number };
};

export type Place = { x: number; y: number; r: number };
/** `wide` goes from 0 to 1 when a paper opens: the p grows until its counter is the stage. */
type Scene = { at: Place; w: number; h: number; t: number; turn: number; wide: number; levels: number[]; inks: Inks };

const TAU = Math.PI * 2;
const BLACK: Rgb = [17, 17, 17]; // on the strong color, by day and by night
const wave = (t: number, seconds: number, shift = 0) => Math.sin(((t / seconds) + shift) * TAU);

/** The narrow layout: the letter above, the words in the whole breadth. */
export const phone = (w: number) => w <= 1000;
/** How large its parts are: on an upright tablet more than on a phone, and in a low narrow window (a phone held sideways) by the height. look.css has the same numbers (--fu-u). */
export const unit = (w: number) => {
  const high = typeof document === "undefined" ? 1000 : document.documentElement.clientHeight;
  return w <= 1000 && high <= 520 ? high * 0.002 : w > 760 && w <= 1000 ? Math.min(2, w * 0.0022) : 1;
};
/** Where the column of the letters ends on a computer; the page's words begin 34 px further. */
export const edgeOf = (w: number) => Math.max(w * 0.38, 420) - 34;
/** The p with its ring open. */
export const openP = (w: number, h: number): Place => ({ x: edgeOf(w) / 2, y: 64 + (h - 64) / 2, r: Math.min(edgeOf(w) / 2 - 10, (h - 64) / 2 - 22) });

/** The pose of a page. `at` is the hole that the page's own layout leaves for the ring; `turn` goes from 0 to 1 when the type leans over. */
export function pose(page: Page, s: Scene): Pose {
  const { at, w, h, t, turn, wide, inks } = s;
  const { ink, strong, paper } = inks;
  const far = Math.hypot(w, h) * 1.2;
  const small = phone(w);
  const breath = 1 + 0.09 * wave(t, 11);
  const x = at.x, y = at.y;
  const nothing = { a: 0, b: 0, a2: 0, b2: 0, cut: 0 };

  if (page === "home") {
    // the a of Affonso: his photo is in the counter, and the stem leans
    const r = at.r, bold = r * 0.42 * breath;
    const phi = (Math.PI / 4) * turn;
    return {
      ring: { x, y, r: r + bold / 2, w: bold, from: 0, to: TAU, c: strong },
      stem: { x, y, d: r + bold / 2, phi, a: -r - bold, b: r + bold, a2: -far, b2: far, w: bold, cut: 0, c: strong },
      bar: { x, y, d: 0, phi: Math.PI / 2, ...nothing, w: bold, c: ink },
      arc: { x, y, r: r * 0.5, w: 0, from: 0, to: 0, c: ink },
      dot: { x, y: y + r, r: 1, w: 0, from: 0, to: TAU, c: strong },
      walk: { on: 1, c: BLACK },
      rows: { gap: r + bold * 1.22, on: 1, side: 1 },
      photo: { on: 1 },
      port: { on: 0 },
      more: { on: 0 },
    };
  }
  if (page === "publications") {
    // the p: the same ring, with the stem gone round to its other side and down the whole page
    const o = openP(w, h), m = (p: number, q: number) => p + (q - p) * wide;
    const bold = m(at.r * (small ? 0.34 : 0.62) * (small ? 1 : breath), o.r * 0.15), r = m(at.r, o.r - o.r * 0.15), x = m(at.x, o.x), y = m(at.y, o.y);
    const phi = Math.PI + (small ? 0 : (Math.PI / 4) * turn);
    return {
      ring: { x, y, r: r + bold / 2, w: bold, from: 0, to: TAU, c: ink },
      stem: { x, y, d: r + bold / 2, phi, a: small ? -r * 1.6 : -far * 0.98, b: r + bold, a2: -far - Math.max(0, -y), b2: r + bold, w: bold, cut: 0, c: ink },
      bar: { x, y, d: 0, phi: Math.PI / 2, ...nothing, w: bold, c: strong },
      arc: { x, y, r: r * 0.5, w: 0, from: 0, to: 0, c: ink },
      dot: { x, y: y + r, r: 1, w: 0, from: 0, to: TAU, c: strong },
      walk: { on: 1, c: paper },
      rows: { gap: m(r * 0.94, r * 1.5), on: 1, side: -1 },
      photo: { on: 0 },
      port: { on: 1 },
      more: { on: 0 },
    };
  }
  if (page === "teaching") {
    // one sign: a question mark that becomes an exclamation mark. Its hook unrolls into the stem, and the dot stays
    const { u, ground, mid } = talkForm(at, w, h), { m, k } = talk(t), cos = Math.cos(m.lean), sin = Math.sin(m.lean);
    // a place over the foot of the sign, after its lean and its jump
    const over = (py: number, dy: number): [number, number] => [mid + m.dx * u + py * u * sin, ground - dy * u - py * u * cos];
    const W = 0.13 * u, low = 0.225 - m.crouch, rolled = 1 - ease(k / 0.8), tall = ease((k - 0.2) / 0.8);
    const [bx, by] = over(low + 0.12 + 0.2925 - m.crouch * 0.5, m.dy), [sx, sy] = over(low, m.dy), [dx, dy] = over(0.085, m.dot), up = (0.185 + m.crouch * 0.5 + (0.59 - m.crouch * 1.5 + m.grow) * tall) * u;
    const c = ink.map((v, i) => v + (strong[i] - v) * k) as Rgb, end = Math.PI / 2 + m.lean;
    return {
      ring: { x: bx, y: by, r: 0.2925 * u, w: W * Math.min(1, rolled * 9), from: end - (Math.PI / 2 + 3.42) * rolled, to: end, c },
      stem: { x: sx, y: sy, d: 0, phi: Math.PI + m.lean, a: 0, b: up, a2: 0, b2: up, w: W + 0.025 * u * tall, cut: 0, c },
      bar: { x: sx, y: sy, d: 0, phi: Math.PI + m.lean, ...nothing, w: 0, c },
      arc: { x: dx, y: dy, r: 0.0425 * u, w: 0, from: 0, to: TAU, c },
      dot: { x: dx, y: dy, r: 0.0425 * u, w: 0.085 * u, from: 0, to: TAU, c },
      walk: { on: 0, c: paper },
      rows: { gap: u, on: 0, side: 1 },
      photo: { on: 0 },
      port: { on: 0 },
      more: { on: 1 },
    };
  }
  if (page === "cv") {
    // c and v: the ring opens, the stem and the bar lean together, and one line of type runs through both
    const f = cvForm(at, w, h), slope = Math.tan(f.lean), d = -f.W * HALF;
    return {
      ring: { x: f.cx, y: f.cy, r: f.R, w: f.W, from: f.open, to: TAU - f.open, c: ink },
      stem: { x: f.vx, y: f.foot, d, phi: Math.PI + f.lean, a: 0, b: f.arm, a2: 0, b2: f.arm, w: f.W, cut: -slope, c: strong },
      bar: { x: f.vx, y: f.foot, d, phi: -f.lean, a: -f.arm, b: 0, a2: -f.arm, b2: 0, w: f.W, cut: slope, c: strong },
      arc: { x: f.cx, y: f.cy, r: f.R * 0.5, w: 0, from: 0, to: 0, c: ink },
      dot: { x: f.vx, y: f.foot, r: 1, w: 0, from: 0, to: TAU, c: strong },
      walk: { on: 0, c: paper },
      rows: { gap: f.R, on: 0, side: 1 },
      photo: { on: 0 },
      port: { on: 0 },
      more: { on: 1 },
    };
  }
  // contact: his telephone number; the ring is its 0, and the two strokes go into the first and the last 1
  const { digits } = numberForm(at.x, at.y, at.r * 2), o = digits[1], one = digits[6], two = digits[9], v = s.levels[1] ?? 0;
  const thick = o.h * (0.2 + 0.09 * v);
  const into = (d: Digit): Stem => ({ x: d.x, y: d.y, d: 0, phi: Math.PI, a: -d.h / 2, b: d.h / 2, a2: -d.h / 2, b2: d.h / 2, w: 0, cut: 0, c: ink });
  return {
    ring: { x: o.x, y: o.y, r: o.h / 2 - thick / 2, w: thick, from: 0, to: TAU, c: ink.map((c, i) => c + (strong[i] - c) * Math.min(1, v * 1.2)) as Rgb },
    stem: into(one), bar: into(two),
    arc: { x: o.x, y: o.y, r: o.h, w: 0, from: 0, to: TAU, c: ink },
    dot: { x: two.x, y: two.y, r: 1, w: 0, from: 0, to: TAU, c: strong },
    walk: { on: 0, c: paper },
    rows: { gap: o.h, on: 0, side: 1 },
    photo: { on: 0 },
    port: { on: 0 },
    more: { on: 1 },
  };
}

/* ---------- Teaching: the sign ---------- */
type Move = { dx: number; dy: number; dot: number; lean: number; crouch: number; grow: number };
export const TALK = 10; // seconds from one question to the next
export const ANSWERS = 3.5; // the second in which the ! stands and the words around it change
const hop = (t: number, from: number, long: number) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k); };
/** goes up from `from`, stays, and comes back; both ways swing over their end a little */
const hold = (t: number, from: number, to: number) => {
  const s = (k: number) => { const c = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.7 * c * c * c + 1.7 * c * c; };
  return s((t - from) / 0.5) - s((t - to) / 0.6);
};
/** The ? jumps, leans over and thinks; then it crouches and shoots up into the !, which lands, jumps once more and rolls up into the next ?. `k` is 0 for the ?
    and 1 for the !. In heights of the sign. */
function talk(time: number): { m: Move; k: number } {
  const t = time % TALK, dip = (at: number, deep: number, long = 0.3) => deep * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - at) / long)));
  return {
    k: ease((t - 2.95) / 0.6) - ease((t - 9.15) / 0.75),
    m: {
      dx: 0, dy: 0.12 * hop(t, 0.7, 0.42) + 0.17 * hop(t, 3, 0.5) + 0.1 * hop(t, 6.4, 0.42), dot: 0.09 * hop(t, 0.8, 0.44) + 0.11 * hop(t, 3.1, 0.46) + 0.07 * hop(t, 6.5, 0.44),
      lean: 0.17 * hold(t, 0.95, 2.6) - 0.06 * hold(t, 3.7, 8.4) + 0.012 * Math.sin(time * 1.3), crouch: dip(0.42, 0.055) + dip(1.12, 0.045, 0.2) + dip(2.66, 0.075, 0.34) + dip(ANSWERS, 0.085, 0.26) + dip(6.12, 0.05, 0.28) + dip(9.6, 0.04, 0.3),
      grow: 0.05 * hold(t, 3, 3.4),
    },
  };
}
function talkForm(at: Place, w: number, h: number) {
  const small = phone(w), wide = small ? w - 60 * unit(w) : edgeOf(w) - 48, tall = small ? 206 * unit(w) : h - 64;
  const u = Math.min(tall * (small ? 0.84 : 0.76), wide / 0.86), mid = small ? w - 82 * unit(w) : edgeOf(w) / 2 /* on a phone at the right side: from the left one reads two thirds of each row without a break */, y = small ? at.y + 8 * unit(w) : 64 + tall / 2;
  return { u, ground: y + u / 2, mid };
}

/* ---------- CV: the c and the v ---------- */
/** how far from the middle of its foot each arm of the v stands, in breadths of the stroke */
export const HALF = 0.24;
export type CvForm = { cx: number; cy: number; R: number; W: number; open: number; lean: number; vx: number; foot: number; arm: number };
export function cvForm(at: Place, w: number, h: number): CvForm {
  const small = phone(w), z = unit(w), E = small ? 210 * z : edgeOf(w), H = small ? 206 * z : h - 64;
  const R = small ? 56 * z : Math.min(E * 0.265, H * 0.17), W = R * 0.52, open = 0.74, lean = small ? 0.255 : 0.215;
  if (small) { // side by side: the left arm of the v begins beside the open end of the c
    const cx = 18 * z + R + W / 2, cy = at.y - 23 * z, arm = 158 * z;
    return { cx, cy, R, W, open, lean, arm, vx: cx + R * Math.cos(open) + W * (0.95 + HALF) + Math.sin(lean) * arm, foot: cy - R * 0.62 + Math.cos(lean) * arm };
  }
  // in the high column the c stands above and the v below, to its right
  const wide = Math.min(E - 28, H * 0.62), left = (E - wide) / 2, cx = left + R + W / 2, cy = 64 + H * 0.045 + R + W / 2, foot = 64 + H * 0.955, top = cy + R + W * 0.62, arm = (foot - top) / Math.cos(lean);
  return { cx, cy, R, W, open, lean, arm, vx: left + wide - Math.sin(lean) * arm - W * (0.56 + HALF), foot };
}

/** Where every letter begins when the theme arrives: hairlines of no length. */
export function unbuilt(p: Pose): Pose {
  const mid = (p.ring.from + p.ring.to) / 2;
  const cut = (s: Stem): Stem => ({ ...s, a: 0, b: 0, a2: 0, b2: 0, w: 1 });
  return {
    ...p,
    ring: { ...p.ring, from: mid, to: mid, w: 2 },
    stem: cut(p.stem),
    bar: cut(p.bar),
    arc: { ...p.arc, w: 0 },
    dot: { ...p.dot, w: 0 },
    walk: { ...p.walk, on: 0 },
    rows: { ...p.rows, on: 0 },
    photo: { on: 0 },
    port: { on: 0 },
    more: { on: 0 },
  };
}

/** A letter on its way: its strokes are pulled in to the letter itself, and the rows and the photo are gone, so nothing crosses the page's text. */
export function gathered(p: Pose): Pose {
  const pull = (s: Stem): Stem => {
    const lim = p.ring.r + p.ring.w / 2, a = Math.max(s.a, -lim), b = Math.min(s.b, lim);
    return { ...s, a, b, a2: a, b2: b };
  };
  return { ...p, stem: pull(p.stem), bar: pull(p.bar), rows: { ...p.rows, on: 0 }, photo: { on: 0 }, port: { on: 0 }, more: { on: 0 }, walk: { ...p.walk, on: 0 } };
}

/** The whole letter with the middle of its ring in another place, and `s` times as large. */
export const moved = (p: Pose, x: number, y: number, s = 1): Pose => {
  const go = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: x + (o.x - p.ring.x) * s, y: y + (o.y - p.ring.y) * s });
  const ring = (o: Ring): Ring => ({ ...go(o), r: o.r * s, w: o.w * s }), stem = (o: Stem): Stem => ({ ...go(o), d: o.d * s, a: o.a * s, b: o.b * s, a2: o.a2 * s, b2: o.b2 * s, w: o.w * s });
  return { ...p, ring: ring(p.ring), stem: stem(p.stem), bar: stem(p.bar), arc: ring(p.arc), dot: ring(p.dot) };
};

type Leaf = number | Rgb;
const mixPart = <T extends Record<string, Leaf>>(a: T, b: T, k: number): T => {
  const out: Record<string, Leaf> = {};
  for (const key in b) {
    const p = a[key] as Leaf, q = b[key] as Leaf;
    out[key] = typeof q === "number" ? (p as number) + (q - (p as number)) * k : (q.map((v, i) => (p as Rgb)[i] + (v - (p as Rgb)[i]) * k) as Rgb);
  }
  return out as T;
};

export const ease = (k: number) => {
  const c = Math.max(0, Math.min(1, k));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const part = (k: number, from: number, to: number) => ease((k - from) / (to - from));

/** From the old page's letter, already gathered, to the next page's: it travels as a letter, and only then the strokes run out and the rows come. */
export function travel(a: Pose, b: Pose, k: number): Pose {
  if (k >= 1) return b;
  const way = part(k, 0, 0.62), out = part(k, 0.56, 1), late = part(k, 0.66, 1);
  const g = gathered(b);
  const stroke = (from: Stem, mid: Stem, to: Stem): Stem => mixPart(mixPart(from, mid, way), to, out);
  return {
    ring: mixPart(a.ring, b.ring, way),
    stem: stroke(a.stem, g.stem, b.stem),
    bar: stroke(a.bar, g.bar, b.bar),
    arc: mixPart(a.arc, b.arc, part(k, 0.08, 0.66)),
    dot: mixPart(a.dot, b.dot, part(k, 0.14, 0.7)),
    more: { on: b.more.on * late },
    walk: { ...b.walk, on: b.walk.on * late },
    rows: { ...b.rows, on: b.rows.on * late },
    photo: { on: b.photo.on * part(k, 0.45, 0.8) },
    port: { on: b.port.on * part(k, 0.4, 0.8) },
  };
}

/** Between two poses the parts go one after another: first the ring, then the stem, then the bar. */
export function between(a: Pose, b: Pose, k: number): Pose {
  if (k >= 1) return b;
  const ring = part(k, 0, 0.78), stem = part(k, 0.08, 0.92), bar = part(k, 0.18, 1), late = part(k, 0.5, 1), early = part(k, 0, 0.4);
  return {
    ring: mixPart(a.ring, b.ring, ring),
    stem: mixPart(a.stem, b.stem, stem),
    bar: mixPart(a.bar, b.bar, bar),
    arc: mixPart(a.arc, b.arc, bar),
    dot: mixPart(a.dot, b.dot, bar),
    more: mixPart(a.more, b.more, b.more.on > a.more.on ? late : early),
    walk: mixPart(a.walk, b.walk, b.walk.on > a.walk.on ? late : early),
    rows: mixPart(a.rows, b.rows, b.rows.on > a.rows.on ? late : early),
    photo: mixPart(a.photo, b.photo, b.photo.on > a.photo.on ? late : early),
    port: mixPart(a.port, b.port, b.port.on > a.port.on ? late : early),
  };
}
