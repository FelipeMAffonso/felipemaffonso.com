"use client";

import type { LookModule } from "../types";
import { arrive, leave } from "./engine";
import { Footer, Ground, Paper, Portrait, again, fetchFor, sceneOf } from "./page";

/** what the first screen needs: the letters, the loose edge with which it arrives, and what acts on the stage. All of it is drawn, so there is no
    picture to wait for. */
const ready: LookModule["ready"] = (page) => Promise.all([
  document.fonts.load('800 60px "Bricolage Grotesque"').catch(() => {}),
  new Promise((done) => { const sand = new Image(); sand.onload = sand.onerror = done; sand.src = "/looks/grain/sand.png"; }),
  page === "publications" ? import("./things") : page === "home" ? null : sceneOf(page),
]);

const look: LookModule = { ready, Ground, Footer, Portrait, Paper, leave: (from, to) => { fetchFor(to); return leave(from, to); }, arrive, stay: (page) => { arrive(page, page); again(); } };
export default look;
