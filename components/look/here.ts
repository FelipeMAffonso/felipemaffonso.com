/* The theme button says "I'm here" (Felipe, Dec 28, 2026: it glows in orange, and its icon changes into little icons of the themes. A drawn hand, a ring and a shake
   were there too, and he took them out the same day: "keep just the glowing thing and the transformations"). LookButton.tsx decides when. This file comes only then.

   The three shapes of the button's icon become the three shapes of each theme's badge, one theme after the other, and at the end the icon again. It lasts five
   seconds, makes no sound and takes no press away from anything. */
import type { LookId } from "@/lib/looks";

type P = [number, number];
type Shape = { at: P[]; fill: string };
type Badge = { ground: string; line?: [color: string, width: number]; inks?: boolean; shapes: [Shape, Shape, Shape] };

const N = 72; // points of every shape, so that each can become each
/** Any closed line as N points, equally far apart, clockwise from its highest point: then a change of form never turns the shape round. */
function even(line: P[]): P[] {
  const from = line.reduce((best, p, i) => (p[1] < line[best][1] - 0.01 ? i : best), 0);
  const ring = [...line.slice(from), ...line.slice(0, from), line[from]];
  const far = ring.slice(1).map((p, i) => Math.hypot(p[0] - ring[i][0], p[1] - ring[i][1])), all = far.reduce((a, b) => a + b, 0);
  const out: P[] = [];
  for (let k = 0, i = 0, gone = 0; k < N; k++) {
    const want = (all * k) / N;
    while (i < far.length - 1 && gone + far[i] < want) gone += far[i++];
    const s = far[i] ? (want - gone) / far[i] : 0;
    out.push([ring[i][0] + (ring[i + 1][0] - ring[i][0]) * s, ring[i][1] + (ring[i + 1][1] - ring[i][1]) * s]);
  }
  return out;
}
const turn = (line: P[], x: number, y: number, deg: number): P[] => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return line.map(([a, b]) => [x + (a - x) * c - (b - y) * s, y + (a - x) * s + (b - y) * c]);
};
const round = (x: number, y: number, rx: number, ry = rx, a = -90, b = 270): P[] =>
  Array.from({ length: 65 }, (_, i) => { const t = ((a + ((b - a) * i) / 64) * Math.PI) / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const box = (x: number, y: number, w: number, h: number, deg = 0): P[] => turn([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], x, y, deg);
/** A tube with round ends, standing. */
const tube = (x: number): P[] => [...round(x, 14, 6, 6, 180, 360), ...round(x, 34, 6, 6, 0, 180)];
/** An eye of the old cartoons: a black oval with a slice cut out. */
const pie = (x: number, y: number): P[] => [...round(x, y, 5, 8.4, -22, 282), [x, y]];
const star = (x: number, y: number, out: number, inn: number, n: number): P[] =>
  Array.from({ length: n * 2 }, (_, i) => { const t = (i / n) * Math.PI - Math.PI / 2, r = i % 2 ? inn : out * (i % 4 ? 0.9 : 1); return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const made = (ground: string, shapes: [P[], string][], more: Partial<Badge> = {}): Badge => ({ ground, shapes: shapes.map(([at, fill]) => ({ at: even(at), fill })) as Badge["shapes"], ...more });

/** 48 by 48, seen through a round window. A new theme gets its line here, with exactly three shapes. */
const BADGES: Record<Exclude<LookId, "site">, () => Badge> = {
  colorful: () => made("#f5efe8", [[round(17, 18, 9), "#ff7f63"], [box(29, 32, 16, 16), "#5b9bff"], [[[34, 9], [42, 22], [26, 22]], "#4ce3a0"]]),
  brutalism: () => made("#0b0b0a", [[box(18.5, 31, 13, 46), "#c9c6be"], [box(33, 41, 14, 34), "#7d7a73"], [box(18.5, 16.5, 5.4, 6.4), "#ff6a13"]]),
  bauhaus: () => made("#f0e9d8", [[round(29, 18, 10.5), "#cf2a1c"], [round(18, 29, 11, 11, 0, 180), "#1f4a9e"], [box(24, 24, 4.4, 60, 45), "#f2b51d"]]),
  futura: () => made("#e9eae4", [[round(22, 25, 13.5), "#1fc06a"], [round(22, 25, 5.4), "#e9eae4"], [box(33, 25, 7.4, 27), "#1fc06a"]]),
  grain: () => made("#1f4bff", [[round(24, 45, 25, 23), "#ea3a22"], [round(24, 54, 30, 20), "#4a0838"], [round(32, 14, 7.5), "#ffa24a"]]),
  cartoon: () => made("#c8452f", [[round(24, 24, 18, 14.5), "#fdf6e2"], [pie(17, 26), "#1c130d"], [pie(31, 26), "#1c130d"]], { line: ["#1c130d", 1.6] }),
  comic: () => made("#ffdb0d", [[star(24, 24, 22, 14, 11), "#ff3d80"], [[[20.6, 11], [27.4, 11], [25.8, 27], [22.2, 27]], "#0b0a11"], [round(24, 32.6, 3), "#0b0a11"]], { line: ["#0b0a11", 1.6] }),
  woodblock: () => made("#f1e7d3", [[round(24, 24, 19), "#1b2d49"], [round(24, 24, 15.6), "#f1e7d3"], [round(24, 24, 11), "#d23f28"]]),
  overprint: () => made("#fffdf6", [[turn(tube(15.4), 15.4, 24, -14), "#ff7ada"], [turn(tube(24), 24, 24, 8), "#1264e2"], [turn(tube(32.6), 32.6, 24, -6), "#ff8610"]], { inks: true }),
  neon: () => made("#2a0b52", [[round(24, 28, 14, 14, 180, 360), "#ff6a5e"], [box(24, 23.6, 34, 2), "#2a0b52"], [[[17, 30.4], [31, 30.4], [54, 52], [-6, 52]], "#22e4ff"]]),
};
const THEMED = Object.keys(BADGES) as (keyof typeof BADGES)[];
/** the button's own icon, in the same 48 by 48 */
const icon = (color: string, ground: string): Badge => made(ground, [[round(16.5, 16.5, 8.6), color], [box(32, 32, 16, 16), color], [[[34.4, 7], [41, 17.6], [27.8, 17.6]], color]]);

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(" ")})`; };
const soft = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** goes a little too far and comes back */
const spring = (t: number) => { const x = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };

const LASTS = 5, FIRST = 0.55, EACH = 0.6, SHOWN = 6;

/** Plays it over `button`. `turnOf` is any whole number: it says which six themes are shown. Gives back a function that ends it at once. */
export function here(button: HTMLElement, now: LookId, turnOf: number, done: () => void): () => void {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const themes = THEMED.filter((id) => id !== now), from = (turnOf * SHOWN) % themes.length;
  const night = document.documentElement.classList.contains("dark"), own = icon(night ? "#ffd9c2" : "#7a2f10", night ? "#3a1c0e" : "#ffe9dc");
  const row = [own, ...Array.from({ length: SHOWN }, (_, i) => BADGES[themes[(from + i) % themes.length]]()), own];

  const all = document.createElement("div");
  all.className = "look-here";
  all.setAttribute("aria-hidden", "true");
  all.innerHTML = `<style>
    .look-here { position: fixed; left: 0; top: 0; z-index: 950; width: 0; height: 0; pointer-events: none; }
    .look-here > * { position: absolute; left: 0; top: 0; }
    .look-here .glow { width: 150px; height: 150px; margin: -75px; border-radius: 50%; background: radial-gradient(circle, rgb(255 118 38 / 0.95) 20%, rgb(255 122 47 / 0.42) 38%, rgb(255 122 47 / 0) 70%); }
    .look-here .badge { width: 48px; height: 48px; margin: -24px; border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 3px #ff7a2f, 0 5px 14px rgb(90 30 0 / 0.35); isolation: isolate; }
    .look-here .badge svg { display: block; }
  </style>
  <div class="glow"></div>
  <div class="badge"><svg width="48" height="48" viewBox="0 0 48 48" stroke-linejoin="round"><rect width="48" height="48"/><path/><path/><path/></svg></div>`;
  const part = <T extends Element>(s: string) => all.querySelector<T & HTMLElement>(s)!;
  const glow = part(".glow"), badge = part(".badge"), ground = part<SVGRectElement>("rect"), paths = [...all.querySelectorAll(".badge path")] as SVGPathElement[];
  document.body.append(all);
  const pressed = button.style.transition;

  let raf = 0, t = 0, last = 0, over = false;
  const end = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    all.remove();
    button.style.opacity = "";
    button.style.transition = pressed;
    done();
  };
  const draw = (ms: number) => {
    // a tab that was away goes on where it was
    t += last ? Math.min(0.05, (ms - last) / 1000) : 0;
    last = ms;
    const r = button.getBoundingClientRect();
    if (t >= LASTS || !r.width) return end();
    all.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`;

    const come = calm ? soft(t / 0.5) : spring(t / 0.45), go = soft((t - (LASTS - 0.45)) / 0.45), there = come * (1 - go);
    // which two badges it is between
    const at = Math.min(row.length - 1.0001, Math.max(0, (t - FIRST) / EACH + 1)), i = t < FIRST ? 0 : Math.floor(at), k = t < FIRST ? 0 : at - i;
    const a = row[t < FIRST ? 0 : i - 1] ?? own, b = row[i], s = t < FIRST ? 1 : calm ? soft(k / 0.5) : spring(k / 0.45), c = Math.min(1, Math.max(0, s));
    ground.setAttribute("fill", mix(a.ground, b.ground, c));
    const line = (c < 0.5 ? a : b).line;
    paths.forEach((p, n) => {
      const x = a.shapes[n], y = b.shapes[n];
      p.setAttribute("d", `M${x.at.map((q, j) => `${(q[0] + (y.at[j][0] - q[0]) * s).toFixed(2)} ${(q[1] + (y.at[j][1] - q[1]) * s).toFixed(2)}`).join("L")}Z`);
      p.setAttribute("fill", mix(x.fill, y.fill, c));
      p.setAttribute("stroke", line?.[0] ?? "none");
      p.setAttribute("stroke-width", String(line?.[1] ?? 0));
      p.style.mixBlendMode = (c < 0.5 ? a : b).inks ? "multiply" : "";
    });

    badge.style.transform = `scale(${calm ? 1 : 0.34 + 0.66 * there})`;
    badge.style.opacity = String(calm ? there : Math.min(1, there * 2.2));
    glow.style.opacity = String(Math.max(0, there) * (0.78 + 0.22 * Math.sin(t * Math.PI * 2 * 1.1)));
    glow.style.transform = `scale(${0.5 + 0.5 * there})`;
    button.style.transition = "none";
    button.style.opacity = String(1 - Math.min(1, there * 2.2)); // its own icon has become the badge
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return end;
}
