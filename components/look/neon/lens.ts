/* THE LENS: how far the camera stands from a stop. The room on the page gives the size of the sign (`k`, pixels for a meter); from it follows the distance. In
   a low window that distance would be longer than the way back to the stop before, and that stop's board would stand between us and the sign. So the camera
   goes no farther back than `MOST`, and the lens opens instead: the sign keeps its size to the pixel. scripts/themes/neon/lens_check.mjs holds the numbers. */
export const STEP = 44, FIRST = 128; // meters from paper to paper; where Publications begins
export const AFTER = { teaching: 96, cv: 190, contact: 190 + 170 }; // meters from the end of the papers (contact: and the length of the CV)
/** meters: clearly less than the way back to the stop before */
export const MOST = { paper: 34, publications: 84, teaching: 100, cv: 74 };
export const lens = (id: string, h: number, k: number, tan: number, page: boolean) => {
  const far = h / 2 / (tan * k), most = page ? (MOST as Record<string, number>)[id] ?? Infinity : MOST.paper;
  return far > most ? { far: most, tan: h / 2 / (most * k) } : { far, tan };
};
