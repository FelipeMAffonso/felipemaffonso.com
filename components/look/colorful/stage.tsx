"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useSound } from "@/lib/sound";
import { pageOf, type Page } from "../types";
import { dress } from "./engine";
import { thingOf } from "./things";
import type { Player } from "./things/play";

/* THE STAGE beside the pages. On a wide window it stands still at the right and shows the thing of the paper that is in view, or of the
   open one; on the other pages it shows their scene. On a narrow window it is the picture under the title of Teaching, CV and Contact, and a paper
   has its thing in its own card (parts.tsx). The shape behind it is the one that travels (engine.ts). */
export const WIDE = "(min-width: 1000px)";
export const wide = () => matchMedia(WIDE).matches;

/** the paper that is open, said by its own card */
let opened: string | null = null, look = () => {}, back = () => {};
/** the visitor stays on the page: its thing is shown again */
export const again = () => back();
export function papers(id: string, open: boolean) {
  if (open) opened = id; else if (opened === id) opened = null; else return;
  look();
}

/** the one of these that the reader is at: the line that one reads goes down the window as the page goes to its end, so the last one has its turn */
function inView(list: Iterable<Element>): Element | null {
  const rest = document.documentElement.scrollHeight - innerHeight, k = rest > 40 ? Math.min(1, scrollY / rest) : 0, at = innerHeight * (0.3 + 0.55 * k * k);
  let best: Element | null = null, near = 1e9;
  for (const e of list) { const r = e.getBoundingClientRect(), d = r.top > at ? r.top - at : r.bottom < at ? at - r.bottom : 0; if (r.height && d < near) { near = d; best = e; } }
  return best;
}

/** somebody rests on a link or presses it: what that page shows is fetched now */
export const fetchFor = (page: Page) => { if (page === "teaching" || page === "cv" || page === "contact") thingOf(page).catch(() => {}); };

export function Stage({ page }: { page: Page }) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const { play } = useSound();
  const say = useRef(play);
  say.current = play;
  useEffect(() => {
    const over = (e: PointerEvent) => { const a = (e.target as Element | null)?.closest?.("a"); if (a && a.origin === location.origin) fetchFor(pageOf(a.pathname)); };
    addEventListener("pointerover", over, { passive: true });
    return () => { removeEventListener("pointerover", over); player.current?.end(); player.current = null; };
  }, []);

  useEffect(() => {
    const html = document.documentElement, big = matchMedia(WIDE);
    let gone = false, now = "", asked = 0, wait: ReturnType<typeof setTimeout> | undefined, frame = 0, last = 0;
    const show = async (id: string, open: boolean) => {
      const mine = ++asked;
      const [{ thing, hue, shape }, { Player }] = await Promise.all([thingOf(id), import("./things/play")]);
      if (gone || mine !== asked || !box.current) return;
      dress(hue, shape);
      player.current ??= new Player(box.current);
      player.current.show(thing);
      player.current.set(open);
    };
    const choose = () => {
      frame = 0;
      if (gone) return;
      if (page === "publications") {
        const card = opened ? document.getElementById(`pub-${opened}`) : null, r = card?.getBoundingClientRect();
        const open = !!r && r.bottom > 180 && r.top < innerHeight * 0.8, id = open ? opened! : inView(document.querySelectorAll(".pub-sections .pub-entry"))?.id.slice(4) ?? "";
        if (id) html.dataset.stage = id; else delete html.dataset.stage;
        if (!big.matches || !id) return;
        const key = `${id}${open ? "!" : ""}`;
        if (key === now) return;
        // while the page flies by, the stage does not run after every row; a press is answered at once
        const early = open ? 0 : 170 - (performance.now() - last);
        clearTimeout(wait);
        if (early > 0) { wait = setTimeout(choose, early); return; }
        last = performance.now(); now = key;
        show(id, open).catch(() => { now = ""; });
      } else {
        const p = player.current;
        if (!p) return;
        if (page === "cv") p.part = Math.max(0, [...document.querySelectorAll(".cv-page")].indexOf(inView(document.querySelectorAll(".cv-page"))!));
        if (page === "teaching") {
          const list = document.querySelectorAll("main .section"), at = scrollY < 90 && list.length > 1 ? null : inView(list);
          p.part = !at ? 0 : at.querySelector(".fb-grid") ? 3 : at.querySelector(".pub-entry") ? 1 : 2;
        }
      }
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(choose); };
    look = () => { last = 0; soon(); };
    back = () => { if (page === "publications") { now = ""; look(); } else if (page !== "home") void show(page, false).then(soon).catch(() => {}); };
    if (page === "home") { player.current?.end(); player.current = null; if (box.current?.shadowRoot) box.current.shadowRoot.innerHTML = ""; return; }
    if (page === "publications") choose(); else show(page, false).then(soon).catch(() => {});
    // the lists change when somebody filters them, and the sheets of the CV come one after another
    const main = document.querySelector("main"), watch = new MutationObserver(soon);
    if (main) watch.observe(main, { childList: true, subtree: true });
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => { gone = true; look = back = () => {}; delete html.dataset.stage; clearTimeout(wait); cancelAnimationFrame(frame); watch.disconnect(); removeEventListener("scroll", soon); removeEventListener("resize", soon); };
  }, [page]);

  if (page === "home") return null;
  return createPortal(
    <div className="pl-theater pl-banner-art" data-page={page} aria-hidden="true"><div ref={box} className="pl-theater-box" onClick={() => { player.current?.press(); say.current("lift"); }} /></div>,
    document.body,
  );
}
