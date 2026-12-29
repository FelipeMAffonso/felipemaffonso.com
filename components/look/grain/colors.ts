import type { Page } from "../types";

/* The colors and the forms of the gradients. Each set has six colors: the ground, a pale one, a bright one, the dark middle, a second bright
   one, a second pale one. The pale colors lie between two bright ones, so no grey appears. The set for the night is made from the same six. */
export type Six = readonly [string, string, string, string, string, string];
export type Kind = "grain" | "glass";
export const INK = "#08070f";

export const PAGES: Record<Kind, Record<Page, Six>> = {
  grain: {
    home: ["#fff1df", "#a9c8ff", "#1f4bff", "#0b0a26", "#ea3a22", "#ffa24a"],
    publications: ["#f6edff", "#ffb3dc", "#ff3f86", "#4a0838", "#ff5a1f", "#ffc64f"],
    teaching: ["#effbe6", "#c3ee80", "#17a56a", "#06302c", "#1c62ff", "#93dcff"],
    cv: ["#f3f1f6", "#cdbfff", "#6f4dff", "#130f3a", "#ff5f38", "#ffcaa6"],
    contact: ["#fff4cf", "#ffd23f", "#ff7a14", "#6d0f33", "#e0399a", "#ffc2e4"],
  },
  glass: {
    home: ["#f3f6e9", "#ffd3a6", "#ff5b38", "#0c2b44", "#139c97", "#a8efcf"],
    publications: ["#eef3ff", "#a8d4ff", "#2f63ff", "#1a0f4e", "#c637e0", "#ffbdf0"],
    teaching: ["#fff3ea", "#ffc9b5", "#f0344c", "#3b0a3c", "#5a3cff", "#b9c2ff"],
    cv: ["#eefaf6", "#a6f0d8", "#0aa37c", "#052c36", "#f2a100", "#ffe48a"],
    contact: ["#fdeef4", "#ffc4d6", "#ff3e6c", "#3a0d24", "#ff8a1c", "#ffe07a"],
  },
};

/** One set for each paper. A paper that is not here gets a set by its name. */
const PAPERS: Record<string, Six> = {
  "human-ai-delegation": ["#ecf3ff", "#a9ccff", "#2a5bff", "#0a0f33", "#ff5a36", "#ffc39a"],
  "point-vs-range": ["#f4fbdc", "#dcf56a", "#3fae3a", "#062a2a", "#ff8a00", "#ffd98a"],
  "consumer-sickness-behavior": ["#eafaf4", "#a7efd6", "#0b9f86", "#0a2b3a", "#f04f6d", "#ffc3cb"],
  "precise-predictions": ["#f3edff", "#cdb7ff", "#7a35ff", "#1a0840", "#0fa3c9", "#a5ecf2"],
  "cognitive-traps": ["#fff2dc", "#ffd27a", "#ff6a13", "#3a0c1c", "#c2185b", "#ffb2cf"],
  "concealing-prices": ["#fff0f1", "#ffb9bd", "#e8263c", "#2c0716", "#2951ff", "#adc6ff"],
  "space-commons": ["#eef0fb", "#b9c0ff", "#4a45e8", "#070826", "#ff9a1f", "#ffe0a0"],
  "simple-eco-friendly": ["#f0fae4", "#cdee9b", "#3c9a3f", "#0b2c1d", "#d9b400", "#fff0a0"],
  "disease-cues": ["#fdf1e8", "#ffcaa8", "#e2571c", "#2b0f0a", "#0f8f86", "#a5ead8"],
  "marketing-by-design": ["#fff6d6", "#ffe066", "#ffae00", "#1c1140", "#4d38ff", "#c1baff"],
  "serendipity": ["#f3fbe4", "#b9ef9c", "#19a857", "#0a2b2a", "#ee2fae", "#ffc0ea"],
  "constructive-choice": ["#f2f9e6", "#d2ee8c", "#7bb800", "#1a2b0a", "#e63b2e", "#ffbfa9"],
  "ad-skepticism": ["#fbf0e4", "#f4cf9f", "#c4641b", "#2a1410", "#1d6f8f", "#a9deea"],
  "strategic-personalities": ["#f1f0f7", "#c4c2ee", "#4d3bd1", "#0c0a20", "#e8332a", "#ffb7a0"],
  "data-quality": ["#eaf8ff", "#a4e3ff", "#0a8fe0", "#08233f", "#f0386b", "#ffbdd2"],
  "vertical-tacit-collusion": ["#eef8ec", "#b3e8ad", "#1f8f4a", "#07261f", "#f28a00", "#ffd99a"],
  "complexity-visual-design": ["#fff0ea", "#ffc2b0", "#ff4f2e", "#2f0a2e", "#8a2be2", "#dcbcff"],
  "ai-assisted-shopping": ["#eafbf8", "#9debe2", "#00a3a3", "#0b2140", "#ff4d8d", "#ffc4da"],
};
const SETS = Object.values(PAPERS);
const number = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export function paperSix(id: string): Six {
  const n = number(id), a = SETS[n % SETS.length], b = SETS[(n >> 9) % SETS.length];
  return PAPERS[id] ?? [a[0], a[1], a[2], a[3], b[4], b[5]];
}
/** the way and the roundness of a paper's own gradient */
export const paperForm = (id: string): [number, number] => { const n = number(id); return [((n % 97) / 97) * 6.283, ((n >> 7) % 5) / 4]; };

/* ---------- mixing, in a space where the steps look even (OKLab) ---------- */
export type RGB = [number, number, number];
export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
const line = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const curve = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);
function lab([r, g, b]: RGB): RGB {
  const R = line(r), G = line(g), B = line(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function back([L, a, b]: RGB): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.min(1, Math.max(0, curve(c)))) as RGB;
}
export const mix = (a: RGB, b: RGB, k: number): RGB => { const x = lab(a), y = lab(b); return back([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * k) as RGB); };
export const css = (c: RGB) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;
const light = (c: RGB) => 0.2126 * line(c[0]) + 0.7152 * line(c[1]) + 0.0722 * line(c[2]);
const contrast = (a: RGB, b: RGB) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

type Stop = [at: number, color: RGB];
function stops(six: Six, night: boolean, sky: boolean): Stop[] {
  const [ground, pale, bright, dark, second, pale2] = six.map(rgb), ink = nightGround(six);
  // a sky lies open over half of the window: by day without the dark middle, by night without the pale one, so the day is light and the night is dark
  if (sky) return night
    ? [[0, ink], [0.14, mix(ink, bright, 0.34)], [0.34, mix(ink, bright, 0.86)], [0.5, mix(ink, vivid(bright, second), 0.74)], [0.66, mix(ink, second, 0.72)], [0.84, mix(ink, second, 0.26)], [1, ink]]
    : [[0, ground], [0.18, pale], [0.4, mix(pale, bright, 0.8)], [0.55, vivid(bright, second)], [0.7, mix(pale2, second, 0.8)], [0.86, pale2], [1, ground]];
  return night
    ? [[0, ink], [0.12, mix(ink, bright, 0.45)], [0.3, bright], [0.44, pale], [0.56, pale2], [0.72, second], [0.88, mix(ink, second, 0.42)], [1, ink]]
    : [[0, ground], [0.15, pale], [0.35, bright], [0.51, dark], [0.67, second], [0.85, pale2], [1, ground]];
}
/** between two bright colors, as bright as they are */
const vivid = (a: RGB, b: RGB): RGB => { const c = mix(a, b, 0.5), top = Math.max(...a, ...b) / Math.max(...c); return c.map((v) => Math.min(1, v * (0.35 + 0.65 * top))) as RGB; };
const nightGround = (six: Six): RGB => mix(rgb(INK), rgb(six[3]), 0.3);
export const ground = (six: Six, night: boolean): RGB => (night ? nightGround(six) : rgb(six[0]));

/** one row has two halves of 256 colors: the set, and the set as a sky */
export const STEPS = 512;
const HALF = STEPS / 2;
function half(row: Uint8Array, from: number, at: Stop[]) {
  for (let i = 0, j = 0; i < HALF; i++) {
    const x = i / (HALF - 1);
    while (j < at.length - 2 && x > at[j + 1][0]) j++;
    row.set([...mix(at[j][1], at[j + 1][1], (x - at[j][0]) / (at[j + 1][0] - at[j][0])).map((v) => Math.round(v * 255)), 255], (from + i) * 4);
  }
}
/** one row of the picture from which the shader takes its colors */
export function ramp(six: Six, night: boolean): Uint8Array {
  const row = new Uint8Array(STEPS * 4);
  half(row, 0, stops(six, night, false)); half(row, HALF, stops(six, night, true));
  return row;
}
/** the photo is printed from the dark color through the two bright ones to the ground */
export function printRamp(six: Six): Uint8Array {
  const [g, pale, bright, dark, second, pale2] = six.map(rgb);
  const at: Stop[] = [[0, mix(dark, [0, 0, 0], 0.35)], [0.24, mix(dark, bright, 0.55)], [0.46, second], [0.68, pale2], [0.86, mix(pale2, g, 0.7)], [1, mix(g, pale, 0.1)]];
  const row = new Uint8Array(STEPS * 4);
  half(row, 0, at); half(row, HALF, at);
  return row;
}

/** the color of links and of the last name: the set's own bright color, made darker (at night lighter) until it is easy to read */
export function accent(six: Six, night: boolean): RGB {
  const on = ground(six, night), from = rgb(night ? six[5] : six[4]), to: RGB = night ? [1, 1, 1] : rgb(INK);
  for (let k = 0; k < 1; k += 0.04) { const c = mix(from, to, k); if (contrast(c, on) >= 7.2) return c; }
  return to;
}

/** a plain gradient of the same colors, for a browser that cannot draw the living one */
export const plain = (six: Six, way = 2.4) => `linear-gradient(${Math.round((way * 180) / Math.PI)}deg, ${six[1]}, ${six[2]} 28%, ${six[3]} 48%, ${six[4]} 68%, ${six[5]})`;
