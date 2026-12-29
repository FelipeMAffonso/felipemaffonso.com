import { DEEP, FLOOR, ONE, PALE, PALE2, TWO, between, type Picture, type Scene, type Tone } from "./bodies";
import { during, go, hop, jump, mix, wave } from "./moves";

/* THE SCENES of the pages that are not the list of papers. A scene has no end: it goes on by s.r, the page tells it which of its parts is in view (s.w), how
   far down one is (s.far), and when somebody pressed it (s.hit, seconds). */
const F = FLOOR, PI = Math.PI;
const scene = (draw: (s: Scene) => void): Picture => ({ near: [500, 500, 1000], draw });

/** TEACHING. A board on its stand. It has another picture for each part of the page: a curve that is drawn dot by dot, the medals of the awards, the
    courses line by line, and the comments as what is said in class. */
const medal = (s: Scene, x: number, y: number, r: number, tone: Tone) => { s.ball(x, y, r, tone); s.ring(x, y, r * 0.84, 0.88, PALE2); s.star(x, y, r * 0.6, 5, 0.42, PALE2, { grain: 0.2 }); };
export const teaching = scene((s) => {
  const [all, awards, courses, words] = s.w, r = s.r, W = 900, H = 540, hit = Math.min(s.hit, 9), beat = (s.t + 2) % 7.2;
  s.shade(500, 760);
  for (const i of [-1, 1]) { s.line(500 + i * 300, 560, 500 + i * 372, F, 24, s.ink); s.ball(500 + i * 372, F - 14, 19, s.ink); }
  s.at(500, 358 - hop(hit, 0, 0.5) * 22, () => {
    s.bar(0, 0, W, H, s.night ? DEEP : ONE, { top: 0.07, way: 1.1 });
    s.bar(0, 0, W - 52, H - 52, s.night ? [0.34, 0.5] : [0.3, 0.47], { top: 0.05, way: 0.9, grain: 0.7 });
    s.bar(0, H / 2 + 8, W * 0.86, 22, TWO, { top: 0.6, way: 0 }); s.bar(-210, H / 2 - 10, 84, 17, PALE, { top: 0.6, grain: 0.2 }); s.bar(-104, H / 2 - 10, 52, 17, PALE2, { top: 0.6, grain: 0.2 });
    // a curve of dots that is drawn, and that runs on
    if (all > 0.02) for (let i = 0; i < 17; i++) { const k = i / 16, drawn = go(beat, k * 1.7, k * 1.7 + 0.25) * (1 - go(beat, 6.7, 7.1)), y = 150 - 290 * (1 / (1 + Math.exp(-(k - 0.5) * 8))) + Math.sin(r * 1.3 + i * 0.6) * 5; s.ball(-364 + k * 728, y, 18 * drawn * all, i % 4 ? PALE2 : PALE, { grain: 0.2 }); if (i % 4 === 2) s.bar(-364 + k * 728, (y + 196) / 2 + 16, 58, Math.max(1, (180 - y) * drawn * all), between(PALE2, TWO, k), { top: 0.2, way: 1.57 }); }
    // the awards: two medals come down in front of it
    if (awards > 0.02) for (const i of [0, 1]) { const k = jump(awards, 0.05 + i * 0.16, 0.6), a = Math.sin(r * 1.3 + i * 1.4) * 0.09 + Math.sin(hit * 9) * Math.exp(-hit * 1.6) * 0.3; s.at(-196 + i * 392, -400 + (1 - k) * -520, () => { s.line(-48, 0, 0, 250, 36, i ? ONE : TWO); s.line(48, 0, 0, 250, 36, i ? TWO : ONE); medal(s, 0, 384, 142, i ? TWO : [0.1, 0.36]); }, a); }
    // the courses: one line for each, written one after another
    if (courses > 0.02) for (let i = 0; i < 14; i++) { const k = go(courses, 0.1 + i * 0.05, 0.3 + i * 0.05), col = i % 2, y = -192 + Math.floor(i / 2) * 62, w = (208 + ((i * 53) % 124)) * k, on = Math.floor((r * 1.6) % 14) === i ? 1 : 0; s.ball(-376 + col * 398, y, 16 * k, on ? TWO : PALE2, { grain: 0.2 }); s.bar(-344 + col * 398 + w / 2, y, w, 21 + on * 9, on ? PALE2 : PALE, { top: 1, way: 0, grain: 0.2 }); }
    // the comments: three bubbles, in each a line or two
    if (words > 0.02) for (const [i, x, y, w, h, side] of [[0, -190, -112, 420, 190, -1], [1, 206, 6, 396, 184, 1], [2, -176, 128, 350, 142, -1]] as const) {
      const k = jump(words, 0.05 + i * 0.13, 0.6), tone: Tone = i === 1 ? PALE2 : i ? [0.88, 0.7] : PALE;
      s.at(x, y + wave(r, 1.2, i * 1.9) * 9, () => { s.slab(side * w * 0.26, h * 0.5 + 24, 92, 74, 0.02, side * 34, tone, { turn: PI, way: 1.57 }); s.bar(0, 0, w, h, tone, { top: 0.6, way: 1, grain: 0.3 }); for (let j = 0; j < 2; j++) s.bar(-w * (0.04 + j * 0.09), -26 + j * 46, w * (0.62 - j * 0.18), 18, i === 1 ? TWO : DEEP, { top: 1, way: 0 }); }, wave(r, 0.9, i) * 0.012, Math.max(0.01, k));
    }
  }, Math.sin(r * 0.8) * 0.006);
});

/** CV. An hour of sand: as one goes down the pages, the years run from its upper half into the lower one and lie there in layers. Day and night go
    around it. A press turns it over once. */
export const cv = scene((s) => {
  const r = s.r, k = Math.min(0.94, 0.1 + s.far * 0.84), hit = Math.min(s.hit, 9), over = go(hit, 0, 0.8) * Math.PI * 2 + Math.sin(Math.max(0, hit - 0.8) * 9) * Math.exp(-Math.max(0, hit - 0.8) * 3) * 0.09 * (hit < 5 && hit > 0.8 ? 1 : 0), CX = 500, CY = 442;
  const day = (r / 26) % 1, a = Math.PI * (1 + day), night = (day + 0.5) % 1, b = Math.PI * (1 + night);
  s.ball(CX + Math.cos(a) * 455, 660 + Math.sin(a) * 520, 66, [0.92, 0.68], { loose: 1 - Math.min(1, day * 9, (1 - day) * 9), light: [0, 0] });
  s.ring(CX + Math.cos(b) * 455, 660 + Math.sin(b) * 520, 46, 0.62, ONE, { loose: 1 - Math.min(1, night * 9, (1 - night) * 9) });
  s.shade(CX, 440);
  s.at(CX, CY - Math.sin(Math.min(1, hit / 0.8) * Math.PI) * 40, () => {
    for (const i of [-1, 1]) s.bar(i * 214, 0, 22, 660, s.night ? PALE : DEEP, { top: 1, way: 0 });
    s.hour(0, 0, 350, 640, 1 - k, k);
    for (const i of [-1, 1]) { s.bar(0, i * 336, 500, 40, i < 0 ? ONE : TWO, { top: 0.5, way: 0.2 }); s.bar(0, i * 304, 380, 24, i < 0 ? TWO : ONE, { top: 0.5, way: 0.2 }); }
  }, over + Math.sin(r * 0.7) * 0.006, 1.06);
});

/** CONTACT. The Spears School of Business: two brick towers with a round window over four columns, and between them the curved wing with its columns, the
    slate roof and the dormers; two posts and a lamp in front. A letter flies to the door, and the lights go on from there outward. */
const top = (u: number) => 610 - 104 * Math.abs(u) ** 2.1, low = (u: number) => 762 + 38 * u * u, across = (u: number) => 500 + 246 * Math.sign(u) * Math.abs(u) ** 0.86;
const slope = (u: number) => Math.atan((top(u + 0.05) - top(u - 0.05)) / (across(u + 0.05) - across(u - 0.05)));
export const contact = scene((s) => {
  const r = s.r, t = r % 13, hit = Math.min(s.hit, 9), wall: Tone = s.night ? [0.68, 0.53] : [0.8, 0.6], stone: Tone = s.night ? [0.9, 0.78] : [0.99, 0.88], slate = s.night ? ([0.36, 0.5] as Tone) : ([0.36, 0.52] as Tone);
  const lit = (x: number, y: number) => { const far = Math.hypot(x - 500, y - 740) / 420; return Math.max(during(t, 6.6 + far * 1.3, 10.6 + far * 1.1, 0.25), during(hit, far * 0.6, 2.4 + far * 0.6, 0.15), s.night ? 0.55 + 0.45 * Math.sign(wave(r, 0.4, x * 0.7 + y)) : 0); };
  const pane = (x: number, y: number, w: number, h: number, o = {}) => { const k = lit(x, y); s.bar(x, y, w, h, k > 0.5 ? [0.14, 0.04] : [0.3, 0.5], { top: 0.05, way: 1.2, grain: 0.3, ...o }); };
  // clouds, or stars
  if (s.night) for (let i = 0; i < 9; i++) s.star(70 + ((i * 263) % 860), 70 + ((i * 127) % 280), 9 + 6 * Math.max(0, wave(r, 1.7, i * 2)), 4, 0.25, PALE2); else for (let i = 0; i < 3; i++) { const x = ((i * 430 + r * (9 + i * 3)) % 1300) - 150, y = 120 + i * 84; s.dust(x, y, 150, 44, PALE, 0.95); s.dust(x + 60, y - 26, 90, 50, PALE, 0.95); }
  // the building stands a little inside the stage, so that both ends of its ground are seen
  const IN = 0.94;
  s.at(500 * (1 - IN), F * (1 - IN), () => {
  // the wing: roof, wall, windows, dormers, then the columns in front
  for (let i = 0; i < 13; i++) { const u = (i - 6) / 6.2, x = across(u), y = top(u), w = 46 + 10 * Math.abs(u); s.bar(x, y - 20 + 6 * u * u, w + 6, 54, slate, { top: 0, low: 0, way: 1.57, turn: slope(u) }); }
  for (let i = 0; i < 13; i++) { const u = (i - 6) / 6.2, x = across(u), y = top(u), b = low(u), w = 46 + 10 * Math.abs(u); s.bar(x, (y + b) / 2, w, b - y, wall, { top: 0, low: 0, way: 1.57 }); }
  for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.3, x = across(u), y = top(u) - 34 - 12 * hop(hit, i * 0.06, 0.4 + i * 0.06); s.triangle(x, y - 24, 36, 18, slate); s.bar(x, y, 26, 30, stone, { top: 0.05 }); pane(x, y + 2, 15, 20); }
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.6, x = across(u), y = top(u), b = low(u), h = b - y; pane(x, y + h * 0.3, 17 + 5 * Math.abs(u), h * 0.24); if (i !== 4) pane(x, y + h * 0.74, 17 + 5 * Math.abs(u), h * 0.26); }
  s.bar(500, 734, 38, 62, stone, { top: 0.1 }); pane(500, 738, 24, 52);
  for (let i = 0; i < 13; i++) { const u = (i - 6) / 6.2, x = across(u), y = top(u), b = low(u), w = 46 + 10 * Math.abs(u); s.bar(x, y + 8, w + 5, 15 + 4 * u * u, stone, { top: 0, way: 1.57, turn: slope(u) }); s.bar(x, y + (b - y) * 0.54, w + 2, 7, stone, { top: 0, way: 1.57 }); }
  for (let i = 0; i < 12; i++) { const u = (i - 5.5) / 6, x = across(u), y = top(u), b = low(u); s.bar(x, (y + b) / 2 + 4, 9 + 5 * Math.abs(u), b - y - 4, stone, { top: 0.1, way: 0 }); }
  // the towers
  for (const k of [-1, 1]) {
    const x = 500 + k * 345;
    s.bar(x - k * 122, 700, 60, 200, wall, { top: 0, way: 0.2 }); s.bar(x + k * 118, 716, 46, 168, wall, { top: 0, way: 0.2 });
    s.line(x - k * 104, 588, x - k * 154, 628, 14, stone); s.line(x + k * 104, 616, x + k * 142, 646, 12, stone);
    s.bar(x, 606, 214, 388, wall, { top: 0, low: 0, way: 0.5 }); s.bar(x, 408, 232, 22, stone, { top: 0.2, way: 1.57 });
    s.bar(x, 506, 160, 150, stone, { top: 1, low: 0, way: 0.6 }); pane(x, 520, 124, 116, { top: 1, low: 0 });
    for (const a of [-0.9, 0, 0.9]) s.line(x, 574, x + Math.sin(a) * 60, 574 - Math.cos(a) * 60, 5, stone);
    pane(x, 692, 136, 214); for (let i = 0; i < 3; i++) s.bar(x, 640 + i * 46, 136, 4, stone, { top: 0 });
    for (let i = 0; i < 4; i++) s.bar(x + (i - 1.5) * 43, 690, 14, 218, stone, { top: 0.1, way: 0 });
    s.bar(x, 576, 172, 18, stone, { top: 0.1, way: 1.57 });
  }
  s.bar(500, F + 10, 960, 22, stone, { top: 0.3, way: 1.57 });
  s.bar(500, F + 70, 1000, 104, s.night ? [0.42, 0.52] : [0.34, 0.5], { top: 0.2, way: 1.57 }); s.at(500, F + 72, () => s.light(0, -52, 330, 106, stone, 1, { grain: 0.5 }, 0.42));
  // the lamp and the posts
  const on = s.night ? 1 : during(t, 6.2, 11, 0.2);
  if (on > 0.05) s.dust(250, 588, 80 * on, 80 * on, PALE2, 0.7);
  s.line(250, 616, 250, F + 60, 10, s.ink); s.ball(250, 594, 20, on > 0.5 ? [0.99, 0.9] : s.ink, { light: [0, 0] }); s.triangle(250, 566, 46, 18, s.ink);
  for (const k of [-1, 1]) { const x = 500 + k * 128; s.bar(x, F + 24, 50, 100, wall, { top: 0.05, way: 0.3 }); s.bar(x, F - 6, 52, 26, stone, { top: 0.1 }); s.bar(x, F - 32, 62, 14, stone, { top: 0.2 }); s.bar(x, F + 74, 64, 14, stone, { top: 0.2 }); }
  // a letter comes by itself and goes to the door; nobody stands before the building, because nobody is as tall as it
  const f = Math.min(1, Math.max(0, (t - 1.4) / 4.9)), fly = f * f * (3 - 2 * f), x = mix(850, 500, fly) + Math.sin(f * 7.4) * 80 * (1 - f), y = mix(200, 738, fly ** 1.4) + Math.sin(t * 4) * 12 * (1 - f);
  if (f > 0 && f < 1) s.at(x, y, () => {
    for (const k of [-1, 1]) s.leaf(k * 50, -26, 30, 74, stone, { turn: k * (0.95 + Math.sin(r * 17) * 0.5), grain: 0.25 });
    s.bar(0, 0, 100, 66, stone, { top: 0.1, grain: 0.12 }); s.line(-46, -28, 0, 8, 6, s.ink); s.line(46, -28, 0, 8, 6, s.ink); s.ball(0, 10, 9, wall);
  }, Math.sin(f * 9) * 0.16 * (1 - f), mix(1.3, 0.3, fly ** 1.6), 1 - Math.min(1, f * 7, (1 - f) * 12));
  }, 0, IN);
});
