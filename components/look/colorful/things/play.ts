import { Scene } from "./scene";
import { hop, mix, ring } from "./time";

/* THE PLAYER of the things. A thing is a function of its second, draw(scene, r), and goes on quietly for as long as one sees it. */

export type Thing = {
  /** the middle and the size of the small picture in a row */
  near: [x: number, y: number, size: number];
  /** the drawn objects that it shows, by the names of their files in public/looks/colorful/objects */
  pictures?: string[];
  /** a page's own scene: it answers a press by itself, and the page speaks to it by s.w, s.upto, s.hit and s.dark */
  page?: boolean;
  draw: (s: Scene, r: number) => void;
};
/** the second of the small picture; a thing begins with it, so that the picture and the thing are the same */
export const FIRST = 1;
const FAR: Thing["near"] = [800, 700, 1600], NS = "http://www.w3.org/2000/svg";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Player {
  private thing: Thing | null = null;
  private scene: Scene | null = null;
  private g: SVGGElement | null = null;
  private inner: SVGGElement | null = null;
  private svg: SVGSVGElement;
  private r = FIRST;
  private cam: number;
  private camV = 0;
  private open = false;
  private slow = 0;
  private lazy = false;
  private hopped = false;
  /** which part of the page is in view, for a page's own scene */
  part = 0;
  private w = [1, 0, 0, 0, 0, 0];
  private upto: number[] = Array.from({ length: 14 }, (_, i) => (i < 2 ? 1 : 0));
  private hit = 99;
  private dark = document.documentElement.classList.contains("dark") ? 1 : 0;
  /** `near`: it begins as the small picture of a row, and the camera goes back when the paper opens */
  constructor(private host: HTMLElement, private near = false) {
    // in a root of its own: the sheet's :has() rules would otherwise style the whole page anew each time something moves
    const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>svg{display:block;width:100%;height:100%;overflow:visible}</style><svg xmlns="${NS}" part="svg"></svg>`;
    this.svg = root.lastElementChild as SVGSVGElement;
    this.cam = near ? 0 : 1;
    this.view();
    players.add(this);
    wake();
  }
  /** another thing: what stood here gets small and goes, the new one jumps up in its place */
  show(thing: Thing) {
    if (thing === this.thing) return;
    const old = this.g;
    if (old) { const go = old.animate([{ transform: "none", opacity: 1 }, { transform: "translate(0px, 160px) scale(.72)", opacity: 0 }], { duration: 170, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" }); old.style.transformOrigin = "800px 1420px"; go.onfinish = () => old.remove(); setTimeout(() => old.remove(), 400); }
    this.thing = thing;
    this.g = this.svg.appendChild(document.createElementNS(NS, "g"));
    this.g.style.transformOrigin = "800px 1420px";
    this.inner = this.g.appendChild(document.createElementNS(NS, "g"));
    this.scene = new Scene(this.inner);
    this.r = FIRST; this.open = false; this.part = 0; this.w = this.w.map((_, i) => (i ? 0 : 1)); this.upto = this.upto.map((_, i) => (i < 2 ? 1 : 0)); this.hit = 99;
    this.view();
    this.draw();
    if (!this.near) this.g.animate(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: "translate(0px, 220px) scale(.3)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "translate(0px, -30px) scale(1.05)", offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: calm() ? 200 : 430, delay: 90, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" });
    wake();
  }
  /** the paper opens or shuts: the thing says so with a hop */
  set(open: boolean) { if (open !== this.open) { this.open = open; if (open) this.hit = 0; wake(); } }
  /** somebody presses the thing */
  press() { this.hit = 0; wake(); }
  end() { players.delete(this); }
  private draw() {
    const s = this.scene, thing = this.thing;
    if (!s || !thing) return;
    s.begin(this.r);
    s.w = this.w; s.upto = this.upto; s.hit = this.hit; s.dark = this.dark;
    thing.draw(s, this.r);
    s.end();
    const on = !thing.page && this.hit < 1.3 && !calm();
    if (on || this.hopped) this.inner!.setAttribute("transform", on ? `translate(0 ${(-64 * hop(this.hit, 0, 0.36) - 18 * hop(this.hit, 0.36, 0.56)).toFixed(1)}) rotate(${(3.4 * ring(this.hit, 0.02, 15, 4)).toFixed(2)} 800 1300)` : "");
    this.hopped = on;
  }
  private view() {
    const near = this.near && this.thing ? this.thing.near : FAR, s = near[2] * (FAR[2] / near[2]) ** this.cam, w = near === FAR ? 1 : (s - near[2]) / (FAR[2] - near[2]);
    const x = mix(near[0], FAR[0], w), y = mix(near[1], FAR[1], w);
    this.svg.setAttribute("viewBox", `${(x - s / 2).toFixed(1)} ${(y - s / 2).toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}`);
  }
  step(dt: number, odd: boolean) {
    if (!this.thing) return;
    const r = this.host.getBoundingClientRect();
    if (r.bottom < -80 || r.top > innerHeight + 80 || !r.width) return;
    this.r += dt * (calm() ? 0.4 : 1);
    if (this.near) {
      const goal = this.open ? 1 : 0;
      if (Math.abs(goal - this.cam) > 0.0005 || Math.abs(this.camV) > 0.001) { this.camV += ((goal - this.cam) * 80 - this.camV * 18) * dt; this.cam += this.camV * dt; this.view(); } else this.cam = goal;
    }
    const ease = 1 - Math.exp(-7 * dt), night = document.documentElement.classList.contains("dark") ? 1 : 0;
    this.hit += dt; this.dark += (night - this.dark) * ease;
    this.w.forEach((v, i) => { this.w[i] = v + ((i === this.part ? 1 : 0) - v) * ease; });
    // one after another, so that each volume has its own flight
    const next = this.upto.findIndex((v, i) => (i <= this.part + 1 ? v < 1 : v > 0));
    if (next >= 0) { if (next <= this.part + 1) this.upto[next] = Math.min(1, this.upto[next] + dt * (this.part + 1 - next > 1 ? 5 : 1.5)); else for (let i = next; i < this.upto.length; i++) this.upto[i] = Math.max(0, this.upto[i] - dt * 4); }
    // on a computer that comes too late every second time, from then on the thing moves with every second picture and the page with each of them
    this.slow += ((dt > 0.021 ? 1 : 0) - this.slow) * 0.04;
    if (this.slow > 0.3) this.lazy = true;
    if (!odd || !this.lazy) this.draw();
  }
}

/** one picture that stands still: a thing as the row of its paper shows it */
export function still(host: HTMLElement, thing: Thing) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: "open" }), [x, y, size] = thing.near;
  root.innerHTML = `<style>svg{display:block;width:100%;height:100%}</style><svg xmlns="${NS}" viewBox="${x - size / 2} ${y - size / 2} ${size} ${size}"><g></g></svg>`;
  const s = new Scene(root.querySelector("g")!);
  s.begin(FIRST); thing.draw(s, FIRST); s.end();
}

/* one clock for all of them */
const players = new Set<Player>();
let raf = 0, last = 0, odd = false;
const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
function tick(now: number) {
  if (!players.size) { raf = 0; return; }
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now; odd = !odd;
  for (const p of players) p.step(dt, odd);
}
