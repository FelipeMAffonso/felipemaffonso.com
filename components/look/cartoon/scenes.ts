import { pageOf, type Page } from "../types";
import { art, ready } from "./art";
import { castOf, wallOf } from "./rooms";

/** The painted scene of each page, from back to front. A page whose own scene is not painted yet stands in the scene of Home. */
const NAMES: Record<Page, string> = { home: "home", publications: "pubs", teaching: "teach", cv: "cv", contact: "contact" };
export const LAYERS = ["far", "mid", "near", "branch"] as const;

export const sceneOf = (page: Page) => {
  const own = art(`${NAMES[page]}-far`) ? NAMES[page] : "home";
  return LAYERS.map((layer) => ({ layer, name: `${own}-${layer}` })).filter((l) => art(l.name));
};

/** Fetches what the first screen of a page shows, in the light or the dark that is on, and nothing more: the scene, who stands in it, and on Home the
    portrait in its frame. The look before this one stays until it is done; between two pages it is fetched while the circle closes. */
export function warm(page: Page) {
  const dark = document.documentElement.classList.contains("dark");
  const wall = wallOf(page), own = page === "home" || (page === "publications" && art("pubs-far"));
  const scene = (own || !wall ? sceneOf(page) : [wall]).map(({ name }) => (dark && art(name)?.night ? `${name}-night` : name));
  const people = page === "home" ? ["frame", "portrait-rest"] : castOf(page).slice(0, 2).map((a) => a.moves.rest);
  return Promise.all([...scene, ...people].map(ready));
}

/** Whoever rests on the link to a page will go there: its first screen is fetched. */
export function watchLinks() {
  let wait = 0;
  const rest = (e: Event) => {
    clearTimeout(wait);
    const to = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("nav a[href^='/'], header a[href^='/']");
    if (to) wait = window.setTimeout(() => void warm(pageOf(to.getAttribute("href"))), 60);
  };
  document.addEventListener("pointerover", rest, { passive: true });
  document.addEventListener("focusin", rest);
  return () => { clearTimeout(wait); document.removeEventListener("pointerover", rest); document.removeEventListener("focusin", rest); };
}
