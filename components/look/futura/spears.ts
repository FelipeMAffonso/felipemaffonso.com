/* The Spears building set out of letters: o for the round windows, l for the columns, n for the arcade of the curve, ^ for the dormers, ! for the lamps.
   Looked at from the front: two towers, and between them a half circle of columns that opens toward the visitor. Measured in thousandths of its width, from
   the ground up. */
import type { Inks } from "./letters";
import { css } from "./rows";
import { drawSign, FACE } from "./signs";
import { inkOf } from "./ink";

type Part = { t: string; x: number; /** the middle of the ink */ y: number; /** size of the type */ s: number; w: number; r: number; c: "ink" | "strong"; /** drawn only above this height */ above?: number; late: number; live?: true };
export const TALL = 0.33; // height of the picture in widths, with its air

const parts: Part[] = [];
const put = (t: string, x: number, foot: number, o: { h?: number; b?: number; w?: number; r?: number; c?: "ink" | "strong"; mid?: number; above?: number; live?: true; late?: number }) => {
  const w = o.w ?? 400, [l, r, b, u] = inkOf(t, w), s = o.h ? o.h / (u - b) : (o.b ?? 10) / (r - l), side = o.r === 90 || o.r === -90;
  parts.push({ t, x, y: o.mid ?? foot + ((side ? r - l : u - b) * s) / 2, s, w, r: o.r ?? 0, c: o.c ?? "ink", above: o.above, live: o.live, late: o.late ?? Math.min(1, (foot + Math.abs(x - 501) * 0.25) / 330) });
};

for (const side of [-1, 1]) {
  const X = (x: number) => (side < 0 ? x : 1002 - x), R = (r: number) => (side < 0 ? r : -r);
  // the tower: its two edges, its cornice, the low shoulder outside
  put(side < 0 ? "[" : "]", X(38), 0, { h: 276, w: 170 });
  put(side < 0 ? "]" : "[", X(217), 0, { h: 276, w: 170 });
  put("–", X(128), 0, { b: 214, w: 210, mid: 282 });
  put("l", X(3), 0, { h: 186, w: 170 });
  put("–", X(15), 0, { b: 46, w: 300, r: R(-42), mid: 201 });
  put("–", X(258), 0, { b: 98, w: 260, r: R(33), mid: 204 });
  // its giant window: an o behind four columns, with rays
  put("O", X(118), 0, { b: 146, w: 420, mid: 196, above: 197 });
  put("*", X(118), 0, { b: 104, w: 220, c: "strong", mid: 206, above: 200, live: true });
  put("–", X(118), 0, { b: 152, w: 190, mid: 194 });
  for (let i = 0; i < 4; i++) put("l", X(56 + i * 41.3), 0, { h: 188, w: 250, live: true });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) put("#", X(76.6 + i * 41.3), 5 + j * 35, { h: 30, w: 100, c: "strong" });
  // the wing: one quarter of the circle, smaller the farther it is from the visitor
  const N = 13, HIGH = 178, EYE = 47, DEEP = 1.74;
  for (let i = 0; i < N; i++) {
    const a = (i / (N - 0.5)) * (Math.PI / 2), k = 1 / (1 + DEEP * Math.sin(a)), x = 501 - 192 * Math.cos(a) * (0.35 + 0.65 * k), foot = EYE * (1 - k), top = EYE + (HIGH - EYE) * k;
    put("l", X(x), foot, { h: top - foot, w: 270, live: true });
    const b = ((i + 1) / (N - 0.5)) * (Math.PI / 2), k2 = 1 / (1 + DEEP * Math.sin(b)), x2 = 501 - 192 * Math.cos(Math.min(b, Math.PI / 2)) * (0.35 + 0.65 * k2), gap = x2 - x;
    if (gap > 4 && i < N - 1) {
      const foot2 = EYE * (1 - (k + k2) / 2), tall = (top - foot) * 0.3;
      if (gap > 9) put("n", X((x + x2) / 2), foot2, { h: Math.min(tall, gap * 1.05), w: 400 });
      const t2 = EYE + (HIGH - EYE) * k2;
      put("–", X((x + x2) / 2), 0, { b: Math.hypot(gap, top - t2) * 1.12, w: 600, r: R((Math.atan2(top - t2, gap) * 180) / Math.PI), mid: (top + t2) / 2 + 3 });
      if (i > 3) put("^", X((x + x2) / 2), (top + t2) / 2 + 7, { b: Math.max(11, gap * 0.8), w: 900 });
    }
  }
  // at the front: a gate post, and a lamp
  put("I", X(384), -14, { h: 66, w: 900 });
  put("–", X(384), 0, { b: 34, w: 700, mid: 56 });
  put("!", X(340), -14, { h: 142, w: 260, r: 180, c: "strong", live: true });
}
/** Those who go past: an i is a person. */
const WALKERS = [[0, 27, 34], [190, 24, -27], [420, 29, 30], [610, 23, -33], [860, 26, 26]];
const BRICKS = ["Oklahoma State University", "Spears School of Business", "School of Marketing and International Business", "316 Business Building"];

const back = (k: number) => { const c = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.2 * c * c * c + 1.2 * c * c; };

export const FALLS = 0.4; // seconds in which it lies down, when it is pressed, before it stands up again
/** `built` are the seconds since the building began to set itself, below 0 while the one before it lies down; `box` is the room that the page gives it, its lower edge the ground. */
export function drawSpears(g: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, built: number, t: number, inks: Inks, night: boolean) {
  const unit = Math.min(box.w / 1002, box.h / 330), left = box.x + (box.w - 1002 * unit) / 2, ground = box.y + box.h - 15 * unit;
  const X = (x: number) => left + x * unit, Y = (y: number) => ground - y * unit;
  const ink = css(inks.ink), strong = css(inks.strong);
  g.save();
  g.beginPath(); g.rect(0, box.y - 60, innerWidth, box.h + 60); g.clip();

  // the sun, an o; by night the moon, a (
  const down = built < 0 ? (-built / FALLS) ** 2 * (3 + (2 * built) / FALLS) : 0, stand = (late: number, long: number) => (built < 0 ? down : back((built - late) / long));
  const sky = stand(0.7, 0.8), rise = Math.sin(t * 0.09) * 26;
  g.fillStyle = strong;
  if (sky > 0.01) drawSign(g, night ? "(" : "o", X(501 + Math.cos(t * 0.07) * 90), Y(226 + rise - (1 - sky) * 190), (night ? 120 : 150) * unit * sky, night ? 700 : 900, night ? 24 : 0);

  // the bricks are the address, in the smallest type
  const size = 9.4 * unit, wall = built < 0 ? down : Math.min(1, Math.max(0, (built - 0.5) / 0.7));
  if (wall > 0 && size > 5) {
    g.fillStyle = css(inks.ink, 0.85);
    g.font = `400 ${size}px ${FACE}`;
    g.textBaseline = "alphabetic";
    for (const tower of [48, 788]) {
      g.save();
      g.beginPath();
      g.rect(X(tower), Y(268), 160 * unit, 268 * unit);
      g.rect(X(tower + 4), Y(196), 152 * unit, 196 * unit);
      g.arc(X(tower + 80 - (tower > 500 ? 4 : 10)), Y(196), 77 * unit, Math.PI, 0);
      g.clip("evenodd");
      const rows = Math.floor(268 / 11.5);
      for (let i = 0; i < rows * wall; i++) {
        const line = `${BRICKS[i % 4]} ${BRICKS[(i + 1) % 4]} `;
        g.fillText(line + line, X(tower) - ((i * 37) % 90) * unit - (t * 2.2 * (i % 2 ? 1 : 0.6)) % (40 * unit), Y(4 + i * 11.5));
      }
      g.restore();
    }
  }

  let last = "";
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], k = stand(p.late * 0.9, 0.6);
    if ((built >= 0 && built < p.late * 0.9) || k <= 0.01) continue;
    // each letter stands up out of the line on the ground; a light goes along the columns
    const light = p.live ? Math.pow(Math.max(0, Math.sin(p.x * 0.0062 - t * 0.75)), 6) : 0;
    const color = p.c === "strong" && (night || p.t !== "#") ? strong : ink;
    if (color !== last) { g.fillStyle = color; last = color; }
    if (p.above !== undefined) {
      g.save();
      g.beginPath(); g.rect(X(p.x - 120), Y(330), 240 * unit, (330 - p.above) * unit); g.clip();
    }
    drawSign(g, p.t, X(p.x), Y(p.y * k), p.s * unit * (0.3 + 0.7 * k), Math.min(900, p.w + light * 330), p.r + (1 - k) * (i % 2 ? 50 : -50));
    if (p.above !== undefined) { g.restore(); last = ""; }
  }
  WALKERS.forEach(([from, tall, speed], i) => {
    const x = (((from + t * speed) % 1120) + 1120) % 1120 - 60, step = Math.abs(Math.sin(t * Math.abs(speed) * 0.19)), k = stand(1.3 + i * 0.08, 0.5);
    if (k <= 0.01) return;
    g.fillStyle = i === 2 ? strong : ink;
    drawSign(g, "i", X(x), Y(-13 + (tall / 2) * k + step * 3.4), (tall * 1.4 * unit) * k, 900, Math.sign(speed) * 5);
  });
  g.restore();
}
