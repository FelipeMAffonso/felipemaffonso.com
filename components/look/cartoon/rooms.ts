import type { Page } from "../types";
import { art } from "./art";
import { movesOf, type Moves } from "./Character";
import ROOMS from "./rooms.json";

/* The room of each inner page and who is in it (rooms.json). On a computer the words stand in a column at the left and the room's people at the right; on a
   phone they stand in a row under the title. Who is not painted yet is left out. He does something else on every page and looks at the one he is with
   (Felipe, Dec 27, 2026: "you need to make me look to the character", "each page needs a different idle animation from me"). */

/** Where the feet are (from the left and from the lower edge) and how tall the strip is, in units of the field. */
export type Place = [x: number, y: number, tall: number];
export type Actor = { key: string; moves: Moves; big: Place; small?: Place; main?: boolean; from?: number; turned: boolean; looks?: string };
type Row = { key: string; rest?: string; needs?: string; main?: boolean; looks?: "left" | "right"; big: number[]; small?: number[] };

/** Is this movement painted to look the other way? Then he is mirrored. */
export const turned = (name: string, looks?: string) => { const f = art(name)?.faces; return !!looks && !!f && f !== "us" && f !== looks; };

/** apart: the two who share one thing (a telephone and its receiver) are not using it now, so each does what he does alone. */
export const castOf = (page: Page, apart = false): Actor[] => {
  if (page === "home") return [];
  return (ROOMS[page] as Row[]).flatMap((r): Actor[] => {
    // until his own movement on this page is painted he rests, and then he can also greet
    const own = r.rest && art(r.rest) && (!r.needs || (!apart && art(r.needs)));
    const moves: Moves = own || !(r.main || r.key === "he") ? { rest: r.rest!, greet: "", blink: "" } : r.main ? movesOf(r.key) : { rest: "prof-rest", greet: "prof-greet", blink: "" };
    return art(moves.rest) ? [{ key: r.key, moves, main: r.main, from: r.key === "he" && !art(moves.rest)!.order ? 6 : 0, turned: turned(moves.rest, r.looks), looks: r.looks, big: r.big as Place, small: r.small as Place | undefined }] : [];
  });
};

/** The wall and the wooden floor behind each page, in the page's own color. */
const WALLS: Record<Exclude<Page, "home">, string> = {
  publications: "stage-plum",
  teaching: "stage-olive",
  cv: "stage-blue",
  contact: "stage-mustard",
};
export const wallOf = (page: Page) => (page === "home" ? null : { name: WALLS[page], own: false });
