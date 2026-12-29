/* The Spears building, laid from the same tubes as the letters: two towers of brick, each with a half round window over four columns, and between them the
   curved wing with its columns, its roof and the small windows in it. The windows are short tubes with bitten ends; at night they are lit. */
import { bend, chance, clamp, tube, type Ink, type Tube } from "./letters";
import type { Push } from "./press";

type Look = { time: number; night: boolean; push: Push; hand: { x: number; y: number } | null; page?: boolean };

/** The building in a box; it stands as high as the box, so it can be stretched like a word. */
export function spears(out: Tube[], X: number, Y: number, W: number, H: number, { time, night, push, hand, page }: Look) {
  const over = hand && hand.x > X && hand.x < X + W && hand.y > Y && hand.y < Y + H ? (hand.x - X) / W : null, idle = 0.5 + 0.42 * Math.sin(time * 0.33);
  // where the hand is, the building swells and the rest makes room
  const c = over ?? idle, much = over === null ? 0.05 : 0.13;
  const x = (u: number) => X + W * clamp(u + much * Math.sin(clamp((u - c) * 3.4, -Math.PI, Math.PI)) * (u * (1 - u) * 4), -0.02, 1.02), y = (v: number) => Y + H * v;
  const put = (key: string, ink: Ink, u: number, v: number, U: number, V: number, broad: number, o: Parameters<typeof tube>[7] = {}) => { const j = (chance(out.length, 5) - 0.5) * 0.006 + Math.sin(time * 0.6 + out.length) * 0.0012; out.push(tube(`spears/${key}`, ink, x(u + j), y(v), x(U - j), y(V), broad * W, { page, ...o })); };
  /* a window is lit when its own hour has come; a press switches the windows around it */
  const windowInk = (u: number, v: number, n: number): Ink => {
    const age = time - push.at - Math.hypot(push.x - x(u), push.y - y(v)) / 900, turned = age > 0 && age < 2.4, lit = night ? Math.sin(time * 0.24 + n * 2.4) > -0.72 : Math.sin(time * 0.3 + n * 1.9) > 0.8;
    return lit !== turned ? "Y" : night ? "V" : "B";
  };
  // brick is red, stone is pink, the roof is violet, and glass is blue until it is lit
  let n = 0;
  const arc = (key: string, ink: Ink, f: (q: number) => number, by: number, broad: number) => out.push(bend(`spears/${key}`, ink, [x(0.27), y(f(0.29) + by)], [[x(0.35), y(f(0.35) + by), x(0.43), y(f(0.5) + by), x(0.5), y(f(0.5) + by)], [x(0.57), y(f(0.5) + by), x(0.65), y(f(0.65) + by), x(0.73), y(f(0.71) + by)]], broad * W, broad * W, { page }));
  /* the wing goes back in the middle: there it is lower at the top and higher at the foot */
  const deep = (q: number) => Math.cos(((q - 0.5) / 0.21) * (Math.PI / 2)), roof = (q: number) => 0.36 + 0.13 * deep(q), foot = (q: number) => 0.965 - 0.04 * deep(q);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const q = 0.312 + (i + 0.5) * 0.0627, a = roof(q) + 0.06, b = foot(q) - 0.01, half = (b - a) / 2; put(`w${i}${j}`, windowInk(q, a, n++), q, a + j * half, q, a + (j + 0.9) * half, 0.046, { ca: -0.3, cb: -0.3 }); }
  for (let i = 0; i < 7; i++) { const q = 0.312 + i * 0.0627; put(`c${i}`, "P", q, roof(q), q, foot(q) + 0.012, 0.024); }
  arc("roof", "V", roof, -0.055, 0.1);
  arc("eave", "O", roof, 0.022, 0.036);
  for (let i = 0; i < 5; i++) { const q = 0.36 + i * 0.07; put(`d${i}`, windowInk(q, 0.4, n++), q, roof(q) - 0.092, q, roof(q) - 0.032, 0.034, { ca: 0.5, cb: 0 }); }
  for (const side of [0, 1]) {
    const u = (q: number) => (side ? 1 - q : q), k = side ? "r" : "l";
    // the panes, the half round window over them, the brick around both, the stone, the cornice
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const q = 0.096 + i * 0.054, a = 0.425 + j * 0.138; put(`${k}w${i}${j}`, windowInk(u(q), a, n++), u(q), a, u(q), a + 0.122, 0.047, { ca: -0.3, cb: -0.3 }); }
    put(`${k}sun`, windowInk(u(0.15), 0.36, n++), u(0.15), 0.29, u(0.15), 0.4, 0.12, { ca: 0.95, cb: 0 });
    put(`${k}p0`, "R", u(0.03), 0.07, u(0.024), 0.985, 0.07, { set: `spears/${k}b`, ca: 0 });
    put(`${k}p1`, "R", u(0.27), 0.07, u(0.276), 0.985, 0.07, { set: `spears/${k}b`, ca: 0 });
    put(`${k}head`, "R", u(0.03), 0.165, u(0.27), 0.165, (0.19 * H) / W, { set: `spears/${k}b`, ca: 0, cb: 0 });
    out.push(bend(`spears/${k}arch`, "P", [x(u(0.066)), y(0.415)], [[x(u(0.066)), y(0.29), x(u(0.1)), y(0.235), x(u(0.15)), y(0.235)], [x(u(0.2)), y(0.235), x(u(0.234)), y(0.29), x(u(0.234)), y(0.415)]], W * 0.036, H * 0.042, { page }));
    for (let i = 0; i < 4; i++) { const q = 0.069 + i * 0.054; put(`${k}c${i}`, "P", u(q), 0.405, u(q), 0.985, 0.022); }
    put(`${k}cornice`, "O", u(-0.018), 0.045, u(0.318), 0.055, 0.056);
  }
  put("ground", "G", -0.03, 0.998, 1.03, 0.992, 0.04);
}
