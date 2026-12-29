import type { Page } from "../types";
import { FLOOR, Scene, type Picture } from "./bodies";
import { PAGES, STEPS, accent, css, ground, paperForm, paperSix, printRamp, ramp, type Kind, type Six } from "./colors";
import { BODY_FRAGMENT, BODY_VERTEX, BOXES, CORNER, FRAGMENT, FRONTS, VERTEX, WAVES } from "./shader";
import { Stage, corners, type Place } from "./stage";

/* One clock and one canvas for all of Grain. The engine knows where the words stand, where the stage is, where the hand is, what was pressed and which
   colors spread; two small programs draw it (shader.ts). Three things go through the whole theme: colors spread from the place that was pressed, the
   form of the gradient turns into the next page's form, and the ground thins out where words stand. */

const NAMES: Page[] = ["home", "publications", "teaching", "cv", "contact"];
const WORDS = ".hero-header, .hero-bio p, .page-banner-title h1, .pub-filter:not(.pub-filter-static), .section, .cv-intro, .cv-download, .contact-block";
const LEVELS = [1, 1 / 1.5, 1 / 2, 1 / 2.5]; // canvas points for one CSS pixel; a computer that comes too late gets larger specks
/** the middle (x, y from below, in shares of the window), the way, how round; how wide, where, how much it comes again, how still its edge is */
type Form = [x: number, y: number, way: number, round: number, wide: number, shift: number, again: number, still: number];
type Front = { x: number; y: number; row: number; k: number; ms: number };
type Box = { x: number; y: number; w: number; h: number };

const ease = (k: number) => 1 - (1 - k) ** 2.2;
export const kindNow = (): Kind => {
  const asked = new URLSearchParams(location.search).get("kind");
  try {
    if (asked === "glass" || asked === "grain") localStorage.setItem("site-look-grain", asked);
    return localStorage.getItem("site-look-grain") === "glass" ? "glass" : "grain";
  } catch { return asked === "glass" ? "glass" : "grain"; }
};

export class Engine {
  private gl: WebGLRenderingContext;
  private programs: WebGLProgram[] = [];
  private at: Record<string, WebGLUniformLocation | null>[] = [{}, {}];
  private buffers: WebGLBuffer[] = [];
  private raf = 0;
  private last = 0;
  private t = 40;
  private W = 0;
  private H = 0;
  private D = 1;
  private night = document.documentElement.classList.contains("dark");
  private sets: Six[] = [];
  private rowOf = new Map<string, number>();
  private count = 0;
  private base = 0;
  private fronts: Front[] = [];
  private form: Form | null = null;
  private speed = new Array<number>(8).fill(0);
  private goal: Form | null = null;
  private sky = 0;
  private hand = { x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false };
  private waves: { x: number; y: number; at: number }[] = [];
  private boxes: Box[] = [];
  private read = -1;
  private busy = 0;
  private calm = 0;
  private words = true;
  private scroll = scrollY;
  private pressed = { x: innerWidth / 2, y: innerHeight, at: -1e9 };
  private photo = false;
  private show = 0;
  private quiet = matchMedia("(prefers-reduced-motion: reduce)");
  private offs: (() => void)[] = [];
  private sheet = document.createElement("style");
  private wears: string;
  private stage = new Stage();
  private host: HTMLElement | null = null;
  private place: Place = { x: 0, y: 0, unit: 0 };
  private level = 0;
  private late = 0;
  private born = performance.now();
  private small: { id: string; thing: Picture }[] = [];
  private rules = new Map<string, string>();
  private fresh = new Set<string>(); // the small pictures that have the light of this hour

  constructor(private canvas: HTMLCanvasElement, private page: Page, private kind: Kind, papers: string[]) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    this.wears = page;
    try { this.level = Math.min(LEVELS.length - 1, Number(sessionStorage.getItem("site-look-grain-level")) || 0); } catch { /* it measures again */ }
    this.build(papers);
    this.size();
    const on = <K extends keyof WindowEventMap>(name: K, fn: (e: WindowEventMap[K]) => void) => { addEventListener(name, fn, { passive: true, capture: true }); this.offs.push(() => removeEventListener(name, fn, { capture: true })); };
    on("resize", () => { this.size(); this.read = -1; });
    on("pointermove", (e) => { if (e.pointerType === "touch") return; if (!this.hand.on) { this.hand.x = e.clientX; this.hand.y = e.clientY; } this.hand.tx = e.clientX; this.hand.ty = e.clientY; this.hand.on = true; });
    on("pointerdown", (e) => {
      this.pressed = { x: e.clientX, y: e.clientY, at: performance.now() };
      this.waves = [{ x: e.clientX, y: e.clientY, at: this.t }, ...this.waves].slice(0, WAVES);
      if (e.pointerType === "touch") { this.hand = { ...this.hand, x: e.clientX, y: e.clientY, tx: e.clientX, ty: e.clientY, on: true }; }
    });
    const off = () => { this.hand.on = false; };
    on("pointerup", (e) => { if (e.pointerType === "touch") off(); });
    on("pointercancel", off);
    document.documentElement.addEventListener("pointerleave", off);
    this.offs.push(() => document.documentElement.removeEventListener("pointerleave", off));
    const ro = new ResizeObserver(() => { this.busy = this.t + 0.7; });
    ro.observe(document.body);
    this.offs.push(() => ro.disconnect());
    canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(this.raf); document.documentElement.classList.remove("g-live"); }, { once: true });

    // the colors come over the bare ground, from the theme's button when it was pressed
    const html = document.documentElement;
    this.base = this.count - 1;
    const x = parseFloat(html.style.getPropertyValue("--look-x")), y = parseFloat(html.style.getPropertyValue("--look-y"));
    this.spread(this.row(page), html.classList.contains("look-changing") && x ? x : this.W * 0.62, html.classList.contains("look-changing") ? y || 0 : this.H, 1100);
    this.dress(PAGES[kind][page]);
    document.head.append(this.sheet);
    html.classList.add("g-live");
    this.raf = requestAnimationFrame(this.step);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.offs.forEach((f) => f());
    this.sheet.remove();
    const html = document.documentElement;
    html.classList.remove("g-live", "g-going", "g-gone");
    ["--g-ground", "--g-accent"].forEach((v) => html.style.removeProperty(v));
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /* ---------- what is made once ---------- */
  private build(papers: string[]) {
    const { gl } = this, six = PAGES[this.kind];
    const part = (type: number, text: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const link = (i: number, vertex: string, fragment: string, names: string[]) => {
      const p = gl.createProgram()!, parts = [part(gl.VERTEX_SHADER, vertex), part(gl.FRAGMENT_SHADER, fragment)];
      parts.forEach((s) => gl.attachShader(p, s));
      ["a", "A", "B", "C", "E", "F"].forEach((n, k) => { if (i || !k) gl.bindAttribLocation(p, k, n); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map((s) => gl.getShaderInfoLog(s)).join(" ") || "the shader does not link");
      this.programs[i] = p;
      for (const n of [...names, "R", "D", "t", "glass", "rows", "colors"]) this.at[i][n] = gl.getUniformLocation(p, n);
    };
    link(0, VERTEX, FRAGMENT, ["calm", "scroll", "tint", "edge", "sky", "photo", "form", "band", "halo", "base", "front", "box", "face", "print", "hand", "wave"]);
    link(1, BODY_VERTEX, BODY_FRAGMENT, []);
    this.buffers = [gl.createBuffer()!, gl.createBuffer()!];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[1]);
    gl.bufferData(gl.ARRAY_BUFFER, this.stage.out.byteLength, gl.DYNAMIC_DRAW);
    // the picture of the colors: for each set a row for the day and one for the night, then the print, then the bare ground
    NAMES.forEach((n) => { this.rowOf.set(n, this.sets.length * 2); this.sets.push(six[n]); });
    papers.forEach((id) => { this.rowOf.set(id, this.sets.length * 2); this.sets.push(paperSix(id)); });
    const rows = this.sets.flatMap((s) => [ramp(s, false), ramp(s, true)]);
    const bare = new Uint8Array(STEPS * 4), g = ground(six[this.page], this.night);
    for (let i = 0; i < STEPS; i++) bare.set([...g.map((v) => Math.round(v * 255)), 255], i * 4);
    rows.push(printRamp(six.home), bare);
    this.count = rows.length;
    const all = new Uint8Array(rows.length * STEPS * 4);
    rows.forEach((r, i) => all.set(r, i * STEPS * 4));
    this.texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, STEPS, rows.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, all));
    this.texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])));
    this.programs.forEach((p, i) => {
      gl.useProgram(p);
      gl.uniform1i(this.at[i].colors, 0);
      gl.uniform1f(this.at[i].rows, rows.length);
      gl.uniform1f(this.at[i].glass, this.kind === "glass" ? 1 : 0);
    });
    gl.useProgram(this.programs[0]);
    gl.uniform1i(this.at[0].photo, 1);
    gl.uniform1f(this.at[0].print, rows.length - 2);
  }
  private texture(unit: number, fill: () => void) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    fill();
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  /** his photo, once it stands on the page */
  picture(img: HTMLImageElement) {
    if (this.photo) return;
    const { gl } = this;
    this.texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img));
    this.photo = true;
  }

  private size() {
    this.W = innerWidth; this.H = innerHeight;
    // a speck is one CSS pixel, so Grain needs no finer canvas; the edges of the panes do
    this.D = LEVELS[this.level] * (this.kind === "glass" ? Math.min(1.5, devicePixelRatio || 1) : 1);
    this.canvas.width = Math.round(this.W * this.D); this.canvas.height = Math.round(this.H * this.D);
  }
  /** its own first second, and every one after it: when the pictures come too late for a while, the specks get larger */
  private measure(ms: number) {
    if (ms > 90 || document.hidden || performance.now() - this.born < 500) return; // a wait that has another cause
    this.late += ((ms > 19.5 ? 1 : 0) - this.late) * 0.045;
    if (this.late > 0.55 && this.level < LEVELS.length - 1) { this.level++; this.late = 0; this.born = performance.now(); this.size(); try { sessionStorage.setItem("site-look-grain-level", String(this.level)); } catch { /* it measures again */ } }
  }

  /* ---------- the small pictures of the list: the thing of each paper ---------- */
  thumbs(list: { id: string; thing: Picture }[]) { this.small = list; this.fresh.clear(); }
  private one({ id, thing }: { id: string; thing: Picture }) {
    const { gl } = this, S = 176, frame = gl.createFramebuffer(), to = gl.createTexture(), row = this.rowOf.get(id);
    this.fresh.add(id);
    if (row === undefined) return;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, to);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
    const back = new Scene(), front = new Scene(), [x, y, size] = thing.near, unit = S / size, place = { x: S / 2 - x * unit, y: S / 2 - y * unit, unit };
    back.night = front.night = this.night;
    back.begin(3); front.begin(3);
    back.bar(x, y, size * 1.2, size * 1.2, this.night ? [0.03, 0.16] : [0.02, 0.17], { top: 0, way: 1.57, grain: 0.5 });
    back.bar(x, FLOOR + size / 2, size * 1.2, size, this.night ? [0.12, 0.6] : [0.14, 0.62], { top: 0, way: 1.57, grain: 0.3 });
    thing.draw(front);
    this.bodies(S, S, 1, (out) => { const n = corners(out, back.list, back.n, place, row + (this.night ? 1 : 0)); return n; });
    this.bodies(S, S, 1, (out) => corners(out, front.list, front.n, place, row));
    const points = new Uint8Array(S * S * 4), sheet = document.createElement("canvas"), ctx = sheet.getContext("2d")!;
    gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, points);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame); gl.deleteTexture(to);
    sheet.width = sheet.height = S;
    const img = ctx.createImageData(S, S), glass = this.kind === "glass";
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const a = (v * S + u) * 4, b = ((S - 1 - v) * S + u) * 4, d = Math.hypot(u + 0.5 - S / 2, v + 0.5 - S / 2);
      if (!glass && d + ((u * 7919 + v * 104729) % 97) / 97 * 5 > S / 2) continue; // its edge is made of specks too
      img.data[a] = points[b]; img.data[a + 1] = points[b + 1]; img.data[a + 2] = points[b + 2]; img.data[a + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.rules.set(id, `html[data-look="grain"].g-live [data-disc="${CSS.escape(id)}"]{background:url(${sheet.toDataURL("image/webp", 0.86)}) center/100% 100%}`);
    this.sheet.textContent = [...this.rules.values()].join("\n");
  }
  private bodies(w: number, h: number, d: number, fill: (out: Float32Array) => number) {
    const { gl } = this, n = fill(this.stage.out), at = this.at[1];
    if (!n) return;
    gl.viewport(0, 0, Math.round(w * d), Math.round(h * d));
    gl.useProgram(this.programs[1]);
    gl.uniform2f(at.R, w, h); gl.uniform1f(at.D, d); gl.uniform1f(at.t, this.t);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[1]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.stage.out.subarray(0, n * CORNER));
    for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i ? 4 : 2, gl.FLOAT, false, CORNER * 4, (i ? 2 + (i - 1) * 4 : 0) * 4); }
    gl.drawArrays(gl.TRIANGLES, 0, n);
    for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i);
  }

  /* ---------- colors ---------- */
  private row(name: string) { return (this.rowOf.get(name) ?? 0) + (this.night ? 1 : 0); }
  private get far() { return Math.hypot(this.W, this.H) + 200; }
  private settle(f: Front) { this.base = f.row; this.fronts.splice(0, this.fronts.indexOf(f) + 1); }
  private spread(row: number, x: number, y: number, ms = 850) {
    if (this.fronts.length >= FRONTS) this.settle(this.fronts[0]);
    this.fronts.push({ x, y, row, k: 0, ms: this.quiet.matches ? ms * 1.5 : ms });
  }
  /** the ground of the bars and the color of the links go with the set */
  private dress(six: Six) {
    const s = document.documentElement.style;
    s.setProperty("--g-ground", css(ground(six, this.night)));
    s.setProperty("--g-accent", css(accent(six, this.night)));
  }
  private six(name: string) { return this.sets[(this.rowOf.get(name) ?? 0) / 2]; }
  /** the whole window takes the colors of a paper, from its place in the list; or of the page again */
  wear(name: string | null, from?: Element | null) {
    const to = name ?? this.page;
    if (to === this.wears) return;
    this.wears = to;
    const r = from?.getBoundingClientRect(), p = this.pressed, near = performance.now() - p.at < 500;
    this.spread(this.row(to), near ? p.x : r ? r.left + r.width / 2 : this.W / 2, near ? p.y : r ? Math.min(this.H, Math.max(0, r.top + r.height / 2)) : 0, near ? 850 : 700);
    this.dress(this.six(to));
  }

  /* ---------- the stage ---------- */
  /** `host` is the place on the page in which the thing stands; null takes everything away */
  play(host: HTMLElement | null, thing: Picture | null) { if (host) this.host = host; this.stage.show(thing); }
  press() { this.stage.press(); }
  tell(part: number, far: number) { this.stage.part = part; this.stage.far = far; }
  private where(): boolean {
    const h = this.host;
    if (!h?.isConnected) return false;
    const r = h.getBoundingClientRect(), unit = Math.min(r.width, r.height * (this.W >= 1000 ? 1.12 : 1)) / 1000;
    this.place = { x: r.left + (r.width - 1000 * unit) / 2, y: r.top + (r.height - 1000 * unit) * 0.6, unit };
    const wide = this.W >= 1000;
    this.place.left = wide ? (r.left - this.place.x) / unit : -1e6;
    this.place.top = wide ? -1e6 : (r.top - this.place.y) / unit;
    return r.width > 0;
  }

  /* ---------- pages ---------- */
  async leave(to: Page) {
    const html = document.documentElement, p = this.pressed, near = performance.now() - p.at < 900;
    html.classList.add("g-going");
    this.words = false;
    this.page = to; this.wears = to;
    this.stage.show(null);
    this.spread(this.row(to), near ? p.x : this.W / 2, near ? p.y : 0);
    this.dress(this.six(to));
    await new Promise((done) => setTimeout(done, 150));
    html.classList.replace("g-going", "g-gone");
    setTimeout(() => { html.classList.remove("g-gone"); this.words = true; }, 2500); // when the next page never comes
  }
  arrive(to: Page) {
    document.documentElement.classList.remove("g-going", "g-gone");
    if (this.page !== to) { this.stage.show(null); this.page = to; this.wear(null); }
    this.words = true;
    this.read = -1;
    this.busy = this.t + 1;
  }
  /** the form of this page; the pages with a stage take theirs from the place where it stands */
  private formNow(there: boolean): Form {
    const { W, H, place } = this, glass = this.kind === "glass";
    if (this.page === "home") return [0.62, -0.62, 1.57, 1, 0.98, 0.6, 1, 0];
    const seen = there && place.y + 1000 * place.unit > 60 && place.y < H, floor = seen ? place.y + (FLOOR + 14) * place.unit : H * 0.8, x = seen ? (place.x + 500 * place.unit) / W : 0.7, y = 1 - floor / H, long = (n: number) => (n * place.unit) / H || n / 1500;
    if (this.page === "teaching") return [x, y - 1.7, 0, 1, -0.52, 1.7, 0, 1];
    if (this.page === "cv") return [x, y + (seen ? long(360) : 0.3), 0, 1, this.night ? 0.74 : glass ? 0.9 : 1.05, seen ? long(230) : 0.2, 0, 0.6];
    // by night the light behind the building is brightest in its middle, like a rising moon; from the dark end of the colors it was a black hole over the roof
    if (this.page === "contact") return [x, y + (seen ? long(330) : 0.3), 0, 1, this.night ? (W > 999 ? 1.12 : 0.8) : 1.02, this.night ? (W > 999 ? -0.34 : -0.4) : -0.08, 0, 0.5];
    const [way, round] = this.wears === "publications" ? [0.4, 0.2] : paperForm(this.wears);
    return [x, y, -Math.PI / 2 + Math.sin(way) * 0.05, 0, 0.5 + round * 0.24, 0, 0, 1];
  }

  /* ---------- where words stand ---------- */
  private look() {
    if (this.t < this.busy || this.t - this.read > 0.3 || this.read < 0) {
      this.read = this.t;
      const wide = this.W >= 760, gapX = wide ? 34 : 14, gapY = wide ? 20 : 12, glass = this.kind === "glass", rib = wide ? this.W / 18 : this.W / 7;
      this.boxes = [];
      document.querySelectorAll<HTMLElement>(WORDS).forEach((e) => {
        let r: DOMRect = e.getBoundingClientRect();
        if (e.matches(".hero-header, .hero-bio p, h1, .cv-intro")) { const range = document.createRange(); range.selectNodeContents(e); r = range.getBoundingClientRect(); }
        if (!r.width || !r.height) return;
        let x0 = r.left - gapX, x1 = r.right + gapX;
        if (glass) { x0 = Math.floor((r.left - 10) / rib) * rib; x1 = Math.ceil((r.right + 10) / rib) * rib; }
        this.boxes.push({ x: x0, y: r.top + scrollY - gapY, w: x1 - x0, h: r.height + 2 * gapY });
      });
    }
    const out = new Float32Array(BOXES * 4);
    let n = 0;
    for (const b of this.boxes) {
      const y = b.y - scrollY;
      if (n >= BOXES || y > this.H + 120 || y + b.h < -120) continue;
      out.set([b.x + b.w / 2, y + b.h / 2, b.w / 2, b.h / 2], n++ * 4);
    }
    return out;
  }

  /* ---------- the clock ---------- */
  private step = (now: number) => {
    this.raf = requestAnimationFrame(this.step);
    const { gl } = this, at = this.at[0], ms = this.last ? now - this.last : 16, dt = Math.min(0.034, ms / 1000), slow = this.quiet.matches ? 0.5 : 1, html = document.documentElement;
    this.last = now;
    this.t += dt * slow;
    this.measure(ms);
    const night = html.classList.contains("dark");
    if (night !== this.night) {
      this.night = night;
      const p = this.pressed, near = performance.now() - p.at < 900;
      if (html.matches(".g-dusk, .g-dawn")) { this.fronts = []; this.base = this.row(this.wears); } // the change itself is made of sand (night.ts)
      else this.spread(this.row(this.wears), near ? p.x : this.W, near ? p.y : 0);
      this.dress(this.six(this.wears));
      this.fresh.clear();
    }
    const there = this.where(), next = this.formNow(there);
    if (!this.form) this.form = [...next];
    // the form turns into the next page's form; where the page is moved by the hand, it goes along at once
    if (this.goal && Math.abs(next[1] - this.goal[1]) < 0.2 && next[3] === this.goal[3]) this.form[1] += next[1] - this.goal[1];
    this.goal = next;
    for (let i = 0; i < 8; i++) { this.speed[i] += ((next[i] - this.form[i]) * 60 - this.speed[i] * 14.5) * dt; this.form[i] += this.speed[i] * dt; }
    const h = this.hand, soft = 1 - Math.exp(-22 * dt), f = this.form;
    h.x += (h.tx - h.x) * soft; h.y += (h.ty - h.y) * soft; h.k += ((h.on ? 1 : 0) - h.k) * (1 - Math.exp(-7 * dt));
    this.scroll += (scrollY - this.scroll) * (1 - Math.exp(-16 * dt));
    this.calm += ((this.words ? 1 : 0) - this.calm) * (1 - Math.exp(-(this.words ? 14 : 18) * dt));
    if (this.words && this.calm > 0.985) this.calm = 1;
    const open = this.page === "cv" || this.page === "contact" ? 1 : 0;
    this.sky = Math.abs(open - this.sky) < 0.01 ? open : this.sky + (open - this.sky) * (1 - Math.exp(-7 * dt));

    const fronts = new Float32Array(FRONTS * 4);
    for (const q of [...this.fronts]) { q.k = Math.min(1, q.k + (dt * 1000) / q.ms); if (q.k >= 1) this.settle(q); }
    for (let i = 0; i < FRONTS; i++) { const q = this.fronts[i]; fronts.set(q ? [q.x, q.y, ease(q.k) * this.far - 40, q.row] : [0, 0, 0, -1], i * 4); }
    const waves = new Float32Array(WAVES * 4);
    this.waves.forEach((w, i) => { const age = this.t - w.at; waves.set([w.x, w.y, 40 + 980 * Math.min(age, 2) ** 0.85, age > 1.6 ? 0 : Math.min(1, age * 14) * Math.exp(-age * 2.1) * slow], i * 4); });

    // one small picture between two others, never two
    const wait = this.small.find((s) => !this.fresh.has(s.id));
    if (wait && this.t > this.busy - 0.4 && ms < 40) this.one(wait);

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.programs[0]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[0]);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(at.R, this.W, this.H);
    gl.uniform1f(at.D, this.D);
    gl.uniform1f(at.edge, this.W < 760 ? 44 : 96);
    gl.uniform1f(at.t, this.t);
    gl.uniform1f(at.sky, this.sky);
    gl.uniform1f(at.calm, this.calm);
    gl.uniform1f(at.scroll, (this.scroll / this.H) * 0.16);
    gl.uniform1f(at.tint, this.night ? 0.15 : 0.13);
    gl.uniform4f(at.form, f[0], f[1], f[2], f[3]);
    gl.uniform4f(at.band, Math.abs(f[4]) < 0.05 ? 0.05 : f[4], f[5], f[6], f[7]);
    const p = this.place, bright = there && (this.page === "publications" || this.page === "teaching") ? (this.night ? 0.16 : 0.19) : 0;
    gl.uniform4f(at.halo, p.x + 500 * p.unit, p.y + 420 * p.unit, 430 * p.unit + 1, bright);
    gl.uniform1f(at.base, this.base);
    gl.uniform4fv(at.front, fronts);
    gl.uniform4fv(at.box, this.look());
    const faceAt = this.page === "home" || this.show > 0.01 ? document.querySelector<HTMLElement>(".g-face") : null;
    if (faceAt) {
      const r = faceAt.getBoundingClientRect();
      this.show += ((this.words ? 1 : 0) - this.show) * (1 - Math.exp(-(this.words ? 9 : 20) * dt));
      gl.uniform4f(at.face, r.left + r.width / 2, r.top + r.height / 2, (r.width / 2) * this.show, this.photo && this.show > 0.02 ? 1 : 0);
    } else { this.show = 0; gl.uniform4f(at.face, 0, 0, 0, 0); }
    gl.uniform3f(at.hand, h.x, h.y, h.k * slow);
    gl.uniform4fv(at.wave, waves);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // the bodies wear the day's colors at every hour: by night they are what shines
    if (p.unit && !this.stage.still) this.bodies(this.W, this.H, this.D, () => this.stage.step(dt, p, (this.rowOf.get(this.wears) ?? 0), this.night));
  };
}

let engine: Engine | null = null;
let photo: HTMLImageElement | null = null;
export const now = () => engine;
export const start = (canvas: HTMLCanvasElement, page: Page, kind: Kind, papers: string[]) => {
  try { engine = new Engine(canvas, page, kind, papers); } catch (e) { console.warn("Grain stands still:", e); engine = null; return () => {}; }
  if (photo?.isConnected) engine.picture(photo);
  return () => { engine?.stop(); engine = null; };
};
export const picture = (img: HTMLImageElement) => { photo = img; engine?.picture(img); };
export const leave = async (_from: Page, to: Page) => { await engine?.leave(to); };
export const arrive = (_from: Page, to: Page) => { engine?.arrive(to); };
