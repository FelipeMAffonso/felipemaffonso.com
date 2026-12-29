/* The one moving thing of the theme: the cuts. Every corner of every panel has a place where it is and a place where it belongs. Whatever changes the page
   (a paper that opens, a filter, a press on his face, another window) changes where the corners belong, and all of them travel there at the same moment, the
   near ones first; the site's own words travel in their panel. A change of page is one cut that runs across the sheet: before it the old page is pressed
   together, behind it the new one unfolds. */
import { cutSheet, inset, within, type Panel, type Rect } from "./cut";
import { lineOf, type Sign } from "./glyphs";
import { Press, type P2, type Style } from "./press";
import { buildOne, partsAt, thingOf } from "./things";

type Live = Panel & { from: P2[]; cur: P2[]; t0: number; wait: number[]; speed: number; old?: boolean; going?: boolean; whole?: boolean; swell: number; lines?: { signs: Sign[]; wide: number } };
/** The seconds of the moves: every cut to its new place, the cut between two pages, a panel that swells under the pointer, day into night. */
const MOVE = 0.62, CUT = 0.55, SWELL = 0.15, VEIL = 0.9;
const OVER = 340, BUDGET = [5.4e6, 3e6, 1.7e6, 1e6, 0.7e6];
const PARTS = ".hero-full, .page-banner, .page";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Starts fast, comes to rest slowly, and swings once by a hair. */
const settle = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.4 * x) * Math.cos(5.6 * x) * (1 - x * x * x));

export class Sheet {
  private press: Press; private live = new Map<string, Live>();
  private raf = 0; private last = 0; private hot = 0; private sign = ""; private scroll = 0; private top = -1; private size = "";
  // a page that is opened directly comes in with one cut; when the star brings the theme (burst.ts), the sheet lies there already
  private turning = !document.documentElement.classList.contains("look-changing"); private k = this.turning ? 1 : 0; private kv = 0; private goal = 0; private dir = 1; private moved: HTMLElement[] = [];
  private mouse: [number, number, number] = [-999, -999, 0]; private touch = 0; private hover = ""; private from: P2 | null = null; private opened = "";
  private night = false; private veil = 1; private veilFrom: P2 = [0, 0]; private level = 0; private seen = 0; private slow = 0; private odd = 0; private stop: (() => void)[] = [];
  time = 0;

  constructor(private el: HTMLCanvasElement, photo: HTMLImageElement) {
    this.press = new Press(el);
    const set = () => { this.press.setPhoto(photo); this.street = null; this.wake(true); };
    if (photo.complete && photo.naturalWidth) set(); else photo.addEventListener("load", set, { once: true });
    const on = <E extends Event>(t: EventTarget, name: string, f: (e: E) => void, o?: AddEventListenerOptions) => { t.addEventListener(name, f as EventListener, o); this.stop.push(() => t.removeEventListener(name, f as EventListener, o)); };
    on<PointerEvent>(window, "pointermove", (e) => { if (e.pointerType === "mouse") this.point(e); }, { passive: true });
    on(document.documentElement, "pointerleave", () => { this.touch = 0; this.hover = ""; });
    on<MouseEvent>(window, "click", (e) => { this.from = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2]; this.wake(); }, { capture: true });
    on(window, "resize", () => this.wake());
    on(document, "visibilitychange", () => { this.last = 0; if (!document.hidden) this.wake(true); });
    on(el, "webglcontextlost", (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); delete document.documentElement.dataset.cm; });
    on(el, "webglcontextrestored", () => { this.press = new Press(el); this.built = false; this.live.forEach((p) => (p.lines = undefined)); set(); this.size = ""; document.documentElement.dataset.cm = ""; this.raf = requestAnimationFrame(this.frame); });
    const see = new ResizeObserver(() => this.wake()), light = new MutationObserver(() => this.light());
    see.observe(document.body); light.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    this.stop.push(() => see.disconnect(), () => light.disconnect());
    this.night = document.documentElement.classList.contains("dark");
    document.documentElement.dataset.cm = "";
    this.scroll = scrollY;
    this.wake(true);
    this.frame(performance.now());
  }
  end() {
    cancelAnimationFrame(this.raf);
    this.stop.forEach((f) => f());
    for (const k of ["cm", "cmVeil", "stage", "cut"]) delete document.documentElement.dataset[k];
    this.unmove();
    this.live.forEach((p) => p.els.forEach((e) => this.free(e)));
    const { g } = this.press; // the memory is given back when the canvas has really gone
    setTimeout(() => { if (!this.el.isConnected) g.getExtension("WEBGL_lose_context")?.loseContext(); }, 0);
  }
  private all = false;
  /** Something may have changed: for the next second the page is measured in every picture. */
  wake(all = false) { this.hot = performance.now() + 900; if (all) this.all = true; }

  /** The old page goes: the cut starts from the side on which the next page lies. */
  leave(dir: number) { this.dir = dir; this.k = 1; this.kv = 0; this.goal = 0.4; this.turning = true; this.wake(true); }
  /** The visitor stays after all: the sheet goes back to its whole breadth, and the page with it. */
  stay() { if (this.turning && this.goal > 0) { this.goal = 1; this.wake(true); } }
  /** The next page is there. */
  arrive() {
    const now = performance.now();
    if (!this.turning) { this.k = 1; this.kv = 0; this.turning = true; }
    this.goal = 0;
    const old = [...this.live.values()].filter((p) => !p.old), by = scrollY - this.scroll;
    this.live.clear();
    for (const p of old) { p.old = true; p.key = `old ${p.key}`; p.els = []; p.cur = p.cur.map(([x, y]) => [x, y + by]); p.from = p.q = p.cur; this.live.set(p.key, p); }
    this.scroll = scrollY; this.sign = ""; this.opened = ""; this.hover = "";
    this.wake(true);
    this.measure(now);
  }

  private point(e: PointerEvent) {
    this.touch = 1; this.mouse[0] = e.clientX; this.mouse[1] = e.clientY;
    const x = e.clientX, y = e.clientY + scrollY, hit = [...this.live.values()].find((p) => p.press && !p.old && !p.going && inQuad(p.cur, x, y));
    const free = !(e.target as Element | null)?.closest?.(".nav-bar, .pub-filter, .look-window");
    this.hover = free && hit && !hit.open ? hit.key : "";
  }
  private light() {
    const night = document.documentElement.classList.contains("dark");
    if (night === this.night) return;
    this.press.snap();
    this.night = night; this.veil = 0; document.documentElement.dataset.cmVeil = "";
    const b = document.querySelector(".theme-toggle")?.getBoundingClientRect();
    this.veilFrom = b ? [b.left + b.width / 2, b.top + b.height / 2] : [innerWidth, 0];
    this.wake(true);
  }

  /** Reads the page, and sends every corner to where it belongs now. */
  private measure(now: number) {
    const wide = document.documentElement.clientWidth, phone = wide < 700, P = this.press;
    P.gutter = phone ? 9 : 13; P.border = phone ? 4 : 5.5;
    const look = (id: string, n: number) => { const { day, night } = thingOf(P, id, n); return { day, night }; };
    let next = cutSheet(wide, P.gutter, look);
    const sign = next.map((p) => p.key + p.q.map((c) => c.map(Math.round)).join() + (p.open ? "o" : "")).join("|");
    if (sign === this.sign) return;
    const first = !this.sign;
    this.sign = sign;
    // the paper that was pressed stays where the eye is: the page is scrolled under it in the same picture, and nothing jumps
    const open = next.find((p) => p.open)?.key ?? "", changed = open !== this.opened ? open || this.opened : "";
    this.opened = open;
    if (open) document.documentElement.dataset.stage = open.slice(4); else delete document.documentElement.dataset.stage;
    if (changed) {
      const was = this.live.get(changed), is = next.find((p) => p.key === changed);
      if (was && is) {
        const bar = document.querySelector(".pub-filter"), roof = 64 + (bar?.clientHeight ?? 0) + 8, tall = is.q[3][1] - is.q[0][1], room = innerHeight - roof - 10, eye = was.cur[0][1] - this.scroll;
        const y = tall <= room ? Math.min(Math.max(eye, roof), innerHeight - tall - 10) : roof;
        scrollTo({ top: is.q[0][1] - y, behavior: "instant" });
        next = cutSheet(wide, P.gutter, look);
      }
    }
    const by = Math.abs(scrollY - this.scroll) > 2 ? scrollY - this.scroll : 0, o: P2 = this.from && now - this.hot > -1200 ? [this.from[0], this.from[1] + scrollY] : [wide / 2, scrollY + innerHeight / 2], keys = new Set(next.map((p) => p.key));
    const wait = (q: P2[]) => q.map(([x, y]) => Math.min(0.11, Math.hypot(x - o[0], y - o[1]) / 9000));
    const papers = next.filter((p) => p.kind === "thing"), seen = (q: P2[] | undefined, at: number) => !!q && q[3][1] > at + 64 && q[0][1] < at + innerHeight,
      whole = !first && !this.turning && !changed && papers.length > 0 && !papers.some((p) => seen(p.q, scrollY) && seen(this.live.get(p.key)?.cur, this.scroll));
    for (const p of this.live.values()) {
      if (p.old) continue;
      if (by) { p.cur = p.cur.map(([x, y]) => [x, y + by]); if (p.going) { p.q = p.q.map(([x, y]) => [x, y + by]); p.from = p.from.map(([x, y]) => [x, y + by]); } }
      if ((!keys.has(p.key) || (whole && p.kind !== "letters" && !p.going)) && !p.going) { // it is pressed flat between its neighbors
        const [a, b, c, d] = p.cur, l = (a[0] + b[0]) / 2 < wide / 2;
        Object.assign(p, { going: true, whole, from: p.cur, q: whole ? p.cur.map(([, y]): P2 => [0, y]) : l ? [a, a, d, d] : [b, b, c, c], t0: now, wait: [0, 0, 0, 0], els: [] });
      }
    }
    for (const n of next) {
      const had = this.live.get(n.key);
      if (had && !had.going) {
        // what comes from far away starts just outside the window
        const far = !seen(had.cur, scrollY) && seen(n.q, scrollY) ? (had.cur[0][1] > scrollY ? Math.min(0, scrollY + innerHeight + 30 - had.cur[0][1]) : Math.max(0, scrollY - 30 - had.cur[3][1])) : 0;
        if (far) had.cur = had.cur.map(([x, y]) => [x, y + far]);
        Object.assign(had, n, { from: had.cur, t0: now, wait: wait(n.q), lines: had.text === n.text ? had.lines : undefined });
        continue;
      }
      if (had) { this.live.delete(n.key); had.key = `gone ${n.key} ${now}`; this.live.set(had.key, had); }
      const [a, b, c, d] = n.q, m: P2 = [(a[0] + b[0]) / 2, a[1]], w: P2 = [(c[0] + d[0]) / 2, c[1]], start: P2[] = first || this.turning ? n.q : whole ? n.q.map(([, y]): P2 => [wide, y]) : [m, m, w, w];
      this.live.set(n.key, { ...n, from: start, cur: start, t0: first || this.turning ? -1e9 : now, wait: whole ? [0, 0, 0, 0] : wait(n.q), speed: 0, swell: 0 });
    }
    this.scroll = scrollY;
    this.all = true;
  }

  private frame = (ms: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const gap = this.last ? ms - this.last : 16, dt = Math.min(0.05, gap / 1000);
    this.last = ms; this.odd++;
    const soft = calm();
    this.time += dt * (soft ? 0.5 : 1);
    if (ms < this.hot || this.odd % 12 === 0) this.measure(ms);
    this.scroll = scrollY;
    this.anchor();
    if (!this.press.w || !innerHeight) return; // a window without a size, such as a tab that opens behind another one
    let busy = this.all || this.veil < 1;
    this.all = false;
    // the corners
    for (const p of [...this.live.values()]) {
      if (p.old) continue;
      const t = (ms - p.t0) / 1000 / (soft ? 1.35 : 1);
      if (t < MOVE + 0.12 || p.speed > 0.05) {
        busy = true;
        const next = p.q.map(([x, y], i): P2 => { const f = settle((t - p.wait[i]) / MOVE); return [p.from[i][0] + (x - p.from[i][0]) * f, p.from[i][1] + (y - p.from[i][1]) * f]; });
        const v = Math.max(...next.map((c, i) => Math.hypot(c[0] - p.cur[i][0], c[1] - p.cur[i][1])));
        p.speed = Math.max(v, p.speed * 0.86); p.cur = next;
        this.follow(p, t < MOVE + 0.11);
        if (p.going && t > MOVE * (p.whole ? 0.9 : 0.55)) this.live.delete(p.key);
      } else if (p.cur !== p.q) { p.cur = p.q; p.speed = 0; this.follow(p, false); busy = true; }
      const swell = p.key === this.hover ? (soft ? 0.5 : 1) : 0;
      if (Math.abs(swell - p.swell) > 0.004) { p.swell += (swell - p.swell) * (1 - Math.exp((-dt * 2.5) / SWELL)); busy = true; } else p.swell = swell;
    }
    // the cut between two pages
    if (this.turning) {
      busy = true;
      for (let i = 0; i < 4; i++) { this.kv += ((this.goal - this.k) * (7.6 / CUT) ** 2 - (this.kv * 13.7) / CUT) * (dt / 4) * (soft ? 0.7 : 1); this.k += this.kv * (dt / 4) * (soft ? 0.7 : 1); }
      if (this.goal === 0 ? this.k < 0.002 : this.goal === 1 && this.k > 0.998) { this.turning = false; this.k = this.goal = 0; for (const p of [...this.live.values()]) if (p.old) this.live.delete(p.key); this.unmove(); } else this.squeeze();
    }
    const was = this.mouse[2];
    this.mouse[2] += (this.touch - was) * (1 - Math.exp(-dt * 14));
    if (this.veil < 1 && (this.veil = Math.min(1, this.veil + dt / (soft ? 1 : VEIL))) === 1) delete document.documentElement.dataset.cmVeil;
    this.print(busy);
    if (!busy && this.odd % 5 === 0 && !this.built) this.built = !buildOne(this.press); // at rest, one after another
    if (busy && dt < 0.2) {
      this.seen++; if (dt > 0.0215) this.slow++;
      if (this.seen === 40) { if (this.slow > 24) this.fewer(); this.seen = this.slow = 0; }
    }
    // Without a graphics card everything is too much, moving or at rest. Two pictures are taken together, because at rest only
    // every second one is printed; six slow pairs of eight are asked for, because one long wait while a page loads says nothing.
    const two = gap + this.before;
    this.before = gap; this.pairs++;
    if (two > 80) this.late++;
    if (two > 170) this.worse++;
    if (this.pairs === 8) { if (this.late > 5) this.fewer(this.worse > 5); this.pairs = this.late = this.worse = 0; }
  };
  private before = 16; private pairs = 0; private late = 0; private worse = 0;
  /** The next budget that really means fewer pixels than now, or the smallest one at once. */
  private fewer(least = false) {
    const last = BUDGET.length - 1, now = this.el.width * this.el.height * 0.95;
    if (this.level === last) return;
    do this.level++; while (this.level < last && (least || BUDGET[this.level] > now));
    this.size = "";
  }

  /** The canvas lies on the sheet and is moved on when the reader comes near its end, so scrolling itself draws nothing. */
  private anchor() {
    const w = document.documentElement.clientWidth, doc = document.body.offsetHeight, h = Math.min(Math.max(doc, innerHeight), innerHeight + OVER * 2), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(BUDGET[this.level] / (w * h))), size = `${w} ${h} ${d}`;
    if (size !== this.size) {
      this.size = size; this.top = -1;
      this.el.width = Math.round(w * d); this.el.height = Math.round(h * d);
      Object.assign(this.el.style, { width: `${w}px`, height: `${h}px` });
      Object.assign(this.press, { w, h, d: this.el.width / w });
    }
    const most = Math.max(0, Math.max(doc, innerHeight) - h), best = Math.min(most, Math.max(0, Math.round(scrollY) - OVER));
    // at both ends of the page it lies exactly at the end, or the last panel would be cut off
    if (this.top < 0 || this.top > most || (best !== this.top && (best === 0 || best === most)) || Math.abs(best - this.top) > OVER * 0.6) { this.top = best; this.el.style.top = `${best}px`; this.all = true; }
  }

  /** The site's own words travel with their panel, and the knife cuts them where it cuts the panel. */
  private follow(p: Live, moving: boolean) {
    if (p.kind !== "thing" && p.kind !== "text") return;
    const [x, y] = p.q[0], dx = p.cur[0][0] - x, dy = p.cur[0][1] - y;
    p.els.forEach((el, i) => {
      if (!moving) return this.free(el);
      const { x: left, y: top } = p.rects![i];
      this.shift.add(el);
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      el.style.clipPath = `polygon(${p.cur.map((c) => `${(c[0] - left - dx).toFixed(1)}px ${(c[1] - top - dy).toFixed(1)}px`).join(", ")})`;
      el.style.zIndex = p.key === this.opened ? "2" : "";
    });
  }
  private shift = new Set<HTMLElement>();
  private free(el: HTMLElement) { if (this.shift.delete(el)) el.style.transform = el.style.clipPath = el.style.zIndex = ""; }

  private squeeze() {
    const old = this.goal > 0, w = document.documentElement.clientWidth, s = old ? this.k : 1 - this.k, x = (this.dir > 0) === old ? 0 : w * (1 - s), now = [...document.querySelectorAll<HTMLElement>(PARTS)];
    this.moved.filter((e) => !now.includes(e)).forEach((e) => (e.style.transform = ""));
    for (const e of (this.moved = now)) { e.style.transformOrigin = "0 0"; e.style.transform = `translateX(${x.toFixed(1)}px) scaleX(${Math.max(0.001, s).toFixed(4)})`; }
  }
  private unmove() { this.moved.forEach((e) => (e.style.transform = e.style.transformOrigin = "")); this.moved = []; }

  /** Where a corner is drawn: pushed by the panel under the pointer, and pressed together by the cut between two pages. */
  private place(q: P2[], before: boolean, swelling: Live[]): P2[] {
    const w = this.press.w, k = this.k, y0 = scrollY + innerHeight / 2;
    return q.map(([x, y]): P2 => {
      let X = x, Y = y;
      for (const s of swelling) {
        const [a, b, c, d] = s.q, l = (a[0] + d[0]) / 2, r = (b[0] + c[0]) / 2, t = (a[1] + b[1]) / 2, u = (c[1] + d[1]) / 2, A = 15 * s.swell;
        const push = (v: number, lo: number, hi: number, reach: number) => (v <= lo + 24 ? -Math.max(0, 1 - Math.max(0, lo - v) / reach) : v >= hi - 24 ? Math.max(0, 1 - Math.max(0, v - hi) / reach) : ((v - lo) / (hi - lo)) * 2 - 1);
        const nearY = Math.max(0, 1 - Math.max(0, t - 24 - y, y - u - 24) / 160), nearX = Math.max(0, 1 - Math.max(0, l - 24 - x, x - r - 24) / 300);
        if (x > 20 && x < w - 20) X += A * push(x, l, r, 420) * nearY;
        if (y > 90) Y += A * 0.8 * push(y, t, u, 240) * nearX;
      }
      if (this.turning) {
        const lean = ((y - y0) / innerHeight) * 260 * k * (1 - k), C = this.dir > 0 ? w * k + lean : w * (1 - k) + lean, left = (this.dir > 0) === before;
        X = left ? (X * C) / w : C + (X * (w - C)) / w;
      }
      return [X, Y - this.top];
    });
  }

  private print(busy: boolean) {
    const P = this.press, list = [...this.live.values()], swelling = list.filter((p) => p.swell > 0.003), top = scrollY - 40, end = scrollY + innerHeight + 40;
    P.night = this.night;
    const mouse: [number, number, number] = [this.mouse[0], this.mouse[1] + scrollY - this.top, this.mouse[2]], near = mouse[2] > 0.01 || this.wasNear;
    this.wasNear = mouse[2] > 0.01;
    const rank = (p: Live) => (p.old ? -2 : p.going ? -1 : p.key === this.opened ? 3 : p.speed > 0.5 ? 1 : 0);
    if (busy) list.sort((a, b) => rank(a) - rank(b));
    P.begin({ origin: [0, this.top], mouse, pitch: P.w < 700 ? 7 : 8.5, time: this.time, clear: busy });
    if (busy && this.turning) this.wedge(list.some((p) => p.old));
    for (const p of list) {
      const q = this.place(p.cur, !!p.old || this.goal > 0, swelling), y0 = Math.min(q[0][1], q[1][1]), y1 = Math.max(q[2][1], q[3][1]);
      if (y1 < 0 || y0 > P.h || q[1][0] - q[0][0] < 1.5) continue;
      if (!busy) { // at rest only what is alive is printed again, and what lies under the pointer
        const seen = y1 + this.top > top && y0 + this.top < end, alive = seen && (p.art || p.kind === "photo" || p.kind === "place") && this.odd % 2 === 0;
        const under = near && mouse[0] > q[0][0] - 220 && mouse[0] < q[1][0] + 220 && mouse[1] > y0 - 220 && mouse[1] < y1 + 220;
        if (!alive && !under) continue;
      }
      this.panel(p, q);
    }
    if (this.veil < 1) P.cover(this.veil, [this.veilFrom[0], this.veilFrom[1] + scrollY - this.top]);
  }
  private wasNear = false; private built = false;

  /** The side of the cut on which no page stands yet. */
  private wedge(olds: boolean) {
    const P = this.press, w = P.w, bare = this.goal > 0 ? false : olds ? null : true;
    if (bare === null) return;
    const q = this.place([[0, this.top], [w, this.top], [w, this.top + P.h], [0, this.top + P.h]], bare, []);
    P.only(q);
    P.fill(q, this.night ? { base: 0, ink: 3, rays: [70, 0.1, 1.4, 1], focus: [this.dir > 0 ? 1.1 : -0.1, 0.5] } : { base: 0, ink: 1, rays: [70, 0.1, 1.5, 1], focus: [this.dir > 0 ? 1.1 : -0.1, 0.5] }, [0, 0]);
  }

  private panel(p: Live, q: P2[]) {
    const P = this.press, s: Style = this.night ? p.night : p.day, fast = Math.min(16, p.speed * 0.9) + p.swell * 2.5 + (this.turning ? 12 * this.k * (1 - this.k) : 0), slip: P2 = [2 + fast, 1.4 + fast * 0.35];
    P.only(q);
    const W = Math.max(1, q[1][0] - q[0][0]), H = Math.max(1, q[3][1] - q[0][1]);
    if (p.view) P.fill(q, { ...s, focus: [0.5 + 0.34 * Math.sin(this.time * 0.17), 0.24] }, slip, this.building(p.view, q), true); // the sun, or the moon, goes over the roof
    else P.fill(q, s, slip, p.crop ? crop(p.crop, Math.abs(W / H)) : undefined);
    if (p.text) this.lettering(p, q, s, slip);
    if (p.art && p.id !== undefined) {
      const [a, b, , d] = p.q, w = b[0] - a[0], h = d[1] - a[1], c = within(q, (p.art.x + p.art.w / 2 + P.gutter / 2) / w, (p.art.y + p.art.h / 2 + P.gutter / 2) / h);
      const it = thingOf(P, p.id, p.n ?? 0);
      P.thing(q, { x: c[0], y: c[1], size: Math.max(12, Math.min((p.art.w * 0.98 * W) / w, (p.art.h * (P.w < 700 ? 0.88 : 1) * H) / h)) * (it.large ?? 1) * (1 + p.swell * 0.07) }, partsAt(it, this.time + (p.n ?? 0) * 0.7));
    }
    P.ring(q, s);
  }

  private street: HTMLImageElement | null = null;
  /** Which part of the drawing of the Spears building a panel shows. All panels look at the same drawing, which stands on the lower edge of its field
      and is never wider or higher than it, with a little air over the roofs: no height in look.css can cut the towers. */
  private building(v: Rect, q: P2[]): [number, number, number, number] | undefined {
    if (!this.street) {
      const image = (this.street = new Image());
      image.onload = () => { this.press.setPhoto(image, true); this.wake(true); };
      image.src = "/looks/comic/street.webp";
    }
    if (!this.street.naturalWidth) return undefined;
    const form = this.street.naturalWidth / (this.street.naturalHeight / 3), w = Math.min(v.w, v.h * 0.93 * form), h = w / form, x = v.x + (v.w - w) / 2, y = v.y + v.h - h - this.top;
    const x0 = Math.min(q[0][0], q[3][0]), x1 = Math.max(q[1][0], q[2][0]), y0 = Math.min(q[0][1], q[1][1]), y1 = Math.max(q[2][1], q[3][1]);
    return [(x0 - x) / w, (y0 - y) / h, (x1 - x0) / w, (y1 - y0) / h];
  }

  /** The letters fill their panel: each one is a block between two cuts, and the knife's cuts bend with it. */
  private lettering(p: Live, q: P2[], s: Style, slip: P2) {
    const P = this.press, line = (p.lines ??= lineOf(p.text!)), strip = p.kind === "strip", pad = P.gutter / 2 + P.border + (strip ? (P.w < 700 ? 5 : 8) : P.w < 700 ? 7 : 13);
    const f = inset(q, pad);
    if (!f) return;
    // a strip has its letters at their own width, from the left
    const full = strip ? Math.min(1, (line.wide * 0.86 * (f[3][1] - f[0][1])) / Math.max(1, p.q[1][0] - p.q[0][0] - pad * 2)) : 1;
    const rounds: [number[], number[]][] = [[[], []], [[], []]], n = line.signs.length, tilt = (i: number) => (i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * 0.075 * ((f[3][1] - f[0][1]) / Math.max(1, (f[1][0] - f[0][0]) * full)) * (0.5 + 0.5 * Math.abs(Math.sin(i * 7.3))));
    line.signs.forEach(({ glyph, a, b, late }, i) => {
      const [blocks, cuts] = rounds[late ? 1 : 0];
      const A = tilt(i), B = tilt(i + 1), box: P2[] = [within(f, (a + A) * full, 0), within(f, (b + B) * full, 0), within(f, (b - B) * full, 1), within(f, (a - A) * full, 1)];
      const fan = (list: number[], into: number[]) => {
        const pts: P2[] = [];
        for (let k = 0; k < list.length; k += 2) pts.push(within(box, Math.min(1.004, Math.max(-0.004, list[k] / 100)), Math.min(1.004, Math.max(-0.004, list[k + 1] / 100))));
        for (let k = 1; k < pts.length - 1; k++) into.push(...pts[0], ...pts[k], ...pts[k + 1]);
      };
      fan(glyph.block, blocks);
      glyph.cuts.forEach((c) => fan(c, cuts));
    });
    P.letters(q, s, this.night ? p.letters!.night : p.letters!.day, slip, rounds);
  }
}

const inQuad = (q: P2[], x: number, y: number) => q.every(([a, b], i) => { const [c, d] = q[(i + 1) % 4]; return (c - a) * (y - b) - (d - b) * (x - a) >= 0; });

/** Which part of his photo a panel of this form shows (left, top, width, height in shares of the photo). */
function crop(which: "face" | "eyes", form: number): [number, number, number, number] {
  const R = 768 / 1008;
  if (which === "eyes") { // a wide panel shows both eyes; a high one goes nearer, or it would be the same picture as the panel beside it
    const t = Math.min(1, Math.max(0, (form - 0.75) / 0.45)), w = Math.max(0.38 + 0.32 * t, (0.2 * form) / R), h = (w * R) / form;
    return [0.45 + 0.065 * t - w / 2, 0.5 - 0.03 * t - h / 2, w, h];
  }
  const w = Math.min(1, Math.max(0.72, (0.86 * form) / R)), h = (w * R) / form;
  return [Math.min(1 - w, Math.max(0, 0.51 - w / 2)), h > 0.93 ? 0.99 - h : Math.max(0.045, Math.min(1 - h, 0.43 - h / 2)), w, h];
}
