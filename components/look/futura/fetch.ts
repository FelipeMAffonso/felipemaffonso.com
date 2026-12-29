/* What a page of the theme needs beside its code, each fetched once and only when it is needed. */
import type { Page } from "../types";

let face: HTMLImageElement | null = null;
/** His portrait, on Home. */
export function fetchFace(): HTMLImageElement {
  if (!face || (face.complete && !face.naturalWidth)) { face = new Image(); face.src = "/looks/futura/portrait.webp"; }
  return face;
}

export type Said = { all: string[]; brief: string[] };
/** The students' own words, whole, as they stand on Teaching; `brief` are the short ones for the large rows. */
export const fetchSaid = (): Promise<Said> =>
  import("@/lib/student-feedback-data").then(({ feedbackData }) => {
    const all = feedbackData.filter((f) => f.tier === 1 && !f.text.includes("[...]")).map((f) => f.text);
    return { all, brief: all.filter((x) => x.length < 125) };
  });

/** The first screen of a page. The letters themselves come with the sheet (lib/looks.ts). */
export const ready = (page: Page): Promise<unknown> => (page === "home" ? fetchFace().decode() : page === "teaching" ? fetchSaid() : Promise.resolve());
