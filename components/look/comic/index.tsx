"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { say } from "@/lib/sound";
import type { LookModule, Page } from "../types";
import { opens } from "./burst";
import { Sheet } from "./sheet";
import { Street } from "./Street";

let him: HTMLImageElement | null = null;
/** His photo in three grey plates (scripts/themes/comic/portrait.py). */
function photo(): HTMLImageElement {
  if (!him || (him.complete && !him.naturalWidth)) { him = new Image(); him.src = "/looks/comic/him.webp"; }
  return him;
}

let sheet: Sheet | null = null;

function Ground({ page }: { page: Page }) {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef(page);
  useEffect(() => {
    try { sheet = new Sheet(ref.current!, photo()); } catch (e) { console.warn(e); return; } // without WebGL 2 the borders are drawn by look.css
    const mine = sheet;
    void document.fonts?.ready.then(() => mine.wake());
    return () => { mine.end(); sheet = null; };
  }, []);
  useLayoutEffect(() => {
    if (was.current === page) return;
    was.current = page;
    sheet?.arrive();
  }, [page]);
  return <canvas ref={ref} className="cm-sheet" />;
}

/** On Home the sheet can be cut in three ways: as it comes, with his face as the largest panel, or with his eyes across the page. */
function cutTo(form: "face" | "eyes") {
  const html = document.documentElement;
  if (html.dataset.cut === form) delete html.dataset.cut; else html.dataset.cut = form;
  sheet?.wake();
  say("land");
}
const Portrait = () => <div className="hero-photo cm-face" role="img" aria-label="Felipe M. Affonso" onClick={() => cutTo("face")} />;
const Home = () => <div className="cm-eyes" aria-hidden="true" onClick={() => cutTo("eyes")} />;
const Footer = () => <Street onCut={() => sheet?.wake()} />;
const Paper = () => <i className="cm-art cm-paper" aria-hidden="true" />;

const ORDER: Page[] = ["home", "publications", "teaching", "cv", "contact"];
const look: LookModule = {
  ready: (page) => { const he = photo().decode(); return page === "home" ? he : Promise.resolve(void he.catch(() => {})); }, // only Home shows him at once
  opens,
  Ground,
  Portrait,
  Home,
  Paper,
  Footer,
  leave: async (from, to) => {
    sheet?.leave(ORDER.indexOf(to) > ORDER.indexOf(from) ? 1 : -1);
    await new Promise((done) => setTimeout(done, 110));
  },
  stay: () => sheet?.stay(),
};
export default look;
