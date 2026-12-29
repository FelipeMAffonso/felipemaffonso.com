/* How the robot on Home is painted (robot.ts has his shape, him.ts his movement). One program draws three kinds of things: corners that robot.ts has made, strands of
   hair and wires of the beard; the last two are bent here, from one row of numbers each. All light comes from `world`: pink from the left, blue from the right, a white
   lamp above him, the glow of the horizon, and lamps that go by as on a road at night. Its colors are the colors of the world he stands in (moods.ts). */
import { EGG, PART } from "./robot";
import { NUM } from "./shaders";

/** a strand: RINGS + 1 rings of SIDES corners; a wire: WIRE + 1 rings of 3 */
export const RINGS = 7, SIDES = 6, WIRE = 3;
const f = (v: number) => v.toFixed(3), v3 = (v: number[]) => `vec3(${v.map(f).join(",")})`;

export const BOT_VS = /* glsl */ `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC;
uniform mat4 uSee; uniform mat3 uHead; uniform vec3 uPivot; uniform int uKind; uniform float uT, uWind;
out vec3 vC, vN, vP; flat out float vPart; out float vK, vM;
const vec3 MID = ${v3(EGG.mid)}, SIZE = ${v3(EGG.size)};
float skull(vec3 d) { return 1. / length(d / SIZE); }
void main() {
  vec3 at, n; float head = 1.;
  if (uKind == 0) {
    at = aA.xyz; n = aB.xyz; vPart = aA.w; vK = aB.w; vM = aC.x;
    head = vPart == ${PART.shirt}. || (vPart == ${PART.light}. && vK > 2.5) ? 0. : (vPart == ${PART.neck}. && vK < 5.) || vPart == ${PART.chrome}. ? smoothstep(-1.55, -.75, at.y) : 1.;
  } else if (uKind == 1) { // a strand follows the head, stands up where its lift says so, and waves
    int ring = gl_VertexID / ${SIDES}, k = gl_VertexID - ring * ${SIDES};
    float a = aA.x, e = aA.y, own = aA.z, step_ = aB.w / ${RINGS}., t = 0.;
    vec3 d = vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e)), p = MID + d * skull(d) * .985, was = vec3(0.), go;
    for (int i = 0; i <= ${RINGS}; i++) {
      t = float(i) / ${RINGS}.; vec3 along = normalize(aB.xyz - d * dot(aB.xyz, d)), across = normalize(cross(along, d));
      go = normalize(along + across * (sin(own * 40. + t * 3.4) * .5 + uWind * sin(uT * (3. + own * 2.) + own * 30.) * .5) * t + d * (aC.y * (1. - t * 1.15) + aC.z * t * t));
      if (i > 0) go = normalize(mix(was, go, .62));
      if (i == ring) break;
      p += go * step_; d = normalize(p - MID); was = go;
    }
    vec3 s = normalize(cross(go, d)), up = cross(s, go); float wide = aC.x * (.7 + .42 * sin(min(1., t * 1.5) * 1.728)) * pow(max(.0004, 1. - t), .6);
    vec2 q = k == 0 || k == 5 ? vec2(-1., -.1) : k == 1 ? vec2(-.5, .75) : k == 2 ? vec2(.2, .9) : k == 3 ? vec2(1., -.1) : vec2(0., -.4);
    at = p + s * q.x * wide + up * q.y * wide * .55; n = normalize(s * q.x * .8 + up * (q.y + .12));
    vPart = ${PART.hair}.; vK = t; vM = own;
  } else { // a wire: it begins in the skin, bends, and has its own curl
    int ring = gl_VertexID / 3, k = gl_VertexID - ring * 3; float m = aC.w, t = float(ring) / ${WIRE}.;
    vec3 p = aA.xyz, go = aB.xyz;
    for (int i = 0; i < ring; i++) { float w = float(i) * 1.9 + m * 60.; go = normalize(go + aC.xyz * .36 + vec3(sin(w), 0., cos(w * 1.3)) * .34 + vec3(uWind * sin(uT * 5. + m * 40.) * .25, 0., 0.)); p += go * aA.w / ${WIRE}.; }
    vec3 s = normalize(cross(go, vec3(.3, .2, 1.))), u = cross(s, go); float w = float(k) * 2.0944;
    n = s * cos(w) + u * sin(w); at = p + n * aB.w * (1. - t * .7);
    vPart = ${PART.wire}.; vK = t; vM = m;
  }
  vC = at; vP = mix(at, uHead * (at - uPivot) + uPivot, head); vN = normalize(mix(n, uHead * n, head)); gl_Position = uSee * vec4(vP, 1.);
}`;

export const BOT_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vC, vN, vP; flat in float vPart; in float vK, vM; out vec4 o;
uniform vec3 uEye, uA, uB, uSky, uLow; uniform float uT, uDay, uBlink, uSay, uOn, uRun; uniform vec2 uLook;${NUM}
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }
/** what the metal mirrors in a direction; soft: 0 a mirror, 1 satin */
vec3 world(vec3 d, float soft) {
  float w = mix(.10, .75, soft);
  vec3 c = mix(uLow * .10, uSky, smoothstep(-.35, .9, d.y)) * mix(.55, .62, uDay);
  c += mix(uA, vec3(1., .62, .42), .5) * exp(-pow(abs(d.y) / mix(.10, .42, soft), 2.)) * mix(.55, .30, soft);
  c += uA * mix(2.2, 1.7, soft) * smoothstep(1. - w, 1. - w * .25, dot(d, normalize(vec3(-.97, .08, .16))));
  c += uB * mix(2.2, 1.9, soft) * smoothstep(1. - w, 1. - w * .25, dot(d, normalize(vec3(.98, .06, .14))));
  c += vec3(1., .95, 1.) * mix(1.75, 1.9, uDay) * smoothstep(1. - w * .8, 1. - w * .15, dot(d, normalize(vec3(-.20, .78, .60))));
  float go = fract(atan(d.x, d.z + 1.2) * .55 - uT / 9.) - .5;
  return c + vec3(1., .86, .95) * exp(-go * go * mix(900., 60., soft)) * smoothstep(.0, .45, d.y) * mix(1.1, .28, soft);
}
/** A direction. Where a surface has none, its length is 0 and normalize() gives no number at all: one such pixel, spread by the glow and kept by the long exposure, was a black
    hole over most of the window whenever one left Home (Dec 28, 2026; scripts/themes/neon/black.py). There it takes the other direction. */
vec3 unit(vec3 a, vec3 other) { float l = dot(a, a); return l > 1e-24 ? a / sqrt(l) : other; }
/** a height in the picture bends the light */
vec3 bump(vec3 n, float h, float k) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  return unit(abs(det) * n - k * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2), n);
}
float groove(float d, float w) { float a = fwidth(d) + 1e-5; return 1. - smoothstep(w - a, w + a, d); }
void main() {
  vec3 v = normalize(uEye - vP), n = unit(vN, v); if (dot(n, v) < 0.) n = -n;
  vec3 r = reflect(-v, n), c = vec3(0.); vec2 q = vec2(abs(vC.x), vC.y); float a = 1., facing = max(dot(n, v), 0.); int part = int(vPart + .5);
  if (part == ${PART.face} || part == ${PART.shell}) {
    float hold = part == ${PART.face} ? vK : 0., grown = part == ${PART.face} ? vM : vC.y < .15 ? smoothstep(-.25, .1, vC.z) : 0.;
    // his lips and the skin just above them look a little more to the front, or the gap of the mustache is one black square
    float mouth = part == ${PART.face} ? 1. - smoothstep(.75, 1.25, length((q - vec2(0., -.425)) / vec2(.27, .125))) : 0.;
    n = unit(mix(n, vN * vec3(1., 0., 1.) + vec3(0., .12, .0), mouth * .8), n); r = reflect(-v, n); hold *= 1. - mouth * .85; grown *= 1. - mouth * .8;
    float shade = clamp(1. - hold * .8, .30, 1.12);
    // his hairline, the same as in robot.ts: the skin ends there, and it is darker under the hair
    vec3 from = normalize(vC - vec3(0., .42, -.1)); float side = degrees(atan(q.x, vC.z + .1)), root = degrees(asin(clamp(from.y, -1., 1.))) - (side < 40. ? 36. - side * .03 : mix(34.8, -8., pow(smoothstep(40., 84., side), .85)));
    shade *= mix(.30, 1., smoothstep(1., -9., root));
    if (part == ${PART.shell} && vC.y < -.5) shade *= .35;
    if (part == ${PART.shell} && root > 2.) c = vec3(.022, .013, .012) + world(r, 1.) * .02;
    else { // plates of warm satin metal
      float line = min(seg(q, vec2(0., 1.3), vec2(0., .84)), seg(q, vec2(0., .84), vec2(.44, .84)));                            // the forehead, and the plate of the brows
      line = min(line, min(seg(q, vec2(.44, .84), vec2(.70, .74)), seg(q, vec2(.70, .74), vec2(.90, .60))));
      line = min(line, min(seg(q, vec2(.13, .36), vec2(.30, -.10)), seg(q, vec2(.30, -.10), vec2(.285, -.24))));                // beside the nose
      line = min(line, min(seg(q, vec2(.30, -.10), vec2(.56, -.06)), seg(q, vec2(.56, -.06), vec2(.84, .10))));                  // under the glasses
      float bare = 1. - smoothstep(.02, .3, grown), gap = groove(line, .0065) * bare; n = bump(n, smoothstep(.0, .020, line), .010 * bare); r = reflect(-v, n);
      float lips = 1. - smoothstep(.90, 1.08, length((q - vec2(0., -.468)) / vec2(.215, .064))), rim = .06 + .94 * aside(max(dot(n, v), 0.), 4.5);
      vec3 soft = world(n, 1.); c = mix(vec3(.64, .52, .52), vec3(.46, .20, .23), lips) * soft * .62 + world(r, .30) * (.09 + .70 * rim) * (1. - lips * .5) + world(r, .06) * .04;
      vec2 e = (q - vec2(.375, .352)) / vec2(.200, .085); float lid = length(e);                                                   // lashes, and the shade under the glasses
      c *= 1. - .82 * smoothstep(1.32, 1., lid) * smoothstep(-.5, .25, e.y); c *= 1. - .22 * smoothstep(3., 1.2, lid);
      c = mix(c, vec3(.075, .045, .036) * soft + world(r, .6) * .02, .66 * smoothstep(.12, .95, grown));                           // the shade between the hairs
      c *= 1. - .80 * gap;
      float say = (1. - smoothstep(.004, .010, abs(vC.y + .458 + .25 * q.x * q.x))) * lips; c = mix(c, vec3(.02), say); c += mix(uA, uB, smoothstep(-.2, .2, vC.x)) * say * (.05 + uSay * 2.) * uOn;
    }
    c *= shade;
  } else if (part == ${PART.hair}) {
    c = vec3(.150, .083, .054) * mix(.65, 1.3, fract(vM * 7.)) * world(n, 1.) * .6 + world(r, .24) * mix(.09, .5, aside(facing, 3.)) * vec3(1., .78, .66);
    c *= mix(.14, 1.1, smoothstep(0., .6, vK));
  } else if (part == ${PART.wire}) { // beard, mustache, brows; one in fourteen has a small light at its end
    c = vec3(.165, .107, .070) * mix(.7, 1.5, fract(vM * 7.)) * world(n, 1.) * .6 + world(r, .3) * mix(.05, .24, aside(facing, 2.)) * vec3(1., .84, .72);
    c *= mix(.32, 1.15, vK);
    float talk = smoothstep(.45, 1., sin(vC.y * 7. - uRun + vM * 60.) * .5 + .5);
    c += mix(uA, uB, smoothstep(-.5, .5, vC.x)) * smoothstep(.5, .85, vK) * step(.93, vM) * (.25 + (2.6 + 2. * uSay) * talk) * uOn;
  } else if (part == ${PART.frame}) { // his clear glasses
    c = vec3(.46, .45, .52) * world(n, 1.) * .5 + world(r, .10) * (.24 + .6 * aside(facing, 2.5));
  } else if (part == ${PART.glass}) {
    float rim = aside(facing, 3.); a = .05 + .35 * rim;
    c = world(reflect(-v, normalize(n + vec3(0., .25, 0.))), .05) * (.05 + .5 * rim) + vec3(1., .95, 1.) * .10 * smoothstep(.03, .0, abs(vC.x * .8 + vC.y - .10 - .5 * step(0., vC.x)));
  } else if (part == ${PART.eye}) { // dark, with one thin ring of light; a blink closes it from above and below
    vec2 e = n.xy - uLook; float d = length(e), ring = smoothstep(.20, .23, d) * (1. - smoothstep(.29, .33, d)), core = 1. - smoothstep(.05, .09, d);
    float cut = mix(.72, 1., step(.09, abs(fract(atan(e.y, e.x) / 6.2831853 * 12. + uT * .04) - .5))), shut = smoothstep(.0, .06, .52 * (1. - uBlink) + .015 - abs(n.y - .02));
    vec3 lamp = mix(uB, vec3(1.), .45); c = mix(vec3(.016, .013, .024), vec3(.30, .28, .33) * world(n, 1.) * .5, smoothstep(.36, .42, d) * shut);
    c = c * mix(.25, 1., smoothstep(.42, .05, n.y)) + world(r, .05) * .10 + (lamp * ring * 1.5 * cut + vec3(1.) * core * 1.6 + lamp * .10 * exp(-d * 4.)) * shut * uOn;
  } else if (part == ${PART.neck}) {
    c = vec3(.05, .045, .07) * world(n, 1.) + world(r, .45) * .08; c *= vK > 5. ? 1. : smoothstep(-.62, -1.3, vC.y) * .9 + .1;
  } else if (part == ${PART.shirt}) { // his black shirt, as a shell
    float line = abs(abs(vC.x) - 1.16 - .10 * (vC.y + 2.2)), gap = groove(line, .008) * step(vC.y, -1.36); n = bump(n, smoothstep(0., .03, line), .012); r = reflect(-v, n);
    c = vec3(.012, .010, .020) * world(n, 1.) + world(r, .5) * (.004 + .30 * aside(max(dot(n, v), 0.), 4.)) + (uA * smoothstep(-.2, -1.9, vC.x) + uB * smoothstep(.2, 1.9, vC.x)) * .035 * smoothstep(.1, .9, n.y); c *= 1. - .7 * gap;
  } else if (part == ${PART.ear}) c = vec3(.32, .27, .33) * world(n, 1.) * .5 + world(r, .2) * .35;
  else if (part == ${PART.chrome}) c = world(r, .08) * .7 * smoothstep(-.7, -1.1, vC.y);
  else { // the tubes of light: around the lenses, in the ears, at the collar
    vec3 lamp = vK > 2.5 ? mix(uA, uB, smoothstep(-.7, .7, vC.x)) : vK > 1.5 ? (vC.x < 0. ? uA : uB) : mix(mix(uA, uB, smoothstep(-.62, .62, vC.x)), vec3(1.), .35) * .7;
    c = lamp * 2.1 + vec3(1.) * facing * facing * (vK < 1.5 ? .8 : 1.6);
    if (vK > 2.5) c *= .75 + .25 * sin(uT * 1.1 + vC.x * 3.);
    c = mix(vec3(.10, .09, .13), c, uOn);
  }
  bool dark = part == ${PART.hair} || part == ${PART.wire} || part == ${PART.frame} || part == ${PART.neck} || part == ${PART.shirt}; // by day these stay dark
  if (dark) c *= mix(1., .62, uDay);
  if (part != ${PART.light} && part != ${PART.eye}) { c *= mix(.42, 1., uOn); if (part != ${PART.wire}) c = c * .86 / (1. + c * mix(.42, .10, uDay)); }
  o = vec4(num(c * a), a);
}`;
