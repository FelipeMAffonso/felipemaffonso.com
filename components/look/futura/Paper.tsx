"use client";

import { useEffect, useRef } from "react";
import { discOf, inkMiddle, pressed, weightOf, type Mark } from "./discs";
import { phone } from "./letters";

/* The tile of a paper in the list: its disc (discs.ts) as a small poster. When the paper opens, the tile goes into the ring of the giant p, where the disc
   stands large (Ground), and the number takes its place. In a narrow window the tile itself grows above the text. In the list it stands still; under the
   hand and when it is open in a narrow window it idles. */
const place = (m: Mark) => {
  const [x, y] = m.t ? inkMiddle(m) : [0, 0], k = m.t ? m.s / 100 : m.s;
  return `translate(${m.x.toFixed(2)} ${m.y.toFixed(2)}) rotate(${m.r.toFixed(2)}) scale(${k.toFixed(4)}) translate(${x.toFixed(2)} ${y.toFixed(2)})`;
};

export function Paper({ id, open }: { id: string; open: boolean }) {
  const disc = discOf(id), box = useRef<HTMLSpanElement>(null), clock = useRef(0);

  useEffect(() => { pressed.at = performance.now(); }, [open]);

  useEffect(() => {
    const row = box.current!.closest<HTMLElement>(".pub-entry")!, marks = [...box.current!.querySelectorAll<SVGElement>("[data-mark]")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, before = 0, over = false;
    const draw = (ms: number) => {
      raf = 0;
      if (before) clock.current += Math.min(0.05, (ms - before) / 1000) * (calm.matches ? 0.4 : 1);
      before = ms;
      disc.at(clock.current).forEach((m, i) => {
        const el = marks[i];
        if (!el) return;
        el.setAttribute("transform", place(m));
        if (m.t) el.style.fontWeight = String(weightOf(m)); else if (el.getAttribute("d") !== m.d) el.setAttribute("d", m.d!);
      });
      go();
    };
    const go = () => { if (!raf && (over || (open && phone(innerWidth)))) raf = requestAnimationFrame(draw); else if (!raf) before = 0; };
    const enter = (e: PointerEvent) => { if (e.pointerType !== "touch") { over = true; go(); } }, leave = () => { over = false; };
    row.addEventListener("pointerenter", enter); row.addEventListener("pointerleave", leave); addEventListener("resize", go);
    go();
    return () => { cancelAnimationFrame(raf); row.removeEventListener("pointerenter", enter); row.removeEventListener("pointerleave", leave); removeEventListener("resize", go); };
  }, [disc, open]);

  return (
    <span ref={box} className={`fu-paper${open ? " is-open" : ""}`} aria-hidden="true">
      <svg className={`fu-poster fu-on-${disc.on}`} viewBox="-100 -100 200 200">
        {disc.at(0).map((m, i) =>
          m.t ? <text key={i} data-mark="" data-tone={m.c} transform={place(m)} style={{ fontWeight: weightOf(m) }}>{m.t}</text>
            : <path key={i} data-mark="" data-tone={m.c} transform={place(m)} d={m.d} />)}
      </svg>
    </span>
  );
}
