/* Day and night as a move, for the two themes of letters and of forms. The press on the button with the sun and the moon is taken first, both times of the day
   are laid over one another as two pictures (a view transition), and the theme says which form the bright one has at each moment. */
import { turn } from "../turn";

const TOGGLE = ".theme-toggle";

/** The forms of the bright picture (values of clip-path) from the night to the full day; for the night they run backwards. */
export type Light = (button: DOMRect) => { forms: string[]; ms: number };

/** `name` is the class that the root has while the move lasts; look.css of the theme switches the browser's own fade off for it. Returns the way to stop. */
export function watchDaylight(name: string, light: Light) {
  let passes = false, runs = false;
  const change = async (button: HTMLElement) => {
    runs = true;
    const root = document.documentElement, night = !root.classList.contains("dark"), { forms, ms } = light(button.getBoundingClientRect());
    root.classList.add(name);
    root.dataset.to = night ? "night" : "day";
    const going = turn(async () => {
      passes = true;
      button.click();
      passes = false;
      for (let i = 0; i < 20 && root.classList.contains("dark") !== night; i++) await new Promise((go) => setTimeout(go, 8));
      // the canvas has drawn itself in the other colors
      await new Promise((go) => setTimeout(go, 34));
    });
    let move: Animation | undefined;
    try {
      await going.ready;
      const pseudoElement = `::view-transition-${night ? "old" : "new"}(root)`, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      move = root.animate({ clipPath: night ? [...forms].reverse() : forms }, { duration: calm ? ms * 1.8 : ms, easing: "linear", fill: "both", pseudoElement });
      await going.finished;
    } catch { /* the browser gave the move up; the colors have changed all the same */ }
    move?.cancel(); // when the visitor left the tab in the middle, it would lie over the next change
    root.classList.remove(name);
    delete root.dataset.to;
    runs = false;
  };
  const click = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(TOGGLE);
    if (!el || passes || !document.startViewTransition) return;
    e.stopPropagation();
    e.preventDefault();
    if (!runs) void change(el);
  };
  addEventListener("click", click, true);
  return () => removeEventListener("click", click, true);
}
