/* DAY AND NIGHT. The night is printed over the day in the same carved lines that run around everything in this theme. They come out of the button that was
   pressed: thin lines run ahead, a red one follows, and behind it the whole sheet is night. The day comes back the other way: the night is drawn into the
   button, line after line. Both are one path, a curve inside a curve, which grows (clip-path on the picture of the new page, or of the old one). */
import { turn } from "../turn";

const POINTS = 26, STEPS = 12, LONG = 950;
/** The lines that run ahead of the edge: where each begins and ends, in pixels of a window that is 900 high. The first gap is the red line's place. */
const AHEAD = [[18, 40], [62, 78], [104, 116], [146, 154], [190, 195]];

type Path = (radius: number, gap: number, turn: number) => string;

/** The hand that cuts is never exact: how far the curve is from the button in this direction, as a share of its radius. */
const hand = (a: number, turn: number) => 1 + 0.05 * Math.sin(3 * a + turn) + 0.032 * Math.sin(5 * a - turn * 1.7 + 1) + 0.016 * Math.sin(9 * a + turn * 2.3 + 2);
/** A closed curve around the button. */
function curve(x: number, y: number, radius: number, turn: number) {
  const at = Array.from({ length: POINTS }, (_, i) => {
    const a = (i / POINTS) * Math.PI * 2, k = Math.max(0.01, radius) * hand(a, turn);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k];
  });
  const p = (i: number) => at[(i + POINTS) % POINTS], n = (v: number) => v.toFixed(1);
  return `M${n(at[0][0])} ${n(at[0][1])}${at.map((_, i) => {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (d[0] - b[0]) / 6)} ${n(c[1] - (d[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }).join("")}Z`;
}

const pathOf = (all: string[]) => `path(evenodd, "${all.join("")}")`;
/** soft at both ends, and never slow in between */
const soft = (p: number) => 0.45 * p + 0.55 * p * p * (3 - 2 * p);
const turnAt = (p: number) => 0.6 + p * 1.5;

/** All pictures of the way from the button to the last corner. */
function way(path: Path, far: number, high: number) {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const p = i / STEPS;
    return { clipPath: path(soft(p) * far, Math.min(1, p * 3.2) * Math.max(0.6, Math.min(1.6, high / 900)), turnAt(p)), offset: p };
  });
}

/** The curve that has just passed the last corner of the window. */
const farthest = (x: number, y: number) => Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]].map(([a, b]) => Math.hypot(a - x, b - y) / hand(Math.atan2(b - y, a - x), turnAt(1)))) * 1.02 + 4;

let plate: HTMLElement | null = null;
const noPlate = () => { plate?.remove(); plate = null; };
/** The red line is a sheet of its own, so that the browser can move it over both pages. */
const newPlate = () => {
  noPlate();
  plate = document.body.appendChild(document.createElement("div"));
  plate.className = "wb-plate";
  plate.setAttribute("aria-hidden", "true");
  plate.dataset.lookPlate = "";
};

/** The lines run from (x, y) to the last corner; `back`: the old page is drawn into the button instead. */
function carve(x: number, y: number, back = false) {
  const far = farthest(x, y), html = document.documentElement;
  const sheet = way((radius, gap, turn) => pathOf([curve(x, y, radius, turn), ...AHEAD.flat().map((a) => curve(x, y, radius + a * gap, turn))]), far, innerHeight);
  const line = way((radius, gap, turn) => pathOf([curve(x, y, radius, turn), curve(x, y, radius + AHEAD[0][0] * gap, turn)]), far, innerHeight);
  const time: KeyframeAnimationOptions = { duration: LONG, fill: "both", direction: back ? "reverse" : "normal" };
  return [html.animate(sheet, { ...time, pseudoElement: `::view-transition-${back ? "old" : "new"}(root)` }), html.animate(line, { ...time, pseudoElement: "::view-transition-new(wb-plate)" })];
}

/** The theme comes over the one before it in the same lines. */
export function opens(x: number, y: number) {
  newPlate();
  return () => carve(x, y);
}

let passing = false;

/** `before`: what the other light needs, such as the building at night on Contact. */
export function dayAndNight(before: (night: boolean) => Promise<unknown>) {
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const buttonOf = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>(".theme-toggle");
  const near = (e: Event) => { if (buttonOf(e)) void before(!html.classList.contains("dark")).catch(() => {}); };
  const press = (e: MouseEvent) => {
    const button = buttonOf(e);
    if (!button || passing || calm.matches || !document.startViewTransition || html.classList.contains("look-changing")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const night = !html.classList.contains("dark"), r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const to = night ? "wb-dusk" : "wb-dawn";
    html.classList.add(to);
    const change = async () => {
      await Promise.race([before(night).catch(() => {}), new Promise((go) => setTimeout(go, 350))]);
      await new Promise<void>((done) => {
        const watch = new MutationObserver(() => { if (html.classList.contains("dark") === night) end(); });
        const end = () => { watch.disconnect(); done(); };
        watch.observe(html, { attributes: true, attributeFilter: ["class"] });
        setTimeout(end, 250);
        passing = true;
        button.click();
        passing = false;
      });
      newPlate();
    };
    let lines: Animation[] = [];
    const going = turn(change), clean = () => { lines.forEach((a) => a.cancel()); html.classList.remove(to); noPlate(); };
    going.ready.then(() => { lines = carve(x, y, !night); }).catch(() => {});
    going.finished.then(clean, clean);
  };
  addEventListener("click", press, true);
  addEventListener("pointerover", near, { passive: true });
  addEventListener("focusin", near);
  return () => {
    removeEventListener("click", press, true);
    removeEventListener("pointerover", near);
    removeEventListener("focusin", near);
    html.classList.remove("wb-dusk", "wb-dawn");
    noPlate();
  };
}
