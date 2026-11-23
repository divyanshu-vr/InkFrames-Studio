// Shared helpers for the scene modules (owner CAMERA for the camera part; the drawings are placeholders the owners
// replace): frame anchors, THE CALM CAMERA GRAMMAR the user asked for (2026-11-08: Tughlaq's camera was "a bit too
// much"; match the storm-oil reference, study/ref_Mz72/NOTES.md: mostly slow pushes and drifts, a quick arc or
// pull-back between subjects, then a NEAR-HOLD while the characters act; roll only from the sea swell), and a few
// placeholder prop cards. Every helper is a pure function of the frame. Rates: HOLD 0.04 %/f, ZOOM 0.18 %/f (the
// reference's median), PUSH 0.35 %/f; a quick move is 14-30 f and peaks under CALM.cap = 40 px/f (1080 wide).
// Check a shot without rendering: node scripts/rockets_camstudy.mjs --dir src/videos/<sandbox> (study_motion.py's
// numbers from the camera alone, per shot; transit.ts countCuts also warns when a shot outruns the grammar).
//
//   push(view, f0, rate?, slide?)   slow push-in (ZOOM, as seen), moving before f0, wandering sideways 1.2 px/f (the side
//                                   alternates per shot: the reference's pushes are never dead straight); slide overrides
//   hold(view, f0, slide?)          a NEAR-HOLD while characters act: creeps at HOLD 0.04 %/f, wanders 0.4 px/f
//   drift(view, d, f0, f1, rate?)   the whole framing slides d metres over [f0, f1] (eased), with a gentle push
//   move(f, s, dur?, path?)         a KEY: a quick move to the next subject (glide, 22 f), then s's near-hold; the default
//                                   path "log" keeps a change of scale even (pull-backs, push-ins onto a face) and is a
//                                   plain glide sideways; "arc" swings round one subject instead of a chord through it
//   pull(f, s, dur?)                a KEY: a quick PULL-BACK (or push-in) across a big change of scale, 26 f, path "log"
//                                   (the near framing's subject holds its place on screen), e.g. "Wait, what?" onto a face
//   reveal(a, b, f0, dur, ease?)    THE HOOK's pull-back reveal as one shot fn: from macro a to wide b in log space
//                                   (the subject stays put while the world opens round it), then b's own drift
//   rise(a, b, f0, dur, lift?)      a calm CRANE rise from framing a to b (eased in and out, the lens on a jib arc)
//   trail(path, opts)               a CALM FOLLOW of a moving object (rocket, ship, a RocketPath or (t) => V3): the aim
//                                   trails it on a spring with lead room, turning only k of the way (calm); the lens is
//                                   fixed (an operator who pans), on a path, or chases at an offset with lag
//   ride(set, view, f0, opts?)      a camera that RIDES a ship (sets/sea.ts shipView) with the swell: the ship-relative
//                                   framing, a slow push, the roll (and a little heave) of the water under the lens;
//                                   float(view, f0, sea) the same for a fixed spot on the water (swellAt: the pure sampler)
// A typical shot: push or drift through the dissolve in, hold(...) while the line is acted, move(...) / pull(...) to
// the next subject landing 2 f before its word, hold again; THE shape match (11 -> 12) is transit.ts's (SHAPE_MATCH).
// Not by default (camkit DRAMA, each use logs a warning): whip / whipKey, snapZoom / snapIn, orbit, dutch rolls,
// motion blur (Cam.blur), kicks > 0.6.
import type { Ease, Key, Shot, ShotFn } from "../camkit";
import { dolly, pushK, crane, full, mixLog, lagged, camBasis, CALM, PREROLL, v3 } from "../camkit";
import type { View, V3 } from "../sets/types";
import { SET_VIEWS } from "../sets/index";
import type { SetName } from "../sets/types";
import { FPS, TOTAL, clamp01, glide, hh } from "../timing";
import { SEA_DAY, SEA_STORM } from "../sea/waves";
import type { Wave } from "../sea/waves";
import type { Pen } from "../toon";
import type { Stage } from "../cast";
export { CALM };

/** story seconds -> frame */
export const F = (s: number) => Math.round(s * FPS);
/** a reaction lands 2 f before its word (seconds) */
export const LEAD_S = 2 / FPS;
/** push rates per frame AS SEEN (scripts/study_motion.py's whole-frame zoom, the unit of the reference's numbers):
 *  HOLD a near-hold's creep (0.04 %/f: under study_motion's 0.05 "zooming" line, like the reference's holds), ZOOM
 *  the reference's median push (0.18 %/f), PUSH a purposeful push on a punch word or a settling reveal (0.35 %/f);
 *  < 0 pulls back */
export const HOLD = CALM.hold, ZOOM = CALM.zoom, PUSH = CALM.push;
/** a set's VIEW by name (the set's default when missing: the contract name is still worth fixing) */
export const V = (set: SetName, name: string): View => SET_VIEWS[set][name] ?? SET_VIEWS[set].default;
const asFn = (s: View | ShotFn, f0: number, rate: number): ShotFn => (typeof s === "function" ? s : push(s, f0, rate));
/** pushK's pre-roll applied to a constant velocity: frames of travel since f0, already moving before it (C1) */
const travel = (f: number, f0: number) => { const x = f - f0; return x >= 0 ? x : -PREROLL * (1 - Math.exp(x / PREROLL)); };
/** how a push of `rate` splits so the WHOLE FRAME grows at ~rate (what study_motion measures and the reference's
 *  0.18 %/f means): a pure dolly measures only ~0.55 x its rate (the background grows slower than the subject:
 *  calibrated on out/rockets/motion/clip0, film 241-560), so the push is 0.9 x rate of dolly (the subject still grows
 *  faster than the background: depth) plus 0.5 x rate of lens zoom */
export const SEEN = { dolly: 0.9, zoom: 0.5 };
/** a framing pushed by e^(-s) AS SEEN (s = rate x frames, pushK's log): dolly + lens zoom (SEEN), fov kept for s = 0 */
const seenPush = (v: View, lnk: number, roll = v.roll ?? 0): Shot => {
  const fov = v.fov ?? 40, t = Math.tan((fov * Math.PI) / 360) * Math.exp(lnk * SEEN.zoom);
  return dolly(v.pos, v.look, Math.exp(lnk * SEEN.dolly), { fov: (360 / Math.PI) * Math.atan(t), roll });
};
/** the framing c slid sideways by (sx, sy) px of a 1080 x 1920 frame (screen right / up) at its look distance: the aim
 *  moves the full amount, the lens 40 % of it (mostly a pan, so the background drifts too, as in the reference) */
const slid = (c: Shot, sx: number, sy: number): Shot => {
  if (!sx && !sy) return c;
  const C = full(c), b = camBasis(C), L = v3.len(v3.sub(C.look, C.pos)), t = Math.tan((C.fov * Math.PI) / 360);
  const d = v3.add(v3.mul(b.X, (sx / 540) * L * t * (9 / 16)), v3.mul(b.Y, (sy / 960) * L * t));
  return { ...c, pos: v3.add(C.pos, v3.mul(d, 0.4)), look: v3.add(C.look, d) };
};
/** the reference's pushes are never dead straight: they wander sideways 0.3-2 px/f (study/ref_Mz72 frames.csv).
 *  The default slide of a push (px/f, screen x): `px` to the left or right, the side alternating from shot to shot
 *  (a hash of f0 and the framing), never vertical (the eye line stays put) */
export const wander = (v: View, f0: number, px: number): [number, number] =>
  [hh(Math.round(f0) + Math.round(v.look[0] * 7 + v.look[2] * 13), 5) < 0.5 ? -px : px, 0];
/** a slow push on a framing from f0 at `rate` AS SEEN (ZOOM = the reference's 0.18 %/f; < 0 pulls back), already
 *  moving before f0 (dissolves never sit on a still frame), wandering sideways 1.2 px/f (the side alternates per
 *  shot); slide = [x, y] px/f overrides the wander ([0, 0]: a dead-straight push) */
export const push = (v: View, f0: number, rate = ZOOM, slide: [number, number] = wander(v, f0, 1.2)): ShotFn => (f: number): Shot => {
  const c = seenPush(v, Math.log(pushK(f, f0, rate)));
  if (!slide[0] && !slide[1]) return c;
  const x = travel(f, f0);
  return slid(c, slide[0] * x, slide[1] * x);
};
/** a NEAR-HOLD while the characters act: the framing creeps in at HOLD (0.04 %/f) and wanders 0.4 px/f (reads as a
 *  hold, never a freeze); slide overrides the wander. Around a dissolve use push or drift: a crossfade needs a moving
 *  camera. */
export const hold = (v: View, f0: number, slide: [number, number] = wander(v, f0, 0.4), rate = HOLD): ShotFn => push(v, f0, rate, slide);
/** a slow drift of a framing by d (m) over [f0, f1] (smooth start and end), with a gentle push (as seen). Its speed
 *  peaks at 1.9 x the average: 1 m over 100 f with the subject 5 m away at fov 40 averages 5 px/f (peak 10); a calm
 *  drift runs 0.5-3 px/f (0.1-0.5 m over 100 f at 5 m). */
export const drift = (v: View, d: V3, f0: number, f1: number, rate = 0.001): ShotFn => (f: number): Shot => {
  const u = glide(clamp01((f - f0) / Math.max(1, f1 - f0)));
  const pos: V3 = [v.pos[0] + d[0] * u, v.pos[1] + d[1] * u, v.pos[2] + d[2] * u], look: V3 = [v.look[0] + d[0] * u, v.look[1] + d[1] * u, v.look[2] + d[2] * u];
  return seenPush({ ...v, pos, look }, Math.log(pushK(f, f0, rate)));
};
/** a camera KEY: from frame f, a QUICK MOVE to the next subject (glide over `dur` frames, 14-30), then s (its
 *  near-hold). Default path "log" (camkit mixLog: an even zoom rate across a change of scale, the near framing's subject
 *  holding its place on screen; sideways it is a plain glide); "arc" swings the lens round ONE subject. Lands at
 *  f + dur: anchor that frame 2 f before the word. Keep its peak under CALM.cap px/f (rockets_camstudy.mjs / countCuts
 *  tell you): a far reframe needs more frames, or a cut-free route (pull back first, then push in). */
export const move = (f: number, s: ShotFn, dur = CALM.move, path: Key["path"] = "log"): Key => ({ f, dur, s, path });
/** a camera KEY: a quick PULL-BACK (or push-in) across a big change of scale: path "log" keeps the zoom rate even and
 *  the near framing's subject in place on screen (a straight glide does most of its zoom in the last frames) */
export const pull = (f: number, s: ShotFn, dur = 26): Key => ({ f, dur, s, path: "log" });
/** THE HOOK's PULL-BACK REVEAL (one shot fn for the whole move): a (the macro: the hands, the tube, the spark) until f0,
 *  then a log-space move over `dur` frames into b (the wide: the rocket man under the palmyra, the columns, the
 *  elephant and parasol, the gopuram); the subject holds its place on screen while the world opens round it, the
 *  lens rises with b's higher angle; then b's own slow drift. a / b: framings (Views get a HOLD creep / a slow pull
 *  back) or shot fns. 60-100 f reads calm (the reference's pull-backs: 1.5-3 %/f). */
export const reveal = (a: View | ShotFn, b: View | ShotFn, f0: number, dur: number, ease: Ease = glide): ShotFn => {
  const A = asFn(a, f0 - 60, HOLD), B = asFn(b, f0 + dur, -HOLD);
  return (f: number): Shot => {
    const u = (f - f0) / Math.max(1, dur);
    if (u <= 0) return A(f);
    if (u >= 1) return B(f);
    return mixLog(full(A(f)), full(B(f)), ease(u));
  };
};
/** a calm CRANE RISE from framing a to framing b over [f0, f0 + dur] (eased in and out; `lift` m of extra height at
 *  mid-move puts the lens on a jib arc); b keeps creeping after it lands. riseView(a, up, back, tilt) (camkit) derives
 *  b from a. 45-90 f reads calm. */
export const rise = (a: View | ShotFn, b: View | ShotFn, f0: number, dur: number, lift = 0, ease: Ease = glide): ShotFn =>
  crane(asFn(a, f0, HOLD), asFn(b, f0 + dur, HOLD), f0, dur, { ease, lift });

// ---------------- the calm follow ----------------
/** a moving object's path in story seconds (a rocketfx RocketPath: null outside its flight) */
export type PathT = (t: number) => V3 | null;
type Held = ((f: number) => V3) & { a: number; b: number };
const HELD = new WeakMap<PathT, Held>();
/** the path as a total function of the FRAME: before its first point it waits at the start, after its last it stays
 *  at the end (found once by scanning the film; pure); .a / .b = its first / last frame in the air */
export const heldPath = (p: PathT): Held => {
  let h = HELD.get(p);
  if (h) return h;
  let a = -1, b = -1;
  for (let f = -60; f < TOTAL + 60; f++) if (p(f / FPS)) { if (a < 0) a = f; b = f; }
  const A = a >= 0 ? p(a / FPS)! : [0, 0, 0] as V3, B = b >= 0 ? p(b / FPS)! : A;
  h = Object.assign((f: number) => (a < 0 ? A : f <= a ? A : f >= b ? B : p(f / FPS) ?? B), { a: Math.max(0, a), b: Math.max(0, b) });
  HELD.set(p, h);
  return h;
};
export type TrailOpts = {
  /** the lens: a fixed point or a path (an operator who pans: the calmest), or omit it for a CHASE: the lens trails
   *  the object on a spring of `lag` frames at `chase` = [right, up, back] metres in the object's flight frame (back =
   *  behind it along its overall heading, right = to the heading's right; default [0, 1.2, 9]). A chase streams the
   *  world past the lens: keep it for the ride-along beat, short, and from well behind. */
  from?: V3 | ((f: number) => V3); chase?: V3;
  /** how far the frame turns with the object, 0..1 (default 0.7: it drifts across the frame instead of being pinned;
   *  1 = always centred). The rest of the aim stays on `base` (default: the object's start). */
  k?: number; base?: V3;
  /** spring lags in frames (lens, aim), defaults 14 / 6: the camera catches up like an operator, never snaps */
  lag?: number; lookLag?: number;
  /** lead room (s): the aim runs ahead of the object so it sits behind the centre with space ahead (default 0.3) */
  lead?: number;
  /** lens angle (deg, default 40) and a slow push on top (rate per frame, default 0, from frame f0: default the
   *  object's launch) */
  fov?: number; rate?: number; f0?: number;
};
/** a CALM FOLLOW of a moving object (the ride-along rocket in 8, the night rocket in 16, a ship): the aim trails the
 *  object on a critically damped spring with lead room and turns only k of the way, the lens is fixed / on a path /
 *  chasing at an offset with lag. Before the object moves the camera waits on its start; after, it settles on its
 *  end. Keeps the object sharp (Cam.track). A rocket at 40 m/s seen from 30 m pans fast: watch it from further, along
 *  its line of flight, or with k ~0.5. */
export const trail = (path: PathT, o: TrailOpts = {}): ShotFn => {
  const P = heldPath(path), lead = Math.round((o.lead ?? 0.3) * FPS), k = o.k ?? 0.7;
  const aim = lagged((f) => P(f + lead), o.lookLag ?? 6), lens = lagged(P, o.lag ?? 14);
  const base = o.base ?? P(-1e6);
  // the chase frame: the object's overall heading (start -> end, horizontal), its right and up
  const h0 = v3.sub(P(P.b), P(P.a)), hl = Math.hypot(h0[0], h0[2]);
  const fwd: V3 = hl > 1e-6 ? [h0[0] / hl, 0, h0[2] / hl] : [0, 0, -1], right: V3 = [-fwd[2], 0, fwd[0]];
  const ch = o.chase ?? [0, 1.2, 9];
  return (f: number): Shot => {
    const a = aim(f), look: V3 = [base[0] + (a[0] - base[0]) * k, base[1] + (a[1] - base[1]) * k, base[2] + (a[2] - base[2]) * k];
    let pos: V3;
    if (o.from) pos = typeof o.from === "function" ? o.from(f) : o.from;
    else pos = v3.add(lens(f), v3.add(v3.add(v3.mul(right, ch[0]), [0, ch[1], 0]), v3.mul(fwd, -ch[2])));
    const s = o.rate ? pushK(f, o.f0 ?? P.a, o.rate) : 1;
    return { ...dolly(pos, look, s), fov: o.fov ?? 40, roll: 0, track: P(f), trackR: 0.3 };
  };
};

// ---------------- riding a ship with the swell ----------------
/** a sea state for the camera's swell: the Gerstner table and its amplitude (sets/sea.ts: the "sea" set sails on
 *  SEA_DAY x 1, "mchenry" on SEA_STORM x 0.3 at night and SEA_DAY x 0.35 at dawn) */
export type SeaState = { waves: Wave[]; amp: number };
export const SEA_STATES: Record<string, SeaState> = {
  sea: { waves: SEA_DAY, amp: 1 }, sea_day: { waves: SEA_DAY, amp: 1 },
  mchenry: { waves: SEA_STORM, amp: 0.3 }, sea_storm: { waves: SEA_STORM, amp: 0.3 }, sea_dawn: { waves: SEA_DAY, amp: 0.35 },
};
/** the water under (x, z) at story time t, PURE (the table is passed in, never the shared WAVE_U uniforms the sea
 *  stage rewrites every frame): height (m) and slope (dh/dx, dh/dz), averaged over a footprint of radius `size` m so
 *  the short chop does not jitter the lens */
export const swellAt = (sea: SeaState, x: number, z: number, t: number, size = 2.5) => {
  let h = 0, sx = 0, sz = 0;
  const pts: [number, number][] = [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]];
  for (const [ox, oz] of pts) for (const w of sea.waves) {
    const r = (w.deg * Math.PI) / 180, dx = Math.sin(r), dz = -Math.cos(r), k = (2 * Math.PI) / w.L, om = Math.sqrt(9.81 * k);
    const th = k * (dx * (x + ox) + dz * (z + oz)) - om * t + w.ph, A = w.A * sea.amp / pts.length;
    h += A * Math.sin(th); sx += A * k * dx * Math.cos(th); sz += A * k * dz * Math.cos(th);
  }
  return { h, sx, sz };
};
export type RideOpts = {
  /** push rate per frame (default HOLD: a deck camera breathes, the swell does the moving) */
  rate?: number;
  /** roll gain on the water's slope across the lens (1 = a deck camera rolls fully with the sea, 0.5 = a lens
   *  floating at the waterline; default 0.6), heave gain on the water's height (m per m; default 0.35) */
  roll?: number; heave?: number;
  /** the sea under the lens (default: SEA_STATES[set.name]) */
  sea?: SeaState;
};
/** a camera that RIDES with a ship (sets/sea.ts SET.shipView(name, t): the ship-relative framing moves with the
 *  sailing ship): a slow push, the ROLL of the swell under the lens (the user's rule: roll only from the swell) and a
 *  little heave (the frame bobs with the water). For 14b (the Indiaman heading out) and 16 (Key on the truce sloop). */
export const ride = (set: { name: string; shipView: (name: string, t: number) => View }, view: string, f0: number, o: RideOpts = {}): ShotFn => {
  const sea = o.sea ?? SEA_STATES[set.name] ?? SEA_STATES.sea, kr = o.roll ?? 0.6, kh = o.heave ?? 0.35;
  return (f: number): Shot => {
    const t = f / FPS, v = set.shipView(view, t), b = camBasis({ pos: v.pos, look: v.look, roll: 0 });
    const w = swellAt(sea, v.pos[0], v.pos[2], t), rx = b.X[0], rz = b.X[2], rl = Math.hypot(rx, rz) || 1;
    const roll = (v.roll ?? 0) + Math.atan(-(w.sx * rx + w.sz * rz) / rl) * kr, dy = w.h * kh;
    const lifted: View = { pos: [v.pos[0], v.pos[1] + dy, v.pos[2]], look: [v.look[0], v.look[1] + dy, v.look[2]], fov: v.fov ?? 46 };
    return seenPush(lifted, Math.log(pushK(f, f0, o.rate ?? HOLD)), roll);
  };
};
/** a camera at a fixed spot near the water (no ship to ride): any View floating on the swell (roll + heave) */
export const float = (v: View, f0: number, sea: SeaState, o: Omit<RideOpts, "sea"> = {}): ShotFn =>
  ride({ name: "float", shipView: () => v }, "float", f0, { ...o, sea });

// ---------------- placeholder prop cards (fx cards; the set / FX owners replace them with the real thing) ----------
const INKC = "#241726";
/** the Diwali thought bubble (shot 4): a cloud with three clay diyas (VISUAL_REFS §5.1; NO deities) */
export const drawBubble = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#fffaf0"; g.strokeStyle = INKC; g.lineWidth = 10;
  g.beginPath();
  for (const [x, y, r] of [[256, 220, 150], [140, 250, 95], [372, 250, 95], [200, 150, 90], [320, 150, 90], [256, 300, 110]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
  g.fill(); g.stroke();
  g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(256, 222, 175, 120, 0, 0, Math.PI * 2); g.fill();
  for (const [x, y, r] of [[150, 452, 26], [110, 492, 16]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
  for (const x of [170, 256, 342]) {
    g.fillStyle = "#b8643a"; g.beginPath(); g.ellipse(x, 268, 40, 18, 0, 0, Math.PI); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
    const gr = g.createRadialGradient(x, 228, 2, x, 228, 34); gr.addColorStop(0, "#fff6c8"); gr.addColorStop(0.5, "#ffc040"); gr.addColorStop(1, "rgba(255,120,30,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, 182); g.bezierCurveTo(x + 22, 220, x + 18, 252, x, 258); g.bezierCurveTo(x - 18, 252, x - 22, 220, x, 182); g.fill();
  }
};
/** the parchment chart (shots 11, 13): a European paper stick-rocket (left) and a Mysore iron rocket (right) in
 *  cutaway, pressure arrows; k = 0 (whole) .. 1 (the paper tube split) */
export const drawChart = (p: Pen, split: number, ironGlow: number) => {
  const g = p.g, W = 1024, H = 640;
  g.fillStyle = "#efe3c6"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#3b2a1e"; g.lineWidth = 10; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
  // paper rocket: a pasteboard tube with a long thin stick beside it (European style)
  const px = 250, py = 120, tw = 70, th = 300;
  g.fillStyle = "#c9a878"; g.fillRect(px - tw / 2, py, tw, th);
  g.strokeStyle = "#3b2a1e"; g.lineWidth = 5; g.strokeRect(px - tw / 2, py, tw, th);
  for (let y = py + 20; y < py + th; y += 26) { g.beginPath(); g.moveTo(px - tw / 2, y); g.lineTo(px + tw / 2, y + 12); g.stroke(); }
  g.fillStyle = "#b3302e"; g.beginPath(); g.moveTo(px - tw / 2 - 6, py); g.lineTo(px, py - 70); g.lineTo(px + tw / 2 + 6, py); g.fill(); g.stroke();
  g.fillStyle = "#d9b98a"; g.fillRect(px + tw / 2 + 8, py + 40, 12, th + 160); g.strokeRect(px + tw / 2 + 8, py + 40, 12, th + 160);
  if (split > 0) { // the seam splits
    g.strokeStyle = "#efe3c6"; g.lineWidth = 6 + 18 * split; g.beginPath(); g.moveTo(px - 6, py + 30); g.lineTo(px + 8, py + 140); g.lineTo(px - 4, py + 260); g.stroke();
  }
  // iron rocket: a dark tube lashed to a bamboo staff
  const ix = 700, iy = 150, iw = 84, ih = 210;
  g.fillStyle = ironGlow > 0 ? `rgb(${Math.round(59 + 120 * ironGlow)},${Math.round(54 + 40 * ironGlow)},51)` : "#3b3633"; g.fillRect(ix - iw / 2, iy, iw, ih);
  g.strokeStyle = "#3b2a1e"; g.lineWidth = 6; g.strokeRect(ix - iw / 2, iy, iw, ih);
  g.fillStyle = "#b08a55"; for (let y = iy + 18; y < iy + ih - 10; y += 22) g.fillRect(ix - iw / 2 - 4, y, iw + 8, 8);
  g.fillStyle = "#d6b56b"; g.fillRect(ix - 9, iy + ih, 18, 260); g.strokeRect(ix - 9, iy + ih, 18, 260);
  // pressure arrows: out through the paper, bouncing back off the iron
  g.strokeStyle = "#3b2a1e"; g.fillStyle = "#3b2a1e"; g.lineWidth = 7;
  const arrow = (x0: number, y0: number, x1: number, y1: number) => {
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 22 * Math.cos(a - 0.45), y1 - 22 * Math.sin(a - 0.45)); g.lineTo(x1 - 22 * Math.cos(a + 0.45), y1 - 22 * Math.sin(a + 0.45)); g.fill();
  };
  arrow(px, py + 150, px - 90, py + 150); arrow(px, py + 220, px + 90 + 40 * split, py + 220);
  arrow(ix, iy + 90, ix - 34, iy + 90); arrow(ix, iy + 130, ix + 34, iy + 130);
};
/** the whistle pressure cooker (shot 12): aluminium body, black bakelite handle, the weight on the vent; lift 0..1 */
export const drawCooker = (p: Pen, lift: number) => {
  const g = p.g, cx = 256;
  g.lineWidth = 8; g.strokeStyle = INKC;
  g.fillStyle = "#bfc4c9"; g.beginPath(); g.ellipse(cx, 300, 170, 40, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillRect(cx - 170, 300, 340, 150); g.strokeRect(cx - 170, 300, 340, 150);
  g.beginPath(); g.ellipse(cx, 450, 170, 40, 0, 0, Math.PI); g.fill(); g.stroke();
  g.fillStyle = "#d8dce0"; g.beginPath(); g.ellipse(cx, 296, 150, 32, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#18181b"; g.fillRect(cx + 150, 290, 200, 30); g.strokeRect(cx + 150, 290, 200, 30);
  g.fillStyle = "#1e1e22"; g.beginPath(); g.ellipse(cx, 262 - 40 * lift, 30, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillRect(cx - 8, 266 - 40 * lift, 16, 30 + 40 * lift);
};
/** a pine crate with the Board of Ordnance BROAD ARROW (no text) */
export const drawCrate = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#c8a16a"; g.fillRect(40, 120, 432, 300); g.strokeStyle = INKC; g.lineWidth = 9; g.strokeRect(40, 120, 432, 300);
  g.lineWidth = 4; for (let y = 180; y < 420; y += 60) { g.beginPath(); g.moveTo(40, y); g.lineTo(472, y); g.stroke(); }
  g.strokeStyle = "#3b2a1e"; g.lineWidth = 16; g.beginPath(); g.moveTo(256, 360); g.lineTo(256, 200); g.moveTo(206, 250); g.lineTo(256, 200); g.lineTo(306, 250); g.stroke();
};
/** the 15-star, 15-stripe garrison flag (shot 17a; 30 x 42 ft); wave = cloth phase */
export const drawFlag15 = (p: Pen, wave: number) => {
  const g = p.g, W = 840, H = 600;
  for (let i = 0; i < 15; i++) {
    g.fillStyle = i % 2 ? "#f2efe6" : "#b22234";
    g.beginPath(); for (let x = 0; x <= W; x += 20) { const y = (i * H) / 15 + 10 * Math.sin(wave + x / 90); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    for (let x = W; x >= 0; x -= 20) g.lineTo(x, ((i + 1) * H) / 15 + 10 * Math.sin(wave + x / 90) + 1);
    g.fill();
  }
  g.fillStyle = "#2b3a67"; g.fillRect(0, 0, 340, (8 * H) / 15);
  g.fillStyle = "#f2efe6"; for (let k = 0; k < 15; k++) { const x = 40 + (k % 5) * 64, y = 40 + Math.floor(k / 5) * 90; g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 9 : 22; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.fill(); }
};
/** push a placeholder prop card (camera-facing) */
export const card = (out: Stage, key: string, draw: (p: Pen) => void, cw: number, ch: number, p: V3, w: number, h: number, o: { mode?: "cut" | "soft" | "add"; yawOnly?: boolean; rot?: number } = {}) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, mode: o.mode ?? "cut", yawOnly: o.yawOnly, rot: o.rot });
