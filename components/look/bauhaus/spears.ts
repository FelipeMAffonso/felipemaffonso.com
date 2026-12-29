/* The Spears building made of the shapes of the eleven players, and of nothing else: boards, discs, half discs, a quarter. Seen from the front: two brick towers with
   their round windows, and between them the half circle of columns. Its boards come in from the sides, as in the Mechanical Ballet. Measured in thousandths of
   its width, from the ground up. */
import type { Ink, Kind } from "./players";
import { ease } from "./players";
import { outline } from "./shape";

type Tone = Ink | "paper";
type Part = { k: Kind; c: Tone; x: number; y: number; w: number; h: number; r: number; late: number; /** the pane of a window: lit in turn */ pane?: number; column?: true };
const parts: Part[] = [];
const put = (k: Kind, c: Tone, x: number, foot: number, w: number, h: number, late: number, o: Partial<Part> = {}) => parts.push({ k, c, x, y: foot + h / 2, w, h, r: 0, late, ...o });

for (const side of [-1, 1]) {
  const X = (x: number) => (side < 0 ? x : 1000 - x);
  put("board", "black", X(16), 0, 36, 186, 0.5); // the low shoulder outside
  put("quarter", "black", X(247), 150, 62, 62, 0.62, { r: side < 0 ? 0 : -90 }); // the roof that comes down to the columns
  put("board", "red", X(127), 0, 182, 272, 0.2); // the tower
  put("board", "black", X(127), 272, 206, 15, 0.75);
  put("board", "paper", X(127), 0, 132, 186, 0.45); // its giant window
  put("half", "paper", X(127), 186, 156, 78, 0.6);
  put("half", "blue", X(127), 190, 118, 59, 0.8, { pane: 4 });
  for (let i = 0; i < 4; i++) put("board", "blue", X(127) + (i - 1.5) * 32, 0, 21, 178, 0.7 + i * 0.06, { pane: i });
  // the wing: a quarter of the circle, the lower the farther it is from the visitor
  const N = 9;
  for (let i = 0, x = 256; i < N; i++) {
    const far = Math.sin((i / (N - 0.6)) * (Math.PI / 2)), k = 1 / (1 + 1.7 * far), w = 44 * Math.pow(k, 0.85), foot = 44 * (1 - k), top = 46 + 150 * k;
    put("board", "black", X(x + w * 0.31), foot, w * 0.62, top - foot, 0.5 + i * 0.05, { column: true });
    if (i > 2) put("half", "yellow", X(x + w * 0.31), top + 3, w * 0.62, w * 0.31, 1 + i * 0.05);
    x += w;
  }
  put("board", "red", X(392), -14, 34, 58, 1); // the gate post
  put("half", "yellow", X(392), 44, 34, 17, 1.15);
  put("board", "black", X(340), -14, 6, 128, 1.05); // a lamp
  put("disc", "yellow", X(340), 114, 22, 22, 1.2);
}
const WALKERS: [number, number, Ink, Ink][] = [[40, 30, "blue", "red"], [230, -24, "yellow", "black"], [470, 26, "red", "blue"], [660, -32, "black", "yellow"], [880, 22, "blue", "yellow"]];

export const LEAVES = 0.5; // seconds in which it goes, when it is pressed, before it comes again
/** `built` are the seconds since the building began to set itself, below 0 while the one before it still goes; `box` is the room that the page gives it, its lower edge the ground. */
export function drawSpears(g: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, built: number, t: number, colors: Record<Tone, string>, night: boolean) {
  const unit = Math.min(box.w / 1000, box.h / 320), left = box.x + (box.w - 1000 * unit) / 2, ground = box.y + box.h - 14 * unit;
  const X = (x: number) => left + x * unit, Y = (y: number) => ground - y * unit;
  const one = (k: Kind, c: string, x: number, y: number, w: number, h: number, r = 0) => {
    g.save();
    g.translate(X(x), Y(y));
    if (r) g.rotate((r * Math.PI) / 180);
    g.fillStyle = c;
    outline(g, k, w * unit, h * unit);
    g.fill();
    g.restore();
  };
  g.save();
  g.beginPath(); g.rect(0, box.y - 40, innerWidth, box.h + 40); g.clip();
  // the sun behind the columns goes up and down; by night it is the half disc of the moon, which turns
  const gone = built < 0 ? ease(-built / LEAVES) : 0, set = (late: number, long: number) => (built < 0 ? gone : ease((built - late) / long));
  const up = set(0.9, 1), sun = 500 + Math.cos(t * 0.09) * 70, high = 60 + 150 * up + Math.sin(t * 0.13) * 24;
  if (night) one("half", colors.yellow, sun, high, 112 * up, 56 * up, -40 + Math.sin(t * 0.2) * 24);
  else one("disc", colors.yellow, sun, high, 128 * up, 128 * up);
  const beat = Math.floor(t / 1.1);
  for (const p of parts) {
    const k = set(p.late * 0.8, 0.75);
    if (k <= 0.001) continue;
    // each comes on its own height from the side on which it stands
    const from = p.x < 500 ? -160 : 1160, x = from + (p.x - from) * k;
    let c: Tone = p.c, h = p.h, y = p.y;
    if (p.pane !== undefined && (beat + p.pane + (p.x > 500 ? 3 : 0)) % 7 === 0) c = "yellow"; // on each beat a light goes on in another pane
    if (p.column) { const wave = Math.pow(Math.max(0, Math.sin(p.x * 0.012 - t * 0.9)), 8) * 9; h += wave; y += wave / 2; }
    one(p.k, colors[c], x, y, p.w, h, p.r);
  }
  one("board", colors.black, 500, -17, 4000, 6);
  // those who go past: a board with a disc for a head, on the beat
  WALKERS.forEach(([start, speed, body, head], i) => {
    const s = t * 0.9 + i * 0.37, n = Math.floor(s) + ease((s % 1) / 0.6), x = ((((start + n * speed) % 1100) + 1100) % 1100) - 50, k = set(1.5 + i * 0.1, 0.5), hop = Math.sin(Math.PI * Math.min(1, (s % 1) / 0.6)) * 5;
    if (k <= 0.01) return;
    one("board", colors[body], x, -14 + (15 + hop) * k, 11 * k, 30 * k);
    one("disc", colors[head], x, -14 + (37 + hop) * k, 13 * k, 13 * k);
  });
  g.restore();
}
