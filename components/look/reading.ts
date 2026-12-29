/* WHICH ONE IS READ. The thing at the side follows the paper that somebody reads, and every theme asks here which one that is, so that it is worked out once.
   One reads at a line of the window; `high` is its place, and the theme chooses it. A page ends before its last papers have come up to that line, so in the
   last stretch the line goes down to them. Of papers side by side the left one is read first and then, as the page goes on, the next.
   scripts/themes/turns.py scrolls through the list in every theme and refuses a paper that never had its turn. */
const part = (v: number) => Math.min(1, Math.max(0, v));

/** the line, in pixels of the window; `last` is the last thing of the list */
export function readingLine(high: number, last?: DOMRect) {
  const all = document.documentElement.scrollHeight - innerHeight, left = all - scrollY;
  if (!last || all <= 40) return high;
  const near = part(1 - left / Math.min(innerHeight * 0.6, all)), low = last.top + last.height * 0.8 - left; // where the last one is when the page is at its end
  return high + (Math.max(high, low) - high) * near;
}

export function readNow<T extends Element>(list: Iterable<T>, high: number): T | null {
  const all = [...list].map((e) => ({ e, r: e.getBoundingClientRect() })).filter((o) => o.r.height);
  if (!all.length) return null;
  const line = readingLine(high, all[all.length - 1].r), off = (r: DOMRect) => (r.top > line ? r.top - line : r.bottom < line ? line - r.bottom : 0);
  const best = all.reduce((a, b) => (off(b.r) < off(a.r) ? b : a)), row = all.filter((o) => Math.abs(o.r.top - best.r.top) < 8);
  return row[Math.min(row.length - 1, Math.floor(part((line - best.r.top) / best.r.height) * row.length))].e;
}
