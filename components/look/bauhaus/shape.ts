import type { Kind } from "./players";

/** A player's outline around 0, 0, at its size, not yet turned. */
export function outline(g: CanvasRenderingContext2D, kind: Kind, w: number, h: number) {
  g.beginPath();
  if (kind === "board") g.rect(-w / 2, -h / 2, w, h);
  else if (kind === "disc") g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7);
  else if (kind === "half") { g.ellipse(0, h / 2, w / 2, h, 0, Math.PI, 0); g.closePath(); }
  else if (kind === "leaf") { g.moveTo(-w / 2, h / 2); g.bezierCurveTo(-w / 2, -h * 0.2, -w * 0.2, -h / 2, w / 2, -h / 2); g.bezierCurveTo(w / 2, h * 0.2, w * 0.2, h / 2, -w / 2, h / 2); g.closePath(); }
  else if (kind === "arc") { g.ellipse(0, h / 2, w / 2, h, 0, Math.PI, 0); g.ellipse(0, h / 2, w * 0.36, h * 0.72, 0, 0, Math.PI, true); g.closePath(); }
  else if (kind === "quarter") { g.moveTo(-w / 2, w / 2); g.arc(-w / 2, w / 2, w, -Math.PI / 2, 0); g.closePath(); }
  else { g.moveTo(-w / 2, h / 2); g.lineTo(0, -h / 2); g.lineTo(w / 2, h / 2); g.closePath(); }
}
