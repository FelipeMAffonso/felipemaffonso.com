"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { art, DRAWING, isReady, ready, smallOf } from "./art";
import { Reel } from "./Reel";

/* The mascot of a paper (docs/themes/THINGS.md): one thing with a small movement where it stands, and nothing else happens. A paper that compares two things has two
   mascots, which take turns in the same place. */

const TURN = 5000, STEP = DRAWING * 1000;
/** The four drawings of a change: down, further down, up again, a little too high. The other one is there from the third on. */
const SQUASH = ["scale(1.05, .89)", "scale(1.13, .7)", "scale(1.08, .84)", "scale(.96, 1.06)"];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Until a paper's own mascot is painted the folded newspaper stands there, and until that is painted the page's own paper. */
const standsFor = (id: string) => [id, "plain", "page-publications"].find((n) => art(`rest-${n}`)) ?? id;
const mascotsOf = (id: string) => { const n = standsFor(id); return [`rest-${n}`, `two-${n}`].filter(art); };
/** Whose turn it is. Card and stage read the same clock, so they always show the same one; the clock of a paper begins when somebody comes to it. */
const since = new Map<string, number>(), runs = (id: string) => performance.now() - (since.get(id) ?? 0);
export const mascotNow = (id: string) => { const all = mascotsOf(id); return all[Math.floor(runs(id) / TURN) % all.length]; };
/** Somebody comes to this paper or opens it: whoever stands there now has his whole time from this moment. */
export const stays = (id: string) => { const n = mascotsOf(id).indexOf(mascotNow(id)); since.set(id, performance.now() - Math.max(0, n) * TURN); };

export function Mascot({ id, from = 0, little, pressed = 0 }: { id: string; from?: number; little?: boolean; /** counts the presses; each one is a squash */ pressed?: number }) {
  const all = useMemo(() => mascotsOf(id), [id]), box = useRef<HTMLSpanElement>(null), [name, setName] = useState(() => mascotNow(id)), shown = useRef(name);
  const squash = useCallback((then?: () => void) => {
    if (!box.current) { then?.(); return 0; }
    if (calm()) { box.current.animate([{ transform: "none" }, { transform: "scale(1.015, .97)" }, { transform: "none" }], { duration: 420, easing: "ease-in-out" }); then?.(); return 0; }
    box.current.animate([...SQUASH, "none"].map((transform, i) => ({ transform, offset: i / 4, easing: "steps(1)" })), 4 * STEP);
    return then ? window.setTimeout(then, 2 * STEP) : 0;
  }, []);
  useEffect(() => {
    if (all.length < 2) return;
    // the small drawings decide, on the card and on the stage; the stage shows them until its large ones are here
    const file = (n: string) => (art(n)?.small ? smallOf(n) : n);
    for (const n of all) { void ready(file(n)); if (!little) void ready(n); }
    let clock = 0, swap = 0, gone = false;
    const now = () => {
      const to = mascotNow(id);
      if (document.hidden || to === shown.current) return;
      void ready(file(to)).then(() => {
        if (gone || to === shown.current || to !== mascotNow(id) || !isReady(file(to))) return;
        shown.current = to;
        clearTimeout(swap);
        swap = squash(() => setName(to));
      });
    };
    const next = () => { clock = window.setTimeout(() => { now(); next(); }, TURN - (runs(id) % TURN) + 20); };
    next();
    document.addEventListener("visibilitychange", now);
    return () => { gone = true; clearTimeout(clock); clearTimeout(swap); document.removeEventListener("visibilitychange", now); };
  }, [all, id, little, squash]);
  useEffect(() => { if (pressed) squash(); }, [pressed, squash]);
  if (!name) return null;
  // how wide it gets for each pixel of its height, for a card that is narrower than its mascot
  const wide = Math.max(...all.flatMap((n) => art(n)?.reach?.slice(0, 2) ?? [0.4])) * 2;
  return <span ref={box} className="ct-mascot" style={{ "--wide": wide.toFixed(3) } as CSSProperties}><Reel key={name} name={name} like={all[0]} from={from} little={little} /></span>;
}
