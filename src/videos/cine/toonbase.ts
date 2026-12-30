// Base of the character construction (owned by the CHAR agent): the Canvas2D Pen, colour + geometry helpers, the
// superellipse "bean" contours and every shared type (Outfit, FrontOpts, SideOpts, Expr, Pose, Held).
// No imports: dress.ts (costume parts + props) and toon.ts (faces + bodies) build on it without module cycles.
// Design space: a 600 x 1000 card, soles at y = 975, canvas angles (0 = right, 90 deg = down).
export const INK = "#241726";
export const SKIN = "#ffe2c2";
export const WHITE = "#ffffff";
export const MOUTH = "#5a1e28";
export const TONGUE = "#e86e78";
export const GOLD = "#f2c14e";
export const GOLD_D = "#c98f2a";
export type C3 = [number, number, number];
export const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
export const SH_WHITE: C3 = [0.92, 0.9, 0.96]; // white heads / white cloth: lavender shadow
export const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
export const SH_FELT: C3 = [0.62, 0.62, 0.7];
export const SH_GOLD: C3 = [0.78, 0.66, 0.6];
export const SH_BLUE: C3 = [0.8, 0.84, 0.94]; // blue skins: deeper, still blue

export type P2 = [number, number];

export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** relative luma of a #rrggbb colour (sRGB, 0..1) */
export const luma = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};
/** shadow colour for a cloth / skin fill: lavender for whites, warm for skins, broad for cloth */
export const shadowOf = (c: string, kind: "cloth" | "skin" | "gold" = "cloth") =>
  kind === "gold" ? mul(c, SH_GOLD) : kind === "skin" ? mul(c, luma(c) > 0.8 ? SH_SKIN : SH_BLUE) : luma(c) > 0.86 ? mul(c, [0.8, 0.78, 0.88]) : mul(c, SH_CLOTH);
/** deterministic per-character random in [0, 1) */
export const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const pick = <T,>(arr: readonly T[], seed: number, k: number): T => arr[Math.floor(rnd(seed, k) * arr.length) % arr.length];
export const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
export const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
export const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const add2 = (a: P2, dx: number, dy: number): P2 => [a[0] + dx, a[1] + dy];
/** smooth curve from a through (near) k to b, as a polyline */
export const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};
/** Catmull-Rom through the given points (open), n samples per segment */
export const spline = (pts: P2[], n = 6, closed = false): P2[] => {
  const out: P2[] = [], m = pts.length;
  if (m < 3) return pts.slice();
  const at = (i: number) => (closed ? pts[(i + m) % m] : pts[clamp(i, 0, m - 1)]);
  const segs = closed ? m : m - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[m - 1]);
  return out;
};
/** shoelace area (> 0 = clockwise on screen, the order inkRing expects) */
export const area = (pts: P2[]) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const cw = (pts: P2[]) => (area(pts) >= 0 ? pts : pts.slice().reverse());
export const centroid = (pts: P2[]): P2 => { let x = 0, y = 0; for (const q of pts) { x += q[0]; y += q[1]; } return [x / pts.length, y / pts.length]; };

export const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
export const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** 2.5D head warp (MOTION): slides everything drawn inside the head ellipse (cx, cy, rx, ry) sideways by s * rx (yaw)
 *  and down by t * ry (pitch), most at the centre, nothing at the head's left / right edges; k squashes it vertically
 *  about cy. Monotone for |s|, |t| < 0.5, so the face decal, turban folds, beard and cap details slide round the head
 *  while the silhouette's sides stay put (the jaw bulges toward the turn, the far side compresses). */
export type Warp = { cx: number; cy: number; rx: number; ry: number; s: number; t: number; k?: number };
export const warpPt = (w: Warp, x: number, y: number): P2 => {
  const u = (x - w.cx) / w.rx, v = (y - w.cy) / w.ry;
  const hx = Math.max(0, 1 - u * u), hv = Math.max(0, 1 - v * v);
  const X = x + w.s * w.rx * hx * (0.55 + 0.45 * hv);
  let Y = y + w.t * w.ry * hv * (0.55 + 0.45 * hx);
  if (w.k !== undefined && w.k !== 1) Y = w.cy + (Y - w.cy) * w.k;
  return [X, Y];
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  /** MOTION: head turn / nod warp, applied before the rotation (set only while a head is drawn) */
  warp: Warp | null = null;
  /** MOTION: a local [angle, cx, cy, dx, dy] transform applied first (secondary motion of a hat on the head) */
  pre: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (this.pre) {
      const r = this.pre, c = Math.cos(r[0]), s = Math.sin(r[0]), x0 = x - r[1], y0 = y - r[2];
      x = r[1] + x0 * c - y0 * s + r[3]; y = r[2] + x0 * s + y0 * c + r[4];
    }
    if (this.warp) [x, y] = warpPt(this.warp, x, y);
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, Math.max(0.01, r), 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** draw everywhere EXCEPT inside the shape */
  clipOut(pts: P2[], fn: () => void) {
    const g = this.g; g.save(); g.beginPath(); g.rect(-20000, -20000, 40000, 40000);
    pts.forEach((q, i) => { const [x, y] = this.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath(); g.clip("evenodd"); fn(); g.restore();
  }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles).
   *  Any winding works (the ring is oriented clockwise first). */
  inkRing(pts0: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const pts = cw(pts0), n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** thick-thin outline for any closed shape (concave too): a uniform stroke plus an outside-only copy pushed toward
   *  the thick side, so the line grows on the shadow / ground side like the measured reference ink */
  inkLine(pts: P2[], w0: number, thick: number, col = INK) {
    const g = this.g;
    g.lineJoin = "round"; g.lineCap = "round";
    this.path(pts, true); g.strokeStyle = col; g.lineWidth = w0 * 0.62; g.stroke();
    const dx = Math.cos(thick) * w0 * 0.42, dy = Math.sin(thick) * w0 * 0.42;
    this.clipOut(pts, () => { this.path(pts.map(([x, y]) => [x + dx, y + dy] as P2), true); g.lineWidth = w0 * 0.62; g.stroke(); });
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
  /** cloth / skin shape: broad gradient + thick-thin ink (ring for convex-ish shapes, line for the rest) */
  cloth(pts: P2[], fill: string, light: number, w0: number, thick: number, opt: { shadow?: string; ring?: boolean; flat?: number; inside?: () => void } = {}) {
    this.gradFill(pts, fill, opt.shadow ?? shadowOf(fill), light, opt.flat ?? 0.22);
    if (opt.inside) this.clip(pts, opt.inside);
    if (opt.ring === false) this.inkLine(pts, w0, thick); else this.inkRing(pts, w0, thick);
  }
}

/** tapered stroke, thick end at a: brows, moustache halves */
export const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};
/** tapered stroke along a polyline (tails, beard strands, hair locks): width wa -> wb */
export const taperPath = (p: Pen, pts: P2[], wa: number, wb: number, col = INK) => {
  const n = pts.length, L: P2[] = [], R: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = (wa + (wb - wa) * (i / Math.max(1, n - 1))) / 2, nx = (-dy / l) * w, ny = (dx / l) * w;
    L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  p.poly([...L, ...R.reverse()], col, 0);
  p.dot(pts[0][0], pts[0][1], wa / 2, col); p.dot(pts[n - 1][0], pts[n - 1][1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
export const DEF_LIGHT = rad(-120);

// ---------------- shared types ----------------
export type Build = "adult" | "stout" | "kid" | "elder" | "big" | "small";
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick"
  | "serene" | "devotion" | "wink" | "fierce" | "sad" | "awe" | "proud" | "smug" | "doubletake" | "confident" | "angry"
  // MOTION (Tughlaq): the acting set of VISUAL_PLAN §3 / ROLES.md
  | "side_eye" | "deadpan" | "scoff" | "frozen_smile" | "faint" | "cradle_awe" | "evil_grin" | "sly_wink" | "puffed" | "hot_ouch"
  | "hmph" | "eyeroll" | "bite" | "talk_smile" | "dizzy" | "tongue_out";
export const EXPRS: Expr[] = ["neutral", "stern", "grin", "laugh", "whistle", "nervous", "shock", "relief", "relief_open", "dazed",
  "pained", "smile", "smile_closed", "lick", "serene", "devotion", "wink", "fierce", "sad", "awe", "proud", "smug", "doubletake", "confident", "angry",
  "side_eye", "deadpan", "scoff", "frozen_smile", "faint", "cradle_awe", "evil_grin", "sly_wink", "puffed", "hot_ouch", "hmph", "eyeroll", "bite", "talk_smile",
  "dizzy", "tongue_out"];

/** things held in a hand (drawn at the dot hand): the Diwali props drawn by dress.ts drawHeld() */
export type BuiltinHeld = "diya" | "thali" | "sparkler" | "bow" | "flute" | "chakra" | "mace" | "umbrella" | "kamandalu" | "lotus" | "conch"
  | "book" | "bookOpen" | "coins" | "sword" | "trident" | "stick" | "tassel" | "jhari" | "kandil" | "lamp" | "bless" | "pen" | "bell" | "palm";
/** a built-in prop or any name registered with toon.ts registerHold() (props.ts: "seal", "scroll", "samosa", ...) */
export type Held = BuiltinHeld | (string & {});
/** mouth drive: true = lip-sync to the voice (visemes), "mime" = flap with the narration rhythm, number = openness 0..1 */
export type Talk = boolean | "mime" | number;
/** arm (and for some, leg) poses of the front view */
export type Pose = "stand" | "wave" | "namaste" | "point" | "shrug" | "cheer" | "kneel_bow" | "pour" | "facepalm" | "hold" | "lift"
  | "aarti" | "drum" | "meditate" | "sit" | "tassel" | "raise" | "flute" | "cup" | "bless" | "stride" | "hips" | "offer"
  // MOTION (Tughlaq). Seated / carrying: sit on heels (the Sultan on his dais), squat on heels (smith), carry on head,
  // sack on the shoulder, cradle. Cycles (k = phase 0..1): hammer, scissors, shovel, juggle (hot coin), drum (above).
  // Arms: fold, announce (arms wide), coin_up (coin beside the face), bite (coin), flick (k 0 cocked .. 1 flicked),
  // slap (k: raise .. slap on the counter), stiff (faint: rigid arms; the fall itself is the "faint" beat)
  | "sit_heels" | "squat" | "carry_head" | "sack_shoulder" | "cradle" | "hammer" | "scissors" | "shovel" | "juggle"
  | "fold" | "announce" | "coin_up" | "bite" | "flick" | "slap" | "stiff"
  // riding astride (hands on the reins; legs down the flanks) and sitting cross-legged (hands on the knees)
  | "ride" | "sit_cross"
  // MOTION (rockets; k = phase or progress, `side` = the main hand; scenes/anim.ts header lists each one)
  | "lash" | "light" | "fire" | "shoulder" | "spyglass" | "kneeslap" | "sip" | "flag" | "heart" | "grip" | "scribble"
  // MOTION (Birbal's Khichdi; scenes/anim.ts header lists each one). One-arm poses use `side`; they all work standing,
  // squatting (mode "squat"), on the heels and cross-legged: the other hand rests on its knee / thigh
  | "feed" | "fan" | "chin" | "finger" | "aim" | "sweep" | "tuck" | "dip" | "give" | "heavy" | "wade" | "hug" | "catch" | "out"
  | "salute" | "stir" | "waist" | "titter" | "toast" | "toast_side" | "tap" | "armsup"
  // MOTION (the Queen; qcast.ts header lists each one with its k): finger-frame, camera crank, razor stroke, appeal,
  // hands over the moustache, arms crossed, moustache twirl, cough, splutter (doubled over)
  | "fingerframe" | "crank" | "swipe" | "appeal" | "cover" | "armsCrossed" | "twirl" | "cough" | "splutter"
  // CAST-2 (Queen r3): carry (both hands hold the prop flat in front, at the waist: the tiara cushion), hideBack (hands
  // behind the back: hidden in front, seen in the rear view), shutter (window woman, both hands pull two shutters to,
  // k 0 open .. 1 shut), curtain (one hand draws a curtain across, k 0 .. 1)
  | "carry" | "hideBack" | "shutter" | "curtain";
/** the voice-driven mouth (scenes/anim.ts visemeAt): open, round (O/U), wide (E/I), F/V (lip under the teeth),
 *  closed M/B/P, all 0..1; k = how much of the expression's mouth gives way to the talking mouth */
export type Viseme = { open: number; round: number; wide: number; fv: number; mbp: number; k: number };
/** face blend source: an expression, or a frozen blend of two (a key that interrupted another's blend) */
export type FaceFrom = Expr | { expr: Expr; from: FaceFrom; mix: number };
/** arm IK: the hand of screen side `side` reaches design point (x, y) of the card by amt 0..1 */
export type Reach = { side: -1 | 1; x: number; y: number; amt: number };
export type Hair = "short" | "part" | "bun" | "long" | "braid" | "tuft" | "wild" | "curls" | "jata" | "bald" | "side";
export type Hat = "shako" | "shako_tall" | "cap" | "hair" | "tophat" | "bonnet"
  | "pagdi" | "dastar" | "safa" | "topi" | "gamcha" | "pheta"
  | "kirita" | "mukut" | "tiara" | "lakshmi" | "kali" | "demon" | "kingcrown" | "lobed" | "turbancrown" | "band";
export type Top = "jacket" | "shirt" | "kurta" | "kediyu" | "angarkha" | "blouse" | "bare" | "robe" | "vest" | "frock" | "kameez";
export type Lower = "pants" | "dhoti" | "longdhoti" | "shorts" | "saree" | "nauvari" | "robe" | "skirt" | "salwar" | "langot" | "churidar";

export type Outfit = {
  // ---- base (bridge construction) ----
  /** main colour of the top garment (for a bare torso: the skin colour) */
  jacket: string;
  /** leg colour (strokes are mixed toward the ink) */
  pants: string;
  /** foot colour */
  boots: string;
  hat?: Hat | string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  // ---- Indian costume system ----
  /** short id (debug / sheet) */
  name?: string;
  top?: Top; lower?: Lower;
  /** colour of the lower garment (dhoti, saree, skirt); default pants */
  lowerCol?: string;
  /** saree / dhoti / robe border and a thin gold zari line */
  border?: string; zari?: string;
  /** saree pallu: over the left shoulder, over the head, spread in front (Gujarati seedha), none */
  pallu?: "shoulder" | "head" | "front" | "none";
  palluCol?: string;
  /** blouse colour under a saree (default jacket) */
  blouse?: string;
  /** garment trim: kurta placket, robe edges, angarkha tie */
  trim?: string;
  /** stole / uttariya / dupatta colour and how it sits */
  stole?: string; stoleK?: "shoulders" | "cross" | "dupatta" | "gamcha";
  /** waist belt (gold kamarbandh) or cloth patka */
  waist?: string; patka?: string;
  thread?: boolean;
  hairK?: Hair; hatCol?: string; hatCol2?: string; hatCol3?: string; gem?: string;
  plume?: "peacock" | "kalgi";
  necklace?: "chain" | "haar" | "pearl" | "rudraksha" | "mangal" | "gold3";
  garland?: "marigold" | "vanamala" | "hibiscus" | "jasmine";
  skulls?: boolean;
  /** bangle colour, or "shakha" (white shell + red pola, Bengal) */
  bangles?: string;
  kara?: boolean; armlets?: boolean; anklets?: boolean; earrings?: string;
  bindi?: string; bindiK?: "dot" | "crescent";
  tilak?: "u" | "dot" | "ash" | "line";
  thirdEye?: boolean; sindoor?: boolean; nath?: boolean; tikka?: boolean; gajra?: boolean;
  glasses?: boolean;
  beard?: string; beardK?: "full" | "long" | "short" | "split";
  stache?: "thin" | "big" | "curl";
  /** head variants: monkey (Hanuman) and demon (Narakasura) */
  face?: "human" | "monkey" | "demon";
  muzzle?: string; horns?: string; fangs?: boolean; tail?: string;
  /** four arms: items in the raised back pair [screen-left, screen-right] and the default front pair */
  arms4?: boolean;
  upper?: [Held | null, Held | null];
  lowerHands?: [Held | null, Held | null];
  /** things worn on the back: bow (+ quiver), mace on the shoulder */
  back?: "bow" | "gada" | null;
  halo?: string;
  /** one eye always squinting (Shukracharya) */
  squint?: boolean;
  /** carries a dhak drum (Bengal) */
  dhak?: boolean;
  /** kid-size variant multiplier for the head (Vamana) */
  scale?: number;
  /** cloth pattern on the saree / skirt / dhoti: kunbi check (Goa), bandhani / mirror dots, stripes */
  pattern?: "check" | "dots" | "stripe";
};

/** cinematic engine: draw nothing but the head; the drawer fills in where the chin is (design units) */
export type HeadOnly = { part: "back" | "head"; chin?: number; HH?: number; u?: number; hx?: number };
export type FrontOpts = {
  headOnly?: HeadOnly;
  /** body mode: walk cycles (march / stroll), stand, sit (cross-legged), fall (legs up), MOTION: squat (on the heels,
   *  knees up: the smith), heels (kneeling, sitting back on the heels: the Sultan on his dais), cross (cross-legged on
   *  the floor or a takht: the money changer, the scribe) and ride (astride a horse, hips at the STANDING hip height so
   *  animals.ts puts them on the saddle); any arm pose combines */
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "squat" | "heels" | "cross" | "ride"; look?: number; blink?: boolean | number; lift?: number;
  prop?: null | "icecream" | "shako" | ["hammer", number]; tilt?: number; headTilt?: number; wave?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** arm (and leg) pose; default stand */
  pose?: Pose;
  /** pose phase 0..1 (wave sway, aarti circle, drum hit, pour tilt, cheer bounce, chakra spin, tassel sway) */
  k?: number;
  /** MOTION (Birbal): the size of a cycle pose's movement, 0..1.5 (default 1): the stirring circle, the fan stroke */
  amp?: number;
  /** which screen side does a one-arm pose (wave, point, aarti, pour, raise, tassel); default +1 = screen right */
  side?: -1 | 1;
  /** what the hands hold (main hand / both hands; second hand) */
  hold?: Held | null; hold2?: Held | null;
  /** seat / stand under the figure */
  base?: "gaddi" | "lotus" | null;
  /** tassel cord direction (canvas degrees from the hand, default -90 = straight up) */
  cord?: number;
  /** sheet only: draw a little static flame where the stage puts the flame fx */
  showFx?: boolean;
  // ---- acting (scenes/anim.ts Act -> scenes/kit.ts act() -> here; drawn by toon.ts) ----
  /** BODY blend source (pose, arms, legs, held props, mode): the opts being left (may nest), and the progress
   *  0 (= from) .. 1 (= these opts), linear: toon.ts eases it (arms with a small overshoot) */
  from?: FrontOpts; mix?: number;
  /** FACE blend source and progress (linear 0..1; brows / mouth ease with overshoot, eyes close-and-open through a lid) */
  exprFrom?: FaceFrom; exprMix?: number;
  /** mouth flaps / lip sync (kit.act resolves it into `vis`) */
  talk?: Talk;
  /** the talking mouth this frame (scenes/anim.ts visemeAt) */
  vis?: Viseme;
  /** head: turn -1..1 (yaw, 2.5D: the face slides round the head, the far eye narrows), nod -1..1 (pitch, + = chin
   *  down), brow lift (+) / furrow (-) in face units (1 = 1 % of the head width) */
  turn?: number; nod?: number; brow?: number;
  /** eyes: vertical glance -1 (up) .. 1 (down); look (above) is horizontal, relative to the head */
  lookY?: number;
  /** head offset from the neck (design units; doubletake recoil, speech bob) */
  hdx?: number; hdy?: number;
  /** breathing (-1..1: chest up / down ~1.5 %), shoulder shrug 0..1 */
  breath?: number; shrug?: number;
  /** arm IK toward a design point (scenes/kit.ts cardInv turns a world point into one) */
  reach?: Reach | null;
  /** time-driven face details: twitch phase (frozen smile), spiral spin (faint), in turns */
  tw?: number;
  /** secondary motion of the hat / turban on the head: roll (deg) and offset (design units), from the acting layer */
  hat?: { a: number; dx: number; dy: number };
  /** the hat has flown off (draw the head without it; toon.ts drawHat() draws it on its own card) */
  hatOff?: boolean;
  /** sand / dust on the face after a face-plant, 0..1 */
  dirt?: number;
  /** CAST-2: the REAR view (the figure seen from behind: hair, the back of the hat, the coat's back; no face) */
  rear?: boolean;
  /** CAST-2: window half-figure: draw nothing below this canvas y (the sill hides it) */
  cutY?: number;
};

export type SideOpts = {
  headOnly?: HeadOnly;
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push" | "kneel" | "walk" | "ride" | "stoop" | "sit"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** near-arm action: hold a tassel cord up-forward, hold a prop at the chest, wave; MOTION: a staff sloped on the
   *  shoulder (march), the staff held low in front, head end down (fire; with mode "stoop") */
  arm?: "tassel" | "hold" | "wave" | "namaste" | "shoulder" | "fire"
    // MOTION (Birbal): dip (one finger down into the water; with mode "stoop": k 0..1 = how deep), tuck (the hand under
    // the other arm; k = a tremble), out (the hand held out, palm up), cup (a cupped palm raised), salute (the palm to
    // the forehead, head bent), aim (the finger, or the held prop, points along k turns: 0 = ahead, -0.25 = up), stir
    // (both hands round an invisible ladle, k = turns), toast (both palms out to a fire), give (both hands hold the prop
    // out in front, k 0..1 = held close .. held out and tipped)
    | "dip" | "tuck" | "out" | "cup" | "salute" | "aim" | "stir" | "toast" | "give"
    // CAST-2 (Queen r3): carry (the prop flat in front of the chest, both hands), hideBack (both hands behind the back,
    // the prop seen), cough (fist to the mouth, k = cough phase: the shoulders jerk), splutter (doubled over, k phase)
    | "carry" | "hideBack" | "cough" | "splutter" | null;
  hold?: Held | null;
  /** tassel sway / pose phase */
  k?: number;
  /** MOTION (Birbal): the size of a cycle arm's movement (stir), default 1 */
  amp?: number;
  /** tassel cord direction (canvas degrees from the hand, default -60 = up-forward) */
  cord?: number;
  showFx?: boolean;
  // ---- acting (see FrontOpts; MOTION) ----
  from?: SideOpts; mix?: number; talk?: Talk; nod?: number; brow?: number; headTilt?: number;
  exprFrom?: FaceFrom; exprMix?: number; vis?: Viseme; look?: number; lookY?: number; tw?: number;
};
