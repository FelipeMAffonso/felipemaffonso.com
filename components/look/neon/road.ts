/* THE ROAD: one canvas, one camera that drives. WebGL 2 without a library; where there is none, `makeRoad` gives null and the page stands on its plain
   ground. build.ts puts up what stands beside the road, signs.ts and letters.ts have what is written in tubes, shaders.ts draws.

   Everything on the site is a stop: Home, the title of a page, each paper. A stop has a sign, and the page says how much room there is for it (`room`): from
   the size of that room follow the distance of the camera and the shift of its lens. The camera is pulled to its stop by a spring, so a new wish in the
   middle of a drive only bends the drive, and any distance takes about a second.

   A picture is made in five steps: the world upside down and half as large (what the wet road shows), the world, its glow, and both together. */
import type { Page } from "../types";
import { CV, SCREEN, SETS, MOVES, SLICE, SOLID, SPEARS, TUBE, buildRoad, buildSign, buildStand, type Built, type V3 } from "./build";
import { AFTER, FIRST, STEP, lens as lensFor } from "./lens";
import { nameSign, titleSign } from "./letters";
import { FRAME, fetchHim, makeHim, type Him } from "./him";
import { hasCard, places, program, type Places } from "./gl";
import { moodOf, edge, SIDES, type Mood } from "./moods";
import { signOf, type Sign } from "./signs";
import { BACK_FS, BOARD_VS, DOWN_FS, LAST_FS, QUAD_VS, ROAD_FS, ROAD_VS, SCREEN_FS, SHOW_FS, SKY_FS, SOLID_FS, SOLID_VS, TRAIL_FS, TUBE_FS, TUBE_VS, UP_FS } from "./shaders";

const EYE = 1.5; // the height of the camera
const PULL = 6.4; // the strength of the spring: 1 percent of the way is left after 1 second
const SUNRISE = 1.3; // seconds
const FLICKER = 0.46;
const EXPOSED = 0.3; // seconds that a picture stays in the next ones in a fast drive
const ROLL = 14; // seconds for one roll forward and back while the camera stands
const WAVE = 0.95; // seconds that the light needs from us to the top of the sky
const GATE = 22; // meters from gate to gate

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
/** a tube that starts: two short flickers, then it burns */
const start = (t: number) => (t < 0.05 ? 0.85 : t < 0.15 ? 0.04 : t < 0.21 ? 0.6 : t < 0.33 ? 0.04 : t < FLICKER ? mix(0.5, 1, (t - 0.33) / (FLICKER - 0.33)) : 1);

/** soft clouds (red) and grit (green) that repeat without a seam */
function noise() {
  const N = 256, px = new Uint8Array(N * N * 4);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, s = (v: number) => v * v * (3 - 2 * v);
  const layer = (n: number) => { const g = Float32Array.from({ length: n * n }, rnd), q = (I: number, J: number) => g[(J % n) * n + (I % n)];
    return (x: number, y: number) => { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j); return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  const L = [4, 8, 16, 32, 64].map(layer), W = [0.42, 0.26, 0.16, 0.1, 0.06], K = [64, 128, 256].map(layer);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    px[i] = 255 * clamp((L.reduce((t, f, k) => t + f(x, y) * W[k], 0) - 0.5) * 1.7 + 0.5);
    px[i + 1] = 255 * (K[0](x, y) * 0.3 + K[1](x, y) * 0.35 + K[2](x, y) * 0.35);
    px[i + 3] = 255;
  }
  return { N, px };
}

type Says = {
  /** the papers in the order of the list */
  order: string[];
  /** The fixed part of the road in front of the list, under the filter row. */
  curtain: () => HTMLCanvasElement | null;
  /** the lower edge of the picture's own room on a page with panels, in pixels of the window */
  deck: () => number;
  /** the world changes: the panels of the page take its colors too */
  world: (mood: Mood) => void;
  /** the robot stands in his frame, or he will not come */
  him: (here: boolean) => void;
};
/** a comment on the screen of the drive-in, and who said it */
export type Line = { text: string; who: string };
type Rect = { x0: number; x1: number; y0: number; y1: number };
type Body = { vao: WebGLVertexArrayObject; n: number };
type Stop = { id: string; sign: Sign; built: Built; solids: Body[]; tubes: Body; y: number; way: number; on: number; struck: number; since: number };
export type Road = ReturnType<typeof makeRoad>;

export function makeRoad(canvas: HTMLCanvasElement, first: Page, says: Says) {
  const card = hasCard();
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const light = gl.getExtension("EXT_color_buffer_float") ? gl.R11F_G11F_B10F : gl.getExtension("EXT_color_buffer_half_float") ? gl.RGBA16F : gl.RGBA8;
  gl.getExtension("OES_texture_float_linear");
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  let page = first, dead = false, raf = 0, last = 0, time = 20, day = html.classList.contains("dark") ? 0 : 1, sun = day;

  /* ---------- programs ---------- */
  const made = { sky: program(gl, QUAD_VS, SKY_FS), road: program(gl, ROAD_VS, ROAD_FS), solid: program(gl, SOLID_VS, SOLID_FS), tube: program(gl, TUBE_VS, TUBE_FS), back: program(gl, BOARD_VS, BACK_FS), him: program(gl, BOARD_VS, SHOW_FS), screen: program(gl, BOARD_VS, SCREEN_FS), down: program(gl, QUAD_VS, DOWN_FS), up: program(gl, QUAD_VS, UP_FS), trail: program(gl, QUAD_VS, TRAIL_FS), last: program(gl, QUAD_VS, LAST_FS) };
  const at = {} as Record<keyof typeof made, Places>;
  for (const k of Object.keys(made) as (keyof typeof made)[]) at[k] = places(gl, made[k]);

  /* ---------- pictures ---------- */
  const set = (k: number, v: number) => gl.texParameteri(gl.TEXTURE_2D, k, v);
  const tex = (unit: number) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); set(gl.TEXTURE_MIN_FILTER, gl.LINEAR); set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const grains = noise(), grain = tex(0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grains.N, grains.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, grains.px);
  gl.generateMipmap(gl.TEXTURE_2D); set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); set(gl.TEXTURE_WRAP_S, gl.REPEAT); set(gl.TEXTURE_WRAP_T, gl.REPEAT);
  /** the robot on Home; if he cannot be drawn, his frame stays empty and the road goes on */
  let figure: Him | null = makeHim(gl);
  let met = false, soon = 0;
  const noHim = (why: unknown) => { if (dead) return; console.warn("Neon: the portrait did not come.", why); figure = null; says.him(false); };
  const showHim = () => { if (!dead) fetchHim().then((b) => { if (!dead) figure?.bring(b); }).catch(noHim); };

  /* ---------- bodies ---------- */
  const strip = gl.createVertexArray()!;
  const solidBody = (data: Float32Array): Body & { buf: WebGLBuffer } => {
    const vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [2, 6], [2, 8]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, SOLID * 4, off * 4); });
    return { vao, n: data.length / SOLID, buf };
  };
  const tubeBody = (data: Float32Array): Body & { buf: WebGLBuffer } => {
    const vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    return { vao, n: data.length / TUBE, buf };
  };
  const from = (buf: WebGLBuffer, piece: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 0], [3, 3], [4, 6], [2, 10]].forEach(([n, off], i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, TUBE * 4, (piece * TUBE + off) * 4)); };

  /* ---------- the stops ---------- */
  const count = Math.max(1, says.order.length), begin = FIRST + STEP / 2, long = Math.max(3, count / 6) * STEP, papersEnd = begin + 6 * long;
  const yOf: Record<Page, number> = { home: 34, publications: FIRST, teaching: papersEnd + AFTER.teaching, cv: papersEnd + AFTER.cv, contact: papersEnd + AFTER.contact + CV };
  /** where the sign of a paper stands: -1 left of the road, 1 right of it, 0 across it. In the tunnel all are across. */
  const sideOf = (i: number) => { const s = Math.floor((i * STEP + STEP / 2) / long); return s === 2 ? 0 : [-1, 1, 0][i % 3]; };
  const paperY = (i: number) => FIRST + STEP * (i + 1);
  const world = (() => {
    const w = buildRoad({ from: begin, long, end: yOf.contact + 260, teaching: yOf.teaching, cv: yOf.cv, contact: yOf.contact, free: (y, side) => Math.abs(y - 22) > 26 && !says.order.some((_, i) => sideOf(i) === side && y > paperY(i) - 17 && y < paperY(i) + 5) });
    return { solid: solidBody(w.solids.data), tube: tubeBody(w.tubes.data), solids: w.solids.slices, tubes: w.tubes.slices };
  })();
  const stops = new Map<string, Stop>();
  const signFor = (id: string): Stop => {
    let s = stops.get(id);
    if (s) return s;
    const i = says.order.indexOf(id), title = i < 0;
    const sign = !title ? signOf(id) : id === "home" ? nameSign() : titleSign(id), lift = title ? (id === "home" ? 2.6 : 2.9) : 1.35;
    const built = id === "teaching" ? buildSign(sign, 14, 2.6, "posts", 0.4, 0.07) : id === "contact" ? buildSign(sign, 25, 6, "posts", 1.4, 0.13) : title ? buildSign(sign, 17, id === "home" ? 8.4 : 4.4, "gantry", id === "home" ? 28 : lift, id === "home" ? 0.085 : 0.07) : buildSign(sign, 8.4, 6, "posts", 2.5);
    const over = id === "contact" ? buildSign(sign, 25, 6, "gantry", 24, 0.13) : title ? null : buildSign({ ...sign, tubes: [] as never }, 8.4, 6, "gantry", 2.5);
    s = { id, sign, built, solids: [solidBody(built.solids), ...(over ? [solidBody(over.solids)] : [])], tubes: tubeBody(built.tubes), y: title ? yOf[id as Page] : paperY(i), way: title ? 0 : sideOf(i), on: 0.24, struck: -1, since: 0 };
    stops.set(id, s);
    return s;
  };

  /* ---------- the world: a wave of light runs down the road, and behind it all colors and forms are the new ones ---------- */
  const light_ = (hex: string) => [1, 3, 5].map((i) => -Math.log(1 - Math.min((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2, 0.985)));
  const colors = (m: Mood) => ({ night: Float32Array.from(m.night.flatMap(light_)), day: Float32Array.from(m.day.flatMap(light_)), edge: edge(m.gate), floor: m.floor, sun: Float32Array.from(m.sun) });
  type World = ReturnType<typeof colors>;
  const blend = (a: Float32Array, b: Float32Array, t: number) => a.map((v, i) => mix(v, b[i], t));
  let mood = moodOf(first, says.order), before: World = colors(mood), after: World = before, wave = WAVE;
  const p0 = new Float32Array(27), p1 = new Float32Array(27);
  const turnTo = (m: Mood) => {
    if (m === mood) return;
    mood = m;
    const t = clamp(wave / WAVE); // in the middle of a change the world as it is now is the new beginning
    before = { night: blend(before.night, after.night, t), day: blend(before.day, after.day, t), edge: blend(before.edge, after.edge, t), floor: t > 0.4 ? after.floor : before.floor, sun: blend(before.sun, after.sun, t) };
    after = colors(m); wave = 0;
    says.world(m);
  };
  /** how far the wave is: slow at our feet, very fast far away */
  const front = () => (wave >= WAVE ? 5000 : 2 + 860 * (wave / WAVE) ** 2.1);

  // the gates: lines around the road whose form belongs to the world. Two for each paper, behind its sign.
  const GATES = card ? 10 : 6, sides = card ? SIDES : SIDES / 2, ring = new Float32Array(GATES * sides * 2 * TUBE), gates = tubeBody(ring);
  let gatesAt = NaN, gatesN = 0;
  const putGates = (y: number, f: number) => {
    const n0 = Math.ceil((y + 1 - FIRST - 9) / GATE), key = n0 + (f < 4000 ? Math.random() : 0);
    if (key === gatesAt) return;
    gatesAt = key; gatesN = 0;
    for (let g = 0; g < GATES; g++) {
      const n = n0 + g, Y = FIRST + 9 + n * GATE;
      if (Y < FIRST || Y > yOf.contact - 90 || (Y > yOf.teaching - 42 && Y < yOf.teaching + 3)) continue; // nothing hangs between us and the screen, or before the building
      const t = ease(clamp((f - (Y - y)) / 26 + 0.5)), step = SIDES / sides;
      for (const [scale, dy, a, b, c, r] of n % 2 ? [[1, 0, 0, 1, 0, 0.075], [1.09, 1.8, 0, 0, 0.55, 0.035]] : [[1, 0, 1, 0, 0, 0.075], [1.09, 1.8, 0, 0, 0.55, 0.035]]) {
        const at_ = (i: number): V3 => { const w = (i / sides) * Math.PI * 2, e = mix(before.edge[i * step], after.edge[i * step], t) * 8.6 * scale; return [Math.cos(w) * e, Y + dy, Math.max(0.05, 4.3 + Math.sin(w) * e)]; };
        let last = at_(0);
        for (let i = 1; i <= sides; i++) { const p = at_(i); ring.set([...last, ...p, a, b, c, r, 0, 4], gatesN++ * TUBE); last = p; }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gates.buf); gl.bufferData(gl.ARRAY_BUFFER, ring, gl.DYNAMIC_DRAW);
  };

  /* ---------- where the camera wants to be ---------- */
  type Shot = { y: number; sx: number; sy: number; tan: number; x: number };
  let wish = "", target = signFor(first), away = 9, him3 = { x: 0, y: -99, z: 1, w: 1, h: 1, n: 0, left: 0, top: 0, wide: 1, high: 1 };
  const narrow = () => innerWidth / innerHeight < 0.95 || innerWidth <= 768;
  /** his name goes up with the page, as every title of a page does, so that nothing that comes from below stands before it: meters above its place */
  let risen = 0, nameFoot = 0;
  const rise = (dt: number) => {
    const s = stops.get("home"), far = s ? s.y - cam.y : 0;
    if (page !== "home" || !s) { risen *= Math.exp(-dt * 6); return; }
    risen = scrollY > 0 && far > 1 && far < 90 ? clamp(EYE + (1 - (2 * (nameFoot - scrollY)) / innerHeight - cam.sy) * cam.tan * far - 2.6, 0, 25) : 0;
  };
  /** the place of a stop's sign on the road */
  const stand = (s: Stop) => {
    const at = (z: number, y = s.y, legs = 0) => ({ x: 0, y, z, turn: 0, legs });
    if (s.id === "home") return at(2.6 + risen);
    if (s.id === "teaching") return at(SCREEN.z + SCREEN.h + 1 + (1 - crown()) * 9, s.y + 1);
    if (s.id === "contact") { // on the roof of the low wing; on a phone over the road before it, or its letters would be too small
      if (!narrow()) return at(16.4, s.y + 24);
      const k = contactK(), far = innerHeight / 2 / (0.6 * k), K = Math.min((innerWidth - 32) / (s.built.w + 0.4), 100 / s.built.h); // K: pixels for a meter of the sign
      return at(EYE + ((SPEARS.h - EYE) * k + 22) / K, s.y - far + (far * k) / K, 1);
    }
    if (s.id in yOf) return at(2.9);
    const way = narrow() ? 0 : s.way;
    return { x: way * 9.3, y: s.y, z: way ? 1.35 : 2.5, turn: way * -0.3, legs: way ? 0 : 1 };
  };
  /** 1: the title stands on the screen of the drive-in; 0: the room is low and the title has gone up with the page, behind the menu */
  const crown = () => clamp((deck / innerHeight - (narrow() ? 0.35 : 0.4)) / (narrow() ? 0.07 : 0.12));
  /** pixels for a meter of the business building on a narrow window */
  const contactK = () => Math.min((innerWidth - 24) / SPEARS.w, (deck - 76 - 190) / SPEARS.h);
  let deck = says.deck(); // read once for each picture
  let measured = { name: null as Rect | null, at: 0 };
  const room = (s: Stop): Rect => {
    const w = innerWidth, h = innerHeight;
    if (s.id === "home") {
      const el = document.querySelector<HTMLElement>(".hero-name");
      if (el?.offsetWidth) { const r = el.getBoundingClientRect(); measured.name = { x0: r.left, x1: r.right, y0: r.top + scrollY, y1: r.bottom + scrollY }; }
      return measured.name ?? { x0: w * 0.1, x1: w * 0.9, y0: 90, y1: h * 0.42 };
    }
    const foot = clamp(deck * 0.15, 34, 84), way = narrow() ? 0 : s.way;
    const mid = w * (0.5 + way * 0.13), half = s.id === "contact" ? w * 0.47 : Math.min(w * 0.46, s.id in yOf ? 640 : 470);
    return { x0: Math.max(16, mid - half), x1: Math.min(w - 16, mid + half), y0: s.id === "teaching" ? (narrow() ? 82 : 98) : 76, y1: deck - foot }; // the screen has air below the menu
  };
  const shotOf = (s: Stop): Shot => {
    const w = innerWidth, h = innerHeight, r = room(s), p = stand(s);
    // what has to be whole in the room: the sign; the screen, with its title as long as the room is high; the building; the tunnel of the CV, and in a low room its sign alone
    const [fw, fh, fz] = s.id === "teaching" ? [SCREEN.w + 1.6, SCREEN.h + 1.2 + (s.built.h + 0.6) * crown(), SCREEN.z - 0.6] : s.id === "contact" ? [SPEARS.w, SPEARS.h + 0.5, 0] : s.id === "cv" ? [18, 8 + 13.4 * clamp((r.y1 - r.y0 - 170) / 130), 0] : [s.built.w * Math.cos(p.turn), s.built.h, p.z - (s.id === "home" ? risen : 0)];
    const k = s.id === "contact" && narrow() ? contactK() : Math.min((r.x1 - r.x0) / fw, (r.y1 - r.y0) / fh);
    const { far, tan } = lensFor(s.id, h, k, narrow() ? 0.6 : 0.5, s.id in yOf);
    const high = fh * k, foot = s.id === "contact" ? r.y1 : Math.min(r.y1, (r.y0 + r.y1 + high) / 2), horizon = foot + (fz - EYE) * k;
    let y = s.y - far;
    if (s.id === "home") { nameFoot = foot; y += clamp(scrollY / h, 0, 1.1) ** 2 * far * 0.66; } // on a long first page scrolling drives on
    if (s.id === "cv") y += CV * clamp(scrollY / Math.max(1, html.scrollHeight - h)); // through the sheets, as one reads
    if (s.id === "contact") y += clamp(scrollY / h) * far * 0.3;
    return { y, sx: clamp((((r.x0 + r.x1) / w - 1) * w) / 2 - p.x * k, -w * 0.42, w * 0.42) / (w / 2), sy: 1 - (2 * horizon) / h, tan, x: 0 };
  };
  let cam: Shot = shotOf(target), speed = { y: 0, sx: 0, sy: 0, tan: 0, x: 0 };
  cam.y -= card && !calm.matches ? 26 : 0; // the theme arrives rolling
  const drive = (dt: number, to: Shot) => {
    for (const k of ["y", "sx", "sy", "tan", "x"] as const) { // a spring that never goes too far
      const w = PULL, d = cam[k] - to[k], v = speed[k], e = Math.exp(-w * dt), n = v + w * d;
      cam[k] = to[k] + (d + n * dt) * e; speed[k] = (v - w * n * dt) * e;
    }
  };

  /* ---------- the canvases behind the canvas ---------- */
  type Target = { fb: WebGLFramebuffer; t: WebGLTexture | null; w: number; h: number };
  let W = 0, H = 0, scene: Target, trail: Target[] = [], open = 0, solidScene: Target | null = null, mirror: Target, glow: Target[] = [];
  const kill: (() => void)[] = [];
  const target_ = (w: number, h: number, unit: number, { depth = false, levels = 1 } = {}): Target => {
    const t = tex(unit), fb = gl.createFramebuffer()!;
    gl.texStorage2D(gl.TEXTURE_2D, levels, light, w, h); if (levels > 1) set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let rb: WebGLRenderbuffer | null = null;
    if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
    kill.push(() => { gl.deleteTexture(t); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); });
    return { fb, t, w, h };
  };
  const setUp = (w: number, h: number) => {
    kill.splice(0).forEach((f) => f());
    W = w; H = h; canvas.width = w; canvas.height = h;
    scene = target_(w, h, 1, { depth: !card }); trail = [target_(w, h, 1), target_(w, h, 1)]; open = 0;
    solidScene = null;
    if (card) { // smooth edges: four points for each point of the picture
      const fb = gl.createFramebuffer()!, c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, light, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      kill.push(() => { gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); });
      solidScene = { fb, t: null, w, h };
    }
    const half = card ? 2 : 2, mw = Math.max(8, w / half | 0), mh = Math.max(8, h / half | 0);
    mirror = target_(mw, mh, 2, { depth: true, levels: Math.floor(Math.log2(Math.max(mw, mh))) + 1 });
    glow = [];
    for (let i = 1, x = w, y = h; i <= (card ? 6 : 4); i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); glow.push(target_(x, y, 4)); }
  };

  /* ---------- how much is drawn: the canvas measures itself and takes fewer points when a picture takes too long ---------- */
  let quality = 1, frames = 0, spent = 0, warm = 0;
  const easier = (gap: number) => {
    if (gap > 0.25 || (warm += gap) < 0.8) return;
    frames += 1; spent += gap;
    if (spent < 0.8) return;
    const mean = spent / frames;
    frames = spent = 0;
    if (mean > 0.0195 && quality > 0.35) quality *= mean > 0.03 ? 0.66 : 0.82;
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, most = (card ? (innerWidth < 700 ? 1.1e6 : 2.3e6) : 0.17e6) * quality;
    const d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(most / Math.max(1, w * h))), x = Math.max(16, Math.round(w * d)), y = Math.max(16, Math.round(h * d));
    if (x !== W || y !== H) setUp(x, y);
  };

  /* ---------- one picture ---------- */
  const view = new Float32Array(16), parts = new Float32Array(32), turns = new Float32Array(32), lampAt = new Float32Array(16), lampC = new Float32Array(12);
  const flat = { parts: new Float32Array(32), turns: new Float32Array(32) }, dimmed = new Float32Array(32);
  for (let i = 0; i < 8; i++) { flat.parts[i * 4 + 3] = 1; flat.turns[i * 4 + 2] = 1; }
  type Look = { s: Shot; eye: V3; right: V3; up: V3; fwd: V3; asp: number; bend: number; w: number; h: number };
  /** view and picture in one table; `flip` looks at the world as it lies in the water */
  const lens = (l: Look, flip: number) => {
    const N = 0.2, F = 900, px = 1 / (l.s.tan * l.asp), py = 1 / l.s.tan, A = (F + N) / (N - F), B = (2 * F * N) / (N - F);
    const row = (v: V3) => [v[0], v[1], v[2] * flip, -(v[0] * l.eye[0] + v[1] * l.eye[1] + v[2] * l.eye[2])];
    const R = row(l.right), U = row(l.up), D = row(l.fwd);
    for (let c = 0; c < 4; c++) { view[c * 4] = R[c] * px + l.s.sx * D[c]; view[c * 4 + 1] = U[c] * py + l.s.sy * D[c]; view[c * 4 + 2] = -D[c] * A + (c === 3 ? B : 0); view[c * 4 + 3] = D[c]; }
  };
  const common = (k: keyof typeof made, l: Look, flip = 1) => {
    const a = at[k];
    gl.useProgram(made[k]);
    gl.uniformMatrix4fv(a.uView, false, view); gl.uniform3f(a.uEye, l.eye[0], l.eye[1], l.eye[2] * flip); gl.uniform1f(a.uBend, l.bend); gl.uniform1f(a.uDay, sun); gl.uniform1f(a.uT, time);
    gl.uniform4fv(a.uLamp, lampAt); gl.uniform3fv(a.uLampC, lampC); gl.uniform3f(a.uAt, 0, 0, 0); gl.uniform2f(a.uTurn, 1, 0);
    gl.uniform3fv(a.uP0, p0); gl.uniform3fv(a.uP1, p1); gl.uniform1f(a.uFront, front());
    return a;
  };
  const near = (slices: [number, number, number][], y: number, reach: number, go: (first: number, n: number) => void) => {
    let a = -1, n = 0;
    for (const [s, f, c] of slices) {
      if (s < -1e5) { go(f, c); continue; }
      if (s > y - SLICE - 24 && s < y + reach) { if (a < 0) a = f; n = f + c - a; }
    }
    if (a >= 0 && n) go(a, n);
  };
  const quad = () => { gl.bindVertexArray(strip); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const place = (a: Places, s: Stop) => { const p = stand(s); gl.uniform3f(a.uAt, p.x, p.y, p.z); gl.uniform2f(a.uTurn, Math.cos(p.turn), Math.sin(p.turn)); return p; };

  /** the pictures of a paper with two of them take turns, five seconds each */
  const TURN = 5;
  const pose = (s: Stop) => {
    parts.set(flat.parts); turns.set(flat.turns);
    for (let i = 0; i < 8; i++) parts[i * 4 + 3] = s.on;
    const t = time - s.since, k = calm.matches ? 0.5 : 1;
    (s.sign.moves ?? []).forEach((m, i) => {
      const p = (MOVES + i) * 4, g = Math.sin((t / m.every) * Math.PI * 2 * k), u = s.built.scale, a = (((m.turn ?? 0) * Math.PI) / 180) * -g;
      parts[p] = (m.x ?? 0) * g * u; parts[p + 1] = -(m.y ?? 0) * g * u;
      const [x, y] = m.about ?? [s.sign.w / 2, s.sign.h / 2];
      turns[p] = (x - s.sign.w / 2) * u; turns[p + 1] = s.built.h - 0.55 - y * u; turns[p + 2] = Math.cos(a); turns[p + 3] = Math.sin(a);
    });
    const n = Math.floor(t / TURN), u = t - n * TURN, one = n % 2;
    parts[(SETS + one) * 4 + 3] = s.on * (n && s === target && !calm.matches ? start(u) : 1);
    parts[(SETS + 1 - one) * 4 + 3] = 0;
  };

  const draw3 = (l: Look, flip: number, full: boolean) => {
    lens(l, flip);
    const y = l.eye[1], reach = full ? 330 : 190, list = [...stops.values()].filter((s) => s.y > y - 6 && s.y < y + reach);
    // the sky
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    const k = common("sky", l), rs = l.right.map((v) => v * l.s.tan * l.asp), us = l.up.map((v) => v * l.s.tan);
    gl.uniform3f(k.uFwd, ...(l.fwd.map((v, i) => v - rs[i] * l.s.sx - us[i] * l.s.sy) as V3)); gl.uniform3f(k.uRight, ...(rs as V3)); gl.uniform3f(k.uUp, ...(us as V3)); gl.uniform1f(k.uFlip, flip);
    const at_ = (y - begin) / long, city = clamp(1 - Math.abs(at_ - 4) / 1.6), hills = clamp(Math.abs(at_ - 5.5) / 0.8, 0.35, 1) * mix(1, 0.55, city);
    const g = ease(clamp(wave / WAVE)), [big, slits, hole, high, aside] = blend(before.sun, after.sun, g);
    gl.uniform3f(k.uSun, l.bend * 160 + 0.02 + aside, high + 0.07 * sun, big * mix(1, 0.72, sun)); gl.uniform2f(k.uSlit, slits, hole); gl.uniform2f(k.uFar, hills, city);
    quad();
    // what is solid
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    if (full) { // the road itself is not in its own mirror image
      const r = common("road", l);
      gl.uniform1i(r.uNoise, 0); gl.uniform1i(r.uMirror, 2); gl.uniform2f(r.uRes, l.w, l.h); gl.uniform2f(r.uStretch, begin, long); gl.uniform2f(r.uFloor, before.floor, after.floor); gl.uniform1f(r.uSharp, 0); gl.uniform1f(r.uShine, 1);
      gl.bindVertexArray(strip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 120);
    }
    if (full || card) {
      const s = common("solid", l);
      gl.bindVertexArray(world.solid.vao);
      near(world.solids, y, card ? reach : 120, (f, n) => gl.drawArrays(gl.TRIANGLES, f, n));
      for (const one of list) { const p = place(s, one), b = one.solids[p.legs]; gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n); }
    }
    if ((full || card) && yOf.teaching > y - 2 && yOf.teaching < y + reach) { // the film on the screen of the drive-in
      const m = common("screen", l);
      gl.uniform3f(m.uAt, 0, yOf.teaching - 0.03, SCREEN.z); gl.uniform4f(m.uSize, SCREEN.w, SCREEN.h, 0, 0); gl.uniform1i(m.uText, 5); gl.uniform2f(m.uShow, film.show, film.k); gl.uniform1f(m.uOn, signFor("teaching").on);
      gl.bindVertexArray(strip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // the tubes, the brighter one over the darker one
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const t = common("tube", l);
    gl.uniform2f(t.uPx, (2 * l.s.tan) / l.h, 0); gl.uniform3f(t.uRight, ...l.right); gl.uniform3f(t.uUp, ...l.up); gl.uniform3f(t.uFwd, ...l.fwd); gl.uniform1f(t.uSpeed, calm.matches ? 0 : speed.y); gl.uniform1f(t.uHalo, 1);
    // What flies past in a far jump burns lower: on a slow computer the long exposure has too few pictures to melt it, and it would flash (WCAG 2.3.1).
    const past = 1 - 0.7 * clamp((Math.abs(speed.y) - 50) / 90);
    for (let i = 0; i < 8; i++) dimmed[i * 4 + 3] = past;
    gl.uniform4fv(t.uPart, dimmed); gl.uniform4fv(t.uTurnPart, flat.turns);
    gl.uniform1f(t.uWorld, 1);
    gl.bindVertexArray(gates.vao); from(gates.buf, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gatesN);
    gl.bindVertexArray(world.tube.vao);
    near(world.tubes, y, reach, (f, n) => { from(world.tube.buf, f); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); });
    gl.uniform1f(t.uWorld, 0);
    for (const one of list) { place(t, one); pose(one); if (one !== target && past < 1) for (let i = 0; i < 8; i++) parts[i * 4 + 3] *= past;
       if (!full && one.id === "home") for (let i = 0; i < 8; i++) parts[i * 4 + 3] *= 0.3; // his name in the water stays a glow, never broken letters
       gl.uniform4fv(t.uPart, parts); gl.uniform4fv(t.uTurnPart, turns); const b = one.tubes as Body & { buf: WebGLBuffer }; gl.bindVertexArray(b.vao); from(b.buf, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    if (full && him3.n && him3.y > y + 0.2 && him3.y < y + 120) { // his portrait stands before everything else
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const at_ = (k: Places) => { gl.uniform3f(k.uAt, him3.x, him3.y, him3.z); };
      const o = common("solid", l); at_(o); gl.bindVertexArray(standS.vao); gl.drawArrays(gl.TRIANGLES, 0, him3.n);
      const p = common("back", l), e = figure?.eye ?? [0, 0, 7]; at_(p); // the room behind him
      gl.uniform3f(p.uFrom, e[0], e[1], e[2]); gl.uniform4f(p.uBox, FRAME.x, FRAME.low, FRAME.top, FRAME.z); gl.uniform4f(p.uSize, him3.w, him3.h, 0, 0); gl.uniform1f(p.uOn, signFor("home").on);
      gl.bindVertexArray(strip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(made.tube); at_(at.tube); gl.uniform2f(at.tube.uTurn, 1, 0); gl.uniform1f(at.tube.uWorld, 0); parts.set(flat.parts); for (let i = 0; i < 8; i++) parts[i * 4 + 3] = signFor("home").on;
      gl.uniform4fv(at.tube.uPart, parts); gl.uniform4fv(at.tube.uTurnPart, flat.turns);
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.depthMask(false);
      gl.bindVertexArray(standT.vao); from(standT.buf, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, standT.n);
      gl.blendEquation(gl.FUNC_ADD);
      if (figure?.there && figure.texture) { // and he himself, last: his hair comes out over the edge of the frame
        const f = common("him", l); at_(f); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(f.uHim, 3); gl.uniform4f(f.uSize, him3.w, him3.h * OVER, 0, 0); gl.bindVertexArray(strip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST);
      }
      gl.disable(gl.BLEND);
    }
  };
  const pass = (t: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); };
  const read = (unit: number, t: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  /** the photo stands where the page keeps a place for it: straight, on two posts. On a wide window their feet are on the road; on a phone they end behind the text. */
  const standS = solidBody(new Float32Array(0)) as Body & { buf: WebGLBuffer }, standT = tubeBody(new Float32Array(0));
  let stood = "";
  const hang = (to: Shot, asp: number) => {
    const el = page === "home" ? document.querySelector<HTMLElement>(".nn-him") : null;
    if (!el) return;
    const r = el.getBoundingClientRect(), w = innerWidth, h = innerHeight, slim = narrow(), foot = r.bottom + (slim ? 90 : clamp(h * 0.062, 40, 66)), low = ((2 * foot) / h - 1 + to.sy) * to.tan;
    const far = slim || low <= 0 ? 8 : clamp(EYE / low, 2.4, 9), k = (2 * to.tan * far) / h, W3 = r.width * k, H3 = r.height * k, legs = (foot - r.bottom) * k, key = [W3, H3, legs].map((v) => v.toFixed(3)).join();
    if (key !== stood) {
      stood = key;
      const b = buildStand(W3, H3, legs);
      gl.bindBuffer(gl.ARRAY_BUFFER, standS.buf); gl.bufferData(gl.ARRAY_BUFFER, b.solids, gl.DYNAMIC_DRAW); him3.n = b.solids.length / SOLID;
      gl.bindBuffer(gl.ARRAY_BUFFER, standT.buf); gl.bufferData(gl.ARRAY_BUFFER, b.tubes, gl.DYNAMIC_DRAW); standT.n = b.tubes.length / TUBE;
    }
    Object.assign(him3, { x: ((((r.left + r.right) / w - 1) - to.sx) * to.tan * asp) * far, y: to.y + far, z: EYE + (1 - (2 * r.bottom) / h - to.sy) * to.tan * far, w: W3, h: H3, left: r.left, top: r.top, wide: r.width, high: r.height });
  };
  /** how much higher his picture is than his frame */
  const OVER = (FRAME.top + FRAME.over - FRAME.low) / (FRAME.top - FRAME.low);
  /* he looks at the mouse while it moves, and at a finger for a moment */
  const hand = { x: 0, y: 0, until: 0 };
  const point = (e: PointerEvent) => { hand.x = e.clientX; hand.y = e.clientY; hand.until = performance.now() + (e.pointerType === "mouse" ? 4000 : 1500); };
  addEventListener("pointermove", point, { passive: true }); addEventListener("pointerdown", point, { passive: true });
  let turns_ = 0, owed = 0;
  const figureNow = (dt: number, now: number) => {
    if (!figure?.there || !him3.n || him3.y < cam.y + 0.2 || him3.y > cam.y + 120) return;
    owed += dt;
    if (!card && turns_++ % 4) return; // where the processor draws, he has every fourth picture, larger than it is shown, or his hair is single dots
    const home = signFor("home"), k = (W / innerWidth) * (card ? 1.35 : 2.6) * Math.min(1, Math.sqrt(9e5 / (him3.wide * him3.high * OVER * (W / innerWidth) ** 2 * 1.8)));
    try {
      figure.draw({
        dt: Math.min(0.1, owed), time, w: Math.max(16, Math.round(him3.wide * k)), h: Math.max(16, Math.round(him3.high * OVER * k)), on: home.on, here: page === "home" && home.struck >= 0.1, day: sun, calm: calm.matches, colors: p1,
        hand: now < hand.until ? { x: (hand.x - him3.left - him3.wide / 2) / innerWidth, y: (hand.y - him3.top - him3.high * 0.42) / innerHeight } : null, side: him3.left + him3.wide / 2 > innerWidth * 0.55 ? -1 : 1, wind: clamp(Math.abs(speed.y) / 120),
      });
      if (!met) { met = true; says.him(true); }
    } catch (why) { noHim(why); }
    owed = 0;
  };

  /* ---------- the film: one comment after the other, seven seconds each; a comment that is opened on the page is shown at once ---------- */
  const film = { list: [] as Line[], n: 0, at: 0, show: 0, k: 0, next: null as Line | null }, words = tex(5), paper = document.createElement("canvas");
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const paint = ({ text, who }: Line) => {
    const c = paper.getContext("2d")!, w = (paper.width = 1380), h = (paper.height = 600), side = 84, small = narrow() ? 54 : 36, foot = who ? 48 + small : 0, face_ = '"Red Hat Text", "Segoe UI", sans-serif';
    let px = 100, lines: string[] = [];
    for (; px > 30; px -= 2) { // the largest letters with which all of it fits
      c.font = `500 ${px}px ${face_}`; lines = [""];
      for (const one of text.split(/\s+/)) { const l = lines[lines.length - 1], more = l ? `${l} ${one}` : one; if (c.measureText(more).width > w - 2 * side) lines.push(one); else lines[lines.length - 1] = more; }
      if (lines.length * px * 1.26 < h - 110 - foot) break;
    }
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.textBaseline = "middle"; c.fillStyle = "#f00";
    const y0 = (h - foot - lines.length * px * 1.26) / 2;
    lines.forEach((l, i) => c.fillText(l, side, y0 + (i + 0.5) * px * 1.26));
    if (who) { c.fillStyle = "#0f0"; c.font = `600 ${small}px ${face_}`; c.fillText(who, side, h - 56 - small / 2); }
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, words);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper); gl.generateMipmap(gl.TEXTURE_2D); set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  const roll_ = (dt: number) => {
    if (page !== "teaching" || !film.list.length) return;
    film.at += dt;
    if (film.next) { // the old one goes out, then the new one is written line by line
      film.k = Math.max(0, film.k - dt / 0.22);
      if (film.k > 0) return;
      paint(film.next); film.next = null; film.at = 0; film.show = 0; film.k = 1;
    }
    film.show = calm.matches ? 1.2 : Math.min(1.2, film.show + dt / 0.8);
    if (film.at > 7 && film.list.length > 1) film.next = film.list[(film.n = (film.n + 1) % film.list.length)];
  };

  const draw = (now: number) => {
    raf = 0;
    if (dead || document.hidden) return;
    raf = requestAnimationFrame(draw);
    const gap = last ? (now - last) / 1000 : 0.016, dt = Math.min(0.05, gap), slow = calm.matches ? 0.5 : 1;
    last = now;
    easier(gap);
    size();
    time += dt * slow;
    const step = Math.min(0.3, gap) / SUNRISE; // the light changes by the clock, also where a picture takes long
    day += clamp((html.classList.contains("dark") ? 0 : 1) - day, -step, step);
    sun = ease(day);
    deck = says.deck();
    const w = innerWidth, h = innerHeight, asp = w / h, to = shotOf(target);
    const curtain = says.curtain(), edge = curtain?.parentElement?.clientHeight ?? 0;
    drive(dt, to); rise(dt);
    wave = Math.min(WAVE, wave + dt);
    p0.set(blend(before.night, before.day, sun)); p1.set(blend(after.night, after.day, sun));
    putGates(cam.y, front());
    roll_(dt);
    if (calm.matches && Math.abs(cam.y - to.y) > 70) cam.y = to.y - Math.sign(to.y - cam.y) * 70; // less motion: a far drive is only its last part
    hang(to, asp);
    // the signs: the one we drive to starts when we are near, the others burn low
    away += dt;
    const there = Math.abs(cam.y - to.y);
    for (const s of stops.values()) {
      if (s === target) {
        if (s.struck < 0 && there < 16 && away > 0.12) { s.struck = 0; s.since = time; }
        if (s.struck >= 0) { s.struck += dt; s.on = calm.matches ? Math.min(1, s.on + dt * 2) : start(s.struck); }
      } else { s.struck = -1; s.on += (0.24 - s.on) * (1 - Math.exp(-dt * 6)); }
    }
    // the light of the nearest signs on road and things
    const close = [...stops.values()].map((s) => ({ s, d: Math.abs(s.y - cam.y - 12) })).sort((a, b) => a.d - b.d).slice(0, 4);
    lampAt.fill(0);
    close.forEach(({ s }, i) => { const p = stand(s); lampAt.set([p.x, p.y - 1.4, p.z + s.built.h * 0.45, s.on * Math.min(1.5, (s.built.w * s.built.h) / 44)], i * 4); lampC.set(s.built.color, i * 3); });

    const roll = clamp(1 - Math.abs(speed.y) / 12) * slow, sway = Math.sin(time * 0.31) * 0.02 * roll, tilt = clamp(-speed.sx * 0.03, -0.03, 0.03);
    const l: Look = {
      s: { ...cam, tan: cam.tan * (1 + 0.2 * Math.min(1, Math.abs(speed.y) / 320) * slow) }, eye: [cam.x + Math.sin(time * 0.23) * 0.16 * slow, cam.y + Math.sin((time * Math.PI * 2) / ROLL) * (page === "home" ? 0.12 : 0.4) * roll, EYE + Math.sin(time * 0.37) * 0.035],
      right: [Math.cos(tilt), 0, Math.sin(tilt)], up: [-Math.sin(tilt), 0, Math.cos(tilt)], fwd: [0, 1, 0], asp, bend: (0.00042 * Math.sin(cam.y * 0.0085 + 0.6) + sway * 0.002) * clamp((yOf.contact - 160 - cam.y) / 60), w: W, h: H,
    };
    // the camera sways, and the road with it; the sign we stand at keeps its place in the window, with the same margin on both sides
    const at_ = stand(target), D = at_.y - l.eye[1];
    const still = clamp(1.5 - there / 16);
    if (D > 3) l.s.sx -= (still * (l.bend * D * D - l.eye[0] + cam.x)) / (D * l.s.tan * asp);
    if (him3.n) { const F = him3.y - l.eye[1]; him3.x += still * ((to.sx - l.s.sx) * to.tan * asp * F + l.eye[0] - l.bend * F * F); } // and so does his portrait
    figureNow(dt, now);
    read(0, grain); read(3, figure?.texture ?? null);
    read(2, null);
    pass(mirror); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    draw3({ ...l, w: mirror.w, h: mirror.h }, -1, false);
    read(2, mirror.t); gl.generateMipmap(gl.TEXTURE_2D);
    read(1, null);
    const big = solidScene ?? scene;
    pass(big); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    draw3(l, 1, true);
    gl.disable(gl.DEPTH_TEST);
    if (solidScene) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, solidScene.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    // In a fast drive the picture is exposed longer, up to EXPOSED seconds: what passes near us melts into streaks of light and never flashes (WCAG 2.3.1). While we stand this costs nothing.
    const keep = EXPOSED * clamp((Math.abs(speed.y) - 15) / 35), was = keep && open ? Math.exp(-gap / keep) : 0, seen = keep ? trail[1] : scene;
    if (keep) { // the older picture goes past us with the road: it grows out of the point that we drive to
      pass(trail[1]); gl.useProgram(made.trail); read(1, scene.t); read(4, trail[0].t); gl.uniform1i(at.trail.uIn, 1); gl.uniform1i(at.trail.uOld, 4);
      gl.uniform4f(at.trail.uWay, 0.5 + l.s.sx / 2, 0.5 + l.s.sy / 2, 1 - clamp((speed.y * gap) / 60, -0.2, 0.2), was); quad(); trail.reverse();
    }
    open = keep;
    gl.useProgram(made.down); gl.uniform1i(at.down.uIn, 4);
    // the glow
    glow.forEach((g, i) => { const src = i ? glow[i - 1] : seen; pass(g); read(4, src.t); gl.uniform2f(at.down.uStep, 1 / src.w, 1 / src.h); gl.uniform1f(at.down.uFrom, i ? 0 : mix(1.05, 3.3, sun)); quad(); });
    gl.useProgram(made.up); gl.uniform1i(at.up.uIn, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = glow.length - 1; i > 0; i--) { pass(glow[i - 1]); read(4, glow[i].t); gl.uniform2f(at.up.uStep, 1 / glow[i].w, 1 / glow[i].h); gl.uniform1f(at.up.uK, 0.82); quad(); }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(made.last); read(1, seen.t); read(4, glow[0].t);
    gl.uniform1i(at.last.uIn, 1); gl.uniform1i(at.last.uGlow, 4); gl.uniform1f(at.last.uDay, sun); gl.uniform1f(at.last.uDeck, page === "publications" || page === "teaching" ? 1 - deck / innerHeight : -1);
    quad();

    // Keep the allocation while the row moves, but only copy down to its fade.
    // WebGL discards the frame after this draw. Scrolling never moves the copy.
    if (curtain && edge) {
      const high = Math.ceil(H * 0.75);
      const visible = Math.min(high, Math.ceil(H * (edge + 1) / h));
      if (curtain.width !== W || curtain.height !== high) { curtain.width = W; curtain.height = high; }
      curtain.getContext("2d", { alpha: false })?.drawImage(canvas, 0, 0, W, visible, 0, 0, W, visible);
    }
  };
  const wake = () => { if (!document.hidden && !raf && !dead) { last = 0; raf = requestAnimationFrame(draw); } };
  document.addEventListener("visibilitychange", wake);

  const head = (id: string) => { if (target.id === id) return; const s = signFor(id); target = s; s.struck = -1; away = 0; turnTo(moodOf(id, says.order)); };
  const all = () => { for (const p of ["home", "publications", "teaching", "cv", "contact"]) signFor(p); says.order.forEach(signFor); };
  signFor("home"); all();
  says.world(mood); // a page that is opened by its address has its own world from the first picture on, and so have its panels
  if (first === "home") showHim(); else soon = window.setTimeout(showHim, 1500);
  wake();

  return {
    go(to: Page) { if (to === page) return; page = to; wish = ""; head(to); },
    /** the paper whose sign we drive to; without an id the title of the page */
    stage(id: string) { if (page !== "publications" || wish === id) return; wish = id; head(id && says.order.includes(id) ? id : page); },
    /** the comments for the screen of the drive-in; the first one is shown at once */
    film(list: Line[]) { if (!list.length) return; film.list = list; film.n = 0; film.next = list[0]; },
    /** somebody has pressed his portrait */
    greet() { figure?.greet(); },
    end() { dead = true; clearTimeout(soon); removeEventListener("pointermove", point); removeEventListener("pointerdown", point); figure?.end(); cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", wake); if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
