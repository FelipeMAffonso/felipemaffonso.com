import { THINGS, newOne } from "./index";
import * as pages from "./pages";
import * as papers from "./papers";
import type { Thing } from "./play";

/** For the tools (thing_sheet.py, rows.py): every thing by the id of its paper or its page. */
export const thing = (id: string): Thing => (pages as unknown as Record<string, Thing>)[id] ?? papers[(THINGS[id] ?? newOne(id))[2]];
