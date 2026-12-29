/* The print. One distance for every point of the window: how far it is from the title, from the panels of text and from the sign. The carved lines are the lines of
   equal distance, so whatever moves, opens or changes its form takes all of them with it. */
import { SCENE_CODE } from "./scenes";

export const VERTEX = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

export const BOXES = 20;

/** The program of one page. While it runs over the last page, it leaves out what it has not reached. */
export const fragment = (scene: number) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 o;
uniform vec2 res; uniform float dpr, t, scroll;
uniform sampler2D signA, signB, nameA, nameB, face;
uniform vec4 sign;        // where it stands and how large it is; w is the way from A to B
uniform vec2 turn;        // how far A and B are turned
uniform vec2 shut;        // how far the cuts of A and of B are closed
uniform vec4 name;        // left end and line of writing, size of the letters, the way from A to B
uniform vec4 nameBox;     // the size of the two pictures of the titles, in letters of 120 points
uniform vec2 nameBase;
uniform vec4 box[${BOXES}]; uniform int boxes;
uniform vec4 wave[3];     // middle, age, strength
uniform vec3 ground, ink, colorA, colorB, title;
uniform vec3 red, ochre, pine, plum;
uniform float pass, grown;   // how far the new scene has run; how far its parasols are open
uniform float faceOn, night, print;

float hash(vec2 p){ uvec2 q = uvec2(ivec2(p) + 65536); q = q * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return float(n) * (1. / 4294967295.); }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
vec2 sampleSign(sampler2D s, vec2 q){ vec2 c = clamp(q, -1.37, 1.37); return texture(s, c / 2.8 + .5).rg + length(q - c); }
float sampleName(sampler2D s, vec2 q, vec2 size, float base){ vec2 p = q + vec2(44., base), c = clamp(p, vec2(1.), size - 1.); return texture(s, c / size).r + length(p - c); }
float rbox(vec2 p, vec4 b, float r){ vec2 c = (b.xy + b.zw) * .5, h = (b.zw - b.xy) * .5; vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float smin(float a, float b, float r){ float h = max(r - abs(a - b), 0.) / r; return min(a, b) - h*h*h*r*(1./6.); }
float grainOf(vec2 p){ return noise(vec2(p.x * .011 + noise(p * .005) * 6., p.y * .5)) * .62 + noise(p * vec2(.03, 1.2)) * .38; }

${SCENE_CODE[scene]}
// the outer form of the sign, on its way from A to B: it gets a little rounder in the middle of the change
float outer(vec2 p){
  vec2 q = (p - sign.xy) / sign.z;
  float k = sign.w, m = clamp(k, 0., 1.), d = mix(sampleSign(signA, rot(turn.x) * q).r, sampleSign(signB, rot(turn.y) * q).r, k);
  return mix(d, length(q) - .62, .42 * sin(3.14159 * m)) * sign.z;
}
float cuts(vec2 p){
  vec2 q = (p - sign.xy) / sign.z;
  float a = sampleSign(signA, rot(turn.x) * q).g + shut.x, b = sampleSign(signB, rot(turn.y) * q).g + shut.y;
  return min(a, b) * sign.z;
}
float letters(vec2 p){
  vec2 q = (p - name.xy) * 120. / name.z;
  return mix(sampleName(nameA, q, nameBox.xy, nameBase.x), sampleName(nameB, q, nameBox.zw, nameBase.y), name.w) * name.z / 120.;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr, onPage = p + vec2(0., scroll);
  // the hand that cuts is never exact
  vec2 w = p + (vec2(noise(onPage * .006 + 3.), noise(onPage * .006 + 19.)) - .5) * 26. + (vec2(noise(onPage * .03), noise(onPage * .03 + 7.)) - .5) * 1.7;

  float ds = outer(w), dt = letters(p + (w - p) * .5), db = 1e4;
  for (int i = 0; i < boxes; i++) db = smin(db, rbox(w, box[i], 14.), 30.);
  float d = smin(smin(db, dt, 90.), ds, 200.);

  float ripple = 0.;
  for (int i = 0; i < 3; i++) if (wave[i].w > 0.) { float r = length(p - wave[i].xy) - wave[i].z * 900.; ripple += wave[i].w * exp(-r * r / 12000.) * 1.5; }   // a change runs outward through everything
  float wood = grainOf(onPage), speck = step(.982, hash(floor(p * 1.1) + 11.));
  vec3 col = ground * (1. + (noise(onPage * .8) - .5) * .03 + (noise(onPage * vec2(.018, .55)) - .5) * .028);
  P = p; PAGE = onPage; W = w; SIZE = res / dpr; D = d; TITLE = dt; WOOD = wood; NEAR = smoothstep(10., 34., d);
  DEEP = night > .5 ? vec3(.035, .07, .14) : vec3(.106, .176, .286); MIST = night > .5 ? vec3(.17, .26, .39) : vec3(.70, .765, .775); WHITE = night > .5 ? vec3(.80, .815, .80) : vec3(.985, .957, .90); KEY = night > .5 ? vec3(.02, .045, .095) : vec3(.106, .176, .286);
  vec3 plain = col;
  float over = 0.;
  if (pass < 1.) {                                                                                   // this scene runs over the last one, from the letters of the title
    float e = letters(p) + (noise(onPage * .012) - .5) * 90. - pass * (length(SIZE) + 260.) + 90.;
    if (e > 3.) discard;
    over = max(hair(e, 2.6), 0.); col = mix(plain, scene(plain, ripple), smoothstep(-5., -17., e));
  } else {
    float front = print * 2100.;
    col = mix(plain, scene(plain, ripple), print < 1. ? smoothstep(front, front - 160., d) : 1.);     // the first print runs out from the forms
  }

  // the title, printed in one press
  float fine = clamp(name.z / 140., .3, 1.);
  float lp = letters(p), letter = 1. - smoothstep(-.6, .6, lp), printed = smoothstep(.0, .25, print);
  vec3 front_ = ${["title", "title", "WHITE", "WHITE", "title"][scene]}, under = ${["red", "ochre", "KEY", "KEY", "WHITE"][scene]};
  col = mix(col, inked(under), (1. - smoothstep(-.6, .6, letters(p - vec2(4.5, 4.) * fine))) * printed);
  col = mix(col, mix(front_, front_ * 1.12 + .02, smoothstep(.45, .8, wood)), letter * (1. - speck * .5));
  col = mix(col, ${scene === 2 || scene === 3 ? "KEY" : "WHITE"}, hair(lp + ${scene === 2 || scene === 3 ? "0." : "name.z * .034"}, ${scene === 2 || scene === 3 ? "1.3 * fine" : ".7"}) * smoothstep(.3, .6, fine) * ${scene === 2 || scene === 3 ? "1." : ".75"} * printed);

  // the sign: its color first, a hair beside its place, then the dark line around it
  float form = outer(p), cut = cuts(p), form2 = outer(p - vec2(1.8, 1.3)), cut2 = cuts(p - vec2(1.8, 1.3));
  float body = (1. - smoothstep(-.6, .6, form2)) * smoothstep(-.6, .6, cut2), pressed = smoothstep(.15, .6, print);
  vec3 colour = mix(colorA, colorB, smoothstep(.25, .7, sign.w));
  colour = mix(colour, colour * 1.14 + .025, smoothstep(.42, .8, wood)) * (1. - .07 * smoothstep(.5, .1, wood));
  vec3 bare = ground * (1. + (noise(onPage * .8) - .5) * .03);
  float inside = 1. - smoothstep(-.6, .6, form);
  col = mix(col, bare, inside * pressed);
  col = mix(col, colour, body * (1. - speck * .4) * pressed);
  col = mix(col, WHITE, hair(max(form, -cut) + 7., .6) * inside * pressed * (1. - faceOn) * .7);
  float key = max(form, -cut), edge = 1.5 + 1.3 * noise(onPage * .03 + 40.);
  col = mix(col, ink, (1. - smoothstep(edge - .7, edge + .7, abs(key))) * pressed * mix(1., .9, night) * smoothstep(1., .82, shut.y > .2 && sign.w > .1 && sign.w < .9 ? .9 : 0.));

  ${scene === 4 ? "col = schoolOver(col);" : ""}
  // his photo, carved: the darker it is, the thicker the lines that follow its form
  if (faceOn > .004) {
    vec2 q = (p - sign.xy) / sign.z;
    if (abs(q.x) < 1. && abs(q.y) < 1.) {
      vec2 uv = q * .5 + .5;
      vec2 m = texture(face, uv).rg, far = textureLod(face, uv, 4.5).rg;
      float round = length(q - vec2(0., .1)) - .815, whole = m.g * (q.y < .1 ? 1. : 1. - smoothstep(-.004, .004, round));
      float bend = (p.y + 7. * sin(q.x * 2.6 + .4) * sign.z / 330. - (far.r - .5) * 26. * sign.z / 330.) / (5.4 * sign.z / 330.);
      float cc = abs(fract(bend) - .5) * 2., dark = 1. - m.r, pw = clamp(fwidth(bend) * 1.1, .02, .5);
      float black = 1. - smoothstep(dark * 1.12 - .06 - pw, dark * 1.12 - .06 + pw, cc);
      black = mix(black, 1., smoothstep(.86, .93, dark)); black *= smoothstep(.1, .2, dark);
      vec3 skin = night > .5 ? vec3(.945, .9, .82) : vec3(.975, .945, .885), cutInk = night > .5 ? ground * .8 : ink;
      vec3 him = mix(skin, cutInk, black);
      col = mix(col, him, whole * faceOn);
    }
  }
  o = vec4(mix(col, ink, over), 1.);
}`;
