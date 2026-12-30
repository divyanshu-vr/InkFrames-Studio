// Camera grammar shared by the scene modules (owned by CAMERA-TRANSITIONS; scenes/*.ts own their camera keys and DOF,
// story.ts assembles them). Frames are absolute film frames; anchor them to words (timing.ts fr(at())).
//
// THE CALM CAMERA IS ENFORCED HERE (the user's verdict on Tughlaq: the camera was "a bit too much"; the approved
// rockets film is the yardstick; VISUAL_PLAN §5, BRIEF §2). Units are those of scripts/queen_camstudy.mjs: picture
// motion in px per frame at 1080 wide, measured on the plane at SEEN_DEPTH (1.8) x the look distance (camFlow below:
// the similarity fit study_motion.py makes on a real render).
//   CALM_LIMITS   film p90 speed <= 6, peak speed <= 12, zoom <= 1 %/f (<= 3.3 %/f in the three "reveal" shots 1, 11
//                 and 17b), no roll, hard cuts <= 4 (3 planned), matches <= 2. transit.ts calmStudy() measures every
//                 frame; scripts/queen_camstudy.mjs prints the table and EXITS NON-ZERO on any breach; the cut and
//                 match counters THROW at module load (story.ts), in the browser too.
//   Only three kinds of move exist (scenes/shotkit.ts): HOLD (a creeping push of about 0.2 %/f), PUSH (a slow push-in
//   of up to 1.3x) and REVEAL (a pull-back of up to 2.5x). Everything else the older films had is GONE and throws when
//   called: whip, whipKey, snapZoom, snapIn, orbit, dutch, rolled, rollAt, crane, riseView, follow, lagged, between,
//   kickCam, eyeIn, eyeLens. Key paths "arc" and "turn" throw. There is no motion blur and no camera shake.
//
// A camera is a PURE function of the frame (Remotion renders out of order): every helper returns `(f) => Shot`.
//
//  keys     Key { f, dur, ease, path: "line" | "log" }  -> runKeys(keys, f) (story.ts camAt)
//  eases    glide (symmetric, default), lin
//  framing  dolly, zoom, viewOf, full, withLens
//  lens     Dof (per-shot depth of field), rack (one focus pull), focusPath (a focus that moves through several
//           subjects), lensAt (THE evaluator: eased blur ramps, focus blended between entries, each dissolve layer
//           on its own shot's lens); LENS_PX (the film's blur sizes: close 13, two-shot 9, master 0)
//  blends   mixCam ("line" / "log"), mixLog (log-space push / pull-back)
//  maths    camBasis / project / screenMotion / camFlow (exactly how world.ts poses the THREE camera)
import type { AnySet, View, V3 } from "./sets/types";
import { SET_VIEWS } from "./sets/index";
import { glide, clamp01 } from "./timing";
export { glide };

/** A camera at one frame. The optional fields are lens state that rides with the camera through keys, glides and
 *  match-dissolves (world.ts ignores them; motionblur.ts and transit.ts read them). */
export type Cam = {
  pos: V3; look: V3; fov: number; roll: number;
  /** world point the move is following (a flying coin): the motion blur keeps it sharp; trackR = its radius (m) */
  track?: V3; trackR?: number;
  /** whiteout 0..1 (sky-to-sky dissolves, transit.ts) */
  flash?: number;
  /** motion-blur gain for this camera, 0..1 (default 0 = the calm grammar never smears; whip / whipKey / snapZoom set
   *  1 for their own frames: motionblur.ts then blurs only their fast core) */
  blur?: number;
  /** false: these frames do not cull the set's blockers (fly-throughs past pillars, doorways, into the heap) */
  cull?: boolean;
};
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
export type ShotFn = (f: number) => Shot;
/** 0..1 -> 0..1 blend curve */
export type Ease = (u: number) => number;
/** a camera key: from frame f the camera blends from the previous keys into s(f) over dur frames.
 *  ease: blend curve (default glide); path: "line" (default, straight) or "log" (mixLog: the lens distance blends
 *  geometrically and the subject stays put on screen: pull-backs from / pushes into a small subject). "arc" and
 *  "turn" (orbits, pans, whips) are not part of this film's grammar and THROW. cut: true is a hard cut inside a shot:
 *  it counts against the film's budget of 4 (never use it; cuts belong at shot boundaries, shots.ts). fly: the frames
 *  this key takes part in never cull blockers; sun: camera-relative sun override for the shot. */
export type Key = {
  f: number; dur?: number; cut?: boolean; s: ShotFn; sun?: { az?: number; el?: number };
  ease?: Ease; path?: "line" | "log"; fly?: boolean;
};
/** lens from frame f: cInf = blur-disc radius (px at 1080 wide) at infinity (LENS_PX: close shots 12-14, TALK and
 *  two-shots 8-10, masters 0); the blur ramps from the previous entry's over `dur` frames on `ease` (default glide;
 *  lensAt). focus = the point in focus (default the look point); rack() / focusPath() move it. lensAt blends the
 *  previous entry's focus into this one over the same `dur`, so a new entry never pops the focus. */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3; ease?: Ease };
/** the film's blur sizes (cInf, px at 1080 wide), BRIEF / ROLES "Depth of field per shot": close shots (the laugh, the
 *  hook's opening close-up) 13; TALK and the payment two-shot 9; the COURT master only for the shot-7 focus pull 8;
 *  every other master 0 (sharp: the picture is the joke) */
export const LENS_PX = { close: 13, talk: 9, pull: 8, master: 0 } as const;
// THE PER-SHOT LENS TABLE for the scene modules' DOF lists (evaluated per dissolve layer by lensAt: key each shot at its
// own first frame WITHOUT a dur and each layer of a crossfade keeps its own blur). eyes(m, h) = [m[0], m[1] + h, m[2]]
// with h about 1.44 m standing, 0.95 squatting (x the card scale).
//   1    hook     { f: S1.a, cInf: close, focus: Birbal's eyes } -> { f: REVEAL_END - REVEAL_DUR, dur: REVEAL_DUR, cInf: 0 }
//   2-6  lake     { f: S2.a, cInf: 0 }                                      (BANK and NIGHT are masters)
//   7    court    { f: S7.a, cInf: pull, focus: rack(PT("court", "cushion"), EMPEROR_EYES, F(BEATS["7.birbal"]) - 2, 16) }
//   8    court    { f: S8.a, dur: 14, cInf: 0, focus: () => EMPEROR_EYES }  (the master sharpens as the messenger enters)
//   9a-10 court   0 (no entry needed after 8; drop today's cInf 5 on 10)
//   11   argue    { f: S11.a, cInf: 0 }
//   12-14 argue   { f: S12.a, cInf: talk, focus: focusPath([[S12.a, EMPEROR], [F(BEATS["13.birbal"]) - 2, BIRBAL], [F(BEATS["14"]) - 2, EMPEROR]], 12) }
//   15   argue    { f: S15.a, cInf: 0 }
//   16-17b explain { f: S16.a, cInf: 0 }
//   18a  payoff   { f: S18A.a, cInf: 0 }
//   18b  payoff   { f: S18B.a, cInf: close, focus: () => EMPEROR_EYES }       (laugh_cu)
//   18c  payoff   { f: S18C.a, cInf: talk, focus: () => PT("courtyard", "casket") }  (both faces sit at the casket's depth)
//   19a-19b payoff { f: S19A.a, cInf: 0 }
// Until the composer evaluates lensAt per layer, story.ts dofAt(f) applies one lens to both layers of a dissolve: there
// start a ramp at the dissolve's FIRST frame with dur = its length (the scenes' DOF lists do this today).

/** output aspect (width / height): the film is 1080 x 1920 */
export const ASPECT = 9 / 16;
const DEG = Math.PI / 180;
/** THE HARD LIMITS (VISUAL_PLAN §5 "hard limit" column; units: scripts/queen_camstudy.mjs, px per frame at 1080 wide
 *  on the plane at SEEN_DEPTH x the look distance). The approved rockets film measured p90 5.6, peak 11.6, zoom
 *  0.1-0.5 %/f with 3.3 %/f in the hook's pull-back, 4 hard cuts, 1 match. Breaking any of these fails the build:
 *  `node scripts/queen_camstudy.mjs` exits non-zero and names the shot and frame. */
export const CALM_LIMITS = {
  /** 90th percentile of the camera speed over the whole film (px/f) */
  p90: 6,
  /** the fastest frame anywhere (px/f) */
  peak: 12,
  /** zoom rate (%/f, either direction) in every shot ... */
  zoom: 1,
  /** ... except the shots flagged "reveal" in shots.ts (1, 11, 17b) */
  zoomReveal: 3.3,
  /** roll (deg) allowed anywhere: none */
  roll: 0.01,
  /** hard cuts in the film (3 planned, one spare) and match dissolves */
  cuts: 4, matches: 2,
  /** a push-in may tighten the frame by at most this factor, a reveal may widen it by at most this (shotkit throws) */
  pushMax: 1.3, revealMax: 2.5,
  /** the two matches: the paired points (MATCH 1: fire / bonfire, pot / moon, lamp / lamp; MATCH 2: fire / bonfire)
   *  sit within this many % of the frame of each other on both sides, through the whole dissolve; the same for the
   *  bonfire through the crossfade into the tile view */
  rhyme: 2,
  /** a time dissolve's two cameras are the same camera: at most this many px apart */
  lockPx: 1,
  /** the ONE orbit (shot 5, move "orbit"): judged by its pivot and its ease, not by the background speed (its own rows
   *  in calmStudy; its frames are left out of the film p90 / peak). pivotPx = the pivot's fastest screen motion (px/f of
   *  1080 x 1920), pivotWander = the pivot's widest stray from the line between its two end spots (% of the frame),
   *  easeEnd = the angular speed in the first and last 10 % of the move as a share of its peak (a soft start and land) */
  orbit: { pivotPx: 2, pivotWander: 1, easeEnd: 0.15 },
};
/** the orbits shotkit.orbit() has built (pivot, window): calmStudy measures each with CALM_LIMITS.orbit */
export const ORBITS: { pivot: V3; f0: number; f1: number }[] = [];
/** the pans shotkit.pan() has built (window): calmStudy reports each one's p90 / peak (the usual limits apply per frame) */
export const PANS: { f0: number; f1: number }[] = [];
/** the calm grammar's rates per frame AS SEEN (0.002 = the whole frame grows 0.2 % per frame) */
export const CALM = {
  /** a hold's creeping push: about 0.2 %/f (VISUAL_PLAN §5: "so nothing reads as frozen") */
  hold: 0.002,
  /** a long hold (over ~150 f) may creep slower so it stays on its master frame */
  slow: 0.001,
};
/** what the older engines had and this film does not: calling one throws (so copied rockets / Tughlaq code fails
 *  loudly instead of smuggling a move past the limits) */
const banned = (name: string) => (..._args: unknown[]): never => {
  throw new Error(`camkit.ts: ${name}() does not exist in this film. The calm camera has hold, push, reveal, pan and the one orbit of shot 5 (all in scenes/shotkit.ts; BRIEF §2, VISUAL_PLAN §5).`);
};
export const whip = banned("whip"), whipKey = banned("whipKey"), snapZoom = banned("snapZoom"), snapIn = banned("snapIn"),
  dutch = banned("dutch"), rolled = banned("rolled"), rollAt = banned("rollAt"), crane = banned("crane"), riseView = banned("riseView"), follow = banned("follow"),
  lagged = banned("lagged"), between = banned("between"), kickCam = banned("kickCam"), eyeIn = banned("eyeIn"), eyeLens = banned("eyeLens");

// ---------------- vector maths (V3 tuples) ----------------
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** great-circle blend of two unit vectors */
const slerpDir = (a: V3, b: V3, k: number): V3 => {
  const c = Math.max(-1, Math.min(1, dot(a, b))), th = Math.acos(c);
  if (th < 1e-4) return norm(lerp3(a, b, k));
  if (Math.PI - th < 1e-3) { // opposite: swing through the horizontal side
    const side = norm(cross(a, [0, 1, 0])), m = len(side) > 1e-6 ? side : [1, 0, 0] as V3;
    return k < 0.5 ? slerpDir(a, m, k * 2) : slerpDir(m, b, k * 2 - 1);
  }
  const s = Math.sin(th);
  return add(mul(a, Math.sin((1 - k) * th) / s), mul(b, Math.sin(k * th) / s));
};
/** small vector kit for scenes (paths, offsets) */
export const v3 = { add, sub, mul, dot, cross, len, norm, lerp: lerp3, slerp: slerpDir };

// ---------------- eases ----------------
/** linear (clamped) */
export const lin: Ease = (u) => clamp01(u);

// ---------------- framing ----------------
/** dolly push: camera slides toward the look point by factor k (k < 1 = closer) */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** a set's VIEW by name (falls back to its default) */
export const viewOf = (set: AnySet, name: string): View => {
  const v = SET_VIEWS[set][name] ?? SET_VIEWS[set].default;
  if (!v) throw new Error(`camkit: set ${set} has no view ${name}`);
  return v;
};

// ---------------- lens ----------------
/** RACK FOCUS for Dof.focus: the focus point slides from a to b over [f0, f0 + dur] (no focus pop): coin -> face */
export const rack = (a: V3 | ((f: number) => V3), b: V3 | ((f: number) => V3), f0: number, dur = 10, ease: Ease = glide) => (f: number): V3 => {
  const A = typeof a === "function" ? a(f) : a, B = typeof b === "function" ? b(f) : b;
  return lerp3(A, B, ease((f - f0) / Math.max(1, dur)));
};
/** a focus that moves through several subjects: steps [[frame, point], ...] (sorted); from each step's frame the focus
 *  racks from the previous point to this one over `dur` frames (glide). Before the first step: the first point.
 *  TALK: focusPath([[S12.a, EMPEROR_EYES], [F(BEATS["13.birbal"]) - 2, BIRBAL_EYES], [F(BEATS["14"]) - 2, EMPEROR_EYES]]) */
export const focusPath = (steps: readonly (readonly [number, V3 | ((f: number) => V3)])[], dur = 12, ease: Ease = glide) => (f: number): V3 => {
  const P = (i: number) => { const p = steps[i][1]; return typeof p === "function" ? p(f) : p; };
  if (!steps.length) return [0, 0, 0];
  let i = 0; while (i + 1 < steps.length && f >= steps[i + 1][0]) i++;
  if (i === 0 || f < steps[i][0]) return P(0);
  return lerp3(P(i - 1), P(i), ease((f - steps[i][0]) / Math.max(1, dur)));
};
/** the lens state of a dissolve layer / shot at frame f: { cInf, focus } from the film's DOF list (sorted by f).
 *  o.a / o.b = the shot's frame range: the frame is clamped into it, so each layer of a dissolve keeps ITS OWN shot's
 *  lens (an incoming two-shot is already soft as it fades in; the outgoing master stays sharp as it fades out).
 *  The blur ramps from the previous entry on the entry's ease (default glide, never a linear kink); the focus blends
 *  from the previous entry's focus to this one over the same dur (o.look stands in for an entry with no focus).
 *  story.ts dofAt(f) is the older film-global form (linear ramp, focus switched per entry). */
export const lensAt = (dofs: readonly Dof[], f: number, o: { a?: number; b?: number; look?: V3 } = {}): { cInf: number; focus?: V3 } => {
  if (!dofs.length) return { cInf: 0, focus: o.look };
  const g = Math.max(o.a ?? -Infinity, Math.min((o.b ?? Infinity) - 1, f));
  let i = 0; while (i + 1 < dofs.length && g >= dofs[i + 1].f) i++;
  const d = dofs[i], p = dofs[Math.max(0, i - 1)];
  const w = i > 0 && d.dur ? (d.ease ?? glide)((g - d.f) / d.dur) : 1;
  const fd = d.focus ? d.focus(g) : o.look, fp = p.focus ? p.focus(g) : o.look;
  return { cInf: p.cInf + (d.cInf - p.cInf) * w, focus: fd && fp && w < 1 ? lerp3(fp, fd, w) : fd };
};
/** a framing with the lens state set (flash, fly-through) */
export const withLens = (s: ShotFn, lens: Pick<Cam, "track" | "trackR" | "flash" | "blur" | "cull"> | ((f: number) => Pick<Cam, "track" | "trackR" | "flash" | "blur" | "cull">)) =>
  (f: number): Shot => ({ ...s(f), ...(typeof lens === "function" ? lens(f) : lens) });

// ---------------- key evaluation (story.ts camAt) ----------------
/** a Shot with the defaults filled in */
export const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
/** the lens fields of a blend of a and b */
const lensMix = (a: Cam, b: Cam, k: number): Partial<Cam> => {
  const o: Partial<Cam> = {};
  if (a.track || b.track) {
    if (a.track && b.track) { o.track = lerp3(a.track, b.track, k); o.trackR = (a.trackR ?? 0.08) + ((b.trackR ?? 0.08) - (a.trackR ?? 0.08)) * k; }
    else { const t = a.track ? a : b; o.track = t.track; o.trackR = t.trackR; } // keep the subject sharp through the blend
  }
  if (a.flash || b.flash) o.flash = (a.flash ?? 0) + ((b.flash ?? 0) - (a.flash ?? 0)) * k;
  if (a.blur !== undefined || b.blur !== undefined) o.blur = (a.blur ?? 0) + ((b.blur ?? 0) - (a.blur ?? 0)) * k;
  if (a.cull === false || b.cull === false) o.cull = false;
  return o;
};
/** LOG-SPACE blend of two cameras (path "log"): the lens distance to the look point blends GEOMETRICALLY, so the
 *  apparent zoom rate stays even through the move (a straight blend from 3 m to 0.15 m does 90 % of its zoom in the
 *  last 10 %: a snap at the end); the view direction slerps; the look point moves in step with the distance, so the
 *  NEAR camera's subject (its look point) slides evenly on screen between its place in the far framing and the
 *  centre, never shooting out of frame; tan(fov / 2) blends geometrically. Pushes into and pull-backs from a small
 *  subject across a big change of scale: the hook's reveal, the shape-match approach, a pull-back between subjects. */
export const mixLog = (a: Cam, b: Cam, k: number): Cam => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const oa = sub(a.pos, a.look), ob = sub(b.pos, b.look), da = len(oa) || 1e-6, db = len(ob) || 1e-6;
  const D = da * (db / da) ** k;
  const aNear = da <= db, near = aNear ? a : b, far = aNear ? b : a, dFar = aNear ? db : da, wFar = aNear ? k : 1 - k;
  const look = add(near.look, mul(sub(far.look, near.look), (wFar * D) / dFar));
  const dir = slerpDir(mul(oa, 1 / da), mul(ob, 1 / db), k);
  const ta = Math.tan((a.fov * Math.PI) / 360), tb = Math.tan((b.fov * Math.PI) / 360);
  return { ...lensMix(a, b, k), pos: add(look, mul(dir, D)), look, fov: (360 / Math.PI) * Math.atan(ta * (tb / ta) ** k), roll: a.roll + (b.roll - a.roll) * k };
};
/** blend two cameras by k. path "line": straight (pos and look lerp); "log": mixLog (pushes / pull-backs across a big
 *  change of scale). Any other path throws: this film has no arcs, pans or whips. */
export const mixCam = (a: Cam, b: Cam, k: number, path: Key["path"] | "arc" | "turn" = "line"): Cam => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  if (path === "log") return mixLog(a, b, k);
  if (path !== undefined && path !== "line") throw new Error(`camkit.ts: key path "${path}" does not exist in this film (no arcs, pans or whips): use "line" or "log"`);
  const L = (x: number, y: number) => x + (y - x) * k;
  const pos = lerp3(a.pos, b.pos, k), look = lerp3(a.look, b.look, k);
  return { ...lensMix(a, b, k), pos, look, fov: L(a.fov, b.fov), roll: L(a.roll, b.roll) };
};
/** evaluate a shot's camera keys at frame f (replaces story.ts run(): eases, arc / turn paths, fly-through flags, lens
 *  fields carried). The first key is the base framing for any f (also before the shot: dissolves draw it early). */
export const runKeys = (keys: readonly Key[], f: number): Cam => {
  let cur = full(keys[0].s(f)), fly = !!keys[0].fly;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    const nxt = full(k.s(f));
    if (k.cut) { cur = nxt; fly = !!k.fly; continue; }
    const u = (f - k.f) / Math.max(1, k.dur ?? 24), w = (k.ease ?? glide)(u);
    cur = mixCam(cur, nxt, w, k.path);
    fly = (fly && w < 1) || (!!k.fly && w > 0);
  }
  return fly ? { ...cur, cull: false } : cur;
};
// ---------------- projection maths (exactly how world.ts poses the THREE camera) ----------------
export type Basis = { F: V3; X: V3; Y: V3 };
/** the camera's world axes: F forward, X right, Y up, as THREE's lookAt (up +y) followed by rotateZ(roll) builds them */
export const camBasis = (c: { pos: V3; look: V3; roll?: number }): Basis => {
  const F = norm(sub(c.look, c.pos));
  let X = cross(F, [0, 1, 0]);
  const l = len(X);
  X = l < 1e-6 ? [1, 0, 0] : mul(X, 1 / l);
  const Y = cross(X, F), r = c.roll ?? 0, cr = Math.cos(r), sr = Math.sin(r);
  return { F, X: add(mul(X, cr), mul(Y, sr)), Y: add(mul(X, -sr), mul(Y, cr)) };
};
/** roll parameter that makes lookAt(F) + rotateZ(roll) give the right axis X (X perpendicular to F) */
export const rollFor = (F: V3, X: V3) => {
  const b = camBasis({ pos: [0, 0, 0], look: F, roll: 0 });
  return Math.atan2(dot(X, b.Y), dot(X, b.X));
};
/** NDC of a world point (x, y in -1..1 at the frame edges, y up) and its depth z along the view axis (m) */
export const project = (c: Cam, p: V3, b: Basis = camBasis(c)) => {
  const d = sub(p, c.pos), z = dot(d, b.F), t = Math.tan((c.fov * Math.PI) / 360);
  return { x: dot(d, b.X) / (z * t * ASPECT), y: dot(d, b.Y) / (z * t), z };
};
/** how far the picture moves from camera a to camera b, in px of a 1080 x 1920 frame: the median over a 3 x 3 grid of
 *  b's frame, for points at each of `depths` x b's look distance (Infinity = rotation only), the largest of those.
 *  Default [1, Infinity]: what the eye tracks (hidden-cut test). The blur gate also looks nearer and farther, so a
 *  follow that pins its subject while the set rushes past still opens the blur. */
export const screenMotion = (a: Cam, b: Cam, depths: readonly number[] = [1, Infinity]): number => {
  const ba = camBasis(a), bb = camBasis(b), ta = Math.tan((a.fov * Math.PI) / 360), tb = Math.tan((b.fov * Math.PI) / 360);
  const L = Math.max(0.3, len(sub(b.look, b.pos)));
  let best = 0;
  for (const k of depths) {
    const v: number[] = [];
    for (const gx of [-0.6, 0, 0.6]) for (const gy of [-0.6, 0, 0.6]) {
      const dir = add(bb.F, add(mul(bb.X, gx * tb * ASPECT), mul(bb.Y, gy * tb)));
      // a point at depth k L along this pixel's ray (at infinity: the ray's direction alone)
      const d = k === Infinity ? dir : sub(add(b.pos, mul(dir, k * L)), a.pos), z = dot(d, ba.F);
      v.push(z > (k === Infinity ? 0.02 : 0.05) ? Math.hypot((dot(d, ba.X) / (z * ta * ASPECT) - gx) * 540, (dot(d, ba.Y) / (z * ta) - gy) * 960) : 1e4);
    }
    best = Math.max(best, v.sort((x, y) => x - y)[4]);
  }
  return best;
};
/** the depth (x the look distance) at which camFlow reads a frame like study_motion.py does: its fit follows the
 *  background, which grows ~0.55 x as fast as the subject under a dolly push (calibrated on a real render: MOTION's
 *  clip of film 241-560, predicted vs measured zoom within 0.013 %/f per shot) */
export const SEEN_DEPTH = 1.8;
/** what scripts/study_motion.py measures of a camera move from a to b (camera only, no render): the similarity fit
 *  (Procrustes) of the picture motion of a 9 x 9 grid of b's frame on the plane at depthK x b's look distance
 *  (default SEEN_DEPTH; 1 = the subject plane). speed = motion of the frame centre (px/f at 1080 wide), zoom = scale
 *  change (%/f, + = push in), roll (deg/f). The storm-oil reference: median 1.2 px/f while moving, p90 6, zoom median
 *  0.18 %/f (transit.ts calmStudy runs it over the film: scripts/queen_camstudy.mjs). */
export const camFlow = (a: Cam, b: Cam, depthK = SEEN_DEPTH) => {
  const ba = camBasis(a), bb = camBasis(b), ta = Math.tan((a.fov * Math.PI) / 360), tb = Math.tan((b.fov * Math.PI) / 360);
  const L = Math.max(0.3, len(sub(b.look, b.pos))) * depthK;
  let n = 0, mpx = 0, mpy = 0, mqx = 0, mqy = 0;
  const P: number[] = [], Q: number[] = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    const gx = -0.8 + 0.2 * i, gy = -0.8 + 0.2 * j;
    const d = sub(add(b.pos, mul(add(bb.F, add(mul(bb.X, gx * tb * ASPECT), mul(bb.Y, gy * tb))), L)), a.pos), z = dot(d, ba.F);
    if (z <= 0.02) continue;
    const px = (dot(d, ba.X) / (z * ta * ASPECT)) * 540, py = -(dot(d, ba.Y) / (z * ta)) * 960, qx = gx * 540, qy = -gy * 960;
    P.push(px, py); Q.push(qx, qy); mpx += px; mpy += py; mqx += qx; mqy += qy; n++;
  }
  if (n < 6) return { speed: 1e4, zoom: 0, roll: 0 };
  mpx /= n; mpy /= n; mqx /= n; mqy /= n;
  let sxx = 0, sxy = 0, vp = 0;
  for (let i = 0; i < n; i++) {
    const px = P[2 * i] - mpx, py = P[2 * i + 1] - mpy, qx = Q[2 * i] - mqx, qy = Q[2 * i + 1] - mqy;
    sxx += px * qx + py * qy; sxy += px * qy - py * qx; vp += px * px + py * py;
  }
  const s = Math.hypot(sxx, sxy) / (vp || 1), th = Math.atan2(sxy, sxx), c = Math.cos(th), sn = Math.sin(th);
  const tx = mqx - s * (c * mpx - sn * mpy), ty = mqy - s * (sn * mpx + c * mpy);
  return { speed: Math.hypot(tx, ty), zoom: (s - 1) * 100, roll: th / DEG };
};
