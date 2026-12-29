"use client";

import { Fragment, useEffect, useRef } from "react";
import type { Page } from "../types";
import { art, dayAndNight, keepPictures } from "./art";
import { Grain } from "./Over";
import { rememberPress, stopCircle } from "./circle";
import { watchDaylight } from "./daylight";
import { sceneOf, watchLinks } from "./scenes";
import { wallOf } from "./rooms";
import { Walker } from "./Walker";
import { watchCards } from "./turn";

/** How softly the layers follow the hand and the scroll: after so many seconds two thirds of the way are done, on a slow screen as on a fast one. */
const HAND = 0.23, SCROLL = 0.096;

/** The painted scene behind the page, in layers that move at different speeds with the hand and with the scroll. */
export function Ground({ page }: { page: Page }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    addEventListener("pointerdown", rememberPress, true);
    addEventListener("click", punch, true);
    document.addEventListener("click", byFrame);
    const stops = [keepPictures(), watchCards(), watchRibbons(), watchDaylight(), watchLinks(), stopCircle];
    return () => { removeEventListener("pointerdown", rememberPress, true); removeEventListener("click", punch, true); document.removeEventListener("click", byFrame); stops.forEach((stop) => stop()); };
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, x = 0, y = 0, tx = 0, ty = 0, s = 0;
    const step = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, by = 1 - Math.exp(-dt / HAND);
      last = now;
      x += (tx - x) * by;
      y += (ty - y) * by;
      const goal = Math.min(1, scrollY / 1600);
      s += (goal - s) * (1 - Math.exp(-dt / SCROLL));
      el.style.setProperty("--ct-px", x.toFixed(4));
      el.style.setProperty("--ct-py", y.toFixed(4));
      el.style.setProperty("--ct-s", s.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - s) > 0.002 ? requestAnimationFrame(step) : (last = 0);
    };
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(step); };
    const onMove = (e: PointerEvent) => {
      if (still || e.pointerType !== "mouse") return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      wake();
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", wake, { passive: true });
    wake();
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", onMove); removeEventListener("scroll", wake); };
  }, []);

  const wall = wallOf(page), layers = page === "home" || art("pubs-far") && page === "publications" ? sceneOf(page) : [];
  return (
    <div ref={box} className="ct-scene" data-page={page}>
      {wall && !layers.length && <div className={`ct-wall${wall.own ? ` ct-own ct-wall-${page}` : page === "teaching" ? " ct-deep" : ""}`} style={dayAndNight(wall.name)} />}
      {layers.map(({ layer, name }) => {
        const a = art(name)!;
        return (
          <Fragment key={layer}>
            {layer === "near" && page === "home" && <Walker on="path" />}
            <div className={`ct-layer ct-${layer}`} style={{ ...dayAndNight(name), ["--ar" as string]: a.w / a.h }}>{layer === "far" && <Clouds />}</div>
          </Fragment>
        );
      })}
      {page === "cv" && <Grain />}
    </div>
  );
}

/** A ticket that was used has a hole in its stub, for as long as the page stands. */
/** A closed card is one thing to press: its drawn frame opens it as its words and its picture do. */
const byFrame = (e: Event) => { const t = e.target as HTMLElement | null; if (t?.matches?.(".pub-entry:not(.open)")) t.querySelector<HTMLElement>(".pub-citation")?.click(); };
const punch = (e: Event) => { const t = (e.target as Element | null)?.closest?.<HTMLElement>(".pub-link, .cv-download"); if (t) t.dataset.ctPunched = ""; };

const CLOUDS = ["cloud-1", "cloud-2", "cloud-3", "cloud-4"];
function Clouds() {
  return <>{CLOUDS.filter((c) => art(c)).map((c, i) => <i key={c} className="ct-cloud" style={{ ...dayAndNight(c), ["--i" as string]: i, ["--ar" as string]: art(c)!.w / art(c)!.h }} />)}</>;
}

/** A section's name that comes into view for the first time further down the page unrolls there, and not unseen when the page began. */
function watchRibbons() {
  const io = new IntersectionObserver((all) => all.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    (e.target as HTMLElement).dataset.ctSeen = "";
  }));
  const known = new WeakSet<Element>();
  const look = () => document.querySelectorAll(".section-title").forEach((el) => {
    if (known.has(el)) return;
    known.add(el);
    if (el.getBoundingClientRect().top > innerHeight) io.observe(el);
  });
  const mo = new MutationObserver(look);
  mo.observe(document.body, { childList: true, subtree: true });
  look();
  return () => { io.disconnect(); mo.disconnect(); };
}
