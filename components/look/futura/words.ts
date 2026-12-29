/* The words that the letters of this theme are set from: titles, years and journals, read out of the site's own list of papers, so that a new
   paper is here at once. */
import { isValidElement, type ReactNode } from "react";
import { ITEMS } from "@/components/pub-filter/data";

const flat = (n: ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n)
    : Array.isArray(n) ? n.map(flat).join("")
    : isValidElement<{ children?: ReactNode }>(n) ? flat(n.props.children)
    : "";

export type Words = { id: string; title: string; year: string; venue: string };

/** A paper that is forthcoming has no year yet: "". */
export const PAPERS: Words[] = ITEMS.map(({ pub, year, venue }) => {
  const text = flat(pub.citation).replace(/\s+/g, " ").trim();
  const title = /["“](.+?)["”]/.exec(text)?.[1] ?? text;
  return { id: pub.id, title: title.replace(/[,.]$/, ""), year: year === "F" ? "" : String(year), venue };
});

export const paperOf = (id: string) => PAPERS.find((p) => p.id === id) ?? PAPERS[0];
