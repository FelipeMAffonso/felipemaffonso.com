/* The signs of Woodblock: one bold form for each paper and for each part of a page, cut by hand in a square from -1 to 1 (x to the right, y down).
   `cut` takes something away, as the knife does; what is drawn after a cut stands again. Everything else, the lines that run around a sign, its small
   picture in the list and the way in which one sign turns into the next, is made from these forms (field.ts), so a new paper needs one entry here and
   nothing more. */

type C = CanvasRenderingContext2D;
export type Draw = (c: C, cut: (f: () => void) => void) => void;
export type Ink = "red" | "ochre" | "pine" | "plum" | "sun";
export type Sign = { ink: Ink; draw: Draw };

/* ---------- the knife's few forms ---------- */
const disc = (c: C, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const oval = (c: C, x: number, y: number, rx: number, ry: number, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
const board = (c: C, x: number, y: number, w: number, h: number, r = 0.06) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const form = (c: C, points: [number, number][]) => { c.beginPath(); points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.closePath(); c.fill(); };
const stroke = (c: C, width: number, points: [number, number][]) => { c.beginPath(); points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.lineWidth = width; c.lineCap = c.lineJoin = "round"; c.stroke(); };
const ring = (c: C, x: number, y: number, r: number, width: number, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = width; c.lineCap = "round"; c.stroke(); };
const star = (c: C, x: number, y: number, r: number, thin = 0.28) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, q = i % 2 ? r * thin : r; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
const turned = (c: C, by: number, f: () => void) => { c.save(); c.rotate(by); f(); c.restore(); };

const dial = (c: C, cut: (f: () => void) => void, inside: () => void) => {
  c.beginPath(); c.arc(0, 0.28, 0.9, Math.PI, 0); c.lineTo(0.9, 0.42); c.quadraticCurveTo(0.9, 0.56, 0.76, 0.56); c.lineTo(-0.76, 0.56); c.quadraticCurveTo(-0.9, 0.56, -0.9, 0.42); c.closePath(); c.fill();
  cut(() => { c.beginPath(); c.arc(0, 0.28, 0.72, Math.PI, 0); c.closePath(); c.fill(); });
  inside();
  disc(c, 0, 0.26, 0.15);
};
const tag = (c: C, cut: (f: () => void) => void) => {
  form(c, [[-0.6, -0.42], [0, -0.94], [0.6, -0.42], [0.6, 0.9], [-0.6, 0.9]]);
  cut(() => { disc(c, 0, -0.56, 0.12); c.font = "900 1.24px 'Zen Antique', Georgia, serif"; c.textAlign = "center"; c.fillText("$", 0, 0.7); });
};
const carton = (c: C) => { form(c, [[-0.62, -0.46], [-0.36, -0.86], [0.36, -0.86], [0.62, -0.46], [0.62, 0.86], [-0.62, 0.86]]); };

export const SIGNS: Record<string, Sign> = {
  // his face stands in the sun; the photo itself is carved into it (shader.ts)
  face: { ink: "red", draw: (c) => disc(c, 0, 0.1, 0.84) },

  "human-ai-delegation": { ink: "red", draw: (c, cut) => {
    board(c, -0.6, -0.5, 1.2, 0.9, 0.2); c.fillRect(-0.045, -0.78, 0.09, 0.3); disc(c, 0, -0.8, 0.12);
    board(c, -0.84, -0.24, 0.17, 0.38, 0.07); board(c, 0.67, -0.24, 0.17, 0.38, 0.07);
    form(c, [[-0.5, 0.94], [-0.42, 0.52], [0.42, 0.52], [0.5, 0.94]]);
    cut(() => { disc(c, -0.26, -0.14, 0.15); disc(c, 0.26, -0.14, 0.15); ring(c, 0, 0.02, 0.2, 0.07, 0.5, Math.PI - 0.5); form(c, [[-0.24, 0.6], [0, 0.7], [-0.24, 0.82]]); form(c, [[0.24, 0.6], [0, 0.7], [0.24, 0.82]]); });
  } },
  "point-vs-range": { ink: "ochre", draw: (c, cut) => dial(c, cut, () => form(c, [[-0.05, 0.26], [0.34, -0.36], [0.1, 0.32]])) },
  "point-vs-range:2": { ink: "pine", draw: (c, cut) => dial(c, cut, () => { c.beginPath(); c.moveTo(0, 0.28); c.arc(0, 0.28, 0.63, -2.3, -0.62); c.closePath(); c.fill(); }) },
  "consumer-sickness-behavior": { ink: "ochre", draw: (c, cut) => {
    form(c, [[-0.22, -0.2], [-0.42, -0.86], [-0.12, -0.72], [0.06, -0.94], [0.2, -0.66], [0.44, -0.78], [0.24, -0.2]]);
    board(c, -0.76, -0.22, 1.52, 1.04, 0.1);
    cut(() => { oval(c, 0, -0.17, 0.36, 0.045); c.fillRect(-0.4, 0.14, 0.24, 0.06); c.fillRect(0.16, 0.14, 0.24, 0.06); c.fillRect(-0.13, 0.57, 0.26, 0.055); });
    cut(() => disc(c, 0, 0.3, 0.13));
    disc(c, 0, 0.3, 0.085);
  } },
  "precise-predictions": { ink: "plum", draw: (c, cut) => {
    disc(c, 0, -0.2, 0.68); form(c, [[-0.42, 0.5], [0.42, 0.5], [0.62, 0.88], [-0.62, 0.88]]);
    cut(() => { c.lineWidth = 0.055; c.beginPath(); c.moveTo(-0.7, 0.47); c.lineTo(0.7, 0.47); c.stroke(); star(c, 0.08, -0.16, 0.36); star(c, -0.32, -0.42, 0.15); ring(c, 0, -0.2, 0.52, 0.05, 2.2, 3.1); });
  } },
  "cognitive-traps": { ink: "pine", draw: (c, cut) => {
    stroke(c, 0.06, [[-0.34, -0.92], [0, -0.6], [0.3, -0.96]]); disc(c, -0.34, -0.92, 0.07); disc(c, 0.3, -0.96, 0.07);
    board(c, -0.72, -0.62, 1.44, 1.02, 0.16); form(c, [[-0.2, 0.36], [0.2, 0.36], [0.26, 0.52], [0.62, 0.94], [-0.62, 0.94], [-0.26, 0.52]]);
    cut(() => board(c, -0.58, -0.48, 0.94, 0.74, 0.12)); cut(() => { disc(c, 0.54, -0.3, 0.07); disc(c, 0.54, -0.06, 0.07); });
    board(c, -0.4, -0.24, 0.16, 0.26, 0.05); board(c, 0.02, -0.24, 0.16, 0.26, 0.05);
  } },
  // the price can be read, then a board is nailed over it
  "concealing-prices": { ink: "red", draw: (c, cut) => turned(c, 0.2, () => tag(c, cut)) },
  "concealing-prices:2": { ink: "plum", draw: (c, cut) => turned(c, 0.2, () => {
    tag(c, cut);
    turned(c, -0.32, () => {
      cut(() => c.fillRect(-0.94, -0.13, 1.88, 0.62));
      board(c, -0.88, -0.07, 1.76, 0.5, 0.03);
      cut(() => { disc(c, -0.72, 0.18, 0.055); disc(c, 0.72, 0.18, 0.055); c.fillRect(-0.5, 0.07, 0.62, 0.03); c.fillRect(-0.16, 0.26, 0.66, 0.03); });
    });
  }) },
  "space-commons": { ink: "red", draw: (c, cut) => turned(c, -0.36, () => {
    disc(c, 0, 0, 0.58);
    cut(() => oval(c, 0, 0.02, 1.02, 0.34));
    c.beginPath(); c.ellipse(0, 0, 1, 0.27, 0, 0, 7); c.ellipse(0, -0.015, 0.76, 0.145, 0, 0, 7); c.fill("evenodd");
    c.beginPath(); c.arc(0, 0, 0.58, Math.PI + 0.02, -0.02); c.quadraticCurveTo(0.3, 0.045, 0, 0.05); c.quadraticCurveTo(-0.3, 0.045, -0.58, -0.01); c.closePath(); c.save(); c.clip(); c.fillRect(-0.6, -0.7, 1.2, 0.62); c.fillRect(-0.55, -0.12, 1.1, 0.06); c.restore();
  }) },
  "simple-eco-friendly": { ink: "pine", draw: (c, cut) => { carton(c); cut(() => { c.fillRect(-0.62, -0.47, 1.24, 0.045); c.beginPath(); c.moveTo(0, 0.52); c.bezierCurveTo(-0.5, 0.4, -0.4, -0.12, 0.02, -0.26); c.bezierCurveTo(0.42, -0.02, 0.46, 0.4, 0, 0.52); c.fill(); }); stroke(c, 0.045, [[0, 0.6], [0.02, 0.0]]); } },
  "simple-eco-friendly:2": { ink: "red", draw: (c, cut) => { carton(c); cut(() => { c.fillRect(-0.62, -0.47, 1.24, 0.045); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -0.42 + i * 0.28, y = -0.24 + j * 0.28; if ((i + j) % 2) disc(c, x, y, 0.09); else star(c, x, y, 0.15, 0.4); } stroke(c, 0.04, [[-0.3, -0.78], [-0.36, -0.56]]); stroke(c, 0.04, [[0, -0.78], [0, -0.56]]); stroke(c, 0.04, [[0.3, -0.78], [0.36, -0.56]]); }); } },
  "disease-cues": { ink: "plum", draw: (c, cut) => { disc(c, 0, 0, 0.56); for (let i = 0; i < 12; i++) turned(c, (i * Math.PI) / 6, () => { c.fillRect(-0.04, -0.84, 0.08, 0.4); oval(c, 0, -0.86, 0.13, 0.085); }); cut(() => { disc(c, -0.2, -0.18, 0.14); disc(c, 0.22, 0, 0.1); disc(c, -0.06, 0.26, 0.09); disc(c, 0.12, -0.32, 0.06); }); } },
  "marketing-by-design": { ink: "ochre", draw: (c, cut) => {
    c.beginPath(); c.moveTo(-0.86, 0.06); c.bezierCurveTo(-0.84, -0.6, -0.2, -0.84, 0.3, -0.72); c.bezierCurveTo(0.82, -0.6, 1, -0.16, 0.86, 0.16); c.bezierCurveTo(0.74, 0.44, 0.3, 0.2, 0.18, 0.4); c.bezierCurveTo(0.08, 0.6, 0.34, 0.76, 0, 0.82); c.bezierCurveTo(-0.48, 0.88, -0.88, 0.54, -0.86, 0.06); c.fill();
    cut(() => { disc(c, -0.52, 0.02, 0.14); disc(c, -0.24, -0.4, 0.14); disc(c, 0.2, -0.46, 0.14); disc(c, 0.58, -0.18, 0.14); oval(c, -0.3, 0.48, 0.17, 0.12, 0.5); });
  } },
  serendipity: { ink: "pine", draw: (c, cut) => {
    const leaf = (f: () => void) => { for (let i = 0; i < 4; i++) turned(c, (i * Math.PI) / 2 + Math.PI / 4, f); };
    c.beginPath(); c.moveTo(-0.02, 0.05); c.quadraticCurveTo(0.12, 0.6, 0.5, 0.9); c.lineWidth = 0.1; c.lineCap = "round"; c.stroke();
    leaf(() => { c.beginPath(); c.moveTo(0, -0.02); c.bezierCurveTo(-0.66, -0.36, -0.54, -0.98, -0.2, -0.94); c.quadraticCurveTo(-0.04, -0.92, 0, -0.76); c.quadraticCurveTo(0.04, -0.92, 0.2, -0.94); c.bezierCurveTo(0.54, -0.98, 0.66, -0.36, 0, -0.02); c.fill(); });
    cut(() => leaf(() => form(c, [[-0.028, -0.12], [0, -0.62], [0.028, -0.12]])));
  } },
  "constructive-choice": { ink: "red", draw: (c, cut) => {
    board(c, -0.08, -0.94, 0.16, 1.88, 0.05);
    form(c, [[-0.5, -0.74], [0.56, -0.74], [0.88, -0.48], [0.56, -0.22], [-0.5, -0.22]]); form(c, [[0.5, -0.06], [-0.56, -0.06], [-0.88, 0.2], [-0.56, 0.46], [0.5, 0.46]]);
    cut(() => { c.fillRect(-0.3, -0.52, 0.76, 0.08); c.fillRect(-0.46, 0.16, 0.76, 0.08); });
  } },
  "ad-skepticism": { ink: "ochre", draw: (c, cut) => turned(c, -0.18, () => {
    form(c, [[-0.5, -0.2], [0.44, -0.66], [0.44, 0.66], [-0.5, 0.24]]); board(c, -0.84, -0.22, 0.4, 0.46, 0.14); oval(c, 0.46, 0, 0.15, 0.7); form(c, [[-0.5, 0.2], [-0.2, 0.3], [-0.1, 0.78], [-0.36, 0.8]]);
    cut(() => { oval(c, 0.47, 0, 0.075, 0.54); c.fillRect(-0.5, -0.2, 0.045, 0.44); });
    stroke(c, 0.08, [[0.74, -0.3], [0.92, -0.4]]); stroke(c, 0.08, [[0.78, 0.0], [0.98, 0.0]]); stroke(c, 0.08, [[0.74, 0.3], [0.92, 0.4]]);
  }) },
  "strategic-personalities": { ink: "plum", draw: (c, cut) => {
    c.beginPath(); c.moveTo(-0.5, 0.58); c.bezierCurveTo(-0.5, 0.2, -0.12, 0.1, -0.1, -0.16); c.bezierCurveTo(-0.26, -0.06, -0.4, 0.08, -0.56, 0.06); c.bezierCurveTo(-0.78, 0.02, -0.74, -0.2, -0.62, -0.3); c.bezierCurveTo(-0.5, -0.42, -0.4, -0.62, -0.2, -0.7); c.lineTo(-0.16, -0.94); c.lineTo(0.06, -0.74); c.bezierCurveTo(0.5, -0.66, 0.66, -0.2, 0.52, 0.58); c.closePath(); c.fill();
    board(c, -0.66, 0.66, 1.32, 0.26, 0.07);
    cut(() => { disc(c, -0.22, -0.42, 0.065); c.beginPath(); c.moveTo(0.16, -0.56); c.bezierCurveTo(0.42, -0.4, 0.46, 0, 0.36, 0.44); c.lineWidth = 0.06; c.stroke(); });
  } },
  "data-quality": { ink: "red", draw: (c, cut) => turned(c, -0.5, () => { disc(c, 0, -0.26, 0.66); board(c, -0.12, 0.36, 0.24, 0.62, 0.1); cut(() => { disc(c, 0, -0.26, 0.49); c.fillRect(-0.14, 0.46, 0.28, 0.045); }); turned(c, 0.5, () => { stroke(c, 0.13, [[-0.1, -0.26], [0.06, -0.08], [0.4, -0.46]]); }); }) },
  "vertical-tacit-collusion": { ink: "ochre", draw: (c, cut) => {
    form(c, [[-0.62, -0.2], [0.62, -0.2], [0.84, 0.46], [-0.84, 0.46]]); board(c, -0.92, 0.5, 1.84, 0.36, 0.05); board(c, -0.3, -0.84, 0.86, 0.46, 0.07); c.fillRect(0.06, -0.44, 0.14, 0.3);
    cut(() => { board(c, -0.2, -0.74, 0.66, 0.26, 0.04); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) board(c, -0.5 + i * 0.27, -0.06 + j * 0.23, 0.17, 0.13, 0.03); board(c, -0.16, 0.63, 0.32, 0.09, 0.04); });
  } },
  "complexity-visual-design": { ink: "plum", draw: (c, cut) => {
    form(c, [[-0.05, -0.96], [0.05, -0.96], [0.4, -0.66], [-0.4, -0.66]]); board(c, -0.86, -0.7, 1.72, 1.5, 0.05);
    cut(() => board(c, -0.68, -0.52, 1.36, 1.14, 0.02)); cut(() => form(c, [[-0.13, -0.72], [0, -0.85], [0.13, -0.72]]));
    disc(c, 0.3, -0.2, 0.18); form(c, [[-0.62, 0.56], [-0.24, -0.08], [0.02, 0.3], [0.2, 0.1], [0.62, 0.56]]);
  } },
  "ai-assisted-shopping": { ink: "pine", draw: (c, cut) => {
    ring(c, 0, -0.4, 0.33, 0.1, Math.PI, 0); c.fillRect(-0.38, -0.42, 0.1, 0.2); c.fillRect(0.28, -0.42, 0.1, 0.2); form(c, [[-0.62, -0.3], [0.62, -0.3], [0.76, 0.88], [-0.76, 0.88]]);
    cut(() => { disc(c, -0.24, 0.16, 0.11); disc(c, 0.24, 0.16, 0.11); ring(c, 0, 0.3, 0.24, 0.07, 0.45, Math.PI - 0.45); });
  } },
  // a paper that has no sign of its own yet
  "": { ink: "red", draw: (c, cut) => turned(c, -0.08, () => {
    board(c, -0.74, -0.8, 1.48, 1.6, 0.04);
    cut(() => { c.fillRect(-0.58, -0.62, 1.16, 0.22); board(c, -0.58, -0.26, 0.54, 0.46, 0.02); for (let i = 0; i < 3; i++) c.fillRect(0.08, -0.24 + i * 0.17, 0.5, 0.07); for (let i = 0; i < 3; i++) c.fillRect(-0.58, 0.32 + i * 0.15, 1.16, 0.06); });
  }) },

  /* ---------- the parts of the other pages ---------- */
  teaching: { ink: "pine", draw: (c, cut) => {
    form(c, [[-0.98, -0.62], [0, -0.42], [0.98, -0.62], [0.98, 0.6], [0, 0.82], [-0.98, 0.6]]);
    cut(() => { c.fillRect(-0.022, -0.44, 0.044, 1.26); for (let i = 0; i < 4; i++) { stroke(c, 0.05, [[-0.8, -0.34 + i * 0.24], [-0.18, -0.21 + i * 0.24]]); stroke(c, 0.05, [[0.18, -0.21 + i * 0.24], [0.8, -0.34 + i * 0.24]]); } });
  } },
  awards: { ink: "ochre", draw: (c, cut) => {
    ring(c, -0.52, -0.42, 0.26, 0.12); ring(c, 0.52, -0.42, 0.26, 0.12);
    c.beginPath(); c.moveTo(-0.54, -0.84); c.lineTo(0.54, -0.84); c.bezierCurveTo(0.54, -0.1, 0.34, 0.2, 0.1, 0.28); c.lineTo(0.1, 0.56); c.lineTo(-0.1, 0.56); c.lineTo(-0.1, 0.28); c.bezierCurveTo(-0.34, 0.2, -0.54, -0.1, -0.54, -0.84); c.fill();
    board(c, -0.4, 0.54, 0.8, 0.34, 0.05); cut(() => star(c, 0, -0.4, 0.3, 0.4));
  } },
  comments: { ink: "red", draw: (c, cut) => { board(c, -0.92, -0.76, 1.84, 1.2, 0.3); form(c, [[-0.46, 0.4], [-0.1, 0.4], [-0.56, 0.92]]); cut(() => { disc(c, -0.42, -0.16, 0.13); disc(c, 0, -0.16, 0.13); disc(c, 0.42, -0.16, 0.13); }); } },
  cv: { ink: "red", draw: (c, cut) => {                                                              // a book sewn with thread, its title on a strip
    board(c, -0.66, -0.92, 1.32, 1.84, 0.03);
    cut(() => { c.fillRect(-0.5, -0.74, 0.3, 0.98); c.fillRect(0.4, -0.92, 0.035, 1.84); for (let i = 0; i < 4; i++) c.fillRect(0.4, -0.62 + i * 0.41, 0.3, 0.035); });
    c.fillRect(-0.4, -0.62, 0.1, 0.12); c.fillRect(-0.4, -0.42, 0.1, 0.12); c.fillRect(-0.4, -0.22, 0.1, 0.12); c.fillRect(-0.4, -0.02, 0.1, 0.12);
  } },
  contact: { ink: "sun", draw: (c) => disc(c, 0, 0, 0.96) },                                         // the sun behind the school, the moon at night
};

export const signOf = (id: string): Sign => SIGNS[id] ?? SIGNS[""];
/** The signs that take turns for one paper. */
export const turnsOf = (id: string): string[] => (SIGNS[`${id}:2`] ? [id, `${id}:2`] : [id]);

/** Draws a sign into a square canvas; `cuts` false leaves its outer form whole. */
export function carve(c: C, name: string, side: number, span: number, cuts = true) {
  c.save();
  c.translate(side / 2, side / 2);
  c.scale(side / 2 / span, side / 2 / span);
  c.fillStyle = c.strokeStyle = "#000";
  signOf(name).draw(c, (f) => {
    if (!cuts) return;
    c.save();
    c.globalCompositeOperation = "destination-out";
    f();
    c.restore();
  });
  c.restore();
}
