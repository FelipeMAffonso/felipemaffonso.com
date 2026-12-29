/* His telephone number as three lines of large digits, as wide as one another. Its 0 is the ring that goes through every page. Each digit gets bold and takes
   the strong color when it is dialed: by itself from time to time, and under the hand. */
import { css } from "./rows";
import type { Inks } from "./letters";
import { drawSign } from "./signs";
import { inkOf } from "./ink";

export const NUMBER = ["405", "744", "1311"];
const REST = [800, 100, 400]; // the weight of each line while nobody dials
export type Digit = { t: string; x: number; y: number; s: number; rest: number; w: number; h: number };
export type NumberForm = { digits: Digit[]; lines: { y: number; h: number }[]; bottom: number };
const HIGH = 0.72; // of a digit, in ems

/** `x`, `y` is the middle of the block, `wide` its breadth. */
export function numberForm(x: number, y: number, wide: number): NumberForm {
  const gap = wide * 0.075, digits: Digit[] = [], lines: { y: number; h: number }[] = [];
  const rows = NUMBER.map((line) => {
    const cells = [...line].map((t) => { const [l, r] = inkOf(t, 900); return t === "0" ? HIGH : r - l; }), air = 0.05 * (cells.length - 1);
    return { line, cells, s: wide / (cells.reduce((a, b) => a + b, 0) + air) };
  });
  const tall = rows.reduce((a, r) => a + r.s * HIGH, 0) + gap * 2;
  let top = y - tall / 2;
  rows.forEach(({ line, cells, s }, n) => {
    let left = x - wide / 2;
    [...line].forEach((t, i) => {
      digits.push({ t, x: left + (cells[i] * s) / 2, y: top + (s * HIGH) / 2, s, rest: REST[n], w: cells[i] * s, h: s * HIGH });
      left += (cells[i] + 0.05) * s;
    });
    lines.push({ y: top, h: s * HIGH });
    top += s * HIGH + gap;
  });
  return { digits, lines, bottom: top - gap };
}

/** How strongly each digit is pressed: one after another every 13 seconds, and at once under the hand. */
export function dial(levels: number[], f: NumberForm, t: number, dt: number, hand: { x: number; y: number } | null, all: boolean) {
  const at = t % 13;
  f.digits.forEach((d, i) => {
    const turn = at - 1 - i * 0.3 - (i > 2 ? 0.35 : 0) - (i > 5 ? 0.35 : 0);
    const under = !!hand && Math.abs(hand.x - d.x) < d.w / 2 + 4 && Math.abs(hand.y - d.y) < d.h / 2 + 4;
    const goal = under || all || (turn > 0 && turn < 0.26) ? 1 : 0;
    levels[i] = (levels[i] ?? 0) + (goal - (levels[i] ?? 0)) * (1 - Math.exp(-dt * (goal ? 22 : 3.6)));
  });
}

export function drawNumber(g: CanvasRenderingContext2D, f: NumberForm, levels: number[], on: number, inks: Inks) {
  f.digits.forEach((d, i) => {
    if (d.t === "0") return; // the ring
    const k = Math.max(0, Math.min(1, on * 1.6 - i * 0.075)), v = levels[i] ?? 0;
    if (k <= 0) return;
    g.fillStyle = css(v > 0.02 ? (inks.ink.map((c, j) => c + (inks.strong[j] - c) * Math.min(1, v * 1.2)) as Inks["ink"]) : inks.ink);
    drawSign(g, d.t, d.x, d.y + (1 - k) * d.h * 0.5, d.s * (0.4 + 0.6 * k), d.rest + (900 - d.rest) * v, 0);
  });
}
