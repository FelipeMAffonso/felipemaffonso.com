"use client";

/* ============================================================
   Sound — cuelume wrapper.
   - Global on/off persisted in localStorage ("site-sound"), DEFAULT ON.
   - setEnabled() makes total silence when off (all plays no-op).
   - data-cuelume-press and data-cuelume-toggle are heard here; every sound goes through speak().
   - ONE ACTION, ONE SOUND (Felipe, Dec 28, 2026: "we can have only 1 sound per action",
     "we dont need scrolling or passive based sounds"): a press may be heard once. The first
     sound that it asks for is played, and nothing speaks again before the next press.
   - Every trigger is user-gesture-driven (Web Audio autoplay safe).
   ============================================================ */

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { play as cuePlay, setEnabled, type SoundName } from "cuelume";

const STORAGE_KEY = "site-sound";

/** The moments that have a sound: cuelume's, and a few that only a look uses (day comes, night comes, the four pupils of Cartoon). */
const ONLY_LOOKS = ["day", "night", "on", "look", "step", "lift", "land", "right", "talk1", "talk2", "talk3", "talk4"] as const;
export type Cue = SoundName | (typeof ONLY_LOOKS)[number];

// A look may speak with a voice of its own (components/look/voices.ts). While it does, cuelume is silent.
/** Where a sound goes out: the gate that belongs to it, made on `ctx`. */
export type Way = (ctx: AudioContext, out?: AudioNode) => AudioNode;
export type Speaker = ((cue: Cue, way: Way) => void) & { bring?: () => Promise<void> };
let voice: Speaker | null = null;
let on = true;
/** A look's sound files come with a press, and only while the sound is on. */
export const wanted = () => on;
// Making the first AudioContext of a visit opens the computer's sound device, and the page stands still for 20 to 200 ms meanwhile; every later one
// is free. So nothing speaks before the device is open: the first press keeps its sound, the device is opened when what that press moves has come to rest, and
// then the sound comes, a little late.
let open = false;
let kept: { cue: Cue; at: number } | null = null;
const MOVES = 250; // ms: a panel opens in 240
const TOO_LATE = 1000; // ms after which the kept sound would no longer belong to its press
const hush = () => setEnabled(on && !voice && open);
// Most of that time is the browser starting its sound part. A silent file that is loaded and never played starts it beside the page: on a busy computer the first
// AudioContext then took 38 ms, and 210 to 615 ms without it (Dec 27, 2026).
let silence: HTMLAudioElement | null = null;
function warm() {
  if (silence || open || !on || typeof Audio === "undefined") return;
  const n = 800, le = (v: number, bytes: number) => Array.from({ length: bytes }, (_, i) => String.fromCharCode((v >> (8 * i)) & 255)).join("");
  silence = new Audio();
  silence.preload = "auto";
  silence.src = `data:audio/wav;base64,${btoa(`RIFF${le(36 + n, 4)}WAVEfmt ${le(16, 4)}${le(1, 2)}${le(1, 2)}${le(8000, 4)}${le(8000, 4)}${le(1, 2)}${le(8, 2)}data${le(n, 4)}${"\x80".repeat(n)}`)}`;
  silence.load();
}
export function setVoice(next: typeof voice) {
  voice = next;
  hush();
}
// One action, one sound: `free` is given by a press or a key and taken by the first sound. Scrolling, an arriving page and a clock give none, so they are silent.
let free = false;
export function say(cue: Cue) {
  if (!on || !free) return;
  free = false;
  if (!open) kept = { cue, at: performance.now() };
  else speak(cue);
}
function speak(cue: Cue) {
  const way = nextWay();
  if (voice) voice(cue, way);
  else if (cue === "day" || cue === "night" || cue === "on") cuelume("toggle", way);
  else if (!(ONLY_LOOKS as readonly string[]).includes(cue)) cuelume(cue as SoundName, way);
}

// One sound at a time (Felipe, Dec 29, 2026: "sounds keep them all as long as no 2 sounds play the same time"). Each sound goes out through a gate of its own, and
// when the next one begins, the gate of the one before closes, its echo too. A sound that comes late, after the next has begun, is not heard.
const CLOSES = 0.015; // s: shorter, and it would crack
let shut: () => void = () => {};
function nextWay(): Way {
  shut();
  let gate: GainNode | null = null, over = false;
  shut = () => {
    over = true;
    if (!gate) return;
    const g = gate, t = g.context.currentTime;
    g.gain.setValueAtTime(1, t);
    g.gain.linearRampToValueAtTime(0, t + CLOSES);
    window.setTimeout(() => g.disconnect(), 120);
  };
  return (ctx, out = ctx.destination) => {
    if (gate) return gate;
    gate = ctx.createGain();
    if (!over) gate.connect(out);
    return gate;
  };
}
// cuelume sends every sound straight to the loudspeaker of a context that it makes itself, at its first sound. It is given one whose loudspeaker is the open gate.
let latest: Way | null = null, given = false;
function cuelume(name: SoundName, way: Way) {
  latest = way;
  const w = window as unknown as Record<"AudioContext" | "webkitAudioContext", (new () => AudioContext) | undefined>, was = w.AudioContext, Real = was ?? w.webkitAudioContext;
  if (given || !Real) return cuePlay(name);
  w.AudioContext = function () {
    const ctx = new Real(), out = ctx.destination;
    Object.defineProperty(ctx, "destination", { get: () => latest!(ctx, out) });
    given = true;
    return ctx;
  } as unknown as new () => AudioContext;
  try { cuePlay(name); } finally { w.AudioContext = was; }
}

type SoundCtx = {
  enabled: boolean;
  toggle: () => void;
  play: (name: Cue) => void;
};

const Ctx = createContext<SoundCtx>({
  enabled: true,
  toggle: () => {},
  play: () => {},
});

export function useSound() {
  return useContext(Ctx);
}

export function SoundProvider({ children }: { children: ReactNode }) {
  // Default ON; hydrate from storage after mount to avoid SSR mismatch.
  const [enabled, setEnabledState] = useState(true);

  useEffect(() => {
    // before everything else that listens: a press or a key begins an action. A screen reader clicks without a press, and then the click begins it.
    let begun = false;
    const begin = (e: Event) => { if (!(e as KeyboardEvent).repeat) free = begun = true; };
    const clicked = (e: Event) => { if (e.isTrusted && !begun) free = true; begun = false; };
    window.addEventListener("pointerdown", begin, true);
    window.addEventListener("keydown", begin, true);
    window.addEventListener("click", clicked, true);

    // One-time cleanup: the dev/adjudication variant systems are gone, so
    // drop their stale localStorage keys from browsers that still carry them.
    try {
      localStorage.removeItem("site-variants");
      localStorage.removeItem("pixel-variants");
    } catch {
      /* storage blocked, nothing to clean */
    }

    let initial = true;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "off") initial = false;
    } catch {
      /* storage blocked — stay ON */
    }
    setEnabledState(initial);
    on = initial;
    hush();
    const warming = window.setTimeout(warm, 600); // the page stands first

    let asked = false, gone = false;
    let device: AudioContext | null = null;
    const openDevice = () => {
      asked = false;
      if (gone || open || !on || navigator.userActivation?.hasBeenActive === false) return; // a later press asks again
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        device = new Ctor();
        void device.resume().catch(() => {});
      } catch {
        /* a browser without sound stays silent */
      }
      open = true;
      silence = null;
      hush();
      if (on && kept && performance.now() - kept.at < TOO_LATE) speak(kept.cue);
      kept = null;
    };
    const onPress = () => {
      if (asked || open) return;
      asked = true;
      // Safari has no idle callback, and lets a page make sound only straight from a press or from a timer that the press set
      window.setTimeout(() => {
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(openDevice, { timeout: 200 });
        else openDevice();
      }, MOVES);
    };
    window.addEventListener("click", onPress, true);
    const early = () => { if (on && voice?.bring) window.setTimeout(() => void voice?.bring?.()); }; // the files are on their way before the device is open
    window.addEventListener("pointerdown", early, true);
    window.addEventListener("keydown", early, true);

    // the attributes data-cuelume-press and data-cuelume-toggle
    const heard = ([["pointerdown", "press"], ["click", "toggle"]] as const).map(([event, cue]) => {
      const hear = (e: Event) => {
        const part = e.target instanceof Element && e.target.closest(`[data-cuelume-${cue}]`);
        if (part) say(part.matches(".theme-toggle") ? (document.documentElement.classList.contains("dark") ? "day" : "night") : cue);
      };
      document.addEventListener(event, hear, true);
      return () => document.removeEventListener(event, hear, true);
    });

    return () => {
      gone = true;
      window.clearTimeout(warming);
      window.removeEventListener("pointerdown", begin, true);
      window.removeEventListener("keydown", begin, true);
      window.removeEventListener("click", clicked, true);
      window.removeEventListener("click", onPress, true);
      window.removeEventListener("pointerdown", early, true);
      window.removeEventListener("keydown", early, true);
      heard.forEach((stop) => stop());
      if (device) void device.close().catch(() => {});
      open = false;
    };
  }, []);

  const toggle = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      on = next;
      hush();
      warm();
      try {
        localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
      } catch {
        /* ignore */
      }
      // Confirm the turn-ON with a gentle cue (turn-OFF stays silent).
      if (next) say("on");
      return next;
    });
  }, []);

  const play = say;

  return <Ctx.Provider value={{ enabled, toggle, play }}>{children}</Ctx.Provider>;
}
