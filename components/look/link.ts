/* A link to one paper (/publications/#pub-...) that is opened in a theme. The browser goes to the paper while the theme's letters, boxes and pictures still change
   the height of the page, so it stopped up to 250 px beside it (Dec 28, 2026; scripts/themes/link_place.py). Here the paper is put to its place in every picture,
   until the theme has been on for a moment and the page stands still, or until the reader moves the page. A page that is loaded again goes to the paper too, as the
   Original does; one that the reader comes back to stays where it was left. */

/** What somebody does who wants to move the page. */
export const HANDS = ["wheel", "touchstart", "pointerdown", "keydown"];
const STILL = 40; // pictures without a change after the theme is on
const LONGEST = 5000; // ms

export function holdLink(): () => void {
  const way = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!location.hash || way?.type === "back_forward") return () => {};
  let name = "";
  try { name = decodeURIComponent(location.hash.slice(1)); } catch { return () => {}; } // an address that somebody has cut in the middle
  const html = document.documentElement, end = performance.now() + LONGEST;
  let asked = 0, still = 0, tall = 0;
  const free = () => {
    cancelAnimationFrame(asked);
    HANDS.forEach((k) => removeEventListener(k, free));
  };
  const hold = () => {
    const goal = document.getElementById(name), at = scrollY;
    if (goal && Math.abs(goal.getBoundingClientRect().top - (parseFloat(getComputedStyle(goal).scrollMarginTop) || 0)) > 1) goal.scrollIntoView({ block: "start", behavior: "instant" });
    still = goal && scrollY === at && html.scrollHeight === tall && !html.classList.contains("look-wait") ? still + 1 : 0;
    tall = html.scrollHeight;
    if (still > STILL || performance.now() > end) free();
    else asked = requestAnimationFrame(hold);
  };
  HANDS.forEach((k) => addEventListener(k, free, { passive: true }));
  hold();
  return free;
}
