import { arc, at, circle, dish, line, mix, oval, path, quad, robot, rrect, side, soft, solid, star, turn, type Point } from "./scene";
import { pic } from "./objects";
import type { Thing } from "./play";
import { smooth, turns, wave, wink } from "./time";

/* THE PAPERS: one thing for each, large, with one small movement that goes on quietly (docs/themes/THINGS.md). It has no beginning and no end, no second thing
   comes in, and nobody hands anything over. Two papers compare two things: their two pictures take turns in the same place. What the design
   system has drawn is its own picture (objects.ts); what it lacks is drawn here from its shapes and in its colors. `r` is the second that the
   thing has been there, and it is 1 on the small picture in the list. */

const X = 800, Y = 740;
const one = (draw: Thing["draw"], pictures: string[] = [], size = 1270): Thing => ({ near: [X, Y, size], pictures, draw });
/** where a point of a thing lies that stands at the middle, turned and sized */
const on = (px: number, py: number, deg: number, size: number, x = X, y = Y): Point => { const a = (deg * Math.PI) / 180; return [x + (px * Math.cos(a) - py * Math.sin(a)) * size, y + (px * Math.sin(a) + py * Math.cos(a)) * size]; };
/** the outline of a drawing as text, for a surface with a hole */
const outline = (pts: Point[]) => /d="([^"]*)"/.exec(path(pts, "ink"))![1];
/** a ball of the kit: its light part, and the dark one toward the lower right */
const ball = (R: number, light: string, dark: string) => path(circle(0, 0, R), dark) + path(Array.from({ length: 90 }, (_, i): Point => {
  const a = (i / 90) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), b = -0.4 * R * c - 0.44 * R * s, far = b + Math.sqrt(b * b - (0.3536 - 1.5625) * R * R), q = Math.min(R, far);
  return [c * q, s * q];
}), light);

/* ---------- Human-AI delegation: the butler with one covered dish ---------- */
const DISH = dish("yellow"), TRAY = solid(rrect(-140, -22, 280, 22, 11), "ink", [12, -8]);
export const butler: Thing = {
  near: [X, Y - 10, 1200],
  draw(s, r) {
    const Z = 1.25, live = wave(r, 1.5), sway = wave(r, 0.95), own = { x: 688, y: 1307, s: Z, lean: 1.5 * sway };
    const place = ([px, py]: Point) => at(own, [px - 512, py - 964]), hand = place([838, 560 + 7 * wave(r, 1.5, 0.6)]);
    s.act("robot", robot, { ...own, R: hand, L: place([262, 790]), lookX: Math.round(15 * wave(r, 0.55)) / 25, lookY: 0.3, tilt: 0.14 * live, bulb: 2, band: 0, smile: 0 });
    const tip = 2.6 * wave(r, 0.95, 0.5), foot: Point = [hand[0] + 5, hand[1] - 17];
    s.put("tray", TRAY, foot[0], foot[1], tip, Z);
    const [dx, dy] = on(15 * wave(r, 0.95, -0.4), -22, tip, Z, foot[0], foot[1]);
    s.put("dish", DISH, dx, dy, tip, Z * 1.2);
  },
};

/* ---------- Point versus range: a needle on one mark, then a broad part of the scale; the two take turns ---------- */
const HALF = (R: number, low: number, round: number): Point[] => [...arc(0, 0, R, R, 180, 360, 48), ...arc(R - round, low - round, round, round, 0, 90, 8), ...arc(round - R, low - round, round, round, 90, 180, 8)];
const MARKS = [-80, -60, -40, -20, 0, 20, 40, 60, 80].map((a) => path(turn(rrect(-6, -322, 12, 46, 6), a, 0, 0), "inkS")).join("");
const GAUGE = (color: string) => solid(rrect(-300, 118, 600, 124, 46), "ink", [26, -16]) + solid(HALF(462, 156, 74), color, [40, -24]) + path(HALF(366, 74, 34), color + "S") + path(HALF(350, 62, 26), "white") + MARKS;
const HAND = path([...arc(0, -246, 17, 17, 180, 360, 10), [32, 0], [-32, 0]], "ink") + path(circle(0, 0, 66), "ink") + path(circle(-14, -14, 20), "inkS");
const PART = (half: number, mid: number) => path([...arc(0, 0, 300, 300, mid - half - 90, mid + half - 90, 24), ...arc(0, 0, 118, 118, mid + half - 90, mid - half - 90, 24)], "blue");
const POINT = GAUGE("coral"), RANGE = GAUGE("green");
export const pointVsRange = one((s, r) => {
  const { wide, second } = turns(r), y = 868, tip = 1.3 * wave(r, 0.9), Z = 1.12;
  s.put("point", POINT, X - 10, y, tip, [wide * Z, Z], second ? 0 : 1);
  s.put("range", RANGE, X - 10, y, tip, [wide * Z, Z], second ? 1 : 0);
  s.put("band", PART(37 + 5 * wave(r, 1.7), 20), X - 10, y, tip, [wide * Z, Z], second ? 1 : 0);
  s.put("hand", HAND, X - 10, y, tip + 20 + 0.8 * wave(r, 5.1), [wide * Z, Z], second ? 0 : 1);
});

/* ---------- Disease cues: a virus ---------- */
const VIRUS = ball(336, "green", "greenS") + ([[-120, -130, 58], [96, -196, 34], [-196, 60, 32], [30, 40, 44], [150, 120, 30], [-70, 196, 36]] as number[][]).map(([x, y, q]) => path(circle(x, y, q), "greenS")).join("");
const KNOB = path(rrect(-24, -20, 48, 190, 10), "greenS") + `<g transform="translate(0 -40)">${ball(66, "coral", "coralS")}</g>`;
export const virus = one((s, r) => {
  const tip = 5 * wave(r, 0.7), soft1 = 0.018 * wave(r, 2.3), Z = 1.12, n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + tip + 8, q = (a * Math.PI) / 180, far = 400 + 24 * wave(r, 2, i * 2.4);
    s.put(`knob${i}`, KNOB, X + Math.sin(q) * far * Z, Y - Math.cos(q) * far * Z, a + 3 * wave(r, 1.6, i), Z);
  }
  s.put("ball", VIRUS, X, Y, tip, [Z * (1 + soft1), Z * (1 - soft1)]);
}, [], 1240);

/* ---------- Precise predictions: a crystal ball ---------- */
const GLASS = ball(420, "#c9e4ff", "#9cc8fb"), SHINE = path([...arc(0, 0, 350, 350, 196, 244, 14), ...arc(0, 0, 302, 302, 244, 196, 14)], "white") + path(circle(-86, -314, 25), "white");
const STAND = solid(soft([[-206, 380], [206, 380], [262, 556], [-262, 556]], [20, 20, 40, 40]), "violet", [28, -16]) + solid(rrect(-250, 356, 500, 66, 33), "yellow", [24, -14]);
const STAR = pic("star");
export const crystal = one((s, r) => {
  const y = Y - 84, up = wave(r, 0.9);
  s.put("glass", GLASS, X, y);
  s.put("star", STAR, X, y + 10 - 92 * up, 9 * wave(r, 0.7, 1), 0.44 + 0.03 * wave(r, 1.8));
  s.put("shine", SHINE, X, y);
  s.put("stand", STAND, X, y);
}, ["star"]);

/* ---------- Cognitive traps: another robot, which fills in a survey ---------- */
const TAKER = pic("robot-taker"), LIGHT = (open: number) => path(rrect(-19, -44 * open, 38, 88 * open, 19), "white");
export const taker = one((s, r) => {
  const Z = 1.13, tip = 2 * wave(r, 1.1), look = 26 * Math.tanh(2.4 * wave(r, 0.8)), open = Math.max(0.1, 1 - wink(r, 3.7, 1));
  s.put("robot", TAKER, X, Y, tip, Z);
  [[-137, -86], [41, -122]].forEach(([ex, ey], i) => { const [x, y] = on(ex + look, ey - look * 0.24, tip, Z); s.put(`eye${i}`, LIGHT(open), x, y, tip - 14, Z); });
}, ["robot-taker"], 1240);

/* ---------- Concealing prices: the tag, whose price is gone when it turns over ---------- */
const PEG: Point = [888, 96], hung = (name: string) => `<g transform="rotate(-36)">${pic(name, ...PEG)}</g>`;
const TAG = hung("price-tag"), BACK = hung("price-tag-back"), NAIL = solid(circle(0, 0, 30), "white", [10, -6]);
export const prices = one((s, r) => {
  const { wide, second } = turns(r), swing = 3.4 * wave(r, 1.25);
  s.put("nail", NAIL, X, 162);
  s.put("tag", TAG, X, 154, swing, [wide * 1.08, 1.08], second ? 0 : 1);
  s.put("back", BACK, X, 154, swing, [-wide * 1.08, 1.08], second ? 1 : 0);
}, ["price-tag", "price-tag-back"], 1330);

/* ---------- Space commons: a planet with its ring and its moon ---------- */
const PLANET = pic("planet", 500, 560), MOON = pic("moon", 840, 172);
export const planet = one((s, r) => {
  const tip = 4.5 * wave(r, 0.8), Z = 1.13, a = r * 0.62 - 1.6, [x, y] = on(545 * Math.cos(a), 170 * Math.sin(a), tip - 20, Z, X, Y + 20), before = Math.sin(a) > 0, moon = () => s.put("moon", MOON, x, y, 0, Z * (0.96 + 0.16 * Math.sin(a)));
  if (!before) moon();
  s.put("planet", PLANET, X, Y + 20, tip, Z);
  if (before) moon();
}, ["planet", "moon"], 1320);

/* ---------- Simple packages: one leaf, then a busy pattern; the two take turns ---------- */
const of = (list: [number, number][]): Point[] => list.map(([x, y]) => [x - 510, y - 512]);
const FACE = soft(of([[113, 424], [668, 424], [668, 1000], [113, 1000]]), [4, 4, 60, 90]), SIDE = soft(of([[660, 424], [908, 322], [908, 846], [660, 1000]]), [2, 4, 90, 50]);
const CARTON = (front: string, more: string, flank: string) =>
  path(SIDE, flank) + path(FACE, front) + more + path(soft(of([[770, 100], [908, 326], [660, 430], [610, 430]]), [4, 8, 4, 4]), "creamS") + path(soft(of([[276, 100], [786, 100], [634, 430], [112, 430]]), [4, 4, 30, 44]), "cream") + solid(rrect(-256, -488, 536, 96, 44), "green", [12, -7]);
const LEAF = (() => {
  const a: Point = [-128, 134], b: Point = [140, -168], up = quad(a, [-190, -150], b, 20), low = quad(b, [176, 130], a, 20);
  return `<g transform="translate(-122 202)">${line([[-176, 184], a, [40, -54]], "greenS", 22)}${path([...up, ...low], "green")}${path([...quad(a, [30, 20], b, 20), ...low.slice(1)], "greenS")}</g>`;
})();
const PATTERN = (() => {
  const c = ["coral", "blue", "ink", "violet", "green", "pink"]; let h = "";
  for (let row = 0; row < 6; row++) for (let k = 0; k < 6; k++) {
    const x = -396 + k * 104 + (row % 2) * 34, y = -48 + row * 100, color = c[(k * 5 + row * 2) % 6], n = (k + row * 4) % 6, q = 40;
    h += n === 0 ? path(circle(x, y, q), color) + path(circle(x, y, q * 0.45), "white") : n === 1 ? path(soft([[x, y - q], [x + q, y + q * 0.8], [x - q, y + q * 0.8]], 8), color) : n === 2 ? `<g transform="translate(${x} ${y})">${path(turn(rrect(-q, -12, q * 2, 24, 12), 45, 0, 0), color)}${path(turn(rrect(-q, -12, q * 2, 24, 12), -45, 0, 0), color)}</g>`
      : n === 3 ? line([[x - 44, y + 12], [x - 22, y - 18], [x, y + 12], [x + 22, y - 18], [x + 44, y + 12]], color, 17) : n === 4 ? `<g transform="translate(${x} ${y})">${star(42, color)}</g>` : path(turn(rrect(x - 31, y - 31, 62, 62, 8), 18, x, y), color);
  }
  return `<clipPath id="face"><path d="${outline(FACE)}"/></clipPath><g clip-path="url(#face)">${h}</g>`;
})();
const PLAIN = CARTON("white", LEAF, "whiteS"), BUSY = CARTON("yellow", PATTERN, "yellowS");
export const packages = one((s, r) => {
  const { wide, second } = turns(r), tip = 1.8 * wave(r, 1), Z = 1.1;
  s.put("plain", PLAIN, X, Y, tip, [wide * Z, Z], second ? 0 : 1);
  s.put("busy", BUSY, X, Y, tip, [wide * Z, Z], second ? 1 : 0);
});

/* ---------- Consumer sickness behavior: a box of tissues ---------- */
const BOXED = path([[230, -8], [396, -150], [396, 262], [230, 404]], "blueS") + path([[-376, -4], [234, -4], [400, -150], [-210, -150]], "#86b5ff") + path(oval(12, -76, 176, 38), "#2c5cb8");
const FRONT = path(soft([[-376, -6], [232, -6], [232, 404], [-376, 404]], [6, 6, 20, 44]), "blue") + Array.from({ length: 11 }, (_, i) => path(circle(-296 + (i % 4) * 150 + (i > 3 && i < 7 ? 75 : 0), 84 + (i > 6 ? 2 : i > 3 ? 1 : 0) * 118, 25), "white")).join("");
const TISSUE = (k: number, up: number) => {
  const q = (x: number, y: number): Point => [12 + x + k * Math.max(0, -y / 400) ** 1.6 * 74, -76 + y * up];
  return path(soft([q(-132, 6), q(-176, -190), q(-226, -330), q(-96, -300), q(-34, -452), q(72, -326), q(214, -376), q(168, -190), q(132, 6), q(0, 30)], [10, 60, 26, 60, 26, 60, 26, 60, 10, 90]), "white") +
    path(soft([q(-14, 12), q(-4, -190), q(-34, -452), q(60, -200), q(46, 12)], [4, 90, 10, 90, 4]), "whiteS") + path(soft([q(96, 10), q(120, -180), q(214, -376), q(168, -190), q(132, 6)], [4, 80, 14, 60, 4]), "whiteS");
};
export const tissues = one((s, r) => {
  const Z = 1.14, tip = 1.8 * wave(r, 1), y = Y + 62, up = 1 + 0.07 * wave(r, 1.5);
  s.put("box", BOXED, X, y, tip, Z);
  s.put("tissue", TISSUE(wave(r, 1.15) + 0.3 * wave(r, 2.7), up), X, y, tip, Z);
  s.put("front", FRONT, X, y, tip, Z);
});

/* ---------- Marketing by design: a palette, whose dabs hop one after another ---------- */
const EDGE = Array.from({ length: 120 }, (_, i): Point => { const a = (i / 120) * Math.PI * 2, d = Math.atan2(Math.sin(a - 0.92), Math.cos(a - 0.92)), q = 1 - 0.36 * Math.exp(-((d / 0.3) ** 2)); return [Math.cos(a) * 486 * q, Math.sin(a) * 392 * q]; });
const HOLE = oval(196, 96, 76, 58), PALETTE = side(EDGE, "creamS", [26, 34]) + `<path fill-rule="evenodd" fill="#f5efe8" d="${outline(EDGE)}${outline(HOLE)}"/>` + `<path fill-rule="evenodd" fill="#cdbba8" d="${outline(HOLE)}${outline(oval(202, 110, 70, 46))}"/>`;
const SPOT = path(oval(0, 0, 92, 74), "creamS");
const DAB = (c: string) => path(soft([[-98, 14], [-70, -58], [0, -80], [74, -62], [104, 6], [72, 62], [-10, 80], [-78, 66]], 52), c + "S") + path(soft([[-98, 4], [-70, -66], [0, -88], [74, -70], [102, -6], [66, 44], [-12, 58], [-80, 48]], 52), c) + path(turn(oval(-38, -42, 25, 13), -28, -38, -42), "white");
const DABS = ([["coral", -312, 78], ["yellow", -292, -128], ["green", -90, -240], ["blue", 142, -226], ["violet", 330, -96]] as [string, number, number][]).map(([c, x, y]) => ({ html: DAB(c), x, y }));
export const palette = one((s, r) => {
  const Z = 1.13, tip = 3 * wave(r, 0.8) - 6, turn1 = (r * 0.95) % 6;
  s.put("palette", PALETTE, X, Y, tip, Z);
  DABS.forEach(({ html, x, y }, i) => {
    const k = turn1 - i, up = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0, land = k > 1 && k < 1.5 ? Math.sin((k - 1) * Math.PI * 2) * 0.12 : 0, [px, py] = on(x, y, tip, Z);
    s.put(`spot${i}`, SPOT, px, py, tip, Z * (1 - 0.3 * up), up > 0.01 ? 1 : 0);
    s.put(`dab${i}`, html, px, py - 58 * up, tip, [Z * (1 + land - 0.06 * up), Z * (1 - land + 0.08 * up)]);
  });
});

/* ---------- Serendipity: the open box, and over it what nobody expected ---------- */
const LID = pic("gift-lid", 75, 560), BOX = pic("gift-box", 512, 1000), INSIDE = path([[-405, -396], [240, -380], [403, -490], [403, -562], [-186, -562]], "#127a59");
export const chance = one((s, r) => {
  const G = 0.94, y = 1330, air = 0.5 + 0.5 * wave(r, 1.5), tip = 0.5 * wave(r, 1.5, 1), [lx, ly] = on(75 - 512, 560 - 1000, tip, G, X, y);
  s.put("inside", INSIDE, X, y, tip, G);
  s.put("lid", LID, lx - 26, ly - 34, tip - 47 + 2.2 * wave(r, 1.5, 0.8), G);
  s.put("star", STAR, 1040, 552 - 34 * air, 12 + 7 * wave(r, 1), 0.6);
  s.put("box", BOX, X, y, tip, G);
}, ["gift-lid", "gift-box", "star"], 1420);

/* ---------- Constructive choice: a signpost whose arrows turn on their post ---------- */
const POST = pic("signpost-post", 504, 512), ARROWS = ["signpost-1", "signpost-2", "signpost-3"], ARROW = ARROWS.map((n) => pic(n, 504, 512));
export const signpost = one((s, r) => {
  const Z = 1.15, tip = 1.2 * wave(r, 0.9);
  s.put("post", POST, X, Y, tip, Z);
  ARROW.forEach((html, i) => { const [x, y] = on(0, 0, tip, Z); s.put(`arrow${i}`, html, x, y, tip, [Z * Math.cos(0.72 * wave(r, 0.95, i * 2.1)), Z]); });
}, ["signpost-post", ...ARROWS]);

/* ---------- Ad skepticism: a megaphone that calls ---------- */
const HORN = pic("megaphone", 380, 700);
export const megaphone = one((s, r) => {
  const call = Math.max(0, wave(r, 1.15)) * wave(r, 17), Z = 1.12;
  s.put("horn", HORN, X - 148, Y + 208, 3.5 * wave(r, 0.85) - 2 + 0.7 * call, Z * (1 + 0.012 * call));
}, ["megaphone"]);

/* ---------- Strategic personalities: a knight of chess ---------- */
const KNIGHT = (() => {
  const head = soft([[-186, 300], [-172, 214], [-96, 104], [-40, -34], [-150, -10], [-222, 58], [-318, 40], [-372, -46], [-332, -132], [-226, -248], [-164, -354], [-112, -376], [-96, -474], [-14, -392], [128, -322], [226, -170], [246, 10], [214, 190], [196, 300]], [4, 40, 90, 40, 60, 50, 60, 60, 40, 60, 40, 24, 18, 60, 110, 120, 130, 90, 4]);
  const mane = soft([[-14, -392], [128, -322], [226, -170], [246, 10], [214, 190], [196, 300], [92, 300], [124, 130], [128, -30], [84, -190], [6, -292], [-60, -330]], [30, 110, 120, 130, 90, 4, 4, 80, 110, 90, 60, 20]);
  return solid(head, "violet", [34, -20]) + path(mane, "violetS") + path(oval(-150, -218, 27, 33), "ink") + path(circle(-141, -230, 10), "white") + path(oval(-318, -58, 15, 21), "violetS") + line(quad([-352, 2], [-300, 22], [-248, -14], 12), "violetS", 13) +
    solid(rrect(-250, 288, 496, 84, 36), "violet", [34, -20]) + solid(rrect(-312, 362, 620, 124, 44), "violet", [34, -20]);
})();
export const knight = one((s, r) => {
  const Z = 1.13, look = Math.tanh(3.2 * wave(r, 0.62, 0.9)), w = Math.sign(look || 1) * Math.max(0.06, Math.abs(look));
  s.put("knight", KNIGHT, X + 20 * w, Y - 4, 1.6 * wave(r, 1.24), [Z * w, Z]);
});

/* ---------- Data quality: a magnifying glass that looks around ---------- */
const LENS = pic("magnifier");
export const lens = one((s, r) => { s.put("lens", LENS, X + 54 * wave(r, 0.9), Y + 34 * wave(r, 1.8, 0.4), 6 * wave(r, 0.9, 0.8), 1.1); }, ["magnifier"]);

/* ---------- Tacit collusion: a cash register ---------- */
const TILL = pic("cash-register"), SLIP = pic("cash-register-slip", 340, 402);
export const register = one((s, r) => {
  const Z = 1.13, tip = 1.6 * wave(r, 0.9), [x, y] = on(340 - 512, 402 - 512, tip, Z);
  s.put("till", TILL, X, Y, tip, Z);
  s.put("slip", SLIP, x, y, tip + 2 * wave(r, 1.7), [Z, Z * (1.2 + 0.2 * wave(r, 1.1))]);
}, ["cash-register", "cash-register-slip"]);

/* ---------- Visual complexity: a picture that goes from one circle to many shapes and back ---------- */
const FRAME = solid(rrect(-470, -470, 940, 940, 56), "yellow", [36, -22]) + path(rrect(-392, -392, 784, 784, 22), "yellowS") + path(rrect(-374, -374, 762, 762, 14), "white");
const MANY = ([
  [path(soft([[-92, 78], [0, -92], [92, 78]], 16), "blue"), -6, -240], [path(rrect(-80, -80, 160, 160, 26), "violet"), 226, -224], [star(98, "yellow"), 226, 8], [path(rrect(-96, -30, 192, 60, 30), "ink"), -232, -40],
  [path(circle(0, 0, 84), "pink") + path(circle(0, 0, 40), "white"), -228, 214], [path([...arc(0, 40, 100, 100, 180, 360, 24)], "green"), 0, 214], [path(soft([[0, -88], [84, 0], [0, 88], [-84, 0]], 14), "blue"), 236, 236], [line([[-84, 24], [-42, -26], [0, 24], [42, -26], [84, 24]], "coral", 30), 0, 20],
] as [string, number, number][]);
const DOT = path(circle(0, 0, 100), "coral");
export const frame = one((s, r) => {
  const tip = 1.2 * wave(r, 0.8), Z = 1.05, t = r % 11, many = smooth((t - 3) / 1.6) * (1 - smooth((t - 8.6) / 1.4));
  s.put("frame", FRAME, X, Y, tip, Z);
  const [cx, cy] = on(mix(6, -230, many), mix(6, -236, many), tip, Z);
  s.put("circle", DOT, cx, cy, 0, Z * mix(2.3 + 0.05 * wave(r, 1.6), 0.92, many));
  MANY.forEach(([html, x, y], i) => { const k = smooth((many * 1.9 - i * 0.12) / 0.9), [px, py] = on(x, y, tip, Z); s.put(`shape${i}`, html, px, py, tip + (1 - k) * 90 + 4 * wave(r, 1.2, i), Z * Math.max(0.01, k), k > 0.02 ? 1 : 0); });
});

/* ---------- AI-assisted shopping: a full bag with two antennas ---------- */
const BAG = pic("shopping-bag", 512, 1000), BAGFRONT = pic("shopping-bag-front", 512, 1000), GOODS = ["apple", "bread", "milk"], [APPLE, BREAD, MILK] = GOODS.map((n) => pic(n, 512, 1000));
const ANTENNA = path(rrect(-15, -350, 30, 350, 14), "ink") + `<g transform="translate(0 -372)">${ball(74, "coral", "coralS")}</g>`;
export const bag = one((s, r) => {
  const Z = 1.02, y = 1296, tip = 2.4 * wave(r, 1), p = (px: number, py: number) => on(px - 512, py - 1000, tip, Z, X, y), put = (key: string, html: string, px: number, py: number, deg = 0, size = 1) => { const [x, q] = p(px, py); s.put(key, html, x, q, tip + deg, Z * size); };
  put("left", ANTENNA, 200, 420, -20 + 5 * wave(r, 2, 0.5)); put("right", ANTENNA, 832, 400, 22 + 5 * wave(r, 2, 1.4));
  put("bag", BAG, 512, 1000);
  put("milk", MILK, 664, 640, 4 + wave(r, 1, 1), 0.42); put("bread", BREAD, 352, 556, -20 + wave(r, 1, 2), 0.4); put("apple", APPLE, 496, 560, 4 + 2 * wave(r, 1, 0.3), 0.34);
  put("front", BAGFRONT, 512, 1000);
}, ["shopping-bag", "shopping-bag-front", ...GOODS], 1320);

/* ---------- a paper that has no thing of its own yet: the newspaper ---------- */
const NEWS = pic("newspaper");
export const newspaper = one((s, r) => { s.put("news", NEWS, X, Y, 3.4 * wave(r, 0.9), 1.1); }, ["newspaper"]);
