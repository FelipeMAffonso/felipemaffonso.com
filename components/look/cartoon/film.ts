/* The film, drawn on one canvas over the page: 6 to 10 pale marks in every picture, 12 pictures a second, and the black circle between two pages.
   Every picture is new, so nothing has to be fetched and no loop is ever seen. It only makes the page darker, by a little. */

export type Hole = { x: number; y: number; r: number; dim: number };
const INK = "20, 11, 5";
let canvas: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null;
let hole: Hole | null = null, raf = 0, last = 0, marks: { path: Path2D; speck: boolean; dark: number }[] = [], ragged: number[] = [];
/** No marks on the page of the CV: they would lie on the document. */
let marked = true;
export const setMarks = (on: boolean) => { marked = on; if (canvas) setHole(hole); };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** One picture's marks: specks of 1 to 4 pixels and hairs of 5 to 40. Most are hardly there; now and then one is really dark. */
function newMarks(w: number, h: number) {
  const n = marked ? Math.round(rnd(6, 10) * Math.min(1, 0.45 + w / 2600)) : 0;
  marks = [];
  for (let i = 0; i < n; i++) {
    const p = new Path2D(), x = rnd(0, w), y = rnd(0, h), speck = Math.random() < 0.62;
    if (speck) p.ellipse(x, y, rnd(0.7, 2.6), rnd(0.6, 1.7), rnd(0, 3), 0, 7);
    else {
      const long = rnd(7, 46), turn = rnd(0, 6.3), bend = rnd(-0.7, 0.7) * long;
      p.moveTo(x, y);
      p.quadraticCurveTo(x + (Math.cos(turn) * long) / 2 - Math.sin(turn) * bend, y + (Math.sin(turn) * long) / 2 + Math.cos(turn) * bend, x + Math.cos(turn) * long, y + Math.sin(turn) * long);
    }
    marks.push({ path: p, speck, dark: Math.random() < 0.12 ? 0.55 : rnd(0.1, 0.26) });
  }
  // the edge of the circle is cut by hand, a little differently each time
  const a = rnd(0, 6.3), b = rnd(0, 6.3), c = rnd(0, 6.3);
  ragged = Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * 2 * Math.PI; return 1 + 0.011 * Math.sin(3 * t + a) + 0.008 * Math.sin(7 * t + b) + 0.004 * Math.sin(17 * t + c); });
}

function draw(now: number) {
  raf = 0;
  if (!canvas || !ctx || document.hidden) return;
  const w = canvas.width, h = canvas.height, fresh = now - last > pace();
  if (fresh) { last = now; newMarks(w, h); }
  if (fresh || hole || !marked) {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1.1;
    for (const m of marks) {
      ctx.fillStyle = ctx.strokeStyle = `rgba(${INK}, ${m.dark})`;
      if (m.speck) ctx.fill(m.path);
      else ctx.stroke(m.path);
    }
    if (hole) {
      const { x, y, r, dim } = hole, edge = new Path2D();
      if (r > 0.5) {
        ragged.forEach((k, i) => { const t = (i / 96) * 2 * Math.PI, R = r * k; edge[i ? "lineTo" : "moveTo"](x + Math.cos(t) * R, y + Math.sin(t) * R); });
        edge.closePath();
        if (dim > 0) { ctx.fillStyle = `rgba(11, 8, 6, ${dim})`; ctx.fill(edge); }
      }
      edge.rect(0, 0, w, h);
      ctx.fillStyle = "#0b0806";
      ctx.fill(edge, "evenodd");
    }
  }
  next();
}
let calm = false;
const pace = () => (calm ? 330 : 80);
let wait = 0;
/** At rest the canvas wakes only for its next picture, and on the page of the CV not at all; while the circle moves it is drawn with the screen. */
function next() {
  if (raf || !canvas || !(marked || hole)) return;
  if (hole) { raf = requestAnimationFrame(draw); return; }
  clearTimeout(wait);
  wait = window.setTimeout(() => { raf = requestAnimationFrame(draw); }, pace() - 14);
}

/** The circle for the next picture; null takes it away. */
export function setHole(h: Hole | null) {
  hole = h;
  if (!raf) { clearTimeout(wait); raf = requestAnimationFrame(draw); }
}

export function runFilm(el: HTMLCanvasElement) {
  canvas = el;
  ctx = el.getContext("2d");
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => { el.width = innerWidth; el.height = innerHeight; };
  const wake = () => { if (!document.hidden) next(); };
  size();
  next();
  addEventListener("resize", size);
  document.addEventListener("visibilitychange", wake);
  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    raf = 0;
    canvas = ctx = hole = null;
    removeEventListener("resize", size);
    document.removeEventListener("visibilitychange", wake);
  };
}
