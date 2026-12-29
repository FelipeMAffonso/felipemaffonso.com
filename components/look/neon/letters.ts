/* The alphabet of the signs: wide capitals with round corners, each bent from one to three tubes, 100 high. A title that is new on the site needs nothing. */
import first from "./name.json";
import type { Sign, Tint, Tube } from "./signs";

const O = "M30 0H86Q116 0 116 30V70Q116 100 86 100H30Q0 100 0 70V30Q0 0 30 0Z";
const ABC: Record<string, [number, string]> = {
  A: [112, "M0 100V34Q0 0 34 0H78Q112 0 112 34V100M0 62H112"],
  B: [108, "M0 48H80Q102 48 102 24Q102 0 80 0H0V100H82Q108 100 108 74Q108 48 80 48"],
  C: [108, "M108 0H34Q0 0 0 34V66Q0 100 34 100H108"],
  D: [114, "M0 0H78Q114 0 114 36V64Q114 100 78 100H0Z"],
  E: [102, "M102 0H28Q0 0 0 28V72Q0 100 28 100H102M0 50H92"],
  F: [102, "M102 0H28Q0 0 0 28V100M0 52H90"],
  G: [114, "M112 0H34Q0 0 0 34V66Q0 100 34 100H114V52H66"],
  H: [110, "M0 0V100M110 0V100M0 50H110"],
  I: [0, "M0 0V100"],
  J: [96, "M96 0V70Q96 100 66 100H30Q0 100 0 72"],
  K: [106, "M0 0V100M100 0L22 50H0M22 50L106 100"],
  L: [96, "M0 0V72Q0 100 28 100H96"],
  M: [134, "M0 100V0L67 70L134 0V100"],
  N: [112, "M0 100V0L112 100V0"],
  O: [116, O],
  P: [108, "M0 100V0H78Q108 0 108 31Q108 62 78 62H0"],
  Q: [116, `${O}M74 68L122 108`],
  R: [108, "M0 100V0H78Q108 0 108 29Q108 58 78 58H0M62 58L108 100"],
  S: [106, "M104 0H28Q0 0 0 25Q0 50 28 50H78Q106 50 106 75Q106 100 78 100H0"],
  T: [110, "M0 0H110M55 0V100"],
  U: [110, "M0 0V66Q0 100 34 100H76Q110 100 110 66V0"],
  V: [120, "M0 0L60 100L120 0"],
  W: [160, "M0 0L40 100L80 22L120 100L160 0"],
  X: [112, "M0 0L112 100M112 0L0 100"],
  Y: [112, "M0 0L56 50L112 0M56 50V100"],
  Z: [106, "M0 0H106L0 100H106"],
  "&": [104, "M104 100L22 26Q18 0 44 0Q70 0 66 24Q62 40 24 54Q0 64 0 78Q0 100 30 100Q74 100 90 52"],
  "-": [50, "M0 52H50"],
  ".": [2, "M0 99H2"],
  " ": [44, ""],
};

/** every number of a path goes `k` times as far and then to `x`, `y`; H and V are written out, because each has only one of the two */
const put = (d: string, k: number, x: number, y: number) => {
  let px = 0, py = 0;
  return d.replace(/([MLHVQZ])([^MLHVQZ]*)/g, (_, c: string, rest: string) => {
    if (c === "Z") return "Z";
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (c === "H") { px = n[0]; return `L${px * k + x} ${py * k + y}`; }
    if (c === "V") { py = n[0]; return `L${px * k + x} ${py * k + y}`; }
    px = n[n.length - 2]; py = n[n.length - 1];
    return c + n.map((v, i) => (i % 2 ? v * k + y : v * k + x).toFixed(2)).join(" ");
  });
};
const GAP = 26;
const wide = (word: string) => [...word].reduce((w, c) => w + (ABC[c]?.[0] ?? 0) + GAP, -GAP);
function set(word: string, c: Tint, k: number, x: number, y: number, more: Partial<Tube> = {}): Tube[] {
  const out: Tube[] = [];
  for (const letter of word) {
    const [w, d] = ABC[letter] ?? ABC[" "];
    if (d) out.push({ c, d: put(d, k, x, y), ...more });
    x += (w + GAP) * k;
  }
  return out;
}

/** the title of a page as a sign across the road: the letters, and a thin second line of tubes behind them */
export function titleSign(title: string): Sign {
  const word = title.toUpperCase().normalize("NFD").replace(/[^A-Z&.\- ]/g, ""), k = 0.5, w = wide(word) * k + 40;
  return { w, h: 92, tubes: [...set(word, "cyan", k, 20, 21), ...set(word, "violet", k, 23.5, 24.5, { thin: true }), { c: "pink", d: `M20 85H${w - 20}` }] };
}

/** his name: the first name in one bend, the last name in wide capitals below it */
export function nameSign(): Sign {
  const k = 0.86, w = wide("AFFONSO") * k + 16, s = (w * 0.60) / first.w, y = 0.70 * first.h * s;
  return {
    w, h: y + 100 * k + 14,
    tubes: [
      ...set("AFFONSO", "cyan", k, 8, y),
      ...set("AFFONSO", "violet", k, 13, y + 5, { thin: true }),
      ...first.d.map((d): Tube => ({ c: "pink", d: put(d, s, w * 0.05, -4) })),
    ],
  };
}
