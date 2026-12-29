/* The looks of the site. A look is one folder, public/looks/<id>/, with its style sheet, its fonts and its pictures, and one module,
   components/look/<id>/index.tsx, with what it draws (components/look/types.ts names the parts). The first look is the site itself: it has
   no folder, it loads nothing, and no page of it changes.

   How a look is on: <html data-look="colorful">. Every rule of a look's sheet begins with that attribute, so a sheet that is loaded and
   not chosen does nothing, and a change of look is a change of one attribute. */

export type LookId = "site" | "colorful" | "brutalism" | "bauhaus" | "futura" | "grain" | "cartoon" | "comic" | "woodblock" | "overprint" | "neon";

export type Look = { id: LookId; name: string; css?: string; fonts?: string[] };

export const LOOK_KEY = "site-look";

export const LOOKS: Look[] = [
  { id: "site", name: "Original" },
  { id: "colorful", name: "Colorful", css: "/looks/colorful/look.css", fonts: ["/looks/colorful/google-sans.woff2"] },
  { id: "brutalism", name: "Brutalism", css: "/looks/brutalism/look.css", fonts: ["/looks/brutalism/tektur-black.woff2", "/looks/brutalism/barlow-500.woff2", "/looks/brutalism/barlow-700.woff2"] },
  { id: "bauhaus", name: "Bauhaus", css: "/looks/bauhaus/look.css" },
  { id: "futura", name: "Futura", css: "/looks/futura/look.css", fonts: ["/looks/futura/jost.woff2"] },
  { id: "grain", name: "Grain", css: "/looks/grain/look.css" },
  { id: "cartoon", name: "Cartoon", css: "/looks/cartoon/look.css" },
  { id: "comic", name: "Comic", css: "/looks/comic/look.css", fonts: ["/looks/comic/shantell.woff2"] },
  { id: "woodblock", name: "Woodblock", css: "/looks/woodblock/look.css", fonts: ["/looks/woodblock/zen-antique.woff2", "/looks/woodblock/kaisei-400.woff2"] },
  { id: "overprint", name: "Overprint", css: "/looks/overprint/look.css", fonts: ["/looks/overprint/black-han-sans.woff2", "/looks/overprint/bricolage-500.woff2", "/looks/overprint/bricolage-800.woff2"] },
  { id: "neon", name: "Neon", css: "/looks/neon/look.css", fonts: ["/looks/neon/michroma.woff2", "/looks/neon/red-hat-text.woff2"] },
];

export const lookOf = (id: string | null | undefined): Look => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

/** Stands in the head, before anything is painted: a visitor who chose a look gets it at once, with no flash of the first one. The sheet
    holds the first paint back (blocking="render"), as an ordinary sheet does. The words of the page would now stand there without the look's
    letters and pictures, and be pushed about when those come. So the page waits under the look's ground color (`look-wait`, look-button.css) until
    the look is whole (Dress.tsx, LookLayers), and at most WHOLE_BY ms: on a bad line one reads the words first, and a sheet that has not come by then holds nothing back any more. The letters and the look's program are asked for here already (`look-files`: scripts/themes/look_files.mjs).
    The first look asks for its letters here as well (`look-letters`): Next.js forgets to when it builds on Windows, and all lines wrapped again when they came. */
export const WHOLE_BY = 1600;
export const LOOK_SCRIPT = `(function(){try{var c=${JSON.stringify(
  Object.fromEntries(LOOKS.filter((l) => l.css).map((l) => [l.id, [l.css, ...(l.fonts ?? [])]])),
)};var q=/[?&]look=([a-z]+)/.exec(location.search);var k=q?q[1]:localStorage.getItem("${LOOK_KEY}");if(k&&c[k]&&!matchMedia("(forced-colors: active)").matches){var d=document.documentElement;d.setAttribute("data-look",k);d.classList.add("look-wait");var l;setTimeout(function(){d.classList.remove("look-wait");l.removeAttribute("blocking")},${WHOLE_BY});var m=/*look-files*/{};var ask=function(f,a){var p=document.createElement("link");p.rel="preload";p.as=a;if(a=="font"){p.type="font/woff2";p.crossOrigin="anonymous"}p.onload=function(){p.dataset.here="1"};p.href=f;document.head.appendChild(p)};c[k].slice(1).forEach(function(f){ask(f,"font")});(m[k]||[]).concat(m.voices||[]).forEach(function(f){ask(f,"script")});l=document.createElement("link");l.rel="stylesheet";l.href=c[k][0];l.setAttribute("data-look-css",k);l.setAttribute("blocking","render");document.head.appendChild(l)}else{var u=/*look-letters*/"";if(u){var s=document.createElement("link");s.rel="preload";s.as="font";s.type="font/woff2";s.crossOrigin="anonymous";s.href=u;document.head.appendChild(s)}}}catch(e){}})()`;
