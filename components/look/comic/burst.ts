/* THE THEME ARRIVES: a burst. A star with uneven teeth shoots out of the button that was pressed, with a yellow edge between two black lines, and in it stands
   the new page. The edge is two sheets (black, and yellow on it) that the browser cuts to rings; the page itself is cut to the star. */

const TEETH = 17, STEPS = 12, LONG = 860;
/** How long each tooth is and how deep the cut beside it goes: a knife never makes two alike. */
const uneven = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const OUT = Array.from({ length: TEETH }, (_, i) => 1.06 + 0.3 * uneven(i, 1)), IN = Array.from({ length: TEETH }, (_, i) => 0.76 + 0.12 * uneven(i, 2));

function star(x: number, y: number, radius: number, turn: number) {
  const at = Array.from({ length: TEETH * 2 }, (_, i) => {
    const a = (i / (TEETH * 2)) * Math.PI * 2 + turn, r = Math.max(0.01, radius) * (i % 2 ? IN[(i - 1) / 2] : OUT[i / 2]);
    return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${at.join("L")}Z`;
}

export function opens(x: number, y: number) {
  for (const name of ["cm-burst-ink", "cm-burst-edge"]) {
    const e = document.body.appendChild(document.createElement("div"));
    e.className = `cm-burst ${name}`;
    e.setAttribute("aria-hidden", "true");
    e.dataset.lookPlate = "";
  }
  return () => {
    const far = Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]].map(([a, b]) => Math.hypot(a - x, b - y))) / 0.74 + 8;
    const line = Math.max(5, Math.min(9, innerWidth / 190)), edge = line * 5.5;
    /** the star, or the ring from `a` to `b` pixels outside of it */
    const way = (a?: number, b?: number) => Array.from({ length: STEPS + 1 }, (_, i) => {
      const p = i / STEPS, r = far * (1 - (1 - p) ** 1.25), turn = -0.5 + 0.42 * p, wide = Math.min(1, p * 5); // it shoots out and turns a little as it goes
      return { offset: p, clipPath: `path(evenodd, "${star(x, y, r + (a ?? 0) * wide, turn)}${b === undefined ? "" : star(x, y, r + b * wide, turn)}")` };
    });
    const go = (of: string, cut: Keyframe[]) => document.documentElement.animate(cut, { duration: LONG, fill: "both", pseudoElement: `::view-transition-new(${of})` });
    return [go("cm-burst-ink", way(0, edge)), go("cm-burst-edge", way(line, edge - line * 1.4)), go("root", way())];
  };
}
