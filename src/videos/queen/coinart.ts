// Painted coin art (owner COINS): every coin face of the film, drawn once per canvas with Canvas2D from seeded
// generators (pure: the same pictures in every tab).
//   faceAtlas()   2048 x 2048 albedo atlas of the instanced coins: 4 rows (copper token, silver tanka, gold tanka,
//                 the 20-rupee coin) x 4 faces (obverse A, reverse A, obverse B, reverse B), painted emboss.
//   heroMaps(k)   the hero coin's relief: a 2048 x 1024 HEIGHT map (obverse | reverse) for the shader's bump lighting
//                 and a 2048 x 1024 DETAIL map (r: polish / patina tone, g: ring mask of the bimetal 20-rupee coin).
//   pileTex()     1024 x 1024 tile of overlapping copper coins for the heap proxy mounds.
// Coin faces carry ORNAMENT ONLY (BRIEF §2 and the coordinator's rule: no real script, and nothing that reads as
// writing): eight-pointed stars of interlaced squares, lotus rosettes, interlaced knots, running arabesque vines with
// leaves and curling tendrils, plaited bands, dot rosettes and beaded rings, laid out like a 14th-century tanka (inner
// circle, outer band, beaded border; the copper tokens struck off-centre, weakly on one side, and worn). The 20-rupee
// coin keeps its real modern rupee sign and "20".
import * as THREE from "three";

type G = CanvasRenderingContext2D;
type R = () => number;
type P2 = [number, number];
const TAU = Math.PI * 2;

/** seeded Park-Miller generator (deterministic per drawing) */
export const rngC = (seed: number): R => {
  let s = (Math.floor(Math.abs(seed)) * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};
const U = (r: R, a: number, b: number) => a + (b - a) * r();

// ======================================================================================================
// THE ORNAMENT: geometric and arabesque motifs in the unit disc (centre 0,0, flan radius 1, y down)
// ======================================================================================================
/** a raised line (polyline, base width), a bead / lozenge, and raised solid shapes (petals, leaves) */
export type Stroke = { pts: P2[]; w: number };
export type Dot = { x: number; y: number; r: number; a: number };
export type Design = { strokes: Stroke[]; dots: Dot[]; fills: P2[][] };
const D0 = (): Design => ({ strokes: [], dots: [], fills: [] });
const merge = (...ds: Design[]): Design => ({ strokes: ds.flatMap((d) => d.strokes), dots: ds.flatMap((d) => d.dots), fills: ds.flatMap((d) => d.fills) });

const bez = (a: P2, b: P2, c: P2, d: P2, n = 14): P2[] => {
  const o: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
  }
  return o;
};
const spiral = (cx: number, cy: number, r0: number, r1: number, a0: number, turns: number, n = 26): P2[] => {
  const o: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + turns * TAU * t, r = r0 + (r1 - r0) * t; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return o;
};
const circle = (cx: number, cy: number, rad: number, w: number, n = 96): Stroke => ({ pts: Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * TAU) * rad, cy + Math.sin((i / n) * TAU) * rad] as P2), w });
const beads = (cx: number, cy: number, rad: number, n: number, br: number): Dot[] => Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos((i / n) * TAU) * rad, y: cy + Math.sin((i / n) * TAU) * rad, r: br, a: 0 }));
/** eight-lobed cartouche (the silver tanka's reverse frame) */
const lobed = (cx: number, cy: number, rad: number, w: number): Stroke => {
  const pts: P2[] = [];
  for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU, rr = rad * (1 + 0.075 * Math.abs(Math.sin(4 * a))); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return { pts, w };
};
/** an almond leaf / petal from (bx, by) along angle a: length L, width W, its axis bent by `bend` (rad) */
const leaf = (bx: number, by: number, a: number, L: number, W: number, bend = 0): P2[] => {
  const side = (s: number) => {
    const o: P2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, ang = a + bend * t, ax = bx + Math.cos(a + bend * t * 0.5) * L * t, ay = by + Math.sin(a + bend * t * 0.5) * L * t;
      const w = Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * W * 0.5 * s;
      o.push([ax - Math.sin(ang) * w, ay + Math.cos(ang) * w]);
    }
    return o;
  };
  return [...side(1), ...side(-1).reverse()];
};
/** a dot rosette: a centre bead and n beads round it */
const rosette = (cx: number, cy: number, r: number, n = 6): Dot[] =>
  [{ x: cx, y: cy, r: r * 0.45, a: 0 }, ...Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos((i / n) * TAU) * r, y: cy + Math.sin((i / n) * TAU) * r, r: r * 0.3, a: 0 }))];
/** a sharp eight-pointed star drawn as ONE continuous {8/3} star polygon (a generic geometric star: deliberately not
 *  two overlapping squares with a ring, which would echo a scriptural section mark), beads in the notches, a centre
 *  rosette */
const star8 = (cx: number, cy: number, R: number, w: number, centre = true): Design => {
  const pts: P2[] = Array.from({ length: 9 }, (_, k) => { const a = ((k * 3) % 8) * (TAU / 8) - Math.PI / 2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R] as P2; });
  const notch = Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) * TAU) / 8 - Math.PI / 2; return { x: cx + Math.cos(a) * R * 0.62, y: cy + Math.sin(a) * R * 0.62, r: R * 0.055, a: 0 }; });
  return { strokes: [{ pts, w }], dots: [...notch, ...(centre ? rosette(cx, cy, R * 0.16) : [])], fills: [] };
};
/** a palmette rosette: 8 long and 8 short pointed leaves round a ring, a centre rosette (mirror-symmetric, no whirl) */
const palmette = (cx: number, cy: number, r0: number, r1: number, w: number): Design => ({
  strokes: [circle(cx, cy, r0 * 0.9, w)],
  dots: rosette(cx, cy, r0 * 0.5),
  fills: Array.from({ length: 16 }, (_, k) => {
    const a = (k / 16) * TAU - Math.PI / 2, long = k % 2 === 0, L = (r1 - r0) * (long ? 1 : 0.6);
    return leaf(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a, L, ((TAU * r0) / 16) * (long ? 1.25 : 0.9));
  }),
});
/** a lotus rosette of n raised petals between radii r0 and r1, with a ring and a centre rosette */
const lotus = (cx: number, cy: number, r0: number, r1: number, n: number, w: number): Design => ({
  strokes: [circle(cx, cy, r0 * 0.88, w * 0.8)],
  dots: rosette(cx, cy, r0 * 0.5),
  fills: Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TAU - Math.PI / 2;
    return leaf(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a, r1 - r0, ((TAU * (r0 + r1) * 0.5) / n) * 0.6);
  }),
});
/** a running arabesque round a ring (mid radius rho, half width hw): a wavy stem, curling tendrils, leaves */
const vineBand = (cx: number, cy: number, rho: number, hw: number, N: number, w: number): Design => {
  const d = D0(), amp = hw * 0.4;
  const P = (th: number, r: number): P2 => [cx + Math.cos(th) * r, cy + Math.sin(th) * r];
  d.strokes.push({ pts: Array.from({ length: 721 }, (_, i) => { const th = (i / 720) * TAU; return P(th, rho + amp * Math.sin(N * th)); }), w });
  for (let k = 0; k < 2 * N; k++) {
    const th = ((k + 0.5) * Math.PI) / N, s = k % 2 === 0 ? 1 : -1;            // a crest of the stem (outer / inner)
    const [cx2, cy2] = P(th + (0.45 * Math.PI) / N, rho - s * hw * 0.08);     // the tendril curls into the next bay
    const [sx, sy] = P(th, rho + amp * s);
    const a0 = Math.atan2(sy - cy2, sx - cx2), r0 = Math.hypot(sx - cx2, sy - cy2);
    d.strokes.push({ pts: spiral(cx2, cy2, r0, r0 * 0.16, a0, 1.1 * s, 30), w: w * 0.72 });
    const thz = (k * Math.PI) / N, [lx, ly] = P(thz, rho);                     // a leaf where the stem crosses the mid line
    d.fills.push(leaf(lx, ly, thz + Math.PI / 2 - s * 0.6, hw * 0.62, hw * 0.3, s * 0.5));
  }
  return d;
};
/** a plaited band: two interlaced waves round a ring, a bead in every eye */
const plaitBand = (cx: number, cy: number, rho: number, hw: number, N: number, w: number): Design => {
  const d = D0(), amp = hw * 0.55;
  for (const s of [1, -1]) d.strokes.push({ pts: Array.from({ length: 721 }, (_, i) => { const th = (i / 720) * TAU, r = rho + s * amp * Math.sin(N * th); return [cx + Math.cos(th) * r, cy + Math.sin(th) * r] as P2; }), w });
  for (let k = 0; k < 2 * N; k++) { const th = ((k + 0.5) * Math.PI) / N; d.dots.push({ x: cx + Math.cos(th) * rho, y: cy + Math.sin(th) * rho, r: hw * 0.17, a: 0 }); }
  return d;
};
/** an interlaced knot of four rings inside a fifth, rosettes in the gaps */
const knot4 = (cx: number, cy: number, rc: number, dd: number, w: number): Design => ({
  strokes: [0, 1, 2, 3].map((k) => { const a = (k * TAU) / 4 + Math.PI / 4; return circle(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, rc, w); }).concat([circle(cx, cy, dd + rc, w * 0.85)]),
  dots: [...rosette(cx, cy, rc * 0.28), ...[0, 1, 2, 3].flatMap((k) => { const a = (k * TAU) / 4; return rosette(cx + Math.cos(a) * (dd + rc) * 0.74, cy + Math.sin(a) * (dd + rc) * 0.74, rc * 0.17, 5); })],
  fills: [],
});
export type FaceKind = "tokenObv" | "tokenRev" | "tankaObv" | "tankaRev" | "goldObv" | "goldRev" | "r20A" | "r20B";
/** the ornament of one face (unit disc); `off` = off-centre strike offset; rim = draw a raised rim ring; weak = the
 *  side (angle, rad) of a weakly struck token where the design fades into the worn field */
export const designOf = (kind: FaceKind, seed: number): Design & { rim: boolean; off: P2; weak?: number } => {
  const r = rngC(seed * 7919 + kind.length * 131);
  if (kind === "tokenObv") {
    const a = r() * TAU, o: P2 = [Math.cos(a) * 0.1, Math.sin(a) * 0.1];
    return { ...merge(
      { strokes: [circle(o[0], o[1], 0.6, 0.03), circle(o[0], o[1], 0.66, 0.018)], dots: beads(o[0], o[1], 0.985, 60, 0.02), fills: [] },
      star8(o[0], o[1], 0.5, 0.036),
      vineBand(o[0], o[1], 0.82, 0.13, 9, 0.026),
    ), rim: false, off: o, weak: a + Math.PI * (0.7 + 0.6 * r()) };
  }
  if (kind === "tokenRev") {
    const a = r() * TAU, o: P2 = [Math.cos(a) * 0.08, Math.sin(a) * 0.08];
    return { ...merge(
      knot4(o[0], o[1], 0.29, 0.27, 0.034),
      { strokes: [circle(o[0], o[1], 0.81, 0.026)], dots: beads(o[0], o[1], 0.91, 46, 0.022), fills: [] },
    ), rim: false, off: o, weak: a + Math.PI * (0.7 + 0.6 * r()) };
  }
  if (kind === "tankaObv") {
    return { ...merge(
      { strokes: [circle(0, 0, 0.6, 0.03), circle(0, 0, 0.92, 0.035)], dots: [], fills: [] },
      lotus(0, 0, 0.17, 0.53, 8, 0.024),
      plaitBand(0, 0, 0.765, 0.12, 12, 0.022),
    ), rim: true, off: [0, 0] };
  }
  if (kind === "tankaRev") {
    return { ...merge(
      { strokes: [lobed(0, 0, 0.72, 0.03), circle(0, 0, 0.92, 0.035)], dots: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: Math.cos(((i + 0.5) * TAU) / 8) * 0.83, y: Math.sin(((i + 0.5) * TAU) / 8) * 0.83, r: 0.035, a: 0.6 })), fills: [] },
      palmette(0, 0, 0.17, 0.56, 0.022),
      { strokes: [], dots: beads(0, 0, 0.64, 36, 0.016), fills: [] },
    ), rim: true, off: [0, 0] };
  }
  if (kind === "goldObv") {
    return { ...merge(
      { strokes: [circle(0, 0, 0.92, 0.035)], dots: beads(0, 0, 0.84, 48, 0.018), fills: [] },
      star8(0, 0, 0.7, 0.036, false),
      lotus(0, 0, 0.09, 0.3, 8, 0.02),
    ), rim: true, off: [0, 0] };
  }
  if (kind === "goldRev") {
    return { ...merge(
      { strokes: [circle(0, 0, 0.55, 0.03), circle(0, 0, 0.92, 0.035)], dots: [], fills: [] },
      knot4(0, 0, 0.18, 0.17, 0.026),
      vineBand(0, 0, 0.74, 0.15, 10, 0.026),
    ), rim: true, off: [0, 0] };
  }
  // the 20-rupee coin: grain stalks on the ring (its own glyphs are painted by drawR20)
  const st: Stroke[] = [];
  const side = kind === "r20A" ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    const x0 = side * (0.72 - i * 0.07);
    st.push({ pts: bez([x0, 0.75], [x0 * 1.02, 0.3], [x0 * 1.04, -0.2], [x0 * (0.9 - i * 0.05), -0.62 + i * 0.05], 16), w: 0.022 });
  }
  const D: Dot[] = [];
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + side * (0.45 + i * 0.13); D.push({ x: Math.cos(a) * 0.82, y: Math.sin(a) * 0.82, r: 0.045, a: a + Math.PI / 2 }); }
  return { strokes: st, dots: D, fills: [], rim: true, off: [0, 0] };
};

// ---------------- rendering a design ----------------
/** draw a design: engraved lines (constant width), raised fills (scaled about their centroid by wk), beads;
 *  px = pixels per unit, (cx, cy) centre, (dx, dy) an offset for the emboss passes */
export const drawDesign = (g: G, d: Design, cx: number, cy: number, px: number, col: string, wk = 1, dx = 0, dy = 0) => {
  g.save();
  g.strokeStyle = col; g.fillStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  for (const s of d.strokes) {
    g.lineWidth = Math.max(0.6, s.w * wk * px);
    g.beginPath();
    s.pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * px + dx, cy + y * px + dy) : g.moveTo(cx + x * px + dx, cy + y * px + dy)));
    g.stroke();
  }
  const k = 0.55 + 0.45 * wk;
  for (const f of d.fills) {
    const mx = f.reduce((a, p) => a + p[0], 0) / f.length, my = f.reduce((a, p) => a + p[1], 0) / f.length;
    g.beginPath();
    f.forEach(([x, y], i) => { const X = cx + (mx + (x - mx) * k) * px + dx, Y = cy + (my + (y - my) * k) * px + dy; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
    g.closePath(); g.fill();
  }
  for (const o of d.dots) {
    const x = cx + o.x * px + dx, y = cy + o.y * px + dy, rr = o.r * px * wk;
    g.beginPath();
    if (o.a === 0) g.arc(x, y, rr, 0, TAU);
    else for (let i = 0; i < 4; i++) { const a = o.a + (i * Math.PI) / 2, k = i % 2 ? 0.62 : 1.15; g.lineTo(x + Math.cos(a) * rr * k, y + Math.sin(a) * rr * k); }
    g.closePath(); g.fill();
  }
  g.restore();
};

/** the rupee sign as strokes in a unit box (0..1, y down) */
const rupeeSign = (): Stroke[] => [
  { pts: [[0.08, 0.06], [0.92, 0.06]], w: 0.1 },
  { pts: [[0.08, 0.3], [0.92, 0.3]], w: 0.1 },
  { pts: bez([0.3, 0.06], [0.95, 0.04], [0.92, 0.55], [0.12, 0.52], 18), w: 0.1 },
  { pts: [[0.14, 0.53], [0.8, 0.97]], w: 0.11 },
];
/** the 20-rupee glyphs (rupee sign over 20 on face A, a big 20 on face B) in unit-disc coordinates */
const drawR20Glyphs = (g: G, face: "A" | "B", cx: number, cy: number, px: number, col: string, dx = 0, dy = 0) => {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  if (face === "A") {
    const bx = -0.2, by = -0.5, s = 0.4;
    for (const st of rupeeSign()) {
      g.lineWidth = st.w * s * px; g.beginPath();
      st.pts.forEach(([x, y], i) => { const X = cx + (bx + x * s) * px + dx, Y = cy + (by + y * s) * px + dy; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
      g.stroke();
    }
  }
  g.font = `bold ${Math.round((face === "A" ? 0.5 : 0.62) * px)}px Arial, Helvetica, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("20", cx + dx, cy + (face === "A" ? 0.24 : 0.02) * px + dy);
  g.restore();
};

// ======================================================================================================
// THE INSTANCED COINS' FACE ATLAS
// ======================================================================================================
/** atlas rows (top of the canvas = row 0): the shader's metal index */
export const ATLAS_ROWS = ["copper", "silver", "gold", "rupee20"] as const;
type Pal = { base: string; lo: string; hi: string; deep: string; edge: string };
const PAL: Record<string, Pal> = {
  copper: { base: "#b06a3b", lo: "#7d4524", hi: "#e3a06c", deep: "#5e3019", edge: "#6b3a20" },
  silver: { base: "#bfbdb6", lo: "#86837b", hi: "#f6f5f0", deep: "#5d5a54", edge: "#6b665e" },
  gold: { base: "#e0b04a", lo: "#a8761e", hi: "#ffe3a0", deep: "#7a4f10", edge: "#8a5a12" },
  brass: { base: "#c9a457", lo: "#94722f", hi: "#f2d896", deep: "#6e5320", edge: "#7a5c26" },
  nickel: { base: "#c4c3bd", lo: "#8f8e88", hi: "#f2f2ee", deep: "#64635e", edge: "#6d6c66" },
};
const KINDS: FaceKind[][] = [
  ["tokenObv", "tokenRev", "tokenObv", "tokenRev"],
  ["tankaObv", "tankaRev", "tankaObv", "tankaRev"],
  ["goldObv", "goldRev", "goldRev", "goldObv"],
  ["r20A", "r20B", "r20A", "r20B"],
];

/** one painted coin face in a square cell (cx, cy centre, rad px = flan radius); kind + seed pick the design */
const paintFace = (g: G, r: R, kind: FaceKind, seed: number, cx: number, cy: number, rad: number, pal: Pal, pal2?: Pal) => {
  const d = designOf(kind, seed);
  // the cell background = the coin's edge colour (mip bleeding stays on-metal)
  g.save();
  g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.clip();
  // field: radial shading (a faint dome) + grain
  const gr = g.createRadialGradient(cx - rad * 0.3, cy - rad * 0.35, rad * 0.1, cx, cy, rad * 1.05);
  gr.addColorStop(0, pal.hi); gr.addColorStop(0.35, pal.base); gr.addColorStop(1, pal.lo);
  g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  if (pal2) { // bimetal: the nickel centre plug
    const g2 = g.createRadialGradient(cx - rad * 0.2, cy - rad * 0.25, rad * 0.05, cx, cy, rad * 0.62);
    g2.addColorStop(0, pal2.hi); g2.addColorStop(0.45, pal2.base); g2.addColorStop(1, pal2.lo);
    g.fillStyle = g2; g.beginPath(); g.arc(cx, cy, rad * 0.62, 0, TAU); g.fill();
    g.strokeStyle = pal2.deep; g.lineWidth = rad * 0.02; g.stroke();
  }
  for (let i = 0; i < 260; i++) { // speckle / wear
    const a = r() * TAU, q = Math.sqrt(r()) * rad;
    g.fillStyle = r() < 0.5 ? `rgba(40,20,10,${(0.05 + 0.08 * r()).toFixed(3)})` : `rgba(255,250,235,${(0.04 + 0.06 * r()).toFixed(3)})`;
    g.beginPath(); g.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, rad * (0.006 + 0.012 * r()), 0, TAU); g.fill();
  }
  if (kind.startsWith("token")) { // patina blotches on the copper tokens
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU, q = Math.sqrt(r()) * rad * 0.85, rr = rad * U(r, 0.06, 0.16);
      const pg = g.createRadialGradient(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0, cx + Math.cos(a) * q, cy + Math.sin(a) * q, rr);
      pg.addColorStop(0, "rgba(88,96,80,0.22)"); pg.addColorStop(1, "rgba(88,96,80,0)");
      g.fillStyle = pg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }
  // emboss: dark offset (lower right), light offset (upper left), then the raised strokes
  const px = rad, e = rad * 0.022;
  const dd = { strokes: d.strokes, dots: d.dots, fills: d.fills };
  drawDesign(g, dd, cx, cy, px, pal.deep, 1.15, e, e);
  drawDesign(g, dd, cx, cy, px, pal.hi, 1.0, -e * 0.7, -e * 0.7);
  drawDesign(g, dd, cx, cy, px, kind.startsWith("token") ? "#c27a48" : pal.base, 0.92);
  if (d.weak !== undefined) { // a weak strike: the design fades into the worn field on one side
    const wx = cx + Math.cos(d.weak) * rad * 0.72, wy = cy + Math.sin(d.weak) * rad * 0.72, [fr, fg, fb] = [parseInt(pal.base.slice(1, 3), 16), parseInt(pal.base.slice(3, 5), 16), parseInt(pal.base.slice(5, 7), 16)];
    const wg = g.createRadialGradient(wx, wy, 0, wx, wy, rad * 0.78);
    wg.addColorStop(0, `rgba(${fr},${fg},${fb},0.62)`); wg.addColorStop(1, `rgba(${fr},${fg},${fb},0)`);
    g.fillStyle = wg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  if (kind === "r20A" || kind === "r20B") {
    const face = kind === "r20A" ? "A" : "B", inner = pal2 ?? pal;
    drawR20Glyphs(g, face, cx, cy, px, inner.deep, e * 1.2, e * 1.2);
    drawR20Glyphs(g, face, cx, cy, px, inner.hi, -e, -e);
    drawR20Glyphs(g, face, cx, cy, px, inner.base);
  }
  // rim: a raised border ring for the tankas / the modern coin; the tokens only get a worn edge shadow
  if (d.rim) {
    g.lineWidth = rad * 0.07; g.strokeStyle = pal.lo; g.beginPath(); g.arc(cx + e * 0.5, cy + e * 0.5, rad * 0.955, 0, TAU); g.stroke();
    g.lineWidth = rad * 0.05; g.strokeStyle = pal.hi; g.beginPath(); g.arc(cx - e * 0.4, cy - e * 0.4, rad * 0.955, Math.PI * 0.9, Math.PI * 1.75); g.stroke();
  }
  const eg = g.createRadialGradient(cx, cy, rad * 0.86, cx, cy, rad);
  eg.addColorStop(0, "rgba(30,15,8,0)"); eg.addColorStop(1, "rgba(30,15,8,0.45)");
  g.fillStyle = eg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  g.restore();
  // the ink edge (the coin's outline as seen face-on)
  g.lineWidth = rad * 0.045; g.strokeStyle = "#140d0a"; g.beginPath(); g.arc(cx, cy, rad * 0.985, 0, TAU); g.stroke();
};

let ATLAS: THREE.CanvasTexture | null = null;
/** the 2048 x 2048 atlas (cached per page): rows ATLAS_ROWS, columns obv A / rev A / obv B / rev B */
export const faceAtlas = () => {
  if (ATLAS) return ATLAS;
  const S = 2048, C = S / 4, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  for (let row = 0; row < 4; row++) {
    const name = ATLAS_ROWS[row], pal = name === "rupee20" ? PAL.brass : PAL[name];
    for (let col = 0; col < 4; col++) {
      const x0 = col * C, y0 = row * C;
      g.fillStyle = pal.edge; g.fillRect(x0, y0, C, C);
      const r = rngC(row * 31 + col * 7 + 3);
      paintFace(g, r, KINDS[row][col], row * 4 + col + 11, x0 + C / 2, y0 + C / 2, C * 0.5, pal, name === "rupee20" ? PAL.nickel : undefined);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  ATLAS = t;
  return t;
};

// ======================================================================================================
// THE HERO COIN: relief height map + detail map (obverse | reverse in one 2048 x 1024 canvas each)
// ======================================================================================================
/** draw `fn` into an offscreen square layer, then composite it once with a blur (Canvas2D filters are slow per stroke) */
let LAYER: HTMLCanvasElement | null = null;
const blurred = (g: G, x0: number, y0: number, S: number, px: number, fn: (l: G) => void, op: GlobalCompositeOperation = "source-over") => {
  if (!LAYER || LAYER.width !== S) { LAYER = document.createElement("canvas"); LAYER.width = LAYER.height = S; }
  const l = LAYER.getContext("2d")!;
  l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, S, S); l.filter = "none";
  l.translate(-x0, -y0); fn(l); l.setTransform(1, 0, 0, 1, 0, 0);
  g.save(); g.filter = px > 0 ? `blur(${px}px)` : "none"; g.globalCompositeOperation = op; g.drawImage(LAYER, x0, y0); g.restore();
};
export type HeroKind = "token" | "tanka" | "gold" | "rupee20";
const HERO_FACES: Record<HeroKind, [FaceKind, FaceKind]> = { token: ["tokenObv", "tokenRev"], tanka: ["tankaObv", "tankaRev"], gold: ["goldObv", "goldRev"], rupee20: ["r20A", "r20B"] };
const heroCache = new Map<string, { height: THREE.CanvasTexture; detail: THREE.CanvasTexture }>();
/** relief (height, grey: field .35, raised strokes ~.85, smooth bevels) and detail (r: tone, g: bimetal ring mask) */
export const heroMaps = (kind: HeroKind) => {
  const hit = heroCache.get(kind);
  if (hit) return hit;
  const W = 2048, H = 1024, F = 1024;
  const hc = document.createElement("canvas"), dc = document.createElement("canvas");
  hc.width = dc.width = W; hc.height = dc.height = H;
  const h = hc.getContext("2d")!, d = dc.getContext("2d")!;
  h.fillStyle = "#000"; h.fillRect(0, 0, W, H);
  d.fillStyle = "#808080"; d.fillRect(0, 0, W, H);
  HERO_FACES[kind].forEach((fk, fi) => {
    const cx = fi * F + F / 2, cy = F / 2, rad = F * 0.5;
    const des = designOf(fk, 5 + fi);
    const r = rngC(fi * 17 + kind.length * 5 + 1);
    // ---- height ----
    h.save(); h.beginPath(); h.arc(cx, cy, rad, 0, TAU); h.clip();
    h.fillStyle = "rgb(88,88,88)"; h.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad); // field
    for (let i = 0; i < 70; i++) { // shallow dents and pits (struck by hand, worn)
      const a = r() * TAU, q = Math.sqrt(r()) * rad * 0.95, rr = rad * U(r, 0.01, 0.05);
      const pg = h.createRadialGradient(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0, cx + Math.cos(a) * q, cy + Math.sin(a) * q, rr);
      pg.addColorStop(0, `rgba(0,0,0,${(0.25 + 0.3 * r()).toFixed(2)})`); pg.addColorStop(1, "rgba(0,0,0,0)");
      h.fillStyle = pg; h.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
    }
    const x0 = cx - rad, y0 = cy - rad, S2 = 2 * rad;
    blurred(h, x0, y0, S2, 5, (l) => drawDesign(l, des, cx, cy, rad, "rgb(170,170,170)", 1.25), "lighten");
    blurred(h, x0, y0, S2, 2, (l) => drawDesign(l, des, cx, cy, rad, "rgb(225,225,225)", 1.0), "lighten");
    drawDesign(h, des, cx, cy, rad, "rgb(238,238,238)", 0.72);
    if (kind === "rupee20") {
      blurred(h, x0, y0, S2, 3, (l) => drawR20Glyphs(l, fi === 0 ? "A" : "B", cx, cy, rad, "rgb(200,200,200)"), "lighten");
      drawR20Glyphs(h, fi === 0 ? "A" : "B", cx, cy, rad, "rgb(235,235,235)");
      h.strokeStyle = "rgb(40,40,40)"; h.lineWidth = rad * 0.02; h.beginPath(); h.arc(cx, cy, rad * 0.62, 0, TAU); h.stroke(); // the seam of the plug
    }
    if (des.rim) blurred(h, x0, y0, S2, 4, (l) => { l.strokeStyle = "rgb(245,245,245)"; l.lineWidth = rad * 0.075; l.beginPath(); l.arc(cx, cy, rad * 0.955, 0, TAU); l.stroke(); }, "lighten");
    if (des.weak !== undefined) { // the weakly struck side: the relief sinks back toward the field
      const wx = cx + Math.cos(des.weak) * rad * 0.72, wy = cy + Math.sin(des.weak) * rad * 0.72, wg = h.createRadialGradient(wx, wy, 0, wx, wy, rad * 0.78);
      wg.addColorStop(0, "rgba(88,88,88,0.6)"); wg.addColorStop(1, "rgba(88,88,88,0)");
      h.fillStyle = wg; h.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
    }
    h.restore();
    // ---- detail: polish on the raised parts, patina in the recesses, the bimetal ring mask (g) ----
    d.save(); d.beginPath(); d.arc(cx, cy, rad, 0, TAU); d.clip();
    d.fillStyle = "rgb(120,0,0)"; d.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
    if (kind === "rupee20") { d.fillStyle = "rgb(120,255,0)"; d.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad); d.fillStyle = "rgb(120,0,0)"; d.beginPath(); d.arc(cx, cy, rad * 0.62, 0, TAU); d.fill(); }
    d.globalCompositeOperation = "lighter";
    for (let i = 0; i < 900; i++) { // grain
      const a = r() * TAU, q = Math.sqrt(r()) * rad;
      d.fillStyle = `rgba(${Math.round(18 * r())},0,0,1)`;
      d.beginPath(); d.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, rad * (0.003 + 0.008 * r()), 0, TAU); d.fill();
    }
    d.globalCompositeOperation = "source-over";
    blurred(d, cx - rad, cy - rad, 2 * rad, 6, (l) => drawDesign(l, des, cx, cy, rad, "rgba(60,0,0,0.55)", 1.6)); // dark halo round the strokes (cavity)
    drawDesign(d, des, cx, cy, rad, "rgb(170,0,0)", 0.75);                                                     // polished tops
    if (kind === "token") for (let i = 0; i < 7; i++) { // green-grey patina
      const a = r() * TAU, q = Math.sqrt(r()) * rad * 0.9, rr = rad * U(r, 0.05, 0.14);
      const pg = d.createRadialGradient(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0, cx + Math.cos(a) * q, cy + Math.sin(a) * q, rr);
      pg.addColorStop(0, "rgba(0,0,255,0.6)"); pg.addColorStop(1, "rgba(0,0,255,0)");
      d.globalCompositeOperation = "lighter"; d.fillStyle = pg; d.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad); d.globalCompositeOperation = "source-over";
    }
    d.restore();
  });
  const mk = (cv: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    return t;
  };
  const out = { height: mk(hc, false), detail: mk(dc, false) };
  heroCache.set(kind, out);
  return out;
};

/** a tile of overlapping paper stars (the paper-star mountain's proxy mound) */
let PAPER_PILE: THREE.CanvasTexture | null = null;
export const paperPileTex = () => {
  if (PAPER_PILE) return PAPER_PILE;
  const S = 512, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!, r = rngC(777), cols = ["#ffd23a", "#fff8ea", "#ff8fb1", "#8fd0ff", "#9be37a", "#ffae3a"];
  g.fillStyle = "#e9dfcf"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, R = 14 + r() * 16, a0 = r() * TAU, c = cols[Math.floor(r() * cols.length)];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const X = x + ox, Y = y + oy;
      if (X < -R * 1.5 || X > S + R * 1.5 || Y < -R * 1.5 || Y > S + R * 1.5) continue;
      g.beginPath();
      for (let k = 0; k < 10; k++) { const a = a0 + (k / 10) * TAU, rr = k % 2 ? R * 0.45 : R; g.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.8); }
      g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = "#2a1a26"; g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  PAPER_PILE = t;
  return t;
};

// ======================================================================================================
// THE HEAP PROXY: a tile of overlapping copper coins (albedo, two-tone lit by the mound's own shading)
// ======================================================================================================
let PILE: THREE.CanvasTexture | null = null;
export const pileTex = () => {
  if (PILE) return PILE;
  const S = 1024, cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!, r = rngC(4242);
  g.fillStyle = "#5e3019"; g.fillRect(0, 0, S, S);
  const cols = ["#b06a3b", "#c47a44", "#a15d33", "#cf8a52", "#9a5a30", "#b87244"];
  const coin = (x: number, y: number, rad: number, ry: number, a: number, c: string) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const X = x + ox, Y = y + oy;
      if (X < -rad * 1.2 || X > S + rad * 1.2 || Y < -rad * 1.2 || Y > S + rad * 1.2) continue;
      g.save(); g.translate(X, Y); g.rotate(a);
      g.fillStyle = "#4a2614"; g.beginPath(); g.ellipse(0, ry * 0.18, rad, ry, 0, 0, TAU); g.fill();          // the coin's edge / shadow
      const gr = g.createLinearGradient(-rad, -ry, rad, ry); gr.addColorStop(0, "#e8a874"); gr.addColorStop(0.45, c); gr.addColorStop(1, "#7d4524");
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rad, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(70,36,18,0.85)"; g.lineWidth = Math.max(2, rad * 0.09); g.beginPath(); g.ellipse(0, 0, rad * 0.72, ry * 0.72, 0, 0, TAU); g.stroke();
      g.strokeStyle = "rgba(255,214,170,0.55)"; g.lineWidth = Math.max(1.5, rad * 0.07); g.beginPath(); g.ellipse(0, 0, rad * 0.86, ry * 0.86, 0, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
      g.strokeStyle = "#20110a"; g.lineWidth = Math.max(2, rad * 0.075); g.beginPath(); g.ellipse(0, 0, rad, ry, 0, 0, TAU); g.stroke();
      g.restore();
    }
  };
  for (let i = 0; i < 520; i++) {
    const rad = U(r, 26, 44), ry = rad * U(r, 0.45, 1);
    coin(r() * S, r() * S, rad, ry, r() * TAU, cols[Math.floor(r() * cols.length)]);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  PILE = t;
  return t;
};
