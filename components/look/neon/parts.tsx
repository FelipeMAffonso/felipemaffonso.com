"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { ITEMS } from "@/components/pub-filter/data";
import { say } from "@/lib/sound";
import { printing } from "../settle";
import type { Page } from "../types";
import { hasGl } from "./gl";
import { fetchHim } from "./him";
import { makeRoad, type Road } from "./road";
import type { Mood } from "./moods";
import { signOf } from "./signs";

/* What the Neon theme puts on the page beside the site's own words (docs/themes/neon/sheet.md). The road is behind every page and stays while the pages
   change. On Publications the window has two rooms: above the line `--nn-deck` the road with the sign of the paper that is read, below it the panels. */

let road: Road | null = null;
/** the panels take the colors of the world on the road */
const world = (m: Mood) => [m.night, m.day].forEach((c, i) => ["a", "b", "c", "d"].forEach((n, k) => document.documentElement.style.setProperty(`--nn-${i ? "day" : "night"}-${n}`, c[k === 3 ? 6 : k])));
const html = () => document.documentElement;
const ORDER = ITEMS.map((i) => i.pub.id);

/** what the first screen shows; the theme before this one stays until it is here */
export const ready = (page: Page) => Promise.all([page === "home" && hasGl() ? fetchHim() : null, document.fonts.load('400 20px "Michroma"')]);

/* ---------- which paper is read: the open one, else the one that lies at the edge of the dashboard ---------- */
let opened = "", refresh = () => {};
/** `<html data-stage>` says which paper's sign we stand at; the tests read it */
function stage(id: string) {
  const h = html();
  if ((h.dataset.stage ?? "") === id) return;
  if (id) h.dataset.stage = id; else delete h.dataset.stage;
  document.querySelector("[data-nn-now]")?.removeAttribute("data-nn-now");
  if (id) document.getElementById(`pub-${id}`)?.setAttribute("data-nn-now", "");
  road?.stage(id);
}
const line = () => { const row = document.querySelector<HTMLElement>(".pub-filter"); return row ? row.getBoundingClientRect().bottom : innerHeight * 0.6; };
function watchTheList() {
  let asked = 0;
  const read = () => {
    asked = 0;
    if (opened) { // the open one, as long as a part of it is seen; the filters can take it away
      const li = document.getElementById(`pub-${opened}`), r = li?.getBoundingClientRect();
      if (!r) { opened = ""; html().classList.remove("nn-open"); }
      else if (r.bottom > line() + 20 && r.top < innerHeight) return stage(opened);
    }
    if (scrollY < 24) return stage(""); // at the top the name of the page stands over the road
    const y = line() + 34;
    let best = "", far = 1e9;
    for (const li of document.querySelectorAll<HTMLElement>(".pub-entry")) {
      const r = li.getBoundingClientRect(), d = r.top > y ? r.top - y : r.bottom < y ? y - r.bottom : 0;
      if (d < far) { far = d; best = li.id.slice(4); }
    }
    stage(best);
  };
  const soon = () => { if (!asked) asked = requestAnimationFrame(read); };
  refresh = soon;
  const list = document.querySelector(".page"), eyes = new MutationObserver((all) => { // another choice of the filters
    if (all.some((m) => [...m.addedNodes].some((n) => n instanceof HTMLElement && (n.matches(".pub-entry, .section") || n.querySelector(".pub-entry"))))) soon();
  });
  if (list) eyes.observe(list, { childList: true, subtree: true });
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  const first = setTimeout(read, 60);
  return () => {
    clearTimeout(first); cancelAnimationFrame(asked); eyes.disconnect(); refresh = () => {}; opened = "";
    removeEventListener("scroll", soon); removeEventListener("resize", soon);
    delete html().dataset.stage; html().classList.remove("nn-open");
  };
}

/* ---------- Teaching: the comments of the cards on the page run on the screen of the drive-in; the card that is opened is shown at once ---------- */
function watchTheScreen() {
  const LONG = 230; // letters that can still be read on the screen
  let asked = 0, set = "", shown = "";
  /** an opened comment that is too long for the screen begins there with as many whole sentences as fit; the card beside it has all of it */
  const start = (text: string) => { let got = ""; for (const s of text.match(/[^.!?]+[.!?]+["”)]*\s*/g) ?? []) { if ((got + s).trim().length > LONG) break; got += s; } return got.trim(); };
  const read = () => {
    asked = 0;
    const cards = [...document.querySelectorAll<HTMLElement>(".fb-grid .fb-body")].map((c) => ({ open: !!c.closest(".fb-open"), text: c.querySelector(".fb-quote")?.textContent?.trim() ?? "", who: c.querySelector(".fb-by-who")?.textContent ?? "" })).map((c) => (c.open && c.text.length > LONG ? { ...c, text: start(c.text) } : c));
    const fit = cards.filter((c) => c.text && c.text.length <= LONG), first = Math.max(0, fit.findIndex((c) => c.open));
    if (!fit.length) return; // another section is chosen: the film goes on
    const names = fit.map((c) => c.text).join(), open = fit[first].open ? fit[first].text : "";
    if (names !== set || (open && open !== shown)) road?.film([...fit.slice(first), ...fit.slice(0, first)]); // a card that is closed changes nothing: its comment stays until its time is over
    set = names; shown = open;
  };
  const soon = () => { if (!asked) asked = requestAnimationFrame(read); };
  const eyes = new MutationObserver(soon), page = document.querySelector(".page");
  if (page) eyes.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  soon();
  return () => { cancelAnimationFrame(asked); eyes.disconnect(); };
}
/** on Teaching the room of the road ends at the row, which goes up with the page until the screen is as small as it may be */
const rowTop = () => { const row = html().dataset.nnPage === "teaching" ? document.querySelector<HTMLElement>(".pub-filter") : null; return row ? Math.min(innerHeight * 0.6, row.getBoundingClientRect().top) : 0; };

/* Does the robot stand in his frame? Until he does it is empty, for a moment; when he does not come, his photo stands there and nobody can press it. */
let robot: "waits" | "here" | "gone" = "waits";
const told = new Set<() => void>();
const him = (now: typeof robot) => { robot = now; html().classList.toggle("nn-nobot", now === "gone"); told.forEach((f) => f()); };
const hear = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };

export function Ground({ page }: { page: Page }) {
  const place = useRef<HTMLDivElement>(null), curtain = useRef<HTMLCanvasElement>(null), deck = useRef<HTMLElement>(null), first = useRef(page);
  useEffect(() => {
    const canvas = document.createElement("canvas"), stand = () => {
      html().classList.toggle("nn-on", !!road);
      html().classList.toggle("nn-flat", !road); // without WebGL there is no road, so the page keeps no room for it
      if (!road) { canvas.remove(); him("gone"); }
    };
    // a phone takes the drawing surface away from a tab that was behind for long: then the titles and his photo stand on the page itself
    const lost = () => { road?.end(); road = null; stand(); };
    him("waits");
    try { // each time a new canvas: one whose picture was given back cannot draw again
      canvas.className = "nn-road";
      place.current!.replaceChildren(canvas);
      road = makeRoad(canvas, first.current, { order: ORDER, curtain: () => curtain.current, deck: () => rowTop() || deck.current?.offsetHeight || innerHeight * 0.5, world, him: (here) => him(here ? "here" : "gone") });
      canvas.addEventListener("webglcontextlost", lost);
    } catch (why) { console.warn("Neon: the road does not draw.", why); road = null; }
    stand();
    return () => { canvas.removeEventListener("webglcontextlost", lost); road?.end(); road = null; clearTimeout(coming); him("waits"); html().classList.remove("nn-on", "nn-flat", "nn-in", "nn-out", "nn-open"); ["night", "day"].forEach((d) => ["a", "b", "c", "d"].forEach((n) => html().style.removeProperty(`--nn-${d}-${n}`))); };
  }, []);
  useEffect(() => { road?.go(page); html().dataset.nnPage = page; return () => { delete html().dataset.nnPage; }; }, [page]);
  useEffect(() => (page === "publications" ? watchTheList() : page === "teaching" ? watchTheScreen() : undefined), [page]);
  return <>
    <i ref={deck} className="nn-deck" />
    <div ref={place} className="nn-place" />
    {(page === "publications" || page === "teaching") && <div className="nn-cut"><canvas ref={curtain} /></div>}
  </>;
}

/* ---------- a change of page: the panels sink, the camera drives, the next panels come up ---------- */
let coming = 0;
export async function leave(_from: Page, to: Page) {
  clearTimeout(coming);
  road?.go(to);
  html().classList.remove("nn-in");
  html().classList.add("nn-out");
  await new Promise((done) => setTimeout(done, 170));
}
export function arrive() {
  const h = html();
  h.classList.remove("nn-out");
  h.classList.add("nn-in");
  coming = window.setTimeout(() => h.classList.remove("nn-in"), 900);
}
/** The visitor stays after all: the camera drives back, and the panels come up again. */
export function stay(page: Page) {
  road?.go(page);
  arrive();
  if (html().dataset.stage) road?.stage(html().dataset.stage!);
}

/** The place of his portrait. The robot stands in a frame beside the road (him.ts; road.ts, `hang`), and a press makes him nod; when he cannot come it is the photo itself. */
export function Portrait() {
  const here = useSyncExternalStore(hear, () => robot === "here", () => false);
  return here
    ? <button type="button" className="hero-photo nn-him" aria-label="Felipe M. Affonso" onClick={() => { road?.greet(); say("right"); }} />
    : <div className="hero-photo nn-him" role="img" aria-label="Felipe M. Affonso" />;
}

/* ---------- a paper: its sign, small ---------- */
export function Paper({ id, open }: { id: string; open: boolean }) {
  const el = useRef<HTMLSpanElement>(null), was = useRef(false), sign = signOf(id), two = sign.tubes.some((t) => t.set === 1);
  useEffect(() => {
    if (open) {
      opened = id;
      html().classList.add("nn-open");
      refresh();
      was.current = true;
      if (printing.back) return; // it stood open before the page was printed
      const li = el.current?.closest("li"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t = setTimeout(() => li?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }), 340); // its beginning lies at the edge of the dashboard
      return () => clearTimeout(t);
    }
    if (was.current) { was.current = false; if (opened === id) { opened = document.querySelector(".pub-entry.open")?.id.slice(4) ?? ""; html().classList.toggle("nn-open", !!opened); } refresh(); } // another one may still be open
  }, [open, id]);
  return (
    <span ref={el} className={`nn-sign nn-stage${two ? " nn-two" : ""}`} aria-hidden="true">
      <svg viewBox={`-8 -8 ${sign.w + 16} ${sign.h + 16}`}>
        {[0, 1].map((k) => (
          <g key={k} className={k ? "nn-core" : "nn-glow"}>
            {sign.tubes.map((t, i) => <path key={i} d={t.d} className={`nn-${t.c}${t.thin ? " nn-thin" : ""}${t.set !== undefined ? ` nn-set-${t.set}` : ""}`} style={{ "--i": i } as CSSProperties} />)}
          </g>
        ))}
      </svg>
    </span>
  );
}
