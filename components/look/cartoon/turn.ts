/* A title card turns over when its paper opens. The list itself changes at once, as in every look; what is seen is made of three movements:
   the old side of the card turns to its edge, the new side comes round and is wide, and the other cards slide to their new places. */

type Before = { at: number; opens: string; places: Map<string, DOMRect>; copies: { id: string; node: HTMLElement; rect: DOMRect }[] };
let before: Before | null = null;
const wide = () => matchMedia("(min-width: 1081px)").matches;

const ENTRY = ".pub-sections .pub-entry:not(.ct-copy)", OTHERS = `${ENTRY}, .pub-sections .section-title`;
const TURNS = "ct-turn", SLIDES = "ct-slide";
const stop = (what: string, which: string) => document.querySelectorAll<HTMLElement>(which).forEach((el) => el.getAnimations().forEach((a) => { if (a.id === what) { a.cancel(); if (what === TURNS) el.style.zIndex = ""; } }));
const keyOf = (el: Element) => el.id || el.textContent || "";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Before the list changes: where everything lies, and a picture of each card that is about to turn. */
function look(entry: Element) {
  document.querySelectorAll(".ct-copy").forEach((el) => el.remove());
  stop(TURNS, ENTRY);
  const places = new Map<string, DOMRect>();
  document.querySelectorAll(OTHERS).forEach((el) => places.set(keyOf(el), el.getBoundingClientRect()));
  stop(SLIDES, OTHERS); // from where each one is seen now, it goes on to its next place
  const turning = new Set([entry, ...document.querySelectorAll(`${ENTRY}.open`)]);
  const copies = wide() ? [] : [...turning].flatMap((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -200 || rect.top > innerHeight + 200) return [];
    const node = el.cloneNode(true) as HTMLElement;
    node.removeAttribute("id");
    node.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
    node.classList.remove("enter");
    node.setAttribute("aria-hidden", "true");
    node.inert = true;
    return [{ id: el.id, node, rect }];
  });
  before = { at: performance.now(), places, copies, opens: entry.classList.contains("open") ? "" : entry.id };
}

/** Listens before the list does. Returns the way to stop. */
export function watchCards() {
  const on = (e: Event) => {
    const citation = (e.target as Element | null)?.closest?.(".pub-citation");
    const entry = citation?.closest(ENTRY);
    if (!entry || (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ")) return;
    look(entry);
  };
  document.addEventListener("click", on, true);
  document.addEventListener("keydown", on, true);
  return () => {
    document.removeEventListener("click", on, true);
    document.removeEventListener("keydown", on, true);
  };
}

const PERSPECTIVE = "perspective(1500px)";

/** After the list has changed and before it is painted. The first card that asks does the work for all. */
export function turnCards() {
  const old = before;
  before = null;
  if (!old || performance.now() - old.at > 400) return;
  const slow = calm() ? 1.6 : 1;
  const turning = new Set(old.copies.map((c) => c.id));

  document.querySelectorAll<HTMLElement>(OTHERS).forEach((el) => {
    const was = old.places.get(keyOf(el));
    if (!was || turning.has(el.id)) return;
    const is = el.getBoundingClientRect(), dx = was.left - is.left, dy = was.top - is.top;
    if (Math.abs(dx) + Math.abs(dy) < 1 || (is.top > innerHeight + 300 && was.top > innerHeight + 300)) return;
    const slide = el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 280 * slow, easing: "cubic-bezier(.3, .75, .25, 1)" });
    slide.id = SLIDES;
  });

  const list = document.querySelector<HTMLElement>(".pub-sections");
  if (!list) return;
  if (old.opens && wide()) document.querySelector(`#${CSS.escape(old.opens)} .pub-detail`)?.animate([{ clipPath: "inset(0 0 100% 0)", translate: "0 -14px" }, { clipPath: "inset(0 0 0 0)", translate: "0 0" }], { duration: 230 * slow, easing: "cubic-bezier(.2, .7, .3, 1)" });
  for (const { id, node, rect } of old.copies) {
    const now = document.getElementById(id);
    if (!now) continue;
    const to = now.getBoundingClientRect(), base = list.getBoundingClientRect();
    const opens = now.classList.contains("open");
    // the old side goes half of the way to the new place and is then on its edge
    const dx = (to.left + to.width / 2 - rect.left - rect.width / 2) / 2, dy = (to.top - rect.top) / 2;
    Object.assign(node.style, { position: "absolute", margin: "0", left: `${rect.left - base.left}px`, top: `${rect.top - base.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, zIndex: "30", overflow: "hidden" });
    node.classList.add("ct-copy");
    list.append(node);
    const first = 120 * slow, second = (opens ? 280 : 240) * slow;
    const away = node.animate([
      { translate: "0 0", transform: `${PERSPECTIVE} rotateY(0deg)` },
      { translate: `${dx}px ${dy}px`, transform: `${PERSPECTIVE} rotateY(90deg)` },
    ], { duration: first, easing: "cubic-bezier(.5, 0, .9, .6)", fill: "forwards" });
    away.onfinish = () => node.remove();
    now.style.zIndex = "31";
    const comes = now.animate([
      { transform: `${PERSPECTIVE} rotateY(-90deg)`, visibility: "visible" },
      { transform: `${PERSPECTIVE} rotateY(7deg)`, visibility: "visible", offset: 0.72 },
      { transform: `${PERSPECTIVE} rotateY(0deg)`, visibility: "visible" },
    ], { duration: second, delay: first, easing: "cubic-bezier(.2, .7, .3, 1)", fill: "backwards" });
    comes.id = TURNS;
    comes.onfinish = () => { now.style.zIndex = ""; };
  }
}
