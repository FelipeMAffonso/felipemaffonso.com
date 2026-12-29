"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSound } from "@/lib/sound";
import { art, dayAndNight, ready, url } from "./art";
import type { Page } from "../types";
import { Character, PORTRAIT } from "./Character";
import { Reel, useNear } from "./Reel";
import { Room } from "./Room";
import { Mascot } from "./Mascot";
import { fromOf, tintOf, useWide } from "./Theatre";
import { turnCards } from "./turn";
import { Walker } from "./Walker";

/* ---------- Home ---------- */

/** His portrait in the oval gold frame. He breathes, looks around and blinks, and he blinks when somebody presses him. No hand and nothing else of him
    ever crosses the frame. */
export function Portrait() {
  const [greets, setGreets] = useState(false);
  const { play } = useSound();
  const alive = art("frame") && art("portrait-rest");
  return (
    <button type="button" className="ct-portrait" aria-label="Felipe M. Affonso" onClick={() => { play("toggle"); setGreets(true); }}>
      {alive ? (
        <>
          <span className="ct-oval" style={art("oval-ground") ? dayAndNight("oval-ground") : undefined}><Character moves={PORTRAIT} greets={greets} onEnd={() => setGreets(false)} /></span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url("frame")} alt="" />
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url("portrait")} alt="" />
      )}
      <span className="ct-face" data-ct-face="" />
    </button>
  );
}

/** On a phone he walks on the upper edge of the bio's card. The pages are in the bar at the top and nowhere else (Felipe, Dec 27, 2026). */
export function HomeParts() {
  return <Walker on="card" />;
}

/* ---------- the inner pages ---------- */

/** Beside the words of an inner page is its room (Room.tsx): its own people, and he does something else in each. */
const PAGES: Record<string, Page> = { Publications: "publications", Teaching: "teaching", "Curriculum Vitae": "cv", Contact: "contact" };
export const Banner = ({ page }: { page?: string }) => (page && PAGES[page] ? <Room page={PAGES[page]} /> : null);

/* ---------- a paper ---------- */

/** The picture side of a paper's title card: a painted backdrop and the paper's own mascot on it, resting in its loop. On a computer this card is small and the
    mascot goes from it to the large stage beside the list (Theatre.tsx). On a phone the opened card is the stage: the same mascot stands there large, and a
    press gives it a squash. */
export function Paper({ id, open }: { id: string; open: boolean }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current !== open) turnCards();
    was.current = open;
  }, [open]);
  const tint = tintOf(id), wide = useWide(), { play } = useSound(), [pressed, setPressed] = useState(0);
  return (
    <div
      ref={ref}
      className={`ct-stage ct-${tint}`}
      style={art(`stage-${tint}`) ? dayAndNight(`stage-${tint}`) : undefined}
      aria-hidden="true"
      onClick={(e) => { if (open) { play("toggle"); setPressed(pressed + 1); } else e.currentTarget.parentElement?.querySelector<HTMLElement>(".pub-citation")?.click(); }}
    >
      {near && !(wide && open) && <Mascot key={open ? "large" : "card"} id={id} from={fromOf(id)} little={!open} pressed={open ? pressed : 0} />}
    </div>
  );
}
