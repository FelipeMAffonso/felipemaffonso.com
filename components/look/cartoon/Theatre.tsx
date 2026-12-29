"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { PAPER_THINGS } from "@/lib/paper-things";
import { useSound } from "@/lib/sound";
import { dayAndNight, srcOf } from "./art";
import { Mascot, mascotNow, stays } from "./Mascot";
import { Reel } from "./Reel";
import { readNow } from "../reading";

/* The one stage of Publications. It shows the paper that somebody has opened, else the one that the pointer or the keyboard is on, else the one that is
   in view while the page scrolls. While the page scrolls the backdrop moves on by one picture with its mascot on it, as film does and the same way as the list, so
   that the stage is never empty. When somebody points at a paper or opens it, its mascot leaves the small card and lands here. On a phone the opened card is the stage, and here only the paper's name is kept for the page. */

const IDS = Object.keys(PAPER_THINGS);
const TINTS = ["teal", "mustard", "red", "blue", "olive", "plum"];
/** The green clover would be lost on olive, so he and the wooden signpost after him change places. */
const OWN: Record<string, string> = { serendipity: "plum", "constructive-choice": "olive" };
/** A paper that is not in the list of things yet gets its color from the letters of its id. */
export const tintOf = (id: string) => OWN[id] ?? TINTS[(IDS.includes(id) ? IDS.indexOf(id) : [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0)) % TINTS.length];
export const fromOf = (id: string) => Math.max(0, IDS.indexOf(id)) * 5;

const WIDE = "(min-width: 1081px)";
export const isWide = () => typeof matchMedia !== "undefined" && matchMedia(WIDE).matches;
/** Is there room for the stage beside the list? */
export function useWide() {
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const m = matchMedia(WIDE), set = () => setWide(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return wide;
}

/** `by`: a hand came to the paper, or the page was read on to it; `way`: 1 when it stands further down in the list than the one before */
type Now = { id: string; open: boolean; by: "hand" | "read"; way: number };
/** The small card that was pointed at last, where it was: an opened paper has none any more. */
let left: { id: string; r: DOMRect } | null = null;
/** the shortest time that a paper has the stage while the page runs by */
const REST = 300;

/** Which paper the stage shows. */
function useNow() {
  const [now, setNow] = useState<Now | null>(null);
  useEffect(() => {
    let raf = 0, pointed: Element | null = null, y = scrollY, shown = "", opened = false, at = -1, since = -1e9, later = 0, mx = -1, my = -1;
    const choose = () => {
      raf = 0;
      const all = [...document.querySelectorAll<HTMLElement>(".pub-entry:not(.ct-copy)")];
      if (!all.length) { delete document.documentElement.dataset.stage; shown = ""; setNow(null); return; }
      const bar = document.querySelector(".pub-filter")?.getBoundingClientRect().bottom ?? 130, line = Math.max(130, Math.min(bar, 260)) + (innerHeight - 130) * 0.16;
      const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.bottom > 150 && r.top < innerHeight - 60; };
      const open = all.find((e) => e.classList.contains("open"));
      if (Math.abs(scrollY - y) > 60) { pointed = null; y = scrollY; }
      const is = open && seen(open) ? open : pointed?.isConnected && seen(pointed) ? pointed : readNow(all, line) ?? all[0];
      const id = is.id.replace(/^pub-/, ""), by = is === open || is === pointed || !shown ? "hand" : "read", n = all.indexOf(is as HTMLElement), way = n < at ? -1 : 1, rest = REST - (performance.now() - since);
      if (id === shown && opened === (is === open)) return;
      if (by === "read" && id !== shown && shown && rest > 0) { clearTimeout(later); later = window.setTimeout(soon, rest); return; }
      if (id !== shown) since = performance.now();
      shown = id; opened = is === open; at = n;
      stays(id);
      document.documentElement.dataset.stage = id;
      setNow({ id, open: opened, by, way });
    };
    const soon = () => { raf ||= requestAnimationFrame(choose); };
    const point = (e: Event) => {
      if (e instanceof PointerEvent) {
        // a row that slides under the resting mouse is not pointed at: only a mouse that has moved points
        if (e.pointerType !== "mouse" || (e.clientX === mx && e.clientY === my)) return;
        mx = e.clientX; my = e.clientY;
      }
      const entry = (e.target as Element | null)?.closest?.(".pub-entry");
      if (!entry || entry === pointed) return;
      const r = entry.querySelector(".ct-stage")?.getBoundingClientRect();
      if (r?.width) left = { id: entry.id.replace(/^pub-/, ""), r };
      pointed = entry; y = scrollY;
      soon();
    };
    const mo = new MutationObserver(soon), page = document.querySelector("main.page");
    if (page) mo.observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    addEventListener("scroll", soon, { passive: true });
    document.addEventListener("pointermove", point, { passive: true });
    document.addEventListener("focusin", point);
    choose();
    return () => {
      cancelAnimationFrame(raf); clearTimeout(later);
      mo.disconnect();
      removeEventListener("scroll", soon);
      document.removeEventListener("pointermove", point);
      document.removeEventListener("focusin", point);
      delete document.documentElement.dataset.stage;
    };
  }, []);
  return now;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Theatre() {
  const now = useNow(), wide = useWide();
  const [scenes, setScenes] = useState<{ id: string; n: number; who?: string; empty?: boolean; way?: number }[]>([]);
  const id = now?.id, way = useRef(1);
  way.current = now?.way ?? 1;
  // the picture before stays until the next one has pushed it out
  useLayoutEffect(() => {
    setScenes((s) => {
      const last = s.at(-1);
      if (!id || last?.id === id) return last ? [...s.slice(0, -1), { ...last, empty: !id }] : s;
      return [...(last ? [{ ...last, who: last.empty ? "" : mascotNow(last.id), way: way.current }] : []), { id, n: (last?.n ?? 0) + 1, way: way.current }];
    });
  }, [id]);
  if (!wide || !scenes.length) return null;
  return (
    <div className="ct-theatre">
      <div className="ct-boards">
        {scenes.map((s, i) => {
          const goes = i < scenes.length - 1, who = goes && s.who;
          // whoever stood on the boards goes out with his own picture
          return (
            <i key={s.n} className={goes ? "ct-goes" : s.n > 1 ? "ct-comes" : ""} style={{ ...dayAndNight(`stage-${tintOf(s.id)}`), "--way": s.way ?? 1 } as CSSProperties}>
              {who && <span className="ct-lands"><Reel name={who} hold={0} little={!srcOf(who)} /></span>}
            </i>
          );
        })}
      </div>
      {now && <Act key={now.id} id={now.id} open={now.open} by={now.by} way={now.way} />}
      <div className="ct-valance" />
    </div>
  );
}

/** The paper's mascot on the boards, the same one while the paper is open. It answers the opening and each press with a squash. */
function Act({ id, open, by, way }: Now) {
  const { play } = useSound();
  const box = useRef<HTMLDivElement>(null), [pressed, setPressed] = useState(0);
  useEffect(() => { if (open) setPressed((n) => n + 1); }, [open]);
  // read on to: it comes with its backdrop. Pointed at or opened: it leaves its card and lands on the boards
  const came = useRef({ by, way });
  useLayoutEffect(() => {
    const el = box.current, is = document.querySelector(`#pub-${CSS.escape(id)} .ct-stage`)?.getBoundingClientRect(), card = is?.width ? is : left?.id === id ? left.r : undefined;
    if (!el) return;
    const boards = document.querySelector<HTMLElement>(".ct-boards i");
    if (came.current.by === "read" && !calm() && boards) {
      const film = { duration: 260, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" }, frame = { clipPath: "inset(2.3% 2.1%)" };
      el.animate([{ transform: `translateY(${boards.offsetHeight * 1.01 * came.current.way}px)` }, { transform: "none" }], film);
      el.parentElement!.animate([frame, frame], 260);
      return;
    }
    const to = el.getBoundingClientRect();
    if (calm() || !card?.width || card.bottom < 60 || card.top > innerHeight) { el.animate([{ opacity: 0 }, { opacity: 1 }], 160); return; }
    const x = card.left + card.width / 2 - to.left - to.width / 2, y = card.bottom - to.bottom, s = Math.max(0.12, card.height / to.height);
    el.animate([
      { transform: `translate(${x}px, ${y}px) scale(${s})`, easing: "cubic-bezier(.3, .6, .5, 1)" },
      { transform: `translate(${x * 0.38}px, ${y * 0.45 - 60}px) scale(${0.35 + s * 0.65})`, offset: 0.5, easing: "cubic-bezier(.5, 0, .8, .5)" },
      { transform: "translate(0, 0) scale(1.05, .93)", offset: 0.84 },
      { transform: "none" },
    ], 330);
  }, [id]);
  return (
    <div className="ct-act" onClick={() => { play("toggle"); setPressed((n) => n + 1); }}>
      <div ref={box} className="ct-lands"><Mascot id={id} from={fromOf(id)} pressed={pressed} /></div>
    </div>
  );
}
