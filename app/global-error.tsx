"use client";

import { GeistSans } from "geist/font/sans";
import { useEffect, useState } from "react";
import "./globals.css";

const KEY = "site-page-again"; // when this tab last loaded a page again by itself
const ONCE_IN = 20000; // ms

/* Stands where the site should be when a page breaks; Next.js left a bare "Application error" there. Nearly always one program file of the next page got lost on a bad
   line (Next.js throws that above all pages, so app/error.tsx never sees it). Then the page is loaded once more by itself, and only when that does not help either,
   the visitor reads so. */
export default function PageError({ error }: { error: Error }) {
  const [told, setTold] = useState(false);
  useEffect(() => {
    let again = false;
    try {
      again = /loading (css )?chunk/i.test(error.message) && Date.now() - Number(sessionStorage.getItem(KEY)) > ONCE_IN;
      if (again) sessionStorage.setItem(KEY, String(Date.now()));
    } catch { /* a browser that keeps nothing cannot count, so it asks the visitor */ }
    if (again) location.reload();
    else setTold(true);
  }, [error]);
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>
        {told && (
          <main className="page" role="alert" style={{ textAlign: "center", paddingTop: "28vh" }}>
            <p style={{ marginBottom: 20 }}>This page did not load.</p>
            <a className="cv-download" href={location.pathname}>Load it again</a>
          </main>
        )}
      </body>
    </html>
  );
}
