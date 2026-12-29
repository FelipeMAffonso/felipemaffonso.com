/* THE WORLDS OF THE ROAD. Every stop has one: the colors of the sky, of the sun, of all lines, the shape of the gates that one drives through, the pattern of
   light on the ground. Choosing a paper sends a wave of light down the road, and behind the wave the world is the new one (road.ts).

   A new paper needs nothing here: the worlds take turns in the order of the list, and two neighbors never have the same one. */

/** colors in this order: left lines, right lines, third lines; the sky from the horizon up in four steps; the sun, its upper and its lower edge */
type Nine = [string, string, string, string, string, string, string, string, string];
export type Shape = "triangle" | "ring" | "square" | "hexagon" | "diamond" | "star" | "sheet";
export type Mood = {
  night: Nine; day: Nine;
  gate: Shape;
  /** the light on the ground: 0 a net, 1 points, 2 arrows, 3 bars */
  floor: number;
  /** the sun: its size, how many slits, how large the hole in its middle is (0 a full sun, 0.8 a ring), how high it stands, how far to the right */
  sun: [number, number, number, number, number];
};

export const COAST: Mood = {
  night: ["#ff1fa0", "#12c4ff", "#8a3cff", "#ff6a5a", "#ee2b8f", "#5a1391", "#0b0620", "#ffd24f", "#ff2f9c"],
  day: ["#ff3f9e", "#12b5d8", "#a77bff", "#ffe2c4", "#ffb9ae", "#ffd3c6", "#a4e6dc", "#fffbe6", "#ff8a80"],
  gate: "triangle", floor: 0, sun: [0.172, 5.6, 0, 0.128, 0],
};
const ULTRAMARINE: Mood = {
  night: ["#ff1f38", "#1a66ff", "#2f7dff", "#3f8dff", "#1b2fd6", "#0c1270", "#03041a", "#eef8ff", "#4aa2ff"],
  day: ["#ff4658", "#2467ff", "#6f9dff", "#f1f8ff", "#bfe0ff", "#92c6ff", "#5f9df5", "#ffffff", "#ffc9d2"],
  gate: "triangle", floor: 0, sun: [0.165, 5.6, 0.86, 0.2, 0],
};
const AMBER: Mood = {
  night: ["#ffb01a", "#ff3312", "#ff8412", "#ffb640", "#dc4116", "#5a0f28", "#13040d", "#fff2a4", "#ff6314"],
  day: ["#ff9900", "#ff4a2a", "#ffb84a", "#fff5cc", "#ffdc90", "#ffbd88", "#ff9d8c", "#ffffff", "#ffc94e"],
  gate: "ring", floor: 1, sun: [0.255, 9, 0, 0.1, 0],
};
const MINT: Mood = {
  night: ["#14ff9a", "#a63cff", "#12dcc0", "#9dffd6", "#109c88", "#133a6c", "#050820", "#f2fff6", "#3fe6ae"],
  day: ["#00b274", "#9350ff", "#35c9b4", "#f4ffe9", "#c4f6dc", "#95e8d8", "#7cc8ee", "#ffffff", "#ffe07a"],
  gate: "hexagon", floor: 2, sun: [0.135, 12, 0, 0.19, 0],
};
const VIOLET: Mood = {
  night: ["#ff2bd0", "#19e0ff", "#ff7ae0", "#ff9ad9", "#c02be0", "#741fcc", "#320d80", "#fff0f8", "#ff9ad8"],
  day: ["#f02fb4", "#12a8d0", "#b07cff", "#ffeaf7", "#f6c8f1", "#d6b5ff", "#a99bff", "#ffffff", "#ff9ed2"],
  gate: "diamond", floor: 3, sun: [0.15, 5, 0, 0.15, 0],
};
const CRIMSON: Mood = {
  night: ["#ff1a3c", "#ffcc14", "#ff4270", "#ff4048", "#9a0d36", "#2c0626", "#0a030f", "#ffe04a", "#ff2440"],
  day: ["#ff2f55", "#f0a000", "#ff7f94", "#ffeede", "#ffbfac", "#ff9ca4", "#ee80b2", "#fffbe0", "#ff7a5a"],
  gate: "star", floor: 1, sun: [0.2, 4, 0.55, 0.16, 0],
};
/** counted from the oldest paper: a new one at the top of the list takes the next world, and all others keep theirs */
const TURNS = [MINT, AMBER, ULTRAMARINE, CRIMSON, VIOLET];
/** on Teaching the sun stands beside the screen of the drive-in: behind it only a yellow edge was to be seen */
const DRIVE_IN: Mood = { ...CRIMSON, sun: [0.115, 6, 0, 0.215, 0.47] };
/** in the CV the gates are sheets of paper with one corner cut */
const SHEETS: Mood = { ...MINT, gate: "sheet" };
const PAGES: Record<string, Mood> = { home: COAST, publications: COAST, teaching: DRIVE_IN, cv: SHEETS, contact: VIOLET };
export const moodOf = (id: string, order: string[]) => PAGES[id] ?? TURNS[(order.length - 1 - Math.max(0, order.indexOf(id))) % TURNS.length];

/** how far the edge of a gate is from its middle in each direction, in shares of its size; corners lie on whole three degrees */
export const SIDES = 120;
export const edge = (shape: Shape) => {
  const flat = (n: number, first: number) => (g: number) => { const w = (Math.PI * 2) / n, a = ((((g - first) % w) + w) % w) - w / 2; return Math.cos(w / 2) / Math.cos(a); };
  const star = (g: number) => { const w = Math.PI / 5, a = (((g - Math.PI / 2) % (2 * w)) + 2 * w) % (2 * w), t = a > w ? 2 * w - a : a, r = 0.52; return (r * Math.sin(w)) / (r * Math.sin(w - t) + Math.sin(t)); };
  const sheet = (g: number) => { // 16 wide and 20 high around the road; the cut goes from 54 to 78 degrees
    const x = Math.cos(g), y = Math.sin(g), w = 0.93, h = 1.825, straight = Math.min(w / Math.max(1e-6, Math.abs(x)), h / Math.max(1e-6, Math.abs(y)));
    return x > 0 && y > 0 ? Math.min(straight, (w + 1.28) / (x + y)) : straight;
  };
  const [f, size] = ({ triangle: [flat(3, Math.PI / 2), 1.55], ring: [() => 1, 1], square: [flat(4, Math.PI / 4), 1.3], hexagon: [flat(6, 0), 1.12], diamond: [flat(4, 0), 1.35], star: [star, 1.5], sheet: [sheet, 1] } as Record<Shape, [(g: number) => number, number]>)[shape];
  return Float32Array.from({ length: SIDES + 1 }, (_, i) => f((i / SIDES) * Math.PI * 2) * size);
};
