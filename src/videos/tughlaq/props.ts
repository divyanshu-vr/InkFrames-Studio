// Hand props of this film (owned by CAST), registered with toon.ts registerHold() at module load (tcast.ts imports
// this file) and kept in PROPS for the review sheet. A character holds one with Act.hold / hold2 in the scenes (or
// FrontOpts.hold / SideOpts.hold).
//
// Contract of a draw function (toon.ts HoldDraw): (p, x, y, u, o) => Anchors | void
//   x, y = the dot hand (600 x 1000 design space); u = head width / 100; o.side = +1 right hand / -1 left;
//   o.k = phase (shimmer, tilt, open, sway: per prop below); o.ang = prop angle (deg); o.scale = size multiplier
//   (the twenty-rupee coin's deflate); o.len = length (unrolled decree). The hand dot is drawn AFTER the prop, so the
//   grip point sits under it. Returns { tip } = the prop's working point (coin centre, seal face, hammer face, pour
//   lip, blade tips, pan) for COINS / FX (handPos().tip gives it in card units).
// Style: flat fills with a broad gradient, the plum thick-thin ink (about 2.2u), few details; small things are drawn
// larger than life so they read at medium-shot size. Old coins carry ABSTRACT swirls only: no real script, no faces.
import { registerHold, HoldDraw, Pen, P2, INK, WHITE, GOLD, rad, mix, mul, clamp, lerp2, curve, spline, ellPts, rrect, rotPts, thickAngle, DEF_LIGHT } from "./toon";
import type { HeldOpt } from "./toon";
import type { AnimalCard } from "./animals";

export const PROPS = new Map<string, HoldDraw>();
export const reg = (name: string, draw: HoldDraw) => { PROPS.set(name, draw); registerHold(name, draw); };

// ---------------- shared ----------------
const LT = (o: HeldOpt) => o.light ?? DEF_LIGHT;
const TH = (o: HeldOpt) => thickAngle(LT(o));
/** filled shape with its broad gradient + thick-thin ink */
const shape = (p: Pen, pts: P2[], col: string, o: HeldOpt, u: number, sh?: string, w = 2.2, flat = 0.28) => {
  p.gradFill(pts, col, sh ?? mul(col, [0.7, 0.66, 0.72]), LT(o), flat); p.inkRing(pts, w * u, TH(o), 0.35);
};
const R = (pts: P2[], deg: number, cx: number, cy: number) => (deg ? rotPts(pts, rad(deg), cx, cy) : pts);
export const METAL = {
  copper: { base: "#c97c45", hi: "#ffc794", sh: "#86441f", rim: "#9c5329", line: "#7a3c1a", emb: "#f4b07a" },
  silver: { base: "#d2d0c9", hi: "#ffffff", sh: "#838076", rim: "#a3a098", line: "#6e6a62", emb: "#f6f5f0" },
  gold: { base: "#e6b84f", hi: "#fff2bf", sh: "#9a6a1e", rim: "#bc8b2c", line: "#8a5a12", emb: "#fff0b0" },
} as const;
export type Metal = keyof typeof METAL;
/** abstract calligraphy-like swirls (three wavy lines with loops and dots): reads as "an inscription", says nothing */
export const swirls = (p: Pen, cx: number, cy: number, r: number, col: string, seed = 0) => {
  for (let line = -1; line <= 1; line++) {
    const y = cy + line * 0.33 * r, w = r * (line === 0 ? 0.6 : 0.46), pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([cx - w + 2 * w * t, y + Math.sin(t * 8.5 + seed * 1.7 + line * 2) * 0.07 * r - (i % 5 === 2 ? 0.1 * r : 0)]); }
    p.stroke(spline(pts, 3), 0.085 * r, col);
    p.arc(cx + (line * 0.22 - 0.08) * r, y - 0.11 * r, 0.075 * r, 0.1 * r, 0, 360, 0.065 * r, col);
    p.dot(cx + (0.32 - line * 0.24) * r, y - 0.19 * r, 0.05 * r, col);
  }
};
const TAU = Math.PI * 2;
/** the struck ornament, never script (as coinart.ts): the copper token an eight-pointed star struck off-centre, the
 *  silver tanka a lotus rosette, the gold coin a star round a small lotus; beaded borders. Drawn in the coin's own
 *  ellipse (r, ry) so it tilts with the face */
const coinMotif = (p: Pen, cx: number, cy: number, r: number, ry: number, metal: Metal, col: string, seed: number) => {
  const X = (x: number, y: number): P2 => [cx + x * r, cy + y * ry];
  const ring = (ox: number, oy: number, rr: number, w: number) => p.stroke(Array.from({ length: 41 }, (_, i) => X(ox + Math.cos((i / 40) * TAU) * rr, oy + Math.sin((i / 40) * TAU) * rr)), w * r, col);
  const beads = (ox: number, oy: number, rr: number, n: number, br: number) => { for (let i = 0; i < n; i++) { const q = X(ox + Math.cos((i / n) * TAU) * rr, oy + Math.sin((i / n) * TAU) * rr); p.dot(q[0], q[1], br * r, col); } };
  const star = (ox: number, oy: number, R0: number, w: number) => p.stroke(Array.from({ length: 9 }, (_, k) => { const a = (((k * 3) % 8) * TAU) / 8 - Math.PI / 2; return X(ox + Math.cos(a) * R0, oy + Math.sin(a) * R0); }), w * r, col);
  const petals = (ox: number, oy: number, r0: number, r1: number, n: number) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), hw = ((TAU * (r0 + r1)) / 2 / n) * 0.34, pts: P2[] = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, rr = r0 + (r1 - r0) * t, w = Math.sin(Math.PI * t) ** 0.8 * hw; pts.push(X(ox + ca * rr - sa * w, oy + sa * rr + ca * w)); }
      for (let i = 7; i >= 1; i--) { const t = i / 8, rr = r0 + (r1 - r0) * t, w = Math.sin(Math.PI * t) ** 0.8 * hw; pts.push(X(ox + ca * rr + sa * w, oy + sa * rr - ca * w)); }
      p.poly(pts, col, 0);
    }
  };
  const rosette = (ox: number, oy: number, rr: number) => { const q = X(ox, oy); p.dot(q[0], q[1], rr * 0.55 * r, col); for (let i = 0; i < 6; i++) { const qq = X(ox + Math.cos((i / 6) * TAU) * rr, oy + Math.sin((i / 6) * TAU) * rr); p.dot(qq[0], qq[1], rr * 0.34 * r, col); } };
  if (metal === "copper") {
    const a = seed * 2.39996, ox = Math.cos(a) * 0.09, oy = Math.sin(a) * 0.09;
    ring(ox, oy, 0.62, 0.05); star(ox, oy, 0.47, 0.065); rosette(ox, oy, 0.09); beads(0, 0, 0.83, 22, 0.038);
  } else if (metal === "silver") {
    ring(0, 0, 0.6, 0.045); petals(0, 0, 0.15, 0.52, 8); rosette(0, 0, 0.075); beads(0, 0, 0.75, 26, 0.032); ring(0, 0, 0.9, 0.05);
  } else {
    ring(0, 0, 0.9, 0.05); beads(0, 0, 0.8, 24, 0.034); star(0, 0, 0.64, 0.055); petals(0, 0, 0.1, 0.3, 8); rosette(0, 0, 0.05);
  }
};
/** one coin: the face (tilted: ry 0.93 r with the edge below; faceOn: a full disc with a sliver of edge to one side),
 *  a raised rim, the embossed ornament, a broad sheen and a highlight; an optional silver shimmer sweep (k 0..1) */
export const coinDraw = (p: Pen, cx: number, cy: number, r: number, metal: Metal, o: HeldOpt, shimmer = -1, seed = 0, faceOn = false) => {
  const M = METAL[metal], ry = r * (faceOn ? 1 : 0.93), th = TH(o), L = LT(o);
  const ex = faceOn ? -Math.cos(L) * 0.09 * r : 0, ey = faceOn ? -Math.sin(L) * 0.09 * r : 0.13 * r;
  p.ell(cx + ex, cy + ey, r, ry, M.rim, 0);
  p.ell(cx + ex, cy + ey, r, ry, null, 0.12 * r);
  const face = ellPts(cx, cy, r, ry);
  p.gradFill(face, M.base, M.sh, L, 0.42);
  p.clip(face, () => {
    const g = p.g, a0 = g.globalAlpha;
    // a broad sheen band across the face (bright metal), then the raised rim
    g.globalAlpha = a0 * 0.32;
    p.poly(rotPts([[cx - 0.3 * r, cy - 1.3 * r], [cx + 0.12 * r, cy - 1.3 * r], [cx + 0.12 * r, cy + 1.3 * r], [cx - 0.3 * r, cy + 1.3 * r]], rad(32), cx, cy), M.hi, 0);
    g.globalAlpha = a0;
    p.arc(cx, cy, 0.95 * r, 0.95 * ry, 0, 360, 0.08 * r, M.sh);
    p.arc(cx, cy, 0.95 * r, 0.95 * ry, 190, 280, 0.06 * r, M.hi);
    // the ornament, embossed: a light pass up-left, the engraved line on top
    coinMotif(p, cx - 0.025 * r, cy - 0.025 * ry, r, ry, metal, M.emb, seed);
    coinMotif(p, cx, cy, r, ry, metal, M.line, seed);
    p.arc(cx - 0.2 * r, cy - 0.25 * ry, 0.62 * r, 0.5 * ry, 200, 255, 0.1 * r, M.hi);
    if (shimmer >= 0 && shimmer <= 1) {
      const bx = cx + (-1.5 + 3 * shimmer) * r;
      g.save(); g.globalAlpha = a0 * 0.9;
      p.poly(rotPts([[bx - 0.22 * r, cy - 1.3 * r], [bx + 0.22 * r, cy - 1.3 * r], [bx + 0.22 * r, cy + 1.3 * r], [bx - 0.22 * r, cy + 1.3 * r]], rad(28), bx, cy), "#f4f5f8", 0);
      g.globalAlpha = a0 * 0.55;
      p.poly(rotPts([[bx - 0.42 * r, cy - 1.3 * r], [bx + 0.42 * r, cy - 1.3 * r], [bx + 0.42 * r, cy + 1.3 * r], [bx - 0.42 * r, cy + 1.3 * r]], rad(28), bx, cy), "#dfe3ea", 0);
      g.restore();
    }
  });
  p.inkRing(face, 0.13 * r, th, 0.35);
};
/** a four-point sparkle (coin shine, sticker glint) */
const twinkle = (p: Pen, x: number, y: number, r: number, col = "#fffbe8") => {
  p.poly([[x, y - r], [x + 0.22 * r, y - 0.22 * r], [x + r, y], [x + 0.22 * r, y + 0.22 * r], [x, y + r], [x - 0.22 * r, y + 0.22 * r], [x - r, y], [x - 0.22 * r, y - 0.22 * r]], col, 0);
};

// =====================================================================================================================
// MONEY
// =====================================================================================================================
/** a coin held up between the fingers (the hook: the Sultan's copper token); k = the silver shimmer sweep 0..1 */
const heldCoin = (metal: Metal): HoldDraw => (p, x, y, u, o) => {
  const s = o.side ?? 1, r = 12.5 * u * (o.scale ?? 1), cx = x + s * 2 * u, cy = y - 14 * u * (o.scale ?? 1);
  coinDraw(p, cx, cy, r, metal, o, metal === "copper" && o.k !== undefined && o.k > 0 && o.k < 1 ? o.k : -1, 1);
  if (metal !== "copper") twinkle(p, cx + 0.6 * r, cy - 0.6 * r, 0.45 * r);
  return { tip: [cx, cy] };
};
reg("coin", heldCoin("copper"));
reg("coinSilver", heldCoin("silver"));
reg("coinGold", heldCoin("gold"));
/** a fan of copper copies in the fingers (the goldsmith's last laugh): six bright coins FACE-ON to the lens, spread
 *  like a hand of playing cards round a pivot just above the fist, each over the last; o.scale sizes it; tip = the
 *  middle coin */
reg("coinFan", (p, x, y, u, o) => {
  // a half wheel of coins round the fist, each showing ~70 % of its face (spacing 1.4 r), drawn left to right
  const s = o.side ?? 1, n = 6, sc = o.scale ?? 1, r = 13 * u * sc, piv: P2 = [x + s * 1 * u, y - 3 * u], d = 2.7 * r, spread = rad(150);
  let tip: P2 = [x, y];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, a = -Math.PI / 2 + s * t * spread, cx = piv[0] + Math.cos(a) * d, cy = piv[1] + Math.sin(a) * d;
    coinDraw(p, cx, cy, r, "copper", o, -1, i + 1, true);
    if (i === 2) tip = [cx, cy];
  }
  twinkle(p, piv[0] + s * 0.35 * d, piv[1] - 1.32 * d, 0.55 * r);
  return { tip };
});
/** the twenty-rupee coin of today: 12-sided, brass ring round a silver centre; o.scale shrinks it (the deflate gag) */
reg("rupee20", (p, x, y, u, o) => {
  const sc = o.scale ?? 1, r = 13.5 * u * sc, s = o.side ?? 1, cx = x + s * 2 * u, cy = y - 15 * u * sc, th = TH(o);
  const poly = (rr: number, dy = 0): P2[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; return [cx + Math.cos(a) * rr, cy + dy + Math.sin(a) * rr * 0.94] as P2; });
  p.poly(poly(r, 0.13 * r), "#7d663d", 0);
  const ring = poly(r);
  p.gradFill(ring, "#c9a35a", "#7d663d", LT(o), 0.35);
  p.clip(ring, () => { for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; p.stroke([[cx + Math.cos(a) * 0.72 * r, cy + Math.sin(a) * 0.68 * r], [cx + Math.cos(a) * 0.9 * r, cy + Math.sin(a) * 0.85 * r]], 0.04 * r, "#a8874a"); } });
  p.inkRing(ring, 0.17 * r, th, 0.35);
  const ctr = ellPts(cx, cy, 0.64 * r, 0.6 * r);
  p.gradFill(ctr, "#d8d5ce", "#8f8a80", LT(o), 0.35); p.inkRing(ctr, 0.1 * r, th, 0.3);
  const g = p.g;
  g.save(); g.fillStyle = "#6f6a62"; g.font = `bold ${(0.62 * r).toFixed(1)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const [tx, ty] = p.P(cx, cy + 0.05 * r); g.fillText("20", tx, ty); g.restore();
  p.arc(cx - 0.2 * r, cy - 0.28 * r, 0.62 * r, 0.5 * r, 205, 255, 0.08 * r, "#fff6e0");
  return { tip: [cx, cy] };
});
/** the money changer's hand balance: a 22 cm beam on a pointer, held by the top loop, two brass pans on three cords.
 *  k = tilt -1..1 (+ = the right pan down, where the copper pours); tip = the right pan */
const balanceDraw = (big: boolean): HoldDraw => (p, x, y, u, o) => {
  const k = clamp(o.k ?? 0, -1, 1), sc = big ? 1.9 : 1.25, half = 24 * u * sc, drop = 24 * u * sc, pr = (big ? 13 : 8.5) * u * sc / (big ? 1.5 : 1);
  const top: P2 = [x, y + 3 * u], piv: P2 = [x, y + 12 * u * sc], a = rad(14 * k);
  const brass = "#c99a3a", th = TH(o);
  p.ell(x, y, 4 * u, 4.6 * u, null, 1.8 * u);
  p.band([top, piv], "#6b4a2f", 1.6 * u, 0.6 * u, "round");
  const L: P2 = [piv[0] - Math.cos(a) * half, piv[1] - Math.sin(a) * half], Rr: P2 = [piv[0] + Math.cos(a) * half, piv[1] + Math.sin(a) * half];
  p.band([L, Rr], brass, 3 * u * sc, 0.9 * u, "round");
  p.band([piv, [piv[0] - Math.sin(a) * 9 * u * sc, piv[1] + Math.cos(a) * 9 * u * sc]], brass, 1.8 * u, 0.6 * u, "round");
  p.dot(piv[0], piv[1], 2.6 * u, INK); p.dot(piv[0], piv[1], 1.7 * u, "#f0d488");
  const pan = (e: P2): P2 => {
    const c: P2 = [e[0], e[1] + drop];
    for (const dx of [-0.85, 0, 0.85]) p.stroke([e, [c[0] + dx * pr, c[1] - 0.15 * pr]], 0.8 * u, "#4a3a2a");
    const bowl = [...ellPts(c[0], c[1] - 0.15 * pr, pr, 0.55 * pr, 0, 180), [c[0] - pr, c[1] - 0.2 * pr] as P2];
    p.gradFill(bowl, brass, mul(brass, [0.66, 0.56, 0.48]), LT(o), 0.3); p.inkRing(bowl, 1.6 * u, th, 0.3);
    p.ell(c[0], c[1] - 0.15 * pr, pr, 0.22 * pr, mul(brass, [0.86, 0.78, 0.66]), 1.2 * u);
    return [c[0], c[1] - 0.2 * pr];
  };
  pan(L);
  const right = pan(Rr);
  return { tip: right };
};
reg("balance", balanceDraw(false));
reg("tripodBalance", balanceDraw(true));
/** the touchstone: a black slate with gold and copper streaks, held at one end; tip = the streaks */
reg("touchstone", (p, x, y, u, o) => {
  const s = o.side ?? 1, cx = x + s * 15 * u, cy = y - 3 * u;
  const st = R(rrect(cx - 19 * u, cy - 10 * u, cx + 19 * u, cy + 10 * u, 5 * u), -8 * s, cx, cy);
  shape(p, st, "#36333a", o, u, "#1c1a20");
  p.clip(st, () => {
    for (const [dx, col] of [[-6, "#e0b04a"], [-1, "#b06a3b"], [4, "#e0b04a"], [8, "#c9c7c0"]] as [number, string][]) p.stroke(R([[cx + dx * u, cy - 4 * u], [cx + (dx + 3) * u, cy + 4 * u]], -8 * s, cx, cy), 1.6 * u, col);
    p.stroke(R([[cx - 13 * u, cy - 6 * u], [cx + 6 * u, cy - 6 * u]], -8 * s, cx, cy), 1 * u, "#6a6676");
  });
  return { tip: [cx + 2 * u, cy] };
});
/** undyed cotton (never jute): off-white cloth, soft fold shadows, a twine tie */
export const COTTON = { col: "#e6dcc6", sh: "#b5a588", fold: "#c2b294", seam: "#9c8a6a", tie: "#8a6a48" };
/** a cotton sack tied at the neck, held by the neck; copper peeks out of the mouth; tip = the mouth (coins pour) */
const sackDraw = (big: boolean, lie = false): HoldDraw => (p, x, y, u, o) => {
  const sc = big ? 1.6 : 1, w = 19 * u * sc, h = 42 * u * sc, col = COTTON.col, s = o.side ?? 1;
  // body direction from the neck, screen degrees for the right hand (callers pass ang * side, as MOTION's poses do)
  const dir = rad(lie ? 0 : o.ang === undefined ? 90 : o.ang * s), dx = Math.cos(dir) * s, dy = Math.sin(dir), phi = Math.atan2(-dx, dy);
  const nx = lie ? x - s * 0.5 * h : x, ny = lie ? y - 0.88 * w : y + 2 * u;
  const pre0 = p.pre;
  if (Math.abs(phi) > 1e-4) p.pre = [phi, nx, ny, 0, 0];
  const body = spline([[nx - 4 * u, ny + 3 * u], [nx + 4 * u, ny + 3 * u], [nx + w * 0.8, ny + 0.28 * h], [nx + w * 1.02, ny + 0.66 * h], [nx + w * 0.7, ny + h], [nx, ny + h * 1.04], [nx - w * 0.72, ny + h], [nx - w, ny + 0.64 * h], [nx - w * 0.78, ny + 0.26 * h]], 5, true);
  shape(p, body, col, o, u, COTTON.sh, 2.2, 0.32);
  p.clip(body, () => {
    // gathered folds fanning down from the tie, the weight sagging at the bottom, a side seam with stitches
    for (const f of [-0.55, -0.15, 0.3]) p.stroke(curve([nx + f * 0.3 * w, ny + 5 * u], [nx + f * 0.9 * w, ny + 0.3 * h], [nx + f * 1.1 * w, ny + 0.52 * h], 8), 1.5 * u * sc, COTTON.fold);
    p.stroke(curve([nx - w * 0.75, ny + 0.74 * h], [nx + s * 0.1 * w, ny + 0.86 * h], [nx + w * 0.7, ny + 0.72 * h], 8), 1.6 * u * sc, COTTON.fold);
    p.stroke(curve([nx + s * 0.78 * w, ny + 0.3 * h], [nx + s * 0.96 * w, ny + 0.62 * h], [nx + s * 0.62 * w, ny + 0.98 * h], 8), 1.1 * u, COTTON.seam);
    for (let i = 0; i < 6; i++) { const t = 0.36 + i * 0.1, q: P2 = [nx + s * (0.78 + 0.25 * Math.sin(t * 3)) * w * 0.98, ny + t * h]; p.stroke([[q[0] - s * 1.6 * u, q[1]], [q[0] - s * 3.4 * u, q[1] + 0.8 * u]], 0.8 * u, COTTON.seam); }
    // a darned patch
    const px = nx - s * 0.35 * w, py = ny + 0.45 * h;
    p.poly(rrect(px - 5 * u * sc, py - 4 * u * sc, px + 5 * u * sc, py + 4 * u * sc, 1 * u), "#ddd0b4", 1 * u);
    for (let i = -1; i <= 1; i++) p.stroke([[px + i * 3 * u * sc, py - 4.6 * u * sc], [px + i * 3 * u * sc - 1 * u, py - 3 * u * sc]], 0.8 * u, COTTON.seam);
  });
  // the mouth above the tie: a frill with copper inside
  for (let i = 0; i < 3; i++) { const cx = nx + (i - 1) * 4 * u, cy = ny - 6 * u - (i % 2) * 2 * u; p.ell(cx, cy, 4.2 * u, 2.4 * u, "#c97c45", 0.9 * u); }
  const frill: P2[] = [[nx - 7 * u, ny - 3 * u], [nx - 9 * u, ny - 8 * u], [nx - 4 * u, ny - 5 * u], [nx, ny - 9 * u], [nx + 4 * u, ny - 5 * u], [nx + 9 * u, ny - 8 * u], [nx + 7 * u, ny - 3 * u], [nx + 4 * u, ny + 3 * u], [nx - 4 * u, ny + 3 * u]];
  p.poly(frill, col, 1.4 * u);
  p.band([[nx - 6 * u, ny + 1 * u], [nx + 6 * u, ny + 1 * u]], COTTON.tie, 2 * u, 0.7 * u, "round");
  p.stroke([[nx + 5 * u, ny + 1 * u], [nx + s * 9 * u, ny + 8 * u]], 1.2 * u, COTTON.tie);
  p.pre = pre0;
  const c0 = Math.cos(phi), s1 = Math.sin(phi);
  return { tip: [nx + 7 * u * s1, ny - 7 * u * c0] };
};
reg("sack", sackDraw(false));
reg("sackBig", sackDraw(true));
/** a big sack lying across the head (carry_head); the anchor is the top of the head */
reg("sackHead", sackDraw(true, true));
/** a woven basket heaped with copper (the farmer's tax); k = pour tilt 0..1 toward the hand's side, coins spill at
 *  the lip; tip = the lip */
reg("basket", (p, x, y, u, o) => {
  const s = o.side ?? 1, k = clamp(o.k ?? 0, 0, 1), C: P2 = [x + s * 2 * u, y - 4 * u], tilt = -s * 55 * k;
  const bw = 24 * u, bh = 16 * u, Rt = (pts: P2[]) => R(pts, tilt, C[0], C[1]);
  // heap of copper above the rim
  for (let i = 0; i < 11; i++) { const t = i / 10 - 0.5, q = Rt([[C[0] + t * 1.7 * bw, C[1] - bh * 0.95 - (1 - 4 * t * t) * 7 * u - (i % 2) * 2 * u]])[0]; coinDraw(p, q[0], q[1], 4.6 * u, "copper", o, -1, i); }
  const bk = Rt([[C[0] - bw, C[1] - bh], [C[0] + bw, C[1] - bh], [C[0] + bw * 0.78, C[1] + bh * 0.55], [C[0] - bw * 0.78, C[1] + bh * 0.55]]);
  shape(p, bk, "#c99a5a", o, u, "#8a6232");
  p.clip(bk, () => {
    for (let r = 0; r < 5; r++) p.stroke(Rt([[C[0] - bw, C[1] - bh + r * 0.32 * bh + 2 * u], [C[0] + bw, C[1] - bh + r * 0.32 * bh + 2 * u]]), 1.3 * u, "#8a6232");
    for (let i = 0; i < 13; i++) p.stroke(Rt([[C[0] - bw + i * (2 * bw / 12), C[1] - bh], [C[0] - bw * 0.78 + i * (1.56 * bw / 12), C[1] + bh * 0.6]]), 1 * u, "#9c7240");
  });
  const rim = Rt([[C[0] - bw - 1 * u, C[1] - bh], [C[0] + bw + 1 * u, C[1] - bh]]);
  p.band(rim, "#a87a42", 3.4 * u, 0.9 * u, "round");
  const lip = Rt([[C[0] + s * bw, C[1] - bh]])[0];
  if (k > 0.3) for (let i = 0; i < 4; i++) coinDraw(p, lip[0] + s * (3 + i * 1.5) * u, lip[1] + (5 + i * 9) * u, 4.2 * u, "copper", o, -1, i + 20);
  return { tip: lip };
});

// =====================================================================================================================
// COURT
// =====================================================================================================================
/** the royal seal: a turned gold handle in the fist, a heavy round seal below; tip = the seal face (it stamps) */
reg("seal", (p, x, y, u, o) => {
  const a = (o.ang ?? 0) * (o.side ?? 1), Rt = (pts: P2[]) => R(pts, a, x, y), th = TH(o);
  const knob = Rt(ellPts(x, y - 12 * u, 7 * u, 6.5 * u));
  shape(p, knob, GOLD, o, u, mul(GOLD, [0.72, 0.58, 0.46]));
  const neck = Rt([[x - 3.6 * u, y - 7 * u], [x + 3.6 * u, y - 7 * u], [x + 4.6 * u, y + 10 * u], [x - 4.6 * u, y + 10 * u]]);
  shape(p, neck, "#d9a63e", o, u, mul(GOLD, [0.66, 0.52, 0.4]), 1.8);
  const base = Rt([[x - 15 * u, y + 10 * u], [x + 15 * u, y + 10 * u], [x + 16 * u, y + 19 * u], [x - 16 * u, y + 19 * u]]);
  shape(p, base, "#c58a2e", o, u, "#7a4f1a");
  p.clip(base, () => { p.stroke(Rt([[x - 16 * u, y + 13 * u], [x + 16 * u, y + 13 * u]]), 1.4 * u, "#f2c96a"); for (const dx of [-10, -3, 4, 11]) p.dot(...(Rt([[x + dx * u, y + 16 * u]])[0]), 1.3 * u, "#7a4f1a"); });
  const face = Rt(ellPts(x, y + 19 * u, 16 * u, 3.2 * u, 0, 180));
  p.poly(face, "#8a5a22", 1.2 * u);
  void th;
  return { tip: Rt([[x, y + 20 * u]])[0] };
});
/** the decree rolled: cream paper on gold-capped rollers, a red silk tie and a red seal; o.ang turns it (default
 *  horizontal); tip = the seal */
reg("scroll", (p, x, y, u, o) => {
  const a = (o.ang ?? 0) * (o.side ?? 1), Rt = (pts: P2[]) => R(pts, a, x, y), L = 30 * u, r = 6.5 * u;
  const body = Rt([[x - L, y - r], [x + L, y - r], [x + L, y + r], [x - L, y + r]]);
  shape(p, body, "#f3e8cc", o, u, "#c9b88e");
  p.clip(body, () => { p.stroke(Rt([[x - L, y - 0.4 * r], [x + L, y - 0.4 * r]]), 1 * u, "#fffaf0"); p.stroke(Rt([[x - L * 0.4, y + 0.2 * r], [x + L * 0.6, y + 0.3 * r]]), 0.9 * u, "#d8c9a0"); });
  for (const sd of [-1, 1]) { const c = Rt([[x + sd * (L + 2 * u), y]])[0]; p.ell(c[0], c[1], 3 * u, r * 1.15, GOLD, 1.4 * u, 0, 360, a); p.dot(c[0], c[1], 1.2 * u, mul(GOLD, [0.6, 0.45, 0.3])); }
  const sd = o.side ?? 1;
  p.band(Rt([[x + sd * 6 * u, y - r - 1 * u], [x + sd * 6 * u, y + r + 1 * u]]), "#c8283a", 3 * u, 0.8 * u);
  const sealP = Rt([[x + sd * 7 * u, y + r + 7 * u]])[0];
  p.stroke([Rt([[x + sd * 6 * u, y + r]])[0], sealP], 1.4 * u, "#c8283a");
  p.ell(sealP[0], sealP[1], 5.4 * u, 5 * u, "#b3202c", 1.3 * u); p.arc(sealP[0], sealP[1], 2.8 * u, 2.6 * u, 30, 320, 1 * u, "#7a1420");
  return { tip: sealP };
});
/** the decree unrolled, hanging from the top roller held in the hands: abstract script lines (not real writing), the
 *  red seal at the foot; o.len = sheet length in u (default 74); tip = the bottom roller */
reg("scrollOpen", (p, x, y, u, o) => {
  const hw = 24 * u, len = (o.len ?? 74) * u, top = y + 3 * u, bot = top + len, th = TH(o);
  const sheet: P2[] = [[x - hw, top], [x + hw, top], [x + hw * 1.02, bot - 6 * u], [x + hw * 0.6, bot - 2 * u], [x, bot - 5 * u], [x - hw * 0.6, bot - 1 * u], [x - hw * 1.02, bot - 5 * u]];
  const sp = spline(sheet, 4, true);
  p.gradFill(sp, "#f6ecd2", "#d6c49a", LT(o), 0.4);
  p.clip(sp, () => {
    p.stroke([[x - hw + 3 * u, top + 3 * u], [x - hw + 3 * u, bot]], 1.4 * u, "#c9a24a");
    p.stroke([[x + hw - 3 * u, top + 3 * u], [x + hw - 3 * u, bot]], 1.4 * u, "#c9a24a");
    // a heading flourish and lines of abstract script
    swirls(p, x, top + 10 * u, 9 * u, "#7a3a2a", 3);
    for (let i = 0; i < 7; i++) {
      const yy = top + 22 * u + i * 6.2 * u; if (yy > bot - 22 * u) break;
      const pts: P2[] = [];
      for (let j = 0; j <= 14; j++) { const t = j / 14; pts.push([x - hw * 0.72 + hw * 1.44 * t, yy + Math.sin(t * 11 + i * 1.9) * 1.2 * u - (j % 4 === 1 ? 1.6 * u : 0)]); }
      p.stroke(spline(pts, 3), 1.15 * u, "#4a3030");
      p.dot(x - hw * 0.4 + ((i * 37) % 10) * 2.2 * u, yy - 3 * u, 0.8 * u, "#4a3030");
    }
    p.ell(x + hw * 0.45, bot - 15 * u, 6 * u, 5.6 * u, "#b3202c", 1.2 * u);
    p.arc(x + hw * 0.45, bot - 15 * u, 3.2 * u, 3 * u, 30, 320, 1 * u, "#7a1420");
  });
  p.inkLine(sp, 2 * u, th);
  for (const yy of [top, bot - 3 * u]) {
    p.band([[x - hw - 4 * u, yy], [x + hw + 4 * u, yy]], "#9a6a3a", 4.2 * u, 1 * u, "round");
    for (const sd of [-1, 1]) { p.dot(x + sd * (hw + 5 * u), yy, 3.2 * u, INK); p.dot(x + sd * (hw + 5 * u), yy, 2.4 * u, GOLD); }
  }
  return { tip: [x, bot] };
});
/** the treasurer's ledger, shut: thick, red cloth cover, cream page block, tied with a cord */
reg("ledger", (p, x, y, u, o) => {
  const s = o.side ?? 1, cx = x + s * 1 * u, cy = y - 4 * u, w = 16 * u, h = 20 * u, d = 5 * u;
  const pages: P2[] = [[cx - w + d, cy - h + d], [cx + w + d, cy - h + d], [cx + w + d, cy + h + d], [cx - w + d, cy + h + d]];
  p.poly(pages, "#f3ead2", 1.6 * u);
  for (let i = 1; i < 4; i++) p.stroke([[cx - w + d + 2 * u, cy + h + d - i * 1.4 * u], [cx + w + d - 1 * u, cy + h + d - i * 1.4 * u]], 0.6 * u, "#c9b88e");
  const cover = rrect(cx - w, cy - h, cx + w, cy + h, 2.2 * u);
  shape(p, cover, "#a83a2a", o, u, "#6e1f18");
  p.clip(cover, () => {
    p.stroke([[cx - w + 4 * u, cy - h], [cx - w + 4 * u, cy + h]], 1.4 * u, "#7a2418");
    p.poly(rrect(cx - 7 * u, cy - 10 * u, cx + 9 * u, cy - 2 * u, 1 * u), "#f0d488", 1 * u);
    p.stroke([[cx - 4 * u, cy - 6 * u], [cx + 6 * u, cy - 6 * u]], 0.9 * u, "#7a2418");
  });
  p.stroke([[cx - w - 1 * u, cy + 3 * u], [cx + w + d, cy + 3 * u]], 1.4 * u, "#e9d9b0");
  p.ell(cx + w + d - 1 * u, cy + 3 * u, 2 * u, 1.6 * u, "#e9d9b0", 0.8 * u);
  return { tip: [cx, cy] };
});
/** the ledger open on the hands or the lap: columns of abstract script and tally marks; tip = the page centre */
reg("ledgerOpen", (p, x, y, u, o) => {
  const cx = x, cy = y - 10 * u, w = 26 * u, h = 15 * u;
  for (const sd of [-1, 1]) {
    p.poly([[cx, cy + h + 1.5 * u], [cx + sd * (w + 1.5 * u), cy + h], [cx + sd * (w + 1.5 * u), cy - h], [cx, cy - h + 1.5 * u]], "#a83a2a", 1.6 * u);
    const pg: P2[] = [[cx, cy + h], [cx + sd * w, cy + h - 1.5 * u], [cx + sd * w, cy - h], [cx, cy - h + 2 * u]];
    p.gradFill(pg, "#fbf3dc", "#e2d3ae", LT(o), 0.4); p.poly(pg, null, 1.2 * u);
    for (let i = 0; i < 5; i++) {
      const yy = cy - h + 5 * u + i * 5 * u, pts: P2[] = [];
      for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([cx + sd * (3 * u + t * (w - 12 * u)), yy + Math.sin(t * 9 + i + sd) * 0.9 * u]); }
      p.stroke(pts, 0.9 * u, "#5a3a3a");
      for (let k = 0; k < 2 + (i % 3); k++) p.stroke([[cx + sd * (w - 7 * u + k * 1.4 * u), yy - 1.6 * u], [cx + sd * (w - 7 * u + k * 1.4 * u), yy + 1.6 * u]], 0.8 * u, "#a8322d");
    }
  }
  p.stroke([[cx, cy - h + 1.5 * u], [cx, cy + h]], 1.2 * u);
  return { tip: [cx, cy] };
});
/** the herald's gold baton (a small mace) */
reg("baton", (p, x, y, u, o) => {
  const a = rad(o.ang ?? -90), L = 46 * u, d: P2 = [Math.cos(a) * (o.side ?? 1), Math.sin(a)], e: P2 = [x + d[0] * L, y + d[1] * L], b0: P2 = [x - d[0] * 8 * u, y - d[1] * 8 * u];
  p.band([b0, e], GOLD, 4 * u, 1 * u, "round");
  for (const t of [0.15, 0.45, 0.75]) { const q = lerp2(b0, e, t); p.band([[q[0] - d[0] * 1.5 * u, q[1] - d[1] * 1.5 * u], [q[0] + d[0] * 1.5 * u, q[1] + d[1] * 1.5 * u]], "#c98f2a", 6 * u, 0.8 * u); }
  const head = ellPts(e[0] + d[0] * 5 * u, e[1] + d[1] * 5 * u, 7 * u, 7 * u);
  shape(p, head, GOLD, o, u, mul(GOLD, [0.7, 0.55, 0.42]));
  p.dot(e[0] + d[0] * 5 * u, e[1] + d[1] * 5 * u, 2.2 * u, "#c8283a");
  return { tip: [e[0] + d[0] * 5 * u, e[1] + d[1] * 5 * u] };
});
/** the fly-whisk (chauri): a white yak-tail plume on a gold handle; k sways the plume; tip = the plume end */
reg("whisk", (p, x, y, u, o) => {
  const sway = Math.sin((o.k ?? 0) * Math.PI * 2), s = o.side ?? 1, top: P2 = [x + s * 2 * u, y - 16 * u];
  p.band([[x - s * 1 * u, y + 9 * u], top], GOLD, 3.6 * u, 0.9 * u, "round");
  p.ell(top[0], top[1], 3.6 * u, 3 * u, GOLD, 1 * u);
  const tip: P2 = [top[0] + s * (14 + 10 * sway) * u, top[1] - 46 * u];
  const strands: P2[][] = [];
  for (let i = -4; i <= 4; i++) strands.push(curve(top, [top[0] + s * (4 + i * 2 + 6 * sway) * u, top[1] - 24 * u], [tip[0] + i * 2.6 * u, tip[1] + Math.abs(i) * 2 * u], 10));
  const outline = [...strands[0], ...strands[strands.length - 1].slice().reverse()];
  p.poly(outline, "#f8f6f0", 2 * u);
  for (const st of strands.slice(1, -1)) p.stroke(st, 1 * u, "#d9d4e2");
  return { tip };
});
/** the kettledrum as a hand prop (carried by its strap); the herald wears his (Outfit.dhak) */
reg("nagara", (p, x, y, u, o) => {
  const cx = x, cy = y + 22 * u, rx = 22 * u, D = 18 * u, th = TH(o);
  p.stroke([[x - 2 * u, y], [cx - 0.8 * rx, cy - 3 * u]], 1.8 * u, "#a8322e"); p.stroke([[x + 2 * u, y], [cx + 0.8 * rx, cy - 3 * u]], 1.8 * u, "#a8322e");
  const bowl: P2[] = [...ellPts(cx, cy, rx, D, 0, 180), [cx - rx, cy - 1 * u], [cx + rx, cy - 1 * u]];
  p.gradFill(bowl, "#bf7a45", "#6e3a20", LT(o), 0.3);
  p.clip(bowl, () => { for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7; p.stroke([[cx - rx + 2 * rx * t, cy], [cx - 0.4 * rx + 0.8 * rx * t, cy + 0.8 * D]], 1.1 * u, "#f3e3c3"); } });
  p.inkRing(bowl, 2 * u, th, 0.35);
  p.ell(cx, cy - 1 * u, rx, 5.6 * u, "#f0e2c2", 1.8 * u);
  return { tip: [cx, cy - 1 * u] };
});
/** a drumstick (also the stick of toon.ts's drum pose): short, slightly curved, a knob at the end; o.ang = direction
 *  (deg, x mirrored by side like the built-in); tip = the knob */
reg("stick", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -60), L = 36 * u, d: P2 = [Math.cos(a) * s, Math.sin(a)];
  const b0: P2 = [x - d[0] * 5 * u, y - d[1] * 5 * u], e: P2 = [x + d[0] * L, y + d[1] * L], m: P2 = [(b0[0] + e[0]) / 2 - d[1] * 2.5 * u, (b0[1] + e[1]) / 2 + d[0] * 2.5 * u];
  p.band(curve(b0, m, e, 8), "#8a5a34", 2.6 * u, 0.8 * u, "round");
  p.dot(e[0], e[1], 3.8 * u, INK); p.dot(e[0], e[1], 2.9 * u, "#d9a76a");
  return { tip: e };
});
/** the round shield (dhal, 55 cm): stretched hide with a painted rim and four brass bosses round the grip (the hand dot
 *  reads as the centre boss); tip = the centre */
reg("shield", (p, x, y, u, o) => {
  const r = 33 * u, th = TH(o), col = "#7a4528";
  const disc = ellPts(x, y, r, r * 0.97);
  shape(p, disc, col, o, u, "#3e2214", 2.6, 0.3);
  p.clip(disc, () => {
    p.arc(x, y, r * 0.86, r * 0.83, 0, 360, 3.4 * u, "#c8283a");
    p.arc(x, y, r * 0.76, r * 0.74, 0, 360, 1.2 * u, GOLD);
    p.arc(x - 0.2 * r, y - 0.25 * r, 0.55 * r, 0.45 * r, 200, 255, 2.2 * u, mix(col, WHITE, 0.35));
  });
  for (let i = 0; i < 4; i++) { const a = rad(45 + i * 90), q: P2 = [x + Math.cos(a) * 0.42 * r, y + Math.sin(a) * 0.4 * r]; p.dot(q[0], q[1], 4.4 * u, INK); p.dot(q[0], q[1], 3.4 * u, "#d9b45a"); p.dot(q[0] - 1 * u, q[1] - 1 * u, 1.1 * u, "#fff3c0"); }
  p.dot(x, y, 7.2 * u, INK); p.dot(x, y, 6 * u, "#d9b45a");
  void th;
  return { tip: [x, y] };
});
/** a gently curved Turkic sabre (replaces the built-in straight sword); o.ang = blade direction (deg, default -80) */
reg("sword", (p, x, y, u, o) => {
  const s0 = o.side ?? 1, a = rad(o.ang ?? -80), L = 64 * u, d: P2 = [Math.cos(a) * s0, Math.sin(a)], n: P2 = [-d[1] * s0, d[0] * s0], cv = 7 * u;
  const at = (t: number, off: number): P2 => [x + d[0] * (6 * u + t * L) + n[0] * (off + cv * Math.sin(t * Math.PI * 0.9)), y + d[1] * (6 * u + t * L) + n[1] * (off + cv * Math.sin(t * Math.PI * 0.9))];
  const blade: P2[] = [];
  for (let i = 0; i <= 12; i++) blade.push(at(i / 12, 2.8 * u * (1 - 0.2 * (i / 12))));
  blade.push(at(1.04, 0));
  for (let i = 12; i >= 0; i--) blade.push(at(i / 12, -2.8 * u * (1 - 0.65 * (i / 12) ** 2)));
  shape(p, blade, "#d6dce6", o, u, "#8f98aa", 1.8);
  p.stroke(Array.from({ length: 10 }, (_, i) => at(0.05 + i * 0.08, 1 * u)), 0.9 * u, "#f6f8fc");
  p.band([[x - n[0] * 9 * u + d[0] * 5 * u, y - n[1] * 9 * u + d[1] * 5 * u], [x + n[0] * 9 * u + d[0] * 5 * u, y + n[1] * 9 * u + d[1] * 5 * u]], GOLD, 3 * u, 0.8 * u, "round");
  p.band([[x - d[0] * 9 * u, y - d[1] * 9 * u], [x + d[0] * 4 * u, y + d[1] * 4 * u]], "#5a3b2a", 3.6 * u, 0.8 * u, "round");
  p.dot(x - d[0] * 11 * u, y - d[1] * 11 * u, 3 * u, INK); p.dot(x - d[0] * 11 * u, y - d[1] * 11 * u, 2.2 * u, GOLD);
  return { tip: at(1.04, 0) };
});

// =====================================================================================================================
// SMITHING
// =====================================================================================================================
/** a copper cooking pot (degchi): a round hammered belly, a short neck, a flared lip with the tinned inside showing, a
 *  broad copper sheen and a bright highlight on the lit side; w = half the belly width (the shape holds at any size);
 *  bottom at cy + 0.6 w, lip top at cy - 0.8 w; returns the mouth */
const POT = { base: "#d0803f", sh: "#7c3a19", mid: "#ec9d60", hi: "#ffe2c4", dark: "#4e2210", tin: "#dfe1e4", line: "#8e4620" };
const potAt = (p: Pen, cx: number, cy: number, w: number, u: number, o: HeldOpt, shine = 1) => {
  const L = LT(o), th = TH(o), lx = Math.cos(L) < 0 ? -1 : 1, g = p.g, a0 = g.globalAlpha, neckY = cy - 0.6 * w;
  void u;
  const body = spline([[cx - 0.5 * w, neckY], [cx - 0.58 * w, cy - 0.46 * w], [cx - 0.97 * w, cy - 0.22 * w], [cx - 1.04 * w, cy + 0.08 * w], [cx - 0.86 * w, cy + 0.42 * w], [cx - 0.44 * w, cy + 0.6 * w],
    [cx + 0.44 * w, cy + 0.6 * w], [cx + 0.86 * w, cy + 0.42 * w], [cx + 1.04 * w, cy + 0.08 * w], [cx + 0.97 * w, cy - 0.22 * w], [cx + 0.58 * w, cy - 0.46 * w], [cx + 0.5 * w, neckY]], 5, true);
  p.gradFill(body, POT.base, POT.sh, L, 0.3);
  p.clip(body, () => {
    // the neck in shade, the shoulder ridge, a double band round the belly
    p.poly([[cx - w, neckY - 0.1 * w], [cx + w, neckY - 0.1 * w], [cx + w, cy - 0.42 * w], [cx - w, cy - 0.42 * w]], mix(POT.base, POT.sh, 0.45), 0);
    p.stroke(curve([cx - 1.02 * w, cy - 0.24 * w], [cx, cy - 0.12 * w], [cx + 1.02 * w, cy - 0.24 * w], 12), 0.035 * w, POT.line);
    p.stroke(curve([cx - 1.02 * w, cy - 0.21 * w], [cx, cy - 0.09 * w], [cx + 1.02 * w, cy - 0.21 * w], 12), 0.025 * w, POT.mid);
    for (const dy of [0.16, 0.22]) p.stroke(curve([cx - 1.05 * w, cy + dy * w], [cx, cy + (dy + 0.12) * w], [cx + 1.05 * w, cy + dy * w], 12), 0.022 * w, POT.line);
    // light bounced up into the bottom of the belly
    p.arc(cx, cy + 0.12 * w, 0.9 * w, 0.44 * w, 25, 155, 0.07 * w, mix(POT.base, POT.mid, 0.6));
    // hammer dimples
    g.globalAlpha = a0 * 0.5;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39996, rr = 0.25 + 0.68 * ((i * 0.618) % 1), dx = Math.cos(a) * rr * 0.95 * w, dy = Math.sin(a) * rr * 0.5 * w + 0.06 * w;
      p.arc(cx + dx, cy + dy, 0.05 * w, 0.035 * w, 200, 340, 0.016 * w, POT.hi);
    }
    // the copper sheen and the bright highlight on the lit side
    g.globalAlpha = a0 * 0.55 * shine;
    p.poly(spline([[cx + lx * 0.16 * w, cy - 0.38 * w], [cx + lx * 0.56 * w, cy - 0.3 * w], [cx + lx * 0.8 * w, cy + 0.06 * w], [cx + lx * 0.62 * w, cy + 0.36 * w], [cx + lx * 0.3 * w, cy + 0.06 * w]], 4, true), POT.mid, 0);
    g.globalAlpha = a0 * 0.95 * shine;
    p.poly(spline([[cx + lx * 0.5 * w, cy - 0.32 * w], [cx + lx * 0.62 * w, cy - 0.24 * w], [cx + lx * 0.7 * w, cy + 0.06 * w], [cx + lx * 0.6 * w, cy + 0.26 * w], [cx + lx * 0.54 * w, cy + 0.02 * w]], 4, true), POT.hi, 0);
    g.globalAlpha = a0;
    p.dot(cx + lx * 0.52 * w, cy - 0.3 * w, 0.045 * w, "#fff8f0");
  });
  p.inkRing(body, 0.1 * w, th, 0.38);
  // the flared lip: its rolled edge, the top, the dark mouth with the tinned rim inside, a glint
  const ly = neckY - 0.06 * w;
  p.ell(cx, ly + 0.07 * w, 0.72 * w, 0.17 * w, POT.line, 0);
  const lip = ellPts(cx, ly, 0.72 * w, 0.17 * w);
  p.gradFill(lip, POT.mid, POT.base, L, 0.4); p.inkRing(lip, 0.08 * w, th, 0.35);
  const mouth = ellPts(cx, ly - 0.01 * w, 0.53 * w, 0.105 * w);
  p.poly(mouth, POT.dark, 0);
  p.clip(mouth, () => { p.ell(cx, ly - 0.075 * w, 0.53 * w, 0.1 * w, POT.tin, 0); p.ell(cx, ly + 0.02 * w, 0.5 * w, 0.09 * w, POT.dark, 0); });
  p.inkRing(mouth, 0.045 * w, th, 0.3);
  p.arc(cx, ly, 0.66 * w, 0.14 * w, lx < 0 ? 195 : 290, lx < 0 ? 250 : 345, 0.035 * w, POT.hi);
  return [cx, ly] as P2;
};
/** a copper cooking pot in the hand; o.scale sizes it (a head-sized pot: scale ~2.6) */
reg("pot", (p, x, y, u, o) => { const sc = o.scale ?? 1; return { tip: potAt(p, x, y + 2 * u * sc, 19 * u * sc, u, o) }; });
/** the servant's tower of copper pots (big at the bottom, wobbling up past his head); k = wobble; tip = the top pot */
reg("potStack", (p, x, y, u, o) => {
  const k = o.k ?? 0, sc = o.scale ?? 1, x0 = x + (o.side ?? 1) * 17 * u * sc;
  let base = y + 4 * u * sc + 0.6 * 21 * u * sc, tip: P2 = [x0, y];
  [21, 19, 17.5, 16, 14, 12.5, 11].forEach((sz, i) => {
    const w = sz * u * sc, dx = Math.sin(i * 1.7 + k * 6) * (1.2 + i * 0.5) * u * sc, cy = base - 0.6 * w;
    tip = potAt(p, x0 + dx, cy, w, u, o, 0.85);
    base = cy - 0.68 * w;
  });
  return { tip };
});
/** the coiled cloth ring (indhoni) that seats a load on the head */
const headRing = (p: Pen, x: number, y: number, u: number, r: number) => {
  p.ell(x, y - 2.4 * u, r, 3.6 * u, "#c8283a", 1.6 * u);
  for (let i = -3; i <= 3; i++) p.stroke([[x + (i * r) / 4 - 2 * u, y - 5 * u], [x + (i * r) / 4 + 2 * u, y + 0.4 * u]], 0.9 * u, "#8f1c28");
};
/** a head load of height h (in u) shrinks to fit under the card's top edge (y = 0) with ~6 units of air */
const fitUp = (y: number, u: number, h: number) => Math.max(0.4, Math.min(1, (y - 6) / (h * u))) * u;
/** a copper water pot on the head (carry_head) */
reg("potHead", (p, x, y, u0, o) => {
  const u = fitUp(y, u0, 4 + 1.45 * 30), w = 30 * u;
  headRing(p, x, y, u, 17 * u);
  return { tip: potAt(p, x, y - 4 * u - 0.6 * w, w, u, o) };
});
/** the servant's pots stacked on his head (carry_head; the tall tower is "potStack" held in front, pose lift);
 *  k = wobble phase */
const HEAD_POTS = [26, 22.5, 19, 16];
reg("potStackHead", (p, x, y, u0, o) => {
  const k = o.k ?? 0, u = fitUp(y, u0, 4 + 1.28 * HEAD_POTS.reduce((s, v) => s + v, 0) + 0.2 * HEAD_POTS[HEAD_POTS.length - 1]);
  headRing(p, x, y, u, 17 * u);
  let top = y - 4 * u, tip: P2 = [x, y];
  HEAD_POTS.forEach((sz, i) => {
    const w = sz * u, dx = Math.sin(i * 1.7 + k * 6) * (1.4 + i * 1.1) * u, cy = top - 0.6 * w;
    tip = potAt(p, x + dx, cy, w, u, o, 0.85);
    top = cy - 0.68 * w;
  });
  return { tip };
});
/** a basket heaped with copper on the head (carry_head) */
reg("basketHead", (p, x, y, u0, o) => {
  const u = fitUp(y, u0, 4 + 2.1 * 38), s = o.side ?? 1, U = 2.1 * u;
  headRing(p, x, y, u, 17 * u);
  return PROPS.get("basket")!(p, x - s * 2 * U, y - 4 * u - 4.8 * U, U, { ...o, k: 0 });
});
/** a big silver tanka cradled in the arms like a newborn (cradle; the gold dinar: coinCradleGold); anchor = centre */
const cradleCoin = (metal: Metal): HoldDraw => (p, x, y, u, o) => {
  const r = 24 * u;
  coinDraw(p, x, y - 4 * u, r, metal, o, -1, 3);
  twinkle(p, x + 0.62 * r, y - 4 * u - 0.62 * r, 0.42 * r);
  return { tip: [x, y - 4 * u] };
};
reg("coinCradle", cradleCoin("silver"));
reg("coinCradleGold", cradleCoin("gold"));
/** the smith's hammer: ash handle, iron head; o.ang = handle direction from the grip (deg, default -90 = head up);
 *  tip = the striking face */
reg("hammer", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -90), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const b0: P2 = [x - d[0] * 8 * u, y - d[1] * 8 * u], hd: P2 = [x + d[0] * 40 * u, y + d[1] * 40 * u];
  p.band([b0, hd], "#b07a46", 4.4 * u, 1 * u, "round");
  p.stroke([lerp2(b0, hd, 0.1), lerp2(b0, hd, 0.7)], 1.2 * u, "#d9a774");
  const hw = 6 * u, hl = 13 * u, f = -s;
  const head: P2[] = [[hd[0] + n[0] * hl * f - d[0] * hw, hd[1] + n[1] * hl * f - d[1] * hw], [hd[0] - n[0] * hl * 0.75 * f - d[0] * hw * 0.8, hd[1] - n[1] * hl * 0.75 * f - d[1] * hw * 0.8],
    [hd[0] - n[0] * hl * 0.75 * f + d[0] * hw * 0.8, hd[1] - n[1] * hl * 0.75 * f + d[1] * hw * 0.8], [hd[0] + n[0] * hl * f + d[0] * hw, hd[1] + n[1] * hl * f + d[1] * hw]];
  shape(p, head, "#6f7782", o, u, "#3a3f48");
  p.stroke([[head[0][0] + d[0] * 2 * u, head[0][1] + d[1] * 2 * u], [head[1][0] + d[0] * 2 * u, head[1][1] + d[1] * 2 * u]], 1.2 * u, "#b9c0ca");
  return { tip: [(head[0][0] + head[3][0]) / 2, (head[0][1] + head[3][1]) / 2] };
});
/** the upper (punch) die in the fist: a steel rod, mushroomed top, the engraved face at the bottom; tip = the face */
reg("die", (p, x, y, u, o) => {
  const rod = [[x - 4.6 * u, y - 14 * u], [x + 4.6 * u, y - 14 * u], [x + 4.2 * u, y + 14 * u], [x - 4.2 * u, y + 14 * u]] as P2[];
  shape(p, rod, "#8d96a2", o, u, "#4a525e", 1.8);
  p.ell(x, y - 15 * u, 6.4 * u, 2.6 * u, "#a9b1bc", 1.4 * u);
  p.ell(x, y + 14 * u, 4.2 * u, 1.8 * u, "#5a626e", 1.2 * u);
  p.stroke([[x - 2 * u, y - 10 * u], [x - 2 * u, y + 10 * u]], 1 * u, "#d6dce6");
  return { tip: [x, y + 15 * u] };
});
/** the pair of dies with a copper blank between (the hook's macro): punch in the fist, blank, lower die; tip = blank */
reg("dies", (p, x, y, u, o) => {
  const low = [[x - 9 * u, y + 20 * u], [x + 9 * u, y + 20 * u], [x + 10 * u, y + 34 * u], [x - 10 * u, y + 34 * u]] as P2[];
  shape(p, low, "#7d8692", o, u, "#434a55", 1.8);
  p.ell(x, y + 20 * u, 9 * u, 2.6 * u, "#a9b1bc", 1.2 * u);
  coinDraw(p, x, y + 17.5 * u, 6.5 * u, "copper", o, -1, 7);
  const rod = [[x - 4.4 * u, y - 14 * u], [x + 4.4 * u, y - 14 * u], [x + 4 * u, y + 12 * u], [x - 4 * u, y + 12 * u]] as P2[];
  shape(p, rod, "#8d96a2", o, u, "#4a525e", 1.8);
  p.ell(x, y - 15 * u, 6 * u, 2.4 * u, "#a9b1bc", 1.3 * u);
  return { tip: [x, y + 17.5 * u] };
});
/** blacksmith tongs (two crossed iron arms), o.ang = direction (deg, default -55); k > 0 = a glowing hot coin in the
 *  jaws; tip = the jaws */
reg("tongs", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -55), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], L = 62 * u;
  const piv: P2 = [x + d[0] * 0.62 * L, y + d[1] * 0.62 * L], jaw: P2 = [x + d[0] * L, y + d[1] * L];
  for (const sg of [-1, 1]) {
    const h0: P2 = [x - d[0] * 6 * u + n[0] * sg * 3 * u, y - d[1] * 6 * u + n[1] * sg * 3 * u], j0: P2 = [jaw[0] - n[0] * sg * 2.6 * u, jaw[1] - n[1] * sg * 2.6 * u];
    p.band([h0, piv, j0], "#4a4f58", 2.4 * u, 0.8 * u, "round");
  }
  p.dot(piv[0], piv[1], 2.6 * u, INK); p.dot(piv[0], piv[1], 1.6 * u, "#9aa2ac");
  if ((o.k ?? 0) > 0) { p.ell(jaw[0], jaw[1], 6.4 * u, 6 * u, "#ff8a3a", 1.2 * u); p.ell(jaw[0], jaw[1], 3.6 * u, 3.4 * u, "#ffd27a", 0); }
  return { tip: jaw };
});
/** a long-handled shovel (workers on the copper hills); o.ang = handle direction from the grip toward the blade
 *  (deg, default 110: blade down and forward); tip = the blade edge */
reg("shovel", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang === undefined ? 110 : o.ang * s), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const top: P2 = [x - d[0] * 34 * u, y - d[1] * 34 * u], neck: P2 = [x + d[0] * 56 * u, y + d[1] * 56 * u];
  p.band([top, neck], "#b07a46", 4 * u, 1 * u, "round");
  const bw = 12 * u, bl = 24 * u, e: P2 = [neck[0] + d[0] * bl, neck[1] + d[1] * bl];
  const blade: P2[] = [[neck[0] - n[0] * bw * 0.7, neck[1] - n[1] * bw * 0.7], [neck[0] + n[0] * bw * 0.7, neck[1] + n[1] * bw * 0.7], [e[0] + n[0] * bw, e[1] + n[1] * bw], [e[0] + d[0] * 4 * u, e[1] + d[1] * 4 * u], [e[0] - n[0] * bw, e[1] - n[1] * bw]];
  shape(p, spline(blade, 3, true), "#7d8692", o, u, "#434a55");
  return { tip: [e[0] + d[0] * 4 * u, e[1] + d[1] * 4 * u] };
});
/** the horse trader's whip: a wrapped handle and a braided lash with a tassel; k = flick phase; tip = the lash end */
reg("whip", (p, x, y, u, o) => {
  const s = o.side ?? 1, k = o.k ?? 0, fl = Math.sin(k * Math.PI * 2);
  const top: P2 = [x + s * 6 * u, y - 18 * u];
  p.band([[x - s * 2 * u, y + 8 * u], top], "#5a3b2a", 3.6 * u, 0.9 * u, "round");
  for (let i = 0; i < 4; i++) { const q = lerp2([x - s * 2 * u, y + 8 * u], top, 0.15 + i * 0.2); p.stroke([[q[0] - 2.4 * u, q[1] + 1 * u], [q[0] + 2.4 * u, q[1] - 1 * u]], 0.9 * u, "#c9a46a"); }
  const lash = spline([top, [top[0] + s * (16 + 6 * fl) * u, top[1] - 16 * u], [top[0] + s * (34 + 4 * fl) * u, top[1] - 8 * u + 10 * fl * u], [top[0] + s * (46 - 6 * fl) * u, top[1] + (8 + 14 * fl) * u]], 6);
  p.stroke(lash, 2.4 * u, INK); p.stroke(lash, 1.2 * u, "#7a5236");
  const e = lash[lash.length - 1];
  p.poly([[e[0], e[1] - 1 * u], [e[0] + s * 5 * u, e[1] + 2 * u], [e[0] + s * 1 * u, e[1] + 6 * u]], "#c8283a", 0.8 * u);
  return { tip: e };
});
/** the farmer's goad: a long thin stick with a small iron point; o.ang (deg, default -78) */
reg("goad", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -78), d: P2 = [Math.cos(a) * s, Math.sin(a)];
  const b0: P2 = [x - d[0] * 30 * u, y - d[1] * 30 * u], e: P2 = [x + d[0] * 70 * u, y + d[1] * 70 * u];
  p.band([b0, e], "#9a6a3a", 2.4 * u, 0.8 * u, "round");
  p.band([e, [e[0] + d[0] * 6 * u, e[1] + d[1] * 6 * u]], "#5a626e", 2 * u, 0.6 * u, "round");
  return { tip: e };
});
/** the scribe's reed pen (qalam), its cut nib dipped in ink; tip = the nib */
reg("reedPen", (p, x, y, u, o) => {
  const s = o.side ?? 1, a: P2 = [x - s * 8 * u, y - 13 * u], e: P2 = [x + s * 9 * u, y + 10 * u];
  p.band([a, e], "#d4ae72", 2.4 * u, 0.7 * u, "round");
  p.stroke([lerp2(a, e, 0.86), e], 1.8 * u, "#241726");
  return { tip: e };
});

// =====================================================================================================================
// TODAY: school and canteen
// =====================================================================================================================
/** scissors with coloured plastic handles; k = cutting cycle (blades open and close); o.ang = blade direction (deg,
 *  default -60); tip = the blade tips */
reg("scissors", (p, x, y, u0, o) => {
  const u = u0 * 1.35, s = o.side ?? 1, a = rad(o.ang === undefined ? -60 : o.ang * s), open = rad(4 + 14 * (0.5 + 0.5 * Math.sin((o.k ?? 0) * Math.PI * 2)));
  const piv: P2 = [x + Math.cos(a) * s * 9 * u, y + Math.sin(a) * 9 * u];
  const tips: P2[] = [];
  for (const sg of [-1, 1]) {
    const b = a + sg * open, d: P2 = [Math.cos(b) * s, Math.sin(b)], e: P2 = [piv[0] + d[0] * 24 * u, piv[1] + d[1] * 24 * u];
    const n: P2 = [-d[1], d[0]];
    const blade: P2[] = [[piv[0] + n[0] * 2.6 * u, piv[1] + n[1] * 2.6 * u], e, [piv[0] - n[0] * 1.6 * u, piv[1] - n[1] * 1.6 * u]];
    p.poly(blade, "#cfd6e0", 1.4 * u);
    p.stroke([lerp2(piv, e, 0.15), lerp2(piv, e, 0.8)], 0.8 * u, "#f6f8fc");
    tips.push(e);
    const hb = a + Math.PI - sg * open * 1.4, hd: P2 = [Math.cos(hb) * s, Math.sin(hb)], hc: P2 = [piv[0] + hd[0] * 11 * u + sg * 2 * u, piv[1] + hd[1] * 11 * u];
    p.ell(hc[0], hc[1], 5.4 * u, 4.4 * u, sg < 0 ? "#e8402f" : "#2f6aa8", 1.6 * u, 0, 360, (hb * 180) / Math.PI);
    p.ell(hc[0], hc[1], 2.6 * u, 1.9 * u, "#fbf8f0", 0.8 * u, 0, 360, (hb * 180) / Math.PI);
  }
  p.dot(piv[0], piv[1], 2 * u, INK); p.dot(piv[0], piv[1], 1.2 * u, "#e8eef6");
  return { tip: lerp2(tips[0], tips[1], 0.5) };
});
const starPts = (cx: number, cy: number, r: number, wob = 0, seed = 0): P2[] => Array.from({ length: 10 }, (_, i) => {
  const a = rad(-90 + i * 36), rr = (i % 2 ? 0.44 : 1) * r * (1 + wob * Math.sin(i * 2.3 + seed));
  return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as P2;
});
/** a paper star cut by hand from a ruled notebook page (blue lines, a red margin); tip = its centre */
reg("paperStar", (p, x, y, u, o) => {
  const cx = x + (o.side ?? 1) * 2 * u, cy = y - 17 * u, r = 19.5 * u, st = R(starPts(cx, cy, r, 0.07, 3), 6, cx, cy);
  p.gradFill(st, "#fbfbf6", "#d9dbe6", LT(o), 0.45);
  p.clip(st, () => { for (let yy = cy - r; yy < cy + r; yy += 3.6 * u) p.stroke([[cx - r, yy], [cx + r, yy + 0.6 * u]], 0.6 * u, "#9fbde8"); p.stroke([[cx - 0.5 * r, cy - r], [cx - 0.45 * r, cy + r]], 0.8 * u, "#e88a8a"); });
  p.inkRing(st, 1.9 * u, TH(o), 0.3);
  return { tip: [cx, cy] };
});
/** a gold foil star sticker (#E8B930), embossed, with a glint; tip = its centre */
reg("goldStar", (p, x, y, u, o) => {
  const cx = x + (o.side ?? 1) * 1.5 * u, cy = y - 13 * u, r = 14.5 * u, st = starPts(cx, cy, r);
  p.gradFill(st, "#f2c440", "#b8862a", LT(o), 0.3);
  p.clip(st, () => { p.poly(starPts(cx, cy, 0.62 * r), "#ffd96a", 0); p.stroke([[cx - 0.6 * r, cy - 0.2 * r], [cx + 0.1 * r, cy - 0.7 * r]], 1.4 * u, "#fff4c4"); });
  p.inkRing(st, 1.8 * u, TH(o), 0.3);
  twinkle(p, cx + 0.62 * r, cy - 0.66 * r, 0.42 * r);
  return { tip: [cx, cy] };
});
/** a school notebook (brown paper cover, white label, ruled page edges); tip = the cover centre */
reg("notebook", (p, x, y, u, o) => {
  const cx = x + (o.side ?? 1) * 1 * u, cy = y - 6 * u, w = 15 * u, h = 19 * u;
  p.poly([[cx - w + 2 * u, cy - h + 2 * u], [cx + w + 2 * u, cy - h + 2 * u], [cx + w + 2 * u, cy + h + 2 * u], [cx - w + 2 * u, cy + h + 2 * u]], "#f6f6f2", 1.4 * u);
  const cover = rrect(cx - w, cy - h, cx + w, cy + h, 1.6 * u);
  shape(p, cover, "#2f6aa8", o, u, "#1d4270");
  p.clip(cover, () => { p.poly(rrect(cx - 9 * u, cy - 8 * u, cx + 9 * u, cy + 2 * u, 1 * u), "#fbfbf6", 1 * u); for (const dy of [-5, -1.5]) p.stroke([[cx - 6 * u, cy + dy * u], [cx + 6 * u, cy + dy * u]], 0.7 * u, "#9fbde8"); });
  return { tip: [cx, cy] };
});
/** the teacher's red pen; tip = the nib */
reg("redPen", (p, x, y, u, o) => {
  const s = o.side ?? 1, a: P2 = [x - s * 7 * u, y - 14 * u], e: P2 = [x + s * 7 * u, y + 11 * u];
  p.band([a, e], "#f3f3f0", 3.2 * u, 0.8 * u, "round");
  p.band([a, lerp2(a, e, 0.38)], "#d42f3a", 3.6 * u, 0.8 * u, "round");
  p.stroke([lerp2(a, e, 0.05), lerp2(a, e, 0.42)], 0.9 * u, "#d42f3a");
  p.stroke([lerp2(a, e, 0.92), e], 1.6 * u, INK);
  return { tip: e };
});
/** a samosa: golden triangle of pastry, crimped edge, blisters; tip = its centre */
reg("samosa", (p, x, y, u, o) => {
  const s = o.side ?? 1, cx = x + s * 3 * u, cy = y - 15 * u, r = 19 * u;
  const tri = R(spline([[cx, cy - r], [cx + 0.95 * r, cy + 0.62 * r], [cx - 0.95 * r, cy + 0.62 * r]], 4, true), -8 * s, cx, cy);
  shape(p, tri, "#d49a48", o, u, "#9a5e22", 2.2, 0.3);
  p.clip(tri, () => {
    for (let i = 0; i < 7; i++) { const q = lerp2([cx - 0.88 * r, cy + 0.58 * r], [cx + 0.88 * r, cy + 0.58 * r], (i + 0.5) / 7); p.arc(q[0], q[1] - 0.04 * r, 0.09 * r, 0.08 * r, 180, 360, 1 * u, "#a86a2a"); }
    for (const [dx, dy] of [[-0.2, 0.1], [0.25, -0.1], [0.05, 0.32], [-0.35, 0.4]] as [number, number][]) p.ell(cx + dx * r, cy + dy * r, 0.08 * r, 0.06 * r, "#e9b46a", 0.6 * u);
    p.stroke([[cx - 0.1 * r, cy - 0.6 * r], [cx - 0.42 * r, cy + 0.1 * r]], 1.6 * u, "#f0c27a");
  });
  return { tip: [cx, cy] };
});
/** a modern school backpack held by its top loop (navy, orange pocket, zips, straps); tip = its centre */
reg("schoolBag", (p, x, y, u, o) => {
  const cx = x, top = y + 3 * u, w = 21 * u, h = 50 * u;
  p.ell(x, y - 1 * u, 5 * u, 4 * u, null, 2.4 * u);
  const body = rrect(cx - w, top, cx + w, top + h, 9 * u);
  shape(p, body, "#2c3e6e", o, u, "#18234a");
  p.clip(body, () => {
    p.stroke([[cx - w + 4 * u, top + 9 * u], [cx + w - 4 * u, top + 9 * u]], 1 * u, "#8f9dc4");
    for (const sd of [-1, 1]) p.band([[cx + sd * 0.7 * w, top], [cx + sd * 0.8 * w, top + h]], "#1d2a52", 3.2 * u, 0.7 * u);
  });
  const pk = rrect(cx - 0.62 * w, top + 0.48 * h, cx + 0.62 * w, top + 0.92 * h, 5 * u);
  shape(p, pk, "#e8892a", o, u, "#a8561a", 1.6);
  p.stroke([[cx - 0.45 * w, top + 0.58 * h], [cx + 0.45 * w, top + 0.58 * h]], 1 * u, "#fbe2c2");
  p.dot(cx + 0.38 * w, top + 0.58 * h, 1.6 * u, "#e8eef6");
  return { tip: [cx, top + 0.5 * h] };
});

// =====================================================================================================================
// stand-alone prop cards (too big to hold): the tax point's tripod beam balance. Same shape as an animal card
// (scenes place it with kit.special(); anchor = the feet of the tripod).
// =====================================================================================================================
export const PROP_CARDS: Record<string, AnimalCard> = {
  /** the tax point's beam balance hung from a tripod of three poles, k = tilt (+ = right pan down) */
  tripod: {
    card: [700, 1000, 350, 975],
    draw: (p, o) => {
      const L = o.light ?? DEF_LIGHT, k = clamp(o.phase ?? 0, -1, 1);
      for (const [x0, x1] of [[120, 330], [580, 370], [330, 350]] as [number, number][]) p.band([[x0, 975], [x1, 120]], x0 === 330 ? "#7a5636" : "#9a6a3a", 13, 3.5, "round");
      p.band([[315, 140], [385, 140]], "#6b4a2f", 16, 3.5, "round");
      PROPS.get("tripodBalance")!(p, 350, 160, 3.2, { k, light: L, side: 1 });
      p.dot(350, 160, 12, INK);
    },
  },
};
void WHITE;
