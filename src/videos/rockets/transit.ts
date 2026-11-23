// Transitions between shots (owned by CAMERA). shots.ts says WHERE a place changes (XFADE: shot id -> dissolve frames;
// every other shot boundary is a hard cut; XKIND marks THE shape match); this module says HOW:
//  - layersAt(f): which shots the two persistent canvases draw (Rockets.tsx) and the overlay's opacity. A plain
//    crossfade is linear over its 6-8 f, on MOVING cameras (countCuts warns when either side holds still);
//  - THE SHAPE MATCH (BRIEF §2, the film's ONE: the iron tube end on the chart -> the pressure-cooker lid, into shot 12)
//    is registered below with matchInto(12, SHAPE_MATCH): kind "fill" with two round ends. The chart camera's last
//    `approach` frames push (log-space, eased) onto the iron case's round top until it fills `fill` of the frame
//    width; through the 8 f dissolve both lenses creep in with their discs centred at the same size and seen from the
//    same angle (the set owner's matched views chart VIEWS.tube_end / kitchen VIEWS.lid), so the two round ends line
//    up exactly; then the kitchen camera eases back onto its own keys (a pull-back reveal of the cooker on its ring).
//    It reads chart POINTS.tubeEnd and kitchen POINTS.cookerLid every frame (the set owner may move them). While both
//    sets are still the school stand-in, two placeholder props (an iron case, a cooker) stand at those points;
//  - MOVING MATCH-DISSOLVES in general: matchInto(id, spec) registers the object (coin, star) the dissolve INTO shot
//    `id` is locked on; matchCam() (called by story.ts camAt) solves the incoming camera every frame so that object
//    sits at the SAME screen position and size as in the outgoing shot while BOTH cameras keep moving, then eases back
//    onto the incoming shot's own keys. Variants: "fill" (discs face-on, above), "sky" (sky-to-sky: pitch / roll
//    matched, light whiteout), "fall" (falling objects: gravity on screen matched), "lock" (the incoming orientation
//    kept), "eye" (a push into a character's eye until the pupil fills the frame <-> a coin; pupilOf / eyeOpen /
//    eyeMacro below on MOTION's eyePos, camkit eyeIn), "time" (the SAME set and framing at two times of day: the
//    incoming camera IS the outgoing one while the light, the cast and the props dissolve: "Nineteen years later");
//  - FOREGROUND wipes: foreground({...}) registers a near-lens object (kit model or any builder) that world.ts shows on
//    its frames (class Foregrounds); wipeLens / wipeLine give it a path that crosses the lens to hide a reframe;
//  - countCuts(): every hard cut of the film (shot boundaries without a dissolve, cut keys, and hidden camera jumps),
//    an error above CUT_BUDGET, a warning for any dissolve that runs over a still frame, and the CALM report (a
//    warning for any shot whose camera outruns the calm grammar: camkit CALM.cap px/f or 12 %/f of zoom).
import * as THREE from "three";
import { SHOTS, XFADE, XKIND } from "./shots";
import type { V3 } from "./sets/types";
import type { Kit } from "./build";
import { kitClone, lam } from "./build";
import { SET_MODULES, SET_POINTS } from "./sets/index";
import { Cam, ASPECT, CALM, camBasis, camFlow, project, rollFor, mixCam, mixLog, screenMotion, v3 } from "./camkit";
import { glide, smooth, FPS } from "./timing";
import * as toon from "./toon";
import { SU, q as quant, newStage, light2D } from "./cast";
import type { Stage, CamInfo, Place } from "./cast";
import { act, cardEyeWorld } from "./scenes/kit";
import type { Put } from "./scenes/kit";

export type Layer = { id: number; alpha: number };
export const CUT_BUDGET = 4;
/** a camera jump bigger than this (px at 1080 x 1920 between two frames) is a cut, even inside a shot */
export const CUT_PX = 600;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
const idxOf = (id: number) => SHOTS.findIndex((s) => s.id === id);

// ---------------- moving match-dissolves ----------------
export type MatchKind = "sky" | "fill" | "fall" | "lock" | "eye" | "time";
/** a matched object at frame f: world point in its own set; `cam` = that shot's camera at f (a card's pupil turns with
 *  the lens, so eye matches need it; coins ignore it) */
export type MatchObj = (f: number, cam: Cam) => V3;
export type MatchSpec = {
  /** sky (default): sky-to-sky with a light whiteout; fill: the object fills the lens; fall: falling objects (paper
   *  stars -> coins); lock: plain lock, the incoming camera keeps its own orientation; eye: a pupil filling the frame
   *  <-> a coin (incoming lens angle and orientation kept, it is a deep zoom); time: same set, same framing, another
   *  time of day (from / to unused: the incoming camera is the outgoing one) */
  kind?: MatchKind;
  /** the matched object in the OUTGOING shot (pure) and its radius (m); for an eye: pupilObj(pupilOf(...)) and its r */
  from?: MatchObj; fromR?: number;
  /** the same object's stand-in in the INCOMING shot (its own set's coordinates) and its radius (m) */
  to?: MatchObj; toR?: number;
  /** "match": pitch and roll copied from the outgoing camera (same horizon, sky gradient and gravity on screen; the
   *  yaw stays the incoming camera's own); "own": the incoming keys' orientation. Default: "own" for lock and eye, else
   *  match */
  orient?: "match" | "own";
  /** solve: "dolly" (default) moves the incoming lens; "aim" keeps its keyed position and pans / tilts / zooms;
   *  "object" (default for fall) leaves the incoming lens alone and moves the incoming OBJECT instead: seamObject(id, f)
   *  is where the scene draws it (a free particle: a falling coin), exactly under the outgoing object on screen */
  solve?: "dolly" | "aim" | "object";
  /** solve "object": gravity (m/s^2) of the object's fall after the dissolve (default 4.2: the slow coin rain) */
  g?: number;
  /** lens angle while locked: "match" (default; the object's perspective matches) or "own" (default for eye: a pupil
   *  filling the frame needs the deep zoom's narrow lens) */
  fov?: "match" | "own";
  /** frames after the dissolve over which the incoming camera eases from the lock onto its own keys (default 14) */
  release?: number;
  /** whiteout peak 0..1 on both layers around the dissolve centre (default 0.5 for sky, 0 otherwise) */
  flash?: number;
  /** opacity curve of the incoming layer: linear (default) or smooth (default for time) */
  curve?: "linear" | "smooth";
  /** keep the matched object sharp in the motion blur on both layers (default true) */
  sharp?: boolean;
  // ---- kind "fill": the two objects are DISCS / round ends (the iron case's top, the cooker lid) ----
  /** the locked lens's direction (disc -> lens, world) per side, e.g. from the set owner's matched VIEW (chart
   *  VIEWS.tube_end, kitchen VIEWS.lid); a function may return undefined (no such view yet): then normal + tilt */
  fromAxis?: V3 | ((f: number) => V3 | undefined); toAxis?: V3 | ((f: number) => V3 | undefined);
  /** their facing normals (toward the lens side; world, may move); default: toward that shot's own lens at the
   *  approach / release */
  fromN?: V3 | ((f: number) => V3); toN?: V3 | ((f: number) => V3);
  /** frames before the dissolve over which the OUTGOING camera pushes from its own keys onto the disc (log-space,
   *  glide; default 40). The outgoing shot's own keys only need to end somewhere the disc is in view. */
  approach?: number;
  /** the disc's diameter as a fraction of the frame width while the dissolve runs (default 0.86) */
  fill?: number;
  /** push-in per frame of both locked lenses (the discs keep growing a little: the dissolve runs on moving cameras;
   *  default 0.006 = 0.6 %/f) */
  creep?: number;
  /** degrees the lens sits off each disc's axis (when no axis is given) so both read as the same squashed circle
   *  (minor axis vertical on screen: below a standing disc looking up at it, above a lying disc toward its own lens);
   *  default 55 = seen from 35 deg above, like SETS-WORLD's matched views (two cylinders seen alike: the round end
   *  and the body below it) */
  tilt?: number;
};
export const MATCH: Record<number, MatchSpec> = {};
/** register the moving match-dissolve INTO shot `id` (THE shape match is registered below; a scene module may re-call
 *  it at load time with its own numbers, e.g. matchInto(12, { ...SHAPE_MATCH, approach: 30 })) */
export const matchInto = (id: number, spec: MatchSpec) => { MATCH[id] = spec; return spec; };

/** the dissolve window into shot index k: [a0, a1) (frames), as layersAt draws it */
const windowOf = (k: number) => {
  const s = SHOTS[k], x = XFADE[s.id];
  return x ? { s, x, a0: s.a - x / 2, a1: s.a + x / 2 } : null;
};
/** the whiteout amount at frame f for the dissolve into shot index k (both layers) */
const flashOf = (k: number, f: number) => {
  const w = windowOf(k), m = MATCH[SHOTS[k].id];
  if (!w || !m) return 0;
  const peak = m.flash ?? ((m.kind ?? "sky") === "sky" ? 0.5 : 0);
  if (!peak) return 0;
  const half = w.x / 2 + 5, u = (f - w.s.a + 0.5) / half;
  return Math.abs(u) >= 1 ? 0 : peak * (1 - u * u) ** 2;
};

/** the incoming camera that puts pB (radius rB) where camera A shows pA (radius rA) */
const solveLock = (A: Cam, pA: V3, rA: number, B: Cam, pB: V3, rB: number, m: MatchSpec): Cam | null => {
  const bA = camBasis(A), q = project(A, pA, bA);
  if (!(q.z > 0.05)) return null;
  const tA = Math.tan((A.fov * Math.PI) / 360), size = rA / (q.z * tA); // object radius in NDC-y units
  const fov = (m.fov ?? (m.kind === "eye" ? "own" : "match")) === "own" ? B.fov : A.fov, tB = Math.tan((fov * Math.PI) / 360);
  if (m.solve === "aim") {
    // keep B's lens position; rotate B's view so the object lands on (x, y), zoom so it has the same size
    const d = v3.sub(pB, B.pos), dist = v3.len(d);
    if (dist < 1e-3) return null;
    const t = Math.min(3, rB / (size * dist)), f2 = (360 / Math.PI) * Math.atan(t);
    const b0 = camBasis(B);
    const want = v3.norm(v3.add(v3.add(v3.mul(b0.X, q.x * t * ASPECT), v3.mul(b0.Y, q.y * t)), b0.F)); // where the object would need to be
    const dir = v3.norm(d), axis = v3.cross(want, dir), s = v3.len(axis), c = v3.dot(want, dir);
    const rot = (v: V3): V3 => { // rotate v by the minimal rotation want -> dir (Rodrigues)
      if (s < 1e-9) return v;
      const k = v3.mul(axis, 1 / s), ang = Math.atan2(s, c);
      return v3.add(v3.add(v3.mul(v, Math.cos(ang)), v3.mul(v3.cross(k, v), Math.sin(ang))), v3.mul(k, v3.dot(k, v) * (1 - Math.cos(ang))));
    };
    const F = rot(b0.F), X = rot(b0.X);
    return { ...B, look: v3.add(B.pos, v3.mul(F, dist)), roll: rollFor(F, X), fov: f2 };
  }
  // dolly: orientation from B (own) or B's yaw with A's pitch and roll (match); the lens moves so the object projects
  // to the same NDC point at the same NDC size
  let F: V3, roll: number;
  const orient = m.orient ?? (m.kind === "lock" || m.kind === "eye" ? "own" : "match");
  const dB = v3.norm(v3.sub(B.look, B.pos));
  if (orient === "match") {
    const pitch = Math.asin(Math.max(-1, Math.min(1, bA.F[1]))), h = Math.hypot(dB[0], dB[2]);
    const yx = h > 1e-6 ? dB[0] / h : bA.F[0], yz = h > 1e-6 ? dB[2] / h : bA.F[2];
    F = [Math.cos(pitch) * yx, Math.sin(pitch), Math.cos(pitch) * yz];
    roll = A.roll;
  } else { F = dB; roll = B.roll; }
  const bB = camBasis({ pos: [0, 0, 0], look: F, roll });
  const z = rB / (size * tB);
  const pos = v3.sub(pB, v3.add(v3.add(v3.mul(bB.X, q.x * z * tB * ASPECT), v3.mul(bB.Y, q.y * z * tB)), v3.mul(bB.F, z)));
  return { ...B, pos, look: v3.add(pos, v3.mul(F, z)), fov, roll };
};

/** frames before the dissolve where the incoming camera is already solved (motion blur reads f - 1; sight lines read
 *  8 f early) */
const PRE_LOCK = 10;

// ---------------- kind "fill": two discs face-on (THE shape match) ----------------
/** defaults of a "fill" match: approach / release frames, the disc's diameter as a fraction of the frame width, the
 *  locked lenses' creep per frame, the lens's angle off the disc's axis (deg) */
export const FILL = { approach: 40, release: 30, fill: 0.88, creep: 0.006, tilt: 55 };
/** the lens direction (unit, disc -> lens) `tilt` deg off the disc's axis n, on the side that makes both discs the
 *  same squashed circle with a VERTICAL minor axis on screen: below a standing disc (the lens looks up at it), or,
 *  for a lying disc (a lid), toward `toward` (that shot's own lens, so the release swings the least) */
const tiltedAxis = (n: V3, toward: V3, tilt: number): V3 => {
  const N = v3.norm(n);
  let w: V3;
  if (Math.abs(N[1]) >= 0.7) {
    const h = v3.sub(toward, v3.mul(N, v3.dot(toward, N)));
    w = v3.len(h) > 1e-6 ? v3.norm(h) : [0, 0, 1];
  } else {
    const d: V3 = v3.add([0, -1, 0], v3.mul(N, N[1]));
    w = v3.len(d) > 1e-6 ? v3.norm(d) : [0, -1, 0];
  }
  const a = (tilt * Math.PI) / 180;
  return v3.norm(v3.add(v3.mul(N, Math.cos(a)), v3.mul(w, Math.sin(a))));
};
/** one side of a "fill" match at frame f: the lens on the disc's (tilted) axis, the disc centred and `fill` of the
 *  frame width wide at frame a0, creeping in at `creep` per frame; own = this shot's own camera at f (its fov kept);
 *  ref = the frame whose own lens sets the default normal and the tilt side (approach start / release end) */
const discCam = (m: MatchSpec, side: "from" | "to", id: number, f: number, own: Cam, raw: (id: number, f: number) => Cam, a0: number, ref: number): Cam => {
  const p = side === "from" ? m.from!(f, own) : m.to!(f, own);
  const r = side === "from" ? m.fromR ?? 0.08 : m.toR ?? m.fromR ?? 0.08;
  const aIn = side === "from" ? m.fromAxis : m.toAxis, ax = aIn === undefined ? undefined : typeof aIn === "function" ? aIn(f) : aIn;
  let u: V3;
  if (ax && v3.len(ax) > 1e-6) u = v3.norm(ax);
  else {
    const toward = v3.norm(v3.sub(raw(id, Math.round(ref)).pos, p));
    const nIn = side === "from" ? m.fromN : m.toN, n = nIn === undefined ? toward : typeof nIn === "function" ? nIn(f) : nIn;
    u = tiltedAxis(n, toward, m.tilt ?? FILL.tilt);
  }
  const d = (r / ((m.fill ?? FILL.fill) * Math.tan((own.fov * Math.PI) / 360) * ASPECT)) * Math.exp(-(m.creep ?? FILL.creep) * (f - a0));
  return { pos: v3.add(p, v3.mul(u, d)), look: p, fov: own.fov, roll: 0 };
};
/** story.ts's own-keys camera (the first matchCam call hands it over): seamObject() needs both shots' lenses */
let RAW: ((id: number, f: number) => Cam) | null = null;
const solveOf = (m: MatchSpec) => m.solve ?? (m.kind === "fall" ? "object" : "dolly");
/** solve "object": where the INCOMING shot's matched object has to be at frame f so that, in the incoming shot's own
 *  (untouched) lens, it sits exactly where the outgoing object is on screen, at the same size. Inside the dissolve it
 *  follows the outgoing object; before it, it coasts in on a line; after it, it falls on (gravity m.g). Pure. null
 *  when the spec is not an object solve. The scene draws its seam object here (fort.ts: the matched coin). */
export const seamObject = (id: number, f: number): V3 | null => {
  const m = MATCH[id], k = idxOf(id), w = k > 0 ? windowOf(k) : null;
  if (!m || !w || !m.from || !RAW || solveOf(m) !== "object") return null;
  const raw = RAW, prev = SHOTS[k - 1].id;
  const at = (g: number): V3 | null => {
    const A = matchCam(prev, g, raw), B = raw(id, g), q = project(A, m.from!(g, A));
    if (!(q.z > 0.05)) return null;
    const size = (m.fromR ?? 0.08) / (q.z * Math.tan((A.fov * Math.PI) / 360)), tB = Math.tan((B.fov * Math.PI) / 360);
    const z = (m.toR ?? m.fromR ?? 0.08) / (size * tB), b = camBasis(B);
    return v3.add(B.pos, v3.add(v3.add(v3.mul(b.X, q.x * z * tB * ASPECT), v3.mul(b.Y, q.y * z * tB)), v3.mul(b.F, z)));
  };
  const a0 = Math.ceil(w.a0), a1 = Math.ceil(w.a1) - 1;
  if (f >= a0 && f <= a1) return at(f);
  if (f > a1) {
    const P1 = at(a1), P0 = at(a1 - 1);
    if (!P1 || !P0) return null;
    const d = f - a1, g = (m.g ?? 4.2) / (FPS * FPS);
    return v3.add(v3.add(P1, v3.mul(v3.sub(P1, P0), d)), [0, -0.5 * g * d * d, 0]);
  }
  const Q0 = at(a0), Q1 = at(a0 + 1);
  return Q0 && Q1 ? v3.add(Q0, v3.mul(v3.sub(Q1, Q0), f - a0)) : null;
};
/** The camera of shot `id` at frame f, with the match-dissolves applied (story.ts camAt = matchCam(id, f, rawCam)):
 *  the INCOMING shot's lens is solved from the outgoing one while the dissolve runs, then released; the OUTGOING shot
 *  gets the whiteout and keeps the matched object sharp. Pure. */
export const matchCam = (id: number, f: number, raw: (id: number, f: number) => Cam): Cam => {
  RAW ??= raw;
  let c = raw(id, f);
  const k = idxOf(id);
  if (k < 0) return c;
  // incoming: the dissolve into this shot
  const m = MATCH[id], w = k > 0 ? windowOf(k) : null;
  if (m && w && m.kind === "fill") {
    // THE shape match, incoming side: the lens locked on its own disc (centred, `fill` of the frame width, creeping
    // in) from before the dissolve to its end, then a log-space release onto the shot's own keys
    const rel = Math.max(1, m.release ?? FILL.release);
    if (m.to && f >= w.a0 - PRE_LOCK && f < w.a1 + rel) {
      const L = discCam(m, "to", id, f, c, raw, w.a0, w.a1 + rel), wt = f < w.a1 ? 1 : 1 - glide((f - w.a1) / rel);
      c = { ...mixLog(c, L, wt), track: L.look, trackR: m.toR ?? m.fromR ?? 0.08 };
    }
    const fl = flashOf(k, f);
    if (fl) c = { ...c, flash: Math.max(c.flash ?? 0, fl) };
  } else if (m && w) {
    const rel = Math.max(1, m.release ?? 14);
    if (f >= w.a0 - PRE_LOCK && f < w.a1 + rel) {
      const A = matchCam(SHOTS[k - 1].id, f, raw), wt = f < w.a1 ? 1 : 1 - glide((f - w.a1) / rel);
      if (m.kind === "time") {
        // same set, same framing: the incoming lens IS the outgoing one (its own lens fields kept), then its own keys
        c = mixCam(c, { ...c, pos: A.pos, look: A.look, fov: A.fov, roll: A.roll }, wt, "line");
      } else if (solveOf(m) === "object") {
        // the lens stays the incoming shot's own; only the object is placed (seamObject); keep it sharp
        const p = seamObject(id, f);
        if (p && m.sharp !== false) c = { ...c, track: p, trackR: m.toR ?? m.fromR ?? 0.08 };
      } else if (m.from && m.to) {
        const pA = m.from(f, A), rA = m.fromR ?? 0.08, rB = m.toR ?? m.fromR ?? 0.08;
        let pB = m.to(f, c), L = solveLock(A, pA, rA, c, pB, rB, m);
        // a card turns to the lens, so its pupil moves with the solved lens: refine (converges ~6x per step)
        for (let i = 0; i < 3 && L; i++) { pB = m.to(f, L); L = solveLock(A, pA, rA, c, pB, rB, m) ?? L; }
        if (L) {
          c = mixCam(c, L, wt, "line");
          if (m.sharp !== false && wt > 0) c = { ...c, track: pB, trackR: rB };
        }
      }
    }
    const fl = flashOf(k, f);
    if (fl) c = { ...c, flash: Math.max(c.flash ?? 0, fl) };
  }
  // outgoing: the dissolve out of this shot (whiteout, the matched object stays sharp)
  if (k + 1 < SHOTS.length) {
    const n = SHOTS[k + 1], mo = MATCH[n.id], wo = windowOf(k + 1);
    if (mo && wo && mo.kind === "fill") {
      // THE shape match, outgoing side: the last `approach` frames push (log-space, glide) onto the disc; locked and
      // creeping through the dissolve
      const app = Math.max(1, mo.approach ?? FILL.approach);
      if (mo.from && f >= wo.a0 - app) {
        const L = discCam(mo, "from", id, f, c, raw, wo.a0, wo.a0 - app), k2 = f >= wo.a0 ? 1 : glide((f - (wo.a0 - app)) / app);
        c = { ...mixLog(c, L, k2), track: L.look, trackR: mo.fromR ?? 0.08 };
      }
      const fl = flashOf(k + 1, f);
      if (fl) c = { ...c, flash: Math.max(c.flash ?? 0, fl) };
    } else if (mo && wo && f >= wo.a0 - PRE_LOCK && f < wo.a1 + 2) {
      const fl = flashOf(k + 1, f);
      if (fl) c = { ...c, flash: Math.max(c.flash ?? 0, fl) };
      if (mo.sharp !== false && !c.track && mo.from) c = { ...c, track: mo.from(f, c), trackR: mo.fromR ?? 0.08 };
    }
  }
  return c;
};

/** layers to draw at frame f: the base shot (opaque), plus the next shot fading in during a dissolve (the alpha curve
 *  of a match-dissolve comes from its spec) */
export const layersAt = (f: number): Layer[] => {
  for (let k = 1; k < SHOTS.length; k++) {
    const w = windowOf(k);
    if (w && f >= w.a0 && f < w.a1) {
      let u = (f - w.a0 + 1) / (w.x + 1);
      const m = MATCH[w.s.id];
      if (m && (m.curve ?? (m.kind === "time" ? "smooth" : "linear")) === "smooth") u = smooth(u);
      return [{ id: SHOTS[k - 1].id, alpha: 1 }, { id: w.s.id, alpha: u }];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the cut counter + the calm report ----------------
let reported = "";
/** the calm grammar's zoom ceiling (%/f): the reference's quickest pushes run 7-10 %/f for 15 f */
export const CALM_ZOOM_CAP = 12;
/** per shot, the frames whose camera outran the calm grammar (camkit camFlow, study_motion.py's measure): filled by
 *  countCuts(cams, camAt); { shot id: [first frame, frames, peak px/f, peak zoom %/f][] } */
export const CALM_REPORT: Record<number, [number, number, number, number][]> = {};
/** hard-cut frames of the film: shot boundaries without a dissolve, camera keys with cut: true, and (with camAt)
 *  any camera jump > CUT_PX inside a shot. console.error above CUT_BUDGET (renders log errors), console.warn for a
 *  dissolve that runs over a still frame or a cut key inside a shot, and for any stretch of a shot whose camera
 *  outruns the calm grammar (centre speed > camkit CALM.cap px/f or zoom > CALM_ZOOM_CAP %/f: CALM_REPORT). */
export const countCuts = (cams: Record<number, readonly { f: number; cut?: boolean }[]>, camAt?: (id: number, f: number) => Cam) => {
  const why = new Map<number, string>();
  for (const s of SHOTS.slice(1)) if (!XFADE[s.id]) why.set(s.a, `shot ${s.id} starts without a dissolve`);
  const notes: string[] = [];
  for (const [id, keys] of Object.entries(cams)) for (const k of keys.slice(1)) if (k.cut) {
    why.set(k.f, `shot ${id}: a camera key with cut: true`);
    notes.push(`shot ${id} has a cut: true key at frame ${k.f} (cuts belong at shot boundaries)`);
  }
  if (camAt) {
    // a jump that spans consecutive frames (a glide flipping through its look point) reads as ONE cut: its first frame
    for (const s of SHOTS) {
      let prev = camAt(s.id, s.a), run = 0, start = 0, peak = 0;
      let hot = 0, h0 = 0, hs = 0, hz = 0;
      const calm: [number, number, number, number][] = [];
      for (let f = s.a + 1; f <= s.b; f++) {
        const c = f < s.b ? camAt(s.id, f) : prev, j = f < s.b ? screenMotion(prev, c) : 0;
        if (j > CUT_PX) { if (!run) { start = f; peak = 0; } run++; peak = Math.max(peak, j); }
        else if (run) {
          if (![...why.keys()].some((g) => g >= start && g < start + run)) why.set(start, `shot ${s.id}: the camera jumps up to ${Math.round(peak)} px/f for ${run} f`);
          run = 0;
        }
        // the calm grammar: a quick move between subjects peaks under CALM.cap px/f (and the zoom under the cap)
        const q = f < s.b && j <= CUT_PX ? camFlow(prev, c) : { speed: 0, zoom: 0 };
        if (q.speed > CALM.cap || Math.abs(q.zoom) > CALM_ZOOM_CAP) { if (!hot) { h0 = f; hs = 0; hz = 0; } hot++; hs = Math.max(hs, q.speed); hz = Math.max(hz, Math.abs(q.zoom)); }
        else if (hot) { calm.push([h0, hot, Math.round(hs), +hz.toFixed(1)]); hot = 0; }
        prev = c;
      }
      if (calm.length) {
        CALM_REPORT[s.id] = calm;
        for (const [a, n, sp, zm] of calm) notes.push(`shot ${s.id} outruns the calm grammar at frames ${a}-${a + n - 1}: up to ${sp} px/f, ${zm} %/f of zoom (a quick move peaks under ${CALM.cap} px/f / ${CALM_ZOOM_CAP} %/f: give it more frames, path "log" or "arc", or a pull-back)`);
      } else delete CALM_REPORT[s.id];
    }
    for (let k = 1; k < SHOTS.length; k++) {
      const w = windowOf(k);
      if (!w) continue;
      const still = (id: number) => {
        let n = 0, tot = 0;
        for (let f = Math.ceil(w.a0); f < w.a1; f++) { tot++; if (screenMotion(camAt(id, f - 1), camAt(id, f)) < 0.5) n++; }
        return n > tot / 2;
      };
      if (still(SHOTS[k - 1].id)) notes.push(`the dissolve into shot ${w.s.id} runs over a STILL outgoing frame (move the camera through it)`);
      if (still(w.s.id)) notes.push(`the dissolve into shot ${w.s.id} runs over a STILL incoming frame (start its move before frame ${w.s.a})`);
    }
  }
  const cuts = [...why.keys()].sort((a, b) => a - b);
  const msg = `${cuts.length} hard cuts (budget ${CUT_BUDGET}): ` + cuts.map((f) => `${f} (${why.get(f)})`).join(", ");
  if (msg !== reported) {
    reported = msg;
    if (cuts.length > CUT_BUDGET) console.error("transit.ts: OVER THE CUT BUDGET: " + msg);
    for (const n of notes) console.warn("transit.ts: " + n);
  }
  return cuts;
};

// ---------------- eyes: the pupil shape match ----------------
// A character is a camera-facing card. MOTION's toon.ts eyePos / scenes/kit.ts cardEyeWorld give its eyes exactly as
// drawn this frame (expression blend, turn, nod, idle head motion, blink). pupilOf() turns the scene's own Put into the
// pupil target of the match solver and camkit eyeIn() (blinks forced open, so the target never jumps); eyeMacro() lays
// a crisp vector copy of the drawn eye over the card for the deep zoom (a card texture, max 3 px per design unit,
// turns to mush 100x up). Stage the hero with eyeOpen(put) during the push so the card and the target agree.
/** a Put with its eyes forced open (blink 0) for the frames of an eye push */
export const eyeOpen = (p: Put): Put => ({ ...p, fo: { ...(p.fo ?? {}), blink: 0 } });
/** a CamInfo for a lens at `lens` looking at `at` (cards turn to cam.pos; the light reads cam.right) */
const camInfo = (lens: V3, at: V3): CamInfo => {
  const fw = v3.norm(v3.sub(at, lens)), rt = v3.norm(v3.cross(fw, [0, 1, 0]));
  return { pos: new THREE.Vector3(...lens), right: new THREE.Vector3(...rt) };
};
/** a character's pupil for the eye match: (f, lens) => world point + radius (m), from the SAME Put the stage acts at
 *  story time t (put(t)), so idle head motion is followed; blinks are forced open. side = screen side of the eye. */
export const pupilOf = (put: Put | ((t: number) => Put), side: -1 | 1 = 1) => (f: number, lens: V3) => {
  const t = f / FPS, P = eyeOpen(typeof put === "function" ? put(t) : put);
  const ci = camInfo(lens, [P.p[0], P.p[1] + 1.6, P.p[2]]), e = cardEyeWorld(ci, act(newStage(), ci, t, P), side);
  return { p: e.p, r: e.r };
};
/** the match-solver form of a pupil (MatchSpec.from / to) */
export const pupilObj = (pupil: (f: number, lens: V3) => { p: V3 }): MatchObj => (f, cam) => pupil(f, cam.pos).p;
/** EYE MACRO overlay for the Place the stage just drew (act() returns it): a crisp vector copy of that eye (pupil, and
 *  the white's ink ring centred on the eye centre) laid 6 mm in front of the card. Skipped while the eye is shut
 *  (open < 0.5), so a blink is never painted over; `opacity` fades it (quantised to tenths: one texture per step). */
export const eyeMacro = (out: Stage, cam: CamInfo, pl: Place, side: -1 | 1 = 1, opacity = 1) => {
  if (opacity <= 0.02 || !pl.o || !pl.fo) return;
  const e = toon.eyePos(pl.o, { ...pl.fo, light: light2D(cam, false), seed: pl.seed ?? 1 }), w = cardEyeWorld(cam, pl, side);
  if (e.open < 0.5) return;
  const left = pl.mirror ? side > 0 : side < 0, c = left ? e.cL : e.cR, q = left ? e.L : e.R, ringW = 0.24 * e.ring;
  const R = e.ring ? e.ring + ringW : Math.max(e.rx, e.ry) * 1.3, span = 2.3 * R + 2 * Math.hypot(q[0] - c[0], q[1] - c[1]);
  const cw = 1024, k = cw / span, a = quant(Math.min(1, opacity), 10), x0 = c[0] - span / 2, y0 = c[1] - span / 2;
  const key = `eyeMacro|${quant(q[0] - c[0], 4)}|${quant(q[1] - c[1], 4)}|${quant(e.rx, 4)}|${quant(e.ry, 4)}|${quant(e.ring, 4)}|${quant(span, 2)}|${a}`;
  const draw = (p: toon.Pen) => {
    const g = p.g, X = (x: number) => (x - x0) * k, Y = (y: number) => (y - y0) * k;
    g.globalAlpha = a; g.fillStyle = toon.INK; g.strokeStyle = toon.INK;
    if (e.ring) { g.lineWidth = ringW * k; g.beginPath(); g.arc(X(c[0]), Y(c[1]), e.ring * k, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.ellipse(X(q[0]), Y(q[1]), e.rx * k, e.ry * k, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  };
  // cardEyeWorld puts its points 3 cm in front of the card (cardPoint); sit the overlay 6 mm in front instead
  const yaw = pl.yaw ?? Math.atan2(cam.pos.x - pl.x, cam.pos.z - pl.z), back = 0.03 - 0.006;
  const at: V3 = [w.c[0] - Math.sin(yaw) * back, w.c[1], w.c[2] - Math.cos(yaw) * back], wm = span * SU * (pl.scale ?? 1);
  out.fx.push({ key, cw, ch: cw, draw, x: at[0], y: at[1], z: at[2], w: wm, h: wm, mode: "soft", yawOnly: true, rot: pl.roll ?? 0 });
};

// ---------------- foreground wipes ----------------
/** a near-lens framing object: a kit model (kitClone: Kenney name or a cartoon plant "tree_oak", "plant_bush", ...,
 *  height h m) or any builder (make), standing at pos or moving along path(f), shown on frames [a, b) of the shot
 *  `shot` (default: whatever shot overlaps a..b). Inked like the world (hero props near the lens keep their ink). */
export type Fg = {
  a: number; b: number; shot?: number;
  kit?: string; h?: number; make?: (kit: Kit) => THREE.Object3D;
  pos?: V3; path?: (f: number) => V3;
  /** uniform scale, yaw (rad, or per frame), roll (rad) */
  s?: number; yaw?: number | ((f: number) => number); roll?: number | ((f: number) => number);
};
/** the film's foreground objects (story.ts re-exports it; world.ts builds them with Foregrounds) */
export const FOREGROUND: Fg[] = [];
/** register a foreground object (call from the scene module at load time) */
export const foreground = (fg: Fg) => { FOREGROUND.push(fg); return fg; };

/** world.ts side: builds each FOREGROUND object lazily in its canvas and poses it every frame */
export class Foregrounds {
  readonly root = new THREE.Group();
  private items: { fg: Fg; o: THREE.Object3D | null; tried: boolean }[];
  constructor(list: readonly Fg[] = FOREGROUND) { this.items = list.map((fg) => ({ fg, o: null, tried: false })); }
  update(kit: Kit, shot: { id: number; a: number; b: number } | null, f: number) {
    for (const it of this.items) {
      const g = it.fg;
      const on = !!shot && f >= g.a && f < g.b && (g.shot !== undefined ? g.shot === shot.id : g.a < shot.b && g.b > shot.a);
      if (on && !it.o && !it.tried) {
        it.tried = true;
        it.o = g.make ? g.make(kit) : g.kit ? kitClone(kit, g.kit, g.h ?? 2) : null;
        if (it.o) { it.o.matrixAutoUpdate = true; this.root.add(it.o); }
      }
      if (!it.o) continue;
      it.o.visible = on;
      if (!on) continue;
      it.o.position.set(...(g.path ? g.path(f) : g.pos ?? [0, 0, 0]));
      it.o.rotation.set(0, typeof g.yaw === "function" ? g.yaw(f) : g.yaw ?? 0, typeof g.roll === "function" ? g.roll(f) : g.roll ?? 0);
      it.o.scale.setScalar(g.s ?? 1);
    }
  }
}

export type WipeOpts = {
  /** distance in front of the lens (m; 0.5-1 covers the frame with a ~0.5 m object) */
  dist?: number;
  /** sweep speed: frame widths per frame at that distance (0.12 = crosses the frame in ~8 f) */
  speed?: number;
  /** +1 = left to right on screen, -1 = right to left */
  dir?: 1 | -1;
  /** height of the path below (+) / above (-) the view axis (m) */
  drop?: number;
};
/** a WIPE carried in the camera's frame: whatever the camera does, the object crosses the lens at frame `mid`
 *  (covering the frame centre), so a reframe behind it is hidden. cam = the shot's camera (e.g. f => runKeys(KEYS, f)). */
export const wipeLens = (cam: (f: number) => Cam, mid: number, o: WipeOpts = {}) => (f: number): V3 => {
  const c = cam(f), b = camBasis(c), d = o.dist ?? 0.75;
  const halfW = d * Math.tan((c.fov * Math.PI) / 360) * ASPECT;
  const x = (o.dir ?? -1) * (f - mid) * (o.speed ?? 0.12) * 2 * halfW;
  return v3.add(v3.add(c.pos, v3.mul(b.F, d)), v3.add(v3.mul(b.X, x), v3.mul(b.Y, -(o.drop ?? 0))));
};
/** a world-straight crossing (a walker who ignores the camera): through the point `dist` m in front of the lens at
 *  frame mid, along the lens's horizontal right axis at that frame, speed in m/f */
export const wipeLine = (cam: (f: number) => Cam, mid: number, o: { dist?: number; speed?: number; dir?: 1 | -1; y?: number } = {}) => {
  const c = cam(mid), b = camBasis(c), d = o.dist ?? 0.9;
  const h = v3.norm([b.X[0], 0, b.X[2]]), p0 = v3.add(c.pos, v3.mul(v3.norm([b.F[0], 0, b.F[2]]), d));
  return (f: number): V3 => {
    const p = v3.add(p0, v3.mul(h, (o.dir ?? -1) * (f - mid) * (o.speed ?? 0.05)));
    return [p[0], o.y ?? 0, p[2]];
  };
};
/** yaw that keeps an object at path(f) facing the lens (cam(f)) */
export const faceLens = (cam: (f: number) => Cam, path: (f: number) => V3) => (f: number) => {
  const c = cam(f), p = path(f);
  return Math.atan2(c.pos[0] - p[0], c.pos[2] - p[2]);
};

// ---------------- THE shape match: the iron tube end on the chart -> the pressure-cooker lid (into shot 12) ----------
/** the shot the film's ONE shape match dissolves into (shots.ts XKIND "shape": 12), and the one before it */
const SHAPE_ID = Number(Object.keys(XKIND).find((k) => XKIND[Number(k)] === "shape") ?? NaN);
const SHAPE_K = idxOf(SHAPE_ID);
/** a set's matched VIEW as a lens direction (look -> lens), or undefined while the set has no such view */
const viewAxis = (set: "chart" | "kitchen", name: string): V3 | undefined => {
  const v = SET_MODULES[set].VIEWS[name];
  return v ? v3.norm(v3.sub(v.pos, v.look)) : undefined;
};
/** THE SHAPE MATCH (BRIEF §2): chart POINTS.tubeEnd (the iron case's round top end, radius 6 cm, facing up) ->
 *  kitchen POINTS.cookerLid (the lid, radius 12 cm, facing up). The locked lenses look along the set owner's matched
 *  views (chart VIEWS.tube_end, kitchen VIEWS.lid: both from 35 deg above) when the sets have them, else from 35 deg
 *  above toward each shot's own lens. Points and views are read every frame, so the set owner can move them; a scene
 *  may re-register it with other numbers (matchInto(12, { ...SHAPE_MATCH, approach: 30 })). */
export const SHAPE_MATCH: MatchSpec = {
  kind: "fill",
  from: () => SET_POINTS.chart.tubeEnd ?? SET_POINTS.chart.chart ?? [0, 1.6, -3.7], fromR: 0.06, fromN: [0, 1, 0], fromAxis: () => viewAxis("chart", "tube_end"),
  to: () => SET_POINTS.kitchen.cookerLid ?? SET_POINTS.kitchen.cooker ?? [0, 1.2, 0], toR: 0.12, toN: [0, 1, 0], toAxis: () => viewAxis("kitchen", "lid"),
  approach: FILL.approach, release: FILL.release, fill: FILL.fill, creep: FILL.creep, tilt: FILL.tilt,
};
if (SHAPE_K > 0 && SHOTS[SHAPE_K - 1].set === "chart" && SHOTS[SHAPE_K].set === "kitchen") matchInto(SHAPE_ID, SHAPE_MATCH);
else if (Number.isFinite(SHAPE_ID)) console.warn(`transit.ts: XKIND marks shot ${SHAPE_ID} as the shape match, but it is not chart -> kitchen: no shape match registered`);

/** placeholder props at the two points while the chart and the kitchen are BOTH still the school stand-in (the same
 *  build: sets/standin.ts): SETS-WORLD's design in miniature (an upright iron case with a domed top, a whistle
 *  cooker). They vanish by themselves when SETS-WORLD lands the real sets (their round ends sit at POINTS.tubeEnd /
 *  cookerLid, radii 6 / 12 cm). */
export const shapeStubsOn = () => SET_MODULES.chart.build === SET_MODULES.kitchen.build;
/** a group whose +y axis points along n (Foregrounds poses the outer group: it sets rotation every frame) */
const alongAxis = (inner: THREE.Object3D, n: V3) => {
  const outer = new THREE.Group(), q = new THREE.Group();
  q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
  q.add(inner); outer.add(q);
  return outer;
};
/** a stand-in Mysore iron rocket case standing upright, its round top end (rim radius r) at the origin: the hammered
 *  case below, a rim lip, the low domed cap (SETS-WORLD's chart: radius 0.056 + lip, 0.42 m tall) */
const tubeStub = (r: number) => {
  const g = new THREE.Group(), L = 0.42, rc = r * 0.93;
  const iron = lam("shapeStubIron", () => ({ color: "#4a443f" }), { metal: 1, rough: 0.55 });
  const cap = lam("shapeStubCap", () => ({ color: "#5c544c" }), { metal: 1, rough: 0.42 });
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(rc, rc, L, 48), iron); caseM.position.y = -0.03 - L / 2;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.97, r * 0.06, 8, 48), cap); lip.rotation.x = Math.PI / 2; lip.position.y = -0.03;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), cap); dome.scale.y = 0.5; dome.position.y = -0.03;
  g.add(caseM, lip, dome);
  return g;
};
/** a stand-in whistle pressure cooker whose lid (radius r) is centred at the origin, facing +y: the aluminium lid and
 *  pot, the rim, the black whistle weight and the bakelite handle */
const cookerStub = (r: number) => {
  const g = new THREE.Group();
  const alu = lam("shapeStubAlu", () => ({ color: "#c3c8ce", side: THREE.DoubleSide }), { metal: 1, rough: 0.32 });
  const black = lam("shapeStubBakelite", () => ({ color: "#1a1a1d" }), { rough: 0.45, spec: 0.05 });
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 72), alu);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 10, 72), alu); rim.rotation.x = Math.PI / 2;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r, 0.2, 72, 1, true), alu); pot.position.y = -0.11;
  const base = new THREE.Mesh(new THREE.CircleGeometry(r, 72), alu); base.rotation.x = Math.PI / 2; base.position.y = -0.21;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.07, 0.03, 16), alu); stem.position.y = 0.025;
  const weight = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.2, 0.05, 32), black); weight.position.y = 0.062;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, 0.026, 0.05), black); handle.position.set(r * 1.65, 0.0, 0);
  g.add(lid, rim, pot, base, stem, weight, handle);
  return g;
};
if (SHAPE_K > 0 && MATCH[SHAPE_ID]) {
  const sIn = SHOTS[SHAPE_K], sOut = SHOTS[SHAPE_K - 1], m = MATCH[SHAPE_ID];
  const nOf = (n: MatchSpec["fromN"]): V3 => (n === undefined ? [0, 0, 1] : typeof n === "function" ? n(0) : n);
  // the tube mouth on the chart in every chart shot round the match (11 and 13), the cooker in the kitchen shot
  for (const s of SHOTS.filter((x) => x.set === "chart")) {
    foreground({ shot: s.id, a: s.a - 12, b: s.b + 12, make: () => (shapeStubsOn() ? alongAxis(tubeStub(m.fromR ?? 0.06), nOf(m.fromN)) : new THREE.Group()),
      path: () => (m.from ? m.from(0, { pos: [0, 0, 0], look: [0, 0, -1], fov: 40, roll: 0 }) : [0, 0, 0]) });
  }
  foreground({ shot: sIn.id, a: sIn.a - 12, b: sIn.b + 12, make: () => (shapeStubsOn() ? alongAxis(cookerStub(m.toR ?? 0.12), nOf(m.toN)) : new THREE.Group()),
    path: () => (m.to ? m.to(0, { pos: [0, 0, 0], look: [0, 0, -1], fov: 40, roll: 0 }) : [0, 0, 0]) });
  void sOut;
}
