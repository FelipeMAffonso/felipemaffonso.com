# Personal Website of Felipe M. Affonso

> **THE SITE IS MADE IN THE PRIVATE COPY, felipemaffonso-themes** (since Dec 29, 2026, when the themes went live). Do not change this repository by hand: work there, on `main`, and bring the
> finished site here with `node scripts/themes/to_public.mjs`, which is in that copy with the checks and the guide for a new paper (`docs/themes/UPDATE.md`). Publishing is a step of its own, on
> Felipe's word: `bash scripts/publish-pages.sh`. GitHub Actions is off.

This is the source for Felipe's personal academic site. It is a Next.js 15
static export served from GitHub Pages. This document is the full reference for
how the site is built and the rules that govern changes to it.

## What the site is

- Live URL: https://felipemaffonso.com
- Repo: https://github.com/FelipeMAffonso/felipemaffonso.com
- Hosting: GitHub Pages, served from the `gh-pages` branch. A push to `master` publishes
  nothing; `bash scripts/publish-pages.sh` publishes (see Deploy workflow below).
- Purpose: Felipe's academic home page. Five pages: Home (hero, photo, bio),
  Publications (renamed from Research 2026-10-12; a filter row and the list with
  expandable panels; the old /research/ address forwards), Teaching (courses, awards,
  student quotes), CV (Drive PDF viewer plus a download), and Contact (office and
  social links).
- Look: hairline borders, soft layered shadows, Geist type, a coral accent
  (#DA7756), and a coral particle constellation in the nav bar and the home hero.

## Stack

- Next.js 15, App Router. Every page is a route folder under `app/`.
- Static export: `next.config.mjs` sets `output: 'export'`, so the build writes
  plain HTML/CSS/JS to `out/` with no server runtime. `trailingSlash: true` keeps
  URLs like `/research/`. `images.unoptimized: true` because Pages has no image
  optimizer. `typescript.ignoreBuildErrors: false`, so a type error fails the build.
- Tailwind v4 plus handwritten CSS. `app/globals.css` imports Tailwind and then
  defines all the real design tokens and component styles by hand. The tokens are
  plain CSS custom properties on `:root` and `.dark`. There is no `tailwind.config`;
  the `@theme inline` block at the top of `globals.css` holds the font and motion tokens.
- next-themes for light/dark. `attribute="class"`, `storageKey="site-theme"`,
  `defaultTheme="system"`, `enableSystem`. The class toggling drives the `.dark`
  token block.
- cuelume for interaction sounds. Synthesized via the Web Audio API, no audio
  files. Wrapped in `lib/sound.tsx`.
- Geist is self-hosted through the `geist` package (`GeistSans`, `GeistMono` in
  `app/layout.tsx`). No external font request.

## Repo map

```
felipemaffonso.com/
â”œâ”€â”€ app/                      # App Router: routes, layout, global CSS
â”‚   â”œâ”€â”€ layout.tsx            # Root layout: <html>/<body>, metadata, analytics
â”‚   â”‚                         #   scripts, CV pdf prefetch, Providers, Nav, footer
â”‚   â”œâ”€â”€ globals.css           # All design tokens + every component style
â”‚   â”œâ”€â”€ page.tsx              # Home: hero, photo, bio, Person JSON-LD
â”‚   â”œâ”€â”€ publications/page.tsx # Publications: renders <PublicationsSections/>
â”‚   â”œâ”€â”€ teaching/page.tsx     # Teaching
â”‚   â”œâ”€â”€ cv/page.tsx           # CV: intro, download link, the page-image viewer
â”‚   â”œâ”€â”€ contact/page.tsx      # Contact
â”‚   â”œâ”€â”€ robots.ts             # robots.txt (generated)
â”‚   â””â”€â”€ sitemap.ts            # sitemap.xml (generated)
â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ Providers.tsx         # ThemeProvider + SoundProvider wrapper
â”‚   â”œâ”€â”€ Nav.tsx               # Top nav, mobile menu, page-change sound
â”‚   â”œâ”€â”€ ParticleField.tsx     # Coral particle constellation (nav + hero)
â”‚   â”œâ”€â”€ PublicationsSections.tsx  # The filter row, the list + the LOCKED panel
â”‚   â”œâ”€â”€ ThemeToggle.tsx       # Sun/moon toggle, baked morph animation
â”‚   â”œâ”€â”€ SoundToggle.tsx       # Mute/unmute interaction sounds
â”‚   â”œâ”€â”€ CvPdf.tsx             # The CV viewer: live PDF.js render as paper sheets
â”‚   â”œâ”€â”€ CvDownload.tsx        # The Download PDF button
â”‚   â”œâ”€â”€ PageBanner.tsx        # Inner-page title banner
â”‚   â””â”€â”€ icons.tsx             # Publication link icons (journal, OSF, arXiv, ...)
â”œâ”€â”€ lib/
â”‚   â”œâ”€â”€ publications.tsx      # Publication data (citations, abstracts, links, covers)
â”‚   â””â”€â”€ sound.tsx             # cuelume wrapper: on/off, warm-up, play()
â”œâ”€â”€ public/                   # Static assets copied verbatim into out/
â”‚   â”œâ”€â”€ CNAME                 # felipemaffonso.com (the custom domain)
â”‚   â”œâ”€â”€ favicon.svg
â”‚   â”œâ”€â”€ files/cv.pdf          # Self-hosted CV for the download button
â”‚   â”œâ”€â”€ files/papers/         # Machine-readable paper .md files
â”‚   â””â”€â”€ images/               # headshot, journal covers, link icons
â”œâ”€â”€ next.config.mjs           # Static export config
â”œâ”€â”€ package.json
â””â”€â”€ .github/workflows/deploy.yml   # Retired (Actions is off); scripts/publish-pages.sh publishes
```

Content data lives in `lib/publications.tsx` (Research) and directly in the page
components (`app/teaching/page.tsx`, `app/contact/page.tsx`, the home bio in
`app/page.tsx`).

## The Publications page (Felipe's rulings, 2026-10-12)

- NAME: the page is Publications at /publications/ (it was Research at /research/). His reason: a
  book such as a Principles of Marketing textbook is a publication, not research. The old address
  is the static file `public/research/index.html`: a 0-second meta refresh plus a script that keeps
  any #anchor, and a canonical tag naming /publications/. It is a plain file on purpose: a Next.js
  `permanentRedirect` in the static export writes no refresh tag and forwards only after
  JavaScript loads, so search engines and no-JS visitors would land on a blank page.
- SECTION ORDER, his words "i'm a researcher. it's journal publications, preprints, books, book
  chapters": Journal Publications, Preprints, Books, Book Chapters. The order is the `KINDS` array
  in `components/pub-filter/data.ts`; the data arrays are `journals`, `preprints`, `books`,
  `chapters` in `lib/publications.tsx`. A kind with no entries renders nothing, its type tab
  included, so Books appears by itself when the first book is added.
- THE FILTER ROW (Felipe's decisions of 2026-11-14, worked out live on a review page that was then
  removed; it is in the history of branch `pub-filter-options`): Journal and Year buttons, with a
  book and a calendar icon, on the LEFT of the type tabs. The type tabs show only the chosen type's
  name and count (Fluid Tabs with activeLabel, `components/SectionTabs.tsx`, the same row as
  Teaching's sections). Journal opens the ten journals, JOURNALS ONLY (preprints are filtered out),
  ordered by prestige and impact factor (`JOURNAL_ORDER`), each with a checkbox and a count, in a
  list that shows six rows and SCROLLS in the browser's own scrollbar (he rejected two custom
  scrollbars). Year opens the coral slider: FORTHCOMING IS ITS OWN LAST STOP, set apart by a gap and
  a dashed stretch; a label under every year; a click on a year or on the bar moves the closer handle;
  the axis runs from the oldest to the newest entry under the chosen type and journals; years outside
  the range fade, years inside are black. The three filters shape each other's counts, NO CHOICE
  CLEARS ANOTHER (All keeps the journals and years; Preprints with a journal chosen says nothing
  matches), and EVERY CLEAR RESETS ALL THREE. For many years (decided, not built yet, because eight
  years fit): the slider zooms to the chosen range after each drag or click, with Show all years.
  ON A PHONE (2026-11-15, "Journal, Year, and the other thing gets all in a single row"): Journal and
  Year are their icons alone, with a coral badge on the corner when a filter is on (the number of
  journals, a dot for the years); the tabs take Fluid's compact size and the chosen tab its short name
  (Articles, Preprints, Chapters; "Articles" because "Journal" read like the Journal filter), so the row
  fits one line down to a 360px phone (`scripts/filter-options-phonerow.py` checks 390 and 360).
- NO EQUAL-AUTHORSHIP MARKS ON THE WEBSITE (2026-11-15): no "*Denotes equal authorship" line and no
  asterisks in citations (the Concealing Prices paper had them). The CV keeps both.
- ADDING A PUBLICATION: besides `lib/publications.tsx`, add its venue and year to `META` in
  `components/pub-filter/data.ts` (the build stops naming the entry until it is there); a new journal
  also goes into `JOURNAL_ORDER` at its place by prestige; a forthcoming paper's "F" becomes its year
  when it is published.
- TESTS (Playwright, against the built site served locally, for example
  `python -m http.server 4321 --directory out`): `scripts/filter-options-dragtest.py`,
  `-clicktest.py`, `-linktest.py`, `-scrolltest.py` and `-phonerow.py`, each with the base address. All five must
  print PASS before a publish that touches the filter.
  `.pub-entry` scroll-margin-top is 136px so an opened entry lands below the nav and the row.
- DATA AND CODE ON RESEARCHBOX: link kind `researchbox`, icon `ResearchBoxIcon` in
  `components/icons.tsx` (the ResearchBox mark redrawn in the site's icon voice). Label
  "Data and code", desc "researchbox.org/<id>", so four buttons still fit one row.
- A PDF HOSTED ON THIS SITE (2026-11-15, Felipe: "we dont have a button for a pdf that is hosted on the
  website"): link kind `pdf`, icon `PdfIcon` (the generic page with a red PDF band,
  `public/images/pdf-icon.svg`, drawn for this site and not Adobe's logo), label "PDF", desc "Accepted
  manuscript", opening in a new tab, placed between Journal website and Machine-readable. It is for a paper
  whose publisher allows the accepted manuscript on a personal homepage and where no preprint server is used.
  The first is the TiCS paper: Elsevier allows that version at once with the line "© 2026. This manuscript
  version is made available under the CC-BY-NC-ND 4.0 license https://creativecommons.org/licenses/by-nc-nd/4.0/"
  and the published version's DOI address, and without making it look like the published version
  (elsevier.com/about/policies-and-standards/sharing). The PDF's first page and every footer show both.
- A LINK THAT EXPIRES (2026-11-15): `PubLink.temporary` shows a stand-in link until a moment and then the
  permanent one, with no rebuild needed (the browser reads its clock; the build's moment, `SITE_BUILT_AT` in
  `next.config.mjs`, decides the static HTML). The TiCS Journal website button opens Elsevier's free Share Link
  ("Free full text") until Dec 31, 2026, Central (the link expires about Jan 3), then the DOI ("Full text").
  `scripts/temporary-link-test.py <base>` sets the browser clock on each side of the switch and checks the three
  TiCS buttons and that the PDF and the .md are served; it must print PASS before a publish that touches them.
- NOTHING OF THE CONSUMER SICKNESS BEHAVIOR PAPER IS POSTED BEYOND ITS JOURNAL LINK (2026-11-15). Wiley lets the
  accepted version be posted only 24 months after the final version is published online, and Felipe does not post
  the submitted version. Its .md is built and held in research-consumer-sickness-behavior
  `v3_revision/machine-readable/`; the site entry gets only the Journal website link once the DOI exists. The
  issue "Post the Consumer Sickness Behavior machine-readable .md" (#7) holds the date.

## Design system

### Color tokens

Light theme (`:root`):

| Token | Value | Use |
|---|---|---|
| `--bg` | `#f8f9fa` | page background |
| `--surface` | `#ffffff` | raised cards and panels |
| `--surface-2` | `#f1f2f4` | quiet hover base |
| `--text` | `#1a1a1a` | primary text |
| `--text-secondary` | `#3a3f45` | body text |
| `--text-dim` | `#6b7078` | labels, meta |
| `--coral` | `#DA7756` | the accent: fills, icons, particles, active underline |
| `--coral-dark` | `#c86a4a` | hover/pressed accent |
| `--coral-text` | `#b3572f` | deeper coral for text on light bg (AA contrast) |
| `--border` | `#e5e7ea` | hairline borders |

Dark theme (`.dark`) is the cool palette:

| Token | Value |
|---|---|
| `--bg` | `#16171b` |
| `--surface` | `#1e2025` |
| `--surface-2` | `#262930` |
| `--text` | `#e8e8ea` |
| `--text-secondary` | `#c3c7cd` |
| `--text-dim` | `#8b9099` |
| `--coral` | `#e08866` |
| `--coral-text` | `#e08866` (already reads on dark) |
| `--border` | `#2b2e35` |

The coral hue is the signature: `#DA7756` in light, `#e08866` in dark, with
`#b3572f` as the darker text-coral used for links on light backgrounds.

### Type scale

- Home name: 40px, weight 500 (30px then 26px on smaller screens).
- Home title line: 16px, weight 400.
- Inner-page banner heading: 29px, weight 500 (25px on mobile).
- Section titles: 12px, weight 600, uppercase, wide letter-spacing.
- Body and content: 16px base, roughly 15 to 15.5px for paragraphs and list items.
- Publication entries: 15px.

### Motion vocabulary

- Motion tokens live in the `@theme inline` block: `--ease-out-quint:
  cubic-bezier(0.23, 1, 0.32, 1)` is the house curve for almost everything;
  `--ease-in-out-strong: cubic-bezier(0.77, 0, 0.175, 1)` and `--ease-drawer:
  cubic-bezier(0.32, 0.72, 0, 1)` exist for heavier transitions.
- Durations: nothing in the UI runs longer than about 300ms. Entrance is 0.24s.
  The publication panel expands over 0.24s (`grid-template-rows: 0fr to 1fr`).
  The theme icon morph is 0.24 to 0.28s. The nav underline slides in over 0.22s.
- Entrance: elements with `.enter` fade in (`enterFade`, opacity only) with a
  tight, capped stagger keyed off `--enter-i`. The animation is CSS-driven so it
  plays before hydration and content is never invisible waiting on JS.
- Nav gradient hover: every nav tab has a coral underline pseudo-element that sits
  at `scaleX(0)`. The active page shows it at `scaleX(1)` as a static coral line.
  Hovering a non-active tab slides its underline in and animates a moving coral
  gradient across it (`navSlideGradient`, 1.5s linear infinite, a 200% background
  drifting), which reads as "this is where you would go". While a non-active tab
  is hovered, the active tab's static underline fades out.
- Reduced motion policy: calmer, never frozen. `prefers-reduced-motion: reduce`
  keeps animations present but gentler. The entrance becomes a quick opacity fade
  with no stagger. The nav gradient still drifts, at half speed. The CV loading
  shimmer still moves, at half speed. Nothing is switched off outright.

## Sound

Interaction sounds are cuelume cues, wired in `lib/sound.tsx`. Global on/off is
persisted in localStorage under `site-sound` and defaults ON. The attributes
`data-cuelume-press` and `data-cuelume-toggle` are heard there, once, for all pages.

One action has one sound (Felipe, Dec 28, 2026: "we can have only 1 sound per action"), and one sound is
heard at a time (Dec 29: "keep them all as long as no 2 sounds play the same time"): when the next one
begins, the one before ends, its echo too. Each theme speaks with a voice of its own
(`components/look/voices.ts`). `python scripts/themes/one_sound.py <address>` checks both rules in every theme.

### Sound map

| Trigger | Cue | How it is wired |
|---|---|---|
| Nav link to a different page | `release` | `Nav.tsx` plays it only when the target differs from the current page; clicking the tab you are already on stays silent |
| Publication panel open | `bloom` | `PublicationsSections.tsx` on expand |
| Publication panel close | `whisper` | `PublicationsSections.tsx` on collapse |
| Panel action buttons (Journal, PDF, Data, ...) | `press` | `data-cuelume-press` on each `.pub-link` |
| Theme toggle (sun/moon) | `toggle` | `data-cuelume-toggle` on the button |
| Sound toggle | `toggle`, on turn-ON only | `lib/sound.tsx` plays the cue when enabling; turning sound off is silent |
| CV download button | `success` | `CvDownload.tsx` on click |

Hover sounds are banned; sound is for deliberate actions only.

The first sound of a visit (2026-12-27): making the first `AudioContext` opens the computer's sound device, and the page
stands still for 20 to 200 ms meanwhile; every later context is free. So `lib/sound.tsx` keeps the sound of the first press,
opens the device in the first idle moment after a quarter of a second, when the panel or the page that was pressed has come
to rest, and then plays the sound, a little late. With the sound off the device is never opened. `python scripts/themes/first_sound_test.py <address>` checks it on the first look
and in every theme.

## CV viewer (live PDF.js render, 2026-08-14)

The viewer is a real PDF render of `public/files/cv.pdf`, the same file the
Download button serves. One source, read directly, so the page structurally
cannot show a different CV than the one this repo publishes. This replaced the
Google Drive iframe (and the warm-frame machinery around it) after the Drive
copy silently sat nine months stale, and replaced a short-lived
image-pipeline variant the same day on Felipe's ruling: he wants a real PDF
viewer, with selectable text and working links, not page pictures. A native
`<iframe>`/`<object>` embed is not an option: iOS Safari renders embedded
PDFs as a single frozen page.

- `components/CvPdf.tsx` (client component) renders each page with PDF.js
  (`pdfjs-dist`) onto a canvas inside a `figure.cv-page` paper sheet: white in
  both themes (paper is paper), hairline border, `--radius-card`,
  `--shadow-panel`, max-width 880px. Canvases draw at `devicePixelRatio` and
  re-render on width changes, so pages stay sharp on retina screens and
  phones. Over each canvas sit the PDF's text layer (real selectable text as
  transparent spans) and its link annotations as real anchors (email, site,
  pre-prints, media coverage), with a soft coral hover wash and a
  focus-visible outline.
- `scripts/copy-pdfjs-assets.mjs` runs as npm's `prebuild` and stages the
  version-matched PDF.js worker and standard fonts into `public/pdfjs/`
  (gitignored build residue).
- `scripts/_shot-cv.py` is the verification helper: with the built site served
  locally it screenshots /cv/ at desktop and phone widths (light and dark) for
  reading the pixels after a CV update.

To change the CV: replace `public/files/cv.pdf` (the cv repo's
`check_site_drift.py --stage-pdf` stages it) and commit it. Nothing else to
regenerate; the viewer reads the PDF itself.

## Theme system

- Default is `system`: the site follows the OS light/dark preference until the user
  picks. next-themes stores the choice under `site-theme`.
- The nav toggle pins an explicit light or dark and stays pinned.
- The toggle icon uses the baked morph animation: the sun and moon cross-fade and
  rotate/scale between states (`.theme-morph`, `.theme-icon-face`). There is no
  instant-swap alternative; morph is the one behavior.

## HARD LAWS

These are not preferences. Do not violate them.

- The expanded publication panel is a LOCKED static design. Its layout, icons,
  buttons, spacing, and anatomy in `components/PublicationsSections.tsx` do not
  change. The four action buttons sit in one row with their fixed icons. The only
  changes ever permitted there are the sound cue tokens and the mechanical removal
  of dead machinery; never a visual or layout change. One approved exception
  (Felipe, 2026-07-19): the pixel poster block appended AFTER the abstract
  (`.pub-poster`) is an addition below the locked anatomy; the locked elements
  above it are unchanged.
- Site content strings are sacred. The bio paragraph, the publication citations and
  abstracts, the journals sentence, and the teaching text are not reworded, trimmed,
  or "improved" without Felipe asking. Treat them as fixed copy.
- Never remove the analytics hooks: Microsoft Clarity (`wexegoktgd`), the Cloudflare
  Web Analytics beacon (`db16777525f64d0abb899762c3c29b9c`), or the Google Search
  Console meta tag (`x66T2PCnYUqNbY4DC-jw_Y0M7glCv8RBEzie2C69vps`). Losing the GSC
  meta tag drops property ownership.
- No em dashes and no emojis anywhere: not in the site, not in code comments, not in
  commit messages, not in this document.
- Publishing is a separate step from pushing (AMENDED 2026-10-25; it used to read "Push to
  `master` is deploy"). Branch work stays on side branches until Felipe says to merge, and
  the site changes only when `bash scripts/publish-pages.sh` runs, which happens only on
  Felipe's word. A push to `master` publishes nothing.

### Deploy workflow (no GitHub Actions, since 2026-10-25)

GitHub Actions is off on every repository (Felipe 2026-10-24, "we should NEVER use it";
the global CLAUDE.md law), so `.github/workflows/deploy.yml` never runs; it stays only as
history and is never re-enabled. Pages publishes from the `gh-pages` branch instead: the
branch holds the built site plus a `.nojekyll` file at its root, and with Actions disabled
GitHub serves such a branch as it is, without a build (GitHub changelog, 2024-07-08,
"Sunsetting GitHub Pages' legacy worker"). The Pages source was switched to `gh-pages`,
folder `/`, on 2026-10-25 (`build_type: legacy`).

To publish, on `master`, clean and pushed: `bash scripts/publish-pages.sh`. It refuses a
dirty tree or a `master` that differs from `origin/master`, builds `master` in a temporary
worktree (a running `npm run dev` keeps working), commits `out/` plus `.nojekyll` to
`gh-pages` with the message "Publish master <sha>", pushes it, and waits until
felipemaffonso.com serves the new build id. It prints LIVE, or says what is wrong.

`public/CNAME` carries the custom domain `felipemaffonso.com` into `out/`, so Pages
serves the site at that domain.

## Pixel posters (the LED-grid art system, branch pixel-posters, 2026-07-19)

An art layer inspired by its_sslvr's animated LED-grid posters: a dark card
holds a fixed grid of flat rounded cells (unlit cells stay faintly visible, the
four corner cells are permanently dim gray anchors) and a slow, sparse motif of
lit cells moves through it. No glow, no bloom; brightness lives in the color
values. Titles use the self-hosted slab serif Ultra (via @fontsource); captions
are plain facts. THE CARD COLOR LAW (Felipe 2026-07-19): cards are THEME
ADAPTIVE â€” light theme gets a light card (site surface tokens) with adapted
cell colors (lib/pixelTheme: near-white becomes ink, the rest darkens a step);
dark theme gets the night card (#16171b family, cool neutral tints, never warm
brown). The portrait back and the Spears dusk scene stay dark (alwaysDark).
STORIES: from 2026-07-19 the publication cover slots showed narrative pixel
stories that flipped to the journal cover on click. Felipe removed them on
2026-10-20 ("I changed my mind. remove all pixel ones. keep only journal and
book covers. enough with it. the book chapters will not have anything"): the
slot is the plain cover again, and an entry with no cover shows nothing. The
last versions of all seventeen stories, their kit and the preview tooling are
on the branch pixel-stories-tics-chapters. The pixel-quantized
journal covers were built, judged bad, and deleted. The Spears card cycles on
click (dither / LED / pixel art) with the scanline on every face.

Parts:
- `lib/pixelEngine.ts` â€” pure per-cell motif programs (drift, tide, blaze,
  converge, reveal, spark, structure, orbit, contagion, band, glimmer). Every
  engine answers (x, y, t, grid) with null or {v, c}; no per-frame state.
- `components/PixelPoster.tsx` â€” the canvas poster card: draws the grid at
  ~10fps, runs only while on screen and while `active`, reduced motion runs the
  same loop at 0.4x (calmer, never frozen).
- `components/PixelPortrait.tsx` â€” the Home easter egg: clicking the headshot
  flips it (3D card flip, faces carry the frame; the outer drops overflow so
  the flip is not flattened) to a living grid portrait. Two modes:
  constellation (sparse, breathing, feature cells stable with white-hot cores)
  and mosaic (full map, gently alive). Plays the "toggle" cue on flip. The
  spatial map is `lib/pixel-portrait.json`, generated OFFLINE by
  `scripts/build-pixel-portrait.mjs` (ffmpeg downsample 30x39, oval mask so
  the face rises from a dark field, warm ramp plus sparse coral, ordered-dither
  wobble). Regenerate only when the headshot changes.
- `components/SpearsCard.tsx` â€” the Contact poster of the Spears building.
  Cycles on click: dither still, LED grid, pixel art, the scanline on every face (LED map: coarse 52x13 grid from `lib/spears-led.json`,
  built by `scripts/build-spears-led.mjs` with highlight-preserving
  downsampling; lamps and lit windows flicker via the glimmer engine).
- `components/pixelIcons.tsx` + `components/SocialLinks.tsx` â€” optional pixel
  glyph set for the Contact profiles list.
- `components/FooterLine.tsx` â€” optional LED strip replacing the footer line.

SHIPPED STATE (adjudicated and baked 2026-07-19; the variant switcher, the
/pixel-lab/ page, and lib/pixelVariants are DELETED): Alfa Slab One poster
titles (Ultra removed), bare PageStrip headers on Research, Teaching, CV, and
Contact (each its own engine pattern; clicking a strip cycles coral, teal,
slate, and dusty-rose palettes; Home has NO strip, the hero keeps the particle
constellation), the plain journal and book covers in every open Publications
panel (the pixel story covers were removed on 2026-10-20), the constellation
portrait flip on Home, line icons in the navbar, brand icons everywhere else,
the gradient nav hover, the LED footer strip on every page, the cycling Spears
card on Contact, and NO poster cards or writing on panel art anywhere. Cards
are theme adaptive via lib/pixelTheme.

## Pixel stories (removed 2026-10-20)

The publication pixel stories and their guide (how to write one, the bar Felipe
set on 2026-10-20, the contact-sheet tool) are archived on the branch
pixel-stories-tics-chapters. Do not bring them back without Felipe asking.

## Journals sentence convention

**Journals sentence convention** (Felipe's preferences, agreed 2026-06-24):
- Umbrella is **"leading academic journals, including â€¦"** (not "marketing journals") â€” the list now spans marketing, policy, and psychology, so "academic" is the right catch-all. No "the" before the list.
- **Don't categorize** the list (no "general-science journals (â€¦), marketing journals (â€¦)" buckets). A flat `including` list reads more confidently and puts the journal *names*, not category labels, in front of the reader. `including` already implies illustrative-not-exhaustive, so "and others" never need listing.
- **Cap at ~5 marquee names.** Past five it reads like a CV dump and the impact flattens. The full publication list lives on the research page, not the bio.
- **Order = prestige-descending.** When general-science venues exist, lead with them, then the marketing journals.
- **General-science tier rule:** only list **three** general-science journals if they are exactly **Nature, Science, and PNAS** (the universally recognized apex). For anything else in that tier (*Nature Human Behaviour*, etc.), list one or two and **don't pad to three** â€” and don't stack near-synonyms (e.g. *Nature* + *Nature Human Behaviour* + PNAS). Spell out "Proceedings of the National Academy of Sciences" (acronym in parens optional).
- **Accuracy:** Felipe opted to phrase conditionally-accepted journals (JMR, JEP:G) under "has been published in." If he ever wants strict accuracy instead, use "published or is forthcoming in," or list only the truly-published journals. Do not name *Nature*/PNAS until actually accepted.
- **Current sentence (2026-06-24):** "His work has been published in leading academic journals, including *Journal of Consumer Research*, *Journal of Marketing Research*, *Journal of Marketing*, *Research Policy*, and *Journal of Experimental Psychology: General*." When Nature/PNAS land, lead with them and trim to the strongest ~5 (likely dropping *Research Policy*/JEP:G from the bio list).

The bio paragraph now lives in `app/page.tsx` (the `hero-bio` paragraph), not in the
retired `src/index.njk`.

## Create machine-readable version of a paper

Note on paths: this pipeline is preserved verbatim from the earlier build. The
machine-readable `.md` files now live in `public/files/papers/` (served at
`/files/papers/`), not `src/files/papers/`, and the research page is
`app/publications/page.tsx` (formerly app/research) with its data in `lib/publications.tsx`, not `research.njk`.
The pandoc-not-LLM rule and the verification checklist are unchanged and binding.

Machine-readable `.md` files live in `src/files/papers/` and are downloadable from the research page. They are for AI tools (NotebookLM, Claude, ChatGPT, etc.).

**CRITICAL: Use pandoc for deterministic conversion. NEVER use an LLM to convert paper text. LLMs subtly mutate text (abbreviations, symbols, word choices). Pandoc is byte-faithful.**

**Pandoc location:** `"/c/Program Files/Pandoc/pandoc.exe"`

**Pipeline:**

```bash
# Step 1: Convert each DOCX source with pandoc
PANDOC="/c/Program Files/Pandoc/pandoc.exe"
"$PANDOC" manuscript.docx -t markdown --wrap=none -o _pandoc_ms.md
"$PANDOC" web_appendix.docx -t markdown --wrap=none -o _pandoc_wa.md
# For EPUBs (published version â€” prefer over DOCX when available):
"$PANDOC" paper.epub -t markdown --wrap=none -o _pandoc_epub.md
```

```python
# Step 2: Assemble programmatically (Python, NOT LLM)
import re

with open('_pandoc_ms.md') as f: ms = f.read()
with open('_pandoc_wa.md') as f: wa = f.read()

# ONLY allowed cleanup: remove pandoc {.underline} artifacts
ms = re.sub(r'\[([^\]]+)\]\{\.underline\}', r'\1', ms)
wa = re.sub(r'\[([^\]]+)\]\{\.underline\}', r'\1', wa)

# Add YAML frontmatter (metadata only â€” NOT body text)
frontmatter = """---
title: "Paper Title"
authors: "Author One, Author Two"
journal: "Journal Name"
year: 2025
doi: "10.xxxx/xxxxx"
citation: "Author One and Author Two (2025), \\"Paper Title,\\" Journal Name."
---

> **Disclaimer:** This is a machine-readable conversion of the published paper
> for use with AI tools. It may contain conversion errors in formatting, tables,
> or equations. Always verify against the [published version](https://doi.org/10.xxxx/xxxxx).

"""

output = frontmatter + ms + "\n\n---\n\n# Supplementary Materials\n\n" + wa
with open('src/files/papers/paper-slug.md', 'w') as f: f.write(output)
```

```bash
# Step 3: Verify (send Opus agent to compare against PDF/DOCX)
# Step 4: Add download button to research.njk
# Step 5: Update JSON-LD structured data
# Step 6: Build and deploy
npm run build && git add -A && git commit -m "Add paper-slug .md" && git push
```

**Source priority** (for the main paper text):
1. EPUB (published version) â€” best: exact published text
2. Published PDF via pandoc â€” good but two-column extraction can garble
3. Accepted manuscript DOCX â€” good but pre-copyedit (may differ from published)

**What to include in the .md file:**
- YAML frontmatter (title, authors, journal, year, doi, citation)
- Disclaimer with DOI link
- Author info, affiliations, correspondence, acknowledgements
- Full abstract (structured if EJM-style)
- Complete body text (all studies, all sections)
- All tables as markdown tables
- Figure descriptions (bold caption + text description)
- Full reference list
- ALL supplementary materials (web appendix, online appendix, methodological appendix)
- Data collection statements, funding, ORCID, disclosure

**What NOT to do:**
- Never let an LLM rewrite, paraphrase, or "clean up" paper text
- Never summarize â€” include the full verbatim text
- Never add content not in the source files
- Never change statistical values, even if they look wrong (the disclaimer covers this)

**Verification checklist:**
- [ ] YAML: title exact, authors with middle initials, year correct, DOI resolves
- [ ] Stats: spot-check 5 values against PDF
- [ ] Tables: check 2 tables cell-by-cell against source
- [ ] References: count matches source
- [ ] Verbatim: 3 random paragraphs word-for-word match
- [ ] Supplementary: all appendix sections present
- [ ] No pandoc artifacts: no `{.underline}`, `{.smallcaps}` remaining

**Existing machine-readable files:**
| File | Paper | Lines |
|------|-------|-------|
| `ad-skepticism.md` | Hernandez et al. (2019) P&M | 570 |
| `concealing-prices.md` | Affonso et al. (forthcoming) JCR | 1,917 |
| `serendipity.md` | Kim et al. (2021) JM | 2,700 |
| `constructive-choice.md` | Affonso et al. (2021) JCP | 2,603 |
| `marketing-by-design.md` | Affonso & Janiszewski (2023) JM | 1,813 |
| `disease-cues.md` | Affonso (2025) EJM | 586 |
| `cognitive-traps.md` | Affonso (2026) JCR | 2,014 |
| `simple-eco-friendly.md` | Ryu et al. (2025) JA | 1,012 |
| `behavioral-governance.md` | Affonso (2025) RP | 1,093 |
| `point-vs-range.md` | Shiri, Affonso, Wilcox (2026, forthcoming) JMR | 1,310 |
| `precise-predictions.md` | Rude, Shiri, Affonso, Hershfield, Fox (forthcoming) JEP:G | 801 |
| `human-ai-delegation.md` | Affonso & Steyvers (2026) TiCS | 489 |

`human-ai-delegation.md` and `human-ai-delegation-accepted-manuscript.pdf` (2026-11-15) are built by
`docs/machine-readable/human-ai-delegation/build.py` and `build_pdf.py` from the accepted manuscript's Word files
(research-intelligent-machine-delegation, `tics/output/SUBMISSION_PACKAGE_R2`). build.py refuses to write unless
every Word paragraph and table cell (read independently with python-docx) is word for word in the Markdown, every
Markdown paragraph is word for word in Word, and the 116 references match; `--selftest` catches seven planted
faults, and `VERIFY.txt` is the banked report. build_pdf.py prints pandoc's HTML with Chromium (Word hung on the
file), adds the two figures from their own PDFs as vectors, and refuses unless every Word paragraph is in the
printed text and the license line and the DOI are on page 1. One correction Felipe asked for is applied in both
and recorded in VERIFY.txt: Mark Steyvers's office is 2566 Social & Behavioral Sciences Gateway (the Word file
says 2316). The figure descriptions are `figures.md` beside the scripts.

`precise-predictions.md` (2026-10-12) had no DOCX or EPUB, only the authors' accepted-manuscript PDF
(Google Docs, 69 pages with the online supplement), and pandoc does not read PDF. It is built by
`docs/machine-readable/precise-predictions/build.py`, deterministically, no language model: PyMuPDF
reads lines with positions and fonts, fixed rules measured on that PDF make the Markdown, ruled
tables come from pymupdf4llm or from word positions, and figures become a pointer to their PDF
page. The script refuses to write unless (1) every printed character matches xpdf's pdftotext of
the same PDF (73,878 characters, tables included) and (2) every prose paragraph appears word for
word in the PDF's order; `--selftest` proves both checks catch planted faults, and `VERIFY.txt`
beside it is the banked report. The pages were also read visually against the PDF (title page,
author note, a footnote page, the references, Tables 1, 2, S1, S12 to S14, a figure page). For the
next PDF-only paper, copy that folder and re-measure the layout constants at its top.

Figure convention since point-vs-range (2026-09-20): every figure or stimulus image becomes
`**Alt text:** <one line>`, then `[<long description>]`, then a `*Note: ...*` naming the source
(figure source file such as TeX/R, or the image itself). Values in the descriptions come from the
figure source files when they exist. The build and the refusing verifier for that paper live in
research-point-vs-range-jmr `R3 Files/PRODUCTION Sep 2026/machine-readable/` and are the template
for the next paper.

## llms.txt and the agent check-in (2026-10-26)

Felipe 2026-10-26: "update my llms.txt in my website to ask people's agents to always identify themselves (and have
some type of form, so the curl or whatever they use get who's accessing my website!)". `public/llms.txt` (served at
/llms.txt) asks every AI agent or automated tool to check in once, and lists the pages, the machine-readable papers
and the note to students. When a paper .md is added to `public/files/papers/`, add it to the list in llms.txt too.

The check-in is a separate Cloudflare Worker, because the static site cannot see who reads it:
`workers/agent-checkin/` (src/index.js, wrangler.toml, tests in test/), live at
https://felipemaffonso-agent-checkin.webmarinelli.workers.dev. `/` explains how to check in (plain text for agents, a
form for browsers); `/checkin` records agent, operator, purpose, contact and page plus the User-Agent and the country
and network that Cloudflare reports, in the KV namespace CHECKINS (kept two years). IP addresses are never stored.
`/log?key=<LOG_KEY>` lists the newest check-ins as JSON; the key is a Worker secret, and its value is kept outside git
in `C:\work\agent-checkin-log-key.txt` on FELIPE and on DELL-TOWER (copied there 2026-11-05, where the work runs). Deploy the Worker from its folder with
`wrangler deploy --config wrangler.toml`; it is independent of `scripts/publish-pages.sh`. Tests:
`node --test workers/agent-checkin/test/checkin.test.mjs`.

The Contact page also carries the note to undergraduate and prospective PhD students (Felipe 2026-10-26): no
supervision at this time, the link to the Marketing PhD program page, and that the program handles admissions.

## Analytics (installed 2026-04-20)

Note on paths: the trackers are now injected from `app/layout.tsx` (the Clarity
IIFE and the Cloudflare beacon as `<script>` tags, the GSC token via the Next
`metadata.verification.google` field), not from the retired `src/_includes/base.njk`.
The tokens, dashboards, and the do-not-remove rule below are unchanged.

Three trackers live on every page via `src/_includes/base.njk`:

| Tool | What it tracks | Where it lives in base.njk | Dashboard |
|---|---|---|---|
| **Microsoft Clarity** (`wexegoktgd`) | Session recordings, heatmaps, scroll depth, engagement time, dead/rage/quickback clicks | `<script>` IIFE in `<head>` after theme-init | https://clarity.microsoft.com/projects/view/wexegoktgd |
| **Cloudflare Web Analytics** (`db16777525f64d0abb899762c3c29b9c`) | Pageviews, referrers, countries, devices, browsers, load times â€” no cookies | `<script defer>` just before `</body>` | https://dash.cloudflare.com/27bd7115ab2090ed90f2e0c4b329e60a/web-analytics |
| **Google Search Console** | Search queries, CTR, impressions, avg position, indexing issues â€” 24-48h data delay | `<meta name="google-site-verification">` in `<head>` | https://search.google.com/search-console?resource_id=https%3A%2F%2Ffelipemaffonso.com%2F |

**Do not remove** any of these: Clarity script, CF beacon, or the GSC meta tag. Losing the meta tag drops GSC property ownership.

**Cloudflare has two codes for this site, and they are not interchangeable (found 2026-10-26).** The beacon snippet
carries the site TOKEN `db16777525f64d0abb899762c3c29b9c`. Data is read through the GraphQL API
(`rumPageloadEventsAdaptiveGroups`, account `27bd7115ab2090ed90f2e0c4b329e60a`) with the site TAG
`ab6778bf03cf482eb2d08901013798a4`. The dashboard worker below filters by the token, so its `/api/analytics/cf` has
returned zero page views while Cloudflare held 2,300 page loads from Aug 1 to Oct 26, 2026. Query with the tag (this
machine's CLOUDFLARE_API_TOKEN can read it; one query may span at most 13 weeks). Cloudflare's numbers are sampled
(they come in tens), it sees only browsers that run the page's scripts, and sessions that open the site to check an
edit count as visits. The site is served by GitHub Pages with DNS at Google Domains, so Cloudflare never sees bots or
crawlers; the agent check-in (above) is the only record of those.

**Unified dashboard view** for all three (queries + pageviews + behavioral signals) exists inside the academic-research Dashboard at `felipemaffonso.github.io/academic-research/` â€” click the bar-chart icon next to the Claude mascot in the header, or `Ctrl+Shift+A`. The worker at `research-dashboard-claude.webmarinelli.workers.dev` exposes `/api/analytics/{cf,gsc,clarity,summary}` (Bearer `GIST_TOKEN` auth). See `dashboard/CLAUDE.md` "Site Analytics" section for full architecture.

**To verify live:**
```bash
curl -s https://felipemaffonso.com/ | grep -oE 'google-site-verification[^>]*'
curl -s https://felipemaffonso.com/ | grep -oE 'wexegoktgd'
curl -s https://felipemaffonso.com/ | grep -oE 'db16777525f64d0abb899762c3c29b9c'
```

## Common changes

- Update the bio: edit the `hero-bio` paragraph in `app/page.tsx`. Follow the
  journals sentence convention above.
- Add or update a publication: edit `lib/publications.tsx` (citation, abstract,
  links, cover). The panel design is locked; only the data changes.
- Update teaching: edit `app/teaching/page.tsx`. Its section row (All, Awards, Courses, Comments) is
  `components/SectionTabs.tsx` since 2026-11-14 (Felipe: "apply the same tabsubtle idea we have in
  the publications one"): a stack, a ribbon, a presentation board and a speech bubble, set in
  `ICONS` in `components/TeachingSections.tsx`; a new section needs its icon there.
- Update contact or social links: edit `app/contact/page.tsx`.
- Update the CV: replace `public/files/cv.pdf` and commit it. The /cv/ viewer
  renders that file directly; nothing else to regenerate.
- Update the headshot: replace `public/images/headshot.jpg`.

Verify any change by running `npm run build` (it must pass with no type errors) and,
for anything visual, by rendering the page and reading the result, not by guessing.
The retired 11ty implementation (`src/`, `.eleventy.js`, `convert/`) was removed from
this branch; its history is preserved in git.
