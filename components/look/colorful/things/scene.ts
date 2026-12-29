import { KIT, MOVING } from "./figures";
import { wink } from "./time";

/* THE SCENE: a square of 1600 units in which things are put; its middle is at 800, 700. Beside it the shapes of the kit, and the robot, the one
   figure that acts. */

export type Point = [number, number];
export type Pose = {
  x: number; y?: number; lean?: number; squash?: number; s?: number; o?: number;
  /** the hands, in the scene's places; without them the arms hang */
  L?: Point; R?: Point;
};
export const { path, side, solid, rrect, soft, circle, oval, arc, turn, line, quad, clamp, mix, blend, C } = KIT as Record<string, any>;
export const FLOOR = 1420;
const FEET = 964, RAD = Math.PI / 180;
const n1 = (v: number) => Math.round(v * 10) / 10;

/* ---------- the scene ---------- */
type Cell = Element & { was?: string; t?: string; o?: string };
export type Actor = { svg: string; move: (el: Element, p: any) => void };
export class Scene {
  private cells = new Map<string, Cell>();
  private actors = new Map<string, Actor>();
  private order: Cell[] = [];
  private shown = 0;
  private now = 0;
  /** what the page says to a scene (pages.ts): the part in view, the parts that the reader has come to, the last press, the night */
  w = [1, 0, 0, 0, 0, 0];
  upto = [1, 1, ...Array<number>(12).fill(0)];
  hit = 99;
  dark = 0;
  constructor(private root: SVGGElement) {}
  begin(now: number) { this.now = now; this.shown = 0; }
  end() {
    for (let i = this.shown; i < this.order.length; i++) if (this.order[i].getAttribute("display") !== "none") this.order[i].setAttribute("display", "none");
  }
  private cell(key: string) {
    let c = this.cells.get(key);
    if (!c) { c = document.createElementNS("http://www.w3.org/2000/svg", "g") as Cell; c.setAttribute("data-thing", key); this.cells.set(key, c); }
    const i = this.shown++;
    if (this.order[i] !== c) {
      const had = this.order.indexOf(c);
      if (had >= 0) this.order.splice(had, 1);
      this.root.insertBefore(c, this.order[i] ?? null);
      this.order.splice(i, 0, c);
    }
    if (c.getAttribute("display")) c.removeAttribute("display");
    return c;
  }
  /** a drawing at a place, with a turn, a size and how much of it one sees; later ones lie over earlier ones */
  put(key: string, html: string, x = 0, y = 0, deg = 0, s: number | Point = 1, o = 1) {
    const c = this.cell(key), [sx, sy] = typeof s === "number" ? [s, s] : s;
    if (c.was !== html) { c.innerHTML = html; c.was = html; }
    const t = `translate(${n1(x)} ${n1(y)})${deg ? ` rotate(${deg.toFixed(2)})` : ""}${sx !== 1 || sy !== 1 ? ` scale(${sx.toFixed(3)} ${sy.toFixed(3)})` : ""}`;
    if (c.t !== t) { c.setAttribute("transform", t); c.t = t; }
    const v = clamp(o, 0, 1).toFixed(2);
    if (c.o !== v) { c.setAttribute("opacity", v); c.o = v; }
  }
  /** the robot, in a pose */
  act(key: string, make: () => Actor, p: Pose & Record<string, any>) {
    const c = this.cell(key);
    let a = this.actors.get(key);
    if (!a) { a = make(); this.actors.set(key, a); c.innerHTML = a.svg; }
    a.move(c, { ...p, y: p.y ?? FLOOR, blink: Math.max(p.blink ?? 0, wink(this.now, 3.1 + (key.length % 4) * 0.5, key.charCodeAt(0) * 0.37 + key.length)) });
    const v = clamp(p.o ?? 1, 0, 1).toFixed(2);
    if (c.o !== v) { c.setAttribute("opacity", v); c.o = v; }
  }
}
/* ---------- places on a figure ---------- */
type At = { x: number; y?: number; lean?: number; squash?: number; s?: number };
/** where a point of a figure is in the scene; a figure stands at 0, 0 and is drawn upward from there */
export function at(p: At, [x, y]: Point): Point {
  const s = p.s ?? 1, q = p.squash ?? 1, a = (p.lean ?? 0) * RAD, X = x * s * (2 - q), Y = y * s * q;
  return [p.x + X * Math.cos(a) - Y * Math.sin(a), (p.y ?? FLOOR) + X * Math.sin(a) + Y * Math.cos(a)];
}
export function inside(p: At, [x, y]: Point): Point {
  const s = p.s ?? 1, q = p.squash ?? 1, a = -(p.lean ?? 0) * RAD, X = x - p.x, Y = y - (p.y ?? FLOOR);
  return [(X * Math.cos(a) - Y * Math.sin(a)) / (s * (2 - q)), (X * Math.sin(a) + Y * Math.cos(a)) / (s * q)];
}
const place = (p: At) => { const s = p.s ?? 1, q = p.squash ?? 1; return `translate(${n1(p.x)} ${n1(p.y ?? FLOOR)}) rotate(${(p.lean ?? 0).toFixed(2)}) scale(${(s * (2 - q)).toFixed(3)} ${(s * q).toFixed(3)})`; };
/** the robot of the kit, standing in the scene */
const RB = MOVING as Record<string, { svg: string; move: (el: Element, p: object) => void }>;
export const robot = (): Actor => ({
  svg: `<g data-part="all"><g transform="translate(-512 ${-FEET})">${RB.robot.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></g>`,
  move(el, p) {
    el.querySelector('[data-part="all"]')!.setAttribute("transform", place(p));
    const { x, y, lean, squash, s, L, R, o, ...own } = p, l = L && inside(p, L), r = R && inside(p, R);
    void x; void y; void lean; void squash; void s; void o;
    RB.robot.move(el, { ...own, ...(l ? { lhx: l[0] + 512, lhy: l[1] + FEET } : {}), ...(r ? { rhx: r[0] + 512, rhy: r[1] + FEET } : {}) });
  },
});

/* ---------- plain things ---------- */
/** a covered dish, 210 wide and 92 high, its foot in the middle of the lower edge at 0, 0 */
export const dish = (color: string) => solid(rrect(-105, -20, 210, 20, 10), "white", [10, -6]) + solid(arc(0, -20, 88, 72, 180, 360, 30), color, [10, -6]) + path(turn(rrect(-52, -74, 14, 44, 7), 34, -45, -52), "white") + solid(circle(0, -96, 13), color, [6, -4]);
export const star = (r: number, color = "yellow") => solid(soft(Array.from({ length: 10 }, (_, i): Point => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), r * 0.16), color, [r * 0.14, -r * 0.09]);
