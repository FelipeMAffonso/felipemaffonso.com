"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useSound } from "@/lib/sound";
import type { Page } from "../types";
import { art, dayAndNight, ready } from "./art";
import { Building } from "./Building";
import { Call, canCall } from "./Call";
import { Character } from "./Character";
import { Reel, useNear } from "./Reel";
import { castOf, wallOf, type Actor, type Place } from "./rooms";
import { useSaid, type Said } from "./said";
import { Theatre } from "./Theatre";

const at = ([x, y, tall]: Place, k: "b" | "s") => ({ [`--${k}x`]: x, [`--${k}y`]: y, [`--${k}t`]: tall });

/** Somebody in the room. Nobody stands still; who is pressed, or whom the pointer comes to, greets in the same moment, if he has a greeting. The main
    character greets once when the page opens. */
function Player({ actor, near, said }: { actor: Actor; near: boolean; said?: Said | null }) {
  const { moves, big, small, main, from, turned } = actor;
  const { play } = useSound();
  const [greets, setGreets] = useState(false), [done, setDone] = useState(0), last = useRef(-1e9);
  const greet = useCallback(() => { if (art(moves.greet)) void ready(moves.greet).then(() => setGreets(true)); }, [moves.greet]);
  useEffect(() => {
    if (!near || !main) return;
    const t = setTimeout(greet, 700);
    return () => clearTimeout(t);
  }, [near, main, greet]);
  const come = (e: React.PointerEvent) => { if (e.pointerType === "mouse" && e.timeStamp - last.current > 6000) { last.current = e.timeStamp; greet(); } };
  return (
    <div className="ct-actor" data-phone={small ? "" : undefined} data-turned={turned ? "" : undefined} style={{ ...at(big, "b"), ...(small ? at(small, "s") : {}) } as CSSProperties}>
      {near && (said && said.n !== done ? <Reel key={said.n} name={said.name} like={moves.rest} order={said.order} once onEnd={() => setDone(said.n)} />
        : <Character moves={moves} from={from} greets={greets} onEnd={() => setGreets(false)} />)}
      <span className="ct-hit" onPointerEnter={come} onClick={() => { play("toggle"); greet(); }} />
      {main && <span className="ct-face" data-ct-face="" />}
    </div>
  );
}

/** The living picture beside the words of an inner page. */
export function Room({ page }: { page: Page }) {
  const [ref, near] = useNear<HTMLDivElement>(), said = useSaid(page === "teaching");
  return (
    <div ref={ref} className={`ct-room ct-room-${page}`} aria-hidden="true">
      {page === "teaching" && !wallOf(page)!.own && <i className="ct-floor" style={dayAndNight(wallOf(page)!.name)} />}
      <div className="ct-field">
        {page === "publications" && <Theatre />}
        {page === "contact" && <Building near={near} />}
        {page === "contact" && canCall() ? <Call near={near} /> : castOf(page).map((a) => <Player key={a.key} actor={a} near={near} said={a.key === "cast-teaching" ? said : null} />)}
      </div>
    </div>
  );
}
