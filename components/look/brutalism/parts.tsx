"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ITEMS } from "@/components/pub-filter/data";
import { useSound } from "@/lib/sound";
import type { Page } from "../types";
import { readNow } from "../reading";
import { houseOf } from "./byItself";
import { fetchCity, hasCard, makeCity, type City } from "./city";
import { turn as paint } from "../turn";

/* What the Brutalism theme draws beside the site's own words (docs/themes/brutalism/sheet.md). The city is behind every page and stays while the
   pages change; the parts below talk to it through `city`. */

let city: City = null;
const image = (src: string) => new Promise<void>((done) => { const i = new Image(); i.onload = i.onerror = () => done(); i.src = src; });

/** what the first screen shows, in the mode that is on; the theme before this one stays until it is here */
export const ready = (page: Page) => Promise.all([
  fetchCity(),
  page === "home" && image(`/looks/brutalism/portrait${html().classList.contains("dark") ? "" : "-day"}.webp`),
]);

const html = () => document.documentElement;

/* ---------- the row of blocks that fills while something is on its way ---------- */
const BLOCKS = 40;
let row: HTMLElement | null = null;
let filling = 0;
function fill(share: number) {
  if (!row) return;
  const n = Math.round(share * BLOCKS);
  for (let i = 0; i < BLOCKS; i++) row.children[i].classList.toggle("on", i < n);
}
function fillFor(seconds: number) {
  cancelAnimationFrame(filling);
  const start = performance.now();
  row?.classList.add("live");
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 1000 / seconds);
    fill(t);
    if (t < 1) filling = requestAnimationFrame(step);
    else setTimeout(() => row?.classList.remove("live"), 260);
  };
  filling = requestAnimationFrame(step);
}

/* ---------- day and night ---------- */
/** To the day: the lamps go out one after another, then the fog rises from the ground over the whole page, and it is the day. To the night: the fog
    sinks back into the ground, and the lamps come on. The page keeps its old colors until the fog is there, so no letter ever stands on the
    ground of the other mode. */
const LAMPS_OUT = 520, FOG = 900;
function watchTheSun() {
  const h = html(), isDark = () => h.classList.contains("dark");
  let shown = isDark(), wanted = shown, busy = false;
  const eyes = new MutationObserver((changes) => {
    // a choice of mode first takes both words away and then writes one; the other classes on <html> are no choice
    if (!changes.some((c) => !/(^|\s)(light|dark)(\s|$)/.test(c.oldValue ?? ""))) return;
    wanted = isDark();
    if (wanted === shown) return;
    if (!document.startViewTransition || document.hidden || h.classList.contains("look-changing")) { shown = wanted; return; }
    put(shown);
    if (!busy) void turn();
  });
  const put = (dark: boolean) => { h.classList.toggle("dark", dark); h.classList.toggle("light", !dark); eyes.takeRecords(); };
  const turn = async () => {
    busy = true;
    while (wanted !== shown) {
      await Promise.race([city?.light(wanted), new Promise((done) => setTimeout(done, 1500))]);
      if (wanted === shown) break;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (shown && !calm) {
        city?.lamps(false);
        h.classList.add("bt-lamps-out");
        await new Promise((done) => setTimeout(done, LAMPS_OUT));
        if (wanted === shown) { city?.lamps(true); h.classList.remove("bt-lamps-out"); break; } // pressed again in the meantime
      }
      const way = wanted ? "bt-fog-down" : "bt-fog-up";
      h.classList.add(way);
      const going = paint(() => {
        shown = wanted;
        put(shown);
        h.classList.remove("bt-lamps-out");
        if (calm || !shown) city?.lamps(true, 0, 1); else city?.lamps(true, FOG / 1600, 0);
      });
      await going.finished.catch(() => {});
      h.classList.remove(way);
    }
    busy = false;
  };
  eyes.observe(h, { attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  return () => { eyes.disconnect(); h.classList.remove("bt-lamps-out", "bt-fog-up", "bt-fog-down"); if (wanted !== shown) { shown = wanted; put(shown); } };
}

/* ---------- the stage beside the list: the monument of the paper that is open, under the hand, or in view ---------- */
const ORDER = ITEMS.map((i) => i.pub.id);
let opened = "", under = "", shown = "", refresh = () => {};
/** `<html data-stage>` says which paper the stage shows; the tests read it */
function stage(id: string) {
  if (id === shown) return;
  shown = id;
  if (id) html().dataset.stage = id; else delete html().dataset.stage;
  document.querySelector("[data-bt-now]")?.removeAttribute("data-bt-now");
  if (id) document.getElementById(`pub-${id}`)?.setAttribute("data-bt-now", "");
  city?.stage(id);
  const i = ORDER.indexOf(id);
  if (id) city?.near([i + 1, i - 1].filter((k) => ORDER[k]).map((k) => ORDER[k])); // the next ones on the way
}
function watchTheList() {
  let calm = 0, latest = 0, timer = 0;
  shown = "";
  city?.list(ORDER);
  const wide = () => innerWidth > 768;
  const read = () => {
    timer = 0; latest = performance.now();
    if (opened) return stage(opened);
    if (!wide() || scrollY < 60) return stage(""); // at the top the tower of all papers stands there
    if (under) return stage(under);
    stage(readNow(document.querySelectorAll(".pub-entry"), innerHeight * 0.42)?.id.slice(4) ?? "");
  };
  refresh = read;
  const soon = () => { // as soon as the hand rests, and at the latest every quarter of a second
    clearTimeout(timer);
    timer = window.setTimeout(read, performance.now() - latest > 250 ? 0 : 80);
  };
  const onScroll = () => { calm = performance.now(); under = ""; soon(); };
  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || performance.now() - calm < 160) return; // the page moved, not the hand
    const id = (e.target as Element).closest?.(".pub-entry")?.id.slice(4) ?? "";
    if (id && id !== under) { under = id; soon(); }
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", soon);
  document.addEventListener("pointerover", onOver, { passive: true });
  const first = window.setTimeout(read, 500);
  return () => {
    clearTimeout(timer); clearTimeout(first); refresh = () => {}; opened = under = shown = ""; delete html().dataset.stage;
    removeEventListener("scroll", onScroll); removeEventListener("resize", soon); document.removeEventListener("pointerover", onOver);
  };
}

/* ---------- Teaching: the hall of the section in view stands out over the street ---------- */
function watchTheHalls() {
  const read = () => {
    const all = document.querySelectorAll(".page .section"), s = readNow(all, innerHeight * 0.45);
    const hall = !s ? 0 : s.querySelector(".course-list") ? 2 : s.querySelector(".pub-list") ? 1 : 3;
    city?.hall(all.length > 1 && scrollY < 60 ? 0 : hall);
  };
  const timer = setInterval(read, 160);
  read();
  return () => clearInterval(timer);
}

export function Ground({ page }: { page: Page }) {
  const place = useRef<HTMLDivElement>(null);
  const first = useRef(page);
  useEffect(() => {
    row?.classList.add("live");
    try {
      const canvas = document.createElement("canvas"); // each time a new one: a canvas whose picture was given back cannot draw again
      canvas.className = "bt-city";
      place.current!.replaceChildren(canvas);
      city = makeCity(canvas, first.current, {
        progress: (share) => { fill(share); if (share >= 1) setTimeout(() => row?.classList.remove("live"), 320); },
        hole: () => document.querySelector(".pub-entry.open .bt-house")?.getBoundingClientRect() ?? null,
        house: houseOf,
      });
    } catch (why) { console.warn("Brutalism: the city does not draw.", why); city = null; row?.classList.remove("live"); }
    return () => { city?.end(); city = null; cancelAnimationFrame(filling); clearTimeout(coming); html().classList.remove("bt-in", "bt-out"); };
  }, []);
  useEffect(() => city?.go(page), [page]);
  useEffect(() => (page === "publications" ? watchTheList() : page === "teaching" ? watchTheHalls() : undefined), [page]);
  useEffect(watchTheSun, []);
  return <><div ref={place} className="bt-city-place" />{page === "cv" && hasCard() && <div className="bt-grain" />}</>;
}

/** On the CV page the grain lies behind the page (Ground), because nothing lies on the document. */
export function Over({ page }: { page: Page }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { row = el.current; return () => { row = null; }; }, []);
  return (
    <>
      {/* drawn by the processor, the half-transparent grain comes out as raw black and white over whole stripes of the page */}
      {page !== "cv" && hasCard() && <div className="bt-grain" />}
      <div className="bt-blocks" ref={el}>{Array.from({ length: BLOCKS }, (_, i) => <i key={i} />)}</div>
    </>
  );
}

/* ---------- a change of page: the text goes at once, the next text comes, and the camera arrives behind it ---------- */
let coming = 0;
export async function leave(_from: Page, to: Page) {
  clearTimeout(coming);
  city?.go(to);
  fillFor(0.6);
  html().classList.remove("bt-in");
  html().classList.add("bt-out");
  await new Promise((done) => setTimeout(done, 110));
}
export function stay(page: Page) {
  city?.go(page);
  arrive();
}
export function arrive() {
  const h = html();
  h.classList.remove("bt-out");
  h.classList.add("bt-in");
  coming = window.setTimeout(() => h.classList.remove("bt-in"), 700);
}

/* ---------- Home ---------- */
/** His photo between two slabs that stand out of line; the cuts lie in the hair and in the shirt, so his face is one piece. */
export function Portrait() {
  const { play } = useSound();
  const [line, setLine] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { // the block of name, photo and bio stands still once its lower edge is in the window, and the tower climbs behind it
    const block = el.current?.closest<HTMLElement>(".hero-inner");
    if (!block) return;
    const hold = () => block.style.setProperty("--bt-hold", `${Math.min(0, innerHeight - block.offsetHeight)}px`);
    const seen = new ResizeObserver(hold);
    seen.observe(block);
    hold();
    addEventListener("resize", hold);
    return () => { seen.disconnect(); removeEventListener("resize", hold); block.style.removeProperty("--bt-hold"); };
  }, []);
  return (
    <div ref={el} className={`hero-photo bt-face${line ? " in-line" : ""}`} role="img" aria-label="Felipe M. Affonso" onClick={() => { play("toggle"); setLine((v) => !v); }}>
      <i /><i /><i />
    </div>
  );
}

/* ---------- the title of a page: its letters fill the whole width, whatever its length ---------- */
/** how wide each letter of Tektur Black is, in hundredths of its size */
const WIDE: Record<string, number> = { A: 66.0, B: 66.0, C: 56.0, D: 63.5, E: 58.0, F: 55.0, G: 64.0, H: 65.0, I: 43.0, J: 60.0, K: 67.0, L: 56.5, M: 78.0, N: 68.0, O: 68.0, P: 63.0, Q: 68.0, R: 66.0, S: 64.0, T: 58.0, U: 65.0, V: 66.0, W: 85.0, X: 66.0, Y: 64.0, Z: 56.5, " ": 26.0 };
const CAP = 70.0;
export function Banner({ page }: { page?: string }) {
  if (!page) return null;
  const word = page.toUpperCase(), wide = [...word].reduce((n, c) => n + (WIDE[c] ?? 60), 0);
  const letters = (torn: string) => (
    <svg className={`bt-letters${torn}`} viewBox={`3 0 ${wide - 6} ${CAP}`} preserveAspectRatio="none"><text x={0} y={CAP} textLength={wide} lengthAdjust="spacingAndGlyphs">{word}</text></svg>
  );
  return <div className="bt-title" aria-hidden="true">{letters("")}{letters(" bt-torn")}{letters(" bt-torn bt-torn-2")}</div>;
}

/* ---------- a paper: its monument ---------- */
const picture = (name: string) => `/looks/brutalism/papers/${name}.webp`;
export function Paper({ id, open }: { id: string; open: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const floor = ITEMS.findIndex((i) => i.pub.id === id) + 1;
  const was = useRef(false);
  const { file, two } = houseOf(id);
  useEffect(() => {
    if (open) { opened = id; refresh(); } // the camera goes to its monument at the side
    else if (was.current) { if (opened === id) opened = ""; refresh(); }
    was.current = open;
  }, [open, id]);
  useEffect(() => {
    const li = el.current?.closest("li");
    if (!li) return;
    const on = () => { city?.hover(floor); city?.near([id]); }, off = () => city?.hover(0);
    li.addEventListener("pointerenter", on);
    li.addEventListener("pointerleave", off);
    return () => { li.removeEventListener("pointerenter", on); li.removeEventListener("pointerleave", off); };
  }, [floor, id]);
  return (
    <span ref={el} className={`bt-house bt-stage${two ? ` bt-two-${two}` : ""}`} aria-hidden="true">
      <Picture name={file} />
      {two && <Picture name={`${file}-2`} only={two === "lamps"} />}
    </span>
  );
}
/** the small picture of a monument by day or by night, and its lamps over it; `only` its lamps, when the concrete is that of the first picture */
function Picture({ name, only }: { name: string; only?: boolean }) {
  const layer = (kind: string, file: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={kind} src={picture(file)} alt="" width={1080} height={720} loading="lazy" />
  );
  return <span>{!only && layer("bt-by-day", `${name}-day`)}{!only && layer("bt-by-night", name)}{layer("bt-lights", `${name}-lights`)}</span>;
}

export function Footer() {
  return <div className="bt-foot" aria-hidden="true">{Array.from({ length: BLOCKS }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</div>;
}
