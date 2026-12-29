"use client";

import { useEffect, useRef } from "react";
import { pageOf, type Page } from "../types";
import { readNow } from "../reading";
import { PAD, SIDE, TYPE, signField, titleField } from "./field";
import { BOXES, fragment, VERTEX } from "./shader";
import { SCENES } from "./scenes";
import { signOf, turnsOf } from "./signs";
import { dayAndNight } from "./night";

/* The one canvas of the theme, behind everything. It reads where the title, the panels and the sign's place are, and prints around them (shader.ts). */

const PANELS = ".hero-title, .hero-bio, .section-title, .pub-entry, .fo-line, [data-wb-panel], .cv-page, .contact-block, .cv-intro, .cv-download, .page > .section-tabs, .page > :not(.fo-line) > .section-tabs";
const TITLE = ".hero-name, .page-banner-title h1";
const FONT = `400 ${TYPE}px "Zen Antique", Georgia, serif`;
const TURN = 6; // seconds that each of two signs of one paper stands
const LEVELS = [1.5, 1.15, 0.85, 0.62]; // how fine the picture is; a slow computer gets a coarser one

let photo: Promise<HTMLImageElement> | undefined;
/** His photo, fetched once, for Home alone. */
export const fetchFace = () => (photo ??= new Promise<HTMLImageElement>((done, lost) => { const i = new Image(); i.onload = () => done(i); i.onerror = (e) => { photo = undefined; lost(e); }; i.src = "/looks/woodblock/portrait.webp"; }));

/** The Spears building, painted for this theme by day and by night (scripts/themes/woodblock/school.py cuts it out of its sky). */
const schools = new Map<string, Promise<HTMLImageElement>>();
export const fetchSchool = (night: boolean) => {
  const name = night ? "night" : "day";
  let p = schools.get(name);
  if (!p) schools.set(name, (p = new Promise<HTMLImageElement>((done, lost) => { const i = new Image(); i.onload = () => done(i); i.onerror = (e) => { schools.delete(name); lost(e); }; i.src = `/looks/woodblock/school-${name}.webp`; })));
  return p;
};

/** Set by a press, so that the lines begin to move where the hand is. */
export const touched = { x: 0, y: 0, at: -1e9 };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Fast at first, a little too far, and back. */
const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(7.4 * x) * (1 - x));

/** The sign that belongs to what the visitor is looking at. */
function wanted(page: Page, h: number): string {
  if (page === "home") return "face";
  if (page === "publications") {
    const open = document.querySelector(".pub-entry.open"), b = open?.getBoundingClientRect();
    return (b && b.bottom > 150 && b.top < h * 0.8 ? open : readNow(document.querySelectorAll(".pub-entry"), h * 0.42))?.id.slice(4) ?? "";
  }
  if (page === "teaching") {
    let best = "teaching";
    document.querySelectorAll<HTMLElement>(".section").forEach((s) => {
      const t = s.querySelector(".section-title")?.textContent?.toLowerCase() ?? "";
      if (s.getBoundingClientRect().top < h * 0.55) best = t.includes("award") ? "awards" : t.includes("comment") ? "comments" : "teaching";
    });
    return best;
  }
  return page;
}

/** The bench on which the page is printed: the canvas and a program for each page. The computer makes a program beside the page, and until it is ready the
    last scene stays. */
function newBench() {
  const el = document.createElement("canvas");
  el.className = "wb-ground";
  const gl = el.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null; // the page is whole without the print: the title keeps its own letters
  const shader = (kind: number, text: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); return s; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const beside = gl.getExtension("KHR_parallel_shader_compile"), made = new Map<number, { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null>; ready: boolean }>();
  const make = (n: number) => {
    let m = made.get(n);
    if (!m) {
      const p = gl.createProgram()!;
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fragment(n)));
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      made.set(n, (m = { p, at: new Map(), ready: false }));
    }
    if (!m.ready && (!beside || gl.getProgramParameter(m.p, beside.COMPLETION_STATUS_KHR))) {
      if (!gl.getProgramParameter(m.p, gl.LINK_STATUS) && !gl.isContextLost()) { console.error(gl.getProgramInfoLog(m.p), ...gl.getAttachedShaders(m.p)!.map((s) => gl.getShaderInfoLog(s))); made.set(n, made.get(0) ?? m); return m; }
      m.ready = true;
      gl.useProgram(m.p);
      ["signA", "signB", "nameA", "nameB", "face", "school", "schoolOld"].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(m!.p, k), i));
    }
    return m;
  };
  return { el, gl, made, make, lose: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}
let early: ReturnType<typeof newBench> = null;
/** Sets the bench up while the look before is still on the screen, so that the theme comes with its print; it waits 0.45 s for that
    at the most, and the rest is made during the change. Who opens the page directly does not wait for it. */
export async function setUp(page: Page) {
  const mine = (early ??= newBench()), t = performance.now(), first = SCENES[page as keyof typeof SCENES] ?? 0;
  if (!mine) return;
  mine.make(first);
  if (document.documentElement.dataset.look === "woodblock") return;
  while (early === mine && !mine.make(first).ready && performance.now() - t < 450) await new Promise((go) => setTimeout(go, 16));
  setTimeout(() => { if (early === mine) { early = null; mine.lose(); } }, 6000); // another look was pressed meanwhile
}

export function Ground({ page }: { page: Page }) {
  const box = useRef<HTMLDivElement>(null), now = useRef(page);
  now.current = page;

  useEffect(() => {
    const html = document.documentElement, bench = early ?? newBench();
    early = null;
    if (!bench) { html.dataset.wbFlat = ""; return () => { delete html.dataset.wbFlat; }; } // his photo itself stands there then (look.css)
    const { el, gl, made, make } = bench;
    box.current!.append(el);
    let stopped = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let using: { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> } | undefined;
    const U = (n: string) => { const at = using!.at; if (!at.has(n)) at.set(n, gl.getUniformLocation(using!.p, n)); return at.get(n)!; };

    const picture = (w: number, h: number, data: Float32Array) => {
      const x = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.FLOAT, data);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return x;
    };
    /* ---------- what is kept: signs, titles, his face ---------- */
    const signs = new Map<string, WebGLTexture>(), names = new Map<string, { x: WebGLTexture; w: number; h: number; base: number }>();
    let face: WebGLTexture | null = null, head: CanvasImageSource | null = null, asked = false;
    const signTexture = (n: string) => {
      let x = signs.get(n);
      if (!x) {
        // the head stands above the sun: its outline belongs to the form
        const also = n === "face" && head ? (c: CanvasRenderingContext2D) => { const s = SIDE / 2.8; c.save(); c.beginPath(); c.rect(0, 0, SIDE, SIDE / 2 + 0.1 * s); c.clip(); c.drawImage(head!, SIDE / 2 - s, SIDE / 2 - s, 2 * s, 2 * s); c.restore(); } : undefined;
        x = picture(SIDE, SIDE, signField(n, also));
        signs.set(n, x);
      }
      return x;
    };
    const nameTexture = (text: string) => {
      let n = names.get(text);
      if (!n) { const f = titleField(text, FONT); n = { x: picture(f.w, f.h, f.data), w: f.w, h: f.h, base: f.base }; names.set(text, n); }
      return n;
    };
    const LATER = 3000; // ms until a picture that did not come is asked for again
    const askFace = (left = 3) => {
      if (asked) return;
      asked = true;
      fetchFace().then((img) => {
        if (stopped) return;
        const c = document.createElement("canvas"), n = 512;
        c.width = c.height = n;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, n, n);
        const px = g.getImageData(0, 0, n, n).data, two = new Uint8Array(n * n * 2);
        for (let i = 0; i < n * n; i++) { const l = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255; two[i * 2] = 255 * clamp((l - 0.04) / 0.86); two[i * 2 + 1] = px[i * 4 + 3]; }
        head = c;
        gl.deleteTexture(signs.get("face") ?? null); // the sun without his head, which stood there until now
        signs.delete("face");
        face = gl.createTexture();
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, face);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, n, n, 0, gl.RG, gl.UNSIGNED_BYTE, two);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }).catch(() => { if (left > 1) setTimeout(() => { asked = false; if (!stopped) askFace(left - 1); }, LATER); });
    };

    const school = { now: null as WebGLTexture | null, old: null as WebGLTexture | null, light: "", asked: "", at: -9, x: 0, y: 0, w: 1, h: 1 };
    const askSchool = (light: string) => {
      if (school.asked === light) return;
      school.asked = light;
      fetchSchool(light === "night").then((img) => {
        if (stopped || school.asked !== light) return;
        const x = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, x);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        if (school.old) gl.deleteTexture(school.old);
        school.old = school.now; school.now = x; school.at = t; school.light = light;
      }).catch(() => { setTimeout(() => { if (school.asked === light) school.asked = school.light; }, LATER); });
    };

    /* ---------- colors ---------- */
    let colors: Record<string, [number, number, number]> = {}, dark = false;
    const readColors = () => {
      const s = getComputedStyle(html);
      const of = (n: string) => { const v = s.getPropertyValue(n).trim() || "#888888"; return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number]; };
      dark = html.classList.contains("dark");
      colors = Object.fromEntries(["paper", "ink", "title", "red", "ochre", "pine", "plum", "sun"].map((n) => [n, of(`--wb-${n}`)]));
    };
    readColors();
    const watch = new MutationObserver(readColors);
    watch.observe(html, { attributes: true, attributeFilter: ["class", "data-look"] });

    /* ---------- what changes ---------- */
    const sign = { from: "", to: "", at: -9 }, title = { from: "", to: "", at: -9, x: 0, y: 0, size: 0, fx: 0, fy: 0, fsize: 0 };
    const place = { x: 0, y: 0, r: 0 };
    let busy = 0;
    let waves: { x: number; y: number; at: number; much: number }[] = [], t = 0, before = 0, raf = 0, level = 0, seen = 0, slow = 0, born = -1, coming = "", comingAt = 0, since = 0, stage = "", lastTouch = -1e9, faceOn = 0, idle = 0;
    const scene = { from: SCENES[now.current as keyof typeof SCENES] ?? 0, to: SCENES[now.current as keyof typeof SCENES] ?? 0, at: -9 };

    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw);
      const first = SCENES[now.current as keyof typeof SCENES] ?? 0;
      if (born < 0) { if (!make(first).ready) return; scene.from = scene.to = first; }
      const w = innerWidth, h = innerHeight;
      if (gl.isContextLost()) { cancelAnimationFrame(raf); delete html.dataset.wbLive; html.dataset.wbFlat = ""; return; } // the paper, the written title and his photo come back
      if (!w || !h) return;
      const gap = ms - before, dt = before ? Math.min(0.05, gap / 1000) : 0;
      before = ms;
      if (gap < 250 && ++seen) { if (gap > 20.5) slow++; if (seen === 45) { if (slow > 26 && level < LEVELS.length - 1) level++; seen = slow = 0; } }
      const speed = calm.matches ? 0.4 : 1;
      t += dt * speed;
      if (born < 0) born = t;
      const dpr = Math.min(devicePixelRatio || 1, LEVELS[level]), W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H; gl.viewport(0, 0, W, H); }
      const here = now.current;

      /* the scene behind the page: it goes with the title */
      const behind = SCENES[here as keyof typeof SCENES] ?? 0;
      if (behind !== scene.to && make(behind).ready) { scene.from = scene.to; scene.to = behind; scene.at = t; }
      if ((hurry || (t - born > 2.5 && ms - busy > 1100)) && (idle += dt) > (hurry ? 0.1 : 0.7)) { idle = 0; const n = [0, 1, 2, 3, 4].find((k) => !made.get(k)?.ready); if (n !== undefined) make(n); }   // the others, one after another, while the visitor reads

      /* the title: the letters of the last page turn into those of this one */
      const h1 = document.querySelector<HTMLElement>(TITLE);
      if (h1) {
        const text = h1.textContent ?? "", b = h1.getBoundingClientRect(), size = parseFloat(getComputedStyle(h1).fontSize);
        const n = nameTexture(text), fit = parseFloat(h1.style.getPropertyValue("--wb-fit")) || 1, room = Math.min(1, (w - 2 * b.left) / ((n.w - 2 * PAD) * size / fit / TYPE));
        if (Math.abs(room - fit) > 0.004) h1.style.setProperty("--wb-fit", room.toFixed(3)); // a longer title, as the browser's translator writes it, stays in the window
        const base = b.top + b.height / 2 + ((n.base - PAD) - (n.h - n.base - PAD)) / 2 * (size / TYPE);
        if (text !== title.to) {
          title.from = title.to || text; title.to = text;
          title.fx = title.x; title.fy = title.y; title.fsize = title.size;
          title.at = title.from === text ? -9 : t;
          if (title.at > 0) waves.push({ x: b.left + b.width / 3, y: base, at: t, much: 0.8 });
        }
        title.x = b.left; title.y = base; title.size = size;
      }
      const tk = spring((t - title.at) / 0.95), old = nameTexture(title.from || title.to), fresh = nameTexture(title.to), go = clamp(tk);
      const mix = (a: number, b: number) => a + (b - a) * go;

      /* the sign: it changes when the visitor has looked at something else for a moment */
      const id = wanted(here, h);
      if (id !== coming) { coming = id; comingAt = ms; }
      if (id && id !== stage && (ms - comingAt > 110 || !stage)) {
        stage = id; since = t;
        if (here === "publications") html.dataset.stage = id; else delete html.dataset.stage;
      }
      if (here !== "publications" && html.dataset.stage) delete html.dataset.stage;
      const turns = turnsOf(stage), show = stage ? turns[Math.floor((t - since) / TURN) % turns.length] : "";
      if (show && show !== sign.to && t - sign.at > 0.35) {
        sign.from = sign.to || show; sign.to = show; sign.at = sign.from === show ? -9 : t;
        if (sign.at > 0) waves.push({ x: place.x, y: place.y, at: t, much: 1 });
      }
      if (here === "home") askFace();
      if (here === "contact") {
        askSchool(dark ? "night" : "day");
        const b = document.querySelector<HTMLElement>("[data-wb-school]")?.getBoundingClientRect();
        if (b?.width) { school.x = b.left; school.y = b.top; school.w = b.width; school.h = b.height; }
      }
      const age = (t - sign.at) / 1.05, k = age >= 1 ? 1 : spring(ramp(age, 0.06, 1) * 0.55 + clamp((age - 0.06) / 0.94) * 0.45);
      const spot = document.querySelector<HTMLElement>("[data-wb-sign]")?.getBoundingClientRect();
      if (spot?.width) { const r = spot.width / 2, ease = place.r ? 1 - Math.exp(-dt * 11) : 1; place.x += (spot.left + r - place.x) * ease; place.y = Math.abs(spot.top + r - place.y) > h * 0.7 || !place.r ? spot.top + r : place.y + (spot.top + r - place.y) * (here === "home" ? 1 : ease); place.r += (r - place.r) * ease; }
      const wantsFace = sign.to === "face" && face ? ramp(age, 0.5, 1) : sign.from === "face" ? 1 - ramp(age, 0, 0.3) : 0;
      faceOn = age > 1 && sign.to === "face" && face ? Math.min(1, faceOn + dt * 2.4) : wantsFace;

      /* the panels; the list of courses has no box of its own, so its section becomes one */
      if (here === "teaching") document.querySelectorAll(".course-list").forEach((l) => l.closest(".section:not([data-wb-panel])")?.setAttribute("data-wb-panel", ""));
      const boxes: number[] = [];
      document.querySelectorAll<HTMLElement>(PANELS).forEach((p) => {
        if (boxes.length >= BOXES * 4) return;
        const b = p.getBoundingClientRect();
        if (b.bottom > -260 && b.top < h + 260 && b.height > 4 && b.width > 4) boxes.push(b.left, b.top, b.right, b.bottom);
      });
      const count = boxes.length / 4;
      while (boxes.length < BOXES * 4) boxes.push(0);

      if (touched.at > lastTouch) { lastTouch = touched.at; waves.push({ x: touched.x, y: touched.y, at: t, much: 0.55 }); }
      waves = waves.filter((v) => t - v.at < 1.7).slice(-3);
      const ripple = [0, 1, 2].flatMap((i) => { const v = waves[i]; return v ? [v.x, v.y, t - v.at, v.much * Math.exp(-(t - v.at) * 1.9)] : [0, 0, 0, 0]; });

      const bind = (i: number, x: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
      const a = signTexture(sign.from || "face"), b = signTexture(sign.to || "face");
      bind(0, a); bind(1, b); bind(2, old.x); bind(3, fresh.x);
      if (face) bind(4, face);
      if (school.now) bind(5, school.now);
      if (school.old) bind(6, school.old);
      const go2 = ramp(t - scene.at, 0, 1.25);
      for (const n of go2 < 1 && scene.from !== scene.to ? [scene.from, scene.to] : [scene.to]) {
      using = made.get(n)!;
      gl.useProgram(using.p);
      gl.uniform2f(U("res"), W, H); gl.uniform1f(U("dpr"), W / w); gl.uniform1f(U("t"), t); gl.uniform1f(U("scroll"), scrollY);
      const stamp = 1 - 0.05 * Math.sin(Math.PI * clamp((age - 0.62) / 0.38)) * (age < 1 ? 1 : 0);
      gl.uniform4f(U("sign"), place.x, place.y, Math.max(1, place.r * stamp), k);
      const lean = Math.sin(t * 0.55) * 0.035;
      gl.uniform2f(U("turn"), -0.5 * ramp(age, 0, 1) - lean, 0.5 * (1 - clamp(k)) - (sign.to === "face" ? 0 : lean));
      gl.uniform2f(U("shut"), sign.from === sign.to ? 0.5 : ramp(age, 0, 0.3) * 0.5, sign.from === sign.to ? 0 : (1 - ramp(age, 0.55, 1)) * 0.5);
      gl.uniform4f(U("name"), mix(title.fx, title.x), mix(title.fy, title.y), Math.max(1, mix(title.fsize || title.size, title.size)), tk);
      gl.uniform4f(U("nameBox"), old.w, old.h, fresh.w, fresh.h);
      gl.uniform2f(U("nameBase"), old.base, fresh.base);
      gl.uniform4fv(U("box"), boxes); gl.uniform1i(U("boxes"), count);
      gl.uniform4fv(U("wave"), ripple);
      gl.uniform3fv(U("ground"), colors.paper); gl.uniform3fv(U("ink"), colors.ink); gl.uniform3fv(U("title"), colors.title);
      gl.uniform3fv(U("colorA"), colors[signOf(sign.from || "face").ink]); gl.uniform3fv(U("colorB"), colors[signOf(sign.to || "face").ink]);
      for (const c of ["red", "ochre", "pine", "plum"]) gl.uniform3fv(U(c), colors[c]);
      gl.uniform1f(U("pass"), n === scene.to && go2 < 1 ? go2 : 2); gl.uniform1f(U("grown"), spring((t - Math.max(scene.at, born) - 0.35) / 1.5));
      if (n === SCENES.contact) {
        const came = Math.max(scene.to === n ? scene.at : -9, born) + 0.35;
        gl.uniform4f(U("schoolAt"), school.x, school.y, school.w, school.h);
        gl.uniform2f(U("plates"), school.now ? clamp((t - Math.max(came, school.at)) / 1.7) : 0, school.old && school.at > came ? 1 : 0);
      }
      gl.uniform1f(U("faceOn"), faceOn); gl.uniform1f(U("night"), dark ? 1 : 0); gl.uniform1f(U("print"), clamp((t - born) / 1.5));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!html.dataset.wbLive) html.dataset.wbLive = ""; // from now on the canvas prints the title
    };
    document.fonts.load(FONT, "Publications").catch(() => []).then(() => { if (!stopped) raf = requestAnimationFrame(draw); });

    const press = (e: PointerEvent) => { touched.x = e.clientX; touched.y = e.clientY; touched.at = performance.now(); };
    addEventListener("pointerdown", press, { passive: true });
    const light = dayAndNight((night) => (document.querySelector("[data-wb-school]") ? fetchSchool(night) : Promise.resolve()));
    /* the landscape of the next page is begun when the hand comes near its word in the menu */
    let hurry = false;
    const near = (e: Event) => {
      if ((e.target as Element | null)?.closest?.(".nav-hamburger")) hurry = true; // a finger has no way to come near: the open menu is the sign
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("nav a[href]");
      if (link && link.origin === location.origin && born >= 0) make(SCENES[pageOf(link.pathname) as keyof typeof SCENES] ?? 0);
    };
    const NEAR = ["pointerover", "pointerdown", "focusin"];
    NEAR.forEach((e) => document.addEventListener(e, near, { passive: true }));
    const busyNow = () => { busy = performance.now(); }, STIRS = ["pointerdown", "wheel", "scroll", "keydown", "touchmove"]; // nothing is made beside the page while somebody scrolls or presses
    STIRS.forEach((e) => addEventListener(e, busyNow, { passive: true }));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("pointerdown", press);
      light();
      STIRS.forEach((e) => removeEventListener(e, busyNow));
      NEAR.forEach((e) => document.removeEventListener(e, near));
      delete html.dataset.wbLive;
      delete html.dataset.wbFlat;
      delete html.dataset.stage;
      el.remove();
      bench.lose();
    };
  }, []);

  return <div ref={box} />;
}
