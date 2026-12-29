import drawn from "./drawn.json";

/** the files of a paper's monument in public/looks/brutalism/stage and papers, and how its two pictures take turns when it has two: its lamps change, or it
    turns round */
export type House = { file: string; two?: "lamps" | "turns" };

/** the monument of a paper; one that nobody has drawn for has the folded newspaper */
export const houseOf = (id: string): House => {
  const file = id in drawn ? id : "a-new-paper", two = (drawn as Record<string, string>)[file];
  return { file, two: (two || undefined) as House["two"] };
};
