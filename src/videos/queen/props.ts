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
import type { AnimalCard, AnimalOpts } from "./animals";
import type { Place } from "./cast";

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
// THE ROCKETS PROPS (VISUAL_REFS §1f): the Mysore iron rocket (a dull hammered iron case lashed with coir cord to a
// bamboo staff or to a straight sword, a short iron spike forward; NO fins, NO nose cones, never chrome), pennants with
// no script or emblems, slow-match, the officers' spyglass and tea, the letters (plain ruled lines: no script, no fake
// writing), the handkerchief on the sword, Congreve's Mysore case and plans, muskets, the crimson parasol, a phone.
// =====================================================================================================================
export const RK = {
  iron: "#3b3633", facet: "#55504b", rust: "#7a4a2e", cord: "#b08a55", knot: "#6e5232", bamboo: "#d6b56b", node: "#9c7a3f",
  spike: "#2b2b2e", pennant: "#e6c34a", pennantB: "#b3302e", match: "#b9a07a", ember: "#ff7a2a", brass: "#c9a043", steel: "#c9ced3",
} as const;
const unitV = (a: P2, b: P2): P2 => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
const at = (q: P2, d: P2, k: number): P2 => [q[0] + d[0] * k, q[1] + d[1] * k];
/** a straight rod from a to b of width w: a band with an ink rim, optional highlight on one side */
const rod = (p: Pen, a: P2, b: P2, w: number, col: string, u: number, hi?: string) => {
  p.band([a, b], col, w, 0.9 * u, "round");
  if (hi) { const d = unitV(a, b), n: P2 = [-d[1], d[0]]; p.stroke([at(at(a, d, w * 0.6), n, -w * 0.22), at(at(b, d, -w * 0.6), n, -w * 0.22)], w * 0.22, hi); }
};
/** the Mysore rocket: the hammered iron case from the nozzle end `back` to the closed front `front` (radius r), a short
 *  iron spike beyond the front, the coir lashing (ribs over `lash` 0..1 of its length, wound from the back), rust 0..1.
 *  Returns the nozzle (the fuse) */
export const rocketHead = (p: Pen, back: P2, front: P2, r: number, u: number, o: HeldOpt, lash = 1, rust = 0.3): P2 => {
  const d = unitV(back, front), n: P2 = [-d[1], d[0]], len = Math.hypot(front[0] - back[0], front[1] - back[1]);
  // the spike
  const sp = at(front, d, 2.4 * r);
  p.poly([at(at(front, n, 0.42 * r), d, -0.2 * r), sp, at(at(front, n, -0.42 * r), d, -0.2 * r)], RK.spike, 1 * u);
  // the case: a cylinder, rounded at the closed front
  const caseP: P2[] = [at(back, n, r), at(at(front, d, -0.5 * r), n, r)];
  for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + (Math.PI * i) / 8; caseP.push(at(at(at(front, d, -0.5 * r), d, Math.cos(t) * 0.5 * r), n, -Math.sin(t) * r)); }
  caseP.push(at(back, n, -r));
  p.gradFill(caseP, RK.iron, "#1e1b1a", LT(o), 0.3);
  p.clip(caseP, () => {
    // hammer facets and rust bloom
    for (let i = 0; i < 9; i++) { const q = at(at(back, d, len * (0.08 + i * 0.1)), n, (i % 3 - 1) * 0.45 * r); p.stroke([at(q, d, -0.12 * r), at(q, d, 0.12 * r)], 0.9 * u, RK.facet); }
    const g = p.g, a0 = g.globalAlpha;
    g.globalAlpha = a0 * clamp(rust, 0, 1);
    for (let i = 0; i < 4; i++) { const q = at(at(back, d, len * (0.15 + i * 0.22)), n, ((i * 7) % 3 - 1) * 0.4 * r); p.ell(q[0], q[1], 0.6 * r, 0.42 * r, RK.rust, 0); }
    g.globalAlpha = a0;
    p.stroke([at(at(back, n, -0.55 * r), d, 0.3 * r), at(at(front, n, -0.55 * r), d, -0.6 * r)], 1.3 * u, "#6e6863");
  });
  p.inkRing(caseP, 1.8 * u, TH(o), 0.3);
  // the nozzle: a dark ring at the open back end
  p.ell(back[0], back[1], 0.32 * r, 0.9 * r, "#141212", 1 * u, 0, 360, (Math.atan2(d[1], d[0]) * 180) / Math.PI);
  // the coir lashing: ribbed turns over the case (and whatever is lashed alongside), two knots
  const N = 9, shown = Math.round(clamp(lash, 0, 1) * N);
  for (let i = 0; i < shown; i++) {
    const q = at(back, d, len * (0.12 + (0.76 * i) / (N - 1))), w = 1.25 * r;
    p.band([at(q, n, -w), at(q, n, w)], RK.cord, 0.13 * len / 1.6, 0.7 * u, "butt");
    p.stroke([at(at(q, n, -w), d, -0.03 * len), at(at(q, n, w), d, -0.03 * len)], 0.7 * u, RK.knot);
    if (i === 1 || i === N - 2) p.dot(...at(q, n, w * 0.92), 1.9 * u, RK.knot);
  }
  return back;
};
/** a bamboo pole from a to b: dry straw, darker nodes, a highlight */
const bambooPole = (p: Pen, a: P2, b: P2, w: number, u: number) => {
  rod(p, a, b, w, RK.bamboo, u, "#ecd496");
  const d = unitV(a, b), n: P2 = [-d[1], d[0]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 34 * u; s < len - 8 * u; s += 46 * u) { const q = at(a, d, s); p.stroke([at(q, n, -w * 0.5), at(q, n, w * 0.5)], 1.6 * u, RK.node); }
};
// ---------------- the ten-foot staff: extra card room for staff-holders ----------------
/** design units of extra card above (top) and left / right of the 600 x 1000 body card while a staff-holder is drawn:
 *  staffCard()'s draw sets it, so "rocketStaff" reaches the taller card's top and "rocketFire"'s bamboo trails into the
 *  room behind him */
type Room = { top: number; left: number; right: number };
let ROOM: Room = { top: 0, left: 0, right: 0 };
/** run a drawing with the staff room set (staffCard's draw; the review sheet's previews) */
export const withStaffRoom = (room: Room, fn: () => void) => { const prev = ROOM; ROOM = room; try { fn(); } finally { ROOM = prev; } };
/** the default room: top 660 makes the staff ~1.95x a turbaned man (soles to turban top); trail 1080 (on the side the
 *  firing bamboo trails to) lets the whole firing rocket reach ~1.8x his height; side = extra room on both sides (a
 *  slanted staff: o.ang away from -90 is otherwise shortened to stay inside the card) */
export const STAFF_ROOM = { top: 660, trail: 1080, side: 0 };
type Holds = { hold?: unknown; hold2?: unknown; from?: unknown };
const holdsIn = (o: Holds | undefined, name: string, d = 0): boolean => !!o && d < 4 && (o.hold === name || o.hold2 === name || holdsIn(o.from as Holds | undefined, name, d + 1));
/** THE TEN-FOOT STAFF ("ten-foot bamboo rockets"): make the card of a character who holds "rocketStaff" (or
 *  "rocketFire") taller (wider behind him for the firing bamboo), so the staff stands ~1.9x his height (the firing rocket
 *  ~1.8x long) without clipping. Call it on the Place that act() returns (a no-op for anyone else, so a whole file or
 *  crowd of rocket men can go through it):
 *    staffCard(act(out, cam, t, { who: crowd(i, "rocket"), p, a: { hold: "rocketStaff", ... } }));
 *  The feet stay on the place point and the drawing keeps its design units, so handWorld / cardEyeWorld / cardPoint and
 *  the card's head zone keep working (mirror too: the card flips about the feet). Returns the same (mutated) Place. */
export const staffCard = (pl: Place, room: Partial<typeof STAFF_ROOM> = {}): Place => {
  const staff = holdsIn(pl.fo, "rocketStaff") || holdsIn(pl.so, "rocketStaff"), fire = holdsIn(pl.fo, "rocketFire") || holdsIn(pl.so, "rocketFire");
  if ((!staff && !fire) || pl.card) return pl;
  // "rocketFire" points forward on its hand side (o.ang default -18 deg), the bamboo trailing to the other side: a
  // profile faces screen-right in design space (bodySide passes side 1) -> room on the left; front view: the hold hand
  // is FrontOpts.side (default +1) -> left, hold2 (the other hand) -> right. A wrong guess only shortens the bamboo.
  const fs = pl.so ? 1 : (pl.fo?.hold !== "rocketFire" && pl.fo?.hold2 === "rocketFire" ? -1 : 1) * (pl.fo?.side ?? 1);
  const side = room.side ?? STAFF_ROOM.side, trail = fire ? room.trail ?? STAFF_ROOM.trail : 0;
  const top = staff ? room.top ?? STAFF_ROOM.top : 0, left = side + (fs > 0 ? trail : 0), right = side + (fs > 0 ? 0 : trail);
  const W = 600 + left + right, H = 1000 + top;
  const draw0 = pl.draw;
  pl.draw = (p) => { const g = p.g; g.save(); g.translate(left, top); withStaffRoom({ top, left, right }, () => draw0(p)); g.restore(); };
  pl.card = [W, H, 300 + left, 975 + top];
  pl.key = `staff${top}.${left}.${right}|${pl.key}`;
  const k = pl.size?.[2] ?? 0.5, k2 = Math.min(k, 4096 / Math.max(W, H));
  pl.size = [Math.ceil(W * k2), Math.ceil(H * k2), k2];
  pl.headV = 1 - ((1 - (pl.headV ?? 0.58)) * 1000 + top) / H;
  return pl;
};
/** the rocket carried as a staff (the "thousand flagpoles"), HEAD DOWN: the lashed iron head by the feet, the bamboo up
 *  through the hand to a saffron pennant with a red border (plain: no script, no emblem), a rope sling. o.ang = the
 *  staff's direction from the hand to the pennant (deg, default -90 = straight up), o.k = pennant flutter phase, o.len
 *  = length above the hand in u (default: to the top of the card: on a staffCard() card that is ~1.9x his height).
 *  tip = the nozzle (the fuse) */
reg("rocketStaff", (p, x, y, u, o) => {
  const s = o.side ?? 1, k = o.k ?? 0, a = rad(o.ang ?? -90), up: P2 = [Math.cos(a) * s, Math.sin(a)], dn: P2 = [-up[0], -up[1]];
  // the pennant at the top flies away from the body (front view: screen side s; profile, where bodySide passes a cord
  // angle: streaming back from the walker), waving with k
  const hoist = 36 * u, len = 60 * u, fly: P2 = [o.cord !== undefined ? -1 : s, 0.18];
  // the top end reaches the card's top (the staff room on a staffCard() card) but never its sides, the pennant included
  // (a slanted staff gets shorter instead of clipping)
  const mR = 12 + (fly[0] > 0 ? 64 : 6) * u, mL = 12 + (fly[0] < 0 ? 64 : 6) * u;
  const sideRoom = up[0] > 0.02 ? (600 + ROOM.right - mR - x) / up[0] : up[0] < -0.02 ? (x + ROOM.left - mL) / -up[0] : Infinity;
  const toTop = o.len !== undefined ? o.len * u : Math.max(40 * u, Math.min(sideRoom, (y - 10 + ROOM.top) / Math.max(0.25, -up[1])));
  const toGround = Math.max(40 * u, (975 - 3 * u - y) / Math.max(0.25, dn[1]));
  const top = at([x, y], up, toTop), bot = at([x, y], dn, toGround), r = 6.6 * u, n: P2 = [-up[1], up[0]];
  const front = at(bot, up, 2.4 * r), back = at(front, up, 52 * u);
  const edge = (side: number): P2[] => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, base = at(top, dn, side > 0 ? 2 * u : hoist), tipP = at(at(top, dn, hoist * 0.55), fly, len);
    const q = lerp2(base, tipP, t), wv = Math.sin((t * 1.6 - k) * Math.PI * 2) * 5 * u * t;
    return [q[0], q[1] + wv] as P2;
  });
  const flag = [...edge(1), ...edge(-1).reverse()];
  p.gradFill(flag, RK.pennantB, mul(RK.pennantB, [0.72, 0.66, 0.7]), LT(o), 0.3);
  const inner = flag.map((q, i, arr) => { const c0 = arr[Math.floor(arr.length / 2)]; return lerp2(q, [(q[0] + top[0] + c0[0]) / 3, (q[1] + top[1] + c0[1]) / 3], 0.24); });
  p.gradFill(inner, RK.pennant, mul(RK.pennant, [0.82, 0.76, 0.7]), LT(o), 0.3);
  p.inkLine(flag, 1.8 * u, TH(o));
  // the bamboo (alongside the case, lashed in with it), the rope sling, the iron head
  bambooPole(p, at(at(front, up, 6 * u), n, 0.55 * r * s), top, 7 * u, u);
  const sl = at([x, y], up, 46 * u);
  p.stroke(curve(sl, at(at(sl, dn, 16 * u), n, s * 10 * u), at(sl, dn, 30 * u), 8), 2.6 * u, INK); p.stroke(curve(sl, at(at(sl, dn, 16 * u), n, s * 10 * u), at(sl, dn, 30 * u), 8), 1.4 * u, RK.match);
  const nz = rocketHead(p, back, front, r, u, o, 1, 0.3);
  // a little red tassel at the top of the staff
  p.dot(top[0], top[1], 3.2 * u, INK); p.dot(top[0], top[1], 2.3 * u, RK.pennantB);
  return { tip: nz };
});
/** the rocket held for FIRING (head up and forward): the lashed case in the hand pointing along o.ang (deg, default
 *  -18), the bamboo trailing back behind: o.len u, or as far as the card allows (the end inside the card, resting no
 *  lower than the soles): on a staffCard() card up to 560 u, the whole rocket ~1.8x his height (the ten-foot rocket),
 *  else up to 200 u. tip = the nozzle, where the slow-match touches */
reg("rocketFire", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -18), fw: P2 = [Math.cos(a) * s, Math.sin(a)], r = 6.6 * u, n: P2 = [-fw[1], fw[0]];
  const back = at([x, y], fw, -16 * u), front = at(back, fw, 52 * u);
  const lim = (room: number, c: number) => (Math.abs(c) > 0.05 ? room / Math.abs(c) : Infinity);
  const horiz = lim(fw[0] > 0 ? back[0] + ROOM.left - 12 - 5 * u : 600 + ROOM.right - 12 - 5 * u - back[0], fw[0]);
  const vert = lim(fw[1] < 0 ? 975 - 9 * u - back[1] : back[1] + ROOM.top - 12 - 5 * u, fw[1]);
  const trail = o.len !== undefined ? o.len * u : Math.max(30 * u, Math.min(ROOM.left + ROOM.right > 0 ? 560 * u : 200 * u, horiz, vert));
  bambooPole(p, at(at(front, fw, -6 * u), n, 0.55 * r), at(at(back, fw, -trail), n, 0.55 * r), 7 * u, u);
  return { tip: rocketHead(p, back, front, r, u, o, 1, 0.3) };
});
/** the hook's SWORD-TAIL ROCKET: a straight two-edged sword (brass khanda hilt with a spike pommel), the rusty iron
 *  case lashed along the blade near the point, the point projecting as the spike. o.k = lashing progress 0..1 (the
 *  macro: the cord turns go on one by one, the loose end pulled by the other hand); o.ang = blade direction (deg,
 *  default -60). tip = the nozzle (the fuse) */
reg("swordRocket", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -60), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], L = 150 * u * (o.scale ?? 1), lash = clamp(o.k ?? 1, 0, 1);
  // the blade: wide at the guard, a fuller down the middle, a sharp point
  const b0 = at([x, y], d, 9 * u), tipP = at([x, y], d, L);
  const blade: P2[] = [at(b0, n, 4.4 * u), at(at(tipP, d, -16 * u), n, 3.4 * u), tipP, at(at(tipP, d, -16 * u), n, -3.4 * u), at(b0, n, -4.4 * u)];
  p.gradFill(blade, RK.steel, "#8f98aa", LT(o), 0.3); p.inkRing(blade, 1.6 * u, TH(o), 0.3);
  p.stroke([at(b0, d, 6 * u), at(tipP, d, -26 * u)], 1.2 * u, "#9aa2b0");
  p.stroke([at(at(b0, n, 2.6 * u), d, 4 * u), at(at(tipP, n, 1.4 * u), d, -20 * u)], 0.9 * u, "#f6f8fc");
  // the hilt: a broad brass guard with a knuckle bow, the grip, a round pommel with a short spike
  rod(p, at(at([x, y], d, 8 * u), n, -13 * u), at(at([x, y], d, 8 * u), n, 13 * u), 4.4 * u, RK.brass, u);
  p.stroke(curve(at(at([x, y], d, 8 * u), n, 12 * u), at(at([x, y], d, -2 * u), n, 15 * u), at(at([x, y], d, -14 * u), n, 4 * u), 8), 2.6 * u, INK);
  p.stroke(curve(at(at([x, y], d, 8 * u), n, 12 * u), at(at([x, y], d, -2 * u), n, 15 * u), at(at([x, y], d, -14 * u), n, 4 * u), 8), 1.4 * u, RK.brass);
  rod(p, at([x, y], d, -11 * u), at([x, y], d, 6 * u), 5 * u, "#5a3b2a", u);
  const pm = at([x, y], d, -15 * u);
  p.ell(pm[0], pm[1], 5.2 * u, 5.2 * u, RK.brass, 1.2 * u);
  p.poly([at(at(pm, n, 1.6 * u), d, -4 * u), at(pm, d, -12 * u), at(at(pm, n, -1.6 * u), d, -4 * u)], RK.brass, 1 * u);
  // the rusty case along the blade, the point beyond it is the spike
  const back = at(at([x, y], d, 0.5 * L), n, 1.5 * u), front = at(at([x, y], d, 0.82 * L), n, 1.5 * u);
  const nz = rocketHead(p, back, front, 6.8 * u, u, o, lash, 0.75);
  if (lash < 1) {
    // the loose end of the cord, pulled taut toward the other hand
    const last = at(back, unitV(back, front), Math.hypot(front[0] - back[0], front[1] - back[1]) * (0.12 + 0.76 * Math.max(0, Math.round(lash * 9) - 1) / 8));
    const pull = at(at(last, n, -26 * u), d, -10 * u);
    p.stroke([last, pull], 2.4 * u, INK); p.stroke([last, pull], 1.4 * u, RK.cord);
  }
  return { tip: nz };
});
/** slow-match: a coil of cord in the fist and the lit end held out along o.ang (deg, default -40), a glowing ember, a
 *  thread of smoke (o.k = time phase). tip = the ember (FX can add an HDR glow there) */
reg("slowMatch", (p, x, y, u0, o) => {
  const u = u0 * (o.scale ?? 1.5), s = o.side ?? 1, k = o.k ?? 0, a = rad(o.ang ?? -40), d: P2 = [Math.cos(a) * s, Math.sin(a)];
  for (let i = 0; i < 3; i++) { const pts = ellPts(x + s * (2 + i) * u, y + 13 * u + i * 2 * u, (8.5 - i) * u, (12 + i) * u, -70, 250); p.stroke(pts, 3.4 * u, INK); p.stroke(pts, 2 * u, RK.match); }
  const e = at([x, y], d, 28 * u), mid = at(at([x, y], d, 14 * u), [-d[1], d[0]], 2 * u);
  p.stroke(curve([x, y], mid, e, 8), 3.4 * u, INK); p.stroke(curve([x, y], mid, e, 8), 2 * u, RK.match);
  const sm: P2[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; sm.push([e[0] + Math.sin(t * 7 + k * Math.PI * 2) * 3 * u * t + 2 * u * t, e[1] - t * 46 * u]); }
  p.stroke(sm, 1.6 * u, "#d8d4cc");
  p.dot(e[0], e[1], 4.4 * u, "#c23a1a"); p.dot(e[0], e[1], 3.2 * u, RK.ember); p.dot(e[0], e[1], 1.8 * u, "#ffd25a"); p.dot(e[0], e[1], 0.9 * u, "#fff3c4");
  return { tip: e };
});
/** the brass SPYGLASS: the eyepiece just behind the hand, the draws and the leather-covered barrel forward along o.ang
 *  (deg, default -8); o.k = how far it is drawn out (0 shut .. 1 full, default 1). tip = the objective lens */
reg("spyglass", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -8), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], ext = clamp(o.k ?? 1, 0, 1);
  const seg = (from: P2, len: number, r: number, col: string, sh: string) => {
    const to = at(from, d, len), pts: P2[] = [at(from, n, r), at(to, n, r), at(to, n, -r), at(from, n, -r)];
    p.gradFill(pts, col, sh, LT(o), 0.3); p.inkRing(pts, 1.4 * u, TH(o), 0.3);
    p.stroke([at(at(from, n, r * 0.45), d, 1 * u), at(at(to, n, r * 0.45), d, -1 * u)], 0.9 * u, mix(col, WHITE, 0.45));
    return to;
  };
  let q = at([x, y], d, -8 * u);
  q = seg(q, 6 * u, 3.4 * u, "#a8822f", "#6e5420");
  q = seg(q, 4 * u + 16 * u * ext, 3.9 * u, RK.brass, "#86672a");
  q = seg(q, 4 * u + 18 * u * ext, 4.7 * u, RK.brass, "#86672a");
  const bar0 = q;
  q = seg(q, 34 * u, 6 * u, "#5a3b2a", "#3a2618");
  for (const t of [0, 1]) { const c0 = at(bar0, d, 34 * u * t); p.band([at(c0, n, -6.4 * u), at(c0, n, 6.4 * u)], RK.brass, 3 * u, 0.8 * u); }
  q = seg(q, 6 * u, 7 * u, RK.brass, "#86672a");
  p.ell(q[0], q[1], 2 * u, 6.2 * u, "#1d2633", 1 * u, 0, 360, (a * 180) / Math.PI * s);
  return { tip: q };
});
// ---------------- the officer's TEA (shot 6, the calm sip): cup and saucer, one per hand ----------------
// MOTION's "sip" pose: hold = "teaCup" in the main hand (heldAt C, the fist 10 u beside / 3 u below C), hold2 = "saucer"
// in the other (heldAt the saucer's centre, the fist 7 u out / 3 u below it); k 0 = cup on the saucer .. 1 = at the lips:
//   a: { pose: "sip", hold: "teaCup", hold2: "saucer", k, expr: "smug" }
// One-handed (any other pose): "teaSet" = the cup standing on its saucer.
const TEA = { china: "#fbfaf6", shade: "#d3cfdc", blue: "#3b6fa8", tea: "#8a4a24", steam: "#eceaf2" };
/** the upright porcelain cup on a frame (cx, cy) = the old teaSet cup centre: rim at cy - 13 v, foot at cy + 1.5 v, the
 *  handle on side s; steam alpha `steam`, phase k */
const cupBody = (p: Pen, cx: number, cy: number, v: number, s: number, o: HeldOpt, k: number, steam: number) => {
  const cup = spline([[cx - 9.5 * v, cy - 13 * v], [cx + 9.5 * v, cy - 13 * v], [cx + 8 * v, cy - 4 * v], [cx + 4.5 * v, cy + 1.5 * v], [cx - 4.5 * v, cy + 1.5 * v], [cx - 8 * v, cy - 4 * v]], 4, true);
  // the handle loop (low on the side: the fist grips its lower half), behind the bowl
  const hx = cx + s * 10.5 * v, hy = cy - 5.2 * v;
  p.ell(hx, hy, 4 * v, 4.6 * v, null, 3.2 * v); p.ell(hx, hy, 4 * v, 4.6 * v, null, 0); p.arc(hx, hy, 4 * v, 4.6 * v, 0, 360, 1.6 * v, TEA.china);
  p.gradFill(cup, TEA.china, TEA.shade, LT(o), 0.35);
  p.clip(cup, () => { p.stroke([[cx - 12 * v, cy - 6.5 * v], [cx + 12 * v, cy - 6.5 * v]], 2.4 * v, TEA.blue); });
  p.inkRing(cup, 1.6 * v, TH(o), 0.3);
  p.ell(cx, cy - 13 * v, 9.5 * v, 2.6 * v, TEA.tea, 1.3 * v);
  p.arc(cx, cy - 13 * v, 9.5 * v, 2.6 * v, 180, 360, 1 * v, GOLD);
  if (steam > 0.02) {
    const g = p.g, a0 = g.globalAlpha; g.globalAlpha = a0 * steam;
    for (const dx of [-3, 3]) { const sm: P2[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sm.push([cx + dx * v + Math.sin(t * 6 + k * Math.PI * 2 + dx) * 2.2 * v, cy - 16 * v - t * 22 * v]); } p.stroke(sm, 1.4 * v, TEA.steam); }
    g.globalAlpha = a0;
  }
};
/** the saucer alone: china with a blue band and a gold edge; `well` 0..1 shows the shallow grey well where the cup sat */
const saucerDraw = (p: Pen, cx: number, cy: number, v: number, o: HeldOpt, well: number) => {
  const sau = ellPts(cx, cy, 16 * v, 4.4 * v);
  p.gradFill(sau, "#f6f4ee", TEA.shade, LT(o), 0.35); p.inkRing(sau, 1.5 * v, TH(o), 0.3);
  p.arc(cx, cy, 13 * v, 3.2 * v, 0, 180, 1.1 * v, TEA.blue);
  p.arc(cx, cy, 15.4 * v, 4 * v, 180, 360, 0.9 * v, GOLD);
  if (well > 0.02) { const g = p.g, a0 = g.globalAlpha; g.globalAlpha = a0 * well; p.ell(cx, cy - 0.3 * v, 5.8 * v, 1.7 * v, "#d9d5e2", 0); g.globalAlpha = a0; }
};
/** "teaCup": the cup alone, held by its handle. The fist sits 10 u beside (screen side o.side) and 3 u below the hold
 *  point (MOTION's sip), on the handle's lower half; o.ang = the sip tilt (deg, 32 at the lips: the cup turns half of it
 *  about the fist, its mouth toward the face), o.k = the lift 0..1 (the steam fades before it reaches the eyes, the little
 *  finger lifts). tip = the rim's centre */
reg("teaCup", (p, x, y, u0, o) => {
  const v = u0 * (o.scale ?? 1.35), s = o.side ?? 1, e = clamp(o.k ?? 0, 0, 1), G: P2 = [x + s * 10 * u0, y + 3 * u0];
  const cx = G[0] - s * 11.5 * v, cy = G[1] + 0.8 * v, tilt = -s * rad(0.5 * (o.ang ?? 0));
  const g = p.g;
  g.save(); g.translate(G[0], G[1]); g.rotate(tilt); g.translate(-G[0], -G[1]);
  cupBody(p, cx, cy, v, s, o, e * 0.6, clamp(1 - e * 1.6, 0, 1));
  g.restore();
  // the little finger, raised off the handle as the cup comes up (the fist dot covers its root)
  const pk = clamp((e - 0.25) / 0.5, 0, 1);
  if (pk > 0) p.stroke(curve(G, [G[0] + s * 6 * u0, G[1] - 1 * u0], [G[0] + s * (8 + 3 * pk) * u0, G[1] - (2 + 7 * pk) * u0], 6), 2.4 * u0, INK);
  return { tip: rotPts([[cx, cy - 13 * v]], tilt, G[0], G[1])[0] };
});
/** "saucer": the saucer alone, held flat in the other hand at the chest (the fist under its near edge); o.k = how far
 *  the cup has left it (the foot ring in its well shows) */
reg("saucer", (p, x, y, u0, o) => { saucerDraw(p, x, y, u0 * (o.scale ?? 1.35), o, clamp((o.k ?? 0) * 3, 0, 1)); });
/** "teaSet": the cup standing on its saucer in one hand (steam, o.k = time). tip = the cup's rim */
reg("teaSet", (p, x, y, u0, o) => {
  const u = u0 * (o.scale ?? 1.35), s = o.side ?? 1, k = o.k ?? 0, cx = x + s * 1 * u, cy = y - 3 * u;
  saucerDraw(p, cx, cy + 3 * u, u, o, 0);
  cupBody(p, cx, cy, u, s, o, k, 1);
  return { tip: [cx, cy - 13 * u] };
});
/** a paper sheet hanging from the hands: the fingers (the hand dots) pinch its top edge, so no "face" can form from two
 *  dots over ruled lines (readability trap). Cream, a fold, a curled corner, faint plain ruled lines starting well below
 *  the hands (no script, no fake writing), an optional red wax seal; tilted a little (tilt deg) about the top centre */
const sheetDraw = (p: Pen, x: number, y: number, u: number, o: HeldOpt, w: number, top: number, bot: number, flutter: number, seal = true, tilt = -6) => {
  const T = (pts: P2[]) => R(pts, tilt, x, top);
  const sheet = T(spline([[x - w, top], [x + w, top - 0.5 * u], [x + w * 1.02, bot - 4 * u + flutter], [x + w * 0.4, bot - 1 * u - flutter], [x - w * 0.3, bot - 3 * u + flutter], [x - w * 1.02, bot - 1 * u]], 4, true));
  p.gradFill(sheet, "#f3ead4", "#d8c7a2", LT(o), 0.4);
  p.clip(sheet, () => {
    const mid = top + 0.55 * (bot - top);
    p.stroke(T([[x - w * 1.1, mid], [x + w * 1.1, mid - 1 * u]]), 1.4 * u, "#d6c6a2");
    for (let i = 0; i < 9; i++) {
      const yy = top + 18 * u + i * 5 * u; if (yy > bot - 9 * u) break;
      const x1 = x + w * (0.4 + 0.32 * ((i * 37) % 10) / 10);
      p.stroke(T([[x - w * 0.7, yy], [x1, yy]]), 0.8 * u, "#b8a78a");
    }
  });
  p.inkLine(sheet, 1.8 * u, TH(o));
  // the rolled top edge the fingers grip (so the hand dots read as fists on a roll, never as eyes)
  const roll = T([[x - w * 1.04, top - 2.6 * u], [x + w * 1.04, top - 3.1 * u], [x + w * 1.04, top + 3.4 * u], [x - w * 1.04, top + 3.9 * u]]);
  p.gradFill(roll, "#e8dcbc", "#c9b88e", LT(o), 0.35); p.poly(roll, null, 1.4 * u);
  // the curled top corner away from the hands
  const cc = T([[x + w, top - 0.5 * u], [x + w - 7 * u, top + 1 * u], [x + w - 1 * u, top + 7 * u]]);
  p.poly(cc, "#e4d6b4", 1.1 * u);
  if (seal) { const s0 = T([[x + w * 0.5, bot - 9 * u]])[0]; p.ell(s0[0], s0[1], 4.8 * u, 4.4 * u, "#b3202c", 1.1 * u); p.arc(s0[0], s0[1], 2.4 * u, 2.2 * u, 30, 320, 0.9 * u, "#7a1420"); }
};
/** Hyder's LETTER (busy reading while the British laugh): a sheet hanging from both hands at the chest (pose hold);
 *  o.k = a slight flutter. tip = the sheet's centre */
reg("letter", (p, x, y, u, o) => {
  const top = y + 1 * u, bot = y + 54 * u;
  sheetDraw(p, x, y, u, o, 21 * u, top, bot, Math.sin((o.k ?? 0) * Math.PI * 2) * 1.5 * u, false);
  return { tip: [x, (top + bot) / 2] };
});
/** Key's letter and pencil: he scribbles the verses on the back of a letter (o.k = the scribble phase: the pencil
 *  runs along the lines). tip = the pencil point */
reg("letterPencil", (p, x, y, u, o) => {
  const k = ((o.k ?? 0) % 1 + 1) % 1, top = y + 1 * u, bot = y + 46 * u;
  sheetDraw(p, x, y, u, o, 19 * u, top, bot, 0, false, -4);
  const line = Math.floor(k * 4), f = k * 4 - line, tip: P2 = [x - 13 * u + 24 * u * f, top + 15 * u + line * 5 * u + Math.sin(f * 40) * 0.8 * u];
  const end: P2 = [tip[0] + 18 * u, tip[1] + 22 * u];
  p.band([tip, end], "#c9a26a", 3 * u, 0.8 * u, "round");
  p.stroke([tip, lerp2(tip, end, 0.18)], 2.2 * u, "#e9d2a8"); p.stroke([tip, lerp2(tip, end, 0.07)], 1.6 * u, "#3a3438");
  return { tip };
});
/** Baillie's surrender: a slim straight officer's sword (gilt knuckle bow), a white HANDKERCHIEF tied at the point,
 *  flapping (o.k = the wave phase); o.ang = blade direction (deg, default -84). tip = the handkerchief */
reg("kerchiefSword", (p, x, y, u, o) => {
  const s = o.side ?? 1, k = o.k ?? 0, a = rad(o.ang ?? -84), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const tipP = at([x, y], d, 118 * u);
  // the handkerchief behind the blade's point, flapping out to the side
  const ph = k * Math.PI * 2, fs = s, wv = (t: number) => Math.sin(ph - t * 3) * 6 * u * t;
  const cloth: P2[] = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6; cloth.push(at(at(tipP, [fs, 0], 34 * u * t), [0, 1], wv(t) - 2 * u)); }
  for (let i = 6; i >= 0; i--) { const t = i / 6; cloth.push(at(at(at(tipP, [fs, 0], 32 * u * t), [0, 1], 30 * u - 4 * u * t), [0, 1], wv(t) * 1.3)); }
  const cl = spline(cloth, 3, true);
  p.gradFill(cl, "#fbfbf6", "#d6d4e0", LT(o), 0.35);
  p.clip(cl, () => { for (const t of [0.35, 0.7]) p.stroke([at(tipP, [fs, 0], 34 * u * t), at(at(tipP, [fs, 0], 32 * u * t), [0, 1], 30 * u)], 1.1 * u, "#c9c6d4"); });
  p.inkLine(cl, 1.7 * u, TH(o));
  for (let i = 1; i < 6; i++) { const q = cloth[i]; p.dot(q[0], q[1], 0.9 * u, "#c9c6d4"); }
  // the blade, the knot at the point, the gilt hilt
  const blade: P2[] = [at(at([x, y], d, 8 * u), n, 2.4 * u), at(tipP, n, 0.6 * u), at(tipP, d, 3 * u), at(tipP, n, -0.6 * u), at(at([x, y], d, 8 * u), n, -2.4 * u)];
  p.gradFill(blade, RK.steel, "#8f98aa", LT(o), 0.3); p.inkRing(blade, 1.3 * u, TH(o), 0.3);
  p.ell(tipP[0], tipP[1] + 1 * u, 3.6 * u, 3 * u, "#fbfbf6", 1 * u);
  rod(p, at([x, y], d, -9 * u), at([x, y], d, 5 * u), 4.2 * u, "#2a2428", u);
  p.ell(...at([x, y], d, 7 * u), 6 * u, 2.6 * u, GOLD, 1 * u, 0, 360, (Math.atan2(n[1], n[0]) * 180) / Math.PI);
  p.stroke(curve(at([x, y], d, 6 * u), at(at([x, y], d, -2 * u), n, 8 * u * s), at([x, y], d, -11 * u), 8), 2.4 * u, INK);
  p.stroke(curve(at([x, y], d, 6 * u), at(at([x, y], d, -2 * u), n, 8 * u * s), at([x, y], d, -11 * u), 8), 1.3 * u, GOLD);
  p.dot(...at([x, y], d, -12 * u), 2.8 * u, GOLD);
  return { tip: at(at(tipP, [fs, 0], 16 * u), [0, 1], 14 * u) };
});
/** the crimson royal PARASOL with a gold fringe (held over Hyder): the shaft from the hand up along o.ang (deg,
 *  default -90), the canopy top kept on the card (o.len = shaft length in u); o.scale sizes the canopy. tip = canopy */
reg("parasol", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -90), d: P2 = [Math.cos(a) * s, Math.sin(a)], R0 = 66 * u * (o.scale ?? 1);
  const len = o.len !== undefined ? o.len * u : Math.max(40 * u, (y - 8 - 0.6 * R0) / Math.max(0.3, -d[1]));
  const c = at([x, y], d, len);
  rod(p, at([x, y], d, -12 * u), c, 3.4 * u, "#9a2a2a", u);
  for (const t of [0.2, 0.5, 0.8]) { const q = lerp2(at([x, y], d, -12 * u), c, t); p.dot(q[0], q[1], 2.8 * u, INK); p.dot(q[0], q[1], 2 * u, GOLD); }
  drawCanopy(p, c[0], c[1], R0, u, o);
  return { tip: c };
});
/** the parasol's canopy centred at (cx, cy): a crimson dome, ribs, a scalloped hem with two gold bands and a gold
 *  fringe, a gold finial (shared with the elephant's howdah parasol) */
export const drawCanopy = (p: Pen, cx: number, cy: number, R0: number, u: number, o: HeldOpt) => {
  const crim = "#b3302e", top: P2[] = [];
  for (let i = 0; i <= 24; i++) { const t = Math.PI + (Math.PI * i) / 24; top.push([cx + Math.cos(t) * R0, cy + Math.sin(t) * 0.58 * R0]); }
  const hem: P2[] = [];
  for (let i = 0; i <= 16; i++) { const x = cx + R0 - (2 * R0 * i) / 16; hem.push([x, cy + 0.06 * R0 + (i % 2 ? 0.07 * R0 : 0)]); }
  const can = [...top, ...hem];
  p.gradFill(can, crim, "#7a1a1e", LT(o), 0.3);
  p.clip(can, () => {
    for (let i = 1; i < 8; i++) { const t = Math.PI + (Math.PI * i) / 8; p.stroke([[cx, cy - 0.58 * R0], [cx + Math.cos(t) * R0, cy + 0.06 * R0]], 1.1 * u, "#7a1a1e"); }
    p.stroke(hem.map(([x, y]) => [x, y - 0.1 * R0] as P2), 0.07 * R0, GOLD);
    p.stroke(top.map(([x, y]) => [cx + (x - cx) * 0.5, cy + (y - cy) * 0.5 - 0.02 * R0] as P2), 0.05 * R0, GOLD);
  });
  p.inkRing(can, 2 * u, TH(o), 0.35);
  for (let i = 0; i <= 20; i++) { const x = cx - R0 * 0.98 + (1.96 * R0 * i) / 20, y0 = cy + 0.08 * R0 + (i % 2 ? 0.05 * R0 : 0); p.stroke([[x, y0], [x, y0 + 0.13 * R0]], 1.5 * u, GOLD_F); }
  for (const t of [-0.75, -0.25, 0.25, 0.75]) { const x = cx + t * R0, y0 = cy + 0.12 * R0; p.dot(x, y0 + 0.16 * R0, 2.6 * u, INK); p.dot(x, y0 + 0.16 * R0, 1.8 * u, GOLD); }
  p.ell(cx, cy - 0.6 * R0, 4.2 * u, 3.6 * u, GOLD, 1.1 * u);
  p.poly([[cx - 1.6 * u, cy - 0.6 * R0 - 2 * u], [cx, cy - 0.6 * R0 - 12 * u], [cx + 1.6 * u, cy - 0.6 * R0 - 2 * u]], GOLD, 1 * u);
};
const GOLD_F = "#e3b03a";
/** Congreve's rolled PLANS: a roll of pale paper tied with a red ribbon, along o.ang (deg, default 24). tip = an end */
reg("plans", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? 24), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], r = 5.5 * u;
  const a0 = at([x, y], d, -24 * u), a1 = at([x, y], d, 24 * u);
  const roll: P2[] = [at(a0, n, r), at(a1, n, r), at(a1, n, -r), at(a0, n, -r)];
  p.gradFill(roll, "#e6ebee", "#a9b4bd", LT(o), 0.35); p.inkRing(roll, 1.5 * u, TH(o), 0.3);
  p.clip(roll, () => { for (const t of [0.2, 0.55, 0.85]) p.stroke([at(lerp2(a0, a1, t), n, -r), at(lerp2(a0, a1, t + 0.05), n, r)], 0.9 * u, "#7f95b8"); });
  p.ell(a1[0], a1[1], 2.2 * u, r, "#dfe6ea", 1.1 * u, 0, 360, (Math.atan2(d[1], d[0]) * 180) / Math.PI);
  p.arc(a1[0], a1[1], 1.2 * u, 0.55 * r, 0, 300, 0.8 * u, "#7f95b8");
  for (const t of [0.42, 0.58]) p.band([at(lerp2(a0, a1, t), n, -r - 0.5 * u), at(lerp2(a0, a1, t), n, r + 0.5 * u)], "#c8283a", 2.2 * u, 0.6 * u);
  return { tip: a1 };
});
/** Congreve unwraps the MYSORE CASE like a jewel: the rusty iron rocket (cord remnants) on a draped crimson velvet
 *  cloth in both hands (pose cradle / hold). tip = the case */
reg("mysoreTube", (p, x, y, u, o) => {
  const cloth = spline([[x - 30 * u, y - 6 * u], [x - 8 * u, y - 10 * u], [x + 28 * u, y - 8 * u], [x + 30 * u, y + 4 * u], [x + 20 * u, y + 20 * u], [x + 4 * u, y + 10 * u], [x - 12 * u, y + 22 * u], [x - 28 * u, y + 8 * u]], 4, true);
  p.gradFill(cloth, "#8e1e35", "#561021", LT(o), 0.3);
  p.clip(cloth, () => { for (const dx of [-14, 2, 16]) p.stroke([[x + dx * u, y - 4 * u], [x + (dx + 2) * u, y + 18 * u]], 1.2 * u, "#b8344f"); });
  p.inkLine(cloth, 1.8 * u, TH(o));
  for (let i = 0; i < 8; i++) { const q = lerp2([x + 30 * u, y + 4 * u], [x + 20 * u, y + 20 * u], i / 7); p.stroke([q, [q[0] + 1 * u, q[1] + 3 * u]], 1.2 * u, GOLD); }
  const back: P2 = [x - 22 * u, y - 10 * u], front: P2 = [x + 21 * u, y - 14 * u];
  const nz = rocketHead(p, back, front, 7 * u, u, o, 0.3, 0.9);
  return { tip: lerp2(nz, front, 0.5) };
});
/** the painter's stencil BRUSH: a round stubby brush with black paint, along o.ang (deg, default -70). tip = bristles */
reg("brush", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -70), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  rod(p, at([x, y], d, -16 * u), at([x, y], d, 14 * u), 3.6 * u, "#a8754a", u, "#d4a676");
  p.band([at([x, y], d, 14 * u), at([x, y], d, 19 * u)], "#b9bec8", 5.6 * u, 0.8 * u);
  const b0 = at([x, y], d, 19 * u), b1 = at([x, y], d, 31 * u);
  const tuft: P2[] = [at(b0, n, 3.6 * u), at(at(b1, n, 3 * u), d, -2 * u), b1, at(at(b1, n, -3 * u), d, -2 * u), at(b0, n, -3.6 * u)];
  p.gradFill(tuft, "#e8dcc0", "#b8a780", LT(o), 0.3);
  p.clip(tuft, () => p.poly([at(at(b0, d, 6 * u), n, 6 * u), at(at(b1, d, 3 * u), n, 6 * u), at(at(b1, d, 3 * u), n, -6 * u), at(at(b0, d, 6 * u), n, -6 * u)], "#1d1b20", 0));
  p.inkRing(tuft, 1.3 * u, TH(o), 0.3);
  return { tip: b1 };
});
/** muskets carried upright at the side (butt by the feet, o.ang = barrel direction, default -88): the Mysore matchlock
 *  (a coil of match on the stock) and the British Brown Bess (white sling, fixed bayonet). tip = the muzzle */
const musketDraw = (bess: boolean): HoldDraw => (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -88), up: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-up[1], up[0]];
  const toGround = Math.max(30 * u, (975 - 8 * u - y) / Math.max(0.3, -up[1]));
  const butt = at([x, y], up, -toGround), muz = at([x, y], up, 300 * u - toGround), wood = bess ? "#8a5a34" : "#7a5634";
  // barrel first, the stock over its lower part, bands, the lock
  rod(p, at([x, y], up, -20 * u), muz, 3.2 * u, bess ? "#9aa0aa" : "#4a4648", u, bess ? "#d6dae2" : undefined);
  const stock: P2[] = [at(butt, n, -6.5 * u), at(butt, n, 6.5 * u), at(at([x, y], up, -26 * u), n, 4 * u), at(at([x, y], up, 70 * u), n, 3 * u), at(at([x, y], up, 70 * u), n, -1.4 * u), at(at([x, y], up, -26 * u), n, -3.4 * u)];
  p.gradFill(stock, wood, mul(wood, [0.62, 0.56, 0.54]), LT(o), 0.3); p.inkRing(stock, 1.5 * u, TH(o), 0.3);
  for (const t of [40, 110, 190]) { const q = at([x, y], up, t * u - (t > 70 ? 0 : 0)); p.band([at(q, n, -3 * u), at(q, n, 3.4 * u)], bess ? "#c9a043" : "#8a8478", 2 * u, 0.6 * u); }
  const lock = at(at([x, y], up, -8 * u), n, 3 * u);
  p.poly(rrect(lock[0] - 3 * u, lock[1] - 6 * u, lock[0] + 3 * u, lock[1] + 6 * u, 1 * u), bess ? "#a9adb5" : "#5a5650", 1 * u);
  if (bess) {
    // the white sling down the outer side, the bayonet past the muzzle
    p.stroke(curve(at(at(butt, up, 34 * u), n, -6 * u), at(at([x, y], up, 40 * u), n, -12 * u), at(at([x, y], up, 150 * u), n, -3 * u), 10), 3 * u, INK);
    p.stroke(curve(at(at(butt, up, 34 * u), n, -6 * u), at(at([x, y], up, 40 * u), n, -12 * u), at(at([x, y], up, 150 * u), n, -3 * u), 10), 2 * u, "#f4f1e8");
    const bt = at(muz, up, 70 * u);
    p.poly([at(at(muz, n, 3.6 * u), up, -6 * u), at(at(muz, n, 3.6 * u), up, 4 * u), bt, at(at(muz, n, 1.2 * u), up, 4 * u)], "#c9ced3", 1 * u);
  } else {
    // the match cord coiled round the stock, the S-shaped serpentine at the lock
    for (let i = 0; i < 3; i++) { const c0 = at([x, y], up, -40 * u - i * 3 * u); p.ell(c0[0], c0[1], 7 * u, 3 * u, null, 1.4 * u); p.arc(c0[0], c0[1], 7 * u, 3 * u, 0, 360, 0.8 * u, RK.match); }
    p.stroke(curve(lock, at(at(lock, n, 6 * u), up, 6 * u), at(at(lock, n, 3 * u), up, 12 * u), 6), 1.6 * u, "#2b2b2e");
  }
  return { tip: bess ? at(muz, up, 70 * u) : muz };
};
reg("matchlock", musketDraw(false));
reg("brownBess", musketDraw(true));
/** a stadium fan's PHONE held up with its light on (the dark back to the lens, the flash). tip = the light */
reg("phone", (p, x, y, u, o) => {
  const s = o.side ?? 1, ph = rrect(x - 6.4 * u, y - 27 * u, x + 6.4 * u, y - 1 * u, 2.6 * u);
  p.gradFill(ph, "#2a2a32", "#121216", LT(o), 0.3); p.inkRing(ph, 1.3 * u, TH(o), 0.3);
  const L: P2 = [x - s * 2.4 * u, y - 22 * u];
  p.dot(L[0], L[1], 3.6 * u, "#eaf2ff"); p.dot(L[0], L[1], 2 * u, "#ffffff");
  return { tip: L };
});
/** the mahout's ANKUS: a short gilt rod with an iron hook and point (a guiding tool, held low). tip = the hook */
reg("ankus", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -55), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  rod(p, at([x, y], d, -14 * u), at([x, y], d, 34 * u), 3.4 * u, "#8a5a34", u);
  for (const t of [-8, 22]) p.band([at(at([x, y], d, t * u), n, -2.6 * u), at(at([x, y], d, t * u), n, 2.6 * u)], GOLD, 2.2 * u, 0.6 * u);
  const hd = at([x, y], d, 34 * u);
  p.stroke([hd, at(hd, d, 10 * u)], 2.6 * u, INK); p.stroke([hd, at(hd, d, 10 * u)], 1.5 * u, "#7a808a");
  const hk = curve(at(hd, d, 4 * u), at(at(hd, d, 2 * u), n, 7 * u * s), at(at(hd, d, -4 * u), n, 5 * u * s), 8);
  p.stroke(hk, 2.6 * u, INK); p.stroke(hk, 1.4 * u, "#7a808a");
  return { tip: at(hd, d, 10 * u) };
});
/** a round PALM-LEAF FAN on a short handle (the heat gag); o.k = the waving tilt phase. tip = the fan */
reg("palmFan", (p, x, y, u, o) => {
  const s = o.side ?? 1, tilt = Math.sin((o.k ?? 0) * Math.PI * 2) * 22, a = rad(-80 + tilt), d: P2 = [Math.cos(a) * s, Math.sin(a)];
  rod(p, at([x, y], d, -10 * u), at([x, y], d, 18 * u), 3 * u, "#a8854a", u);
  const c = at([x, y], d, 36 * u), leaf = ellPts(c[0], c[1], 19 * u, 17 * u, 0, 360, tilt);
  p.gradFill(leaf, "#d9c27e", "#a8904e", LT(o), 0.3);
  p.clip(leaf, () => { for (let i = 0; i < 9; i++) { const t = -Math.PI * 0.9 + (Math.PI * 1.8 * i) / 8; p.stroke([at([x, y], d, 18 * u), [c[0] + Math.cos(t + a + Math.PI / 2) * 22 * u, c[1] + Math.sin(t + a + Math.PI / 2) * 22 * u]], 0.9 * u, "#a8904e"); } });
  p.inkRing(leaf, 1.6 * u, TH(o), 0.3);
  p.arc(c[0], c[1], 17 * u, 15 * u, 0, 360, 1.6 * u, "#b3302e");
  return { tip: c };
});
/** the names of this film's hand props (the review sheet's order) */
export const ROCKET_PROPS = ["rocketStaff", "rocketFire", "swordRocket", "slowMatch", "spyglass", "teaCup", "saucer", "teaSet", "letter", "letterPencil", "kerchiefSword", "parasol",
  "plans", "mysoreTube", "brush", "matchlock", "brownBess", "phone", "ankus", "palmFan"] as const;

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

// =====================================================================================================================
// "BIRBAL'S KHICHDI": hand props and prop cards (VISUAL_REFS §3). No writing anywhere: the coins and the casket carry
// ornament only (a beaded border, a four-petal flower knot, a lozenge with dots), and none of it is a letter, a cross, a
// star, a crescent or any other emblem.
// Hand props (Act.hold): palmFan (+ palmFanPoint, palmFanLow), staff, spear, clayCup, chaiGlass, helmet, casket, mohur, mohurSq (+ phone, above).
// Prop cards (PROP_CARDS, placed with kit.special(); propCard() gives key, card, draw and the world scale): casket,
// casketPole, carryPole, slungPot, quilt, helmet, spearStuck.
// =====================================================================================================================
const BK = { straw: "#d8c58a", strawSh: "#a8904e", strawDk: "#8a7436", wood: "#5e3b26", woodSh: "#3a2216", woodHi: "#7a5236", brass: "#c9a043", brassHi: "#f0d67a", lining: "#a32b2f",
  gold: "#e8c14a", goldSh: "#b8892b", goldHi: "#fff1b0", goldLine: "#8a5a12", soot: "#2b2526", sootHi: "#4a4244", terra: "#b5553f", lid: "#8c4630", chalk: "#e9dfd0", jute: "#b08a55", knot: "#6e5232",
  clay: "#c4643c", claySh: "#8a3f24", tea: "#a8672e", glass: "#dfeaf0", helmet: "#f2c230" } as const;

/** the PALM-LEAF FAN (Birbal's, and his modern double's): a spade-shaped blade of plaited palm leaf with a bound edge
 *  on a short handle. o.k = the waving phase (the blade rocks +-22 deg), o.scale sizes it. Where it points: o.ang (deg)
 *  when a pose gives one; else `ang0`: "palmFan" stands up (-80), "palmFanPoint" lies along a pointing arm (-12: "my
 *  fire ... your lamp", shot 15), "palmFanLow" dips to the fire (38: the three slow strokes of shot 13). In PROFILE (the
 *  near hand at the chest) it points forward, clear of the face, at SideOpts.cord + 35 deg (default -25; cord 10 dips it
 *  to the fire). tip = the blade's centre. */
const fanDraw = (ang0: number): HoldDraw => (p, x, y, u0, o) => {
  const s = o.side ?? 1, u = u0 * 1.2 * (o.scale ?? 1), tilt = Math.sin((o.k ?? 0) * Math.PI * 2) * 22;
  const a = rad((o.ang ?? (o.cord !== undefined ? o.cord + 35 : ang0)) + tilt), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const P = (f: number, w: number): P2 => at(at([x, y], d, f * u), n, w * u);
  rod(p, P(-9, 0), P(17, 0), 3.2 * u, "#a8854a", u, "#d9bf86");
  const blade = spline([P(15, -5), P(22, -17), P(40, -21), P(54, -15), P(60, 0), P(54, 15), P(40, 21), P(22, 17), P(15, 5)], 5, true);
  p.gradFill(blade, BK.straw, BK.strawSh, LT(o), 0.3);
  p.clip(blade, () => {
    // the plaiting: two sets of slanting strips
    for (let i = -6; i <= 8; i++) { p.stroke([P(12 + i * 7, -24), P(26 + i * 7, 24)], 0.9 * u, BK.strawSh); p.stroke([P(26 + i * 7, -24), P(12 + i * 7, 24)], 0.9 * u, mix(BK.straw, WHITE, 0.3)); }
    p.stroke([P(15, 0), P(60, 0)], 1.5 * u, BK.strawDk);
  });
  p.stroke([...blade, blade[0]], 3 * u, BK.strawDk);
  p.inkRing(blade, 1.7 * u, TH(o), 0.3);
  for (const f of [15.5, 18.5]) p.band([P(f, -4), P(f, 4)], "#a8382e", 1.7 * u, 0.5 * u);
  return { tip: P(38, 0) };
};
reg("palmFan", fanDraw(-80));
reg("palmFanPoint", fanDraw(-12));
reg("palmFanLow", fanDraw(38));
/** a long pole in the hand, from the ground up past the grip by `up` u: the body of the staff and the spear. o.ang = its
 *  lean (deg from the grip to the top, default -88); o.len = the length below the grip in u (default: down to the ground) */
const poleDraw = (p: Pen, x: number, y: number, u: number, o: HeldOpt, up: number, col: string, hi: string): { top: P2; d: P2; n: P2 } => {
  // the butt stands on the card's ground line (design y 975) whatever the hand's height, unless o.len says otherwise
  const s = o.side ?? 1, a = rad(o.ang ?? -88), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], down = o.len ?? clamp((973 - y) / (u * Math.max(0.3, -d[1])), 20, 260);
  const top = at([x, y], d, up * u), bot = at([x, y], d, -down * u);
  rod(p, bot, top, 3.6 * u, col, u, hi);
  return { top, d, n };
};
/** the messenger's STAFF: a plain wooden staff with a brass cap (no banner, no writing). tip = the cap */
reg("staff", (p, x, y, u, o) => {
  const { top, d } = poleDraw(p, x, y, u, o, 150, "#8a5a34", "#b98a5a");
  p.band([at(top, d, -9 * u), at(top, d, 1 * u)], BK.brass, 5 * u, 0.9 * u, "round");
  p.stroke([at(top, d, -9 * u), at(top, d, -5 * u)], 1.2 * u, BK.brassHi);
  return { tip: top };
});
/** a guard's SPEAR: a bamboo shaft, a leaf-shaped iron head, a short binding. tip = the point */
reg("spear", (p, x, y, u, o) => {
  const { top, d, n } = poleDraw(p, x, y, u, o, 186, RK.bamboo, "#ecd496");
  const pt = at(top, d, 24 * u), head = spline([at(top, d, -2 * u), at(at(top, d, 8 * u), n, 5.4 * u), pt, at(at(top, d, 8 * u), n, -5.4 * u)], 4, true);
  p.gradFill(head, "#c9ced3", "#7d848c", LT(o), 0.3); p.inkRing(head, 1.3 * u, TH(o), 0.3);
  p.stroke([at(top, d, 1 * u), at(pt, d, -4 * u)], 0.9 * u, "#eef1f4");
  for (const f of [-6, -2.5]) p.band([at(at(top, d, f * u), n, -2.6 * u), at(at(top, d, f * u), n, 2.6 * u)], RK.cord, 2.2 * u, 0.5 * u);
  return { tip: pt };
});
/** a small CLAY CUP (the guest's on the charpai): o.k = the sip tilt 0..1, o.scale sizes it. tip = the rim */
reg("clayCup", (p, x, y, u0, o) => {
  const s = o.side ?? 1, u = u0 * 1.45 * (o.scale ?? 1), a = rad(-24 * s * clamp(o.k ?? 0, 0, 1)), cy = y - 6 * u;
  const Rc = (pts: P2[]) => rotPts(pts, a, x, cy);
  const cup = Rc(spline([[x - 9.5 * u, cy - 7 * u], [x + 9.5 * u, cy - 7 * u], [x + 8.4 * u, cy + 1 * u], [x + 5 * u, cy + 7.6 * u], [x - 5 * u, cy + 7.6 * u], [x - 8.4 * u, cy + 1 * u]], 4, true));
  shape(p, cup, BK.clay, o, u, BK.claySh, 1.6);
  const rim = Rc(ellPts(x, cy - 7 * u, 9.5 * u, 2.8 * u));
  p.poly(rim, "#f1e3cf", 0); p.inkRing(rim, 1.2 * u, TH(o), 0.3);
  p.poly(Rc(ellPts(x, cy - 6.7 * u, 7.4 * u, 1.7 * u)), "#e9d3a8", 0);
  p.stroke(Rc([[x - 7.6 * u, cy - 2.6 * u], [x + 7.6 * u, cy - 2.6 * u]]), 0.9 * u, BK.claySh);
  return { tip: Rc([[x, cy - 7 * u]])[0] };
});
/** today's small GLASS OF CHAI: a ribbed tumbler two-thirds full. o.k = the sip tilt 0..1. tip = the rim */
reg("chaiGlass", (p, x, y, u0, o) => {
  const s = o.side ?? 1, u = u0 * 1.3 * (o.scale ?? 1), a = rad(-28 * s * clamp(o.k ?? 0, 0, 1)), cy = y - 7 * u;
  const Rc = (pts: P2[]) => rotPts(pts, a, x, cy);
  const gl = Rc([[x - 6.6 * u, cy - 10 * u], [x + 6.6 * u, cy - 10 * u], [x + 5.2 * u, cy + 9 * u], [x - 5.2 * u, cy + 9 * u]]);
  p.poly(gl, BK.glass, 0);
  p.clip(gl, () => {
    p.poly(Rc([[x - 8 * u, cy - 4.5 * u], [x + 8 * u, cy - 4.5 * u], [x + 8 * u, cy + 10 * u], [x - 8 * u, cy + 10 * u]]), BK.tea, 0);
    for (const dx of [-3.4, 0, 3.4]) p.stroke(Rc([[x + dx * u, cy - 10 * u], [x + dx * 0.8 * u, cy + 9 * u]]), 0.7 * u, "rgba(255,255,255,0.55)");
  });
  p.inkRing(gl, 1.5 * u, TH(o), 0.3);
  return { tip: Rc([[x, cy - 10 * u]])[0] };
});
/** the site helmet's shell (a prop: held, or on the ground as PROP_CARDS.helmet) */
const helmetAt = (p: Pen, cx: number, by: number, w: number, o: HeldOpt, col: string = BK.helmet) => {
  const sh = mul(col, [0.76, 0.62, 0.5]), ht = 0.86 * w, dome: P2[] = [];
  for (let i = 0; i <= 28; i++) { const t = Math.PI * (1 + i / 28), cs = Math.cos(t), sn = Math.sin(t); dome.push([cx + w * Math.sign(cs) * Math.abs(cs) ** 0.8, by + ht * Math.sign(sn) * Math.abs(sn) ** 0.86]); }
  p.gradFill(dome, col, sh, LT(o), 0.3);
  p.clip(dome, () => { p.band([[cx, by + 4], [cx, by - ht - 4]], mix(col, WHITE, 0.32), 0.17 * w, 0.03 * w); p.arc(cx - 0.42 * w, by - 0.6 * ht, 0.2 * w, 0.22 * ht, 190, 262, 0.07 * w, mix(col, WHITE, 0.6)); });
  p.inkRing(dome, 0.1 * w, TH(o), 0.4);
  const brim = spline([[cx - 1.1 * w, by - 0.07 * w], [cx + 1.1 * w, by - 0.07 * w], [cx + 1.12 * w, by + 0.04 * w], [cx + 0.6 * w, by + 0.12 * w], [cx, by + 0.15 * w], [cx - 0.6 * w, by + 0.12 * w], [cx - 1.12 * w, by + 0.04 * w]], 4, true);
  p.gradFill(brim, mix(col, WHITE, 0.12), sh, LT(o), 0.3); p.inkRing(brim, 0.08 * w, TH(o), 0.35);
};
reg("helmet", (p, x, y, u, o) => { const w = 24 * u * (o.scale ?? 1); helmetAt(p, x, y - 2 * u, w, o); return { tip: [x, y - 0.8 * w] }; });

// ---------------- the gold: coins and the casket ----------------
/** one gold mohur of the film, face on (r = radius; square = the square kind, about one in four). ORNAMENT ONLY. Round:
 *  a beaded border, a plain raised ring, a four-petal flower knot (its petals on the diagonals, so it is a flower and not
 *  a cross). Square: a beaded border, a lozenge, a dot in each corner and one in the middle. squash = the face's y scale
 *  (coins lying in a heap), rot = its turn in degrees. */
export const mohurDraw = (p: Pen, cx: number, cy: number, r: number, square: boolean, o: HeldOpt, squash = 1, rot = 0) => {
  const X = (x: number, y: number): P2 => { const a = rad(rot), xx = x * Math.cos(a) - y * Math.sin(a), yy = x * Math.sin(a) + y * Math.cos(a); return [cx + xx * r, cy + yy * r * squash]; };
  const face: P2[] = [];
  if (square) { const k = 0.86, c = 0.2; for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]] as [number, number][]) for (let i = 0; i <= 4; i++) { const t = (Math.atan2(sy, sx) - Math.PI / 4) + ((Math.PI / 2) * i) / 4; face.push(X(sx * (k - c) + Math.cos(t) * c, sy * (k - c) + Math.sin(t) * c)); } }
  else for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2, w = 1 + 0.025 * Math.sin(t * 3 + cx); face.push(X(Math.cos(t) * w, Math.sin(t) * w)); }
  // the thick edge below, the face, a sheen
  p.poly(face.map(([x, y]) => [x, y + 0.16 * r] as P2), BK.goldSh, 0.1 * r);
  p.gradFill(face, BK.gold, BK.goldSh, LT(o), 0.45);
  p.clip(face, () => {
    const g = p.g, a0 = g.globalAlpha;
    g.globalAlpha = a0 * 0.35; p.poly([X(-0.5, -1.4), X(-0.05, -1.4), X(0.45, 1.4), X(0, 1.4)], BK.goldHi, 0); g.globalAlpha = a0;
    const line = (pts: P2[], w: number) => { p.stroke(pts.map(([x, y]) => [x - 0.02 * r, y - 0.02 * r] as P2), w * r, BK.goldHi); p.stroke(pts, w * r, BK.goldLine); };
    const dot = (x: number, y: number, rr: number) => { const q = X(x, y); p.dot(q[0] - 0.02 * r, q[1] - 0.02 * r, rr * r, BK.goldHi); p.dot(q[0], q[1], rr * r, BK.goldLine); };
    if (square) {
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { const t = -0.51 + (1.02 * i) / 3; dot(t, sd * 0.68, 0.045); dot(sd * 0.68, t, 0.045); }
      line([X(0, -0.5), X(0.5, 0), X(0, 0.5), X(-0.5, 0), X(0, -0.5)], 0.07);
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as [number, number][]) dot(sx * 0.46, sy * 0.46, 0.06);
      dot(0, 0, 0.09);
    } else {
      for (let i = 0; i < 22; i++) { const t = (i / 22) * Math.PI * 2; dot(Math.cos(t) * 0.82, Math.sin(t) * 0.82, 0.04); }
      line(Array.from({ length: 33 }, (_, i) => X(Math.cos((i / 32) * Math.PI * 2) * 0.62, Math.sin((i / 32) * Math.PI * 2) * 0.62)), 0.06);
      // the four-petal flower knot: solid almond petals on the diagonals (never rings: two rings side by side read as a figure)
      for (let k = 0; k < 4; k++) {
        const t = Math.PI / 4 + (k * Math.PI) / 2, ca = Math.cos(t), sa = Math.sin(t), pet: P2[] = [];
        for (let i = 0; i <= 10; i++) { const v = i / 10, rr = 0.1 + 0.36 * v, w = 0.13 * Math.sin(Math.PI * v) ** 0.8; pet.push(X(ca * rr - sa * w, sa * rr + ca * w)); }
        for (let i = 9; i >= 1; i--) { const v = i / 10, rr = 0.1 + 0.36 * v, w = 0.13 * Math.sin(Math.PI * v) ** 0.8; pet.push(X(ca * rr + sa * w, sa * rr - ca * w)); }
        p.poly(pet.map(([x, y]) => [x - 0.02 * r, y - 0.02 * r] as P2), BK.goldHi, 0); p.poly(pet, BK.goldLine, 0);
      }
      dot(0, 0, 0.075);
    }
  });
  p.inkRing(face, 0.12 * r, TH(o), 0.35);
};
const heldMohur = (square: boolean): HoldDraw => (p, x, y, u, o) => {
  const s = o.side ?? 1, r = 12.5 * u * (o.scale ?? 1), cx = x + s * 2 * u, cy = y - 14 * u * (o.scale ?? 1);
  mohurDraw(p, cx, cy, r, square, o, 0.94);
  twinkle(p, cx + 0.62 * r, cy - 0.62 * r, 0.45 * r);
  return { tip: [cx, cy] };
};
reg("mohur", heldMohur(false));
reg("mohurSq", heldMohur(true));
/** THE CASKET (the prize: a thousand gold mohurs weigh about 11 kg, so it is small and plainly heavy): dark wood, brass
 *  straps and corners, a plain brass hasp plate, a ring handle on each end. Centre cx, base y by, w = half width; open 0
 *  (shut) .. 1 (the barrel lid thrown back on its hinge, red lining, the coins heaped to the rim: round and a few
 *  square). No writing, no keyhole, no emblem. Returns the centre of the coins (where the gold glow sits). */
export const casketAt = (p: Pen, cx: number, by: number, w: number, o: HeldOpt, open = 0): P2 => {
  const L = LT(o), th = TH(o), h = 0.62 * w, top = by - h, k = clamp(open, 0, 1), up = Math.sin(rad(100 * k));
  const strap = (x: number, y0: number, y1: number) => { p.band([[x, y0], [x, y1]], BK.brass, 0.13 * w, 0.02 * w); p.stroke([[x - 0.03 * w, y0 + 0.03 * w], [x - 0.03 * w, y1 - 0.03 * w]], 0.022 * w, BK.brassHi); for (const y of [y0 + 0.09 * w, y1 - 0.09 * w]) p.dot(x, y, 0.028 * w, BK.goldLine); };
  // the lid thrown back: its inside (the lining) rises behind the box
  if (k > 0.08) {
    const lh = 0.74 * w * up, lid = spline([[cx - 0.98 * w, top + 0.02 * w], [cx - 1.0 * w, top - lh * 0.8], [cx - 0.8 * w, top - lh], [cx + 0.8 * w, top - lh], [cx + 1.0 * w, top - lh * 0.8], [cx + 0.98 * w, top + 0.02 * w]], 4, true);
    p.gradFill(lid, BK.wood, BK.woodSh, L, 0.3);
    p.clip(lid, () => { p.poly(spline([[cx - 0.84 * w, top + 0.04 * w], [cx - 0.86 * w, top - lh * 0.76], [cx - 0.7 * w, top - lh * 0.88], [cx + 0.7 * w, top - lh * 0.88], [cx + 0.86 * w, top - lh * 0.76], [cx + 0.84 * w, top + 0.04 * w]], 4, true), BK.lining, 0.03 * w); });
    p.inkRing(lid, 0.085 * w, th, 0.4);
  }
  // the ring handles on the ends
  for (const s of [-1, 1]) { p.arc(cx + s * 1.02 * w, by - 0.34 * w, 0.1 * w, 0.14 * w, 0, 360, 0.085 * w, INK); p.arc(cx + s * 1.02 * w, by - 0.34 * w, 0.1 * w, 0.14 * w, 0, 360, 0.045 * w, BK.brass); }
  // the box
  const box = rrect(cx - w, top, cx + w, by, 0.06 * w);
  p.gradFill(box, BK.wood, BK.woodSh, L, 0.3);
  p.clip(box, () => {
    for (const y of [0.2, 0.42, 0.64, 0.84]) p.stroke([[cx - w, top + y * h], [cx + w, top + y * h + 0.01 * w]], 0.02 * w, BK.woodHi);
    for (const s of [-1, 1]) strap(cx + s * 0.56 * w, top - 0.1 * w, by + 0.1 * w);
    for (const s of [-1, 1]) for (const y of [top, by]) p.poly([[cx + s * w, y - 0.16 * w], [cx + s * 0.82 * w, y], [cx + s * w, y + 0.16 * w], [cx + s * 1.1 * w, y]], BK.brass, 0.02 * w);
    p.band([[cx - w, by - 0.045 * w], [cx + w, by - 0.045 * w]], BK.brass, 0.07 * w, 0.02 * w);
  });
  p.inkRing(box, 0.095 * w, th, 0.42);
  let glow: P2 = [cx, top];
  if (k > 0.08) {
    // the coins: heaped above the rim. A mound, then single coins lying on it
    const mh = 0.34 * w * Math.min(1, k * 1.6);
    const mound = spline([[cx - 0.9 * w, top + 0.04 * w], [cx - 0.72 * w, top - mh * 0.7], [cx - 0.2 * w, top - mh * 1.05], [cx + 0.3 * w, top - mh * 0.95], [cx + 0.76 * w, top - mh * 0.6], [cx + 0.9 * w, top + 0.04 * w]], 5, true);
    p.gradFill(mound, BK.gold, BK.goldSh, L, 0.35); p.inkRing(mound, 0.07 * w, th, 0.35);
    const lay: [number, number, number, boolean, number][] = [[-0.6, 0.06, 0.2, false, 0], [-0.22, 0.02, 0.21, true, 12], [0.2, 0.05, 0.2, false, 0], [0.6, 0.1, 0.19, false, 0],
      [-0.42, 0.56, 0.2, false, 0], [0.02, 0.62, 0.21, false, 0], [0.44, 0.52, 0.2, true, -18], [-0.14, 1.02, 0.2, false, 0], [0.26, 0.96, 0.19, false, 0]];
    for (const [dx, dy, rr, sq, rot] of lay) mohurDraw(p, cx + dx * w, top - dy * mh + 0.03 * w, rr * w, sq, o, 0.62, rot);
    twinkle(p, cx - 0.36 * w, top - mh * 1.05, 0.13 * w); twinkle(p, cx + 0.52 * w, top - mh * 0.8, 0.1 * w);
    // the box's front rim over the coins' feet
    p.band([[cx - 0.97 * w, top + 0.045 * w], [cx + 0.97 * w, top + 0.045 * w]], BK.brass, 0.07 * w, 0.02 * w);
    glow = [cx, top - mh * 0.6];
  } else {
    // shut: the barrel lid, its straps running over, the hasp plate with its ring
    const lid = spline([[cx - 1.03 * w, top + 0.03 * w], [cx - 1.0 * w, top - 0.2 * w], [cx - 0.7 * w, top - 0.36 * w], [cx, top - 0.4 * w], [cx + 0.7 * w, top - 0.36 * w], [cx + 1.0 * w, top - 0.2 * w], [cx + 1.03 * w, top + 0.03 * w]], 4, true);
    p.gradFill(lid, mix(BK.wood, BK.woodHi, 0.5), BK.wood, L, 0.3);
    p.clip(lid, () => {
      p.stroke(curve([cx - w, top - 0.16 * w], [cx, top - 0.3 * w], [cx + w, top - 0.16 * w], 10), 0.02 * w, BK.woodHi);
      for (const s of [-1, 1]) strap(cx + s * 0.56 * w, top - 0.5 * w, top + 0.1 * w);
      p.band([[cx - 1.1 * w, top + 0.0 * w], [cx + 1.1 * w, top + 0.0 * w]], BK.brass, 0.07 * w, 0.02 * w);
    });
    p.inkRing(lid, 0.09 * w, th, 0.42);
    p.poly(rrect(cx - 0.13 * w, top - 0.08 * w, cx + 0.13 * w, top + 0.2 * w, 0.04 * w), BK.brass, 0.03 * w);
    p.arc(cx, top + 0.2 * w, 0.07 * w, 0.085 * w, 0, 360, 0.075 * w, INK); p.arc(cx, top + 0.2 * w, 0.07 * w, 0.085 * w, 0, 360, 0.04 * w, BK.brassHi);
    p.arc(cx, top - 0.44 * w, 0.09 * w, 0.07 * w, 180, 360, 0.075 * w, INK); p.arc(cx, top - 0.44 * w, 0.09 * w, 0.07 * w, 180, 360, 0.04 * w, BK.brass);
  }
  return glow;
};
/** the casket in the arms (the payment: pose "cradle" or "hold"): o.k = the lid 0 shut .. 1 open, o.scale sizes it.
 *  tip = the coins */
reg("casket", (p, x, y, u, o) => ({ tip: casketAt(p, x, y + 15 * u, 36 * u * (o.scale ?? 1), o, o.k ?? 0) }));

// ---------------- prop cards ----------------
/** a sooty round cooking pot: black belly, terracotta neck, a rolled lip with a chalk ring of dried overflow, a shallow
 *  dished lid. Centre (cx, cy), r = belly radius. face = today's builders' pot (a simple face painted in white: drawn
 *  plainly, never mocked). Never steam, bubbles or a rattling lid: nothing up here is cooking. */
const sootPot = (p: Pen, cx: number, cy: number, r: number, o: HeldOpt, face = false) => {
  const L = LT(o), th = TH(o), ny = cy - 0.78 * r;
  const body = spline([[cx - 0.52 * r, ny], [cx - 0.62 * r, ny + 0.16 * r], [cx - 0.96 * r, cy - 0.3 * r], [cx - 1.0 * r, cy + 0.1 * r], [cx - 0.8 * r, cy + 0.62 * r], [cx - 0.36 * r, cy + 0.92 * r], [cx + 0.36 * r, cy + 0.92 * r],
    [cx + 0.8 * r, cy + 0.62 * r], [cx + 1.0 * r, cy + 0.1 * r], [cx + 0.96 * r, cy - 0.3 * r], [cx + 0.62 * r, ny + 0.16 * r], [cx + 0.52 * r, ny]], 5, true);
  p.gradFill(body, BK.sootHi, BK.soot, L, 0.2);
  p.clip(body, () => {
    // terracotta shows at the neck and shoulder, the soot climbs the belly in tongues
    p.poly([[cx - 2 * r, ny - 0.2 * r], [cx + 2 * r, ny - 0.2 * r], [cx + 2 * r, cy - 0.34 * r], [cx - 2 * r, cy - 0.34 * r]], BK.terra, 0);
    const edge: P2[] = [[cx - 2 * r, cy - 0.3 * r]];
    for (let i = 0; i <= 12; i++) edge.push([cx - 1.1 * r + (2.2 * r * i) / 12, cy - (0.34 + (i % 2 ? 0.16 : 0.02) + 0.05 * Math.sin(i * 1.7)) * r]);
    edge.push([cx + 2 * r, cy - 0.3 * r], [cx + 2 * r, cy + 2 * r], [cx - 2 * r, cy + 2 * r]);
    p.gradFill(edge, BK.sootHi, BK.soot, L, 0.2);
    p.arc(cx - 0.3 * r, cy + 0.05 * r, 0.56 * r, 0.6 * r, 150, 215, 0.06 * r, mix(BK.sootHi, WHITE, 0.14));
    if (face) {
      for (const s of [-1, 1]) { p.ell(cx + s * 0.34 * r, cy + 0.02 * r, 0.15 * r, 0.19 * r, "#f4f1ea", 0); p.dot(cx + s * 0.34 * r, cy + 0.05 * r, 0.07 * r, BK.soot); }
      p.stroke(curve([cx - 0.4 * r, cy + 0.44 * r], [cx, cy + 0.62 * r], [cx + 0.4 * r, cy + 0.44 * r], 10), 0.07 * r, "#f4f1ea");
      for (const s of [-1, 1]) p.stroke([[cx + s * 0.16 * r, cy - 0.28 * r], [cx + s * 0.52 * r, cy - 0.36 * r]], 0.06 * r, "#f4f1ea");
    }
  });
  p.inkRing(body, 0.07 * r, th, 0.42);
  const lip = ellPts(cx, ny, 0.66 * r, 0.13 * r);
  p.gradFill(lip, BK.terra, mul(BK.terra, [0.66, 0.6, 0.62]), L, 0.3); p.inkRing(lip, 0.055 * r, th, 0.35);
  p.stroke(ellPts(cx, ny + 0.02 * r, 0.6 * r, 0.1 * r, 20, 160), 0.05 * r, BK.chalk);
  const lid = spline([[cx - 0.5 * r, ny - 0.02 * r], [cx - 0.3 * r, ny - 0.15 * r], [cx, ny - 0.19 * r], [cx + 0.3 * r, ny - 0.15 * r], [cx + 0.5 * r, ny - 0.02 * r], [cx, ny + 0.05 * r]], 4, true);
  p.gradFill(lid, BK.lid, mul(BK.lid, [0.66, 0.6, 0.62]), L, 0.3); p.inkRing(lid, 0.05 * r, th, 0.35);
  p.ell(cx, ny - 0.21 * r, 0.085 * r, 0.06 * r, BK.lid, 0.035 * r);
};
/** a rope (jute): a band with slanting ply marks */
const rope = (p: Pen, pts: P2[], w: number) => {
  p.band(pts, BK.jute, w, w * 0.28, "round");
  let acc = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += l; if (acc > w * 1.6) { acc = 0; const d = unitV(a, b), n: P2 = [-d[1], d[0]]; p.stroke([at(at(b, n, -w * 0.4), d, -w * 0.3), at(at(b, n, w * 0.4), d, w * 0.3)], w * 0.16, BK.knot); } }
};
/** the casket slung under a carrying pole (the two bearers' load) or the bare pole and its sling. The pole lies level
 *  at shoulder height, (cx, py) its middle, half its length hl; drop = how far the casket hangs below it */
const poleLoad = (p: Pen, cx: number, py: number, hl: number, o: HeldOpt, load: boolean, open: number, drop: number, w: number) => {
  const u = hl / 190;
  bambooPole(p, [cx - hl, py], [cx + hl, py], 22, u);
  for (const s of [-1, 1]) p.band([[cx + s * (hl - 8), py - 13], [cx + s * (hl - 8), py + 13]], BK.jute, 9, 2.4);
  if (!load) { rope(p, curve([cx - 60, py], [cx, py + 150], [cx + 60, py], 16), 9); return; }
  const top = py + drop - 0.62 * w;
  for (const s of [-1, 1]) { rope(p, [[cx + s * 26, py - 4], [cx + s * 0.62 * w, top - 0.3 * w], [cx + s * 0.9 * w, top + 0.3 * w]], 9); rope(p, [[cx + s * 26, py - 4], [cx + s * 0.2 * w, top - 0.36 * w]], 7); }
  casketAt(p, cx, py + drop, w, o, open);
  rope(p, curve([cx - 0.98 * w, py + drop - 0.2 * w], [cx, py + drop + 0.16 * w], [cx + 0.98 * w, py + drop - 0.2 * w], 16), 9);
  p.ell(cx, py, 30, 18, BK.jute, 5); p.stroke([[cx - 18, py - 6], [cx + 16, py + 7]], 3.4, BK.knot);
};
const HO = (o: AnimalOpts): HeldOpt => ({ light: o.light ?? DEF_LIGHT });
Object.assign(PROP_CARDS, {
  /** the casket on its own (on the draped stand, in the courtyard): o.phase = the lid, 0 shut .. 1 open. 400 design
   *  units wide = 0.5 m (cartoon scale) */
  casket: { card: [520, 620, 260, 600], draw: (p, o) => { casketAt(p, 260, 596, 200, HO(o), o.phase ?? 0); } },
  /** the casket slung on its carrying pole; the pole's ends rest on the two bearers' shoulders (1.9 m apart, 1.28 m up).
   *  o.phase = the lid, o.trunk = how far the casket has been lowered (0 = hanging close under the pole .. 1) */
  casketPole: { card: [1000, 760, 500, 740], draw: (p, o) => { poleLoad(p, 500, 148, 440, HO(o), true, o.phase ?? 0, 290 + 250 * clamp(o.trunk ?? 0, 0, 1), 116); } },
  /** the bare carrying pole with its empty sling (after the casket is set down) */
  carryPole: { card: [1000, 760, 500, 740], draw: (p, o) => { poleLoad(p, 500, 148, 440, HO(o), false, 0, 0, 116); } },
  /** THE POT in its rope sling, for close views (the set's 3D pot is the master's): anchor = the pot's CENTRE (the set's
   *  potHang point), the cords rise 1.2 m to their ring. 0.85 m across. o.phase = sway -1..1; o.expr "face" = today's
   *  builders' pot with its plain white painted face */
  slungPot: { card: [760, 1100, 380, 760], draw: (p, o) => {
    const cx = 380, cy = 760, r = 197, ho = HO(o), sw = rad(3.2 * clamp(o.phase ?? 0, -1, 1)), K: P2 = [cx, 150];
    const Rs = (pts: P2[]) => rotPts(pts, sw, K[0], K[1]);
    const g = p.g; g.save(); g.translate(K[0], K[1]); g.rotate(sw); g.translate(-K[0], -K[1]);
    // the far cords, the pot, then the near cords and the net round the belly
    for (const s of [-0.5, 0.5]) rope(p, [K, [cx + s * 1.1 * r, cy - 0.72 * r]], 10);
    sootPot(p, cx, cy, r, ho, o.expr === "face");
    const ring = (y: number, hw: number, sag: number) => curve([cx - hw, y], [cx, y + sag], [cx + hw, y], 18);
    for (const s of [-1, -0.34, 0.34, 1]) rope(p, [K, [cx + s * 0.6 * r, cy - 0.8 * r], [cx + s * 0.98 * r, cy - 0.16 * r]], 12);
    rope(p, ring(cy - 0.74 * r, 0.64 * r, 0.14 * r), 12);
    rope(p, ring(cy - 0.14 * r, 1.0 * r, 0.24 * r), 12);
    for (const s of [-1, -0.34, 0.34, 1]) { rope(p, [[cx + s * 0.98 * r, cy - 0.12 * r], [cx + (s + (s < 0 ? 0.33 : -0.33)) * 0.72 * r, cy + 0.62 * r], [cx, cy + 1.02 * r]], 11); }
    for (const s of [-1, -0.34, 0.34, 1]) { const q: P2 = [cx + s * 0.98 * r, cy - 0.12 * r + 0.24 * r * (1 - s * s)]; p.dot(q[0], q[1], 13, INK); p.dot(q[0], q[1], 9, BK.knot); }
    p.ell(cx, cy + 1.04 * r, 20, 16, BK.jute, 5);
    for (const dx of [-12, -4, 4, 12]) p.stroke([[cx + dx * 0.6, cy + 1.08 * r], [cx + dx, cy + 1.3 * r]], 4.4, BK.jute);
    p.ell(K[0], K[1], 24, 20, BK.jute, 6); p.stroke([[K[0] - 14, K[1] - 5], [K[0] + 12, K[1] + 7]], 3.6, BK.knot);
    g.restore();
    void Rs;
  } },
  /** a folded winter quilt (on the charpai): stitched diamonds, a border, 1.2 m wide */
  quilt: { card: [640, 330, 320, 310], draw: (p, o) => {
    const L = o.light ?? DEF_LIGHT, th = thickAngle(L), col = o.blanket ?? "#a8563f", st = mix(col, INK, 0.3);
    for (const [y, w, c] of [[306, 280, mul(col, [0.82, 0.8, 0.86])], [240, 268, col]] as [number, number, string][]) {
      const q = spline([[320 - w, y], [320 - w - 14, y - 44], [320 - w + 8, y - 96], [320, y - 104], [320 + w - 8, y - 96], [320 + w + 14, y - 44], [320 + w, y]], 4, true);
      p.gradFill(q, c, mul(c, [0.7, 0.66, 0.72]), L, 0.3);
      p.clip(q, () => { for (let d = -400; d < 1000; d += 44) { p.stroke([[d, y - 110], [d + 110, y]], 3.4, st); p.stroke([[d + 110, y - 110], [d, y]], 3.4, st); } p.stroke([[320 - w - 20, y - 12], [320 + w + 20, y - 12]], 16, "#e6cf9a"); });
      p.inkRing(q, 9, th, 0.4);
    }
  } },
  /** the site helmet lying on the ground, 0.3 m wide */
  helmet: { card: [360, 260, 180, 240], draw: (p, o) => { helmetAt(p, 180, 216, 140, HO(o)); } },
  /** a guard's spear stuck upright in the sand, 1.9 m tall */
  spearStuck: { card: [200, 1020, 100, 1000], draw: (p, o) => { PROPS.get("spear")!(p, 100, 620, 2.36, { light: o.light ?? DEF_LIGHT, side: 1, ang: -89, len: 161 }); } },
} satisfies Record<string, AnimalCard>);
/** world scale of each prop card of this film (kit.special()'s `s`): the drawing's design units -> its real size */
export const PROP_S: Record<string, number> = { casket: 0.5 / (400 * 0.00216), casketPole: 1.9 / (880 * 0.00216), carryPole: 1.9 / (880 * 0.00216), slungPot: 1, quilt: 1.2 / (560 * 0.00216), helmet: 0.3 / (280 * 0.00216), spearStuck: 1 };
/** everything kit.special() needs for a prop card: special(cam, c.key, c.card, c.draw, x, y, z, c.s) */
export const propCard = (name: string, o: AnimalOpts = {}) => {
  const A = PROP_CARDS[name];
  return { key: `prop|${name}|${JSON.stringify(o)}`, card: A.card, draw: (p: Pen) => A.draw(p, o), s: PROP_S[name] ?? 1 };
};
/** the hand props and the prop cards of this film (the review sheet's order) */
export const BIRBAL_PROPS = ["palmFan", "palmFanPoint", "palmFanLow", "staff", "spear", "clayCup", "chaiGlass", "helmet", "phone", "casket", "mohur", "mohurSq"] as const;
export const BIRBAL_CARDS = ["casket", "casketPole", "carryPole", "slungPot", "quilt", "helmet", "spearStuck"] as const;

// =====================================================================================================================
// "THE QUEEN HAD A MOUSTACHE" (CAST): hand props and prop cards. No writing anywhere (no labels, no brands).
// Hand props (Act.hold): fingerL (the finger-frame's L, pose "fingerframe" uses it), razor, latherBowl, looseStache
// (o.ang = its tilt), tin (o.k = lid open 0..1), tiara, cupSaucer, steamCup (o.k = steam phase), paperCrown, foilSword
// (+ phone, above).
// Prop cards (PROP_CARDS, propCard(name, {phase}) for kit.special()): looseStacheCard (phase = flutter cycle, anchor =
// its centre: float it down like a feather), tiaraCushion, foldedSari (with the pearl choker on it: the empty throne),
// cupTower (phase = 1 / 6 / 12 cups), harmonium, tabla; picture-bubble images (512 x 512, anchor = the centre):
// goldHeap, garland, stacheFamily (a row of men, each moustache smaller, the cook's the smallest at the right end).
// =====================================================================================================================
const QP = { brass: "#d6a542", brassSh: "#9a6a22", brassHi: "#f6d98a", steel: "#dfe4ea", steelSh: "#8e97a6", horn: "#3b2a24", lather: "#fbfbf7",
  hair: "#231a26", tin: "#b9c0c9", tinSh: "#7c8592", pearl: "#fbf6ec", gold: "#e8c14a", goldSh: "#b8892b", goldHi: "#fff1b0", red: "#c8283a",
  velvet: "#8e2449", velvetSh: "#5e1630", china: "#f6f1e8", chinaSh: "#c9bfae", tea: "#a8672e", wood: "#7a5236", woodSh: "#3e2a1a", woodHi: "#9a6e46",
  skin: "#f5cfa8", paper: "#f3c63a", foil: "#e3e8ef", foilSh: "#97a1b0", sari: "#2f7d6a", sariB: "#d9a826", key: "#f7f3ea", reed: "#b8412f",
  marigold: "#ff9a1f", rose: "#d8263d", jasmine: "#fbf7ea", leaf: "#3f8f3a", turban: "#c8283a" } as const;
const lowerHalf = (cx: number, cy: number, w: number, h: number, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => [cx + w * Math.cos((Math.PI * i) / n), cy + h * Math.sin((Math.PI * i) / n)] as P2);
/** the loose moustache: a small neat one (the cook's), centre (x, y), tilt deg */
const stacheAt = (p: Pen, x: number, y: number, u: number, deg: number, col: string, size = 1) => {
  for (const s of [-1, 1]) {
    const half = spline(([[0.4, -1.6], [6, -2.6], [11.5, -2], [14.5, -4.2], [12.5, 1.2], [6, 2.6], [0.4, 2]] as P2[]).map(([a, b]) => [x + s * a * u * size, y + b * u * size] as P2), 4, true);
    p.poly(rotPts(half, rad(deg), x, y), col, 1.2 * u);
  }
};
reg("fingerL", (p, x, y, u, o) => {
  // thumb and forefinger in an L: the top corner's finger points in and its thumb down; the bottom corner's thumb up
  const s = o.side ?? 1, vy = (o.ang ?? 0) < 90 ? 1 : -1;
  const F: P2[] = [[x, y], [x - s * 14 * u, y]], Th: P2[] = [[x, y], [x, y + vy * 10 * u]];
  for (const L of [F, Th]) p.stroke(L, 6.6 * u, INK);
  for (const L of [F, Th]) p.stroke(L, 4.4 * u, QP.skin);
  return { tip: F[1] };
});
reg("razor", (p, x, y, u0, o) => {
  // the barber's open cut-throat razor: a dark horn handle behind the hand, the steel blade ahead along o.ang
  const s = o.side ?? 1, u = u0 * 1.2 * (o.scale ?? 1), a = rad(o.ang ?? 0), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const at = (t: number, w: number): P2 => [x + d[0] * t * u + n[0] * w * u, y + d[1] * t * u + n[1] * w * u];
  shape(p, [at(-12, -2), at(2, -2.2), at(2, 2.2), at(-12, 2)], QP.horn, o, u, "#22160f", 1.6);
  shape(p, [at(1, -2.6), at(18, -2.8), at(20.5, -0.8), at(19.5, 3.8), at(3, 3.8)], QP.steel, o, u, QP.steelSh, 1.6, 0.4);
  p.stroke([at(4, 3), at(19, 2.9)], 0.8 * u, WHITE);
  const pv = at(1.5, 0); p.dot(pv[0], pv[1], 1.3 * u, QP.brass);
  return { tip: at(19.5, 3.2) };
});
reg("latherBowl", (p, x, y, u0, o) => {
  // a brass bowl heaped with white lather, held from below
  const u = u0 * 1.25 * (o.scale ?? 1), ty = y - 6 * u, w = 15 * u, h = 10 * u;
  p.ell(x, ty, w, 2.6 * u, QP.brassSh, 1.2 * u);
  const blobs: [number, number, number][] = [[-8, -2, 5], [0, -5, 6.5], [8, -2, 5], [-3, -9, 4], [4, -10, 4.2]];
  for (const [dx, dy, r] of blobs) p.ell(x + dx * u, ty + dy * u, r * u, r * 0.85 * u, QP.lather, 1.4 * u);
  for (const [dx, dy, r] of blobs) p.ell(x + dx * u, ty + dy * u, r * 0.78 * u, r * 0.62 * u, QP.lather, 0);
  shape(p, lowerHalf(x, ty, w, h), QP.brass, o, u, QP.brassSh, 1.8);
  p.stroke([[x - w + 2 * u, ty + 1.2 * u], [x + w - 2 * u, ty + 1.2 * u]], 1.2 * u, QP.brassHi);
  return { tip: [x, ty - 10 * u] };
});
reg("looseStache", (p, x, y, u0, o) => {
  const u = u0 * 1.5 * (o.scale ?? 1);
  stacheAt(p, x, y - 4 * u, u, o.ang ?? 0, QP.hair);
  return { tip: [x, y - 4 * u] };
});
reg("tin", (p, x, y, u0, o) => {
  // a small round tin; the lid lifts and tips open with o.k (the moustache goes in it)
  const s = o.side ?? 1, u = u0 * 1.2 * (o.scale ?? 1), k = clamp(o.k ?? 0, 0, 1), w = 8 * u, top = y - 5 * u, h = 7 * u;
  shape(p, [[x - w, top], [x + w, top], ...lowerHalf(x, top + h, w, 2.4 * u).slice(0)], QP.tin, o, u, QP.tinSh, 1.5, 0.4);
  p.ell(x, top, w, 2.2 * u, mix(QP.tin, INK, 0.45), 1.2 * u);
  const lid = rotPts([[x - w - 0.8 * u, top - 0.6 * u], [x + w + 0.8 * u, top - 0.6 * u], [x + w + 0.8 * u, top - 3.4 * u], [x - w - 0.8 * u, top - 3.4 * u]], rad(-38 * k * s), x - s * (w + 0.8 * u), top);
  shape(p, lid.map(([a, b]) => [a, b - 5 * u * k] as P2), mix(QP.tin, WHITE, 0.2), o, u, QP.tinSh, 1.5, 0.4);
  return { tip: [x, top] };
});
/** a small stage tiara: a gold band rising to five points, pearls on the points, a red stone in the middle */
const tiaraAt = (p: Pen, x: number, y: number, u: number, o: HeldOpt) => {
  const pts: P2[] = [[x - 14 * u, y]];
  ([[-14, -3], [-10, -2], [-7, -7], [-4, -3.4], [0, -10], [4, -3.4], [7, -7], [10, -2], [14, -3]] as P2[]).forEach(([a, b]) => pts.push([x + a * u, y + b * u]));
  pts.push([x + 14 * u, y], [x, y + 2 * u]);
  shape(p, pts, QP.gold, o, u, QP.goldSh, 1.4, 0.35);
  for (const [a, b] of [[-7, -7], [0, -10], [7, -7], [-14, -3], [14, -3]] as P2[]) { p.dot(x + a * u, y + b * u, 1.8 * u, INK); p.dot(x + a * u, y + b * u, 1.3 * u, QP.pearl); }
  p.dot(x, y - 2.5 * u, 2.2 * u, INK); p.dot(x, y - 2.5 * u, 1.6 * u, QP.red);
};
reg("tiara", (p, x, y, u0, o) => { const u = u0 * 1.3 * (o.scale ?? 1); tiaraAt(p, x, y - 4 * u, u, o); return { tip: [x, y - 14 * u] }; });
/** a china cup on its saucer (the tea shop's), optional steam */
const cupAt = (p: Pen, x: number, y: number, u: number, o: HeldOpt, steam: number | null) => {
  const s = o.side ?? 1;
  p.ell(x, y, 13 * u, 3 * u, QP.china, 1.4 * u);
  p.arc(x + s * 8.4 * u, y - 8 * u, 3.6 * u, 3.4 * u, -100, 100, 2.6 * u, INK);
  p.arc(x + s * 8.4 * u, y - 8 * u, 3.6 * u, 3.4 * u, -100, 100, 1.2 * u, QP.china);
  shape(p, [[x - 8 * u, y - 12 * u], [x + 8 * u, y - 12 * u], [x + 6.5 * u, y - 3 * u], [x + 3 * u, y - 1.2 * u], [x - 3 * u, y - 1.2 * u], [x - 6.5 * u, y - 3 * u]], QP.china, o, u, QP.chinaSh, 1.5, 0.4);
  p.ell(x, y - 12 * u, 8 * u, 1.8 * u, QP.tea, 1.1 * u);
  if (steam !== null) for (const i of [-1, 0, 1]) {
    const ph = steam * Math.PI * 2 + i * 1.7;
    p.stroke(Array.from({ length: 7 }, (_, j) => [x + i * 3.5 * u + 2.4 * u * Math.sin(ph + j * 0.9), y - 15 * u - j * 2.6 * u] as P2), 1.5 * u, "rgba(255,255,255,0.75)");
  }
  return [x, y - 12 * u] as P2;
};
reg("cupSaucer", (p, x, y, u0, o) => ({ tip: cupAt(p, x, y + 2 * u0, u0 * 1.2 * (o.scale ?? 1), o, null) }));
reg("steamCup", (p, x, y, u0, o) => ({ tip: cupAt(p, x, y + 2 * u0, u0 * 1.2 * (o.scale ?? 1), o, o.k ?? 0) }));
/** the child's paper crown, held */
const paperCrownAt = (p: Pen, x: number, y: number, u: number, o: HeldOpt) => {
  const pts: P2[] = [[x - 14 * u, y]];
  for (let i = 0; i <= 8; i++) pts.push([x - 14 * u + 3.5 * i * u, y - (i % 2 === 0 ? 11 : 5) * u]);
  pts.push([x + 14 * u, y]);
  shape(p, pts, QP.paper, o, u, mul(QP.paper, [0.82, 0.72, 0.5]), 1.5);
  for (const a of [-7, 0, 7]) { p.dot(x + a * u, y - 3 * u, 1.9 * u, INK); p.dot(x + a * u, y - 3 * u, 1.4 * u, a ? QP.red : "#2f9a5a"); }
};
reg("paperCrown", (p, x, y, u0, o) => { const u = u0 * 1.2 * (o.scale ?? 1); paperCrownAt(p, x, y - 2 * u, u, o); return { tip: [x, y - 13 * u] }; });
reg("foilSword", (p, x, y, u0, o) => {
  // a cardboard sword wrapped in kitchen foil: crinkle lines on the blade, a taped grip
  const s = o.side ?? 1, u = u0 * 1.2 * (o.scale ?? 1), a = rad(o.ang ?? -60), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]];
  const at = (t: number, w: number): P2 => [x + d[0] * t * u + n[0] * w * u, y + d[1] * t * u + n[1] * w * u];
  shape(p, [at(4, -3), at(40, -2.6), at(46, 0), at(40, 2.6), at(4, 3)], QP.foil, o, u, QP.foilSh, 1.6, 0.4);
  for (const t of [10, 17, 25, 33]) p.stroke([at(t, -2.4), at(t + 2.5, 0.4), at(t + 1, 2.4)], 0.7 * u, QP.foilSh);
  shape(p, [at(3, -7), at(5, -7), at(5, 7), at(3, 7)], QP.foil, o, u, QP.foilSh, 1.4, 0.4);
  shape(p, [at(-8, -2), at(3, -2), at(3, 2), at(-8, 2)], "#4a6fb0", o, u, "#2c4677", 1.4);
  return { tip: at(46, 0) };
});
/** the father's WALKING STICK: dark polished wood, the butt on the card's ground line (like "staff"), a crook handle
 *  curling forward over the hand (o.side). tip = the crook (the stick swings to point: ang ~ -20) */
reg("walkingStick", (p, x, y, u, o) => {
  const s = o.side ?? 1, { top, d, n } = poleDraw(p, x, y, u, o, 7, "#4a2f22", "#7d5640");
  const c0 = at(top, d, 2 * u), c1 = [c0[0] + d[0] * 8 * u + n[0] * s * 5 * u, c0[1] + d[1] * 8 * u + n[1] * s * 5 * u] as P2;
  const c2 = [c0[0] + d[0] * 4 * u + n[0] * s * 13 * u, c0[1] + d[1] * 4 * u + n[1] * s * 13 * u] as P2;
  p.band(curve(top, c1, c2, 10), "#4a2f22", 3.6 * u, u, "round");
  p.stroke(curve(top, c1, c2, 10), 0.9 * u, "#7d5640");
  return { tip: c2 };
});
/** CAST-2: the walking stick POINTING: held near the crook, the shaft thrust FORWARD along ang (default -12: ahead and a
 *  little up; o.side = the facing), len = shaft length ahead of the hand in u (default 150). tip = the ferrule */
reg("stickPoint", (p, x, y, u, o) => {
  const s = o.side ?? 1, a = rad(o.ang ?? -12), d: P2 = [Math.cos(a) * s, Math.sin(a)], n: P2 = [-d[1], d[0]], len = o.len ?? 150;
  const tip = at([x, y], d, len * u), butt = at([x, y], d, -9 * u);
  rod(p, butt, tip, 3.6 * u, "#4a2f22", u, "#7d5640");
  p.band([at(tip, d, -5 * u), tip], "#b9893a", 4.4 * u, 0.9 * u, "round");
  // the crook curls back and down behind the fist
  const c1: P2 = [butt[0] - d[0] * 7 * u + n[0] * s * 4 * u, butt[1] - d[1] * 7 * u + n[1] * s * 4 * u], c2: P2 = [butt[0] - d[0] * 4 * u + n[0] * s * 12 * u, butt[1] - d[1] * 4 * u + n[1] * s * 12 * u];
  p.band(curve(butt, c1, c2, 10), "#4a2f22", 3.6 * u, u, "round");
  p.stroke(curve(butt, c1, c2, 10), 0.9 * u, "#7d5640");
  return { tip };
});
/** CAST-2: the TIARA CUSHION carried in both hands (pose "carry" / "hideBack", profile arm "carry"): maroon velvet,
 *  gold piping, tassels at the corners, the tiara on top. len = the half-width in u (default 30; toon.ts sizes it to
 *  the body so its ends show from behind), scale = size */
reg("cushion", (p, x, y, u0, o) => {
  const u = u0 * (o.scale ?? 1), hw = (o.len ?? 30) * u0, ho = { ...o, side: 1 as const };
  const cu = spline([[x - hw, y - 4 * u], [x, y - 6.5 * u], [x + hw, y - 4 * u], [x + hw + 2.4 * u, y + 1.5 * u], [x + hw, y + 7 * u], [x, y + 8 * u], [x - hw, y + 7 * u], [x - hw - 2.4 * u, y + 1.5 * u]], 6, true);
  for (const sx of [-1, 1]) { const q: P2 = [x + sx * (hw + 1.5 * u), y + 6 * u]; p.stroke([q, [q[0] + sx * 1.5 * u, q[1] + 8 * u]], 2.2 * u, QP.gold); p.dot(q[0] + sx * 1.5 * u, q[1] + 9 * u, 2.6 * u, INK); p.dot(q[0] + sx * 1.5 * u, q[1] + 9 * u, 1.9 * u, QP.goldSh); }
  shape(p, cu, QP.velvet, ho, u, QP.velvetSh, 1.6, 0.3);
  p.stroke(curve([x - hw + 3 * u, y - 2.5 * u], [x, y - 4.6 * u], [x + hw - 3 * u, y - 2.5 * u], 12), 1.3 * u, mix(QP.velvet, WHITE, 0.28));
  p.stroke(curve([x - hw, y + 6.6 * u], [x, y + 7.7 * u], [x + hw, y + 6.6 * u], 12), 1.2 * u, QP.gold);
  tiaraAt(p, x, y - 6 * u, 1.15 * u, ho);
  return { tip: [x, y - 17 * u] };
});
/** CAST-2: a window CURTAIN drawn by hand (pose "curtain"): cream muslin hanging from a rod above the hand, from the
 *  hand back toward o.side for len u (the window's edge); k = how far drawn (only the gathers change) */
reg("curtain", (p, x, y, u, o) => {
  const s = o.side ?? 1, len = Math.max(12, o.len ?? 80), e = x + s * len * u, top = y - 70 * u, bot = y + 330 * u, k = clamp(o.k ?? 0, 0, 1);
  const pts: P2[] = [[x - s * 2 * u, top], [e, top], [e, bot], [x - s * 3 * u, bot]];
  p.gradFill(pts, "#efe4c8", "#cdbb98", LT(o), 0.3);
  const n = Math.round(4 + 6 * (1 - k));
  for (let i = 1; i <= n; i++) { const t = (i / (n + 1)) ** (1.4 - 0.6 * k), fx = x + s * t * len * u; p.stroke([[fx, top + 2 * u], [fx + s * 2 * u * Math.sin(i), bot]], 1.4 * u, "#c8b48c"); }
  p.poly(pts, null, 1.4 * u);
  p.band([[Math.min(x, e) - 6 * u, top], [Math.max(x, e) + 6 * u, top]], "#8a6a3c", 3 * u, 0.9 * u, "round");
  return { tip: [x, top] };
});

Object.assign(PROP_CARDS, {
  /** the loose moustache floating down like a feather: phase = the flutter cycle (rock +-22 deg); anchor = its centre */
  looseStacheCard: { card: [220, 160, 110, 80], draw: (p, o) => { stacheAt(p, 110, 80, 3.4, 22 * Math.sin((o.phase ?? 0) * Math.PI * 2), QP.hair); } },
  /** the tiara alone on a maroon velvet cushion with gold tassels (the empty throne) */
  tiaraCushion: { card: [480, 320, 240, 300], draw: (p, o) => {
    const ho = HO(o), cu = spline([[50, 220], [240, 196], [430, 220], [444, 262], [430, 292], [240, 300], [50, 292], [36, 262]], 6, true);
    shape(p, cu, QP.velvet, ho, 4, QP.velvetSh);
    for (const x of [44, 436]) { p.stroke([[x, 290], [x + (x < 240 ? -8 : 8), 314]], 5, QP.gold); p.dot(x + (x < 240 ? -8 : 8), 314, 7, QP.goldSh); }
    p.stroke(curve([70, 244], [240, 226], [410, 244], 12), 3, mix(QP.velvet, WHITE, 0.25));
    tiaraAt(p, 240, 214, 8, ho);
  } },
  /** a folded sari (a stack of three folds, the broad border showing) with the pearl choker coiled on top */
  foldedSari: { card: [480, 320, 240, 300], draw: (p, o) => {
    const ho = HO(o);
    for (let i = 0; i < 3; i++) {
      const y0 = 300 - i * 52, f = rrect(70 + i * 8, y0 - 52, 410 - i * 8, y0, 14);
      shape(p, f, mix(QP.sari, WHITE, i * 0.06), ho, 4, mix(QP.sari, INK, 0.35));
      p.band([[74 + i * 8, y0 - 14], [406 - i * 8, y0 - 14]], QP.sariB, 12, 0);
    }
    const ch = Array.from({ length: 15 }, (_, j) => [240 + 92 * Math.cos(Math.PI * (0.08 + (0.84 * j) / 14)), 138 + 30 * Math.sin(Math.PI * (0.08 + (0.84 * j) / 14))] as P2);
    for (const [x, y] of ch) { p.dot(x, y, 10, INK); p.dot(x, y, 7.5, QP.pearl); }
    p.dot(240, 172, 12, INK); p.dot(240, 172, 9, QP.red);
  } },
  /** cups stacked into a tower on the bench: phase = how many (1, 6 or 12) */
  cupTower: { card: [380, 240, 190, 230], draw: (p, o) => {
    const ho = HO(o), n = Math.round(o.phase ?? 1), rows = n >= 12 ? [5, 4, 3] : n >= 6 ? [3, 2, 1] : n >= 3 ? [2, 1] : [1];
    rows.forEach((m, r) => { for (let i = 0; i < m; i++) cupAt(p, 190 + (i - (m - 1) / 2) * 64, 228 - r * 64, 4, { ...ho, side: 1 }, null); });
  } },
  /** the harmonium: a wooden box, the keyboard along the top front, the bellows behind, stop knobs (front-high view) */
  harmonium: { card: [620, 340, 310, 330], draw: (p, o) => {
    const ho = HO(o);
    for (let i = 0; i < 4; i++) shape(p, rrect(80 + i * 6, 70 + i * 14, 540 - i * 6, 96 + i * 14, 6), i % 2 ? QP.reed : mix(QP.reed, WHITE, 0.3), ho, 3);
    shape(p, rrect(50, 130, 570, 330, 12), QP.wood, ho, 4, QP.woodSh);
    shape(p, rrect(70, 140, 550, 196, 4), QP.key, ho, 3, "#cfc6b4");
    for (let i = 1; i < 22; i++) p.stroke([[70 + i * 21.8, 142], [70 + i * 21.8, 194]], 2, "#9a917f");
    for (let i = 0; i < 21; i++) if ([1, 2, 4, 5, 6].includes(i % 7)) p.poly(rrect(70 + i * 21.8 - 6, 140, 70 + i * 21.8 + 6, 172, 2), INK, 0);
    for (let i = 0; i < 6; i++) { p.dot(110 + i * 80, 262, 12, INK); p.dot(110 + i * 80, 262, 8, QP.key); }
    p.stroke([[66, 226], [554, 226]], 3, QP.woodHi);
  } },
  /** the tabla pair from the front: the tall wooden dayan and the wide metal bayan, black centres on the heads */
  tabla: { card: [500, 340, 250, 330], draw: (p, o) => {
    const ho = HO(o);
    shape(p, [[110, 140], [230, 140], [240, 260], [216, 326], [124, 326], [100, 260]], QP.wood, ho, 4, QP.woodSh);
    for (let i = 0; i < 6; i++) p.stroke([[118 + i * 21, 150], [126 + i * 17, 320]], 3, "#e9dcc0");
    p.ell(170, 140, 60, 18, "#efe3c8", 4); p.ell(170, 140, 24, 8, INK, 0);
    shape(p, [[262, 186], [438, 186], [452, 250], [420, 320], [280, 320], [248, 250]], "#a9a39a", ho, 4, "#6c665e");
    p.ell(350, 186, 88, 24, "#efe3c8", 4); p.ell(335, 186, 30, 9, INK, 0);
  } },
  /** picture bubble: a heap of gold coins and two small bars (the dowry the father is offered), shining */
  goldHeap: { card: [512, 512, 256, 256], draw: (p, o) => {
    const ho = HO(o);
    shape(p, spline([[96, 380], [180, 250], [256, 196], [332, 250], [416, 380]], 8).concat([[256, 392]] as P2[]), QP.gold, ho, 4, QP.goldSh);
    for (let r = 0; r < 5; r++) for (let i = 0; i <= 5 - r; i++) { const x = 256 + (i - (5 - r) / 2) * 52, y = 368 - r * 38; p.ell(x, y, 26, 11, QP.gold, 3.4); p.ell(x, y, 15, 5, QP.goldHi, 0); }
    for (const [x, y, a] of [[150, 392, -8], [350, 396, 10]] as [number, number, number][]) shape(p, rotPts(rrect(x - 44, y - 16, x + 44, y + 16, 6), rad(a), x, y), QP.goldHi, ho, 4, QP.goldSh);
    for (const [x, y] of [[196, 170], [330, 150], [400, 236]] as P2[]) { p.stroke([[x - 16, y], [x + 16, y]], 4, WHITE); p.stroke([[x, y - 16], [x, y + 16]], 4, WHITE); }
  } },
  /** picture bubble: a wedding garland, a deep U of marigold and red roses with jasmine strands, tied at the top */
  garland: { card: [512, 512, 256, 256], draw: (p) => {
    const loop = Array.from({ length: 26 }, (_, i) => { const t = i / 25; return [256 + 150 * Math.sin(Math.PI * (t - 0.5) * 1.6), 90 + 330 * Math.sin(Math.PI * t) ** 0.8] as P2; });
    p.stroke(loop, 12, QP.leaf);
    loop.forEach(([x, y], i) => { p.dot(x, y, 19, INK); p.dot(x, y, 16, i % 3 === 1 ? QP.rose : QP.marigold); p.dot(x - 4, y - 4, 5, i % 3 === 1 ? "#ff6b7a" : "#ffd27a"); });
    for (const dx of [-26, 0, 26]) { const pts: P2[] = Array.from({ length: 6 }, (_, j) => [256 + dx, 410 + j * 13] as P2); for (const [x, y] of pts) { p.dot(x, y, 7, INK); p.dot(x, y, 5, QP.jasmine); } }
  } },
  /** picture bubble: the family of moustaches, five men in a row (simple heads, red pagdis), each moustache smaller,
   *  the cook's (young, the smallest) at the right end */
  stacheFamily: { card: [512, 512, 256, 256], draw: (p, o) => {
    const ho = HO(o), sizes = [2.3, 1.8, 1.4, 1.05, 0.62];
    sizes.forEach((sz, i) => {
      const x = 62 + i * 97, r = i === 4 ? 36 : 41, y = 300 - (i === 4 ? 6 : 0);
      shape(p, rrect(x - r * 0.95, y + r * 0.7, x + r * 0.95, y + r * 2.2, r * 0.5), i === 4 ? "#f4efe2" : "#efe6d2", ho, 3);
      p.ell(x, y, r, r * 1.1, "#f2c9a2", 3.4);
      p.ell(x, y - r * 0.78, r * 0.98, r * 0.42, QP.turban, 3.4);
      for (const s of [-1, 1]) { p.dot(x + s * r * 0.36, y - r * 0.12, 4.2, INK); p.dot(x + s * r * 0.36 - 1, y - r * 0.12 - 1.4, 1.4, WHITE); }
      stacheAt(p, x, y + r * 0.42, 1.25 * sz, 0, i === 0 ? "#efeee8" : i === 1 ? "#8d8a90" : QP.hair, 1);
    });
  } },
} satisfies Record<string, AnimalCard>);
Object.assign(PROP_S, { looseStacheCard: 0.11 / (100 * 0.00216), tiaraCushion: 0.42 / (400 * 0.00216), foldedSari: 0.42 / (340 * 0.00216), cupTower: 0.09 / (64 * 0.00216),
  harmonium: 0.62 / (520 * 0.00216), tabla: 0.5 / (350 * 0.00216) });
/** the Queen's hand props and prop cards (the review sheet's order) */
export const QUEEN_PROPS = ["fingerL", "razor", "latherBowl", "looseStache", "tin", "tiara", "cupSaucer", "steamCup", "paperCrown", "foilSword", "walkingStick", "phone"] as const;
export const QUEEN_CARDS = ["looseStacheCard", "tiaraCushion", "foldedSari", "cupTower", "harmonium", "tabla", "goldHeap", "garland", "stacheFamily"] as const;
