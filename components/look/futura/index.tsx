"use client";

import type { LookModule } from "../types";
import { comeBack } from "./awake";
import { useFace } from "./face";
import { fetchFace, ready } from "./fetch";
import { GATHER, Ground, leaving } from "./Ground";
import { Paper } from "./Paper";
import { Spears } from "./Room";

/* Which of the three palettes: ?palette=1, 2 or 3 in the address, and it is kept for this visit. */
if (typeof window !== "undefined") {
  try {
    const asked = /[?&]palette=([123])/.exec(location.search)?.[1];
    if (asked) sessionStorage.setItem("fu-palette", asked);
    document.documentElement.dataset.palette = asked ?? sessionStorage.getItem("fu-palette") ?? "1";
  } catch { document.documentElement.dataset.palette = "1"; }
}

/** His photo is drawn into the counter of the giant a (Ground); here stands its place, and the picture for who cannot see the drawing. */
function Portrait() {
  const src = useFace(fetchFace);
  return (
    <div className="hero-photo fu-portrait" data-ring="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Felipe M. Affonso" width={900} height={900} />
    </div>
  );
}

/** The place of the ring. On Contact it is his number, drawn in the ground, and the digits can be pressed. */
const Banner = ({ page }: { page?: string }) =>
  page === "Contact" ? <a className="fu-number" data-ring="" href="tel:+14057441311" aria-label="(405) 744-1311" /> : <div className="fu-hole" data-ring="" aria-hidden="true" />;

const LINE = "abcdefghijklmnopqrstuvwxyz&0123456789?!";
const Footer = () => (
  <>
    <Spears />
    <div className="fu-foot" aria-hidden="true">
      <span>{LINE}</span><span>{LINE}</span>
    </div>
  </>
);

/* what goes away before the next page comes; the letters of the ground stay and turn into the next one */
const GOING = ".hero-header, .hero-bio, .page-banner-title, .page";
const again = typeof window === "undefined" ? () => {} : comeBack("fu-go", "fuTurn");
const look: LookModule = {
  ready,
  Ground,
  Portrait,
  Banner,
  Paper,
  Footer,
  leave: async (from, to) => {
    const html = document.documentElement;
    Object.assign(leaving, { at: performance.now(), from, to });
    // the letter crosses to its new side while the old words go, so the next page's words need not wait for it
    html.dataset.fuTurn = "";
    setTimeout(() => { if (performance.now() - leaving.at > 1900) again(); }, 2000);
    document.querySelectorAll(GOING).forEach((el) => el.classList.add("fu-go"));
    await new Promise((done) => setTimeout(done, GATHER * 1000));
  },
  stay: (page) => { leaving.to = page; again(); },
};
export default look;
