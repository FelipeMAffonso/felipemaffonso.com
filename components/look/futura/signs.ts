/* One letter on the canvas, by the middle of its ink. */
import { inkOf } from "./ink";

export const FACE = "Jost, Arial, sans-serif";
let there = false;
/** Is the upright file of the font here? A row that is measured or drawn before that has the breadth of another font, and later its words lie on one another. (document.fonts.check
    also says yes while the page does not know the font at all.) */
export const faceReady = () => (there ||= [...document.fonts].some((f) => f.status === "loaded" && f.style === "normal" && /jost/i.test(f.family)));

/** The type is always set in one size and drawn larger or smaller: for each new size the browser would have to make a new font, and a letter that grows has a
    new size 60 times a second. */
export function drawSign(g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, weight: number, turn: number) {
  if (size < 2) return;
  const [l, r, b, u] = inkOf(t, weight);
  g.save();
  g.translate(x, y);
  if (turn) g.rotate((turn * Math.PI) / 180);
  g.scale(size / 100, size / 100);
  g.font = `${Math.round(weight / 20) * 20} 100px ${FACE}`;
  g.fillText(t, -(l + r) * 50, (b + u) * 50);
  g.restore();
}
