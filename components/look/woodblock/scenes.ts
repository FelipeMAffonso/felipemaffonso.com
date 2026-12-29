/* What is printed behind each page. Every scene knows D, how far a point is from the title, the panels and the sign: its details stop before them, and its
   clouds, parasols and bands of cloth are cut around them. One scene runs outward from the letters of the title over the last one (shader.ts). */
export const SCENES = { home: 0, publications: 1, teaching: 2, cv: 3, contact: 4 } as const;

const SHARED = `
vec2 P, PAGE, W, SIZE; float D, TITLE, WOOD, NEAR;   // the point in the window, on the page, with the hand's error; the distance; the grain; 0 at a form, 1 away from it
vec3 DEEP, MIST, WHITE, KEY;                  // dark blue, pale blue, snow, the dark line

float fill(float x){ return 1. - smoothstep(-.6, .6, x); }
float hair(float x, float w){ return 1. - smoothstep(w - .55, w + .55, abs(x)); }
vec3 inked(vec3 c){ return mix(c, c * 1.14 + .025, smoothstep(.42, .8, WOOD)) * (1. - .07 * smoothstep(.5, .1, WOOD)); }
`;

const CLOTH = `/* ---------- the patterns of the cloth; each gives how much ink is at a point ---------- */
float asanoha(vec2 q, float s){                 // hemp leaf: every triangle of a net, with the three lines from its middle
  q /= s; float a = q.y * 1.1547, b = q.x - q.y * .57735; vec2 i = floor(vec2(a, b)), f = vec2(a, b) - i;
  vec3 v = f.x + f.y < 1. ? vec3(f.x, f.y, 1. - f.x - f.y) : vec3(1. - f.x, 1. - f.y, f.x + f.y - 1.);
  float lo = min(v.x, min(v.y, v.z)), hi = max(v.x, max(v.y, v.z)), mid = 1. - lo - hi;
  return hair(min(lo, (mid - lo) * .577) * s * .866, .62);
}
float shippo(vec2 q, float s){                  // rings that hold each other
  q /= s; float d = 9.;
  for (int i = 0; i < 2; i++) { vec2 g = q + float(i) * .5; g = fract(g) - .5; d = min(d, abs(length(g) - .5)); d = min(d, abs(length(abs(g) - vec2(1., 0.)) - .5)); d = min(d, abs(length(abs(g) - vec2(0., 1.)) - .5)); }
  vec2 e = fract(q) - .5; return max(hair(d * s, .7), fill((length(e) - .07) * s));
}
float kikko(vec2 q, float s){                   // tortoise shell, a small one in each
  vec2 r = vec2(1., 1.7320508), h = r * .5; q /= s; vec2 a = mod(q, r) - h, b = mod(q - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g);
  float e = .5 - max(dot(g, normalize(r)), g.x); return max(hair(e * s, .8), hair((e - .19) * s, .7));
}
float uroko(vec2 q, float s){                   // scales: rows of triangles
  q /= s; q.y *= 1.1547; float row = floor(q.y), y = fract(q.y), x = abs(fract(q.x + row * .5) - .5); return fill((x - y * .5) * s * .86);
}
float yagasuri(vec2 q, float s){                // the feathers of an arrow
  float col = floor(q.x / s), x = abs(fract(q.x / s) - .5), y = q.y / s * .5 + x * (mod(col, 2.) < 1. ? .8 : -.8) + mod(col, 2.) * .5;
  float e = abs(fract(y) - .5) - .25; return max(fill(e * s * 1.5), hair(x * s, .5)) * (1. - hair((x - .5) * s, .9));
}
float tatewaku(vec2 q, float s){                // steam that rises
  float x = q.x / s, y = q.y / s * 1.6, a = .17 * sin(y); float d = min(abs(fract(x + a) - .5), abs(fract(x - a + .5) - .5)); return max(hair(d * s, .8), hair((d - .1) * s, .4));
}
float kanoko(vec2 q, float s){                  // the dots of tied cloth
  q = mat2(.7071, -.7071, .7071, .7071) * q / s; vec2 g = abs(fract(q) - .5); float e = max(g.x, g.y); return fill((e - .36) * s) * (1. - fill((e - .13) * s));
}
float cloth(float n, vec2 q){
  int k = int(mod(n, 7.));
  if (k == 0) return asanoha(q, 58.);
  if (k == 1) return kanoko(q, 15.);
  if (k == 2) return shippo(q, 44.);
  if (k == 3) return yagasuri(q, 30.);
  if (k == 4) return kikko(q, 38.);
  if (k == 5) return uroko(q, 26.);
  return tatewaku(q, 30.);
}
`;

/** The code of one scene. Each has a program of its own, because a program with all five takes Windows many seconds to make. */
export const SCENE_CODE: string[] = [
  SHARED + CLOTH + `/* ---------- Home: the carved lines; every few of them a band of cloth, and the color of the morning at the top ---------- */
vec3 carved(vec3 col, float ripple){
  float high = smoothstep(.62, .04, P.y / SIZE.y + (WOOD - .5) * .06);
  col = mix(col, MIST, high * .55);
  float f = D / 16. - t * .15 + ripple, row = floor(f), away = smoothstep(40., 640., D);
  float g = floor(f / 4.), kind = mod(g, 3.), at = fract(f / 4.) * 64.;
  float along = noise(PAGE * .0075 + row * 7.31), thick = mix(.46, .12, away) * (.5 + .9 * along);
  thick = (thick - mix(.02, .115, away)) * smoothstep(7., 20., D);                                 // thin ends, and none at all close to a form
  float px = clamp(fwidth(D) / 16., .01, .12), c = abs(fract(f) - .5);
  float line = (1. - smoothstep(thick * .5 - px * .7, thick * .5 + px * .7, c)) * smoothstep(.05, .085, thick);
  if (kind == 1. && g > 0.) {                                                                         // the cloth
    float n = floor(g / 3.), edge = min(at, 64. - at) - 5.;
    vec3 dye = mod(n, 4.) < 1. ? red : mod(n, 4.) < 2. ? ochre : mod(n, 4.) < 3. ? pine : plum;
    float in_ = fill(-edge), shade = 1.;
    col = mix(col, inked(mix(WHITE, dye, .88)), in_ * shade);
    col = mix(col, WHITE, in_ * shade * cloth(n, PAGE) * .82);
    line = max(line * (1. - in_), hair(edge, 1.1) * shade);
  } else if (kind == 2.) col = mix(col, MIST, .55 * fill(4. - min(at, 64. - at)));
  return mix(col, ink, line * mix(.96, .62, night));
}
vec3 scene(vec3 bare, float ripple){ return carved(bare, ripple); }
`,
  SHARED + CLOTH + `/* ---------- Publications: bolts of cloth, wrapped around every panel ---------- */
vec3 fabric(vec3 col, float ripple){
  float s = 92., f = (D - 20.) / s - t * .03 * smoothstep(20., 60., D) + ripple * .16, n = floor(f), at = fract(f) * s;
  if (D < 20.) return mix(col, KEY, hair(D - 11., .8));
  float edge = min(at, s - at), k = mod(n + 7., 6.);
  vec3 dye = k == 0. ? mix(DEEP, MIST, .75 * night) : k == 1. ? mix(WHITE, vec3(.075, .13, .235), night) : k == 2. ? mix(red, WHITE, .06) : k == 3. ? MIST : k == 4. ? ochre : pine;
  vec3 thread = k == 1. ? mix(DEEP, vec3(.44, .52, .62), night) : k == 3. ? DEEP : WHITE;
  float seam = fill(5. - edge), ink_ = cloth(n + 14., PAGE + n * 17.);
  vec3 c = mix(inked(dye), thread, ink_ * (k == 3. ? .75 : .9));
  c = mix(WHITE, c, seam);
  c = mix(c, KEY, hair(edge - 5., 1.));
  c = mix(c, KEY, hair(edge, .7) * .8);
  return c;
}
vec3 scene(vec3 bare, float ripple){ return fabric(bare, ripple); }
`,
  SHARED + `/* ---------- Teaching: a sudden shower, and paper parasols ---------- */
float rainOf(float lean, float gap, float pace, float seed){
  float u = P.x + P.y * lean, id = floor(u / gap), r = hash(vec2(id, seed)), v = P.y / (300. + 420. * r) - t * pace * (.8 + .4 * r) + r * 17.;
  float run = fract(v), x = (fract(u / gap) - .5) * gap;
  return hair(x, .35 + .5 * r) * smoothstep(0., .02, run) * smoothstep(.86, .5, run) * step(.12, r);
}
float outer(vec2 p);                                                                                // the form of the sign (shader.ts)
float behind(vec2 c){ float d = outer(c); for (int i = 0; i < boxes; i++) d = min(d, rbox(c, box[i], 14.)); return d; }   // below 0: this point is behind the sign or a panel
vec3 shower(vec3 col, float grown){
  float y = P.y / SIZE.y + (WOOD - .5) * .08;
  col = mix(MIST, col, smoothstep(.0, .75, y)); col = mix(col, DEEP, smoothstep(.36, .0, y) * mix(.5, .8, night));
  col = mix(col, DEEP, smoothstep(.74, 1.05, y) * .35);
  col = mix(col, KEY, max(rainOf(.2, 11., .85, 3.), rainOf(.27, 17., 1.1, 9.) * .8) * NEAR * mix(.7, 1., night));
  if (y > .62) {                                                                                     // rings on the wet street
    vec2 cell = vec2(190., 92.), q = P / cell, i = floor(q); float r = hash(i + 5.), age = fract(t * .42 + r), rad = age * 74.;
    vec2 m = (q - i - .5 - (vec2(r, hash(i + 9.)) - .5) * .3) * cell; m.y *= 2.6; float e = length(m);
    col = mix(col, night > .5 ? MIST : WHITE, max(hair(e - rad, 1.6), hair(e - rad * .55, 1.3)) * (1. - age) * NEAR * smoothstep(.62, .7, y));
  }
  vec4 best = vec4(0.); float mine = 1e4, which = 0., tall = SIZE.y * 1.35;                           // middle, size and dye of the parasol over this point
  for (int n = 0; n < 7; n++) {
    float i = float(n), R = (.085 + .06 * hash(vec2(i, 3.))) * min(SIZE.x * .85, SIZE.y) * clamp(grown * 1.5 - i * .09, 0., 1.);
    vec2 c = vec2(n == 6 ? .30 : n == 5 ? .70 : n == 1 || n == 3 ? .60 + .03 * float(n - 1) * .5 : .80 + .145 * float(n == 0 || n == 2), .16 + .155 * i) * SIZE + vec2(sin(t * .21 + i * 2.) * 16., cos(t * .17 + i) * 9.);
    if (n == 5) c.y = .13 * SIZE.y; c.y = mod(c.y - scroll * (.22 + .05 * i) + tall * .13, tall) - tall * .13;
    float far = length(P - c) - R; if (R > 2. && far < 6.) { R *= smoothstep(-.75, -.1, behind(c) / R); far = length(P - c) - R; }   // a parasol that goes behind something folds up, so no scrap of it looks out
    if (R > 2. && far < mine) { mine = far; best = vec4(c, R, mod(i, 4.)); which = i; }
  }
  if (mine < 6.) {
    vec2 q = P - best.xy; float R = best.z, e = length(q), ribs = 28., a = (atan(q.y, q.x) + t * (mod(which, 2.) < 1. ? .07 : -.05)) / 6.28318 * ribs, s = fract(a) - .5, rr = e / (1. - .045 * (1. - 4. * s * s) * (e / R)), cut = max(rr - R, 13. - D), rib = (.5 - abs(s)) * 6.28318 / ribs * e;
    vec3 dye = best.w < 1. ? red : best.w < 2. ? DEEP : best.w < 3. ? ochre : pine, c3 = inked(dye);
    c3 = mix(c3, c3 * .86, step(0., s) * .8);                                                         // each fold has a light and a dark half
    c3 = mix(c3, WHITE, fill(abs(rr - R * .66) - R * .095));
    c3 = mix(c3, KEY, max(hair(rib, .5) * smoothstep(.06, .2, e / R), hair(rr - R * .92, .5)));
    c3 = mix(c3, KEY, fill(e - R * .075)); c3 = mix(c3, WHITE, fill(e - R * .035));
    col = mix(col, c3, fill(cut)); col = mix(col, KEY, hair(cut, 1.3));
  }
  return col;
}
vec3 scene(vec3 bare, float ripple){ return shower(bare, grown); }
`,
  SHARED + `/* ---------- CV: mountains under snow ---------- */
float ridge(float x, float i){ return (1. - abs(noise(vec2(x * (.0021 + .0006 * i) + i * 31., i * 7.)) * 2. - 1.)) * .68 + noise(vec2(x * .0105 + i * 11., i * 3. + 50.)) * .24 + noise(vec2(x * .042, i + 90.)) * .08; }
float flakes(float cell, float fall, float big, float seed){
  vec2 q = vec2(P.x + sin(P.y * .008 + t * .5 + seed) * 14., P.y - t * fall + scroll * .3) / cell, i = floor(q), m = (q - i - .5 - (vec2(hash(i + seed), hash(i + seed + 40.)) - .5) * .62) * cell; return fill(length(m) - big * (.45 + .55 * hash(i + seed + 80.)));
}
float topOf(float i){ return SIZE.y * (.50 + .135 * i) - scroll * (.02 + .03 * i); }
float tallOf(float i){ return SIZE.y * (.30 - .045 * i); }
float wayOf(float i){ return P.x + i * 260. + scroll * .02 * i; }
vec2 fir(float i){                                                                                  // the pines that stand on a ridge: how much tree, how much snow on it
  float x = wayOf(i), gap = 30. + 12. * i, j = floor(x / gap), h = hash(vec2(j, i)), cx = (j + .5 + (h - .5) * .5) * gap, foot = topOf(i) - ridge(cx, i) * tallOf(i) + 3., H = (15. + 16. * h) * (.7 + .22 * i), ty = foot - P.y;
  float part = fract(ty / H * 3.4), tree = abs(x - cx) - (1. - ty / H) * H * .36 * (1.15 - .55 * part) - 1., here = step(.42, h) * step(0., ty) * step(ty, H); return vec2(fill(tree), fill(tree + 1.4) * smoothstep(.62, .8, part) * .95) * here;
}
vec3 winter(vec3 col){
  float y = P.y / SIZE.y + (WOOD - .5) * .07;
  col = mix(mix(MIST, DEEP, night > .5 ? .45 : .34), mix(MIST, WHITE, .45), smoothstep(.05, .6, y)); col = mix(col, DEEP, smoothstep(.32, .0, y) * .6);
  col = mix(col, WHITE, flakes(74., 26., 3.2, 5.) * NEAR);
  float front = -1., e = -1e4, after = -1e4;                                                          // the ridge in front of this point, and how far the next one is below it
  for (int k = 0; k < 5; k++) { float i = float(k), below = P.y - topOf(i) + ridge(wayOf(i), i) * tallOf(i); if (below > 0.) { front = i; e = below; after = -1e4; } else if (after < -9e3) after = below; }
  if (front >= 0.) {
    float i = front, x = wayOf(i), slope = (ridge(x + 9., i) - ridge(x, i)) * tallOf(i) / 9.; vec3 body = mix(mix(MIST, DEEP, .34 - .09 * i), WHITE, clamp(.12 + .2 * i, 0., 1.));
    vec3 c = mix(WHITE, inked(body), smoothstep(6., SIZE.y * (.17 - .015 * i), e + 26. * noise(vec2(x * .05, P.y * .02 + i))));
    float g = 7.5 + 1.2 * i, u = e / g, hatch = noise(vec2(x * .018, floor(u) * .7 + i * 5.)), dark = smoothstep(-.05, .5, slope);     // carved shade on the side without sun
    col = mix(c, KEY, hair((fract(u) - .5) * g, .75 * dark + .05) * step(.4, hatch + dark * .25) * smoothstep(SIZE.y * .2, 10., e) * step(.02, dark) * .85);
    col = mix(col, KEY, hair(e, 1.2));
  }
  col = mix(col, KEY, hair(after, 1.2));
  if (front > .5 && front < 3.5) { vec2 m = fir(front + 1.); col = mix(mix(col, KEY, m.x), WHITE, m.y); }
  return mix(col, WHITE, max(flakes(120., 44., 5., 1.), flakes(190., 66., 7.5, 2.)) * NEAR);
}
vec3 scene(vec3 bare, float ripple){ return winter(bare); }
`,
  SHARED + `/* ---------- Contact: the sky of an evening, with the long clouds of the old prints and geese that fly home ---------- */
float cloudsOf(vec2 p){
  float d = 1e4, H = 50., top = name.y - name.z * .85 + scroll * .35, foot = name.y + name.z * .34 + scroll * .35, end = name.x + (nameBox.z - 60.) * name.z / 120. + scroll * .1;   // the clouds end before the title
  for (int j = -1; j <= 1; j++) { float k = floor(p.y / H) + float(j), r = hash(vec2(k, 4.)), wide = 560. + 300. * r, gone = t * (r > .5 ? 7. : -5.) + r * 900., x = p.x + gone, y = (k + .5) * H, from = y > top && y < foot ? end + gone + 34. : -1e6;
    for (int m = 0; m <= 1; m++) { float c = floor(x / wide + .5) - float(m), h = hash(vec2(c, k + 60.)); if (h < .34) continue;
      float half_ = wide * (.14 + .34 * h), cx = (c + .5) * wide, lo = max(cx - half_, from); if (cx + half_ - lo < H) continue; half_ = (cx + half_ - lo) * .5; cx = lo + half_; vec2 q = abs(vec2(x - cx, p.y - (k + .5) * H)) - vec2(half_, H * .5) + H * .5; d = smin(d, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - H * .5, 12.); } }
  return d;
}
vec3 evening(vec3 col){
  float y = P.y / SIZE.y + (WOOD - .5) * .07;
  if (night > .5) col = mix(DEEP, vec3(.27, .37, .47), smoothstep(.1, .86, y));                        // the night has no red in it
  else { col = mix(MIST, col, smoothstep(.02, .34, y)); col = mix(col, mix(ochre, WHITE, .2), smoothstep(.3, .66, y) * .9); col = mix(col, red, smoothstep(.56, .98, y) * .92); }
  if (night > .5) col = mix(col, WHITE, fill(length((fract(P / 97.) - .5 - (vec2(hash(floor(P / 97.)), hash(floor(P / 97.) + 7.)) - .5) * .8) * 97.) - 1.5) * smoothstep(.5, .2, y) * NEAR);
  float band = (P.y - SIZE.y * .5) / 9.; col = mix(col, KEY, hair((fract(band) - .5) * 9., .5) * smoothstep(.45, .7, noise(vec2(P.x * .004 + floor(band) * 3., floor(band)))) * smoothstep(.45, .8, y) * NEAR * .8);   // the sky's own lines
  float c = cloudsOf(P + vec2(scroll * .1, scroll * .35)), wide = smoothstep(.55, .85, fwidth(c) * dpr);
  vec3 body = night > .5 ? mix(vec3(.35, .42, .55), vec3(.24, .32, .45), smoothstep(-24., 0., c)) : mix(WHITE, mix(MIST, WHITE, .4), smoothstep(-24., 0., c) * .7);
  col = mix(col, body, fill(c)); col = mix(col, KEY, max(hair(c, 1.3), hair(c + 7., .5) * .8) * wide * smoothstep(3., 22., TITLE));
  vec2 lead = vec2(mod(t * 26. + SIZE.x * .45, SIZE.x + 500.) - 250., SIZE.y * .4 + 14. * sin(t * .3));
  for (int i = 0; i < 9; i++) { float n = float(i), side = mod(n, 2.) < 1. ? 1. : -1., back = ceil(n * .5); vec2 q = P - lead + vec2(back * 34., side * back * 15. - 9. * back); if (abs(q.x) > 16. || abs(q.y) > 16.) continue;
    float flap = .5 * sin(t * 5. + n * 1.7), bird = q.y + flap * abs(q.x) + .03 * q.x * q.x - 3.; col = mix(col, KEY, hair(bird, 1.7 - .09 * abs(q.x)) * step(abs(q.x), 15.) * NEAR); }
  return col;
}
/* The Spears building stands at the lower edge. It is printed as the old printers did it: one plate for each ink, one after the other, each a little beside its place at first. */
uniform sampler2D school, schoolOld; uniform vec4 schoolAt; uniform vec2 plates;   // the picture of this light and of the light before; its place; how far it is printed, and whether the other lies under it
vec3 lamps(vec3 c, vec2 uv){                                                                          // at night somebody turns the lights on and off
  if (night < .5) return c;
  vec2 cell = floor(uv * vec2(118., 26.)); float h = hash(cell + 3.), on = smoothstep(-.96, -.8, sin(t * (.12 + .2 * h) + h * 40.)), warm = smoothstep(.12, .3, c.r - c.b) * smoothstep(.42, .6, c.r) * smoothstep(.3, .42, c.g);
  return mix(c, mix(c * vec3(.2, .24, .36), c * 1.08, on), warm);
}
vec3 schoolOver(vec3 col){
  if (plates.x <= 0.) return col;
  vec2 uv = (P - schoolAt.xy) / schoolAt.zw, at = vec2(uv.y > 1. ? .0015 : clamp(uv.x, .0015, .9985), min(uv.y, .985));
  if (uv.y < -.03 || ((uv.x < 0. || uv.x > 1.) && uv.y < .9)) return col;                               // beside the picture only its lawn goes on
  if (plates.x < 1.) {
    if (plates.y > .5) { vec4 c = texture(schoolOld, at); col = col * (1. - c.a) + c.rgb; }
    for (int k = 0; k < 4; k++) {                                                                     // paper white, brick, blue and green, and last the dark lines
      float r = clamp((plates.x - .19 * float(k)) / .34, 0., 1.); if (r <= 0.) continue;
      float slide = 1. - r * r * (3. - 2. * r), run = smoothstep(0., .12, r * 1.5 - uv.x * .5 - noise(P * .03) * .12);
      vec2 off = vec2(k == 1 ? 13. : k == 2 ? -10. : k == 3 ? 7. : 0., k == 1 ? -5. : k == 2 ? 8. : k == 3 ? -9. : 0.) * slide / schoolAt.zw;
      vec4 c = texture(school, at + off); vec3 s = c.rgb / max(c.a, .01); float l = dot(s, vec3(.3, .59, .11)), dark = smoothstep(.36, .24, l), warm = smoothstep(.1, .2, s.r - s.g), cold = smoothstep(-.02, .05, max(s.g, s.b) - s.r) * (1. - warm);
      float w = k == 3 ? dark : (1. - dark) * (k == 1 ? warm : k == 2 ? cold : (1. - warm) * (1. - cold));
      col = mix(col, lamps(s, uv), c.a * w * run);
    }
    vec4 c = texture(school, at); col = mix(col, lamps(c.rgb / max(c.a, .01), uv), c.a * smoothstep(.9, 1., plates.x));
  } else { vec4 c = texture(school, at); col = mix(col, lamps(c.rgb / max(c.a, .01), uv) * (1. - .05 * smoothstep(.5, .15, WOOD)), c.a); }
  return col;
}
vec3 scene(vec3 bare, float ripple){ return evening(bare); }
`,
];
