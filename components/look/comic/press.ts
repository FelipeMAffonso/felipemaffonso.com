/* The printing press: everything on the one canvas is printed here, with WebGL 2 and no library. A panel is a field between four straight cuts. The press
   prints its ground (a flat ink, dots of a second ink, black), then what stands in it (letters, his photo, a solid thing), and last the black border and
   the white gutter around it, so nothing ever crosses a border. All dots stand on one lattice, which belongs to the sheet and not to the panel. */
import { matrix, type Shape, type V3 } from "./solids";

export type P2 = [number, number];
export type RGB = [number, number, number];
/** The inks by number, as solids.ts counts them: black, paper, yellow, pink, cyan, orange, green, violet. */
export const INKS = ["#0b0a11", "#fdf8eb", "#ffdb0d", "#ff3d80", "#0faeed", "#ff8514", "#17b56b", "#733dd9"].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as RGB);
const [BLACK, PAPER] = INKS;

/** The ground of a panel. `lin`: dots of the second ink, angle in degrees, how much at its beginning and its end. `glow`: dots around the focus.
    `rays`: how many, where they begin and where they are widest (in half heights), 1 in the second ink or 2 in black. `shade`: black dots from one side. */
export type Style = { base: number; ink: number; lin?: [number, number, number]; glow?: number; rays?: [number, number, number, 1 | 2]; shade?: [number, number]; focus?: P2 };

const COMMON = `#version 300 es
precision highp float;
uniform float uPx, uPitch; uniform vec3 uInks[8]; uniform vec4 uMouse; uniform vec3 uEdge[4]; uniform vec2 uOrigin;
float inside(vec2 p) { float e = 1e5; for (int i = 0; i < 4; i++) e = min(e, dot(uEdge[i].xy, p) - uEdge[i].z); return e; }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// how much ink one point of the sheet has, when a share "cover" of it is printed in dots
float dots(vec2 p, float a, float cover) {
  float s = sin(a), c = cos(a); vec2 q = fract(mat2(c, s, -s, c) * p / uPitch) - 0.5;
  float r = sqrt(clamp(cover, 0., 1.) / 3.14159) * mix(1., 1.28, clamp(cover, 0., 1.)) - 0.02;
  return smoothstep(uPx, -uPx, (length(q) - r) * uPitch);
}
float near(vec2 p) { vec2 d = p - uMouse.xy; return uMouse.z * exp(-dot(d, d) / 16000.); }
`;
const FLAT_V = `#version 300 es
in vec2 aP; uniform vec2 uView; out vec2 vP;
void main() { vP = aP; gl_Position = vec4(aP.x / uView.x * 2. - 1., 1. - aP.y / uView.y * 2., 0., 1.); }`;
const FLAT_F = COMMON + `
in vec2 vP; out vec4 o;
uniform int uMode; uniform float uGutter, uBorder, uNight, uTime, uPhotoOn;
uniform vec3 uBase, uInk; uniform vec3 uLin; uniform float uGlow; uniform vec4 uRays; uniform vec2 uShade, uFocus, uSlip; uniform vec4 uBox, uCrop; uniform sampler2D uPhoto; uniform vec3 uGround;
vec3 plate(vec2 p) {
  vec2 s = p + uOrigin, q = p - uSlip, h = uBox.zw * 0.5, m = (q - uBox.xy) / h;
  float touch = near(p);
  vec2 d = q - (uBox.xy + (uFocus - 0.5) * uBox.zw); float r = length(d) / h.y;
  float at = dot(m, vec2(cos(uLin.x), sin(uLin.x))) * 0.5 + 0.5;
  float cover = mix(uLin.y, uLin.z, smoothstep(0.02, 0.98, at)) + uGlow * clamp(1.15 - r * 0.72, 0., 1.);
  cover += touch * 0.34 * step(0.001, abs(uLin.y) + abs(uLin.z) + abs(uGlow));
  vec3 c = mix(uBase, uInk, dots(s - uSlip, 1.309, cover));
  if (uRays.w > 0.) {
    float a = (atan(d.y, d.x) / 6.28318 + 0.5) * uRays.x, i = floor(a), f = abs(fract(a) - 0.5) * 2.;
    float grow = smoothstep(uRays.y * (0.75 + 0.6 * hash(i)), uRays.z, r) * (0.35 + 0.65 * hash(i + 31.));
    float w = 6.28318 / uRays.x * length(d) * 0.5;
    float ray = smoothstep(uPx, -uPx, (f - grow) * w) * step(0.001, grow);
    c = mix(c, uRays.w < 1.5 ? uInk : uInks[0], ray);
  }
  if (uPhotoOn > 1.5) { // the Spears building: its lines, its body and its windows
    vec2 k = uCrop.xy + ((p - uBox.xy) / uBox.zw + 0.5) * uCrop.zw;
    if (k.x > 0.001 && k.x < 0.999 && k.y > 0.004 && k.y < 0.996) {
      float line = texture(uPhoto, vec2(k.x, k.y / 3.)).r, body = texture(uPhoto, vec2(k.x, (k.y + 1.) / 3.)).r, pane = texture(uPhoto, vec2(k.x, (k.y + 2.) / 3.)).r;
      vec3 wall, glass = uInks[0], pen = uInks[0];
      if (uNight > 0.5) {
        // on a phone a dot is larger than a window, so the walls stay black there
        wall = mix(uInks[0], uInk, dots(s - uSlip, 0.7854, (0.02 + 0.3 * k.y * k.y + touch * 0.3) * smoothstep(420., 1100., uBox.z / uCrop.z)));
        // each window has its own number, and its lamp goes on and off by itself
        glass = mix(uInks[0], mix(uInks[2], uInks[5], dots(s, 0.7854, 0.5 * k.y)), smoothstep(-0.25, 0., sin(uTime * 0.21 + floor((pane - 0.3) / 0.7 * 16. + 0.5) * 2.4)));
        pen = uInk;
      } else wall = mix(uInks[1], uBase, dots(s - uSlip, 0.7854, 0.06 + 0.62 * k.y * k.y - touch * 0.2));
      c = mix(c, wall, smoothstep(0.4, 0.6, body));
      c = mix(c, glass, smoothstep(0.1, 0.2, pane));
      float fw = max(fwidth(line), 0.02);
      c = mix(c, pen, smoothstep(0.5 - fw, 0.5 + fw, line));
    }
  } else if (uPhotoOn > 0.) {
    vec2 u = (uCrop.xy + ((q - uBox.xy) / uBox.zw + 0.5) * uCrop.zw), k = (uCrop.xy + ((p - uBox.xy) / uBox.zw + 0.5) * uCrop.zw);
    if (u.x > 0.002 && u.x < 0.998 && u.y > 0.002 && k.x > 0.002 && k.x < 0.998) {
      u.y = min(u.y, 0.998); k.y = clamp(k.y, 0.002, 0.998);
      float tone = texture(uPhoto, vec2(u.x / 3., u.y)).r, him = texture(uPhoto, vec2((u.x + 1.) / 3., u.y)).r, inkT = texture(uPhoto, vec2((k.x + 2.) / 3., k.y)).r;
      // the lamp above him swings slowly from side to side, and the dots follow
      tone += ((u.x - 0.5) * sin(uTime * 0.55) * 0.3 + 0.02) * smoothstep(0.1, 0.45, tone) + touch * 0.22;
      float fw = max(fwidth(inkT), 0.02), line = smoothstep(0.5 - fw, 0.5 + fw, inkT);
      vec3 face;
      if (uNight > 0.5) {
        face = mix(uInks[0], uInks[3], dots(s - uSlip, 0.7854, tone * 1.05 - 0.12));
        face = mix(face, uInks[2], dots(s, 0.7854, tone * 1.7 - 0.95));
      } else face = mix(uInks[1], uInks[4], dots(s - uSlip, 0.7854, (1. - tone) * 1.05 - 0.18));
      c = mix(c, face, smoothstep(0.42, 0.58, him));
      c = mix(c, uInks[0], line);
    }
  }
  if (uShade.y > 0.) {
    float b = dot((p - uBox.xy) / h, vec2(cos(uShade.x), sin(uShade.x))) * 0.5 + 0.5;
    c = mix(c, uInks[0], dots(s, 0.7854, (b - (1. - uShade.y)) / max(uShade.y, 0.01) * 1.3 - touch * 0.4));
  }
  return c;
}
void main() {
  if (uMode == 2) { if (inside(vP) < uGutter * 0.5 + uBorder * 0.5) discard; o = vec4(plate(vP), 1.); return; }
  float e = inside(vP); if (e < 0.) discard;
  vec2 g = vP + uOrigin;
  // the pen that drew the border was held by a hand
  float b = uGutter * 0.5 + uBorder * (1. + 0.2 * sin(g.x * 0.031 + g.y * 0.043) + 0.12 * sin(g.x * 0.083 - g.y * 0.067));
  float white = smoothstep(uPx, -uPx, e - uGutter * 0.5), ink = smoothstep(uPx, -uPx, e - b);
  vec3 line = mix(uInks[0], uGround, white);
  // at night the border is as black as the gutter, and a thin line of the panel's ink shows where the cut runs
  if (uNight > 0.5) { ink = smoothstep(uPx, -uPx, e - b - 2.6); line = mix(uInk, line, smoothstep(uPx, -uPx, e - b)); }
  if (uMode == 1) { if (ink < 0.004) discard; o = vec4(line, 1.) * vec4(vec3(1.), ink); return; }
  o = vec4(mix(plate(vP), line, ink), 1.);
}`;
/* day and night: the picture of before stands in large dots over the new one. Each dot shrinks as a whole, the nearest to the button first, and has a thin edge of ink while it does */
const VEIL_F = COMMON + `
in vec2 vP; out vec4 o; uniform sampler2D uOld; uniform vec2 uSize, uFrom; uniform float uK, uDot, uFar;
void main() {
  const mat2 T = mat2(0.7071, 0.7071, -0.7071, 0.7071);
  vec2 q = T * (vP - uFrom) / uDot, c = floor(q); float in_ = -9., px = 1.2 / uDot, small = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    vec2 m = c + vec2(float(i), float(j)) + 0.5; // the middle of a dot
    float far = length(m) * uDot / uFar, k = clamp((uK * 1.55 - far) / 0.55, 0., 1.), r = 0.78 * (1. - k * k * (3. - 2. * k)), d = r - distance(q, m);
    if (d > in_) { in_ = d; small = smoothstep(0.76, 0.55, r); }
  }
  float a = smoothstep(-px, px, in_);
  if (a < 0.004) discard;
  float edge = smoothstep(0.075 + px, 0.075 - px, in_) * small;
  if (edge > 0.5) { o = vec4(uInks[0], a); return; }
  o = vec4(texture(uOld, vec2(vP.x / uSize.x, 1. - vP.y / uSize.y)).rgb, a);
}`;
const SOLID_V = `#version 300 es
in vec3 aP, aN, aH; in float aI; uniform mat4 uModel; uniform vec2 uView; uniform vec4 uCam; uniform float uHull;
out vec3 vN; out vec2 vP; flat out int vI; out vec3 vE;
void main() {
  vec4 q = uModel * vec4(aP, 1.); float w = uCam.w - q.z;
  vec2 c = uCam.xy + vec2(q.x, -q.y) * uCam.z / w;
  if (uHull > 0.) { vec3 h = mat3(uModel) * aH; vec2 n = vec2(h.x, -h.y); c += n / max(length(h), 1e-4) * uHull; }
  vP = c; vN = mat3(uModel) * aN; vI = int(aI + 0.5); vE = vec3(0., 0., uCam.w) - q.xyz;
  float n = uCam.w * 0.2, f = uCam.w * 2.2;
  gl_Position = vec4((c.x / uView.x * 2. - 1.) * w, (1. - c.y / uView.y * 2.) * w, (f + n) / (f - n) * w - 2. * f * n / (f - n) + (uHull > 0. ? 0.004 * w : 0.), w);
}`;
const SOLID_F = COMMON + `
in vec3 vN; in vec2 vP; flat in int vI; in vec3 vE; out vec4 o; uniform float uHull, uClip, uBare; uniform vec3 uLight;
void main() {
  if (inside(vP) < uClip) discard;
  if (uHull > 0. || vI == 0) {
    // a black thing has one bright edge, as in print
    vec3 k = normalize(vN); float rim = uHull > 0. || uBare > 0. ? 0. : step(dot(k, normalize(vE)), 0.5) * step(0.35, dot(k, normalize(vec3(uLight.xy, 0.))));
    o = vec4(mix(uInks[0], uInks[1], rim * 0.94), 1.); return;
  }
  vec3 n = normalize(vN); float l = dot(n, uLight) * 0.5 + 0.5 + near(vP) * 0.12;
  vec2 s = vP + uOrigin;
  vec3 c = mix(uInks[vI], uInks[0], dots(s, 0.7854, (0.74 - l) * 2.5));
  c = mix(c, uInks[0], smoothstep(0.34, 0.33, l));
  float shine = dot(n, normalize(uLight + normalize(vE)));
  c = mix(c, uInks[1], smoothstep(0.978, 0.983, shine) * (vI == 1 ? 0. : 1.));
  o = vec4(c, 1.);
}`;

export type Mesh = { vao: WebGLVertexArrayObject; n: number };
export type Camera = { x: number; y: number; size: number };
const D = 3.6; // how near the camera stands: near, for a strong perspective

export const mul = (a: number[], b: number[]): number[] => {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};

/** The four cuts around a convex field with its corners in the order left top, right top, right bottom, left bottom: direction to the inside, and distance. */
function edges(q: P2[]): Float32Array {
  const e = new Float32Array(12);
  for (let i = 0; i < 4; i++) {
    const [x, y] = q[i], [X, Y] = q[(i + 1) % 4], l = Math.hypot(X - x, Y - y);
    if (l < 0.01) { e[i * 3 + 2] = -1e5; continue; }
    const nx = -(Y - y) / l, ny = (X - x) / l;
    e.set([nx, ny, nx * x + ny * y], i * 3);
  }
  return e;
}

export class Press {
  readonly g: WebGL2RenderingContext;
  private flat: WebGLProgram; private solid: WebGLProgram; private veil: WebGLProgram; private old: WebGLTexture;
  private at = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private quad: WebGLVertexArrayObject; private buffer: WebGLBuffer; private photo: WebGLTexture | null = null; private street: WebGLTexture | null = null;
  w = 1; h = 1; d = 1; night = false; gutter = 12; border = 5;

  constructor(canvas: HTMLCanvasElement) {
    const g = canvas.getContext("webgl2", { alpha: false, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!g) throw new Error("no WebGL 2");
    this.g = g;
    const program = (v: string, f: string, names: string[]) => {
      const p = g.createProgram()!;
      for (const [kind, text] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) {
        const s = g.createShader(kind)!;
        g.shaderSource(s, text); g.compileShader(s); g.attachShader(p, s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s) ?? "shader");
      }
      names.forEach((n, i) => g.bindAttribLocation(p, i, n));
      g.linkProgram(p);
      this.at.set(p, new Map());
      return p;
    };
    this.flat = program(FLAT_V, FLAT_F, ["aP"]);
    this.solid = program(SOLID_V, SOLID_F, ["aP", "aN", "aH", "aI"]);
    this.veil = program(FLAT_V, VEIL_F, ["aP"]);
    this.old = g.createTexture()!;
    this.quad = g.createVertexArray()!; this.buffer = g.createBuffer()!;
    g.bindVertexArray(this.quad); g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  }
  private u(p: WebGLProgram, name: string) {
    const m = this.at.get(p)!;
    if (!m.has(name)) m.set(name, this.g.getUniformLocation(p, name));
    return m.get(name)!;
  }
  setPhoto(image: HTMLImageElement, street = false) {
    const g = this.g, t = g.createTexture();
    if (street) this.street = t; else this.photo = t;
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, image);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  get hasPhoto() { return !!this.photo; }
  mesh(shape: Shape): Mesh {
    const g = this.g, vao = g.createVertexArray()!, b = g.createBuffer()!;
    g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(shape.data), g.STATIC_DRAW);
    [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, at], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 40, at); });
    return { vao, n: shape.data.length / 10 };
  }

  /** Before a picture: how large the canvas is, where it lies on the sheet, the pointer, the pitch of the dots, the time. */
  begin(o: { origin: P2; mouse: [number, number, number]; pitch: number; time: number; clear: boolean }) {
    const { g } = this, ground = this.ground;
    g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
    g.disable(g.SCISSOR_TEST);
    if (o.clear) { g.clearColor(...ground, 1); g.clear(g.COLOR_BUFFER_BIT); }
    const inks = new Float32Array(INKS.flat());
    for (const p of [this.flat, this.solid, this.veil]) {
      g.useProgram(p);
      g.uniform2f(this.u(p, "uView"), this.w, this.h);
      g.uniform1f(this.u(p, "uPx"), 0.75 / this.d);
      g.uniform1f(this.u(p, "uPitch"), o.pitch);
      g.uniform3fv(this.u(p, "uInks"), inks);
      g.uniform4f(this.u(p, "uMouse"), ...o.mouse, 0);
      g.uniform2f(this.u(p, "uOrigin"), ...o.origin);
    }
    g.useProgram(this.flat);
    g.uniform1f(this.u(this.flat, "uGutter"), this.gutter);
    g.uniform1f(this.u(this.flat, "uBorder"), this.border);
    g.uniform1f(this.u(this.flat, "uNight"), this.night ? 1 : 0);
    g.uniform1f(this.u(this.flat, "uTime"), o.time);
    g.uniform3f(this.u(this.flat, "uGround"), ...ground);
    g.useProgram(this.solid);
    g.uniform1f(this.u(this.solid, "uClip"), this.gutter / 2 + this.border * 0.5);
    const l: V3 = this.night ? [-0.74, 0.36, 0.7] : [-0.5, 0.64, 0.64], n = Math.hypot(...l);
    g.uniform3f(this.u(this.solid, "uLight"), l[0] / n, l[1] / n, l[2] / n);
  }
  /** Keeps the picture that the canvas shows now, for cover(). */
  snap() {
    const g = this.g;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.old);
    g.copyTexImage2D(g.TEXTURE_2D, 0, g.RGB, 0, 0, g.drawingBufferWidth, g.drawingBufferHeight, 0);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  cover(k: number, from: P2) {
    const { g } = this, p = this.veil;
    g.useProgram(p);
    g.disable(g.SCISSOR_TEST); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.old);
    g.uniform2f(this.u(p, "uSize"), this.w, this.h); g.uniform2f(this.u(p, "uFrom"), ...from); g.uniform1f(this.u(p, "uK"), k); g.uniform1f(this.u(p, "uDot"), this.w < 700 ? 34 : 58);
    g.uniform1f(this.u(p, "uFar"), Math.hypot(Math.max(from[0], this.w - from[0]), innerHeight)); // the farthest corner of the window
    this.points([0, 0, this.w, 0, this.w, this.h, 0, 0, this.w, this.h, 0, this.h]);
  }
  get ground(): RGB { return this.night ? BLACK : PAPER; }

  /** Only this field of the canvas is touched until the next one. */
  only(q: P2[]) {
    const g = this.g, x0 = Math.min(...q.map((p) => p[0])) - 1, x1 = Math.max(...q.map((p) => p[0])) + 1, y0 = Math.min(...q.map((p) => p[1])) - 1, y1 = Math.max(...q.map((p) => p[1])) + 1;
    g.enable(g.SCISSOR_TEST);
    g.scissor(Math.floor(x0 * this.d), Math.floor((this.h - y1) * this.d), Math.max(0, Math.ceil((x1 - x0) * this.d)), Math.max(0, Math.ceil((y1 - y0) * this.d)));
  }
  private points(list: number[]) {
    const g = this.g;
    g.bindVertexArray(this.quad); g.bindBuffer(g.ARRAY_BUFFER, this.buffer); g.bufferData(g.ARRAY_BUFFER, new Float32Array(list), g.DYNAMIC_DRAW);
    g.drawArrays(g.TRIANGLES, 0, list.length / 2);
  }
  /** Tells the press the panel that it prints now. */
  private panel(q: P2[], s: Style, slip: P2, crop?: [number, number, number, number], street = false) {
    const { g } = this, p = this.flat, x0 = Math.min(q[0][0], q[3][0]), x1 = Math.max(q[1][0], q[2][0]), y0 = Math.min(q[0][1], q[1][1]), y1 = Math.max(q[2][1], q[3][1]);
    g.useProgram(p);
    g.uniform3fv(this.u(p, "uEdge"), edges(q));
    g.uniform4f(this.u(p, "uBox"), (x0 + x1) / 2, (y0 + y1) / 2, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    this.style(s);
    g.uniform2f(this.u(p, "uSlip"), ...slip);
    const picture = street ? this.street : this.photo;
    g.uniform1f(this.u(p, "uPhotoOn"), crop && picture ? (street ? 2 : 1) : 0);
    if (crop && picture) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, picture); g.uniform4f(this.u(p, "uCrop"), ...crop); }
    return [x0, y0, x1, y1];
  }
  private style(s: Style) {
    const { g } = this, p = this.flat, rad = Math.PI / 180, [a, from, to] = s.lin ?? [0, 0, 0], [n, r0, r1, which] = s.rays ?? [1, 0, 1, 0];
    g.uniform3f(this.u(p, "uBase"), ...INKS[s.base]); g.uniform3f(this.u(p, "uInk"), ...INKS[s.ink]);
    g.uniform3f(this.u(p, "uLin"), a * rad, from, to);
    g.uniform1f(this.u(p, "uGlow"), s.glow ?? 0);
    g.uniform4f(this.u(p, "uRays"), n, r0, r1, which);
    g.uniform2f(this.u(p, "uShade"), (s.shade?.[0] ?? 0) * rad, s.shade?.[1] ?? 0);
    g.uniform2f(this.u(p, "uFocus"), ...(s.focus ?? [0.5, 0.5]));
  }
  fill(q: P2[], s: Style, slip: P2, crop?: [number, number, number, number], street = false) {
    const { g } = this, [x, y, X, Y] = this.panel(q, s, slip, crop, street);
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    g.uniform1i(this.u(this.flat, "uMode"), 0);
    this.points([x, y, X, y, X, Y, x, y, X, Y, x, Y]);
  }
  /** Black blocks, and what the knife took out of them, which shows the ground again; the second round is printed over the first. */
  letters(q: P2[], s: Style, ink: Style, slip: P2, rounds: [number[], number[]][]) {
    const { g } = this;
    this.panel(q, s, slip);
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    g.uniform1i(this.u(this.flat, "uMode"), 2);
    for (const [blocks, cuts] of rounds) {
      if (!blocks.length) continue;
      this.style(ink); this.points(blocks);
      this.style(s); this.points(cuts);
    }
  }
  ring(q: P2[], s: Style) {
    const { g } = this, [x, y, X, Y] = this.panel(q, s, [0, 0]);
    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND);
    g.uniform1i(this.u(this.flat, "uMode"), 1);
    this.points([x, y, X, y, X, Y, x, y, X, Y, x, Y]);
  }
  /** A solid thing in the panel; the canvas must be limited to the panel with only(). */
  thing(q: P2[], cam: Camera, parts: { mesh: Mesh; m: number[]; bare?: boolean }[]) {
    const { g } = this, p = this.solid;
    g.useProgram(p);
    g.uniform3fv(this.u(p, "uEdge"), edges(q));
    g.uniform4f(this.u(p, "uCam"), cam.x, cam.y, (cam.size / 2.5) * D, D);
    g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.disable(g.BLEND);
    const line = Math.min(7, Math.max(2.4, cam.size * 0.0125)), draw = (hull: number) => {
      g.uniform1f(this.u(p, "uHull"), hull);
      g.cullFace(hull ? g.FRONT : g.BACK);
      for (const { mesh, m, bare } of parts) {
        if (hull && bare) continue;
        g.uniform1f(this.u(p, "uBare"), bare ? 1 : 0);
        g.uniformMatrix4fv(this.u(p, "uModel"), false, m);
        g.bindVertexArray(mesh.vao); g.drawArrays(g.TRIANGLES, 0, mesh.n);
      }
    };
    draw(0); draw(line);
  }
}
export { matrix };
