import { FLOOR, circle, line, mix, path, robot, rrect, soft, solid, star, turn, type Point, type Scene } from "./scene";
import { pic } from "./objects";
import type { Thing } from "./play";
import { go, hop, ring, wave } from "./time";

/* The pages that are not the list of papers have a scene that goes on by itself. `s.w[i]` is how much the part i of the page is the one in view,
   `s.upto[i]` how much the reader has come to it, `s.hit` the seconds since somebody pressed the stage, `s.dark` 0 by day and 1 by night. No person
   stands here. */
const P = (x: number, y: number): Point => [x, y];
const page = (draw: Thing["draw"], pictures: string[] = []): Thing => ({ near: [800, 700, 1600], page: true, pictures, draw });
/** the hop of what was pressed */
const pressed = (s: Scene, late = 0) => hop(s.hit, 0.02 + late, 0.42 + late) + 0.4 * hop(s.hit, 0.42 + late, 0.66 + late);

/* ---------- Teaching: a board on which lines are drawn; at the awards a trophy, at the comments what they say ---------- */
const bell: Point[] = Array.from({ length: 31 }, (_, i) => [-400 + i * 8.6, -470 - 250 * Math.exp(-(((i - 15) / 5.4) ** 2))]);
const DRAWN: [number, number, number, Point[]][] = [ // which half of the board, from when, how long
  [-1, 0.4, 0.7, [[-410, -440], [-130, -440]]], [-1, 1.2, 1.5, bell], [-1, 2.8, 0.5, [[-271, -720], [-271, -440]]],
  [1, 3.6, 0.8, [[-84, -720], [-84, -440], [120, -440]]], [1, 4.6, 0.6, [[-60, -700], [104, -470]]], [1, 5.4, 0.6, [[-60, -470], [104, -700]]],
  [1, 6.4, 0.5, [[180, -440], [410, -440]]], [1, 7, 0.4, [[206, -440], [206, -510], [246, -510], [246, -440]]], [1, 7.5, 0.5, [[272, -440], [272, -570], [312, -570], [312, -440]]], [1, 8.1, 0.6, [[338, -440], [338, -640], [378, -640], [378, -440]]],
  [1, 8.9, 0.9, [[190, -580], [256, -650], [290, -636], [370, -740], [332, -738], [370, -740], [372, -702]]],
];
const lengths = DRAWN.map(([, , , p]) => p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])));
/** the first part of a line, and where the chalk is */
function begun(n: number, k: number): Point[] {
  const p = DRAWN[n][3], l = lengths[n];
  let left = l.reduce((a, b) => a + b, 0) * k;
  const out: Point[] = [p[0]];
  for (let i = 0; i < l.length; i++) { const q = Math.min(1, left / l[i]); out.push([mix(p[i][0], p[i + 1][0], q), mix(p[i][1], p[i + 1][1], q)]); left -= l[i]; if (left <= 0) break; }
  return out;
}
const BOARD = [-1, 1].map((k) => solid(turn(rrect(k * 250 - 17, -400, 34, 400, 14), k * -7, k * 250, -400), "ink", [12, -8])).join("") + solid(rrect(-486, -906, 972, 560, 40), "yellow", [34, -21]) + path(rrect(-440, -782, 880, 390, 22), "ink") + path(rrect(-440, -862, 300, 46, 23), "yellowS");
const CHALK = solid(rrect(-10, -58, 20, 64, 7), "white", [6, -4]), CUP = pic("trophy", 512, 1000), WORDS = pic("speech");
const pop = (k: number) => k * (1 + 0.24 * Math.sin(Math.PI * k));
export const teaching = page((s, r) => {
  const prize = s.w[1], said = s.w[3], lesson = Math.max(0, 1 - prize - said), t = r % 14, fade = 1 - go(t, 12.6, 13.4), Y = FLOOR - 40, lean = 0.7 * wave(r, 0.7) + 2 * ring(s.hit, 0, 14, 3), size = 1.4 * pop(lesson), jump = 80 * pressed(s);
  if (lesson > 0.02) {
    s.put("board", BOARD, 800, Y - jump, lean, size);
    s.put("lines", DRAWN.map(([, from, long], n) => { const k = go(t, from, from + long); return k > 0 ? line(begun(n, k), "white", 11) : ""; }).join(""), 800, Y - jump, lean, size, fade);
    // the chalk goes from the end of one line to the beginning of the next
    const n = DRAWN.findIndex(([, from, long]) => t < from + long), end = (i: number): Point => DRAWN[i][3][DRAWN[i][3].length - 1];
    if (n >= 0) {
      const [, from, long, p] = DRAWN[n], b = begun(n, go(t, from, from + long)), k = n ? go(t, DRAWN[n - 1][1] + DRAWN[n - 1][2], from) : 1, q = t >= from ? b[b.length - 1] : P(mix(n ? end(n - 1)[0] : p[0][0], p[0][0], k), mix(n ? end(n - 1)[1] : p[0][1], p[0][1], k)), a = (lean * Math.PI) / 180;
      s.put("chalk", CHALK, 800 + (q[0] * Math.cos(a) - q[1] * Math.sin(a)) * size, Y - jump + (q[0] * Math.sin(a) + q[1] * Math.cos(a)) * size, 24 + 4 * wave(r, 9), size, go(t, 0.1, 0.4) * lesson);
    }
  }
  if (prize > 0.02) s.put("trophy", CUP, 800, 1330 - jump, 3 * wave(r, 1.1), 1.14 * pop(prize));
  if (said > 0.02) s.put("words", WORDS, 800, 740 - jump + 14 * wave(r, 1.3), 2.6 * wave(r, 0.9), 1.14 * pop(said));
}, ["trophy", "speech"]);

/* ---------- CV: the robot balances everything that he did ---------- */
const VOLUME = (c: string, w: number) => solid(rrect(-w / 2, -50, w, 50, 10), c, [20, -12]) + path(rrect(-w / 2 + 18, -39, w - 18, 26, 4), "white") + path(rrect(-w / 2 + 18, -27, w - 18, 4, 2), "whiteS");
const VOLUMES = Array.from({ length: 16 }, (_, i) => VOLUME(["coral", "blue", "pink", "green", "violet"][i % 5], [330, 290, 350, 270, 310][(i * 3) % 5]));
export const cv = page((s, r) => {
  const n = s.upto.length, B = { x: 800, s: 0.96 }, load = s.upto.reduce((a, b) => a + b, 0), wob = (2.2 + load * 0.16) * wave(r, 1.15) + 9 * ring(s.hit, 0, 12, 2.4), kick = 60 * pressed(s);
  s.act("bot", robot, { ...B, y: FLOOR - kick * 0.4, lean: -wob * 0.35, band: 5, bulb: 0, lookX: 0.6 * wave(r, 0.7), lookY: 0.7 + 0.3 * wave(r, 1.15), doubt: go(load, 6, 11) * 0.8, L: P(388 - wob, 850 + wob * 7), R: P(1212 - wob, 850 - wob * 7) });
  // the pile leans more the higher it is; each volume lies on the one below it
  let x = 800 - wob * 1.2, y = 690 - kick * 0.4;
  for (let i = 0; i < n; i++) {
    const k = s.upto[i];
    if (k < 0.02) continue;
    const from = i % 2 ? P(420, 850) : P(1180, 850), fly = i > 1 && k < 0.985 ? go(k, 0, 0.94) : 1, h = 46;
    const X = x + wob * (0.12 * i), up = 300 * Math.sin(Math.PI * fly) * (fly < 1 ? 1 : 0), lift = kick * (0.4 + i * 0.12);
    s.put(`v${i}`, VOLUMES[i], mix(from[0], X, fly), mix(from[1], y - lift, fly) - up, (((i * 37) % 7) - 3) * 0.8 + wob * 0.42 + (1 - fly) * (i % 2 ? -160 : 160), 1);
    x += wob * 0.55 + (((i * 53) % 5) - 2) * 3; y -= h * fly + (i > 0 ? 0 : 0);
  }
  s.put("star", star(78), x + wob * 1.6, y - 70 - kick * 1.6 - 5 * Math.abs(wave(r, 2.2)), wob * 1.4, 1.1);
});

/* ---------- Contact: the Spears School of Business, and a letter that arrives ---------- */
const BRICK = "coral", STONE = "#fbeedd", STONES = "#e2cfb8", SLATE = "#4d6384";
const LAND = 1330;
const wingTop = (u: number) => 920 - 170 * Math.abs(u) ** 1.7, wingLow = (u: number) => 1290 + 40 * u * u;
const wingX = (u: number) => 800 + 340 * Math.sign(u) * Math.abs(u) ** 0.9;
const US = Array.from({ length: 41 }, (_, i) => i / 20 - 1);
const WINDOWS: { x: number; y: number; w: number; h: number }[] = [];
for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.5, x = wingX(u), a = wingTop(u) + 66, b = wingLow(u), h = (b - a) * 0.27; for (const f of i === 4 ? [0] : [0, 1]) WINDOWS.push({ x, y: a + f * (b - a) * 0.5, w: 27 + 5 * Math.abs(u), h }); }
const DORMERS = [-0.62, -0.31, 0, 0.31, 0.62].map((u) => ({ x: wingX(u), y: wingTop(u) - 26 }));
const wing = () => {
  const roof = [...US.map((u): Point => [wingX(u), wingTop(u) - 92 + 24 * u * u]), ...[...US].reverse().map((u): Point => [wingX(u), wingTop(u) + 10])];
  const wall = [...US.map((u): Point => [wingX(u), wingTop(u)]), ...[...US].reverse().map((u): Point => [wingX(u), wingLow(u)])];
  return path(rrect(440, 1270, 720, 90, 0), "green") + path([[764, 1280], [836, 1280], [872, 1360], [728, 1360]], STONE) + path(roof, SLATE) + path(wall, "coralS");
};
const front = () => {
  const band = (a: number, h: number) => path([...US.map((u): Point => [wingX(u), wingTop(u) + (wingLow(u) - wingTop(u)) * a]), ...[...US].reverse().map((u): Point => [wingX(u), wingTop(u) + (wingLow(u) - wingTop(u)) * a + h])], STONE);
  const columns = Array.from({ length: 10 }, (_, i) => { const u = (i - 4.5) / 4.6, x = wingX(u), w = 13 + 8 * Math.abs(u); return path(rrect(x - w / 2, wingTop(u) + 20, w, wingLow(u) - wingTop(u) - 18, 3), STONE) + path(rrect(x + w / 6, wingTop(u) + 20, w / 3, wingLow(u) - wingTop(u) - 18, 2), STONES); }).join("");
  return columns + band(0, 34) + band(0.62, 13) + band(0.97, 16);
};
const tower = (k: number) => {
  const cx = 800 + k * 540, l = cx - 176, out = k * 176;
  // the lower part beside it, with its sloping stone edge
  const side = (q: number, w: number, top: number) => { const a = cx + q * 170, b = a + q * w; return path([[a, top], [b, top + w * 0.85], [b, LAND], [a, LAND]], q === k ? BRICK : "coralS") + line([[a, top], [b, top + w * 0.85]], STONE, 18); };
  void out;
  return side(-k, 74, 742) + side(k, 50, 770) + solid(rrect(l, 560, 352, LAND - 560, 4), BRICK, [26, -16]) + solid(rrect(l - 12, 528, 376, 38, 6), STONE, [26, -16]) +
    path([...Array.from({ length: 31 }, (_, i): Point => { const a = Math.PI + (i / 30) * Math.PI; return [cx + Math.cos(a) * 132, 800 + Math.sin(a) * 132]; }), [cx + 132, LAND], [cx - 132, LAND]], STONE);
};
const glass = (k: number) => { const cx = 800 + k * 540; return path([...Array.from({ length: 31 }, (_, i): Point => { const a = Math.PI + (i / 30) * Math.PI; return [cx + Math.cos(a) * 100, 792 + Math.sin(a) * 100]; }), [cx + 100, 792], [cx - 100, 792]], "#ffffff") + path(rrect(cx - 116, 830, 232, LAND - 830, 0), "#ffffff"); };
const bars = (k: number) => { const cx = 800 + k * 540; return [-60, -30, 0, 30, 60].map((a) => line([[cx, 792], [cx + Math.sin((a * Math.PI) / 180) * 100, 792 - Math.cos((a * Math.PI) / 180) * 100]], STONE, 6)).join("") + line(Array.from({ length: 16 }, (_, i): Point => { const a = Math.PI + (i / 15) * Math.PI; return [cx + Math.cos(a) * 54, 792 + Math.sin(a) * 54]; }), STONE, 6) +
  [910, 1010, 1110, 1210].map((y) => line([[cx - 112, y], [cx + 112, y]], "#ffffff66", 5)).join("") + [-1.5, -0.5, 0.5, 1.5].map((i) => solid(rrect(cx + i * 72 - 13, 822, 26, LAND - 822, 5), STONE, [7, 0])).join("") + solid(rrect(cx - 146, 786, 292, 38, 6), STONE, [12, -8]) + path(rrect(cx - 146, LAND - 16, 292, 16, 3), STONES); };
const post = () => solid(rrect(-50, -196, 100, 196, 6), BRICK, [16, -10]) + solid(rrect(-58, -214, 116, 26, 6), STONE, [16, -10]) + path(rrect(-50, -164, 100, 56, 0), STONE) + `<text x="0" y="-124" text-anchor="middle" font-family="Google Sans, Arial" font-weight="700" font-size="40" fill="#17181a">OSU</text>` + solid(rrect(-60, -18, 120, 18, 5), STONE, [16, -10]);
const LAMP = line([[0, 0], [0, -330]], "ink", 14) + solid(rrect(-22, -16, 44, 16, 6), "ink", [6, -4]) + path(soft([[-30, -390], [30, -390], [20, -330], [-20, -330]], 6), "white") + path(soft([[-40, -390], [40, -390], [0, -432]], 8), "ink");
const LETTER = solid(rrect(-70, -46, 140, 92, 12), "white", [12, -8]) + line([[-60, -36], [0, 14], [60, -36]], "whiteS", 8) + path(circle(0, 14, 17), "coral");
const FEATHERS = [-1, 1].map((k) => path(soft([[0, -20], [k * 100, -76], [k * 78, 14], [k * 10, 18]], 18), "white"));
const CLOUD = path(circle(-90, 0, 52), "white") + path(circle(-20, -34, 74), "white") + path(circle(66, -8, 60), "white") + path(rrect(-140, 0, 266, 52, 26), "white");
const GRASS = solid(rrect(-640, 0, 1280, 40, 18), "green", [0, 0]);
const HEDGE = path(circle(-60, 0, 70), "greenS") + path(circle(10, -14, 84), "green") + path(circle(84, 4, 64), "greenS");
const parts: Record<string, string> = {};
const once = (key: string, make: () => string) => (parts[key] ??= make());
export const contact = page((s, r) => {
  const d = s.dark, day = 1 - d, t = r % 16, seen = Math.min(s.hit, 9);
  // clouds by day, a moon and stars by night
  [[300, 300, 0.95, 9], [1120, 200, 1.15, 13], [760, 420, 0.7, 7]].forEach(([x, y, k, v], i) => { const X = ((x + r * v + 400) % 2300) - 350; if (day > 0.02) s.put(`cloud${i}`, CLOUD, X, y, 0, k, day * Math.min(1, (X + 250) / 200, (1850 - X) / 200)); });
  if (d > 0.02) { s.put("moon", once("moon", () => path(circle(0, 0, 92), "yellow") + path(circle(-26, -20, 18), "yellowS") + path(circle(30, 24, 13), "yellowS")), 1080, mix(700, 280, d), 0, 1); [[250, 260], [470, 380], [700, 200], [880, 420], [1330, 380], [1420, 210]].forEach(([x, y], i) => s.put(`st${i}`, once("star", () => star(26, "white")), x, y, 20 * wave(r, 0.8, i), 0.7 + 0.35 * wave(r, 2.1, i * 1.9), d)); }
  s.put("wing", once("wing", wing), 0, 0);
  // the lights go on from the door outward when the letter has come, and again when somebody presses the building
  const lit = (x: number, y: number, i: number) => { const far = Math.hypot(x - 800, y - 1230) / 620, wake = Math.max(hop(t, 7.2 + far * 1.1, 10.4 + far * 1.1) ** 0.4 || 0, hop(seen, far * 0.5, 2.6 + far * 0.5) ** 0.4 || 0); return Math.max(wake, d * (0.72 + 0.28 * Math.sign(wave(r, 0.32, i * 2.4)))); };
  const WARM = "#ffd45e", COOL = d > 0.5 ? "#34507e" : "#bfe0ff", color = (k: number) => (k > 0.5 ? WARM : COOL);
  WINDOWS.forEach((w, i) => { const c = color(lit(w.x, w.y, i)); s.put(`win${i}`, once(`w${i}`, () => path(rrect(-w.w / 2 - 5, -5, w.w + 10, w.h + 10, 4), STONE)) , w.x, w.y); s.put(`pane${i}`, once(`p${i}${c}`, () => path(rrect(-w.w / 2, 0, w.w, w.h, 3), c) + line([[0, 0], [0, w.h]], STONE, 4) + line([[-w.w / 2, w.h / 2], [w.w / 2, w.h / 2]], STONE, 4)), w.x, w.y); });
  const door = color(lit(800, 1230, 3));
  s.put("door", once(`door${door}`, () => path(rrect(-34, -104, 68, 104, 6), STONE) + path(rrect(-24, -94, 48, 94, 4), door) + line([[0, -94], [0, 0]], STONE, 5)), 800, 1290);
  s.put("front", once("front", front), 0, 0);
  DORMERS.forEach((q, i) => { const up = 5 * Math.max(0, wave(r, 1.3, i * 1.2)) + 26 * pressed(s, i * 0.06), c = color(lit(q.x, q.y, i + 5)); s.put(`dorm${i}`, once("dorm", () => path(soft([[-32, 0], [-32, -44], [0, -72], [32, -44], [32, 0]], [2, 8, 16, 8, 2]), STONE)), q.x, q.y - up); s.put(`dpane${i}`, once(`dp${c}`, () => path(rrect(-17, -42, 34, 36, 3), c) + line([[0, -42], [0, -6]], STONE, 4)), q.x, q.y - up); });
  [-1, 1].forEach((k) => { const x = 800 + k * 540, c = color(lit(x, 900, k + 9)); s.put(`tower${k}`, once(`t${k}`, () => tower(k)), 0, 0); s.put(`glass${k}`, once(`g${k}${c}`, () => glass(k).replaceAll("#ffffff", c)), 0, 0); s.put(`bars${k}`, once(`b${k}`, () => bars(k)), 0, 0); });
  s.put("grass", GRASS, 800, LAND - 4, 0, [1.12, 1]);
  s.put("path", once("path", () => path([[740, LAND - 2], [860, LAND - 2], [960, LAND + 116], [640, LAND + 116]], STONE)), 0, 0);
  s.put("lawn", once("lawn", () => path(soft([[80, LAND + 30], [1520, LAND + 30], [1460, LAND + 116], [140, LAND + 116]], 24), "green") + path([[716, LAND + 28], [884, LAND + 28], [962, LAND + 117], [638, LAND + 117]], STONE)), 0, 0);
  s.put("hedge1", HEDGE, 210, LAND + 34, 1.5 * wave(r, 1.3), 0.8); s.put("hedge2", HEDGE, 1390, LAND + 34, 1.5 * wave(r, 1.3, 1), 0.8);
  if (d > 0.02) s.put("glow", once("glow", () => path(circle(0, 0, 150), "#ffd45e33") + path(circle(0, 0, 90), "#ffd45e55")), 500, 1066, 0, 0.94 + 0.05 * wave(r, 6), d);
  s.put("lamp", once(d > 0.4 ? "lamp on" : "lamp", () => LAMP.replace('fill="#ffffff"', `fill="${d > 0.4 ? WARM : "#ffffff"}"`)), 500, FLOOR + 6, 0.7 * wave(r, 0.9), 1);
  s.put("post1", once("post", post), 636, FLOOR + 14); s.put("post2", once("post", post), 964, FLOOR + 14);
  // a letter comes on its own wings out of the sky at the right and goes in at the door; nobody stands before the building
  const fly = t < 2 ? 0 : Math.min(1, (t - 2) / 5.2), near = fly * fly * (3 - 2 * fly);
  if (fly > 0 && fly < 1) {
    const x = mix(1500, 800, near) + 70 * Math.sin(fly * Math.PI * 2.5) * (1 - fly), y = mix(330, 1240, near ** 1.25) + 26 * wave(t, 5) * (1 - fly), deg = 9 * Math.sin(fly * 11) * (1 - fly), size = mix(0.92, 0.2, near ** 1.6), o = Math.min(1, fly * 9, (1 - fly) * 14), a = (deg * Math.PI) / 180;
    [-1, 1].forEach((k, n) => s.put(`feather${n}`, FEATHERS[n], x + k * 50 * Math.cos(a) * size, y + k * 50 * Math.sin(a) * size, deg - k * 34 * wave(t, 26), size, o));
    s.put("letter", LETTER, x, y, deg, size, o);
  }
});
