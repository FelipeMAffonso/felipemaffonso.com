"use client";

import { useEffect, useMemo, useState } from "react";
import { art, ready } from "./art";
import { Reel } from "./Reel";

/** The three movements of somebody: how he rests, how he greets and how he blinks. */
export type Moves = { rest: string; greet: string; blink: string };
export const movesOf = (id: string): Moves => ({ rest: `rest-${id}`, greet: `greet-${id}`, blink: `blink-${id}` });
export const PROFESSOR: Moves = { rest: "prof-rest", greet: "prof-greet", blink: "prof-blink" };
/** No hand is ever seen in the portrait: nothing may lie over its frame (Felipe, Dec 27, 2026). Pressed, he blinks. */
export const PORTRAIT: Moves = { rest: "portrait-rest", greet: "portrait-blink", blink: "portrait-blink" };

/** Somebody who never stands still. He plays his rest as a loop; after two to four rounds he blinks. The blink is painted in the pose of the first
    drawing of the rest and comes exactly where the loop begins again, so the eyes are always in their place. When he greets, he does it once.
    `from`: the drawing at which his loop begins, so that neighbors do not move in step. */
export function Character({ moves, from = 0, greets, onEnd, little }: { moves: Moves; from?: number; greets?: boolean; onEnd?: () => void; little?: boolean }) {
  const { rest, greet, blink } = moves, n = art(rest)?.n ?? 1, start = from % n;
  const [{ turn, shut }, setNow] = useState({ turn: 0, shut: false });
  const lids = !little && !!art(blink);
  const order = useMemo(() => {
    const once = art(rest)?.order ?? Array.from({ length: n }, (_, i) => i), rounds = 2 + ((turn * 2 + start) % 3), all = Array.from({ length: rounds }, () => once).flat();
    return turn ? all : all.slice(start);
  }, [turn, start, n, rest]);
  useEffect(() => { if (lids) void ready(blink); }, [lids, blink]);
  if (greets && art(greet)) return <Reel key="greet" name={greet} like={rest} once onEnd={onEnd} />;
  if (!lids) return <Reel key="rest" name={rest} from={start} little={little} />;
  if (shut) return <Reel key={`blink-${turn}`} name={blink} like={rest} once onEnd={() => setNow({ turn: turn + 1, shut: false })} />;
  return <Reel key={`rest-${turn}`} name={rest} order={order} once onEnd={() => setNow({ turn, shut: true })} />;
}
