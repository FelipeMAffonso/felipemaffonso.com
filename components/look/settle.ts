/* When a paper opens, the one before it closes, and the list above the pressed row gets shorter. This holds the pressed row where it was pressed while that
   happens. The site itself then brings the row under its bars, 0.3 seconds after the press; on a busy computer the list may still be changing at that moment and
   the row would end under the bars. So once the list has its height and the page stands still, this looks once more. */
/** `back` is true while a theme comes back after printing: the papers that stand open are not newly opened, and the reader stays where they were. */
export const printing = { back: false };

const HAND = ["wheel", "touchmove", "keydown"] as const;

export function settle(entry: HTMLElement): () => void {
  const from = performance.now();
  let raf = 0, before = "", same = 0, top = entry.getBoundingClientRect().top, y = scrollY, holds = true;
  const stop = () => { cancelAnimationFrame(raf); HAND.forEach((e) => removeEventListener(e, stop)); };
  const look = (ms: number) => {
    if (Math.abs(scrollY - y) > 1) holds = false; // the page is on its way under the bars
    if (holds) {
      const by = entry.getBoundingClientRect().top - top;
      if (Math.abs(by) > 0.5) { scrollBy({ top: by, behavior: "instant" }); y = scrollY; top = entry.getBoundingClientRect().top; }
    }
    const now = `${document.documentElement.scrollHeight} ${Math.round(scrollY)}`;
    same = now === before ? same + 1 : 0;
    before = now;
    if (same > 2 && ms - from > 420) {
      const bars = Math.max(0, ...[...document.querySelectorAll("nav, .pub-filter")].map((b) => b.getBoundingClientRect()).filter((b) => b.top <= 80 && b.height).map((b) => b.bottom));
      // the site's own rule, once more, for its way may have been stopped by the holding
      const b = entry.getBoundingClientRect();
      if (b.top < bars || b.bottom > innerHeight) entry.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      return stop();
    }
    if (ms - from < 4000) raf = requestAnimationFrame(look); else stop();
  };
  // whoever moves the page by hand wants to be somewhere else
  HAND.forEach((e) => addEventListener(e, stop, { passive: true }));
  raf = requestAnimationFrame(look);
  return stop;
}
