// "BIRBAL'S KHICHDI": THE FILM'S OWN EFFECTS (owner FX). 2D cartoon cards pushed into the frame's Stage, like fxin.ts
// and fx2.ts: every effect is a PURE FUNCTION OF THE STORY TIME t (seconds; Remotion renders frames out of order), is
// deterministic (seeded hashes, no Math.random, no state) and takes its start times as explicit parameters: derive
// them from the words (shots.ts BEATS / timing.ts atIn) in the caller, or use the word-anchored wrappers in
// fx_beats.ts. THIS FILE IS SET-SAFE: it imports no shots / story / scenes module, so sets/*.ts may call it.
//
// Units: metres, +y up. `cam` is the frame's CamInfo (a set has it as fr.info, a scene as its `cam` argument).
// Sizes given in PIXELS are pixels of a 1080-wide frame and need the lens's vertical fov (deg): a set passes
// fr.cam.fov, a scene the fov of its VIEW (fx_beats.ts does it for you).
//
// WHO DRAWS WHAT (each thing exactly once per canvas):
//   SETS    (in update(fr), so the masters show them in BirbalPreview too)
//     twigFire(fr.out, fr.info, POINTS.fire, fr.t, { reach })      the cooking fire: flame, embers, the smoke thread
//     bonfire(fr.out, fr.info, POINTS.bonfire, fr.t, {})           flames to the waist, sparks, the pool that stops
//     lampDot(fr.out, fr.info, POINTS.lampWindow, fr.t, { fov })   12 px core + 45 px halo, slow flicker, never moves
//     goldThread(fr.out, fr.info, a, b, fr.t, { fov })             the thread on the water and its shimmer
//   SCENES  (in stage(); fx_beats.ts wraps these with the film's BEATS and POINTS)
//     breath, travelSpark, moonGlow, tiles + lightCone, coinGlow, pictureBubble
//
//   twigFire(out, cam, p, t, o)        p = the CENTRE of the flame (POINTS.fire). h 0.3 m; `reach` = the world height
//                                      where the smoke thread GIVES UP (pass about half the pot's underside height)
//   smokeThread(out, cam, p, t, o)     the thread alone, from p (the flame tip) up to o.top: straight, tries, slumps
//   bonfire(out, cam, p, t, o)         p = the centre of the flames (POINTS.bonfire); k = 0 is the dead fire at sunrise
//   firePool(out, p, t, o)             the warm pool on the ground alone (radius o.r, default 1.5 m: 3 m across)
//   breath(out, cam, mouth, t, o)      one character's breath in the cold: a slow rhythm, drifting AWAY from the face
//                                      (a profile blows forward; a front-on face lets it out beside the neck)
//   lampDot(out, cam, p, t, o)         the far lamp; lampFlicker(t) is its brightness (use it for a reflection)
//   goldThread(out, cam, a, b, t, o)   a = the foot of the lamp's reflection column, b = POINTS.threadEnd: THE THREAD itself,
//                                      a chain of uneven glints and brush dabs on the ripples; body: false = sliding glints only.
//                                      It follows the set's hand-drawn CURVE: registerThreadPath(pts) (the lake does it
//                                      at load) or o.path; threadPath(a, b) returns it
//   travelSpark(out, cam, t, o)        the dim orange spark along o.path from t0 to t1, dies with a wisp; returns its point.
//                                      A stretch of o.path between the thread's two ends follows the registered curve
//   moonGlow(out, cam, head, t, o)     the soft silver light that settles on head and shoulders from t0 (no ring: not a halo)
//   tiles(out, cam, F, T, t, o)        the three tile patches (1, 2 x 2, 10 x 10) popping on; o.guards lights the guards
//   lightCone(out, cam, F, T, t, o)    the faint cone of firelight that fans out (17a) and sweeps over the patches (17b)
//   tileLevels(T, t)                   how lit each patch is now, 0..[1, 0.45, 0.15] (drive a guard's acting with it)
//   coinGlow(out, cam, p, t, o)        gold light out of the open casket: bloom, spill, glints, light on the faces round it
//   pictureBubble(out, cam, p, t, o)   the messenger's speech bubble: a pot over a fire, NO writing
//   pxSize(cam, p, px, fov)            metres that `px` pixels (1080-wide frame) span at world point p
// All of them are also registered by name for fx2 play().
//
// RULES KEPT HERE: no steam, bubbles or lid rattle at the pot (the khichdi never cooks); nothing shrine-like (a cooking
// fire, a palace lamp; the moon glow has no ring and no rays); no frost; orange only on fire, lamp, coins, firelight.
import type { Stage, CamInfo, FxPlace } from "./cast";
import type { Pen } from "./toon";
import type { V3 } from "./sets/types";
import { fire } from "./fxin";
import { registerFx, glint, ting, camAxes } from "./fx2";

// ---------------- helpers ----------------
const TAU = Math.PI * 2, FPS = 30;
const INK = "#241726";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const frac = (x: number) => x - Math.floor(x);
const frameOf = (t: number) => Math.round(t * FPS);
const qz = (x: number, n: number) => Math.round(x * n) / n;
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const rgba = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
const mixHex = (a: string, b: string, k: number) => { const A = hexRgb(a), B = hexRgb(b); return "#" + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * clamp01(k)).toString(16).padStart(2, "0")).join(""); };
type G = CanvasRenderingContext2D;
const push = (out: Stage, f: FxPlace) => { out.fx.push(f); return f; };
const dist = (cam: CamInfo, p: V3) => Math.hypot(p[0] - cam.pos.x, p[1] - cam.pos.y, p[2] - cam.pos.z);
/** p moved d metres toward the lens */
export const toCam = (cam: CamInfo, p: V3, d: number): V3 => { const A = camAxes(cam, p); return [p[0] - A.f[0] * d, p[1] - A.f[1] * d, p[2] - A.f[2] * d]; };
/** p shifted in the screen plane: dx metres to screen right, dy metres up the screen */
export const inPlane = (cam: CamInfo, p: V3, dx: number, dy: number): V3 => {
  const A = camAxes(cam, p);
  return [p[0] + A.r[0] * dx + A.u[0] * dy, p[1] + A.r[1] * dx + A.u[1] * dy, p[2] + A.r[2] * dx + A.u[2] * dy];
};
/** metres that `px` pixels of a 1080-wide frame span at world point p, for a lens with vertical field of view `fov` (deg) */
export const pxSize = (cam: CamInfo, p: V3, px: number, fov = 50) => (px / 1080) * 2 * Math.tan((fov * Math.PI) / 360) * (9 / 16) * dist(cam, p);
/** the brightness of firelight this instant (about 1 +- 0.12): share it between a flame, its pool and what it lights */
export const fireFlicker = (t: number, seed = 0) => 1 + 0.07 * Math.sin(t * 17 + seed) + 0.05 * Math.sin(t * 29 + 2 * seed);
/** the point a fraction s (0 = a .. 1 = b) along the line a -> b AS SEEN from the lens: even steps of s are even steps
 *  on screen, however far apart a and b are in depth (the thread runs from 400 m away to 25 m) */
export const alongSeen = (cam: CamInfo, a: V3, b: V3, s: number): V3 => {
  const dA = dist(cam, a), dB = dist(cam, b);
  const ua = [(a[0] - cam.pos.x) / dA, (a[1] - cam.pos.y) / dA, (a[2] - cam.pos.z) / dA], ub = [(b[0] - cam.pos.x) / dB, (b[1] - cam.pos.y) / dB, (b[2] - cam.pos.z) / dB];
  const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2])));
  let k = clamp01(s);
  if (th > 1e-5) { const ph = k * th, na = dA * Math.sin(ph), nb = dB * Math.sin(th - ph); k = na / Math.max(1e-9, na + nb); }
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const angleSeen = (cam: CamInfo, a: V3, b: V3) => {
  const dA = dist(cam, a), dB = dist(cam, b);
  return Math.acos(Math.max(-1, Math.min(1, ((a[0] - cam.pos.x) * (b[0] - cam.pos.x) + (a[1] - cam.pos.y) * (b[1] - cam.pos.y) + (a[2] - cam.pos.z) * (b[2] - cam.pos.z)) / (dA * dB))));
};
/** the direction (FxPlace.rot of a card whose length runs along it) and the length a world vector v shows on screen at
 *  p. Unlike fx2 screenDir() it is true far off the lens axis and for vectors that run toward the lens (the thread). */
const seenDir = (cam: CamInfo, p: V3, v: V3) => {
  const A = camAxes(cam, p), f = A.f, k = A.r[0] * f[0] + A.r[1] * f[1] + A.r[2] * f[2];
  let rx = A.r[0] - k * f[0], ry = A.r[1] - k * f[1], rz = A.r[2] - k * f[2]; const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
  const ux = ry * f[2] - rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1] - ry * f[0];
  const dx = v[0] * rx + v[1] * ry + v[2] * rz, dy = v[0] * ux + v[1] * uy + v[2] * uz;
  return { rot: Math.atan2(dx, -dy), len: Math.hypot(dx, dy) };
};
/** a rounded rectangle path centred at (cx, cy) */
const rrect = (g: G, cx: number, cy: number, w: number, h: number, r: number) => {
  const x = cx - w / 2, y = cy - h / 2, q = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + w - q, y); g.quadraticCurveTo(x + w, y, x + w, y + q); g.lineTo(x + w, y + h - q);
  g.quadraticCurveTo(x + w, y + h, x + w - q, y + h); g.lineTo(x + q, y + h); g.quadraticCurveTo(x, y + h, x, y + h - q); g.lineTo(x, y + q); g.quadraticCurveTo(x, y, x + q, y); g.closePath();
};
/** canvas blur for soft drawings (a no-op where ctx.filter is missing) */
const blur = (g: G, px: number) => { try { g.filter = px > 0 ? `blur(${px.toFixed(1)}px)` : "none"; } catch { /* older canvas: stays crisp */ } };

// ======================================================================================================
// EMBERS (shared by the two fires)
// ======================================================================================================
const drawEmberDot = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,246,206,1)"); gr.addColorStop(0.25, "rgba(255,184,71,1)"); gr.addColorStop(0.55, "rgba(255,110,36,0.6)"); gr.addColorStop(1, "rgba(200,53,43,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
};
const emberDot = (out: Stage, p: V3, size: number, gain: number, flat = false) => {
  if (gain < 0.03 || size < 1e-4) return;
  push(out, { key: "kember", cw: 64, ch: 64, draw: drawEmberDot, x: p[0], y: p[1], z: p[2], w: size, h: size, flat, mode: "add", gain });
};
/** a small bright dot (a marker for checks and demos) */
export const glintDot = (out: Stage, p: V3, size: number, gain = 6) => emberDot(out, p, size, gain);
type EmberBed = { r: number; n: number; size: number; seed: number; k: number };
/** embers glowing in the ash round the foot of a fire (flat on the ground at p) */
const emberBed = (out: Stage, p: V3, t: number, o: EmberBed) => {
  for (let i = 0; i < o.n; i++) {
    const a = hash(i, o.seed + 20) * TAU, q = Math.sqrt(0.15 + 0.85 * hash(i, o.seed + 21)) * o.r;
    const fl = 0.5 + 0.5 * Math.sin(t * (2.2 + 3 * hash(i, o.seed + 22)) + TAU * hash(i, o.seed + 23));
    emberDot(out, [p[0] + Math.cos(a) * q, p[1] + 0.012, p[2] + Math.sin(a) * q * 0.75], o.size * (0.7 + 0.6 * hash(i, o.seed + 24)), 2.2 * o.k * (0.35 + 0.65 * fl), true);
  }
};
/** a bed of glowing coals seen through the logs: irregular orange-red blotches, darker cracks (4 drawings) */
const drawEmberGlow = (p: Pen, v: number) => {
  const g = p.g;
  blur(g, 3);
  for (let i = 0; i < 26; i++) {
    const a = hash(i, v * 7 + 1) * TAU, d = Math.sqrt(hash(i, v * 7 + 2)) * 46, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.9, rr = 7 + 13 * hash(i, v * 7 + 3);
    const hot = hash(i, v * 7 + 4), gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, hot > 0.7 ? "rgba(255,206,110,0.85)" : "rgba(255,120,40,0.7)"); gr.addColorStop(0.6, "rgba(220,70,24,0.35)"); gr.addColorStop(1, "rgba(160,40,20,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  blur(g, 0);
};
const emberGlow = (out: Stage, p: V3, t: number, size: number, seed: number, k: number) => {
  const v = (Math.floor(t * 4 + hash(seed, 6) * 4) % 4 + 4) % 4, fl = 0.85 + 0.15 * Math.sin(t * 3.1 + seed) + 0.06 * Math.sin(t * 7.3);
  push(out, { key: `kemberGlow|${v}`, cw: 128, ch: 128, draw: (pp) => drawEmberGlow(pp, v), x: p[0], y: p[1], z: p[2], w: size, h: size, flat: true, rot: hash(seed, 8) * TAU, mode: "add", gain: 1.5 * k * fl });
};
type Rising = { n: number; from: number; span: number; spread: number; rise: number; size: number; seed: number; k: number; gain?: number };
/** sparks that leave the flames, rise at most `rise` metres (never more: they die within a metre) and go out */
const risingSparks = (out: Stage, cam: CamInfo, p: V3, t: number, o: Rising) => {
  const A = camAxes(cam, p);
  for (let i = 0; i < o.n; i++) {
    const per = 1.15 + 0.85 * hash(i, o.seed + 1), c = t / per + hash(i, o.seed + 2), ph = frac(c), cyc = Math.floor(c);
    const h1 = hash(i * 7 + cyc, o.seed + 3), h2 = hash(i * 7 + cyc, o.seed + 4), h3 = hash(i * 7 + cyc, o.seed + 5);
    const rise = o.rise * (0.5 + 0.5 * h1), up = rise * (1 - (1 - ph) ** 2);
    const dx = (h2 - 0.5) * o.spread + Math.sin(ph * TAU * 1.2 + h3 * TAU) * 0.05 * (0.3 + ph) + (h3 - 0.5) * 0.22 * ph;
    const dz = (h3 - 0.5) * o.spread * 0.5;
    const q: V3 = [p[0] + A.r[0] * dx - A.f[0] * dz, p[1] + o.from + o.span * h2 + up, p[2] + A.r[2] * dx - A.f[2] * dz];
    const env = smooth(ph / 0.08) * (1 - ph) ** 1.6 * (0.7 + 0.3 * Math.sin(t * 23 + i * 2.1));
    emberDot(out, q, o.size * (1 - 0.55 * ph) * (0.7 + 0.6 * h1), (o.gain ?? 3) * o.k * env);
  }
};

// ======================================================================================================
// 1. THE TWIG FIRE AND ITS SMOKE THREAD
// ======================================================================================================
const TH_W = 192, TH_H = 1024, TH_HEAD = 1.2; // the card is TH_HEAD x the thread's reach tall (room for the try and the curl)
type ThreadDraw = { fr: number; seed: number; wpx: number; col: string; shade: string; warm: number; cycle: number; a: number };
/** where the thread is in its try-and-give-up cycle: how far it reaches (0.86..1 of its top) and how far its tip has
 *  curled over (0.3..1) */
const threadCycle = (tau: number, seed: number, cycle: number) => {
  const c = tau / cycle + hash(seed, 7), phi = frac(c), cyc = Math.floor(c);
  let reach: number, curl: number;
  if (phi < 0.6) { reach = 0.86 + 0.14 * smooth(phi / 0.6); curl = 0.3 + 0.08 * phi; }                                   // it climbs, hopeful
  else if (phi < 0.72) { const q = (phi - 0.6) / 0.12; reach = 1 - 0.012 * Math.sin(q * TAU * 2); curl = 0.35 + 0.65 * smooth(q); } // wavers at the top
  else { const q = (phi - 0.72) / 0.28; reach = 1 - 0.14 * smooth(q); curl = 1 - 0.7 * smooth(q); }                        // gives up, slumps
  return { reach, curl, side: hash(cyc, seed + 3) < 0.5 ? -1 : 1, phi };
};
/** a smooth 1D value noise (0..1) for the wisp's breaks */
const vn1 = (x: number, s: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; };
/** (QA round: it read as a crisp white rod with a cotton-ball puff on top) A SOFT, TRANSLUCENT, GREY-WHITE WISP: it
 *  leaves the flame tip as a faint line, rises nearly straight and wavers a little more the higher it gets; from about
 *  a quarter of the way up it splits into two or three thin strands that drift apart, each breaking into pieces (the
 *  breaks rise with the smoke), and everything fades to nothing at its top. Soft edges (blurred), never solid white,
 *  no hook, no puff. */
const drawThread = (p: Pen, d: ThreadDraw) => {
  const g = p.g, tau = d.fr / FPS, cx = TH_W / 2, by = TH_H - 12, full = (TH_H - 24) / TH_HEAD;
  const { reach, side } = threadCycle(tau, d.seed, d.cycle), len = full * reach, N = 96;
  const colAt = (c: string, u: number) => mixHex(c, "#ffc890", d.warm * (1 - smooth(u / 0.25)));
  g.lineCap = "butt"; g.lineJoin = "round";
  // strand 0 is the main thread; 1 and 2 peel off it to either side and are fainter
  const strand = (s: number) => {
    const pts: [number, number][] = [], ws: number[] = [], as: number[] = [];
    const dir = s === 0 ? 0 : s === 1 ? side : -side, start = s === 1 ? 0.24 : 0.4;
    for (let i = 0; i <= N; i++) {
      const u = i / N, split = s ? smooth((u - start) / 0.35) : 0;
      const wob = (1.5 + 10 * u ** 1.7) * Math.sin(TAU * (1.25 * u - tau * 0.34) + d.seed * 1.7 + s * 1.9) + 2 * u * Math.sin(TAU * (3.1 * u - tau * 0.8) + d.seed + s * 2.3);
      pts.push([cx + wob + dir * split * (5 + 20 * u) * (s === 2 ? 0.8 : 1), by - u * len * (s === 0 ? 1 : s === 1 ? 0.88 : 0.8)]);
      ws.push(d.wpx * (0.8 + 1.3 * u) * (s ? 0.65 : 1));
      const brk = smooth((vn1(u * 6.5 - tau * 0.85 + s * 3.1, d.seed + 11 + s) - 0.35) / 0.3), breakK = smooth((u - 0.22) / 0.3);
      const fade = (1 - smooth((u - 0.4) / 0.55)) ** 1.1;
      as.push((s ? 0.26 * split : 0.5) * fade * (1 - breakK + breakK * brk) * smooth(u / 0.05));
    }
    return { pts, ws, as };
  };
  const draw = (S: ReturnType<typeof strand>, wk: number, ak: number, col: string) => {
    for (let i = 0; i < N; i++) {
      const a = 0.5 * (S.as[i] + S.as[i + 1]) * ak * d.a;
      if (a < 0.008) continue;
      g.strokeStyle = rgba(colAt(col, i / N), a); g.lineWidth = Math.max(1, 0.5 * (S.ws[i] + S.ws[i + 1]) * wk);
      g.beginPath(); g.moveTo(S.pts[i][0], S.pts[i][1]); g.lineTo(S.pts[i + 1][0], S.pts[i + 1][1] - 0.6); g.stroke();
    }
  };
  blur(g, Math.max(1.2, d.wpx * 0.3));
  const A = strand(0), B = strand(1), C = strand(2);
  for (const S of [A, B, C]) draw(S, 2.4, 0.3, d.shade);             // a faint cool edge so it reads on pale stone and sky
  for (const S of [A, B, C]) draw(S, 1, 1, d.col);
  blur(g, 0);
};
export type ThreadOpts = {
  /** world height (y) where the thread gives up; default p[1] + 0.95 m. In the courtyard pass about HALF the height of
   *  the pot's underside, so a clear metre of empty air is left under the pot (the film's joke). */
  top?: number;
  /** width at the foot (m; default 0.024: a thin wisp; it widens to about 2.3 x by the top, fading and breaking up) */
  w?: number;
  seed?: number;
  /** strength 0..1 */
  k?: number;
  /** unlit colours: the thread and its cool edge (defaults grey-white #D8D4CC and a grey-violet); give darker ones at night if the look needs it */
  col?: string; shade?: string;
  /** how much the foot of the thread takes the fire's warm colour (0..1, default 0.45) */
  warm?: number;
  /** seconds of one try-and-give-up cycle (default 3.6) */
  cycle?: number;
};
/** A SINGLE THREAD OF SMOKE from p (the flame tip): a thin translucent wisp that rises nearly straight, tries for the
 *  pot, wavers, thins and breaks up, and gives up at o.top; then it tries again. Drawn on ones (it moves every frame). */
export const smokeThread = (out: Stage, cam: CamInfo, p: V3, t: number, o: ThreadOpts = {}) => {
  const k = clamp01(o.k ?? 1), L = Math.max(0.15, (o.top ?? p[1] + 0.95) - p[1]);
  if (k < 0.03) return;
  const Hc = L * TH_HEAD * (TH_H / (TH_H - 24)), Wc = Hc * (TH_W / TH_H), ppm = TH_H / Hc;
  // (QA round) the wisp never gets thicker than about 4 px at 1080 wide, however close the lens: in a close-up a 2.4 cm
  // thread became a rod. Its width is held to ~0.0016 of its distance from the lens (fov about 35-50 deg).
  const dl = Math.hypot(p[0] - cam.pos.x, p[1] + L / 2 - cam.pos.y, p[2] - cam.pos.z), wm = Math.min(o.w ?? 0.024, 0.0016 * dl);
  const d: ThreadDraw = { fr: frameOf(t), seed: o.seed ?? 0, wpx: Math.max(2, Math.round(wm * ppm)), col: o.col ?? "#d8d4cc", shade: o.shade ?? "#8f8aa6", warm: o.warm ?? 0.45, cycle: o.cycle ?? 3.6, a: qz(k, 10) };
  push(out, { key: `kthread|${d.fr}|${d.seed}|${d.wpx}|${d.col}|${d.shade}|${d.warm}|${d.cycle}|${d.a}`, cw: TH_W, ch: TH_H, draw: (pp) => drawThread(pp, d),
    x: p[0], y: p[1] + Hc / 2 - (12 / TH_H) * Hc, z: p[2], w: Wc, h: Hc, mode: "soft", yawOnly: true });
};
/** the world height the thread's tip reaches at time t (for an eye-line: the cat, the emperor's look up) */
export const threadTip = (p: V3, t: number, o: ThreadOpts = {}) => p[1] + ((o.top ?? p[1] + 0.95) - p[1]) * threadCycle(frameOf(t) / FPS, o.seed ?? 0, o.cycle ?? 3.6).reach;

export type TwigFireOpts = {
  /** flame height (m): the cartoon 0.3 */
  h?: number;
  /** world height (y) where the smoke thread gives up (see ThreadOpts.top); default 0.9 m above the flame */
  reach?: number;
  /** 0..1: how alive the fire is (1 = burning; under 0.02 only the thread is left) */
  k?: number;
  /** warm light on the faces and walls round it: a multiplier (default 1), or false when the set lights it itself */
  light?: number | false;
  /** radius of that light (m): about 1.2 in daylight, 2.6 at blue hour (default 2.4) */
  glowR?: number;
  smoke?: boolean; embers?: boolean; seed?: number;
  smokeCol?: string; smokeShade?: string;
};
/** THE TWIG FIRE: a tiny three-tongued flame with its centre at p (POINTS.fire), embers in the ash, two or three
 *  sparks that die at once, and the single smoke thread that gives up halfway to the pot. Never anything at the pot. */
export const twigFire = (out: Stage, cam: CamInfo, p: V3, t: number, o: TwigFireOpts = {}) => {
  const h = o.h ?? 0.3, k = clamp01(o.k ?? 1), seed = o.seed ?? 0, y0 = p[1] - h * 0.5, base: V3 = [p[0], y0, p[2]];
  if (k > 0.02) {
    fire(out, base, h, t, { seed, k, tongues: 3, embers: false, smoke: false, light: false, gain: 2.1 });
    if (o.embers !== false) {
      emberBed(out, [p[0], y0 - 0.03, p[2]], t, { r: h * 0.5, n: 7, size: h * 0.085, seed, k });
      risingSparks(out, cam, base, t, { n: 4, from: h * 0.45, span: h * 0.35, spread: h * 0.5, rise: h * 1.1, size: h * 0.06, seed, k, gain: 2.6 });
    }
  }
  if (o.smoke !== false) smokeThread(out, cam, [p[0], y0 + h * (0.45 + 0.4 * k), p[2]], t, { top: o.reach ?? y0 + h + 0.9, seed, col: o.smokeCol, shade: o.smokeShade, k: 0.6 + 0.4 * k });
  if (o.light !== false && k > 0.02) {
    const fl = fireFlicker(t, seed) * k * (o.light ?? 1), q = toCam(cam, [p[0], p[1] + 0.1, p[2]], 0.1);
    out.glows.push({ p: q, col: [1.0 * fl, 0.55 * fl, 0.2 * fl], r: o.glowR ?? 2.4 });
  }
};

// ======================================================================================================
// 2. THE BONFIRE AND ITS POOL OF LIGHT
// ======================================================================================================
/** the pool's outline: a soft blob whose edge dances a little between the four variants */
const poolPath = (g: G, v: number, k: number) => {
  g.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * TAU, r = 112 * k * (1 + 0.04 * Math.sin(3 * a + v * 1.7) + 0.03 * Math.sin(5 * a - v * 2.3));
    const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
};
/** additive light: two soft steps, so the pool has a body and an edge that visibly STOPS */
const drawPool = (p: Pen, v: number) => {
  const g = p.g;
  blur(g, 7);
  for (const [k, a] of [[0.92, 0.2], [0.74, 0.2], [0.52, 0.24], [0.3, 0.3]] as const) { poolPath(g, v, k); g.fillStyle = `rgba(255,152,70,${a})`; g.fill(); }
  blur(g, 0);
};
/** multiply tint (the blob material): takes the blue out of the moonlit sand inside the pool, nothing outside it */
const drawPoolTint = (p: Pen, v: number, k: number) => {
  const g = p.g;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  blur(g, 8);
  const mixW = (c: number) => Math.round(255 - (255 - c) * k);
  poolPath(g, v, 0.88); g.fillStyle = `rgb(255,${mixW(232)},${mixW(206)})`; g.fill();
  poolPath(g, v, 0.6); g.fillStyle = `rgb(255,${mixW(214)},${mixW(170)})`; g.fill();
  blur(g, 0);
};
export type PoolOpts = { /** radius (m): 1.5 = a pool 3 m across */ r?: number; k?: number; seed?: number; gain?: number; /** false: no multiply tint, light only */ tint?: boolean };
/** THE WARM POOL a fire throws on the ground at p (a ground point): it has a clear soft edge and STOPS (VISUAL_REFS
 *  §3.6: nothing warm reaches the water, or the man). */
export const firePool = (out: Stage, p: V3, t: number, o: PoolOpts = {}) => {
  const r = o.r ?? 1.5, k = clamp01(o.k ?? 1), seed = o.seed ?? 0;
  if (k < 0.02) return;
  const v = Math.floor(t * 7.5 + 1e-4) % 4, fl = fireFlicker(t, seed), s = 2 * r * 1.14 * (1 + 0.012 * Math.sin(t * 9.1 + seed));
  if (o.tint !== false) { const kq = qz(k, 4); if (kq > 0) push(out, { key: `blob|kpoolT|${v}|${kq}`, cw: 256, ch: 256, draw: (pp) => drawPoolTint(pp, v, kq), x: p[0], y: p[1] + 0.005, z: p[2], w: s, h: s, flat: true }); }
  push(out, { key: `kpool|${v}`, cw: 256, ch: 256, draw: (pp) => drawPool(pp, v), x: p[0], y: p[1] + 0.011, z: p[2], w: s, h: s, flat: true, mode: "add", gain: (o.gain ?? 0.62) * k * fl });
};
export type BonfireOpts = {
  /** flame height (m): to a man's waist, 0.95 */
  h?: number;
  /** 0..1: 1 = burning; 0 = the DEAD fire of the sunrise (a thin grey thread off the ash, no light, no pool) */
  k?: number;
  /** height of the sand under it (default 0) */
  ground?: number;
  /** radius of the pool of light on the sand (m; default 1.5), or false */
  pool?: number | false;
  /** light on the guards round it: a multiplier (default 1), or false when the set lights it itself; its radius (default 3) */
  light?: number | false; glowR?: number;
  /** number of sparks in the air (default 12), or false */
  sparks?: number | false;
  seed?: number;
};
/** THE GUARDS' BONFIRE: three flames (the tallest to a man's waist) with their centre at p (POINTS.bonfire), an ember
 *  bed, sparks that rise and die within a metre, the pool of light that stops, and its light. The logs are the set's. */
export const bonfire = (out: Stage, cam: CamInfo, p: V3, t: number, o: BonfireOpts = {}) => {
  const h = o.h ?? 0.95, k = clamp01(o.k ?? 1), seed = o.seed ?? 0, gy = o.ground ?? 0, y0 = Math.max(gy + 0.02, p[1] - h * 0.46), base: V3 = [p[0], y0, p[2]];
  if (k <= 0.02) { smokeThread(out, cam, [p[0], gy + 0.1, p[2]], t, { top: gy + 1.05, w: 0.035, seed: seed + 5, col: "#cfcac6", shade: "#8f8a94", warm: 0, k: 0.55, cycle: 5 }); return; }
  const A = camAxes(cam, base), hl = Math.hypot(A.f[0], A.f[2]) || 1;
  const at = (dx: number, dz: number): V3 => [base[0] + A.r[0] * dx - (A.f[0] / hl) * dz, y0, base[2] + A.r[2] * dx - (A.f[2] / hl) * dz]; // dz > 0 = nearer the lens
  fire(out, at(-0.2 * h, -0.04), h * 0.62, t + 0.31, { seed: seed + 1, k, tongues: 3, embers: false, light: false, gain: 2.1 });
  fire(out, at(0.19 * h, -0.02), h * 0.72, t + 0.67, { seed: seed + 2, k, tongues: 3, embers: false, light: false, gain: 2.1 });
  fire(out, at(0, 0.03), h, t, { seed, k, tongues: 5, embers: false, light: false, gain: 2.5 });
  // the coals: a mottled, irregular glow under the logs and a scatter of small embers (many and uneven, so no two of
  // them pair up into eyes when the tile view looks down on the fire)
  emberGlow(out, [p[0], gy + 0.06, p[2]], t, h * 1.0, seed, k);
  emberBed(out, [p[0], gy + 0.012, p[2]], t, { r: h * 0.5, n: 24, size: h * 0.032, seed: seed + 40, k: k * 0.8 });
  if (o.sparks !== false) risingSparks(out, cam, base, t, { n: o.sparks ?? 12, from: h * 0.45, span: h * 0.45, spread: h * 0.45, rise: 0.95, size: 0.034, seed, k });
  if (o.pool !== false) firePool(out, [p[0], gy, p[2]], t, { r: o.pool ?? 1.5, k, seed });
  if (o.light !== false) {
    const fl = fireFlicker(t, seed) * k * (o.light ?? 1), q = toCam(cam, [p[0], y0 + h * 0.6, p[2]], 0.1);
    out.glows.push({ p: q, col: [1.1 * fl, 0.55 * fl, 0.2 * fl], r: o.glowR ?? 3 });
  }
};

// ======================================================================================================
// 3. BREATH IN THE COLD
// ======================================================================================================
const drawBreath = (p: Pen, v: number, a: number) => {
  // (QA round: the puffs read as cotton balls) a soft, translucent breath: loose lobes, blurred, never solid white
  const g = p.g, lobes: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) lobes.push([64 + (hash(i, v * 5 + 1) - 0.5) * 60, 62 + (hash(i, v * 5 + 2) - 0.5) * 30, 18 + 16 * hash(i, v * 5 + 3)]);
  blur(g, 4);
  for (const [x, y, r] of lobes) { const gr = g.createRadialGradient(x + 3, y + 6, 0, x + 3, y + 6, r * 1.1); gr.addColorStop(0, `rgba(150,160,205,${(0.16 * a).toFixed(3)})`); gr.addColorStop(1, "rgba(150,160,205,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  for (const [x, y, r] of lobes) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(244,246,252,${(0.42 * a).toFixed(3)})`); gr.addColorStop(0.55, `rgba(240,243,252,${(0.22 * a).toFixed(3)})`); gr.addColorStop(1, "rgba(236,240,250,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  blur(g, 0);
};
/** where a puff is, u = 0..1 through its life, as [right, up] offsets (m, for a character of scale 1) from the mouth:
 *  a PROFILE blows it forward (dir) and it lifts a little; a FRONT-ON face lets it out beside the neck, under the jaw,
 *  and it slides out past the head's edge before it rises beside the cheek: it is never over the face. */
export const breathPath = (front: boolean, dir: number, u: number, low = false): [number, number] => {
  const e = easeOut(u);
  if (!front) return [dir * (0.09 + 0.34 * e), -0.02 + 0.1 * u * u];
  return low ? [dir * (0.15 + 0.27 * e), -0.22 - 0.02 * u] : [dir * (0.15 + 0.37 * e), -0.21 + 0.17 * smooth((u - 0.3) / 0.7)];
};
export type BreathOpts = {
  /** which way the puff leaves, on screen: +1 right, -1 left. A PROFILE breathes the way it faces; default from the seed */
  dir?: -1 | 1;
  /** true for a front-on card: the puff shows BESIDE THE NECK, under the jaw, slides out past the head's edge and
   *  rises beside the cheek, so it never crosses its own face (fx_beats breathAll also keeps it off the neighbours') */
  front?: boolean;
  /** one per character, so nobody breathes in step */
  seed?: number;
  /** seconds between breaths (default 3.4, slow; the shivering man about 2.3) and one puff's life (default 1.3) */
  period?: number; life?: number;
  /** the puff's final size (m; default 0.23) and strength (default 1; 0 = none) */
  size?: number; k?: number;
  /** the character's scale (the offsets from the mouth scale with it; default 1) */
  scale?: number;
  /** front-on only: the puff stays low, under the jaw line, and does not rise beside the cheek (for a tight row) */
  low?: boolean;
};
/** ONE CHARACTER'S BREATH: two soft white puffs per breath that appear clear of the mouth, drift AWAY from the face and
 *  fade. `mouth` = the mouth point in the world (fx_beats.ts breathOf() reads it off a placed card). A profile blows
 *  forward; a front-on face lets it out beside the neck. */
export const breath = (out: Stage, cam: CamInfo, mouth: V3, t: number, o: BreathOpts = {}) => {
  const seed = o.seed ?? 0, period = o.period ?? 3.4, life = Math.min(period * 0.8, o.life ?? 1.3), k = clamp01(o.k ?? 1), sc = o.scale ?? 1;
  if (k <= 0.02) return;
  const c = t / period + hash(seed, 11), ph = frac(c) * period, cyc = Math.floor(c);
  if (ph > life + 0.2) return;
  const dir = o.dir ?? (hash(seed, 5) < 0.5 ? -1 : 1), front = !!o.front, size = (o.size ?? 0.23) * (o.low ? 0.8 : 1);
  const m = toCam(cam, mouth, 0.06);
  for (let j = 0; j < 2; j++) {
    const u = (ph - j * 0.17) / life;
    if (u <= 0 || u >= 1) continue;
    const sj = size * (j ? 0.68 : 1) * (0.32 + 0.68 * easeOut(u * 1.4)), wob = Math.sin(u * 5 + seed + j) * 0.012, [bx, by] = breathPath(front, dir, u, o.low);
    const q = inPlane(cam, m, bx * sc, by * sc + wob), v = (((cyc + j + Math.round(seed)) % 3) + 3) % 3, env = smooth(u / 0.16) * (1 - u) ** 1.2 * (j ? 0.8 : 1);
    const aq = Math.round(clamp01(0.95 * k * env) * 12) / 12;
    if (aq <= 0) continue;
    push(out, { key: `kbreath|${v}|${aq}`, cw: 128, ch: 128, draw: (pp) => drawBreath(pp, v, aq), x: q[0], y: q[1], z: q[2], w: sj * 1.3, h: sj, rot: -dir * 0.25 * u, mode: "soft" });
  }
};

// ======================================================================================================
// 9. THE LAMP DOT AND THE GOLD THREAD
// ======================================================================================================
const drawLampCore = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,246,214,1)"); gr.addColorStop(0.46, "rgba(255,233,168,1)"); gr.addColorStop(0.62, "rgba(255,196,96,0.55)"); gr.addColorStop(1, "rgba(255,170,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
};
const drawLampHalo = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,190,90,0.62)"); gr.addColorStop(0.35, "rgba(255,179,71,0.42)"); gr.addColorStop(0.72, "rgba(255,160,60,0.2)"); gr.addColorStop(1, "rgba(255,150,50,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
/** the lamp's brightness (0.6..1): a slow breathing flicker and a short gutter every few seconds. Never a position. */
export const lampFlicker = (t: number, seed = 0) => {
  const n = 0.5 + 0.25 * Math.sin(t * 4.4 + seed) + 0.15 * Math.sin(t * 11.9 + 1.3 + seed * 2) + 0.1 * Math.sin(t * 19.3 + 2.1);
  const q = frac(t / 3.7 + hash(seed, 3)), dip = q < 0.07 ? Math.sin((q / 0.07) * Math.PI) : 0;
  return (0.84 + 0.16 * n) * (1 - 0.28 * dip);
};
export type LampOpts = {
  /** the lens's vertical fov (deg): a set passes fr.cam.fov. The dot keeps its pixel size in every view. */
  fov?: number;
  /** diameters in px of a 1080-wide frame: the hot core (12) and the halo (45): the plan's minimum sizes */
  core?: number; halo?: number;
  /** 0 = unlit (the morning) .. 1 */
  k?: number; seed?: number;
};
/** THE PALACE LAMP at p (POINTS.lampWindow): a hot 12 px core that blooms and a 45 px halo, flickering slowly. It only
 *  changes brightness: ITS POSITION NEVER MOVES (MATCH 1 keeps the dot still), and the same seed gives the same
 *  flicker on both sides of the match. */
export const lampDot = (out: Stage, cam: CamInfo, p: V3, t: number, o: LampOpts = {}) => {
  const k = clamp01(o.k ?? 1);
  if (k <= 0.01) return;
  const fov = o.fov ?? 50, fl = lampFlicker(t, o.seed ?? 0);
  const q = toCam(cam, p, pxSize(cam, p, o.halo ?? 45, fov) * 0.75 + 0.3); // in front of the wall, so no niche clips the billboards
  const c = pxSize(cam, q, (o.core ?? 12) * 1.9, fov), hs = pxSize(cam, q, (o.halo ?? 45) * 1.3, fov) * (0.95 + 0.07 * fl);
  push(out, { key: "klampHalo", cw: 128, ch: 128, draw: drawLampHalo, x: q[0], y: q[1], z: q[2], w: hs, h: hs, mode: "add", gain: 0.62 * k * (0.7 + 0.3 * fl) });
  push(out, { key: "klampCore", cw: 64, ch: 64, draw: drawLampCore, x: q[0], y: q[1], z: q[2], w: c, h: c, mode: "add", gain: 3.4 * k * fl });
};
export type GoldThreadOpts = {
  /** the lens's vertical fov (deg) */
  fov?: number;
  /** (unused since the QA round: the thread is dabs now; kept so older callers compile) */
  px?: number; n?: number;
  /** travelling glints (default 4) */
  glints?: number;
  /** false: draw only the shimmer (glints and twinkles) over a thread the set has painted itself (the lake does) */
  body?: boolean;
  /** the thread's polyline on the water from a to b (default: the path the set registered with registerThreadPath()
   *  when its ends are a and b, else the straight line a -> b) */
  path?: V3[];
  k?: number; seed?: number;
};
// ---------------- the thread's path (the set draws a hand-drawn CURVE; the glints and the spark ride on it) ----------------
let THREAD_PATH: V3[] | null = null;
/** the lake set registers its painted thread's polyline once, at module load (constant data, not frame state): the
 *  glints (goldThread) and the travelling spark (travelSpark) then follow the curve between its two ends */
export const registerThreadPath = (pts: V3[]) => { THREAD_PATH = pts.length >= 2 ? pts.map((p) => [p[0], p[1], p[2]] as V3) : null; };
const near3 = (a: V3, b: V3) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 0.05;
/** the polyline from a to b: the registered curve when a and b are its ends (either way round), else [a, b] */
export const threadPath = (a: V3, b: V3): V3[] => {
  const P = THREAD_PATH;
  if (P && near3(a, P[0]) && near3(b, P[P.length - 1])) return P;
  if (P && near3(b, P[0]) && near3(a, P[P.length - 1])) return [...P].reverse();
  return [a, b];
};
/** a polyline's cumulative angles AS SEEN from the lens (radians): even steps of it are even steps on screen */
const seenLengths = (cam: CamInfo, P: V3[]) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.max(1e-7, angleSeen(cam, P[i - 1], P[i]))); return c; };
/** the point a fraction s (0..1) along a polyline AS SEEN, and the segment's direction */
const alongPath = (cam: CamInfo, P: V3[], cum: number[], s: number): { p: V3; i: number } => {
  const x = clamp01(s) * cum[cum.length - 1];
  let i = 0;
  while (i < P.length - 2 && x > cum[i + 1]) i++;
  const f = (x - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]);
  return { p: alongSeen(cam, P[i], P[i + 1], f), i };
};
const drawThreadGlint = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 16, 0, 64, 16, 64);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.18, "rgba(255,214,128,0.85)"); gr.addColorStop(0.45, "rgba(255,180,80,0.28)"); gr.addColorStop(1, "rgba(255,160,60,0)");
  g.save(); g.scale(1, 0.25); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.restore();
};
/** a brush dab of light lying on a ripple: a short horizontal stroke, fat in the middle, ragged and tapering at the
 *  ends (3 drawings; they swap on fours, the redraw boil) */
const drawThreadDab = (p: Pen, v: number) => {
  const g = p.g, W = 128, H = 32, cy = H / 2;
  blur(g, 1.2);
  for (let k = 0; k < 3; k++) {
    const ox = (hash(k, v * 5 + 1) - 0.5) * 26, oy = (hash(k, v * 5 + 2) - 0.5) * 6, len = 34 + 26 * hash(k, v * 5 + 3), th = 4 + 4 * hash(k, v * 5 + 4);
    const x0 = W / 2 + ox - len / 2, x1 = W / 2 + ox + len / 2;
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, "rgba(255,190,90,0)"); gr.addColorStop(0.3, "rgba(255,214,130,0.75)"); gr.addColorStop(0.5, "rgba(255,240,190,1)"); gr.addColorStop(0.75, "rgba(255,206,120,0.7)"); gr.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(W / 2 + ox, cy + oy, len / 2, th, 0, 0, TAU); g.fill();
  }
  blur(g, 0);
};
/** THE GOLD THREAD on the water from a (the foot of the lamp's reflection column) to b (POINTS.threadEnd, in front of
 *  the man). (QA round: the user and QA read the painted stroke as a laser.) It is now drawn the way light lies on
 *  moving water: a chain of uneven glints and short brush DABS sitting on the ripples (each one horizontal on screen,
 *  of its own length, brightness and slow twinkle, a few pixels off the path, the gaps between them irregular), with
 *  now and then one that flares softly, and a few brighter glints sliding down it toward him. It follows the set's
 *  hand-drawn curve (o.path or the registered path), so it reads as a curve at phone size. It is painted, not a
 *  reflection (a true reflection would point at the lens). body: false = only the sliding glints. */
export const goldThread = (out: Stage, cam: CamInfo, a: V3, b: V3, t: number, o: GoldThreadOpts = {}) => {
  const k = clamp01(o.k ?? 1);
  if (k <= 0.01) return;
  const fov = o.fov ?? 50, seed = o.seed ?? 0, NG = o.glints ?? 4, body = o.body !== false;
  const P = o.path ?? threadPath(a, b), cum = seenLengths(cam, P), tot = cum[cum.length - 1];
  const v4 = Math.floor(t * 7.5 + 1e-4);                                 // the dabs are redrawn on fours
  if (body) {
    // walk the curve in screen pixels: the gaps between dabs are uneven (5..22 px at 1080 wide)
    const mid = alongPath(cam, P, cum, 0.5).p, pxPerRad = pxSize(cam, mid, 1, fov) > 0 ? dist(cam, mid) / pxSize(cam, mid, 1, fov) : 1000;
    const Lpx = tot * pxPerRad;
    let s = 0, i = 0;
    while (s < 1 && i < 160) {
      const h1 = hash(i, seed + 21), h2 = hash(i, seed + 22), h3 = hash(i, seed + 23), h4 = hash(i, seed + 24);
      // brighter and longer at the lamp end and near him; a gentle shimmer runs down toward him
      const end = Math.max(Math.exp(-s * 9), smooth((s - 0.6) / 0.4));
      const len = (10 + 22 * h1 ** 1.4) * (0.85 + 0.5 * end), th = len * (0.13 + 0.07 * h2);
      const tw = 0.62 + 0.38 * Math.sin(t * (0.6 + 1.1 * h3) + TAU * h4);
      const sh = 0.8 + 0.2 * Math.sin(TAU * (s * 2.4 - t * 0.11));
      const flare = (() => { const c = t / (2.2 + 1.8 * h2) + h1, ph = c - Math.floor(c); return hash(Math.floor(c), i + seed) < 0.12 ? Math.sin(Math.PI * clamp01(ph / 0.35)) : 0; })();
      const m = alongPath(cam, P, cum, s).p, one = pxSize(cam, m, 1, fov), off = (h3 - 0.5) * 2 * (1.5 + 3.5 * h2) * (0.8 + 0.4 * Math.sin(t * 0.7 + i));
      const q = inPlane(cam, m, 0, off * one + th * one * 0.3);
      const gain = k * (0.75 + 0.9 * end) * tw * sh * (1 + 1.3 * flare) * (0.7 + 0.6 * h4);
      const v = (i + v4) % 3;
      if (gain > 0.03) push(out, { key: `kthreadDab|${v}`, cw: 128, ch: 32, draw: (pp) => drawThreadDab(pp, v), x: q[0], y: q[1], z: q[2], w: len * one * (1 + 0.25 * flare), h: Math.max(2.0, th * 1.4) * one * 1.6, mode: "add", gain: gain * 0.9 });
      // a sparkle on some dabs: a tiny bright point that comes and goes slowly
      if (h2 > 0.72) { const sp = Math.sin(t * (0.9 + h1) + 5 * h3) ** 2; if (sp > 0.35) push(out, { key: "kthreadGlint", cw: 128, ch: 32, draw: drawThreadGlint, x: q[0], y: q[1], z: q[2], w: 6 * one, h: 6 * one * 0.3, mode: "add", gain: 1.6 * k * sp }); }
      s += (4 + 26 * hash(i, seed + 25) ** 1.8) * (1 - 0.3 * end) / Math.max(1, Lpx); i++;
    }
  }
  // the travelling glints: a few brighter ones slide slowly down the curve toward the man
  for (let j = 0; j < NG; j++) {
    const s = frac(t * 0.07 + j / NG + 0.13 * hash(j, seed + 2)), env = Math.sin(Math.PI * s) ** 0.6;
    const m = alongPath(cam, P, cum, s).p, one = pxSize(cam, m, 1, fov), L = one * (10 + 10 * s);
    const q = inPlane(cam, m, 0, one * 2.5);
    push(out, { key: "kthreadGlint", cw: 128, ch: 32, draw: drawThreadGlint, x: q[0], y: q[1], z: q[2], w: L, h: L * 0.32, mode: "add", gain: 1.2 * k * env });
  }
};

// ======================================================================================================
// 4. THE TRAVELLING SPARK
// ======================================================================================================
const drawSpark = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,244,206,1)"); gr.addColorStop(0.12, "rgba(255,206,110,1)"); gr.addColorStop(0.3, "rgba(255,150,56,1)"); gr.addColorStop(0.42, "rgba(255,122,40,0.8)"); gr.addColorStop(0.56, "rgba(255,104,30,0.22)"); gr.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
const drawPalmWisp = (p: Pen) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round";
  blur(g, 1.5);
  for (const [w, col] of [[15, "rgba(170,172,196,0.5)"], [8, "rgba(236,236,244,0.95)"]] as const) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(32, 120);
    g.bezierCurveTo(20, 96, 46, 80, 34, 58); g.bezierCurveTo(26, 42, 44, 30, 40, 20); g.bezierCurveTo(38, 10, 26, 12, 28, 22); g.stroke();
  }
  blur(g, 0);
};
export type SparkOpts = {
  /** the way it goes, in the world: [the lamp, the water under the lamp, POINTS.threadEnd, the cupped palm]. It moves
   *  evenly ON SCREEN along it (alongSeen), whatever the depths. */
  path: V3[];
  /** it leaves the lamp at t0 and dies in the palm at t1 (s) */
  t0: number; t1: number;
  /** the lens's vertical fov (deg; the lake's night view is 50) and the spark's visible diameter in px of a 1080-wide
   *  frame (default 28; the plan's minimum is 24) */
  fov?: number; px?: number;
  /** brightness (default 1.7: it is DIM beside the lamp and the fire, and must not bloom into a star) */
  gain?: number;
  /** how far it bobs off the line, in px (default 7) */
  bob?: number;
  seed?: number;
  /** false: no wisp of smoke when it dies */
  wisp?: boolean;
};
/** a path with every stretch between the thread's two ends replaced by the thread's curve */
const expandPath = (P: V3[]): V3[] => {
  if (P.length < 2) return P;
  const out: V3[] = [P[0]];
  for (let i = 1; i < P.length; i++) { const seg = threadPath(P[i - 1], P[i]); for (let j = 1; j < seg.length; j++) out.push(seg[j]); }
  return out;
};
/** where the spark is at time t (clamped to its path); u = 0..1 through its flight */
export const sparkAt = (cam: CamInfo, t: number, o: SparkOpts): { p: V3; u: number } => {
  // a segment between the two ends of the set's painted thread follows its hand-drawn curve (threadPath)
  const u = clamp01((t - o.t0) / Math.max(1e-3, o.t1 - o.t0)), e = 0.22 * smooth(u) + 0.78 * u, P = expandPath(o.path);
  if (P.length < 2) return { p: P[0] ?? [0, 0, 0], u };
  const th: number[] = []; let tot = 0;
  for (let i = 0; i < P.length - 1; i++) { const a = Math.max(1e-6, angleSeen(cam, P[i], P[i + 1])); th.push(a); tot += a; }
  let x = e * tot, i = 0;
  while (i < th.length - 1 && x > th[i]) { x -= th[i]; i++; }
  const q = alongSeen(cam, P[i], P[i + 1], x / th[i]);
  const one = pxSize(cam, q, 1, o.fov ?? 50), ride = Math.sin(Math.PI * u) ** 0.35;
  const bob = one * (o.bob ?? 7) * Math.sin(TAU * 2.3 * u + (o.seed ?? 0)) * ride;
  // it rides half its own size above the line (a billboard centred ON the water would be cut in half by it)
  return { p: inPlane(cam, q, bob * 0.25, bob + one * (o.px ?? 28) * 0.55 * ride), u };
};
/** THE TRAVELLING SPARK (shot 16): one dim orange spark leaves the lamp at t0, drifts all the way down the gold thread
 *  with a short fading tail, and at t1 gutters out in the man's palm; a tiny grey wisp rises from where it died.
 *  Returns its world point while it lives (aim his eyes and his cupped hand at it), else null. */
export const travelSpark = (out: Stage, cam: CamInfo, t: number, o: SparkOpts): V3 | null => {
  if (t < o.t0 - 1e-6) return null;
  const fov = o.fov ?? 50, px = o.px ?? 28, seed = o.seed ?? 0, end = o.path[o.path.length - 1], td = t - o.t1;
  if (td >= 0 && o.wisp !== false) { // the wisp: a little curl of smoke from the palm
    const u = td / 0.75;
    if (u < 1) {
      const hgt = pxSize(cam, end, px * 1.5, fov), q = inPlane(cam, toCam(cam, end, 0.05), 0.1 * hgt * Math.sin(u * 4), hgt * (0.45 + 0.75 * easeOut(u)));
      push(out, { key: "kpalmWisp", cw: 64, ch: 128, draw: drawPalmWisp, x: q[0], y: q[1], z: q[2], w: hgt * 0.5 * (0.7 + 0.5 * u), h: hgt * (0.7 + 0.5 * u), rot: 0.15 * Math.sin(u * 3 + seed), mode: "add", gain: 0.75 * smooth(u / 0.15) * (1 - u) ** 1.3 });
    }
  }
  if (td > 0.2) return null;
  const { p } = sparkAt(cam, t, o);
  const born = 0.35 + 0.65 * smooth((t - o.t0) / 0.22), dying = td > 0 ? 1 - smooth(td / 0.2) : 1;
  const fl = (0.84 + 0.1 * Math.sin(t * 37 + seed) + 0.06 * Math.sin(t * 61 + 1.7)) * (td > 0 ? 0.65 + 0.35 * Math.sin(td * 95) : 1);
  const gain = (o.gain ?? 1.7) * fl * dying, s = pxSize(cam, p, px / 0.45, fov) * born * (0.55 + 0.45 * dying);
  if (td <= 0) for (let j = 4; j >= 1; j--) { // the tail
    const tj = t - j * 0.05;
    if (tj < o.t0) continue;
    const g2 = sparkAt(cam, tj, o).p, k = 1 - j / 5;
    push(out, { key: "kspark", cw: 128, ch: 128, draw: drawSpark, x: g2[0], y: g2[1], z: g2[2], w: s * (0.45 + 0.4 * k), h: s * (0.45 + 0.4 * k), mode: "add", gain: gain * 0.4 * k });
  }
  const q = toCam(cam, p, 0.05);
  push(out, { key: "kspark", cw: 128, ch: 128, draw: drawSpark, x: q[0], y: q[1], z: q[2], w: s, h: s, mode: "add", gain });
  return p;
};

// ======================================================================================================
// 5. THE MOON GLOW
// ======================================================================================================
const drawMoonOval = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(214,226,246,0.62)"); gr.addColorStop(0.4, "rgba(201,214,238,0.42)"); gr.addColorStop(0.75, "rgba(190,206,236,0.16)"); gr.addColorStop(1, "rgba(185,200,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const drawMoonBeam = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, "rgba(206,220,244,0.5)"); gr.addColorStop(0.35, "rgba(200,214,240,0.3)"); gr.addColorStop(1, "rgba(190,206,236,0)");
  blur(g, 9);
  g.fillStyle = gr; g.beginPath(); g.moveTo(8, 500); g.lineTo(120, 500); g.lineTo(92, 10); g.lineTo(36, 10); g.closePath(); g.fill();
  blur(g, 0);
};
export type MoonGlowOpts = {
  /** it begins to settle at t0 and has settled about 0.55 s later; it fades from t1 (default: stays) */
  t0: number; t1?: number;
  /** radius of the light on him (m; default 0.85: about 140 px across in the night master, five sparks wide) */
  r?: number;
  /** the moon's world point: the faint shaft leans toward it (default straight up); false = no shaft */
  from?: V3 | false;
  /** the water's height: a glimmer lies on it round him (default: none) */
  water?: number;
  gain?: number;
};
/** THE MOON GLOW (shot 16): a soft SILVER light comes down a faint shaft from the moon and settles over the man's head
 *  and shoulders, plainly bigger than the spark was; it lies behind him as an aura, over him as a thin veil, lights his
 *  card cool, and glimmers on the water round him. No ring, no rays: it is moonlight, not a halo. `head` = the centre of
 *  his head. Returns its strength 0..1 (drive his face with it). */
export const moonGlow = (out: Stage, cam: CamInfo, head: V3, t: number, o: MoonGlowOpts): number => {
  const a = t - o.t0;
  if (a <= 0) return 0;
  const k = smooth(a / 0.5) * (o.t1 === undefined ? 1 : 1 - smooth((t - o.t1) / 0.6));
  if (k < 0.01) return 0;
  const r = o.r ?? 0.85, GN = o.gain ?? 1, set = easeOut(a / 0.6), pulse = 1 + 0.05 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 3.7 + 1);
  const c = inPlane(cam, head, 0, -0.16 * r + 0.55 * r * (1 - set)), sc = 1.18 - 0.18 * set;
  const back = toCam(cam, c, -0.14), fr = toCam(cam, c, 0.12);
  push(out, { key: "kmoonOval", cw: 256, ch: 256, draw: drawMoonOval, x: back[0], y: back[1], z: back[2], w: 2.3 * r * sc, h: 1.95 * r * sc, mode: "add", gain: 1.35 * GN * k * pulse });
  push(out, { key: "kmoonOval", cw: 256, ch: 256, draw: drawMoonOval, x: fr[0], y: fr[1], z: fr[2], w: 1.9 * r * sc, h: 1.6 * r * sc, mode: "add", gain: 0.3 * GN * k * pulse });
  if (o.from !== false) { // the shaft he stands in, leaning toward the moon
    const L = 4.2 * r, sd = o.from ? seenDir(cam, head, [o.from[0] - head[0], o.from[1] - head[1], o.from[2] - head[2]]) : { rot: Math.PI, len: 1 };
    const ang = sd.rot + Math.PI, m = inPlane(cam, back, -Math.sin(ang) * L * 0.47, Math.cos(ang) * L * 0.47);
    push(out, { key: "kmoonBeam", cw: 128, ch: 512, draw: drawMoonBeam, x: m[0], y: m[1], z: m[2], w: 1.9 * r, h: L, rot: ang, mode: "add", gain: 0.42 * GN * k * (0.6 + 0.4 * set) });
  }
  if (o.water !== undefined) push(out, { key: "kmoonOval", cw: 256, ch: 256, draw: drawMoonOval, x: head[0], y: o.water + 0.03, z: head[2], w: 3.4 * r, h: 2.2 * r, flat: true, mode: "add", gain: 0.5 * GN * k * (0.85 + 0.15 * Math.sin(t * 5.3)) });
  const lp = toCam(cam, [head[0], head[1] + 0.25 * r, head[2]], 0.25);
  out.glows.push({ p: lp, col: [0.5 * k * GN, 0.6 * k * GN, 0.92 * k * GN], r: 1.9 * r });
  return k;
};

// ======================================================================================================
// 6. THE TILES AND THE CONE OF LIGHT (the film's key explanation picture; no numbers, no labels)
// ======================================================================================================
/** the layout on the sand: lake.ts POINTS.bonfire, TILE_DIR, TILE and POINTS.tile1 / tile4 / tile100 */
export type TileField = {
  /** the bonfire (its flame centre; only x and z are used) */
  fire: V3;
  /** unit direction [x, z] of the path on the ground, away from the fire */
  dir: [number, number];
  /** one tile's [width across the path, depth along it] (m) */
  tile: [number, number];
  /** the centres of the three patches (their y is the sand's height + 0.02 in lake.ts) */
  centres: [V3, V3, V3];
  /** tiles per side of each patch (default [1, 2, 10]) */
  counts?: [number, number, number];
  /** the sand's height at the fire (default 0) */
  ground?: number;
};
/** when things happen (seconds). fx_beats.ts builds it from BEATS: fan = "heat" (17a: the light begins to fan out),
 *  bonfire / quarter / hundredth = when each patch pops on (2 f before its word; the carpet's wave ENDS there),
 *  twice = when the bright front sets off from the first tile for the four. */
export type TileTimes = { fan: number; bonfire: number; twice: number; quarter: number; hundredth: number };
/** how bright the three patches are: THE SAME LIGHT, SPREAD THINNER */
export const TILE_LEVELS: [number, number, number] = [1, 0.45, 0.15];
/** one tile's pop-on (s): scale and glow over 7 frames */
export const TILE_POP = 7 / FPS;
/** the hundred light up as a WAVE that runs outward over the carpet and ENDS on the "hundredth" beat (s) */
export const TILE_WAVE = 0.44;
const GROUT = "#2a1c2c", FACE = "#5e4853", FACE_SIDE = "#3b2a37";
/** the three patches' looks: emissive colours (edge, centre), additive gain, gap [across, along] in metres */
const PATCH = [
  { edge: "#ff7a1e", core: "#ff9c34", gain: 1.35, gap: [0.085, 0.085] },
  { edge: "#ff7a26", core: "#ffa048", gain: 0.72, gap: [0.1, 0.1] },
  { edge: "#e85a26", core: "#f07a34", gain: 0.24, gap: [0.12, 0.2] },
] as const;
const counts = (F: TileField) => F.counts ?? [1, 2, 10];
/** distance of patch i's centre from the fire along the path (m) */
const patchDist = (F: TileField, i: number) => (F.centres[i][0] - F.fire[0]) * F.dir[0] + (F.centres[i][2] - F.fire[2]) * F.dir[1];
/** how far the FAINT BODY of the cone of light has spread at time t (m from the fire): from "heat" (17a) it fans out
 *  over the sand to the near edge of where the carpet will be; from the start of the carpet's wave it runs on over the
 *  carpet, row by row, and reaches its far edge on "hundredth" */
export const coneReach = (F: TileField, T: TileTimes, t: number): number => {
  const n = counts(F), c0 = patchDist(F, 2) - F.tile[1] * (n[2] / 2), r3 = patchDist(F, 2) + F.tile[1] * (n[2] / 2) + 0.5, tw = T.hundredth - TILE_WAVE;
  if (t <= T.fan) return 0;
  if (t < tw) return c0 * easeOut((t - T.fan) / 1.1);
  return c0 + (r3 - c0) * clamp01((t - tw) / (TILE_WAVE + 0.1));
};
/** the BRIGHT FRONT that runs inside the cone: a quick pulse from the fire to the first tile just as it lights
 *  ("bonfire"), then a slow front from the first tile out to the far edge of the four ("Twice" .. "quarter").
 *  Returns [its distance from the fire (m), its strength 0..1]. The carpet's front is the body's own edge. */
export const coneFront = (F: TileField, T: TileTimes, t: number): [number, number] => {
  const n = counts(F), d0 = patchDist(F, 0), r1 = d0 + F.tile[1] * (n[0] / 2) + 0.35, r2 = patchDist(F, 1) + F.tile[1] * (n[1] / 2) + 0.3;
  const pu = (t - (T.bonfire - 0.2)) / 0.3;
  if (pu > 0 && pu < 1) return [(d0 + F.tile[1] * 0.4) * easeOut(pu), Math.sin(Math.PI * pu)];
  if (t > T.twice && t < T.quarter + 0.3) return [r1 + (r2 - r1) * smooth((t - T.twice) / Math.max(0.1, T.quarter - T.twice)), 0.8 * smooth((t - T.twice) / 0.3) * (1 - smooth((t - T.quarter) / 0.3))];
  return [0, 0];
};
/** when cell (i across, j along; j = 0 nearest the fire) of patch pi starts its pop */
const cellStart = (F: TileField, T: TileTimes, pi: number, i: number, j: number) => {
  const n = counts(F)[pi];
  if (pi === 0) return T.bonfire;
  if (pi === 1) return T.quarter + j * 0.05 + i * 0.02;
  return T.hundredth - TILE_WAVE * (1 - j / Math.max(1, n - 1)) + Math.abs(i - (n - 1) / 2) * 0.007; // the arc reaches the middle of a row first
};
/** a tile's size through its pop (x = 0..1 over TILE_POP): it grows over four frames to a small overshoot and settles */
const popScale = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.6 ? 1.09 * (1 - (1 - x / 0.6) ** 2) : 1.09 - 0.09 * smooth((x - 0.6) / 0.4));
const patchCanvas = (n: number): [number, number] => (n <= 1 ? [256, 288] : n <= 3 ? [512, 576] : [1280, 768]);
type CellFn = (i: number, j: number) => number;
/** the tiles themselves: dark stone slabs with a darker gap round each (opaque, alpha-tested) */
const drawFaces = (p: Pen, n: number, gx: number, gy: number, prog: CellFn | null, ghost: boolean) => {
  const g = p.g, [W, H] = patchCanvas(n), cw = W / n, ch = H / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = prog ? prog(i, j) : 1, s = ghost ? (x > 0 && x < 1 ? 1 + 0.09 * Math.sin(Math.PI * x) : 1) : popScale(x);
    if (s <= 0) continue;
    const cx = (i + 0.5) * cw, cy = H - (j + 0.5) * ch, gs = Math.min(1, s * 1.2);
    g.fillStyle = GROUT; g.fillRect(cx - (cw * gs) / 2 - 0.5, cy - (ch * gs) / 2 - 0.5, cw * gs + 1, ch * gs + 1);
    const fw = cw * (1 - gx) * Math.min(s, 1 / (1 - gx * 0.5)), fh = ch * (1 - gy) * Math.min(s, 1 / (1 - gy * 0.5)), rr = Math.min(fw, fh) * 0.09;
    const v = 0.88 + 0.12 * hash(i * 13 + j * 7, n);
    rrect(g, cx, cy, fw, fh, rr); g.fillStyle = FACE_SIDE; g.fill();
    rrect(g, cx, cy - fh * 0.035, fw, fh * 0.93, rr); g.fillStyle = mixHex("#000000", FACE, v); g.fill();
    g.fillStyle = "rgba(255,236,224,0.1)"; g.fillRect(cx - fw / 2 + rr, cy - fh / 2 + fh * 0.02, fw - 2 * rr, Math.max(1.5, fh * 0.035));
  }
};
/** their glow (additive): each tile lit from within, brighter in the middle, a little spill over the gaps */
const drawTileGlow = (p: Pen, n: number, gx: number, gy: number, prog: CellFn | null, edge: string, core: string) => {
  const g = p.g, [W, H] = patchCanvas(n), cw = W / n, ch = H / n;
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 0) blur(g, Math.max(3, cw * 0.09)); else blur(g, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = prog ? prog(i, j) : 2;
      if (x <= 0) continue;
      const s = popScale(x), a = 0.74 * smooth(x) * (1 + 0.35 * Math.sin(Math.PI * clamp01(x / 1.6))) * (n > 3 ? ((i + j) % 2 ? 1.09 : 0.91) : 0.97 + 0.06 * hash(i + j * 2, 3));
      const cx = (i + 0.5) * cw, cy = H - (j + 0.5) * ch - ch * (1 - gy) * 0.035, fw = cw * (1 - gx) * Math.min(s, 1.05), fh = ch * (1 - gy) * 0.93 * Math.min(s, 1.05);
      if (pass === 0) { rrect(g, cx, cy, fw * 1.12, fh * 1.16, Math.min(fw, fh) * 0.2); g.fillStyle = rgba(edge, 0.3 * a); g.fill(); continue; }
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(fw, fh) * 0.62);
      gr.addColorStop(0, rgba(core, a)); gr.addColorStop(0.55, rgba(mixHex(core, edge, 0.6), a)); gr.addColorStop(1, rgba(edge, a * 0.86));
      rrect(g, cx, cy, fw, fh, Math.min(fw, fh) * 0.09); g.fillStyle = gr; g.fill();
    }
  }
};
/** firelight rising off a lit patch onto whoever stands by it: warm at the feet, gone by the chest */
const drawUplight = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 250, 0, 64, 250, 236);
  gr.addColorStop(0, "rgba(255,170,80,0.85)"); gr.addColorStop(0.35, "rgba(255,140,56,0.45)"); gr.addColorStop(0.7, "rgba(255,120,44,0.14)"); gr.addColorStop(1, "rgba(255,110,40,0)");
  g.save(); g.translate(64, 0); g.scale(0.26, 1); g.translate(-64, 0); g.fillStyle = gr; g.fillRect(-200, 0, 528, 256); g.restore();
};
const drawSoftBlob = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,214,150,0.8)"); gr.addColorStop(0.4, "rgba(255,160,70,0.42)"); gr.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
/** how lit each of the three patches is at time t: 0 .. its level [1, 0.45, 0.15]. Use it for the guards' acting (the
 *  toasty grin arrives with his tile) and for anything else that should share the tiles' light. */
export const tileLevels = (T: TileTimes, t: number, levels: [number, number, number] = TILE_LEVELS): [number, number, number] =>
  [levels[0] * smooth((t - T.bonfire) / TILE_POP), levels[1] * smooth((t - T.quarter - 0.03) / TILE_POP), levels[2] * smooth((t - (T.hundredth - TILE_WAVE * 0.8)) / (TILE_WAVE * 0.8 + TILE_POP))];
export type TilesOpts = {
  /** brightness of the three patches (default TILE_LEVELS = [1, 0.45, 0.15]) */
  levels?: [number, number, number];
  /** where the three guards stand (feet), or null: each gets a warm light AS BRIGHT AS HIS TILES, so a guard standing
   *  beside or on a patch is lit like it (the blue one stays blue) */
  guards?: (V3 | null)[];
  /** true: the unlit slabs lie on the sand from the start and only light up on their beats (default false: a patch is
   *  not there until it pops on) */
  ghost?: boolean;
  /** height of the slabs above the patch centre's y (default 0.004) */
  lift?: number;
  /** overall strength 0..1 (fade the whole picture) */
  k?: number;
};
/** THE TILES (shot 17b): one bright orange tile at one pace, four dimmer ones at two paces, a carpet of a hundred that
 *  barely glow at ten paces. Each tile is a dark slab with a thin darker gap round it and pops on softly (scale and
 *  glow over 7 frames): the one on "bonfire", the four on "quarter" (a frame apart), the hundred as a wave that runs
 *  out with the cone's front and ends on "hundredth". Returns the three levels now (see tileLevels). */
export const tiles = (out: Stage, cam: CamInfo, F: TileField, T: TileTimes, t: number, o: TilesOpts = {}): [number, number, number] => {
  const levels = o.levels ?? TILE_LEVELS, lv = tileLevels(T, t, levels), K = clamp01(o.k ?? 1), N = counts(F), fl = fireFlicker(t, 0);
  const rot = Math.atan2(-F.dir[0], -F.dir[1]), lift = o.lift ?? 0.004, fq = frameOf(t);
  if (K < 0.02) return lv;
  for (let pi = 0; pi < 3; pi++) {
    const n = N[pi], C = F.centres[pi], P = PATCH[pi], [cw, ch] = patchCanvas(n), gx = P.gap[0] / F.tile[0], gy = P.gap[1] / F.tile[1];
    const first = Math.min(cellStart(F, T, pi, 0, 0), cellStart(F, T, pi, (n - 1) / 2, 0)), last = Math.max(cellStart(F, T, pi, 0, n - 1), cellStart(F, T, pi, n - 1, n - 1));
    const started = t > first, settled = t >= last + TILE_POP * 1.65;
    if (!started && !o.ghost) continue;
    const prog: CellFn | null = settled ? null : (i, j) => (t - cellStart(F, T, pi, i, j)) / TILE_POP;
    const ph = settled ? "s" : started ? `f${fq}` : "g";
    const w = n * F.tile[0], h = n * F.tile[1];
    push(out, { key: `ktileF|${n}|${ph}|${o.ghost ? 1 : 0}`, cw, ch, draw: (pp) => drawFaces(pp, n, gx, gy, prog, !!o.ghost), x: C[0], y: C[1] + lift, z: C[2], w, h, flat: true, rot, mode: "cut" });
    if (!started) continue;
    push(out, { key: `ktileG|${pi}|${n}|${ph}`, cw, ch, draw: (pp) => drawTileGlow(pp, n, gx, gy, prog, P.edge, P.core), x: C[0], y: C[1] + lift + 0.004, z: C[2], w, h, flat: true, rot, mode: "add",
      gain: (P.gain * (levels[pi] / TILE_LEVELS[pi]) * K * (0.95 + 0.05 * fl)) / 0.74 });
    // the pop's soft bloom over the whole patch (it swells over three frames and dies over six: never a one-frame flash)
    const bu = (t - first) / (pi === 2 ? TILE_WAVE + 0.3 : 0.32), bump = bu > 0 && bu < 1 ? Math.sin(Math.PI * bu ** 0.7) : 0;
    if (bump > 0.02) push(out, { key: "ktileBloom", cw: 128, ch: 128, draw: drawSoftBlob, x: C[0], y: C[1] + lift + 0.012, z: C[2], w: w * 1.7, h: h * 1.7, flat: true, rot, mode: "add", gain: 0.9 * levels[pi] * K * bump });
    const gd = o.guards?.[pi];
    if (gd && lv[pi] > 0.004) {
      const q = toCam(cam, [gd[0], gd[1] + 1.0, gd[2]], 0.35), e = 2.1 * lv[pi] * K * fl, u = toCam(cam, [gd[0], gd[1] + 0.78, gd[2]], 0.12);
      out.glows.push({ p: q, col: [1.0 * e, 0.52 * e, 0.2 * e], r: 2.0 });
      push(out, { key: "ktileUp", cw: 128, ch: 256, draw: drawUplight, x: u[0], y: u[1], z: u[2], w: 1.15, h: 1.6, mode: "add", gain: 0.62 * lv[pi] * K * fl, yawOnly: true });
    }
  }
  return lv;
};
const CONE_W = 640, CONE_H = 800;
/** light falling off with distance from the fire (0..1): about 1 : 0.45 : 0.15 at the three patches */
const coneFall = (r: number) => 0.8 / (1 + r / 1.6);
const drawCone = (p: Pen, len: number, tanA: number, R: number, band: number, R2: number, band2: number) => {
  const g = p.g, ax = CONE_W / 2, ay = CONE_H - 4, ppm = (CONE_H - 8) / len, far = len * ppm;
  const al = (r: number) => {
    const soft = 0.65 + 2.6 * (1 - band) ** 2;
    let a = coneFall(r) * (1 - smooth((r - (R - soft + 0.1)) / soft));
    a += band * 0.5 * Math.exp(-(((r - R + 0.35) / (0.3 + 0.03 * R)) ** 2)) * (0.35 + (0.65 * coneFall(r)) / 0.8);
    if (band2 > 0) a += band2 * 0.5 * Math.exp(-(((r - R2) / (0.3 + 0.04 * R2)) ** 2)) * (0.45 + (0.55 * coneFall(r)) / 0.8);
    return Math.min(1, a);
  };
  const rs = new Set<number>([0, 0.3, 0.8, 1.5, 2.5, 4, 6, 9, 13, len]);
  for (const d of [-3.2, -2.6, -2, -1.6, -1.1, -0.75, -0.5, -0.35, -0.2, 0, 0.15]) rs.add(R + d);
  if (band2 > 0) for (const d of [-0.6, -0.3, 0, 0.3, 0.6]) rs.add(R2 + d);
  const gr = g.createRadialGradient(ax, ay, 0, ax, ay, far), gl = g.createRadialGradient(ax, ay, 0, ax, ay, far);
  [...rs].filter((r) => r >= 0 && r <= len).sort((a, b) => a - b).forEach((r) => { const a = al(r); gr.addColorStop(r / len, `rgba(255,172,78,${a.toFixed(3)})`); gl.addColorStop(r / len, `rgba(255,204,128,${(a * 0.55).toFixed(3)})`); });
  const hw = far * tanA;
  blur(g, 5);
  g.fillStyle = gr; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - hw, ay - far); g.lineTo(ax + hw, ay - far); g.closePath(); g.fill();
  blur(g, 1.2);
  // its edges and a few rays inside it: the light is a CONE that opens
  g.strokeStyle = gl; g.lineCap = "round";
  for (const [k, w] of [[-1, 3], [1, 3], [-0.5, 1.6], [0, 1.6], [0.5, 1.6]] as const) { g.lineWidth = w; g.beginPath(); g.moveTo(ax + hw * k * 0.02, ay - far * 0.02); g.lineTo(ax + hw * k, ay - far); g.stroke(); }
  blur(g, 0);
};
export type ConeOpts = {
  /** strength 0..1 and additive gain (default 0.85: it is FAINT) */
  k?: number; gain?: number;
  /** tangent of the cone's half angle (default 0.4: its edges pass the corners of all three patches) */
  tan?: number;
};
/** THE CONE OF LIGHT on the sand (17a, 17b): from "heat" the bonfire's warm light begins to fan out along the tile
 *  path, a faint wedge whose edges pass the three patches; in 17b a bright front runs out to the first tile as it
 *  lights, then on to the four, and the wedge itself sweeps on over the carpet row by row. It gets fainter with
 *  distance exactly as the tiles do. Draw it in 17a and 17b (it is one function of t). */
export const lightCone = (out: Stage, cam: CamInfo, F: TileField, T: TileTimes, t: number, o: ConeOpts = {}) => {
  const k = clamp01(o.k ?? 1), R = coneReach(F, T, t);
  if (k < 0.02 || R < 0.06) return;
  const n = counts(F), len = patchDist(F, 2) + F.tile[1] * (n[2] / 2) + 1.1, tanA = o.tan ?? 0.4;
  const v = (coneReach(F, T, t + 0.1) - coneReach(F, T, t - 0.1)) / 0.2, band = clamp01(v / 5) ** 0.7; // speed over 6 frames: the front never pops on
  const [R2, band2] = coneFront(F, T, t);
  const Rq = qz(R, 24), bq = qz(band, 8), R2q = qz(R2, 24), b2q = qz(band2, 8);
  const h = len * (CONE_H / (CONE_H - 8)), w = h * (CONE_W / CONE_H), mid = len / 2;
  push(out, { key: `kcone|${len.toFixed(2)}|${tanA}|${Rq}|${bq}|${R2q}|${b2q}`, cw: CONE_W, ch: CONE_H, draw: (pp) => drawCone(pp, len, tanA, Rq, bq, R2q, b2q),
    x: F.fire[0] + F.dir[0] * mid, y: (F.ground ?? 0) + 0.036, z: F.fire[2] + F.dir[1] * mid, w, h, flat: true, rot: Math.atan2(-F.dir[0], -F.dir[1]), mode: "add", gain: (o.gain ?? 0.85) * k * smooth((t - T.fan) / 0.2) * fireFlicker(t, 0) });
  void cam;
};

// ======================================================================================================
// 7. THE COIN GLOW
// ======================================================================================================
const drawGoldOval = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,241,176,1)"); gr.addColorStop(0.3, "rgba(255,214,110,0.75)"); gr.addColorStop(0.65, "rgba(240,180,70,0.3)"); gr.addColorStop(1, "rgba(232,170,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
const drawGoldSpill = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 250, 0, 0);
  gr.addColorStop(0, "rgba(255,226,140,0.7)"); gr.addColorStop(0.3, "rgba(255,204,100,0.4)"); gr.addColorStop(1, "rgba(240,180,70,0)");
  blur(g, 10);
  g.fillStyle = gr; g.beginPath(); g.moveTo(80, 246); g.lineTo(176, 246); g.lineTo(240, 16); g.lineTo(16, 16); g.closePath(); g.fill();
  blur(g, 0);
};
/** the gold light itself, hanging in the air before the faces round the casket */
const drawGoldWash = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,222,130,0.6)"); gr.addColorStop(0.45, "rgba(255,206,108,0.34)"); gr.addColorStop(0.8, "rgba(244,186,84,0.1)"); gr.addColorStop(1, "rgba(240,180,70,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
export type CoinGlowOpts = {
  /** when the lid lifts (s; 2 f before the word): the glow swells over 8 frames with one "ting". And when it shuts
   *  again (shot 6, "No gold"): the glow is cut off in 3 frames. */
  t0?: number; t1?: number;
  /** OR drive it with the lid itself: how open it is this frame, 0..1 (wins over t0 / t1 for the strength) */
  open?: number;
  /** width of the casket's mouth (m; default 0.45) */
  size?: number;
  /** radius of the gold light on the faces round it (m; default 1.7) and its strength (default 1) */
  r?: number; light?: number;
  /** glints on the coins (default 4) */
  glints?: number;
  seed?: number;
};
/** THE COIN GLOW: gold light spilling out of the casket when its lid lifts (shot 3 "thousand", shot 18c "pays"): a
 *  bloom on the coins, a soft spill of light upward, twinkling glints, and a gold light on every face within o.r of it.
 *  p = the middle of the casket's mouth (the top of the coins). Returns its strength 0..1. */
export const coinGlow = (out: Stage, cam: CamInfo, p: V3, t: number, o: CoinGlowOpts = {}): number => {
  let k = o.open !== undefined ? clamp01(o.open) : o.t0 === undefined ? 1 : easeOut((t - o.t0) / (8 / FPS));
  if (o.open === undefined && o.t1 !== undefined) k *= 1 - smooth((t - o.t1) / 0.1);
  if (k < 0.02) return 0;
  const size = o.size ?? 0.45, seed = o.seed ?? 0, pulse = 1 + 0.05 * Math.sin(t * 3.1 + seed) + 0.03 * Math.sin(t * 7.3);
  const c = toCam(cam, p, 0.04);
  push(out, { key: "kgoldOval", cw: 128, ch: 128, draw: drawGoldOval, x: c[0], y: c[1] + size * 0.06, z: c[2], w: size * 1.7, h: size * 0.95, mode: "add", gain: 1.9 * k * pulse });
  const sp = inPlane(cam, toCam(cam, p, -0.03), 0, size * 0.85);
  push(out, { key: "kgoldSpill", cw: 256, ch: 256, draw: drawGoldSpill, x: sp[0], y: sp[1], z: sp[2], w: size * 2.6, h: size * 1.9, mode: "add", gain: 0.55 * k * pulse });
  const n = o.glints ?? 4;
  for (let i = 0; i < n; i++) {
    const per = 0.85 + 0.6 * hash(i, seed + 1), c2 = t / per + hash(i, seed + 2), tw = Math.sin(Math.PI * frac(c2)) ** 6, cyc = Math.floor(c2);
    const q = inPlane(cam, c, (hash(i * 5 + cyc, seed + 3) - 0.5) * size * 0.8, (hash(i * 5 + cyc, seed + 4) - 0.3) * size * 0.22);
    glint(out, q, size * 0.42, tw * k, { gain: 3.2, rot: 0.2 + i });
  }
  if (o.t0 !== undefined) ting(out, inPlane(cam, c, size * 0.12, size * 0.08), size * 1.1, t, o.t0 + 0.06, { seed, gain: 4 });
  const R = o.r ?? 1.7, e = (o.light ?? 1) * k * pulse, lp = toCam(cam, [p[0], p[1] + size * 0.6, p[2]], 0.2);
  out.glows.push({ p: lp, col: [1.55 * e, 1.1 * e, 0.38 * e], r: R });
  // the same light as a soft gold wash over the faces round it (it reads in every light preset, dusk included)
  const ws = toCam(cam, [p[0], p[1] + size * 0.9, p[2]], 0.32);
  push(out, { key: "kgoldWash", cw: 128, ch: 128, draw: drawGoldWash, x: ws[0], y: ws[1], z: ws[2], w: R * 1.55, h: R * 1.3, mode: "add", gain: 0.5 * e });
  return k;
};

// ======================================================================================================
// 8. THE PICTURE BUBBLE
// ======================================================================================================
const drawBubble = (p: Pen, tail: number, k: number) => {
  const g = p.g, C = 256;
  g.lineJoin = "round"; g.lineCap = "round";
  const body = () => { g.beginPath(); g.ellipse(C, 208, 226, 178, 0, 0, TAU); };
  // the tail first (it points down at the speaker), then the body over its root
  const tx = C + tail * 150, bx = C + tail * 70;
  g.beginPath(); g.moveTo(bx - 46, 350); g.quadraticCurveTo(bx + tail * 10, 420, tx, 498); g.quadraticCurveTo(bx + tail * 50, 420, bx + 52, 344); g.closePath();
  g.fillStyle = "#fffaf0"; g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); g.fill();
  body(); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 13; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(bx - 34, 352); g.lineTo(bx + 40, 348); g.lineTo(bx + tail * 14, 392); g.closePath(); g.fillStyle = "#fffaf0"; g.fill();
  g.save(); body(); g.clip();
  // the ground and three hearth stones
  g.fillStyle = "#eadfcd"; g.beginPath(); g.ellipse(C, 338, 190, 30, 0, 0, TAU); g.fill();
  const stone = (x: number, y: number, rx: number, ry: number) => {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = "#9a948e"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.3, rx * 0.35, ry * 0.25, 0, 0, TAU); g.fill();
  };
  // the fire under the pot: three layered tongues that flicker (4 drawings)
  const ph = k / 4;
  const tongue = (x: number, h: number, w: number, col: string) => {
    g.beginPath(); g.moveTo(x - w, 332); g.bezierCurveTo(x - w * 1.1, 332 - h * 0.5, x - w * 0.2, 332 - h * 0.6, x + Math.sin(TAU * ph + x) * 5, 332 - h);
    g.bezierCurveTo(x + w * 0.35, 332 - h * 0.55, x + w * 1.1, 332 - h * 0.45, x + w, 332); g.closePath(); g.fillStyle = col; g.fill();
  };
  for (const [dx, hk] of [[-46, 0.78], [44, 0.86], [0, 1]] as const) {
    const hh = 92 * hk * (0.9 + 0.12 * Math.sin(TAU * (ph + dx * 0.01)));
    tongue(C + dx, hh, 34, "#e8401e"); tongue(C + dx, hh * 0.78, 26, "#ff7a1a"); tongue(C + dx, hh * 0.55, 18, "#ffb52e"); tongue(C + dx, hh * 0.32, 10, "#ffe680");
  }
  stone(C - 96, 328, 34, 24); stone(C + 98, 330, 36, 25);
  // the pot: black belly, terracotta neck, a chalk ring at the lip, the khichdi and a ladle. NO steam: it is not cooked.
  g.beginPath(); g.ellipse(C, 196, 104, 86, 0, 0, TAU); g.fillStyle = "#2b2526"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = "#4a4244"; g.lineWidth = 9; g.beginPath(); g.ellipse(C, 196, 80, 64, 0, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  g.beginPath(); g.moveTo(C - 70, 136); g.lineTo(C - 78, 106); g.lineTo(C + 78, 106); g.lineTo(C + 70, 136); g.closePath(); g.fillStyle = "#b5553f"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(C, 106, 82, 19, 0, 0, TAU); g.fillStyle = "#e9dfd0"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(C, 107, 66, 12, 0, 0, TAU); g.fillStyle = "#d9b23a"; g.fill();
  g.strokeStyle = INK; g.lineWidth = 19; g.beginPath(); g.moveTo(C + 22, 108); g.lineTo(C + 96, 44); g.stroke();
  g.strokeStyle = "#a47e4c"; g.lineWidth = 10; g.beginPath(); g.moveTo(C + 22, 108); g.lineTo(C + 96, 44); g.stroke();
  stone(C, 344, 40, 22);
  g.restore();
};
export type BubbleOpts = {
  /** it pops on at t0 (scale with an overshoot over 7 frames) and shrinks away at t1 (default: stays) */
  t0: number; t1?: number;
  /** the bubble's width (m; default 0.8). Keep the pot in it at least 60 px wide at 1080. */
  size?: number;
  /** which way its tail leans toward the speaker's head: -1 down-left, 1 down-right (default -1) */
  tail?: -1 | 1;
};
/** THE PICTURE BUBBLE (shot 8): a speech-style bubble whose picture is a pot on three stones over a little fire, with a
 *  ladle in it. NO writing, no steam. p = the bubble's centre (put the speaker's head under its tail; it takes the
 *  lens blur of its depth, so keep it in the focal plane). Returns its scale 0..1. */
export const pictureBubble = (out: Stage, cam: CamInfo, p: V3, t: number, o: BubbleOpts): number => {
  const a = (t - o.t0) / (7 / FPS);
  if (a <= 0) return 0;
  let s = a >= 1 ? 1 : a < 0.6 ? 1.12 * easeOut(a / 0.6) : 1.12 - 0.12 * smooth((a - 0.6) / 0.4);
  if (o.t1 !== undefined) s *= 1 - smooth((t - o.t1) / (4 / FPS));
  if (s < 0.03) return 0;
  const size = (o.size ?? 0.8) * s, tail = o.tail ?? -1, k = Math.floor(t * 7.5 + 1e-4) % 4;
  const q = inPlane(cam, p, 0, 0.012 * Math.sin(t * 2.4));
  push(out, { key: `kbubble|${tail}|${k}`, cw: 512, ch: 512, draw: (pp) => drawBubble(pp, tail, k), x: q[0], y: q[1], z: q[2], w: size, h: size, rot: 0.05 * (1 - Math.min(1, a)) * tail + 0.012 * Math.sin(t * 1.7), mode: "cut" });
  return Math.min(1, s);
};

// ======================================================================================================
// REGISTRY (fx2 play(name, { out, cam, t, f }, p, opts))
// ======================================================================================================
registerFx("twigFire", (c, p, o) => twigFire(c.out, c.cam, p, c.t, o as TwigFireOpts));
registerFx("smokeThread", (c, p, o) => smokeThread(c.out, c.cam, p, c.t, o as ThreadOpts));
registerFx("bonfire", (c, p, o) => bonfire(c.out, c.cam, p, c.t, o as BonfireOpts));
registerFx("firePool", (c, p, o) => firePool(c.out, p, c.t, o as PoolOpts));
registerFx("breath", (c, p, o) => breath(c.out, c.cam, p, c.t, o as BreathOpts));
registerFx("lampDot", (c, p, o) => lampDot(c.out, c.cam, p, c.t, o as LampOpts));
registerFx("goldThread", (c, p, o) => goldThread(c.out, c.cam, p, (o.to as V3) ?? p, c.t, o as GoldThreadOpts));
registerFx("travelSpark", (c, p, o) => { travelSpark(c.out, c.cam, c.t, { path: (o.path as V3[]) ?? [p], t0: 0, t1: 1, ...(o as Partial<SparkOpts>) }); });
registerFx("moonGlow", (c, p, o) => { moonGlow(c.out, c.cam, p, c.t, { t0: 0, ...(o as Partial<MoonGlowOpts>) }); });
registerFx("coinGlow", (c, p, o) => { coinGlow(c.out, c.cam, p, c.t, o as CoinGlowOpts); });
registerFx("pictureBubble", (c, p, o) => { pictureBubble(c.out, c.cam, p, c.t, { t0: 0, ...(o as Partial<BubbleOpts>) }); });
