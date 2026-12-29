"use client";

import { useEffect, useState } from "react";
import type { LookModule } from "../types";
import { comeBack } from "../futura/awake";
import { fetchFace, fetchSchool, Ground, setUp } from "./Ground";
import { cloth } from "./cloth";
import { opens } from "./night";
import { carve, signOf, turnsOf } from "./signs";

/** His photo is carved into the print (Ground); here stand its place and the picture for who cannot see the print. */
function Portrait() {
  return (
    <div className="hero-photo wb-portrait" data-wb-sign="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/looks/woodblock/portrait.webp" alt="Felipe M. Affonso" width={900} height={900} />
    </div>
  );
}

const Banner = ({ page }: { page?: string }) => (page === "Contact"
  ? <div className="wb-school" data-wb-school="" role="img" aria-label="The Spears School of Business"><div className="wb-sun" data-wb-sign="" /></div>
  : <div className="wb-sign" data-wb-sign="" aria-hidden="true" />);

/** The small print of a paper's sign in its panel, cut from the same form as the large one. */
const small = new Map<string, string>();
const cutout = (name: string) => {
  let url = small.get(name);
  if (!url) {
    const c = document.createElement("canvas");
    c.width = c.height = 168;
    carve(c.getContext("2d")!, name, 168, 1.02);
    small.set(name, (url = `url(${c.toDataURL()})`));
  }
  return url;
};
function Paper({ id, open }: { id: string; open: boolean }) {
  const [second, setSecond] = useState(0), turns = turnsOf(id), name = turns[second % turns.length], cut = cutout(name);
  useEffect(() => {
    if (!open || turns.length < 2) { setSecond(0); return; }
    const clock = setInterval(() => setSecond((n) => n + 1), 6000);
    return () => clearInterval(clock);
  }, [open, turns.length]);
  return <span className={`wb-paper is-${signOf(name).ink}`} style={{ backgroundImage: cloth(id) }} aria-hidden="true"><b><i className={`is-${signOf(name).ink}`} style={{ maskImage: cut, WebkitMaskImage: cut }} /></b></span>;
}

const GOING = ".hero-title, .hero-bio, .page";
const again = typeof window === "undefined" ? () => {} : comeBack("wb-go", "wbTurn");
const look: LookModule = {
  ready: (page) => Promise.all([document.fonts.load('400 40px "Zen Antique"'), document.fonts.load('400 17px "Kaisei Tokumin"'), page === "home" ? fetchFace() : page === "contact" ? fetchSchool(document.documentElement.classList.contains("dark")) : null, setUp(page)]),
  opens,
  Ground,
  Portrait,
  Banner,
  Paper,
  leave: async () => {
    document.querySelectorAll(GOING).forEach((e) => e.classList.add("wb-go"));
    setTimeout(again, 2000);
    await new Promise((done) => setTimeout(done, 140));
  },
};
export default look;
