/* Which files of the build does each look need? Webpack knows, and the names change with every build.

   next.config.mjs uses `lookFiles`: webpack writes .next/look-files.json. Then this file runs by itself after `next build` (package.json, "postbuild") and writes the
   names into the head's script of every page (lib/looks.ts, LOOK_SCRIPT, at its mark). Somebody who comes back with a look chosen then gets the look's program
   beside the page's own, and not after it: the page is whole about a tenth of a second earlier on a phone line. In `npm run dev` the mark stays empty.
   It refuses a build in which a look has no file, and a page without the mark. `node scripts/themes/look_files.mjs --selftest` */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const LIST = join(ROOT, ".next", "look-files.json");
export const MARK = "/*look-files*/{}", LETTERS = '/*look-letters*/""';

/** For webpack: the files of every chunk whose name begins with "look-" (components/look/modules.ts). */
export const lookFiles = {
  apply(compiler) {
    compiler.hooks.afterEmit.tap("look-files", (made) => {
      const out = {};
      for (const [name, group] of made.namedChunkGroups) if (name.startsWith("look-")) out[name.slice(5)] = group.getFiles().filter((f) => f.endsWith(".js")).map((f) => `/_next/${f}`);
      writeFileSync(LIST, JSON.stringify(out));
    });
  },
};

export function written(html, files, letters) {
  if (!html.includes(MARK) || !html.includes(LETTERS)) throw new Error("the head's script has no mark for the files of the looks, or for the letters of the first one");
  return html.replace(MARK, JSON.stringify(files)).replace(LETTERS, JSON.stringify(letters)); // the first one stands in the head; the page's data has a copy that nobody runs
}

const pages = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "_next" || e.name === "looks" || e.name === "files" ? [] : pages(join(dir, e.name))) : e.name.endsWith(".html") ? [join(dir, e.name)] : []));

function run() {
  if (!existsSync(LIST)) throw new Error(`${LIST} is not there: does next.config.mjs still use lookFiles?`);
  const files = JSON.parse(readFileSync(LIST, "utf8"));
  const looks = [...readFileSync(join(ROOT, "lib", "looks.ts"), "utf8").matchAll(/\{ id: "([a-z]+)", name: "[^"]*", css:/g)].map((m) => m[1]);
  const none = [...looks, "voices"].filter((id) => !files[id]?.length); // the sounds are one file for all looks
  if (!looks.length || none.length) throw new Error(`no file is known for: ${none.join(", ") || "any look"}; components/look/modules.ts gives each chunk its name`);
  const lost = Object.values(files).flat().filter((f) => !existsSync(join(ROOT, "out", f)));
  if (lost.length) throw new Error(`not in out: ${lost.join(", ")}`);
  const css = join(ROOT, "out", "_next", "static", "css"), sheets = readdirSync(css).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(css, f), "utf8")).join("\n");
  const letters = /@font-face\s*\{[^}]*font-family:\s*"?GeistSans"?;[^}]*?src:\s*url\(([^)]+\.woff2)\)/.exec(sheets)?.[1];
  if (!letters) throw new Error("the style sheets name no file for GeistSans, the letters of the first look");
  let n = 0;
  for (const p of pages(join(ROOT, "out"))) {
    const html = readFileSync(p, "utf8");
    if (!html.includes("look-wait")) continue; // a page that is not made by the site, such as /research/
    writeFileSync(p, written(html, files, letters));
    n++;
  }
  if (n < 5) throw new Error(`only ${n} pages have the head's script`);
  console.log(`look-files: ${looks.length} looks in ${n} pages`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--selftest")) {
    const good = written(`<script>var m=${MARK},u=${LETTERS};</script>${MARK}`, { neon: ["/a.js"] }, "/g.woff2");
    let refused = 0;
    for (const page of ["<script></script>", `<script>${MARK}</script>`]) try { written(page, {}, ""); } catch { refused++; }
    const ok = good === `<script>var m={"neon":["/a.js"]},u="/g.woff2";</script>${MARK}` && refused === 2;
    console.log(ok ? "PASS the names are written once, and a page without the mark is refused" : `FAIL ${good}`);
    process.exit(ok ? 0 : 1);
  }
  try { run(); } catch (e) { console.error(`look-files: ${e.message}`); process.exit(1); }
}
