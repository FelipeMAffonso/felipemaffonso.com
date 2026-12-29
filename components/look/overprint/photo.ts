/* His photo in three inks. Each ink is a film of dots with its own angle; it slides in from its own side and never lies quite on its place. */
import { clamp } from "./letters";
import { INK, type Rgb } from "./press";

const SIDE = 900, SRC = "/looks/futura/portrait.webp"; // the one picture of him without the room behind him; scripts/themes/futura/portrait.py makes it
type Films = { paper: HTMLCanvasElement; inks: HTMLCanvasElement[] };
let films: Films | null = null, asked: Promise<void> | null = null;
const rest = () => new Promise((done) => setTimeout(done, 0));

/** Fetches the photo and makes its films, once, in pieces short enough that the page before goes on moving. */
export const fetchPhoto = () => (asked ??= make().catch((e) => { asked = null; throw e; }));

async function make() {
  const img = new Image();
  img.src = SRC;
  await img.decode();
  const n = SIDE, canvas = () => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
  const g = canvas().getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data, light = new Float32Array(n * n), there = new Uint8Array(n * n);
  await rest();
  for (let j = 0, q = 0; j < n; j++) {
    const v = j / n;
    for (let i = 0; i < n; i++, q++) {
      let a = d[q * 4 + 3];
      // his shoulders are bitten at both sides, as the letters are
      if (v > 0.55) for (const [cx, rx] of [[0, 0.17], [1, 0.15]]) { const e = Math.hypot((i / n - cx) / rx, (v - 0.9) / 0.3); if (e < 1.01) a *= clamp((e - 0.99) * 50); }
      there[q] = a;
      light[q] = (d[q * 4] * 0.3 + d[q * 4 + 1] * 0.59 + d[q * 4 + 2] * 0.11) / 255;
    }
  }
  // the photo ends in the middle of his hair: a round line in place of the straight edge
  const low = Math.round(n * 0.085);
  let left = n, right = 0;
  for (let i = 0; i < n; i++) if (there[low * n + i] > 128) { left = Math.min(left, i); right = Math.max(right, i); }
  for (let j = 0; j < low; j++) { const half = ((right - left) / 2) * Math.sqrt(1 - (1 - (j + 1) / low) ** 2.4), c = (left + right) / 2; for (let i = 0; i < n; i++) there[j * n + i] *= clamp(half - Math.abs(i - c) + 0.5); }
  const film = (rgb: Rgb, fill: (o: Uint8ClampedArray) => void) => {
    const c = canvas(), x = c.getContext("2d")!, o = x.createImageData(n, n);
    for (let q = 0; q < o.data.length; q += 4) { o.data[q] = rgb[0]; o.data[q + 1] = rgb[1]; o.data[q + 2] = rgb[2]; }
    fill(o.data);
    x.putImageData(o, 0, 0);
    return c;
  };
  /** dots on a turned grid: large where the photo is dark */
  const dots = (rgb: Rgb, angle: number, pitch: number, dark: (l: number) => number) => film(rgb, (o) => {
    const k = (2 * Math.PI) / pitch, c = Math.cos(angle) * k, s = Math.sin(angle) * k, table = (f: number) => { const co = new Float32Array(n), si = new Float32Array(n); for (let i = 0; i < n; i++) { co[i] = Math.cos(i * f); si[i] = Math.sin(i * f); } return [co, si]; };
    const [cc, cs] = table(c), [sc, ss] = table(s);
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
      if (there[q] < 8) continue;
      const spot = 0.5 + 0.25 * (cc[i] * sc[j] - cs[i] * ss[j] + sc[i] * cc[j] + ss[i] * cs[j]);
      o[q * 4 + 3] = clamp((clamp(dark(1 - light[q])) - (1 - spot) * 0.96 - 0.02) * 5 + 0.5) * there[q];
    }
  });
  const paper = film([255, 253, 246], (o) => { for (let q = 0; q < there.length; q++) o[q * 4 + 3] = there[q]; });
  await rest();
  const inks: HTMLCanvasElement[] = [];
  for (const [ink, angle, pitch, dark] of [["O", 0.26, 6.6, (l: number) => l * 1.12 + 0.02], ["P", 1.31, 6.6, (l: number) => l * 1.34 - 0.3], ["B", 0.785, 5.8, (l: number) => l * 1.7 - 0.72]] as const) {
    inks.push(dots(INK.day[ink], angle, pitch, dark));
    await rest();
  }
  films = { paper, inks };
}

/** The photo ends in a straight cut, so he stands behind a long tube, bitten at its left end, which goes out of the window at the right. */
function stand(g: CanvasRenderingContext2D, b: Box, w: number, ink: Rgb, away: number) {
  const H = b.height * 0.105, x = b.left - b.width * 0.07 + away, y = b.top + b.height - H + 8, end = Math.max(w, b.left + b.width) + 60 + away, r = H * 0.3;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(end, y);
  g.lineTo(end, y + H + 1);
  g.lineTo(x, y + H + 1);
  g.ellipse(x, y + H / 2, r, H / 2, 0, Math.PI / 2, -Math.PI / 2, true);
  g.closePath();
  g.fillStyle = `rgb(${ink[0]} ${ink[1]} ${ink[2]})`;
  g.fill();
}

type Box = { left: number; top: number; width: number; height: number };
const WAY = [[-1.1, 0], [0.2, 1.2], [1.2, 0]], REST = [[-5, 3], [6, -4], [0, 0]];
export function makePhoto() {
  const at = [0, 0, 0], speed = [0, 0, 0];
  let last: Box | null = null;
  return {
    // each ink slides to its place in about 0.7 s, goes a little too far and comes back
    step(dt: number, on: boolean) { at.forEach((f, i) => { speed[i] += (((on ? 1 : 0) - f) * (64 - i * 10) - speed[i] * 11) * dt; at[i] += speed[i] * dt; }); },
    print(g: CanvasRenderingContext2D, box: Box | null, w: number, h: number, time: number, night: boolean, hand: { x: number; y: number } | null) {
      const b = box?.width ? (last = box) : last;
      if (!films || !b || at[0] < 0.01) return;
      const near = clamp(at[0] * 2 - 1);
      g.globalAlpha = near;
      g.drawImage(films.paper, b.left, b.top, b.width, b.height);
      g.globalCompositeOperation = "multiply";
      g.globalAlpha = night ? near : 1;
      films.inks.forEach((film, i) => {
        const a = 1 - at[i];
        g.drawImage(film, b.left + WAY[i][0] * a * w * 0.7 + REST[i][0] * (1 + Math.sin(time * 0.5 + i * 2)) + (hand ? (hand.x / w - 0.5) * (i - 1) * 16 : 0),
          b.top + WAY[i][1] * a * h * 0.8 + REST[i][1] * (1 + Math.cos(time * 0.43 + i)) + (hand ? (hand.y / h - 0.5) * (i - 1) * 12 : 0), b.width, b.height);
      });
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      stand(g, b, w, INK[night ? "night" : "day"].G, (1 - at[1]) * w + 8 * Math.sin(time * 0.31));
    },
  };
}
