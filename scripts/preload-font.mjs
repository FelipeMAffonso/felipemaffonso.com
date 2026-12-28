// Runs by itself after every build (package.json, postbuild): each page asks for its letters in its head.
//
// Next.js writes this line itself when the site is built on Linux. Built on Windows it leaves the line out (its list, .next/server/next-font-manifest.json, stays
// empty), and then every line of text wrapped again a moment after it had appeared, about 25 px on Home and Teaching.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "out";
const files = (dir, end) => readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(end)).map((f) => join(dir, f));

const sheets = files(join(out, "_next", "static", "css"), ".css").map((f) => readFileSync(f, "utf8")).join("\n");
const geist = /@font-face\s*\{[^}]*font-family:\s*"?GeistSans"?;[^}]*?src:\s*url\(([^)]+\.woff2)\)/.exec(sheets)?.[1];
if (!geist) throw new Error("preload-font: the style sheets name no file for GeistSans");

let pages = 0;
for (const f of files(out, ".html")) {
  const html = readFileSync(f, "utf8");
  if (html.includes(`href="${geist}"`) || !html.includes("/_next/static/css/")) continue; // it is there already, or the page is a plain file of ours
  const at = html.indexOf("<head>") + "<head>".length;
  if (at < 10) throw new Error(`preload-font: ${f} has no head`);
  writeFileSync(f, html.slice(0, at) + `<link rel="preload" href="${geist}" as="font" type="font/woff2" crossorigin=""/>` + html.slice(at));
  pages++;
}
console.log(`preload-font: ${pages} pages ask for ${geist}`);
