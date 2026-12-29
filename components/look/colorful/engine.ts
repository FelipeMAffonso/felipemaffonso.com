import { COS, DEEP, HUES, N, OUTLINE, SIN, TAU, between, panel, smooth, swing, type Hue, type RGB, type ShapeName } from "./shapes";
import type { Page } from "../types";

/* One clock moves everything that lives behind the pages of Colorful.
   THE GROUND: six flat shapes on one canvas. Each has a place on each page; they are on springs, so a new page, a hand or a press only gives
   them another place or a push.
   THE TRAVELER: one shape that is the main thing of every page: his photo is cut to its edge on Home, and everywhere else it is the stage on
   on which the things stand (stage.tsx says its color and its form). It is a path in one layer. On Home and on a phone the layer is as tall as the
   page and scrolls with the words; beside the pages of a wide window it stands still.
   It measures itself: when the pictures come too late, it draws less until they do not. */

type Spot = [x: number, y: number, size: number, shape: ShapeName, turn: number];
const ORDER: Hue[] = ["coral", "blue", "yellow", "green", "pink", "violet"];
/* x and y as shares of the window, the size as a share of its height (on a wide window) or of 700 px (on a phone) */
const WIDE: Record<Page, Spot[]> = {
  home: [[0.0, 0.47, 0.24, "arch", 0.3], [1.0, 0.97, 0.8, "clover", 0.4], [0.1, 1.24, 0.86, "circle", 0], [0.54, 0.13, 0.27, "flower", 0], [0.52, 1.05, 0.5, "square", 0.35], [0.99, 0.16, 0.56, "hexagon", 0.2]],
  publications: [[0.6, 0.1, 0.13, "cookie", 0], [0.0, 0.72, 0.56, "clover", 0.35], [1.0, 1.0, 0.4, "circle", 0], [0.985, 0.15, 0.24, "square", 0.5], [0.0, 1.3, 0.5, "hexagon", 0.2], [0.6, 1.02, 0.26, "flower", 0]],
  teaching: [[0.985, 0.14, 0.26, "arch", -0.4], [0.62, 1.03, 0.24, "circle", 0], [0.0, 0.62, 0.54, "flower", 0.2], [0.0, 1.25, 0.46, "hexagon", 0.1], [0.99, 1.0, 0.36, "clover", 0.3], [0.61, 0.11, 0.13, "square", 0.4]],
  cv: [[0.0, 0.9, 0.5, "square", 0.3], [0.99, 1.0, 0.38, "hexagon", 0.2], [0.61, 0.12, 0.13, "circle", 0], [0.0, 0.36, 0.3, "clover", 0.2], [0.985, 0.13, 0.24, "circle", 0], [0.6, 1.03, 0.26, "flower", 0]],
  contact: [[0.61, 0.11, 0.14, "flower", 0.1], [0.99, 1.0, 0.36, "arch", -0.5], [0.985, 0.14, 0.24, "clover", 0.4], [0.0, 0.42, 0.34, "square", 0.3], [0.0, 1.02, 0.5, "cookie", 0], [0.6, 1.03, 0.26, "circle", 0]],
};
const NARROW: Record<Page, Spot[]> = {
  home: [[0.02, 0.6, 0.24, "arch", 0.4], [0.8, 1.11, 0.42, "clover", 0.4], [0.16, 1.1, 0.4, "circle", 0], [0.95, 0.15, 0.26, "flower", 0], [0.03, 0.36, 0.3, "square", 0.35], [0.98, 0.5, 0.42, "hexagon", 0.2]],
  publications: [[0.02, 1.1, 0.3, "cookie", 0], [0.02, 0.62, 0.42, "clover", 0.35], [0.98, 0.88, 0.46, "circle", 0], [0.98, 0.44, 0.24, "square", 0.5], [0.0, 0.36, 0.2, "hexagon", 0.2], [0.98, 1.35, 0.36, "flower", 0]],
  teaching: [[0.98, 0.5, 0.3, "arch", -0.4], [0.98, 1.0, 0.3, "circle", 0], [0.0, 0.56, 0.42, "flower", 0.2], [0.0, 1.05, 0.36, "hexagon", 0.1], [0.95, 0.1, 0.26, "clover", 0.3], [0.02, 0.12, 0.2, "square", 0.4]],
  cv: [[0.02, 0.9, 0.36, "square", 0.3], [0.98, 0.72, 0.4, "hexagon", 0.2], [0.05, 0.13, 0.14, "circle", 0], [0.0, 0.42, 0.24, "clover", 0.2], [0.98, 0.42, 0.2, "circle", 0], [0.84, 0.19, 0.26, "flower", 0]],
  contact: [[0.0, 0.8, 0.36, "flower", 0.1], [0.98, 0.5, 0.36, "arch", -0.5], [0.98, 0.98, 0.4, "clover", 0.4], [0.02, 0.28, 0.16, "square", 0.3], [0.84, 0.19, 0.25, "cookie", 0], [0.3, 1.0, 0.36, "circle", 0]],
};
const DEPTH = [0.5, 0.22, 0.16, 0.42, 0.34, 0.28]; // how much of the page's scroll each one follows
const NEXT: Record<ShapeName, ShapeName> = { circle: "clover", clover: "hexagon", hexagon: "flower", flower: "square", square: "cookie", cookie: "arch", arch: "circle" };
/** what the traveler wears until the stage says it */
const WEARS: Record<Page, [Hue, ShapeName]> = { home: ["coral", "flower"], publications: ["blue", "circle"], teaching: ["blue", "circle"], cv: ["pink", "flower"], contact: ["blue", "clover"] };
let worn: [Hue, ShapeName] | null = null;
/** where the ball waits for the next page, as shares of the window */
const WAIT: Record<Page, [number, number]> = { home: [0.72, 0.46], publications: [0.76, 0.56], teaching: [0.8, 0.56], cv: [0.78, 0.6], contact: [0.8, 0.58] };
const FACE: ShapeName[] = ["flower", "cookie", "clover", "flower", "hexagon"];

type Body = { x: number; y: number; vx: number; vy: number; size: number; vs: number; turn: number; vt: number; r: Float32Array; v: Float32Array; shape: ShapeName; to: Spot; from: number; q: number; qv: number; qa: number; free: number; sx: number; sy: number };
const box = (r: DOMRect) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
type Box = ReturnType<typeof box>;

/** a radial outline follows another on a spring; true while it still moves */
function follow(r: Float32Array, v: Float32Array, to: Float32Array, dt: number, stiff: number, damp: number) {
  for (let i = 0; i < N; i++) { v[i] += ((to[i] - r[i]) * stiff - v[i] * damp) * dt; r[i] += v[i] * dt; }
}

export class Engine {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private t = 0;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private bodies: Body[] = [];
  private hand = { x: -1e4, y: -1e4 };
  private scroll = 0;
  private dark = 0;
  private nextChange = 2.4;
  private calm = matchMedia("(prefers-reduced-motion: reduce)");
  // the traveler, in the window's own places
  private now = new Float32Array(2 * N);
  private to = new Float32Array(2 * N);
  private from = new Float32Array(2 * N);
  private lead = new Float32Array(N);
  private flight: { at: number; ms: number; leave: boolean } | null = null;
  private rgb: RGB = [...HUES.coral];
  private stage = { r: OUTLINE.circle.slice(), v: new Float32Array(N), q: 0, qv: 0 };
  private fixed = false;
  // how much it draws: 0 everything, 1 fewer points of the screen, 2 fewer points of a shape, 3 the ground every second time
  private level = 0;
  private slow = 0;
  private odd = false;
  private face = { r: OUTLINE.flower.slice(), v: new Float32Array(N), n: 0, q: 0, qv: 0, qa: 0 };
  private open = 0;
  private openV = 0;
  private trail: [number, number][] = [];
  private rect: { page: Page; box: Box; at: number } | null = null;
  private offs: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private path: SVGPathElement, private page: Page) {
    this.ctx = canvas.getContext("2d")!;
    this.size();
    this.scroll = scrollY;
    this.dark = document.documentElement.classList.contains("dark") ? 1 : 0;
    ORDER.forEach((_, i) => {
      const to = this.spots(page)[i];
      const [x, y] = this.place(to);
      // the first time they come in from beyond the edges
      const a = Math.atan2(y - this.H / 2, x - this.W / 2), far = Math.hypot(this.W, this.H) * 0.75;
      this.bodies.push({ x: this.W / 2 + Math.cos(a) * far, y: this.H / 2 + Math.sin(a) * far, vx: 0, vy: 0, size: this.unit() * to[2] * 0.6, vs: 0, turn: to[4] + 2, vt: 0, r: OUTLINE.circle.slice(), v: new Float32Array(N), shape: to[3], to, from: 0.04 * i, q: 0, qv: 0, qa: 0, free: 0, sx: 0, sy: 0 });
    });
    this.spots(page);
    const on = <K extends keyof WindowEventMap>(name: K, fn: (e: WindowEventMap[K]) => void, capture = false) => {
      addEventListener(name, fn, { passive: true, capture });
      this.offs.push(() => removeEventListener(name, fn, { capture }));
    };
    on("resize", () => { this.size(); this.rect = null; });
    on("pointermove", (e) => { if (e.pointerType !== "touch") this.hand = { x: e.clientX, y: e.clientY }; });
    on("pointerdown", (e) => this.press(e.clientX, e.clientY, !(e.target as Element | null)?.closest?.("a, button, [role=button], input, .section, .contact-block, .nav-bar")), true);
    const ro = new ResizeObserver(() => { this.rect = null; });
    ro.observe(document.body);
    this.offs.push(() => ro.disconnect());
    // it begins as a dot in the middle of its place
    this.aim();
    const [cx, cy] = this.middle(this.to);
    for (let i = 0; i < N; i++) { this.now[2 * i] = cx + COS[i] * 6; this.now[2 * i + 1] = cy + SIN[i] * 6; }
    this.rgb = this.wears();
    this.fly(800, false);
    this.raf = requestAnimationFrame(this.step);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.offs.forEach((f) => f());
    document.documentElement.classList.remove("pl-going", "pl-gone", "pl-home", "pl-fixed");
  }

  /** the stage has another story: another color, another form, and a small jump */
  dress() { this.stage.qv += 9; }
  private wears(): RGB {
    const page = this.page, hue = page === "home" || (page === "publications" && !this.beside()) ? "coral" : (worn ?? WEARS[page])[0], a = HUES[hue], b = DEEP[hue], k = this.dark;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  /** the stage stands beside the page */
  private beside() { return this.W >= 1000; }

  private size() {
    this.W = innerWidth; this.H = innerHeight;
    // flat colors: more than five million points are not seen
    this.dpr = this.level > 0 ? Math.min(1, Math.sqrt(2.2e6 / (this.W * this.H))) : Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(5e6 / (this.W * this.H))));
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
  }
  private unit() { return this.W < 760 ? 700 : Math.max(this.H, Math.min(this.W * 0.6, 1100)); }
  private spots(page: Page) { return (this.W < 760 ? NARROW : WIDE)[page]; }
  private place(s: Spot): [number, number] { return [s[0] * this.W, s[1] * this.H]; }

  /** a push that goes out from a point; a shape that is pressed itself turns into the next one */
  press(x: number, y: number, free: boolean) {
    let hit = false;
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      const dx = b.sx - x, dy = b.sy - y, d = Math.hypot(dx, dy) || 1, R = b.size / 2;
      const inside = d < R * 0.92;
      const k = Math.exp(-Math.max(0, d - R) / 260);
      b.qv += 15 * k; b.qa = Math.atan2(dy, dx);
      if (inside && free && !hit) { hit = true; b.shape = NEXT[b.shape]; b.vt += 5; b.vs -= b.size * 2.6; } else { b.vx += (dx / d) * 900 * k; b.vy += (dy / d) * 900 * k; }
    }
    // six drops, one of each color, spring out of the place that was pressed
    const turn = this.t;
    ORDER.forEach((_, i) => { const a = turn + (i / 6) * TAU, v = 420 + 130 * (i % 3); this.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 13 + 5 * (i % 3), hue: i, at: this.t }); });
    const [cx, cy] = this.middle(this.now);
    const d = Math.hypot(cx - x, cy - y);
    this.face.qv += 11 * Math.exp(-Math.max(0, d - 260) / 300); this.face.qa = Math.atan2(cy - y, cx - x);
  }

  /** the old page goes: the photo closes, the shape becomes a ball, the ground flies to the next arrangement */
  async leave(to: Page) {
    const html = document.documentElement;
    html.classList.add("pl-going");
    html.classList.toggle("pl-home", to === "home");
    this.arrange(to);
    this.page = to;
    worn = null;
    const [x, y] = WAIT[to], r = this.W < 760 ? 54 : 110;
    for (let i = 0; i < N; i++) { this.to[2 * i] = x * this.W + COS[i] * r; this.to[2 * i + 1] = y * this.H + SIN[i] * r; }
    this.fly(210, true);
    await new Promise((done) => setTimeout(done, 170));
    html.classList.replace("pl-going", "pl-gone");
    setTimeout(() => html.classList.remove("pl-gone"), 2500); // when the next page never comes
  }

  /** the next page stands: the ball becomes what it is there */
  arrive(to: Page) {
    document.documentElement.classList.remove("pl-going", "pl-gone", "pl-home");
    if (this.page !== to) { this.arrange(to); worn = null; } // the browser's own way back
    this.page = to;
    this.rect = null;
    this.aim();
    this.fly(620, false);
  }

  private arrange(page: Page) {
    this.spots(page).forEach((to, i) => { const b = this.bodies[i]; b.to = to; b.shape = to[3]; b.from = this.t + 0.045 * i; });
    this.nextChange = this.t + 3.4;
  }

  /* ---------- the traveler ---------- */
  private middle(p: Float32Array): [number, number] {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < N; i += 4) { const x = p[2 * i], y = p[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [(x0 + x1) / 2, (y0 + y1) / 2];
  }

  private fly(ms: number, leave: boolean) {
    this.from.set(this.now);
    const [ax, ay] = this.middle(this.from), [bx, by] = this.middle(this.to);
    const d = Math.hypot(bx - ax, by - ay);
    const dx = d > 8 ? (bx - ax) / d : 0, dy = d > 8 ? (by - ay) / d : -1;
    let far = 1;
    for (let i = 0; i < N; i++) { this.lead[i] = (this.from[2 * i] - ax) * dx + (this.from[2 * i + 1] - ay) * dy; far = Math.max(far, Math.abs(this.lead[i])); }
    for (let i = 0; i < N; i++) this.lead[i] = (1 - this.lead[i] / far) / 2; // 0 in front, 1 at the back
    this.flight = { at: this.t, ms: this.calm.matches ? ms * 1.15 : ms, leave };
  }

  /** where the main thing of this page is now, in the window's places */
  private where(): Box {
    const page = this.page, r = this.rect;
    if (r && r.page === page && !this.flight && this.t - r.at < 0.5) return r.box;
    const find = (q: string) => { const e = document.querySelector(q); return e && box(e.getBoundingClientRect()); };
    let b: Box | null = null;
    if (page === "home") b = find(".pl-face");
    else if (page === "publications" && !this.beside()) { const h = find(".page-banner"); b = h && { x: -40, y: h.y - 160, w: this.W + 80, h: h.h + 160 }; }
    else b = find(".pl-theater-box");
    if (!b || !b.w) return r?.box ?? { x: this.W / 2 - 80, y: this.H / 2 - 80, w: 160, h: 160 };
    if (!this.stands()) b = { ...b, y: b.y + scrollY };
    this.rect = { page, box: b, at: this.t };
    return b;
  }

  /** the main thing of the page stays where it is while the page scrolls */
  private stands() { return this.page !== "home" && this.beside(); }

  /** writes the living edge of the page's main thing into `to` */
  private aim() {
    const b = this.where(), t = this.t, small = this.W < 760, to = this.to;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - (this.stands() ? 0 : scrollY);
    if (this.page === "home") {
      const R = (b.w / 2) * (1 + 0.012 * Math.sin(t * 0.9)), turn = t * 0.1, f = this.face, c = Math.cos(turn), s = Math.sin(turn);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + turn - f.qa, r = f.r[i] * R * (1 + f.q * Math.cos(2 * a) * 0.12);
        to[2 * i] = cx + (COS[i] * c - SIN[i] * s) * r; to[2 * i + 1] = cy + (COS[i] * s + SIN[i] * c) * r;
      }
      return;
    }
    if (this.page === "publications" && !this.beside()) {
      const waves = Math.max(4, Math.round(this.W / (small ? 78 : 150))), amp = small ? 8 : 15;
      panel(to, b.w, b.h, 2, 0, (x, y) => (y > b.h / 2 - 1 ? amp * Math.sin((x / b.w) * TAU * waves + t * 0.7) : 0));
    } else {
      // the stage: a big form that turns slowly and stands on the floor of the figures
      const s = this.stage, R = b.w * (small ? 0.52 : 0.57) * (1 + 0.014 * Math.sin(t * 0.8) + 0.05 * s.q), turn = t * 0.07, c = Math.cos(turn), n = Math.sin(turn);
      const floor = b.h * 0.487, soft = b.h * 0.05, up = b.h * 0.02;
      for (let i = 0; i < N; i++) {
        const r = s.r[i] * R, y = (COS[i] * n + SIN[i] * c) * r + up, over = y - (floor - soft);
        to[2 * i] = cx + (COS[i] * c - SIN[i] * n) * r;
        to[2 * i + 1] = cy + (over > 0 ? floor - soft * Math.exp(-over / soft) : y);
      }
      return;
    }
    for (let i = 0; i < N; i++) { to[2 * i] += cx; to[2 * i + 1] += cy; }
  }

  private travel(dt: number) {
    const f = this.face;
    if (this.page === "home") {
      follow(f.r, f.v, OUTLINE[FACE[Math.floor(this.t / 4.6) % FACE.length]], dt, 70, 9);
      f.qv += (-f.q * 150 - f.qv * 7) * dt; f.q += f.qv * dt;
    }
    const st = this.stage;
    if (this.page !== "home") {
      follow(st.r, st.v, OUTLINE[(worn ?? WEARS[this.page])[1]], dt, 130, 15);
      st.qv += (-st.q * 170 - st.qv * 12) * dt; st.q += st.qv * dt;
    }
    this.rgb = between(this.rgb, this.wears(), 1 - Math.exp(-(this.flight?.leave ? 5 : 9) * dt));
    const fl = this.flight, now = this.now, to = this.to;
    let k = 1;
    if (fl) {
      k = Math.min(1, ((this.t - fl.at) * 1000) / fl.ms);
      if (!fl.leave) this.aim();
      const late = 0.3;
      for (let i = 0; i < N; i++) {
        const own = Math.max(0, Math.min(1, k * (1 + late) - late * this.lead[i]));
        const e = fl.leave || this.calm.matches ? smooth(own) : swing(own);
        now[2 * i] = this.from[2 * i] + (to[2 * i] - this.from[2 * i]) * e;
        now[2 * i + 1] = this.from[2 * i + 1] + (to[2 * i + 1] - this.from[2 * i + 1]) * e;
      }
      if (k >= 1 && !fl.leave) this.flight = null;
    } else {
      this.aim();
      now.set(to);
    }
    // three drops follow it while it is on its way, and go into it
    const [mx, my] = this.middle(now);
    this.trail.unshift([mx, my]);
    this.trail.length = Math.min(this.trail.length, 24);
    const stands = this.stands(), y = stands ? 0 : scrollY;
    if (stands !== this.fixed) { this.fixed = stands; document.documentElement.classList.toggle("pl-fixed", stands); }
    let low = 1e9, high = -1e9;
    let d = "";
    for (let i = 0; i < N; i++) { const py = now[2 * i + 1]; if (py < low) low = py; if (py > high) high = py; const n = (i + 1) % N, mx2 = (now[2 * i] + now[2 * n]) / 2, my2 = (py + now[2 * n + 1]) / 2 + y; d += i ? `Q${now[2 * i].toFixed(1)} ${(py + y).toFixed(1)} ${mx2.toFixed(1)} ${my2.toFixed(1)}` : `M${mx2.toFixed(1)} ${my2.toFixed(1)}`; }
    d += "Z";
    if (fl && this.trail.length > 18) {
      const u = this.W < 760 ? 0.6 : 1;
      [[6, 30], [11, 20], [16, 12]].forEach(([back, r]) => {
        const [px, py] = this.trail[back];
        const size = r * u * Math.min(1, Math.hypot(px - mx, py - my) / 60);
        if (size > 1) d += `M${px - size} ${py + y}a${size} ${size} 0 1 1 ${2 * size} 0a${size} ${size} 0 1 1 ${-2 * size} 0Z`;
      });
    }
    // a shape that has come to rest is not written again: each time it is, the browser asks all rules of the page anew
    const away = high < -60 || low > this.H + 60;
    if (d !== this.drawn && !(away && this.away)) this.path.setAttribute("d", (this.drawn = d));
    this.away = away;
    const fill = `rgb(${this.rgb.map(Math.round).join(",")})`;
    if (fill !== this.fill) this.path.style.fill = this.fill = fill;
    this.photo(dt, fl, k);
  }
  private away = false;
  private drawn = "";
  private fill = "";
  private drops: { x: number; y: number; vx: number; vy: number; r: number; hue: number; at: number }[] = [];

  /** his photo, cut to the same edge a little further in; it closes before the shape goes and opens when it has come */
  private photo(dt: number, fl: Engine["flight"], k: number) {
    const el = document.querySelector<HTMLElement>(".pl-face-cut");
    if (!el) { this.open = 0; this.openV = 0; return; }
    const goal = this.page === "home" && (!fl || (!fl.leave && k > 0.42)) ? 1 : 0;
    this.openV += ((goal - this.open) * (goal ? 90 : 420) - this.openV * (goal ? 13 : 40)) * dt;
    this.open = Math.max(0, this.open + this.openV * dt);
    const b = el.getBoundingClientRect(), s = 0.87 * this.open, p = this.now;
    const [cx, cy] = this.middle(p);
    let d = "";
    for (let i = 0; i < N; i += 2) d += `${i ? "," : ""}${(cx + (p[2 * i] - cx) * s - b.left).toFixed(1)}px ${(cy + (p[2 * i + 1] - cy) * s - b.top).toFixed(1)}px`;
    el.style.clipPath = `polygon(${d})`;
  }

  /* ---------- the clock ---------- */
  private step = (at: number) => {
    this.raf = requestAnimationFrame(this.step);
    const real = this.last ? at - this.last : 16, dt = Math.min(0.034, real / 1000);
    this.last = at;
    this.t += dt;
    this.scroll += (scrollY - this.scroll) * (1 - Math.exp(-13 * dt));
    const night = document.documentElement.classList.contains("dark") ? 1 : 0;
    // under the flower that opens, the night is there already
    if (document.documentElement.classList.contains("pl-dusk") || document.documentElement.classList.contains("pl-dawn")) this.dark = night;
    this.dark += (night - this.dark) * (1 - Math.exp(-7 * dt));
    // the first second is measured, and every second after it: pictures that come late make it draw less
    if (this.t > 0.35 && !this.flight) {
      this.slow += (Math.min(60, real) - this.slow) * 0.03;
      if (this.slow > 19.4 && this.level < 3 && this.t - this.since > 0.7) { this.level++; this.since = this.t; this.slow = 16.7; this.size(); }
    }
    this.odd = !this.odd;
    if (this.level < 3 || this.odd || this.flight) this.ground(this.level < 3 || this.flight ? dt : Math.min(0.034, 2 * dt));
    // the large shape on a page turns slowly, so a slow computer draws it every second time
    if (this.level < 1 || !this.odd || this.flight) this.travel(this.level < 1 || this.flight ? dt : Math.min(0.034, 2 * dt));
  };
  private since = 0;

  /** a color of the ground: full by day, deep by night, so that light words stay easy to read over it */
  private tone(i: number) {
    const a = HUES[ORDER[i]], b = DEEP[ORDER[i]], n = this.dark;
    return `rgb(${[0, 1, 2].map((j) => Math.round(a[j] + (b[j] * 0.8 + 5 - a[j]) * n)).join(",")})`;
  }

  /** the words that stand on the bare ground, in the page's own places; words on a card or on the traveler are not among them */
  private words(): Box[] {
    if (this.bare && this.bare.page === this.page && this.t - this.bare.at < 0.5) return this.bare.boxes;
    const boxes: Box[] = [];
    if (this.page !== "publications" || this.beside()) document.querySelectorAll(".hero-name, .hero-title, .hero-bio p, .page-banner-title h1, .pl-count, .cv-intro").forEach((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const r = range.getBoundingClientRect();
      if (r.width) boxes.push({ x: r.left, y: r.top + scrollY, w: r.width, h: r.height });
    });
    this.bare = { page: this.page, boxes, at: this.t };
    return boxes;
  }
  private bare: { page: Page; boxes: Box[]; at: number } | null = null;

  /** Where a shape may stand so that its edge never crosses such words: it goes aside, to the side where its place is. `reach` is the
      farthest that its outline comes from its middle, so this holds for every form, turn and push. */
  private clear(b: Body, words: Box[], reach: number) {
    let far = 0, x = b.free;
    for (let j = 0; j < N; j += 4) if (b.r[j] > far) far = b.r[j];
    const R = far * reach, gap = this.W < 760 ? 8 : 20, left = b.to[0] < 0.3;
    for (const w of words) {
      const top = w.y - scrollY - gap, low = top + w.h + 2 * gap, dy = Math.max(top - b.sy, b.sy - low, 0);
      if (dy >= R) continue;
      const dx = Math.sqrt(R * R - dy * dy);
      x = left ? Math.min(x, w.x - gap - dx) : Math.max(x, w.x + w.w + gap + dx);
    }
    return b.free + (x - b.free) * this.room;
  }
  private room = 0; // 1 when the words of the page stand; the shapes make room while they come

  private ground(dt: number) {
    const { ctx, t, W, H, dpr } = this, calm = this.calm.matches ? 0.55 : 1, unit = this.unit(), words = this.words();
    this.room = this.flight?.leave ? Math.max(0, this.room - dt * 5) : Math.min(1, this.room + dt * 3.4);
    if (t > this.nextChange) {
      const b = this.bodies[Math.floor(Math.abs(Math.sin(t * 91.7)) * 6) % 6];
      b.shape = NEXT[b.shape]; b.vt += 1.1; this.nextChange = t + 1.8;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    this.bodies.forEach((b, i) => {
      if (t >= b.from) {
        const [px, py] = this.place(b.to), size = b.to[2] * unit;
        const w = TAU / (8 + i * 1.1), gx = px + Math.sin(t * w + i * 2.1) * 40 * calm, gy = py + Math.cos(t * w * 0.83 + i) * 40 * calm;
        b.vx += ((gx - b.x) * 30 - b.vx * 8.2) * dt; b.vy += ((gy - b.y) * 30 - b.vy * 8.2) * dt;
        b.vs += ((size - b.size) * 46 - b.vs * 9.5) * dt;
        b.vt += ((b.to[4] + 0.16 * Math.sin(t * 0.19 + i) * calm + t * (i % 2 ? 0.035 : -0.03) - b.turn) * 14 - b.vt * 5.4) * dt;
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.size += b.vs * dt; b.turn += b.vt * dt;
      b.qv += (-b.q * 160 - b.qv * 6.5) * dt; b.q += b.qv * dt;
      follow(b.r, b.v, OUTLINE[b.shape], dt, 120, 11);
      // slower than the page while one scrolls; what leaves at the top comes back at the bottom, out of sight
      const m = b.size * 0.62, around = H * 1.55 + 2 * m;
      const sy = ((((b.y - this.scroll * DEPTH[i] + m) % around) + around) % around) - m;
      // the hand pushes it a little to the side
      const hx = b.x - this.hand.x, hy = sy - this.hand.y, hd = Math.hypot(hx, hy) || 1, push = 34 * Math.exp(-Math.pow(hd / (b.size * 0.75 + 120), 2)) * calm;
      b.free += (b.x + (hx / hd) * push - b.free) * (b.free ? 1 - Math.exp(-9 * dt) : 1); b.sy = sy + (hy / hd) * push * 0.8;
      const speed = Math.hypot(b.vx, b.vy), long = Math.min(0.26, speed / 5200), va = Math.atan2(b.vy, b.vx), R = b.size / 2;
      b.sx = this.clear(b, words, R * (1 + long) * (1 + 0.09 * Math.abs(b.q)));
      if (b.sy - m > H || b.sy + m < 0 || b.sx - m > W || b.sx + m < 0) return;
      ctx.beginPath();
      const c = Math.cos(b.turn), s = Math.sin(b.turn), vc = Math.cos(va), vs = Math.sin(va);
      for (let j = 0, every = this.level > 1 ? 5 : 2; j < N; j += every) {
        const r = b.r[j] * R * (1 + b.q * 0.09 * Math.cos(2 * ((j / N) * TAU + b.turn - b.qa)));
        let x = (COS[j] * c - SIN[j] * s) * r, y = (COS[j] * s + SIN[j] * c) * r;
        // fast things are drawn out along their way
        const along = x * vc + y * vs, off = -x * vs + y * vc, a2 = along * (1 + long), o2 = off * (1 - long * 0.7);
        x = a2 * vc - o2 * vs; y = a2 * vs + o2 * vc;
        if (j) ctx.lineTo(b.sx + x, b.sy + y); else ctx.moveTo(b.sx + x, b.sy + y);
      }
      ctx.closePath();
      ctx.fillStyle = this.tone(i);
      ctx.fill();
    });
    this.drops = this.drops.filter((p) => t - p.at < 0.75);
    for (const p of this.drops) {
      const k = (t - p.at) / 0.75, slow = Math.exp(-5 * dt);
      p.vx *= slow; p.vy *= slow; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.min(1, k * 7) * (1 - smooth((k - 0.4) / 0.6)), 0, TAU);
      ctx.fillStyle = this.tone(p.hue); ctx.fill();
    }
  }
}

let engine: Engine | null = null;
export const start = (canvas: HTMLCanvasElement, path: SVGPathElement, page: Page) => { engine = new Engine(canvas, path, page); return () => { engine?.stop(); engine = null; worn = null; }; };
/** the stage says what the traveler wears */
export const dress = (hue: Hue, shape: ShapeName) => { if (worn?.[0] === hue && worn[1] === shape) return; worn = [hue, shape]; engine?.dress(); };
export const leave = async (_from: Page, to: Page) => { await engine?.leave(to); };
export const arrive = (_from: Page, to: Page) => { engine?.arrive(to); };
