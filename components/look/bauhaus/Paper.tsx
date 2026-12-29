"use client";

import { useEffect, useRef, useState } from "react";
import { picturesOf, pressed, TURN } from "./book";
import { cast, PATHS } from "./players";

/* The picture of a paper in the list: the same fixed picture that stands on the stage. In a narrow window it grows above the text when the paper opens; a paper
   with two pictures shows them there in turn. */
export function Paper({ id, open }: { id: string; open: boolean }) {
  const box = useRef<HTMLSpanElement>(null), pictures = picturesOf(id), [turn, setTurn] = useState(0);

  useEffect(() => { pressed.at = performance.now(); }, [open]);
  useEffect(() => {
    if (!open || pictures.length < 2) { setTurn(0); return; }
    const clock = setInterval(() => setTurn((n) => (n + 1) % pictures.length), TURN * 1000);
    return () => clearInterval(clock);
  }, [open, pictures]);

  // the shapes of all pictures of this paper; one that is not in this picture has no size
  const names = pictures.length > 1 ? [...new Set(pictures.flatMap((c) => c.map((p) => p.who)))] : pictures[0].map((p) => p.who);
  return (
    <span ref={box} className={`bh-paper${open ? " is-open" : ""}`} aria-hidden="true">
      <svg viewBox="-6 -6 112 112">
        {names.map((who) => {
          const [kind, ink] = cast(who), here = pictures[turn].find((p) => p.who === who), p = here ?? pictures.flat().find((q) => q.who === who)!;
          return <path key={who} className={`bh-${ink}`} d={PATHS[kind]} style={{ transform: `translate(${(p.x * 100).toFixed(2)}px, ${(p.y * 100).toFixed(2)}px) rotate(${p.r.toFixed(1)}deg) scale(${here ? (p.w * 100).toFixed(2) : 0}, ${here ? (p.h * 100).toFixed(2) : 0})` }} />;
        })}
      </svg>
    </span>
  );
}
