/* How the sheet is cut. The page itself is laid out by the browser (look.css); this file reads where its parts stand and makes the panels from it: between two
   parts there is one straight cut, a little out of the right angle, and both panels share it. New parts, a filter, an opened paper or another window
   need nothing here: the sheet is cut again from what stands on the page. */
import type { P2, Style } from "./press";

export type Rect = { x: number; y: number; w: number; h: number };
export type Kind = "letters" | "strip" | "photo" | "thing" | "text" | "place";
export type Panel = {
  key: string; kind: Kind; els: HTMLElement[]; rects?: Rect[]; day: Style; night: Style;
  text?: string; letters?: { day: Style; night: Style }; crop?: "face" | "eyes"; view?: Rect; id?: string; n?: number; art?: Rect; press?: HTMLElement; open?: boolean;
  /** Its corners on the sheet: left top, right top, right bottom, left bottom. */
  q: P2[];
};
type Cell = Omit<Panel, "q"> & { x0: number; x1: number; y0: number; y1: number };

const ink = (base: number, i = base): Style => ({ base, ink: i });
const BLACK = { day: ink(0), night: { base: 2, ink: 5, lin: [90, 0, 0.6] } as Style };

/** Where an element stands on the sheet, without the moves that this theme makes with it. */
export function rectOf(el: HTMLElement): Rect {
  let x = 0, y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.offsetWidth > 0);

const STRIPS: [Style, Style][] = [
  [{ base: 3, ink: 2, lin: [0, 0, 0.7] }, { base: 0, ink: 3, lin: [0, 0, 0.75] }],
  [{ base: 4, ink: 1, lin: [0, 0, 0.7] }, { base: 0, ink: 4, lin: [0, 0, 0.75] }],
  [{ base: 6, ink: 2, lin: [0, 0, 0.7] }, { base: 0, ink: 6, lin: [0, 0, 0.75] }],
  [{ base: 5, ink: 2, lin: [0, 0, 0.7] }, { base: 0, ink: 5, lin: [0, 0, 0.75] }],
];

/** The grounds behind the words of Teaching, CV and Contact, by day and by night; neighbors never have the same ink. */
const PLAIN: [Style, Style][] = [
  [{ base: 4, ink: 1, lin: [90, 0, 0.62] }, { base: 0, ink: 4, lin: [90, 0.02, 0.7] }],
  [{ base: 3, ink: 2, lin: [90, 0, 0.62] }, { base: 0, ink: 3, lin: [90, 0.02, 0.72] }],
  [{ base: 6, ink: 2, lin: [90, 0, 0.62] }, { base: 0, ink: 6, lin: [90, 0.02, 0.72] }],
  [{ base: 5, ink: 2, lin: [90, 0, 0.66] }, { base: 0, ink: 5, lin: [90, 0.02, 0.74] }],
  [{ base: 7, ink: 3, lin: [90, 0, 0.62] }, { base: 0, ink: 7, lin: [90, 0.03, 0.82] }],
];
/** Behind a sheet of the CV: rays that come from behind the paper. */
const SHEETS: [Style, Style][] = PLAIN.map(([d, n], i) => [{ base: d.base, ink: d.ink, rays: [40, 0.3, 1.5, i === 1 ? 2 : 1] }, { base: 0, ink: n.ink, rays: [40, 0.34, 1.7, 1] }]);
const STREET: [Style, Style][] = ([[2, 5, 7], [3, 2, 3], [4, 1, 4], [5, 2, 5], [6, 2, 6]] as const).map(([base, dot, night]) => [{ base, ink: dot, glow: 0.95 }, { base: 0, ink: night, glow: 0.8 }]);

/** The parts of the page that stand there now. */
function parts(gutter: number, look: (id: string, n: number) => { day: Style; night: Style }): Cell[] {
  const cells: Cell[] = [], half = gutter / 2;
  // `r`: where each of its elements stands; `box`: the field of the panel, when it is another one than around them
  const cell = (c: Omit<Panel, "q">, r: Rect[], box?: Rect) => { const b = box ? [box] : r; cells.push({
    ...c, rects: r, x0: Math.min(...b.map((a) => a.x)) - half, x1: Math.max(...b.map((a) => a.x + a.w)) + half, y0: Math.min(...b.map((a) => a.y)) - half, y1: Math.max(...b.map((a) => a.y + a.h)) + half,
  }); };
  const name = all(".hero-name")[0];
  if (name) {
    const r = rectOf(name), words = (name.textContent ?? "").trim(), at = words.lastIndexOf(" "), first = (r.h - gutter) * 0.48;
    cell({ key: "first", kind: "letters", els: [name], text: words.slice(0, at), press: name, letters: BLACK,
      day: { base: 2, ink: 5, lin: [78, 0, 0.72] }, night: { base: 0, ink: 7, lin: [78, 0, 0.7] } }, [{ ...r, h: first }]);
    cell({ key: "last", kind: "letters", els: [name], text: words.slice(at + 1), press: name, letters: { day: ink(0), night: { base: 4, ink: 1, lin: [90, 0, 0.55] } },
      day: { base: 4, ink: 1, lin: [-100, 0, 0.7] }, night: { base: 0, ink: 7, lin: [-90, 0, 0.55] } }, [{ ...r, y: r.y + first + gutter, h: r.h - first - gutter }]);
    const face = all(".cm-face")[0], eyes = all(".cm-eyes")[0], words2 = all(".hero-title, .hero-bio");
    if (face) cell({ key: "face", kind: "photo", crop: "face", els: [face], press: face, day: { base: 3, ink: 2, rays: [46, 0.75, 2.1, 1], focus: [0.5, 0.42] }, night: { base: 0, ink: 7, glow: 0.75, rays: [46, 0.9, 2.6, 1], focus: [0.5, 0.42] } }, [rectOf(face)]);
    if (eyes) cell({ key: "eyes", kind: "photo", crop: "eyes", els: [eyes], press: eyes, day: { base: 2, ink: 5, lin: [0, 0, 0.7] }, night: { base: 0, ink: 4, lin: [180, 0, 0.6] } }, [rectOf(eyes)]);
    if (words2.length) cell({ key: "bio", kind: "text", els: words2, day: ink(1, 4), night: ink(0, 7) }, words2.map(rectOf));
  }
  const banner = all(".page-banner")[0], title = banner?.querySelector("h1");
  if (banner && title) cell({ key: "banner", kind: "letters", els: [banner], text: title.textContent ?? "", letters: BLACK,
    day: { base: 2, ink: 5, lin: [80, 0, 0.75] }, night: { base: 0, ink: 7, lin: [80, 0, 0.7] } }, [rectOf(banner)]);
  const strips = all(".section-title");
  strips.forEach((el, i) => cell({ key: `strip-${el.textContent}`, kind: "strip", els: [el], text: el.textContent ?? "", letters: { day: ink(0), night: ink(1) }, day: STRIPS[i % 4][0], night: STRIPS[i % 4][1] }, [rectOf(el)]));
  const papers = all(".pub-entry");
  papers.forEach((el, n) => {
    // an award of Teaching has no picture of its own in the page: its thing stands where the words leave room
    const prize = el.id.startsWith("award"), id = prize ? `award-${n % 2}` : el.id.slice(4), r = rectOf(el), a = el.querySelector<HTMLElement>(".cm-art"), at = a ? rectOf(a) : prize ? room(el, r) : null;
    cell({ key: el.id, kind: "thing", els: [el], id, n, press: el.querySelector<HTMLElement>(".pub-citation") ?? undefined, open: el.classList.contains("open"), ...look(id, n), art: at ? { x: at.x - r.x, y: at.y - r.y, w: at.w, h: at.h } : undefined }, [r]);
  });
  // Teaching: the courses of one kind (Instructor, Guest Lecturer ...) are one panel, from its title to the next one or to the foot of the section
  for (const box of all(".section")) {
    const heads = [...box.querySelectorAll<HTMLElement>(":scope > .subsection-title")], pad = gutter * 1.7;
    if (!heads.length) continue;
    const s = rectOf(box), strip = box.querySelector<HTMLElement>(".section-title"), top = strip ? rectOf(strip).y + strip.offsetHeight + gutter : s.y;
    const groups = heads.map((h) => { const els = [h]; for (let e = h.nextElementSibling; e && !heads.includes(e as HTMLElement); e = e.nextElementSibling) els.push(e as HTMLElement); return { els, r: els.map(rectOf) }; });
    groups.forEach(({ els, r }, i) => {
      const x = Math.min(...r.map((a) => a.x)), w = Math.max(...r.map((a) => a.x + a.w)) - x, y = r[0].y, end = Math.max(...r.map((a) => a.y + a.h)), same = groups.filter((_, k) => k !== i).map((k) => k.r[0]).filter((k) => Math.abs(k.x - x) < 9);
      const y0 = same.some((k) => k.y < y) ? y - pad : top, next = same.filter((k) => k.y > y).map((k) => k.y - pad - gutter), y1 = next.length ? Math.min(...next) : s.y + s.h, id = `course-${i}`;
      const free = y1 - end - gutter * 2, [day, night] = PLAIN[(i + 1) % PLAIN.length];
      cell({ key: id, kind: "text", els, day, night, ...(free > 150 ? { id, n: i, art: { x: pad, y: end + gutter - y0, w, h: free } } : {}) }, r, { x: x - pad, y: y0, w: w + pad * 2, h: y1 - y0 });
    });
  }
  // the comments: one row of balloons is one panel; the cards are moved by the page itself
  const talk = all(".fb-grid")[0];
  if (talk) {
    const g = rectOf(talk), rows: { y: number; end: number }[] = [], up = wide(gutter) ? 30 : 20, down = wide(gutter) ? 46 : 36;
    for (const c of [...talk.children]) { const r = rectOf(c as HTMLElement), row = rows.find((k) => Math.abs(k.y - r.y) < 9); if (row) row.end = Math.max(row.end, r.y + r.h); else rows.push({ y: r.y, end: r.y + r.h }); }
    rows.sort((a, b) => a.y - b.y).forEach(({ y, end }, i) => { const [day, night] = PLAIN[(i * 2) % PLAIN.length], r = { x: g.x, y: y - up, w: g.w, h: end - y + up + down }; cell({ key: `talk-${i}`, kind: "text", els: [], day, night }, [r]); });
  }
  // the CV: each of its sheets lies on a panel as wide as the page, and what the page says about it stands beside the first one
  const file = all(".cv-pages")[0];
  if (file) {
    const sheets = all(".cv-page"), said = all(".cv-intro, .cv-download-link").map(rectOf), p = rectOf(file.parentElement!), pad = gutter * 2;
    (sheets.length ? sheets : [file]).forEach((el, i) => {
      const r = rectOf(el), y = i ? r.y - pad : Math.min(r.y, ...said.map((a) => a.y)) - pad, [day, night] = SHEETS[(i + 1) % SHEETS.length];
      cell({ key: `sheet-${i}`, kind: "text", els: [], day, night }, [{ x: gutter, y, w: p.w - gutter * 2, h: r.y + r.h + pad - y }]);
    });
  }
  all(".contact-block").forEach((el, i) => { const [day, night] = PLAIN[i % PLAIN.length]; cell({ key: `block-${i}`, kind: "text", els: [el], day, night }, [rectOf(el)]); });
  // the Spears building: one wide picture, or the same picture in five panels
  const street = all(".cm-spears")[0];
  if (street) {
    const r = rectOf(street), n = street.dataset.cut ? 5 : 1, w = (r.w - gutter * (n - 1)) / n;
    for (let i = 0; i < n; i++) cell({ key: `street-${i}`, kind: "place", els: [], press: street, view: r, day: STREET[i][0], night: STREET[i][1] }, [{ x: r.x + i * (w + gutter), y: r.y, w, h: r.h }]);
  }
  const page = cells.length <= (banner ? 1 : 0) && all(".page")[0]; // a page that this theme does not know
  if (page) cell({ key: "page", kind: "text", els: [page], day: ink(1, 4), night: ink(0, 7) }, [rectOf(page)]);
  return cells;
}
/** The gutter is narrow on a phone. */
const wide = (gutter: number) => gutter > 10;
/** The free field beside or under the words of an award. */
function room(el: HTMLElement, r: Rect): Rect | null {
  const c = el.querySelector<HTMLElement>(".pub-citation"), d = el.querySelector<HTMLElement>(".pub-detail");
  if (!c || !d) return null;
  const a = rectOf(c), b = rectOf(d), edge = a.x - r.x;
  if (edge > r.w * 0.3) return { x: r.x + 30, y: r.y + 24, w: edge - 50, h: r.h - 48 };
  const y = a.y + a.h + 14, end = d.offsetHeight > 20 ? b.y - 12 : r.y + r.h - 20;
  return end - y < 90 ? null : { x: r.x + 24, y, w: r.w - 48, h: end - y };
}

const chance = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 7919.3; return s - Math.floor(s); };
/** Values that lie within 4 px are one line. */
const lines = (v: number[]) => {
  const out: number[] = [];
  for (const x of [...v].sort((a, b) => a - b)) if (!out.length || x - out[out.length - 1] > 4) out.push(x);
  return (x: number) => out.reduce((best, _, i) => (Math.abs(out[i] - x) < Math.abs(out[best] - x) ? i : best), 0);
};

export function cutSheet(wide: number, gutter: number, look: (id: string, n: number) => { day: Style; night: Style }): Panel[] {
  const cells = parts(gutter, look);
  if (!cells.length) return [];
  const yOf = lines(cells.flatMap((c) => [c.y0, c.y1])), xOf = lines(cells.flatMap((c) => [c.x0, c.x1])), T = Math.min(15, wide * 0.0125);
  const Y = new Map<number, number>();
  for (const c of cells) for (const y of [c.y0, c.y1]) if (!Y.has(yOf(y))) Y.set(yOf(y), y);
  // an upright cut is as long as the panels that follow one another along it
  const uprights = new Map<number, { x: number; a: number; b: number }[]>();
  for (const c of [...cells].sort((a, b) => a.y0 - b.y0)) for (const x of [c.x0, c.x1]) {
    const i = xOf(x), run = uprights.get(i) ?? [], last = run.find((r) => c.y0 <= r.b + 4 && c.y1 >= r.a - 4);
    if (last) { last.b = Math.max(last.b, c.y1); last.a = Math.min(last.a, c.y0); } else run.push({ x, a: c.y0, b: c.y1 });
    uprights.set(i, run);
  }
  const high = (i: number, x: number) => Y.get(i)! + (i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.55 + 0.45 * chance(i)) * T * (x / wide - 0.5) * 2);
  const side = (x: number, c: Cell, y: number) => {
    if (x < gutter * 1.5 || x > wide - gutter * 1.5) return x;
    const i = xOf(x), r = uprights.get(i)!.find((u) => c.y0 >= u.a - 4 && c.y1 <= u.b + 4)!, lean = Math.min(wide * 0.016, 22, (r.b - r.a) * 0.055) * (0.55 + 0.45 * chance(i + Math.round(r.a / 90)));
    return r.x + ((i + Math.round(r.a / 200)) % 2 ? 1 : -1) * lean * (1 - (2 * (y - r.a)) / Math.max(1, r.b - r.a));
  };
  return cells.map((c) => {
    const at = (x: number, y: number): P2 => { const h = high(yOf(y), x), s = side(x, c, h); return [s, high(yOf(y), s)]; };
    return { ...c, q: [at(c.x0, c.y0), at(c.x1, c.y0), at(c.x1, c.y1), at(c.x0, c.y1)] };
  });
}

/** The field inside a border: every side comes in by `d`. Null when nothing is left. */
export function inset(q: P2[], d: number): P2[] | null {
  const L = q.map(([x, y], i) => { const [X, Y] = q[(i + 1) % 4], l = Math.hypot(X - x, Y - y); return l < 1 ? null : { x: x - ((Y - y) / l) * d, y: y + ((X - x) / l) * d, dx: (X - x) / l, dy: (Y - y) / l }; });
  if (L.some((l) => !l)) return null;
  const out = q.map((_, i): P2 => {
    const a = L[(i + 3) % 4]!, b = L[i]!, k = a.dx * b.dy - a.dy * b.dx;
    if (Math.abs(k) < 1e-4) return [b.x, b.y];
    const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / k;
    return [a.x + a.dx * t, a.y + a.dy * t];
  });
  const wide = Math.min(out[1][0] - out[0][0], out[2][0] - out[3][0]), tall = Math.min(out[3][1] - out[0][1], out[2][1] - out[1][1]);
  return wide < 6 || tall < 6 ? null : out;
}
/** A place inside a field: u from left to right, v from top to bottom. */
export const within = (q: P2[], u: number, v: number): P2 => [0, 1].map((i) => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - v) + (q[3][i] * (1 - u) + q[2][i] * u) * v) as P2;
