/* The fields of running type: rows of very large beside very small letters. On Home and Publications they lie along the stem of the letter; on Teaching and
   Contact they are straight and fill the room around the signs. */
import { edgeOf, phone, type Inks, type Pose, type Rgb } from "./letters";
import { FACE, faceReady } from "./signs";
import { PAPERS, type Words } from "./words";

export const ALPHABET = "abcdefghijklmnopqrstuvwxyz1234567890&?!";
/* size, weight, speed in px a second */
const ROWS: [number, number, number][] = [
  [15, 400, 5], [15, 400, 5], [15, 400, 5], [58, 800, -9], [15, 500, 6], [15, 400, 6], [30, 200, -7], [15, 400, 5], [15, 400, 5], [92, 100, 8],
  [15, 600, -6], [15, 400, -6], [44, 900, 7], [15, 400, 5], [15, 400, 5], [15, 400, 5], [72, 300, -8], [15, 400, 5], [15, 400, 5], [30, 700, 6],
];
export const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

const roll = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
const widths = new Map<string, number>();
const widthOf = (g: CanvasRenderingContext2D, font: string, text: string) => {
  const key = font + text;
  let v = widths.get(key);
  if (v === undefined) {
    g.font = font; // whoever asks may still have the font of another row
    v = g.measureText(text).width;
    if (widths.size > 900 || !faceReady()) widths.clear();
    widths.set(key, v);
  }
  return v;
};
/* To draw every letter of every row anew 60 times a second is too much for a weak computer. So a row is one long picture of its words, made once, one row in
   each frame while everything stands still, two while a paper is open and the rows wait for them. */
const strips = new Map<string, HTMLCanvasElement>(), HEAD = 1.05, TALL = 1.4;
let used = 0;
export function stripOf(g: CanvasRenderingContext2D, font: string, size: number, text: string, color: string, make = true): HTMLCanvasElement | null {
  const d = Math.min(2, g.getTransform().a ? Math.hypot(g.getTransform().a, g.getTransform().b) : 1), key = `${font}|${color}|${d.toFixed(2)}|${text}`, had = strips.get(key);
  if (had) return had;
  const long = widthOf(g, font, text);
  if (!make || !faceReady() || long * d > 8000) return null;
  const c = document.createElement("canvas"), k = c.getContext("2d")!;
  c.width = Math.ceil(long * d) + 2; c.height = Math.ceil(size * TALL * d);
  k.scale(d, d); k.font = font; k.fillStyle = color; k.fillText(text, 0, size * HEAD);
  used += c.width * c.height;
  if (used > 24e6) { strips.clear(); used = c.width * c.height; }
  strips.set(key, c);
  return c;
}
/** One row between two places, as many times as it takes; `shift` pushes it. */
function setRow(g: CanvasRenderingContext2D, font: string, text: string, y: number, from: number, to: number, walked: number, strip?: { size: number; color: string }) {
  const line = text + "   ", long = widthOf(g, font, line), drawn = strip && stripOf(g, font, strip.size, line, strip.color, false);
  if (drawn) {
    for (let x = from - long + ((((walked - from) % long) + long) % long); x < to; x += long) if (x + long > from) g.drawImage(drawn, x, y - strip.size * HEAD, long, strip.size * TALL);
    return;
  }
  for (let x = from - long + ((((walked - from) % long) + long) % long); x < to; x += long) if (x + long > from) g.fillText(line, x, y);
}

/** The words of the rows: those of one paper, or of all of them. */
export const lineOf = (i: number, large: boolean, one: Words | null) => {
  const often = (x: string) => (x.length < 12 ? Array(6).fill(x).join("   ") : x); // a short word many times in one picture
  // a forthcoming paper has no year yet: its journal stands there once more
  if (one) return large ? [one.title, often(one.year || one.venue || one.title), often(one.venue || one.title)][i % 3] : [one.title, one.venue, one.year].filter(Boolean).join("   ");
  return large ? (i % 2 ? ALPHABET : PAPERS[i % PAPERS.length].title) : PAPERS[(i * 5) % PAPERS.length].title + "   " + PAPERS[(i * 5 + 3) % PAPERS.length].title;
};
/** A row whose words change: the old ones leave along their own line, whole, to the side to which the row goes, and the new ones follow behind them. `k` goes from 0
    to 1. Never do two texts lie on one another: behind the last old letter the new row begins with a whole word. */
function pushRow(g: CanvasRenderingContext2D, font: string, old: string, next: string, y: number, from: number, to: number, walked: number, k: number, right: boolean, strip?: { size: number; color: string }) {
  const a = old + "   ", b = next + "   ", la = widthOf(g, font, a), lb = widthOf(g, font, b), mod = (v: number, m: number) => ((v % m) + m) % m;
  const set = (line: string, x: number, long: number) => {
    const drawn = strip && stripOf(g, font, strip.size, line, strip.color, false);
    if (drawn) g.drawImage(drawn, x, y - strip.size * HEAD, long, strip.size * TALL); else g.fillText(line, x, y);
  };
  // the edge of the old row: the beginning of its first line in sight, or the end of its last one
  const first = from - mod(from - walked, la), last = to + mod(walked - to, la), edge = right ? first + (to - first) * k : last - (last - from) * k;
  if (right) for (let x = edge; x < to; x += la) set(a, x, la); else for (let x = edge - la; x + la > from; x -= la) set(a, x, la);
  const way = right ? (k - 1) * (to - first) : (1 - k) * (last - from), gap = widthOf(g, font, "   ");
  for (let x = from - lb + mod(walked + way - from, lb); x < to; x += lb) {
    if (x + lb <= from || (right ? x >= edge : x + lb <= edge)) continue;
    if (right ? x + lb <= edge : x >= edge) { set(b, x, lb); continue; }
    // the line that meets the edge shows only its whole words
    const words = next.split(" ");
    if (right) {
      while (words.length && x + widthOf(g, font, words.join(" ")) + gap > edge) words.pop();
      if (words.length) g.fillText(words.join(" "), x, y);
    } else {
      while (words.length && x + lb - widthOf(g, font, words.join(" ") + "   ") < edge) words.shift();
      if (words.length) g.fillText(words.join(" "), x + lb - widthOf(g, font, words.join(" ") + "   "), y);
    }
  }
}

let angleWas = 0;
/** Whether every row in sight stands on its new words and has its picture, so that the rows can turn without a halt. */
export const rowsReady = { yes: false };
export type Field = { one: Words | null; was: Words | null; age: number; hurry: boolean; /** the ring grows or shrinks: nothing is made ready meanwhile */ wait: boolean };

/** Rows of titles, parallel to the stem: beyond it, or on the side of the ring, where they leave the ring and the page's text free. When another paper
    comes, its words push the old ones out of each row, one row after another. */
export function drawRows(g: CanvasRenderingContext2D, p: Pose, t: number, inks: Inks, w: number, h: number, turn: number, field: Field) {
  const { stem, ring, rows: { gap, on, side } } = p;
  if (on < 0.02) return;
  const edge = phone(w) ? w : edgeOf(w), reach = Math.hypot(w, h), right = side < 0 ? edge : w;
  g.save();
  if (side < 0) {
    g.beginPath();
    g.rect(0, 0, edge, h);
    g.arc(ring.x, ring.y, ring.r + ring.w / 2 + 12, 0, 7);
    g.clip("evenodd");
  }
  const angle = stem.phi - side * (Math.PI / 2), cos = Math.cos(angle), sin = Math.sin(angle);
  const turns = Math.abs(angle - angleWas) > 2e-4;
  angleWas = angle;
  let spare = turns || field.wait || field.age <= 0.6 ? 0 : field.hurry ? 2 : 1, missing = field.age <= 0.6;
  g.translate(stem.x, stem.y);
  g.rotate(angle);
  g.textBaseline = "alphabetic";
  let y = side < 0 ? -gap : gap;
  for (let i = 0; i < 60; i++) {
    const [size, weight, speed] = ROWS[i % ROWS.length];
    y += size * (size > 20 ? 0.98 : 1.42);
    if (y > reach) break;
    // a row that stands upright is never cut by the edge of the text's column
    const alpha = side < 0 && stem.x + y + size * 0.3 > edge ? on * Math.min(1, turn * 1.5) : on;
    // where this row is inside the window: nothing is set outside it
    let from = -reach, to = reach;
    const cut = (start: number, step: number, low: number, high: number) => {
      if (Math.abs(step) < 1e-4) { if (start < low || start > high) to = from; return; }
      const a = (low - start) / step, b = (high - start) / step;
      from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b));
    };
    cut(stem.x - y * sin, cos, -size, right + size); cut(stem.y + y * cos, sin, -size, h + size);
    const font = `${weight} ${size}px ${FACE}`, k = Math.min(1, Math.max(0, (field.age - i * 0.012) / 0.5)), color = css(size === 44 ? inks.strong : inks.ink), strip = { size, color }, words = lineOf(i, size > 20, field.one);
    if (to <= from || alpha < 0.02) {
      // out of sight now, but the ring grows and the rows move when a paper opens
      if (spare > 0 && y < reach * 0.8 && !stripOf(g, font, size, words + "   ", color, false) && stripOf(g, font, size, words + "   ", color)) spare--;
      continue;
    }
    g.font = font;
    g.fillStyle = color;
    if (!turns && !stripOf(g, font, size, words + "   ", color, false)) {
      if (spare > 0) { if (stripOf(g, font, size, words + "   ", color)) spare--; } else missing = true;
    }
    g.globalAlpha = alpha;
    if (k < 1 && field.was !== field.one) pushRow(g, font, lineOf(i, size > 20, field.was), words, y, from, to, t * speed, roll(k), speed > 0, strip);
    else setRow(g, font, words, y, from, to, t * speed, strip);
  }
  if (!turns) rowsReady.yes = !missing;
  g.restore();
}

/** Straight rows in a room. `text` gives the words of a row, large or small, now and before the last change; `age` are the seconds since that. */
export function drawField(g: CanvasRenderingContext2D, room: { x: number; y: number; w: number; h: number }, text: (i: number, large: boolean, before: boolean) => string, age: number, t: number, on: number, inks: Inks, first = 0, scale = 1) {
  if (on < 0.02 || room.h < 12) return;
  g.save();
  g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip();
  g.textBaseline = "alphabetic";
  let y = room.y, spare = 1;
  for (let i = first; i < first + 80; i++) {
    let [size, weight, speed] = ROWS[i % ROWS.length];
    if (size > 20) size *= scale;
    if (y + size * 1.2 > room.y + room.h) { if (y + 21 > room.y + room.h) break; [size, weight, speed] = [15, 400, 5]; }
    y += size * (size > 20 ? 0.98 : 1.42);
    const font = `${weight} ${size}px ${FACE}`, large = size > 20, k = Math.min(1, Math.max(0, (age - (i - first) * 0.014) / 0.7)), walked = i * 173 + t * speed * 1.6;
    g.font = font;
    const color = css(ROWS[i % ROWS.length][0] === 44 && large ? inks.strong : inks.ink), strip = { size, color }, words = text(i, large, false);
    g.fillStyle = color;
    g.globalAlpha = on;
    if (k < 1) pushRow(g, font, text(i, large, true), words, y, room.x, room.x + room.w, walked, roll(k), speed > 0, strip);
    else {
      if (spare && !stripOf(g, font, size, words + "   ", color, false) && stripOf(g, font, size, words + "   ", color)) spare--;
      setRow(g, font, words, y, room.x, room.x + room.w, walked, strip);
    }
  }
  g.restore();
}

/** One letter that stands at an angle of its own, by its middle on the line: a picture of it, made once at twice its size. */
const letters = new Map<string, HTMLCanvasElement>();
export function glyph(g: CanvasRenderingContext2D, font: string, size: number, ch: string, wide: number, color: string) {
  const key = font + color + ch, w = Math.ceil(wide + size * 0.4), h = Math.ceil(size * TALL);
  let c = letters.get(key);
  if (!c) {
    if (letters.size > 400) letters.clear();
    c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
    const k = c.getContext("2d")!;
    k.scale(2, 2); k.font = font; k.fillStyle = color; k.textAlign = "center"; k.fillText(ch, w / 2, size * HEAD);
    if (faceReady()) letters.set(key, c);
  }
  g.drawImage(c, -w / 2, -size * HEAD, w, h);
}
