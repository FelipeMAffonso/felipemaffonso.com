"use client";

import { useEffect, useRef } from "react";
import { art } from "./art";
import type { Page } from "../types";
import { runFilm, setMarks } from "./film";
import { Reel } from "./Reel";

/** Over everything: the hand that points in the menu, the soft grain and corners, and the canvas with the film's marks and the black circle. None
    of them takes a click. On the CV page the grain and the corners lie behind the page (Ground.tsx) and there are no marks: nothing lies on the document. */
export function Over({ page }: { page: Page }) {
  const film = page !== "cv";
  return (
    <>
      <Hand />
      {film && <Grain />}
      <Film marks={film} />
    </>
  );
}

/** The soft grain and the darker corners. */
export const Grain = () => <><div className="ct-grain" /><div className="ct-corners" /></>;

function Film({ marks }: { marks: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => setMarks(marks), [marks]);
  useEffect(() => (ref.current ? runFilm(ref.current) : undefined), []);
  return <canvas ref={ref} className="ct-film" />;
}

/** The gloved hand comes up under the word of the menu that the pointer or the keyboard is on, and goes away with it. */
function Hand() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.(".nav-links a");
      if (!a || innerWidth <= 768) { delete el.dataset.on; return; }
      const r = a.getBoundingClientRect();
      // the first time it comes up from below its word; after that it glides from word to word
      if (el.dataset.on === undefined) { el.style.transition = "none"; el.style.translate = `${r.left + r.width / 2}px ${r.bottom + 34}px`; void el.offsetWidth; el.style.transition = ""; }
      el.style.translate = `${r.left + r.width / 2}px ${r.bottom - 3}px`;
      el.dataset.on = "";
    };
    document.addEventListener("pointerover", on, { passive: true });
    document.addEventListener("focusin", on);
    return () => { document.removeEventListener("pointerover", on); document.removeEventListener("focusin", on); };
  }, []);
  if (!art("glove-point")) return null;
  return <div ref={ref} className="ct-hand"><Reel name="glove-point" /></div>;
}
