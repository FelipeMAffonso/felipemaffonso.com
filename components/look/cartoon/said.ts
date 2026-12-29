"use client";

import { useEffect, useState } from "react";
import { say as sound, type Cue } from "@/lib/sound";
import { art, DRAWING, ready, srcOf } from "./art";
import { readingLine } from "../reading";

/* What the students wrote is said by the class. The comment that one is reading belongs to one of the four, in turn (pencil, apple, book, eraser), and its
   bubble has that pupil's color. On a computer the pupil of the class at the right says it; on a phone, where the class has scrolled away, each
   bubble has its own small pupil under it. The words stand on the page once and are never repeated or shortened. */

const SHEET = "pupils-talk", CHEER = "pupils-cheer", CARDS = ".fb-grid > .fb-click", REST = 3;
/** What the class does now in place of its rest: it says a comment or it cheers. The number is new each time. */
export type Said = { name: string; order: number[]; n: number };
/** It hears of an award, jumps up, claps, laughs and sits down again. The 13th drawing, in which one sees only one hand of the apple, is left out. */
const GLAD = ([[0, 3], [1, 2], [2, 4], [3, 5], [2, 2], [4, 5], [5, 3], [6, 5], [7, 3], [8, 3], [7, 3], [8, 3], [7, 3], [9, 4], [10, 9], [11, 8], [13, 5], [14, 7], [15, 3], [0, 4]] as const).flatMap(([d, long]) => Array<number>(long).fill(d));
/** The mouth of somebody who talks: which of the pupil's four drawings, each shown for two ticks of the film. The fourth is the one who has finished. */
const MOUTH = [0, 1, 1, 2, 0, 2, 1, 1, 0, 2, 2, 1];
const mouth = (who: number, long: number) => [...Array.from({ length: long }, (_, i) => MOUTH[(i >> 1) % MOUTH.length]), ...Array(12).fill(REST)].map((d) => who * 4 + d);

/** The comment at the reader's eyes: the open one, or in the row at the reading line the left one first and then, as the page goes on, the next. */
function read(cards: HTMLElement[]) {
  const open = cards.findIndex((c) => c.classList.contains("fb-open"));
  if (open >= 0) return open;
  const boxes = cards.map((c) => c.getBoundingClientRect()), line = readingLine(innerHeight * 0.46, boxes[boxes.length - 1]);
  const first = boxes.findIndex((b) => b.top - 20 <= line && b.bottom + 34 > line);
  if (first < 0) return -1;
  const row = boxes.flatMap((b, i) => (Math.abs(b.top - boxes[first].top) < 8 ? [i] : [])), b = boxes[first];
  return row[Math.max(0, Math.min(row.length - 1, Math.floor(((line - b.top + 20) / (b.height + 54)) * row.length)))];
}

/** Follows the reader through the comments, on the page of Teaching only. */
export function useSaid(on: boolean) {
  const [said, setSaid] = useState<Said | null>(null);
  useEffect(() => {
    if (!on || !art(SHEET)) return;
    let now: HTMLElement | null = null, raf = 0, wait = 0, clock = 0, n = 0, gone = false, asked = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : 1, timers = new Set<number>();
    const after = (ms: number, what: () => void) => { const t = window.setTimeout(() => { timers.delete(t); what(); }, ms); timers.add(t); };
    const quiet = () => { clearInterval(clock); now?.removeAttribute("data-ct-said"); now?.style.removeProperty("--ct-d"); now = null; };
    const say = (card: HTMLElement, i: number) => {
      quiet();
      now = card;
      const list = mouth(i % 4, Math.max(16, Math.min(44, Math.round((card.querySelector(".fb-quote")?.textContent ?? "").length / 4))));
      card.dataset.ctSaid = "";
      setSaid({ name: SHEET, order: list, n: ++n });
      // the small pupil under the bubble, which one sees only on a phone
      let t = 0;
      clock = window.setInterval(() => { if (document.hidden) return; card.style.setProperty("--ct-d", String(list[t++])); if (t >= list.length) clearInterval(clock); }, DRAWING * 1000 * calm);
    };
    const look = () => {
      raf = 0;
      const grid = document.querySelector(".fb-grid"), box = grid?.getBoundingClientRect();
      if (!grid || !box || box.top > innerHeight * 1.3) { clearTimeout(wait); if (now) { quiet(); setSaid(null); } return; }
      if (!asked) {
        asked = true;
        void ready(SHEET).then(() => { if (!gone) document.documentElement.style.setProperty("--ct-pupils", `url(${srcOf(SHEET)})`); });
      }
      const cards = [...document.querySelectorAll<HTMLElement>(CARDS)], i = read(cards), card = cards[i];
      if (card === now) return;
      clearTimeout(wait);
      // whoever only scrolls past is not interrupted by four voices
      if (card) wait = window.setTimeout(() => say(card, i), 220);
      else if (now) { quiet(); setSaid(null); }
    };
    const wake = () => { raf ||= requestAnimationFrame(look); };
    // a press on a comment, on Shuffle or on a filter changes the cards a moment later
    const later = () => { wake(); after(400, wake); };
    // the class cheers once when the awards come into view, without a sound, and each time somebody opens one
    let glad = false;
    const cheer = () => { if (art(CHEER)) void ready(CHEER).then(() => { if (!gone) setSaid({ name: CHEER, order: GLAD, n: ++n }); }); };
    const seen = new IntersectionObserver((all) => { if (!glad && all.some((e) => e.isIntersecting)) { glad = true; seen.disconnect(); after(1500, () => { if (!now) cheer(); }); } }, { threshold: 0.6 });
    const first = document.querySelector(".expand-list .pub-entry");
    if (first) seen.observe(first);
    // whoever opens a comment, by hand or by key, hears its pupil murmur: once, and never while one only reads. An award that is opened has its own sound, so the class
    // is glad without one
    const open = (e: MouseEvent | KeyboardEvent) => {
      if ("key" in e && e.key !== "Enter" && e.key !== " ") return;
      const at = e.target as Element | null, card = at?.closest?.<HTMLElement>(CARDS), line = at?.closest?.(".expand-list .pub-citation");
      // a comment is a button, so a key ends in a click of its own
      if (card && !("key" in e) && !card.classList.contains("fb-open")) after(160, () => sound(`talk${([...document.querySelectorAll(CARDS)].indexOf(card) % 4) + 1}` as Cue));
      if (line?.getAttribute("aria-expanded") === "false") { glad = true; cheer(); }
    };
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    addEventListener("click", later);
    addEventListener("click", open, true);
    addEventListener("keydown", open, true);
    wake();
    return () => {
      gone = true;
      seen.disconnect();
      quiet();
      timers.forEach((t) => clearTimeout(t));
      clearTimeout(wait);
      cancelAnimationFrame(raf);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      removeEventListener("click", later);
      removeEventListener("click", open, true);
      removeEventListener("keydown", open, true);
      document.documentElement.style.removeProperty("--ct-pupils");
    };
  }, [on]);
  return said;
}
