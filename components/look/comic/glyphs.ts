/* The big lettering, our own. A letter is a black block, and a knife cuts it: every sign is one outline (convex) and a few straight cuts, in hundredths of the
   block. The page fills a panel with a line of them, so a letter gets wide or narrow when the borders of its panel move. */

export type Cut = number[]; // x, y, x, y ... a convex piece that is taken out
type Glyph = { w: number; block: number[]; cuts: Cut[] };

const FULL = [0, 0, 100, 0, 100, 100, 0, 100], ROUND = [17, 0, 84, 0, 100, 18, 100, 83, 83, 100, 16, 100, 0, 82, 0, 17];
const g = (w: number, block: number[], ...cuts: Cut[]): Glyph => ({ w, block, cuts });

const GLYPHS: Record<string, Glyph> = {
  A: g(1.08, [23, 0, 77, 0, 100, 100, 0, 100], [50, 22, 61, 57, 39, 57], [35, 75, 65, 75, 70, 101, 30, 101]),
  B: g(1, [0, 0, 80, 0, 97, 14, 100, 84, 84, 100, 0, 100], [32, 20, 65, 22, 63, 39, 32, 39], [32, 59, 68, 59, 66, 80, 32, 80], [84, 49, 101, 38, 101, 60]),
  C: g(0.96, ROUND, [32, 23, 70, 25, 68, 75, 32, 77], [60, 38, 101, 38, 101, 64, 60, 62]),
  D: g(1.02, [0, 0, 74, 0, 100, 22, 100, 77, 73, 100, 0, 100], [32, 22, 58, 24, 68, 34, 68, 66, 57, 77, 32, 78]),
  E: g(0.86, FULL, [34, 22, 101, 19, 101, 40, 34, 40], [34, 60, 101, 60, 101, 80, 34, 77], [86, 30, 101, 30, 101, 70, 82, 70]),
  F: g(0.84, FULL, [34, 23, 101, 19, 101, 42, 34, 42], [34, 63, 101, 62, 101, 101, 32, 101], [84, 34, 101, 34, 101, 70, 80, 70]),
  G: g(1.02, ROUND, [32, 23, 101, 28, 101, 43, 32, 43], [32, 42, 50, 42, 50, 77, 32, 77], [49, 60, 69, 60, 69, 77, 49, 77]),
  H: g(1.02, FULL, [33, -1, 67, -1, 66, 38, 34, 38], [34, 61, 66, 61, 67, 101, 33, 101]),
  I: g(0.36, FULL),
  J: g(0.84, [0, 0, 100, 0, 100, 82, 82, 100, 17, 100, 0, 82], [-1, -1, 64, -1, 64, 56, -1, 58], [32, 57, 64, 55, 64, 77, 34, 77]),
  K: g(1.06, FULL, [33, -1, 65, -1, 33, 41], [33, 60, 62, 101, 32, 101], [101, 3, 101, 97, 66, 49]),
  L: g(0.8, FULL, [36, -1, 101, -1, 101, 71, 34, 75]),
  M: g(1.36, FULL, [27, -1, 73, -1, 50, 48], [24, 38, 46, 101, 23, 101], [76, 38, 77, 101, 54, 101]),
  N: g(1.08, FULL, [32, -1, 71, -1, 71, 56], [29, 44, 68, 101, 29, 101]),
  O: g(1.06, ROUND, [40, 21, 61, 21, 69, 31, 69, 70, 60, 79, 39, 79, 31, 69, 31, 31]),
  P: g(0.94, FULL, [32, 20, 68, 22, 68, 45, 32, 46], [32, 67, 101, 66, 101, 101, 31, 101], [101, 47, 101, 67, 80, 67], [78, -1, 101, -1, 101, 19]),
  Q: g(1.08, ROUND, [40, 21, 61, 21, 69, 31, 69, 66, 56, 74, 39, 79, 31, 69, 31, 31], [50, 84, 62, 78, 72, 101, 58, 101]),
  R: g(1, FULL, [32, 20, 67, 22, 67, 42, 32, 43], [32, 66, 48, 66, 66, 101, 31, 101], [78, -1, 101, -1, 101, 19], [101, 42, 101, 82, 82, 57]),
  S: g(0.94, ROUND, [33, 21, 68, 21, 68, 40, 33, 38], [60, 32, 101, 32, 101, 43, 60, 40], [32, 60, 67, 62, 67, 79, 32, 79], [-1, 56, 40, 60, 40, 68, -1, 68]),
  T: g(0.9, FULL, [-1, 27, 30, 25, 31, 101, -1, 101], [70, 25, 101, 27, 101, 101, 69, 101]),
  U: g(1.02, [0, 0, 100, 0, 100, 81, 82, 100, 17, 100, 0, 81], [32, -1, 68, -1, 68, 68, 59, 77, 41, 77, 32, 68]),
  V: g(1.06, [0, 0, 100, 0, 68, 100, 32, 100], [33, -1, 67, -1, 50, 66]),
  W: g(1.46, [0, 0, 100, 0, 86, 100, 14, 100], [23, -1, 43, -1, 34, 62], [57, -1, 77, -1, 66, 62], [50, 50, 60, 101, 40, 101]),
  X: g(1.04, FULL, [32, -1, 68, -1, 50, 34], [32, 101, 68, 101, 50, 66], [-1, 8, -1, 92, 31, 50], [101, 8, 101, 92, 69, 50]),
  Y: g(1.02, FULL, [33, -1, 67, -1, 50, 38], [-1, 6, 33, 64, 33, 101, -1, 101], [101, 6, 101, 101, 67, 101, 67, 64]),
  Z: g(0.94, FULL, [-1, 26, 60, 26, -1, 78], [101, 22, 101, 74, 40, 74]),
  ".": g(0.26, [0, 74, 100, 74, 100, 100, 0, 100]),
  "-": g(0.5, [0, 40, 100, 38, 100, 62, 0, 64]),
  "&": g(1.1, ROUND, [34, 19, 62, 19, 60, 38, 36, 38], [32, 58, 56, 60, 60, 79, 32, 79], [101, 38, 101, 62, 76, 50], [84, 101, 101, 78, 101, 101]),
};

/* Two slanted or open sides leave a hole between them ("CONT ACT"), so these pairs move together, in parts of the letters' height. Only a pair with A, V or W may
   overlap: those three are printed last, over what the knife took from their neighbor (`late`). */
const PAIRS: Record<string, number> = {
  AT: 0.26, TA: 0.26, AY: 0.27, YA: 0.27, AV: 0.28, VA: 0.28, AW: 0.2, WA: 0.2, PA: 0.1, FA: 0.16, AC: 0.05, CA: 0.05, AO: 0.05, OA: 0.05, AG: 0.05, GA: 0.05,
};
const LATE = "AVW";

export type Sign = { glyph: Glyph; a: number; b: number; late: boolean };
/** A line of signs from 0 to 1, with a cut between two of them. `wide` is how wide the line is when one sign is as wide as it is high. */
export function lineOf(text: string): { signs: Sign[]; wide: number } {
  const all = [...text.normalize("NFD").toUpperCase()].filter((c) => c === " " || GLYPHS[c]);
  const GAP = 0.12, SPACE = 0.36;
  let x = 0, before = " ";
  const signs = all.flatMap((c): Sign[] => {
    if (c === " ") { x += SPACE; before = c; return []; }
    // beside a letter that is open at its side, the next one stands nearer, or one word reads as two
    if (before !== " ") x -= PAIRS[before + c] ?? ("ATVY".includes(c) || "ATVYL".includes(before) ? GAP * 0.65 : 0);
    before = c;
    const glyph = GLYPHS[c], a = x;
    x += glyph.w + GAP;
    return [{ glyph, a, b: x - GAP, late: LATE.includes(c) }];
  });
  const wide = Math.max(0.001, x - GAP);
  return { signs: signs.map((s) => ({ ...s, a: s.a / wide, b: s.b / wide })), wide };
}
