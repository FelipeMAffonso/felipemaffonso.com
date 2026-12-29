/* DAY AND NIGHT. A press on the site's own button first takes a picture of the page as it is; then the button does what it always does, and the
   night opens as a flower out of it. The day comes back the other way: the flower of night gets small and goes into the button. */
import { turn } from "../turn";
let passing = false;

export function dayAndNight() {
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const press = (e: MouseEvent) => {
    const button = (e.target as Element | null)?.closest?.<HTMLElement>(".theme-toggle");
    if (!button || passing || calm.matches || !document.startViewTransition || html.classList.contains("look-changing")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, to = html.classList.contains("dark") ? "pl-dawn" : "pl-dusk";
    html.style.setProperty("--pl-x", `${x}px`);
    html.style.setProperty("--pl-y", `${y}px`);
    html.style.setProperty("--pl-d", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2.65}px`); // between two petals the flower is 0.77 of its half width
    html.classList.add(to);
    const change = () => new Promise<void>((done) => {
      const was = html.classList.contains("dark"), watch = new MutationObserver(() => { if (html.classList.contains("dark") !== was) end(); });
      const end = () => { watch.disconnect(); done(); };
      watch.observe(html, { attributes: true, attributeFilter: ["class"] });
      setTimeout(end, 250);
      passing = true;
      button.click();
      passing = false;
    });
    turn(change).finished.finally(() => html.classList.remove(to));
  };
  addEventListener("click", press, true);
  return () => { removeEventListener("click", press, true); html.classList.remove("pl-dawn", "pl-dusk"); };
}
