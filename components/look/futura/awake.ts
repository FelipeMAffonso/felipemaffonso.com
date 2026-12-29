/* What keeps the one canvas of a theme alive, for the two themes of letters and of forms. It starts the drawing again when the browser stopped it (a tab that
   comes back, a canvas that was taken away and given back, a window that had no size), and it measures itself: when fewer than 50 pictures a second
   come, it draws fewer points until they do. */

const POINTS = [7e6, 3.6e6, 2.1e6, 1.2e6]; // how many points the canvas may have, from fine to coarse
const SLOW = 20.5; // ms between two pictures; more than this, again and again, is too slow

export type Size = { w: number; h: number; d: number };

export function keepAwake(el: HTMLCanvasElement, draw: (g: CanvasRenderingContext2D, ms: number, size: Size) => void): () => void {
  const g = el.getContext("2d")!;
  let size: Size = { w: 0, h: 0, d: 1 }, ratio = 0, level = 0, raf = 0, before = 0, slow = 0, seen = 0, told = false;
  const measure = () => {
    const w = innerWidth, h = innerHeight;
    ratio = devicePixelRatio || 1;
    if (!w || !h) return void (size = { w: 0, h: 0, d: 1 });
    const d = Math.min(ratio, 2, Math.sqrt(POINTS[level] / (w * h)));
    el.width = Math.round(w * d); el.height = Math.round(h * d);
    size = { w, h, d: el.width / w };
  };
  const frame = (ms: number) => {
    raf = requestAnimationFrame(frame);
    if (innerWidth !== size.w || innerHeight !== size.h || devicePixelRatio !== ratio) measure();
    if (!size.w) return;
    const gap = ms - before;
    before = ms;
    if (gap < 250) {
      seen++;
      if (gap > SLOW) slow++;
      if (seen === 45) {
        if (slow > 26 && level < POINTS.length - 1) { level++; measure(); }
        seen = slow = 0;
      }
    }
    // the canvas is told its scale in every picture: a canvas that the browser gave back has forgotten it
    g.setTransform(size.d, 0, 0, size.d, 0, 0);
    try { draw(g, ms, size); } catch (e) {
      g.reset?.();
      if (!told) { told = true; console.error(e); }
    }
  };
  const start = () => {
    cancelAnimationFrame(raf);
    before = 0; seen = slow = 0;
    raf = requestAnimationFrame(frame);
  };
  const back = () => { if (!document.hidden) start(); };
  start();
  el.addEventListener("contextrestored", start);
  document.addEventListener("visibilitychange", back);
  addEventListener("pageshow", back);
  return () => {
    cancelAnimationFrame(raf);
    el.removeEventListener("contextrestored", start);
    document.removeEventListener("visibilitychange", back);
    removeEventListener("pageshow", back);
  };
}

/** The words that went away for the next page stand again when that page does not come, and when the visitor comes back to a page that was left. */
export function comeBack(gone: string, mark: string) {
  const again = () => {
    document.querySelectorAll(`.${gone}`).forEach((e) => e.classList.remove(gone));
    delete document.documentElement.dataset[mark];
  };
  addEventListener("pageshow", (e) => { if (e.persisted) again(); });
  return again;
}
