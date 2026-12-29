"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSound } from "@/lib/sound";
import { art, dayAndNight, ready, srcOf } from "./art";
import { Reel } from "./Reel";

/* The Spears building, a painted picture in its frame on the wall of Contact, above everybody's head. Nobody stands in front of it or beside it (Felipe, Dec 27,
   2026: "having the spears school of business with the characters also suck like we are giants"). Its windows and lamps go on and off one by one. When it is
   pressed, and once every half minute, it dances where it stands: behind it lies the same picture without the building, before it what stands before it. */

/** Windows and lamps in the painting, in pixels of its 1700 by 956: left, top, width, height. The night is painted over the day line for line, so a lit
    window is a piece of the night picture that is only seen where it is brighter, and a dark one is a piece of the day where it is darker. */
const HALF = [[120, 320, 170, 100], [128, 455, 52, 112], [128, 580, 60, 92], [128, 700, 70, 95], [188, 455, 45, 115], [188, 575, 50, 95], [190, 700, 45, 95], [238, 450, 60, 120], [240, 572, 70, 98], [245, 695, 75, 100], [465, 485, 60, 62], [468, 700, 62, 75], [548, 585, 50, 75]];
const MIDDLE = [[600, 470, 75, 60], [690, 495, 30, 42], [740, 500, 30, 46], [785, 505, 30, 40], [838, 505, 28, 40], [888, 505, 28, 40], [937, 500, 30, 46], [985, 495, 32, 42], [1030, 480, 75, 56], [660, 580, 60, 46], [750, 585, 110, 46], [880, 585, 80, 46], [980, 580, 60, 46], [645, 715, 60, 55], [710, 718, 60, 52], [775, 720, 50, 50], [880, 720, 60, 50], [945, 718, 55, 52], [1005, 715, 55, 55]];
const LIGHTS = [...HALF, ...HALF.map(([x, y, w, h]) => [1700 - x - w, y, w, h]), ...MIDDLE];
/** Always the same chance for the same window. */
const chance = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

function Scene() {
  return (
    <>
      <i className="ct-hall" />
      {LIGHTS.map(([x, y, w, h], i) => {
        const sec = 9 + chance(i, 1) * 12;
        return <b key={i} style={{ left: `${x / 17}%`, top: `${y / 9.56}%`, width: `${w / 17}%`, height: `${h / 9.56}%`, backgroundSize: `${170000 / w}% ${95600 / h}%`, backgroundPosition: `${(x / (1700 - w)) * 100}% ${(y / (956 - h)) * 100}%`, animationDuration: `${sec.toFixed(1)}s`, animationDelay: `${(-chance(i, 2) * sec).toFixed(1)}s` }} />;
      })}
    </>
  );
}

const EVERY = 30000;
/** The three pictures of the dance by the light that is on, or nothing while its dance is not painted. */
const danceNow = () => {
  const by = document.documentElement.classList.contains("dark") ? "-night" : "", names = [`spears-empty${by}`, `spears-dance${by}`, `spears-front${by}`];
  return art(names[1]) && art(names[2]) ? names : null;
};

export function Building({ near }: { near: boolean }) {
  const { play } = useSound();
  const [dance, setDance] = useState<string[] | null>(null), busy = useRef(false);
  const start = () => {
    const names = danceNow();
    if (!names || busy.current) return;
    busy.current = true;
    void Promise.all(names.map(ready)).then(() => { if (busy.current && names.every(srcOf) && danceNow()?.join() === names.join()) setDance(names); else busy.current = false; });
  };
  const again = useRef(start);
  again.current = start;
  useEffect(() => {
    if (!near) return;
    const clock = setInterval(() => { if (!document.hidden) again.current(); }, EVERY);
    // its pictures are those of the light in which it began
    const light = new MutationObserver(() => setDance((d) => { if (!d || danceNow()?.join() === d.join()) return d; busy.current = false; return null; }));
    light.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { clearInterval(clock); light.disconnect(); busy.current = false; setDance(null); };
  }, [near]);
  return (
    <div className="ct-spears" onPointerEnter={() => danceNow()?.forEach((n) => void ready(n))} onClick={() => { play("toggle"); start(); }} style={dayAndNight("spears-cartoon")}>
      {near && <div className="ct-now"><Scene /></div>}
      {near && dance && (
        <div className="ct-dance" style={{ "--behind": `url(${srcOf(dance[0])})`, "--before": `url(${srcOf(dance[2])})`, "--front": art(dance[2])!.w / art(dance[2])!.h } as CSSProperties}>
          <i />
          <div><Reel name={dance[1]} once onEnd={() => { busy.current = false; setDance(null); }} /></div>
          <i />
        </div>
      )}
    </div>
  );
}
