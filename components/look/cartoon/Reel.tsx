"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { art, DRAWING, ready, smallOf, srcOf } from "./art";

/** A movement: whole painted drawings, shown one after another, 12 a second. Nothing in it is bent or moved by code. Its height is the
    height of its box (--tall in the sheet); it stands on its lower edge. */
export function Reel({ name, once, onEnd, className = "", hold, order: own, from = 0, like, little }: {
  name: string;
  /** another movement of the same figure, whose first drawing is as tall as the box: this one is shown at the same scale, so that nobody grows when the movement changes */
  like?: string;
  /** plays one time and then calls onEnd, for a wave or a press */
  once?: boolean;
  onEnd?: () => void;
  className?: string;
  /** the drawings in this order, in place of the order that the sheet gives */
  order?: number[];
  /** begins its loop at this drawing, so that several figures do not move in step */
  from?: number;
  /** in a card: only the small drawings are fetched. Everywhere else they stand in until the large ones are here. */
  little?: boolean;
  /** shows this one drawing and does not play */
  hold?: number;
}) {
  const a = art(name), ref = useRef<HTMLSpanElement>(null), end = useRef(onEnd);
  const set = a?.order, late = set ? from % set.length : 0, order = own ?? (set && late ? [...set.slice(late), ...set.slice(0, late)] : set), list = order?.join();
  const little1 = a?.small ? smallOf(name) : undefined, want = (little && little1) || name;
  const [src, setSrc] = useState(() => srcOf(want) ?? (little1 && srcOf(little1))), under = useRef<string | undefined>(undefined), last = useRef(src);
  // the drawings that stood there stay under the new ones for a moment, so that no picture is without them
  if (last.current !== src) { under.current = last.current; last.current = src; }
  const [, settle] = useState(0);
  useEffect(() => {
    if (!under.current) return;
    const t = setTimeout(() => { under.current = undefined; settle((n) => n + 1); }, 600);
    return () => clearTimeout(t);
  }, [src]);
  useEffect(() => {
    let gone = false, whole = false;
    const small = () => { if (little1 && want !== little1 && !gone && !whole) void ready(little1).then(() => { const s = srcOf(little1); if (s && !gone && !whole) setSrc(s); }); };
    // what does not come takes nothing away that is there
    const show = () => { const s = srcOf(want); if (!s) return small(); if (!gone) { whole = true; setSrc(s); } };
    void ready(want).then(show);
    // the small drawings are fetched only when the large ones take long
    const slow = srcOf(want) ? 0 : setTimeout(small, 400);
    return () => { gone = true; clearTimeout(slow); };
  }, [want, little1]);
  end.current = onEnd;
  // a movement in which a drawing comes more than once is played from its list, so that the file holds each drawing once
  useEffect(() => {
    const el = ref.current, order = list?.split(",").map(Number);
    if (!el || !a || !order || hold !== undefined) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : 1, last = Math.max(1, (a.n ?? 1) - 1);
    const film = el.animate(order.map((d, i) => ({ backgroundPositionX: `${(d / last) * 100}%`, offset: i / order.length, easing: "steps(1)" })).concat({ backgroundPositionX: `${((once ? order[order.length - 1] : order[0]) / last) * 100}%`, offset: 1, easing: "steps(1)" }),
      { duration: order.length * DRAWING * 1000 * calm, iterations: once ? 1 : Infinity, fill: "forwards" });
    film.onfinish = () => end.current?.();
    return () => film.cancel();
  }, [a, list, once, hold]);
  // a figure whose body the painter left upright sways from its feet, a new angle with each drawing
  const lean = hold === undefined ? a?.lean : undefined, first = order?.[0] ?? from;
  useEffect(() => {
    const el = ref.current;
    if (!el || !a || !lean) return;
    const n = a.n ?? 1, calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : 1;
    const film = el.animate(Array.from({ length: n + 1 }, (_, i) => ({ rotate: `${(Math.sin(((i + first) / n) * 2 * Math.PI) * lean).toFixed(2)}deg`, offset: i / n, easing: "steps(1)" })), { duration: n * DRAWING * 1000 * calm, iterations: Infinity });
    return () => film.cancel();
  }, [a, lean, first]);
  if (!a) return null;
  const n = a.n ?? 1, first0 = art(like ?? name) ?? a;
  const style = {
    "--k": a.h / first0.h,
    "--under": 1 - (a.foot?.[1] ?? a.h) / a.h,
    "--n": n,
    "--ar": a.w / a.h,
    "--fx": (a.foot?.[0] ?? a.w / 2) / a.w,
    "--sec": `${(n * DRAWING).toFixed(4)}s`,
    backgroundImage: src ? [src, under.current].filter(Boolean).map((s) => `url(${s})`).join(", ") : undefined,
    transformOrigin: lean ? `${((a.foot?.[0] ?? a.w / 2) / a.w) * 100}% ${((a.foot?.[1] ?? a.h) / a.h) * 100}%` : undefined,
    animationDelay: from ? `${(-(from % n) * DRAWING).toFixed(3)}s` : undefined,
    ...(n > 1 && (hold !== undefined || order) ? { backgroundPosition: `${((hold ?? order![0]) / (n - 1)) * 100}% 0`, animation: "none" } : {}),
  } as CSSProperties;
  return <span ref={ref} className={`ct-reel${once ? " ct-once" : ""} ${className}`} style={style} onAnimationEnd={once ? onEnd : undefined} aria-hidden="true" />;
}

let words: Promise<void> | null = null;
/** After the page's words stand in their own letters: no movement is fetched before that. */
export const afterWords = () => (words ??= document.fonts.ready.then(() => new Promise<void>((go) => { if (document.readyState === "complete") go(); else addEventListener("load", () => go(), { once: true }); })));

/** True while the box is in the window or close to it, so that only the papers one can see have their drawings in memory. */
export function useNear<T extends Element>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current, io = new IntersectionObserver((all) => setNear(all[all.length - 1].isIntersecting), { rootMargin: "160px" });
    let gone = false;
    void afterWords().then(() => { if (!gone) io.observe(el); });
    return () => { gone = true; io.disconnect(); };
  }, []);
  return [ref, near] as const;
}
