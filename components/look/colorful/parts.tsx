"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PixelPortrait } from "@/components/PixelPortrait";
import { useSound } from "@/lib/sound";
import type { Page } from "../types";
import { start } from "./engine";
import { dayAndNight } from "./night";
import { PICTURES } from "./pictures";
import { Stage, papers, wide } from "./stage";
import { THINGS, newOne, thingOf } from "./things";
import type { Player } from "./things/play";

/* What the Colorful look draws beside the site's own words. What moves behind the pages is in engine.ts, what stands on the stage in things/. */

export function Ground({ page }: { page: Page }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [there, setThere] = useState(false);
  const first = useRef(page);
  useEffect(() => { setThere(true); return dayAndNight(); }, []);
  useLayoutEffect(() => { const at = document.documentElement.dataset; at.at = page; return () => { delete at.at; }; }, [page]);
  useEffect(() => (there && canvas.current && path.current ? start(canvas.current, path.current, first.current) : undefined), [there]);
  return (
    <>
      <canvas ref={canvas} className="pl-ground" />
      {there && createPortal(<div className="pl-way" aria-hidden="true"><svg><path ref={path} /></svg></div>, document.body)}
      {there && <Stage page={page} />}
    </>
  );
}

/** His photo with its flip, cut to the edge of the shape that travels. */
export function Portrait() {
  return <div className="pl-face"><div className="pl-face-cut"><PixelPortrait /></div></div>;
}

/** Each digit rolls by itself to its new value. A picture: the same number is in the words of the page. */
function Roll({ value, wait = 0 }: { value: number; wait?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = setTimeout(() => setShown(value), wait); return () => clearTimeout(id); }, [value, wait]);
  const places = String(Math.max(value, shown)).length;
  const digits = String(shown).padStart(places, "0");
  return (
    <span className="pl-roll">
      {[...digits].map((d, i) => (
        <span key={places - i} className={i < places - String(value).length ? "pl-digit pl-digit-out" : "pl-digit"}>
          <i style={{ transform: `translateY(${-10 * Number(d)}%)`, transitionDelay: `${i * 70}ms` }}>{"0123456789".split("").map((n) => <b key={n}>{n}</b>)}</i>
        </span>
      ))}
    </span>
  );
}

/** How many papers the list shows now. The list is the page's own, so it is counted there. */
function Count() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const count = () => setN(main.querySelectorAll(".pub-entry").length);
    count();
    const watch = new MutationObserver(count);
    watch.observe(main, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);
  return <Roll value={n} wait={160} />;
}
export function Banner({ page }: { page?: string }) {
  return page === "Publications" ? <div className="pl-count pl-banner-art" aria-hidden="true"><Count /></div> : null;
}

/** The picture of a paper in its row: its thing. On a narrow window the same picture gets large when the paper opens, and the thing moves. */
export function Paper({ id, open }: { id: string; open: boolean }) {
  const root = useRef<HTMLSpanElement>(null), stage = useRef<HTMLSpanElement>(null), player = useRef<Player | null>(null);
  const [told, setTold] = useState(false);
  const { play } = useSound();
  const say = useRef(play);
  say.current = play;
  const drawn = !!PICTURES[id], [hue, shape] = THINGS[id] ?? newOne(id);

  // the color and the shape belong to the whole row; a paper that nobody has drawn for shows the newspaper
  useLayoutEffect(() => {
    const entry = root.current?.parentElement;
    if (!entry) return;
    entry.dataset.hue = hue; entry.dataset.shape = shape;
    let gone = false;
    if (!drawn) Promise.all([thingOf(id), import("./things/play")]).then(([{ thing }, { still }]) => { if (!gone && stage.current && !player.current) { still(stage.current, thing); setTold(true); } }).catch(() => {});
    return () => { gone = true; delete entry.dataset.hue; delete entry.dataset.shape; };
  }, [id, hue, shape, drawn]);

  useEffect(() => { papers(id, open); return () => papers(id, false); }, [id, open]);

  useEffect(() => {
    if (!open || wide()) return;
    let gone = false;
    Promise.all([thingOf(id), import("./things/play")]).then(([{ thing }, { Player }]) => {
      if (gone || !stage.current) return;
      const p = (player.current = new Player(stage.current, true));
      p.show(thing);
      p.set(true);
      setTold(true);
    }).catch(() => {});
    return () => {
      gone = true;
      const p = player.current;
      if (!p) return;
      player.current = null;
      p.set(false);
      setTimeout(() => { p.end(); if (drawn && !player.current) setTold(false); }, 620);
    };
  }, [id, open, drawn]);

  // on a narrow window the large picture stands under the citation and the buttons, whose height is the page's to say
  useLayoutEffect(() => {
    const entry = root.current?.parentElement, cite = entry?.querySelector<HTMLElement>(".pub-citation"), links = entry?.querySelector<HTMLElement>(".pub-links");
    if (!entry || !cite || !root.current) return;
    const tell = () => { if (wide()) return; root.current?.style.setProperty("--cite", `${cite.offsetHeight}px`); root.current?.style.setProperty("--links", `${links?.offsetHeight ?? 0}px`); };
    const watch = new ResizeObserver(tell);
    watch.observe(cite);
    if (links) watch.observe(links);
    // what is not on the screen does not move
    const seen = new IntersectionObserver(([e]) => root.current?.classList.toggle("pl-far", !e.isIntersecting), { rootMargin: "80px" });
    seen.observe(entry);
    return () => { watch.disconnect(); seen.disconnect(); };
  }, []);

  return (
    <span ref={root} className="pl-paper" aria-hidden="true">
      <span className="pl-paper-hole" />
      <span className="pl-paper-x"><span className="pl-paper-y"><span className="pl-paper-s" onClick={() => { if (player.current) { player.current.press(); say.current("lift"); } }}>
        <i />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!told && drawn && <img src={`/looks/colorful/${PICTURES[id]}`} alt="" width={240} height={240} loading="lazy" />}
        <span ref={stage} className="pl-stage" />
      </span></span></span>
    </span>
  );
}

const ROW = ["coral", "blue", "yellow", "green", "pink", "violet"];

export function Footer() {
  return (
    <div className="pl-foot" aria-hidden="true">
      {ROW.map((hue, i) => <span key={hue} className={`pl-morph pl-${hue}`} style={{ ["--i" as string]: i }} />)}
    </div>
  );
}
