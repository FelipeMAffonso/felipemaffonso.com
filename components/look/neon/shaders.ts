/* What the graphics card draws of the road. Light is computed in numbers without an upper end, so that a tube can be much brighter than white; the last step
   adds its glow and turns it into screen colors. `L` is the way back: a screen color as light.

   Every pass has `uDay`, from 0 (night) to 1 (day), and all colors go from one to the other with it, because the change is the sun that rises or sinks. */

/** `num`: a color, and 0 where it is no number. It reads the bits, because a graphics driver may take isnan() out. One pixel that is no number is spread by the glow and kept by
    the long exposure, until it is a black hole over half the window (Dec 28, 2026; scripts/themes/neon/black.py). `aside`: a power of what is left of 1; two directions of length 1
    can give a hair more than 1 together, and a power of less than nothing is no number. */
export const NUM = /* glsl */ `
vec3 num(vec3 c) { uvec3 b = floatBitsToUint(c) & 0x7f800000u; return vec3(b.r == 0x7f800000u ? 0. : c.r, b.g == 0x7f800000u ? 0. : c.g, b.b == 0x7f800000u ? 0. : c.b); }
float aside(float facing, float k) { return pow(max(1. - facing, 0.), k); }`;
const HEAD = /* glsl */ `#version 300 es
precision highp float;
uniform float uDay, uT;${NUM}
vec3 L(vec3 c) { return -log(1. - min(pow(c, vec3(2.2)), .985)); }
vec3 dn(vec3 night, vec3 day) { return mix(L(night), L(day), uDay); }
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
uniform vec3 uP0[9], uP1[9]; uniform float uFront;             // the world before and behind the wave, and how far from us the wave is (moods.ts)
float behind(float d) { return 1. - smoothstep(uFront - 7., uFront + 5., d); }
float crest(float d) { float x = (d - uFront) / (3. + uFront * .05); return exp(-x * x) * smoothstep(3., 26., d); }
vec3 pal(int i, float b) { return mix(uP0[i], uP1[i], b); }
`;

/** a point of the world on the screen. The road bends: what is far ahead goes to the side. uAt and uTurn put a sign at its place. */
const PLACE = /* glsl */ `
uniform mat4 uView; uniform vec3 uEye, uAt; uniform vec2 uTurn; uniform float uBend;
vec3 bend(vec3 p) { float d = max(p.y - uEye.y, 0.); p.x += uBend * d * d; return p; }
vec3 place(vec3 p) { return uAt + vec3(p.x * uTurn.x - p.y * uTurn.y, p.x * uTurn.y + p.y * uTurn.x, p.z); }`;

/** the air between us and a far thing; the light of up to four signs and of the two rails on a place */
const AIR = /* glsl */ `
uniform vec4 uLamp[4]; uniform vec3 uLampC[4];
vec3 air(vec3 c, float d) { float f = 1. - exp(-pow(d / mix(210., 260., uDay), 1.6)); return mix(c, pal(4, behind(d)) * mix(.26, .9, uDay), f); }
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 v = uLamp[i].xyz - p; float q = dot(v, v); sum += uLampC[i] * uLamp[i].w * (.35 + .65 * max(dot(n, v) / sqrt(q), 0.)) * 26. / (14. + q); }
  float side = p.x < 0. ? 0. : 1., r = max(abs(abs(p.x) - 6.4), .0) + max(p.z - .7, 0.);
  return sum + pal(side > .5 ? 1 : 0, behind(p.y - uEye.y)) * (.36 * exp(-r * .42) + .6 * exp(-r * 1.7));
}`;

export const QUAD_VS = /* glsl */ `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 1., 1.); }`;

/* ---------- the sky: a sun cut by slits, mountains, a city far away, stars ---------- */
export const SKY_FS = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 o;
uniform vec3 uFwd, uRight, uUp, uSun; uniform vec2 uFar, uSlit; uniform float uFlip, uS;
float n1(float x, float per) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(mod(i, per)), h1(mod(i + 1., per)), f); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec3 ramp(float e, vec3 a, vec3 b, vec3 c, vec3 d) { return e < .11 ? mix(a, b, smoothstep(0., .11, e)) : e < .32 ? mix(b, c, (e - .11) / .21) : mix(c, d, min(1., (e - .32) / .36)); }
void main() {
  vec3 d = normalize(uFwd + uRight * (vUv.x * 2. - 1.) + uUp * (vUv.y * 2. - 1.));
  d.z *= uFlip;
  float el = asin(clamp(d.z, -1., 1.)), az = atan(d.x, d.y), e = max(el, 0.), px = max(fwidth(el), 1e-5);
  float high = 300. + e * 760., b = behind(high);                // the wave runs along the ground first, then up the sky
  vec3 A = pal(0, b), B = pal(1, b), C = pal(2, b), low = pal(3, b), mid = pal(4, b), c = ramp(e, low, mid, pal(5, b), pal(6, b));
  // the light around the sun
  vec2 q = vec2(az - uSun.x, el - uSun.y) / uSun.z; float r = length(q);
  c += mix(mid * .75, low * .35, uDay) * exp(-max(r - .9, 0.) * 1.5);
  // thin bands of cloud, lit from below
  float cl = n2(vec2(az * 3.1 + uT * .006, el * 26.)) * .6 + n2(vec2(az * 8.3 - uT * .004, el * 61.)) * .4;
  cl = smoothstep(.56, .86, cl) * smoothstep(.02, .10, e) * smoothstep(.55, .2, e);
  c = mix(c, mix(low * (1.1 - e * 2.), L(vec3(1., .98, .95)), uDay), cl * mix(.34, .6, uDay));
  // stars
  vec2 g = vec2(az, el) * 95.; vec2 id = floor(g), f = fract(g) - .5; float s = h2(id);
  if (s > .93) { vec2 off = vec2(h2(id + 3.), h2(id + 7.)) - .5; float b = .5 + .5 * sin(uT * (.5 + s * 1.4) + s * 90.); c += vec3(.85, .8, 1.) * smoothstep(.13, .0, length(f - off * .7)) * (.35 + .65 * b) * (s - .93) * 16. * smoothstep(.14, .5, e) * (1. - uDay); }
  // the sun, and its slits, which sink slowly
  float disc = 1. - smoothstep(1. - px / uSun.z * 1.2, 1., r);
  if (disc > 0.) {
    float t = (.30 - q.y) / 1.3, per = uSlit.x, k = fract(t * per - uT / 22.), open = mix(.12, .70, clamp(t, 0., 1.)), aa = px / uSun.z * per / 1.3;
    float slit = t > 0. ? smoothstep(open + aa, open - aa, k) * smoothstep(0., .1, t) : 0.;
    vec3 face = mix(pal(8, b), pal(7, b), smoothstep(-.75, .8, q.y));
    float hole = uSlit.y > .02 ? smoothstep(uSlit.y + px / uSun.z, uSlit.y - px / uSun.z, r) : 0.;   // a ring: the sky is seen through it, a little darker
    c = mix(c, face * mix(1.2, 1., uDay), disc * (1. - slit * (1. - smoothstep(0., .3, uSlit.y))) * (1. - hole * .94));
  }
  // two rows of mountains, low where the road leads
  float gap = smoothstep(.03, .5, abs(az));
  float m2 = (.018 + .13 * gap) * (.45 + .9 * n1(az * 3.7 + 40., 64.) + .30 * n1(az * 13. + 40., 256.) + .08 * n1(az * 47., 256.)) * uFar.x;
  float m1 = (.012 + .085 * gap) * (.35 + 1.1 * n1(az * 5.1 + 11., 64.) + .34 * n1(az * 19. + 9., 256.)) * uFar.x;
  if (el < m2) { float k = clamp(1. - (m2 - el) / .11, 0., 1.); vec3 far = mix(pal(5, b), mid, .30); c = mix(far * mix(.30, .80, uDay), far * mix(.55, .92, uDay), k * k); c += A * smoothstep(2.6 * px, 0., m2 - el) * mix(1.1, .3, uDay); }
  if (el < m1) {
    float k = clamp((m1 - el) / .07, 0., 1.);
    vec3 near = mix(pal(6, b), pal(5, b), .45); c = mix(near * mix(.35, .74, uDay), near * mix(.62, .86, uDay), k);
    // the lines of a drawn mountain
    float u = az * 34. + n1(az * 9., 256.) * 2., w = (m1 - el) * 60.; vec2 aa = fwidth(vec2(u, w));
    float net = max(smoothstep(aa.x * 1.6, 0., abs(fract(u) - .5)) , smoothstep(aa.y * 1.6, 0., abs(fract(w) - .5)));
    c += C * net * .38 * (1. - k * .6) * mix(1., .35, uDay);
    c += B * smoothstep(2.4 * px, 0., m1 - el) * mix(1.1, .4, uDay);
  }
  // the city at the end of the road
  if (uFar.y > .01) for (int i = 0; i < 2; i++) {
    float n = i == 0 ? 70. : 44., x = az * n + float(i) * 7.3, bl = floor(x), hh = (.02 + (.10 + .05 * float(1 - i)) * pow(h1(bl * 1.7 + float(i) * 31.), 1.7) * exp(-az * az * 1.6)) * uFar.y;
    if (el < hh) {
      c = mix(pal(5, b), pal(6, b), .3 + .5 * float(i)) * mix(.4, .8 - .1 * float(i), uDay);
      vec2 w = vec2(fract(x) * 6., el * 260.), wi = floor(w), wf = fract(w); float on = step(.62, h2(wi + bl * 13.));
      c += mix(A, mix(B, C, step(.8, h1(bl + 9.))), step(.5, h1(bl + 2.))) * on * step(.25, wf.x) * step(.35, wf.y) * step(.5, w.x) * step(w.x, 5.6) * mix(.9, .0, uDay) * step(el, hh - .004);
    }
  }
  if (el < 0.) c = pal(4, b) * mix(.12, .85, uDay);
  c += (A * .5 + .35) * crest(high) * .55 * step(0., el);
  o = vec4(c, 1.);
}`;

/* ---------- the road, and the ground beside it ---------- */
export const ROAD_VS = /* glsl */ `#version 300 es
precision highp float;
${PLACE}
out vec3 vP;
void main() {
  int row = gl_VertexID / 2; float k = float(row) / 59., y = floor(uEye.y) - 4. + k * k * k * 470. + k * 30.;
  vP = vec3((gl_VertexID & 1) == 0 ? -170. : 170., y, 0.);
  gl_Position = uView * vec4(bend(vP), 1.);
}`;
export const ROAD_FS = /* glsl */ `${HEAD}${PLACE}${AIR}
in vec3 vP; out vec4 o;
uniform sampler2D uNoise, uMirror; uniform vec2 uRes, uStretch, uFloor; uniform float uSharp, uShine;
float line(float x, float w) { float a = fwidth(x); return smoothstep(w + a, w - a * .2, abs(x)) * min(1., w * 2.4 / a); }
/** the pattern of light on the ground beside the road */
float floor_(float kind) {
  vec2 p = vP.xy / 3.5, aa = fwidth(p), fade = clamp(.5 / aa - .4, 0., 1.);
  if (kind < .5) { vec2 net = smoothstep(aa * 1.3 + .012, vec2(0.), abs(fract(p - .5) - .5)) * fade; return max(net.x, net.y) * .8; }
  if (kind < 1.5) { vec2 q = vP.xy / .875, a = fwidth(q); float r = length(fract(q) - .5), on = step(.42, h1(floor(q.x / 4.) * 7.1 + floor(q.y / 4.) * 3.7 + floor(uT / 2.5 + h1(floor(q.x / 4.) + floor(q.y / 4.) * 9.)))); return smoothstep(.17 + a.y, .17 - a.y, r) * mix(.25, 1.3, on) * clamp(.42 / a.y - .5, 0., 1.); }
  if (kind < 2.5) { float u = (vP.y - abs(abs(vP.x) - 13.) * .9) / 5.5, a = fwidth(u); return smoothstep(.10 + a, .10 - a, abs(fract(u - uT / 8.) - .5)) * clamp(.3 / a - .5, 0., 1.) * smoothstep(7.5, 6.5, abs(abs(vP.x) - 14.)); }
  float u = vP.y / 7., a = fwidth(u); return (smoothstep(.05 + a, .05 - a, abs(fract(u) - .5)) + .6 * smoothstep(.02 + a, .02 - a, abs(fract(u + .16) - .5))) * clamp(.4 / a - .5, 0., 1.);
}
void main() {
  float ax = abs(vP.x), y = vP.y; vec3 v = uEye - vP; v.x -= uBend * pow(max(vP.y - uEye.y, 0.), 2.); float d = length(v); v /= d;
  float at = (y - uStretch.x) / uStretch.y;                    // in which stretch of the road
  float road = 1. - smoothstep(5.98, 6.04, ax);
  vec2 g = texture(uNoise, vP.xy / 1.3).rg, g2 = texture(uNoise, vP.xy / vec2(7., 19.) + .31).rg, g3 = texture(uNoise, vP.xy / vec2(31., 63.)).rg;
  float grit = g.g, patch_ = texture(uNoise, vec2(floor(vP.x / 1.75) * .37 + .11, floor(y / 13.) * .173)).r;
  // where water stands: in the tracks of the wheels and in low places
  float track = exp(-pow(abs(abs(mod(vP.x + 1.75, 3.5) - 1.75) - .85) * 2.6, 2.));
  float wet = smoothstep(.52, .74, g2.r * .58 + g3.r * .50 + track * .09);
  float sea = (1. - smoothstep(.86, 1.02, at)) * smoothstep(17., 21., -vP.x), grid = smoothstep(4.9, 5.1, at) * (1. - smoothstep(6.0, 6.2, at));
  wet = mix(mix(.12, wet, road), 1., sea);
  vec3 n = vec3((g.r - .5) * .05 + (grit - .5) * .10 * (1. - wet), (g2.r - .5) * .04, 1.);
  // what the wet ground shows of the world above it: long and soft where it is rough, sharp in a puddle
  float rough = max(mix(1., .10, wet), .72 * smoothstep(9., 3.5, d)); vec2 uv = gl_FragCoord.xy / uRes; vec3 m = vec3(0.); float sum = 0.;
  if (sea > .0) n.xy += vec2(sin(y * 1.7 + uT * .8 + g2.r * 9.), sin(vP.x * .9 + y * .6 - uT * 1.1)) * .035 * sea;
  for (int i = 0; i < 5; i++) { float k = float(i) - 1.5, w = exp(-k * k * .28); m += textureLod(uMirror, uv + vec2(n.x * .16 * (1. - .5 * rough), k * rough * .026 + n.y * .3), rough * 3.4 + uSharp).rgb * w; sum += w; }
  m /= sum;
  float fres = .05 + .95 * aside(max(v.z, 0.), 5.);
  float shine = mix(.15, .95, wet) * mix(.30, 1., fres) * mix(mix(.3, 1., road), 1., sea);
  // asphalt with its patches, cracks and worn lines
  float crack = smoothstep(.012, .0, abs(texture(uNoise, vP.xy / 11. + .5).r - .5)) * step(.55, g3.g);
  float dark = (.55 + .9 * mix(grit, .5, .75 * smoothstep(7., 2.6, d))) * (.86 + .28 * step(.5, patch_)) * (1. - mix(.55, .25, uDay) * crack);
  float away = vP.y - uEye.y, b = behind(away);
  vec3 tar = mix(L(vec3(.10, .095, .125)), L(vec3(.40, .37, .44)) + pal(5, b) * .10, uDay), soil = mix(L(vec3(.055, .045, .085)), pal(4, b) * .34 + .10, uDay);
  vec3 alb = mix(soil * (.7 + .6 * g2.r), tar * dark, road);
  float dash = step(fract(y / 12.), .34), worn = smoothstep(.30, .52, grit * .5 + g.r * .5 + .06) * smoothstep(.2, .45, g2.g + .12);
  float mark = max(line(ax - 1.75, .065) * dash, line(ax - 5.25, .07)) * worn * road;
  vec3 light = dn(vec3(.52, .40, .72), vec3(1., .95, .93)) + lamps(vP, vec3(0., 0., 1.)) * mix(1.5, .22, uDay);
  alb = mix(alb, dn(vec3(.72, .70, .78), vec3(1., .98, .97)), mark * .85);
  vec3 c = alb * light * (1. - .35 * wet * (1. - uDay));
  // the thin lines on the ground beside the road; on the bridge they are the whole floor
  float pattern = mix(uFloor.x == uFloor.y ? 0. : floor_(uFloor.x), floor_(uFloor.y), uFloor.x == uFloor.y ? 1. : b);
  c += pal(2, b) * pattern * (1. - road) * mix(1., .25, sea) * mix(.62, 1.5, grid) * mix(1., .55, uDay);
  c += (pal(vP.x < 0. ? 0 : 1, 1.) + .25) * crest(away) * mix(.35, 1.1, max(mark, pattern * (1. - road))) * mix(1.2, .5, uDay);
  c += m * shine * mix(1., .42, uDay) * uShine * mix(vec3(.86, .84, 1.), vec3(1.), wet);
  // a dark curb
  c *= 1. - .5 * smoothstep(.30, .0, abs(ax - 6.1));
  o = vec4(air(c, d), 1.);
}`;

/* ---------- dark solid things: palms, poles, rails, boards, houses. aM: what it is, and a number of its own ---------- */
export const SOLID_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec2 aM;
uniform float uT;
${PLACE}
out vec3 vP, vN; out vec2 vUv; flat out vec2 vM;
void main() {
  vec3 p = aP; if (aM.x > 1.5 && aM.x < 2.5) p.xz += vec2(sin(uT * 6.2832 / 7. + aM.y * 9. + aP.y * .2), .5 * sin(uT * 1.3 + aM.y * 5.)) * .22 * aUv.x * aUv.x; // the leaves of a palm move in the wind
  vP = place(p); vN = vec3(aN.x * uTurn.x - aN.y * uTurn.y, aN.x * uTurn.y + aN.y * uTurn.x, aN.z); vUv = aUv; vM = aM;
  gl_Position = uView * vec4(bend(vP), 1.);
}`;
export const SOLID_FS = /* glsl */ `${HEAD}${PLACE}${AIR}
in vec3 vP, vN; in vec2 vUv; flat in vec2 vM; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  if (vP.z < 0. && uEye.z < 0.) discard;                      // in the mirror image nothing is seen of what is under the road
  int m = int(vM.x + .5);
  if (m == 2) { float u = vUv.x, a = abs(vUv.y), comb = abs(fract(u * 15. + a * .75) - .5) * 2.; if (a > .07 && (a > sqrt(sin(3.0 * min(u + .06, 1.))) * 1.02 || comb < .30 + .3 * a)) discard; } // a leaf is a comb
  vec3 v = normalize(uEye - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n; float d = length(uEye - vP);
  vec3 tone = dn(vec3(.12, .09, .17), vec3(.62, .55, .72));
  if (m == 1) tone = dn(vec3(.15, .08, .16), vec3(.58, .44, .58)) * (.7 + .5 * step(.5, fract(vUv.y * 2.6)));
  if (m == 2) tone = dn(vec3(.06, .10, .15), vec3(.36, .55, .58));
  if (m == 3) tone = dn(vec3(.050, .035, .085), vec3(.20, .14, .29));
  if (m == 4) tone = dn(vec3(.20, .17, .26), vec3(.80, .72, .84));
  if (m == 5) tone = dn(vec3(.06, .045, .12), vec3(.72, .64, .82));
  vec3 sun = normalize(vec3(uDay * .5, 1., .30 + uDay * .5)); float away = vP.y - uEye.y, b = behind(away);
  vec3 c = tone * (mix(.05 + pal(5, b) * .9, L(vec3(.70)) + pal(5, b) * .45, uDay) + pal(4, b) * mix(.45, .5, uDay) * max(dot(n, sun), 0.) + lamps(vP, n) * mix(2.4, .3, uDay));
  float rim = aside(max(dot(n, v), 0.), 3.);
  if (m != 3) c += pal(3, b) * .7 * rim * (m == 2 ? .12 : .30) * mix(1., .4, uDay);
  if (m == 5) {                                              // a house: rooms behind glass, most of them dark
    vec2 w = vUv / vec2(2.1, 3.1), i = floor(w), f = fract(w); float on = step(mix(.60, .93, uDay), h2(i + vM.y * 77.)), k = h1(vM.y * 5.3);
    float pane = smoothstep(.10, .16, f.x) * smoothstep(.90, .84, f.x) * smoothstep(.22, .28, f.y) * smoothstep(.86, .80, f.y);
    vec3 lit = mix(pal(k < .4 ? 0 : k < .75 ? 1 : 2, b), vec3(1., .72, .5), .35 * h2(i + 5.));
    c = mix(c, c * .6 + lit * on * (.35 + .8 * h2(i + 11.)) * mix(1., .5, uDay) + dn(vec3(.10, .04, .2), vec3(.80, .86, .92)) * rim, pane * step(.7, abs(n.x) + abs(n.y)));
  }
  if (m == 6) {                                              // the tall windows of the business building: light behind small panes
    vec2 w = vUv / vec2(1.15, 1.4), f = abs(fract(w) - .5); float bar = smoothstep(.44, .47, max(f.x, f.y));
    vec3 lit = mix(pal(2, b), pal(3, b), clamp(vUv.y / 13., 0., 1.)) * mix(.42, .75, uDay) * (.75 + .4 * h2(floor(w)));
    c = mix(lit + dn(vec3(.02), vec3(.55, .62, .72)) * .6, tone * .3, bar);
  }
  c += pal(vP.x < 0. ? 0 : 1, 1.) * crest(away) * .16;
  o = vec4(air(c, d), 1.);
}`;

/* ---------- tubes. Each piece is a flat strip that turns to the camera: white in its middle, its color at the rim, a halo around it. All pieces are laid
   over each other by the brighter one (MAX), so a bend has no bright knot. aK: x the part it belongs to, y what it is
     0 a tube   1 a rail, in which light runs   2 a grain of dust, a streak when we are fast   3 a wire   4 a gate
   The colors of a sign are its own. What belongs to the road (uWorld) has shares of the three colors of the world instead. ---------- */
export const TUBE_VS = /* glsl */ `${HEAD}
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec4 aC; layout(location=3) in vec2 aK;
${PLACE}
uniform vec4 uPart[8]; uniform vec4 uTurnPart[8]; uniform vec2 uPx; uniform vec3 uRight, uUp, uFwd; uniform float uSpeed, uHalo, uWorld;
out vec2 vQ; flat out vec4 vC; flat out vec3 vS; flat out float vWire, vThere; // vS: length, half width, reach of the halo
vec3 moved(vec3 p, int i) { vec2 a = uTurnPart[i].xy, r = uTurnPart[i].zw, q = p.xz - a; return vec3(a.x + q.x * r.x - q.y * r.y + uPart[i].x, p.y, a.y + q.x * r.y + q.y * r.x + uPart[i].y); }
void main() {
  int part = int(aK.x + .5), kind = int(aK.y + .5);
  vec3 a = aA, b = aB; float k = uPart[part].w, rad = aC.w;
  if (kind == 2) { float y = uEye.y + mod(a.y - uEye.y, 54.) - 1.; a.y = y; a.x += sin(uT * .3 + aA.y) * .5; b = a + vec3(0., .02 + min(abs(uSpeed) * .02, 5.), .0); k *= .16 + min(abs(uSpeed) * .012, 1.1); }
  else { a = bend(place(moved(a, part))); b = bend(place(moved(b, part))); }
  if (kind == 1) { float run = aA.y * .055 - uT / 2.4 * (aA.x < 0. ? 1. : -1.); k *= .62 + 1.5 * aside(.5 - .5 * sin(run * 6.2832), 14.); }
  vThere = 1.;
  if (kind == 4) { // when we stand, no gate is between us and a sign, and no line lies across the road at our feet
    float low = step(max(aA.z, aB.z), .06); vThere = mix(smoothstep(9. + 6. * low, 15. + 12. * low, aA.y - uEye.y), 1., min(1., abs(uSpeed) / 40.));
    if (vThere < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
    k *= (.50 + .75 * aside(.5 - .5 * sin(aA.y * .045 - uT * 6.2832 / 8.), 5.)) * vThere; vThere *= 1. - low; // on the ground only light, no grey glass
  }
  vec3 col = aC.rgb; float away = a.y - uEye.y;
  if (uWorld > .5) { float b = behind(away); col = aC.r * pal(0, b) + aC.g * pal(1, b) + aC.b * pal(2, b); k *= 1. + 1.6 * crest(away); }
  vWire = kind == 3 ? 1. : 0.;
  k *= mix(1., .25, smoothstep(90., 320., away));
  float za = dot(a - uEye, uFwd), zb = dot(b - uEye, uFwd); const float N = .25;
  if (za < N && zb < N) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (za < N) a = mix(b, a, (zb - N) / (zb - za)); if (zb < N) b = mix(a, b, (za - N) / (za - zb));
  vec3 e = b - a; float len = max(length(e), 1e-4); e /= len;
  vec3 mid = (a + b) * .5 - uEye; float dist = length(mid); vec3 w = cross(e, mid / dist); float wl = length(w);
  if (wl < .02) w = uRight; else w /= wl;
  float px = uPx.x * dot(mid, uFwd), r = max(rad, .62 * px); k *= pow(rad / r, .95);
  float halo = kind == 3 ? r * 1.8 : max(rad * (kind == 2 ? 4. : 11.) * uHalo, r * 2.);
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  float along = mix(-halo, len + halo, c.x), across = mix(-halo, halo, c.y);
  vQ = vec2(along, across); vS = vec3(len, r, halo); vC = vec4(col, k);
  vec3 toward = uEye - ((a + b) * .5); toward /= length(toward);
  vec3 p = a + e * along + w * across + toward * min(halo * .5, .12);
  gl_Position = uView * vec4(p, 1.);
}`;
export const TUBE_FS = /* glsl */ `${HEAD}
in vec2 vQ; flat in vec4 vC; flat in vec3 vS; flat in float vWire, vThere; out vec4 o;
void main() {
  float x = clamp(vQ.x, 0., vS.x), r = length(vec2(vQ.x - x, vQ.y)); if (r > vS.z) discard;
  float t = r / vS.y, aa = fwidth(t) + .05;
  float body = 1. - smoothstep(1. - aa * .5, 1. + aa * .5, t), core = 1. - smoothstep(.0, .62, t);
  vec3 col = vC.rgb, glass = mix(col, vec3(1.), .30 + .20 * uDay);
  if (vWire > .5) { o = vec4(col * vC.w * body, 1.); return; }
  vec3 hot = mix(col * 1.7 + .02, vec3(1.35) + col * 1.3, core);
  vec3 pale = mix(col * 1.5 + .06, vec3(1.6) + col * .9, core);
  float h = clamp(1. - r / vS.z, 0., 1.);
  vec3 c = mix(hot, pale, uDay) * body + col * h * h * h * mix(.62, .34, uDay) * (1. - body);
  o = vec4(c * vC.w + glass * body * mix(.055, .55, uDay) * (1. - min(vC.w, 1.)) * vThere, 1.);   // a tube that is off is grey glass
}`;

/* ---------- a flat board in the world: the frame of his portrait, the screen of the drive-in ---------- */
export const BOARD_VS = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uSize; ${PLACE}
out vec2 vUv; out vec3 vP;
void main() { vUv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vP = place(vec3((vUv.x - .5) * uSize.x, uSize.z, vUv.y * uSize.y)); gl_Position = uView * vec4(bend(vP), 1.); }`;
/** The room behind him. The frame is a window: from where the robot's own camera stands (uFrom) one looks into a box with lines of light that go slowly backwards and a ring of light on the wall. */
export const BACK_FS = /* glsl */ `${HEAD}
in vec2 vUv; in vec3 vP; out vec4 o; uniform vec3 uFrom, uEye; uniform vec4 uBox; uniform float uOn;
void main() {
  const float DEEP = 5.2; float b = behind(vP.y - uEye.y);
  vec3 w = vec3(mix(-uBox.x, uBox.x, vUv.x), mix(uBox.y, uBox.z, vUv.y), uBox.w), r = normalize(w - uFrom);
  vec3 k = (vec3(r.x > 0. ? uBox.x : -uBox.x, r.y > 0. ? uBox.z : uBox.y, uBox.w - DEEP) - w) / r; float side = min(k.x, k.y); bool wall = k.z < side;
  vec3 p = w + r * min(k.z, side); float far = (uBox.w - p.z) / DEEP, mid = (uBox.y + uBox.z) * .5;
  vec3 left = pal(0, b), right = pal(1, b), third = pal(2, b), both = mix(left, right, smoothstep(-uBox.x, uBox.x, p.x));
  vec3 c = dn(vec3(.045, .025, .10), vec3(.80, .70, .90)) * mix(1., .55, far);
  if (wall) { // a glow, and a ring around his head
    vec2 q = p.xy - vec2(0., mid + .55); float d = length(q), ring = abs(d - 1.36);
    c += mix(pal(4, b), pal(3, b), smoothstep(.9, -.9, q.y)) * exp(-d * d * .9) * mix(.75, .35, uDay) * uOn;
    c += (third * 1.5 + .25) * (1. - smoothstep(.010, .010 + fwidth(d) * 1.5, ring)) * uOn + third * exp(-ring * 9.) * .5 * uOn;
  } else {
    float a = far * 3. - uT * .05, line = abs(fract(a) - .5), aa = fwidth(a) + .01, on = smoothstep(.022 + aa, .022, line);
    c += both * (on * mix(.85, 1.2, uDay) + exp(-line * 9.) * .16) * uOn * smoothstep(0., .10, far) * mix(1., .55, far);
  }
  o = vec4(c * mix(.55, 1., uOn), 1.);
}`;
/** he himself, as him.ts has drawn him: his light is already in it */
export const SHOW_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; in vec3 vP; out vec4 o; uniform sampler2D uHim;
void main() { o = texture(uHim, vUv); }`;

/* ---------- the screen of the drive-in: a comment in light. uText: red the words, green who said them; uShow: how much of it is there, from the first line on ---------- */
export const SCREEN_FS = /* glsl */ `${HEAD}
in vec2 vUv; in vec3 vP; out vec4 o; uniform sampler2D uText; uniform vec2 uShow; uniform float uOn; uniform vec3 uEye;
void main() {
  float b = behind(vP.y - uEye.y); vec2 q = vUv - vec2(.5, .42);
  vec3 c = mix(pal(5, b), pal(4, b), clamp(1. - length(q * vec2(1.1, 1.5)) * 1.5, 0., 1.) * .62) * mix(.34, .20, uDay) + dn(vec3(.05, .03, .08), vec3(.13, .08, .20));
  c *= .9 + .1 * smoothstep(.2, .5, abs(fract(vUv.y * 120.) - .5));
  vec2 t = texture(uText, vec2(vUv.x, 1. - vUv.y)).rg; float when = (1. - vUv.y) * .80 + vUv.x * .20, there = smoothstep(uShow.x, uShow.x - .10, when);
  float edge = exp(-pow(abs(when - uShow.x + .03) * 16., 2.)) * step(uShow.x, 1.08);
  c += (vec3(1.66, 1.60, 1.70) * t.r + (pal(1, b) * .7 + .5) * t.g) * there * uShow.y * uOn * (1. + .8 * edge);
  o = vec4(c * mix(.5, 1., uOn), 1.);
}`;

/* ---------- the glow: the bright parts, half as large in each step, and added up again on the way back ---------- */
export const DOWN_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uIn; uniform vec2 uStep; uniform float uFrom;${NUM}
vec3 at(vec2 p) { return num(texture(uIn, p).rgb); }
void main() {
  vec3 c = (at(vUv) * 4. + at(vUv + uStep) + at(vUv - uStep) + at(vUv + vec2(uStep.x, -uStep.y)) + at(vUv - vec2(uStep.x, -uStep.y))) / 8.;
  if (uFrom > 0.) { float m = max(c.r, max(c.g, c.b)); float g = dot(c, vec3(.3, .5, .2)); c = max(min(mix(vec3(g), c, 1.35), 6.), 0.) * smoothstep(uFrom * .55, uFrom * 1.7, m); }
  o = vec4(c, 1.);
}`;
export const UP_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uIn; uniform vec2 uStep; uniform float uK;
void main() {
  vec3 c = (texture(uIn, vUv + vec2(uStep.x, 0.)).rgb + texture(uIn, vUv - vec2(uStep.x, 0.)).rgb + texture(uIn, vUv + vec2(0., uStep.y)).rgb + texture(uIn, vUv - vec2(0., uStep.y)).rgb) * 2.;
  c += texture(uIn, vUv + uStep).rgb + texture(uIn, vUv - uStep).rgb + texture(uIn, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(uIn, vUv - vec2(uStep.x, -uStep.y)).rgb;
  o = vec4(c / 12. * uK, 1.);
}`;
/** a long exposure: the new picture and what is left of the older ones. uWay: the point that we drive to, how much smaller the old one is read, how much of it stays */
export const TRAIL_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uIn, uOld; uniform vec4 uWay;${NUM}
void main() { o = vec4(mix(num(texture(uIn, vUv).rgb), num(texture(uOld, uWay.xy + (vUv - uWay.xy) * uWay.z).rgb), uWay.w), 1.); }`;
export const LAST_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uIn, uGlow; uniform float uDay, uDeck;${NUM}
void main() {
  vec3 c = num(texture(uIn, vUv).rgb) + texture(uGlow, vUv).rgb * mix(.62, .15, uDay);
  c *= mix(mix(.42, .86, uDay), 1., smoothstep(uDeck - .30, uDeck + .02, vUv.y));   // behind the panels it is calm
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * mix(.62, .10, uDay);
  c = pow(1. - exp(-c), vec3(1. / 2.2));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(c + (n - .5) / 160., 1.);
}`;
