/* The drawing of the city: concrete, glass, fog and the sky with its contour lines. Light is computed in linear numbers and turned into screen
   colors at the end. By night the ground is black and the lamps shine up; by day a thick pale fog is the sky and the concrete is light. Where words
   stand over it, `shade` takes the picture away: into the black by night, into the fog by day. */

/** the fog of the day in linear numbers; --bt-ground in look.css is the same color on the screen */
const FOG = `const vec3 FOG = vec3(.700, .686, .658);`;

const TONE = /* glsl */ `
vec3 screen(vec3 c, vec2 px) {
  c = pow(max(c, 0.), vec3(1. / 2.2));
  float n = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453);
  return c + (n - .5) / 255.;
}`;

/** where the page's words stand, the picture steps back. uShade: x the share of light left of the text's edge, y that edge, z the lower end of the
    title, w the share of light behind the title (city.ts measures both on the page, so the dark goes with the words) */
const SHADE = /* glsl */ `
uniform vec4 uShade; uniform vec2 uRes;
float shade(vec2 px) { vec2 q = px / uRes; return min(mix(uShade.x, 1., smoothstep(uShade.y, uShade.y + .08, q.x)), mix(1., uShade.w, smoothstep(uShade.z - .13, uShade.z, q.y))); }`;

/** a corner goes where its part stands: uPose has a turn (four numbers) and a shift for each part, uMove shifts the whole piece along the street */
const PLACE = /* glsl */ `
layout(location=0) in vec3 aP; layout(location=3) in vec3 aM;
uniform vec3 uLo, uSize, uMove; uniform vec4 uPose[64];
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 stand(int part, vec3 v) { return turn(uPose[part * 2], v) + uPose[part * 2 + 1].xyz + uMove; }`;

export const CITY_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=1) in vec2 aUv; layout(location=2) in vec3 aN; layout(location=4) in float aW;
${PLACE}
uniform mat4 uView, uSun; uniform vec2 uLamp[32]; uniform float uStage;
out vec3 vP, vN, vS, vQ, vO; out vec2 vUv; flat out ivec2 vM; flat out float vW; flat out vec2 vLamp;
void main() {
  int part = int(aM.z + .5);
  vQ = uLo + aP * uSize; vO = aN; vUv = aUv; vM = ivec2(aM.xy + .5); vW = aW;
  vP = stand(part, vQ); vN = turn(uPose[part * 2], aN);
  vLamp = uLamp[uStage > .5 ? vM.y : part];
  vec4 s = uSun * vec4(vP + vN * .5, 1.); vS = s.xyz * .5 + .5;
  gl_Position = uView * vec4(vP, 1.);
}`;

export const CITY_FS = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vS, vQ, vO; in vec2 vUv; flat in ivec2 vM; flat in float vW; flat in vec2 vLamp;
uniform sampler2D uDay, uNight, uNoise, uBoth; uniform sampler2DShadow uShadow;
uniform vec3 uEye, uL, uPress; uniform float uT, uSunny, uPower, uHover, uFog, uFogX, uStage, uBeam;
out vec4 o;
${FOG}${TONE}${SHADE}
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
/* a line every per meters, w wide, that fades out where it would only shimmer */
float line(float x, float per, float w) { float f = abs(fract(x / per - .5) - .5) * per, a = fwidth(x); return (1. - smoothstep(w, w + a * 1.4, f)) * clamp(per / (a * 7.) - .3, 0., 1.) * clamp(w * 3. / a, .35, 1.); }
void main() {
  vec3 n = normalize(vN), v = uEye - vP; float d = length(v); v /= d;
  float day, night;
  if (uStage > .5) { day = texture(uBoth, vUv * vec2(.5, 1.)).r; night = texture(uBoth, vUv * vec2(.5, 1.) + vec2(.5, 0.)).r; } // one picture: the day on its left, the night on its right
  else { day = texture(uDay, vUv).r; night = texture(uNight, vUv).r; } day *= day; night *= night * 10.;
  float sun = 0.;
  if (uSunny > 0.) {
    float nl = dot(n, uL);
    if (nl > 0.) { vec3 s = vS; s.z -= .0014;             // a soft edge: ten places on a spiral that is turned at every point
      float turn = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) * 6.2832;
      for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10., g = turn + float(i) * 2.39996; sun += texture(uShadow, s + vec3(vec2(cos(g), sin(g)) * sqrt(k) * (7.5 / 2048.), 0.)); }
      sun *= .1;
      vec2 q = abs(vS.xy - .5); sun = mix(sun, 1., smoothstep(.46, .5, max(q.x, q.y))) * nl; }
  }
  if (uStage > .5) {                                     // the light goes slowly over the monument of a paper
    float w = (vQ.x + vQ.z * .55 - uBeam) / 15., g = exp(-w * w);
    sun *= .58 + .5 * g; day *= .86 + .2 * g; night *= .5 + 1.5 * g;
  }
  float ring = length(gl_FragCoord.xy / uRes.y - uPress.xy) - uPress.z * 1.9, wave = exp(-ring * ring * 130.) * exp(-uPress.z * 2.4); // a press runs over the city
  vec3 c; float lit = 0.;
  if (vM.x == 1) {                                       // a window: dark glass, or a lamp behind it
    float slot = uT / mix(9., 34., h1(vW)) + h1(vW + 7.) * 40.;
    float on = step(h1(vW * 1.37 + floor(slot)), mix(.30, .05, uSunny));
    if (uStage < .5 && abs(float(vM.y) - uHover) < .5) on = max(on, step(.45, h1(vW + 3.)));
    if (vLamp.y >= 0.) on = step(h1(vW * 1.37), vLamp.y) * vLamp.x;                      // a lamp of a monument, or of a part that moves
    if (uStage > .5) { if (vM.y > 1 && on < .5) discard; }                              // of two pictures that take turns only one is there
    else on = max(on, step(.16, wave) * step(.45, h1(vW + 5.)));                        // and switches lamps on as it passes
    on *= step(h1(vW + 11.), uPower * 1.01);
    float f = pow(max(1. - max(dot(n, v), 0.), 0.), 3.);
    vec3 glass = vec3(.004) + f * mix(vec3(.012), FOG * .32, uSunny) + sun * .03 + .006 * uSunny;
    float room = .62 + .38 * texture(uNoise, vec2(vW * .137, vQ.z * .11)).r * 1.6; if (uStage > .5) room = 1.;
    lit = on;
    c = mix(glass, vec3(1., .145, .0065) * room * mix(.95, 1.06, uSunny), on);
  } else {
    vec3 m = normalize(vO); float flat_ = step(.6, abs(m.z));                               // the marks of the boards go with a part that moves
    float a = mix(dot(vQ.xy, normalize(vec2(-m.y, m.x) + 1e-5)), vQ.x, flat_), b = mix(vQ.z, vQ.y, flat_);
    float grime = texture(uNoise, vec2(a, b) / 47.).r, streak = texture(uNoise, vec2(a / 11., b / 160.) + .37).r, grit = texture(uNoise, vec2(a, b) / 4.3).g;
    float tone = .20 + grime * .34 + (streak - .5) * .46 * (1. - flat_) + (grit - .5) * .22 * clamp(60. / d, 0., 1.);
    float board = floor(b / .2); tone += (h1(board) - .5) * .05 * clamp(35. / d - .3, 0., 1.);
    tone += (h1(floor(a / 3.2) * 7.3 + floor(b / 1.6) * 3.1) - .5) * .13;                 // each board form was poured on its own day
    tone *= 1. - .30 * max(line(a, 3.2, .022), line(b, 1.6, .02)) - .15 * line(b, .2, .012);
    vec2 hole = vec2(fract(a / 1.6) - .5, fract(b / 1.6) - .5) * 1.6; tone *= 1. - .5 * (1. - smoothstep(.045, .07 + fwidth(a), length(hole))) * clamp(30. / d - .4, 0., 1.);
    tone = clamp(tone, .06, .72);
    if (vM.x == 2) tone = .05;
    vec3 sunny = (.46 + tone * .86) / tone * (vec3(.180, .188, .202) * day + vec3(1.02, .98, .895) * sun), dark = vec3(.010, .0105, .012) * day * (1. + 3. * uStage) + vec3(.046, .044, .040) * night;
    c = tone * mix(dark * uPower, sunny, uSunny);
    if (vM.x == 2 && uStage > .5) c *= mix(1., .22, uSunny);                              // dark metal on a monument is dark by day too
  }
  float bank = texture(uNoise, vec2((vP.x + uFogX) * .0045 + uT * .008, vP.z * .011 + vP.y * .003 - uT * .0021)).r;
  float low = exp(-max(vP.z, 0.) * .045);
  float fog = 1. - exp(-max(d - 34., 0.) * (.0034 + .017 * low * smoothstep(.25, .75, bank) + .0030 * bank) * uFog);
  fog = mix(fog, 1. - (1. - fog) * exp(-max(d - 58., 0.) * .0050), uSunny);
  fog *= 1. - .72 * lit * uSunny;                                                      // a lamp shines through the fog
  vec3 air = mix(vec3(.0115, .0113, .0110) * (.55 + .9 * bank), FOG * (.93 + .12 * bank), uSunny);
  c = mix(c, air, fog);
  float sh = shade(gl_FragCoord.xy), keep = min(1., sh + .09 * wave);
  c = mix(c * keep * (1. + 1.5 * sh * wave) * (vM.x == 1 ? min(1., sh + .4 * wave) : 1.), mix(FOG, c, keep), uSunny);
  o = vec4(screen(c, gl_FragCoord.xy), 1.);
}`;

export const SKY_VS = /* glsl */ `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 1., 1.); }`;

export const SKY_FS = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uFwd, uRight, uUp, uPress; uniform vec2 uC, uDrift; uniform float uT, uSunny, uLines, uFog;
out vec4 o;
${FOG}${TONE}${SHADE}
/* in whole numbers, so that two cells side by side get the same value for the corner they share; with fractions the graphics card rounds them differently, and a seam stands in the sky */
float h2(vec2 p) { uvec2 q = uvec2(ivec2(p) + 32768); uint h = q.x * 1597334677u ^ q.y * 3812015801u; h ^= h >> 15; h *= 2246822507u; h ^= h >> 13; h *= 3266489909u; h ^= h >> 16; return float(h >> 8) / 16777216.; }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = gl_FragCoord.xy / uRes.y, r = q - uC;
  vec3 dir = normalize(uFwd + uRight * (gl_FragCoord.x / uRes.x * 2. - 1.) + uUp * (gl_FragCoord.y / uRes.y * 2. - 1.));
  vec2 w = q + uDrift;
  float f = length(r * vec2(1., .82)) * 5.4 + (ns(w * 2.1 + vec2(0., uT * .035)) - .5) * 3.2 + (ns(w * 5.2 - vec2(uT * .03, 0.)) - .5) * 1.15 + .34 * sin(uT * .5236);
  float ring = length(q - uPress.xy) - uPress.z * 1.9; f += 1.1 * exp(-ring * ring * 90.) * exp(-uPress.z * 2.6);
  float near = min(fract(f), 1. - fract(f)), a = fwidth(f);
  float px = near / a, thick = (.9 + .9 * ns(w * 3.)) * uRes.y / 900.;
  float l = 1. - smoothstep(thick, thick + 1.8, px); l *= clamp(.42 / a - .4, 0., 1.);
  float haze = exp(-max(dir.z, 0.) * 5.5);
  float sh = mix(shade(gl_FragCoord.xy), 1., .24);
  vec3 night = (vec3(.0032) + vec3(.0115) * haze * .95 * min(uFog, 1.6) + vec3(.105) * l * uLines * (1. - haze * .75)) * sh;
  float cloud = ns(w * 1.1 + vec2(uT * .021, uT * .006)) * .65 + ns(w * 2.7 - vec2(uT * .034, 0.)) * .35;
  vec3 day = FOG * (1. + (.17 * cloud - .06 - .10 * haze - .36 * l * uLines * (1. - haze * .6)) * sh);
  vec3 c = mix(night, day, uSunny);
  o = vec4(screen(c, gl_FragCoord.xy), 1.);
}`;

export const SUN_VS = /* glsl */ `#version 300 es
precision highp float;
${PLACE}
uniform mat4 uSun;
void main() { int part = int(aM.z + .5); gl_Position = uSun * vec4(stand(part, uLo + aP * uSize), 1.); }`;
export const SUN_FS = /* glsl */ `#version 300 es
precision mediump float; void main() {}`;
