"use client";

import type { LookModule } from "../types";
import { comeBack } from "../futura/awake";
import { useFace } from "../futura/face";
import { fetchFace, Ground, leaving } from "./Ground";
import { Paper } from "./Paper";
import { Spears } from "./Room";

/** His photo is drawn on three players of the stage (Ground); here stands its place on a phone, and the picture for who cannot see the drawing. */
function Portrait() {
  const src = useFace(fetchFace);
  return (
    <div className="hero-photo bh-portrait" data-bh-stage="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Felipe M. Affonso" width={900} height={900} />
    </div>
  );
}

const Banner = () => <div className="bh-stage" data-bh-stage="" aria-hidden="true" />;

/** The foot: the players in one row, which moves on by one place on every beat. */
const ROW = ["disc bh-red", "board bh-blue", "half bh-yellow", "tri bh-red", "board bh-yellow", "quarter bh-blue", "disc bh-yellow", "half bh-red"];
const Footer = () => (
  <>
    <Spears />
    <div className="bh-foot" aria-hidden="true">
      <div>{[...ROW, ...ROW, ...ROW, ...ROW].map((c, i) => <i key={i} className={`bh-f-${c}`} />)}</div>
    </div>
  </>
);

/* what is covered before the next page comes; the players of the stage stay and form the next page */
const GOING = ".hero-header, .hero-bio, .page-banner-title, .page";
const again = typeof window === "undefined" ? () => {} : comeBack("bh-go", "bhTurn");
const ZIRKEL = "/looks/bauhaus/zirkel.woff2", WORK = "/looks/bauhaus/worksans.woff2";
const look: LookModule = {
  // the first screen: the letters, and on Home his photo
  ready: (page) => Promise.all([ZIRKEL, WORK].map((f) => fetch(f).then((r) => r.arrayBuffer())).concat(page === "home" ? [fetchFace().decode().then(() => new ArrayBuffer(0))] : [])),
  Ground,
  Portrait,
  Banner,
  Paper,
  Footer,
  leave: async (from, to) => {
    const html = document.documentElement, at = performance.now();
    leaving.at = at;
    leaving.to = to;
    // the words are covered from the side on which the stage stands
    html.dataset.bhTurn = from === "home" ? "right" : "left";
    setTimeout(() => { if (leaving.at === at) again(); }, 2000);
    document.querySelectorAll(GOING).forEach((el) => el.classList.add("bh-go"));
    await new Promise((done) => setTimeout(done, 180));
  },
  arrive: (_from, to) => {
    if (leaving.to !== to) { leaving.at = 0; again(); } // another page came than the one that was pressed first
  },
  stay: () => { leaving.at = 0; again(); },
};
export default look;
