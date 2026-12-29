/* PARTS: what can stand on the stage. Everything is made of a few bodies of sand (a box, a ball, a ring, a triangle, a star, a leaf, a slab, a shadow, a
   light, the hour), and the things (things.ts) are put together from them. The stage is 1000 wide and 1000 high, and what stands on it stands at the
   height FLOOR. */
export const FLOOR = 800;
export const LONG = 17, MOST = 300;
export const BOX = 0, RING = 1, TRIANGLE = 2, STAR = 3, DUST = 4, LEAF = 5, HOUR = 6, LIGHT = 7, SLAB = 8;

/** two places on the way through the six colors of a paper: pale is at 0.12, bright at 0.35, dark at 0.51, the second bright one at 0.67, its pale one at 0.88 */
export type Tone = readonly [from: number, to: number];
export const ONE: Tone = [0.12, 0.5], TWO: Tone = [0.88, 0.5], ALL: Tone = [0.1, 0.92], PALE: Tone = [0.07, 0.31], PALE2: Tone = [0.96, 0.74], BRIGHT: Tone = [0.24, 0.4], BRIGHT2: Tone = [0.79, 0.62], DEEP: Tone = [0.4, 0.56];
export const between = (a: Tone, b: Tone, k: number): Tone => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** by night the dark middle of the colors would go into the dark ground, so a body stays a little away from it, on its own side */
const seen = ([a, b]: Tone): Tone => (a < 0.51 ? [Math.min(a, 0.43), Math.min(b, 0.435)] : [Math.max(a, 0.59), Math.max(b, 0.585)]);

export type More = {
  turn?: number; tone?: Tone; /** the way of the light in a flat body: 0 to the right, 1.57 down */ way?: number;
  /** from 0 to 1: it falls apart into sand */ loose?: number; /** where the light falls on a ball, from -1 to 1 */ light?: readonly [number, number];
  /** how coarse */ grain?: number; /** how dense, for dust and light */ dense?: number;
  /** how round the upper and the lower corners are, 0 to 1 */ top?: number; low?: number;
};

/** What one picture is drawn into: a list of bodies in the order in which they lie. */
export class Scene {
  list = new Float32Array(MOST * LONG);
  n = 0;
  /** the seconds that run on for ever */
  r = 0;
  /** the seconds since this picture stands here */
  t = 1;
  night = false;
  /** for the scenes of the pages: how much each part of the page is in view, the part itself, the seconds since the last press, how far down one is */
  w = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; part = 0; hit = 99; far = 0;
  private x = 0; private y = 0; private a = 0; private k = 1; private away = 0;
  /** near black by day and near white by night */
  get ink(): Tone { return this.night ? [0.1, 0.2] : [0.47, 0.55]; }
  begin(r: number) { this.n = 0; this.r = r; this.x = this.y = this.a = this.away = 0; this.k = 1; }
  /** everything in `draw` stands at this place, turned and scaled about it */
  at(x: number, y: number, draw: () => void, turn = 0, size = 1, away = 0) {
    const { x: x0, y: y0, a, k, away: w } = this, s = Math.sin(a), c = Math.cos(a);
    this.x = x0 + (c * x - s * y) * k; this.y = y0 + (s * x + c * y) * k; this.a = a + turn; this.k = k * size; this.away = 1 - (1 - w) * (1 - away);
    draw();
    this.x = x0; this.y = y0; this.a = a; this.k = k; this.away = w;
  }
  put(kind: number, x: number, y: number, w: number, h: number, p: number, q: number, ball: number, o: More) {
    const loose = 1 - (1 - this.away) * (1 - (o.loose ?? 0));
    if (this.n >= MOST || w * this.k < 0.4 || h * this.k < 0.4 || loose > 0.99) return;
    const s = Math.sin(this.a), c = Math.cos(this.a), i = this.n++ * LONG, l = this.list, [from, to] = this.night ? seen(o.tone ?? ONE) : o.tone ?? ONE, light = o.light ?? [-0.38, -0.48];
    l[i] = this.x + (c * x - s * y) * this.k; l[i + 1] = this.y + (s * x + c * y) * this.k; l[i + 2] = w * this.k; l[i + 3] = h * this.k;
    l[i + 4] = this.a + (o.turn ?? 0); l[i + 5] = kind; l[i + 6] = p; l[i + 7] = q;
    l[i + 8] = from; l[i + 9] = to; l[i + 10] = o.way ?? 1.2; l[i + 11] = ball;
    l[i + 12] = loose; l[i + 13] = light[0]; l[i + 14] = light[1]; l[i + 15] = o.grain ?? 0.42; l[i + 16] = o.dense ?? 1;
  }

  /* ---------- the bodies ---------- */
  ball(x: number, y: number, r: number, tone: Tone = ONE, o: More = {}) { this.put(BOX, x, y, r, r, 1, 1, 1, { ...o, tone }); }
  /** x, y is its middle; w and h are whole */
  bar(x: number, y: number, w: number, h: number, tone: Tone = ONE, o: More = {}) { this.put(BOX, x, y, w / 2, h / 2, o.top ?? 0.24, o.low ?? o.top ?? 0.24, 0, { ...o, tone }); }
  /** a line with round ends */
  line(x1: number, y1: number, x2: number, y2: number, thick: number, tone: Tone = ONE, o: More = {}) {
    const long = Math.hypot(x2 - x1, y2 - y1);
    this.put(BOX, (x1 + x2) / 2, (y1 + y2) / 2, (long + thick) / 2, thick / 2, 1, 1, 0, { way: 1.57, ...o, tone, turn: Math.atan2(y2 - y1, x2 - x1) });
  }
  /** `hole` from 0 to 1; `open` is half the angle that is there, from its top, 3.15 for all of it */
  ring(x: number, y: number, r: number, hole: number, tone: Tone = ONE, o: More & { open?: number; h?: number } = {}) { this.put(RING, x, y, r, o.h ?? r, hole, o.open ?? 3.15, 0, { ...o, tone }); }
  triangle(x: number, y: number, w: number, h: number, tone: Tone = ONE, o: More = {}) { this.put(TRIANGLE, x, y, w / 2, h / 2, 0, 0, 0, { ...o, tone }); }
  star(x: number, y: number, r: number, points: number, deep: number, tone: Tone = TWO, o: More = {}) { this.put(STAR, x, y, r, r, deep, points, 1, { light: [0, 0], ...o, tone }); }
  leaf(x: number, y: number, w: number, h: number, tone: Tone = ONE, o: More = {}) { this.put(LEAF, x, y, w / 2, h / 2, 0, 0, 0, { ...o, tone }); }
  /** the shadow of what stands on the floor; the higher a thing is, the wider and thinner */
  shade(x: number, w: number, up = 0, y = FLOOR) { const k = Math.min(1, Math.abs(up) / 500); this.put(DUST, x, y + 7, w * (0.62 + k * 0.4), 15 + w * 0.05, 0, 0, 0, { tone: this.night ? [0.52, 0.5] : [0.42, 0.54], dense: (this.night ? 0.95 : 0.85) * (1 - k * 0.8), grain: 0.3 }); }
  dust(x: number, y: number, w: number, h: number, tone: Tone = ONE, dense = 0.7) { this.put(DUST, x, y, w, h, 0, 0, 0, { tone, dense }); }
  /** the hour: how full its upper half is, and how full the lower one */
  hour(x: number, y: number, w: number, h: number, up: number, low: number, o: More = {}) { this.put(HOUR, x, y, w / 2, h / 2, up, low, 0, { tone: this.night ? [0.3, 0.12] : [0.45, 0.02], ...o }); }
  /** light that falls from x, y and gets wide; `narrow` is its upper width */
  light(x: number, y: number, w: number, h: number, tone: Tone = PALE2, dense = 0.6, o: More = {}, narrow = 0.12) { this.put(LIGHT, x, y + h / 2, w / 2, h / 2, narrow, 0, 0, { way: 1.57, ...o, tone, dense }); }
  /** a surface with straight edges: `w` is its lower width, `top` the upper one as a share of it (at most 1), `shift` how far the upper edge stands to the
      right. The side of a box is one that is turned by a quarter. */
  slab(x: number, y: number, w: number, h: number, top: number, shift: number, tone: Tone = ONE, o: More = {}) { const all = w + Math.abs(shift); this.put(SLAB, x, y, all / 2, h / 2, top, (shift * 2) / all, 0, { ...o, tone }); }
}

/** What stands on the stage. `near` is the part of it that the small picture in the list shows; when there is a second picture, the two take turns, and
    the sand of the one goes into the other. */
export type Picture = { near: readonly [x: number, y: number, size: number]; draw: (s: Scene) => void; second?: (s: Scene) => void };
