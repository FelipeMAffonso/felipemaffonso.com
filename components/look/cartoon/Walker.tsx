"use client";

import { useEffect, useRef } from "react";
import { useSound } from "@/lib/sound";
import { art, DRAWING, ready, srcOf, url } from "./art";
import { afterWords } from "./Reel";

/* The professor walks up and down on Home: he comes along, stops, turns to us, waits, waves, turns and walks on. Every picture is a whole painted
   drawing, 12 a second. With each drawing of the walk he goes on by exactly the way that the standing foot makes in the sheet (steps in
   sheets.json, measured by steps.py), so no foot slides.
   The coffee pot takes his cookie for a walk along the same path. The two never meet: the professor waits at the right until the pot comes nearer, walks on
   out of the picture, the pot follows him out, and then the professor comes back. */

type Picture = { name: string; i: number; flip: boolean };
const TALL = 420; // the height at which all of his sheets are cut
const UPRIGHT = [4, 12]; // the two drawings of the walk with both feet under him: here he can stop and begin
const VIEWS = "prof-views", FRONT = 0, THREE_QUARTER = 1, SIDE = 2;
const GOALS = { path: [0.5, 0.63, 0.38, 0.72, 1.12], card: [0.52, 0.9, 0.36, 0.1] };
const POT = "cast-home", WAITS = 3, AWAY = 4; // where on the path he waits for the pot, and where he is out of the picture
const NEAR = 560; // so near the pot may come before he walks on, in pixels of a figure of 420
type Pot = { x: number; i: number; on: boolean };

/** What he does, one picture after another. `man` has his place, and says whether somebody called him. */
function* life(man: { x: number; k: number; wide: () => number; called: boolean }, goals: number[], pot: Pot): Generator<Picture> {
  const walk = art("prof-walk-side")!, steps = walk.steps!, rest = art("prof-rest"), greet = art("prof-greet");
  let first = true, begin = UPRIGHT[0];
  for (let g = 0; ; g = (g + 1) % goals.length) {
    if (goals.length > AWAY && g === WAITS) {
      if (srcOf(POT)) Object.assign(pot, { on: true, x: -110 * man.k, i: 0 });
      else { void (art(POT)?.steps && ready(POT)); g = 0; }
    }
    const right = goals[g] * man.wide() > man.x, flip = !right;
    if (!first) for (const i of [THREE_QUARTER, SIDE]) yield { name: VIEWS, i, flip };
    for (let i = begin; ; i = (i + 1) % walk.n!) {
      yield { name: "prof-walk-side", i, flip };
      man.x += (right ? 1 : -1) * steps[i] * man.k;
      const next = (i + 1) % walk.n!, there = right ? man.x >= goals[g] * man.wide() : man.x <= goals[g] * man.wide();
      const seen = man.x > 40 && man.x < man.wide() - 40;
      if (UPRIGHT.includes(next) && (there || (man.called && seen))) { begin = next; break; }
    }
    if (goals[g] > 1) { while (pot.on) yield { name: VIEWS, i: SIDE, flip }; continue; }
    for (const i of [SIDE, THREE_QUARTER, FRONT]) yield { name: VIEWS, i, flip };
    const waits = () => pot.on && pot.x < man.x - NEAR * man.k;
    // he waves at the first stop and whenever he is called, and else he waits for two or three breaths
    let rounds = first ? 0 : 2 + (g % 2);
    if (first) man.called = true;
    first = false;
    do {
      if (man.called) {
        man.called = false;
        if (greet) for (let i = 0; i < greet.n!; i++) yield { name: "prof-greet", i, flip: false };
        rounds = Math.max(rounds, 1);
      }
      for (let i = 0; i < (rest?.n ?? 16) && !man.called && (!pot.on || waits()); i++) yield rest ? { name: "prof-rest", i, flip } : { name: VIEWS, i: FRONT, flip };
      rounds--;
    } while (pot.on ? waits() || man.called : rounds > 0 || man.called);
  }
}

/** `path`: on the way in front of the cottage, behind the nearest layer of the scene. `card`: on a phone, on the upper edge of the bio's card. */
export function Walker({ on }: { on: "path" | "card" }) {
  const box = useRef<HTMLDivElement>(null), figure = useRef<HTMLElement>(null), other = useRef<HTMLElement>(null);
  const { play } = useSound(), sound = useRef(play);
  sound.current = play;

  useEffect(() => {
    const el = box.current, fig = figure.current, phone = matchMedia("(max-width: 768px)");
    if (!el || !fig || !art("prof-walk-side")?.steps) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let across = el.clientWidth, high = el.clientHeight;
    const man = { x: 0, k: 1, wide: () => across, called: false }, pot: Pot = { x: 0, i: 0, on: false };
    const walks = () => {
      const it = other.current;
      if (!it) return;
      it.hidden = !pot.on;
      if (!pot.on) return;
      const a = art(POT)!, [fx, fy] = a.foot!, k = man.k;
      it.style.cssText = `width:${a.w * k}px;height:${a.h * k}px;left:${-fx * k}px;top:${high - fy * k}px;transform:translateX(${pot.x.toFixed(2)}px);background:url(${srcOf(POT)}) ${-pot.i * a.w * k}px 0 / ${a.w * k * a.n!}px 100% no-repeat`;
      pot.x += a.steps![pot.i] * k;
      pot.i = (pot.i + 1) % a.n!;
      if (pot.x > man.wide() + 120 * k) pot.on = false;
    };
    let gone = false, seen = true, clock = 0, quiet = 0, days: Generator<Picture> | null = null;

    const tick = () => {
      if (!days) return;
      across = el.clientWidth; high = el.clientHeight;
      man.k = high / TALL;
      walks();
      const x = man.x, { name, i, flip } = days.next().value as Picture, a = art(name)!, [fx, fy] = a.foot!, k = man.k;
      fig.style.cssText = `width:${a.w * k}px;height:${a.h * k}px;left:${-fx * k}px;top:${high - fy * k}px;transform-origin:${fx * k}px 0;transform:translateX(${(days && name === "prof-walk-side" ? x : man.x).toFixed(2)}px) scaleX(${flip ? -1 : 1});`
        + `background:url(${srcOf(name) ?? url(name)}) ${-i * a.w * k}px 0 / ${a.w * k * (a.n ?? 1)}px 100% no-repeat`;
    };
    const turn = () => {
      const runs = !!days && !document.hidden && seen && phone.matches === (on === "card");
      if (runs && !clock) clock = window.setInterval(tick, DRAWING * 1000 * (calm ? 2 : 1));
      if (!runs && clock) { clearInterval(clock); clock = 0; }
    };
    /** Is the pointer on him, or within so many pixels of him? */
    const close = (e: PointerEvent | MouseEvent, by: number) => {
      const r = fig.getBoundingClientRect();
      return !!clock && e.clientX > r.left - by && e.clientX < r.right + by && e.clientY > r.top - by && e.clientY < r.bottom + by;
    };
    const near = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.timeStamp > quiet && close(e, 26)) { quiet = e.timeStamp + 9000; man.called = true; } };
    const press = (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button, input, label") || !close(e, 4)) return;
      man.called = true;
      sound.current("toggle");
    };

    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; turn(); });
    let begun = false;
    const begin = async () => {
      await afterWords();
      if (gone || begun || phone.matches !== (on === "card")) return;
      begun = true;
      await Promise.all(["prof-walk-side", VIEWS].map(ready));
      if (gone) return;
      across = el.clientWidth;
      man.k = el.clientHeight / TALL;
      man.x = -100 * man.k;
      days = life(man, GOALS[on], pot);
      io.observe(el);
      for (const name of ["prof-rest", "prof-greet"]) if (art(name)) void ready(name);
    };
    void begin();
    const width = () => { turn(); void begin(); };
    phone.addEventListener("change", width);
    document.addEventListener("visibilitychange", turn);
    document.addEventListener("pointermove", near, { passive: true });
    document.addEventListener("click", press);
    return () => {
      gone = true;
      clearInterval(clock);
      io.disconnect();
      phone.removeEventListener("change", width);
      document.removeEventListener("visibilitychange", turn);
      document.removeEventListener("pointermove", near);
      document.removeEventListener("click", press);
    };
  }, [on]);

  return <div ref={box} className={`ct-walk ct-walk-${on}`} aria-hidden="true"><i ref={figure} />{on === "path" && <i ref={other} hidden />}</div>;
}
