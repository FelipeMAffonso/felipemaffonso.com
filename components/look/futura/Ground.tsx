"use client";

import { useEffect, useRef } from "react";
import type { Page } from "../types";
import { readNow } from "../reading";
import { keepAwake } from "./awake";
import { watchDaylight, type Light } from "./daylight";
import { drawLine, trackOf } from "./line";
import { ANSWERS, TALK, between, cvForm, edgeOf, gathered, moved, phone, unit, pose, travel, unbuilt, type CvForm, type Inks, type Place, type Pose, type Rgb, type Ring, type Stem } from "./letters";
import { dial, drawNumber, numberForm } from "./number";
import { fetchFace, fetchSaid } from "./fetch";
import { ALPHABET, css, drawField, drawRows, glyph, lineOf, rowsReady } from "./rows";
import { discOf, drawDisc, pressed as row } from "./discs";
import { FACE } from "./signs";
import { drawSpears, FALLS } from "./spears";
import { PAPERS, type Words } from "./words";

/* The one canvas of the theme. It draws the giant letter of the page, the small type along its bowl, the rows of titles beyond its stem, his photo
   or the disc of a paper inside its counter. The page's own layout says where the ring is: the element with data-ring. */

export const GATHER = 0.18; // seconds in which the old letter pulls its strokes in and crosses to the side of the next page, while the old page goes
const CHANGE = 1.05; // seconds from one letter to the next
/** Day and night: the window is ruled in stems as a letter is, and each goes from a hairline to so bold that it touches the next, from the left to the right. */
const ruled: Light = () => {
  const n = phone(innerWidth) ? 5 : 9, step = 100 / n;
  const forms = Array.from({ length: 41 }, (_, f) => {
    const bars = Array.from({ length: n }, (_, i) => {
      const k = Math.max(0, Math.min(1, (f / 40) * 1.55 - (i / (n - 1)) * 0.55)), thin = Math.min(1, k / 0.18), bold = Math.max(0, (k - 0.18) / 0.82), e = bold < 0.5 ? 4 * bold ** 3 : 1 - (2 - 2 * bold) ** 3 / 2;
      const a = i * step, b = a + (k >= 1 ? step + 0.1 : step * (0.025 * thin + 0.975 * e)), y = 100 * (1 - (1 - thin) ** 3);
      return `${a.toFixed(3)}% 0%, ${a.toFixed(3)}% ${y.toFixed(2)}%, ${b.toFixed(3)}% ${y.toFixed(2)}%, ${b.toFixed(3)}% 0%`;
    });
    return `polygon(${bars.join(", ")})`;
  });
  return { forms, ms: 900 };
};
/** Set by the look when a link was pressed: the ground begins at once and does not wait for the next page. */
export const leaving: { at: number; from: Page; to: Page } = { at: 0, from: "home", to: "home" };
/** Where the letter waits for the next page: on that page's side and no larger than the room there, so that it never stands behind words that have come. */
const waiting = (p: Pose, w: number, h: number): Pose => {
  if ((leaving.from === "home") === (leaving.to === "home")) return p;
  const small = phone(w), lim = (p.ring.r + p.ring.w / 2) * 1.3;
  if (leaving.to === "home") return moved(p, w * (small ? 0.7 : 0.74), small ? h * 0.62 : h * 0.5);
  return small ? moved(p, 89 * unit(w), 64 + 100 * unit(w), Math.min(1, (100 * unit(w)) / lim)) : moved(p, edgeOf(w) / 2, h * 0.5, Math.min(1, edgeOf(w) / 2 / lim));
};
const BUILD = 0.95; // seconds in which the first letter is built
/** How softly what has a new goal goes there: after so many seconds two thirds of the way are done. The type that leans on Home, the p that leans when a paper opens,
    the ring that grows then, and the ring that rolls on to another paper. */
const LEAN_HOME = 0.24, LEAN = 0.125, GROW = 0.11, ROLL = 0.14;
const rgb = (hex: string): Rgb => {
  const h = hex.trim().replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
};
const readInks = (): Inks => {
  const s = getComputedStyle(document.documentElement);
  const of = (n: string) => rgb(s.getPropertyValue(n) || "#888888");
  return { paper: of("--fu-paper"), ink: of("--fu-ink"), strong: of("--fu-strong"), ghost: of("--fu-ghost") };
};
const mixInks = (a: Inks, b: Inks, k: number): Inks => {
  const m = (p: Rgb, q: Rgb) => p.map((v, i) => v + (q[i] - v) * k) as Rgb;
  return { paper: m(a.paper, b.paper), ink: m(a.ink, b.ink), strong: m(a.strong, b.strong), ghost: m(a.ghost, b.ghost) };
};

function drawRing(g: CanvasRenderingContext2D, o: Ring) {
  if (o.w < 0.5 || o.to - o.from < 0.001 || o.r <= 0) return;
  g.beginPath();
  g.arc(o.x, o.y, o.r, o.from, o.to);
  g.lineWidth = o.w;
  g.strokeStyle = css(o.c);
  g.stroke();
}

function drawStem(g: CanvasRenderingContext2D, o: Stem) {
  if (o.w < 0.5) return;
  g.save();
  g.translate(o.x, o.y);
  g.rotate(o.phi);
  g.translate(o.d, 0);
  g.fillStyle = css(o.c);
  if (o.b - o.a > 0.5) {
    const e = (o.w / 2) * o.cut;
    g.beginPath();
    g.moveTo(-o.w / 2, o.a - e); g.lineTo(o.w / 2, o.a + e); g.lineTo(o.w / 2, o.b + e); g.lineTo(-o.w / 2, o.b - e);
    g.fill();
  }
  // beyond its end the stem runs on as five thin lines
  const step = o.w / 5, line = step * 0.42;
  for (let i = 0; i < 5; i++) {
    const x = -o.w / 2 + (i * (o.w - line)) / 4;
    if (o.a2 < o.a - 0.5) g.fillRect(x, o.a2, line, o.a - o.a2 + 1);
    if (o.b2 > o.b + 0.5) g.fillRect(x, o.b - 1, line, o.b2 - o.b + 1);
  }
  g.restore();
}

/** The type of a whole ring is one picture that turns. While the ring grows or shrinks the picture grows with it, and is made again when the ring stands. */
let wheel: { of: HTMLCanvasElement; key: string; r: number; w: number } | null = null, rWas = 0;
function drawWheel(g: CanvasRenderingContext2D, o: Ring, text: string, turn: number, on: number, c: Rgb) {
  if (on < 0.02 || o.w < 14 || o.r < 20) return;
  const d = Math.min(2, Math.hypot(g.getTransform().a, g.getTransform().b)), key = `${text}|${css(c)}|${d.toFixed(2)}`, still = Math.abs(o.r - rWas) < 0.02;
  rWas = o.r;
  if (!wheel || wheel.key !== key || (still && (Math.abs(wheel.r - o.r) > 0.6 || Math.abs(wheel.w - o.w) > 1))) {
    const half = o.r + o.w / 2 + 2, of = wheel?.of ?? document.createElement("canvas"), k = of.getContext("2d")!;
    of.width = of.height = Math.ceil(half * 2 * d);
    k.setTransform(d, 0, 0, d, half * d, half * d);
    drawWalk(k, { ...o, x: 0, y: 0 }, text, 0, 1, c);
    wheel = { of, key: document.fonts.check(`500 20px ${FACE}`) ? key : "", r: o.r, w: o.w };
  }
  const half = (wheel.of.width / d / 2) * (o.r / wheel.r);
  g.save();
  g.globalAlpha = on;
  g.translate(o.x, o.y);
  g.rotate(turn);
  g.drawImage(wheel.of, -half, -half, half * 2, half * 2);
  g.restore();
}

/** A line of small type along a circle, repeated until the circle is full. */
function drawWalk(g: CanvasRenderingContext2D, o: Ring, text: string, turn: number, on: number, c: Rgb) {
  const size = Math.round(Math.max(Math.min(15, o.w * 0.62), Math.min(30, o.w * 0.3)));
  if (on < 0.02 || o.w < 14 || o.r < 20) return;
  g.save();
  g.font = `500 ${size}px ${FACE}`;
  g.fillStyle = css(c, on);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const base = o.r - size * 0.33, room = o.to - o.from, closed = room > 6.28;
  const space = size * 0.055;
  const widths = [...text].map((ch) => g.measureText(ch).width + space);
  const once = widths.reduce((a, b) => a + b, 0) / base;
  // the line is stretched a little so that it closes without a seam
  const times = Math.max(1, Math.round((Math.PI * 2) / once));
  const fit = (Math.PI * 2) / (once * times);
  let a = turn;
  for (let n = 0; n < times; n++) {
    [...text].forEach((ch, i) => {
      const half = (widths[i] / base / 2) * fit;
      a += half;
      const seen = (((a - o.from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (closed || (seen > 0.06 && seen < room - 0.06)) {
        g.save();
        g.translate(o.x + Math.cos(a) * base, o.y + Math.sin(a) * base);
        g.rotate(a + Math.PI / 2);
        glyph(g, g.font, size, ch, widths[i] - space, g.fillStyle as string);
        g.restore();
      }
      a += half;
    });
  }
  g.restore();
}

/** The outline of the c, and of the v, to cut the line of type out of them. */
function cvC(g: CanvasRenderingContext2D, f: CvForm) {
  g.beginPath();
  g.arc(f.cx, f.cy, f.R + f.W / 2, f.open, Math.PI * 2 - f.open);
  g.arc(f.cx, f.cy, f.R - f.W / 2, Math.PI * 2 - f.open, f.open, true);
  g.closePath();
}
function cvV(g: CanvasRenderingContext2D, p: Pose) {
  g.beginPath();
  for (const { x, y, d, phi, w, a, b, cut } of [p.stem, p.bar]) {
    const cos = Math.cos(phi), sin = Math.sin(phi), e = (w / 2) * cut, put = (u: number, v: number, first?: boolean) => g[first ? "moveTo" : "lineTo"](x + (d + u) * cos - v * sin, y + (d + u) * sin + v * cos);
    put(-w / 2, a - e, true); put(w / 2, a + e); put(w / 2, b + e); put(-w / 2, b - e);
    g.closePath();
  }
}

/** The strokes of the page's letter; `grow` makes them thicker, to clear a border around them. */
function strokes(g: CanvasRenderingContext2D, p: Pose, grow: number) {
  const fat = (o: Ring): Ring => (o.w < 0.5 ? o : { ...o, w: o.w + grow * 2, from: o.from - (o.to - o.from > 6.2 ? 0 : grow / o.r), to: o.to + (o.to - o.from > 6.2 ? 0 : grow / o.r) });
  const long = (o: Stem): Stem => (o.w < 0.5 ? o : { ...o, w: o.w + grow * 2, a: o.a - grow, b: o.b + grow, a2: o.a - grow, b2: o.b + grow });
  drawStem(g, long(p.stem)); drawStem(g, long(p.bar)); drawRing(g, fat(p.arc)); drawRing(g, fat(p.dot)); drawRing(g, fat(p.ring));
}

export function Ground({ page }: { page: Page }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(page);
  wanted.current = page;

  useEffect(() => {
    const el = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let face: HTMLImageElement | null = null;
    const stopRuled = watchDaylight("fu-ruled", ruled);
    ["100", "500", "900"].forEach((w) => void document.fonts.load(`${w} 20px Jost`));

    let inks = readInks(), inksFrom = inks, inksTo = inks, inksAt = 0;
    const html = document.documentElement;
    const watch = new MutationObserver(() => { inksFrom = inks; inksTo = readInks(); inksAt = performance.now(); });
    watch.observe(html, { attributes: true, attributeFilter: ["class", "data-look", "data-palette"] });

    let w = innerWidth, h = innerHeight;
    let now: Page = wanted.current;
    let from: Pose | null = null, last: Pose | null = null, start = 0, span = BUILD, how: "build" | "gather" | "travel" = "build", pressed = 0, pulled = 0;
    let t = 0, homeAt = 0, before = 0, turn = now === "home" ? 1 : 0, wide = 0;
    let place: Place = { x: w * 0.75, y: h * 0.45, r: Math.min(w, h) * 0.2 };
    // the paper on the stage, the one before it, and how far the ring has rolled
    let paper: Words | null = null, was: Words | null = null, paperAt = -9, wasAt = -9, roll = 0, rolls = 0, down = 1, openAt = 0, leans = false;
    let nearest: Words | null = null, listY = -1, listAt = -1, rested = 0;

    const readPaper = () => {
      const open = document.querySelector(".pub-entry.open"), b = open?.getBoundingClientRect();
      const best = (b && b.bottom > 120 && b.top < h * 0.8 ? open : readNow(document.querySelectorAll(".pub-entry"), h * 0.42))?.id.slice(4);
      return PAPERS.find((p) => p.id === best) ?? null;
    };
    const root = document.documentElement;

    // Teaching: the students' own words, whole, as they stand on the page. The large rows have the short ones.
    let said: { all: string[]; brief: string[] } | null = null, asked = false;
    const wordsOf = (turn: number) => (i: number, large: boolean, before: boolean) => {
      const list = large ? said!.brief : said!.all, n = turn - (before ? 1 : 0);
      return list[(((i * 7 + n * 5) % list.length) + list.length) % list.length];
    };
    // Contact: the hand on the number, the address of the page, and the building
    const levels: number[] = [];
    let hand: { x: number; y: number } | null = null, address: string[] = [], builtAt = 0, rebuilt = 0;
    const point = (e: PointerEvent) => { hand = e.pointerType === "touch" && e.type === "pointermove" ? null : { x: e.clientX, y: e.clientY }; };
    const lift = (e: PointerEvent) => { if (e.pointerType === "touch") hand = null; };
    addEventListener("pointermove", point, { passive: true });
    addEventListener("pointerdown", point, { passive: true });
    addEventListener("pointerup", lift, { passive: true });
    addEventListener("pointercancel", lift, { passive: true });

    const stop = keepAwake(el, (g, ms, size) => {
      ({ w, h } = size);
      const dt = before ? Math.min(0.05, (ms - before) / 1000) : 0;
      before = ms;
      const speed = calm.matches ? 0.4 : 1;
      t += dt * speed;

      if (leaving.at !== pressed) { pressed = leaving.at; from = last; start = ms; span = GATHER; how = "gather"; pulled = 0; }
      else if (how === "gather" && last && leaving.to === now) { from = last; start = ms; span = BUILD; how = "build"; } // the visitor stays: the letter opens again
      if (wanted.current !== now) {
        now = wanted.current; start = ms; span = CHANGE; how = "travel";
        from = last && waiting(gathered(last), w, h);
        // a ring that was scrolled out of the window comes in from its edge
        if (from) {
          const y = Math.max(-from.ring.r * 1.4, Math.min(h + from.ring.r * 1.4, from.ring.y)), by = y - from.ring.y;
          from = moved(from, from.ring.x, from.ring.y + by);
        }
        turn = now === "home" ? 1 : 0;
        homeAt = t; address = []; builtAt = 0;
      }
      const hole = document.querySelector<HTMLElement>("[data-ring]");
      if (hole) {
        const b = hole.getBoundingClientRect();
        if (b.width) place = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 };
      }
      // at the end of the page the alphabet comes up: in a low window the sign gets smaller above it, and is never cut
      const alphabet = !phone(w) && (now === "publications" || now === "teaching") ? document.querySelector<HTMLElement>(".fu-foot")?.getBoundingClientRect().top ?? h : h;
      const low = Math.min(h, Math.max(h * 0.5, alphabet)), reach = place.y + place.r * 1.72 + 12;
      if (low < h && reach > low) { const k = (low - 72) / (reach - 72); place = { x: place.x, y: 72 + (place.y - 72) * k, r: place.r * k }; }
      const k = Math.min(1, (ms - inksAt) / 400);
      inks = k < 1 ? mixInks(inksFrom, inksTo, k) : inksTo;

      // the list is measured when it moved, when a paper was pressed, and else ten times a second
      if (now === "publications" && (listY !== scrollY || listAt !== row.at || ++rested > 5)) { nearest = readPaper(); listY = scrollY; listAt = row.at; rested = 0; }
      const next = now === "publications" ? nearest ?? paper ?? PAPERS[0] : null;
      if (next !== paper) {
        down = next && paper && PAPERS.indexOf(next) < PAPERS.indexOf(paper) ? -1 : 1;
        was = paper; wasAt = paperAt; paper = next; paperAt = t; rolls += down;
        if (next) root.dataset.stage = next.id; else delete root.dataset.stage;
      }
      const opened = !!paper && !phone(w) && !!document.getElementById(`pub-${paper.id}`)?.classList.contains("open");
      // first the ring grows, and the rows lean over when they are ready for it, or after a second
      openAt = opened ? openAt || t : 0;
      leans = opened && (leans || rowsReady.yes || t - openAt > 1.3);
      // the type leans over: by itself on Home, and on Publications while a paper is open, for each paper by another angle
      const lean = now === "home" ? ((t - homeAt) % 24 < 15 ? 1 : 0) : opened && leans ? 0.72 + 0.5 * ((PAPERS.indexOf(paper!) * 0.618) % 1) : 0;
      turn += (lean - turn) * (1 - Math.exp(-dt * (now === "home" ? speed / LEAN_HOME : 1 / LEAN)));
      wide += ((opened ? 1 : 0) - wide) * (1 - Math.exp(-dt / GROW));
      if (Math.abs((opened ? 1 : 0) - wide) < 0.001) wide = opened ? 1 : 0;
      roll += (rolls - roll) * (1 - Math.exp(-dt / ROLL));

      const number = now === "contact" ? numberForm(place.x, place.y, place.r * 2) : null;
      if (number) dial(levels, number, t - homeAt, dt, hand, document.activeElement?.classList.contains("fu-number") ?? false);
      // on Teaching the clock begins with the page, so the first question comes at once
      const to = pose(now, { at: place, w, h: now === "publications" ? low : h, t: now === "teaching" ? t - homeAt : t, turn, wide, levels, inks });
      if (!last) { from = unbuilt(to); start = ms; }
      // the letter never runs ahead of the old words, whose fading begins late when the computer is busy
      if (how === "gather") pulled = Math.min(pulled + dt, (Number(document.querySelector(".fu-go")?.getAnimations()[0]?.currentTime ?? 1e6) / 1000) * 1.1);
      const gone = how === "gather" ? pulled / span : (ms - start) / 1000 / span;
      const p = !from ? to : how === "gather" ? between(from, waiting(gathered(to), w, h), gone) : how === "travel" ? travel(from, to, gone) : between(from, to, gone);
      // a gathered letter waits for the next page; if none comes, it opens again
      if (from && gone > (how === "gather" ? 8 : 1)) { if (how === "gather") { from = p; start = ms; span = BUILD; how = "build"; } else from = null; }
      last = p;

      g.clearRect(0, 0, w, h);
      g.save();
      // on a phone the letter is a picture that ends where the text begins; the p keeps its stem
      const floor = phone(w) ? document.querySelector(now === "home" ? ".hero-bio" : ".page-banner-title")?.getBoundingClientRect().top ?? h : h;
      const cut = () => { g.beginPath(); g.rect(0, 0, w, floor - (now === "home" ? 26 : 6)); g.clip(); };
      if (now === "home") cut();
      g.save();
      if (now !== "home") cut();
      const age = was || !paper ? t - paperAt : 9;
      if (phone(w) && now === "publications") {
        // the picture above the title is low: rows that stand upright would show only pieces of words, so they lie level behind the p
        const x = p.stem.x - p.stem.d + p.stem.w / 2 + 9 * unit(w), top = Math.max(0, place.y - 100 * unit(w));
        g.beginPath(); g.rect(x, top, w - x, h); g.arc(p.ring.x, p.ring.y, p.ring.r + p.ring.w / 2 + 9 * unit(w), 0, 7); g.clip("evenodd");
        drawField(g, { x, y: top, w: w - x, h: floor - top - 14 }, (i, large, before) => lineOf(i, large, before ? was : paper), age, t, p.rows.on, inks, 0, 0.62 * unit(w));
      } else drawRows(g, p, t, inks, w, h, turn, { one: paper, was, age, hurry: opened, wait: wide > 0.02 && wide < 0.98 });
      g.restore();
      if (now === "teaching") {
        if (!asked) { asked = true; fetchSaid().then((x) => { said = x; }, () => { asked = false; }); }
        const small = phone(w), mine = t - homeAt, past = mine - ANSWERS, turn = Math.floor(past / TALK), edge = small ? w : edgeOf(w), top = small ? Math.max(0, place.y - 102 * unit(w)) : 64;
        if (said && p.more.on > 0.01) {
          drawField(g, { x: 0, y: top + (small ? 2 : 10), w: edge, h: (small ? floor : h) - top - 14 }, wordsOf(turn + 1), past - turn * TALK, t, p.more.on, inks, 0, small ? 0.62 * unit(w) : Math.min(1.5, Math.max(1, h / 900)));
          g.globalCompositeOperation = "destination-out";
          strokes(g, p, small ? 9 * unit(w) : 17);
          g.globalCompositeOperation = "source-over";
        }
      }
      strokes(g, p, 0);
      g.restore();
      if (now === "cv" && p.more.on > 0.01) {
        const small = phone(w), f = cvForm(place, w, h), track = trackOf(f, w, h, small);
        g.save();
        g.beginPath(); g.rect(0, 64, small ? w : edgeOf(w) + 20, (small ? floor : h) - 64); g.clip();
        g.fillStyle = css(inks.ink);
        drawLine(g, track, t, p.more.on);
        // where the line is in the letters, it is cut out of them
        strokes(g, p, 0);
        // it goes under the c from below and comes out in its inner round
        for (const [stroke, color, a, b] of [[() => cvC(g, f), css(inks.paper), track.round, track.out + 1.2], [() => cvV(g, p), "#111", track.out - 1, 1e9]] as const) {
          g.save();
          stroke(); g.clip();
          g.fillStyle = color;
          drawLine(g, track, t, p.more.on, a, b);
          g.restore();
        }
        g.restore();
      }
      if (number) {
        const small = phone(w), last = number.lines[2], bottom = last.y + last.h;
        if (!address.length) address = (document.querySelector<HTMLElement>(".contact-block p")?.innerText ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
        const words = (i: number, large: boolean) => (large ? address[i % address.length] : address.join("   "));
        const house = document.querySelector<HTMLElement>(".fu-spears"), b = house?.getBoundingClientRect(), edge = edgeOf(w), end = Math.min(h, (b?.top ?? h) - 20);
        // on a phone the number stands alone: rows beside it would run into its digits
        if (address.length && bottom > -h && !small) {
          const on = p.more.on, size = 1;
          drawField(g, { x: 0, y: 72, w: edge, h: number.lines[0].y - 84 }, words, 9, t, on, inks, 6, size);
          [0, 1].forEach((i) => {
            const y = number.lines[i].y + number.lines[i].h, room = number.lines[i + 1].y - y;
            if (room > 20) drawField(g, { x: 0, y: y + (room - 24) / 2, w: edge, h: 24 }, words, 9, t * (i ? -1 : 1), on, inks, i ? 7 : 0, size);
          });
          drawField(g, { x: 0, y: Math.max(66, bottom + 14), w: edge, h: end - Math.max(66, bottom + 14) }, words, 9, t, on, inks, 9, size);
        }
        drawNumber(g, number, levels, p.more.on, inks);
        if (b && b.top < h && b.bottom > 0) {
          if (house!.dataset.again !== String(rebuilt)) { rebuilt = Number(house!.dataset.again ?? 0); builtAt = builtAt ? t + FALLS : t; }
          if (!builtAt && b.top < h - b.height * 0.35) builtAt = t;
          if (builtAt) drawSpears(g, { x: b.left, y: b.top, w: b.width, h: b.height }, t - builtAt, t, inks, root.classList.contains("dark"));
        }
      }

      const counter = p.ring.r - p.ring.w / 2;
      if (now === "home") face ??= fetchFace();
      if (p.photo.on > 0.01 && face?.complete && face.naturalWidth && counter > 4) {
        g.save();
        g.beginPath();
        g.arc(p.ring.x, p.ring.y, counter + 1, 0, 7);
        g.clip();
        g.globalAlpha = p.photo.on;
        const s = counter * 2.04;
        g.drawImage(face, p.ring.x - s / 2, p.ring.y - s / 2, s, s);
        g.restore();
      }
      if (paper && p.port.on > 0.01 && counter > 8) {
        g.save();
        g.beginPath();
        g.arc(p.ring.x, p.ring.y, counter + 1, 0, 7);
        g.clip();
        g.globalAlpha = p.port.on;
        // the next disc rolls in from the side to which the page moves
        const come = 1 - Math.pow(1 - Math.min(1, (t - paperAt) / 0.4), 3), strong = css(inks.strong), far = counter * 2.04 * down;
        if (was && come < 1) drawDisc(g, discOf(was.id), p.ring.x, p.ring.y - far * come, counter, strong, t - wasAt);
        drawDisc(g, discOf(paper.id), p.ring.x, p.ring.y + (was ? far * (1 - come) : 0), counter, strong, t - paperAt);
        g.restore();
      }
      const text = paper ? paper.title + "   " : ALPHABET;
      (p.ring.to - p.ring.from > 6.28 ? drawWheel : drawWalk)(g, p.ring, text, -t * ((Math.PI * 2) / 80) - roll * 1.4, p.walk.on, p.walk.c);
    });
    return () => {
      stop();
      stopRuled();
      watch.disconnect();
      removeEventListener("pointermove", point); removeEventListener("pointerdown", point); removeEventListener("pointerup", lift); removeEventListener("pointercancel", lift);
      delete root.dataset.stage;
    };
  }, []);

  return <canvas ref={canvas} className="fu-ground" />;
}
