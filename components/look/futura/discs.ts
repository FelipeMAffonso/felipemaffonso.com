/* The disc of each paper: one strong sign, or one word set large, composed like a poster. It says the title at once and only idles or takes turns with its
   other form; it has no beginning and no end. The ring on the stage (Ground) and the tile in the list (Paper) draw the same marks.
   A new paper needs nothing: its disc has the first letter of its title until it gets a line here.

   Lengths are in hundredths of the disc's radius, from its middle, y down. */
import { inkOf, known } from "./ink";
import { FACE } from "./signs";
import { paperOf } from "./words";

export type Tone = "ink" | "paper" | "strong";
/** A letter by the middle of its ink, or a shape. `s` is the size of the letter in hundredths, or the scale of the shape. */
export type Mark = { t?: string; d?: string; x: number; y: number; s: number; w: number; r: number; c: Tone };
type How = { x?: number; y?: number; w?: number; r?: number; c?: Tone };
export type Disc = { on: Tone; at: (t: number) => Mark[] };

const wave = (t: number, seconds: number, shift = 0) => Math.sin((t / seconds + shift) * Math.PI * 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 for five seconds, 1 for five seconds, with one second of a soft way between them. */
const turns = (t: number) => {
  const p = (((t % 10) + 10) % 10), k = p < 5 ? p - 4 : 1 - (p - 9), c = Math.max(0, Math.min(1, k));
  return p < 4 ? 0 : p >= 5 && p < 9 ? 1 : c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2;
};
/** One letter whose ink is `h` high. */
const sign = (t: string, h: number, { x = 0, y = 0, w = 900, r = 0, c = "ink" }: How = {}): Mark => { const [, , b, u] = inkOf(t, w); return { t, x, y, s: h / (u - b), w, r, c }; };
const shape = (d: string, { x = 0, y = 0, r = 0, c = "ink" }: How = {}, s = 1): Mark => ({ d, x, y, s, w: 0, r, c });
/** A word whose ink is `b` broad: each letter by its ink, with the same air between two. `y` is the middle of its capitals. */
const word = (text: string, b: number, { x = 0, y = 0, w = 900, c = "ink" }: How = {}, tone?: (i: number) => Partial<Pick<Mark, "c" | "w">>): Mark[] => {
  const letters = [...text].map((t, i) => { const own = { c, w, ...tone?.(i) }; return { t, own, ink: inkOf(t, own.w) }; }), air = 0.055;
  const s = b / (letters.reduce((a, { ink: [l, r] }) => a + r - l, 0) + air * (letters.length - 1));
  let left = x - b / 2;
  return letters.map(({ t, own, ink: [l, r, low, top] }) => {
    const broad = (r - l) * s, m: Mark = { t, x: left + broad / 2, y: y + (0.35 - (low + top) / 2) * s, s, w: own.w, r: 0, c: own.c };
    left += broad + air * s;
    return m;
  });
};
/** Signs in the places of a grid but the first one, which is taken; `k` lets them come one after another. */
const grid = (all: string, across: number, down: number, dx: number, dy: number, h: number, k: number, y = 0): Mark[] =>
  Array.from({ length: across * down - 1 }, (_, n) => { const i = n + 1, on = Math.max(0, Math.min(1, k * 1.6 - (n / (across * down)) * 0.6)); return sign(all[n], h * on, { x: ((i % across) - (across - 1) / 2) * dx, y: y + (Math.floor(i / across) - (down - 1) / 2) * dy, c: (i + Math.floor(i / across)) % 2 ? "paper" : "strong" }); });
const bar = (b: number, h: number) => `M${-b / 2} ${-h / 2}H${b / 2}V${h / 2}H${-b / 2}Z`;

const DISCS: Record<string, Disc> = {
  // Human and AI: the one sign that ties two things together
  "human-ai-delegation": { on: "strong", at: (t) => [sign("&", 138, { x: 2, w: 800 + 100 * wave(t, 9), r: 3 * wave(t, 14) })] },
  "point-vs-range": { on: "paper", at: (t) => { const k = turns(t); return [...word("10", 146, { y: -270 * k }), ...word("8–12", 170, { y: 270 * (1 - k), c: "strong" })]; } },
  // a fever, that shivers now and then
  "consumer-sickness-behavior": { on: "ink", at: (t) => { const p = t % 4.5, x = p < 0.8 ? 2.4 * Math.sin((p / 0.8) * Math.PI) * Math.sin(p * 46) : 0; return [...word("102", 130, { x: x - 14, c: "strong" }), sign("O", 32, { x: x + 70, y: -20, w: 640 })]; } },
  "precise-predictions": { on: "strong", at: (t) => { const k = turns(t), y = 270 * (1 - k); return [...word("6,000", 174, { y: -270 * k }), ...word("5,000–", 160, { y: y - 27, w: 800, c: "paper" }), ...word("7,000", 134, { y: y + 30, x: -13, w: 800, c: "paper" })]; } },
  // AI, and the dot of its i is a question
  "cognitive-traps": { on: "paper", at: (t) => [sign("A", 104, { x: -28, y: 22 }), shape(bar(27, 66), { x: 50, y: 41 }), sign("?", 68, { x: 51, y: -34, c: "strong", r: 7 * wave(t, 7) })] },
  "concealing-prices": { on: "strong", at: (t) => [sign("$", 108, { x: -57 }), ...word("49", 100, { x: 38, c: "paper" }), shape(bar(108, 60), { x: 38, y: 12 + 12 * wave(t, 9) })] },
  // Saturn
  "space-commons": { on: "ink", at: (t) => { const r = -19 + 6 * wave(t, 12); return [shape("M-97 0A97 27 0 0 1 97 0L79 0A79 17 0 0 0 -79 0Z", { r, c: "paper" }), sign("O", 112, { c: "strong" }), shape("M-97 0A97 27 0 0 0 97 0L79 0A79 17 0 0 1 -79 0Z", { r, c: "paper" })]; } },
  // a carton with one o, and the same carton covered all over
  "simple-eco-friendly": { on: "paper", at: (t) => { const k = turns(t); return [shape("M-45 -30H45V80H-45ZM-45 -35L-26 -62H26L45 -35ZM-26 -66H26V-84H-26Z"), sign("O", mix(46, 19, k), { x: mix(0, -27, k), y: mix(25, -12.5, k), c: "strong" }), ...grid("&?%#*+@!=$x", 3, 4, 27, 25, 19, k, 25)]; } },
  "disease-cues": { on: "paper", at: (t) => [sign("*", 146, { r: t * 7, w: 800 + 100 * wave(t, 6), c: "strong" })] },
  "marketing-by-design": { on: "ink", at: (t) => { const k = 400 * Math.cos((t / 12) * Math.PI * 2); return word("Aa", 160, {}, (i) => ({ w: i ? 500 - k : 500 + k })); } },
  serendipity: { on: "strong", at: (t) => [sign("!", 156, { r: 13 + 6 * wave(t, 5), c: "paper" })] },
  "constructive-choice": { on: "paper", at: (t) => [shape("M-84 0L-22 -62H26L-16 -21H84V21H-16L26 62H-22Z", { r: 180 * turns(t) })] },
  "ad-skepticism": { on: "ink", at: (t) => { const m = word("“?”", 166, { y: 4 }); m[1] = { ...m[1], c: "strong", r: 8 * wave(t, 7) }; return m; } },
  // they converge, and they diverge
  "strategic-personalities": { on: "strong", at: (t) => { const k = turns(t), x = 47 + 3 * wave(t, 5); return [sign(">", 76, { x: -x, r: -180 * k }), sign("<", 76, { x, r: -180 * k, c: "paper" })]; } },
  // a magnifying glass over the two letters it looks for
  "data-quality": { on: "strong", at: (t) => { const x = -13 + 2.5 * wave(t, 10), y = -13 + 2.5 * wave(t, 10, 0.25); return [...word("AI", 55, { x: -13, y: -13, c: "paper" }), sign("O", 128, { x, y, w: 700 }), shape(bar(27, 66), { x: x + 67, y: y + 67, r: -45 })]; } },
  // two prices that put their heads together and say nothing
  "vertical-tacit-collusion": { on: "paper", at: (t) => { const r = 13 + 2.4 * wave(t, 7); return [sign("$", 104, { x: -33, y: -12, r }), sign("$", 104, { x: 33, y: -12, r: -r, c: "strong" }), ...word("shh", 58, { y: 70 })]; } },
  // a picture with one o, and the same picture full of letters
  "complexity-visual-design": { on: "ink", at: (t) => { const k = turns(t); return [shape("M-68 -68H68V68H-68ZM-58 -58V58H58V-58Z", { c: "paper" }), sign("O", mix(70, 22, k), { x: mix(0, -38, k), y: mix(0, -38, k), c: "strong" }), ...grid("AXLZHVTONIUKCME", 4, 4, 25.5, 25.5, 19, k)]; } },
  "ai-assisted-shopping": {
    on: "strong", at: (t) => {
      const r = 4 * wave(t, 6), a = (r * Math.PI) / 180, about = (m: Mark): Mark => { const y = m.y + 70; return { ...m, x: m.x * Math.cos(a) - y * Math.sin(a), y: m.x * Math.sin(a) + y * Math.cos(a) - 70, r }; };
      return [shape("M-33 -18V-42A33 33 0 0 1 33 -42V-18H19V-42A19 19 0 0 0 -19 -42V-18Z"), shape("M-58 -22H58L66 74H-66Z"), ...word("AI", 60, { y: 27, c: "paper" })].map(about);
    },
  },
};

const SMALL = new Set("a an and are as at by for from how in is of on or the to when with".split(" "));
const made = new Map<string, Disc>();
export function discOf(id: string): Disc {
  const had = DISCS[id] ?? made.get(id);
  if (had) return had;
  const first = paperOf(id).title.split(/[^A-Za-z0-9]+/).find((x) => x && !SMALL.has(x.toLowerCase()) && known(x[0]))?.[0] ?? "O";
  const disc: Disc = { on: "strong", at: (t) => { const [l, r, b, u] = inkOf(first, 900), fit = 92 / Math.hypot((r - l) / 2, (u - b) / 2); return [{ t: first, x: 0, y: 0, s: fit, w: 800 + 100 * wave(t, 9), r: 4 * wave(t, 13), c: "ink" }]; } };
  made.set(id, disc);
  return disc;
}

/** When a row was opened or closed, so that the ground looks at the list at once. */
export const pressed = { at: 0 };

/** What the tones are on each ground. "" is the palette's strong color. look.css has the same for the tiles. */
export const TONES: Record<Tone, Record<Tone | "ground", string>> = {
  strong: { ground: "", ink: "#111111", paper: "#fbfbf9", strong: "#111111" },
  paper: { ground: "#fbfbf9", ink: "#111111", paper: "#d9dad6", strong: "" },
  ink: { ground: "#111111", ink: "#eeeeea", paper: "#eeeeea", strong: "" },
};
/** A mark's place in SVG and, in the same numbers, on the canvas: the letter is set in 100 px from the middle of its ink. */
export const inkMiddle = (m: Mark): [number, number] => { const [l, r, b, u] = inkOf(m.t!, m.w); return [-(l + r) * 50, (b + u) * 50]; };
export const weightOf = (m: Mark) => Math.round(m.w / 20) * 20;

const paths = new Map<string, Path2D>();
/** The disc of a paper in the round window of the ring. */
export function drawDisc(g: CanvasRenderingContext2D, disc: Disc, x: number, y: number, radius: number, strong: string, t: number) {
  const tone = TONES[disc.on];
  g.fillStyle = tone.ground || strong;
  g.fillRect(x - radius - 2, y - radius - 2, radius * 2 + 4, radius * 2 + 4);
  for (const m of disc.at(t)) {
    if (Math.abs(m.y) > 200) continue;
    g.save();
    g.translate(x + (m.x * radius) / 100, y + (m.y * radius) / 100);
    g.rotate((m.r * Math.PI) / 180);
    g.fillStyle = tone[m.c] || strong;
    const k = (m.s * radius) / 100;
    if (m.d) {
      let p = paths.get(m.d);
      if (!p) paths.set(m.d, (p = new Path2D(m.d)));
      g.scale(k, k);
      g.fill(p);
    } else {
      g.scale(k / 100, k / 100);
      g.font = `${weightOf(m)} 100px ${FACE}`;
      g.fillText(m.t!, ...inkMiddle(m));
    }
    g.restore();
  }
}
