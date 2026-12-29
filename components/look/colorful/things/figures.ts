// @ts-nocheck
/* MADE by scripts/themes/colorful/figures.mjs from the kit's drawings with moving parts. Change that script, not this file.
   move(el, pose) is pure: the same pose always gives the same picture. */
export const { MOVING, KIT } = (() => {

  const C = {
    ink: "#222325", inkS: "#404146",
    white: "#ffffff", whiteS: "#dcd6ce",
    cream: "#f5efe8", creamS: "#e0d4c6",
    grey: "#d9d4cc", greyS: "#b4ab9f",
    steel: "#cfd8e3", steelS: "#a7b4c4",
    coral: "#ff7f63", coralS: "#d9604a",
    blue: "#5b9bff", blueS: "#3d77dd",
    yellow: "#ffc93c", yellowS: "#e3a426",
    green: "#4ce3a0", greenS: "#2db57b",
    pink: "#ffb3ec", pinkS: "#e48ad0",
    violet: "#a996ff", violetS: "#7f69e6",
  };
  const DEPTH = [24, -15]; // the thickness: back and to the right, a little up
  const RAD = Math.PI / 180;
  const n1 = (v) => Math.round(v * 10) / 10;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const span = (v, a, b) => clamp((v - a) / (b - a), 0, 1); // 0 before a, 1 after b
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const blend = (a, b, t) => { const x = hex(a), y = hex(b); t = clamp(t, 0, 1);
    return "#" + x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, "0")).join(""); };
  function arc(cx, cy, rx, ry, a0, a1, n) {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * RAD; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return out;
  }
  const circle = (cx, cy, r, n = 72) => arc(cx, cy, r, r, 0, 360, n).slice(0, -1);
  const oval = (cx, cy, rx, ry, n = 72) => arc(cx, cy, rx, ry, 0, 360, n).slice(0, -1);
  function rrect(x, y, w, h, r, n = 10) {
    const m = Math.min(w, h) / 2;
    const [a, b, c, e] = (Array.isArray(r) ? r : [r, r, r, r]).map((v) => Math.max(0.01, Math.min(v, m)));
    return [
      ...arc(x + a, y + a, a, a, 180, 270, n), ...arc(x + w - b, y + b, b, b, 270, 360, n),
      ...arc(x + w - c, y + h - c, c, c, 0, 90, n), ...arc(x + e, y + h - e, e, e, 90, 180, n),
    ];
  }
  function soft(v, r, n = 10) {
    const out = [], L = v.length;
    for (let i = 0; i < L; i++) {
      const P = v[(i - 1 + L) % L], V = v[i], N = v[(i + 1) % L];
      const want = Array.isArray(r) ? r[i] : r;
      const la = Math.hypot(P[0] - V[0], P[1] - V[1]), lb = Math.hypot(N[0] - V[0], N[1] - V[1]);
      const k = Math.min(want, la * 0.5, lb * 0.5);
      if (!(k > 0.01)) { out.push(V); continue; }
      const A = [V[0] + (P[0] - V[0]) * k / la, V[1] + (P[1] - V[1]) * k / la];
      const B = [V[0] + (N[0] - V[0]) * k / lb, V[1] + (N[1] - V[1]) * k / lb];
      for (let j = 0; j <= n; j++) {
        const t = j / n, u = 1 - t;
        out.push([u * u * A[0] + 2 * u * t * V[0] + t * t * B[0], u * u * A[1] + 2 * u * t * V[1] + t * t * B[1]]);
      }
    }
    return out;
  }
  const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  function turn(pts, deg, cx, cy) {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
    return pts.map(([x, y]) => { const X = x - cx, Y = y - cy; return [cx + X * c - Y * s, cy + X * s + Y * c]; });
  }
  const stretch = (pts, sx, sy, cx, cy) => pts.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
  const rot = (x, y, deg, cx, cy) => turn([[x, y]], deg, cx, cy)[0];
  const ring = (pts) => "M" + pts.map(([x, y]) => n1(x) + " " + n1(y)).join("L") + "Z";
  function area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  const pos = (pts) => (area(pts) < 0 ? pts.slice().reverse() : pts);
  function isConvex(pts) {
    let sign = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], c = pts[(i + 2) % pts.length];
      const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(z) < 1e-6) continue;
      if (sign === 0) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
    }
    return true;
  }
  function hull(points) {
    const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function inset(pts, d) { let x = 0, y = 0; for (const q of pts) { x += q[0]; y += q[1]; } x /= pts.length; y /= pts.length;
    return pts.map(([px, py]) => { const L = Math.hypot(px - x, py - y) || 1; return [px - (px - x) * d / L, py - (py - y) * d / L]; }); }
  function sweep(pts, dx, dy) {
    const back = shift(pts, dx, dy);
    pts = inset(pts, 1.2); // the front edge of the side hides under the face, so no dark hairline shows
    if (isConvex(pts)) return ring(hull(pts.concat(back)));
    let s = ring(pos(back));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      s += ring(pos([a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]));
    }
    return s;
  }
  const fillOf = (c) => C[c] || c;
  const path = (pts, color, more = "") => `<path d="${ring(pts)}" fill="${fillOf(color)}"${more}/>`;
  const side = (pts, color, D = DEPTH) => `<path d="${sweep(pts, D[0], D[1])}" fill="${fillOf(color)}"/>`;
  const solid = (pts, color, D = DEPTH) => side(pts, C[color + "S"] || color, D) + path(pts, color);
  const line = (pts, color, w) => `<path d="M${pts.map(([x, y]) => n1(x) + " " + n1(y)).join("L")}" fill="none" stroke="${fillOf(color)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const wrap = (s, tx, ty, inner) => `<g transform="translate(${n1(tx)} ${n1(ty)}) scale(${s})">${inner}</g>`;
  const play = (cx, cy, r, color) => path(soft([[cx - r * 0.42, cy - r * 0.62], [cx + r * 0.62, cy], [cx - r * 0.42, cy + r * 0.62]], r * 0.2), color);
  const check = (pts, color, w) => line(pts, color, w);
  const OBJ = {};
  function attrs(it) {
    let s = "";
    if (it.t) s += ` transform="${it.t}"`;
    if (it.o != null) s += ` opacity="${n1(clamp(it.o, 0, 1) * 100) / 100}"`;
    return s;
  }
  function render(items) {
    return items.map((it) => (typeof it === "string" ? it : `<g data-part="${it.part}"${attrs(it)}>${it.html || ""}</g>`)).join("");
  }
  function setAttr(el, k, v) { if (v == null || v === "") { if (el.hasAttribute(k)) el.removeAttribute(k); } else if (el.getAttribute(k) !== String(v)) el.setAttribute(k, v); }
  function def(name, o) {
    const rest = {}; for (const k of o.keys) rest[k[0]] = k[3];
    const norm = (p) => {
      const q = Object.assign({}, rest);
      if (typeof p === "number") q[o.keys[0][0]] = p;
      else if (p && typeof p === "object") {
        for (const k in p) if (typeof p[k] === "number" && isFinite(p[k])) q[k] = p[k];
        if (o.accept) o.accept(p, q);
      }
      if (o.list && p && Array.isArray(p[o.list])) p[o.list].forEach((v, i) => { const k = o.keys[i]; if (k && typeof v === "number" && isFinite(v)) q[k[0]] = v; });
      return q;
    };
    const items = (p) => { const list = o.scene(norm(p)); return o.frame ? frameOf(o.frame, list) : list; };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" data-moving="${name}">${render(items(rest))}</svg>`;
    function move(el, p) {
      for (const it of items(p)) {
        if (typeof it === "string") continue;
        const g = el.querySelector(`[data-part="${it.part}"]`);
        if (!g) continue;
        setAttr(g, "transform", it.t);
        setAttr(g, "opacity", it.o == null ? null : n1(clamp(it.o, 0, 1) * 100) / 100);
        if (it.html != null && g.__moving !== it.html) { g.innerHTML = it.html; g.__moving = it.html; }
      }
    }
    OBJ[name] = { size: 1024, svg, move, needs: o.needs, keys: o.keys.map((k) => ({ name: k[0], from: k[1], to: k[2], rest: k[3], how: k[4] || "spring" })), tile: o.tile, story: o.story, list: o.list };
  }
  function frameOf(f, list) {
    const [s, tx, ty] = f, pre = `translate(${tx} ${ty}) scale(${s})`;
    return list.map((it) => {
      if (typeof it === "string") return `<g transform="${pre}">${it}</g>`;
      return Object.assign({}, it, { t: pre + (it.t ? " " + it.t : "") });
    });
  }

  const ROBOT_BANDS = ["blue", "coral", "yellow", "green", "pink", "violet", "ink", "cream", "white"];
  const ROBOT_HOLD = { none: 0, pencil: 1, phone: 2, sheet: 3 };
  const quad = (a, b, c, n = 16) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
    }
    return out;
  };
  const bandIndex = (v) => {
    if (typeof v === "number" && isFinite(v)) return clamp(Math.round(v), 0, ROBOT_BANDS.length - 1);
    if (typeof v === "string") {
      const k = v.trim().toLowerCase();
      const i = ROBOT_BANDS.indexOf(k);
      if (i >= 0) return i;
      for (let j = 0; j < ROBOT_BANDS.length; j++) if (C[ROBOT_BANDS[j]].toLowerCase() === k) return j;
    }
    return 0;
  };
  const holdValue = (v) => {
    if (typeof v === "number" && isFinite(v)) return clamp(v, 0, 3);
    if (typeof v === "string") return ROBOT_HOLD[v.trim().toLowerCase()] || 0;
    return 0;
  };
  def("robot", {
    needs: "tilt -1..1; nod -1..1; lookX/lookY -1..1; blink 0..1; smile 0..1; doubt 0..1; point 0..1; write 0..1; speak 0..1; walk 0..1 (stride); hold 0..3 (none, pencil, phone, sheet); band 0..8 (shirt color)",
    keys: [
      ["tilt", -1, 1, 0], ["nod", -1, 1, 0], ["lookX", -1, 1, 0], ["lookY", -1, 1, 0],
      ["blink", 0, 1, 0], ["smile", 0, 1, 0], ["doubt", 0, 1, 0], ["point", 0, 1, 0],
      ["write", 0, 1, 0], ["speak", 0, 1, 0], ["walk", 0, 1, 0, "time"], ["hold", 0, 3, 0], ["band", 0, 8, 0],
    ],
    tile: "yellow",
    accept(p, q) {
      if (Array.isArray(p.look)) {
        if (typeof p.look[0] === "number" && isFinite(p.look[0])) q.lookX = p.look[0];
        if (typeof p.look[1] === "number" && isFinite(p.look[1])) q.lookY = p.look[1];
      }
      if (p.band != null && typeof p.band !== "number") q.band = bandIndex(p.band);
      if (p.shirt != null) q.band = bandIndex(p.shirt);
      if (p.color != null) q.band = bandIndex(p.color);
      if (p.hold != null && typeof p.hold !== "number") q.hold = holdValue(p.hold);
    },
    story(u) {
      const bump = (a, b) => Math.sin(Math.PI * span(u, a, b));
      const holdStage = u < 0.52 ? 0 : u < 0.68 ? 2 : u < 0.88 ? 1 : 0;
      return {
        tilt: 0.55 * bump(0.06, 0.18) - 0.55 * bump(0.32, 0.44),
        nod: 0.7 * Math.sin(span(u, 0.14, 0.24) * Math.PI * 2) * (u > 0.14 && u < 0.24 ? 1 : 0),
        lookX: -0.9 * bump(0.04, 0.14) + 0.9 * bump(0.14, 0.24),
        lookY: 0.6 * bump(0.22, 0.3),
        blink: Math.max(bump(0.02, 0.06), bump(0.46, 0.5)),
        smile: bump(0.18, 0.34),
        doubt: bump(0.32, 0.46),
        speak: bump(0.42, 0.58) * (0.65 + 0.35 * Math.sin(u * Math.PI * 34)),
        point: bump(0.44, 0.56),
        hold: holdStage,
        write: u > 0.68 && u < 0.88 ? span(u, 0.68, 0.88) : 0,
        walk: u > 0.86 ? span(u, 0.86, 1) : 0,
        band: u < 0.34 ? 0 : u < 0.68 ? 1 : 3,
      };
    },
    scene(p) {
      const tilt = clamp(p.tilt, -1.2, 1.2);
      const nod = clamp(p.nod, -1.2, 1.2);
      const lx = clamp(p.lookX, -1.2, 1.2);
      const ly = clamp(p.lookY, -1.2, 1.2);
      const bl = clamp(p.blink, 0, 1);
      const sm = clamp(p.smile, 0, 1);
      const dbt = clamp(p.doubt, 0, 1);
      const pt = clamp(p.point, 0, 1);
      const wr = clamp(p.write, 0, 1);
      const sp = clamp(p.speak, 0, 1);
      const wk = clamp(p.walk, 0, 1);
      const hd = Math.round(clamp(p.hold, 0, 3));
      const bandName = ROBOT_BANDS[bandIndex(p.band)];
      const bandS = bandName + "S";
      const bandLight = bandName === "white" || bandName === "cream" || bandName === "yellow";
      const wkActive = wk > 0.002 && wk < 0.998 ? 1 : 0;
      const stride = Math.sin(wk * 2 * Math.PI) * wkActive;
      const bobY = -20 * Math.abs(stride);
      const bodyTilt = 2.8 * stride;
      const headTilt = 14 * tilt + 7 * dbt * (1 - Math.abs(tilt) * 0.5) - 5 * wr;
      const headNod = nod + 0.42 * wr;
      const headY = 12 * headNod;
      const headShiftX = 8 * tilt;
      const drawLeg = (sideSign, phase) => {
        const hx = 512 + sideSign * 86, hy = 824;
        const lift = Math.max(0, phase) * 44;
        const stepOut = sideSign * Math.max(0, phase) * 10;
        const footAng = sideSign * phase * 12;
        const bx = hx + stepOut, by = hy + 68 - lift;
        const legH = Math.max(44, 90 - lift * 0.55);
        const legStem = solid(rrect(hx - 30 + stepOut * 0.4, hy - 14, 60, legH, 26), "steel", [14, -9]);
        const boot = turn(rrect(bx - 60, by, 120, 72, [34, 34, 26, 26]), footAng, bx, by + 34);
        const bootBody = solid(boot, "inkS", [14, -9]);
        const sole = path(turn(rrect(bx - 56, by + 46, 112, 24, [6, 6, 20, 20]), footAng, bx, by + 34), "ink");
        const toe = path(turn(rrect(bx - 36, by + 16, 72, 16, 8), footAng, bx, by + 34), "steelS");
        return legStem + bootBody + sole + toe;
      };
      const legsHtml = drawLeg(-1, stride) + drawLeg(1, -stride);
      const tx = 316, ty = 538, tw = 392, th = 304;
      const torsoPts = rrect(tx, ty, tw, th, [88, 88, 96, 96]);
      const torsoShade = side(torsoPts, "steelS", [26, -16]);
      const torsoFront = path(torsoPts, "steel");
      const by0 = 634, bh = 90;
      const bandFront = path(rrect(tx, by0, tw, bh, 8), bandName);
      const bandRightSide = path(soft([
        [tx + tw - 4, by0], [tx + tw + 26, by0 - 16], [tx + tw + 26, by0 + bh - 16], [tx + tw - 4, by0 + bh],
      ], 4), bandS);
      const badgeBg = bandLight ? "ink" : "white";
      const badgeDot = sp > 0.15 ? "yellow" : (bandName === "coral" ? "blue" : "coral");
      const chestBadge = path(rrect(468, by0 + 28, 88, 34, 17), badgeBg) +
        path(circle(491, by0 + 45, 9.5), badgeDot) +
        path(rrect(510, by0 + 39, 32, 12, 6), bandLight ? "steel" : "steelS");
      const waist = path(rrect(384, ty + th - 26, 256, 18, 9), "steelS");
      const neck = solid(rrect(454, 492, 116, 68, 28), "inkS", [14, -9]) + path(rrect(468, 514, 88, 16, 8), "ink");
      const torsoHtml = torsoShade + bandRightSide + torsoFront + bandFront + chestBadge + waist + neck;
      const drawArm = (sideSign, shAng, elAng, propMode, pointing) => {
        const sx = 512 + sideSign * 204, sy = 608;
        const uLen = 104, fLen = 96;
        const a1 = (90 - shAng) * RAD;
        const ex = sx + Math.cos(a1) * uLen, ey = sy + Math.sin(a1) * uLen;
        const a2 = (90 - shAng - elAng) * RAD;
        const hx = ex + Math.cos(a2) * fLen, hy = ey + Math.sin(a2) * fLen;
        const dAng1 = -shAng, dAng2 = -(shAng + elAng);
        const socket = solid(circle(sx, sy, 36), "inkS", [12, -8]);
        const uPts = turn(rrect(sx - 30, sy - 14, 60, uLen + 28, 30), dAng1, sx, sy);
        const upper = solid(uPts, "steel", [14, -9]);
        const elbow = path(circle(ex, ey, 27), "inkS") + path(circle(ex - 2, ey + 1, 14), "ink");
        const fPts = turn(rrect(ex - 28, ey - 14, 56, fLen + 28, 28), dAng2, ex, ey);
        const fore = solid(fPts, "steel", [14, -9]);
        const cuff = path(turn(rrect(hx - 30, hy - 26, 60, 18, 9), dAng2, hx, hy), "steelS");
        let handMarkup = "";
        if (pointing > 0.15) {
          const fist = turn(rrect(hx - 33, hy - 22, 66, 64, 28), dAng2, hx, hy);
          const fingerLen = mix(26, 76, pointing);
          const finger = turn(rrect(hx - 14, hy + 18, 28, fingerLen, 14), dAng2, hx, hy);
          const thumb = turn(rrect(hx - sideSign * 38 - 14, hy - 14, 28, 46, 14), dAng2 + sideSign * 32, hx, hy);
          handMarkup = cuff + solid(fist, "inkS", [10, -6]) + solid(finger, "inkS", [8, -5]) + path(thumb, "ink");
        } else {
          const palm = turn(rrect(hx - 33, hy - 20, 66, 68, [28, 28, 32, 32]), dAng2, hx, hy);
          const thumb = turn(rrect(hx - sideSign * 30 - 12, hy - 8, 26, 46, 13), dAng2 + sideSign * 26, hx, hy);
          handMarkup = cuff + solid(palm, "inkS", [10, -6]) + path(thumb, "ink") + path(circle(hx, hy + 12, 13), "ink");
        }
        let propMarkup = "";
        if (propMode === "pencil") {
          const pAng = wr > 0.05 ? 42 + 8 * Math.sin(wr * 6 * Math.PI) : -24;
          const P = (pts) => turn(pts, pAng, hx, hy);
          const px = hx - 18, py = wr > 0.05 ? hy - 156 : hy - 144;
          const barrel = solid(P(rrect(px, py + 24, 36, 156, 8)), "yellow", [10, -6]);
          const ferrule = path(P(rrect(px, py + 12, 36, 20, 6)), "steelS");
          const eraser = solid(P(rrect(px, py - 14, 36, 32, [14, 14, 4, 4])), "coral", [10, -6]);
          const cone = path(P(soft([[px + 2, py + 176], [px + 34, py + 176], [px + 18, py + 222]], [4, 4, 5])), "cream");
          const tip = path(P(soft([[px + 11, py + 202], [px + 25, py + 202], [px + 18, py + 224]], [2, 2, 3])), "ink");
          propMarkup = barrel + ferrule + eraser + cone + tip;
        } else if (propMode === "phone") {
          const pAng = -8;
          const P = (pts) => turn(pts, pAng, hx, hy);
          const fx = hx - 48, fy = hy - 148;
          const body = solid(P(rrect(fx, fy, 100, 162, 24)), "inkS", [12, -8]);
          const bezel = path(P(rrect(fx + 6, fy + 8, 88, 146, 18)), "ink");
          const scr = path(P(rrect(fx + 14, fy + 18, 72, 122, 12)), "white");
          const b1 = path(P(rrect(fx + 22, fy + 30, 50, 24, 8)), "blue");
          const b2 = path(P(rrect(fx + 28, fy + 64, 50, 24, 8)), "coral");
          const b3 = path(P(rrect(fx + 22, fy + 98, 42, 24, 8)), "green");
          propMarkup = body + bezel + scr + b1 + b2 + b3;
        } else if (propMode === "sheet") {
          const pAng = wr > 0.05 ? -10 : -14;
          const P = (pts) => turn(pts, pAng, hx, hy);
          const sx0 = wr > 0.05 ? hx - 12 : hx - 118;
          const sy0 = wr > 0.05 ? hy - 126 : hy - 156;
          const paper = solid(P(rrect(sx0, sy0, 164, 202, 20)), "white", [12, -8]);
          const l1 = path(P(rrect(sx0 + 24, sy0 + 36, 92, 18, 9)), "blue");
          const l2 = path(P(rrect(sx0 + 24, sy0 + 74, 114, 15, 7)), "greyS");
          const l3 = path(P(rrect(sx0 + 24, sy0 + 108, 96, 15, 7)), "greyS");
          const l4 = path(P(rrect(sx0 + 24, sy0 + 142, 70, 15, 7)), "greyS");
          const dot = path(P(circle(sx0 + 128, sy0 + 149, 14)), "coral");
          propMarkup = paper + l1 + l2 + l3 + l4 + dot;
        }
        return socket + upper + elbow + fore + (propMode === "sheet" ? propMarkup + handMarkup : handMarkup + propMarkup);
      };
      const isWriting = wr > 0.05;
      const rightProp = isWriting ? "pencil" : (hd === 1 ? "pencil" : hd === 2 ? "phone" : "none");
      const leftProp = isWriting ? "sheet" : (hd === 3 ? "sheet" : "none");
      let lSh = -16 - 18 * Math.max(0, -stride) + 10 * Math.max(0, stride);
      let lEl = -14 - 16 * Math.max(0, -stride);
      if (leftProp === "sheet") {
        lSh = isWriting ? -6 : -36;
        lEl = isWriting ? 68 : -64;
      }
      let rSh = 16 + 18 * Math.max(0, stride) - 10 * Math.max(0, -stride);
      let rEl = 14 + 16 * Math.max(0, stride);
      if (pt > 0.02) {
        rSh = mix(rSh, 76, ease(pt));
        rEl = mix(rEl, 16, ease(pt));
      } else if (isWriting) {
        const scribble = Math.sin(wr * 6 * Math.PI);
        rSh = 4 + 8 * scribble;
        rEl = -82 - 12 * scribble;
      } else if (rightProp === "pencil" || rightProp === "phone") {
        rSh = 38;
        rEl = 64;
      }
      const reach = (sx, tx, ty, k) => {
        const dx = tx - sx, dy = ty - 608, d = clamp(Math.hypot(dx, dy), 30, 198), a = Math.atan2(dy, dx), in1 = Math.acos(clamp((104 * 104 + d * d - 96 * 96) / (208 * d), -1, 1));
        const [e] = [a - in1, a + in1].map((x) => ({ x, out: k * Math.cos(x) + 0.5 * Math.sin(x) })).sort((p1, p2) => p2.out - p1.out);
        const ex = sx + Math.cos(e.x) * 104, ey = 608 + Math.sin(e.x) * 104, a2 = Math.atan2(608 + Math.sin(a) * d - ey, sx + Math.cos(a) * d - ex);
        return [90 - e.x / RAD, (e.x - a2) / RAD];
      };
      if (p.lhx != null) [lSh, lEl] = reach(308, p.lhx, p.lhy, -1);
      if (p.rhx != null) [rSh, rEl] = reach(716, p.rhx, p.rhy, 1);
      const leftArmHtml = drawArm(-1, lSh, lEl, leftProp, 0);
      const rightArmHtml = drawArm(1, rSh, rEl, rightProp, pt);
      const hx0 = 256, hy0 = 178, hw = 512, hh = 338;
      const antBend = 14 * dbt + 10 * tilt;
      const antBase = [512, hy0 + 4];
      const antTip = rot(512, hy0 - 80, antBend, antBase[0], antBase[1]);
      const lightColor = p.bulb != null ? ROBOT_BANDS[Math.round(p.bulb)] : dbt > 0.35 ? "coral" : (sp > 0.15 || sm > 0.45 ? "yellow" : "blue");
      const antStem = line([antBase, antTip], "inkS", 18);
      const antHalo = sp > 0.15 ? path(circle(antTip[0], antTip[1], 38 + 10 * sp), "yellow") : "";
      const antBulb = solid(circle(antTip[0], antTip[1], 28), lightColor, [8, -6]) + path(circle(antTip[0] - 8, antTip[1] - 8, 9), "white");
      const earShift = -10 * lx;
      const earL = solid(rrect(hx0 - 38 + earShift, hy0 + 110, 46, 118, 22), "steelS", [12, -8]);
      const earR = solid(rrect(hx0 + hw - 8 + earShift, hy0 + 110, 46, 118, 22), "steelS", [12, -8]);
      const headBox = solid(rrect(hx0, hy0, hw, hh, 138), "steel", [26, -16]);
      const vx = 308 + 10 * lx, vy = 242 - 7 * ly + 6 * headNod, vw = 408, vh = 212;
      const visor = path(rrect(vx - 8, vy - 8, vw + 16, vh + 16, 94), "steelS") +
        path(rrect(vx, vy, vw, vh, 86), "ink") +
        path(rrect(vx + 38, vy + 22, 96, 16, 8), "inkS");
      const ecx = vx + vw / 2 + 26 * lx;
      const ecy = vy + vh / 2 - 4 - 16 * ly + 14 * wr;
      const eyeGap = 86;
      let eyesHtml = "";
      for (const k of [-1, 1]) {
        const cx = ecx + k * eyeGap;
        const cy = ecy + (dbt > 0.05 ? (k < 0 ? -10 * dbt : 6 * dbt) : 0);
        if (bl > 0.78) {
          eyesHtml += path(rrect(cx - 36, cy - 5.5, 72, 11, 5.5), "white");
        } else if (sm > 0.35 && dbt < 0.35) {
          const lift = 36 * ease(sm);
          const wArc = 36;
          const arcPts = quad([cx - wArc, cy + 12], [cx, cy + 12 - lift * 1.45], [cx + wArc, cy + 12], 18);
          eyesHtml += line(arcPts, "white", 19);
        } else {
          const rx = 34 + (k < 0 ? 4 * dbt : 0);
          const ry = Math.max(5.5, (35 + (k < 0 ? 4 * dbt : -8 * dbt)) * (1 - bl));
          eyesHtml += path(oval(cx, cy, rx, ry), "white");
          if (dbt > 0.1) {
            if (k < 0) {
              eyesHtml += line(quad([cx - 32, cy - ry - 14], [cx, cy - ry - 26 - 8 * dbt], [cx + 32, cy - ry - 12]), "steel", 10);
            } else {
              const lid = soft([
                [cx - 44, cy - 40], [cx + 44, cy - 40], [cx + 44, cy - 4 + 12 * dbt], [cx - 44, cy - 22 + 12 * dbt],
              ], 4);
              eyesHtml += path(lid, "ink");
            }
          }
        }
      }
      let speakHtml = "";
      if (sp > 0.05) {
        const sy = vy + vh - 30;
        const barH = [0.68, 1.0, 0.76];
        for (let i = 0; i < 3; i++) {
          const h = 14 + 24 * sp * barH[i];
          const bx = ecx - 38 + i * 30;
          speakHtml += path(rrect(bx, sy - h / 2, 18, h, 9), i === 1 ? "yellow" : "blue");
        }
      }
      const headHtml = antStem + antHalo + antBulb + earL + earR + headBox + visor + eyesHtml + speakHtml;
      const bodyT = `translate(0 ${n1(bobY)}) rotate(${n1(bodyTilt)} 512 820)`;
      const headT = `${bodyT} translate(${n1(headShiftX)} ${n1(headY)}) rotate(${n1(headTilt)} 512 520)`;
      return [
        { part: "legs", t: `translate(0 ${n1(bobY * 0.3)})`, html: legsHtml },
        { part: "body", t: bodyT, html: torsoHtml },
        { part: "arm-left", t: bodyT, html: leftArmHtml },
        { part: "arm-right", t: bodyT, html: rightArmHtml },
        { part: "head", t: headT, html: headHtml },
      ];
    },
  });

  return { MOVING: OBJ, KIT: { C, clamp, mix, ease, span, blend, arc, circle, oval, rrect, soft, shift, turn, stretch, path, side, solid, line, quad } };
})();
