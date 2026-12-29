/* THE ROBOT LIVES. He stands in the frame on Home as behind a window: his hair comes out over the upper edge, and the room behind him has depth. His eyes go first
   and his head follows: to the mouse, or, when nobody moves it, here and there. He blinks, breathes, bows while his page is left and looks up when somebody arrives.
   A press makes him nod: the line of his mouth and the lights in his beard answer. robot.ts has his shape, robot-paint.ts his paint; road.ts puts the frame up. */
import { CORNER, ROW, buildRobot, type Bust, type Shape } from "./robot";
import { BOT_FS, BOT_VS, RINGS, SIDES, WIRE } from "./robot-paint";
import { hasCard, places, program, type Places } from "./gl";

const MEASURES = "/looks/neon/robot.json";
let bust: Promise<Bust> | null = null;
const breath = () => new Promise<void>((go) => setTimeout(go));
/** his measures are fetched, and he is made from them in pieces of a few thousandths of a second */
export const fetchHim = () => (bust ??= fetch(MEASURES).then((r) => r.json() as Promise<Shape>).then(async (shape) => {
  const work = buildRobot(shape, hasCard() ? 2 : 1, hasCard() ? 1 : 0.5);
  for (;;) { const s = work.next(); if (s.done) return s.value; await breath(); }
}).catch((e) => { bust = null; throw e; }));

/** the frame in his own units: half its breadth, its lower and upper edge, how far before him it stands, and how far his hair may come out above */
export const FRAME = { x: 1.26, low: -1.63, top: 1.25, z: 0.9, over: 0.44 };
const FAR = 7.4; // from his middle to us
const NEAR = 1, END = 20;
const TURNED = 0.22; // at rest he is turned a little towards the words, as on his photo
/** where he looks when nobody moves the mouse: to the right, down; 0 0 is at us */
const GLANCES = [[0, 0], [-0.42, 0.03], [0, 0], [0.4, 0.1], [0.12, -0.12], [0, 0], [-0.24, 0.16], [0.34, -0.04]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const chance = (n: number) => { const s = Math.sin(n * 91.3458) * 47453.5453; return s - Math.floor(s); };

export type Moment = {
  /** seconds since the last picture, and the clock of the theme */
  dt: number; time: number;
  /** the size of his picture in points */
  w: number; h: number;
  /** how bright his sign burns, and whether we stand before it */
  on: number; here: boolean;
  day: number; calm: boolean;
  /** the 27 numbers of the world he stands in (moods.ts) */
  colors: Float32Array;
  /** where the mouse is, from the middle of his frame, in shares of the window; null: nobody has moved it for a while */
  hand: { x: number; y: number } | null;
  /** 1: the words stand at his right in the picture, -1: at his left */
  side: number;
  /** the wind of the drive */
  wind: number;
};
export type Him = ReturnType<typeof makeHim>;

export function makeHim(gl: WebGL2RenderingContext) {
  const card = hasCard(), prog = program(gl, BOT_VS, BOT_FS);
  let at: Places | null = null, ready = false, gone = false;
  const kill: (() => void)[] = [];

  /* ---------- his body ---------- */
  type Part = { vao: WebGLVertexArrayObject; draw: () => void; kind: number };
  let parts: Part[] = [], lenses: (() => void) | null = null;
  const fill = (kind: number, data: Float32Array | Uint32Array | Uint16Array) => { const b = gl.createBuffer()!; gl.bindBuffer(kind, b); gl.bufferData(kind, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW); kill.push(() => gl.deleteBuffer(b)); };
  const body = (sizes: number[], stride: number, each: number) => { const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); kill.push(() => gl.deleteVertexArray(vao)); return (data: Float32Array) => { fill(gl.ARRAY_BUFFER, data); let off = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, each); off += n; }); return vao; }; };
  /** the triangles of a hose with `rings` rings of `sides` corners */
  const hose = (rings: number, sides: number, round: boolean) => { const l: number[] = []; for (let r = 0; r < rings; r++) for (let c = 0; c < (round ? sides : sides - 1); c++) { const d = (c + 1) % sides, a = r * sides, b = a + sides; l.push(a + c, a + d, b + d, a + c, b + d, b + c); } return new Uint16Array(l); };
  const bring = (b: Bust) => {
    if (gone || ready) return;
    const vao = body([4, 4, 1], CORNER, 0)(b.corners), both = new Uint32Array(b.solid.length + b.clear.length);
    both.set(b.solid); both.set(b.clear, b.solid.length); fill(gl.ELEMENT_ARRAY_BUFFER, both);
    parts = [{ vao, kind: 0, draw: () => gl.drawElements(gl.TRIANGLES, b.solid.length, gl.UNSIGNED_INT, 0) }];
    lenses = () => { gl.bindVertexArray(vao); gl.uniform1i(at!.uKind, 0); gl.drawElements(gl.TRIANGLES, b.clear.length, gl.UNSIGNED_INT, b.solid.length * 4); };
    for (const [kind, rows, rings, sides, round] of [[1, b.strands, RINGS, SIDES, false], [2, b.wires, WIRE, 3, true]] as const) {
      const v = body([4, 4, 4], ROW, 1)(rows), l = hose(rings, sides, round);
      fill(gl.ELEMENT_ARRAY_BUFFER, l);
      parts.push({ vao: v, kind, draw: () => gl.drawElementsInstanced(gl.TRIANGLES, l.length, gl.UNSIGNED_SHORT, 0, rows.length / ROW) });
    }
    gl.bindVertexArray(null);
    ready = true;
  };

  /* ---------- the picture that he is drawn into ---------- */
  let pic: { w: number; h: number; fb: WebGLFramebuffer; to: WebGLFramebuffer | null; t: WebGLTexture; end: () => void } | null = null;
  const size = (w: number, h: number) => {
    if (pic && pic.w === w && pic.h === h) return pic;
    pic?.end();
    const wide = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), kind = wide ? gl.RGBA16F : gl.RGBA8;
    const t = gl.createTexture()!, fb = gl.createFramebuffer()!, to = card ? gl.createFramebuffer()! : null, z = gl.createRenderbuffer()!, c = card ? gl.createRenderbuffer()! : null;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, kind, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const n = card ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES)) : 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    if (c) { gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, kind, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindFramebuffer(gl.FRAMEBUFFER, to); }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return (pic = { w, h, fb, to, t, end: () => { gl.deleteTexture(t); gl.deleteFramebuffer(fb); gl.deleteFramebuffer(to); gl.deleteRenderbuffer(z); gl.deleteRenderbuffer(c); } });
  };

  /* ---------- how he moves ---------- */
  const eye = [0, -0.12, FAR], see = new Float32Array(16), turn = new Float32Array(9);
  let yaw = 0, pitch = 0, vYaw = 0, vPitch = 0, gx = 0, gy = 0; // the head and its speed; where his eyes look
  let up = 0, run = 0, nodded = 9, glance = 0, until = 2.4, blinkAt = 1.8, shut = 9, count = 0;
  const spring = (x: number, v: number, to: number, w: number, dt: number) => { const d = x - to, n = v + w * d, e = Math.exp(-w * dt); return [to + (d + n * dt) * e, (v - w * n * dt) * e]; };
  const move = (m: Moment) => {
    const { dt, calm } = m, k = calm ? 0.5 : 1;
    up = clamp(up + (m.here ? dt / 0.9 : -dt / 0.4)); nodded += dt; shut += dt; until -= dt; blinkAt -= dt;
    if (until < 0) { glance = (glance + 1) % GLANCES.length; until = (1.9 + 2.6 * chance(++count)) / k; if (!calm && shut > 0.6 && glance % 2) shut = 0; } // one blinks when one looks elsewhere
    if (blinkAt < 0) { shut = 0; blinkAt = 2.6 + 3.8 * chance(++count); if (chance(count * 3.1) > 0.8) blinkAt = 0.32; }
    const greet = nodded < 1.4, [lx, ly] = greet ? [0, 0] : m.hand ? [clamp(m.hand.x * 1.3, -0.66, 0.66), clamp(m.hand.y * 1.1, -0.42, 0.5)] : GLANCES[glance];
    const quick = 1 - Math.exp(-dt * (calm ? 5 : 15));
    // the eyes: only as far as they can turn in the head
    gx += (clamp(lx, yaw - 0.42, yaw + 0.42) - gx) * quick; gy += (clamp(ly, pitch - 0.22, pitch + 0.2) - gy) * quick;
    const rest = m.side * TURNED, nod = calm ? 0 : 0.42 * Math.exp(-4.6 * nodded) * Math.sin(9.5 * nodded);
    [yaw, vYaw] = spring(yaw, vYaw, (m.hand || greet ? lx * 0.72 : rest + lx * 0.62) * k, calm ? 2.2 : 5, dt);
    [pitch, vPitch] = spring(pitch, vPitch, (m.hand || greet ? ly * 0.7 : ly * 0.6) * k + (1 - ease(up)) * 0.42, calm ? 2.6 : 5.5, dt);
    run += dt * (1.5 + (greet ? 8 * (1 - nodded / 1.4) : 0)) * k;
    // the window: when the mouse goes to one side, one sees more of the room at the other
    eye[0] += ((m.hand ? m.hand.x * 1.1 : 0.22 * Math.sin(m.time * 0.27)) * k - eye[0]) * (1 - Math.exp(-dt * 3));
    eye[1] = -0.12 + 0.012 * Math.sin(m.time * 1.6);
    return { pitch: pitch + nod + 0.011 * Math.sin(m.time * 1.6) * k, blink: Math.max(shut < 0.07 ? shut / 0.07 : shut < 0.11 ? 1 : clamp(1 - (shut - 0.11) / 0.13), 1 - ease(clamp(up * 2.2 - 0.7))), say: greet ? (1 - nodded / 1.4) * (0.45 + 0.55 * Math.abs(Math.sin(nodded * 17))) : 0 };
  };
  /** a camera that looks through the frame, wherever it stands: the frame stays where it is */
  const aim = () => {
    const { x, low, top, over, z } = FRAME, hw = x, hh = (top + over - low) / 2, cy = low + hh, d = eye[2] - z, K = (END + NEAR) / (END - NEAR);
    see.set([d / hw, 0, 0, 0, 0, d / hh, 0, 0, -eye[0] / hw, -(eye[1] - cy) / hh, -K, -1, (-eye[0] * d + eye[0] * eye[2]) / hw, (-eye[1] * d + (eye[1] - cy) * eye[2]) / hh, K * eye[2] - (2 * END * NEAR) / (END - NEAR), eye[2]]);
  };
  const head = (y: number, p: number, r: number) => { // first the nod, then the turn, then the lean
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const a = [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]; // columns
    for (let c = 0; c < 3; c++) { const [X, Y, Z] = [a[c * 3], a[c * 3 + 1], a[c * 3 + 2]]; turn.set([X * cr - Y * sr, X * sr + Y * cr, Z], c * 3); }
  };

  return {
    /** his measures have come */
    bring,
    get there() { return ready; },
    get texture() { return pic?.t ?? null; },
    eye,
    greet() { if (nodded > 0.35) { nodded = 0; shut = 0; } },
    /** moves him by one moment and draws him into his own picture */
    draw(m: Moment) {
      if (!ready) return;
      const p = move(m), to = size(m.w, m.h);
      at ??= places(gl, prog);
      aim(); head(yaw, p.pitch, -yaw * 0.10);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h);
      gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(at.uSee, false, see); gl.uniformMatrix3fv(at.uHead, false, turn); gl.uniform3f(at.uPivot, 0, -0.55, -0.1); gl.uniform3f(at.uEye, eye[0], eye[1], eye[2]);
      const c = m.colors; // left lines, right lines, the sky above and at the horizon
      gl.uniform3f(at.uA, c[0], c[1], c[2]); gl.uniform3f(at.uB, c[3], c[4], c[5]); gl.uniform3f(at.uLow, c[12], c[13], c[14]); gl.uniform3f(at.uSky, c[15], c[16], c[17]);
      gl.uniform1f(at.uT, m.time); gl.uniform1f(at.uDay, m.day); gl.uniform1f(at.uOn, clamp(m.on)); gl.uniform1f(at.uRun, run); gl.uniform1f(at.uSay, p.say); gl.uniform1f(at.uBlink, p.blink); gl.uniform1f(at.uWind, mix(0.10, 0.8, m.wind) * (m.calm ? 0.4 : 1));
      gl.uniform2f(at.uLook, Math.sin(gx), -Math.sin(gy));
      for (const one of parts) { gl.bindVertexArray(one.vao); gl.uniform1i(at.uKind, one.kind); one.draw(); }
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); lenses?.(); gl.disable(gl.BLEND); gl.depthMask(true);
      if (to.to) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.to); gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.generateMipmap(gl.TEXTURE_2D);
    },
    end() { gone = true; pic?.end(); kill.forEach((k) => k()); gl.deleteProgram(prog); },
  };
}
