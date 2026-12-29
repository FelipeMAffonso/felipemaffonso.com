/* The live city: one canvas, one camera. The faces and their baked light come from scripts/themes/brutalism (kit.py builds, bake_city.py and
   bake_stage.py light, pack_city.py and pack_stage.py pack). WebGL 2 without a library; where there is none, `makeCity` gives null and the page
   stands on its plain ground.

   The street goes on without end: a piece of 110 m with silent houses is drawn again and again. On Publications the tower of papers stands on it, and
   to its right the monument of the paper in view: a place on the street (`slot`) for each, 110 m apart. The camera goes from place to place, and the
   light goes slowly over the monument. */
import { rowTop } from "../../row-top";
import type { Page } from "../types";
import type { House } from "./byItself";
import { CORNER, readMesh, type Mesh, type V3 } from "./mesh";
import { CITY_FS, CITY_VS, SKY_FS, SKY_VS, SUN_FS, SUN_VS } from "./shaders";

type Box = [number, number, number, number, number, number];
type Room = { x0: number; x1: number; y0: number; y1: number };
/** One place of the camera. `lift` is how far it climbs while the page is scrolled. With a `box` the picture is set so that this box fills the
    room beside the text, at every size of the window (`whole`: also in its height); without one `side` moves the building to the right.
    `hand` is what is different on a phone, where the room is wide and low, between the title and the text. */
type Place = { x: number; hand?: Partial<Pick<Place, "eye" | "aim" | "box" | "whole">>; eye: V3; aim: V3; lift: number; fov: number; side: number; lines: number; box?: Box; whole?: boolean };

const PLACES: Record<Page, Place> = {
  home: { x: 0, eye: [-34, -66, 2.2], aim: [2, -8, 40], lift: 46, fov: 56, side: 0.4, lines: 1 },
  publications: { x: 125, eye: [-27, -45, 2.5], aim: [0, 0, 27], lift: 74, fov: 54, side: 0.56, lines: 0.8, box: [-19, -19, 0, 19, 19, 50], hand: { eye: [-28, -62, 2.5], aim: [0, 0, 24], box: [-24, -19, 13, 24, 19, 42], whole: true } },
  teaching: { x: 245, eye: [-34, -62, 2.2], aim: [0, -8, 30], lift: 10, fov: 54, side: 0.42, lines: 0.8, box: [-35, -22, 0, 35, 6, 50], hand: { whole: true, box: [-33, -22, 0, 33, 6, 46] } },
  cv: { x: 375, eye: [-46, -40, 2.2], aim: [4, 0, 24], lift: 10, fov: 58, side: 0.1, lines: 0.6, box: [-30, -4, 0, 44, 4, 60] },
  contact: { x: 495, eye: [-54, -34, 2.2], aim: [-6, 4, 22], lift: 8, fov: 58, side: 0.4, lines: 1, box: [-40, -1, 0, 40, 8, 45], whole: true, hand: { eye: [-15, -62, 2.2], aim: [0, 6, 22] } },
};
const SUN: [number, number] = [-2.62, 0.8]; // over the left shoulder; the same light in bake_stage.py
const STREET = 700, PERIOD = 110; // as in kit.py
const HALLS = [1, 2, 3], ROWS = Array.from({ length: 11 }, (_, i) => 4 + i), COLUMNS = Array.from({ length: 17 }, (_, i) => 15 + i); // the moving parts of the city

const TRAVEL = 0.6; // seconds from one building to the next
/** The way of something heavy: it gets going, keeps its speed, and stops hard at the end. */
const heavy = (t: number, a = 0.2, b = 0.9) => {
  const total = a / 2 + (b - a) + (1 - b) / 2;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < a) return (t * t) / (2 * a) / total;
  if (t < b) return (a / 2 + (t - a)) / total;
  return (total - ((1 - t) * (1 - t)) / (2 * (1 - b))) / total;
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const look = (eye: V3, aim: V3) => { const f = unit(sub(aim, eye)), r = unit(cross(f, [0, 0, 1])); return { f, r, u: cross(r, f) }; };

/** view and projection in one; `sx` and `sy` shift the picture like the lens of a view camera, so upright lines keep their fall */
function lens(eye: V3, r: V3, u: V3, f: V3, tan: number, aspect: number, sx: number, sy: number) {
  const n = 1, F = 900, px = 1 / (tan * aspect), py = 1 / tan, A = (F + n) / (n - F), B = (2 * F * n) / (n - F);
  const row = (v: V3) => [v[0], v[1], v[2], -dot(v, eye)];
  const R = row(r), U = row(u), D = row(f), m = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    m[c * 4] = R[c] * px + sx * D[c];
    m[c * 4 + 1] = U[c] * py + sy * D[c];
    m[c * 4 + 2] = -D[c] * A + (c === 3 ? B : 0);
    m[c * 4 + 3] = D[c];
  }
  return m;
}
/** the picture in which `box` fills `room` (left, right, low, high from -1 to 1): how wide the lens is and how it is shifted */
function fit(eye: V3, aim: V3, box: Box, room: Room, aspect: number, whole: boolean) {
  const { f, r, u } = look(eye, aim);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < 8; i++) {
    const d = sub([box[i & 1 ? 3 : 0], box[i & 2 ? 4 : 1], box[i & 4 ? 5 : 2]], eye), z = Math.max(4, dot(d, f)), x = dot(d, r) / z, y = dot(d, u) / z;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const wide = ((room.x1 - room.x0) * aspect) / (x1 - x0), high = (room.y1 - room.y0) / (y1 - y0), k = whole ? Math.min(wide, high) : wide;
  return { tan: 1 / k, sx: (room.x0 + room.x1) / 2 - (((x0 + x1) / 2) * k) / aspect, sy: room.y0 - y0 * k, tall: (y1 - y0) * k };
}

function sunLens(l: V3, at: V3, reach: number) {
  const r = unit(cross([0, 0, 1], l)), u = cross(l, r), m = new Float32Array(16);
  const cell = (2 * reach) / 2048, snap = (v: V3) => Math.round(dot(v, at) / cell) * cell;
  const rows: [V3, number, number][] = [[r, 1 / reach, snap(r)], [u, 1 / reach, snap(u)], [l, -1 / 260, dot(l, at)]];
  rows.forEach(([v, s, o], i) => { m[i] = v[0] * s; m[4 + i] = v[1] * s; m[8 + i] = v[2] * s; m[12 + i] = -o * s; });
  m[15] = 1;
  return m;
}

/* ---------- what is fetched before the city stands: the city and the light of the mode that is on; everything else when it is needed ---------- */
const DIR = "/looks/brutalism/";
const isNight = () => document.documentElement.classList.contains("dark");
const lightFile = (night: boolean) => `${DIR}light-${night ? "night" : "day"}.webp`;
const bitmap = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return createImageBitmap(await res.blob(), { colorSpaceConversion: "none" });
};
let early: { mesh: Promise<Mesh>; night: boolean; light: Promise<ImageBitmap> } | null = null;
/** the first screen of the theme, asked for while the theme before it still stands */
export function fetchCity() {
  if (typeof DecompressionStream === "undefined") return Promise.resolve();
  const night = isNight();
  early = { mesh: readMesh(`${DIR}city.bin`), night, light: bitmap(lightFile(night)) };
  return Promise.all([early.mesh, early.light]);
}

type Places = Record<string, WebGLUniformLocation | null>;
function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
  const at: Places = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; at[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
  return { p, at };
}

/** soft clouds (red) and grit (green) that repeat without a seam */
function noise() {
  const N = 256, px = new Uint8Array(N * N * 4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layer = (n: number) => { const g = Float32Array.from({ length: n * n }, rnd), s = (v: number) => v * v * (3 - 2 * v);
    return (x: number, y: number) => { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), q = (I: number, J: number) => g[(J % n) * n + (I % n)];
      return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  const L = [4, 8, 16, 32, 64].map(layer), W = [0.42, 0.26, 0.16, 0.1, 0.06], K = [32, 64, 128].map(layer);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    px[i] = 255 * Math.min(1, Math.max(0, (L.reduce((s, f, k) => s + f(x, y) * W[k], 0) - 0.5) * 1.7 + 0.5));
    px[i + 1] = 255 * (K[0](x, y) * 0.35 + K[1](x, y) * 0.35 + K[2](x, y) * 0.3);
    px[i + 3] = 255;
  }
  return { N, px };
}

/** all parts at their place, and lamps that wander from window to window */
const rest = () => {
  const pose = new Float32Array(256), lamps = new Float32Array(64);
  for (let i = 0; i < 32; i++) { pose[i * 8 + 3] = 1; lamps[i * 2] = 1; lamps[i * 2 + 1] = -1; }
  return { pose, lamps };
};

type Says = {
  progress: (share: number) => void;
  /** on the phone: where the opened paper leaves room for its building */
  hole: () => DOMRect | null;
  /** the monument of a paper: its own, or the newspaper */
  house: (id: string) => House;
};
export type City = ReturnType<typeof makeCity>;

/** Is there a graphics card? On a remote desktop the processor draws, and the browser says so only in the name of what draws. */
let drawer: boolean | null = null;
export function hasCard() {
  if (drawer !== null) return drawer;
  const gl = document.createElement("canvas").getContext("webgl"), info = gl?.getExtension("WEBGL_debug_renderer_info");
  drawer = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ""));
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return drawer;
}

export function makeCity(canvas: HTMLCanvasElement, start: Page, says: Says) {
  const card = hasCard();
  const gl = canvas.getContext("webgl2", { antialias: card, alpha: false, powerPreference: "high-performance" });
  if (!gl || typeof DecompressionStream === "undefined") { says.progress(1); return null; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const html = document.documentElement, front = canvas.closest<HTMLElement>(".look-ground");
  let page = start, dead = false, ready = false, raf = 0, last = 0, time = Math.random() * 60, clock = time;
  let climbed = 0, sunny = html.classList.contains("dark") ? 0 : 1, power = 0, lamps = 1, dusk = 0, hover = 0, leanX = 0, leanY = 0;
  type Shot = { eye: V3; aim: V3; tan: number; sx: number; sy: number; lines: number };
  let travel: { from: Shot; t: number; page: boolean } | null = null, jolt = 9, press = { x: 0, y: 0, t: 9 };
  let shot: Shot | null = null;
  const pointer = { x: 0, y: 0 };

  const city = program(gl, CITY_VS, CITY_FS), sky = program(gl, SKY_VS, SKY_FS), cast = program(gl, SUN_VS, SUN_FS);
  const bare = gl.createVertexArray();
  const tex = (unit_: number) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, t); return t; };
  const set = (k: number, v: number) => gl.texParameteri(gl.TEXTURE_2D, k, v);
  tex(2);
  const no = noise();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, no.N, no.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, no.px);
  gl.generateMipmap(gl.TEXTURE_2D);
  set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const shadow = tex(3);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  set(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); set(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  set(gl.TEXTURE_MIN_FILTER, gl.LINEAR); set(gl.TEXTURE_MAG_FILTER, gl.LINEAR); set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const dark = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  for (const u of [0, 1, 4]) { tex(u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([255])); } // until the real ones come

  /* ---------- what is drawn ---------- */
  type Body = { vao: WebGLVertexArrayObject; mesh: Mesh; light: WebGLTexture | null };
  const upload = (mesh: Mesh): Body => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.buf, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    const a = (i: number, n: number, kind: number, norm: boolean, off: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, kind, norm, CORNER, off); };
    a(0, 3, gl.UNSIGNED_SHORT, true, 0); a(1, 2, gl.UNSIGNED_SHORT, true, 6); a(2, 3, gl.BYTE, true, 10); a(3, 3, gl.UNSIGNED_BYTE, false, 13); a(4, 1, gl.UNSIGNED_SHORT, false, 16);
    gl.bindVertexArray(null);
    return { vao, mesh, light: null };
  };
  const picture = async (from: string | Promise<ImageBitmap>, unit_: number) => {
    const bmp = await (typeof from === "string" ? bitmap(from) : from);
    if (dead) return null;
    const t = tex(unit_);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bmp);
    set(gl.TEXTURE_MIN_FILTER, gl.LINEAR); set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  let came = 0, all: Body;
  const lit = [false, false]; // the light of the day and of the night: is it here?
  const lights: (Promise<unknown> | null)[] = [null, null];
  const lightOf = (day: number, from?: Promise<ImageBitmap>) => (lights[day] ??= picture(from ?? lightFile(!day), day ? 0 : 1).then(() => { lit[day] = !dead; }).catch(() => { lights[day] = null; }));
  const had = early; early = null;
  const one = () => { came += 1; if (!dead) says.progress(Math.min(1, came / 2)); };
  void Promise.all([
    (had?.mesh ?? readMesh(`${DIR}city.bin`)).then((m) => { if (!dead) { all = upload(m); one(); } }),
    lightOf(sunny, had && had.night === !sunny ? had.light : undefined).then(one),
  ]).then(() => { ready = !dead && !!all; }).catch(() => says.progress(1));

  /* ---------- the monuments of the papers ---------- */
  type Actor = { id: string; body: Body; two: House["two"]; since: number; how: ReturnType<typeof rest> };
  /** A monument stands still. Its glass is dark (group 0) and its lamps are on (group 1). Where two pictures take turns, each has five seconds: the lamps of
      the one (group 2) go out one after another while those of the other (group 3) come on, or the whole thing turns round and shows its back. */
  const TURN = 5, standing = () => { const s = rest(); s.lamps.set([0, 2, 1, 2, 1, 2, 0, 2]); return s; }, stands = standing();
  const turnsOf = (a?: Actor) => (a?.two ? Math.floor((clock - a.since) / TURN) : 0);
  const stance = (a: Actor) => {
    if (!a.two || actors.get(slot) !== a) return a.how; // one that the camera leaves stays as it is
    const n = turnsOf(a), u = !n ? 0 : calm.matches ? 1 : ((clock - a.since) % TURN) / (a.two === "turns" ? 0.95 : 0.6);
    if (a.two === "turns") { const half = (n ? n - 1 + heavy(u, 0.3, 0.9) : 0) * (Math.PI / 2); a.how.pose[2] = Math.sin(half); a.how.pose[3] = Math.cos(half); }
    else { const second = n ? (n % 2 ? Math.min(1, u) : Math.max(0, 1 - u)) : 0; a.how.lamps.set([second < 1 ? 1 : 0, 1 - second, second > 0 ? 1 : 0, second], 4); }
    return a.how;
  };
  const loading = new Map<string, Promise<Body | null>>(), order = new Map<string, number>(), actors = new Map<number, Actor>();
  const load = (id: string) => {
    const file = says.house(id).file;
    let p = loading.get(file);
    if (!p) {
      p = Promise.all([readMesh(`${DIR}stage/${file}.bin`), picture(`${DIR}stage/${file}.webp`, 4)]).then(([m, light]) => (dead ? null : { ...upload(m), light })).catch(() => { loading.delete(file); return null; });
      loading.set(file, p);
    }
    return p;
  };
  let slot = 0, wish = "", fogX = 0; // slot 0 is the tower
  /** every place on the street gets another number; the picture stays the same, because the street repeats */
  const renumber = (k: number) => {
    if (!k) return;
    const old = [...actors];
    actors.clear();
    for (const [s, a] of old) actors.set(s + k, a);
    slot += k; fogX -= k * PERIOD;
    for (const s of [shot, travel?.from]) if (s) { s.eye[0] += k * PERIOD; s.aim[0] += k * PERIOD; }
  };
  const depart = (isPage: boolean) => { if (shot) travel = { from: { ...shot, eye: [...shot.eye], aim: [...shot.aim] }, t: 0, page: isPage }; };
  const stand = (id: string, body: Body) => {
    let at = 0;
    for (const [s, a] of actors) if (a.id === id && s) at = s;
    if (!at) {
      const now = actors.get(slot), dirn = now && (order.get(id) ?? 0) < (order.get(now.id) ?? 0) ? -1 : 1;
      if (slot + dirn === 0) renumber(3); // the tower is not in the way
      at = slot + dirn;
      actors.set(at, { id, body, two: says.house(id).two, since: clock, how: says.house(id).two ? standing() : stands });
    }
    if (at !== slot) { depart(false); slot = at; actors.get(at)!.since = clock; }
  };

  /* ---------- the parts of the city that move: the halls of Teaching, the rows of the CV, the columns of Contact ---------- */
  type Slide = { at: number; from: number; to: number; t: number };
  const own = rest(), slider = (at: number): Slide => ({ at, from: at, to: at, t: 1 });
  const lamp = (part: number, light: number, share: number) => { own.lamps[part * 2] = light; own.lamps[part * 2 + 1] = share; };
  const slides = HALLS.map(() => slider(15)), cells = ROWS.map(() => ({ ...slider(0), lit: 0 }));
  let hall = 0, rowIn = 1.2, rowNow = 3, there = 0, wave = 0;
  const slide = (s: Slide, dt: number, seconds: number) => { if (s.t >= 1) return false; s.t = Math.min(1, s.t + dt / seconds); s.at = mix(s.from, s.to, heavy(s.t, 0.25, 0.94)); return s.t === 1; };
  const send = (s: Slide, to: number) => { if (s.to !== to) { s.from = s.at; s.to = to; s.t = 0; } };
  const parts = (dt: number) => {
    there += dt; wave += dt;
    HALLS.forEach((p, i) => {
      const s = slides[i];
      if (page !== "teaching") { if (!travel) { s.at = s.from = s.to = 15; s.t = 1; } }
      else {
        if (there > 0.25 + i * 0.13) send(s, !hall || hall === i + 1 ? 0 : 15);
        if (slide(s, dt, 0.5) && !travel) jolt = 0.03;
      }
      own.pose[p * 8 + 5] = s.at;
      lamp(p, 1, mix(0.1, 0.82, 1 - s.at / 15));
    });
    if (page === "cv") {
      if (card && (rowIn -= dt) < 0) { rowIn = 1.15; rowNow = (rowNow * 7 + 5) % 11; const s = cells[rowNow]; send(s, s.to ? 0 : rowNow % 2 ? 1 : -1); }
      cells.forEach((s, i) => {
        slide(s, dt, 0.55);
        const a = (-s.at * 5) / 150, x = PLACES.cv.x, o = ROWS[i] * 8, sin = Math.sin(a), cos = Math.cos(a); // about the middle of the curve, 150 m in front of the wall
        own.pose[o + 2] = Math.sin(a / 2); own.pose[o + 3] = Math.cos(a / 2);
        own.pose[o + 4] = x - (x * cos + 150 * sin); own.pose[o + 5] = -150 - (x * sin - 150 * cos);
        const goal = i / 11 < climbed * 1.02 + 0.03 ? 0.8 : 0.07; // what has been read is lit, from the street up
        s.lit += Math.sign(goal - s.lit) * Math.min(Math.abs(goal - s.lit), dt * 1.8);
        lamp(ROWS[i], 1, s.lit);
      });
    }
    if (page === "contact") {
      if (wave > 8.5) wave = 0;
      if (!card) wave = Math.min(wave, 1.9);
      COLUMNS.forEach((p, i) => { // out of the ground one after another; then now and then a wave runs through them
        const up = heavy((there - 0.18 - i * 0.035) / 0.42, 0.2, 0.96), down = (wave - 2 - i * 0.09) / 0.36, back = (wave - 2.5 - i * 0.09) / 0.3;
        own.pose[p * 8 + 6] = -23.5 * (1 - up) - (calm.matches ? 0 : 6 * (heavy(down) - heavy(back, 0.3, 0.95)));
      });
    }
  };

  /* ---------- where the camera stands ---------- */
  const words = { edge: 0, bars: 95, title: 0, line: 0, text: 0, at: 0, left: 1, dim: 0, band: 0 };
  const phone = () => innerWidth <= 768; // the width at which look.css puts the words under the picture; above it they stand beside each other, also on a tablet held upright
  const upright = () => phone() || innerWidth / innerHeight < 0.85;
  const beside = (): Room => {
    const w = innerWidth, h = innerHeight, hole = phone() ? says.hole() : null;
    if (hole) return { x0: -0.94, x1: 0.94, y0: 1 - ((hole.bottom - 6) / h) * 2, y1: 1 - ((hole.top + 14) / h) * 2 };
    if (phone() && words.text > words.line + 60 && PLACES[page].hand) { // the room between the title and the text; behind the text it goes down to the foot of the page
      const down = Math.min(1, scrollY / (h * 0.8));
      return { x0: -0.96, x1: 0.96, y0: mix(1 - ((words.text - 4) / h) * 2, -0.86, down), y1: mix(1 - ((words.line + 14) / h) * 2, 0, down) };
    }
    if (phone()) return { x0: -0.98, x1: 0.98, y0: -0.3, y1: 0.7 };
    const left = (words.edge ? words.edge + Math.max(20, w * 0.018) : w * 0.42) - (page === "contact" && upright() ? w * 0.22 : 0); // on a tablet held upright the wide Spears building goes a little behind the words, or it would be a toy
    return { x0: (left / w) * 2 - 1, x1: 1 - 40 / w, y0: -0.93, y1: 1 - (page === "publications" && slot ? Math.min(h * 0.46, Math.max(words.bars, words.title + 20 - scrollY)) * 2 : 190) / h }; // a paper's building stands under the title
  };
  /** a low building stands higher in the picture, with more of the street before it */
  const higher = (tall: number, room = beside()) => Math.max(0, Math.min(0.34, (room.y1 - room.y0 - tall) * 0.36));
  const wanted = (): Shot => {
    const wide = innerWidth / innerHeight, a = page === "publications" && slot ? actors.get(slot) : undefined, sway = Math.sin(time * 0.16) * 0.7;
    if (a) {
      const h = a.body.mesh.head, x = PLACES.publications.x + slot * PERIOD, eye = h.eye!, aim = h.aim!, room = beside();
      const f = fit(eye, aim, h.box!, room, wide, true);
      f.sy += higher(f.tall, room);
      return { eye: [x + eye[0] + leanX * 1.5 + sway, eye[1], eye[2] + leanY * 0.7], aim: [x + aim[0] + sway * 0.4, aim[1], aim[2]], tan: f.tan, sx: f.sx, sy: f.sy, lines: 0.8 };
    }
    const p = upright() || (page === "contact" && wide < 1.45) ? { // in a narrow room both towers are whole only from the front
      ...PLACES[page], ...PLACES[page].hand } : PLACES[page], up = p.lift * climbed;
    const f = p.box ? fit(p.eye, p.aim, p.box, beside(), wide, !!p.whole)
      : { tan: Math.tan((p.fov * (upright() ? 1.12 : 1) * Math.PI) / 360), sx: upright() ? 0 : p.side * Math.min(1, Math.max(0, (wide - 0.85) / 0.6)), sy: 0, tall: 9 };
    f.sy += p.box && !phone() ? higher(f.tall) : 0;
    const back = upright() && !p.box ? 1.18 : 1;
    return { eye: [p.x + p.eye[0] * back + leanX * 1.6 + sway, p.eye[1] * back, p.eye[2] + up + leanY * 0.8], aim: [p.x + p.aim[0], p.aim[1], p.aim[2] + up], tan: f.tan, sx: f.sx, sy: f.sy, lines: p.lines };
  };
  const between = (a: Shot, b: Shot, t: number): Shot => {
    const v = (x: V3, y: V3): V3 => [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)];
    return { eye: v(a.eye, b.eye), aim: v(a.aim, b.aim), tan: mix(a.tan, b.tan, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t), lines: mix(a.lines, b.lines, t) };
  };

  /** where the words stand: the right edge of the text and the lower end of the title, measured on the page twice a second */
  const measure = () => {
    const title = document.querySelector<HTMLElement>(".hero-header, .page-banner"), text = document.querySelector<HTMLElement>(".page");
    words.title = 0; words.edge = 0;
    const row = document.querySelector<HTMLElement>(".pub-filter"); // a building begins under the bars; its room had begun at 95 px, and in a low window the bar cut the top off the price tag's loop
    words.bars = row ? rowTop(row) + row.offsetHeight + 8 : 95;
    const line = document.querySelector<HTMLElement>(".page-banner-title");
    words.line = line ? line.getBoundingClientRect().bottom + scrollY : 0;
    words.text = text ? text.getBoundingClientRect().top + scrollY : 0;
    if (title) { let y = title.offsetHeight; for (let e: HTMLElement | null = title; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; words.title = y; }
    if (text && innerWidth > 768) for (const e of Array.from(text.children) as HTMLElement[]) if (e.offsetWidth) words.edge = Math.max(words.edge, e.offsetLeft + Math.min(e.offsetWidth, 1200));
  };
  /** the ground under the words is there with the first picture, and it follows the clock and not the count of pictures: on a slow computer the words stood on the bare city for seconds */
  const shading = (dt: number) => {
    if ((words.at -= dt) < 0) { words.at = travel ? 0.06 : 0.4; measure(); }
    const near = 1 - Math.exp(-dt * (travel ? 22 : 9));
    words.left += (words.edge / innerWidth - words.left) * near;
    words.dim += ((words.edge ? 1 : 0) - words.dim) * near;
    words.band += (words.title - words.band) * near;
    return [mix(1, mix(0.07, 0.13, sunny), words.dim), words.left, 1 - (words.band + 8 - scrollY) / innerHeight, mix(0.17, 0.5, sunny)];
  };

  /* ---------- how much is drawn ---------- */
  let quality = card ? 1 : 0.42, shadowEvery = card ? 1 : 0.25, lowered = 0, frames = 0, spent = 0, warm = 0;
  /** Without a graphics card the city stands still and sharp, and is drawn once a second for its lamps; while it moves it is drawn at every step,
      with fewer points. Every picture costs the processor 15 ms and more, and the page would stand still for as long. */
  let resting = false, awake = 1.6, again = 0, before = "";
  const rests = (dt: number, goal: number) => {
    if (card) return false;
    const now = [scrollY, innerWidth, innerHeight, sunny, lit, hover, slot, page, ready, power, turnsOf(actors.get(slot))].join();
    if (now !== before || travel || dusk > 0 || press.t < 1.2 || jolt < 0.4 || Math.abs(goal - climbed) > 0.004 || slides.some((s) => s.t < 1)) awake = 1.1;
    before = now;
    return (awake -= dt) < 0 && there > 1.6;
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, most = innerWidth < 700 ? 0.8e6 : 2.1e6;
    const d = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(most / Math.max(1, w * h))) * (resting ? 0.85 : quality);
    const W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  };
  /** the canvas measures itself from its first second on: fewer points, then a shadow that is drawn anew twenty times a second, then still fewer points */
  const easier = (gap: number) => {
    if (!ready || resting || gap > 0.25 || (warm += gap) < 0.4) return; // the first pictures compile and load
    frames += 1; spent += gap;
    if (spent < (lowered ? 1 : 0.6)) return;
    const mean = spent / frames;
    frames = 0; spent = 0;
    if (mean < (card ? 0.0192 : 0.03) || quality < 0.3) return;
    lowered += 1;
    if (card && lowered === 3) shadowEvery = 0.05; else quality *= mean > 0.03 ? 0.68 : 0.82;
  };

  /* ---------- one picture ---------- */
  type Item = { body: Body; from: number; n: number; x: number; pose: Float32Array; lamps: Float32Array; stage: number };
  const items = (x: number): Item[] => {
    const out: Item[] = [], m = all.mesh, base = PLACES.publications.x, alone = slot !== 0 && page === "publications";
    const piece = (name: string, at: number) => { const [f, n] = m.head.pieces![name]; out.push({ body: all, from: m.first[f], n: m.first[f + n] - m.first[f], x: at, ...own, stage: 0 }); };
    for (const name of Object.keys(PLACES) as Page[]) if (Math.abs(PLACES[name].x - x) < 260 && (!alone || name === "publications")) piece(name, 0);
    const near = Math.round((x - base) / PERIOD);
    for (let k = near - 2; k <= near + 3; k++) piece("street", base + k * PERIOD - STREET);
    for (const [s, a] of actors) if (s && (s === slot || travel) && Math.abs(base + s * PERIOD - x) < 260) out.push({ body: a.body, from: 0, n: a.body.mesh.index.length, x: base + s * PERIOD, ...stance(a), stage: 1 });
    return out;
  };
  const paint = (list: Item[], at: Places, lit: boolean) => {
    let body: Body | null = null, pose: Float32Array | null = null;
    for (const i of list) {
      if (i.body !== body) {
        body = i.body;
        gl.bindVertexArray(body.vao); gl.uniform3fv(at.uLo, body.mesh.head.lo); gl.uniform3fv(at.uSize, body.mesh.head.size);
        if (lit) { gl.uniform1f(at.uStage, i.stage); if (body.light) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, body.light); } }
      }
      if (i.pose !== pose) { pose = i.pose; gl.uniform4fv(at.uPose, pose); if (lit) gl.uniform2fv(at.uLamp, i.lamps); }
      gl.uniform3f(at.uMove, i.x, 0, 0);
      gl.drawElements(gl.TRIANGLES, i.n, gl.UNSIGNED_INT, i.from * 4);
    }
  };
  let clip = "";
  /** on the phone the canvas comes forward and is seen through the room that the opened paper leaves */
  const opening = () => {
    const hole = page === "publications" && phone() ? says.hole() : null;
    const now = hole ? `inset(${Math.max(0, hole.top).toFixed(1)}px ${Math.max(0, innerWidth - hole.right).toFixed(1)}px ${Math.max(0, innerHeight - hole.bottom).toFixed(1)}px ${Math.max(0, hole.left).toFixed(1)}px)` : "";
    if (front && now !== clip) { clip = now; front.style.clipPath = now; front.style.zIndex = now ? "5" : ""; }
    return hole;
  };

  let shadowAt = 9;
  const draw = (now: number) => {
    raf = 0;
    if (dead || document.hidden) return;
    raf = requestAnimationFrame(draw);
    const fresh = !last, gap = last ? (now - last) / 1000 : 0.016, dt = Math.min(0.05, gap);
    last = now;
    easier(gap);
    const pace = calm.matches ? 0.5 : 1;
    if (!resting) time += dt * pace;
    clock += dt * pace; jolt += dt; press.t += dt;
    const long = html.scrollHeight - innerHeight, goal = long > 40 ? Math.min(1, Math.max(0, scrollY / long)) : 0;
    climbed += (goal - climbed) * (1 - Math.exp(-dt * 14)); // nothing follows the hand later than 0.15 s
    if (card) { leanX += (pointer.x - leanX) * (1 - Math.exp(-dt * 12)); leanY += (pointer.y - leanY) * (1 - Math.exp(-dt * 12)); }
    const day = html.classList.contains("dark") ? 0 : 1;
    if (lit[day] || !ready) sunny = day; else void lightOf(day); // the page changes under the fog (parts.tsx, `turn`), so the picture changes at once
    if (ready && (dusk -= dt) < 0) power += Math.sign(lamps - power) * Math.min(Math.abs(lamps - power), dt / (lamps ? 0.7 : 0.48));
    parts(dt * pace);

    const shade = shading(fresh ? 1 : gap), hole = opening();
    let s = wanted();
    if (travel) {
      travel.t += dt / TRAVEL;
      s = between(travel.from, s, calm.matches ? (travel.t < 0.4 ? 0 : 1) : heavy(travel.t));
      if (travel.t >= 1) {
        travel = null; jolt = calm.matches ? 9 : 0; s = wanted();
        for (const k of [...actors.keys()]) if (page !== "publications" || !slot || Math.abs(k - slot) > 1) actors.delete(k);
      }
    }
    shot = { ...s, eye: [...s.eye], aim: [...s.aim] };
    const shake = jolt < 0.4 && !calm.matches ? Math.exp(-jolt * 13) * Math.sin(jolt * 95) : 0;
    s.eye[2] += shake * 0.4; s.aim[2] += shake * 0.9;

    resting = rests(dt, goal);
    if (!resting) again = 0; else if ((again -= dt) > 0) return; else again = 1;
    size();
    const W = canvas.width, H = canvas.height, { f, r, u } = look(s.eye, s.aim), asp = W / H;
    gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);
    if (ready) {
      // the sun comes over the left shoulder and creeps, so the shadows walk
      const az = SUN[0] + Math.sin(time * 0.07) * 0.16, up = SUN[1] * 0.72 + Math.cos(time * 0.07) * 0.05;
      const L = unit([Math.cos(az) * Math.cos(up), Math.sin(az) * Math.cos(up), Math.sin(up)]);
      const list = items(s.aim[0]);
      if (sunny > 0 && (travel || (shadowAt += dt) >= shadowEvery || shadowEvery === 1)) {
        shadowAt = 0;
        sun = sunLens(L, [s.aim[0], 0, 40 + (s.eye[2] > 40 ? s.eye[2] - 25 : 0)], 88);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
        gl.viewport(0, 0, 2048, 2048);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
        gl.useProgram(cast.p);
        gl.uniformMatrix4fv(cast.at.uSun, false, sun);
        paint(list, cast.at, false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      if (hole) { const k = W / innerWidth; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.max(0, Math.floor(H - (hole.bottom + 2) * k)), W, Math.max(1, Math.ceil((hole.height + 4) * k))); }
      gl.viewport(0, 0, W, H);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
      gl.useProgram(city.p);
      const c = city.at;
      gl.uniform1i(c.uDay, 0); gl.uniform1i(c.uNight, 1); gl.uniform1i(c.uNoise, 2); gl.uniform1i(c.uShadow, 3); gl.uniform1i(c.uBoth, 4);
      gl.uniformMatrix4fv(c.uView, false, lens(s.eye, r, u, f, s.tan, asp, s.sx, s.sy)); gl.uniformMatrix4fv(c.uSun, false, sun);
      gl.uniform3fv(c.uEye, s.eye); gl.uniform3fv(c.uL, L); gl.uniform1f(c.uFogX, fogX);
      gl.uniform1f(c.uT, clock); gl.uniform1f(c.uSunny, sunny); gl.uniform1f(c.uPower, power < 1 ? Math.floor(power * 7) / 7 : 1);
      gl.uniform1f(c.uHover, hover || -9); gl.uniform1f(c.uBeam, 13 + 22 * Math.sin(time * 0.29)); gl.uniform1f(c.uFog, 1);
      gl.uniform4fv(c.uShade, shade); gl.uniform3f(c.uPress, press.x * asp, 1 - press.y, press.t); gl.uniform2f(c.uRes, W, H);
      paint(list, c, true);
    } else { gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); }
    gl.useProgram(sky.p);
    const k = sky.at, rs = r.map((v) => v * s.tan * asp) as V3, us = u.map((v) => v * s.tan) as V3;
    // the shift of the lens turns the middle ray to the side
    gl.uniform3fv(k.uFwd, f.map((v, i) => v - rs[i] * s.sx - us[i] * s.sy) as V3); gl.uniform3fv(k.uRight, rs); gl.uniform3fv(k.uUp, us);
    gl.uniform2f(k.uC, asp * (0.5 + s.sx * 0.5), 0.56); gl.uniform2f(k.uDrift, (s.eye[0] + fogX) * 0.012, s.eye[2] * 0.012 + 3);
    gl.uniform3f(k.uPress, press.x * asp, 1 - press.y, press.t);
    gl.uniform1f(k.uT, time); gl.uniform1f(k.uSunny, sunny); gl.uniform1f(k.uLines, s.lines); gl.uniform1f(k.uFog, 1);
    gl.uniform4fv(k.uShade, shade); gl.uniform2f(k.uRes, W, H);
    gl.bindVertexArray(bare);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let sun = new Float32Array(16);

  const wake = () => { if (!document.hidden && !raf && !dead) { last = 0; raf = requestAnimationFrame(draw); } };
  const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2; } };
  const onDown = (e: PointerEvent) => { press = { x: e.clientX / innerWidth, y: e.clientY / innerHeight, t: 0 }; if (wave > 4.4) wave = 1.9; };
  document.addEventListener("visibilitychange", wake);
  addEventListener("pointermove", onMove, { passive: true });
  addEventListener("pointerdown", onDown, { passive: true });
  wake();

  return {
    go(to: Page) {
      if (to === page) return;
      if (page === "publications" && slot) renumber((to === "home" ? -2 : 6) - slot); // a place on the street where no other page stands
      depart(true);
      page = to; slot = 0; wish = ""; climbed = 0; words.at = 0; there = 0; wave = 0;
    },
    /** the building that the stage shows; without an id the tower of all papers */
    stage(id: string) {
      wish = id;
      if (!id) { if (slot) { renumber(1 - slot); depart(false); slot = 0; } return; }
      void load(id).then((body) => { if (body && wish === id && page === "publications" && !dead) stand(id, body); });
    },
    /** the order of the papers in the list */
    list(ids: string[]) { order.clear(); ids.forEach((id, i) => order.set(id, i)); },
    /** buildings that are fetched before they are wanted */
    near(ids: string[]) { ids.forEach((id) => void load(id)); },
    /** the hall of the section in view: 1 awards, 2 courses, 3 comments; 0 all */
    hall(n: number) { hall = n; },
    /** the light of the other mode, before the page changes to it */
    light(night: boolean) { return lightOf(night ? 0 : 1); },
    hover(floor: number) { hover = floor; },
    /** the lamps go out one after another, or come on; `after` waits, `at` says where they stand at the start */
    lamps(on: boolean, after = 0, at?: number) { lamps = on ? 1 : 0; dusk = after; if (at !== undefined) power = at; },
    end() {
      dead = true; cancelAnimationFrame(raf);
      if (front) { front.style.clipPath = ""; front.style.zIndex = ""; }
      document.removeEventListener("visibilitychange", wake); removeEventListener("pointermove", onMove); removeEventListener("pointerdown", onDown);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
