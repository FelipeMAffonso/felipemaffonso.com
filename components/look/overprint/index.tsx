"use client";

import { comeBack } from "../futura/awake";
import type { LookModule } from "../types";
import { going, Ground } from "./Ground";
import { fetchPhoto } from "./photo";

/** His photo is printed by the canvas in three inks (photo.ts); here stand its place and the picture for who cannot see the print. */
function Portrait() {
  return (
    <div className="hero-photo op-portrait">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/looks/futura/portrait.webp" alt="Felipe M. Affonso" width={900} height={900} />
    </div>
  );
}

/** On a phone the letters CV and the building have their place under the title. */
const Banner = ({ page }: { page?: string }) => (page === "Contact" || page === "Curriculum Vitae" ? <div className={page === "Contact" ? "op-box" : "op-box op-cv"} aria-hidden="true" /> : null);

const GOING = ".hero-title, .hero-bio, .page";
const again = typeof window === "undefined" ? () => {} : comeBack("op-go", "opTurn");
const look: LookModule = {
  ready: (page) => Promise.all([document.fonts.load('400 24px "Black Han Sans"'), document.fonts.load('500 17px "Bricolage Overprint"'), document.fonts.load('800 17px "Bricolage Overprint"'), page === "home" ? fetchPhoto().catch(() => {}) : null]),
  Ground,
  Portrait,
  Banner,
  leave: async (from, to) => {
    if (to === "home") fetchPhoto().catch(() => {});
    Object.assign(going, { to, at: performance.now() });
    document.querySelectorAll(GOING).forEach((e) => e.classList.add("op-go"));
    setTimeout(again, 2000);
    await new Promise((done) => setTimeout(done, 150));
  },
  arrive: () => { going.to = null; },
  stay: () => { going.to = null; again(); },
};
export default look;
