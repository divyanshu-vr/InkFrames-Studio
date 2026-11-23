// Camera grammar shared by the scene modules (owned by CAMERA; scenes/*.ts own their camera keys, DOF and kicks and
// story.ts assembles them). Frames are absolute film frames; anchor them to words (timing.ts fr(at())).
//
// THE CALM GRAMMAR IS THE DEFAULT (the user's verdict on Tughlaq, 2026-11-08: the camera was "a bit too much"; match
// the storm-oil reference, study/ref_Mz72/NOTES.md, BRIEF §2). Measured on the reference (scripts/study_motion.py,
// px/f at 1080 wide): the camera moves 66 % of the time, median 1.2 px/f when it moves, p90 6, zoom median 0.18 %/f;
// long near-holds creep at 0.02-0.1 %/f while the characters act, slow pushes run 0.15-0.5 %/f, and a QUICK ARC or
// PULL-BACK of 14-30 f (peak 20-40 px/f, no blur) moves between subjects. Roll only from the sea swell (scenes/shotkit
// ride) or real drama. Every default here follows that: CALM holds the rates, glide is the default ease, crane()
// eases in and out, the motion blur is OFF unless a camera asks for it (Cam.blur), and the "log" path keeps big
// changes of scale even (no snap at the end of a push). scenes/shotkit.ts wraps it for the scene agents.
// DRAMA (off by default; each use logs a one-time warning, keep them for real drama the plan asks for): whip /
// whipKey (+ blur), snapZoom / snapIn, orbit, dutch / rollAt rolls. Kicks (story.ts) stay small (gain <= 0.6).
//
// A camera is a PURE function of the frame (Remotion renders out of order): every helper here returns
// `(f) => Shot`, and follows / springs are FIR filters of a path's past, never state.
//
//  keys     Key { f, dur, ease, path: "line" | "arc" | "turn" | "log", fly, blur }  -> runKeys(keys, f) (story.ts camAt)
//  eases    glide (symmetric, default), burst(peak) (ease-out burst), lin, whipEase(ramp), snapEase (frames, overshoot)
//  holds    pushK / pk (creeping push + punches, starts moving BEFORE f0), vp / vpv, dolly, zoom; CALM rates
//  moves    follow (+ lagged), crane (+ riseView), mixLog (log-space push / pull-back), between
//  drama    whip / whipKey, snapZoom (+ Diwali snapIn), orbit, dutch / rollAt, eyeIn / eyeLens (pupil shape match)
//  lens     rack (focus pull for Dof.focus), Cam.track (motion blur keeps it sharp), Cam.flash, Cam.blur, Cam.cull
//  maths    camBasis / project / screenMotion / camFlow (exactly how world.ts poses the THREE camera)
import type { SetName, View, V3 } from "./sets/types";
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
 *  ease: blend curve (default glide); path: "line" (default, straight), "arc" (swings around the look point on a
 *  sphere: no chord through the subject), "turn" (the view DIRECTION slerps: pans, tilts, whips), "log" (mixLog: the
 *  lens distance blends geometrically and the subject stays put on screen: pushes into / pull-backs from a small
 *  subject); fly: the frames this key takes part in never cull blockers (fly-throughs); blur: motion-blur gain while
 *  this key's move runs (default none: the calm grammar never smears; whipKey sets 1); sun: camera-relative sun
 *  override for a cut segment. */
export type Key = {
  f: number; dur?: number; cut?: boolean; s: ShotFn; sun?: { az?: number; el?: number };
  ease?: Ease; path?: "line" | "arc" | "turn" | "log"; fly?: boolean; blur?: number;
};
/** lens: cInf = blur-disc radius (px at 1080 wide) at infinity (CU 14-16, MS 10-12, wides 0); focus defaults to the look
 *  point (rack() makes a focus pull) */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
/** impact kick: [story seconds, gain] */
export type Kick = [number, number];

/** output aspect (width / height): the film is 1080 x 1920 */
export const ASPECT = 9 / 16;
const DEG = Math.PI / 180;
const warned = new Set<string>();
const warnOnce = (m: string) => { if (!warned.has(m)) { warned.add(m); console.warn("camkit.ts: " + m); } };
/** a DRAMA move was built (whip, snap zoom, orbit, dutch roll): off in the calm grammar unless the plan asks for it */
const drama = (what: string) => warnOnce(`${what} is a DRAMA move (the calm grammar has none by default, BRIEF §2): keep it only where the plan asks for drama`);

/** THE CALM GRAMMAR's numbers (the storm-oil reference, study/ref_Mz72; px/f at 1080 wide, as study_motion.py
 *  measures them): push rates per frame AS SEEN (0.0018 = the whole frame grows 0.18 %/f: scenes/shotkit push mixes a
 *  dolly with a lens zoom to get there; a pure dolly here, vp / vpv / pushK, reads ~0.55 x its rate because the
 *  background grows slower than the subject), the quick move between subjects (frames, and the peak picture speed a
 *  move should stay under, camFlow at SEEN_DEPTH). */
export const CALM = {
  /** near-hold creep while characters act (0.04 %/f: the reference's holds creep at 0.02-0.06 %/f, under
   *  study_motion.py's 0.05 %/f "zooming" line; reads as a hold, never a freeze) */
  hold: 0.0004,
  /** the reference's median push (slow push / the default) */
  zoom: 0.0018,
  /** a purposeful push (a punch word, a reveal settling) */
  push: 0.0035,
  /** a quick arc / pull-back between subjects: 14-30 f, default 22 */
  moveMin: 14, moveMax: 30, move: 22,
  /** a move's picture speed should stay under this (px/f at 1080 wide; the reference's quick moves peak 20-42) */
  cap: 40,
};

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
/** EASE-OUT BURST (STYLE_BIBLE: peak speed early, long decay): a beta-shaped speed profile u(1-u)^b whose peak sits at
 *  `peak` of the move (0.5 = smoothstep, 0.2 = peak at 1/5 then a 4x longer release, 0.12 = a punchy hit). Zero speed
 *  at both ends, so it chains with holds. Peak speed = (b+1)(b+2) peak (1-peak)^b x distance / dur (b = 1/peak - 1). */
export const burst = (peak = 0.2): Ease => {
  const b = 1 / Math.max(0.06, Math.min(0.5, peak)) - 1;
  return (u) => { const x = 1 - clamp01(u); return 1 - (b + 2) * x ** (b + 1) + (b + 1) * x ** (b + 2); };
};
/** WHIP: trapezoid speed with smooth ramps (`ramp` of the move each side): the reference whips reach full speed in 2-3 f,
 *  hold it, and stop in 2-3 f. Peak speed = distance / (dur (1 - ramp)). */
export const whipEase = (ramp = 0.25): Ease => {
  const r = Math.max(0.02, Math.min(0.5, ramp)), A = 1 - r;
  const I = (x: number) => x * x * x - (x * x * x * x) / 2; // integral of smoothstep 0..x
  const P = (u: number) => (u <= r ? (r * I(u / r)) / A : (r / 2 + (u - r)) / A);
  return (u) => { const x = clamp01(u); return x <= 0.5 ? P(x) : 1 - P(1 - x); };
};
/** SNAP with overshoot, in FRAMES since the snap starts (x): reaches 1 + over at frame n (fast start, ease-out power p),
 *  then settles back to 1 over `settle` frames (smootherstep). C1-continuous, 0 before x = 0. */
export const snapEase = (x: number, n = 5, over = 0.12, settle = 8, p = 2.2) => {
  if (x <= 0) return 0;
  if (x < n) return (1 + over) * (1 - (1 - x / n) ** p);
  return 1 + over * (1 - glide((x - n) / Math.max(1, settle)));
};

// ---------------- holds: push-ins ----------------
/** frames of pre-roll: a push that starts at f0 is already moving before it (speed decays exponentially backwards with
 *  this time constant), so a shot that dissolves in is never a still frame (ROLES: "no pushK hold at f0") */
export const PREROLL = 12;
/** a push never brings the lens closer than this fraction of the way to the look point (guard against punch stacks) */
const K_MIN = 0.04;
/** integral 0..y of a trapezoid window of length n with soft edges e (the punch envelope) */
const winArea = (y: number, n: number, e: number) => {
  const x = Math.max(0, Math.min(y, n));
  if (x <= e) return (x * x) / (2 * e);
  if (x <= n - e) return e / 2 + (x - e);
  return n - e - ((n - x) * (n - x)) / (2 * e);
};
/** log push since f0 (s, the subject grows e^s) with the pre-roll (C1 at f0) */
const pushLog = (f: number, f0: number, rate: number, pre: number) => {
  const x = f - f0;
  if (x >= 0) return rate * x;
  return pre > 0 ? -rate * pre * (1 - Math.exp(x / pre)) : 0;
};
const guardRate = (r: number, what: string) => {
  if (Math.abs(r) > 0.05) { warnOnce(`${what} ${r}/f is a ${(r * 100).toFixed(1)} %/f push (a percentage typed as a rate?): clamped to 0.05`); return Math.sign(r) * 0.05; }
  return r;
};
/** push-in factor since f0: the subject grows ~rate per frame (0.0015-0.0035 on holds, < 0 pulls back); `punch` (rate
 *  per frame) runs for n frames from f0 with soft edges, ON TOP of the running push. Already moving before f0 (`pre`
 *  frames of exponential pre-roll; pass pre = 0 for the old hold). PUNCH GUARD: the old `punch > rate` test made a
 *  pull-back (rate < 0, punch 0) stand still for its first 35 f and ignored pull-back punches; now any punch !== 0
 *  counts, rates above 5 %/f are clamped, short punches keep their full height, and the lens never passes the look
 *  point. */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35, pre = PREROLL) => {
  const r = guardRate(rate, "pushK rate");
  let s = pushLog(f, f0, r, pre);
  if (punch && f > f0) {
    const p = guardRate(punch, "pushK punch"), nn = Math.max(1, n), e = Math.min(8, nn / 2);
    s += (p - r) * winArea(f - f0, nn, e);
  }
  return Math.max(K_MIN, Math.exp(-s));
};
/** the Diwali push (hub.ts pk): rate from f0 plus punches [start frame, rate, frames] that add without resetting it */
export const pk = (f: number, f0: number, rate: number, punches: readonly [number, number, number][] = [], pre = PREROLL) => {
  let s = pushLog(f, f0, guardRate(rate, "pk rate"), pre);
  for (const [a, pr, n] of punches) if (f > a) { const nn = Math.max(1, n); s += (guardRate(pr, "pk punch") - rate) * winArea(f - a, nn, Math.min(8, nn / 2)); }
  return Math.max(K_MIN, Math.exp(-s));
};
/** dolly push: camera slides toward the look point by factor k */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const V = (set: SetName, name: string) => {
  const v = SET_VIEWS[set][name] ?? SET_VIEWS[set].default;
  if (!v) throw new Error(`camkit: set ${set} has no view ${name}`);
  return v;
};
/** a set's VIEW by name (falls back to its default) */
export const viewOf = (set: SetName, name: string): View => V(set, name);
/** a set owner's VIEW, pushed in from frame f0 (rate < 0 pulls back; default CALM.zoom = 0.18 %/f) */
export const vp = (set: SetName, name: string, f0: number, rate = CALM.zoom, punch = 0, n = 35, over: Partial<Cam> = {}) => (f: number): Shot => {
  const v: View = V(set, name);
  return dolly(v.pos, v.look, pushK(f, f0, rate, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0, ...over });
};
/** an inline framing (when a set view needs a different lens), pushed in from f0 (default CALM.zoom) */
export const vpv = (v: View, f0: number, rate = CALM.zoom, punch = 0, n = 35, over: Partial<Cam> = {}) => (f: number): Shot =>
  dolly(v.pos, v.look, pushK(f, f0, rate, punch, n), { fov: v.fov ?? 40, roll: v.roll ?? 0, ...over });
/** a VIEW with a continuous push from f0, Diwali-style punches [start, rate, frames] and a roll curve (hub.ts pv) */
export const pv = (v: View, f0: number, rate: number, punches: readonly [number, number, number][] = [], roll: (f: number) => number = () => v.roll ?? 0) => (f: number): Shot =>
  dolly(v.pos, v.look, pk(f, f0, rate, punches), { fov: v.fov ?? 40, roll: roll(f) });
/** a fixed roll on top of a framing (the calm grammar: only for real drama, or the swell: scenes/shotkit ride) */
export const rolled = (s: ShotFn, roll: number) => (f: number): Shot => ({ ...s(f), roll });
/** smootherstep (or `ease`) between two framings over [f0, f0 + dur] inside ONE key (for moves that must not reset the push) */
export const between = (a: ShotFn, b: ShotFn, f0: number, dur: number, ease: Ease = glide, path: Key["path"] = "line") => (f: number): Shot =>
  mixCam(full(a(f)), full(b(f)), ease((f - f0) / Math.max(1, dur)), path);

// ---------------- rolls (DRAMA: the calm grammar rolls only with the swell) ----------------
/** a roll of r rad that glides in from frame a over `dur` frames (and back out from frame b over dur2) (hub.ts) */
export const rollAt = (f: number, r: number, a: number, dur = 20, b = Infinity, dur2 = 20) =>
  r * glide((f - a) / Math.max(1, dur)) * (1 - glide((f - b) / Math.max(1, dur2)));
/** DRAMA: dutch tilt on top of a framing: `deg` glides in from a (and out from b). Reference rolls: 3.6-8 deg over >= 18 f. */
export const dutch = (s: ShotFn, deg: number, a: number, dur = 20, b = Infinity, dur2 = 20) => {
  drama("dutch()");
  return (f: number): Shot => {
    const x = s(f);
    return { ...x, roll: (x.roll ?? 0) + rollAt(f, deg * DEG, a, dur, b, dur2) };
  };
};

// ---------------- snap zoom (DRAMA: BRIEF §2 "no snap zooms") ----------------
/** DRAMA: the Diwali snap (hub.ts snapIn): starts `wide` x further out, dollies in at a constant `rate`/f for n frames
 *  (the record scratch), then creeps at `creep`/f; fixed roll; the motion blur runs on the n snap frames */
export const snapIn = (v: View, f0: number, wide: number, rate: number, n: number, creep: number, roll: number) => {
  drama("snapIn()");
  return (f: number): Shot => {
    const x = Math.max(0, f - f0);
    return { ...dolly(v.pos, v.look, wide * Math.exp(-rate * Math.min(x, n) - creep * Math.max(0, x - n)), { fov: v.fov ?? 40, roll }), ...(f >= f0 && x < n ? { blur: 1 } : {}) };
  };
};
export type SnapOpts = {
  /** final zoom: tan(fov/2) x k (0.62 = 1.6x tighter). With dolly: true the lens moves instead (factor k of the distance) */
  k?: number; dolly?: boolean;
  /** frames to the peak (4-6), overshoot past the target (0.1-0.15), settle frames back */
  n?: number; over?: number; settle?: number;
  /** roll (rad) that snaps in with the zoom (0.087 = 5 deg) and its own overshoot */
  roll?: number;
};
/** DRAMA: SNAP-ZOOM PUNCH-IN on top of any framing: tighter by k in n frames with an overshoot, settled `settle` frames
 *  later, plus a dutch roll on the same curve. The calm grammar has none ("Wait, what?" is a quick move + a near-hold:
 *  scenes/shotkit move); the motion blur runs on its snap frames. */
export const snapZoom = (s: ShotFn, f0: number, o: SnapOpts = {}) => {
  drama("snapZoom()");
  return (f: number): Shot => {
    const x = full(s(f)), e = snapEase(f - f0, o.n ?? 5, o.over ?? 0.12, o.settle ?? 9);
    const k = 1 - (1 - (o.k ?? 0.62)) * e, roll = x.roll + (o.roll ?? 0) * e;
    const blur = f >= f0 && f < f0 + (o.n ?? 5) + 2 ? { blur: 1 } : {};
    if (o.dolly) return { ...x, ...dolly(x.pos, x.look, Math.max(K_MIN, k)), roll, ...blur };
    const t = Math.tan((x.fov * Math.PI) / 360) * Math.max(0.05, k);
    return { ...x, fov: (360 / Math.PI) * Math.atan(t), roll, ...blur };
  };
};

// ---------------- orbit (DRAMA: a continuous orbit is not the calm grammar; a quick arc between subjects is a key
// with path "arc", scenes/shotkit move) ----------------
type Num = number | [number, number];
export type OrbitOpts = {
  /** what the lens circles (world point, may move) */
  pivot: V3 | ((f: number) => V3);
  /** distance (m), azimuth (deg: 0 = lens on the pivot's +z side, 90 = on its +x side), elevation (deg above the pivot);
   *  a pair [from, to] eases over [f0, f0 + dur] */
  r: Num; az: Num; el: Num;
  f0: number; dur: number; ease?: Ease;
  /** constant extra drift in deg/f (keeps an orbit alive before f0 and after f0 + dur) */
  spin?: number;
  fov?: Num; roll?: Num;
  /** look point = pivot + lookOff (frame the face above the pivot, lead space, ...) */
  lookOff?: V3;
};
const num = (v: Num, k: number) => (typeof v === "number" ? v : v[0] + (v[1] - v[0]) * k);
/** DRAMA: ORBIT / ARC: the lens moves on a sphere around the pivot (not a chord), radius, azimuth and elevation eased */
export const orbit = (o: OrbitOpts) => {
  drama("orbit()");
  return (f: number): Shot => {
    const k = (o.ease ?? glide)((f - o.f0) / Math.max(1, o.dur));
    const pv0 = typeof o.pivot === "function" ? o.pivot(f) : o.pivot;
    const az = (num(o.az, k) + (o.spin ?? 0) * (f - o.f0)) * DEG, el = num(o.el, k) * DEG, r = num(o.r, k);
    const pos: V3 = [pv0[0] + r * Math.cos(el) * Math.sin(az), pv0[1] + r * Math.sin(el), pv0[2] + r * Math.cos(el) * Math.cos(az)];
    return { pos, look: add(pv0, o.lookOff ?? [0, 0, 0]), fov: num(o.fov ?? 40, k), roll: num(o.roll ?? 0, k) * DEG };
  };
};
/** the orbit coordinates of a framing around a pivot (default: its look point): start an orbit exactly where a view is */
export const orbitOf = (v: { pos: V3; look: V3 }, pivot: V3 = v.look) => {
  const d = sub(v.pos, pivot), r = len(d);
  return { r, az: Math.atan2(d[0], d[2]) / DEG, el: Math.asin(Math.max(-1, Math.min(1, d[1] / (r || 1)))) / DEG };
};

// ---------------- follow with lag (a spring, as a pure FIR filter) ----------------
const kernels = new Map<string, Float64Array>();
/** impulse response of a 2nd-order low-pass whose mean delay is `lag` frames: zeta = 1 critically damped (no overshoot),
 *  zeta < 1 springy (the camera overshoots a stop and settles) */
const kernel = (lag: number, zeta: number) => {
  const key = `${lag.toFixed(3)}|${zeta.toFixed(3)}`;
  let w = kernels.get(key);
  if (w) return w;
  const z = Math.max(0.2, Math.min(1, zeta)), om = (2 * z) / lag, n = Math.ceil(7 / (z * om)) + 1;
  w = new Float64Array(n + 1);
  let s = 0;
  for (let t = 0; t <= n; t++) {
    const v = z >= 0.999 ? t * Math.exp(-om * t) : Math.exp(-z * om * t) * Math.sin(om * Math.sqrt(1 - z * z) * t);
    w[t] = v; s += v;
  }
  for (let t = 0; t <= n; t++) w[t] /= s;
  kernels.set(key, w);
  return w;
};
/** a path seen through a spring: the weighted past of p (pure; lag in frames = mean delay; < 0.5 = no lag) */
export const lagged = (p: (f: number) => V3, lag: number, zeta = 1) => (f: number): V3 => {
  if (lag < 0.5) return p(f);
  const w = kernel(lag, zeta), out: V3 = [0, 0, 0];
  for (let t = 0; t < w.length; t++) {
    if (!w[t]) continue;
    const q = p(f - t);
    out[0] += q[0] * w[t]; out[1] += q[1] * w[t]; out[2] += q[2] * w[t];
  }
  return out;
};
export type FollowOpts = {
  /** lens = lagged target + offset (world m; may change over time). Or a fixed / moving lens position (a pivoting
   *  operator: only the aim follows). */
  offset?: V3 | ((f: number) => V3); pos?: V3 | ((f: number) => V3);
  /** spring lag of the lens position and of the aim (frames, mean delay; 6-10 / 2-3 feel like a real operator) */
  lag?: number; lookLag?: number; zeta?: number;
  /** aim point = lagged target + lookOff */
  lookOff?: V3;
  fov?: number | ((f: number) => number); roll?: number | ((f: number) => number);
  /** the target's radius (m): the motion blur keeps a disc of this size sharp around it */
  r?: number;
};
/** FOLLOW-WITH-LAG of a moving target (a flying coin): the lens trails it on a spring, the aim trails it a little, so
 *  the subject drifts ahead in the frame like a real operator's catch-up; when the target stops, the camera settles. */
export const follow = (target: (f: number) => V3, o: FollowOpts = {}) => {
  const P = lagged(target, o.lag ?? 8, o.zeta ?? 1), A = lagged(target, o.lookLag ?? 2.5, o.zeta ?? 1);
  return (f: number): Shot => {
    const off = typeof o.offset === "function" ? o.offset(f) : o.offset ?? [0, 0.4, 3.5];
    const pos = o.pos ? (typeof o.pos === "function" ? o.pos(f) : o.pos) : add(P(f), off);
    const look = add(A(f), o.lookOff ?? [0, 0, 0]);
    const fov = typeof o.fov === "function" ? o.fov(f) : o.fov ?? 40, roll = typeof o.roll === "function" ? o.roll(f) : o.roll ?? 0;
    return { pos, look, fov, roll, track: target(f), trackR: o.r ?? 0.08 };
  };
};

// ---------------- crane ----------------
export type CraneOpts = {
  /** blend curve (default glide: the calm crane eases in and out; burst(0.28) was Tughlaq's fast-then-slow crane-up) */
  ease?: Ease;
  /** extra height at mid-move (m): the lens swings up on a jib arc instead of a straight line */
  lift?: number;
  /** dutch roll (deg) that glides in with the move */
  roll?: number;
  /** keep the look on the path's own curve (the look point glides on the same ease) */
  lookEase?: Ease;
};
/** CRANE / RISE WITH TILT from framing a to framing b over [f0, f0 + dur]: the lens rises on an arc while the look point
 *  glides (the tilt follows from the two framings; riseView() derives b from a). */
export const crane = (a: View | ShotFn, b: View | ShotFn, f0: number, dur: number, o: CraneOpts = {}) => (f: number): Shot => {
  const A = full(typeof a === "function" ? a(f) : { ...a }), B = full(typeof b === "function" ? b(f) : { ...b });
  const u = (f - f0) / Math.max(1, dur), k = (o.ease ?? glide)(u), kl = (o.lookEase ?? o.ease ?? glide)(u);
  const pos = add(lerp3(A.pos, B.pos, k), [0, (o.lift ?? 0) * Math.sin(Math.PI * k), 0]);
  return { ...lensMix(A, B, k), pos, look: lerp3(A.look, B.look, kl), fov: A.fov + (B.fov - A.fov) * k, roll: A.roll + (B.roll - A.roll) * k + (o.roll ?? 0) * DEG * k };
};
/** a framing risen `up` m and pulled `back` m (horizontally, away from the look) with the aim tilted `tilt` deg further
 *  down (negative = up); fov and roll kept unless given */
export const riseView = (v: View, up: number, back = 0, tilt = 0, o: { fov?: number; roll?: number } = {}): View => {
  const d = sub(v.look, v.pos), h = Math.hypot(d[0], d[2]) || 1, bh: V3 = [-d[0] / h, 0, -d[2] / h];
  const pos = add(add(v.pos, [0, up, 0]), mul(bh, back));
  // aim: same look point, then pitched down by `tilt` around the new lens position
  const f = sub(v.look, pos), L = len(f), pitch = Math.asin(Math.max(-1, Math.min(1, f[1] / (L || 1)))) - tilt * DEG, yaw = Math.atan2(f[0], f[2]);
  const look: V3 = add(pos, [L * Math.cos(pitch) * Math.sin(yaw), L * Math.sin(pitch), L * Math.cos(pitch) * Math.cos(yaw)]);
  return { pos, look, fov: o.fov ?? v.fov ?? 40, roll: o.roll ?? v.roll ?? 0 };
};

// ---------------- whips (DRAMA: BRIEF §2 "no whip pans") ----------------
/** DRAMA: WHIP PAN / TILT from framing a to framing b inside one key: the view direction swings on a great circle at a
 *  near constant angular speed (whipEase: 2-3 f ramps), the lens position / fov / roll glide along, `bank` (deg) rolls
 *  into the move and out again. Its frames carry blur 1, so the motion blur (motionblur.ts) smears it from the
 *  camera's own velocity (the calm grammar's moves never blur). Reference whips: 45-93 px/f at 720p for 7-25 f. */
export const whip = (a: ShotFn, b: ShotFn, f0: number, dur = 10, o: { ease?: Ease; bank?: number } = {}) => {
  drama("whip()");
  return (f: number): Shot => {
    const u = (f - f0) / Math.max(1, dur), k = (o.ease ?? whipEase(0.25))(u);
    const c = mixCam(full(a(f)), full(b(f)), k, "turn");
    return { ...c, roll: c.roll + (o.bank ?? 0) * DEG * Math.sin(Math.PI * k), ...(u > 0 && u < 1 ? { blur: 1 } : {}) };
  };
};
/** DRAMA: a whip as a camera key: the camera whips from wherever the previous keys are into s over dur frames (blur 1
 *  while it runs) */
export const whipKey = (f: number, dur: number, s: ShotFn, o: { ramp?: number; fly?: boolean } = {}): Key => {
  drama("whipKey()");
  return { f, dur, s, ease: whipEase(o.ramp ?? 0.25), path: "turn", fly: o.fly, blur: 1 };
};

// ---------------- into the eye ----------------
/** a small disc the lens can lock on (a card's pupil: transit.ts pupilOf): world point + radius at frame f, seen from
 *  lens position `lens` (cards turn to the lens, so their pupils move with it) */
export type PupilFn = (f: number, lens: V3) => { p: V3; r: number };
export type EyeOpts = {
  /** pupil radius as a fraction of the frame half-height at the end of the push (0.85: the black disc fills the frame) */
  fill?: number;
  /** final lens distance from the pupil (m); the lens angle does the rest (a deep zoom: ~3 deg for a 7 mm pupil) */
  dist?: number;
  /** blend curve (default glide in, burst(0.16) out) */
  ease?: Ease;
  /** EYE-OUT: start on the pupil and burst back to the framing (the incoming side of an eye match) */
  out?: boolean;
  /** roll (rad) at the eye */
  roll?: number;
};
/** the lens that holds a pupil centred and `fill` of the frame, `dist` m from it on the line toward `from` (solved
 *  three times: the card turns to the lens) */
export const eyeLens = (pupil: PupilFn, f: number, from: V3, fill = 0.85, dist = 0.35, roll = 0): Cam => {
  let q = pupil(f, from), lens = from;
  for (let i = 0; i < 3; i++) { lens = add(q.p, mul(norm(sub(from, q.p)), dist)); q = pupil(f, lens); }
  return { pos: lens, look: q.p, fov: (360 / Math.PI) * Math.atan(q.r / (dist * fill)), roll, track: q.p, trackR: q.r };
};
/** EYE-IN (snap-zoom into a face, then into the eye; reference: ~25 f): from framing a, the lens dollies toward the
 *  pupil along the line through it and zooms evenly in log tan(fov / 2) until the pupil sits centred and fills the
 *  frame; the aim locks onto the pupil early, so it never drifts out of the narrowing frame. out: true = EYE-OUT, the
 *  same move backwards with a burst (fast off the pupil, slow into the framing). Pair with transit.ts eyeMacro (crisp
 *  pupil) and a MatchSpec kind "eye". */
export const eyeIn = (a: ShotFn, pupil: PupilFn, f0: number, dur: number, o: EyeOpts = {}) => (f: number): Shot => {
  const A = full(a(f)), E = eyeLens(pupil, f, A.pos, o.fill ?? 0.85, o.dist ?? 0.35, o.roll ?? 0), u = (f - f0) / Math.max(1, dur);
  const k = o.out ? 1 - (o.ease ?? burst(0.16))(u) : (o.ease ?? glide)(u);
  if (k >= 1) return E;
  const ka = 1 - (1 - k) ** 3; // the aim gets there first
  const da = norm(sub(A.look, A.pos)), de = norm(sub(E.look, E.pos)), pos = lerp3(A.pos, E.pos, k);
  const la = len(sub(A.look, A.pos)), le = len(sub(E.look, E.pos));
  const ta = Math.tan((A.fov * Math.PI) / 360), te = Math.tan((E.fov * Math.PI) / 360);
  return { ...lensMix(A, E, k), pos, look: add(pos, mul(slerpDir(da, de, ka), la + (le - la) * ka)),
    fov: (360 / Math.PI) * Math.atan(ta * (te / ta) ** k), roll: A.roll + (E.roll - A.roll) * k };
};

// ---------------- lens ----------------
/** RACK FOCUS for Dof.focus: the focus point slides from a to b over [f0, f0 + dur] (no focus pop): coin -> face */
export const rack = (a: V3 | ((f: number) => V3), b: V3 | ((f: number) => V3), f0: number, dur = 10, ease: Ease = glide) => (f: number): V3 => {
  const A = typeof a === "function" ? a(f) : a, B = typeof b === "function" ? b(f) : b;
  return lerp3(A, B, ease((f - f0) / Math.max(1, dur)));
};
/** a framing with the lens state set (keep a coin sharp in a whip, flash, blur gain, fly-through) */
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
/** blend two cameras by k. path "line": straight (pos and look lerp); "arc": the lens swings around the blended look
 *  point on a sphere (distance blends geometrically: no chord through the subject); "turn": the view direction slerps
 *  around the blended lens position (pans, tilts, whips at an even angular speed); "log": mixLog (pushes / pull-backs
 *  across a big change of scale). */
export const mixCam = (a: Cam, b: Cam, k: number, path: Key["path"] = "line"): Cam => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  if (path === "log") return mixLog(a, b, k);
  const L = (x: number, y: number) => x + (y - x) * k;
  let pos: V3, look: V3;
  if (path === "arc") {
    look = lerp3(a.look, b.look, k);
    const oa = sub(a.pos, a.look), ob = sub(b.pos, b.look), la = len(oa) || 1e-6, lb = len(ob) || 1e-6;
    pos = add(look, mul(slerpDir(mul(oa, 1 / la), mul(ob, 1 / lb), k), la * (lb / la) ** k));
  } else if (path === "turn") {
    pos = lerp3(a.pos, b.pos, k);
    const da = sub(a.look, a.pos), db = sub(b.look, b.pos), la = len(da) || 1e-6, lb = len(db) || 1e-6;
    look = add(pos, mul(slerpDir(mul(da, 1 / la), mul(db, 1 / lb), k), L(la, lb)));
  } else { pos = lerp3(a.pos, b.pos, k); look = lerp3(a.look, b.look, k); }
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
    // a key that asks for motion blur (whipKey) gets it while its move runs; the calm grammar's keys never blur
    if (k.blur && u > 0 && u < 1) cur = { ...cur, blur: Math.max(cur.blur ?? 0, Math.min(1, k.blur)) };
    fly = (fly && w < 1) || (!!k.fly && w > 0);
  }
  return fly ? { ...cur, cull: false } : cur;
};
/** impact kick on a camera (gain a from story.ts kickAt): the look point jumps ~3 px x a sideways (sign flips every
 *  frame), a little up, plus roll a x 0.23 deg (reference v14) */
export const kickCam = (c: Cam, a: number): Cam => {
  if (!a) return c;
  const d = sub(c.look, c.pos);
  const L = len(d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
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
 *  0.18 %/f (scripts/rockets_camstudy.mjs runs it over the film). */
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
