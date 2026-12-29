"use client";

import type { LookModule } from "../types";
import { arrive, leave } from "./engine";
import { again, fetchFor, wide } from "./stage";
import { thingOf } from "./things";
import { Banner, Footer, Ground, Paper, Portrait } from "./parts";

/** what the first screen needs: the scene of the page. Home has only his photo, which is there already. */
const ready: LookModule["ready"] = async (page) => {
  if (page === "home" || (page === "publications" && !wide())) return;
  const first = page === "publications" ? document.querySelector(".pub-sections .pub-entry")?.id.slice(4) : page;
  await Promise.all([first && thingOf(first), import("./things/play")]);
};

const look: LookModule = { ready, Ground, Banner, Footer, Portrait, Paper, leave: (from, to) => { fetchFor(to); return leave(from, to); }, arrive, stay: (page) => { arrive(page, page); again(); } };
export default look;
