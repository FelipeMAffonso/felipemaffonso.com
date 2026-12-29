"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { say } from "@/lib/sound";
import { pageOf } from "../types";

/** The place of the Spears building at the end of Contact; the sheet prints it there. A press cuts the picture into five panels, and the next one joins them. */
export function Street({ onCut }: { onCut: () => void }) {
  const page = pageOf(usePathname()), [cut, setCut] = useState(false);
  if (page !== "contact") return null;
  return <button type="button" className="cm-spears" data-cut={cut || undefined} aria-label="Spears School of Business" aria-pressed={cut} onClick={() => { setCut(!cut); onCut(); say("land"); }} />;
}
