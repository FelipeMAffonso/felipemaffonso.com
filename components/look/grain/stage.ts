import { LONG, MOST, Scene, type Picture } from "./bodies";
import { CORNER } from "./shader";

/* THE STAGE. One thing stands on it and moves a little, for as long as it is there; the stage gives the engine the corners of its bodies. When another
   one comes, nothing is cleared: the same sand goes from the bodies of the old picture into those of the new one, each body into the one with its number;
   what is too many falls apart, and what is missing gathers out of sand. A thing with two pictures changes from one to the other in the same way. */
const EACH = 5.4;
/** where the stage is: the place of its corner in the window and how many CSS pixels one of its thousand has */
export type Place = { x: number; y: number; unit: number; /** where the words end at the left and above, in places of the stage */ left?: number; top?: number };

/** what goes out of the stage towards the words turns into sand on its way, so nothing ever walks or falls over them */
export function sand(list: Float32Array, n: number, left: number, top: number) {
  for (let b = 0; b < n * LONG; b += LONG) {
    const s = Math.abs(Math.sin(list[b + 4])), c = Math.abs(Math.cos(list[b + 4])), w = c * list[b + 2] + s * list[b + 3], h = s * list[b + 2] + c * list[b + 3];
    const out = Math.max(left - list[b] + w, top - list[b + 1] + h);
    if (out > 12) list[b + 12] = Math.max(list[b + 12], Math.min(1, (out - 12) / 60));
  }
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const CORNERS = [-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1];
const TURN = Math.PI * 2;

/** writes the corners of the bodies in `list`; `speed` has two numbers for each, in pixels a second */
export function corners(out: Float32Array, list: Float32Array, n: number, at: Place, row: number, speed?: Float32Array): number {
  let o = 0;
  for (let i = 0; i < n; i++) {
    const b = i * LONG, u = at.unit;
    for (let c = 0; c < 12; c += 2) {
      out[o] = CORNERS[c]; out[o + 1] = CORNERS[c + 1];
      out[o + 2] = at.x + list[b] * u; out[o + 3] = at.y + list[b + 1] * u; out[o + 4] = Math.max(0.6, list[b + 2] * u); out[o + 5] = Math.max(0.6, list[b + 3] * u);
      out[o + 6] = list[b + 4]; out[o + 7] = list[b + 5]; out[o + 8] = list[b + 6]; out[o + 9] = list[b + 7];
      out[o + 10] = list[b + 8]; out[o + 11] = list[b + 9]; out[o + 12] = list[b + 10]; out[o + 13] = list[b + 11];
      out[o + 14] = list[b + 12]; out[o + 15] = speed ? speed[i * 2] : 0; out[o + 16] = speed ? speed[i * 2 + 1] : 0; out[o + 17] = row;
      out[o + 18] = list[b + 13]; out[o + 19] = list[b + 14]; out[o + 20] = list[b + 15]; out[o + 21] = list[b + 16];
      o += CORNER;
    }
  }
  return n * 6;
}

export class Stage {
  scene = new Scene();
  picture: Picture | null = null;
  private turn = 0;
  /** from the old picture to the new one */
  private k = 1;
  private long = 0.62;
  private old = new Float32Array(MOST * LONG);
  private oldN = 0;
  private now = new Float32Array(MOST * LONG);
  private nowN = 0;
  private was = new Float32Array(MOST * 4);
  private speed = new Float32Array(MOST * 2);
  private run = 4;
  readonly out = new Float32Array(MOST * 6 * CORNER);
  /** which part of the page is in view, and how far down one is */
  part = 0;
  far = 0;

  show(picture: Picture | null) {
    if (picture === this.picture) return;
    this.change(0.62);
    this.picture = picture; this.turn = 0; this.part = 0; this.far = 0;
    this.scene.w = this.scene.w.map((_, i) => (i ? 0 : 1)); this.scene.t = 0; this.scene.hit = 99; this.scene.far = 0;
  }
  private change(long: number) { this.old.set(this.now); this.oldN = this.nowN; this.k = 0; this.long = long; }
  press() { this.scene.hit = 0; }
  get still() { return !this.picture && this.k >= 1; }

  /** draws the second that is now; gives how many corners there are */
  step(dt: number, at: Place, row: number, night: boolean): number {
    const s = this.scene, picture = this.picture, slow = dt * (calm() ? 0.5 : 1), soft = 1 - Math.exp(-6 * dt);
    this.run += slow; s.t += slow; s.hit += dt; s.night = night;
    for (let i = 0; i < s.w.length; i++) s.w[i] += ((i === this.part ? 1 : 0) - s.w[i]) * soft;
    s.far += (this.far - s.far) * soft;
    const turn = picture?.second ? Math.floor(s.t / EACH) % 2 : 0;
    if (turn !== this.turn) { this.turn = turn; this.change(1.1); }
    s.begin(this.run);
    if (picture) (turn ? picture.second! : picture.draw)(s);
    this.k = Math.min(1, this.k + dt / this.long);
    this.blend();
    sand(this.now, this.nowN, at.left ?? -1e6, at.top ?? -1e6);
    for (let i = 0; i < this.nowN; i++) {
      const b = i * LONG, w = i * 4, x = at.x + this.now[b] * at.unit, y = at.y + this.now[b + 1] * at.unit, dx = x - this.was[w], dy = y - this.was[w + 1];
      const same = this.was[w + 2] === this.now[b + 5] && Math.abs(this.was[w + 3] - this.now[b + 2]) < 9 && Math.abs(dx) + Math.abs(dy) < 130 && dt > 0.002;
      this.speed[i * 2] = same ? Math.max(-1600, Math.min(1600, dx / dt)) : 0; this.speed[i * 2 + 1] = same ? Math.max(-1600, Math.min(1600, dy / dt)) : 0;
      this.was[w] = x; this.was[w + 1] = y; this.was[w + 2] = this.now[b + 5]; this.was[w + 3] = this.now[b + 2];
    }
    return corners(this.out, this.now, this.nowN, at, row, this.speed);
  }

  private blend() {
    const { scene: s, now, old } = this;
    if (this.k >= 1) { now.set(s.list); this.nowN = s.n; return; }
    const n = Math.max(s.n, this.oldN);
    let o = 0;
    for (let i = 0; i < n; i++) {
      const raw = Math.min(1, Math.max(0, this.k * 1.5 - (i / n) * 0.5)), k = 1 - (1 - raw) ** 3, b = i * LONG, has = i < s.n, had = i < this.oldN;
      if (has && had) {
        for (let j = 0; j < LONG; j++) now[o + j] = old[b + j] + (s.list[b + j] - old[b + j]) * k;
        let way = (s.list[b + 4] - old[b + 4]) % TURN; if (way > Math.PI) way -= TURN; if (way < -Math.PI) way += TURN;
        now[o + 4] = old[b + 4] + way * k;
        const from = k < 0.5 ? old : s.list; for (const j of [5, 6, 7, 11]) now[o + j] = from[b + j];
        now[o + 12] = Math.max(now[o + 12], old[b + 5] === s.list[b + 5] ? 0.16 * Math.sin(k * Math.PI) : 0.6 * Math.sin(k * Math.PI));
      } else {
        const from = has ? s.list : old, q = has ? k : 1 - k;
        if (q < 0.02) continue;
        for (let j = 0; j < LONG; j++) now[o + j] = from[b + j];
        now[o + 1] += (1 - q) * 60; now[o + 12] = 1 - (1 - now[o + 12]) * q; now[o + 2] *= 0.7 + 0.3 * q; now[o + 3] *= 0.7 + 0.3 * q;
      }
      o += LONG;
    }
    this.nowN = o / LONG;
  }
}
