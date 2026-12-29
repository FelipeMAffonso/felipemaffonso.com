/* One fixed picture for each paper (docs/themes/THINGS.md): the shapes of the stage slide together into the plain shape of one thing and stand still. Two papers
   compare two things: they have two pictures that take turns every five seconds.
   A shape is a color (r b y k, w is a hole in the picture, d stays dark by night, l is always light) and a form (d disc, h half disc, q quarter, t triangle, b board, a half ring, l leaf). A shape that stands
   in the picture before and in the next one slides from one to the other. x and y are its middle, in shares of the stage, y down; r is its turn. */
import { cast, type Composition, type Place } from "./players";

/** An entry: shape, x, y, breadth, height (0: as the form has it), turn. */
type Entry = [string, number, number, number, number?, number?];
/** Shapes that come more than once are counted: bd, bd2, bd3. */
const picture = (...all: Entry[]): Composition => {
  const seen = new Map<string, number>();
  return all.map(([shape, x, y, w, h = 0, r = 0]) => {
    const n = (seen.get(shape) ?? 0) + 1, kind = cast(shape)[0];
    seen.set(shape, n);
    return { who: n > 1 ? shape + n : shape, x, y, w, h: h || (kind === "half" || kind === "arc" ? w / 2 : w), r, go: [0, 0] } satisfies Place;
  });
};
/** The same shapes, turned together around a point. */
const turn = (by: number, [px, py]: [number, number], all: Entry[]): Entry[] => {
  const a = (by * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  return all.map(([s, x, y, w, h, r = 0]) => [s, px + (x - px) * cos - (y - py) * sin, py + (x - px) * sin + (y - py) * cos, w, h, r + by]);
};

/* a clover: each leaf is a heart, a square with half a disc on two of its sides */
const L = 0.248, G = 0.012, leaves = ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).flatMap(([sx, sy]): Entry[] => {
  const x = 0.5 + sx * (G + L / 2), y = 0.42 + sy * (G + L / 2);
  return [["bb", x, y, L, L], ["bh", x, 0.42 + sy * (G + L * 1.25 - 0.002), L, 0, sy < 0 ? 0 : 180], ["bh", 0.5 + sx * (G + L * 1.25 - 0.002), y, L, 0, sx > 0 ? 90 : 270]];
});

/* a carton of milk is the package: plain with a leaf, then covered all over */
const carton: Entry[] = [["yb", 0.5, 0.64, 0.5, 0.62], ["yt", 0.5, 0.235, 0.5, 0.2], ["kb", 0.5, 0.145, 0.26, 0.06], ["kb", 0.5, 0.335, 0.5, 0.018]];
/* a picture on its nail */
const frame: Entry[] = [["kd", 0.5, 0.05, 0.05], ["kb", 0.35, 0.115, 0.34, 0.014, -25], ["kb", 0.65, 0.115, 0.34, 0.014, 25], ["kb", 0.5, 0.58, 0.86, 0.8], ["wb", 0.5, 0.58, 0.72, 0.66]];
const battery: Entry[] = [["kb", 0.47, 0.5, 0.86, 0.46], ["wb", 0.47, 0.5, 0.78, 0.38], ["kb", 0.94, 0.5, 0.08, 0.2]];

export const PICTURES: Record<string, Composition[]> = {
  // a robot butler with a covered dish
  "human-ai-delegation": [picture(
    ["kb", 0.31, 0.11, 0.022, 0.1], ["rd", 0.31, 0.055, 0.075], ["bb", 0.31, 0.27, 0.36, 0.26], ["wd", 0.235, 0.255, 0.08], ["wd", 0.385, 0.255, 0.08], ["wb", 0.31, 0.35, 0.16, 0.024],
    ["db", 0.31, 0.67, 0.38, 0.48], ["lt", 0.31, 0.535, 0.19, 0.21, 180], ["rt", 0.272, 0.462, 0.075, 0.08, 90], ["rt", 0.348, 0.462, 0.075, 0.08, 270],
    ["bb", 0.215, 0.955, 0.13, 0.09], ["bb", 0.405, 0.955, 0.13, 0.09], ["bb", 0.57, 0.63, 0.34, 0.075],
    ["kb", 0.77, 0.572, 0.45, 0.04], ["yh", 0.77, 0.462, 0.36, 0], ["rd", 0.77, 0.352, 0.065],
  )],
  // a battery that shows one exact mark, then a broad band
  "point-vs-range": [picture(...battery, ["rb", 0.56, 0.5, 0.055, 0.38]), picture(...battery, ["bb", 0.5, 0.5, 0.42, 0.38])],
  // a box of tissues with a red nose; its eyes are squeezed, as before a sneeze
  "consumer-sickness-behavior": [picture(
    ["bb", 0.5, 0.71, 0.88, 0.52], ["kd", 0.5, 0.5, 0.6, 0.1],
    ["kb", 0.6, 0.29, 0.31, 0.31, 62], ["wb", 0.6, 0.29, 0.255, 0.255, 62], ["kb", 0.42, 0.25, 0.36, 0.36, 33], ["wb", 0.42, 0.25, 0.305, 0.305, 33], ["kb", 0.44, 0.31, 0.024, 0.28, -12],
    ["wb", 0.265, 0.654, 0.17, 0.034, 25], ["wb", 0.265, 0.726, 0.17, 0.034, -25], ["wd", 0.342, 0.69, 0.034], ["wb", 0.735, 0.654, 0.17, 0.034, -25], ["wb", 0.735, 0.726, 0.17, 0.034, 25], ["wd", 0.658, 0.69, 0.034], ["rd", 0.5, 0.78, 0.19],
  )],
  // a crystal ball with a star in it
  "precise-predictions": [picture(
    ["kb", 0.5, 0.93, 0.62, 0.1], ["kb", 0.5, 0.84, 0.42, 0.1], ["bd", 0.5, 0.43, 0.78],
    ["yt", 0.52, 0.33, 0.12, 0.24], ["yt", 0.64, 0.45, 0.12, 0.24, 90], ["yt", 0.52, 0.57, 0.12, 0.24, 180], ["yt", 0.4, 0.45, 0.12, 0.24, 270],
  )],
  // a slim robot whose head is a television
  "cognitive-traps": [picture(
    ["kb", 0.38, 0.1, 0.022, 0.24, -35], ["kb", 0.62, 0.1, 0.022, 0.24, 35], ["yd", 0.31, 0.03, 0.055], ["yd", 0.69, 0.03, 0.055],
    ["yb", 0.5, 0.7, 0.2, 0.26], ["kb", 0.45, 0.9, 0.045, 0.18], ["kb", 0.55, 0.9, 0.045, 0.18], ["kb", 0.33, 0.7, 0.045, 0.24, 42], ["kb", 0.67, 0.7, 0.045, 0.24, -42], ["yd", 0.245, 0.795, 0.075], ["yd", 0.755, 0.795, 0.075], ["rb", 0.5, 0.38, 0.68, 0.42], ["wb", 0.45, 0.38, 0.46, 0.32], ["kd", 0.37, 0.35, 0.07], ["kd", 0.53, 0.35, 0.07], ["kb", 0.45, 0.46, 0.18, 0.026],
    ["yd", 0.76, 0.3, 0.06], ["yd", 0.76, 0.4, 0.06],
  )],
  // a price tag on its string; a black board lies over the price
  "concealing-prices": [picture(...turn(18, [0.5, 0.5], [
    ["rt", 0.5, 0.235, 0.52, 0.21], ["rb", 0.5, 0.638, 0.52, 0.6], ["wd", 0.5, 0.262, 0.105], ["ka", 0.5, 0.142, 0.1, 0.24],
    ["yb", 0.4, 0.62, 0.07, 0.28], ["yd", 0.575, 0.62, 0.2, 0.28], ["rd", 0.575, 0.62, 0.075, 0.15], ["kb", 0.5, 0.635, 0.62, 0.19],
  ]))],
  // Saturn: half of the ring behind the planet, half before it
  "space-commons": [picture(...turn(-20, [0.5, 0.5], [["ka", 0.5, 0.434, 1, 0.136], ["yd", 0.5, 0.5, 0.6], ["ka", 0.5, 0.566, 1, 0.136, 180]]))],
  // a clover with four leaves
  serendipity: [picture(["kb", 0.635, 0.83, 0.05, 0.3, -26], ...leaves)],
  "simple-eco-friendly": [
    picture(...carton, ["bl", 0.5, 0.64, 0.27]),
    picture(...carton, ["bl", 0.35, 0.45, 0.115], ["rd", 0.5, 0.45, 0.115], ["bt", 0.65, 0.45, 0.115], ["kq", 0.35, 0.63, 0.115], ["bd", 0.5, 0.63, 0.115], ["rh", 0.65, 0.63, 0.115], ["rt", 0.35, 0.81, 0.115], ["kd", 0.5, 0.81, 0.115], ["bb", 0.65, 0.81, 0.115]),
  ],
  // a virus
  "disease-cues": [picture(
    ...Array.from({ length: 10 }, (_, i): Entry[] => { const a = (i / 10) * Math.PI * 2, at = (r: number): [number, number] => [0.5 + Math.sin(a) * r, 0.5 - Math.cos(a) * r]; return [["kb", ...at(0.34), 0.04, 0.16, i * 36], ["kd", ...at(0.43), 0.115]]; }).flat(),
    ["rd", 0.5, 0.5, 0.6], ["kd", 0.42, 0.4, 0.13], ["kd", 0.6, 0.47, 0.09], ["kd", 0.47, 0.61, 0.1],
  )],
  // a painter's palette
  "marketing-by-design": [picture(
    ["yd", 0.5, 0.5, 0.94, 0.74], ["wd", 0.86, 0.79, 0.26], ["wd", 0.65, 0.66, 0.14],
    ["rd", 0.2, 0.53, 0.15], ["bd", 0.29, 0.32, 0.15], ["kd", 0.5, 0.24, 0.15], ["rd", 0.71, 0.32, 0.15], ["bd", 0.36, 0.72, 0.15],
  )],
  // a signpost
  "constructive-choice": [picture(
    ["kb", 0.5, 0.53, 0.08, 0.86], ["kb", 0.5, 0.955, 0.34, 0.07],
    ["bb", 0.5, 0.24, 0.56, 0.2], ["bt", 0.15, 0.24, 0.2, 0.142, 270], ["rb", 0.5, 0.52, 0.56, 0.2], ["rt", 0.85, 0.52, 0.2, 0.142, 90],
  )],
  // a megaphone that raises an eyebrow
  "ad-skepticism": [picture(
    ["kb", 0.43, 0.71, 0.11, 0.3, 12], ["rt", 0.5, 0.42, 0.72, 0.74, 270], ["kb", 0.17, 0.42, 0.16, 0.22], ["yd", 0.87, 0.42, 0.17, 0.74],
    ["wd", 0.6, 0.42, 0.14], ["kd", 0.58, 0.43, 0.065], ["kb", 0.59, 0.285, 0.17, 0.035, 14],
  )],
  // a chess knight
  "strategic-personalities": [picture(
    ["rh", 0.655, 0.43, 0.68, 0.32, 90], ...[[0.71, 0.19, -40], [0.79, 0.32, -18], [0.81, 0.47, 2], [0.78, 0.62, 20]].map(([x, y, r]): Entry => ["wb", x, y, 0.2, 0.022, r]),
    ["kh", 0.6, 0.45, 0.66, 0.28, 90], ["kb", 0.44, 0.68, 0.24, 0.18], ["wd", 0.31, 0.6, 0.2], ["kd", 0.52, 0.27, 0.27], ["kb", 0.375, 0.375, 0.32, 0.17, 318], ["kd", 0.265, 0.475, 0.17], ["kt", 0.53, 0.09, 0.1, 0.16, 6], ["wd", 0.46, 0.26, 0.05],
    ["rb", 0.54, 0.805, 0.54, 0.08], ["rb", 0.54, 0.9, 0.7, 0.12],
  )],
  // a magnifying glass
  "data-quality": [picture(["rb", 0.79, 0.79, 0.14, 0.42, 315], ["kd", 0.42, 0.42, 0.74], ["bd", 0.42, 0.42, 0.54], ["ya", 0.36, 0.36, 0.34, 0.17, 315])],
  // a cash register
  "vertical-tacit-collusion": [picture(
    ["kb", 0.5, 0.25, 0.05, 0.2], ["yb", 0.5, 0.12, 0.42, 0.17], ["kb", 0.5, 0.12, 0.3, 0.05],
    ["bb", 0.5, 0.5, 0.62, 0.32], ["rb", 0.5, 0.79, 0.86, 0.3], ["kb", 0.5, 0.8, 0.7, 0.16], ["yd", 0.5, 0.8, 0.07],
    ...[0.32, 0.44, 0.56, 0.68].flatMap((x): Entry[] => [["wd", x, 0.43, 0.075], ["wd", x, 0.55, 0.075]]),
  )],
  "complexity-visual-design": [
    picture(...frame, ["bq", 0.5, 0.58, 0.42]),
    picture(...frame, ["rd", 0.28, 0.4, 0.17], ["bb", 0.5, 0.4, 0.17, 0.17], ["yt", 0.72, 0.4, 0.18, 0.17], ["bq", 0.28, 0.6, 0.16], ["yd", 0.5, 0.6, 0.17], ["rh", 0.72, 0.6, 0.18], ["kt", 0.28, 0.79, 0.18, 0.16], ["rb", 0.5, 0.79, 0.16, 0.16], ["bd", 0.72, 0.79, 0.16]),
  ],
  // a shopping bag with two handles and two antennas; an apple and a loaf of bread look out of it
  "ai-assisted-shopping": [picture(
    ["kb", 0.13, 0.36, 0.022, 0.28, -16], ["bd", 0.09, 0.22, 0.085], ["kb", 0.87, 0.36, 0.022, 0.28, 16], ["bd", 0.91, 0.22, 0.085],
    ["yb", 0.715, 0.315, 0.14, 0.46, 12], ["yd", 0.763, 0.09, 0.14], ["kb", 0.755, 0.145, 0.1, 0.02, -28], ["kb", 0.739, 0.225, 0.1, 0.02, -28], ["kb", 0.722, 0.305, 0.1, 0.02, -28],
    ["kb", 0.305, 0.2, 0.022, 0.1, 12], ["bl", 0.37, 0.17, 0.11], ["rd", 0.29, 0.365, 0.26],
    ["ka", 0.53, 0.35, 0.27, 0.24], ["bb", 0.5, 0.72, 0.8, 0.5], ["ka", 0.47, 0.44, 0.27, 0.24], ["wd", 0.35, 0.72, 0.105], ["wd", 0.65, 0.72, 0.105], ["wb", 0.5, 0.86, 0.24, 0.036],
  )],
};
/** A paper that is new: a newspaper, until it gets a picture of its own here. */
export const NEW = [picture(
  ["kb", 0.84, 0.59, 0.2, 0.66], ["wb", 0.835, 0.59, 0.13, 0.59], ["kb", 0.44, 0.5, 0.8, 0.84], ["wb", 0.44, 0.5, 0.73, 0.77],
  ["kb", 0.44, 0.22, 0.61, 0.12], ["rb", 0.28, 0.51, 0.29, 0.31], ...[0.385, 0.468, 0.551, 0.634].map((y): Entry => ["kb", 0.61, y, 0.27, 0.035]), ["kb", 0.44, 0.735, 0.61, 0.035], ["kb", 0.44, 0.81, 0.61, 0.035],
)];
