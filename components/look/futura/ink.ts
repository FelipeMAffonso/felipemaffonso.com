/* Where the ink of each letter of the font is (ink.json, measured from the font by scripts/themes/futura/ink.py), so that a letter is placed by what one sees. */
import metrics from "./ink.json";

const INK = metrics.ink as unknown as Record<string, number[][]>, AT = metrics.at;
/** left, right, bottom, top of a letter's ink in ems at a weight */
export function inkOf(t: string, w: number): number[] {
  const boxes = INK[t] ?? INK.o;
  let i = 0;
  while (i < AT.length - 2 && w > AT[i + 1]) i++;
  const k = (Math.min(900, Math.max(100, w)) - AT[i]) / (AT[i + 1] - AT[i]);
  return boxes[i].map((v, n) => v + (boxes[i + 1][n] - v) * k);
}
export const known = (t: string) => t in INK;
/** The middle of the ink, from the upper left corner of the letter's line, in ems. */
export const middle = (t: string, w: number): [number, number] => { const [l, r, b, u] = inkOf(t, w); return [(l + r) / 2, metrics.base - (b + u) / 2]; };
export const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 4;
