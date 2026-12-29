"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { useSound } from "@/lib/sound";
import { pageOf } from "../types";

/** The room of the Spears building at the end of Contact; the ground draws it there (spears.ts). A press sets it once more. */
export function Spears() {
  const page = pageOf(usePathname()), [again, setAgain] = useState(0), { play } = useSound();
  if (page !== "contact") return null;
  return <button type="button" className="fu-spears" data-again={again} aria-label="Spears School of Business" onClick={() => { play("land"); setAgain((n) => n + 1); }} />;
}
