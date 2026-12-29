/* Distances. A form is kept as a picture in which every point says how far it is from the form's edge (below zero inside). From that one picture come the lines
   that run around the form, its edge, its color and the change of one form into another: two such pictures are mixed, and everything follows. */
import { carve } from "./signs";

export const SIDE = 320, SPAN = 1.4; // points of a sign's picture, and what it shows: -SPAN to SPAN
export const TYPE = 120, PAD = 44; // the size of the letters in a title's picture, and the room around them

const FAR = 1e12;
/** Squared distance to the nearest zero, first along the columns, then along the rows (Felzenszwalb and Huttenlocher). */
function spread(grid: Float64Array, w: number, h: number) {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (m: number) => {
    let k = 0;
    v[0] = 0; z[0] = -FAR; z[1] = FAR;
    for (let q = 1; q < m; q++) {
      let s = 0;
      for (;;) { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); if (s > z[k] || k === 0) break; k--; }
      if (s > z[k]) k++;
      v[k] = q; z[k] = k ? s : -FAR; z[k + 1] = FAR;
    }
    k = 0;
    for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
  };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = grid[y * w + x]; line(h); for (let y = 0; y < h; y++) grid[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = grid[y * w + x]; line(w); for (let x = 0; x < w; x++) grid[y * w + x] = d[x]; }
}

/** Fills channel `ch` of `out` (two for a point) with the distances to a form; `inside` says how much of a point belongs to it, from 0 to 1. */
export function distances(out: Float32Array, ch: 0 | 1, w: number, h: number, inside: (i: number) => number, unit: number) {
  const a = new Float64Array(w * h), b = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) { const on = inside(i) > 0.5; a[i] = on ? 0 : 1e9; b[i] = on ? 1e9 : 0; }
  spread(a, w, h); spread(b, w, h);
  for (let i = 0; i < w * h; i++) {
    const s = inside(i);
    out[i * 2 + ch] = (s > 0.02 && s < 0.98 ? 0.5 - s : Math.sqrt(a[i]) - Math.sqrt(b[i]) + (s > 0.5 ? 0.5 : -0.5)) * unit;
  }
}

const sheet = (w: number, h: number) => { const el = document.createElement("canvas"); el.width = w; el.height = h; return el.getContext("2d", { willReadFrequently: true })!; };

/** A sign: first its outer form, then what is cut out of it. Kept apart, so that the cuts can close before the form changes, and open again after it. */
export function signField(name: string, also?: (c: CanvasRenderingContext2D) => void): Float32Array {
  const read = (cuts: boolean) => { const c = sheet(SIDE, SIDE); carve(c, name, SIDE, SPAN, cuts); if (also) also(c); return c.getImageData(0, 0, SIDE, SIDE).data; };
  const whole = read(false), cut = read(true), out = new Float32Array(SIDE * SIDE * 2), unit = (2 * SPAN) / SIDE;
  distances(out, 0, SIDE, SIDE, (i) => whole[i * 4 + 3] / 255, unit);
  distances(out, 1, SIDE, SIDE, (i) => Math.max(0, whole[i * 4 + 3] - cut[i * 4 + 3]) / 255, unit);
  return out;
}

export type TitleField = { data: Float32Array; w: number; h: number; base: number };
/** A title, in letters of TYPE points. `base` is the height of its line of writing in the picture. */
export function titleField(text: string, font: string): TitleField {
  const probe = sheet(8, 8);
  probe.font = font;
  const m = probe.measureText(text || " "), w = Math.ceil(m.width) + 2 * PAD, base = PAD + Math.ceil(m.fontBoundingBoxAscent), h = base + Math.ceil(m.fontBoundingBoxDescent) + PAD;
  const c = sheet(w, h);
  c.font = font;
  c.fillText(text, PAD, base);
  const px = c.getImageData(0, 0, w, h).data, data = new Float32Array(w * h * 2);
  distances(data, 0, w, h, (i) => px[i * 4 + 3] / 255, 1);
  return { data, w, h, base };
}
