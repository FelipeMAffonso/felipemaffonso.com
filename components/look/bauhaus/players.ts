/* The players and their places. A composition is a list of places in drawing order, the first at the back; a player that is not in the list
   stands aside. Places are shares of the square stage: x and y are the player's middle, w and h its size, r its turn in degrees (multiples of 45).
   Everything here is pure: a player's place is a function of where it was, where it goes and the second. */

export type Kind = "disc" | "half" | "quarter" | "triangle" | "board" | "arc" | "leaf";
/** White is a hole: it has the color of the floor. Black is cream by night. Dark stays dark by night and has a light edge then; light is light by day and by night. */
export type Ink = "red" | "blue" | "yellow" | "black" | "white" | "dark" | "light";
/** A player's name says what it is: its color, its form, and a number when there are more like it (rd, bb, bh2). */
export type Name = string;
const FORMS: Record<string, Kind> = { d: "disc", h: "half", q: "quarter", t: "triangle", b: "board", a: "arc", l: "leaf" }, INKS: Record<string, Ink> = { d: "dark", l: "light", r: "red", b: "blue", y: "yellow", k: "black", w: "white" };
export const cast = (who: Name): [Kind, Ink] => [FORMS[who[1]], INKS[who[0]]];
/** Each form in a square of 1 around its middle. A half ring is a seventh of its breadth thick at its feet; made flat it is the ring of a planet. */
export const PATHS: Record<Kind, string> = {
  board: "M-.5-.5H.5V.5H-.5Z", disc: "M-.5 0A.5 .5 0 0 1 .5 0A.5 .5 0 0 1-.5 0Z", half: "M-.5 .5A.5 1 0 0 1 .5 .5Z", quarter: "M-.5 .5V-.5A1 1 0 0 1 .5 .5Z", triangle: "M-.5 .5L0-.5L.5 .5Z",
  arc: "M-.5 .5A.5 1 0 0 1 .5 .5H.36A.36 .72 0 0 0-.36 .5Z", leaf: "M-.5 .5C-.5-.2-.2-.5 .5-.5C.5 .2 .2 .5-.5 .5Z",
};

/** `go` is the step that the player takes at rest and takes back; without it a disc steps on the diagonal, a board along itself, the others turn once. */
export type Place = { who: Name; x: number; y: number; w: number; h: number; r: number; go?: [number, number] };
export type Composition = Place[];

/* the blunt side of a half disc looks down at r = 0; the right angle of a quarter is at its lower left; a triangle points up */
export const place = (who: Name, x: number, y: number, w: number, h?: number, r = 0, go?: [number, number]): Place => {
  const kind = cast(who)[0];
  return { who, x, y, w, h: kind === "half" ? w / 2 : kind === "disc" || kind === "quarter" ? w : h ?? w, r, go };
};

const at = place;
export const HOME: Composition = [
  // his portrait: the disc, the yellow board and the blue half disc hold the photo
    at("kb", 0.11, 0.42, 0.1, 0.7), at("rb", 0.2, 0.85, 0.075, 0.46, 45), at("kq", 0.885, 0.655, 0.17, 0, 0), at("bb", 0.86, 0.79, 0.22, 0.05),
    at("rd", 0.5, 0.4, 0.6, 0, 0, [0, 0]), at("bh", 0.5, 0.85, 0.6, 0, 180, [0, 0]), at("yb", 0.777, 0.4, 0.13, 0.6, 0, [0.13, 0]),
    at("yt", 0.11, 0.905, 0.18, 0.15), at("rh", 0.9, 0.93, 0.18, 0, 0), at("kd", 0.24, 0.07, 0.07), at("yd", 0.935, 0.04, 0.075),
];

/* ---------- how they move ---------- */
/** Seconds for a way: as in the Space Dance, blue is slow, red is in the middle, yellow is fast. */
export const PACE: Record<Ink, number> = { yellow: 0.5, red: 0.8, black: 0.9, blue: 1.2, white: 0.8, dark: 0.9, light: 0.8 };
export type Spot = { x: number; y: number; w: number; h: number; r: number };

export const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c < 0.5 ? 8 * c ** 4 : 1 - (-2 * c + 2) ** 4 / 2; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** From a to b: first the turn on its own axis, then the way, on a diagonal until one side is reached, then straight on. */
export function way(a: Spot, b: Spot, k: number, kind: Kind): Spot {
  if (k >= 1) return b;
  const round = kind === "board" ? 180 : 360;
  const by = kind === "disc" ? 0 : ((((b.r - a.r) % round) + round * 1.5) % round) - round / 2;
  const turn = ease(k / 0.55), go = ease((k - 0.15) / 0.85);
  const dx = b.x - a.x, dy = b.y - a.y, m = Math.min(Math.abs(dx), Math.abs(dy)), rest = Math.max(Math.abs(dx), Math.abs(dy)) - m;
  const long = m * Math.SQRT2 + rest, done = go * long, d = Math.min(m, done / Math.SQRT2), s = Math.max(0, done - m * Math.SQRT2);
  const sideways = Math.abs(dx) > Math.abs(dy);
  return {
    x: a.x + Math.sign(dx) * (d + (sideways ? s : 0)), y: a.y + Math.sign(dy) * (d + (sideways ? 0 : s)),
    w: mix(a.w, b.w, go), h: mix(a.h, b.h, go), r: a.r + by * turn,
  };
}

const ROUND = 6; // beats until a player acts again
/** At rest: on each beat two players act, the others stand; blue never stands quite still. `t` counts beats since the composition stands. */
export function rest(p: Place, i: number, t: number): { dx: number; dy: number; dr: number } {
  const [kind, ink] = cast(p.who), since = t - (i % ROUND) - 1, n = Math.floor(since / ROUND);
  const e = since < 0 ? 0 : ease((since - n * ROUND) / PACE[ink]);
  const turns = !p.go && (kind === "half" || kind === "quarter" || kind === "triangle");
  if (turns) return { dx: 0, dy: 0, dr: since < 0 ? 0 : 90 * ((n % 4) + e) };
  const rad = (p.r * Math.PI) / 180, long = p.h >= p.w;
  const [gx, gy] = p.go ?? (kind === "disc" ? [0.035, -0.035] : long ? [-Math.sin(rad) * 0.04, Math.cos(rad) * 0.04] : [Math.cos(rad) * 0.04, Math.sin(rad) * 0.04]);
  const out = since < 0 ? 0 : n % 2 ? 1 - e : e;
  const sway = ink === "blue" && since > 0 ? 0.006 * Math.sin(since * 0.55) : 0;
  return { dx: gx * out + sway, dy: gy * out, dr: 0 };
}
