import type { ComponentType } from "react";

export type Page = "home" | "publications" | "teaching" | "cv" | "contact";

/** What a look can draw beside the site's own words. Every part is optional; what is missing is the site's own part, dressed by the look's
    sheet. A look never writes words of its own: text comes from the pages and from lib/. */
export type LookModule = {
  /** Can this browser show the look at all? Asked once, when the look is fetched. When it says no, the look before stays and the choice is forgotten. */
  works?: () => Promise<boolean>;
  /** Fetches what the first screen of this page shows, and nothing more, in the light or dark form that is on. The look before it stays on the screen
      until this is done, 2.5 s at the latest; a page that is opened directly waits half a second for it at the latest (LookProvider.tsx, OPENED). What stands further down, on another page or in a closed paper is fetched when it is needed. */
  ready?: (page: Page) => Promise<unknown>;
  /** The look comes over the one before it, out of the button at (x, y). It is called when the new page stands and before the first picture of the change, and
      what it returns begins with the movement. A sheet that it lays over the page has the attribute `data-look-plate` and is taken away at the end, also when
      the browser drops the movement. Without it the look's own sheet says how it comes (`.look-changing`). */
  opens?: (x: number, y: number) => () => Animation[];
  /** Behind everything, over the whole window. It stays mounted while the pages change, so a thing in it can travel from page to page. */
  Ground?: ComponentType<{ page: Page }>;
  /** Over everything, for film grain or a closing curtain. It takes no clicks. */
  Over?: ComponentType<{ page: Page }>;
  /** Home, under the bio. */
  Home?: ComponentType;
  /** Beside the title of an inner page. `page` is the title as the page writes it. */
  Banner?: ComponentType<{ page?: string }>;
  Footer?: ComponentType;
  /** In the place of his photo on Home. */
  Portrait?: ComponentType;
  /** The picture of one paper, first thing in its row. `id` as in lib/publications.tsx. */
  Paper?: ComponentType<{ id: string; open: boolean }>;
  /** Runs before the next page comes; the page changes when it is done, and after 900 ms at the latest. */
  leave?: (from: Page, to: Page) => Promise<void>;
  /** Runs when a page is there. It may be another one than `leave` was told: the newest press wins, and so does the browser's way back. */
  arrive?: (from: Page, to: Page) => void;
  /** Runs when `leave` has begun and the visitor stays after all: what it took away comes back. Without it, `arrive` runs. */
  stay?: (page: Page) => void;
};

export const pageOf = (path: string | null | undefined): Page => {
  const first = (path ?? "/").split("/")[1];
  return first === "publications" || first === "teaching" || first === "cv" || first === "contact" ? first : "home";
};
