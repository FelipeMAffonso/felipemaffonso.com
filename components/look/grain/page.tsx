"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ITEMS } from "@/components/pub-filter/data";
import { pageOf, type Page } from "../types";
import type { Picture } from "./bodies";
import { paperForm, paperSix, plain } from "./colors";
import { kindNow, now, picture, start } from "./engine";
import { dayAndNight } from "./night";

/* What the Grain look puts on the page beside the site's own words: empty places. The engine draws into them on its one canvas behind the page. A browser
   that cannot draw it shows the same colors as plain gradients, and his photo. */
export const WIDE = "(min-width: 1000px)";
export const wide = () => matchMedia(WIDE).matches;
const IDS = ITEMS.map((i) => i.pub.id);

/* ---------- the things, fetched when the page needs them ---------- */
const had = new Map<string, Promise<Picture>>();
const keep = (id: string, make: () => Promise<Picture>) => { let job = had.get(id); if (!job) { job = make(); had.set(id, job); job.catch(() => had.delete(id)); } return job; };
export const thingOf = (id: string) => keep(id, async () => { const { NEW, THINGS } = await import("./things"); return THINGS[id] ?? NEW; });
export const sceneOf = (page: "teaching" | "cv" | "contact") => keep(`page ${page}`, async () => (await import("./scenes"))[page]);
/** somebody rests on a link or presses it: what that page shows is fetched now */
export const fetchFor = (page: Page) => { if (page === "publications") import("./things").catch(() => {}); else if (page !== "home") sceneOf(page).catch(() => {}); };

/** the paper that is open, said by its own card */
let opened: string | null = null, look = () => {}, back = () => {};
/** the visitor stays on the page: its thing is shown again */
export const again = () => back();
function papers(id: string, open: boolean) {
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

/** THE STAGE beside the pages. On a wide window it stands still at the right and shows the thing of the paper that is in view, or of the open one; on
    the other pages it shows their scene. On a narrow one it is the picture under the title, and the thing of a paper stands in its own card. */
function Stage({ page }: { page: Page }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const over = (e: PointerEvent) => { const a = (e.target as Element | null)?.closest?.("a"); if (a && a.origin === location.origin) fetchFor(pageOf(a.pathname)); };
    addEventListener("pointerover", over, { passive: true });
    return () => removeEventListener("pointerover", over);
  }, []);
  useEffect(() => {
    if (page === "home") { now()?.play(null, null); return; }
    const html = document.documentElement, big = matchMedia(WIDE);
    let gone = false, was = "", asked = 0, wait: ReturnType<typeof setTimeout> | undefined, frame = 0, last = 0;
    const show = async (id: string, open: boolean) => {
      const mine = ++asked, card = document.getElementById(`pub-${id}`);
      now()?.wear(id, card?.querySelector(".g-disc"));
      const thing = await thingOf(id);
      if (gone || mine !== asked) return;
      const host = big.matches ? box.current : open ? card?.querySelector<HTMLElement>(".g-big") ?? null : null;
      now()?.play(host, host ? thing : null);
    };
    const choose = () => {
      frame = 0;
      if (gone) return;
      if (page !== "publications") {
        const rest = html.scrollHeight - innerHeight, far = rest > 40 ? Math.min(1, scrollY / rest) : 0;
        let part = 0;
        if (page === "teaching") { const list = document.querySelectorAll("main .section"), at = scrollY < 90 && list.length > 1 ? null : inView(list); part = !at ? 0 : at.querySelector(".fb-grid") ? 3 : at.querySelector(".pub-entry") ? 1 : 2; }
        now()?.tell(part, far);
        return;
      }
      const card = opened ? document.getElementById(`pub-${opened}`) : null, r = card?.getBoundingClientRect();
      const open = !!r && r.bottom > 180 && r.top < innerHeight * 0.8, id = open ? opened! : inView(document.querySelectorAll(".pub-sections .pub-entry"))?.id.slice(4) ?? "";
      if (id) html.dataset.stage = id; else { delete html.dataset.stage; return; }
      const key = `${id}${open ? "!" : ""}${big.matches}`;
      if (key === was) return;
      // while the page flies by, the stage does not run after every row; a press is answered at once
      const early = open ? 0 : 170 - (performance.now() - last);
      clearTimeout(wait);
      if (early > 0) { wait = setTimeout(choose, early); return; }
      last = performance.now(); was = key;
      show(id, open).catch(() => { was = ""; });
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(choose); };
    look = () => { last = 0; soon(); };
    const scene = async () => {
      if (page === "publications") return;
      const it = await sceneOf(page).catch(() => null);
      if (it && !gone) { now()?.play(box.current, it); choose(); }
    };
    back = () => { if (page === "publications") { was = ""; look(); } else void scene(); };
    if (page === "publications") {
      choose();
      Promise.all([...document.querySelectorAll(".pub-sections .pub-entry")].map(async (e) => { const id = e.id.slice(4); return { id, thing: await thingOf(id) }; })).then((list) => { if (!gone) now()?.thumbs(list); }).catch(() => {});
    } else void scene();
    // the lists change when somebody filters them, and the sheets of the CV come one after another
    const main = document.querySelector("main"), watch = new MutationObserver(soon);
    if (main) watch.observe(main, { childList: true, subtree: true });
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => { gone = true; look = back = () => {}; delete html.dataset.stage; clearTimeout(wait); cancelAnimationFrame(frame); watch.disconnect(); removeEventListener("scroll", soon); removeEventListener("resize", soon); };
  }, [page]);
  if (page === "home") return null;
  return createPortal(<div ref={box} className="g-stage" data-page={page} aria-hidden="true" onClick={() => now()?.press()} />, document.body);
}

export function Ground({ page }: { page: Page }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef(page);
  const [there, setThere] = useState(false);
  useLayoutEffect(() => {
    const html = document.documentElement, kind = kindNow();
    html.dataset.kind = kind;
    const stop = start(canvas.current!, first.current, kind, IDS), night = dayAndNight();
    setThere(true);
    return () => { night(); stop(); delete html.dataset.kind; };
  }, []);
  useLayoutEffect(() => { const at = document.documentElement.dataset; at.at = page; return () => { delete at.at; }; }, [page]);
  return <><canvas ref={canvas} className="g-ground" />{there && <Stage page={page} />}</>;
}

/** his photo: the engine prints it in the colors of the page */
export function Portrait() {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const e = img.current;
    if (!e) return;
    const say = () => picture(e);
    if (e.complete && e.naturalWidth) say(); else e.addEventListener("load", say, { once: true });
    return () => e.removeEventListener("load", say);
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="g-face"><img ref={img} src="/images/headshot.jpg" alt="Felipe M. Affonso" width={591} height={775} /></div>;
}

/** a paper in its row: its disc, which shows its thing; on a narrow window also the place where the thing stands when the paper is open */
export function Paper({ id, open }: { id: string; open: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => { papers(id, open); return () => papers(id, false); }, [id, open]);
  // on a narrow window the picture stands under the citation and the buttons, whose height is the page's to say
  useLayoutEffect(() => {
    const e = root.current?.parentElement, cite = e?.querySelector<HTMLElement>(".pub-citation"), links = e?.querySelector<HTMLElement>(".pub-links");
    if (!e || !cite || !root.current) return;
    const tell = () => { if (wide()) return; root.current?.style.setProperty("--cite", `${cite.offsetHeight}px`); root.current?.style.setProperty("--links", `${links?.offsetHeight ?? 0}px`); };
    const watch = new ResizeObserver(tell);
    watch.observe(cite);
    if (links) watch.observe(links);
    return () => watch.disconnect();
  }, []);
  return (
    <span ref={root} className="g-paper" aria-hidden="true">
      <span className="g-disc" data-disc={id} style={{ ["--own" as string]: plain(paperSix(id), paperForm(id)[0]) }} />
      {open && <span className="g-big" onClick={() => now()?.press()} />}
    </span>
  );
}

/** the page ends in a piece of the bare gradient */
export function Footer() {
  return <div className="g-foot" aria-hidden="true" />;
}
