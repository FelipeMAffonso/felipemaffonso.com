"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useSound } from "@/lib/sound";
import { art, ready } from "./art";
import { Reel } from "./Reel";
import { castOf, turned, type Actor, type Place } from "./rooms";

/* The small scene on Contact. The telephone rests with its receiver on the prongs, and he rests. It rings, catches the receiver and holds it out to him; in the
   same picture he has it at his ear and the prongs are empty; he talks and laughs, and the telephone laughs with him; he gives it back and it lies on the
   prongs again. So there is one receiver in every picture. After some seconds it rings again, and a press on one of the two goes on to the next part at once. */

const times = (list: [drawing: number, long: number][]) => list.flatMap(([d, n]) => Array<number>(n).fill(d));
const ALONE = "rest-page-contact", ASKS = "greet-page-contact", HEARS = "listen-page-contact", TALKS = "prof-phone";
/** Of the greeting the 6th drawing (the receiver flies without its cord) and the 12th (the edge of the sheet cuts it) are never shown. */
const RINGS = times([[0, 2], [1, 2], [2, 2], [1, 2], [0, 2], [2, 2], [3, 3], [4, 4], [6, 4], [7, 3], [8, 4], [9, 4], [10, 7]]);
const HANGS = times([[10, 3], [12, 4], [13, 4], [14, 7], [15, 9]]);
const RESTS = Array.from({ length: 80 }, (_, i) => i % 16);
type Part = "rests" | "rings" | "talks" | "hangs";
const NEXT: Record<Part, Part> = { rests: "rings", rings: "talks", talks: "hangs", hangs: "rests" };

/** Are all four drawn? Until then each of the two does what he does alone. */
export const canCall = () => [ALONE, ASKS, HEARS, TALKS].every((n) => art(n));

const at = ([x, y, tall]: Place, k: "b" | "s") => ({ [`--${k}x`]: x, [`--${k}y`]: y, [`--${k}t`]: tall });

export function Call({ near }: { near: boolean }) {
  const { play } = useSound(), [part, setPart] = useState<Part>("rests"), [n, setN] = useState(0), busy = useRef(false), is = useRef<Part>("rests"), here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const go = useCallback((from: Part) => {
    if (busy.current || from !== is.current) return; // the first ring's clock comes too late when somebody has pressed before
    busy.current = true;
    const to = NEXT[from];
    // the next drawings are here before the two change, and both change in the same picture; until then the last drawing stays
    void Promise.all((to === "rings" ? [ASKS] : to === "talks" ? [HEARS, TALKS] : []).map(ready)).then(() => {
      busy.current = false;
      if (!here.current) return;
      is.current = to;
      if (to === "rings") { void ready(HEARS); void ready(TALKS); }
      setPart(to);
      setN((v) => v + 1);
    });
  }, []);
  // the first ring comes soon after the page has opened
  useEffect(() => {
    if (!near) return;
    const t = setTimeout(() => go("rests"), 1300);
    return () => clearTimeout(t);
  }, [near, go]);
  const press = () => { play("toggle"); go(part); };
  const cast = castOf("contact", true);
  const box = (a: Actor, name: string, reel: React.ReactNode) => (
    <div key={a.key} className="ct-actor" data-phone={a.small ? "" : undefined} data-turned={turned(name, a.looks) ? "" : undefined} data-call={part} style={{ ...at(a.big, "b"), ...(a.small ? at(a.small, "s") : {}) } as CSSProperties}>
      {near && reel}
      <span className="ct-hit" onClick={press} />
      {a.main && <span className="ct-face" data-ct-face="" />}
    </div>
  );
  const end = () => go(part), talks = part === "talks";
  return cast.map((a) => {
    if (a.key === "he") return box(a, talks ? TALKS : a.moves.rest, talks ? <Reel key={`talks-${n}`} name={TALKS} like={a.moves.rest} once /> : <Reel key="rests" name={a.moves.rest} from={6} />);
    const name = part === "rests" ? ALONE : talks ? HEARS : ASKS;
    return box(a, name, <Reel key={`${part}-${n}`} name={name} like={ALONE} order={part === "rests" ? RESTS : part === "rings" ? RINGS : part === "hangs" ? HANGS : undefined} once onEnd={end} />);
  });
}
