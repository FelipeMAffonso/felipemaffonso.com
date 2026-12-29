"use client";

import { useEffect, useRef } from "react";
import { keepAwake } from "../futura/awake";
import type { Page } from "../types";
import { readingLine } from "../reading";
import { bend, clamp, tube, word, type Tube } from "./letters";
import { dayAndNight } from "./night";
import { fetchPhoto, makePhoto } from "./photo";
import { makePress } from "./press";
import { spears } from "./spears";
import { wordsOf } from "./words";

/* The one canvas of the theme. It says for every picture where each word belongs (layout), and the press moves the tubes there. By a wide window it lies behind
   the page; on a phone it lies over it, transparent, because there the wall of words is a strip under the bar and the list goes by beneath it (look.css). */

/** Set by a click on another page: the tubes set out at once, before that page is there. */
export const going: { to: Page | null; at: number } = { to: null, at: -9e9 };

export const NARROW = 900; // px; look.css has the same number
const FIRST: Partial<Record<Page, string[]>> = { publications: ["Human", "Point", "Sick", "Precise"], teaching: ["Awards", "Innovation", "Engagement", "Experience"] };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type Part = { el: HTMLElement; words: string[] };

/** The parts of the page that have a word, one for each line of the page. */
function partsOf(page: Page): Part[] {
  const sel = page === "publications" ? ".pub-entry" : page === "teaching" ? "main .section-title, main .pub-entry, main .course-list li, main .fb-grid > *" : "";
  if (!sel) return [];
  const out: Part[] = [];
  let before = -1e9;
  document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
    const top = el.getBoundingClientRect().top;
    if (Math.abs(top - before) < 24) return; // the second card of a line
    const words = wordsOf(el, out.at(-1)?.words[0]);
    if (words) { out.push({ el, words }); before = top; }
  });
  return out;
}

export function Ground({ page }: { page: Page }) {
  const canvas = useRef<HTMLCanvasElement>(null), now = useRef(page);
  now.current = page;

  useEffect(() => {
    const el = canvas.current!, html = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
    const press = makePress(), photo = makePhoto(), mouse = { x: -1, y: -1 }, push = { x: 0, y: 0, at: -9 };
    let time = 0, before = 0, tilt = 0.56, eye = 0, eyeTo = 0, parts: Part[] = [], asked = 0, shown = page, since = 0, sweeps: number[] = [], swept = going.at, wanted = false, seen: Element | null = null, sway = 0, lastY = scrollY, w = innerWidth, h = innerHeight, hs = html.clientHeight, night = false;
    html.dataset.opLive = "";

    const inBox = (x: number, y: number, W: number, H: number) => mouse.x > x && mouse.x < x + W && mouse.y > y && mouse.y < y + H;
    const lens = (x: number, y: number, W: number, H: number, phase: number, idle = 0.5, hand = 2.1) => (inBox(x, y, W, H) ? { at: (mouse.x - x) / W, much: hand } : { at: 0.5 + 0.62 * Math.sin(time * 0.42 + phase), much: idle });

    /** Which part of the page is read: a number with a rest at each part, so that the words move with the hand that scrolls. */
    function read(narrow: boolean, floor: number) {
      if (!parts.length) return;
      const boxes = parts.map((p) => p.el.getBoundingClientRect()), mid = (b: DOMRect) => b.top + Math.min(b.height, 160) / 2;
      const line = readingLine(narrow ? floor + 70 : h * 0.46, boxes[boxes.length - 1]);
      let at = 0, open = false;
      for (let i = 0; i < parts.length; i++) {
        const b = boxes[i], c = mid(b);
        if (parts[i].el.classList.contains("open") && b.bottom > floor + 60 && b.top < h * 0.8) { at = i; open = true; break; }
        if (c < line) { at = i; continue; }
        if (i) { const pc = mid(boxes[i - 1]), f = clamp((line - pc) / Math.max(1, c - pc)); at = i - 1 + f * f * f * (f * (f * 6 - 15) + 10); }
        for (let j = i; j < parts.length; j++) if (parts[j].el.classList.contains("open") && boxes[j].bottom > floor + 60 && boxes[j].top < h * 0.8) { at = j; open = true; }
        break;
      }
      if (!open && mouse.y > floor && mouse.x > 0 && mouse.x < w * 0.6) { const i = boxes.findIndex((b) => mouse.y > b.top - 7 && mouse.y < b.bottom + 7); if (i >= 0) at = i; }
      eyeTo = at;
      const it = parts[Math.round(at)]?.el;
      if (it && it !== seen) {
        document.querySelectorAll("[data-now]").forEach((e) => e.removeAttribute("data-now"));
        const card = it.closest(".fb-grid");
        if (card) { const top = it.getBoundingClientRect().top; [...card.children].forEach((c) => { if (Math.abs(c.getBoundingClientRect().top - top) < 24) c.setAttribute("data-now", ""); }); }
        else it.setAttribute("data-now", "");
        seen = it;
        html.dataset.stage = it.id.replace(/^(pub|award)-/, "") || (parts[Math.round(at)].words[0] ?? "").toLowerCase();
      }
    }

    /** The words of all parts stand on each other: the one that is read swells, the others are squeezed. */
    function wall(out: Tube[], goal: Page, x: number, y0: number, W: number, y1: number, strip: boolean) {
      const room = y1 - y0, names: string[][] = parts.length && goal === shown ? parts.map((p) => p.words) : (FIRST[goal] ?? []).map((t) => [t]), reach = strip ? 1.75 : 3.6;
      if (room < 24 || !names.length) return;
      const size = (d: number) => ((strip ? 0.06 : 0.1) + 1.22 * Math.exp(-d * d * 1.25) + 0.24 * Math.exp(-d * d * 0.22)) * clamp((reach - Math.abs(d)) * 1.6);
      let sum = 0;
      const list = names.map((t, i) => ({ t, i, s: size(i - eye) })).filter((o) => o.s > 0.004);
      for (const o of list) sum += o.s;
      let y = y0;
      for (const o of list) {
        const H = (room * o.s) / sum, big = Math.abs(o.i - eye) < 0.6 || inBox(x, y, W, H);
        if (H > 5) word(out, `p${o.i}`, o.t[Math.floor(time / 5) % o.t.length], x, y, W, H * 1.05, o.i + 4, time, { lens: big ? lens(x, y, W, H, o.i, 0.4, 1.7) : null, strip, sway });
        y += H;
      }
    }

    function layout(goal: Page, scroll: number, strip: { top: number; bottom: number } | null, box: DOMRect | undefined): Tube[] {
      const out: Tube[] = [], narrow = w < NARROW, m = narrow ? 14 : w * 0.028, W = w - 2 * m, hand = mouse.x < 0 ? null : mouse;
      if (goal === "home") {
        const y = 92 - scroll;
        if (narrow) {
          const H = hs * 0.185;
          if (y + 2.2 * H < -80) return out;
          word(out, "a", "Felipe M.", m, y, W, H, 1, time, { lens: lens(m, y, W, H, 0), page: true, sway });
          word(out, "b", "Affonso", m, y + H * 1.02, W, H * 1.05, 3, time, { lens: lens(m, y + H, W, H, 2), page: true, sway });
          return out;
        }
        const all = hs * 0.625, W2 = w * 0.6, up = inBox(m, y, W, all) ? ((mouse.y - y) / all < tilt ? 0.66 : 0.42) : 0.56 + 0.05 * Math.sin(time * 0.37);
        tilt = lerp(tilt, up, 0.1);
        const H1 = all * tilt, H2 = all - H1;
        // two long tubes come from behind his photo and go out of the window
        out.push(tube("x", "Y", w * 0.47 + 50 * Math.sin(time * 0.23), y + all * 0.9, w * 1.1, y + all * (0.26 + 0.05 * Math.sin(time * 0.3)), hs * 0.15, { page: true }));
        out.push(bend("x2", "P", [w * 1.06, y + all * 0.62], [[w * 0.97, y + all * 0.66, w * 0.955, y + all * 0.9, w * 0.965, y + all * 1.12], [w * 0.975, y + all * 1.3, w * 0.94, y + all * 1.46 + 20 * Math.sin(time * 0.4), w * 0.9, y + all * 1.62]], hs * 0.1, hs * 0.1, { page: true }));
        word(out, "a", "Felipe M.", m, y, W, H1 * 1.05, 1, time, { lens: lens(m, y, W, H1, 0), page: true, sway });
        word(out, "b", "Affonso", m, y + H1, W2, H2, 3, time, { lens: lens(m, y + H1, W2, H2, 2), page: true, sway });
        return out;
      }
      const top = 92 - scroll, high = goal === "cv" ? hs * (narrow ? 0.24 : 0.42) : hs * (narrow ? 0.19 : 0.46), X = w * 0.602, WW = w * 0.386;
      if (top + high > -80) {
        if (goal === "cv") {
          const W1 = narrow ? W : w * 0.57;
          word(out, "t", "Curriculum", m, top, W1, high * 0.52, 2, time, { lens: lens(m, top, W1, high * 0.5, 1), page: true, sway });
          word(out, "u", "Vitae", m, top + high * 0.5, W1, high * 0.52, 5, time, { lens: lens(m, top + high * 0.5, W1, high * 0.5, 3), page: true, sway });
        } else word(out, "t", goal === "contact" ? "Contact" : goal === "teaching" ? "Teaching" : "Publications", m, top, W, high, 2, time, { lens: lens(m, top, W, high, 1), page: true, sway });
      }
      const under = Math.max(66, top + high + hs * 0.015);
      if (goal === "cv") {
        // C and V as high as the window: scrolling through the CV gives the room from the one to the other
        const far = clamp(scroll / Math.max(1, html.scrollHeight - innerHeight)), at = 0.2 + 0.6 * far + 0.09 * Math.sin(time * 0.5);
        if (!narrow) word(out, "cv", "CV", X, 66, WW, h - 50, 7, time, { lens: inBox(X, 66, WW, h) ? { at: (mouse.x - X) / WW, much: 1.6 } : { at, much: 0.95 }, sway });
        else if (box) word(out, "cv", "CV", m, box.top, W, box.height, 7, time, { lens: { at: 0.5 + 0.4 * Math.sin(time * 0.6), much: 0.9 }, page: true, sway });
      } else if (goal === "contact") {
        const room = h - under - 26;
        if (!narrow) spears(out, X, Math.max(under + 14, h - 26 - Math.min(room, WW * 1.15)), WW, Math.min(room, WW * 1.15), { time, night, push, hand });
        else if (box) spears(out, m, box.top + 10, W, box.height - 20, { time, night, push, hand: null, page: true });
      } else if (narrow) { const a = strip ?? { top: top + high + 8, bottom: top + high + 8 + hs * 0.2 }; wall(out, goal, m, a.top + 4, W, a.bottom - 4, !!strip); }
      else wall(out, goal, w * 0.613, under, w * 0.375, h + 26, false); // clear of the row, which covers the whole column
      return out;
    }

    const stop = keepAwake(el, (g, ms, size) => {
      const real = before ? Math.min(0.034, (ms - before) / 1000) : 0.016, dt = real * (calm.matches ? 0.5 : 1);
      before = ms;
      time += dt;
      w = size.w; h = size.h; hs = html.clientHeight || h;
      night = html.classList.contains("dark");
      const here = now.current;
      if (here !== shown) { shown = here; since = time; parts = []; asked = 0; seen = null; eye = eyeTo = 0; if (going.to === here) going.to = null; delete html.dataset.stage; }
      const goal = going.to ?? shown, leaves = goal !== shown;
      if (goal === "home" && !wanted) { wanted = true; fetchPhoto().catch(() => { setTimeout(() => (wanted = false), 4000); }); }
      // a page that has just come is at its top as soon as the router has scrolled it there
      const settled = !leaves && (time - since > 0.25 || scrollY < 60), y = settled ? scrollY : 0;
      if (settled && !leaves) press.scrolled(lastY - y);
      const speed = settled ? (y - lastY) / Math.max(0.008, real) : 0;
      // the lean of all letters follows the hand that scrolls within about 0.3 s
      sway += (clamp(speed / 2600, -1, 1) - sway) * (1 - Math.exp(-dt * 7));
      lastY = y;
      if (going.at !== swept) { swept = going.at; if (going.to && !calm.matches) sweeps.push(time); }

      const narrow = w < NARROW;
      if (--asked < 0) { parts = leaves ? parts : partsOf(shown); asked = 14; }
      const row = narrow && !leaves && (goal === "publications" || goal === "teaching") ? document.querySelector(".pub-filter:not(.pub-filter-static)")?.getBoundingClientRect() : undefined;
      const strip = row ? { top: row.top, bottom: row.top + hs * 0.2 + 4 } : null;
      if (!leaves) read(narrow, row ? row.bottom : 130);
      // the swelling is with the row that is read after about 0.25 s
      eye = lerp(eye, eyeTo, 1 - Math.exp(-dt * 10));
      const box = narrow && !leaves ? document.querySelector(".op-box")?.getBoundingClientRect() : undefined;

      const list = layout(goal, y, strip, box);
      sweeps = sweeps.filter((at) => time - at < 0.8);
      for (const at of sweeps) {
        const age = time - at, up = Math.round(at * 10) % 2 ? 1 : -1, x = age < 0.3 ? 0.5 : 2.2, long = 0.75, slope = 0.32 * up, from = (c: number) => tube("", "O", (c - long) * w, h * (0.5 + slope), (c + long) * w, h * (0.5 - slope), h * 0.2).v;
        list.unshift({ ...tube(`sweep${at}`, (["Y", "O", "G", "P"] as const)[Math.floor(at * 7) % 4], 0, 0, 0, 0, 1), v: from(x), from: from(-1.1) });
      }
      const change = leaves || time - since < 0.5;
      press.place(list, w, h, time, change ? 1e9 : Math.min(w, h) * 0.4);
      press.step(dt / 2, night); press.step(dt / 2, night);
      g.clearRect(0, 0, w, h);
      press.print(g, time, night, push, h, strip);
      const face = goal === "home" ? document.querySelector(".op-portrait")?.getBoundingClientRect() : null;
      photo.step(dt, goal === "home");
      photo.print(g, face ?? null, w, h, time, night, mouse.x < 0 ? null : mouse);
    });

    const light = dayAndNight();
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; } };
    const out = () => { mouse.x = mouse.y = -1; };
    const down = (e: PointerEvent) => Object.assign(push, { x: e.clientX, y: e.clientY, at: time });
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down, { passive: true });
    html.addEventListener("pointerleave", out);
    return () => {
      stop();
      light();
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", down);
      html.removeEventListener("pointerleave", out);
      delete html.dataset.opLive;
      delete html.dataset.stage;
      document.querySelectorAll("[data-now]").forEach((e) => e.removeAttribute("data-now"));
    };
    // the canvas lives as long as the theme; the page is read from `now`
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvas} className="op-ground" />;
}
