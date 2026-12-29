/* Day and night. The daylight lives in the round button with the sun and the moon: for the night it is drawn back into the button as a turning star of
   rays, like those on the painted stages, and the night is what lies behind it; for the day it bursts out of the button over the whole picture. */
import { turn } from "../turn";

const TOGGLE = ".theme-toggle", RAYS = 22;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let passes = false, runs = false, here = 0, going: ViewTransition | null = null;

/** The pictures of the other time of day that this page needs, unpacked, so that the change never uncovers an empty scene. */
function warm() {
  const to = document.documentElement.classList.contains("dark") ? "--day" : "--night";
  const urls = new Set([...document.querySelectorAll<HTMLElement>(".look-ground [style*='--night'], .ct-stage")].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
    .map((el) => /url\("?([^")]+)/.exec(el.style.getPropertyValue(to))?.[1]).filter((u): u is string => !!u));
  return Promise.all([...urls].map((u) => { const img = new Image(); img.src = u; return img.decode().catch(() => {}); }));
}

/** The star of light: its points go from the middle (x, y) out to r, and turn. */
const star = (x: number, y: number, r: number, angle: number) =>
  `polygon(${Array.from({ length: RAYS * 2 }, (_, i) => { const a = (i / RAYS) * Math.PI + angle, far = i % 2 ? r * 0.74 : r; return `${(x + Math.cos(a) * far).toFixed(1)}px ${(y + Math.sin(a) * far).toFixed(1)}px`; }).join(", ")})`;

async function change(button: HTMLElement) {
  runs = true;
  const mine = here, root = document.documentElement, r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, night = !root.classList.contains("dark");
  await Promise.race([warm(), new Promise((go) => setTimeout(go, 600))]);
  const press = async () => {
    passes = true;
    try { button.click(); } finally { passes = false; }
    for (let i = 0; i < 20 && root.classList.contains("dark") !== night; i++) await new Promise((go) => setTimeout(go, 8));
  };
  // the look was left while the pictures came: the day still changes, and nothing is played over the other look
  if (mine !== here) { runs = false; return press(); }
  root.classList.add("ct-daylight");
  root.dataset.ctTo = night ? "night" : "day";
  let move: Animation | undefined;
  try {
    going = turn(press);
    await going.ready;
    // the bright picture has the star's shape: the old one on its way to the night, the new one on its way to the day
    const pseudoElement = `::view-transition-${night ? "old" : "new"}(root)`;
    if (calm()) move = root.animate({ opacity: night ? [1, 0] : [0, 1] }, { duration: 700, easing: "ease-in-out", fill: "both", pseudoElement });
    else {
      const all = (Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 30) / 0.7, frames = Array.from({ length: 25 }, (_, i) => star(x, y, all * (i / 24) ** 1.9, (i / 24) * 0.8));
      move = root.animate({ clipPath: night ? frames.reverse() : frames }, { duration: 1050, easing: night ? "cubic-bezier(.35, 0, .5, 1)" : "cubic-bezier(.4, 0, .6, 1)", fill: "both", pseudoElement });
    }
    await going.finished;
  } catch { if (!going) await press(); /* else the browser gave only the move up, and the colors have changed */ }
  move?.cancel(); // when the visitor left the tab in the middle, it would lie over the next change
  root.classList.remove("ct-daylight");
  delete root.dataset.ctTo;
  going = null;
  runs = false;
}

/** Listens before the button does. Returns the way to stop. */
export function watchDaylight() {
  const button = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>(TOGGLE);
  const near = (e: Event) => { if (button(e)) void warm(); };
  const click = (e: Event) => {
    const el = button(e);
    if (!el || passes || !document.startViewTransition) return;
    e.stopPropagation();
    e.preventDefault();
    if (!runs) void change(el);
  };
  addEventListener("pointerover", near, { passive: true });
  addEventListener("focusin", near);
  addEventListener("click", click, true);
  return () => { here++; going?.skipTransition(); removeEventListener("pointerover", near); removeEventListener("focusin", near); removeEventListener("click", click, true); };
}
