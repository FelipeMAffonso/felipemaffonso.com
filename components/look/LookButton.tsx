"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { LOOK_KEY, LOOKS, type LookId } from "@/lib/looks";
import { useLook } from "./LookProvider";
import "./look-button.css";
import "./colorful/piece.css";
import "./brutalism/piece.css";
import "./bauhaus/piece.css";
import "./futura/piece.css";
import "./grain/piece.css";
import "./cartoon/piece.css";
import "./comic/piece.css";
import "./woodblock/piece.css";
import "./overprint/piece.css";
import "./neon/piece.css";

/* three shapes, one over the other: a look is a set of shapes and colors */
const Shapes = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="8" r="5.2" />
    <rect x="11.4" y="11.4" width="9.8" height="9.8" rx="2.4" />
    <path d="M17.2 2.8l3.4 5.4h-6.8z" />
  </svg>
);

/* Safari before 17 knows no popover: the window is a plain box there, which this file opens and closes (`is-open`). Such a browser also refuses to read ":popover-open". */
const native = () => "popover" in HTMLElement.prototype;
const isOpen = () => !!document.querySelector(`.look-window${native() ? ":popover-open" : ".is-open"}, .nav-links.open`);

/** A small piece of each look, drawn with that look's own type, ground and shapes. */
function Piece({ id }: { id: LookId }) {
  return (
    <span className={`look-piece look-piece-${id}`} aria-hidden="true">
      <b>Aa</b>
      <i /><i /><i />
    </span>
  );
}

/* "I'm here" (Felipe, Dec 28, 2026: "I asked for it to wait for 10 seconds before glowing"): nothing glows before the page has been open for ten seconds, however it was
   opened. The first time in a visit the icon also changes into the themes' little icons; the light then stays until the button is pressed, and on a page that is loaded
   later in the same visit it comes alone, after its own ten seconds. Whoever has pressed it, or has chosen a theme, is never called again, on no later visit either. What one sees is in here.ts, which comes only then. */
const SEEN_KEY = "site-look-seen", SAID_KEY = "site-look-said", AFTER = 10;
const mine = new Set<string>(); // what cannot be written down in a private window is known until the page is loaded again
const note = (where: () => Storage, key: string) => { mine.add(key); try { where().setItem(key, "1"); } catch { /* mine has it */ } };
const has = (where: () => Storage, key: string) => { try { return mine.has(key) || !!where().getItem(key); } catch { return mine.has(key); } };
const known = () => has(() => localStorage, SEEN_KEY) || has(() => localStorage, LOOK_KEY);
function useCall(button: RefObject<HTMLButtonElement | null>, look: LookId) {
  const now = useRef(look), stop = useRef<(() => void) | null>(null), [glows, setGlows] = useState(false);
  now.current = look;
  useEffect(() => {
    if (known() || navigator.webdriver) return; // a program that takes pictures of the page needs no call
    let n = 0, gone = false;
    const light = () => { stop.current = null; if (!known()) setGlows(true); };
    const clock = setInterval(() => {
      // only the time in which the site is really looked at, and never over an open window or the phone's menu
      if (document.hidden || isOpen() || ++n < AFTER) return;
      clearInterval(clock);
      if (known()) return;
      if (has(() => sessionStorage, SAID_KEY)) return light();
      note(() => sessionStorage, SAID_KEY);
      void import("./here").then(({ here }) => {
        if (gone || !button.current || known()) return;
        stop.current = here(button.current, now.current, Math.floor(Math.random() * 10), light);
      }).catch(light);
    }, 1000);
    return () => { gone = true; clearInterval(clock); stop.current?.(); };
  }, [button]);
  const seen = () => {
    note(() => localStorage, SEEN_KEY);
    stop.current?.();
    setGlows(false);
  };
  return { glows, seen };
}

export function LookButton() {
  const { look, coming, choose, reach } = useLook();
  const button = useRef<HTMLButtonElement>(null);
  const { glows, seen } = useCall(button, look);
  const [plain, setPlain] = useState(false); // open, in a browser without popovers
  useEffect(() => {
    if (!plain) return;
    const shut = (e: Event) => {
      const key = e instanceof KeyboardEvent;
      if (key ? e.key !== "Escape" : (e.target as Element | null)?.closest?.(".look-switch")) return;
      setPlain(false);
      if (key) button.current?.focus();
    };
    document.addEventListener("pointerdown", shut);
    document.addEventListener("keydown", shut);
    return () => { document.removeEventListener("pointerdown", shut); document.removeEventListener("keydown", shut); };
  }, [plain]);
  const byKey = useRef(false); // the arrow keys pass over the looks: one that is only passed is not fetched

  return (
    <div className="look-switch">
      <button
        ref={button}
        type="button"
        className="icon-btn look-button"
        data-glows={glows || undefined}
        onClick={() => { seen(); if (!native()) setPlain(!plain); }}
        aria-expanded={plain || undefined}
        popoverTarget="look-window"
        aria-label="Change the theme"
        title="Theme"
        data-cuelume-press=""
      >
        <Shapes />
      </button>
      <div id="look-window" popover="auto" className={`look-window${plain ? " is-open" : ""}`}>
        <fieldset>
          <legend>Theme</legend>
          <div className="look-choices">
          {LOOKS.map((l) => (
            <label
              key={l.id}
              className="look-choice"
              onPointerDown={(e) => { byKey.current = false; if (e.pointerType === "mouse" && e.button === 0) reach(l.id); }}
              onKeyDown={() => { byKey.current = true; }}
            >
              <input
                type="radio"
                name="look"
                value={l.id}
                checked={(coming ?? look) === l.id}
                aria-busy={coming === l.id || undefined}
                onChange={() => {
                  choose(l.id, button.current?.getBoundingClientRect(), byKey.current ? 250 : 0);
                }}
              />
              <Piece id={l.id} />
              <span className="look-name">{l.name}</span>
            </label>
          ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
