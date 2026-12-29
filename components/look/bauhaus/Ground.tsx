"use client";

import { useEffect, useRef } from "react";
import { keepAwake } from "../futura/awake";
import { watchDaylight, type Light } from "../futura/daylight";
import type { Page } from "../types";
import { readNow } from "../reading";
import { spotAt } from "./play";
import { picturesOf, pressed, TURN } from "./book";
import { SCENES, sceneOf } from "./scenes";
import { outline } from "./shape";
import { drawSpears, LEAVES } from "./spears";
import { HOME, PACE, cast, ease, rest, way, type Composition, type Ink, type Name, type Spot } from "./players";

/* The one canvas of the theme: the floor and the players on it. On a computer the stage stands beside the words, on the left on Home and on the
   right on every other page; on a phone the page's layout says where it is (data-bh-stage). */

type Colors = Record<Ink | "floor" | "lit" | "paper", string> & { glow: boolean };
type Box = { x: number; y: number; s: number };
const ZERO: Spot = { x: 0, y: 0, w: 0, h: 0, r: 180 };
let portrait: HTMLImageElement | null = null;
/** His photo, fetched once, for Home alone. */
export function fetchFace(): HTMLImageElement {
  if (!portrait || (portrait.complete && !portrait.naturalWidth)) { portrait = new Image(); portrait.src = "/looks/bauhaus/portrait.webp"; }
  return portrait;
}
export const phone = (w: number) => w <= 1000; // the narrow layout: the stage above, the words in the whole breadth

/** Set by the look when a link was pressed: the players begin at once and do not wait for the next page. */
export const leaving: { at: number; to: Page } = { at: 0, to: "home" };

/** Where the stage stands on a computer. bauhaus/look.css leaves the same room free (--bh-side). */
function stage(page: Page, w: number, h: number, scrolled: number): Box {
  if (page === "home") {
    const s = Math.min(w * 0.5, h - 64 - 56);
    return { x: Math.max(28, (w * 0.54 - s) / 2), y: 64 + (h - 64 - s) / 2 - scrolled, s };
  }
  const s = Math.min(w * 0.38, h - 64 - 48);
  return { x: w - s - 32, y: 64 + (h - 64 - s) / 2, s };
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const soft = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

const readColors = (): Colors => {
  const s = getComputedStyle(document.documentElement);
  const of = (n: string) => s.getPropertyValue(n).trim() || "#888";
  return { floor: of("--bh-ink"), lit: of("--bh-lit"), paper: of("--bh-paper"), black: of("--bh-g-ink"), red: of("--bh-g-red"), blue: of("--bh-g-blue"), white: of("--bh-paper"), yellow: of("--bh-g-yellow"), dark: of("--bh-g-dark"), light: of("--bh-g-light"), glow: document.documentElement.classList.contains("dark") };
};

/** The lamp: its round light comes out of the button, goes down to the middle of the stage, stands there for a moment as large as the stage, and opens
    over the whole window. */
const lamp = (page: Page): Light => (b) => {
  const w = innerWidth, h = innerHeight, small = phone(w), hole = small ? document.querySelector("[data-bh-stage]")?.getBoundingClientRect() : null;
  const s = small ? { x: hole?.left ?? 0, y: hole?.top ?? h / 2 - w / 2, s: hole?.width || w } : stage(page, w, h, page === "home" ? scrollY : 0);
  const x0 = b.left + b.width / 2, y0 = b.top + b.height / 2, x1 = s.x + s.s / 2, y1 = Math.min(h * 0.7, Math.max(h * 0.3, s.y + s.s / 2)), r1 = s.s * 0.5;
  const all = Math.hypot(Math.max(x1, w - x1), Math.max(y1, h - y1)) + 4;
  const forms = Array.from({ length: 49 }, (_, i) => {
    const k = i / 48, go = ease(k / 0.52), open = ease((k - 0.6) / 0.4);
    const r = 6 + (r1 - 6) * go + (all - r1) * open;
    return `circle(${(i ? r : 0).toFixed(1)}px at ${mix(x0, x1, go).toFixed(1)}px ${mix(y0, y1, go).toFixed(1)}px)`;
  });
  return { forms, ms: 1150 };
};

const WAITS = 1.4; // beats from the arrival until the players of Teaching, CV and Contact begin
const GLOW = 0.045; // by night each player gives light: how far, in shares of the stage
const HOLDS: Name[] = ["rd", "bh", "yb"]; // the three players that hold his portrait

export function Ground({ page }: { page: Page }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(page);
  wanted.current = page;

  useEffect(() => {
    const el = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let face: HTMLImageElement | null = null, builtAt = 0, rebuilt = "";
    let colors = readColors();
    const stopLamp = watchDaylight("bh-lamp", (b) => lamp(wanted.current)(b));
    const watch = new MutationObserver(() => { colors = readColors(); });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-look"] });

    let w = innerWidth, h = innerHeight, seen = "";
    let now: Page = wanted.current, key = "", target: Composition = [], since = 0, t = 0, before = 0, photo = 0, light = 0, scrolled = scrollY, order: Name[] = [], early: Name[] = [], lit = false, shownAt = 0;
    // where each player begins its way, and where it stood in the last picture
    const from = new Map<Name, Spot>(), last = new Map<Name, Spot>(), was = new Map<Name, Ink>(), shown = new Map<Name, Ink>(), under = new Map<Name, Spot>();
    let nearest = "", coming = "", comingAt = 0, listY = -1, listAt = -1, rested = 0;
    let box: Box | null = null, boxFrom: Box | null = null, boxAt = 0;

    const inView = () => {
      const open = document.querySelector(".pub-entry.open"), b = open?.getBoundingClientRect();
      return (b && b.bottom > 140 && b.top < h * 0.8 ? open : readNow(document.querySelectorAll(".pub-entry"), h * 0.4))?.id.slice(4) ?? "";
    };

    const stop = keepAwake(el, (g, ms, size) => {
      ({ w, h } = size);
      const dt = before ? Math.min(0.05, (ms - before) / 1000) : 0;
      before = ms;
      t += dt * (calm.matches ? 0.4 : 1);

      // a pressed link counts as the next page until that page is there, or for 2 seconds
      now = leaving.at && ms - leaving.at < 2000 && leaving.to !== wanted.current ? leaving.to : wanted.current;
      const small = phone(w);
      const hole = small ? document.querySelector<HTMLElement>("[data-bh-stage]")?.getBoundingClientRect() : null;
      const place: Box | null = small ? (hole && hole.width ? { x: hole.left, y: hole.top - (scrollY - scrolled), s: hole.width } : box) : stage(now, w, h, now === wanted.current ? scrollY : 0);
      // at the end of Contact the stage gets smaller above the building, so that the letter stays whole; at the end of the other pages above the row of shapes
      const house = document.querySelector<HTMLElement>(now === "contact" ? ".bh-spears" : ".bh-foot"), site = now !== "home" && now === wanted.current && house ? house.getBoundingClientRect() : null;
      if (site && !small && place) {
        const gap = now === "contact" ? 20 : 8, s = Math.min(place.s, Math.max(place.s * 0.3, site.top - gap - 76));
        if (s < place.s) Object.assign(place, { x: place.x + (place.s - s) / 2, y: Math.min(76, site.top - gap - s), s });
        else place.y = Math.min(place.y, site.top - gap - s);
      }
      scrolled = scrollY; // a fixed drawing comes one picture late, so it goes one step ahead of the page
      if (!place) return;

      // who stands where: a new composition begins as soon as another page or another paper is wanted
      // the list is measured when it moved, when a paper was pressed, and else ten times a second
      if (now === "publications" && (listY !== scrollY || listAt !== pressed.at || ++rested > 5)) {
        // a paper that only passes by while the list is scrolled does not call the players
        const seenNow = inView();
        if (seenNow !== coming) { coming = seenNow; comingAt = ms; }
        listY = scrollY; listAt = pressed.at; rested = 0;
      }
      if (coming && (!nearest || ms - comingAt > 110 || ms - pressed.at < 60)) nearest = coming;
      const id = now === "publications" ? nearest || (key.startsWith("p:") ? key.slice(2).split(" ")[0] : "") || "human-ai-delegation" : "";
      const pictures = id ? picturesOf(id) : null, turn = pictures && id === seen ? Math.floor((t - shownAt) / TURN) % pictures.length : 0;
      const next = id ? `p:${id} ${turn}` : now;
      lit = !!id && !!document.getElementById(`pub-${id}`)?.classList.contains("open");
      if (id !== seen) { // for who reads the page: the paper that stands on the stage
        seen = id; shownAt = t;
        if (id) document.documentElement.dataset.stage = id; else delete document.documentElement.dataset.stage;
      }
      if (next !== key) {
        const moved = key.slice(0, 2) !== next.slice(0, 2);
        if (moved) { boxFrom = box && !small ? { ...box } : null; boxAt = t; }
        key = next;
        target = pictures ? pictures[turn] : SCENES[now]?.first ?? HOME;
        from.clear(); was.clear(); under.clear();
        last.forEach((s, who) => { if (s.w > 0.004) from.set(who, s); });
        // nobody is replaced: who is wanted now and was not there takes over a player of the same form that is not wanted any more, with its color; else it comes
        // out from behind one that stands there. Who is left over slides under one that is wanted.
        const there = [...from.entries()], spare = there.map(([who]) => who).filter((who) => !target.some((p) => p.who === who)), inkOf = (who: Name) => shown.get(who) ?? cast(who)[1];
        const far = (p: Spot, q: Spot) => Math.hypot(p.x - q.x, p.y - q.y), nearest = (p: Spot, all: [Name, Spot][]) => all.reduce((a, b) => (far(p, b[1]) < far(p, a[1]) ? b : a));
        const fresh: Name[] = [];
        for (const p of target) {
          if (from.has(p.who) || !there.length) continue;
          const same = there.filter(([who]) => spare.includes(who) && cast(who)[0] === cast(p.who)[0]);
          const [who, at] = nearest(p, same.length ? same : there);
          was.set(p.who, inkOf(who));
          if (same.length) { from.delete(who); spare.splice(spare.indexOf(who), 1); from.set(p.who, at); }
          else { fresh.push(p.who); from.set(p.who, { ...at, w: at.w * 0.6, h: at.h * 0.6 }); }
        }
        if (pictures && target.length) spare.forEach((who) => { was.set(who, inkOf(who)); under.set(who, nearest(from.get(who)!, target.map((p) => [p.who, p]))[1]); });
        last.clear();
        from.forEach((s, who) => last.set(who, s));
        since = t;
        order = [...spare, ...target.map((p) => p.who)];
        early = [...fresh, ...order.filter((who) => !fresh.includes(who))];
      }
      // the floor slides with the players on it, and is out of the way when the next page's words come
      const slide = boxFrom ? ease((t - boxAt - 0.03) / 0.46) : 1;
      if (slide >= 1) boxFrom = null;
      box = boxFrom ? { x: mix(boxFrom.x, place.x, slide), y: mix(boxFrom.y, place.y, slide), s: mix(boxFrom.s, place.s, slide) } : place;
      g.clearRect(0, 0, w, h);
      if (site && site.top < h && site.bottom > 0) {
        if (!builtAt || house!.dataset.again !== rebuilt) { rebuilt = house!.dataset.again ?? ""; builtAt = site.top < h - site.height * 0.3 ? t + (builtAt ? LEAVES : 0) : 0; }
        if (builtAt) drawSpears(g, { x: site.left, y: site.top, w: site.width, h: site.height }, t - builtAt, t, colors, colors.glow);
      } else if (!site) builtAt = 0;
      if (box.y + box.s * 1.1 < 0 || box.y > h) return;

      // while a paper is open the stage is lit, as a board that is drawn over the floor
      const opened = !small && lit;
      light += Math.sign((opened ? 1 : 0) - light) * Math.min(Math.abs((opened ? 1 : 0) - light), dt / 0.42);
      const fall = soft(light);
      const X = (x: number) => box!.x + x * box!.s, Y = (y: number) => box!.y + y * box!.s;
      const s = box.s, mid = s / 2;
      if (fall > 0) { g.fillStyle = colors.lit; g.fillRect(X(0), Y(0), s, s * fall); }
      g.save();
      g.globalAlpha = 0.2;
      g.strokeStyle = colors.floor;
      g.lineWidth = 1;
      g.beginPath();
      g.rect(X(0), Y(0), s, s);
      g.moveTo(X(0), Y(0.5)); g.lineTo(X(1), Y(0.5)); g.moveTo(X(0.5), Y(0)); g.lineTo(X(0.5), Y(1));
      g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(1)); g.moveTo(X(1), Y(0)); g.lineTo(X(0), Y(1));
      g.moveTo(X(1), Y(0.5)); g.arc(X(0.5), Y(0.5), mid, 0, 7);
      g.stroke();
      g.restore();

      const beats = t - since;
      g.save();
      const scene = id ? null : sceneOf(now), waits = SCENES[now]?.waits ?? WAITS, played = scene && beats > waits ? (beats - waits) % scene.long : -1, back = SCENES[now]?.back, folds = SCENES[now]?.folds;
      if (scene || (small && pictures)) { g.beginPath(); g.rect(X(0), Y(0), s, s); g.clip(); }
      const wide = now === "home" && key === "home" ? 1 : 0;
      photo += (wide - photo) * (1 - Math.exp(-dt * (wide ? (beats > 0.75 ? 5 : 0) : 22)));
      const floor = colors.white;
      if (fall >= 1) colors.white = colors.lit;
      const row = scene && back && played >= 0 ? [...order].sort((a, b) => +back(b, scene.start.has(b) ? spotAt(scene, b, played) : ZERO) - +back(a, scene.start.has(a) ? spotAt(scene, a, played) : ZERO)) : beats < 0.4 ? early : order;
      if (wide) face ??= fetchFace();
      row.forEach((who, n) => {
        const [kind, ink] = cast(who), goal = target.find((p) => p.who === who);
        const start = from.get(who);
        // the players set off one after another; one that has no place gets small where it stands
        const k = Math.min(1, Math.max(0, (beats - (n % 6) * 0.03) / (PACE[ink] * 0.86)));
        let spot: Spot;
        if (goal && scene && played >= 0) {
          const p = spotAt(scene, who, played);
          spot = p;
        } else if (goal && pictures) {
          // the picture of a paper stands still
          spot = way(start && start.w > 0.001 ? start : { ...goal, w: 0, h: 0 }, goal, k, kind);
        } else if (goal) {
          const r = scene ? { dx: 0, dy: 0, dr: 0 } : rest(goal, target.indexOf(goal), beats - 1);
          const end = { x: goal.x + r.dx, y: goal.y + r.dy, w: goal.w, h: goal.h, r: goal.r + r.dr };
          const a = start && start.w > 0.001 ? start : { ...end, w: 0, h: 0 };
          spot = way(a, end, k, kind);
        } else {
          if (!start || start.w < 0.001) return;
          const to = under.get(who);
          spot = to ? way(start, { ...to, w: to.w * 0.3, h: to.h * 0.3 }, k, kind) : { ...start, w: start.w * (1 - soft(k)), h: start.h * (1 - soft(k)) };
          if (k >= 1) spot.w = 0;
        }
        last.set(who, spot);
        if (spot.w < 0.004) return;
        g.save();
        g.translate(X(spot.x), Y(spot.y));
        g.rotate((spot.r * Math.PI) / 180);
        const color = k < 0.45 ? was.get(who) ?? ink : ink, tint = colors[color];
        shown.set(who, color);
        g.fillStyle = tint;
        if (colors.glow && ink !== "white" && ink !== "dark") { g.shadowColor = tint; g.shadowBlur = GLOW * s * size.d; }
        outline(g, kind, spot.w * s, spot.h * s);
        g.fill();
        // on the stage a dark thing has a light edge by night; in a scene it lies on a light sheet and needs none
        if (colors.glow && color === "dark" && !scene) { g.strokeStyle = g.shadowColor = colors.black; g.lineWidth = Math.max(1.5, s * 0.008); g.stroke(); }
        g.shadowBlur = 0;
        if (color === "white" && fall > 0 && fall < 1) { // a hole shows both floors while the light comes down
          g.save(); g.clip(); g.rotate((-spot.r * Math.PI) / 180);
          g.fillStyle = colors.lit;
          g.fillRect(-2 * s, -2 * s, 4 * s, Y(fall) - Y(spot.y) + 2 * s);
          g.restore();
        }
        if (scene && folds?.on === who) {
          g.beginPath();
          folds.line.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * spot.w * s, y * spot.h * s));
          g.lineWidth = Math.max(2, s * 0.011);
          g.strokeStyle = colors.glow ? colors.lit : colors.paper;
          g.stroke();
        }
        if (photo > 0.01 && HOLDS.includes(who) && face?.complete && face.naturalWidth && goal) {
          g.clip();
          g.rotate((-spot.r * Math.PI) / 180);
          // a player has its own strip of the photo and keeps it on its way
          const home = HOME.find((p) => p.who === who)!, side = 0.92 * s;
          g.globalAlpha = photo * (ink === "blue" ? 0.72 : 1);
          g.globalCompositeOperation = "multiply";
          if (who === "rd") {
            // under the board the disc is empty
            const strip = HOME.find((p) => p.who === "yb")!;
            g.beginPath();
            g.rect((-0.5 - home.x) * s, -s, (strip.x - strip.w / 2 + 0.5) * s, 2 * s);
            g.rect((strip.x + strip.w / 2 - home.x) * s, -s, s, 2 * s);
            g.clip();
          }
          g.drawImage(face, (0.5 - home.x) * s - side / 2, (0.555 - home.y) * s - side / 2, side, side);
        }
        g.restore();
      });
      g.restore();
      colors.white = floor;
    });
    return () => {
      stop();
      watch.disconnect();
      stopLamp();
      delete document.documentElement.dataset.stage;
    };
  }, []);

  return <canvas ref={canvas} className="bh-ground" />;
}
