/* DAY AND NIGHT. A press on the site's own button first takes a picture of the page as it is; then the button does what it always does, and the night comes
   out of it as a circle whose edge is loose sand. The day comes back the same way out of the same place. */
import { turn } from "../turn";
let passing = false;

export function dayAndNight() {
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const press = (e: MouseEvent) => {
    const button = (e.target as Element | null)?.closest?.<HTMLElement>(".theme-toggle");
    if (!button || passing || calm.matches || !document.startViewTransition || html.classList.contains("look-changing")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, to = html.classList.contains("dark") ? "g-dawn" : "g-dusk";
    html.style.setProperty("--look-x", `${x}px`);
    html.style.setProperty("--look-y", `${y}px`);
    html.style.setProperty("--look-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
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
  return () => { removeEventListener("click", press, true); html.classList.remove("g-dawn", "g-dusk"); };
}
