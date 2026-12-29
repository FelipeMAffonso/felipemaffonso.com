/* DAY AND NIGHT. A press on the site's own button first takes a picture of the page as it is; then the button does what it always does, and the night is
   printed over the page in three broad bands that roll in from the left. The day rolls in from the right (look.css, op-night and op-day). */
import { turn } from "../turn";
let passing = false;

export function dayAndNight() {
  const html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const press = (e: MouseEvent) => {
    const button = (e.target as Element | null)?.closest?.<HTMLElement>(".theme-toggle");
    if (!button || passing || calm.matches || !document.startViewTransition || html.classList.contains("look-changing")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const to = html.classList.contains("dark") ? "op-dawn" : "op-dusk";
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
  return () => { removeEventListener("click", press, true); html.classList.remove("op-dawn", "op-dusk"); };
}
