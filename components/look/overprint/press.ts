/* The press. Every stroke keeps its own tube for as long as its letter is there; a new letter takes tubes from the letters that go, so the words of one page
   bend into the words of the next one. The strokes of one letter are printed as one form; where two letters lie on each other, a new color is printed. */
import { A, B, CA, CB, NUMBERS, POINTS, SEEN, SX, SY, chance, clamp, type Ink, type Tube } from "./letters";

export type Rgb = [number, number, number];
const HEX: Record<"day" | "night", Record<Ink, string>> = {
  day: { R: "#e83620", O: "#ff8610", G: "#3f9f20", B: "#1264e2", P: "#ff7ada", V: "#602cbe", D: "#12703e", Y: "#ffd014" },
  night: { R: "#f03628", O: "#fa7a06", G: "#36a42c", B: "#1864e8", P: "#ec4cbe", V: "#7036d8", D: "#0a7a4c", Y: "#e6b40e" },
};
const numbers = (set: Record<Ink, string>) => Object.fromEntries(Object.entries(set).map(([k, hex]) => [k, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))])) as Record<Ink, Rgb>;
export const INK = { day: numbers(HEX.day), night: numbers(HEX.night) };

type Live = { v: Float32Array; s: Float32Array; to: number[]; rgb: Rgb; ink: Ink; set: string; id: number; lead: number; wait: number; gone: number; z: number; page: boolean; strip: boolean; met?: boolean };
export type Push = { x: number; y: number; at: number };
const STIFF = 128, CALM = 13.6; // a tube is on its place after about 0.4 s, goes a little too far and comes back

export function makePress() {
  const live = new Map<string, Live>();
  let spare: Live[] = [], made = 0, inks = INK.day;
  const middle = (v: ArrayLike<number>) => [v[POINTS - 1], v[POINTS]] as const; // the seventh of the 13 points

  /** Tells every tube where it belongs now. `far` is how far a tube may travel to become a stroke of another letter. */
  function place(list: Tube[], w: number, h: number, time: number, far: number) {
    const want = new Set<string>();
    for (const o of list) want.add(o.key);
    for (const [k, t] of live) if (!want.has(k)) { live.delete(k); t.gone = 0; spare.push(t); }
    let nth = 0;
    list.forEach((o, z) => {
      let t = live.get(o.key);
      if (!t) {
        const n = nth++, [x, y] = middle(o.v);
        let best = -1, near = far;
        if (!o.from) spare.forEach((q, i) => { const [a, b] = middle(q.v), d = Math.hypot(a - x, b - y) + (q.ink === o.ink ? 0 : 260) + (q.v[SEEN] < 0.35 ? 900 : 0); if (d < near) { near = d; best = i; } });
        if (best >= 0) { [t] = spare.splice(best, 1); t.wait = 0.05 * chance(n, 3) + 0.06 * clamp(x / w); }
        else {
          const v = Float32Array.from(o.from ?? o.v), id = Math.floor(chance(made++, 7) * 997);
          let wait = 0;
          if (!o.from) {
            if (time < 0.4) { const left = chance(n, 9) > 0.5 ? -1 : 1; for (let i = 0; i < SX; i += 2) { v[i] += left * w * 0.9; v[i + 1] += (chance(n, 5) - 0.5) * h * 0.4; } wait = (0.022 * n) % 0.32; }
            else { v[SX] *= 0.2; v[SY] *= 0.2; v[SEEN] = 0; }
          }
          t = { v, s: new Float32Array(NUMBERS), to: o.v, rgb: [...inks[o.ink]], ink: o.ink, set: o.set, id, lead: 0.8 + 0.4 * chance(id, 4), wait, gone: 0, z, page: false, strip: false };
        }
        live.set(o.key, t);
      }
      t.to = o.v; t.ink = o.ink; t.set = o.set; t.z = z; t.page = !!o.page; t.strip = !!o.strip;
    });
  }

  /** What stands on the page goes with the page, without any delay. */
  const scrolled = (by: number) => { for (const t of live.values()) if (t.page) for (let i = 1; i < SX; i += 2) t.v[i] += by; };

  function step(dt: number, night: boolean) {
    inks = INK[night ? "night" : "day"];
    const q = 1 - Math.exp(-dt * 34); // quick, because between two inks lies gray
    spare = spare.filter((t) => (t.gone += dt) < 0.4);
    const one = (t: Live, leaves: boolean) => {
      if ((t.wait -= dt) > 0) return;
      for (let i = 0; i < NUMBERS; i++) {
        const goal = leaves && i >= SX && (i < A || i === SEEN) ? 0 : t.to[i], pull = i < SX ? STIFF * (t.lead + (1.8 - 2 * t.lead) * ((i >> 1) / (POINTS - 1)) + 0.1) : STIFF, hold = i === SEEN ? 22 : CALM;
        t.s[i] += ((goal - t.v[i]) * pull - t.s[i] * hold) * dt;
        t.v[i] += t.s[i] * dt;
      }
      for (let i = 0; i < 3; i++) t.rgb[i] += (inks[t.ink][i] - t.rgb[i]) * q;
    };
    for (const t of live.values()) one(t, false);
    for (const t of spare) one(t, true);
  }

  const L = new Float32Array(400), Q = new Float32Array(400), pts = new Float32Array(SX);
  /* The line through the 13 points whose bend changes evenly: with a broad pen every sudden change of the bend would be seen as a corner. bx and by are the
     bends at the points, from one small system of equations that is the same for every tube. */
  const LAST = POINTS - 1, bx = new Float32Array(POINTS), by = new Float32Array(POINTS), share = new Float32Array(POINTS);
  for (let i = 1; i < LAST; i++) share[i] = 1 / ((i === 1 || i === LAST - 1 ? 5 : 4) - (i > 1 ? share[i - 1] : 0));
  function bends(p: Float32Array) {
    for (const [out, o] of [[bx, 0], [by, 1]] as const) {
      for (let i = 1; i < LAST; i++) out[i] = (6 * (p[i * 2 - 2 + o] - 2 * p[i * 2 + o] + p[i * 2 + 2 + o]) - (i > 1 ? out[i - 1] : 0)) * share[i];
      for (let i = LAST - 2; i > 0; i--) out[i] -= share[i] * out[i + 1];
      out[0] = out[1]; out[LAST] = out[LAST - 1];
    }
  }
  /** The same for a line that ends where it begins: here the last point has the first one as its neighbor. */
  function ring(p: Float32Array) {
    for (const [out, o] of [[bx, 0], [by, 1]] as const) {
      out.fill(0);
      for (let turn = 0; turn < 9; turn++) for (let i = 0; i < LAST; i++) { const a = (i + LAST - 1) % LAST, b = (i + 1) % LAST; out[i] = (6 * (p[a * 2 + o] - 2 * p[i * 2 + o] + p[b * 2 + o]) - out[a] - out[b]) / 4; }
      out[LAST] = out[0];
    }
  }
  const turned = new Float32Array(SX);
  /** The two ends of a round letter follow the hand each at its own pace. This brings them together, and the way they were apart is spread over all points.
      Then the line begins where it is straightest: at a side of a high letter, at the foot of a low one. */
  function close(p: Float32Array, reach: number): boolean {
    const last = SX - 2, dx = p[last] - p[0], dy = p[last + 1] - p[1];
    if (Math.hypot(dx, dy) > reach) return false;
    for (let i = 0; i < SX; i += 2) { const k = i / last - 0.5; p[i] -= dx * k; p[i + 1] -= dy * k; }
    const q = LAST / 4, high = Math.abs(p[q * 2 + 1] - p[q * 6 + 1]), wide = Math.abs(p[0] - p[q * 4]);
    if (wide > high) { for (let i = 0; i <= LAST; i++) { const j = ((i + q) % LAST) * 2; turned[i * 2] = p[j]; turned[i * 2 + 1] = p[j + 1]; } p.set(turned); }
    return true;
  }
  const backL = new Uint8Array(200), backQ = new Uint8Array(200);
  /** Where a bend is tighter than the pen, the inner edge `E` runs backward for a while and makes a loop. The loop is cut off where the edge crosses itself. */
  function unloop(E: Float32Array, back: Uint8Array, n: number) {
    for (let s = 1; s <= n; s++) {
      if (!back[s]) continue;
      let e = s;
      while (e < n && back[e + 1]) e++;
      let from = s - 1, to = e, x = E[from * 2], y = E[from * 2 + 1];
      search: for (let a = s - 1; a > 0 && a > s - 26; a--) for (let b = e; b < n && b < e + 26; b++) {
        const p = a * 2 - 2, q = b * 2, ax = E[p + 2] - E[p], ay = E[p + 3] - E[p + 1], bx = E[q + 2] - E[q], by = E[q + 3] - E[q + 1], cross = ax * by - ay * bx, cx = E[q] - E[p], cy = E[q + 1] - E[p + 1], t = (cx * by - cy * bx) / cross, u = (cx * ay - cy * ax) / cross;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { from = a; to = b; x = E[p] + ax * t; y = E[p + 1] + ay * t; break search; }
      }
      for (let i = from; i <= to; i++) { E[i * 2] = x; E[i * 2 + 1] = y; }
      s = Math.max(e, to);
    }
  }
  /** The outline of one tube, added to the open path. */
  function outline(g: CanvasRenderingContext2D, v: Float32Array, from: Float32Array, ca: number, cb: number, closed: boolean) {
    const last = SX - 2, x0 = from[0], y0 = from[1], x9 = from[last], y9 = from[last + 1];
    let off = 0, long = 0;
    for (let i = 2; i < SX; i += 2) { const k = i / last; off = Math.max(off, Math.abs(from[i] - (x0 + (x9 - x0) * k)) + Math.abs(from[i + 1] - (y0 + (y9 - y0) * k))); long += Math.hypot(from[i] - from[i - 2], from[i + 1] - from[i - 1]); }
    const straight = off < 0.8, each = straight ? 1 : clamp(Math.ceil((long + 3 * Math.max(v[SX], v[SY])) / 110), 3, 14), n = straight ? 1 : (POINTS - 1) * each;
    // the pen is an ellipse, as broad as a standing stroke and as high as a lying one; on a straight line it is cut off square
    const round = straight ? 0 : clamp((off - 0.8) / (long * 0.1)), wide = v[SX] / 2, flat = v[SY] / 2;
    if (!straight) (closed ? ring : bends)(from);
    for (let i = 0; i <= n; i++) {
      let x: number, y: number, dx: number, dy: number;
      if (straight) { x = i ? x9 : x0; y = i ? y9 : y0; dx = x9 - x0; dy = y9 - y0; }
      else {
        const seg = Math.min(LAST - 1, Math.floor(i / each)), q = i / each - seg, p = 1 - q, c = seg * 2, p3 = (p * p * p - p) / 6, q3 = (q * q * q - q) / 6, dp = (3 * p * p - 1) / 6, dq = (3 * q * q - 1) / 6;
        x = p * from[c] + q * from[c + 2] + p3 * bx[seg] + q3 * bx[seg + 1]; y = p * from[c + 1] + q * from[c + 3] + p3 * by[seg] + q3 * by[seg + 1];
        dx = from[c + 2] - from[c] - dp * bx[seg] + dq * bx[seg + 1]; dy = from[c + 3] - from[c + 1] - dp * by[seg] + dq * by[seg + 1];
      }
      const l = Math.hypot(dx, dy);
      if (l < 1e-4) { dx = 1; dy = 0; } else { dx /= l; dy /= l; }
      const all = v[A] + (v[B] - v[A]) * (i / n), r = Math.max(0.01, Math.hypot(wide * dy, flat * dx)), ox = all * dy * (r + (wide * wide / r - r) * round), oy = all * dx * (r + (flat * flat / r - r) * round);
      const c = i * 2;
      L[c] = x - ox; L[c + 1] = y + oy; Q[c] = x + ox; Q[c + 1] = y - oy;
      if (i && !straight) { backL[i] = (L[c] - L[c - 2]) * dx + (L[c + 1] - L[c - 1]) * dy < 0 ? 1 : 0; backQ[i] = (Q[c] - Q[c - 2]) * dx + (Q[c + 1] - Q[c - 1]) * dy < 0 ? 1 : 0; }
    }
    if (!straight) { unloop(L, backL, n); unloop(Q, backQ, n); }
    if (closed) {
      g.moveTo(L[0], L[1]);
      for (let i = 1; i < n; i++) g.lineTo(L[i * 2], L[i * 2 + 1]);
      g.closePath();
      g.moveTo(Q[n * 2], Q[n * 2 + 1]);
      for (let i = n - 1; i > 0; i--) g.lineTo(Q[i * 2], Q[i * 2 + 1]);
      g.closePath();
      return;
    }
    const deep = (c: number, r: number) => Math.min(Math.abs(c) * r, c < 0 ? long * 0.24 : 1e6);
    const cap = (i: number, c: number, from: number, to: number) => { const j = i * 2, ax = Q[j] - L[j], ay = Q[j + 1] - L[j + 1], r = Math.hypot(ax, ay) / 2; g.ellipse((L[j] + Q[j]) / 2, (L[j + 1] + Q[j + 1]) / 2, deep(c, r), r, Math.atan2(ay, ax) + Math.PI / 2, from, to, c > 0); };
    g.moveTo(L[0], L[1]);
    for (let i = 1; i <= n; i++) g.lineTo(L[i * 2], L[i * 2 + 1]);
    if (Math.abs(cb) < 0.02) g.lineTo(Q[n * 2], Q[n * 2 + 1]); else cap(n, cb, Math.PI / 2, -Math.PI / 2);
    for (let i = n - 1; i >= 0; i--) g.lineTo(Q[i * 2], Q[i * 2 + 1]);
    if (Math.abs(ca) >= 0.02) cap(0, ca, -Math.PI / 2, Math.PI / 2);
    g.closePath();
  }

  /** Prints everything. `strip` is the band under the phone's bar: what belongs into it is cut at its edges. */
  function print(g: CanvasRenderingContext2D, time: number, night: boolean, push: Push, h: number, strip: { top: number; bottom: number } | null) {
    const groups = new Map<string, Live[]>(), age = (time - push.at) / 0.8, away = age > 0 && age < 1 ? Math.sin(age * Math.PI) * (1 - age) * 150 : 0;
    const add = (k: string, t: Live) => { if (t.v[SEEN] < 0.02 || t.v[SX] < 0.5) return; const list = groups.get(k); if (list) list.push(t); else groups.set(k, [t]); };
    for (const t of spare) add(`-${t.id}`, t);
    for (const t of [...live.values()].sort((p, q) => p.z - q.z)) add(t.set, t);
    g.globalCompositeOperation = night ? "screen" : "multiply";
    for (const band of [false, true]) {
      if (band) { if (!strip) return done(); g.save(); g.beginPath(); g.rect(0, strip.top, 1e4, strip.bottom - strip.top); g.clip(); }
      for (const list of groups.values()) {
        if (list[0].strip !== band) continue;
        let r = 0, gg = 0, b = 0, seen = 0;
        for (const t of list) { r += t.rgb[0]; gg += t.rgb[1]; b += t.rgb[2]; seen = Math.max(seen, t.v[SEEN]); }
        g.globalAlpha = clamp(seen);
        g.fillStyle = `rgb(${Math.round(r / list.length)},${Math.round(gg / list.length)},${Math.round(b / list.length)})`;
        g.beginPath();
        for (const t of list) {
          const v = t.v, last = SX - 2;
          pts.set(v.subarray(0, SX));
          if (away > 0.2) { const [mx, my] = middle(v), dx = mx - push.x, dy = my - push.y, d = Math.hypot(dx, dy) || 1, m = (away * Math.exp(-d / (h * 0.45))) / d; for (let i = 0; i < SX; i += 2) { pts[i] += dx * m; pts[i + 1] += dy * m; } }
          // a tube that rolls shows more of its one end and less of the other
          let dx = v[last] - v[0], dy = v[last + 1] - v[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          const tip = Math.sin(time * 0.8 + t.id) * 0.12 + clamp(((t.s[0] + t.s[last]) * dx + (t.s[1] + t.s[last + 1]) * dy) * 0.0005, -0.6, 0.6);
          const end = (c: number, by: number) => (Math.abs(c) > 0.95 || Math.abs(c) < 0.05 ? c : clamp(c + by, -0.72, 0.9));
          // ends that have met once stay together as long as the letter is a round one
          const round = Math.abs(t.to[0] - t.to[last]) + Math.abs(t.to[1] - t.to[last + 1]) < 0.5;
          t.met = round && close(pts, t.met ? 1e9 : Math.min(v[SX], v[SY]) * 0.5);
          outline(g, v, pts, end(v[CA], tip), end(v[CB], -tip), t.met);
        }
        g.fill();
      }
      if (band) g.restore();
    }
    done();
    function done() { g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
  }

  return { place, scrolled, step, print, count: () => live.size };
}
