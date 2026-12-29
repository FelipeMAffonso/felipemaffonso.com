/* Two small programs draw everything of Grain that is not a word. The first draws the ground over the whole window and his portrait in it; the second
   draws the bodies that act on the stage, each only where it stands. The colors come from a picture with one row for each set (colors.ts). The
   specks and the panes only move the place in that row, so they choose a color and never lie over one, and nothing is ever half transparent: a body
   is there at a point or it is not. All places are in CSS pixels from the upper left corner of the window. */

export const BOXES = 7, FRONTS = 3, WAVES = 3;
/** numbers for one corner of a body: its corner, then five times four */
export const CORNER = 22;

const SHARED = `
precision highp float;
uniform vec2 R;            // the window
uniform float D;           // canvas points for one CSS pixel
uniform float t, glass, rows;
uniform sampler2D colors;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 color(float x, float row) { return texture2D(colors, vec2((clamp(x, 0., 1.) * 255. + .5) / 512., (row + .5) / rows)).rgb; }
`;

export const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }";

export const FRAGMENT = `${SHARED}
uniform float calm, scroll, tint, edge;
uniform float sky;         // how much of the ground takes the colors of the sky
uniform sampler2D photo;
uniform vec4 form;         // the middle, the way, how round
uniform vec4 band;         // how wide, where, how much it comes again, how still its upper edge is
uniform vec4 halo;         // a pale light behind the stage: x, y, how large, how strong
uniform float base;        // the row that is there
uniform vec4 front[${FRONTS}];   // colors that spread: x, y, how far, the row (under 0: none)
uniform vec4 box[${BOXES}];      // where words stand: the middle and half the size
uniform vec4 face;         // his portrait: x, y, half the size, 1 when the photo is there
uniform float print;       // its row
uniform vec3 hand;         // x, y, how strong
uniform vec4 wave[${WAVES}];     // a press: x, y, how far, how strong

float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float ring(vec2 p) { float s = 0.; for (int i = 0; i < ${WAVES}; i++) { float d = (length(p - wave[i].xy) - wave[i].z) / 74.; s += wave[i].w * exp(-d * d); } return s; }

/* where a point is on the way through the colors; one wave in about 16 seconds */
float across(vec2 p, float push) {
  vec2 u = vec2(p.x, R.y - p.y) / R.y, q = u - vec2(form.x * R.x / R.y, form.y);
  float f = mix(q.x * cos(form.z) + q.y * sin(form.z), length(q), form.w);
  float live = sin(u.x * 2.1 + t * .39) * .06 + (noise(u * 1.5 + vec2(3., t * .05)) - .5) * .36;
  vec2 h = (p - hand.xy) / R.y;
  live += hand.z * .24 * exp(-dot(h, h) * 11.) + push * .17 - scroll * (1. - band.w);
  // the line on which the bodies stand stays where it is; under it the colors flow
  f += live * mix(1., smoothstep(-.02, .3, (f - band.y) * sign(band.x)), band.w);
  float x = (f - band.y) / band.x;
  return clamp(mix(x, mod(x + .3, 1.5) - .3, band.z), 0., 1.);
}

void main() {
  vec2 at = floor(gl_FragCoord.xy), p = vec2(gl_FragCoord.x / D, R.y - gl_FragCoord.y / D);
  float push = ring(p), near = hand.z * exp(-dot(p - hand.xy, p - hand.xy) / 15000.);
  float stir = clamp(abs(push) * 1.6 + near * .5, 0., 1.);
  // a speck lies still until something stirs it
  vec2 seed = at + step(.22, stir) * floor(t * 20.) * vec2(7.13, 3.71);
  float n = hash(seed) - .5, m = hash(seed + 71.7);
  vec2 v = p; float k = 0., mid = p.x, x;
  if (glass > .5) {
    // near the hand the panes grow wide, and a press tilts them
    float w = R.x < 760. ? R.x / 7. : R.x / 18., g = (p.x - hand.x) / 150., e = exp(-abs(1.3 * g)), th = sign(g) * (1. - e) / (1. + e);
    float X = p.x - .5 * hand.z * 150. * th;
    k = fract(X / w); mid = p.x + (.5 - k) * w;
    float tilt = .46 + .5 * ring(vec2(mid, p.y));
    v.x += (k - .5) * tilt * R.y; v.y -= (k - .5) * .1 * R.y;
    x = across(v, push) + n * .035;
  } else {
    float coarse = mix(.09, .3, smoothstep(.3, .72, noise(p / R.y * 1.3 + vec2(3., 9. - t * .012))));
    x = across(p, push); x += n * coarse * (1. + 1.3 * stir) * step(.001, x);
  }
  if (halo.w > 0.) { vec2 h = (v - halo.xy) / halo.z; x = max(x, halo.w * exp(-dot(h, h) * 1.7) * (1. + n * 1.5)); }
  // which colors are here: those that spread from a pressed place have come this far
  float row = base;
  for (int i = 0; i < ${FRONTS}; i++) if (front[i].w >= 0.) {
    float d;
    if (glass > .5) d = abs(mid - front[i].x) + k * 150.; else d = length(p - front[i].xy) + (m + m * m * m - .7) * 190.;
    if (d < front[i].z) row = front[i].w;
  }
  vec3 c = m < sky ? texture2D(colors, vec2((clamp(x, 0., 1.) * 255. + 256.5) / 512., (row + .5) / rows)).rgb : color(x, row);
  if (glass > .5) { c += pow(max(1. - k, 0.), 10.) * .2; c *= 1. - .3 * pow(k, 6.); }
  // where words stand only a trace of the color is left
  float s = 0.;
  for (int i = 0; i < ${BOXES}; i++) if (box[i].z > 0.) {
    vec2 q = abs(p - box[i].xy) - box[i].zw;
    float d = length(max(q, 0.));
    s = max(s, glass > .5 ? step(d, .5) : 1. - smoothstep(0., edge, d));
  }
  if (m * .999 < s * calm) c = mix(color(0., row), c, tint);
  // his portrait
  if (face.z > 0. && face.w > 0.) {
    vec2 q = (p - face.xy) / face.z;
    if (abs(q.x) < 1.1 && abs(q.y) < 1.4) {
      vec2 hq = (p - hand.xy) / face.z;
      float clear = clamp(hand.z * 1.7 * exp(-dot(hq, hq) * 3.2) + push * 1.4, 0., 1.);
      if (glass > .5) {
        if (abs(q.x) < .8 && abs(q.y) < 1.2) {
          float r = fract((q.x + .8) / .2);
          vec3 real = texture2D(photo, vec2(.5, .44) + vec2(q.x + (r - .5) * .2 * (1. - clear), q.y + (r - .5) * .03) * vec2(.48, .365)).rgb;
          real += pow(max(1. - r, 0.), 9.) * .2 * (1. - .8 * clear); real *= 1. - .3 * pow(r, 6.) * (1. - .8 * clear);
          float lum = dot(real, vec3(.3, .59, .11));
          c = mix(real, color(lum * 1.1, print), .42 * (1. - clear));
        }
      } else if (length(q) + n * .05 < .97) {
        vec3 real = texture2D(photo, vec2(.5, .44) + q * vec2(.5, .381)).rgb;
        float lum = pow(smoothstep(.02, .8, dot(real, vec3(.34, .56, .1))), .82);
        c = m < clear ? real : color(lum + n * .3, print);
      }
    }
  }
  gl_FragColor = vec4(c, 1.);
}`;

/* ---------- the bodies ---------- */
export const BODY_VERTEX = `${SHARED}
attribute vec2 a;
attribute vec4 A, B, C, E, F;
varying vec2 P;
varying vec4 vA, vB, vC, vE, vF;
void main() {
  vA = A; vB = B; vC = C; vE = E; vF = F;
  float s = abs(sin(B.x)), c = abs(cos(B.x));
  vec2 size = vec2(c * A.z + s * A.w, s * A.z + c * A.w) + 5. + abs(E.x) * 110. + length(E.yz) * .06 + glass * R.x / 16.;
  P = A.xy + a * size;
  gl_Position = vec4(P.x / R.x * 2. - 1., 1. - P.y / R.y * 2., 0., 1.);
}`;

export const BODY_FRAGMENT = `${SHARED}
varying vec2 P;
varying vec4 vA;   // x, y, half the width, half the height
varying vec4 vB;   // how turned, what it is, two measures of its own
varying vec4 vC;   // the color from, to, the way of the light, 1 for a ball
varying vec4 vE;   // how loose, how fast (x, y), its row
varying vec4 vF;   // where the light falls on a ball (x, y), how coarse, how dense

float box(vec2 q, vec2 b, float r) { vec2 e = abs(q) - b + r; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r; }
/* the glass of the hour: half its width at a height from 0 (the neck) to 1 (the end) */
float bulb(float v) { float e = max(v - .56, 0.) / .44; return .045 + .955 * smoothstep(.0, .6, v) * sqrt(max(0., 1. - e * e * e)); }

void main() {
  vec2 at = floor(gl_FragCoord.xy), p = P, b = vA.zw;
  float n = hash(at) - .5, m = hash(at + 71.7), o = hash(at + 13.3), k = 0., kind = vB.y;
  if (glass > .5) { float w = R.x < 760. ? R.x / 14. : R.x / 36.; k = fract(p.x / w); p.x += (k - .5) * w * .9; n *= .5; }
  // what moves leaves specks behind it
  vec2 q = p - vA.xy + vE.yz * m * m * m * .06;
  float s = sin(vB.x), c = cos(vB.x);
  q = vec2(c * q.x + s * q.y, c * q.y - s * q.x);
  vec2 u = q / b;
  float d, less = min(b.x, b.y), dens = 1.;
  if (kind < .5) d = box(q, b, less * (q.y < 0. ? vB.z : vB.w));
  else if (kind < 1.5) {                                       // a ring, or a part of one: its hole, and how far it is open from its top
    float r = length(u);
    d = max(r - 1., vB.z - r) * less;
    if (vB.w < 3.14) d = max(d, (abs(atan(u.x, -u.y)) - vB.w) * r * less);
  } else if (kind < 2.5) {                                     // a triangle that stands
    vec2 e = normalize(vec2(b.y * 2., b.x));
    d = max(dot(vec2(abs(q.x), q.y + b.y), vec2(e.x, -e.y)), q.y - b.y);
  } else if (kind < 3.5) {                                     // a star: how deep, how many points
    float g = 6.2832 / vB.w, w = abs(mod(atan(u.x, -u.y) + g * .5, g) - g * .5), e = vB.z * sin(g * .5);
    d = (length(u) - e / (e * cos(w) + (1. - vB.z * cos(g * .5)) * sin(w))) * less;
  } else if (kind < 4.5) { d = (length(u) - 1.) * less; dens = pow(max(0., 1. - length(u)), 1.2); }  // a shadow, a cloud of dust
  else if (kind < 5.5) d = (length(vec2(abs(u.x) + 1.305, u.y * 1.9)) - 2.305) * less;  // a leaf that stands
  else if (kind < 6.5) {                                       // the hour: how full the upper half is, how full the lower one
    float v = abs(u.y), w = bulb(v), in1 = w - abs(u.x), x = -1.;
    if (v > .995 || in1 < 0.) discard;
    float up = -.86 * vB.z + .1 * vB.z * (1. - u.x * u.x), low = .98 - .92 * vB.w + .22 * u.x * u.x * (1. - vB.w * .6), wild = hash(at + floor(t * 26.) * vec2(3.1, 7.7));
    if (in1 > .035) {
      if (u.y < 0. && u.y > up + n * .02) x = .16 + .72 * (1. - vB.z + (u.y - up) / .92) * .98;       // what is still to come
      else if (u.y > 0. && u.y > low + n * .02) x = .16 + .72 * clamp((.98 - u.y) / .92, 0., 1.);      // what is there, layer on layer
      else if (abs(u.x) < .016 + .012 * u.y && u.y > -.02 && vB.z > .004 && wild < .62) x = .16 + .72 * vB.w;
      else if (length(vec2(u.x * 1.6, (u.y - low) * 2.4)) < .3 && u.y > 0. && vB.z > .004 && wild < .05) x = .16 + .72 * vB.w;
    }
    if (x < 0.) {                                              // the glass itself: a thin edge and one line of light
      float light = exp(-pow(abs(u.x + w * .72) / .05, 2.)) * smoothstep(.2, .5, v) * .8;
      if (m > max(smoothstep(.06, .0, in1), light) + .05) discard;
      gl_FragColor = vec4(color(mix(vC.x, vC.y, clamp(light + n * .3, 0., 1.)), vE.w), 1.);
      return;
    }
    gl_FragColor = vec4(color(x + n * .16, vE.w), 1.);
    return;
  } else if (kind > 7.5) {                                     // a slab: how wide its upper edge is, and how far that is shifted
    float y = u.y * .5 + .5, r = less * .06;
    vec2 e = vec2((abs(u.x - vB.w * (.5 - y)) - (1. - abs(vB.w) * .5) * mix(vB.z, 1., y)) * b.x, (abs(u.y) - 1.) * b.y) + r;
    d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r;
  } else { float y = u.y * .5 + .5; d = max(abs(u.x) - mix(vB.z, 1., y), abs(u.y) - 1.) * less; dens = pow(max(1. - y * .86, 0.), 1.3); }  // light that falls from a lamp
  d += (o - .5) * 2.6 + m * m * vE.x * 100.;
  if (d > 0. || o < vE.x * .9 || m > dens * vF.w) discard;
  float x;
  if (vC.w > .5) { float r = length(u); x = length(u - vF.xy) / (1. + length(vF.xy)) * 1.1 - .16 * smoothstep(.72, 1., r); }
  else x = dot(u, vec2(cos(vC.z), sin(vC.z))) * .5 + .5;
  vec3 col = color(mix(vC.x, vC.y, clamp(x + n * vF.z, 0., 1.)), vE.w);
  if (glass > .5) { col += pow(max(1. - k, 0.), 9.) * .2; col *= 1. - .28 * pow(k, 6.); }
  gl_FragColor = vec4(col, 1.);
}`;
