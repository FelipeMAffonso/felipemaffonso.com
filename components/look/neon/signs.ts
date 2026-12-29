/* THE SIGNS. One entry for each paper: a picture bent from glass tubes, written as strokes on a sheet that is `w` wide and `h` high (y goes down). The same
   strokes are the huge sign on the road (road.ts) and the small one in the list (parts.tsx).

   A new paper: add its id with a few strokes, "color: paths". A paper without an entry has the folded newspaper.
     part   the stroke belongs to a part that moves a little; `moves` says how
     set    of two pictures that take turns: 0 is there first, 1 comes after five seconds */
export type Tint = "pink" | "cyan" | "amber" | "violet" | "white" | "mint" | "red";
export type Tube = { c: Tint; d: string; part?: number; set?: 0 | 1; thin?: boolean };
/** a part goes `x`, `y` to both sides and turns `turn` degrees about `about`, once in `every` seconds */
export type Move = { x?: number; y?: number; turn?: number; about?: [number, number]; every: number };
export type Sign = { w: number; h: number; tubes: Tube[]; moves?: Move[] };

const at = (x: number, y: number, r: number, a: number) => `${(x + r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(y - r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
/** a part of a circle, from angle `a` to angle `b`, against the clock; 0 is at the right */
const arc = (x: number, y: number, r: number, a: number, b: number) => `M${at(x, y, r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 0 : 1} ${at(x, y, r, b)}`;
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}`;
const ray = (x: number, y: number, r: number, R: number, a: number) => `M${at(x, y, r, a)}L${at(x, y, R, a)}`;
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}`;

/** a star with five points */
const star = (x: number, y: number, R: number, r: number) => `M${Array.from({ length: 10 }, (_, i) => at(x, y, i % 2 ? r : R, 90 + i * 36)).join("L")}Z`;
/** a leaf in the form of a heart that begins at a point and looks in a direction */
const leaf = (x: number, y: number, a: number) => {
  const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), p = (u: number, v: number) => `${(x + u * c - v * s).toFixed(1)} ${(y - u * s - v * c).toFixed(1)}`;
  return `M${p(5, 0)}C${p(14, -24)} ${p(30, -28)} ${p(42, -19)}C${p(53, -10)} ${p(47, -2)} ${p(41, 0)}C${p(47, 2)} ${p(53, 10)} ${p(42, 19)}C${p(30, 28)} ${p(14, 24)} ${p(5, 0)}Z`;
};

const battery = `${box(6, 10, 128, 82, 9)}M134 36H139Q145 36 145 42V60Q145 66 139 66H134`;
const pack = `M16 30H92V122H16ZM16 30L28 8H80L92 30M54 8V30`;

export const SIGNS: Record<string, Sign> = {
  // a robot butler with a covered dish on a tray
  "human-ai-delegation": {
    w: 156, h: 122, moves: [{ x: 2.6, every: 5.5 }],
    tubes: [
      { c: "cyan", d: box(26, 20, 56, 38, 11) },
      { c: "cyan", d: "M26 32H20V46H26M82 32H88V46H82" },
      { c: "pink", d: `M54 20V11${ring(54, 7, 3.6)}` },
      { c: "white", d: `${ring(43, 37, 5.4)}${ring(65, 37, 5.4)}` },
      { c: "white", d: "M45 49Q54 54 63 49" },
      { c: "pink", d: "M54 68L40 60V76L54 68L68 60V76Z" },
      { c: "cyan", d: "M36 66Q22 68 21 84V120M72 66Q82 67 85 76L95 92Q101 100 110 95L116 90M86 98V120" },
      { c: "cyan", d: "M21 82Q8 90 9 104Q10 112 21 111" },
      { c: "white", d: "M42 79L54 104L66 79" },
      { c: "violet", d: `${ring(54, 113, 1.6)}M31 90H38` },
      { c: "amber", d: "M84 84H152M90 84Q93 90 100 90H137Q144 90 147 84", part: 0 },
      { c: "pink", d: "M94 79Q95 49 119 49Q143 49 144 79Z", part: 0 },
      { c: "pink", d: ring(119, 44.5, 3.4), part: 0 },
      { c: "white", d: "M103 70Q104 60 112 57", part: 0 },
    ],
  },
  // a battery with a gauge: the needle on one mark, then a broad band
  "point-vs-range": {
    w: 150, h: 102,
    tubes: [
      { c: "red", d: battery, set: 0 },
      { c: "amber", d: arc(70, 76, 47, 180, 0), set: 0 },
      { c: "amber", d: [150, 120, 90, 30].map((a) => ray(70, 76, 39, 45, a)).join(""), set: 0, thin: true },
      { c: "white", d: `${ray(70, 76, 5, 36, 60)}${ring(70, 76, 4.4)}`, set: 0 },
      { c: "white", d: ray(70, 76, 40, 54, 60), set: 0 },
      { c: "cyan", d: battery, set: 1 },
      { c: "cyan", d: `${arc(70, 76, 47, 180, 122)}${arc(70, 76, 47, 38, 0)}`, set: 1 },
      { c: "mint", d: `${arc(70, 76, 47, 118, 42)}L${at(70, 76, 23, 42)}${arc(70, 76, 23, 42, 118)}L${at(70, 76, 47, 118)}`, set: 1 },
      { c: "mint", d: `${arc(70, 76, 39, 112, 48)}${arc(70, 76, 31, 110, 50)}`, set: 1, thin: true },
      { c: "white", d: ring(70, 76, 4.4), set: 1 },
    ],
  },
  // a tissue box with a red nose and a scarf
  "consumer-sickness-behavior": {
    w: 136, h: 124, moves: [{ y: 2.4, turn: 2, about: [68, 36], every: 4 }, { y: 0.9, every: 2 }],
    tubes: [
      { c: "cyan", d: "M20 45L32 31H104L116 45M20 45H116V92M20 45V92" },
      { c: "white", d: "M47 36Q42 21 52 8Q58 17 66 5Q72 15 82 8Q82 24 90 36", part: 0 },
      { c: "white", d: "M60 32Q61 23 57 18M75 32Q74 24 77 18", part: 0, thin: true },
      { c: "cyan", d: "M41 38Q68 45 95 38", thin: true },
      { c: "white", d: "M38 63Q46 56 54 63M82 63Q90 56 98 63" },
      { c: "violet", d: "M40 69Q46 72 52 69M84 69Q90 72 96 69", thin: true },
      { c: "red", d: `${ring(68, 70, 8.5)}${ring(68, 70, 4.6)}`, part: 1 },
      { c: "white", d: "M59 87Q63 83 68 87Q73 91 77 87" },
      { c: "pink", d: "M14 94Q68 110 122 94Q127 100 122 107Q68 123 14 107Q9 100 14 94" },
      { c: "pink", d: "M88 113L84 122M98 111L95 122M108 109L107 122", thin: true },
      { c: "amber", d: "M34 99V110M52 102V113M70 103V115M88 102V112M105 99V109", thin: true },
    ],
  },
  // a crystal ball with a star in the glass
  "precise-predictions": {
    w: 120, h: 126, moves: [{ y: 5, every: 6 }],
    tubes: [
      { c: "cyan", d: ring(60, 50, 44) },
      { c: "white", d: arc(60, 50, 35, 160, 108), thin: true },
      { c: "pink", d: star(60, 52, 22, 9.5), part: 0 },
      { c: "white", d: `${ray(60, 50, 34, 38, 20)}M88 32V40M84 36H92M34 62V68M31 65H37`, thin: true },
      { c: "amber", d: "M30 92Q60 104 90 92L98 112Q60 124 22 112Z" },
      { c: "amber", d: "M26 102Q60 114 94 102", thin: true },
    ],
  },
  // a slim robot with a television as its head and two antennas
  "cognitive-traps": {
    w: 116, h: 136, moves: [{ x: 1.5, turn: 5, about: [58, 78], every: 5 }],
    tubes: [
      { c: "violet", d: box(20, 28, 76, 46, 10), part: 0 },
      { c: "mint", d: box(28, 35, 48, 32, 7), part: 0 },
      { c: "violet", d: `${ring(86, 43, 3)}${ring(86, 54, 3)}`, part: 0, thin: true },
      { c: "white", d: `${ring(42, 48, 4)}${ring(62, 48, 4)}M46 59H58`, part: 0 },
      { c: "pink", d: `M48 28L34 9M68 28L82 9${ring(32, 6, 3)}${ring(84, 6, 3)}`, part: 0 },
      { c: "white", d: "M54 74V82M62 74V82" },
      { c: "violet", d: box(42, 82, 32, 28, 9) },
      { c: "amber", d: "M50 92H66M50 99H60", thin: true },
      { c: "white", d: "M42 90Q26 94 26 108V114M74 90Q90 94 90 108V114M52 110V130H44M64 110V130H72" },
    ],
  },
  // a price tag with a hat over its price: one sees that a price is there, and cannot read it
  "concealing-prices": {
    w: 130, h: 134, moves: [{ turn: 3, about: [82, 98], every: 6 }],
    tubes: [
      { c: "amber", d: "M65 14L112 42Q116 45 116 50V120Q116 128 108 128H22Q14 128 14 120V50Q14 45 18 42Z" },
      { c: "pink", d: `${ring(65, 33, 6)}M65 27Q66 4 92 6` },
      { c: "mint", d: "M44.4 76.3Q43.1 68.5 34 68.5Q23.6 68.5 23.6 77.6Q23.6 86.7 34 88Q44.4 89.3 44.4 98.4Q44.4 107.5 34 107.5Q24.9 107.5 23.6 99.7M34 60.7V115.3" },
      { c: "mint", d: "M58 72Q61 66 68 66Q80 66 80 78M88 78Q88 66 98 66Q107 66 107 78M57 106Q60 114 68 114Q80 114 80 102M88 102Q88 114 98 114Q107 114 107 102" },
      { c: "cyan", d: "M50 98Q82 106 114 90M61 100L59 88Q60 76 82 81Q100 70 104 82L105 94", part: 0 },
      { c: "pink", d: "M60 93Q82 97 104 87", part: 0 },
    ],
  },
  // the planet Saturn
  "space-commons": {
    w: 150, h: 110, moves: [{ turn: 5, about: [75, 55], every: 7 }],
    tubes: [
      { c: "amber", d: ring(75, 55, 30) },
      { c: "amber", d: "M50 42Q74 50 97 36M47 66Q76 72 104 50", thin: true },
      { c: "cyan", d: "M16 74.2A62 18 -18 0 0 134 35.8M134 35.8A62 18 -18 0 0 98.6 30.7M16 74.2A62 18 -18 0 1 41.6 49.2", part: 0 },
      { c: "pink", d: "M27.4 70.5A50 12 -18 0 0 122.6 39.5", part: 0, thin: true },
      { c: "white", d: "M22 14V24M17 19H27M128 80V90M123 85H133" },
      { c: "white", d: `${ring(48, 10, 1)}${ring(112, 12, 1)}${ring(34, 98, 1)}`, thin: true },
    ],
  },
  // a package: plain with one leaf, then covered with a pattern
  "simple-eco-friendly": {
    w: 108, h: 128,
    tubes: [
      { c: "mint", d: pack, set: 0 },
      { c: "mint", d: "M54 104V70M54 92Q30 88 32 58Q58 60 54 92M54 100Q74 98 76 76Q56 78 54 100", set: 0 },
      { c: "white", d: "M48 84L40 68", set: 0, thin: true },
      { c: "pink", d: pack, set: 1 },
      { c: "amber", d: "M16 50L28 40L41 50L54 40L67 50L80 40L92 50", set: 1 },
      { c: "cyan", d: `${ring(30, 66, 7)}${ring(54, 66, 7)}${ring(78, 66, 7)}`, set: 1 },
      { c: "amber", d: "M16 82H92M16 88H92", set: 1, thin: true },
      { c: "violet", d: `${star(32, 104, 9, 4)}${star(76, 104, 9, 4)}`, set: 1 },
      { c: "mint", d: "M54 96L62 104L54 112L46 104Z", set: 1 },
    ],
  },
  // a virus with round knobs
  "disease-cues": {
    w: 128, h: 128, moves: [{ turn: 7, about: [64, 64], every: 5 }],
    tubes: [
      { c: "mint", d: ring(64, 64, 31), part: 0 },
      { c: "mint", d: [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => ray(64, 64, 31, 46, a)).join(""), part: 0 },
      { c: "amber", d: [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => { const [x, y] = at(64, 64, 51.5, a).split(" ").map(Number); return ring(x, y, 5.4); }).join(""), part: 0 },
      { c: "cyan", d: `${ring(54, 54, 6)}${ring(77, 60, 4)}${ring(60, 78, 5)}`, part: 0, thin: true },
      { c: "white", d: arc(64, 64, 23, 150, 100), part: 0, thin: true },
    ],
  },
  // a painter's palette with five dabs of color
  "marketing-by-design": {
    w: 150, h: 120, moves: [{ y: 2.2, every: 3 }, { y: -2.2, every: 4 }],
    tubes: [
      { c: "white", d: "M74 8Q122 8 138 42Q148 70 122 72Q100 72 102 88Q104 110 74 111Q10 108 10 58Q12 10 74 8Z" },
      { c: "white", d: ring(80, 88, 8) },
      { c: "pink", d: `${ring(36, 50, 9)}${ring(36, 50, 4)}`, part: 0 },
      { c: "amber", d: `${ring(62, 28, 9)}${ring(62, 28, 4)}`, part: 1 },
      { c: "mint", d: `${ring(93, 28, 9)}${ring(93, 28, 4)}`, part: 0 },
      { c: "cyan", d: `${ring(118, 48, 9)}${ring(118, 48, 4)}`, part: 1 },
      { c: "red", d: `${ring(42, 82, 9)}${ring(42, 82, 4)}`, part: 1 },
    ],
  },
  // a four-leaf clover
  "serendipity": {
    w: 124, h: 134, moves: [{ turn: 4, about: [62, 52], every: 5 }, { turn: -4, about: [62, 52], every: 5 }],
    tubes: [
      { c: "mint", d: `${leaf(62, 52, 45)}${leaf(62, 52, 225)}`, part: 0 },
      { c: "mint", d: `${leaf(62, 52, 135)}${leaf(62, 52, 315)}`, part: 1 },
      { c: "white", d: `${ray(62, 52, 12, 30, 45)}${ray(62, 52, 12, 30, 225)}`, part: 0, thin: true },
      { c: "white", d: `${ray(62, 52, 12, 30, 135)}${ray(62, 52, 12, 30, 315)}`, part: 1, thin: true },
      { c: "cyan", d: "M63 60Q72 98 48 126" },
      { c: "amber", d: "M106 8V18M101 13H111M14 100V108M10 104H18", thin: true },
    ],
  },
  // a signpost with two arrows
  "constructive-choice": {
    w: 134, h: 130, moves: [{ turn: 2.6, about: [67, 28], every: 6 }, { turn: 2.6, about: [67, 66], every: 4.5 }],
    tubes: [
      { c: "cyan", d: "M34 14H106L124 28L106 42H34Z", part: 0 },
      { c: "white", d: "M48 28H94M86 21L94 28L86 35", part: 0 },
      { c: "pink", d: "M100 52H28L10 66L28 80H100Z", part: 1 },
      { c: "white", d: "M86 66H40M48 59L40 66L48 73", part: 1 },
      { c: "amber", d: "M62 14V5H72V14M62 42V52M72 42V52M62 80V122M72 80V122M46 124H88" },
    ],
  },
  // a megaphone with one raised eyebrow
  "ad-skepticism": {
    w: 156, h: 116, moves: [{ y: 2.6, every: 4 }],
    tubes: [
      { c: "pink", d: "M48 40L110 12V96L48 68Z" },
      { c: "pink", d: "M48 40H34Q20 42 20 54Q20 66 34 68H48" },
      { c: "amber", d: "M34 68L42 104H58L52 70" },
      { c: "white", d: `${ring(72, 52, 5.5)}${ring(94, 51, 6.5)}` },
      { c: "white", d: "M84 34Q94 24 104 33", part: 0 },
      { c: "white", d: "M64 43H79M74 72L96 68" },
      { c: "cyan", d: `${arc(104, 54, 22, 32, -32)}${arc(104, 54, 34, 32, -32)}${arc(104, 54, 46, 32, -32)}` },
    ],
  },
  // a chess knight
  "strategic-personalities": {
    w: 118, h: 134, moves: [{ turn: 2, about: [60, 112], every: 6 }],
    tubes: [
      { c: "violet", d: "M34 108Q32 86 50 72Q58 64 56 57Q46 65 36 64L28 71Q14 71 13 58L31 35Q32 22 43 17L43 5L57 15Q90 22 94 62Q96 90 88 108", part: 0 },
      { c: "pink", d: "M64 18Q84 32 84 62Q84 80 78 96M56 15L62 27", part: 0, thin: true },
      { c: "white", d: `${ring(45, 36, 3.6)}M21 58L25 56`, part: 0 },
      { c: "cyan", d: "M28 108H94L100 122H22Z" },
      { c: "amber", d: "M16 128H106" },
    ],
  },
  // a magnifying glass dressed as a detective
  "data-quality": {
    w: 134, h: 134, moves: [{ x: 3, every: 5 }],
    tubes: [
      { c: "cyan", d: ring(56, 72, 34) },
      { c: "amber", d: "M83 93L112 122Q118 127 122 123Q126 119 121 113L91 85" },
      { c: "white", d: "M34 70Q56 48 78 70Q56 92 34 70Z" },
      { c: "mint", d: `${ring(56, 70, 9)}${ring(56, 70, 3)}`, part: 0 },
      { c: "pink", d: "M12 38Q56 48 100 38M28 38Q26 10 42 10Q56 16 70 10Q86 10 84 38" },
      { c: "pink", d: "M27 30Q56 38 85 30", thin: true },
    ],
  },
  // a cash register with a finger on its lips
  "vertical-tacit-collusion": {
    w: 136, h: 132, moves: [{ x: 2.2, every: 5 }],
    tubes: [
      { c: "cyan", d: "M22 88L34 42H102L114 88" },
      { c: "cyan", d: box(12, 90, 112, 34, 4) },
      { c: "cyan", d: "M56 107H80", thin: true },
      { c: "amber", d: `${box(42, 8, 52, 24, 4)}M62 32V42M74 32V42` },
      { c: "mint", d: "M73 15Q71 13 68 13Q63 13 63 16.5Q63 19.5 68 20Q73 20.5 73 24Q73 27 68 27Q64 27 63 25M68 10.5V29.5" },
      { c: "white", d: `${ring(50, 56, 5.5)}${ring(86, 56, 5.5)}` },
      { c: "white", d: `${ring(50, 56, 1.2)}${ring(86, 56, 1.2)}`, part: 0 },
      { c: "red", d: "M46 74Q53 68 60 72M76 72Q83 68 90 74M48 76Q54 81 60 79M76 79Q82 81 88 76" },
      { c: "pink", d: "M61 86V68Q61 61 68 61Q75 61 75 68V86" },
      { c: "pink", d: "M65 66H71M64 76H72", thin: true },
    ],
  },
  // a framed picture: one circle, then many shapes
  "complexity-visual-design": {
    w: 134, h: 116,
    tubes: [
      { c: "amber", d: box(8, 8, 118, 100, 3) },
      { c: "amber", d: box(17, 17, 100, 82, 1), thin: true },
      { c: "cyan", d: ring(67, 58, 27), set: 0 },
      { c: "pink", d: `${ring(37, 38, 11)}${ring(37, 38, 5)}`, set: 1 },
      { c: "cyan", d: "M58 28H78V48H58Z", set: 1 },
      { c: "mint", d: "M98 27L110 49H86Z", set: 1 },
      { c: "violet", d: "M26 62L34 56L42 62L50 56L58 62L66 56L74 62", set: 1 },
      { c: "red", d: star(98, 68, 12, 5), set: 1 },
      { c: "white", d: "M27 74V90M35 74V90M43 74V90M23 82H47", set: 1 },
      { c: "amber", d: `${arc(68, 90, 14, 180, 0)}Z`, set: 1 },
    ],
  },
  // a shopping bag full of groceries with two robot antennas
  "ai-assisted-shopping": {
    w: 126, h: 138, moves: [{ turn: 2.4, about: [63, 130], every: 5 }],
    tubes: [
      { c: "amber", d: "M20 62L28 68L37 62L46 68L55 62L63 68L71 62L80 68L89 62L98 68L106 62L100 130H26Z", part: 0 },
      { c: "pink", d: `M22 60L12 36M104 60L114 36${ring(11, 32, 4)}${ring(115, 32, 4)}`, part: 0 },
      { c: "amber", d: "M34 58L42 14Q48 4 55 15L54 60M42 26L50 22M40 38L50 34", part: 0 },
      { c: "mint", d: "M60 58V34Q60 28 63 26V14H71V26Q74 28 74 34V60M60 42H74", part: 0 },
      { c: "red", d: `${arc(91, 48, 12, 220, -52)}M91 36Q91 28 98 26`, part: 0 },
      { c: "white", d: `${ring(49, 90, 6)}${ring(77, 90, 6)}M53 108Q63 115 73 108`, part: 0 },
    ],
  },
};

/** the folded newspaper of a paper that nobody has drawn for */
export const NEWSPAPER: Sign = {
  w: 136, h: 104, moves: [{ turn: 1.6, about: [66, 96], every: 6 }],
  tubes: [
    { c: "cyan", d: "M12 12H106V92H22Q12 92 12 82Z", part: 0 },
    { c: "cyan", d: "M106 28H122V82Q122 92 112 92H104", part: 0 },
    { c: "pink", d: "M24 27H94", part: 0 },
    { c: "amber", d: box(24, 40, 30, 26, 2), part: 0 },
    { c: "white", d: "M64 42H94M64 53H94M64 64H94M24 77H94", part: 0, thin: true },
  ],
};
export const signOf = (id: string): Sign => SIGNS[id] ?? NEWSPAPER;

export const TINTS: Record<Tint, [number, number, number]> = {
  pink: [1, 0.07, 0.62], cyan: [0.03, 0.78, 1], amber: [1, 0.48, 0.05], violet: [0.36, 0.16, 1], white: [0.86, 0.84, 1], mint: [0.08, 1, 0.55], red: [1, 0.05, 0.12],
};
