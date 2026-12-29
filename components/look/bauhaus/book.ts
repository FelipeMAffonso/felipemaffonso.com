/* Which pictures belong to a paper: its own (pictures.ts), or the newspaper that a new paper has. */
import { NEW, PICTURES } from "./pictures";
import type { Composition } from "./players";

/** When a row was opened or closed, so that the stage looks at the list at once. */
export const pressed = { at: 0 };
/** Seconds that each of two pictures stands. */
export const TURN = 5;
export const picturesOf = (id: string): Composition[] => PICTURES[id] ?? NEW;
