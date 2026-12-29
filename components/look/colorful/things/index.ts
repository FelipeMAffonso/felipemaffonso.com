import type { Hue, ShapeName } from "../shapes";
import { fetched } from "./objects";
import type { Thing } from "./play";

/* THE THINGS, one line each. The two words are the color and the shape of the stage; the drawing is fetched when the page needs it. A paper that
   has no line here shows the newspaper, on a stage that its id chooses. A new one: draw it in papers.ts, add its line, and run
   python scripts/themes/colorful/rows.py <id> and node scripts/themes/build-colorful.mjs for its small picture. */
type Papers = typeof import("./papers");
type Name = { [K in keyof Papers]: Papers[K] extends Thing ? K : never }[keyof Papers];
type Line = [hue: Hue, shape: ShapeName, thing: Name];

export const THINGS: Record<string, Line> = {
  "human-ai-delegation": ["blue", "circle", "butler"],
  "point-vs-range": ["violet", "hexagon", "pointVsRange"],
  "consumer-sickness-behavior": ["yellow", "flower", "tissues"],
  "precise-predictions": ["pink", "clover", "crystal"],
  "cognitive-traps": ["coral", "cookie", "taker"],
  "concealing-prices": ["green", "square", "prices"],
  "space-commons": ["pink", "circle", "planet"],
  "simple-eco-friendly": ["coral", "flower", "packages"],
  "disease-cues": ["yellow", "clover", "virus"],
  "marketing-by-design": ["blue", "hexagon", "palette"],
  serendipity: ["pink", "cookie", "chance"],
  "constructive-choice": ["green", "circle", "signpost"],
  "ad-skepticism": ["violet", "square", "megaphone"],
  "strategic-personalities": ["yellow", "flower", "knight"],
  "data-quality": ["pink", "cookie", "lens"],
  "vertical-tacit-collusion": ["blue", "clover", "register"],
  "complexity-visual-design": ["violet", "flower", "frame"],
  "ai-assisted-shopping": ["yellow", "circle", "bag"],
};
/** the scenes of the pages that are not the list of papers */
const SCENES: Record<string, [Hue, ShapeName, "teaching" | "cv" | "contact"]> = {
  teaching: ["blue", "circle", "teaching"], cv: ["pink", "flower", "cv"], contact: ["blue", "clover", "contact"],
};
const HUES = ["green", "pink", "violet", "coral", "blue"] as const, SHAPES = ["circle", "flower", "clover", "cookie", "hexagon", "square"] as const;
/** the stage of a paper that has no line yet: the same id, the same stage */
export function newOne(id: string): Line { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; return [HUES[h % 5], SHAPES[Math.floor(h / 5) % 6], "newspaper"]; }

export type Ready = { thing: Thing; hue: Hue; shape: ShapeName };
const had = new Map<string, Promise<Ready>>();
/** a thing with the colors of its stage; the pictures of its objects are here before it shows */
export function thingOf(id: string): Promise<Ready> {
  const got = had.get(id);
  if (got) return got;
  const scene = SCENES[id], line = THINGS[id] ?? newOne(id);
  const job = (scene ? import("./pages").then((m) => m[scene[2]]) : import("./papers").then((m) => m[line[2]])).then(async (thing) => { await Promise.all((thing.pictures ?? []).map(fetched)); return { thing, hue: (scene ?? line)[0], shape: (scene ?? line)[1] }; });
  had.set(id, job);
  job.catch(() => had.delete(id)); // the next one asks again
  return job;
}
