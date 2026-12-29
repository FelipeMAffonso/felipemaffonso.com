import type { Page } from "../types";
import { setHole } from "./film";
import { warm } from "./scenes";

/* The black circle between two pages. It closes on a face, and opens from a face on the next page. It is quick: the next title can be read 0.4 s after the
   click (Felipe, Dec 27, 2026: "sometimes the motion is slow"). film.ts draws it. */

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let pressed: { x: number; y: number } | null = null;
let rescue = 0, turn = 0, soon = 0;

export const rememberPress = (e: PointerEvent) => { pressed = { x: e.clientX, y: e.clientY }; };

/** Where the circle closes: on his face when it is in view, else on what was pressed, else in the middle. */
function centre() {
  const face = document.querySelector("[data-ct-face]")?.getBoundingClientRect();
  if (face && face.width) {
    const x = face.left + face.width / 2, y = face.top + face.height / 2;
    if (x > 0 && x < innerWidth && y > 40 && y < innerHeight - 20) return { x, y, r: Math.max(46, face.width * 0.62) };
  }
  return { ...(pressed ?? { x: innerWidth / 2, y: innerHeight / 2 }), r: 60 };
}
const whole = (x: number, y: number) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.03 + 20;
const ease = (t: number) => t * t * (3 - 2 * t);
const between = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/** Runs step(0..1) with the screen and says whether it came to its end: a newer run ends an older one. A window in the background gets no pictures, so the clock ends it too. */
function run(ms: number, step: (t: number) => void) {
  const mine = ++turn, start = performance.now();
  return new Promise<boolean>((done) => {
    let raf = 0;
    // it ends once, by the clock or by the screen, and then neither of the two may draw again
    const end = () => { clearTimeout(late); cancelAnimationFrame(raf); if (mine === turn) step(1); done(mine === turn); };
    const late = setTimeout(end, ms + 120);
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      if (mine !== turn || t >= 1) return end();
      step(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}

/** The circle closes on a point of the window and leaves it dark. */
export async function shut(x: number, y: number, r = 60, ms = 170) {
  const all = whole(x, y);
  if (calm()) await run(200, (t) => setHole({ x, y, r: t < 1 ? 1e5 : 0, dim: ease(t) }));
  else await run(ms, (t) => setHole({ x, y, dim: 0, r: t < 0.72 ? all + (r - all) * ease(between(t, 0, 0.72)) ** 0.8 : r * (1 - between(t, 0.8, 1)) }));
}

/** The circle opens from a point of the window. */
export async function uncover(x: number, y: number, ms = 260) {
  const all = whole(x, y);
  const show = await (calm()
    ? run(200, (t) => setHole({ x, y, r: 1e5, dim: 1 - ease(t) }))
    : run(ms, (t) => setHole({ x, y, r: all * (1 - (1 - t) ** 2.2), dim: 0 })));
  if (show) setHole(null);
}

export async function leave(_from: Page, to: Page) {
  void warm(to);
  const { x, y, r } = centre();
  // a page that never comes must not leave the visitor in the dark
  clearTimeout(rescue);
  rescue = window.setTimeout(open, 4000);
  await shut(x, y, r);
}

function open() {
  clearTimeout(rescue);
  cancelAnimationFrame(soon);
  const { x, y } = centre();
  void uncover(x, y);
}

export function arrive() {
  cancelAnimationFrame(soon);
  soon = requestAnimationFrame(open);
}

/** The look is left: nothing of the circle goes on. */
export function stopCircle() {
  clearTimeout(rescue);
  cancelAnimationFrame(soon);
  turn++;
  setHole(null);
}
