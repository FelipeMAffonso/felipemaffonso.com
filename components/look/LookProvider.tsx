"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { LOOK_KEY, lookOf, type LookId } from "@/lib/looks";
import { say, setVoice, wanted } from "@/lib/sound";
import { HANDS, holdLink } from "./link";
import { MODULES } from "./modules";
import "./paper.css";
import { pageOf, type LookModule, type Page } from "./types";
import { printing } from "./settle";
import { turn } from "./turn";

/* One look at a time (Felipe, Dec 27, 2026: "load each theme one at a time once you change the theme instead of having everything
   pre-loaded"). Nothing of a look is fetched before somebody presses it. The look in use stays on the screen until the pressed one is there
   whole; then they change places, the old one stops drawing and its sheet is switched off. `coming` is the look that is on its way. */
type Ctx = { look: LookId; mod: LookModule | null; coming: LookId | null; choose: (id: LookId, from?: DOMRect, wait?: number) => void; reach: (id: LookId) => void };
const LookContext = createContext<Ctx>({ look: "site", mod: null, coming: null, choose: () => {}, reach: () => {} });
export const useLook = () => useContext(LookContext);

const asked = new Map<LookId, Promise<void>>();
const loaded = new Map<LookId, LookModule>();
const AGAIN = "site-look-again"; // this tab has loaded itself again for a look once
const FIRST_SCREEN = 2500; // ms that the pictures of a look's first screen may take before the look is shown without them
const OPENED = 500; // the same for a page that is opened directly, where nothing else is on the screen

/** This browser cannot show the look at all (`works` in types.ts): another try would change nothing. */
class CannotShow extends Error {}
const pause = (ms: number) => new Promise<void>((next) => setTimeout(next, ms));
/** What a look needs may fail to arrive on a bad line: it is asked for three times. */
const insist = <T,>(load: () => Promise<T>, left = 3): Promise<T> => load().catch((e) => {
  if (left <= 1) throw e;
  return pause(700).then(() => insist(load, left - 1));
});

/** The sounds of the looks, fetched with the first look that is chosen. A look without them speaks as the site does. */
let voices: Promise<typeof import("./voices") | null> | undefined;
const voiceFor = async (id: LookId) => (id === "site" ? null : (await (voices ??= insist(() => import(/* webpackChunkName: "look-voices" */ "./voices")).catch(() => ((voices = undefined), null))))?.voiceOf(id) ?? null);

const sheetOf = (id: LookId) => document.querySelector<HTMLLinkElement>(`link[data-look-css="${id}"]`);
const fetchSheet = (id: LookId, href: string) => new Promise<void>((done, lost) => {
  const there = sheetOf(id);
  if (there?.sheet) return done();
  const link = there ?? document.createElement("link");
  const gone = () => (link.remove(), lost(new Error(`the sheet of ${id}`)));
  link.addEventListener("load", () => done(), { once: true });
  link.addEventListener("error", gone, { once: true });
  if (there) return void setTimeout(() => (there.sheet ? done() : gone()), 4000); // the head's own link may have failed before anybody listened
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.lookCss = id;
  document.head.appendChild(link);
});

/** Fetches one look: its sheet, its fonts, what it draws and its sounds. It fails when a part is lost for good; a later press asks again. */
function fetchLook(id: LookId): Promise<void> {
  const had = asked.get(id);
  if (had) return had;
  const { css, fonts } = lookOf(id);
  const letters = (fonts ?? []).map((href) => new Promise<void>((done) => {
    const there = document.querySelector<HTMLLinkElement>(`link[as="font"][href="${href}"]`); // the head has asked for it already (lib/looks.ts)
    if (there?.dataset.here) return done();
    if (there) return ["load", "error"].forEach((e) => there.addEventListener(e, () => done(), { once: true }));
    const link = document.createElement("link");
    Object.assign(link, { rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous", href, onload: () => done(), onerror: () => done() });
    document.head.appendChild(link);
  }));
  const load = MODULES[id];
  const all = Promise.all([
    css && insist(() => fetchSheet(id, css)),
    load && insist(load).then(async (m) => { if (m.default.works && !(await m.default.works())) throw new CannotShow(id); loaded.set(id, m.default); }),
    voiceFor(id),
    Promise.race([Promise.all(letters), pause(FIRST_SCREEN)]),
  ]).then(() => { try { sessionStorage.removeItem(AGAIN); } catch { /* a browser that keeps nothing has nothing to forget */ } });
  asked.set(id, all);
  all.catch(() => asked.delete(id));
  return all;
}

/** A tab that is older than the site's last build asks for files that are gone. It loads itself again, once; the choice is kept, so the look comes then. */
function startAgain(): boolean {
  try {
    if (sessionStorage.getItem(AGAIN)) return false;
    sessionStorage.setItem(AGAIN, "1");
  } catch { return false; }
  location.reload();
  return true;
}

const stored = () => { try { return localStorage.getItem(LOOK_KEY); } catch { return null; } };
const keep = (id: string | null) => { try { if (id) localStorage.setItem(LOOK_KEY, id); else localStorage.removeItem(LOOK_KEY); } catch { /* a private window keeps no choice */ } };

/** Only the sheet of the look in use counts. */
const onlySheet = (id: LookId) => document.querySelectorAll<HTMLLinkElement>("link[data-look-css]").forEach((l) => { if (l.sheet) l.sheet.disabled = l.dataset.lookCss !== id; });

export function LookProvider({ children }: { children: ReactNode }) {
  // the static page is the first look; the attribute that the head's script set is read after the first render
  const [look, setLook] = useState<LookId>("site");
  const [mod, setMod] = useState<LookModule | null>(null);
  const [coming, setComing] = useState<LookId | null>(null);
  const page = useRef<Page>("home");
  page.current = pageOf(usePathname());
  const wish = useRef(0); // the last press wins, also when an earlier look arrives later
  const opening = useRef(0); // the press whose look is opening now

  useEffect(() => {
    const html = document.documentElement;
    const on = lookOf(html.getAttribute("data-look")).id;
    if (on === "site") return;
    const mine = ++wish.current, free = holdLink();
    setLook(on);
    fetchLook(on).then(async () => {
      if (mine !== wish.current) return;
      const m = loaded.get(on) ?? null;
      await Promise.race([Promise.resolve(m?.ready?.(page.current)).catch(() => {}), pause(OPENED)]);
      if (mine !== wish.current) return;
      setMod(m);
      setVoice(await voiceFor(on));
    }).catch((why) => {
      if (mine !== wish.current) return;
      if (why instanceof CannotShow) { if (stored() === on) keep(null); } else if (startAgain()) return;
      html.removeAttribute("data-look"); // half a look is worse than the site itself
      html.classList.remove("look-wait");
      setLook("site");
    });
    return free;
  }, []);

  const choose = useCallback(async (id: LookId, from?: DOMRect, wait = 0) => {
    const html = document.documentElement;
    const mine = ++wish.current;
    setComing(id);
    if (wait) await pause(wait);
    if (mine !== wish.current) return;
    const had = stored();
    keep(id);
    const name = wanted() ? voiceFor(id).then((v) => v?.bring?.()).catch(() => {}) : null; // the sound with which it opens
    try {
      await fetchLook(id);
      if (mine !== wish.current) return; // nothing is prepared for a look that is not wanted any more
      await Promise.race([Promise.all([loaded.get(id)?.ready?.(page.current).catch(() => {}), Promise.race([name, pause(300)])]), pause(FIRST_SCREEN)]);
    } catch (why) {
      if (mine !== wish.current) return;
      if (why instanceof CannotShow) keep(had); else if (startAgain()) return;
      return setComing(null);
    }
    if (mine !== wish.current) return;
    void voiceFor(id).then((v) => { // the new look says its own name
      setVoice(v);
      say(v ? "look" : "bloom");
    });
    const change = () => {
      html.classList.remove("look-wait");
      if (id === "site") html.removeAttribute("data-look");
      else html.setAttribute("data-look", id);
      onlySheet(id);
      flushSync(() => { setLook(id); setMod(loaded.get(id) ?? null); setComing(null); });
      // only where the browser draws the movement: its sheets are taken away when that is over
      if (typeof document.startViewTransition === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches) opens = loaded.get(id)?.opens?.(x, y);
    };
    let opens: (() => Animation[]) | undefined, moves: Animation[] = [];
    // the new look opens out of the button: as a circle, or in its own way
    const x = from ? from.left + from.width / 2 : innerWidth;
    const y = from ? from.top + from.height / 2 : 0;
    if (!document.startViewTransition) return change();
    html.style.setProperty("--look-x", `${x}px`);
    html.style.setProperty("--look-y", `${y}px`);
    html.style.setProperty("--look-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    html.classList.add("look-changing");
    opening.current = mine;
    const going = turn(change);
    going.ready.then(() => { moves = opens?.() ?? []; }).catch(() => {}); // the browser may drop the movement: a tab in the background, or a newer press
    going.finished.catch(() => {}).then(() => {
      moves.forEach((a) => a.cancel()); // of a tab that was left in the middle, they would lie over the next change
      if (mine !== opening.current) return; // a newer change is on its way and needs both
      html.classList.remove("look-changing");
      document.querySelectorAll("[data-look-plate]").forEach((e) => e.remove()); // the sheets that a look laid over the page for its movement
    });
  }, []);

  /* High contrast: Windows paints the page in the visitor's own few colors, and a theme's grounds and drawn titles would lie under and beside the words.
     So no theme is on then (the head's script leaves it off), and the button is away (look-button.css). The choice is kept for the day the setting is off. */
  useEffect(() => {
    const strong = matchMedia("(forced-colors: active)");
    const on = () => { if (document.documentElement.hasAttribute("data-look") || lookOf(stored()).id !== "site") location.reload(); };
    strong.addEventListener("change", on);
    return () => strong.removeEventListener("change", on);
  }, []);

  /* Paper: while the browser prints, the theme is off and the page stands in the site's own words (paper.css). It comes back when the printing is over. */
  useEffect(() => {
    const html = document.documentElement;
    let was: LookId | null = null, dark = false, at = 0, tall = 0, hold = 0;
    const free = () => cancelAnimationFrame(hold); // whoever moves the page has it back at once
    /* a theme's letters and boxes get their height some pictures after it is on again, and the browser moves the page meanwhile: the reader's place is held until the
       page is as tall as it was, for a second at most */
    const place = (until: number) => {
      scrollTo({ top: at, behavior: "instant" });
      if (html.scrollHeight !== tall && performance.now() < until) hold = requestAnimationFrame(() => place(until));
    };
    const margins = document.createElement("style"); // a rule for every sheet would also reach the Original and the CV, so it stands only while a theme is printed
    margins.textContent = "@page { margin: 18mm 16mm; }";
    const stand = (id: LookId) => {
      if (id === "site") html.removeAttribute("data-look");
      else html.setAttribute("data-look", id);
      onlySheet(id);
      flushSync(() => { setLook(id); setMod(loaded.get(id) ?? null); });
    };
    const before = () => {
      const on = lookOf(html.getAttribute("data-look")).id;
      if (was || on === "site") return;
      was = on;
      dark = html.classList.contains("dark");
      free();
      at = scrollY;
      tall = html.scrollHeight;
      stand("site");
      html.classList.remove("dark", "look-wait");
      if (!document.querySelector(".cv-pages")) { html.classList.add("look-paper"); document.head.appendChild(margins); } // the CV is printed as the site prints it
    };
    const after = () => {
      if (!was) return;
      const back = was;
      was = null;
      html.classList.remove("look-paper");
      margins.remove();
      html.classList.toggle("dark", dark);
      printing.back = true; // a paper that was open already does not call the page to it
      stand(back);
      place(performance.now() + 1000);
      setTimeout(() => { printing.back = false; }, 100);
    };
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    HANDS.forEach((k) => addEventListener(k, free, { passive: true }));
    return () => {
      free();
      removeEventListener("beforeprint", before);
      removeEventListener("afterprint", after);
      HANDS.forEach((k) => removeEventListener(k, free));
    };
  }, []);

  /** The mouse button goes down on a look: its fetch begins, a tenth of a second before the click. */
  const reach = useCallback((id: LookId) => void fetchLook(id).catch(() => {}), []);

  return <LookContext.Provider value={{ look, mod, coming, choose, reach }}>{children}</LookContext.Provider>;
}

/** What stands on the page only in one look, such as the drifting dots of the first. */
export function OnlyIn({ look: wanted, children }: { look: LookId; children: ReactNode }) {
  return useLook().look === wanted ? <>{children}</> : null;
}
