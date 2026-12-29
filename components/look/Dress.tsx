"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { keepInSight } from "./in-sight";
import { useLook } from "./LookProvider";
import { printing, settle } from "./settle";
import { pageOf, type Page } from "./types";

/** The place where a look draws what the page itself does not have. In the first look it is nothing, not even an empty box. */
type Place = { place: "home" } | { place: "footer" } | { place: "banner"; page?: string } | { place: "paper"; id: string; open: boolean };
export function Dress(p: Place) {
  const { mod } = useLook();
  if (!mod) return null;
  if (p.place === "home") return mod.Home ? <mod.Home /> : null;
  if (p.place === "footer") return mod.Footer ? <mod.Footer /> : null;
  if (p.place === "banner") return mod.Banner ? <mod.Banner page={p.page} /> : null;
  if (p.place === "paper") return <Held id={p.id} open={p.open}>{mod.Paper ? <mod.Paper id={p.id} open={p.open} /> : null}</Held>;
  return null;
}

/** The pressed paper stays where it was pressed and ends under the bars, also on a busy computer. In the first look the site's own way stays as it is. */
function Held({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  useEffect(() => {
    const entry = open && !printing.back ? document.getElementById(`pub-${id}`) : null;
    return entry ? settle(entry) : undefined;
  }, [id, open]);
  return <>{children}</>;
}

/** His photo, or the look's own portrait of him. */
export function DressPortrait({ children }: { children: ReactNode }) {
  const { mod } = useLook();
  return mod?.Portrait ? <mod.Portrait /> : <>{children}</>;
}

const LONGEST = 900; // ms that a look may take before the next page comes

/** The look's ground and top layer, which stay while the pages change, and its way of changing a page. */
export function LookLayers() {
  const { mod } = useLook();
  const path = usePathname();
  const router = useRouter();
  const page = pageOf(path);
  const before = useRef(page);
  const wish = useRef(0); // the newest wish wins: whoever is older when its page has gone does not open the next one any more
  const away = useRef<Page | null>(null); // where the look is going, from the press until a page is there

  useEffect(() => (mod ? keepInSight() : undefined), [mod]);

  // the look that was chosen earlier is whole: its parts stand on the page, and its ground has had one picture's time to draw
  useEffect(() => {
    const html = document.documentElement;
    if (!mod || !html.classList.contains("look-wait")) return;
    let ask = requestAnimationFrame(() => { ask = requestAnimationFrame(() => {
      if (!html.classList.contains("look-wait")) return;
      html.classList.remove("look-wait");
      document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    }); });
    return () => cancelAnimationFrame(ask);
  }, [mod]);

  useEffect(() => {
    const from = before.current;
    before.current = page;
    if (from === page) return;
    wish.current++;
    away.current = null;
    mod?.arrive?.(from, page);
  }, [mod, page]);

  useEffect(() => {
    const leave = mod?.leave;
    if (!leave) return;
    const stay = () => {
      wish.current++;
      const to = away.current, here = before.current;
      away.current = null;
      if (to) (mod.stay ?? ((p: Page) => mod.arrive?.(to, p)))(here);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const to = pageOf(a.pathname);
      if (a.origin !== location.origin || /\.\w+$/.test(a.pathname) || to === before.current) return stay(); // the browser follows this link itself
      e.preventDefault(); // the link's own click sounds still play; only the change of page waits
      if (to === away.current) return;
      const mine = ++wish.current, href = a.pathname + a.search + a.hash;
      away.current = to;
      Promise.race([leave(before.current, to).catch(() => {}), new Promise((done) => setTimeout(done, LONGEST))]).then(() => {
        if (mine === wish.current) router.push(href);
      });
    };
    // Back and Forward: another page comes by itself, or the visitor stays where they are
    const onBack = () => { if (pageOf(location.pathname) === before.current) stay(); else wish.current++; };
    document.addEventListener("click", onClick, true);
    addEventListener("popstate", onBack);
    return () => {
      wish.current++; // another theme was chosen: the page stays
      away.current = null;
      document.removeEventListener("click", onClick, true);
      removeEventListener("popstate", onBack);
    };
  }, [mod, router]);

  if (!mod) return null;
  return (
    <>
      {mod.Ground && <div className="look-ground" aria-hidden="true"><mod.Ground page={page} /></div>}
      {mod.Over && <div className="look-over" aria-hidden="true"><mod.Over page={page} /></div>}
    </>
  );
}
