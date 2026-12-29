import TABLE from "./art.json";

/** lean: how many degrees a figure sways from its feet, for a painter who left the body upright. cell: the width of one scene with several actors without what hangs over.
    order: the drawings in the order in which they are shown, when that is not simply from the first to the last. */
/** One cut picture (scripts/themes/cartoon/cut.mjs writes the table). A movement has n drawings in a row, all standing on the same foot point. */
export type Art = { w: number; h: number; n?: number; foot?: number[]; night?: boolean; order?: number[]; steps?: number[]; lean?: number; cell?: number; small?: boolean; faces?: "left" | "right" | "us"; reach?: number[] };
const table = TABLE as Record<string, Art>;
/** Seconds that a painted drawing stands: 12 of them in a second. */
export const DRAWING = 0.0833;

export const art = (name: string): Art | undefined => table[name];
/** A paper's character is kept under the paper's name (its rest is the paper's picture); everything else lies in art. */
export const url = (name: string) => `/looks/cartoon/${name.replace(/^(rest|two|greet|blink)-(.+)$/, (_, kind, id) => `papers/${id}${kind === "rest" ? "" : `-${kind}`}`).replace(/^(?!papers\/)/, "art/")}.avif`;

let users = 0, era = 0;
const kept = new Map<string, Promise<unknown>>(), there = new Map<string, string>(), held: HTMLImageElement[] = [];
/** The browser unpacks a sheet beside the page when it is painted for the first time, and paints nothing in its place meanwhile: a figure was gone for 80 ms in its first
    blink. So every sheet is painted once in a corner nobody sees, before a figure may show it (scripts/themes/cartoon/vanish.py films it). */
let corner: HTMLElement | null = null;
function paintOnce(src: string, took: number) {
  if (!corner?.isConnected) {
    corner = document.body.appendChild(document.createElement("div"));
    corner.setAttribute("aria-hidden", "true");
    corner.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:2147483000";
  }
  const one = corner.appendChild(document.createElement("i"));
  one.style.cssText = `position:absolute;inset:0;background:url(${src}) 0 0 / auto no-repeat`;
  return new Promise<void>((go) => setTimeout(go, Math.min(400, 40 + took * 1.2)));
}
/** Fetches a picture once and unpacks it, so that a movement never begins with an empty box. Whoever shows it takes it from here (srcOf), so that no
    second request goes out for it. */
export function ready(name: string) {
  let p = kept.get(name);
  const mine = era;
  if (!p) kept.set(name, (p = fetch(url(name)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(name)))).then(async (b) => {
    const img = new Image();
    img.src = URL.createObjectURL(b);
    const began = performance.now();
    await img.decode().catch(() => {});
    if (img.naturalWidth && mine === era) await paintOnce(img.src, performance.now() - began);
    // broken, or it comes after the look was left
    if (!img.naturalWidth || mine !== era) { URL.revokeObjectURL(img.src); throw new Error(name); }
    held.push(img); // the element is kept, and with it the unpacked picture
    there.set(name, img.src);
  }).catch(() => { if (mine === era) kept.delete(name); })));
  return p;
}
/** While somebody holds this the pictures are kept. A few seconds after the look was left they are given back; whoever only looks in at another one and returns still has them. */
export function keepPictures() {
  users++;
  return () => {
    users--;
    setTimeout(() => {
      if (users) return;
      era++;
      there.forEach((src) => URL.revokeObjectURL(src));
      there.clear(); kept.clear(); held.length = 0;
      corner?.remove(); corner = null;
    }, 5000);
  };
}
/** The picture that is here already, or nothing. */
export const srcOf = (name: string) => there.get(name);
/** Is it here already, so that it can be shown in this same frame? */
export const isReady = (name: string) => there.has(name);
/** The same movement small, for a card and for the moment until the large one is here. */
export const smallOf = (name: string) => `${name}-small`;

/** The day picture and, when there is one, the night picture, as two values; the sheet takes one of them, so only that one is fetched. */
export const dayAndNight = (name: string) => ({
  ["--day" as string]: `url(${srcOf(name) ?? url(name)})`,
  ["--night" as string]: `url(${srcOf(table[name]?.night ? `${name}-night` : name) ?? url(table[name]?.night ? `${name}-night` : name)})`,
});
