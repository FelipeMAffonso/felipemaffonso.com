/* Whoever goes through a page with the keyboard sees what has the focus. A browser takes a thing that lies under a bar for visible, because its box lies in the
   window, and does not scroll to it: on the way up with Shift and Tab every second paper had stopped under the menu or under the row of filters. This measures the
   two bars where they stand now, so that no theme has to say their heights (scripts/themes/focus_hidden.py). A press of the mouse moves nothing. */
import { rowTop } from "../row-top";

const AIR = 10; // px between the bar and the thing

// The menu, the window of the themes and whatever else stands still while the page moves. A theme draws large things outside of main, and those move.
function stays(el: HTMLElement): boolean {
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true;
  return false;
}

export function keepInSight(): () => void {
  const row = () => document.querySelector<HTMLElement>(".pub-filter:not(.pub-filter-static)");
  const seen = (e: FocusEvent) => {
    const el = e.target;
    if (!(el instanceof HTMLElement) || stays(el) || !el.matches(":focus-visible") || row()?.contains(el)) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== el) return;
      const bar = row();
      const b = el.getBoundingClientRect();
      // the row counts for what comes after it; what stands before it goes by under the menu alone
      const under = bar && bar.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? rowTop(bar) + bar.offsetHeight : document.querySelector("nav")?.getBoundingClientRect().bottom ?? 0;
      const over = under + AIR - b.top;
      const below = Math.min(b.bottom + AIR - innerHeight, -over); // a thing that is higher than the room shows its beginning
      const by = over > 0 ? -over : below > 0 ? below : 0;
      if (by) scrollBy({ top: by, behavior: "instant" });
    });
  };
  document.addEventListener("focusin", seen);
  return () => document.removeEventListener("focusin", seen);
}
