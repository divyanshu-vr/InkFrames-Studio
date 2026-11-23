// "BIRBAL'S KHICHDI": THE FADING FAN (shots 17a, 17b; owner FX). The user's redesign of the physics picture (it replaces
// the old tiles): warm, wobbly, HAND-DRAWN rays grow out of the bonfire across the sand toward the lake, like a child's
// drawing of the sun. At the fire they are thick, bright and packed; as they travel they fan APART, thin out and break
// into dashes, then dotted wisps. Three guards sit or stand IN the rays at 1, 2 and 10 paces. No squares, numbers or
// labels. Like fx_khichdi.ts this file is SET-SAFE (no shots / story / scenes imports) and every function is a PURE
// FUNCTION OF THE STORY TIME t (seeded hashes, no state). fx_beats.ts wraps it with the film's words and the lake's points.
//
// THE PHYSICS IS HONEST (and the drawing is built from it, not tuned to look like it):
//   - N rays leave the fire RAY_STEP degrees apart. A hand w metres wide at distance r is crossed by (w / r) / step of
//     them: twice as far, half as many (the fan SPREADS; nothing "runs out" along a ray).
//   - and each ray also gets weaker along its length: its "ink" per metre falls as pace / r (rayInk): it thins (width
//     ~ r^-0.85) and dims (~ r^-0.2) out to 4.5 m, then breaks into dashes whose duty falls as (4.5 / r)^0.75 and,
//     past ~7 m, into dotted wisps. That is the spreading in the other direction (up and down), which a fan lying on
//     the sand cannot show by itself.
//   - so the stroke that reaches a hand goes as 1 / r²: raysOnHand() = 7.8 at one pace, 1.95 at two, 0.08 at ten.
//     The scene draws exactly round(raysOnHand) strokes lifting into each guard (8, 2, 0), the far ones thinner, and,
//     for the 0.08, ONE lone spark on "hundredth". heatAt(r) = (pace / r)² drives the palm glows and the acting
//     (1, 0.25, 0.01).
//
// THE LOOK: tapered brush strokes of uneven width, warm gold with an HDR core near the fire (it blooms), deeper orange
// and fainter as they go; a slow redraw wobble ("boil") that changes on twos; drawn on in time (the fan's front grows
// out log-linearly: one pace on "bonfire", ten paces on "Ten"); the dashes drift slowly outward. Nothing strobes.
//   - ON THE SAND: three flat additive cards (near / mid / far, each at its own texel density, cross-faded in bands)
//     lying on the sand: the fan is painted ON the ground, in perspective, under the guards' feet.
//   - OUT OF THE FLAMES (17a "heat spreads thin", the night master): upright strokes that lean out of the fire, mostly
//     toward the squatting guards' hands, and fall onto the sand. Drawn in 3D (central projection onto a camera-facing
//     card), so they sit right in any lens. In the tile view the rays come out from under the stones instead.
//   - INTO THE GUARDS: strokes that peel off the rays in front of a guard and curl up to his palms or his chest.
//
//   fanPoint(F, r, deg, y?)            a point r metres from the fire, `deg` off the path (+ = screen right in the tile view)
//   guardSpot(F, i)                    the three guards' feet: 1, 2 and 10 paces from the fire's centre (RAY_GUARDS)
//   raysOnHand(F, r, w?) / heatAt(F, r) / rayInk(F, r)    the physics above
//   fanReach(F, T, t)                  how far the fan's front has grown (m from the fire's centre)
//   rayFan(out, cam, F, T, t, o)       the fan on the sand (o.sand) and/or the strokes leaning out of the flames (o.lean)
//   rayLift(out, cam, F, T, t, o)      n strokes peeling off the rays at a guard and curling up into his palms / chest
//   palmGlow(out, cam, p, k, t, o)     soft warm light in a palm (k = heatAt: 1, 0.25, 0.01) + light on his card
//   hotSweat(out, cam, temple, t, o)   a sweat bead that pops and slides every 1.6 s (guard 1, too hot)
//   loneSpark(out, cam, F, t, o)       the ONE spark that reaches ten paces: it hops along the dotted ray from the fire,
//                                      rises to the palm and gutters out with the same little wisp as the lamp's spark
//                                      in shot 16 (fx_khichdi travelSpark)
// All of them are also registered by name for fx2 play().
import type { Stage, CamInfo, FxPlace } from "./cast";
import type { Pen } from "./toon";
import type { V3 } from "./sets/types";
import { registerFx, camAxes, sweat } from "./fx2";
import { travelSpark, toCam, fireFlicker } from "./fx_khichdi";
import type { SparkOpts } from "./fx_khichdi";

// ---------------- helpers ----------------
const TAU = Math.PI * 2, FPS = 30, DEG = Math.PI / 180;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const frac = (x: number) => x - Math.floor(x);
type G = CanvasRenderingContext2D;
const push = (out: Stage, f: FxPlace) => { out.fx.push(f); return f; };
const blur = (g: G, px: number) => { try { g.filter = px > 0 ? `blur(${px.toFixed(1)}px)` : "none"; } catch { /* older canvas: stays crisp */ } };
/** the frame a time falls on, and the "twos" the drawing changes on (hand-drawn boil: a new drawing every 2 frames) */
const frameOf = (t: number) => Math.round(t * FPS);
const twos = (t: number) => Math.floor(frameOf(t) / 2);
/** the gentle firelight shimmer the fan shares with the flames (half the flames' own: nothing flickers fast) */
const shimmer = (t: number) => 1 + 0.5 * (fireFlicker(t, 0) - 1);
const q3 = (x: number) => Math.round(x * 1000);

// ======================================================================================================
// 1. THE LAYOUT AND THE PHYSICS
// ======================================================================================================
/** where the fan lies: the bonfire (its flame centre; x and z are used), the path toward the water (unit [x, z], lake
 *  TILE_DIR), one pace (lake PACE) and the sand's height (default 0) */
export type FanField = { fire: V3; dir: [number, number]; pace: number; ground?: number };
/** the ground direction `deg` degrees off the path (+ = screen right in the tile view, which looks down the path) */
export const fanDir = (F: FanField, deg: number): [number, number] => {
  const a = deg * DEG, c = Math.cos(a), s = Math.sin(a), px = -F.dir[1], pz = F.dir[0];
  return [F.dir[0] * c + px * s, F.dir[1] * c + pz * s];
};
/** a point r metres from the fire's centre, `deg` off the path, at height y (default: on the sand) */
export const fanPoint = (F: FanField, r: number, deg: number, y = F.ground ?? 0): V3 => {
  const d = fanDir(F, deg);
  return [F.fire[0] + d[0] * r, y, F.fire[2] + d[1] * r];
};
/** THE THREE GUARDS, IN THE RAYS: 1, 2 and 10 paces from the fire's centre (the honest ratios), at angles that keep
 *  them apart in the tile view. Guard 1 sits BESIDE the fire (50 deg: right of the flames in both tile lenses, clear of
 *  them and of the dense bundle behind them, still in the fan's warmest part); guard 2 on the left; guard 3 at the right
 *  by the water. lake MARKS.guard1..3 are these points. */
export const RAY_GUARDS = [{ paces: 1, deg: 50 }, { paces: 2, deg: -25 }, { paces: 10, deg: 12 }] as const;
export const guardSpot = (F: FanField, i: number): V3 => fanPoint(F, F.pace * RAY_GUARDS[i].paces, RAY_GUARDS[i].deg);
/** the rays leave the fire on average this many degrees apart (irregularly: 0.5 to 1.5 x), over +-FAN_SPAN */
export const RAY_STEP = 4, FAN_SPAN = 60;
/** what one ray still carries at distance r, relative to one pace (thinner, dimmer, broken): pace / r */
export const rayInk = (F: FanField, r: number) => Math.min(1, F.pace / Math.max(1e-3, r));
/** how many rays' worth of stroke reach a guard `w` metres wide (default 0.65: two hands held out, or a man sitting
 *  cross-legged) at distance r: (w / r) / step x ink, which goes as 1 / r² (7.8 at one pace, 1.95 at two, 0.08 at ten) */
export const raysOnHand = (F: FanField, r: number, w = 0.65) => (w / Math.max(0.05, r)) / (RAY_STEP * DEG) * rayInk(F, r);
/** the heat at distance r relative to one pace: exactly the fan's count ratio, (pace / r)² inside... 1 at one pace */
export const heatAt = (F: FanField, r: number) => Math.min(1, raysOnHand(F, r) / raysOnHand(F, F.pace));

/** when things happen (seconds; fx_beats.ts builds it from the words):
 *  lean    = "heat" (17a): the first strokes lean out of the flames
 *  reach1  = "bonfire": the fan's front reaches one pace (guard 1)
 *  reach10 = "Ten": it reaches ten paces (guard 3); in between it grows log-linearly, so it reaches two paces just
 *            after "Twice ... away"
 *  spark0 / spark1 = the lone spark leaves the fire ("Ten") and dies in guard 3's palm ("hundredth") */
export type FanTimes = { lean: number; reach1: number; reach10: number; spark0: number; spark1: number };
/** the fan's farthest wisps give out here (paces): just past guard 3, short of the water */
export const FAN_MAX = 12;
/** how far the fan's front has grown at time t (m from the fire's centre) */
export const fanReach = (F: FanField, T: FanTimes, t: number) => {
  if (!(t > T.lean - 0.5)) return 0;
  const k = (t - T.reach1) / Math.max(0.1, T.reach10 - T.reach1);
  return Math.min(FAN_MAX * F.pace, F.pace * Math.pow(10, k));
};
/** the time the front reaches distance r (inverse of fanReach) */
export const reachTime = (F: FanField, T: FanTimes, r: number) => T.reach1 + Math.log10(Math.max(1e-3, r) / F.pace) * (T.reach10 - T.reach1);

// ======================================================================================================
// 2. THE RAYS (one fixed, seeded set; the drawing boils round it). HAND-DRAWN, NOT GEOMETRIC: the rays leave the fire
// at irregular angles, each bends and wobbles its own way, has its own length, weight and pressure, ends soft and
// ragged, breaks into dashes of uneven length and spacing, and out on the far sand into loose hand-dabbed spots.
// ======================================================================================================
type Ray = {
  a: number; L: number; ph: number; s: number; wk: number; dl: number;
  /** where it begins (m): some come from the heart of the fire, others start just past the stones (no ring of roots) */
  r0: number;
  /** its own bend (m at 1 m, grows ~ r²), slow wobble (amplitude m, frequency, phase), pressure (thickness swell) */
  bend: number; wa: number; wf: number; wp: number; pf: number; pp: number;
};
/** the rays start under the logs (the stones hide their roots) */
const R_START = 0.34;
/** a ray is one continuous stroke (thinning, dimming) out to about R_SOLID (m; each ray its own), then breaks up */
const R_SOLID = 4.5;
/** dash cycles beyond the solid stroke: centres at R_SOLID * e^(DASH_C (k + phase)), so a cycle is ~0.22 r long; a dash
 *  covers (R_SOLID / r)^0.75 of its cycle ON AVERAGE (each dash its own length, place and lean) */
const DASH_C = Math.log(1.22), dutyAt = (r: number) => Math.min(1, Math.pow(R_SOLID / Math.max(R_SOLID, r), 0.75));
/** the dashes drift outward slowly (cycles per second): the heat flows away from the fire */
const FLOW = 0.3;
/** dashes turn into dabbed spots between these distances (m) */
const DOT0 = 5.6, DOT1 = 8.8;
const RAYS: Ray[] = (() => {
  // irregular spacing: steps between 0.5 and 1.5 x the mean, rescaled to span +-FAN_SPAN; then each ray nudged
  const N = Math.round((2 * FAN_SPAN) / RAY_STEP), steps: number[] = [];
  let tot = 0;
  for (let i = 0; i < N; i++) { const st = 0.5 + hash(i, 71); steps.push(st); tot += st; }
  const angles = [-FAN_SPAN];
  for (const st of steps) angles.push(angles[angles.length - 1] + (st / tot) * 2 * FAN_SPAN);
  return angles.map((a, i) => {
    const h = (k: number) => hash(i * 11 + k, 43), sg = h(7) < 0.5 ? -1 : 1;
    return {
      a: a + (h(1) - 0.5) * 0.8, L: 15.2 * (0.7 + 0.3 * h(2)), ph: h(3), s: h(4) * 100, wk: 0.62 + 0.76 * h(5), dl: h(6) - 0.5,
      r0: h(14) < 0.45 ? R_START : 0.78 + 0.42 * h(15),
      bend: sg * (0.0035 + 0.0075 * h(8)), wa: 0.014 + 0.03 * h(9), wf: 0.45 + 0.9 * h(10), wp: h(11) * TAU, pf: 1.2 + 2.4 * h(12), pp: h(13) * TAU,
    };
  });
})();
/** the lateral offset (m) of a ray from its straight line at distance r: its bend (easing off far out), its slow wobble,
 *  and a small boil that changes with b (the twos) */
const rayE = (ray: Ray, r: number, b: number) =>
  (ray.bend * r * r) / (1 + r / 5) + (ray.wa + 0.006 * r) * Math.sin(ray.wf * r + ray.wp) + (0.0025 + 0.001 * r) * Math.sin(6.1 * r + ray.s + 2.1 * b);
/** a ray's centre line on the ground in the fan's own frame (u across the path, v along it; m) at distance r, plus an
 *  extra sideways shift `j` (m), and the unit normal of the CURVE there (for the stroke's width) */
const rayUV = (ray: Ray, r: number, b: number, j = 0): [number, number, number, number] => {
  const a = ray.a * DEG, du = Math.sin(a), dv = Math.cos(a), nu = dv, nv = -du;
  const e = rayE(ray, r, b) + j, de = (rayE(ray, r + 0.02, b) - rayE(ray, r - 0.02, b)) / 0.04;
  const tu = du + nu * de, tv = dv + nv * de, tl = Math.hypot(tu, tv) || 1;
  return [du * r + nu * e, dv * r + nv * e, tv / tl, -tu / tl];
};
/** a ray's body width at r (m) before its own variation: thick at the fire, thinner as it goes */
const rayW1 = (r: number) => 0.14 * Math.pow(0.9 / Math.max(0.9, Math.min(R_SOLID, r)), 0.9);
/** ...with the ray's own weight and the brush's pressure along it */
const rayW = (ray: Ray, r: number) => ray.wk * rayW1(r) * (1 + 0.22 * Math.sin(ray.pf * r + ray.pp)) * (1 - 0.45 * smooth((Math.abs(ray.a) - 38) / 20));
type Mark = { r0: number; r1: number; cut: boolean; solid: boolean; id: number; j: number };
/** the pieces of a ray that are drawn now: one stroke out to its own solid length, then dashes up to its tip R. Every
 *  dash keeps its own (seeded) length, place and sideways lean as it drifts outward; about one in eight is missing
 *  (the others are longer by as much: the ink per metre, and so the physics, stays the same on average) */
const marksOf = (ray: Ray, R: number, P: number): Mark[] => {
  const RS = R_SOLID * (0.85 + 0.3 * hash(ray.s, 3)), top = Math.min(ray.L, R), out: Mark[] = [];
  if (top <= ray.r0 + 0.02) return out;
  out.push({ r0: ray.r0, r1: Math.min(RS, top), cut: top < RS, solid: true, id: -1, j: 0 });
  if (top <= RS) return out;
  const ph = frac(P), n0 = Math.floor(P);
  for (let k = -1; k < 40; k++) {
    const id = k - n0, hd = (q: number) => hash(id * 13 + Math.round(ray.s * 7), q);
    const c0 = R_SOLID * Math.exp(DASH_C * (k + ph)), cyc = (Math.exp(DASH_C) - 1) * c0;
    if (c0 - cyc > top) break;
    if (hd(1) < 0.12) continue;
    const c = c0 + (hd(2) - 0.5) * 0.4 * cyc, half = (0.5 * dutyAt(c) * cyc * (0.6 + 0.8 * hd(3))) / 0.88;
    const a0 = Math.max(RS + 0.05, c - half), a1 = c + half;
    if (a1 <= a0 + 0.02 || a0 > top) continue;
    out.push({ r0: a0, r1: Math.min(a1, top), cut: a1 > top, solid: false, id, j: (hd(4) - 0.5) * (0.04 + 0.016 * c) });
  }
  return out;
};

// ---------------- the fan's colours and strengths along r (one radial gradient per pass) ----------------
/** brightness of the strokes along a ray (they fade as well as thin: the same light, spread over more sand) */
const bodyA = (r: number) => Math.pow(0.9 / Math.max(0.9, r), 0.2);
const STOPS = [0, 0.5, 0.9, 1.3, 1.8, 2.5, 3.4, 4.6, 6.2, 7.8, 10, 12.5, 15.5];
/** the body: warm gold near the fire, deeper orange far away; it fades out where the dabs take over */
const bodyCol = (r: number): [number, number, number, number] => {
  const k = smooth((r - 0.8) / 7), a = (0.8 + 0.1 * smooth((r - 1) / 2)) * bodyA(r) * (1 - smooth((r - DOT0) / (DOT1 - DOT0)));
  return [255, Math.round(170 - 44 * k), Math.round(80 - 30 * k), a];
};
/** a soft hot core in the strokes nearest the fire only (a touch of bloom at the roots, never a laser line) */
const coreCol = (r: number): [number, number, number, number] => [255, Math.round(222 - 40 * smooth(r / 2)), Math.round(150 - 60 * smooth(r / 2)), 0.3 * (1 - smooth((r - 0.5) / 1.4))];
/** the soft glow round each near stroke */
const haloCol = (r: number): [number, number, number, number] => [255, 118, 40, 0.2 * (1 - smooth((r - 0.6) / 2.6))];
/** the dabbed spots far out */
const dotCol = (r: number): [number, number, number, number] => [255, Math.round(150 - 28 * smooth((r - 6) / 7)), Math.round(72 - 20 * smooth((r - 6) / 7)), 1.15 * bodyA(r) * smooth((r - DOT0) / (DOT1 - DOT0))];
/** THE WARM WASH under the strokes: a soft translucent glow on the sand that falls off as 1 / r² (the honest law
 *  itself), cut off softly at the fan's growing front R */
const washCol = (R: number) => (r: number): [number, number, number, number] =>
  [255, 136, 56, 0.34 * Math.min(1, Math.pow(0.75 / Math.max(0.3, r), 2)) * (1 - smooth((r - R * 0.8) / Math.max(0.3, R * 0.3)))];
const radial = (g: G, cx: number, cy: number, ppm: number, col: (r: number) => [number, number, number, number], stops = STOPS) => {
  const R = stops[stops.length - 1], gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * ppm);
  for (const r of stops) { const [cr, cg, cb, a] = col(r); gr.addColorStop(r / R, `rgba(${cr},${cg},${cb},${clamp01(a).toFixed(3)})`); }
  return gr;
};

// ---------------- the three cards on the sand ----------------
/** each card's patch of the fan's frame (u across, v along; m), its canvas and the band (r) it owns: neighbours
 *  cross-fade over [own0, own0 + FADE] so no seam shows */
type FanCard = { id: string; u: [number, number]; v: [number, number]; W: number; own: [number, number] };
const FADE = 0.45;
const CARDS: FanCard[] = [
  { id: "n", u: [-3.2, 3.2], v: [-1.0, 3.6], W: 2048, own: [0, 2.9] },
  { id: "m", u: [-7.0, 7.0], v: [0.2, 7.9], W: 2048, own: [2.9, 7.1] },
  { id: "f", u: [-10.6, 10.6], v: [3.4, 15.6], W: 2048, own: [7.1, 99] },
];
type FanDraw = { F: FanField; R: number; tq: number; b: number; card: FanCard; halo: boolean };
/** paint one card: the warm wash, then every ray's marks inside its band as brush strokes (soft halo, body, a hot core
 *  near the fire), ragged tips, and dabbed spots far out */
const drawFanCard = (p: Pen, d: FanDraw) => {
  const g = p.g, C = d.card, W = C.W, ppm = W / (C.u[1] - C.u[0]), H = Math.round((C.v[1] - C.v[0]) * ppm);
  const X = (u: number) => (u - C.u[0]) * ppm, Y = (v: number) => (C.v[1] - v) * ppm;
  const lo = Math.max(R_START, C.own[0] - 0.05), hi = C.own[1] + FADE + 0.05;
  const body = new Path2D(), core = new Path2D(), halo = new Path2D(), dots = new Path2D();
  const cx = X(0), cy = Y(0);
  // the wash: nested soft wedges a little wider than the fan, so its sides fade instead of ending on a line
  if (C.id !== "f") {
    const wedge = (half: number) => {
      const w = new Path2D(), Rw = Math.min(d.R * 1.15, 9) * ppm, n = 24;
      w.moveTo(cx, cy);
      for (let i = 0; i <= n; i++) { const a = (-half + (2 * half * i) / n) * DEG + 0.04 * Math.sin(i * 1.7 + d.b); w.lineTo(cx + Math.sin(a) * Rw, cy - Math.cos(a) * Rw); }
      w.closePath();
      return w;
    };
    g.fillStyle = radial(g, cx, cy, ppm, washCol(d.R), [0, 0.3, 0.6, 0.9, 1.3, 1.8, 2.5, 3.4, 4.6, 6.2, 9]);
    g.globalAlpha = 0.3;
    for (const half of [FAN_SPAN + 14, FAN_SPAN + 6, FAN_SPAN - 4, FAN_SPAN - 16]) g.fill(wedge(half));
    g.globalAlpha = 1;
  }
  const strip = (path: Path2D, ray: Ray, r0: number, r1: number, j: number, seed: number, wOf: (r: number, s: number) => number) => {
    const n = Math.max(3, Math.min(30, Math.ceil(((r1 - r0) * ppm) / 12)));
    const L: [number, number][] = [], Rr: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n, r = r0 + (r1 - r0) * s, [u, v, nu, nv] = rayUV(ray, r, d.b, j * Math.sin(Math.PI * s * 0.8 + 0.3));
      // ragged, uneven edges (a dry brush): each side wanders on its own
      const hw = 0.5 * wOf(r, s), el = 1 + 0.16 * Math.sin(17 * s + seed + 1.3 * d.b), er = 1 + 0.16 * Math.sin(13 * s + seed * 1.7 + 0.7 * d.b);
      L.push([X(u + nu * hw * el), Y(v + nv * hw * el)]); Rr.push([X(u - nu * hw * er), Y(v - nv * hw * er)]);
    }
    path.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < L.length; i++) path.lineTo(L[i][0], L[i][1]);
    for (let i = Rr.length - 1; i >= 0; i--) path.lineTo(Rr[i][0], Rr[i][1]);
    path.closePath();
  };
  /** a dab: a small soft-edged blot, its own size and lean, drawn long along the ray so it reads round on the far sand */
  const dab = (path: Path2D, ray: Ray, r: number, j: number, rr: number, el: number, lean: number) => {
    const [u, v, nu, nv] = rayUV(ray, r, d.b, j), a = Math.atan2(nu, nv) + lean;      // along the curve, on the canvas
    path.moveTo(X(u) + Math.cos(a) * rr * el * ppm, Y(v) + Math.sin(a) * rr * el * ppm);
    path.ellipse(X(u), Y(v), rr * el * ppm, rr * ppm, a, 0, TAU);
  };
  RAYS.forEach((ray, ri) => {
    const R = fanReach0(d.R, ray), P = ray.ph + FLOW * d.tq;
    const tipFade = (r: number) => 1 - 0.8 * smooth((r - (ray.L - 2.4)) / 2.4);
    for (const m of marksOf(ray, R, P)) {
      if (m.r1 < lo || m.r0 > hi) continue;
      const len = m.r1 - m.r0, seed = ri * 3.1 + m.id * 1.7, hd = (q: number) => hash(m.id * 7 + ri * 31, q);
      // the brush: a dash presses in quickly and lifts off slowly; the solid stroke runs full from under the logs and
      // thins into its first dash; a growing tip lifts off softly
      const taper = (r: number, s: number) => {
        let k = m.solid ? (1 - 0.45 * smooth((r - (m.r1 - 0.6)) / 0.6)) * (m.r0 > 0.5 ? Math.sqrt(smooth((r - m.r0) / 0.35)) : 1) : Math.sqrt(smooth(s / (0.1 + 0.12 * hd(5)))) * Math.sqrt(smooth((1 - s) / (0.25 + 0.2 * hd(6))));
        if (m.cut) k *= Math.sqrt(clamp01((m.r1 - r) / Math.min(0.24, 0.5 * len)));
        return k * tipFade(r);
      };
      const mid = (m.r0 + m.r1) / 2;
      if (mid < DOT1 + 0.4) {
        strip(body, ray, m.r0, m.r1, m.j, seed, (r, s) => rayW(ray, r) * taper(r, s));
        if (mid < 2.4) strip(core, ray, m.r0, Math.min(m.r1, 2.2), m.j, seed, (r, s) => 0.32 * rayW(ray, r) * taper(r, s));
        if (d.halo && mid < 3.4) strip(halo, ray, m.r0, m.r1, m.j, seed, (r, s) => 2.4 * rayW(ray, r) * taper(r, s));
        // soft, slightly ragged ends: a couple of little flecks just past the end of a stroke
        if ((m.cut || !m.solid) && hd(7) < 0.7) for (let q = 0; q < 2; q++) {
          const r = m.r1 + (0.05 + 0.16 * hash(q, seed)) * (0.6 + 0.08 * m.r1);
          if (r < R + 0.25) dab(body, ray, r, m.j + (hash(q + 5, seed) - 0.5) * 0.06, 0.32 * rayW(ray, r) * tipFade(r), 1.6, (hash(q + 9, seed) - 0.5) * 0.8);
        }
      }
      if (mid > DOT0 - 0.4) {
        // hand-dabbed spots: one to four per dash, each its own size, place, sideways step and lean
        const el = 1 + 1.2 * smooth((mid - 5) / 8), nd = 1 + Math.floor(hd(8) * Math.min(4, 1 + len / 0.35));
        for (let di = 0; di < nd; di++) {
          const s = clamp01((di + 0.5 + (hd(10 + di) - 0.5) * 0.7) / nd), r = m.r0 + len * s;
          if (m.cut && r > m.r1 - 0.05) continue;
          const rr = Math.max(0.026, 0.62 * rayW(ray, r)) * (0.55 + 0.95 * hd(20 + di)) * tipFade(r);
          dab(dots, ray, r, m.j + (hd(30 + di) - 0.5) * (0.06 + 0.02 * r), rr, el * (0.7 + 0.6 * hd(40 + di)), (hd(50 + di) - 0.5) * 0.9);
        }
      }
    }
  });
  if (d.halo) { blur(g, 0.05 * ppm); g.fillStyle = radial(g, cx, cy, ppm, haloCol); g.fill(halo); blur(g, 0); }
  blur(g, 0.9);
  g.fillStyle = radial(g, cx, cy, ppm, bodyCol); g.fill(body);
  g.fillStyle = radial(g, cx, cy, ppm, dotCol); g.fill(dots);
  blur(g, 0.5);
  g.fillStyle = radial(g, cx, cy, ppm, coreCol); g.fill(core);
  blur(g, 0);
  // keep only this card's band: it fades in over [own0, own0 + FADE] exactly as the card before it fades out there
  const RM = STOPS[STOPS.length - 1], R = RM * ppm, m = g.createRadialGradient(cx, cy, 0, cx, cy, R);
  const stop = (r: number, a: number) => m.addColorStop(clamp01(r / RM), `rgba(255,255,255,${a})`);
  if (C.own[0] > 0) { stop(0, 0); stop(C.own[0], 0); stop(C.own[0] + FADE, 1); } else stop(0, 1);
  if (C.own[1] < RM) { stop(C.own[1], 1); stop(C.own[1] + FADE, 0); stop(RM, 0); } else stop(RM, 1);
  g.globalCompositeOperation = "destination-in"; g.fillStyle = m; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
};
/** ray i's own front: the fan's front, a good deal early or late per ray (a hand-drawn, ragged edge, never a ring) */
const fanReach0 = (R: number, ray: Ray) => (R <= 0 ? 0 : R * Math.pow(1.3, ray.dl * 1.6) * (1 - 0.08 * Math.abs(ray.a) / FAN_SPAN));

// ---------------- the strokes that lean out of the flames (3D curves on a camera-facing card) ----------------
type PStroke = { pts: V3[]; w0: number; w1: number; grow: number; seed: number };
/** draw 3D strokes onto ONE camera-facing card round `anchor`: each point is projected through the lens onto the card's
 *  plane, so the strokes land exactly where the 3D curves are seen (whatever the lens) */
const projCard = (out: Stage, cam: CamInfo, anchor: V3, strokes: PStroke[], key: string, b: number, gain: number, cw = 512, ch = 512, col: [string, string, string] = ["rgba(255,116,40,0.45)", "rgba(255,172,76,1)", "rgba(255,226,160,0.85)"]) => {
  // (camAxes' right is the lens's right, which is not square to the sight line of an off-centre anchor: measure from the
  //  anchor's own projection, so the strokes sit where they belong anywhere in the frame)
  const A = camAxes(cam, anchor), d = A.d, fr = A.f[0] * A.r[0] + A.f[1] * A.r[1] + A.f[2] * A.r[2];
  const proj = (P: V3): [number, number, number] | null => {
    const vx = P[0] - cam.pos.x, vy = P[1] - cam.pos.y, vz = P[2] - cam.pos.z, dep = vx * A.f[0] + vy * A.f[1] + vz * A.f[2];
    if (dep < 0.2) return null;
    const s = d / dep;
    return [(vx * A.r[0] + vy * A.r[1] + vz * A.r[2]) * s - d * fr, (vx * A.u[0] + vy * A.u[1] + vz * A.u[2]) * s, s];
  };
  type S2 = { p: [number, number, number][]; w0: number; w1: number; grow: number; seed: number };
  const S: S2[] = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const st of strokes) {
    if (st.grow <= 0.01) continue;
    const pp = st.pts.map(proj);
    if (pp.some((q) => !q)) continue;
    const p2 = pp as [number, number, number][];
    for (const q of p2) { const m = Math.max(st.w0, st.w1) * q[2] * 2; x0 = Math.min(x0, q[0] - m); x1 = Math.max(x1, q[0] + m); y0 = Math.min(y0, q[1] - m); y1 = Math.max(y1, q[1] + m); }
    S.push({ p: p2, w0: st.w0, w1: st.w1, grow: st.grow, seed: st.seed });
  }
  if (!S.length) return;
  const bw = x1 - x0, bh = y1 - y0, sc = Math.min(cw / bw, ch / bh), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const draw = (pen: Pen) => {
    const g = pen.g, X = (x: number) => cw / 2 + (x - cx) * sc, Y = (y: number) => ch / 2 - (y - cy) * sc;
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    for (const st of S) {
      const n = st.p.length - 1, last = st.grow * n, L: [number, number][] = [], Rr: [number, number][] = [];
      for (let i = 0; i <= Math.ceil(last); i++) {
        const fi = Math.min(i, last), i0 = Math.floor(fi), i1 = Math.min(n, i0 + 1), f = fi - i0;
        const P = st.p[i0], Q = st.p[i1], x = P[0] + (Q[0] - P[0]) * f, y = P[1] + (Q[1] - P[1]) * f, s = P[2] + (Q[2] - P[2]) * f;
        const j0 = Math.max(0, i0 - 1), j1 = Math.min(n, i0 + 2), tx = st.p[j1][0] - st.p[j0][0], ty = st.p[j1][1] - st.p[j0][1], tl = Math.hypot(tx, ty) || 1;
        const u = fi / n, tipK = Math.sqrt(clamp01((last - fi) / Math.max(0.6, 0.25 * n))), startK = 0.55 + 0.45 * smooth(u / 0.25);
        const hw = 0.5 * (st.w0 + (st.w1 - st.w0) * u) * s * startK * tipK * (1 + 0.12 * Math.sin(9 * u + st.seed + 0.9 * b));
        const nx = -ty / tl, ny = tx / tl;
        L.push([x + nx * hw, y + ny * hw]); Rr.push([x - nx * hw, y - ny * hw]);
      }
      if (L.length < 2) continue;
      // three passes from the same centre line: the halo (2.6 x wide), the body, the hot core (0.36 x)
      for (const [pi, k] of [[0, 2.6], [1, 1], [2, 0.36]] as const) {
        const path = paths[pi];
        const side = (i: number, sg: number): [number, number] => {
          const c0 = (L[i][0] + Rr[i][0]) / 2, c1 = (L[i][1] + Rr[i][1]) / 2;
          return [c0 + (L[i][0] - c0) * k * sg, c1 + (L[i][1] - c1) * k * sg];
        };
        const a0 = side(0, 1); path.moveTo(X(a0[0]), Y(a0[1]));
        for (let i = 1; i < L.length; i++) { const q = side(i, 1); path.lineTo(X(q[0]), Y(q[1])); }
        for (let i = L.length - 1; i >= 0; i--) { const q = side(i, -1); path.lineTo(X(q[0]), Y(q[1])); }
        path.closePath();
      }
    }
    blur(g, 6); g.fillStyle = col[0]; g.fill(paths[0]);
    blur(g, 0.7); g.fillStyle = col[1]; g.fill(paths[1]);
    blur(g, 0); g.fillStyle = col[2]; g.fill(paths[2]);
  };
  const c: V3 = [anchor[0] + A.r[0] * cx + A.u[0] * cy, anchor[1] + A.r[1] * cx + A.u[1] * cy, anchor[2] + A.r[2] * cx + A.u[2] * cy];
  push(out, { key: `${key}|${b}|${q3(cam.pos.x)},${q3(cam.pos.y)},${q3(cam.pos.z)}`, cw, ch, draw, x: c[0], y: c[1], z: c[2], w: cw / sc, h: ch / sc, mode: "add", gain });
};

// ======================================================================================================
// 3. THE FAN
// ======================================================================================================
export type FanOpts = {
  /** overall strength 0..1 (fade the whole picture) and the cards' additive gain (default 2.3: the near core blooms) */
  k?: number; gain?: number;
  /** the strokes leaning out of the flames: "night" = the wide set seen from the front in the night master (17a: they
   *  lean out mostly to the right, toward the squatting guards' hands), "tiles" = a set inside the fan (spare: in the
   *  tile view the rays on the sand already come out from under the stones, so FX.rays draws none there), false = none */
  lean?: "night" | "tiles" | false;
  /** false: no strokes on the sand (default true) */
  sand?: boolean;
};
/** the strokes that lean out of the flames: [direction (deg off the path), landing distance (m), delay (s), the height
 *  it leaves the flames at (m)]. NIGHT: seen from the front (17a), out to both sides, more toward the guards (right);
 *  TILES: inside the fan, where its rays begin (17b) */
const LEANS: Record<"night" | "tiles", [number, number, number, number][]> = {
  night: [[-64, 0.95, 0.26, 0.5], [-31, 0.85, 0.36, 0.42], [27, 1.05, 0.0, 0.52], [54, 1.3, 0.12, 0.74], [79, 1.22, 0.05, 0.6], [103, 1.05, 0.22, 0.48]],
  tiles: [[-34, 1.0, 0.2, 0.4], [-13, 1.05, 0.32, 0.5], [7, 1.0, 0.12, 0.36], [24, 1.08, 0.0, 0.55], [37, 0.98, 0.24, 0.44]],
};
/** THE FADING FAN: the rays on the sand (grown out to fanReach) and the strokes leaning out of the flames (from T.lean).
 *  Draw it every frame of 17a and 17b (one function of t; it draws nothing before T.lean). Returns the front (m). */
export const rayFan = (out: Stage, cam: CamInfo, F: FanField, T: FanTimes, t: number, o: FanOpts = {}): number => {
  const K = clamp01(o.k ?? 1);
  if (K < 0.02 || t < T.lean - 0.1) return 0;
  const tq = (twos(t) * 2) / FPS, b = twos(t) % 3, R = fanReach(F, T, tq), gain = (o.gain ?? 1.15) * K * shimmer(t), gy = F.ground ?? 0;
  if (o.sand !== false && R > R_START + 0.05) {
    const rot = Math.atan2(-F.dir[0], -F.dir[1]), Rq = Math.round(R * 200) / 200;
    for (const C of CARDS) {
      if (R < C.own[0]) continue;
      const uc = (C.u[0] + C.u[1]) / 2, vc = (C.v[0] + C.v[1]) / 2, d = fanDir(F, 0), H = Math.round((C.v[1] - C.v[0]) * (C.W / (C.u[1] - C.u[0])));
      const x = F.fire[0] + d[0] * vc - d[1] * uc, z = F.fire[2] + d[1] * vc + d[0] * uc;
      push(out, { key: `rfan|${C.id}|${Rq}|${twos(t)}`, cw: C.W, ch: H, draw: (p) => drawFanCard(p, { F, R: Rq, tq, b, card: C, halo: C.id === "n" }),
        x, y: gy + (C.id === "n" ? 0.03 : C.id === "m" ? 0.04 : 0.06), z, w: C.u[1] - C.u[0], h: C.v[1] - C.v[0], flat: true, rot, mode: "add", gain });
    }
  }
  const lean = o.lean ?? "tiles";
  if (lean) {
    const night = lean === "night";
    const strokes: PStroke[] = LEANS[lean].map(([deg, land, dl, y00], j) => {
      const grow = easeOut((tq - T.lean - dl) / (night ? 0.95 : 0.75));
      const pts: V3[] = [];
      for (let i = 0; i <= 14; i++) {
        // it rises out of the flame, leans out and falls onto the sand at `land`, where its ray on the sand begins
        // (each leaves the flames at its own spot and height: never a burst from one point)
        const r00 = 0.14 + 0.12 * hash(j, 3);
        const s = i / 14, r = r00 + (land - r00) * (0.3 * s + 0.7 * s * s * (3 - 2 * s)), wob = 0.016 * Math.sin(s * 5 + j * 2.3 + 0.8 * b);
        const y = gy + 0.02 + y00 * (1 - s) * (1 - s) + (night ? 0.42 : 0.2) * Math.sin(Math.PI * s) * (1 - s) + wob;
        pts.push(fanPoint(F, r, deg + 3 * Math.sin(s * 3 + j), y));
      }
      return { pts, w0: night ? 0.1 : 0.05, w1: night ? 0.035 : 0.04, grow, seed: j * 1.7 };
    });
    projCard(out, cam, [F.fire[0], gy + 0.4, F.fire[2]], strokes, `rlean|${lean}|${twos(t)}`, b, (night ? 1.05 : 0.8) * K * shimmer(t), 768, 384,
      night ? ["rgba(255,112,38,0.5)", "rgba(255,158,66,0.95)", "rgba(255,212,146,0.5)"] : undefined);
  }
  return R;
};

// ======================================================================================================
// 4. INTO THE GUARDS: lifting strokes, palm glows, sweat, the lone spark
// ======================================================================================================
export type LiftOpts = {
  /** the guard's index (0..2: picks his spot and his angle) and the world points the strokes end at (his palms / his
   *  chest), used round-robin */
  i: number; to: V3[];
  /** how many strokes (default: round(raysOnHand) at his distance: 7, 2, 0) */
  n?: number;
  /** their width at the sand and at the hand (m; default from the rays' own width there) and additive gain */
  w?: [number, number]; gain?: number; k?: number;
};
/** STROKES LIFTING INTO A GUARD: n strokes peel off the rays on the sand just in front of him and curl up to his palms
 *  (or his chest). They grow as the fan's front reaches him, a little apart. */
export const rayLift = (out: Stage, cam: CamInfo, F: FanField, T: FanTimes, t: number, o: LiftOpts) => {
  const gi = RAY_GUARDS[o.i], rg = F.pace * gi.paces, n = o.n ?? Math.round(raysOnHand(F, rg)), K = clamp01(o.k ?? 1);
  if (n <= 0 || !o.to.length || K < 0.02) return;
  const tq = (twos(t) * 2) / FPS, b = twos(t) % 3, back = Math.min(0.5, 0.27 * rg), t0 = reachTime(F, T, rg - back + 0.05);
  if (tq < t0) return;
  const r0 = rg - back, span = (0.65 / rg) / DEG, w = o.w ?? [rayW1(r0) * 0.6, rayW1(r0) * 0.3];
  const strokes: PStroke[] = [];
  for (let j = 0; j < n; j++) {
    const deg = gi.deg + (n > 1 ? (j / (n - 1) - 0.5) * span : 0), G = fanPoint(F, r0, deg, (F.ground ?? 0) + 0.02), E = o.to[j % o.to.length];
    const grow = easeOut((tq - t0 - j * 0.09) / 0.45), pts: V3[] = [];
    const G2 = fanPoint(F, r0 + 0.28, deg, (F.ground ?? 0) + 0.04), M: V3 = [E[0] + (G2[0] - E[0]) * 0.35, E[1] - 0.32 - 0.08 * Math.sin(j * 2.1), E[2] + (G2[2] - E[2]) * 0.35];
    for (let i = 0; i <= 14; i++) {
      const s = i / 14, a = (1 - s) ** 3, bb = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3, wob = 0.014 * Math.sin(s * 6 + j * 1.9 + 0.8 * b);
      pts.push([a * G[0] + bb * G2[0] + c * M[0] + d * E[0] + wob, a * G[1] + bb * G2[1] + c * M[1] + d * E[1], a * G[2] + bb * G2[2] + c * M[2] + d * E[2]]);
    }
    strokes.push({ pts, w0: w[0], w1: w[1], grow, seed: j * 2.3 + o.i * 5 });
  }
  const sp = guardSpot(F, o.i), anchor = toCam(cam, [sp[0], sp[1] + 0.6, sp[2]], 0.3);
  projCard(out, cam, anchor, strokes, `rlift|${o.i}|${n}|${twos(t)}`, b, (o.gain ?? 1.7) * K * shimmer(t), 384, 384);
};

const drawPalm = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,236,170,0.95)"); gr.addColorStop(0.22, "rgba(255,190,96,0.75)"); gr.addColorStop(0.55, "rgba(255,130,50,0.25)"); gr.addColorStop(1, "rgba(255,110,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
export type PalmOpts = { /** glow diameter (m; default 0.34) */ size?: number; /** additive gain at k = 1 (default 3.2) */ gain?: number; /** false: no light on the cards */ light?: boolean; /** false: no glow card, only the light on the cards */ card?: boolean };
/** SOFT WARM LIGHT IN A PALM at p: k = how warm (heatAt: 1 at one pace, 0.25 at two, 0.01 at ten). It also lights the
 *  card it sits on (his hands and face go warm). */
export const palmGlow = (out: Stage, cam: CamInfo, p: V3, k: number, t: number, o: PalmOpts = {}) => {
  if (k < 0.004) return;
  const fl = shimmer(t + p[0]), q = toCam(cam, p, 0.06), s = (o.size ?? 0.34) * (0.75 + 0.25 * Math.sqrt(clamp01(k)));
  if (o.card !== false) push(out, { key: "rpalm", cw: 128, ch: 128, draw: drawPalm, x: q[0], y: q[1], z: q[2], w: s, h: s, mode: "add", gain: (o.gain ?? 3.2) * k * fl });
  if (o.light !== false) out.glows.push({ p: toCam(cam, p, 0.25), col: [1.4 * k * fl, 0.66 * k * fl, 0.24 * k * fl], r: 0.6 + 0.9 * Math.sqrt(clamp01(k)) });
};

export type SweatCycle = { /** first bead (s) */ t0: number; /** seconds between beads (default 1.6) */ every?: number; /** which side of the face (screen) */ side?: -1 | 1; /** drop size (m; default 0.085) */ size?: number };
/** A SWEAT BEAD at the temple that pops and slides down, again every 1.6 s (fx2 sweat "bead"), from t0 */
export const hotSweat = (out: Stage, cam: CamInfo, temple: V3, t: number, o: SweatCycle) => {
  if (t < o.t0) return;
  const every = o.every ?? 1.6, n = Math.floor((t - o.t0) / every), side = o.side ?? (n % 2 ? -1 : 1);
  sweat(out, toCam(cam, temple, 0.08), t, cam, { t0: o.t0 + n * every, side, size: o.size ?? 0.085, mode: "bead", dur: 1.25 });
};

export type LoneSparkOpts = { /** the guard (default 2: ten paces) and his palm (the end of the flight) */ i?: number; palm: V3; /** the lens's vertical fov */ fov: number } & Partial<SparkOpts>;
/** THE LONE SPARK: the one bit of the fan that reaches ten paces. It leaves the fire at T.spark0, hops out along the
 *  dotted ray at guard 3's angle, rises to his palm and gutters out there at T.spark1 with the same little wisp as the
 *  lamp's spark in shot 16 (it IS fx_khichdi travelSpark). Returns its point while it lives (his eyes follow it). */
export const loneSpark = (out: Stage, cam: CamInfo, F: FanField, T: FanTimes, t: number, o: LoneSparkOpts): V3 | null => {
  const { i = 2, palm, fov, ...rest } = o, gi = RAY_GUARDS[i], rg = F.pace * gi.paces, y = (F.ground ?? 0) + 0.04;
  const path: V3[] = [fanPoint(F, 0.85, gi.deg, y + 0.15), fanPoint(F, rg * 0.3, gi.deg + 1.2, y), fanPoint(F, rg * 0.62, gi.deg - 0.8, y), fanPoint(F, rg - 0.45, gi.deg, y), [palm[0], palm[1] + 0.02, palm[2]]];
  return travelSpark(out, cam, t, { path, t0: T.spark0, t1: T.spark1, fov, px: 20, gain: 1.7, bob: 8, ...rest });
};

// ======================================================================================================
// REGISTRY (fx2 play(name, { out, cam, t, f }, p, opts)): p = the bonfire's flame centre for the fan and the lift
// ======================================================================================================
const fieldOf = (p: V3, o: Record<string, unknown>): FanField => ({ fire: p, dir: (o.dir as [number, number]) ?? [0, -1], pace: (o.pace as number) ?? 1.2, ground: o.ground as number | undefined });
const timesOf = (o: Record<string, unknown>): FanTimes => (o.T as FanTimes) ?? { lean: 0, reach1: 1, reach10: 4, spark0: 3, spark1: 4 };
registerFx("rayFan", (c, p, o) => { rayFan(c.out, c.cam, fieldOf(p, o), timesOf(o), c.t, o as FanOpts); });
registerFx("rayLift", (c, p, o) => { rayLift(c.out, c.cam, fieldOf(p, o), timesOf(o), c.t, o as unknown as LiftOpts); });
registerFx("palmGlow", (c, p, o) => palmGlow(c.out, c.cam, p, (o.k as number) ?? 1, c.t, o as PalmOpts));
registerFx("hotSweat", (c, p, o) => hotSweat(c.out, c.cam, p, c.t, { t0: (o.t0 as number) ?? 0, ...(o as Partial<SweatCycle>) }));
